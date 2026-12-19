// ÇÖMEZ ASİSTANLAR: kırmızı alanda hastayı alan 1. yıl asistanlar arada bir yanına gelir; soru sorar, beceremediği işi
// itiraf eder ("abi tüpü takamadım"). Sen kıdemlisin: takılırsın, öğretirsin ya da çekil deyip 3D girişimi kendin yaparsın.
// Metin + ses: junior_data.js (tools/make_junior_data.py). Yürüme / alt yazı: consult.js.
import { CASES } from './cases.js';
import { JUNIOR_DATA as D } from './junior_data.js';
import { PRES } from './pres_data.js';
import * as THREE from 'three';
import { humanModel } from './assets.js';
import { lessons } from './orders.js';
import { speak, visit, tag, busy as consultBusy } from './consult.js';

const CSS = `
#jrq{position:fixed;left:50%;bottom:7%;transform:translateX(-50%);z-index:46;width:min(860px,92vw);display:none;flex-direction:column;gap:7px}
#jrq .h{font:800 12px Orbitron,system-ui;color:#7dff6a;letter-spacing:1px;text-shadow:0 1px 4px #000}
#jrq button{text-align:left;padding:10px 14px;border-radius:8px;border:1px solid rgba(125,255,106,.3);background:rgba(4,14,10,.9);color:#e8fff0;font:600 16px/1.35 Rajdhani,system-ui;cursor:pointer}
#jrq button:hover{background:rgba(18,50,30,.95)} #jrq button b{color:#7dff6a;margin-right:8px;font-family:Orbitron}
`;
let q = null;
function ui() {
  if (q) return q;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  q = document.createElement('div'); q.id = 'jrq'; document.body.appendChild(q); return q;
}
// seçim: oyuncunun cümlesi seçilir (1–3 ya da tıkla)
function choose(opts) {
  const el = ui(); G.modal = true; document.exitPointerLock && document.exitPointerLock(); G.input && G.input.clearKeys && G.input.clearKeys();
  el.innerHTML = `<div class="h">NE DİYORSUN?</div>` + opts.map((o, i) => `<button data-i="${i}"><b>${i + 1}</b>${o.me[1]}</button>`).join('');
  el.style.display = 'flex';
  return new Promise((res) => {
    const t0 = performance.now();
    const done = (i) => { if (performance.now() - t0 < 350) return; removeEventListener('keydown', kd, true); el.style.display = 'none'; G.modal = false; res(i); };
    const kd = (e) => { const m = /^(Digit|Numpad)(\d)$/.exec(e.code); if (m && +m[2] >= 1 && +m[2] <= opts.length) { e.preventDefault(); e.stopImmediatePropagation(); done(+m[2] - 1); } };
    addEventListener('keydown', kd, true);
    el.querySelectorAll('button').forEach((b) => (b.onclick = () => done(+b.dataset.i)));
  });
}

export function createJuniors(G) {
  const J = D.juniors, col = (f) => ({ skin: f ? 0xf0c8a8 : 0xe0ac86, shirt: 0x3a6ea5, pants: 0x3a6ea5, shoes: 0xeeeeee, hair: f ? 0x3a2414 : 0x1a120c });   // lacivert forma
  let next = 25, active = false, last = null, inER = 0;
  const erNear = () => { const p = G.player && G.player.pos; return !!p && G.inHospital && p.x > 46 && p.x < 86 && p.z < -42 && p.z > -70; };   // kırmızı alan
  // sessizlik: kart / girişim / başka konuşma yok ve son muayeneden bu yana en az 20 sn (araya girmesin)
  let lastBusy = 0;
  const sub = () => { const e = document.getElementById('csub'); return !!e && e.style.display === 'block'; };
  const quiet = () => performance.now() - lastBusy > 9000 && !consultBusy() && !sub() && !G.modal && !G.clinicOpen && !(G.vo && G.vo.playing) && !(G.story && G.story.flashbackOpen) && !(G.missions && G.missions.active && G.missions.active.id === 'intro');
  const beds = () => (G.clinic ? G.clinic.patients.filter((p) => p.kind === 'bed' && p.obj && p.obj.visible && !(p.away > 0)) : []);
  const bedNo = (p) => { const I = G.interior; const i = I && I.beds ? I.beds.indexOf(p.bed) : -1; return i >= 0 ? i + 1 : '?'; };
  // --- acilde dolaşan asistanlar: dolu yatakların başında hasta muayene eder, arada yatak değiştirir ---
  const idle = {};
  const kindOf = (k, j) => (G.assets && G.assets['jr_' + k] ? 'jr_' + k : j.f ? 'ped_f' : 'ped_m');   // gerçekçi asistan modeli varsa onu kullan
  // yatağın yan tarafında, hastanın gövde hizasında durur (yatak önünü / koridoru kapatmaz)
  const bedPos = (p) => (p.bed && p.bed.group ? p.bed.group.position : p.at);
  function spot(p, side = -1) { const b = bedPos(p); return new THREE.Vector3(b.x + side * 1.0, 0, b.z + 0.35); }   // side −1 sol, +1 sağ yan
  // muayene hareketleri: dinleme (öne eğilip steteskopla göğüs), palpasyon (iki el karına), not alma (dik durur)
  const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _a = new THREE.Vector3();
  function bend(h, name, axisLocal, ang) {
    const b = h.bone(name); if (!b || !ang) return;
    _a.copy(axisLocal).applyQuaternion(h.root.getWorldQuaternion(_p)).normalize();
    b.parent.getWorldQuaternion(_p); _q.setFromAxisAngle(_a, ang); _q.premultiply(_p.clone().invert()).multiply(_p);
    b.quaternion.premultiply(_q);
  }
  const RX = new THREE.Vector3(1, 0, 0), RZ = new THREE.Vector3(0, 0, 1);
  function examPose(w) {
    const h = w.h; let k = 0;
    h.post = () => {
      const e = w.ex || 0; if (e < 0.01) return;
      const ph = w.phase || 0;   // 0 dinleme · 1 palpasyon · 2 not alma
      const lean = (ph === 2 ? 0.05 : ph === 1 ? 0.32 : 0.22) * e;
      bend(h, 'spine', RX, lean * 0.55); bend(h, 'chest', RX, lean * 0.45);
      if (ph === 0) { bend(h, 'upperarm.R', RX, -0.55 * e); bend(h, 'forearm.R', RX, -0.45 * e); }   // steteskop: tek el göğse
      else if (ph === 1) { for (const s of ['R', 'L']) { bend(h, 'upperarm.' + s, RX, -0.45 * e); bend(h, 'forearm.' + s, RX, -0.35 * e); } }   // iki el karına
      else { bend(h, 'forearm.L', RX, -0.9 * e); bend(h, 'forearm.R', RX, -0.8 * e); bend(h, 'head', RX, 0.3 * e); }   // not: kollar yanda, önkol bükük, baş önde
    };
  }
  // yatağın üstünde küçük durum yazısı: "Yatak 4 · dinliyor"
  function stat() {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 44; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, toneMapped: false })); s.scale.set(0.95, 0.13, 1);
    s.userData.set = (t) => { if (s.userData.t === t) return; s.userData.t = t; const c = cv.getContext('2d'); c.clearRect(0, 0, 320, 44); c.fillStyle = 'rgba(5,12,20,.7)'; c.fillRect(0, 0, 320, 44);
      c.fillStyle = '#7dff6a'; c.font = '700 22px Arial'; c.textAlign = 'center'; c.fillText(t, 160, 30); tx.needsUpdate = true; };
    return s;
  }
  const ACT = ['dinliyor', 'karnını muayene ediyor', 'not alıyor'];
  // kıdem: senden aldığı derslerle büyür (0–4 → 1. yıl, 5–11 → 2. yıl, 12+ → 3. yıl)
  function roleOf(j) { const n = lessons(j.name), y = n >= 12 ? 3 : n >= 5 ? 2 : 1; return `Acil Tıp · ${y}. yıl${n ? ' · ' + n + ' ders' : ''}`; }
  let roleT = 0;
  const SPEED = { berk: 5, dilara: 14 };
  function ensureIdle() {
    const I = G.interior; if (!I || !I.group) return;
    for (const k of Object.keys(J)) {
      if (idle[k]) continue; const j = J[k];
      const h = humanModel(kindOf(k, j), col(j.f)), lbl = tag({ dr: j.name, name: roleOf(j) }), st = stat();
      I.group.add(h.root); I.group.add(lbl); I.group.add(st); h.play('Idle', 0);
      idle[k] = { h, lbl, st, role: roleOf(j), j, p: null, tgt: null, t: 5 + Math.random() * 20, busy: false, ex: 0, phase: 0, pt: 4 + Math.random() * 3 };
      examPose(idle[k]);
    }
  }
  function updIdle(dt) {
    ensureIdle(); const bs = beds();
    if ((roleT -= dt) <= 0) {   // ders sayısı değiştiyse isim levhasını yenile
      roleT = 2;
      for (const w of Object.values(idle)) { const r = roleOf(w.j); if (r === w.role) continue; w.role = r; const nl = tag({ dr: w.j.name, name: r }); nl.position.copy(w.lbl.position); nl.visible = w.lbl.visible; w.lbl.parent && w.lbl.parent.add(nl); w.lbl.removeFromParent(); w.lbl.material.map && w.lbl.material.map.dispose(); w.lbl.material.dispose(); w.lbl = nl;
        G.hud && G.hud.toast && /(\d)\. yıl/.test(r) && r.match(/(\d)\. yıl/)[1] !== '1' && /· [0-9]+ ders$/.test(r) && [5, 12].includes(lessons(w.j.name)) && G.hud.toast('KIDEM', `${w.j.name} artık ${r.match(/(\d)\. yıl/)[1]}. yıl asistanı gibi çalışıyor. Senden öğrendi.`, 'good'); }
    }
    for (const [k, w] of Object.entries(idle)) {
      const r = w.h.root; r.visible = w.lbl.visible = !w.busy; w.st.visible = !w.busy && !!w.p && (w.ex || 0) > 0.5;
      if (w.busy) continue;
      w.t -= dt;
      if (w.p && !bs.includes(w.p)) {   // hasta taburcu / yatış / tetkike gitti: o yatakta kalma
        w.p = null; w.t = 0; if (!bs.length) { const k = Object.keys(idle).indexOf(Object.keys(idle).find((q) => idle[q] === w)); w.tgt = new THREE.Vector3(60 + k * 1.4, 0, -59.2); }
      }
      if (w.supP) { w.p = w.supP; w.t = 999; if (!w.tgt || w.tgtP !== w.supP) { w.tgt = spot(w.supP, w.side || -1); w.tgtP = w.supP; } }   // denetimli yönetim: kendi hastasının başında kalır
      if (w.p) w.atBed = (w.atBed || 0) + dt;
      if ((!w.p || w.t <= 0) && bs.length) {   // başka bir hastaya geç (diğer asistanın yatağı hariç)
        const other = Object.values(idle).filter((o) => o !== w).map((o) => o.p), free = bs.filter((p) => !other.includes(p));
        // her asistan kendi hastasını alır (1-1); boş hasta yoksa öbürünün hastasına gitmez, koridorda bekler
        if (!free.length) { w.p = null; w.t = 6; const k = Object.values(idle).indexOf(w); w.tgt = new THREE.Vector3(60 + k * 1.4, 0, -59.2); }
        else {
          const mine = w.last && free.includes(w.last) ? w.last : free[(Math.random() * free.length) | 0]; w.p = mine; w.last = mine;
          w.side = Math.random() < 0.5 ? -1 : 1; w.tgt = spot(mine, w.side); w.t = 45 + Math.random() * 50; w.atBed = 0;
        }
        if (!w.placed) { r.position.copy(w.tgt); w.placed = true; }
      }
      if (w.tgt) {
        const dx = w.tgt.x - r.position.x, dz = w.tgt.z - r.position.z, dd = Math.hypot(dx, dz);
        if (dd > 0.12) { const st = Math.min(dd, 2.4 * dt); r.position.x += dx / dd * st; r.position.z += dz / dd * st; r.rotation.y = Math.atan2(dx, dz); w.h.play('Walk', 0.25); w.ex = Math.max(0, w.ex - dt * 3); }
        else { w.h.play('Idle', 0.3);
          if (w.p) { const b = bedPos(w.p), ry = Math.atan2(b.x - r.position.x, 0); r.rotation.y += Math.atan2(Math.sin(ry - r.rotation.y), Math.cos(ry - r.rotation.y)) * Math.min(1, dt * 3);
            w.pt -= dt; if (w.pt <= 0) { w.phase = (w.phase + 1) % 3; w.pt = 3.5 + Math.random() * 3; w.ex = 0.35; }   // hareket değişirken kısa doğrulma
            w.ex = Math.min(1, w.ex + dt * 1.6); w.st.userData.set(`Yatak ${bedNo(w.p)} · ${ACT[w.phase]}`); } else w.ex = Math.max(0, w.ex - dt * 3); }
      }
      w.h.update && w.h.update(dt); w.lbl.position.set(r.position.x, 2.12, r.position.z); w.st.position.set(r.position.x, 1.95, r.position.z);
    }
  }
  function go(k, onArrive) {
    active = true;
    const j = J[k], w = idle[k], d = { dr: j.name, name: j.role, f: j.f, col: col(j.f), kind: kindOf(k, j) };
    const from = w && w.placed ? w.h.root.position.clone() : null;
    if (w) w.busy = true;
    visit(null, d, { from, home: from, onHome: () => { if (w) w.busy = false; }, onArrive: async (vw) => {
      if (vw && vw.silent) { active = false; next = 45; return; }   // sen meşgulsün: asistan sonra yine gelir
      try { await onArrive({ j: j.name.toLocaleUpperCase('tr-TR') }); } catch (e) { console.warn(e); }
      active = false; next = 70 + Math.random() * 50;
    } });
    setTimeout(() => { if (active) { active = false; next = 200; } }, 300000);   // emniyet
  }
  // senaryo: soru, itiraf, takılma
  function run(sc) {
    last = sc.id;
    go(sc.j, async (names) => {
      await speak(sc.open, { names });
      const i = await choose(sc.opts), o = sc.opts[i];
      await speak([o.me, ...o.rep], { names });
      if (o.ok === true) { G.money += 40; G.hud.toast('KIDEM', 'Asistana doğru yolu gösterdin · +₺40', 'good'); G.repAdd && G.repAdd('hosp', 1); G.audio.money && G.audio.money(); }
      else if (o.ok === false) { G.hud.toast('KIDEM', 'Asistanı yanlış yönlendirdin', 'bad'); G.repAdd && G.repAdd('hosp', -1); }
      if (o.proc && G.proc) {
        const pool = CASES.filter((c) => G.proc.kindFor(c) === o.proc), c = pool[(Math.random() * pool.length) | 0];
        if (c) {
          const r = await G.proc.run(o.proc, c).catch(() => null);
          const sc2 = r ? r.score : 0, bonus = Math.round(sc2 * 1.5); if (bonus) { G.money += bonus; G.hud.toast('3D girişim', `${sc2}/100 · +₺${bonus}`, 'good'); }
          await speak(D.back[sc.j][sc2 >= 80 ? 'hi' : sc2 >= 50 ? 'mid' : 'lo'], { names });
        }
      }
    });
  }
  // hasta sunumu: asistan muayene ettiği yatak hastasını anlatır; dosyayı birlikte açarsınız
  function present(k) {
    const fresh = (q) => q && q.c && !q.cs && q.seenCid !== q.c.id;   // dosyasına baktığın hastayı yeniden anlatmaz
    const w = idle[k], p = (w && w.p && beds().includes(w.p) && fresh(w.p)) ? w.p : beds().find(fresh);
    if (!p || !p.c) return false;
    last = 'pres';
    go(k, async (names) => {
      const c = p.c, v = c.vit || [], L = D.pres[k], first = String(c.story || '').split(/(?<=\.)\s/).slice(0, 2).join(' ');
      const pr = PRES[c.id], bn = bedNo(p);   // sesli özet (tools/make_pres_vo.py)
      if (pr) await speak([L.o, ['j', `Hocam, ${bn} numaradaki hasta.`, `jr_bed_${k}_${bn}`], ['j', pr[1], `jr_pc_${k}_${pr[0]}`]], { names });
      else await speak([L.o, ['j', `${bn} numarada ${c.age} yaşında ${String(c.sex || '').toLocaleLowerCase('tr-TR')} hasta: ${c.cc}. Nabız ${v[0] ?? '–'}, tansiyon ${v[1] ?? '–'}, satürasyon ${v[2] ?? '–'}. ${first}`, null]], { names });
      const i = await choose([{ me: L.p0 }, { me: L.p1 }]);
      await speak([i === 0 ? L.p0 : L.p1, i === 0 ? L.r0 : L.r1], { names });
      if (i === 0 && !G.modal && p.c === c) G.clinic.startCase(p);
      else G.hud.toast('ASİSTAN', `Yatak ${bedNo(p)}: tetkikler istendi, hasta monitörde. Dosyayı E ile açabilirsin.`, '');
    });
    return true;
  }
  return {
    _idle: idle,
    // yanına gidip E: muayene ettiği hastayı hemen anlatır
    // order yazarı: o yataktaki asistan
    whoAt(p) { for (const [k, w] of Object.entries(idle)) if (w.p === p) return J[k].name; return null; },
    interact(pos, pressed) {
      if (active || !G.started || G.modal || G.clinicOpen || consultBusy() || sub()) return null;
      for (const [k, w] of Object.entries(idle)) {
        if (w.busy || !w.p || !w.h.root.visible) continue;
        if (w.p.c && w.p.seenCid === w.p.c.id && !w.supP) continue;   // dosyaya zaten baktın: sunum yok
        if (Math.hypot(pos.x - w.h.root.position.x, pos.z - w.h.root.position.z) > 1.5) continue;
        if (w.supP) return `${J[k].name} Yatak ${bedNo(w.p)}'deki hastayı yönetiyor (senin denetiminde)`;
        const need = SPEED[k] || 25;   // Berk çabuk hazır, Dilara titiz: daha uzun muayene eder
        if ((w.atBed || 0) < need) return `${J[k].name} hâlâ muayene ediyor · ${Math.ceil(need - (w.atBed || 0))} sn`;
        const lv = lessons(J[k].name), canSup = lv >= 5 && G.clinic && G.clinic.supervise && w.p && w.p.c && w.p.away <= 0 && !w.p.sup;
        if (pressed && present(k)) return null;
        if (canSup && (G.input.pressed('KeyF'))) { if (G.clinic.supervise(w.p, J[k].name, (p) => { w.supP = null; })) { w.supP = w.p; } return null; }
        return `<b>E</b> ${J[k].name}: "Yatak ${bedNo(w.p)}'deki hastayı anlat"${canSup ? ` · <b>F</b> hastayı ${J[k].name.replace('Asistan ', '')} yönetsin (denetimli)` : ''}`;
      }
      return null;
    },
    update(dt) {
      if (!G.started) return;
      if (G.modal || G.clinicOpen || (G.vo && G.vo.playing)) lastBusy = performance.now();
      if (G.inHospital) updIdle(dt);
      if (active) return;
      if (!erNear()) { inER = 0; return; }
      inER += dt; next -= dt;
      if (next > 0 || inER < 15 || !quiet()) return;
      const ks = Object.keys(J), k = ks[(Math.random() * ks.length) | 0];
      if (last !== 'pres' && Math.random() < 0.5 && present(k)) return;
      const pool = D.scen.filter((s) => s.id !== last); run(pool[(Math.random() * pool.length) | 0]);
    },
    run: (id) => (id === 'pres' ? present(Object.keys(J)[0]) : run(D.scen.find((s) => s.id === id) || D.scen[0])),
  };
}
