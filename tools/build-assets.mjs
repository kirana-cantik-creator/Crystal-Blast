// Membangun semua aset gambar lokal (SVG + PNG ikon) ke folder assets/.
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as A from './art.mjs';

const root = new URL('../', import.meta.url);
const P = p => new URL(p, root).pathname;
const w = (p, s) => { mkdirSync(P(p).replace(/\/[^/]*$/, ''), { recursive: true }); writeFileSync(P(p), s); };
const worlds = JSON.parse(readFileSync(P('data/worlds.json'))).worlds;

A.GEM_DEFS.forEach((g, i) => w(`assets/gems/${g.name}.svg`, A.gemSvg(i)));
w('assets/gems/rainbow.svg', A.rainbowGemSvg());
w('assets/gems/key.svg', A.keySvg());
for (const v of A.OUTFIT_KEYS) for (const e of ['idle', 'win', 'lose', 'gift']) w(`assets/characters/kirana_${v}_${e}.svg`, A.kiranaSvg(v, e));
for (const p of A.PET_KEYS) w(`assets/pets/${p}.svg`, A.petSvg(p));
worlds.forEach(wd => {
  w(`assets/backgrounds/world${wd.id}.svg`, A.backgroundSvg(wd));
  w(`assets/bosses/boss${wd.id}.svg`, A.bossSvg(wd.id, wd.boss.color));
});
w('assets/backgrounds/menu.svg', A.backgroundSvg({ id: 11, sky: ['#ffe3f4', '#ff9fd8', '#9d6bff'], accent: '#ff5fb3', deco: 'candy' }));
w('assets/icons/coin.svg', A.coinSvg());
w('assets/icons/star.svg', A.starSvg());
w('assets/icons/star-empty.svg', A.starEmptySvg());
w('assets/icons/premium.svg', A.premiumGemSvg());
w('assets/icons/heart.svg', A.heartSvg());
w('assets/icons/chest-wood.svg', A.chestSvg(false));
w('assets/icons/chest-gold.svg', A.chestSvg(true));
for (const k of ['hammer', 'lightning', 'shuffle', 'rocket', 'bomb', 'rainbow']) w(`assets/icons/b-${k}.svg`, A.boosterSvg(k));
w('assets/images/logo.svg', A.logoSvg());
w('assets/icons/icon.svg', A.iconSvg(false));
w('assets/icons/icon-maskable.svg', A.iconSvg(true));

const png = (svg, out, size) => execFileSync('rsvg-convert', ['-w', String(size), '-h', String(size), '-o', P(out), P(svg)]);
png('assets/icons/icon.svg', 'assets/icons/icon-192.png', 192);
png('assets/icons/icon.svg', 'assets/icons/icon-512.png', 512);
png('assets/icons/icon.svg', 'assets/icons/apple-touch-icon.png', 180);
png('assets/icons/icon.svg', 'assets/icons/favicon-64.png', 64);
png('assets/icons/icon-maskable.svg', 'assets/icons/icon-maskable-512.png', 512);
execFileSync('rsvg-convert', ['-w', '1024', '-o', P('assets/images/logo.png'), P('assets/images/logo.svg')]);
console.log('aset selesai');
