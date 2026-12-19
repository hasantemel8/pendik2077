// ACİL sedyeleri artık anlamsızca ortada durmuyor: ambulansla gelen, yatak bekleyen koridor hastaları.
// Döngü: bekliyor (E ile muayene) → hasta bakıcı gelir, sedyeyi asansöre (servis / BT) iter → bir süre sonra
// paramedik ambulans kapısından yeni hastayla aynı yere getirir → yeniden bekliyor.
import * as THREE from 'three';
import { humanModel } from './assets.js';
import { canvasTex } from './util.js';

const LIFT = [new THREE.Vector3(37.4, 0, -51), new THREE.Vector3(8, 0, -51), new THREE.Vector3(6, 0, -62), new THREE.Vector3(4, 0, -66.4)];
const AMB_IN = [new THREE.Vector3(65, 0, -29.5), new THREE.Vector3(65, 0, -37)];
const PORTER = { skin: 0xc58c62, shirt: 0x2e6f9e, pants: 0x2e6f9e, shoes: 0xeeeeee, hair: 0x111111 };
const MEDIC = { skin: 0xe0ac86, shirt: 0xd9531e, pants: 0x1c2230, shoes: 0x151515, hair: 0x2b1a10 };
const SCRUB = { skin: 0xe0ac86, shirt: 0x8fb7d8, pants: 0x8fb7d8, shoes: 0xdddddd, hair: 0x2b1a10 };
const TAGS = [['SARI ALAN', '#ffd84a'], ['YATAK BEKLİYOR', '#19f0ff'], ['KIRMIZI ALAN', '#ff3b5c'], ['BT SIRASINDA', '#a07bff']];

function label(text, col) {
  const t = canvasTex(256, 64, (c, w, h) => { c.fillStyle = 'rgba(5,12,20,.82)'; c.fillRect(0, 0, w, h); c.strokeStyle = col; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = col; c.font = '800 26px Arial'; c.textAlign = 'center'; c.fillText(text, w / 2, 42); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, toneMapped: false, transparent: true }));
  s.scale.set(1.3, 0.33, 1); return s;
}

export function createStretchers(G) {
  const I = G.interior, list = [];
  /* ---- 112 ambulansı: yoldan gelir, acil rampasına geri geri yanaşır, paramedik arka kapıdan sedyeyle iner ---- */
  const RAMP = new THREE.Vector3(65, 0, -17), ROADZ = 2.5;
  const amb = { v: null, state: 'none', seg: 0, t: 0, onArrive: null };
  const bez = (a, c, b, u) => new THREE.Vector3((1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x, 0, (1 - u) * (1 - u) * a.z + 2 * (1 - u) * u * c.z + u * u * b.z);
  // her parça: [başlangıç, kontrol, bitiş, süre, geri mi]
  const IN = [[new THREE.Vector3(-30, 0, ROADZ), new THREE.Vector3(25, 0, ROADZ), new THREE.Vector3(76, 0, ROADZ), 7, false],
    [new THREE.Vector3(76, 0, ROADZ), new THREE.Vector3(65, 0, ROADZ), RAMP.clone(), 6, true]];
  const OUT = [[RAMP.clone(), new THREE.Vector3(65, 0, ROADZ), new THREE.Vector3(88, 0, ROADZ), 5, false],
    [new THREE.Vector3(88, 0, ROADZ), new THREE.Vector3(130, 0, ROADZ), new THREE.Vector3(175, 0, ROADZ), 5, false]];
  function ambDrive(dt, segs) {
    const v = amb.v, S = segs[amb.seg]; amb.t = Math.min(1, amb.t + dt / S[3]);
    const u = amb.t < 1 ? amb.t * amb.t * (3 - 2 * amb.t) : 1;   // yumuşak kalkış/duruş
    const p = bez(S[0], S[1], S[2], u), q = bez(S[0], S[1], S[2], Math.min(1, u + 0.02));
    const dx = q.x - p.x, dz = q.z - p.z;
    if (Math.hypot(dx, dz) > 1e-4) { const yaw = Math.atan2(dx, dz) + (S[4] ? Math.PI : 0); v.yaw = yaw; }
    v.vx = (p.x - v.pos.x) / Math.max(dt, 1e-3); v.vz = (p.z - v.pos.z) / Math.max(dt, 1e-3); v.r = 0;
    v.pos.x = p.x; v.pos.z = p.z;
    if (amb.t >= 1) { amb.seg++; amb.t = 0; if (amb.seg >= segs.length) { v.vx = v.vz = 0; return true; } }
    return false;
  }
  function ambCall(onArrive) {
    if (amb.state !== 'none') return false;
    const v = G.spawnVehicle('ambulance', IN[0][0].x, IN[0][0].z, Math.PI / 2, { mode: 'parked' });
    v.locked = true; v.keep = true; v.sirenOn = true; v.beam && (v.beam.visible = true); v.amb112 = true;
    v.kineFn = (dt) => { if (amb.state === 'in' && ambDrive(dt, IN)) { amb.state = 'wait'; v.sirenOn = false; amb.onArrive && amb.onArrive(); }
      else if (amb.state === 'out' && ambDrive(dt, OUT)) { amb.state = 'none'; G.scene.remove(v.root); const i = G.vehicles.indexOf(v); if (i >= 0) G.vehicles.splice(i, 1); amb.v = null; }
      else if (amb.state === 'wait') { v.vx = v.vz = 0; v.pos.x = RAMP.x; v.pos.z = RAMP.z; v.yaw = 0; } };
    v.onTaken = () => {   // oyuncu ambulansı aldı: senaryodan çık, hasta (yoldaysa) yine de gelsin, sıradaki çağrıya yeni ambulans
      v.kineFn = null; v.amb112 = false; v.keep = false; v.locked = false;
      if (amb.v === v) { const st = amb.state, cb = amb.onArrive; Object.assign(amb, { v: null, state: 'none', onArrive: null }); if (st === 'in' && cb) cb(); }
    };
    Object.assign(amb, { v, state: 'in', seg: 0, t: 0, onArrive });
    return true;
  }
  const ambLeave = () => { if (amb.state === 'wait' && amb.v) { amb.state = 'out'; amb.seg = 0; amb.t = 0; } };
  const REAR = new THREE.Vector3(65, 0, -21.2);

  const lay = (st) => {
    const pt = humanModel('ped', SCRUB); pt.pose('Idle', 0); pt.root.rotation.set(-Math.PI / 2, 0, 0); pt.root.position.set(0, 0.94, 0.92);
    const lieG = new THREE.Group(); lieG.rotation.y = Math.PI; lieG.add(pt.root); st.add(lieG); st.userData.lie = lieG;
  };
  for (const s of I.stretchers || []) {
    if (s.x < 38) continue;                               // lobidekiler süs olarak kalsın
    const e = { ...s, home: new THREE.Vector3(s.x, 0, s.z), st: s.st, state: s.occ ? 'wait' : 'away', t: s.occ ? 0 : 20 + Math.random() * 25,
      c: G.clinic.nextCase('sedye'), pusher: null, path: [], tag: null };
    if (!s.occ) { s.st.visible = false; s.box.broken = true; }
    e.setTag = () => { if (e.tag) e.st.parent.remove(e.tag); const [t, col] = e.meta ? e.meta.tag : TAGS[(Math.random() * TAGS.length) | 0]; e.tag = label(t, col); e.tag.position.set(e.home.x, 1.75, e.home.z); e.st.parent.add(e.tag); };
    if (s.occ) e.setTag();
    list.push(e);
  }
  // ACİL içinden geçen yol: önce koridor şeridine (z -44), sonra hedefe
  const toLift = (e) => [new THREE.Vector3(e.home.x, 0, -44.2), new THREE.Vector3(44, 0, -50), ...LIFT.map((v) => v.clone())];
  const fromAmb = (e) => [...AMB_IN.map((v) => v.clone()), new THREE.Vector3(e.home.x, 0, -44.2), e.home.clone()];
  // yatağa giden yol: koridor şeridi → hemşire bankosunun yanından → yatağın önü (ortada durmaz)
  const toBed = (p) => { const lane = p.at.x < 65 ? 54.6 : 75.6; return [...AMB_IN.map((v) => v.clone()), new THREE.Vector3(lane, 0, -44.2), new THREE.Vector3(lane, 0, -61.4), new THREE.Vector3(p.at.x, 0, -61.4)]; };
  const spawnPusher = (e, col, at) => { const h = humanModel('ped', col); h.root.position.copy(at); I.group.add(h.root); h.play('Walk', 0); e.pusher = h; };

  // sedyeyi + iteni ilerlet; iten baş ucunda, sedyenin -z yerel ekseni tarafında
  const move = (e, dt) => {
    const st = e.st, tgt = e.path[0]; if (!tgt) return true;
    const P = G.player, fx = Math.sin(st.rotation.y), fz = Math.cos(st.rotation.y);
    const dx = tgt.x - st.position.x, dz = tgt.z - st.position.z, d = Math.hypot(dx, dz);
    // oyuncu önündeyse bekle (ezip geçmesin)
    const px = P.pos.x - st.position.x, pz = P.pos.z - st.position.z, ahead = px * fx + pz * fz, lat = Math.abs(px * fz - pz * fx);
    const blocked = !P.vehicle && ahead > 0 && ahead < 2.2 && lat < 0.8;
    if (d < 0.1) { e.path.shift(); return !e.path.length; }
    const want = Math.atan2(dx, dz); st.rotation.y += Math.atan2(Math.sin(want - st.rotation.y), Math.cos(want - st.rotation.y)) * Math.min(1, dt * 3);
    const V = e.sp || 1.25, sp = blocked ? 0 : Math.min(d, V * dt) * Math.max(0.25, Math.cos(want - st.rotation.y));
    if (d < 0.6) { const s2 = blocked ? 0 : Math.min(d, V * dt); st.position.x += dx / d * s2; st.position.z += dz / d * s2; }
    else { st.position.x += fx * sp; st.position.z += fz * sp; }
    if (e.pusher) {
      const h = e.pusher.root; h.position.set(st.position.x - Math.sin(st.rotation.y) * 1.45, 0, st.position.z - Math.cos(st.rotation.y) * 1.45);
      h.rotation.y = st.rotation.y; e.pusher.play(blocked ? 'Idle' : 'Walk', 0.25);
    }
    return false;
  };
  const freePusher = (e) => { if (e.pusher) { I.group.remove(e.pusher.root); e.pusher = null; } };

  // ---- yataktan çıkış: taburcu yürüyerek kapıdan çıkar; yatış/konsültasyon/ameliyat sedyeyle asansöre gider ----
  // animasyon bitene kadar yatak dolu sayılır (yerine yeni hasta gelmez)
  const escorts = [];
  const laneOf = (p) => (p.at.x < 65 ? 54.6 : 75.6);
  function escort(p, how, onEnd) {
    const front = new THREE.Vector3(p.at.x, 0, -61.4), lane = laneOf(p);
    if (how === 'walk') {
      const h = humanModel('ped'); h.root.position.copy(front); h.root.visible = false; I.group.add(h.root); h.play('Idle', 0);
      escorts.push({ how, p, onEnd, h, t: 0, phase: 'getup',
        walk: [new THREE.Vector3(lane, 0, -61.4), new THREE.Vector3(lane, 0, -44.2), AMB_IN[1].clone(), AMB_IN[0].clone(), new THREE.Vector3(65, 0, -23)] });
      return;
    }
    const src = list[0] && list[0].st; if (!src) { p.obj.visible = false; onEnd(); return; }
    const keep = src.userData.lie, cp = (o) => {   // userData'yı kopyalamadan (animasyon nesneleri döngüsel) yalın geometri kopyası
      const n = o.isMesh ? new THREE.Mesh(o.geometry, o.material) : new THREE.Group();
      n.position.copy(o.position); n.rotation.copy(o.rotation); n.scale.copy(o.scale); n.castShadow = o.castShadow;
      for (const c of o.children) if (c !== keep && !c.isSprite) n.add(cp(c)); return n; };
    const st = cp(src);
    st.visible = true; st.position.set(44, 0, -50); st.rotation.y = Math.atan2(lane - 44, -44.2 + 50); I.group.add(st);
    const e = { how, p, onEnd, st, pusher: null, sp: 2.0, phase: 'come', t: 0,
      path: [new THREE.Vector3(lane, 0, -44.2), new THREE.Vector3(lane, 0, -61.4), front.clone()] };
    spawnPusher(e, PORTER, st.position.clone()); escorts.push(e);
    if (G.inAcil) G.hud.toast('HASTA BAKICI', `${G.interior.beds.indexOf(p.bed) + 1} numaralı yataktaki hastayı almaya geliyor.`);
  }
  function escortStep(e, dt) {
    e.t += dt;
    if (e.how === 'walk') {
      const h = e.h;
      if (e.phase === 'getup') { if (e.t > 1.2) { e.p.obj.visible = false; h.root.visible = true; e.phase = 'go'; } return false; }   // hasta toparlanıp kalkar
      const tgt = e.walk[0]; if (!tgt) return true;
      const dx = tgt.x - h.root.position.x, dz = tgt.z - h.root.position.z, d = Math.hypot(dx, dz);
      if (d < 0.2) { e.walk.shift(); return !e.walk.length; }
      const s = Math.min(d, 1.3 * dt); h.root.position.x += dx / d * s; h.root.position.z += dz / d * s; h.root.rotation.y = Math.atan2(dx, dz); h.play('Walk', 0.2); h.update(dt);
      return false;
    }
    if (e.phase === 'come') { if (move(e, dt)) { e.phase = 'load'; e.t = 0; if (e.pusher) e.pusher.play('Idle', 0.2); } return false; }
    if (e.phase === 'load') {                 // hastayı yataktan sedyeye aktar
      if (e.t > 1.4 && !e.st.userData.lie) { e.p.obj.visible = false; lay(e.st); G.audio && G.audio.beep && G.audio.beep(660, 0.05, 0.03); }
      if (e.t > 2.4) { e.phase = 'out'; e.sp = 1.4; const lane = laneOf(e.p); e.path = [new THREE.Vector3(lane, 0, -61.4), new THREE.Vector3(lane, 0, -44.2), new THREE.Vector3(44, 0, -50), ...LIFT.map((v) => v.clone())]; }
      return false;
    }
    return move(e, dt);                       // asansöre
  }
  function escortEnd(e) {
    if (e.h) I.group.remove(e.h.root);
    if (e.st) { I.group.remove(e.st); }
    freePusher(e); e.p.obj.visible = false; e.onEnd && e.onEnd();
  }

  return {
    list,
    escort,
    get escorts() { return escorts.length; },
    // twolives.js: çatışma yaralısını bir sonraki ambulansla getir
    // acilflow varken koridorda hasta bekletilmez: hasta boş bir yatağa taşınır
    forceArrival(c, meta) {
      const e = list.find((x) => x.state === 'away'); if (!e) return false;
      if (G.acilFlow && G.acilFlow.claimBed) { const p = G.acilFlow.claimBed(); if (!p) return false; e.bed = p; }
      e.c = c; e.meta = meta; e.t = 0; return true;
    },
    // nöbet başı: ambulansı beklemeden paramedik hastayı sedyeyle acil kapısından içeri sokuyor
    atDoor(p, c) {
      const e = list.find((x) => x.state === 'away'); if (!e) return false;
      e.bed = p; e.c = c; e.meta = null; e.t = Infinity;
      e.st.visible = true; lay(e.st); e.st.position.copy(AMB_IN[0]); e.st.rotation.y = Math.PI;
      spawnPusher(e, MEDIC, AMB_IN[0].clone().add(new THREE.Vector3(0, 0, 1.4))); e.path = toBed(p); e.state = 'in'; e.fromAmb = false;
      return true;
    },
    toBed(p, c, meta) {
      const e = list.find((x) => x.state === 'away'); if (!e) return false;
      e.bed = p; e.c = c; e.meta = meta; e.t = 0; return true;
    },
    interact(pos, pressed) {
      for (const e of list) {
        if (e.state !== 'wait') continue;
        if (Math.hypot(pos.x - e.home.x, pos.z - e.home.z) > 1.9) continue;
        if (pressed) {
          const p = { kind: 'sedye', obj: e.st, at: e.home, c: e.c, away: 0 };
          p.onDone = (r) => {
            if (e.meta) { const m = e.meta; e.meta = null; m.onResult && m.onResult(r); }
            e.c = G.clinic.nextCase('sedye'); e.state = 'porterIn';
            if (e.tag) { e.st.parent.remove(e.tag); e.tag = null; }
            spawnPusher(e, PORTER, LIFT[0].clone()); e.walk = [new THREE.Vector3(e.home.x - Math.sin(e.ry) * 1.45, 0, e.home.z - Math.cos(e.ry) * 1.45)];
            G.hud.toast('HASTA BAKICI', 'Hasta servise / görüntülemeye çıkarılıyor. Sedyeyi asansöre götürüyor.');
          };
          G.clinic.startCase(p);
        }
        return `<b>E</b> sedyedeki hastayı muayene et · <span style="opacity:.8">${e.c.age} yaş · ${e.c.cc}</span>`;
      }
      return null;
    },
    update(dt) {
      const P = G.player;
      for (let i = escorts.length - 1; i >= 0; i--) {   // uzaktaysan bekletme, hemen bitir
        const e = escorts[i];
        if (Math.hypot(P.pos.x - 65, P.pos.z - 50) > 160 || escortStep(e, dt)) { escorts.splice(i, 1); escortEnd(e); }
        else if (e.pusher) e.pusher.update(dt);
      }
      if (Math.hypot(P.pos.x - 65, P.pos.z - 50) > 160) return;
      for (const e of list) {
        if (e.state === 'porterIn') {               // hasta bakıcı sedyenin baş ucuna yürür
          const h = e.pusher.root, tgt = e.walk[0], dx = tgt.x - h.position.x, dz = tgt.z - h.position.z, d = Math.hypot(dx, dz);
          if (d < 0.15) { e.state = 'out'; e.box.broken = true; e.path = toLift(e); }
          else { const s = Math.min(d, 1.4 * dt); h.position.x += dx / d * s; h.position.z += dz / d * s; h.rotation.y = Math.atan2(dx, dz); e.pusher.play('Walk', 0.2); }
        } else if (e.state === 'leave') {            // paramedik boş elle ambulans kapısına döner
          const h = e.pusher && e.pusher.root, tgt = e.walk[0];
          if (!h || !tgt) { freePusher(e); e.state = 'away'; e.t = Infinity; if (e.fromAmb) { e.fromAmb = false; ambLeave(); } }
          else { const dx = tgt.x - h.position.x, dz = tgt.z - h.position.z, d = Math.hypot(dx, dz);
            if (d < 0.2) e.walk.shift();
            else { const s = Math.min(d, 1.6 * dt); h.position.x += dx / d * s; h.position.z += dz / d * s; h.rotation.y = Math.atan2(dx, dz); e.pusher.play('Walk', 0.2); } }
        } else if (e.state === 'out') {
          if (move(e, dt)) {                           // asansöre girdi
            e.st.visible = false; freePusher(e); if (e.st.userData.lie) { e.st.remove(e.st.userData.lie); e.st.userData.lie = null; }
            e.state = 'away'; e.t = G.acilFlow ? Infinity : 35 + Math.random() * 40; G.acilFlow && G.acilFlow.done(e);
          }
        } else if (e.state === 'away') {
          e.t -= dt;
          if (e.t <= 0 && !e.ambWait) {                // 112 ambulansı çağrıldı: önce araç rampaya yanaşmalı
            if (!ambCall(() => { e.ambWait = false; e.ambReady = true; })) { e.t = 3; continue; }
            e.ambWait = true; if (G.inHospital) G.hud.toast('112', 'Ambulans siren çalarak acile yaklaşıyor…');
          }
          if (e.ambReady) {                            // ambulans yanaştı: paramedik arka kapıdan sedyeyle iner
            e.ambReady = false;
            e.st.visible = true; lay(e.st); e.st.position.copy(REAR); e.st.rotation.y = Math.PI;
            spawnPusher(e, MEDIC, REAR.clone()); e.path = [REAR.clone(), ...(e.bed ? toBed(e.bed) : fromAmb(e))]; e.state = 'in'; e.fromAmb = true;
            if (G.inAcil) G.hud.toast('112', e.bed ? `Paramedik hastayı sedyeyle ${G.interior.beds.indexOf(e.bed.bed) + 1} numaralı yatağa getiriyor.` : 'Paramedik yeni bir hastayı sedyeyle getirdi.');
          }
        } else if (e.state === 'in') {
          if (e.bed && move(e, dt)) {                  // yatağa aktarıldı: sedye boşalır, paramedik ambulansa döner
            const p = e.bed, m = e.meta; e.bed = null; e.meta = null;
            if (e.st.userData.lie) { e.st.remove(e.st.userData.lie); e.st.userData.lie = null; }
            e.st.visible = false; e.state = 'leave'; e.walk = [new THREE.Vector3(p.at.x, 0, -61.4), ...toBed(p).slice(0, 4).reverse(), REAR.clone()];
            G.acilFlow.toBed(p, e.c, m);
          } else if (!e.bed && move(e, dt)) { e.st.position.copy(e.home); e.st.rotation.y = e.ry; e.box.broken = false; freePusher(e); e.state = 'wait'; e.setTag(); if (e.fromAmb) { e.fromAmb = false; ambLeave(); } }
        }
        if (e.pusher) e.pusher.update(dt);
      }
    },
  };
}
