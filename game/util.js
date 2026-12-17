// Ortak yardımcılar: tohumlu rastgele, kanvas dokuları, örnekleme kiti.
import * as THREE from 'three';

export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
export const R = rng(2077);
export const rand = (a, b) => a + (b - a) * R();
export const pick = (arr) => arr[Math.floor(R() * arr.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }

export function canvasTex(w, h, draw, { srgb = true, repeat = null, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = aniso;
  return t;
}

const _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export function place(x, y, z, angle = 0, sx = 1, sy = 1, sz = 1) {
  _q.setFromAxisAngle(UP, angle);
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
}

export class Kit {
  constructor() { this.parts = new Map(); }
  def(name, geometry, material, opts = {}) { if (!this.parts.has(name)) this.parts.set(name, { geometry, material, mats: [], colors: [], opts }); return this; }
  add(name, matrix, color) { const p = this.parts.get(name); p.mats.push(matrix); if (color) p.colors.push(color); }
  build(group) {
    const out = {};
    for (const [name, p] of this.parts) {
      if (!p.mats.length) continue;
      const m = new THREE.InstancedMesh(p.geometry, p.material, p.mats.length);
      p.mats.forEach((mm, i) => m.setMatrixAt(i, mm));
      if (p.colors.length === p.mats.length) p.colors.forEach((c, i) => m.setColorAt(i, c));
      m.castShadow = !!p.opts.cast; m.receiveShadow = p.opts.receive !== false;
      m.name = name; m.computeBoundingSphere(); group.add(m); out[name] = m;
    }
    return out;
  }
}

// gürültü dokusu (asfalt, beton)
export function noiseTex(size, base, spread, { repeat = [1, 1], specks = 0.6, cracks = 0 } = {}) {
  const r = rng(size * 7 + base.length);
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (r() - 0.5) * spread * (r() < specks ? 1 : 0.3);
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
    g.globalAlpha = 0.25;
    for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? '#000' : '#888'; g.beginPath(); g.arc(r() * w, r() * h, r() * w * 0.08, 0, 7); g.fill(); }
    g.globalAlpha = 0.5; g.strokeStyle = '#111';
    for (let i = 0; i < cracks; i++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
  }, { repeat });
}

export function radialTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

// neon tabela atlası: 4 sütun × 16 satır, hücre 512×128
export function signAtlas(list) {
  const CW = 512, CH = 128, COLS = 4, ROWS = 16;
  const uv = [];
  const tex = canvasTex(CW * COLS, CH * ROWS, (g) => {
    list.forEach((s, i) => {
      const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
      g.save(); g.translate(x, y);
      g.fillStyle = s.bg || 'rgba(8,6,18,1)'; g.fillRect(0, 0, CW, CH);
      g.strokeStyle = s.c; g.lineWidth = 6; g.shadowColor = s.c; g.shadowBlur = 18;
      g.strokeRect(10, 10, CW - 20, CH - 20);
      g.font = `800 ${s.size || 64}px Orbitron, 'Arial Black', sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = s.size || 64; g.font = `800 ${fs}px Orbitron, 'Arial Black', sans-serif`;
      while (g.measureText(s.t).width > CW - 50 && fs > 20) { fs -= 4; g.font = `800 ${fs}px Orbitron, 'Arial Black', sans-serif`; }
      g.fillStyle = '#fff'; g.shadowBlur = 24;
      for (let k = 0; k < 2; k++) g.fillText(s.t, CW / 2, CH / 2 + 3);
      g.fillStyle = s.c; g.shadowBlur = 6; g.globalAlpha = 0.55; g.fillText(s.t, CW / 2, CH / 2 + 3);
      g.restore();
      uv.push([(i % COLS) / COLS, 1 - (Math.floor(i / COLS) + 1) / ROWS, 1 / COLS, 1 / ROWS]);
    });
  }, { aniso: 4 });
  return { tex, uv };
}

// tek seferlik geniş tabela
export function wideSign(text, color, w = 2048, h = 160, font = 92, sub = null) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = 'rgba(4,8,16,1)'; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${font}px Orbitron, 'Arial Black', sans-serif`;
    let fs = font; while (g.measureText(text).width > w - 60 && fs > 20) { fs -= 4; g.font = `800 ${fs}px Orbitron, 'Arial Black', sans-serif`; }
    g.shadowColor = color; g.shadowBlur = 30; g.fillStyle = '#fff';
    g.fillText(text, w / 2, sub ? h * 0.4 : h / 2);
    g.fillStyle = color; g.globalAlpha = 0.5; g.fillText(text, w / 2, sub ? h * 0.4 : h / 2); g.globalAlpha = 1;
    if (sub) { g.font = `700 ${Math.round(fs * 0.42)}px Rajdhani, sans-serif`; g.fillStyle = color; g.shadowBlur = 12; g.fillText(sub, w / 2, h * 0.8); }
  }, { aniso: 8 });
}

// Fizyolojik sinüs ritmi (mV, yukarı +). Her vurum: P dalgası → PR aralığı → QRS → ST → T dalgası.
// PR ~0.16 s, QRS ~0.08 s, QT Bazett'e göre (QT ≈ 0.40·√RR). hr: dakikadaki atım.
export function ecgWave(t, hr = 75) {
  const rr = 60 / Math.max(30, Math.min(200, hr || 75)), s = ((t % rr) + rr) % rr;
  const g = (c, w, a) => a * Math.exp(-((s - c) * (s - c)) / (2 * w * w));
  const pr = Math.min(0.17, 0.12 + rr * 0.05), qrs = pr + 0.04, qt = 0.4 * Math.sqrt(rr);
  return g(0.06, 0.022, 0.14)                  // P
    + g(qrs - 0.022, 0.007, -0.1)              // Q
    + g(qrs, 0.009, 1.15)                      // R
    + g(qrs + 0.024, 0.009, -0.28)             // S
    + g(qrs - 0.02 + qt * 0.78, qt * 0.11, 0.3) // T
    + Math.sin(t * 1.7) * 0.012;               // hafif taban kayması
}
