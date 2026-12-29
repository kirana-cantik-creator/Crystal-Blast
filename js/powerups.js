/* powerups.js — definisi booster dan aturan penggunaannya. */
import { BOOSTERS } from './economy.js';
export { BOOSTERS };
export const POWER = {
  hammer: { icon: 'assets/icons/b-hammer.svg', target: true },
  lightning: { icon: 'assets/icons/b-lightning.svg', target: false },
  shuffle: { icon: 'assets/icons/b-shuffle.svg', target: false },
  rocket: { icon: 'assets/icons/b-rocket.svg', target: true },
  bomb: { icon: 'assets/icons/b-bomb.svg', target: true },
  rainbow: { icon: 'assets/icons/b-rainbow.svg', target: true }
};
export const needsTarget = (k) => !!POWER[k].target;
