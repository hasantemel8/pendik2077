// BİR DOKTOR, İKİ HAYAT — itibar, çete intikamı ve "hangi hayat?" seçimleri.
// G.rep.hosp / G.rep.street: 0..100. Unvanlar HUD'da; düşük sokak itibarı ve "kan davası" pusuları getirir.
import * as THREE from 'three';
import { GunRig } from './weapons.js';
import { makeMarker } from './missions.js';

const HOSP_T = [[0, 'Soruşturmalık'], [20, 'Stajyer'], [40, 'Asistan'], [60, 'Uzman'], [80, 'Başhekim adayı']];
const STR_T = [[0, 'Hedef'], [20, 'Çaylak'], [40, 'Tanıdık'], [60, 'Tetikçi'], [80, 'Pendik Baronu']];
const title = (T, v) => T.filter(([t]) => v >= t).pop()[1];

export function createRep(G) {
  G.rep = { hosp: 45, street: 35 };
  G.vendetta = 0;
  const el = document.createElement('div');
  el.id = 'rep';
  el.style.cssText = 'position:fixed;right:18px;top:158px;z-index:6;font:700 11px Orbitron,sans-serif;letter-spacing:.08em;color:#cfe;text-align:right;pointer-events:none;text-shadow:1px 1px 0 #000';
  (document.getElementById('topright') || document.body).appendChild(el);
  const bar = (v, c) => `<span style="display:inline-block;width:70px;height:6px;background:#0008;border:1px solid ${c}66;vertical-align:middle;margin-left:6px"><i style="display:block;height:100%;width:${v}%;background:${c};box-shadow:0 0 6px ${c}"></i></span>`;
  let lastT = '';
  const render = () => {
    const h = title(HOSP_T, G.rep.hosp), s = title(STR_T, G.rep.street);
    el.innerHTML = `<div style="color:#19f0ff">✚ ${h}${bar(G.rep.hosp, '#19f0ff')}</div><div style="color:#ff9a1a;margin-top:3px">☠ ${s}${bar(G.rep.street, '#ff9a1a')}</div>${G.turf ? `<div style="color:#9fb;margin-top:3px">BÖLGE ${G.turf.owned()}/${G.turf.list.length}</div>` : ''}${G.vendetta > 0 ? `<div style="color:#ff3b5c;margin-top:3px">KAN DAVASI ${'●'.repeat(Math.min(3, G.vendetta))}</div>` : ''}`;
    const k = h + '|' + s; if (lastT && k !== lastT) G.hud.toast('UNVAN', `Hastanede: ${h} · Sokakta: ${s}`, 'good'); lastT = k;
  };
  G.repAdd = (k, n) => {
    G.rep[k] = THREE.MathUtils.clamp(G.rep[k] + n, 0, 100);
    // iki hayat birbirini yer: sokakta yükseldikçe hastanede fısıltılar artar
    if (k === 'street' && n > 0 && G.rep.street > 60) G.rep.hosp = Math.max(0, G.rep.hosp - n * 0.25);
    render();
  };
  render();

  /* ---------- çete intikamı: sokakta pusu ---------- */
  let ambushT = 120, ambush = null;
  function startAmbush() {
    const P = G.player, back = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    const out = [];
    for (let i = 0; i < 2 + Math.min(2, G.vendetta); i++) {
      const q = P.pos.clone().addScaledVector(back, 22 + i * 2).add(new THREE.Vector3((i - 1) * 3, 0, 0));
      G.world.collideCircle(q, 0.5, 0);
      const p = G.spawnPed(q.x, q.z, { colors: { shirt: 0x161616, pants: 0x161616, hair: 0x111111 } }); if (!p) continue;
      p.gang = true; p.armed = true; p.temper = 'brave'; p.hp = 60; p.block = null; p.reviveable = false;
      if (!p.rig) { p.rig = new GunRig(G, p.h, ['pistol']); p.rig.set('pistol'); }
      G.gangFightT = G.t; p.state = 'fight'; p.target = G.player; p.fightT = 1e9; p.fireCd = 1.5 + Math.random() * 1.5;
      out.push(p);
    }
    if (!out.length) return;
    ambush = { peds: out, t: 90 };
    G.audio.beep && G.audio.beep(300, 0.3, 0.2);
    G.hud.big('KAN DAVASI', 'Çetenin adamları hesap sormaya geldi!', 'bad', 3);
  }
  function endAmbush(win) {
    if (!ambush) return;
    for (const p of ambush.peds) if (!p.dead && G.peds.includes(p)) G.removePed(p);
    ambush = null; ambushT = 240 + Math.random() * 120;
    if (win) { G.vendetta = 0; G.repAdd('street', 8); G.money += 800; G.hud.toast('SOKAK', 'Pusuyu püskürttün. Laf yayıldı: "O doktora bulaşılmaz." +₺800', 'good'); }
    render();
  }

  /* ---------- "hangi hayat?": nöbet ortasında iki çağrı ---------- */
  let choiceT = 600 + Math.random() * 240, task = null;
  function* dualCall() {
    G.story.talk([
      ['ece', 'Doktor! ACİL\'de bir hasta kötüleşiyor, monitör VF gösteriyor. Hemen gelmen lazım!'],
      ['sedat', 'Doktor, Kartal seni sahilde bekliyor. Mal geldi, sen olmadan teslim yok. İki dakikan var.'],
    ], ['Hastanın başına koş (Hastane)', 'Sedat\'a git (Sokak)']);
    while (G.story.dialog) yield;
    const k = G.story.choice;
    if (k === 0) {
      const I = G.interior, b = I.beds[(Math.random() * I.beds.length) | 0];
      b.state = 'arrest'; let t = 60, fixing = false, res = null;
      G.hud.toast('SEDAT', '“Kartal bunu unutmaz doktor.”', 'bad'); G.repAdd('street', -6);
      while (res !== true) {
        t -= G.modal ? 0 : G.dt;
        if (t <= 0) { b.state = 'ok'; G.repAdd('hosp', -6); G.hud.toast('ACİL', 'Hasta kaybedildi. Ne sokağa ne hastaneye yetişebildin.', 'bad'); return; }
        if (!fixing && G.player.pos.distanceTo(b.world) < 2.4) {
          G.hud.prompt(`<b>E</b> defibrilatör · ${Math.ceil(t)} sn`);
          if (G.input.pressed('KeyE') || G.input.tbPressed('act')) { fixing = true; G.hud.prompt(null); G.defib.start(3, (ok) => { res = ok; }); }
        }
        if (res === false) { fixing = false; res = null; t -= 6; }
        yield;
      }
      b.state = 'saved'; setTimeout(() => (b.state = 'ok'), 4000);
      G.stats.saved++; G.repAdd('hosp', 10); G.money += 600; G.hud.toast('NABIZ VAR!', 'Hastayı geri getirdin. Hemşire Ece: “Sen başka bir doktorsun.” +₺600', 'good');
    } else {
      const pos = new THREE.Vector3(0, 0, 343), m = makeMarker(G, pos, '#ff9a1a', 3, 'SAHİL'); G.target = pos;
      G.repAdd('hosp', -8); G.hud.toast('HEMŞİRE ECE', '“Doktor?! Doktor nereye gidiyorsun?!”', 'bad');
      let t = 120;
      while (true) {
        t -= G.modal ? 0 : G.dt;
        const pp = G.player.vehicle ? G.player.vehicle.pos : G.player.pos;
        if (t <= 0) { m.remove(); G.target = null; G.vendetta++; G.repAdd('street', -5); G.hud.toast('SEDAT', 'Geç kaldın. Kartal sinirli; adamları seni arıyor.', 'bad'); return; }
        const w = G.dwell(pos, 3.4); if (w.ok) break;
        G.hud.prompt(w.inside ? 'Araçtan in, işarette bekle' : `Sahildeki teslimata yetiş · ${Math.ceil(t)} sn · ${Math.round(pp.distanceTo(pos))} m`);
        yield;
      }
      G.hud.prompt(null); m.remove(); G.target = null;
      G.money += 2500; G.audio.money && G.audio.money(); G.repAdd('street', 10);
      G.hud.toast('KARTAL CEMİL', 'Teslimat tamam. Kartal: “Önlüğün temiz kalsın doktor, gerisini biz hallederiz.” +₺2500', 'good');
    }
  }

  return {
    render,
    get ambush() { return ambush; },
    forceAmbush() { ambushT = 0; G.vendetta = Math.max(1, G.vendetta); },
    forceChoice() { choiceT = 0; },
    update(dt) {
      const P = G.player, busy = G.modal || G.clinicOpen || (G.missions && G.missions.active) || P.sitAt;
      // pusu
      if (ambush) {
        ambush.t -= dt;
        if (ambush.peds.every((p) => p.dead)) endAmbush(true);
        else if (ambush.t <= 0 || G.inHospital || P.dead) endAmbush(false);
      } else if (G.vendetta > 0 || G.rep.street < 15) {
        if (!busy && !G.inHospital && !P.vehicle && (ambushT -= dt) <= 0) startAmbush();
      }
      // iki çağrı
      if (task) { if (task.next().done) task = null; }
      else if (!busy && G.inHospital && !(G.wanted > 0) && !(G.story && G.story.shift) && !(G.missions && G.missions.active) && (choiceT -= dt) <= 0) { choiceT = 900 + Math.random() * 400; task = dualCall(); }
    },
  };
}
