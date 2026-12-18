// DOĞU / BATI MAHALLELERİ: şehrin iki yanındaki boş arazi artık oynanan mahalle.
//  · şehir caddeleri (Ankara Cd. … D-100 … Sahil Bulvarı) dışarı uzar, yeni dikey caddelerle ızgara olur (trafik ağına bağlı)
//  · şehre yakın bloklar apartman, uzaklaştıkça bahçeli müstakil evler; doğuda D-100 kenarında sanayi; birer park
//  · iki dere (beton kanal, köprülerle geçilir) ve sahil boyunca baştan başa MARMARAY viyadüğü (çift hat, katener)
// Geometri birleşik (az çizim çağrısı), tekrar edenler InstancedMesh. Birimler metre, +X doğu, +Z güney.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { XS, ZS, hW, SEA, COAST, E5, OUT_X, U } from './world.js';
import { plantTrees } from './trees.js';

const SW = 5;
const COLS = [540, 720, 900, 1080];                 // yeni dikey caddeler (|x|)
const RIVER = { 1: 810, '-1': -630 };               // dere ekseni (x)
const RIVER_W = 16, RAIL_Z = 372, RAIL_Y = 9.8;   // tabliye altı 8.5 m: sahildeki 8 m'lik lamba direklerinin üstünden geçer
const PAL = [0xe2d6bd, 0xd2bd98, 0xece4d4, 0xc4ad90, 0xdcbfa2, 0xb4bdb0, 0xcfd4d8, 0xe6d2b8, 0xc29a7a, 0xd8cbaa, 0xe0b496, 0xa9b9c0, 0xf0e8dc];
const ROOF = [0xa8492f, 0xb5563a, 0x9c3f2a, 0xbd6446, 0x8f3a28, 0x6e7378];

function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function facadeTex(house) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let fy = 0; fy < 2; fy++) for (let fx = 0; fx < 2; fx++) {
    const x = fx * 64, y = fy * 64;
    g.fillStyle = '#dedede'; g.fillRect(x, y + 52, 64, 5);
    if (house && (fx + fy) % 2) continue;                                   // müstakil evde pencereler seyrek
    g.fillStyle = (fx + fy) % 2 ? '#3d4852' : '#46525c'; g.fillRect(x + 16, y + 12, 32, 30);
    g.fillStyle = '#7b858c'; g.fillRect(x + 31, y + 12, 2, 30);
    if (!house) { g.fillStyle = '#cfcfcf'; g.fillRect(x + 8, y + 42, 48, 3); g.fillStyle = '#9a9a9a'; for (let k = 0; k < 6; k++) g.fillRect(x + 9 + k * 8, y + 36, 1.5, 7); }   // balkon korkuluğu
    else { g.fillStyle = '#6b4a34'; g.fillRect(x + 12, y + 12, 4, 30); g.fillRect(x + 48, y + 12, 4, 30); }                // panjur
    g.fillStyle = '#f2f2f2'; g.fillRect(x + 13, y + 42, 38, 3);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function noise(size, base, amp, seed) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), r = mulberry(seed);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * size / 10; i++) { const v = (r() - 0.5) * amp; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`; g.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildSuburbs(G, scene) {
  const W = G.world, r = mulberry(4471), root = new THREE.Group(); root.name = 'suburbs';
  const col = new THREE.Color();
  // birleşik geometri kovaları: anahtar → parça listesi (her taraf kuzey/güney yarısı ayrı: görüş dışı kalan yarı çizilmez)
  const B = {};
  const bucket = (k) => (B[k] || (B[k] = []));
  const tint = (g, hex, j = 0.07, shadeTop = 1) => {
    col.set(hex).offsetHSL(0, (r() - 0.5) * j, (r() - 0.5) * j * 1.2);
    const n = g.attributes.normal, a = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) { const k = n.getY(i) > 0.5 ? shadeTop : 1; a[i * 3] = col.r * k; a[i * 3 + 1] = col.g * k; a[i * 3 + 2] = col.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  };
  // metre ölçekli UV'li kutu (cephe dokusu 6 m'de bir tekrar: 2 pencere × 2 kat)
  const box = (x0, x1, z0, z1, y0, y1, hex, key, o = {}) => {
    const w = x1 - x0, d = z1 - z0, h = y1 - y0, g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const uv = g.attributes.uv, n = g.attributes.normal, T = o.tile || 6;
    for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const sx = ay > 0.5 ? 0 : ax > 0.5 ? d : w; uv.setXY(i, uv.getX(i) * sx / T, ay > 0.5 ? 0.02 : uv.getY(i) * h / T + (o.v0 || 0)); }
    bucket(key).push(tint(g, hex, o.j ?? 0.07, o.top ?? 0.6)); return g;
  };
  // beşik çatı: mahya uzun kenar boyunca, 40 cm saçak
  const tri = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); e.translate(0, 0, -0.5); e.clearGroups(); return e.index ? e.toNonIndexed() : e; })();
  const roof = (x0, x1, z0, z1, y, rh, hex, key) => {
    const w = x1 - x0, d = z1 - z0, g = tri.clone();
    if (w >= d) { g.scale(d + 0.8, rh, w + 0.8); g.rotateY(Math.PI / 2); } else g.scale(w + 0.8, rh, d + 0.8);
    g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    bucket(key).push(tint(g, hex, 0.05, 1));
  };
  const flat = (x0, x1, z0, z1, y, hex, key) => {   // zemin kaplaması (çim, asfalt, beton)
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).toNonIndexed(); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 8, uv.getY(i) * (z1 - z0) / 8);
    bucket(key).push(tint(g, hex, 0.04, 1));
  };
  const half = (z) => (z < E5 ? ':n' : ':s');
  const trees = [], lamps = [], dashes = [];
  const RV = (s) => RIVER[s];
  const inRiver = (s, x0, x1, pad = 0) => { const rx = RV(s); return x1 > rx - RIVER_W / 2 - SW - pad && x0 < rx + RIVER_W / 2 + SW + pad; };

  // ---------------- yol ağı: şehrin kenar düğümlerinden dışarı ----------------
  const NX = XS.length, newEdges = [];
  const node = (x, z) => { const id = W.nodes.length, n = { id, i: -2, j: -2, x, z, adj: [], sub: true }; W.nodes.push(n); return n; };
  const link = (A, Bn, w) => { const e = { a: A.id, b: Bn.id, w, len: Math.hypot(Bn.x - A.x, Bn.z - A.z), sub: true }; W.edges.push(e); A.adj.push(Bn.id); Bn.adj.push(A.id); newEdges.push(e); };
  const grid = { 1: [], '-1': [] };
  for (const s of [1, -1]) {
    const rows = ZS.map((z, j) => {
      const edgeNode = W.nodes[j * NX + (s > 0 ? NX - 1 : 0)];
      const ns = COLS.map((cx) => node(s * cx, z));
      link(edgeNode, ns[0], hW(j));
      for (let c = 1; c < ns.length; c++) link(ns[c - 1], ns[c], hW(j));
      return ns;
    });
    for (let j = 1; j < rows.length; j++) for (let c = 0; c < COLS.length; c++) link(rows[j - 1][c], rows[j][c], 14);
    grid[s] = rows;
  }

  // yol görseli: asfalt şerit + kaldırım bordürü + orta çizgi + sokak lambası
  const roadMat = new THREE.MeshStandardMaterial({ map: noise(256, '#34353a', 26, 11), roughness: 0.62, metalness: 0.05, color: 0xbdbdbd });
  const roadG = [], curbG = [];
  const strip = (x0, z0, x1, z1, w, y) => {
    const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 8, uv.getY(k) * len / 8);
    g.rotateY(Math.atan2(x1 - x0, z1 - z0)); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return g;
  };
  for (const e of newEdges) {
    const A = W.nodes[e.a], Bn = W.nodes[e.b], horiz = Math.abs(A.z - Bn.z) < 1;
    const L = horiz ? Math.abs(Bn.x - A.x) : Math.abs(Bn.z - A.z);
    // yol şeridi: kavşaklar arası (şehir ucundaki düğümde şehrin kendi kavşağına girmez)
    const [P0, P1] = horiz ? (A.x < Bn.x ? [A, Bn] : [Bn, A]) : (A.z < Bn.z ? [A, Bn] : [Bn, A]);
    const wOf = (n) => (horiz ? 14 : hW(ZS.indexOf(n.z)));          // o düğümdeki dik yolun genişliği
    const a0 = (horiz ? P0.x : P0.z) + wOf(P0) / 2, a1 = (horiz ? P1.x : P1.z) - wOf(P1) / 2;
    if (horiz) roadG.push(strip(a0, A.z, a1, A.z, e.w, 0.004)); else roadG.push(strip(A.x, a0, A.x, a1, e.w, 0.004));
    for (const sd of [-1, 1]) {   // bordür (yolun iki yanı) — kavşaklarda kesilir
      const off = (e.w / 2 + 0.1) * sd, len = a1 - a0 - 2, mid = (a0 + a1) / 2; if (len <= 1) continue;
      const g = horiz ? new THREE.BoxGeometry(len, 0.16, 0.22) : new THREE.BoxGeometry(0.22, 0.16, len);
      g.translate(horiz ? mid : A.x + off, 0.08, horiz ? A.z + off : mid); curbG.push(g);
    }
    // orta çizgi (kesik) ve lambalar
    const dx = (Bn.x - A.x) / L, dz = (Bn.z - A.z) / L;
    for (let t = 12; t < L - 12; t += 7) dashes.push([A.x + dx * t, A.z + dz * t, horiz ? Math.PI / 2 : 0, e.w >= 30 ? 0xf0bc1a : 0xe4e4df]);
    for (let t = 15; t < L - 10; t += 34) { const sd = ((t / 34) | 0) % 2 ? 1 : -1, ox = horiz ? 0 : sd * (e.w / 2 + 1.2), oz = horiz ? sd * (e.w / 2 + 1.2) : 0;
      const lx = A.x + dx * t + ox, lz = A.z + dz * t + oz;
      if (RV(Math.sign(lx)) != null && Math.abs(lx - RV(Math.sign(lx))) < RIVER_W / 2 + 2) continue;
      lamps.push([lx, lz, horiz ? (sd > 0 ? Math.PI : 0) : (sd > 0 ? -Math.PI / 2 : Math.PI / 2)]); }
  }
  // kavşak karesi
  for (const s of [1, -1]) for (const [j, row] of grid[s].entries()) for (const n of row) roadG.push(strip(n.x - 7, n.z, n.x + 7, n.z, hW(j), 0.004));
  { const m = new THREE.Mesh(mergeGeometries(roadG), roadMat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); root.add(m); }
  { const m = new THREE.Mesh(mergeGeometries(curbG), new THREE.MeshStandardMaterial({ color: 0x9c9b96, roughness: 0.8 })); m.receiveShadow = true; root.add(m); }

  // ---------------- dereler: beton kanal, zeminde gerçek boşluk (zemin parçası atılır) ----------------
  const holes = [];
  const RZ0 = -418, RZ1 = SEA + 0.5;
  const crossings = ZS.map((z, j) => [z - hW(j) / 2 - SW, z + hW(j) / 2 + SW]);
  const concrete = 0xa7a49c;
  for (const s of [1, -1]) {
    const rx = RV(s), a = rx - RIVER_W / 2, b = rx + RIVER_W / 2;
    holes.push(new THREE.Vector4(a, b, RZ0, RZ1));
    // kanal duvarları (iç yüz) ve taban
    box(a - 0.6, a, RZ0, RZ1, -3.2, 0.02, concrete, 'conc', { j: 0.02, top: 1 });
    box(b, b + 0.6, RZ0, RZ1, -3.2, 0.02, concrete, 'conc', { j: 0.02, top: 1 });
    box(a, b, RZ0 - 0.6, RZ0, -3.2, 0.02, concrete, 'conc', { j: 0.02 });                       // kuzey başlık duvarı
    box(rx - 2.2, rx + 2.2, RZ0 - 0.01, RZ0 + 0.01, -2.6, -0.6, 0x1b1d1f, 'conc', { j: 0 });     // menfez ağzı
    flat(a, b, RZ0, RZ1, -3.1, 0x5a5650, 'conc');
    // köprüler (cadde geçişleri) ve korkuluklar; aralarda dere boyunca 1.1 m korkuluk + çarpışma
    let z = RZ0;
    const spans = crossings.map(([c0, c1]) => [c0, c1]).filter(([c0]) => c0 < RZ1);
    for (const [c0, c1] of spans) {
      if (c0 > z) seg(z, c0);
      box(a - 0.6, b + 0.6, c0, c1, -1.1, -0.01, 0x8f8c85, 'conc', { j: 0.02 });               // tabliye (yolun altı)
      for (const zz of [c0 + 0.25, c1 - 0.25]) { box(a - 0.6, b + 0.6, zz - 0.25, zz + 0.25, 0, 1.05, 0xb9b6ae, 'conc', { j: 0.02 }); W.addBox(a - 0.6, b + 0.6, zz - 0.25, zz + 0.25, 1.05, 0, 'wall'); }
      z = c1;
    }
    if (z < RZ1) seg(z, RZ1 - 1);
    function seg(z0, z1) {
      if (z1 - z0 < 0.5) return;
      for (const xx of [a - 0.3, b + 0.3]) { box(xx - 0.15, xx + 0.15, z0, z1, 0.02, 0.18, 0xb9b6ae, 'conc', { j: 0.01 }); W.addBox(xx - 0.3, xx + 0.3, z0, z1, 1.1, 0, 'wall'); }
      for (let t = z0 + 1; t < z1; t += 2.2) for (const xx of [a - 0.3, b + 0.3]) box(xx - 0.03, xx + 0.03, t - 0.03, t + 0.03, 0.18, 1.05, 0x4c5257, 'rail', { j: 0, tile: 2 });
      for (const xx of [a - 0.3, b + 0.3]) box(xx - 0.04, xx + 0.04, z0, z1, 1.0, 1.08, 0x4c5257, 'rail', { j: 0, tile: 2 });
      W.addBox(a, b, z0, z1, 4, -3.2, 'sea');                                                  // kanal içi: girilmez
    }
  }
  // su: koyu yeşil-kahve, yavaş akış
  const waterTex = noise(128, '#2c4a48', 40, 5); waterTex.repeat.set(1, 1);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x5a7a74, map: waterTex, roughness: 0.12, metalness: 0.25 });
  { const wg = []; for (const s of [1, -1]) { const rx = RV(s), g = new THREE.PlaneGeometry(RIVER_W, RZ1 - RZ0).rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * (RZ1 - RZ0) / 8); g.translate(rx, -2.2, (RZ0 + RZ1) / 2); wg.push(g); }
    const wm = new THREE.Mesh(mergeGeometries(wg), waterMat); wm.receiveShadow = true; wm.userData.noAO = true; root.add(wm); }
  // zemin: dere boşluklarında piksel atılır (zemin tek büyük düzlem)
  W.group.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.parameters || o.geometry.parameters.width !== 3000) return;
    const m = o.material.clone(); m.userData.holes = holes;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uHoles = { value: holes };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSubW;').replace('#include <project_vertex>', '#include <project_vertex>\nvSubW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSubW;\nuniform vec4 uHoles[2];')
        .replace('void main() {', 'void main() {\n  for (int i = 0; i < 2; i++) { vec4 h = uHoles[i]; if (vSubW.x > h.x && vSubW.x < h.y && vSubW.z > h.z && vSubW.z < h.w) discard; }');
    };
    m.customProgramCacheKey = () => 'subHoles'; o.material = m;
  });

  // ---------------- bloklar: apartman / müstakil / sanayi / park ----------------
  const blockType = (s, c, j) => {
    if (s > 0 && c === 1 && j === 1) return 'park';
    if (s < 0 && c === 3 && j === 1) return 'park';
    if (s > 0 && c >= 3 && (j === 3 || j === 4)) return 'ind';
    if (c === 0) return 'apt';
    if (c === 1) return j >= 3 ? 'apt' : 'mix';
    return 'house';
  };
  const blocks = [];
  const parks = [];
  // |x| uzayında blok aralıkları: c=0 şehrin dış halka binalarının (|x| 374–420) dışından başlar, son sütun sınıra kadar
  const span = (c) => [c === 0 ? 426 : COLS[c - 1] + 7 + SW, c === COLS.length ? OUT_X - 2 : COLS[c] - 7 - SW];
  const toX = (s, lo, hi) => (s > 0 ? [lo, hi] : [-hi, -lo]);
  for (const s of [1, -1]) {
    // kuzey şeridi (Ankara Cd. uzantısının kuzeyi): tek sıra müstakil ev
    for (let c = 1; c <= COLS.length; c++) { const [xa, xb] = toX(s, ...span(c)), z1 = ZS[0] - hW(0) / 2 - SW; houseBand(s, xa, xb, z1 - 24, z1, 1); }
    for (let j = 0; j < ZS.length - 1; j++) for (let c = 0; c <= COLS.length; c++) {
      const [xA, xB] = toX(s, ...span(c));
      const z0 = ZS[j] + hW(j) / 2 + SW, z1 = ZS[j + 1] - hW(j + 1) / 2 - SW;
      const t = blockType(s, c, j);
      const rx = RV(s), parts = inRiver(s, xA, xB) ? [[xA, rx - RIVER_W / 2 - 0.6 - SW], [rx + RIVER_W / 2 + 0.6 + SW, xB]] : [[xA, xB]];
      for (const [p0, p1] of parts) {
        if (p1 - p0 < 12) continue;
        blocks.push({ x0: p0 - 2.5, x1: p1 + 2.5, z0: z0 - 2.5, z1: z1 + 2.5, cx: (p0 + p1) / 2, cz: (z0 + z1) / 2, sub: true });
        if (t === 'park') parks.push([p0, p1, z0, z1]);
        fillBlock(s, t, p0, p1, z0, z1, j);
      }
    }
  }
  W.blocks.push(...blocks);

  function fillBlock(s, t, x0, x1, z0, z1, j) {
    const D = z1 - z0;
    if (t === 'park') {
      flat(x0, x1, z0, z1, 0.012, 0x4f7a3a, 'grass');
      flat((x0 + x1) / 2 - 2, (x0 + x1) / 2 + 2, z0, z1, 0.016, 0xa59a86, 'pave');
      flat(x0, x1, (z0 + z1) / 2 - 2, (z0 + z1) / 2 + 2, 0.016, 0xa59a86, 'pave');
      for (let k = 0; k < (x1 - x0) * D / 260; k++) { const x = x0 + 4 + r() * (x1 - x0 - 8), z = z0 + 4 + r() * (D - 8); if (Math.abs(x - (x0 + x1) / 2) < 4 || Math.abs(z - (z0 + z1) / 2) < 4) continue; tree(x, z, 1 + r() * 0.5); }
      return;
    }
    if (t === 'ind') {   // sanayi: büyük depo/atölye, beton saha, tel örgü yok (açık saha)
      flat(x0, x1, z0, z1, 0.01, 0x77746d, 'pave');
      let x = x0 + 4;
      while (x < x1 - 25) {
        const w = Math.min(x1 - 4 - x, 30 + r() * 26), dz = D - 22, za = z0 + 10, h = 8 + r() * 5;
        const hex = [0xc9ccce, 0xb8bcc0, 0xd8d2c4, 0x9fa8ad][(r() * 4) | 0];
        box(x, x + w, za, za + dz, 0, h, hex, 'ind' + half(za), { j: 0.03, tile: 9, v0: 0.5 });
        roof(x, x + w, za, za + dz, h, 1.6, 0x8a9096, 'roof' + half(za));
        W.addBox(x, x + w, za, za + dz, h + 1.6, 0, 'bld');
        x += w + 10 + r() * 6;
      }
      return;
    }
    const apt = t === 'apt' || (t === 'mix' && r() < 0.5);
    if (apt) {
      // apartman: iki cadde cephesinde sıra bloklar, ortada otopark/bahçe
      flat(x0, x1, z0, z1, 0.01, 0x6f6c66, 'pave');
      flat(x0 + 4, x1 - 4, z0 + 20, z1 - 20, 0.014, 0x56743f, 'grass');
      for (const [za, zb] of [[z0 + 2, z0 + 2 + 14 + r() * 4], [z1 - 2 - 14 - r() * 4, z1 - 2]]) {
        let x = x0 + 2;
        while (x < x1 - 12) {
          const w = Math.min(x1 - 2 - x, 15 + r() * 12), fl = (t === 'apt' ? 5 : 3) + ((r() * 4) | 0), h = fl * 3 + 1;
          box(x, x + w, za, zb, 0, h, PAL[(r() * PAL.length) | 0], 'apt' + half(za), { v0: 0.66 });
          if (r() < 0.55) roof(x, x + w, za, zb, h, 2.2, ROOF[(r() * 5) | 0], 'roof' + half(za));
          else box(x + 0.3, x + w - 0.3, za + 0.3, zb - 0.3, h, h + 0.8, 0xb9b4aa, 'apt' + half(za), { j: 0.02 });   // teras parapeti
          W.addBox(x, x + w, za, zb, h + 2, 0, 'bld');
          x += w + 3 + r() * 4;
        }
      }
      for (let k = 0; k < (x1 - x0) / 14; k++) tree(x0 + 6 + r() * (x1 - x0 - 12), (z0 + z1) / 2 + (r() - 0.5) * (D - 46), 0.9 + r() * 0.4);
      return;
    }
    // müstakil: cadde cepheli iki sıra + derinse ortadan sokak ve iki sıra daha
    if (D >= 80) {
      const zm = (z0 + z1) / 2;
      flat(x0, x1, zm - 3.5, zm + 3.5, 0.007, 0x404145, 'lane');
      houseBand(s, x0, x1, z0, z0 + 22, -1);
      houseBand(s, x0, x1, zm - 3.5 - 21, zm - 3.5, 1);
      houseBand(s, x0, x1, zm + 3.5, zm + 3.5 + 21, -1);
      houseBand(s, x0, x1, z1 - 22, z1, 1);
      flat(x0, x1, z0 + 22, zm - 24.5, 0.012, 0x5b7d3f, 'grass'); flat(x0, x1, zm + 24.5, z1 - 22, 0.012, 0x5b7d3f, 'grass');
    } else {
      houseBand(s, x0, x1, z0, z0 + D / 2, -1);
      houseBand(s, x0, x1, z0 + D / 2, z1, 1);
    }
  }
  // bir sıra bahçeli ev: front = -1 → ön cephe kuzeyde (z0), +1 → güneyde (z1)
  function houseBand(s, x0, x1, z0, z1, front) {
    let x = x0;
    while (x1 - x >= 10) {
      let pw = 15 + r() * 8; if (x1 - (x + pw) < 10) pw = x1 - x;   // artan dar parça son parsele katılır
      if (!inRiver(s, x, x + pw)) parcel(x, x + pw, z0, z1, front);
      x += pw;
    }
  }
  function parcel(x0, x1, z0, z1, front) {
    flat(x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2, 0.012, 0x5f8442, 'grass');
    const fz = front < 0 ? z0 : z1, back = front < 0 ? z1 : z0, dir = -front;   // dir: önden arkaya
    const hw = Math.min(x1 - x0 - 5, 15), hd = 8.5 + r() * 3.5, set = 4.5 + r() * 1.5;
    const hx0 = (x0 + x1) / 2 - hw / 2 + (r() - 0.5) * 1.2, hx1 = hx0 + hw;
    const za = fz + dir * set, zb = za + dir * hd, hz0 = Math.min(za, zb), hz1 = Math.max(za, zb);
    const fl = r() < 0.18 ? 1 : r() < 0.7 ? 2 : 3, h = fl * 3 + 0.4;
    box(hx0, hx1, hz0, hz1, 0, h, PAL[(r() * PAL.length) | 0], 'house' + half(hz0), { v0: 0.6 });
    box(hx0 - 0.05, hx1 + 0.05, hz0 - 0.05, hz1 + 0.05, 0, 0.5, 0x8f8a80, 'house' + half(hz0), { j: 0.02 });   // subasman
    roof(hx0, hx1, hz0, hz1, h, 1.8 + r() * 0.8, ROOF[(r() * ROOF.length) | 0], 'roof' + half(hz0));
    W.addBox(hx0, hx1, hz0, hz1, h + 2.2, 0, 'bld');
    // ön bahçe duvarı (ortasında kapı boşluğu)
    const wz = fz - dir * 0.15, xm = (x0 + x1) / 2 + (r() - 0.5) * 4, wh = 1.0 + r() * 0.3, wc = [0xd8d2c4, 0xc9b9a0, 0xbfc3c4][(r() * 3) | 0];
    for (const [a, b] of [[x0 + 0.3, xm - 1.3], [xm + 1.3, x1 - 0.3]]) if (b - a > 0.6) { box(a, b, wz - 0.15, wz + 0.15, 0, wh, wc, 'wall' + half(wz), { j: 0.02, tile: 3 }); W.addBox(a, b, wz - 0.15, wz + 0.15, wh, 0, 'wall'); }
    box(xm - 1.2, xm + 1.2, Math.min(fz, za), Math.max(fz, za), 0.013, 0.03, 0x9a9184, 'wall' + half(wz), { j: 0.03, tile: 3 });   // kapıdan eve yürüyüş yolu
    // arka bahçede ağaç
    if (r() < 0.8) tree(x0 + 2 + r() * (x1 - x0 - 4), back - dir * (1.8 + r() * 2), 0.8 + r() * 0.5);
  }
  function tree(x, z, s) { trees.push([x, z, s]); W.addBox(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 3, 0, 'tree'); }

  // ---------------- MARMARAY viyadüğü: sahil bulvarının deniz tarafında, baştan başa ----------------
  {
    const X0 = -OUT_X + 4, X1 = OUT_X - 4, zc = RAIL_Z, y = RAIL_Y;
    box(X0, X1, zc - 4.6, zc + 4.6, y - 1.3, y, 0xb2afa8, 'conc', { j: 0.01, tile: 8 });                 // tabliye
    for (const sd of [-1, 1]) box(X0, X1, zc + sd * 4.6 - 0.15, zc + sd * 4.6 + 0.15, y, y + 1.1, 0xc2bfb8, 'conc', { j: 0.01, tile: 8 });   // yan parapet
    box(X0, X1, zc - 4.2, zc + 4.2, y, y + 0.25, 0x77706a, 'ballast', { j: 0.03, tile: 4 });             // balast
    const piers = [[-74, -42], [146, 170]];
    for (let x = X0 + 10; x < X1 - 5; x += 32) {
      if (piers.some(([a, b]) => x > a - 3 && x < b + 3)) continue;
      if (Object.values(RIVER).some((rx) => Math.abs(x - rx) < RIVER_W / 2 + 2)) continue;
      box(x - 0.7, x + 0.7, zc - 0.7, zc + 0.7, 0, y - 1.3, 0xa9a69e, 'conc', { j: 0.01, tile: 8 });
      box(x - 0.9, x + 0.9, zc - 3.6, zc + 3.6, y - 2.1, y - 1.3, 0xa9a69e, 'conc', { j: 0.01, tile: 8 });   // başlık kirişi
      W.addBox(x - 0.7, x + 0.7, zc - 0.7, zc + 0.7, y - 1.3, 0, 'wall');
    }
    W.addBox(X0, X1, zc - 4.6, zc + 4.6, 2.4, y - 1.3, 'deck');   // tabliye (helikopter / paraşüt için)
    // raylar (iki hat), traversler (instanced), katener direkleri ve teller
    const steel = new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: 0.35, metalness: 0.85 }), rg = [];
    for (const tz of [zc - 2, zc + 2]) for (const o of [-0.72, 0.72]) rg.push(new THREE.BoxGeometry(X1 - X0, 0.16, 0.08).translate((X0 + X1) / 2, y + 0.33, tz + o));
    const cat = [];
    for (let x = X0 + 6; x < X1; x += 48) {
      for (const sd of [-1, 1]) cat.push(new THREE.BoxGeometry(0.22, 6.2, 0.22).translate(x, y + 3.1, zc + sd * 4.3));
      cat.push(new THREE.BoxGeometry(0.14, 0.14, 8.6).translate(x, y + 5.9, zc));
    }
    for (const tz of [zc - 2, zc + 2]) { cat.push(new THREE.BoxGeometry(X1 - X0, 0.03, 0.03).translate((X0 + X1) / 2, y + 5.5, tz)); cat.push(new THREE.BoxGeometry(X1 - X0, 0.025, 0.025).translate((X0 + X1) / 2, y + 5.95, tz)); }
    const rm = new THREE.Mesh(mergeGeometries(rg), steel); root.add(rm);
    const cm = new THREE.Mesh(mergeGeometries(cat), new THREE.MeshStandardMaterial({ color: 0x4f5458, roughness: 0.5, metalness: 0.6 })); cm.castShadow = true; root.add(cm);
    const n = Math.floor((X1 - X0) / 0.65) * 2, sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.14, 2.5), new THREE.MeshStandardMaterial({ color: 0x8a857c, roughness: 0.9 }), n);
    const M = new THREE.Matrix4(); let k = 0;
    for (const tz of [zc - 2, zc + 2]) for (let x = X0 + 0.4; x < X1 && k < n; x += 0.65) { M.makeTranslation(x, y + 0.27, tz); sl.setMatrixAt(k++, M); }
    sl.count = k; root.add(sl);
  }

  // ---------------- birleşik meshler ----------------
  const fT = facadeTex(false), hT = facadeTex(true);
  const mats = {
    apt: new THREE.MeshStandardMaterial({ map: fT, vertexColors: true, roughness: 0.86 }),
    house: new THREE.MeshStandardMaterial({ map: hT, vertexColors: true, roughness: 0.88 }),
    ind: new THREE.MeshStandardMaterial({ map: noise(64, '#dcdcdc', 30, 3), vertexColors: true, roughness: 0.6, metalness: 0.3 }),
    roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    wall: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    conc: new THREE.MeshStandardMaterial({ map: noise(128, '#d0d0d0', 30, 8), vertexColors: true, roughness: 0.9 }),
    ballast: new THREE.MeshStandardMaterial({ map: noise(128, '#bbbbbb', 90, 9), vertexColors: true, roughness: 1 }),
    rail: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.7 }),
    grass: new THREE.MeshStandardMaterial({ map: noise(128, '#b8c8a8', 60, 21), vertexColors: true, roughness: 1 }),
    pave: new THREE.MeshStandardMaterial({ map: noise(128, '#cfcfcf', 40, 22), vertexColors: true, roughness: 0.9 }),
    lane: new THREE.MeshStandardMaterial({ map: noise(128, '#bdbdbd', 30, 23), vertexColors: true, roughness: 0.7 }),
  };
  for (const [k, list] of Object.entries(B)) {
    if (!list.length) continue;
    const base = k.split(':')[0], mat = mats[base] || mats.wall;
    for (const g of list) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }
    const geo = mergeGeometries(list); list.forEach((g) => g.dispose());
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true;
    m.castShadow = /^(apt|house|ind|roof|conc)/.test(k);
    if (base === 'grass' || base === 'pave' || base === 'lane') { m.castShadow = false; }
    m.matrixAutoUpdate = false; m.updateMatrix(); root.add(m);
  }
  // ağaçlar
  if (trees.length) plantTrees(root, trees.map(([x, z, s]) => [x, 0, z, s * 0.85, null]), U, mulberry(777));
  // yol çizgileri
  if (dashes.length) {
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0x111111 }), dashes.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
    dashes.forEach(([x, z, ry, hex], i) => { M.compose(P.set(x, 0.02, z), Q.setFromAxisAngle(Y, ry), S1); im.setMatrixAt(i, M); im.setColorAt(i, c.set(hex)); });
    im.receiveShadow = true; root.add(im);
  }
  // sokak lambaları: direk + kol + armatür + zemin ışık havuzu (gece)
  const lampMats = [];
  if (lamps.length) {
    const dark = new THREE.MeshStandardMaterial({ color: 0x5f656b, roughness: 0.5, metalness: 0.7 });
    const head = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
    const poolMat = new THREE.MeshBasicMaterial({ map: radial(), color: 0xffb46a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.5 });
    const parts = [[new THREE.CylinderGeometry(0.08, 0.12, 7.5, 6).translate(0, 3.75, 0), dark], [new THREE.BoxGeometry(0.08, 0.08, 1.8).translate(0, 7.4, 0.9), dark], [new THREE.BoxGeometry(0.35, 0.1, 0.7).translate(0, 7.32, 1.7), head], [new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2).translate(0, 0.03, 1.7), poolMat]];
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
    for (const [g, m] of parts) {
      const im = new THREE.InstancedMesh(g, m, lamps.length);
      lamps.forEach(([x, z, ry], i) => { M.compose(P.set(x, 0, z), Q.setFromAxisAngle(Y, ry), S1); im.setMatrixAt(i, M); });
      im.castShadow = m === dark; if (m === poolMat) { im.userData.noAO = true; lampMats.push(im); } root.add(im);
    }
    lamps.forEach(([x, z]) => W.addBox(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 7, 0, 'lamp'));
  }
  function radial() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

  root.updateMatrixWorld(true); scene.add(root);

  // ---------------- bölge adları ----------------
  const zn = W.zoneName;
  W.zoneName = (x, z) => {
    if (Math.abs(x) > 430 && z < SEA - 6) {
      if (Math.abs(x - (RV(Math.sign(x)) || 9e9)) < 14) return x > 0 ? 'DEĞİRMEN DERESİ' : 'KAVAKLI DERE';
      if (x > 0) return z > 240 ? 'GÜZELYALI' : x > 900 && z > 0 && z < 240 ? 'AYDINLI SANAYİ' : z < -120 ? 'ŞEYHLİ' : 'ÇAMÇEŞME';
      return z > 240 ? 'YUNUS · KARTAL' : z < -120 ? 'YAKACIK' : 'SOĞANLIK';
    }
    return zn(x, z);
  };
  const sn = W.streetName;
  if (sn) W.streetName = (x, z) => {
    if (Math.abs(x) <= 430) return sn(x, z);
    const RN = ['ANKARA CD.', 'HUKUKÇULAR CD.', 'KUZEY SK.', 'ZÜMRÜT CD.', 'D-100 KARAYOLU', 'TEVFİK İLERİ CD.', 'SAHİL BULVARI'];
    for (let j = 0; j < ZS.length; j++) if (Math.abs(z - ZS[j]) < hW(j) / 2 + 3) return RN[j];
    return null;
  };

  // ---------------- harita (büyük + küçük harita statik katmanı) ----------------
  if (G.mapLayer) G.mapLayer((g, MS, MO) => {
    const P = (v) => (v + MO) * MS;
    for (const s of [1, -1]) { const x0 = s > 0 ? 426 : -OUT_X, x1 = s > 0 ? OUT_X : -426; g.fillStyle = '#30332f'; g.fillRect(P(x0), P(-420), (x1 - x0) * MS, (SEA + 420) * MS); }
    for (const b of W.colliders) {
      if (!(b.tag === 'bld' || b.tag === 'wall') || Math.abs(b.x0 + b.x1) / 2 < 426 || b.z0 < -430 || b.z1 > SEA) continue;
      g.fillStyle = b.tag === 'wall' ? '#3a3d3a' : (b.y1 > 12 ? '#45474c' : '#4a4642'); g.fillRect(P(b.x0), P(b.z0), Math.max(1, (b.x1 - b.x0) * MS), Math.max(1, (b.z1 - b.z0) * MS));
    }
    // parklar
    g.fillStyle = '#34503a'; for (const [a, b, c, d] of parks) g.fillRect(P(a), P(c), (b - a) * MS, (d - c) * MS);
    // dereler
    g.fillStyle = '#2b6a86'; for (const s of [1, -1]) g.fillRect(P(RV(s) - RIVER_W / 2), P(RZ0), RIVER_W * MS, (RZ1 - RZ0) * MS);
    // yollar
    for (const e of newEdges) { const A = W.nodes[e.a], Bn = W.nodes[e.b]; g.lineWidth = e.w * MS; g.strokeStyle = e.w >= 30 ? '#8c7a46' : '#5a5d62'; g.beginPath(); g.moveTo(P(A.x), P(A.z)); g.lineTo(P(Bn.x), P(Bn.z)); g.stroke(); }
    // Marmaray
    g.strokeStyle = '#d0d0d0'; g.lineWidth = 3; g.beginPath(); g.moveTo(P(-OUT_X), P(RAIL_Z)); g.lineTo(P(OUT_X), P(RAIL_Z)); g.stroke();
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 1.4; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(P(-OUT_X), P(RAIL_Z)); g.lineTo(P(OUT_X), P(RAIL_Z)); g.stroke(); g.setLineDash([]);
    // adlar
    g.textAlign = 'center'; g.font = 'bold 13px Rajdhani, sans-serif'; g.fillStyle = 'rgba(235,235,235,0.38)';
    for (const [n, x, z] of [['GÜZELYALI', 760, 300], ['ÇAMÇEŞME', 640, 0], ['ŞEYHLİ', 760, -300], ['AYDINLI SANAYİ', 1000, 120], ['YUNUS · KARTAL', -760, 300], ['SOĞANLIK', -760, 0], ['YAKACIK', -760, -300]]) g.fillText(n, P(x), P(z));
    g.font = 'bold 10px Rajdhani, sans-serif'; g.fillStyle = '#7fc8e8';
    g.save(); g.translate(P(RV(1)) - 4, P(-80)); g.rotate(-Math.PI / 2); g.fillText('DEĞİRMEN DERESİ', 0, 0); g.restore();
    g.save(); g.translate(P(RV(-1)) - 4, P(-80)); g.rotate(-Math.PI / 2); g.fillText('KAVAKLI DERE', 0, 0); g.restore();
    g.fillStyle = '#e8e8e8'; g.fillText('MARMARAY', P(-560), P(RAIL_Z) - 5); g.fillText('MARMARAY', P(560), P(RAIL_Z) - 5);
    g.textAlign = 'left';
  });

  // Marmaray treni: viyadükte iki yönde, ~2.5 dakikada bir; 10 vagon, beyaz gövde, kırmızı bant
  const TR = [];
  {
    const body = new THREE.MeshStandardMaterial({ color: 0xe9ecee, roughness: 0.4, metalness: 0.3 });
    const band = new THREE.MeshStandardMaterial({ color: 0xb8232b, roughness: 0.5 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x1b2630, roughness: 0.1, metalness: 0.6, emissive: 0x2a2f2a, emissiveIntensity: 0 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.7 });
    const CAR = 22, NC = 10;
    for (const dir of [1, -1]) {
      const g = new THREE.Group();
      for (let i = 0; i < NC; i++) {
        const c = new THREE.Group(); c.position.x = -i * (CAR + 0.6) * dir;
        const b = new THREE.Mesh(new THREE.BoxGeometry(CAR, 3.2, 2.9), body); b.position.y = 2.15; b.castShadow = true; c.add(b);
        const rf = new THREE.Mesh(new THREE.BoxGeometry(CAR - 0.4, 0.35, 2.5), body); rf.position.y = 3.9; c.add(rf);
        for (const sd of [-1, 1]) {
          const w = new THREE.Mesh(new THREE.BoxGeometry(CAR - 1.2, 1.0, 0.04), glass); w.position.set(0, 2.55, sd * 1.47); c.add(w);
          const st = new THREE.Mesh(new THREE.BoxGeometry(CAR - 0.2, 0.28, 0.04), band); st.position.set(0, 1.75, sd * 1.47); c.add(st);
        }
        const bg = new THREE.Mesh(new THREE.BoxGeometry(CAR - 2, 0.6, 2.4), dark); bg.position.y = 0.3; c.add(bg);
        if (i === 0) { const n = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.8, 2.8), band); n.position.set(dir * (CAR / 2 + 0.5), 2.0, 0); c.add(n); const fw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 2.2), glass); fw.position.set(dir * (CAR / 2 + 1.22), 2.7, 0); c.add(fw); }
        g.add(c);
      }
      g.position.set(1e5, RAIL_Y + 0.33, RAIL_Z + (dir > 0 ? 2 : -2)); g.visible = false; root.add(g);
      TR.push({ g, dir, x: 0, on: false, wait: dir > 0 ? 20 : 95, glass, snd: false, len: NC * (CAR + 0.6) });
    }
  }
  const trainUpd = (dt, night) => {
    const cp = G.camera.position;
    for (const T of TR) {
      if (!T.on) { if ((T.wait -= dt) <= 0) { T.on = true; T.x = -T.dir * (OUT_X + 40); T.snd = false; T.g.visible = true; } else continue; }
      T.x += T.dir * 24 * dt; T.g.position.x = T.x;
      T.glass.emissiveIntensity = night > 0.35 ? 1.2 : 0;
      const mid = T.x - T.dir * T.len / 2, d = Math.hypot(mid - cp.x, T.g.position.z - cp.z);
      if (!T.snd && d < 260 && Math.sign(cp.x - mid) === T.dir) { T.snd = true; G.audio && G.audio.sample && G.audio.sample('train_pass', new THREE.Vector3(cp.x - T.dir * 30, RAIL_Y, T.g.position.z), 0.8, 1, 200); }
      if (T.dir * (T.x - T.dir * T.len) > OUT_X + 40) { T.on = false; T.g.visible = false; T.wait = 120 + Math.random() * 60; }
    }
  };
  let ft = 0;
  return {
    root, count: blocks.length, trains: TR,
    update(dt) {
      ft += dt; waterTex.offset.y = -ft * 0.05;
      const night = U.uNight ? U.uNight.value : 1;
      for (const im of lampMats) im.visible = night > 0.35;
      trainUpd(dt, night);
    },
  };
}
