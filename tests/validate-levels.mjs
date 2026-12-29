// P17: semua 500 level punya konfigurasi valid + simulasi bot tanpa galat + variasi.
import { readFileSync } from 'node:fs';
import { simulate } from '../tools/bot.mjs';
import { levelSignature } from '../js/level-gen.js';
const L = JSON.parse(readFileSync(new URL('../data/levels.json', import.meta.url)));
const worlds = JSON.parse(readFileSync(new URL('../data/worlds.json', import.meta.url))).worlds;
const errs = [];
const bad = (id, m) => errs.push(`level ${id}: ${m}`);
const GOALS = new Set(['gem', 'ice', 'jelly', 'key', 'stone', 'animal', 'star', 'score', 'boss']);
if (L.length !== 500) bad('-', 'jumlah level ' + L.length);
if (worlds.length !== 10) bad('-', 'jumlah dunia ' + worlds.length);
const sigs = new Map(), kinds = {}, byWorld = {};
L.forEach((lv, i) => {
  const id = i + 1;
  if (lv.id !== id) bad(id, 'id tidak berurutan');
  if (lv.w !== Math.ceil(id / 50) || lv.n !== ((id - 1) % 50) + 1) bad(id, 'dunia/nomor salah');
  if (!(lv.moves >= 5 && lv.moves <= 90)) bad(id, 'langkah di luar batas ' + lv.moves);
  if (!Array.isArray(lv.colors) || lv.colors.length < 3 || lv.colors.length > 7 || new Set(lv.colors).size !== lv.colors.length || lv.colors.some(c => !(c >= 0 && c <= 6))) bad(id, 'warna tidak valid');
  if (!Array.isArray(lv.map) || lv.map.length !== 8 || lv.map.some(r => typeof r !== 'string' || r.length !== 8 || /[^.#stu]/.test(r))) bad(id, 'peta tidak valid');
  for (const k of ['jelly', 'ice']) if (lv[k] && (lv[k].length !== 8 || lv[k].some(r => r.length !== 8 || /[^0-3]/.test(r)))) bad(id, k + ' tidak valid');
  if (lv.items && (lv.items.length !== 8 || lv.items.some(r => r.length !== 8 || /[^.KA*]/.test(r)))) bad(id, 'items tidak valid');
  if (!Array.isArray(lv.goals) || !lv.goals.length) bad(id, 'tanpa target');
  const play = []; let playable = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const ch = lv.map[r] && lv.map[r][c]; if (ch && ch !== '#') { playable++; play.push([r, c]); } }
  if (playable < 36) bad(id, 'sel bermain terlalu sedikit ' + playable);
  if (lv.items && lv.ice) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (/[KA]/.test(lv.items[r][c]) && lv.ice[r][c] !== '0') bad(id, 'item berada di sel es (tak bisa dibebaskan)');
  // konektivitas sel bermain
  if (play.length) {
    const seen = new Set([play[0].join()]), q = [play[0]];
    while (q.length) { const [r, c] = q.pop(); for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = [r + dr, c + dc]; if (lv.map[k[0]] && lv.map[k[0]][k[1]] && lv.map[k[0]][k[1]] !== '#' && !seen.has(k.join())) { seen.add(k.join()); q.push(k); } } }
    if (seen.size !== play.length) bad(id, 'sel bermain terputus');
  }
  const layer = (rows) => rows ? rows.reduce((a, r) => a + [...r].reduce((x, ch) => x + (+ch || 0), 0), 0) : 0;
  const cnt = (ch) => lv.map.reduce((a, r) => a + [...r].filter(x => x === ch).length, 0);
  const stones = cnt('s') + cnt('t') + cnt('u');
  for (const g of lv.goals || []) {
    kinds[g.t] = (kinds[g.t] || 0) + 1;
    if (!GOALS.has(g.t)) bad(id, 'jenis target tak dikenal ' + g.t);
    if (!(g.n > 0)) bad(id, 'target n <= 0');
    if (g.t === 'gem' && !lv.colors.includes(g.c)) bad(id, 'target warna tidak ada di papan');
    if (g.t === 'jelly' && g.n > layer(lv.jelly)) bad(id, 'target jelly > kapasitas');
    if (g.t === 'ice' && g.n > layer(lv.ice)) bad(id, 'target es > kapasitas');
    if (g.t === 'stone' && g.n > stones) bad(id, 'target batu > kapasitas');
    if (g.t === 'star' && lv.items && !lv.items.some(r => r.includes('*'))) bad(id, 'target bintang tanpa bintang di papan');
    if (g.t === 'key' && lv.colors.length < 1) bad(id, 'kunci');
  }
  if (id % 50 === 0) { if (!lv.boss || !(lv.boss.hp > 0) || !lv.boss.abilities || !lv.boss.abilities.length || !lv.goals.some(g => g.t === 'boss')) bad(id, 'boss tidak lengkap'); }
  else if (lv.boss) bad(id, 'boss di level non-boss');
  if (!(lv.s2 > 0 && lv.s3 > lv.s2)) bad(id, 'ambang bintang salah');
  if (!(lv.coins > 0)) bad(id, 'hadiah koin kosong');
  if (!(lv.d >= 1)) bad(id, 'kesulitan');
  const sig = levelSignature(lv);
  if (sigs.has(sig)) bad(id, 'konfigurasi sama dengan level ' + sigs.get(sig)); else sigs.set(sig, id);
  (byWorld[lv.w] = byWorld[lv.w] || []).push(lv);
});
// kesulitan bertahap per dunia (rata-rata langkah/target naik)
const avg = (a, f) => a.reduce((x, y) => x + f(y), 0) / a.length;
const diffs = Object.keys(byWorld).map(w => avg(byWorld[w], l => l.d));
for (let i = 1; i < diffs.length; i++) if (diffs[i] + 0.4 < diffs[i - 1]) bad('-', `kesulitan dunia ${i + 1} turun`);
// simulasi
let simErr = 0, won = 0, total = 0, zero = [];
const lastWins = {};
for (const lv of L) {
  let w = 0;
  for (let s = 1; s <= 3; s++) { let r; try { r = simulate(lv, s * 17 + lv.id); } catch (e) { simErr++; bad(lv.id, 'simulasi melempar galat: ' + e.message); continue; } if (r.error) { simErr++; bad(lv.id, 'simulasi: ' + r.error); } total++; if (r.won) { won++; w++; } }
  if (w === 0) zero.push(lv.id);
}
console.log('level:', L.length, '| tanda tangan unik:', sigs.size, '| jenis target:', JSON.stringify(kinds));
console.log('kesulitan rata-rata per dunia:', diffs.map(x => x.toFixed(1)).join(' '));
console.log(`simulasi bot: ${total} permainan, menang ${(100 * won / total).toFixed(0)}%, galat ${simErr}; level tak pernah dimenangkan bot (3 percobaan): ${zero.join(',') || '-'}`);
if (zero.length > 25) bad('-', 'terlalu banyak level yang bot tak pernah menangkan');
if (errs.length) { console.log('GAGAL:'); errs.slice(0, 40).forEach(e => console.log(' ', e)); process.exit(1); }
console.log('SEMUA 500 LEVEL VALID');
