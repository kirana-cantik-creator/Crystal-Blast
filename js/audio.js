/* audio.js — pemutar audio lokal (WebAudio): musik latar loop + efek suara + getar. */
import { store } from './storage.js';

const SFX = ['click', 'swap', 'invalid', 'match1', 'match2', 'match3', 'match4', 'match5', 'pop', 'combo', 'rocket', 'bomb', 'rainbow', 'lightning', 'hammer', 'shuffle', 'win', 'lose', 'reward', 'coin', 'star', 'boss', 'freeze', 'wheel'];

class AudioMgr {
  constructor() { this.ctx = null; this.buf = {}; this.music = null; this.track = null; this.loading = {}; this.unlocked = false; this.want = null; }
  _ensure() {
    if (this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.mGain = this.ctx.createGain(); this.mGain.connect(this.master);
    this.sGain = this.ctx.createGain(); this.sGain.connect(this.master);
    this.apply();
    return true;
  }
  unlock() {
    if (!this._ensure()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (!this.unlocked) { this.unlocked = true; SFX.forEach(n => this._load(n, 'wav')); if (this.want) this.playMusic(this.want); }
  }
  async _load(name, ext) {
    if (this.buf[name]) return this.buf[name];
    if (this.loading[name]) return this.loading[name];
    this.loading[name] = (async () => {
      try {
        const r = await fetch(`assets/audio/${name}.${ext}`); const ab = await r.arrayBuffer();
        const b = await new Promise((res, rej) => { const p = this.ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
        this.buf[name] = b; return b;
      } catch (e) { return null; }
    })();
    return this.loading[name];
  }
  apply() {
    const s = store.data && store.data.settings; if (!s || !this.ctx) return;
    this.master.gain.value = s.mute ? 0 : 1;
    this.mGain.gain.value = s.music * 0.7; this.sGain.gain.value = s.sfx;
  }
  play(name, opt = {}) {
    if (!this.ctx || !this.unlocked) return;
    const s = store.data.settings; if (s.mute || s.sfx <= 0) return;
    const b = this.buf[name]; if (!b) return;
    const src = this.ctx.createBufferSource(); src.buffer = b;
    if (opt.rate) src.playbackRate.value = opt.rate;
    if (opt.vol != null) { const g = this.ctx.createGain(); g.gain.value = opt.vol; src.connect(g); g.connect(this.sGain); } else src.connect(this.sGain);
    src.start();
  }
  async playMusic(track) {
    this.want = track;
    if (!this.ctx || !this.unlocked) return;
    if (this.track === track && this.music) return;
    this.stopMusic();
    const b = await this._load(track, 'mp3');
    if (!b || this.want !== track) return;
    const src = this.ctx.createBufferSource(); src.buffer = b; src.loop = true; src.connect(this.mGain); src.start();
    this.music = src; this.track = track;
  }
  stopMusic() { if (this.music) { try { this.music.stop(); } catch (e) { /* abaikan */ } this.music = null; this.track = null; } }
  suspend(v) { if (!this.ctx) return; if (v) this.ctx.suspend(); else if (this.unlocked) this.ctx.resume(); }
  vibrate(ms) { const s = store.data && store.data.settings; if (s && s.vibrate && !s.mute && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* abaikan */ } } }
}
export const audio = new AudioMgr();
export const sfx = (n, o) => audio.play(n, o);
