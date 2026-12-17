// Çatışma katmanı: çete takım taktikleri (yandan dolanma, bastırma), Türkçe bağırmalar, molotof (yerinde sayana),
// vurulunca patlayan tüp grupları, öldürme akışı + seri öldürme, çatışma bitti vurgusu, düşük can efekti.
// street.js'in siper sistemi üstüne kurulur; dosyalar arası tek kancalar: G.combat.ray (oyuncu mermisi), G.onKill (Ped.kill).
import * as THREE from 'three';

const R = Math.random, pick = (a) => a[Math.floor(R() * a.length)];
const BARK = {
  flank: ['Sağdan dolanıyorum!', 'Arkasına geç, arkasına!', 'Ben yandan giriyorum!', 'Sıkıştırın şunu!'],
  supp: ['Bastır! Kafasını kaldırmasın!', 'Ateş, ateş!', 'Siperden çıkmasın!', 'Doktor orada, sıkın!'],
  reload: ['Şarjör!', 'Doldurunca geliyorum!', 'Mermim bitti, örtün beni!'],
  ally: ['Cemal düştü! Vurun şunu!', 'Vurdular! Kardeşimi vurdular!', 'Adam vuruldu, dikkat!', 'Kaybettik birini!'],
  mol: ['Molotof geliyor!', 'Yak şunu!', 'Al sana ateş!'],
  hurt: ['Vuruldum! Geri çekiliyorum!', 'Ahh… kolum!', 'Örtün beni!'],
  scared: ['Bu doktor deli!', 'Kaçın, hepimizi vuracak!', 'Geri çekilin!'],
};

export function createCombat(G) {
  const scene = G.scene, pl = () => G.player;
  const api = { tubes: [], fires: [], mols: [] };

  /* ---------- HUD: öldürme akışı, seri, çatışma bitti, düşük can ---------- */
  const css = document.createElement('style');
  css.textContent = `#kfeed{position:fixed;right:22px;top:210px;z-index:24;display:flex;flex-direction:column;gap:4px;align-items:flex-end;pointer-events:none;font:700 14px Rajdhani,Arial,sans-serif}
#kfeed div{background:rgba(8,9,12,.78);border-right:3px solid #e23a2e;color:#eee;padding:3px 10px;letter-spacing:.06em;animation:kfin .18s ease-out}
#kfeed div b{color:#ffcf4a} @keyframes kfin{from{transform:translateX(20px);opacity:0}}
#kstreak{position:fixed;left:50%;top:34%;transform:translate(-50%,-50%);z-index:24;pointer-events:none;font:900 44px Rajdhani,Arial,sans-serif;letter-spacing:.12em;color:#fff;text-shadow:0 0 18px rgba(226,58,46,.9),0 3px 0 #000;opacity:0}
#kstreak.on{animation:kst 1.3s ease-out forwards} @keyframes kst{0%{opacity:0;transform:translate(-50%,-50%) scale(1.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-60%)}}
#lowhp{position:fixed;inset:0;z-index:15;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 48%,rgba(150,0,0,.55) 100%);opacity:0;transition:opacity .25s}
#molwarn{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:24;pointer-events:none;font:800 18px Rajdhani,Arial;letter-spacing:.2em;color:#ff7a2a;text-shadow:0 0 10px #000;display:none}`;
  document.head.appendChild(css);
  const feed = document.createElement('div'); feed.id = 'kfeed'; document.body.appendChild(feed);
  const streakEl = document.createElement('div'); streakEl.id = 'kstreak'; document.body.appendChild(streakEl);
  const lowhp = document.createElement('div'); lowhp.id = 'lowhp'; document.body.appendChild(lowhp);
  const molwarn = document.createElement('div'); molwarn.id = 'molwarn'; molwarn.textContent = '⚠ MOLOTOF · KAÇ!'; document.body.appendChild(molwarn);
  const bigText = (t) => { streakEl.textContent = t; streakEl.className = ''; void streakEl.offsetWidth; streakEl.className = 'on'; };
  const feedAdd = (html) => { const d = document.createElement('div'); d.innerHTML = html; feed.prepend(d); while (feed.children.length > 4) feed.lastChild.remove(); setTimeout(() => { d.style.transition = 'opacity .5s'; d.style.opacity = 0; setTimeout(() => d.remove(), 500); }, 4200); };

  let streak = 0, streakT = 0, fightKills = 0, inFight = 0, fightT = 0, hbT = 0;
  G.onKill = (p, blast, byPlayer) => {
    // müttefik ölünce yakındaki çeteci bağırır
    if (p.gang) { const n = G.peds.find((q) => q !== p && !q.dead && q.gang && q.pos.distanceTo(p.pos) < 22); if (n) bark(n, 'ally'); }
    if (!byPlayer) return;
    const head = (G._hsT || -9) > G.t - 0.25;
    const who = p.cop ? 'POLİS' : p.gang ? (p.turf ? 'ÇETECİ' : 'SİLAHLI') : 'VATANDAŞ';
    feedAdd(`✖ ${who}${head ? ' · <b>KAFADAN</b>' : blast ? ' · <b>PATLAMA</b>' : ''}`);
    if (p.gang || p.cop) fightKills++;
    streak = streakT > 0 ? streak + 1 : 1; streakT = 4;
    if (streak >= 2) { bigText(['', '', 'ÇİFTE!', 'ÜÇLÜ!', 'DÖRTLÜ!'][streak] || 'KATLİAM!'); G.audio.beep(900 + streak * 120, 0.06, 0.08); }
    // çevredeki çeteciler panikleyebilir
    if (streak >= 3) for (const q of G.peds) if (q.gang && !q.dead && q.pos.distanceTo(p.pos) < 20 && R() < 0.3) { bark(q, 'scared'); q.cover = null; q.coverT = 0; }
  };
  function bark(p, kind) { if (G.street && G.street.bark) G.street.bark(p, pick(BARK[kind])); }

  /* ---------- tüp grupları (sokak/dükkân önü LPG tüpleri, markasız) ---------- */
  const tubeGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.5, 14).translate(0, 0.27, 0);
  const capGeo = new THREE.SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.52, 0);
  const valveGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8).translate(0, 0.64, 0);
  const tubeMats = [0x2c63b8, 0x2c63b8, 0x9aa3ab, 0xc23a2a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.35 }));
  const valveMat = new THREE.MeshStandardMaterial({ color: 0xc9a43a, metalness: 0.9, roughness: 0.3 });
  const W = G.world, SEA = W.SEA || 384;
  function placeTubes() {
    const H = W.H || {}, acil = H.acilMarker || new THREE.Vector3(65, 0, -24), blocks = W.blocks || [];
    let made = 0;
    for (let k = 0; k < 400 && made < 34; k++) {
      const b = blocks[Math.floor(R() * blocks.length)]; if (!b) break;
      const side = Math.floor(R() * 4), t = 0.15 + R() * 0.7, inset = 0.9;
      const x = side < 2 ? b.x0 + t * (b.x1 - b.x0) : side === 2 ? b.x0 + inset : b.x1 - inset;
      const z = side >= 2 ? b.z0 + t * (b.z1 - b.z0) : side === 0 ? b.z0 + inset : b.z1 - inset;
      const p = new THREE.Vector3(x, 0, z);
      if (p.distanceTo(acil) < 45 || z > SEA - 12 || (G.terrain && G.terrain.inHills && G.terrain.inHills(x, z))) continue;
      const q = p.clone(); W.collideCircle(q, 0.55, 0); if (q.distanceTo(p) > 0.02) continue;
      if (api.tubes.some((o) => o.pos.distanceTo(p) < 40)) continue;
      const g = new THREE.Group(); g.position.copy(p); scene.add(g);
      const n = 2 + Math.floor(R() * 3), mat = tubeMats[Math.floor(R() * tubeMats.length)];
      for (let i = 0; i < n; i++) { const s = new THREE.Group(); s.position.set((i % 2) * 0.32 - 0.16, 0, Math.floor(i / 2) * 0.32); s.rotation.y = R() * 6;
        for (const [ge, m] of [[tubeGeo, mat], [capGeo, mat], [valveGeo, valveMat]]) { const me = new THREE.Mesh(ge, m); me.castShadow = true; s.add(me); } g.add(s); }
      api.tubes.push({ g, pos: p, hp: 2, fuse: -1, dead: 0, n }); made++;
    }
  }
  setTimeout(placeTubes, 1500);
  const _v = new THREE.Vector3();
  // oyuncu mermisi: tüpe isabet varsa mesafeyi döndür (people.js çağırır)
  api.ray = (o, d, maxT) => {
    let best = null;
    for (const tb of api.tubes) {
      if (tb.dead > 0) continue;
      _v.set(tb.pos.x, 0.35, tb.pos.z).sub(o); const t = _v.dot(d); if (t < 0 || t > maxT) continue;
      if (_v.lengthSq() - t * t > 0.36 * 0.36) continue;
      if (best == null || t < best.t) best = { t, tb };
    }
    if (!best) return null;
    const tb = best.tb; G.fx.spark(o.clone().addScaledVector(d, best.t)); G.audio.ping && G.audio.ping(tb.pos); G.hud.hitMark && G.hud.hitMark(false);
    if (--tb.hp <= 0 && tb.fuse < 0) { tb.fuse = 1.1; tb.byPlayer = true; }   // sızdırır, tıslar, patlar
    return best.t;
  };
  function blast(pos, r, power, byPlayer) {
    G.fx.explosion(pos.clone().setY(0.8)); G.fx.debris && G.fx.debris(pos, 10, 0x2c63b8); G.audio.boom && G.audio.boom(pos); G.shake && G.shake(0.5);
    for (const p of G.peds) { if (p.dead) continue; const dd = p.pos.distanceTo(pos); if (dd < r) { if (dd < r * 0.65) p.kill(true, byPlayer, p.pos.clone().sub(pos).normalize()); else { p.hp -= power * 0.5; if (p.hp <= 0) p.kill(true, byPlayer); else p.stun = 1.2; } } }
    const P = pl(); if (!P.vehicle && !P.craft) { const dd = P.pos.distanceTo(pos); if (dd < r) { P.hurt(power * (1 - dd / r)); G.hud.hitDir && G.hud.hitDir(pos); } }
    for (const v of G.vehicles) if (v.hp > 0 && v.pos.distanceTo(pos) < r + 1.5) v.damage(power * 1.1);
    for (const tb of api.tubes) if (tb.dead <= 0 && tb.fuse < 0 && tb.pos.distanceTo(pos) < 5) { tb.fuse = 0.25 + R() * 0.3; tb.byPlayer = byPlayer; }   // zincirleme
    G.street && G.street.event && G.street.event(pos, 'gun');
  }

  /* ---------- molotof ---------- */
  const bottleGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.24, 8);
  const bottleMat = new THREE.MeshStandardMaterial({ color: 0x3f6b2a, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 });
  const ringGeo = new THREE.RingGeometry(2.6, 3.0, 40).rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false });
  function throwMol(p, target) {
    const from = p.pos.clone().setY(1.7), to = target.clone(); to.x += (R() - 0.5) * 1.6; to.z += (R() - 0.5) * 1.6; to.y = 0.05;
    const T = 0.9 + from.distanceTo(to) / 30;
    const m = new THREE.Mesh(bottleGeo, bottleMat); m.position.copy(from); scene.add(m);
    const ring = new THREE.Mesh(ringGeo, ringMat.clone()); ring.position.copy(to); scene.add(ring);
    api.mols.push({ m, ring, from, to, T, t: 0, byPlayer: false });
    bark(p, 'mol'); G.audio.swing && G.audio.swing(p.pos);
  }
  function igniteAt(pos, byPlayer) {
    G.audio.glass && G.audio.glass(pos); G.audio.pop && G.audio.pop(pos);
    for (let i = 0; i < 30; i++) G.fx.fire(pos.clone().add(new THREE.Vector3((R() - 0.5) * 4, 0, (R() - 0.5) * 4)), 1, 0.6);
    const light = new THREE.PointLight(0xff7a30, 30, 12, 2); light.position.copy(pos).setY(1); scene.add(light);
    api.fires.push({ pos: pos.clone(), r: 2.9, t: 6.5, light, tick: 0, byPlayer });
  }

  /* ---------- takım taktikleri ---------- */
  let flankCd = 4, molCd = 10, still = { p: null, t: 0 }, suppCd = 3;
  function flankPoint(p, P) {
    // grubun oyuncuya bakış yönüne dik, oyuncunun yan tarafında açık bir nokta
    const gx = p.pos.x - P.pos.x, gz = p.pos.z - P.pos.z, L = Math.hypot(gx, gz) || 1, nx = -gz / L, nz = gx / L;
    for (const s of R() < 0.5 ? [1, -1] : [-1, 1]) for (const rr of [11, 8, 14]) {
      const q = new THREE.Vector3(P.pos.x + nx * s * rr + (gx / L) * 3, 0, P.pos.z + nz * s * rr + (gz / L) * 3), q0 = q.clone();
      W.collideCircle(q, 0.45, 0); if (q.distanceTo(q0) > 0.05) continue;
      if (G.lineOfSight(q, P.pos)) return q;
    }
    return null;
  }

  api.update = (dt) => {
    const P = pl();
    // düşük can: kırmızı kenar + kalp atışı
    const hp = P.hp;
    lowhp.style.opacity = P.dead ? 0 : hp < 45 ? String(Math.min(1, (45 - hp) / 35)) : '0';
    if (!P.dead && hp < 28 && !G.modal) { hbT -= dt; if (hbT <= 0) { hbT = 0.55 + hp / 60; G.audio.beep(58, 0.12, 0.22); G.later ? G.later(0.16, () => G.audio.beep(52, 0.1, 0.16)) : 0; } }
    if (streakT > 0) streakT -= dt;
    // tüpler: fitil, tıslama, patlama, yeniden belirme
    for (const tb of api.tubes) {
      if (tb.dead > 0) { tb.dead -= dt; if (tb.dead <= 0) { tb.g.visible = true; tb.hp = 2; tb.fuse = -1; } continue; }
      if (tb.fuse >= 0) {
        tb.fuse -= dt;
        G.fx.emitN && G.fx.emitN({ x: tb.pos.x, y: 0.65, z: tb.pos.z, vx: (R() - 0.5) * 2, vy: 1 + R(), vz: (R() - 0.5) * 2, max: 0.6, size: 0.25, grow: 2, r: 0.9, g: 0.92, b: 0.95, a: 0.5, drag: 2 });
        if (R() < 0.3) G.audio.beep(3000 + R() * 800, 0.03, 0.02);
        if (tb.fuse <= 0) { tb.g.visible = false; tb.dead = 300; blast(tb.pos, 6.5, 70, !!tb.byPlayer); }
      }
    }
    // molotoflar
    for (let i = api.mols.length - 1; i >= 0; i--) {
      const m = api.mols[i]; m.t += dt; const k = Math.min(1, m.t / m.T);
      m.m.position.lerpVectors(m.from, m.to, k); m.m.position.y = m.from.y + (m.to.y - m.from.y) * k + Math.sin(k * Math.PI) * (2.5 + m.T);
      m.m.rotation.x += dt * 9; G.fx.fire(m.m.position.clone().setY(m.m.position.y + 0.1), 0.35, 0.05);
      m.ring.material.opacity = 0.35 + 0.35 * Math.sin(G.t * 18);
      if (k >= 1) { scene.remove(m.m); scene.remove(m.ring); api.mols.splice(i, 1); igniteAt(m.to, m.byPlayer); }
    }
    molwarn.style.display = api.mols.some((m) => m.to.distanceTo(P.pos) < 4.5) ? 'block' : 'none';
    // ateş alanları
    for (let i = api.fires.length - 1; i >= 0; i--) {
      const f = api.fires[i]; f.t -= dt; const kk = Math.min(1, f.t / 2);
      for (let j = 0; j < 3; j++) G.fx.fire(f.pos.clone().add(new THREE.Vector3((R() - 0.5) * f.r * 1.6, 0, (R() - 0.5) * f.r * 1.6)), kk, 0.5);
      f.light.intensity = 26 * kk * (0.8 + R() * 0.4);
      f.tick -= dt;
      if (f.tick <= 0) { f.tick = 0.3;
        if (!P.vehicle && !P.craft && P.pos.distanceTo(f.pos) < f.r) { P.hurt(4.5); G.hud.hitDir && G.hud.hitDir(f.pos); }
        for (const p of G.peds) if (!p.dead && p.pos.distanceTo(f.pos) < f.r) { p.hp -= 6; if (p.hp <= 0) p.kill(false, f.byPlayer); else if (p.state !== 'flee') { p.state = 'flee'; p.fear = 5; } }
        for (const v of G.vehicles) if (v.hp > 0 && v.pos.distanceTo(f.pos) < f.r + 1) v.damage(3);
      }
      if (f.t <= 0) { scene.remove(f.light); api.fires.splice(i, 1); }
    }
    if (P.dead) { inFight = 0; return; }
    // aktif çatışma: oyuncuyu hedefleyen çeteciler
    const F = []; for (const p of G.peds) if (!p.dead && p.gang && p.state === 'fight' && p.target === P && p.pos.distanceTo(P.pos) < 45) F.push(p);
    if (F.length) { if (!inFight) { fightKills = 0; fightT = 0; } inFight = F.length; fightT += dt; }
    else if (inFight) {   // çatışma bitti
      inFight = 0;
      if (fightKills >= 2 && fightT > 4) { bigText('ÇATIŞMA BİTTİ'); if (!G.slowmo || G.slowmo <= 0) G.slowmo = 0.9; const bonus = 150 * fightKills; G.money += bonus; G.hud.toast && G.hud.toast('SOKAK SENİN', `${fightKills} silahlı etkisiz · +₺${bonus}`, 'good'); }
    }
    if (!F.length) { still.p = null; return; }
    // yandan dolanma: 2+ kişide biri siper değiştirip oyuncunun yanına koşar
    flankCd -= dt;
    if (flankCd <= 0 && F.length >= 2 && !F.some((p) => p._flank && p.cover)) {
      flankCd = 7 + R() * 5;
      const c = F.filter((p) => p.hp > 25).sort((a, b) => b.pos.distanceTo(P.pos) - a.pos.distanceTo(P.pos))[0];
      const q = c && flankPoint(c, P);
      if (q) { c.cover = { hide: q, peek: q }; c.cphase = 'go'; c.cphT = 0; c._flank = true; c.coverT = 9; bark(c, 'flank'); }
    }
    for (const p of F) if (p._flank && !p.cover) p._flank = false;
    // bastırma / şarjör bağırmaları
    suppCd -= dt;
    if (suppCd <= 0) { suppCd = 3 + R() * 3; const p = pick(F); if (p.cphase === 'hide') bark(p, R() < 0.5 ? 'reload' : 'supp'); else if (p.hp < 30) bark(p, 'hurt'); else bark(p, 'supp'); }
    // molotof: oyuncu bir yerde 5 sn+ çakılı kaldıysa
    if (!still.p || P.pos.distanceTo(still.p) > 3) { still.p = P.pos.clone(); still.t = 0; } else still.t += dt;
    molCd -= dt;
    if (molCd <= 0 && still.t > 5 && !P.vehicle) {
      const th = F.filter((p) => { const d = p.pos.distanceTo(P.pos); return d > 7 && d < 26; })[0];
      if (th) { throwMol(th, P.pos); molCd = 13 + R() * 8; still.t = 0; } else molCd = 2;
    }
  };
  api.clear = () => { for (const m of api.mols) { scene.remove(m.m); scene.remove(m.ring); } api.mols.length = 0; for (const f of api.fires) scene.remove(f.light); api.fires.length = 0; };
  return api;
}
