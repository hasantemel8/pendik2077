// Sokak tepkileri: kaos seviyesi, tanıklar, kavga, el kaldırma, polise ihbar, trafik öfkesi, konuşma balonları.
import * as THREE from 'three';
import { angDiff } from './util.js';
import { solveArm } from './weapons.js';

const R = Math.random;
const pick = (a) => a[Math.floor(R() * a.length)];
const LINES = {
  reload: ['Şarjör!', 'Dolduruyorum, ört beni!', 'Mermi bitti!', 'Bekle, değiştiriyorum!'],
  mandown: ['Vurdular! Düştü!', 'Kardeşim gitti lan!', 'Geri çekilin, geri!', 'Adamımız düştü!'],
  flank: ['Yandan dolanıyorum!', 'Sağdan sarıyorum!', 'Arkasına geçiyorum!'],
  suppress: ['Bastırın! Kafasını kaldırmasın!', 'Ateş edin, çıkmasın!', 'Sıkın sıkın!'],
  flee: ['Ben yokum bu işte!', 'Kaçın lan!', 'Tamam tamam, gidiyorum!'],
  angry: ['Ne yapıyorsun be!', 'Sen kime vuruyorsun?!', 'Gel bakalım, gel!', 'Doktor musun kasap mı?', 'Hadi bakalım!', 'Bunu yanına bırakmam!'],
  scared: ['İmdaaat!', 'Silah var, kaçın!', 'Allah\'ım!', 'Vurmayın!', 'Koşun koşun!', 'Deli bu adam!'],
  call: ['Alo, 112? Polis gönderin!', 'Alo polis! Pendik\'te biri saldırıyor!', 'Burada silahlı biri var, çabuk gelin!'],
  surrender: ['Tamam tamam! Vurma!', 'Ellerim havada abi!', 'Para mı istiyorsun? Al!', 'Ailem var, yapma!'],
  watch: ['Kavga var!', 'Ayırın şunları!', 'Vay vay vay…', 'Polis çağırın!', 'Biri bir şey yapsın!'],
  bump: ['Önüne baksana!', 'Kör müsün?', 'Pardon da demiyor…', 'Yavaş be!'],
  road: ['Arabamı mahvettin!', 'İn aşağı, in!', 'Ehliyeti nereden aldın sen?', 'Kör müsün be!'],
  honk: ['Çekil önümden!', 'Yürüsene!', 'Yol ortasında ne işin var?'],
  fightP: ['Sana mı soracağım?', 'Ne bakıyorsun?', 'Bir daha omuz at da gör!', 'Kardeşim sen kimsin?'],
  cop: ['POLİS! Silahını bırak, teslim ol!', 'Ellerini görebileceğim yere kaldır!', 'Kıpırdama! Ellerini başının üstüne koy!', 'Son uyarı! Teslim ol!', 'Polis! Olduğun yerde dur!', 'Silahı yere bırak doktor!'],
  hurt: ['Ahh! Vuruldum!', 'Kanıyor… kanıyor!', 'Doktor! Doktor!'],
};

// sokak kavgası vuruşları: el (L = ön el, R = arka el), süre, isabet anı (oran), gövde dönüşü, hasar aralığı
const STRIKES = {
  jab:   { dur: 0.3, iu: 0.42, hand: 'L', tw: -0.42, dmg: [3, 5], lean: 0.06 },
  cross: { dur: 0.42, iu: 0.48, hand: 'R', tw: 0.6, dmg: [5, 8], lean: 0.16, lunge: 1 },
  hookL: { dur: 0.48, iu: 0.5, hand: 'L', tw: -0.8, dmg: [6, 9], lean: 0.08, hook: true },
  hookR: { dur: 0.5, iu: 0.5, hand: 'R', tw: 0.8, dmg: [6, 9], lean: 0.08, hook: true },
  body:  { dur: 0.4, iu: 0.46, hand: 'R', tw: 0.45, dmg: [4, 6], lean: 0.26, low: true, lunge: 1 },
};
const COMBOS = [['jab'], ['jab', 'jab'], ['jab', 'cross'], ['jab', 'cross', 'hookL'], ['cross', 'hookL'], ['jab', 'body'], ['hookR'], ['jab', 'jab', 'cross'], ['body', 'hookL']];
const UPV = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _ax = new THREE.Vector3();
function turnBone(b, axis, ang) {
  if (!b || !ang) return;
  b.getWorldQuaternion(_wq); _ax.copy(axis).applyQuaternion(_wq.invert());
  b.quaternion.multiply(_q.setFromAxisAngle(_ax, ang)); b.updateMatrixWorld(true);
}
const ease = (x) => x * x * (3 - 2 * x);
// vuruşun uzanma eğrisi: isabet anına hızla çıkar, sonra daha yavaş geri çekilir; çaprazda kısa bir geri yüklenme
function strikeExt(c) {
  const S0 = STRIKES[c.k], u = Math.min(1, c.t / S0.dur);
  if (u < S0.iu) { const a = u / S0.iu; return (S0.lunge && a < 0.25 ? -0.15 * Math.sin(a / 0.25 * Math.PI) : 0) + (1 - (1 - a) * (1 - a)); }
  return 1 - ease((u - S0.iu) / (1 - S0.iu));
}

export function createStreet(G) {
  /* ---------- balonlar ---------- */
  const css = document.createElement('style');
  css.textContent = `#bubbles{position:fixed;inset:0;pointer-events:none;z-index:6}
  .bub{position:absolute;transform:translate(-50%,-100%);background:rgba(8,10,18,.82);color:#f2f6ff;font:600 13px/1.25 Rajdhani,system-ui,sans-serif;padding:5px 9px;border-radius:10px;border:1px solid rgba(25,240,255,.45);white-space:nowrap;transition:opacity .3s}
  .bub::after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-top-color:rgba(8,10,18,.82);border-bottom:0}
  .bub.angry{border-color:#ff3355;color:#ffd0d6}.bub.scared{border-color:#ffd84a}.bub.call{border-color:#3a8cff}
  #chaos{position:static;text-align:right;margin-top:3px;display:none;font:700 12px Orbitron,system-ui;letter-spacing:.12em;color:#ffd84a;text-shadow:0 0 8px #000;opacity:0;transition:opacity .4s;z-index:5}
  #chaos i{display:block;height:4px;margin:4px 0 2px auto;max-width:150px;background:linear-gradient(90deg,#ffd84a,#ff3355);border-radius:2px;width:0}`;
  document.head.appendChild(css);
  const layer = document.createElement('div'); layer.id = 'bubbles'; document.body.appendChild(layer);
  const meter = document.createElement('div'); meter.id = 'chaos'; meter.innerHTML = 'SOKAK: SAKİN<i></i>'; (document.getElementById('topright') || document.body).appendChild(meter);   // sağ üst sütunun akışında: silah/borç satırlarının üstüne binmesin
  const bubbles = [];
  const v3 = new THREE.Vector3();
  function say(p, kind, force = false, text = null) {
    if (!p || p.dead || !G.camera) return;
    // ekip arkadaşı / hikâye karakteri sokak yayası gibi laf atmaz (ör. ölüm sahnesinde "Kör müsün?")
    if (p.crew && !text) return;
    if (!force && p._sayT > G.t) return;
    if (p.pos.distanceTo(G.camera.position) > 34) return;
    p._sayT = G.t + 3.5 + R() * 2;
    let b = bubbles.find((x) => x.p === p);
    if (!b) { if (bubbles.length >= 6) { const o = bubbles.shift(); o.el.remove(); } b = { p, el: document.createElement('div') }; layer.appendChild(b.el); bubbles.push(b); }
    b.el.className = 'bub ' + (kind === 'angry' || kind === 'road' || kind === 'fightP' ? 'angry' : kind === 'scared' || kind === 'hurt' ? 'scared' : kind === 'call' || kind === 'cop' ? 'call' : '');
    b.el.textContent = text || pick(LINES[kind] || LINES.watch); b.t = 2.6; b.el.style.opacity = 1;
    if (G.vo) G.vo.bark(b.el.textContent, p.vehOf ? p.vehOf.pos : p.pos);
  }
  function bubblesUpdate(dt) {
    const W = innerWidth, H = innerHeight;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.t -= dt;
      const a = b.p.vehOf ? b.p.vehOf.pos : b.p.pos;
      v3.set(a.x, (b.p.vehOf ? 2.2 : 2.05), a.z).project(G.camera);
      if (b.t <= 0 || v3.z > 1) { b.el.remove(); bubbles.splice(i, 1); continue; }
      b.el.style.left = ((v3.x + 1) / 2 * W).toFixed(0) + 'px'; b.el.style.top = ((1 - v3.y) / 2 * H).toFixed(0) + 'px';
      b.el.style.opacity = Math.min(1, b.t * 2);
    }
  }

  /* ---------- kaos ---------- */
  G.chaos = 0;
  const S = {
    say,
    // olay: tanıklar tepki verir
    event(pos, kind, src = null) {
      const amt = { gun: 7, kill: 14, boom: 25, fist: 3, car: 9, jack: 6, shootCar: 4, bump: 0.5 }[kind] || 2;
      G.chaos = Math.min(100, G.chaos + amt);
      const r = kind === 'gun' || kind === 'boom' ? 55 : kind === 'kill' ? 40 : 16;
      const pl = G.player;
      if (G.arms && G.arms.clerkEvent) G.arms.clerkEvent(pos, kind, src);
      // bir yumruk olayında en çok 2 kişi araya girer; oyuncuya zaten 3 sivil saldırıyorsa kimse eklenmez
      let joins = kind === 'fist' ? Math.max(0, G.peds.filter((q) => !q.dead && !q.cop && !q.gang && q.state === 'fight' && q.target === pl).length - 1) : 0;
      for (const p of G.peds) {
        if (p.dead || p.cop || p === src || p.gang || p.clerk) continue;
        const d = p.pos.distanceTo(pos); if (d > r) continue;
        if (kind === 'gun' || kind === 'kill' || kind === 'boom') {
          if (p.state === 'fight' && p.target === pl && p.armed) continue;
          const aimedAt = pl.aimT > 0 && pl.gunOut && d < 10 && Math.abs(angDiff(pl.yaw, Math.atan2(p.pos.x - pl.pos.x, p.pos.z - pl.pos.z))) < 0.35;
          if (aimedAt) { S.surrender(p); continue; }
          if (p.armed && p.temper === 'brave' && d < 20 && R() < 0.6) { S.fight(p, pl); say(p, 'angry'); continue; }
          p.state = 'flee'; p.fear = 8 + R() * 6; p.target = null; p.fleeFrom = pos.clone(); p.fleeOff = 0; p.panicGen = 0;   // ciddi olay: panik yayılır
          if (R() < 0.5) say(p, 'scared'); else if (R() < 0.5) G.audio.scream(p.pos);
          if (p.temper !== 'coward' && R() < 0.35) p.callLater = 2.5 + R() * 3;
        } else if (kind === 'fist' || kind === 'bump' || kind === 'car') {
          if (p.state === 'fight') continue;
          // yumruk: cesurlar sık, sıradan vatandaş ara sıra araya girip karşılık verir; geri kalanı durup izler
          const joinP = p.temper === 'brave' ? 0.45 : p.temper === 'normal' ? 0.14 : 0;
          if (kind !== 'bump' && d < 10 && !pl.vehicle && R() < joinP && joins < 2) { joins++; S.fight(p, pl); say(p, 'angry'); }
          else if (d < 14 && p.state === 'walk' && kind !== 'bump') { p.state = 'watch'; p.watchT = 5 + R() * 4; p.watchAt = pos.clone(); if (R() < 0.4) say(p, 'watch'); if (R() < 0.2) p.callLater = 3 + R() * 3; }
        }
      }
    },
    // NPC atışı: isabet mesafeye, oyuncunun hızına, nişan alıp almadığına, atıcının yarasına bağlı. Iska kurşun gerçekten bir yere çarpar.
    npcFire(p, tpos, skill = 1) {
      const pl = G.player;
      if (p.armHurt && G.t < p.armHurt) skill *= 0.45;   // kolundan vurulan titrek nişan alır
      if (pl.dead || pl.downed) { p.burstN = 0; p.fireCd = Math.max(p.fireCd || 0, 1.5); return; }   // yerdeki/ölen oyuncuya ateş yok
      if (p.gang) { if (p.mag == null) p.mag = 10 + Math.floor(R() * 6); if (p.reloadT > 0) return; if (--p.mag <= 0) { p.reloadT = 2.2 + R() * 0.8; p.burstN = 0; say(p, 'reload', true); } }   // şarjör biter: 2-3 sn doldurur (saldırı fırsatı)
      if (!(p.burstN > 0)) p.burstN = 2 + Math.floor(R() * 2);
      const first = p.burstShot !== true; p.burstN--; p.burstShot = p.burstN > 0;
      p.fireCd = p.burstN > 0 ? 0.15 + R() * 0.08 : 0.9 + R() * 1.1;
      if (p.rig) p.rig.fire();
      const mz = p.rig ? p.rig.muzzle(new THREE.Vector3()) : p.pos.clone().setY(1.45);
      const d = p.pos.distanceTo(tpos), mv = pl.vehicle ? pl.vehicle.speed : Math.hypot(pl.vel.x, pl.vel.z);
      const ch = 0.5 * skill * Math.max(0.1, Math.min(1, 1.15 - d / 32)) * (mv > 4.5 ? 0.45 : mv > 1 ? 0.75 : 1) * (first ? 1.15 : 0.8) * (p.hp < 25 ? 0.7 : 1) * (pl.adsK > 0.5 ? 0.9 : 1);
      const aim = pl.vehicle ? tpos.clone().setY(1.0) : pl.pos.clone().setY(1.25 - 0.5 * (pl.crK || 0));
      // kalabalık çatışma dengesi: aynı anda çok kişi ateş ediyorsa her birinin isabeti düşer (birbirini kapatır, telaş)
      const nowT = performance.now() / 1000; pl._sh = pl._sh || new Map(); pl._sh.set(p, nowT);
      let nSh = 0; for (const [q, t] of pl._sh) { if (nowT - t > 3 || q.dead) pl._sh.delete(q); else nSh++; }
      let end, chc = ch / (1 + 0.45 * Math.max(0, nSh - 1));
      if (!pl.vehicle && (pl.crK || 0) > 0.5) { const dd = aim.clone().sub(mz), L = dd.length(); dd.normalize(); const cov = G.world.raycast(mz, dd, L) < L - 0.6; chc *= cov ? (pl.blind ? 0.12 : 0.04) : 0.7; if (cov) { aim.copy(mz).addScaledVector(dd, G.world.raycast(mz, dd, L)); const cb = G.world.rayBox(); if (cb && cb.cover && G.cover) G.cover.hit(cb, aim.clone(), dd, 16); } }   // çömeldiğin siper kurşun yer
      if (R() < chc) {
        end = aim;
        if (pl.vehicle) { pl.vehicle.damage(2); if (R() < 0.35) pl.hurt(4); }
        else { const head = R() < 0.04; pl.hurt(head ? 13 : 3.2 + R() * 2.8); pl._hurtT = nowT; G.shake(head ? 0.25 : 0.1); G.hud.hitDir && G.hud.hitDir(p.pos); }
      } else {
        const off = new THREE.Vector3((R() - 0.5) * 2.6, (R() - 0.35) * 1.6, (R() - 0.5) * 2.6);
        const dir = aim.clone().add(off).sub(mz).normalize(), L = d + 14;
        const t = G.world.raycast(mz, dir, L); end = mz.clone().addScaledVector(dir, Math.min(t, L));
        const rb0 = t < L ? G.world.rayBox() : null; if (rb0 && rb0.cover && G.cover) G.cover.hit(rb0, end, dir, 16);
        if (t < L) { G.fx.impact ? G.fx.impact(end, dir.clone().negate(), 0.8) : G.fx.spark(end); if (G.gore && G.gore.wallHit && end.distanceTo(aim) < 12) G.gore.wallHit(end, dir, G.world.rayBox()); }
        // kafanın yanından geçen kurşun: vızıltı
        const toP = aim.clone().sub(mz), along = toP.dot(dir);
        const passP = mz.clone().addScaledVector(dir, along), miss = passP.distanceTo(aim);
        if (along > 0 && along < Math.min(t, L) + 1 && miss < 2.5) { G.audio.whiz && G.audio.whiz(passP, miss); if (miss < 1.2) { pl._supT = G.t; G.shake && G.shake(0.04); } }
        // yere düşen kurşun: ayak dibinde toz ve "pof"
        if (dir.y < -0.02) { const tg = -mz.y / dir.y; if (tg > 0 && tg < Math.min(t, L)) { const gp = mz.clone().addScaledVector(dir, tg); if (gp.distanceTo(aim) < 6) { for (let i = 0; i < 7; i++) G.fx.emitN({ x: gp.x, y: 0.05, z: gp.z, vx: (R() - 0.5) * 1.5, vy: 1 + R() * 2.2, vz: (R() - 0.5) * 1.5, max: 0.9, size: 0.06 + R() * 0.06, r: 0.4, g: 0.38, b: 0.34, grav: 7 }); G.audio.groundHit && G.audio.groundHit(gp); } } }
      }
      G.fx.shot(mz, end); G.audio.shot(p.pos, 0.7); S.event(p.pos, 'gun', p);
    },
    // çete üyesi düştü: yakındakiler bağırır, bir kısmı geri çekilir; tek kalan kaçmaya çalışır
    gangDown(dead) {
      const near = G.peds.filter((o) => o.gang && !o.dead && o !== dead && o.pos.distanceTo(dead.pos) < 18);
      if (near[0]) say(near[0], 'mandown', true);
      for (const o of near) if (R() < 0.55) { o.retreatT = 1.6 + R() * 1.4; o.strafe = R() < 0.5 ? -1 : 1; }
      const left = G.peds.filter((o) => o.gang && !o.dead && o !== dead && o.state === 'fight');
      if (left.length === 1 && !left[0].boss && left[0].hp < 100 && left[0].pos.distanceTo(G.player.pos) < 60 && R() < 0.7) { const l = left[0]; l.fleeLast = true; l.retreatT = 0; l.reloadT = 0; say(l, 'flee', true); }
    },
    // siper bul: oyuncudan görünmeyen, 1.3 m yanında görünen nokta (kafa çıkarıp ateş için)
    findCover(p, threat) {
      // aynı siperi iki kişi kapmasın
      G.gangCoverTaken = G.gangCoverTaken || ((c, me) => G.peds.some((o) => o !== me && !o.dead && ((o.cover && o.cover.hide.distanceTo(c) < 1.3) || (o.gang && o.pos.distanceTo(c) < 0.9))));
      let best = null, bs = 1e9; const tp = threat.clone();
      // 1) alçak siper: araçlar (park etmiş, duran, hurda) — tehdidin karşı tarafına çömel, doğrulup ateş et
      for (const v of G.vehicles) {
        if (v === G.player.vehicle || v.speed > 1.5 || v.pos.distanceTo(p.pos) > 18 || (p.badCover && p.badCover.v === v && G.t < p.badCover.t)) continue;
        const ax = v.pos.x - tp.x, az = v.pos.z - tp.z, al = Math.hypot(ax, az) || 1; if (al < 5) continue;
        const ux = ax / al, uz = az / al, off = v.spec.wid / 2 + 0.7, vx = Math.sin(v.yaw), vz = Math.cos(v.yaw);
        for (const sl of [0, 1, -1]) {   // arabanın arkasında 3 yer: orta, ön ve arka uç (iki kişi aynı yere koşmasın)
          const c = new THREE.Vector3(v.pos.x + ux * off + vx * sl * v.spec.len * 0.33, 0, v.pos.z + uz * off + vz * sl * v.spec.len * 0.33), c0 = c.clone();
          G.world.collideCircle(c, 0.6, 0); if (c.distanceTo(c0) > 0.15) continue;   // duvara sıkışık yer seçme
          if (G.gangCoverTaken && G.gangCoverTaken(c, p)) continue;
          const sc = c.distanceTo(p.pos) * 0.8 + Math.abs(al - 14) * 0.25 + Math.abs(sl) * 0.4;
          // yol arabanın gövdesinden geçiyorsa önce en yakın köşeye koş, oradan dolan
          let via = null; const L = v.toLocal(p.pos), Lc = v.toLocal(c), hw = v.spec.wid / 2 + 0.55, hl = v.spec.len / 2 + 0.55;
          if (Math.sign(L.x) !== Math.sign(Lc.x) && Math.abs(L.z) < hl + 0.3) { const cz = Math.abs(L.z - hl) < Math.abs(L.z + hl) ? hl : -hl; via = v.toWorld(Math.sign(L.x || 1) * hw, cz); via.y = 0; const via2 = v.toWorld(Math.sign(Lc.x || 1) * hw, cz); via2.y = 0; via = [via, via2]; }
          if (sc < bs) { bs = sc; best = { hide: c, peek: c.clone(), low: true, car: v, via }; }
        }
      }
      // 1b) kasa / beton bariyer: arkasına çömel; kırılınca siper biter
      if (G.cover) for (const o of G.cover.list) {
        if (o.dead || o.pos.distanceTo(p.pos) > 18) continue;
        const ax = o.pos.x - tp.x, az = o.pos.z - tp.z, al = Math.hypot(ax, az) || 1; if (al < 4) continue;
        const ux = ax / al, uz = az / al, off = Math.max(o.w, o.d) * 0.5 * (Math.abs(ux) > Math.abs(uz) ? o.w / Math.max(o.w, o.d) : o.d / Math.max(o.w, o.d)) + 0.65;
        const c = new THREE.Vector3(o.pos.x + ux * off, 0, o.pos.z + uz * off), c0 = c.clone();
        G.world.collideCircle(c, 0.5, 0); if (c.distanceTo(c0) > 0.2) continue;
        if (G.gangCoverTaken && G.gangCoverTaken(c, p)) continue;
        const sc = c.distanceTo(p.pos) * 0.8 + Math.abs(al - 13) * 0.25 - 0.5;
        if (sc < bs) { bs = sc; best = { hide: c, peek: c.clone(), low: o.h < 1.3, obj: o }; }
      }
      // 2) yüksek siper: duvar / bina köşesi (görünmeyen nokta + yanında görünen 'kafa çıkarma' noktası)
      for (let k = 0; k < 20; k++) {
        const a = k / 20 * Math.PI * 2 + R() * 0.3, rr = 2.5 + R() * 11.5;
        const c = new THREE.Vector3(p.pos.x + Math.sin(a) * rr, 0, p.pos.z + Math.cos(a) * rr), c0 = c.clone();
        G.world.collideCircle(c, 0.4, 0); if (c.distanceTo(c0) > 0.05) continue;
        if (G.lineOfSight(c, tp)) continue;
        const tx = tp.x - c.x, tz = tp.z - c.z, tl = Math.hypot(tx, tz) || 1, nx = tz / tl, nz = -tx / tl;
        let peek = null;
        for (const s of [1, -1]) { const q = new THREE.Vector3(c.x + nx * 1.3 * s, 0, c.z + nz * 1.3 * s), q0 = q.clone(); G.world.collideCircle(q, 0.4, 0); if (q.distanceTo(q0) < 0.05 && G.lineOfSight(q, tp)) { peek = q; break; } }
        if (!peek) continue;
        if (G.gangCoverTaken && G.gangCoverTaken(c, p)) continue;
        const sc = c.distanceTo(p.pos) + Math.abs(tl - 14) * 0.3; if (sc < bs) { bs = sc; best = { hide: c, peek }; }
      }
      return best;
    },
    fight(p, target) { if (p.dead || p.cop || p.clerk) return; if (p.gang) G.gangFightT = G.t; if (p.state === 'fight' && p.target === target) { p.fightT = Math.max(p.fightT, 35); return; } p.state = 'fight'; p.target = target; p.fightT = 35; p.punchCd = 0.6 + R() * 0.5; if (p.fa) { p.fa.cur = null; p.fa.q.length = 0; } },
    bark(p, text) { say(p, 'angry', true, text); },
    surrender(p) { if (p.clerk) return; if (p.cop) { p.state = 'chase'; p.target = G.player; return; } /* polis asla teslim olmaz */ if (p.state !== 'surrender') say(p, 'surrender'); p.state = 'surrender'; p.surT = 3 + R() * 2; },
    // oyuncu yayayı itti/omuz attı
    bumped(p, speed) {
      if (p.dead || p.cop || p.clerk || p.crew || p.state === 'fight' || (p._bumpT || 0) > G.t) return;
      p._bumpT = G.t + 2.5;
      if (speed > 4) { p.stun = 0.5; say(p, 'bump', true); G.audio.punch && G.audio.punch(p.pos, 0.3); if (p.temper === 'brave' && R() < 0.45) { S.fight(p, G.player); say(p, 'fightP', true); } S.event(p.pos, 'bump', p); }
    },
    // ped yaralandı: tepkisi
    hurtBy(p, attacker, byPlayer, weaponId) {
      if (p.dead || p.cop) return;
      if (p.clerk) { if (G.arms && G.arms.clerkHurt) G.arms.clerkHurt(p, attacker, byPlayer); return; }
      if (attacker && attacker !== G.player) { if (p.temper !== 'coward' && R() < 0.7) S.fight(p, attacker); else { p.state = 'flee'; p.fear = 6; } return; }
      if (!byPlayer) return;
      if (weaponId === 'fist' && p.temper !== 'coward' && p.hp > 12) { S.fight(p, G.player); say(p, 'angry', true); }
      else if (p.armed && p.hp > 10) { S.fight(p, G.player); say(p, 'angry', true); }
      else { p.state = 'flee'; p.fear = 9; say(p, weaponId === 'fist' ? 'scared' : 'hurt', true); if (R() < 0.4) p.callLater = 3 + R() * 2; }
    },
    // trafik öfkesi: oyuncu araca çarptı
    roadRage(v, rv) {
      if (v.driver !== 'npc' || v.driverDead || v.hp <= 0 || v.kind === 'police' || (v._rageT || 0) > G.t) return;
      v._rageT = G.t + 12;
      G.chaos = Math.min(100, G.chaos + 4);
      G.audio.horn && G.audio.horn(v.pos, 0.8);
      const hold = { vehOf: v, pos: v.pos, dead: false };
      say(hold, 'road', true);
      if (R() < 0.6 && rv < 16) G.later(1.1, () => {
        if (v.driver !== 'npc' || v.hp <= 0 || v.speed > 3) return;
        const d = v.doorWorld(1);
        if (v.npcDriver) { (v.bodyNode || v.root).remove(v.npcDriver.root); v.npcDriver = null; }
        v.driver = null; v.mode = 'parked'; v.doorT.FL = 1; G.later(1.2, () => (v.doorT.FL = 0)); G.audio.doorOpen && G.audio.doorOpen();
        const gang = !!v.gang;
        const p = G.spawnPed(d.x, d.z, gang ? { colors: { shirt: 0x111111, pants: 0x161616, hair: 0x0a0a0a } } : {}); if (!p) return;
        p.temper = 'brave'; p.yaw = v.yaw + Math.PI / 2; say(p, 'road', true);
        if (gang) {   // çete arabası: iner ve silah çeker
          p.gang = true; p.armed = true; p.hp = 60;
          if (!p.rig && G.GunRig) { p.rig = new G.GunRig(G, p.h, ['pistol']); p.rig.set('pistol'); }
          p.state = 'fight'; p.target = G.player; p.fightT = 40; p.fireCd = 1.2;
        } else { p.armed = false; S.fight(p, G.player); }   // sıradan vatandaş: yalnız yumruk
      });
    },
    // ped durum makinesi (fight/surrender/watch/call). {sp, anim} döner ya da null
    pedState(p, dt) {
      const pl = G.player;
      if (p.clerk && G.arms && G.arms.clerkState) return G.arms.clerkState(p, dt);
      if (p.callLater > 0 && p.state === 'flee') { p.callLater -= dt; if (p.callLater <= 0 && p.pos.distanceTo(pl.pos) > 12) { p.state = 'call'; p.callT = 4; say(p, 'call', true); } }
      if (p.state === 'call') {
        p.callT -= dt; p.yaw += angDiff(p.yaw, Math.atan2(pl.pos.x - p.pos.x, pl.pos.z - p.pos.z)) * Math.min(1, dt * 2);
        if (p.callT <= 0) { p.state = 'flee'; p.fear = 5; if (pl.pos.distanceTo(p.pos) < 90 && (G.t - (G.gangFightT ?? -99) > 25 || Math.random() < 0.35)) { G.crime(1, 'ihbar', true); G.hud.toast('İHBAR', 'Bir vatandaş polisi aradı.', 'bad'); } }
        return { sp: 0, anim: 'Idle' };
      }
      if (p.state === 'surrender') {
        p.surT -= dt; p.yaw += angDiff(p.yaw, Math.atan2(pl.pos.x - p.pos.x, pl.pos.z - p.pos.z)) * Math.min(1, dt * 5);
        const still = pl.aimT > 0 && pl.gunOut && p.pos.distanceTo(pl.pos) < 14;
        if (still) p.surT = Math.max(p.surT, 0.6);
        if (p.surT <= 0) { p.state = 'flee'; p.fear = 8; if (R() < 0.5) p.callLater = 2 + R() * 2; }
        return { sp: 0, anim: 'Idle' };
      }
      if (p.state === 'watch') {
        p.watchT -= dt; const a = p.watchAt || pl.pos;
        p.yaw += angDiff(p.yaw, Math.atan2(a.x - p.pos.x, a.z - p.pos.z)) * Math.min(1, dt * 3);
        if (p.watchT <= 0) { p.state = 'walk'; p.block && p.snapToBlock(); }
        return { sp: 0, anim: 'Idle' };
      }
      if (p.state === 'fight') {
        const t = p.target; p.fightT -= dt;
        const tpos = t === pl ? (pl.vehicle ? pl.vehicle.pos : pl.pos) : t && t.pos;
        if (!t || (t.dead) || !tpos || (!p.gang && (p.fightT <= 0 || p.hp < 7 || p.pos.distanceTo(tpos) > 32 || (t === pl && pl.vehicle && pl.vehicle.speed > 6)))) {
          p.state = p.hp < 7 ? 'flee' : 'walk'; p.fear = 6; p.target = null; if (p.block) p.snapToBlock(); return null;
        }
        const dx = tpos.x - p.pos.x, dz = tpos.z - p.pos.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
        // silahlı vatandaş: menzildeyse ateş
        if (p.gang && t === pl && p.rig && d <= 2.2) {     // çok yakın: yumruğa geçip kafa/boynu bükme, geri çekilerek nişanda kal
          if (p.fa) p.fa.g = 0; p.yaw += angDiff(p.yaw, want) * Math.min(1, dt * 8);
          const bx = -dx / (d || 1), bz = -dz / (d || 1); p.pos.x += bx * 2 * dt; p.pos.z += bz * 2 * dt; G.world.collideCircle(p.pos, 0.35, 0);
          p.fireCd = (p.fireCd || 1) - dt; if (p.fireCd <= 0) S.npcFire(p, tpos, 0.7);
          return { sp: 0, anim: 'Aim' };
        }
        if (p.gang && t === pl && d < 40 && d > 2.2) {      // çete: siper al, siperden çıkıp seri ateş et, gerekirse yer değiştir
          if (p.fa) p.fa.g = 0;
          // pusu: çömelik bekle; yakına gelirse, ateş edersen ya da biri açarsa hepsi birden
          if (p.ambush) { if (d < 13 || p.shotAt || (G.ambushGo || 0) > G.t - 0.5) { if (!((G.ambushGo || 0) > G.t - 0.5)) { G.ambushGo = G.t; say(p, 'angry', true); } p.ambush = false; p.fireCd = 0.15 + R() * 0.4; } else { p.crouchWant = 1; p.yaw += angDiff(p.yaw, want) * Math.min(1, dt * 3); return { sp: 0, anim: 'Idle' }; } }
          if (p.role == null) { const k = (p.uid || Math.floor(R() * 99)) % 3; p.role = k === 0 ? 'flank' : k === 1 ? 'suppress' : 'rifle'; }
          // son kalan: kaçar (oyuncu kovalar). 70 m uzaklaşırsa kurtulur
          if (p.fleeLast) { const ax = p.pos.x - tpos.x, az = p.pos.z - tpos.z; p.crouchWant = 0; p.cover = null; p.steerTo(Math.atan2(ax, az), dt, 6);
            if (d > 70) { G.hud.toast && G.hud.toast('KAÇTI', 'Son adam karanlığa karıştı.', ''); p.hp = 0; G.removePed(p); return { sp: 0, anim: 'Idle' }; }
            if (d < 9 && p.fireCd <= 0 && R() < 0.02) S.npcFire(p, tpos, 0.4);   // dönüp körlemesine sıkar
            return { sp: 5.2, anim: 'Run' }; }
          // şarjör değiştirme: siperdeyse çömelir, açıktaysa diz çöker; ateş yok
          if (p.reloadT > 0) { p.reloadT -= dt; if (p.reloadT <= 0) p.mag = 10 + Math.floor(R() * 6); p.crouchWant = 1; p.yaw += angDiff(p.yaw, want) * Math.min(1, dt * 4); if (p.cover && p.cphase === 'peek') p.cphase = 'hide';
            return { sp: 0, anim: 'Idle' }; }
          // arkadaşı düşünce: kısa süre geri çekilme (oyuncudan uzağa koşu, sonra yeni siper)
          if (p.retreatT > 0) { p.retreatT -= dt; p.cover = null; p.crouchWant = 0; const ax = p.pos.x - tpos.x, az = p.pos.z - tpos.z; p.steerTo(Math.atan2(ax, az) + (p.strafe || 1) * 0.5, dt, 8); if (p.retreatT <= 0) p.coverT = 0; return { sp: 4.6, anim: 'Run' }; }
          // yandan dolanma: oyuncu siperde ve görünmüyorsa, görüş açısı olan yan noktaya koş
          if (p.role === 'flank' && !(p.cover && p.cover.flank) && (pl.crK || 0) > 0.5 && (p.flankCd || 0) < G.t && !G.lineOfSight(p.pos, tpos)) {
            p.flankCd = G.t + 9; const base = Math.atan2(p.pos.x - tpos.x, p.pos.z - tpos.z);
            for (const off of [1.3, -1.3, 1.9, -1.9]) { const a = base + off, rr = Math.min(12, Math.max(7, d * 0.8)), q = new THREE.Vector3(tpos.x + Math.sin(a) * rr, 0, tpos.z + Math.cos(a) * rr), q0 = q.clone();
              G.world.collideCircle(q, 0.4, 0); if (q.distanceTo(q0) > 0.1 || !G.lineOfSight(q, tpos)) continue;
              p.cover = { hide: q, peek: q.clone(), low: false, flank: true }; p.cphase = 'go'; p.cphT = 0; say(p, 'flank', true); break; }
          }
          const want2 = want; p.fireCd = (p.fireCd || 1) - dt; p.coverT = (p.coverT || 0) - dt;
          // siper ara (2.5–4 sn'de bir): oyuncudan görünmeyen, yanında görünen bir "kafa çıkarma" noktası olan yer
          if (!p.cover && p.coverT <= 0) { p.coverT = 2.5 + R() * 1.5; if (R() < 0.75) p.cover = S.findCover(p, tpos); if (p.cover) { p.cphase = 'go'; p.cphT = 0; } }
          if (p.cover) {
            const c = p.cover; if (c.via && c.via.length && p.cphase === 'go' && p.pos.distanceTo(c.via[0]) < 0.7) c.via.shift();
            const at = p.cphase === 'go' && c.via && c.via.length ? c.via[0] : p.cphase === 'peek' ? c.peek : c.hide, cx = at.x - p.pos.x, cz = at.z - p.pos.z, cd = Math.hypot(cx, cz);
            p.cphT += dt;
            // yolda takılma: 0,7 sn'de 0,4 m ilerleyemezse siperi bırak, bir süre açıkta ateş et, siper aramayı ertele (yerinde koşma yok)
            if (!p._cpLast || p.cphT < dt * 1.5) { p._cpLast = p.pos.clone(); p._cpLT = 0; }
            p._cpLT += dt; if (p._cpLT > 0.7) { if (p.pos.distanceTo(p._cpLast) < 0.4 && cd > 0.6) { if (c.car) p.badCover = { v: c.car, t: G.t + 8 }; p.cover = null; p.coverT = 4 + R() * 2; p.crouchWant = 0; p.ophase = 'shoot'; p.openT = 3 + R() * 2; return { sp: 0, anim: 'Aim' }; } p._cpLast.copy(p.pos); p._cpLT = 0; }
            if ((cd > 0.6 || (c.via && c.via.length)) && p.cphT < 4) {
              if (p.cphT >= 3.9) { p.cover = null; p.coverT = 4 + R() * 2; p.ophase = 'shoot'; p.openT = 3; } p.steerTo(Math.atan2(cx, cz), dt, 9); return { sp: Math.min(p.cphase === 'go' ? 4.6 : 2.2, cd * 3 + 0.8), anim: p.cphase === 'go' && cd > 1.2 ? 'Run' : 'Walk' }; }
            p.yaw += angDiff(p.yaw, want2) * Math.min(1, dt * 8);
            if (c.obj && (c.obj.dead || (c.obj.box.y1 < 0.7 && p.cphase !== 'go'))) { p.cover = null; p.coverT = 0.3; p.crouchWant = 0; say(p, 'angry'); return { sp: 0, anim: 'Aim' }; }   // siper parçalandı/alçaldı: yeni yer ara
            if (c.car && (c.car.speed > 2 || !G.vehicles.includes(c.car))) { p.cover = null; p.coverT = 0.2; p.crouchWant = 0; return { sp: 0, anim: 'Idle' }; }   // siper araba gitti
            if (p.cphase === 'go' || p.cphase === 'hide') {   // siperde: bekle (alçak siperde çömelik), şarjör değiştir
              if (p.cphase === 'go') { p.cphase = 'hide'; p.cphT = 0; p.hideFor = 1 + R() * 1.8; if (R() < 0.3) say(p, 'angry'); }
              p.crouchWant = c.low ? 1 : 0;
              if (p.cphT > p.hideFor) { p.cphase = 'peek'; p.cphT = 0; p.burstN = 0; p.fireCd = 0.35; }
              return { sp: 0, anim: 'Idle' };
            }
            p.crouchWant = 0;   // kafa çıkar: alçak siperde doğrul, duvar siperinde yana adım
            // kafa çıkar: bir-iki seri at, sonra geri çekil; oyuncu çok yaklaştıysa siperi bırak
            const los = G.lineOfSight(p.pos, tpos);
            if (p.fireCd <= 0 && (los || (p.role === 'suppress' && d < 32))) { if (!los && R() < 0.15) say(p, 'suppress'); S.npcFire(p, tpos, los ? 1 : 0.2); }   // baskı ateşi: görmese de siperine sıkar
            if (p.cphT > 2.2 + R() * 0.8) { p.cphase = 'hide'; p.cphT = 0; p.hideFor = 0.8 + R() * 1.6; if (R() < 0.25 || d < 6) { p.cover = null; p.coverT = 0.5; } }
            return { sp: 0, anim: 'Aim' };
          }
          // açıkta: ateş evresi (sabit dur ya da diz çök, kısa seriler) ↔ yer değiştirme evresi (silah aşağıda, yana/öne koşu)
          p.openT = (p.openT || 0) - dt;
          if (p.openT <= 0) {
            if (p.ophase === 'shoot') { p.ophase = 'dash'; p.openT = 0.7 + R() * 0.6; p.strafe = R() < 0.5 ? -1 : 1; p.dashFwd = d > 20 ? 0.7 : d < 8 ? -0.5 : (R() - 0.5) * 0.4; }
            else { p.ophase = 'shoot'; p.openT = 2.2 + R() * 2.2; p.kneel = d > 7 && R() < 0.55; p.fireCd = Math.max(p.fireCd, 0.3 + R() * 0.3); }
          }
          // ekip aralığı: başka bir çete üyesine 3 m'den yakınsa ondan uzaklaş (yan yana dizilmesinler)
          let sepX = 0, sepZ = 0; for (const o of G.peds) if (o !== p && o.gang && !o.dead) { const ox = p.pos.x - o.pos.x, oz = p.pos.z - o.pos.z, od = Math.hypot(ox, oz); if (od < 3 && od > 0.01) { sepX += ox / od * (3 - od); sepZ += oz / od * (3 - od); } }
          if (p.ophase === 'dash') {
            p.crouchWant = 0;
            const rx = Math.cos(want2) * p.strafe, rz = -Math.sin(want2) * p.strafe, fx = Math.sin(want2) * p.dashFwd, fz = Math.cos(want2) * p.dashFwd;
            const mx = rx + fx + sepX * 0.6, mz = rz + fz + sepZ * 0.6;
            p.steerTo(Math.atan2(mx, mz), dt, 10);
            return { sp: 4.4, anim: 'Run' };
          }
          p.crouchWant = p.kneel ? 1 : 0;
          p.yaw += angDiff(p.yaw, want2) * Math.min(1, dt * 7);
          if (sepX || sepZ) { p.pos.x += sepX * 1.2 * dt; p.pos.z += sepZ * 1.2 * dt; G.world.collideCircle(p.pos, 0.35, 0); }
          if (p.fireCd <= 0 && G.lineOfSight(p.pos, tpos)) S.npcFire(p, tpos, p.kneel ? 0.95 : 0.85);
          return { sp: 0, anim: 'Aim' };
        }
        if (p.armed && (p.gang || pl.gunOut || p.shotAt) && t === pl && d < 22 && d > 2.2) {   // sivil yumruk kavgasında silah çekmez
          if (p.fa) p.fa.g = 0;
          p.yaw += angDiff(p.yaw, want) * Math.min(1, dt * 6); p.fireCd = (p.fireCd || 1) - dt;
          if (p.fireCd <= 0 && G.lineOfSight(p.pos, tpos)) { p.burstN = 1; S.npcFire(p, tpos, 0.6); p.fireCd = 1.2 + R() * 1.4; }
          return { sp: d > 12 ? 2.5 : 0, anim: 'Aim' };
        }
        return S.brawl(p, t, tpos, d, want, dt);
      }
      return null;
    },
    // yumruk kavgası: gard, ayak oyunu (yana kayma, geri adım), seri vuruşlar (jab / kroşe / çapraz / gövde); hasar yumruk uzandığı anda
    brawl(p, t, tpos, d, want, dt) {
      const pl = G.player, inCar = t === pl && pl.vehicle;
      const reach = inCar ? 2.4 : 1.15;
      const fa = p.fa || (p.fa = { q: [], cur: null, g: 0, stepT: 0.3, sx: 0, back: 0, gap: 0, low: 0 });
      // gard pozu yalnız yakında: koşarak yaklaşırken gövde düz kalsın (eskiden 0.35 kalıyordu → koşarken yamuk)
      fa.g += ((d < 3.2 && !inCar ? 1 : d < 6 && !inCar ? 0.3 : 0) - fa.g) * Math.min(1, dt * 7);
      p.punchCd -= dt; fa.gap -= dt;
      if (d > reach + (fa.cur ? 0.7 : 0.3)) {
        fa.cur = null; fa.q.length = 0;
        p.steerTo(want, dt, 7); return { sp: d > 4 ? 5.2 : 1.9, anim: d > 4 ? 'Run' : 'Walk' };
      }
      p.yaw += angDiff(p.yaw, want) * Math.min(1, dt * (fa.cur ? 5 : 9));
      if (!fa.cur && !fa.q.length && p.punchCd <= 0) { fa.q = pick(COMBOS).slice(); fa.gap = 0; }
      if (!fa.cur && fa.q.length && fa.gap <= 0) {
        const k = fa.q.shift(); fa.cur = { k, t: 0, hit: false, body: STRIKES[k].low || R() < 0.18 };
        G.audio.swing && G.audio.swing(p.pos);
      }
      let sp = 0, anim = 'Idle';
      if (fa.cur) {
        const c = fa.cur, S0 = STRIKES[c.k]; c.t += dt;
        if (!c.hit && c.t >= S0.dur * S0.iu) { c.hit = true; S.landStrike(p, t, c, reach); }
        if (S0.lunge && c.t < S0.dur * S0.iu && d > 0.8) { sp = 1.4; anim = 'Walk'; }
        if (c.t >= S0.dur) {
          fa.cur = null; fa.gap = 0.03 + R() * 0.07;
          if (!fa.q.length) { p.punchCd = 0.55 + R() * 1.0; if (R() < 0.5) fa.back = 0.22 + R() * 0.15; }
        }
      } else {
        fa.stepT -= dt;
        if (fa.stepT <= 0) { fa.stepT = 0.3 + R() * 0.55; fa.sx = R() < 0.65 ? (R() < 0.5 ? -1 : 1) : 0; }
        if (fa.back > 0) { fa.back -= dt; sp = -1.6; anim = 'Walk'; }
        else if (d < 0.8) { sp = -1.1; anim = 'Walk'; }
        else if (d > reach - 0.05) { sp = 1.1; anim = 'Walk'; }
        if (fa.sx && !inCar) {
          const lx = Math.cos(p.yaw) * fa.sx, lz = -Math.sin(p.yaw) * fa.sx;
          p.pos.x += lx * 0.85 * dt; p.pos.z += lz * 0.85 * dt; G.world.collideCircle(p.pos, 0.35, 0);
        }
      }
      return { sp, anim };
    },
    // yumruğun isabet anı: mesafe ve yön tutuyorsa hasar, kafa savrulur, sendeler; yoksa ıska
    landStrike(p, t, c, reach) {
      const pl = G.player, S0 = STRIKES[c.k];
      const tp = t === pl ? (pl.vehicle ? pl.vehicle.pos : pl.pos) : t && t.pos;
      if (!tp || p.dead || p.stun > 0) return;
      const dx = tp.x - p.pos.x, dz = tp.z - p.pos.z, dd = Math.hypot(dx, dz) || 1;
      const facing = (Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz) / dd;
      if (dd > reach + 0.4 || facing < 0.55 || (t !== pl && t.dead)) return;
      const baton = p.cop && p._melee && p.batonObj && p.batonObj.visible;
      const dmg = (S0.dmg[0] + R() * (S0.dmg[1] - S0.dmg[0])) * (baton ? 1.5 : 1);
      if (t === pl) {
        if (pl.vehicle) { pl.vehicle.damage(1.5); G.audio.crash && G.audio.crash(0.15); G.shake(0.05); }
        else { pl.hurt(dmg); if (baton && G.audio.baton) G.audio.baton(); else G.audio.punch(); G.shake(0.05 + dmg * (baton ? 0.02 : 0.012)); G.hud.hitDir && G.hud.hitDir(p.pos); }
      } else {
        const fx = dx / dd, fz = dz / dd, rx = -fz, rz = fx, s = S0.hook ? (S0.hand === 'L' ? 1 : -1) : 0;
        const dir = new THREE.Vector3(fx * (S0.hook ? 0.45 : 1) + rx * s * 0.9, 0, fz * (S0.hook ? 0.45 : 1) + rz * s * 0.9).normalize();
        t.hit(dmg, p.pos, false, dir, p, 'fist');
        if (!t.dead) {
          if (t.flinch) t.flinch.k = c.body ? 0.3 : S0.hook ? 0.75 : c.k === 'cross' ? 0.62 : 0.42;
          t.stun = Math.max(t.stun || 0, S0.hook || c.k === 'cross' ? 0.42 : 0.2);
          if (t.fa) { t.fa.cur = null; t.fa.q.length = 0; if (t.state === 'fight') t.punchCd = Math.min(t.punchCd || 0, 0.3 + R() * 0.5); }
        }
        G.audio.punch(t.pos, S0.hook || c.k === 'cross' ? 1.2 : 0.8);
      }
      if (R() < 0.18) say(p, t === pl ? 'fightP' : 'angry');
    },
    // kavga pozu: gard, gövde/kalça dönüşü, yumruk kolu IK ile hedefe uzanır
    fightPose(p) {
      const fa0 = p.fa, h0 = p.h;
      // geçen karenin kavga dönüşü klip tarafından ezilmediyse geri al (gard kapandığında da)
      if (p._fpMem) for (const [b, m] of p._fpMem) if (b.quaternion.equals(m.w)) b.quaternion.copy(m.o);
      if (!fa0 || fa0.g < 0.02) { if (p._fpMem) p._fpMem.clear(); return; }
      const fa = fa0, h = h0;
      const up = h.bone('upperarm.R'), head = h.bone('head'); if (!up || !head) return;
      const pl = G.player, t = p.target, inCar = t === pl && pl.vehicle;
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), f = new THREE.Vector3(fx, 0, fz), r = new THREE.Vector3(-fz, 0, fx), side = new THREE.Vector3().crossVectors(UPV, f);
      p.root.updateMatrixWorld(true);
      const c = fa.cur, S0 = c && STRIKES[c.k], ext = c ? strikeExt(c) : 0, g = fa.g;
      const stunK = p.stun > 0 ? Math.min(1, p.stun * 3) : 0;
      if (p.stun > 0 && c) fa.cur = null;
      // birikme koruması: klip bu kemikleri bu kare yazmadıysa (geçen kare bizim yazdığımız değer duruyorsa) önce geri al
      const mem = p._fpMem || (p._fpMem = new Map()), FB = ['spine', 'chest', 'neck', 'head'].map((n) => h.bone(n)).filter(Boolean);
      for (const b of FB) { const m = mem.get(b) || { o: new THREE.Quaternion(), w: new THREE.Quaternion() }; m.o.copy(b.quaternion); mem.set(b, m); }
      p._fpSave = () => { for (const b of FB) mem.get(b).w.copy(b.quaternion); };
      const base = -0.22, sway = Math.sin(G.t * 3.1 + p.pos.x) * 0.05;
      const tw = (base + (S0 ? (S0.tw - base) * Math.max(0, ext) : 0) + sway + Math.sin(G.t * 21) * 0.12 * stunK) * g;
      const lean = (0.1 + (S0 ? S0.lean * Math.max(0, ext) : 0) - 0.12 * stunK) * g;
      turnBone(h.bone('spine'), UPV, tw * 0.4); turnBone(h.bone('chest'), UPV, tw * 0.45);
      turnBone(h.bone('spine'), side, lean * 0.4); turnBone(h.bone('chest'), side, lean * 0.6);
      turnBone(h.bone('neck'), UPV, -tw * 0.45); turnBone(head, UPV, -tw * 0.35);
      turnBone(h.bone('neck'), side, 0.08 * g);
      const H = head.getWorldPosition(new THREE.Vector3());
      let T = null;
      if (c) {
        const tp = t === pl ? (pl.vehicle ? pl.vehicle.pos : pl.pos) : t && t.pos;
        if (tp) {
          const hb = t !== pl && t.h && t.h.bone && t.h.bone('head');
          T = hb && !c.body ? hb.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(tp.x, (tp.y || 0) + (inCar ? 1.2 : c.body ? 1.12 : 1.52), tp.z);
          T.sub(f.clone().multiplyScalar(0.06));
        }
      }
      for (const sd of ['L', 'R']) {
        const s = sd === 'R' ? 1 : -1, hand = h.bone('hand.' + sd);
        if (!hand) continue;
        const guard = H.clone().addScaledVector(f, sd === 'L' ? 0.32 : 0.22).addScaledVector(r, s * (sd === 'L' ? 0.06 : 0.1)).addScaledVector(UPV, (sd === 'L' ? -0.07 : -0.11) - 0.22 * stunK);
        let tgt = guard, pole = new THREE.Vector3(0, -1, 0).addScaledVector(r, s * 0.3).addScaledVector(f, -0.15), hd = f.clone().addScaledVector(UPV, 0.2).addScaledVector(r, -s * 0.35).normalize();
        if (T && S0.hand === sd) {
          const e = Math.max(0, ext);
          let aim = T;
          if (S0.hook) {
            const a = Math.min(1, c.t / (S0.dur * S0.iu));
            aim = T.clone().addScaledVector(r, s * 0.42 * (1 - a)).addScaledVector(f, -0.22 * (1 - a));
            pole = r.clone().multiplyScalar(s).addScaledVector(UPV, 0.75);
          }
          tgt = guard.clone().lerp(aim, e);
          if (ext < 0) tgt.addScaledVector(f, ext * 0.6);
          hd = aim.clone().sub(tgt).normalize(); if (hd.lengthSq() < 0.5) hd.copy(f);
        }
        const cur = hand.getWorldPosition(new THREE.Vector3());
        solveArm(h.bone('upperarm.' + sd), h.bone('forearm.' + sd), hand, cur.lerp(tgt, g), pole, hd);
      }
      p._fpSave && p._fpSave();
    },
    // el kaldırma / telefon pozu (karışımdan sonra)
    pose(p) {
      if (p.clerk) { if (G.arms && G.arms.clerkPose) G.arms.clerkPose(p); return; }
      if (p.state === 'fight') return S.fightPose(p);
      if (p.state !== 'surrender' && p.state !== 'call') return;
      const h = p.h, up = h.bone('upperarm.R'); if (!up) return;
      const head = h.bone('head').getWorldPosition(new THREE.Vector3());
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = -fz, rz = fx;
      p.root.updateMatrixWorld(true);
      if (p.state === 'surrender') {
        for (const s of [1, -1]) {
          const side = s > 0 ? 'R' : 'L';
          const tgt = head.clone().add(new THREE.Vector3(rx * 0.24 * s + fx * 0.08, 0.2, rz * 0.24 * s + fz * 0.08));
          solveArm(h.bone('upperarm.' + side), h.bone('forearm.' + side), h.bone('hand.' + side), tgt, new THREE.Vector3(rx * s, -0.6, rz * s), null);
        }
      } else {
        const tgt = head.clone().add(new THREE.Vector3(rx * 0.1 + fx * 0.04, -0.03, rz * 0.1 + fz * 0.04));
        solveArm(h.bone('upperarm.R'), h.bone('forearm.R'), h.bone('hand.R'), tgt, new THREE.Vector3(rx, -1, rz), null);
      }
    },
    update(dt) {
      // can yenilenmesi: 5 sn hasar almazsan can yavaşça %65'e kadar toparlanır (adrenalin)
      { const pl = G.player; if (pl && !pl.dead && pl.hp > 0 && pl.hp < 65 && performance.now() / 1000 - (pl._hurtT || 0) > 5) pl.hp = Math.min(65, pl.hp + 4 * dt); }
      G.chaos = Math.max(0, G.chaos - dt * (G.chaos > 60 ? 2 : 1.1));
      const lvl = G.chaos;
      meter.style.opacity = lvl > 4 ? 1 : 0; meter.style.display = lvl > 4 ? 'block' : 'none';
      meter.firstChild.textContent = 'SOKAK: ' + (lvl > 70 ? 'KAOS' : lvl > 40 ? 'PANİK' : lvl > 15 ? 'GERGİN' : 'TEDİRGİN');
      meter.lastChild.style.width = lvl.toFixed(0) + '%';
      bubblesUpdate(dt);
      const pl = G.player;
      // silah doğrultma
      S._aimT = (S._aimT || 0) - dt;
      if (S._aimT <= 0) {
        S._aimT = 0.25;
        if (pl.aimT > 0 && pl.gunOut && !pl.vehicle) for (const p of G.peds) {
          if (p.dead || p.gang || p.clerk || p.state === 'fight' && p.armed) continue;
          const d = p.pos.distanceTo(pl.pos); if (d > 12) continue;
          if (Math.abs(angDiff(pl.yaw, Math.atan2(p.pos.x - pl.pos.x, p.pos.z - pl.pos.z))) > 0.3) continue;
          if (p.cop) { if (G.wanted === 0) G.crime(1, 'polise silah doğrultma', true); continue; }
          S.surrender(p);
        }
      }
      // kaosta sokak kavgası çıkar
      S._fightT = (S._fightT || 4) - dt;
      if (S._fightT <= 0) {
        S._fightT = 5 + R() * 5;
        if (lvl > 30 || R() < 0.06) {
          const pp = pl.vehicle ? pl.vehicle.pos : pl.pos;
          const cand = G.peds.filter((p) => !p.dead && !p.cop && p.state === 'walk' && p.pos.distanceTo(pp) < 45);
          const a = cand.find((p) => p.temper === 'brave');
          if (a) {
            const b = cand.filter((p) => p !== a && p.pos.distanceTo(a.pos) < 12).sort((x, y) => x.pos.distanceTo(a.pos) - y.pos.distanceTo(a.pos))[0];
            if (b) { S.fight(a, b); S.fight(b, a); say(a, 'fightP', true); S.event(a.pos, 'fist', a); }
          }
        }
        // kaos yüksekse trafik kaçar
        if (lvl > 55) for (const v of G.vehicles) if (v.driver === 'npc' && v.mode === 'traffic' && v.pos.distanceTo(pl.pos) < 40 && R() < 0.4) { v.mode = 'flee'; v.fleeTarget = v.pos.clone().add(v.pos.clone().sub(pl.pos).setY(0).normalize().multiplyScalar(200)); G.audio.horn && G.audio.horn(v.pos, 0.6); }
      }
    },
  };
  return S;
}
