// Bot sederhana "pemain cukup baik" untuk kalibrasi dan uji otomatis.
import { Board, mulberry32, idx, rowOf, colOf } from '../js/board.js';

export function botChoose(board, rng, noise = 2.5) {
  const mv = board.findMoves();
  if (!mv.length) return null;
  const goals = board.goals;
  const needColor = new Set(goals.filter(g => g.t === 'gem' && g.have < g.n).map(g => g.c));
  const need = t => goals.some(g => g.t === t && g.have < g.n);
  const nJ = need('jelly'), nI = need('ice'), nS = need('stone'), nStar = need('star');
  const nItem = need('key') || need('animal');
  const boss = board.boss;
  let best = null, bs = -1e9;
  for (const m of mv) {
    let s = m.weight;
    if (m.combo) s += 10;
    for (const grp of m.groups) {
      for (const ci of grp.cells) {
        const cell = board.cells[ci];
        if (needColor.has(grp.t)) s += 1.5;
        if (nJ && cell.jelly) s += 2;
        if (nI && cell.ice) s += 3;
        if (nStar && cell.g && cell.g.star) s += 3;
        const r = rowOf(ci), c = colOf(ci);
        if (nS) for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && rr < 8 && cc < 8 && board.cells[idx(rr, cc)].stone > 0) s += 2; }
        if (nItem) for (let k = 0; k < r; k++) { const x = board.cells[idx(k, c)].g; if (x && x.item) { s += 3; break; } }
        if (boss && (boss.shield == null || grp.t === boss.shield)) s += 1;
      }
    }
    s += rng() * noise;
    if (s > bs) { bs = s; best = m; }
  }
  return best;
}

export function simulate(level, seed, noise = 2.5) {
  const b = new Board(level, { seed });
  const rng = mulberry32(seed * 7919 + 13);
  let guard = 0;
  while (b.state === 'play' && guard++ < 200) {
    const m = botChoose(b, rng, noise);
    if (!m) { return { won: false, score: b.score, error: 'no-moves', b }; }
    for (const _ of b.trySwap(m.a, m.b)) { void _; }
  }
  return { won: b.state === 'won', score: b.score, left: b.moves, b };
}
