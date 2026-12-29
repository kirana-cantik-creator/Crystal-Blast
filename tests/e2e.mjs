// Uji end-to-end di Chrome sungguhan (Playwright). Pakai: node tests/e2e.mjs [http://localhost:8123]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8123';
const results = []; const rec = (name, ok, extra = '') => { results.push([name, ok]); console.log((ok ? '  PASS ' : '  FAIL ') + name + (ok ? '' : '  ' + extra)); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: false, serviceWorkers: 'allow' });
const page = await ctx.newPage();
const jsErrors = [];
page.on('pageerror', e => jsErrors.push(e.message));
page.on('console', m => { if (m.type() === 'error') jsErrors.push('console: ' + m.text()); });
const wait = (ms) => page.waitForTimeout(ms);
const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('kcb_save') || 'null'));
const eng = (fn, arg) => page.evaluate(fn, arg);

async function openGame() {
  await page.goto(BASE + '/index.html');
  await page.waitForSelector('#tap-start.on', { timeout: 20000 });
  await page.click('#s-splash'); await wait(500);
}
async function cellXY(i) {
  return page.evaluate((i) => { const e = window.__engine, r = e.cv.getBoundingClientRect(), k = r.width / e.S; return { x: r.left + (e.ox + ((i & 7) + .5) * e.cell) * k, y: r.top + (e.oy + ((i >> 3) + .5) * e.cell) * k }; }, i);
}
async function dragMove(a, b) {
  const p = await cellXY(a), q = await cellXY(b);
  await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move((p.x + q.x) / 2, (p.y + q.y) / 2, { steps: 3 }); await page.mouse.move(q.x, q.y, { steps: 3 }); await page.mouse.up();
}
const idle = async () => { for (let k = 0; k < 120; k++) { if (await eng(() => !window.__engine.busy)) return true; await wait(100); } return false; };
async function playOne() {
  const m = await eng(() => { const b = window.__engine.board; const mv = b.findMoves().sort((x, y) => y.weight - x.weight)[0]; return mv ? { a: mv.a, b: mv.b } : null; });
  if (!m) return false; await dragMove(m.a, m.b); await idle(); return true;
}

console.log('P1 Membuka game');
await openGame();
rec('P1 splash selesai & beranda tampil', await page.locator('#s-home.active').count() === 1);
rec('P1 tidak ada error JS saat membuka', jsErrors.length === 0, jsErrors.join(' | '));

console.log('Layar & tombol (P15)');
const tiles = await page.locator('#s-home .tile, #s-home .btn3d').count();
rec('P15 beranda punya 10 menu (Mainkan + 9 ubin)', tiles >= 10, 'ditemukan ' + tiles);
const names = ['map', 'daily', 'missions', 'collection', 'shop', 'leaderboard', 'stats', 'settings', 'guide'];
for (let i = 0; i < names.length; i++) {
  await page.locator('#s-home .tile').nth(i).click(); await wait(350);
  const active = await page.locator('.screen.active').getAttribute('id');
  rec(`P15 menu ${names[i]} terbuka (${active})`, active === 's-' + names[i]);
  await page.locator('.screen.active .btn3d.back').click(); await wait(250);
  rec(`P15 tombol kembali dari ${names[i]}`, await page.locator('#s-home.active').count() === 1);
}

console.log('P2-P4 Bermain: tukar permata');
await page.locator('#s-home .btn3d.huge').click(); await wait(400);
rec('P15 intro level muncul', await page.locator('.modal').count() === 1);
await page.locator('.modal-foot .btn3d.primary').click(); await wait(1200);
rec('papan game aktif', await eng(() => !!window.__engine.board && window.__engine.active));
await page.keyboard.press('Escape'); await wait(300);
rec('P15 jeda via Esc menampilkan menu jeda', await page.locator('.modal').count() === 1);
const resumeBtn = page.locator('.modal-foot .btn3d').first(); await resumeBtn.click(); await wait(300);
rec('lanjutkan dari jeda', await page.locator('.modal').count() === 0);
// langkah tidak valid ditolak
const inv = await eng(() => { const b = window.__engine.board; for (let a = 0; a < 63; a++) { if ((a & 7) < 7 && b.canSwap(a, a + 1) && !b.evalSwap(a, a + 1)) return a; } return -1; });
const mv0 = await eng(() => window.__engine.board.moves);
if (inv >= 0) { await dragMove(inv, inv + 1); await idle(); }
rec('P2 tukar tak valid dikembalikan tanpa memakai langkah', inv >= 0 && await eng(() => window.__engine.board.moves) === mv0);
// langkah valid lewat swipe mouse
const before = await eng(() => ({ moves: window.__engine.board.moves, score: window.__engine.board.score }));
await playOne();
const after = await eng(() => ({ moves: window.__engine.board.moves, score: window.__engine.board.score, state: window.__engine.board.state }));
rec('P2/P3/P4 swipe menukar permata: langkah -1 dan skor naik', after.moves === before.moves - 1 && after.score > before.score, JSON.stringify([before, after]));
// tap-tap
const mt = await eng(() => { const b = window.__engine.board; if (b.state !== 'play') return null; const m = b.findMoves()[0]; return m ? { a: m.a, b: m.b, mv: b.moves } : null; });
if (mt) { const p = await cellXY(mt.a), q = await cellXY(mt.b); await page.mouse.click(p.x, p.y); await wait(100); await page.mouse.click(q.x, q.y); await idle(); }
rec('P2 tap-tap menukar permata', !mt || await eng(() => window.__engine.board.moves) === mt.mv - 1);
// keyboard
if (await eng(() => window.__engine.board.state) === 'play') {
  const hint = await eng(() => { const h = window.__engine.board.hint(); return h; });
  await page.keyboard.press('h'); await wait(300);
  rec('P15 hint dengan tombol H berjalan tanpa galat', jsErrors.length === 0, jsErrors.join('|'));
}

const st0 = await save();
await page.screenshot({ path: '/tmp/shots/e2e_game.png' });

console.log('P8-P12 Menang, koin, buka level, simpan progres');
// selesaikan level 1 dengan bermain sungguhan (swipe)
let guard = 0;
while (guard++ < 60 && await page.locator('.modal.win, .modal.lose').count() === 0) {
  if (await eng(() => window.__engine.board.state) !== 'play') { await wait(300); continue; }
  // utamakan langkah yang mengejar target (pilih langkah dengan bobot tertinggi)
  if (!await playOne()) await wait(300);
  await wait(150);
}
await wait(1200);
const won = await page.locator('.modal.win').count();
rec('P9 level 1 dapat dimenangkan lewat permainan', won === 1, (await page.locator('.modal-title').allTextContents()).join());
await page.screenshot({ path: '/tmp/shots/e2e_win.png' });
let s1 = await save();
rec('P8 target level terhitung (menang hanya saat target terpenuhi)', won === 1 ? await eng(() => window.__engine.board.checkWin()) : false);
rec('P10 koin bertambah setelah menang', won === 1 && s1.coins > st0.coins, `${st0.coins}->${s1.coins}`);
rec('P10 bintang tersimpan untuk level 1', won === 1 && (s1.progress.levels[1] && s1.progress.levels[1].stars) >= 1, JSON.stringify(s1.progress).slice(0, 200));
rec('P11 level 2 terbuka setelah level 1 selesai', won === 1 && s1.progress.unlocked >= 2, 'unlocked=' + s1.progress.unlocked);
await wait(600);
await page.reload(); await page.waitForSelector('#tap-start.on'); await page.click('#s-splash'); await wait(500);
const s2 = await save();
rec('P12 progres bertahan setelah halaman dimuat ulang', s2.coins === s1.coins && s2.progress.unlocked === s1.progress.unlocked);
const idb = await page.evaluate(() => new Promise(r => { const q = indexedDB.open('kirana-crystal-blast'); q.onsuccess = () => { try { const t = q.result.transaction('kv').objectStore('kv').getAll(); t.onsuccess = () => r(t.result.length); t.onerror = () => r(-1); } catch (e) { r(-2); } }; q.onerror = () => r(-3); }));
rec('P12 data juga tersimpan di IndexedDB', idb >= 1, 'idb=' + idb);

console.log('P9 Kalah');
await page.goto(BASE + '/__kosong__.html');
await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('kcb_save')); p.progress.unlocked = 50; p.progress.last = 50; localStorage.setItem('kcb_save', JSON.stringify(p)); });
await page.evaluate(() => new Promise(r => { const q = indexedDB.deleteDatabase('kirana-crystal-blast'); q.onsuccess = q.onerror = q.onblocked = () => r(); }));
await page.goto(BASE + '/index.html'); await page.waitForSelector('#tap-start.on'); await page.click('#s-splash'); await wait(500);
await page.evaluate(() => window.__ui && 0);
await page.locator('#s-home .tile').nth(0).click(); await wait(500);
const mapNode = page.locator('.node.cur'); await mapNode.click({ force: true }); await wait(400);
await page.locator('.modal-foot .btn3d.primary').click(); await wait(1000);
console.log('P7 Booster via UI');
const bb = page.locator('#s-game .bbtn');
const nb = await bb.count();
rec('P15 tombol booster tampil (6 booster + petunjuk)', nb >= 7, 'jumlah ' + nb);
const hammerBefore = st0.boosters.hammer;
await page.evaluate(() => { const e = window.__engine; });
await bb.nth(0).click(); await wait(300);
const modeOn = await page.locator('.modebar.on').count();
rec('Hammer: mode pilih target aktif', modeOn === 1);
if (modeOn) {
  const g0 = await eng(() => window.__engine.board.stats.gemsCleared);
  const hi = await eng(() => { const b = window.__engine.board; for (let i = 27; i < 64; i++) if (b.canUse('hammer', i)) return i; return 0; }); const p = await cellXY(hi); await page.mouse.click(p.x, p.y); await idle(); await wait(300);
  const g1 = await eng(() => window.__engine.board.stats.gemsCleared);
  rec('Hammer menghapus permata', g1 > g0);
  const st1 = await save();
  rec('Hammer: persediaan berkurang 1', st1.boosters.hammer === hammerBefore - 1, `${hammerBefore}->${st1.boosters.hammer}`);
}
// booster lain lewat UI
for (const [k, i] of [['lightning', 1], ['shuffle', 2]]) {
  const stb = await save(); const c0 = stb.boosters[k];
  await bb.nth(i).click(); await wait(400); await idle();
  if (await page.locator('.modebar.on').count()) { const p = await cellXY(20); await page.mouse.click(p.x, p.y); await idle(); }
  await wait(300);
  const sta = await save();
  rec(`Booster ${k}: persediaan berkurang`, sta.boosters[k] === c0 - 1, `${c0}->${sta.boosters[k]}`);
}
for (const [k, i] of [['rocket', 3], ['bomb', 4], ['rainbow', 5]]) {
  await idle(); await wait(500);
  const stt = await eng(() => window.__engine.board.state);
  if (stt !== 'play') { console.log('   (booster ' + k + ' dilewati: state=' + stt + ')'); rec('Booster ' + k + ' diuji', false, 'papan tidak dalam keadaan main: ' + stt); break; }
  const stb = await save(); const c0 = stb.boosters[k];
  await bb.nth(i).click(); await wait(300);
  const ci = await eng((k) => { const b = window.__engine.board; for (let j = 20 + (k * 5) % 30; j < 64; j++) if (b.canUse(k === 3 ? 'rocket' : k === 4 ? 'bomb' : 'rainbow', j)) return j; return 0; }, i); const p = await cellXY(ci); await page.mouse.click(p.x, p.y); await idle(); await wait(300);
  const sta = await save();
  rec(`Booster ${k}: persediaan berkurang`, sta.boosters[k] === c0 - 1, `${c0}->${sta.boosters[k]}`);
}


// habiskan langkah dengan langkah sebisanya
guard = 0;
while (guard++ < 400 && await page.locator('.modal.win, .modal.lose').count() === 0) {
  const ok = await eng(() => { const b = window.__engine.board; return b.state === 'play'; });
  if (!ok) { await wait(300); continue; }
  const m = await eng(() => { const b = window.__engine.board; const mv = b.findMoves().sort((x, y) => x.weight - y.weight)[0]; return mv ? { a: mv.a, b: mv.b } : null; });
  if (m) { await dragMove(m.a, m.b); await idle(); }
}
await wait(1500);
const lost = await page.locator('.modal.lose').count(), won2 = await page.locator('.modal.win').count();
rec('P9 level dapat berakhir kalah (modal kalah) atau menang saat langkah habis', lost + won2 === 1, 'lose=' + lost + ' win=' + won2);
if (!lost && !won2) { await page.screenshot({ path: '/tmp/shots/e2e_lose_fail.png' }); console.log('   debug', JSON.stringify(await eng(() => { const e = window.__engine, b = e.board; return { state: b.state, moves: b.moves, busy: e.busy, paused: e.paused, ended: e.ended, mode: e.mode, goals: b.goals }; }))); }
if (lost) { await page.screenshot({ path: '/tmp/shots/e2e_lose.png' }); rec('modal kalah punya tombol ulang/menu', await page.locator('.modal-foot .btn3d').count() >= 2); }

console.log('PWA & offline (P13, P14)');
const man = await page.evaluate(async () => { const r = await fetch('manifest.json'); return r.json(); });
rec('P13 manifest memiliki nama, start_url, display standalone', !!man.name && !!man.start_url && man.display === 'standalone');
const icons = man.icons || [];
rec('P13 ikon 192 & 512 (+maskable) ada', icons.some(i => i.sizes === '192x192') && icons.some(i => i.sizes === '512x512') && icons.some(i => i.purpose === 'maskable'));
const iconsOk = await page.evaluate(async (ic) => (await Promise.all(ic.map(i => fetch(i.src).then(r => r.ok)))).every(Boolean), icons);
rec('P13 semua ikon manifest dapat diunduh', iconsOk);
const swState = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; for (let k = 0; k < 100 && !r.active; k++) await new Promise(x => setTimeout(x, 100)); return r.active && r.active.state; });
rec('P13 service worker aktif', swState === 'activated' || swState === 'activating', String(swState));
await wait(1500);
const cached = await page.evaluate(async () => { const ks = await caches.keys(); let n = 0; for (const k of ks) n += (await (await caches.open(k)).keys()).length; return n; });
const sw = await (await fetch(BASE + '/service-worker.js')).text();
const need = (sw.match(/"[^"]+"/g) || []).length;
rec('P14 seluruh aset ter-cache di kunjungan pertama', cached >= need - 1, `cache=${cached} daftar=${need}`);
await ctx.setOffline(true);
await page.reload(); 
let offOk = true; try { await page.waitForSelector('#tap-start.on', { timeout: 15000 }); await page.click('#s-splash'); await wait(500); } catch (e) { offOk = false; }
rec('P14 game terbuka saat offline', offOk && await page.locator('#s-home.active').count() === 1);
if (offOk) { await page.locator('#s-home .btn3d.huge').click(); await wait(400); await page.locator('.modal-foot .btn3d.primary').click(); await wait(1200); rec('P14 level dapat dimainkan offline', await eng(() => !!window.__engine.board)); await playOne(); }
await ctx.setOffline(false);

console.log('P16 Galat JavaScript');
const real = jsErrors.filter(e => !/net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
rec('P16 tidak ada error JavaScript sepanjang uji', real.length === 0, real.join(' | '));
await browser.close();
const f = results.filter(r => !r[1]).length;
console.log(`\nHASIL E2E: ${results.length - f} lulus, ${f} gagal`);
process.exit(f ? 1 : 0);
