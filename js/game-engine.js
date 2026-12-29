/* game-engine.js — tampilan permainan (Canvas 2D): render papan, animasi, input sentuh/mouse/keyboard,
 * pemutar event dari Board, efek visual dan suara. Logika aturan ada di board.js. */
import { Board, idx, rowOf, colOf, W, H, N } from './board.js';
import { Sprites, gemKey, drawSpecial, drawStone, drawIce, drawJelly, drawStar, roundRect, GEM_COLORS } from './gem.js';
import { Effects } from './effects.js';
import { THEMES } from './characters.js';
import { sfx, audio } from './audio.js';
import { store } from './storage.js';
import { t } from './i18n.js';
import { needsTarget } from './powerups.js';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export class GameView {
  constructor(canvas, wrap, hooks) {
    this.cv = canvas; this.wrap = wrap; this.hooks = hooks;
    this.ctx = canvas.getContext('2d');
    this.sprites = new Sprites(); this.fx = new Effects();
    this.map = new Map(); this.dying = [];
    this.board = null; this.level = null;
    this.sel = null; this.drag = null; this.cursor = null; this.mode = null;
    this.busy = false; this.paused = false; this.ended = false; this.active = false;
    this.hintMove = null; this.idle = 0; this.time = 0; this.playTime = 0;
    this.tut = null; this.tutMove = null;
    this.S = 320; this.cell = 40; this.ox = 8; this.oy = 8; this.dpr = 1;
    this.bg = null; this.runId = 0;
    this._bind();
    this.last = performance.now();
    requestAnimationFrame((ts) => this._loop(ts));
  }

  async init() { await this.sprites.load(); this.resize(); }

  /* ---------- ukuran ---------- */
  resize() {
    const w = this.wrap.clientWidth, h = this.wrap.clientHeight;
    if (w < 20 || h < 20) return;
    const S = Math.floor(Math.min(w, h));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.S = S;
    this.cv.style.width = S + 'px'; this.cv.style.height = S + 'px';
    this.cv.width = Math.round(S * this.dpr); this.cv.height = Math.round(S * this.dpr);
    const pad = S * 0.03;
    this.cell = (S - pad * 2) / 8; this.ox = pad; this.oy = pad;
    this.sprites.reset(); this.bg = null;
  }

  _buildBg() {
    const S = this.S, c = document.createElement('canvas');
    c.width = Math.round(S * this.dpr); c.height = Math.round(S * this.dpr);
    const x = c.getContext('2d'); x.scale(this.dpr, this.dpr);
    const th = THEMES[store.data.themes.active] || THEMES.pink;
    const fg = x.createLinearGradient(0, 0, 0, S); fg.addColorStop(0, th.frame[0]); fg.addColorStop(0.5, th.frame[1]); fg.addColorStop(1, th.frame[2]);
    x.shadowColor = 'rgba(40,0,60,.55)'; x.shadowBlur = S * 0.04; x.shadowOffsetY = S * 0.015;
    x.fillStyle = fg; roundRect(x, S * 0.004, S * 0.004, S * 0.992, S * 0.992, S * 0.05); x.fill();
    x.shadowColor = 'transparent';
    x.fillStyle = th.panel; roundRect(x, S * 0.016, S * 0.016, S * 0.968, S * 0.968, S * 0.04); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; roundRect(x, S * 0.008, S * 0.008, S * 0.984, S * 0.984, S * 0.047); x.stroke();
    if (this.board) {
      for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) {
        if (this.board.cells[idx(r, q)].hole) continue;
        x.fillStyle = (r + q) % 2 ? th.a : th.b;
        roundRect(x, this.ox + q * this.cell + 1, this.oy + r * this.cell + 1, this.cell - 2, this.cell - 2, this.cell * 0.16); x.fill();
      }
    }
    this.bg = c;
  }

  /* ---------- mulai level ---------- */
  start(level, opts = {}) {
    this.runId++;
    this.level = level;
    this.board = new Board(level, opts.board || {});
    this.map.clear(); this.dying.length = 0; this.fx.clear(); this.sprites.reset();
    this.sel = null; this.drag = null; this.mode = null; this.busy = false; this.paused = false; this.ended = false;
    this.hintMove = null; this.idle = 0; this.playTime = 0; this.tutMove = null;
    this.tut = opts.tut ? { mode: opts.tut, left: opts.tut === 'basic' ? 3 : opts.tut === 'special' ? 2 : 0 } : null;
    this.bg = null;
    this.resize();
    this._initSprites();
    this.hooks.onHud && this.hooks.onHud(this.board);
    sfx('swap');
    setTimeout(() => { this._tutorialStep(); }, 900);
  }

  _initSprites() {
    for (let i = 0; i < N; i++) {
      const g = this.board.cells[i].g; if (!g) continue;
      const r = rowOf(i), c = colOf(i);
      this.map.set(g.id, this._mk(g, c, r - 9 - c * 0.35 - Math.random() * 0.6, c, r));
    }
  }
  _mk(g, x, y, tx, ty) { return { id: g.id, g, x, y, tx, ty, vy: 0, pop: 1, squash: 0 }; }

  sync() {
    const seen = new Set();
    for (let i = 0; i < N; i++) {
      const g = this.board.cells[i].g; if (!g) continue;
      seen.add(g.id);
      const r = rowOf(i), c = colOf(i);
      let s = this.map.get(g.id);
      if (!s) {
        s = this._mk(g, c, g.fr != null ? g.fr : r, c, r);
        if (g.fr == null) s.pop = 0;
        this.map.set(g.id, s);
      }
      s.g = g; s.tx = c; s.ty = r;
    }
    for (const [id, s] of this.map) {
      if (!seen.has(id)) { this.map.delete(id); this.dying.push({ s, age: 0, life: 0.18 }); }
    }
  }

  settled() {
    for (const s of this.map.values()) if (Math.abs(s.x - s.tx) > 0.012 || Math.abs(s.y - s.ty) > 0.012 || s.pop < 1) return false;
    return true;
  }
  async settle(maxMs = 1600) {
    const t0 = performance.now();
    while (!this.settled() && performance.now() - t0 < maxMs) await sleep(16);
    if (!this.settled()) for (const s of this.map.values()) { s.x = s.tx; s.y = s.ty; s.pop = 1; s.vy = 0; }
  }

  /* ---------- input ---------- */
  _bind() {
    const cv = this.cv;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => this._down(e));
    cv.addEventListener('pointermove', (e) => this._move(e));
    window.addEventListener('pointerup', () => { this.drag = null; });
    window.addEventListener('pointercancel', () => { this.drag = null; });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this._key(e));
    if (window.ResizeObserver) { this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.wrap); }
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
  }
  canInput() { return this.active && this.board && !this.busy && !this.paused && !this.ended && this.board.state === 'play'; }
  _cellAt(e) {
    const rect = this.cv.getBoundingClientRect();
    const px = (e.clientX - rect.left) * (this.S / rect.width), py = (e.clientY - rect.top) * (this.S / rect.height);
    const c = Math.floor((px - this.ox) / this.cell), r = Math.floor((py - this.oy) / this.cell);
    if (r < 0 || c < 0 || r >= H || c >= W) return null;
    return idx(r, c);
  }
  _down(e) {
    audio.unlock();
    if (!this.canInput()) return;
    e.preventDefault();
    const i = this._cellAt(e); if (i == null) return;
    this.idle = 0; this.hintMove = null; this.cursor = null;
    if (this.mode) { this._useAt(i); return; }
    if (this.sel != null && this.sel !== i) {
      const d = Math.abs(rowOf(i) - rowOf(this.sel)) + Math.abs(colOf(i) - colOf(this.sel));
      if (d === 1) { const a = this.sel; this.sel = null; this.trySwap(a, i); return; }
    }
    if (this.sel === i) { this.sel = null; return; }
    if (this.board.cells[i].hole) return;
    this.sel = i; sfx('click');
    this.drag = { i, x: e.clientX, y: e.clientY };
  }
  _move(e) {
    if (!this.drag || !this.canInput()) return;
    const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
    const rect = this.cv.getBoundingClientRect(), th = this.cell * (rect.width / this.S) * 0.38;
    if (Math.hypot(dx, dy) < th) return;
    const i = this.drag.i; let r = rowOf(i), c = colOf(i);
    if (Math.abs(dx) > Math.abs(dy)) c += dx > 0 ? 1 : -1; else r += dy > 0 ? 1 : -1;
    this.drag = null; this.sel = null;
    if (r < 0 || c < 0 || r >= H || c >= W) return;
    this.trySwap(i, idx(r, c));
  }
  _key(e) {
    if (!this.active) return;
    const k = e.key;
    if (k === 'Escape' || k === 'p' || k === 'P') { this.hooks.onPauseKey && this.hooks.onPauseKey(); return; }
    if (!this.canInput()) return;
    if (k === 'h' || k === 'H') { this.showHint(true); return; }
    const dirs = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (dirs[k]) {
      e.preventDefault(); this.idle = 0; this.hintMove = null;
      if (!this.cursor) this.cursor = idx(3, 3);
      const [dr, dc] = dirs[k]; const r = rowOf(this.cursor) + dr, c = colOf(this.cursor) + dc;
      if (r < 0 || c < 0 || r >= H || c >= W) return;
      const ni = idx(r, c);
      if (this.sel != null) { const a = this.sel; this.sel = null; this.cursor = ni; this.trySwap(a, ni); } else this.cursor = ni;
    } else if (k === 'Enter' || k === ' ') {
      e.preventDefault(); if (this.cursor == null) this.cursor = idx(3, 3);
      if (this.mode) { this._useAt(this.cursor); return; }
      this.sel = this.sel === this.cursor ? null : this.cursor; sfx('click');
    }
  }

  /* ---------- aksi ---------- */
  async trySwap(a, b) {
    if (!this.canInput()) return;
    if (this.tutMove) {
      const ok = (a === this.tutMove.a && b === this.tutMove.b) || (a === this.tutMove.b && b === this.tutMove.a);
      if (!ok) { sfx('invalid'); this.fx.addShake(2); return; }
    }
    this.busy = true; this.sel = null; this.hintMove = null;
    const wasTut = !!this.tutMove; this.tutMove = null;
    const rid = this.runId;
    const gen = this.board.trySwap(a, b);
    const ok = await this._run(gen, rid);
    if (rid !== this.runId) return;
    this.busy = false;
    if (ok && wasTut && this.tut) { this.tut.left--; }
    this._afterMove();
  }

  async _run(gen, rid) {
    let ret = false;
    while (true) {
      const n = gen.next();
      if (n.done) { ret = n.value; break; }
      if (rid !== this.runId) return false;
      await this._handle(n.value);
    }
    return ret;
  }

  startMode(kind) {
    if (!this.canInput()) return false;
    if (!needsTarget(kind)) return this._doBooster(kind, -1);
    this.mode = kind; this.sel = null; this.hintMove = null;
    return true;
  }
  cancelMode() { this.mode = null; }
  _useAt(i) {
    const kind = this.mode;
    if (!this.board.canUse(kind, i)) { sfx('invalid'); this.fx.addShake(2); return; }
    this.mode = null;
    this._doBooster(kind, i);
  }
  async _doBooster(kind, i) {
    if (!this.board.canUse(kind, i)) { sfx('invalid'); return false; }
    if (this.hooks.consumeBooster && !this.hooks.consumeBooster(kind)) return false;
    this.busy = true; this.hintMove = null; this.mode = null;
    const rid = this.runId;
    await this._run(this.board.useBooster(kind, i), rid);
    if (rid !== this.runId) return true;
    this.busy = false;
    this.hooks.onHud && this.hooks.onHud(this.board);
    this._afterMove(true);
    return true;
  }

  showHint(manual = false) {
    if (!this.board || this.board.state !== 'play') return;
    const m = this.board.hint(); if (!m) return;
    this.hintMove = { a: m.a, b: m.b, t: this.time };
    if (manual) sfx('star');
  }

  _afterMove(booster = false) {
    this.idle = 0;
    if (this.board.state === 'won') this._end('won');
    else if (this.board.state === 'lost') this._end('lost');
    else if (!booster) this._tutorialStep();
  }

  async _end(state) {
    if (this.ended) return;
    this.ended = true; this.hintMove = null;
    if (state === 'won') { sfx('win'); audio.vibrate([40, 40, 80]); this.fx.ring(this.S / 2, this.S / 2, '#ffe14d', this.S * 0.6, 0.8); for (let k = 0; k < 6; k++) this.fx.burst(this.S * (0.15 + Math.random() * 0.7), this.S * (0.2 + Math.random() * 0.5), GEM_COLORS[k % 7], 14, 300, 6); }
    else { sfx('lose'); audio.vibrate(120); }
    const rid = this.runId;
    await sleep(state === 'won' ? 1100 : 700);
    if (rid !== this.runId) return;
    this.hooks.onEnd && this.hooks.onEnd({ state, board: this.board, level: this.level, playTime: this.playTime });
  }

  continueWith(n) {
    this.board.addMoves(n); this.ended = false; this.busy = false;
    this.hooks.onHud && this.hooks.onHud(this.board);
    if (!this.board.hasMove()) { this.busy = true; this._run(this.board.shuffle(true), this.runId).then(() => { this.busy = false; }); }
  }

  /* ---------- tutorial ---------- */
  _tutorialStep() {
    if (!this.tut || this.ended || !this.board || this.board.state !== 'play') return;
    if (this.tut.left <= 0) { this.tut = null; this.tutMove = null; this.hooks.onTutorial && this.hooks.onTutorial(null); return; }
    const mv = this.board.findMoves();
    if (!mv.length) return;
    let pick = null;
    if (this.tut.mode === 'special') { pick = mv.filter(m => m.groups.some(g => g.kind)).sort((a, b) => b.weight - a.weight)[0]; }
    if (!pick) pick = mv.sort((a, b) => b.weight - a.weight)[0];
    this.tutMove = { a: pick.a, b: pick.b };
    const step = this.tut.mode === 'basic' ? 3 - this.tut.left : 0;
    let key = 'tut_basic_' + (step + 1);
    if (this.tut.mode === 'special') key = pick.groups.some(g => g.kind) ? 'tut_special_1' : 'tut_special_2';
    this.hooks.onTutorial && this.hooks.onTutorial(t(key));
  }

  /* ---------- penanganan event ---------- */
  _px(i) { return [this.ox + (colOf(i) + 0.5) * this.cell, this.oy + (rowOf(i) + 0.5) * this.cell]; }

  async _handle(ev) {
    switch (ev.type) {
      case 'swap': this.sync(); sfx('swap'); await this.settle(500); break;
      case 'invalid': if (ev.back) { this.sync(); await this.settle(500); } sfx('invalid'); audio.vibrate(30); this.fx.addShake(2); break;
      case 'clear': await this._onClear(ev); break;
      case 'fall': this.sync(); await this.settle(1800); break;
      case 'collect': {
        for (const it of ev.items) {
          const s = this.map.get(it.id); if (s) { this.map.delete(it.id); this.dying.push({ s, age: 0, life: 0.35 }); }
          const [x, y] = this._px(it.i); this.fx.burst(x, y, '#ffe14d', 14, 260, 6); this.fx.text(x, y - 20, it.item === 'key' ? t('fx_key') : t('fx_saved'), '#fff7a8', 22);
        }
        sfx('star'); audio.vibrate(30); this.hooks.onHud && this.hooks.onHud(this.board); await sleep(280); break;
      }
      case 'shuffle':
        this.fx.text(this.S / 2, this.S / 2, ev.boss ? t('fx_scramble') : t('fx_shuffle'), '#fff', 30);
        sfx('shuffle'); this.sync(); await this.settle(900); break;
      case 'boss': await this._onBoss(ev); break;
      case 'bonusSpecial': this.sync(); { const [x, y] = this._px(ev.i); this.fx.ring(x, y, '#fff', this.cell * 1.2, 0.3); } sfx('star'); await sleep(140); break;
      case 'booster': this._onBooster(ev); await sleep(ev.place ? 250 : 120); break;
      case 'win': case 'lose': this.hooks.onHud && this.hooks.onHud(this.board); break;
      default: break;
    }
  }

  _onBooster(ev) {
    const s = ev.kind;
    if (s === 'hammer') { sfx('hammer'); this.fx.addShake(5); audio.vibrate(40); }
    else if (s === 'lightning') { sfx('lightning'); this.fx.addShake(3); ev.cells.forEach(i => { const [x, y] = this._px(i); this.fx.bolt(x + (Math.random() - 0.5) * 30, 0, x, y); }); }
    else { sfx('reward'); this.sync(); const [x, y] = this._px(ev.cells[0]); this.fx.ring(x, y, '#fff', this.cell * 1.4, 0.4); this.fx.burst(x, y, '#ffe14d', 12, 200, 5); }
  }

  async _onBoss(ev) {
    if (ev.ab === 'stone') { sfx('boss'); this.fx.addShake(6); ev.cells.forEach(i => { const [x, y] = this._px(i); this.fx.burst(x, y, '#9a94ae', 12, 220, 5); }); this.sync(); this.fx.text(this.S / 2, this.S * 0.12, t('fx_boss_stone'), '#ffb3b3', 26); }
    else if (ev.ab === 'ice') { sfx('freeze'); ev.cells.forEach(i => { const [x, y] = this._px(i); this.fx.burst(x, y, '#bfe9ff', 12, 200, 5); }); this.fx.text(this.S / 2, this.S * 0.12, t('fx_boss_ice'), '#bfe9ff', 26); }
    else if (ev.ab === 'heal') { sfx('boss'); this.fx.text(this.S / 2, this.S * 0.12, t('fx_boss_heal'), '#9dffb0', 26); }
    else if (ev.ab === 'shield') { sfx('boss'); this.fx.text(this.S / 2, this.S * 0.12, t('fx_boss_shield'), '#ffe14d', 26); }
    this.hooks.onHud && this.hooks.onHud(this.board);
    await sleep(520);
  }

  async _onClear(ev) {
    const board = this.board;
    for (const c of ev.cleared) {
      const s = this.map.get(c.id);
      const [x, y] = this._px(c.i);
      if (s) { this.map.delete(c.id); this.dying.push({ s, age: 0, life: 0.2 }); }
      this.fx.burst(x, y, c.t >= 0 ? GEM_COLORS[c.t] : '#fff', 7, 210, 4.5);
      if (c.star) { this.fx.text(x, y, '★', '#ffd23a', 26, 0.8); sfx('star'); }
    }
    for (const i of ev.iceBreaks) { const [x, y] = this._px(i); this.fx.burst(x, y, '#cfeeff', 10, 200, 5); sfx('freeze'); }
    for (const i of ev.stoneHits) { const [x, y] = this._px(i); this.fx.burst(x, y, '#aaa3bd', 8, 180, 5); this.fx.addShake(2); }
    for (const i of ev.jellyBreaks) { const [x, y] = this._px(i); this.fx.burst(x, y, '#ff8fcf', 6, 140, 4); }
    let heavy = false;
    for (const f of ev.fx) {
      const [x, y] = this._px(f.i), cell = this.cell;
      heavy = true;
      if (f.k === 'rh') { this.fx.beam(this.ox, y - cell * 0.35, cell * W, cell * 0.7, 'rgba(255,255,255,.9)'); sfx('rocket'); }
      else if (f.k === 'rv') { this.fx.beam(x - cell * 0.35, this.oy, cell * 0.7, cell * H, 'rgba(255,255,255,.9)'); sfx('rocket'); }
      else if (f.k === 'bomb') { this.fx.ring(x, y, '#ffb347', cell * 2.2, 0.5); this.fx.burst(x, y, '#ffb347', 18, 330, 6); sfx('bomb'); this.fx.addShake(6); }
      else if (f.k === 'rainbow' || f.k === 'rainbow-color') { f.cells.forEach(j => { const [x2, y2] = this._px(j); this.fx.bolt(x, y, x2, y2, '#fff'); }); sfx('rainbow'); this.fx.ring(x, y, '#ff7ad0', cell * 3, 0.6); }
      else if (f.k === 'rainbow-all') { for (let k = 0; k < 14; k++) this.fx.bolt(x, y, Math.random() * this.S, Math.random() * this.S, '#fff'); sfx('rainbow'); this.fx.addShake(9); this.fx.ring(x, y, '#fff', this.S, 0.8); }
      else if (f.k === 'cross') { this.fx.beam(this.ox, y - cell * 0.4, cell * W, cell * 0.8, 'rgba(255,255,255,.9)'); this.fx.beam(x - cell * 0.4, this.oy, cell * 0.8, cell * H, 'rgba(255,255,255,.9)'); sfx('rocket'); this.fx.addShake(6); }
      else if (f.k === 'big-cross') { this.fx.beam(this.ox, y - cell * 1.5, cell * W, cell * 3, 'rgba(255,230,160,.8)'); this.fx.beam(x - cell * 1.5, this.oy, cell * 3, cell * H, 'rgba(255,230,160,.8)'); sfx('bomb'); this.fx.addShake(9); }
      else if (f.k === 'mega-bomb') { this.fx.ring(x, y, '#ff6a3a', cell * 4.5, 0.7); this.fx.burst(x, y, '#ffb347', 36, 420, 7); sfx('bomb'); this.fx.addShake(12); }
      else if (f.k === 'hammer' || f.k === 'lightning') { /* efek sudah dimainkan di _onBooster */ }
    }
    if (ev.creates.length) { this.sync(); for (const c of ev.creates) { const [x, y] = this._px(c.i); this.fx.ring(x, y, '#fff', this.cell * 1.3, 0.4); this.fx.burst(x, y, '#ffe14d', 10, 240, 5); } sfx('reward', { vol: 0.7 }); }
    if (!ev.fx.length) sfx('match' + Math.min(5, ev.cascade), { rate: 1 }); else sfx('pop');
    if (ev.cascade >= 2) {
      this.fx.text(this.S / 2, this.S * 0.45, t('fx_combo', { n: ev.cascade }), ev.cascade >= 4 ? '#ffd23a' : '#fff', 26 + Math.min(14, ev.cascade * 3));
      sfx('combo', { rate: 1 + Math.min(0.4, ev.cascade * 0.06) }); this.fx.addShake(2 + ev.cascade);
      this.hooks.onReact && this.hooks.onReact('combo', ev.cascade);
    } else if (heavy) this.hooks.onReact && this.hooks.onReact('special');
    if (ev.cleared.length >= 4 || heavy) audio.vibrate(15);
    const mid = ev.cleared[0] ? this._px(ev.cleared[0].i) : [this.S / 2, this.S / 2];
    this.fx.text(mid[0], mid[1] - 14, '+' + ev.gain, '#ffe9a8', 18, 0.8);
    this.hooks.onHud && this.hooks.onHud(board);
    await sleep(heavy ? 360 : 190);
  }

  /* ---------- loop & gambar ---------- */
  _loop(ts) {
    const dt = Math.min(0.05, (ts - this.last) / 1000); this.last = ts;
    this.time += dt;
    try {
      if (this.active && this.board) {
        if (!this.paused) {
          this.playTime += dt;
          this._update(dt);
        }
        this._draw();
      }
    } catch (e) { if (this.hooks.onError) this.hooks.onError(e); }
    requestAnimationFrame((t2) => this._loop(t2));
  }

  _update(dt) {
    for (const s of this.map.values()) {
      const dx = s.tx - s.x, dy = s.ty - s.y;
      if (dy > 0.001) {
        s.vy += 70 * dt; s.y += Math.min(s.vy, 26) * dt;
        if (s.y >= s.ty) { if (s.vy > 7) s.squash = 0.22; s.y = s.ty; s.vy = 0; }
      } else if (dy < -0.001) { s.y += dy * (1 - Math.exp(-24 * dt)); s.vy = 0; if (Math.abs(s.ty - s.y) < 0.008) s.y = s.ty; }
      if (Math.abs(dx) > 0.001) { s.x += dx * (1 - Math.exp(-24 * dt)); if (Math.abs(s.tx - s.x) < 0.008) s.x = s.tx; }
      if (s.pop < 1) s.pop = Math.min(1, s.pop + dt * 5);
      if (s.squash > 0) s.squash = Math.max(0, s.squash - dt * 1.6);
    }
    for (let i = this.dying.length - 1; i >= 0; i--) { this.dying[i].age += dt; if (this.dying[i].age >= this.dying[i].life) this.dying.splice(i, 1); }
    this.fx.update(dt);
    if (!this.busy && !this.ended && this.board.state === 'play' && !this.mode) {
      this.idle += dt;
      const st = store.data.settings, pet = store.data.pets.active;
      const delay = pet === 'rabbit' ? 4.5 : 7;
      if (st.autoHint && !this.hintMove && !this.tutMove && this.idle > delay) this.showHint(false);
    }
  }

  _draw() {
    const ctx = this.ctx, S = this.S, cell = this.cell, board = this.board;
    if (!this.bg) this._buildBg();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, S, S);
    const sh = this.fx.shake;
    ctx.save();
    if (sh > 0.1) ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    ctx.drawImage(this.bg, 0, 0, S, S);
    // jelly
    for (let i = 0; i < N; i++) { const c = board.cells[i]; if (c.jelly > 0) drawJelly(ctx, this.ox + colOf(i) * cell, this.oy + rowOf(i) * cell, cell, c.jelly, this.time); }
    // kursor / pilihan
    if (this.sel != null) { const [x, y] = this._px(this.sel); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.shadowColor = '#fff'; ctx.shadowBlur = 12; roundRect(ctx, x - cell * 0.48, y - cell * 0.48, cell * 0.96, cell * 0.96, cell * 0.2); ctx.stroke(); ctx.shadowBlur = 0; }
    // gem
    ctx.save();
    roundRect(ctx, this.ox, this.oy, cell * W, cell * H, cell * 0.1); ctx.clip();
    const list = [...this.map.values()].sort((a, b) => a.y - b.y);
    const hint = this.hintMove, tm = this.tutMove;
    for (const s of list) {
      const g = s.g; if (!g) continue;
      let cx = this.ox + (s.x + 0.5) * cell, cy = this.oy + (s.y + 0.5) * cell;
      const size = cell * 0.88;
      let sc = s.pop < 1 ? easeOutBack(s.pop) : 1;
      const i = Math.round(s.ty) * 8 + Math.round(s.tx);
      const pulse = (hint && (hint.a === i || hint.b === i)) || (tm && (tm.a === i || tm.b === i));
      if (pulse) sc *= 1 + 0.1 * Math.sin(this.time * 9);
      if (this.sel === i) sc *= 1.08 + 0.05 * Math.sin(this.time * 10);
      const sq = s.squash; const sx = sc * (1 + sq * 0.6), sy = sc * (1 - sq * 0.6);
      cy += size * 0.5 * (1 - sy) * 0.4;
      ctx.fillStyle = 'rgba(40,0,60,.22)'; ctx.beginPath(); ctx.ellipse(cx, cy + size * 0.36, size * 0.34 * sx, size * 0.1 * sx, 0, 0, 6.2832); ctx.fill();
      const px = Math.max(8, Math.round(size * this.dpr));
      const spr = this.sprites.get(gemKey(g), px);
      let rot = 0; if (g.s === 'rainbow') rot = Math.sin(this.time * 3) * 0.12;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sx, sy);
      ctx.drawImage(spr, -size / 2, -size / 2, size, size);
      ctx.restore();
      if (g.s && g.s !== 'rainbow') drawSpecial(ctx, g.s, cx, cy, size * sx, this.time);
      else if (g.s === 'rainbow') drawSpecial(ctx, 'rainbow', cx, cy, size * sx, this.time);
      if (g.star) drawStar(ctx, cx + size * 0.3, cy - size * 0.3, size * 0.18 * (1 + 0.1 * Math.sin(this.time * 6)));
    }
    for (const d of this.dying) {
      const s = d.s, k = d.age / d.life; const size = cell * 0.88 * (1 - k * 0.8);
      const cx = this.ox + (s.x + 0.5) * cell, cy = this.oy + (s.y + 0.5) * cell;
      ctx.globalAlpha = 1 - k; const px = Math.max(8, Math.round(cell * 0.88 * this.dpr));
      ctx.drawImage(this.sprites.get(gemKey(s.g), px), cx - size / 2, cy - size / 2, size, size); ctx.globalAlpha = 1;
    }
    // es dan batu di atas permata
    for (let i = 0; i < N; i++) {
      const c = board.cells[i]; const x = this.ox + colOf(i) * cell, y = this.oy + rowOf(i) * cell;
      if (c.ice > 0) drawIce(ctx, x, y, cell, c.ice);
      if (c.stone > 0) drawStone(ctx, x, y, cell, c.stone);
    }
    ctx.restore();
    // kursor keyboard
    if (this.cursor != null) { const [x, y] = this._px(this.cursor); ctx.setLineDash([6, 4]); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 3; roundRect(ctx, x - cell * 0.5, y - cell * 0.5, cell, cell, cell * 0.2); ctx.stroke(); ctx.setLineDash([]); }
    // mode booster berbidik
    if (this.mode) { ctx.fillStyle = 'rgba(255,255,255,' + (0.08 + 0.06 * Math.sin(this.time * 6)) + ')'; roundRect(ctx, this.ox, this.oy, cell * W, cell * H, cell * 0.1); ctx.fill(); }
    // tangan tutorial
    const tp = this.tutMove || (this.hintMove && null);
    if (tp) {
      const [x1, y1] = this._px(tp.a), [x2, y2] = this._px(tp.b); const k = (Math.sin(this.time * 3) + 1) / 2;
      ctx.font = `${Math.round(cell * 0.8)}px system-ui,"Apple Color Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('\u{1F446}', x1 + (x2 - x1) * k + cell * 0.1, y1 + (y2 - y1) * k + cell * 0.45);
    }
    this.fx.draw(ctx);
    ctx.restore();
  }

  setPaused(v) { this.paused = v; }
  stop() { this.active = false; this.runId++; }
}

function easeOutBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
