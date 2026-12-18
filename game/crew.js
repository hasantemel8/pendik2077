// KİRLİ YOL çetesi: Deniz'in yanında gezen, birlikte çatışmaya giren yakın arkadaşlar.
// Oyuncuyu düzen içinde takip ederler, karşı çeteye ateş eder, vurulunca yere çöküp toparlanırlar.
// Ölüm yalnız hikâye senaryosuyla gelir (kill); biri ölünce diğerleri başına toplanıp yas tutar.
// Bütün karakterler hayal ürünüdür.
import * as THREE from 'three';
import { GunRig } from './weapons.js';

export const CREW = {
  serkan: { name: 'SERKAN ABİ', role: 'iki çocuk babası', c: '#e0b070', colors: { skin: 0xc8946a, shirt: 0x4a3a2a, pants: 0x1f2226, shoes: 0x111111, hair: 0x2a2420 }, gun: 'rifle' },
  mert:   { name: 'DELİ MERT', role: 'gözü kara', c: '#ff6a3a', colors: { skin: 0xd8a882, shirt: 0x8a1a1a, pants: 0x22252c, shoes: 0x0e0e0e, hair: 0x120c08 }, gun: 'shotgun' },
  ozan:   { name: 'ÇAYLAK OZAN', role: '19 yaşında', c: '#9fe8ff', colors: { skin: 0xe0b896, shirt: 0x2f6fa8, pants: 0x3a3f4a, shoes: 0xdddddd, hair: 0x3a2414 }, gun: 'pistol' },
  burak:  { name: 'SESSİZ BURAK', role: 'az konuşur, iyi nişancı', c: '#b0b8c8', colors: { skin: 0xb88a64, shirt: 0x26292e, pants: 0x16181c, shoes: 0x0a0a0a, hair: 0x0a0806 }, gun: 'rifle' },
  tunc:   { name: 'TUNÇ', role: 'karizmatik, hırslı', c: '#d070ff', colors: { skin: 0xd0a07a, shirt: 0xe8e8ea, pants: 0x101014, shoes: 0x2a1a10, hair: 0x18100a }, gun: 'pistol' },
};
const ORDER = ['serkan', 'mert', 'ozan', 'burak', 'tunc'];
// takip düzeni: oyuncunun arkasında yarım halka (sağ/sol, metre)
const SLOTS = [[-1.6, -1.8], [1.6, -1.8], [-2.8, -3.6], [2.8, -3.6], [0, -4.6]];
const R = Math.random;
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const BARK = {
  down: ['Doktor! Vuruldum… kan duruyor mu?!', 'Abi… bacağım… gelemiyorum!', 'Doktor, buraya! Çok kanıyor!'],
  saved: ['Ellerin dert görmesin doktor…', 'Sağ ol abi. Hâlâ sende borcum var.', 'Tamam… tamam, kalkıyorum. Devam!'],
  hurt: ['Ahh! Vuruldum, bir şey yok, devam!', 'Sıyırdı geçti!', 'Kolum! İyiyim, iyiyim!', 'Doktor, sonra dikersin!'],
  fight: ['Sola kaydılar!', 'Kafanı kaldırma!', 'Ateş, ateş!', 'Arabanın arkasında biri var!', 'Şarjör! Kollayın beni!', 'Bitmedi daha, dikkat!'],
  win: ['Temiz. Herkes iyi mi?', 'Bitti galiba…', 'Bir daha bizim mahalleye gelmezler.'],
};

export function createCrew(G) {
  const members = {};     // key → { key, ped, alive, mortal, hold, mourn, slot }
  let barkT = 3, wasFight = false, scanT = 0;
  const P = () => G.player;
  const ppos = () => (P().vehicle ? P().vehicle.pos : P().pos);
  const enemyOk = (e) => e && !e.dead && !e.crew && e.gang && e.mission && G.peds.includes(e);
  const enemyNear = (pos) => G.peds.some((e) => enemyOk(e) && e.pos.distanceTo(pos) < 45);
  const bark = (m, text) => { if (m && m.ped && !m.ped.dead && G.street) G.street.bark(m.ped, text); };
  const pick = (a) => a[(R() * a.length) | 0];

  function fireAt(m, e) {
    const p = m.ped, rig = p.rig; if (!rig) return;
    const kind = rig.kind || 'pistol';
    rig.fire && rig.fire();
    const mz = rig.muzzle ? rig.muzzle(new THREE.Vector3()) : p.pos.clone().setY(1.45);
    const aim = e.pos.clone().setY(1.2 + (R() - 0.5) * 0.4);
    const d = p.pos.distanceTo(e.pos), ch = (kind === 'shotgun' ? (d < 14 ? 0.55 : 0.15) : kind === 'rifle' ? 0.36 : 0.28) * Math.max(0.3, 1.1 - d / 45);
    const hit = R() < ch;
    const dir = aim.clone().sub(mz).normalize();
    let end = aim;
    if (!hit) { const off = new THREE.Vector3((R() - 0.5) * 2.4, (R() - 0.3) * 1.2, (R() - 0.5) * 2.4); const dd = aim.clone().add(off).sub(mz).normalize(), L = d + 12, t = G.world.raycast(mz, dd, L); end = mz.clone().addScaledVector(dd, Math.min(t, L)); if (t < L && G.fx.impact) G.fx.impact(end, dd.clone().negate(), 0.7); }
    else e.hit(kind === 'shotgun' ? 26 + R() * 14 : kind === 'rifle' ? 17 + R() * 8 : 12 + R() * 7, p.pos, false, new THREE.Vector3(dir.x, 0, dir.z), null, kind);
    if (G.fx.tracer && R() < 0.6) G.fx.tracer(mz, end); else G.fx.shot && G.fx.shot(mz, end);
    G.audio.shot && G.audio.shot(p.pos, kind === 'shotgun' ? 1 : 0.8);
    G.gunfireT = G.t;
    m.fireCd = kind === 'shotgun' ? 1.0 + R() * 0.5 : kind === 'rifle' ? (m.burst-- > 0 ? 0.12 : (m.burst = 2 + (R() * 3 | 0), 0.7 + R() * 0.8)) : 0.45 + R() * 0.7;
  }

  // kapının dışındaki duruş noktası: menteşe pivotundan kapı ortası kadar geride, gövdeden 0.6 m dışarıda
  function doorPt(v, k) {
    const sd = k === 'FL' || k === 'RL' ? 1 : -1, d = v.doors && v.doors[k];
    let lz = v.doorLocal(1).z - (k[0] === 'R' ? 0.95 : 0);
    if (d) { const pw = d.getWorldPosition(new THREE.Vector3()); lz = (pw.x - v.pos.x) * Math.sin(v.yaw) + (pw.z - v.pos.z) * Math.cos(v.yaw) - 0.45; }
    return v.toWorld(sd * (v.spec.wid / 2 + 0.6), lz);
  }
  function ctrl(m, dt) {
    const p = m.ped, pl = P();
    if (m.board && (m.board.st === 'go' || m.board.st === 'open')) {   // kapıya yürü, sonra arabaya dön
      const v = m.board.v, t = doorPt(v, m.board.k), dx = t.x - p.pos.x, dz = t.z - p.pos.z, d = Math.hypot(dx, dz);
      p.aimAt = null;
      if (m.board.st === 'open' || d < 0.6) { const w = Math.atan2(v.pos.x - p.pos.x, v.pos.z - p.pos.z); p.yaw += Math.atan2(Math.sin(w - p.yaw), Math.cos(w - p.yaw)) * Math.min(1, dt * 6); return { sp: 0, anim: 'Idle' }; }
      p.steerTo(Math.atan2(dx, dz), dt, 8); return { sp: d > 5 ? 4.2 : Math.max(0.8, Math.min(1.6, d)), anim: d > 5 ? 'Run' : 'Walk' };
    }
    // senaryo: yerinde durma / bir noktaya yürüme / yas tutma
    if (m.wound || m.dying) { p.aimAt = null; return { sp: 0, anim: 'Dead' }; }   // yaralı / ölmek üzere: yerde yatar   // yaralı: yerde yatar, sen gelene kadar
    if (m.down > 0) { m.down -= dt; p.aimAt = null; return { sp: 0, anim: 'Idle' }; }
    if (m.mourn) { const t = m.mourn; const dx = t.x - p.pos.x, dz = t.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > 1.6) { p.steerTo(Math.atan2(dx, dz), dt, 6); return { sp: d > 6 ? 4.2 : 1.4, anim: d > 6 ? 'Run' : 'Walk' }; }
      p.yaw += angDiff(p.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 3); p.aimAt = null; return { sp: 0, anim: 'Idle' }; }
    if (m.hold) { const t = m.hold, dx = t.x - p.pos.x, dz = t.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.6) { p.steerTo(Math.atan2(dx, dz), dt, 6); return { sp: d > 5 ? 4.2 : 1.5, anim: d > 5 ? 'Run' : 'Walk' }; }
      if (m.face) p.yaw += angDiff(p.yaw, Math.atan2(m.face.x - p.pos.x, m.face.z - p.pos.z)) * Math.min(1, dt * 4);
      return { sp: 0, anim: 'Idle' }; }
    // düşman
    m.scan -= dt;
    if (m.scan <= 0) { m.scan = 0.35 + R() * 0.2; let best = null, bd = 40;
      for (const e of G.peds) { if (!enemyOk(e)) continue; const d = e.pos.distanceTo(p.pos); if (d < bd && G.lineOfSight(p.pos, e.pos)) { bd = d; best = e; } }
      m.target = best; }
    const e = enemyOk(m.target) ? m.target : null;
    if (e) {
      const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
      p.yaw += angDiff(p.yaw, want) * Math.min(1, dt * 7);
      p.aimAt = e.pos;
      m.fireCd = (m.fireCd ?? 0.6) - dt;
      if (m.fireCd <= 0) fireAt(m, e);
      // yana kayma (açıkta dikilmesin) ve çok uzaksa yaklaş
      m.strT = (m.strT || 0) - dt; if (m.strT <= 0) { m.strT = 1.2 + R() * 1.6; m.str = R() < 0.5 ? -1 : 1; }
      const sx = Math.cos(want) * m.str, sz = -Math.sin(want) * m.str; p.pos.x += sx * 1.2 * dt; p.pos.z += sz * 1.2 * dt; G.world.collideCircle(p.pos, 0.35, 0);
      return { sp: d > 24 ? 3.0 : 0, anim: 'Aim' };
    }
    p.aimAt = null;
    // takip: oyuncu araçtayken saklanır (arabada sayılır), inince yanında belirir
    const tp = ppos(), yaw = pl.vehicle ? pl.vehicle.yaw : pl.yaw, s = SLOTS[m.slot % SLOTS.length];
    const gx = tp.x + Math.cos(yaw) * s[0] + Math.sin(yaw) * s[1], gz = tp.z - Math.sin(yaw) * s[0] + Math.cos(yaw) * s[1];
    const dx = gx - p.pos.x, dz = gz - p.pos.z, d = Math.hypot(dx, dz);
    if (d > 1.0) { p.steerTo(Math.atan2(dx, dz), dt, 6); return { sp: d > 7 ? 5.2 : d > 3 ? 3.0 : 1.5, anim: d > 3 ? 'Run' : 'Walk' }; }
    p.yaw += angDiff(p.yaw, yaw) * Math.min(1, dt * 2);
    return { sp: 0, anim: 'Idle' };
  }

  function spawnOne(key, at) {
    const D = CREW[key]; if (!D) return null;
    if (members[key] && members[key].ped && !members[key].ped.dead && G.peds.includes(members[key].ped)) return members[key];
    const pp = at || ppos(), slot = ORDER.indexOf(key);
    const a = R() * 6.283, x = pp.x + Math.sin(a) * 3, z = pp.z + Math.cos(a) * 3;
    if (G.peds.length > 64) { const far = G.peds.filter((q) => !q.cop && !q.gang && !q.mission && !q.crew).sort((a2, b2) => b2.pos.distanceTo(pp) - a2.pos.distanceTo(pp)).slice(0, 3); for (const q of far) G.removePed(q); }
    const p = G.spawnPed(x, z, { colors: D.colors }); if (!p) return null;
    p.crew = true; p.mission = true; p.armed = true; p.temper = 'brave'; p.hp = 400; p.block = null; p.reviveable = false; p.gang = false; p.crewName = D.name;
    if (!p.rig) p.rig = new GunRig(G, p.h, ['pistol', 'shotgun', 'rifle']);
    p.rig.set(D.gun);
    const m = { key, ped: p, alive: true, mortal: false, hold: null, mourn: null, slot: slot < 0 ? 0 : slot, scan: 0, fireCd: 1, burst: 0, down: 0 };
    p.ctrl = (dt) => ctrl(m, dt);
    members[key] = m;
    return m;
  }

  /* ---- sinematik tanışma: karakterin yüzünden donmuş kare, sinema bantları, isim + tanım ---- */
  const cs = document.createElement('style');
  cs.textContent = '#crewIntro{position:fixed;inset:0;z-index:70;display:none;background:#000;overflow:hidden}#crewIntro.on{display:block}' +
    '#crewIntro img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(.55) contrast(1.15);transform:scale(1.08);animation:ciZoom 3.2s ease-out forwards}' +
    '@keyframes ciZoom{to{transform:scale(1)}}#crewIntro .bar{position:absolute;left:0;right:0;height:12%;background:#000}#crewIntro .t{top:0}#crewIntro .b{bottom:0}' +
    '#crewIntro .nm{position:absolute;left:7%;bottom:17%;font:900 64px Rajdhani,Arial,sans-serif;letter-spacing:.06em;color:#fff;text-shadow:0 4px 18px #000;animation:ciIn .6s ease-out both}' +
    '#crewIntro .rl{position:absolute;left:7.3%;bottom:13%;font:600 22px Rajdhani,Arial,sans-serif;letter-spacing:.25em;color:#ffd84a;text-shadow:0 2px 8px #000;animation:ciIn .6s .25s ease-out both}' +
    '#crewIntro .q{position:absolute;right:7%;bottom:15%;max-width:42%;text-align:right;font:italic 500 21px/1.4 Georgia,serif;color:#e8e6dc;text-shadow:0 2px 8px #000;animation:ciIn .7s .6s ease-out both}' +
    '@keyframes ciIn{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}';
  document.head.appendChild(cs);
  const ci = document.createElement('div'); ci.id = 'crewIntro'; document.body.appendChild(ci);
  function shotOf(root, hide = []) {
    const R = G.renderer, cam = G.camera.clone(), W0 = R.domElement.width, H0 = R.domElement.height, dpr = R.getPixelRatio();
    // portre: önüne giren oyuncuyu ve diğer adamları o kare için gizle (yüz görünsün)
    const pl = G.player && G.player.root, hid = [pl, ...hide].filter((o) => o && o !== root && o.visible); hid.forEach((o) => (o.visible = false));
    root.updateMatrixWorld(true);
    const head = new THREE.Vector3(); const hb = root.getObjectByName && (root.getObjectByName('mixamorigHead') || root.getObjectByName('Head') || root.getObjectByName('head'));
    if (hb) hb.getWorldPosition(head); else head.copy(root.position).setY(1.62);
    const yaw = root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
    R.setPixelRatio(1); R.setSize(1280, 720, false); cam.aspect = 16 / 9; cam.fov = 30; cam.near = 0.05; cam.updateProjectionMatrix();
    cam.position.set(head.x + fx * 1.5 + fz * 0.4, head.y + 0.05, head.z + fz * 1.5 - fx * 0.4); cam.lookAt(head.x - fz * 0.35, head.y - 0.12, head.z + fx * 0.35); cam.updateMatrixWorld();
    R.render(G.scene, cam); const url = R.domElement.toDataURL('image/jpeg', 0.85);
    hid.forEach((o) => (o.visible = true));
    R.setPixelRatio(dpr); R.setSize(W0 / dpr, H0 / dpr, false); return url;
  }
  // root: model kökü; key: CREW anahtarı; quote: karakterin tek cümlesi. dönen nesnenin .done'ı bitince true olur
  function intro(root, key, quote, dur = 3.4, hide = []) {
    const D = CREW[key] || { name: key, role: '' }, st = { done: false };
    ci.innerHTML = `<img src="${shotOf(root, hide)}"><div class="bar t"></div><div class="bar b"></div><div class="nm" style="color:${D.c || '#fff'}">${D.name}</div><div class="rl">${D.role.toLocaleUpperCase('tr-TR')}</div>${quote ? `<div class="q">“${quote}”</div>` : ''}`;
    ci.classList.add('on'); G.audio.beep && G.audio.beep(140, 0.35, 0.05);
    const end = () => { if (st.done) return; st.done = true; ci.classList.remove('on'); removeEventListener('keydown', sk, true); };
    const sk = (e) => { if (e.code === 'Enter' || e.code === 'Space') { e.stopImmediatePropagation(); e.preventDefault(); end(); } };
    addEventListener('keydown', sk, true); setTimeout(end, dur * 1000);
    return st;
  }

  const api = {
    CREW, members, intro,
    get(key) { const m = members[key]; return m && m.alive && m.ped && !m.ped.dead ? m : null; },
    alive() { return Object.values(members).filter((m) => m.alive && m.ped && !m.ped.dead).map((m) => m.key); },
    join(keys, at) { const out = []; for (const k of keys) { const m = spawnOne(k, at); if (m) out.push(m); } return out; },
    // ekipten ayrıl (ölmeden): yaya havuzundan sil
    leave(key) { const m = members[key]; if (!m) return; if (m.ped && G.peds.includes(m.ped)) G.removePed(m.ped); m.ped = null; delete members[key]; },
    dismiss() { for (const k of Object.keys(members)) api.leave(k); },
    // ekibin hepsi araca bindi mi (kapıdan girip kapattı)
    boarded(v) { return Object.values(members).every((m) => !m.ped || m.ped.dead || m.hold || m.mourn || (m.board && m.board.v === v && m.board.st === 'in')); },
    // sahada tedavi: yaralının yanında E basılı → 3 sn baskı; istem döner
    interact(pos, held) {
      const m = Object.values(members).find((q) => q.wound && q.ped && !q.ped.dead && q.ped.pos.distanceTo(pos) < 1.8);
      if (!m) return null;
      const w = m.wound, nm = CREW[m.key].name;
      if (held) { w.prog += G.dt / 3; P().crouch = true; P().yaw = Math.atan2(m.ped.pos.x - P().pos.x, m.ped.pos.z - P().pos.z); }
      else w.prog = Math.max(0, w.prog - G.dt * 0.5);
      if (w.prog >= 1) {
        m.wound = null; m.ped.hp = 400; m.down = 1.2; P().crouch = false;
        bark(m, pick(BARK.saved)); G.audio.pickup && G.audio.pickup();
        G.hud.toast('KANAMA DURDU', `${nm}'in yarasına bastırıp turnikeyi sıktın. Ayağa kalkıyor.`, 'good');
        if (G.repAdd) G.repAdd('hosp', 1);
        return null;
      }
      const bar = '█'.repeat(Math.round(w.prog * 12)) + '░'.repeat(12 - Math.round(w.prog * 12));
      return held ? `<b>YARAYA BASTIRIYORSUN</b> ${bar}` : `<b>E basılı tut</b> · ${nm}'in yarasına bastır ${bar}`;
    },
    hold(key, pos, face) { const m = members[key]; if (m) { m.hold = pos ? pos.clone() : null; m.face = face ? face.clone() : null; } },
    release() { for (const m of Object.values(members)) { m.hold = null; m.face = null; m.mourn = null; } },
    // senaryolu ölüm: diğerleri başına toplanıp yas tutar
    kill(key, { mourn = true } = {}) {
      const m = members[key]; if (!m || !m.ped || m.ped.dead) return;
      m.alive = false; m.ped.ctrl = null; m.ped.hp = 0; m.ped.kill(false, false, null);
      if (mourn) api.mournAt(m.ped.pos, key);
      G.quietUntil = G.t + 300;   // ölümden sonra 5 dk: düğün konvoyu vb. rastgele sokak olayı çıkmaz
      if (G.surprises && G.surprises.ev && G.surprises.endEvent) G.surprises.endEvent();   // o an süren olay da biter
    },
    mournAt(pos, deadKey) {
      const others = Object.values(members).filter((o) => o.alive && o.ped && !o.ped.dead);
      others.forEach((o, i) => { const a = (i / Math.max(1, others.length)) * Math.PI * 2; o.mourn = new THREE.Vector3(pos.x + Math.sin(a) * 1.5, 0, pos.z + Math.cos(a) * 1.5); });
      G.audio.beep && G.audio.beep(220, 0.6, 0.04);
    },
    endMourn() { for (const m of Object.values(members)) m.mourn = null; },
    bark(key, text) { bark(members[key], text); },
    update(dt) {
      const pl = P(); if (!pl) return;
      let any = false, fighting = false;
      for (const m of Object.values(members)) {
        const p = m.ped; if (!p || p.dead) continue; any = true;
        if (!G.peds.includes(p)) { m.ped = null; continue; }
        // oyuncu araçtayken: ekip de araçta sayılır (görünmez, peşinden gelir)
        // oyuncu araca bindi: ekip boş kapılara yürür, kapıyı açar, biner, kapıyı kapatır
        const v = pl.vehicle;
        if (v && !m.hold && !m.mourn) {
          if (!m.board || m.board.v !== v) {
            const used = Object.values(members).filter((q) => q !== m && q.board && q.board.v === v).map((q) => q.board.k);
            const k = ['FR', 'RL', 'RR'].find((x) => !used.includes(x) && v.doors && v.doors[x]);
            m.board = { v, k, st: !k || p.pos.distanceTo(v.pos) > 25 || p.dead ? 'in' : 'go', t: 0 };
          }
          const b = m.board;
          if (b.st === 'go' && (v.speed > 3 || b.t > 12)) b.st = 'in';   // beklemeden gazladıysan: koşup atladı say
          if (b.st === 'go') { b.t += dt; if (p.pos.distanceTo(doorPt(v, b.k)) < 0.6) { b.st = 'open'; b.t = 0; v.doorT[b.k] = 1; G.audio.doorOpen && G.audio.doorOpen(); } }
          else if (b.st === 'open') { b.t += dt; if (b.t > 0.6) { b.st = 'in'; b.t = 0; } }
          if (b.st === 'in') {
            b.t += dt; if (b.k && v.doorT[b.k] && b.t > 0.3) { v.doorT[b.k] = 0; G.audio.door && G.audio.door(v.pos); }
            p.root.visible = false; p.pos.set(v.pos.x, 0, v.pos.z); m.wasCar = true; continue;
          }
          p.root.visible = true; continue;
        }
        p.root.visible = true;
        // oyuncu indi: bindiği kapıdan iner, kapıyı kapatır
        if (m.board) {
          const b = m.board; m.board = null;
          if (b.st === 'in' && b.k && G.vehicles.includes(b.v)) {
            const q = doorPt(b.v, b.k); p.pos.set(q.x, 0, q.z); p.yaw = b.v.yaw + (b.k === 'FR' || b.k === 'RR' ? -Math.PI / 2 : Math.PI / 2);
            G.world.collideCircle(p.pos, 0.4, 0); m.wasCar = false;
            b.v.doorT[b.k] = 1; G.audio.doorOpen && G.audio.doorOpen();
            const vv = b.v, kk = b.k; G.later && G.later(0.9, () => { vv.doorT[kk] = 0; G.audio.door && G.audio.door(vv.pos); });
          }
        }
        if (m.wasCar) { m.wasCar = false; const tp = pl.pos, a = m.slot * 1.25 + 2; p.pos.set(tp.x + Math.sin(a) * 2.2, 0, tp.z + Math.cos(a) * 2.2); G.world.collideCircle(p.pos, 0.4, 0); }
        // çok geride kaldıysa (koşuyla yetişemez) yanına ışınla
        if (!m.hold && !m.mourn && p.pos.distanceTo(pl.pos) > 70) { const a = R() * 6.28; p.pos.set(pl.pos.x + Math.sin(a) * 6, 0, pl.pos.z + Math.cos(a) * 6); G.world.collideCircle(p.pos, 0.4, 0); }
        // ölümsüz: canı düşünce yere çöker, sonra toparlanır (hikâye öldürmedikçe)
        if (!m.mortal && p.hp < 120 && !m.wound) {
          p.hp = 400;
          // ağır yara: yere yığılır, kanaması sayar; doktor (sen) yarasına bastırmazsa çatışma bitene kadar kalkamaz
          if (!m.woundCd || G.t > m.woundCd) { m.wound = { t: 0, prog: 0, bleedT: 0 }; m.woundCd = G.t + 40; bark(m, pick(BARK.down));
            G.hud.toast(CREW[m.key].name.toUpperCase() + ' VURULDU', 'Yere yığıldı, kanıyor. Yanına koş, <b>E basılı tut</b>: yarasına bastır.', 'bad'); G.audio.hurt && G.audio.hurt(p.pos, 1); }
          else { m.down = 2.5; bark(m, pick(BARK.hurt)); }
        }
        if (m.wound) { const w = m.wound; w.t += dt; w.bleedT -= dt;
          if (w.bleedT <= 0) { w.bleedT = 1.6; G.fx.ooze && G.fx.ooze(p.pos, 0.3); }
          // tedavi edilmeden çatışma biterse 12 sn sonra kendi toparlanır (zayıf)
          if (w.t > 12 && !enemyNear(p.pos)) { m.wound = null; p.hp = 220; bark(m, 'Kendimi sardım… ama sen bir bakarsın sonra.'); } }
        if (enemyOk(m.target)) fighting = true;
      }
      // karşı çete ekibe de ateş eder (yalnız görsel + düşük hasar, ekip ölümsüz)
      if (any) {
        scanT -= dt;
        if (scanT <= 0) { scanT = 0.9 + R() * 0.8;
          const live = Object.values(members).filter((m) => m.ped && !m.ped.dead && m.ped.root.visible);
          for (const e of G.peds) { if (!enemyOk(e) || e.state !== 'fight' || !live.length) continue;
            const m = live[(R() * live.length) | 0], d = e.pos.distanceTo(m.ped.pos);
            if (d > 35 || R() < 0.55 || !G.lineOfSight(e.pos, m.ped.pos)) continue;
            const mz = e.rig && e.rig.muzzle ? e.rig.muzzle(new THREE.Vector3()) : e.pos.clone().setY(1.45);
            const tgt = m.ped.pos.clone().setY(1.2);
            if (R() < 0.3) { m.ped.hp -= 30 + R() * 30; const fd = tgt.clone().sub(e.pos).setY(0).normalize(); m.ped.flinch = { t: 0, dir: fd, k: 0.5 }; m.ped.startFlinch && m.ped.startFlinch(); G.fx.blood && G.fx.blood(m.ped.pos); } else tgt.add(new THREE.Vector3((R() - 0.5) * 2, R() * 0.6, (R() - 0.5) * 2));
            G.fx.tracer ? G.fx.tracer(mz, tgt) : G.fx.shot && G.fx.shot(mz, tgt); G.audio.shot && G.audio.shot(e.pos, 0.6); e.rig && e.rig.fire && e.rig.fire(); }
        }
        barkT -= dt;
        if (fighting && barkT <= 0) { barkT = 5 + R() * 5; const live = Object.values(members).filter((m) => m.ped && !m.ped.dead); if (live.length) bark(pick(live), pick(BARK.fight)); }
        if (wasFight && !fighting) { const live = Object.values(members).filter((m) => m.ped && !m.ped.dead); if (live.length) bark(pick(live), pick(BARK.win)); }
      }
      wasFight = fighting;
    },
  };
  return api;
}
