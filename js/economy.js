/* economy.js — koin, permata premium, energi, booster, peti, hadiah harian, roda keberuntungan. */
import { D } from './data.js';
import { store, save } from './storage.js';
import * as M from './missions.js';

export const BOOSTERS = ['hammer', 'lightning', 'shuffle', 'rocket', 'bomb', 'rainbow'];
const P = () => store.data;

export const todayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return t.getUTCFullYear() + '-W' + Math.ceil(((t - y0) / 86400000 + 1) / 7);
}

export function addCoins(n, earned = true) { const p = P(); n = Math.max(0, Math.floor(n)); p.coins += n; if (earned) { p.stats.coinsEarned += n; M.report('coinsEarned', n); } save(); }
export function addGems(n) { P().gems += Math.max(0, Math.floor(n)); save(); }
export function spendCoins(n) { const p = P(); if (p.coins < n) return false; p.coins -= n; save(); return true; }
export function spendGems(n) { const p = P(); if (p.gems < n) return false; p.gems -= n; save(); return true; }
export function addBooster(k, n = 1) { const p = P(); p.boosters[k] = Math.min(9999, (p.boosters[k] || 0) + n); save(); }
export function useBooster(k) { const p = P(); if ((p.boosters[k] || 0) <= 0) return false; p.boosters[k]--; p.stats.boosters++; M.report('boosters', 1); save(); return true; }
export function buyBooster(k) {
  const price = D.rewards.boosters[k].price;
  if (!spendCoins(price)) return false;
  addBooster(k, 1); return true;
}

/* ----- energi ----- */
export function energy() {
  const p = P(), cfg = D.rewards.energy, ms = cfg.regenMin * 60000, now = Date.now(), e = p.energy;
  if (e.t > now) e.t = now;
  if (e.n < cfg.max) {
    const g = Math.floor((now - e.t) / ms);
    if (g > 0) { e.n = Math.min(cfg.max, e.n + g); e.t += g * ms; }
    if (e.n >= cfg.max) e.t = now;
  } else e.t = now;
  return { n: e.n, max: cfg.max, next: e.n < cfg.max ? Math.max(0, ms - (now - e.t)) : 0 };
}
export function spendEnergy() {
  const p = P();
  if (p.settings.relax) return true;
  const e = energy(); if (e.n <= 0) return false;
  if (p.energy.n >= D.rewards.energy.max) p.energy.t = Date.now();
  p.energy.n--; save(); return true;
}
export function refillEnergy() { const p = P(), c = D.rewards.energy; if (!spendCoins(c.refillCoins)) return false; p.energy.n = c.max; p.energy.t = Date.now(); save(); return true; }

/* ----- hadiah generik ----- */
export function giveReward(r) {
  const p = P(), got = { coins: 0, gems: 0, boosters: {}, chest: null };
  if (r.coins) { addCoins(r.coins); got.coins = r.coins; }
  if (r.gems) { addGems(r.gems); got.gems = r.gems; }
  if (r.boosters) for (const [k, n] of Object.entries(r.boosters)) { addBooster(k, n); got.boosters[k] = n; }
  if (r.chest) { p.chests[r.chest]++; got.chest = r.chest; }
  save();
  return got;
}

/* ----- peti harta karun ----- */
export function openChest(kind, rnd = Math.random) {
  const p = P(), c = D.rewards.chests[kind];
  if (!c || p.chests[kind] <= 0) return null;
  p.chests[kind]--;
  const rr = (a) => a[0] + Math.floor(rnd() * (a[1] - a[0] + 1));
  const rw = { coins: rr(c.coins), gems: rr(c.gems), boosters: {} };
  for (let i = 0; i < c.boosters; i++) { const k = BOOSTERS[Math.floor(rnd() * BOOSTERS.length)]; rw.boosters[k] = (rw.boosters[k] || 0) + 1; }
  giveReward(rw); return rw;
}
export function buyChest(kind) {
  const price = D.rewards.chestPrice[kind], p = P();
  if (price.coins && !spendCoins(price.coins)) return false;
  if (price.gems && !spendGems(price.gems)) return false;
  p.chests[kind]++; save(); return true;
}
export function exchange(i) { const e = D.rewards.exchange[i]; if (!spendGems(e.gems)) return false; addCoins(e.coins, false); return true; }
export function buyPack(id) {
  const pk = D.rewards.packs.find(x => x.id === id); if (!pk || !spendGems(pk.gems)) return false;
  for (const [k, n] of Object.entries(pk.items)) addBooster(k, n); return true;
}

/* ----- login harian 7 hari ----- */
export function dailyState() {
  const p = P(), t = todayStr(), y = todayStr(new Date(Date.now() - 86400000));
  const claimed = p.daily.last === t;
  let streak = p.daily.streak;
  if (!claimed && p.daily.last !== y) streak = 0;
  return { claimed, streak, day: claimed ? (streak - 1) % 7 : streak % 7 };
}
export function claimDaily() {
  const p = P(), st = dailyState();
  if (st.claimed) return null;
  const idx = st.day; p.daily.streak = st.streak + 1; p.daily.last = todayStr();
  p.daily.best = Math.max(p.daily.best, p.daily.streak); p.stats.dailyStreakBest = p.daily.best;
  const got = giveReward(D.rewards.daily[idx]); save();
  return { idx, got };
}

/* ----- roda keberuntungan ----- */
export function wheelState() {
  const p = P(), t = todayStr(); if (p.wheel.date !== t) { p.wheel.date = t; p.wheel.used = 0; }
  const w = D.rewards.wheel;
  return { used: p.wheel.used, max: w.max, free: p.wheel.used === 0, cost: p.wheel.used === 0 ? 0 : w.extraCost, left: w.max - p.wheel.used };
}
export function spinWheel(rnd = Math.random) {
  const p = P(), st = wheelState();
  if (st.left <= 0) return null;
  if (st.cost && !spendCoins(st.cost)) return { error: 'coins' };
  const segs = D.rewards.wheel.segments, tot = segs.reduce((a, s) => a + s.w, 0);
  let x = rnd() * tot, i = 0;
  for (; i < segs.length; i++) { x -= segs[i].w; if (x <= 0) break; }
  i = Math.min(i, segs.length - 1);
  p.wheel.used++; p.stats.wheel++; M.report('wheel', 1);
  const got = giveReward(segs[i]); save();
  return { index: i, got };
}

/* ----- hadiah level ----- */
export function levelReward(level, stars, firstClear, bonusCoins, perk) {
  const R = D.rewards;
  let coins = level.coins || 40;
  if (!firstClear) coins = Math.round(coins * R.replayFactor);
  coins += stars * R.starCoins + (bonusCoins || 0);
  coins = Math.round(coins * perk.coinMul) + (perk.winCoins || 0);
  const out = { coins, gems: 0, chest: null, booster: null };
  if (firstClear) {
    out.gems = level.gems || 0; out.chest = level.chest || null;
    if (level.bst) out.booster = level.bst;
  }
  return out;
}
