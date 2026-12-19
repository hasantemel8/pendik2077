// SESLENDİRME: anlatıcı (açılış kartları, bölüm başı, son) + karakter replikleri (Sedat, Kartal, Ece).
// Sesler yerel TTS'ten (yazgı-tts-1, Apache-2.0) üretildi: tools/make_vo.py (anlatıcı "Kerem"), tools/make_call_vo.py (replikler).
// Tek kanal: aynı anda yalnızca bir ses konuşur. Anlatım sürerken gelen replik anlatım bitince başlar.
// Telefon replikleri 300–3400 Hz bant geçiren filtreden geçer. Ses = G.settings.vol; ESC > Ses > "Anlatıcı sesi" ikisini de kapatır.
const BASE = 'game/audio/vo/';

export function createVO(G) {
  let man = null, lines = null, nurseMan = null, lastNurse = -1e9, cur = null, curGain = null, fadeIv = null, fading = null, pending = null, ctx = null;
  fetch(BASE + 'manifest.json').then((r) => r.json()).then((m) => { man = m; }).catch(() => { man = {}; });
  fetch(BASE + 'nurse.json').then((r) => r.json()).then((m) => { nurseMan = m; }).catch(() => { nurseMan = {}; });
  fetch(BASE + 'lines.json').then((r) => r.json()).then((m) => { lines = m; }).catch(() => { lines = {}; });
  let barks = null, barkA = null; fetch(BASE + 'barks.json').then((r) => r.json()).then((m) => { barks = m; }).catch(() => { barks = {}; });
  const on = () => !G.settings || G.settings.vo !== false;
  const vol = () => Math.max(0, Math.min(1, 0.95 * (G.settings ? G.settings.vol : 1)));

  function phoneChain(a) { // hoparlör hissi: bant geçiren + hafif doygunluk
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state !== 'running') ctx.resume();
      const src = ctx.createMediaElementSource(a);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 300; hp.Q.value = 0.8;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; lp.Q.value = 0.8;
      const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1700; pk.gain.value = 5; pk.Q.value = 1;
      const sh = ctx.createWaveShaper(); const n = 256, c = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(1.8 * x) / Math.tanh(1.8); }
      sh.curve = c;
      const g = ctx.createGain(); g.gain.value = vol() * 1.15;
      src.connect(hp); hp.connect(lp); lp.connect(pk); pk.connect(sh); sh.connect(g); g.connect(ctx.destination);
      a.volume = 1; return g;
    } catch (e) { return null; }
  }
  function stop(fade = 0.25) {
    pending = null;
    const a = cur, g = curGain; cur = null; curGain = null; clearInterval(fadeIv);
    if (fading) { fading.pause(); fading = null; }
    if (!a) return;
    if (fade <= 0) { a.pause(); return; }
    fading = a;
    const v0 = g ? g.gain.value : a.volume, t0 = performance.now();
    fadeIv = setInterval(() => {
      const k = (performance.now() - t0) / (fade * 1000);
      if (k >= 1) { clearInterval(fadeIv); a.pause(); fading = null; return; }
      if (g) g.gain.value = v0 * (1 - k); else a.volume = v0 * (1 - k);
    }, 30);
  }
  function start(file, kind, phone) {
    const a = new Audio(BASE + file);
    a.volume = vol();
    curGain = phone ? phoneChain(a) : null;
    a.play().catch(() => {});
    a.onended = () => {
      if (cur !== a) return;
      cur = null; curGain = null;
      if (pending) { const p = pending; pending = null; setTimeout(() => { if (!cur && p.ok()) start(p.f, 'line', p.phone); }, 250); }
    };
    a.vkind = kind; cur = a;
    return a;
  }
  // anlatıcı: kartlar, bölüm başları, son
  function play(key) {
    stop(0.15);
    if (!on() || !man || !man[key]) return null;
    return start(man[key], 'nar', false);
  }
  // karakter repliği (metnin kendisiyle eşleşir); anlatım sürüyorsa sıraya girer. ok(): replik hâlâ ekranda mı?
  function line(text, phone, ok = () => true) {
    if (cur && cur.vkind === 'line') stop(0.12); else pending = null;
    const v = on() && lines && lines[text];
    if (!v) return null;
    if (cur && cur.vkind === 'nar' && !cur.paused) { pending = { f: v.f, phone, ok }; return 'queued'; }
    return start(v.f, 'line', phone);
  }
  // hemşire seslenmesi (acil brifingi, karar, soru-cevap). Hikâye sesi konuşuyorsa susar; gap: son hemşire sesinden bu yana en az sn.
  function nurse(key, { gap = 0, chance = 1 } = {}) {
    if (Array.isArray(key)) key = key[Math.floor(Math.random() * key.length)];
    if (!on() || !nurseMan || !nurseMan[key]) return null;
    if (cur && cur.vkind !== 'nurse' && !cur.paused) return null;
    const now = performance.now() / 1000;
    if (now - lastNurse < gap || Math.random() > chance) return null;
    if (cur) stop(0.1);
    lastNurse = now;
    return start(nurseMan[key], 'nurse', false);
  }
  // sokak/esnaf balonları (tools/make_bark_vo.py): konuşanın uzaklığına göre kısılır; hikâye sesi konuşurken susar, üst üste binmez
  function bark(text, pos) {
    if (!on() || !barks || !text) return null;
    const f = barks[String(text).replace(/["“”]/g, '').trim()];
    if (!f || (cur && !cur.paused) || (barkA && !barkA.paused && !barkA.ended)) return null;
    const cp = G.camera && G.camera.position, d = pos && cp ? Math.hypot(pos.x - cp.x, (pos.y || 0) - cp.y, pos.z - cp.z) : 6;
    if (d > 34) return null;
    const a = new Audio(BASE + f); a.volume = vol() * 0.85 * Math.max(0.12, Math.min(1, 1.15 - d / 30)); a.play().catch(() => {}); barkA = a;
    return a;
  }
  function stopLine() { pending = null; if (cur && cur.vkind === 'line') stop(0.12); }
  return {
    play, stop, line, stopLine, nurse, bark,
    // konsültasyon diyaloğu: hemşire manifestindeki anahtarı hemen çalar (telefonda ise telefon filtresiyle); bitişini beklemek için Audio döner
    nkey(key, phone = false) { if (!on() || !nurseMan || !nurseMan[key]) return null; if (cur) stop(0.05); lastNurse = performance.now() / 1000; return start(nurseMan[key], 'nurse', phone); },
    has: (text) => !!(lines && lines[text]),
    get playing() { return !!cur && !cur.paused; },
    get kind() { return cur ? cur.vkind : null; },
    get pending() { return !!pending; },
    get key() { return cur ? cur.src.split('/').pop() : null; },
    get phone() { return !!curGain; },
    get ctxState() { return ctx ? ctx.state : 'yok'; },
    setVolume() { if (!cur) return; if (curGain) curGain.gain.value = vol() * 1.15; else cur.volume = vol(); },
  };
}
