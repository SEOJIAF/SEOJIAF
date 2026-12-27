// The last year of commits, laid out as a road. This week is on the right, a year ago on the left:
// the busier the week, the higher the road climbs.
import { readFileSync } from 'node:fs';
import { buildRoad, HW } from './track.mjs';

export const W = 1200, H = 1000, HALF = 14, UNIT = HW / HALF;           // the picture, half the road, and how many of the driver's units fit in 1 px
const NAME = JSON.parse(readFileSync(new URL('ground/name.json', import.meta.url)));
export const { hw: WIDE, exit: EXIT, letters: LETTERS } = NAME;
const N = LETTERS.at(-1), SOUTH = N.at(-1)[1];                          // the drivers start in the n, and leave it at the bottom
export const TAPER = [SOUTH, SOUTH + 66];                               // here three lanes become one
const LEFT = 78, RIGHT = 985, TOP = 640, BASE = 890, STEP = 2.4, TIGHTEST = HALF * 2, K = 5;

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function even(P, d) {                                                   // the same line with a point every d
  const out = [P[0]]; let left = d;
  for (let i = 1; i < P.length; i++) {
    let a = P[i - 1], l = gap(a, P[i]); const b = P[i];
    while (l >= left) { const t = left / l; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; out.push(a); l = gap(a, b); left = d; }
    left -= l;
  }
  return out;
}
function radius(a, b, c) {
  const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * 2;
  return area < 1e-6 ? Infinity : gap(a, b) * gap(b, c) * gap(a, c) / area;
}

export async function commits(login, token) {
  const query = 'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{firstDay contributionDays{contributionCount}}}}}}';
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `bearer ${token}`, 'user-agent': 'readme-drive' }, body: JSON.stringify({ query, variables: { login } }) });
  const j = await r.json(); if (!j.data?.user) throw new Error(`GitHub did not send the commits: ${JSON.stringify(j).slice(0, 300)}`);
  return j.data.user.contributionsCollection.contributionCalendar.weeks.map((w) => ({ from: w.firstDay, n: w.contributionDays.reduce((s, d) => s + d.contributionCount, 0) }));
}

export function layRoad(weeks) {
  const n = weeks.length, blur = 1.5, soft = weeks.map((_, i) => {
    let s = 0, m = 0; for (let j = 0; j < n; j++) { const g = Math.exp(-((i - j) ** 2) / (2 * blur * blur)); s += Math.sqrt(weeks[j].n) * g; m += g; } return s / m;
  });
  const most = Math.max(...soft, 1), x = (i) => LEFT + (RIGHT - LEFT) * i / (n - 1);
  const year = soft.map((v, i) => [x(i), BASE - v / most * (BASE - TOP)]).reverse(), last = year.at(-1);
  let P = even([...N, [EXIT, TAPER[1]], [EXIT, Math.max(TAPER[1] + 40, year[0][1] - 10)], ...year, [LEFT - 50, last[1]], [-70, last[1]]], STEP);
  // a car can only turn so tightly: ease every bend until it is wide enough to be a road
  const from = P.findIndex((p) => p[1] > TAPER[1]);
  const ease = (Q, j) => { for (const d of [0, 1]) Q[j][d] = P[j][d] / 2 + (P[j - K][d] + P[j + K][d]) / 4; };
  for (let pass = 0; pass < 3000; pass++) {
    const bad = new Set();
    for (let i = from; i < P.length - K; i++) if (radius(P[i - K], P[i], P[i + K]) < TIGHTEST) for (let j = i - 3 * K; j <= i + 3 * K; j++) if (j > from && j < P.length - K) bad.add(j);
    if (!bad.size) break;
    const Q = P.map((p) => p.slice()); for (const j of bad) ease(Q, j); P = even(Q, STEP);
  }
  for (let k = 0; k < 6; k++) { const Q = P.map((p) => p.slice()); for (let j = from + 1; j < P.length - 1; j++) for (const d of [0, 1]) Q[j][d] = P[j][d] / 2 + (P[j - 1][d] + P[j + 1][d]) / 4; P = Q; }
  const wide = P.map(([, y], i) => (i < from ? WIDE + (HALF - WIDE) * Math.max(0, (y - TAPER[0]) / (TAPER[1] - TAPER[0])) : HALF) * UNIT);
  return {
    line: P, year: P.slice(from), x, road: buildRoad(P.flatMap(([a, b]) => [a * UNIT, b * UNIT]), wide),
    weeksAt: (px, py) => (py < TAPER[1] ? 0 : Math.max(0, Math.min(n, Math.round((RIGHT - px) / (RIGHT - LEFT) * (n - 1))))),     // how many weeks back a car has got
  };
}
