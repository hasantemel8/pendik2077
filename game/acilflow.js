// ACİL akışı: nöbet boş başlar, hastalar 112 ile tek tek gelir. Her gelişte bir hemşire yanına gelip
// "Hocam, şöyle bir vaka geldi" diye brifing verir ve seni hastanın başına götürüp muayene boyunca yanında durur.
import * as THREE from 'three';
import { humanModel } from './assets.js';

const STATION = new THREE.Vector3(62, 0, -49.6);
const NAMES = ['Ece', 'Zeynep', 'Merve'];

export function createAcilFlow(G) {
  const C = G.clinic, S = G.stretch, I = G.interior;
  // başlangıç: yataklar ve sedyeler boş, bekleme salonundakiler vaka değil (sırası gelince çağrılır)
  const beds = C.patients.filter((p) => p.kind === 'bed'), waits = C.patients.filter((p) => p.kind === 'wait');
  for (const p of beds) { p.managed = true; p.away = Infinity; p.obj.visible = false; }
  for (const p of waits) { p.managed = true; p.away = Infinity; }
  for (const e of S.list) { if (e.state === 'wait' && e.tag) { e.st.parent.remove(e.tag); e.tag = null; } e.st.visible = false; e.box.broken = true; e.state = 'away'; e.t = Infinity; }

  // eşlik eden hemşire
  const nurse = humanModel('ped', { skin: 0xe8b996, shirt: 0x3d7fd8, pants: 0x3d7fd8, shoes: 0xffffff, hair: 0x3b2314 });
  nurse.root.position.copy(STATION); G.scene.add(nurse.root); nurse.play('Idle', 0);
  G.staticNPCs = (G.staticNPCs || []).concat([{ p: nurse.root.position, r: 0.32 }]);
  let nName = 0;
  const N = { state: 'idle', goal: null, case: null, t: 0, said: false };

  const walk = (goal, dt, sp = 1.7) => {
    const p = nurse.root.position, d = Math.hypot(goal.x - p.x, goal.z - p.z);
    if (d < 0.35) { nurse.play('Idle', 0.25); return true; }
    const s = Math.min(d, sp * dt); p.x += (goal.x - p.x) / d * s; p.z += (goal.z - p.z) / d * s;
    G.world.collideCircle(p, 0.3, 0);
    nurse.root.rotation.y = Math.atan2(goal.x - p.x, goal.z - p.z); nurse.play(sp > 2.5 ? 'Run' : 'Walk', 0.2);
    return false;
  };
  const active = () => beds.filter((p) => p.away <= 0).length + waits.filter((p) => p.away <= 0).length + S.list.filter((e) => e.state === 'wait' || e.state === 'in').length;
  // hemşirenin sesli brifingi (game/audio/vo/n_*.mp3): vitaller kötüyse "acele edelim" sürümü
  function nurseVO(name, cs) {
    if (!G.vo) return;
    const v = cs.c.vit || [], sys = parseInt(v[1], 10) || 120;
    const bad = v[0] > 120 || v[0] < 50 || sys < 90 || v[2] < 92;
    const m = /^(\d+) numaralı/.exec(cs.where || ''), b = m ? +m[1] : 0;
    if (name !== 'Ece') { G.vo.nurse(name.toLowerCase() + (bad ? '_bad' : '_arr')); return; }
    G.vo.nurse(`ece_${bad ? 'bad' : 'arr'}_${m ? (b <= 8 ? 'b' + b : 'b1') : 'g'}`);
  }
  const desc = (c) => `${c.age} yaşında ${c.sex.toLowerCase()}, ${c.cc.charAt(0).toLowerCase() + c.cc.slice(1)}`;

  // yeni hasta uyarısı: yatağın duvar monitörü kırmızı yanıp söner + haritada kırmızı işaret
  const alerts = new Map();
  let blinkT = 0;
  function alertOn(p) {
    const bi = I.beds.indexOf(p.bed);
    p.bed.flash = true;
    if (!alerts.has(p)) {
      const m = { pos: p.at.clone(), color: '#ff2030', big: true, label: `Yeni hasta · Yatak ${bi + 1}`, mat: { uniforms: { uT: { value: 0 } } }, chev: new THREE.Object3D(),
        remove() { const i = G.markers.indexOf(m); if (i >= 0) G.markers.splice(i, 1); } };
      G.markers.push(m); alerts.set(p, m);
    }
    if (G.audio && G.audio.chime) G.audio.chime();
  }
  function alertOff(p) {
    if (!p || !p.bed) return;
    p.bed.flash = false;
    const m = alerts.get(p); if (m) { m.remove(); alerts.delete(p); }
  }
  const freeBeds = () => beds.filter((p) => p.away === Infinity && !p.reserved && p.bed.state !== 'arrest');
  // ambulans hastayı sedyeyle getirir; sedye yoksa doğrudan yatağa yatırılır
  function bring(p, c, meta) {
    p.reserved = true;
    if (!(S.toBed && S.toBed(p, c, meta))) flow.toBed(p, c, meta);
    else G.hud.toast('112', `Ambulans kapıda, paramedik hastayı ${I.beds.indexOf(p.bed) + 1} numaralı yatağa getiriyor.`);
  }

  let next = 6, briefQ = [];   // ilk hasta çabuk gelsin: nöbetin başında acil bomboş beklenmesin
  function arrive() {
    const r = Math.random();
    const freeBed = freeBeds();
    const freeWait = waits.filter((p) => p.away === Infinity);
    if (freeBed.length && (r < 0.8 || !freeWait.length)) {
      const p = freeBed[(Math.random() * freeBed.length) | 0], bi = I.beds.indexOf(p.bed);
      const c = C.nextCase('bed');
      briefQ.push({ c, where: `${bi + 1} numaralı yatağa`, at: () => (p.away <= 0 && p.c === c ? p.at : null) });
      bring(p, c, null);
      return;
    }
    // hafif vaka: Poliklinik 3'ün sırasına (muayene odada, bilgisayar başında yapılır)
    if (G.poli && G.poli.addPatient) {
      const q = G.poli.addPatient();
      if (q) { briefQ.push({ c: q.c, where: 'Poliklinik 3\'ün sırasına (ayaktan)', at: () => (G.poli.queue.includes(q) ? G.poli.door : null) }); return; }
    }
    if (freeWait.length && !G.poli) {
      const p = freeWait[(Math.random() * freeWait.length) | 0];
      p.c = C.nextCase('ayaktan'); p.away = 0; p.obj.visible = true;   // triyaj yeşil alana yalnız hafif vakaları gönderir
      briefQ.push({ c: p.c, where: 'bekleme salonuna (yeşil alan, ayaktan)', at: () => (p.away <= 0 ? p.at : null) });
    }
  }

  const flow = {
    nurse,
    // clinic.js / stretchers.js: bir hasta bitti
    done(p) { alertOff(p); if (N.state === 'stay') { N.state = 'back'; G.target = null; } },
    // clinic.js: muayene başladı → uyarı söner
    seen(p) { alertOff(p); },
    // stretchers.js: dışarıdan (twolives) gelen sedye hastası için boş yatak ayır
    claimBed() { const f = freeBeds(); if (!f.length) return null; const p = f[(Math.random() * f.length) | 0]; p.reserved = true; return p; },
    // hasta yatağa yerleşti
    toBed(p, c, meta) {
      p.reserved = false; p.c = c; p.away = 0; p.obj.visible = true; p.bed.vit = c.vit; p.bed.case = c;
      if (meta) p.onDone = (r) => { p.away = Infinity; if (G.clinicLeave) G.clinicLeave(p, false); else p.obj.visible = false; flow.done(p); meta.onResult && meta.onResult(r); };
      alertOn(p);
    },
    get alerts() { return [...alerts.keys()].map((p) => I.beds.indexOf(p.bed) + 1); },
    get queue() { return briefQ.length; },
    forceArrive() { next = 0; },
    update(dt) {
      nurse.update(dt);
      if (alerts.size && (blinkT += dt) > 0.5) { blinkT = 0; for (const m of alerts.values()) m.color = m.color === '#ff2030' ? '#5a0a10' : '#ff2030'; }
      if (G.started && (next -= dt) <= 0) {
        next = G.story && G.story.shift ? 30 + Math.random() * 20 : 55 + Math.random() * 45;
        if (active() < 3) arrive(); else next = 20;
      }
      const P = G.player;
      switch (N.state) {
        case 'idle':
          if (briefQ.length && briefQ[0].at() && G.inHospital && !G.clinicOpen && !G.modal) { N.case = briefQ.shift(); N.state = 'toDoc'; N.t = 40; }
          else if (briefQ.length && briefQ[0].at() === null && (briefQ[0].wait = (briefQ[0].wait || 0) + dt) > 90) briefQ.shift();
          else walk(STATION, dt);
          break;
        case 'toDoc': {   // doktora doğru koş
          N.t -= dt;
          const tgt = P.pos.clone().add(new THREE.Vector3(Math.sin(P.yaw) * 1.1, 0, Math.cos(P.yaw) * 1.1));
          if (nurse.root.position.distanceTo(P.pos) < 1.8 || N.t <= 0 || !G.inHospital) {
            const at = N.case.at();
            if (!at) { N.state = 'back'; break; }
            G.hud.toast(`HEMŞİRE ${NAMES[nName % 3].toUpperCase()}`, `Hocam, ${desc(N.case.c)}. ${N.case.where} aldık. Vitaller: nabız ${N.case.c.vit[0]}, TA ${N.case.c.vit[1]}, SpO₂ %${N.case.c.vit[2]}. Gelin göstereyim.`);
            nurseVO(NAMES[nName % 3], N.case);
            G.target = at; N.state = 'lead'; N.t = 60;
          } else walk(tgt, dt, 3.2);
          break;
        }
        case 'lead': {   // hastanın başına götür, doktor gelene kadar bekle
          N.t -= dt;
          const at = N.case.at(); if (!at || N.t <= 0) { N.state = 'back'; G.target = null; break; }
          const side = at.clone().add(new THREE.Vector3(1.0, 0, 0.9));
          walk(side, dt, 1.9);
          if (P.pos.distanceTo(at) < 2.2) { N.state = 'stay'; N.t = 120; G.target = null; if (NAMES[nName % 3] === 'Ece') G.vo && G.vo.nurse(['ece_stay1', 'ece_stay2', 'ece_stay3'], { gap: 8, chance: 0.6 }); }
          break;
        }
        case 'stay':     // muayene boyunca yanında
          N.t -= dt; if (!G.clinicOpen) nurse.root.rotation.y = Math.atan2(P.pos.x - nurse.root.position.x, P.pos.z - nurse.root.position.z);
          if (N.t <= 0 || (!G.clinicOpen && P.pos.distanceTo(nurse.root.position) > 12)) N.state = 'back';
          break;
        case 'back':
          if (walk(STATION, dt)) { N.state = 'idle'; nName++; }
          break;
      }
    },
  };
  return flow;
}
