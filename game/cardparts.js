// Parça hasarı: kapılar aşama aşama bozulur.
//   0 sağlam → 1 ezik (kapanır ama kilidi zayıflar) → 2 gevşek (kilit kırık: frende açılır, gazda çarpar, virajda savrulur)
//   → 3 koptu (menteşeden ayrılır, yere düşer, sekip durur; 25 sn sonra kaybolur).
// Darbe şiddeti çarpışma hızından gelir; çarpılan bölge (ön/arka, sağ/sol) hangi parçanın bozulacağını seçer.
// Hepsi repairParts() ile geri alınır.
import * as THREE from 'three';

const KEYS = ['FL', 'FR', 'RL', 'RR'];
const LIFE = 25, GRAV = 9.8;
const _c = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const debris = [];   // kopmuş parçalar (sahneye taşınmış)

function P(v) { return v._parts || (v._parts = { st: { FL: 0, FR: 0, RL: 0, RR: 0 }, lost: {}, ax: 0, az: 0, pvf: null, pr: null }); }
export function doorState(v, k) { return v._parts ? v._parts.st[k] : 0; }

// bir kapıyı bir aşama ilerlet; koparsa true
function progress(v, k, sev) {
  const D = P(v); if (!v.doors || !v.doors[k]) return false;
  const s = D.st[k];
  if (s >= 3) return false;
  if (s === 2) {   // gevşek kapı: sert darbede kopma şansı, darbe büyüdükçe artar
    if (Math.random() > 0.18 + 0.5 * Math.min(1, (sev - 10) / 10)) return false;
    detach(v, k); return true;
  }
  D.st[k] = s + 1;
  if (D.st[k] === 2) {   // kilit kırıldı: kapı aralanır
    const dv = v.doorV || (v.doorV = { FL: 0, FR: 0, RL: 0, RR: 0 }); dv[k] += 0.5 + Math.random() * 0.5;
    if (v.driver === 'player' && v.G.hud.toast && !D._warned) { D._warned = true; v.G.hud.toast('KAPI GEVŞEDİ', 'Kilit kırıldı: sert frende açılır, bir darbe daha koparabilir.', 'bad'); }
  }
  return false;
}

// çarpışma yönlendirmesi. ux, uz: araç uzayında çarpma noktasına birim yön; sev: çarpma hızı (m/s)
export function partHit(v, sev, ux, uz) {
  if (sev < 7 || !v.doors) return;
  const side = ux > 0 ? 'L' : 'R';   // +x = sol (sürücü)
  if (Math.abs(ux) > 0.55) {   // yandan: çarpma noktası ön yarıdaysa ön kapı, değilse arka (yoksa ön)
    const front = uz > -0.12, k = (front || !v.doors['R' + side] ? 'F' : 'R') + side;
    progress(v, k, sev); if (sev > 13) progress(v, k, sev);
    if (sev > 11 && Math.random() < 0.4) { const o = (k[0] === 'F' ? 'R' : 'F') + side; if (v.doors[o]) progress(v, o, sev * 0.7); }
  } else if (sev > 11 && Math.abs(uz) > 0.6) {   // önden/arkadan sert darbe kasayı büker: o uçtaki kapı ezilir
    const k = (uz > 0 ? 'F' : 'R') + (Math.random() < 0.5 ? 'L' : 'R');
    if (v.doors[k] && Math.random() < 0.5) progress(v, k, sev * 0.6);
  }
}
// mermi: aynı kapıya çok isabet → ezik, sonra gevşek (kopmaz)
export function partShot(v, obj) {
  if (!v.doors) return;
  for (const k of KEYS) { const d = v.doors[k]; if (!d) continue;
    for (let o = obj; o && o !== v.root; o = o.parent) if (o === d) {
      const D = P(v); D.hits = D.hits || {}; D.hits[k] = (D.hits[k] || 0) + 1;
      if (D.hits[k] % 6 === 0 && D.st[k] < 2) progress(v, k, 0);
      return; } }
}

// her kare: gevşek kapıların yaylı salınımı (araç ivmesine göre), kopmuş parçaların fiziği
export function partsUpdate(v, dt) {
  const D = v._parts; if (!D || dt <= 0) return;
  // araç uzayında ivme: ileri (az) ve yanal (ax, viraj merkezkaçı)
  const vf = v.vf || 0, w = v.r || 0;
  const af = D.pvf == null ? 0 : (vf - D.pvf) / dt; D.pvf = vf;
  D.az += (af - D.az) * Math.min(1, dt * 12); D.ax += (vf * w - D.ax) * Math.min(1, dt * 12);
  const dv = v.doorV || (v.doorV = { FL: 0, FR: 0, RL: 0, RR: 0 });
  for (const k of KEYS) {
    if (D.st[k] !== 2 || !v.doors[k]) continue;
    const sd = k[1] === 'L' ? 1 : -1;
    // fren (az<0): kapının arka ucu öne savrulur → açılır; gaz: çarpar. Viraj: dış taraftaki kapı açılır.
    const push = -D.az * 0.09 + sd * D.ax * 0.07 + (Math.random() - 0.5) * Math.min(3, Math.abs(vf) * 0.08);
    dv[k] += push * dt * 6;
    if (v.doorOpen[k] < 0.02 && dv[k] < 0) {   // kilit tutmaz, geri seker
      const hit = -dv[k]; dv[k] = hit * 0.45;
      // ses: yalnız sert çarpmada, kapı başına en sık 1,2 sn'de bir, kapanma sesi değil hafif sac tıkırtısı (şiddete göre)
      const now = performance.now() / 1000; D.slamT = D.slamT || {};
      if (hit > 1.2 && now - (D.slamT[k] || -9) > 1.2) { D.slamT[k] = now; const A = v.G.audio; if (A.metal) A.metal(v.pos, Math.min(0.25, 0.05 + hit * 0.04)); }
    }
  }
}

// kapıyı menteşeden kopar: sahneye taşı, aracın hızıyla + dışa doğru fırlat
function detach(v, k) {
  const D = P(v), d = v.doors[k]; if (!d) return;
  const G = v.G, par = d.parent;
  d.updateMatrixWorld(true); d.matrixWorld.decompose(_v, _q, _s);
  D.lost[k] = { obj: d, par, pos: d.position.clone(), rot: d.rotation.clone(), scale: d.scale.clone() };
  par.remove(d); G.scene.add(d);
  d.position.copy(_v); d.quaternion.copy(_q); d.scale.copy(_s);
  d.traverse((o) => { if (o.isMesh) o.userData.noHit = true; });
  // kapının kendi uzayındaki kutusu: yere değen en alt köşeyi bulmak için
  d.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(d.matrixWorld).invert(), bb = new THREE.Box3();
  d.traverse((o) => { if (!o.isMesh || !o.geometry) return; o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); });
  const yaw = v.yaw || 0, sd = k[1] === 'L' ? 1 : -1, ox = Math.cos(yaw) * sd, oz = -Math.sin(yaw) * sd;
  const sp = 1.5 + Math.random() * 2.5;
  debris.push({ o: d, v: k, car: v, vx: (v.vx || 0) * 0.8 + ox * sp, vy: 2 + Math.random() * 2.5, vz: (v.vz || 0) * 0.8 + oz * sp,
    wx: (Math.random() - 0.5) * 6, wy: (Math.random() - 0.5) * 4, wz: (Math.random() - 0.5) * 8, y0: (v.pos && v.pos.y) || 0, t: 0, rest: false, bb, thin: (() => { const z = bb.getSize(new THREE.Vector3()); return z.x <= z.y && z.x <= z.z ? new THREE.Vector3(1, 0, 0) : z.y <= z.z ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1); })() });
  v.doors[k] = null; D.st[k] = 3;
  G.audio.crash && G.audio.crash(0.45, v.pos);
  if (v.driver === 'player' && G.hud.toast) G.hud.toast('KAPI KOPTU', 'Kapı yolda kaldı. Tamircide geri takılır.', 'bad');
}

const _e = new THREE.Euler();
export function debrisUpdate(G, dt) {
  for (let i = debris.length - 1; i >= 0; i--) {
    const b = debris[i], o = b.o; b.t += dt;
    if (b.t > LIFE || !o.parent) { if (o.parent === G.scene) G.scene.remove(o); debris.splice(i, 1); continue; }
    if (b.t > LIFE - 1.5) o.scale.multiplyScalar(Math.max(0.2, 1 - dt * 1.2));
    if (b.rest) continue;
    b.vy -= GRAV * dt; b.vx *= 1 - dt * 0.3; b.vz *= 1 - dt * 0.3;
    o.position.x += b.vx * dt; o.position.y += b.vy * dt; o.position.z += b.vz * dt;
    _e.set(b.wx * dt, b.wy * dt, b.wz * dt); _q.setFromEuler(_e); o.quaternion.premultiply(_q);
    // kaba zemin teması: kapının en alt noktası zemine gelince seker, sürtünür, sonunda yatar
    // duvar / eşya: kapının ortası dünya kutularından dışarı itilir, hız yansır
    o.updateMatrixWorld(true);
    if (G.world && G.world.collideCircle) {
      const c = b.bb.getCenter(_c).applyMatrix4(o.matrixWorld), x0 = c.x, z0 = c.z;
      const hit = G.world.collideCircle(c, 0.4, Math.max(0, c.y - 0.4), 0.8, true);
      if (hit) { o.position.x += c.x - x0; o.position.z += c.z - z0; const vn = b.vx * hit.nx + b.vz * hit.nz; if (vn < 0) { b.vx -= 1.4 * vn * hit.nx; b.vz -= 1.4 * vn * hit.nz; b.wy *= -0.5; } o.updateMatrixWorld(true); }
    }
    let mn = 1e9;
    for (let c = 0; c < 8; c++) { _v.set(c & 1 ? b.bb.max.x : b.bb.min.x, c & 2 ? b.bb.max.y : b.bb.min.y, c & 4 ? b.bb.max.z : b.bb.min.z).applyMatrix4(o.matrixWorld); if (_v.y < mn) mn = _v.y; }
    if (mn < b.y0 + 0.01) {
      o.position.y += b.y0 + 0.01 - mn;
      if (b.vy < -1.2) { b.vy = -b.vy * 0.28; b.wx *= 0.5; b.wz *= 0.5; if (b.vy > 1 && G.audio.crash) G.audio.crash(0.18, o.position); }
      else b.vy = 0;
      b.vx *= 0.6; b.vz *= 0.6; b.wy *= 0.6;
      // yatma: düz yüzü yere gelecek şekilde yavaşça devril
      _v.copy(b.thin).applyQuaternion(o.quaternion);   // kapının ince ekseni (yüzey normali)
      const target = new THREE.Quaternion().setFromUnitVectors(_v.clone().normalize(), new THREE.Vector3(0, Math.sign(_v.y) || 1, 0));
      o.quaternion.premultiply(new THREE.Quaternion().slerp(target, Math.min(1, dt * 3)));
      if (Math.hypot(b.vx, b.vy, b.vz) < 0.25 && Math.abs(_v.y) > 0.97) b.rest = true;
    }
  }
}

// tamir: kopan kapıları yerine tak, aşamaları sıfırla
export function repairParts(v) {
  const D = v._parts; if (!D) return;
  for (const [k, L] of Object.entries(D.lost)) {
    const i = debris.findIndex((b) => b.o === L.obj); if (i >= 0) debris.splice(i, 1);
    if (L.obj.parent) L.obj.parent.remove(L.obj);
    L.par.add(L.obj); L.obj.position.copy(L.pos); L.obj.rotation.copy(L.rot); L.obj.scale.copy(L.scale);
    L.obj.traverse((o) => { if (o.isMesh) delete o.userData.noHit; });
    v.doors[k] = L.obj;
  }
  for (const k of KEYS) { if (v.doorOpen) v.doorOpen[k] = 0; if (v.doorV) v.doorV[k] = 0; }
  v._parts = null;
}
// araç silinirken: kopan parçaları da kaldır
export function dropParts(v) {
  for (let i = debris.length - 1; i >= 0; i--) if (debris[i].car === v) { const o = debris[i].o; o.parent && o.parent.remove(o); debris.splice(i, 1); }
}
