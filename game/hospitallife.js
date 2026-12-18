// Hastane içi canlılık: hasta yakınları, sıra bekleyenler, konuşarak yürüyen doktor-hemşire çiftleri,
// tekerlekli sandalye iten görevli, paspas yapan temizlik görevlisi, çaycı, vezne. Ayrıca titreyen floresanlar,
// akan monitör eğrileri, sıra numaratörü ve yön tabelaları. Çizim çağrısı için tüm hastane figürleri
// uzaklık + görüş konisi + ACİL kapı açıklığı testiyle gizlenir (iskeletli model başına ~9 çağrı).
import * as THREE from 'three';
import { humanModel } from './assets.js';
import { canvasTex } from './util.js';

const V = THREE.Vector3;
const _a = new V(), _b = new V(), _c = new V(), _e = new V(), _d = new V(), _n = new V(), _t = new V(), _u = new V();
const _q = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _pq = new THREE.Quaternion();

function turnBone(bone, from, to) {
  if (from.lengthSq() < 1e-10 || to.lengthSq() < 1e-10) return;
  _q.setFromUnitVectors(from.normalize(), to.normalize());
  bone.getWorldQuaternion(_wq); _wq.premultiply(_q);
  bone.parent.getWorldQuaternion(_pq); bone.quaternion.copy(_pq.invert().multiply(_wq));
  bone.updateMatrixWorld(true);
}
// iki kemikli kol IK: el bileği target'a, dirsek pole yönüne
export function solveArm(up, fo, ha, target, pole) {
  up.getWorldPosition(_a); fo.getWorldPosition(_b); ha.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c);
  _d.subVectors(target, _a);
  const d = Math.min(Math.max(_d.length(), Math.abs(l1 - l2) + 1e-3, 0.05), l1 + l2 - 1e-3); _d.normalize();
  const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  _n.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_n.lengthSq() < 1e-8) _n.set(0, -1, 0); _n.normalize();
  _e.copy(_a).addScaledVector(_d, l1 * ca).addScaledVector(_n, l1 * sa);
  turnBone(up, _u.subVectors(_b, _a), _t.subVectors(_e, _a));
  fo.getWorldPosition(_b); ha.getWorldPosition(_c);
  _e.copy(_a).addScaledVector(_d, d);
  turnBone(fo, _u.subVectors(_c, _b), _t.subVectors(_e, _b));
}
function rig(h) {
  if (h._rig !== undefined) return h._rig;
  const b = (n) => (h.bone ? h.bone(n) : null);
  const r = { uL: b('upperarm.L'), fL: b('forearm.L'), hL: b('hand.L'), uR: b('upperarm.R'), fR: b('forearm.R'), hR: b('hand.R'),
    tL: b('thigh.L'), tR: b('thigh.R'), sL: b('shin.L'), sR: b('shin.R'), neck: b('neck'), head: b('head') };
  h._rig = r.uL && r.uR && r.fL && r.fR && r.hL && r.hR && r.neck && r.tL && r.tR && r.sL && r.sR ? r : null;
  return h._rig;
}
// figürün bakış (fw) ve sol (side) yönleri, dünya uzayında
const _fw = new V(), _side = new V(), _neck = new V(), _kL = new V(), _kR = new V(), _pL = new V(), _pR = new V(), _tL = new V(), _tR = new V();
function frame(h, r) {
  h.root.updateMatrixWorld(true);
  const ry = h.root.rotation.y; _fw.set(Math.sin(ry), 0, Math.cos(ry));
  r.uL.getWorldPosition(_a); r.uR.getWorldPosition(_b); _side.subVectors(_a, _b).setY(0);
  if (_side.lengthSq() < 1e-6) _side.set(Math.cos(ry), 0, -Math.sin(ry)); _side.normalize();
  r.neck.getWorldPosition(_neck);
}
function poles(down = 0.5, out = 0.8, back = 0.5) {
  _pL.set(0, -down, 0).addScaledVector(_side, out).addScaledVector(_fw, -back);
  _pR.set(0, -down, 0).addScaledVector(_side, -out).addScaledVector(_fw, -back);
}
// oturan figür: eller dizlerin hemen üstünde (tek sefer; oturanların mixer'ı güncellenmez, poz sabit kalır)
export function seatedArms(h, role = 'rest', g = null, props = null) {
  const r = rig(h); if (!r) return;
  frame(h, r); poles();
  r.sL.getWorldPosition(_kL); r.sR.getWorldPosition(_kR); r.tL.getWorldPosition(_tL); r.tR.getWorldPosition(_tR);
  _tL.lerp(_kL, 0.78).addScaledVector(_fw, 0.02); _tL.y += 0.075;
  _tR.lerp(_kR, 0.78).addScaledVector(_fw, 0.02); _tR.y += 0.075;
  const local = (p) => h.root.worldToLocal(p.clone());
  if (role === 'phone') {
    solveArm(r.uL, r.fL, r.hL, _tL, _pL);
    const ph = _neck.clone().addScaledVector(_fw, 0.3).addScaledVector(_side, -0.04); ph.y -= 0.24;
    solveArm(r.uR, r.fR, r.hR, ph, _pR);
    if (r.head) { r.head.rotateX(0.38); r.head.updateMatrixWorld(true); }
    if (props) { const m = new THREE.Mesh(props.phoneGeo, props.phoneMat); m.position.copy(local(ph.addScaledVector(_fw, 0.015).setY(ph.y + 0.05))); m.rotation.x = -0.75; h.root.add(m); }
  } else if (role === 'baby') {
    const L = _neck.clone().addScaledVector(_fw, 0.27).addScaledVector(_side, 0.05); L.y -= 0.34;
    const R = _neck.clone().addScaledVector(_fw, 0.3).addScaledVector(_side, -0.1); R.y -= 0.27;
    solveArm(r.uL, r.fL, r.hL, L, _pL); solveArm(r.uR, r.fR, r.hR, R, _pR);
    if (r.head) { r.head.rotateX(0.3); r.head.updateMatrixWorld(true); }
    if (props) {
      const c = _neck.clone().addScaledVector(_fw, 0.3); c.y -= 0.25;
      const body = new THREE.Mesh(props.babyGeo, props.babyMat); body.position.copy(local(c)); body.rotation.z = Math.PI / 2; h.root.add(body);
      const hd = new THREE.Mesh(props.babyHead, props.skinMat); hd.position.copy(local(c.clone().addScaledVector(_side, 0.17).setY(c.y + 0.03))); h.root.add(hd);
    }
  } else if (role === 'cane') {
    solveArm(r.uL, r.fL, r.hL, _tL, _pL);
    const foot = _kR.clone().addScaledVector(_fw, 0.2).addScaledVector(_side, -0.1); foot.y = 0;
    const top = foot.clone(); top.y = 0.84;
    solveArm(r.uR, r.fR, r.hR, top.clone().setY(Math.min(0.88, _kR.y + 0.3)), _pR);
    if (props) { const m = new THREE.Mesh(props.caneGeo, props.caneMat); m.position.copy(local(foot.setY(0.42))); h.root.add(m);
      const hd = new THREE.Mesh(props.caneTop, props.caneMat); hd.position.copy(local(top.setY(0.85))); hd.rotation.y = Math.PI / 2; h.root.add(hd); }
  } else if (role === 'table' && props && props.table) {
    const L = props.table.clone().addScaledVector(_side, 0.16), R = props.table.clone().addScaledVector(_side, -0.16);
    solveArm(r.uL, r.fL, r.hL, L, _pL); solveArm(r.uR, r.fR, r.hR, R, _pR);
  } else {
    solveArm(r.uL, r.fL, r.hL, _tL, _pL); solveArm(r.uR, r.fR, r.hR, _tR, _pR);
  }
}
// başörtüsü: yüz açık, başın üstü ve yanları kapalı (oturan/sabit figürler için tek sefer yerleştirilir)
function headscarf(h, mat, geo) {
  const r = rig(h); if (!r || !r.head) return;
  h.root.updateMatrixWorld(true);
  const p = new V(); r.head.getWorldPosition(p); p.y += 0.1;
  const ws = new V(); r.head.getWorldScale(ws);
  const m = new THREE.Mesh(geo, mat); m.position.copy(r.head.worldToLocal(p));
  r.head.getWorldQuaternion(_wq); h.root.getWorldQuaternion(_pq); m.quaternion.copy(_wq.invert().multiply(_pq));
  m.scale.set(1 / ws.x, 1.12 / ws.y, 1.08 / ws.z); r.head.add(m);
  return m;
}

export function hospitalLife(G, g, ctx) {
  const W = G.world, { seatHuman, ACIL_X, HOSP } = ctx;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const SKIN = [0xf1c7a5, 0xe0ac86, 0xc58c62, 0xd9a47c, 0xeac09b];
  const HAIR = [0x1a1a1a, 0x2b1a10, 0x3b2314, 0x5a3a1a, 0x111111];
  const C = {
    nurse: () => ({ skin: pick(SKIN), shirt: 0x1f3f7a, pants: 0x1f3f7a, shoes: 0xffffff, hair: pick(HAIR) }),
    nurse2: () => ({ skin: pick(SKIN), shirt: 0x3a7bd5, pants: 0x3a7bd5, shoes: 0xffffff, hair: pick(HAIR) }),
    clean: () => ({ skin: pick(SKIN), shirt: 0x2f8a55, pants: 0x2f8a55, shoes: 0x222222, hair: pick(HAIR) }),
    porter: () => ({ skin: pick(SKIN), shirt: 0x6a7d8c, pants: 0x2c3a46, shoes: 0x111111, hair: pick(HAIR) }),
    old: () => ({ skin: pick(SKIN), shirt: pick([0x6b5a48, 0x4a4f5a, 0x5c3b2e]), pants: 0x3a3a3a, shoes: 0x2a1f18, hair: 0xd8d8d8 }),
    tea: () => ({ skin: pick(SKIN), shirt: 0xf2f2f2, pants: 0x1a1a1a, shoes: 0x111111, hair: 0x1a1a1a }),
    clerk: () => ({ skin: pick(SKIN), shirt: 0x19a0b8, pants: 0x1a2a33, shoes: 0x222222, hair: pick(HAIR) }),
    gown: () => ({ skin: pick(SKIN), shirt: 0x8fb7d8, pants: 0x8fb7d8, shoes: 0xdddddd, hair: pick(HAIR) }),
  };
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o));
  const blk = M(0x15171a), steel = M(0xb9c2c9, { metalness: 0.8, roughness: 0.3 }), yel = M(0xf2c21a, { roughness: 0.45 }), grey = M(0x59636b, { roughness: 0.5 });
  const props = {
    phoneGeo: new THREE.BoxGeometry(0.075, 0.15, 0.012), phoneMat: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.8, 0.95), toneMapped: false }),
    babyGeo: new THREE.CapsuleGeometry(0.085, 0.2, 4, 10), babyMat: M(0xf3d2dc, { roughness: 0.9 }), babyHead: new THREE.SphereGeometry(0.065, 12, 10), skinMat: M(0xf1c7a5),
    caneGeo: new THREE.CylinderGeometry(0.014, 0.014, 0.84, 6), caneTop: new THREE.CapsuleGeometry(0.016, 0.1, 2, 6), caneMat: M(0x4a2e1a, { roughness: 0.5 }),
  };
  props.caneTop.rotateZ(Math.PI / 2);
  const scarfGeo = new THREE.SphereGeometry(0.13, 16, 10, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.78);
  const scarfMats = [0x7a2a4a, 0x2a4a7a, 0x4a5a3a, 0x8a6a4a].map((c) => M(c, { roughness: 0.85, side: THREE.DoubleSide }));

  const humans = [], entries = [], statics = [];
  const add = (kind, col, x, z, ry) => { const h = humanModel(kind, col); h.root.position.set(x, 0, z); h.root.rotation.y = ry; g.add(h.root); humans.push(h); return h; };

  /* ---------- oturanlar: hasta yakınları ---------- */
  const sit = (x, seatY, z, ry, role, kind = 'ped', col = null, scarf = false) => {
    const h = add(kind, col, x, z, ry); seatHuman(h, x, seatY, z, ry); h.root.updateMatrixWorld(true);
    seatedArms(h, role, g, props);
    if (scarf) headscarf(h, pick(scarfMats), scarfGeo);
    statics.push({ p: new V(x, 0, z), r: 0.4 });
    entries.push({ h, kind: 'sit', seat: { x, y: seatY, z, ry, role }, st: statics[statics.length - 1], props: h.root.children.filter((c) => c !== h.model) });
    return h;
  };
  // ACİL yeşil alan bekleme koltukları (sırtı cephe camına, kuzeye bakar)
  sit(76.0, 0.5, -33.62, Math.PI, 'phone');
  sit(76.9, 0.5, -33.62, Math.PI, 'baby', 'ped_f', null, true);
  sit(78.7, 0.5, -33.62, Math.PI, 'cane', 'ped', C.old());
  sit(81.4, 0.5, -33.62, Math.PI, 'rest', 'ped_f', null, true);
  sit(84.1, 0.5, -33.62, Math.PI, 'phone');
  // triyajı bitmiş ayaktan hastalar ve yakınları ortada dikilmez, yeşil alanda boş koltuklarda sıra bekler
  sit(79.6, 0.5, -33.62, Math.PI, 'rest', 'ped', C.old());
  sit(82.3, 0.5, -33.62, Math.PI, 'phone');
  sit(85.0, 0.5, -33.62, Math.PI, 'rest');
  sit(85.9, 0.5, -33.62, Math.PI, 'phone', 'ped_f', null, true);
  // lobi cephe bankı
  sit(-49.9, 0.5, -33.6, Math.PI, 'cane', 'ped_f', C.old(), true);
  sit(-46.6, 0.5, -33.6, Math.PI, 'phone');
  sit(-43.3, 0.5, -33.6, Math.PI, 'baby', 'ped_f', null, true);
  // kafeterya masası: karşılıklı iki kişi, önlerinde çay
  const tbl = new V(28.5, 0.8, -42);
  for (const [dx, ry] of [[-0.75, Math.PI / 2], [0.75, -Math.PI / 2]]) {
    const h = add('ped', null, 28.5 + dx, -42, ry); seatHuman(h, 28.5 + dx, 0.47, -42, ry); h.root.updateMatrixWorld(true);
    props.table = tbl.clone().setX(28.5 + dx * 0.45); seatedArms(h, 'table', g, props); props.table = null;
    statics.push({ p: new V(28.5 + dx, 0, -42), r: 0.35 }); entries.push({ h, kind: 'sit', seat: { x: 28.5 + dx, y: 0.47, z: -42, ry, role: 'table' }, st: statics[statics.length - 1], props: h.root.children.filter((c) => c !== h.model) });
  }
  const teaMat = new THREE.MeshStandardMaterial({ color: 0xb8461a, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
  const teaGeo = new THREE.CylinderGeometry(0.026, 0.02, 0.075, 10);
  for (const dx of [-0.28, 0.28]) { const m = new THREE.Mesh(teaGeo, teaMat); m.position.set(28.5 + dx, 0.8, -41.9); g.add(m); }

  /* ---------- ayakta bekleyenler / görevliler (Idle döngüsü + arada konuşma jesti) ---------- */
  const stand = (kind, col, x, z, ry, talk = 0, scarf = false) => {
    const h = add(kind, col, x, z, ry); h.play('Idle', 0); if (h.mixer) h.mixer.update(Math.random() * 3);
    if (scarf) headscarf(h, pick(scarfMats), scarfGeo);
    statics.push({ p: h.root.position, r: 0.3 });
    const e = { h, kind: 'stand', talk, ph: Math.random() * 10 }; entries.push(e); gesture(h); return e;
  };
  // danışma bankosu önünde sıra
  stand('ped', null, -31.8, -45.15, Math.PI, 1);
  stand('ped_f', null, -29.4, -44.9, Math.PI + 0.25, 0, true);
  // içecek otomatında seçim yapan
  stand('ped', null, -48.8, -66.3, Math.PI, 0);

  /* ---------- vezne / hasta kabul (lobi kuzey duvarı, asansörlerle eczane arası) ---------- */
  const z0 = HOSP.z0;
  const deskM = M(0x23323c, { roughness: 0.35, metalness: 0.3 });
  const vez = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.1, 0.7), deskM); vez.position.set(14, 0.55, z0 + 1.35); g.add(vez); W.addBox(10.7, 17.3, z0 + 1.0, z0 + 1.7, 1.1, 0, 'int');
  const glassV = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 0.8), new THREE.MeshStandardMaterial({ color: 0xa8d8ee, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
  glassV.position.set(14, 1.5, z0 + 1.35); g.add(glassV);
  ctx.sign('VEZNE · HASTA KABUL', '#19f0ff', 14, 3.05, z0 + 0.12, 6.4, 0.8, 0, 'Lütfen sıranızı bekleyiniz');
  stand('ped', C.clerk(), 12.4, z0 + 0.5, 0, 1);
  stand('ped_f', C.clerk(), 15.6, z0 + 0.5, 0, 0);
  stand('ped', null, 12.4, z0 + 2.3, Math.PI, 1);
  // kafeterya kasası
  stand('ped', C.tea(), 29.0, -46.85, 0, 0);

  /* ---------- tabelalar ve panolar ---------- */
  const sign2 = (t1, t2, col, x, y, z, w, h) => { ctx.sign(t1, col, x, y, z + 0.02, w, h, 0); ctx.sign(t2, col, x, y, z - 0.02, w, h, Math.PI); };
  sign2('◀ KAN ALMA · RÖNTGEN · VEZNE        ACİL ▶', '◀ ACİL        VEZNE · RÖNTGEN · KAN ALMA ▶', '#ffffff', 24, 3.75, -56, 8, 0.5);
  sign2('HASTA YAKINI BEKLEME ALANI', 'HASTA YAKINI BEKLEME ALANI', '#ffd84a', -45, 3.7, -46.6, 6, 0.5);
  sign2('SARI ALAN', 'SARI ALAN', '#ffd84a', 82, 3.75, -45, 4, 0.6);
  ctx.sign('YEŞİL ALAN · AYAKTAN', '#3bff7a', 82, 3.55, -36.9, 5, 0.6, Math.PI);
  ctx.sign('SAĞLIK ÇALIŞANINA ŞİDDETE SIFIR TOLERANS', '#ff2040', ACIL_X + 0.23, 2.45, -43.2, 4.2, 0.9, Math.PI / 2, 'BEYAZ KOD · 1111');
  ctx.sign('MESCİT · EMZİRME ODASI', '#3bff7a', ACIL_X - 0.23, 2.6, -60, 3.6, 0.6, -Math.PI / 2, '-1. KAT · ASANSÖRLE');

  // danışma üstünde sıra numaratörü
  let qNo = 46, qT = 0, qBlink = 0;
  const qTex = canvasTex(512, 224, () => {});
  const drawQ = () => {
    const c = qTex.image.getContext('2d'), w = 512, h = 224;
    c.fillStyle = '#0d1a2b'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d4f91'; c.fillRect(0, 0, w, 62); c.fillStyle = '#ffffff'; c.font = '700 30px Arial'; c.fillText('SIRADAKİ NUMARA', 22, 44);
    c.fillStyle = '#ff3b30'; c.font = '800 96px Arial'; c.fillText('A-' + String(qNo).padStart(3, '0'), 22, 150);
    c.fillStyle = '#e8edf2'; c.font = '600 28px Arial'; c.fillText('➜  ' + (1 + (qNo % 3)) + ' NOLU BANKO', 22, 202);
    qTex.needsUpdate = true;
  };
  drawQ();
  const qMat = new THREE.MeshBasicMaterial({ map: qTex, toneMapped: false, color: new THREE.Color(0.95, 0.95, 0.95) });
  const qScr = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.96), qMat); qScr.position.set(-26.5, 2.35, -47.26); g.add(qScr);
  const qBack = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.06, 0.05), blk); qBack.position.set(-26.5, 2.35, -47.3); g.add(qBack);
  const qPole = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.05), blk); qPole.position.set(-26.5, 1.3, -47.3); g.add(qPole);

  /* ---------- yürüyenler ---------- */
  // path: yalnız açık koridor noktaları (sütun, koltuk, banko ve poliklinik odasından uzak); ileri-geri gidilir
  const P = (x, z) => new V(x, 0, z);
  const walker = (h, path, o = {}) => {
    const e = Object.assign({ h, kind: 'walk', path, i: 1, dir: 1, sp: 1.3, anim: 1, state: 'walk', gap: [9, 16], dur: [3.5, 6], endWait: [1.5, 3], yaw: 0, panic: 0 }, o);
    h.root.position.copy(path[0]); e.timer = rnd(e.gap[0], e.gap[1]); e.yaw = Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z); h.root.rotation.y = e.yaw;
    h.play('Walk', 0); statics.push({ p: h.root.position, r: 0.3 }); entries.push(e); gesture(h);
    if (e.partner) { const L = e.lat; e.partner.root.position.copy(path[0]).add(L); e.partner.root.rotation.y = e.yaw; e.partner.play('Walk', 0); statics.push({ p: e.partner.root.position, r: 0.3 }); gesture(e.partner); }
    return e;
  };
  // lobi: doktor + hemşire, konuşarak yürür, durur, birbirine döner
  { const a = add('doctor', null, 0, 0, 0), b = add('ped_f', C.nurse(), 0, 0, 0);
    walker(a, [P(-18, -48.75), P(20.5, -48.75)], { partner: b, lat: new V(0, 0, 0.9), sp: 1.15, anim: 0.85, gap: [7, 12], dur: [4, 7] }); }
  // ACİL sarı alan: doktor + hemşire
  { const a = add('doctor', null, 0, 0, 0), b = add('ped', C.nurse2(), 0, 0, 0);
    walker(a, [P(74.5, -43.45), P(88, -43.45)], { partner: b, lat: new V(0, 0, 0.9), sp: 1.1, anim: 0.8, gap: [6, 10], dur: [4, 8] }); }
  // çaycı: tepside çay bardakları, kafeteryadan bekleme koltuklarına
  const tray = new THREE.Group();
  { const tm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.015, 18), steel); tray.add(tm);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, m = new THREE.Mesh(teaGeo, teaMat); m.position.set(Math.cos(a) * 0.12, 0.045, Math.sin(a) * 0.12); tray.add(m); }
    const h = add('ped', C.tea(), 0, 0, 0); h.root.add(tray);
    walker(h, [P(21, -46.6), P(-20, -46.6)], { sp: 1.05, anim: 0.8, gap: [8, 14], dur: [2.5, 4], role: 'tray' }); }
  // tekerlekli sandalye iten görevli (önde hasta önlüklü yaşlı)
  const wc = new THREE.Group(); g.add(wc);
  { const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), blk); seat.position.y = 0.5; wc.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.45, 0.04), blk); back.position.set(0, 0.75, -0.22); wc.add(back);
    const hdl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), steel); hdl.position.set(0, 0.98, -0.3); wc.add(hdl);
    for (const sx of [-0.28, 0.28]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 6, 20), steel); w.rotation.y = Math.PI / 2; w.position.set(sx, 0.3, -0.05); wc.add(w); }
    const pat = add('ped', C.gown(), 0, 0, 0); seatHuman(pat, 0, 0.5, 0, 0); const off = pat.root.position.clone(); pat.root.updateMatrixWorld(true); seatedArms(pat, 'rest');
    const h = add('ped', C.porter(), 0, 0, 0);
    const wcP = new V(); statics.push({ p: wcP, r: 0.42 });
    const ride = { h: pat, kind: 'ride' }; entries.push(ride);
    walker(h, [P(-10, -55.3), P(30, -55.3)], { sp: 0.85, anim: 0.7, gap: [12, 20], dur: [3, 5], endWait: [2, 4], role: 'push', wc, ride,
      follow(e) { const p = e.h.root.position, ry = e.yaw; wc.position.set(p.x + Math.sin(ry) * 0.85, 0, p.z + Math.cos(ry) * 0.85); wc.rotation.y = ry; wcP.copy(wc.position);
        if (!ride.nh || !ride.nh.down) { _t.copy(off).applyAxisAngle(_u.set(0, 1, 0), ry); pat.root.position.set(wc.position.x + _t.x, off.y, wc.position.z + _t.z); pat.root.rotation.y = ry; } } }); }
  // temizlik görevlisi: paspas arabası önünde, arada durup paspas yapar, "ISLAK ZEMİN" levhası koyar
  const cart = new THREE.Group(); g.add(cart);
  const wet = new THREE.Group(); g.add(wet);
  { const cb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.42), yel); cb.position.y = 0.33; cart.add(cb);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.8), grey); fr.position.set(0, 0.1, -0.1); cart.add(fr);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.6, 0.3), M(0x2a6fb0, { roughness: 0.85 })); bag.position.set(0, 0.45, -0.38); cart.add(bag);
    const wTex = canvasTex(128, 160, (c, w, h) => { c.fillStyle = '#f2c21a'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '800 22px Arial'; c.textAlign = 'center'; c.fillText('DİKKAT', w / 2, 40); c.fillText('ISLAK', w / 2, 96); c.fillText('ZEMİN', w / 2, 126);
      c.beginPath(); c.moveTo(w / 2, 50); c.lineTo(w / 2 - 14, 72); c.lineTo(w / 2 + 14, 72); c.closePath(); c.stroke(); });
    const wm = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.5, side: THREE.DoubleSide });
    for (const s of [1, -1]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.6), wm); pl.position.set(0, 0.3, s * 0.09); pl.rotation.x = s * 0.3; wet.add(pl); }
    wet.visible = false;
    const mop = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.25, 6), steel); g.add(mop);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.12), M(0xdedede, { roughness: 0.95 })); g.add(head);
    const h = add('ped', C.clean(), 0, 0, 0);
    const cartP = new V(); statics.push({ p: cartP, r: 0.4 });
    walker(h, [P(50, -58.4), P(84, -58.4)], { sp: 0.7, anim: 0.6, gap: [6, 11], dur: [5, 9], role: 'mop', mop, mopHead: head,
      follow(e, t) { const p = e.h.root.position, ry = e.yaw, s = Math.sin(ry), c = Math.cos(ry);
        if (e.state === 'walk' || e.state === 'end') { cart.position.set(p.x + s * 0.95, 0, p.z + c * 0.95); cart.rotation.y = ry; cartP.copy(cart.position); }
        const sw = e.state === 'stop' ? Math.sin(t * 2.6) * 0.35 : 0;
        const fx = p.x + s * 0.55 + c * (0.32 + sw), fz = p.z + c * 0.55 - s * (0.32 + sw);
        e.mopFoot = _c.set(fx, 0.04, fz).clone();
        head.position.copy(e.mopFoot); head.rotation.y = ry;
        const tx = p.x + s * 0.28 + c * 0.12, tz = p.z + c * 0.28 - s * 0.12;
        _d.set(tx - fx, 1.15, tz - fz); const L = _d.length(); mop.position.set((tx + fx) / 2, 0.04 + 0.575, (tz + fz) / 2); mop.quaternion.setFromUnitVectors(_u.set(0, 1, 0), _d.normalize()); mop.scale.y = L / 1.25;
        e.mopTop = new V(tx, 1.19, tz); } }); }

  /* ---------- konuşma / taşıma jestleri (mixer sonrası IK) ---------- */
  const _h0 = new V(), _g1 = new V(), _g2 = new V();
  function gesture(h) {
    const r = rig(h); if (!r) return;
    h._talk = 0; h._tw = 0;
    h.post = () => {
      const e = h._e; if (!e) return;
      if (h._tw < 0.01 && !e.role) return;
      frame(h, r); poles(0.6, 0.7, 0.45);
      if (e.role === 'tray') {
        _g1.copy(_neck).addScaledVector(_fw, 0.36); _g1.y -= 0.36;
        tray.position.copy(h.root.worldToLocal(_g1.clone().setY(_g1.y + 0.04)));
        solveArm(r.uL, r.fL, r.hL, _g2.copy(_g1).addScaledVector(_side, 0.17).addScaledVector(_fw, -0.04), _pL);
        solveArm(r.uR, r.fR, r.hR, _g2.copy(_g1).addScaledVector(_side, -0.17).addScaledVector(_fw, -0.04), _pR);
        return;
      }
      if (e.role === 'push' && e.wc) {
        e.wc.updateMatrixWorld(true);
        solveArm(r.uL, r.fL, r.hL, _g2.set(0.22, 0.98, -0.3).applyMatrix4(e.wc.matrixWorld).addScaledVector(_side, 0.05), _pL);
        solveArm(r.uR, r.fR, r.hR, _g2.set(-0.22, 0.98, -0.3).applyMatrix4(e.wc.matrixWorld).addScaledVector(_side, -0.05), _pR);
        return;
      }
      if (e.role === 'mop' && e.mopTop) {
        solveArm(r.uR, r.fR, r.hR, e.mopTop, _pR);
        _g2.copy(e.mopTop).lerp(e.mopFoot, 0.3);
        solveArm(r.uL, r.fL, r.hL, _g2, _pL);
        return;
      }
      const k = h._tw, tt = G.t + (h._ph || 0);
      r.hR.getWorldPosition(_h0);
      _g1.copy(_neck).addScaledVector(_fw, 0.3 + 0.06 * Math.sin(tt * 2.1)).addScaledVector(_side, -0.2 + 0.07 * Math.sin(tt * 3.3));
      _g1.y -= 0.32 - 0.08 * Math.sin(tt * 2.7);
      solveArm(r.uR, r.fR, r.hR, _h0.lerp(_g1, k), _pR);
      if (r.head) r.head.rotateX(0.06 * Math.sin(tt * 1.9) * k);
    };
  }

  /* ---------- kayıt: vurulabilir + oyuncu içlerinden geçemez + panik ---------- */
  for (const e of entries) e.h._e = e;
  for (const e of entries) if (e.partner) { e.partner._e = { kind: 'partner' }; e.pE = e.partner._e; }
  const nhOf = new Map();
  for (const h of humans) { const nh = { h, hp: 45, down: false, fall: 0, fd: 1 }; G.hospNPCs.push(nh); nhOf.set(h, nh); h._ph = Math.random() * 10; }
  for (const e of entries) { e.nh = nhOf.get(e.h); if (e.partner) e.pnh = nhOf.get(e.partner); }
  G.staticNPCs = (G.staticNPCs || []).concat(statics);
  const cull = G.hospNPCs.slice();
  const prevPanic = G.hospPanic;
  G.hospPanic = (pos) => {
    if (prevPanic) prevPanic(pos);
    for (const e of entries) {
      if (e.kind !== 'walk' || e.h.root.position.distanceTo(pos) > 45) continue;
      e.panic = 7 + Math.random() * 5; e.state = 'walk';
      const tg = e.path[e.i], cur = e.h.root.position;
      if (tg.distanceTo(pos) < cur.distanceTo(pos)) { e.dir *= -1; e.i = Math.max(0, Math.min(e.path.length - 1, e.i + e.dir)); }
    }
    // oturanlar: ayağa fırlar, tehlikenin ters yönüne koşar
    for (const e of entries) {
      if (e.kind !== 'sit' || !e.seat || (e.nh && e.nh.down)) continue;
      const sp0 = e.flee ? e.h.root.position : new V(e.seat.x, 0, e.seat.z);
      if (sp0.distanceTo(pos) > 30) continue;
      if (!e.flee) {   // kalk: oturma pozundan ayakta koşuya
        e.h.root.position.set(e.seat.x, 0, e.seat.z); for (const pr of e.props) pr.visible = false;
        e.h.play('Run', 0.15); e.flee = { st: 'run', t: 0, delay: Math.random() * 0.6 };
      }
      const f = e.flee, cur = e.h.root.position; f.st = 'run'; f.t = 0; f.dur = 6 + Math.random() * 4;
      const a = Math.atan2(cur.x - pos.x, cur.z - pos.z) + (Math.random() - 0.5) * 0.9; f.dx = Math.sin(a); f.dz = Math.cos(a);
    }
  };
  // kaçan oturan: koş → sinip bekle → sakinleşince yerine dön, otur
  const _fp = new V();
  function fleeStep(e, dt) {
    const f = e.flee, h = e.h, p = h.root.position; f.t += dt;
    if (f.delay > 0) { f.delay -= dt; h.update(dt); return; }   // herkes aynı anda fırlamasın
    let moving = false;
    if (f.st === 'run' || f.st === 'back') {
      let dx = f.dx, dz = f.dz, spd = f.st === 'run' ? 3.6 : 1.3;
      if (f.st === 'back') { dx = e.seat.x - p.x; dz = e.seat.z - p.z; const d = Math.hypot(dx, dz); if (d < 0.25) {   // yerine oturdu
          seatHuman(h, e.seat.x, e.seat.y, e.seat.z, e.seat.ry); h.root.updateMatrixWorld(true); seatedArms(h, e.seat.role); for (const pr of e.props) pr.visible = true;
          if (e.st) e.st.p.set(e.seat.x, 0, e.seat.z); e.flee = null; return; }
        dx /= d; dz /= d; if (f.t > 20) { p.set(e.seat.x, 0, e.seat.z); return; } }   // takıldıysa yerine al
      _fp.set(p.x + dx * spd * dt, 0, p.z + dz * spd * dt);
      const hit = G.world.collideCircle(_fp, 0.32, 0);
      if (hit && f.st === 'run') {   // duvar/cam: duvar boyunca kaç (hep aynı yöne), biraz da duvardan uzaklaş
        if (hit.nx != null) { f.side = f.side || (Math.random() < 0.5 ? 1 : -1); let tx = -hit.nz, tz = hit.nx; const dp = tx * f.dx + tz * f.dz; const sg = Math.abs(dp) > 0.15 ? Math.sign(dp) : f.side; tx *= sg; tz *= sg; tx += hit.nx * 0.45; tz += hit.nz * 0.45;   // önceki yöne en yakın teğet: dar aralıkta ileri-geri titremesin
 const l = Math.hypot(tx, tz) || 1; f.dx = tx / l; f.dz = tz / l; }
        else { const a = Math.atan2(f.dx, f.dz) + (Math.random() < 0.5 ? 1 : -1) * (0.9 + Math.random() * 0.8); f.dx = Math.sin(a); f.dz = Math.cos(a); } }
      p.x = _fp.x; p.z = _fp.z; p.y = 0; moving = true;
      const want = Math.atan2(dx, dz), da = Math.atan2(Math.sin(want - h.root.rotation.y), Math.cos(want - h.root.rotation.y)); h.root.rotation.y += da * Math.min(1, dt * 8);
      if (f.st === 'run' && f.t > f.dur) { f.st = 'hide'; f.t = 0; f.dur = 14 + Math.random() * 10; }
    } else if (f.st === 'hide' && f.t > f.dur) { f.st = 'back'; f.t = 0; }
    if (e.st) e.st.p.set(p.x, 0, p.z);
    const anim = moving ? (f.st === 'run' ? 'Run' : 'Walk') : 'Idle';
    if (h.anim !== anim) h.play(anim, 0.25);
    h.update(dt);
  }

  /* ---------- güncelleme ---------- */
  const frus = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(new V(), 1.3);
  const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  let farHidden = false;
  const visible = (p, cam) => {
    const dx = p.x - cam.x, dz = p.z - cam.z;
    if (dx * dx + dz * dz > 60 * 60) return false;
    const ci = cam.x > ACIL_X, pi = p.x > ACIL_X;
    if (ci !== pi && Math.abs(cam.z) > 0 && cam.z < HOSP.z1 && cam.x > HOSP.x0 && cam.x < HOSP.x1) {
      const k = (ACIL_X - cam.x) / (p.x - cam.x), zc = cam.z + k * dz;
      if (zc < -56.3 || zc > -45.7) return false;
    }
    sph.center.set(p.x, p.y + 1, p.z); return frus.intersectsSphere(sph);
  };
  function step(e, dt, t, P) {
    const h = e.h, p = h.root.position;
    if (e.nh.down) { if (e.partner && !e.pnh.down) { e.partner.play('Idle', 0.3); e.partner._tw = 0; } return; }
    const pDown = e.partner && e.pnh.down;
    if (e.panic > 0) e.panic -= dt;
    const panic = e.panic > 0;
    let moving = false;
    if (e.state === 'walk') {
      const tg = e.path[e.i], dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.15) {
        if (e.i + e.dir < 0 || e.i + e.dir >= e.path.length) { e.dir *= -1; e.state = 'end'; e.timer = panic ? 0.2 : rnd(e.endWait[0], e.endWait[1]); }
        e.i += e.dir;
      } else {
        const want = Math.atan2(dx, dz), da = angTo(e.yaw, want);
        e.yaw += da * Math.min(1, dt * (panic ? 9 : 4));
        const ox = P.x - p.x, oz = P.z - p.z, fwd = ox * Math.sin(e.yaw) + oz * Math.cos(e.yaw);
        const blocked = !panic && fwd > 0 && fwd < 1.6 && Math.hypot(ox, oz) < 1.7;
        if (Math.abs(da) < 0.5 && !blocked) {
          const s = Math.min(d, e.sp * (panic ? 2.6 : 1) * dt);
          p.x += dx / d * s; p.z += dz / d * s; W.collideCircle(p, 0.28, 0); moving = true;
        }
        if (!panic) { e.timer -= dt; if (e.timer <= 0) { e.state = 'stop'; e.timer = rnd(e.dur[0], e.dur[1]); e.speakT = 0; e.speakA = Math.random() < 0.5; } }
      }
    } else {
      e.timer -= dt;
      if (e.state === 'end') { const tg = e.path[e.i], da = angTo(e.yaw, Math.atan2(tg.x - p.x, tg.z - p.z)); e.yaw += da * Math.min(1, dt * 3); }
      if (e.timer <= 0) { e.state = 'walk'; e.timer = rnd(e.gap[0], e.gap[1]); }
    }
    h.root.rotation.y = e.yaw;
    const turning = e.state === 'end';
    h.play(moving ? (panic ? 'Run' : 'Walk') : 'Idle', 0.3, moving && !panic ? e.anim : 1);
    if (e.partner && !pDown) {
      const q = e.partner.root.position;
      if (e.state === 'walk') { q.x += (p.x + e.lat.x - q.x) * Math.min(1, dt * 6); q.z += (p.z + e.lat.z - q.z) * Math.min(1, dt * 6); W.collideCircle(q, 0.28, 0); }
      let pyaw = e.yaw;
      if (e.state === 'stop') {
        const fa = Math.atan2(q.x - p.x, q.z - p.z);
        e.yaw += angTo(e.yaw, fa) * Math.min(1, dt * 3); h.root.rotation.y = e.yaw;
        pyaw = e.partner.root.rotation.y + angTo(e.partner.root.rotation.y, fa + Math.PI) * Math.min(1, dt * 3);
        e.speakT -= dt; if (e.speakT <= 0) { e.speakT = rnd(1.8, 3.4); e.speakA = !e.speakA; }
      } else if (turning) pyaw = e.partner.root.rotation.y + angTo(e.partner.root.rotation.y, e.yaw) * Math.min(1, dt * 3);
      e.partner.root.rotation.y = pyaw;
      e.partner.play(moving ? (panic ? 'Run' : 'Walk') : 'Idle', 0.3, moving && !panic ? e.anim : 1);
      const talking = e.state === 'stop';
      h._tw += ((talking && e.speakA ? 1 : 0) - h._tw) * Math.min(1, dt * 3);
      e.partner._tw += ((talking && !e.speakA ? 1 : 0) - e.partner._tw) * Math.min(1, dt * 3);
    }
    if (e.role === 'mop') { if (e.state !== 'stop') e.placed = false; else if (!e.placed) { e.placed = true; wet.position.set(p.x - Math.cos(e.yaw) * 0.9, 0, p.z + Math.sin(e.yaw) * 0.9); wet.rotation.y = e.yaw; wet.visible = true; } }
    if (e.follow) e.follow(e, t);
  }
  return {
    humans,
    update(dt, t, cam, dCam) {
      if (dCam > 140) { if (!farHidden) { for (const nh of cull) nh.h.model.visible = false; farHidden = true; } return; }
      farHidden = false;
      G.camera.updateMatrixWorld(); pm.multiplyMatrices(G.camera.projectionMatrix, G.camera.matrixWorldInverse); frus.setFromProjectionMatrix(pm);
      for (const nh of cull) nh.h.model.visible = visible(nh.h.root.position, cam);
      const P = G.player.pos;
      for (const e of entries) {
        const h = e.h, p = h.root.position;
        if (Math.abs(p.x - P.x) > 60 || Math.abs(p.z - P.z) > 60) continue;
        if (e.kind === 'walk') step(e, dt, t, P);
        else if (e.kind === 'stand' && !e.nh.down) {
          if (e.talk) { const on = e.pairT ? (Math.sin(t * 0.45 + (e.speak ? 0 : Math.PI)) > 0) : Math.sin(t * 0.5 + e.ph) > 0.2; h._tw += ((on ? 1 : 0) - h._tw) * Math.min(1, dt * 2.5); }
        }
        if (e.kind === 'sit' && e.flee && !e.nh.down) { fleeStep(e, dt); continue; }
        if (e.kind === 'sit' || e.kind === 'ride') continue;
        if (h.model.visible) h.update(dt);
        if (e.partner && e.partner.model.visible) e.partner.update(dt);
      }
      // sıra numaratörü
      qT += dt; if (qT > 14) { qT = 0; qNo = qNo >= 199 ? 1 : qNo + 1; drawQ(); qBlink = 1.6; G.audio && G.audio.beep && Math.hypot(P.x + 26.5, P.z + 47) < 18 && G.audio.beep(880, 0.08, 0.02); }
      if (qBlink > 0) { qBlink -= dt; const v = Math.floor(qBlink * 5) % 2 ? 1.3 : 0.85; qMat.color.setScalar(qBlink > 0 ? v : 0.95); }
    },
  };
}
