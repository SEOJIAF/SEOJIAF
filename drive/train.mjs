// Breeds drivers on a road nobody has seen before, and keeps a film of three generations:
// the first one, one that is halfway there, and the best one.
import { Evolution } from './evolve.mjs';
import { DT } from './track.mjs';
import { UNIT } from './commits.mjs';

const EVERY = 3;                       // film every third step, 20 pictures a second
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const seedOf = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

export function train(road, seed, { more = 30, budget = 40000 } = {}) {
  const e = new Evolution(road, { seed: rng(seed) }), films = [], began = performance.now();
  while (performance.now() - began < budget && e.generation < 250 && !(e.finishedAt && e.generation > e.finishedAt + more)) {
    const { cars, generation } = e, film = cars.map(() => []); let n = 0, over = false;
    const shoot = () => cars.forEach((c, i) => { const f = film[i]; if (!f.over) f.push([n * DT, c.x / UNIT, c.y / UNIT, c.a * 180 / Math.PI]); if (c.dead || c.done) f.over = true; });
    shoot();
    while (!over) { over = e.tick(); n++; if (over || n % EVERY === 0) shoot(); }
    const best = cars.reduce((m, c, i) => (e.fitness(c) > e.fitness(cars[m]) ? i : m), 0), c = cars[best];
    films.push({ generation, film, best, far: c.s / road.len, done: c.done, time: c.t, x: c.x / UNIT, y: c.y / UNIT });
  }
  const top = films.reduce((a, b) => (a.done && b.done ? (b.time < a.time ? b : a) : b.far > a.far ? b : a));
  const before = films.filter((f) => f.generation > 1 && f.generation < top.generation && !f.done);
  const dull = (f) => Math.abs(f.far - 0.65) + Math.max(0, f.time - 14) / 20;             // halfway there, and not half asleep
  const half = before.sort((a, b) => dull(a) - dull(b))[0];
  return { acts: [films[0], half, top].filter((f, i, a) => f && a.indexOf(f) === i), learned: e.finishedAt, generations: films.length };
}
