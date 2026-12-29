// Memastikan setiap kunci teks yang dipakai kode tersedia di Bahasa Indonesia dan English.
import fs from 'node:fs';
globalThis.document = { documentElement: {} };
const { KEYS, setLang, t } = await import('../js/i18n.js');
const D = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const files = fs.readdirSync(new URL('../js/', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'i18n.js');
const used = new Set(); const dyn = new Set();
for (const f of files) {
  const src = fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
  for (const m of src.matchAll(/\bt\(\s*'([A-Za-z0-9_]+)'\s*[,)]/g)) used.add(m[1]);
  for (const m of src.matchAll(/\b(?:header|sectionTitle)\(\s*'([A-Za-z0-9_]+)'/g)) used.add(m[1]);
  for (const m of src.matchAll(/\bt\(\s*'([A-Za-z0-9_]+)'\s*\+/g)) dyn.add(m[1]);
  for (const m of src.matchAll(/\bt\(\s*`([A-Za-z0-9_]+)\$\{/g)) dyn.add(m[1]);
}
const keys = new Set(KEYS);
const missing = [...used].filter(k => !keys.has(k));
// kunci dinamis dari data (sesuai cara ui-screens.js / ui.js menyusunnya)
const extra = [];
const add = (k) => extra.push(k);
const mis = D('missions.json'), rw = D('rewards.json');
const BOOST = ['hammer', 'lightning', 'shuffle', 'rocket', 'bomb', 'rainbow'];
for (const k of BOOST) { add('pw_' + k); add('pwd_' + k); if (!['lightning','shuffle'].includes(k)) add('mode_pick_' + k); }
const { CHARACTERS, PETS } = await import('../js/characters.js').catch(() => ({ CHARACTERS: [], PETS: [] }));
for (const c of CHARACTERS) { add('char_' + c.id); add('perk_' + c.id); }
for (const c of PETS) { add('pet_' + c.id); add('perk_' + c.id); }
for (const k of ['pink', 'sky', 'gold', 'night']) { add('theme_' + k); }
for (const k of ['wood', 'gold']) add('chest_' + k);
for (const k of ['ruby', 'sapphire', 'emerald', 'amethyst', 'topaz', 'diamond', 'crystal']) add('gem_' + k);
for (const m of [...mis.daily, ...mis.weekly]) add('m_' + m.id);
for (const a of mis.achievements) add('a_' + a.id.slice(2));
for (const pk of rw.packs) add('pack_' + pk.id);
const missing2 = extra.filter(k => !keys.has(k));
let bad = 0;
for (const lang of ['id', 'en']) {
  setLang(lang);
  for (const k of [...used, ...extra]) { if (!keys.has(k)) continue; const v = t(k); if (!v) { bad++; console.log('  kosong', lang, k); } }
}
console.log(`kunci terpakai literal: ${used.size}; awalan dinamis: ${[...dyn].join(',')}`);
console.log('hilang (literal):', missing.join(', ') || '-');
console.log('hilang (dinamis, informasi):', missing2.join(', ') || '-');
if (missing.length || missing2.length || bad) { console.log('GAGAL'); process.exit(1); }
console.log('I18N OK');
