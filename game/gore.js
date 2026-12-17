// Yaralanma: vurulan bölge (baş/gövde/kol/bacak), yön bağımlı kan, yerde kan izi ve göl, vücutta yara izi,
// uzuv kopması (kemik ölçeği + fırlayan parça + kanayan güdük), iç organ parçaları; araçlarda kurşun deliği,
// cam çatlağı, lastik patlaması, motor/depo isabeti, sürücünün vurulması.
import * as THREE from 'three';
import { bulletHole } from './cardamage.js';

const R = Math.random;
const UP = new THREE.Vector3(0, 1, 0);

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); }
const splatTex = () => canvasTex(128, 128, (g) => {
  g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, 128, 128);
  const blob = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(95,4,8,${a})`); gr.addColorStop(0.7, `rgba(70,2,6,${a * 0.9})`); gr.addColorStop(1, 'rgba(60,0,4,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  blob(64, 64, 34, 1); for (let i = 0; i < 14; i++) { const a = R() * 6.28, d = 20 + R() * 36; blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 3 + R() * 9, 0.95); }
});
const holeTex = () => canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(5,5,5,1)'); gr.addColorStop(0.22, 'rgba(10,10,10,1)'); gr.addColorStop(0.3, 'rgba(170,170,175,0.95)'); gr.addColorStop(0.45, 'rgba(60,55,50,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const crackTex = () => canvasTex(128, 128, (g) => {
  g.strokeStyle = 'rgba(235,245,255,0.9)'; g.lineWidth = 1.2;
  for (let i = 0; i < 14; i++) { let x = 64, y = 64, a = R() * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (R() - 0.5) * 0.6; x += Math.cos(a) * 10; y += Math.sin(a) * 10; g.lineTo(x, y); } g.stroke(); }
  for (let r = 10; r < 50; r += 12) { g.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.28, rr = r + (R() - 0.5) * 6; g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; }
  g.fillStyle = 'rgba(20,20,20,1)'; g.beginPath(); g.arc(64, 64, 3, 0, 7); g.fill();
});

// kemik adı → parça; ölçeklenecek kemik, güdük yeri
const PARTS = {
  head: { bone: 'head', cap: 'neck', hp: 45 },
  armL: { bone: 'forearm.L', up: 'upperarm.L', hp: 30 }, armR: { bone: 'forearm.R', up: 'upperarm.R', hp: 30 },
  legL: { bone: 'shin.L', up: 'thigh.L', hp: 36 }, legR: { bone: 'shin.R', up: 'thigh.R', hp: 36 },
  torso: { hp: 80 },
};
const MULT = { head: 4, torso: 1.15, armL: 0.6, armR: 0.6, legL: 0.7, legR: 0.7 };

export function createGore(G) {
  const fx = G.fx, scene = G.scene;
  const bloodM = new THREE.MeshStandardMaterial({ map: splatTex(), transparent: true, depthWrite: false, roughness: 0.15, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, color: 0xffffff });
  const splatG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const decals = []; const MAXD = 90;
  const pools = [];
  const flesh = new THREE.MeshStandardMaterial({ color: 0x7a0f12, roughness: 0.35, metalness: 0 });
  const raw = new THREE.MeshStandardMaterial({ color: 0x9c2a2a, roughness: 0.3, metalness: 0, emissive: 0x200000 });
  const organ = new THREE.MeshStandardMaterial({ color: 0xc46a6a, roughness: 0.25, metalness: 0 });
  const boneM = new THREE.MeshStandardMaterial({ color: 0xe9e0cc, roughness: 0.5 });
  const woundM = new THREE.MeshStandardMaterial({ color: 0x3a0204, roughness: 0.2 });
  const woundG = new THREE.SphereGeometry(0.022, 8, 6);
  const holeM = new THREE.MeshBasicMaterial({ map: holeTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const crackM = new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const holeG = new THREE.PlaneGeometry(0.07, 0.07), crackG = new THREE.PlaneGeometry(0.42, 0.42);
  const bloodWallM = new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    for (let i = 0; i < 26; i++) { const r = i === 0 ? 26 : 2 + Math.random() * 9, a = Math.random() * 6.28, d = i === 0 ? 0 : 14 + Math.random() * 46; x.fillStyle = `rgba(${90 + Math.random() * 40},4,8,${0.75 + Math.random() * 0.25})`; x.beginPath(); x.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r, 0, 6.28); x.fill(); }
    for (let i = 0; i < 5; i++) { const xx = 44 + Math.random() * 40; x.fillStyle = 'rgba(100,4,8,0.8)'; x.fillRect(xx, 64, 2.5, 30 + Math.random() * 30); }   // akan damlalar
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const wallSplatG = new THREE.PlaneGeometry(0.9, 0.9);
  const chunks = []; const MAXC = 36; const wallDecals = [];
  const glassBitsM = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const stumps = [];
  const rc = new THREE.Raycaster();

  // mermi çıkış deliği: arkadaki duvara/zemine dikey kan sıçrantısı
  const wallBloodG = new THREE.PlaneGeometry(1, 1), wallBlood = [];
  function exitSplat(pt, dir, k = 1) {
    const o = pt.clone().addScaledVector(dir, 0.35), dd = dir.clone().normalize();
    const t = G.world.raycast(o, dd, 3.2), b = G.world.rayBox && G.world.rayBox();
    if (t < 3.2 && b) {
      const hp = o.clone().addScaledVector(dd, t), n = new THREE.Vector3(), e = 0.03;
      if (Math.abs(hp.x - b.x0) < e) n.set(-1, 0, 0); else if (Math.abs(hp.x - b.x1) < e) n.set(1, 0, 0); else if (Math.abs(hp.z - b.z0) < e) n.set(0, 0, -1); else if (Math.abs(hp.z - b.z1) < e) n.set(0, 0, 1); else n.set(-dd.x, 0, -dd.z).normalize();
      const m = new THREE.Mesh(wallBloodG, bloodM); m.renderOrder = 1;
      m.position.copy(hp).addScaledVector(n, 0.012); m.lookAt(hp.clone().add(n)); m.rotateZ(R() * 6.28);
      const s = (0.35 + R() * 0.4) * k * (1 - t / 4.5); m.scale.set(s, s * (1.1 + R() * 0.6), 1);
      scene.add(m); wallBlood.push(m); if (wallBlood.length > 40) scene.remove(wallBlood.shift());
      // akıntı: duvardan aşağı süzülen ince iz
      if (hp.y > 0.6 && R() < 0.6) { const dr = new THREE.Mesh(wallBloodG, bloodM); dr.position.copy(m.position).addScaledVector(n, 0.001); dr.position.y -= s * 0.6; dr.quaternion.copy(m.quaternion); dr.rotation.z = 0; dr.lookAt(dr.position.clone().add(n)); dr.scale.set(0.05 + R() * 0.04, s * 1.4, 1); scene.add(dr); wallBlood.push(dr); }
      if (hp.y < 0.15) splat(hp.x, hp.z, s);
    } else { const dist = 1.2 + R() * 1.6 * k; splat(pt.x + dd.x * dist, pt.z + dd.z * dist, (0.25 + R() * 0.35) * k); }
    // çıkış tarafında ince kan buğusu
    for (let i = 0; i < 10 * k; i++) { const s = 3 + R() * 5; fx.emitN({ x: o.x, y: o.y, z: o.z, vx: dd.x * s + (R() - 0.5) * 1.5, vy: dd.y * s + R() * 1.2, vz: dd.z * s + (R() - 0.5) * 1.5, max: 0.5 + R() * 0.3, size: 0.025 + R() * 0.03, r: 0.42, g: 0.01, b: 0.02, grav: 9.8 }); }
  }
  function splat(x, z, s, y = 0.03) {
    let d;
    if (decals.length >= MAXD) { d = decals.shift(); } else { d = new THREE.Mesh(splatG, bloodM); d.renderOrder = 1; d.receiveShadow = true; scene.add(d); }
    d.material = bloodM;
    d.position.set(x, y + decals.length * 0.00005, z); d.rotation.y = R() * 6.28; d.scale.setScalar(s); decals.push(d);
    return d;
  }
  function spray(p, dir, k = 1, back = true) {
    for (let i = 0; i < 22 * k; i++) { const s = 2 + R() * 5; fx.emitN({ x: p.x, y: p.y, z: p.z, vx: dir.x * s + (R() - 0.5) * 2, vy: dir.y * s + R() * 2, vz: dir.z * s + (R() - 0.5) * 2, max: 0.7 + R() * 0.4, size: 0.04 + R() * 0.07, r: 0.42, g: 0.01, b: 0.03, grav: 9.8, drag: 0.6 }); }
    if (back) for (let i = 0; i < 8 * k; i++) fx.emitN({ x: p.x, y: p.y, z: p.z, vx: -dir.x * 1.5 + (R() - 0.5), vy: R() * 1.5, vz: -dir.z * 1.5 + (R() - 0.5), max: 0.4, size: 0.05, r: 0.5, g: 0.02, b: 0.03, grav: 9 });
    fx.emitN({ x: p.x, y: p.y, z: p.z, vx: dir.x, vy: 0.2, vz: dir.z, max: 0.5, size: 0.35, grow: 1.2, r: 0.35, g: 0.0, b: 0.02, a: 0.5, drag: 2 });   // kan buğusu
    // arkadaki duvara sıçrayan kan (2.5 m içinde duvar varsa)
    if (k >= 0.6 && G.world.raycast && Math.abs(dir.y) < 0.6) {
      const dh = new THREE.Vector3(dir.x, 0, dir.z).normalize(), t = G.world.raycast(p, dh, 2.6);
      if (t < 2.5) { const wp = p.clone().addScaledVector(dh, t - 0.012); const dm = new THREE.Mesh(wallSplatG, bloodWallM); dm.position.copy(wp); dm.lookAt(wp.clone().sub(dh)); dm.rotateZ(R() * 6.28); dm.scale.setScalar((0.5 + R() * 0.6) * Math.min(1.6, k)); scene.add(dm); wallDecals.push(dm); if (wallDecals.length > 60) scene.remove(wallDecals.shift()); }
    }
    // yere düşen damlalar
    const dist = 0.6 + R() * 1.6 * k;
    splat(p.x + dir.x * dist, p.z + dir.z * dist, 0.35 + R() * 0.45 * k);
    if (k > 0.8) splat(p.x + dir.x * dist * 1.8 + (R() - 0.5), p.z + dir.z * dist * 1.8 + (R() - 0.5), 0.2 + R() * 0.3);
  }
  // vücut üstünde ışın: kafa/gövde/kol/bacak
  function rayPed(o, d, maxT, p, alive = false) {
    // dikey kapsül (y 0.05..1.82) ile en yakın yaklaşım
    // gerçek ışın–silindir kesişimi (açılı/yukarıdan atışlarda da isabet eder); her bölge kendi yükseklik bandında
    const ox = o.x - p.pos.x, oz = o.z - p.pos.z, base = p.root ? p.root.position.y : 0;
    const a = d.x * d.x + d.z * d.z;
    const lying = (p.dead && !alive) || (p.thrown && p.thrown.land) || p.lying;
    const bands = lying ? [[0, 0.5, 0.95, 'torso']]
      : [[1.52, 1.86, 0.16, 'head'], [0.9, 1.52, 0.33, 'torso'], [0.02, 0.9, 0.24, 'leg']];
    let best = null;
    for (const [y0b, y1b, rad, kind] of bands) {
      const y0 = base + y0b, y1 = base + y1b;
      let t0 = 0, t1 = maxT;
      if (a > 1e-8) {
        const b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - rad * rad, disc = b * b - a * c; if (disc < 0) continue;
        const sq = Math.sqrt(disc); t0 = Math.max(t0, (-b - sq) / a); t1 = Math.min(t1, (-b + sq) / a);
      } else if (ox * ox + oz * oz > rad * rad) continue;
      if (Math.abs(d.y) > 1e-6) { let ya = (y0 - o.y) / d.y, yb = (y1 - o.y) / d.y; if (ya > yb) [ya, yb] = [yb, ya]; t0 = Math.max(t0, ya); t1 = Math.min(t1, yb); }
      else if (o.y < y0 || o.y > y1) continue;
      if (t0 > t1 || (best && t0 >= best.t)) continue;
      const pt = new THREE.Vector3(o.x + d.x * t0, o.y + d.y * t0, o.z + d.z * t0);
      let part = kind;
      if (kind === 'head' && p.gore && p.gore.cut.head) continue;
      if (kind !== 'head' && !lying) {
        const rx = -Math.cos(p.yaw), rz = Math.sin(p.yaw), side = (pt.x - p.pos.x) * rx + (pt.z - p.pos.z) * rz;
        part = kind === 'leg' ? (side > 0 ? 'legR' : 'legL') : Math.abs(side) > 0.19 ? (side > 0 ? 'armR' : 'armL') : 'torso';
      }
      best = { t: t0, part, point: pt };
    }
    return best;
  }
  function ensure(p) { if (!p.gore) p.gore = { hp: Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, v.hp])), cut: {}, wounds: 0, bleed: 0, limp: 0 }; return p.gore; }
  function nearestBone(p, pt) {
    let best = null, bd = 1e9; const v = new THREE.Vector3();
    for (const n of ['head', 'neck', 'chest', 'spine', 'hips', 'upperarm.L', 'forearm.L', 'upperarm.R', 'forearm.R', 'thigh.L', 'shin.L', 'thigh.R', 'shin.R']) {
      const b = p.h.bone(n); if (!b) continue; b.getWorldPosition(v); const d = v.distanceToSquared(pt); if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
  function wound(p, pt) {
    const g = ensure(p); if (g.wounds > 8) return;
    p.root.updateMatrixWorld(true);
    const b = nearestBone(p, pt); if (!b) return;
    const w = new THREE.Mesh(woundG, woundM); w.scale.set(1, 1, 0.5 + R()); scene.add(w); w.position.copy(pt); b.attach(w); g.wounds++;
  }
  function chunkMesh(kind, col) {
    const g = new THREE.Group();
    const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 });
    if (kind === 'head') {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), M(col.skin)); s.scale.set(0.9, 1.08, 1); g.add(s);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(col.hair)); h.position.y = 0.02; g.add(h);
      const n = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 10), raw); n.position.y = -0.12; g.add(n);
    } else if (kind === 'arm') {
      const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 4, 8), M(col.shirt)); a.position.y = -0.13; g.add(a);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.035), M(col.skin)); hd.position.y = -0.31; g.add(hd);
      const c = new THREE.Mesh(new THREE.CircleGeometry(0.046, 10), raw); c.rotation.x = -Math.PI / 2; c.position.y = 0.0; g.add(c);
      const bn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 6), boneM); bn.position.y = 0.01; g.add(bn);
    } else if (kind === 'leg') {
      const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.34, 4, 8), M(col.pants)); l.position.y = -0.2; g.add(l);
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.25), M(col.shoes || 0x151515)); sh.position.set(0, -0.45, 0.06); g.add(sh);
      const c = new THREE.Mesh(new THREE.CircleGeometry(0.06, 10), raw); c.rotation.x = -Math.PI / 2; g.add(c);
      const bn = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6), boneM); bn.position.y = 0.012; g.add(bn);
    } else if (kind === 'organ') {
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 6 }, () => new THREE.Vector3((R() - 0.5) * 0.18, (R() - 0.5) * 0.08, (R() - 0.5) * 0.18)));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.018 + R() * 0.01, 6), organ));
    } else {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03 + R() * 0.035, 0), R() < 0.25 ? boneM : flesh); m.scale.set(1, 0.6 + R() * 0.6, 1); g.add(m);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function throwChunk(kind, col, at, dir, sp = 5) {
    if (chunks.length >= MAXC) { const c = chunks.shift(); scene.remove(c.m); }
    const m = chunkMesh(kind, col); m.position.copy(at); m.rotation.set(R() * 6, R() * 6, R() * 6); scene.add(m);
    const v = dir.clone().multiplyScalar(sp * (0.6 + R() * 0.6)).add(new THREE.Vector3((R() - 0.5) * 2.5, 2 + R() * 3, (R() - 0.5) * 2.5));
    chunks.push({ m, v, w: new THREE.Vector3((R() - 0.5) * 16, (R() - 0.5) * 16, (R() - 0.5) * 16), t: 0, rest: false, trail: kind !== 'bit' ? 1.5 : 0.4, r: kind === 'leg' ? 0.08 : kind === 'head' ? 0.11 : 0.04 });
  }
  function sever(p, part, dir) {
    const g = ensure(p); if (g.cut[part] || part === 'torso') return false;
    const P = PARTS[part], b = p.h.bone(P.bone); if (!b) return false;
    g.cut[part] = true;
    const at = b.getWorldPosition(new THREE.Vector3());
    const col = p.h.col || { skin: 0xd9a77f, shirt: 0x333333, pants: 0x222222, hair: 0x111111 };
    throwChunk(part === 'head' ? 'head' : part.startsWith('arm') ? 'arm' : 'leg', col, at, dir, part === 'head' ? 6 : 4);
    for (let i = 0; i < 5; i++) throwChunk('bit', col, at, dir, 3);
    // güdük: üst kemiğe kırmızı kapak + birkaç saniye fışkıran kan
    const parent = p.h.bone(P.cap || P.up);
    if (parent) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(part === 'head' ? 0.06 : part.startsWith('leg') ? 0.065 : 0.05, 10, 8), raw);
      cap.position.copy(b.position); parent.add(cap);
      stumps.push({ p, obj: cap, t: 7 });
    }
    spray(at, dir, 1.6);
    G.audio.splat && G.audio.splat(at);
    p.reviveable = false;
    return true;
  }
  function burst(p, at, dir) {    // pompalı yakın mesafe: gövde parçalanması
    const col = p.h.col || {};
    for (let i = 0; i < 4; i++) throwChunk('organ', col, at, dir, 4);
    for (let i = 0; i < 8; i++) throwChunk('bit', col, at, dir, 5);
    spray(at, dir, 2.2); p.reviveable = false;
  }
  // kemik ölçekleri karışımdan sonra uygulanır
  function postFor(p) {
    const g = p.gore;
    p.h.post = () => { for (const k in g.cut) { const b = p.h.bone(PARTS[k].bone); if (b) b.scale.setScalar(0.0001); } if (p.postExtra) p.postExtra(); };
  }

  const gore = {
    rayPed,
    // ışın kişiye isabet etti: hasar, kan, kopma
    hitPed(p, hit, dir, w, dist, byPlayer = true) {
      const g = ensure(p); if (!p.h.post || !p.h.post._g) { postFor(p); p.h.post._g = 1; }
      const part = hit.part, raw = w.dmg;
      if (byPlayer && part === 'head' && !p.dead && w.id !== 'shotgun') { G._hsT = G.t; G.hud.headshot && G.hud.headshot(); if (!G.slowmo || G.slowmo <= 0) G.slowmo = 0.35; }
      const close = Math.max(0, 1 - dist / (w.id === 'shotgun' ? 14 : 40));
      const pdmg = raw * (w.id === 'shotgun' ? 0.6 + close * 1.8 : 1);
      spray(hit.point, dir, w.id === 'shotgun' ? 0.5 + close : 0.7);
      if (w.id !== 'taser' && w.id !== 'fist') exitSplat(hit.point, dir, w.id === 'shotgun' ? 1.3 : w.id === 'rifle' ? 1.2 : part === 'head' ? 1.1 : 0.8);
      wound(p, hit.point);
      g.bleed = Math.min(1, g.bleed + 0.3);
      if (part === 'legL' || part === 'legR') g.limp = 1;
      const wasDead = p.dead;
      if (!wasDead) {
        p.hit(pdmg * MULT[part], G.player.pos, byPlayer, dir);
        if (part === 'head' && p.dead) G.hud.toast && G.stats && (G.stats.heads = (G.stats.heads || 0) + 1);
      }
      g.hp[part] -= pdmg * (wasDead ? 1.3 : 1);
      if (g.hp[part] <= 0 && part !== 'torso') {
        if (sever(p, part, dir) && !p.dead) p.kill(false, byPlayer, dir);
      } else if (part === 'torso' && g.hp.torso <= 0 && w.id === 'shotgun' && close > 0.5 && !g.burst) { g.burst = true; burst(p, hit.point, dir); }
      if (p.dead && !g.pool) { g.pool = true; pools.push({ p, d: splat(p.pos.x, p.pos.z, 0.2, 0.032), s: 0.2, max: 1.1 + R() * 0.8, t: 0 }); }
    },
    explodeBody(p, from) { const d = p.pos.clone().sub(from).setY(0.5).normalize(); ensure(p); if (!p.h.post) postFor(p); for (const k of ['armL', 'legR', 'head'].filter(() => R() < 0.5)) sever(p, k, d); burst(p, p.pos.clone().setY(1), d); },
    splat, spray,
    // araç isabeti: gerçek gövde üzerinde ışın, delik/çatlak izi, bölgeye göre etki
    hitVehicle(v, o, d, maxT, w) {
      rc.set(o, d); rc.far = maxT;
      const hits = rc.intersectObject(v.root, true).filter((h) => h.object.isMesh && h.object.visible && !(h.object.material && h.object.material.blending === THREE.AdditiveBlending) && !h.object.userData.noHit);
      let h = hits[0]; if (!h) return null;
      // içerideki sürücü: ışın kafa/göğüs yakınından (araç içinden) geçiyorsa doğrudan isabet — cam/kapı delinir
      if (v.driver === 'npc' && !v.driverDead && v.npcDriver && v.npcDriver.bone) {
        for (const [bn, rr, kk] of [['head', 0.17, 1], ['chest', 0.24, 0.75], ['spine', 0.22, 0.6]]) {
          const b = v.npcDriver.bone(bn); if (!b) continue;
          const c = b.getWorldPosition(new THREE.Vector3()), t = c.clone().sub(o).dot(d); if (t < 0 || t > maxT) continue;
          const miss = o.clone().addScaledVector(d, t).distanceTo(c);
          if (miss < rr && t < h.distance + 1.6) {
            spray(c, d, bn === 'head' ? 1.0 : 0.6, false); fx.blood && fx.blood(c, 0.35);
            v.driverHp = (v.driverHp == null ? 40 : v.driverHp) - w.dmg * (bn === 'head' ? 3 : 1.3) * kk;
            if (v.driverHp <= 0) gore.killDriver(v, d); else if (v.mode === 'traffic') { v.mode = 'flee'; v.fleeTarget = null; }
            G.hud && G.hud.hitMark && G.hud.hitMark(v.driverDead);
            break;
          }
        }
      }
      // cam, gövde yüzeyiyle çakışık/çok yakın modellenmiş olabilir: 8 cm içindeki camı tercih et
      const isG = (x) => x.object.material && /glass|cam|window/i.test(x.object.material.name || '');
      if (!isG(h)) { const gh = hits.find((x) => isG(x) && x.distance < h.distance + 0.08); if (gh) h = gh; }
      const L = v.toLocal(h.point), ly = h.point.y - v.pos.y, len = v.spec.len, wid = v.spec.wid;
      const nWorld = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : d.clone().negate();
      if (nWorld.dot(d) > 0) nWorld.negate();
      const hm = h.object.material, glass = !!hm && (/glass|cam|window/i.test(hm.name || '') || (hm.transparent && !hm.map && hm.opacity < 0.9));   // plaka/far camı değil
      let zone = glass ? 'glass' : 'body', dmg = w.dmg * 0.14 * Math.sqrt(v.spec.hp / 100);   // tabancayla gövdeye ~28 mermide alev aşaması
      // lastik
      let tire = null;
      for (const [k, wh] of Object.entries(v.wheels)) { const wp = wh.getWorldPosition(new THREE.Vector3()); if (wp.distanceTo(h.point) < v.wheelR + 0.08) tire = k; }
      if (tire) zone = 'tire'; else if (!glass && L.z > len * 0.3 && ly < 1.2) zone = 'engine'; else if (!glass && L.z < -len * 0.25 && ly < 0.9) zone = 'tank';
      const body = v.bodyNode || v.root;
      if (zone !== 'tire' && zone !== 'glass') { bulletHole(v, h, nWorld, w); v.bulletMark && v.bulletMark(h.point, d); }
      if (zone === 'glass') {
        const dm = new THREE.Mesh(crackG, crackM);
        dm.position.copy(h.point).addScaledVector(nWorld, 0.006); dm.lookAt(h.point.clone().add(nWorld)); dm.rotateZ(R() * 6.28);
        dm.scale.setScalar(0.6 + R() * 0.6);
        scene.add(dm); body.attach(dm);
        v._decals = (v._decals || []); v._decals.push(dm); if (v._decals.length > 30) { const x = v._decals.shift(); x.parent && x.parent.remove(x); }
      }
      if (zone === 'glass') {
        // ikinci kurşunda (pompalıda ilkinde) cam tamamen kırılır: parçalar saçılır, çatlak izleri kalkar
        const go = h.object; go.userData.hits = (go.userData.hits || 0) + (w.id === 'shotgun' ? 2 : 1);
        if (go.userData.hits >= 2 && go.visible) {
          go.visible = false;
          for (let i = 0; i < 40; i++) fx.emitA({ x: h.point.x + (R() - 0.5) * 0.8, y: h.point.y + (R() - 0.5) * 0.4, z: h.point.z + (R() - 0.5) * 0.8, vx: d.x * 3 + (R() - 0.5) * 3, vy: R() * 2.5, vz: d.z * 3 + (R() - 0.5) * 3, max: 1.3, size: 0.03 + R() * 0.03, r: 1.2, g: 1.4, b: 1.6, grav: 9.8 });
          v._decals = (v._decals || []).filter((x) => { if (x.geometry === crackG) { x.parent && x.parent.remove(x); return false; } return true; });
          v.glassBroken = true;
        }
      }
      if (zone === 'glass') { for (let i = 0; i < 14; i++) fx.emitA({ x: h.point.x, y: h.point.y, z: h.point.z, vx: d.x * 2 + (R() - 0.5) * 3, vy: R() * 2, vz: d.z * 2 + (R() - 0.5) * 3, max: 0.6, size: 0.03, r: 1.2, g: 1.4, b: 1.6, grav: 9 }); G.audio.glass && G.audio.glass(h.point); dmg *= 0.3;
        // sürücü koltuğu yakınından geçen kurşun sürücüyü vurur
        if (v.driver === 'npc' && v.mode !== 'parked') { const s = v.seatLocal(); const pl = v.toLocal(h.point.clone().addScaledVector(d, 0.6)); if (Math.hypot(pl.x - s.x, pl.z - s.z) < 0.7 && R() < 0.7) gore.killDriver(v, d); } }
      else if (zone === 'tire') { if (!v.flat) v.flat = {}; if (!v.flat[tire]) { v.flat[tire] = 1; const wh = (v.hubs && v.hubs[tire]) || v.wheels[tire]; wh.scale.y = 0.72; wh.position.y -= v.wheelR * 0.24; G.hud.toast && v === G.player.vehicle && G.hud.toast('LASTİK PATLADI', 'Araç o tarafa çekiyor, hızlanınca sallanır.', 'bad'); G.audio.pop && G.audio.pop(h.point); for (let i = 0; i < 16; i++) fx.emitN({ x: h.point.x, y: h.point.y, z: h.point.z, vx: (R() - 0.5) * 4, vy: R() * 2, vz: (R() - 0.5) * 4, max: 0.6, size: 0.12, grow: 1, r: 0.3, g: 0.3, b: 0.3, a: 0.5 }); } dmg = 1; }
      else { fx.spark(h.point); G.audio.ping && G.audio.ping(h.point); }
      if (zone === 'engine') { dmg *= 1.7; v.engineHurt = Math.min(0.3, (v.engineHurt || 0) + 0.015); }
      else if (zone === 'tank') { dmg *= 0.85; v.leak = (v.leak || 0) + 1; }
      else if (zone === 'body') dmg *= L.z < -len * 0.2 ? 0.8 : Math.abs(L.x) > wid * 0.38 ? 0.9 : 1;
      v.damage(dmg, true);
      return { zone, point: h.point, t: h.distance };
    },
    // vitrin / hastane camı: tek kurşunda tuzla buz olur, kurşun içinden geçer
    breakGlass(b, pt, d) {
      if (b.broken) return; b.broken = true;
      if (b.mesh) b.mesh.visible = false;
      const w = b.x1 - b.x0, dd = b.z1 - b.z0, n = Math.min(90, 20 + Math.floor((w + dd) * 5));
      for (let i = 0; i < n; i++) {
        const x = b.x0 + R() * w, z = b.z0 + R() * dd, y = b.y0 + R() * (b.y1 - b.y0);
        fx.emitA({ x, y, z, vx: d.x * (1 + R() * 3) + (R() - 0.5) * 2, vy: R() * 2, vz: d.z * (1 + R() * 3) + (R() - 0.5) * 2, max: 1.4, size: 0.025 + R() * 0.05, r: 1.3, g: 1.5, b: 1.7, grav: 9.8 });
      }
      G.audio.glass && G.audio.glass(pt); setTimeout(() => G.audio.glass && G.audio.glass(pt), 90);
      // yerde cam kırıkları (parlak serpinti)
      for (let k = 0; k < 3; k++) { const s = splat((b.x0 + b.x1) / 2 + (R() - 0.5) * w * 0.8 + d.x * 0.8, (b.z0 + b.z1) / 2 + (R() - 0.5) * dd * 0.8 + d.z * 0.8, 0.5 + R() * 0.5, 0.031); s.material = glassBitsM; }
      G.street && G.street.event && G.street.event(pt, 'gun');
    },
    // bina cephesi: üst katlarda pencere camı çatlar/kırılır, alt katta sıva tozu
    wallHit(pt, d, b) {
      if (!b) return;
      const n = new THREE.Vector3();
      const e = 0.02; if (Math.abs(pt.x - b.x0) < e) n.set(-1, 0, 0); else if (Math.abs(pt.x - b.x1) < e) n.set(1, 0, 0); else if (Math.abs(pt.z - b.z0) < e) n.set(0, 0, -1); else if (Math.abs(pt.z - b.z1) < e) n.set(0, 0, 1); else n.copy(d).negate();
      const isWin = b.tag === 'bld' && pt.y > 3 && R() < 0.75;
      if (!isWin) G.audio.bulletHit && G.audio.bulletHit(pt, b.tag === 'car' || b.tag === 'metal');
      const dm = new THREE.Mesh(isWin ? crackG : holeG, isWin ? crackM : holeM);
      dm.position.copy(pt).addScaledVector(n, 0.01); dm.lookAt(pt.clone().add(n)); dm.rotateZ(R() * 6.28); if (isWin) dm.scale.setScalar(0.8 + R() * 0.9);
      scene.add(dm); wallDecals.push(dm); if (wallDecals.length > 60) scene.remove(wallDecals.shift());
      if (isWin) { for (let i = 0; i < 16; i++) fx.emitA({ x: pt.x, y: pt.y, z: pt.z, vx: n.x * 2 + (R() - 0.5) * 2, vy: R() * 1.5, vz: n.z * 2 + (R() - 0.5) * 2, max: 1.6, size: 0.03, r: 1.2, g: 1.4, b: 1.6, grav: 9.8 }); G.audio.glass && G.audio.glass(pt); }
      else if (fx.impact) fx.impact(pt, n, 1);
      else for (let i = 0; i < 6; i++) fx.emitN({ x: pt.x, y: pt.y, z: pt.z, vx: n.x * 2 + (R() - 0.5), vy: R(), vz: n.z * 2 + (R() - 0.5), max: 0.8, size: 0.08, grow: 1, r: 0.55, g: 0.53, b: 0.5, a: 0.4, drag: 2 });
    },
    killDriver(v, d) {
      if (v.driverDead || v.driver !== 'npc') return;
      v.driverDead = true; v.mode = 'coast'; v.ai.hornStuck = true;
      const s = v.seatLocal(), p = v.toWorld(s.x, s.z).setY(1.1);
      spray(p, d, 0.6, false);
      G.onDriverShot && G.onDriverShot(v);
    },
    update(dt) {
      for (const c of chunks) {
        c.t += dt;
        if (!c.rest) {
          c.v.y -= 9.8 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt;
          if (c.trail > 0) { c.trail -= dt; fx.emitN({ x: c.m.position.x, y: c.m.position.y, z: c.m.position.z, vx: 0, vy: -0.5, vz: 0, max: 0.5, size: 0.04, r: 0.4, g: 0.01, b: 0.02, grav: 8 }); }
          const hit = G.world.collideCircle(c.m.position, c.r, c.m.position.y - c.r, c.r * 2);
          if (hit) { const vn = c.v.x * hit.nx + c.v.z * hit.nz; if (vn < 0) { c.v.x -= 1.5 * vn * hit.nx; c.v.z -= 1.5 * vn * hit.nz; } }
          if (c.m.position.y < c.r * 0.6) {
            c.m.position.y = c.r * 0.6;
            if (c.v.y < -1.5) { c.v.y *= -0.25; c.v.x *= 0.55; c.v.z *= 0.55; c.w.multiplyScalar(0.5); splat(c.m.position.x, c.m.position.z, 0.15 + R() * 0.2); }
            else { c.rest = true; c.m.rotation.x = Math.round(c.m.rotation.x / (Math.PI / 2)) * (Math.PI / 2); }
          }
        }
      }
      for (let i = chunks.length - 1; i >= 0; i--) if (chunks[i].t > 60) { scene.remove(chunks[i].m); chunks.splice(i, 1); }
      for (let i = stumps.length - 1; i >= 0; i--) {
        const s = stumps[i]; s.t -= dt; if (s.t <= 0 || !s.obj.parent) { stumps.splice(i, 1); continue; }
        if (R() < dt * 30 * Math.min(1, s.t / 3) * (0.5 + 0.5 * Math.max(0, Math.sin(performance.now() / 160)))) {
          const v = s.obj.getWorldPosition(new THREE.Vector3());
          fx.emitN({ x: v.x, y: v.y, z: v.z, vx: (R() - 0.5) * 1.5, vy: 0.5 + R() * 1.5, vz: (R() - 0.5) * 1.5, max: 0.7, size: 0.04 + R() * 0.03, r: 0.45, g: 0.01, b: 0.02, grav: 9.8 });
        }
      }
      for (let i = pools.length - 1; i >= 0; i--) {
        const q = pools[i]; q.t += dt;
        if (!q.p.dead || !decals.includes(q.d)) { pools.splice(i, 1); continue; }
        if (q.s < q.max) { q.s += dt * 0.12; q.d.scale.setScalar(q.s); }
        const f = q.p.fallDir || 1; q.d.position.x = q.p.pos.x - Math.sin(q.p.yaw) * f * 0.6; q.d.position.z = q.p.pos.z - Math.cos(q.p.yaw) * f * 0.6;
      }
    },
    // yaşayan yaralı: kan damlası izi
    bleedStep(p, dt) {
      const g = p.gore; if (!g || g.bleed <= 0) return;
      if (R() < dt * 4 * g.bleed) { fx.emitN({ x: p.pos.x + (R() - 0.5) * 0.3, y: 1, z: p.pos.z + (R() - 0.5) * 0.3, vx: 0, vy: 0, vz: 0, max: 0.4, size: 0.04, r: 0.45, g: 0.01, b: 0.02, grav: 9.8 }); if (R() < 0.35) splat(p.pos.x, p.pos.z, 0.08 + R() * 0.1); }
      if (g.cut.armL || g.cut.armR) { p.hp -= dt * 4; if (p.hp <= 0) p.kill(false, true); }
    },
  };
  return gore;
}
