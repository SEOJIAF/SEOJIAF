// Draws the film as one SVG. No scripts run in a picture on GitHub, so everything that moves is SMIL.
import { readFileSync } from 'node:fs';
import { W, H, HALF, WIDE, EXIT, TAPER, LETTERS } from './commits.mjs';
import { write, width } from './text.mjs';

const f1 = (v) => String(+v.toFixed(1)), f2 = (v) => String(+v.toFixed(2)), f4 = (v) => String(+v.toFixed(4)).replace(/^0\./, '.');
const RED = '#ff4a2e', PAINT = ['#f4f2ec', '#8b9096', '#2f5f97', '#d9b23c', '#e8e6df', '#4a4e55', '#b9bcc0', '#3f7a54'];
const LOOK = {
  day: { ink: '#23231e', soft: '#5d5340', deck: '#545051', line: '#ece6da', dash: '#efeae0', verge: '#c9b685', bush: '#8d9a4c', bush2: '#a5ab63', sign: '#0b6e3f', shade: '#3a2f45' },
  night: { ink: '#f3ead6', soft: '#b9b3b8', deck: '#4a4650', line: '#b3abb2', dash: '#c9c0c0', verge: '#3f3d49', bush: '#2c3a34', bush2: '#36463a', sign: '#0a6339', shade: '#000' },
};

// ---- lines
const path = (P) => `M${P.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}`;
function thin(P, far) {                                                   // fewer points, same line
  const keep = new Set([0, P.length - 1]), todo = [[0, P.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), p = P[a], q = P[b], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let k = -1, max = far;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((q[0] - p[0]) * (P[i][1] - p[1]) - (q[1] - p[1]) * (P[i][0] - p[0])) / L; if (d > max) { max = d; k = i; } }
    if (k > 0) { keep.add(k); todo.push([a, k], [k, b]); }
  }
  return P.filter((_, i) => keep.has(i));
}
const beside = (P, d) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] - y / l * d, p[1] + x / l * d]; });
const stretch = (P, d) => { const on = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / l * d, a[1] + (a[1] - b[1]) / l * d]; }; return [on(P[0], P[1]), ...P, on(P.at(-1), P.at(-2))]; };
const long = (P) => P.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
const steps = (P, d) => { const out = []; let left = d / 2; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (left <= l) { out.push([a[0] + (b[0] - a[0]) * left / l, a[1] + (b[1] - a[1]) * left / l, Math.atan2(b[1] - a[1], b[0] - a[0])]); left += d; } left -= l; } return out; };

// ---- films. rows: [time, ...values]. Keep only the pictures a straight line between two others would get wrong
function cuts(rows, off) {
  const keep = new Set([0, rows.length - 1]), todo = [[0, rows.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), p = rows[a], q = rows[b]; let k = -1, max = off;
    for (let i = a + 1; i < b; i++) { const t = (rows[i][0] - p[0]) / (q[0] - p[0]); let d = 0; for (let j = 1; j < p.length; j++) d += (rows[i][j] - p[j] - (q[j] - p[j]) * t) ** 2; d = Math.sqrt(d); if (d > max) { max = d; k = i; } }
    if (k > 0) { keep.add(k); todo.push([a, k], [k, b]); }
  }
  return rows.filter((_, i) => keep.has(i));
}

export function draw({ kind, laid, weeks, acts, driver }) {
  const C = LOOK[kind], night = kind === 'night', out = [];
  const image = readFileSync(new URL(`ground/${kind}.webp`, import.meta.url)).toString('base64');

  // ---- how long everything takes
  let T = 0.6; const show = acts.map((a) => { const from = T, run = Math.min(a.time, 26), hold = a.done ? 4.5 : 2.4; T += run + hold; return { ...a, from, run, to: T }; });
  const at = (t) => f4(Math.min(1, Math.max(0, t / T)));
  const during = (a, b) => (a <= 0.7 ? `<animate attributeName="visibility" dur="${f2(T)}s" repeatCount="indefinite" calcMode="discrete" values="visible;hidden" keyTimes="0;${at(b)}"/>`
    : `<animate attributeName="visibility" dur="${f2(T)}s" repeatCount="indefinite" calcMode="discrete" values="hidden;visible${b < T ? ';hidden' : ''}" keyTimes="0;${at(a)}${b < T ? `;${at(b)}` : ''}"/>`);
  const move = (rows, from, type) => {
    const a = rows[0], z = rows.at(-1), val = (r) => r.slice(1).map(type === 'rotate' ? (v) => String(Math.round(v)) : f1).join(' ');
    return `<animateTransform attributeName="transform" type="${type}" dur="${f2(T)}s" repeatCount="indefinite" values="${[a, ...rows, z].map(val).join(';')}" keyTimes="0;${rows.map((r) => at(from + r[0])).join(';')};1"/>`;
  };

  // ---- the road
  const line = thin(laid.year, 0.12), [y0, y1] = TAPER, slope = (e) => `M${f1(EXIT - WIDE - e)} ${f1(y0 - 0.5)}H${f1(EXIT + WIDE + e)}L${f1(EXIT + HALF + e)} ${f1(y1 + 1)}H${f1(EXIT - HALF - e)}z`;
  out.push(`<image href="data:image/webp;base64,${image}" width="${W}" height="${H}"/>`);
  if (night) {
    const lamps = steps(laid.year, 118).map(([x, y, a], i) => { const s = i % 2 ? 1 : -1, o = HALF * 1.25 * s; return [x - Math.sin(a) * o, y + Math.cos(a) * o]; });
    out.push(`<g fill="url(#pool)">${lamps.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="92"/>`).join('')}</g>`);
    out.lamps = lamps;
  }
  const lay = (e, color, more = '') => `<path d="${slope(e)}" fill="${color}"/><use href="#way" stroke="${color}" stroke-width="${f1((HALF + e) * 2)}" ${more}/>`;
  out.push(`<use href="#way" stroke="${C.bush2}" stroke-width="${HALF * 2 + 11}" stroke-linecap="round" stroke-dasharray="0 9 0 14 0 7 0 23 0 11 0 17"/><use href="#way" stroke="${C.bush}" stroke-width="${HALF * 2 + 9}" stroke-linecap="round" stroke-dasharray="0 13 0 6 0 19 0 8 0 29"/>`,
    `<path d="M${f1(EXIT - WIDE - 3)} ${y0}L${EXIT - HALF - 1} ${y1}M${f1(EXIT + WIDE + 3)} ${y0}L${EXIT + HALF + 1} ${y1}" stroke="${C.bush}" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 6 0 11 0 8"/>`,
    lay(2.6, C.verge), lay(0, C.deck), lay(-1.8, C.line), lay(-3, C.deck), `<use href="#way" stroke="${C.dash}" stroke-width="1.5" stroke-dasharray="9 12"/>`);
  if (night) out.push(`<g fill="url(#glow)">${out.lamps.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="60"/>`).join('')}</g><g fill="#fff3da">${out.lamps.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="3"/>`).join('')}</g>`);

  // ---- months, painted on the field
  const month = (w) => w.from.slice(5, 7), starts = weeks.map((w, i) => i).filter((i) => !i || month(weeks[i]) !== month(weeks[i - 1])).map((i) => [laid.x(i), weeks[i].from]);
  if (starts[1][0] - starts[0][0] < 56) starts.shift();                    // a year ago is often only the last days of a month
  for (const [x, from] of starts) if (x < 980) out.push(write(new Date(`${from}T00:00Z`).toLocaleString('en', { month: 'short', timeZone: 'UTC' }), x, 952, 26, { fill: C.soft, align: 'middle' }));

  // ---- the words
  out.push(write('Dušan Hlavatý', 78, 474, 56, { font: 'bold', fill: C.ink, track: -22 }), write('Backend, DevOps and AI', 78, 532, 50, { fill: C.ink, track: -26 }));

  // ---- the traffic in the name. It drives d, u, š and a, and leaves the n to the learners
  const car = (color, lights = 1) => `${night && lights ? '<use href="#beam"/>' : ''}<use href="#car" fill="${color}"/>`;
  let paint = 0; const clips = [], town = [];
  LETTERS.slice(0, 4).forEach((run, r) => {
    const P = run.filter((p) => p[1] > -60); clips.push(`<clipPath id="k${r}"><path d="${path(thin([...beside(P, WIDE + 9), ...beside(P, -WIDE - 9).reverse()], 0.3))}z"/></clipPath>`);
    const cars = [0, 1].map((lane) => {
      const way = thin(stretch(beside(P, lane * WIDE * 0.62), 14), 0.12), L = long(way), v = lane ? 40 : 52, n = Math.max(1, Math.round(L / (lane ? 175 : 215))), dur = L / v, d = path(way);
      return Array.from({ length: n }, (_, i) => {
        const go = `<animateMotion dur="${f2(dur)}s" begin="${f2(-dur * (i + 0.35 * ((i * 7 + r * 3 + lane) % 5) / 5 + 0.1) / n)}s" repeatCount="indefinite"`, c = PAINT[(paint += 3) % PAINT.length];
        return `${night ? '' : `<g transform="translate(-9 2)" opacity=".34"><g>${go} rotate="auto" path="${d}"/><use href="#shade"/></g></g>`}<g>${go} rotate="auto" path="${d}"/><g transform="scale(1.12)">${car(c)}</g></g>`;
      }).join('');
    }).join('');
    town.push(`<g clip-path="url(#k${r})">${cars}</g>`);
  });
  out.push(`<g class="m">${town.join('')}</g>`);

  // ---- three generations of drivers
  show.forEach((a) => {
    const order = a.film.map((_, i) => i).filter((i) => i !== a.best); order.push(a.best);
    const cars = order.map((i) => {
      const best = i === a.best, rows = a.film[i].filter((r) => r[0] <= a.run); if (rows.length < 2) return '';
      const spot = cuts(rows.map((r) => [r[0], r[1], r[2]]), best ? 0.12 : 0.45), turn = cuts(rows.map((r) => [r[0], r[3]]), best ? 1.5 : 5);
      const shade = night ? '' : `<g transform="translate(-6 1.5)" opacity=".34"><g>${move(spot, a.from, 'translate')}<g>${move(turn, a.from, 'rotate')}<use href="#shade"/></g></g></g>`;
      return `${best ? shade : ''}<g>${move(spot, a.from, 'translate')}<g>${move(turn, a.from, 'rotate')}${best ? `<g transform="scale(1.12)">${car(RED)}</g>` : `<g opacity=".82">${car(PAINT[i % PAINT.length], i % 6 === 0)}</g>`}</g></g>`;
    }).join('');
    out.push(`<g class="m" visibility="hidden">${during(a.from - 0.6, a.to)}${cars}</g>`);
  });

  // ---- the sign, and the plate that says who bred them
  const X = 655, Y = 432, w = 378, h = 112, count = (a) => { const n = laid.weeksAt(a.x, a.y); return n < 1 ? 'crashed in the n' : `crashed after ${n} week${n > 1 ? 's' : ''}`; };
  out.push(`<g><rect x="${X - 5}" y="${Y + 5}" width="${w}" height="${h}" rx="11" fill="${C.shade}" opacity=".28"/><rect x="${X}" y="${Y}" width="${w}" height="${h}" rx="11" fill="${C.sign}"/><rect x="${X + 4}" y="${Y + 4}" width="${w - 8}" height="${h - 8}" rx="8" fill="none" stroke="#fff" stroke-width="2.5"/></g>`);
  show.forEach((a, i) => {
    const end = i === show.length - 1, says = a.done ? `all ${weeks.length} weeks in ${a.time.toFixed(1)} s` : count(a);
    const top = write(`Generation ${a.generation}`, X + 24, Y + 53, 45, { font: 'bold', fill: '#fff', track: -14 }), low = write(says, X + 24, Y + 90, 31, { fill: '#fff', track: -12 });
    out.push(`<g class="m" visibility="${i ? 'hidden' : 'visible'}">${during(a.from - 0.6, a.to)}${top}</g><g class="m" visibility="${i ? 'hidden' : 'visible'}">${during(a.from - 0.6, a.from + a.run)}${write(`${a.film.length} cars set off`, X + 24, Y + 90, 31, { fill: '#fff', track: -12 })}</g><g class="m" visibility="hidden">${during(a.from + a.run, a.to)}${low}</g>${end ? `<g class="s">${top}${low}</g>` : ''}`);
  });
  const name = driver.toUpperCase(), size = Math.min(27, 27 * 330 / width(name, 27, 'plate')), pw = width(name, size, 'plate') + 40;
  out.push(`<g transform="translate(${f1(X + w - pw)} ${Y + h + 12})"><rect x="-3" y="3" width="${f1(pw)}" height="36" rx="5" fill="${C.shade}" opacity=".28"/><rect width="${f1(pw)}" height="36" rx="5" fill="#fbfbf8"/><rect x="1.5" y="1.5" width="${f1(pw - 3)}" height="33" rx="4" fill="none" stroke="#23231e" stroke-width="1.6"/><path d="M5 1.5h9v33h-9a3.5 3.5 0 0 1-3.5-3.5v-26a3.5 3.5 0 0 1 3.5-3.5z" fill="#2f5f97"/>${write(name, 26, 18 + size * 0.35, size, { font: 'plate', fill: '#23231e' })}</g>`,
    write('bred by', X + w - pw - 12, Y + h + 39, 27, { fill: C.soft, align: 'right' }));

  // someone who asked for less motion sees the best car near the end of the road
  const rest = laid.year[Math.floor(laid.year.length * 0.62)], next = laid.year[Math.floor(laid.year.length * 0.62) + 3];
  out.push(`<g class="s" transform="translate(${f1(rest[0])} ${f1(rest[1])}) rotate(${Math.round(Math.atan2(next[1] - rest[1], next[0] - rest[0]) * 180 / Math.PI)}) scale(1.12)">${car(RED)}</g>`);

  const says = `The road that spells dušan carries on as Dušan Hlavatý's last year of commits. A neural network learns to drive it: ${acts.map((a) => `generation ${a.generation} ${a.done ? `drives all ${weeks.length} weeks in ${a.time.toFixed(1)} seconds` : count(a)}`).join(', ')}.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${says}"><title>${says}</title>
<style>.s{display:none}@media(prefers-reduced-motion:reduce){.m{display:none}.s{display:inline}}</style>
<defs>
<path id="way" d="${path([[EXIT, y1], ...line])}" fill="none" stroke-linejoin="round"/>
<g id="car"><rect x="-8.6" y="-4.3" width="17.2" height="8.6" rx="2.9" stroke="#1b1c1a" stroke-opacity=".35" stroke-width=".7"/><path d="M4.4-3.3 2-2.7v5.4l2.4.6a7 7 0 0 0 0-6.6zM-5.6-3.1l1.7.6v5l-1.7.6a9 9 0 0 1 0-6.2z" fill="#15181f"/><path d="M-3.2-3.5h4.6l-.6.7h-3.4zM-3.2 3.5h4.6l-.6-.7h-3.4z" fill="#15181f" opacity=".75"/></g>
<rect id="shade" x="-8.6" y="-4.3" width="17.2" height="8.6" rx="2.6" fill="${C.shade}"/>
${night ? `<path id="beam" d="M7-2.6 50-17a52 52 0 0 1 0 34L7 2.6z" fill="url(#light)"/>
<radialGradient id="light" gradientUnits="userSpaceOnUse" cx="7" cy="0" r="46"><stop stop-color="#fff2cf" stop-opacity=".75"/><stop offset="1" stop-color="#fff2cf" stop-opacity="0"/></radialGradient>
<radialGradient id="pool"><stop stop-color="#d9bd92" stop-opacity=".62"/><stop offset=".45" stop-color="#b79f86" stop-opacity=".28"/><stop offset="1" stop-color="#8c7c80" stop-opacity="0"/></radialGradient>
<radialGradient id="glow"><stop stop-color="#ffe2ae" stop-opacity=".55"/><stop offset=".5" stop-color="#ffd9a0" stop-opacity=".16"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>` : ''}
${clips.join('')}
</defs>
${out.join('\n')}
</svg>`;
}
