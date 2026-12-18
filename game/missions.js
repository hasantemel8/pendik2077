import { ecgWave } from './util.js';
// Görevler, işaretler, toplanabilirler ve defibrilatör mini oyunu.
import * as THREE from 'three';
import { Vehicle } from './vehicles.js';
import { SEA } from './world.js';

/* ---------------- işaretler ---------------- */
const markerGeo = new THREE.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, 0.5, 0);
const ringGeo = new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2);
const chevGeo = new THREE.ConeGeometry(0.45, 0.8, 4).rotateX(Math.PI);
function markerMat(c) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(c).multiplyScalar(1.8) }, uT: { value: 0 } },
    vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 uC; uniform float uT; varying float vY; void main(){ float a = (1.0-vY)*(0.55+0.2*sin(uT*4.0-vY*8.0)); gl_FragColor = vec4(uC, a); }' });
}
export function makeMarker(G, pos, color = '#ffd84a', r = 2.2, label = '') {
  const g = new THREE.Group(); g.position.copy(pos).setY(0.05);
  const mat = markerMat(color);
  const cyl = new THREE.Mesh(markerGeo, mat); cyl.scale.set(r, 2.2, r); g.add(cyl);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.5), transparent: true, opacity: 0.9, toneMapped: false })); ring.scale.setScalar(r); ring.position.y = 0.04; g.add(ring);
  const ch = new THREE.Mesh(chevGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), toneMapped: false })); ch.position.y = 3.6; g.add(ch);
  G.scene.add(g);
  const m = { pos: g.position, group: g, r, color, label, mat, chev: ch, mission: !!(G.missions && G.missions.active), remove() { G.scene.remove(g); const i = G.markers.indexOf(m); if (i >= 0) G.markers.splice(i, 1); } };
  G.markers.push(m);
  return m;
}

/* ---------------- defibrilatör mini oyunu ---------------- */
export function createDefib(G) {
  const box = document.getElementById('defib'), cv = document.getElementById('ecg'), cx = cv.getContext('2d'), info = document.getElementById('dshocks');
  (G.modalWho || (G.modalWho = [])).push(() => on || !box.classList.contains('hidden'));
  let armT = 0, on = false, need = 3, hits = 0, miss = 0, pos = 0, dir = 1, speed = 1, zone = [0.4, 0.55], cb = null, t = 0, done = 0, hist = [];
  const newZone = () => { const w = 0.16 - hits * 0.03; const s = 0.1 + Math.random() * (0.8 - w); zone = [s, s + w]; speed = 0.9 + hits * 0.35 + Math.random() * 0.3; };
  const D = {
    get on() { return on; },
    start(n, fn) { armT = performance.now() + 350; on = true; need = n; hits = 0; miss = 0; pos = 0; dir = 1; cb = fn; done = 0; hist = []; newZone(); box.classList.remove('hidden'); G.modal = true; document.exitPointerLock?.(); },
    shock() {
      if (!on || done) return;
      G.audio.shock(); G.shake(0.25);
      if (pos >= zone[0] && pos <= zone[1]) { hits++; G.audio.beep(1400, 0.1); if (hits >= need) { done = 1.6; G.audio.beep(880, 0.6, 0.2); } else newZone(); }
      else { miss++; G.audio.beep(200, 0.3); if (miss >= 3) { done = -1.2; } }
    },
    update(dt) {
      if (!on) return;
      t += dt;
      if (done > 0) { done -= dt; if (done <= 0) { end(true); return; } }
      else if (done < 0) { done += dt; if (done >= 0) { end(false); return; } }
      else { pos += dir * speed * dt; if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; } }
      if (performance.now() > armT && (G.input.pressed('Space') || G.input.pressed('KeyE') || G.input.mousePressed || G.input.tbPressed('act') || G.input.tbPressed('fire'))) D.shock();
      // çizim
      const w = cv.width, h = cv.height; cx.fillStyle = 'rgba(2,6,4,0.35)'; cx.fillRect(0, 0, w, h);
      cx.strokeStyle = 'rgba(40,120,60,0.25)'; cx.lineWidth = 1;
      for (let x = 0; x < w; x += 20) { cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x, h); cx.stroke(); }
      const sinus = done > 0;
      const yv = sinus ? ecgSinus(t) : ecgVF(t, hits);
      hist.push(yv); if (hist.length > w / 2) hist.shift();
      cx.strokeStyle = sinus ? '#3f8' : miss ? '#ff4060' : '#3f8'; cx.lineWidth = 2.5; cx.shadowColor = cx.strokeStyle; cx.shadowBlur = 8; cx.beginPath();
      hist.forEach((v, i) => { const x = i * 2, y = h * 0.42 - v * h * 0.3; i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.stroke(); cx.shadowBlur = 0;
      // şok çubuğu
      const by = h - 34; cx.fillStyle = '#111'; cx.fillRect(20, by, w - 40, 18);
      cx.fillStyle = '#2f9'; cx.fillRect(20 + zone[0] * (w - 40), by, (zone[1] - zone[0]) * (w - 40), 18);
      cx.fillStyle = '#fff'; cx.fillRect(20 + pos * (w - 40) - 3, by - 6, 6, 30);
      info.textContent = `Şok: ${hits}/${need} · Hata: ${miss}/3` + (sinus ? ' · SİNÜS RİTMİ!' : '');
    },
  };
  function end(ok) { on = false; box.classList.add('hidden'); G.modal = false; const f = cb; cb = null; f && f(ok); }
  return D;
}
function ecgVF(t, k) { return Math.sin(t * 23) * 0.35 + Math.sin(t * 37 + 1) * 0.25 * (1 - k * 0.2) + Math.sin(t * 11) * 0.2; }
function ecgSinus(t) { return ecgWave(t, 78) * 1.2; }

/* ---------------- görev yöneticisi ---------------- */
export function createMissions(G) {
  // ---- görev noktası: araçtan in, sarı alanın içinde 2.5 sn bekle (ilerleme halkası) ----
  const DW = { key: null, t: 0, seen: 0 };
  const dwEl = document.createElement('div');
  dwEl.style.cssText = 'position:fixed;left:50%;bottom:22%;transform:translateX(-50%);display:none;align-items:center;gap:10px;padding:8px 14px 8px 8px;border-radius:30px;background:rgba(10,12,16,.72);color:#fff;font:600 14px system-ui,sans-serif;z-index:40;pointer-events:none;text-shadow:0 1px 2px #000';
  dwEl.innerHTML = '<div class="dwr" style="width:34px;height:34px;border-radius:50%"></div><span class="dwt"></span>';
  document.body.appendChild(dwEl);
  const dwShow = (k, txt, col = '#ffd84a') => { dwEl.style.display = 'flex'; dwEl.querySelector('.dwr').style.background = `conic-gradient(${col} ${Math.round(k * 360)}deg, rgba(255,255,255,.18) 0)`; dwEl.querySelector('.dwt').textContent = txt; DW.seen = 2; };
  setInterval(() => { if (DW.seen > 0 && --DW.seen === 0) dwEl.style.display = 'none'; }, 120);
  // pos: hedef, r: yarıçap (yatay). Döner: { ok, inside, ride, d }
  function dwell(pos, r = 3, need = 2.5, key = pos) {
    const P = G.player, ride = !!(P.vehicle || P.craft);
    const pp = P.vehicle ? P.vehicle.pos : P.pos, d = Math.hypot(pp.x - pos.x, pp.z - pos.z);
    const inside = d < r;
    if (!inside || ride || P.dead || G.modal) {
      if (DW.key === key) { DW.key = null; DW.t = 0; }
      if (inside && ride && !G.modal) dwShow(0, 'Araçtan in (F) ve sarı alanda bekle');
      return { ok: false, inside, ride, d };
    }
    if (DW.key !== key) { DW.key = key; DW.t = 0; }
    DW.t += G.dt || 0.016;
    dwShow(Math.min(1, DW.t / need), 'Bekle…');
    if (DW.t >= need) { DW.key = null; DW.t = 0; dwEl.style.display = 'none'; DW.seen = 0; return { ok: true, inside, ride, d }; }
    return { ok: false, inside, ride, d };
  }
  G.dwell = dwell; G.dwellRing = dwShow;
  const W = G.world, Hs = W.H;
  let active = null;
  const def = [
    { id: 'amb', title: '112 ÇAĞRISI', color: '#ffd84a', pos: new THREE.Vector3(65, 0, -8), desc: 'Ambulansla yaralıyı al, ACİL\'e yetiştir.', run: ambulanceMission },
    { id: 'kod', title: 'KOD MAVİ', color: '#ff3355', pos: Hs.acilDoor.clone().setZ(-27.5), desc: 'Acil serviste kalp durması! İçeri gir.', run: codeBlue },
    { id: 'kan', title: 'KAN KURYESİ', color: '#19f0ff', pos: new THREE.Vector3(-30, 0, -17), desc: 'Kan torbalarını zamanında ulaştır.', run: bloodCourier },
    { id: 'org', title: 'ORGAN KAÇAKÇILARI', color: '#ff2bd6', pos: new THREE.Vector3(-180, 0, -4), desc: 'Kaynarca Biyotek\'in kara minibüsünü durdur.', run: organHunt },
  ];
  /* telsiz çağrısı: halka yok, aktif görev yokken aralıklı yan görev gelir */
  let callT = 150 + Math.random() * 60, call = null, callLeft = 0, lastId = null;
  const radioEl = document.createElement('div'); radioEl.id = 'radio112';
  radioEl.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:84px;z-index:20;display:none;align-items:center;gap:8px;padding:9px 14px;border-radius:12px;background:rgba(8,10,18,.9);border:1px solid #ffd84a;color:#fff;font:600 15px Rajdhani,system-ui;box-shadow:0 0 18px rgba(255,216,74,.35);pointer-events:none';
  document.body.appendChild(radioEl);
  const kbdCss = 'font:800 12px Orbitron,system-ui;background:#ffd84a;color:#000;border-radius:4px;padding:2px 6px';
  function hideCall() { call = null; radioEl.style.display = 'none'; }
  function pickCall() {
    let pool = def.filter((d) => d.id !== lastId);
    if (G.inHospital && Math.random() < 0.6) { const h = pool.filter((d) => d.id === 'kod' || d.id === 'amb'); if (h.length) pool = h; }
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function offerCall(d) {
    call = d || pickCall(); callLeft = 25; lastId = call.id;
    G.audio.mission && G.audio.mission();
    G.hud.toast('📻 112 TELSİZ · ' + call.title, call.desc);
    radioEl.innerHTML = `📻 <b style="color:${call.color}">112 TELSİZ</b> · ${call.title} · <kbd style="${kbdCss}">K</kbd> kabul · <kbd style="${kbdCss}">L</kbd> reddet <span style="opacity:.6"></span>`;
    radioEl.style.display = 'flex';
  }
  function storyBusy() {
    const st = G.story;
    if (st && (st.shift || (st.S && st.S.shift))) return true;
    const ph = document.getElementById('phone');
    return !!(ph && ph.classList.contains('on'));
  }
  function callTick(dt) {
    radioEl.style.visibility = G.clinicOpen || G.modal ? 'hidden' : '';
    if (call) {
      if (active || G.player.dead) { hideCall(); return; }
      if (G.modal || G.clinicOpen) return;
      callLeft -= dt;
      const sp = radioEl.lastElementChild; if (sp) sp.textContent = Math.ceil(callLeft) + ' sn';
      if (G.input.pressed('KeyK')) { const d = call; hideCall(); begin(d); return; }
      if (G.input.pressed('KeyL') || callLeft <= 0) {
        G.hud.toast('112 TELSİZ', callLeft <= 0 ? 'Çağrı cevapsız kaldı, başka ekibe verildi.' : 'Çağrı reddedildi.');
        hideCall(); callT = 120 + Math.random() * 60;
      }
      return;
    }
    if (active || !G.started || G.modal || G.clinicOpen || G.player.dead || storyBusy()) return;
    callT -= dt;
    if (callT <= 0) offerCall();
  }
  const M = { dwell, get text() { return mText; }, get active() { return active; }, get callT() { return callT; }, get call() { return call; }, forceCall(id) { callT = 0; offerCall(id ? def.find((d) => d.id === id) : null); } };
  let timer = null, obj = null, mText = '';
  const hudUpdate = () => G.hud.mission(active ? active.title : null, mText, timer);
  function begin(d) {
    active = { ...d }; timer = null; mText = d.desc; if (!d.silentEnd) G.audio.mission();
    if (!d.quiet) G.hud.big(d.title, d.desc, 'good', 3);
    active.gen = d.run(); active.gen.next();
    hudUpdate();
  }
  function finish(ok, reward = 0, msg = '') {
    if (!active) return;
    if (ok && active.silentEnd) { /* hikâye girişi: 'görev tamam' gösterme */ }
    else if (ok) { G.money += reward; G.audio.money(); G.hud.big('GÖREV TAMAM', `+₺${reward.toLocaleString('tr-TR')} ${msg}`, 'good', 4); G.stats.missions++; }
    else { G.audio.fail(); G.hud.big('GÖREV BAŞARISIZ', msg, 'bad', 3.5); }
    if (obj && obj.remove) obj.remove(); obj = null; G.target = null; G.chaseTarget = null; G.chaseLabel = null;
    const cb = active.onEnd;
    active = null; timer = null; mText = ''; hudUpdate();
    callT = 240 + Math.random() * 120; hideCall();
    cleanup.forEach((f) => f()); cleanup.length = 0;
    if (cb) cb(ok);
  }
  const cleanup = [];
  // görev akışı jeneratörlerle: her karede next(dt) çağrılır, true dönerse bitti
  function* ambulanceMission() {
    let level = 1, total = 0;
    while (true) {
      // ambulansa bin
      while (!(G.player.vehicle && G.player.vehicle.kind === 'ambulance')) { mText = 'Bir ambulansa bin (F). ACİL girişinde park halinde.'; G.target = nearestAmb(); yield; }
      G.player.vehicle.sirenOn = true;
      const spot = randomSidewalk(160 + level * 30, 360);
      const pt = G.spawnPed(spot.x, spot.z); if (pt) { pt.kill(false, false); pt.reviveable = false; pt.mission = true; }
      obj = makeMarker(G, spot, '#ffd84a', 4); G.target = spot;
      timer = 70 + level * 6; mText = `Çağrı #${level}: Yaralı ${W.zoneName(spot.x, spot.z)} bölgesinde. Siren açık, bas gaza!`;
      G.hud.toast('112 MERKEZ', `Seviye ${level}: ${['Motor kazası', 'Düşme, kafa travması', 'Göğüs ağrısı', 'Bıçaklanma', 'Bilinci kapalı hasta'][level % 5]}.`);
      let outT = 0;
      while (true) {
        timer -= G.dt;
        const v = G.player.vehicle;
        const w = dwell(spot, 4.5);
        if (w.ok) break;
        if (!v || v.kind !== 'ambulance') { if (w.d < 9) { outT = 0; mText = 'Sarı alanda bekle: yaralıyı sedyeye alıyorsun…'; } else { outT += G.dt; mText = `Ambulansa geri dön! ${Math.ceil(10 - outT)} sn`; if (outT > 10) { if (pt) pt.dispose(), G.removePed(pt); finish(false, 0, 'Ambulansı terk ettin.'); return; } } }
        else { outT = 0; mText = w.inside ? 'Ambulanstan in (F), sarı alanda bekle' : `Yaralıya ulaş: ${Math.round(w.d)} m`; }
        if (timer <= 0) { if (pt) G.removePed(pt); finish(false, 0, 'Hasta kaybedildi… Zaman doldu.'); return; }
        yield;
      }
      if (pt) G.removePed(pt);
      obj.remove(); G.audio.pickup();
      G.hud.toast('HASTA YÜKLENDİ', 'Sedye içeride. Şimdi ACİL\'e!', 'good');
      obj = makeMarker(G, Hs.acilMarker, '#ff3355', 4); G.target = Hs.acilMarker; timer += 45;
      outT = 0;
      while (true) {
        timer -= G.dt;
        const v = G.player.vehicle;
        const w = dwell(Hs.acilMarker, 4.5);
        if (w.ok) break;
        if (!v || v.kind !== 'ambulance') { if (w.d < 9) { outT = 0; mText = 'Sarı alanda bekle: hastayı ACİL ekibine teslim ediyorsun…'; } else { outT += G.dt; mText = `Hasta ambulansta! Geri dön: ${Math.ceil(10 - outT)} sn`; if (outT > 10) { finish(false, 0, 'Hastayı yolda bıraktın.'); return; } } }
        else { outT = 0; mText = w.inside ? 'Ambulanstan in (F), sarı alanda bekle' : `Hastayı ACİL'e getir: ${Math.round(w.d)} m · Sert sürüş hastayı sarsar!`; }
        if (timer <= 0) { finish(false, 0, 'Hasta yolda kaybedildi.'); return; }
        yield;
      }
      const pay = 400 + level * 150 + Math.round(timer) * 8;
      total += pay; G.money += pay; G.stats.saved++; G.audio.money();
      G.hud.big(`HASTA KURTARILDI`, `+₺${pay} · Seri: ${level}`, 'good', 3);
      obj.remove(); obj = null; timer = null; level++;
      if (level > 5) { finish(true, 1500, 'Gecenin ambulans kahramanı!'); return; }
      mText = 'Yeni çağrı geliyor…';
      let w = 2.5; while (w > 0) { w -= G.dt; yield; }
    }
  }
  function nearestAmb() { let b = null, bd = 1e9; for (const v of G.vehicles) if (v.kind === 'ambulance' && v.hp > 0) { const d = v.pos.distanceTo(G.player.pos); if (d < bd) { bd = d; b = v; } } if (!b) b = G.spawnVehicle('ambulance', 55, -19, 0); return b.pos; }

  function* codeBlue() {
    while (!G.inAcil) { mText = 'ACİL servisin içine gir (kırmızı kapı).'; G.target = Hs.acilDoor; yield; }
    G.target = null;
    const I = G.interior;
    const order = [...I.beds.keys()].sort(() => Math.random() - 0.5).slice(0, 3);
    timer = 95; let saved = 0;
    for (const bi of order) {
      const b = I.beds[bi]; b.state = 'arrest';
      G.hud.toast('HİPOKRAT-9', `Yatak ${bi + 1}: VF ritmi! Monitör alarm veriyor.`, 'bad');
      G.audio.beep(600, 0.5, 0.3);
      let fixing = false, res = null;
      while (true) {
        timer -= G.modal ? 0 : G.dt;
        if (timer <= 0) { I.beds.forEach((x) => (x.state = 'ok')); finish(false, 0, 'Kod mavi kaybedildi.'); return; }
        if (!G.inHospital) { I.beds.forEach((x) => (x.state = 'ok')); finish(false, 0, 'Hastaneyi terk ettin.'); return; }
        const d = G.player.pos.distanceTo(b.world);
        mText = `Kırmızı yanıp sönen yatağa koş (${saved}/3)`;
        if (!fixing && d < 2.4) { G.hud.prompt('<b>E</b> defibrilatörü hazırla'); if (G.input.pressed('KeyE') || G.input.tbPressed('act')) { fixing = true; G.hud.prompt(null); G.defib.start(3, (ok) => (res = ok)); } }
        else if (!fixing) G.hud.prompt(null);
        if (res === true) break;
        if (res === false) { fixing = false; res = null; timer -= 8; G.hud.toast('HATA', 'Şok zamanlaması kaçtı! -8 sn. Tekrar dene.', 'bad'); }
        yield;
      }
      b.state = 'saved'; saved++; G.stats.saved++; G.audio.money(); G.hud.toast('NABIZ VAR!', 'Sinüs ritmi geri döndü. Hemşire alkışlıyor.', 'good');
    }
    setTimeout(() => I.beds.forEach((x) => (x.state = 'ok')), 4000);
    finish(true, 1500 + Math.round(timer) * 10, '3 hasta kurtarıldı!');
  }

  function* bloodCourier() {
    const legs = [
      { pos: new THREE.Vector3(-60, 0, SEA + 70), name: 'Pendik İskelesi — deniz ambulansı', t: 75 },
      { pos: new THREE.Vector3(300, 0, -318), name: 'Kurtköy yolu — özel klinik', t: 80 },
      { pos: new THREE.Vector3(-300, 0, 300), name: 'Batı Mahallesi — doğumhane', t: 75 },
    ];
    G.hud.toast('KAN BANKASI', 'Soğuk zincir! Torbalar 0 Rh(-). Her durakta süre eklenir.');
    let i = 0;
    for (const L of legs) {
      obj = makeMarker(G, L.pos, '#19f0ff', 3.5); G.target = L.pos; timer = (timer || 0) + L.t;
      while (true) {
        timer -= G.dt;
        const pp = G.player.vehicle ? G.player.vehicle.pos : G.player.pos;
        const d = pp.distanceTo(L.pos);
        mText = `Kan torbası → ${L.name}: ${Math.round(d)} m`;
        if (d < 4.5 && (!G.player.vehicle || G.player.vehicle.speed < 4)) break;
        if (timer <= 0) { finish(false, 0, 'Kan torbaları ısındı, bozuldu.'); return; }
        yield;
      }
      obj.remove(); obj = null; i++; G.audio.pickup(); G.money += 300; G.hud.toast('TESLİM', `${i}/3 durak · +₺300`, 'good');
    }
    finish(true, 1200 + Math.round(timer) * 10, 'Soğuk zincir kırılmadı.');
  }

  function* organHunt() {
    const sp = randomRoad(220, 320);
    const van = G.spawnVehicle('van', sp.x, sp.z, Math.random() * 6.28);
    van.driver = 'npc'; van.mode = 'flee'; van.hp = 260; van.spec = { ...van.spec, maxV: 40, hp: 260 };
    van.fleeTarget = randomRoad(250, 400);
    G.chaseTarget = van;
    cleanup.push(() => { if (G.vehicles.includes(van) && van.hp > 0) G.removeVehicle(van); });
    G.hud.toast('İSTİHBARAT', 'Siyah minibüste çalıntı böbrekler var. Çarparak ya da ateş ederek durdur!', 'bad');
    timer = 150;
    while (van.hp > 0) {
      timer -= G.dt; G.target = van.pos;
      if (van.pos.distanceTo(van.fleeTarget) < 25) van.fleeTarget = randomRoad(150, 400, van.pos);
      const d = (G.player.vehicle ? G.player.vehicle.pos : G.player.pos).distanceTo(van.pos);
      mText = `Kara minibüsü durdur! Hasar: ${Math.max(0, Math.round(100 - van.hp / 2.6))}% · ${Math.round(d)} m`;
      if (d > 450) { finish(false, 0, 'Kaçakçılar kayboldu.'); return; }
      if (timer <= 0) { finish(false, 0, 'Organlar sınırı geçti.'); return; }
      yield;
    }
    G.chaseTarget = null;
    G.hud.toast('MİNİBÜS DURDU', 'Organ çantası yerde! Al ve ACİL\'e götür.', 'good');
    const bag = van.pos.clone().add(new THREE.Vector3(3, 0, 0));
    obj = makeMarker(G, bag, '#ff2bd6', 2); G.target = bag;
    while (!dwell(bag, 3.5).ok) { timer -= G.dt; mText = 'Organ çantasını al (araçtan in, işarette bekle).'; if (timer <= 0) { finish(false, 0, 'Organlar bozuldu.'); return; } yield; }
    obj.remove(); G.audio.pickup(); timer += 60;
    obj = makeMarker(G, Hs.acilMarker, '#ff3355', 4); G.target = Hs.acilMarker;
    while (!dwell(Hs.acilMarker, 4.5).ok) { timer -= G.dt; mText = 'Organları ACİL\'e yetiştir — nakil ekibi bekliyor!'; if (timer <= 0) { finish(false, 0, 'Nakil penceresi kapandı.'); return; } yield; }
    G.stats.saved += 2;
    finish(true, 3000, 'İki nakil hastası yaşayacak!');
  }

  // görev noktaları sadece ana caddelerde (genişlik ≥ 14 m): dar ara sokaklara araçla girilemiyor
  const WIDE = 14;
  const wideEdges = () => W.edges.filter((e) => e.w >= WIDE && !W.nodes[e.a].hill && !W.nodes[e.b].hill);
  const clear = (x, z, r) => !W.collideCircle(new THREE.Vector3(x, 0, z), r, 0, 1.8);
  // en yakın ana cadde kaldırımı (açık alan); p dar sokakta/bina arasındaysa oraya taşınır
  function snapWide(p, keepIfWide = true) {
    if (!p || p.z > SEA - 12) return p;
    if (Math.abs(p.x) < 110 && p.z > -115 && p.z < 5) return p;             // hastane kampüsü
    if (G.terrain && G.terrain.inHills && G.terrain.inHills(p.x, p.z)) return p;
    let best = null, bd = 1e9;
    for (const e of W.edges) {
      const A = W.nodes[e.a], B = W.nodes[e.b], L = e.len || Math.hypot(B.x - A.x, B.z - A.z), dx = (B.x - A.x) / L, dz = (B.z - A.z) / L;
      const t = Math.max(0, Math.min(L, (p.x - A.x) * dx + (p.z - A.z) * dz)), qx = A.x + dx * t, qz = A.z + dz * t, d = Math.hypot(p.x - qx, p.z - qz);
      if (d < bd) { bd = d; best = { e, wide: e.w >= WIDE }; }
    }
    if (keepIfWide && best && best.wide && bd < best.e.w / 2 + 6 && clear(p.x, p.z, 1.2)) return p;
    let out = null; bd = 1e9;
    for (const e of wideEdges()) {
      const A = W.nodes[e.a], B = W.nodes[e.b], L = e.len || Math.hypot(B.x - A.x, B.z - A.z), dx = (B.x - A.x) / L, dz = (B.z - A.z) / L;
      const t = Math.max(14, Math.min(L - 14, (p.x - A.x) * dx + (p.z - A.z) * dz));
      for (const sd of [1, -1]) {
        const off = sd * (e.w / 2 + 2.2), x = A.x + dx * t - dz * off, z = A.z + dz * t + dx * off, d = Math.hypot(p.x - x, p.z - z);
        if (d < bd && z < SEA - 10 && clear(x, z, 1.0)) { bd = d; out = new THREE.Vector3(x, 0, z); }
      }
    }
    if (out) p.copy(out);
    return p;
  }
  G.snapWide = snapWide;
  function randomSidewalk(min, max) {
    const es = wideEdges();
    for (let k = 0; k < 80; k++) {
      const e = es[Math.floor(Math.random() * es.length)], A = W.nodes[e.a], B = W.nodes[e.b], L = Math.hypot(B.x - A.x, B.z - A.z);
      if (L < 40) continue;
      const dx = (B.x - A.x) / L, dz = (B.z - A.z) / L, t = 18 + Math.random() * (L - 36), off = (Math.random() < 0.5 ? 1 : -1) * (e.w / 2 + 2.2);
      const p = new THREE.Vector3(A.x + dx * t - dz * off, 0, A.z + dz * t + dx * off);
      const d = p.distanceTo(Hs.acilMarker);
      if (d > min && d < max && p.z < SEA - 10 && clear(p.x, p.z, 1.0)) return p;
    }
    return snapWide(new THREE.Vector3(120, 0, 120), false);
  }
  function randomRoad(min, max, from = G.player.pos) {
    for (let k = 0; k < 60; k++) {
      const n = W.nodes[Math.floor(Math.random() * W.nodes.length)];
      if (n.hill || (G.terrain && G.terrain.inHills && G.terrain.inHills(n.x, n.z))) continue;   // tepe yolları: görev aracı oraya gitmesin
      if (!W.edges.some((e) => (e.a === n.id || e.b === n.id) && e.w >= WIDE)) continue;          // ana cadde kavşağı
      const p = new THREE.Vector3(n.x, 0, n.z), d = p.distanceTo(from);
      if (d > min && d < max) return p;
    }
    return new THREE.Vector3(0, 0, 120);
  }

  M.update = (dt) => {
    for (const m of G.markers) { m.mat.uniforms.uT.value = G.t; m.chev.position.y = 3.4 + Math.sin(G.t * 3) * 0.3; m.chev.rotation.y += dt * 2; }
    if (active) {
      if (call) hideCall();
      const r = active.gen.next();
      hudUpdate();
      return;
    }
    callTick(dt);
  };
  M.fail = (msg) => finish(false, 0, msg);
  // hikâye görevleri için dış API
  M.begin = begin;
  M.api = {
    finish, text: (t) => { mText = t; }, get timer() { return timer; }, set timer(v) { timer = v; },
    setObj: (o) => { if (obj && obj.remove) obj.remove(); obj = o; }, cleanup, randomRoad, randomSidewalk,
    marker: (p, c, r, l) => makeMarker(G, p, c, r, l),
  };
  return M;
}

/* ---------------- toplanabilirler ---------------- */
export function createPickups(G) {
  const items = [];
  const types = {
    hp: { color: 0x3bff7a, label: 'SİMİT +40 CAN', apply: () => (G.player.hp = Math.min(100, G.player.hp + 40)) },
    armor: { color: 0x3bb0ff, label: 'KEVLAR YELEK', apply: () => (G.player.armor = 100) },
    ammo: { color: 0xffd84a, label: 'MERMİ +24', apply: () => { G.player.ammo += 24; G.hud.weapon(); } },
    cash: { color: 0x7dff9a, label: '₺ PARA ÇANTASI', apply: () => (G.money += 250 + Math.floor(Math.random() * 400)) },
  };
  const geos = { hp: new THREE.TorusGeometry(0.35, 0.14, 10, 20), armor: new THREE.BoxGeometry(0.55, 0.7, 0.2), ammo: new THREE.BoxGeometry(0.4, 0.3, 0.5), cash: new THREE.BoxGeometry(0.6, 0.4, 0.25) };
  const spots = [];
  for (const b of G.world.blocks) { spots.push([b.x0, (b.z0 + b.z1) / 2]); if (Math.random() < 0.5) spots.push([(b.x0 + b.x1) / 2, b.z1]); }
  spots.forEach(([x, z], i) => {
    if (z > SEA - 5) return;
    const t = ['hp', 'hp', 'cash', 'ammo', 'armor', 'cash'][i % 6];
    const m = new THREE.Mesh(geos[t], new THREE.MeshStandardMaterial({ color: types[t].color, emissive: types[t].color, emissiveIntensity: 1.6, roughness: 0.3 }));
    m.position.set(x, 1, z); G.scene.add(m);
    items.push({ m, t, pos: m.position, cd: 0 });
  });
  return {
    update(dt) {
      const pp = G.player.vehicle ? G.player.vehicle.pos : G.player.pos;
      for (const it of items) {
        if (it.cd > 0) { it.cd -= dt; if (it.cd <= 0) it.m.visible = true; continue; }
        it.m.rotation.y += dt * 2; it.m.position.y = 1 + Math.sin(G.t * 2 + it.pos.x) * 0.15;
        const dx = pp.x - it.pos.x, dz = pp.z - it.pos.z;
        if (dx * dx + dz * dz < 2.4) { types[it.t].apply(); it.m.visible = false; it.cd = 60; G.audio.pickup(); G.hud.toast('TOPLANDI', types[it.t].label, 'good'); }
      }
    },
  };
}
