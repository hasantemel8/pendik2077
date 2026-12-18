// Kırılan siperler: çatışma alanına tahta kasa ve beton bariyer.
//  • Tahta kasa: kurşun kıymık ve talaş saçar, delik bırakır; yarı canında çatlar ve yamulur, bitince tahtalara ayrılıp dağılır.
//  • Beton bariyer: toz ve parça koparır; aşama aşama üstü kopar ve alçalır (çömelen artık tam saklanamaz), sonunda moloz kalır.
// Siper sonsuza kadar güvenli değil: oyuncu da çete de yer değiştirmek zorunda.
import * as THREE from 'three';
import { canvasTex } from './util.js';

const R = Math.random;
const KIND = {
  kasa: { w: 1.25, d: 1.0, h: 1.05, hp: 150 },
  beton: { w: 2.3, d: 0.62, h: 0.95, hp: 360 },
};

export function createCover(G) {
  const scene = G.scene, W = G.world, list = [];
  const woodT = canvasTex(256, 256, (g) => {
    for (let i = 0; i < 6; i++) { const y = i * 42.6; g.fillStyle = `hsl(${30 + R() * 6},${38 + R() * 10}%,${36 + R() * 9}%)`; g.fillRect(0, y, 256, 42); g.fillStyle = 'rgba(40,24,12,0.8)'; g.fillRect(0, y + 40, 256, 3);
      for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(60,36,18,${0.15 + R() * 0.2})`; g.beginPath(); const yy = y + 4 + R() * 34; g.moveTo(0, yy); g.bezierCurveTo(80, yy + (R() - 0.5) * 6, 170, yy + (R() - 0.5) * 6, 256, yy); g.stroke(); } }
    g.fillStyle = 'rgba(30,20,10,0.9)'; for (const x of [10, 246]) for (let y = 12; y < 256; y += 42.6) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }   // çiviler
  });
  const concT = canvasTex(256, 256, (g) => {
    g.fillStyle = '#9c9a94'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 120 + R() * 60; g.fillStyle = `rgba(${v},${v - 2},${v - 6},0.35)`; g.fillRect(R() * 256, R() * 256, 2, 2); }
    g.fillStyle = 'rgba(70,68,64,0.25)'; for (let i = 0; i < 40; i++) g.fillRect(R() * 256, R() * 256, 1 + R() * 3, 1 + R() * 3);
    g.fillStyle = '#c8302a'; g.fillRect(0, 26, 256, 14); g.fillStyle = '#eeeeea'; for (let x = 0; x < 256; x += 64) g.fillRect(x, 26, 32, 14);   // kırmızı-beyaz şerit
  });
  const woodM = new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.85 }), woodDark = new THREE.MeshStandardMaterial({ map: woodT, color: 0x7a6a58, roughness: 0.9 });
  const concM = new THREE.MeshStandardMaterial({ map: concT, roughness: 0.92 }), rebarM = new THREE.MeshStandardMaterial({ color: 0x4a3a30, roughness: 0.7, metalness: 0.4 });
  const holeM = new THREE.MeshBasicMaterial({ color: 0x140c06, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const holeG = new THREE.CircleGeometry(0.022, 7);
  const debris = [];   // { m, v, w, t, floor }

  // jersey bariyer kesiti (alt geniş, üst dar)
  const jersey = (w, d, h) => { const s = new THREE.Shape(), hd = d / 2; s.moveTo(-hd, 0); s.lineTo(hd, 0); s.lineTo(hd, 0.08); s.lineTo(hd * 0.55, 0.33); s.lineTo(hd * 0.3, h); s.lineTo(-hd * 0.3, h); s.lineTo(-hd * 0.55, 0.33); s.lineTo(-hd, 0.08); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g; };

  function spawn(x, z, kind = 'kasa', rot = false) {
    const K = KIND[kind]; let w = K.w, d = K.d; if (rot) [w, d] = [d, w];
    const grp = new THREE.Group(); grp.position.set(x, 0, z); if (rot) grp.rotation.y = Math.PI / 2;
    let body;
    if (kind === 'kasa') {
      body = new THREE.Mesh(new THREE.BoxGeometry(K.w, K.h, K.d), woodM); body.position.y = K.h / 2;
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, K.h + 0.01, 0.08), woodDark); p.position.set(sx * (K.w / 2 - 0.035), K.h / 2, sz * (K.d / 2 - 0.035)); grp.add(p); }
    } else { body = new THREE.Mesh(jersey(K.w, K.d, K.h), concM); }
    body.castShadow = body.receiveShadow = true; grp.add(body); scene.add(grp);
    W.addBox(x - w / 2, x + w / 2, z - d / 2, z + d / 2, K.h, 0, 'cover');
    const box = W.colliders[W.colliders.length - 1];
    const o = { kind, grp, body, box, hp: K.hp, max: K.hp, stage: 0, pos: new THREE.Vector3(x, 0, z), w, d, h: K.h, dead: false, holes: 0 };
    box.cover = o; list.push(o); return o;
  }
  function chunk(o, mat, size, at, dir, sp = 3) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat); m.position.copy(at); m.rotation.set(R() * 3, R() * 3, R() * 3); m.castShadow = true; scene.add(m);
    debris.push({ m, v: new THREE.Vector3(dir.x * sp * (0.4 + R()) + (R() - 0.5) * 2, 1.5 + R() * 2.5, dir.z * sp * (0.4 + R()) + (R() - 0.5) * 2), w: new THREE.Vector3(R() * 10, R() * 10, R() * 10), t: 0, floor: size[1] / 2, life: 40 + R() * 20 });
    if (debris.length > 140) { const x = debris.shift(); scene.remove(x.m); x.m.geometry.dispose(); }
  }
  function setStage(o, st, dir) {
    if (st <= o.stage) return; o.stage = st; const b = o.box, top = o.pos.clone().setY(o.h);
    if (o.kind === 'kasa') {
      if (st === 1) { o.body.material = woodDark; o.grp.rotation.z = (R() - 0.5) * 0.08; o.grp.rotation.x = (R() - 0.5) * 0.06; for (let i = 0; i < 3; i++) chunk(o, woodM, [0.5 + R() * 0.4, 0.03, 0.12], top.clone().add(new THREE.Vector3((R() - 0.5) * 0.8, -0.1, (R() - 0.5) * 0.5)), dir, 1.5); }
      if (st === 2) {   // dağılır: tahtalar ve dikmeler etrafa
        o.dead = true; scene.remove(o.grp); b.broken = true;
        for (let i = 0; i < 10; i++) chunk(o, R() < 0.7 ? woodM : woodDark, [0.6 + R() * 0.6, 0.03, 0.13], o.pos.clone().add(new THREE.Vector3((R() - 0.5) * o.w, 0.2 + R() * 0.8, (R() - 0.5) * o.d)), dir, 2.5);
        for (let i = 0; i < 40; i++) G.fx.emitN({ x: o.pos.x + (R() - 0.5), y: 0.3 + R() * 0.7, z: o.pos.z + (R() - 0.5), vx: dir.x * 2 + (R() - 0.5) * 3, vy: R() * 3, vz: dir.z * 2 + (R() - 0.5) * 3, max: 1.2, size: 0.04 + R() * 0.05, r: 0.45, g: 0.32, b: 0.18, grav: 6 });
        G.audio.woodBreak ? G.audio.woodBreak(o.pos) : G.audio.splat && G.audio.splat(o.pos);
      }
    } else {
      // beton: üstten kopar ve alçalır; sonunda moloz
      const H = st === 1 ? 0.78 : st === 2 ? 0.58 : 0.28;
      o.body.scale.y = H / o.h; if (H < 0.4) b.broken = true; else b.y1 = H;
      for (let i = 0; i < (st === 3 ? 12 : 5); i++) chunk(o, concM, [0.12 + R() * 0.2, 0.08 + R() * 0.12, 0.1 + R() * 0.15], top.clone().add(new THREE.Vector3((R() - 0.5) * 1.6, -0.1, (R() - 0.5) * 0.4)), dir, 1.2);
      for (let i = 0; i < 30; i++) G.fx.emitN({ x: o.pos.x + (R() - 0.5) * 1.8, y: H + R() * 0.2, z: o.pos.z + (R() - 0.5) * 0.5, vx: (R() - 0.5) * 1.5, vy: 0.4 + R() * 1.2, vz: (R() - 0.5) * 1.5, max: 2.4, size: 0.18 + R() * 0.22, r: 0.62, g: 0.6, b: 0.56, grav: -0.2 });
      if (st >= 2) { for (let i = 0; i < 3; i++) { const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3 + R() * 0.2, 5), rebarM); rb.position.set((R() - 0.5) * 1.6, H + 0.1, 0); rb.rotation.z = (R() - 0.5) * 0.7; o.grp.add(rb); } }   // filiz demirleri görünür
      if (st === 3) o.dead = true;
      G.audio.pop && G.audio.pop(o.pos);
    }
  }

  return {
    list, spawn,
    // kurşun siperi vurdu: dönen true → kurşun durdu
    hit(box, pt, dir, dmg = 20) {
      const o = box && box.cover; if (!o || o.dead) return false;
      o.hp -= dmg;
      const n = new THREE.Vector3(-dir.x, 0, -dir.z).normalize();
      if (o.kind === 'kasa') {
        for (let i = 0; i < 9; i++) G.fx.emitN({ x: pt.x, y: pt.y, z: pt.z, vx: n.x * (1 + R() * 3) + (R() - 0.5) * 1.5, vy: R() * 2.2, vz: n.z * (1 + R() * 3) + (R() - 0.5) * 1.5, max: 0.9, size: 0.02 + R() * 0.035, r: 0.62, g: 0.45, b: 0.26, grav: 9 });
        if (R() < 0.35) chunk(o, woodM, [0.12 + R() * 0.15, 0.012, 0.025], pt.clone().addScaledVector(n, 0.05), n, 1.2);   // kıymık
      } else {
        for (let i = 0; i < 6; i++) G.fx.emitN({ x: pt.x, y: pt.y, z: pt.z, vx: n.x * (0.6 + R() * 1.6) + (R() - 0.5), vy: R() * 1.2, vz: n.z * (0.6 + R() * 1.6) + (R() - 0.5), max: 1.4, size: 0.09 + R() * 0.12, r: 0.6, g: 0.58, b: 0.54, grav: 0.4 });
        if (R() < 0.4) chunk(o, concM, [0.04 + R() * 0.05, 0.03 + R() * 0.04, 0.04], pt.clone().addScaledVector(n, 0.04), n, 1.4);
      }
      G.audio.bulletHit && G.audio.bulletHit(pt, o.kind === 'beton' && R() < 0.5);   // betondan sekme vızıltısı daha sık
      // delik izi (yüzeye yapışık)
      if (o.holes < 26 && o.stage < (o.kind === 'kasa' ? 2 : 3)) { o.holes++; const h = new THREE.Mesh(holeG, holeM); h.position.copy(pt).addScaledVector(n, 0.006); h.lookAt(pt.clone().add(n)); h.scale.setScalar(o.kind === 'kasa' ? 1 : 1.6); scene.add(h); o.grp.attach(h); }
      const f = o.hp / o.max;
      if (o.kind === 'kasa') setStage(o, f <= 0 ? 2 : f < 0.5 ? 1 : 0, dir);
      else setStage(o, f <= 0 ? 3 : f < 0.3 ? 2 : f < 0.65 ? 1 : 0, dir);
      return true;
    },
    // çatışma alanına siper diz: merkez ile oyuncu arası ve çevresi
    scatter(center, from, n = 5) {
      const out = [], ax = from.x - center.x, az = from.z - center.z, al = Math.hypot(ax, az) || 1;
      for (let i = 0, tries = 0; i < n && tries < n * 8; tries++) {
        const a = Math.atan2(ax, az) + (R() - 0.5) * 2.6, r = 3 + R() * Math.min(9, al * 0.7);
        const x = center.x + Math.sin(a) * r, z = center.z + Math.cos(a) * r, kind = R() < 0.55 ? 'kasa' : 'beton', K = KIND[kind];
        const q = new THREE.Vector3(x, 0, z); if (W.collideCircle(q.clone(), Math.max(K.w, K.d) * 0.75, 0)) continue;
        if (out.some((o) => o.pos.distanceTo(q) < 3.2) || list.some((o) => !o.dead && o.pos.distanceTo(q) < 3.2)) continue;
        out.push(spawn(x, z, kind, Math.abs(ax) > Math.abs(az) ? R() < 0.8 : R() < 0.2)); i++;
      }
      return out;
    },
    clear(arr) {
      for (const o of arr || list.slice()) { scene.remove(o.grp); o.box.broken = true; o.dead = true; const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); }
    },
    update(dt) {
      for (let i = debris.length - 1; i >= 0; i--) {
        const c = debris[i]; c.t += dt;
        if (c.t > c.life) { scene.remove(c.m); c.m.geometry.dispose(); debris.splice(i, 1); continue; }
        if (c.rest) continue;
        c.v.y -= 9.8 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt;
        if (c.m.position.y < c.floor) { c.m.position.y = c.floor; if (Math.abs(c.v.y) > 1) { c.v.y *= -0.3; c.v.x *= 0.5; c.v.z *= 0.5; c.w.multiplyScalar(0.5); } else { c.rest = true; c.m.rotation.x = 0; c.m.rotation.z = 0; } }
      }
    },
  };
}
