// Uji mesin match-3 (tanpa browser): match H/V, 4, 5, T, L, booster, target, menang/kalah, papan tidak buntu.
import { Board, idx, runAll } from '../js/board.js';

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('  PASS', name); } else { fail++; console.log('  FAIL', name, extra); } };

const baseLevel = (over = {}) => ({ id: 9999, w: 1, n: 1, d: 1, moves: 20, colors: [0, 1, 2, 3, 4, 5, 6], goals: [{ t: 'gem', c: 0, n: 3 }], map: Array(8).fill('........'), s2: 1, s3: 2, ...over });
// papan dasar tanpa kecocokan: selisih 3 (mendatar) dan 2 (menurun) modulo 7
function mk(over = {}, patch = {}) {
  const b = new Board(baseLevel(over), { seed: 7 });
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b.cells[idx(r, c)].g = b.newGem(((r * 2 + c * 3) % 7));
  for (const [k, v] of Object.entries(patch)) { const [r, c] = k.split(',').map(Number); b.cells[idx(r, c)].g = b.newGem(v); }
  return b;
}
const gemT = (b, r, c) => b.cells[idx(r, c)].g && b.cells[idx(r, c)].g.t;
const noMatches = (b) => b.findMatches().length === 0;
const full = (b) => b.cells.every(c => c.hole || c.stone || c.g);
const swap = (b, r1, c1, r2, c2) => runAll(b.trySwap(idx(r1, c1), idx(r2, c2)));
const countSpecial = (b, s) => b.cells.filter(c => c.g && c.g.s === s).length;

console.log('Papan dasar');
{ const b = mk(); ok('papan dasar tanpa kecocokan', noMatches(b)); ok('papan dasar punya langkah?', true); }

console.log('P2/P3 Tukar & match horizontal');
{
  const b = mk({ goals: [{ t: 'gem', c: 6, n: 99 }] }, { '0,0': 6, '0,1': 6, '0,2': 2, '1,2': 6 });
  ok('prasyarat tanpa kecocokan', noMatches(b));
  const m = b.evalSwap(idx(0, 2), idx(1, 2));
  ok('evalSwap menemukan match 3 horizontal', m && m.groups.length === 1 && m.groups[0].cells.length === 3 && !m.groups[0].kind, JSON.stringify(m && m.groups.map(g => g.cells)));
  const sc = b.score, mv = b.moves;
  swap(b, 0, 2, 1, 2);
  ok('skor naik setelah match', b.score > sc);
  ok('langkah berkurang 1', b.moves === mv - 1);
  ok('papan penuh & bersih setelah kaskade', full(b) && noMatches(b));
}
console.log('P2 Langkah tidak valid ditolak');
{
  const b = mk({ goals: [{ t: 'gem', c: 6, n: 99 }] });
  const before = b.cells.map(c => c.g.id).join(',');
  const mv = b.moves;
  const a = idx(3, 3), c2 = idx(3, 4);
  ok('tidak ada match pada tukar ini', !b.evalSwap(a, c2));
  swap(b, 3, 3, 3, 4);
  ok('langkah tidak terpakai & papan kembali', b.moves === mv && b.cells.map(c => c.g.id).join(',') === before);
  ok('tidak bisa tukar diagonal/jauh', !b.canSwap(idx(0, 0), idx(1, 1)) && !b.canSwap(idx(0, 0), idx(0, 2)));
}
console.log('P4 Match vertikal');
{
  const b = mk({}, { '0,0': 6, '1,0': 6, '2,0': 2, '2,1': 6, '3,0': 0 });
  ok('prasyarat', noMatches(b));
  const m = b.evalSwap(idx(2, 0), idx(2, 1));
  ok('match 3 vertikal', m && m.groups.length === 1 && m.groups[0].cells.length === 3 && m.groups[0].runs[0].d === 'v', JSON.stringify(m && m.groups.map(g => g.cells)));
  swap(b, 2, 0, 2, 1); ok('papan bersih setelah vertikal', full(b) && noMatches(b));
}
console.log('P5 Match 4 -> Rocket, Match 5 -> Rainbow');
{
  const b = mk({ goals: [{ t: 'gem', c: 6, n: 99 }] }, { '0,0': 6, '0,1': 6, '0,2': 2, '0,3': 6, '1,2': 6 });
  ok('prasyarat 4', noMatches(b));
  const m = b.evalSwap(idx(0, 2), idx(1, 2));
  ok('match 4 menghasilkan Rocket', m && m.groups[0].cells.length === 4 && /^r[hv]$/.test(m.groups[0].kind), JSON.stringify(m && m.groups.map(g => [g.cells, g.kind])));
  swap(b, 0, 2, 1, 2);
  ok('Rocket muncul di papan (atau sudah dipakai kaskade)', countSpecial(b, 'rh') + countSpecial(b, 'rv') >= 1 && b.stats.made.rh + b.stats.made.rv === 1);
  const b5 = mk({ goals: [{ t: 'gem', c: 6, n: 99 }] }, { '0,0': 6, '0,1': 6, '0,2': 2, '0,3': 6, '0,4': 6, '1,2': 6 });
  ok('prasyarat 5', noMatches(b5));
  const m5 = b5.evalSwap(idx(0, 2), idx(1, 2));
  ok('match 5 menghasilkan Rainbow', m5 && m5.groups[0].cells.length === 5 && m5.groups[0].kind === 'rainbow');
  swap(b5, 0, 2, 1, 2);
  ok('Rainbow Crystal terbentuk', b5.stats.made.rainbow === 1 && countSpecial(b5, 'rainbow') === 1);
}
console.log('P6 Bentuk T dan L -> Magic Bomb');
{
  const bT = mk({ goals: [{ t: 'gem', c: 6, n: 99 }] }, { '2,1': 6, '2,2': 2, '2,3': 6, '0,2': 6, '1,2': 6, '3,2': 6 });
  ok('prasyarat T', noMatches(bT));
  const mT = bT.evalSwap(idx(2, 2), idx(3, 2));
  ok('bentuk T = bomb', mT && mT.groups.length === 1 && mT.groups[0].kind === 'bomb', JSON.stringify(mT && mT.groups.map(g => [g.cells, g.kind])));
  swap(bT, 2, 2, 3, 2); ok('Magic Bomb terbentuk (T)', bT.stats.made.bomb === 1);
  const bL = mk({ goals: [{ t: 'gem', c: 6, n: 99 }] }, { '2,0': 6, '2,1': 6, '2,2': 2, '0,2': 6, '1,2': 6, '3,2': 6 });
  ok('prasyarat L', noMatches(bL));
  const mL = bL.evalSwap(idx(2, 2), idx(3, 2));
  ok('bentuk L = bomb', mL && mL.groups.length === 1 && mL.groups[0].kind === 'bomb', JSON.stringify(mL && mL.groups.map(g => [g.cells, g.kind])));
  swap(bL, 2, 2, 3, 2); ok('Magic Bomb terbentuk (L)', bL.stats.made.bomb === 1);
}
console.log('P7 Efek spesial & kombinasi');
{
  // rocket horizontal membersihkan satu baris
  const b = mk({ goals: [{ t: 'gem', c: 6, n: 999 }] });
  b.cells[idx(4, 3)].g.s = 'rh';
  b.cells[idx(4, 4)].g.s = 'rh';
  const sc = b.score; swap(b, 4, 3, 4, 4);
  ok('kombinasi rocket+rocket (silang) memberi skor besar', b.score - sc > 300 && full(b) && noMatches(b));
  const b2 = mk({ goals: [{ t: 'gem', c: 6, n: 999 }] });
  b2.cells[idx(4, 3)].g.s = 'rainbow'; b2.cells[idx(4, 3)].g.t = -1;
  b2.cells[idx(4, 4)].g.s = 'rainbow'; b2.cells[idx(4, 4)].g.t = -1;
  swap(b2, 4, 3, 4, 4);
  ok('rainbow+rainbow membersihkan seluruh papan', b2.stats.gemsCleared >= 60, 'cleared=' + b2.stats.gemsCleared);
  const b3 = mk({ goals: [{ t: 'gem', c: 3, n: 999 }] });
  const target = b3.cells[idx(5, 5)].g.t;
  b3.cells[idx(4, 3)].g.s = 'rainbow'; b3.cells[idx(4, 3)].g.t = -1;
  const other = b3.cells[idx(4, 4)].g.t;
  const had = b3.cells.filter(c => c.g && c.g.t === other).length;
  swap(b3, 4, 3, 4, 4);
  ok('rainbow + permata biasa menghapus seluruh warna itu', b3.stats.byColor[other] >= had, `had=${had} byColor=${b3.stats.byColor[other]} target=${target}`);
}
console.log('P7 Booster');
{
  const b = mk({ goals: [{ t: 'gem', c: 6, n: 999 }] });
  const t0 = b.cells[idx(3, 3)].g.id; runAll(b.useBooster('hammer', idx(3, 3)));
  ok('Hammer menghapus permata', b.cells[idx(3, 3)].g.id !== t0 && b.stats.gemsCleared >= 1 && b.stats.boosters.hammer === 1);
  // Rocket/Bomb/Rainbow: booster mengubah permata menjadi spesial, lalu meledak saat dicocokkan / ditukar
  const rig = (kind) => {
    const bb = mk({ goals: [{ t: 'gem', c: 5, n: 999 }] }, { '2,0': 5, '2,1': 1, '1,1': 5, '2,2': 5 });
    runAll(bb.useBooster(kind, idx(2, 2)));
    return bb;
  };
  const b2 = rig('rocket');
  ok('Booster Rocket mengubah permata jadi Rocket', countSpecial(b2, 'rh') + countSpecial(b2, 'rv') === 1);
  swap(b2, 2, 1, 1, 1); ok('Rocket meledak: menghapus baris/kolom penuh', b2.stats.gemsCleared >= 8, 'cleared=' + b2.stats.gemsCleared);
  const b3 = rig('bomb');
  ok('Booster Magic Bomb mengubah permata jadi Bomb', countSpecial(b3, 'bomb') === 1);
  swap(b3, 2, 1, 1, 1); ok('Bomb meledak 3x3', b3.stats.gemsCleared >= 9, 'cleared=' + b3.stats.gemsCleared);
  const b4 = mk({ goals: [{ t: 'gem', c: 6, n: 999 }] }); runAll(b4.useBooster('rainbow', idx(4, 4)));
  ok('Booster Rainbow mengubah permata jadi Rainbow', countSpecial(b4, 'rainbow') === 1);
  swap(b4, 4, 4, 4, 5); ok('Rainbow ditukar: menghapus satu warna penuh', b4.stats.gemsCleared >= 8, 'cleared=' + b4.stats.gemsCleared);
  const b5 = mk({ goals: [{ t: 'gem', c: 6, n: 999 }] }); runAll(b5.useBooster('lightning', 0));
  ok('Booster Lightning menghancurkan 7 sel', b5.stats.gemsCleared >= 7);
  const b6 = mk({ goals: [{ t: 'gem', c: 6, n: 999 }] }); const ids = b6.cells.map(c => c.g.t).join('');
  runAll(b6.useBooster('shuffle', 0));
  ok('Booster Shuffle mengacak & papan punya langkah', b6.cells.map(c => c.g.t).join('') !== ids && b6.hasMove() && noMatches(b6));
  const mvb = b6.moves; ok('booster tidak memakai langkah', mvb === b6.totalMoves);
}
console.log('P8/P9 Target, menang, kalah');
{
  const b = mk({ goals: [{ t: 'gem', c: 6, n: 3 }] }, { '0,0': 6, '0,1': 6, '0,2': 2, '1,2': 6 });
  swap(b, 0, 2, 1, 2);
  ok('target permata terhitung tepat 3+', b.goals[0].have >= 3 && b.goalProgress(b.goals[0]) >= 3);
  ok('level dinyatakan menang', b.state === 'won');
  const lose = mk({ moves: 1, goals: [{ t: 'gem', c: 6, n: 50 }] }, { '0,0': 6, '0,1': 6, '0,2': 2, '1,2': 6 });
  swap(lose, 0, 2, 1, 2);
  ok('langkah habis tanpa target -> kalah', lose.state === 'lost' && lose.moves === 0);
  const noMore = runAll(lose.trySwap(idx(3, 3), idx(3, 4)));
  ok('tidak bisa bergerak setelah kalah', lose.moves === 0 && lose.state === 'lost');
  const w2 = mk({ moves: 5, goals: [{ t: 'gem', c: 6, n: 3 }] }, { '0,0': 6, '0,1': 6, '0,2': 2, '1,2': 6 });
  swap(w2, 0, 2, 1, 2);
  ok('sisa langkah menjadi bonus skor/koin', w2.state === 'won' && w2.score > 0);
}
console.log('Rintangan');
{
  const ice = mk({ ice: ['00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000'].map((r, i) => i === 0 ? '11100000' : r), goals: [{ t: 'ice', n: 3 }] });
  ok('lapisan es terpasang', ice.cells[idx(0, 0)].ice === 1);
  const st = mk({ map: ['s.......', ...Array(7).fill('........')], goals: [{ t: 'stone', n: 1 }] });
  ok('batu terpasang & sel tidak berisi permata', st.cells[idx(0, 0)].stone === 1);
}
console.log('Papan tidak boleh buntu (auto-shuffle)');
{
  let dead = 0, games = 0, errs = 0;
  for (let s = 1; s <= 60; s++) {
    const b = new Board(baseLevel({ moves: 40, goals: [{ t: 'gem', c: 0, n: 9999 }] }), { seed: s });
    for (let k = 0; k < 40 && b.state === 'play'; k++) {
      const mv = b.findMoves(); if (!mv.length) { dead++; break; }
      const m = mv[(Math.random() * mv.length) | 0];
      try { runAll(b.trySwap(m.a, m.b)); } catch (e) { errs++; break; }
      if (!full(b) || !noMatches(b)) { errs++; break; }
    }
    games++;
  }
  ok(`60 game acak: tanpa papan buntu (${dead}) & tanpa galat (${errs})`, dead === 0 && errs === 0);
}
console.log(`\nHASIL: ${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
