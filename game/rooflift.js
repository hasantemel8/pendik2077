// Panoramik cam asansör: lobi (kat 0) ⇄ hastane kulesinin çatısı (helikopter pisti, 52 m).
// Işınlanma yok: kabine yürüyerek girersin, kabin kulenin güney cephesinde yukarı çıkar (podyumun üstünden şehir manzarası),
// çatıda kabinden yürüyerek inersin. Çatı yürünebilir, kenarlarında korkuluk var; dolaşıp manzaraya bakılabilir.
import * as THREE from 'three';
import { HOSP } from './interior.js';

const ROOF = { x0: -70, x1: 10, z0: -100, z1: -70, y: 52 };
const SHAFT = { x: 0, z0: -69.95, z1: -67.75 };                 // kule cephesine yaslı kuyu; alt ucu lobi asansör kapısının arkası
const CZ = (SHAFT.z0 + SHAFT.z1) / 2, HW = 1.2;                  // kabin merkezi z, yarım genişlik
const LOBBY_OUT = new THREE.Vector3(SHAFT.x, 0, HOSP.z0 + 1.6);  // lobide kabin önü
const ROOF_OUT = new THREE.Vector3(SHAFT.x, ROOF.y, ROOF.z1 - 1.8); // çatıda kabin önü
const SPEED = 4.2;                                               // m/sn (52 m ≈ 13 sn)

export function createRoofLift(G, scene) {
  const W = G.world;
  /* ---- yürünebilir çatı + kabin zemini ---- */
  let cabY = 0;
  G.floorFns = G.floorFns || [];
  G.floorFns.push((x, z, y) => (y > ROOF.y - 6 && x > ROOF.x0 && x < ROOF.x1 && z > ROOF.z0 && z < ROOF.z1 ? ROOF.y : null));
  G.floorFns.push((x, z, y) => (Math.abs(x - SHAFT.x) < HW && z > SHAFT.z0 && z < SHAFT.z1 && Math.abs(y - cabY) < 1.5 ? cabY : null));

  /* ---- görseller: korkuluk, kuyu rayları, cam kabin ---- */
  const g = new THREE.Group(); g.name = 'rooflift';
  const rail = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.45, metalness: 0.7 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe3f2, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false });
  const frame = new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.4, metalness: 0.8 });
  const floorM = new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.8 });
  const box = (x0, x1, z0, z1, y0, h, m, parent = g) => { const me = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), m); me.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); me.castShadow = m !== glass; parent.add(me); return me; };
  // korkuluk (çarpışmalı); kuzey-güney kenarında kabinin önü açık
  const t = 0.1, rh = 1.1, y = ROOF.y;
  const railBox = (x0, x1, z0, z1) => { box(x0, x1, z0, z1, y, rh, rail); box(x0, x1, z0, z1, y + rh - 0.06, 0.06, frame); W.addBox(x0, x1, z0, z1, rh, y, 'roof'); };
  railBox(ROOF.x0, ROOF.x1, ROOF.z0, ROOF.z0 + t); railBox(ROOF.x0, ROOF.x0 + t, ROOF.z0, ROOF.z1); railBox(ROOF.x1 - t, ROOF.x1, ROOF.z0, ROOF.z1);
  railBox(ROOF.x0, SHAFT.x - HW - 0.1, ROOF.z1 - t, ROOF.z1); railBox(SHAFT.x + HW + 0.1, ROOF.x1, ROOF.z1 - t, ROOF.z1);
  // kuyu rayları: podyum çatısından (14 m) kule tepesine
  for (const sx of [-1, 1]) box(SHAFT.x + sx * (HW + 0.08) - 0.06, SHAFT.x + sx * (HW + 0.08) + 0.06, SHAFT.z0 + 0.05, SHAFT.z0 + 0.25, 14, ROOF.y + 3.2 - 14, frame);
  box(SHAFT.x - HW - 0.2, SHAFT.x + HW + 0.2, SHAFT.z0, SHAFT.z1 + 0.1, ROOF.y + 3.1, 0.25, frame);   // tepe kirişi
  // kabin (hareketli)
  const cab = new THREE.Group(); g.add(cab);
  box(SHAFT.x - HW, SHAFT.x + HW, SHAFT.z0, SHAFT.z1, -0.12, 0.12, floorM, cab);
  box(SHAFT.x - HW, SHAFT.x + HW, SHAFT.z0, SHAFT.z1, 2.55, 0.12, frame, cab);
  for (const [x0, x1, z0, z1] of [[SHAFT.x - HW, SHAFT.x - HW + 0.05, SHAFT.z0, SHAFT.z1], [SHAFT.x + HW - 0.05, SHAFT.x + HW, SHAFT.z0, SHAFT.z1], [SHAFT.x - HW, SHAFT.x + HW, SHAFT.z1 - 0.05, SHAFT.z1]])
    box(x0, x1, z0, z1, 0, 2.55, glass, cab);
  for (const sx of [-1, 1]) for (const sz of [SHAFT.z0, SHAFT.z1]) box(SHAFT.x + sx * HW - 0.04, SHAFT.x + sx * HW + 0.04, sz - 0.04, sz + 0.04, 0, 2.6, frame, cab);
  box(SHAFT.x - HW, SHAFT.x + HW, SHAFT.z1 - 0.05, SHAFT.z1, 1.0, 0.05, frame, cab);   // tutamak
  const lamp = new THREE.PointLight(0xfff2d8, 6, 5, 2); lamp.position.set(SHAFT.x, 2.3, CZ); cab.add(lamp);
  scene.add(g);

  /* ---- kat göstergesi ---- */
  const ind = document.createElement('div');
  ind.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:24;pointer-events:none;display:none;padding:8px 18px;background:rgba(8,10,14,.82);border:1px solid #19f0ff;color:#19f0ff;font:800 22px Rajdhani,Arial;letter-spacing:.2em;text-align:center';
  document.body.appendChild(ind);

  /* ---- yolculuk ---- */
  // ride: { phase: in | move | out, from, to, t, dir }
  let ride = null;
  const P = () => G.player;
  function start(up) {
    if (ride) return;
    const p = P(); cabY = up ? 0 : ROOF.y; cab.position.y = cabY;
    ride = { phase: 'in', up, t: 0, from: p.pos.clone(), inAt: new THREE.Vector3(SHAFT.x, cabY, CZ) };
    G.audio.beep && G.audio.beep(880, 0.08, 0.06);
  }
  function lockPlayer(at, yaw) {
    const p = P(); p.pos.copy(at); p.vy = 0; if (p.vel) p.vel.set(0, 0, 0);
    if (yaw != null) p.yaw += Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)) * 0.15;
    if (p.root) { p.root.position.copy(at); p.root.rotation.set(0, p.yaw, 0); }
  }
  function update(dt) {
    cab.position.y = cabY;
    if (!ride) return;
    const p = P(); ride.t += dt;
    if (p.dead || p.vehicle || p.craft) { ride = null; ind.style.display = 'none'; return; }
    if (ride.phase === 'in') {                     // kabine yürü
      const k = Math.min(1, ride.t / 0.9), e = k * k * (3 - 2 * k);
      lockPlayer(ride.from.clone().lerp(ride.inAt, e), ride.up ? 0 : Math.PI);
      p.h && p.h.play(k < 1 ? 'Walk' : 'Idle', 0.15);
      if (k >= 1) { ride.phase = 'move'; ride.t = 0; G.audio.doorClose && G.audio.doorClose(); ind.style.display = 'block'; }
    } else if (ride.phase === 'move') {            // yukarı / aşağı: kamera serbest, manzara
      const target = ride.up ? ROOF.y : 0, d = target - cabY, s = Math.sign(d);
      const v = Math.min(SPEED, 0.6 + Math.abs(d) * 0.9, 0.6 + Math.abs(cabY - (ride.up ? 0 : ROOF.y)) * 0.9);   // yumuşak kalkış/duruş
      cabY = Math.abs(d) < v * dt ? target : cabY + s * v * dt; cab.position.y = cabY;
      lockPlayer(new THREE.Vector3(SHAFT.x, cabY, CZ), ride.up ? 0 : Math.PI);
      p.h && p.h.play('Idle', 0.2);
      const fl = Math.round(cabY / 4.3);
      ind.textContent = `${ride.up ? '▲' : '▼'}  ${cabY > ROOF.y - 0.5 ? 'ÇATI · HELİKOPTER PİSTİ' : fl === 0 ? 'LOBİ' : 'KAT ' + Math.min(12, fl)}`;
      if (cabY === target) { ride.phase = 'out'; ride.t = 0; ride.from = p.pos.clone(); G.audio.beep && G.audio.beep(1320, 0.12, 0.06); G.audio.doorOpen && G.audio.doorOpen(); }
    } else if (ride.phase === 'out') {             // kabinden çık
      const k = Math.min(1, ride.t / 0.9), e = k * k * (3 - 2 * k), to = ride.up ? ROOF_OUT : LOBBY_OUT;
      lockPlayer(ride.from.clone().lerp(to, e), ride.up ? Math.PI : 0);
      p.h && p.h.play(k < 1 ? 'Walk' : 'Idle', 0.15);
      if (k >= 1) { ride = null; setTimeout(() => { if (!ride) ind.style.display = 'none'; }, 900); if (cabY > 1) G.hud.toast('ÇATI', 'Helikopter pisti. Korkuluk boyunca dolaşıp manzaraya bakabilirsin; asansör kabinin önünde E.'); }
    }
  }
  const onRoof = (p) => p.y > ROOF.y - 2 && p.x > ROOF.x0 && p.x < ROOF.x1 && p.z > ROOF.z0 && p.z < ROOF.z1;

  return {
    ROOF, update, get riding() { return !!ride; },
    onRoof,
    interact(pos, pressed) {
      if (ride) return null;
      if (G.inHospital && pos.y < 2 && Math.hypot(pos.x - SHAFT.x, pos.z - (HOSP.z0 + 0.9)) < 1.8) {
        if (pressed) start(true);
        return '<b>E</b> panoramik asansör · <b>çatı: helikopter pisti</b>';
      }
      if (onRoof(pos) && Math.hypot(pos.x - ROOF_OUT.x, pos.z - ROOF_OUT.z) < 2.2) {
        if (pressed) start(false);
        return '<b>E</b> panoramik asansör · <b>lobiye in</b>';
      }
      return null;
    },
  };
}
