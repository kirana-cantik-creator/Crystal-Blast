// Menambah langkah pada level yang hampir tak pernah dimenangkan bot kalibrasi, dan merapikan target jelly > kapasitas.
import { readFileSync, writeFileSync } from 'node:fs';
import { simulate } from './bot.mjs';
const f = new URL('../data/levels.json', import.meta.url);
const L = JSON.parse(readFileSync(f));
const rate = (lv, n = 12) => { let w = 0; for (let s = 1; s <= n; s++) if (simulate(lv, s * 31 + lv.id).won) w++; return w / n; };
const layer = (rows) => rows.reduce((a, r) => a + [...r].reduce((x, c) => x + (+c || 0), 0), 0);
let changed = [];
for (const lv of L) {
  for (const g of lv.goals) if (g.t === 'jelly') { const cap = layer(lv.jelly || []); if (g.n > cap) { changed.push(`${lv.id}: jelly ${g.n}->${cap}`); g.n = cap; } }
}
for (const lv of L) {
  if (lv.boss) continue;
  let r = rate(lv); if (r >= 0.25) continue;
  const m0 = lv.moves;
  while (r < 0.4 && lv.moves < 90) { lv.moves += 4; r = rate(lv); }
  changed.push(`${lv.id}: langkah ${m0}->${lv.moves} (menang bot ${(r * 100) | 0}%)`);
}
writeFileSync(f, JSON.stringify(L));
console.log(changed.join('\n'));
