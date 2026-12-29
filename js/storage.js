/* storage.js — penyimpanan aman: IndexedDB utama + cermin LocalStorage + salinan sebelumnya. */
import { D } from './data.js';

const DB = 'kirana-crystal-blast', STORE = 'kv', LS = 'kcb_save', LSB = 'kcb_save_prev';
export const store = { data: null };

export function defaultProfile() {
  const r = D.rewards;
  return {
    v: 1, game: 'KCB', created: Date.now(), ts: 0, name: 'Kirana',
    coins: r.start.coins, gems: r.start.gems,
    energy: { n: r.energy.max, t: Date.now() },
    boosters: { ...r.start.boosters },
    chests: { wood: 0, gold: 0 },
    progress: { unlocked: 1, last: 1, levels: {} },
    chars: { owned: ['pink'], active: 'pink' },
    pets: { owned: [], active: null },
    themes: { owned: ['pink'], active: 'pink' },
    settings: { music: 0.5, sfx: 0.8, mute: false, vibrate: true, lang: 'id', autoHint: true, relax: true },
    daily: { last: '', streak: 0, best: 0 },
    wheel: { date: '', used: 0 },
    missions: { dailyDate: '', daily: [], weeklyKey: '', weekly: [] },
    ach: {},
    stats: { plays: 0, wins: 0, losses: 0, gems: 0, matches: 0, specials: 0, boosters: 0, combo: 0, coinsEarned: 0, starsEarned: 0, bosses: 0, wheel: 0, playSec: 0, bestScore: 0, dailyDone: 0, dailyStreakBest: 0, shuffles: 0 },
    scores: [], dailyScores: [], daily3: { date: '', done: false, best: 0 },
    seen: {}, tut: {}
  };
}

const num = (x, d = 0, max = 1e9) => (Number.isFinite(+x) ? Math.max(0, Math.min(max, Math.floor(+x))) : d);

/* menggabungkan dengan nilai bawaan dan membersihkan tipe data */
export function sanitize(raw) {
  const d = defaultProfile();
  if (!raw || typeof raw !== 'object') return d;
  const p = { ...d, ...raw };
  p.coins = num(raw.coins, d.coins); p.gems = num(raw.gems, d.gems, 1e6);
  p.energy = { n: num(raw.energy && raw.energy.n, d.energy.n, 99), t: num(raw.energy && raw.energy.t, Date.now(), 4e12) };
  p.boosters = { ...d.boosters }; for (const k of Object.keys(d.boosters)) p.boosters[k] = num(raw.boosters && raw.boosters[k], d.boosters[k], 9999);
  p.chests = { wood: num(raw.chests && raw.chests.wood, 0, 999), gold: num(raw.chests && raw.chests.gold, 0, 999) };
  const pr = raw.progress || {};
  p.progress = { unlocked: Math.max(1, Math.min(500, num(pr.unlocked, 1))), last: Math.max(1, Math.min(500, num(pr.last, 1))), levels: {} };
  for (const [k, v] of Object.entries(pr.levels || {})) { const id = +k; if (id >= 1 && id <= 500 && v) p.progress.levels[id] = { stars: Math.min(3, num(v.stars)), best: num(v.best, 0, 1e9) }; }
  const own = (a, base) => Array.from(new Set([...(Array.isArray(a) ? a.filter(x => typeof x === 'string') : []), ...base]));
  p.chars = { owned: own(raw.chars && raw.chars.owned, ['pink']), active: (raw.chars && raw.chars.active) || 'pink' };
  if (!p.chars.owned.includes(p.chars.active)) p.chars.active = 'pink';
  p.pets = { owned: own(raw.pets && raw.pets.owned, []), active: raw.pets && raw.pets.active || null };
  if (p.pets.active && !p.pets.owned.includes(p.pets.active)) p.pets.active = null;
  p.themes = { owned: own(raw.themes && raw.themes.owned, ['pink']), active: (raw.themes && raw.themes.active) || 'pink' };
  if (!p.themes.owned.includes(p.themes.active)) p.themes.active = 'pink';
  p.settings = { ...d.settings, ...(raw.settings || {}) };
  p.settings.music = Math.max(0, Math.min(1, +p.settings.music || 0)); p.settings.sfx = Math.max(0, Math.min(1, +p.settings.sfx || 0));
  p.settings.lang = p.settings.lang === 'en' ? 'en' : 'id';
  p.daily = { ...d.daily, ...(raw.daily || {}) }; p.wheel = { ...d.wheel, ...(raw.wheel || {}) };
  p.missions = { ...d.missions, ...(raw.missions || {}) };
  p.stats = { ...d.stats, ...(raw.stats || {}) };
  p.ach = raw.ach && typeof raw.ach === 'object' ? raw.ach : {};
  p.scores = Array.isArray(raw.scores) ? raw.scores.slice(0, 50) : []; p.dailyScores = Array.isArray(raw.dailyScores) ? raw.dailyScores.slice(0, 50) : [];
  p.daily3 = { ...d.daily3, ...(raw.daily3 || {}) };
  p.seen = raw.seen && typeof raw.seen === 'object' ? raw.seen : {}; p.tut = raw.tut && typeof raw.tut === 'object' ? raw.tut : {};
  p.name = String(raw.name || 'Kirana').slice(0, 16);
  return p;
}

function openDB() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no idb'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const idb = (db, mode, fn) => new Promise((res, rej) => { const tx = db.transaction(STORE, mode); const rq = fn(tx.objectStore(STORE)); tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); });

let db = null, timer = null;

export async function load() {
  let a = null, b = null, prev = null;
  try { db = await openDB(); a = await idb(db, 'readonly', s => s.get('save')); prev = await idb(db, 'readonly', s => s.get('prev')); } catch (e) { db = null; }
  try { const s = localStorage.getItem(LS); if (s) b = JSON.parse(s); } catch (e) { b = null; }
  const cands = [a, b, prev].filter(x => x && typeof x === 'object');
  cands.sort((x, y) => (y.ts || 0) - (x.ts || 0));
  store.data = sanitize(cands[0]);
  return store.data;
}

export function save(now = false) {
  if (!store.data) return;
  clearTimeout(timer);
  const run = async () => {
    const d = store.data; d.ts = Date.now();
    try { localStorage.setItem(LSB, localStorage.getItem(LS) || ''); } catch (e) { /* abaikan */ }
    try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) { /* kuota penuh */ }
    if (db) { try { const old = await idb(db, 'readonly', s => s.get('save')); if (old) await idb(db, 'readwrite', s => s.put(old, 'prev')); await idb(db, 'readwrite', s => s.put(JSON.parse(JSON.stringify(d)), 'save')); } catch (e) { /* abaikan */ } }
  };
  if (now) return run();
  timer = setTimeout(run, 250);
}

export function exportJSON() { return JSON.stringify({ game: 'KIRANA CANTIK - CRYSTAL BLAST 3D', version: 1, exported: new Date().toISOString(), data: store.data }, null, 2); }

export function validateBackup(text) {
  const obj = JSON.parse(text);
  if (!obj || obj.game !== 'KIRANA CANTIK - CRYSTAL BLAST 3D' || !obj.data || obj.data.game !== 'KCB') throw new Error('Berkas bukan cadangan Crystal Blast.');
  return obj;
}

export function importJSON(text) {
  const obj = validateBackup(text);
  store.data = sanitize(obj.data); store.data.ts = Date.now();
  return save(true);
}

export async function resetAll() {
  store.data = defaultProfile();
  try { localStorage.removeItem(LS); localStorage.removeItem(LSB); } catch (e) { /* abaikan */ }
  if (db) { try { await idb(db, 'readwrite', s => s.clear()); } catch (e) { /* abaikan */ } }
  await save(true);
}
