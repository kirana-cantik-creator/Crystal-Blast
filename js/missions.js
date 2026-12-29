/* missions.js — misi harian/mingguan dan pencapaian. */
import { D } from './data.js';
import { store, save } from './storage.js';
import { hashStr } from './level-gen.js';

const P = () => store.data;
const pad = (n) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-W' + Math.ceil(((t - y0) / 86400000 + 1) / 7);
}
function pickSeeded(pool, n, seed) {
  const a = pool.map((m, i) => [hashStr(seed + m.id + i), m]).sort((x, y) => x[0] - y[0]);
  return a.slice(0, n).map(x => ({ id: x[1].id, prog: 0, claimed: false }));
}

export function refresh() {
  const p = P(), m = p.missions;
  if (!D.missions) return;
  if (m.dailyDate !== today()) { m.dailyDate = today(); m.daily = pickSeeded(D.missions.daily, 3, 'D' + today()); }
  if (m.weeklyKey !== weekKey()) { m.weeklyKey = weekKey(); m.weekly = pickSeeded(D.missions.weekly, 3, 'W' + weekKey()); }
}

export function defOf(id) { return [...D.missions.daily, ...D.missions.weekly].find(x => x.id === id); }

export function report(ev, n = 1) {
  const p = P(); if (!p || !D.missions) return;
  refresh();
  for (const list of [p.missions.daily, p.missions.weekly]) {
    for (const m of list) {
      const d = defOf(m.id); if (!d || d.ev !== ev || m.claimed) continue;
      m.prog = d.max ? Math.max(m.prog, n) : Math.min(d.target, m.prog + n);
      if (m.prog > d.target) m.prog = d.target;
    }
  }
  save();
}

export function claim(kind, id) {
  const p = P(), list = kind === 'daily' ? p.missions.daily : p.missions.weekly;
  const m = list.find(x => x.id === id), d = defOf(id);
  if (!m || !d || m.claimed || m.prog < d.target) return null;
  m.claimed = true; save();
  return { coins: d.coins, gems: d.gems || 0 };
}

export function achProgress(a) {
  const p = P();
  if (a.stat === 'levels') return Object.keys(p.progress.levels).length;
  if (a.stat === 'stars') return Object.values(p.progress.levels).reduce((s, v) => s + (v.stars || 0), 0);
  return p.stats[a.stat] || 0;
}
export function achClaim(id) {
  const p = P(), a = D.missions.achievements.find(x => x.id === id);
  if (!a || p.ach[id] || achProgress(a) < a.target) return null;
  p.ach[id] = true; save(); return { coins: a.coins, gems: a.gems || 0 };
}
export function claimableCount() {
  const p = P(); if (!p || !D.missions) return 0; refresh();
  let n = 0;
  for (const m of [...p.missions.daily, ...p.missions.weekly]) { const d = defOf(m.id); if (d && !m.claimed && m.prog >= d.target) n++; }
  for (const a of D.missions.achievements) if (!p.ach[a.id] && achProgress(a) >= a.target) n++;
  return n;
}
