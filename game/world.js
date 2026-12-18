// Pendik şehri: yol ağı, binalar (pencere shader'ı), ışıklı kutu dükkân tabelaları, hastane kampüsü, cami, sahil, deniz, yağmur.
// Birimler metre. +X doğu, +Z güney (deniz güneyde), +Y yukarı.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, canvasTex, place, Kit, noiseTex, radialTex, signAtlas, wideSign } from './util.js';

export const XS = [-360, -240, -120, 0, 120, 240, 360];
export const ZS = [-360, -240, -120, 0, 120, 240, 360];
export const E5 = 120, COAST = 360, SEA = 384;
export const HILLS_X = 900, HILLS_Z = -1180;
export const OUT_X = 1160;   // doğu/batı mahallelerinin (suburbs.js) dış sınırı   // kuzeydeki tepe bölgesi (hills.js) sınırları
const alongXGaps = [-240, 240];
// satır başına dikey sokak kayması (m) — j: z=-360..360, i: x=-360..360
const JOG = [
  [0, 0, 22, -18, 26, 0, 0],
  [0, 26, -14, 18, -10, -24, 0],
  [0, -18, 0, 8, 0, 20, 0],
  [0, 14, 0, 0, 0, -16, 0],
  [0, -22, 10, -20, 14, 22, 0],
  [0, 24, -18, 26, -22, -12, 0],
  [0, -10, 16, -14, 18, 12, 0],
];
// kaldırılan kenarlar (T kavşak / çıkmaz / birleşik blok): [i0, j0, i1, j1]
const CUT = [[4, 0, 4, 1], [2, 5, 2, 6], [2, 1, 3, 1], [4, 5, 5, 5], [5, 2, 5, 3], [3, 4, 3, 5]];
const SW = 5; // kaldırım
export const vW = () => 14;
export const hW = (j) => (ZS[j] === E5 ? 30 : ZS[j] === COAST ? 16 : 14);
export const U = { uTime: { value: 0 }, uNight: { value: 1 }, uRain: { value: 1 }, uDay: { value: 0 } };

const SIGNS = [
  ['DÖNER 24 SAAT', '#ff3b3b'], ['KEBAP · LAHMACUN', '#ffb000'], ['SİMİTÇİ FIRINI', '#ffd84a'], ['ÇAY OCAĞI', '#ff7a2b'],
  ['ECZANE', '#ff2050'], ['NÖBETÇİ ECZANE', '#3bff7a'], ['BERBER', '#19f0ff'], ['TEKEL BÜFE', '#ff2bd6'],
  ['BAKLAVA', '#ffd84a'], ['KUMPİR', '#ff9d00'], ['PİDE SALONU', '#ff5a3b'], ['İMPLANT KLİNİĞİ', '#19f0ff'],
  ['KUAFÖR', '#ff2bd6'], ['AYRANCI', '#e8f6ff'], ['KOKOREÇ', '#ff3b3b'], ['MANAV', '#6bff4a'],
  ['İNTERNET KAFE', '#3bb0ff'], ['TERZİ', '#19f0ff'], ['DİŞ KLİNİĞİ', '#a07bff'], ['KARGO ŞUBESİ', '#ffb000'],
  ['OTEL PENDİK', '#ff2bd6'], ['KIRAATHANE', '#ffd84a'], ['BALIKÇI', '#3bb0ff'], ['MİDYE DOLMA', '#ff7a2b'],
  ['TATLICI', '#ff6ad5'], ['OPTİK', '#19f0ff'], ['HIRDAVAT', '#3bff7a'], ['DÖVİZ BÜROSU', '#ffd84a'],
  ['EMLAKÇI', '#ff2bd6'], ['PASTANE', '#ffb4e0'], ['BÖREKÇİ', '#ffb000'], ['ESNAF LOKANTASI', '#ff5a3b'],
  ['GSM AKSESUAR', '#19f0ff'], ['SİNEMA', '#a07bff'], ['KIRTASİYE', '#3bff7a'], ['PENDİKSPOR', '#ffd84a'],
  ['METRO', '#ff2050'], ['OTOPARK', '#3bb0ff'], ['TAKSİ DURAĞI', '#ffd84a'], ['DOLMUŞ', '#ffd84a'],
  ['AVM PENDİK', '#ff2bd6'], ['ORGANİK PAZAR', '#6bff4a'], ['SICAK SİMİT', '#ffd84a'], ['İSKENDER', '#ff3b3b'],
  ['TOST · AYRAN', '#ff9d00'], ['ÇİĞ KÖFTE', '#ff3b3b'], ['KARAOKE', '#ff2bd6'], ['SPOR SALONU', '#19f0ff'],
];
const AD = [['İMPLANT %50 İNDİRİM', '#19f0ff'], ['KIRTASİYE: OKULA DÖNÜŞ', '#3bff7a'], ['AYRAN: SERİNLE', '#e8f6ff'],
  ['PENDİKSPOR ŞAMPİYON', '#ffd84a'], ['KARGO AYNI GÜN', '#ffb000'], ['TAZE PİDE ₺90', '#ff2bd6'], ['ADALAR VAPURU', '#3bb0ff'], ['SICAK SİMİT', '#ffd84a']];

export function buildWorld(scene) {
  let seaRef = null, foamRef = null; const hazeMats = [], flags = [];
  const group = new THREE.Group();
  const r = rng(77);
  const colliders = [];
  const GRID = 16, gx0 = -1200, gz0 = -1200, GN = 150;
  const grid = new Map();
  const addBox = (x0, x1, z0, z1, h, y0 = 0, tag = '') => {
    const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1: y0 + h, tag };
    colliders.push(b);
    for (let i = Math.floor((b.x0 - gx0) / GRID); i <= Math.floor((b.x1 - gx0) / GRID); i++)
      for (let j = Math.floor((b.z0 - gz0) / GRID); j <= Math.floor((b.z1 - gz0) / GRID); j++) {
        const k = i * GN + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b);
      }
    return b;
  };

  // ---------------- malzemeler ----------------
  const asphaltRough = noiseTex(256, '#7a7a7a', 120, { repeat: [1, 1] }); asphaltRough.colorSpace = THREE.NoColorSpace;
  const asphalt = noiseTex(512, '#2f3033', 22, { repeat: [1, 1], cracks: 14 });
  const roadMat = new THREE.MeshStandardMaterial({ map: asphalt, roughnessMap: asphaltRough, roughness: 0.6, metalness: 0.06, color: 0xbdbdbd });
  const walk = noiseTex(512, '#6f6c66', 26, { repeat: [1, 1] });
  const walkMat = new THREE.MeshStandardMaterial({ map: walk, roughness: 0.75, metalness: 0.02, color: 0xa6a29a });
  walk.repeat.set(400, 400); walk.wrapS = walk.wrapT = THREE.RepeatWrapping;
  asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping; asphaltRough.wrapS = asphaltRough.wrapT = THREE.RepeatWrapping;
  const markMat = new THREE.MeshStandardMaterial({ color: 0xe4e4df, roughness: 0.5, emissive: 0x111111 });
  const yellowMark = new THREE.MeshStandardMaterial({ color: 0xf0bc1a, roughness: 0.5, emissive: 0x140e00 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x9c9b96, roughness: 0.8 });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x6a7076, roughness: 0.5, metalness: 0.7 });

  // ---------------- zemin ----------------
  // zemin sahil çizgisinde biter (eskiden denizin 700 m üstünü kaplıyordu, deniz görünmüyordu)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 2400), walkMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, SEA - 1200); ground.receiveShadow = true;
  walk.repeat.set(600, 600);
  group.add(ground);

  // ---------------- yol ağı ----------------
  const NX = XS.length, NZ = ZS.length;
  const nodes = [];
  // DÜZENSİZ AĞ: satırlar (D-100, sahil, kampüs önü) düz kalır; dikey sokaklar her satırda kayar → açılı, kırık caddeler
  // (hastaneyi çeviren x=±120 / z=-120..0 sabit; tepe yolu bağlantıları (±240,-360) sabit; harita kenarı sütunları sabit)
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) nodes.push({ id: j * NX + i, i, j, x: XS[i] + (JOG[j] ? JOG[j][i] : 0), z: ZS[j], adj: [] });
  const edges = [];
  const removed = (a, b) => (a.i === 3 && b.i === 3 && Math.min(a.j, b.j) === 2) || CUT.some(([i0, j0, i1, j1]) => (a.i === i0 && a.j === j0 && b.i === i1 && b.j === j1) || (a.i === i1 && a.j === j1 && b.i === i0 && b.j === j0));
  const link = (a, b, w) => { if (removed(a, b)) return; const e = { a: a.id, b: b.id, w, len: Math.hypot(b.x - a.x, b.z - a.z) }; edges.push(e); a.adj.push(b.id); b.adj.push(a.id); };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const n = nodes[j * NX + i];
    if (i < NX - 1) link(n, nodes[j * NX + i + 1], hW(j));
    if (j < NZ - 1) link(n, nodes[(j + 1) * NX + i], vW(i));
  }
  const roadGeos = [], kit = new Kit();
  const box1 = new THREE.BoxGeometry(1, 1, 1);
  const plane1 = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  kit.def('dash', plane1, markMat).def('ydash', plane1, yellowMark).def('curb', box1, curbMat, { receive: true })
     .def('zebra', plane1, markMat);
  kit.def('neonstrip', box1, neonMat);
  kit.def('fascia', box1, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.1 }), { cast: false });
  kit.def('ac', box1, new THREE.MeshStandardMaterial({ color: 0x55585f, roughness: 0.5, metalness: 0.6 }))
     .def('antenna', new THREE.CylinderGeometry(0.08, 0.15, 1, 6).translate(0, 0.5, 0), darkMetal);
  kit.def('col', box1, new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.35, metalness: 0.2 }), { cast: true });
  kit.def('trunk', new THREE.CylinderGeometry(0.15, 0.25, 3.6, 7).translate(0, 1.8, 0), new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.9 }), { cast: true })
     .def('crown', new THREE.IcosahedronGeometry(1.8, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), { cast: true });
  // Pendik apartman dokusu: balkon parapeti, kiremit çatı (tek çizimde binlerce kopya)
  kit.def('tank', new THREE.CylinderGeometry(0.65, 0.65, 1.5, 12).translate(0, 0.75, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.2 }), { cast: true })
     .def('dish', new THREE.CylinderGeometry(0.42, 0.18, 0.12, 14).rotateX(-1.05).translate(0, 0.75, 0), new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.4, metalness: 0.3 }), { cast: false })
     .def('laundry', box1, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide }), { cast: false })
     .def('flagpole', new THREE.CylinderGeometry(0.06, 0.09, 1, 8).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xd8dde2, roughness: 0.3, metalness: 0.8 }), { cast: true });
  kit.def('balc', box1, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), { cast: false });
  { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
    const rg = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); rg.translate(0, 0, -0.5);
    kit.def('roof', rg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), { cast: true }); }
  const stallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  kit.def('stall', box1, stallMat, { cast: true }).def('awning', new THREE.BoxGeometry(1, 0.15, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0x111111 }));
  kit.def('islandlight', new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
  const poolTex = radialTex('rgba(255,255,255,0.55)', 'rgba(255,255,255,0)');
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  kit.def('pole', new THREE.CylinderGeometry(0.09, 0.14, 8, 6).translate(0, 4, 0), darkMetal)
     .def('arm', new THREE.BoxGeometry(0.1, 0.1, 2.2).translate(0, 0, 1.1), darkMetal)
     .def('lamp', new THREE.BoxGeometry(0.5, 0.12, 0.9), neonMat)
     .def('pool', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat, { receive: false });
  const spinners = [], bobbers = [], parkSpots = [];
  const strip = (x0, z0, x1, z1, w, y = 0) => {
    const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 8, uv.getY(k) * len / 8);
    g.rotateY(Math.atan2(x1 - x0, z1 - z0)); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return g;
  };
  for (const n of nodes) {
    if (!n.adj.length) continue;
    const hw = hW(n.j), vw = vW(n.i);
    roadGeos.push(strip(n.x, n.z - hw / 2, n.x, n.z + hw / 2, vw));
    roadGeos.push(new THREE.CircleGeometry(Math.max(hw, vw) * 0.62, 20).rotateX(-Math.PI / 2).translate(n.x, 0.002, n.z));   // açılı bağlantı köşeleri
  }
  function inOther(x, z, self) {
    for (const f of edges) { if (f === self) continue; const A = nodes[f.a], B = nodes[f.b], dx = B.x - A.x, dz = B.z - A.z, L = dx * dx + dz * dz || 1;
      let t = ((x - A.x) * dx + (z - A.z) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(A.x + dx * t - x, A.z + dz * t - z) < f.w / 2 - 0.2) return true; }
    for (const n of nodes) if (n.adj.length && Math.hypot(n.x - x, n.z - z) < Math.max(hW(n.j), vW(n.i)) * 0.6) return true;
    return false;
  }
  for (const e of edges) {
    const A = nodes[e.a], B = nodes[e.b];
    const horiz = A.z === B.z;
    const ia = horiz ? vW(A.i) / 2 : hW(A.j) / 2, ib = horiz ? vW(B.i) / 2 : hW(B.j) / 2;
    const _ll = Math.hypot(B.x - A.x, B.z - A.z) || 1, dx = (B.x - A.x) / _ll, dz = (B.z - A.z) / _ll;
    const x0 = A.x + dx * ia, z0 = A.z + dz * ia, x1 = B.x - dx * ib, z1 = B.z - dz * ib;
    roadGeos.push(strip(x0, z0, x1, z1, e.w));
    const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(dx, dz);
    const px = -dz, pz = dx; // yan
    const lanes = e.w >= 30 ? [-5, 5, -10, 10] : e.w >= 16 ? [-4, 4] : [];
    for (let s = 3; s < len - 3; s += 9) {
      const cx = x0 + dx * s, cz = z0 + dz * s;
      if (e.w >= 30) { /* E-5: ortada bariyer */ } else kit.add('ydash', place(cx, 0.03, cz, ang, 0.18, 1, 3.2));
      for (const o of lanes) kit.add('dash', place(cx + px * o, 0.03, cz + pz * o, ang, 0.16, 1, 3));
    }
    // kenar çizgileri + bordür
    for (const sd of [-1, 1]) {
      const o = sd * (e.w / 2 - 0.5);
      const oc = sd * (e.w / 2 + 0.15);
      // başka bir yolun asfaltına giren kısımlar çizilmez (açılı kavşakta bordür yolun ortasından geçmesin)
      const STP = 2;
      for (let t0 = 0; t0 < len; t0 += STP) {
        const t1 = Math.min(len, t0 + STP), tm = (t0 + t1) / 2, cx = x0 + dx * tm, cz = z0 + dz * tm;
        if (inOther(cx + px * oc, cz + pz * oc, e)) continue;
        kit.add('dash', place(cx + px * o, 0.03, cz + pz * o, ang, 0.15, 1, t1 - t0 + 0.02));
        kit.add('curb', place(cx + px * oc, 0.07, cz + pz * oc, ang, 0.3, 0.16, t1 - t0 + 0.02));
      }
    }
    // yaya geçidi
    if (e.w < 30) for (const [sx, sz, t] of [[x0, z0, 2.2], [x1, z1, -2.2]]) {
      for (let k = -e.w / 2 + 1.2; k < e.w / 2 - 1; k += 1.4) kit.add('zebra', place(sx + dx * t + px * k, 0.035, sz + dz * t + pz * k, ang, 0.7, 1, 3.2));
    }
    // E-5 orta bariyer (çarpışmalı)
    if (e.w >= 30) {
      kit.add('curb', place((x0 + x1) / 2, 0.36, (z0 + z1) / 2, ang, 0.8, 0.72, len));
      if (Math.abs(dx) > 0) addBox(Math.min(x0, x1), Math.max(x0, x1), A.z - 0.4, A.z + 0.4, 0.62, 0, 'barrier');
      kit.add('fascia', place((x0 + x1) / 2, 0.76, (z0 + z1) / 2, ang, 0.3, 0.12, len), new THREE.Color(0xa9adb0));
    }
  }
  // ---------------- ızgara dışı yollar: çapraz caddeler ve kıvrımlı çarşı sokakları ----------------
  // Izgara (trafik/yaya ağı) korunur; bu yollar üstüne eklenir. Binalar roadDist ile bu yolları kendiliğinden boş bırakır.
  const NP = (i, j) => { const n = nodes[j * NX + i]; return [n.x, n.z]; };
  const XROADS = [
    { name: 'ESKİ ANKARA ASFALTI', w: 14, pts: [[-360, -360], NP(1, 1), NP(2, 2)] },
    { name: 'BAĞLAR CD.', w: 12, pts: [NP(4, 0), NP(5, 1), NP(6, 2)] },
    { name: 'BATI ÇARŞI SK.', w: 9, curve: true, pts: [[-360, 296], [-318, 318], [-268, 290], [-214, 314], [-160, 288], [-120, 302]] },
    { name: 'ESKİ ÇARŞI SK.', w: 9, curve: true, pts: [[120, 300], [160, 284], [204, 312], [252, 290], [300, 316], [360, 296]] },
    { name: 'YOKUŞ SK.', w: 9, curve: true, pts: [[-240, 184], [-212, 162], [-184, 198], [-152, 172], [-120, 186]] },   // (-60,180) camii bloğu; yokuş batıdaki blokta
  ];
  const XSEG = [];
  for (const xr of XROADS) {
    let P = xr.pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
    if (xr.curve) { const cr = new THREE.CatmullRomCurve3(P, false, 'centripetal'); const L = cr.getLength(); P = cr.getSpacedPoints(Math.ceil(L / 5)); }
    else { const Q = [P[0]]; for (let k = 1; k < P.length; k++) { const n = Math.ceil(P[k - 1].distanceTo(P[k]) / 5); for (let t = 1; t <= n; t++) Q.push(P[k - 1].clone().lerp(P[k], t / n)); } P = Q; }
    xr.poly = P;
    for (let k = 0; k < P.length - 1; k++) XSEG.push({ ax: P[k].x, az: P[k].z, bx: P[k + 1].x, bz: P[k + 1].z, w: xr.w, name: xr.name });
  }
  {
    const xg = [], joint = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
    for (const xr of XROADS) {
      const P = xr.poly; let acc = 0;
      for (let k = 0; k < P.length - 1; k++) {
        const A = P[k], B = P[k + 1], len = A.distanceTo(B), dx = (B.x - A.x) / len, dz = (B.z - A.z) / len, px = -dz, pz = dx, ang = Math.atan2(dx, dz);
        xg.push(strip(A.x, A.z, B.x, B.z, xr.w, 0.006));
        const jg = joint.clone().scale(xr.w / 2, 1, xr.w / 2).translate(B.x, 0.006, B.z); xg.push(jg);
        for (const sd of [-1, 1]) {   // kenar çizgisi + bordür (ızgara kavşağı içinde bordür çizme)
          const o = sd * (xr.w / 2 - 0.4), oc = sd * (xr.w / 2 + 0.15), mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2;
          const offA = onRoadGrid(A.x + px * oc, A.z + pz * oc) || onRoadGrid(B.x + px * oc, B.z + pz * oc);
          if (!offA) kit.add('dash', place(mx + px * o, 0.036, mz + pz * o, ang, 0.14, 1, len + 0.3));
          if (!offA) kit.add('curb', place(mx + px * oc, 0.07, mz + pz * oc, ang, 0.3, 0.16, len + 0.3));
        }
        for (let t = 2; t < len; t += 9) { const cx = A.x + dx * (t + (acc % 9)), cz = A.z + dz * (t + (acc % 9)); if (t + (acc % 9) < len && !onRoadGrid(cx, cz)) kit.add('ydash', place(cx, 0.037, cz, ang, 0.16, 1, 3)); }
        // sokak lambası (tek taraf, 28 m'de bir)
        if (k % 6 === 0) for (let t = 2; t < len; t += 28) { const sd = (k % 2) ? 1 : -1, o = sd * (xr.w / 2 + 1.2), x = A.x + dx * t + px * o, z = A.z + dz * t + pz * o; if (onRoadGrid(x, z)) continue;
          const la = Math.atan2(-px * sd, -pz * sd), lc = new THREE.Color(1.0, 0.72, 0.4); kit.add('pole', place(x, 0, z)); kit.add('arm', place(x, 7.9, z, la));
          const hx = x - px * sd * 2.1, hz = z - pz * sd * 2.1; kit.add('lamp', place(hx, 7.85, hz, la), lc.clone().multiplyScalar(1.6)); kit.add('pool', place(hx, 0.05, hz, 0, 14, 1, 14), lc.clone().multiplyScalar(0.4)); addBox(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 8, 0, 'pole'); }
        acc += len;
      }
    }
    roadGeos.push(...xg);
  }
  function onRoadGrid(x, z) { return gridDist(x, z) < 0.5; }
  // kaldırılan yol şeritleri: cep parkı (çim + ağaç sırası + bank yok, sade)
  {
    const lawnM = new THREE.MeshStandardMaterial({ map: noiseTex(256, '#3a6431', 30, { repeat: [4, 4] }), roughness: 0.95 }), lg = [];
    for (const [i0, j0, i1, j1] of CUT) {
      const A = nodes[j0 * NX + i0], B = nodes[j1 * NX + i1], L = Math.hypot(B.x - A.x, B.z - A.z), dx = (B.x - A.x) / L, dz = (B.z - A.z) / L;
      const a0 = (A.j === B.j ? vW(A.i) : hW(A.j)) / 2 + 3, a1 = L - a0;
      lg.push(strip(A.x + dx * a0, A.z + dz * a0, A.x + dx * a1, A.z + dz * a1, 15, 0.015));
      for (let t = a0 + 4; t < a1 - 3; t += 8) for (const sd of [-1, 1]) tree(A.x + dx * t - dz * sd * 4.5, A.z + dz * t + dx * sd * 4.5, 0.75 + r() * 0.3);
    }
    if (lg.length) { const m = new THREE.Mesh(mergeGeometries(lg), lawnM); m.receiveShadow = true; group.add(m); }
  }
  function gridDist(x, z) {
    let md = 1e9;
    for (const e of edges) { const A = nodes[e.a], B = nodes[e.b], dx = B.x - A.x, dz = B.z - A.z, L = dx * dx + dz * dz || 1;
      let t = ((x - A.x) * dx + (z - A.z) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(A.x + dx * t - x, A.z + dz * t - z) - e.w / 2; if (d < md) md = d; }
    return md;
  }
  const roads = new THREE.Mesh(mergeGeometries(roadGeos), roadMat);
  roads.receiveShadow = true; group.add(roads);
  // ---------------- D-100 yaya üst geçidi (Millet Bahçesi önü) — hikâyedeki "Köprü altı" buluşma yeri ----------------
  const BRIDGE = { x: -180, z0: E5 - 26, z1: E5 + 19, y: 6.2, w: 4.2, spot: new THREE.Vector3(-180, 0, E5 - 17.8) };
  {
    const conc = new THREE.MeshStandardMaterial({ color: 0xa9a7a0, roughness: 0.85 }), rail = new THREE.MeshStandardMaterial({ color: 0x4f5a5e, roughness: 0.5, metalness: 0.6 });
    const bg = [], rg = [], B = BRIDGE, hx = B.w / 2, cz = (B.z0 + B.z1) / 2, L = B.z1 - B.z0;
    bg.push(new THREE.BoxGeometry(B.w, 0.9, L).translate(B.x, B.y - 0.45, cz));                       // tabliye
    for (const sd of [-1, 1]) { bg.push(new THREE.BoxGeometry(0.25, 0.55, L).translate(B.x + sd * (hx - 0.12), B.y + 0.27, cz));   // beton korkuluk altı
      rg.push(new THREE.BoxGeometry(0.08, 0.08, L).translate(B.x + sd * (hx - 0.12), B.y + 1.15, cz));
      for (let z = B.z0 + 0.6; z < B.z1; z += 1.5) rg.push(new THREE.BoxGeometry(0.05, 0.6, 0.05).translate(B.x + sd * (hx - 0.12), B.y + 0.85, z)); }
    // ayaklar: iki kaldırımda ve orta refüjde, çift kolon
    for (const pz of [E5 - 19.2, E5, E5 + 17.2]) for (const sd of [-1, 1]) {
      const px = B.x + sd * 1.4; bg.push(new THREE.BoxGeometry(0.6, B.y - 0.9, 0.6).translate(px, (B.y - 0.9) / 2, pz)); addBox(px - 0.3, px + 0.3, pz - 0.3, pz + 0.3, B.y - 0.9, 0, 'pole');
    }
    bg.push(new THREE.BoxGeometry(B.w, 0.5, 0.8).translate(B.x, B.y - 1.15, E5 - 19.2)); bg.push(new THREE.BoxGeometry(B.w, 0.5, 0.8).translate(B.x, B.y - 1.15, E5 + 17.2));
    // merdivenler: kuzeyde parka doğru, güneyde kaldırım boyunca (görsel + çarpışma)
    const stairs = (x0, z0, dx, dz, n, w) => { for (let k = 0; k < n; k++) { const h = B.y * (1 - (k + 1) / (n + 1)), x = x0 + dx * k, z = z0 + dz * k;
      const g = new THREE.BoxGeometry(Math.abs(dx) > 0 ? Math.abs(dx) + 0.02 : w, 0.2, Math.abs(dz) > 0 ? Math.abs(dz) + 0.02 : w); g.translate(x, h, z); bg.push(g); }
      const xe = x0 + dx * (n - 1), ze = z0 + dz * (n - 1), ax = Math.min(x0, xe) - (dx ? 0.2 : w / 2), bx = Math.max(x0, xe) + (dx ? 0.2 : w / 2), az = Math.min(z0, ze) - (dz ? 0.2 : w / 2), bz = Math.max(z0, ze) + (dz ? 0.2 : w / 2);
      bg.push(new THREE.BoxGeometry(bx - ax, 0.35, bz - az).translate((ax + bx) / 2, 0.17, (az + bz) / 2)); addBox(ax, bx, az, bz, B.y * 0.5, 0, 'wall'); };
    stairs(B.x, B.z0 - 0.15, 0, -0.32, 22, 2.6);
    bg.push(new THREE.BoxGeometry(2.6, 0.9, 2.6).translate(B.x + 2.1, B.y - 0.45, B.z1 - 1.3));
    stairs(B.x + 3.6, B.z1 - 1.3, 0.32, 0, 22, 2.4);
    const bm = new THREE.Mesh(mergeGeometries(bg), conc); bm.castShadow = true; bm.receiveShadow = true; group.add(bm);
    const rm = new THREE.Mesh(mergeGeometries(rg), rail); rm.castShadow = true; group.add(rm);
    // köprü altı: tabliyeye asılı sarı sodyum lamba
    const lc = new THREE.Color(1.0, 0.7, 0.38); kit.add('lamp', place(B.x, B.y - 1.0, E5 - 17.5, 0), lc.clone().multiplyScalar(1.6)); kit.add('pool', place(B.x, 0.05, E5 - 17.5, 0, 10, 1, 10), lc.clone().multiplyScalar(0.45));
  }

  // ---------------- binalar ----------------
  const bGeos = [], hospGeos = [];
  const signs = [];   // {x,y,z,ang,w,h,idx}
  const ads = [];
  const atlas = trAtlas(SIGNS.concat(AD).map(([t, c]) => ({ t, c })).slice(0, 64));
  // yüksek bloklar: TOKİ/rezidans tonları; gri az, renkli panel çok (tekdüze olmasın)
  const bColors = [0x9a9a96, 0xc4baa8, 0x87909a, 0xd9a273, 0x7fa6c4, 0xc98a6e, 0x9fb88c, 0xe0c07a, 0xb98fa8, 0x6f9c9a, 0xd8d0c0, 0xa65d4f, 0x8aa0b8, 0xe2b48c];
  // Pendik apartmanları: sıva/boya tonları (krem, bej, somon, açık sarı, gri-yeşil, kırık beyaz)
  // mahalle apartmanları: somon, hardal, fıstık yeşili, gök mavisi, kiremit, lila, şeftali, nane… gerçek Türkiye sokak paleti
  const plaster = [0xd8cbb2, 0xe4dac6, 0xe9a88a, 0xe8c35e, 0xb5cf8e, 0x9cc3dc, 0xc97a5a, 0xc6a9cf, 0xf0c49a, 0xa9d6c0, 0xf2e2a8, 0xd98c8c,
    0x8fb4a0, 0xe6b27a, 0xbcc2bb, 0xc6a487, 0xf3d9c4, 0x7fa8c9, 0xd6b45a, 0xb8876a];
  const tile = [0x8e3f2a, 0x9b4b31, 0x7a3a2a, 0xa35a3c];
  const LAUNDRY = [0xffffff, 0xe94e4e, 0x3d7fd8, 0xf2c94c, 0x6fcf97, 0xbb6bd9, 0xf2994a, 0xeeeeee, 0x2d3a5a];
  const pushBox = (arr, x0, x1, z0, z1, y0, h, color, seed) => {
    const g = new THREE.BoxGeometry(x1 - x0, h, z1 - z0); g.translate((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2);
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3), sd = new Float32Array(n);
    for (let k = 0; k < n; k++) { col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; sd[k] = seed; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
    arr.push(g);
  };
  const lotHitsRoad = (x0, x1, z0, z1) => { for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) if (roadDist(x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 4) < 0.5) return true; return false; };
  const building = (x0, x1, z0, z1, h, opts = {}) => {
    if (!opts.tag && !opts.arr && lotHitsRoad(x0, x1, z0, z1)) {
      // çapraz/kıvrımlı yol arsayı kesiyor: arsayı küçük parsellere böl, yola değmeyenleri farklı yükseklikte kur (düzensiz mahalle dokusu)
      if (!opts.sub && x1 - x0 > 12 && z1 - z0 > 12) { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        for (const [a, b, c, d] of [[x0, mx - 1, z0, mz - 1], [mx + 1, x1, z0, mz - 1], [x0, mx - 1, mz + 1, z1], [mx + 1, x1, mz + 1, z1]])
          building(a, b, c, d, Math.max(7, h * (0.45 + r() * 0.5)), Object.assign({}, opts, { sub: true })); }
      return null;
    }
    const res = opts.zone === 'pendik' || opts.zone === 'mid';
    const seed = Math.floor(r() * 997), col = opts.color ?? (res ? plaster : bColors)[Math.floor(r() * (res ? plaster : bColors).length)];
    pushBox(opts.arr || bGeos, x0, x1, z0, z1, 0, h, col, seed);
    addBox(x0, x1, z0, z1, h, 0, opts.tag || 'bld');
    if (res) {
      // balkonlar: pencere ızgarasına hizalı (3.3 m kat, 2.6 m açıklık), ön/arka cephede
      if (r() < 0.7) {
        const bc = new THREE.Color(col).offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.08, 0).multiplyScalar(0.85 + r() * 0.12), FW = 2.6;
        for (const [zf, sz] of [[z1, 1], [z0, -1]]) {
          for (let cu = Math.ceil(x0 / FW) + 1; cu * FW + FW * 0.5 < x1 - 1; cu += 2) {
            for (let fl = 2; fl * 3.3 + 1.2 < h - 1.5; fl++) if (r() < 0.85) {
              kit.add('balc', place(cu * FW + FW * 0.5, fl * 3.3 + 0.5, zf + sz * 0.55, 0, FW * 1.75, 1.0, 1.1), bc);
              if (r() < 0.14) kit.add('laundry', place(cu * FW + FW * 0.5 + (r() - 0.5) * 1.5, fl * 3.3 + 1.5, zf + sz * 0.95, 0, 1.2 + r() * 1.2, 0.55 + r() * 0.3, 0.02), new THREE.Color(LAUNDRY[Math.floor(r() * LAUNDRY.length)]));
            }
          }
        }
      }
      // alçak apartmanlara kiremit çatı (Pendik'in eski dokusu)
      if (h < 26 && r() < 0.6) {
        const w = x1 - x0, d = z1 - z0, along = w > d;
        kit.add('roof', place((x0 + x1) / 2, h, (z0 + z1) / 2, along ? Math.PI / 2 : 0, (along ? d : w) + 0.8, 2.2 + r() * 1.4, (along ? w : d) + 0.8), new THREE.Color(tile[Math.floor(r() * tile.length)]));
        return seed;
      }
      const nt = 1 + Math.floor(r() * 3);
      for (let k = 0; k < nt; k++) kit.add('tank', place(x0 + 1.5 + r() * (x1 - x0 - 3), h, z0 + 1.5 + r() * (z1 - z0 - 3), 0, 1, 0.8 + r() * 0.5, 1), new THREE.Color(r() < 0.5 ? 0xf0f0f0 : 0x9fb6c8));
      const nd = Math.floor(r() * 5);
      for (let k = 0; k < nd; k++) kit.add('dish', place(x0 + 1 + r() * (x1 - x0 - 2), h, z1 - 1 - r() * 3, (r() - 0.5) * 0.6, 1 + r() * 0.4, 1, 1 + r() * 0.4));
    }
    // kademeli kule
    if (!opts.flat && h > 30 && r() < 0.55) {
      const ix = (x1 - x0) * 0.18, iz = (z1 - z0) * 0.18, h2 = h * (0.25 + r() * 0.35);
      pushBox(opts.arr || bGeos, x0 + ix, x1 - ix, z0 + iz, z1 - iz, h, h2, col, seed + 1);
      neonEdges(x0 + ix, x1 - ix, z0 + iz, z1 - iz, h + h2);
      if (r() < 0.5) kit.add('antenna', place((x0 + x1) / 2, h + h2, (z0 + z1) / 2, 0, 1, 6 + r() * 12, 1));
    } else if (!opts.flat) {
      if (r() < (res ? 0.18 : 0.6)) neonEdges(x0, x1, z0, z1, h);
    }
    // çatı detayları
    if (!opts.flat) for (let k = 0; k < 2 + r() * 3; k++) {
      const ax = x0 + 2 + r() * (x1 - x0 - 4), az = z0 + 2 + r() * (z1 - z0 - 4);
      kit.add('ac', place(ax, h + 0.6, az, r() * 3, 1.6 + r(), 1.2, 1.2 + r()));
    }
    return seed;
  };
  // eskiden neon kenar çizgisi: şimdi çatı parapeti (beton harpuşta) + yüksek binalarda kırmızı uçak ikaz lambası
  const PARAPET = [0xd9d4ca, 0xc9c5bd, 0xb9b6b0, 0xe2ddd2, 0xa9a7a3, 0xcfc8ba];
  const warnLamp = new THREE.Color(1.6, 0.12, 0.08);
  function neonEdges(x0, x1, z0, z1, h) {
    const c = new THREE.Color(PARAPET[Math.floor(r() * PARAPET.length)]);
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) if (r() < 0.6 && h > 45) kit.add('neonstrip', place(x, h + 0.75, z, 0, 0.3, 0.3, 0.3), warnLamp);
    kit.add('fascia', place((x0 + x1) / 2, h + 0.4, z0 + 0.1, 0, x1 - x0, 0.8, 0.25), c);
    kit.add('fascia', place((x0 + x1) / 2, h + 0.4, z1 - 0.1, 0, x1 - x0, 0.8, 0.25), c);
    kit.add('fascia', place(x0 + 0.1, h + 0.4, (z0 + z1) / 2, 0, 0.25, 0.8, z1 - z0), c);
    kit.add('fascia', place(x1 - 0.1, h + 0.4, (z0 + z1) / 2, 0, 0.25, 0.8, z1 - z0), c);
  }

  // yüzlere tabela
  const shopSigns = (x0, x1, z0, z1, h, faces) => {
    for (const f of faces) {
      const along = f === 'N' || f === 'S' ? x1 - x0 : z1 - z0;
      const n = Math.max(1, Math.floor(along / 9));
      for (let k = 0; k < n; k++) {
        if (r() < 0.25) continue;
        const t = (k + 0.5) / n, w = Math.min(7, along / n - 1.2), idx = Math.floor(r() * SIGNS.length);
        const y = 4.6 + r() * 0.4;
        if (f === 'S') signs.push({ x: x0 + t * (x1 - x0), y, z: z1 + 0.06, ang: 0, w, h: w / 4, idx });
        if (f === 'N') signs.push({ x: x0 + t * (x1 - x0), y, z: z0 - 0.06, ang: Math.PI, w, h: w / 4, idx });
        if (f === 'E') signs.push({ x: x1 + 0.06, y, z: z0 + t * (z1 - z0), ang: Math.PI / 2, w, h: w / 4, idx });
        if (f === 'W') signs.push({ x: x0 - 0.06, y, z: z0 + t * (z1 - z0), ang: -Math.PI / 2, w, h: w / 4, idx });
      }
      // dikey bıçak tabela
      if (h > 14 && r() < 0.5) {
        const idx = Math.floor(r() * SIGNS.length), hh = 9 + r() * 5;
        const cx = f === 'E' ? x1 + 1.2 : f === 'W' ? x0 - 1.2 : x0 + 2 + r() * (x1 - x0 - 4);
        const cz = f === 'S' ? z1 + 1.2 : f === 'N' ? z0 - 1.2 : z0 + 2 + r() * (z1 - z0 - 4);
        const ang = (f === 'S' || f === 'N') ? Math.PI / 2 : 0;
        signs.push({ x: cx, y: 8 + hh / 2, z: cz, ang, w: hh, h: hh / 4, idx, vertical: true, both: true });
      }
    }
  };

  const blocks = [];       // yaya döngüleri
  // girilebilir dükkân: zemin katta 10 m derinliğinde oda, kapı +z yüzünde
  const shops = []; const SHOPK = ['eczane', 'doner', 'nalbur', 'kahve', 'zirh'];
  const shopBuilding = (x0, x1, z0, z1, h) => {
    const seed = Math.floor(r() * 997), col = plaster[Math.floor(r() * plaster.length)], G0 = 4.6, D = 10;
    const w = Math.min(12, x1 - x0 - 1), sx0 = (x0 + x1) / 2 - w / 2, sx1 = sx0 + w, sz0 = z1 - D;
    pushBox(bGeos, x0, x1, z0, z1, G0, h - G0, col, seed); addBox(x0, x1, z0, z1, h - G0, G0, 'bld');
    for (const [a, b, c, d] of [[x0, x1, z0, sz0], [x0, sx0, sz0, z1], [sx1, x1, sz0, z1]]) if (b - a > 0.05 && d - c > 0.05) { pushBox(bGeos, a, b, c, d, 0, G0, col, seed); addBox(a, b, c, d, G0, 0, 'bld'); }
    shops.push({ x0: sx0, x1: sx1, z0: sz0, z1, h: G0 - 0.1, kind: SHOPK[shops.length % SHOPK.length] });
    if (r() < 0.6) neonEdges(x0, x1, z0, z1, h);
  };
  // müstakil bahçeli ev mahalleleri (Pendik'in yamaç/sahil arkası villa dokusu)
  const VILLA = new Set(['-300,180', '300,180', '300,60', '-300,60', '180,180']);
  const zoneOf = (cx, cz) => cz < -240 ? 'mega' : cz < -120 ? 'tower' : cz < 0 ? 'mid' : cz < E5 ? 'mid' : 'pendik';
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
    // kaymış düğümler: iç dikdörtgen (yaya döngüsü, park/cami gibi özel bloklar) ve dış dikdörtgen (binalar; açılı yola taşan parsel bölünür)
    const nLT = nodes[j * NX + i], nRT = nodes[j * NX + i + 1], nLB = nodes[(j + 1) * NX + i], nRB = nodes[(j + 1) * NX + i + 1];
    const ix0 = Math.max(nLT.x, nLB.x) + vW(i) / 2 + SW, ix1 = Math.min(nRT.x, nRB.x) - vW(i + 1) / 2 - SW;
    const ox0 = Math.min(nLT.x, nLB.x) + vW(i) / 2 + SW, ox1 = Math.max(nRT.x, nRB.x) - vW(i + 1) / 2 - SW;
    const cz0 = ZS[j] + hW(j) / 2 + SW, cz1 = ZS[j + 1] - hW(j + 1) / 2 - SW;
    const cx = (XS[i] + XS[i + 1]) / 2, cz = (ZS[j] + ZS[j + 1]) / 2;   // anahtar: nominal blok merkezi (park/cami/villa eşlemesi)
    const special = (cx === -180 && (cz === -60 || cz === 60)) || (cx === -60 && cz === 60) || (cx === 180 && cz === -60) || (cx === -60 && cz === 180) || (cx === 60 && cz === 300) || VILLA.has(cx + ',' + cz);
    const cx0 = ix0, cx1 = ix1;
    // açılı sokakla blok arasında kalan kama: küçük meydan (kaldırım + ağaç sırası)
    for (const [w0, w1] of [[ox0, ix0], [ix1, ox1]]) if (w1 - w0 > 5) for (let tz = cz0 + 4; tz < cz1 - 3; tz += 9) {
      const tx = (w0 + w1) / 2 + (r() - 0.5) * (w1 - w0 - 4); if (roadDist(tx, tz) > 2.2 && !(cz > -120 && cz < 0 && cx > -120 && cx < 120)) tree(tx, tz, 0.7 + r() * 0.3);
    }
    // hastane kampüsü tek yaya döngüsü: kaldırımın bordür tarafında (cam cepheye/kanada yapışmaz, kampüs içinden geçmez)
    if (cz > -120 && cz < 0 && cx > -120 && cx < 120) { if (cx < 0) blocks.push({ x0: -112, x1: 112, z0: -112, z1: -8, cx: 0, cz: -60, hosp: true }); continue; }
    blocks.push({ x0: ix0 - 2.5, x1: ix1 + 2.5, z0: cz0 - 2.5, z1: cz1 + 2.5, cx, cz });
    if ((cx === -180 && cz === -60) || (cx === -180 && cz === 60) || (cx === -60 && cz === 60)) { park(cx0, cx1, cz0, cz1); continue; }
    if (cx === 180 && cz === -60) { parking(cx0, cx1, cz0, cz1); continue; }
    if (cx === -60 && cz === 180) { mosque(cx0, cx1, cz0, cz1); continue; }
    if (cx === 60 && cz === 300) { bazaar(cx0, cx1, cz0, cz1); continue; }
    if (VILLA.has(cx + ',' + cz)) { villas(cx0, cx1, cz0, cz1); continue; }
    const zone = zoneOf(cx, cz);
    const nx = zone === 'mega' ? 2 : zone === 'tower' ? 2 : 3, nz = zone === 'pendik' ? 3 : 2;
    const gap = 3;
    const lw = (cx1 - cx0 - gap * (nx - 1)) / nx, ld = (cz1 - cz0 - gap * (nz - 1)) / nz;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      const low = zone !== 'mega' && r() < 0.08;       // eskiden boş arsa: şimdi alçak bina
      let x0 = cx0 + a * (lw + gap), x1 = x0 + lw, z0 = cz0 + b * (ld + gap), z1 = z0 + ld;
      const edge = a === 0 || b === 0 || a === nx - 1 || b === nz - 1;
      if (!edge) { x0 += 2; x1 -= 2; z0 += 2; z1 -= 2; }
      const h = low ? 6 + r() * 4 : zone === 'mega' ? 70 + r() * 90 : zone === 'tower' ? 35 + r() * 60 : zone === 'mid' ? 16 + r() * 26 : 9 + r() * 20;
      const faces = [];
      if (b === nz - 1 && (zone === 'pendik' || zone === 'mid') && x1 - x0 > 9 && z1 - z0 > 13 && shops.length < 16 && r() < 0.42 && !lotHitsRoad(x0, x1, z0, z1)) {
        shopBuilding(x0, x1, z0, z1, Math.max(h, 12));
        if (a === 0) faces.push('W'); if (a === nx - 1) faces.push('E');
        shopSigns(x0, x1, z0, z1, h, faces); continue;
      }
      if (building(x0, x1, z0, z1, h, { zone }) == null) continue;
      if (b === nz - 1) faces.push('S'); if (b === 0) faces.push('N'); if (a === nx - 1) faces.push('E'); if (a === 0) faces.push('W');
      shopSigns(x0, x1, z0, z1, h, faces);
      if (h > 20 && r() < 0.35) ads.push({ x: (x0 + x1) / 2, y: h + 5, z: (z0 + z1) / 2, ang: r() < 0.5 ? 0 : Math.PI / 2, w: 16, h: 4, idx: 48 + Math.floor(r() * AD.length) });
    }
    // sokak ağaçları (Pendik bölgesinde)
  }

  // dış halka: çevre yolunun dışı boş kalmasın — bitişik binalar + aralarda dar ara sokak, en dışta görünmez sınır
  {
    const E = XS[XS.length - 1] + 7 + SW + 2, Wd = XS[0] - 7 - SW - 2, N = ZS[0] - hW(0) / 2 - SW - 2, DEP = 46;
    const GAPS = alongXGaps;   // tepelere (hills.js) çıkan yolların geçtiği boşluklar
    const row = (a0, a1, fixed0, fixed1, alongX) => {
      let t = a0;
      while (t < a1 - 8) {
        let w = Math.min(a1 - t, 22 + r() * 22); const h = 30 + r() * 70;
        if (alongX) { const g = GAPS.find((g) => t < g + 13 && t + w > g - 13); if (g != null) { if (t < g - 21) w = g - 13 - t; else { t = g + 13; continue; } } }
        else { const j = ZS.findIndex((z) => z < COAST && t < z + hW(ZS.indexOf(z)) / 2 + SW + 1 && t + w > z - hW(ZS.indexOf(z)) / 2 - SW - 1);   // doğu/batı mahallelerine çıkan caddeler
          if (j >= 0) { const g0 = ZS[j] - hW(j) / 2 - SW - 1, g1 = ZS[j] + hW(j) / 2 + SW + 1; if (t < g0 - 8) w = g0 - t; else { t = g1; continue; } } }
        if (alongX) building(t, t + w, fixed0, fixed1, h); else building(fixed0, fixed1, t, t + w, h);
        t += w + 4 + r() * 3;             // ara sokak
      }
    };
    row(N - DEP + 1, COAST - 12, E, E + DEP, false);           // doğu
    row(N - DEP + 1, COAST - 12, Wd - DEP, Wd, false);         // batı
    row(Wd - DEP, E + DEP, N - DEP, N, true);                 // kuzey
    // görünmez sınır (yürüyerek/araçla haritadan çıkılmasın) — kuzey artık tepelere (hills.js) açık; sınır tepe bölgesinin kenarında
    const L = 6;
    // doğu/batı artık açık: sınır OUT_X'te (suburbs.js mahalleleri); tepe bölgesinin dışında kalan kuzey köşeler kapalı
    const HX = HILLS_X, HZ = HILLS_Z;
    addBox(OUT_X, OUT_X + L, N - DEP - L, SEA + 200, 40, 0, 'bound');
    addBox(-OUT_X - L, -OUT_X, N - DEP - L, SEA + 200, 40, 0, 'bound');
    addBox(HX, OUT_X + L, N - DEP - L, N - DEP, 40, 0, 'bound').inZ = 1;
    addBox(-OUT_X - L, -HX, N - DEP - L, N - DEP, 40, 0, 'bound').inZ = 1;
    addBox(HX, HX + L, HZ - L, N - DEP, 400, 0, 'bound');                      // doğu
    addBox(-HX - L, -HX, HZ - L, N - DEP, 400, 0, 'bound');                    // batı
    addBox(-HX - L, HX + L, HZ - L, HZ, 400, 0, 'bound');                      // kuzey
  }
  // uzak silüet: harita dışındaki mega şehir
  for (let k = 0; k < 110; k++) {
    const a = r() * Math.PI * 2, d = 520 + r() * 380;
    const x = Math.cos(a) * d, z = Math.sin(a) * d - 60;
    if (z > SEA - 20) continue;
    const tower = r() < 0.16, s = tower ? 22 + r() * 18 : 26 + r() * 40, h = tower ? 80 + r() * 90 : 16 + r() * 34;
    if (Math.abs(x) - s / 2 < 440 && z + s / 2 > -440) continue;
    if (z - s / 2 < -400) continue;   // kuzey artık tepe bölgesi (hills.js): silüet yok
    if (Math.abs(x) - s / 2 < OUT_X + 10) continue;   // doğu/batı artık oynanan mahalleler (suburbs.js)
    pushBox(bGeos, x - s / 2, x + s / 2, z - s / 2, z + s / 2, 0, h, tower ? 0x8a9198 : plaster[Math.floor(r() * plaster.length)], Math.floor(r() * 997));
    addBox(x - s / 2, x + s / 2, z - s / 2, z + s / 2, h, 0, 'bld');
  }

  // ---------------- hastane kampüsü ----------------
  const H = { acilDoor: new THREE.Vector3(65, 0, -31.5), acilMarker: new THREE.Vector3(65, 0, -24), spawn: new THREE.Vector3(65, 0, -45),
    amb: [[52, -19, 0], [78, -19, 0]], main: new THREE.Vector3(-30, 0, -26), helipad: new THREE.Vector3(-30, 52, -85) };
  {
    const hc = 0xd7dde6;
    building(-70, 10, -100, -70, 52, { arr: hospGeos, color: 0xc9d2dc, flat: true, tag: 'hosp' });
    building(20, 92, -100, -76, 36, { arr: hospGeos, color: 0xc0cad6, flat: true, tag: 'hosp' });
    // podyum: zemin kat oyuk (iç mekân interior.js'te), üst kısım 5–14 m
    pushBox(hospGeos, -100, 100, -70, -32, 5, 9, hc, 211); addBox(-100, 100, -70, -32, 9, 5, 'hosp');
    building(-110, -80, -110, -70, 22, { arr: hospGeos, color: 0xb9c4d0, flat: true, tag: 'hosp' });
    // ACİL kanopisi
    pushBox(hospGeos, 44, 86, -32, -15, 4.6, 0.6, 0xe6ebf0, 5); addBox(44, 86, -32, -15, 0.6, 4.6, 'canopy');
    for (const x of [46, 84]) for (const z of [-17]) { kit.add('col', place(x, 2.3, z, 0, 0.6, 4.6, 0.6)); addBox(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 4.6); }
    kit.add('fascia', place(65, 4.6, -15, 0, 42, 0.6, 0.12), new THREE.Color(0xc0141f));
    // ana giriş saçağı
    pushBox(hospGeos, -46, -14, -32, -22, 4.2, 0.4, 0xe6ebf0, 6); addBox(-46, -14, -32, -22, 0.4, 4.2, 'canopy');
    for (const x of [-44, -16]) { kit.add('col', place(x, 2.1, -23, 0, 0.5, 4.2, 0.5)); addBox(x - 0.25, x + 0.25, -23.25, -22.75, 4.2); }
    // cam cephe şeritleri
    for (let y = 2; y < 50; y += 3.6) kit.add('fascia', place(-30, y, -69.85, 0, 80, 0.12, 0.08), new THREE.Color(0xdde2e6));
    kit.add('fascia', place(0, 14.1, -32, 0, 200, 0.5, 0.16), new THREE.Color(0x1d4f91));
    // helipad
    const hp = new THREE.Mesh(new THREE.CircleGeometry(9, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
      map: canvasTex(256, 256, (g) => { g.fillStyle = '#2a2f36'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ffd84a'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke();
        g.fillStyle = '#fff'; g.font = '800 150px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 128, 136); }), roughness: 0.7 }));
    hp.position.set(-30, 52.05, -85); group.add(hp);
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; kit.add('neonstrip', place(-30 + Math.cos(a) * 9.4, 52.15, -85 + Math.sin(a) * 9.4, 0, 0.3, 0.2, 0.3), new THREE.Color(0.25, 1.2, 0.45)); }
    // tabelalar
    const big = new THREE.Mesh(new THREE.PlaneGeometry(64, 5.2), litSign(trSign('MARVARD ACİL', '#19f0ff', 2048, 170, 110, 'PENDİK · ACİL SERVİS KAMPÜSÜ', TR_HOSP), 0.5));
    big.position.set(-20, 11, -31.9); group.add(big);
    const acil = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.2), litSign(trSign('ACİL SERVİS', '#ff2040', 1024, 200, 120, null, TR_ACIL), 0.6));
    acil.position.set(65, 7.6, -31.9); group.add(acil);
    const acilTop = new THREE.Mesh(new THREE.PlaneGeometry(40, 8), litSign(trSign('+ ACİL', '#ff2040', 1024, 200, 140, null, TR_ACIL), 0.6, { side: THREE.DoubleSide }));
    acilTop.position.set(-30, 60, -70); group.add(acilTop);
    // kampüs zemin çizgileri: ambulans park alanı
    for (const [x, z] of H.amb) {
      kit.add('ydash', place(x - 1.6, 0.03, z, 0, 0.15, 1, 7)); kit.add('ydash', place(x + 1.6, 0.03, z, 0, 0.15, 1, 7));
    }
    kit.add('ydash', place(45.8, 0.03, -19, 0, 0.15, 1, 5.5));   // doktorun park yeri (Polo)
    // kapı (cam)
    // bahçe ağaçları
    for (let x = -100; x <= 100; x += 14) if (Math.abs(x - 65) > 25 && Math.abs(x + 30) > 20) tree(x, -12);
  }

  // ---------------- park, otopark, cami, çarşı ----------------
  function tree(x, z, s = 1) {
    kit.add('trunk', place(x, 0, z, r() * 6, s, s * (1 + r() * 0.4), s));
    kit.add('crown', place(x, 4.2 * s, z, r() * 6, s * (1.6 + r() * 0.6), s * (1.4 + r() * 0.5), s * (1.6 + r() * 0.6)), new THREE.Color().setHSL(0.28 + r() * 0.08, 0.5, 0.12 + r() * 0.08));
    addBox(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 3);
  }
  // ---------------- müstakil bahçeli evler (villa mahallesi) ----------------
  // her parselde: çim bahçe, alçak bahçe duvarı + demir kapı aralığı, 1–2 katlı ev, kiremit çatı, ağaç; bazılarında havuz/çardak
  function villas(x0, x1, z0, z1) {
    const lawn = villas.lawn || (villas.lawn = new THREE.MeshStandardMaterial({ map: noiseTex(256, '#3f6a34', 34, { repeat: [3, 3] }), roughness: 0.95 }));
    const walls = [], lawns = [];
    const NXL = Math.max(1, Math.round((x1 - x0) / 24)), NZL = Math.max(1, Math.round((z1 - z0) / 26));
    const lw = (x1 - x0) / NXL, ld = (z1 - z0) / NZL;
    const wallCols = [0xe9e2d0, 0xd8c9a8, 0xcfd3cc, 0xe6d2b8];
    for (let a = 0; a < NXL; a++) for (let b = 0; b < NZL; b++) {
      const px0 = x0 + a * lw, px1 = px0 + lw, pz0 = z0 + b * ld, pz1 = pz0 + ld;
      if (lotHitsRoad(px0, px1, pz0, pz1)) continue;
      const front = b === NZL - 1 ? 1 : b === 0 ? -1 : (a % 2 ? 1 : -1);      // kapı en yakın sokağa
      const gl = new THREE.PlaneGeometry(lw - 0.6, ld - 0.6).rotateX(-Math.PI / 2); gl.translate((px0 + px1) / 2, 0.02, (pz0 + pz1) / 2); lawns.push(gl);
      // bahçe duvarı (0,9 m) — ön yüzde 3,2 m kapı aralığı
      const wc = wallCols[Math.floor(r() * wallCols.length)], t = 0.25, wh = 0.9, gx = (px0 + px1) / 2;
      const seg = (a0, a1, b0, b1) => { pushBox(walls, a0, a1, b0, b1, 0, wh, wc, 0); addBox(a0, a1, b0, b1, wh, 0, 'wall'); };
      const fz = front > 0 ? pz1 - t : pz0, bz = front > 0 ? pz0 : pz1 - t;
      seg(px0, gx - 1.6, fz, fz + t); seg(gx + 1.6, px1, fz, fz + t); seg(px0, px1, bz, bz + t);
      seg(px0, px0 + t, pz0, pz1); seg(px1 - t, px1, pz0, pz1);
      kit.add('col', place(gx - 1.75, 0.7, fz + t / 2, 0, 0.45, 1.4, 0.45)); kit.add('col', place(gx + 1.75, 0.7, fz + t / 2, 0, 0.45, 1.4, 0.45));
      // ev: bahçenin arka yarısında, önde bahçe kalır
      const hw = Math.min(lw - 7, 9 + r() * 4), hd = Math.min(ld - 11, 8 + r() * 3), floors = r() < 0.7 ? 2 : 1, hh = floors * 3.2 + 0.4;
      const hx = px0 + 3 + r() * (lw - 6 - hw), hz = front > 0 ? pz0 + 3 : pz1 - 3 - hd;
      const col = plaster[Math.floor(r() * plaster.length)], seed = Math.floor(r() * 997);
      pushBox(bGeos, hx, hx + hw, hz, hz + hd, 0, hh, col, seed); addBox(hx, hx + hw, hz, hz + hd, hh, 0, 'bld');
      const along = hw > hd;
      kit.add('roof', place(hx + hw / 2, hh, hz + hd / 2, along ? Math.PI / 2 : 0, (along ? hd : hw) + 1.0, 2.0 + r() * 1.2, (along ? hw : hd) + 1.0), new THREE.Color(tile[Math.floor(r() * tile.length)]));
      // giriş sundurması + basamak
      const dz = front > 0 ? hz + hd : hz;
      kit.add('balc', place(hx + hw / 2, 2.9, dz + front * 1.1, 0, 3.2, 0.18, 2.2), new THREE.Color(col).multiplyScalar(0.9));
      kit.add('col', place(hx + hw / 2 - 1.4, 1.45, dz + front * 2.0, 0, 0.22, 2.9, 0.22)); kit.add('col', place(hx + hw / 2 + 1.4, 1.45, dz + front * 2.0, 0, 0.22, 2.9, 0.22));
      // ağaçlar, havuz ya da çardak
      for (let k = 0; k < 1 + Math.floor(r() * 3); k++) { const tx = px0 + 2 + r() * (lw - 4), tz = front > 0 ? pz1 - 2.5 - r() * 5 : pz0 + 2.5 + r() * 5; if (Math.abs(tx - gx) > 2.5) tree(tx, tz, 0.6 + r() * 0.4); }
      const yz0 = front > 0 ? hz + hd + 3.5 : pz0 + 1.5, yz1 = front > 0 ? pz1 - 1.5 : hz - 3.5;
      if (yz1 - yz0 > 6 && r() < 0.35) {
        const pw = Math.min(8, lw - 10), px = r() < 0.5 ? px0 + 2 : px1 - 2 - pw, pd = Math.min(4.5, yz1 - yz0 - 1);
        kit.add('col', place(px + pw / 2, 0.08, yz0 + 0.5 + pd / 2, 0, pw + 0.8, 0.16, pd + 0.8));
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2), villas.water || (villas.water = new THREE.MeshStandardMaterial({ color: 0x3aa6c8, roughness: 0.06, metalness: 0.1, emissive: 0x0a3040 })));
        pool.position.set(px + pw / 2, 0.17, yz0 + 0.5 + pd / 2); group.add(pool);
      } else if (yz1 - yz0 > 5 && r() < 0.4) {
        const cx = r() < 0.5 ? px0 + 4 : px1 - 4, cz = (yz0 + yz1) / 2;
        for (const [ox, oz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) kit.add('trunk', place(cx + ox, 0, cz + oz, 0, 0.6, 0.66, 0.6));
        kit.add('roof', place(cx, 2.4, cz, 0, 3.6, 1.0, 3.6), new THREE.Color(0x6b4a30));
      }
    }
    if (lawns.length) { const m = new THREE.Mesh(mergeGeometries(lawns), lawn); m.receiveShadow = true; group.add(m); }
    if (walls.length) { const m = new THREE.Mesh(mergeGeometries(walls), villas.wallMat || (villas.wallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }))); m.castShadow = true; m.receiveShadow = true; group.add(m); }
  }
  function park(x0, x1, z0, z1) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: noiseTex(256, '#1d3320', 40, { repeat: [12, 12] }), roughness: 0.95 }));
    g.position.set((x0 + x1) / 2, 0.01, (z0 + z1) / 2); g.receiveShadow = true; group.add(g);
    for (let k = 0; k < 45; k++) tree(x0 + 4 + r() * (x1 - x0 - 8), z0 + 4 + r() * (z1 - z0 - 8), 0.8 + r() * 0.6);
    // park süs havuzu (mermer kenar, ortada fıskiye sütunu)
    const marble = new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.55 });
    const fnt = new THREE.Group(); fnt.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); group.add(fnt);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.2, 0.7, 28), marble); rim.position.y = 0.35; fnt.add(rim);
    const wat = new THREE.Mesh(new THREE.CircleGeometry(4.6, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f5a66, roughness: 0.08, metalness: 0.2 })); wat.position.y = 0.62; fnt.add(wat);
    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 2.4, 14), marble); col2.position.y = 1.2; fnt.add(col2);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 0.6, 0.5, 20), marble); bowl.position.y = 2.5; fnt.add(bowl);
    fnt.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    addBox((x0 + x1) / 2 - 2, (x0 + x1) / 2 + 2, (z0 + z1) / 2 - 2, (z0 + z1) / 2 + 2, 2);
    kit.add('col', place((x0 + x1) / 2, 1, (z0 + z1) / 2, 0, 4, 2, 4));
  }
  function parking(x0, x1, z0, z1) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), roadMat);
    g.position.set((x0 + x1) / 2, 0.015, (z0 + z1) / 2); g.receiveShadow = true; group.add(g);
    for (let row = 0; row < 3; row++) for (let k = 0; k < 18; k++) {
      const x = x0 + 6 + k * 5.6, z = z0 + 14 + row * 30;
      kit.add('dash', place(x - 2.8, 0.03, z, 0, 0.12, 1, 5.5));
      if (r() < 0.45) parkSpots.push([x, z, r() < 0.5 ? 0 : Math.PI]);
    }
    building(x1 - 14, x1 - 4, z1 - 12, z1 - 4, 4, { color: 0x9a9c9e, flat: true });
    signs.push({ x: x1 - 9, y: 5.2, z: z1 - 3.9, ang: 0, w: 8, h: 2, idx: 36 });
  }
  function mosque(x0, x1, z0, z1) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const stone = new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.7 });
    const lead = new THREE.MeshStandardMaterial({ color: 0x8d989f, roughness: 0.5, metalness: 0.25 });   // kurşun kaplı kubbe: gri, mat
    const m = new THREE.Group(); m.position.set(cx, 0, cz); group.add(m);
    const base = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 30), stone); base.position.y = 6; m.add(base);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 4, 24), stone); drum.position.y = 14; m.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(11, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lead); dome.position.y = 16; m.add(dome);
    for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const sd = new THREE.Mesh(new THREE.SphereGeometry(4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lead); sd.position.set(dx * 10, 12, dz * 10); m.add(sd);
    }
    for (const dx of [-17, 17]) {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 44, 12), stone); sh.position.set(dx, 22, 15); m.add(sh);
      for (const y of [30, 38]) { const bal = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.6, 0.8, 14), stone); bal.position.set(dx, y, 15); m.add(bal);
        kit.add('neonstrip', place(cx + dx, y + 0.5, cz + 15, 0, 3.6, 0.1, 3.6), new THREE.Color(1.0, 0.82, 0.55)); }
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.3, 6, 12), lead); cap.position.set(dx, 47, 15); m.add(cap);
      addBox(cx + dx - 1.3, cx + dx + 1.3, cz + 13.7, cz + 16.3, 44);
    }
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    addBox(cx - 15, cx + 15, cz - 15, cz + 15, 26, 0, 'mosque');
    // avlu ışığı
    const fl = new THREE.PointLight(0xffd7a0, 2000, 70, 2); fl.position.set(cx, 4, cz + 26); group.add(fl);
    for (let k = 0; k < 8; k++) tree(x0 + 5 + k * ((x1 - x0 - 10) / 7), z1 - 4, 0.8);
  }
  function bazaar(x0, x1, z0, z1) {
    for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) {
      const x = x0 + 10 + a * ((x1 - x0 - 20) / 5), z = z0 + 12 + b * ((z1 - z0 - 24) / 3);
      const c = new THREE.Color().setHSL(r(), 0.8, 0.45);
      kit.add('stall', place(x, 0.5, z, 0, 5, 1, 3), new THREE.Color(0x6b4a33));
      kit.add('awning', place(x, 2.8, z, 0, 6, 1, 4), c);
      addBox(x - 2.5, x + 2.5, z - 1.5, z + 1.5, 1);
      if (r() < 0.5) signs.push({ x, y: 3.3, z: z + 2.05, ang: 0, w: 4, h: 1, idx: Math.floor(r() * SIGNS.length) });
    }
    const strings = new THREE.Color(1.0, 0.78, 0.48).multiplyScalar(1.1);
    for (let k = 0; k < 7; k++) kit.add('neonstrip', place((x0 + x1) / 2, 4.2, z0 + 8 + k * 14, 0, x1 - x0, 0.05, 0.05), strings);
  }

  // ---------------- sahil, iskele, deniz, adalar ----------------
  {
    // deniz duvarı (iskele açıklıkları hariç)
    const piers = [[-70, -50], [150, 166]];
    let xs = -1500;
    for (const [a, b] of piers) { addBox(xs, a, SEA - 1, SEA + 1, 3, 0, 'sea'); xs = b; }
    addBox(xs, 1500, SEA - 1, SEA + 1, 3, 0, 'sea');
    kit.add('curb', place(0, 0.4, SEA, 0, 3000, 0.8, 1.4));
    for (const [a, b] of piers) {
      const g = new THREE.Mesh(new THREE.BoxGeometry(b - a, 1.2, 110), new THREE.MeshStandardMaterial({ color: 0x3a3a3f, roughness: 0.8 }));
      g.position.set((a + b) / 2, -0.58, SEA + 55); g.receiveShadow = true; group.add(g);
      addBox(a - 1, a, SEA, SEA + 110, 3, 0, 'sea'); addBox(b, b + 1, SEA, SEA + 110, 3, 0, 'sea'); addBox(a, b, SEA + 110, SEA + 111, 3, 0, 'sea');
      kit.add('fascia', place(a, 1.0, SEA + 55, 0, 0.08, 0.08, 110), new THREE.Color(0x9aa0a5));
      kit.add('fascia', place(b, 1.0, SEA + 55, 0, 0.08, 0.08, 110), new THREE.Color(0x9aa0a5));
    }
    // iskele binası
    building(-74, -46, SEA + 84, SEA + 106, 9, { color: 0xdcd6c8, flat: true });
    const isk = new THREE.Mesh(new THREE.PlaneGeometry(24, 3), litSign(trSign('PENDİK İSKELESİ', '#3bb0ff', 1024, 128, 80), 0.5));
    isk.position.set(-60, 7, SEA + 83.9); isk.rotation.y = Math.PI; group.add(isk);
    const isk2 = isk.clone(); isk2.rotation.y = 0; isk2.position.z = SEA + 106.1; group.add(isk2);
    // deniz
    const nTex = canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const a = Math.sin(x * 0.1) * Math.cos(y * 0.13) + Math.sin((x + y) * 0.07) * 0.6 + Math.sin(x * 0.31 - y * 0.2) * 0.3;
        const b = Math.cos(x * 0.12 + 1) * Math.sin(y * 0.09) + Math.cos((x - y) * 0.05) * 0.6;
        const i = (y * w + x) * 4; img.data[i] = 128 + a * 40; img.data[i + 1] = 128 + b * 40; img.data[i + 2] = 255; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [80, 40] });
    const seaMat = new THREE.MeshStandardMaterial({ color: 0x041420, roughness: 0.08, metalness: 0.3, normalMap: nTex, normalScale: new THREE.Vector2(0.4, 0.4) }); seaRef = seaMat;
    // kıyı köpüğü: rıhtıma vuran dalga
    const foamTex = canvasTex(512, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let k = 0; k < 900; k++) { const x = Math.random() * w, y = Math.pow(Math.random(), 1.6) * h; g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5 * (1 - y / h)})`; g.fillRect(x, y, 2 + Math.random() * 10, 1 + Math.random() * 2); } }, { repeat: [60, 1] });
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(3000, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.55, depthWrite: false }));
    foam.position.set(0, -1.0, SEA + 4); group.add(foam); foamRef = foamTex;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 2400).rotateX(-Math.PI / 2), seaMat);
    sea.position.set(0, -1.1, SEA + 1200); group.add(sea);
    seaMat.userData.tex = nTex;
    // adalar silüeti
    // Adalar: her ada birkaç tepeden oluşur (Büyükada'nın iki tepesi gibi); gündüz pus mavisi, gece siyah
    const islandMat = new THREE.MeshBasicMaterial({ color: 0x07080d, fog: false }); hazeMats.push([islandMat, 0x07080d, 0x8494a0]);
    const hill = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    for (const [x, z, s] of [[-500, 1700, 1], [-100, 1900, 1.3], [350, 1800, 0.9], [800, 2100, 1.2]]) {
      for (let k = 0; k < 3; k++) { const isl = new THREE.Mesh(hill, islandMat); const hs = 200 * s * (0.55 + r() * 0.45); isl.scale.set(hs * 1.5, hs * (0.22 + r() * 0.16), hs * 0.55); isl.position.set(x + (k - 1) * 150 * s + (r() - 0.5) * 40, -2, z + (r() - 0.5) * 40); group.add(isl); }
      for (let k = 0; k < 14; k++) kit.add('islandlight', place(x + (r() - 0.5) * 360 * s, 4 + r() * 20, z - 60 * s, 0, 1.2, 1.2, 1.2), new THREE.Color(1.4, 1.1, 0.6));
    }
    // tekneler
    const hull = new THREE.MeshStandardMaterial({ color: 0xe9e9ef, roughness: 0.4 });
    for (let k = 0; k < 7; k++) {
      const b = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 10), hull); body.position.y = 0.2; b.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 3.5), new THREE.MeshStandardMaterial({ color: 0x2a3138, emissive: new THREE.Color(1.0, 0.82, 0.55).multiplyScalar(0.6 + r() * 0.4), emissiveIntensity: 0.35 }));
      cab.position.set(0, 1.6, -0.5); b.add(cab);
      b.position.set(-130 + k * 50 + (k > 2 ? 90 : 0), -0.6, SEA + 30 + r() * 60); b.rotation.y = r() * 0.6 - 0.3; group.add(b); bobbers.push(b);
    }
    // vapur
    const ferry = new THREE.Group();
    const fh = new THREE.Mesh(new THREE.BoxGeometry(12, 4, 46), hull); fh.position.y = 1; ferry.add(fh);
    const fu = new THREE.Mesh(new THREE.BoxGeometry(10, 4, 30), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0xffe0a0, emissiveIntensity: 0.25 })); fu.position.y = 5; ferry.add(fu);
    const fc = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 5, 12), new THREE.MeshStandardMaterial({ color: 0xd02030 })); fc.position.set(0, 9, -4); ferry.add(fc);
    ferry.position.set(-30, -0.6, SEA + 260); ferry.rotation.y = 1.2; group.add(ferry); bobbers.push(ferry); ferry.userData.ferry = true;
    // Marmara'da demirli yük gemileri ve tanker (konteyner renkleri, beyaz köprüüstü)
    const shipHull = [0x6b1f1f, 0x1d2a3a, 0x2b2b2b, 0x24403a], CONT = [0xc0392b, 0x2e86de, 0xf39c12, 0x27ae60, 0xecf0f1, 0x8e44ad];
    for (const [x, z, ry, tanker] of [[-420, SEA + 620, 0.3, false], [260, SEA + 760, -0.5, true], [620, SEA + 540, 0.9, false], [-760, SEA + 900, -0.2, true]]) {
      const sh = new THREE.Group(), L = tanker ? 120 : 140;
      const hm = new THREE.MeshStandardMaterial({ color: shipHull[Math.floor(r() * shipHull.length)], roughness: 0.6 });
      const hb = new THREE.Mesh(new THREE.BoxGeometry(20, 9, L), hm); hb.position.y = 3; sh.add(hb);
      const red = new THREE.Mesh(new THREE.BoxGeometry(20.2, 2, L + 0.2), new THREE.MeshStandardMaterial({ color: 0x8a2a20, roughness: 0.7 })); red.position.y = -0.5; sh.add(red);
      const br = new THREE.Mesh(new THREE.BoxGeometry(17, 12, 12), new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: 0.5, emissive: 0xffe2a8, emissiveIntensity: 0.15 })); br.position.set(0, 13, -L / 2 + 10); sh.add(br);
      const fn = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 5), hm); fn.position.set(0, 21, -L / 2 + 8); sh.add(fn);
      if (!tanker) for (let a = 0; a < 7; a++) for (let b = 0; b < 2; b++) { const c = new THREE.Mesh(new THREE.BoxGeometry(17, 2.6 * (1 + Math.floor(r() * 3)), 12), new THREE.MeshStandardMaterial({ color: CONT[Math.floor(r() * CONT.length)], roughness: 0.8 })); c.position.set(0, 7.5 + c.geometry.parameters.height / 2, -L / 2 + 26 + a * 15 + b * 0.1); sh.add(c); }
      else { const pipe = new THREE.Mesh(new THREE.BoxGeometry(3, 1.5, L - 30), new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.5 })); pipe.position.set(0, 8.3, 10); sh.add(pipe); }
      const ml = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.6, 1.2) })); ml.position.set(0, 25, -L / 2 + 8); sh.add(ml);
      sh.position.set(x, -1.2, z); sh.rotation.y = ry; group.add(sh);
    }
    // kuzeyde Aydos ormanı tepeleri ve doğuda Tuzla sırtları (pus)
    const hillMat = new THREE.MeshBasicMaterial({ color: 0x05060a, fog: false }); hazeMats.push([hillMat, 0x05060a, 0x76887a]);
    for (let k = 0; k < 9; k++) { const hm2 = new THREE.Mesh(hill, hillMat), hs = 260 + r() * 240; hm2.scale.set(hs * 1.4, hs * (0.3 + r() * 0.25), hs * 0.6); hm2.position.set(-1500 + k * 380 + (r() - 0.5) * 120, -10, -1700 - r() * 250); group.add(hm2); }
    for (let k = 0; k < 4; k++) { const hm2 = new THREE.Mesh(hill, hillMat), hs = 220 + r() * 160; hm2.scale.set(hs * 0.6, hs * (0.22 + r() * 0.15), hs * 1.4); hm2.position.set(1550 + r() * 200, -10, -900 + k * 380); group.add(hm2); }
  }

  // ---------------- Türk bayrakları (dalgalanan) ----------------
  {
    const G0 = 200;   // bayrak yüksekliği (piksel); oranlar TS bayrak ölçülerine yakın
    const ftex = canvasTex(300, 200, (g) => {
      g.fillStyle = '#e30a17'; g.fillRect(0, 0, 300, 200);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(0.5 * G0, 100, 0.25 * G0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e30a17'; g.beginPath(); g.arc(0.5625 * G0, 100, 0.2 * G0, 0, Math.PI * 2); g.fill();
      const sx = 1.02 * G0, R = 0.125 * G0, ri = R * 0.382; g.fillStyle = '#fff'; g.beginPath();
      for (let k = 0; k < 10; k++) { const a = Math.PI + k * Math.PI / 5, rr = k % 2 ? ri : R; g.lineTo(sx + Math.cos(a) * rr, 100 + Math.sin(a) * rr); }
      g.closePath(); g.fill();
    });
    const fmat = new THREE.MeshStandardMaterial({ map: ftex, side: THREE.DoubleSide, roughness: 0.85 });
    fmat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = { value: 0 }; fmat.userData.shader = sh;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fk = position.x / 3.0; transformed.z += (sin(position.x * 2.1 - uTime * 5.5) * 0.22 + sin(position.x * 4.3 - uTime * 8.0 + position.y) * 0.06) * fk; transformed.y -= fk * fk * 0.12;');
    };
    const fgeo = new THREE.PlaneGeometry(3, 2, 18, 6).translate(1.5, -1, 0);
    const pole = (x, y, z, ph, ry = 0, sc = 1) => {
      kit.add('flagpole', place(x, y, z, 0, 1, ph, 1));
      if (y < 0.5) addBox(x - 0.15, x + 0.15, z - 0.15, z + 0.15, ph, 0);
      const f = new THREE.Mesh(fgeo, fmat); f.position.set(x, y + ph - 0.15, z); f.rotation.y = ry; f.scale.setScalar(sc); group.add(f); flags.push(f);
    };
    pole(56, 36, -88, 6, 0.4, 1.3);                               // hastane kulesinin çatısı
    for (const x of [-48, -44, -40]) pole(x, 0, -20, 11, 0.3);    // ana giriş önü
    pole(-60, 9, SEA + 95, 5, -0.6, 1.1);                         // iskele binası
    for (const x of [-300, -180, 180, 300]) pole(x, 0, SEA - 4, 10, -0.2, 1.2);   // sahil yürüyüş yolu
  }

  // ---------------- sokak lambaları + ışık havuzları ----------------
  const lampCols = [new THREE.Color(1.0, 0.66, 0.32), new THREE.Color(1.0, 0.86, 0.66), new THREE.Color(1.0, 0.7, 0.38)];
  for (const e of edges) {
    const A = nodes[e.a], B = nodes[e.b];
    const _ll = Math.hypot(B.x - A.x, B.z - A.z) || 1, dx = (B.x - A.x) / _ll, dz = (B.z - A.z) / _ll, px = -dz, pz = dx, len = e.len;
    for (let s = 18; s < len - 12; s += 30) for (const sd of [-1, 1]) {
      if ((s / 30 + (sd > 0 ? 0.5 : 0)) % 1 > 0.6) continue;
      const o = sd * (e.w / 2 + 1.2), x = A.x + dx * s + px * o, z = A.z + dz * s + pz * o;
      if (z > SEA - 2 || inOther(x, z, e)) continue;
      const ang = Math.atan2(-px * sd, -pz * sd);
      const lc = lampCols[(Math.abs(Math.round(x + z)) >> 3) % 3];
      kit.add('pole', place(x, 0, z)); kit.add('arm', place(x, 7.9, z, ang));
      const hx = x - px * sd * 2.1, hz = z - pz * sd * 2.1;
      kit.add('lamp', place(hx, 7.85, hz, ang), lc.clone().multiplyScalar(1.6));
      kit.add('pool', place(hx, 0.05, hz, 0, 15, 1, 15), lc.clone().multiplyScalar(0.42));
      addBox(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 8, 0, 'pole');
    }
  }

  // ---------------- birleştir ----------------
  const bMat = windowMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.15 }), 0);
  const bMesh = new THREE.Mesh(mergeGeometries(bGeos), bMat); bMesh.castShadow = true; bMesh.receiveShadow = true; group.add(bMesh);
  const hMat = windowMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.25 }), 1);
  const hMesh = new THREE.Mesh(mergeGeometries(hospGeos), hMat); hMesh.castShadow = true; hMesh.receiveShadow = true; group.add(hMesh);

  const signGeos = [];
  const addSign = (s, flicker) => {
    const g = new THREE.PlaneGeometry(s.w, s.h);
    const [u0, v0, du, dv] = atlas.uv[s.idx];
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * du, v0 + uv.getY(k) * dv);
    if (s.vertical) g.rotateZ(Math.PI / 2);
    g.rotateY(s.ang); g.translate(s.x, s.y, s.z); signGeos.push(g);
    if (s.both) { const g2 = g.clone(); g2.translate(-s.x, -s.y, -s.z); g2.rotateY(Math.PI); g2.translate(s.x, s.y, s.z); signGeos.push(g2); }
  };
  signs.forEach((s) => addSign(s));
  for (const a of ads) {
    for (const k of [0, 1]) addSign({ ...a, ang: a.ang + k * Math.PI, z: a.z, x: a.x });
    kit.add('pole', place(a.x - 5, a.y - 7, a.z, 0, 1.4, 0.5, 1.4)); kit.add('pole', place(a.x + 5, a.y - 7, a.z, 0, 1.4, 0.5, 1.4));
  }
  const signMat = litSign(atlas.tex, 0.5, { side: THREE.FrontSide, roughness: 0.45 });
  signMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSP = (modelMatrix*vec4(position,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vSP;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float fk = fract(sin(dot(floor(vSP.xz*0.3), vec2(12.9,78.2)))*43758.5);
        float fl = fk > 0.97 ? step(0.35, fract(sin(floor(uTime*9.0+fk*50.0))*99.1)) : 1.0;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance *= 0.15 + 0.85*fl;`);
  };
  const signMesh = new THREE.Mesh(mergeGeometries(signGeos), signMat); group.add(signMesh);
  kit.build(group);

  // ---------------- yağmur ----------------
  const rain = makeRain(); group.add(rain);

  scene.add(group);
  scene.environment = trEnv();

  // ---------------- sorgular ----------------
  const near = (x, z) => grid.get(Math.floor((x - gx0) / GRID) * GN + Math.floor((z - gz0) / GRID)) || [];
  let stamp = 0;
  // veh=true: araçlar için çağrı ('vehblock' kutuları sadece araçları durdurur: hastane kapıları)
  function collideCircle(p, rad, y = 0, height = 1.8, veh = false) {
    let hit = null; stamp++;
    for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) for (const b of near(p.x + ox * GRID * 0.5, p.z + oz * GRID * 0.5)) {
      if (b._s === stamp) continue; b._s = stamp;
      if ((b.tag === 'vehblock' && !veh) || b.broken) continue;
      if (y >= b.y1 - 0.05 || y + height <= b.y0) continue;
      const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1));
      let dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= rad * rad) continue;
      let nx, nz, depth;
      if (d2 < 1e-8) {
        const l = p.x - b.x0, rr = b.x1 - p.x, t = p.z - b.z0, bo = b.z1 - p.z, m = Math.min(l, rr, t, bo);
        if (m === l) { nx = -1; nz = 0; } else if (m === rr) { nx = 1; nz = 0; } else if (m === t) { nx = 0; nz = -1; } else { nx = 0; nz = 1; }
        depth = m + rad;
      } else { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; depth = rad - d; }
      p.x += nx * depth; p.z += nz * depth;
      hit = { nx, nz, depth, box: b };
    }
    return hit;
  }
  function slab(o, d, mn, mx, s) {      // s = [t0, t1]
    if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) { s[0] = 1; s[1] = 0; } return; }
    let a = (mn - o) / d, c = (mx - o) / d; if (a > c) { const t = a; a = c; c = t; }
    if (a > s[0]) s[0] = a; if (c < s[1]) s[1] = c;
  }
  const _s = [0, 0];
  let lastBox = null;
  function raycast(o, d, maxD) {
    let best = maxD; lastBox = null;
    for (const b of colliders) {
      if (b.tag === 'vehblock' || b.tag === 'bound' || b.broken) continue;
      // ışın kutunun içinden başlıyorsa (kamera ağaca/direğe girmiş) o kutuyu yok say
      if (o.x > b.x0 && o.x < b.x1 && o.z > b.z0 && o.z < b.z1 && o.y > b.y0 && o.y < b.y1) continue;
      _s[0] = 0; _s[1] = best;
      slab(o.x, d.x, b.x0, b.x1, _s); if (_s[0] > _s[1]) continue;
      slab(o.y, d.y, b.y0, b.y1, _s); if (_s[0] > _s[1]) continue;
      slab(o.z, d.z, b.z0, b.z1, _s);
      if (_s[0] <= _s[1] && _s[0] < best) { best = _s[0]; lastBox = b; }
    }
    return best;
  }
  // semtler, OpenStreetMap'teki gerçek yerleşime göre (Marvard Acil = başlangıç hastanesi, merkez; kuzey -z; ~1:4 ölçek)
  function zoneName(x, z) {
    if (z > SEA - 6) return 'PENDİK İSKELE';
    if (z > 240) return x > 0 ? 'PENDİK ÇARŞI' : 'BATI MAH. · SAHİL';
    if (z > E5 - 18 && z < E5 + 18) return x < -240 ? 'D-100 · TAVŞANTEPE' : 'D-100 KARAYOLU';
    if (z > E5) return x < 0 ? 'KAYNARCA' : 'PENDİK MERKEZ';
    if (z > -120 && z < 0 && x > -120 && x < 120) return 'MARVARD ACİL KAMPÜSÜ';
    if (z > 0) return x < -120 ? 'KAYNARCA' : x > 120 ? 'ESENLER' : 'FEVZİ ÇAKMAK';
    if (z > -120) return x > 120 ? 'ESENLER' : 'FEVZİ ÇAKMAK';
    if (z > -240) return x < -120 ? 'GÜZELYALI · GÖZDAĞI' : 'FEVZİ ÇAKMAK';
    return x > 120 ? 'GÜLLÜ BAĞLAR' : x < -120 ? 'GÖZDAĞI' : 'ANKARA CD. ÇEVRESİ';
  }
  // gerçek cadde adları (göreli konumları OSM'deki ile aynı sırada)
  function streetName(x, z) {
    for (const e of XSEG) { const dx = e.bx - e.ax, dz = e.bz - e.az, L = dx * dx + dz * dz || 1; let t = ((x - e.ax) * dx + (z - e.az) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(e.ax + dx * t - x, e.az + dz * t - z) < e.w / 2 + 1) return e.name; }
    for (let j = 0; j < ZS.length; j++) if (Math.abs(z - ZS[j]) < hW(j) / 2 + 1) {
      const n = { '-360': 'ANKARA CD.', '-240': 'HUKUKÇULAR CD.', '-120': 'KUZEY SK.', '0': 'ZÜMRÜT CD.', '120': 'D-100 KARAYOLU', '240': 'TEVFİK İLERİ CD.', '360': 'SAHİL BULVARI' }[ZS[j]];
      if (n) return n;
    }
    for (const e of edges) { const A = nodes[e.a], B = nodes[e.b]; if (A.i !== B.i) continue; const dx = B.x - A.x, dz = B.z - A.z, L = dx * dx + dz * dz || 1;
      let t = ((x - A.x) * dx + (z - A.z) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(A.x + dx * t - x, A.z + dz * t - z) > e.w / 2 + 1) continue;
      const v = XS[A.i];
      if (v === -120) return 'MUHSİN YAZICIOĞLU CD.';
      if (v === 0) return z < -120 ? 'MİMAR SİNAN CD.' : z > E5 ? 'KANUNİ SULTAN SÜLEYMAN CD.' : 'MUHSİN YAZICIOĞLU CD.';
      return ({ '-360': 'ÇAMLIK SK.', '-240': 'GÜNEŞ SK.', '120': 'ÇINAR SK.', '240': 'LALE SK.', '360': 'SAHİL YOLU' })[v] || '';
    }
    return '';
  }
  // haritada ve sokakta gösterilen gerçek simge yerler (ölçekli)
  const LANDMARKS = [
    { x: -8, z: -131, name: 'M FEVZİ ÇAKMAK–HASTANE', kind: 'metro' },
    { x: -290, z: 104, name: 'M TAVŞANTEPE', kind: 'metro' },
    { x: 60, z: -180, name: 'PENDİK BELEDİYESİ', kind: 'gov' },
    { x: -180, z: 60, name: 'PENDİK MİLLET BAHÇESİ', kind: 'park' },
    { x: -180, z: -60, name: 'TAC MAHAL SK. PARKI', kind: 'park' },
    { x: -60, z: 60, name: 'KAYNARCA BÖLGE PARKI', kind: 'park' },
  ];
  for (const L of LANDMARKS) if (L.kind !== 'park' || L.sign) {
    const col = L.kind === 'metro' ? '#1d4f91' : '#f4f1ea';
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.2, 0.25), new THREE.MeshStandardMaterial({ color: 0x7a8086, metalness: 0.6, roughness: 0.45 }));
    pole.position.set(L.x, 2.1, L.z); group.add(pole); addBox(L.x - 0.2, L.x + 0.2, L.z - 0.2, L.z + 0.2, 4.2, 0, 'pole');
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(L.kind === 'metro' ? 6 : 7, 1.1), litSign(trSign(L.name, col, 1024, 160, 80), 0.45, { side: THREE.DoubleSide }));
    sg.position.set(L.x, 4.6, L.z); group.add(sg);
  }
  function onRoad(x, z) {
    if (gridDist(x, z) < 0) return true;
    for (const e of XSEG) { const dx = e.bx - e.ax, dz = e.bz - e.az, L = dx * dx + dz * dz || 1; let t = ((x - e.ax) * dx + (z - e.az) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(e.ax + dx * t - x, e.az + dz * t - z) < e.w / 2) return true; }
    return false;
  }
  // yol kenarına (asfalt + 1,2 m kaldırım payı dahil değil) gerçek uzaklık: negatifse asfaltın içinde
  function roadDist(x, z) {
    let md = 1e9;
    for (const e of edges) { const A = nodes[e.a], B = nodes[e.b], dx = B.x - A.x, dz = B.z - A.z, L = dx * dx + dz * dz || 1;
      let t = ((x - A.x) * dx + (z - A.z) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(A.x + dx * t - x, A.z + dz * t - z) - e.w / 2; if (d < md) md = d; }
    for (const e of XSEG) { const dx = e.bx - e.ax, dz = e.bz - e.az, L = dx * dx + dz * dz || 1;
      let t = ((x - e.ax) * dx + (z - e.az) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(e.ax + dx * t - x, e.az + dz * t - z) - e.w / 2; if (d < md) md = d; }
    return md;
  }
  // ---------------- TRAFİK IŞIKLARI ----------------
  // 3+ kollu şehir kavşaklarında iki fazlı ışık: doğu-batı kolları / kuzey-güney kolları sırayla yeşil (9 sn), sarı (2 sn), tümü kırmızı (1 sn)
  const SIG_CYC = 24, sigNodes = [];
  let sigT = 0;
  const axisOf = (from, to) => { const A = nodes[from], B = nodes[to]; return Math.abs(B.x - A.x) > Math.abs(B.z - A.z) ? 0 : 1; };
  for (const n of nodes) {
    if (n.i < 0 || n.adj.length < 3) continue;
    const ax = new Set(n.adj.map((id) => axisOf(id, n.id))); if (ax.size < 2) continue;
    n.sig = { off: ((n.i * 7 + n.j * 5) % SIG_CYC) + 0.5, half: {} };
    for (const id of n.adj) {   // her koldan gelen için durma çizgisi: çapraz yolun yarı genişliği + 3 m
      let ch = 0; for (const k of n.adj) if (axisOf(k, n.id) !== axisOf(id, n.id)) { const e = edges.find((e) => (e.a === k && e.b === n.id) || (e.b === k && e.a === n.id)); if (e) ch = Math.max(ch, e.w / 2); }
      n.sig.half[id] = ch + 3;
    }
    sigNodes.push(n);
  }
  // 'g' | 'y' | 'r' : from→to kolundan to kavşağına yaklaşan için
  function signal(to, from) {
    const n = nodes[to]; if (!n || !n.sig) return 'g';
    const ph = (sigT + n.sig.off) % SIG_CYC, ax = axisOf(from, to), p = ax === 0 ? ph : (ph + SIG_CYC / 2) % SIG_CYC;
    return p < 9 ? 'g' : p < 11 ? 'y' : 'r';
  }
  const stopLine = (to, from) => (nodes[to].sig && nodes[to].sig.half[from]) || 0;
  // görseller: her kol için sağ köşede direk + kafa + tek renkli mercek (instanced)
  const heads = [];
  for (const n of sigNodes) for (const id of n.adj) {
    const A = nodes[id], L = Math.hypot(n.x - A.x, n.z - A.z), ux = (n.x - A.x) / L, uz = (n.z - A.z) / L, rx = -uz, rz = ux;
    const e = edges.find((e) => (e.a === id && e.b === n.id) || (e.b === id && e.a === n.id)), w = e ? e.w : 14, back = n.sig.half[id] - 1.5;
    const x = n.x - ux * back + rx * (w / 2 + 1.0), z = n.z - uz * back + rz * (w / 2 + 1.0);
    if (z > SEA - 4) continue;
    heads.push({ n: n.id, from: id, x, z, ry: Math.atan2(-ux, -uz), st: '' });
    addBox(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 4, 0, 'pole');
  }
  const sigPoleM = new THREE.MeshStandardMaterial({ color: 0x2a2d30, roughness: 0.6, metalness: 0.4 });
  const sigPole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.11, 4.2, 8).translate(0, 2.1, 0), sigPoleM, Math.max(1, heads.length));
  const sigBox = new THREE.InstancedMesh(new THREE.BoxGeometry(0.38, 1.0, 0.3).translate(0, 3.6, 0), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5 }), Math.max(1, heads.length));
  const sigLens = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), Math.max(1, heads.length * 3));
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    heads.forEach((h, k) => { q.setFromAxisAngle(up, h.ry); m.compose(new THREE.Vector3(h.x, 0, h.z), q, one); sigPole.setMatrixAt(k, m); sigBox.setMatrixAt(k, m);
      for (let s = 0; s < 3; s++) { const fx = Math.sin(h.ry) * 0.17, fz = Math.cos(h.ry) * 0.17; m.compose(new THREE.Vector3(h.x + fx, 3.92 - s * 0.32, h.z + fz), q, one); sigLens.setMatrixAt(k * 3 + s, m); sigLens.setColorAt(k * 3 + s, new THREE.Color(0x111111)); } });
    sigPole.count = sigBox.count = heads.length; sigLens.count = heads.length * 3;
    sigPole.name = 'sigPole'; sigBox.name = 'sigBox'; sigLens.name = 'sigLens';
    for (const o of [sigPole, sigBox, sigLens]) { o.frustumCulled = false; group.add(o); }
    sigPole.castShadow = true;
  }
  const LC = { r: [new THREE.Color(0xff2a1a), new THREE.Color(0x1a1408), new THREE.Color(0x061206)], y: [new THREE.Color(0x200806), new THREE.Color(0xffb300), new THREE.Color(0x061206)], g: [new THREE.Color(0x200806), new THREE.Color(0x1a1408), new THREE.Color(0x1aff5a)] };
  let sigAcc = 0;
  function updateSignals(dt) {
    sigT += dt; sigAcc += dt; if (sigAcc < 0.2) return; sigAcc = 0; let ch = false;
    heads.forEach((h, k) => { const st = signal(h.n, h.from); if (st === h.st) return; h.st = st; ch = true; for (let s = 0; s < 3; s++) sigLens.setColorAt(k * 3 + s, LC[st][s]); });
    if (ch) sigLens.instanceColor.needsUpdate = true;
  }
  let lastT = 0, islandLights = null, skyFixed = false; const _cDay = new THREE.Color();
  function update(t, camPos) {
    U.uTime.value = t;
    const dt = t - lastT; lastT = t;
    updateSignals(Math.min(0.5, Math.max(0, dt)));
    for (const s of spinners) s.rotation.y += s.userData.spin * dt;
    for (const b of bobbers) { b.position.y = -0.6 + Math.sin(t * 0.9 + b.position.x) * 0.15; b.rotation.z = Math.sin(t * 0.7 + b.position.z) * 0.03;
      if (b.userData.ferry) { b.position.x = -30 + Math.sin(t * 0.02) * 300; } }
    const sm = group.children.find((o) => o.material && o.material.userData && o.material.userData.tex);
    if (sm) { sm.material.userData.tex.offset.set(t * 0.004, t * 0.006); }
    const dy = U.uDay.value;
    if (seaRef) { seaRef.color.setHex(0x041420).lerp(_cDay.setHex(U.uRain.value > 0.3 ? 0x2e434c : 0x174a5e), dy); seaRef.roughness = 0.08 + dy * 0.14; seaRef.metalness = 0.3 - dy * 0.22; seaRef.envMapIntensity = 1 - dy * 0.7; seaRef.emissive.setHex(U.uRain.value > 0.3 ? 0x111c21 : 0x08283a).multiplyScalar(dy * 0.7); }
    for (const [m, n, d] of hazeMats) m.color.setHex(n).lerp(_cDay.setHex(d), dy);
    if (foamRef) foamRef.offset.x = Math.sin(t * 0.25) * 0.02 + t * 0.003;
    if (!islandLights) islandLights = group.getObjectByName('islandlight') || false;
    if (islandLights) islandLights.visible = U.uNight.value > 0.45;
    const nl = Math.max(0, (U.uNight.value - 0.08) / 0.92);
    for (const m of litSigns) m.emissiveIntensity = m.userData.litBase * (0.08 + 0.92 * nl);
    if (!skyFixed && group.parent) skyFixed = fixSky(group.parent);
    for (const f of flags) f.material.userData.shader && (f.material.userData.shader.uniforms.uTime.value = t);
    rain.position.set(camPos.x, 0, camPos.z);
  }
  return { group, colliders, addBox, shops, collideCircle, raycast, rayBox: () => lastBox, nodes, edges, XROADS, XSEG, BRIDGE, blocks, parkSpots, H, zoneName, streetName, LANDMARKS, onRoad, roadDist, signal, stopLine, update, roadMat, setRain: (v) => (rain.visible = v) };
}

// pencere ve dükkan camlarını çizen bina malzemesi
function windowMaterial(m, hosp) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uNight = U.uNight;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSeed; varying vec3 vWP; varying vec3 vWN; varying float vSeed;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix*vec4(transformed,1.0)).xyz; vWN = normalize(mat3(modelMatrix)*objectNormal); vSeed = aSeed;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uTime, uNight; varying vec3 vWP; varying vec3 vWN; varying float vSeed;
      float hh(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        vec3 an = abs(vWN);
        if (an.y < 0.5) {
          float u = an.x > 0.5 ? vWP.z : vWP.x;
          float fh = ${hosp ? '3.6' : '3.3'}, fw = ${hosp ? '1.8' : '2.6'};
          float fl = floor(vWP.y / fh), cu = floor(u / fw);
          vec2 f = vec2(fract(u / fw), fract(vWP.y / fh));
          float win = step(${hosp ? '0.06' : '0.18'}, f.x) * step(f.x, ${hosp ? '0.94' : '0.82'}) * step(0.28, f.y) * step(f.y, 0.86);
          float sd = floor(vSeed + 0.5); float h = hh(vec3(cu, fl, sd));
          vec3 wc = h > 0.45 ? vec3(1.0, 0.62, 0.3) : (h > 0.2 ? vec3(1.0, 0.8, 0.55) : vec3(0.82, 0.9, 1.0));
          ${hosp ? 'wc = mix(vec3(0.75,0.95,1.0), vec3(1.0,0.95,0.85), step(0.5,h));' : ''}
          float lit = step(${hosp ? '0.25' : '0.5'}, fract(h * 7.13));
          float shop = step(vWP.y, 4.2) * ${hosp ? '0.0' : '1.0'};
          if (shop > 0.5) { float fu = fract(u / 6.0); win = step(0.06, fu) * step(fu, 0.94) * step(0.6, vWP.y) * step(vWP.y, 3.6); h = hh(vec3(floor(u/6.0), 7.0, sd)); lit = step(0.25, h);
            wc = h > 0.6 ? vec3(1.0, 0.8, 0.55) : (h > 0.4 ? vec3(0.95, 0.95, 0.9) : vec3(1.0, 0.86, 0.64)); }
          float fl2 = step(0.995, h) * step(0.5, fract(sin(floor(uTime * 6.0 + h * 90.0)) * 77.7));
          float nk = uNight * uNight;   // gündüz camlar gri-mavi yansıtır, renkli ışık yalnız gece
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.2, 0.25, 0.3), vec3(0.015, 0.02, 0.03), nk), win * 0.9);
          totalEmissiveRadiance += wc * win * lit * (1.0 - fl2) * (shop > 0.5 ? 0.38 : ${hosp ? '0.3' : '0.6'}) * nk;
          roughnessFactor = mix(roughnessFactor, 0.08, win);
          metalnessFactor = mix(metalnessFactor, 0.25, win);
        }
      }`);
  };
  return m;
}

function makeRain() {
  const N = 5000, pos = new Float32Array(N * 6), seed = new Float32Array(N * 2);
  const r = rng(5);
  for (let i = 0; i < N; i++) {
    const x = (r() - 0.5) * 90, y = r() * 40, z = (r() - 0.5) * 90, s = r();
    pos.set([x, y, z, x, y, z], i * 6); seed[i * 2] = 0; seed[i * 2 + 1] = 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aTail', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uClip: { value: new THREE.Vector4(-56, 92, -68, -32) }, uDens: { get value() { return U.uRain.value * 0.5; } } },   // yağmur çizgileri yarı yoğunlukta
    vertexShader: `attribute float aTail; uniform float uTime; uniform vec4 uClip; uniform float uDens; varying float vA;
      void main(){ vec3 p = position; float sp = 26.0 + fract(p.x*13.1)*8.0;
        p.y = mod(p.y - uTime*sp, 40.0) + aTail*0.9; p.x += aTail*0.12; vA = 1.0 - aTail*0.8;
        vec4 wp = modelMatrix*vec4(p,1.0);
        if (wp.x > uClip.x && wp.x < uClip.y && wp.z > uClip.z && wp.z < uClip.w) vA = 0.0;   // hastane içinde yağmur yok
        if (fract(position.x*7.31 + position.z*3.17) > uDens) vA = 0.0;                     // hava/kalite yoğunluğu
        vec4 mv = viewMatrix*wp; vA *= smoothstep(60.0, 5.0, -mv.z); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; void main(){ if (vA < 0.01) discard; gl_FragColor = vec4(0.7,0.85,1.0, 0.35*vA); }`,
  });
  const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 5;
  return l;
}

// gerçekçi Türk tabelası: renk tonuna göre zemin/yazı eşleşmesi (ışıklı kutu tabela, sade yazı)
export function trPalette(hex) {
  const c = new THREE.Color(hex), hsl = {}; c.getHSL(hsl);
  if (hsl.s < 0.25 || hsl.l > 0.88) return { bg: '#f4f1ea', fg: '#23262b', bd: '#9aa0a6' };
  const h = hsl.h;
  if (h < 0.035 || h > 0.94) return { bg: '#c0141f', fg: '#ffffff', bd: '#8e0f17' };
  if (h < 0.11) return { bg: '#f5efe2', fg: '#b2431b', bd: '#a39a8a' };
  if (h < 0.19) return { bg: '#f2c230', fg: '#2a2218', bd: '#a4821c' };
  if (h < 0.46) return { bg: '#1f7a40', fg: '#ffffff', bd: '#14552c' };
  if (h < 0.72) return { bg: '#1d4f91', fg: '#ffffff', bd: '#123766' };
  return { bg: '#f6f3ec', fg: '#7a1b2c', bd: '#a09a90' };
}
function trDraw(g, w, h, text, pal, font, sub) {
  g.fillStyle = pal.bd; g.fillRect(0, 0, w, h);
  const b = Math.max(4, Math.round(h * 0.06));
  g.fillStyle = pal.bg; g.fillRect(b, b, w - b * 2, h - b * 2);
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(255,255,255,0.10)'); grd.addColorStop(1, 'rgba(0,0,0,0.10)');
  g.fillStyle = grd; g.fillRect(b, b, w - b * 2, h - b * 2);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = pal.fg;
  let fs = font; g.font = `700 ${fs}px Arial, Helvetica, sans-serif`;
  while (g.measureText(text).width > w - b * 2 - 30 && fs > 16) { fs -= 4; g.font = `700 ${fs}px Arial, Helvetica, sans-serif`; }
  g.fillText(text, w / 2, sub ? h * 0.4 : h / 2 + 2);
  if (sub) { g.font = `600 ${Math.round(fs * 0.4)}px Arial, Helvetica, sans-serif`; g.globalAlpha = 0.85; g.fillText(sub, w / 2, h * 0.78); g.globalAlpha = 1; }
}
export function trSign(text, color, w = 2048, h = 160, font = 92, sub = null, pal = null) {
  return canvasTex(w, h, (g) => trDraw(g, w, h, text, pal || trPalette(color), font, sub), { aniso: 8 });
}
export const TR_HOSP = { bg: '#1d4f91', fg: '#ffffff', bd: '#e8ecef' };
export const TR_ACIL = { bg: '#c0141f', fg: '#ffffff', bd: '#e8ecef' };
export const TR_EXIT = { bg: '#1f7a40', fg: '#ffffff', bd: '#e8ecef' };
function trAtlas(list) {
  const CW = 512, CH = 128, COLS = 4, ROWS = 16, uv = [];
  const tex = canvasTex(CW * COLS, CH * ROWS, (g) => {
    list.forEach((s, i) => {
      const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
      g.save(); g.translate(x, y); trDraw(g, CW, CH, s.t, trPalette(s.c), 62, null); g.restore();
      uv.push([(i % COLS) / COLS, 1 - (Math.floor(i / COLS) + 1) / ROWS, 1 / COLS, 1 / ROWS]);
    });
  }, { aniso: 4 });
  return { tex, uv };
}
const litSigns = [];
function litSign(tex, base = 0.55, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: base, roughness: 0.5, metalness: 0.0, ...extra });
  m.userData.litBase = base; litSigns.push(m); return m;
}
function trEnv() {
  const t = canvasTex(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a3340'); gr.addColorStop(0.45, '#4a4d52'); gr.addColorStop(0.5, '#6a5a48'); gr.addColorStop(0.56, '#2a2a2c'); gr.addColorStop(1, '#161718');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 120; k++) { g.fillStyle = Math.random() < 0.7 ? 'rgba(255,200,130,0.55)' : 'rgba(235,240,255,0.5)'; g.fillRect(Math.random() * w, h * (0.38 + Math.random() * 0.14), 1 + Math.random() * 2, 1); }
  }, { aniso: 1 });
  t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// gökyüzü kubbesi (main.js) gece mor-pembeydi: lacivert-gri gök + turuncu şehir ışığı ufku
function fixSky(scene) {
  const sky = scene.children.find((o) => o.isMesh && o.material && o.material.isShaderMaterial && o.material.uniforms && o.material.uniforms.uWet && o.material.side === THREE.BackSide);
  if (!sky) return false;
  const m = sky.material;
  m.fragmentShader = m.fragmentShader
    .replace('vec3 col = mix(vec3(0.16,0.06,0.22), vec3(0.015,0.01,0.04), pow(y, 0.45));', 'vec3 col = mix(vec3(0.13,0.12,0.13), vec3(0.012,0.018,0.035), pow(y, 0.45));')
    .replace('col += vec3(0.35,0.08,0.3) * pow(1.0-y, 10.0);', 'col += vec3(0.32,0.17,0.07) * pow(1.0-y, 10.0);')
    .replace('col += vec3(0.22,0.1,0.3) * smoothstep(0.45,0.8,c) * (1.0-y*0.7);', 'col += vec3(0.13,0.11,0.1) * smoothstep(0.45,0.8,c) * (1.0-y*0.7);');
  m.needsUpdate = true;
  return true;
}
