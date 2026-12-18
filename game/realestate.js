// Emlakçı, mülkler (daire / müstakil / villa), garaj ve oto galeri. Başlangıç aracı: hastane girişindeki eski Polo.
// Kayıt: localStorage 'pendik2077.estate' → { owned: [id], cars: [{ id }], home: id }
import * as THREE from 'three';
import { SEA, COAST } from './world.js';
import { skinVehicle, unskinVehicle } from './assets.js';

const SAVE = 'pendik2077.estate';
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05, ...o });
function signTex(lines, bg, fg, w = 512, h = 160) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach(([t, f], i) => { x.font = f; x.fillText(t, w / 2, h * (i + 1) / (lines.length + 1)); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// araç modelleri: araba gövdesi aynı, fizik ve boya farklı (gerçekçi tork/ağırlık değerleri)
export const CARS = {
  polo:  { name: 'Polo (2009, 1.4)', price: 0, paint: 0xc9cdd2, kind: 'car', phys: { m: 1150, T: 132, rpmMax: 5600, cd: 0.7, mu: 0.98, brake: 0.92 }, desc: '85 beygir. Vadesi dolmuş.' },
  sedan: { name: 'Tufan SLX 1.6 \'96', skin: 'sedan2', price: 9000, paint: 0x8a1020, kind: 'car', phys: { m: 1100, T: 150, rpmMax: 5800, cd: 0.72, mu: 0.95 }, desc: 'Sanayinin efsanesi. Tamiri kolay.' },
  dizel: { name: 'Dizel Hatchback', skin: 'hatch', price: 24000, paint: 0x1f3f8a, kind: 'car', phys: { m: 1250, T: 300, rpmMax: 4800, cd: 0.62, mu: 1.04 }, desc: 'Yakmaz, iter. Mahallenin gözdesi.' },
  gt:    { name: 'Spor Coupe GT', skin: 'gt', price: 85000, paint: 0xd8d8dc, kind: 'car', phys: { m: 1400, T: 330, rpmMax: 7400, cd: 0.55, mu: 1.12, brake: 1.25, cgH: 0.42 }, desc: '0-100: ~5,5 sn. Sahil yolunun sahibi.' },
  r77:   { name: 'Turbo Yarış Arabası R-77', skin: 'turbo', price: 210000, paint: 0xe30a17, kind: 'car', phys: { m: 1250, T: 760, rpmMax: 8600, cd: 0.48, mu: 1.42, brake: 1.45, cgH: 0.36 }, desc: '0-100: ~4 sn (patinaj kontrolsüz!). Pist ruhsatlı canavar.' },
  wagon: { name: 'Aile Station \'88', price: 6500, paint: 0x8a6a45, kind: 'car', skin: 'wagon', phys: { m: 1180, T: 140, rpmMax: 5400, cd: 0.74, mu: 0.94 }, desc: 'Tavan bagajlı, bütün aile sığar. Yavaş ama yılmaz.' },
  pikap: { name: 'Çift Kabin Pikap', price: 38000, paint: 0xeeeeee, kind: 'car', skin: 'pikap', phys: { m: 1900, T: 400, rpmMax: 4200, cd: 0.8, mu: 1.0, brake: 0.95, cgH: 0.6 }, desc: 'Kasaya her şey sığar. Kaldırıma çıkmaz, üstünden geçer.' },
  suv:   { name: 'Arazi SUV', price: 62000, paint: 0x23402e, kind: 'car', skin: 'suv', phys: { m: 1700, T: 360, rpmMax: 5600, cd: 0.68, mu: 1.06, cgH: 0.55 }, desc: 'Yüksek sürüş, geniş kabin, bol tork.' },
  gt9:   { name: 'Pist GT-9 (çift şeritli)', price: 140000, paint: 0x1d4fb8, kind: 'car', skin: 'gt', phys: { m: 1350, T: 520, rpmMax: 8000, cd: 0.5, mu: 1.25, brake: 1.35, cgH: 0.38 }, desc: '0-100: ~4,5 sn. Hafta sonu pist, hafta içi sahil.' },
};
const PROPS = {
  daire:   { name: 'Pendik Sahil · Bahçeli Müstakil Ev', price: 18000, desc: 'Denize 5 dk. Tek katlı, bahçeli, kombili.', perk: 'Eve gir: saklan, uyu, yemek ye · 1 araçlık otopark' },
  mustakil:{ name: 'Kurtköy · İki Katlı Müstakil Ev', price: 55000, desc: 'Bahçe, kapalı garaj, mangal yeri.', perk: '2 araçlık garaj · cephanelik (+mermi)' },
  villa:   { name: 'Tuzla Yolu · Havuzlu Villa', price: 160000, desc: 'Deniz manzarası, havuz, 3 araçlık garaj.', perk: '3 araçlık garaj · zırh dolabı · itibar +' },
};

export function createRealEstate(G) {
  const W = G.world, scene = G.scene, H = W.H;
  const S = Object.assign({ owned: [], cars: [], home: null }, JSON.parse(localStorage.getItem(SAVE) || '{}'));
  const save = () => localStorage.setItem(SAVE, JSON.stringify(S));
  const probe = new THREE.Vector3();
  const free = (x, z, r) => { probe.set(x, 0, z); return W.roadDist(x, z) > r * 0.6 + 0.5 && !W.collideCircle(probe, r, 0, 2); };
  function spotNear(x, z, r = 1.5) {
    for (let k = 0; k < 1500; k++) { const a = k * 2.399, rr = Math.sqrt(k) * 2.4, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; if (free(px, pz, r) && pz < COAST - 4) return new THREE.Vector3(px, 0, pz); }
    return new THREE.Vector3(x, 0, z);
  }
  function roadNear(p) {   // yola bakan yön (yaw) ve en yakın yol üstü park noktası
    let best = null, bd = 1e9;
    for (let a = 0; a < 16; a++) for (let r = 2; r < 14; r += 1.5) { const x = p.x + Math.sin(a / 16 * 6.283) * r, z = p.z + Math.cos(a / 16 * 6.283) * r; if (W.onRoad(x, z) && r < bd) { bd = r; best = { x, z, yaw: a / 16 * 6.283 }; } }
    return best;
  }
  const markers = [];
  const marker = (pos, color, label) => { const m = { pos, color, label, mat: { uniforms: { uT: { value: 0 } } }, chev: new THREE.Object3D(), remove() {} }; G.markers.push(m); markers.push(m); return m; };

  /* -------- ofis kulübesi + tabela -------- */
  function kiosk(p, ry, title, sub, bg) {
    const g = new THREE.Group(); g.position.copy(p); g.rotation.y = ry; scene.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 2.4), M(0xe9e4da)); body.position.y = 1.4; body.castShadow = body.receiveShadow = true; g.add(body);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.3), M(0x2a3540, { roughness: 0.1, metalness: 0.4, emissive: 0xffe6b0, emissiveIntensity: 0.15 })); win.position.set(0, 1.5, 1.21); g.add(win);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshStandardMaterial({ map: signTex([[title, 'bold 62px Arial'], [sub, '28px Arial']], bg, '#ffffff'), emissive: 0xffffff, emissiveIntensity: 0.18 }));
    sign.material.emissiveMap = sign.material.map; sign.position.set(0, 3.2, 1.0); g.add(sign);
    const c = Math.cos(ry), s = Math.sin(ry), hx = Math.abs(c) * 1.6 + Math.abs(s) * 1.2, hz = Math.abs(s) * 1.6 + Math.abs(c) * 1.2;
    W.addBox(p.x - hx, p.x + hx, p.z - hz, p.z + hz, 2.8, 0, 'bld');
    return { g, door: new THREE.Vector3(p.x + s * 2.0, 0, p.z + c * 2.0) };
  }
  function faceRoad(p) { const r = roadNear(p); return r ? Math.atan2(r.x - p.x, r.z - p.z) : 0; }

  const emlakP = spotNear(H.main.x + 34, H.main.z + 30, 2.6), emlak = kiosk(emlakP, faceRoad(emlakP), 'EMLAK OFİSİ', 'Satılık · Kiralık · Pendik', '#b3121c');
  const emlak2P = spotNear(-160, 300, 2.6), emlak2 = kiosk(emlak2P, faceRoad(emlak2P), 'SAHİL EMLAK', 'Deniz manzaralı fırsatlar', '#1d3f6a');
  const galP = spotNear(120, 150, 3.2), gal = kiosk(galP, faceRoad(galP), 'PENDİK OTO GALERİ', 'Takas · Kredi · Sıfır / İkinci El', '#222428');
  marker(emlak.g.position, '#e30a17', 'Emlak'); marker(emlak2.g.position, '#e30a17', 'Emlak'); marker(gal.g.position, '#f2c200', 'Oto galeri');
  // galeri sergi alanı: vitrindeki arabalar (sürülemez, kilitli)
  const lot = roadNear(gal.door) || { x: gal.door.x, z: gal.door.z, yaw: 0 };
  const showCars = [];
  {
    const ry = gal.g.rotation.y, side = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry));
    ['r77', 'gt9', 'suv', 'sedan', 'pikap'].forEach((id, k) => {
      const p = gal.g.position.clone().addScaledVector(side, (k - 2) * 5.4 + 13);
      if (!free(p.x, p.z, 2.4)) return;
      const v = G.spawnVehicle('car', p.x, p.z, ry + Math.PI / 2, { paint: CARS[id].paint, mode: 'parked' }); v.showroom = id; v.locked = true; applyCar(v, id); showCars.push(v);
    });
  }

  /* -------- mülkler -------- */
  function findLot(x0, x1, z0, z1, r) {
    let best = null, bd = 1e9;
    for (let x = x0; x <= x1; x += 6) for (let z = z0; z <= z1; z += 6) {
      if (!free(x, z, r)) continue; let ok = true;
      for (let a = 0; a < 8 && ok; a++) if (W.roadDist(x + Math.cos(a * 0.785) * r, z + Math.sin(a * 0.785) * r) < 0.8) ok = false;
      if (!ok) continue; const d = Math.hypot(x - (x0 + x1) / 2, z - (z0 + z1) / 2); if (d < bd) { bd = d; best = new THREE.Vector3(x, 0, z); }
    }
    return best;
  }
  const props = {};
  function saleSign(p, ry) {
    const g = new THREE.Group(); g.position.copy(p); g.rotation.y = ry; scene.add(g);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 6), M(0x777777, { metalness: 0.7 })); post.position.y = 0.9; g.add(post);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.75), new THREE.MeshBasicMaterial({ map: signTex([['SATILIK', 'bold 92px Arial'], ['EMLAK OFİSİ', '30px Arial']], '#c8102e', '#ffffff', 512, 340), side: THREE.DoubleSide })); b.position.y = 1.65; g.add(b);
    return g;
  }
  // sahil evi: tek katlı bahçeli müstakil ev (beyaz badana, kiremit çatı, alçak bahçe duvarı)
  {
    const lotP = findLot(-260, 40, COAST - 70, COAST - 18, 7.5) || spotNear(-120, COAST - 30, 5);
    const g = new THREE.Group(); g.position.copy(lotP); scene.add(g);
    const wall = M(0xf2efe6, { roughness: 0.9 }), roof = M(0xb5502f, { roughness: 0.8 }), stone = M(0x9b948a, { roughness: 0.95 });
    const house = new THREE.Mesh(new THREE.BoxGeometry(8, 3.4, 6.5), wall); house.position.y = 1.7; house.castShadow = house.receiveShadow = true; g.add(house);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.0, 4), roof); rf.position.y = 4.4; rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.82); rf.castShadow = true; g.add(rf);
    const wins = [];
    for (const x of [-2.4, 2.4]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.2), M(0x34404a, { roughness: 0.1, metalness: 0.3, emissive: 0xffd9a0, emissiveIntensity: 0 })); w.position.set(x, 1.7, 3.26); g.add(w); wins.push(w); }
    g.userData.wins = wins;
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), M(0x5a3a22)); door.position.set(0, 1.1, 3.26); g.add(door);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.8), stone); step.position.set(0, 0.08, 3.65); g.add(step);
    for (const [w, x, z, ry] of [[3.2, -2.6, 6.2, 0], [3.2, 2.6, 6.2, 0], [6.6, -4.6, 2.9, Math.PI / 2], [6.6, 4.6, 2.9, Math.PI / 2]]) { const bw = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, 0.25), stone); bw.position.set(x, 0.4, z); bw.rotation.y = ry; bw.castShadow = true; g.add(bw); }
    W.addBox(lotP.x - 4, lotP.x + 4, lotP.z - 3.25, lotP.z + 3.25, 4, 0, 'bld');
    const front = lotP.clone().add(new THREE.Vector3(0, 0, 4.3));
    props.daire = { id: 'daire', ...PROPS.daire, door: front, slots: 1, g, sign: saleSign(front.clone().add(new THREE.Vector3(-2.2, 0, 1.2)), 0) };
  }
  // müstakil ev: kuzeyde (Kurtköy yönü) küçük iki katlı ev + bahçe duvarı
  {
    const lotP = findLot(-300, 300, -400, -250, 9) || spotNear(-100, -330, 6);
    const g = new THREE.Group(); g.position.copy(lotP); scene.add(g);
    const wall = M(0xe8d9b8, { roughness: 0.9 }), roof = M(0xa8452c, { roughness: 0.8 });
    const house = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 7), wall); house.position.y = 3; house.castShadow = house.receiveShadow = true; g.add(house);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(6.4, 2.4, 4), roof); rf.position.y = 7.2; rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.9); rf.castShadow = true; g.add(rf);
    for (const [x, y] of [[-2.2, 1.6], [2.2, 1.6], [-2.2, 4.4], [2.2, 4.4]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.4), M(0x34404a, { roughness: 0.1, metalness: 0.3, emissive: 0xffd9a0, emissiveIntensity: 0 })); w.position.set(x, y, 3.51); g.add(w); (g.userData.wins = g.userData.wins || []).push(w); }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), M(0x5a3a22)); door.position.set(0, 1.1, 3.51); g.add(door);
    const gar = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 6), wall); gar.position.set(6.6, 1.5, 0.5); gar.castShadow = true; g.add(gar);
    const gd = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.5), M(0xbfc4c8, { metalness: 0.5 })); gd.position.set(6.6, 1.25, 3.52); g.add(gd);
    W.addBox(lotP.x - 4, lotP.x + 4, lotP.z - 3.5, lotP.z + 3.5, 8, 0, 'bld'); W.addBox(lotP.x + 4.1, lotP.x + 9.1, lotP.z - 2.5, lotP.z + 3.5, 3, 0, 'bld');
    const front = lotP.clone().add(new THREE.Vector3(0, 0, 4.6));
    props.mustakil = { id: 'mustakil', ...PROPS.mustakil, door: front, slots: 2, g, garage: lotP.clone().add(new THREE.Vector3(6.6, 0, 6.5)), gyaw: 0, sign: saleSign(front.clone().add(new THREE.Vector3(-2.5, 0, 1)), 0) };
  }
  // villa: doğuda (Tuzla yönü) havuzlu modern villa
  {
    const lotP = findLot(200, 400, -380, 300, 13) || findLot(-400, 400, -400, 340, 12) || spotNear(320, -200, 10);
    const g = new THREE.Group(); g.position.copy(lotP); scene.add(g);
    const white = M(0xf3f1ec, { roughness: 0.6 }), stone = M(0x9c9488, { roughness: 0.9 }), glass = M(0x23313c, { roughness: 0.05, metalness: 0.5, emissive: 0xffe2b0, emissiveIntensity: 0 }), wood = M(0x7a5232, { roughness: 0.8 });
    const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    box(16, 3.6, 9, white, 0, 1.8, -1); box(11, 3.2, 8, white, -2, 5.2, -1.5); box(16.6, 0.3, 9.6, stone, 0, 3.75, -1); box(11.6, 0.3, 8.6, stone, -2, 6.95, -1.5);
    box(4, 3.6, 0.3, wood, 5.5, 1.8, 3.6);
    const gl1 = box(9, 2.6, 0.08, glass, -2, 1.7, 3.52), gl2 = box(9, 2.2, 0.08, glass, -2, 5.1, 2.52);
    g.userData.wins = [gl1, gl2];
    const pool = new THREE.Mesh(new THREE.BoxGeometry(9, 0.1, 4), new THREE.MeshStandardMaterial({ color: 0x2b9fc8, roughness: 0.05, metalness: 0.1, emissive: 0x0b4a63, emissiveIntensity: 0.4 })); pool.position.set(-2, 0.06, 7.2); g.add(pool);
    box(9.6, 0.12, 4.6, stone, -2, 0.02, 7.2).material = stone;
    for (const [x, z] of [[6, 7], [-8.5, 6]]) { const tr = box(0.35, 4.5, 0.35, M(0x6a4a2a), x, 2.25, z); const cr = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), M(0x3f6a2a, { roughness: 0.9 })); cr.position.set(x, 5, z); cr.scale.y = 0.7; cr.castShadow = true; g.add(cr); }
    const gate = box(16, 1.2, 0.25, stone, 0, 0.6, 10.5); gate.scale.x = 0.62; gate.position.x = -3;
    W.addBox(lotP.x - 8, lotP.x + 8, lotP.z - 5.5, lotP.z + 3.6, 7, 0, 'bld');
    const front = lotP.clone().add(new THREE.Vector3(5.5, 0, 4.6));
    props.villa = { id: 'villa', ...PROPS.villa, door: front, slots: 3, g, garage: lotP.clone().add(new THREE.Vector3(9.5, 0, 8)), gyaw: 0, sign: saleSign(front.clone().add(new THREE.Vector3(2, 0, 1.5)), 0) };
  }
  for (const p of Object.values(props)) {
    if (!p.garage) { const r = roadNear(p.door); p.garage = r ? new THREE.Vector3(r.x, 0, r.z) : p.door.clone().add(new THREE.Vector3(3, 0, 0)); p.gyaw = r ? r.yaw : 0; }
    p.marker = marker(p.door, '#7fd1ff', p.name);
  }
  const refreshOwned = () => {
    for (const p of Object.values(props)) {
      const own = S.owned.includes(p.id);
      if (p.sign) p.sign.visible = !own;
      p.marker.color = own ? '#3ddc84' : '#7fd1ff'; p.marker.big = own;
      if (p.g && p.g.userData.wins) for (const w of p.g.userData.wins) w.material.emissiveIntensity = own ? 0.5 : 0;
    }
  };
  refreshOwned();

  /* -------- araç uygulama + Polo -------- */
  function applyCar(v, id) {
    const C = CARS[id]; v.P = Object.assign({}, v.P, C.phys); v.model = id; v.title = C.name;
    if ((v.skinName || null) !== (C.skin || null)) { unskinVehicle(v); if (C.skin) skinVehicle(v, C.skin); }
    if (v.paintMats) v.paintMats.forEach((m) => m.color.set(C.paint));
  }
  G.applyCar = applyCar;
  const polo = G.vehicles.find((v) => v.kind === 'car' && Math.abs(v.pos.x - 47.2) < 2 && Math.abs(v.pos.z + 19) < 2);
  if (polo) { applyCar(polo, 'polo'); polo.mine = true; }
  // bir önceki oturumdan garajdaki araçlar evin önünde bekler
  const spawned = [];
  function spawnOwned() {
    for (const v of spawned) if (G.vehicles.includes(v) && G.player.vehicle !== v) G.removeVehicle(v);
    spawned.length = 0;
    const homes = S.owned.map((id) => props[id]).filter(Boolean); if (!homes.length) return;
    let slot = 0;
    for (const c of S.cars) {
      const h = homes[Math.min(homes.length - 1, Math.floor(slot / 3))], k = slot % h.slots; slot++;
      if (slot > homes.reduce((a, b) => a + b.slots, 0)) break;
      const side = new THREE.Vector3(Math.cos(h.gyaw), 0, -Math.sin(h.gyaw)).multiplyScalar((k - (h.slots - 1) / 2) * 3);
      const p = h.garage.clone().add(side);
      const v = G.spawnVehicle('car', p.x, p.z, h.gyaw, { paint: CARS[c.id].paint, mode: 'parked' }); applyCar(v, c.id); v.mine = true; v.keep = true; spawned.push(v);
    }
  }
  spawnOwned();

  /* -------- arayüz (menü) -------- */
  const ui = document.createElement('div'); ui.id = 'estateUI';
  ui.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.55);font:500 15px Rajdhani,Arial,sans-serif;color:#f2f2f2';
  document.body.appendChild(ui);
  (G.modalWho || (G.modalWho = [])).push(() => ui.style.display === 'flex');
  let onClose = null;
  function open(title, sub, items) {
    G.modal = true; document.exitPointerLock?.(); G.input.clearKeys && G.input.clearKeys();
    ui.innerHTML = `<div style="width:min(620px,92vw);max-height:84vh;overflow:auto;background:#15171b;border:1px solid #3a3d44;border-top:4px solid #e30a17;border-radius:8px;padding:18px 20px;box-shadow:0 18px 60px rgba(0,0,0,.6)">
      <div style="font:700 22px Arial;letter-spacing:.04em">${title}</div><div style="opacity:.7;margin:2px 0 12px">${sub} · Bakiye: <b>₺${(G.money || 0).toLocaleString('tr-TR')}</b></div>
      ${items.map((it, i) => `<div data-i="${i}" style="display:flex;gap:12px;align-items:center;padding:10px 12px;margin:6px 0;border-radius:6px;background:${it.disabled ? '#1d1f24' : '#22252b'};cursor:${it.disabled ? 'default' : 'pointer'};opacity:${it.disabled ? 0.55 : 1}">
        <div style="flex:1"><div style="font:700 16px Arial">${it.title}</div><div style="opacity:.75;font-size:13px">${it.desc || ''}</div></div>
        <div style="font:700 16px Arial;color:${it.tag ? '#3ddc84' : '#ffd25a'}">${it.tag || (it.price != null ? '₺' + it.price.toLocaleString('tr-TR') : '')}</div></div>`).join('')}
      <div data-x style="margin-top:10px;text-align:right;opacity:.8;cursor:pointer">Kapat (Esc)</div></div>`;
    ui.style.display = 'flex';
    ui.querySelectorAll('[data-i]').forEach((el) => el.addEventListener('click', () => { const it = items[+el.dataset.i]; if (!it.disabled) it.act(); }));
    ui.querySelector('[data-x]').addEventListener('click', close);
  }
  function close() { ui.style.display = 'none'; G.modal = false; if (onClose) { const f = onClose; onClose = null; f(); } }
  addEventListener('keydown', (e) => { if (ui.style.display === 'flex' && e.code === 'Escape') close(); });
  const pay = (price, what) => { if ((G.money || 0) < price) { G.audio.fail && G.audio.fail(); G.hud.toast('YETERSİZ BAKİYE', `${what} için ₺${(price - G.money).toLocaleString('tr-TR')} daha lazım. Nöbet tut, görev yap.`, 'bad'); return false; } G.money -= price; G.audio.money && G.audio.money(); return true; };

  function emlakMenu() {
    open('EMLAK OFİSİ', '"Hocam size özel fiyat yaparız."', Object.values(props).map((p) => ({
      title: p.name, desc: `${p.desc} — ${p.perk}`, price: p.price, tag: S.owned.includes(p.id) ? 'SİZİN' : null, disabled: S.owned.includes(p.id),
      act: () => { if (!pay(p.price, p.name)) return; S.owned.push(p.id); if (!S.home) S.home = p.id; save(); refreshOwned(); spawnOwned(); close(); G.hud.big && G.hud.big('TAPU SİZDE', p.name); G.hud.toast('HAYIRLI OLSUN', `${p.name} artık senin. Haritada yeşil işaret. Arabaların garajında bekler.`, 'good'); G.repSys && G.repSys.add && G.repSys.add('halk', 2); },
    })));
  }
  function galeriMenu() {
    const slots = S.owned.reduce((a, id) => a + (props[id] ? props[id].slots : 0), 0);
    open('PENDİK OTO GALERİ', slots ? `Garaj kapasiten: ${S.cars.length}/${slots}` : 'Garajın yok: aldığın araç galerinin önüne bırakılır, ev alırsan garajında saklanır', Object.entries(CARS).filter(([id]) => id !== 'polo').map(([id, C]) => ({
      title: C.name, desc: `${C.desc} · ${Math.round(C.phys.T)} Nm, ${C.phys.m} kg`, price: C.price,
      act: () => {
        if (slots && S.cars.length >= slots) { G.hud.toast('GARAJ DOLU', 'Daha büyük bir ev al ya da bir aracı sat (yakında).', 'bad'); return; }
        if (!pay(C.price, C.name)) return;
        if (slots) { S.cars.push({ id }); save(); }
        close();
        const p = lot; const v = G.spawnVehicle('car', p.x, p.z, p.yaw || 0, { paint: C.paint, mode: 'parked' }); applyCar(v, id); v.mine = true; v.keep = true; spawned.push(v);
        G.hud.big && G.hud.big('ANAHTAR TESLİM', C.name); G.hud.toast('GALERİCİ', `"Güle güle kullan hocam!" ${C.name} kapının önünde.`, 'good');
      },
    })));
  }
  function homeMenu(p) {
    const P = G.player;
    open(p.name.toUpperCase(), 'Evine hoş geldin', [
      ...(G.inHome ? [] : [{ title: 'Uyu (6 saat)', desc: 'Can tamamen dolar, aranma sıfırlanır, saat ilerler.', tag: 'ÜCRETSİZ', act: () => { close(); P.hp = 100; G.wanted = 0; G.clock = (G.clock || 0) + 360; G.hud.toast('GÜNAYDIN', 'Dinlendin. Nöbet seni bekliyor.', 'good'); } }]),
      ...(p.id !== 'daire' ? [{ title: 'Cephanelik', desc: '+60 mermi', tag: 'ÜCRETSİZ', act: () => { close(); P.ammo = (P.ammo || 0) + 60; G.hud.weapon && G.hud.weapon(); G.hud.toast('CEPHANELİK', '+60 mermi.', 'good'); } }] : []),
      ...(p.id === 'villa' ? [{ title: 'Zırh dolabı', desc: 'Çelik yelek', tag: 'ÜCRETSİZ', act: () => { close(); P.armor = 100; G.hud.toast('ZIRH', 'Çelik yelek giyildi.', 'good'); } }] : []),
      { title: 'Garaj', desc: S.cars.length ? S.cars.map((c) => CARS[c.id].name).join(', ') + ' — araçlar evin önüne çekilir' : 'Garaj boş. Oto galeriden araç al.', tag: 'ARAÇLAR', disabled: !S.cars.length, act: () => { close(); spawnOwned(); G.hud.toast('GARAJ', 'Araçların kapının önünde.', 'good'); } },
      { title: 'Ana ev yap', desc: 'Ağır yaralanınca hastaneden sonra buraya taburcu olursun (yakında)', tag: S.home === p.id ? 'ANA EV' : 'SEÇ', disabled: S.home === p.id, act: () => { S.home = p.id; save(); close(); } },
    ]);
  }

  /* -------- Polo hayıflanmaları -------- */
  const GRUMBLE = [
    'Bu aracın da vadesi doldu… Yeni bir araç almak lazım.',
    'Hadi be Polo, hadi! Galeriye bir uğramak şart.',
    'Yokuşta bisikletli geçti beni. Yarış arabası lazım bana.',
    'Ambulans bile benden hızlı. Maaşı alınca galeriye…',
    '85 beygir, 15 yaş, 3 sahip. Vakit geldi galiba.',
  ];
  let slowT = 0, grumbleCd = 25;

  return {
    props, CARS, S, polo, homeMenu,
    offices: [{ p: emlak.door, name: 'EMLAK OFİSİ' }, { p: emlak2.door, name: 'SAHİL EMLAK' }, { p: gal.door, name: 'OTO GALERİ' }],
    interact(pos, press) {
      if (pos.distanceTo(emlak.door) < 2.6 || pos.distanceTo(emlak2.door) < 2.6) { if (press) emlakMenu(); return '<b>E</b> Emlak ofisi · satılık evler'; }
      if (pos.distanceTo(gal.door) < 2.8) { if (press) galeriMenu(); return '<b>E</b> Oto galeri · araç al'; }
      for (const v of showCars) if (pos.distanceTo(v.pos) < 3.2) { const C = CARS[v.showroom]; if (press) galeriMenu(); return `<b>E</b> ${C.name} · ₺${C.price.toLocaleString('tr-TR')}`; }
      for (const p of Object.values(props)) if (pos.distanceTo(p.door) < 2.4) {
        if (S.owned.includes(p.id)) { if (press) { if (G.homes) G.homes.enter(p); else homeMenu(p); } return `<b>E</b> Eve gir · ${p.name} (saklan · uyu · yemek)`; }
        return `${p.name} · SATILIK ₺${p.price.toLocaleString('tr-TR')} — emlak ofisinden alabilirsin`;
      }
      return null;
    },
    update(dt) {
      grumbleCd -= dt;
      for (const v of showCars) if (G.player.vehicle === v) { G.player.exitVehicle(true); G.hud.toast('GALERİCİ', '"Abi o vitrin aracı! Almak istersen içeri buyur."', 'bad'); }
      const v = G.player.vehicle;
      if (v && v.model === 'polo') {
        const full = (v.pedal || 0) > 0.9 || (v.throttle || 0) > 0.9;
        if (full && v.speed < 28) slowT += dt; else slowT = Math.max(0, slowT - dt * 0.5);
        if (slowT > 5 && grumbleCd <= 0) { slowT = 0; grumbleCd = 70 + Math.random() * 50; G.hud.toast('POLO', GRUMBLE[Math.floor(Math.random() * GRUMBLE.length)], ''); G.audio.fail && G.audio.fail(); }
      }
    },
  };
}
