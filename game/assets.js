// GLB yükleme (Blender'da üretilen modeller) + yüklenemezse kodla kurulan yedek modeller.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { buildCar, CAR_SPECS } from './carbuild.js';

const loader = new GLTFLoader();
const A = {};
// FPS: kahraman dışındaki tüm insan modelleri (perf.js uzaktakilerin kemik güncellemesini seyreltir)
export const HUMANS = new Set();
const FILES = {
  car: 'models/gta/car.glb', car_lux: 'models/gta/car_lux.glb', car_coupe: 'models/gta/car_coupe.glb', car_panel: 'models/gta/car_panel.glb', car_klasik: 'models/gta/car_klasik.glb', car_ruzgar: 'models/gta/car_ruzgar.glb', car_bozkurt: 'models/gta/car_bozkurt.glb', car_sedan: 'models/gta/car_sedan.glb', car_sedan2: 'models/gta/car_sedan2.glb', car_hatch: 'models/gta/car_hatch.glb', car_turbo: 'models/gta/car_turbo.glb', car_gt: 'models/gta/car_gt.glb', car_pikap: 'models/gta/car_pikap.glb', car_wagon: 'models/gta/car_wagon.glb', car_suv: 'models/gta/car_suv.glb', taxi: 'models/gta/taxi.glb', police: 'models/gta/police.glb', dolmus: 'models/gta/dolmus.glb',
  ped: 'models/gta/ped.glb', ped_f: 'models/gta/ped_f.glb', doctor: 'models/gta/doctor.glb', hero: 'models/gta/hero.glb', jr_dilara: 'models/gta/jr_dilara.glb', jr_berk: 'models/gta/jr_berk.glb', simit: 'models/gta/simit_cart.glb', sp_cop: 'models/gta/sp_cop_konteyner.glb', sp_bufe: 'models/gta/sp_bufe2.glb', sp_durak: 'models/gta/sp_durak.glb', sp_saksi: 'models/gta/sp_saksi.glb', sp_pano: 'models/gta/sp_pano.glb', sp_kestane: 'models/gta/sp_kestane.glb', sp_misir: 'models/gta/sp_misir.glb', sp_dondurma: 'models/gta/sp_dondurma.glb', sp_narsuyu: 'models/gta/sp_narsuyu.glb', sp_pazar: 'models/gta/sp_pazar.glb', sp_cekcek: 'models/gta/sp_cekcek.glb', sp_kedievi: 'models/gta/sp_kedievi.glb', sp_cesme: 'models/gta/sp_cesme.glb', sp_bank: 'models/gta/sp_bank.glb', sp_hidrant: 'models/gta/sp_hidrant.glb', sp_trafo: 'models/gta/sp_trafo.glb', sp_koni: 'models/gta/sp_koni.glb', sp_damacana: 'models/gta/sp_damacana.glb', sp_tabure: 'models/gta/sp_tabure.glb', sp_bisiklet: 'models/gta/sp_bisiklet.glb', sp_kilim: 'models/gta/sp_kilim.glb', hp_sandalye: 'models/gta/sp_sandalye.glb', hp_oksijen: 'models/gta/sp_oksijen.glb', hp_ilac: 'models/gta/sp_ilac.glb', sp_tekne: 'models/gta/sp_tekne.glb', hp_ultrason: 'models/gta/sp_ultrason.glb', hp_ventilator: 'models/gta/sp_ventilator.glb', hp_otomat: 'models/gta/sp_otomat.glb', ambulance: 'models/gta/ambulance.glb', ambulance_old: 'models/ambulance.glb',
  bed: 'models/bed.glb', monitor: 'models/monitor.glb', iv: 'models/iv_stand.glb', pistol: 'models/item_tabanca.glb', w_pistol: 'models/gta/w_pistol.glb', w_rifle: 'models/gta/w_rifle.glb', w_shotgun: 'models/gta/w_shotgun.glb', w_knife: 'models/gta/w_knife.glb', defib: 'models/defib.glb',
};

export async function loadAssets(progress) {
  const keys = Object.keys(FILES).filter((k) => !CAR_SPECS[k.slice(4)] || !k.startsWith('car_')); let done = 0;   // araç gövdeleri kodla kurulur
  await Promise.all(keys.map((k) => new Promise((res) => {
    loader.load(FILES[k], (g) => { A[k] = g; prep(g.scene); res(); progress && progress(++done / keys.length); },
      undefined, () => { A[k] = null; console.warn('model yok:', FILES[k]); progress && progress(++done / keys.length); res(); });
  })));
  for (const n of Object.keys(CAR_SPECS)) A['car_' + n] = { scene: buildCar(n) };
  if (!A.ambulance) { A.ambulance = A.ambulance_old; A.ambOld = true; }
  A.hasSit = !!(A.ped && A.ped.animations.some((c) => c.name === 'CarEnter'));
  return A;
}
function prep(root) {
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) o.material.envMapIntensity = 1;
    // önlükteki 'neon' şeritler: bloom altında kocaman halka gibi parlıyordu → ince, hafif ışıltılı biye
    for (const m of [].concat(o.material)) if (m && (m.name || '').toLowerCase() === 'neon') { m.color.set(0x2a8f9c); m.emissive.set(0x0fb8c8); m.emissiveIntensity = 0.22; m.roughness = 0.5; m.toneMapped = true; } } });
}

/* ===================== ARAÇLAR ===================== */
// Gemini fotoğrafı → TripoSR → Blender (tools/blender/cars.py) gövdeleri. Oyunda car.glb iskeleti (kapı, koltuk,
// direksiyon, dönen tekerlek, POV kabini) korunur; dışarıdan bakınca yalnız bu gövde görünür.
// f/r: ön/arka aks z (m), r: lastik yarıçapı, x: dış lastik yan mesafesi; flip: modelin önü ters çıktıysa
export const SKINS = {
  sedan:  { f: 1.3, r0: -1.306, rad: 0.3, x: 0.72, flip: false },
  sedan2: { f: 1.19, r0: -1.266, rad: 0.3, x: 0.74, flip: false },
  hatch:  { f: 1.002, r0: -1.302, rad: 0.31, x: 0.79, flip: false },
  turbo:  { f: 1.196, r0: -1.567, rad: 0.33, x: 0.9, flip: false, seatDrop: 0.19, seatBack: 0.15 },
  gt:     { f: 1.1, r0: -1.661, rad: 0.33, x: 0.86, flip: false, seatDrop: 0.15, seatBack: 0.18 },
  pikap:  { f: 1.431, r0: -1.466, rad: 0.35, x: 0.8, flip: false },
  wagon:  { f: 1.284, r0: -1.326, rad: 0.3, x: 0.74, flip: false },
  suv:    { f: 1.125, r0: -1.328, rad: 0.35, x: 0.86, flip: false },
  // dışarıdan gelen hazır modeller (tools/blender/import_cars.py): kendi malzemeleri korunur, markalar uydurma
  lux:    { f: 1.503, r0: -1.347, rad: 0.336, x: 0.893, flip: false, glb: true, brand: 'NKT', model: 'Vega', badgeY: 0.64 , seatDrop: 0.04, seatFwd: 0.22 },
  coupe:  { f: 1.42, r0: -1.272, rad: 0.324, x: 0.86, flip: false, glb: true, brand: 'HT', model: 'Kartal RS', badgeY: 0.5 , seatDrop: 0.14 },
  klasik: { f: 1.281, r0: -1.13, rad: 0.297, x: 0.796, flip: false, glb: true, brand: 'HT', model: 'Şimşek 73', badgeY: 0.5 , seatDrop: 0.23 },
  ruzgar: { f: 1.163, r0: -1.547, rad: 0.36, x: 0.931, flip: false, glb: true, brand: 'HT', model: 'Rüzgar F', badgeY: 0.42, spec: { maxV: 70, acc: 27, grip: 9 }, phys: { m: 1140, T: 520, rpmMax: 7500, ratios: [3.0, 2.15, 1.6, 1.27, 1.03], final: 3.2, cd: 0.52, mu: 1.2, cgH: 0.42 }, seatDrop: 0.38 },
  bozkurt: { f: 1.906, r0: -1.595, rad: 0.415, x: 1.039, flip: false, glb: true, brand: 'NKT', model: 'Bozkurt', badgeY: 1.02, spec: { len: 5.6, wid: 2.1, hgt: 2.0, hp: 150, maxV: 50 }, seatFwd: 0.5 },
  panel:  { f: 1.727, r0: -1.598, rad: 0.366, x: 0.958, flip: false, glb: true, brand: 'NT', model: 'Kargo', badgeY: 0.96, paints: [0xf2c200, 0xeeeef0, 0x3fb0f0, 0xf2c200] },
};
// trafikte görülme olasılıkları (geri kalanı klasik car.glb)
const SKIN_ODDS = [['sedan', 0.11], ['sedan2', 0.11], ['hatch', 0.11], ['wagon', 0.07], ['suv', 0.09], ['pikap', 0.07], ['lux', 0.09], ['coupe', 0.04], ['klasik', 0.04], ['bozkurt', 0.04], ['ruzgar', 0.015], ['gt', 0.03], ['turbo', 0.02]];
let NIGHTU = null;
export function setNightUniform(u) { NIGHTU = u; }
export function randomSkin() { let r = Math.random(); for (const [k, p] of SKIN_ODDS) { if ((r -= p) < 0) return A['car_' + k] ? k : null; } return null; }
export function skinVehicle(v, name) {
  if (v.G && v.G.vehLodReset) v.G.vehLodReset(v);   // ayrıntı kademesinin gizlediklerini geri aç
  const S = SKINS[name], src = A['car_' + name]; if (!S || !src || v.skin) return false;
  const wheelSet = new Set(); for (const w of Object.values(v.wheels || {})) w.traverse((o) => wheelSet.add(o));
  const orig = [];
  v.root.traverse((o) => { if (o.isMesh && o !== v.beam && !wheelSet.has(o) && o.visible) { orig.push(o); o.visible = false; } });
  const sk = src.scene.clone(true);
  // gövde boyası araca özgü: aracın kendi (rastgele) boyasını alır; hasar/yanık rengi de buna işlesin
  const own = v.paintMats && v.paintMats[0] ? v.paintMats[0].color : null; let pm = null;
  // eski gövdenin farları/stopları gizlenir: yeni gövdenin kendi lamba malzemeleri araca özgü kopyalanıp
  // far (hasar) ve stop (fren) listelerine bağlanır; gece yanar, frende parlar
  const lampC = new Map(), HEADRX = /^(head(light(s|_\d|\.\d+)?)?|LightBulb_.*|Light_White.*|Light)$/i, TAILRX = /^(tail|brakelight(lit)?(\.\d+)?|rear_lamp|red_glass|Plastic_Red.*)$/i;
  const lamp = (m) => { if (!m || !m.name) return m; const hd = HEADRX.test(m.name), tl = !hd && TAILRX.test(m.name); if (!hd && !tl) return m;
    if (lampC.has(m)) return lampC.get(m);
    const c = m.clone(); if (c.emissive && !c.emissiveMap && c.emissive.getHex() === 0) { c.emissive.set(hd ? 0xfff3d8 : 0xc00000); c.emissiveIntensity = hd ? 0.55 : 0.6; }
    if (c.emissive && c.emissiveMap && tl) c.emissive.set(0xff2a1a);
    if (tl && c.emissive) { c.emissive.set(0xff0000); c.toneMapped = false; }   // saf kırmızı: tonlama parlak kırmızıyı turuncuya kaydırıyor
    if (tl && !c.map) { c.color.set(0x7a0806); if (c.transparent || c.opacity < 0.8) { c.opacity = Math.max(c.opacity, 0.88); } }   // saydam kırmızı cam arkasındaki krom yüzünden beyaz görünmesin
    (hd ? v.lights : v.tail).push(c); lampC.set(m, c); return c; };
  sk.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.skin = true;
    if (S.glb) {   // hazır model: kendi malzemeleri kalır; yalnız gövde boyası araca özgü renge döner
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      const out = ms.map((m) => { if (!m || !/^paint/.test(m.name || '')) return lamp(m);
        if (!pm) { pm = m.clone(); pm.name = 'paint'; pm.color.set(own || (S.paints ? S.paints[(Math.random() * S.paints.length) | 0] : 0xdddddd)); pm.metalness = 0.25; pm.roughness = 0.32; v.paintMats.push(pm); }
        return pm; });
      o.material = Array.isArray(o.material) ? out : out[0]; return; }
    if (o.userData.keep) { if (o.material && (o.material.name === 'head' || o.material.name === 'tail')) { o.material = lamp(o.material); return; }
      if (own && o.material && o.material.name === 'paint' && !S.fixed) { if (!pm) { pm = o.material.clone(); pm.color.copy(own); pm.metalness = 0.2; pm.roughness = 0.3; v.paintMats.push(pm); } o.material = pm; } return; }
    const m = o.material; o.material = new THREE.MeshPhysicalMaterial({ map: m.map, color: 0xffffff, roughness: 0.5, metalness: 0.1, clearcoat: 0.3, clearcoatRoughness: 0.32, envMapIntensity: 0.9 }); } });
  if (S.flip) sk.rotation.y = Math.PI;
  if (S.brand) {   // uydurma marka: ızgaraya amblem, araç adı
    sk.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(sk);
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.1), badgeMat(S.brand)); bd.position.set(0, S.badgeY, bb.max.z - 0.02); bd.userData.skin = true;
    // ızgaranın önünde dursun: o hizadaki en öndeki noktaya göre biraz ileri
    sk.add(bd);
    v.brand = S.brand; v.model = S.model; v.brandMark = S.brand[0]; v.brandName = S.brand + ' ' + S.model;
  }
  v.root.add(sk); v.root.updateMatrixWorld(true); if (v.bodyNode) v.bodyNode.attach(sk);
  // önden arkaya uzanan tek far mesh'i (ör. klasik): arkadaki üçgenler stop lambasıdır → ayrı kırmızı stop mesh'i
  if (S.glb) { const inv = new THREE.Matrix4().copy(v.root.matrixWorld).invert(), splits = [];
    sk.traverse((o) => { if (!o.isMesh || Array.isArray(o.material) || !v.lights.includes(o.material)) return;
      const bb = new THREE.Box3().setFromObject(o).applyMatrix4(inv); if (!(bb.min.z < -1 && bb.max.z > 1)) return; splits.push(o); });
    for (const o of splits) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), pos = g.attributes.position, M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), p = new THREE.Vector3();
      const keep = [], rear = [];
      for (let t = 0; t < pos.count; t += 3) { let z = 0; for (let k = 0; k < 3; k++) z += p.fromBufferAttribute(pos, t + k).applyMatrix4(M).z; (z / 3 < 0 ? rear : keep).push(t); }
      if (!rear.length) continue;
      const pick = (list) => { const ng = new THREE.BufferGeometry(); for (const [nm, a] of Object.entries(g.attributes)) { const arr = new a.array.constructor(list.length * 3 * a.itemSize); list.forEach((t, i) => arr.set(a.array.subarray(t * a.itemSize, (t + 3) * a.itemSize), i * 3 * a.itemSize)); ng.setAttribute(nm, new THREE.BufferAttribute(arr, a.itemSize, a.normalized)); } ng.computeBoundingSphere(); return ng; };
      o.geometry = pick(keep);
      const tm = new THREE.MeshStandardMaterial({ name: 'tail', color: 0x7a0806, roughness: 0.25, metalness: 0.1, emissive: 0xff0000, emissiveIntensity: 1.3, toneMapped: false });
      const r = new THREE.Mesh(pick(rear), tm); r.position.copy(o.position); r.quaternion.copy(o.quaternion); r.scale.copy(o.scale); r.userData.skin = true; o.parent.add(r); v.tail.push(tm);
    } }
  // tekerlekler gövdenin kesik yuvalarına
  const hubs = v.hubs || {}, f = S.flip ? -S.r0 : S.f, r = S.flip ? -S.f : S.r0;
  v.hub0 = Object.fromEntries(Object.entries(hubs).map(([k, hb]) => [k, hb.position.clone()]));
  for (const [k, hb] of Object.entries(hubs)) {
    const front = k[0] === 'F', side = Math.sign(hb.position.x) || (k[1] === 'L' ? 1 : -1);
    hb.position.set(side * (S.x - 0.11), S.rad, front ? f : r);
    hb.scale.setScalar(S.rad / (v.wheelR || 0.32));
  }
  // yeni gövdenin kendi kapıları animasyona bağlanır (eski modelin gizli kapıları değil)
  const nd = {}; sk.traverse((o) => { if (/^door_(FL|FR|RL|RR)$/.test(o.name)) { nd[o.name.slice(5)] = o; o.userData.r0 = o.rotation.y; o.rotation.order = 'YXZ'; o.userData.up = S.doorUp || false; } });
  if (nd.FL || nd.FR) { v.doors0 = v.doors; v.doors = Object.assign({}, v.doors, nd); }
  if (S.spec) { v.spec0 = v.spec; v.spec = Object.assign({}, v.spec, S.spec); if (S.spec.hp) v.hp = v.spec.hp; }   // büyük gövde: çarpışma kutusu da büyür
  if (S.phys && v.P) { v.P0 = v.P; v.P = Object.assign({}, v.P, S.phys); v.mass = v.P.m / 1300; }   // süper spor: kendi motoru, hafif gövde
  v.skinDrop = S.seatDrop || 0; v.skinZ = (S.seatFwd || 0) - (S.seatBack || 0);   // alçak tavan: NPC sürücü de bu kadar alçak oturur (oyuncuyu fitHead ölçer)
  v.skin = sk; v.skinName = name; v.skinOrig = orig; v.skinR = S.rad;
  return true;
}
const BADGE = {};
function badgeMat(txt) {
  if (BADGE[txt]) return BADGE[txt];
  const c = document.createElement('canvas'); c.width = 256; c.height = 100; const g = c.getContext('2d');
  g.fillStyle = '#1a1c20'; g.beginPath(); g.roundRect(4, 4, 248, 92, 40); g.fill();
  g.strokeStyle = '#d6dade'; g.lineWidth = 7; g.stroke();
  g.fillStyle = '#e8ebee'; g.font = 'bold 62px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (BADGE[txt] = new THREE.MeshStandardMaterial({ map: t, metalness: 0.6, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 }));
}
export function unskinVehicle(v) {
  if (v.G && v.G.vehLodReset) v.G.vehLodReset(v);   // ayrıntı kademesinin gizlediklerini geri aç
  if (!v.skin) return; v.skin.parent && v.skin.parent.remove(v.skin);
  for (const o of v.skinOrig) o.visible = true;
  for (const [k, p] of Object.entries(v.hub0 || {})) { v.hubs[k].position.copy(p); v.hubs[k].scale.setScalar(1); }
  if (v.doors0) { v.doors = v.doors0; v.doors0 = null; }
  if (v.spec0) { v.spec = v.spec0; v.spec0 = null; }
  if (v.P0) { v.P = v.P0; v.P0 = null; v.mass = v.P.m / 1300; }
  v.skinDrop = 0; v.skinZ = 0; v._roofLocal = undefined;
  v.skin = null; v.skinName = null; v.skinOrig = null;
}

export const SPECS = {
  car:       { len: 4.5, wid: 1.8, hgt: 1.45, maxV: 52, acc: 15, grip: 7, steer: 0.62, hp: 100 },
  taxi:      { len: 4.5, wid: 1.8, hgt: 1.45, maxV: 50, acc: 14, grip: 7, steer: 0.62, hp: 100 },
  police:    { len: 4.6, wid: 1.85, hgt: 1.5, maxV: 60, acc: 18, grip: 8, steer: 0.62, hp: 160 },
  dolmus:    { len: 6.0, wid: 2.0, hgt: 2.5, maxV: 38, acc: 9, grip: 6, steer: 0.5, hp: 180 },
  ambulance: { len: 6.2, wid: 2.2, hgt: 2.7, maxV: 46, acc: 12, grip: 6.5, steer: 0.52, hp: 220 },
  van:       { len: 5.4, wid: 2.0, hgt: 2.2, maxV: 46, acc: 13, grip: 6, steer: 0.55, hp: 200 },
};
// canlı ama gerçekçi fabrika renkleri (metalik/düz karışık); hepsi aynı olmasın
// canlı renkler ağırlıklı; gri/siyah/beyaz yalnız birkaç tane (sokak renksiz görünmesin)
const PAINTS = [0xc8141f, 0x1f56d6, 0xeeeef0, 0x7a22a0, 0x0f9a80, 0xf08a14, 0x2b2e34, 0xf2c200, 0x3fb0f0, 0x6fcf3a,
  0xf0541a, 0x58d8b8, 0xe9dcc0, 0x8e1028, 0x1f7a44, 0xd8325e, 0x2aa0b8, 0xb89a2a, 0x2a3f7a, 0xe23a2a, 0x2468c8, 0xff9a3c, 0x9a3a1a, 0x4ac06a];
// hayal ürünü markalar ve modeller (gerçek marka/logo yok)
const BRANDS = [
  { b: 'DORUK', m: ['Kaptan', 'Yayla', 'Rüzgar 1.6'], c: '#c9ced4' }, { b: 'ANKA', m: ['Şahin GT', 'Kuzgun', 'Atmaca'], c: '#d4b25a' },
  { b: 'KARAYEL', m: ['Poyraz', 'Lodos TDI', 'Yıldız'], c: '#c9ced4' }, { b: 'TUNA', m: ['Nehir', 'Delta', 'Akıntı'], c: '#9fc3e8' },
  { b: 'MERAL', m: ['Lale', 'Sümbül', 'Zambak'], c: '#e0b7c8' }, { b: 'BORA', m: ['Fırtına RS', 'Esinti', 'Kasırga'], c: '#c9ced4' },
  { b: 'SELVİ', m: ['Ege', 'Akdeniz', 'Marmara'], c: '#b8d8a8' }, { b: 'YILDIRIM', m: ['Şimşek', 'Volt', 'Kıvılcım'], c: '#f0d060' },
];
function badgeTex(br, model) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  // krom yazı: üstte açık, altta koyu degrade + ince gölge
  const gr = x.createLinearGradient(0, 8, 0, 56); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, br.c); gr.addColorStop(1, '#5a5f66');
  x.font = 'italic bold 30px Arial'; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,0.7)'; x.shadowBlur = 3; x.shadowOffsetY = 2;
  x.fillStyle = gr; x.fillText(model, 128, 42);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function emblemTex(br) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(24, 20, 4, 32, 32, 30); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, br.c); gr.addColorStop(1, '#4b5056');
  x.fillStyle = gr; x.beginPath(); x.ellipse(32, 32, 30, 22, 0, 0, 7); x.fill();
  x.fillStyle = '#15171a'; x.beginPath(); x.ellipse(32, 32, 24, 17, 0, 0, 7); x.fill();
  x.fillStyle = gr; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.fillText(br.b[0], 32, 42);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function vehicleModel(kind, paint) {
  const spec = SPECS[kind];
  const srcKind = kind === 'van' ? 'dolmus' : kind;
  const src = A[srcKind];
  let root, wheels = {}, paintMats = [], siren = null, lights = [], tail = [], bodyNode = null, doors = {}, steering = null, seat = null;
  if (src) {
    root = src.scene.clone(true);
    const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
    const inner = new THREE.Group(); inner.add(root);
    if (kind === 'ambulance' && A.ambOld) {
      // eski ambulans modeli: en uzun kenarı Z'ye çevir, ölçekle, yere oturt
      if (size.x > size.z) root.rotation.y = Math.PI / 2;
      root.updateMatrixWorld(true);
      const b2 = new THREE.Box3().setFromObject(root), s2 = b2.getSize(new THREE.Vector3()), c2 = b2.getCenter(new THREE.Vector3());
      const sc = spec.len / Math.max(s2.x, s2.z); root.scale.setScalar(sc);
      root.position.set(-c2.x * sc, -b2.min.y * sc, -c2.z * sc);
      if (A.ambFlip) root.rotation.y += Math.PI;
    }
    root = inner;
    root.traverse((o) => {
      if (/^wheel_(FL|FR|RL|RR)/.test(o.name) && !wheels[o.name.slice(6, 8)]) wheels[o.name.slice(6, 8)] = o;   // grubun kendisi (çocuk jant kapağı değil)
      if (o.name === 'body') bodyNode = o;
      if (/^door_(FL|FR|RL|RR)$/.test(o.name)) { doors[o.name.slice(5)] = o; o.userData.r0 = o.rotation.y; o.rotation.order = 'YXZ'; }
      if (o.name === 'steering') steering = o;
      if (o.name === 'seat_driver') seat = o;
      if (o.isMesh) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        const out = ms.map((m) => {
          if (!m) return m;
          const n = (m.name || '').toLowerCase();
          if (n === 'paint' || n === 'stripe' || n === 'stripe2' || (kind === 'ambulance' && n === 'body')) {
            // vernikli boya: alt katta metalik pul, üstte cam gibi şeffaf cila (neon yansımaları)
            const c = new THREE.MeshPhysicalMaterial({ name: m.name, color: m.color.clone(), map: m.map || null, metalness: kind === 'car' ? 0.6 : 0.35, roughness: 0.38,
              clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.25 });
            if (paint != null && n === 'paint') c.color.set(paint);
            if (kind === 'car' && n === 'paint') { const hsl = {}; c.color.getHSL(hsl); const solid = hsl.s > 0.4 || Math.random() < 0.5;   // canlı renkler çoğu zaman düz boya
              c.metalness = solid ? 0.08 : 0.25 + Math.random() * 0.12; c.roughness = solid ? 0.3 : 0.34; c.envMapIntensity = 0.9; }   // yüksek metalik boya gece griye dönüyordu
            if (n === 'paint' || (kind === 'ambulance' && n === 'body')) paintMats.push(c); return c;
          }
          if (n === 'tire') return TIRE || (TIRE = new THREE.MeshStandardMaterial({ name: 'tire', color: 0x0d0d0e, roughness: 0.93, metalness: 0, map: tireTex() }));
          if (n === 'rim') return RIM || (RIM = new THREE.MeshPhysicalMaterial({ name: 'rim', color: 0xb9bec6, metalness: 1, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.1 }));
          if (n === 'chrome') return CHROME || (CHROME = new THREE.MeshStandardMaterial({ name: 'chrome', color: 0xe8ecf0, metalness: 1, roughness: 0.06, envMapIntensity: 1.4 }));
          if (n === 'trim') return TRIM || (TRIM = new THREE.MeshPhysicalMaterial({ name: 'trim', color: 0x0c0d0f, metalness: 0.1, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.3 }));
          if (n === 'siren_red' || n === 'siren_blue') { const c = m.clone(); c.toneMapped = false; siren = siren || {}; siren[n.slice(6)] = c; return c; }
          if (n === 'light_head' || n === 'headlamp') { const c = m.clone(); if (c.emissiveIntensity > 1.6) c.emissiveIntensity = 1.6; lights.push(c); return c; }
          if (n === 'light_tail') { const c = m.clone(); tail.push(c); return c; }
          // füme cam: içi (sürücü, koltuk) hafifçe görünür, üstünde keskin yansıma
          if (n === 'glass' || n === 'window') return GLASS || (GLASS = new THREE.MeshPhysicalMaterial({ name: 'glass', color: 0x0e1418, metalness: 0.15, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.0, envMapIntensity: 1.7, transparent: true, opacity: 0.78 }));
          return m;
        });
        o.material = Array.isArray(o.material) ? out : out[0];
      }
    });
    if (kind === 'ambulance' && A.ambOld) { siren = addLightbar(root, spec, 2.75); }
    if (kind === 'van') paintMats.forEach((m) => m.color.set(0x121216));
  } else {
    ({ root, wheels, paintMats, lights, tail } = fallbackCar(spec, paint ?? 0x777777, kind));
    if (kind === 'police' || kind === 'ambulance') siren = addLightbar(root, spec, spec.hgt + 0.05);
    if (kind === 'taxi') { const s = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.25, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.7, 0.3) })); s.position.y = spec.hgt + 0.12; root.add(s); }
  }
  // farların zemine düşen ışığı (sahte) + gerçek spot sadece oyuncu aracı için açılır
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(5, 16).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.06, spec.len / 2 + 7.6),
    new THREE.MeshBasicMaterial({ map: beamTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.14, 0.14, 0.17), toneMapped: false }));
  root.add(beam);
  // gündüz far lekesi neredeyse görünmez; akşam karardıkça açılır (U.uNight: 0.08 gündüz … 1 gece)
  beam.onBeforeRender = () => { const n = NIGHTU ? NIGHTU.value : 1; beam.material.opacity = Math.min(1, Math.max(0.06, (n - 0.3) / 0.5)); };
  // plakalar, egzoz ucu, geri vites lambası (modelin gerçek yüzeyine ışınla oturtulur)
  const extra = carExtras(kind, spec, root, bodyNode);
  root.traverse((o) => { if (o.isMesh && o !== beam) o.castShadow = true; });
  // koltuk noktası: kök uzayında
  let seatV = null;
  if (seat) { root.updateMatrixWorld(true); seatV = new THREE.Vector3(); seat.getWorldPosition(seatV); root.worldToLocal(seatV); if (bodyNode) { seatV = new THREE.Vector3(); seat.getWorldPosition(seatV); bodyNode.worldToLocal(seatV); } }
  return { root, wheels, paintMats, siren, lights, tail, beam, bodyNode, doors, steering, seat: seatV, hasSit: A.hasSit && !!seat, exhaust: extra.exhaust, revMat: extra.revMat, ...(extra.brand || {}) };
}
let TIRE, RIM, CHROME, TRIM, GLASS, _tire;
function tireTex() {
  if (_tire) return _tire;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#1a1a1c'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 8) { x.fillStyle = i % 16 ? '#121214' : '#232326'; x.fillRect(i, 0, 4, 128); }   // diş izi
  for (let i = 0; i < 900; i++) { const g = 20 + Math.random() * 18; x.fillStyle = `rgb(${g},${g},${g + 2})`; x.fillRect(Math.random() * 128, Math.random() * 128, 1, 1); }
  _tire = new THREE.CanvasTexture(c); _tire.colorSpace = THREE.SRGBColorSpace; _tire.wrapS = _tire.wrapT = THREE.RepeatWrapping; return _tire;
}
const LET = 'ABCDEFGHJKLMNPRSTUVYZ';
function plateTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 56; const x = c.getContext('2d');
  x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 256, 56); x.strokeStyle = '#111'; x.lineWidth = 3; x.strokeRect(2, 2, 252, 52);
  x.fillStyle = '#1f3fae'; x.fillRect(3, 3, 30, 50); x.fillStyle = '#fff'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.fillText('TR', 18, 47);
  const r = (n) => Array.from({ length: n }, () => LET[Math.floor(Math.random() * LET.length)]).join('');
  const txt = `34 ${r(Math.random() < 0.5 ? 2 : 3)} ${100 + Math.floor(Math.random() * 899)}`;
  x.fillStyle = '#111'; x.font = 'bold 38px "Arial Narrow", Arial'; x.fillText(txt, 145, 42);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const _xcache = {};
function carExtras(kind, spec, root, bodyNode) {
  const host = bodyNode || root;
  root.updateMatrixWorld(true);
  let k = _xcache[kind];
  if (!k) {
    const meshes = []; root.traverse((o) => { if (o.isMesh && !/wheel|beam/i.test(o.name) && o.material && !o.material.transparent) meshes.push(o); });
    const rc = new THREE.Raycaster(); const hit = (y, dir, x = 0) => { rc.set(new THREE.Vector3(x, y, -dir * (spec.len + 2)), new THREE.Vector3(0, 0, dir)); rc.far = spec.len + 2; const h = rc.intersectObjects(meshes, false)[0]; return h ? h.point.clone() : null; };
    const pick = (ys, dir) => { for (const y of ys) { const p = hit(y, dir); if (p) return p; } return new THREE.Vector3(0, ys[0], dir < 0 ? spec.len / 2 : -spec.len / 2); };
    const big = spec.hgt > 2;
    const rear = pick(big ? [0.62, 0.7, 0.5] : [0.48, 0.55, 0.42], 1), front = pick(big ? [0.5, 0.58] : [0.36, 0.42, 0.3], -1);
    // h noktaları dünya→gövde yerel
    k = _xcache[kind] = { rear: host.worldToLocal(rear.clone()), front: host.worldToLocal(front.clone()), exR: new THREE.Vector3(-spec.wid * 0.3, 0.26, rear.z + 0.06), ex: host.worldToLocal(new THREE.Vector3(-spec.wid * 0.3, 0.26, rear.z + 0.06)),
      rev: [-1, 1].map((sx) => { const p = hit(rear.y + 0.02, 1, sx * 0.42); return p ? host.worldToLocal(p) : null; }) };
  }
  if (!k.badge) {   // rozet yerleri: gövde yüzeyine ışınla (bagaj eğimine gömülmesin)
    const rc = new THREE.Raycaster(), meshes = []; root.traverse((o) => { if (o.isMesh && !/wheel|beam/i.test(o.name) && o.material && !o.material.transparent) meshes.push(o); });
    const wr = host.localToWorld(k.rear.clone()), wf = host.localToWorld(k.front.clone());
    const cast = (p, dir) => { rc.set(new THREE.Vector3(p.x, p.y, p.z - dir * 1.5), new THREE.Vector3(0, 0, dir)); rc.far = 3; const h = rc.intersectObjects(meshes, false)[0]; return h ? host.worldToLocal(h.point.clone()) : null; };
    k.badge = { em: cast(wr.clone().add(new THREE.Vector3(0, 0.16, 0)), 1), bm: cast(wr.clone().add(new THREE.Vector3(-0.5, 0.07, 0)), 1), ef: cast(wf.clone().add(new THREE.Vector3(0, 0.12, 0)), -1) };
  }
  const pm = new THREE.MeshStandardMaterial({ map: plateTex(), roughness: 0.4, metalness: 0.2 });
  const pg = new THREE.PlaneGeometry(0.52, 0.114);
  const pr = new THREE.Mesh(pg, pm); pr.position.copy(k.rear); pr.position.z -= 0.012; pr.rotation.y = Math.PI; host.add(pr);
  const pf = new THREE.Mesh(pg, pm); pf.position.copy(k.front); pf.position.z += 0.012; host.add(pf);
  let brand = null;
  if (kind === 'car') {
    const br = BRANDS[Math.floor(Math.random() * BRANDS.length)], model = br.m[Math.floor(Math.random() * br.m.length)];
    brand = { brand: br.b, model, brandMark: br.b[0], brandName: `${br.b[0]}${br.b.slice(1).toLocaleLowerCase('tr-TR')} ${model}` };
    const em = new THREE.MeshStandardMaterial({ map: emblemTex(br), metalness: 0.7, roughness: 0.25, transparent: true, alphaTest: 0.3 });
    const eg = new THREE.PlaneGeometry(0.17, 0.12);
    const eR = new THREE.Mesh(eg, em); if (k.badge.em) { eR.position.copy(k.badge.em); eR.position.z -= 0.012; } else { eR.position.copy(k.rear); eR.position.y += 0.15; eR.position.z -= 0.03; } eR.rotation.y = Math.PI; host.add(eR);
    const eF = new THREE.Mesh(eg, em); if (k.badge.ef) { eF.position.copy(k.badge.ef); eF.position.z += 0.012; } else { eF.position.copy(k.front); eF.position.y += 0.12; eF.position.z += 0.03; } host.add(eF);
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.085), new THREE.MeshStandardMaterial({ map: badgeTex(br, model), metalness: 0.6, roughness: 0.3, transparent: true, alphaTest: 0.2 }));
    if (k.badge.bm) { bm.position.copy(k.badge.bm); bm.position.z -= 0.012; } else { bm.position.copy(k.rear); bm.position.x -= 0.5; bm.position.y += 0.07; bm.position.z -= 0.03; } bm.rotation.y = Math.PI; host.add(bm);
  }
  // egzoz borusu
  const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 10, 1, true).rotateX(Math.PI / 2), CHROME || (CHROME = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, metalness: 1, roughness: 0.06 })));
  ex.position.copy(k.ex); host.add(ex);
  // geri vites lambaları (plakanın iki yanında)
  const revMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.12, 0.12), toneMapped: false });
  for (const p of k.rev) if (p) { const r = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.05), revMat); r.position.copy(p); r.position.z -= 0.01; r.rotation.y = Math.PI; host.add(r); }
  // egzoz noktası: araç kök uzayında (x, y, z)
  return { exhaust: { x: k.exR.x, y: k.exR.y, z: k.exR.z - 0.1 }, revMat, brand };
}
let _beam;
function beamTex() {
  if (_beam) return _beam;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(22, 128); g.lineTo(42, 128); g.lineTo(64, 0); g.lineTo(0, 0); g.fill();
  _beam = new THREE.CanvasTexture(c); _beam.colorSpace = THREE.SRGBColorSpace; return _beam;
}
function addLightbar(root, spec, y) {
  const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.1, 0.1), toneMapped: false });
  const blue = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.3, 3), toneMapped: false });
  const a = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.25), red); a.position.set(0.3, y, spec.len * 0.12);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.25), blue); b.position.set(-0.3, y, spec.len * 0.12);
  root.add(a, b);
  return { red, blue };
}
function fallbackCar(spec, paint, kind) {
  const root = new THREE.Group();
  const pm = new THREE.MeshStandardMaterial({ color: paint, metalness: 0.6, roughness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a0f14, metalness: 0.9, roughness: 0.05 });
  const tire = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  const L = spec.len, W = spec.wid, Hh = spec.hgt;
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, Hh * 0.45, L), pm); body.position.y = Hh * 0.38; root.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, Hh * 0.42, kind === 'dolmus' || kind === 'ambulance' || kind === 'van' ? L * 0.8 : L * 0.5), glass);
  cab.position.set(0, Hh * 0.79, kind === 'dolmus' || kind === 'van' || kind === 'ambulance' ? -L * 0.05 : -L * 0.05); root.add(cab);
  const hl = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3) }), tl = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.1, 0.1) });
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.05), hl); h.position.set(s * W * 0.35, Hh * 0.45, L / 2 + 0.01); root.add(h);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.05), tl); t.position.set(s * W * 0.35, Hh * 0.45, -L / 2 - 0.01); root.add(t);
  }
  const wheels = {};
  const wg = new THREE.CylinderGeometry(0.33, 0.33, 0.25, 16).rotateZ(Math.PI / 2);
  for (const [k, x, z] of [['FL', 1, 1], ['FR', -1, 1], ['RL', 1, -1], ['RR', -1, -1]]) {
    const w = new THREE.Group(); w.position.set(x * (W / 2 - 0.1), 0.33, z * L * 0.32);
    w.add(new THREE.Mesh(wg, tire)); root.add(w); wheels[k] = w;
  }
  return { root, wheels, paintMats: [pm], lights: [hl], tail: [tl] };
}
export const randomPaint = () => PAINTS[Math.floor(Math.random() * PAINTS.length)];

/* ===================== İNSANLAR ===================== */
const SKIN = [0xf1c7a5, 0xe0ac86, 0xc58c62, 0x9c6a45, 0x6e4a32];
const SHIRT = [0x1d2b3a, 0x7a1f2b, 0x2d2d2d, 0x3a5f3a, 0xd9d9d9, 0x5a2d7a, 0xb5651d, 0x113355, 0x8a6a4a, 0x6a7a8a];
const PANTS = [0x1c2230, 0x2b2b2b, 0x3b3328, 0x4a4f5a, 0x101010];
const HAIR = [0x111111, 0x2b1a10, 0x5a3a1e, 0x8a8a8a, 0xb07b3a, 0x3b2314, 0xcfcfcf];
const P = (a) => a[Math.floor(Math.random() * a.length)];

export function humanModel(kind = 'ped', colors = null) {
  if (kind === 'ped_m') kind = 'ped';   // her zaman erkek
  else if (kind === 'ped' && A.ped_f && Math.random() < 0.45) kind = 'ped_f';
  const src = A[kind] || A.ped;
  const col = colors || { skin: P(SKIN), shirt: P(SHIRT), pants: P(PANTS), shoes: 0x151515, hair: P(HAIR) };
  if (src && src.animations && src.animations.length) {
    const root = SkeletonUtils.clone(src.scene);
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        // FPS: insanlar kamera dışındayken de çiziliyordu (her biri ~9 çizim çağrısı, hastanede 77 kişi). Bağ pozundaki sınır küresi
        // 2 kat büyütülerek kullanılır (oturan/yatan/yürüyen pozları da kapsar); kahraman hep çizilir.
        if (kind === 'hero') o.frustumCulled = false;
        else if (o.isSkinnedMesh) { const gg = o.geometry; if (!gg.boundingSphere) gg.computeBoundingSphere(); o.boundingSphere = gg.boundingSphere.clone(); o.boundingSphere.radius *= 2; }
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        const out = ms.map((m) => { const n = (m.name || '').toLowerCase(); if (col[n] != null) { const c = m.clone(); c.color.set(col[n]); return c; } return m; });
        o.material = Array.isArray(o.material) ? out : out[0];
        if (kind === 'hero' || kind.startsWith('jr_')) {   // gerçekçi kahraman / asistanlar (MPFB): birden çok malzeme (ten, ceket, kirpik/saç saydam); karanlık sahnede okunsun diye hafif öz ışık
          const fix = (m0) => { const m = m0.clone(); if (m.map && !m.transparent && m.alphaTest === 0) { m.emissiveMap = m.map; m.emissive = new THREE.Color(1, 0.95, 0.9); m.emissiveIntensity = 0.16; } if (m.transparent || m.alphaTest > 0) { m.depthWrite = m.alphaTest > 0; m.side = THREE.DoubleSide; } o.castShadow = !m.transparent; return m; };
          o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
          const mn = ((o.material && o.material.name) || '').toLowerCase();
          if (/short0|hair/.test(mn) && !o.userData.hairCore) {   // saç: saydam kartlar sırasız çizilince kafa derisi görünüyordu (açılma gibi) → katı çekirdek + yumuşak kenar
            const core = o.clone(); core.userData.hairCore = true; core.material = o.material.clone(); Object.assign(core.material, { transparent: false, alphaTest: 0.3, depthWrite: true }); core.material.needsUpdate = true; core.castShadow = true;
            o.material.depthWrite = false; o.renderOrder = 2; o.parent.add(core);
          } else if (/high-poly|eye(?!lash|brow)/.test(mn)) Object.assign(o.material, { transparent: false, alphaTest: 0.5, side: THREE.FrontSide, depthWrite: true });   // göz küresi
        }
      }
    });
    const holder = new THREE.Group(); holder.add(root);
    if (kind !== 'hero') HUMANS.add(holder);
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    for (const clip of src.animations) actions[clip.name] = mixer.clipAction(clip);
    if (actions.Punch) { actions.Punch.setLoop(THREE.LoopOnce); actions.Punch.clampWhenFinished = false; }
    for (const n of ['CarEnter', 'CarExit', 'Fall', 'Jump', 'Dead']) if (actions[n]) { actions[n].setLoop(THREE.LoopOnce); actions[n].clampWhenFinished = true; }
    let cur = null, headFix = null;
    { let hb = null; root.traverse((o) => { if (!hb && o.isBone && /^head$/i.test(o.name)) hb = o; });
      const it = actions.Idle && actions.Idle.getClip().tracks.find((t) => t.name === (hb && hb.name) + '.quaternion');
      for (const k in actions) actions[k]._head = !!(hb && actions[k].getClip().tracks.some((t) => t.name === hb.name + '.quaternion'));
      if (hb && it) headFix = { b: hb, q: new THREE.Quaternion().fromArray(it.values, 0) }; }
    const h = {
      root: holder, model: root, mixer, col, post: null, _b: {},
      bone(n) { if (n in h._b) return h._b[n]; let b = null; const n2 = n.replace(/\./g, ''); root.traverse((o) => { if (!b && o.isBone && (o.name === n || o.name === n2)) b = o; }); return (h._b[n] = b); },
      play(name, fade = 0.2, speed = 1) {
        const a = actions[name] || actions.Idle; if (!a) return;
        a.timeScale = speed;
        if (cur === a) return;
        a.reset().play(); if (cur) a.crossFadeFrom(cur, fade, false);
        cur = a; h.anim = name;
      },
      oneShot(name) { const a = actions[name]; if (!a) return; a.reset().setEffectiveWeight(1).play(); a.fadeOut(0.45); },
      // Walk/Run kliplerinde kafa izi yok: kafa son pozda (ör. panoya eğik) kalıp her karede eklenen eğilmelerle kayıyordu → dik duruşa al
      update(dt) { if (holder.userData.frz) { h._acc = (h._acc || 0) + dt; return; } if (h._acc) { dt += Math.min(h._acc, 0.5); h._acc = 0; }
        if (headFix && cur && !cur._head) headFix.b.quaternion.copy(headFix.q); mixer.update(dt); if (h.fingers) h.fingers(dt); if (h.react) h.react(dt); if (h.post) h.post(dt); },
      has(n) { return !!actions[n]; },
      duration(n) { return actions[n] ? actions[n].getClip().duration : 0; },
      force(name, fade = 0.12) { const a = actions[name]; if (!a) return; a.reset().play(); a.timeScale = 1; if (fade <= 0) { mixer.stopAllAction(); a.reset().play(); a.setEffectiveWeight(1); } else if (cur && cur !== a) a.crossFadeFrom(cur, fade, false); cur = a; h.anim = name; },
      hand() { let hb = null; root.traverse((o) => { if (o.isBone && /hand[._]?r|hand_r|handr/i.test(o.name)) hb = o; }); return hb; },
      // tek bir pozu kesin uygula (karışım yok): oturan/yatan NPC'ler için
      pose(name, t = 0) { mixer.stopAllAction(); const a = actions[name] || actions.Idle; if (!a) return; a.reset().play(); a.setEffectiveWeight(1); a.time = t; cur = a; h.anim = name; mixer.update(0); },
      // kalça kemiğinin holder uzayındaki konumu (oturtma yüksekliğini ölçmek için)
      hips() { let hb = null; root.traverse((o) => { if (o.isBone && /^(hips|pelvis)/i.test(o.name)) hb = hb || o; }); if (!hb) return null;
        holder.updateMatrixWorld(true); const v = new THREE.Vector3(); hb.getWorldPosition(v); return holder.worldToLocal(v); },
    };
    if (kind === 'hero' && h.bone('f_middle.01.R')) {
      // beş parmaklı kahraman: nişanda (Aim) parmaklar kabzayı kavrar; sağ işaret parmağı tetikte yarı açık. Kıvrım yerel Z ekseninde (sol −, sağ +).
      const Z = new THREE.Vector3(0, 0, 1), FG = [];
      for (const s of ['L', 'R']) for (const f of ['index', 'middle', 'ring', 'pinky']) for (let k = 1; k <= 3; k++) {
        const b = h.bone(`f_${f}.0${k}.${s}`); if (!b) continue;
        const amt = (s === 'R' && f === 'index' ? 0.45 : 1) * [0, 0.7, 0.85, 0.6][k];
        FG.push({ b, sg: s === 'L' ? -1 : 1, amt, base: [0, 0.7, 0.85, 0.6][k], idx: s === 'R' && f === 'index', cq: null, cl: new THREE.Quaternion() });
      }
      let grip = 0; const inv = new THREE.Quaternion();
      h.fingers = (dt) => {
        if (h.fingerLock) return;   // silah tutuşu parmakları kendisi yerleştiriyor
        grip += ((h.anim === 'Aim' ? 1 : 0) - grip) * Math.min(1, dt * 10);
        for (const g of FG) {
          const gk = g.sg < 0 ? Math.max(grip, h.gripL || 0) : grip;   // sol el: telefonu kavrar
          if (g.cq && g.b.quaternion.equals(g.cq)) g.b.quaternion.multiply(inv.copy(g.cl).invert());   // klip bu kemiği yazmadıysa önceki kıvrımı geri al (birikmesin)
          g.cl.setFromAxisAngle(Z, g.sg * (g.idx && h.idxR != null ? h.idxR * g.base : g.amt * (h.curl && (g.sg > 0 || h.curlL) ? h.curl : 1)) * gk);   // h.idxR: tetik parmağı kıvrımı (silah tutuşu ayarlar) g.b.quaternion.multiply(g.cl); g.cq = g.b.quaternion.clone();
        }
      };
    }
    h.play('Idle', 0);
    return h;
  }
  return fallbackHuman(col, kind);
}

// kodla kurulan insan: eklemli uzuvlar, prosedürel animasyon (model yüklenemezse)
function fallbackHuman(col, kind) {
  const root = new THREE.Group();
  const M = (c, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const skin = M(col.skin, 0.6), shirt = M(kind === 'doctor' ? 0xf2f4f6 : col.shirt), pants = M(kind === 'doctor' ? 0x1a8a8a : col.pants), shoes = M(0x151515, 0.5), hair = M(col.hair, 0.8);
  const cap = (r, l, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m);
  const hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips);
  const torso = cap(0.19, 0.42, shirt); torso.position.y = 0.32; torso.scale.set(1.15, 1, 0.75); hips.add(torso);
  const head = new THREE.Group(); head.position.y = 0.78; hips.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), skin); skull.scale.set(0.9, 1.08, 1); head.add(skull);
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), hair); hr.position.set(0, 0.02, -0.01); head.add(hr);
  const limb = (parent, x, y, r, l, m, m2) => {
    const up = new THREE.Group(); up.position.set(x, y, 0); parent.add(up);
    const a = cap(r, l, m); a.position.y = -l / 2 - r * 0.3; up.add(a);
    const lo = new THREE.Group(); lo.position.y = -l - r * 0.6; up.add(lo);
    const b = cap(r * 0.85, l, m2 || m); b.position.y = -l / 2 - r * 0.3; lo.add(b);
    return { up, lo };
  };
  const armL = limb(hips, 0.25, 0.55, 0.055, 0.24, shirt, skin), armR = limb(hips, -0.25, 0.55, 0.055, 0.24, shirt, skin);
  const legL = limb(hips, 0.1, -0.02, 0.075, 0.36, pants), legR = limb(hips, -0.1, -0.02, 0.075, 0.36, pants);
  for (const lg of [legL, legR]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.26), shoes); s.position.set(0, -0.42, 0.05); lg.lo.add(s); }
  if (kind === 'doctor') { const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.75, 12, 1, true), M(0xf2f4f6)); coat.position.y = 0.12; coat.scale.z = 0.75; hips.add(coat); }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  let t = 0;
  const h = {
    root, model: root, anim: 'Idle', speed: 1,
    play(name, fade, speed = 1) { h.anim = name; h.speed = speed; },
    has() { return false; }, duration() { return 0; }, force(name) { h.anim = name; },
    pose(name) { h.anim = name; }, hips() { return null; },
    oneShot(name) { h.punchT = 0.4; },
    update(dt) {
      t += dt * h.speed;
      const a = h.anim;
      let sw = 0, f = 0, bend = 0, lean = 0;
      if (a === 'Walk') { f = 7; sw = 0.55; } else if (a === 'Run') { f = 11; sw = 0.95; bend = 0.9; lean = 0.18; }
      const s = Math.sin(t * f);
      legL.up.rotation.x = s * sw; legR.up.rotation.x = -s * sw;
      legL.lo.rotation.x = Math.max(0, -Math.cos(t * f)) * sw * 1.2; legR.lo.rotation.x = Math.max(0, Math.cos(t * f)) * sw * 1.2;
      armL.up.rotation.x = -s * sw * 0.8; armR.up.rotation.x = s * sw * 0.8;
      armL.lo.rotation.x = -0.2 - bend; armR.lo.rotation.x = -0.2 - bend;
      hips.position.y = 0.95 + Math.abs(Math.cos(t * f)) * 0.04 * sw;
      hips.rotation.x = lean;
      if (a === 'Sit') { legL.up.rotation.x = legR.up.rotation.x = -1.4; legL.lo.rotation.x = legR.lo.rotation.x = 1.4; armL.up.rotation.x = armR.up.rotation.x = -1.1; hips.position.y = 0.55; }
      if (a === 'Aim') { armR.up.rotation.x = -1.5; armR.lo.rotation.x = 0; }
      if (a === 'Idle') { torso.scale.y = 1 + Math.sin(t * 2) * 0.01; }
      if (h.punchT > 0) { h.punchT -= dt; armR.up.rotation.x = -1.5; armR.lo.rotation.x = -0.1 * h.punchT; }
    },
    hand() { return armR.lo; }, bone() { return null; }, col, post: null,
  };
  return h;
}
export { A as ASSETS };
