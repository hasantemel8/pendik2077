// Sokak eşyaları: Gemini görseli → TripoSR → Blender (tools/blender/props.py) ile üretilen GLB'ler.
// Her tür tek bir InstancedMesh (1 draw call); kaldırımlara, sokak lambalarının aralarına yerleşir.
import * as THREE from 'three';
import { rng } from './util.js';

// w,d: yerdeki ayak izi (m, model +z yola bakar). glow: gece vitrin/aydınlatma parlaklığı
const TYPES = {
  cop:   { w: 1.3,  d: 0.95, glow: 0.12, weight: 3 },
  saksi: { w: 1.1,  d: 1.1,  glow: 0.10, weight: 0 },   // kaldırıldı (kullanıcı isteği: yol kenarında takılıp düşürüyordu)
  pano:  { w: 1.35, d: 0.8,  glow: 0.10, weight: 2 },
  bufe:  { w: 2.9,  d: 2.5,  glow: 0.55, weight: 1, minLen: 60 },
  durak: { w: 3.8,  d: 2.0,  glow: 0.30, weight: 1, minLen: 80, back: true },
  // 2026-12 ekleri (Gemini → TripoSR): seyyar satıcılar, sokak hayatı, kent donatısı
  kestane:  { w: 1.6, d: 1.15, glow: 0.35, weight: 0.8 },
  misir:    { w: 1.6, d: 1.15, glow: 0.35, weight: 0.8 },
  dondurma: { w: 2.2, d: 1.2,  glow: 0.25, weight: 0.7 },
  narsuyu:  { w: 1.55, d: 0.95, glow: 0.25, weight: 0.7 },
  pazar:    { w: 2.4, d: 1.6,  glow: 0.25, weight: 0.9 },
  cekcek:   { w: 1.8, d: 1.2,  glow: 0.10, weight: 0.8 },
  kedievi:  { w: 0.75, d: 0.75, glow: 0.10, weight: 1.5, low: 0.8 },
  cesme:    { w: 1.6, d: 1.0,  glow: 0.15, weight: 0.6 },
  bank:     { w: 1.8, d: 0.7,  glow: 0.10, weight: 2.2, low: 0.6 },
  hidrant:  { w: 0.5, d: 0.5,  glow: 0.10, weight: 1.8, low: 0.85 },
  trafo:    { w: 1.2, d: 0.6,  glow: 0.10, weight: 1.6 },
  koni:     { w: 1.9, d: 0.9,  glow: 0.30, weight: 0.8, low: 1.1 },
  damacana: { w: 0.9, d: 0.7,  glow: 0.12, weight: 1.0 },
  tabure:   { w: 1.3, d: 1.0,  glow: 0.12, weight: 1.0, low: 0.8 },
  bisiklet: { w: 1.75, d: 0.55, glow: 0.10, weight: 1.4, low: 1.0 },
  kilim:    { w: 1.7, d: 1.0,  glow: 0.15, weight: 0.6 },
};

export function placeStreetProps(G) {
  const W = G.world, A = G.assets, scene = G.scene;
  const avail = Object.keys(TYPES).filter((k) => A['sp_' + k]);
  if (!avail.length) return null;
  const rnd = rng(2077);
  const spots = Object.fromEntries(avail.map((k) => [k, []]));
  const probe = new THREE.Vector3();

  for (const e of W.edges) {
    const a = W.nodes[e.a], b = W.nodes[e.b];
    const _ll = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / _ll, dz = (b.z - a.z) / _ll, px = -dz, pz = dx;
    // lambalar s = 18, 48, 78…; eşyalar araya (s = 33, 63…), kavşaklardan uzak
    for (let s = 33; s < e.len - 14; s += 30) for (const sd of [-1, 1]) {
      if (rnd() < 0.35) continue;
      const pool = avail.filter((k) => TYPES[k].weight > 0 && (!TYPES[k].minLen || e.len >= TYPES[k].minLen));
      let tot = 0; for (const k of pool) tot += TYPES[k].weight;
      let r = rnd() * tot, kind = pool[0];
      for (const k of pool) { r -= TYPES[k].weight; if (r <= 0) { kind = k; break; } }
      const T = TYPES[kind];
      const off = sd * (e.w / 2 + 2.6 + T.d * 0.25);
      const x = a.x + dx * s + px * off, z = a.z + dz * s + pz * off;
      if (z > 360 - 4 || W.roadDist(x, z) < Math.max(T.w, T.d) / 2 + 0.4) continue;
      if (x > -116 && x < 116 && z > -17 && z < -3) continue;   // hastane ön cephesi/acil çıkışı görüş hattı boş kalsın
      // yola dönük: +z ekseni yola (−sd·p) baksın
      const ry = Math.atan2(-px * sd, -pz * sd);
      const along = Math.abs(dx) > Math.abs(dz);            // yol x boyunca mı
      const hw = (along ? T.w : T.d) / 2, hd = (along ? T.d : T.w) / 2;
      probe.set(x, 0, z);
      if (W.collideCircle(probe, Math.max(hw, hd) + 0.4, 0, 1.8)) continue;   // bina, lamba, başka eşya
      spots[kind].push({ x, z, ry });
      if (T.back) {   // durak: yalnız arka cam + yan panolar katı, altına girilip oturulabilir
        const bx = x + px * sd * (T.d / 2 - 0.15), bz = z + pz * sd * (T.d / 2 - 0.15);
        const bw = along ? T.w / 2 : 0.15, bd = along ? 0.15 : T.w / 2;
        W.addBox(bx - bw, bx + bw, bz - bd, bz + bd, 2.6, 0, 'prop');
      } else W.addBox(x - hw, x + hw, z - hd, z + hd, kind === 'saksi' ? 0.9 : T.low || 2.0, 0, 'prop');
    }
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const meshes = [];
  for (const kind of avail) {
    const list = spots[kind]; if (!list.length) continue;
    let src = null; A['sp_' + kind].scene.traverse((o) => { if (o.isMesh && !src) src = o; });
    if (!src) continue;
    const mat = src.material.clone();
    mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(1, 0.9, 0.75); mat.emissiveIntensity = TYPES[kind].glow;
    mat.roughness = 0.7; mat.metalness = 0.1;
    // 240 m'lik parçalara böl: görüş dışı parçalar frustum culling ile hiç çizilmez
    const cells = new Map();
    for (const p of list) { const k = Math.floor(p.x / 240) + ',' + Math.floor(p.z / 240); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }
    for (const [k, cl] of cells) {
      const im = new THREE.InstancedMesh(src.geometry, mat, cl.length);
      cl.forEach((p, i) => {
        const s = 0.94 + rnd() * 0.12;
        q.setFromAxisAngle(up, p.ry + (kind === 'cop' || kind === 'saksi' ? (rnd() - 0.5) * 0.5 : 0));
        im.setMatrixAt(i, m4.compose(pos.set(p.x, 0, p.z), q, sc.set(s, s, s)));
      });
      im.castShadow = true; im.receiveShadow = true; im.name = 'streetprop_' + kind + '_' + k;
      im.computeBoundingSphere();
      scene.add(im); meshes.push(im);
    }
  }
  // uzak parçalar (sis içinde zaten görünmez) gizlenir
  let tick = 0;
  const update = (dt) => {
    if ((tick -= dt) > 0) return; tick = 0.4;
    const c = G.camera.position;
    for (const m of meshes) { const s = m.boundingSphere; m.visible = Math.hypot(s.center.x - c.x, s.center.z - c.z) - s.radius < 150; }
  };
  return { meshes, update, counts: Object.fromEntries(Object.entries(spots).map(([k, v]) => [k, v.length])) };
}

// Hastane içi cihazlar (aynı hat): ACİL yatak yanları, bekleme alanı, lobi arka duvarı.
// [tür, x, z, ry(+z ön yüzün baktığı yön), ayak izi w,d]
const HP = [
  // kırmızı alan yatak bölmeleri (yatak merkezi x = 44.5 + 6,1·i, baş ucu duvarda z ≈ −66,9): cihazlar yatağın üstüne değil
  // bölmenin içine, gerçek acildeki gibi yerleşir. Ventilatör baş ucunda serum askısı tarafında, USG monitör tarafında,
  // oksijen tüpü baş duvarında; koridor (z > −63,5) boş kalır.
  ...[0, 3, 6].map((i) => ['ventilator', 44.5 + 6.1 * i + 1.65, -66.6, -1.15, 0.7, 0.7]),
  ...[1, 5].map((i) => ['ultrason', 44.5 + 6.1 * i - 1.7, -65.5, 1.2, 0.8, 0.9]),
  ['otomat', 73.6, -32.9, Math.PI, 1.1, 0.95], ['otomat', -9.6, -67.4, 0, 1.1, 0.95], ['otomat', -10.9, -67.4, 0, 1.1, 0.95],
  // tekerlekli sandalyeler (bekleme / lobi), oksijen tüpleri (yatak başları), acil müdahale arabaları
  ['sandalye', 70.8, -34.4, 2.6, 0.7, 1.0], ['sandalye', -4.8, -66.6, 0.3, 0.7, 1.0], ['sandalye', 22.0, -34.2, Math.PI, 0.7, 1.0],
  ...[2, 4, 7].map((i) => ['oksijen', 44.5 + 6.1 * i - 1.95, -67.45, 0.4, 0.5, 0.5]),
  ['ilac', 39.6, -64.8, 0.5, 0.75, 0.55], ['ilac', 44.5 + 6.1 * 4 + 2.2, -64.4, -Math.PI / 2, 0.75, 0.55],
];
const HP_GLOW = { ultrason: 0.35, ventilator: 0.35, otomat: 0.7, atik: 0.12, sandalye: 0.15, oksijen: 0.2, ilac: 0.2 };

export function placeHospitalProps(G) {
  const W = G.world, out = [];
  const mats = {};
  for (const [k, x, z, ry, w, d] of HP) {
    const a = G.assets['hp_' + k]; if (!a) continue;
    const m = a.scene.clone(true);
    m.traverse((o) => {
      if (!o.isMesh) return;
      if (!mats[k]) { const mt = o.material.clone(); mt.emissiveMap = mt.map; mt.emissive = new THREE.Color(1, 0.95, 0.9); mt.emissiveIntensity = HP_GLOW[k]; mt.roughness = 0.55; mats[k] = mt; }
      o.material = mats[k]; o.castShadow = true; o.receiveShadow = true;
    });
    m.position.set(x, 0, z); m.rotation.y = ry; G.scene.add(m); out.push(m);
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2;
    W.addBox(x - hw, x + hw, z - hd, z + hd, 1.6, 0, 'int');
  }
  return out;
}

// sahil: kıyıya çekilmiş balıkçı tekneleri (iskele ve plaj girişlerinden uzak)
export function placeCoastProps(G) {
  const A = G.assets.sp_tekne; if (!A) return [];
  const W = G.world, out = []; const rnd = rng(384);
  let src = null; A.scene.traverse((o) => { if (o.isMesh && !src) src = o; }); if (!src) return [];
  const mat = src.material.clone(); mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(1, 0.95, 0.85); mat.emissiveIntensity = 0.12;
  const pts = []; const p = new THREE.Vector3();
  for (let x = -340; x <= 340; x += 26 + rnd() * 30) {
    if (Math.abs(x + 60) < 30) continue;
    const z = 372 + rnd() * 6; p.set(x, 0, z); if (W.collideCircle(p.clone(), 1.6, 0, 1.4)) continue;
    pts.push({ x, z, ry: Math.PI / 2 + (rnd() - 0.5) * 0.7 });
  }
  const im = new THREE.InstancedMesh(src.geometry, mat, pts.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1);
  pts.forEach((t, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.ry); im.setMatrixAt(i, m4.compose(new THREE.Vector3(t.x, 0, t.z), q, sc)); W.addBox(t.x - 1.6, t.x + 1.6, t.z - 1.6, t.z + 1.6, 1.0, 0, 'prop'); });
  im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.name = 'coast_boats'; G.scene.add(im); out.push(im);
  return out;
}
