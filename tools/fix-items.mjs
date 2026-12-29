// Memastikan kunci/hewan tidak berada di sel es (item kebal efek sehingga es di bawahnya tak bisa pecah) dan target es/jelly <= kapasitas.
import { readFileSync, writeFileSync } from 'node:fs';
const f = new URL('../data/levels.json', import.meta.url);
const L = JSON.parse(readFileSync(f));
const layer = (rows) => rows.reduce((a, r) => a + [...r].reduce((x, c) => x + (+c || 0), 0), 0);
const out = [];
for (const lv of L) {
  if (lv.items && lv.ice) {
    const ice = lv.ice.map(r => r.split(''));
    let n = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (/[KA]/.test(lv.items[r][c]) && ice[r][c] !== '0') { ice[r][c] = '0'; n++; }
    if (n) { lv.ice = ice.map(r => r.join('')); out.push(`${lv.id}: ${n} sel es di bawah item dibersihkan`); }
    for (const g of lv.goals) if (g.t === 'ice' && g.n > layer(lv.ice)) { out.push(`${lv.id}: target es ${g.n}->${layer(lv.ice)}`); g.n = layer(lv.ice); }
  }
}
writeFileSync(f, JSON.stringify(L));
console.log(out.join('\n') || 'tidak ada perubahan');
