// Araç ve dünya sesleri (audio.js'in üstüne kurulur).
//  • Oyuncu motoru: kayıtlı motor döngüleri (CC0) devre göre çapraz geçişli + eski sentez destek; gazda sert/dolgun,
//    gaz kesikken boğuk; devir sınırında tekleme; spor araçlarda gaz bırakınca egzoz patlaması; turboda ıslık + "pışş".
//  • Vites: gerçek vites kolu kaydı (elle viteste belirgin, otomatikte hafif), el freni kaydı.
//  • Lastik: hıza göre yuvarlanma, ıslak yol cızırtısı, kayma (gürültü + öten ton), düşük hızda fren ötmesi, tümsek gümlemesi.
//  • Trafik: en yakın 4 aracın kendi motor sesi; sağ/sol konum ve yaklaşma (Doppler) etkisi; dizel tını.
//  • Siren: en yakın sirenli aracın konumundan gelir, yaklaşınca tizleşir uzaklaşınca kalınlaşır; polis/ambulans farkı.
//  • Kabin: birinci şahıs araç içindeyken dış dünya ve sirenler boğuk ve kısık (camlar kapalı).
//  • Kaza sonrası: cam kırıkları dökülür; hasarlı motor tıkırdar, radyatör fısıldar.
//  • Bölge ortamı: sahil (martı, vapur düdüğü), oto sanayi/inşaat (çekiç, havalı anahtar, kompresör), mahalle (kuş,
//    köpek, gece cırcır böceği), çarşı (kalabalık uğultusu), D-100 (yoğun trafik uğultusu).
export function installCarAudio(G, A, X) {
  let B = null;   // ses düğümleri (ctx açılınca kurulur)
  const SPORT = new Set(['turbo', 'gt', 'ruzgar', 'coupe']);
  const TURBO = new Set(['turbo', 'gt', 'ruzgar']);
  const DIESEL = (v) => v.kind === 'dolmus' || v.kind === 'ambulance' || v.kind === 'bus' || v.kind === 'truck' || v.skinName === 'panel' || v.skinName === 'pikap' || v.skinName === 'bozkurt';
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

  function build() {
    const { ctx, sfx, amb, master, nb } = X();
    // --- kabin filtresi: dünya sesleri (ortam + trafik + siren) bu yoldan geçer
    const world = ctx.createGain(); const cab = ctx.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 20000; cab.Q.value = 0.5;
    const cabG = ctx.createGain(); world.connect(cab); cab.connect(cabG); cabG.connect(master);
    try { amb.disconnect(); } catch (e) {}
    amb.connect(world);
    // --- oyuncu motoru: kayıt katmanları → yük ayrımı (gaz / boşta) → motor çıkışı
    const engOut = ctx.createGain(); engOut.gain.value = 0; const engLP = ctx.createBiquadFilter(); engLP.type = 'lowpass'; engLP.frequency.value = 18000;
    engOut.connect(engLP); engLP.connect(sfx);
    const mix = ctx.createGain();
    const on = ctx.createGain(), off = ctx.createGain();
    const sat = ctx.createWaveShaper(); { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); } sat.curve = c; }
    const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 110; body.Q.value = 0.9; body.gain.value = 5;
    const offLP = ctx.createBiquadFilter(); offLP.type = 'lowpass'; offLP.frequency.value = 700; offLP.Q.value = 0.7;
    mix.connect(sat); sat.connect(body); body.connect(on); on.connect(engOut);
    mix.connect(offLP); offLP.connect(off); off.connect(engOut);
    const layer = (buf, dest, g0 = 0) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const g = ctx.createGain(); g.gain.value = g0; s.connect(g); g.connect(dest); s.start(0, Math.random() * buf.duration); return { s, g }; };
    // --- lastik: yuvarlanma, ıslak cızırtı, kayma tonu, fren ötmesi
    const roll = (() => { const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfx); s.start(); return { f, g }; })();
    const wet = (() => { const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; s.playbackRate.value = 1.3; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfx); s.start(); return { g }; })();
    // kayma: tiz ıslık değil, alçak ve yumuşak lastik ciyaklaması. Gürültü → iki geniş bant (650/1050 Hz) → tizleri kesen süzgeç;
    // perde ve şiddet yavaşça dalgalanır (gerçek lastik "titreşir"), keskin tepe yok
    const skid = (() => { const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true;
      const b1 = ctx.createBiquadFilter(); b1.type = 'bandpass'; b1.frequency.value = 650; b1.Q.value = 2.2;
      const b2 = ctx.createBiquadFilter(); b2.type = 'bandpass'; b2.frequency.value = 1050; b2.Q.value = 2.6;
      const g1 = ctx.createGain(); g1.gain.value = 1; const g2 = ctx.createGain(); g2.gain.value = 0.55;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = 0.5;
      const am = ctx.createGain(); am.gain.value = 1; const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5; const lg = ctx.createGain(); lg.gain.value = 0.22; lfo.connect(lg); lg.connect(am.gain);
      const g = ctx.createGain(); g.gain.value = 0;
      s.connect(b1); s.connect(b2); b1.connect(g1); b2.connect(g2); g1.connect(lp); g2.connect(lp); lp.connect(am); am.connect(g); g.connect(sfx); s.start(); lfo.start();
      return { g, b1, b2, lp, lfo }; })();
    const brake = (() => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 2900; const g = ctx.createGain(); g.gain.value = 0; o.connect(g); g.connect(sfx); o.start(); return { o, g }; })();
    const turbo = (() => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 2500; const g = ctx.createGain(); g.gain.value = 0; o.connect(g); g.connect(sfx); o.start(); return { o, g }; })();
    const hiss = (() => { const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4000; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfx); s.start(); return { g }; })();
    // --- trafik sesleri: 4 ses kanalı (konumlu)
    const voices = [];
    for (let i = 0; i < 4; i++) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200; const g = ctx.createGain(); g.gain.value = 0;
      const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null; lp.connect(g); if (pn) { g.connect(pn); pn.connect(world); } else g.connect(world);
      voices.push({ lp, g, pn, src: null, v: null, d0: null });
    }
    // --- siren: eski osilatörü dünya yoluna ve konuma al
    const sirenPan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const { sirenGain } = X();
    if (sirenGain) { try { sirenGain.disconnect(); } catch (e) {} if (sirenPan) { sirenGain.connect(sirenPan); sirenPan.connect(world); } else sirenGain.connect(world); }
    // --- bölge ortamı: makine uğultusu (sanayi), cırcır (gece), D-100 trafik uğultusu
    const hum = (() => { const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; s.playbackRate.value = 0.5; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 140; const o = ctx.createOscillator(); o.frequency.value = 50; const og = ctx.createGain(); og.gain.value = 0.3; o.connect(og); const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); og.connect(g); g.connect(world); s.start(); o.start(); return { g }; })();
    const road = (() => { const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; s.playbackRate.value = 0.8; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.4; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(world); s.start(); return { g }; })();
    B = { world, cab, cabG, engOut, engLP, mix, on, off, layer, layers: null, real: null, roll, wet, skid, brake, turbo, hiss, voices, sirenPan, hum, road, ctx, sfx };
  }

  // kayıtlı motor katmanları hazır olunca bağlanır (dosyalar ağdan gelir)
  function ensureLayers() {
    const { BUFN } = X(); const z = BUFN.eng_z, r = BUFN.eng_real;
    if (!B.layers && z && z.length === 4 && z.every(Boolean)) B.layers = z.map((b) => B.layer(b, B.mix));
    if (!B.real && r && r[0]) B.real = B.layer(r[0], B.mix);
    return !!B.layers;
  }
  const ZR = [1000, 2600, 4300, 6200];   // dört kaydın karşılık geldiği devirler (perde sırasına göre)

  let prevThr = 0, popT = 0, popN = 0, boost = 0, prevPitch = 0, knockAcc = 0, wasHb = false;

  // ---- yardımcı kısa sesler ----
  function crackle(k) {   // egzoz patlaması: kısa, boğuk "pat"
    const { noise, tone } = X();
    noise(0.05 + Math.random() * 0.04, 900 + Math.random() * 900, 0.8, 0.22 * k, 'lowpass');
    if (Math.random() < 0.5) tone(70 + Math.random() * 40, 0.06, 0.18 * k, 'sine', 0.5);
  }
  function blowOff(k) { const { noise } = X(); noise(0.45, 3800, 0.9, 0.09 * k, 'bandpass', B.sfx, 0.4); noise(0.3, 6500, 0.7, 0.05 * k, 'highpass', B.sfx, 0.3, 0.03); }
  function thump(k) { const { noise, tone } = X(); tone(55, 0.14, 0.25 * k, 'sine', 0.6); noise(0.08, 240, 0.8, 0.2 * k, 'lowpass'); }
  // cam kırıkları: bir süre boyunca dökülen ince tınılar
  function glassRain(p, k) { const { tone, noise } = X(); const d = A._dist ? A._dist(p) : 1; if (d * k < 0.02) return;
    noise(0.5, 5500, 0.6, 0.12 * k * d, 'highpass', B.world, 0.45, 0.08);
    for (let i = 0; i < 10; i++) tone(2600 + Math.random() * 5200, 0.05 + Math.random() * 0.06, (0.015 + Math.random() * 0.03) * k * d, 'sine', 0.9, B.world, 0.1 + Math.random() * 1.1); }

  // ---- vites ve el freni: gerçek kayıt ----
  const g0 = A.gearShift;
  A.gearShift = (d = 1) => {
    const v = G.player && G.player.vehicle, man = v && v.manual;
    if (A.hasSample && A.hasSample('gear_shift')) A.sample('gear_shift', null, (man ? 0.75 : 0.3) * (G.pov ? 1 : 0.7), d > 0 ? 1 : 0.94);
    else g0(d);
    if (!man) { const { tone } = X(); tone(60, 0.08, 0.12, 'sine', 0.6); }   // otomatik: şanzıman tok vuruşu
  };
  // kaza: büyük darbede cam kırıkları dökülür
  { const c0 = A.crash; A.crash = (k = 1, p) => { c0(k, p); if (B && k > 0.35) glassRain(p, Math.min(1, k)); }; }

  // ---- her kare ----
  const u0 = A.update.bind(A);
  A._car = () => B;   // hata ayıklama
  let ambT = { gull: 8, horn: 60, bird: 3, dog: 25, cricket: 0, ham: 2, wrench: 6, comp: 0 };
  A.update = (dt) => {
    u0(dt);
    const I = X(); if (!I.ctx || I.ctx.state !== 'running') return;
    if (!B) build();
    const t = B.ctx.currentTime, P = G.player; if (!P) return;
    const v = P.vehicle, pov = !!G.pov && v && v.kind !== 'moto', cam = G.camera;
    // kabin: birinci şahıs araç içi → dünya boğuk ve kısık
    B.cab.frequency.setTargetAtTime(pov ? 650 : G.inside ? 2500 : 20000, t, 0.12);
    B.cabG.gain.setTargetAtTime(pov ? 0.55 : 1, t, 0.12);
    B.engLP.frequency.setTargetAtTime(pov ? 2400 : 18000, t, 0.12);   // içeriden motor: tizler kesik, alt frekans baskın

    // ===== oyuncu motoru =====
    A._skidNew = true; const layersOk = ensureLayers(); A._engMul = layersOk ? 0.3 : 1;
    if (v && v.kind !== 'moto' && v.hp > 0 && layersOk) {
      const Pp = v.P || {}, rmax = Pp.rpmMax || 6500, rpm = clamp(v.rpm || 900, 600, rmax * 1.02), thr = clamp(v.throttle || 0, 0, 1);
      const shifting = (v.shiftT || 0) > 0;
      // 4 kaydı devre göre çapraz geçir (eşit güç), her biri kendi devrine göre perdelenir
      const r = rpm / rmax * 6500;
      for (let i = 0; i < 4; i++) {
        const lo = ZR[i - 1] || ZR[0] - 1600, hi = ZR[i + 1] || ZR[3] + 1600, c = ZR[i];
        let w = r <= c ? (r - lo) / (c - lo) : 1 - (r - c) / (hi - c); w = clamp(w, 0, 1);
        const L = B.layers[i]; L.g.gain.setTargetAtTime(Math.sin(w * Math.PI / 2) * 0.55, t, 0.04);
        L.s.playbackRate.setTargetAtTime(clamp(r / c, 0.6, 1.7), t, 0.03);
      }
      if (B.real) { B.real.s.playbackRate.setTargetAtTime(clamp(0.55 + r / 5200, 0.5, 2.1), t, 0.03); B.real.g.gain.setTargetAtTime(0.32 + 0.2 * thr, t, 0.05); }
      // yük: gazda doygun/dolgun, kesikte boğuk; vites anında kısa kesinti
      const load = shifting ? 0.15 : thr;
      B.on.gain.setTargetAtTime(0.25 + load * 0.75, t, 0.05); B.off.gain.setTargetAtTime(0.65 * (1 - load) + 0.1, t, 0.06);
      // devir sınırı: tam gazda sınıra dayanınca ~15 Hz tekleme
      const lim = rpm > rmax * 0.965 && thr > 0.6 ? ((t * 15) % 1 < 0.45 ? 0.35 : 1) : 1;
      const base = (DIESEL(v) ? 0.9 : SPORT.has(v.skinName) ? 1.15 : 1) * (G.pov ? 0.85 : 1);
      B.engOut.gain.setTargetAtTime(0.34 * base * lim, t, lim < 1 ? 0.005 : 0.06);
      // eski sentez motoru destek katmanına çek (kayıt baskın)

      // egzoz patlaması: spor araçta yüksek devirde gaz bırakınca
      if (SPORT.has(v.skinName) && prevThr > 0.6 && thr < 0.15 && rpm > rmax * 0.5) { popN = 3 + (Math.random() * 6 | 0); popT = 0; }
      if (popN > 0 && (popT -= dt) <= 0) { crackle(G.pov ? 0.6 : 1); popN--; popT = 0.04 + Math.random() * 0.12; }
      // turbo: basınç gazla birikir; ıslık + gaz bırakınca "pışş"
      if (TURBO.has(v.skinName)) {
        const want = thr * clamp((rpm - 2200) / (rmax - 2200), 0, 1); boost += (want - boost) * Math.min(1, dt * (want > boost ? 1.6 : 6));
        B.turbo.o.frequency.setTargetAtTime(2200 + boost * 3800, t, 0.05); B.turbo.g.gain.setTargetAtTime(boost * 0.022, t, 0.05);
        if (prevThr > 0.6 && thr < 0.15 && boost > 0.45) { blowOff(boost); boost *= 0.3; }
      } else B.turbo.g.gain.setTargetAtTime(0, t, 0.1);
      prevThr = thr;
      // hasarlı motor: tıkırdama (devre bağlı) + radyatör fısıltısı
      const hurt = v.engineHurt || 0, st = v.stage || 0;
      if (hurt > 0 || st >= 2) { knockAcc += dt * rpm / 60 / 4 * (0.6 + hurt); if (knockAcc > 1) { knockAcc = 0; I.noise(0.02, 2400, 3, (0.05 + hurt * 0.12) * (G.pov ? 0.8 : 1), 'bandpass'); } }
      B.hiss.g.gain.setTargetAtTime(st >= 2 ? 0.02 + 0.02 * (st - 2) : 0, t, 0.4);
    } else {
      B.engOut.gain.setTargetAtTime(0, t, 0.15); B.turbo.g.gain.setTargetAtTime(0, t, 0.1); B.hiss.g.gain.setTargetAtTime(0, t, 0.3); prevThr = 0; boost = 0;
    }

    // ===== lastik, fren, el freni, tümsek =====
    if (v && v.kind !== 'moto') {
      const spd = Math.abs(v.vf || 0), slip = v.slip || 0, wk = G.wetK || 0;
      B.roll.f.frequency.setTargetAtTime(200 + spd * 22, t, 0.1); B.roll.g.gain.setTargetAtTime(Math.min(0.09, spd * 0.004) * (pov ? 0.7 : 1), t, 0.1);
      B.wet.g.gain.setTargetAtTime(Math.min(0.08, spd * 0.003) * wk, t, 0.15);
      const sk = clamp((slip - 0.18) * 1.6, 0, 1) * (spd > 3 ? 1 : 0);
      const wob = Math.sin(t * 2.3) * 40 + Math.sin(t * 3.7) * 25;
      B.skid.g.gain.setTargetAtTime(sk * 0.06 * (pov ? 0.7 : 1), t, 0.09);   // yumuşak giriş/çıkış
      B.skid.b1.frequency.setTargetAtTime(600 + spd * 3 + wob, t, 0.12); B.skid.b2.frequency.setTargetAtTime(980 + spd * 4 + wob * 1.4, t, 0.12);
      B.skid.lp.frequency.setTargetAtTime(pov ? 1100 : 1800, t, 0.12); B.skid.lfo.frequency.setTargetAtTime(4.5 + sk * 3, t, 0.2);
      B.brake.g.gain.setTargetAtTime(v.braking && spd > 0.4 && spd < 4 ? 0.006 * (1 - spd / 4) : 0, t, 0.06);
      const hb = !!v.hbOn; if (hb && !wasHb) { I.noise(0.05, 420, 1.2, G.pov ? 0.16 : 0.09, 'lowpass'); I.tone(95, 0.06, G.pov ? 0.1 : 0.05, 'sine', 0.7); } wasHb = hb;   // el freni: kısa tok kol sesi (cırtlak kayıt kaldırıldı)
      const pitch = v.pitch || 0, dp = Math.abs(pitch - prevPitch); if (dp > 0.035 && spd > 3) thump(Math.min(1, dp * 12)); prevPitch = pitch;
    } else {
      for (const k of ['roll', 'wet', 'skid', 'brake']) B[k].g.gain.setTargetAtTime(0, t, 0.1); wasHb = false;
    }

    // ===== trafik motorları (en yakın 4 araç) =====
    const L = cam ? cam.position : null, real = I.BUFN.eng_real && I.BUFN.eng_real[0], zb = I.BUFN.eng_z && I.BUFN.eng_z[1];
    if (L && (real || zb)) {
      const near = [];
      for (const c of G.vehicles) { if (c === v || c.hp <= 0 || !c.driver || c.kind === 'moto') continue; const d = c.pos.distanceTo(L); if (d < 55) near.push([d, c]); }
      near.sort((a, b) => a[0] - b[0]); const want = near.slice(0, 4).map((x) => x[1]);
      // kanal ataması: aynı araç aynı kanalda kalsın
      for (const vo of B.voices) if (vo.v && !want.includes(vo.v)) { vo.g.gain.setTargetAtTime(0, t, 0.25); vo.v = null; }
      for (const c of want) if (!B.voices.some((vo) => vo.v === c)) { const vo = B.voices.find((x) => !x.v); if (!vo) break; vo.v = c; vo.d0 = null;
        if (!vo.src) { const s = B.ctx.createBufferSource(); s.buffer = DIESEL(c) && zb ? zb : (real || zb); s.loop = true; s.connect(vo.lp); s.start(0, Math.random()); vo.src = s; } }
      const right = cam ? new L.constructor(1, 0, 0).applyQuaternion(cam.quaternion) : null;
      for (const vo of B.voices) { const c = vo.v; if (!c) continue;
        const d = c.pos.distanceTo(L), att = Math.max(0, 1 - d / 55) ** 1.6, spd = Math.abs(c.vf || 0), thr = clamp(c.throttle || 0, 0, 1);
        // Doppler: kameraya yaklaşma hızı (m/s) → perde
        const vr = vo.d0 == null ? 0 : (vo.d0 - d) / Math.max(dt, 1e-3); vo.d0 = d; vo.vr = (vo.vr || 0) * 0.8 + vr * 0.2;
        const dop = clamp(343 / (343 - clamp(vo.vr, -60, 60)), 0.85, 1.18), dz = DIESEL(c);
        vo.src.playbackRate.setTargetAtTime(clamp((dz ? 0.55 : 0.7) + spd / (dz ? 40 : 28) + thr * 0.25, 0.45, 2) * dop, t, 0.08);
        vo.lp.frequency.setTargetAtTime((dz ? 600 : 900) + thr * 1200 + att * 1500, t, 0.1);
        vo.g.gain.setTargetAtTime(att * (0.09 + thr * 0.08) * (dz ? 1.25 : 1), t, 0.12);
        if (vo.pn && right) { const dx = c.pos.x - L.x, dy = c.pos.y - L.y, dzz = c.pos.z - L.z, l = Math.hypot(dx, dy, dzz) || 1; vo.pn.pan.setTargetAtTime(clamp((dx * right.x + dy * right.y + dzz * right.z) / l, -0.9, 0.9), t, 0.05); }
      }
    }

    // ===== siren: konum + yaklaşma etkisi + araç türü =====
    if (I.sirenOsc && L) {
      let best = null, bd = 1e9; for (const c of G.vehicles) if (c.sirenOn && c.hp > 0) { const d = c.pos.distanceTo(L); if (d < bd) { bd = d; best = c; } }
      if (best) {
        const own = best === v; const vr = A._sd0 == null || A._sv !== best ? 0 : (A._sd0 - bd) / Math.max(dt, 1e-3); A._sd0 = bd; A._sv = best; A._svr = (A._svr || 0) * 0.85 + vr * 0.15;
        const dop = own ? 1 : clamp(343 / (343 - clamp(A._svr, -50, 50)), 0.86, 1.16);
        const wail = best.kind === 'ambulance' ? 500 + Math.abs(Math.sin(t * 1.4)) * 380 : ((Math.floor(t * 1.5) % 2) ? 760 : 580);
        I.sirenOsc.frequency.setTargetAtTime(wail * dop, t, 0.03);
        if (B.sirenPan && cam) { const right = new L.constructor(1, 0, 0).applyQuaternion(cam.quaternion), dx = best.pos.x - L.x, dzz = best.pos.z - L.z, l = Math.hypot(dx, dzz) || 1; B.sirenPan.pan.setTargetAtTime(own ? 0 : clamp((dx * right.x + dzz * right.z) / l, -0.85, 0.85), t, 0.05); }
      }
    }

    // ===== bölge ortamı =====
    const pp = v ? v.pos : P.pos, inside = G.inside || G.inHospital;
    if (G.started && pp && !inside) {
      const zn = (G.world.zoneName && G.world.zoneName(pp.x, pp.z)) || '', hr = ((23 * 60 + (G.clock || 0)) % 1440) / 60, night = hr >= 21 || hr < 5.5, day = hr > 6 && hr < 19.5;
      const coast = /İSKELE|SAHİL/.test(zn), d100 = /D-100/.test(zn), market = /ÇARŞI|MERKEZ|ANKARA/.test(zn), hood = !coast && !d100 && !market && !/KAMPÜS/.test(zn);
      // sanayi noktaları: oto tamirciler, eski oto sanayi, yarım kalan inşaat (en yakını)
      let ind = 1e9, indP = null;
      for (const e of ((G.esnaf && G.esnaf.E) || [])) if (e.kind === 'tamirci' && e.pos) { const d = Math.hypot(e.pos.x - pp.x, e.pos.z - pp.z); if (d < ind) { ind = d; indP = e.pos; } }
      for (const s of (G.weaponSpots || [])) if (/sanayi|inşaat/i.test(s.name)) { const d = Math.hypot(s.x - pp.x, s.z - pp.z); if (d < ind) { ind = d; indP = { x: s.x, y: 0, z: s.z }; } }
      const indK = ind < 60 && day ? (1 - ind / 60) ** 1.3 : 0;
      B.hum.g.gain.setTargetAtTime(indK * 0.06, t, 0.5);
      B.road.g.gain.setTargetAtTime(d100 ? 0.07 : market ? 0.025 : 0.01, t, 0.8);
      const lp = A._lp; if (lp) lp('walla_crowd').set(market && day && !v ? 0.08 : 0);
      const T = ambT, R = Math.random;
      if (coast) {
        if ((T.gull -= dt) <= 0) { T.gull = 6 + R() * 12; const f = 1500 + R() * 600; for (let i = 0; i < 2 + (R() * 3 | 0); i++) I.tone(f * (0.9 + R() * 0.2), 0.22, 0.012 + R() * 0.012, 'triangle', 0.62, B.world, i * 0.26); }   // martı
        if ((T.horn -= dt) <= 0) { T.horn = 70 + R() * 90; I.tone(110, 2.4, 0.03, 'sawtooth', 0.98, B.world); I.tone(165, 2.4, 0.018, 'sawtooth', 0.98, B.world); }   // uzak vapur düdüğü
      }
      if (hood && day && (T.bird -= dt) <= 0) { T.bird = 2.5 + R() * 6; const f = 2800 + R() * 1800; for (let i = 0; i < 3 + (R() * 4 | 0); i++) I.tone(f * (0.85 + R() * 0.3), 0.07, 0.008 + R() * 0.008, 'sine', 1.25, B.world, i * 0.11); }   // kuş cıvıltısı
      if (hood && (T.dog -= dt) <= 0) { T.dog = 25 + R() * 50; if (A.bark && !v) A.bark({ x: pp.x + (R() - 0.5) * 120, y: 0, z: pp.z + (R() - 0.5) * 120 }, 0.35); }
      if (hood && night && !v) { if ((T.cricket -= dt) <= 0) { T.cricket = 0.32 + R() * 0.2; const f = 4200 + R() * 500; for (let i = 0; i < 3; i++) I.tone(f, 0.03, 0.006, 'sine', 1, B.world, i * 0.045); } }   // cırcır böceği
      if (indK > 0.05) {
        if ((T.ham -= dt) <= 0) { T.ham = 0.5 + R() * 1.6; const n = 1 + (R() * 3 | 0); for (let i = 0; i < n; i++) { I.noise(0.03, 2200, 3, 0.09 * indK, 'bandpass', B.world, 0.03, i * 0.32); I.tone(900 + R() * 500, 0.12, 0.03 * indK, 'triangle', 0.95, B.world, i * 0.32); } }   // çekiç
        if ((T.wrench -= dt) <= 0) { T.wrench = 5 + R() * 9; const n = 6 + (R() * 8 | 0); for (let i = 0; i < n; i++) I.noise(0.045, 1300 + R() * 300, 4, 0.06 * indK, 'bandpass', B.world, 0.04, i * 0.055); }   // havalı anahtar "trrrt"
      }
    } else if (B) { B.hum.g.gain.setTargetAtTime(0, t, 0.5); B.road.g.gain.setTargetAtTime(0, t, 0.5); }
  };
}
