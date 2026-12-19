// Hastane iç mekân detayları: gerçekçi ışık (zemin ışık havuzları, aydınlatma armatürleri), duvar kaplamaları,
// poliklinik kapıları, yönlendirme çizgileri, kafeterya, bekleme alanları, ACİL ekipmanı (yatak başı panelleri,
// acil arabası, ilaç dolabı, lavabolar, oksijen tüpleri, tavan monitörleri).
// Tekrarlanan parçalar malzeme başına tek mesh'e birleştirilir (az çizim çağrısı).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './util.js';
import { trSign } from './world.js';

export function hospitalDetail(G, g, H, ACIL_X, mats) {
  const W = G.world, { x0, x1, z0, z1, ceil } = H;
  const buckets = new Map();
  const put = (mat, geo) => { let a = buckets.get(mat); if (!a) buckets.set(mat, (a = [])); a.push(geo); };
  const B = (a, b, c, d, y0, h, mat, col = false) => {
    const geo = new THREE.BoxGeometry(Math.abs(b - a), h, Math.abs(d - c)); geo.translate((a + b) / 2, y0 + h / 2, (c + d) / 2); put(mat, geo);
    if (col) W.addBox(Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d), h, y0, 'int');
  };
  const C = (x, z, y0, r, h, mat, seg = 14, r2 = r) => { const geo = new THREE.CylinderGeometry(r2, r, h, seg); geo.translate(x, y0 + h / 2, z); put(mat, geo); };
  const P = (x, y, z, w, h, mat, ry = 0) => { const geo = new THREE.PlaneGeometry(w, h); geo.rotateY(ry); geo.translate(x, y, z); put(mat, geo); };
  const F = (a, b, c, d, mat, y = 0.026) => { const geo = new THREE.PlaneGeometry(b - a, d - c).rotateX(-Math.PI / 2); geo.translate((a + b) / 2, y, (c + d) / 2); put(mat, geo); };
  const sign = (text, color, x, y, z, w, h, ry = 0, sub) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: trSign(text, color, 1024, Math.round(1024 * h / w), Math.round(1024 * h / w * 0.55), sub), color: new THREE.Color(0.92, 0.92, 0.92), toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m;
  };
  const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6 }, o));
  const E = (r, gg, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, gg, b), toneMapped: false });

  /* ---------------- malzemeler ---------------- */
  const wood = M({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9a6d45'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${60 + (i * 37) % 50},${35 + (i * 13) % 25},15,0.22)`; c.fillRect(i * 10 + ((i * 7) % 5), 0, 3 + (i % 3), h); } c.fillStyle = 'rgba(0,0,0,0.35)'; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 2, h); }, { repeat: [8, 1] }), roughness: 0.45 });
  const door = M({ color: 0xc9d3da, roughness: 0.35, metalness: 0.2 }), doorFrame = M({ color: 0x5c6a74, metalness: 0.6, roughness: 0.3 });
  const steel = M({ color: 0xb9c2c9, metalness: 0.85, roughness: 0.22 }), dark = M({ color: 0x1d2328, roughness: 0.5 }), white = M({ color: 0xf3f5f7, roughness: 0.4 });
  const redM = M({ color: 0xc01f2b, roughness: 0.4, metalness: 0.2 }), yel = M({ color: 0xe8b81c, roughness: 0.5 }), greenM = M({ color: 0x1f8a4a, roughness: 0.35, metalness: 0.3 });
  const blueSeat = M({ color: 0x1f5d8c, roughness: 0.55 }), orangeSeat = M({ color: 0xd8742a, roughness: 0.55 }), fabric = M({ color: 0x3b4c58, roughness: 0.9 });
  const glassP = new THREE.MeshStandardMaterial({ color: 0xa8d8ee, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const screenM = E(0.45, 0.7, 0.95), lampM = E(1.8, 1.82, 1.85), warmLamp = E(1.8, 1.5, 1.1), greenLed = E(0.2, 1.3, 0.4);
  const lineRed = M({ color: 0xd2232f, roughness: 0.5, emissive: 0x200304 }), lineBlue = M({ color: 0x1f6fd0, roughness: 0.5, emissive: 0x030c1d }), lineGreen = M({ color: 0x1fae5a, roughness: 0.5, emissive: 0x021d0c }), lineYel = M({ color: 0xf2c21a, roughness: 0.5, emissive: 0x1d1602 });
  const rugM = M({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#2b4a5a'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < w; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } }, { repeat: [4, 2] }), roughness: 0.95 });
  const cafeTop = M({ color: 0xe9e2d6, roughness: 0.3 });
  const plantPot = M({ color: 0xe6e8ea, roughness: 0.35 }), leaf = M({ color: 0x2f7d46, roughness: 0.75, flatShading: true });

  /* ---------------- ışık: zemin ışık havuzları (sahte yansıyan ışık), aydınlatma armatürleri ---------------- */
  const pools = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const sx = w / (x1 - x0), sz = h / (z1 - z0);
    for (let x = x0 + 4; x < x1 - 2; x += 6) for (let z = z0 + 4; z < z1 - 2; z += 6) {
      const gr = c.createRadialGradient((x - x0) * sx, (z - z0) * sz, 0, (x - x0) * sx, (z - z0) * sz, 4.2 * sx);
      gr.addColorStop(0, 'rgba(255,250,240,0.85)'); gr.addColorStop(0.5, 'rgba(255,250,240,0.35)'); gr.addColorStop(1, 'rgba(255,250,240,0)');
      c.fillStyle = gr; c.fillRect((x - x0) * sx - 5 * sx, (z - z0) * sz - 5 * sz, 10 * sx, 10 * sz);
    }
    // kapı önlerinden giren sokak ışığı / pencere kenarı aydınlığı
    const gr2 = c.createLinearGradient(0, h, 0, h - 4 * sz); gr2.addColorStop(0, 'rgba(180,210,255,0.35)'); gr2.addColorStop(1, 'rgba(180,210,255,0)'); c.fillStyle = gr2; c.fillRect(0, h - 4 * sz, w, 4 * sz);
  });
  pools.wrapS = pools.wrapT = THREE.ClampToEdgeWrapping; pools.repeat.set(1, 1);
  mats.floor.emissive = new THREE.Color(1, 0.98, 0.94); mats.floor.emissiveMap = pools; mats.floor.emissiveIntensity = 0; mats.floor.needsUpdate = true;
  // tavan: akustik karo ızgarası
  mats.ceil.map = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#eef0f2'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 400; i++) c.fillRect((i * 97) % w, (i * 53) % h, 2, 2); c.fillStyle = '#b8c0c6'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); }, { repeat: [(x1 - x0) / 1.2, (z1 - z0) / 1.2] });
  mats.ceil.needsUpdate = true;
  // armatür çerçeveleri (ızgara panelleri) + koridor boyunca lineer LED
  for (let x = x0 + 4; x < x1 - 2; x += 6) for (let z = z0 + 4; z < z1 - 2; z += 6) { for (const [a, b, c, d] of [[x - 1.32, x + 1.32, z - 0.7, z - 0.6], [x - 1.32, x + 1.32, z + 0.6, z + 0.7], [x - 1.32, x - 1.2, z - 0.6, z + 0.6], [x + 1.2, x + 1.32, z - 0.6, z + 0.6]]) B(a, b, c, d, ceil - 0.07, 0.05, doorFrame); }
  B(x0 + 1, x1 - 1, z1 - 2.6, z1 - 2.45, ceil - 0.05, 0.03, lampM);

  /* ---------------- duvar kaplamaları ---------------- */
  // lobi kuzey duvarında ahşap lambri + korkuluk bandı
  B(x0 + 0.2, ACIL_X - 0.3, z0 + 0.02, z0 + 0.08, 0, 1.15, wood);
  B(x0 + 0.2, ACIL_X - 0.3, z0 + 0.02, z0 + 0.12, 1.15, 0.06, steel);
  B(ACIL_X + 0.3, x1 - 0.2, z1 - 0.45, z1 - 0.4, 0.9, 0.12, steel);   // ACİL tarafında sedye çarpma bandı
  // süpürgelik
  for (const [a, b] of [[x0, ACIL_X], [ACIL_X, x1]]) B(a + 0.2, b - 0.2, z0 + 0.01, z0 + 0.06, 0, 0.12, dark);

  /* ---------------- poliklinik kapıları (lobi kuzey duvarı) ---------------- */
  const POL = [['DAHİLİYE · 101', -45], ['KARDİYOLOJİ · 102', -39.5], ['KAN ALMA', -34], ['RÖNTGEN · BT', -28.5], ['ORTOPEDİ · 104', -23], ['LABORATUVAR', 31.5], ['WC', 36.3]];
  for (const [t, x] of POL) {
    const w = t === 'WC' ? 1.0 : 1.3;
    B(x - w / 2 - 0.12, x + w / 2 + 0.12, z0 + 0.03, z0 + 0.14, 0, 2.35, doorFrame);
    B(x - w / 2, x + w / 2, z0 + 0.1, z0 + 0.17, 0, 2.2, door);
    B(x - w / 2 + 0.12, x - w / 2 + 0.42, z0 + 0.17, z0 + 0.19, 1.3, 0.7, glassP);
    B(x + w / 2 - 0.22, x + w / 2 - 0.08, z0 + 0.17, z0 + 0.24, 1.0, 0.04, steel);   // kapı kolu
    B(x + w / 2 + 0.25, x + w / 2 + 0.55, z0 + 0.03, z0 + 0.06, 1.35, 0.25, greenLed); // sıra ekranı
    sign(t, t === 'WC' ? '#ffffff' : '#19f0ff', x, 2.65, z0 + 0.18, t.length > 9 ? 3.4 : 2.2, 0.42);
  }

  /* ---------------- yerde yönlendirme çizgileri ---------------- */
  // giriş (x -30) → ACİL (kırmızı), → poliklinik (mavi), → eczane (yeşil); acil girişi (x 65) → triyaj (sarı)
  F(-30.5, -30.25, -60, z1 - 0.5, lineBlue); F(-45, -30.25, -60.25, -60, lineBlue);
  F(-29.6, -29.35, -50, z1 - 0.5, lineRed); F(-29.6, ACIL_X - 0.3, -50.25, -50, lineRed);
  F(-28.7, -28.45, -62.5, z1 - 0.5, lineGreen); F(-28.7, 24, -62.75, -62.5, lineGreen);
  F(64.9, 65.15, -37.6, z1 - 0.5, lineYel); F(52, 65.15, -37.85, -37.6, lineYel);
  // ACİL: yatak önünde sarı güvenlik çizgisi ve "SEDYE YOLU" şeridi
  F(ACIL_X + 1, x1 - 1, z0 + 4.35, z0 + 4.5, lineYel);

  /* ---------------- bekleme alanları: halı, ekstra koltuk sıraları ---------------- */
  for (const [a, b, c, d] of [[-49.2, -41.6, -54.6, -38.8], [-7.2, 0.6, -53.6, -38.8], [10.8, 18.6, -53.6, -38.8]]) F(a, b, c, d, rugM, 0.024);
  // cephe önünde bank sırası (sırtı cama)
  for (let x = -51; x <= -40; x += 1.1) { B(x - 0.48, x + 0.48, -33.95, -33.25, 0.44, 0.08, orangeSeat); B(x - 0.48, x + 0.48, -33.2, -33.12, 0.46, 0.48, orangeSeat); }
  B(-51.6, -39.4, -33.9, -33.3, 0, 0.44, steel, true);
  // bilgi totemleri
  for (const [x, z] of [[-22, -38.6], [34, -38.6]]) { B(x - 0.35, x + 0.35, z - 0.12, z + 0.12, 0, 1.9, dark, true); P(x, 1.25, z + 0.125, 0.56, 0.95, screenM); }
  // ATM + dezenfektan standı
  B(-14.6, -13.4, -33.4, -32.6, 0, 1.75, M({ color: 0x23303a, metalness: 0.5, roughness: 0.3 }), true); P(-14, 1.25, -33.41, 0.7, 0.4, screenM, Math.PI);
  for (const [x, z] of [[-24.5, -34.2], [60, -34.2], [-36, -34.2]]) { C(x, z, 0, 0.05, 1.15, steel); B(x - 0.09, x + 0.09, z - 0.07, z + 0.07, 1.15, 0.24, white); }

  /* ---------------- kafeterya (lobi doğusu) ---------------- */
  B(24.5, 33.5, -46.2, -45.2, 0, 1.05, wood, true); B(24.4, 33.6, -46.3, -45.1, 1.05, 0.06, cafeTop);
  B(24.5, 33.5, -47.9, -47.6, 0, 2.6, dark, true);     // arka raf duvarı
  for (let i = 0; i < 4; i++) B(25 + i * 2.2, 26.6 + i * 2.2, -47.6, -47.3, 1.3, 0.04, steel);
  B(26, 27, -46.0, -45.5, 1.11, 0.4, M({ color: 0x2a2a2e, metalness: 0.7, roughness: 0.3 }));        // kahve makinesi
  B(29, 31.5, -45.9, -45.3, 1.11, 0.45, glassP);                                                         // vitrin
  sign('KAHVE · SİMİT · TOST', '#ffd84a', 29, 2.9, -47.55, 5.4, 0.7);
  for (const [x, z] of [[25, -42], [28.5, -42], [32, -42], [26.7, -39], [30.3, -39]]) {
    C(x, z, 0, 0.05, 0.72, steel, 8); C(x, z, 0.72, 0.42, 0.04, cafeTop, 18);
    W.addBox(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0.76, 0, 'int');
    for (const [dx, dz] of [[0.75, 0], [-0.75, 0]]) { B(x + dx - 0.22, x + dx + 0.22, z + dz - 0.22, z + dz + 0.22, 0.44, 0.05, orangeSeat); B(x + dx + Math.sign(dx) * 0.2, x + dx + Math.sign(dx) * 0.24, z - 0.22, z + 0.22, 0.46, 0.42, orangeSeat); C(x + dx, z + dz, 0, 0.025, 0.44, steel, 6); }
  }

  /* ---------------- sütunlara ekran ve dezenfektan, büyük saksılar ---------------- */
  for (let x = x0 + 12; x < ACIL_X - 4; x += 16) for (const z of [-58, -44]) {
    B(x - 0.46, x + 0.46, z - 0.47, z - 0.46, 2.2, 0.9, dark); P(x, 2.65, z - 0.475, 0.82, 0.8, screenM, Math.PI);
    B(x - 0.47, x + 0.47, z - 0.47, z + 0.47, 0, 0.14, dark);
  }
  for (const [x, z] of [[-20, -66.6], [16, -66.6], [-40, -45], [8, -45.5]]) { C(x, z, 0, 0.32, 0.6, plantPot, 14, 0.38); const l = new THREE.IcosahedronGeometry(0.62, 1); l.scale(1, 1.6, 1); l.translate(x, 1.45, z); put(leaf, l); W.addBox(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1.2, 0, 'int'); }

  /* ---------------- tavandan asılı yön tabelaları ---------------- */
  for (const x of [-30, 4]) { sign('◀ POLİKLİNİK · ECZANE ▶     ACİL ▶', '#ffffff', x, 3.75, -50, 7, 0.55, 0); B(x - 3.4, x - 3.38, -50.02, -49.98, 4.02, ceil - 4.02, steel); B(x + 3.38, x + 3.4, -50.02, -49.98, 4.02, ceil - 4.02, steel); }

  /* ---------------- ACİL servis ekipmanı ---------------- */
  // yatak başı panelleri (oksijen / vakum çıkışları, okuma lambası) — 8 yatak
  for (let i = 0; i < 8; i++) {
    const x = 44.5 + i * 6.1;
    B(x - 1.3, x + 1.3, z0 + 0.03, z0 + 0.16, 1.25, 0.42, white);
    B(x - 1.3, x + 1.3, z0 + 0.16, z0 + 0.17, 1.62, 0.03, warmLamp);
    for (let k = 0; k < 4; k++) B(x - 0.95 + k * 0.32, x - 0.75 + k * 0.32, z0 + 0.16, z0 + 0.2, 1.36, 0.14, k < 2 ? greenM : white);
    B(x + 0.9, x + 1.15, z0 + 0.16, z0 + 0.28, 1.08, 0.14, yel);          // kesici-delici atık kutusu
    // tavandan monitör kolu
    C(x + 0.6, z0 + 1.0, ceil - 0.6, 0.04, 0.6, steel, 6);
    B(x + 0.25, x + 0.95, z0 + 0.95, z0 + 1.0, ceil - 1.05, 0.45, dark); P(x + 0.6, ceil - 0.83, z0 + 1.005, 0.62, 0.38, screenM);
  }
  // acil arabası (kırmızı çekmeceli) + defibrilatör
  const cart = (x, z) => { B(x - 0.4, x + 0.4, z - 0.3, z + 0.3, 0.12, 0.95, redM, true); for (let k = 0; k < 4; k++) B(x - 0.38, x + 0.38, z + 0.3, z + 0.31, 0.2 + k * 0.22, 0.02, steel); B(x - 0.42, x + 0.42, z - 0.32, z + 0.32, 1.07, 0.04, dark);
    for (const sx of [-0.3, 0.3]) for (const sz of [-0.22, 0.22]) C(x + sx, z + sz, 0, 0.06, 0.12, dark, 8);
    if (G.assets.defib) { const m = G.assets.defib.scene.clone(true); const bb = new THREE.Box3().setFromObject(m); const s = 0.42 / Math.max(0.01, bb.max.x - bb.min.x); m.scale.setScalar(s); m.position.set(x, 1.11, z); g.add(m); }
    else B(x - 0.22, x + 0.22, z - 0.16, z + 0.16, 1.11, 0.22, M({ color: 0xffc400 })); };
  cart(80.5, -53.2); cart(47, -55.5);
  // RESÜSİTASYON: Yatak 1 levhasıyla birleşti (interior.js), üst üste binmesin
  // ilaç dolabı (doğu duvarı) ve lavabolar
  B(x1 - 0.65, x1 - 0.1, -60, -54, 0, 2.2, M({ color: 0xdfe6ea, roughness: 0.3, metalness: 0.2 }), true);
  for (let k = 0; k < 5; k++) B(x1 - 0.66, x1 - 0.64, -60 + k * 1.2 + 0.05, -60 + k * 1.2 + 1.15, 0.05, 2.1, glassP);
  sign('İLAÇ', '#3bff7a', x1 - 0.68, 2.5, -57, 2, 0.4, -Math.PI / 2);
  for (const z of [-50, -46.5]) { B(x1 - 0.7, x1 - 0.1, z - 0.6, z + 0.6, 0, 0.9, white, true); B(x1 - 0.68, x1 - 0.12, z - 0.62, z + 0.62, 0.9, 0.05, steel); C(x1 - 0.25, z, 0.95, 0.02, 0.32, steel, 6); P(x1 - 0.11, 1.6, z, 0.9, 0.6, M({ color: 0x9fb4c0, metalness: 0.9, roughness: 0.05 }), -Math.PI / 2); }
  // oksijen tüpleri
  for (let k = 0; k < 4; k++) C(88.6 + k * 0.32, -35.6, 0, 0.12, 1.4, greenM, 12);
  W.addBox(88.4, 89.9, -35.8, -35.4, 1.4, 0, 'int');
  // bekleme koltukları (sırtı cephe camına)
  for (let x = 76; x <= 89; x += 0.9) { if (x > 88 && x < 90) continue; B(x - 0.4, x + 0.4, -33.95, -33.3, 0.44, 0.07, blueSeat); B(x - 0.4, x + 0.4, -33.22, -33.14, 0.46, 0.46, blueSeat); }
  B(75.6, 87.7, -33.9, -33.3, 0, 0.44, steel, true);
  // çamaşır / malzeme arabaları
  for (const [x, z] of [[86, -55], [41, -46]]) { B(x - 0.5, x + 0.5, z - 0.35, z + 0.35, 0.15, 1.0, fabric, true); for (const sx of [-0.4, 0.4]) for (const sz of [-0.28, 0.28]) C(x + sx, z + sz, 0, 0.05, 0.15, dark, 8); }
  // hemşire istasyonu üstünde asma tavan + LED, bilgisayarlar
  B(55.5, 74.5, -57, -51, ceil - 0.5, 0.06, white); B(55.5, 74.5, -51.1, -51.0, ceil - 0.46, 0.04, lampM);
  for (let k = 0; k < 5; k++) { const x = 57.5 + k * 3.6; B(x - 0.35, x + 0.35, -53.0, -52.95, 1.2, 0.42, dark); P(x, 1.41, -52.94, 0.62, 0.36, screenM); }
  // duvar saati
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#f4f4f4'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 5; c.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.fillStyle = '#222'; c.fillRect(64 + Math.sin(a) * 50 - 2, 64 - Math.cos(a) * 50 - 2, 4, 8); } c.lineWidth = 6; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + 28, 64 - 18); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 - 6, 64 - 44); c.stroke(); }), color: new THREE.Color(1.1, 1.1, 1.1) }));
  clock.position.set(65, 3.3, z0 + 0.12); g.add(clock);
  const clock2 = clock.clone(); clock2.position.set(-8, 3.2, z0 + 0.12); g.add(clock2);

  /* ---------------- birleştir ---------------- */
  for (const [mat, geos] of buckets) {
    const m = new THREE.Mesh(mergeGeometries(geos), mat); m.receiveShadow = true; m.castShadow = false; g.add(m);
  }
  return {
    // yakınlık katsayısı k (0..1) ile iç ışık şiddeti
    light(k) { mats.floor.emissiveIntensity = 0.05 * k; },
  };
}
