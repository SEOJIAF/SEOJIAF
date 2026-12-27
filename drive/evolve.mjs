import { SIZE, forward } from './net.mjs';
import { DT, sense, spawn, step } from './track.mjs';

// Fifty cars set off together. Touch a wall and you're out. The five that got
// furthest stay as they are; everyone else is bred from them and mutated a little.
export const CARS = 50;
const ELITE = 5;

export class Evolution {
  constructor(road, { seed = Math.random, start = 60, spread = 14 } = {}) {
    this.R = road; this.rand = seed; this.start = start; this.spread = spread;
    this.generation = 1; this.best = 0; this.stale = 0; this.bestS = 0; this.champion = null; this.finishedAt = 0;
    this.pop = Array.from({ length: CARS }, () => this.#fresh());
    this.input = new Float32Array(8); this.out = new Float32Array(2);
    this.#line();
  }
  #gauss() { return Math.sqrt(-2 * Math.log(1 - this.rand())) * Math.cos(6.28318 * this.rand()); }
  #fresh() { const w = new Float32Array(SIZE); for (let i = 0; i < SIZE; i++) w[i] = this.#gauss() * 0.7; return w; }
  #line() {
    this.cars = this.pop.map(() => { const c = spawn(this.R, this.start + (this.rand() - 0.5) * this.spread); c.stuck = 0; c.far = c.s; return c; });
    this.alive = CARS; this.time = 0;
  }
  // one tick for everybody; returns true when a new generation starts
  tick() {
    const { R, cars, pop, input, out } = this;
    let lead = 0;
    for (let i = 0; i < CARS; i++) {
      const c = cars[i];
      if (c.dead || c.done) continue;
      forward(pop[i], sense(R, c, input), out);
      if (step(R, c, out[0], out[1])) { c.dead = true; this.alive--; continue; }
      if (c.s > c.far + 4) { c.far = c.s; c.stuck = 0; } else if ((c.stuck += DT) > 1.6) { c.dead = true; this.alive--; continue; }
      if (c.s >= R.len - 40) { c.done = true; this.alive--; }
      if (c.s > lead) lead = c.s;
    }
    this.time += DT;
    if (lead > this.bestS) this.bestS = lead;
    if (this.alive > 0 && this.time < 60) return false;
    this.#breed();
    return true;
  }
  fitness(c) { return c.s + (c.s / Math.max(1, c.t)) * 0.9 + (c.done ? 4000 / c.t * 10 : 0); }
  #breed() {
    const order = this.cars.map((c, i) => [this.fitness(c), i]).sort((a, b) => b[0] - a[0]);
    const top = order.slice(0, ELITE).map(([, i]) => this.pop[i]);
    const lead = this.cars[order[0][1]];
    // stuck in the same bend for a while: mutate harder and let a few strangers in
    this.stale = order[0][0] > this.best + 25 ? 0 : this.stale + 1;
    const heat = 1 + Math.min(1.6, Math.max(0, this.stale - 2) * 0.22);
    if (order[0][0] > this.best) { this.best = order[0][0]; this.champion = Float32Array.from(top[0]); }
    if (lead.done && !this.finishedAt) this.finishedAt = this.generation;
    const next = top.map((w) => Float32Array.from(w));
    if (this.stale > 4) for (let i = 0; i < 3; i++) next.push(this.#fresh());
    while (next.length < CARS) {
      const r = this.rand, a = top[Math.floor(r() * r() * ELITE)], b = top[Math.floor(r() * ELITE)], w = new Float32Array(SIZE);
      const rate = (r() < 0.5 ? 0.05 : 0.15) * heat, size = (r() < 0.7 ? 0.25 : 0.8) * heat, mix = r() < 0.6;
      for (let i = 0; i < SIZE; i++) {
        w[i] = mix && r() < 0.5 ? b[i] : a[i];
        if (r() < rate) w[i] += this.#gauss() * size;
      }
      next.push(w);
    }
    this.pop = next; this.generation++; this.last = lead.s;
    this.#line();
  }
}
