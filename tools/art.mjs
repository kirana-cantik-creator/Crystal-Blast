// Generator aset SVG original (permata, karakter, pet, boss, latar, logo, ikon).
// Dijalankan oleh tools/build-assets.mjs; hasilnya disimpan sebagai berkas di assets/.
import { mulberry32 } from '../js/board.js';

const f = (n) => +n.toFixed(2);
const pts = (a) => a.map(p => f(p[0]) + ',' + f(p[1])).join(' ');

/* ================= PERMATA ================= */
function regular(n, r, rot = -90, cx = 50, cy = 50) {
  return Array.from({ length: n }, (_, i) => { const a = (rot + i * 360 / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
}
function heartPts() {
  const out = [];
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    out.push([50 + x * 2.6, 48 + y * 2.6]);
  }
  return out;
}
export const GEM_DEFS = [
  { name: 'ruby', c: ['#ff9fb2', '#e8143c', '#7d0820'], shape: heartPts() },
  { name: 'sapphire', c: ['#a5d2ff', '#1f6fe8', '#0a2a80'], shape: regular(12, 42) },
  { name: 'emerald', c: ['#a0f8bd', '#10b958', '#06582b'], shape: [[32, 7], [68, 7], [84, 22], [84, 78], [68, 93], [32, 93], [16, 78], [16, 22]] },
  { name: 'amethyst', c: ['#e0b8ff', '#9b3df0', '#44128a'], shape: [[50, 4], [82, 23], [82, 77], [50, 96], [18, 77], [18, 23]] },
  { name: 'topaz', c: ['#fff6b0', '#ffc21a', '#a85f00'], shape: [[50, 4], [70, 30], [96, 50], [70, 70], [50, 96], [30, 70], [4, 50], [30, 30]] },
  { name: 'diamond', c: ['#ffffff', '#cfe9ff', '#6fa6dc'], shape: [[26, 12], [74, 12], [95, 38], [50, 94], [5, 38]] },
  { name: 'crystal', c: ['#ffd0f0', '#ff5cc0', '#a3157a'], shape: regular(5, 45, -90, 50, 54) }
];

function facetGem(shape, cols, id, perFacet) {
  const cx = shape.reduce((a, p) => a + p[0], 0) / shape.length;
  const cy = shape.reduce((a, p) => a + p[1], 0) / shape.length;
  const inner = shape.map(p => [cx + (p[0] - cx) * 0.52 - 2, cy + (p[1] - cy) * 0.52 - 3]);
  let facets = '';
  const L = [-0.62, -0.78];
  for (let i = 0; i < shape.length; i++) {
    const j = (i + 1) % shape.length;
    const mx = (shape[i][0] + shape[j][0]) / 2 - cx, my = (shape[i][1] + shape[j][1]) / 2 - cy;
    const len = Math.hypot(mx, my) || 1;
    const d = (mx / len) * L[0] + (my / len) * L[1];
    const poly = pts([shape[i], shape[j], inner[j], inner[i]]);
    if (perFacet) facets += `<polygon points="${poly}" fill="${perFacet(i)}" opacity=".92"/>`;
    facets += d > 0
      ? `<polygon points="${poly}" fill="#fff" opacity="${f(0.18 + d * 0.5)}"/>`
      : `<polygon points="${poly}" fill="#000" opacity="${f(0.06 - d * 0.34)}"/>`;
  }
  const [c1, c2, c3] = cols;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs>
<linearGradient id="g${id}" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".5" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>
<linearGradient id="i${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<radialGradient id="h${id}" cx=".3" cy=".25" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>
<polygon points="${pts(shape)}" fill="url(#g${id})" stroke="${c3}" stroke-width="2.4" stroke-linejoin="round"/>
${facets}
<polygon points="${pts(inner)}" fill="url(#i${id})" opacity=".85" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>
<ellipse cx="${f(cx - 14)}" cy="${f(cy - 18)}" rx="17" ry="9" fill="url(#h${id})" transform="rotate(-35 ${f(cx - 14)} ${f(cy - 18)})"/>
<path d="M${f(cx + 12)} ${f(cy - 24)} l2.2 5.2 5.2 2.2 -5.2 2.2 -2.2 5.2 -2.2 -5.2 -5.2 -2.2 5.2 -2.2z" fill="#fff" opacity=".9"/>
<polygon points="${pts(shape)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1" stroke-linejoin="round"/>
</svg>`;
}

export function gemSvg(i) { const d = GEM_DEFS[i]; return facetGem(d.shape, d.c, d.name); }
export function rainbowGemSvg() {
  const hues = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#4cd964', '#3ab0ff', '#8a5cff', '#ff5cc0', '#ffffff'];
  const shape = regular(8, 44);
  return facetGem(shape, ['#ffffff', '#ffd1f5', '#9a7cff'], 'rainbow', i => hues[i % hues.length]);
}

/* ================= ITEM & IKON UI ================= */
export function keySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset=".5" stop-color="#ffc21a"/><stop offset="1" stop-color="#b8740a"/></linearGradient></defs>
<circle cx="34" cy="34" r="22" fill="url(#k)" stroke="#8a5200" stroke-width="3"/><circle cx="34" cy="34" r="9" fill="#7a3fd0" stroke="#8a5200" stroke-width="2"/>
<path d="M46 50 L84 88 L92 80 L86 74 L92 68 L84 60 L60 36z" fill="url(#k)" stroke="#8a5200" stroke-width="3" stroke-linejoin="round"/><ellipse cx="26" cy="24" rx="8" ry="4" fill="#fff" opacity=".7" transform="rotate(-35 26 24)"/></svg>`;
}
export function coinSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="c" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff7b0"/><stop offset=".55" stop-color="#ffc61a"/><stop offset="1" stop-color="#c47a00"/></radialGradient></defs>
<circle cx="50" cy="50" r="44" fill="url(#c)" stroke="#9a5a00" stroke-width="4"/><circle cx="50" cy="50" r="32" fill="none" stroke="#b36b00" stroke-width="3" opacity=".7"/>
<path d="M50 28 l6.5 14 15 1.8 -11 10.2 3 14.8 -13.5 -7.5 -13.5 7.5 3 -14.8 -11 -10.2 15 -1.8z" fill="#fff2a0" stroke="#b36b00" stroke-width="2" stroke-linejoin="round"/></svg>`;
}
export function starSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff9b0"/><stop offset=".55" stop-color="#ffc21a"/><stop offset="1" stop-color="#e08a00"/></linearGradient></defs>
<path d="M50 6 L63 36 L95 39 L71 60 L78 92 L50 75 L22 92 L29 60 L5 39 L37 36z" fill="url(#s)" stroke="#a65e00" stroke-width="4" stroke-linejoin="round"/><path d="M50 16 L58 38 L40 40z" fill="#fff" opacity=".55"/></svg>`;
}
export function starEmptySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 6 L63 36 L95 39 L71 60 L78 92 L50 75 L22 92 L29 60 L5 39 L37 36z" fill="#7a5aa8" fill-opacity=".45" stroke="#5b3d8a" stroke-width="4" stroke-linejoin="round"/></svg>`;
}
export function premiumGemSvg() {
  return facetGem(regular(6, 44), ['#e8fbff', '#53d6ff', '#1b6ad8'], 'prem');
}
export function heartSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="hh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ec4"/><stop offset="1" stop-color="#e0245e"/></linearGradient></defs><path d="M50 90 C10 60 6 32 24 20 C38 12 48 20 50 30 C52 20 62 12 76 20 C94 32 90 60 50 90z" fill="url(#hh)" stroke="#9a0f3f" stroke-width="4" stroke-linejoin="round"/><ellipse cx="30" cy="30" rx="8" ry="5" fill="#fff" opacity=".6" transform="rotate(-30 30 30)"/></svg>`;
}
export function chestSvg(gold) {
  const a = gold ? ['#ffe27a', '#ffb81f', '#9a5a00'] : ['#d9a36a', '#a8683a', '#5c3418'];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a[0]}"/><stop offset=".6" stop-color="${a[1]}"/><stop offset="1" stop-color="${a[2]}"/></linearGradient></defs>
<path d="M10 44 Q10 18 50 18 Q90 18 90 44z" fill="url(#ch)" stroke="${a[2]}" stroke-width="3"/><rect x="10" y="44" width="80" height="40" rx="6" fill="url(#ch)" stroke="${a[2]}" stroke-width="3"/>
<rect x="10" y="40" width="80" height="9" fill="${a[2]}" opacity=".55"/><rect x="42" y="38" width="16" height="22" rx="4" fill="#fff3a0" stroke="${a[2]}" stroke-width="3"/><circle cx="50" cy="49" r="3.5" fill="${a[2]}"/>
<path d="M22 26 Q50 14 78 26" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
}
const B = (inner, c = ['#ffd6f0', '#ff5cc0']) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="bb" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></radialGradient></defs><circle cx="50" cy="50" r="46" fill="url(#bb)" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>${inner}</svg>`;
export function boosterSvg(kind) {
  switch (kind) {
    case 'hammer': return B(`<rect x="44" y="40" width="12" height="46" rx="4" fill="#a8683a" stroke="#4a2a12" stroke-width="3" transform="rotate(35 50 60)"/><rect x="22" y="22" width="44" height="26" rx="6" fill="#d9e2ff" stroke="#3a4a8a" stroke-width="3" transform="rotate(35 44 35)"/><rect x="26" y="26" width="36" height="7" rx="3" fill="#fff" opacity=".7" transform="rotate(35 44 35)"/>`, ['#ffe9a8', '#ffa733']);
    case 'lightning': return B(`<path d="M56 10 L26 54 H46 L38 90 L76 40 H54z" fill="#fff35c" stroke="#a66b00" stroke-width="3.5" stroke-linejoin="round"/>`, ['#b8d4ff', '#5a5aff']);
    case 'shuffle': return B(`<path d="M18 34 H34 C50 34 50 66 66 66 H80 M70 56 L82 66 L70 76 M18 66 H34 C42 66 44 58 48 52 M56 44 C60 38 62 34 66 34 H80 M70 24 L82 34 L70 44" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`, ['#9ef0d0', '#18a878']);
    case 'rocket': return B(`<path d="M50 12 C68 24 70 48 64 66 H36 C30 48 32 24 50 12z" fill="#fff" stroke="#c0245e" stroke-width="3.5"/><circle cx="50" cy="38" r="8" fill="#5ad0ff" stroke="#1f6fe8" stroke-width="3"/><path d="M36 58 L22 72 L38 70z M64 58 L78 72 L62 70z" fill="#ff4d6d" stroke="#c0245e" stroke-width="3" stroke-linejoin="round"/><path d="M42 68 H58 L50 90z" fill="#ffb81f" stroke="#c46a00" stroke-width="3" stroke-linejoin="round"/>`, ['#ffc2dc', '#ff5c9a']);
    case 'bomb': return B(`<circle cx="46" cy="58" r="26" fill="#3a2a5a" stroke="#1a1030" stroke-width="3.5"/><ellipse cx="38" cy="48" rx="8" ry="5" fill="#fff" opacity=".45" transform="rotate(-35 38 48)"/><path d="M60 38 Q70 26 76 22" stroke="#a8683a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M78 12 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#ffe14d" stroke="#e08a00" stroke-width="1.5"/>`, ['#d8c2ff', '#8a5cff']);
    case 'rainbow': return B(`<path d="M16 66 A34 34 0 0 1 84 66" fill="none" stroke="#ff4d6d" stroke-width="7"/><path d="M24 66 A26 26 0 0 1 76 66" fill="none" stroke="#ffc21a" stroke-width="7"/><path d="M32 66 A18 18 0 0 1 68 66" fill="none" stroke="#4cd964" stroke-width="7"/><path d="M40 66 A10 10 0 0 1 60 66" fill="none" stroke="#3ab0ff" stroke-width="7"/>`, ['#fff4c2', '#ffa8e0']);
    default: return B('');
  }
}

/* ================= KARAKTER KIRANA ================= */
const OUTFITS = {
  pink: { name: 'Pink Princess', dress: ['#ffb3de', '#ff6fc0'], accent: '#ffe27a' },
  queen: { name: 'Crystal Queen', dress: ['#b8e6ff', '#5aa8ff'], accent: '#e6f7ff' },
  rainbow: { name: 'Rainbow Girl', dress: ['#ffffff', '#ffd1f0'], accent: '#ff5cc0' },
  golden: { name: 'Golden Princess', dress: ['#ffe27a', '#ffb81f'], accent: '#fff3a0' },
  magic: { name: 'Magic Star', dress: ['#c8a8ff', '#7a4de0'], accent: '#ffe14d' }
};
export const OUTFIT_KEYS = Object.keys(OUTFITS);

function accessory(v) {
  switch (v) {
    case 'pink': return `<path d="M72 44 L78 24 L90 38 L100 18 L110 38 L122 24 L128 44z" fill="url(#gold)" stroke="#b36b00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="28" r="4.5" fill="#ff5cc0" stroke="#fff" stroke-width="1.5"/><circle cx="82" cy="36" r="3" fill="#7ad7ff"/><circle cx="118" cy="36" r="3" fill="#7ad7ff"/>`;
    case 'queen': return `<path d="M68 46 L72 20 L86 36 L100 10 L114 36 L128 20 L132 46z" fill="#d8f2ff" stroke="#4a8ad8" stroke-width="2.5" stroke-linejoin="round"/><path d="M100 10 L106 36 L100 46 L94 36z" fill="#7ad0ff" opacity=".8"/><circle cx="100" cy="30" r="4" fill="#fff"/>`;
    case 'rainbow': return `<path d="M44 58 A58 58 0 0 1 156 58" fill="none" stroke="#ff4d6d" stroke-width="5"/><path d="M48 62 A54 54 0 0 1 152 62" fill="none" stroke="#ffc21a" stroke-width="5"/><path d="M52 66 A50 50 0 0 1 148 66" fill="none" stroke="#4cd964" stroke-width="5"/><path d="M56 70 A46 46 0 0 1 144 70" fill="none" stroke="#3ab0ff" stroke-width="5"/>`;
    case 'golden': return `<path d="M66 48 L68 20 L84 36 L100 12 L116 36 L132 20 L134 48z" fill="url(#gold)" stroke="#9a5a00" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="30" r="5" fill="#ff3b5c" stroke="#fff" stroke-width="1.5"/><circle cx="80" cy="40" r="3.5" fill="#4cd964"/><circle cx="120" cy="40" r="3.5" fill="#3ab0ff"/>`;
    case 'magic': return `<path d="M100 14 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2z" fill="#ffe14d" stroke="#e08a00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="68" cy="52" r="3" fill="#fff"/><circle cx="132" cy="52" r="3" fill="#fff"/>`;
    default: return '';
  }
}

export function kiranaHead(v, expr, uid) {
  const o = OUTFITS[v];
  const eyeY = 104;
  const star = (x, y, r) => `<path d="M${x} ${y - r} l${f(r * 0.3)} ${f(r * 0.7)} ${f(r * 0.7)} ${f(r * 0.3)} -${f(r * 0.7)} ${f(r * 0.3)} -${f(r * 0.3)} ${f(r * 0.7)} -${f(r * 0.3)} -${f(r * 0.7)} -${f(r * 0.7)} -${f(r * 0.3)} ${f(r * 0.7)} -${f(r * 0.3)}z" fill="#fff"/>`;
  let brows = `<path d="M68 90 Q79 84 90 89" stroke="#8a4a5a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M110 89 Q121 84 132 90" stroke="#8a4a5a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  let mouth = `<path d="M89 127 Q100 138 111 127" stroke="#c2185b" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  let extra = '';
  if (expr === 'win' || expr === 'gift') {
    mouth = `<path d="M85 122 Q100 148 115 122 Z" fill="#c2185b" stroke="#a0124a" stroke-width="2" stroke-linejoin="round"/><path d="M92 135 Q100 129 108 135 Q100 141 92 135z" fill="#ff8fa8"/>`;
    brows = `<path d="M68 87 Q79 79 90 86" stroke="#8a4a5a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M110 86 Q121 79 132 87" stroke="#8a4a5a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  } else if (expr === 'lose') {
    mouth = `<path d="M91 134 Q100 124 109 134" stroke="#c2185b" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    brows = `<path d="M68 86 Q79 90 90 92" stroke="#8a4a5a" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M110 92 Q121 90 132 86" stroke="#8a4a5a" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
    extra = `<path d="M72 118 q-4 9 0 13 q4 -4 0 -13z" fill="#8fd8ff" opacity=".9"/>`;
  }
  const eye = (x) => `<ellipse cx="${x}" cy="${eyeY}" rx="10" ry="12.5" fill="#3b2230"/><ellipse cx="${x}" cy="${eyeY + 3}" rx="7.5" ry="8.5" fill="url(#iris${uid})"/><circle cx="${x - 3.6}" cy="${eyeY - 4}" r="4.2" fill="#fff"/><circle cx="${x + 3.4}" cy="${eyeY + 5}" r="2" fill="#fff" opacity=".9"/>${expr === 'win' || expr === 'gift' ? star(x + 4, eyeY - 6, 3.4) : ''}`;
  return `<defs>
<linearGradient id="hij${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ccf"/><stop offset=".6" stop-color="#ff63b4"/><stop offset="1" stop-color="#e03490"/></linearGradient>
<radialGradient id="skin${uid}" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#fff0e2"/><stop offset="1" stop-color="#ffcfae"/></radialGradient>
<radialGradient id="iris${uid}" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#b86a8c"/><stop offset="1" stop-color="#5a2a46"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset=".5" stop-color="#ffc21a"/><stop offset="1" stop-color="#b8740a"/></linearGradient>
</defs>
<path d="M100 16 C152 16 176 62 172 106 C170 132 154 152 138 162 L62 162 C46 152 30 132 28 106 C24 62 48 16 100 16Z" fill="url(#hij${uid})" stroke="#c42a82" stroke-width="3"/>
<path d="M44 60 C52 34 76 24 100 24" stroke="#fff" stroke-opacity=".45" stroke-width="5" fill="none" stroke-linecap="round"/>
<ellipse cx="100" cy="102" rx="49" ry="45" fill="#e0398f" opacity=".55"/>
<ellipse cx="100" cy="104" rx="46" ry="42" fill="url(#skin${uid})" stroke="#e8a98a" stroke-width="1.5"/>
<path d="M54 96 C56 58 144 58 146 96 C134 72 66 72 54 96Z" fill="url(#hij${uid})" stroke="#c42a82" stroke-width="2.5" stroke-linejoin="round"/>
${accessory(v)}
${brows}${eye(80)}${eye(120)}
<ellipse cx="64" cy="122" rx="9" ry="5.5" fill="#ff7aa8" opacity=".55"/><ellipse cx="136" cy="122" rx="9" ry="5.5" fill="#ff7aa8" opacity=".55"/>
<path d="M98 114 q2 3 4 0" stroke="#e29a7e" stroke-width="2" fill="none" stroke-linecap="round"/>
${mouth}${extra}`;
}

export function kiranaSvg(v, expr) {
  const o = OUTFITS[v];
  const uid = v + expr;
  const dress = `<linearGradient id="dr${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.dress[0]}"/><stop offset="1" stop-color="${o.dress[1]}"/></linearGradient>`;
  const sleeve = o.dress[1];
  let arms;
  if (expr === 'win') arms = `<path d="M70 164 L40 128" stroke="${sleeve}" stroke-width="16" stroke-linecap="round"/><path d="M130 164 L160 128" stroke="${sleeve}" stroke-width="16" stroke-linecap="round"/><circle cx="38" cy="122" r="9" fill="#ffd9bd" stroke="#e8a98a" stroke-width="1.5"/><circle cx="162" cy="122" r="9" fill="#ffd9bd" stroke="#e8a98a" stroke-width="1.5"/>`;
  else if (expr === 'lose') arms = `<path d="M68 168 L56 200" stroke="${sleeve}" stroke-width="16" stroke-linecap="round"/><path d="M132 168 L144 200" stroke="${sleeve}" stroke-width="16" stroke-linecap="round"/><circle cx="55" cy="206" r="9" fill="#ffd9bd" stroke="#e8a98a" stroke-width="1.5"/><circle cx="145" cy="206" r="9" fill="#ffd9bd" stroke="#e8a98a" stroke-width="1.5"/>`;
  else if (expr === 'gift') arms = `<path d="M68 168 L84 196" stroke="${sleeve}" stroke-width="16" stroke-linecap="round"/><path d="M132 168 L116 196" stroke="${sleeve}" stroke-width="16" stroke-linecap="round"/>`;
  else arms = `<path d="M68 168 L88 196" stroke="${sleeve}" stroke-width="16" stroke-linecap="round"/><path d="M132 168 L112 196" stroke="${sleeve}" stroke-width="16" stroke-linecap="round"/><circle cx="92" cy="200" r="9" fill="#ffd9bd" stroke="#e8a98a" stroke-width="1.5"/><circle cx="108" cy="200" r="9" fill="#ffd9bd" stroke="#e8a98a" stroke-width="1.5"/>`;
  const gift = expr === 'gift' ? `<rect x="76" y="186" width="48" height="36" rx="5" fill="#ff7ac0" stroke="#c42a82" stroke-width="3"/><rect x="96" y="186" width="8" height="36" fill="#ffe27a"/><rect x="76" y="200" width="48" height="8" fill="#ffe27a"/><path d="M100 186 q-14 -16 -20 -6 q4 10 20 6 q16 4 20 -6 q-6 -10 -20 6z" fill="#ffe27a" stroke="#b36b00" stroke-width="2"/><circle cx="82" cy="204" r="8" fill="#ffd9bd" stroke="#e8a98a" stroke-width="1.5"/><circle cx="118" cy="204" r="8" fill="#ffd9bd" stroke="#e8a98a" stroke-width="1.5"/>` : '';
  const wand = v === 'magic' && expr !== 'gift' ? `<path d="M${expr === 'win' ? 170 : 150} ${expr === 'win' ? 108 : 190} l18 -34" stroke="#a8683a" stroke-width="4" stroke-linecap="round"/><path d="M${expr === 'win' ? 188 : 168} ${expr === 'win' ? 70 : 150} l4 8 9 1 -7 6 2 9 -8 -4 -8 4 2 -9 -7 -6 9 -1z" fill="#ffe14d" stroke="#e08a00" stroke-width="2"/>` : '';
  const bodyExtra = v === 'rainbow' ? `<path d="M52 196 Q100 212 148 196" stroke="#ff4d6d" stroke-width="5" fill="none"/><path d="M50 205 Q100 221 150 205" stroke="#3ab0ff" stroke-width="5" fill="none"/>`
    : v === 'golden' ? `<path d="M64 156 Q100 170 136 156" stroke="#fff3a0" stroke-width="6" fill="none"/>`
      : v === 'queen' ? `<path d="M100 160 l5 10 11 1 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -1z" fill="#fff" opacity=".85"/>`
        : v === 'magic' ? `<path d="M80 186 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z M122 200 l2 5 6 1 -4 4 1 6 -5 -3 -5 3 1 -6 -4 -4 6 -1z" fill="#ffe14d"/>`
          : `<path d="M82 176 a6 6 0 1 0 0.01 0z M118 188 a5 5 0 1 0 0.01 0z" fill="#fff" opacity=".7"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240"><defs>${dress}</defs>
<ellipse cx="100" cy="228" rx="52" ry="8" fill="#000" opacity=".18"/>
<path d="M60 160 Q100 150 140 160 L158 220 Q100 234 42 220Z" fill="url(#dr${uid})" stroke="${o.dress[1]}" stroke-width="3" stroke-linejoin="round"/>
<path d="M62 166 Q100 156 138 166" stroke="${o.accent}" stroke-width="5" fill="none" stroke-linecap="round"/>
${bodyExtra}${arms}${gift}${wand}
${kiranaHead(v, expr, uid)}
${expr === 'win' ? `<path d="M30 40 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z M170 30 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z" fill="#ffe14d"/>` : ''}
</svg>`;
}

/* ================= PET ================= */
function petBase(inner) { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${inner}</svg>`; }
const eyes2 = (y = 54, dx = 15) => `<ellipse cx="${50 - dx}" cy="${y}" rx="5.5" ry="7" fill="#2a1a30"/><ellipse cx="${50 + dx}" cy="${y}" rx="5.5" ry="7" fill="#2a1a30"/><circle cx="${48 - dx}" cy="${y - 3}" r="2.4" fill="#fff"/><circle cx="${48 + dx}" cy="${y - 3}" r="2.4" fill="#fff"/>`;
export function petSvg(kind) {
  switch (kind) {
    case 'rabbit': return petBase(`<defs><radialGradient id="rb" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe6ff"/></radialGradient></defs>
<ellipse cx="34" cy="24" rx="9" ry="22" fill="url(#rb)" stroke="#7aa8e0" stroke-width="2.5"/><ellipse cx="66" cy="24" rx="9" ry="22" fill="url(#rb)" stroke="#7aa8e0" stroke-width="2.5"/><ellipse cx="34" cy="26" rx="4.5" ry="15" fill="#ffb3d9"/><ellipse cx="66" cy="26" rx="4.5" ry="15" fill="#ffb3d9"/>
<ellipse cx="50" cy="62" rx="32" ry="27" fill="url(#rb)" stroke="#7aa8e0" stroke-width="2.5"/>${eyes2(58)}<ellipse cx="50" cy="68" rx="3.5" ry="2.6" fill="#ff7ab0"/><path d="M43 73 Q50 80 57 73" stroke="#c2185b" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<ellipse cx="30" cy="70" rx="5" ry="3" fill="#ff8fc0" opacity=".6"/><ellipse cx="70" cy="70" rx="5" ry="3" fill="#ff8fc0" opacity=".6"/><path d="M50 36 l5 7 -5 7 -5 -7z" fill="#5ad0ff" stroke="#1f6fe8" stroke-width="1.8"/>`);
    case 'cat': return petBase(`<defs><radialGradient id="ct" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffd0e6"/><stop offset="1" stop-color="#ff8fc4"/></radialGradient></defs>
<path d="M18 50 L20 14 L44 34z" fill="url(#ct)" stroke="#c42a82" stroke-width="2.5" stroke-linejoin="round"/><path d="M82 50 L80 14 L56 34z" fill="url(#ct)" stroke="#c42a82" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 40 L25 24 L36 34z M76 40 L75 24 L64 34z" fill="#fff" opacity=".7"/>
<ellipse cx="50" cy="60" rx="35" ry="29" fill="url(#ct)" stroke="#c42a82" stroke-width="2.5"/>${eyes2(56, 16)}<path d="M47 66 h6 l-3 4z" fill="#c2185b"/><path d="M50 70 Q44 78 38 73 M50 70 Q56 78 62 73" stroke="#c2185b" stroke-width="2.2" fill="none" stroke-linecap="round"/>
<path d="M14 62 L30 65 M14 72 L30 70 M86 62 L70 65 M86 72 L70 70" stroke="#c42a82" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="28" cy="70" rx="5" ry="3" fill="#ff5c9a" opacity=".5"/><ellipse cx="72" cy="70" rx="5" ry="3" fill="#ff5c9a" opacity=".5"/>
<path d="M44 88 L50 82 L56 88 L50 94z" fill="#fff" stroke="#c42a82" stroke-width="1.5"/>`);
    case 'dragon': return petBase(`<defs><radialGradient id="dg" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#b8f5b0"/><stop offset="1" stop-color="#3fbf6a"/></radialGradient></defs>
<path d="M14 40 Q4 20 22 24 Q26 36 30 44z M86 40 Q96 20 78 24 Q74 36 70 44z" fill="#b57cff" stroke="#6a3fb5" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M32 30 L26 10 L42 24z M68 30 L74 10 L58 24z" fill="#ffd54d" stroke="#b36b00" stroke-width="2.2" stroke-linejoin="round"/>
<ellipse cx="50" cy="58" rx="34" ry="30" fill="url(#dg)" stroke="#1f7a40" stroke-width="2.5"/><path d="M42 32 L50 22 L58 32z" fill="#b57cff" stroke="#6a3fb5" stroke-width="2"/>
${eyes2(52, 16)}<ellipse cx="50" cy="70" rx="19" ry="13" fill="#e6ffd9" stroke="#1f7a40" stroke-width="2"/><circle cx="44" cy="68" r="2.4" fill="#1f7a40"/><circle cx="56" cy="68" r="2.4" fill="#1f7a40"/><path d="M42 75 Q50 82 58 75" stroke="#c2185b" stroke-width="2.2" fill="none" stroke-linecap="round"/><ellipse cx="26" cy="64" rx="5" ry="3" fill="#ff8fc0" opacity=".6"/><ellipse cx="74" cy="64" rx="5" ry="3" fill="#ff8fc0" opacity=".6"/>`);
    case 'unicorn': return petBase(`<defs><radialGradient id="un" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ece0ff"/></radialGradient></defs>
<path d="M18 50 Q6 30 18 18 Q28 34 34 44z" fill="#ff4d6d"/><path d="M14 56 Q0 40 8 26 Q22 38 28 50z" fill="#ffc21a"/><path d="M10 64 Q-4 52 0 36 Q16 46 24 56z" fill="#3ab0ff"/>
<path d="M30 30 L24 14 L40 24z M70 30 L76 14 L60 24z" fill="url(#un)" stroke="#a88ae0" stroke-width="2.2" stroke-linejoin="round"/>
<ellipse cx="52" cy="62" rx="32" ry="28" fill="url(#un)" stroke="#a88ae0" stroke-width="2.5"/><path d="M50 6 L58 36 L44 36z" fill="url(#gl)" stroke="#b36b00" stroke-width="2" stroke-linejoin="round"/>
<defs><linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset="1" stop-color="#ffb81f"/></linearGradient></defs>
${eyes2(58, 15)}<path d="M33 52 l-5 -3 M67 52 l5 -3" stroke="#2a1a30" stroke-width="2" stroke-linecap="round"/><ellipse cx="52" cy="76" rx="14" ry="9" fill="#ffd0ec"/><circle cx="47" cy="76" r="1.8" fill="#c2185b"/><circle cx="57" cy="76" r="1.8" fill="#c2185b"/><ellipse cx="32" cy="70" rx="5" ry="3" fill="#ff8fc0" opacity=".6"/><ellipse cx="72" cy="70" rx="5" ry="3" fill="#ff8fc0" opacity=".6"/>`);
    default: return petBase('');
  }
}
export const PET_KEYS = ['rabbit', 'cat', 'dragon', 'unicorn'];

/* ================= BOSS ================= */
export function bossSvg(world, color) {
  const dark = shade(color, -0.35), light = shade(color, 0.4);
  let acc = '';
  switch (world) {
    case 1: acc = `<path d="M30 36 L36 8 L52 28 L64 4 L76 28 L92 8 L98 36z" fill="#ffe27a" stroke="#b36b00" stroke-width="3" stroke-linejoin="round"/><circle cx="64" cy="22" r="5" fill="#ff3b5c"/><circle cx="25" cy="60" r="9" fill="#fff" stroke="#ff5cc0" stroke-width="3"/><path d="M25 51 l0 18 M16 60 l18 0" stroke="#ff5cc0" stroke-width="2.5"/>`; break;
    case 2: acc = `<path d="M10 56 L28 44 L26 66z M118 56 L100 44 L102 66z" fill="${color}" stroke="${dark}" stroke-width="3"/><path d="M64 30 C50 16 44 6 54 4 C62 4 66 14 64 30 C66 14 70 4 78 6 C86 10 78 18 64 30z" fill="#4cd964" stroke="#1f7a40" stroke-width="2.5"/>`; break;
    case 3: acc = `<path d="M34 40 L38 10 L50 30 L64 4 L78 30 L90 10 L94 40z" fill="#e8f6ff" stroke="#4a8ad8" stroke-width="3" stroke-linejoin="round"/><path d="M40 112 l-4 14 M64 114 l0 16 M88 112 l4 14" stroke="#cfe9ff" stroke-width="5" stroke-linecap="round"/>`; break;
    case 4: acc = `<path d="M22 44 Q64 20 106 44 L106 56 Q96 70 90 54 Q86 76 78 56 Q70 80 62 58 Q54 76 48 56 Q40 72 34 56 Q26 64 22 56z" fill="#5a2f22" stroke="#3a1a12" stroke-width="2.5" stroke-linejoin="round"/>`; break;
    case 5: acc = `<path d="M64 36 L26 -2 M64 36 L50 -6 M64 36 L64 -8 M64 36 L78 -6 M64 36 L102 -2" stroke-width="7" stroke-linecap="round" stroke="#ff4d6d"/><path d="M26 6 L36 14 M50 0 L54 12 M78 0 L74 12 M102 6 L92 14" stroke="#ffc21a" stroke-width="5" stroke-linecap="round"/>`; break;
    case 6: acc = `<path d="M24 98 Q10 116 22 128 Q26 118 34 120 M44 106 Q36 124 46 132 Q52 122 58 126 M84 106 Q92 124 82 132 Q76 122 70 126 M104 98 Q118 116 106 128 Q102 118 94 120" fill="none" stroke="${dark}" stroke-width="7" stroke-linecap="round"/><circle cx="20" cy="24" r="6" fill="#fff" opacity=".6"/><circle cx="108" cy="20" r="4" fill="#fff" opacity=".6"/>`; break;
    case 7: acc = `<path d="M22 44 Q64 8 106 44 L112 100 L98 100 L98 58 Q64 30 30 58 L30 100 L16 100z" fill="#ffd54d" stroke="#a65e00" stroke-width="3" stroke-linejoin="round"/><path d="M26 56 L102 56 M30 72 L98 72" stroke="#3ab0ff" stroke-width="4"/>`; break;
    case 8: acc = `<path d="M34 40 L64 -6 L94 40z" fill="#6a4de0" stroke="#2a1a80" stroke-width="3" stroke-linejoin="round"/><rect x="26" y="36" width="76" height="10" rx="5" fill="#8a6cff" stroke="#2a1a80" stroke-width="3"/><path d="M64 8 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#ffe14d"/><ellipse cx="18" cy="108" rx="16" ry="10" fill="#fff" opacity=".85"/><ellipse cx="110" cy="112" rx="16" ry="10" fill="#fff" opacity=".85"/>`; break;
    case 9: acc = `<path d="M30 44 L18 8 L48 32z M98 44 L110 8 L80 32z" fill="#ffd54d" stroke="#a65e00" stroke-width="3" stroke-linejoin="round"/><path d="M52 112 Q64 134 76 112 Q70 124 64 104 Q58 124 52 112z" fill="#ff9f1c" stroke="#e5484d" stroke-width="2"/><path d="M40 38 L48 24 L56 38 L64 22 L72 38 L80 24 L88 38" fill="none" stroke="#a82a2f" stroke-width="4" stroke-linejoin="round"/>`; break;
    default: acc = `<path d="M26 44 L30 6 L44 32 L56 0 L64 28 L72 0 L84 32 L98 6 L102 44z" fill="#e6d4ff" stroke="#6a3fd0" stroke-width="3" stroke-linejoin="round"/><path d="M64 0 L68 30 L64 44 L60 30z" fill="#9a6cff"/><circle cx="64" cy="26" r="5" fill="#fff"/><path d="M12 100 L24 80 L30 104z M116 100 L104 80 L98 104z" fill="#b48cff" stroke="#6a3fd0" stroke-width="2.5"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -12 136 150"><defs><radialGradient id="bs" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="${light}"/><stop offset=".6" stop-color="${color}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs>
<ellipse cx="64" cy="130" rx="46" ry="8" fill="#000" opacity=".2"/>
<path d="M14 84 C6 38 34 28 64 28 C94 28 122 38 114 84 C112 112 92 122 64 122 C36 122 16 112 14 84z" fill="url(#bs)" stroke="${dark}" stroke-width="3.5"/>
${acc}
<ellipse cx="44" cy="70" rx="11" ry="14" fill="#fff" stroke="${dark}" stroke-width="2.5"/><ellipse cx="84" cy="70" rx="11" ry="14" fill="#fff" stroke="${dark}" stroke-width="2.5"/>
<circle cx="47" cy="73" r="6.5" fill="#2a1030"/><circle cx="81" cy="73" r="6.5" fill="#2a1030"/><circle cx="49" cy="70" r="2.4" fill="#fff"/><circle cx="83" cy="70" r="2.4" fill="#fff"/>
<path d="M30 56 L54 62 M98 56 L74 62" stroke="${dark}" stroke-width="4.5" stroke-linecap="round"/>
<path d="M44 98 Q64 112 84 98 Q64 104 44 98z" fill="#2a1030" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 99 l3 6 3 -6 M62 101 l3 6 3 -6 M74 99 l3 6 3 -6" fill="#fff" stroke="#fff" stroke-width="1"/>
<ellipse cx="36" cy="92" rx="7" ry="4" fill="#ff7aa8" opacity=".5"/><ellipse cx="92" cy="92" rx="7" ry="4" fill="#ff7aa8" opacity=".5"/></svg>`;
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/* ================= LATAR DUNIA ================= */
export function backgroundSvg(world, key = 'w') {
  const sky = world.sky, rng = mulberry32(world.id * 7717 + 3);
  const W = 400, H = 800;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[2]}"/><stop offset=".55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[0]}"/></linearGradient>
<radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<circle cx="${70 + rng() * 260}" cy="${110 + rng() * 60}" r="90" fill="url(#sun)"/>`;
  for (let i = 0; i < 26; i++) {
    const x = rng() * W, y = rng() * 480, r = 1 + rng() * 2.6;
    out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#fff" opacity="${f(0.25 + rng() * 0.5)}"/>`;
  }
  const cloud = (x, y, s, o = 0.8) => `<g opacity="${o}" transform="translate(${f(x)} ${f(y)}) scale(${f(s)})"><ellipse cx="0" cy="0" rx="46" ry="16" fill="#fff"/><ellipse cx="-22" cy="-8" rx="22" ry="16" fill="#fff"/><ellipse cx="14" cy="-12" rx="26" ry="19" fill="#fff"/></g>`;
  if (['clouds', 'rainbow', 'candy', 'snow'].includes(world.deco)) for (let i = 0; i < 4; i++) out += cloud(40 + rng() * 320, 60 + rng() * 300, 0.6 + rng() * 0.8, 0.55);
  const hill = (y0, amp, col, op) => {
    let d = `M0 ${H} L0 ${y0}`;
    const ph = rng() * 6;
    for (let x = 0; x <= W; x += 20) d += ` L${x} ${f(y0 + Math.sin(x / 55 + ph) * amp + Math.sin(x / 23 + ph * 2) * amp * 0.3)}`;
    return `<path d="${d} L${W} ${H}z" fill="${col}" opacity="${op}"/>`;
  };
  const d1 = shade(sky[2], 0.1), d2 = shade(world.accent, -0.1), d3 = shade(sky[2], -0.25);
  out += hill(520, 22, d1, 0.55) + hill(580, 18, d2, 0.55) + hill(650, 16, d3, 0.7);
  const D = world.deco;
  if (D === 'candy') for (let i = 0; i < 7; i++) { const x = 20 + rng() * 360, y = 560 + rng() * 120; out += `<rect x="${f(x)}" y="${f(y)}" width="5" height="${f(30 + rng() * 30)}" fill="#fff" opacity=".85"/><circle cx="${f(x + 2.5)}" cy="${f(y)}" r="${f(10 + rng() * 8)}" fill="${['#ff5cc0', '#ffd1f0', '#8a5cff', '#7ad7ff'][i % 4]}" stroke="#fff" stroke-width="3"/>`; }
  if (D === 'forest') for (let i = 0; i < 9; i++) { const x = 10 + rng() * 380, y = 600 + rng() * 120, h = 40 + rng() * 60; out += `<polygon points="${f(x)},${f(y - h)} ${f(x + 12)},${f(y)} ${f(x - 12)},${f(y)}" fill="${['#7af0d0', '#b8a0ff', '#7ac8ff'][i % 3]}" opacity=".85" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>`; }
  if (D === 'snow') { for (let i = 0; i < 24; i++) out += `<circle cx="${f(rng() * W)}" cy="${f(rng() * H)}" r="${f(1.5 + rng() * 3)}" fill="#fff" opacity=".8"/>`; for (let i = 0; i < 5; i++) { const x = rng() * 400, h = 70 + rng() * 80; out += `<polygon points="${f(x)},${620 - h} ${f(x + 34)},650 ${f(x - 34)},650" fill="#e8f6ff" stroke="#9fd0ff" stroke-width="3" opacity=".9"/>`; } }
  if (D === 'choco') for (let i = 0; i < 8; i++) { const x = rng() * 400, y = 590 + rng() * 120; out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(10 + rng() * 10)}" fill="#c98a5a" stroke="#6a3a28" stroke-width="3"/><circle cx="${f(x - 3)}" cy="${f(y - 2)}" r="2" fill="#6a3a28"/><circle cx="${f(x + 4)}" cy="${f(y + 3)}" r="2" fill="#6a3a28"/>`; }
  if (D === 'rainbow') for (let k = 0; k < 7; k++) out += `<path d="M-20 520 A220 220 0 0 1 420 520" transform="translate(0 ${-k * 9})" fill="none" stroke="${['#ff4d6d', '#ff9f1c', '#ffe14d', '#4cd964', '#3ab0ff', '#8a5cff', '#ff5cc0'][k]}" stroke-width="9" opacity=".55"/>`;
  if (D === 'ocean') { for (let i = 0; i < 18; i++) out += `<circle cx="${f(rng() * W)}" cy="${f(rng() * H)}" r="${f(3 + rng() * 8)}" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>`; for (let i = 0; i < 4; i++) { const y = 600 + i * 40; out += `<path d="M0 ${y} Q50 ${y - 14} 100 ${y} T200 ${y} T300 ${y} T400 ${y}" fill="none" stroke="#fff" stroke-width="3" opacity=".35"/>`; } }
  if (D === 'dunes') { out += `<polygon points="60,610 110,520 160,610" fill="#e0a040" stroke="#a66a1a" stroke-width="3"/><polygon points="250,630 310,540 370,630" fill="#e0a040" stroke="#a66a1a" stroke-width="3"/>`; }
  if (D === 'clouds') for (let i = 0; i < 6; i++) out += cloud(rng() * 400, 520 + rng() * 240, 0.8 + rng() * 0.9, 0.9);
  if (D === 'mountains') { for (let i = 0; i < 4; i++) { const x = i * 110 + rng() * 30, h = 120 + rng() * 80; out += `<polygon points="${f(x)},650 ${f(x + 70)},${650 - h} ${f(x + 140)},650" fill="#5a2a82" opacity=".7" stroke="#3a1a60" stroke-width="3"/>`; } out += `<circle cx="300" cy="540" r="10" fill="#ffb347" opacity=".9"/>`; }
  if (D === 'castle') { out += `<g fill="#2b1a6b" stroke="#150a40" stroke-width="3" opacity=".9"><rect x="110" y="540" width="180" height="120"/><rect x="100" y="500" width="34" height="160"/><rect x="266" y="500" width="34" height="160"/><polygon points="100,500 117,470 134,500"/><polygon points="266,500 283,470 300,500"/><rect x="180" y="490" width="40" height="170"/><polygon points="180,490 200,455 220,490"/></g><g fill="#ffe14d"><rect x="190" y="520" width="8" height="14"/><rect x="204" y="560" width="8" height="14"/><rect x="112" y="540" width="8" height="12"/></g>`; }
  out += `</svg>`;
  return out;
}

/* ================= LOGO & IKON ================= */
export function iconSvg(maskable = false) {
  const r = maskable ? 0 : 112;
  const scale = maskable ? 1.1 : 1.35;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<linearGradient id="ib" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8fd0"/><stop offset=".55" stop-color="#b66cff"/><stop offset="1" stop-color="#5a8bff"/></linearGradient>
<radialGradient id="ig" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="512" height="512" rx="${r}" fill="url(#ib)"/><rect width="512" height="512" rx="${r}" fill="url(#ig)"/>
<g transform="translate(256 232) scale(${scale}) translate(-100 -92)">${kiranaHead('pink', 'idle', 'ic')}</g>
<g transform="translate(40 330) scale(1.0)"><svg width="100" height="100" viewBox="0 0 100 100">${inner(gemSvg(5))}</svg></g>
<g transform="translate(372 340) scale(1.0)"><svg width="100" height="100" viewBox="0 0 100 100">${inner(gemSvg(1))}</svg></g>
<g transform="translate(150 372) scale(1.0)"><svg width="90" height="90" viewBox="0 0 100 100">${inner(gemSvg(0))}</svg></g>
<g transform="translate(270 372) scale(1.0)"><svg width="90" height="90" viewBox="0 0 100 100">${inner(gemSvg(4))}</svg></g>
</svg>`;
}
function inner(svg) { return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, ''); }

export function logoSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 520"><defs>
<linearGradient id="lt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c2"/><stop offset=".5" stop-color="#ffc21a"/><stop offset="1" stop-color="#d9791a"/></linearGradient>
<linearGradient id="lp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd1f0"/><stop offset=".55" stop-color="#ff5cc0"/><stop offset="1" stop-color="#b3207f"/></linearGradient>
<radialGradient id="lg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<circle cx="320" cy="200" r="190" fill="url(#lg)"/>
<g transform="translate(40 60) scale(.9)"><svg width="110" height="110" viewBox="0 0 100 100">${inner(gemSvg(1))}</svg></g>
<g transform="translate(500 50) scale(.9)"><svg width="110" height="110" viewBox="0 0 100 100">${inner(gemSvg(0))}</svg></g>
<g transform="translate(20 220)"><svg width="100" height="100" viewBox="0 0 100 100">${inner(gemSvg(2))}</svg></g>
<g transform="translate(520 220)"><svg width="100" height="100" viewBox="0 0 100 100">${inner(gemSvg(4))}</svg></g>
<g transform="translate(180 -4) scale(1.4)"><svg width="200" height="240" viewBox="0 0 200 240">${inner(kiranaSvg('pink', 'idle'))}</svg></g>
<text x="320" y="372" text-anchor="middle" font-family="'Arial Black','Arial Rounded MT Bold',Impact,Arial,sans-serif" font-weight="900" font-size="78" fill="url(#lp)" stroke="#7a1052" stroke-width="9" stroke-linejoin="round" paint-order="stroke">KIRANA CANTIK</text>
<text x="320" y="452" text-anchor="middle" font-family="'Arial Black','Arial Rounded MT Bold',Impact,Arial,sans-serif" font-weight="900" font-size="58" fill="url(#lt)" stroke="#7a3a00" stroke-width="8" stroke-linejoin="round" paint-order="stroke">CRYSTAL BLAST 3D</text>
<text x="320" y="494" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="22" fill="#fff" stroke="#7a1052" stroke-width="4" paint-order="stroke">Cocokkan Permata, Pecahkan Tantangan, Jadilah Juara!</text></svg>`;
}
