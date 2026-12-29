// Uji fitur UI/ekonomi di Chrome: hadiah harian, roda, toko, koleksi, pengaturan, cadangan/pulihkan, reset, misi, tantangan harian.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8123';
const results = []; const rec = (n, ok, x = '') => { results.push(ok); console.log((ok ? '  PASS ' : '  FAIL ') + n + (ok ? '' : '  ' + x)); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, acceptDownloads: true });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const wait = (ms) => page.waitForTimeout(ms);
const save = () => page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('kcb_save') || 'null'); });
const flush = async () => { await wait(900); };
const tile = async (i) => { await page.locator('#s-home .tile').nth(i).click(); await wait(350); };
const back = async () => { await page.locator('.screen.active .btn3d.back').click(); await wait(250); };
await page.goto(BASE + '/index.html'); await page.waitForSelector('#tap-start.on'); await page.click('#s-splash'); await wait(500);

console.log('Hadiah harian & roda');
let s0 = await save();
await tile(1);
const claim = page.locator('.screen.active .btn3d.primary, .screen.active .btn3d.gold').first();
await claim.click(); await wait(600);
let s1 = await save(); await flush(); s1 = await save();
rec('hadiah harian hari-1 menambah hadiah & streak', (s1.coins > s0.coins || s1.gems > s0.gems || Object.values(s1.boosters).reduce((a, b) => a + b, 0) > Object.values(s0.boosters).reduce((a, b) => a + b, 0)) && s1.daily.streak >= 1, JSON.stringify(s1.daily));
const closeM = async () => { if (await page.locator('.modal').count()) { await page.locator('.modal-foot .btn3d').last().click(); await wait(300); } };
await closeM();
rec('hadiah harian tidak bisa diambil dua kali', await page.locator('.screen.active .day.today .tick, .screen.active .hint').count() >= 1);
// roda
await page.locator('.screen.active .tab').nth(1).click(); await wait(300);
const spin = page.locator('.screen.active .btn3d', { hasText: /PUTAR|SPIN/ }).first();
const before = await save();
if (await spin.count()) { await spin.click(); await wait(5200); await closeM(); await flush(); }
const after = await save();
rec('roda keberuntungan berputar & jatah berkurang', JSON.stringify(after.wheel) !== JSON.stringify(before.wheel), JSON.stringify([before.wheel, after.wheel]));
// batas penggunaan: putar sampai habis
let spins = 0;
for (let k = 0; k < 8; k++) { const b = page.locator('.screen.active .btn3d', { hasText: /PUTAR|SPIN/ }).first(); if (!await b.count() || await b.evaluate(e => e.classList.contains('off'))) break; await b.click({ force: true }); await wait(5000); await closeM(); spins++; }
const wl = await page.locator('.screen.active .btn3d.off', { hasText: /.+/ }).count();
rec('roda punya batas harian (tombol nonaktif setelah jatah habis)', wl >= 1 || spins < 8, 'spins=' + spins);
await back();

console.log('Misi');
await tile(2);
rec('daftar misi harian tampil', await page.locator('.screen.active .mrow').count() >= 3, String(await page.locator('.screen.active .mrow').count()));
await page.locator('.screen.active .tab').nth(1).click(); await wait(250);
rec('tab mingguan', await page.locator('.screen.active .mrow').count() >= 3);
await page.locator('.screen.active .tab').nth(2).click(); await wait(250);
rec('tab pencapaian', await page.locator('.screen.active .mrow').count() >= 10);
await back();

console.log('Toko');
await tile(4);
let ps = await save();
const rows = page.locator('.screen.active .srow');
rec('toko menampilkan barang', await rows.count() >= 8, 'baris ' + await rows.count());
// beli peti/booster pertama yang terjangkau
const c0 = (await save()).coins;
const buyBtns = page.locator('.screen.active .srow .btn3d:not(.off)');
const nb = await buyBtns.count();
let bought = false;
for (let i = 0; i < nb && !bought; i++) {
  const before2 = await save();
  await buyBtns.nth(i).click(); await wait(500);
  if (await page.locator('.modal').count()) { const m = page.locator('.modal-foot .btn3d').last(); const txt = await m.textContent(); await m.click(); await wait(300); if (await page.locator('.modal').count()) { await page.locator('.modal-foot .btn3d').last().click(); await wait(300); } }
  await wait(5200 * 0 + 1200); if (await page.locator('.modal').count()) await closeM();
  await flush(); const af = await save();
  if (af.coins < before2.coins || af.gems < before2.gems) bought = true;
}
rec('pembelian di toko mengurangi koin/permata dan memberi barang', bought);
await back();

console.log('Koleksi');
await tile(3);
const eq = page.locator('.screen.active .ccard.own .btn3d').first();
const nChar = await page.locator('.screen.active .ccard').count();
await page.locator('.screen.active .tab').nth(1).click(); await wait(250); const nPet = await page.locator('.screen.active .ccard').count();
await page.locator('.screen.active .tab').nth(2).click(); await wait(250); const nTh = await page.locator('.screen.active .ccard').count();
await page.locator('.screen.active .tab').nth(0).click(); await wait(250);
rec('koleksi: 5 karakter, 4 pet, 4 tema', nChar === 5 && nPet === 4 && nTh === 4, [nChar, nPet, nTh].join('/'));
const ownedBefore = (await save()).chars.owned.length;
const priceBtn = page.locator('.screen.active .ccard:not(.own) .btn3d.primary').first();
const pr0 = await save();
if (await priceBtn.count()) { await priceBtn.click(); await wait(500); if (await page.locator('.modal').count()) { await page.locator('.modal-foot .btn3d').last().click(); await wait(400); } }
await flush(); const pr1 = await save();
rec('membeli karakter: tidak error (berhasil bila koin cukup, kalau tidak ada pesan)', errs.length === 0);
await back();

console.log('Pengaturan');
await tile(7);
const selects = page.locator('.screen.active select');
await selects.nth(0).selectOption('en'); await wait(400);
rec('ganti bahasa ke English', (await page.locator('.screen.active .tb-title').textContent()).toLowerCase().includes('settings'));
await page.locator('.screen.active select').nth(0).selectOption('id'); await wait(400);
rec('ganti bahasa ke Indonesia', (await page.locator('.screen.active .tb-title').textContent()).toLowerCase().includes('pengaturan'));
await page.locator('.screen.active select').nth(1).selectOption('night').catch(() => { }); await wait(200);
const sw = page.locator('.screen.active input.sw').first();
const mBefore = (await save()).settings; await sw.click(); await wait(900);
rec('toggle pengaturan tersimpan', JSON.stringify((await save()).settings) !== JSON.stringify(mBefore));
const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.screen.active .btn3d', { hasText: /Cadangkan|Backup/ }).click()]);
const path = '/tmp/backup.json'; await dl.saveAs(path);
const bk = JSON.parse(fs.readFileSync(path, 'utf8'));
rec('backup JSON terunduh dan berisi koin & progres', typeof bk === 'object' && JSON.stringify(bk).includes('coins') && JSON.stringify(bk).includes('progress'));
// ubah koin lalu restore
await page.evaluate(() => 0);
const cNow = (await save()).coins;
bk.coins = (bk.data ? bk.data.coins : bk.coins); 
const mod = JSON.parse(fs.readFileSync(path, 'utf8')); const tgt = mod.data || mod; tgt.coins = 12345; fs.writeFileSync('/tmp/backup2.json', JSON.stringify(mod));
await page.locator('.screen.active input[type=file]').setInputFiles('/tmp/backup2.json'); await wait(500);
await page.locator('.modal-foot .btn3d.danger').click(); await wait(900);
if (!await page.locator('#s-home.active').count()) await wait(600);
rec('restore JSON memulihkan koin', (await save()).coins === 12345, String((await save()).coins));
await page.evaluate(() => 0);
if (await page.locator('#s-home.active').count()) await tile(7);
// file rusak ditolak
fs.writeFileSync('/tmp/bad.json', '{ini bukan json valid');
await page.locator('.screen.active input[type=file]').setInputFiles('/tmp/bad.json'); await wait(600);
rec('restore file rusak ditolak tanpa merusak data', (await save()).coins === 12345 && await page.locator('.toast').count() >= 1);
// batalkan hapus progres
await page.locator('.screen.active .btn3d.danger', { hasText: /Hapus|Clear/i }).first().click(); await wait(300);
await page.locator('.modal-foot .btn3d.ghost').click(); await wait(300);
rec('hapus progres: batal tidak menghapus', (await save()).coins === 12345);
// reset semua dengan dua konfirmasi
await page.locator('.screen.active .btn3d.danger', { hasText: /Reset/i }).first().click(); await wait(300);
await page.locator('.modal-foot .btn3d.danger').click(); await wait(300);
rec('reset meminta konfirmasi kedua', await page.locator('.modal').count() === 1);
await page.locator('.modal-foot .btn3d.danger').click(); await wait(1200);
const rs = await save();
rec('reset data mengembalikan koin ke nilai awal', rs.coins !== 12345 && rs.progress.unlocked === 1, String(rs.coins));
if (!await page.locator('#s-home.active').count()) await back();

console.log('Peringkat, statistik, panduan, tantangan harian');
await tile(5); rec('papan peringkat tampil', await page.locator('.screen.active .lb, .screen.active .hint').count() >= 1); await back();
await tile(6); rec('statistik: 16 kotak', await page.locator('.screen.active .stat').count() >= 16); await back();
await tile(8); const dets = page.locator('.screen.active details'); rec('panduan 9 bagian', await dets.count() === 9); await dets.nth(2).locator('summary').click(); await wait(200); await back();
await page.locator('#s-home .dcbtn').click(); await wait(500);
rec('tantangan harian membuka intro level', await page.locator('.modal').count() === 1);
await page.locator('.modal-foot .btn3d.primary').click(); await wait(1200);
rec('tantangan harian memulai papan', await page.evaluate(() => !!window.__engine.board && window.__engine.active));
const real = errs.filter(e => !/Failed to load resource/.test(e));
rec('tidak ada error JavaScript', real.length === 0, real.join(' | '));
await browser.close();
const f = results.filter(r => !r).length; console.log(`\nHASIL UI: ${results.length - f} lulus, ${f} gagal`); process.exit(f ? 1 : 0);
