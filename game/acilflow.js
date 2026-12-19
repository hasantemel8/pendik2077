// ACİL akışı: nöbet boş başlar, hastalar 112 ile tek tek gelir. Her gelişte bir hemşire yanına gelip
// "Hocam, şöyle bir vaka geldi" diye brifing verir ve seni hastanın başına götürüp muayene boyunca yanında durur.
import * as THREE from 'three';
import { humanModel } from './assets.js';

const STATION = new THREE.Vector3(62, 0, -49.6);
const seenC = new WeakSet();   // dosyası açılmış vakalar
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

  let next = 1e9, briefQ = [], opened = false;   // ilk geliş açılışta (yatakta + kapıda) ayarlanır   // ilk hasta çabuk gelsin: nöbetin başında acil bomboş beklenmesin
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

  // doğu duvarındaki (sarı/yeşil alanın karşısı) bekleyen hasta panosu: hasta gelince/bitince güncellenir
  const bc = document.createElement('canvas'); bc.width = 768; bc.height = 432; const bg = bc.getContext('2d');
  const bTex = new THREE.CanvasTexture(bc); bTex.colorSpace = THREE.SRGBColorSpace; bTex.anisotropy = 4;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.15), new THREE.MeshBasicMaterial({ map: bTex, toneMapped: false, color: new THREE.Color(0.92, 0.92, 0.92) }));
  board.position.set(91.85, 2.45, -50); board.rotation.y = -Math.PI / 2; G.scene.add(board);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.3, 5.76), new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.5, metalness: 0.4 })); frame.position.set(91.9, 2.45, -50); G.scene.add(frame);
  let boardKey = '';
  function drawBoard() {
    const red = beds.filter((p) => p.away <= 0).map((p) => I.beds.indexOf(p.bed) + 1).sort((a, b) => a - b);
    const coming = beds.filter((p) => p.reserved && p.away > 0).map((p) => I.beds.indexOf(p.bed) + 1).sort((a, b) => a - b);
    const poli = G.poli && G.poli.queue ? G.poli.queue.filter((q) => q.st !== 'out').length : 0;
    const key = red.join(',') + '|' + coming.join(',') + '|' + poli; if (key === boardKey) return; boardKey = key;
    const W = 768, H = 432; bg.fillStyle = '#0b1420'; bg.fillRect(0, 0, W, H);
    bg.fillStyle = '#1d4f91'; bg.fillRect(0, 0, W, 64); bg.fillStyle = '#fff'; bg.font = '700 34px Arial'; bg.fillText('BEKLEYEN HASTALAR', 22, 45);
    // kırmızı alan
    bg.fillStyle = '#ff2040'; bg.fillRect(22, 86, 10, 150); bg.fillStyle = '#ff5a6e'; bg.font = '700 30px Arial'; bg.fillText('KIRMIZI ALAN', 48, 116);
    bg.fillStyle = '#fff'; bg.font = '800 96px Arial'; bg.fillText(String(red.length), 48, 212); { const w = bg.measureText(String(red.length)).width; bg.font = '600 26px Arial'; bg.fillStyle = '#c9d6e2'; bg.fillText('hasta', 48 + w + 14, 212); }
    bg.font = '600 26px Arial'; bg.fillStyle = '#e8edf2';
    bg.fillText(red.length ? 'Yatak: ' + red.join(' · ') : 'Yataklar boş', 300, 160);
    if (coming.length) { bg.fillStyle = '#ffd84a'; bg.fillText('Geliyor (sedye): Yatak ' + coming.join(' · '), 300, 200); }
    // yeşil alan · poliklinik 3
    bg.fillStyle = '#3bff7a'; bg.fillRect(22, 262, 10, 150); bg.fillStyle = '#6dff9a'; bg.font = '700 30px Arial'; bg.fillText('YEŞİL ALAN · POLİKLİNİK 3', 48, 292);
    bg.fillStyle = '#fff'; bg.font = '800 96px Arial'; bg.fillText(String(poli), 48, 388); { const w = bg.measureText(String(poli)).width; bg.font = '600 26px Arial'; bg.fillStyle = '#c9d6e2'; bg.fillText('kişi sırada (ayaktan)', 48 + w + 14, 388); }
    bTex.needsUpdate = true;
  }
  let boardT = 0;

  const flow = {
    nurse,
    // clinic.js / stretchers.js: bir hasta bitti
    done(p) { alertOff(p); if (N.state === 'stay') { N.state = 'back'; G.target = null; } },
    // clinic.js: muayene başladı → uyarı söner
    seen(p) { alertOff(p); if (p && p.c) seenC.add(p.c); },   // doktor dosyayı açtı: Ece bu hastayı bir daha göstermez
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
      if ((boardT -= dt) <= 0) { boardT = 0.5; drawBoard(); }
      const intro = G.missions && G.missions.active && G.missions.active.id === 'intro';
      if (G.started && !opened && G.t > 7 && !intro && !G.modal && !(G.story && G.story.flashbackOpen)) {   // hikâye girişi (kesitler + Ece) bitince   // nöbet başı: bir hasta yatakta yatıyor, biri de sedyeyle kapıdan giriyor
        opened = true; next = 75 + Math.random() * 30;
        const f = freeBeds();
        if (f.length) { const p = f[(Math.random() * f.length) | 0], bi = I.beds.indexOf(p.bed), c = C.nextCase('bed');
          briefQ.push({ c, where: `${bi + 1} numaralı yatağa`, at: () => (p.away <= 0 && p.c === c ? p.at : null) }); flow.toBed(p, c, null); }
        const g = freeBeds();
        if (g.length) { const p = g[(Math.random() * g.length) | 0], bi = I.beds.indexOf(p.bed), c = C.nextCase('bed');
          p.reserved = true;
          if (S.atDoor && S.atDoor(p, c)) { briefQ.push({ c, where: `${bi + 1} numaralı yatağa`, at: () => (p.away <= 0 && p.c === c ? p.at : null) }); if (G.inAcil) G.hud.toast('112', `Paramedik bir hastayı sedyeyle kapıdan getiriyor: ${bi + 1} numaralı yatak.`); }
          else { p.reserved = false; next = 8; } }
      }
      if (alerts.size && (blinkT += dt) > 0.5) { blinkT = 0; for (const m of alerts.values()) m.color = m.color === '#ff2030' ? '#5a0a10' : '#ff2030'; }
      if (G.started && (next -= dt) <= 0) {
        // 2 asistanla kırmızı alan daha çok hasta kaldırır: başvuru sıklaşır, aynı anda 5 hastaya kadar
        next = G.story && G.story.shift ? 20 + Math.random() * 15 : 34 + Math.random() * 30;
        if (active() < 5) arrive(); else next = 15;
      }
      const P = G.player;
      switch (N.state) {
        case 'idle':
          while (briefQ.length && seenC.has(briefQ[0].c)) briefQ.shift();
          if (briefQ.length && briefQ[0].at() && G.inHospital && !G.clinicOpen && !G.modal) { N.case = briefQ.shift(); N.state = 'toDoc'; N.t = 40; }
          else if (briefQ.length && briefQ[0].at() === null && (briefQ[0].wait = (briefQ[0].wait || 0) + dt) > 90) briefQ.shift();
          else walk(STATION, dt);
          break;
        case 'toDoc': {   // doktora doğru koş
          N.t -= dt;
          const tgt = P.pos.clone().add(new THREE.Vector3(Math.sin(P.yaw) * 1.1, 0, Math.cos(P.yaw) * 1.1));
          if (nurse.root.position.distanceTo(P.pos) < 1.8 || N.t <= 0 || !G.inHospital) {
            const at = N.case.at();
            if (!at || seenC.has(N.case.c)) { N.state = 'back'; break; }
            G.hud.toast(`HEMŞİRE ${NAMES[nName % 3].toUpperCase()}`, `Hocam, ${desc(N.case.c)}. ${N.case.where} aldık. Vitaller: nabız ${N.case.c.vit[0]}, TA ${N.case.c.vit[1]}, SpO₂ %${N.case.c.vit[2]}. Gelin göstereyim.`);
            nurseVO(NAMES[nName % 3], N.case);
            G.target = at; N.state = 'lead'; N.t = 60;
          } else walk(tgt, dt, 3.2);
          break;
        }
        case 'lead': {   // hastanın başına götür, doktor gelene kadar bekle
          N.t -= dt;
          const at = N.case.at(); if (!at || N.t <= 0 || seenC.has(N.case.c)) { N.state = 'back'; G.target = null; break; }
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
