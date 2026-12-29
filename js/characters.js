/* characters.js — koleksi karakter Kirana, pet, tema papan, dan perk-nya. */
import { D } from './data.js';
import { store } from './storage.js';

export const CHARACTERS = [
  { id: 'pink', perk: {}, art: 'pink' },
  { id: 'queen', perk: { coinMul: 0.10 }, art: 'queen' },
  { id: 'rainbow', perk: { startSpecial: 'rocket' }, art: 'rainbow' },
  { id: 'golden', perk: { scoreMul: 0.15, coinMul: 0.05 }, art: 'golden' },
  { id: 'magic', perk: { extraMoves: 1 }, art: 'magic' }
];
export const PETS = [
  { id: 'rabbit', perk: { bossMul: 0.10 } },
  { id: 'cat', perk: { winCoins: 10, starBoost: 0.03 } },
  { id: 'dragon', perk: { startSpecial2: 'bomb' } },
  { id: 'unicorn', perk: { extraMoves: 1, coinMul: 0.05 } }
];
export const THEMES = {
  pink: { a: 'rgba(255,255,255,0.30)', b: 'rgba(255,214,240,0.30)', frame: ['#ff9fd8', '#d94aa8', '#8a2a78'], panel: 'rgba(120,40,120,0.42)' },
  sky: { a: 'rgba(255,255,255,0.32)', b: 'rgba(190,226,255,0.34)', frame: ['#9fd4ff', '#4a8ad8', '#24428a'], panel: 'rgba(30,60,140,0.40)' },
  gold: { a: 'rgba(255,248,214,0.34)', b: 'rgba(255,224,150,0.34)', frame: ['#ffe27a', '#e0a020', '#8a5a00'], panel: 'rgba(120,70,10,0.42)' },
  night: { a: 'rgba(200,180,255,0.20)', b: 'rgba(120,90,200,0.28)', frame: ['#b48cff', '#6a40c8', '#2a1a68'], panel: 'rgba(20,10,60,0.55)' }
};
export const THEME_KEYS = Object.keys(THEMES);

export const charArt = (id, expr = 'idle') => `assets/characters/kirana_${id}_${expr}.svg`;
export const petArt = (id) => `assets/pets/${id}.svg`;

export function perks() {
  const p = store.data;
  const out = { coinMul: 1, scoreMul: 1, extraMoves: 0, startSpecial: null, bossMul: 1, winCoins: 0, starBoost: 0 };
  const apply = (pk) => {
    if (pk.coinMul) out.coinMul += pk.coinMul;
    if (pk.scoreMul) out.scoreMul += pk.scoreMul;
    if (pk.extraMoves) out.extraMoves += pk.extraMoves;
    if (pk.startSpecial) out.startSpecial = pk.startSpecial;
    if (pk.startSpecial2 && !out.startSpecial) out.startSpecial = pk.startSpecial2;
    if (pk.bossMul) out.bossMul += pk.bossMul;
    if (pk.winCoins) out.winCoins += pk.winCoins;
    if (pk.starBoost) out.starBoost += pk.starBoost;
  };
  const c = CHARACTERS.find(x => x.id === p.chars.active); if (c) apply(c.perk);
  const t = PETS.find(x => x.id === p.pets.active); if (t) apply(t.perk);
  return out;
}

export const costOf = (kind, id) => {
  const list = kind === 'char' ? D.rewards.characters : kind === 'pet' ? D.rewards.pets : D.rewards.themes;
  return (list.find(x => x.id === id) || { cost: {} }).cost;
};
export const rewardLevelOf = (kind, id) => {
  const list = kind === 'char' ? D.rewards.characters : D.rewards.pets;
  const it = list.find(x => x.id === id); return it ? it.reward || 0 : 0;
};
const ownedList = (kind) => kind === 'char' ? store.data.chars.owned : kind === 'pet' ? store.data.pets.owned : store.data.themes.owned;
export const isOwned = (kind, id) => ownedList(kind).includes(id);

export function unlockByReward(levelId) {
  const p = store.data, got = [];
  for (const c of D.rewards.characters) if (c.reward && c.reward <= levelId && !p.chars.owned.includes(c.id)) { p.chars.owned.push(c.id); got.push(['char', c.id]); }
  for (const c of D.rewards.pets) if (c.reward && c.reward <= levelId && !p.pets.owned.includes(c.id)) { p.pets.owned.push(c.id); got.push(['pet', c.id]); }
  return got;
}

export function buy(kind, id) {
  const p = store.data, cost = costOf(kind, id);
  if (isOwned(kind, id)) return 'owned';
  if (rewardLevelOf(kind, id) && !cost.coins && !cost.gems) return 'locked';
  if ((cost.coins || 0) > p.coins) return 'coins';
  if ((cost.gems || 0) > p.gems) return 'gems';
  p.coins -= cost.coins || 0; p.gems -= cost.gems || 0;
  ownedList(kind).push(id);
  return 'ok';
}
export function equip(kind, id) {
  const p = store.data;
  if (!isOwned(kind, id)) return false;
  if (kind === 'char') p.chars.active = id; else if (kind === 'pet') p.pets.active = p.pets.active === id ? null : id; else p.themes.active = id;
  return true;
}
