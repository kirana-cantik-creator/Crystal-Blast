/* main.js — titik masuk: memuat data, penyimpanan, bahasa, UI, service worker, dan penanganan siklus hidup aplikasi. */
import { loadData } from './data.js';
import { load, save, store } from './storage.js';
import { setLang } from './i18n.js';
import { audio } from './audio.js';
import { refresh as refreshMissions } from './missions.js';
import { initUI, setLoad, splashReady, pauseIfPlaying } from './ui.js';
import { go, back, hasModal, closeTopModal, currentScreen } from './ui-core.js';

function fatal(msg) {
  const f = document.getElementById('fatal'); if (!f) return;
  f.hidden = false; f.textContent = '';
  const h = document.createElement('h2'); h.textContent = 'KIRANA CANTIK – CRYSTAL BLAST 3D';
  const p = document.createElement('p'); p.textContent = msg;
  const b = document.createElement('button'); b.textContent = 'Muat ulang / Reload'; b.onclick = () => location.reload();
  f.append(h, p, b);
}

const errors = [];
window.__errors = errors;
window.addEventListener('error', (e) => { errors.push(String(e.message)); });
window.addEventListener('unhandledrejection', (e) => { errors.push('promise: ' + String(e.reason && e.reason.message || e.reason)); });

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__installPrompt = e; });
window.addEventListener('appinstalled', () => { window.__installPrompt = null; });

function registerSW() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  navigator.serviceWorker.register('service-worker.js').catch((e) => console.warn('SW gagal:', e));
}

async function boot() {
  setLoad(0.05);
  await loadData(); setLoad(0.3);
  await load(); setLang(store.data.settings.lang); setLoad(0.5);
  refreshMissions();
  await initUI(); go('splash', { replace: true }); setLoad(1);
  registerSW();

  // tombol Kembali (Android) dan riwayat
  try { history.replaceState({ s: 'splash' }, ''); } catch (e) { /* abaikan */ }
  window.addEventListener('popstate', () => {
    const s = currentScreen();
    if (s === 'splash') return;
    if (hasModal()) { if (!closeTopModal()) { /* modal tidak bisa ditutup */ } try { history.pushState({ s }, ''); } catch (e) { /* abaikan */ } return; }
    if (s === 'game') { pauseIfPlaying(); try { history.pushState({ s }, ''); } catch (e) { /* abaikan */ } return; }
    if (s === 'home') { try { history.pushState({ s }, ''); } catch (e) { /* abaikan */ } return; }
    back();
  });

  // jeda otomatis saat tab/aplikasi disembunyikan
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pauseIfPlaying(); audio.suspend(true); save(true); } else audio.suspend(false);
  });
  window.addEventListener('pagehide', () => save(true));

  splashReady(() => {
    audio.unlock();
    go('home', { replace: true });
    audio.playMusic('music-menu');
  });
}

boot().catch((e) => { console.error(e); fatal('Gagal memulai: ' + (e && e.message || e)); });
