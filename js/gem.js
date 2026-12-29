/* gem.js — sprite permata (dari SVG lokal) dan gambar elemen papan: spesial, es, batu, jelly. */
export const GEM_NAMES = ['ruby', 'sapphire', 'emerald', 'amethyst', 'topaz', 'diamond', 'crystal'];
export const GEM_COLORS = ['#ff3b5c', '#3b82ff', '#22c55e', '#a855f7', '#ffc21a', '#cfe9ff', '#ff5cc0'];
const PET_NAMES = ['rabbit', 'cat', 'dragon', 'unicorn'];

export class Sprites {
  constructor() { this.img = {}; this.cache = new Map(); }
  async load() {
    const jobs = [];
    const add = (key, url) => jobs.push(new Promise((res) => { const im = new Image(); im.onload = () => res(); im.onerror = () => res(); im.src = url; this.img[key] = im; }));
    GEM_NAMES.forEach(n => add(n, `assets/gems/${n}.svg`));
    add('rainbow', 'assets/gems/rainbow.svg'); add('key', 'assets/gems/key.svg');
    PET_NAMES.forEach(n => add('pet_' + n, `assets/pets/${n}.svg`));
    await Promise.all(jobs);
    for (const k of Object.keys(this.img)) { try { if (this.img[k].decode) await this.img[k].decode(); } catch (e) { /* abaikan */ } }
  }
  get(key, size) {
    const k = key + '@' + size;
    let c = this.cache.get(k);
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = size;
      const im = this.img[key]; if (im && im.complete && im.naturalWidth) c.getContext('2d').drawImage(im, 0, 0, size, size);
      this.cache.set(k, c);
    }
    return c;
  }
  reset() { this.cache.clear(); }
}

export function gemKey(g) {
  if (g.item === 'key') return 'key';
  if (g.item === 'animal') return 'pet_' + PET_NAMES[g.a % 4];
  if (g.s === 'rainbow') return 'rainbow';
  return GEM_NAMES[g.t];
}

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
export { rr as roundRect };

export function drawStar(ctx, cx, cy, r, fill = '#ffd23a', stroke = '#a65e00') {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = Math.max(1, r * 0.18); ctx.strokeStyle = stroke; ctx.stroke();
}

export function drawSpecial(ctx, kind, cx, cy, size, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 5);
  if (kind === 'rh' || kind === 'rv') {
    ctx.save(); ctx.translate(cx, cy); if (kind === 'rv') ctx.rotate(Math.PI / 2);
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 8 + pulse * 8;
    const g = ctx.createLinearGradient(-size * 0.4, 0, size * 0.4, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-size * 0.42, -size * 0.07, size * 0.84, size * 0.14);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(120,20,90,.8)'; ctx.lineWidth = size * 0.03;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * size * 0.4, 0); ctx.lineTo(s * size * 0.18, -size * 0.17); ctx.lineTo(s * size * 0.18, size * 0.17); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  } else if (kind === 'bomb') {
    ctx.save(); ctx.translate(cx, cy);
    ctx.rotate(time * 0.8);
    ctx.strokeStyle = `rgba(255,255,255,${0.55 + pulse * 0.4})`; ctx.lineWidth = size * 0.045; ctx.setLineDash([size * 0.09, size * 0.07]);
    ctx.beginPath(); ctx.arc(0, 0, size * 0.4, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]);
    ctx.rotate(-time * 0.8);
    const g = ctx.createRadialGradient(-size * 0.07, -size * 0.07, 1, 0, 0, size * 0.25); g.addColorStop(0, '#7a5aa8'); g.addColorStop(1, '#241038');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, size * 0.24, 0, 6.2832); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = size * 0.025; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-size * 0.08, -size * 0.09, size * 0.07, size * 0.04, -0.6, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = '#a8683a'; ctx.lineWidth = size * 0.04; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(size * 0.1, -size * 0.2); ctx.quadraticCurveTo(size * 0.2, -size * 0.32, size * 0.26, -size * 0.3); ctx.stroke();
    ctx.fillStyle = pulse > 0.5 ? '#ffe14d' : '#ff8a3a'; ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(size * 0.27, -size * 0.31, size * (0.05 + pulse * 0.03), 0, 6.2832); ctx.fill();
    ctx.restore();
  } else if (kind === 'rainbow') {
    ctx.save(); ctx.translate(cx, cy);
    for (let i = 0; i < 3; i++) { const a = time * 2 + i * 2.1; ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 6 + i); drawStar(ctx, Math.cos(a) * size * 0.34, Math.sin(a) * size * 0.34, size * 0.07, '#fff', 'rgba(255,255,255,0)'); }
    ctx.restore();
  }
}

export function drawStone(ctx, x, y, s, hp) {
  const pad = s * 0.06, w = s - pad * 2;
  const cols = hp >= 3 ? ['#a8a2b8', '#5a5470', '#2a2640'] : hp === 2 ? ['#c4bed2', '#7a748e', '#403a58'] : ['#e0dbea', '#9a94ae', '#5a5470'];
  const g = ctx.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, cols[0]); g.addColorStop(0.55, cols[1]); g.addColorStop(1, cols[2]);
  ctx.fillStyle = g; rr(ctx, x + pad, y + pad, w, w, s * 0.2); ctx.fill(); ctx.lineWidth = s * 0.04; ctx.strokeStyle = cols[2]; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.moveTo(x + s * 0.2, y + s * 0.3); ctx.lineTo(x + s * 0.34, y + s * 0.2); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,10,40,.55)'; ctx.lineWidth = s * 0.03;
  ctx.beginPath(); ctx.moveTo(x + s * 0.5, y + s * 0.22); ctx.lineTo(x + s * 0.44, y + s * 0.42); ctx.lineTo(x + s * 0.56, y + s * 0.55); ctx.lineTo(x + s * 0.48, y + s * 0.78); ctx.stroke();
  if (hp <= 1) { ctx.beginPath(); ctx.moveTo(x + s * 0.3, y + s * 0.62); ctx.lineTo(x + s * 0.5, y + s * 0.55); ctx.moveTo(x + s * 0.72, y + s * 0.34); ctx.lineTo(x + s * 0.56, y + s * 0.42); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = `900 ${Math.round(s * 0.26)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (hp > 1) { ctx.strokeStyle = 'rgba(30,10,50,.8)'; ctx.lineWidth = 3; ctx.strokeText(String(hp), x + s * 0.5, y + s * 0.8); ctx.fillText(String(hp), x + s * 0.5, y + s * 0.8); }
}

export function drawIce(ctx, x, y, s, layers) {
  const pad = s * 0.04;
  const g = ctx.createLinearGradient(x, y, x + s, y + s);
  g.addColorStop(0, `rgba(235,250,255,${layers > 1 ? 0.72 : 0.5})`); g.addColorStop(1, `rgba(120,200,255,${layers > 1 ? 0.65 : 0.42})`);
  ctx.fillStyle = g; rr(ctx, x + pad, y + pad, s - pad * 2, s - pad * 2, s * 0.18); ctx.fill();
  ctx.lineWidth = s * (layers > 1 ? 0.06 : 0.035); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = s * 0.03;
  ctx.beginPath(); ctx.moveTo(x + s * 0.2, y + s * 0.34); ctx.lineTo(x + s * 0.4, y + s * 0.16); ctx.moveTo(x + s * 0.28, y + s * 0.42); ctx.lineTo(x + s * 0.5, y + s * 0.2); ctx.stroke();
  if (layers > 1) { ctx.beginPath(); ctx.moveTo(x + s * 0.62, y + s * 0.84); ctx.lineTo(x + s * 0.8, y + s * 0.62); ctx.stroke(); }
}

export function drawJelly(ctx, x, y, s, layers, t) {
  const pad = s * 0.03;
  const g = ctx.createLinearGradient(x, y, x, y + s);
  if (layers > 1) { g.addColorStop(0, 'rgba(255,90,170,.78)'); g.addColorStop(1, 'rgba(190,40,130,.78)'); }
  else { g.addColorStop(0, 'rgba(255,170,215,.62)'); g.addColorStop(1, 'rgba(255,110,185,.62)'); }
  ctx.fillStyle = g; rr(ctx, x + pad, y + pad, s - pad * 2, s - pad * 2, s * 0.22); ctx.fill();
  ctx.lineWidth = s * 0.03; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke();
  ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.15 * Math.sin(t * 3 + x)})`; ctx.beginPath(); ctx.ellipse(x + s * 0.28, y + s * 0.2, s * 0.14, s * 0.06, -0.5, 0, 6.2832); ctx.fill();
}
