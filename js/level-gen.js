/* level-gen.js — generator konfigurasi level (dipakai build-time untuk 500 level
 * dan runtime untuk Tantangan Harian). Deterministik: seed sama => level sama. */
import { mulberry32 } from './board.js';

export const LEVELS_PER_WORLD = 50;
export const WORLDS = 10;

const SHAPES = {
  full: ['........', '........', '........', '........', '........', '........', '........', '........'],
  corners: ['##....##', '#......#', '........', '........', '........', '........', '#......#', '##....##'],
  diamond: ['###..###', '##....##', '#......#', '........', '........', '#......#', '##....##', '###..###'],
  hourglass: ['........', '#......#', '##....##', '###..###', '###..###', '##....##', '#......#', '........'],
  heart: ['#..##..#', '........', '........', '........', '#......#', '##....##', '###..###', '###..###'],
  stairs: ['#.......', '##......', '###.....', '........', '........', '.....###', '......##', '.......#'],
  ring: ['........', '........', '........', '...##...', '...##...', '........', '........', '........'],
  xshape: ['#......#', '.#....#.', '..#..#..', '........', '........', '..#..#..', '.#....#.', '#......#'],
  castle: ['.#.##.#.', '........', '........', '........', '........', '........', '........', '........'],
  cross: ['##....##', '##....##', '........', '........', '........', '........', '##....##', '##....##'],
  sidebars: ['#......#', '#......#', '#......#', '#......#', '#......#', '#......#', '#......#', '#......#'],
  bowl: ['........', '........', '........', '#......#', '#......#', '##....##', '###..###', '####.###']
};
const SHAPE_KEYS = Object.keys(SHAPES);

const PATTERNS = {
  border: (r, c) => r === 0 || r === 7 || c === 0 || c === 7,
  inner: (r, c) => r >= 2 && r <= 5 && c >= 2 && c <= 5,
  center2: (r, c) => r >= 3 && r <= 4 && c >= 2 && c <= 5,
  rowsAlt: (r) => r % 2 === 1,
  colsAlt: (r, c) => c % 2 === 0,
  checker: (r, c) => (r + c) % 2 === 0,
  diag: (r, c) => Math.abs(r - c) <= 1 || Math.abs(r + c - 7) <= 1,
  bottom3: (r) => r >= 5,
  top3: (r) => r <= 2,
  left: (r, c) => c < 4,
  right: (r, c) => c >= 4,
  stripes: (r) => r % 3 === 0,
  frame: (r, c) => r === 1 || r === 6 || c === 1 || c === 6,
  plus: (r, c) => (r >= 3 && r <= 4) || (c >= 3 && c <= 4),
  blocks: (r, c) => ((r >> 1) + (c >> 1)) % 2 === 0,
  scatter: () => true
};
const JELLY_PATS = ['border', 'inner', 'rowsAlt', 'checker', 'bottom3', 'top3', 'left', 'stripes', 'frame', 'plus', 'blocks', 'diag', 'colsAlt', 'scatter'];
const ICE_PATS = ['center2', 'plus', 'diag', 'checker', 'blocks', 'frame', 'inner', 'scatter', 'stripes'];
const STONE_PATS = ['scatter', 'diag', 'checker', 'colsAlt', 'frame', 'scatter'];

export const UNLOCK = { score: 8, jelly: 5, star: 12, key: 30, ice: 60, stone: 90, animal: 130, mix: 150 };

const WORLD_WEIGHTS = {
  1: { gem: 4, jelly: 3, star: 2, score: 1, key: 2 },
  2: { gem: 2, key: 4, jelly: 2, star: 2, score: 1 },
  3: { ice: 5, gem: 2, jelly: 1, key: 1, star: 1, score: 1 },
  4: { stone: 5, gem: 2, jelly: 2, ice: 1, star: 1 },
  5: { star: 4, gem: 3, animal: 3, jelly: 1, ice: 1, key: 1 },
  6: { jelly: 4, animal: 3, gem: 2, key: 2, ice: 2, mix: 2 },
  7: { stone: 4, key: 3, gem: 2, ice: 2, mix: 3 },
  8: { animal: 4, key: 3, star: 2, jelly: 2, mix: 3 },
  9: { stone: 3, ice: 3, mix: 4, jelly: 2, gem: 1 },
  10: { mix: 5, ice: 2, stone: 2, animal: 2, key: 2, jelly: 2 }
};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function isStone(ch) { return ch === 's' || ch === 't' || ch === 'u'; }

function newGrid(shape) {
  const g = { map: SHAPES[shape].map(r => r.split('')), jelly: [], ice: [], items: [] };
  for (let r = 0; r < 8; r++) { g.jelly.push(Array(8).fill(0)); g.ice.push(Array(8).fill(0)); g.items.push(Array(8).fill('.')); }
  return g;
}

function playable(g, r, c) { return g.map[r][c] !== '#'; }
function free(g, r, c) { return playable(g, r, c) && !isStone(g.map[r][c]); }

function connected(g) {
  const cells = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (free(g, r, c)) cells.push([r, c]);
  if (cells.length < 36) return false;
  const seen = new Set([cells[0][0] * 8 + cells[0][1]]);
  const q = [cells[0]];
  while (q.length) {
    const [r, c] = q.pop();
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || rr > 7 || cc > 7 || !free(g, rr, cc)) continue;
      const k = rr * 8 + cc;
      if (!seen.has(k)) { seen.add(k); q.push([rr, cc]); }
    }
  }
  return seen.size === cells.length;
}

function pick(rng, arr) { return arr[(rng() * arr.length) | 0]; }
function shuffled(rng, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

function patternCells(g, rng, names, want, filter) {
  const name = pick(rng, names);
  const dens = name === 'scatter' ? 0.25 + rng() * 0.2 : 1;
  let list = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (!free(g, r, c) || !filter(r, c)) continue;
    if (PATTERNS[name](r, c) && rng() < dens) list.push([r, c]);
  }
  list = shuffled(rng, list);
  if (list.length > want) list = list.slice(0, want);
  if (list.length < Math.min(want, 4)) {
    const extra = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (free(g, r, c) && filter(r, c) && !list.some(([a, b]) => a === r && b === c)) extra.push([r, c]);
    list = list.concat(shuffled(rng, extra).slice(0, Math.min(want, 4) - list.length));
  }
  return { name, list };
}

function layerSum(layer) { let s = 0; for (const row of layer) for (const v of row) s += v; return s; }

/* ---------- tema per level ---------- */
function chooseTemplate(world, gnum, rng, recent) {
  const w = WORLD_WEIGHTS[world];
  const list = [];
  for (const [k, wt] of Object.entries(w)) {
    if (gnum < (UNLOCK[k] || 1)) continue;
    let weight = wt;
    if (recent.includes(k)) weight *= 0.15;
    list.push([k, weight]);
  }
  const total = list.reduce((a, b) => a + b[1], 0);
  let x = rng() * total;
  for (const [k, wt] of list) { x -= wt; if (x <= 0) return k; }
  return list[0][0];
}

export function difficultyOf(world, n) {
  const gnum = (world - 1) * 50 + n;
  const p = (gnum - 1) / 499, q = (n - 1) / 49;
  let t = 0.62 * p + 0.38 * q;
  if (n % 10 === 9) t += 0.06;
  if (n % 5 === 0 && n !== 50) t -= 0.12;
  return clamp(t, 0.02, 1);
}

/* ---------- membangun satu level ---------- */
export function buildLevel(world, n, seed, state = { recent: [] }, opts = {}) {
  const gnum = (world - 1) * 50 + n;
  const rng = mulberry32(seed);
  const t = opts.t != null ? opts.t : difficultyOf(world, n);
  const isBoss = n === 50 && !opts.noBoss;
  const lv = { id: gnum, w: world, n };
  // jumlah warna & warna
  let nc = clamp(Math.round(4.2 + 2.9 * t + (rng() - 0.5) * 0.8), 4, 7);
  if (gnum <= 3) nc = 4; else if (gnum <= 8) nc = Math.min(nc, 5);
  if (isBoss) nc = Math.max(5, Math.min(6, nc));
  const colors = shuffled(rng, [0, 1, 2, 3, 4, 5, 6]).slice(0, nc).sort((a, b) => a - b);
  lv.colors = colors;

  let template;
  if (isBoss) template = 'boss';
  else if (gnum === 1 || gnum === 2) template = 'gem';
  else if (gnum === 3) template = 'jelly_intro_skip';
  else template = chooseTemplate(world, gnum, rng, state.recent || []);
  if (template === 'jelly_intro_skip') template = 'gem';
  if (gnum === 5) template = 'jelly';
  if (gnum === 12) template = 'star';
  if (gnum === 30) template = 'key';
  if (gnum === 60) template = 'ice';
  if (gnum === 90) template = 'stone';
  if (gnum === 130) template = 'animal';
  if (gnum === 8) template = 'score';

  // bentuk papan
  let shape = 'full';
  if (gnum > 3) {
    const bag = SHAPE_KEYS.filter(s => s !== 'full');
    const fullChance = world === 1 ? 0.45 : 0.22;
    shape = rng() < fullChance ? 'full' : pick(rng, bag);
  }
  if (isBoss) shape = world === 10 ? 'heart' : (['full', 'corners', 'diamond', 'ring', 'cross'][(world * 3) % 5]);
  if (template === 'animal' || template === 'key') {
    if (['stairs', 'bowl', 'castle'].includes(shape)) shape = 'full';
  }

  let grid, goals = [], types = [];
  for (let attempt = 0; attempt < 30; attempt++) {
    grid = newGrid(shape);
    goals = []; types = [];
    const ok = fillTemplate(template, grid, goals, types, lv, world, gnum, t, rng, isBoss, colors);
    if (ok && connected(grid)) break;
    if (attempt === 29) { grid = newGrid('full'); goals = []; types = []; fillTemplate('gem', grid, goals, types, lv, world, gnum, t, rng, false, colors); }
  }
  lv.template = template;
  lv.map = grid.map.map(r => r.join(''));
  if (layerSum(grid.jelly) > 0) lv.jelly = grid.jelly.map(r => r.join(''));
  if (layerSum(grid.ice) > 0) lv.ice = grid.ice.map(r => r.join(''));
  if (grid.items.some(r => r.some(x => x !== '.'))) lv.items = grid.items.map(r => r.join(''));
  lv.goals = goals;
  lv.shape = shape;
  if (isBoss) {
    lv.boss = { hp: goals[0].n, abilities: [] };
  }
  lv.d = clamp(Math.round(1 + 9 * t), 1, 10);
  lv.moves = estimateMoves(lv);
  if (isBoss) lv.moves = 28 + Math.floor(world * 1.5);
  if (gnum === 1) lv.tut = 'basic';
  if (gnum === 2) lv.tut = 'special';
  if (gnum === 3) lv.tut = 'booster';
  state.recent = [template, ...(state.recent || [])].slice(0, 2);
  return lv;
}

function fillTemplate(template, g, goals, types, lv, world, gnum, t, rng, isBoss, colors) {
  const playableCount = () => { let k = 0; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (free(g, r, c)) k++; return k; };
  const addGem = (frac = 1) => {
    const c = pick(rng, colors);
    const nn = Math.round((12 + 30 * t) * frac);
    goals.push({ t: 'gem', c, n: Math.max(8, nn) });
  };
  const addJelly = () => {
    const want = Math.round(10 + 28 * t + rng() * 6);
    const { list } = patternCells(g, rng, JELLY_PATS, want, () => true);
    const dbl = world >= 3 && t > 0.3 ? 0.35 + 0.3 * t : 0;
    for (const [r, c] of list) g.jelly[r][c] = rng() < dbl ? 2 : 1;
    goals.push({ t: 'jelly', n: layerSum(g.jelly) });
  };
  const addIce = () => {
    const want = Math.round(6 + 16 * t + rng() * 4);
    const { list } = patternCells(g, rng, ICE_PATS, want, (r, c) => !g.jelly[r][c] || true);
    const dbl = world >= 5 ? 0.3 + 0.2 * t : 0;
    for (const [r, c] of list) g.ice[r][c] = rng() < dbl ? 2 : 1;
    goals.push({ t: 'ice', n: layerSum(g.ice) });
  };
  const addStone = (asGoal = true) => {
    const want = Math.round(4 + 10 * t + rng() * 3);
    const { list } = patternCells(g, rng, STONE_PATS, want, (r, c) => !g.ice[r][c] && r > 0 && r < 7);
    const maxHp = world >= 7 ? 3 : world >= 4 ? 2 : 1;
    let cnt = 0;
    for (const [r, c] of list) {
      const hp = 1 + ((rng() * maxHp) | 0);
      g.map[r][c] = hp === 1 ? 's' : hp === 2 ? 't' : 'u';
      g.jelly[r][c] = 0; g.ice[r][c] = 0; cnt++;
    }
    if (asGoal) goals.push({ t: 'stone', n: cnt });
    return cnt;
  };
  const addItems = (kind) => {
    const nn = clamp(1 + Math.round(4 * t + rng()), 1, 6);
    goals.push({ t: kind, n: nn });
    const cols = shuffled(rng, [0, 1, 2, 3, 4, 5, 6, 7]);
    let placed = 0;
    const sym = kind === 'key' ? 'K' : 'A';
    for (const c of cols) {
      if (placed >= Math.min(nn, 2)) break;
      for (let r = 0; r < 3; r++) if (free(g, r, c)) { g.items[r][c] = sym; placed++; break; }
    }
  };
  const addStar = () => {
    const nn = clamp(4 + Math.round(14 * t), 4, 18);
    goals.push({ t: 'star', n: nn });
    const cols = shuffled(rng, [0, 1, 2, 3, 4, 5, 6, 7]);
    let placed = 0;
    for (const c of cols) { if (placed >= 3) break; for (let r = 2; r < 6; r++) if (free(g, r, c) && g.items[r][c] === '.') { g.items[r][c] = '*'; placed++; break; } }
  };
  const addScore = () => { goals.push({ t: 'score', n: Math.round((3000 + 15000 * t) / 500) * 500 }); };

  switch (template) {
    case 'gem':
      addGem(1);
      if (t > 0.5 && rng() < 0.5) { goals.length = 0; addGem(0.62); let c2 = pick(rng, colors); for (let k = 0; k < 8 && c2 === goals[0].c; k++) c2 = pick(rng, colors); goals.push({ t: 'gem', c: c2, n: Math.max(8, Math.round((12 + 30 * t) * 0.62)) }); }
      if (world >= 7 && rng() < 0.5) addStone(false);
      return true;
    case 'jelly': addJelly(); if (world >= 7 && rng() < 0.4) addStone(false); return true;
    case 'ice': addIce(); if (world >= 6 && rng() < 0.4) addJelly(); return true;
    case 'stone': addStone(true); if (world >= 6 && rng() < 0.4) addJelly(); return true;
    case 'key': addItems('key'); if (world >= 2 && rng() < 0.5) addJelly(); return true;
    case 'animal': addItems('animal'); if (world >= 6 && rng() < 0.4) addJelly(); return true;
    case 'star': addStar(); if (world >= 4 && rng() < 0.3) addJelly(); return true;
    case 'score': addScore(); if (world >= 4 && rng() < 0.4) addStone(false); return true;
    case 'mix': {
      const pool = ['gem', 'jelly', 'ice', 'stone', 'key', 'animal', 'star'].filter(k => gnum >= (UNLOCK[k] || 1));
      const count = t > 0.6 && rng() < 0.5 ? 3 : 2;
      const chosen = [];
      for (const k of shuffled(rng, pool)) {
        if (chosen.length >= count) break;
        const hasItem = chosen.includes('key') || chosen.includes('animal');
        const hasBlock = chosen.includes('stone') || chosen.includes('ice');
        if ((k === 'key' || k === 'animal') && (hasItem || hasBlock)) continue;
        if ((k === 'stone' || k === 'ice') && hasItem) continue;
        chosen.push(k);
      }
      if (chosen.length < 2) chosen.push(chosen.includes('gem') ? 'jelly' : 'gem');
      const frac = count === 3 ? 0.55 : 0.75;
      for (const k of chosen) {
        if (k === 'gem') addGem(frac);
        else if (k === 'jelly') { const before = goals.length; addJelly(); const gg = goals[before]; if (count === 3) { /* kurangi */ } void gg; }
        else if (k === 'ice') addIce();
        else if (k === 'stone') addStone(true);
        else if (k === 'key') addItems('key');
        else if (k === 'animal') addItems('animal');
        else if (k === 'star') addStar();
      }
      return true;
    }
    case 'boss': {
      const w = world;
      const hp = Math.round((650 + 250 * (w - 1)) / 50) * 50;
      goals.push({ t: 'boss', n: hp });
      return true;
    }
    default: return false;
  }
}

/* ---------- estimasi langkah (sebelum kalibrasi bot) ---------- */
export function estimateMoves(lv, scale = 1) {
  const nc = lv.colors.length;
  let work = 0;
  for (const g of lv.goals) {
    if (g.t === 'gem') work += g.n * nc / 4.6;
    else if (g.t === 'jelly') work += g.n / 2.2;
    else if (g.t === 'ice') work += g.n / 1.5;
    else if (g.t === 'stone') work += g.n * 1.6;
    else if (g.t === 'key' || g.t === 'animal') work += g.n * 3.2 + 4;
    else if (g.t === 'star') work += g.n / 0.5;
    else if (g.t === 'score') work += g.n / 380;
    else if (g.t === 'boss') work += g.n / 70;
  }
  work = work * 1.1 + 5;
  return clamp(Math.round(work * scale), 10, 55);
}

/* ---------- tantangan harian (runtime) ---------- */
export function buildDaily(dateStr, scale = 1) {
  const h = hashStr('kirana-daily-' + dateStr);
  const world = 1 + (h % 10);
  const n = 10 + ((h >>> 5) % 38);
  const state = { recent: [] };
  let lv = null;
  for (let k = 0; k < 40; k++) {
    lv = buildLevel(world, n, (h + k * 977) >>> 0, state, { noBoss: true, t: clamp(0.25 + ((h >>> 9) % 40) / 100, 0.2, 0.65) });
    if (!['animal', 'stone', 'mix', 'ice'].includes(lv.template) || k > 30) break;
  }
  lv.id = 'D' + dateStr;
  lv.daily = true;
  lv.moves = Math.round(estimateMoves(lv, scale) * 1.15) + 2;
  lv.coins = 150; lv.gems = 2;
  const sc = 4000 + (h % 5) * 600;
  lv.s2 = sc; lv.s3 = Math.round(sc * 1.6);
  return lv;
}

export function levelSignature(lv) {
  return hashStr(JSON.stringify([lv.map, lv.jelly, lv.ice, lv.items, lv.goals, lv.colors.length]));
}
