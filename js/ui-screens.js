/* ui-screens.js — layar: peta, hadiah harian, misi, koleksi, toko, peringkat, statistik, pengaturan, panduan. */
import { store, save, exportJSON, importJSON, validateBackup, resetAll, defaultProfile } from './storage.js';
import { D } from './data.js';
import { t, setLang, lang } from './i18n.js';
import { audio, sfx } from './audio.js';
import { LM } from './level-manager.js';
import * as E from './economy.js';
import * as M from './missions.js';
import * as C from './characters.js';
import { GEM_NAMES } from './gem.js';
import { h, img, btn, fmt, go, back, modal, confirmDialog, toast, header, tabs, rewardChips, sectionTitle, mkScreen, hooks, refreshRes, refreshDots, currentScreen } from './ui-core.js';

const rerender = () => { const s = currentScreen(); if (s) go(s, { replace: true }); };

/* ================= PETA ================= */
function renderMap() {
  const cur = LM.current();
  const scroll = h('div', { class: 'map-scroll', id: 'map-scroll' });
  let curNode = null;
  for (let w = 10; w >= 1; w--) {
    const wd = D.worlds[w - 1], first = (w - 1) * 50 + 1;
    const locked = first > store.data.progress.unlocked;
    let ws = 0; for (let n = 1; n <= 50; n++) ws += LM.stars(first + n - 1);
    const sec = h('section', { class: 'world' + (locked ? ' wlocked' : ''), style: `--accent:${wd.accent};background-color:${wd.sky[2]};background-image:url(assets/backgrounds/world${w}.svg)` });
    sec.append(h('div', { class: 'world-head' },
      img(`assets/bosses/boss${w}.svg`, 'wboss'),
      h('div', { class: 'wtxt' }, h('b', {}, `${w}. ${wd.name[lang()]}`), h('small', {}, `★ ${ws}/150 · ${t('boss')}: ${wd.boss.name[lang()]}`)),
      locked ? h('span', { class: 'lockbig' }, '🔒') : null));
    const path = h('div', { class: 'path' });
    for (let n = 50; n >= 1; n--) {
      const id = first + n - 1, lv = D.levels[id - 1], st = LM.status(id), stars = LM.stars(id);
      const x = 50 + 30 * Math.sin(n * 0.85);
      const node = h('button', { type: 'button', class: `node ${st}${lv.boss ? ' boss' : ''}${id === cur ? ' cur' : ''}`, style: `--x:${x.toFixed(1)}`,
        onclick: () => { sfx('click'); if (st === 'locked') toast(t('level_locked')); else hooks.openLevel(id); } },
        h('span', { class: 'num' }, st === 'locked' ? '🔒' : lv.boss ? img(`assets/bosses/boss${w}.svg`, 'nboss') : String(id)),
        st === 'locked' ? null : h('span', { class: 'nstars' }, [1, 2, 3].map(k => img(k <= stars ? 'assets/icons/star.svg' : 'assets/icons/star-empty.svg', 'ns'))));
      if (id === cur) curNode = node;
      path.append(h('div', { class: 'nrow' }, node));
    }
    sec.append(path); scroll.append(sec);
  }
  setTimeout(() => { if (curNode) { const a = curNode.getBoundingClientRect(), b = scroll.getBoundingClientRect(); scroll.scrollTop += (a.top - b.top) - (b.height - a.height) / 2; } }, 30);
  return [header('menu_map'), scroll];
}

/* ================= HADIAH HARIAN ================= */
let dailyTab = 'login', wheelRot = 0, spinning = false;
const segLabel = (s) => {
  if (s.coins) return [img('assets/icons/coin.svg', 'ico sm'), String(s.coins)];
  if (s.gems) return [img('assets/icons/premium.svg', 'ico sm'), String(s.gems)];
  if (s.chest) return [img('assets/icons/chest-wood.svg', 'ico sm'), '1'];
  const k = Object.keys(s.boosters)[0]; return [img(`assets/icons/b-${k}.svg`, 'ico sm'), String(s.boosters[k])];
};
function renderDaily() {
  const body = h('div', { class: 'pad scroll' });
  const tb = tabs([['login', t('daily_login')], ['wheel', t('daily_wheel')]], dailyTab, (id) => { dailyTab = id; rerender(); });
  if (dailyTab === 'login') {
    const st = E.dailyState();
    body.append(h('p', { class: 'hint center' }, t('daily_streak', { n: st.claimed ? st.streak : st.streak })));
    const grid = h('div', { class: 'days' });
    D.rewards.daily.forEach((r, i) => {
      const done = st.claimed ? i <= st.day : i < st.day;
      const today = !st.claimed && i === st.day;
      grid.append(h('div', { class: 'day' + (done ? ' done' : '') + (today ? ' today' : '') + (i === 6 ? ' big' : '') },
        h('div', { class: 'dn' }, t('day', { n: i + 1 })), rewardChips({ coins: r.coins, gems: r.gems, boosters: r.boosters, chest: r.chest }), done ? h('div', { class: 'tick' }, '✓') : null));
    });
    body.append(grid, st.claimed ? h('p', { class: 'center hint' }, t('daily_claimed')) : btn(t('claim'), () => {
      const r = E.claimDaily(); if (!r) return; sfx('reward'); refreshRes(); refreshDots();
      modal({ title: t('daily_reward'), content: [h('div', { class: 'center' }, img(C.charArt(store.data.chars.active, 'gift'), 'big-char')), rewardChips(r.got)], buttons: [{ label: t('ok'), cls: 'primary', onClick: rerender }] });
    }, 'primary wide'));
  } else {
    const ws = E.wheelState();
    const segs = D.rewards.wheel.segments;
    const colors = ['#ff8fcf', '#ffd45e', '#8fc8ff', '#c8a2ff', '#7fe3b4', '#ffb08a', '#ff7aa8', '#ffe27a'];
    const wheel = h('div', { class: 'wheel', style: `background:conic-gradient(${segs.map((s, i) => `${colors[i]} ${i * 45}deg ${(i + 1) * 45}deg`).join(',')});transform:rotate(${wheelRot}deg)` });
    segs.forEach((s, i) => wheel.append(h('div', { class: 'wseg', style: `transform:rotate(${i * 45 + 22.5}deg)` }, h('div', { class: 'wl' }, segLabel(s)))));
    const spinBtn = btn(ws.left <= 0 ? t('wheel_none') : ws.free ? t('wheel_free') : t('wheel_cost', { n: ws.cost }), () => {
      if (spinning) return;
      const r = E.spinWheel(); if (!r) { toast(t('wheel_none')); return; } if (r.error) { toast(t('no_coins')); return; }
      spinning = true; sfx('wheel');
      const center = r.index * 45 + 22.5;
      wheelRot = wheelRot - (wheelRot % 360) + 360 * 6 + (360 - center);
      wheel.style.transform = `rotate(${wheelRot}deg)`;
      const tick = setInterval(() => sfx('wheel', { vol: 0.4 }), 260);
      setTimeout(() => { clearInterval(tick); spinning = false; sfx('reward'); refreshRes(); refreshDots(); modal({ title: t('wheel_win'), content: rewardChips(r.got), buttons: [{ label: t('ok'), cls: 'primary', onClick: () => { rerender(); } }] }); }, 4200);
    }, 'primary wide');
    if (ws.left <= 0) spinBtn.disabled = true;
    body.append(h('div', { class: 'wheel-wrap' }, h('div', { class: 'wptr' }, '▼'), wheel, h('div', { class: 'whub' })), h('p', { class: 'center hint' }, t('wheel_left', { n: ws.left, m: ws.max })), spinBtn);
  }
  return [header('menu_daily'), tb, body];
}

/* ================= MISI ================= */
let missionTab = 'daily';
function renderMissions() {
  M.refresh();
  const p = store.data; const body = h('div', { class: 'pad scroll' });
  const row = (title, prog, target, reward, claimed, onClaim) => h('div', { class: 'mrow' + (claimed ? ' claimed' : '') },
    h('div', { class: 'mt' }, h('b', {}, title), h('div', { class: 'bar' }, h('i', { style: `width:${Math.min(100, prog / target * 100)}%` }), h('span', {}, `${fmt(Math.min(prog, target))}/${fmt(target)}`))),
    h('div', { class: 'mr' }, rewardChips(reward), claimed ? h('span', { class: 'okmark' }, '✓') : btn(t('claim'), onClaim, 'small primary' + (prog >= target ? '' : ' off'))));
  const claimFx = (r) => { E.giveReward(r); sfx('coin'); refreshRes(); refreshDots(); rerender(); };
  if (missionTab === 'daily' || missionTab === 'weekly') {
    const list = missionTab === 'daily' ? p.missions.daily : p.missions.weekly;
    body.append(h('p', { class: 'hint center' }, missionTab === 'daily' ? t('m_reset_daily') : t('m_reset_weekly')));
    list.forEach(m => {
      const d = M.defOf(m.id);
      body.append(row(t('m_' + m.id, { n: d.target }), m.prog, d.target, { coins: d.coins, gems: d.gems }, m.claimed, () => { const r = M.claim(missionTab, m.id); if (r) claimFx(r); else toast(t('not_yet')); }));
    });
  } else {
    D.missions.achievements.forEach(a => {
      const pr = M.achProgress(a);
      body.append(row(t('a_' + a.id.slice(2), { n: fmt(a.target) }), pr, a.target, { coins: a.coins, gems: a.gems }, !!p.ach[a.id], () => { const r = M.achClaim(a.id); if (r) claimFx(r); else toast(t('not_yet')); }));
    });
  }
  return [header('menu_missions'), tabs([['daily', t('m_daily')], ['weekly', t('m_weekly')], ['ach', t('m_ach')]], missionTab, (id) => { missionTab = id; rerender(); }), body];
}

/* ================= KOLEKSI ================= */
let collTab = 'char';
function renderCollection() {
  const p = store.data, grid = h('div', { class: 'cgrid' });
  const doBuy = (kind, id) => {
    const r = C.buy(kind, id);
    if (r === 'ok') { sfx('reward'); refreshRes(); toast(t('bought')); C.equip(kind, id); } else if (r === 'coins') toast(t('no_coins')); else if (r === 'gems') toast(t('no_gems')); else if (r === 'locked') toast(t('locked_reward'));
    save(); rerender();
  };
  const price = (cost) => h('span', { class: 'price' }, cost.coins ? [img('assets/icons/coin.svg', 'ico sm'), fmt(cost.coins)] : cost.gems ? [img('assets/icons/premium.svg', 'ico sm'), String(cost.gems)] : t('free'));
  const card = (kind, id, art, name, perk, activeId) => {
    const own = C.isOwned(kind, id), cost = C.costOf(kind, id), rl = C.rewardLevelOf(kind, id), act = activeId === id;
    let action;
    if (own) action = btn(act ? (kind === 'pet' ? t('unequip') : t('equipped')) : t('equip'), () => { C.equip(kind, id); save(); rerender(); }, 'small ' + (act ? 'ghost' : 'primary'));
    else if (cost.coins || cost.gems) action = btn(price(cost), () => doBuy(kind, id), 'small primary');
    else action = h('div', { class: 'rl' }, '🔒 ' + t('finish_level', { n: rl }));
    const extra = (!own && rl && (cost.coins || cost.gems)) ? h('small', { class: 'rl' }, t('or_level', { n: rl })) : null;
    return h('div', { class: 'ccard' + (own ? ' own' : '') + (act ? ' act' : '') }, art, h('b', {}, name), h('small', { class: 'perk' }, perk), extra, action);
  };
  if (collTab === 'char') for (const c of C.CHARACTERS) grid.append(card('char', c.id, img(C.charArt(c.id, 'idle'), 'cimg'), t('char_' + c.id), t('perk_' + c.id), p.chars.active));
  else if (collTab === 'pet') for (const c of C.PETS) grid.append(card('pet', c.id, img(C.petArt(c.id), 'cimg pet'), t('pet_' + c.id), t('perk_' + c.id), p.pets.active));
  else for (const k of C.THEME_KEYS) {
    const th = C.THEMES[k];
    grid.append(card('theme', k, h('div', { class: 'tprev', style: `background:linear-gradient(160deg,${th.frame[0]},${th.frame[1]},${th.frame[2]})` }, h('div', { style: `background:${th.panel}` }, h('i', { style: `background:${th.a}` }), h('i', { style: `background:${th.b}` }), h('i', { style: `background:${th.a}` }), h('i', { style: `background:${th.b}` }))), t('theme_' + k), t('theme_desc'), p.themes.active));
  }
  return [header('menu_collection'), tabs([['char', t('tab_chars')], ['pet', t('tab_pets')], ['theme', t('tab_themes')]], collTab, (id) => { collTab = id; rerender(); }), h('div', { class: 'pad scroll' }, grid)];
}

/* ================= TOKO ================= */
export function openChestAnim(kind) {
  const rw = E.openChest(kind); if (!rw) return;
  sfx('reward');
  const box = h('div', { class: 'chest-open' }, img(`assets/icons/chest-${kind}.svg`, 'chestimg shake'));
  const m = modal({ title: t('chest_open'), content: [box, h('div', { class: 'cres' })], closable: false, buttons: [] });
  setTimeout(() => { box.firstChild.classList.remove('shake'); box.firstChild.classList.add('pop'); sfx('coin'); m.body.querySelector('.cres').append(rewardChips(rw)); refreshRes();
    m.el.querySelector('.modal-foot').append(btn(t('ok'), () => { m.close(); rerender(); }, 'primary')); }, 1100);
}
function renderShop() {
  const p = store.data, R = D.rewards, body = h('div', { class: 'pad scroll' });
  const buyBtn = (cost, cb) => btn([cost.coins ? img('assets/icons/coin.svg', 'ico sm') : img('assets/icons/premium.svg', 'ico sm'), fmt(cost.coins || cost.gems)], cb, 'small primary');
  body.append(sectionTitle('shop_boosters'));
  for (const k of E.BOOSTERS) body.append(h('div', { class: 'srow' }, img(`assets/icons/b-${k}.svg`, 'sico'), h('div', { class: 'st' }, h('b', {}, t('pw_' + k)), h('small', {}, t('pwd_' + k))), h('div', { class: 'sr' }, h('small', {}, t('owned', { n: p.boosters[k] })),
    buyBtn({ coins: R.boosters[k].price }, () => { if (E.buyBooster(k)) { sfx('coin'); refreshRes(); rerender(); } else toast(t('no_coins')); }))));
  body.append(sectionTitle('shop_packs'));
  for (const pk of R.packs) body.append(h('div', { class: 'srow' }, h('div', { class: 'st' }, h('b', {}, t('pack_' + pk.id)), rewardChips({ boosters: pk.items })), h('div', { class: 'sr' },
    buyBtn({ gems: pk.gems }, () => { if (E.buyPack(pk.id)) { sfx('reward'); refreshRes(); rerender(); } else toast(t('no_gems')); }))));
  body.append(sectionTitle('shop_chests'));
  for (const k of ['wood', 'gold']) body.append(h('div', { class: 'srow' }, img(`assets/icons/chest-${k}.svg`, 'sico'), h('div', { class: 'st' }, h('b', {}, t('chest_' + k)), h('small', {}, t('owned', { n: p.chests[k] }))),
    h('div', { class: 'sr' }, p.chests[k] > 0 ? btn(t('open'), () => openChestAnim(k), 'small gold') : null, buyBtn(R.chestPrice[k], () => { if (E.buyChest(k)) { sfx('coin'); refreshRes(); rerender(); } else toast(k === 'wood' ? t('no_coins') : t('no_gems')); }))));
  body.append(sectionTitle('shop_exchange'));
  R.exchange.forEach((e, i) => body.append(h('div', { class: 'srow' }, h('div', { class: 'st' }, rewardChips({ coins: e.coins })), h('div', { class: 'sr' },
    btn([img('assets/icons/premium.svg', 'ico sm'), String(e.gems)], () => { if (E.exchange(i)) { sfx('coin'); refreshRes(); rerender(); } else toast(t('no_gems')); }, 'small primary')))));
  body.append(sectionTitle('shop_energy'));
  const en = E.energy();
  body.append(h('div', { class: 'srow' }, img('assets/icons/heart.svg', 'sico'), h('div', { class: 'st' }, h('b', {}, t('energy_refill')), h('small', {}, p.settings.relax ? t('energy_relax_on') : t('energy_info', { n: R.energy.regenMin }))),
    h('div', { class: 'sr' }, p.settings.relax || en.n >= en.max ? h('small', {}, t('energy_full')) : buyBtn({ coins: R.energy.refillCoins }, () => { if (E.refillEnergy()) { sfx('coin'); refreshRes(); rerender(); } else toast(t('no_coins')); }))));
  body.append(h('p', { class: 'hint center' }, t('shop_note')));
  return [header('menu_shop'), body];
}

/* ================= PERINGKAT ================= */
let lbTab = 'score';
function renderLeaderboard() {
  const p = store.data;
  const list = (lbTab === 'score' ? p.scores : p.dailyScores).slice().sort((a, b) => b.score - a.score).slice(0, 10);
  const nameIn = h('input', { class: 'inp', maxlength: '16', value: p.name, onchange: (e) => { p.name = (e.target.value || 'Kirana').trim().slice(0, 16) || 'Kirana'; save(); } });
  const body = h('div', { class: 'pad scroll' }, h('label', { class: 'field' }, t('player_name'), nameIn));
  const tbl = h('div', { class: 'lb' });
  if (!list.length) tbl.append(h('p', { class: 'center hint' }, t('lb_empty')));
  list.forEach((e, i) => tbl.append(h('div', { class: 'lbrow' + (i < 3 ? ' top' + i : '') }, h('span', { class: 'rk' }, ['🥇', '🥈', '🥉'][i] || String(i + 1)), h('span', { class: 'nm' }, e.name), h('span', { class: 'lv' }, e.level), h('b', { class: 'sc' }, fmt(e.score)), h('small', { class: 'dt' }, e.date))));
  body.append(tbl);
  return [header('menu_leaderboard'), tabs([['score', t('lb_best')], ['daily', t('lb_daily')]], lbTab, (id) => { lbTab = id; rerender(); }), body];
}

/* ================= STATISTIK ================= */
function renderStats() {
  const p = store.data, s = p.stats;
  const hrs = Math.floor(s.playSec / 3600), mins = Math.floor((s.playSec % 3600) / 60);
  const rows = [
    ['st_levels', `${LM.completed()}/500`], ['st_stars', `${LM.totalStars()}/1500`], ['st_plays', fmt(s.plays)], ['st_wins', fmt(s.wins)], ['st_losses', fmt(s.losses)],
    ['st_winrate', s.plays ? Math.round(s.wins / s.plays * 100) + '%' : '-'], ['st_best', fmt(s.bestScore)], ['st_gems', fmt(s.gems)], ['st_matches', fmt(s.matches)],
    ['st_specials', fmt(s.specials)], ['st_combo', 'x' + s.combo], ['st_boosters', fmt(s.boosters)], ['st_bosses', fmt(s.bosses)], ['st_coins', fmt(s.coinsEarned)],
    ['st_streak', `${p.daily.streak} / ${p.daily.best}`], ['st_time', `${hrs}${t('h')} ${mins}${t('m')}`]
  ];
  return [header('menu_stats'), h('div', { class: 'pad scroll' }, h('div', { class: 'stat-grid' }, rows.map(([k, v]) => h('div', { class: 'stat' }, h('small', {}, t(k)), h('b', {}, v)))))];
}

/* ================= PENGATURAN ================= */
function renderSettings() {
  const p = store.data, st = p.settings;
  const toggle = (key, label, onChange) => h('label', { class: 'row' }, h('span', {}, label), h('input', { type: 'checkbox', class: 'sw', checked: st[key] ? true : null, onchange: (e) => { st[key] = e.target.checked; save(); audio.apply(); if (onChange) onChange(); } }));
  const slider = (key, label) => h('label', { class: 'row' }, h('span', {}, label), h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(st[key]), class: 'rng', oninput: (e) => { st[key] = +e.target.value; audio.apply(); save(); }, onchange: () => { if (key === 'sfx') sfx('match2'); } }));
  const langSel = h('select', { class: 'inp', onchange: (e) => { st.lang = e.target.value; setLang(st.lang); save(); rerender(); } },
    h('option', { value: 'id', selected: st.lang === 'id' ? true : null }, 'Bahasa Indonesia'), h('option', { value: 'en', selected: st.lang === 'en' ? true : null }, 'English'));
  const themeSel = h('select', { class: 'inp', onchange: (e) => { C.equip('theme', e.target.value); save(); } }, p.themes.owned.map(k => h('option', { value: k, selected: p.themes.active === k ? true : null }, t('theme_' + k))));
  const file = h('input', { type: 'file', accept: 'application/json,.json', style: 'display:none', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const txt = await f.text(); validateBackup(txt); if (!(await confirmDialog(t('restore_confirm'), { danger: true }))) return; await importJSON(txt); setLang(store.data.settings.lang); audio.apply(); toast(t('restore_ok')); go('home', { replace: true }); }
    catch (err) { toast(t('restore_fail')); }
    e.target.value = '';
  } });
  const body = h('div', { class: 'pad scroll' },
    sectionTitle('set_audio'), slider('music', t('set_music')), slider('sfx', t('set_sfx')), toggle('mute', t('set_mute'), () => { }), toggle('vibrate', t('set_vibrate'), () => { if (st.vibrate) audio.vibrate(40); }),
    sectionTitle('set_game'), h('div', { class: 'row' }, h('span', {}, t('set_lang')), langSel), h('div', { class: 'row' }, h('span', {}, t('set_theme')), themeSel),
    toggle('autoHint', t('set_hint')), toggle('relax', t('set_relax')), h('small', { class: 'hint' }, t('set_relax_d')),
    sectionTitle('set_data'),
    h('div', { class: 'btnrow' }, btn(t('backup'), () => {
      const blob = new Blob([exportJSON()], { type: 'application/json' }); const a = h('a', { href: URL.createObjectURL(blob), download: `crystal-blast-${E.todayStr()}.json` });
      document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); toast(t('backup_ok'));
    }, 'primary small'), btn(t('restore'), () => file.click(), 'ghost small'), file),
    h('div', { class: 'btnrow' },
      btn(t('clear_progress'), async () => {
        if (!(await confirmDialog(t('clear_progress_q'), { danger: true }))) return;
        p.progress = defaultProfile().progress; p.stats.plays = 0; save(true); toast(t('done')); refreshRes();
      }, 'danger small'),
      btn(t('reset_all'), async () => {
        if (!(await confirmDialog(t('reset_q1'), { danger: true }))) return;
        if (!(await confirmDialog(t('reset_q2'), { danger: true, yes: t('reset_yes') }))) return;
        await resetAll(); setLang(store.data.settings.lang); audio.apply(); toast(t('done')); go('home', { replace: true });
      }, 'danger small')),
    window.__installPrompt ? btn(t('install'), async () => { const ev = window.__installPrompt; ev.prompt(); try { await ev.userChoice; } catch (e) { /* abaikan */ } window.__installPrompt = null; rerender(); }, 'gold wide') : h('small', { class: 'hint center' }, t('install_hint')),
    h('p', { class: 'center hint' }, 'KIRANA CANTIK – CRYSTAL BLAST 3D v1.0.0 · © KIRANA CANTIK'));
  return [header('menu_settings'), body];
}

/* ================= PANDUAN ================= */
function renderGuide() {
  const sections = [
    ['g_basic', ['assets/gems/ruby.svg', 'assets/gems/sapphire.svg', 'assets/gems/emerald.svg', 'assets/gems/amethyst.svg', 'assets/gems/topaz.svg', 'assets/gems/diamond.svg', 'assets/gems/crystal.svg']],
    ['g_special', ['assets/icons/b-rocket.svg', 'assets/icons/b-bomb.svg', 'assets/icons/b-rainbow.svg']],
    ['g_combo', []],
    ['g_boost', ['assets/icons/b-hammer.svg', 'assets/icons/b-lightning.svg', 'assets/icons/b-shuffle.svg']],
    ['g_goals', ['assets/gems/key.svg', 'assets/pets/rabbit.svg', 'assets/icons/star.svg']],
    ['g_obst', []],
    ['g_boss', ['assets/bosses/boss1.svg', 'assets/bosses/boss5.svg', 'assets/bosses/boss10.svg']],
    ['g_econ', ['assets/icons/coin.svg', 'assets/icons/premium.svg', 'assets/icons/chest-gold.svg']],
    ['g_ctrl', []]
  ];
  const acc = h('div', { class: 'acc' });
  sections.forEach(([k, imgs], i) => {
    const det = h('details', { open: i === 0 ? true : null }, h('summary', {}, t(k)), h('div', { class: 'gimgs' }, imgs.map(s => img(s, 'gi'))), h('p', { class: 'gtxt' }, t(k + '_t')));
    acc.append(det);
  });
  return [header('menu_guide'), h('div', { class: 'pad scroll' }, acc, btn(t('replay_tut'), () => { store.data.tut = {}; save(); toast(t('tut_reset')); }, 'ghost wide'))];
}

export function initScreens() {
  mkScreen('map', renderMap); mkScreen('daily', renderDaily); mkScreen('missions', renderMissions); mkScreen('collection', renderCollection);
  mkScreen('shop', renderShop); mkScreen('leaderboard', renderLeaderboard); mkScreen('stats', renderStats); mkScreen('settings', renderSettings); mkScreen('guide', renderGuide);
}
