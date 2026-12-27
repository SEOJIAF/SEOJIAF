// Every night, and whenever somebody opens an issue called "drive": lay the road, breed the drivers, draw the picture.
//   GITHUB_TOKEN=… DRIVER=torvalds node drive/run.mjs      writes out/day.svg, out/night.svg and out/reply.md
import { mkdirSync, writeFileSync } from 'node:fs';
import { commits, layRoad } from './commits.mjs';
import { train, seedOf } from './train.mjs';
import { draw } from './picture.mjs';

const OWNER = process.env.OWNER || 'SEOJIAF', driver = /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(process.env.DRIVER || '') ? process.env.DRIVER : OWNER;
const weeks = await commits(OWNER, process.env.GITHUB_TOKEN), laid = layRoad(weeks);
const { acts, learned } = train(laid.road, seedOf(driver.toLowerCase())), best = acts.at(-1), first = acts[0];
mkdirSync('out', { recursive: true });
for (const kind of ['day', 'night']) writeFileSync(`out/${kind}.svg`, draw({ kind, laid, weeks, acts, driver }));

const got = laid.weeksAt(first.x, first.y), start = first.done ? 'made it on the very first try' : got < 1 ? 'did not even get out of the n' : `got ${got} week${got > 1 ? 's' : ''} into my year and crashed`;
writeFileSync('out/reply.md', best.done
  ? `Your drivers are up on [my profile](https://github.com/${OWNER}).\n\nGeneration 1 ${start}. Generation ${learned} was the first to reach the end, and generation ${best.generation} did it in **${best.time.toFixed(1)} seconds**.\n\nThe picture can take five minutes to change, because GitHub keeps a copy.\n`
  : `Your drivers are up on [my profile](https://github.com/${OWNER}), and I have to be honest: none of them made it. The best one got ${laid.weeksAt(best.x, best.y)} weeks into my year.\n\nThe road changes every night, so try again tomorrow.\n`);
console.log(`${driver}: ${acts.map((a) => `generation ${a.generation} ${a.done ? `finished in ${a.time.toFixed(1)} s` : `${Math.round(a.far * 100)}%`}`).join(', ')}`);
