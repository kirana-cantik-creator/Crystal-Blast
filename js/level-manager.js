/* level-manager.js — akses level, status terbuka/selesai, bintang, level harian. */
import { D } from './data.js';
import { store } from './storage.js';
import { buildDaily } from './level-gen.js';
import { todayStr } from './economy.js';

export const LM = {
  get(id) { return D.levels[id - 1] || null; },
  count() { return D.levels.length; },
  world(level) { return D.worlds[level.w - 1]; },
  status(id) {
    const p = store.data.progress;
    if (p.levels[id] && p.levels[id].stars > 0) return 'done';
    if (id <= p.unlocked) return 'open';
    return 'locked';
  },
  stars(id) { const l = store.data.progress.levels[id]; return l ? l.stars : 0; },
  totalStars() { return Object.values(store.data.progress.levels).reduce((s, v) => s + (v.stars || 0), 0); },
  completed() { return Object.values(store.data.progress.levels).filter(v => v.stars > 0).length; },
  starsFor(level, score) { return score >= level.s3 ? 3 : score >= level.s2 ? 2 : 1; },
  current() { return Math.min(store.data.progress.unlocked, D.levels.length); },
  daily() { return buildDaily(todayStr(), D.moveScale); },
  goalLabelKey(g) { return 'goal_' + g.t; }
};
