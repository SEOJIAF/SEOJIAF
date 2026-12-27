// The signs under the picture. Change a line here and run: node drive/signs.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { write, width } from './text.mjs';

const GREEN = '#0b6e3f', BROWN = '#7b4a2a', W = 600, H = 150, w = 'fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';
const SIGNS = [
  ['murmur', 'Murmur', 'notes you can talk to', GREEN, '<path fill="#fff" fill-rule="evenodd" transform="translate(-3.8 -3.8) scale(1.61)" d="M28.4323 53.4527C42.2507 53.4527 53.4527 42.2507 53.4527 28.4323C53.4527 14.6139 42.2507 3.41187 28.4323 3.41187C14.6139 3.41187 3.41187 14.6139 3.41187 28.4323C3.41187 42.2507 14.6139 53.4527 28.4323 53.4527ZM39.9952 18.6686H36.7721C33.2905 18.6686 30.4681 21.4904 30.4681 24.9711V27.1509C30.4681 30.6317 33.2905 33.4534 36.7721 33.4534H39.9952C43.4768 33.4534 46.2992 30.6317 46.2992 27.1509V24.9711C46.2992 21.4904 43.4768 18.6686 39.9952 18.6686ZM20.0925 18.6686H16.8694C13.3878 18.6686 10.5654 21.4904 10.5654 24.9711V27.1509C10.5654 30.6317 13.3878 33.4534 16.8694 33.4534H20.0925C23.5741 33.4534 26.3965 30.6317 26.3965 27.1509V24.9711C26.3965 21.4904 23.5741 18.6686 20.0925 18.6686Z"/>'],
  ['askql', 'AskQL', 'ask a database in plain words', GREEN, `<path ${w} d="M8 18c0-18 68-18 68 0s-68 18-68 0v48c0 18 68 18 68 0V18M8 42c0 18 68 18 68 0"/>`],
  ['workspace', 'Skyro Workspace', 'the study app at my school', GREEN, `<path ${w} d="M6 14h72v62H6zM6 34h72M24 5v16M60 5v16"/><path fill="#fff" d="M18 45h14v9H18zM40 45h26v9H40zM18 60h26v9H18z"/>`],
  ['race', 'Race my AI', 'you against the red car', GREEN, '<path fill="#fff" d="M10 2h7v80h-7zM17 8h60v44H17z"/><path fill="#0b6e3f" d="M22 13h12.5v11.300H22zM47 13h12.5v11.300H47zM34.5 24.300H47v11.400H34.5zM59.5 24.300H72v11.400H59.5zM22 35.700h12.5V47H22zM47 35.700h12.5V47H47z"/>'],
  ['patrac', 'Patrac', 'spots stolen cars by their plate', GREEN, `<path ${w} d="M4 22V6h16M64 6h16v16M80 62v16H64M20 78H4V62"/><rect x="13" y="28" width="58" height="28" rx="5" fill="#fff"/><path fill="${GREEN}" d="M21 35h7v14h-7zM32 35h12v14H32zM48 35h15v14H48z"/>`],
  ['rovinka', 'Rovinka vs. Miloslavov', 'two villages go to war', BROWN, '<path fill="#fff" d="M2 44 21 26l19 18v32H2zM44 44l19-18 19 18v32H44z"/><path fill="#7b4a2a" d="M15 56h12v20H15zM57 56h12v20H57z"/><path fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" d="m32 2 20 18M52 2 32 20"/>'],
];
const fit = (text, size, font, track) => Math.min(size, size * 430 / width(text, size, font, track));
mkdirSync(new URL('../signs/', import.meta.url), { recursive: true });
for (const [id, name, line, color, mark] of SIGNS) {
  writeFileSync(new URL(`../signs/${id}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${name}: ${line}"><rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="15" fill="${color}"/><rect x="10.5" y="10.5" width="${W - 21}" height="${H - 21}" rx="11" fill="none" stroke="#fff" stroke-width="4"/><g transform="translate(34 33)">${mark}</g>${write(name, 142, 73, fit(name, 52, 'bold', -14), { font: 'bold', fill: '#fff', track: -14 })}${write(line, 142, 115, fit(line, 33, 'text', -10), { fill: '#fff', track: -10 })}</svg>\n`);
}
