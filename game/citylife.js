// Sokak hayatı: çay bahçesinde oturup çay içen, tavla oynayan amcalar; simit arabasının başındaki simitçi;
// kaldırımda sohbet eden ikililer. Statik figürler (iskeletli model) yalnızca oyuncu yakındayken görünür ve güncellenir.
import * as THREE from 'three';
import { humanModel } from './assets.js';
import { seatHuman } from './interior.js';
import { seatedArms } from './hospitallife.js';

const V = THREE.Vector3;
export function createCityLife(G) {
  const T = G.tr, scene = G.scene, W = G.world; if (!T || !T.life) return null;
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const SKIN = [0xf1c7a5, 0xe0ac86, 0xc58c62, 0xd9a47c, 0xeac09b];
  const old = () => ({ skin: pick(SKIN), shirt: pick([0x6b5a48, 0x4a4f5a, 0x5c3b2e, 0x3d4a3a, 0x7a6a58]), pants: pick([0x2f2f33, 0x3a3328, 0x45403a]), shoes: 0x2a1f18, hair: pick([0xd8d8d8, 0xbdbdbd, 0x9a9a9a]) });
  const civ = () => ({ skin: pick(SKIN), shirt: pick([0x1d4f8a, 0xb83a2e, 0x2e2e33, 0xe9e4d8, 0x5a7a3a, 0x8a5a2a, 0x6a2a5a]), pants: pick([0x1f2a3a, 0x2a2a2a, 0x3a4a5a, 0x5a4a3a]), shoes: pick([0x111111, 0xeeeeee, 0x5a3a20]), hair: pick([0x1a1a1a, 0x2b1a10, 0x3b2314, 0x5a3a1a]) });
  const g = new THREE.Group(); g.name = 'citylife'; scene.add(g);
  const groups = [];   // { c: merkez, hs: [...], props: [...] }
  const statics = [], nhs = [];
  const add = (kind, col, x, z, ry) => { const h = humanModel(kind, col); h.root.position.set(x, 0, z); h.root.rotation.y = ry; g.add(h.root); return h; };
  const reg = (h, grp, r = 0.35) => { grp.hs.push(h); statics.push({ p: h.root.position, r }); const nh = { h, hp: 40, down: false, fall: 0, fd: 1, city: true }; nhs.push(nh); };

  // tavla tahtası
  const tavlaTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d');
    x.fillStyle = '#6b3d1f'; x.fillRect(0, 0, 256, 192); x.fillStyle = '#e8d6b0'; x.fillRect(10, 10, 112, 172); x.fillRect(134, 10, 112, 172);
    for (let h = 0; h < 2; h++) for (let k = 0; k < 12; k++) { const bx = (k < 6 ? 10 : 134) + (k % 6) * 18.6; x.fillStyle = k % 2 ? '#8a1c1c' : '#1d1d1d'; x.beginPath(); if (!h) { x.moveTo(bx, 10); x.lineTo(bx + 18.6, 10); x.lineTo(bx + 9.3, 85); } else { x.moveTo(bx, 182); x.lineTo(bx + 18.6, 182); x.lineTo(bx + 9.3, 107); } x.fill(); }
    for (let k = 0; k < 15; k++) { x.fillStyle = k % 2 ? '#f5f0e0' : '#2a2018'; x.beginPath(); x.arc(20 + (k % 5) * 18.6 + (k > 9 ? 124 : 0), k % 2 ? 22 : 170, 8, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const tavlaMat = new THREE.MeshStandardMaterial({ map: tavlaTex, roughness: 0.55 }), tavlaGeo = new THREE.BoxGeometry(0.5, 0.03, 0.38);
  const teaMat = new THREE.MeshStandardMaterial({ color: 0xb8461a, roughness: 0.15, transparent: true, opacity: 0.88 }), teaGeo = new THREE.CylinderGeometry(0.024, 0.018, 0.07, 10);

  /* çay bahçeleri: her sette 1–2 masada oturanlar; birinde tavla */
  for (const s of T.life.sets) {
    const grp = { c: new V(s.x, 0, s.z), hs: [], props: [] }; groups.push(grp);
    const tabs = T.life.tables.filter((t) => Math.hypot(t.x - s.x, t.z - s.z) < 2.2).slice(0, 2);
    tabs.forEach((t, ti) => {
      const tavla = ti === 0 && Math.random() < 0.7, n = tavla ? 2 : 1 + (Math.random() < 0.5 ? 1 : 0);
      const base = Math.random() * 6.28;
      for (let k = 0; k < n; k++) {
        const a = base + k * Math.PI, sx = t.x + Math.cos(a) * 0.58, sz = t.z + Math.sin(a) * 0.58, ry = Math.atan2(t.x - sx, t.z - sz);
        const h = add(Math.random() < 0.8 ? 'ped' : 'ped_f', tavla || Math.random() < 0.6 ? old() : civ(), sx, sz, ry);
        seatHuman(h, sx, 0.42, sz, ry); h.root.updateMatrixWorld(true);
        const props = { table: new V(t.x + Math.cos(a) * 0.2, 0.64, t.z + Math.sin(a) * 0.2) };
        seatedArms(h, 'table', g, props); reg(h, grp);
        const glass = new THREE.Mesh(teaGeo, teaMat); glass.position.set(t.x + Math.cos(a) * 0.26 + Math.sin(a) * 0.12, 0.675, t.z + Math.sin(a) * 0.26 - Math.cos(a) * 0.12); g.add(glass); grp.props.push(glass);
      }
      if (tavla) { const b = new THREE.Mesh(tavlaGeo, tavlaMat); b.position.set(t.x, 0.645, t.z); b.rotation.y = base; b.receiveShadow = true; g.add(b); grp.props.push(b); grp.tavla = b; }
    });
    // çaycı: semaverin başında ayakta
    const h = add('ped', { skin: pick(SKIN), shirt: 0xf2f2f2, pants: 0x1a1a1a, shoes: 0x111111, hair: 0x1a1a1a }, s.x + 2.4, s.z - 0.75, 0);
    h.play('Idle', 0); h.mixer && h.mixer.update(Math.random() * 3); reg(h, grp, 0.3); grp.anim = (grp.anim || []).concat(h);
  }

  /* simitçiler */
  for (const w of T.life.simit) {
    const grp = { c: new V(w.x, 0, w.z), hs: [], props: [] }; groups.push(grp);
    const bx = w.x - Math.sin(w.ry) * 0.95, bz = w.z - Math.cos(w.ry) * 0.95;
    const h = add('ped', { skin: pick(SKIN), shirt: pick([0xf2f2f2, 0xc8b88a, 0x3a5a8a]), pants: 0x2a2a2a, shoes: 0x111111, hair: pick([0x1a1a1a, 0x9a9a9a]) }, bx, bz, w.ry);
    h.play('Idle', 0); h.mixer && h.mixer.update(Math.random() * 3); reg(h, grp, 0.3); grp.anim = [h]; grp.vendor = h; grp.callT = 3 + Math.random() * 8;
  }

  /* kaldırımda sohbet eden ikililer (ayakta, birbirine dönük) */
  const pairs = [];
  for (const e of W.edges) { if (pairs.length >= 14) break; if (Math.random() < 0.7) continue;
    const a = W.nodes[e.a], b = W.nodes[e.b], _ll = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / _ll, dz = (b.z - a.z) / _ll, px = -dz, pz = dx, sd = Math.random() < 0.5 ? -1 : 1, s0 = 20 + Math.random() * (e.len - 40);
    if (e.len < 50) continue;
    const off = sd * (e.w / 2 + 3.0), x = a.x + dx * s0 + px * off, z = a.z + dz * s0 + pz * off, pr = new V(x, 0, z);
    if (W.roadDist(x, z) < 2.5 || z > 352 || W.collideCircle(pr.clone(), 1.0, 0, 1.8)) continue;
    pairs.push({ x, z, dx, dz });
  }
  for (const p of pairs) {
    const grp = { c: new V(p.x, 0, p.z), hs: [], props: [], anim: [] }; groups.push(grp);
    for (const sgn of [-1, 1]) {
      const x = p.x + p.dx * 0.45 * sgn, z = p.z + p.dz * 0.45 * sgn, ry = Math.atan2(-p.dx * sgn, -p.dz * sgn);
      const h = add(Math.random() < 0.5 ? 'ped' : 'ped_f', civ(), x, z, ry); h.play('Idle', 0); h.mixer && h.mixer.update(Math.random() * 3);
      reg(h, grp, 0.3); grp.anim.push(h); h._talkPh = Math.random() * 6;
    }
    grp.talk = true;
  }

  G.staticNPCs = (G.staticNPCs || []).concat(statics);
  G.hospNPCs = (G.hospNPCs || []).concat(nhs);
  for (const grp of groups) for (const o of [...grp.hs.map((h) => h.root), ...grp.props]) o.visible = false;

  const CALLS = ['Simiiit! Taze simit!', 'Susamlı çıtır simit, sıcak sıcak!', 'Gel abi gel, simit ayran!'];
  const SAY = ['…sonra adam bana dedi ki…', 'Dolar yine ne olmuş gördün mü?', 'Akşam maç var, gelir misin?', 'Kiralar uçmuş abi.', 'Hastanede sıra bitmiyor…', 'Bizim oğlan üniversiteyi kazandı!'];
  const bubble = document.createElement('div'); bubble.style.cssText = 'position:fixed;z-index:22;pointer-events:none;padding:4px 9px;border-radius:9px;background:rgba(10,14,22,.78);color:#e8f6ff;font:600 13px Rajdhani,Arial;display:none;transform:translate(-50%,-100%);white-space:nowrap';
  document.body.appendChild(bubble);
  let bubbleT = 0, bubbleAt = null, sayT = 6;
  const _p = new V();
  return {
    groups, nhs,
    update(dt) {
      const P = G.player, pp = P.pos, cam = G.camera, t = G.t;
      const R = G.inHospital ? 0 : 55;
      for (const grp of groups) {
        const d = grp.c.distanceTo(pp), vis = d < R;
        if (vis !== grp.vis) { grp.vis = vis; for (const h of grp.hs) h.root.visible = vis && !h._gone; for (const o of grp.props) o.visible = vis; }
        if (!vis) continue;
        if (grp.anim) for (const h of grp.anim) if (!h._down) h.update(dt);
        if (grp.tavla && Math.random() < dt * 0.5) { grp.tavla.rotation.y += (Math.random() - 0.5) * 0.04; if (d < 12 && Math.random() < 0.3) G.audio.click && G.audio.click(); }
        if (grp.vendor && d < 18) { grp.callT -= dt; if (grp.callT <= 0) { grp.callT = 9 + Math.random() * 10; bubbleAt = grp.vendor.root.position; bubble.textContent = pick(CALLS); bubbleT = 2.6; } }
        if (grp.talk && d < 14) { sayT -= dt; if (sayT <= 0 && bubbleT <= 0) { sayT = 5 + Math.random() * 6; bubbleAt = pick(grp.hs).root.position; bubble.textContent = pick(SAY); bubbleT = 2.8; } }
      }
      // vurulanlar devrilir (hastane dışındakiler; içerideki döngü kendi hastanesindekileri yapar)
      for (const nh of nhs) if (nh.down && nh.fall < 1) { nh.fall = Math.min(1, nh.fall + dt * 2.2); const k = nh.fall * nh.fall; nh.h.root.rotation.x = nh.fd * k * Math.PI / 2; nh.h._down = true; }
      // silah sesi: oturanlar/ayaktakiler ilk seferde kalkıp kaçmak yerine eğilir (statik figür)
      if (bubbleT > 0 && bubbleAt) {
        bubbleT -= dt; _p.copy(bubbleAt); _p.y += 2.05; _p.project(cam);
        if (_p.z < 1 && Math.abs(_p.x) < 1 && Math.abs(_p.y) < 1 && !G.modal) { bubble.style.display = 'block'; bubble.style.left = (_p.x * 0.5 + 0.5) * innerWidth + 'px'; bubble.style.top = (-_p.y * 0.5 + 0.5) * innerHeight + 'px'; }
        else bubble.style.display = 'none';
        if (bubbleT <= 0) bubble.style.display = 'none';
      }
    },
  };
}
