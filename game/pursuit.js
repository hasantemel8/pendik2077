// Polis takibi taktikleri:
//  • YOL KESME (2+ yıldız, sen araçtayken): bir ekip arkandan kovalamaz, gittiğin yöndeki kavşağa önden dolaşıp aracını yola çapraz çeker.
//  • BARİKAT (3+ yıldız): ilerideki bir kavşakta iki polis aracı V şeklinde yolu kapatır, arkalarında silahlı polisler bekler.
//  • HELİKOPTER (yalnız 5 yıldız): tepende döner, projektörüyle seni arar. Işığın içindeysen ve üstün açıksa bütün ekiplere yerini bildirir.
//    Köprü altı, kapalı alan, bina içi ışığı keser; ışıktan çıkınca genişleyen dairelerle arar.
import * as THREE from 'three';
import { heliModel } from './craft.js';

const R = Math.random;

export function createPursuit(G) {
  const scene = G.scene, W = G.world;
  let icptT = 6, blockT = 10, block = null, heli = null;
  const pp = () => (G.player.vehicle ? G.player.vehicle.pos : G.player.pos);
  const heading = () => { const v = G.player.vehicle; if (v && v.speed > 3) return new THREE.Vector2(v.vx, v.vz).normalize(); const P = G.player; return new THREE.Vector2(Math.sin(P.yaw), Math.cos(P.yaw)); };
  // gidiş yönünde, mesafe aralığındaki yol kavşağı (yolun yönü ile birlikte)
  function nodeAhead(min, max) {
    const p = pp(), h = heading(); let best = null, bs = -1e9;
    for (const n of W.nodes) {
      if (!n.adj || !n.adj.length) continue;
      const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz); if (d < min || d > max) continue;
      const al = (dx * h.x + dz * h.y) / d; if (al < 0.75) continue;
      const sc = al * 2 - Math.abs(d - (min + max) / 2) / max; if (sc > bs) { bs = sc; best = n; }
    }
    if (!best) return null;
    // oyuncunun yaklaşacağı kol: kavşaktan oyuncuya en çok bakan komşu
    let ry = 0, rb = -2;
    for (const a of best.adj) { const m = W.nodes[a.to ?? a] || a; if (!m || m.x == null) continue; const ex = m.x - best.x, ez = m.z - best.z, el = Math.hypot(ex, ez) || 1, k = (ex * (p.x - best.x) + ez * (p.z - best.z)) / el; if (k > rb) { rb = k; ry = Math.atan2(ex, ez); } }
    return { p: new THREE.Vector3(best.x, 0, best.z), roadYaw: ry };
  }
  const clearCopAI = (v) => { v.ai.edge = null; v.ai.chaseT = 0; v.ai.sees = false; v.ai.srch = null; };

  /* ---------- yol kesme ---------- */
  function intercept(dt) {
    const P = G.player, cars = G.vehicles.filter((v) => v.kind === 'police' && v.mode === 'police' && v.hp > 0 && v.driver === 'npc');
    for (const v of cars) {
      const a = v.ai; if (!a.icpt) continue;
      // önden dolaşıp kavşağa vardı: aracı yola çapraz çek, polisler insin
      if (v.pos.distanceTo(a.icpt.p) < 10 || a.icptT < G.t) {
        if (v.pos.distanceTo(a.icpt.p) < 14) { v.mode = 'parked'; v.driver = 'npc'; v.vx = v.vz = 0; v.speed = 0; v.yaw = a.icpt.roadYaw + Math.PI / 2 + (R() - 0.5) * 0.4; v.sirenOn = true; v.roadblock = G.t; v.crewOut = false;
          G.hud.toast && G.hud.toast('POLİS TELSİZİ', 'Ekip kavşağı kesti, şüpheli önümüze geliyor!', 'bad'); }
        a.icpt = null;
      }
    }
    // kesen araç: oyuncu geçip gittiyse ya da durduysa yeniden kovalamaya döner
    for (const v of G.vehicles) if (v.roadblock && !v.isBarricade && v.hp > 0) {
      const d = v.pos.distanceTo(pp());
      if (!v.crewOut && d < 30) { v.crewOut = true; for (const sd of [-1, 1]) { const c = G.spawnPed(v.pos.x - Math.cos(v.yaw) * 2 * sd, v.pos.z + Math.sin(v.yaw) * 2 * sd, { cop: true }); if (c) c.unit = v; } }   // yolu kesen ekip araçtan iner
      if ((d > 70 && G.t - v.roadblock > 6) || G.wanted <= 0) { v.roadblock = null; v.mode = G.wanted > 0 ? 'police' : 'traffic'; v.sirenOn = G.wanted > 0; clearCopAI(v); }
    }
    if ((icptT -= dt) > 0 || G.wanted < 2 || !P.vehicle || P.vehicle.speed < 8) return;
    icptT = 11 + R() * 6;
    if (cars.some((v) => v.ai.icpt)) return;
    // kovalayanların en uzaktakisi önden dolaşsın
    const c = cars.filter((v) => v.pos.distanceTo(pp()) > 40).sort((a, b) => b.pos.distanceTo(pp()) - a.pos.distanceTo(pp()))[0] || (cars.length > 1 ? cars[cars.length - 1] : null);
    if (!c) return;
    const n = nodeAhead(90, 190); if (!n) return;
    c.ai.icpt = n; c.ai.icptT = G.t + 25; clearCopAI(c);
  }

  /* ---------- barikat ---------- */
  function barricade(dt) {
    if (block) {
      const d = block.p.distanceTo(pp());
      if (G.wanted < 3 || d > 320 || G.t - block.t > 120) {
        for (const v of block.cars) if (G.vehicles.includes(v) && v.driver !== 'player') { if (v.pos.distanceTo(G.camera.position) > 60 || G.wanted <= 0) G.removeVehicle(v); else { v.isBarricade = false; v.roadblock = null; v.mode = G.wanted > 0 ? 'police' : 'traffic'; clearCopAI(v); } }
        block = null; blockT = 25;
      }
      return;
    }
    if ((blockT -= dt) > 0 || G.wanted < 3 || G.inside) return;
    blockT = 8;
    const n = nodeAhead(140, 240); if (!n) return;
    if (n.p.distanceTo(G.camera.position) < 90) return;   // gözünün önünde belirmesin
    const cars = [], rx = Math.cos(n.roadYaw), rz = -Math.sin(n.roadYaw), fx = Math.sin(n.roadYaw), fz = Math.cos(n.roadYaw);
    for (const s of [-1, 1]) {
      const x = n.p.x + rx * s * 2.7 + fx * 6, z = n.p.z + rz * s * 2.7 + fz * 6;
      const v = G.spawnVehicle('police', x, z, n.roadYaw + Math.PI / 2 + s * 0.38, { mode: 'parked' }); if (!v) continue;
      v.driver = 'npc'; v.sirenOn = true; v.roadblock = G.t; v.isBarricade = true; v.crewOut = true; cars.push(v);
      // aracın arkasında, silahını doğrultmuş polis
      const cp = G.spawnPed(x + fx * 2.2, z + fz * 2.2, { cop: true }); if (cp) { cp.yaw = n.roadYaw + Math.PI; cp.hold = 30; }
    }
    if (!cars.length) return;
    block = { p: n.p.clone(), cars, t: G.t };
    G.hud.toast && G.hud.toast('POLİS TELSİZİ', 'İleride barikat kuruldu! Yolu kapattık, kaçamaz.', 'bad');
  }

  /* ---------- helikopter ---------- */
  function makeHeli() {
    const m = heliModel('polis'); m.root.scale.setScalar(0.9);
    const p0 = pp(), a = R() * 6.28;
    m.root.position.set(p0.x + Math.sin(a) * 260, 70, p0.z + Math.cos(a) * 260); scene.add(m.root);
    const tgt = new THREE.Object3D(); scene.add(tgt);
    const spot = { visible: true };   // gerçek ışık yok: sahneye ışık eklemek bütün shader'ları yeniden derletir ve FPS düşürür; yerdeki parlak halka + hüzme yeter
    // görünür ışık hüzmesi (hafif sis içinde koni)
    const coneG = new THREE.ConeGeometry(1, 1, 24, 1, true); coneG.translate(0, -0.5, 0); coneG.rotateX(-Math.PI / 2);
    const cone = new THREE.Mesh(coneG, new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    cone.userData.noHit = true; cone.userData.noAO = true; scene.add(cone);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.userData.noHit = true; scene.add(pool);
    G.hud.toast && G.hud.toast('POLİS TELSİZİ', 'Hava desteği geldi. Helikopter bölgede, projektör açık.', 'bad');
    return { m, spot, tgt, cone, pool, light: p0.clone(), last: p0.clone(), sees: false, lostT: 0, srchA: R() * 6.28, leave: false, t: 0 };
  }
  function removeHeli() { for (const o of [heli.m.root, heli.tgt, heli.cone, heli.pool]) scene.remove(o); heli = null; G.heliSees = false; }
  function helicopter(dt) {
    if (!heli) { if (G.wanted >= 5 && !G.inside) heli = makeHeli(); else { G.heliSees = false; return; } }
    const h = heli, root = h.m.root, p = pp(); h.t += dt;
    h.m.rotor.rotation.y += dt * 38; if (h.m.tail) h.m.tail.rotation.x += dt * 60;
    if (h.m.beacon) h.m.beacon.visible = Math.sin(h.t * 7) > 0;
    if (G.wanted < 5) h.leave = true;
    if (h.leave) {   // görev bitti: yükselip uzaklaşır
      const away = new THREE.Vector3(root.position.x - p.x, 0, root.position.z - p.z).normalize();
      root.position.addScaledVector(away, 30 * dt); root.position.y += 6 * dt; h.cone.visible = h.pool.visible = h.spot.visible = false;
      if (root.position.distanceTo(p) > 380) removeHeli();
      G.heliSees = false; return;
    }
    // ışık noktası: görüyorsa oyuncuya kilitlenir (biraz geriden), görmüyorsa son görülen yerin etrafında genişleyen dairelerle tarar
    const lightP = h.light, under = G.inside || G.player.craft && false;
    const covered = under || W.raycast(p.clone().setY(1.6), new THREE.Vector3(0, 1, 0), 60) < 59;   // üstü kapalı (köprü, sundurma)
    const inBeam = Math.hypot(lightP.x - p.x, lightP.z - p.z) < 7.5;
    // görüş: oyuncudan helikoptere doğru ışın (binalar arada mı)
    const eye = p.clone().setY(p.y + 1.5), toH = root.position.clone().sub(eye), hL = toH.length(); toH.normalize();
    const losH = !covered && W.raycast(eye, toH, hL) >= hL - 1;
    h.sees = inBeam && losH;
    if (h.sees) { h.last.copy(p); h.lostT = 0; lightP.lerp(p, Math.min(1, dt * 3.5)); }
    else {
      h.lostT += dt;
      if (h.lostT < 1.2 && !covered) lightP.lerp(p, Math.min(1, dt * 2.2));   // ışığın kenarına kaçtıysan hemen yakalar
      else { h.srchA += dt * 0.9; const rr = 6 + Math.min(45, h.lostT * 2.2); const g = new THREE.Vector3(h.last.x + Math.sin(h.srchA) * rr, 0, h.last.z + Math.cos(h.srchA) * rr); lightP.lerp(g, Math.min(1, dt * 1.6)); }
    }
    lightP.y = 0;
    // uçuş: ışık noktasının 35 m gerisinde, 42-50 m irtifada, yavaş daire
    const orbit = h.t * 0.18, want = new THREE.Vector3(lightP.x + Math.sin(orbit) * 32, 44 + Math.sin(h.t * 0.4) * 4, lightP.z + Math.cos(orbit) * 32);
    const dv = want.clone().sub(root.position), dl = dv.length(), sp = Math.min(dl, (dl > 80 ? 32 : 14) * dt);
    if (dl > 0.01) root.position.addScaledVector(dv.normalize(), sp);
    const look = Math.atan2(lightP.x - root.position.x, lightP.z - root.position.z);
    root.rotation.y += Math.atan2(Math.sin(look - root.rotation.y), Math.cos(look - root.rotation.y)) * Math.min(1, dt * 1.5);
    root.rotation.z = Math.sin(h.t * 0.7) * 0.04; root.rotation.x = Math.min(0.15, dl / 400);
    h.tgt.position.copy(lightP);
    // görünür hüzme ve yerdeki ışık halkası
    const src = root.localToWorld(new THREE.Vector3(0, 0.9, 1.6)), L = src.distanceTo(lightP), rad = Math.tan(0.16) * L;
    h.cone.position.copy(src); h.cone.lookAt(lightP); h.cone.scale.set(rad, rad, L);
    h.pool.position.set(lightP.x, (G.floorAt ? G.floorAt(lightP.x, lightP.z, 0) : 0) + 0.05, lightP.z); h.pool.scale.setScalar(rad * 0.95);
    h.pool.material.opacity = h.sees ? 0.42 : 0.28;
    G.heliSees = h.sees;
    // telsiz: helikopter görüyorsa bütün ekipler yerini bilir
    if (h.sees) for (const v of G.vehicles) if (v.mode === 'police' && v.ai) { (v.ai.lastSeen || (v.ai.lastSeen = new THREE.Vector3())).copy(p); v.ai.lostT = 0; v.ai.srch = null; }
  }

  return {
    get heli() { return heli; }, get block() { return block; },
    // vehicles.js copTarget: yol kesmeye giden ekip kavşağa gider
    targetFor(v) { return v.ai && v.ai.icpt ? v.ai.icpt.p : null; },
    update(dt) {
      if (G.player.dead) { if (heli) heli.leave = true; }
      intercept(dt); barricade(dt); helicopter(dt);
    },
  };
}
