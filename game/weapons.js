// Silahlar: kodla kurulan detaylı modeller (tabanca, şok tabancası, pompalı), iki el nişan pozu (2 kemik IK),
// geri tepme, sürgü/pompa hareketi, namlu alevi, kovan fırlatma, şok telleri, lazer noktası.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ASSETS } from './assets.js';

/* ---- kullanıcının ürettiği silah modelleri (models/gta/w_*.glb): gerçek ölçek, orijin = sağ el avuç merkezi, namlu -Z ----
   prosedürel modelin yerine geçer; soket kemikleri namlu ucu / kovan çıkışı / sol el olarak kullanılır, Ates & Sarjor_Degistir animasyonları oynar */
function glbGun(key, base) {
  const a = ASSETS[key]; if (!a || !a.scene) return base;
  const inner = SkeletonUtils.clone(a.scene); inner.rotation.y = Math.PI;   // namlu +Z (oyun kuralı)
  inner.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (/alev/i.test(o.name)) o.visible = false; } });
  const g = new THREE.Group(); g.add(inner); g.updateMatrixWorld(true);
  const loc = (n, fb) => { const o = inner.getObjectByName(n); if (!o) return fb; const v = o.getWorldPosition(new THREE.Vector3()); return g.worldToLocal(v); };
  const sock = (n, fb) => { const o = inner.getObjectByName(n); if (!o) return fb; return o; };
  const mixer = new THREE.AnimationMixer(inner), acts = {};
  for (const c of a.animations || []) { const ac = mixer.clipAction(c); ac.setLoop(THREE.LoopOnce, 1); ac.clampWhenFinished = false; acts[c.name] = ac; }
  const U = base.userData;
  g.userData = { kind: U.kind, muzzle: sock('soket_namlu_ucu', U.muzzle), eject: sock('soket_kovan_cikis', U.eject), support: U.twoHand ? loc('soket_sol_el', U.support) : U.support, twoHand: U.twoHand, travel: 0, mixer, acts, glb: true }
  const pb = inner.getObjectByName('pompa');   // pompalı: pompa + sürgü kemiği kodla sürülür
  if (pb) { const bb = inner.getObjectByName('surgu'); g.userData.pumpBones = [pb, bb].filter(Boolean).map((b) => [b, b.position.y]); g.userData.travel = 0.075; };
  return g;
}

const R = Math.random;
const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
// avuç yerel tabanı: F = bilekten orta parmak köküne, P = avuç yüzü (parmak kıvrım yönü), sign: sağ +1 / sol −1
function palmBasis(H, kn, sign) {
  if (H.userData.palm) return H.userData.palm;
  const F = kn.getWorldPosition(new THREE.Vector3()).sub(H.getWorldPosition(new THREE.Vector3())).applyQuaternion(H.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  const Z = new THREE.Vector3(0, 0, 1), P = Z.clone().cross(F).multiplyScalar(sign).normalize(), Zo = F.clone().cross(P).normalize();
  return (H.userData.palm = { ql: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, P, Zo)), len: kn.getWorldPosition(new THREE.Vector3()).distanceTo(H.getWorldPosition(new THREE.Vector3())) });
}
// istenen el dönüşünün (dünya) önkol eksenindeki burulmasının k kadarını önkola ver (swing-twist): bilek kırılmaz, deri burulmaz
function twistToForearm(fo, H, qh, k) {
  const ax = H.position.clone().normalize(), loc = fo.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qh);
  const pj = ax.multiplyScalar(new THREE.Vector3(loc.x, loc.y, loc.z).dot(ax)), tw = new THREE.Quaternion(pj.x, pj.y, pj.z, loc.w).normalize();
  fo.quaternion.multiply(new THREE.Quaternion().slerp(tw, k)); fo.updateMatrixWorld(true);
}
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();

/* ---------------- malzemeler ---------------- */
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
let MATS = null;
function mats() {
  if (MATS) return MATS;
  const stipple = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 90 + R() * 120 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(R() * w, R() * h, 2, 2); } });
  stipple.repeat.set(6, 6);
  const brushed = canvasTex(256, 32, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 110 + R() * 60 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } });
  MATS = {
    slide: new THREE.MeshStandardMaterial({ color: 0x2b2d31, metalness: 0.85, roughness: 0.38, roughnessMap: brushed }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9a9b9e, metalness: 1, roughness: 0.28 }),
    barrel: new THREE.MeshStandardMaterial({ color: 0x8f7a45, metalness: 1, roughness: 0.3 }),
    poly: new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0, roughness: 0.72, bumpMap: stipple, bumpScale: 0.6 }),
    polyS: new THREE.MeshStandardMaterial({ color: 0x1c1d20, metalness: 0.05, roughness: 0.55 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe6b81a, metalness: 0, roughness: 0.42 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0d0d0f, metalness: 0.1, roughness: 0.6 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x5b3417, metalness: 0, roughness: 0.55, map: canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#6b3d1c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(30,12,4,${0.15 + R() * 0.25})`; g.lineWidth = 1 + R() * 2; g.beginPath(); const y = R() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + R() * 8 - 4, w * 0.6, y + R() * 8 - 4, w, y + R() * 6 - 3); g.stroke(); } }) }),
    dotG: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2.6, 0.5), toneMapped: false }),
    dotR: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.3, 0.2), toneMapped: false }),
    screen: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1.4, 2.2), toneMapped: false }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc8a046, metalness: 1, roughness: 0.25 }),
    red: new THREE.MeshStandardMaterial({ color: 0x9b1414, metalness: 0.1, roughness: 0.45 }),
  };
  return MATS;
}

// yan profil (x = ileri, y = yukarı) kalınlık boyunca ekstrüde; model +z'ye bakar, x genişlik
function prof(pts, width, bevel = 0.0015, holes = []) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2);
  g.computeVertexNormals(); return g;
}
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; return o; };
const box = (w, h, d, m) => mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (r1, r2, l, m, seg = 16) => { const g = new THREE.CylinderGeometry(r1, r2, l, seg); g.rotateX(Math.PI / 2); return mesh(g, m); };

/* ---------------- modeller (orijin = kabza, el burada) ---------------- */
export function makePistol() {
  const M = mats(), g = new THREE.Group();
  // gövde (polimer çerçeve) + tetik korkuluğu
  const frame = mesh(prof([[-0.035, 0.0], [0.13, 0.0], [0.14, 0.012], [0.145, 0.02], [0.06, 0.02], [0.05, -0.006], [0.042, -0.03], [0.012, -0.032], [0.0, -0.012], [-0.03, -0.006], [-0.035, 0.0]], 0.026, 0.002,
    [[[0.012, -0.004], [0.044, -0.004], [0.036, -0.024], [0.016, -0.026]]]), M.polyS);
  g.add(frame);
  // kabza (açılı, dokulu)
  const grip = mesh(prof([[-0.038, 0.004], [0.006, 0.004], [0.0, -0.03], [-0.012, -0.1], [-0.05, -0.104], [-0.058, -0.096], [-0.044, -0.03], [-0.038, 0.004]], 0.03, 0.003), M.poly);
  g.add(grip);
  const mag = box(0.024, 0.008, 0.036, M.steel); mag.position.set(0, -0.104, -0.034); mag.rotation.x = -0.18; g.add(mag);
  // tetik
  const trig = mesh(prof([[0.022, -0.002], [0.028, -0.002], [0.026, -0.02], [0.02, -0.018]], 0.006, 0.0008), M.black); g.add(trig);
  // sürgü (ayrı grup: geri tepince kayar)
  const slide = new THREE.Group(); g.add(slide);
  const sl = mesh(prof([[-0.04, 0.02], [0.142, 0.02], [0.148, 0.026], [0.146, 0.046], [0.135, 0.05], [-0.036, 0.05], [-0.042, 0.044], [-0.04, 0.02]], 0.025, 0.002), M.slide);
  slide.add(sl);
  for (let i = 0; i < 7; i++) { const s = box(0.0262, 0.022, 0.0018, M.black); s.position.set(0, 0.035, -0.032 + i * 0.0042); slide.add(s); }   // arka tırtıklar
  const port = box(0.004, 0.012, 0.03, M.black); port.position.set(-0.0122, 0.04, 0.05); slide.add(port);
  const rs = box(0.02, 0.006, 0.006, M.black); rs.position.set(0, 0.053, -0.03); slide.add(rs);
  const fs = box(0.004, 0.006, 0.005, M.black); fs.position.set(0, 0.053, 0.135); slide.add(fs);
  for (const [x, z] of [[-0.006, -0.03], [0.006, -0.03], [0, 0.135]]) { const d = mesh(new THREE.SphereGeometry(0.0013, 6, 4), M.dotG, false); d.position.set(x, 0.0565, z - 0.0026); slide.add(d); }
  const bar = cyl(0.0058, 0.0058, 0.012, M.barrel); bar.position.set(0, 0.034, 0.145); slide.add(bar);
  const bore = cyl(0.0042, 0.0042, 0.013, M.black); bore.position.set(0, 0.034, 0.146); slide.add(bore);
  const muz = new THREE.Object3D(); muz.position.set(0, 0.034, 0.16); g.add(muz);
  const ej = new THREE.Object3D(); ej.position.set(-0.014, 0.042, 0.05); g.add(ej);
  g.userData = { kind: 'pistol', muzzle: muz, eject: ej, slide, travel: 0.03, support: new THREE.Vector3(0.012, -0.05, -0.004) };
  return g;
}

export function makeTaser() {
  const M = mats(), g = new THREE.Group();
  const body = mesh(prof([[-0.04, 0.0], [0.11, 0.0], [0.115, 0.012], [0.115, 0.058], [-0.035, 0.058], [-0.045, 0.045], [-0.04, 0.0]], 0.036, 0.004), M.yellow); g.add(body);
  const grip = mesh(prof([[-0.04, 0.006], [0.004, 0.006], [-0.004, -0.032], [-0.014, -0.096], [-0.05, -0.1], [-0.058, -0.09], [-0.046, -0.03], [-0.04, 0.006]], 0.032, 0.004), M.black); g.add(grip);
  const guard = mesh(prof([[0.004, 0.002], [0.05, 0.002], [0.044, -0.03], [0.01, -0.032]], 0.022, 0.002, [[[0.012, -0.004], [0.04, -0.004], [0.035, -0.024], [0.015, -0.026]]]), M.black); g.add(guard);
  const trig = mesh(prof([[0.02, -0.002], [0.027, -0.002], [0.025, -0.02], [0.019, -0.018]], 0.006, 0.0008), M.yellow); g.add(trig);
  // ön kartuş: siyah, iki elektrot
  const cart = mesh(prof([[0.112, 0.004], [0.16, 0.004], [0.164, 0.01], [0.164, 0.054], [0.112, 0.056]], 0.038, 0.003), M.black); g.add(cart);
  for (const y of [0.018, 0.042]) { const e = box(0.012, 0.008, 0.004, M.steel); e.position.set(0, y, 0.166); g.add(e); }
  const yb = box(0.039, 0.006, 0.03, M.yellow); yb.position.set(0, 0.03, 0.14); g.add(yb);
  // lazer + ışık modülü, arka ekran
  const las = cyl(0.005, 0.005, 0.02, M.steel, 10); las.position.set(0, -0.004, 0.1); g.add(las);
  const ld = mesh(new THREE.CircleGeometry(0.003, 8), M.dotR, false); ld.position.set(0, -0.004, 0.1105); g.add(ld);
  const scr = box(0.024, 0.014, 0.002, M.screen); scr.position.set(0, 0.04, -0.046); scr.rotation.x = 0.3; g.add(scr);
  const muz = new THREE.Object3D(); muz.position.set(0, 0.03, 0.17); g.add(muz);
  const laser = new THREE.Object3D(); laser.position.set(0, -0.004, 0.112); g.add(laser);
  g.userData = { kind: 'taser', muzzle: muz, laser, support: new THREE.Vector3(0.014, -0.05, -0.004) };
  return g;
}

export function makeShotgun() {
  const M = mats(), g = new THREE.Group();
  const recv = mesh(prof([[-0.08, 0.0], [0.12, 0.0], [0.12, 0.06], [-0.07, 0.062], [-0.085, 0.045]], 0.04, 0.003), M.slide); g.add(recv);
  const barrel = cyl(0.011, 0.011, 0.5, M.slide, 18); barrel.position.set(0, 0.046, 0.37); g.add(barrel);
  const bore = cyl(0.008, 0.008, 0.01, M.black); bore.position.set(0, 0.046, 0.621); g.add(bore);
  const tube = cyl(0.0105, 0.0105, 0.42, M.slide, 16); tube.position.set(0, 0.018, 0.33); g.add(tube);
  const cap = cyl(0.012, 0.012, 0.02, M.steel); cap.position.set(0, 0.018, 0.55); g.add(cap);
  const bead = mesh(new THREE.SphereGeometry(0.003, 8, 6), M.steel); bead.position.set(0, 0.06, 0.61); g.add(bead);
  const trig = mesh(prof([[0.02, -0.002], [0.028, -0.002], [0.025, -0.024], [0.018, -0.022]], 0.006, 0.0008), M.black); g.add(trig);
  const guard = mesh(prof([[0.0, 0.002], [0.06, 0.002], [0.05, -0.032], [0.01, -0.034]], 0.02, 0.002, [[[0.012, -0.004], [0.048, -0.004], [0.042, -0.026], [0.016, -0.028]]]), M.steel); g.add(guard);
  // dipçik + tabanca kabza (ahşap)
  const stock = mesh(prof([[-0.075, 0.05], [-0.02, 0.0], [-0.03, -0.07], [-0.07, -0.075], [-0.12, -0.03], [-0.36, -0.07], [-0.37, 0.05], [-0.33, 0.06]], 0.038, 0.005), M.wood); g.add(stock);
  const pad = box(0.04, 0.125, 0.014, M.black); pad.position.set(0, -0.01, -0.372); pad.rotation.x = 0.05; g.add(pad);
  // pompa
  const pump = new THREE.Group(); g.add(pump);
  const pm = cyl(0.02, 0.02, 0.16, M.wood, 18); pm.scale.y = 1.15; pm.position.set(0, 0.022, 0.3); pump.add(pm);
  for (let i = 0; i < 9; i++) { const r = cyl(0.0205, 0.0205, 0.004, M.black, 18); r.scale.y = 1.15; r.position.set(0, 0.022, 0.25 + i * 0.012); pump.add(r); }
  const muz = new THREE.Object3D(); muz.position.set(0, 0.046, 0.63); g.add(muz);
  const ej = new THREE.Object3D(); ej.position.set(-0.022, 0.04, 0.06); g.add(ej);
  g.userData = { kind: 'shotgun', muzzle: muz, eject: ej, pump, travel: 0.07, support: new THREE.Vector3(0, -0.01, 0.3), twoHand: true };
  return g;
}

// hafif makineli (kısa, katlanır dipçikli, kabza önünde düz şarjör) — jenerik tasarım
export function makeSMG() {
  const M = mats(), g = new THREE.Group();
  const recv = mesh(prof([[-0.06, 0.0], [0.17, 0.0], [0.18, 0.012], [0.18, 0.05], [-0.05, 0.055], [-0.065, 0.04]], 0.034, 0.003), M.polyS); g.add(recv);
  const top = mesh(prof([[-0.05, 0.05], [0.17, 0.05], [0.17, 0.066], [-0.04, 0.066]], 0.03, 0.002), M.slide); g.add(top);
  const rail = box(0.02, 0.006, 0.18, M.black); rail.position.set(0, 0.07, 0.06); g.add(rail);
  for (let i = 0; i < 10; i++) { const s = box(0.022, 0.003, 0.004, M.steel); s.position.set(0, 0.074, -0.02 + i * 0.017); g.add(s); }
  const sight = box(0.016, 0.02, 0.03, M.black); sight.position.set(0, 0.085, 0.02); g.add(sight);
  const lens = mesh(new THREE.CircleGeometry(0.006, 12), M.dotG, false); lens.position.set(0, 0.088, 0.036); g.add(lens);
  const barrel = cyl(0.009, 0.009, 0.08, M.barrel); barrel.position.set(0, 0.03, 0.22); g.add(barrel);
  const comp = cyl(0.012, 0.012, 0.035, M.black); comp.position.set(0, 0.03, 0.27); g.add(comp);
  const grip = mesh(prof([[-0.035, 0.004], [0.004, 0.004], [-0.004, -0.03], [-0.018, -0.1], [-0.05, -0.1], [-0.05, -0.03]], 0.03, 0.003), M.poly); g.add(grip);
  const mag = box(0.024, 0.16, 0.032, M.steel); mag.position.set(0, -0.07, 0.09); mag.rotation.x = -0.08; g.add(mag);
  const fg = mesh(prof([[0.13, 0.0], [0.15, 0.0], [0.148, -0.06], [0.13, -0.06]], 0.024, 0.003), M.poly); g.add(fg);
  const guard = mesh(prof([[0.0, 0.002], [0.06, 0.002], [0.05, -0.032], [0.01, -0.034]], 0.02, 0.002, [[[0.012, -0.004], [0.048, -0.004], [0.042, -0.026], [0.016, -0.028]]]), M.black); g.add(guard);
  // iskelet dipçik
  for (const y of [0.04, -0.02]) { const t = box(0.012, 0.012, 0.2, M.black); t.position.set(0, y, -0.16); g.add(t); }
  const pad = box(0.03, 0.09, 0.014, M.poly); pad.position.set(0, 0.01, -0.26); g.add(pad);
  const bolt = new THREE.Group(); g.add(bolt); const bh = box(0.01, 0.01, 0.02, M.steel); bh.position.set(-0.02, 0.045, 0.06); bolt.add(bh);
  const muz = new THREE.Object3D(); muz.position.set(0, 0.03, 0.29); g.add(muz);
  const ej = new THREE.Object3D(); ej.position.set(-0.02, 0.045, 0.06); g.add(ej);
  g.userData = { kind: 'smg', muzzle: muz, eject: ej, slide: bolt, travel: 0.02, support: new THREE.Vector3(0, -0.04, 0.14), twoHand: true };
  return g;
}
// piyade tüfeği (uzun namlu, kavisli şarjör, sabit dipçik) — jenerik tasarım
export function makeRifle() {
  const M = mats(), g = new THREE.Group();
  const recv = mesh(prof([[-0.08, 0.0], [0.2, 0.0], [0.2, 0.055], [-0.06, 0.06], [-0.085, 0.04]], 0.036, 0.003), M.slide); g.add(recv);
  const cover = mesh(prof([[-0.06, 0.06], [0.19, 0.055], [0.19, 0.07], [-0.03, 0.078]], 0.03, 0.004), M.slide); g.add(cover);
  const hg = mesh(prof([[0.2, 0.0], [0.45, 0.004], [0.45, 0.05], [0.2, 0.055]], 0.042, 0.006), M.poly); g.add(hg);
  for (let i = 0; i < 6; i++) { const v = box(0.044, 0.008, 0.014, M.black); v.position.set(0, 0.026, 0.23 + i * 0.035); g.add(v); }
  const barrel = cyl(0.009, 0.009, 0.24, M.barrel); barrel.position.set(0, 0.03, 0.57); g.add(barrel);
  const gas = cyl(0.007, 0.007, 0.2, M.steel); gas.position.set(0, 0.056, 0.34); g.add(gas);
  const fsp = box(0.012, 0.05, 0.012, M.black); fsp.position.set(0, 0.06, 0.62); g.add(fsp);
  const brake = cyl(0.013, 0.013, 0.05, M.black); brake.position.set(0, 0.03, 0.7); g.add(brake);
  const rs = box(0.02, 0.016, 0.04, M.black); rs.position.set(0, 0.08, 0.17); g.add(rs);
  const grip = mesh(prof([[-0.035, 0.004], [0.004, 0.004], [-0.006, -0.03], [-0.02, -0.105], [-0.052, -0.1], [-0.05, -0.03]], 0.03, 0.003), M.poly); g.add(grip);
  // kavisli şarjör
  const mag = new THREE.Group(); mag.position.set(0, 0.0, 0.1); g.add(mag);
  for (let i = 0; i < 5; i++) { const s = box(0.026, 0.04, 0.05, M.steel); s.position.set(0, -0.02 - i * 0.034, 0.012 * i * i * 0.35 + i * 0.012); s.rotation.x = -0.12 * i; mag.add(s); }
  const guard = mesh(prof([[0.0, 0.002], [0.07, 0.002], [0.06, -0.032], [0.01, -0.034]], 0.02, 0.002, [[[0.012, -0.004], [0.058, -0.004], [0.05, -0.026], [0.016, -0.028]]]), M.black); g.add(guard);
  const stock = mesh(prof([[-0.08, 0.055], [-0.085, 0.0], [-0.12, -0.02], [-0.36, -0.06], [-0.37, 0.04], [-0.3, 0.05]], 0.036, 0.004), M.poly); g.add(stock);
  const pad = box(0.04, 0.11, 0.012, M.black); pad.position.set(0, -0.01, -0.372); g.add(pad);
  const bolt = new THREE.Group(); g.add(bolt); const bh = box(0.012, 0.012, 0.03, M.steel); bh.position.set(0.024, 0.045, 0.12); bolt.add(bh);
  const muz = new THREE.Object3D(); muz.position.set(0, 0.03, 0.73); g.add(muz);
  const ej = new THREE.Object3D(); ej.position.set(0.022, 0.045, 0.1); g.add(ej);
  g.userData = { kind: 'rifle', muzzle: muz, eject: ej, slide: bolt, travel: 0.05, support: new THREE.Vector3(0, -0.01, 0.33), twoHand: true };
  return g;
}

/* ---------------- namlu alevi ---------------- */
let flashMat = null;
function flashMesh() {
  if (!flashMat) {
    const t = canvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(64, 64, 2, 64, 64, 60); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,190,80,0.9)'); gr.addColorStop(1, 'rgba(255,80,0,0)');
      g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 22 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill();
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    flashMat = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(3, 2.4, 1.6), toneMapped: false });
  }
  const g = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flashMat); g.add(front);
  for (const r of [0, Math.PI / 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.4).rotateX(Math.PI / 2).translate(0, 0, 1.1), flashMat); p.rotation.z = r; g.add(p); }
  g.visible = false; g.renderOrder = 5;
  return g;
}

/* ---------------- 2 kemikli IK ---------------- */
// kemiği, çocuğunun yönü dünyada 'to' noktasına bakacak şekilde döndür
function aimBone(bone, axisLocal, to) {
  bone.getWorldPosition(_a); bone.getWorldQuaternion(_q);
  _b.copy(axisLocal).applyQuaternion(_q).normalize();
  _c.copy(to).sub(_a).normalize();
  _q2.setFromUnitVectors(_b, _c).multiply(_q);           // yeni dünya dönüşü
  bone.parent.getWorldQuaternion(_q); _q.invert();
  bone.quaternion.copy(_q.multiply(_q2));
  bone.updateMatrixWorld(true);
}
// up -> fo -> hand zincirini hedefe uzat; pole: dirseğin bakacağı yön (dünya)
export function solveArm(up, fo, hand, target, pole, handDir) {
  if (!up || !fo || !hand) return;
  const S = up.getWorldPosition(new THREE.Vector3()), E0 = fo.getWorldPosition(new THREE.Vector3()), H0 = hand.getWorldPosition(new THREE.Vector3());
  const L1 = S.distanceTo(E0), L2 = E0.distanceTo(H0);
  const n = _d.copy(target).sub(S); let dd = n.length(); n.divideScalar(dd || 1);
  dd = Math.min(Math.max(dd, Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.002);
  const a = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const p = _e.copy(pole).addScaledVector(n, -pole.dot(n)).normalize();
  const elbow = S.clone().addScaledVector(n, a).addScaledVector(p, hh);
  aimBone(up, fo.userData.ax || (fo.userData.ax = fo.position.clone().normalize()), elbow);
  aimBone(fo, hand.userData.ax || (hand.userData.ax = hand.position.clone().normalize()), S.copy(n).multiplyScalar(dd).add(up.getWorldPosition(H0)));
  if (handDir) aimBone(hand, hand.userData.ax, hand.getWorldPosition(H0).add(handDir));
}

/* ---------------- silah tutan kişi (oyuncu ya da polis) ---------------- */
// geri tepme yayı: [sertlik, sönüm, darbe, burulma, seri tırmanış]
const RSPR = { pistol: [620, 30, 0.85, 0.09, 0], smg: [1300, 52, 0.42, 0.05, 0.1], rifle: [950, 44, 0.6, 0.04, 0.12], shotgun: [420, 24, 1.15, 0.07, 0], taser: [700, 34, 0.4, 0.03, 0] };
// tabanca kavrama ayarları (avuç ofsetleri, m): side ±1 avuç yönü, rake kabza yatıklığı
export const GRIP = { on: true, oneHand: false, px: 1, wx: -0.045, wy: -0.03, wz: -0.08, fy: -0.15, tw: 0.75, fa: 0.45, idx: 0.06, curl: 1.3,
  lwx: 0.055, lwy: -0.012, lwz: -0.035, lfy: -0.55, lfa: 0.3, rth1: [0.012, 0.016, -0.025], rth2: [0.03, 0.014, 0.03], lth1: [0.03, 0.004, 0.03], lth2: [0.028, 0.006, 0.09], ix1: [-0.02, 0.014, 0.03], ix2: [-0.02, 0.012, 0.08],
  fw: { rz: 0.03, rx: 0.024, rz2: 0.0, ry: [-0.012, -0.033, -0.054], lz: 0.05, lx: 0.03, lz2: 0.015, ly: [-0.008, -0.028, -0.048, -0.066] } };
export class GunRig {
  constructor(G, h, kinds = ['pistol', 'taser', 'shotgun', 'smg', 'rifle']) {
    this.G = G; this.h = h;
    const MK = { pistol: () => glbGun('w_pistol', makePistol()), taser: makeTaser, shotgun: () => glbGun('w_shotgun', makeShotgun()), smg: makeSMG, rifle: () => glbGun('w_rifle', makeRifle()) };
    this.models = {}; for (const k of kinds) this.models[k] = MK[k]();
    for (const m of Object.values(this.models)) { m.visible = false; G.scene.add(m); m.traverse((o) => { o.frustumCulled = false; }); }
    this.flash = flashMesh(); G.scene.add(this.flash);
    this.kind = null; this.recoil = 0; this.rv = 0; this.slideT = 9; this.flashT = 0; this.ready = 0;
    this.dir = new THREE.Vector3(0, 0, 1);
    const b = (n) => h.bone && h.bone(n);
    this.B = { up: b('upperarm.R'), fo: b('forearm.R'), hand: b('hand.R'), upL: b('upperarm.L'), foL: b('forearm.L'), handL: b('hand.L'), chest: b('chest'), head: b('head'), knuckle: b('f_middle.01.R') };   // knuckle: yalnız beş parmaklı (gerçekçi) kahramanda var
    this.ok = !!(this.B.up && this.B.fo && this.B.hand && this.B.chest);
  }
  set(kind) { if (kind && !this.models[kind]) kind = null; if (kind !== this.kind) this.locked = false; this.kind = kind; for (const [k, m] of Object.entries(this.models)) m.visible = k === kind; if (!kind) this.flash.visible = false; }
  fire(empty = false) { if (this.gun && this.gun.userData.acts) this.playAnim('Ates', this.kind === 'rifle' ? 0.2 : 0.3); this.G.muzzleFlash && this.gun && this.G.muzzleFlash(this.muzzle(new THREE.Vector3()), this.kind); { const sp = RSPR[this.kind] || RSPR.pistol; this.rv = (this.recoil > 0.3 ? this.rv * 0.4 : 0) + 2 * Math.sqrt(sp[0]) * sp[2] * (0.85 + R() * 0.3); this.tw = (R() - 0.5) * sp[3]; this.climb = Math.min(1, (this.climb || 0) + sp[4]); this.locked = !!empty; } this.slideT = 0; this.flashT = 0.05; this.flash.rotation.z = R() * 6.28; this.flash.scale.setScalar(this.kind === 'shotgun' ? 0.22 : this.kind === 'rifle' ? 0.2 + R() * 0.05 : this.kind === 'smg' ? 0.14 + R() * 0.04 : 0.12 + R() * 0.04); }
  playAnim(name, dur) { const g = this.gun, U = g && g.userData; if (!U || !U.acts) return; const ac = U.acts[name]; if (!ac) return; for (const o of Object.values(U.acts)) if (o !== ac) o.stop(); ac.reset(); ac.timeScale = dur ? ac.getClip().duration / dur : 1; ac.play(); }
  get gun() { return this.kind && this.models[this.kind]; }
  muzzle(out) { const g = this.gun; if (!g) return out.set(0, 0, 0); g.updateMatrixWorld(true); return g.userData.muzzle.getWorldPosition(out); }
  // aimDir: dünya yönü; aiming: tam nişan mı (değilse alçak hazır pozisyon); after mixer update
  update(dt, aimDir, aiming, root, yaw, fixed = null) {
    const g = this.gun; if (!g) return;
    if (g.userData.mixer) g.userData.mixer.update(dt);
    // yaylı geri tepme
    // yaylı geri tepme: ani itiş (hız darbesi) → sönümlü yay, hafif taşmayla toparlanır. recoil: 0..~1
    { const sp = RSPR[this.kind] || RSPR.pistol, n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n; let x = this.recoilX || 0;
      for (let i = 0; i < n; i++) { this.rv += (-sp[0] * x - sp[1] * this.rv) * h; x += this.rv * h; }
      this.recoilX = x; this.recoil = Math.max(0, x); this.climb = Math.max(0, (this.climb || 0) - dt * 2.2); }
    this.slideT += dt; this.flashT -= dt;
    this.ready += ((aiming ? 1 : 0) - this.ready) * Math.min(1, dt * 12);
    const fwd = _a.set(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new THREE.Vector3().crossVectors(fwd, UP).normalize();
    // nişan yönü (alçak hazırda 55° aşağı)
    const d = this.dir.copy(aimDir).lerp(_b.copy(fwd).multiplyScalar(0.6).add(_c.set(0, -0.8, 0)), 1 - this.ready).normalize();
    const kick = this.recoil * (this.kind === 'shotgun' ? 0.3 : this.kind === 'smg' ? 0.07 : this.kind === 'rifle' ? 0.11 : 0.16);   // namlu kalkışı (azaltıldı)
    d.applyAxisAngle(right, -kick - (this.climb || 0) * (this.kind === 'smg' ? 0.035 : this.kind === 'rifle' ? 0.05 : 0)).normalize();   // seri atışta namlu yavaşça tırmanır
    const isS = !!g.userData.twoHand, isPump = this.kind === 'shotgun';   // uzun silahlar omuza dayalı
    root.updateMatrixWorld(true);
    // NPC rahat taşıma: nişan yokken kollara IK uygulanmaz (yürüme animasyonu bozulmasın); silah sağ elde, namlu yere/öne bakar
    if (this.relax && !fixed && this.ready < 0.2 && this.ok) {
      const F = fwd.clone(), hp = this.B.hand.getWorldPosition(new THREE.Vector3()), hq = this.B.hand.getWorldQuaternion(new THREE.Quaternion());
      const down = new THREE.Vector3(0, -1, 0).addScaledVector(F, isS ? 0.9 : 0.55).normalize();
      g.position.copy(hp).addScaledVector(new THREE.Vector3(0, -1, 0).applyQuaternion(hq), 0.02).addScaledVector(F, 0.03);
      _m.lookAt(new THREE.Vector3(), down.clone().negate(), F); g.quaternion.setFromRotationMatrix(_m);
      g.updateMatrixWorld(true); this.flash.visible = false; return;
    }
    let grip; this.oneHand = false; this.twoGrip = false; if (this.h) this.h.fingerLock = false; if (this.h && this.h.idxR != null && !(this.kind === 'pistol')) { this.h.idxR = null; this.h.curl = null; }
    if (fixed) {
      grip = fixed.clone();
      if (this.ok && root.visible) solveArm(this.B.up, this.B.fo, this.B.hand, grip, _c.set(0, -1, 0).addScaledVector(right, 0.7), d);
    } else if (this.ok) {
      const chest = this.B.chest.getWorldPosition(new THREE.Vector3());
      // tabanca: göğüs önünde iki el (izosel duruş); pompalı: omuza dayalı
      // nişanda eller göz hizasına kalkar (alçak hazırda göğüs önü)
      grip = chest.clone().addScaledVector(UP, (isS ? 0.07 : 0.1) + this.ready * (isS ? 0.07 : 0.06)).addScaledVector(d, (isS ? 0.28 : 0.46) + this.ready * 0.04 - this.recoil * 0.06).addScaledVector(right, isS ? 0.13 : 0.02);
      if (this.ready < 0.5 && !isS) grip.addScaledVector(fwd, -0.12);
      const GG = this.G || this._G, PL = GG && GG.player;
      if (GG && GG.pov && PL && PL.rig === this && !PL.vehicle && !PL.craft) {
        // birinci şahıs: silah görüş merkezini kapatmasın. Hazırda sağ-alt, nişanda (sağ tık) gez-arpacık nişangâhın hemen altında
        const ads = GG.input && GG.input.aim ? 1 : 0; this.povAds = (this.povAds || 0) + (ads - (this.povAds || 0)) * Math.min(1, dt * 10);
        const k = this.povAds, eye = _c.copy(root.position).add(_b.set(0, 1.6 + 0.45 * (PL.crK || 0) - 0.5 * (PL.crK || 0), 0)).addScaledVector(fwd, 0.22);
        grip = eye.clone().addScaledVector(d, 0.42 - k * 0.04 - this.recoil * 0.05).addScaledVector(right, (isS ? 0.16 : 0.19) * (1 - k) + (isS ? 0.02 : 0)).addScaledVector(UP, -(isS ? 0.2 : 0.24) * (1 - k) - (isS ? 0.09 : 0.115) * k).addScaledVector(right, isS ? 0 : -0.015 * k);
      }
      if (this.B.knuckle && !isS && GRIP.on) {
        // gerçek kavrama: avuç kabzanın sağ yüzüne yaslanır, parmaklar ön yüzden dolanıp sol yüzü sarar (kıvrım ekseni = kabza ekseni);
        // kabza avuç ortasından geçer, işaret parmağı tetik korkuluğunda. Silahın kökeni avuç merkezidir.
        const H = this.B.hand, kn = this.B.knuckle;
        palmBasis(H, kn, 1);
        const PM = H.userData.palm, gq = _q.setFromRotationMatrix(_m.lookAt(_c.set(0, 0, 0), _b.copy(d).negate(), UP)).clone();
        // silahın kendi ekseninde el yerleşimi: bilek kabzanın arkasında, açık parmaklar öne (ön kayışı dolanır), avuç silahın soluna (+x) bakar
        const Wl = new THREE.Vector3(GRIP.wx, GRIP.wy, GRIP.wz), Fw = new THREE.Vector3(0, GRIP.fy, 1).normalize().applyQuaternion(gq), Pw = new THREE.Vector3(GRIP.px, 0, 0).applyQuaternion(gq);
        const wrist = grip.clone().add(Wl.clone().applyQuaternion(gq));
        solveArm(this.B.up, this.B.fo, H, wrist, _c.set(0, -1, 0).addScaledVector(right, 0.7), null);
        // bilek düz kalsın: el doğrultusu önkol doğrultusuna yaklaştırılır
        const foDir = H.getWorldPosition(new THREE.Vector3()).sub(this.B.fo.getWorldPosition(new THREE.Vector3())).normalize();
        Fw.lerp(foDir, GRIP.fa).normalize();
        Pw.addScaledVector(Fw, -Pw.dot(Fw)).normalize(); const Zw = Fw.clone().cross(Pw).normalize();
        const qh = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Fw, Pw, Zw)).multiply(PM.ql.clone().invert());
        twistToForearm(this.B.fo, H, qh, GRIP.tw);   // bilek bükülmesin: burulma payı önkola
        H.quaternion.copy(H.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qh)); H.updateMatrixWorld(true);
        H.getWorldPosition(grip).sub(Wl.applyQuaternion(gq));   // silah, elin gerçekte ulaştığı yere oturur
        this.oneHand = GRIP.oneHand; this.twoGrip = !GRIP.oneHand; if (this.h) { this.h.idxR = GRIP.idx; this.h.curl = GRIP.curl; this.h.curlL = !GRIP.oneHand; }
      } else {
      solveArm(this.B.up, this.B.fo, this.B.hand, grip, _c.set(0, -1, 0).addScaledVector(right, 0.7), d);
      this.B.hand.getWorldPosition(grip);
      if (this.B.knuckle && !isS) {
        // gerçekçi el: kabza avuç ortasında (bilek ile orta parmak eklemi arası), sürgü elin üstünde kalsın; el ve kol silahı kapatmasın
        const kn = this.B.knuckle.getWorldPosition(_c);
        grip.lerp(kn, 0.6).addScaledVector(UP, 0.045).addScaledVector(d, 0.03);
      } else grip.addScaledVector(d, 0.045).addScaledVector(UP, -0.01);
      }
    } else {
      grip = root.position.clone().addScaledVector(UP, 1.3).addScaledVector(d, 0.45).addScaledVector(right, 0.18);
    }
    // şarjör değiştirme: silah göğse çekilir, ağzı hafif yukarı ve yana yatar; sol el şarjörü çıkarıp yenisini takar
    const rk = this.reloadK != null && this.reloadK >= 0 ? this.reloadK : -1, bell = rk < 0 ? 0 : Math.sin(Math.min(1, rk / 0.92) * Math.PI);
    if (bell > 0) grip.addScaledVector(d, -0.12 * bell).addScaledVector(UP, -0.04 * bell).addScaledVector(right, -0.05 * bell);
    g.position.copy(grip);
    _m.lookAt(_c.set(0, 0, 0), _b.copy(d).negate(), UP); g.quaternion.setFromRotationMatrix(_m);
    g.rotateZ(-this.recoil * 0.06 + (this.tw || 0) * this.recoil); g.rotateY((this.tw || 0) * this.recoil * 0.5);   // atış başına küçük burulma (bilek torku)
    if (bell > 0) { g.rotateZ(0.75 * bell); g.rotateX(0.3 * bell); }
    if (rk > 0.8 && rk < 0.86 && this.slideT > 0.2) this.slideT = 0;   // sonda sürgü çekilir
    g.updateMatrixWorld(true);
    // destek eli
    if (!fixed && this.ok && this.oneHand && this.kind === 'pistol' && !(this.reloadK >= 0) && this.B.upL && this.B.foL && this.B.handL) {   // tek elle tutuş: sol kol gövde yanında
      const ch = this.B.chest.getWorldPosition(new THREE.Vector3()), hipL = ch.addScaledVector(UP, -0.42).addScaledVector(right, -0.24).addScaledVector(fwd, 0.04);
      solveArm(this.B.upL, this.B.foL, this.B.handL, hipL, _c.set(0, 0, 0).addScaledVector(fwd, -1).addScaledVector(right, -0.3), new THREE.Vector3(0, -1, 0));
    } else if (!fixed && this.ok && this.twoGrip && !(this.reloadK >= 0) && this.B.upL && this.B.foL && this.B.handL) {
      // iki elli ikizkenar tutuş (başparmaklar ileri): sol avuç kabzanın sol yüzünü doldurur, bilek öne-aşağı bükülü, sol başparmak namluya paralel;
      // sol parmaklar sağ elin parmaklarının üstünden kabzayı önden sarar. Sol el silahın eksenine kilitlidir.
      const HL = this.B.handL, knL = this.h.bone('f_middle.01.L');
      if (knL) {
        const PM = palmBasis(HL, knL, -1), gq = g.quaternion;
        const F = new THREE.Vector3(0, GRIP.lfy, 1).normalize().applyQuaternion(gq), P = new THREE.Vector3(-1, 0, 0).applyQuaternion(gq);
        const wristL = g.localToWorld(new THREE.Vector3(GRIP.lwx, GRIP.lwy, GRIP.lwz));
        solveArm(this.B.upL, this.B.foL, HL, wristL, _c.set(0, -1, 0).addScaledVector(right, -0.7), null);
        const foDir = HL.getWorldPosition(new THREE.Vector3()).sub(this.B.foL.getWorldPosition(new THREE.Vector3())).normalize();
        F.lerp(foDir, GRIP.lfa).normalize(); P.addScaledVector(F, -P.dot(F)).normalize(); const Z = F.clone().cross(P).normalize();
        const qh = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, P, Z)).multiply(PM.ql.clone().invert());
        twistToForearm(this.B.foL, HL, qh, GRIP.tw);
        HL.quaternion.copy(HL.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qh)); HL.updateMatrixWorld(true);
      }
      // başparmaklar: sağ başparmak sol yüzde öne-yukarı, sol başparmak namluya paralel ileri (sürgüye değmeden)
      // parmak zinciri silah üzerindeki noktalara yönlendirilir: [kemik adı, 1. hedef, 2. hedef] (silahın yerel ekseninde, m)
      const FW = GRIP.fw, wrapR = (y) => [[0.0, y, FW.rz], [FW.rx, y, FW.rz2]], wrapL = (y) => [[-0.004, y, FW.lz], [-FW.lx, y, FW.lz2]];
      const CH = [['f_thumb.0#.R', GRIP.rth1, GRIP.rth2], ['f_thumb.0#.L', GRIP.lth1, GRIP.lth2], ['f_index.0#.R', GRIP.ix1, GRIP.ix2],
        ['f_middle.0#.R', ...wrapR(FW.ry[0])], ['f_ring.0#.R', ...wrapR(FW.ry[1])], ['f_pinky.0#.R', ...wrapR(FW.ry[2])],
        ['f_index.0#.L', ...wrapL(FW.ly[0])], ['f_middle.0#.L', ...wrapL(FW.ly[1])], ['f_ring.0#.L', ...wrapL(FW.ly[2])], ['f_pinky.0#.L', ...wrapL(FW.ly[3])]];
      this.h.fingerLock = true;
      for (const [nm, p1, p2] of CH) {
        const b1 = this.h.bone(nm.replace('#', 1)), b2 = this.h.bone(nm.replace('#', 2)), b3 = this.h.bone(nm.replace('#', 3)); if (!b1 || !b2) continue;
        aimBone(b1, b2.position.clone().normalize(), g.localToWorld(new THREE.Vector3(...p1)));
        if (b3) aimBone(b2, b3.position.clone().normalize(), g.localToWorld(new THREE.Vector3(...p2)));
        if (b3 && b3.children[0]) aimBone(b3, b3.children[0].position.clone().normalize(), g.localToWorld(new THREE.Vector3(p2[0], p2[1], p2[2] + 0.03)));
      }
    } else if (!fixed && this.ok && this.B.upL && this.B.foL && this.B.handL) {
      const sp = g.localToWorld(g.userData.support.clone().setZ(g.userData.support.z - (g.userData.pumpBones ? (this._pk || 0) * 0.075 : 0)));
      if (rk >= 0) {   // sol el: kabza altına iner (eski şarjör), aşağı-yana çekilir, yenisini getirip itiyor, destek yerine döner
        const ph = rk < 0.15 ? rk / 0.15 : rk < 0.35 ? 1 + (rk - 0.15) / 0.2 : rk < 0.55 ? 2 : rk < 0.72 ? 3 - (rk - 0.55) / 0.17 : rk < 0.9 ? 1 - (rk - 0.72) / 0.18 : 0;
        const mw = g.localToWorld(_b.set(0, -0.12, 0.05));   // kabza altı (şarjör ağzı)
        const low = mw.clone().addScaledVector(UP, -0.22).addScaledVector(right, -0.12).addScaledVector(d, -0.05);
        if (ph <= 1) sp.lerp(mw, ph); else sp.copy(mw).lerp(low, Math.min(1, ph - 1));
      }
      solveArm(this.B.upL, this.B.foL, this.B.handL, sp, _c.set(0, -1, 0).addScaledVector(right, -0.7), d);
    }
    // sürgü / pompa
    const st = this.slideT, tr = g.userData.travel || 0;
    let k = isPump ? (st < 0.25 ? 0 : st < 0.42 ? (st - 0.25) / 0.17 : st < 0.58 ? 1 - (st - 0.42) / 0.16 : 0) : (st < 0.03 ? st / 0.03 : st < 0.09 ? 1 - (st - 0.03) / 0.06 : 0);
    if (this.locked && !isPump && st > 0.03) k = 1;   // şarjör boşaldı: sürgü geride kilitli kalır
    if (rk > 0.85) this.locked = false;
    if (g.userData.slide) g.userData.slide.position.z = -k * tr;
    if (g.userData.pump) g.userData.pump.position.z = -k * tr;
    if (g.userData.pumpBones) for (const [b, y0] of g.userData.pumpBones) b.position.y = y0 - k * tr;
    this._pk = k;
    if (isPump && st > 0.4 && !this.ejected) { this.ejected = true; this.G.shells && this.G.shells.eject(g, true); }
    if (st < 0.01) this.ejected = isPump ? false : true;
    // alev
    this.flash.visible = this.flashT > 0;
    if (this.flash.visible) { g.userData.muzzle.getWorldPosition(this.flash.position); this.flash.quaternion.copy(g.quaternion); }
  }
  dispose() { for (const m of Object.values(this.models)) this.G.scene.remove(m); this.G.scene.remove(this.flash); }
}

/* ---------------- kovanlar ---------------- */
export function createShells(G) {
  const N = 48, M = mats();
  const pg = new THREE.CylinderGeometry(0.0048, 0.0048, 0.02, 8), sg = new THREE.CylinderGeometry(0.0105, 0.0105, 0.06, 10);
  const small = new THREE.InstancedMesh(pg, M.brass, N), big = new THREE.InstancedMesh(sg, M.red, 16);
  for (const im of [small, big]) { im.count = 0; im.frustumCulled = false; im.castShadow = false; G.scene.add(im); }
  const list = [], o = new THREE.Object3D();
  return {
    eject(gun, shotgun = false) {
      const ej = gun.userData.eject; if (!ej) return;
      const p = ej.getWorldPosition(new THREE.Vector3());
      const right = new THREE.Vector3(-1, 0, 0).applyQuaternion(gun.quaternion);
      const v = right.multiplyScalar(2.2 + R()).add(new THREE.Vector3(0, 2.4 + R(), 0)).add(new THREE.Vector3(0, 0, -0.6).applyQuaternion(gun.quaternion));
      const arr = list.filter((s) => s.big === shotgun);
      if (arr.length >= (shotgun ? 16 : N)) list.splice(list.indexOf(arr[0]), 1);
      list.push({ p, v, r: new THREE.Euler(R() * 6, R() * 6, R() * 6), w: new THREE.Vector3(R() * 30, R() * 30, R() * 30), t: 0, big: shotgun, bounced: 0 });
    },
    update(dt) {
      let ns = 0, nb = 0;
      for (const s of list) {
        s.t += dt;
        if (s.p.y > 0.006 || s.v.y > 0) {
          s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; s.r.z += s.w.z * dt;
          if (s.p.y < 0.006) { s.p.y = 0.006; if (s.bounced < 2 && s.v.y < -1) { s.v.y *= -0.32; s.v.x *= 0.5; s.v.z *= 0.5; s.w.multiplyScalar(0.5); s.bounced++; if (s.p.distanceTo(G.camera.position) < 12) G.audio.tink && G.audio.tink(s.p, s.big); } else { s.v.set(0, 0, 0); s.r.x = Math.PI / 2; } }
        }
        o.position.copy(s.p); o.rotation.copy(s.r); o.updateMatrix();
        if (s.big) big.setMatrixAt(nb++, o.matrix); else small.setMatrixAt(ns++, o.matrix);
      }
      for (let i = list.length - 1; i >= 0; i--) if (list[i].t > 25) list.splice(i, 1);
      small.count = ns; big.count = nb; small.instanceMatrix.needsUpdate = true; big.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------------- şok telleri + lazer ---------------- */
export function createTaserFX(G) {
  const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(0.9, 0.9, 1.0), transparent: true, opacity: 0.85 });
  const wires = [0, 1].map(() => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3)); const l = new THREE.Line(g, mat); l.frustumCulled = false; l.visible = false; G.scene.add(l); return l; });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.2, 0.1), toneMapped: false })); dot.visible = false; G.scene.add(dot);
  const beamG = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const beam = new THREE.Line(beamG, new THREE.LineBasicMaterial({ color: new THREE.Color(1.6, 0.05, 0.05), transparent: true, opacity: 0.25, toneMapped: false })); beam.frustumCulled = false; beam.visible = false; G.scene.add(beam);
  let t = 0, target = null, from = null, zt = 0;
  return {
    shoot(muzzle, tgt) { t = 1.6; from = muzzle; target = tgt; zt = 0; },
    laser(on, a, b) {
      dot.visible = beam.visible = on; if (!on) return;
      dot.position.copy(b); const p = beamG.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true;
    },
    update(dt, muzzleNow) {
      if (t <= 0) { wires[0].visible = wires[1].visible = false; return; }
      t -= dt; zt -= dt;
      const a = muzzleNow || from, b = target.pos ? target.pos.clone().setY(1.15) : target;
      wires.forEach((w, k) => {
        const p = w.geometry.attributes.position, off = (k ? 0.12 : -0.12);
        for (let i = 0; i < 16; i++) { const s = i / 15; const x = a.x + (b.x - a.x) * s, z = a.z + (b.z - a.z) * s; const y = a.y + (b.y - a.y + off * s) * s - Math.sin(s * Math.PI) * 0.18 * (1.6 - t) + (R() - 0.5) * 0.01; p.setXYZ(i, x, y, z); }
        p.needsUpdate = true; w.visible = true;
      });
      if (zt <= 0 && t > 0.3) { zt = 0.12; G.fx.zapSpark && G.fx.zapSpark(b); if (b.distanceTo(G.camera.position) < 30) G.audio.zap(0.35); }
    },
  };
}
