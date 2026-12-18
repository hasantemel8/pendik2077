// Klasik Osmanlı üslubunda mahalle camisi (genel üslup; belirli bir gerçek yapının kopyası değil).
// Ana gövde 30×30 m (merkez yerel 0,0; ön/avlu tarafı +z). Kesme taş duvarlar, iki sıra sivri kemerli pencere,
// pencereli kasnak + kurşun kubbe, köşe kubbeleri ve ağırlık kuleleri, sütunlu-kubbeli son cemaat yeri, taç kapı,
// iki şerefeli minareler, alemler. Gece: pencereler sıcak ışık yayar (U.uNight).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './util.js';

const rng = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

// sivri kemer yolu (canvas)
function archPath(g, x, yBot, w, hRect, hArch) {
  g.beginPath(); g.moveTo(x - w / 2, yBot); g.lineTo(x - w / 2, yBot - hRect);
  g.quadraticCurveTo(x - w / 2, yBot - hRect - hArch * 0.75, x, yBot - hRect - hArch);
  g.quadraticCurveTo(x + w / 2, yBot - hRect - hArch * 0.75, x + w / 2, yBot - hRect);
  g.lineTo(x + w / 2, yBot); g.closePath();
}
function ashlar(g, W, H, ppm, r, base = [214, 204, 182]) {
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, W, H);
  const rowH = 0.45 * ppm;
  for (let y = 0, row = 0; y < H; y += rowH, row++) {
    let x = -(row % 2) * 0.6 * ppm;
    while (x < W) {
      const bw = (0.9 + r() * 0.7) * ppm, j = (r() - 0.5) * 16;
      g.fillStyle = `rgb(${base[0] + j},${base[1] + j},${base[2] + j * 0.8})`; g.fillRect(x, y, bw, rowH);
      g.fillStyle = 'rgba(90,80,64,0.35)'; g.fillRect(x, y, bw, 1.2); g.fillRect(x, y, 1.2, rowH);   // derz
      x += bw;
    }
  }
  // yağmur izi / eskime: alttan yukarı hafif koyulaşma
  const gr = g.createLinearGradient(0, H, 0, H * 0.6); gr.addColorStop(0, 'rgba(70,60,45,0.22)'); gr.addColorStop(1, 'rgba(70,60,45,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
// pencere camı + şebeke (lattice); em: gece ışığı katmanı
function glass(g, em) {
  if (em) { g.fillStyle = '#ffcf8a'; g.fill(); g.strokeStyle = 'rgba(40,24,8,0.85)'; }
  else { const gr = g.createLinearGradient(0, 0, 0, 40); g.fillStyle = '#26303a'; g.fill(); g.strokeStyle = 'rgba(170,175,170,0.55)'; }
}
function lattice(g, x, y0, y1, w, s) {
  g.save(); g.clip(); g.lineWidth = 1.1;
  for (let a = x - w; a < x + w; a += s) { g.beginPath(); g.moveTo(a, y0); g.lineTo(a + (y0 - y1), y1); g.stroke(); g.beginPath(); g.moveTo(a, y1); g.lineTo(a + (y0 - y1), y0); g.stroke(); }
  g.restore();
}

// ---------- doku: ana duvar (30 m × 12 m) ----------
function wallTex(em) {
  const r = rng(77), W = 1024, ppm = W / 30, H = Math.round(12 * ppm);
  return canvasTex(W, H, (g) => {
    if (em) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } else ashlar(g, W, H, ppm, r);
    const Y = (m) => H - m * ppm;
    if (!em) {
      // kaide, kat silmesi, saçak (boyalı gölge; asıl çıkıntılar geometri)
      g.fillStyle = 'rgba(60,50,38,0.25)'; g.fillRect(0, Y(0.9), W, 0.9 * ppm);
      g.fillStyle = '#e9e1cf'; g.fillRect(0, Y(6.15), W, 0.3 * ppm);
      g.fillStyle = 'rgba(50,40,30,0.3)'; g.fillRect(0, Y(5.85), W, 2);
    }
    for (let b = 0; b < 5; b++) {
      const x = (3 + b * 6) * ppm;
      // alt sıra: dikdörtgen pencere + mermer söve + sivri kemerli alınlık
      const w1 = 1.7 * ppm;
      if (!em) { g.fillStyle = '#efe8d8'; g.fillRect(x - w1 / 2 - 0.22 * ppm, Y(4.05), w1 + 0.44 * ppm, 2.85 * ppm); archPath(g, x, Y(4.05), w1 + 0.44 * ppm, 0, 1.35 * ppm); g.fill(); }
      g.beginPath(); g.rect(x - w1 / 2, Y(3.85), w1, 2.45 * ppm); glass(g, em); lattice(g, x, Y(3.85), Y(1.4), w1, 9);
      if (!em) {   // alınlık: koyu çini zemin + açık bordür (yazı bandı izlenimi)
        archPath(g, x, Y(4.15), w1, 0, 1.1 * ppm); g.fillStyle = '#2f5a6a'; g.fill();
        g.fillStyle = 'rgba(235,225,200,0.75)'; for (let k = 0; k < 7; k++) g.fillRect(x - w1 * 0.32 + k * w1 * 0.1, Y(4.55) - (k % 2) * 4, w1 * 0.06, 3);
        // pencere içi derinlik gölgesi
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - w1 / 2, Y(3.85), w1, 4); g.fillRect(x - w1 / 2, Y(3.85), 4, 2.45 * ppm);
      }
      // üst sıra: sivri kemerli pencere
      const w2 = 1.45 * ppm;
      if (!em) { g.fillStyle = '#efe8d8'; archPath(g, x, Y(6.65), w2 + 0.4 * ppm, 2.1 * ppm, 1.2 * ppm); g.fill(); }
      archPath(g, x, Y(6.85), w2, 1.95 * ppm, 0.95 * ppm); glass(g, em); lattice(g, x, Y(9.8), Y(6.85), w2, 8);
      if (!em) { archPath(g, x, Y(6.85), w2, 1.95 * ppm, 0.95 * ppm); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.stroke(); }
    }
    // üstte küçük yuvarlak pencereler (iki bay arasına)
    for (let b = 0; b < 4; b++) {
      const x = (6 + b * 6) * ppm; g.beginPath(); g.arc(x, Y(10.4), 0.42 * ppm, 0, 6.28);
      if (!em) { g.fillStyle = '#efe8d8'; g.beginPath(); g.arc(x, Y(10.4), 0.58 * ppm, 0, 6.28); g.fill(); g.beginPath(); g.arc(x, Y(10.4), 0.42 * ppm, 0, 6.28); }
      glass(g, em);
    }
  }, { aniso: 8 });
}
// ---------- doku: kasnak (çevre ~66 m, yükseklik 3.6 m, 16 pencere) ----------
function drumTex(em) {
  const r = rng(91), W = 2048, H = 112, ppm = H / 3.6;
  return canvasTex(W, H, (g) => {
    if (em) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } else ashlar(g, W, H, ppm, r);
    for (let k = 0; k < 16; k++) {
      const x = (k + 0.5) * W / 16, w = 1.25 * ppm;
      if (!em) { g.fillStyle = '#efe8d8'; archPath(g, x, H - 0.25 * ppm, w + 0.35 * ppm, 1.55 * ppm, 0.95 * ppm); g.fill(); }
      archPath(g, x, H - 0.38 * ppm, w, 1.45 * ppm, 0.8 * ppm); glass(g, em); lattice(g, x, H - 2.65 * ppm, H - 0.38 * ppm, w, 7);
    }
  });
}
// ---------- doku: kurşun kubbe (dikişli) ----------
function leadTex() {
  const r = rng(13);
  return canvasTex(512, 256, (g, W, H) => {
    g.fillStyle = '#8d979d'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,70,75' : '200,205,205'},${0.04 + r() * 0.06})`; g.fillRect(r() * W, r() * H, 4 + r() * 30, 2 + r() * 10); }
    g.strokeStyle = 'rgba(55,62,66,0.75)'; g.lineWidth = 2;
    for (let k = 0; k < 32; k++) { const x = k * W / 32; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }   // kurşun levha dikişleri
    for (let k = 1; k < 6; k++) { g.strokeStyle = 'rgba(55,62,66,0.35)'; g.beginPath(); g.moveTo(0, k * H / 6); g.lineTo(W, k * H / 6); g.stroke(); }
  });
}
function balusterTex() {
  return canvasTex(256, 64, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.fillStyle = '#e8e0cc';
    g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8);
    for (let k = 0; k < 8; k++) { const x = k * W / 8; g.fillRect(x + 4, 0, 5, H); g.beginPath(); g.ellipse(x + 18, H / 2, 6, 18, 0, 0, 6.28); g.fill(); g.fillRect(x + 15, 0, 6, H); }   // taş korkuluk dilimleri
  }, { srgb: true });
}

function nightGlow(m, U, k = 1.6) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = U.uNight;
    sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance *= smoothstep(0.25, 0.7, uNight) * ${k.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => 'mosqueGlow' + k;
}

// sivri kemerli açıklıklı duvar (ExtrudeGeometry): w genişlik, h yükseklik, n kemer
function arcade(w, h, n, aw, ah, ar, depth) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n), p = new THREE.Path();
    p.moveTo(x - aw / 2, 0); p.lineTo(x - aw / 2, ah);
    p.quadraticCurveTo(x - aw / 2, ah + ar * 0.75, x, ah + ar); p.quadraticCurveTo(x + aw / 2, ah + ar * 0.75, x + aw / 2, ah);
    p.lineTo(x + aw / 2, 0); p.closePath(); s.holes.push(p);
  }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -depth / 2);
}
// sütun: kaide + gövde + mukarnas başlık (lathe)
function columnGeo(h) {
  // kare kaide + hafif daralan düz gövde + bilezik + kare başlık
  const parts = [
    new THREE.BoxGeometry(0.78, 0.4, 0.78).translate(0, 0.2, 0),
    new THREE.CylinderGeometry(0.34, 0.38, 0.22, 16).translate(0, 0.51, 0),
    new THREE.CylinderGeometry(0.27, 0.31, h - 1.35, 16).translate(0, 0.62 + (h - 1.35) / 2, 0),
    new THREE.CylinderGeometry(0.31, 0.31, 0.12, 16).translate(0, h - 0.67, 0),
    new THREE.CylinderGeometry(0.42, 0.29, 0.38, 16).translate(0, h - 0.42, 0),
    new THREE.BoxGeometry(0.86, 0.22, 0.86).translate(0, h - 0.12, 0),
  ];
  return mergeGeometries(parts);
}
function alem(mat, s = 1) {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.5, 8).translate(0, 0.75, 0), mat); g.add(rod);
  for (const [y, rr] of [[0.35, 0.2], [0.8, 0.16], [1.15, 0.12]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(rr, 12, 8), mat); b.position.y = y; g.add(b); }
  const cr = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.065, 8, 24, Math.PI * 1.45), mat); cr.position.y = 1.75; cr.rotation.z = -Math.PI / 2 + Math.PI * 0.275 - Math.PI / 2 + Math.PI; g.add(cr);
  g.scale.setScalar(s); return g;
}

// m: grup (merkez = cami merkezi, zemin y=0). addBox(x0,x1,z0,z1,h,y0,tag) dünya koordinatında.
export function buildMosque(m, cx, cz, U, addBox) {
  const stoneMap = wallTex(false), stoneEm = wallTex(true);
  const wallMat = new THREE.MeshStandardMaterial({ map: stoneMap, emissiveMap: stoneEm, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.78 }); nightGlow(wallMat, U);
  const drumMat = new THREE.MeshStandardMaterial({ map: drumTex(false), emissiveMap: drumTex(true), emissive: 0xffffff, roughness: 0.78 }); nightGlow(drumMat, U, 1.3);
  const stone = new THREE.MeshStandardMaterial({ color: 0xd8cfbb, roughness: 0.72 });
  const marble = new THREE.MeshStandardMaterial({ color: 0xece6d8, roughness: 0.45 });
  const LT = leadTex(); const lead = new THREE.MeshStandardMaterial({ map: LT, color: 0xffffff, roughness: 0.48, metalness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a842, roughness: 0.28, metalness: 0.95 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d2328, roughness: 0.6 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3720, roughness: 0.65 });
  const tile = new THREE.MeshStandardMaterial({ color: 0x2f5a6a, roughness: 0.4 });
  const add = (geo, mat, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; m.add(o); return o; };

  // --- ana gövde: 4 duvar (dokulu), çatı döşemesi ---
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a);
    add(new THREE.PlaneGeometry(30, 12), wallMat, nx * 15.01, 6, nz * 15.01, a);
  }
  add(new THREE.BoxGeometry(29.9, 12, 29.9), stone, 0, 6, 0);
  // kaide (subasman), kat silmesi, saçak: çevre çıkıntıları
  const ring = (y, h, out, mat) => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; add(new THREE.BoxGeometry(30 + out * 2, h, out * 2), mat, Math.sin(a) * 15, y, Math.cos(a) * 15, a); } };
  ring(0.45, 0.9, 0.25, stone); ring(6.15, 0.25, 0.12, marble); ring(11.75, 0.5, 0.35, marble); ring(12.15, 0.3, 0.5, stone);
  // köşe payandaları (köşeleri kalın gösterir)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(1.4, 12.4, 1.4), stone, sx * 14.75, 6.2, sz * 14.75);
  add(new THREE.BoxGeometry(30.6, 0.5, 30.6), lead, 0, 12.3, 0);   // düz çatı (kurşun)

  // --- kasnak: 16 kenar, pencereli; 16 payanda ---
  const DR = 10.6;
  add(new THREE.CylinderGeometry(DR + 1.2, DR + 1.6, 1.2, 16), stone, 0, 13.1, 0);
  add(new THREE.CylinderGeometry(DR, DR, 3.6, 16, 1, true), drumMat, 0, 15.5, 0).rotation.y = Math.PI / 16;
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; const b = add(new THREE.BoxGeometry(0.7, 3.4, 1.4), stone, Math.sin(a) * (DR + 0.5), 15.3, Math.cos(a) * (DR + 0.5), a); b.scale.z = 1; }
  add(new THREE.CylinderGeometry(DR + 0.45, DR + 0.45, 0.45, 32), marble, 0, 17.45, 0);   // kubbe eteği silmesi
  // --- ana kubbe ---
  add(new THREE.SphereGeometry(DR, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), lead, 0, 17.6, 0);
  add(new THREE.CylinderGeometry(0.9, 1.1, 0.5, 16), lead, 0, 17.6 + DR, 0);
  const a0 = alem(gold, 1.6); a0.position.set(0, 17.85 + DR, 0); m.add(a0);

  // --- köşe kubbeleri: sekizgen kasnak + kubbe + alem ---
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 10.6, z = sz * 10.6;
    add(new THREE.CylinderGeometry(3.6, 3.8, 1.8, 8), drumMat, x, 13.3, z).rotation.y = Math.PI / 8;
    add(new THREE.SphereGeometry(3.6, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), lead, x, 14.2, z);
    const al = alem(gold, 0.7); al.position.set(x, 17.7, z); m.add(al);
  }
  // --- ağırlık kuleleri: köşelerde fenerli küçük kuleler ---
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 14.2, z = sz * 14.2;
    add(new THREE.CylinderGeometry(0.95, 1.05, 3.4, 8), stone, x, 14.1, z);
    add(new THREE.CylinderGeometry(0.7, 0.7, 1.3, 8, 1, true), dark, x, 15.6, z);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; add(new THREE.BoxGeometry(0.16, 1.3, 0.16), stone, x + Math.sin(a) * 0.78, 15.6, z + Math.cos(a) * 0.78); }
    add(new THREE.ConeGeometry(1.05, 1.7, 8), lead, x, 17.1, z);
    const al = alem(gold, 0.45); al.position.set(x, 17.9, z); m.add(al);
  }

  // --- son cemaat yeri (revak): ön (+z) tarafta 5 kemer, 6 sütun, 5 küçük kubbe ---
  const PZ0 = 15, PD = 6.4, PW = 26, PH = 7.4;
  add(new THREE.BoxGeometry(PW + 1, 0.35, PD + 1), marble, 0, 0.17, PZ0 + PD / 2);   // sekisi
  const front = add(arcade(PW, PH, 5, 3.6, 3.9, 2.0, 0.7), stone, 0, 0.35, PZ0 + PD);
  for (const sx of [-1, 1]) add(arcade(PD, PH, 1, 3.4, 3.9, 1.9, 0.7), stone, sx * (PW / 2), 0.35, PZ0 + PD / 2, Math.PI / 2);
  add(new THREE.BoxGeometry(PW + 0.8, 0.5, PD + 0.8), marble, 0, PH + 0.6, PZ0 + PD / 2);   // saçak silmesi
  add(new THREE.BoxGeometry(PW + 0.4, 0.4, PD + 0.4), lead, 0, PH + 1.0, PZ0 + PD / 2);
  const colG = columnGeo(PH - 0.2);
  for (let i = 0; i <= 5; i++) { const x = -PW / 2 + i * (PW / 5); add(colG, marble, x, 0.35, PZ0 + PD + 0.55); addBox(cx + x - 0.5, cx + x + 0.5, cz + PZ0 + PD + 0.05, cz + PZ0 + PD + 1.05, PH, 0); }
  for (let i = 0; i < 5; i++) {
    const x = -PW / 2 + (i + 0.5) * (PW / 5), z = PZ0 + PD / 2;
    add(new THREE.CylinderGeometry(2.25, 2.35, 0.9, 12), stone, x, PH + 1.55, z);
    add(new THREE.SphereGeometry(2.25, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), lead, x, PH + 2.0, z);
    const al = alem(gold, 0.5); al.position.set(x, PH + 4.25, z); m.add(al);
  }
  // revak tavanı (alttan bakınca koyu ahşap), içte çini pano bandı
  const ceil = add(new THREE.PlaneGeometry(PW, PD), wood, 0, PH + 0.34, PZ0 + PD / 2); ceil.rotation.x = Math.PI / 2;

  // --- taç kapı: çıkıntılı mermer portal, mukarnaslı niş izlenimi, ahşap kapı ---
  add(new THREE.BoxGeometry(6.2, 10.6, 0.7), marble, 0, 5.3, 15.3);
  { const s = new THREE.Shape(); const w = 4.2, hr = 6.4, ha = 2.6; s.moveTo(-w / 2, 0); s.lineTo(-w / 2, hr); s.quadraticCurveTo(-w / 2, hr + ha * 0.75, 0, hr + ha); s.quadraticCurveTo(w / 2, hr + ha * 0.75, w / 2, hr); s.lineTo(w / 2, 0);
    const niche = add(new THREE.ShapeGeometry(s, 10), new THREE.MeshStandardMaterial({ color: 0xb9ae96, roughness: 0.8 }), 0, 0.35, 15.67);
    // mukarnas: nişin üstünde kademeli küçük çıkıntılar
    for (let row = 0; row < 4; row++) for (let k = -3 + row; k <= 3 - row; k++) add(new THREE.BoxGeometry(0.5, 0.36, 0.25 + row * 0.08), marble, k * 0.55, 6.6 + row * 0.55, 15.75);
  }
  add(new THREE.BoxGeometry(2.4, 3.9, 0.18), wood, 0, 2.3, 15.75);
  for (const dx of [-0.6, 0.6]) for (const y of [1.2, 2.4, 3.5]) add(new THREE.BoxGeometry(0.9, 0.85, 0.05), new THREE.MeshStandardMaterial({ color: 0x6d4428, roughness: 0.6 }), dx, y, 15.86);
  add(new THREE.BoxGeometry(3.6, 0.6, 0.06), tile, 0, 4.85, 15.69);   // kapı üstü kitabe
  { const kit = canvasTex(256, 48, (g, W, H) => { g.fillStyle = '#1f4656'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e8d9a8'; g.lineWidth = 2; g.strokeRect(3, 3, W - 6, H - 6); g.fillStyle = '#e8d9a8'; g.font = 'bold 22px serif'; g.textAlign = 'center'; g.fillText('MAHALLE CAMİİ', W / 2, 32); });
    add(new THREE.PlaneGeometry(3.4, 0.6), new THREE.MeshStandardMaterial({ map: kit, roughness: 0.5 }), 0, 4.85, 15.73); }

  // --- minareler: ön köşelerde (±17, 15) ---
  const bal = balusterTex(); const balMat = new THREE.MeshStandardMaterial({ map: bal, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 });
  bal.wrapS = THREE.RepeatWrapping; bal.repeat.set(6, 1);
  for (const dx of [-17, 17]) {
    const z = 15;
    add(new THREE.BoxGeometry(3.4, 5, 3.4), stone, dx, 2.5, z);                     // kürsü
    add(new THREE.BoxGeometry(3.7, 0.4, 3.7), marble, dx, 5.1, z);
    add(new THREE.CylinderGeometry(1.25, 1.75, 2.2, 12), stone, dx, 6.4, z);         // pabuç (geçiş)
    add(new THREE.CylinderGeometry(1.05, 1.2, 24, 12), stone, dx, 19.5, z);          // gövde
    // gövde boyunca ince yivler
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + Math.PI / 12; add(new THREE.BoxGeometry(0.08, 23.5, 0.08), marble, dx + Math.sin(a) * 1.12, 19.5, z + Math.cos(a) * 1.12, a); }
    for (const y of [31.5, 39]) {
      add(new THREE.CylinderGeometry(1.95, 1.05, 1.6, 12), marble, dx, y - 0.8, z);  // şerefe altı (mukarnas yerine kademeli konsol)
      add(new THREE.CylinderGeometry(2.0, 2.0, 0.25, 16), stone, dx, y + 0.1, z);
      add(new THREE.CylinderGeometry(1.95, 1.95, 1.0, 24, 1, true), balMat, dx, y + 0.7, z);   // korkuluk
      add(new THREE.CylinderGeometry(2.0, 2.0, 0.1, 24), marble, dx, y + 1.22, z);
    }
    add(new THREE.CylinderGeometry(0.98, 1.02, 7.0, 12), stone, dx, 35.25, z);       // iki şerefe arası
    add(new THREE.CylinderGeometry(0.85, 0.95, 4.2, 12), stone, dx, 41.4, z);        // petek
    add(new THREE.CylinderGeometry(1.15, 1.15, 0.35, 12), marble, dx, 43.6, z);
    add(new THREE.ConeGeometry(1.15, 7.5, 12), lead, dx, 47.5, z);                     // külah
    const al = alem(gold, 0.7); al.position.set(dx, 51.2, z); m.add(al);
    addBox(cx + dx - 1.7, cx + dx + 1.7, cz + z - 1.7, cz + z + 1.7, 44);
  }

  // --- avlu: büyük mermer/taş plaka döşeme (önde), kenar bordürü ---
  { const r = rng(55); const pav = canvasTex(1024, 1024, (g, W, H) => {
      g.fillStyle = '#b9b3a6'; g.fillRect(0, 0, W, H); const n = 14, c = W / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = (r() - 0.5) * 22; g.fillStyle = `rgb(${205 + v},${199 + v},${186 + v})`; g.fillRect(i * c + 1.5, j * c + 1.5, c - 3, c - 3);
        if (r() < 0.25) { g.fillStyle = 'rgba(90,85,75,0.12)'; g.fillRect(i * c + r() * c * 0.5, j * c + r() * c * 0.5, c * 0.4, c * 0.3); } }
      g.strokeStyle = '#8f887a'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
    });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(42, 30), new THREE.MeshStandardMaterial({ map: pav, color: 0xc4bfb4, roughness: 0.7, metalness: 0.02 }));
    pm.rotation.x = -Math.PI / 2; pm.position.set(0, 0.025, 15 + 15); pm.receiveShadow = true; m.add(pm);
    const pm2 = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), pm.material); pm2.rotation.x = -Math.PI / 2; pm2.position.set(0, 0.022, 0); m.add(pm2);   // gövde çevresi
  }
  m.traverse((o) => { if (o.isMesh) { o.castShadow = o.geometry.type !== 'PlaneGeometry' || o.rotation.x === 0; o.receiveShadow = true; } });
  return { serefeY: [31.6, 39.1] };
}
