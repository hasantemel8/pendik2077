// Tamamen sentez ses (WebAudio): şehir ambiyansı, yağmur, ayak sesi, motor/vites, lastik sesi, siren,
// silah, çarpışma, korna, hastane monitör bipleri, radyo (synthwave + arabesk-wave).
export function createAudio(G) {
  let ctx = null, master, comp, sfx, music, amb, ringBus = null, ringIv = null;
  let eng = null, screech = null, sirenOsc, sirenGain, rainG, humG, hospG, windG;
  const ok = () => ctx && ctx.state === 'running';
  function unlock() { if (ctx && ctx.state !== 'running') ctx.resume(); }
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => addEventListener(e, unlock, { passive: true }));

  function init() {
    if (ctx) { unlock(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0.9 * (G.settings ? G.settings.vol : 1); master.connect(comp);
    sfx = ctx.createGain(); sfx.gain.value = 1; sfx.connect(master);
    music = ctx.createGain(); music.gain.value = 0; music.connect(master);
    amb = ctx.createGain(); amb.gain.value = 1; amb.connect(master);
    const nb = noiseBuf(3);
    const loop = (filterType, freq, q, gain, dest = amb) => {
      const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; s.playbackRate.value = 0.7 + Math.random() * 0.6;
      const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = gain; s.connect(f); f.connect(g); g.connect(dest); s.start(); return { g, f };
    };
    // ambiyans: yağmur (iki katman), uzak şehir uğultusu, rüzgâr
    rainG = loop('highpass', 3200, 0.5, 0.03).g; const rb = loop('bandpass', 900, 0.6, 0.012); G._rainB = rb.g;
    humG = loop('lowpass', 160, 0.7, 0.1).g;
    const w = loop('bandpass', 400, 3, 0.04); windG = w.g; G._wind = w.f;
    hospG = ctx.createGain(); hospG.gain.value = 0; hospG.connect(amb);
    const hvac = ctx.createBufferSource(); hvac.buffer = nb; hvac.loop = true; const hf = ctx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 300;
    hvac.connect(hf); hf.connect(hospG); hvac.start();
    // motor: 3 osilatör + gürültü (emme), filtre gaza göre açılır
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'sine';
    const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 600; ef.Q.value = 2;
    const eg = ctx.createGain(); eg.gain.value = 0;
    const m1 = ctx.createGain(); m1.gain.value = 0.5; const m2 = ctx.createGain(); m2.gain.value = 0.35; const m3 = ctx.createGain(); m3.gain.value = 0.8;
    o1.connect(m1); o2.connect(m2); o3.connect(m3); m1.connect(ef); m2.connect(ef); m3.connect(ef); ef.connect(eg); eg.connect(sfx);
    o1.start(); o2.start(); o3.start();
    eng = { o1, o2, o3, ef, eg };
    const sc = loop('bandpass', 1400, 4, 0, sfx); screech = sc.g;
    // siren
    sirenOsc = ctx.createOscillator(); sirenOsc.type = 'triangle'; /* testere dişi çok tizdi: üçgen dalga + düşük geçiren */ sirenGain = ctx.createGain(); sirenGain.gain.value = 0;
    const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 1300; sf.Q.value = 0.4;
    sirenOsc.connect(sf); sf.connect(sirenGain); sirenGain.connect(sfx); sirenOsc.start();
    // SİLAH KANALI: doygunluk + şehir yankısı (üretilmiş dürtü yanıtı: erken yansımalar + 1.6 sn kuyruk)
    gunDry = ctx.createGain(); gunDry.gain.value = 1;
    const sat = ctx.createWaveShaper(); { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(2.4 * x) / Math.tanh(2.4); } sat.curve = c; sat.oversample = '2x'; }
    gunDry.connect(sat); sat.connect(sfx);
    gunWet = ctx.createGain(); gunWet.gain.value = 1;
    const conv = ctx.createConvolver(); { const sr = ctx.sampleRate, len = Math.floor(sr * 1.7), ir = ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) { const t = i / sr; d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 3.2) * (t < 0.012 ? t / 0.012 : 1) * 0.5; }
        for (const [tt, a] of [[0.045, 0.7], [0.09, 0.5], [0.16, 0.42], [0.27, 0.3], [0.41, 0.22], [0.63, 0.14]]) { const i0 = Math.floor((tt + ch * 0.007) * sr); for (let k = 0; k < 300; k++) d[i0 + k] += (Math.random() * 2 - 1) * a * Math.exp(-k / 70); } }
      conv.buffer = ir; }
    const wf = ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 3200;
    gunWet.connect(conv); conv.connect(wf); wf.connect(sfx);
    startRadio();
  }
  let gunDry = null, gunWet = null;
  // tek bir silah patlaması: crack (süpersonik/namlu ağzı çatlaması), blast (gaz), thump (göğüse vuran alt frekans), mekanik, yankı
  function gunshot(p, P) {
    if (!ok() || !gunDry) return;
    const l = listener(), dd = p && l ? l.distanceTo(p) : 0, near = Math.max(0, 1 - dd / 260) ** 1.25, close = Math.max(0, 1 - dd / 40);
    if (near < 0.01) return;
    const t = ctx.currentTime + Math.min(0.35, dd / 343) * 0.6, j = 0.94 + Math.random() * 0.12;   // ses hızı gecikmesi (hafifletilmiş)
    const nb = _nb || (_nb = noiseBuf(1.5));
    const burst = (dur, f0, f1, vol, type, q, dest, start = 0) => { const s = ctx.createBufferSource(); s.buffer = nb; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0 * j, t + start); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * j), t + start + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + start); g.gain.linearRampToValueAtTime(vol, t + start + 0.0015); g.gain.exponentialRampToValueAtTime(0.0008, t + start + dur);
      s.connect(f); f.connect(g); g.connect(dest); s.start(t + start, Math.random()); s.stop(t + start + dur + 0.05); return g; };
    const farLP = 600 + 9000 * close;   // uzaktan: tizler kaybolur, yankı baskın
    // 1) crack
    burst(P.crack, 9000, 2500, P.vc * (0.25 + close) * near, close > 0.2 ? 'highpass' : 'bandpass', 0.7, gunDry);
    // 2) blast (gaz genleşmesi)
    burst(P.blast, Math.min(farLP, 5200), 380, P.vb * near, 'lowpass', 0.9, gunDry);
    // 3) thump (alt frekans, yakında göğüste hissedilir)
    { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(P.f0 * j, t); o.frequency.exponentialRampToValueAtTime(P.f0 * 0.32, t + P.thump);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(P.vt * (0.3 + close) * near, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + P.thump); o.connect(g); g.connect(gunDry); o.start(t); o.stop(t + P.thump + 0.05); }
    // 4) mekanik (sürgü / mekanizma) yalnız yakında
    if (close > 0.5 && P.mech) burst(0.03, 3200, 2400, 0.18 * close, 'bandpass', 4, gunDry, 0.03);
    // 5) yankı: uzaklaştıkça daha ıslak
    const send = burst(P.blast * 1.4, 2200, 300, P.vb * (0.35 + (1 - close) * 0.9) * near, 'lowpass', 0.7, gunWet);
  }
  const GUN = {
    pistol: { crack: 0.012, blast: 0.16, thump: 0.13, f0: 150, vc: 0.9, vb: 1.1, vt: 0.9, mech: true },
    smg: { crack: 0.009, blast: 0.1, thump: 0.08, f0: 170, vc: 0.75, vb: 0.85, vt: 0.6, mech: false },
    rifle: { crack: 0.015, blast: 0.22, thump: 0.16, f0: 120, vc: 1.25, vb: 1.3, vt: 1.1, mech: false },
    shotgun: { crack: 0.02, blast: 0.38, thump: 0.3, f0: 90, vc: 0.9, vb: 1.6, vt: 1.5, mech: false },
  };
  function noiseBuf(sec) { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  let _nb;
  function noise(dur, freq, q, vol, type = 'bandpass', dest = sfx, decay = dur, when = 0) {
    if (!ok() || vol < 0.003) return; _nb = _nb || noiseBuf(1.5);
    const s = ctx.createBufferSource(); s.buffer = _nb; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); const t = ctx.currentTime + when; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + decay);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function tone(freq, dur, vol, type = 'sine', slide = 0, dest = sfx, when = 0) {
    if (!ok() || vol < 0.003) return; const o = ctx.createOscillator(); o.type = type; const g = ctx.createGain(); const t = ctx.currentTime + when;
    o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  const listener = () => (G.player ? (G.player.vehicle ? G.player.vehicle.pos : G.player.pos) : null);
  const dist = (p) => { const l = listener(); return p && l ? Math.max(0, 1 - l.distanceTo(p) / 110) ** 1.4 : 1; };

  // ---------- radyo ----------
  let radioOn = true, station = 0, step = 0, nextT = 0;
  const STATIONS = ['NEON FM 20.77', 'PENDİK ARABESK-WAVE', 'RADYO KAPALI'];
  const SC = [[0, 3, 5, 7, 10], [0, 1, 4, 5, 7, 8, 11]];
  function startRadio() {
    setInterval(() => {
      if (!ok()) return;
      const inCar = G.player && G.player.vehicle;
      const vol = station >= 2 ? 0 : inCar ? 0.3 : G.started ? 0.05 : 0.22;
      music.gain.setTargetAtTime(vol, ctx.currentTime, 0.5);
      if (vol === 0) return;
      while (nextT < ctx.currentTime + 0.25) {
        if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
        const bpm = station === 0 ? 104 : 92, st = 60 / bpm / 4, s = step % 64;
        const root = station === 0 ? [45, 41, 43, 40][Math.floor(s / 16)] : [50, 50, 48, 46][Math.floor(s / 16)];
        const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
        const at = nextT - ctx.currentTime;
        if (s % 4 === 0) tone(55, 0.25, 0.9, 'sine', 0.5, music, at);
        if (s % 8 === 4) noise(0.15, 1800, 0.7, 0.35, 'bandpass', music, 0.15, at);
        if (s % 2 === 1) noise(0.04, 8000, 1, 0.08, 'highpass', music, 0.04, at);
        if (s % 2 === 0) tone(hz(root - 12), st * 1.8, 0.35, 'sawtooth', 0, music, at);
        const sc = SC[station], deg = [0, 2, 4, 2, 3, 1, 4, 2][(s >> 1) % 8];
        if (station === 0 ? s % 2 === 1 : (s % 3 === 0)) tone(hz(root + 12 + sc[deg % sc.length] + (s % 16 > 11 ? 12 : 0)), st * 1.5, 0.12, station === 0 ? 'square' : 'triangle', 0, music, at);
        if (s % 16 === 0) for (const k of [0, 3, 7]) tone(hz(root + 12 + k), st * 14, 0.05, 'sawtooth', 0, music, at);
        step++; nextT += st;
      }
    }, 100);
  }

  let stepAcc = 0, beepT = 0, distantT = 3;
  const A = {
    init, get state() { return ctx ? ctx.state : 'none'; },
    setVolume(v) { if (master) master.gain.value = 0.9 * v; },
    engine() {},
    update(dt) {
      if (!ok()) return;
      const t = ctx.currentTime, P = G.player;
      const v = P && P.vehicle;
      // motor
      if (v) {
        const rpm = v.rpm || (900 + Math.abs(v.vf) * 120), thr = Math.abs(v.throttle || 0);
        // gövdeye göre motor karakteri: [perde, filtre parlaklığı, ses]
        const CH = { turbo: [0.62, 1.9, 1.35], gt: [0.58, 1.6, 1.25], pikap: [0.36, 0.6, 1.15], suv: [0.4, 0.75, 1.05], sedan: [0.44, 0.7, 1.0], sedan2: [0.44, 0.7, 1.0], wagon: [0.42, 0.65, 0.95], hatch: [0.5, 1.0, 0.9] };
        const ch = CH[v.skinName] || [v.kind === 'dolmus' || v.kind === 'ambulance' ? 0.42 : 0.5, 1, 1];
        const f = rpm / 60 * ch[0];
        eng.o1.frequency.setTargetAtTime(f, t, 0.03); eng.o2.frequency.setTargetAtTime(f * 0.5, t, 0.03); eng.o3.frequency.setTargetAtTime(f * 0.25, t, 0.03);
        eng.ef.frequency.setTargetAtTime((350 + thr * 1400 + rpm * 0.12) * ch[1], t, 0.05);
        eng.eg.gain.setTargetAtTime(v.hp > 0 ? (0.09 + thr * 0.11) * ch[2] : 0, t, 0.08);
        screech.gain.setTargetAtTime(Math.min(0.25, Math.max(0, (v.slip || 0) - 0.15) * 0.4), t, 0.05);
      } else { eng.eg.gain.setTargetAtTime(0, t, 0.15); screech.gain.setTargetAtTime(0, t, 0.05); }
      // ambiyans
      const inside = G.inside;
      const wk = G.wetK == null ? 1 : G.wetK; rainG.gain.setTargetAtTime((inside ? 0.004 : 0.03) * A.rainVol * wk, t, 0.4); G._rainB.gain.setTargetAtTime((inside ? 0.002 : 0.012) * A.rainVol * wk, t, 0.4);
      humG.gain.setTargetAtTime(inside ? 0.02 : 0.1, t, 0.4);
      hospG.gain.setTargetAtTime(G.inHospital ? 0.12 : 0, t, 0.4);
      windG.gain.setTargetAtTime(v ? Math.min(0.12, Math.abs(v.vf) * 0.003) : 0.03, t, 0.2);
      // uzaktan korna/siren
      if (!inside && !v && G.started) { distantT -= dt; if (distantT < 0) { distantT = 30 + Math.random() * 40; const r = Math.random();   // seyrek; araç içinde hiç (gereksiz dıt-dıt yok)
        if (r < 0.5) { tone(380, 0.3, 0.012, 'triangle'); tone(470, 0.3, 0.01, 'triangle'); } else if (r < 0.75) { for (let k = 0; k < 6; k++) tone(k % 2 ? 900 : 700, 0.45, 0.012, 'triangle', 1, sfx, k * 0.45); } else noise(1.2, 120, 0.5, 0.05, 'lowpass'); } }
      // ayak sesleri
      if (P && !v && !P.dead && P.pos.y < 0.05) {
        const sp = Math.hypot(P.vel.x, P.vel.z);
        if (sp > 0.5) { stepAcc += dt * (sp > 4.5 ? 3.0 : 1.9) * Math.min(1.4, sp / 2.6 + 0.4); if (stepAcc > 1) { stepAcc = 0; A.step(inside); } }
      }
      // siren
      let sd = 999; const pp = listener();
      if (pp) for (const c of G.vehicles) if (c.sirenOn && c.hp > 0) { const d = c.pos.distanceTo(pp); if (d < sd) sd = d; }
      const own = v && v.sirenOn && sd < 1.5;   // kendi aracındaysan kabin içi: daha kısık
      sirenGain.gain.setTargetAtTime(sd < 160 ? 0.07 * (1 - sd / 160) ** 1.3 * (inside ? 0.3 : 1) * (own ? 0.55 : 1) : 0, t, 0.1);
      const wail = (v && (v.kind === 'ambulance')) ? 480 + Math.abs(Math.sin(t * 1.4)) * 380 : ((Math.floor(t * 1.5) % 2) ? 760 : 580);
      sirenOsc.frequency.setTargetAtTime(wail, t, 0.03);
    },
    step(inside) { const j = 0.85 + Math.random() * 0.3; noise(0.055, (inside ? 520 : 380) * j, 0.7, inside ? 0.05 : 0.055, 'lowpass'); noise(0.035, (inside ? 1500 : 1100) * j, 0.6, 0.008, 'bandpass'); },
    shot(p, v = 1, pitch = 1, kind) { const P = GUN[kind || (v > 1.2 ? 'rifle' : pitch > 1.1 ? 'smg' : 'pistol')]; if (gunDry) { const q = Object.assign({}, P); q.vc *= Math.min(1.3, v); q.vb *= Math.min(1.3, v); return gunshot(p, q); } const k = dist(p) * v; noise(0.25 / pitch, 1200 * pitch, 0.5, 1.0 * k, 'lowpass', sfx, 0.22 / pitch); },
    zap(v = 1) { tone(1800 + Math.random() * 400, 0.25, 0.18 * v, 'sawtooth', 0.2); noise(0.25, 5000, 2, 0.25 * v); noise(0.06, 9000, 1, 0.2 * v, 'highpass'); },
    shotgun(p) { if (gunDry) return gunshot(p, GUN.shotgun); const k = dist(p); noise(0.5, 700, 0.4, 1.3 * k, 'lowpass', sfx, 0.45); tone(80, 0.25, 0.7 * k, 'square', 0.4); noise(1.2, 400, 0.3, 0.25 * k, 'lowpass', sfx, 1.1, 0.06); },
    pump() { noise(0.07, 1800, 3, 0.25, 'bandpass', sfx, 0.06, 0.25); noise(0.07, 1300, 3, 0.3, 'bandpass', sfx, 0.06, 0.42); },
    tink(p, big) { const d = dist(p); tone(big ? 1400 : 3200 + Math.random() * 1400, 0.09, 0.05 * d, 'triangle', 0.9); },
    splat(p) { const d = dist(p); noise(0.3, 300, 0.7, 0.6 * d, 'lowpass', sfx, 0.25); noise(0.15, 1400, 1, 0.2 * d); },
    // kurşun duvara/betona: kısa çat + toz, bazen sekme vızıltısı
    bulletHit(p, metal) { const d = dist(p); if (d < 0.02) return; noise(0.035, metal ? 3800 : 1900, 1.2, 0.55 * d, 'bandpass', sfx, 0.03); noise(0.09, 420, 0.8, 0.35 * d, 'lowpass', sfx, 0.08);
      if (Math.random() < (metal ? 0.6 : 0.22)) { const f0 = 2600 + Math.random() * 1800; tone(f0, 0.32, 0.06 * d, 'sine', 0.45, sfx, 0.02); noise(0.25, f0, 6, 0.08 * d, 'bandpass', sfx, 0.25, 0.02); } },
    flesh(p) { const d = dist(p); noise(0.08, 500, 1, 0.45 * d, 'lowpass'); noise(0.05, 1100, 1.4, 0.25 * d, 'bandpass', sfx, 0.04); },
    // oyuncuya isabet geri bildirimi: tok "tık" (bip değil); öldürmede altına derin bir vuruş
    hitConfirm(kill = false, head = false) { noise(0.025, head ? 5200 : 3600, 2.2, 0.16, 'bandpass', sfx, 0.02); tone(head ? 1900 : 1250, 0.035, 0.05, 'triangle', 0.7);
      if (kill) { noise(0.16, 160, 0.9, 0.32, 'lowpass', sfx, 0.14, 0.03); tone(95, 0.18, 0.12, 'sine', 0.5, sfx, 0.03); } },
    glass(p) { const d = dist(p); noise(0.4, 6000, 0.6, 0.35 * d, 'highpass', sfx, 0.35); for (let i = 0; i < 6; i++) tone(3000 + Math.random() * 4000, 0.08, 0.03 * d, 'sine', 0.9, sfx, i * 0.03); },
    pop(p) { const d = dist(p); noise(0.12, 400, 0.6, 0.9 * d, 'lowpass'); noise(1.2, 3000, 0.5, 0.15 * d, 'highpass', sfx, 1.1, 0.05); },
    ping(p) { const d = dist(p); tone(2200 + Math.random() * 1500, 0.12, 0.1 * d, 'triangle', 0.7); noise(0.05, 3500, 1, 0.15 * d); },
    // yakından geçen kurşun: geçtiği taraftan (sağ/sol) gelen, frekansı düşen "vızz" + çok yakınsa ses duvarı çatlaması
    whiz(at, miss = 1) {
      if (!ok()) return; _nb = _nb || noiseBuf(1.5);
      let pan = (Math.random() - 0.5) * 0.6;
      if (at && G.camera) { const c = G.camera, f = c.getWorldDirection(new c.position.constructor()), r = { x: -f.z, z: f.x }, dx = at.x - c.position.x, dz = at.z - c.position.z, l = Math.hypot(dx, dz) || 1; pan = Math.max(-1, Math.min(1, -(dx * r.x + dz * r.z) / l * 1.4)); }
      const near = Math.max(0, Math.min(1, 1.3 - miss / 2)), t = ctx.currentTime, P = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (P) { P.pan.value = pan; P.connect(sfx); }
      const out = P || sfx, s = ctx.createBufferSource(); s.buffer = _nb; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.2);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32 + near * 0.3, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.26);
      if (near > 0.5) noise(0.012, 6000, 0.8, 0.35 * near, 'highpass', out, 0.01);   // "çat": ses hızını aşan mermi
    },
    // ayak dibine düşen kurşun: toprak/asfalt "pof"
    groundHit(p) { const d = dist(p); noise(0.05, 900, 1, 0.4 * d, 'bandpass', sfx, 0.04); noise(0.12, 260, 0.8, 0.25 * d, 'lowpass', sfx, 0.1); },
    // kasa kırılması: tahta çatırtısı
    woodBreak(p) { const d = dist(p); for (let i = 0; i < 5; i++) noise(0.06, 700 + Math.random() * 900, 2, 0.5 * d, 'bandpass', sfx, 0.05, i * 0.04 + Math.random() * 0.02); noise(0.3, 220, 0.7, 0.4 * d, 'lowpass', sfx, 0.25); },
    reload() { noise(0.06, 2500, 3, 0.2); noise(0.06, 1500, 3, 0.25, 'bandpass', sfx, 0.06, 0.18); },
    punch(p, v = 1) { const k = (p ? dist(p) : 1) * v; tone(110, 0.12, 0.6 * k, 'sine', 0.5); noise(0.08, 600, 1, 0.5 * k); },
    swing(p) { noise(0.15, 2500, 1.5, 0.12 * (p ? dist(p) : 1)); },
    crash(k = 1, p) { const d = dist(p) * k; noise(0.6, 380, 0.4, 1.0 * d, 'lowpass', sfx, 0.6); noise(0.35, 3000, 0.5, 0.35 * d); for (let i = 0; i < 4; i++) tone(2000 + Math.random() * 3000, 0.15, 0.03 * d, 'triangle', 0.8, sfx, 0.05 + i * 0.06); },
    boom(p) { const d = dist(p); noise(2.2, 110, 0.3, 1.4 * d, 'lowpass', sfx, 2.2); tone(55, 1.4, 0.9 * d, 'sine', 0.3); noise(1, 2000, 0.4, 0.3 * d, 'bandpass', sfx, 1); },
    horn(p, v = 1) { const d = dist(p) * v; tone(392, 0.45, 0.2 * d, 'square'); tone(494, 0.45, 0.17 * d, 'square'); },
    hurt(p, v = 1) { tone(320 + Math.random() * 200, 0.28, 0.18 * v * dist(p), 'sawtooth', 0.6); },
    scream(p) { tone(700 + Math.random() * 300, 0.7, 0.1 * dist(p), 'triangle', 1.4); },
    door() { tone(90, 0.12, 0.35, 'square', 0.5); noise(0.12, 700, 1, 0.3); },
    doorOpen() { noise(0.18, 2200, 2, 0.12); tone(180, 0.08, 0.15, 'square', 0.6); },
    doorClose() { tone(70, 0.15, 0.5, 'square', 0.5); noise(0.12, 500, 1, 0.45); },
    jump() { noise(0.06, 900, 1, 0.12); },
    pickup() { tone(880, 0.12, 0.22, 'triangle'); tone(1320, 0.18, 0.22, 'triangle', 1, sfx, 0.08); },
    chime() { tone(880, 0.3, 0.12, 'sine', 1, sfx, 0); tone(660, 0.45, 0.12, 'sine', 1, sfx, 0.25); },   // sıra çağrı gongu
    money() { for (let i = 0; i < 4; i++) tone(1200 + i * 200, 0.1, 0.14, 'square', 1, sfx, i * 0.06); },
    star() { tone(300, 0.3, 0.28, 'sawtooth', 0.7); tone(200, 0.4, 0.22, 'sawtooth', 0.7, sfx, 0.15); },
    beep(f = 1000, d = 0.08, v = 0.18) { tone(f, d, v, 'square'); },
    chime() { tone(660, 0.35, 0.035, 'sine'); setTimeout(() => tone(523, 0.45, 0.03, 'sine'), 260); },
    shock() { tone(80, 0.5, 0.8, 'sawtooth', 0.4); noise(0.4, 300, 0.5, 0.6, 'lowpass'); },
    mission() { [0, 4, 7, 12].forEach((k, i) => tone(523 * Math.pow(2, k / 12), 0.25, 0.2, 'square', 1, sfx, i * 0.09)); },
    fail() { [0, -3, -6].forEach((k, i) => tone(330 * Math.pow(2, k / 12), 0.35, 0.22, 'sawtooth', 1, sfx, i * 0.15)); },
    chime() { [0, 4, 7].forEach((k, i) => tone(660 * Math.pow(2, k / 12), 0.6, 0.08, 'sine', 1, sfx, i * 0.3)); },
    // telefon zili: kendi kanalında çalar, açılınca (ringStop) hemen susar; ~2.6 sn'de bir iki kısa melodik tını
    ringStart() {
      if (!ok() || ringBus) return;
      ringBus = ctx.createGain(); ringBus.gain.value = 1; ringBus.connect(sfx);
      const pat = () => { if (!ringBus) return; const N = [1318, 1568, 1976, 1568]; for (let r = 0; r < 2; r++) N.forEach((f, i) => { tone(f, 0.13, 0.09, 'sine', 1, ringBus, r * 0.62 + i * 0.12); tone(f * 2, 0.08, 0.025, 'triangle', 1, ringBus, r * 0.62 + i * 0.12); }); };
      pat(); ringIv = setInterval(pat, 2600);
    },
    ringStop() {
      if (ringIv) { clearInterval(ringIv); ringIv = null; }
      if (ringBus && ctx) { const b = ringBus; ringBus = null; b.gain.setTargetAtTime(0, ctx.currentTime, 0.015); setTimeout(() => b.disconnect(), 300); }
    },
    radio() { station = (station + 1) % 3; G.hud.radio(STATIONS[station]); },
    rainVol: 1,
    setMaster(v) { if (master) master.gain.value = v; },
  };
  return A;
}
