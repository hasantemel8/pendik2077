// Yayalar, polis memurları ve oyuncu (Doktor) — yürüme, kaçma, yere düşme, canlandırma, silahlar.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { humanModel, ASSETS } from './assets.js';
import { clamp, angDiff, damp } from './util.js';
import { Vehicle } from './vehicles.js';
import { GunRig, solveArm } from './weapons.js';

const COPC = { skin: 0xd9a77f, shirt: 0x14213d, pants: 0x0d1424, shoes: 0x0a0a0a, hair: 0x111111 };

const _pv = new THREE.Vector3();
export class Ped {
  constructor(G, x, z, { cop = false, block = null, colors = null, kind = null } = {}) {
    this.G = G; this.cop = cop;
    this.h = humanModel(cop ? 'ped' : (kind || 'ped'), cop ? COPC : colors);
    this.root = this.h.root;
    if (cop) {   // polis kepi: kafa kemiğine bağlı (kafayla döner, düşer; kafa koparsa onunla gider)
      const capG = new THREE.Group(), navy = new THREE.MeshStandardMaterial({ color: 0x14203a, roughness: 0.7 });
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.085, 14), navy); capG.add(crown);
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 14, 1, false, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0x0a0d14, roughness: 0.3 })); visor.position.set(0, -0.035, 0.07); capG.add(visor);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.117, 0.117, 0.022, 14), new THREE.MeshStandardMaterial({ color: 0xc9c9c9, roughness: 0.5 })); band.position.y = -0.028; capG.add(band);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.008), new THREE.MeshStandardMaterial({ color: 0xd9b24a, metalness: 0.8, roughness: 0.3 })); badge.position.set(0, 0.005, 0.124); capG.add(badge);
      capG.position.y = 1.76; this.root.add(capG);
      const hd = this.h.bone && this.h.bone('head');
      if (hd) { this.root.updateMatrixWorld(true); hd.attach(capG); }
      this.capObj = capG;
      // cop (düşük yıldızda): siyah polimer cop, sağ elde; her karede ön kol → el doğrultusunda konumlanır
      const bt = new THREE.Group(), blk = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.45, metalness: 0.1 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.44, 8).translate(0, 0.24, 0), blk); shaft.castShadow = true; bt.add(shaft);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.13, 8).translate(0, -0.02, 0), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 })); bt.add(grip);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6).translate(0, 0.46, 0), blk); bt.add(cap);
      bt.visible = false; this.root.add(bt); this.batonObj = bt; }
    this.pos = new THREE.Vector3(x, 0, z); this.yaw = Math.random() * 6.28; this.vy = 0;
    this.hp = cop ? 60 : 30; this.dead = false; this.stun = 0; this.state = cop ? 'chase' : 'walk';
    this.block = block; this.corner = Math.floor(Math.random() * 4); this.dir = Math.random() < 0.5 ? 1 : -1;
    this.speed = 1.2 + Math.random() * 0.5; this.fear = 0; this.fireCd = 1 + Math.random();
    this.ragT = 0; this.knock = new THREE.Vector3();
    this.temper = cop ? 'cop' : Math.random() < 0.3 ? 'brave' : Math.random() < 0.65 ? 'normal' : 'coward';
    this.armed = !cop && this.temper === 'brave' && Math.random() < 0.18;
    if (cop) { this.rig = new GunRig(G, this.h, ['pistol']); this.rig.set('pistol'); }
    this.h.post = () => { if (this.postExtra) this.postExtra(); if (this.batonObj && this.batonObj.visible) this.placeBaton(); };
    this.side = Math.random() < 0.5 ? 1 : -1; this.avoid = 0; this.avoidT = 0; this.probeT = 0; this.stuckT = 0; this.lastP = this.pos.clone(); this.wander = 0;
    if (block) this.snapToBlock();
    G.scene.add(this.root);
  }
  // blok çevresinde yürüme: en yakın kenarı bul, o kenar boyunca bir sonraki köşeyi hedefle (çapraz kesip binaya girme yok)
  snapToBlock() {
    const b = this.block, C = [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]];
    let bi = 0, bd = 1e9, bp = null;
    for (let i = 0; i < 4; i++) {
      const [ax, az] = C[i], [cx, cz] = C[(i + 1) % 4], ex = cx - ax, ez = cz - az, L2 = ex * ex + ez * ez;
      const t = Math.max(0, Math.min(1, ((this.pos.x - ax) * ex + (this.pos.z - az) * ez) / L2));
      const px = ax + ex * t, pz = az + ez * t, d = (px - this.pos.x) ** 2 + (pz - this.pos.z) ** 2;
      if (d < bd) { bd = d; bi = i; bp = [px, pz]; }
    }
    this.corner = this.dir > 0 ? (bi + 1) % 4 : bi;
    this.retTarget = bd > 4 ? bp : null;
  }
  // önü kapalı mı? (kısa bıyık testi)
  probe(yaw, d = 1.4) {
    _pv.set(this.pos.x + Math.sin(yaw) * d, 0, this.pos.z + Math.cos(yaw) * d);
    return !!this.G.world.collideCircle(_pv, 0.38, 0.1, 1.5);
  }
  // istenen yöne dön; önü duvarsa duvar boyunca kayacak en yakın açık yönü seç
  steerTo(want, dt, rate) {
    this.probeT -= dt;
    if (this.probeT <= 0) {
      this.probeT = 0.12;
      if (this.probe(want)) {
        let found = null;
        for (const k of [0.55, 1.1, 1.65, 2.2, 2.8]) {
          if (!this.probe(want + k * this.side)) { found = k * this.side; break; }
          if (!this.probe(want - k * this.side)) { found = -k * this.side; break; }
        }
        this.avoid = found ?? Math.PI; this.avoidT = 0.6;
      } else if (this.avoidT <= 0) this.avoid = 0;
    }
    this.avoidT -= dt;
    let w = want + (this.avoidT > 0 ? this.avoid : 0);
    if (this.wander > 0) { this.wander -= dt; w = this.wanderYaw; }
    this.yaw += angDiff(this.yaw, w) * Math.min(1, dt * rate);
  }
  // takıldıysa rastgele bir açık yöne kısa süre yürü
  checkStuck(dt, moving) {
    this.stuckT += dt;
    if (this.stuckT < 1.2) return;
    const moved = this.pos.distanceTo(this.lastP); this.lastP.copy(this.pos); this.stuckT = 0;
    if (moving && moved < 0.5) {
      this.side = -this.side;
      for (let k = 0; k < 8; k++) { const a = Math.random() * Math.PI * 2; if (!this.probe(a, 1.8)) { this.wanderYaw = a; this.wander = 1.0; break; } }
      if (this.block && this.state === 'walk') this.snapToBlock();
    }
  }
  get onRoad() { const G = this.G; if (this._orT !== G.t) { this._orT = G.t; this._or = G.world.onRoad(this.pos.x, this.pos.z); } return this._or; }   // kare başına bir kez
  // araç gövdesi (dönmüş dikdörtgen) içine girmesin; içindeyse en kısa yoldan dışarı it ve aracı dolanmaya çalış
  collideVehicles() {
    for (const v of this.G.vehicles) {
      const dx = this.pos.x - v.pos.x, dz = this.pos.z - v.pos.z; if (dx * dx + dz * dz > 49) continue;
      const c = Math.cos(v.yaw), s = Math.sin(v.yaw);
      let lx = dx * c - dz * s, lz = dx * s + dz * c;
      const hw = v.spec.wid / 2 + 0.32, hl = v.spec.len / 2 + 0.32;
      if (Math.abs(lx) >= hw || Math.abs(lz) >= hl) continue;
      const px = hw - Math.abs(lx), pz = hl - Math.abs(lz);
      if (px < pz) lx = Math.sign(lx || 1) * hw; else lz = Math.sign(lz || 1) * hl;
      this.pos.x = v.pos.x + lx * c + lz * s; this.pos.z = v.pos.z - lx * s + lz * c;
      if (this.avoidT <= 0) { this.avoid = this.side * 1.2; this.avoidT = 0.8; }      // engeli yandan dolan
    }
  }
  // araçtan söküp yere fırlatılma: havada savrulur, sırtüstü düşer, kayar, yatar, kalkıp kaçar (ya da kavgaya gelir)
  throwOut(dir, speed = 5.5, y = 0.6, vy = 2.4) {
    this.thrown = { t: 0, y, vy, vx: dir.x * speed, vz: dir.z * speed, rot: 0, land: false, lie: 0, up: 0 };
    this.yaw = Math.atan2(-dir.x, -dir.z); this.state = 'flee'; this.fear = 10; this.target = null;
    // tepki: elinde silah varsa korkup kaçar; yoksa mizacına göre kalkıp yumruğa gelebilir
    const P = this.G.player, T = this.thrown;
    T.scared = !!P.gunOut;
    T.fighter = !this.cop && !T.scared && Math.random() < (this.temper === 'brave' ? 0.8 : this.temper === 'coward' ? 0.05 : 0.4);
    if (T.scared || !T.fighter) this.G.audio.scream(this.pos);
  }
  thrownStep(dt) {
    const T = this.thrown, G = this.G; T.t += dt;
    if (!T.land) {
      this.pos.x += T.vx * dt; this.pos.z += T.vz * dt; T.y += T.vy * dt; T.vy -= 9.8 * dt;
      T.rot = Math.min(1, T.rot + dt * 3.2); if (T.spin) this.yaw += T.spin * dt;   // havada kendi ekseninde döner
      if (G.world.collideCircle(this.pos, 0.3, 0)) { T.vx *= -0.3; T.vz *= -0.3; }
      if (T.y <= 0) {
        T.y = 0; T.land = true; T.vx *= 0.45; T.vz *= 0.45; T.rot = 1;
        G.audio.punch(this.pos, 1.4); this.hp = Math.max(5, this.hp - 10);
        G.fx.emitN && G.fx.emitN({ x: this.pos.x, y: 0.1, z: this.pos.z, vx: 0, vy: 0.4, vz: 0, max: 0.7, size: 0.5, grow: 1, r: 0.3, g: 0.29, b: 0.27, drag: 2 });
      }
      this.h.play(this.h.has && this.h.has('Fall') ? 'Fall' : 'Idle', 0.08); this.h.update(dt);
    } else if (T.lie < (T.fighter ? 0.9 : 2.2)) {
      T.lie += dt; if (T.spin) { this.yaw += T.spin * dt * Math.max(0, 1 - T.lie * 3); }   // yerde kayarken dönmesi söner
      T.roll = Math.sin(Math.min(1, T.lie / 0.5) * Math.PI) * 0.35;   // yere çarpınca yana yuvarlanıp geri düşer this.pos.x += T.vx * dt; this.pos.z += T.vz * dt; const k = Math.max(0, 1 - dt * 5); T.vx *= k; T.vz *= k;
      G.world.collideCircle(this.pos, 0.3, 0);
      if (T.lie < 0.25) this.h.update(dt);
    } else {
      T.up = Math.min(1, T.up + dt * (T.fighter ? 2.4 : 1.7)); T.rot = 1 - T.up * T.up * (3 - 2 * T.up);
      this.h.play('Idle', 0.2); this.h.update(dt);
      if (T.up >= 1) {
        this.thrown = null; this.root.rotation.set(0, this.yaw, 0); this.root.position.set(this.pos.x, 0, this.pos.z);
        const P = G.player;
        if (T.fighter && G.street && !P.vehicle) { G.street.fight(this, P); G.street.say(this, 'fightP', true); }
        else if (this.cop) { this.state = 'chase'; if (G.street) G.street.say(this, 'cop', true); }   // polis kalkınca öfkeyle üstüne gelir
        else if (T.scared && G.street && P.gunOut && this.pos.distanceTo(P.pos) < 6 && Math.random() < 0.35) G.street.surrender(this);
        else { this.state = 'flee'; this.fear = 10; if (G.street) G.street.say(this, 'scared', true); }
        return;
      }
    }
    this.root.position.set(this.pos.x, Math.max(0, T.y) + 0.12 * T.rot, this.pos.z);
    this.root.rotation.set(-Math.PI / 2 * T.rot, this.yaw, (T.roll || 0) * (T.land ? 1 : 0) + (T.up > 0 ? Math.sin(T.up * Math.PI) * 0.5 : 0), 'YXZ');   // kalkarken yan dönüp dirsekten doğrulur
  }
  placeBaton() {
    const ha = this.h.bone('hand.R'), fo = this.h.bone('forearm.R'); if (!ha || !fo) return;
    const T = Ped._bt || (Ped._bt = { a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), q: new THREE.Quaternion(), rq: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0), s: new THREE.Vector3() });
    ha.updateWorldMatrix(true, false); fo.getWorldPosition(T.a); ha.getWorldPosition(T.b);
    T.d.subVectors(T.b, T.a).normalize();
    // yumruktan çıkar: biraz yukarı/ileri eğik (gerçek tutuş)
    T.d.y += 0.25; T.d.normalize();
    T.q.setFromUnitVectors(T.up, T.d);
    this.root.getWorldQuaternion(T.rq); T.rq.invert();
    const bt = this.batonObj; bt.quaternion.copy(T.rq).multiply(T.q);
    bt.position.copy(this.root.worldToLocal(T.b.addScaledVector(T.d, 0.05)));
    this.root.getWorldScale(T.s); bt.scale.set(1 / T.s.x, 1 / T.s.y, 1 / T.s.z);
  }
  kill(blast = false, byPlayer = false, dir = null) {
    if (this.dead) return;
    if (this.minHp != null) { this.hp = Math.max(this.hp, this.minHp); return; }   // senaryo karakteri: patlama/araç/ateş de öldürmez
    this.dead = true; this.hp = 0; this.ragT = 0; this.reviveable = !this.cop && !byPlayer && !this.gang && !(this.gore && Object.keys(this.gore.cut).length);   // senin öldürdüklerine müdahale yok this.blast = blast;
    this.state = 'dead'; this.target = null;
    if (this.gang && this.G.street && this.G.street.gangDown) this.G.street.gangDown(this);
    if (this.G.twoLives) this.G.twoLives.casualty(this, byPlayer);
    if (byPlayer && this.G.repAdd) this.G.repAdd('street', this.gang ? 2 : this.cop ? 1 : -2);
    if (this.G.onKill) try { this.G.onKill(this, blast, byPlayer); } catch (e) { console.warn(e); }
    if (dir) { const f = Math.sin(this.yaw) * dir.x + Math.cos(this.yaw) * dir.z; this.fallDir = f < 0 ? 1 : -1; this.knock.set(dir.x, 0, dir.z).multiplyScalar(blast ? 7 : 2.6); }
    else this.fallDir = Math.random() < 0.5 ? 1 : -1;
    // gerçekçi düşüş: Dead klibi (sırtüstü yığılma). Vuruşa doğru dönüp geriye, merminin itme yönüne düşer
    this.deadClip = !blast && this.h.has && this.h.has('Dead');
    if (this.deadClip) { if (dir) this.yaw = Math.atan2(-dir.x, -dir.z); this.fallDir = 1; this.h.force('Dead', 0.08); this.h.post = this.h.post || null; }
    if (this.rig) this.rig.set(null);
    this.G.arms && this.G.arms.onDeath(this);
    if (byPlayer && this.G.street) this.G.street.event(this.pos, 'kill', this);
    this.G.fx.blood(this.pos);
    this.G.audio.hurt(this.pos);
    if (byPlayer) {
      this.G.killedThisWanted = true;
      // çeteci öldürmek: polis ancak yakınlarda devriye varsa ya da biri ihbar ederse (%25) gelir — her çete savaşı polis savaşına dönmesin
      const gun = blast || this.G.t - (this.G.pShotT || -99) < 1.5;   // ateşli silah / patlama ile öldürme
      const rep = (n, why) => (gun && this.G.gunKill ? this.G.gunKill(why) : this.G.crime(n, why));
      if (this.gang && !this.cop) { this.G.gangFightT = this.G.t; if (this.G.copsNear(this.pos, 45) || Math.random() < 0.25) rep(1, 'çete çatışması'); }
      else rep(this.cop ? 2 : 1, this.cop ? 'polis' : 'yaya');
      this.G.scare(this.pos, 30);
      if (this.cop) this.G.stats.copsDown++;
    }
    this.G.onPedDown && this.G.onPedDown(this);
  }
  hit(dmg, from, byPlayer = true, dir = null, attacker = null, weaponId = 'fist') {
    if (weaponId && weaponId !== 'fist' && weaponId !== 'taser') this.shotAt = true;
    if (this.dead) return;
    if (this.crew && byPlayer) return;   // ekip arkadaşına dost ateşi işlemez
    this.hp -= dmg;
    if (this.minHp != null && this.hp < this.minHp) this.hp = this.minHp;   // senaryo: sahnesi bitmeden ölmez
    if (from) { const dx = this.pos.x - from.x, dz = this.pos.z - from.z, d = Math.hypot(dx, dz) || 1; if (!dir) dir = new THREE.Vector3(dx / d, 0, dz / d); }
    if (dir) {
      // bölgeye göre tepki: baş geri savrulur, kol vurulunca o kol geri fırlar ve nişan bozulur, bacakta diz bükülür
      const part = this._hitPart || 'torso', heavy = (this._hitW === 'shotgun' || this._hitW === 'rifle') ? 1 + (this._hitClose || 0) * 0.8 : 1;
      this._hitPart = null; this._hitW = null;
      const K = { head: 0.95, torso: 0.6, armL: 0.35, armR: 0.35, legL: 0.3, legR: 0.3 };
      this.knock.set(dir.x, 0, dir.z).normalize().multiplyScalar((weaponId === 'fist' ? 1.6 : 2.2) * (part.startsWith('leg') ? 0.6 : 1) * heavy);
      this.flinch = { t: 0, dir: new THREE.Vector3(dir.x, 0, dir.z).normalize(), k: (weaponId === 'fist' ? 0.35 : K[part] || 0.55) * Math.min(1.6, heavy), part };
      if (part.startsWith('arm')) this.armHurt = this.G.t + 3.5;
      if (part.startsWith('leg') || heavy > 1.5) this.buckleT = part.startsWith('leg') ? 0.75 + Math.random() * 0.5 : 0.45;
      this.startFlinch();
    }
    if (this.hp <= 0) { if (byPlayer && this.cop && this.unit && this.G.copDriverOut) this.G.copDriverOut(this.unit); this.kill(false, byPlayer, dir); }
    else {
      this.G.audio.hurt(this.pos, 0.5); this.stun = Math.max(this.stun, weaponId === 'fist' ? 0.25 : 0.4);
      if (this.cop) this.state = 'chase';
      else if (this.G.street) this.G.street.hurtBy(this, attacker, byPlayer, weaponId);
      else { this.state = 'flee'; this.fear = 8; }
      if (byPlayer && !this.cop && this.G.copsNear(this.pos, 35)) this.G.crime(1, 'saldırı'); if (byPlayer && this.cop) { this.G.crime(1, 'polis'); if (this.unit && this.G.copDriverOut) this.G.copDriverOut(this.unit); }
    }
  }
  // isabet tepkisi: gövde ve baş mermi yönünde savrulur, sonra toparlanır (prosedürel, animasyonun üstüne)
  startFlinch() {
    const fl = this.flinch, h = this.h, ax = new THREE.Vector3(0, 1, 0).cross(fl.dir).normalize(), wq = new THREE.Quaternion(), q = new THREE.Quaternion(), al = new THREE.Vector3();
    const side = (Math.random() - 0.5) * 0.6;
    h.react = (dt) => {
      fl.t += dt; if (fl.t > 0.7) { h.react = null; return; }
      const a = fl.k * Math.sin(Math.min(1, fl.t / 0.07) * Math.PI / 2) * Math.exp(-Math.max(0, fl.t - 0.07) * 6.5);
      for (const [n, m] of [['spine', 0.35], ['chest', 0.6], ['neck', 0.3], ['head', 0.55]]) {
        const b = h.bone(n); if (!b) continue;
        b.getWorldQuaternion(wq); al.copy(ax).applyQuaternion(wq.invert());
        b.quaternion.multiply(q.setFromAxisAngle(al, a * m));
        if (n === 'chest') { al.set(0, 1, 0).applyQuaternion(wq); b.quaternion.multiply(q.setFromAxisAngle(al, a * side)); }
      }
      // vurulan kol mermi yönünde savrulur
      if (fl.part === 'armL' || fl.part === 'armR') { const sd = fl.part === 'armL' ? 'L' : 'R';
        for (const [n, m] of [['upperarm.' + sd, 1.6], ['forearm.' + sd, 0.8]]) { const b = h.bone(n); if (!b) continue; b.getWorldQuaternion(wq); al.copy(ax).applyQuaternion(wq.invert()); b.quaternion.multiply(q.setFromAxisAngle(al, a * m)); } }
    };
  }
  revive() { this.deadClip = false; this.deadT = 0; this.dead = false; this.hp = 30; this.state = 'walk'; this.knock.set(0, 0, 0); if (this.gore) { this.gore.bleed = 0; this.gore.limp = 0.5; } this.root.rotation.set(0, this.yaw, 0); this.root.position.y = 0; this.h.play('Idle', 0); }
  update(dt) {
    const G = this.G;
    if (this.dead) {
      this.ragT = Math.min(1, this.ragT + dt * 3);
      if (this.knock.lengthSq() > 0.01) { this.pos.addScaledVector(this.knock, dt); this.knock.multiplyScalar(Math.max(0, 1 - dt * 5)); G.world.collideCircle(this.pos, 0.3, 0); }
      if (this.deadClip) {
        this.deadT = (this.deadT || 0) + dt;
        this.root.position.set(this.pos.x, 0, this.pos.z); this.root.rotation.set(0, this.yaw, 0);
        if (this.deadT < 1.6) this.h.update(dt);
      } else {
      this.root.position.set(this.pos.x, 0.12 * this.ragT, this.pos.z);
      this.root.rotation.set(-Math.PI / 2 * this.ragT * this.fallDir, this.yaw, 0, 'YXZ');
      if (this.ragT < 1) this.h.update(dt);
      }
      return;
    }
    if (this.thrown) return this.thrownStep(dt);
    if (this.stun > 0) {
      this.stun -= dt;
      if (this.tazed > 0) {   // şok: kaslar kilitlenir, yere yığılır, titrer; 5 sn sonra sersem kalkar
        this.tazed -= dt; this.h.update(dt);
        this.root.position.copy(this.pos); this.root.rotation.set(0, this.yaw, Math.sin(G.t * 55) * 0.02 * Math.min(1, this.tazed), 'YXZ');
        if (this.tazed <= 0 || this.stun <= 0) { this.tazed = 0; this.stun = 0; this.h.play('Idle', 0.4); this.fear = 6; }
        return;
      }
      this.h.play('Idle'); this.h.update(dt * 4);
      if (this.knock.lengthSq() > 0.01) { this.pos.addScaledVector(this.knock, dt); this.knock.multiplyScalar(Math.max(0, 1 - dt * 6)); G.world.collideCircle(this.pos, 0.3, 0); }   // sendeleme
      this.root.position.copy(this.pos); this.root.rotation.set(Math.sin(this.stun * 30) * 0.08, this.yaw, 0, 'YXZ');
      return;
    }
    const pl = G.player, pp = pl.vehicle ? pl.vehicle.pos : pl.pos;
    let mvx = 0, mvz = 0, sp = 0, anim = 'Idle';
    const st = this.ctrl ? this.ctrl(dt) : !this.cop && G.street ? G.street.pedState(this, dt) : null;   // ctrl: senaryolu NPC (çete arkadaşları)
    if (G.gore) G.gore.bleedStep(this, dt);
    if (this.dead) return;
    if (st) { sp = st.sp; anim = st.anim; }
    else if (this.cop) {
      const dReal = this.pos.distanceTo(pp);
      if (G.wanted > 0 && !pl.dead && !this._patrol) {
        // görüş hattı: bina arkasına/ara sokağa kaçarsan son gördüğü yere gider, sonra etrafı aramaya başlar
        this._seeT = (this._seeT || 0) - dt;
        if (this._seeT <= 0) { this._seeT = 0.3; this._seen = dReal < 70 && G.lineOfSight(this.pos, pp); }
        const seen = this._seen;
        if (seen || !this._last) { (this._last || (this._last = new THREE.Vector3())).copy(pp); this._lostT = 0; this._srch = null; }
        else this._lostT = (this._lostT || 0) + dt;
        // 1 yıldız (kimse ölmediyse): silah kılıfta, yaklaşıp yumrukla etkisiz hale getirir; 2+ yıldız ya da cinayet: silah serbest
        const lethal = G.wanted >= 3;   // polis 3 yıldızdan önce ateş etmez (kullanıcı isteği)
        if (!lethal !== !!this._melee) { this._melee = !lethal; if (this.batonObj) this.batonObj.visible = !lethal; if (this.rig) this.rig.set(lethal ? 'pistol' : null); if (lethal && this.fa) { this.fa.cur = null; this.fa.q.length = 0; this.fa.g = 0; } }
        this._brawl = false;
        if (!seen) {
          if (this._srch || this.pos.distanceTo(this._last) < 2.5) {
            this._srchT = (this._srchT || 0) - dt;
            if (!this._srch || this._srchT <= 0 || this.pos.distanceTo(this._srch) < 1.5) { const r = 6 + Math.min(30, this._lostT * 1.5), a = Math.random() * 6.283; this._srch = this._last.clone().add(new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r)); this._srchT = 5; }
          }
          const tp = this._srch || this._last, w2 = Math.atan2(tp.x - this.pos.x, tp.z - this.pos.z);
          if (this.pos.distanceTo(tp) > 1.2) { sp = this._srch ? 2.6 : 4.4; anim = this._srch ? 'Walk' : 'Run'; this.steerTo(w2, dt, 6); } else anim = 'Idle';
        } else {
        const d = dReal, want = Math.atan2(pp.x - this.pos.x, pp.z - this.pos.z);
        // üstüne koşma: belli mesafede dur, silahı doğrult, teslim ol çağrısı yap
        // teslim olursan (T) yürüyerek gelip kelepçeler; uzun süre uymazsan yavaşça yaklaşır
        if (this.hold == null) this.hold = 4.5 + Math.random() * 2;   // agresif: daha yakına gelir
        const sur = pl.surrender && !pl.vehicle, adv = G.copAdvance && G.wanted <= 2;
        const hold = sur || adv ? 1.3 : pl.vehicle ? 1.4 : this.hold;
        const melee = !lethal && !sur && !pl.vehicle && !!G.street;
        if (melee) {
          if (this.punchCd == null || Number.isNaN(this.punchCd)) this.punchCd = 0.5 + Math.random() * 0.4;
          this._brawl = true; this.target = pl; const r = G.street.brawl(this, pl, pp, d, want, dt); sp = r.sp; anim = r.anim;
        }
        else if (d > hold + 2.5) { sp = sur || adv ? 2.2 : 6.3; anim = sur || adv ? 'Walk' : 'Run'; this.steerTo(want, dt, 6); }
        else if (d > hold - 1.5 || sur || adv) { this.yaw += angDiff(this.yaw, want) * Math.min(1, dt * 6); if (d > hold + 0.3) { sp = 1.6; anim = 'Walk'; } else anim = pl.vehicle || sur || !lethal ? 'Idle' : 'Aim'; }
        else { this.yaw += angDiff(this.yaw, want) * Math.min(1, dt * 6); sp = -1.4; anim = 'Walk'; }   // biz yaklaşırsak geri çekil
        if (!pl.vehicle && !sur && d < 26 && G.street && (this._callT = (this._callT ?? Math.random() * 2) - dt) <= 0) { this._callT = 3.5 + Math.random() * 2.5; G.street.say(this, 'cop', true); }
        // ateş: yalnız 2+ yıldızda ya da bu aranmada biri öldürüldüyse, ~35 m içinde ve görüş varsa; teslim olana asla
        if (lethal && !sur && d < 35) {
          this.fireCd -= dt;
          if (this.fireCd <= 0 && G.lineOfSight(this.pos, pp)) {
            anim = 'Aim'; G.npcShot && G.npcShot(this.pos);
            G.street.npcFire(this, pp, 0.8 + G.wanted * 0.08);   // polis: eğitimli, yıldız arttıkça isabetli; seri 2–3 el
            if (this.burstN <= 0) this.fireCd = 0.8 + Math.random() * 0.8;
          }
        }
        }
      } else { if (this._melee) { this._melee = false; if (this.batonObj) this.batonObj.visible = false; if (this.rig) this.rig.set('pistol'); } this._brawl = false; this._seen = false; this._last = null; this._srch = null; this.state = 'walk'; sp = 1.3; anim = 'Walk'; this.steerTo(this.yaw + Math.sin(G.t * 0.3 + this.pos.x) * 0.5, dt, 2); }
    } else if (this.state === 'flee') {
      this.fear -= dt;
      const src = this.fleeFrom || pp;
      // panik kaçışı: tehlikenin kaynağından uzağa; duvara takılırsa yön değiştir
      this._fchk = (this._fchk || 0) - dt;
      if (this._fchk <= 0) {
        this._fchk = 0.7;
        const mv = this._fp ? Math.hypot(this.pos.x - this._fp.x, this.pos.z - this._fp.z) : 9;
        (this._fp || (this._fp = new THREE.Vector3())).copy(this.pos);
        if (mv < 1.4) this.fleeOff = (this.fleeOff || 0) + (Math.random() < 0.5 ? 1.7 : -1.7);
        else if (Math.random() < 0.15) this.fleeOff = (this.fleeOff || 0) * 0.5;
      }
      const want = Math.atan2(this.pos.x - src.x, this.pos.z - src.z) + (this.fleeOff || 0) + Math.sin(G.t * 1.3 + this.pos.x) * 0.25;
      this.steerTo(want, dt, 5);
      sp = this.panicSp || (this.panicSp = 4.8 + Math.random() * 1.8); anim = 'Run';
      // panik bulaşır: koşan biri yanından geçen yayayı da kaçırır
      // yalnız ciddi olaylarda (silah, ölüm, patlama) ve en çok iki halka: yumruk yiyen biri kaçınca bütün sokak kaçışmaz
      if (this.panicGen != null && this.panicGen < 2 && Math.random() < dt * 2.5) for (const o of G.peds) {
        if (o === this || o.dead || o.cop || o.gang || (o.state !== 'walk' && o.state !== 'watch')) continue;
        if (Math.abs(o.pos.x - this.pos.x) > 7 || Math.abs(o.pos.z - this.pos.z) > 7 || Math.random() > 0.45) continue;
        o.state = 'flee'; o.fear = 4 + Math.random() * 5; o.fleeFrom = src; o.fleeOff = 0; o.panicGen = this.panicGen + 1;
        if (Math.random() < 0.3) G.audio.scream(o.pos); else if (G.street && Math.random() < 0.25) G.street.say(o, 'scared');
      }
      if (this.fear <= 0) { this.state = 'walk'; this.fleeFrom = null; this.fleeOff = 0; this.panicGen = null; if (this.block) this.snapToBlock(); }
    } else if (this.block) {
      const b = this.block, C = [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]];
      let tgt = this.retTarget || C[this.corner];
      let dx = tgt[0] - this.pos.x, dz = tgt[1] - this.pos.z;
      if (dx * dx + dz * dz < 2) { if (this.retTarget) this.retTarget = null; else this.corner = (this.corner + this.dir + 4) % 4; }
      const want = Math.atan2(dx, dz);
      this.steerTo(want, dt, 3);
      sp = this.speed; anim = 'Walk';
      // yaklaşan araçtan kaç
      if (pl.vehicle && pl.vehicle.speed > 8 && this.pos.distanceTo(pl.vehicle.pos) < 10) { this.state = 'flee'; this.fear = 3; G.audio.scream(this.pos); }
    }
    if (this.gore && this.gore.limp) { sp *= 0.55; if (anim === 'Run') anim = 'Walk'; }
    // oyuncu önündeyse yanından geç (kavga etmiyorsa)
    if (sp > 0 && !pl.vehicle && this.state !== 'fight') {
      const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z, d2 = dx * dx + dz * dz;
      if (d2 < 6.25) {
        const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), ahead = dx * fx + dz * fz;
        if (ahead > 0) { const lat = dx * fz - dz * fx, s = lat >= 0 ? -1 : 1; this.yaw += s * Math.min(1, dt * 6) * (1.2 - Math.min(1, Math.abs(lat) / 0.9)); }
      }
    }
    mvx = Math.sin(this.yaw) * sp; mvz = Math.cos(this.yaw) * sp;
    // oyuncuya doğru olan hız bileşenini sil: yanından kayarak geçsin, bizi sürüklemesin
    if (!pl.vehicle && this.state !== 'fight' && !pl.seq) {
      const ox = pl.pos.x - this.pos.x, oz = pl.pos.z - this.pos.z, od = Math.hypot(ox, oz);
      if (od < 1.3 && od > 1e-4) { const nx = ox / od, nz = oz / od, vn = mvx * nx + mvz * nz;
        if (vn > 0) { mvx -= nx * vn; mvz -= nz * vn; const s = (mvx * nz - mvz * nx) >= 0 ? 1 : -1; mvx += nz * s * sp * 0.35; mvz -= nx * s * sp * 0.35; } }
    }
    this.pos.x += mvx * dt; this.pos.z += mvz * dt;
    G.world.collideCircle(this.pos, 0.35, 0);
    this.collideVehicles();
    G.world.collideCircle(this.pos, 0.35, 0);
    if (!pl.vehicle && this.state !== 'fight') {     // kesin ayrım: çakışmayı tamamen yaya çözer
      const ox = this.pos.x - pl.pos.x, oz = this.pos.z - pl.pos.z, d2 = ox * ox + oz * oz, R = 0.74;
      if (d2 < R * R && d2 > 1e-6) { const d = Math.sqrt(d2); this.pos.x += ox / d * (R - d); this.pos.z += oz / d * (R - d); }
    }
    for (const o of G.peds) { if (o === this || o.dead) continue; const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z, d2 = dx * dx + dz * dz;
      if (d2 < 0.49 && d2 > 1e-6) { const d = Math.sqrt(d2), k = (0.7 - d) * 0.5; this.pos.x += dx / d * k; this.pos.z += dz / d * k; } }
    this.checkStuck(dt, sp > 0.5);
    // nişan alırken hareket (yaklaşma / yana kayma): bacaklar yürüsün, kollar nişanda kalsın — 'Aim' klibinde kaymasın
    const aimAnim = anim === 'Aim';
    { const q = this._pp || (this._pp = this.pos.clone()); const mv = dt > 0 ? Math.hypot(this.pos.x - q.x, this.pos.z - q.z) / dt : 0; q.copy(this.pos);
      this._mvS = (this._mvS || 0) + (Math.min(mv, 6) - (this._mvS || 0)) * Math.min(1, dt * 8);
      if (aimAnim && this._mvS > 0.6) { anim = 'Walk'; sp = Math.max(sp, this._mvS); } }
    this.h.play(anim, 0.25, anim === 'Walk' ? Math.max(0.6, Math.abs(sp)) / 1.4 : 1);
    if (this.cop && anim === 'Aim') this.h.play('Aim');
    this.root.position.copy(this.pos); this.root.rotation.set(0, this.yaw, 0);
    // karışımdan sonra: el kaldırma/telefon pozu, polisin silahı
    const aiming = aimAnim;
    // çömelme (siper/diz çökme): street AI crouchWant verir; oyuncunun bacak IK'sı yeniden kullanılır
    this.crK = this.crK || 0; if (this.buckleT > 0) this.buckleT -= dt;
    this.crK += ((this.dead ? 0 : Math.max(this.crouchWant || 0, this.buckleT > 0 ? 0.85 : 0)) - this.crK) * Math.min(1, dt * (this.buckleT > 0 ? 16 : 7));   // bacaktan vurulunca diz çöker, sonra doğrulur
    if (this.state !== 'fight') this.crouchWant = 0;
    this.postExtra = () => {
      if (this.crK > 0.01) this.crouchPose();
      if (this.fa && !this._brawl && this.state !== 'fight') this.fa.g = 0;   // kavga bitti: gard pozu kalmasın
      if (G.street) { if (this.cop && this._brawl) G.street.fightPose(this); else G.street.pose(this); }
      if (this.rig && this.pos.distanceToSquared(G.camera.position) < 2500) {
        const tp = aiming ? (this.aimAt || pp) : null;
        const dir = tp ? new THREE.Vector3(tp.x - this.pos.x, (pl.vehicle ? 0.9 : 1.2) - 1.45, tp.z - this.pos.z).normalize() : new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        this.rig.relax = true; this.rig.update(dt, dir, aiming, this.root, this.yaw);
      }
    };
    const cd2 = this.pos.distanceToSquared(G.camera.position);
    if (this.rig) for (const m of Object.values(this.rig.models)) m.visible = this.rig.kind && cd2 < 2500;
    // uzaktaki yaya: animasyon seyrek güncellenir (birikmiş süreyle; yürüyüş hızı değişmez). 35 m: her kare, 35–70: 2, 70+: 3, görünmüyorsa 6
    const every = !this.root.visible ? 6 : cd2 > 4900 ? 3 : cd2 > 1225 ? 2 : 1;
    this._adt = (this._adt || 0) + dt; this._af = (this._af || 0) + 1;
    if (this._af >= every) { this.h.update(this._adt); this._adt = 0; this._af = 0; }
  }
  dispose() { this.G.scene.remove(this.root); if (this.rig) this.rig.dispose(); }
}

/* ======================= OYUNCU ======================= */
const _probe = new THREE.Vector3();
export const WEAPONS = [
  { id: 'fist', name: '✊ YUMRUK', range: 1.7, dmg: 14, cd: 0.45 },
  { id: 'taser', name: '⚡ ŞOK TABANCASI', range: 9, dmg: 0, cd: 1.6, gun: true },   // gerçek taser ~4.5–7.6 m; oyun için 9 m
  { id: 'pistol', name: '🔫 TABANCA', range: 120, dmg: 22, cd: 0.2, ammo: 'ammo', gun: true, auto: true, magSize: 18, rel: 1.5 },
  { id: 'shotgun', name: '💥 POMPALI', range: 45, dmg: 12, cd: 0.85, ammo: 'shells', gun: true, pellets: 8, magSize: 8, rel: 2.8 },
  { id: 'smg', name: '🔥 HAFİF MAKİNELİ', range: 80, dmg: 15, cd: 0.075, ammo: 'ammo', gun: true, auto: true, bloom: 0.0045, kick: 0.007, magSize: 40, rel: 2.0 },
  { id: 'rifle', name: '🎯 PİYADE TÜFEĞİ', range: 160, dmg: 30, cd: 0.11, ammo: 'rifleAmmo', gun: true, auto: true, bloom: 0.006, kick: 0.012, magSize: 35, rel: 2.4 },
  { id: 'knife', name: '🔪 BIÇAK', range: 1.9, dmg: 36, cd: 0.42, melee: true },
];

// kullanıcının kahraman modeli (models/gta/hero.glb) varsa oyuncu o olur; ?hero=0 ile eski doktor
const A_HERO = () => (ASSETS.hero && !/[?&]hero=0/.test(location.search) ? 'hero' : 'doctor');
// telefon görüşmesi: sol el telefonu kulağa götürür, görüşme bitince indirir
const PALM_SIGN = 1;
const _phA = new THREE.Vector3(), _phB = new THREE.Vector3(), _phF = new THREE.Vector3(), _phR = new THREE.Vector3(), _phY = new THREE.Vector3(0, 1, 0);
export class Player {
  phoneStep(dt) {
    const G = this.G, want = !this.vehicle && !this.craft && !this.dead && G.onPhone && G.onPhone() ? 1 : 0;
    this.phK = damp(this.phK || 0, want, want ? 3.2 : 4.5, dt);   // ~0.6 sn kaldır, ~0.5 sn indir
    if (this.phK < 0.01 && !want) { this.phK = 0; this.h.gripL = 0; if (this.phoneObj) this.phoneObj.visible = false; return; }
    const bp = this.h.post; this.h.post = (t) => { bp && bp(t); this.phonePose(); };
  }
  // pencere açıkken (konuşma kutusu) oyun duraklar: yalnız telefon pozu ve mixer ilerler
  phoneTick(dt) { if (this.vehicle || this.craft || this.seq) return; this.h.post = null; this.phoneStep(dt); this.h.update(dt); }
  phonePose() {
    const k = this.phK, b = (n) => this.h.bone && this.h.bone(n);
    const up = b('upperarm.L'), fo = b('forearm.L'), ha = b('hand.L'), head = b('head'); if (!up || !fo || !ha || !head) return;
    this.root.updateMatrixWorld(true);
    _phF.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); _phR.crossVectors(_phF, _phY);   // _phR: sağ; sol = -_phR
    // gerçek tutuş: dirsek aşağıda ve göğsün önünde, önkol dik, el kulağın hemen dışında telefonu kavrar
    const hd = head.getWorldPosition(_phA);
    const ear = hd.clone().addScaledVector(_phR, -0.085).addScaledVector(_phF, 0.045); ear.y += 0.05;            // kulak
    const grip = ear.clone().addScaledVector(_phR, -0.045).addScaledVector(_phF, 0.035); grip.y -= 0.07;        // el bileği: kulağın dışı, biraz aşağı-önü
    const rest = ha.getWorldPosition(_phB);
    const e = k * k * (3 - 2 * k), tgt = rest.lerp(grip, e);
    const pole = new THREE.Vector3(0, -1, 0).addScaledVector(_phF, 0.95).addScaledVector(_phR, -0.2);           // dirsek: aşağı-öne
    const fingers = _phY.clone().addScaledVector(_phF, -0.3).addScaledVector(_phR, 0.15);                        // parmaklar yukarı, hafif geriye ve başa doğru
    solveArm(up, fo, ha, tgt, pole, e > 0.5 ? fingers : null);
    // avucu yanağa çevir: parmak ekseni etrafında, avuç normali başa bakana dek döndür
    const mid = b('f_middle.01.L'), ix = b('f_index.01.L'), pk = b('f_pinky.01.L');
    if (mid && ix && pk && e > 0.05) {
      const hw = ha.getWorldPosition(new THREE.Vector3()), ax = mid.getWorldPosition(new THREE.Vector3()).sub(hw).normalize();
      const across = pk.getWorldPosition(new THREE.Vector3()).sub(ix.getWorldPosition(new THREE.Vector3()));
      const palm = new THREE.Vector3().crossVectors(ax, across).normalize().multiplyScalar(PALM_SIGN);
      const toHead = hd.clone().sub(hw); toHead.addScaledVector(ax, -toHead.dot(ax)).normalize();
      palm.addScaledVector(ax, -palm.dot(ax)).normalize();
      let ang = Math.acos(Math.max(-1, Math.min(1, palm.dot(toHead)))); if (new THREE.Vector3().crossVectors(palm, toHead).dot(ax) < 0) ang = -ang;
      const q = new THREE.Quaternion().setFromAxisAngle(ax, ang * e), wq = ha.getWorldQuaternion(new THREE.Quaternion()), pq = ha.parent.getWorldQuaternion(new THREE.Quaternion());
      ha.quaternion.copy(pq.invert().multiply(q.multiply(wq))); ha.updateMatrixWorld(true);
    }
    this.h.gripL = e * 0.8;   // parmaklar telefonu kavrar
    if (!this.phoneObj) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.158, 0.012), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.35, metalness: 0.5 }));
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.138), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.75, 1.0), side: THREE.DoubleSide })); scr.position.z = 0.0065;
      g.add(body, scr); g.traverse((o) => { o.frustumCulled = false; }); this.G.scene.add(g); this.phoneObj = g;
    }
    // telefon avuçta, ekranı yüze dönük, dik
    // telefon: kulakta ekran yanağa dönük; elde gelirken elden kulağa kayar; alt ucu ağza doğru eğik
    const hp = ha.getWorldPosition(_phB), ph = this.phoneObj;
    ph.visible = e > 0.08;
    const atEar = ear.clone().addScaledVector(_phR, -0.012).addScaledVector(_phF, 0.02);
    ph.position.copy(hp).lerp(atEar, 0.45 + 0.4 * e);   // avuç ile kulak arası
    ph.rotation.set(0, this.yaw - Math.PI / 2, 0); ph.rotateZ(0.5 * e);
  }
  constructor(G, x, z) {
    this.G = G;
    // ortak zemin kancası: arazi (G.terrain.h) + takılabilir platformlar (G.floorFns: feribot güvertesi vb.)
    G.floorFns = G.floorFns || [];
    if (!G.floorAt) G.floorAt = (x, z, y) => { let f = G.terrain && G.terrain.h ? G.terrain.h(x, z) : 0; for (const fn of G.floorFns) { const v = fn(x, z, y); if (v != null && v <= y + 0.45 && v > f) f = v; } return f; };
    this.h = humanModel(A_HERO(), { skin: 0xe0ac86, shirt: 0x138c8c, pants: 0x138c8c, shoes: 0xf4f4f4, hair: 0x1a1a1a, coat: 0xf4f6f8 });
    this.root = this.h.root; G.scene.add(this.root);
    this.pos = new THREE.Vector3(x, 0, z); this.yaw = Math.PI; this.vy = 0; this.vel = new THREE.Vector3();
    this.hp = 100; this.armor = 0; this.vehicle = null; this.weapon = 0; this.ammo = 0; this.shells = 0; this.rifleAmmo = 0; this.cd = 0; this.aimT = 0;
    this.owned = { fist: true, taser: true, pistol: false, shotgun: false, smg: false, rifle: false, knife: true };
    this.camYaw = Math.PI; this.camPitch = 0.28; this.camDist = 5.2;
    this.dead = false;
    this.rig = new GunRig(G, this.h);
    // bıçak (kullanıcı modeli): sağ ele soketle takılır (el_soketi.json, Mixamo RightHand'e göre)
    if (ASSETS.w_knife) { const k = SkeletonUtils.clone(ASSETS.w_knife.scene); k.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      const hb = this.h.bone('hand.R'); this.knifeObj = k; k.visible = false;
      if (hb) { hb.add(k); k.position.set(-0.0237, 0.072, 0.0149); k.quaternion.set(0.6796474, 0.1951394, -0.1951395, 0.6796474); this.root.updateMatrixWorld(true); const ws = hb.getWorldScale(new THREE.Vector3()); k.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); k.position.multiply(k.scale); } }
  }
  get gunOut() { const w = WEAPONS[this.weapon]; return !!w.gun && w.id !== 'taser'; }
  setWeapon(id) { const i = WEAPONS.findIndex((w) => w.id === id); if (i < 0) return; if (!this.owned[id]) { this.G.hud.toast(WEAPONS[i].name, id === 'shotgun' || id === 'smg' || id === 'rifle' ? 'Bu silahın yok. Av & Silah Bayii ya da haritadaki silah noktaları (turuncu).' : 'Tabancan yok. Haritadaki turuncu silah noktaları, ölen polisler ya da Av & Silah Bayii.', 'bad'); return; } if (this.weapon !== i) { this.weapon = i; this.G.audio.reload && this.G.audio.reload(); } this.G.hud.weapon(); }
  reload() {
    const G = this.G, w = WEAPONS[this.weapon]; if (!w.magSize || this.reloadT > 0) return;
    this.mag = this.mag || {}; const cur = this.mag[w.id] ?? 0, tot = this[w.ammo] || 0;
    if (cur >= w.magSize || tot <= cur) return;
    if (this.rig && this.rig.playAnim) this.rig.playAnim(cur <= 0 ? 'Bos_Sarjor_Degistir' : 'Sarjor_Degistir', w.rel || 1.5);   // silahın kendi şarjör animasyonu
    this.reloadT = this.reloadDur = w.rel * (cur > 0 ? 0.85 : 1); this.reloadW = w.id;   // taktik doldurma (namluda mermi varken) daha hızlı
    G.audio.reload && G.audio.reload();
    G.audio.magOut && G.audio.magOut(); G.later(this.reloadT * 0.62, () => G.audio.magIn && G.audio.magIn());
  }
  // çömelme: kök 0,45 m aşağı, ayaklar yerde kalsın diye bacaklar IK ile bükülür, gövde öne eğilir
  crouchPose() {
    // iki kemikli ters kinematik (dünya uzayında): kalça aşağı iner, ayaklar yerde bulundukları noktada kalır,
    // dizler karakterin baktığı yöne bükülür; gövde hafifçe öne eğilir. Kemiklerin yerel eksenlerinden bağımsızdır.
    const k = this.crK || 0; if (k < 0.01) return;
    const h = this.h, b = (n) => h.bone(n), root = this.root;
    this._crMem = this._crMem || new Map();
    const touch = ['thigh.L', 'shin.L', 'foot.L', 'thigh.R', 'shin.R', 'foot.R', 'spine'].map(b).filter(Boolean);
    // animasyon bu kemiği bu kare yazmadıysa (hâlâ bizim yazdığımız değer) asıl değere dön: dönüşler birikmesin
    for (const bone of touch) { const m = this._crMem.get(bone); if (m && bone.quaternion.equals(m.w)) bone.quaternion.copy(m.o); }
    const orig = new Map(touch.map((bone) => [bone, bone.quaternion.clone()]));
    root.updateMatrixWorld(true);
    const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const wp = (o) => o.getWorldPosition(V());
    // ayakların (bilek) şimdiki dünya konumu ve yönü: hedef bunlar
    const legs = ['L', 'R'].map((S) => { const th = b('thigh.' + S), sh = b('shin.' + S), ft = b('foot.' + S); return th && sh && ft ? { th, sh, ft, T: wp(ft), FQ: ft.getWorldQuaternion(Q()) } : null; }).filter(Boolean);
    if (!this._legL && legs[0]) { const g = legs[0]; this._legL = [wp(g.th).distanceTo(wp(g.sh)), wp(g.sh).distanceTo(g.T)]; }
    const [L0, L1] = this._legL || [0.45, 0.45];
    root.position.y -= 0.42 * k; root.updateMatrixWorld(true);
    // kemiği, çocuğunun dünya konumu "from" yönünden "to" yönüne bakacak şekilde dünya uzayında döndür
    const aim = (bone, child, to) => {
      const A = wp(bone), cur = wp(child).sub(A).normalize(), want = to.clone().sub(A).normalize();
      const d = Q().setFromUnitVectors(cur, want), bw = bone.getWorldQuaternion(Q()), pw = bone.parent.getWorldQuaternion(Q());
      bone.quaternion.copy(pw.invert().multiply(d.multiply(bw))); bone.updateMatrixWorld(true);
    };
    for (const g of legs) {
      const H = wp(g.th), toT = g.T.clone().sub(H); let dd = toT.length(); const dir = toT.clone().normalize();
      dd = Math.min(dd, (L0 + L1) * 0.999);
      const a = (L0 * L0 - L1 * L1 + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, L0 * L0 - a * a));
      const pole = fwd.clone().addScaledVector(dir, -fwd.dot(dir)); if (pole.lengthSq() < 1e-6) pole.copy(fwd); pole.normalize();
      const K = H.clone().addScaledVector(dir, a).addScaledVector(pole, hh);
      aim(g.th, g.sh, K);
      aim(g.sh, g.ft, H.clone().addScaledVector(dir, dd));
      // ayak dünya yönünü koru (yere düz basar)
      const pw = g.ft.parent.getWorldQuaternion(Q()); g.ft.quaternion.copy(pw.invert().multiply(g.FQ.clone())); g.ft.updateMatrixWorld(true);
    }
    // gövde öne: dünya ekseni (yukarı × ileri) etrafında
    const sp = b('spine');
    if (sp) { const ax = new THREE.Vector3(fwd.z, 0, -fwd.x), d = Q().setFromAxisAngle(ax, 0.32 * k), bw = sp.getWorldQuaternion(Q()), pw = sp.parent.getWorldQuaternion(Q());
      sp.quaternion.copy(pw.invert().multiply(d.multiply(bw))); }
    // kısmi geçiş (k < 1): asıl pozla karıştır
    if (k < 0.999) for (const bone of touch) if (bone !== sp) bone.quaternion.copy(orig.get(bone).clone().slerp(bone.quaternion, k));
    for (const bone of touch) this._crMem.set(bone, { o: orig.get(bone), w: bone.quaternion.clone() });
  }
  // araç çarpması: kaputa vurup kısa bir savrulma, yere düşüp yuvarlanma, sonra kalkış (ölürse yerde kalır)
  carThrow(v) {
    const sp = v.speed, dir = new THREE.Vector3(v.vx, 0, v.vz).normalize();
    this.fly = { vel: new THREE.Vector3(v.vx * 0.55, 2.6 + Math.min(3.4, sp * 0.15), v.vz * 0.55), y: 0.05, t: 0, rot: 0, spin: 5 + sp * 0.25, roll: (Math.random() - 0.5) * 3, ground: false, rest: 0, face: Math.atan2(dir.x, dir.z) };
    this.rig && this.rig.set(null); this.vel.set(0, 0, 0);
    this.h.force ? this.h.force('Dead', 0.1) : this.h.play('Dead', 0.1);
    this.G.audio.crash && this.G.audio.crash(Math.min(1, 0.25 + sp / 40), this.pos); this.G.audio.hurt && this.G.audio.hurt(this.pos, 0.8);
    this.G.gore && this.G.gore.spray && sp > 12 && this.G.gore.spray(this.pos.clone().setY(1), dir, 0.6);
  }
  flyUpdate(dt) {
    const F = this.fly, G = this.G;
    F.t += dt;
    if (!F.ground) {
      F.vel.y -= 16 * dt; F.y += F.vel.y * dt;
      this.pos.x += F.vel.x * dt; this.pos.z += F.vel.z * dt;
      if (G.world.collideCircle(this.pos, 0.38, Math.max(0, F.y))) { F.vel.x *= -0.25; F.vel.z *= -0.25; }
      F.rot = Math.min(Math.PI / 2, F.rot + F.spin * dt * 0.35);
      if (F.y <= 0) { F.y = 0; if (F.vel.y < -4) { F.vel.y *= -0.22; G.shake(0.15); G.audio.punch && G.audio.punch(); } else { F.ground = true; F.vel.y = 0; } }
    } else {
      const hs = Math.hypot(F.vel.x, F.vel.z), dec = Math.min(hs, 9 * dt);
      if (hs > 0.01) { F.vel.x *= (hs - dec) / hs; F.vel.z *= (hs - dec) / hs; }
      this.pos.x += F.vel.x * dt; this.pos.z += F.vel.z * dt; G.world.collideCircle(this.pos, 0.38, 0);
      F.rot = Math.min(Math.PI / 2, F.rot + 4 * dt);
      if (hs < 0.1) F.rest += dt;
    }
    const fl0 = G.floorAt ? G.floorAt(this.pos.x, this.pos.z, this.pos.y) : 0; this.pos.y = fl0;
    // gövde: sırtüstü düşer, yerdeyken kalça yerde kalsın
    const lie = F.rot / (Math.PI / 2);
    this.root.position.set(this.pos.x, fl0 + Math.max(0, F.y) + 0.14 * lie, this.pos.z);
    this.root.rotation.set(-F.rot, F.face + Math.PI, F.roll * (1 - lie) * 0.3, 'YXZ');
    this.h.play('Idle', 0.3); this.h.update(dt);
    if (this.dead) { if (F.ground && F.rest > 0.3) { this.fly = null; this.downDeadClip = false; this.downT = 1; } return true; }
    if (F.ground && F.rest > 1.1) {   // kalk
      this.fly = null; this.yaw = F.face + Math.PI; this.root.rotation.set(0, this.yaw, 0); this.root.position.copy(this.pos);
      G.hud.toast('ARABA ÇARPTI', 'Kaputun üstünden asfalta savruldun. Dikkat et!', 'bad');
      return false;
    }
    return true;
  }
  hurt(d) {
    if (this.dead || this.G.god) return;
    if (this.armor > 0) { const a = Math.min(this.armor, d * 0.7); this.armor -= a; d -= a; }
    this.hp -= d; this.G.hud.flash();
    if (this.G.noDie && this.hp < 8) this.hp = 8;   // final sahnesi: son konuşma oynanmadan ölünmez
    if (this.hp <= 0) { this.hp = 0; this.G.die(); }
  }
  carCtrl(v) {
    const I = this.G.input;
    let thr = (I.k('KeyW') || I.k('ArrowUp') ? 1 : 0) - (I.k('KeyS') || I.k('ArrowDown') ? 1 : 0) + I.touchY;
    const steer = (I.k('KeyA') || I.k('ArrowLeft') ? 1 : 0) - (I.k('KeyD') || I.k('ArrowRight') ? 1 : 0) - I.touchX;
    return { thr: clamp(thr, -1, 1), steer: clamp(steer, -1, 1), hb: I.k('Space') || I.tb.jump };
  }
  // --- araca binme: kapıya yürü -> (gerekirse sürücüyü indir) -> kapıyı aç, otur, kapat ---
  enterVehicle(v, instant = false) {
    if (this.seq || this.vehicle) return;
    if (instant) { this.finishEnter(v); return; }
    const prevMode = v.mode;
    if (v.driver === 'npc') {
      if (v.speed > 11) { this.G.hud.toast && this.G.hud.toast('ÇOK HIZLI', 'Araç bu hızda durdurulamaz: önünü kes ya da yavaşlamasını bekle.', 'bad'); return; }
      v.mode = 'held'; this.G.audio.horn && this.G.audio.horn(v.pos, 0.7);   // sürücü panikle frene basar
    }
    // en yakın kapı; sağ kapıdan binilirse sürücü koltuğuna kayılır
    const dl = v.doorWorld(1), dr = v.doorWorld(-1);
    const free = (q) => { const t = q.clone(); return !this.G.world.collideCircle(t, 0.35, 0); };
    let side = this.pos.distanceTo(dl) <= this.pos.distanceTo(dr) ? 1 : -1;
    if (!free(side > 0 ? dl : dr)) side = -side;
    // yol noktaları aracın YEREL ekseninde saklanır: araç fren yaparken kayarsa hedef de onunla gider
    this.seq = { mode: 'toDoor', v, t: 0, prevMode, side, path: v.pathToDoor(this.pos, side).map((q) => v.toLocal(q)) };
  }
  // alçak tavanlı (spor / yarış) arabada kafa tavandan çıkmasın: oturunca başın üstünü tavanın altına indir (gerekirse koltuğu yatır)
  fitHead(v) {
    const head = this.h.bone && this.h.bone('head'); if (!head) return;
    // tavanı kafanın TAM ÜSTÜNDEN ölç (görünen gövde parçalarına aşağı doğru ışın): alçak tavanlı
    // hazır modellerde kutu ölçümü yanıltıyordu. Gerekirse koltuğu (sürücüyü) yeterince alçalt.
    if (v._roofLocal === undefined) {
      if ((v._fitWait = (v._fitWait || 0) + 1) < 4) { this.root.position.y = v.seatLocal().y; return; }   // oturuş pozu ve matrisler otursun
      v.root.updateMatrixWorld(true);
      const ms = []; v.root.traverse((o) => { if (!o.isMesh || o === v.beam || this.root.getObjectById(o.id)) return;
        for (let q = o; q; q = q.parent) if (!q.visible) return;
        const mt = Array.isArray(o.material) ? o.material[0] : o.material; if (mt && mt.transparent && mt.opacity < 0.3) return; ms.push(o); });
      const hw = head.getWorldPosition(new THREE.Vector3());
      const rc = new THREE.Raycaster(new THREE.Vector3(hw.x, hw.y + 3, hw.z), new THREE.Vector3(0, -1, 0), 0, 6);
      const hit = rc.intersectObjects(ms, false)[0];
      if (!hit && v._fitWait < 30) return;   // ıskaladıysa sonraki karelerde yeniden dene
      if (hit) v._roofLocal = v.root.worldToLocal(hit.point.clone()).y;
      else {   // cam tavan vb.: kafanın hizasındaki görünür gövde parçalarının en üstü (yerel kutu)
        let top = null; const hl = v.root.worldToLocal(hw.clone()), bb = new THREE.Box3();
        for (const o of ms) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
          const mn = v.root.worldToLocal(bb.min.clone()), mx = v.root.worldToLocal(bb.max.clone());
          if (hl.x > Math.min(mn.x, mx.x) && hl.x < Math.max(mn.x, mx.x) && hl.z > Math.min(mn.z, mx.z) && hl.z < Math.max(mn.z, mx.z) && Math.max(mn.y, mx.y) < hl.y + 1.2) top = Math.max(top ?? -9, Math.max(mn.y, mx.y)); }
        v._roofLocal = top;
      }
      v._seatDrop = 0; v._fitT = 0; v._fitDone = false; v._seatBack = 0; v._reachDone = false; v._reachOk = 0; v._reachT = 0;
    }
    const seatAt = () => { const s = v.seatLocal(); this.root.position.y = s.y - (v._seatDrop || 0); this.root.position.z = s.z - (v._seatBack || 0); this.root.rotation.x = 0; };
    if (v._roofLocal == null || (v._fitDone && v._reachDone)) { seatAt(); return; }
    if (v._fitDone) { this.fitReach(v); seatAt(); return; }
    const top = v.root.worldToLocal(head.getWorldPosition(new THREE.Vector3())).y + 0.14;   // başın tepesi (araç ekseninde)
    const over = top - (v._roofLocal - 0.04);
    if (over > 0.004) v._seatDrop = Math.min(0.4, v._seatDrop + over * 0.6);
    else if (++v._fitT > 40) v._fitDone = true;   // ~40 kare sığdıysa sabitle
    seatAt();
  }
  // biniş/inişte kapı boşluğundan geçerken kafa alçak tavan kenarına girmesin: başın hemen üstündeki gövde yüzeyini ölç,
  // gerekirse gövdeyi o kadar eğdir (sonda koltuk ölçümü devralır). k: 0 kapıda, 1 koltukta
  duckUnder(v, s, k) {
    const hd = this.h.bone && this.h.bone('head'); if (!hd || !v.skin) return;
    if (!s.duckMs) { s.duckMs = []; s.duck = 0; const D = [v.doors && v.doors.FL, v.doors && v.doors.FR];
      v.skin.traverse((o) => { if (!o.isMesh) return; for (let q = o; q; q = q.parent) if (D.includes(q)) return; s.duckMs.push(o); }); }
    this.root.updateMatrixWorld(true);
    const hw = hd.getWorldPosition(new THREE.Vector3()), rc = new THREE.Raycaster(hw.clone().setY(hw.y + 2), new THREE.Vector3(0, -1, 0), 0, 4);
    const h = rc.intersectObjects(s.duckMs, false).find((x) => x.point.y > hw.y - 0.02 && x.point.y < hw.y + 0.6);   // yalnız başın üstündeki yüzey (torpido/eşik değil)
    const need = h ? Math.max(0, hw.y + 0.15 - (h.point.y - 0.03)) : 0;
    s.duck = Math.min(0.45, k > 0.85 ? s.duck * 0.85 : Math.max(s.duck * 0.97, need));   // koltuğa yaklaşınca bırak
    this.root.position.y -= s.duck;
  }
  // alçak/kısa kabinli gövdede eller-kollar ön camdan ya da kapı direğinden dışarı taşmasın: dışarıdan kemiğe ışın at,
  // kemik gövdenin dış yüzeyinin önündeyse koltuğu biraz geri al (en çok 35 cm)
  // Oturunca el/parmak/kafa ön camdan ya da yandan dışarı taşıyor mu? Dışarıdan kemiğe ışın atılır; taşıyorsa koltuk geri kayar.
  // Işın testi pahalı (yüksek çözünürlüklü gövde): her karede yalnız birkaç kemik ölçülür, tam tur bitince karar verilir.
  fitReach(v) {
    v.root.updateMatrixWorld(true);
    if (!v._reachMs) { v._reachMs = []; v.root.traverse((o) => { if (!o.isMesh || o === v.beam || this.root.getObjectById(o.id)) return; for (let q = o; q; q = q.parent) if (!q.visible) return; v._reachMs.push(o); }); }
    if (!v._reachBones) {   // el bilekleri ve parmak uçları (zincirin son kemikleri)
      const bs = [];
      // kafa burada ölçülmez: cam ışına görünmez; tavan payını fitHead ayarlar
      for (const n of ['hand.L', 'hand.R']) { const b = this.h.bone(n); if (!b) continue; bs.push(b);
        if (n.startsWith('hand')) b.traverse((o) => { if (o.isBone && o !== b && !o.children.some((c) => c.isBone)) bs.push(o); }); }
      v._reachBones = bs; v._reachI = 0; v._reachOut = false;
    }
    const rc = new THREE.Raycaster(), P0 = new THREE.Vector3(), W = new THREE.Vector3(), B = v._reachBones;
    for (let k = 0; k < 3 && v._reachI < B.length && !v._reachOut; k++) {
      const bn = B[v._reachI++]; bn.getWorldPosition(W); const L = v.root.worldToLocal(W.clone());
      for (const [ax, s] of [['z', 1], ['x', Math.sign(L.x) || 1]]) {
        const o = L.clone(); o[ax] = s * 4; v.root.localToWorld(P0.copy(o));
        rc.set(P0, W.clone().sub(P0).normalize()); rc.far = P0.distanceTo(W);
        const h = rc.intersectObjects(v._reachMs, false)[0];
        if (!h || s * (L[ax] - v.root.worldToLocal(h.point.clone())[ax]) > (ax === 'z' ? -0.06 : 0)) { v._reachOut = true; break; }   // önde 6 cm pay (parmak eti); yanda kapıya değmesi sorun değil
      }
    }
    if (!v._reachOut && v._reachI < B.length) return;   // tur sürüyor
    const out = v._reachOut; v._reachI = 0; v._reachOut = false;
    v._reachN = (v._reachN || 0) + 1;
    const finish = () => { v._reachDone = true; v._reachMs = null; v._reachBones = null; v._reachN = 0; };
    if (out && (v._seatBack || 0) < 0.35 && v._reachN < 16) { v._seatBack = (v._seatBack || 0) + 0.025; v._reachOk = 0; }
    else if (!out && ++v._reachOk > 1) finish();   // iki temiz tur yeter
    else if (out) finish();
  }
  attachToSeat(v) {
    const parent = v.bodyNode || v.root;
    parent.add(this.root);
    this.root.position.copy(v.seatLocal()); this.root.rotation.set(0, 0, 0);
  }
  finishEnter(v) {
    const G = this.G;
    v.driver = 'player'; v.mode = 'player'; v.beam.visible = true;
    if (v.kind === 'police' || v.kind === 'ambulance') v.sirenOn = false;
    this.vehicle = v; this.seq = null; v._fitWait = 0; if (v._roofLocal === null) v._roofLocal = undefined;
    // önceki iniş (CarExit) animasyonu bitince de tam ağırlıkla takılı kalıyordu: oturuşa karışıp kafayı tavandan çıkarıyordu → diğer animasyonları kes
    if (v.hasSit && this.h.has('Sit')) { this.attachToSeat(v); if (this.h.force) { this.h.anim = null; this.h.force('Sit', 0); } else this.h.play('Sit', 0.15); this.root.visible = true; }
    else this.root.visible = false;
    G.onEnterVehicle && G.onEnterVehicle(v);
  }
  jackDriver(v, side = 1, at = null) {
    const G = this.G;
    const d = v.doorWorld(side);
    if (v.npcDriver) { (v.bodyNode || v.root).remove(v.npcDriver.root); v.npcDriver = null; }
    // sürücüyü yakasından tutup kapı boşluğundan dışarı, oyuncunun yanından arkaya doğru savur
    const out = v.toWorld(Math.sign(v.doorLocal(side).x), 0).sub(v.pos).normalize();
    // koltuktan dışarı çekilip kapının arkasına, yere indirilir (savrulmaz)
    const rear = v.toWorld(0, -1).sub(v.pos);
    const dir = out.clone().addScaledVector(rear, 0.12).normalize();
    const st = at ? at.clone() : v.toWorld(v.doorLocal(side).x * 0.45, v.doorLocal(side).z - 0.35);
    let p = G.spawnPed(st.x, st.z, { cop: v.kind === 'police' });
    if (!p) { p = new Ped(G, st.x, st.z, { cop: v.kind === 'police' }); G.peds.push(p); }
    p.throwOut(dir, at ? 2.9 + Math.random() * 0.6 : 3.4 + Math.random() * 0.5, at ? 0.75 : 0.85, at ? 1.9 : 2.1); p.thrown.spin = (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random()); this._jacked = p;   // omuzla itilip yere savrulur
    this.h.oneShot && this.h.oneShot('Punch');   // sürüklenen sürücü yere savrulur
    G.shake(0.06); G.audio.punch(p.pos, 1);
    if (G.street) G.street.event(p.pos, 'jack', this);
    if (v.kind === 'police') G.crime(2, 'polis aracı'); else if (G.copsNear(v.pos, 60)) G.crime(1, 'araç hırsızlığı');
    G.hud.toast('ARAÇ ÇALINDI', v.kind === 'police' ? 'Polis aracı! Şimdi yandın.' : 'Sürücüyü yakasından tutup kapıdan aşağı çektin.', 'bad');
    v.driver = null;
  }
  exitVehicle(force = false) {
    const v = this.vehicle; if (!v || this.seq) return;
    const G = this.G;
    if (!force && v.speed > 4) {
      if (v.speed < 11) return;                 // orta hızda inilmez
      force = true;                              // hızlıyken atla!
      this.hurt(Math.min(35, v.speed * 1.2)); G.hud.toast('ARAÇTAN ATLADIN', 'Asfaltta yuvarlandın. Araba yoluna devam ediyor…', 'bad');
    }
    v.driver = null; v.mode = 'parked';
    this.vehicle = null;
    if (!force && v.hasSit && this.h.has('CarExit')) {
      this.seq = { mode: 'exit', v, t: 0, dur: this.h.duration('CarExit') };
      this.h.force('CarExit', 0.1); v.doorT.FL = 1; G.audio.doorOpen();
    } else this.placeOutside(v);
    G.onExitVehicle && G.onExitVehicle(v);
  }
  placeOutside(v, at = null) {
    const G = this.G; let d = at ? at.clone() : v.doorWorld(1);
    if (!at) { const t = d.clone(); if (G.world.collideCircle(t, 0.35, 0)) d = v.doorWorld(-1); }
    G.scene.attach(this.root);
    this.pos.set(d.x, G.floorAt ? G.floorAt(d.x, d.z, (v.pos.y || 0) + 0.3) : 0, d.z); G.world.collideCircle(this.pos, 0.4);
    this.yaw = v.yaw; this.root.visible = true; this.root.rotation.set(0, this.yaw, 0);
    this.seq = null; if (at) { this.h.force('Idle', 0); this.root.position.copy(this.pos); this.h.update(0); } else this.h.play('Idle', 0.2); v.doorT.FL = 0;
    G.audio.doorClose();
  }
  runSeq(dt) {
    const G = this.G;
    // çatışma sırasında (son 8 sn ateş) ya da aranırken: kapıya koşma, kapı açma, gasp ve oturma ~1.8x hızlı
    if (G.wanted > 0 || G.t - (G.gunfireT ?? -99) < 8) dt *= 1.8;
    const s = this.seq, v = s.v; s.t += dt;
    if (v.hp <= -50) { if (v.mode === 'held') v.mode = s.prevMode || 'traffic'; this.seq = null; G.scene.attach(this.root); this.root.visible = true; return; }
    if (s.mode === 'toDoor') {
      const door = s.side > 0 ? 'FL' : 'FR';
      if (v.driver === 'npc' && (this.pos.distanceTo(v.pos) > 9 || (v.mode !== 'held' && v.speed > 3))) {   // araç kaçtı
        this.seq = null; if (v.mode === 'held') { v.mode = s.prevMode || 'traffic'; if (v.ai) v.ai.edge = null; } this.h.play('Idle', 0.2); return;
      }
      // son nokta: kapının açılma yayının ARKASI (kapı vücudun içinden geçmesin)
      if (!s.preL) { const D0 = v.doorLocal(s.side); s.preL = { x: D0.x - Math.sign(D0.x) * 0.05, z: D0.z - 0.8 }; }
      const wL = s.path.length > 1 ? s.path[0] : s.preL, wp = v.toWorld(wL.x, wL.z), dx = wp.x - this.pos.x, dz = wp.z - this.pos.z, dist = Math.hypot(dx, dz);
      const rolling = v.speed > 1.2;   // araç hâlâ kayıyorsa kapıya varınca bekle, durunca aç
      if ((dist < 0.22 && !(rolling && s.path.length <= 1 && s.t < 4)) || (s.t > 6)) {
        if (s.path.length > 1 && s.t <= 5) { s.path.shift(); return; }
        const p0 = v.toWorld(v.doorLocal(s.side).x - Math.sign(v.doorLocal(s.side).x) * 0.05, v.doorLocal(s.side).z - 0.8); this.pos.set(p0.x, 0, p0.z); this.yaw = v.yaw;
        if (v.driver === 'npc' && v.driverDead && v.dropBody) { v.dropBody(); }   // ölü sürücü: ceset önce kapıdan düşer, sen normal binersin
        if (v.driver === 'npc') { s.mode = 'jack'; s.t = 0; v.doorT[door] = 1; v.doorSlow = 1.7; G.audio.doorOpen(); this.h.play('Idle', 0.2); return; }   // kapıyı yavaşça aç
        s.mode = 'reach'; s.t = 0; v.doorT[door] = 1; v.doorSlow = 3.2; G.audio.doorOpen(); this.h.play('Idle', 0.15); return;   // kolu tut, kapıyı çek
      }
      const sp = Math.min(dist / dt, s.path.length > 1 || dist > 3 || rolling ? 5.6 + v.speed : 2.4);
      this.pos.x += dx / dist * sp * dt; this.pos.z += dz / dist * sp * dt;
      this.yaw += angDiff(this.yaw, dist > 0.5 || s.path.length > 1 ? Math.atan2(dx, dz) : v.yaw) * Math.min(1, dt * 10);
      G.world.collideCircle(this.pos, 0.3, 0);
      // gövdeye girme: araç dikdörtgeninden dışarı it
      const L = v.toLocal(this.pos), hw = v.spec.wid / 2 + 0.3, hl = v.spec.len / 2 + 0.3;
      if (Math.abs(L.x) < hw && Math.abs(L.z) < hl) { const px = hw - Math.abs(L.x), pz = hl - Math.abs(L.z); const q = px < pz ? v.toWorld(Math.sign(L.x || 1) * hw, L.z) : v.toWorld(L.x, Math.sign(L.z || 1) * hl); this.pos.x = q.x; this.pos.z = q.z; }
      this.h.play(sp > 4 ? 'Run' : 'Walk', 0.15); this.h.update(dt);
      this.root.position.copy(this.pos); this.root.rotation.set(0, this.yaw, 0);
      if (G.input.k('KeyS') && s.t > 0.3) { this.seq = null; if (v.mode === 'held') { v.mode = s.prevMode || 'traffic'; v.ai.edge = null; } }
      return;
    }
    if (s.mode === 'reach') {          // kapı koluna uzan, kapıyı açarken elin kolda kalsın
      this.yaw += angDiff(this.yaw, v.yaw) * Math.min(1, dt * 10);
      const k = Math.min(1, s.t / 0.12) * (s.t > 0.48 ? Math.max(0, 1 - (s.t - 0.48) / 0.1) : 1);
      this.h.post = () => this.handToDoor(v, s.side, k); this.h.update(dt); this.h.post = null;
      this.root.position.copy(this.pos); this.root.rotation.set(0, this.yaw, 0);
      if (s.t > 0.58) { v.doorSlow = 0; s.mode = 'step'; s.t = 0; }
      return;
    }
    if (s.mode === 'step') {           // açılan kapının boşluğuna adım at
      const d = v.doorWorld(s.side), k = Math.min(1, s.t / 0.38);
      if (!s.from) s.from = this.pos.clone();
      this.pos.lerpVectors(s.from, d, k * k * (3 - 2 * k)); this.yaw += angDiff(this.yaw, v.yaw) * Math.min(1, dt * 10);
      this.h.play('Walk', 0.12, 0.9); this.h.update(dt);
      this.root.position.copy(this.pos); this.root.rotation.set(0, this.yaw, 0);
      if (k >= 1) { this.pos.copy(d); this.beginEnter(v); }
      return;
    }
    if (s.mode === 'jack') {
      // 0–0.55 kapıyı aç · 0.55 yakasından tut · 0.6–1.2 sürücüyü koltuktan kapı boşluğuna sürükle (oyuncu geri adım atar) · 1.2 yere bırak
      if (!s.init) { s.init = true; if (v.driver === 'npc' && !v.npcDriver && v.addNpcDriver) v.addNpcDriver(); s.p0 = this.pos.clone(); }
      this.h.post = s.t < 0.55 ? (() => this.handToDoor(v, s.side, Math.min(1, s.t / 0.12))) : null;
      if (s.t > 0.55 && !s.grab) { s.grab = true; this.h.oneShot('Punch'); G.audio.punch && G.audio.punch(this.pos, 0.5); }   // içeri uzan, yakasından tut
      const nd = v.npcDriver, host = v.bodyNode || v.root;
      if (nd && v.driver === 'npc' && s.t > 0.6) {
        const k0 = Math.min(1, (s.t - 0.6) / 0.6), k = k0 * k0 * (3 - 2 * k0);
        const seat = v.seatLocal(), D = v.doorLocal(s.side), sx = Math.sign(D.x) || 1;
        if (!s.outL) { const w = v.toWorld(D.x + sx * 0.75, D.z - 0.15); w.y = 0; s.outL = host.worldToLocal(w.clone()); s.seatL = nd.root.position.clone(); }
        nd.root.position.lerpVectors(s.seatL, s.outL, k);
        nd.root.position.y = s.seatL.y + (s.outL.y - s.seatL.y) * k + Math.sin(k * Math.PI) * 0.18;   // koltuktan kaldırılıp dışarı çekilir
        nd.root.rotation.set(-0.35 * Math.sin(k * Math.PI), sx * (Math.PI / 2) * k, sx * 0.25 * Math.sin(k * Math.PI));
        if (nd.update) nd.update(dt);
        // oyuncu çekerken bir adım geri
        const back = v.toWorld(D.x + sx * 0.45, D.z - 1.15); this.pos.lerpVectors(s.p0, back.setY(0), k * 0.8);
        this.yaw += angDiff(this.yaw, v.yaw - sx * 0.6) * Math.min(1, dt * 8);
        if (k0 >= 1) { const at = host.localToWorld(s.outL.clone()); this.jackDriver(v, s.side, at); }
      } else if (s.t > 0.95 && v.driver === 'npc') this.jackDriver(v, s.side);        // model yoksa eski yol
      this.h.update(dt); this.h.post = null; this.root.position.copy(this.pos); this.root.rotation.set(0, this.yaw, 0);
      if (s.t > 1.75) {
        v.doorSlow = 0; const jp = this._jacked; this._jacked = null;
        if (jp && jp.thrown && jp.thrown.fighter && !jp.dead) {      // sürücü kalkıp üstüne geliyor: binmeden dışarıda kal
          this.seq = null; v.mode = 'parked'; v.driver = null; v.doorT.FL = v.doorT.FR = 0;
          this.h.play('Idle', 0.2); G.hud.toast('SÜRÜCÜ KALKTI', 'Yumruklarını sıktı, üstüne geliyor!', 'bad'); return;
        }
        s.mode = 'step'; s.t = 0;
      }
      return;
    }
    if (s.mode === 'enter') {
      const door = s.side > 0 ? 'FL' : 'FR';
      this.h.update(dt);
      if (s.fallback) {
        // kapıya dön, yana adım atıp koltuğa çök (gövde içine doğru en fazla 0.7 m, aşağı 0.55 m) → görünmez ol
        const k = Math.min(1, s.t / 0.75), e = k * k * (3 - 2 * k), D = v.doorLocal(s.side);
        const q = v.toWorld(D.x - Math.sign(D.x) * 0.7 * e, D.z);
        this.pos.set(q.x, 0, q.z);
        this.root.position.set(q.x, -0.55 * e, q.z); this.root.rotation.set(0, v.yaw + (s.side > 0 ? -Math.PI / 2 : Math.PI / 2) * Math.min(1, k * 2), 0);
        if (k >= 1) { v.doorT[door] = 0; G.audio.doorClose(); this.root.position.y = 0; this.finishEnter(v); }
        return;
      }
      if (s.slide) {               // yolcu tarafından girdi: sürücü koltuğuna kay
        const k = Math.min(1, s.t / 0.9), e = k * k * (3 - 2 * k), seat = v.seatLocal();
        this.root.position.set(seat.x * (2 * e - 1), seat.y + Math.sin(k * Math.PI) * 0.05, seat.z); this.duckUnder(v, s, Math.min(0.84, k));   // ortadan kayarken de alçak tavana çarpmasın
        if (k >= 1) this.finishEnter(v);
        return;
      }
      // animasyon ayakları kökte; kök koltukta. İlk %55'te yerden koltuk yüksekliğine çık (havada durmasın)
      { const seat = v.seatLocal(), gy = -((v.bodyNode && v.bodyNode.position.y) || 0), k = Math.min(1, s.t / (s.dur * 0.55)), e = k * k * (3 - 2 * k); this.root.position.y = gy + (seat.y - gy) * e; }
      this.duckUnder(v, s, s.t / s.dur);
      if (s.t > s.dur - 0.35 && v.doorT[door]) { v.doorT[door] = 0; setTimeout(() => G.audio.doorClose(), 200); }
      this.root.getWorldPosition(this.pos); this.pos.y = this.G.floorAt ? this.G.floorAt(this.pos.x, this.pos.z, (v.pos.y || 0) + 0.3) : 0;
      if (s.t >= s.dur) { if (s.mirror) { s.mirror = false; s.slide = true; s.t = 0; this.root.scale.x = 1; this.h.play('Sit', 0.1); } else this.finishEnter(v); }
      return;
    }
    if (s.mode === 'exit') {
      { const seat = v.seatLocal(), gy = -((v.bodyNode && v.bodyNode.position.y) || 0), k = Math.max(0, Math.min(1, (s.t - s.dur * 0.45) / (s.dur * 0.55))), e = k * k * (3 - 2 * k); this.root.position.y = seat.y + (gy - seat.y) * e; }
      this.duckUnder(v, s, 1 - s.t / s.dur);
      if (s.t > s.dur * 0.85 && v.doorT.FL) { v.doorT.FL = 0; G.audio.doorClose(); }
      this.h.update(dt); this.root.getWorldPosition(this.pos); this.pos.y = this.G.floorAt ? this.G.floorAt(this.pos.x, this.pos.z, (v.pos.y || 0) + 0.3) : 0;
      if (s.t >= s.dur) { const hb = this.h.bone('hips'); const hp = hb ? hb.getWorldPosition(new THREE.Vector3()) : null; this.placeOutside(v, hp); }
    }
  }
  // elini kapı koluna götür (kapı menteşede döndükçe kol da döner)
  handToDoor(v, side, k) {
    const B = this.rig.B, dn = v.doors && v.doors[side > 0 ? 'FL' : 'FR']; if (!dn || !this.rig.ok || !B.upL || k <= 0.01) return;
    if (!dn.userData.handle) {          // kolun kapı yerel konumu: kapalıyken dış yüz, arka kenara yakın, bel hizası
      const sx = Math.sign(v.doorLocal(side).x), seatZ = v.seatLocal().z;
      const oo = dn.rotation.y; dn.rotation.y = dn.userData.r0; v.root.updateMatrixWorld(true);
      const w = v.toWorld(sx * (v.spec.wid / 2 + 0.03), seatZ - 0.42); w.y = 0.98;
      dn.userData.handle = dn.worldToLocal(w); dn.rotation.y = oo; v.root.updateMatrixWorld(true);
    }
    v.root.updateMatrixWorld(true); this.root.updateMatrixWorld(true);
    const tgt = dn.localToWorld(dn.userData.handle.clone());
    const useR = side > 0, arm = useR ? [B.up, B.fo, B.hand] : [B.upL, B.foL, B.handL];
    const sh = arm[0].getWorldPosition(new THREE.Vector3()), rest = arm[2].getWorldPosition(new THREE.Vector3());
    const p = rest.lerp(tgt, k);
    if (p.distanceTo(sh) > 0.75) p.sub(sh).setLength(0.75).add(sh);
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0));
    solveArm(arm[0], arm[1], arm[2], p, new THREE.Vector3(0, -1, 0).addScaledVector(right, useR ? 0.7 : -0.7), fwd);
  }
  beginEnter(v) {
    const G = this.G, s = this.seq, door = s.side > 0 ? 'FL' : 'FR';
    s.mode = 'enter'; s.t = 0;
    if (v.mode === 'held') v.mode = 'parked';
    if (!v.doorT[door]) G.audio.doorOpen(); v.doorT[door] = 1;
    if (v.hasSit && this.h.has('CarEnter')) {
      this.attachToSeat(v); s.dur = this.h.duration('CarEnter'); this.h.force('CarEnter', 0);   // karışımsız: kalça kapıda başlar
      if (s.side < 0) { s.mirror = true; this.root.scale.x = -1; this.root.position.x = -v.seatLocal().x; }   // yolcu kapısı: aynalı biniş, sonra koltuğa kay
      this.root.position.y = -((v.bodyNode && v.bodyNode.position.y) || 0); this.h.update(0);   // aynı karede pozu uygula (sıçrama olmasın)
    }
    else s.fallback = true;
  }

  attack() {
    if (this.surrender) return;
    const G = this.G, w = WEAPONS[this.weapon];
    if (this.cd > 0 || this.seq || (this.vehicle && !w.gun) || this.reloadT > 0) return;
    // şarjör: boşsa tetik "tık" eder ve yedek varsa yeniden doldurur
    if (w.magSize) {
      this.mag = this.mag || {};
      if (this.mag[w.id] == null) this.mag[w.id] = Math.min(w.magSize, this[w.ammo] || 0);
      if (this.mag[w.id] <= 0) {   // boş tetik: metalik "tık"; yedek yoksa açıkça söyle
        this.cd = 0.3; G.audio.dryFire ? G.audio.dryFire() : G.audio.beep(300, 0.04, 0.1);
        if (this[w.ammo] > 0) this.reload();
        else if (!this._noAmmoT || G.t - this._noAmmoT > 2.5) { this._noAmmoT = G.t; G.hud.toast('MERMİ BİTTİ', w.name + ' boş. Silah bayisinden ya da yerden mermi al.', 'bad'); G.hud.reloadBar && G.hud.reloadBar(-2); }
        return; }
    }
    this.cd = w.cd; this.aimT = 1.2;
    const dir = new THREE.Vector3(); G.camera.getWorldDirection(dir);
    if (w.id !== 'fist' && !w.melee) { this.shoot(w, dir); return; }
    if (w.id === 'fist' || w.melee) {
      // kombo: sol jab → sağ direkt → kroşe (0.75 sn içinde art arda basılırsa)
      const now = G.t, combo = now - (this.lastPunch || -9) < 0.75 ? ((this.combo || 0) + 1) % 3 : 0;
      this.combo = combo; this.lastPunch = now;
      const kind = combo === 2 ? 'hook' : 'straight', hand = combo === 1 ? 'R' : combo === 2 ? 'L' : 'L';
      this.punch = { t: 0, kind: w.melee ? 'straight' : kind, hand: w.melee ? 'R' : combo === 0 ? 'L' : hand, target: null, done: false, lunge: 0, lx: 0, lz: 0, wid: w.id };
      this.cd = w.melee ? w.cd : kind === 'hook' ? 0.5 : 0.3;
      this.h.oneShot('Punch'); G.audio.swing();
      // hedef seçimi: 4 m içindeki, kameranın baktığı yöne / nişangâha en yakın kişi
      const camYaw = Math.atan2(dir.x, dir.z);
      let best = null, bs = 1e9;
      for (const p of G.peds) if (!p.dead) {
        const d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z); if (d > 4) continue;
        const a = Math.abs(angDiff(camYaw, Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z)));
        if (a > 1.7) continue;
        const sc = d + a * 2.2; if (sc < bs) { bs = sc; best = p; }
      }
      if (best) {
        const dx = best.pos.x - this.pos.x, dz = best.pos.z - this.pos.z, d = Math.hypot(dx, dz);
        this.yaw = Math.atan2(dx, dz);
        // atılarak vur: ilk 0.13 sn'de akıcı ileri adım (ışınlanma yok); isabet yumruk uzandığı anda
        if (d > 1.15) { const step = Math.min(d - 1.0, 1.6); this.punch.lunge = step; this.punch.lx = dx / d; this.punch.lz = dz / d; }
        if (d < w.range + 0.6 + this.punch.lunge) this.punch.target = best;
      } else this.yaw = camYaw;
      return;
    }
    this.shoot(w, dir);
  }
  // yumruk: zamanlama, atılma, isabet anı
  punchStep(dt) {
    const pu = this.punch, G = this.G; pu.t += dt;
    if (pu.lunge && pu.t < 0.14) { const s = pu.lunge * dt / 0.14; this.pos.x += pu.lx * s; this.pos.z += pu.lz * s; G.world.collideCircle(this.pos, 0.38, 0); }
    const hitAt = pu.kind === 'hook' ? 0.17 : 0.13;
    if (!pu.done && pu.t >= hitAt) {
      pu.done = true; const b = pu.target;
      if (b && !b.dead && Math.hypot(b.pos.x - this.pos.x, b.pos.z - this.pos.z) < 1.9) {
        const PW = WEAPONS.find((x) => x.id === (pu.wid || 'fist')) || WEAPONS[0];
        const dmg = PW.melee ? PW.dmg * (0.85 + Math.random() * 0.4) : WEAPONS[0].dmg * (pu.kind === 'hook' ? 1.5 : pu.hand === 'R' ? 1.15 : 0.85);
        const dir = new THREE.Vector3(b.pos.x - this.pos.x, 0, b.pos.z - this.pos.z).normalize();
        b.hit(dmg, this.pos, true, dir, null, pu.wid === 'knife' ? 'knife' : 'fist');
        if (!b.dead) { b.knock.copy(dir).multiplyScalar(pu.kind === 'hook' ? 2.6 : 1.6); b.stun = Math.max(b.stun || 0, pu.kind === 'hook' ? 0.45 : 0.22); }
        G.audio.punch(b.pos, pu.kind === 'hook' ? 1.3 : 1); G.fx.blood(b.pos, pu.kind === 'hook' ? 0.3 : 0.12); G.shake(pu.kind === 'hook' ? 0.16 : 0.08);
        this.camKick = (this.camKick || 0) + 0.012; G.hud.hitMark && G.hud.hitMark(b.dead);
        G.street && G.street.event(b.pos, 'fist', b);
      }
    }
    if (pu.t > (pu.kind === 'hook' ? 0.48 : 0.36)) this.punch = null;
  }
  // karışımdan sonra kolları IK ile sür: gard, uzanma, gövde dönüşü
  punchPose() {
    const pu = this.punch, B = this.rig.B; if (!pu || !this.rig.ok || !B.upL) return;
    const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const hook = pu.kind === 'hook', t = pu.t, T1 = hook ? 0.1 : 0.06, T2 = hook ? 0.19 : 0.14, T3 = hook ? 0.24 : 0.18, TE = hook ? 0.48 : 0.36;
    const ext = t < T1 ? -sm(t / T1) * 0.3 : t < T2 ? sm((t - T1) / (T2 - T1)) : t < T3 ? 1 : 1 - sm((t - T3) / (TE - T3));
    const side = pu.hand === 'R' ? 1 : -1, UP = new THREE.Vector3(0, 1, 0);
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), right = new THREE.Vector3().crossVectors(fwd, UP).normalize();
    this.root.updateMatrixWorld(true);
    // gövde: yumruk tarafından omuz öne döner (kalça-göğüs dönüşü)
    const twist = -side * (hook ? 0.55 : 0.38) * Math.max(0, ext) + side * 0.12 * Math.max(0, -ext);
    const c = B.chest; if (c) { const qw = c.getWorldQuaternion(new THREE.Quaternion()), qp = c.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      c.quaternion.copy(qp.multiply(new THREE.Quaternion().setFromAxisAngle(UP, twist)).multiply(qw)); c.updateMatrixWorld(true); }
    const chest = c.getWorldPosition(new THREE.Vector3());
    const guard = (s) => chest.clone().addScaledVector(UP, 0.14).addScaledVector(fwd, 0.26).addScaledVector(right, s * 0.11);
    // vuran el
    const g0 = guard(side), strike = hook
      ? chest.clone().addScaledVector(UP, 0.16).addScaledVector(fwd, 0.5).addScaledVector(right, -side * 0.08)
      : chest.clone().addScaledVector(UP, 0.15).addScaledVector(fwd, 0.64).addScaledVector(right, side * 0.03);
    const hp = ext < 0 ? g0.addScaledVector(fwd, ext * 0.25) : (hook ? g0.lerp(strike, ext).addScaledVector(right, side * 0.22 * Math.sin(ext * Math.PI)) : g0.lerp(strike, ext));
    const pole = hook ? new THREE.Vector3(0, 0.25, 0).addScaledVector(right, side) : new THREE.Vector3(0, -1, 0).addScaledVector(right, side * 0.6);
    const arm = side > 0 ? [B.up, B.fo, B.hand] : [B.upL, B.foL, B.handL], other = side > 0 ? [B.upL, B.foL, B.handL] : [B.up, B.fo, B.hand];
    solveArm(arm[0], arm[1], arm[2], hp, pole, fwd);
    // diğer el çenede gard
    solveArm(other[0], other[1], other[2], guard(-side), new THREE.Vector3(0, -1, 0).addScaledVector(right, -side * 0.6), new THREE.Vector3(0, 1, 0).add(fwd).normalize());
  }
  // eller başın üstünde (teslim)
  handsUp() {
    const B = this.rig.B; if (!B.up || !B.upL) return;
    this.root.updateMatrixWorld(true);
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const head = B.head ? B.head.getWorldPosition(new THREE.Vector3()) : this.pos.clone().setY(1.65);
    for (const [s, up, fo, hand] of [[-1, B.up, B.fo, B.hand], [1, B.upL, B.foL, B.handL]]) {
      const t = head.clone().addScaledVector(right, s * 0.24).addScaledVector(fwd, 0.06); t.y += 0.3;
      solveArm(up, fo, hand, t, new THREE.Vector3(0, -0.3, 0).addScaledVector(right, s).addScaledVector(fwd, -0.4), new THREE.Vector3(0, 1, 0));
    }
  }
  // ateşli silahlar / şok: kameradan ışın, gerçek isabet bölgesi, yaralanma
  shoot(w, dir) {
    const G = this.G, v = this.vehicle;
    const pool = w.ammo;
    if (pool && this[pool] <= 0) { G.audio.beep(300, 0.05, 0.12); G.hud.toast('BOŞ', w.id === 'shotgun' ? 'Fişek bitti. Av & Silah Bayii ya da yerdeki fişekler.' : 'Mermi bitti. Av & Silah Bayii, silah noktaları ya da yere düşen şarjörler.', 'bad'); this.cd = 0.5; return; }
    if (pool) { this[pool]--; if (w.magSize && this.mag && this.mag[w.id] != null) this.mag[w.id]--; G.hud.weapon(); }
    const o = G.camera.position.clone();
    if (!v) this.yaw = Math.atan2(dir.x, dir.z);
    // ışın kameradan değil, kamera ışınının oyuncu hizasındaki noktasından başlar (arkamızdaki direk/ağaç/yaya kurşunu yutmasın)
    // çömelik: nişanlı atış çömelik göğüs hizasından, kör atış (silah baş üstünde) siperin üstünden çıkar
    if (!v) { const ch = this.blind ? 1.28 : 1.35 - 0.42 * (this.crK || 0); const chest = this.pos.clone().setY(this.pos.y + ch); o.addScaledVector(dir, Math.max(0, chest.sub(o).dot(dir) - 0.35)); }   // kamera da çömelince alçalır: ışın zaten çömelik göğüs hizasından geçer, nişan kaymaz
    // kör atış: mermi kameradan değil silahın namlusundan çıkar, nişangâhın uzak noktasına gider (siper aralığından; hedefi görmesen de)
    if (!v && this.blind) { const far = G.camera.position.clone().addScaledVector(dir, 70); o.copy(muzzle).addScaledVector(dir, 0.05); dir = far.sub(o).normalize(); dir.x += (Math.random() - 0.5) * 0.09; dir.y += (Math.random() - 0.5) * 0.06; dir.z += (Math.random() - 0.5) * 0.09; dir.normalize(); }   // körlemesine: dağınık
    // araçtan: kendi aracını delme (ışını kabinin dışından başlat)
    if (v) o.addScaledVector(dir, Math.max(0, G.camera.position.distanceTo(v.pos) * 0.2 + v.spec.len * 0.5 - 1));
    this.rig.fire(!!(w.magSize && this.mag && this.mag[w.id] === 0)); G.shake(w.id === 'shotgun' ? 0.2 : w.id === 'rifle' ? 0.06 : w.id === 'smg' ? 0.035 : 0.06);   // geri tepme sarsıntısı azaltıldı
    if (w.id !== 'taser') { this.camKickYaw = (this.camKickYaw || 0) + (Math.random() - 0.5) * (w.id === 'shotgun' ? 0.03 : w.id === 'pistol' ? 0.008 : 0.006); G.fovPunch = Math.max(G.fovPunch || 0, w.id === 'shotgun' ? 2 : w.id === 'rifle' ? 0.7 : 0.45); }
    this.bloom = Math.min(0.03, (this.bloom || 0) + (w.id === 'shotgun' ? 0.02 : w.bloom || 0.008));
    this.camKick = (this.camKick || 0) + (w.id === 'shotgun' ? 0.055 : (w.kick || 0.018) * 0.95);
    const muzzle = this.rig.muzzle(new THREE.Vector3());
    if (w.id === 'pistol' || w.id === 'smg' || w.id === 'rifle') { G.audio.shot(this.pos, w.id === 'rifle' ? 1.35 : w.id === 'smg' ? 0.8 : 1, w.id === 'rifle' ? 0.7 : w.id === 'smg' ? 1.25 : 1, w.id); const gm = this.rig.models[w.id]; setTimeout(() => G.shells && G.shells.eject(gm), 20); }
    else if (w.id === 'shotgun') { G.audio.shotgun(this.pos); setTimeout(() => G.audio.pump(), 120); }
    else G.audio.zap();
    G.fx.flash(muzzle, w.id === 'taser' ? 0x60e0ff : 0xffb060, w.id === 'shotgun' ? 320 : w.id === 'rifle' ? 200 : 150, 0.05);
    if (w.id !== 'taser') for (let i = 0; i < (w.id === 'shotgun' ? 14 : 6); i++) G.fx.emitA({ x: muzzle.x, y: muzzle.y, z: muzzle.z, vx: dir.x * (6 + Math.random() * 10) + (Math.random() - 0.5) * 3, vy: dir.y * 8 + (Math.random() - 0.5) * 2, vz: dir.z * (6 + Math.random() * 10) + (Math.random() - 0.5) * 3, max: 0.07 + Math.random() * 0.06, size: 0.05, grow: 0.2, r: 2.4, g: 1.5, b: 0.5, a: 1, drag: 4 });
    for (let i = 0; i < 4; i++) G.fx.emitN({ x: muzzle.x, y: muzzle.y, z: muzzle.z, vx: dir.x * 1.5 + (Math.random() - 0.5) * 0.4, vy: 0.4, vz: dir.z * 1.5 + (Math.random() - 0.5) * 0.4, max: 1.2, size: 0.12, grow: 0.9, r: 0.5, g: 0.5, b: 0.52, a: 0.35, drag: 2 });
    if (w.id !== 'taser') { G.pShotT = G.t; this.heat = Math.min(6, (this.heat || 0) + (w.id === 'shotgun' ? 1.6 : w.id === 'rifle' ? 0.8 : 0.55)); G.gunfireT = G.t; G.scare(this.pos, 40); G.street && G.street.event(this.pos, 'gun'); if (G.copsNear(this.pos, 45)) G.crime(1, 'silah sesi', true); }
    const n = w.pellets || 1;
    let tazed = false; const alive = new Set(G.peds.filter((p) => !p.dead));
    if (w.id === 'taser') {
      // iki prob ~8° açıyla ayrılır: tam isabet gerekmez, nişan konisindeki en yakın hedefi tut (duvar arkasını değil)
      let best = null, bs = 1e9;
      for (const p of G.peds) {
        if (p.dead || p === this) continue;
        const to = p.pos.clone().setY(p.pos.y + 1.1).sub(o), dist = to.length();
        if (dist > w.range || dist < 0.3) continue;
        const ang = Math.acos(Math.min(1, to.dot(dir) / dist)), lim = Math.max(0.07, Math.atan(0.55 / dist));
        if (ang > lim) continue;
        if (G.world.raycast(o, to.clone().normalize(), dist) < dist - 0.4) continue;
        const sc = ang / lim + dist / w.range * 0.3; if (sc < bs) { bs = sc; best = p; }
      }
      if (best) {
        G.taserFX.shoot(muzzle, best); best.stun = 5; best.tazed = 5; best.state = best.cop ? 'chase' : 'flee'; best.target = null;
        if (best.h.has && best.h.has('Dead')) best.h.force('Dead');   // kaslar kilitlenir, olduğu yere yığılır
        G.audio.hurt(best.pos, 0.6);
        if (best.cop) G.crime(1, 'polise şok'); else if (G.street && Math.random() < 0.6) G.street.say(best, 'hurt', true);
        G.hud.hitMark && G.hud.hitMark(false); G.audio.beep(2400, 0.03, 0.05);
      } else { const t = G.world.raycast(o, dir, w.range); G.taserFX.shoot(muzzle, o.clone().addScaledVector(dir, Math.min(t, w.range))); }
      return;
    }
    for (let k = 0; k < n; k++) {
      const d = dir.clone();
      if (n > 1) d.add(new THREE.Vector3((Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.08)).normalize();
      else { const sp = this.spread || 0; d.add(new THREE.Vector3((Math.random() - 0.5) * 2 * sp, (Math.random() - 0.5) * 2 * sp, (Math.random() - 0.5) * 2 * sp)).normalize(); }
      const maxD = w.range;
      let wallT = G.world.raycast(o, d, maxD + 6), wallBox = G.world.rayBox();
      // cam: kır ve kurşun devam etsin (en fazla 2 cam)
      for (let gi = 0; gi < 2 && wallBox && wallBox.tag === 'glass' && wallT < maxD && w.id !== 'taser'; gi++) {
        G.gore.breakGlass(wallBox, o.clone().addScaledVector(d, wallT), d);
        wallT = G.world.raycast(o, d, maxD + 6); wallBox = G.world.rayBox();
      }
      let ht = Math.min(wallT, maxD), hit = null;
      for (const p of G.peds) {
        if (p.dead && w.id === 'taser') continue;
        if (p.pos.distanceToSquared(o) > (ht + 2) * (ht + 2)) continue;
        const r = G.gore.rayPed(o, d, ht, p, alive.has(p)); if (r && r.t < ht) { ht = r.t; hit = { p, r }; }
      }
      // hastane içi personel / hastalar (yaya sınıfı değil): basit gövde silindiri
      let npcHit = null;
      if (G.hospNPCs && w.id !== 'taser') for (const nh of G.hospNPCs) {
        if (nh.down) continue;
        const r = G.gore.rayPed(o, d, ht, { pos: nh.h.root.position, root: nh.h.root, yaw: nh.h.root.rotation.y });
        if (r && r.t < ht) { ht = r.t; npcHit = { nh, r }; hit = null; }
      }
      let vh = null;
      for (const c of G.vehicles) {
        if (c === v || c.pos.distanceTo(o) > ht + 6) continue;
        const tmp = c.pos.clone().setY(0.9).sub(o), t = tmp.dot(d); if (t < 0 || t > ht + 3) continue;
        if (tmp.lengthSq() - t * t > (c.spec.len * 0.6) ** 2) continue;
        if (w.id === 'taser') { if (t < ht && tmp.lengthSq() - t * t < (c.spec.wid * 0.6) ** 2) { ht = t; hit = null; } continue; }
        const res = G.gore.hitVehicle(c, o, d, ht, w);
        if (res && res.t < ht) { ht = res.t; vh = { c, res }; hit = null; }
      }
      if (G.combat && w.id !== 'taser') { const tt = G.combat.ray(o, d, ht); if (tt != null) { ht = tt; hit = null; vh = null; npcHit = null; } }   // tüpler
      const end = o.clone().addScaledVector(d, ht);
      if (w.id === 'taser') { if (k < 3) G.fx.line(muzzle, end, new THREE.Color(0.6, 2.4, 3.4), 0.05); }
      else if (k < 3 && (w.id !== 'pistol' || Math.random() < 0.6)) (G.fx.tracer ? G.fx.tracer(muzzle, end) : G.fx.line(muzzle, end, new THREE.Color(2.4, 1.9, 0.9), 0.05));
      if (npcHit && !hit && !vh) { G.hospHit && G.hospHit(npcHit.nh, npcHit.r, d, w); G.hud.hitMark && G.hud.hitMark(npcHit.nh.down); }
      else if (hit) {
        const p = hit.p;
        if (w.id === 'taser') {
          if (!tazed) { tazed = true; G.taserFX.shoot(muzzle, p); p.stun = 5; p.h.play('Idle'); G.audio.hurt(p.pos, 0.4); if (p.cop) G.crime(1, 'polise şok'); else if (G.street && Math.random() < 0.5) G.street.say(p, 'hurt', true); }
        } else { G.gore.hitPed(p, hit.r, d, w, ht, true); G.audio.flesh && G.audio.flesh(end); }
        G.hud.hitMark && G.hud.hitMark(p.dead); G.audio.hitConfirm ? G.audio.hitConfirm(p.dead, hit.r && hit.r.part === 'head') : G.audio.beep(p.dead ? 1600 : 2400, 0.03, 0.05);
      } else if (vh) { G.hud.hitMark && G.hud.hitMark(false); if (vh.c.driver === 'npc' && vh.c.mode === 'traffic') { vh.c.mode = 'flee'; vh.c.fleeTarget = vh.c.pos.clone().add(new THREE.Vector3(vh.c.pos.x - this.pos.x, 0, vh.c.pos.z - this.pos.z).normalize().multiplyScalar(200)); } G.street && G.street.event(end, 'shootCar'); }
      else if (w.id === 'taser') { if (k === 0) G.taserFX.shoot(muzzle, end); }
      else if (wallT < maxD && wallBox && wallBox.cover && G.cover) G.cover.hit(wallBox, end, d, w.dmg * (w.id === 'shotgun' ? 0.7 : 1));   // kasa/bariyer: parçalanır
      else if (wallT < maxD) { if (k < 2) G.gore.wallHit(end, d, wallBox); else if (G.fx.impact) G.fx.impact(end, d.clone().negate(), 0.5); for (let i = 0; i < 5; i++) G.fx.emitN({ x: end.x, y: end.y, z: end.z, vx: -d.x * 2 + (Math.random() - 0.5) * 2, vy: Math.random() * 2, vz: -d.z * 2 + (Math.random() - 0.5) * 2, max: 0.7, size: 0.06, r: 0.45, g: 0.42, b: 0.38, grav: 9 }); if (k === 0) G.audio.ping(end); }
    }
  }
  update(dt) {
    const G = this.G, I = G.input;
    if (G.cine) { this.vel && this.vel.set(0, 0, 0); this.h.update(dt); return; }   // sinematik: oyuncu kontrolü yok, poz animasyonu sürer
    this.cd -= dt; this.aimT -= dt;
    // namlu dumanı: ısınmış namludan birkaç saniye ince duman tüter
    if (this.heat > 0) { this.heat = Math.max(0, this.heat - dt * 0.9); if (this.heat > 1.2 && this.cd < -0.15 && G.fx.barrelSmoke && Math.random() < dt * 14 && this.rig && this.rig.gun && this.rig.gun.visible !== false) G.fx.barrelSmoke(this.rig.muzzle(new THREE.Vector3()), Math.min(1, this.heat / 4)); }
    if (this.craft) return;
    if (this.fly && this.flyUpdate(dt)) return;
    if (this.rig) this.rig.reloadK = this.reloadT > 0 ? 1 - this.reloadT / (this.reloadDur || 1) : -1;
    if (this.G.hud.reloadBar) this.G.hud.reloadBar(this.reloadT > 0 ? 1 - this.reloadT / (this.reloadDur || 1) : -1);
    if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0 || WEAPONS[this.weapon].id !== this.reloadW) { const rw = WEAPONS.find((x) => x.id === this.reloadW); if (this.reloadT <= 0 && rw) { this.mag[rw.id] = Math.min(rw.magSize, this[rw.ammo] || 0); this.G.hud.weapon(); } this.reloadT = 0; } }
    if (G.input.pressed('KeyR') && !this.dead && !G.modal && !G.clinicOpen) this.reload();
    if (this.dead) {
      if (this.downed) {   // ağır yaralı: yere yığıl, hafifçe kıpırda
        this.downT += dt; this.vel.set(0, 0, 0);
        this.root.position.copy(this.pos);
        if (this.downDeadClip) { if (this.downT < 1.8) this.h.update(dt); }
        else { const k = Math.min(1, this.downT * 1.6); this.root.rotation.set(-Math.PI / 2 * k * k, this.yaw, 0, 'YXZ'); this.root.position.y = 0.25 * k; this.h.play('Idle', 0.2); this.h.update(dt); }
        if (this.downT > 2 && Math.random() < 0.01) this.G.audio.hurt && this.G.audio.hurt(this.pos, 0.3);
        if (this.downT < 2 && Math.random() < 0.3) this.G.fx.emitN && this.G.fx.emitN({ x: this.pos.x + (Math.random() - 0.5) * 0.5, y: 0.1, z: this.pos.z + (Math.random() - 0.5) * 0.5, vx: 0, vy: 0.3, vz: 0, max: 0.5, size: 0.06, r: 0.35, g: 0.01, b: 0.01, grav: 2 });
      }
      return;
    }
    if (this.seq) { this.runSeq(dt); return; }
    if (this.sitAt) {   // poliklinikte bilgisayar başında oturuyor
      const s = this.sitAt; this.root.position.copy(s.root); this.root.rotation.set(0, s.rot, 0); this.root.updateMatrixWorld(true);
      // eller klavyede (IK)
      this.h.post = s.handL ? () => { const b = (n) => this.h.bone(n), down = new THREE.Vector3(0, -1, 0);
        solveArm(b('upperarm.L'), b('forearm.L'), b('hand.L'), s.handL, down.clone().add(new THREE.Vector3(Math.cos(s.rot), 0, -Math.sin(s.rot))), new THREE.Vector3(Math.sin(s.rot), -0.2, Math.cos(s.rot)));
        solveArm(b('upperarm.R'), b('forearm.R'), b('hand.R'), s.handR, down.clone().add(new THREE.Vector3(-Math.cos(s.rot), 0, Math.sin(s.rot))), new THREE.Vector3(Math.sin(s.rot), -0.2, Math.cos(s.rot))); } : null;
      this.h.play('Sit', 0.25); this.h.update(dt);
      this.rig && this.rig.set(null); return;
    }
    if (this.vehicle) {
      const v = this.vehicle, w = WEAPONS[this.weapon]; if (this.knifeObj) this.knifeObj.visible = false;
      // araçtan ateş: silah pencereden dışarı
      // silah sadece nişan alırken / ateş ederken pencereden çıkar; sürerken kucakta gizli
      const gun = w.gun && (this.aimT > 0 || I.aim) ? w.id : null;
      this.rig.set(gun);
      if (gun) {
        const aim = G.camera.getWorldDirection(new THREE.Vector3());
        const L = v.toLocal(v.pos.clone().add(aim)), side = L.x >= 0 ? 1 : -1, s = v.seatLocal();
        const hy = (v.kind === 'ambulance' || v.kind === 'dolmus' || v.kind === 'van') ? 1.75 : 1.22;
        const wpt = v.toWorld(side * (v.spec.wid / 2 + 0.12), s.z + 0.2).setY(hy + v.pos.y);
        this.h.post = () => this.rig.update(dt, aim, this.aimT > 0 || I.aim, this.root, this.yaw, wpt);
      } else this.h.post = null;
      if (this.root.parent !== this.G.scene) { this.h.play('Sit', 0.2); this.h.update(dt); this.fitHead(v); }
      else if (gun) this.rig.update(dt, G.camera.getWorldDirection(new THREE.Vector3()), true, this.root, this.yaw, v.toWorld((v.toLocal(v.pos.clone().add(G.camera.getWorldDirection(new THREE.Vector3()))).x >= 0 ? 1 : -1) * (v.spec.wid / 2 + 0.12), v.seatLocal().z + 0.2).setY(1.22 + v.pos.y));
      this.pos.copy(v.pos); return;
    }
    // yürüme
    const fx = (I.k('KeyD') ? 1 : 0) - (I.k('KeyA') ? 1 : 0) + I.touchX;
    const fz = (I.k('KeyW') ? 1 : 0) - (I.k('KeyS') ? 1 : 0) + I.touchY;
    const run = I.k('ShiftLeft') || I.k('ShiftRight') || I.tb.run;
    const cy = this.camYaw;
    const mx = Math.sin(cy) * fz - Math.cos(cy) * fx, mz = Math.cos(cy) * fz + Math.sin(cy) * fx;
    const ml = Math.hypot(mx, mz);
    // teslim ol (T): eller havada, kıpırdamak teslimiyeti bozar
    if (I.pressed('KeyT') && G.wanted > 0 && !this.surrender) { this.surrender = true; this.setWeapon('fist'); G.hud.toast('TESLİM', 'Ellerini kaldırdın. Kıpırdama, polis kelepçeleyecek.', ''); }
    if (this.surrender && (ml > 0.1 || G.wanted <= 0)) { this.surrender = false; if (G.wanted > 0) G.hud.toast('POLİS', 'Kaçmaya çalışıyor! Durdurun!', 'bad'); }
    if ((I.pressed('ControlLeft') || I.pressed('ControlRight') || I.pressed('KeyC')) && !G.modal && !this.surrender) { this.crouch = !this.crouch; G.audio.step && G.audio.step(G.inside); }
    const flr = G.floorAt ? G.floorAt(this.pos.x, this.pos.z, this.pos.y) : 0;
    if (this.crouch && (run && ml > 0.1 || this.pos.y > flr + 0.05)) this.crouch = false;
    this.crK = damp(this.crK || 0, this.crouch ? 1 : 0, 9, dt);
    const sp = ml > 0.1 && !this.surrender ? (this.crouch ? 1.35 : run ? 7.2 : 2.6) : 0;
    if (ml > 0.1) { const want = Math.atan2(mx, mz); if (this.aimT <= 0) this.yaw += angDiff(this.yaw, want) * Math.min(1, dt * 12); }
    if (I.aim && WEAPONS[this.weapon].gun) this.aimT = Math.max(this.aimT, 0.12);
    if (this.aimT > 0 && this.weapon > 0) this.yaw = this.camYaw;
    const nx = ml > 0.1 ? mx / ml : 0, nz = ml > 0.1 ? mz / ml : 0;
    this.vel.x = damp(this.vel.x, nx * sp, 14, dt); this.vel.z = damp(this.vel.z, nz * sp, 14, dt);
    const safeX = this.pos.x, safeZ = this.pos.z;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    // zıplama
    const fl = G.floorAt ? G.floorAt(this.pos.x, this.pos.z, this.pos.y) : 0;
    if ((I.pressed('Space') || I.tbPressed('jump')) && this.pos.y <= fl + 0.001 && !this.crouch) { this.vy = 5.2; G.audio.jump(); }
    this.vy -= 16 * dt;
    // yokuş aşağı yürürken zeminden kopmasın (0,6 m'ye kadar yapış), daha derin düşüşte serbest düşüş
    if (this.vy <= 0 && this.pos.y > fl && this.pos.y - fl < 0.6 && this.vy > -3) this.pos.y = fl;
    const vImp = this.vy, wasUp = this.pos.y > fl + 0.01;
    this.pos.y = Math.max(fl, this.pos.y + this.vy * dt); if (this.pos.y <= fl) this.vy = 0;
    // düşme hasarı (g = 16): ~3,8 m üstü yaralar, ~9 m üstü öldürür; suya düşüş sayılmaz
    if (wasUp && this.pos.y <= fl && vImp < -11 && !(G.world.isWater && G.world.isWater(this.pos.x, this.pos.z))) {
      const v = -vImp; G.shake && G.shake(Math.min(1, v / 18)); G.audio.punch && G.audio.punch(this.pos, 1.4); G.gore && G.gore.splat && G.gore.splat(this.pos.x, this.pos.z, 0.6, fl + 0.03);
      if (v > 17 && !G.god) { G.hud.toast('DÜŞTÜN', 'Bu yükseklikten kimse kalkamaz.', 'bad'); this.hurt(9999); }
      else { this.hurt((v - 11) * 14); G.hud.toast('SERT DÜŞÜŞ', 'Bacakların zorlandı.', 'bad'); this.vel.multiplyScalar(0.2); }
    }
    G.world.collideCircle(this.pos, 0.38, this.pos.y);
    // insanların içinden geçilmesin (oyuncu ↔ yaya itişmesi; yaya da hafifçe kenara çekilir)
    for (const p of G.peds) {
      if (p.dead || p.thrown) continue;
      const dx = this.pos.x - p.pos.x, dz = this.pos.z - p.pos.z, d2 = dx * dx + dz * dz, R = 0.72;
      if (d2 >= R * R || d2 < 1e-6) continue;
      const d = Math.sqrt(d2), push = (R - d), nx = dx / d, nz = dz / d;
      // yaya bizi asla itmez: sadece biz ona doğru yürüyorsak geri tepiş paylaşılır
      const into = -(this.vel.x * nx + this.vel.z * nz);
      const mine = into > 0.8 ? 0.35 : 0;
      this.pos.x += nx * push * mine; this.pos.z += nz * push * mine; p.pos.x -= nx * push * (1 - mine); p.pos.z -= nz * push * (1 - mine);
      if (G.street) G.street.bumped(p, Math.hypot(this.vel.x, this.vel.z));
    }
    for (const npc of G.staticNPCs || []) {
      const dx = this.pos.x - npc.p.x, dz = this.pos.z - npc.p.z, d2 = dx * dx + dz * dz, R = npc.r + 0.38;
      if (d2 >= R * R || d2 < 1e-6) continue;
      const d = Math.sqrt(d2); this.pos.x += dx / d * (R - d); this.pos.z += dz / d * (R - d);
    }
    // araçlara çarpma (ayakta)
    for (const v of G.vehicles) {
      const dx = this.pos.x - v.pos.x, dz = this.pos.z - v.pos.z;
      if (dx * dx + dz * dz > 16) continue;
      const f = v.fwd, lf = dx * f.x + dz * f.z, ls = dx * -f.z + dz * f.x;
      const hl = v.spec.len / 2 + 0.35, hw = v.spec.wid / 2 + 0.35;
      if (Math.abs(lf) < hl && Math.abs(ls) < hw) {
        if (v.speed > 6 && v.driver !== 'player' && v.mode !== 'police' && !this.fly) { this.carThrow(v); this.hurt(v.speed * 1.5); G.shake(0.4); continue; }
        const pf = hl - Math.abs(lf), ps = hw - Math.abs(ls);
        if (pf < ps) { this.pos.x += f.x * Math.sign(lf) * pf; this.pos.z += f.z * Math.sign(lf) * pf; }
        else { this.pos.x += -f.z * Math.sign(ls) * ps; this.pos.z += f.x * Math.sign(ls) * ps; }
      }
    }
    // itişmeler (yaya/araç) bizi duvara sokmasın: son kez çarpış, merkez hâlâ bir binanın içindeyse son güvenli konuma dön
    G.world.collideCircle(this.pos, 0.38, this.pos.y);
    if (G.world.collideCircle(_probe.set(this.pos.x, 0, this.pos.z), 0.05, this.pos.y)) { this.pos.x = safeX; this.pos.z = safeZ; this.vel.set(0, 0, 0); }
    // animasyon
    const hs = Math.hypot(this.vel.x, this.vel.z);
    let anim = hs > 4.5 ? 'Run' : hs > 0.4 ? 'Walk' : 'Idle';
    // nişandayken de bacaklar yürür (kollar IK ile nişanda kalır); geri giderken adımlar ters oynar
    if (this.aimT > 0 && this.weapon > 0 && hs <= 0.4) anim = 'Aim';
    const fwdV = this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw);
    const back = anim === 'Walk' && fwdV < -0.3 ? -1 : 1;
    this.h.play(anim, 0.18, anim === 'Walk' ? back * Math.max(0.6, hs / 1.5) : anim === 'Run' ? hs / 6.5 : 1);
    this.root.position.copy(this.pos); this.root.rotation.set(0, this.yaw, 0);
    const w = WEAPONS[this.weapon];
    this.rig.set(w.gun ? w.id : null);
    if (this.knifeObj) this.knifeObj.visible = w.id === 'knife';
    // isabet sapması: koşarken/zıplarken açılır, nişanda durunca daralır; ateşte büyür
    this.bloom = Math.max(0, (this.bloom || 0) - dt * 0.05);
    const base = w.gun ? (hs > 4.5 ? 0.03 : hs > 0.4 ? 0.014 : 0.006) * (I.aim ? 0.35 : 1) + (this.pos.y > flr + 0.05 ? 0.03 : 0) : 0;
    this.spread = damp(this.spread || 0, base + this.bloom + (this.blind ? 0.05 : 0) - (this.crK > 0.6 && !this.blind ? base * 0.3 : 0), 10, dt);
    // nişangâh hedefin üstünde mi
    this.onTarget = false;
    if (w.gun && (this._tgtT = (this._tgtT || 0) - dt) <= 0) { this._tgtT = 0.08;
      const o = G.camera.position, d = G.camera.getWorldDirection(new THREE.Vector3()), wall = G.world.raycast(o, d, w.range);
      this._onT = false;
      const o2 = o.clone(); if (!this.vehicle) o2.addScaledVector(d, Math.max(0, this.pos.clone().setY(1.35).sub(o).dot(d) - 0.35));
      for (const p of G.peds) if (!p.dead && p.pos.distanceToSquared(o2) < w.range * w.range) { const r = G.gore.rayPed(o2, d, wall, p); if (r) { this._onT = true; break; } }
    }
    this.onTarget = !!this._onT;
    if (this.surrender) this.h.post = () => this.handsUp();
    else if (w.gun) {
      const aim = G.camera.getWorldDirection(new THREE.Vector3()), aiming = this.aimT > 0;
      // çömelik + sağ tık yok + ateş: siperin üstünden körlemesine ateş (silah baş üstünde, kafa siperde)
      this.blind = this.crK > 0.6 && aiming && !I.aim && !G.pov;
      if (this.blind) {
        // kör atış: silahı siperin en açık yerinden azıcık çıkar — önce üstten, kapalıysa sağ/sol yandan (gövde siperde kalır)
        const f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), rt = new THREE.Vector3(-f.z, 0, f.x), base = this.pos.clone();
        this._blindT = (this._blindT || 0) - dt;
        if (this._blindT <= 0 || !this._blindHP) {
          this._blindT = 0.25;
          const ad = aim.clone().setY(0).normalize(), free = (p) => G.world.raycast(p, ad, 1.6) >= 1.4;
          const C = [base.clone().add(new THREE.Vector3(0, 1.58, 0)).addScaledVector(f, 0.3), base.clone().add(new THREE.Vector3(0, 0.98, 0)).addScaledVector(rt, 0.62).addScaledVector(f, 0.22), base.clone().add(new THREE.Vector3(0, 0.98, 0)).addScaledVector(rt, -0.62).addScaledVector(f, 0.22)];
          let pick = 0; for (let k = 0; k < C.length; k++) if (free(C[k])) { pick = k; break; }
          this._blindK = pick; this._blindOff = C[pick].sub(base);
        }
        this._blindHP = this.pos.clone().add(this._blindOff);
        this.h.post = () => { this.crouchPose(); this.rig.update(dt, aim, true, this.root, this.yaw, this.root.position.clone().setY(this.pos.y).add(this._blindOff)); };
      }
      else this.h.post = () => { this.crouchPose(); this.rig.update(dt, aim, aiming, this.root, this.yaw); };
    }
    else if (this.punch) { this.punchStep(dt); this.h.post = () => this.punchPose(); }
    else this.h.post = this.crK > 0.01 ? () => this.crouchPose() : null;
    if (this.crK > 0.01 && (this.surrender || (!w.gun && this.punch))) { const bp = this.h.post; this.h.post = () => { this.crouchPose(); bp && bp(); }; }
    if (this.crK > 0.01) { if (anim === 'Run') this.h.play('Walk', 0.2, 0.7); }
    this.phoneStep(dt);
    this.h.update(dt);
    // taser lazeri
    if (w.id === 'taser' && this.aimT > 0) { const o = G.camera.position, d = G.camera.getWorldDirection(new THREE.Vector3()); const t = G.world.raycast(o, d, 30); const m = this.rig.models.taser.userData.laser.getWorldPosition(new THREE.Vector3()); G.taserFX.laser(true, m, o.clone().addScaledVector(d, Math.min(t, 30))); }
    else G.taserFX && G.taserFX.laser(false);
  }
}

// park halindeki/sürücüsüz araca yakın mı
export function nearestVehicle(G, pos, maxD = 4) {
  let best = null, bd = maxD;
  for (const v of G.vehicles) {
    if (v.hp <= -50 || v.pos.distanceTo(pos) > maxD + v.spec.len) continue;
    // gövde dikdörtgenine uzaklık (uzun araçların ön/arka uçlarında da çalışır); kapı tarafı hafifçe öncelikli
    const L = v.toLocal(pos), ex = Math.max(0, Math.abs(L.x) - v.spec.wid / 2), ez = Math.max(0, Math.abs(L.z) - v.spec.len / 2);
    const d = Math.hypot(ex, ez) + (ez > 0 ? 0.3 : 0);
    if (d < bd) { bd = d; best = v; }
  }
  return best;
}
export { Vehicle };
// yayalar da aynı çömelme pozunu kullanır (kök aşağı, ayaklar yerde, dizler bükülür)
Ped.prototype.crouchPose = Player.prototype.crouchPose;
