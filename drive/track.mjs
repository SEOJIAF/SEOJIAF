// The road as the driver knows it: a centreline, two walls, and how far along it is.
// Same rules and units as Race my AI on seojiaf.oryks.org.
export const CAR = {
  length: 24, width: 12, axle: 7, radius: 6, maxSpeed: 300, accel: 280, brake: 650,
  roll: 60, turnRate: 3.1, turnSpeedRef: 60, turnFalloff: 0.42,
};
export const HW = 34;
export const DT = 1 / 60;
const DRAG = (CAR.accel - CAR.roll) / (CAR.maxSpeed * CAR.maxSpeed);

// xy: flat [x0, y0, x1, y1, ...]. wide: how far the wall is from the middle at every point
export function buildRoad(xy, wide, loop = false) {
  const n = xy.length / 2, px = new Float32Array(n), py = new Float32Array(n), s0 = new Float32Array(n);
  const lx = new Float32Array(n), ly = new Float32Array(n), rx = new Float32Array(n), ry = new Float32Array(n);
  for (let i = 0; i < n; i++) { px[i] = xy[2 * i]; py[i] = xy[2 * i + 1]; }
  for (let i = 0; i < n; i++) {
    const a = loop ? (i + n - 1) % n : Math.max(0, i - 1), b = loop ? (i + 1) % n : Math.min(n - 1, i + 1);
    const tx = px[b] - px[a], ty = py[b] - py[a], l = Math.hypot(tx, ty) || 1;
    const w = wide[i]; lx[i] = px[i] + ty / l * w; ly[i] = py[i] - tx / l * w;
    rx[i] = px[i] - ty / l * w; ry[i] = py[i] + tx / l * w;
    if (i) s0[i] = s0[i - 1] + Math.hypot(px[i] - px[i - 1], py[i] - py[i - 1]);
  }
  const len = s0[n - 1] + (loop ? Math.hypot(px[0] - px[n - 1], py[0] - py[n - 1]) : 0);
  return { n, wide, px, py, lx, ly, rx, ry, s0, len, loop };
}

export const ANGLES = [-90, -60, -30, 0, 30, 60, 90].map((d) => d * Math.PI / 180);
export const REACH = 230;

// distance from (x, y) to the wall in one direction, looking only at the road nearby:
// the letters cross over their own tunnels and a driver can't see through asphalt
function ray(R, x, y, dx, dy, seg) {
  let best = REACH;
  const n = R.n;
  for (let k = -9; k < 34; k++) {
    let i = seg + k, j = i + 1;
    if (R.loop) { i = (i + n) % n; j = (j + n) % n; } else if (i < 0 || j >= n) continue;
    for (let w = 0; w < 2; w++) {
      const X = w ? R.rx : R.lx, Y = w ? R.ry : R.ly;
      const ax = X[i] - x, ay = Y[i] - y, ex = X[j] - X[i], ey = Y[j] - Y[i];
      const den = dx * ey - dy * ex;
      if (den > -1e-6 && den < 1e-6) continue;
      const t = (ax * ey - ay * ex) / den, u = (ax * dy - ay * dx) / den;
      if (t > 0 && t < best && u >= 0 && u <= 1) best = t;
    }
  }
  return best;
}
export function sense(R, c, out) {
  for (let i = 0; i < 7; i++) {
    const a = c.a + ANGLES[i];
    out[i] = ray(R, c.x, c.y, Math.cos(a), Math.sin(a), c.seg) / REACH;
  }
  out[7] = c.v / CAR.maxSpeed;
  return out;
}

function near(R, x, y, seg, back, fwd, o) {
  let bd = Infinity;
  const n = R.n;
  for (let k = -back; k <= fwd; k++) {
    let i = seg + k, j = i + 1;
    if (R.loop) { i = (i + n) % n; j = (j + n) % n; } else if (i < 0 || j >= n) continue;
    const ax = R.px[i], ay = R.py[i], ex = R.px[j] - ax, ey = R.py[j] - ay, l2 = ex * ex + ey * ey;
    let t = ((x - ax) * ex + (y - ay) * ey) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax + ex * t - x, qy = ay + ey * t - y, d = qx * qx + qy * qy;
    if (d < bd) { bd = d; o.i = i; o.t = t; o.l = Math.sqrt(l2); }
  }
  o.d = Math.sqrt(bd);
  return o;
}
const o1 = {}, o2 = {};

export const spawn = (R, at = 0) => {
  let i = 0; while (i < R.n - 2 && R.s0[i + 1] <= at) i++;
  const t = (at - R.s0[i]) / Math.max(1e-6, R.s0[i + 1] - R.s0[i]);
  const dx = R.px[i + 1] - R.px[i], dy = R.py[i + 1] - R.py[i];
  return { x: R.px[i] + dx * t, y: R.py[i] + dy * t, a: Math.atan2(dy, dx), v: 0, seg: i, s: at, t: 0, dead: false, done: false };
};

// one tick; true when the car touches a wall
export function step(R, c, steer, throttle) {
  let v = c.v, acc = throttle > 0 ? CAR.accel * throttle : throttle < 0 ? CAR.brake * throttle : 0;
  v += (acc - DRAG * v * v) * DT;
  v = v > CAR.roll * DT ? v - CAR.roll * DT : 0;
  const q = v / CAR.maxSpeed;
  c.a += steer * CAR.turnRate * Math.min(1, v / CAR.turnSpeedRef) * (1 - CAR.turnFalloff * q * q) * DT;
  const ca = Math.cos(c.a), sa = Math.sin(c.a);
  c.x += ca * v * DT; c.y += sa * v * DT; c.v = v; c.t += DT;
  near(R, c.x, c.y, c.seg, 2, 5, o1);
  c.seg = o1.i; c.s = R.s0[o1.i] + o1.t * o1.l;
  const lim = R.wide[c.seg] - CAR.radius;
  near(R, c.x + ca * CAR.axle, c.y + sa * CAR.axle, c.seg, 2, 4, o2); if (o2.d > lim) return true;
  near(R, c.x - ca * CAR.axle, c.y - sa * CAR.axle, c.seg, 3, 3, o2); return o2.d > lim;
}
