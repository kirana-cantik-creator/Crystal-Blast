// Membangun data/levels.json (500 level) + kalibrasi jumlah langkah memakai bot.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { buildLevel, difficultyOf, levelSignature, estimateMoves } from '../js/level-gen.js';
import { simulate } from './bot.mjs';

const root = new URL('../', import.meta.url);
const worlds = JSON.parse(readFileSync(new URL('data/worlds.json', root))).worlds;

function winStats(lv, sims, base) {
  let w = 0, sc = 0, ws = 0;
  for (let i = 0; i < sims; i++) {
    const r = simulate(lv, base + i * 101 + 7);
    if (r.won) { w++; ws++; sc += r.score; }
  }
  return { wr: w / sims, avg: ws ? sc / ws : 0 };
}

function targetFor(lv) {
  const t = difficultyOf(lv.w, lv.n);
  if (lv.boss) return 0.62;
  let tg = 0.92 - 0.40 * t;
  if (lv.n % 5 === 0) tg += 0.06;
  if (lv.id <= 8) tg = 0.97;
  return tg;
}

function calibrate(lv) {
  const target = targetFor(lv);
  const SIMS = 10;
  const base = lv.id * 1000;
  const key = lv.boss ? 'hp' : 'moves';
  const get = () => lv.boss ? lv.goals[0].n : lv.moves;
  const set = v => { if (lv.boss) { lv.goals[0].n = v; lv.boss.hp = v; } else lv.moves = v; };
  let lo, hi, step = 1;
  if (lv.boss) { lo = 300; hi = 6000; step = 50; } else { lo = 6; hi = 60; }
  let bestV = null;
  while (lo <= hi) {
    let mid = Math.floor((lo + hi) / 2);
    if (lv.boss) mid = Math.round(mid / step) * step;
    set(mid);
    const st = winStats(lv, SIMS, base);
    if (lv.boss) { if (st.wr >= target) { bestV = mid; lo = mid + step; } else hi = mid - step; }
    else { if (st.wr >= target) { bestV = mid; hi = mid - 1; } else lo = mid + 1; }
  }
  if (bestV == null) bestV = lv.boss ? 300 : 60;
  set(bestV);
  void key; void get;
  return bestV;
}

if (isMainThread) {
  const levels = [];
  const wi = {};
  const state = { recent: [] };
  const seen = new Map();
  for (let w = 1; w <= 10; w++) {
    state.recent = [];
    for (let n = 1; n <= 50; n++) {
      const gnum = (w - 1) * 50 + n;
      let lv, tries = 0;
      do {
        const st = { recent: state.recent.slice() };
        lv = buildLevel(w, n, (gnum * 7919 + tries * 104729) >>> 0, st);
        tries++;
        const sig = levelSignature(lv);
        if (!seen.has(sig) || tries > 20) { seen.set(sig, gnum); state.recent = st.recent; break; }
      } while (true);
      const wd = worlds[w - 1];
      if (lv.boss) { lv.boss.name = wd.boss.name; lv.boss.abilities = wd.boss.abilities.map(a => ({ ...a })); }
      levels.push(lv);
    }
  }
  const skipCal = process.argv.includes('--fast');
  const nw = Math.max(1, Math.min(os.cpus().length, 8));
  const chunks = Array.from({ length: nw }, () => []);
  levels.forEach((lv, i) => chunks[i % nw].push(lv));
  let done = 0;
  const results = new Map();
  const t0 = Date.now();
  const finish = () => {
    const out = levels.map(l0 => {
      const lv = results.get(l0.id) || l0;
      const o = { id: lv.id, w: lv.w, n: lv.n, d: lv.d, moves: lv.moves, colors: lv.colors, goals: lv.goals, map: lv.map };
      if (lv.jelly) o.jelly = lv.jelly;
      if (lv.ice) o.ice = lv.ice;
      if (lv.items) o.items = lv.items;
      if (lv.boss) o.boss = lv.boss;
      if (lv.tut) o.tut = lv.tut;
      o.s2 = lv.s2; o.s3 = lv.s3; o.bw = lv.bw;
      const g = lv.id;
      o.coins = Math.round((30 + g * 0.45) / 5) * 5 + (lv.boss ? 150 : 0);
      o.gems = lv.boss ? 3 + lv.w : (lv.n % 10 === 0 ? 1 : 0);
      if (lv.boss) o.chest = 'gold'; else if (lv.n % 10 === 0) o.chest = 'wood';
      if (lv.n % 5 === 0 && !lv.boss) o.bst = ['hammer', 'lightning', 'shuffle', 'rocket', 'bomb', 'rainbow'][(lv.n / 5 + lv.w) % 6];
      return o;
    });
    writeFileSync(new URL('data/levels.json', root), JSON.stringify(out));
    const avgScale = out.reduce((a, l) => a + l.moves / Math.max(1, estimateMoves({ ...l, goals: l.goals, colors: l.colors })), 0) / out.length;
    console.log('selesai', out.length, 'level; rasio kalibrasi rata-rata', avgScale.toFixed(3), 'waktu', ((Date.now() - t0) / 1000).toFixed(0) + 's');
    writeFileSync(new URL('tools/calibration.json', root), JSON.stringify({ scale: +avgScale.toFixed(3) }));
  };
  if (skipCal) { finish(); }
  else {
    for (const chunk of chunks) {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { chunk } });
      w.on('message', m => { if (m.lv) { results.set(m.lv.id, m.lv); done++; if (done % 50 === 0) console.log('kalibrasi', done, '/', levels.length); } });
      w.on('error', e => { console.error(e); process.exit(1); });
      w.on('exit', () => { chunks.pop(); if (results.size >= levels.length) finish(); });
    }
  }
} else {
  for (let lv of workerData.chunk) {
    calibrate(lv);
    let st = winStats(lv, 14, lv.id * 1000 + 500);
    // level terlalu sulit walau langkah maksimal: bangun ulang lebih ringan
    for (let round = 1; round <= 3 && !lv.boss && st.wr < 0.4; round++) {
      const keep = { boss: lv.boss };
      const nl = buildLevel(lv.w, lv.n, (lv.id * 7919 + round * 31337) >>> 0, { recent: [] }, { t: difficultyOf(lv.w, lv.n) * (1 - 0.22 * round) });
      Object.assign(lv, nl, keep);
      if (!keep.boss) delete lv.boss;
      calibrate(lv);
      st = winStats(lv, 14, lv.id * 1000 + 500);
    }
    lv.bw = +st.wr.toFixed(2);
    const avg = st.avg || (lv.goals.find(g => g.t === 'score') || { n: 4000 }).n;
    lv.s2 = Math.round(avg * 1.05 / 100) * 100;
    lv.s3 = Math.round(avg * 1.55 / 100) * 100;
    parentPort.postMessage({ lv });
  }
}
