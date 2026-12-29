/* ui-core.js — fondasi antarmuka: pembuat elemen, navigasi layar, modal, toast, bilah sumber daya. */
import { store } from './storage.js';
import { t } from './i18n.js';
import { sfx } from './audio.js';
import { energy, dailyState, wheelState } from './economy.js';
import { claimableCount } from './missions.js';
import { LM } from './level-manager.js';
import { D } from './data.js';

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) { if (kid == null || kid === false) continue; el.append(kid.nodeType ? kid : document.createTextNode(String(kid))); }
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const img = (src, cls = '', alt = '') => h('img', { src, class: cls, alt, draggable: 'false' });
export function btn(label, cb, cls = '') {
  return h('button', { class: 'btn3d ' + cls, type: 'button', onclick: (e) => { sfx('click'); cb && cb(e); } }, label);
}
export const fmt = (n) => Number(n).toLocaleString(store.data && store.data.settings.lang === 'en' ? 'en-US' : 'id-ID');

/* ---------- navigasi ---------- */
export const screens = {};
let current = null; const stack = [];
export const currentScreen = () => current;

export function register(name, def) { screens[name] = def; }

export function go(name, opts = {}) {
  const def = screens[name]; if (!def) return;
  const prev = current;
  if (prev && screens[prev] && screens[prev].hide) screens[prev].hide();
  if (prev && !opts.replace && prev !== name && !opts.noStack) stack.push(prev);
  current = name;
  for (const [k, s] of Object.entries(screens)) s.el.classList.toggle('active', k === name);
  document.body.dataset.screen = name;
  if (def.render) def.render(opts);
  if (def.show) def.show(opts);
  refreshRes(); refreshDots();
  if (!opts.fromPop && !opts.replace) { try { history.pushState({ s: name }, ''); } catch (e) { /* abaikan */ } }
}
export function back() {
  const prev = stack.pop() || 'home';
  go(prev, { noStack: true });
}

/* ---------- modal ---------- */
const root = () => document.getElementById('modal-root');
const modals = [];
export const hasModal = () => modals.length > 0;

export function modal({ title, content, buttons = [], closable = true, cls = '', onClose }) {
  const body = h('div', { class: 'modal-body' }, content);
  const foot = h('div', { class: 'modal-foot' });
  const box = h('div', { class: 'modal ' + cls }, title ? h('div', { class: 'modal-title' }, title) : null, body, foot);
  const wrap = h('div', { class: 'modal-wrap' }, h('div', { class: 'modal-dim', onclick: () => { if (closable) api.close(); } }), box);
  const api = {
    el: box, body, wrap,
    close(val) { if (!wrap.parentNode) return; wrap.classList.add('out'); const i = modals.indexOf(api); if (i >= 0) modals.splice(i, 1); setTimeout(() => wrap.remove(), 160); if (onClose) onClose(val); },
    closable
  };
  for (const b of buttons) foot.append(btn(b.label, () => { if (b.onClick) b.onClick(); if (b.close !== false) api.close(b.value); }, b.cls || ''));
  root().append(wrap); modals.push(api);
  return api;
}
export function closeTopModal() { const m = modals[modals.length - 1]; if (m && m.closable) { m.close(); return true; } return !!m; }
export function closeAllModals() { while (modals.length) modals[modals.length - 1].close(); }

export function confirmDialog(msg, { yes = t('yes'), no = t('no'), danger = false } = {}) {
  return new Promise((res) => {
    let done = false; const fin = (v) => { if (!done) { done = true; res(v); } };
    modal({ title: t('confirm'), content: h('p', { class: 'center' }, msg), cls: 'small', onClose: () => fin(false),
      buttons: [{ label: no, cls: 'ghost', onClick: () => fin(false) }, { label: yes, cls: danger ? 'danger' : 'primary', onClick: () => fin(true) }] });
  });
}

export function toast(msg, ms = 2200) {
  const el = h('div', { class: 'toast' }, msg);
  document.getElementById('toast-root').append(el);
  setTimeout(() => el.classList.add('out'), ms - 300); setTimeout(() => el.remove(), ms);
}

/* ---------- sumber daya ---------- */
export function resBar(opts = {}) {
  const chip = (res, icon, extra = '') => h('div', { class: 'chip ' + extra, dataset: { chip: res } }, icon, h('b', { dataset: { res } }, '0'));
  return h('div', { class: 'resbar' },
    chip('energy', img('assets/icons/heart.svg', 'ico'), 'chip-energy'),
    chip('coins', img('assets/icons/coin.svg', 'ico')),
    chip('gems', img('assets/icons/premium.svg', 'ico')),
    opts.stars === false ? null : chip('stars', img('assets/icons/star.svg', 'ico')));
}

export function fmtTime(ms) { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); }

export function refreshRes() {
  const p = store.data; if (!p) return;
  const e = energy();
  const set = (k, v) => document.querySelectorAll(`[data-res="${k}"]`).forEach(n => { if (n.textContent !== v) n.textContent = v; });
  set('coins', fmt(p.coins)); set('gems', fmt(p.gems)); set('stars', fmt(LM.totalStars()));
  set('energy', p.settings.relax ? '∞' : e.n + (e.n < e.max ? ' · ' + fmtTime(e.next) : ''));
}
export function refreshDots() {
  const p = store.data; if (!p || !D.rewards) return;
  const dots = { daily: !dailyState().claimed || wheelState().free, missions: claimableCount() > 0 };
  document.querySelectorAll('[data-dot]').forEach(n => n.classList.toggle('on', !!dots[n.dataset.dot]));
}

export function rewardChips(got) {
  const out = h('div', { class: 'rw-chips' });
  const add = (icon, txt) => out.append(h('div', { class: 'rw-chip' }, icon, h('b', {}, txt)));
  if (got.coins) add(img('assets/icons/coin.svg', 'ico'), '+' + fmt(got.coins));
  if (got.gems) add(img('assets/icons/premium.svg', 'ico'), '+' + got.gems);
  for (const [k, n] of Object.entries(got.boosters || {})) add(img(`assets/icons/b-${k}.svg`, 'ico'), '+' + n);
  if (got.chest) add(img(`assets/icons/chest-${got.chest === 'gold' ? 'gold' : 'wood'}.svg`, 'ico'), '+1');
  if (got.booster) add(img(`assets/icons/b-${got.booster}.svg`, 'ico'), '+1');
  return out;
}

export function sectionTitle(key) { return h('div', { class: 'sec-title' }, t(key)); }

export function header(titleKey, { back: showBack = true, res = true } = {}) {
  return h('div', { class: 'topbar' },
    showBack ? btn('‹', () => back(), 'round back') : h('span', { class: 'sp' }),
    h('div', { class: 'tb-title' }, t(titleKey)),
    res ? resBar({ stars: false }) : h('span', { class: 'sp' }));
}

export function tabs(items, active, onChange) {
  const wrap = h('div', { class: 'tabs' });
  items.forEach(([id, label]) => wrap.append(h('button', { type: 'button', class: 'tab' + (id === active ? ' on' : ''), onclick: () => { sfx('click'); onChange(id); } }, label)));
  return wrap;
}

export const hooks = { openLevel: null, startDaily: null, rerender: null };
export function mkScreen(name, render, extra = {}) {
  const el = h('section', { class: 'screen', id: 's-' + name });
  document.getElementById('app').append(el);
  register(name, { el, render: (o) => { const kids = render(o || {}, el); el.replaceChildren(...[].concat(kids).filter(Boolean)); }, ...extra });
  return el;
}
