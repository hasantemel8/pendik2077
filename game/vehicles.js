// Araç fiziği: bisiklet modeli + lastik kayma açısı (basit Pacejka), ağırlık aktarımı, sürtünme dairesi,
// motor tork eğrisi + otomatik vites, ABS, el freni drifti, aerodinamik sürükleme. 120 Hz alt adım.
// Ayrıca trafik / polis yapay zekâsı, çarpışma, patlama, fren izi.
import * as THREE from 'three';
import { SPECS, vehicleModel, randomPaint, humanModel, randomSkin, skinVehicle } from './assets.js';
import { clamp, angDiff } from './util.js';
import { dent, hoodPop, bumperSag, breakLights, clearDamage } from './cardamage.js';
import { partHit, partsUpdate, repairParts } from './cardparts.js';

const g = 9.81;
// gerçekçi değerler (oyun için hafif hızlandırılmış). kütle kg, tork Nm, mu sürtünme
const PHYS = {
  car:       { m: 1300, T: 205, rpmMax: 6800, ratios: [3.5, 2.15, 1.5, 1.15, 0.92], final: 3.6, cd: 0.62, mu: 1.05, cgH: 0.5, front: 0.53, steer: 0.62, brake: 1.0 },
  taxi:      { m: 1350, T: 200, rpmMax: 6500, ratios: [3.5, 2.15, 1.5, 1.15, 0.92], final: 3.6, cd: 0.65, mu: 1.0, cgH: 0.52, front: 0.54, steer: 0.62, brake: 1.0 },
  police:    { m: 1550, T: 350, rpmMax: 7000, ratios: [3.3, 2.1, 1.5, 1.18, 0.95], final: 3.4, cd: 0.6, mu: 1.12, cgH: 0.5, front: 0.52, steer: 0.62, brake: 1.15 },
  ambulance: { m: 3300, T: 470, rpmMax: 4800, ratios: [4.2, 2.5, 1.6, 1.2, 0.95], final: 4.1, cd: 1.1, mu: 0.86, cgH: 1.05, front: 0.55, steer: 0.55, brake: 0.9 },
  dolmus:    { m: 2800, T: 420, rpmMax: 4600, ratios: [4.0, 2.4, 1.55, 1.15, 0.9], final: 4.0, cd: 1.0, mu: 0.88, cgH: 0.95, front: 0.55, steer: 0.55, brake: 0.9 },
  van:       { m: 2600, T: 470, rpmMax: 5200, ratios: [3.9, 2.3, 1.5, 1.12, 0.9], final: 3.8, cd: 0.95, mu: 0.98, cgH: 0.9, front: 0.54, steer: 0.56, brake: 0.95 },
};
// kalkış/yuvarlanma ayarları: 0-25 çabuk, 0-100 gerçekçi (Polo ~11, sedan ~9,5, GT ~5,5, R-77 ~4 sn)
export const LAUNCH = { pedal: 6, v0: 3, v1: 8, rpm: 0.55, boost: 1.0, rr0: 0.11, rr1: 0.002, eff: 1.0, cdK: 0.72 };
const torque = (p, rpm) => p.T * clamp(0.55 + 0.45 * Math.sin(Math.PI * clamp((rpm - 800) / (p.rpmMax - 800), 0, 1) * 0.95), 0.3, 1);
const tire = (alpha, Fz, mu) => -mu * Fz * Math.sin(1.45 * Math.atan(9 * alpha));

/* ---------------- fren izi ---------------- */
let skid = null;
function skids(scene) {
  if (skid) return skid;
  const N = 900, geo = new THREE.PlaneGeometry(0.24, 0.6).rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x050506, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), N);
  mesh.frustumCulled = false; mesh.count = N; mesh.renderOrder = 1;
  const m4 = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) mesh.setMatrixAt(i, m4);
  scene.add(mesh);
  let i = 0; const q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  skid = { add(x, z, yaw) { q.setFromAxisAngle(up, yaw); p.set(x, 0.035, z); mesh.setMatrixAt(i, new THREE.Matrix4().compose(p, q, s)); i = (i + 1) % N; mesh.instanceMatrix.needsUpdate = true; },
    clear() { for (let k = 0; k < N; k++) mesh.setMatrixAt(k, m4); i = 0; mesh.instanceMatrix.needsUpdate = true; } };
  return skid;
}

const _p = { x: 0, z: 0 };
const _char = new THREE.Color(0x141210);
const _wp = new THREE.Vector3();
export class Vehicle {
  constructor(G, kind, x, z, yaw, { paint = null, mode = 'parked', skin = null } = {}) {
    this.G = G; this.kind = kind; this.spec = SPECS[kind]; this.P = PHYS[kind];
    const m = vehicleModel(kind, paint ?? (kind === 'car' ? randomPaint() : null));
    Object.assign(this, m);
    this.pos = new THREE.Vector3(x, 0, z); this.yaw = yaw;
    this.vx = 0; this.vz = 0; this.r = 0; this.steerV = 0; this.spin = 0;
    this.gear = 1; this.rpm = 900; this.shiftT = 0; this.throttle = 0; this.slip = 0; this.ax = 0; this.ay = 0;
    this.pitch = 0; this.roll = 0; this.pv = 0; this.rv = 0;
    this.hp = this.spec.hp; this.mode = mode; this.driver = mode === 'traffic' || mode === 'police' ? 'npc' : null;
    this.siren = m.siren; this.sirenOn = kind === 'police' && mode === 'police';   // park/trafikteki polis aracı siren çalmaz
    this.ai = { edge: null, stuck: 0, rev: 0, horn: 0 };
    this.mass = this.P.m / 1300;
    this.L = this.spec.len * 0.59; this.a = this.L * (1 - this.P.front); this.b = this.L * this.P.front;
    this.I = this.P.m * (this.spec.len * this.spec.len + this.spec.wid * this.spec.wid) / 12;
    this.root.rotation.order = 'YXZ';
    for (const w of Object.values(this.wheels)) w.rotation.order = 'YXZ';
    // her tekerleğe göbek: direksiyon ve patlak ezilmesi göbekte, dönüş tekerlekte (ezik lastik dönerken titremesin)
    this.hubs = {};
    for (const [k, w] of Object.entries(this.wheels)) { const hb = new THREE.Object3D(); hb.position.copy(w.position); w.parent.add(hb); hb.add(w); w.position.set(0, 0, 0); this.hubs[k] = hb; }
    this.wheelR = kind === 'ambulance' ? 0.38 : kind === 'dolmus' || kind === 'van' ? 0.36 : 0.32;
    this.beam.visible = mode !== 'parked';
    if (kind === 'car' && skin !== false) { const k = skin || randomSkin(); if (k) skinVehicle(this, k); }
    else if (kind === 'dolmus' && skin !== false && Math.random() < 0.65) skinVehicle(this, 'panel');   // NT Kargo panelvan dolmuş   // gövde çeşitliliği
    this.doorOpen = { FL: 0, FR: 0, RL: 0, RR: 0 }; this.doorT = { FL: 0, FR: 0, RL: 0, RR: 0 };
    G.scene.add(this.root);
    this.skid = skids(G.scene);
    this.sync(0);
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get fwd() { return { x: Math.sin(this.yaw), z: Math.cos(this.yaw) }; }
  get vf() { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); }
  get kmh() { return Math.abs(this.vf) * 3.6; }
  // koltuk: modelde seat_driver varsa onu kullan
  // elle vites: X yükselt, Z düşür. Debriyaj anı (shiftT) çekiş keser, gövde hafif öne/arkaya yalpalar
  shift(d) {
    const n = this.P.ratios.length; if (this.gear < 0 || this.shiftT > 0.05) return false;
    const g2 = Math.max(1, Math.min(n, this.gear + d)); if (g2 === this.gear) return false;
    this.manual = true; this.gear = g2; this.shiftT = d > 0 ? 0.2 : 0.16; this.pv += d > 0 ? 0.16 : -0.12; this.onShift(d); return true;
  }
  onShift(d) { this.shiftAnim = { d, t: 0, g: this.gear }; if (this.driver === 'player' && this.G.audio.gearShift) this.G.audio.gearShift(d); }
  seatLocal() {   // giydirilmiş gövde: koltuk gövdeye göre alçak/ileri-geri (biniş, iniş, NPC sürücü hep aynı yerden)
    const q = this.seat ? this.seat.clone() : new THREE.Vector3(this.spec.wid * 0.22, 0.2, this.spec.len * 0.02);
    if (this.skinDrop) q.y -= this.skinDrop; if (this.skinZ) q.z += this.skinZ; return q; }
  toWorld(lx, lz) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return new THREE.Vector3(this.pos.x + lx * c + lz * s, 0, this.pos.z - lx * s + lz * c); }
  toLocal(p) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z, c = Math.cos(this.yaw), s = Math.sin(this.yaw); return { x: dx * c - dz * s, z: dx * s + dz * c }; }
  // side: +1 sürücü (sol, yerel +x) kapısı, -1 yolcu (sağ) kapısı
  // biniş animasyonu kalçayı koltuktan +1.15 yanda başlatır; yolcu tarafı bunun aynası
  doorLocal(side = 1) { const s = this.seatLocal(), x = Math.max(s.x + 1.15, this.spec.wid / 2 + 0.4); return { x: side > 0 ? x : -Math.max(s.x + 1.15, this.spec.wid / 2 + 0.4), z: s.z - 0.15 }; }
  doorWorld(side = 1) { const d = this.doorLocal(side); return this.toWorld(d.x, d.z); }
  // p noktasından kapıya, araç gövdesinin içinden geçmeyen yol (gerekirse köşeden dolanır)
  pathToDoor(p, side) {
    const L = this.toLocal(p), D = this.doorLocal(side), hw = this.spec.wid / 2 + 0.35, hl = this.spec.len / 2 + 0.35;
    const pts = [];
    const crosses = (ax, az, bx, bz) => { for (let k = 1; k < 12; k++) { const t = k / 12, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (Math.abs(x) < hw && Math.abs(z) < hl) return true; } return false; };
    if (crosses(L.x, L.z, D.x, D.z)) {
      const sz = L.z >= 0 ? 1 : -1, cx = Math.sign(D.x) * (hw + 0.3), cz = sz * (hl + 0.3);
      if (Math.sign(L.x) !== Math.sign(D.x) && Math.abs(L.z) < hl) pts.push(this.toWorld(Math.sign(L.x) * (hw + 0.3), cz));   // karşı yandan: önce kendi köşene
      pts.push(this.toWorld(cx, cz));
    }
    pts.push(this.toWorld(D.x, D.z));
    return pts;
  }
  // ctrl: { thr: -1..1 (eksi = fren / geri), steer: -1..1 (sol +), hb }
  physics(dt, ctrl) {
    const steps = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / steps;
    for (let i = 0; i < steps; i++) this.step(h, ctrl);
    this.collideWorld();
  }
  step(h, ctrl) {
    const P = this.P, m = P.m, dead = this.hp <= 0;
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const fx = sy, fz = cy, lx = cy, lz = -sy;            // ileri ve sol birim vektörleri
    let vLong = this.vx * fx + this.vz * fz, vLat = this.vx * lx + this.vz * lz;
    const spd = Math.hypot(vLong, vLat);
    // ---- girişler ----
    // pedal: gaz ~0.18 sn'de, fren ~0.12 sn'de tam basılır (anlık değil)
    const want = dead ? 0 : ctrl.thr; this.pedal = this.pedal || 0;
    const up = Math.abs(want) > Math.abs(this.pedal) && Math.sign(want) === Math.sign(this.pedal || want);
    const brkIn = want < this.pedal - 0.05;   // frene geçiş/bırakış anlık (eskiden ~0,25 sn gecikiyordu)
    this.pedal += clamp(want - this.pedal, -h * (up ? LAUNCH.pedal : brkIn ? 30 : 10), h * (up ? LAUNCH.pedal : 10));
    let thr = this.pedal, drive = 0, brake = 0;
    if (thr > 0) { if (vLong < -0.8) brake = thr; else drive = thr; }
    else if (thr < 0) { if (vLong > 0.8) brake = -thr; else drive = thr; }    // durunca geri vites
    if (dead) brake = 0.3;
    // boşluk: tam fren (oyuncu); gaz kesilir
    if (ctrl.hb && Math.abs(vLong) > 0.3) { brake = 1; drive = 0; }
    this.throttle = Math.abs(drive);
    // patlak lastik: o tarafa çeker
    // patlak lastik: o tarafa çeker, hız arttıkça direksiyon titrer/sallanır (jant asfaltta)
    const fl = this.flat; let pull = 0;
    if (fl) {
      const side = (fl.FL || fl.RL ? 1 : 0) - (fl.FR || fl.RR ? 1 : 0), front = fl.FL || fl.FR ? 1.6 : 1, sp6 = Math.min(1, spd / 6);
      this._wob = (this._wob || 0) + h * (4 + spd * 0.9);
      pull = side * 0.075 * front * sp6 + Math.sin(this._wob) * 0.035 * front * Math.min(1, spd / 10) + (Math.random() - 0.5) * 0.05 * sp6;
      this.roll += side * 0.0025 * sp6;
    }
    const target = (clamp(ctrl.steer, -1, 1) * P.steer + pull) / (1 + spd * 0.045);
    const rate = (Math.abs(ctrl.steer) > 0.05 ? 3.2 : 5) * h;
    this.steerV += clamp(target - this.steerV, -rate, rate);
    const delta = this.steerV;
    // ---- motor / vites ----
    const R = P.ratios, rw = this.wheelR;
    if (drive < 0) this.gear = -1; else if (this.gear < 1 && drive > 0) this.gear = 1;
    const ratio = this.gear < 0 ? 3.3 : R[this.gear - 1];
    const wheelRpm = Math.abs(vLong) / rw * 60 / (2 * Math.PI);
    let rpm = Math.max(850, wheelRpm * ratio * P.final);
    if (this.gear > 0 && this.shiftT <= 0 && !this.manual) {   // otomatik; elle vites (X/Z) seçildiyse sürücüye kalır
      if (rpm > P.rpmMax * 0.93 && this.gear < R.length) { this.gear++; this.shiftT = 0.22; this.pv += 0.18; this.onShift(1); }
      else if (this.gear > 1 && rpm < P.rpmMax * 0.38) { this.gear--; this.shiftT = 0.15; this.onShift(-1); }
    }
    this.shiftT -= h;
    const limiter = rpm > P.rpmMax ? 0 : 1;
    // boşta motor serbest dönsün (ses için)
    this.rpm += ((drive !== 0 && spd < 2 ? 900 + Math.abs(drive) * 2600 : rpm) - this.rpm) * Math.min(1, h * 12);
    // kalkış: debriyaj kaydırılır, motor tork bandında (~%55 devir) tutulur; 1. viteste ve düşük hızda tam tork
    const slipK = this.gear === 1 || this.gear < 0 ? clamp(1 - (spd - LAUNCH.v0) / (LAUNCH.v1 - LAUNCH.v0), 0, 1) : 0;
    const tq0 = torque(P, rpm), tq = tq0 + slipK * Math.max(0, torque(P, P.rpmMax * LAUNCH.rpm) * LAUNCH.boost - tq0);
    let Fdrive = this.shiftT > 0 ? 0 : (1 - (this.engineHurt || 0)) * Math.sign(drive) * Math.abs(drive) * tq * ratio * P.final * LAUNCH.eff / rw * limiter;
    // motor freni: gaz bırakılınca viteste yavaşlar (yüksek devirde daha çok)
    if (drive === 0 && this.gear > 0 && this.shiftT <= 0 && Math.abs(vLong) > 1.2) Fdrive -= Math.sign(vLong) * (0.25 + 0.75 * rpm / P.rpmMax) * P.T * 0.2 * ratio * P.final / rw;
    // ---- yük aktarımı ----
    const W = m * g, Ff0 = W * P.front, Fr0 = W * (1 - P.front);
    const transfer = clamp(P.cgH / this.L * m * this.ax, -0.35 * W, 0.35 * W);
    const Fzf = Math.max(200, Ff0 - transfer), Fzr = Math.max(200, Fr0 + transfer);
    const nFlat = this.flat ? Object.keys(this.flat).length : 0;
    const mu = P.mu * (this.G.wet ? 0.9 : 1) * (1 - nFlat * 0.12);
    const muR = ctrl.hb ? mu * 0.6 : mu;
    // ---- kayma açıları ----
    const v0 = Math.max(Math.abs(vLong), 2.5);
    const sgn = vLong >= 0 ? 1 : -1;
    const aF = Math.atan2(vLat + this.a * this.r, v0) - delta * sgn;
    const aR = Math.atan2(vLat - this.b * this.r, v0);
    let FyF = tire(aF, Fzf, mu), FyR = tire(aR, Fzr, muR);
    // ---- boylamsal: fren (ABS ~ sürtünme dairesi), el freni arka kilit, sürükleme ----
    const Fbrake = brake * P.brake * mu * W * 1.25;   // sert fren
    let FxF = -Math.sign(vLong) * Fbrake * 0.62 * (Math.abs(vLong) > 0.05 ? 1 : 0);
    let FxR = -Math.sign(vLong) * Fbrake * 0.38 * (Math.abs(vLong) > 0.05 ? 1 : 0) + Fdrive;
    if (ctrl.hb) FxR += -Math.sign(vLong) * Math.min(muR * Fzr * 0.3, Math.abs(vLong) * m * 2);   // hafif arka kilit (savrulmasın)
    // sürtünme dairesi
    const capF = mu * Fzf, capR = muR * Fzr;
    let k = Math.hypot(FxF, FyF) / capF; if (k > 1) { FxF /= k; FyF /= k; }
    k = Math.hypot(FxR, FyR) / capR; this.spinR = drive > 0 && k > 1.05 ? Math.min(1, k - 1) : 0; if (k > 1) { FxR /= k; FyR /= k; }
    const drag = -P.cd * LAUNCH.cdK * vLong * Math.abs(vLong), roll = -Math.sign(vLong) * m * (LAUNCH.rr0 + LAUNCH.rr1 * Math.abs(vLong)) * (Math.abs(vLong) > 0.1 ? 1 : 0);
    const cd = Math.cos(delta), sd = Math.sin(delta);
    let Flong = FxR + FxF * cd - FyF * sd + drag + roll;
    let Flat = FyR + FyF * cd + FxF * sd - P.cd * 0.5 * vLat * Math.abs(vLat);
    let torqueZ = this.a * (FyF * cd + FxF * sd) - this.b * FyR;
    // düşük hızda kararlı kinematik geçiş
    const kin = clamp(1 - (spd - 1.5) / 3, 0, 1);
    // ---- entegrasyon ----
    const axL = Flong / m, ayL = Flat / m;
    vLong += axL * h; vLat += ayL * h;
    if (brake > 0.05 && Math.abs(vLong) > 0.5) { const bd = brake * P.brake * 7.0 * h; vLong = Math.abs(vLong) <= bd ? 0 : vLong - Math.sign(vLong) * bd; }   // fren takviyesi (ABS + balata): daha kısa duruş
    if (drive === 0 && brake === 0 && !dead && Math.abs(vLong) > 1) vLong -= Math.sign(vLong) * (0.9 + Math.abs(vLong) * 0.025) * h;   // motor freni: gaz bırakınca yavaşlar
    this.r += torqueZ / this.I * h;
    if (kin > 0) {
      const rk = vLong * Math.tan(delta) / this.L;
      this.r += (rk - this.r) * kin * Math.min(1, h * 20);
      vLat *= 1 - kin * Math.min(1, h * 12);
      if (drive === 0 && brake === 0 && Math.abs(vLong) < 0.6) vLong *= 1 - Math.min(1, h * 3);
      if (brake > 0 && Math.abs(vLong) < 0.9) vLong = 0;
    }
    this.r *= 1 - Math.min(1, h * 0.6);
    this.yaw += this.r * h + this.spin * h; this.spin *= 1 - Math.min(1, h * 3);
    // hız gövde çerçevesinde hesaplandı → ESKİ yön ile dünyaya geri çevir (yoksa hız gövdeyle birlikte döner = ray etkisi)
    this.vx = sy * vLong + cy * vLat; this.vz = cy * vLong - sy * vLat;
    this.pos.x += this.vx * h; this.pos.z += this.vz * h;
    this.ax += (axL - this.ax) * Math.min(1, h * 10); this.ay += (ayL - this.ay) * Math.min(1, h * 10);
    // kalkışta patinaj (tam gaz, düşük hız): lastik bağırır, duman çıkar
    this.slip = Math.max(Math.abs(aR), Math.abs(aF) * 0.8) * (spd > 4 ? 1 : 0) + (brake > 0.8 && spd > 8 ? 0.1 : 0) + (ctrl.hb && spd > 5 ? 0.3 : 0) + (this.spinR && spd < 14 ? 0.25 + this.spinR * 0.5 : 0);
    if (this.spinR && spd < 14) this.rpm = Math.min(P.rpmMax, this.rpm + h * 9000 * this.spinR);
    this.braking = brake > 0.05 || ctrl.hb; this.hbOn = !!ctrl.hb;
  }
  collideWorld() {
    const s = this.spec, f = this.fwd, rad = s.wid * 0.5;
    const offs = [s.len / 2 - rad, 0, -(s.len / 2 - rad)];
    for (const o of offs) {
      _p.x = this.pos.x + f.x * o; _p.z = this.pos.z + f.z * o;
      const hit = this.G.world.collideCircle(_p, rad, 0.2, 1.4, true);
      // ince direk (lamba / trafik ışığı): hızlı çarpınca devrilir, araç biraz yavaşlayıp geçer
      if (hit && hit.box && this.G.knock && this.G.knock.hit(hit.box, { x: this.vx, z: this.vz }, Math.hypot(this.vx, this.vz))) { this.vx *= 0.8; this.vz *= 0.8; this.impact(7, -hit.nx, -hit.nz); continue; }
      if (hit) {
        this.pos.x += hit.nx * hit.depth; this.pos.z += hit.nz * hit.depth;
        const vn = this.vx * hit.nx + this.vz * hit.nz;
        if (vn < 0) {
          this.vx -= 1.3 * vn * hit.nx; this.vz -= 1.3 * vn * hit.nz;
          this.vx *= 0.82; this.vz *= 0.82;
          this.r += (o > 0 ? 1 : o < 0 ? -1 : 0) * (f.x * hit.nz - f.z * hit.nx) * -vn * 0.25;
          this.r *= 0.7;
          this.impact(-vn, -hit.nx, -hit.nz);
        }
      }
    }
  }
  // v: çarpma hızı, (nx, nz): dünya uzayında araçtan çarpma noktasına yön
  impact(v, nx, nz) {
    if (v < 5) return;
    const dmg = (v - 5) * (v - 5) * 0.13 / this.mass;
    this.damage(dmg);
    if (nx !== undefined && this.hp > -50) this.crashDent(v, nx, nz);
    this.pitch += clamp(v * 0.01, 0, 0.08);
    if (this.driver === 'player') { this.G.audio.crash(Math.min(1, v / 20)); this.G.shake(Math.min(0.6, v / 30)); }
  }
  damage(d, byPlayer = false) {
    if (this.hp <= -50) return;
    const was = this.hp; this.hp -= d;
    if (this.kind === 'police' && byPlayer && was > 0) this.G.crime(1, 'polis');
    this.stageCheck();
  }
  // hasar aşamaları (hp / azami hp): 1 <%70 ezik · 2 <%50 buhar, kaput, far · 3 <%30 kara duman, tıkırtı, tork düşer · 4 <%15 alev → patlama
  stageCheck() {
    const f = this.hp / this.spec.hp, st = f < 0.15 ? 4 : f < 0.3 ? 3 : f < 0.5 ? 2 : f < 0.7 ? 1 : 0;
    const old = this.stage || 0; if (st <= old) return;
    this.stage = st;
    if (st >= 1 && old < 1 && this._hits) for (const h of this._hits.slice(-4)) dent(this, h.p, h.d, 0.32, 0.035);
    if (st >= 2 && old < 2) { hoodPop(this); breakLights(this); }
    if (st >= 3 && old < 3) this.engineHurt = Math.max(this.engineHurt || 0, 0.45);
    if (st >= 4 && old < 4 && !(this.smoke > 0) && !this.exploded) {
      this.burnDur = this.hp > 0 ? 6 + Math.random() * 2 : 4.5; this.smoke = this.burnDur; this.sirenOn = false; this.engineHurt = Math.max(this.engineHurt || 0, 0.7);
      this._paint0 = this.paintMats.map((m) => m.color.clone());
      if (this === this.G.player.vehicle && this.G.hud.toast) this.G.hud.toast('MOTOR YANIYOR', 'Araç birazdan patlayacak — hemen in!', 'bad');
    }
  }
  // mermi isabeti kaydı (kök uzayında): ezikler bu noktalarda oluşur; ezik aşamasından sonra her isabet küçük göçük açar
  bulletMark(pw, dw) {
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    const p = pw.clone().applyMatrix4(inv), d = dw.clone().transformDirection(inv); d.y *= 0.3; d.normalize();
    (this._hits || (this._hits = [])).push({ p, d }); if (this._hits.length > 12) this._hits.shift();
    if ((this.stage || 0) >= 1) dent(this, p, d, 0.2, 0.012);
  }
  // çarpışma ezikleri: hıza göre derinlik/yarıçap; sert ön/arka darbede tampon sarkar
  crashDent(v, nx, nz) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), lx = nx * c - nz * s, lz = nx * s + nz * c, n = Math.hypot(lx, lz) || 1;
    const ux = lx / n, uz = lz / n, hw = this.spec.wid / 2, hl = this.spec.len / 2;
    const t = Math.min(Math.abs(ux) > 1e-3 ? hw / Math.abs(ux) : 1e9, Math.abs(uz) > 1e-3 ? hl / Math.abs(uz) : 1e9);
    const now = performance.now(); if (now - (this._dentT || 0) < 120) return; this._dentT = now;
    const p = new THREE.Vector3(ux * t, this.spec.hgt * 0.42, uz * t), d = new THREE.Vector3(-ux, -0.15, -uz).normalize();
    this.root.updateMatrixWorld(true);
    dent(this, p, d, 0.45 + Math.min(0.55, v * 0.025), Math.min(0.24, (v - 5) * 0.012));
    if (v > 11 && Math.abs(uz) > 0.75) bumperSag(this, uz > 0 ? 1 : -1, ux >= 0 ? 1 : -1);
    if (uz > 0.6 && (v > 12 || (v > 8 && Math.random() < 0.5))) breakLights(this);
    partHit(this, v, ux, uz);
  }
  // tam onarım: yeni gün / tamirci. Patlamış kasa onarılamaz → false
  repair() {
    if (this.exploded || this.hp <= -50) return false;
    this.hp = this.spec.hp; this.stage = 0; this.smoke = 0; this.burnT = 0; this.burnDur = 0; this.engineHurt = 0; this.leak = 0; this._hits = null; this._knock = 0;
    if (this.flat) { for (const k of Object.keys(this.flat)) { const wh = (this.hubs && this.hubs[k]) || this.wheels[k]; wh.scale.y = wh.scale.x; wh.position.y += this.wheelR * 0.24; } this.flat = null; }
    this.root.traverse((o) => { if (o.isMesh && o.userData.hits) { o.userData.hits = 0; o.visible = true; } });
    this.glassBroken = false;
    if (this._decals) { for (const x of this._decals) x.parent && x.parent.remove(x); this._decals = []; }
    clearDamage(this); repairParts(this);
    if (this._paint0) { this.paintMats.forEach((m, i) => this._paint0[i] && m.color.copy(this._paint0[i])); this._paint0 = null; }
    if (this.beam) this.beam.visible = this.mode !== 'parked';
    this.sirenOn = this.kind === 'police' && this.mode === 'police';
    return true;
  }
  explode() {
    this.hp = -100; this.exploded = true; this.burnT = 26; this.smoke = 0;
    this.G.fx.debris(this.pos, 12, 0x1a1715);
    if (this.doors) for (const d of Object.values(this.doors)) if (d && Math.random() < 0.5) d.visible = false;
    for (const hb of Object.values(this.hubs || this.wheels)) { hb.scale.y = hb.scale.x * 0.8; hb.position.y -= this.wheelR * 0.18; }
    if (this.bodyNode) this.bodyNode.position.y -= 0.12; else this.root.position.y -= 0.12;
    this.vy = 5; this.r += (Math.random() - 0.5) * 2;
    this.paintMats.forEach((m) => { m.color.set(0x141210); m.metalness = 0.2; m.roughness = 0.9; });
    this.lights.forEach((m) => m.color && m.color.set(0x111111)); this.beam.visible = false;
    if (this.npcDriver) { (this.bodyNode || this.root).remove(this.npcDriver.root); this.npcDriver = null; }
    this.G.fx.explosion(this.pos.clone().setY(1));
    this.vx *= 0.3; this.vz *= 0.3; this.r += (Math.random() - 0.5) * 3;
    for (const p of this.G.peds) if (!p.dead && p.pos.distanceTo(this.pos) < 6) p.kill(true);
    const pl = this.G.player;
    if (!pl.vehicle && pl.pos.distanceTo(this.pos) < 7) pl.hurt(60);
    if (pl.vehicle === this) { pl.exitVehicle(true); pl.hurt(70); }
    for (const v of this.G.vehicles) if (v !== this && v.hp > 0 && v.pos.distanceTo(this.pos) < 7) v.damage(60);
    if (this.kind === 'police') this.G.crime(1, 'polis');
  }

  /* ---------- yapay zekâ ---------- */
  trafficCtrl(dt, fast = false) {
    const G = this.G, W = G.world, a = this.ai; a.fast = fast;
    if (!a.edge) this.pickEdge();
    const A = W.nodes[a.from], B = W.nodes[a.to];
    const ex = B.x - A.x, ez = B.z - A.z, len = Math.hypot(ex, ez), dx = ex / len, dz = ez / len;
    const lane = a.w >= 30 ? 7.5 : a.w / 4;
    const rx = -dz, rz = dx;
    const prog = (this.pos.x - A.x) * dx + (this.pos.z - A.z) * dz;
    if (prog > len - a.w * 0.35 - 3) { this.advanceEdge(); return this.trafficCtrl(dt, fast); }
    // duran engel (park etmiş/enkaz) varsa şerit içinde yana kayıp geç
    a.bypassT = Math.max(0, (a.bypassT || 0) - dt);
    const off = lane - (a.bypassT > 0 ? Math.min(lane - 0.6, 2.6) : 0);
    // şerit disiplini: kendi şeridinden saparsa (dönüş çıkışı vb.) kısa bakışla sertçe şeride döner ve yavaşlar
    const lat = (this.pos.x - A.x) * rx + (this.pos.z - A.z) * rz, latErr = Math.abs(off - lat);
    const la = Math.min(prog + Math.max(3.2, 6 + Math.abs(this.vf) * 0.6 - latErr * 1.4), len);
    const tx = A.x + dx * la + rx * off, tz = A.z + dz * la + rz * off;
    const want = Math.atan2(tx - this.pos.x, tz - this.pos.z);
    const steer = clamp(angDiff(this.yaw, want) * 2.0 - this.r * 0.25, -1, 1);
    let target = fast ? (a.w >= 30 ? 30 : 22) : a.w >= 30 ? 21 : 12.5;
    if (len - prog < 26) target = Math.min(target, fast ? 14 : 7);
    if (!fast && len - prog < 14) target = Math.min(target, 5.5);   // kavşağa yavaş gir: geniş dönüp karşı şeride taşmasın
    if (!fast && latErr > 1.2) target = Math.min(target, 6 + Math.max(0, 3 - latErr) * 2);
    // TRAFİK IŞIĞI: kırmızı/sarıda durma çizgisinde bekle (kaçan araç ve hayalet geçiş hariç); sarıda çizgiye çok yakınsa geç
    const rem = len - prog, sl = W.stopLine ? W.stopLine(a.to, a.from) : 0;
    if (sl && !fast && W.signal) {
      const st = W.signal(a.to, a.from), toLine = rem - sl;
      if (st !== 'g' && toLine > -0.5 && toLine < 45 && !(st === 'y' && toLine < Math.max(3, this.speed * 1.3))) target = Math.min(target, Math.max(0, toLine * 0.8 - 0.5));
    }
    // KAVŞAK İÇİ GEÇİŞ ÖNCELİĞİ: kavşağa girmiş araç yalnız tam önündeki (aynı yöne giden) araca bakar; çaprazdakileri yok sayar → birbirini sonsuza bekleme olmaz
    const inBox = (sl && rem < sl) || prog < 9;
    a.ghostT = Math.max(0, (a.ghostT || 0) - dt);
    // önündeki engel: şerit yönünde (aracın burnu değil, yolun yönü), sadece kendi şeridindekiler
    let block = 99, staticBlock = false;
    // kavşak kilidi: herkes birbirini beklerse, en uzun bekleyen (kimliğe göre sıralı) çapraz trafiği yok sayıp geçer
    if (a.uid == null) a.uid = Math.random();
    const yieldOver = (a.stopT || 0) > 1.6 + a.uid * 1.6;
    const check = (p, r, still, sameDir = true) => {
      const ox = p.x - this.pos.x, oz = p.z - this.pos.z, fd = ox * dx + oz * dz, lat = Math.abs(ox * rx + oz * rz);
      if (!sameDir && (fd > 9 || yieldOver)) return;
      if (fd > 0 && fd < 20 && lat < (sameDir ? 1.3 : 1.0) + r && fd < block) { block = fd; staticBlock = still; }
    };
    for (const v of G.vehicles) if (v !== this && v.hp > -50) {
      const vd = v.fwd.x * dx + v.fwd.z * dz, still = v.speed < 0.6 && (v.mode === 'parked' || v.hp <= 0 || !v.driver);
      if (vd < -0.5 && v.speed > 1) continue;            // karşı şerit
      if (a.ghostT > 0 && !still) continue;               // kilit çözücü: uzun beklemede diğer sürücülü araçları kısa süre yok say
      if (inBox && vd < 0.8 && !still) continue;          // kavşak içi: çapraz/dönen araçlar engel sayılmaz
      check(v.pos, v.spec.wid / 2, still, vd > 0.5);
    }
    const pl = G.player; if (pl.vehicle) check(pl.vehicle.pos, pl.vehicle.spec.wid / 2, pl.vehicle.speed < 0.6); else if (W.onRoad(pl.pos.x, pl.pos.z)) check(pl.pos, 0.35, false);
    for (const p of G.peds) { if (p.dead) continue; const ox = p.pos.x - this.pos.x, oz = p.pos.z - this.pos.z; if (ox * ox + oz * oz > 260) continue; const fd = ox * dx + oz * dz; if (fd < 14 && fd > -2 && p.onRoad) check(p.pos, 0.3, false); }   // önce ucuz mesafe, sonra pahalı yol testi
    a.stopT = this.speed < 0.5 && block < 20 ? (a.stopT || 0) + dt : 0;
    // kilitlenme: 7+ sn araç arkasında (ışık değil) beklerse 2.5 sn boyunca sürücülü araçlardan geçer
    if (a.stopT > 7 + a.uid * 3 && !staticBlock) { a.ghostT = 2.5; a.stopT = 0; }
    if (block < 20) {
      target = Math.min(target, Math.max(0, (block - 6.5) * 1.1));
      // duran engelin arkasında beklerken 1.5 sn sonra yana kayıp geç
      if (staticBlock && this.speed < 1.5) { a.waitT = (a.waitT || 0) + dt; if (a.waitT > 1.5) { a.bypassT = 4; a.waitT = 0; } } else a.waitT = 0;
      if (a.bypassT > 0 && staticBlock) target = Math.max(target, 5);
      if (fast && block < 12) a.bypassT = 2;
    } else a.waitT = 0;
    if (block >= 12) a.honks = 0;
    if (block < 8 && (pl.vehicle ? pl.vehicle.pos : pl.pos).distanceTo(this.pos) < 10) { a.horn -= dt; if (a.horn < 0 && (a.honks || 0) < 2) { G.audio.horn(this.pos, 0.5); a.honks = (a.honks || 0) + 1; a.horn = 6 + Math.random() * 6; } }
    const vf = this.vf;
    const err = target - vf;
    const thr = err > 0 ? clamp(err * 0.25, 0, fast ? 1 : 0.75) : clamp(err * 0.35, -1, 0);
    // duvara/bariyere takıldı (gaz var, hız yok): uzaktaysa sessizce sonraki kavşağa taşı, yakındaysa kısa bir geri manevra
    a.wallT = thr > 0.4 && this.speed < 0.3 && block >= 20 ? (a.wallT || 0) + dt : 0;
    if (a.wallT > 2.5) {
      a.wallT = 0;
      if (this.pos.distanceTo(G.camera.position) > 70) { const n = W.nodes[a.to]; this.pos.set(n.x + rx * lane, 0, n.z + rz * lane); this.vx = this.vz = 0; this.yaw = Math.atan2(dx, dz); this.advanceEdge(); }
      else a.rev = 1.1;
    }
    if (a.rev > 0) { a.rev -= dt; return { thr: -0.7, steer: -steer, hb: false }; }
    // durunca geri vitese takma: frende bekle (eskiden ters gaz = geri geri gidiyordu)
    return { thr: target < 0.5 ? (vf > 0.5 ? thr : 0) : thr, steer, hb: target < 0.5 && vf < 0.5 };
  }
  pickEdge() {
    const W = this.G.world; let best = null, bd = 1e9;
    for (const n of W.nodes) { const d = (n.x - this.pos.x) ** 2 + (n.z - this.pos.z) ** 2; if (d < bd) { bd = d; best = n; } }
    let to = best.adj[0], bestDot = -2; const f = this.fwd;
    for (const id of best.adj) { const m = W.nodes[id]; const l = Math.hypot(m.x - best.x, m.z - best.z); const d = ((m.x - best.x) * f.x + (m.z - best.z) * f.z) / l; if (d > bestDot) { bestDot = d; to = id; } }
    this.setEdge(best.id, to);
  }
  setEdge(from, to) {
    const W = this.G.world; const a = this.ai;
    a.from = from; a.to = to; a.edge = true;
    const e = W.edges.find((e) => (e.a === from && e.b === to) || (e.a === to && e.b === from)); a.w = e ? e.w : 14;
  }
  advanceEdge() {
    const W = this.G.world, a = this.ai, B = W.nodes[a.to];
    const opts = B.adj.filter((id) => id !== a.from);
    let nxt = opts.length ? opts[Math.floor(Math.random() * opts.length)] : a.from;
    if (a.fast && opts.length) {          // kaçan araç: oyuncudan uzaklaşan yolu seç
      const pp = this.G.player.vehicle ? this.G.player.vehicle.pos : this.G.player.pos;
      let bs = -1e9; for (const id of opts) { const m = W.nodes[id]; const sc = Math.hypot(m.x - pp.x, m.z - pp.z) + Math.random() * 60; if (sc > bs) { bs = sc; nxt = id; } }
    }
    this.setEdge(a.to, nxt);
  }
  // vurulan sürücünün cesedi kapıdan asfalta düşer, araç boşalır
  dropBody() {
    if (this._bodyOut) return; this.doorT.FL = 1;
        this._bodyOut = true; this.driver = null; this.mode = 'parked'; this.vx = this.vz = 0;
        if (this.npcDriver) { (this.bodyNode || this.root).remove(this.npcDriver.root); this.npcDriver = null; }
        const D = this.doorLocal(1), w = this.toWorld(D.x * 0.85, D.z - 0.1);
        const p = this.G.spawnPed(w.x, w.z, { cop: this.kind === 'police' });
        if (p) { p.yaw = this.yaw + Math.PI / 2; p.kill(false, false, new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw))); p.reviveable = false; }
        this.G.audio.punch && this.G.audio.punch(w, 0.4);
        this.G.later && this.G.later(1.4, () => { this.doorSlow = 0; });
  }
  chaseCtrl(dt, target, tv) {
    const a = this.ai;
    const lead = tv ? clamp(this.pos.distanceTo(target) / 30, 0, 1.2) : 0;
    let tx = target.x + (tv ? tv.vx * lead : 0), tz = target.z + (tv ? tv.vz * lead : 0);
    let pace = null;                      // takipte hız eşleme
    if (tv && this.mode === 'police') {
      // önden bindirme yok: hedefin ARKASINA (hafif yana kaymış) yerleş, uzun süre kovala; ancak 3+ yıldız ve uzun takipten sonra sıkıştır
      a.chaseT = (a.chaseT || 0) + dt; if (a.side == null) a.side = Math.random() < 0.5 ? -1 : 1;
      const tf = tv.fwd, rx = tf.z, rz = -tf.x;
      const aggressive = a.chaseT > 28 && this.G.wanted >= 3;
      const follow = aggressive ? 1.5 : 7 + (a.side > 0 ? 0 : 3);
      const bx = target.x - tf.x * follow + rx * a.side * (aggressive ? 1.4 : 1.6), bz = target.z - tf.z * follow + rz * a.side * (aggressive ? 1.4 : 1.6);
      const ox = this.pos.x - target.x, oz = this.pos.z - target.z, od = Math.hypot(ox, oz) || 1;
      const behind = (ox * tf.x + oz * tf.z) / od < -0.2;           // ben onun arkasındayım
      const headOn = !behind && (-(ox * tf.x + oz * tf.z) / od) < -0.3 && (Math.sin(this.yaw) * tf.x + Math.cos(this.yaw) * tf.z) < -0.4 && tv.speed > 3;
      if (headOn && od < 50) {          // karşıdan geliyor: çarpma, yana açıl ve geçip arkasına dön
        tx = target.x + Math.cos(this.yaw) * a.side * 7; tz = target.z - Math.sin(this.yaw) * a.side * 7;
        if (od < 18) pace = Math.min(this.speed, 9);
      } else if (behind || od > 25) { tx = bx; tz = bz; if (behind && od < follow + 14) pace = tv.speed + clamp((od - follow) * 0.5, -4, 6); }
      else { tx = bx; tz = bz; }       // yanındaysa geri düş
    }
    const want = Math.atan2(tx - this.pos.x, tz - this.pos.z);
    const d = Math.hypot(tx - this.pos.x, tz - this.pos.z);
    const diff = angDiff(this.yaw, want);
    let thr = 1, steer = clamp(diff * 2.2 - this.r * 0.3, -1, 1);
    // virajda hız kes; polis dar dönüşlerde oyuncudan biraz daha temkinli (ani kırıp yapışmasın)
    const cop = this.mode === 'police';
    if (cop) steer = clamp(steer, -0.8, 0.8);
    if (Math.abs(diff) > (cop ? 0.45 : 0.6) && this.speed > (cop ? 11 : 16)) thr = -0.6;
    if (Math.abs(diff) > 1.8 && d < 25) { thr = -0.8; steer = -steer; }
    if (d < 9 && !tv) thr = clamp((d - 6) * 0.3, -0.6, 0.6);
    // yaya hedef (polis): asla ezme — fren mesafesine göre yavaşla, 8 m kala dur, önündeyse sert fren + kır
    if (!tv && this.mode === 'police') {
      const pd = Math.hypot(target.x - this.pos.x, target.z - this.pos.z);
      const vWant = Math.sqrt(2 * 6 * Math.max(0, pd - 8));
      thr = clamp((vWant - this.speed) * 0.4, -1, 1);
      const f = this.fwd, ox = target.x - this.pos.x, oz = target.z - this.pos.z, ahead = ox * f.x + oz * f.z, lat = Math.abs(ox * -f.z + oz * f.x);
      if (ahead > 0 && ahead < 6 + this.speed * 1.2 && lat < 2.6 && this.speed > 2) { thr = -1; steer = clamp(steer - Math.sign(ox * -f.z + oz * f.x || 1) * 0.8, -1, 1); }
      if (pd < 10) { a.stuck = 0; a.rev = 0; return { thr: this.speed > 0.5 ? -1 : 0, steer: 0, hb: this.speed < 0.5 }; }
    }
    if (pace != null && Math.abs(diff) < 0.8) thr = clamp((pace - this.speed) * 0.35, -1, 1);
    if (this.speed < 1.2 && Math.abs(thr) > 0.3) a.stuck += dt; else a.stuck = Math.max(0, a.stuck - dt);
    if (a.stuck > 1.3) { a.rev = 1.3; a.stuck = 0; }
    if (a.rev > 0) { a.rev -= dt; return { thr: -1, steer: -steer, hb: false }; }
    return { thr, steer, hb: Math.abs(diff) > 1.2 && this.speed > 12 };
  }

  // polis aracının hedefi: oyuncuyu görüyorsa kendisi, görmüyorsa son görüldüğü yer; 10 sn bulamazsa çevrede genişleyen arama
  copTarget(dt, pl) {
    const G = this.G, a = this.ai, pp = pl.vehicle ? pl.vehicle.pos : pl.pos;
    a.seeT = (a.seeT || 0) - dt;
    if (a.seeT <= 0) { a.seeT = 0.25; a.sees = !pl.dead && this.pos.distanceTo(pp) < 130 && G.lineOfSight(this.pos, pp); }
    if (a.sees || !a.lastSeen) { (a.lastSeen || (a.lastSeen = new THREE.Vector3())).copy(pp); a.lostT = 0; a.srch = null; return pp; }
    a.lostT += dt;
    if (a.srch || a.lostT > 10 || this.pos.distanceTo(a.lastSeen) < 12) {
      a.srchT = (a.srchT || 0) - dt;
      if (!a.srch || a.srchT <= 0 || this.pos.distanceTo(a.srch) < 12) {
        const r = 25 + Math.min(80, a.lostT * 2.5), ang = Math.random() * 6.283, n = G.world.nodes;
        let best = null, bd = 1e9; const gx = a.lastSeen.x + Math.sin(ang) * r, gz = a.lastSeen.z + Math.cos(ang) * r;
        for (const q of n) { const dd = (q.x - gx) ** 2 + (q.z - gz) ** 2; if (dd < bd) { bd = dd; best = q; } }   // yol ağındaki en yakın kavşak
        a.srch = new THREE.Vector3(best ? best.x : gx, 0, best ? best.z : gz); a.srchT = 9;
      }
      return a.srch;
    }
    return a.lastSeen;
  }
  // polis araç camından ateş eder (2+ yıldız ya da cinayet): yan cam açısında, ~25 m içinde ve görüş varsa
  copShoot(dt, pl) {
    const G = this.G, a = this.ai; if (G.wanted < 3 || pl.dead || pl.downed) return;   // 3 yıldızdan önce ateş yok
    const tp = pl.vehicle ? pl.vehicle.pos : pl.pos, d = this.pos.distanceTo(tp); if (d > 25 || d < 3) return;
    a.fireCd = (a.fireCd ?? 1.5) - dt; if (a.fireCd > 0) return;
    a.fireCd = (G.wanted >= 4 ? 0.55 : 0.9) + Math.random() * 0.8;
    const side = Math.sign((tp.x - this.pos.x) * Math.cos(this.yaw) - (tp.z - this.pos.z) * Math.sin(this.yaw)) || 1;   // hedef hangi yanda
    const mz = this.spec.len * 0.05, w = this.toWorld(side * (this.spec.wid / 2 + 0.15), mz); w.y = this.spec.hgt * 0.68;
    const to = tp.clone().setY(pl.vehicle ? 0.9 : 1.2 + Math.random() * 0.3).add(new THREE.Vector3((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 2.2));
    if (!G.lineOfSight(w, tp)) return;
    G.fx.shot(w, to); G.fx.flash && G.fx.flash(w, 0xffc070, 30, 0.05); G.audio.shot(w, 0.7);
    const acc = (0.32 - Math.min(0.2, this.speed * 0.01)) * (pl.vehicle ? 0.8 : 1) + G.wanted * 0.03;
    if (Math.random() < acc) {
      if (pl.vehicle) { pl.vehicle.damage && pl.vehicle.damage(1.5); if (G.gore && G.gore.hitVehicle) { const dir = to.clone().sub(w).normalize(); G.gore.hitVehicle(pl.vehicle, w, dir, d + 3, { id: 'pistol', dmg: 22 }); } if (Math.random() < 0.35) pl.hurt(4); }
      else { pl.hurt(3 + G.wanted * 0.6); pl._hurtT = performance.now() / 1000; }
    }
  }
  update(dt) {
    let ctrl = { thr: 0, steer: 0, hb: this.mode === 'parked' };
    if (this.hp > 0) {
      if (this.driver === 'player') ctrl = this.G.player.carCtrl(this);
      else if (this.mode === 'traffic' && this.driver === 'npc') ctrl = this.trafficCtrl(dt);
      else if (this.mode === 'police' && this.driver === 'npc') {
        const pl = this.G.player;
        const icpt = this.G.pursuit && this.G.pursuit.targetFor(this);   // yol kesme: önden kavşağa dolaş
        if (this.G.wanted > 0 && icpt) { this.copTarget(dt, pl); ctrl = this.chaseCtrl(dt, icpt, null); }
        else if (this.G.wanted > 0) { ctrl = this.chaseCtrl(dt, this.copTarget(dt, pl), this.ai.sees ? pl.vehicle : null); if (this.ai.sees) this.copShoot(dt, pl); }
        else { this.mode = 'traffic'; this.sirenOn = false; this.ai.edge = null; this.ai.chaseT = 0; this.ai.sees = false; this.ai.lastSeen = null; this.ai.srch = null; }
      } else if (this.mode === 'flee' && this.driver === 'npc') ctrl = this.trafficCtrl(dt, true);   // yol ağını izleyerek kaç
      else if (this.ctrlFn) ctrl = this.ctrlFn(dt);
      else if (this.mode === 'held') { const vf = this.vf; ctrl = { thr: vf > 0.3 ? -1 : vf < -0.3 ? 1 : 0, steer: 0, hb: true }; }   // yalnız fren: durunca geri vitese takıp kaçmasın
      else if (this.mode === 'coast') {   // sürücü vuruldu: ayak gazda kalır, direksiyona yığılır → savrulur, bir yere çarpınca durur
        const A = this.ai; A.coastT = (A.coastT || 0) + dt;
        if (A.coastSide == null) { A.coastSide = Math.random() < 0.5 ? -1 : 1; A.coastGas = this.speed > 4 ? 0.55 + Math.random() * 0.4 : 0; }
        const wob = Math.sin(A.coastT * 3.1 + (A.uid || 0) * 9) * 0.35;
        const gas = A.coastT < 3.5 && !A.coastHit ? A.coastGas : 0;
        if (this.speed < 1.2 && A.coastT > 1) A.coastHit = true;
        ctrl = { thr: gas, steer: Math.max(-1, Math.min(1, A.coastSide * Math.min(1, A.coastT * 0.9) * 0.85 + wob)), hb: false };
      }
    }
    // binme/inme/gasp sırasında araç yerinde çakılı: kapı açılırken öne-arkaya kaymaz
    const psq = this.G.player && this.G.player.seq, lock = this.hp > 0 && this.speed < 1.5 && ((psq && psq.v === this) || this.mode === 'held');
    const lx = this.pos.x, lz = this.pos.z, ly = this.yaw;
    this.physics(dt, ctrl);
    if (lock) { this.pos.x = lx; this.pos.z = lz; this.yaw = ly; this.vx = this.vz = this.r = 0; this.pedal = 0; this.steerV *= 0.9; }
    // oyuncu senaryolu araca (112 ambulansı) binerse araç artık onundur: senaryo bırakılır. Yoksa inince araç (ve iniş
    // animasyonundaki oyuncu) senaryonun noktasına (hastane rampası) ışınlanıyordu.
    if (this.kineFn && this.driver === 'player' && this.onTaken) { const f = this.onTaken; this.onTaken = null; f(this); }
    if (this.kineFn && this.hp > 0 && this.driver !== 'player') this.kineFn(dt);   // senaryolu hareket (acile yanaşan ambulans)
    // fren izi
    if (this.slip > 0.22 && this.speed > 5) {
      const f = this.fwd, w = this.spec.wid * 0.42, bz = -this.spec.len * 0.3;
      for (const s of [-1, 1]) this.skid.add(this.pos.x + f.x * bz + f.z * s * w, this.pos.z + f.z * bz - f.x * s * w, this.yaw);
      if (this.slip > 0.4 && Math.random() < dt * 20) this.G.fx.smoke(this.pos.clone().setY(-0.6), 0.3, true);
    }
    if (this.smoke > 0) {
      // yanış: motor bölmesinden başlayan, giderek büyüyen alev + titreyen ışık; sonra patlama
      const B = this.burnDur || 4.5;
      this.smoke -= dt; const k = Math.min(1, (B - this.smoke) / (B * 0.72)), f = this.fwd, L = this.spec.len;
      const hood = this.pos.clone().add(new THREE.Vector3(f.x * L * 0.32, this.spec.hgt * 0.62, f.z * L * 0.32));
      const nF = 1 + Math.round(k * 4); for (let i = 0; i < nF; i++) this.G.fx.fire(hood, 0.15 + k * 1.25, 0.25 + k * 0.85);
      if (k > 0.5) for (let i = 0; i < 2; i++) this.G.fx.fire(this.pos.clone().setY(1.1), k - 0.4, 1.3);
      if (Math.random() < dt * 4) this.G.fx.smoke(this.pos, 1.3);
      this._fl = (this._fl || 0) - dt; if (this._fl <= 0) { this._fl = 0.09; this.G.fx.flash(hood, 0xff6a20, (25 + Math.random() * 35) * (0.4 + k), 0.12); }
      if (this.pos.distanceTo(this.G.camera.position) < 40 && Math.random() < dt * 6) this.G.audio.flesh && this.G.audio.swing(this.pos);
      this.paintMats.forEach((m) => m.color.lerp(_char, dt * 0.25));
      if (this.smoke <= 0) this.explode();
    }
    else if (this.burnT > 0) {   // enkaz: için için yanar
      this.burnT -= dt; const k = Math.min(1, this.burnT / 20);
      if (Math.random() < dt * 30) this.G.fx.fire(this.pos.clone().setY(0.7), 0.35 * k + 0.1, 1.4);
      if (Math.random() < dt * 3) this.G.fx.smoke(this.pos, 1.0);
      this._fl = (this._fl || 0) - dt; if (this._fl <= 0 && k > 0.2) { this._fl = 0.15; this.G.fx.flash(this.pos.clone().setY(1), 0xff6a20, 14 * k + Math.random() * 12 * k, 0.18); }
    }
    else if (this.hp > 0 && (this.stage || 0) >= 2) this.damageFx(dt);
    // NPC sürücü modeli: yakındaki her NPC araçta koltukta görünür (uzakta performans için kaldırılır); vurulunca yana yığılır
    { const cd = this.pos.distanceTo(this.G.camera.position), pl = this.G.player;
      if (this.driver === 'npc' && this.hp > -50 && cd < 65 && !this.npcDriver && this.hasSit && !(pl.seq && pl.seq.v === this)) this.addNpcDriver();
      else if (this.npcDriver && cd > 95 && !this.driverDead && !(pl.seq && pl.seq.v === this)) { (this.bodyNode || this.root).remove(this.npcDriver.root); this.npcDriver = null; }
      if (this.npcDriver && this.driverDead && !this.npcDriver._slump) { this.npcDriver._slump = true; this.npcDriver.root.rotation.z = -0.55; this.npcDriver.root.position.y -= 0.12; }
      if (this.npcDriver && cd < 70 && !this.npcDriver._slump) this.npcDriver.update(dt); }
    // vurulan sürücü: araç durunca kapısı açılır, ceset asfalta yığılır; araç boşalır (binerken ceset fırlatılmaz)
    if (this.driverDead && this.driver === 'npc' && !this._bodyOut && this.speed < 1.2 && !(this.G.player.seq && this.G.player.seq.v === this)) {
      this._dropT = (this._dropT || 0) + dt;
      if (this._dropT > 0.9 && !this.doorT.FL) { this.doorT.FL = 1; this.doorSlow = 1.2; this.G.audio.doorOpen && this.G.audio.doorOpen(); }
      if (this._dropT > 1.6) this.dropBody();
    }
    if (this.ai.hornStuck && this.hp > 0) { this.ai.hornLeft = (this.ai.hornLeft ?? 4) - dt; if (this.ai.hornLeft <= 0) this.ai.hornStuck = false; this.ai.hornT = (this.ai.hornT || 0) - dt; if (this.ai.hornT <= 0) { this.ai.hornT = 0.42; if (this.pos.distanceTo(this.G.camera.position) < 60) this.G.audio.horn(this.pos, 0.5); } }
    // egzoz: kalkışta/rölantide duman, patinajda lastik dumanı
    if (this.driver && this.hp > 0 && this.exhaust && this.pos.distanceToSquared(this.G.camera.position) < 2500) {
      const rate = this.throttle > 0.5 && this.speed < 12 ? 22 : this.speed < 0.5 ? 3 : 0;
      if (rate && Math.random() < dt * rate) { const e = this.toWorld(this.exhaust.x, this.exhaust.z); this.G.fx.emitN({ x: e.x, y: this.exhaust.y, z: e.z, vx: -this.fwd.x * 0.6 + (Math.random() - 0.5) * 0.3, vy: 0.25, vz: -this.fwd.z * 0.6 + (Math.random() - 0.5) * 0.3, max: 1.0, size: 0.12, grow: 0.7, r: 0.32, g: 0.32, b: 0.34, drag: 1.5 }); }
      if (this.spinR && this.speed < 14 && Math.random() < dt * 30) for (const sx of [-1, 1]) { const e = this.toWorld(sx * this.spec.wid * 0.42, -this.spec.len * 0.3); this.G.fx.emitN({ x: e.x, y: 0.2, z: e.z, vx: (Math.random() - 0.5) * 1.2, vy: 0.5, vz: (Math.random() - 0.5) * 1.2, max: 1.6, size: 0.35, grow: 1.4, r: 0.55, g: 0.55, b: 0.58, drag: 1.2 }); }
    }
    this.terrainFollow(dt);
    if (this.leak && this.hp > 0 && Math.random() < dt * 8) this.G.fx.emitN({ x: this.pos.x - this.fwd.x * this.spec.len * 0.35, y: 0.3, z: this.pos.z - this.fwd.z * this.spec.len * 0.35, vx: 0, vy: 0, vz: 0, max: 0.4, size: 0.04, r: 0.35, g: 0.3, b: 0.15, grav: 9 });
    this.sync(dt);
  }
  // aşama 2: ince beyaz buhar · aşama 3: koyu gri yoğun duman + motor tıkırtısı
  damageFx(dt) {
    const G = this.G, cam = G.camera.position, d2 = this.pos.distanceToSquared(cam); if (d2 > 14400) return;
    const f = this.fwd, L = this.spec.len, hx = this.pos.x + f.x * L * 0.33, hz = this.pos.z + f.z * L * 0.33, hy = this.spec.hgt * 0.62, R = Math.random;
    if (this.stage === 2) { if (R() < dt * 9) G.fx.emitN({ x: hx + (R() - 0.5) * 0.5, y: hy, z: hz + (R() - 0.5) * 0.5, vx: (R() - 0.5) * 0.3, vy: 0.6 + R() * 0.4, vz: (R() - 0.5) * 0.3, max: 1.2, size: 0.1, grow: 0.7, r: 0.7, g: 0.71, b: 0.73, a: 0.16, drag: 0.8 }); }
    else {
      if (R() < dt * 16) G.fx.emitN({ x: hx + (R() - 0.5) * 0.7, y: hy, z: hz + (R() - 0.5) * 0.7, vx: (R() - 0.5) * 0.5, vy: 1.1 + R() * 0.8, vz: (R() - 0.5) * 0.5, max: 2.4, size: 0.45, grow: 1.5, r: 0.13, g: 0.13, b: 0.14, a: 0.5, drag: 0.5 });
      if (this.driver && d2 < 1600) { this._knock = (this._knock || 0) - dt; if (this._knock <= 0) { this._knock = 0.13 + R() * 0.09 + (this.speed < 1 ? 0.12 : 0); G.audio.punch && G.audio.punch(this.pos, 0.09); } }
    }
  }
  // tepeler (hills.js): gövde araziye oturur, yokuşta eğilir; yokuş yukarı yavaşlar, aşağı hızlanır
  terrainFollow(dt) {
    const T = this.G.terrain;
    if (!T || !T.inHills(this.pos.x, this.pos.z)) { if (this.tPitch) { this.tPitch = this.tRoll = 0; this.pos.y = 0; if (this.bodyNode) this.root.rotation.x = this.root.rotation.z = 0; } return; }
    const x = this.pos.x, z = this.pos.z, f = this.fwd, hl = this.spec.len * 0.4, hw = this.spec.wid * 0.42;
    const hf = T.h(x + f.x * hl, z + f.z * hl), hb = T.h(x - f.x * hl, z - f.z * hl), hr = T.h(x + f.z * hw, z - f.x * hw), hL = T.h(x - f.z * hw, z + f.x * hw);
    this.pos.y = Math.max(hf + hb, hr + hL) / 2;
    const tp = Math.atan2(hf - hb, 2 * hl), tr = Math.atan2(hr - hL, 2 * hw), k = 1 - Math.exp(-14 * dt);
    this.tPitch = (this.tPitch || 0) + (tp - (this.tPitch || 0)) * k || 1e-6; this.tRoll = (this.tRoll || 0) + (tr - (this.tRoll || 0)) * k;
    if (this.driver || this.speed > 0.6) { const g = 9.8 * Math.sin(tp) * dt * 0.8; this.vx -= f.x * g; this.vz -= f.z * g; }
  }
  sync(dt) {
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    // süspansiyon: gövde yatması/başvurması (yay-sönüm)
    const kP = 60, cP = 9;
    const tp = clamp(-this.ax * 0.0065 * (this.P.cgH + 0.3), -0.07, 0.07), tr = clamp(this.ay * 0.009 * (this.P.cgH + 0.3), -0.1, 0.1);
    this.pv += ((tp - this.pitch) * kP - this.pv * cP) * dt; this.pitch += this.pv * dt;
    this.rv += ((tr - this.roll) * kP - this.rv * cP) * dt; this.roll += this.rv * dt;
    const body = this.bodyNode;
    if (body) { body.rotation.x = this.pitch; body.rotation.z = this.roll; }
    else { this.root.rotation.x = this.pitch * 0.6; this.root.rotation.z = this.roll * 0.6; }
    if (this.tPitch) { if (body) { this.root.rotation.x = -this.tPitch; this.root.rotation.z = this.tRoll; } else { this.root.rotation.x -= this.tPitch; this.root.rotation.z += this.tRoll; } }
    const vf = this.vf;
    for (const [k, w] of Object.entries(this.wheels)) {
      w.rotation.x += vf * dt / this.wheelR;
      if (k[0] === 'F') this.hubs[k].rotation.y = this.steerV;
      // patlak lastik: jant yere sürtünce kıvılcım
      if (this.flat && this.flat[k] && Math.abs(vf) > 6 && Math.random() < 0.5 && this.G.fx.emitA) { const wp = this.hubs[k].getWorldPosition(_wp); this.G.fx.emitA({ x: wp.x, y: 0.05, z: wp.z, vx: -Math.sin(this.yaw) * vf * 0.3 + (Math.random() - 0.5) * 2, vy: Math.random() * 1.5, vz: -Math.cos(this.yaw) * vf * 0.3 + (Math.random() - 0.5) * 2, max: 0.25, size: 0.05, r: 3, g: 1.6, b: 0.4, grav: 6 }); }
    }
    if (this.steering) this.steering.rotation.z = -this.steerV * 7;
    partsUpdate(this, dt);
    // kapılar
    for (const k of ['FL', 'FR', 'RL', 'RR']) {
      const d = this.doors && this.doors[k]; if (!d) continue;
      // yaylı menteşe: açarken sonda hafif sekme (menteşe stopu), kapanırken hızlanıp çarpma + küçük geri tepme
      // parça hasarı: ezik kapı tam kapanmaz (aralık kalır), gevşek kapının kilidi tutmaz (zayıf yay, çarpınca geri seker)
      const pst = this._parts ? this._parts.st[k] : 0, loose = pst === 2 && !this.doorT[k];
      const tgt = this.doorT[k] ? 1 : pst === 1 ? 0.035 : 0, dv = this.doorV || (this.doorV = { FL: 0, FR: 0, RL: 0, RR: 0 }), slow = this.doorSlow || 0;
      const kS = loose ? 3.5 : slow ? 18 * slow / 3 : tgt ? 46 : 70, cS = loose ? 1.4 : slow ? 2 * Math.sqrt(kS) * 1.05 : tgt ? 7.5 : 9;
      const nS = Math.min(12, Math.ceil(Math.min(dt, 0.2) / (1 / 60))), hh = Math.min(dt, 0.2) / nS;   // kare hızından bağımsız alt adımlar
      for (let it = 0; it < nS; it++) {
        dv[k] += ((tgt - this.doorOpen[k]) * kS - dv[k] * cS) * hh; this.doorOpen[k] += dv[k] * hh;
        if (this.doorOpen[k] < 0) { this.doorOpen[k] = -this.doorOpen[k] * 0.15; dv[k] = -dv[k] * (loose ? 0.45 : 0.12); }   // çarpıp oturur (gevşek kapı geri seker)
        if (this.doorOpen[k] > 1.06) { this.doorOpen[k] = 1.06; dv[k] = -Math.abs(dv[k]) * 0.35; }   // menteşe stopu
      }
      if (d.userData.up) {   // kelebek kapı (süper spor): ön üst menteşeden yukarı ve biraz dışa kalkar
        const o = this.doorOpen[k], sd = k === 'FL' || k === 'RL' ? -1 : 1;
        d.rotation.set(1.05 * o, d.userData.r0 + sd * 0.32 * o, sd * -0.18 * o);
      } else d.rotation.y = d.userData.r0 + (k === 'FL' || k === 'RL' ? -1 : 1) * 1.12 * this.doorOpen[k];   // menteşe ön kenarda: dışa doğru aç
    }
    if (this.siren) {
      const t = performance.now() / 1000, on = this.sirenOn && this.hp > 0;
      const ph = Math.floor(t * 6) % 2, ph2 = Math.floor(t * 12) % 2;
      this.siren.red.color.setRGB(on && ph && ph2 ? 6 : 0.15, on && ph ? 0.2 : 0.02, 0.02);
      this.siren.blue.color.setRGB(0.02, on && !ph ? 0.5 : 0.03, on && !ph && ph2 ? 6 : 0.15);
      if (this.sirenLight) { this.sirenLight.visible = on; if (on) this.sirenLight.color.setHex(ph ? 0xff2020 : 0x2040ff); }
    }
    if (this.lightsBroken && this.beam.visible) this.beam.visible = false;
    for (const m of this.tail) if (m.emissive) m.emissiveIntensity = this.braking ? 7 : 1.6; else if (m.color) m.color.setRGB(this.braking ? 5 : 1.4, 0.05, 0.05);
    if (this.revMat) this.revMat.color.setScalar(this.gear < 0 && this.driver && this.hp > 0 ? 3 : 0.12);
  }
  addNpcDriver() {
    if (this.npcDriver || !this.hasSit) return;
    const h = humanModel('ped');
    h.play('Sit', 0); h.root.position.copy(this.seatLocal());  (this.bodyNode || this.root).add(h.root);
    this.npcDriver = h;
  }
  dispose() { clearDamage(this); this.G.scene.remove(this.root); }
}

// araç-araç çarpışması (iki daire yaklaşımı, kütle ve dönme impulsu)
export function vehicleContacts(list, G) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    const dx0 = b.pos.x - a.pos.x, dz0 = b.pos.z - a.pos.z;
    if (dx0 * dx0 + dz0 * dz0 > 81) continue;
    const ra = a.spec.wid * 0.55, rb = b.spec.wid * 0.55;
    const fa = a.fwd, fb = b.fwd, oa = a.spec.len / 2 - ra, ob = b.spec.len / 2 - rb;
    for (const sa of [-oa, 0, oa]) for (const sb of [-ob, 0, ob]) {
      const ax = a.pos.x + fa.x * sa, az = a.pos.z + fa.z * sa, bx = b.pos.x + fb.x * sb, bz = b.pos.z + fb.z * sb;
      const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), min = ra + rb;
      if (d >= min || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d, pen = (min - d) / 2;
      const ma = a.mass * (a.hp <= -50 ? 2 : 1), mb = b.mass * (b.hp <= -50 ? 2 : 1), wa = mb / (ma + mb), wb = ma / (ma + mb);
      a.pos.x -= nx * pen * 2 * wa; a.pos.z -= nz * pen * 2 * wa; b.pos.x += nx * pen * 2 * wb; b.pos.z += nz * pen * 2 * wb;
      const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (rv < 0) {
        const imp = -1.35 * rv / (1 / ma + 1 / mb);
        a.vx -= nx * imp / ma; a.vz -= nz * imp / ma; b.vx += nx * imp / mb; b.vz += nz * imp / mb;
        // çarpma noktası merkezden uzaksa döndür
        const ta = (fa.x * nz - fa.z * nx) * sa, tb = (fb.x * nz - fb.z * nx) * sb;
        a.r -= ta * imp / ma * 0.0035; b.r += tb * imp / mb * 0.0035;
        const pa = a.driver === 'player', pb = b.driver === 'player';
        a.impact(-rv, nx, nz); b.impact(-rv, -nx, -nz);
        if (pa || pb) { const o = pa ? b : a; if (-rv > 2.5 && G.street) G.street.roadRage(o, -rv); if (o.kind === 'police' && -rv > 3) o.damage(0.01, true); if (o.kind !== 'police' && -rv > 8 && G.copsNear(a.pos, 50)) G.crime(1, 'kaza');
          if (o.mode === 'traffic' && -rv > 4) { o.mode = 'held'; setTimeout(() => { if (o.mode === 'held' && !(G.player.seq && G.player.seq.v === o)) { o.mode = 'traffic'; o.ai.edge = null; } }, 3000); } }
        // oyuncu yoksa (iki NPC sürtündü) yalnız gerçek çarpışmada ve en sık 6 sn'de bir ses: sokakta sürekli metal "dın" olmasın
        if (pa || pb) { if (-rv > 3) G.audio.crash(Math.min(1, -rv / 18), a.pos); }
        else if (-rv > 7 && G.t > (G._npcCrashT || 0)) { G._npcCrashT = G.t + 6; G.audio.crash(Math.min(0.6, -rv / 24), a.pos); }
      }
    }
  }
}
