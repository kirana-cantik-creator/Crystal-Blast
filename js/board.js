/* KIRANA CANTIK – CRYSTAL BLAST 3D
 * board.js — logika papan match-3 (murni, tanpa DOM, bisa diuji di Node).
 * Setiap aksi pemain menjadi generator yang menghasilkan "event" berurutan;
 * UI menganimasikan event satu per satu, tes headless cukup menjalankannya sampai habis.
 */
export const W = 8, H = 8, N = 64;
export const idx = (r, c) => r * W + c;
export const rowOf = (i) => i >> 3;
export const colOf = (i) => i & 7;

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const newStats = () => ({
  matches: 0, gemsCleared: 0, byColor: [0, 0, 0, 0, 0, 0, 0],
  made: { rh: 0, rv: 0, bomb: 0, rainbow: 0 }, specialsUsed: 0,
  maxCombo: 0, boosters: {}, combos: 0, stars: 0, items: 0, ice: 0, jelly: 0, stones: 0
});

const DIRS4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export class Board {
  constructor(level, opts = {}) {
    this.level = level;
    this.seed = opts.seed != null ? opts.seed >>> 0 : (Math.random() * 4294967296) >>> 0;
    this.rng = mulberry32(this.seed);
    this.perk = opts.perk || {};
    this.colors = level.colors.slice();
    this.nid = 1;
    this.cells = Array.from({ length: N }, () => ({ hole: false, stone: 0, ice: 0, jelly: 0, g: null }));
    this.score = 0;
    this.moves = level.moves + (opts.extraMoves || 0);
    this.totalMoves = this.moves;
    this.movesUsed = 0;
    this.bonusCoins = 0;
    this.state = 'play';
    this.stats = newStats();
    this.spawned = { key: 0, animal: 0 };
    this.lastRow = [];
    this.goals = level.goals.map(g => ({ t: g.t, c: g.c, n: g.n, have: 0 }));
    this.boss = null;
    this._loadLayout();
    if (level.boss) {
      const hp = (this.goals.find(g => g.t === 'boss') || { n: level.boss.hp }).n;
      this.boss = {
        name: level.boss.name, hp, abilities: (level.boss.abilities || []).map(a => ({ ...a })),
        shield: null, heals: 0
      };
      if (this.boss.abilities.some(a => a.type === 'shield')) this.boss.shield = this._pickShield();
    }
    this._initialFill();
    if (this.perk.startSpecial) this._placeStartSpecial(this.perk.startSpecial);
  }

  /* ---------- pembangunan papan ---------- */
  _loadLayout() {
    const L = this.level;
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const cell = this.cells[idx(r, c)];
      const ch = L.map[r][c];
      if (ch === '#') cell.hole = true;
      else if (ch === 's') cell.stone = 1;
      else if (ch === 't') cell.stone = 2;
      else if (ch === 'u') cell.stone = 3;
      if (!cell.hole && !cell.stone) {
        if (L.jelly) cell.jelly = +L.jelly[r][c] || 0;
        if (L.ice) cell.ice = +L.ice[r][c] || 0;
      }
    }
    for (let c = 0; c < W; c++) {
      let lr = -1;
      for (let r = 0; r < H; r++) if (!this.cells[idx(r, c)].hole) lr = r;
      this.lastRow[c] = lr;
    }
  }

  newGem(t) { return { id: this.nid++, t, s: null, item: null, a: 0, star: false, fr: null }; }

  _randColor() { return this.colors[(this.rng() * this.colors.length) | 0]; }

  _initialFill() {
    const L = this.level;
    for (let attempt = 0; attempt < 200; attempt++) {
      for (const cell of this.cells) cell.g = null;
      this.spawned = { key: 0, animal: 0 };
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
        const cell = this.cells[idx(r, c)];
        if (cell.hole || cell.stone) continue;
        const ch = L.items ? L.items[r][c] : '.';
        if (ch === 'K' || ch === 'A') {
          const g = this.newGem(-1);
          g.item = ch === 'K' ? 'key' : 'animal';
          g.a = (this.rng() * 4) | 0;
          this.spawned[g.item]++;
          cell.g = g;
          continue;
        }
        const bad = new Set();
        const at = (rr, cc) => { if (rr < 0 || cc < 0) return null; const x = this.cells[idx(rr, cc)].g; return x && x.t >= 0 ? x.t : null; };
        const l1 = at(r, c - 1), l2 = at(r, c - 2), u1 = at(r - 1, c), u2 = at(r - 2, c);
        if (l1 != null && l1 === l2) bad.add(l1);
        if (u1 != null && u1 === u2) bad.add(u1);
        const opts = this.colors.filter(x => !bad.has(x));
        const pool = opts.length ? opts : this.colors;
        const g = this.newGem(pool[(this.rng() * pool.length) | 0]);
        if (ch === '*') g.star = true;
        cell.g = g;
      }
      if (this.findMatches().length === 0 && this.findMoves().length > 0) return;
    }
    // cadangan: acak sampai valid
    for (let i = 0; i < 50; i++) { if (this._reshuffleNow()) return; }
  }

  _placeStartSpecial(kind) {
    const cand = [];
    for (let i = 0; i < N; i++) { const c = this.cells[i]; if (c.g && c.g.t >= 0 && !c.g.item && !c.g.s && !c.ice) cand.push(i); }
    if (!cand.length) return;
    const i = cand[(this.rng() * cand.length) | 0];
    const g = this.cells[i].g;
    if (kind === 'rocket') g.s = this.rng() < 0.5 ? 'rh' : 'rv'; else g.s = kind;
    if (g.s === 'rainbow') g.t = -1;
  }

  _pickShield() {
    return this.colors[(this.rng() * this.colors.length) | 0];
  }

  /* ---------- pencarian match ---------- */
  _mt(i) {
    const c = this.cells[i];
    const g = c.g;
    return g && g.t >= 0 && !g.item && !c.stone ? g.t : -1;
  }

  findMatches(prefer = []) {
    const runs = [];
    for (let r = 0; r < H; r++) {
      let c = 0;
      while (c < W) {
        const t = this._mt(idx(r, c));
        if (t < 0) { c++; continue; }
        let e = c + 1;
        while (e < W && this._mt(idx(r, e)) === t) e++;
        if (e - c >= 3) { const cells = []; for (let k = c; k < e; k++) cells.push(idx(r, k)); runs.push({ d: 'h', t, cells }); }
        c = e;
      }
    }
    for (let c = 0; c < W; c++) {
      let r = 0;
      while (r < H) {
        const t = this._mt(idx(r, c));
        if (t < 0) { r++; continue; }
        let e = r + 1;
        while (e < H && this._mt(idx(e, c)) === t) e++;
        if (e - r >= 3) { const cells = []; for (let k = r; k < e; k++) cells.push(idx(k, c)); runs.push({ d: 'v', t, cells }); }
        r = e;
      }
    }
    if (!runs.length) return [];
    const parent = runs.map((_, i) => i);
    const find = x => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
    const owner = new Map();
    runs.forEach((run, i) => run.cells.forEach(ci => {
      if (owner.has(ci)) { const a = find(i), b = find(owner.get(ci)); if (a !== b) parent[a] = b; }
      else owner.set(ci, i);
    }));
    const groups = new Map();
    runs.forEach((run, i) => {
      const k = find(i);
      if (!groups.has(k)) groups.set(k, { t: run.t, runs: [], cells: new Set() });
      const g = groups.get(k);
      g.runs.push(run);
      run.cells.forEach(ci => g.cells.add(ci));
    });
    const pref = new Set(prefer);
    const out = [];
    for (const g of groups.values()) {
      g.cells = [...g.cells];
      this._decide(g, pref);
      out.push(g);
    }
    return out;
  }

  _canHost(i) {
    const c = this.cells[i];
    return c.g && !c.g.s && !c.ice && !c.g.item;
  }

  _decide(group, pref) {
    group.kind = null; group.at = -1;
    const Hs = group.runs.filter(r => r.d === 'h'), Vs = group.runs.filter(r => r.d === 'v');
    const longest = group.runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
    const maxLen = longest.cells.length;
    let kind = null, cands = [];
    if (maxLen >= 5) { kind = 'rainbow'; cands = longest.cells.slice().sort((a, b) => Math.abs(a - longest.cells[longest.cells.length >> 1]) - Math.abs(b - longest.cells[longest.cells.length >> 1])); }
    else if (Hs.length && Vs.length) {
      kind = 'bomb';
      const inter = [];
      for (const h of Hs) for (const v of Vs) for (const ci of h.cells) if (v.cells.includes(ci)) inter.push(ci);
      cands = inter;
    } else if (maxLen === 4) {
      kind = longest.d === 'h' ? 'rv' : 'rh';
      const cs = longest.cells;
      cands = [cs[1], cs[2], cs[0], cs[3]];
    }
    if (!kind) return;
    // utamakan sel hasil tukar pemain
    const sorted = [...cands.filter(ci => pref.has(ci)), ...cands.filter(ci => !pref.has(ci)), ...group.cells];
    for (const ci of sorted) if (this._canHost(ci)) { group.kind = kind; group.at = ci; return; }
  }

  /* ---------- langkah valid ---------- */
  canSwap(a, b) {
    const ca = this.cells[a], cb = this.cells[b];
    if (!ca || !cb || ca.hole || cb.hole || ca.stone || cb.stone || !ca.g || !cb.g) return false;
    if (ca.ice || cb.ice) return false;
    if (ca.g.item && cb.g.item) return false;
    if ((ca.g.item && cb.g.s === 'rainbow') || (cb.g.item && ca.g.s === 'rainbow')) return false;
    const ra = rowOf(a), rb = rowOf(b), c1 = colOf(a), c2 = colOf(b);
    return Math.abs(ra - rb) + Math.abs(c1 - c2) === 1;
  }

  _isCombo(ga, gb) { return (ga.s && gb.s) || ga.s === 'rainbow' || gb.s === 'rainbow'; }

  _swapGems(a, b) { const t = this.cells[a].g; this.cells[a].g = this.cells[b].g; this.cells[b].g = t; }

  evalSwap(a, b) {
    if (!this.canSwap(a, b)) return null;
    const ga = this.cells[a].g, gb = this.cells[b].g;
    if (this._isCombo(ga, gb)) return { a, b, combo: true, groups: [], size: 8, weight: 12 };
    this._swapGems(a, b);
    const groups = this.findMatches([a, b]);
    this._swapGems(a, b);
    if (!groups.length) return null;
    let size = 0, weight = 0;
    for (const g of groups) {
      size += g.cells.length;
      weight += g.cells.length + (g.kind === 'rainbow' ? 8 : g.kind === 'bomb' ? 6 : g.kind ? 4 : 0);
    }
    return { a, b, combo: false, groups, size, weight };
  }

  findMoves() {
    const res = [];
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const a = idx(r, c);
      if (c + 1 < W) { const m = this.evalSwap(a, idx(r, c + 1)); if (m) res.push(m); }
      if (r + 1 < H) { const m = this.evalSwap(a, idx(r + 1, c)); if (m) res.push(m); }
    }
    return res;
  }

  hasMove() { return this.findMoves().length > 0; }

  hint() {
    const mv = this.findMoves();
    if (!mv.length) return null;
    mv.sort((x, y) => y.weight - x.weight);
    return mv[0];
  }

  /* ---------- tujuan ---------- */
  addGoal(t, n = 1) { for (const g of this.goals) if (g.t === t) g.have = Math.min(g.n, g.have + n); }
  addColorGoal(color) { for (const g of this.goals) if (g.t === 'gem' && g.c === color) g.have = Math.min(g.n, g.have + 1); }
  checkWin() {
    return this.goals.every(g => g.t === 'score' ? this.score >= g.n : g.have >= g.n);
  }
  goalProgress(g) { return g.t === 'score' ? Math.min(g.n, this.score) : g.have; }

  /* ---------- efek spesial ---------- */
  effectCells(i, g) {
    const r = rowOf(i), c = colOf(i), out = [];
    const add = (rr, cc) => { if (rr >= 0 && rr < H && cc >= 0 && cc < W && !this.cells[idx(rr, cc)].hole) out.push(idx(rr, cc)); };
    if (g.s === 'rh') for (let k = 0; k < W; k++) add(r, k);
    else if (g.s === 'rv') for (let k = 0; k < H; k++) add(k, c);
    else if (g.s === 'bomb') { for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) add(r + dr, c + dc); }
    else if (g.s === 'rainbow') {
      const present = {};
      for (let k = 0; k < N; k++) { const x = this.cells[k].g; if (x && x.t >= 0 && !x.item) present[x.t] = (present[x.t] || 0) + 1; }
      const ks = Object.keys(present);
      if (ks.length) {
        const col = +ks[(this.rng() * ks.length) | 0];
        for (let k = 0; k < N; k++) { const x = this.cells[k].g; if (x && x.t === col) out.push(k); }
      }
    }
    return out;
  }

  _hitStone(i, set, info) {
    if (set.has(i)) return;
    set.add(i);
    const cell = this.cells[i];
    cell.stone--;
    info.stoneHits.push(i);
    if (cell.stone === 0) { this.addGoal('stone', 1); this.stats.stones++; info.stoneBroken.push(i); }
  }

  /* ---------- proses clear + kaskade ---------- */
  *process(ctx = {}) {
    let prefer = ctx.prefer || [];
    let forced = ctx.forced || null;
    let fxPre = ctx.fx || [];
    let cascade = 0;
    for (let guard = 0; guard < 60; guard++) {
      const groups = this.findMatches(prefer);
      prefer = [];
      if (!groups.length && !(forced && forced.size)) break;
      cascade++;
      if (cascade > this.stats.maxCombo) this.stats.maxCombo = cascade;
      if (cascade >= 2) this.stats.combos++;
      const clear = new Set();
      const creates = [];
      for (const g of groups) {
        g.cells.forEach(i => clear.add(i));
        if (g.kind) creates.push({ i: g.at, s: g.kind });
        this.stats.matches++;
      }
      if (forced) { forced.forEach(i => clear.add(i)); forced = null; }
      const keep = new Set(creates.map(c => c.i));
      const fx = fxPre; fxPre = [];
      const queue = [...clear]; const done = new Set();
      while (queue.length) {
        const i = queue.pop();
        if (done.has(i)) continue; done.add(i);
        const g = this.cells[i].g;
        if (!g || !g.s || keep.has(i)) continue;
        const eff = this.effectCells(i, g);
        fx.push({ k: g.s, i, cells: eff.slice() });
        this.stats.specialsUsed++;
        for (const j of eff) if (!clear.has(j)) { clear.add(j); queue.push(j); }
      }
      keep.forEach(i => clear.delete(i));
      const info = { stoneHits: [], stoneBroken: [], iceBreaks: [], jellyBreaks: [] };
      const stoneSet = new Set();
      const cleared = [];
      let bossDmg = 0;
      const shield = this.boss ? this.boss.shield : null;
      const bossMul = this.perk.bossMul || 1;
      for (const i of clear) {
        const cell = this.cells[i];
        if (cell.hole) continue;
        if (cell.stone > 0) { this._hitStone(i, stoneSet, info); continue; }
        const g = cell.g;
        if (!g || g.item) continue;
        if (cell.ice > 0) { cell.ice--; this.addGoal('ice', 1); this.stats.ice++; info.iceBreaks.push(i); continue; }
        cell.g = null;
        cleared.push({ i, id: g.id, t: g.t, s: g.s, star: g.star });
        if (cell.jelly > 0) { cell.jelly--; this.addGoal('jelly', 1); this.stats.jelly++; info.jellyBreaks.push(i); }
        if (g.t >= 0) { this.addColorGoal(g.t); this.stats.byColor[g.t]++; }
        if (g.star) { this.addGoal('star', 1); this.stats.stars++; }
        this.stats.gemsCleared++;
        if (this.boss) bossDmg += 10 * (shield != null && g.t !== shield ? 0.3 : 1) * bossMul;
      }
      for (const cl of cleared) {
        const r = rowOf(cl.i), c = colOf(cl.i);
        for (const [dr, dc] of DIRS4) {
          const rr = r + dr, cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= H || cc >= W) continue;
          const j = idx(rr, cc);
          if (this.cells[j].stone > 0) this._hitStone(j, stoneSet, info);
        }
      }
      if (this.boss) {
        bossDmg += fx.length * 40 * bossMul;
        const bg = this.goals.find(g => g.t === 'boss');
        if (bg) bg.have = Math.min(bg.n, bg.have + Math.round(bossDmg));
      }
      for (const c of creates) {
        const g = this.cells[c.i].g;
        g.s = c.s;
        if (c.s === 'rainbow') g.t = -1;
        this.stats.made[c.s]++;
      }
      const mult = 1 + 0.5 * (cascade - 1);
      const gain = Math.round((cleared.length * 30 + creates.length * 100 + fx.length * 120) * mult * (this.perk.scoreMul || 1));
      this.score += gain;
      if (cascade >= 3) this.bonusCoins += cascade * 2;
      yield { type: 'clear', cleared, creates, fx, cascade, gain, ...info };
      yield* this.settleFall();
    }
  }

  *settleFall() {
    for (let g = 0; g < 30; g++) {
      const moved = this.gravity();
      if (moved) yield { type: 'fall' };
      const col = this.collectItems();
      if (col.length) { yield { type: 'collect', items: col }; continue; }
      if (!moved) break;
      break;
    }
  }

  collectItems() {
    const out = [];
    for (let c = 0; c < W; c++) {
      const r = this.lastRow[c];
      if (r < 0) continue;
      const i = idx(r, c), cell = this.cells[i];
      if (cell.g && cell.g.item) {
        out.push({ i, id: cell.g.id, item: cell.g.item, a: cell.g.a });
        this.addGoal(cell.g.item, 1);
        this.stats.items++;
        cell.g = null;
      }
    }
    return out;
  }

  _spawnPiece(inPlace) {
    // item (kunci / hewan)
    for (const kind of ['key', 'animal']) {
      const goal = this.goals.find(g => g.t === kind);
      if (!goal) continue;
      let onBoard = 0;
      for (const cell of this.cells) if (cell.g && cell.g.item === kind) onBoard++;
      if (this.spawned[kind] < goal.n && onBoard < 3 && !inPlace) {
        const used = this.totalMoves ? this.movesUsed / this.totalMoves : 0;
        const p = 0.10 + used * 0.5;
        if (this.rng() < p) {
          const g = this.newGem(-1);
          g.item = kind; g.a = (this.rng() * 4) | 0;
          this.spawned[kind]++;
          return g;
        }
      }
    }
    const g = this.newGem(this._randColor());
    if (this.goals.some(x => x.t === 'star') && this.rng() < (0.07 + (this.perk.starBoost || 0))) g.star = true;
    return g;
  }

  gravity() {
    let changed = false;
    for (let c = 0; c < W; c++) {
      let seg = [];
      let afterBarrier = false;
      const flush = () => {
        if (!seg.length) return;
        const gems = seg.map(r => this.cells[idx(r, c)].g).filter(Boolean);
        const m = seg.length - gems.length;
        let k = gems.length - 1;
        for (let j = seg.length - 1; j >= 0; j--) {
          const cell = this.cells[idx(seg[j], c)];
          if (k >= 0) { if (cell.g !== gems[k]) changed = true; cell.g = gems[k--]; }
          else {
            const g = this._spawnPiece(afterBarrier);
            g.fr = afterBarrier ? null : seg[0] - (m - j);
            cell.g = g; changed = true;
          }
        }
        seg = [];
      };
      for (let r = 0; r < H; r++) {
        const cell = this.cells[idx(r, c)];
        if (cell.hole) continue;
        if (cell.stone > 0 || (cell.ice > 0 && cell.g)) { flush(); afterBarrier = true; continue; }
        seg.push(r);
      }
      flush();
    }
    return changed;
  }

  /* ---------- tukar permata ---------- */
  *trySwap(a, b) {
    if (this.state !== 'play' || this.moves <= 0) return false;
    if (!this.canSwap(a, b)) { yield { type: 'invalid', a, b }; return false; }
    const ga = this.cells[a].g, gb = this.cells[b].g;
    const combo = this._isCombo(ga, gb);
    this._swapGems(a, b);
    let groups = [];
    if (!combo) groups = this.findMatches([a, b]);
    if (!combo && !groups.length) {
      yield { type: 'swap', a, b };
      this._swapGems(a, b);
      yield { type: 'invalid', a, b, back: true };
      return false;
    }
    this.moves--; this.movesUsed++;
    yield { type: 'swap', a, b, valid: true };
    if (combo) {
      const { forced, fx } = this._comboEffect(a, b);
      this.bonusCoins += 8;
      yield* this.process({ forced, fx, prefer: [a, b] });
    } else {
      yield* this.process({ prefer: [a, b] });
    }
    yield* this._finishMove();
    return true;
  }

  _comboEffect(a, b) {
    const ga = this.cells[a].g, gb = this.cells[b].g;
    const forced = new Set([a, b]);
    const fx = [];
    const ra = rowOf(b), ca = colOf(b);
    const addArea = (r0, r1, c0, c1) => {
      for (let r = Math.max(0, r0); r <= Math.min(H - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(W - 1, c1); c++) if (!this.cells[idx(r, c)].hole) forced.add(idx(r, c));
    };
    const rbA = ga.s === 'rainbow', rbB = gb.s === 'rainbow';
    if (rbA || rbB) {
      const rbIdx = rbA ? a : b, other = rbA ? gb : ga, otherIdx = rbA ? b : a;
      const rb = this.cells[rbIdx].g;
      rb.s = null; rb.t = -1;
      if (rbA && rbB) {
        addArea(0, H - 1, 0, W - 1);
        fx.push({ k: 'rainbow-all', i: rbIdx, cells: [...forced] });
      } else {
        const col = other.t;
        const targets = [];
        for (let k = 0; k < N; k++) { const x = this.cells[k].g; if (x && x.t === col && !x.item) targets.push(k); }
        const oSpecial = other.s;
        if (oSpecial === 'rh' || oSpecial === 'rv') {
          for (const k of targets) { const x = this.cells[k].g; if (!this.cells[k].ice) x.s = this.rng() < 0.5 ? 'rh' : 'rv'; }
        } else if (oSpecial === 'bomb') {
          for (const k of targets) { const x = this.cells[k].g; if (!this.cells[k].ice) x.s = 'bomb'; }
        } else { other.s = null; }
        targets.forEach(k => forced.add(k));
        fx.push({ k: 'rainbow-color', i: rbIdx, cells: targets.slice(), color: col });
        if (!oSpecial) this.cells[otherIdx].g.s = null;
      }
    } else {
      const sa = ga.s, sb = gb.s;
      ga.s = null; gb.s = null;
      const rocket = s => s === 'rh' || s === 'rv';
      if (rocket(sa) && rocket(sb)) {
        addArea(ra, ra, 0, W - 1); addArea(0, H - 1, ca, ca);
        fx.push({ k: 'cross', i: b, cells: [...forced] });
      } else if (sa === 'bomb' && sb === 'bomb') {
        addArea(ra - 3, ra + 3, ca - 3, ca + 3);
        fx.push({ k: 'mega-bomb', i: b, cells: [...forced] });
      } else {
        addArea(ra - 1, ra + 1, 0, W - 1); addArea(0, H - 1, ca - 1, ca + 1);
        fx.push({ k: 'big-cross', i: b, cells: [...forced] });
      }
    }
    return { forced, fx };
  }

  /* ---------- akhir langkah ---------- */
  *_finishMove() {
    if (this.checkWin()) { yield* this._winSequence(); return; }
    if (this.moves <= 0) { this.state = 'lost'; yield { type: 'lose' }; return; }
    if (this.boss) { yield* this._bossTurn(); }
    yield* this._ensureMoves();
    if (this.checkWin()) { yield* this._winSequence(); }
  }

  *_winSequence() {
    this.state = 'bonus';
    let rem = Math.min(this.moves, 8);
    const extraScore = this.moves * 250;
    for (let k = 0; k < rem; k++) {
      const cand = [];
      for (let i = 0; i < N; i++) { const c = this.cells[i]; if (c.g && c.g.t >= 0 && !c.g.item && !c.g.s && !c.ice) cand.push(i); }
      if (!cand.length) break;
      const i = cand[(this.rng() * cand.length) | 0];
      const g = this.cells[i].g;
      g.s = this.rng() < 0.4 ? 'rh' : this.rng() < 0.5 ? 'rv' : 'bomb';
      yield { type: 'bonusSpecial', i };
      yield* this.process({ forced: new Set([i]), fx: [] });
    }
    this.score += extraScore;
    this.moves = 0;
    this.state = 'won';
    yield { type: 'win' };
  }

  *_ensureMoves() {
    for (let k = 0; k < 8; k++) {
      if (this.findMatches().length || this.hasMove()) return;
      yield* this.shuffle(true);
    }
  }

  /* ---------- boss ---------- */
  *_bossTurn() {
    const b = this.boss;
    const bg = this.goals.find(g => g.t === 'boss');
    for (const ab of b.abilities) {
      if (this.movesUsed % ab.every !== 0) continue;
      if (ab.type === 'stone' || ab.type === 'ice') {
        const cand = [];
        for (let i = 0; i < N; i++) { const c = this.cells[i]; if (c.g && c.g.t >= 0 && !c.g.item && !c.g.s && !c.ice && !c.stone) cand.push(i); }
        const picked = [];
        for (let k = 0; k < ab.power && cand.length; k++) { const j = (this.rng() * cand.length) | 0; picked.push(cand.splice(j, 1)[0]); }
        for (const i of picked) {
          const cell = this.cells[i];
          if (ab.type === 'stone') { cell.g = null; cell.stone = ab.hp || 1; } else cell.ice = 1;
        }
        yield { type: 'boss', ab: ab.type, cells: picked };
        if (ab.type === 'stone') yield* this.settleFall();
      } else if (ab.type === 'heal') {
        if (bg) { const h = Math.round(bg.n * ab.power / 100); bg.have = Math.max(0, bg.have - h); b.heals += h; yield { type: 'boss', ab: 'heal', amount: h }; }
      } else if (ab.type === 'shield') {
        let s = this._pickShield();
        if (this.colors.length > 1) for (let k = 0; k < 6 && s === b.shield; k++) s = this._pickShield();
        b.shield = s;
        yield { type: 'boss', ab: 'shield', color: s };
      } else if (ab.type === 'scramble') {
        yield* this.shuffle(false, true);
      }
    }
    yield* this.process();
  }

  /* ---------- shuffle ---------- */
  _reshuffleNow() {
    const slots = [];
    for (let i = 0; i < N; i++) { const c = this.cells[i]; if (!c.hole && !c.stone && c.g && !c.ice) slots.push(i); }
    if (slots.length < 4) return true;
    const gems = slots.map(i => this.cells[i].g);
    for (let attempt = 0; attempt < 80; attempt++) {
      for (let k = gems.length - 1; k > 0; k--) { const j = (this.rng() * (k + 1)) | 0; [gems[k], gems[j]] = [gems[j], gems[k]]; }
      slots.forEach((i, k) => { this.cells[i].g = gems[k]; });
      if (!this.findMatches().length && this.findMoves().length) return true;
    }
    // acak ulang warna biasa
    for (let attempt = 0; attempt < 200; attempt++) {
      for (const i of slots) { const g = this.cells[i].g; if (g.t >= 0 && !g.item) g.t = this._randColor(); }
      if (!this.findMatches().length && this.findMoves().length) return true;
    }
    return false;
  }

  *shuffle(auto = false, boss = false) {
    this._reshuffleNow();
    yield { type: 'shuffle', auto, boss };
    yield* this.settleFall();
    yield* this.process();
  }

  /* ---------- booster ---------- */
  canUse(kind, i) {
    if (this.state !== 'play') return false;
    if (kind === 'shuffle' || kind === 'lightning') return true;
    const cell = this.cells[i];
    if (!cell || cell.hole) return false;
    if (kind === 'hammer') return cell.stone > 0 || !!(cell.g && !cell.g.item);
    if (kind === 'rocket' || kind === 'bomb' || kind === 'rainbow') return !!(cell.g && cell.g.t >= 0 && !cell.g.item && !cell.g.s && !cell.ice);
    return false;
  }

  *useBooster(kind, i) {
    if (!this.canUse(kind, i)) { yield { type: 'invalid-booster' }; return false; }
    this.stats.boosters[kind] = (this.stats.boosters[kind] || 0) + 1;
    if (kind === 'shuffle') {
      yield* this.shuffle(false);
      yield* this._ensureMoves();
    } else if (kind === 'hammer') {
      yield { type: 'booster', kind, cells: [i] };
      yield* this.process({ forced: new Set([i]), fx: [{ k: 'hammer', i, cells: [i] }] });
    } else if (kind === 'lightning') {
      const pri = [], rest = [];
      for (let k = 0; k < N; k++) {
        const c = this.cells[k];
        if (c.hole) continue;
        if (c.stone > 0 || c.ice > 0 || (c.jelly > 0 && c.g && !c.g.item)) pri.push(k);
        else if (c.g && !c.g.item) rest.push(k);
      }
      const pick = [];
      const take = arr => { while (pick.length < 7 && arr.length) pick.push(arr.splice((this.rng() * arr.length) | 0, 1)[0]); };
      take(pri); take(rest);
      yield { type: 'booster', kind, cells: pick };
      yield* this.process({ forced: new Set(pick), fx: [{ k: 'lightning', i: pick[0] || 0, cells: pick.slice() }] });
    } else {
      const g = this.cells[i].g;
      g.s = kind === 'rocket' ? (this.rng() < 0.5 ? 'rh' : 'rv') : kind;
      if (g.s === 'rainbow') g.t = -1;
      yield { type: 'booster', kind, cells: [i], place: true };
      yield* this.process();
    }
    if (this.state === 'play') {
      if (this.checkWin()) yield* this._winSequence();
      else yield* this._ensureMoves();
    }
    return true;
  }

  addMoves(n) { this.moves += n; this.totalMoves += n; if (this.state === 'lost') this.state = 'play'; }

  /* ---------- util ---------- */
  gemAt(i) { return this.cells[i].g; }
  boardColorsPresent() { const s = new Set(); for (const c of this.cells) if (c.g && c.g.t >= 0) s.add(c.g.t); return [...s]; }
}

export function runAll(gen) { let n = 0; let last; for (last of gen) n++; return n; }
