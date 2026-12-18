// POLİKLİNİK 3: lobinin kuzeybatısında kapalı muayene odası + kapı önünde bekleme sırası.
// Oyuncu masadaki bilgisayarın başına oturur (E), sıradaki hastayı çağırır (E), hasta içeri yürüyüp karşısındaki
// sandalyeye oturur, muayene edilir (E → vaka dosyası), sonra çıkıp gider ve sıradaki gelir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { humanModel } from './assets.js';
import { seatHuman } from './interior.js';
import { solveArm } from './weapons.js';
import { canvasTex, wideSign } from './util.js';

const R = { x0: -22, x1: -12.6, z0: -68, z1: -60 };          // oda iç sınırları
const DOOR = [-18.2, -16.4];                                 // güney duvarındaki kapı boşluğu (x)
const DESK = { x: -15.2, z: -65.6 };
const DOC_SEAT = { x: -15.2, z: -66.95, rot: 0 };            // doktor güneye (+z) bakar
const PAT_SEAT = { x: -15.2, z: -64.15, rot: Math.PI };      // hasta kuzeye bakar
const BENCH = [-21.4, -20.3, -19.2];                          // kapı önü bekleme sırası (x), z = BZ
const BZ = -57.2;
const ARRIVE = new THREE.Vector3(-30, 0, -35.5);              // lobi girişi

export function createPolyclinic(G) {
  const g = new THREE.Group(); g.name = 'poliklinik'; G.scene.add(g);
  const W = G.world, ceil = G.interior.bounds.ceil;
  const buckets = new Map();
  const put = (m, geo) => { let a = buckets.get(m); if (!a) buckets.set(m, (a = [])); a.push(geo); };
  const B = (a, b, c, d, y0, h, m, col = false) => {
    const geo = new THREE.BoxGeometry(b - a, h, d - c); geo.translate((a + b) / 2, y0 + h / 2, (c + d) / 2); put(m, geo);
    if (col) W.addBox(a, b, c, d, h, y0, 'int');
  };
  const C = (x, z, y0, r, h, m, seg = 12) => { const geo = new THREE.CylinderGeometry(r, r, h, seg); geo.translate(x, y0 + h / 2, z); put(m, geo); };
  const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6 }, o));
  const wall = M({ color: 0xe9eef1, roughness: 0.75, emissive: 0x0b0d0f }), mint = M({ color: 0xbfded6, roughness: 0.6 }), trim = M({ color: 0x5c6a74, metalness: 0.5, roughness: 0.35 });
  const wood = M({ color: 0x8c6646, roughness: 0.45 }), white = M({ color: 0xf4f6f7, roughness: 0.35 }), steel = M({ color: 0xb9c2c9, metalness: 0.85, roughness: 0.25 });
  const dark = M({ color: 0x1d2328, roughness: 0.45 }), teal = M({ color: 0x167f86, roughness: 0.5 }), black = M({ color: 0x15181b, roughness: 0.4 });
  const paper = M({ color: 0xfafafa, roughness: 0.9 }), chair = M({ color: 0x2b3a44, roughness: 0.6 }), seatO = M({ color: 0xd8742a, roughness: 0.55 });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.25, 2.3), toneMapped: false });

  /* ---------- duvarlar (çarpışmalı) ---------- */
  B(R.x0 - 0.2, R.x0, R.z0, R.z1 + 0.2, 0, ceil, wall, true);
  B(R.x1, R.x1 + 0.2, R.z0, R.z1 + 0.2, 0, ceil, wall, true);
  B(R.x0 - 0.2, DOOR[0], R.z1, R.z1 + 0.2, 0, ceil, wall, true);
  B(DOOR[1], R.x1 + 0.2, R.z1, R.z1 + 0.2, 0, ceil, wall, true);
  B(DOOR[0], DOOR[1], R.z1, R.z1 + 0.2, 2.35, ceil - 2.35, wall);
  // iç lambri + kapı kasası, açık kapı kanadı (içe, doğu duvarına yaslı)
  B(R.x0, R.x0 + 0.03, R.z0, R.z1, 0, 1.1, mint); B(R.x1 - 0.03, R.x1, R.z0, R.z1, 0, 1.1, mint);
  B(R.x0, R.x1, R.z0 + 0.17, R.z0 + 0.2, 0, 1.1, mint);
  for (const x of DOOR) B(x - 0.08, x + 0.08, R.z1 - 0.02, R.z1 + 0.24, 0, 2.4, trim);
  B(DOOR[0], DOOR[1], R.z1 - 0.02, R.z1 + 0.24, 2.32, 0.08, trim);
  B(DOOR[1] + 0.02, DOOR[1] + 0.07, R.z1 - 1.75, R.z1 - 0.05, 0, 2.25, M({ color: 0xc9d3da, roughness: 0.35 }));
  // dış cephe: tabela + sıra ekranı
  const sign = (t, col, x, y, z, w, h, ry = 0, sub) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: wideSign(t, col, 1024, Math.round(1024 * h / w), Math.round(1024 * h / w * 0.55), sub), color: new THREE.Color(1.25, 1.25, 1.25), toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  sign('POLİKLİNİK 3', '#19f0ff', -17.3, 2.95, R.z1 + 0.22, 3.4, 0.55, 0, 'DAHİLİYE · AİLE HEKİMİ');
  const qc = document.createElement('canvas'); qc.width = 256; qc.height = 128;
  const qTex = new THREE.CanvasTexture(qc); qTex.colorSpace = THREE.SRGBColorSpace;
  const qScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshBasicMaterial({ map: qTex, toneMapped: false }));
  qScreen.position.set(-14.9, 2.05, R.z1 + 0.23); g.add(qScreen);
  B(-15.5, -14.3, R.z1 + 0.2, R.z1 + 0.22, 1.74, 0.62, black);

  /* ---------- masa, bilgisayar, sandalyeler ---------- */
  B(DESK.x - 1.6, DESK.x + 1.6, DESK.z - 0.6, DESK.z + 0.6, 0.72, 0.05, wood);
  B(DESK.x - 1.55, DESK.x - 1.45, DESK.z - 0.55, DESK.z + 0.55, 0, 0.72, wood); B(DESK.x + 1.45, DESK.x + 1.55, DESK.z - 0.55, DESK.z + 0.55, 0, 0.72, wood);
  B(DESK.x - 1.5, DESK.x + 1.5, DESK.z + 0.5, DESK.z + 0.55, 0.2, 0.52, wood);   // ön panel (hasta tarafı)
  W.addBox(DESK.x - 1.6, DESK.x + 1.6, DESK.z - 0.6, DESK.z + 0.6, 0.77, 0, 'int');
  // monitör (ekran doktora, yani -z'ye bakar)
  const MX = DESK.x + 0.85;   // monitör yanda: hastanın yüzünü kapatmasın
  B(MX - 0.06, MX + 0.06, DESK.z + 0.05, DESK.z + 0.13, 0.77, 0.2, dark);
  B(MX - 0.36, MX + 0.36, DESK.z + 0.02, DESK.z + 0.06, 0.92, 0.42, black);
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 300;
  const pTex = new THREE.CanvasTexture(pc); pTex.colorSpace = THREE.SRGBColorSpace;
  const pScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.38), new THREE.MeshBasicMaterial({ map: pTex, toneMapped: false }));
  pScreen.position.set(MX, 1.13, DESK.z + 0.015); pScreen.rotation.y = Math.PI; g.add(pScreen);
  B(DESK.x - 0.3, DESK.x + 0.3, DESK.z - 0.35, DESK.z - 0.18, 0.77, 0.02, dark);           // klavye
  B(DESK.x - 0.47, DESK.x - 0.39, DESK.z - 0.32, DESK.z - 0.22, 0.77, 0.02, dark);           // fare
  B(DESK.x - 0.85, DESK.x - 0.5, DESK.z - 0.05, DESK.z + 0.35, 0.77, 0.06, paper);          // dosyalar
  B(DESK.x - 1.3, DESK.x - 0.9, DESK.z - 0.1, DESK.z + 0.3, 0.77, 0.25, M({ color: 0x3a4650 })); // yazıcı
  C(DESK.x + 1.3, DESK.z - 0.35, 0.77, 0.04, 0.1, M({ color: 0xffffff, roughness: 0.3 }));    // kupa
  // stetoskop masada
  const st = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 6, 24), black); st.rotation.x = Math.PI / 2; st.position.set(DESK.x - 0.6, 0.78, DESK.z - 0.25); g.add(st);
  const mkChair = (x, z, rot, m) => {
    const s = Math.sin(rot), c = Math.cos(rot);
    B(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0.42, 0.06, m); C(x, z, 0.06, 0.03, 0.36, steel, 6);
    const bx = x - s * 0.24, bz = z - c * 0.24;
    B(bx - (c ? 0.25 : 0.03), bx + (c ? 0.25 : 0.03), bz - (c ? 0.03 : 0.25), bz + (c ? 0.03 : 0.25), 0.5, 0.5, m);
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; B(x + Math.cos(a) * 0.25 - 0.02, x + Math.cos(a) * 0.25 + 0.02, z + Math.sin(a) * 0.25 - 0.02, z + Math.sin(a) * 0.25 + 0.02, 0, 0.06, dark); }
  };
  mkChair(DOC_SEAT.x, DOC_SEAT.z, DOC_SEAT.rot, chair);
  mkChair(PAT_SEAT.x, PAT_SEAT.z, PAT_SEAT.rot, seatO);

  /* ---------- muayene sedyesi, perde, lavabo, dolap, duvar eşyaları ---------- */
  const ex = R.x0 + 0.6;
  B(ex - 0.38, ex + 0.38, -66.9, -64.9, 0, 0.62, white, true); B(ex - 0.36, ex + 0.36, -66.88, -64.92, 0.62, 0.1, teal);
  B(ex - 0.3, ex + 0.3, -66.85, -64.95, 0.721, 0.004, paper);                                // örtü kâğıdı
  B(ex - 0.36, ex + 0.36, -66.88, -66.3, 0.72, 0.14, teal);                                    // yastık bölümü
  B(ex + 0.42, ex + 0.8, -65.6, -65.2, 0, 0.22, steel);                                        // basamak
  B(ex + 1.4, ex + 1.42, -67.6, -63.8, ceil - 0.6, 0.03, steel);                              // perde rayı
  const cur = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1, 12, 1), new THREE.MeshStandardMaterial({ color: 0x5da9b8, roughness: 0.9, side: THREE.DoubleSide }));
  { const p = cur.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.05); cur.geometry.computeVertexNormals(); }
  cur.rotation.y = Math.PI / 2; cur.position.set(ex + 1.41, 2.45, -66.95); g.add(cur);
  // lavabo + dolap (doğu duvarı)
  B(R.x1 - 0.55, R.x1, -62.6, -61.4, 0, 0.85, white, true); B(R.x1 - 0.58, R.x1, -62.62, -61.38, 0.85, 0.05, steel);
  C(R.x1 - 0.12, -62, 0.9, 0.015, 0.3, steel, 6);
  B(R.x1 - 0.04, R.x1, -62.3, -61.7, 1.25, 0.6, M({ color: 0x9fb4c0, metalness: 0.9, roughness: 0.06 }));
  B(R.x1 - 0.4, R.x1, -67.8, -66.4, 0, 2.0, M({ color: 0xdfe6ea, roughness: 0.3, metalness: 0.2 }), true);
  B(R.x1 - 0.1, R.x1 - 0.02, -62.9, -62.7, 1.2, 0.24, white);                                  // sabunluk
  // duvarda: negatoskop, göz eşeli, tansiyon aleti, diploma, saat
  B(DESK.x - 0.9, DESK.x + 0.9, R.z0 + 0.2, R.z0 + 0.26, 1.55, 0.7, trim); B(DESK.x - 0.85, DESK.x + 0.85, R.z0 + 0.26, R.z0 + 0.27, 1.58, 0.64, glow);
  const eye = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.9), new THREE.MeshStandardMaterial({ map: canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; const L = 'EFPTOZLPEDPECFDEDFCZPFELOPZD'; let k = 0; for (let r = 0; r < 8; r++) { const s = 34 - r * 3.6; c.font = `700 ${s}px Arial`; const n = r + 1; for (let i = 0; i < n; i++) c.fillText(L[k++ % L.length], w / 2 - (n * s * 0.6) / 2 + i * s * 0.62, 30 + r * 28); } }), roughness: 0.8 }));
  eye.position.set(R.x0 + 0.02, 1.7, -62.2); eye.rotation.y = Math.PI / 2; g.add(eye);
  B(R.x0, R.x0 + 0.1, -63.7, -63.4, 1.35, 0.25, M({ color: 0x2a6fb0 })); C(R.x0 + 0.13, -63.55, 1.2, 0.03, 0.12, black, 8);
  for (const z of [-66.3, -65.4]) { B(R.x0, R.x0 + 0.03, z - 0.3, z + 0.3, 1.8, 0.42, wood); B(R.x0 + 0.03, R.x0 + 0.04, z - 0.25, z + 0.25, 1.85, 0.32, paper); }
  // çöp kovası, tartı, saksı
  C(R.x1 - 0.35, -60.6, 0, 0.16, 0.4, M({ color: 0xc01f2b }), 12); C(R.x1 - 0.8, -60.6, 0, 0.16, 0.4, M({ color: 0x2a2f35 }), 12);
  B(R.x0 + 0.3, R.x0 + 0.7, -61.0, -60.6, 0, 0.06, dark); C(R.x0 + 0.5, -60.75, 0.06, 0.02, 1.0, steel, 6);
  C(R.x1 - 0.5, -64.9, 0, 0.22, 0.45, white, 14);
  { const l = new THREE.IcosahedronGeometry(0.42, 1); l.scale(1, 1.5, 1); l.translate(R.x1 - 0.5, 1.05, -64.9); put(M({ color: 0x2f7d46, roughness: 0.75, flatShading: true }), l); }
  // tavan armatürü
  B(DESK.x - 1.2, DESK.x + 1.2, -64.6, -64.0, ceil - 0.05, 0.03, glow);

  /* ---------- kapı önü bekleme bankı ---------- */
  B(BENCH[0] - 0.7, BENCH[2] + 0.7, BZ - 0.35, BZ + 0.35, 0, 0.42, steel, true);
  for (const x of BENCH) { B(x - 0.47, x + 0.47, BZ - 0.32, BZ + 0.32, 0.42, 0.07, seatO); B(x - 0.47, x + 0.47, BZ + 0.3, BZ + 0.38, 0.46, 0.48, seatO); }

  for (const [m, geos] of buckets) { const mesh = new THREE.Mesh(mergeGeometries(geos), m); mesh.receiveShadow = true; g.add(mesh); }
  const lamp = new THREE.PointLight(0xfff3e4, 0, 13, 2); lamp.position.set(DESK.x - 1.5, ceil - 0.5, -64); g.add(lamp);

  /* ---------- ekranlar ---------- */
  let ticket = 11, called = null;
  const drawQueue = () => {
    const c = qc.getContext('2d'); c.fillStyle = '#05101a'; c.fillRect(0, 0, 256, 128);
    c.fillStyle = '#19f0ff'; c.font = '700 20px Arial'; c.fillText('SIRADAKİ HASTA', 18, 30);
    c.fillStyle = called ? '#ffd84a' : '#3bff7a'; c.font = '800 64px Arial'; c.fillText(String(called ? called.no : ticket + 1).padStart(3, '0'), 18, 102);
    c.fillStyle = '#8fd8ee'; c.font = '600 18px Arial'; c.fillText(called ? 'İÇERİ BUYURUN' : 'LÜTFEN BEKLEYİNİZ', 140, 102);
    qTex.needsUpdate = true;
  };
  const drawPC = () => {
    const c = pc.getContext('2d'); c.fillStyle = '#0b1622'; c.fillRect(0, 0, 512, 300);
    c.fillStyle = '#123050'; c.fillRect(0, 0, 512, 34); c.fillStyle = '#9fe8ff'; c.font = '700 18px Arial'; c.fillText('HBYS · POLİKLİNİK 3 · Dr. Deniz', 12, 23);
    c.font = '600 16px Arial'; c.fillStyle = '#d8eef8';
    const list = queue.filter((p) => p.st !== 'out');
    c.fillText('Bekleyen: ' + list.filter((p) => p.st === 'bench' || p.st === 'arrive').length + '   ·   Bugün bakılan: ' + seen, 12, 60);
    let y = 92;
    for (const p of list.slice(0, 5)) {
      c.fillStyle = p === called ? '#ffd84a' : '#d8eef8';
      c.fillText(`${String(p.no).padStart(3, '0')}  ${p.c.sex === 'Kadın' ? 'K' : 'E'} ${p.c.age}  ${p.c.cc.slice(0, 30)}`, 12, y);
      c.fillStyle = '#5fb6d8'; c.fillText(p === called ? (p.st === 'seated' ? 'MUAYENEDE' : 'ÇAĞRILDI') : 'BEKLİYOR', 400, y); y += 30;
    }
    c.fillStyle = '#3bff7a'; c.fillText(called ? (called.st === 'seated' ? '[E] Muayeneye başla' : 'Hasta geliyor…') : '[E] Sıradaki hastayı çağır', 12, 285);
    pTex.needsUpdate = true;
  };

  /* ---------- hastalar ---------- */
  const queue = []; let seen = 0, spawnT = 0, seated = false;
  let remindT = 240 + Math.random() * 120, lastRemind = -1;
  const REMIND = ["Hocam, Poliklinik üçte sıra bekleyen hastalar var. Kırmızı şimdilik boş, bir bakıverin.", "Doktor bey, polde bekleyenler söylenmeye başladı. Kapıda sıra uzadı.", "Hocam, Pol üçün önü doldu taştı. Biri iki saattir bekliyorum diye bağırıyor.", "Kırmızı sakin hocam. Fırsat varken polikliniğe geçin, hastalar sizi bekliyor.", "Hocam, triyaj masası soruyor: Pol üçteki hastalara ne zaman bakılacak?", "Hocam, polde bir teyze şikâyet formu istiyor. Yetişin lütfen!", "Doktor, sıra numaratörü takıldı kaldı. Pol üçte bekleyenler var.", "Hocam, ben burada monitörlere bakarım. Siz bir Pol üçe uğrayın, hastalar ayakta kaldı."];   // seslendirildi: n_ece_pol1..8.mp3
  const benchFree = () => BENCH.findIndex((x, i) => !queue.some((p) => p.bench === i && (p.st === 'bench' || p.st === 'arrive' || p.st === 'barge' || p.st === 'asking')));
  const spawn = () => {
    const bi = benchFree(); if (bi < 0) return;
    const h = humanModel('ped'); h.root.position.copy(ARRIVE); g.add(h.root); h.play('Walk', 0);
    const c = G.clinic.nextCase('poli');
    const p = { h, c, kind: 'poli', obj: h.root, at: new THREE.Vector3(PAT_SEAT.x, 0, PAT_SEAT.z), away: 0, no: ++ticket, bench: bi, st: 'arrive',
      path: [new THREE.Vector3(BENCH[bi], 0, BZ - 0.75)], sp: 1.7 + Math.random() * 0.25, agg: 0, waitT: 0, asked: 0 };
    queue.push(p); drawQueue(); drawPC();
  };
  for (let k = 0; k < 3; k++) { spawn(); const p = queue[queue.length - 1]; p.h.root.position.copy(p.path[0]); p.path = []; sitBench(p); }
  function sitBench(p) { p.st = 'bench'; seatHuman(p.h, BENCH[p.bench], 0.46, BZ, Math.PI); restArms(p); }
  // oturan hasta: kollar aşağıda, eller dizlerin hemen üstünde (IK, mixer güncellemesinden sonra)
  const _kL = new THREE.Vector3(), _kR = new THREE.Vector3(), _tL = new THREE.Vector3(), _tR = new THREE.Vector3(), _out = new THREE.Vector3(), _fw = new THREE.Vector3(), _pole = new THREE.Vector3(), _hd = new THREE.Vector3();
  function restArms(p) {
    const h = p.h; if (!h.bone) return;
    const b = (n) => h.bone(n);
    const B = { uL: b('upperarm.L'), fL: b('forearm.L'), hL: b('hand.L'), uR: b('upperarm.R'), fR: b('forearm.R'), hR: b('hand.R'), tL: b('thigh.L'), tR: b('thigh.R'), sL: b('shin.L'), sR: b('shin.R') };
    if (!B.uL || !B.uR || !B.tL || !B.tR || !B.sL || !B.sR) return;
    h.post = () => {
      const P = G.player.pos, r = h.root.position;
      if (Math.hypot(P.x - r.x, P.z - r.z) > 40) return;
      h.root.updateMatrixWorld(true);
      const ry = h.root.rotation.y; _fw.set(Math.sin(ry), 0, Math.cos(ry));
      B.sL.getWorldPosition(_kL); B.sR.getWorldPosition(_kR); B.tL.getWorldPosition(_tL); B.tR.getWorldPosition(_tR);
      _tL.lerp(_kL, 0.78).addScaledVector(_fw, 0.02); _tL.y += 0.075;
      _tR.lerp(_kR, 0.78).addScaledVector(_fw, 0.02); _tR.y += 0.075;
      _out.copy(_kL).sub(_kR); _out.y = 0; _out.normalize();
      _hd.copy(_fw).multiplyScalar(0.7); _hd.y = -0.7;
      _pole.set(0, -0.5, 0).addScaledVector(_out, 0.8).addScaledVector(_fw, -0.5);
      solveArm(B.uL, B.fL, B.hL, _tL, _pole, _hd);
      _pole.set(0, -0.5, 0).addScaledVector(_out, -0.8).addScaledVector(_fw, -0.5);
      solveArm(B.uR, B.fR, B.hR, _tR, _pole, _hd);
    };
  }
  const walk = (p, dt) => {
    const tgt = p.path[0]; if (!tgt) return true;
    const r = p.h.root.position, dx = tgt.x - r.x, dz = tgt.z - r.z, d = Math.hypot(dx, dz);
    if (d < 0.08) { p.path.shift(); return !p.path.length; }
    const s = Math.min(d, p.sp * dt); r.x += dx / d * s; r.z += dz / d * s; r.y = 0;
    p.h.root.rotation.y += Math.atan2(Math.sin(Math.atan2(dx, dz) - p.h.root.rotation.y), Math.cos(Math.atan2(dx, dz) - p.h.root.rotation.y)) * Math.min(1, dt * 8);
    p.h.play('Walk', 0.25);
    return false;
  };
  const stand = (p) => { p.h.post = null; const r = p.h.root.position; const f = p.st === 'bench' ? BZ - 0.75 : PAT_SEAT.z - 0.6; p.h.root.position.set(p.st === 'bench' ? BENCH[p.bench] : PAT_SEAT.x, 0, f); p.h.force && p.h.force('Idle', 0.2); };
  const callNext = () => {
    const p = queue.find((q) => q.st === 'bench'); if (!p) { G.hud.toast('POLİKLİNİK', 'Bekleyen hasta yok. Biraz sonra yenileri gelecek.'); return; }
    stand(p); p.st = 'in'; called = p;
    p.path = [new THREE.Vector3(-17.3, 0, -58.6), new THREE.Vector3(-17.3, 0, -60.9), new THREE.Vector3(PAT_SEAT.x, 0, -62.9), new THREE.Vector3(PAT_SEAT.x, 0, PAT_SEAT.z + 0.55)];
    G.audio.chime && G.audio.chime(); G.hud.toast('SIRA ' + String(p.no).padStart(3, '0'), `${p.c.age} yaş ${p.c.sex === 'Kadın' ? 'kadın' : 'erkek'} hasta çağrıldı: “${p.c.cc}”`);
    drawQueue(); drawPC();
  };
  const examine = (p) => {
    p.onDone = (res) => {
      seen++; p.st = 'out'; called = null; G.player.sitAt && (G.player.sitAt.busy = false);
      stand(p); p.path = [new THREE.Vector3(PAT_SEAT.x, 0, -62.9), new THREE.Vector3(-17.3, 0, -60.9), new THREE.Vector3(-17.3, 0, -58.6), ARRIVE.clone()];
      G.hud.toast('POLİKLİNİK', res && res.okD ? 'Hasta teşekkür edip çıktı. Sıradaki hastayı çağırabilirsin.' : 'Hasta ayrıldı. Sıradaki hastayı çağırabilirsin.');
      drawQueue(); drawPC();
    };
    G.clinic.startCase(p);
  };

  /* ---------- araya giren hasta: "Hocam bir şey sorabilir miyim?" ---------- */
  // muayene sürerken sıradakilerden biri kapıyı açıp girer; bekledikçe ve geri çevrildikçe sinirlenir (agg 0→3)
  let intr = null, intrT = 14 + Math.random() * 10, autoT = 0;
  const ASK = [
    ['Hocam, pardon… Bir şey sorabilir miyim? Tahlil sonucuma bakıverir misiniz, bir saniyelik iş.', 'Hocam kusura bakmayın, sadece reçete yazdıracaktım, beş dakika sürmez.'],
    ['Hocam bakın ben kırk dakikadır bekliyorum! Sadece bir şey soracağım, neden bu kadar uzun sürüyor?', 'Doktor bey, annem dışarıda fenalaşıyor, sıramız ne zaman gelecek?!'],
    ['Bir saattir kapıda bekliyorum! Burası ne biçim hastane? Herkes içeri giriyor bir biz bekliyoruz!', 'Yeter ama! Sıra mıra dinlemem, şimdi bakacaksınız bana!'],
    ['(kapıyı yumrukluyor) Açın şu kapıyı! Şikâyet edeceğim hepinizi, CİMER\'e yazacağım!', '(bağırıyor) Sizin yüzünüzden ölecek miyiz burada?! Hemen bakın!'],
  ];
  const box = document.createElement('div'); box.id = 'polIntr';
  box.style.cssText = 'position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:9999;max-width:620px;background:rgba(14,18,22,.94);color:#e8eef2;border:1px solid #3b4a55;border-left:4px solid #ffb02e;border-radius:10px;padding:14px 16px;font:15px/1.45 system-ui,sans-serif;display:none;box-shadow:0 10px 40px rgba(0,0,0,.5)';
  document.body.appendChild(box);
  const showIntr = (p) => {
    const lv = Math.min(3, p.agg), line = ASK[lv][Math.floor(Math.random() * 2)];
    box.style.borderLeftColor = ['#ffb02e', '#ff8a2e', '#ff4a2e', '#ff1a1a'][lv];
    const opts = lv >= 2 ? ['Sakin olun, dışarıda sıranızı bekleyin.', 'Güvenliği çağır'] : ['Dışarıda sıranızı bekleyin lütfen.', 'Buyurun, kısaca sorun.'];
    box.innerHTML = `<div style="font-size:12px;letter-spacing:.08em;opacity:.7;margin-bottom:4px">SIRA ${String(p.no).padStart(3, '0')} · ${p.c.age} YAŞ ${p.c.sex === 'Kadın' ? 'KADIN' : 'ERKEK'} · ${['KAPIDA', 'SABIRSIZ', 'SİNİRLİ', 'AGRESİF'][lv]}</div><div style="margin-bottom:10px">“${line}”</div>` +
      opts.map((o, i) => `<button data-i="${i}" style="margin-right:8px;padding:7px 12px;border-radius:7px;border:1px solid #4c5e6a;background:#1d262d;color:#fff;cursor:pointer;font:inherit"><b>${i + 1}</b> ${o}</button>`).join('');
    box.style.display = 'block';
    if (lv >= 2) { G.shake = Math.max(G.shake || 0, 0.06 * lv); G.audio && G.audio.punch && G.audio.punch(); }
    const answer = (i) => {
      box.style.display = 'none'; document.removeEventListener('keydown', key, true);
      if (i === 0) { p.agg++; p.asked++; G.hud.toast('POLİKLİNİK', lv >= 2 ? 'Söylenerek çıktı, kapıyı çarptı.' : 'Hasta mırıldanarak dışarı çıktı.'); back(p); }
      else if (lv < 2) { p.agg = Math.max(0, p.agg - 1); G.hud.toast('POLİKLİNİK', 'Kısaca cevapladın; hasta teşekkür edip sırasına döndü. (Muayenen biraz uzadı.)'); back(p); }
      else { G.hud.toast('GÜVENLİK', 'Güvenlik görevlisi hastayı sakinleştirip bekleme salonuna götürdü.'); p.agg = 1; p.waitT = 0; back(p); }
    };
    const key = (e) => { if (e.code === 'Digit1' || e.code === 'Numpad1') { e.preventDefault(); e.stopPropagation(); answer(0); } else if (e.code === 'Digit2' || e.code === 'Numpad2') { e.preventDefault(); e.stopPropagation(); answer(1); } };
    document.addEventListener('keydown', key, true);
    box.onclick = (e) => { const b = e.target.closest('button'); if (b) answer(+b.dataset.i); };
  };
  const barge = (p) => { stand(p); p.st = 'barge'; intr = p; p.path = [new THREE.Vector3(-17.3, 0, -58.6), new THREE.Vector3(-17.3, 0, -60.7)]; p.sp = 1.9 + p.agg * 0.3; G.audio && G.audio.chime && G.audio.chime(); };
  const back = (p) => { p.st = 'arrive'; p.path = [new THREE.Vector3(-17.3, 0, -58.6), new THREE.Vector3(BENCH[p.bench], 0, BZ - 0.75)]; intr = null; intrT = 18 + Math.random() * 16 - Math.min(10, p.agg * 3); };

  /* ---------- oyuncunun oturması ---------- */
  const sitDown = () => {
    const P = G.player; P.setWeapon && P.setWeapon('fist');
    P.pos.set(DOC_SEAT.x, 0, DOC_SEAT.z); P.yaw = DOC_SEAT.rot;
    seatHuman(P.h, DOC_SEAT.x, 0.46, DOC_SEAT.z, DOC_SEAT.rot);
    P.sitAt = { root: P.h.root.position.clone(), rot: DOC_SEAT.rot, handL: new THREE.Vector3(DESK.x + 0.22, 0.8, DESK.z - 0.3), handR: new THREE.Vector3(DESK.x - 0.42, 0.8, DESK.z - 0.27) };
    G.camLook && G.camLook(DOC_SEAT.rot, 0.28);   // POV: hastaya ve masaya bak
    seated = true; G.hud.toast('POLİKLİNİK 3', 'Bilgisayar başındasın. E: sıradaki hastayı çağır / muayene et · F: kalk');
    drawPC();
  };
  const standUp = () => {
    const P = G.player; P.sitAt = null; P.h.post = null; seated = false;
    P.pos.set(DOC_SEAT.x - 0.9, 0, DOC_SEAT.z + 0.3); P.h.force && P.h.force('Idle', 0.2);
  };
  drawQueue(); drawPC();

  return {
    group: g, queue,
    // acil akışı: ayaktan hasta bekleme salonuna değil Pol 3'ün kapı önü sırasına gelir
    addPatient() { const n = queue.length; spawn(); return queue.length > n ? queue[queue.length - 1] : null; },
    door: new THREE.Vector3((DOOR[0] + DOOR[1]) / 2, 0, R.z1 + 1.2),
    get seated() { return seated; },
    interact(pos, pressed) {
      if (seated) {
        if (G.input.pressed('KeyF')) { standUp(); return null; }
        const p = called;
        if (p && p.st === 'seated') { if (pressed) examine(p); return `<b>E</b> muayeneye başla · <span style="opacity:.8">${String(p.no).padStart(3, '0')} · ${p.c.age} yaş · ${p.c.cc}</span> · <b>F</b> kalk`; }
        if (p) return 'Hasta içeri geliyor… · <b>F</b> kalk';
        if (pressed) callNext();
        return '<b>E</b> sıradaki hastayı çağır · <b>F</b> kalk';
      }
      if (Math.hypot(pos.x - DOC_SEAT.x, pos.z - DOC_SEAT.z) < 1.6) { if (pressed) sitDown(); return '<b>E</b> bilgisayarın başına otur · POLİKLİNİK 3'; }
      // ayaktayken de oturan hastaya muayene
      if (called && called.st === 'seated' && Math.hypot(pos.x - PAT_SEAT.x, pos.z - PAT_SEAT.z) < 1.6) { if (pressed) examine(called); return '<b>E</b> hastayı muayene et'; }
      return null;
    },
    update(dt) {
      const P = G.player, dP = Math.hypot(P.pos.x - DESK.x, P.pos.z - DESK.z);
      lamp.intensity = G.inHospital && dP < 40 ? 22 : 0; lamp.visible = lamp.intensity > 0;
      if (dP > 120) return;
      if (seated && (P.vehicle || P.dead)) { seated = false; P.sitAt = null; }
      // Hemşire Ece (kırmızı alandan) 3-5 dakikada bir Pol 3'te bekleyenleri hatırlatır; her seferinde başka cümle
      remindT -= dt;
      if (remindT <= 0) {
        // yalnız doktor boştayken ve kırmızı alan bomboşken söyler; yoksa 40 sn sonra yeniden bakar
        const wait = queue.filter((q) => q.st === 'bench').length;
        const redEmpty = !(G.clinic && G.clinic.patients.some((q) => q.kind === 'bed' && q.obj.visible && !(q.away > 0)));
        const idle = !seated && !G.clinicOpen && !G.modal && !(G.missions && G.missions.active) && !(G.story && G.story.dialog) && !G.player.vehicle && !G.player.dead;
        if (wait > 0 && G.inHospital && dP > 9 && redEmpty && idle && !(G.vo && G.vo.playing)) {
          let i; do i = Math.floor(Math.random() * REMIND.length); while (i === lastRemind && REMIND.length > 1); lastRemind = i;
          G.hud.toast('HEMŞİRE ECE · KIRMIZI ALAN', REMIND[i], '');
          G.vo && G.vo.nurse('ece_pol' + (i + 1));
          remindT = 240 + Math.random() * 120;   // 4-6 dk: boğaz etmesin
        } else remindT = 40;
      }
      spawnT -= dt;
      if (spawnT <= 0) { spawnT = 4 + Math.random() * 3; if (queue.filter((p) => p.st === 'bench' || p.st === 'arrive' || p.st === 'barge' || p.st === 'asking').length < 3) spawn(); }
      // otur → sıradaki hasta çağrılmadan kendiliğinden girer
      if (seated && !called && !G.clinicOpen) { autoT += dt; if (autoT > 1.2 && queue.some((q) => q.st === 'bench')) { autoT = 0; callNext(); } } else autoT = 0;
      // bekleme süresi uzadıkça sabırsızlık
      for (const q of queue) if (q.st === 'bench') { q.waitT += dt; if (q.waitT > 90 && q.agg < 1) q.agg = 1; if (q.waitT > 180 && q.agg < 2) q.agg = 2; }
      // muayene sürerken (hasta sandalyede / dosya açık) ara ara biri kapıdan girer
      if (!intr && called && called.st === 'seated' && dP < 12) {
        intrT -= dt;
        if (intrT <= 0) { const cand = queue.filter((q) => q.st === 'bench').sort((a, b) => b.agg - a.agg || b.waitT - a.waitT)[0]; if (cand && Math.random() < 0.6 + cand.agg * 0.15) barge(cand); intrT = 16 + Math.random() * 14; }
      }
      for (let i = queue.length - 1; i >= 0; i--) {
        const p = queue[i];
        if (p.st === 'barge') { if (walk(p, dt)) { p.st = 'asking'; p.h.force && p.h.force('Idle', 0.2); const P2 = G.player.pos; p.h.root.rotation.y = Math.atan2(P2.x - p.h.root.position.x, P2.z - p.h.root.position.z); showIntr(p); } }
        else if (p.st === 'arrive') { if (walk(p, dt)) sitBench(p); }
        else if (p.st === 'in') { if (walk(p, dt)) { p.st = 'seated'; seatHuman(p.h, PAT_SEAT.x, 0.46, PAT_SEAT.z, PAT_SEAT.rot); restArms(p); drawPC(); drawQueue(); G.hud.toast('HASTA', 'Hasta karşına oturdu. E ile muayeneye başla.'); } }
        else if (p.st === 'out') { if (walk(p, dt)) { g.remove(p.h.root); queue.splice(i, 1); drawPC(); } }
        if (dP < 60) p.h.update(dt);
      }
    },
  };
}
