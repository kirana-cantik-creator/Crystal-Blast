/* ui.js — layar utama (splash, beranda), layar permainan (HUD, booster), alur level, menang/kalah. */
import { store, save } from './storage.js';
import { D } from './data.js';
import { t, lang } from './i18n.js';
import { audio, sfx } from './audio.js';
import { LM } from './level-manager.js';
import * as E from './economy.js';
import * as M from './missions.js';
import * as C from './characters.js';
import { GameView } from './game-engine.js';
import { GEM_NAMES } from './gem.js';
import { POWER, needsTarget } from './powerups.js';
import { h, $, img, btn, fmt, go, back, modal, closeAllModals, closeTopModal, hasModal, confirmDialog, toast, resBar, rewardChips, mkScreen, register, hooks, refreshRes, refreshDots, currentScreen } from './ui-core.js';
import { initScreens, openChestAnim } from './ui-screens.js';

let engine = null, curLevel = null, curDaily = false, contCount = 0, modeKind = null, pauseModal = null, hintCool = 0;
const els = {};

/* ================= SPLASH & BERANDA ================= */
function buildSplash() {
  const el = h('section', { class: 'screen', id: 's-splash' },
    h('div', { class: 'splash-in' }, img('assets/images/logo.svg', 'splash-logo'),
      h('div', { class: 'loadbar' }, h('i', { id: 'load-i' })), h('div', { class: 'tapstart', id: 'tap-start' }, '')));
  document.getElementById('app').append(el);
  register('splash', { el });
}
export function setLoad(p) { const i = $('#load-i'); if (i) i.style.width = Math.round(p * 100) + '%'; }
export function splashReady(onTap) {
  const ts = $('#tap-start'); ts.textContent = t('tap_start'); ts.classList.add('on');
  const fn = () => { document.getElementById('s-splash').removeEventListener('pointerdown', fn); window.removeEventListener('keydown', fn); onTap(); };
  document.getElementById('s-splash').addEventListener('pointerdown', fn); window.addEventListener('keydown', fn);
}

function tile(icon, key, go2, dot) { return h('button', { type: 'button', class: 'tile', onclick: () => { sfx('click'); go(go2); } }, h('span', { class: 'ti' }, icon), h('span', { class: 'tl' }, t(key)), dot ? h('i', { class: 'dot', dataset: { dot } }) : null); }

function renderHome() {
  const p = store.data, cur = LM.current();
  const dc = p.daily3.date === E.todayStr() && p.daily3.done;
  const mascot = img(C.charArt(p.chars.active, 'idle'), 'mascot bob');
  mascot.addEventListener('click', () => { mascot.src = C.charArt(p.chars.active, 'gift'); sfx('reward', { vol: 0.5 }); setTimeout(() => { mascot.src = C.charArt(p.chars.active, 'idle'); }, 1200); });
  return [
    h('div', { class: 'home-top' }, resBar()),
    img('assets/images/logo.svg', 'home-logo'),
    h('div', { class: 'mascot-stage' }, mascot, p.pets.active ? img(C.petArt(p.pets.active), 'pet-home bob2') : null),
    btn([h('span', { class: 'pl' }, '▶ ' + t('menu_play')), h('small', {}, t('level_n', { n: cur }))], () => hooks.openLevel(cur), 'primary huge'),
    h('div', { class: 'tiles' },
      tile('🗺️', 'menu_map', 'map'), tile('🎁', 'menu_daily', 'daily', 'daily'), tile('📜', 'menu_missions', 'missions', 'missions'),
      tile('👑', 'menu_collection', 'collection'), tile('🛍️', 'menu_shop', 'shop'), tile('🏆', 'menu_leaderboard', 'leaderboard'),
      tile('📊', 'menu_stats', 'stats'), tile('⚙️', 'menu_settings', 'settings'), tile('📖', 'menu_guide', 'guide')),
    btn([h('span', {}, '⚡ ' + t('daily_challenge')), h('small', {}, dc ? t('dc_done') : t('dc_new'))], () => hooks.startDaily(), 'gold wide dcbtn'),
    h('p', { class: 'foot' }, t('slogan'))
  ];
}

/* ================= PERMAINAN: DOM ================= */
function goalIcon(g, w) {
  w = w || (curLevel && curLevel.w) || 1;
  switch (g.t) {
    case 'gem': return img(`assets/gems/${GEM_NAMES[g.c]}.svg`, 'gico');
    case 'key': return img('assets/gems/key.svg', 'gico');
    case 'animal': return img('assets/pets/rabbit.svg', 'gico');
    case 'star': return img('assets/icons/star.svg', 'gico');
    case 'jelly': return h('div', { class: 'gico jelly' });
    case 'ice': return h('div', { class: 'gico ice' });
    case 'stone': return h('div', { class: 'gico stone' });
    case 'score': return h('div', { class: 'gico txt' }, '🏆');
    case 'boss': return img(`assets/bosses/boss${w}.svg`, 'gico bossico');
    default: return h('div', { class: 'gico' });
  }
}

function buildGame() {
  const el = h('section', { class: 'screen', id: 's-game' });
  els.level = h('b', {}); els.world = h('small', {}); els.score = h('b', { id: 'g-score' }, '0'); els.moves = h('b', {}, '0');
  els.goals = h('div', { class: 'g-goals' }); els.bar = h('div', { class: 'sbar' }, h('i'), h('u', { class: 'm2' }), h('u', { class: 'm3' }));
  els.mascot = img(C.charArt('pink', 'idle'), 'gm-img'); els.bubble = h('div', { class: 'bubble' });
  els.tut = h('div', { class: 'tut' }); els.mode = h('div', { class: 'modebar' });
  els.wrap = h('div', { class: 'board-wrap' }); els.canvas = h('canvas', { id: 'board' });
  els.wrap.append(els.canvas, els.tut, els.mode);
  els.boost = h('div', { class: 'g-bottom' });
  el.append(
    h('div', { class: 'g-top' }, btn('❚❚', () => openPause(), 'round'), h('div', { class: 'g-title' }, els.level, els.world), h('div', { class: 'g-score' }, h('small', {}, t('score')), els.score)),
    h('div', { class: 'g-hud' }, h('div', { class: 'g-mascot' }, els.mascot, els.bubble), h('div', { class: 'g-moves' }, h('small', { class: 'lbl-moves' }, t('moves')), els.moves), els.goals),
    els.bar, els.wrap, els.boost);
  document.getElementById('app').append(el);
  register('game', { el, hide() { if (engine) engine.active = false; audio.playMusic('music-menu'); }, show() { if (engine) engine.active = true; } });
  buildBoosters();
}

function buildBoosters() {
  els.boost.replaceChildren();
  els.bbtn = {};
  for (const k of E.BOOSTERS) {
    const b = h('button', { type: 'button', class: 'bbtn', onclick: () => boosterClick(k), 'aria-label': t('pw_' + k) }, img(POWER[k].icon, 'bi'), h('span', { class: 'cnt' }, '0'));
    els.bbtn[k] = b; els.boost.append(b);
  }
  els.hint = h('button', { type: 'button', class: 'bbtn hint', onclick: () => { if (hintCool > Date.now()) return; hintCool = Date.now() + 1500; sfx('click'); engine && engine.showHint(true); } }, h('span', { class: 'bi txt' }, '💡'), h('span', { class: 'cnt free' }, t('hint')));
  els.boost.append(els.hint);
}
function updateBoosters() {
  const p = store.data;
  for (const k of E.BOOSTERS) { const b = els.bbtn[k]; const n = p.boosters[k] || 0; b.querySelector('.cnt').textContent = n > 0 ? String(n) : '+'; b.classList.toggle('empty', n <= 0); b.classList.toggle('sel', modeKind === k); }
}

function updateHud(board) {
  if (!board) return;
  els.score.textContent = fmt(board.score);
  els.moves.textContent = String(board.moves); els.moves.parentNode.classList.toggle('low', board.moves <= 5);
  const lv = curLevel;
  const pr = Math.min(1, board.score / (lv.s3 || 1));
  els.bar.firstChild.style.width = (pr * 100) + '%';
  els.bar.querySelector('.m2').style.left = Math.min(98, (lv.s2 / lv.s3) * 100) + '%';
  els.bar.classList.toggle('s2', board.score >= lv.s2); els.bar.classList.toggle('s3', board.score >= lv.s3);
  els.goals.replaceChildren();
  for (const g of board.goals) {
    if (g.t === 'boss') {
      const left = Math.max(0, g.n - g.have), pct = left / g.n * 100;
      const sh = board.boss && board.boss.shield != null ? img(`assets/gems/${GEM_NAMES[board.boss.shield]}.svg`, 'shield') : null;
      els.goals.append(h('div', { class: 'goal boss' }, goalIcon(g), h('div', { class: 'hpbar' }, h('i', { style: `width:${pct}%` }), h('span', {}, fmt(left))), sh));
      continue;
    }
    const have = board.goalProgress(g), left = Math.max(0, g.n - have), done = left === 0;
    els.goals.append(h('div', { class: 'goal' + (done ? ' done' : '') }, goalIcon(g), done ? h('b', { class: 'ck' }, '✓') : h('b', {}, g.t === 'score' ? fmt(left) : String(left))));
  }
  updateBoosters();
}

let reactT = null;
function react(kind) {
  const p = store.data, id = p.chars.active;
  const exprs = { combo: 'win', special: 'gift', win: 'win', lose: 'lose', gift: 'gift' };
  els.mascot.src = C.charArt(id, exprs[kind] || 'idle');
  const keys = { combo: ['r_c1', 'r_c2', 'r_c3'], special: ['r_s1', 'r_s2'], win: ['r_w1', 'r_w2'], lose: ['r_l1', 'r_l2'] }[kind];
  if (keys) { els.bubble.textContent = t(keys[(Math.random() * keys.length) | 0]); els.bubble.classList.add('on'); }
  clearTimeout(reactT); reactT = setTimeout(() => { els.mascot.src = C.charArt(id, 'idle'); els.bubble.classList.remove('on'); }, kind === 'win' || kind === 'lose' ? 4000 : 1300);
}

async function boosterClick(kind) {
  if (!engine || !engine.canInput()) return;
  audio.unlock();
  const p = store.data;
  if (modeKind === kind) { engine.cancelMode(); modeKind = null; syncMode(); return; }
  if ((p.boosters[kind] || 0) <= 0) {
    const price = D.rewards.boosters[kind].price;
    engine.setPaused(true);
    const ok = await confirmDialog(t('buy_booster_q', { name: t('pw_' + kind), price: fmt(price) }), { yes: t('buy') });
    engine.setPaused(false);
    if (ok) { if (E.buyBooster(kind)) { sfx('coin'); refreshRes(); updateBoosters(); } else toast(t('no_coins')); }
    return;
  }
  if (needsTarget(kind)) { engine.startMode(kind); modeKind = kind; syncMode(); } else { modeKind = null; engine.startMode(kind); }
  if (curLevel && curLevel.tut === 'booster') { p.tut.booster = true; els.tut.classList.remove('on'); }
}
function syncMode() {
  if (modeKind && engine.mode !== modeKind) modeKind = null;
  els.mode.classList.toggle('on', !!modeKind);
  els.mode.replaceChildren(...(modeKind ? [h('span', {}, t('mode_pick_' + modeKind)), btn(t('cancel'), () => { engine.cancelMode(); modeKind = null; syncMode(); }, 'small ghost')] : []));
  updateBoosters();
}

function openPause() {
  if (!engine || engine.ended || pauseModal || !engine.board) return;
  engine.setPaused(true);
  const st = store.data.settings;
  const sl = (key, label) => h('label', { class: 'row' }, h('span', {}, label), h('input', { type: 'range', min: '0', max: '1', step: '0.05', class: 'rng', value: String(st[key]), oninput: (e) => { st[key] = +e.target.value; audio.apply(); save(); } }));
  pauseModal = modal({ title: t('paused'), cls: 'pause', content: [sl('music', t('set_music')), sl('sfx', t('set_sfx')), h('label', { class: 'row' }, h('span', {}, t('set_mute')), h('input', { type: 'checkbox', class: 'sw', checked: st.mute ? true : null, onchange: (e) => { st.mute = e.target.checked; audio.apply(); save(); } }))],
    onClose: () => { pauseModal = null; if (engine) engine.setPaused(false); },
    buttons: [{ label: '▶ ' + t('resume'), cls: 'primary' }, { label: '↻ ' + t('restart'), cls: 'ghost', onClick: () => restart() }, { label: '⌂ ' + t('quit'), cls: 'danger', onClick: () => quitLevel() }] });
}
export function pauseIfPlaying() { if (currentScreen() === 'game' && !hasModal()) openPause(); }

async function quitLevel() {
  if (engine) { engine.stop(); }
  go('map', { replace: false });
}
function restart() { if (curLevel) startLevel(curLevel, curDaily); }

/* ================= ALUR LEVEL ================= */
function worldOfLevel(lv) { return D.worlds[Math.min(9, lv.w - 1)]; }

function goalText(g) {
  const k = 'goal_' + g.t;
  return g.t === 'gem' ? t(k, { n: g.n, c: t('gem_' + GEM_NAMES[g.c]) }) : t(k, { n: fmt(g.n) });
}

export function openLevel(id) {
  const lv = typeof id === 'object' ? id : LM.get(id);
  if (!lv) return;
  const daily = !!lv.daily; const p = store.data;
  const wd = daily ? D.worlds[lv.w - 1] : worldOfLevel(lv), prog = daily ? null : p.progress.levels[lv.id];
  const goals = h('div', { class: 'ig-goals' }, lv.goals.map(g => h('div', { class: 'ig-goal' }, goalIcon(g, lv.w), h('span', {}, goalText(g)))));
  const body = [
    h('div', { class: 'center wname' }, wd.name[lang()]),
    lv.boss ? h('div', { class: 'bossbox' }, img(`assets/bosses/boss${lv.w}.svg`, 'bimg'), h('div', {}, h('b', {}, lv.boss.name[lang()]), h('small', {}, wd.boss.desc[lang()]))) : null,
    h('div', { class: 'sec-title' }, t('goals')), goals,
    h('div', { class: 'ig-row' }, h('span', {}, '👣 ' + t('moves') + ': '), h('b', {}, String(lv.moves + C.perks().extraMoves)), h('span', { class: 'sp' }), h('span', {}, '⚔ ' + t('difficulty') + ': '), h('b', {}, '★'.repeat(Math.max(1, Math.round(lv.d / 2))))),
    h('div', { class: 'ig-row' }, h('small', {}, t('star_thr', { a: fmt(lv.s2), b: fmt(lv.s3) }))),
    prog ? h('div', { class: 'ig-row' }, h('small', {}, t('best', { n: fmt(prog.best) })), h('span', { class: 'sp' }), h('span', {}, [1, 2, 3].map(k => img(k <= prog.stars ? 'assets/icons/star.svg' : 'assets/icons/star-empty.svg', 'ns')))) : null,
    h('div', { class: 'ig-row' }, h('small', {}, p.settings.relax ? t('energy_free') : t('energy_cost')))
  ];
  modal({ title: daily ? t('daily_challenge') : t('level_n', { n: lv.id }), content: body, buttons: [{ label: t('close'), cls: 'ghost' }, { label: '▶ ' + t('start'), cls: 'primary', close: false, onClick: () => startLevel(lv, daily) }] });
}

function energyModal() {
  const e = E.energy();
  modal({ title: t('no_energy'), content: [h('p', { class: 'center' }, t('no_energy_d', { m: Math.ceil(e.next / 60000) })), h('p', { class: 'center hint' }, t('no_energy_hint'))], buttons: [
    { label: t('close'), cls: 'ghost' },
    { label: t('relax_on'), cls: 'gold', onClick: () => { store.data.settings.relax = true; save(); refreshRes(); toast(t('relax_enabled')); } },
    { label: t('refill_n', { n: D.rewards.energy.refillCoins }), cls: 'primary', onClick: () => { if (E.refillEnergy()) { sfx('coin'); refreshRes(); toast(t('energy_filled')); } else toast(t('no_coins')); } }] });
}

export function startLevel(level, daily = false) {
  if (!E.spendEnergy()) { energyModal(); return; }
  closeAllModals();
  const p = store.data, perk = C.perks();
  curLevel = level; curDaily = daily; contCount = 0; modeKind = null;
  p.progress.last = daily ? p.progress.last : level.id;
  let tut = null;
  if (level.tut === 'basic' && !p.tut.basic) tut = 'basic'; else if (level.tut === 'special' && !p.tut.special) tut = 'special';
  if (level.tut === 'booster' && !p.tut.booster) { if (!p.boosters.hammer) p.boosters.hammer = 1; }
  const wd = daily ? D.worlds[level.w - 1] : worldOfLevel(level);
  els.level.textContent = daily ? t('daily_challenge') : t('level_n', { n: level.id });
  els.world.textContent = wd.name[lang()];
  els.mascot.src = C.charArt(p.chars.active, 'idle'); els.bubble.classList.remove('on');
  $('#s-game').style.backgroundImage = `url(assets/backgrounds/world${level.w}.svg)`;
  els.tut.classList.remove('on'); syncMode();
  go('game', { noStack: true });
  audio.playMusic('music-game');
  const seed = level.id === 1 ? 20241221 : undefined;
  requestAnimationFrame(() => setTimeout(() => {
    engine.active = true;
    engine.start(level, { tut, board: { seed, extraMoves: perk.extraMoves, perk: { scoreMul: perk.scoreMul, startSpecial: perk.startSpecial, bossMul: perk.bossMul, starBoost: perk.starBoost } } });
    if (level.tut === 'booster' && !p.tut.booster) { els.tut.textContent = t('tut_booster'); els.tut.classList.add('on'); }
    updateHud(engine.board);
  }, 60));
  save();
}

/* ---- hasil level ---- */
function recordStats(board, playTime, won) {
  const p = store.data, s = p.stats, b = board.stats;
  s.plays++; if (won) s.wins++; else s.losses++;
  s.playSec += Math.round(playTime); s.gems += b.gemsCleared; s.matches += b.matches;
  const sp = b.made.rh + b.made.rv + b.made.bomb + b.made.rainbow; s.specials += sp; s.combo = Math.max(s.combo, b.maxCombo);
  s.bestScore = Math.max(s.bestScore, board.score);
  M.report('plays', 1); M.report('gems', b.gemsCleared); M.report('matches', b.matches); M.report('specials', sp); M.report('combo', b.maxCombo);
}

function addScore(level, score) {
  const p = store.data, date = E.todayStr();
  const label = level.daily ? t('daily_short') : String(level.id);
  const arr = level.daily ? p.dailyScores : p.scores;
  arr.push({ name: p.name, score, level: label, date });
  arr.sort((a, b) => b.score - a.score); arr.length = Math.min(arr.length, 30);
}

function onEnd(res) {
  const { state, board, level, playTime } = res;
  const p = store.data, perk = C.perks();
  modeKind = null; syncMode();
  recordStats(board, playTime, state === 'won');
  if (state === 'won') {
    const bonus = board.bonusCoins;
    if (level.daily) {
      const first = !(p.daily3.date === E.todayStr() && p.daily3.done);
      p.daily3 = { date: E.todayStr(), done: true, best: Math.max(p.daily3.date === E.todayStr() ? p.daily3.best : 0, board.score) };
      if (first) p.stats.dailyDone++;
      addScore(level, board.score);
      const rw = first ? E.giveReward({ coins: Math.round((level.coins + bonus) * perk.coinMul), gems: level.gems, chest: 'wood' }) : E.giveReward({ coins: Math.round((40 + bonus) * perk.coinMul) });
      react('win'); sfx('reward'); showWin(res, 0, rw, false, []);
      save(); return;
    }
    const prev = p.progress.levels[level.id] || { stars: 0, best: 0 };
    const stars = LM.starsFor(level, board.score);
    const first = prev.stars === 0;
    const rw = E.levelReward(level, stars, first, bonus, perk);
    const got = E.giveReward({ coins: rw.coins, gems: rw.gems, chest: rw.chest, boosters: rw.booster ? { [rw.booster]: 1 } : null });
    if (rw.booster) got.booster = rw.booster; delete got.boosters;
    const newStars = Math.max(0, stars - prev.stars);
    p.progress.levels[level.id] = { stars: Math.max(stars, prev.stars), best: Math.max(prev.best, board.score) };
    p.stats.starsEarned += newStars; M.report('starsEarned', newStars); M.report('wins', 1);
    if (level.boss) { p.stats.bosses++; M.report('bosses', 1); }
    p.progress.unlocked = Math.min(500, Math.max(p.progress.unlocked, level.id + 1));
    p.progress.last = Math.min(500, level.id + 1);
    const unlocked = C.unlockByReward(level.id);
    if (level.tut === 'basic') p.tut.basic = true; if (level.tut === 'special') p.tut.special = true; if (level.tut === 'booster') p.tut.booster = true;
    addScore(level, board.score);
    react('win'); showWin(res, stars, got, first, unlocked);
  } else {
    react('lose'); showLose(res);
  }
  save(); refreshRes(); refreshDots();
}

function showWin(res, stars, got, first, unlocked) {
  const { board, level } = res;
  const isDaily = !!level.daily;
  const starRow = isDaily ? null : h('div', { class: 'wstars' }, [1, 2, 3].map(k => img(k <= stars ? 'assets/icons/star.svg' : 'assets/icons/star-empty.svg', 'ws' + (k <= stars ? ' pop' : ''))));
  const body = [
    h('div', { class: 'center' }, img(C.charArt(store.data.chars.active, 'win'), 'win-char')), starRow,
    h('div', { class: 'win-score' }, h('small', {}, t('score')), h('b', {}, fmt(board.score))),
    rewardChips(got),
    board.bonusCoins ? h('small', { class: 'center hint' }, t('combo_bonus', { n: board.bonusCoins })) : null,
    ...unlocked.map(([k, id]) => h('div', { class: 'unlock' }, '🎉 ' + t('unlocked_item', { name: t((k === 'char' ? 'char_' : 'pet_') + id) })))
  ];
  const nextId = level.id + 1;
  const btns = isDaily ? [{ label: t('home'), cls: 'ghost', onClick: () => go('home', { noStack: true }) }, { label: '↻ ' + t('retry'), cls: 'primary', onClick: () => startLevel(level, true) }]
    : [{ label: '🗺 ' + t('menu_map'), cls: 'ghost', onClick: () => go('map', { noStack: true }) }, { label: '↻', cls: 'ghost', onClick: () => startLevel(level, false) },
      ...(nextId <= 500 ? [{ label: t('next') + ' ▶', cls: 'primary', onClick: () => openLevel(nextId) }] : [])];
  modal({ title: t(isDaily ? 'dc_complete' : 'level_done'), content: body, closable: false, cls: 'win', buttons: btns });
  if (stars === 3) setTimeout(() => sfx('star'), 500);
}

function showLose(res) {
  const { board, level } = res, C2 = D.rewards.continue;
  const cost = C2.cost + contCount * C2.costStep;
  const body = [h('div', { class: 'center' }, img(C.charArt(store.data.chars.active, 'lose'), 'win-char')),
    h('p', { class: 'center' }, t('lose_d')), h('div', { class: 'win-score' }, h('small', {}, t('score')), h('b', {}, fmt(board.score)))];
  const btns = [{ label: '⌂ ' + t('menu_map'), cls: 'ghost', onClick: () => go(level.daily ? 'home' : 'map', { noStack: true }) }, { label: '↻ ' + t('retry'), cls: 'ghost', onClick: () => startLevel(level, !!level.daily) }];
  if (contCount < C2.max) btns.push({ label: t('continue_n', { m: C2.moves, c: cost }), cls: 'primary', close: false, onClick: function () { } });
  const m = modal({ title: t('level_fail'), content: body, closable: false, cls: 'lose', buttons: btns });
  if (contCount < C2.max) {
    const foot = m.el.querySelector('.modal-foot'); const cbtn = foot.lastChild;
    cbtn.onclick = null;
    cbtn.addEventListener('click', () => { if (store.data.coins < cost) { toast(t('no_coins')); return; } E.spendCoins(cost); contCount++; m.close(); sfx('coin'); refreshRes(); react('gift'); engine.continueWith(C2.moves); updateHud(engine.board); });
  }
}

/* ================= INISIALISASI ================= */
export async function initUI(progress) {
  buildSplash();
  mkScreen('home', renderHome, { show() { audio.playMusic('music-menu'); } });
  initScreens();
  buildGame();
  hooks.openLevel = openLevel;
  hooks.startDaily = () => { const lv = LM.daily(); openLevel(lv); };
  engine = new GameView(els.canvas, els.wrap, {
    onHud: updateHud, onReact: react, onEnd,
    onTutorial: (txt) => { if (txt) { els.tut.textContent = txt; els.tut.classList.add('on'); } else els.tut.classList.remove('on'); },
    consumeBooster: (k) => { const ok = E.useBooster(k); modeKind = null; syncMode(); refreshRes(); return ok; },
    onPauseKey: () => { if (hasModal()) closeTopModal(); else openPause(); },
    onError: (e) => { console.error(e); }
  });
  await engine.init();
  setInterval(() => { refreshRes(); if (engine && currentScreen() === 'game') syncMode(); }, 500);
  window.__engine = engine;
  return engine;
}
export const getEngine = () => engine;
export { openChestAnim };
