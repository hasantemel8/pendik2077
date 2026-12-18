// MAHALLE HAFIZASI — şehir yaptıklarını hatırlar.
//  · Vurduğun çetecinin öldüğü kaldırıma ertesi günlerde karanfil ve mum bırakılır; siyahlar giymiş annesi
//    o mahallede dolaşır, oğlunun öldüğü yere gelip başında durur. Yanına yaklaşırsan sana söylenir.
//  · Sokakta kurtardığın birinin babası/yakını sonraki günlerde seni görünce yanına gelir, çay ısmarlar (E).
//  · Duvar yazıları: her gece, o mahallede yaptıklarına göre duvarlara sprey yazılar çıkar:
//      "DOKTOR BİZDENDİR" (kurtardığın hayatlar, koruduğun esnaf) ya da "KATİL DOKTOR" (sivil ölümler, haraç zorbalığı).
//    Fikir değişirse eski yazının üstü çizilir, yenisi altına yazılır.
// Kayıt: localStorage 'pendik2077.mahalle'.
import * as THREE from 'three';

const KEY = 'pendik2077.mahalle';
const V = THREE.Vector3, R = Math.random;
const BLACK = { skin: 0xd2ab8a, shirt: 0x0b0b0d, pants: 0x0b0b0d, shoes: 0x060606, hair: 0x2a2622 };
const MOM_LINES = [
  '"Oğlumu bu kaldırımda vurdular… Daha yirmi beşindeydi."',
  '"Kim yaptıysa Allah\'a havale ettim. Allah görüyor."',
  '"Sen… doktor değil misin? Hastaneye yetişseydi kurtarır mıydın onu?"',
  '"Kötü yola düştü, biliyorum. Ama benim oğlumdu."',
];
const DAD_LINES = [
  '"Doktor! Geçen gün kızımı sen kurtardın, sokağın ortasında. Gel bir çayımı iç, hayır deme."',
  '"Abi sen o doktorsun! Oğlumu sen getirdin geri. Bir çay, bir sigara, ne istersen."',
  '"Hocam, babamı sen kurtarmışsın. Bütün mahalle seni konuşuyor. Çay benden."',
];

function sprayTex(lines, w = 1024, h = 300) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
  const rows = lines.length;
  lines.forEach(([text, col, strike], i) => {
    const y = h * (i + 0.5) / rows, fs = rows > 1 ? (i === 0 ? 74 : 96) : 120;
    g.font = `900 ${fs}px Impact, 'Arial Black', Arial`;
    g.save(); g.translate(w / 2, y); g.rotate((Math.random() - 0.5) * 0.06);
    g.shadowColor = col; g.shadowBlur = 16; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = 'rgba(245,245,240,0.9)'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.shadowBlur = 0; g.fillText(text, 0, 0);
    // akıntılar
    const tw = g.measureText(text).width;
    g.fillStyle = col; for (let k = 0; k < 9; k++) { const x = -tw / 2 + Math.random() * tw, len = 10 + Math.random() * 40; g.fillRect(x, fs * 0.32, 2 + Math.random() * 2, len); g.beginPath(); g.arc(x + 1.5, fs * 0.32 + len, 2.5, 0, 7); g.fill(); }
    // püskürtme zerreleri
    for (let k = 0; k < 220; k++) { g.globalAlpha = Math.random() * 0.5; g.fillRect(-tw / 2 - 20 + Math.random() * (tw + 40), -fs / 2 + Math.random() * fs, 1.5, 1.5); }
    g.globalAlpha = 1;
    if (strike) { g.strokeStyle = strike; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(-tw / 2 - 10, 6); g.lineTo(tw / 2 + 10, -8); g.stroke(); g.beginPath(); g.moveTo(-tw / 2, -10); g.lineTo(tw / 2 + 4, 12); g.stroke(); }
    g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function createMahalle(G, scene) {
  const W = G.world, root = new THREE.Group(); root.name = 'mahalle'; scene.add(root);
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
  st.kills = st.kills || []; st.civ = st.civ || []; st.saves = st.saves || []; st.walls = st.walls || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const dayN = () => Math.floor(((G.clock || 0) + 23 * 60) / 1440);
  const P = () => G.player;
  const zone = (x, z) => { try { return W.zoneName(x, z) || '?'; } catch (e) { return '?'; } };
  const toast = (a, b, k = '') => G.hud && G.hud.toast && G.hud.toast(a, b, k);
  const items = () => (G.surprises && G.surprises.items) || null;
  const busy = () => G.inHospital || G.modal || P().dead || (G.missions && G.missions.active) || P().vehicle || P().craft;

  // ---------------- kayıt: öldürmeler ve kurtarmalar ----------------
  const prevKill = G.onKill;
  G.onKill = (p, blast, byPlayer) => {
    if (prevKill) prevKill(p, blast, byPlayer);
    if (!byPlayer || G.inHospital || p.patient || p.yanke) return;
    const e = { x: Math.round(p.pos.x * 10) / 10, z: Math.round(p.pos.z * 10) / 10, zone: zone(p.pos.x, p.pos.z), day: dayN() };
    if (p.gang && !p.crew) { st.kills.push(e); if (st.kills.length > 40) st.kills.shift(); }
    else if (!p.cop && !p.crew) { st.civ.push(e); if (st.civ.length > 40) st.civ.shift(); }
    save();
  };
  let lastSaved = G.stats.saved;
  function pollSaves() {
    if (G.stats.saved > lastSaved) {
      if (!G.inHospital) { const p = P().pos; st.saves.push({ x: Math.round(p.x), z: Math.round(p.z), zone: zone(p.x, p.z), day: dayN(), thanked: false }); if (st.saves.length > 40) st.saves.shift(); save(); }
      lastSaved = G.stats.saved;
    }
  }

  // ---------------- anma: karanfil + mum ----------------
  const vaseGeo = new THREE.CylinderGeometry(0.06, 0.045, 0.2, 10), vaseMat = new THREE.MeshStandardMaterial({ color: 0x8a9aa8, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.6 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2f6a2a }), flowerMat = new THREE.MeshStandardMaterial({ color: 0xc0101e, roughness: 0.8 });
  const candleMat = new THREE.MeshStandardMaterial({ color: 0xf2ead8 }), flameMat = new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false });
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,90,0.9)'); gr.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const memorials = new Map();   // kill → group
  function memorial(k) {
    const g = new THREE.Group(); g.position.set(k.x, 0, k.z);
    const vase = new THREE.Mesh(vaseGeo, vaseMat); vase.position.y = 0.1; g.add(vase);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * 6.28, sx = Math.sin(a) * 0.03, sz = Math.cos(a) * 0.03;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 4), stemMat); stem.position.set(sx, 0.36, sz); stem.rotation.set(sz * 4, 0, -sx * 4); g.add(stem);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 7, 5), flowerMat); fl.position.set(sx * 2.2, 0.55, sz * 2.2); g.add(fl);
    }
    for (const [dx, dz] of [[0.22, 0.05], [-0.18, 0.12], [0.05, -0.2]]) {
      const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8), candleMat); cd.position.set(dx, 0.05, dz); g.add(cd);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), flameMat); fl.scale.y = 1.8; fl.position.set(dx, 0.125, dz); g.add(fl); fl.userData.flame = true;
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.55); sp.position.y = 0.15; g.add(sp); g.userData.glow = sp;
    // fotoğraf çerçevesi (siyah kurdeleli)
    const ph = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.02), new THREE.MeshStandardMaterial({ color: 0x1a1410 })); ph.position.set(-0.05, 0.12, -0.12); ph.rotation.x = -0.3; g.add(ph);
    root.add(g); return g;
  }
  function syncMemorials() {
    const d = dayN(), want = new Set(st.kills.filter((k) => d - k.day >= 1 && d - k.day <= 3));
    for (const [k, g] of memorials) if (!want.has(k)) { root.remove(g); memorials.delete(k); }
    for (const k of want) if (!memorials.has(k)) memorials.set(k, memorial(k));
  }

  // ---------------- yas tutan anne ----------------
  let mom = null, momCd = 20;
  function momTick(dt) {
    if (mom) {
      const p = mom.p; mom.t += dt;
      if (!G.peds.includes(p) || p.dead) { mom = null; return; }
      const d = p.pos.distanceTo(P().pos);
      if (!mom.said && d < 4 && mom.st !== 'go') { mom.said = true; G.street && G.street.bark && G.street.bark(p, MOM_LINES[(R() * MOM_LINES.length) | 0]); toast('MAHALLE', `${mom.k.zone}: Siyahlar giymiş bir kadın, oğlunun vurulduğu yerde duruyor.`, ''); }
      if (mom.t > 150 || d > 160) { G.removePed(p); mom = null; }
      return;
    }
    if ((momCd -= dt) > 0 || busy()) return;
    momCd = 25;
    const d0 = dayN(), pp = P().pos;
    const k = st.kills.filter((k) => d0 - k.day >= 1 && d0 - k.day <= 3 && Math.hypot(k.x - pp.x, k.z - pp.z) < 120).sort(() => R() - 0.5)[0];
    if (!k || R() > 0.5) return;
    // ölüm yerini doğrudan gören, 15–35 m uzaktaki bir kaldırım noktasından gelir (bina içinden yürümesin)
    const kp = new V(k.x, 1.2, k.z), cands = ((G.surprises && G.surprises.cands) || []).filter((c) => { const d = Math.hypot(c.x - k.x, c.z - k.z); return d > 15 && d < 35 && Math.hypot(c.x - pp.x, c.z - pp.z) > 16; });
    const from = cands.sort(() => R() - 0.5).find((c) => !G.lineOfSight || G.lineOfSight(new V(c.x, 1.2, c.z), kp));
    if (!from) return;
    const sx = from.x, sz = from.z;
    const p = G.spawnPed(sx, sz, { colors: BLACK, kind: 'ped_f' }); if (!p) return;
    p.reviveable = false; p.block = null; p.mourner = true;
    const spot = new V(k.x + 0.7, 0, k.z + 0.4);
    mom = { p, k, t: 0, said: false, st: 'go' };
    p.ctrl = () => {
      const dx = spot.x - p.pos.x, dz = spot.z - p.pos.z, d = Math.hypot(dx, dz);
      if (mom && mom.st === 'go') {
        if (d > 0.5) {
          // takıldıysa (direk, çöp kutusu) birkaç saniye sonra az ileri al
          mom.prog = mom.prog || { d, t: 0 }; mom.prog.t += G.dt || 0.016;
          if (mom.prog.t > 5) { if (mom.prog.d - d < 1 && p.pos.distanceTo(P().pos) > 12) p.pos.set(p.pos.x + dx / d * 2, 0, p.pos.z + dz / d * 2); mom.prog = { d, t: 0 }; }
          p.yaw = Math.atan2(dx, dz); return { sp: 0.95, anim: 'Walk' };
        }
        mom.st = 'stand';
      }
      // başında durur; oyuncu yaklaşınca ona döner
      mom.cry = (mom.cry || 2) - (G.dt || 0.016); if (mom.cry <= 0) { mom.cry = 9 + Math.random() * 8; G.audio.sample && G.audio.sample('cry_f', p.pos, 0.45, 1, 25); }
      const px = P().pos.x - p.pos.x, pz = P().pos.z - p.pos.z;
      p.yaw = Math.hypot(px, pz) < 6 ? Math.atan2(px, pz) : Math.atan2(k.x - p.pos.x, k.z - p.pos.z);
      return { sp: 0, anim: 'Idle' };
    };
  }

  // ---------------- kurtardığının yakını: çay ----------------
  let dad = null, dadCd = 30;
  const dadPrompt = { pos: new V(1e6, 0, 1e6), r: 2.4, obj: new THREE.Object3D(), vis: true, prompt: () => (dad && dad.st === 'wait' && !P().vehicle ? '<b>E</b> Çayını kabul et' : null), act: () => dadAccept() };
  { const it = items(); if (it) it.push(dadPrompt); }
  function dadAccept() {
    if (!dad || dad.st !== 'wait') return;
    dad.st = 'leave'; dad.s.thanked = true; save();
    P().hp = Math.min(100, P().hp + 15); G.repAdd && G.repAdd('street', 1); G.repAdd && G.repAdd('hosp', 1);
    G.street && G.street.bark && G.street.bark(dad.p, '"Afiyet olsun doktor. Bu mahallede kapın hep açık. Allah elinden tutsun."');
    toast('ÇAY', 'Köşedeki ocaktan ince belli bardakta çay geldi. Adam elini sıktı, gözleri doldu. +15 can', 'good');
    G.audio.pickup && G.audio.pickup();
  }
  function dadTick(dt) {
    if (dad) {
      const p = dad.p; dad.t += dt;
      if (!G.peds.includes(p) || p.dead) { dad = null; dadPrompt.pos.set(1e6, 0, 1e6); return; }
      dadPrompt.pos.copy(p.pos);
      if (dad.st === 'wait' && !dad.said && p.pos.distanceTo(P().pos) < 3.2) { dad.said = true; G.street && G.street.bark && G.street.bark(p, DAD_LINES[(R() * DAD_LINES.length) | 0]); }
      if ((dad.st === 'wait' && dad.t > 45) || P().vehicle) dad.st = 'leave';
      if (dad.st === 'leave' && (p.pos.distanceTo(P().pos) > 35 || dad.t > 90)) { G.removePed(p); dad = null; dadPrompt.pos.set(1e6, 0, 1e6); }
      return;
    }
    if ((dadCd -= dt) > 0 || busy()) return;
    dadCd = 40;
    const d0 = dayN(), pp = P().pos;
    const s = st.saves.find((s) => !s.thanked && d0 > s.day && Math.hypot(s.x - pp.x, s.z - pp.z) < 220);
    if (!s || R() > 0.45) return;
    const a = R() * 6.28, p = G.spawnPed(pp.x + Math.sin(a) * 18, pp.z + Math.cos(a) * 18, { kind: 'ped_m', colors: { skin: 0xc8a080, shirt: [0x5a4a3a, 0x3a4a5a, 0x6a6a6a][(R() * 3) | 0], pants: 0x2a2a30, shoes: 0x1a1a1a, hair: 0x7a7a7a } });
    if (!p) return;
    p.reviveable = false; p.block = null; p.thankful = true;
    dad = { p, s, t: 0, st: 'wait', said: false };
    p.ctrl = () => {
      const dx = P().pos.x - p.pos.x, dz = P().pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (dad && dad.st === 'leave') { p.yaw = Math.atan2(-dx, -dz); return { sp: 1.3, anim: 'Walk' }; }
      p.yaw = Math.atan2(dx, dz); if (d > 1.8) return { sp: d > 6 ? 2.6 : 1.3, anim: d > 6 ? 'Run' : 'Walk' };
      return { sp: 0, anim: 'Idle' };
    };
    toast('MAHALLE', 'Biri el sallayarak sana doğru geliyor: "Doktor! Doktor bey!"', 'good');
  }

  // ---------------- duvar yazıları ----------------
  const walls = [];
  {
    const cands = (G.surprises && G.surprises.cands) || [];
    let seed = 5521; const SR = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const order = cands.map((c) => [c, SR()]).sort((a, b) => a[1] - b[1]).map((a) => a[0]);
    const o = new V(), d = new V();
    for (const c of order) {
      if (walls.length >= 34) break;
      if (Math.abs(c.nx) < 0.97 && Math.abs(c.nz) < 0.97) continue;
      if (walls.some((w) => Math.hypot(w.x - c.x, w.z - c.z) < 45)) continue;
      o.set(c.x, 1.9, c.z); d.set(-c.nx, 0, -c.nz);
      const t = W.raycast(o, d, 9), b = W.rayBox && W.rayBox();
      if (!b || t >= 9 || t < 1.2 || (b.tag !== 'bld' && b.tag !== 'wall') || b.y1 < 3 || b.y0 > 0.2) continue;
      // düz ve dolu duvar: yazının iki ucundan ve alt/üst kenarından atılan ışınlar da aynı yüze çarpmalı (vitrin/kapı boşluğu olmasın)
      let flat = true;
      for (const [s, y] of [[-3.1, 2.2], [3.1, 2.2], [0, 1.3], [0, 3.1], [-3.1, 1.3], [3.1, 3.1], [-1.5, 2.2], [1.5, 2.2]]) {
        o.set(c.x + c.nz * s, y, c.z - c.nx * s);
        const t2 = W.raycast(o, d, 9); if (Math.abs(t2 - t) > 0.08) { flat = false; break; }
      }
      if (!flat) continue;
      if ((W.shops || []).some((s) => c.x > s.x0 - 3 && c.x < s.x1 + 3 && c.z > s.z0 - 3 && c.z < s.z1 + 4)) continue;
      const x = c.x - c.nx * (t - 0.04), z = c.z - c.nz * (t - 0.04);
      // duvar yüzü 3.6 m genişliğinde boş mu (köşeden taşmasın)
      const ax = Math.abs(c.nx) > 0.5 ? 0 : 1, az = 1 - ax;
      const lo = ax ? b.x0 : b.z0, hi = ax ? b.x1 : b.z1, along = ax ? x : z;
      if (along - lo < 3.3 || hi - along < 3.3) continue;
      walls.push({ id: Math.round(x) + '_' + Math.round(z), x, z, nx: c.nx, nz: c.nz, zone: zone(x, z), mesh: null, text: null });
    }
  }
  const GOOD = 'DOKTOR BİZDENDİR', BAD = 'KATİL DOKTOR';
  function score(zn) {
    const d0 = dayN(), past = (e) => e.day < d0;
    const z = (arr) => arr.filter((e) => past(e) && e.zone === zn).length, all = (arr) => arr.filter(past).length;
    const hr = (G.esnaf && G.esnaf.state && G.esnaf.state.harac) || {}, kor = Object.values(hr).filter((v) => v === 'korundu').length, zor = Object.values(hr).filter((v) => v === 'zorba').length;
    const zg = z(st.saves) * 1.5, zb = z(st.civ) * 2.5 + z(st.kills) * 0.25;
    const gg = all(st.saves) + kor * 1.5 + ((G.esnaf && G.esnaf.health) || 0) / 25, gb = all(st.civ) * 2 + zor * 2;
    return (zg - zb) + (gg - gb) * 0.2;
  }
  let lastDay = -1, firstShown = !!st.wallsSeen;
  function paintWalls() {
    let shownAny = null;
    walls.forEach((w, i) => {
      const s = score(w.zone), thr = 2 + (i % 3);   // her duvar aynı eşikte değil: yazılar yavaş yavaş yayılır
      const want = s >= thr ? GOOD : s <= -thr ? BAD : null;
      const prev = st.walls[w.id] || null;
      if (want === w.text && w.mesh) return;
      if (w.mesh) { root.remove(w.mesh); w.mesh.material.map.dispose(); w.mesh.material.dispose(); w.mesh = null; }
      w.text = want;
      if (!want && !prev) return;
      let lines;
      if (want && prev && prev !== want) lines = [[prev, prev === BAD ? '#c81e1e' : '#1e7ac8', '#151515'], [want, want === BAD ? '#e01515' : '#14a83c']];
      else if (want) lines = [[want, want === BAD ? '#e01515' : '#14a83c']];
      else lines = [[prev, prev === BAD ? '#c81e1e' : '#1e7ac8', '#151515']];   // fikir dağıldı: eski yazının üstü çizildi
      const mat = new THREE.MeshStandardMaterial({ map: sprayTex(lines), transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, lines.length > 1 ? 2.4 : 1.8), mat);
      m.position.set(w.x, lines.length > 1 ? 2.3 : 2.2, w.z); m.rotation.y = Math.atan2(w.nx, w.nz); root.add(m); w.mesh = m;
      if (want) { st.walls[w.id] = want; shownAny = shownAny || want; }
    });
    save();
    if (shownAny && !firstShown) { firstShown = true; st.wallsSeen = true; save(); toast('DUVAR YAZILARI', `Gece mahallede duvarlara yazılar çıkmış: "${shownAny}". Mahalle seni konuşuyor.`, shownAny === GOOD ? 'good' : 'bad'); }
  }


  let flick = 0;
  return {
    state: st, walls, get mom() { return mom; }, get dad() { return dad; },
    _repaint: () => { lastDay = -1; },
    update(dt) {
      pollSaves();
      const d = dayN();
      if (d !== lastDay) { lastDay = d; syncMemorials(); paintWalls(); }
      // mum titremesi (yakındakiler)
      flick += dt;
      for (const g of memorials.values()) { if (g.position.distanceTo(G.camera.position) > 60) continue; const s = 0.5 + Math.sin(flick * 13 + g.position.x) * 0.05 + R() * 0.04; g.userData.glow.scale.setScalar(s); }
      momTick(dt); dadTick(dt);
    },
  };
}
