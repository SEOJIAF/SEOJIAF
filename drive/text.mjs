// A picture on GitHub cannot load a font, so every word is drawn as outlines (Overpass, see ground/OFL.txt).
import { readFileSync } from 'node:fs';
const FONTS = JSON.parse(readFileSync(new URL('ground/glyphs.json', import.meta.url)));
export function width(text, size, font = 'text', track = 0) { let w = 0; for (const c of text) w += ((FONTS[font][c]?.[0] ?? 500) + track) * size / 1000; return w; }
export function write(text, x, y, size, { font = 'text', fill = '#23231e', align = 'left', track = 0, more = '' } = {}) {
  let at = 0, d = ''; const w = width(text, size, font, track), k = size / 1000;
  for (const c of text) { const g = FONTS[font][c]; if (g?.[1]) d += `<path transform="translate(${Math.round(at)})" d="${g[1]}"/>`; at += (g?.[0] ?? 500) + track; }
  const x0 = align === 'middle' ? x - w / 2 : align === 'right' ? x - w : x;
  return `<g fill="${fill}" transform="translate(${x0.toFixed(1)} ${y}) scale(${k})" ${more}>${d}</g>`;
}
