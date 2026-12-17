// Çete bölgeleri: Liman Çetesi'nin (Kaptan) semtlerini Kartal adına ele geçir, haraç topla, karşı saldırıları püskürt.
import * as THREE from 'three';
import { GunRig } from './weapons.js';
import { makeMarker } from './missions.js';

const TURFS = [
  ['ESENLER', 190, -60], ['GÜLLÜ BAĞLAR', 250, -300], ['PENDİK ÇARŞI', 190, 300],
  ['GÖZDAĞI', -250, -300], ['BATI SAHİL', -190, 300], ['PENDİK MERKEZ', 60, 190],
];
const LIMAN = { skin: 0xc89070, shirt: 0x2f6a3a, pants: 0x1b2a1e, shoes: 0x0e0e0e, hair: 0x111111 };

export function createTurf(G) {
  const W = G.world, v = new THREE.Vector3();
  // her bölge için boş bir buluşma noktası (sarmal arama)
  const free = (x, z) => {
    for (let r = 0; r < 60; r += 3) for (let a = 0; a < 6.28; a += 0.5) {
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; v.set(px, 0, pz);
      if (!W.collideCircle(v, 3) && Math.abs(v.x - px) < 0.01 && W.roadDist(px, pz) > 3.5) return new THREE.Vector3(px, 0, pz);
    }
    return new THREE.Vector3(x, 0, z);
  };
  const list = TURFS.map(([name, x, z]) => ({ name, pos: free(x, z), owner: 'liman', guards: null, marker: null, attack: 0 }));
  const mark = (t) => { if (t.marker) t.marker.remove(); t.marker = makeMarker(G, t.pos, t.owner === 'liman' ? '#3bff7a' : '#ff9a1a', 2.6, t.name); };
  list.forEach(mark);

  function spawn(t, n, hostile) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28, q = t.pos.clone().add(new THREE.Vector3(Math.cos(a) * 3.5, 0, Math.sin(a) * 3.5));
      W.collideCircle(q, 0.5, 0);
      const p = G.spawnPed(q.x, q.z, { colors: LIMAN }); if (!p) continue;
      p.gang = true; p.armed = true; p.temper = 'brave'; p.hp = 60; p.block = null; p.reviveable = false; p.turf = t; p.mission = true;
      if (!p.rig) { p.rig = new GunRig(G, p.h, [i % 3 === 2 ? 'smg' : 'pistol']); p.rig.set(i % 3 === 2 ? 'smg' : 'pistol'); }
      if (hostile) { p.state = 'fight'; p.target = G.player; p.fightT = 1e9; p.fireCd = 1 + Math.random() * 1.5; }
      else { p.state = 'watch'; p.target = null; p.watchT = 1e9; p.watchAt = q.clone().add(q.clone().sub(t.pos).setY(0).normalize().multiplyScalar(10)); }   // bölgeyi dışarı bakarak gözetle (takılıp kalan 'walk' yok)
      out.push(p);
    }
    return out;
  }
  const clear = (t) => { for (const p of t.guards || []) if (!p.dead && G.peds.includes(p)) G.removePed(p); t.guards = null; };
  const owned = () => list.filter((t) => t.owner === 'kartal').length;

  let incomeT = 120, attackT = 360 + Math.random() * 180;
  return {
    list, owned,
    update(dt) {
      const P = G.player, pp = P.vehicle ? P.vehicle.pos : P.pos;
      const busy = G.modal || G.clinicOpen || (G.missions && G.missions.active);
      for (const t of list) {
        const d = pp.distanceTo(t.pos);
        if (t.owner === 'liman' || t.attack > 0) {
          if (!t.guards && d < 70 && !busy) {
            t.guards = spawn(t, t.attack > 0 ? 4 : 3 + Math.min(2, owned()), t.attack > 0);
            G.hud.toast(t.attack > 0 ? 'KARŞI SALDIRI' : 'LİMAN ÇETESİ', t.attack > 0 ? `${t.name}: Kaptan'ın adamları bölgende! Temizle.` : `${t.name} Kaptan'ın bölgesi. Nöbetçileri indir, bölgeyi Kartal'a kazandır.`, 'bad');
          }
          if (t.guards) {
            // yaklaşınca nöbetçiler ateş açar
            for (const p of t.guards) if (!p.dead && p.state === 'watch' && p.pos.distanceTo(pp) < 22) { p.state = 'fight'; p.target = G.player; p.fightT = 1e9; p.fireCd = 0.6 + Math.random(); }
            if (t.guards.every((p) => p.dead)) {
              t.guards = null;
              if (t.attack > 0) { t.attack = 0; G.hud.big('BÖLGE SAVUNULDU', `${t.name} hâlâ Kartal'ın.`, 'good', 3); G.repAdd && G.repAdd('street', 4); }
              else { t.owner = 'kartal'; mark(t); G.money += 1000; G.audio.money && G.audio.money(); G.hud.big('BÖLGE ELE GEÇİRİLDİ', `${t.name} artık Kartal'ın · +₺1000 · haraç: ₺150/2 dk`, 'good', 4); G.repAdd && G.repAdd('street', 6); }
              G.repSys && G.repSys.render();
            } else if (d > 140) clear(t);
          }
          if (t.attack > 0 && !t.guards) {
            t.attack -= dt;
            if (t.attack <= 0) { t.owner = 'liman'; mark(t); G.hud.toast('KAPTAN', `${t.name} bölgesini geri aldık doktor. Hastanene dön.`, 'bad'); G.repAdd && G.repAdd('street', -5); G.repSys && G.repSys.render(); }
          }
        }
      }
      // haraç
      if ((incomeT -= dt) <= 0) { incomeT = 120; const n = owned(); if (n) { G.money += 150 * n; G.hud.toast('HARAÇ', `${n} bölgeden ₺${150 * n} toplandı.`, 'good'); } }
      // karşı saldırı
      if (owned() && (attackT -= dt) <= 0) {
        attackT = 420 + Math.random() * 240;
        const mine = list.filter((t) => t.owner === 'kartal' && !t.attack), t = mine[(Math.random() * mine.length) | 0];
        if (t) { t.attack = 150; G.audio.beep && G.audio.beep(400, 0.3, 0.2); G.hud.toast('SEDAT', `Doktor! Liman Çetesi ${t.name} bölgesine girdi. 2,5 dakikan var!`, 'bad'); }
      }
    },
  };
}
