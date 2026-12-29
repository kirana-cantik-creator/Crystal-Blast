/* effects.js — partikel, ledakan, sinar, petir, teks melayang, getaran layar. */
export class Effects {
  constructor() { this.parts = []; this.texts = []; this.rings = []; this.beams = []; this.bolts = []; this.shake = 0; }
  burst(x, y, color, n = 8, speed = 220, size = 5) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.35 + Math.random() * 0.85);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.5 + Math.random() * 0.35, age: 0, color, r: size * (0.5 + Math.random()), star: Math.random() < 0.35, rot: Math.random() * 6 });
    }
  }
  ring(x, y, color, max = 90, life = 0.45) { this.rings.push({ x, y, color, max, life, age: 0 }); }
  beam(x, y, w, h, color, life = 0.4) { this.beams.push({ x, y, w, h, color, life, age: 0 }); }
  bolt(x1, y1, x2, y2, color = '#fff6a0', life = 0.35) {
    const pts = [[x1, y1]]; const n = 6;
    for (let i = 1; i < n; i++) { const t = i / n; pts.push([x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26, y1 + (y2 - y1) * t + (Math.random() - 0.5) * 26]); }
    pts.push([x2, y2]); this.bolts.push({ pts, color, life, age: 0 });
  }
  text(x, y, str, color = '#fff', size = 22, life = 0.9) { this.texts.push({ x, y, str, color, size, life, age: 0 }); }
  addShake(v) { this.shake = Math.min(14, this.shake + v); }
  clear() { this.parts.length = 0; this.texts.length = 0; this.rings.length = 0; this.beams.length = 0; this.bolts.length = 0; this.shake = 0; }
  update(dt) {
    const f = (arr, fn) => { for (let i = arr.length - 1; i >= 0; i--) { const o = arr[i]; o.age += dt; if (o.age >= o.life) arr.splice(i, 1); else if (fn) fn(o); } };
    f(this.parts, p => { p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 6; });
    f(this.texts, t => { t.y -= 38 * dt; });
    f(this.rings); f(this.beams); f(this.bolts);
    this.shake = Math.max(0, this.shake - dt * 30);
  }
  draw(ctx) {
    for (const r of this.rings) {
      const k = r.age / r.life; ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.color; ctx.lineWidth = 6 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.max * k, 0, 6.2832); ctx.stroke();
    }
    for (const b of this.beams) {
      const k = b.age / b.life; ctx.globalAlpha = (1 - k) * 0.85; ctx.fillStyle = b.color;
      const hh = b.h * (1 - k * 0.6), ww = b.w * (1 - k * 0.6);
      ctx.fillRect(b.x + (b.w - ww) / 2, b.y + (b.h - hh) / 2, ww, hh);
    }
    for (const b of this.bolts) {
      const k = b.age / b.life; ctx.globalAlpha = 1 - k; ctx.strokeStyle = b.color; ctx.lineWidth = 5 * (1 - k) + 1.5; ctx.shadowColor = b.color; ctx.shadowBlur = 12;
      ctx.beginPath(); b.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.shadowBlur = 0;
    }
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life); ctx.fillStyle = p.color;
      if (p.star) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? p.r * 0.45 : p.r * 1.3; const a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const k = t.age / t.life; ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.font = `900 ${Math.round(t.size * (1 + Math.sin(Math.min(1, k * 4) * 3.14) * 0.25))}px system-ui,sans-serif`;
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(90,20,90,.85)'; ctx.strokeText(t.str, t.x, t.y);
      ctx.fillStyle = t.color; ctx.fillText(t.str, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
