// The network from the original Python project: eight numbers in, two out.
// Seven distance sensors and the speed go through two layers of tanh.
export const LAYERS = [8, 12, 8, 2];
export const SIZE = LAYERS.slice(1).reduce((n, out, i) => n + (LAYERS[i] + 1) * out, 0);

export function forward(w, input, out, trace) {
  let a = input, k = 0;
  for (let l = 1; l < LAYERS.length; l++) {
    const n = LAYERS[l], m = LAYERS[l - 1], b = l === LAYERS.length - 1 ? out : (trace ? new Float32Array(n) : buf[l]);
    for (let i = 0; i < n; i++) {
      let s = w[k++];
      for (let j = 0; j < m; j++) s += w[k++] * a[j];
      b[i] = Math.tanh(s);
    }
    if (trace) trace.push(b);
    a = b;
  }
  return out;
}
const buf = LAYERS.map((n) => new Float32Array(n));
