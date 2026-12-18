// Günümüz Türkiye'si sokak dokusu: martılar, sokak kedileri, simitçi, çay bahçesi, midyeci, berber direği,
// sokak süsü bayraklar, meydanda Atatürk büstü. Hepsi kodla üretilir; tekrar edenler InstancedMesh (az draw call).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './util.js';
import { SEA, COAST } from './world.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...o });
const geo = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
const colorize = (g, c) => { const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const merged = (parts) => mergeGeometries(parts.map(([g, c]) => { const gg = g.index ? g.toNonIndexed() : g; gg.deleteAttribute('uv'); return colorize(gg, c); }));
function flagTex(w = 120, h = 80) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), G0 = h;
  x.fillStyle = '#e30a17'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(0.5 * G0, h / 2, 0.25 * G0, 0, 7); x.fill();
  x.fillStyle = '#e30a17'; x.beginPath(); x.arc(0.5625 * G0, h / 2, 0.2 * G0, 0, 7); x.fill();
  const sx = 1.02 * G0, R = 0.125 * G0; x.fillStyle = '#fff'; x.beginPath();
  for (let k = 0; k < 10; k++) { const a = Math.PI + k * Math.PI / 5, rr = k % 2 ? R * 0.382 : R; x.lineTo(sx + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); }
  x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function signTex(txt, bg, fg, w = 512, h = 128, font = 'bold 64px Arial') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createTurkiye(G) {
  const W = G.world, scene = G.scene, rnd = rng(1923), group = new THREE.Group(); group.name = 'turkiye'; scene.add(group);
  const probe = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const free = (x, z, r) => { probe.set(x, 0, z); return W.roadDist(x, z) > r * 0.6 + 0.4 && z < COAST - 3 && !W.collideCircle(probe, r, 0, 1.8); };
  // kaldırım noktaları (lamba 18+30k, sokak eşyası 33+30k → biz 25+30k ve 41+30k)
  const walk = [];
  for (const e of W.edges) {
    const a = W.nodes[e.a], b = W.nodes[e.b], _ll = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / _ll, dz = (b.z - a.z) / _ll, px = -dz, pz = dx;
    for (let s = 25; s < e.len - 12; s += 16) for (const sd of [-1, 1]) {
      const off = sd * (e.w / 2 + 2.4), x = a.x + dx * s + px * off, z = a.z + dz * s + pz * off;
      walk.push({ x, z, ry: Math.atan2(-px * sd, -pz * sd), e, s, sd, along: Math.abs(dx) > Math.abs(dz) });
    }
  }
  for (let i = walk.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [walk[i], walk[j]] = [walk[j], walk[i]]; }
  const take = (n, r, filt = () => true) => { const out = []; for (const w of walk) { if (out.length >= n) break; if (w.used || !filt(w) || !free(w.x, w.z, r)) continue; w.used = true; out.push(w); } return out; };
  const vcMat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.05, ...o });
  const instance = (g, mat, list, cast = true, fn) => {
    const im = new THREE.InstancedMesh(g, mat, Math.max(1, list.length)); im.castShadow = cast; im.receiveShadow = true;
    list.forEach((w, i) => { q.setFromAxisAngle(Y, w.ry); m4.compose(p3.set(w.x, w.y || 0, w.z), q, s3.set(1, 1, 1)); if (fn) fn(m4, w, i); im.setMatrixAt(i, m4); });
    im.count = list.length; group.add(im); return im;
  };
  const shops = [];   // E ile etkileşimli noktalar
  const flagU = { value: 0 };
  const life = { tables: [], simit: [], sets: [], stools: [] };

  /* ---------------- simitçi arabası ---------------- */
  {
    const simit = [];
    for (let k = 0; k < 14; k++) { const r = k < 8 ? 0.24 : 0.2, a = (k % 4) * 0.48 - 0.72, row = k < 8 ? 0 : 1; simit.push([geo(new THREE.TorusGeometry(0.085, 0.032, 6, 12), a * 0.55, 1.08 + row * 0.14, (k % 2 ? 0.12 : -0.12) * (row ? 0.6 : 1), Math.PI / 2), 0xb06a2a]); }
    const cart = merged([
      [geo(new THREE.BoxGeometry(1.25, 0.08, 0.7), 0, 0.92), 0xc81d25],
      [geo(new THREE.BoxGeometry(1.25, 0.7, 0.7), 0, 0.55), 0xc81d25],
      [geo(new THREE.BoxGeometry(1.27, 0.05, 0.72), 0, 0.22), 0x8a8f96],
      [geo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 14), 0.42, 0.24, 0.38, Math.PI / 2), 0x18181a],
      [geo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 14), -0.42, 0.24, 0.38, Math.PI / 2), 0x18181a],
      [geo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 14), 0.42, 0.24, -0.38, Math.PI / 2), 0x18181a],
      [geo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 14), -0.42, 0.24, -0.38, Math.PI / 2), 0x18181a],
      [geo(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), 0.75, 0.95, 0, 0, 0, 1.0), 0x9aa0a6],
      [geo(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 6), 0, 1.55, 0), 0xd8d8d8],
      [geo(new THREE.ConeGeometry(0.72, 0.28, 10, 1, true), 0, 2.15, 0), 0xc81d25],
      ...simit,
    ]);
    const glass = new THREE.Mesh(geo(new THREE.BoxGeometry(1.2, 0.42, 0.66), 0, 1.15), new THREE.MeshStandardMaterial({ color: 0xcfe8f0, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false }));
    const spots = take(12, 1.2);
    instance(cart, vcMat({ side: THREE.DoubleSide }), spots);
    instance(glass.geometry, glass.material, spots, false);
    const label = new THREE.MeshBasicMaterial({ map: signTex('TAZE SİMİT', '#c81d25', '#fff6e0') }), lg = new THREE.PlaneGeometry(1.1, 0.27);
    instance(lg, label, spots, false, (m, w) => { m.multiply(new THREE.Matrix4().makeTranslation(0, 0.6, 0.355)); });
    for (const w of spots) { W.addBox(w.x - 0.7, w.x + 0.7, w.z - 0.7, w.z + 0.7, 1.3, 0, 'prop'); shops.push({ x: w.x, z: w.z, r: 1.9, kind: 'simit' }); life.simit.push(w); }
  }

  /* ---------------- çay bahçesi (sahil + meydanlar) ---------------- */
  {
    const tbl = merged([
      [geo(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 16), 0, 0.62), 0xece8de],
      [geo(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), 0, 0.31), 0x6c6f74],
      [geo(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 10), 0, 0.015), 0x6c6f74],
      // ince belli çay bardakları + tabaklar
      ...[[0.14, 0.1], [-0.13, -0.08], [0.02, -0.18]].flatMap(([x, z]) => [
        [geo(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 10), x, 0.64, z), 0xd23a2c],
        [geo(new THREE.LatheGeometry([[0.018, 0], [0.026, 0.02], [0.016, 0.045], [0.03, 0.085]].map(([a, b]) => new THREE.Vector2(a, b)), 10), x, 0.645, z), 0x9a2a10],
      ]),
    ]);
    const stool = merged([
      [geo(new THREE.CylinderGeometry(0.17, 0.15, 0.04, 12), 0, 0.4), 0x2a62c4],
      ...[[0.1, 0.1], [-0.1, 0.1], [0.1, -0.1], [-0.1, -0.1]].map(([x, z]) => [geo(new THREE.CylinderGeometry(0.016, 0.02, 0.4, 5), x, 0.2, z), 0x2a62c4]),
    ]);
    const umb = merged([
      [geo(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 6), 0, 1.15), 0xdddddd],
      [geo(new THREE.ConeGeometry(1.35, 0.45, 8, 1, true), 0, 2.35), 0xe8e2d0],
    ]);
    const sets = [];
    // sahil şeridi: kıyı yolu ile deniz duvarı arasında boş alan ara
    const clear = (x, z) => free(x, z, 3.2) && [[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8], [4.2, 0]].every(([a, b]) => W.roadDist(x + a, z + b) > 0.6 && z + b < COAST - 9);
    for (let x = -330; x < 330 && sets.length < 6; x += 37) for (const z of [COAST - 13, COAST - 17, COAST - 21]) if (clear(x, z)) { sets.push({ x, z, ry: 0 }); break; }
    for (const w of walk) { if (sets.length >= 11) break; if (w.used || w.e.len <= 70) continue; const x = w.x - Math.sin(w.ry) * 1.5, z = w.z - Math.cos(w.ry) * 1.5; if (clear(x, z)) { w.used = true; sets.push({ x, z, ry: w.ry }); } }
    const tables = [], stools = [], umbs = [];
    for (const s of sets) {
      for (let k = 0; k < 4; k++) {
        const ox = (k % 2 ? 1.1 : -1.1) + (rnd() - 0.5) * 0.3, oz = (k < 2 ? 1.1 : -1.1) + (rnd() - 0.5) * 0.3;
        const tx = s.x + ox, tz = s.z + oz; tables.push({ x: tx, z: tz, ry: rnd() * 6 });
        for (let j = 0; j < 2 + (rnd() < 0.5 ? 1 : 0); j++) { const a = rnd() * 6.28; stools.push({ x: tx + Math.cos(a) * 0.55, z: tz + Math.sin(a) * 0.55, ry: a }); }
        if (k === 0 || k === 3) umbs.push({ x: tx, z: tz, ry: rnd() });
      }
      W.addBox(s.x - 2, s.x + 2, s.z - 2, s.z + 2, 0.7, 0, 'prop');
      shops.push({ x: s.x, z: s.z, r: 3.4, kind: 'cay' });
    }
    life.tables = tables; life.sets = sets;
    instance(tbl, vcMat(), tables); instance(stool, vcMat({ roughness: 0.4 }), stools, false);
    const um = instance(umb, vcMat({ side: THREE.DoubleSide }), umbs);
    // şemsiyelere kırmızı-beyaz dilim: örnek rengi
    umbs.forEach((u, i) => um.setColorAt(i, new THREE.Color(i % 2 ? 0xc81d25 : 0xf2efe6))); um.instanceColor.needsUpdate = true;
    // semaver (çay ocağı)
    const sem = merged([
      [geo(new THREE.CylinderGeometry(0.22, 0.26, 0.55, 14), 0, 1.25), 0xc9ccd0],
      [geo(new THREE.SphereGeometry(0.16, 12, 8), 0, 1.6), 0xc9ccd0],
      [geo(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 4), 0, 0.45, 0, 0, Math.PI / 4), 0x7a4f30],
      [geo(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 10), 0.12, 1.72, 0), 0xc4542a],
    ]);
    instance(sem, vcMat({ metalness: 0.6, roughness: 0.3 }), sets.map((s) => ({ x: s.x + 2.4, z: s.z, ry: 0 })));
    const cay = new THREE.MeshBasicMaterial({ map: signTex('ÇAY OCAĞI · TAVŞAN KANI', '#1b4f2a', '#f4e9c8', 512, 96, 'bold 40px Arial') });
    instance(new THREE.PlaneGeometry(1.8, 0.34), cay, sets.map((s) => ({ x: s.x + 2.4, z: s.z + 0.52, y: 2.1, ry: 0 })), false);
  }

  /* ---------------- midyeci (sahil) ---------------- */
  {
    const shells = []; for (let k = 0; k < 18; k++) shells.push([geo(new THREE.SphereGeometry(0.06, 6, 4), (k % 6) * 0.13 - 0.33, 0.95, Math.floor(k / 6) * 0.13 - 0.13, 0, k, 0, 1.4, 0.45, 0.8), 0x15161a]);
    for (let k = 0; k < 4; k++) shells.push([geo(new THREE.SphereGeometry(0.045, 8, 6), -0.42 + k * 0.28, 0.98, 0.3), 0xf2d92b]);
    const tray = merged([
      [geo(new THREE.CylinderGeometry(0.55, 0.5, 0.06, 18), 0, 0.92), 0xc9ccd0],
      [geo(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), 0.3, 0.45, 0.3, 0.25, 0, -0.25), 0x6b4a2e],
      [geo(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), -0.3, 0.45, 0.3, 0.25, 0, 0.25), 0x6b4a2e],
      [geo(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), 0, 0.45, -0.35, -0.3), 0x6b4a2e],
      ...shells,
    ]);
    const spots = [];
    for (let x = -300; x < 320 && spots.length < 5; x += 61) for (const z of [COAST - 6, COAST - 9]) if (free(x, z, 1)) { spots.push({ x, z, ry: 0 }); break; }
    instance(tray, vcMat({ roughness: 0.35 }), spots);
    for (const s of spots) { W.addBox(s.x - 0.55, s.x + 0.55, s.z - 0.55, s.z + 0.55, 1.0, 0, 'prop'); shops.push({ x: s.x, z: s.z, r: 1.8, kind: 'midye' }); }
  }

  /* ---------------- berber direği ---------------- */
  const barberTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 128);
    const cols = ['#d4141c', '#fff', '#1d3fb8', '#fff'];
    for (let k = -4; k < 12; k++) { x.fillStyle = cols[((k % 4) + 4) % 4]; x.beginPath(); x.moveTo(0, k * 16); x.lineTo(64, k * 16 - 32); x.lineTo(64, k * 16 - 16); x.lineTo(0, k * 16 + 16); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  {
    const spots = take(9, 0.5, (w) => w.e.len > 60).map((w) => { const bx = w.x - Math.sin(w.ry) * 1.4, bz = w.z - Math.cos(w.ry) * 1.4; return { ...w, x: bx, z: bz }; });
    const pole = new THREE.CylinderGeometry(0.1, 0.1, 0.8, 16, 1, true);
    instance(pole, new THREE.MeshStandardMaterial({ map: barberTex, emissive: 0xffffff, emissiveMap: barberTex, emissiveIntensity: 0.35, roughness: 0.2 }), spots.map((s) => ({ ...s, y: 2.2 })), false);
    instance(merged([[geo(new THREE.SphereGeometry(0.11, 10, 6), 0, 2.66), 0xd0d4d8], [geo(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), 0, 1.78), 0xd0d4d8], [geo(new THREE.BoxGeometry(0.05, 0.05, 0.3), 0, 2.2, 0.2), 0x9aa0a6]]), vcMat({ metalness: 0.8, roughness: 0.25 }), spots, false);
    const br = new THREE.MeshBasicMaterial({ map: signTex('ERKEK KUAFÖRÜ', '#101820', '#f2f2f2', 512, 96, 'bold 46px Arial') });
    instance(new THREE.PlaneGeometry(1.6, 0.3), br, spots.map((s) => ({ ...s, y: 3.1 })), false);
  }

  /* ---------------- sokak süsü: caddeye gerili bayrak dizileri ---------------- */
  {
    const tex = flagTex(), list = [];
    const big = W.edges.filter((e) => e.w >= 10 && e.len > 80).slice(0, 14);
    for (const e of big) {
      const a = W.nodes[e.a], b = W.nodes[e.b], _ll = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / _ll, dz = (b.z - a.z) / _ll, px = -dz, pz = dx;
      for (const s of [e.len * 0.33, e.len * 0.66]) {
        const cx = a.x + dx * s, cz = a.z + dz * s, half = e.w / 2 + 2.2, n = Math.round(half * 2 / 0.75);
        for (let k = 0; k <= n; k++) {
          const t = k / n, off = -half + t * half * 2, sag = 1.3 * (1 - (2 * t - 1) ** 2);
          list.push({ x: cx + px * off, z: cz + pz * off, y: 7.6 - sag, ry: Math.atan2(dx, dz) + Math.PI / 2, ph: rnd() * 6 });
        }
      }
    }
    const g = new THREE.PlaneGeometry(0.6, 0.4); g.translate(0, -0.2, 0);
    const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 });
    mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = flagU; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.3;\ntransformed.z += sin(uTime * 3.0 + ph) * 0.08 * (-position.y * 2.5);'); };
    const im = instance(g, mat, list, false); im.userData.noAO = true;
  }

  /* ---------------- Atatürk büstü (Pendik meydanı) ---------------- */
  {
    let spot = null;
    // kendi meydanında: Kaynarca Bölge Parkı'nın D-100'e bakan girişi (dükkân/tabela önüne asla konmaz)
    const cands = [[-60, 92], [-52, 92], [-68, 92], [-60, 84]];
    for (const [x, z] of cands) if (free(x, z, 2.6)) { spot = { x, z }; break; }
    if (!spot) spot = { x: -60, z: 92 };
    if (false) {   // büst kaldırıldı (kaba görünüyordu)
      const bronze = M(0x9a7444, { metalness: 0.8, roughness: 0.42 }), stone = M(0xd9d4c8, { roughness: 0.75 });
      const b = new THREE.Group(); b.position.set(spot.x, 0, spot.z);
      const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; b.add(o); return o; };
      add(new THREE.CylinderGeometry(6.5, 6.5, 0.06, 40), M(0xbfb7a6, { roughness: 0.85 }), 0, 0.03, 0);   // taş meydan zemini
      add(new THREE.BoxGeometry(3.2, 0.18, 3.2), stone, 0, 0.09, 0);
      add(new THREE.BoxGeometry(2.6, 0.3, 2.6), stone, 0, 0.33, 0);
      add(new THREE.BoxGeometry(1.1, 1.9, 1.1), stone, 0, 1.25, 0);
      add(new THREE.BoxGeometry(1.3, 0.12, 1.3), stone, 0, 2.26, 0);
      add(new THREE.CapsuleGeometry(0.34, 0.25, 6, 14), bronze, 0, 2.62, 0).scale.set(1.55, 0.75, 0.85);   // omuzlar/göğüs
      add(new THREE.CylinderGeometry(0.11, 0.13, 0.2, 10), bronze, 0, 2.98, 0.02);
      const head = add(new THREE.SphereGeometry(0.19, 18, 14), bronze, 0, 3.2, 0.03); head.scale.set(0.9, 1.12, 1.0);
      add(new THREE.BoxGeometry(0.36, 0.06, 0.06), bronze, 0, 3.27, 0.19);   // kaş çizgisi
      const pl = add(new THREE.PlaneGeometry(0.9, 0.32), new THREE.MeshStandardMaterial({ map: signTex('ATATÜRK · 1881–1938', '#2b2116', '#e8c977', 512, 160, 'bold 54px Georgia'), metalness: 0.6, roughness: 0.4 }), 0, 1.4, 0.556);
      pl.castShadow = false;
      // çevresinde çiçek tarhı (kırmızı-beyaz)
      const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 6, 4), M(0xffffff, { roughness: 0.9 }), 40);
      for (let k = 0; k < 40; k++) { const a = k / 40 * 6.28; m4.makeTranslation(Math.cos(a) * 1.55, 0.36, Math.sin(a) * 1.55); fl.setMatrixAt(k, m4); fl.setColorAt(k, new THREE.Color(k % 2 ? 0xd4141c : 0xf5f5f5)); }
      b.add(fl);
      b.rotation.y = Math.atan2(-spot.x, -spot.z) * 0;   // güneye (denize) bakar
      group.add(b); W.addBox(spot.x - 1.3, spot.x + 1.3, spot.z - 1.3, spot.z + 1.3, 3.4, 0, 'prop');
      // iki yanında gönder + bayrak
      for (const sx of [-2.6, 2.6]) {
        add(new THREE.CylinderGeometry(0.05, 0.06, 8, 8), M(0xdddddd, { metalness: 0.8 }), sx, 4, 0);
        const f = add(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshStandardMaterial({ map: flagTex(300, 200), side: THREE.DoubleSide }), sx + 0.9, 7.3, 0); f.castShadow = false; f.userData.wave = true;
      }
      G.ataturk = spot;
    }
  }

  /* ---------------- martılar ---------------- */
  const gulls = [];
  {
    const N = 46;
    const body = merged([
      [geo(new THREE.CapsuleGeometry(0.07, 0.3, 4, 8), 0, 0, 0, Math.PI / 2), 0xf4f4f2],
      [geo(new THREE.SphereGeometry(0.06, 8, 6), 0, 0.03, 0.22), 0xf4f4f2],
      [geo(new THREE.ConeGeometry(0.018, 0.08, 5), 0, 0.02, 0.3, Math.PI / 2), 0xf0b020],
      [geo(new THREE.BoxGeometry(0.12, 0.02, 0.12), 0, 0, -0.24), 0xe8e8e8],
    ]);
    // kanat: iki parça, uçlar gri; y ölçeği çırpmayı verir (dışa doğru y = |x|·k)
    const wing = new THREE.BufferGeometry(), wv = [], wc = [];
    for (const s of [-1, 1]) {
      const pts = [[0.05, 0, 0.08], [0.05, 0, -0.08], [0.45, 0.12, 0.02], [0.45, 0.12, -0.12], [0.75, 0.2, -0.05], [0.72, 0.2, -0.16]];
      const tri = [[0, 1, 2], [1, 3, 2], [2, 3, 4], [3, 5, 4]];
      for (const t of tri) for (const i of t) { const [x, y, z] = pts[i]; wv.push(s * x, y, z); const tip = x > 0.6 ? 0.25 : 0.95; wc.push(tip, tip, tip); }
    }
    wing.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3)); wing.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3)); wing.computeVertexNormals();
    const bm = new THREE.InstancedMesh(body, vcMat({ roughness: 0.8 }), N), wm = new THREE.InstancedMesh(wing, vcMat({ roughness: 0.8, side: THREE.DoubleSide }), N);
    bm.castShadow = wm.castShadow = false; bm.frustumCulled = wm.frustumCulled = false; group.add(bm, wm);
    for (let i = 0; i < N; i++) gulls.push({ cx: (rnd() - 0.5) * 700, cz: COAST + 10 + rnd() * 160, r: 15 + rnd() * 45, y: 10 + rnd() * 30, w: (0.25 + rnd() * 0.3) * (rnd() < 0.5 ? -1 : 1), a: rnd() * 6.28, ph: rnd() * 6, flapT: 0 });
    gulls.bm = bm; gulls.wm = wm;
  }

  /* ---------------- sokak kedileri ---------------- */
  const cats = [];
  {
    const body = merged([
      [geo(new THREE.CapsuleGeometry(0.09, 0.26, 4, 10), 0, 0.22, 0, Math.PI / 2), 0xffffff],
      [geo(new THREE.SphereGeometry(0.085, 10, 8), 0, 0.31, 0.2), 0xffffff],
      [geo(new THREE.ConeGeometry(0.03, 0.06, 4), 0.045, 0.4, 0.2), 0xffffff],
      [geo(new THREE.ConeGeometry(0.03, 0.06, 4), -0.045, 0.4, 0.2), 0xffffff],
      [geo(new THREE.CylinderGeometry(0.02, 0.012, 0.32, 5), 0, 0.33, -0.27, -0.7), 0xffffff],
      ...[[0.05, 0.11], [-0.05, 0.11], [0.05, -0.11], [-0.05, -0.11]].map(([x, z]) => [geo(new THREE.CylinderGeometry(0.018, 0.016, 0.16, 5), x, 0.08, z), 0xffffff]),
    ]);
    const COLS = [0xd9822b, 0xe39a4a, 0x1a1a1c, 0xf2f0ea, 0x8a8a8e, 0x6e5a48, 0xc9a77c, 0x2b2b2d];
    const spots = take(26, 0.4);
    const cm = new THREE.InstancedMesh(body, vcMat({ roughness: 0.95 }), spots.length); cm.castShadow = true; group.add(cm);
    spots.forEach((s, i) => { cm.setColorAt(i, new THREE.Color(COLS[i % COLS.length])); cats.push({ pos: new THREE.Vector3(s.x, 0, s.z), home: new THREE.Vector3(s.x, 0, s.z), yaw: rnd() * 6.28, st: 'sit', t: rnd() * 6, sp: 0, ph: rnd() * 6, pet: 0 }); });
    cm.instanceColor.needsUpdate = true; cats.cm = cm;
    // mama kapları (mahalleli bırakmış)
    const bowl = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.08, 0.05, 12), M(0x2c7be5, { roughness: 0.4 }), cats.length);
    cats.forEach((c, i) => { bowl.setMatrixAt(i, m4.makeTranslation(c.home.x + 0.35, 0.025, c.home.z + 0.2)); }); bowl.receiveShadow = true; group.add(bowl);
  }

  /* ---------------- ses (miyav, martı) ---------------- */
  let actx = null;
  const ac = () => { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) { actx = null; } return actx; };
  const chirp = (f0, f1, f2, dur, vol, type = 'sawtooth', dist = 0) => {
    const c = ac(); if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    const v = vol * Math.max(0, 1 - dist / 60); if (v < 0.003) return;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur * 0.35); o.frequency.linearRampToValueAtTime(f2, t + dur);
    f.type = 'bandpass'; f.frequency.value = (f0 + f1) * 0.7; f.Q.value = 1.2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  };
  const meow = (d = 0) => chirp(520, 820, 380, 0.55, 0.06, 'sawtooth', d);
  const gullCall = (d) => { for (let k = 0; k < 3; k++) setTimeout(() => chirp(1500, 2300, 1100, 0.22, 0.03, 'square', d), k * 170); };

  /* ---------------- güncelleme ---------------- */
  let gullT = 4;
  const api = {
    group, cats, gulls, shops, life,
    interact(pos, press) {
      for (const c of cats) if (c.pos.distanceTo(pos) < 1.1 && c.st !== 'flee') {
        if (press) { c.st = 'pet'; c.t = 3; c.yaw = Math.atan2(pos.x - c.pos.x, pos.z - c.pos.z); meow(); const P = G.player; P.hp = Math.min(100, P.hp + 4); G.hud.toast('KEDİ', ['Mırr… Sokağın gerçek sahibi seni onayladı.', 'Kedi bacağına süründü. Stres azaldı. +4 can', 'Mahallenin kedisi sana göz kırptı.'][Math.floor(Math.random() * 3)], 'good'); G.repSys && G.repSys.add && G.repSys.add('halk', 1); }
        return '<b>E</b> Kediyi sev';
      }
      for (const s of shops) if (Math.hypot(pos.x - s.x, pos.z - s.z) < s.r) {
        const T = { simit: ['Simit + ayran al', 15, 18, 'Susamlı, çıtır. +18 can'], cay: ['Bir çay söyle', 10, 10, 'İnce belli bardakta tavşan kanı. +10 can'], midye: ['Midye dolma ye', 25, 22, 'Limonu sıktın. +22 can (bir sonrakine bakarız…)'] }[s.kind];
        if (press) {
          if ((G.money || 0) < T[1]) { G.hud.toast('PARA YOK', 'Bozuk para bile kalmamış doktor.', 'bad'); G.audio.fail && G.audio.fail(); }
          else { G.money -= T[1]; const P = G.player; P.hp = Math.min(100, P.hp + T[2]); G.audio.money && G.audio.money(); G.hud.toast(T[0].toUpperCase(), `₺${T[1]} · ${T[3]}`, 'good'); }
        }
        return `<b>E</b> ${T[0]} · ₺${T[1]}`;
      }
      return null;
    },
    update(dt) {
      const P = G.player, pp = P.pos, t = G.t;
      flagU.value = t;
      // martılar: sahilde süzülerek daire çizer, arada çırpar; oyuncu sahildeyse ara sıra çığlık
      const { bm, wm } = gulls;
      for (let i = 0; i < gulls.length; i++) {
        const g = gulls[i]; g.a += g.w * dt * 0.5;
        const x = g.cx + Math.cos(g.a) * g.r, z = g.cz + Math.sin(g.a) * g.r, y = g.y + Math.sin(t * 0.4 + g.ph) * 2.5;
        const yaw = Math.atan2(-Math.sin(g.a) * Math.sign(g.w), Math.cos(g.a) * Math.sign(g.w)), bank = -Math.sign(g.w) * 0.35;
        const glide = Math.sin(t * 0.3 + g.ph * 3) > 0.2, flap = glide ? 0.55 + Math.sin(t * 1.2 + g.ph) * 0.1 : Math.sin(t * 9 + g.ph * 7);
        q.setFromEuler(new THREE.Euler(0, yaw, bank, 'YXZ')); m4.compose(p3.set(x, y, z), q, s3.set(1.4, 1.4, 1.4)); bm.setMatrixAt(i, m4);
        m4.compose(p3, q, s3.set(1.4, 1.4 * flap * 1.6, 1.4)); wm.setMatrixAt(i, m4);
      }
      bm.instanceMatrix.needsUpdate = wm.instanceMatrix.needsUpdate = true;
      gullT -= dt; if (gullT < 0) { gullT = 5 + Math.random() * 9; const d = Math.max(0, pp.z - COAST) < 200 ? Math.abs(pp.z - (COAST + 40)) : 999; if (d < 120 && !G.inHospital) gullCall(d * 0.4); }
      // kediler: oturur, yalanır, dolaşır; koşan/ateş eden oyuncudan ya da araçtan kaçar
      const cm = cats.cm; let dirty = false;
      const loud = G.street && G.street.lastShotT != null ? t - G.street.lastShotT < 2 : false;
      for (let i = 0; i < cats.length; i++) {
        const c = cats[i], d = c.pos.distanceTo(pp);
        if (d > 90) continue;
        c.t -= dt; dirty = true;
        const fast = (P.vel && P.vel.length() > 4.5) || P.vehicle || P.craft;
        if ((d < 3 && fast || loud && d < 25) && c.st !== 'flee') { c.st = 'flee'; c.t = 2.5; c.yaw = Math.atan2(c.pos.x - pp.x, c.pos.z - pp.z) + (Math.random() - 0.5); if (d < 10 && Math.random() < 0.5) chirp(700, 1100, 500, 0.3, 0.05, 'sawtooth', d); }
        for (const v of G.vehicles) if (v.speed > 2 && Math.abs(v.pos.x - c.pos.x) < 4 && Math.abs(v.pos.z - c.pos.z) < 4 && c.st !== 'flee') { c.st = 'flee'; c.t = 1.5; c.yaw = Math.atan2(c.pos.x - v.pos.x, c.pos.z - v.pos.z); }
        if (c.t <= 0) {
          if (c.st === 'walk' || c.st === 'flee' || c.st === 'pet') { c.st = Math.random() < 0.6 ? 'sit' : 'groom'; c.t = 4 + Math.random() * 8; }
          else { c.st = 'walk'; c.t = 2 + Math.random() * 4; const back = c.pos.distanceTo(c.home) > 7; c.yaw = back ? Math.atan2(c.home.x - c.pos.x, c.home.z - c.pos.z) : c.yaw + (Math.random() - 0.5) * 2.5; }
        }
        const spT = c.st === 'flee' ? 5.5 : c.st === 'walk' ? 0.7 : 0;
        c.sp += (spT - c.sp) * Math.min(1, dt * 6);
        if (c.sp > 0.01) {
          c.pos.x += Math.sin(c.yaw) * c.sp * dt; c.pos.z += Math.cos(c.yaw) * c.sp * dt;
          const p0 = c.pos.clone(); if (W.collideCircle(c.pos, 0.22, 0, 0.5) || W.onRoad(c.pos.x, c.pos.z) && c.st !== 'flee') { if (W.onRoad(c.pos.x, c.pos.z)) c.pos.copy(p0).addScaledVector(new THREE.Vector3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), -c.sp * dt * 2); c.yaw += 1.6 + Math.random(); }
        }
        const sit = c.st === 'sit' || c.st === 'pet' || c.st === 'groom', bob = c.sp > 0.1 ? Math.abs(Math.sin(t * (c.st === 'flee' ? 16 : 7) + c.ph)) * 0.025 : 0;
        const tilt = sit ? -0.32 : 0, groomNod = c.st === 'groom' ? Math.sin(t * 5 + c.ph) * 0.12 : 0;
        q.setFromEuler(new THREE.Euler(tilt + groomNod, c.yaw, 0, 'YXZ'));
        m4.compose(p3.set(c.pos.x, bob + (sit ? -0.03 : 0), c.pos.z), q, s3.set(1.2, sit ? 1.06 : 1.2, sit ? 1.0 : 1.2)); cm.setMatrixAt(i, m4);
        if (c.st === 'pet' && Math.random() < dt * 0.8) meow(d);
      }
      if (dirty) cm.instanceMatrix.needsUpdate = true;
    },
  };
  return api;
}
