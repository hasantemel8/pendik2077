// Sürülebilir ek taşıtlar: motosiklet, sürat teknesi, feribot, helikopter (ambulans + polis), F-16.
// Her biri kendi fizik modeliyle: kuvvetler (itki, sürükleme, kaldırma, yerçekimi) → ivme → hız → konum.
// Arabalardan (vehicles.js) bağımsızdır; oyuncu binince P.craft dolar, P.vehicle boş kalır.
import * as THREE from 'three';
import { SEA } from './world.js';
import { solveArm as solveArmFn } from './weapons.js';
import { seatHuman } from './interior.js';
import { mergeByParent, collectRefs } from './meshmerge.js';

const g = 9.81, RHO = 1.225, WATER = -1.1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// yürünebilir iskele/pist alanları (x0, x1, z0, z1)
const RUNWAY = { x0: 100, x1: 1100, z0: SEA + 210, z1: SEA + 256 };
const CAUSE = [150, 166, SEA + 109, SEA + 211];   // iskele ucundan piste uzanan dolgu yol
const DECKS = [[-70, -50, SEA - 1, SEA + 110], [150, 166, SEA - 1, SEA + 112], CAUSE, [RUNWAY.x0, RUNWAY.x1, RUNWAY.z0, RUNWAY.z1]];
const isLand = (x, z) => z < SEA - 0.5 || DECKS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);

function flagTex() {
  const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'), G0 = 200;
  x.fillStyle = '#e30a17'; x.fillRect(0, 0, 300, 200);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(0.5 * G0, 100, 0.25 * G0, 0, 7); x.fill();
  x.fillStyle = '#e30a17'; x.beginPath(); x.arc(0.5625 * G0, 100, 0.2 * G0, 0, 7); x.fill();
  const sx = 1.02 * G0, R = 0.125 * G0; x.fillStyle = '#fff'; x.beginPath();
  for (let k = 0; k < 10; k++) { const a = Math.PI + k * Math.PI / 5, rr = k % 2 ? R * 0.382 : R; x.lineTo(sx + Math.cos(a) * rr, 100 + Math.sin(a) * rr); }
  x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function textTex(txt, bg, fg, w = 256, h = 64, font = 'bold 44px Arial') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, ...o });
const add = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; parent.add(m); return m; };

/* ---------------- modeller (kodla, gerçek ölçülere yakın) ---------------- */
function plateTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#1d3fb8'; x.fillRect(0, 0, 30, 64);
  x.fillStyle = '#fff'; x.font = 'bold 18px Arial'; x.textAlign = 'center'; x.fillText('TR', 15, 52);
  x.fillStyle = '#111'; x.font = 'bold 40px Arial'; x.fillText('34 PND ' + (100 + Math.floor(Math.random() * 899)), 142, 46);
  x.strokeStyle = '#111'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, 253, 61);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// gerçek ölçülere yakın orta sınıf naked/sport motosiklet: dingil mesafesi 1,43 m, jant 17", lastik 120/70 – 180/55
function motoModel(paint) {
  const r = new THREE.Group();
  const body = M(paint, { metalness: 0.55, roughness: 0.28 }), black = M(0x141518, { roughness: 0.55, metalness: 0.3 }), rubber = M(0x16171a, { roughness: 0.92, metalness: 0 });
  const chrome = M(0xd5d9de, { metalness: 0.95, roughness: 0.16 }), alu = M(0xa9b0b6, { metalness: 0.85, roughness: 0.35 }), gold = M(0xc79a3a, { metalness: 0.9, roughness: 0.25 });
  const disc = M(0xb9bec4, { metalness: 0.9, roughness: 0.3 }), red = M(0xb3121c, { roughness: 0.4, metalness: 0.3 }), seatM = M(0x0f0f11, { roughness: 0.95 });
  // lastik: kesit profili döndürülerek (yuvarlak omuz, düz sırt)
  const tire = (R, w) => { const pts = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; pts.push(new THREE.Vector2(R - w * 0.55 + Math.cos(a) * w * 0.55, Math.sin(a) * w * 0.5)); } const g = new THREE.LatheGeometry(pts, 40); g.rotateZ(Math.PI / 2); return g; };
  const wheel = (R, w, rear) => {
    const g = new THREE.Group();
    add(g, tire(R, w), rubber);
    // diş izi: sırtta enine kanallar (koyu ince halkalar)
    add(g, new THREE.TorusGeometry(R - w * 0.62, 0.006, 4, 40), M(0x3a3b3e, { roughness: 0.7 }), w * 0.36, 0, 0, 0, Math.PI / 2); add(g, new THREE.TorusGeometry(R - w * 0.62, 0.006, 4, 40), M(0x3a3b3e, { roughness: 0.7 }), -w * 0.36, 0, 0, 0, Math.PI / 2);
    const rimR = R - w * 0.85;
    add(g, new THREE.TorusGeometry(rimR, 0.018, 8, 36), black, 0, 0, 0, 0, Math.PI / 2);
    for (let k = 0; k < 5; k++) for (const o of [-0.09, 0.09]) { const sp = add(g, new THREE.BoxGeometry(0.022, rimR - 0.04, 0.03), black, 0, 0, 0, k / 5 * 6.283 + o); sp.geometry.translate(0, (rimR - 0.04) / 2 + 0.035, 0); }
    add(g, new THREE.CylinderGeometry(0.05, 0.05, rear ? 0.16 : 0.12, 14), alu, 0, 0, 0, 0, 0, Math.PI / 2);
    if (rear) { add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.008, 22), disc, -0.075, 0, 0, 0, 0, Math.PI / 2); add(g, new THREE.CylinderGeometry(0.1, 0.1, 0.02, 30), black, 0.07, 0, 0, 0, 0, Math.PI / 2); }
    else for (const x of [-0.07, 0.07]) add(g, new THREE.CylinderGeometry(0.15, 0.15, 0.008, 26), disc, x, 0, 0, 0, 0, Math.PI / 2);
    return g;
  };
  // ön takım: direksiyon borusu ekseni 25° yatık (rake); içte dönen grup
  const head = new THREE.Group(); head.position.set(0, 0.96, 0.56); head.rotation.x = -0.436; r.add(head);
  const steer = new THREE.Group(); head.add(steer);
  for (const x of [-0.085, 0.085]) { add(steer, new THREE.CylinderGeometry(0.026, 0.026, 0.42, 10), gold, x, -0.14, 0); add(steer, new THREE.CylinderGeometry(0.034, 0.034, 0.34, 10), black, x, -0.5, 0); add(steer, new THREE.BoxGeometry(0.03, 0.08, 0.07), red, x * 1.35, -0.62, -0.06); }
  add(steer, new THREE.BoxGeometry(0.24, 0.035, 0.09), alu, 0, 0.04, 0);
  add(steer, new THREE.BoxGeometry(0.24, 0.03, 0.08), alu, 0, -0.08, 0);
  const bar = add(steer, new THREE.CylinderGeometry(0.014, 0.014, 0.72, 8), black, 0, 0.1, -0.04, 0, 0, Math.PI / 2);
  for (const x of [-0.31, 0.31]) { add(steer, new THREE.CylinderGeometry(0.02, 0.02, 0.12, 10), rubber, x, 0.1, -0.04, 0, 0, Math.PI / 2); add(steer, new THREE.CylinderGeometry(0.006, 0.006, 0.18, 5), black, x * 0.8, 0.2, -0.02, 0, 0, x > 0 ? -0.5 : 0.5); add(steer, new THREE.CylinderGeometry(0.045, 0.045, 0.012, 14), chrome, x * 0.98, 0.29, -0.01, Math.PI / 2 - 0.2); }
  add(steer, new THREE.CylinderGeometry(0.035, 0.03, 0.05, 12), black, 0, 0.16, 0.01);
  const lamp = add(steer, new THREE.SphereGeometry(0.11, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), black, 0, -0.04, 0.13, Math.PI / 2); lamp.scale.set(1, 0.7, 1.1);
  const hl = add(steer, new THREE.CircleGeometry(0.085, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dc, emissiveIntensity: 1.6 }), 0, -0.04, 0.135); hl.castShadow = false;
  const fend = add(steer, new THREE.CylinderGeometry(0.33, 0.33, 0.13, 20, 1, true, -0.9, 1.6), body, 0, -0.7, 0, 0, 0, Math.PI / 2);
  const fw = wheel(0.305, 0.12, false); fw.position.set(0, -0.7, 0); steer.add(fw);
  // gövde: alüminyum çevre şasi, motor, egzoz, salıncak
  for (const x of [-0.12, 0.12]) { const beam = add(r, new THREE.BoxGeometry(0.035, 0.09, 0.62), alu, x, 0.78, 0.2, 0.42); beam.rotation.y = x > 0 ? 0.08 : -0.08; }
  add(r, new THREE.BoxGeometry(0.3, 0.3, 0.38), black, 0, 0.47, 0.12);                                  // karter + silindirler
  for (let k = 0; k < 5; k++) add(r, new THREE.BoxGeometry(0.32, 0.012, 0.2), alu, 0, 0.64 + k * 0.03, 0.22, 0.35);   // soğutma kanatçıkları
  add(r, new THREE.CylinderGeometry(0.09, 0.09, 0.32, 16), alu, 0, 0.42, 0.0, 0, 0, Math.PI / 2);     // jeneratör kapağı
  add(r, new THREE.BoxGeometry(0.34, 0.26, 0.04), black, 0, 0.66, 0.42, 0.25);                          // radyatör
  for (const x of [-0.06, 0.06]) { const h1 = add(r, new THREE.TorusGeometry(0.12, 0.018, 8, 14, Math.PI / 1.6), chrome, x, 0.42, 0.33, 0, Math.PI / 2, 0); }
  add(r, new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), chrome, 0.05, 0.27, -0.05, Math.PI / 2 - 0.1);
  const muff = add(r, new THREE.CylinderGeometry(0.06, 0.07, 0.42, 14), M(0x3a3d42, { metalness: 0.9, roughness: 0.35 }), 0.17, 0.5, -0.55, Math.PI / 2 - 0.55); muff.scale.z = 1.2;
  add(r, new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12), black, 0.17, 0.62, -0.74, Math.PI / 2 - 0.55);
  for (const x of [-0.1, 0.1]) { const sa = add(r, new THREE.BoxGeometry(0.035, 0.06, 0.6), alu, x, 0.38, -0.25, -0.12); }
  add(r, new THREE.BoxGeometry(0.012, 0.03, 0.6), M(0x2a2a2a, { metalness: 0.7 }), -0.115, 0.37, -0.27, -0.12);   // zincir
  for (let k = 0; k < 7; k++) add(r, new THREE.TorusGeometry(0.035, 0.008, 6, 12), M(0xd8b02a, { metalness: 0.6 }), 0, 0.5 + k * 0.022, -0.12, Math.PI / 2);   // arka amortisör yayı
  // depo, sele, kuyruk
  const tank = add(r, new THREE.SphereGeometry(0.2, 22, 14), body, 0, 0.9, 0.24); tank.scale.set(1.05, 0.75, 1.5);
  add(r, new THREE.BoxGeometry(0.18, 0.04, 0.06), chrome, 0, 1.03, 0.3);
  const seat = add(r, new THREE.BoxGeometry(0.26, 0.08, 0.42), seatM, 0, 0.83, -0.2, 0.06); seat.geometry.translate(0, 0, 0);
  const tail = add(r, new THREE.CylinderGeometry(0.09, 0.14, 0.5, 4, 1), body, 0, 0.88, -0.55, Math.PI / 2 + 0.25, Math.PI / 4); tail.scale.set(1.25, 1, 0.7);
  const tl = add(r, new THREE.BoxGeometry(0.1, 0.035, 0.02), new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1a1a, emissiveIntensity: 1.4 }), 0, 0.88, -0.8); tl.castShadow = false;
  add(r, new THREE.BoxGeometry(0.025, 0.2, 0.02), black, 0, 0.72, -0.82, -0.3);
  const plate = add(r, new THREE.PlaneGeometry(0.26, 0.065), new THREE.MeshStandardMaterial({ map: plateTex(), roughness: 0.5 }), 0, 0.63, -0.87, 0, Math.PI); plate.rotation.x = 0.3; plate.castShadow = false;
  for (const x of [-0.17, 0.17]) { add(r, new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6), alu, x, 0.36, -0.12, 0, 0, Math.PI / 2); add(r, new THREE.CylinderGeometry(0.01, 0.01, 0.08, 6), alu, x * 1.2, 0.5, -0.42, 0, 0, Math.PI / 2); }
  const rw = wheel(0.315, 0.18, true); rw.position.set(0, 0.315, -0.86); r.add(rw);
  // yan sehpa (park hâlinde açık)
  const stand = add(r, new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6), alu, -0.16, 0.18, -0.05, 0, 0, -0.6);
  const wheels = [fw, rw];
  // sürücü noktaları (motosiklet yerel koordinatında): elcikler, basamaklar
  return { root: r, wheels, steer, stand, grips: [new THREE.Vector3(0.31, 0, 0), new THREE.Vector3(-0.31, 0, 0)], steerRef: steer, pegs: [new THREE.Vector3(0.17, 0.36, -0.12), new THREE.Vector3(-0.17, 0.36, -0.12)] };
}
function hullGeo(L, B, D, bowK = 0.32) {
  // üstten bakış: sivri baş, düz kıç; dibi V (alt kenar daralır)
  const s = new THREE.Shape(), hb = B / 2;
  s.moveTo(-hb, -L / 2); s.lineTo(hb, -L / 2); s.lineTo(hb, L / 2 - L * bowK);
  s.quadraticCurveTo(hb * 0.9, L / 2 - L * bowK * 0.25, 0, L / 2); s.quadraticCurveTo(-hb * 0.9, L / 2 - L * bowK * 0.25, -hb, L / 2 - L * bowK); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2);   // extrude yukarı (y), şekil x-z düzleminde (y→-z olduğundan aynala)
  geo.scale(1, 1, -1); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.01) p.setX(i, p.getX(i) * 0.45);   // V dip
  geo.translate(0, -D * 0.55, 0); geo.computeVertexNormals(); return geo;
}
function boatModel(paint) {
  const r = new THREE.Group();
  add(r, hullGeo(6.4, 2.3, 1.15), M(0xf4f4f2, { roughness: 0.35 }));
  add(r, new THREE.BoxGeometry(2.34, 0.16, 5.2), M(paint, { roughness: 0.4 }), 0, 0.05, -0.4);   // şerit
  add(r, new THREE.BoxGeometry(2.0, 0.08, 5.0), M(0xc8b088, { roughness: 0.9 }), 0, 0.56, -0.5);  // tik güverte
  add(r, new THREE.BoxGeometry(0.9, 0.85, 0.7), M(0xe8e8e8), 0.3, 0.95, 0.4);                 // konsol
  add(r, new THREE.BoxGeometry(1.1, 0.45, 0.06), new THREE.MeshStandardMaterial({ color: 0x8fb6c8, transparent: true, opacity: 0.45, roughness: 0.05 }), 0.3, 1.55, 0.72, -0.4);
  add(r, new THREE.BoxGeometry(0.55, 1.0, 0.5), M(0x1b1d22), 0, 0.35, -3.35);                // dıştan takma motor
  const flag = add(r, new THREE.PlaneGeometry(0.6, 0.4), new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide }), 0, 1.75, -3.0, 0, Math.PI / 2);
  add(r, new THREE.CylinderGeometry(0.015, 0.015, 1.2, 6), M(0xdddddd, { metalness: 0.8 }), 0, 1.3, -3.05);
  flag.position.x = -0.3;
  return { root: r };
}
function canvasPlanks() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 16; i++) { const v = 120 + ((i * 37) % 30); g.fillStyle = `rgb(${v},${v * 0.72 | 0},${v * 0.45 | 0})`; g.fillRect(i * 16, 0, 16, 256); g.fillStyle = 'rgba(30,18,8,0.8)'; g.fillRect(i * 16 + 15, 0, 1, 256); }
  for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(60,35,15,${Math.random() * 0.18})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1, 6 + Math.random() * 20); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.4, 2); return t;
}
function ferryModel() {
  const r = new THREE.Group(), white = M(0xf2f2ee, { roughness: 0.45 }), win = M(0x1a2430, { roughness: 0.1, metalness: 0.4, emissive: 0xffe0a8, emissiveIntensity: 0.12 });
  add(r, hullGeo(46, 11, 4.2, 0.22), M(0x23324a, { roughness: 0.5 }));
  add(r, new THREE.BoxGeometry(11.1, 0.6, 40), M(0xb8261e), 0, -1.6, -1);                     // su hattı kırmızısı
  add(r, new THREE.BoxGeometry(10, 3, 24), white, 0, 3.1, 2);                                  // alt salon (kıçta açık güverte kalır)
  add(r, new THREE.BoxGeometry(10.05, 1.1, 23), win, 0, 3.4, 2);                               // pencere bandı
  add(r, new THREE.BoxGeometry(8.5, 2.6, 16), white, 0, 5.9, 1.5);                             // üst salon
  add(r, new THREE.BoxGeometry(8.55, 0.9, 15), win, 0, 6.1, 1.5);
  // açık kıç güvertesi: tik kaplama, korkuluk, banklar, can simitleri, salon kapısı
  const teak = canvasPlanks();
  add(r, new THREE.BoxGeometry(10.9, 0.06, 13.2), new THREE.MeshStandardMaterial({ map: teak, roughness: 0.75 }), 0, 1.92, -16.4);
  const railM = M(0xe8e8e4, { metalness: 0.5, roughness: 0.35 });
  const post = new THREE.CylinderGeometry(0.035, 0.035, 1.05, 6), barX = new THREE.CylinderGeometry(0.03, 0.03, 1, 6);
  const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.4));
    for (const hy of [2.95, 2.45]) { const m = add(r, barX, railM, (x0 + x1) / 2, hy, (z0 + z1) / 2, Math.PI / 2, Math.atan2(x1 - x0, z1 - z0)); m.scale.y = L; m.castShadow = false; }
    for (let i = 0; i <= n; i++) { const t = i / n; add(r, post, railM, x0 + (x1 - x0) * t, 2.45, z0 + (z1 - z0) * t).castShadow = false; } };
  for (const sd of [-1, 1]) { rail(sd * 5.35, -22.8, sd * 5.35, -17.3); rail(sd * 5.35, -13.7, sd * 5.35, -10); }
  rail(-5.35, -22.8, 5.35, -22.8);
  const benchM = M(0x7a4a26, { roughness: 0.7 });
  for (const z of [-20.5, -18.2, -15.9, -13.6]) { add(r, new THREE.BoxGeometry(3.2, 0.08, 0.5), benchM, 0, 2.38, z); add(r, new THREE.BoxGeometry(3.2, 0.45, 0.06), benchM, 0, 2.65, z - 0.24); add(r, new THREE.BoxGeometry(0.08, 0.45, 0.45), M(0x333333), -1.4, 2.15, z); add(r, new THREE.BoxGeometry(0.08, 0.45, 0.45), M(0x333333), 1.4, 2.15, z); }
  const ring = new THREE.TorusGeometry(0.34, 0.08, 8, 18), ringM = M(0xe8541c, { roughness: 0.6 });
  for (const sd of [-1, 1]) for (const z of [-21, -11.2]) add(r, ring, ringM, sd * 5.42, 2.7, z, 0, Math.PI / 2);
  add(r, new THREE.BoxGeometry(1.6, 2.2, 0.08), M(0x24303c, { roughness: 0.3, metalness: 0.4 }), 0, 3.0, -10.05);   // salon kapısı
  add(r, new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: textTex('SALON', '#f2f2ee', '#23324a', 256, 64, 'bold 40px Arial') }), 0, 4.35, -10.07, 0, Math.PI);
  // iskele rampası (sancak, kapı boşluğunda): iskeleye yanaşınca iner
  const gang = new THREE.Group(); gang.position.set(5.45, 1.95, -15.5); r.add(gang);
  add(gang, new THREE.BoxGeometry(2.3, 0.08, 1.5), M(0x8a8f94, { metalness: 0.6, roughness: 0.5 }), 1.15, 0, 0);
  for (const sz of [-0.72, 0.72]) add(gang, new THREE.BoxGeometry(2.3, 0.05, 0.05), railM, 1.15, 0.9, sz);
  for (const sz of [-0.72, 0.72]) for (const sx of [0.1, 2.2]) add(gang, new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), railM, sx, 0.45, sz);
  gang.rotation.z = 1.35;
  add(r, new THREE.BoxGeometry(6, 2.2, 4.5), white, 0, 8.3, 7);                                // kaptan köşkü
  add(r, new THREE.BoxGeometry(6.05, 0.8, 4.55), win, 0, 8.6, 7);
  add(r, new THREE.CylinderGeometry(1.2, 1.4, 3.8, 14), M(0xd8a21c), 0, 9.3, -3);               // baca (sarı)
  add(r, new THREE.CylinderGeometry(1.25, 1.25, 0.6, 14), M(0x111111), 0, 11.0, -3);
  for (const s of [-1, 1]) { const sign = add(r, new THREE.PlaneGeometry(8, 1.2), new THREE.MeshBasicMaterial({ map: textTex('PENDİK · ADALAR', '#f2f2ee', '#23324a', 512, 77, 'bold 52px Arial') }), s * 5.03, 2.0, -2, 0, s * Math.PI / 2); sign.castShadow = false; }
  add(r, new THREE.CylinderGeometry(0.06, 0.06, 4, 6), M(0xdddddd, { metalness: 0.8 }), 0, 3.9, -22.5);
  add(r, new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide }), -1.2, 5.1, -22.5, 0, Math.PI / 2);
  return { root: r, gang };
}
export function heliModel(kind) {
  const r = new THREE.Group(), police = kind === 'polis';
  const c1 = police ? 0x16244a : 0xf3f3f1, c2 = police ? 0xf2f2f2 : 0xd3121b;
  const skin = M(c1, { metalness: 0.4, roughness: 0.35 }), band = M(c2, { metalness: 0.3, roughness: 0.4 }), dark = M(0x1d1f24, { roughness: 0.6 });
  const fus = add(r, new THREE.SphereGeometry(1, 28, 18), skin, 0, 1.75, 0.3); fus.scale.set(1.25, 1.2, 2.7);
  const st = add(r, new THREE.SphereGeometry(1, 20, 12), band, 0, 1.5, 0.3); st.scale.set(1.27, 0.32, 2.6);
  const glass = add(r, new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2.2), new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.72 }), 0, 1.95, 1.7, 1.25); glass.scale.set(1.12, 1.0, 1.2);
  add(r, new THREE.CylinderGeometry(0.22, 0.42, 6.2, 12), skin, 0, 2.05, -4.6, Math.PI / 2);  // kuyruk konisi
  add(r, new THREE.BoxGeometry(0.12, 1.5, 1.0), band, 0, 2.7, -7.6, 0.35);                     // dikey kuyruk
  add(r, new THREE.BoxGeometry(2.0, 0.08, 0.55), skin, 0, 2.05, -6.6);                         // yatay stabilizör
  add(r, new THREE.BoxGeometry(1.4, 0.55, 1.6), dark, 0, 3.0, -0.1);                            // motor kaportası
  for (const s of [-1, 1]) {
    add(r, new THREE.CylinderGeometry(0.05, 0.05, 3.6, 8), dark, s * 1.05, 0.05, 0.2, Math.PI / 2);   // kızak
    add(r, new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), dark, s * 0.95, 0.5, 1.0, 0, 0, s * 0.35);
    add(r, new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), dark, s * 0.95, 0.5, -0.6, 0, 0, s * 0.35);
  }
  const txt = add(r, new THREE.PlaneGeometry(1.6, 0.55), new THREE.MeshBasicMaterial({ map: textTex(police ? 'POLİS' : '112', null, police ? '#ffffff' : '#d3121b'), transparent: true }), 1.27, 1.95, -0.6, 0, Math.PI / 2); txt.castShadow = false;
  const txt2 = txt.clone(); txt2.position.x = -1.27; txt2.rotation.y = -Math.PI / 2; r.add(txt2);
  const rotor = new THREE.Group(); rotor.position.set(0, 3.45, -0.1); r.add(rotor);
  add(rotor, new THREE.CylinderGeometry(0.18, 0.18, 0.3, 10), dark);
  for (let k = 0; k < 4; k++) { const b = add(rotor, new THREE.BoxGeometry(0.28, 0.04, 5.2), dark, 0, 0.1, 0, 0, k * Math.PI / 2); b.geometry.translate(0, 0, 2.6); }
  const disc = add(rotor, new THREE.CircleGeometry(5.2, 40), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), 0, 0.12, 0, -Math.PI / 2); disc.castShadow = false;
  const tail = new THREE.Group(); tail.position.set(0.18, 2.75, -7.6); r.add(tail);
  for (let k = 0; k < 2; k++) add(tail, new THREE.BoxGeometry(0.03, 1.3, 0.12), dark, 0, 0, 0, k * Math.PI / 2);
  const beacon = add(r, new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.2, 0.2) }), 0, 3.05, -1.0);
  return { root: r, rotor, tail, disc, beacon };
}
function jetModel() {
  const r = new THREE.Group(), grey = M(0x8b949c, { metalness: 0.55, roughness: 0.42 }), dgrey = M(0x5d656c, { metalness: 0.5, roughness: 0.5 }), dark = M(0x1a1c20);
  // gövde: profil döndürme (lathe), burun +z
  const prof = [[0, 7.6], [0.28, 7.0], [0.55, 6.0], [0.78, 4.5], [0.86, 2.5], [0.9, 0], [0.88, -3.5], [0.78, -6.2], [0.62, -7.3]].map(([a, b]) => new THREE.Vector2(a, b));
  const fg = new THREE.LatheGeometry(prof, 24); fg.rotateX(Math.PI / 2); fg.scale(1, 1, -1);
  add(r, fg, grey, 0, 1.75, 0).scale.set(1, 0.85, 1);
  add(r, new THREE.BoxGeometry(1.1, 0.75, 4.2), dgrey, 0, 1.0, 2.6);                           // hava alığı
  const canopy = add(r, new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color: 0xb08a2a, metalness: 0.9, roughness: 0.08, transparent: true, opacity: 0.85 }), 0, 2.45, 3.4); canopy.scale.set(0.5, 0.48, 1.7);
  // kanat: yamuk (delta) ince plaka
  const ws = new THREE.Shape(); ws.moveTo(0, 3.2); ws.lineTo(4.9, -1.2); ws.lineTo(4.9, -2.3); ws.lineTo(0, -3.2); ws.closePath();
  for (const s of [-1, 1]) {
    const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.12, bevelEnabled: false }); wg.rotateX(Math.PI / 2); wg.scale(s, 1, -1);
    add(r, wg, grey, s * 0.6, 1.55, 0);
    const ts = new THREE.Shape(); ts.moveTo(0, 1.2); ts.lineTo(2.6, -0.6); ts.lineTo(2.6, -1.3); ts.lineTo(0, -1.4); ts.closePath();
    const tg = new THREE.ExtrudeGeometry(ts, { depth: 0.08, bevelEnabled: false }); tg.rotateX(Math.PI / 2); tg.scale(s, 1, -1);
    add(r, tg, dgrey, s * 0.55, 1.55, -5.6);
    add(r, new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), M(0xdddddd), s * 5.0, 1.45, -1.6, Math.PI / 2);   // kanat ucu füze rayı
  }
  const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(-2.8, 0); fs.lineTo(-4.3, 3.3); fs.lineTo(-3.3, 3.3); fs.closePath();
  const fin = new THREE.ExtrudeGeometry(fs, { depth: 0.12, bevelEnabled: false }); fin.rotateY(Math.PI / 2); fin.translate(-0.06, 0, 0);
  add(r, fin, grey, 0, 2.3, -3.2);
  const fl = add(r, new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide }), 0.08, 3.9, -6.2, 0, Math.PI / 2); fl.castShadow = false;
  // kırmızı-beyaz rozet
  for (const s of [-1, 1]) {
    const ro = add(r, new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: 0xe30a17 }), s * 3.2, 1.62, -1.0, -Math.PI / 2); ro.castShadow = false;
    const ri = add(r, new THREE.CircleGeometry(0.2, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * 3.2, 1.625, -1.0, -Math.PI / 2); ri.castShadow = false;
  }
  add(r, new THREE.CylinderGeometry(0.62, 0.55, 1.0, 18, 1, true), dark, 0, 1.75, -7.7, Math.PI / 2);   // nozul
  const ab = add(r, new THREE.ConeGeometry(0.5, 4, 16, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, 0.6), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 1.75, -10.0, -Math.PI / 2); ab.castShadow = false;
  // iniş takımı (yerdeyken açık)
  const gear = new THREE.Group(); r.add(gear);
  for (const [x, z] of [[0, 4.6], [-1.3, -1.0], [1.3, -1.0]]) { add(gear, new THREE.CylinderGeometry(0.06, 0.06, 1.0, 6), M(0xcccccc), x, 0.75, z); add(gear, new THREE.CylinderGeometry(0.3, 0.3, 0.22, 14), dark, x, 0.3, z, 0, 0, Math.PI / 2); }
  return { root: r, ab, gear };
}

/* ---------------- ses (taşıt başına sentez) ---------------- */
function makeSound() {
  let ctx = null, src, f, gn, lfo, lfoG, osc, og;
  return {
    start(kind) {
      try {
        if (!ctx) {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
          const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
          src = ctx.createBufferSource(); src.buffer = b; src.loop = true; f = ctx.createBiquadFilter(); gn = ctx.createGain(); gn.gain.value = 0;
          lfo = ctx.createOscillator(); lfoG = ctx.createGain(); lfo.connect(lfoG); lfoG.connect(gn.gain);
          osc = ctx.createOscillator(); osc.type = 'sawtooth'; og = ctx.createGain(); og.gain.value = 0; const of = ctx.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 700;
          src.connect(f); f.connect(gn); gn.connect(ctx.destination); osc.connect(of); of.connect(og); og.connect(ctx.destination);
          src.start(); lfo.start(); osc.start();
        }
        ctx.resume(); this.kind = kind;
      } catch (e) { ctx = null; }
    },
    set(p) {   // p: {noise, freq, q, thump, thumpF, tone, toneF}
      if (!ctx) return; const t = ctx.currentTime;
      gn.gain.setTargetAtTime(p.noise || 0, t, 0.1); f.type = p.type || 'lowpass'; f.frequency.setTargetAtTime(p.freq || 400, t, 0.1); f.Q.value = p.q || 0.7;
      lfo.frequency.setTargetAtTime(p.thumpF || 0.1, t, 0.1); lfoG.gain.setTargetAtTime(p.thump || 0, t, 0.1);
      og.gain.setTargetAtTime(p.tone || 0, t, 0.08); osc.frequency.setTargetAtTime(p.toneF || 60, t, 0.05);
    },
    stop() { if (ctx) { const t = ctx.currentTime; gn.gain.setTargetAtTime(0, t, 0.3); lfoG.gain.setTargetAtTime(0, t, 0.3); og.gain.setTargetAtTime(0, t, 0.2); } },
  };
}

/* ======================= ana modül ======================= */
export function createCrafts(G) {
  const W = G.world, scene = G.scene, list = [];
  const down = new THREE.Vector3(0, -1, 0), _o = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const snd = makeSound();
  // zemin yüksekliği: altındaki kutunun üstü (çatı, iskele) yoksa kara 0, deniz WATER
  function groundAt(x, y, z) {
    _o.set(x, y + 0.6, z); const max = y + 80, t = W.raycast(_o, down, max);
    const top = t < max ? _o.y - t : -1e9;
    const th = G.terrain && G.terrain.h ? G.terrain.h(x, z) : 0;   // tepeler (hills.js)
    return Math.max(top, th, isLand(x, z) || th > 0 ? 0 : WATER);
  }
  // arazi eğimi (0 düz); pist düzlüklerinde ~0, yamaçta büyük
  function terrSlope(x, z) {
    if (!G.terrain || !G.terrain.h) return 0; const h = G.terrain.h, e = 2;
    if (h(x, z) <= 0.01) return 0;
    return Math.hypot(h(x + e, z) - h(x - e, z), h(x, z + e) - h(x, z - e)) / (2 * e);
  }
  // uçuş yolunda 3 sn ileride arazi var mı (uyarı)
  function terrAhead(c, sec) {
    if (!G.terrain || !G.terrain.h) return false;
    for (let k = 1; k <= 6; k++) { const t = sec * k / 6, x = c.pos.x + c.vel.x * t, z = c.pos.z + c.vel.z * t, y = c.pos.y + c.vel.y * t; if (y < G.terrain.h(x, z) + 8) return true; }
    return false;
  }

  const roadSurf = () => M(0x45474b, { roughness: 0.9 });
  const bounds = W.colliders.filter((b) => b.tag === 'bound');
  function collide(p, rad, y, h) { for (const b of bounds) b.broken = true; const r = W.collideCircle(p, rad, y, h, true); for (const b of bounds) b.broken = false; return r; }
  /* ---- pist (denize uzanan beton platform) + iskele bağlantısı ---- */
  {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = '#3a3c40'; x.fillRect(0, 0, 2048, 96);
    for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.06})`; x.fillRect(Math.random() * 2048, Math.random() * 96, 3, 2); }
    x.fillStyle = '#e8e8e8'; for (let k = 80; k < 1970; k += 40) x.fillRect(k, 46, 22, 4);           // orta çizgi
    for (const [x0, sgn] of [[8, 1], [2040, -1]]) for (let k = 0; k < 8; k++) x.fillRect(x0 + sgn * 0 - (sgn < 0 ? 22 : 0), 8 + k * 10, 22, 6);   // eşik "piyano tuşları"
    x.fillRect(0, 2, 2048, 2); x.fillRect(0, 92, 2048, 2);
    x.font = 'bold 30px Arial'; x.save(); x.translate(50, 48); x.rotate(Math.PI / 2); x.textAlign = 'center'; x.fillText('09', 0, 10); x.restore();
    x.save(); x.translate(1998, 48); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillText('27', 0, 10); x.restore();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const L = RUNWAY.x1 - RUNWAY.x0, Wd = RUNWAY.z1 - RUNWAY.z0;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(L, 1.6, Wd), [M(0x5a5c60), M(0x5a5c60), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), M(0x5a5c60), M(0x5a5c60), M(0x5a5c60)]);
    deck.position.set((RUNWAY.x0 + RUNWAY.x1) / 2, -0.8, (RUNWAY.z0 + RUNWAY.z1) / 2); deck.receiveShadow = true; scene.add(deck);
    // kenar ışıkları
    const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.2) }), 70); let n = 0; const m4 = new THREE.Matrix4();
    for (let xx = RUNWAY.x0 + 10; xx < RUNWAY.x1 && n < 70; xx += 30) for (const zz of [RUNWAY.z0 + 1, RUNWAY.z1 - 1]) if (n < 70) lights.setMatrixAt(n++, m4.makeTranslation(xx, 0.15, zz));
    lights.count = n; scene.add(lights);
    const cw = new THREE.Mesh(new THREE.BoxGeometry(CAUSE[1] - CAUSE[0], 1.6, CAUSE[3] - CAUSE[2]), roadSurf());
    cw.position.set((CAUSE[0] + CAUSE[1]) / 2, -0.8, (CAUSE[2] + CAUSE[3]) / 2); cw.receiveShadow = true; scene.add(cw);
    W.addBox(CAUSE[0] - 1, CAUSE[0], CAUSE[2], CAUSE[3], 1.0, 0, 'sea'); W.addBox(CAUSE[1], CAUSE[1] + 1, CAUSE[2], CAUSE[3], 1.0, 0, 'sea');
    const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 1.0, 0.2), M(0xcfd3d6, { metalness: 0.6 }), 60); let rn = 0;
    for (let zz = CAUSE[2] + 2; zz < CAUSE[3] && rn < 60; zz += 4) for (const xx of [CAUSE[0] + 0.2, CAUSE[1] - 0.2]) if (rn < 60) rail.setMatrixAt(rn++, m4.makeTranslation(xx, 0.5, zz));
    rail.count = rn; scene.add(rail);
    // kenar duvarları (yayalar/araçlar denize yürümesin) — iskele girişi açık
    const wall = (x0, x1, z0, z1) => W.addBox(x0, x1, z0, z1, 1.0, 0, 'sea');
    wall(RUNWAY.x0, 150, RUNWAY.z0, RUNWAY.z0 + 1); wall(166, RUNWAY.x1, RUNWAY.z0, RUNWAY.z0 + 1);
    wall(RUNWAY.x0, RUNWAY.x1, RUNWAY.z1 - 1, RUNWAY.z1); wall(RUNWAY.x0 - 1, RUNWAY.x0, RUNWAY.z0, RUNWAY.z1); wall(RUNWAY.x1, RUNWAY.x1 + 1, RUNWAY.z0, RUNWAY.z1);
    for (const b of W.colliders) if (b.tag === 'sea' && b.x0 >= 149 && b.x1 <= 167 && b.z0 > SEA + 100 && b.z0 < SEA + 115) b.broken = true;   // iskele ucu → dolgu yol
    // pist başında kule + bayrak
    const tw = new THREE.Mesh(new THREE.BoxGeometry(5, 14, 5), M(0xdedbd2, { roughness: 0.7 })); tw.position.set(1080, 7, RUNWAY.z1 - 5); scene.add(tw); W.addBox(1077.5, 1082.5, RUNWAY.z1 - 7.5, RUNWAY.z1 - 2.5, 14, 0, 'bld');
    const cab = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3, 6.5), new THREE.MeshStandardMaterial({ color: 0x223040, metalness: 0.5, roughness: 0.1, emissive: 0x5aa0c0, emissiveIntensity: 0.25 })); cab.position.set(1080, 15.5, RUNWAY.z1 - 5); scene.add(cab);
    // dekoratif feribotu gizle (artık sürülebilir olanı var)
    W.group.traverse((o) => { if (o.userData && o.userData.ferry) o.visible = false; });
  }

  /* ---- taşıt tanımları ---- */
  const DEF = {
    moto: { name: 'MOTOSİKLET', enterR: 2.2, L: 2.1, B: 0.8, seatY: 0.62, sit: true, cam: [2.7, 1.15], crime: 0 },
    boat: { name: 'SÜRAT TEKNESİ', enterR: 6.5, L: 6.4, B: 2.3, seatY: 0.55, sit: true, cam: [9, 3], crime: 0 },
    ferry: { name: 'FERİBOT', enterR: 15, L: 46, B: 11, hide: true, cam: [55, 22], crime: 1 },
    heli: { name: 'HELİKOPTER', enterR: 5, L: 12, B: 2.6, hide: true, cam: [16, 5], crime: 1 },
    jet: { name: 'F-16', enterR: 6, L: 15, B: 9.5, hide: true, cam: [20, 5], crime: 4 },
  };
  function make(type, x, z, yaw, opts = {}) {
    const d = DEF[type];
    const m = opts.model ? Object.assign({ ab: new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 })), gear: new THREE.Group() }, opts.model) : type === 'moto' ? motoModel(opts.paint ?? [0xc0141c, 0x1d4fd8, 0x101010, 0xf2c200, 0x2f8f3a][list.length % 5]) : type === 'boat' ? boatModel(opts.paint ?? 0x1d4fd8) : type === 'ferry' ? ferryModel() : type === 'heli' ? heliModel(opts.kind) : jetModel();
    if (!opts.model && m.root) mergeByParent(m.root, collectRefs(m));   // FPS: ~90 parçalı motosiklet → ~25 çizim
    const c = { type, d: opts.def ? Object.assign({}, d, opts.def) : d, ...m, name: opts.name || d.name, spawn: { x, z, yaw, y: opts.y || 0 }, hp: 100, dead: 0 };
    reset(c); scene.add(c.root); list.push(c); return c;
  }
  function reset(c) {
    const s = c.spawn;
    c.pos = new THREE.Vector3(s.x, s.y, s.z); c.vel = new THREE.Vector3(); c.yaw = s.yaw; c.pitch = 0; c.roll = 0;
    c.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.yaw, 0, 'YXZ'));
    c.speed = 0; c.steer = 0; c.r = 0; c.rpm = 0; c.thr = 0; c.collective = 0; c.onGround = true; c.hp = 100; c.dead = 0; c.crashed = false;
    if (c.type === 'boat' || c.type === 'ferry') c.pos.y = WATER;
    c.root.visible = true; c.root.rotation.set(0, s.yaw, 0, 'YXZ'); c.root.position.copy(c.pos);
  }
  // footprint'e (dikdörtgen) uzaklık
  function distTo(c, p) {
    const dx = p.x - c.pos.x, dz = p.z - c.pos.z, s = Math.sin(c.yaw), co = Math.cos(c.yaw);
    const f = dx * s + dz * co, l = dx * co - dz * s;
    return Math.hypot(Math.max(0, Math.abs(f) - c.d.L / 2), Math.max(0, Math.abs(l) - c.d.B / 2)) + Math.max(0, c.pos.y - p.y - 2) * 0.5;
  }

  /* ---- yerleşim ---- */
  const H = W.H;
  function freeSpot(x, z, rad = 1.3) {
    for (let k = 0; k < 40; k++) {
      const a = k * 2.4, rr = k * 0.8, p = new THREE.Vector3(x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr), p0 = p.clone();
      W.collideCircle(p, rad, 0, 1.4, true);
      if (p.distanceTo(p0) < 0.01 && !(W.onRoad && W.onRoad(p.x, p.z))) return p;
    }
    return new THREE.Vector3(x, 0, z);
  }
  for (const [x, z] of [[38, -14], [92, -14], [-62, -14], [176, 226], [-176, 104], [56, 346], [-118, 346], [250, -110]]) { const p = freeSpot(x, z); make('moto', p.x, p.z, Math.random() * 6.28); }
  for (const [x, z] of [[144, SEA + 40], [144, SEA + 75], [-104, SEA + 45], [-44, SEA + 70]]) make('boat', x, z, Math.PI * (Math.random() < 0.5 ? 0 : 1));
  const ferry = make('ferry', -76.6, SEA + 60, 0);
  let dockRopes = [], deckSt = null, deckToast = false;
  /* ---- feribot iskelesi: babalar, usturmaçalar, bilet gişesi, turnike, bank, fener, halatlar ---- */
  {
    const gx = -69.4, dk = new THREE.Group(); scene.add(dk);
    const iron = M(0x1b1d20, { metalness: 0.6, roughness: 0.5 }), tyre = M(0x151515, { roughness: 0.9 });
    const bol = new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.2, 0.05], [0.13, 0.1], [0.11, 0.45], [0.2, 0.52], [0.2, 0.6], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
    for (let z = SEA + 8; z < SEA + 106; z += 9) add(dk, bol, iron, gx, 0, z);
    for (let z = SEA + 12; z < SEA + 104; z += 6) { const t = add(dk, new THREE.TorusGeometry(0.36, 0.14, 8, 14), tyre, -70.12, -0.2, z, 0, Math.PI / 2); t.castShadow = false; }
    // bilet gişesi + turnikeler
    const booth = M(0xd9d4c7, { roughness: 0.6 }), glass = M(0x203040, { roughness: 0.05, metalness: 0.5, emissive: 0xffe2b0, emissiveIntensity: 0.25 });
    add(dk, new THREE.BoxGeometry(2.4, 2.6, 2.0), booth, -62, 1.3, SEA + 12); add(dk, new THREE.BoxGeometry(2.42, 1.0, 1.6), glass, -62, 1.6, SEA + 12);
    add(dk, new THREE.BoxGeometry(2.8, 0.15, 2.4), M(0x23324a), -62, 2.68, SEA + 12);
    add(dk, new THREE.PlaneGeometry(2.2, 0.4), new THREE.MeshBasicMaterial({ map: textTex('İSKELE · BİLET', '#f2f2ee', '#23324a', 512, 92, 'bold 46px Arial') }), -62, 2.3, SEA + 13.02);
    for (let i = 0; i < 4; i++) { add(dk, new THREE.BoxGeometry(0.25, 1.0, 0.9), M(0x9aa0a6, { metalness: 0.7, roughness: 0.3 }), -67 + i * 1.3, 0.5, SEA + 18); }
    W.addBox(-67.15, -66.85, SEA + 17.55, SEA + 18.45, 1.0); W.addBox(-63.25, -62.95, SEA + 17.55, SEA + 18.45, 1.0);
    W.addBox(-63.2, -60.8, SEA + 11, SEA + 13, 2.6);
    const sb = new THREE.Group(); sb.position.set(-58.5, 0, SEA + 30); dk.add(sb);
    add(sb, new THREE.BoxGeometry(0.1, 2.2, 0.1), iron, -0.9, 1.1, 0); add(sb, new THREE.BoxGeometry(0.1, 2.2, 0.1), iron, 0.9, 1.1, 0);
    add(sb, new THREE.PlaneGeometry(1.9, 1.0), new THREE.MeshBasicMaterial({ map: textTex('ADALAR · KADIKÖY  20 dk', '#111418', '#ffd84a', 512, 180, 'bold 44px Arial'), side: THREE.DoubleSide }), 0, 1.75, 0, 0, Math.PI / 2);
    for (const z of [SEA + 36, SEA + 58, SEA + 80]) { add(dk, new THREE.BoxGeometry(0.5, 0.08, 2.4), M(0x7a4a26), -52, 0.46, z); add(dk, new THREE.BoxGeometry(0.06, 0.45, 2.4), M(0x7a4a26), -51.78, 0.7, z); W.addBox(-52.3, -51.7, z - 1.2, z + 1.2, 0.5); }
    for (const z of [SEA + 25, SEA + 55, SEA + 85]) { add(dk, new THREE.CylinderGeometry(0.07, 0.09, 4.2, 8), iron, -55, 2.1, z); const l = add(dk, new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffd9a0, emissiveIntensity: 1.2 }), -55, 4.3, z); l.castShadow = false; }
    // halatlar (feribot yanaşıkken babalara bağlı)
    const ropeM = new THREE.LineBasicMaterial({ color: 0xc8b48a }), ropes = [];
    for (const [bz, lf] of [[SEA + 44, -20], [SEA + 80, 10]]) { const g2 = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 9 }, () => new THREE.Vector3())); const ln = new THREE.Line(g2, ropeM); ln.frustumCulled = false; scene.add(ln); ropes.push({ ln, b: new THREE.Vector3(gx, 0.55, bz), lf }); }
    dockRopes = ropes;
    mergeByParent(dk);   // FPS: iskele babaları/usturmaçaları tek çizimde
  }
  /* ---- feribot güvertesi: yürünür, iskeleden atlanır/rampadan çıkılır, feribotla birlikte taşınır ---- */
  const FD = { y: 1.95, hx: 5.05, f0: -22.5, f1: -10.6, g0: -16.25, g1: -14.75 };
  const fLoc = (x, z) => { const dx = x - ferry.pos.x, dz = z - ferry.pos.z, sn = Math.sin(ferry.yaw), co = Math.cos(ferry.yaw); return { l: dx * co - dz * sn, f: dx * sn + dz * co }; };
  const fW = (l, f) => { const sn = Math.sin(ferry.yaw), co = Math.cos(ferry.yaw); return { x: ferry.pos.x + l * co + f * sn, z: ferry.pos.z - l * sn + f * co }; };
  const deckY = () => ferry.pos.y + FD.y;
  const gangOn = () => (ferry.gangK || 0) > 0.95;
  G.floorFns = G.floorFns || [];
  G.floorFns.push((x, z) => {
    if (ferry.crashed || Math.hypot(x - ferry.pos.x, z - ferry.pos.z) > 30) return null;
    const { l, f } = fLoc(x, z), dy = deckY();
    if (Math.abs(l) < 5.5 && f > -23 && f < 14) return dy;
    if (gangOn() && l >= 5.5 && l < 7.8 && f > FD.g0 - 0.2 && f < FD.g1 + 0.2) return dy + (0.02 - dy) * clamp((l - 5.5) / 2.2, 0, 1);
    return null;
  });
  const seaWalls = W.colliders.filter((b) => b.tag === 'sea' && b.x1 - b.x0 < 1.5 && b.x1 > -71.5 && b.x1 < -69.5);
  function ferryDeck(dt) {
    const pl = P();
    // rampa: iskeleye yanaşık ve durgunken iner
    const pierSide = (() => { const e = fW(7.4, (FD.g0 + FD.g1) / 2); return isLand(e.x, e.z); })();
    const docked = !ferry.crashed && ferry.vel.length() < 0.6 && pierSide;
    ferry.gangK = damp(ferry.gangK || 0, docked ? 1 : 0, 2.2, dt);
    if (ferry.gang) ferry.gang.rotation.z = 1.35 * (1 - ferry.gangK) - 0.36 * ferry.gangK;
    // halatlar
    for (const r of dockRopes) { const a = r.b, e = fW(5.3, r.lf), b = new THREE.Vector3(e.x, deckY() + 0.9, e.z), tight = a.distanceTo(b) < 14 && docked; r.ln.visible = tight; if (!tight) continue;
      const pa = r.ln.geometry.attributes.position; for (let i = 0; i < 9; i++) { const t = i / 8; pa.setXYZ(i, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 0.45, a.z + (b.z - a.z) * t); } pa.needsUpdate = true; }
    const near = pl && !pl.craft && !pl.vehicle && Math.hypot(pl.pos.x - ferry.pos.x, pl.pos.z - ferry.pos.z) < 32;
    for (const b of seaWalls) b.broken = !!near;   // iskele kenarı: feribota atlamak/rampadan geçmek için açık
    if (!pl || pl.craft || pl.vehicle || pl.dead) { deckSt = null; return; }
    if (!near) { deckSt = null; seaFall(pl); return; }
    // taşınma: güvertedeysen feribotun hareketi ve dönüşü seni de taşır
    if (deckSt) { const D = deckSt, w = fW(D.l, D.f); pl.pos.x = w.x + (pl.pos.x - D.wx); pl.pos.z = w.z + (pl.pos.z - D.wz); const dyaw = ferry.yaw - D.yaw; if (dyaw) { pl.yaw = (pl.yaw || 0) + dyaw; } }
    let { l, f } = fLoc(pl.pos.x, pl.pos.z); const dy = deckY();
    const onHull = Math.abs(l) < 5.6 && f > -23.2 && f < 14.2, onGang = gangOn() && l >= 5.3 && l < 7.9 && f > FD.g0 - 0.3 && f < FD.g1 + 0.3;
    if (onHull && pl.pos.y > dy - 0.35) {
      // güverte sınırları: salon duvarı, korkuluk (kapı boşluğu hariç), kıç korkuluğu
      if (f > FD.f1) f = FD.f1;
      if (f < FD.f0) f = FD.f0;
      const inGate = f > FD.g0 && f < FD.g1;
      if (!(inGate && (gangOn() || pl.pos.y > dy + 0.2 || l < -5))) l = clamp(l, -FD.hx, FD.hx);
      if (inGate && l < 0) l = Math.max(l, -FD.hx);   // iskele kapısı yalnız sancakta
      const w = fW(l, f); pl.pos.x = w.x; pl.pos.z = w.z;
      deckSt = { l, f, wx: pl.pos.x, wz: pl.pos.z, yaw: ferry.yaw };
      if (!deckToast) { deckToast = true; G.hud.toast('FERİBOT', 'Güvertedesin. Feribot hareket edince seni de taşır. Kaptan köşkü için F.'); }
    } else if (onGang) { deckSt = { l, f, wx: pl.pos.x, wz: pl.pos.z, yaw: ferry.yaw }; }
    else {
      deckSt = null; seaFall(pl);
    }
  }
  function seaFall(pl) {
    {
      if (!isLand(pl.pos.x, pl.pos.z) && pl.pos.y < 0.3 && !(G.terrain && G.terrain.h && G.terrain.h(pl.pos.x, pl.pos.z) > 0)) {
        if (G.fx.emitN) for (let i = 0; i < 24; i++) G.fx.emitN({ x: pl.pos.x, y: WATER + 0.3, z: pl.pos.z, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, vz: (Math.random() - 0.5) * 3, max: 1.1, size: 0.3, r: 0.9, g: 0.95, b: 1, grav: 1 });
        G.audio.splash ? G.audio.splash() : G.audio.crash && G.audio.crash(0.25, pl.pos);
        const ls = landingSpot({ pos: pl.pos }); pl.pos.set(ls.p.x, 0, ls.p.z); pl.vy = 0; pl.vel && pl.vel.set(0, 0, 0);
        G.hud.toast('DENİZE DÜŞTÜN', 'Sırılsıklam oldun; yüzüp iskeleye çıktın.', 'bad');
      }
    }
  }
  const roofHeli = make('heli', H.helipad.x, H.helipad.z, Math.PI, { kind: '112', name: 'AMBULANS HELİKOPTERİ', y: H.helipad.y });
  make('heli', 230, (RUNWAY.z0 + RUNWAY.z1) / 2, Math.PI / 2, { kind: 'polis', name: 'POLİS HELİKOPTERİ' });
  make('jet', 125, (RUNWAY.z0 + RUNWAY.z1) / 2, Math.PI / 2);
  const roofHeliCrime = 1;

  /* ---- HUD ---- */
  const hud = document.createElement('div'); hud.id = 'craftHud';
  hud.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:25;pointer-events:none;display:none;min-width:420px;padding:10px 16px;background:rgba(14,16,20,.78);border:1px solid rgba(255,255,255,.16);border-radius:10px;font:600 14px Rajdhani,Arial,sans-serif;color:#dff8ff;text-align:center;letter-spacing:.05em';
  document.body.appendChild(hud);
  const HELP = {
    moto: 'W gaz · S ön fren · Space arka fren (kaydırır) · A/D yatış · V kask kamerası · F in',
    boat: 'W ileri · S geri · A/D dümen · F iskeleye/kıyıya yanaşınca in',
    ferry: 'W ileri · S geri · A/D dümen (ağır döner) · F iskeleye yanaşınca in',
    heli: 'Space yüksel · C alçal · W/S burun (ileri/geri) · A/D dönüş · ←/→ yana kay · F yerdeyken in',
    jet: 'Space gaz+ · C gaz−/fren · W burun aşağı · S burun yukarı · A/D yatış · ←/→ dümen · F yerdeyken in',
  };

  /* ---- binme / inme ---- */
  const P = () => G.player;
  // devrik motor: önce yürüyüp kaldır (≈1,4 sn), sonra bin — yerde yatan motora atlayıp tekrar düşme yok
  let lifting = null;
  function liftTick(dt) {
    const L = lifting; if (!L) return; const p = P(), c = L.c;
    if (p.dead || p.vehicle || p.craft || c.crashed) { lifting = null; return; }
    L.t += dt; const k = Math.min(1, Math.max(0, (L.t - 0.25) / 1.15)), e = k * k * (3 - 2 * k);
    p.pos.x = L.at.x; p.pos.z = L.at.z; p.vel && p.vel.set(0, 0, 0); p.yaw += Math.atan2(Math.sin(L.face - p.yaw), Math.cos(L.face - p.yaw)) * Math.min(1, dt * 10);
    if (p.root) { p.root.position.set(p.pos.x, p.pos.y, p.pos.z); p.root.rotation.set(0, p.yaw, 0); }
    p.crK = Math.max(p.crK || 0, 0.9 * Math.sin(Math.min(1, L.t / 1.4) * Math.PI));   // eğilip kaldırma
    c.fallRoll = L.roll0 * (1 - e); c.pos.y = TH(c.pos.x, c.pos.z); c.root.position.set(c.pos.x, c.pos.y + 0.12 * (1 - e), c.pos.z); c.root.rotation.set(0, c.yaw, c.fallRoll, 'YXZ');
    if (L.t >= 1.45) {
      lifting = null; c.fallen = false; c.thrown = null; c.slideV && c.slideV.set(0, 0, 0); c.fallRoll = 0;
      W.collideCircle(c.pos, 0.55, 0, 1.2, true);   // duvara yaslı kaldıysa açığa it
      if (c.stand) c.stand.visible = true; enter(c);
    }
  }
  function enter(c) {
    const p = P(); if (p.vehicle || p.craft || c.crashed || lifting) return;
    if (c.type === 'moto' && (c.fallen || c.thrown)) {
      if (c.slideV && c.slideV.lengthSq() > 0.3) return;   // hâlâ kayıyor
      const side = c.fallSide || 1, lx = Math.cos(c.yaw) * side, lz = -Math.sin(c.yaw) * side;   // motorun üst (sele) tarafında dur
      const at = new THREE.Vector3(c.pos.x - lx * 0.95, 0, c.pos.z - lz * 0.95); W.collideCircle(at, 0.35, 0);
      lifting = { c, t: 0, at, roll0: c.fallRoll || 0, face: Math.atan2(c.pos.x - at.x, c.pos.z - at.z) };
      G.hud.toast(c.name, 'Motoru kaldırıyorsun…', ''); G.audio.pickup && G.audio.pickup();
      return;
    }
    p.craft = c; c.rider = true; p.vel.set(0, 0, 0); p.rig && p.rig.set(null);
    if (c.d.hide) p.root.visible = false;
    else {
      c.root.add(p.root); p.root.rotation.set(0, 0, 0);
      if (c.type === 'moto') {
        if (c.fallen || c.thrown) { c.fallen = false; c.thrown = null; c.slideV && c.slideV.set(0, 0, 0); }
        c.speed = 0; c.roll = 0; c.pitch = 0; c.steer = 0; c.graceT = 2; c.pos.y = TH(c.pos.x, c.pos.z); c.lastX = c.pos.x; c.lastZ = c.pos.z;
        c.pos.y = TH(c.pos.x, c.pos.z); c.root.position.set(c.pos.x, c.pos.y, c.pos.z); c.root.rotation.set(0, c.yaw, 0, 'YXZ');
        p.root.scale.set(1, 1, 1); p.pos.y = 0;
        seatHuman(p.h, 0, 0.8, -0.2, 0); p.h.play('Sit', 0);
        c.pose0 = null; c.prevPost = p.h.post; p.h.post = () => riderPose(c, p.h);
      } else { p.root.position.set(0, c.d.seatY, c.type === 'boat' ? 0.0 : -0.1); p.h.play('Sit', 0.2); }
    }
    if (c.d.crime && !c.stolenOnce) { c.stolenOnce = true; G.crime(c === roofHeli ? roofHeliCrime : c.d.crime, c.type === 'jet' ? 'askeri jet çalındı' : c.name.toLowerCase() + ' çalındı'); }
    if (c.type === 'heli' || c.type === 'jet') { c.engineT = 0; G.hud.toast(c.name, c.type === 'heli' ? 'Motor çalışıyor, rotor devri yükseliyor (≈4 sn). Space ile kalk.' : 'Motor çalıştı. Space ile gaz ver, ~280 km/s\'de S ile burnu kaldır.'); }
    snd.start(c.type); hud.style.display = 'block'; G.hud.prompt(null);
  }
  function landingSpot(c) {
    // en yakın yürünebilir nokta: iskele/pist dikdörtgenleri ve sahil şeridi
    let best = null, bd = 1e9;
    const rects = DECKS.concat([[-1400, 1400, SEA - 7, SEA - 2.5]]);
    for (const [a, b, z0, z1] of rects) {
      const q = new THREE.Vector3(clamp(c.pos.x, a + 1.2, b - 1.2), 0, clamp(c.pos.z, z0 + 1.2, z1 - 1.2)), d = q.distanceTo(_v.set(c.pos.x, 0, c.pos.z));
      if (d < bd) { bd = d; best = q; }
    }
    return { p: best, d: bd };
  }
  function exit(force = false) {
    const p = P(), c = p.craft; if (!c) return;
    if (api.headHidden) { api.headHidden.scale.setScalar(1); api.headHidden = null; }
    let spot = null;
    if (c.type === 'moto') { if (Math.abs(c.speed) > 3 && !force) { G.hud.toast(c.name, 'Önce yavaşla (S fren).', 'bad'); return; } c.speed = 0; p.h.post = c.prevPost || null; const s = new THREE.Vector3(Math.cos(c.yaw) * 0.85, 0, -Math.sin(c.yaw) * 0.85); spot = c.pos.clone().add(s); spot.y = TH(spot.x, spot.z); }
    else if (c.type === 'ferry') { const w = fW(0, -16.5); spot = new THREE.Vector3(w.x, 0, w.z); }
    else if (c.type === 'boat') {
      const ls = landingSpot(c);
      if (ls.d > c.d.enterR + 3 && !force) { G.hud.toast(c.name, 'Burada inemezsin: bir iskeleye ya da sahile yanaş.', 'bad'); return; }
      spot = ls.p;
    } else {
      if (!force && (!c.onGround || c.vel.length() > 3)) { G.hud.toast(c.name, 'Havadayken inemezsin. Önce yere in ve dur.', 'bad'); return; }
      const nearHosp = Math.hypot(c.pos.x - H.helipad.x, c.pos.z - H.helipad.z) < 30;
      if (c.pos.y > 5 && nearHosp) spot = G.roofLift ? new THREE.Vector3(c.pos.x + 4.5, G.roofLift.ROOF.y, c.pos.z) : new THREE.Vector3(H.main.x, 0, H.main.z + 3);   // hastane çatısı: pistin yanına in (asansörle lobiye)
      else if (c.pos.y > 2.5 && !force) { G.hud.toast(c.name, 'Bu çatıdan aşağı inemezsin. Yere ya da hastane pistine in.', 'bad'); return; }
      else { const s = new THREE.Vector3(-Math.cos(c.yaw), 0, Math.sin(c.yaw)).multiplyScalar(c.d.B / 2 + 1.6); spot = c.pos.clone().add(s); spot.y = TH(spot.x, spot.z); }
    }
    if (force && !spot) spot = c.pos.clone().setY(0);
    if (spot.y < 0) spot.y = 0;
    scene.attach(p.root); p.root.visible = true; p.root.scale.set(1, 1, 1); p.root.rotation.set(0, c.yaw, 0);
    p.pos.copy(spot); p.pos.y = spot.y > 40 ? spot.y : TH(spot.x, spot.z); p.yaw = c.yaw; p.vel.set(0, 0, 0); p.craft = null; c.rider = false; p.h.play('Idle', 0.2);
    W.collideCircle(p.pos, 0.35, 0);
    snd.stop(); hud.style.display = 'none';
  }
  function hitBuilding(c, sp) {
    const add = Math.min(1, sp / 22 + 0.35);
    c.dmg = Math.min(1, (c.dmg || 0) + add);
    G.audio.crash && G.audio.crash(0.8, c.pos); G.shake && G.shake(0.7); G.fx.debris && G.fx.debris(c.pos.clone().setY(c.pos.y + 2), 10, 0x2a2a2a); G.fx.spark && G.fx.spark(c.pos.clone().setY(c.pos.y + 3));
    if (c.rider) G.hud.toast('KONTROL KAYBI!', 'Helikopter binaya çarptı ve dönüyor. Gazı kesme: C ile yavaşça alçal, düz bir yere in (dikey hız 7 m/s altı).', 'bad');
  }
  function crash(c, severity) {
    if (c.crashed) return;
    c.crashed = true; c.hp = 0; c.dead = 0;
    G.fx.explosion(c.pos.clone().setY(Math.max(c.pos.y, 0) + 1)); G.fx.debris && G.fx.debris(c.pos, 14, 0x1a1715); G.shake && G.shake(0.6);
    G.audio.crash && G.audio.crash(1, P().pos);
    for (const p of G.peds) if (!p.dead && p.pos.distanceTo(c.pos) < 8) p.kill(true);
    const pl = P();
    if (pl.craft === c) { exit(true); if (severity > 1.5) pl.hurt(999); else pl.hurt(35 + severity * 30); }
    else if (pl.pos.distanceTo(c.pos) < 8) pl.hurt(50);
  }

  /* ---- fizik ---- */
  const I = () => G.input;
  function ctrlKeys(c) {
    const i = I(), rider = c.rider && !G.modal;
    const k = (code) => rider && i.k(code);
    return { w: k('KeyW'), s: k('KeyS'), a: k('KeyA'), d: k('KeyD'), up: k('Space'), dn: k('KeyC'), l: k('ArrowLeft'), r: k('ArrowRight') };
  }
  // motosiklet: tek iz (bisiklet) modeli. Fren: ön ~1 g (ıslakta 0,7 g), arka ~0,45 g + kayma; motor freni gaz kapalıyken.
  // Tünelleme olmasın diye hareket 25 cm'lik alt adımlarla yapılır; ön tekerlek noktası da ayrıca çarpışma testinden geçer.
  const TH = (x, z) => (G.terrain && G.terrain.h ? G.terrain.h(x, z) : 0);
  function moto(c, dt, K) {
    if (c.fallen) return motoSlide(c, dt);
    const m = 230, v = c.speed, wet = G.wetK > 0.3, mu = wet ? 0.72 : 1.0;
    const thrK = K.w ? 1 : 0, front = K.s && v > 0.3 ? 1 : 0, rear = K.up && v > 0.3 ? 1 : 0;
    c.brk = damp(c.brk || 0, front, 22, dt);   // fren anında tutar
    // gaz kademeli açılır/kapanır (tuşta bile ani tekme yok)
    c.thrS = damp(c.thrS || 0, thrK, thrK > (c.thrS || 0) ? 4.5 : 10, dt); const thr = c.thrS;
    const lean0 = c.lean || 0, sp0 = Math.abs(v);
    // çekiş sınırı: arka lastik ~0,85 g (ıslakta daha az), yatıkken tutunmanın bir kısmı viraja gider
    const Ftrac = m * g * 0.85 * mu * (1 - Math.min(0.6, Math.abs(Math.sin(lean0)) * 0.9));
    const Fdrive = thr * Math.min(Ftrac, 70000 / Math.max(sp0, 1));
    const Fdrag = 0.5 * RHO * 0.62 * v * Math.abs(v) + 0.018 * m * g * Math.sign(v);
    let a = (Fdrive - Fdrag) / m;
    if (thr < 0.1 && Math.abs(v) > 1) a -= Math.sign(v) * (1.8 + Math.abs(v) * 0.05) * (1 - thr * 8);   // motor freni
    if (v > 0.3) a -= c.brk * (wet ? 12.5 : 15.5) * mu * (1 - Math.abs(Math.sin(lean0)) * 0.5) + rear * 6.5 * mu;   // ABS; yatıkken fren biraz az tutar
    else if (K.s) a = Math.max(a - 2.5, (-2.2 - v) * 2);                                // geri it (yavaş)
    let ns = v + a * dt; if (v > 0 && ns < 0 && !K.s) ns = 0; if (v > 0.3 && ns < 0 && K.s && c.brk > 0.5) ns = 0;
    c.speed = ns; if (thr < 0.05 && !K.s && Math.abs(c.speed) < 0.2) c.speed = 0;
    const steerIn = (K.a ? 1 : 0) - (K.d ? 1 : 0), sp = Math.abs(c.speed);
    // düşük hız: gidonla (park, manevra). Hız arttıkça: önce yatar, dönüşü yatış belirler (yr = g·tan(yatış)/v)
    const dmax = 0.6 / (1 + sp * 0.12) * (1 + c.brk * 0.6);
    c.steer = damp(c.steer, steerIn * dmax, 8, dt);
    const yrK = c.speed * Math.tan(c.steer) / 1.43;
    const leanMax = Math.min(0.82, Math.atan(mu * 1.05)) * (1 - c.brk * 0.3);      // kuru ~46°, ıslak ~37°
    const leanWant = steerIn * leanMax * clamp((sp - 2) / 9, 0, 1) * Math.sign(c.speed || 1);
    c.lean = damp(lean0, leanWant, steerIn ? 3.2 + 1.5 / (1 + sp * 0.08) : 4.5, dt);  // yatışa giriş birkaç onda bir saniye sürer; bırakınca toparlanır
    const yrL = sp > 0.5 ? g * Math.tan(c.lean) / c.speed * Math.sign(c.speed) * Math.sign(c.speed) : 0;
    const w = clamp((sp - 3) / 6, 0, 1);
    let yr = yrK * (1 - w) + yrL * w;
    if (rear && sp > 4) yr += steerIn * Math.min(1.1, sp * 0.06);                       // arka fren kaydırma (drift)
    const grip = mu * g * (1 + c.brk * 0.15), lat = Math.abs(c.speed * yr);
    if (lat > grip * 1.1) yr *= grip * 1.1 / lat;
    c.yaw += yr * dt;
    c.roll = damp(c.roll, -Math.atan(c.speed * yr / g), 10, dt);
    // fren dalışı / kalkışta ön hafifler (sert gazda küçük şaha kalkma)
    const lift = Math.max(0, a - 5) * 0.012 * Math.max(0, 1 - sp / 16);
    c.pitch = damp(c.pitch, c.brk * 0.05 * Math.min(1, sp / 8) - thr * 0.015 * Math.max(0, 1 - sp / 12) - Math.min(0.12, lift), 7, dt);
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    // alt adımlı hareket + çarpışma (gövde merkezi ve ön tekerlek)
    c.lastX = c.pos.x; c.lastZ = c.pos.z;
    const dist = c.speed * dt, nSub = Math.max(1, Math.ceil(Math.abs(dist) / 0.25)); let hit = false, carHit = null;
    const tip = new THREE.Vector3();
    for (let k = 0; k < nSub && !carHit; k++) {
      c.pos.x += fx * dist / nSub; c.pos.z += fz * dist / nSub;
      if (W.collideCircle(c.pos, 0.38, 0, 1.3, true)) hit = true;
      tip.set(c.pos.x + fx * 0.85 * Math.sign(c.speed || 1), 0, c.pos.z + fz * 0.85 * Math.sign(c.speed || 1)); const t0 = tip.clone();
      if (W.collideCircle(tip, 0.22, 0, 1.2, true)) { hit = true; c.pos.x += tip.x - t0.x; c.pos.z += tip.z - t0.z; }
      for (const v2 of G.vehicles) { const dx = c.pos.x - v2.pos.x, dz = c.pos.z - v2.pos.z, s2 = Math.sin(v2.yaw), c2 = Math.cos(v2.yaw), f = dx * s2 + dz * c2, l = dx * c2 - dz * s2;
        if (Math.abs(f) < v2.spec.len / 2 + 0.5 && Math.abs(l) < v2.spec.wid / 2 + 0.3) { carHit = v2; c.pos.x -= fx * dist / nSub; c.pos.z -= fz * dist / nSub; break; } }
    }
    let impact = sp;
    if (hit && !carHit) { const mv = new THREE.Vector3(c.pos.x - c.lastX, 0, c.pos.z - c.lastZ); const want = new THREE.Vector3(fx, 0, fz).multiplyScalar(dist); const lost = want.clone().sub(mv); impact = lost.length() / Math.max(dt, 1e-3); }
    if (carHit) { const rv = new THREE.Vector3(fx * c.speed - (carHit.vx || 0), 0, fz * c.speed - (carHit.vz || 0)); impact = rv.length(); }
    if (c.graceT > 0) c.graceT -= dt; if (c.wallT > 0) c.wallT -= dt;
    if ((hit || carHit) && (impact < 12 || c.graceT > 0) && c.rider) {
      if (hit && !carHit) {   // sıyırma: duvar boyunca kay, yönünü duvara paralel toparla (yapışıp kalmasın)
        const mvx = c.pos.x - c.lastX, mvz = c.pos.z - c.lastZ, ml = Math.hypot(mvx, mvz), ratio = Math.abs(dist) > 1e-4 ? clamp(ml / Math.abs(dist), 0, 1) : 0;
        const fresh = (c.wallT || 0) <= 0; c.wallT = 0.2;   // ilk temas: darbe kaybı; süren sürtünme: zamana bağlı hafif yavaşlama
        if (fresh) c.speed *= 0.55 + 0.42 * ratio; else c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), (2 + 7 * (1 - ratio)) * dt);
        if (ml > 1e-3 && c.speed > 1) { let dy = Math.atan2(mvx, mvz) - c.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); c.yaw += clamp(dy, -0.5, 0.5) * 0.6; }
        c.lean = (c.lean || 0) * 0.6;
      } else c.speed *= 0.5;
      G.shake && G.shake(0.1); hit = false; carHit = null; }
    if ((hit || carHit) && impact >= 12 && c.rider) {
      if (carHit) { carHit.damage && carHit.damage(sp * 0.5, true); carHit.vx += fx * sp * 0.08; carHit.vz += fz * sp * 0.08; }
      return motoFall(c, carHit ? 'over' : 'wall', new THREE.Vector3(fx, 0, fz).multiplyScalar(c.speed));
    }
    if (hit || carHit) { c.speed *= -0.2; G.shake && G.shake(0.08); }
    if (sp > 5) for (const p of G.peds) if (!p.dead && Math.hypot(p.pos.x - c.pos.x, p.pos.z - c.pos.z) < 0.9) { p.hit(sp * 3.5, c.pos.clone(), true, new THREE.Vector3(fx, 0.3, fz), null, 'car'); c.speed *= 0.7; G.street && G.street.event(c.pos, 'car'); if (sp > 24 && c.rider) return motoFall(c, 'over', new THREE.Vector3(fx, 0, fz).multiplyScalar(c.speed)); }
    c.wheels[0].rotation.x += c.speed * dt / 0.305; c.wheels[1].rotation.x += c.speed * dt / 0.315;
    if (c.steerRef) c.steerRef.rotation.y = c.steer * 1.6;
    if (c.stand) c.stand.visible = !c.rider;
    { const th = TH(c.pos.x, c.pos.z); c.pos.y = th;
      if (th > 0.01) {   // tepe yolu: eğime göre burun açısı + yokuşta yerçekimi
        const f = 1.2, ah = TH(c.pos.x + Math.sin(c.yaw) * f, c.pos.z + Math.cos(c.yaw) * f), bh = TH(c.pos.x - Math.sin(c.yaw) * f, c.pos.z - Math.cos(c.yaw) * f), sl = (ah - bh) / (2 * f);
        c.slopeP = damp(c.slopeP || 0, -Math.atan(sl), 10, dt); c.speed -= 9.8 * Math.sin(Math.atan(sl)) * dt * 0.9;
      } else c.slopeP = damp(c.slopeP || 0, 0, 10, dt); }
    c.root.position.set(c.pos.x, c.pos.y, c.pos.z); c.root.rotation.set(c.pitch + (c.slopeP || 0), c.yaw, c.rider ? c.roll : 0.16, 'YXZ');
    c.rpm = sp;
    if (c.rider) {
      snd.set({ tone: 0.05 + thr * 0.05, toneF: 38 + sp * 3.2 + thr * 25, noise: 0.03 + thr * 0.03 + c.brk * 0.02, freq: 900, type: 'bandpass', q: 1.2 });
      if ((c.brk > 0.8 && sp > 12 && wet) || (rear && sp > 6)) { const bx = c.pos.x - fx * 0.86, bz = c.pos.z - fz * 0.86; G.fx.emitN && Math.random() < 0.5 && G.fx.emitN({ x: bx, y: 0.1, z: bz, vx: (Math.random() - 0.5), vy: 0.6, vz: (Math.random() - 0.5), max: 0.8, size: 0.35, r: 0.75, g: 0.75, b: 0.75, grav: -0.2 }); }
    }
  }
  // düşüş: sürücü fırlar (balistik + yuvarlanma + sürtünmeyle kayma), motor yan yatıp kıvılcım saçarak kayar
  function motoFall(c, kind, vel) {
    const pl = P(), sp = vel.length();
    c.fallen = true; c.fallT = 0; c.speed = 0; c.pitch = 0; c.steer = 0; c.slideV = vel.clone().multiplyScalar(kind === 'low' ? 0.95 : 0.25); c.fallRoll = c.roll || (Math.random() < 0.5 ? -1 : 1) * 0.3; c.fallSide = Math.sign(c.fallRoll || 1);
    c.speed = 0; c.brk = 0;
    G.audio.crash && G.audio.crash(Math.min(1, 0.3 + sp / 30), pl.pos); G.shake && G.shake(Math.min(0.7, sp / 40));
    if (pl.craft !== c) return;
    // sürücüyü motordan ayır: dünya koordinatına al
    scene.attach(pl.root); pl.h.post = c.prevPost || null; if (api.headHidden) { api.headHidden.scale.setScalar(1); api.headHidden = null; }
    const f = vel.clone().setY(0).normalize(), Rv = new THREE.Vector3();
    // gerçekçi fırlama: sürücü motorun hızının bir kısmıyla öne savrulur, en fazla 1–1.5 m yükselir (gidon üstü); asfaltta kayarak durur
    if (kind === 'over') Rv.copy(f).multiplyScalar(Math.min(sp * 0.55, 20)).setY(Math.min(2.2 + sp * 0.04, 4.2));   // gidonun üstünden
    else if (kind === 'wall') Rv.copy(f).multiplyScalar(-Math.min(1 + sp * 0.03, 2.5)).setY(Math.min(1 + sp * 0.03, 2.4)); // duvara çarpıp geri seker
    else Rv.copy(f).multiplyScalar(Math.min(sp * 0.85, 24)).setY(0.4);                          // low-side: yere yatıp kayar
    c.thrown = { pos: pl.root.position.clone().setY(0.9), vel: Rv, spin: new THREE.Vector3(kind === 'low' ? 0 : -Math.min(3 + sp * 0.12, 8), (Math.random() - 0.5) * 3, kind === 'low' ? c.fallSide * 6 : (Math.random() - 0.5) * 4), rot: new THREE.Euler(0, c.yaw, 0, 'YXZ'), t: 0, ground: false, rest: 0, dmg: Math.round(Math.min(75, 6 + sp * (kind === 'low' ? 1.0 : 1.7))) };
    pl.h.play('Idle', 0.1);
    G.hud.toast('KAZA', kind === 'low' ? 'Lastik tutunmayı kaybetti, yere yattın!' : kind === 'over' ? 'Gidonun üstünden uçtun!' : 'Duvara çarptın!', 'bad');
  }
  function motoSlide(c, dt) {
    c.fallT += dt;
    const v = c.slideV, sp = v.length();
    if (sp > 0.05) {
      const dec = Math.min(sp, 5.5 * dt); v.multiplyScalar((sp - dec) / sp);
      const nSub = Math.max(1, Math.ceil(sp * dt / 0.25));
      for (let k = 0; k < nSub; k++) { c.pos.x += v.x * dt / nSub; c.pos.z += v.z * dt / nSub; if (W.collideCircle(c.pos, 0.45, 0, 0.8, true)) { v.multiplyScalar(0.3); break; } }
      if (sp > 2 && Math.random() < 0.8) { const s0 = new THREE.Vector3(c.pos.x, 0.05, c.pos.z); G.fx.spark ? G.fx.spark(s0) : null; }
      c.yaw += (Math.random() - 0.5) * sp * 0.02;
    }
    c.fallRoll = damp(c.fallRoll, c.fallSide * 1.42, 6, dt);
    c.pos.y = TH(c.pos.x, c.pos.z); c.root.position.set(c.pos.x, c.pos.y + 0.12, c.pos.z); c.root.rotation.set(0, c.yaw, c.fallRoll, 'YXZ');
    if (c.stand) c.stand.visible = false;
    if (c.rider) snd.set({ noise: Math.min(0.12, sp * 0.012), freq: 2400, type: 'bandpass', q: 0.7, tone: 0 });
    // sürücü
    const T = c.thrown, pl = P();
    if (T && pl.craft === c) {
      T.t += dt;
      if (!T.ground) {
        T.vel.y -= g * dt; T.vel.multiplyScalar(Math.exp(-0.25 * dt));   // hava direnci (insan vücudu)
        const nSub = Math.max(1, Math.ceil(T.vel.length() * dt / 0.2));
        for (let k = 0; k < nSub; k++) {
          T.pos.addScaledVector(T.vel, dt / nSub);
          const b0 = T.pos.clone(); if (W.collideCircle(T.pos, 0.35, Math.max(0, T.pos.y - 0.5), 1.0)) { const n = T.pos.clone().sub(b0).setY(0).normalize(); const vn = T.vel.dot(n); if (vn < 0) T.vel.addScaledVector(n, -1.4 * vn); T.vel.multiplyScalar(0.55); }
        }
        T.rot.x += T.spin.x * dt; T.rot.y += T.spin.y * dt; T.rot.z += T.spin.z * dt;
        if (T.pos.y <= TH(T.pos.x, T.pos.z) + 0.15 && T.vel.y < 0) {
          if (Math.abs(T.vel.y) > 3) { T.vel.y = -T.vel.y * 0.15; T.vel.x *= 0.7; T.vel.z *= 0.7; T.spin.multiplyScalar(0.5); G.audio.crash && G.audio.crash(0.25, T.pos); G.shake && G.shake(0.2); G.fx.blood && T.dmg > 30 && G.fx.blood(T.pos.clone().setY(0), 0.4); }
          else { T.ground = true; T.pos.y = TH(T.pos.x, T.pos.z) + 0.15; T.vel.y = 0; T.rot.set(0, T.rot.y, 0, 'YXZ'); pl.h.force ? pl.h.force('Dead', 0.25) : pl.h.play('Dead', 0.25); pl.hurt(T.dmg); }
        }
      } else {
        // yerde kayma: asfaltta μ≈0,6; yuvarlanma kıvrılarak sırt üstü yatışa döner
        const hs = Math.hypot(T.vel.x, T.vel.z), dec = Math.min(hs, 0.6 * g * dt);
        if (hs > 0.01) { T.vel.x *= (hs - dec) / hs; T.vel.z *= (hs - dec) / hs; }
        const b0 = T.pos.clone(); T.pos.x += T.vel.x * dt; T.pos.z += T.vel.z * dt; if (W.collideCircle(T.pos, 0.35, 0, 1.0)) { T.vel.multiplyScalar(0.2); }
        T.rot.x = 0; T.rot.z = 0; T.rot.y += (hs > 1 ? T.spin.y * 0.3 : 0) * dt;
        if (hs < 0.15) T.rest += dt;
      }
      { const tg = TH(T.pos.x, T.pos.z); pl.root.position.set(T.pos.x, T.ground ? tg : Math.max(tg + 0.25, T.pos.y - 0.15 + 0.55 * Math.abs(Math.sin(T.rot.x))), T.pos.z); } pl.root.rotation.copy(T.rot);
      pl.pos.set(T.pos.x, 0, T.pos.z);
      pl.h.update(dt);
      if (pl.dead) { c.thrown = null; pl.craft = null; c.rider = false; hud.style.display = 'none'; snd.stop(); return; }
      if (T.rest > 1.6) {   // kalk
        c.thrown = null; pl.craft = null; c.rider = false; pl.root.rotation.set(0, T.rot.y, 0); pl.pos.set(T.pos.x, 0, T.pos.z); pl.yaw = T.rot.y; pl.vel.set(0, 0, 0);
        W.collideCircle(pl.pos, 0.35, 0); pl.h.play('Idle', 0.4); hud.style.display = 'none'; snd.stop();
        G.hud.toast('AYAĞA KALKTIN', T.dmg > 40 ? 'Her yerin sızlıyor. Kask takmak lazımmış.' : 'Toz toprak içindesin ama ayaktasın.', T.dmg > 40 ? 'bad' : '');
      }
    }
    if (sp < 0.05 && !c.thrown && c.fallT > 1.5) c.slideV.set(0, 0, 0);
  }
  // sürücü duruşu: eller elciklerde, ayaklar basamaklarda, gövde öne eğik (spor sürüş)
  const _g = new THREE.Vector3(), _pole = new THREE.Vector3(), _hd = new THREE.Vector3();
  function riderPose(c, h) {
    const b = (n) => h.bone(n);
    const sp = b('spine'), nk = b('neck');
    if (!c.pose0 || c.pose0.h !== h) c.pose0 = { h, sp: sp && sp.quaternion.clone(), nk: nk && nk.quaternion.clone() };
    if (sp) { sp.quaternion.copy(c.pose0.sp); sp.rotateX(0.32 + (c.brk || 0) * 0.06); }
    if (nk) { nk.quaternion.copy(c.pose0.nk); nk.rotateX(-0.22); }
    c.root.updateMatrixWorld(true);
    const right = new THREE.Vector3(-1, 0, 0).transformDirection(c.root.matrixWorld), fwd = new THREE.Vector3(0, 0, 1).transformDirection(c.root.matrixWorld), up = new THREE.Vector3(0, 1, 0).transformDirection(c.root.matrixWorld);
    const sides = [['L', 0, -1], ['R', 1, 1]];
    for (const [S, i, sg] of sides) {
      _g.copy(c.grips[i]); c.steerRef.localToWorld(_g.set(c.grips[i].x, 0.1, -0.04));
      _pole.copy(up).multiplyScalar(-0.6).addScaledVector(right, sg * 0.8).addScaledVector(fwd, -0.3);
      _hd.copy(fwd).addScaledVector(up, -0.2).normalize();
      solveArmFn && solveArmFn(b('upperarm.' + S), b('forearm.' + S), b('hand.' + S), _g, _pole, _hd);
      const peg = c.root.localToWorld(c.pegs[i].clone());
      _pole.copy(fwd).addScaledVector(up, 0.4).addScaledVector(right, sg * 0.3);
      solveArmFn && solveArmFn(b('thigh.' + S), b('shin.' + S), b('foot.' + S), peg, _pole, fwd);
    }
  }
  function boat(c, dt, K) {
    const ferry = c.type === 'ferry', m = ferry ? 4.0e5 : 1800, Tmax = ferry ? 2.6e5 : 12000;
    const c2 = ferry ? 3200 : 30, cs = ferry ? 2.0e4 : 900;   // ileri / yanal hidrodinamik sürükleme (∝ v²)
    c.thr = damp(c.thr, (K.w ? 1 : 0) - (K.s ? 0.45 : 0), ferry ? 0.5 : 2.5, dt);
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
    const u = c.vel.x * fx + c.vel.z * fz, w = c.vel.x * rx + c.vel.z * rz;
    const Fu = c.thr * Tmax - c2 * u * Math.abs(u) - (ferry ? 2000 : 60) * u, Fw = -cs * w * Math.abs(w) - (ferry ? 8000 : 300) * w;
    c.vel.x += (fx * Fu + rx * Fw) / m * dt; c.vel.z += (fz * Fu + rz * Fw) / m * dt;
    // dümen: dönme hızı pervane akışı ve ileri hızla ölçeklenir; yaw ataleti birinci dereceden
    const steerIn = (K.a ? 1 : 0) - (K.d ? 1 : 0), flow = clamp((Math.abs(u) + Math.abs(c.thr) * (ferry ? 1.5 : 4)) / (ferry ? 6 : 9), 0, 1);
    const rT = steerIn * (ferry ? 0.11 : 0.75) * flow * (u < -0.3 ? -1 : 1);
    c.r = damp(c.r, rT, ferry ? 0.35 : 2.2, dt); c.yaw += c.r * dt;
    c.pos.x += c.vel.x * dt; c.pos.z += c.vel.z * dt;
    // kıyı, iskele ve pist duvarları; harita sınırı
    const pre = c.pos.clone(); let hit = false;
    for (const t of [-0.38, 0, 0.38]) { const pp = new THREE.Vector3(c.pos.x + fx * c.d.L * t, 0, c.pos.z + fz * c.d.L * t), p0 = pp.clone(); if (collide(pp, c.d.B / 2, -1.5, 3)) { hit = true; c.pos.x += pp.x - p0.x; c.pos.z += pp.z - p0.z; } }
    if (c.pos.z < SEA + 2 + c.d.B / 2) { c.pos.z = SEA + 2 + c.d.B / 2; hit = true; }
    c.pos.x = clamp(c.pos.x, -1450, 1450); c.pos.z = Math.min(c.pos.z, SEA + 1150);
    if (hit) { const sp = c.vel.length(); if (sp > (ferry ? 3 : 7) && c.rider) { G.shake && G.shake(ferry ? 0.3 : 0.2); G.audio.crash && G.audio.crash(ferry ? 0.6 : 0.3, P().pos); if (!ferry) P().hurt(sp * 0.8); } c.vel.multiplyScalar(-0.2); }
    // yüzme: dalga yüksekliği, planing (hızla baş kalkar), dönüşte yatış
    const t = G.t, wave = Math.sin(c.pos.x * 0.09 + t * 1.1) * 0.18 + Math.sin(c.pos.z * 0.13 + t * 0.8) * 0.12;
    const plane = ferry ? 0 : clamp((Math.abs(u) - 4) / 8, 0, 1);
    c.pos.y = WATER + 0.15 + wave * (ferry ? 0.3 : 1) + plane * 0.25;
    c.pitch = damp(c.pitch, -plane * 0.09 + Math.cos(c.pos.z * 0.13 + t * 0.8) * (ferry ? 0.004 : 0.04), 3, dt);
    c.roll = damp(c.roll, (ferry ? -c.r * 0.4 : -c.r * Math.abs(u) * 0.025) + Math.sin(t * 0.9 + c.pos.x * 0.05) * (ferry ? 0.006 : 0.03), 3, dt);
    c.root.position.copy(c.pos); c.root.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ');
    c.speed = u;
    if (c.rider) snd.set({ tone: ferry ? 0.05 : 0.04 + Math.abs(c.thr) * 0.05, toneF: (ferry ? 32 : 55) + Math.abs(c.thr) * (ferry ? 12 : 70), noise: 0.03 + Math.abs(u) * 0.004, freq: 500, type: 'lowpass' });
    // köpük izi
    if (Math.abs(u) > 3 && G.fx.emitN && Math.random() < (ferry ? 0.9 : 0.6)) G.fx.emitN({ x: c.pos.x - fx * c.d.L * 0.5 + (Math.random() - 0.5) * c.d.B, y: WATER + 0.25, z: c.pos.z - fz * c.d.L * 0.5 + (Math.random() - 0.5) * c.d.B, vx: (Math.random() - 0.5), vy: 0.4, vz: (Math.random() - 0.5), max: ferry ? 2.5 : 1.2, size: ferry ? 0.8 : 0.35, r: 0.9, g: 0.95, b: 1, grav: 0.5 });
  }
  function heli(c, dt, K) {
    const m = 2900;
    // motor/rotor: binince devir ~4 sn'de yükselir; inince yavaşça düşer
    c.rpm = damp(c.rpm, c.rider ? 1 : 0, c.rider ? 0.6 : 0.25, dt);
    let lift = c.rpm * c.rpm;   // itki ∝ devir²
    // ÇARPMA SONRASI KONTROL KAYBI: kuyruk rotoru/pervane hasarlı → gövde kendi etrafında döner, itki düşer, sallanır
    if (c.dmg > 0) { lift *= 1 - 0.45 * c.dmg; c.spinV = (c.spinV || 0) + dt * 2.2 * c.dmg; c.yaw += c.spinV * dt; c.spinV = Math.min(c.spinV, 4.5 * c.dmg);
      c.roll += Math.sin(G.t * 7.3) * 0.5 * c.dmg * dt; c.pitch += Math.sin(G.t * 5.1 + 1) * 0.4 * c.dmg * dt;
      if (Math.random() < 0.5) G.fx.emitN && G.fx.emitN({ x: c.pos.x, y: c.pos.y + 1.5, z: c.pos.z, vx: (Math.random() - 0.5), vy: 1.2, vz: (Math.random() - 0.5), max: 2.2, size: 0.6, grow: 2.2, r: 0.12, g: 0.12, b: 0.12, a: 0.55, drag: 0.8 });
      if (c.rider && G.t - (c.dmgT || 0) > 2.5) { c.dmgT = G.t; G.audio.beep && G.audio.beep(880, 0.15, 0.08); } }
    // tutum: W/S burun, ←/→ yana yatış; A/D sapma (kuyruk rotoru). Hızla birlikte dönüşe yatar.
    const hs = Math.hypot(c.vel.x, c.vel.z), yawIn = (K.a ? 1 : 0) - (K.d ? 1 : 0);
    const uF = c.vel.x * Math.sin(c.yaw) + c.vel.z * Math.cos(c.yaw), uR = c.vel.x * Math.cos(c.yaw) - c.vel.z * Math.sin(c.yaw);
    const pT = c.onGround ? 0 : (K.w ? 0.32 : K.s ? -0.24 : clamp(-uF * 0.014, -0.14, 0.14));   // stabilizatör: kol bırakılınca burnu kaldırıp yavaşlar
    const rAuto = K.l || K.r || yawIn ? 0 : clamp(uR * 0.014, -0.12, 0.12);
    const rT = c.onGround ? 0 : ((K.r ? 0.28 : 0) - (K.l ? 0.28 : 0)) - yawIn * 0.28 * clamp(hs / 25, 0, 1) + rAuto;
    c.pitch = damp(c.pitch, pT, 2.2, dt); c.roll = damp(c.roll, rT, 2.2, dt);
    c.yawRate = damp(c.yawRate || 0, yawIn * (c.onGround ? 0.3 : 1.0) * lift, 3, dt); c.yaw += c.yawRate * dt;
    _e.set(c.pitch, c.yaw, c.roll, 'YXZ'); _q.setFromEuler(_e);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(_q);
    // kollektif: SAS ile hedef dikey hız (Space +6, C −5, bırakınca askıda kalır)
    const vyT = K.up ? 6 : K.dn ? -5 : 0;
    const need = (g + (vyT - c.vel.y) * 1.6) / Math.max(0.3, up.y);
    const Tmax = 1.75 * m * g * lift;
    const ge = c.pos.y - (c.gy ?? 0) < 4 ? 1.08 : 1;   // yer etkisi
    c.collective = clamp(need * m / Math.max(1, Tmax * ge), 0, 1);
    if (!c.rider) c.collective = 0;
    const T = c.collective * Tmax * ge;
    const sp = c.vel.length();
    const ax = up.x * T / m - 0.5 * RHO * 3.4 * c.vel.x * hs / m;
    const az = up.z * T / m - 0.5 * RHO * 3.4 * c.vel.z * hs / m;
    const ay = up.y * T / m - g - 0.5 * RHO * 14 * c.vel.y * Math.abs(c.vel.y) / m;
    c.vel.x += ax * dt; c.vel.y += ay * dt; c.vel.z += az * dt;
    c.pos.addScaledVector(c.vel, dt);
    // yer teması
    c.gy = groundAt(c.pos.x, c.pos.y, c.pos.z);
    if (c.pos.y <= c.gy) {
      if (c.gy <= WATER + 0.01 && !c.crashed) { crash(c, 2); G.hud.toast('DENİZE DÜŞTÜN', 'Helikopter battı.', 'bad'); return; }
      const hs0 = Math.hypot(c.vel.x, c.vel.z), sl0 = terrSlope(c.pos.x, c.pos.z);
      if (sl0 > 0.3 && hs0 > 6) { crash(c, hs0 > 20 ? 2 : 1.4); G.hud.toast('TEPEYE ÇARPTIN', 'Helikopter yamaca vurdu.', 'bad'); return; }
      if (c.vel.y < -7 || Math.abs(c.roll) > 0.6 || Math.abs(c.pitch) > 0.6) { crash(c, c.vel.y < -14 ? 2 : 1); if (c.dmg) G.hud.toast('DÜŞTÜN', 'Kontrolden çıkan helikopter yere çakıldı.', 'bad'); return; }
      if (c.dmg) { c.dmg = 0; c.spinV = 0; G.hud.toast('ZORUNLU İNİŞ', 'Hasarlı helikopteri indirmeyi başardın. Rotor durduruldu.', 'good'); c.rpm = 0; }
      c.pos.y = c.gy; if (c.vel.y < 0) c.vel.y = 0;
      const fr = Math.exp(-6 * dt); c.vel.x *= fr; c.vel.z *= fr; c.onGround = true;
    } else c.onGround = c.pos.y - c.gy < 0.05;
    // bina çarpışması: rotor diski (r≈5,2 m) ve gövde
    const bp = new THREE.Vector3(c.pos.x, 0, c.pos.z), b0 = bp.clone();
    if (collide(bp, 1.6, c.pos.y + 0.2, 2.8)) {
      if (sp > 28) { crash(c, 2); return; }   // çok hızlı: doğrudan parçalanır
      if (sp > 5) hitBuilding(c, sp);
      c.pos.x = bp.x; c.pos.z = bp.z; c.vel.multiplyScalar(-0.3);
    }
    const rp = new THREE.Vector3(c.pos.x, 0, c.pos.z);
    if (!c.onGround && collide(rp, 5.0, c.pos.y + 3.3, 0.35)) { if ((c.dmg || 0) >= 0.95) { crash(c, 1.6); G.hud.toast('ROTOR PARÇALANDI', 'Pervane ikinci kez binaya vurdu.', 'bad'); return; } hitBuilding(c, Math.max(sp, 14)); const back = new THREE.Vector3(c.pos.x - rp.x, 0, c.pos.z - rp.z); c.pos.x += back.x * 1.2; c.pos.z += back.z * 1.2; c.vel.x *= -0.4; c.vel.z *= -0.4; }
    c.root.position.copy(c.pos); c.root.quaternion.copy(_q);
    c.rotor.rotation.y += c.rpm * 40 * dt; c.tail.rotation.x += c.rpm * 70 * dt;
    c.disc.material.opacity = c.rpm * 0.25; c.beacon.visible = c.rpm > 0.2 && Math.sin(G.t * 9) > 0;
    // rotor aşağı akışı: yerdeki toz/su
    if (c.rpm > 0.6 && c.pos.y - c.gy < 12 && Math.random() < 0.7) { const a = Math.random() * 6.28, rr = 3 + Math.random() * 4; G.fx.emitN && G.fx.emitN({ x: c.pos.x + Math.cos(a) * rr, y: c.gy + 0.2, z: c.pos.z + Math.sin(a) * rr, vx: Math.cos(a) * 6, vy: 0.5, vz: Math.sin(a) * 6, max: 0.8, size: 0.5, r: 0.7, g: 0.68, b: 0.62, grav: 0 }); }
    c.speed = hs;
    if (c.rider) snd.set({ noise: 0.05 + c.rpm * 0.12, freq: 260 + c.collective * 200, type: 'lowpass', thump: c.rpm * 0.09, thumpF: 4 * 6.4 * c.rpm, tone: c.rpm * 0.02, toneF: 90 + c.collective * 40 });
  }
  function jet(c, dt, K) {
    const PH = c.d.phys, m = PH ? PH.m : 12000, S = PH ? PH.S : 27.9, Tmil = PH ? PH.T : 76000, Tab = PH ? PH.T : 127000;
    if (c.propMesh) c.propMesh.rotation.z += (c.spool || 0) * 60 * dt;   // pervane
    // gaz kolu
    c.thr = clamp(c.thr + ((K.up ? 1 : 0) - (K.dn ? 1 : 0)) * 0.45 * dt, 0, 1);
    if (!c.rider) c.thr = 0;
    c.spool = damp(c.spool || 0, c.thr, 1.2, dt);   // türbin gecikmesi
    const T = c.spool < 0.9 ? c.spool / 0.9 * Tmil : Tmil + (c.spool - 0.9) / 0.1 * (Tab - Tmil);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(c.q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(c.q), right = new THREE.Vector3(-1, 0, 0).applyQuaternion(c.q);
    const V = c.vel.length(), vd = V > 0.5 ? c.vel.clone().divideScalar(V) : fwd.clone();
    const alpha = Math.atan2(-c.vel.dot(up), Math.max(0.5, c.vel.dot(fwd))), beta = Math.atan2(c.vel.dot(right), Math.max(0.5, c.vel.dot(fwd)));
    // kaldırma katsayısı: doğrusal bölge, 0,35 rad (~20°) sonrası perdövites
    const aS = 0.35, CL = Math.abs(alpha) < aS ? 0.12 + 4.3 * alpha : Math.sign(alpha) * (0.12 + 4.3 * aS) * Math.max(0.25, 1 - (Math.abs(alpha) - aS) * 3);
    const qd = 0.5 * RHO * V * V;
    const liftDir = up.clone().addScaledVector(vd, -up.dot(vd)); if (liftDir.lengthSq() > 1e-6) liftDir.normalize();
    const F = new THREE.Vector3().addScaledVector(fwd, T).addScaledVector(liftDir, qd * S * CL).addScaledVector(vd, -qd * S * (0.022 + 0.11 * CL * CL + (c.onGround ? 0 : 0) + (c.gearDown ? 0.015 : 0)));
    F.addScaledVector(right, -qd * S * 1.2 * beta);   // yan kuvvet: kaymayı söndürür
    F.y -= m * g;
    // yerde: normal kuvvet, yuvarlanma sürtünmesi, fren
    c.gy = groundAt(c.pos.x, c.pos.y, c.pos.z);
    const wheels = c.pos.y <= c.gy + 0.02;
    if (wheels) {
      const N = Math.max(0, -F.y); F.y += N;
      const hsp = Math.hypot(c.vel.x, c.vel.z);
      if (hsp > 0.05) { const mu = (K.dn && c.thr < 0.05 ? 0.45 : 0.02); F.x -= c.vel.x / hsp * mu * N; F.z -= c.vel.z / hsp * mu * N; }
      if (hsp < 0.3 && c.thr < 0.03) { c.vel.x *= 0.5; c.vel.z *= 0.5; }
    }
    c.vel.addScaledVector(F, dt / m);
    // açısal hızlar (gövde ekseni). FBW: komut × etkinlik(q); statik kararlılık burnu hız vektörüne çeker
    const eff = clamp(qd / 8000, 0.04, 1), pitchIn = (K.s ? 1 : 0) - (K.w ? 1 : 0), rollIn = (K.d ? 1 : 0) - (K.a ? 1 : 0), yawIn = (K.l ? 1 : 0) - (K.r ? 1 : 0);
    let pr = pitchIn * 0.9 * eff - (wheels ? 0 : (alpha - 0.04) * 1.6 * eff);
    let rr = rollIn * 2.4 * eff, yr = yawIn * 0.35 * eff - beta * 2.5 * eff;
    if (!rollIn && !wheels) { const bank = new THREE.Euler().setFromQuaternion(c.q, 'YXZ').z; if (Math.abs(bank) < 1.4) rr = -bank * 0.9 * eff; }   // kanat düzleme yardımı
    if (wheels) {   // yerde: yatış yok, burun dikmesi sınırlı (kuyruk sürtmesin), burun tekerleği dümeni
      rr = 0; yr = ((K.a ? 1 : 0) - (K.d ? 1 : 0)) * 0.5 * clamp(1 - V / 60, 0.1, 1);
      const pitchNow = Math.asin(clamp(fwd.y, -1, 1));
      if (pitchIn <= 0 && pitchNow > 0.001) pr = Math.min(pr, -0.6 * pitchNow - 0.05);
      if (pitchNow > 0.22 && pr > 0) pr = 0;
      if (pitchNow < 0.0 && pr < 0) pr = 0;
    }
    // gövde eksenlerinde dönüş: burun yukarı = −x, sağa yatış = +z, sağa sapma = −y
    const dq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-pr * dt, yr * dt, rr * dt, 'YXZ'));
    c.q.multiply(dq).normalize();
    if (wheels) { const e = new THREE.Euler().setFromQuaternion(c.q, 'YXZ'); e.z = 0; c.q.setFromEuler(e); }
    c.pos.addScaledVector(c.vel, dt);
    // iniş/çarpma
    if (c.pos.y < c.gy) {
      const e = new THREE.Euler().setFromQuaternion(c.q, 'YXZ');
      if (c.gy <= WATER + 0.01) { crash(c, 2); G.hud.toast('DENİZE ÇAKILDIN', 'F-16 suya düştü.', 'bad'); return; }
      if (terrSlope(c.pos.x, c.pos.z) > 0.06) { crash(c, 2); G.hud.toast('TEPEYE ÇAKILDIN', 'F-16 yamaca gömüldü.', 'bad'); return; }
      if (c.vel.y < -5 || Math.abs(e.z) > 0.35 || e.x > 0.25 || !c.gearDown) { crash(c, c.vel.y < -15 ? 2 : 1.4); return; }
      c.pos.y = c.gy; c.vel.y = Math.max(0, c.vel.y);
    }
    c.onGround = c.pos.y <= c.gy + 0.05;
    // bina çarpışması
    const bp = new THREE.Vector3(c.pos.x, 0, c.pos.z);
    if (collide(bp, 2.2, c.pos.y + 0.5, 3)) { if (V > 6) { crash(c, V > 40 ? 2 : 1.4); return; } c.pos.x = bp.x; c.pos.z = bp.z; c.vel.multiplyScalar(-0.2); }
    // iniş takımı: 100 m üstünde ve 120 m/s üstünde otomatik toplanır, alçakta ve yavaşken açılır
    const agl = c.pos.y - c.gy;
    if (c.gearDown && agl > 60 && V > 110) c.gearDown = false; else if (!c.gearDown && (agl < 40 || V < 90)) c.gearDown = true;
    c.gear.visible = c.gearDown !== false;
    c.root.position.copy(c.pos); c.root.quaternion.copy(c.q);
    c.ab.material.opacity = c.spool > 0.9 ? (c.spool - 0.9) * 8 * (0.8 + Math.random() * 0.2) : 0; c.ab.scale.set(1, 0.7 + Math.random() * 0.3, 1);
    c.speed = V; c.alpha = alpha; c.agl = agl;
    c.stall = !c.onGround && Math.abs(alpha) > aS && V > 20;
    if (c.rider) snd.set({ noise: 0.04 + c.spool * 0.16, freq: 600 + c.spool * 2600, type: 'bandpass', q: 0.6, tone: 0.01 + c.spool * 0.02, toneF: 120 + c.spool * 260 });
    if (c.spool > 0.92 && c.rider) G.shake && G.shake(0.02);
  }

  function motoCam(c, dt, camPos, camTgt, camera, I) {
    const pl = P(), T = c.thrown;
    if (api.headHidden) { api.headHidden.scale.setScalar(1); api.headHidden = null; }
    if (T) {   // kaza kamerası: sürücüyü biraz yukarıdan izle
      const tgt = T.pos.clone().setY(Math.max(0.5, T.pos.y));
      const want = tgt.clone().add(new THREE.Vector3(Math.sin(c.yaw + 2.4) * 4.2, 2.3, Math.cos(c.yaw + 2.4) * 4.2));
      const dir = want.clone().sub(tgt), L = dir.length(); dir.normalize(); const t = W.raycast(tgt, dir, L); want.copy(tgt).addScaledVector(dir, Math.max(1.2, Math.min(L, t - 0.3)));
      camPos.lerp(want, 1 - Math.exp(-5 * dt)); camTgt.lerp(tgt, 1 - Math.exp(-8 * dt));
      camera.position.copy(camPos); camera.up.set(0, 1, 0); camera.lookAt(camTgt); camera.fov = damp(camera.fov, 58, 3, dt); camera.updateProjectionMatrix(); return true;
    }
    const fwd = new THREE.Vector3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), sp = Math.abs(c.speed);
    if (G.pov) {   // kask kamerası: sürücünün gözünden, yatışla birlikte döner
      const hb = pl.h.bone('head'); const eye = hb ? hb.getWorldPosition(new THREE.Vector3()) : c.pos.clone().setY(1.5);
      eye.addScaledVector(fwd, 0.32); eye.y += 0.12; hb && hb.scale.setScalar(0.001); api.headHidden = hb;
      camera.position.copy(eye); camPos.copy(eye);
      api.oy = clamp((api.oy || 0) - I.mdx * 0.0028, -1.6, 1.6); if (Math.abs(I.mdx) < 0.5) api.oy = damp(api.oy, 0, 2, dt);
      const look = fwd.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), api.oy); look.y = -0.12;
      camTgt.copy(eye).addScaledVector(look, 10);
      camera.up.set(0, 1, 0).applyAxisAngle(fwd, -c.roll * 0.5);
      camera.lookAt(camTgt); camera.fov = damp(camera.fov, 74 + Math.min(14, sp * 0.3) + (G.settings ? G.settings.fovAdd : 0), 3, dt); camera.updateProjectionMatrix();
      return true;
    }
    if (api.headHidden) { api.headHidden.scale.setScalar(1); api.headHidden = null; }
    // yakın takip kamerası: alçak, motorun hemen arkasında; hızla hafif uzar, yatışın bir kısmını taşır
    api.oy = (api.oy || 0) - I.mdx * 0.0028; api.op = clamp((api.op || 0) + I.mdy * 0.0024, -0.3, 0.8);
    if (Math.abs(I.mdx) + Math.abs(I.mdy) < 0.5) { api.idle = (api.idle || 0) + dt; if (api.idle > 1.0) { api.oy = damp(api.oy, 0, 2.5, dt); api.op = damp(api.op, 0, 2, dt); } } else api.idle = 0;
    const dir = fwd.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), api.oy);
    const dist = 2.6 + Math.min(0.45, sp * 0.01), hgt = 1.12 + api.op * 1.6;
    const tgt = c.pos.clone(); tgt.y = (c.pos.y || 0) + 1.05;
    const back = dir.clone().multiplyScalar(-dist).setY(hgt);
    const bl = back.length(), bd = back.clone().normalize(), t = W.raycast(tgt, bd, bl);
    const want = tgt.clone().addScaledVector(bd, Math.max(0.8, Math.min(bl, t - 0.3)));
    // motora göre bağıl yumuşatma: hız arttıkça kamera geride kalmaz
    const rel = want.clone().sub(tgt); if (!api.mrel || api.mrel.distanceTo(rel) > 6) api.mrel = rel.clone(); api.mrel.lerp(rel, 1 - Math.exp(-9 * dt));
    camPos.copy(tgt).add(api.mrel);
    camTgt.copy(tgt).addScaledVector(dir, 4.5);
    camera.position.copy(camPos);
    camera.up.set(0, 1, 0).applyAxisAngle(dir, -c.roll * 0.3);
    camera.lookAt(camTgt);
    camera.fov = damp(camera.fov, 64 + Math.min(18, sp * 0.35) + (G.settings ? G.settings.fovAdd : 0), 3, dt); camera.updateProjectionMatrix();
    return true;
  }

  /* ---- arayüz ---- */
  function nearest(pos) {
    let best = null, bd = 1e9;
    for (const c of list) { if (c.crashed || c.rider) continue; const d = distTo(c, pos); if (d < c.d.enterR && d < bd) { bd = d; best = c; } }
    return best;
  }
  const atLobby = (pos) => Math.hypot(pos.x - H.main.x, pos.z - H.main.z) < 3.5 && !roofHeli.crashed && !roofHeli.rider && roofHeli.pos.y > 40;
  const api = {
    list, enter, exit, nearest, make,
    get riding() { return P().craft; },
    // E/F istemi (yaya iken)
    prompt(pos) {
      if (atLobby(pos)) return '<b>F</b> Asansörle çatıya çık · AMBULANS HELİKOPTERİ';
      const c = nearest(pos); if (!c) return null;
      if (c.type === 'moto' && (c.fallen || c.thrown)) return `<b>F</b> ${c.name} · <b>motoru kaldır ve bin</b>`;
      return `<b>F</b> ${c.name}${c.d.crime ? ' · <span style="color:#ff6b6b">çalmak suç</span>' : ''}`;
    },
    tryEnter(pos) {
      if (atLobby(pos)) { enter(roofHeli); return true; }
      const c = nearest(pos); if (c) { enter(c); return true; } return false;
    },
    get lifting() { return !!lifting; },
    update(dt) {
      if (dt <= 0) return;
      liftTick(dt);
      ferryDeck(dt);
      const h = Math.min(dt, 1 / 30), n = Math.ceil(dt / h), sdt = dt / n;   // sabit küçük adımlar (kararlı entegrasyon)
      for (const c of list) {
        if (c.crashed) {
          c.dead += dt;
          if (c.dead < 18 && Math.random() < 0.3) G.fx.fire ? G.fx.fire(c.pos.clone().setY(Math.max(c.pos.y, 0) + 0.5), 0.8) : null;
          if (c.dead > 120 && P().pos.distanceTo(c.spawn) > 160 && !c.rider) reset(c);
          continue;
        }
        const near = c.rider || c.pos.distanceTo(P().pos) < 400;
        if (!near && !(c.type === 'heli' && c.rpm > 0.01)) continue;
        const K = ctrlKeys(c);
        for (let k = 0; k < n && !c.crashed; k++) {
          if (c.type === 'moto') { if (c.rider || Math.abs(c.speed) > 0.01 || (c.fallen && c.slideV && c.slideV.lengthSq() > 0.001)) moto(c, sdt, K); else { if (!c.fallen) { c.pos.y = TH(c.pos.x, c.pos.z); c.root.position.set(c.pos.x, c.pos.y, c.pos.z); c.root.rotation.set(0, c.yaw, 0.16, 'YXZ'); if (c.stand) c.stand.visible = true; } break; } }
          else if (c.type === 'boat' || c.type === 'ferry') boat(c, sdt, K);
          else if (c.type === 'heli') { if (c.rider || c.rpm > 0.01 || !c.onGround) heli(c, sdt, K); else break; }
          else if (c.type === 'jet') { if (c.rider || !c.onGround || c.vel.lengthSq() > 0.01) jet(c, sdt, K); else break; }
        }
      }
      const p = P(), c = p.craft;
      if (c) {
        // oyuncu konumu taşıtla gider (harita, polis, görevler için)
        p.pos.set(c.pos.x, Math.max(0, c.pos.y), c.pos.z);
        if (!c.d.hide && !c.thrown) { p.h.play('Sit', 0.2); p.h.update(dt); }
        const kmh = Math.round(Math.abs(c.speed) * 3.6), warn = [];
        if (c.type === 'jet') { if (c.stall) warn.push('⚠ STALL'); if (!c.onGround && c.agl < 120 && c.vel.y < -25) warn.push('⚠ PULL UP'); else if (!c.onGround && terrAhead(c, 4)) warn.push('⚠ ARAZİ · TERRAIN'); }
        if (c.type === 'heli' && !c.onGround && terrAhead(c, 3)) warn.push('⚠ ARAZİ');
        if (c.type === 'heli' && c.rpm < 0.95) warn.push(`ROTOR %${Math.round(c.rpm * 100)}`);
        const alt = c.type === 'heli' || c.type === 'jet' ? ` · İRTİFA ${Math.round(Math.max(0, c.pos.y - (c.type === 'jet' ? 0 : 0)))} m` : '';
        const thr = c.type === 'jet' ? ` · GAZ %${Math.round(c.thr * 100)}${c.spool > 0.9 ? ' <b style="color:#ff9a1a">AB</b>' : ''}` : c.type === 'heli' ? ` · KOLLEKTİF %${Math.round(c.collective * 100)}` : '';
        hud.innerHTML = `<div style="font:700 15px Arial;color:#ffffff;letter-spacing:.12em;border-bottom:2px solid #e30a17;display:inline-block;padding-bottom:2px">${c.name}</div><div style="font-size:22px;margin:2px 0">${kmh} km/s${alt}${thr} ${warn.length ? `<b style="color:#ff3355">${warn.join(' ')}</b>` : ''}</div><div style="opacity:.7;font-size:12px">${HELP[c.type]}</div>`;
        hud.style.visibility = G.modal || G.clinicOpen ? 'hidden' : '';
      }
    },
    // takip kamerası: taşıtın arkasında, fareyle döndürülebilir
    camera(dt, camPos, camTgt, camera, I) {
      const c = P().craft; if (!c) return false;
      if (c.type === 'moto') return motoCam(c, dt, camPos, camTgt, camera, I);
      api.oy = (api.oy || 0) - I.mdx * 0.0028; api.op = clamp((api.op || 0) + I.mdy * 0.0024, -0.5, 0.9);
      if (Math.abs(I.mdx) + Math.abs(I.mdy) < 0.5) { api.idle = (api.idle || 0) + dt; if (api.idle > 1.6) { api.oy = damp(api.oy, 0, 1.5, dt); api.op = damp(api.op, 0, 1.5, dt); } } else api.idle = 0;
      const [dist, hgt] = c.d.cam;
      let fwd;
      if (c.type === 'jet') { fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(c.q); }
      else fwd = new THREE.Vector3(Math.sin(c.yaw), 0, Math.cos(c.yaw));
      fwd.applyAxisAngle(new THREE.Vector3(0, 1, 0), api.oy);
      const tgt = c.pos.clone(); tgt.y += c.type === 'ferry' ? 8 : c.type === 'moto' ? 1.2 : c.type === 'boat' ? 1.2 : 2;
      const up = c.type === 'jet' ? new THREE.Vector3(0, 1, 0).applyQuaternion(c.q) : new THREE.Vector3(0, 1, 0);
      const back = fwd.clone().multiplyScalar(-dist).addScaledVector(up, hgt + api.op * dist);
      // kamera binaya girmesin
      const dir = back.clone().normalize(), L = back.length(), t = W.raycast(tgt, dir, L);
      const want = tgt.clone().addScaledVector(dir, Math.max(2, Math.min(L, t - 0.5)));
      if (want.y < WATER + 0.6) want.y = WATER + 0.6;
      camPos.lerp(want, 1 - Math.exp(-(c.type === 'jet' ? 9 : 6) * dt)); if (camPos.distanceTo(want) > 80) camPos.copy(want);
      camTgt.lerp(tgt.clone().addScaledVector(fwd, c.type === 'jet' ? 12 : 3), 1 - Math.exp(-12 * dt));
      camera.position.copy(camPos);
      if (c.type === 'jet') camera.up.lerp(up, 1 - Math.exp(-3 * dt)).normalize(); else camera.up.set(0, 1, 0);
      camera.lookAt(camTgt);
      const fov = c.type === 'jet' ? 62 + Math.min(18, c.speed * 0.06) : c.type === 'moto' ? 62 + Math.min(14, Math.abs(c.speed) * 0.3) : 60;
      camera.fov = damp(camera.fov, fov, 3, dt); camera.updateProjectionMatrix();
      return true;
    },
  };
  return api;
}
