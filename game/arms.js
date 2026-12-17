// Silah edinme: haritadaki gizli silah noktaları, ölenlerden düşen silahlar (E ile al), av & silah bayii menüsü.
import * as THREE from 'three';
import { makePistol, makeShotgun, makeTaser, makeSMG, makeRifle, solveArm } from './weapons.js';
import { angDiff } from './util.js';

const R = Math.random;
export const ITEMS = {
  pistol: { label: '9 mm TABANCA', make: makePistol, give: (P, n) => { const had = P.owned.pistol; P.owned.pistol = true; n = Math.max(n || 0, 90); P.ammo += n; return had ? `+${n} mermi (5 şarjör)` : 'Tabanca envanterde (3) · 45 mermi (5 şarjör)'; } },
  shotgun: { label: 'POMPALI TÜFEK', make: makeShotgun, give: (P, n) => { const had = P.owned.shotgun; P.owned.shotgun = true; n = Math.max(n || 0, 40); P.shells += n; return had ? `+${n} fişek (5 dolum)` : 'Pompalı envanterde (4) · 18 fişek'; } },
  smg: { label: 'HAFİF MAKİNELİ', make: makeSMG, give: (P, n) => { const had = P.owned.smg; P.owned.smg = true; n = Math.max(n || 0, 200); P.ammo += n; return had ? `+${n} mermi (5 şarjör)` : 'Hafif makineli envanterde (5) · 90 mermi (5 şarjör)'; } },
  rifle: { label: 'PİYADE TÜFEĞİ', make: makeRifle, give: (P, n) => { const had = P.owned.rifle; P.owned.rifle = true; n = Math.max(n || 0, 175); P.rifleAmmo += n; return had ? `+${n} tüfek mermisi (5 şarjör)` : 'Piyade tüfeği envanterde (6) · 90 mermi (5 şarjör)'; } },
  rammo: { label: '7.62 ŞARJÖR', make: null, give: (P, n) => { P.rifleAmmo += n || 70; return `+${n || 70} tüfek mermisi`; } },
  ammo: { label: '9 mm ŞARJÖR', make: null, give: (P, n) => { P.ammo += n || 60; return `+${n || 60} mermi`; } },
  shells: { label: 'AV FİŞEĞİ', make: null, give: (P, n) => { P.shells += n || 20; return `+${n || 20} fişek`; } },
};
const SHOP_MENU = [
  { k: 'pistol', price: 350, n: 15, name: 'Tabanca' }, { k: 'shotgun', price: 800, n: 8, name: 'Pompalı' },
  { k: 'ammo', price: 60, n: 24, name: '9 mm (24)' }, { k: 'shells', price: 70, n: 10, name: 'Fişek (10)' },
  { k: 'smg', price: 1600, n: 30, name: 'Hafif makineli' }, { k: 'rifle', price: 2800, n: 30, name: 'Piyade tüfeği' }, { k: 'rammo', price: 140, n: 30, name: '7.62 (30)' },
];
const SPOT_NAMES = [['Liman konteynerleri', 'konteyner'], ['Arka sokak çöplüğü', 'cop'], ['Yarım kalan inşaat', 'insaat'], ['Köprü altı', 'cop'], ['Eski oto sanayi', 'konteyner'], ['Sahil kayıkhanesi', 'insaat'], ['Terk edilmiş otopark', 'cop'], ['Pazar yeri arkası', 'konteyner']];

// sokak itibarı: Tetikçi (60+) %20, Pendik Baronu (80+) %35 indirim
let _G = null;
const disc = () => (_G && _G.rep ? (_G.rep.street >= 80 ? 0.35 : _G.rep.street >= 60 ? 0.2 : 0) : 0);
const price = (o) => Math.round(o.price * (1 - disc()));
export function createArms(G) {
  _G = G;
  const W = G.world, list = [];
  const ring = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.1, 0.2), transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false });
  const ringG = new THREE.RingGeometry(0.42, 0.5, 32).rotateX(-Math.PI / 2);
  const boxM = new THREE.MeshStandardMaterial({ color: 0x2b3a2a, roughness: 0.7, metalness: 0.3 }), ammoM = new THREE.MeshStandardMaterial({ color: 0x6b5a2a, roughness: 0.6 });
  function itemMesh(kind) {
    const g = new THREE.Group();
    if (ITEMS[kind].make) { const m = ITEMS[kind].make(); m.scale.setScalar(kind === 'shotgun' || kind === 'smg' || kind === 'rifle' ? 1 : 1.6); m.rotation.set(0, R() * 6, Math.PI / 2); m.position.y = 0.06; g.add(m); }
    else { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.14), ammoM); b.position.y = 0.07; g.add(b); }
    const r = new THREE.Mesh(ringG, ring); r.position.y = 0.02; g.add(r);
    return g;
  }
  function drop(kind, x, z, n, ttl = 90) {
    const m = itemMesh(kind); m.position.set(x, 0, z); G.scene.add(m);
    const it = { kind, n, m, pos: m.position, ttl, label: ITEMS[kind].label }; list.push(it); return it;
  }
  // sabit silah noktaları (bloklar arasında, deterministik)
  const spots = [];
  const blocks = W.blocks.filter((b) => (b.x1 - b.x0) > 20);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < SPOT_NAMES.length && blocks.length; i++) {
    const b = blocks[Math.floor(rnd() * blocks.length)];
    let x = b.x0 + 2 + rnd() * (b.x1 - b.x0 - 4), z = b.z1 + 1.6;
    if (SPOT_NAMES[i][0] === 'Köprü altı' && W.BRIDGE) { x = W.BRIDGE.x; z = W.BRIDGE.spot.z + 0.6; }   // gerçek köprünün altında
    const pt = new THREE.Vector3(x, 0, z); if (W.collideCircle(pt.clone(), 0.6, 0) || W.roadDist(x, z) < 1.2 || W.roadDist(x - 3, z) < 1.5 || Math.hypot(x - 65, z + 45) < 60) continue;
    const [name, prop] = SPOT_NAMES[i];
    const g = new THREE.Group(); g.position.set(x, 0, z); G.scene.add(g);
    if (prop === 'konteyner') { const c = new THREE.Mesh(new THREE.BoxGeometry(6, 2.5, 2.4), new THREE.MeshStandardMaterial({ color: [0x8a2a1a, 0x1f4f7a, 0x2f6a3a][i % 3], roughness: 0.6, metalness: 0.4 })); c.position.set(-4.2, 1.25, -0.2); c.castShadow = true; g.add(c); W.addBox(x - 7.2, x - 1.2, z - 1.4, z + 1.0, 2.5, 0, 'prop'); }
    if (prop === 'cop') { const c = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.1), new THREE.MeshStandardMaterial({ color: 0x2f4a33, roughness: 0.7, metalness: 0.3 })); c.position.set(-1.5, 0.6, 0); c.castShadow = true; g.add(c); W.addBox(x - 2.4, x - 0.6, z - 0.55, z + 0.55, 1.2, 0, 'prop'); }
    if (prop === 'insaat') { for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 1.0), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.9 })); p.position.set(-1.6, 0.07 + k * 0.15, 0); g.add(p); } const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.6, 12), new THREE.MeshStandardMaterial({ color: 0xff6a00, emissive: 0x401800 })); cone.position.set(1.3, 0.3, 0.6); g.add(cone); }
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.5), boxM); crate.position.y = 0.2; crate.castShadow = true; g.add(crate);
    const kind = ['pistol', 'shotgun', 'pistol', 'ammo', 'shotgun', 'pistol', 'shells', 'pistol'][i];
    const it = drop(kind, x, z + 0.0, kind === 'pistol' ? 15 : kind === 'shotgun' ? 8 : 0, Infinity); it.m.position.y = 0.4; it.spot = { name, x, z, kind, respawn: 0 };
    spots.push(it.spot);
  }
  G.weaponSpots = spots;
  let menuOn = false;

  /* ---------- silahçı: tezgâh arkasında silahlı satıcı, soygun ---------- */
  const UP = new THREE.Vector3(0, 1, 0);
  const cashM = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.85 }), bandM = new THREE.MeshStandardMaterial({ color: 0xd8cfa8, roughness: 0.8 });
  function cashMesh() {
    const g = new THREE.Group();
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.075), cashM); g.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.053, 0.078), bandM); g.add(b);
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.07), cashM); c.position.set(0.01, 0.04, 0.005); c.rotation.y = 0.25; g.add(c);
    g.visible = false; g.traverse((o) => { o.castShadow = true; }); G.scene.add(g); return g;
  }
  const CL = {
    idle: ['Hoş geldin abi, ne lazım?', 'Ruhsatın var mı? Neyse, boş ver…', 'Bakmak serbest, dokunmak yasak.'],
    hands: ['Tamam tamam! Al paranı, ateş etme!', 'Sakin ol! Kasa senin!', 'Yapma abi, çoluk çocuk var!'],
    give: ['Al, al! Hepsi bu!', 'Al işte, git hadi!'],
    empty: ['Kasa boş! Az önce soydular!', 'Kasada para yok abi, yemin ederim!'],
    draw: ['Şimdi gör sen!', 'Benim dükkânımda ha?!', 'Al bakalım paranı!', 'Kimse benim kasama dokunamaz!'],
    hostile: ['Defol dükkânımdan!', 'Ateş ediyorum!', 'Çık dışarı!'],
  };
  const pickL = (a) => a[Math.floor(R() * a.length)];
  const talk = (p, k, force = true) => { if (G.street && G.street.say) G.street.say(p, k === 'draw' || k === 'hostile' ? 'angry' : k === 'idle' ? 'watch' : 'scared', force, pickL(CL[k])); };
  const gunShops = () => ((G.shops && G.shops.list) || []).filter((s) => s.T.gun);
  function keeperSpawn(s) {
    const hx = (s.x0 + s.x1) / 2, hz = s.z0 + 1.4;
    const p = G.spawnPed(hx, hz, { colors: { skin: 0xc68e62, shirt: 0x3b3f2a, pants: 0x22252b, shoes: 0x151515, hair: 0x1b1410 } });
    if (!p) return null;
    p.clerk = true; p.mission = true; p.temper = 'brave'; p.armed = true; p.hp = 45; p.yaw = 0; p.state = 'clerk'; p.shop = s;
    if (G.GunRig) { p.rig = new G.GunRig(G, p.h, ['pistol']); p.rig.set(null); }
    const k = { p, s, cs: 'idle', t: 0, lost: 0, draw: 0, home: new THREE.Vector3(hx, 0, hz), lean: new THREE.Vector3(hx, 0, s.z0 + 1.82), cash: cashMesh(), calm: 0 };
    p.keeper = k; s._keeper = k;
    if (s.clerk) s.clerk.root.visible = false;
    if ((s.hostileUntil || 0) > G.t) toHostile(k, 0.5);
    return k;
  }
  function keeperRemove(s) {
    const k = s._keeper; if (!k) return;
    if (G.peds.includes(k.p)) G.removePed(k.p);
    G.scene.remove(k.cash); s._keeper = null;
    if (s.clerk) s.clerk.root.visible = !((s.closedUntil || 0) > G.t);
  }
  function toHostile(k, delay = 0.7) {
    if (k.cs === 'hostile' || k.p.dead) return;
    k.cs = 'hostile'; k.t = 0; k.draw = -delay; k.calm = 0; k.cash.visible = false; k.p.fireCd = 0.35 + R() * 0.3; k.p.burstN = 0;
    k.s.hostileUntil = G.t + 120;
  }
  function aimedAt(p) {
    const pl = G.player;
    if (!pl.gunOut || !(pl.aimT > 0) || pl.vehicle || pl.dead) return false;
    if (p.pos.distanceTo(pl.pos) > 6) return false;
    return Math.cos(angDiff(pl.camYaw ?? pl.yaw, Math.atan2(p.pos.x - pl.pos.x, p.pos.z - pl.pos.z))) > 0.93;
  }
  function takeCash(k) {
    const amt = 800 + Math.floor(R() * 12) * 100;
    G.money += amt; G.audio.money && G.audio.money();
    G.hud.toast('SİLAHLI SOYGUN', `Kasadan ₺${amt} aldın. Şimdi toz ol!`, 'good');
    k.s.robbedUntil = G.t + 300; k.cash.visible = false; k.cs = 'after'; k.t = 0; k.lost = 0;
  }
  const _v = new THREE.Vector3();
  function keepersUpdate(dt) {
    const pl = G.player, pp = pl.vehicle ? pl.vehicle.pos : pl.pos;
    for (const s of gunShops()) {
      const k = s._keeper, cx = (s.x0 + s.x1) / 2, cz = s.z0 + 1.4, d = Math.hypot(pp.x - cx, pp.z - cz);
      if (!k) { if (d < 30 && !((s.closedUntil || 0) > G.t)) keeperSpawn(s); else if (s.clerk && !s.clerk.root.visible && !((s.closedUntil || 0) > G.t)) s.clerk.root.visible = true; continue; }
      if (!G.peds.includes(k.p)) { s._keeper = null; G.scene.remove(k.cash); if (s.clerk) s.clerk.root.visible = true; continue; }
      if (k.p.dead && !k.deadMark) { k.deadMark = true; k.cash.visible = false; s.closedUntil = G.t + 300; s.hostileUntil = 0; }
      if (d > 70) keeperRemove(s);
    }
  }
  const A = {
    drop, list,
    // silahçının durum makinesi (street.pedState içinden çağrılır): {sp, anim}
    clerkState(p, dt) {
      const k = p.keeper, s = p.shop, pl = G.player; if (!k) return { sp: 0, anim: 'Idle' };
      const pp = pl.vehicle ? pl.vehicle.pos : pl.pos, d = p.pos.distanceTo(pp), want = Math.atan2(pp.x - p.pos.x, pp.z - p.pos.z);
      const inShop = s.contains(pl.pos) && !pl.vehicle, aimed = aimedAt(p);
      k.t += dt;
      const face = (rate) => { p.yaw += angDiff(p.yaw, inShop || k.cs === 'hostile' ? want : 0) * Math.min(1, dt * rate); };
      const goTo = (v, sp = 1.2) => { _v.set(v.x - p.pos.x, 0, v.z - p.pos.z); const l = _v.length(); if (l > 0.03) p.pos.addScaledVector(_v, Math.min(1, sp * dt / l)); };
      if (k.cs === 'idle') {
        face(3); goTo(k.home);
        if (inShop && !k.greeted && d < 7) { k.greeted = true; talk(p, 'idle', false); }
        if (!inShop) k.greeted = false;
        if (aimed) { k.cs = 'hands'; k.t = 0; k.lost = 0; k.emptySaid = false; talk(p, 'hands'); G.hud.toast('SİLAHÇI', '"Tamam tamam! Al paranı, ateş etme!"', 'bad'); G.audio.scream && G.audio.scream(p.pos); }
        return { sp: 0, anim: 'Idle' };
      }
      if (k.cs === 'hands' || k.cs === 'give' || k.cs === 'after') {
        face(6);
        if (aimed) k.lost = 0; else k.lost += dt;
        const robbed = (s.robbedUntil || 0) > G.t;
        if (k.cs === 'hands') {
          goTo(k.home);
          if (aimed && k.t > 1.2 && robbed && !k.emptySaid) { k.emptySaid = true; talk(p, 'empty'); G.hud.toast('SİLAHÇI', '"Kasa boş!" Bu dükkân daha yeni soyuldu.', 'bad'); }
          if (aimed && k.t > 2.4 && !robbed) { k.cs = 'give'; k.t = 0; k.cash.visible = true; talk(p, 'give'); G.crime(2, 'silahlı soygun'); }
          if (k.lost > 1.1) { if (R() < 0.4) { talk(p, 'draw'); toHostile(k, 0.6); } else { k.cs = 'after'; k.t = 0; k.lost = 1.2; } }
        } else if (k.cs === 'give') {
          goTo(k.lean, 1.4);
          const hb = p.h.bone('hand.R'), hp = hb ? hb.getWorldPosition(_v.clone()) : p.pos;
          if (Math.hypot(pl.pos.x - hp.x, pl.pos.z - hp.z) < 1.05 && !pl.vehicle) takeCash(k);
          else if (k.lost > 4) { k.cash.visible = false; if (R() < 0.4) { talk(p, 'draw'); toHostile(k, 0.6); } else { k.cs = 'after'; k.t = 0; } }
        } else {
          goTo(k.home);
          if (k.lost > 0.9 && !k.decided) {
            k.decided = true;
            if (R() < 0.4) { talk(p, 'draw'); toHostile(k, 0.75); return { sp: 0, anim: 'Idle' }; }
          }
          if (aimed) k.decided = false;
          if (k.lost > 4 && !k.called) { k.called = true; G.crime(1, 'ihbar: silahçı', true); G.hud.toast('İHBAR', 'Silahçı tezgâhın altındaki düğmeye bastı. Polis yolda!', 'bad'); }
          if (k.lost > 9) { k.cs = 'idle'; k.t = 0; k.decided = false; }
        }
        return { sp: 0, anim: 'Idle' };
      }
      if (k.cs === 'hostile') {
        face(8); goTo(k.home);
        k.draw += dt;
        if (k.draw < 0) return { sp: 0, anim: 'Idle' };
        if (p.rig && !p.rig.kind) { p.rig.set('pistol'); G.audio.reload && G.audio.reload(); if (!k.saidDraw) { k.saidDraw = true; talk(p, 'hostile'); } }
        if (d > 32 || !G.lineOfSight(p.pos, pp)) k.calm += dt; else k.calm = 0;
        if (k.calm > 15 && !inShop) { k.cs = 'idle'; k.t = 0; k.saidDraw = false; if (p.rig) p.rig.set(null); return { sp: 0, anim: 'Idle' }; }
        p.fireCd = (p.fireCd || 1) - dt;
        if (k.draw > 0.35 && d < 28 && p.fireCd <= 0 && !pl.dead && G.lineOfSight(p.pos, pp)) { G.npcShot && G.npcShot(p.pos); G.street.npcFire(p, pp, inShop ? 1.05 : 0.8); }
        return { sp: 0, anim: 'Aim' };
      }
      return { sp: 0, anim: 'Idle' };
    },
    // silahçı pozu (karışımdan sonra): eller havada / para uzatma / tezgâh altına uzanma
    clerkPose(p) {
      const k = p.keeper, h = p.h; if (!k) return;
      const up = h.bone('upperarm.R'), head = h.bone('head'); if (!up || !head) return;
      p.root.updateMatrixWorld(true);
      const H = head.getWorldPosition(new THREE.Vector3());
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), f = new THREE.Vector3(fx, 0, fz), r = new THREE.Vector3(-fz, 0, fx);
      const arm = (sd, tgt, pole, hd = null) => solveArm(h.bone('upperarm.' + sd), h.bone('forearm.' + sd), h.bone('hand.' + sd), tgt, pole, hd);
      const pl = G.player;
      if (k.cs === 'hands' || k.cs === 'after') {
        const lift = k.cs === 'after' ? Math.max(0.35, 1 - Math.max(0, k.lost - 0.5) * 0.25) : Math.min(1, k.t * 4);
        const shake = Math.sin(G.t * 31) * 0.012;
        for (const sd of ['R', 'L']) { const s = sd === 'R' ? 1 : -1;
          const tgt = H.clone().addScaledVector(r, 0.25 * s).addScaledVector(f, 0.1).addScaledVector(UP, -0.35 + 0.55 * lift + shake);
          arm(sd, tgt, new THREE.Vector3(r.x * s, -0.6, r.z * s), UP); }
      } else if (k.cs === 'give') {
        const e = Math.min(1, k.t * 2.2);
        const toP = new THREE.Vector3(pl.pos.x - p.pos.x, 0, pl.pos.z - p.pos.z).normalize();
        const tgtR = H.clone().addScaledVector(UP, -0.42).addScaledVector(r, 0.18 * (1 - e)).addScaledVector(toP, 0.25 + 0.4 * e);
        arm('R', tgtR, new THREE.Vector3(r.x, -1, r.z), toP);
        arm('L', H.clone().addScaledVector(r, -0.24).addScaledVector(f, 0.12).addScaledVector(UP, 0.12), new THREE.Vector3(-r.x, -0.6, -r.z), UP);
        const hb = h.bone('hand.R');
        if (hb && k.cash.visible) { hb.getWorldPosition(k.cash.position); k.cash.position.addScaledVector(toP, 0.06); k.cash.rotation.set(0, p.yaw + Math.PI / 2, 0); }
      } else if (k.cs === 'hostile' && k.draw < 0.15) {
        const tgt = p.pos.clone().addScaledVector(f, 0.42).addScaledVector(r, 0.12).setY(0.82);
        arm('R', tgt, new THREE.Vector3(r.x, -0.3, r.z).addScaledVector(f, -0.6), f);
      }
    },
    // dükkânın içinde/yakınında silah sesi ya da ölüm: satıcı silah çeker
    clerkEvent(pos, kind, src) {
      if (kind !== 'gun' && kind !== 'kill' && kind !== 'boom') return;
      for (const s of gunShops()) {
        const k = s._keeper; if (!k || k.p.dead || k.p === src || k.cs === 'hostile') continue;
        const near = s.contains(pos) || (kind !== 'gun' && Math.hypot(pos.x - (s.x0 + s.x1) / 2, pos.z - (s.z0 + s.z1) / 2) < 10);
        if (!near) continue;
        talk(k.p, 'draw'); toHostile(k, kind === 'gun' ? 0.45 : 0.7);
        G.crime(1, kind === 'kill' ? 'silahçıda cinayet' : 'dükkânda ateş', true);
      }
    },
    clerkHurt(p, attacker, byPlayer) {
      const k = p.keeper; if (!k || p.dead) return;
      if (byPlayer || attacker === G.player) { if (k.cs !== 'hostile') talk(p, 'draw'); toHostile(k, 0.35); }
    },
    // öldürülen kişinin silahı yere düşer
    onDeath(p) {
      if (p.cop) drop(R() < 0.8 ? 'pistol' : 'shotgun', p.pos.x + 0.4, p.pos.z + 0.3, p.cop ? 12 : 8);
      else if (p.armed) drop('pistol', p.pos.x + 0.4, p.pos.z, 9);
      else if (R() < 0.08) drop('ammo', p.pos.x + 0.3, p.pos.z, 12);
    },
    get menuOn() { return menuOn; },
    // dükkân menüsü / yerden alma istemi; prompt döner
    interact(P, I) {
      menuOn = false;
      if (P.vehicle || P.dead) return null;
      const S = G.shop;
      const K = S && S.T.gun ? S._keeper : null;
      if (K && K.cs === 'give' && K.cash.visible && !K.p.dead && P.pos.distanceTo(S.counter) < 2.8) {
        if (I.pressed('KeyE') || I.tbPressed('act')) { takeCash(K); return null; }
        return '<b>E</b> Uzatılan parayı al';
      }
      const shut = S && S.T.gun && ((K && K.p.dead) || (S.closedUntil || 0) > G.t);
      if (S && S.T.gun && K && !shut && K.cs !== 'idle' && P.pos.distanceTo(S.counter) < 2.6) return K.cs === 'hostile' ? '<b>SİLAHÇI ATEŞ EDİYOR!</b> Siper al ya da kaç' : null;
      if (S && S.T.gun && !shut && P.pos.distanceTo(S.counter) < 2.6) {
        menuOn = true;
        for (let i = 0; i < SHOP_MENU.length; i++) if (I.pressed('Digit' + (i + 1)) || I.pressed('Numpad' + (i + 1))) {
          const o = { ...SHOP_MENU[i], price: price(SHOP_MENU[i]) };
          if (G.money < o.price) { G.audio.fail(); G.hud.toast(S.T.name, 'Paran yetmiyor doktor.', 'bad'); }
          else { G.money -= o.price; G.audio.money(); G.audio.reload(); const msg = ITEMS[o.k].give(P, o.n); G.hud.toast(S.T.name, `${o.name} alındı · ${msg}`, 'good'); G.hud.weapon(); if (ITEMS[o.k].make) G.hud.toast('RUHSAT', 'Ruhsat masası kapalıydı… satıcı göz kırptı.', ''); }
        }
        return (disc() ? `<span style="color:#ff9a1a">☠ Sokak itibarı −%${Math.round(disc() * 100)}</span> · ` : '') + SHOP_MENU.map((o, i) => `<b>${i + 1}</b> ${o.name} ₺${price(o)}`).join(' · ');
      }
      let best = null, bd = 1.6;
      for (const it of list) if (it.m.visible) { const d = Math.hypot(it.pos.x - P.pos.x, it.pos.z - P.pos.z); if (d < bd) { bd = d; best = it; } }
      if (!best) return null;
      if (I.pressed('KeyE') || I.tbPressed('act')) {
        const msg = ITEMS[best.kind].give(P, best.n); G.audio.pickup(); G.audio.reload(); G.hud.weapon();
        G.hud.toast(best.spot ? best.spot.name.toUpperCase() : 'YERDEN ALDIN', `${best.label} · ${msg}`, 'good');
        if (best.spot) { best.m.visible = false; best.spot.respawn = 150; }
        else { G.scene.remove(best.m); list.splice(list.indexOf(best), 1); }
        if (best.kind === 'pistol' && P.weapon === 0) P.setWeapon('pistol'); if (best.kind === 'shotgun') P.setWeapon('shotgun');
        return null;
      }
      return `<b>E</b> ${best.label} al`;
    },
    update(dt) {
      keepersUpdate(dt);
      for (let i = list.length - 1; i >= 0; i--) {
        const it = list[i];
        if (it.spot) { if (!it.m.visible) { it.spot.respawn -= dt; if (it.spot.respawn <= 0) it.m.visible = true; } it.m.children[0].rotation.y += dt * 0.8; continue; }
        it.ttl -= dt; if (it.ttl <= 0) { G.scene.remove(it.m); list.splice(i, 1); }
      }
    },
  };
  return A;
}
