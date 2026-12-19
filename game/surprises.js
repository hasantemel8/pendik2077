// SÜRPRİZLER: şehirde etkileşime girilebilen bir sürü şey + oyuncunun yakınında patlayan rastgele sokak olayları.
// Etkileşim (E): ATM, içecek otomatı, kazı kazan gişesi, ankesörlü telefon, gazete bayisi, ayakkabı boyacısı,
// sokak müzisyeni, kahve falcısı, tavla masası, güvercin yemcisi, balık-ekmek teknesi, Maraş dondurmacısı,
// lastikçi/oto yıkama (araçla), gizli nazar boncukları (koleksiyon), saatli semt pazarı.
// Olaylar: düğün konvoyu, yankesici, kalp krizi (KPR), kaçan market arabası, sokak kavgası, kayıp çocuk,
// çete kuryesinin düşürdüğü çanta, trafik kazası, sokak köpekleri, çalan ankesörlü telefon (gizemli iş).
// Tekrar eden parçalar tek geometride birleştirilir (köşe rengi), uzaktakiler gizlenir; ses kendi küçük WebAudio sentezi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { humanModel } from './assets.js';
import { seatHuman } from './interior.js';
import { makeMarker } from './missions.js';
import { SEA, COAST } from './world.js';
import { rng } from './util.js';

const V = THREE.Vector3;
const R = Math.random;
const pick = (a) => a[(R() * a.length) | 0];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const angD = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const TL = (n) => '₺' + Math.round(n).toLocaleString('tr-TR');

/* ---------------- geometri yardımcıları ---------------- */
const VC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 });
const VCM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75 });
const _col = new THREE.Color();
function xf(g, x, y, z, o) { if (o.sx || o.sy || o.sz) g.scale(o.sx || 1, o.sy || 1, o.sz || 1); if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); g.translate(x, y, z); return g; }
function colorize(g, c) { g = g.index ? g.toNonIndexed() : g; if (g.attributes.uv) g.deleteAttribute('uv'); _col.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) _col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
// parça listesi → en fazla 2 mesh (mat + metal)
function parts() {
  const a = [], m = [];
  const add = (g, c, o) => { (o.metal ? m : a).push(colorize(xf(g, o.x || 0, o.y || 0, o.z || 0, o), c)); return api; };
  const api = {
    box(w, h, d, x, y, z, c, o = {}) { return add(new THREE.BoxGeometry(w, h, d), c, { ...o, x, y, z }); },
    cyl(rt, rb, h, x, y, z, c, o = {}) { return add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 12), c, { ...o, x, y, z }); },
    sph(r, x, y, z, c, o = {}) { return add(new THREE.SphereGeometry(r, o.seg || 10, o.seg2 || 8), c, { ...o, x, y, z }); },
    tor(rr, t, x, y, z, c, o = {}) { return add(new THREE.TorusGeometry(rr, t, 8, o.seg || 18), c, { ...o, x, y, z }); },
    cone(r, h, x, y, z, c, o = {}) { return add(new THREE.ConeGeometry(r, h, o.seg || 10), c, { ...o, x, y, z }); },
    geo(g, c, o = {}) { return add(g, c, o); },
    build(shadow = true) {
      const g = new THREE.Group();
      for (const [list, mat] of [[a, VC], [m, VCM]]) if (list.length) { const me = new THREE.Mesh(mergeGeometries(list), mat); me.castShadow = shadow; me.receiveShadow = true; g.add(me); }
      return g;
    },
  };
  return api;
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t._c = c; t._x = x; return t; }
function signTex(text, bg, fg, sub = null, w = 512, h = 128) {
  return canvasTex(w, h, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, h - 12);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    let fs = sub ? h * 0.44 : h * 0.56; x.font = `bold ${fs}px Arial`; while (x.measureText(text).width > w - 36 && fs > 10) { fs -= 2; x.font = `bold ${fs}px Arial`; }
    x.fillText(text, w / 2, sub ? h * 0.38 : h / 2);
    if (sub) { let s2 = h * 0.22; x.font = `600 ${s2}px Arial`; while (x.measureText(sub).width > w - 30 && s2 > 8) { s2 -= 1; x.font = `600 ${s2}px Arial`; } x.globalAlpha = 0.85; x.fillText(sub, w / 2, h * 0.76); x.globalAlpha = 1; }
  });
}
const litMat = (tex, glow = 0.55, o = {}) => new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.5, ...o });
function plane(tex, w, h, glow = 0.55, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), litMat(tex, glow, o)); return m; }

/* ================================================================ */
export function initSurprises(G, scene) {
  const W = G.world, P = G.player, H = W.H;
  const root = new THREE.Group(); root.name = 'surprises'; scene.add(root);
  const rnd = rng(4242);
  const probe = new V(), _v = new V(), _v2 = new V();
  const door = H && H.acilDoor ? H.acilDoor : new V(65, 0, -31.5);
  const S = { items: [], events: {}, ev: null };

  /* ---------------- ses (kendi küçük sentezi) ---------------- */
  let AC = null, OUT = null, NB = null;
  function ac() {
    if (AC) { if (AC.state !== 'running') AC.resume(); return AC.state === 'running' ? AC : null; }
    if (!G.audio || G.audio.state !== 'running') return null;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    OUT = AC.createGain(); OUT.gain.value = 0.85; OUT.connect(AC.destination);
    NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    return AC.state === 'running' ? AC : null;
  }
  const vol0 = () => (G.settings ? G.settings.vol : 1) * (G.inside ? 0.3 : 1);
  const att = (p, far = 55) => { if (!p) return 1; const l = P.vehicle ? P.vehicle.pos : P.pos; return Math.max(0, 1 - l.distanceTo(p) / far) ** 1.3; };
  function tone(f, dur, vol, type = 'sine', when = 0, slide = 0, lp = 0, vib = 0) {
    const c = ac(); vol *= vol0(); if (!c || vol < 0.003) return;
    const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.value = f * vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    let n = o; if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
    n.connect(g); g.connect(OUT); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, freq, q, vol, type = 'bandpass', when = 0) {
    const c = ac(); vol *= vol0(); if (!c || vol < 0.003) return;
    const t = c.currentTime + when, s = c.createBufferSource(); s.buffer = NB; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(OUT); s.start(t, R() * 0.5); s.stop(t + dur + 0.05);
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // hicaz makamı (re hicaz): re mi♭ fa# sol la si♭ do re
  const HICAZ = [62, 63, 66, 67, 69, 70, 72, 74];
  const SND = {
    coin(p) { const k = att(p, 30); for (let i = 0; i < 3; i++) tone(2400 + i * 300, 0.09, 0.08 * k, 'triangle', i * 0.07); },
    clunk(p) { const k = att(p, 30); noise(0.25, 180, 0.8, 0.5 * k, 'lowpass'); tone(90, 0.2, 0.3 * k, 'sine', 0, 0.6); },
    kick(p) { const k = att(p, 30); noise(0.18, 300, 0.6, 0.7 * k, 'lowpass'); tone(70, 0.25, 0.4 * k, 'square', 0, 0.5, 400); noise(0.5, 2600, 3, 0.08 * k, 'bandpass', 0.05); },
    ring(p) { const k = att(p, 60) * 0.13; for (let i = 0; i < 18; i++) { tone(i % 2 ? 1180 : 960, 0.045, k, 'square', i * 0.05, 0, 3000); } },
    bark(p) { if (G.audio.hasSample && G.audio.hasSample('dog_bark')) return G.audio.bark(p); const k = att(p, 70); tone(560 + R() * 160, 0.13, 0.2 * k, 'sawtooth', 0, 0.55, 1400); noise(0.1, 900, 1.2, 0.25 * k, 'bandpass'); },
    growl(p) { const k = att(p, 30); tone(95, 0.6, 0.12 * k, 'sawtooth', 0, 0.9, 400, 0.06); },
    flap(p) { const k = att(p, 35); for (let i = 0; i < 6; i++) noise(0.07, 1300 + R() * 900, 1.5, 0.16 * k, 'bandpass', i * 0.045 + R() * 0.03); },
    coo(p) { const k = att(p, 25); tone(380, 0.28, 0.05 * k, 'sine', 0, 0.8, 0, 0.04); tone(340, 0.35, 0.04 * k, 'sine', 0.3, 0.85, 0, 0.04); },
    rattle(p) { const k = att(p, 40); for (let i = 0; i < 4; i++) noise(0.035, 3200 + R() * 2000, 2, 0.12 * k, 'bandpass', i * 0.06 + R() * 0.02); },
    bell(p) { const k = att(p, 30); tone(1760, 0.6, 0.12 * k, 'sine'); tone(2637, 0.4, 0.05 * k, 'sine'); },
    scratch() { for (let i = 0; i < 8; i++) noise(0.05, 5000, 1, 0.08, 'highpass', i * 0.07); },
    win() { [0, 4, 7, 12, 16].forEach((s, i) => tone(hz(72 + s), 0.25, 0.14, 'square', i * 0.09, 0, 2500)); },
    dice() { for (let i = 0; i < 5; i++) noise(0.04, 2200, 2, 0.2, 'bandpass', i * 0.09 + R() * 0.03); },
    water(p) { const k = att(p, 25); noise(1.6, 2500, 0.4, 0.22 * k, 'highpass'); noise(1.6, 600, 0.6, 0.12 * k, 'bandpass'); },
    hiss(p) { const k = att(p, 25); noise(0.8, 4500, 0.7, 0.2 * k, 'highpass'); },
    // bağlama (tezene): testere dişi + düşük geçiren, hızlı sönüm; hicaz makamında 16 nota
    saz(p, n = 16, loud = 1) {
      const k = att(p, 40) * loud; if (k < 0.02) return;
      let deg = 4; const st = 0.19;
      for (let i = 0; i < n; i++) {
        deg = clamp(deg + pick([-1, -1, 1, 1, 0, 2, -2]), 0, HICAZ.length - 1); if (i === n - 1) deg = 0;
        const f = hz(HICAZ[deg]); tone(f, 0.32, 0.09 * k, 'sawtooth', i * st, 0, 1700); tone(f * 2, 0.18, 0.03 * k, 'triangle', i * st);
        if (i % 2 === 0) tone(hz(50), 0.35, 0.05 * k, 'sawtooth', i * st, 0, 500);
      }
    },
    // düğün: davul (güm-tek) + zurna (vibratolu kare dalga)
    zurna(p) {
      const k = att(p, 90); if (k < 0.02) return; const st = 0.16; let deg = 3;
      for (let i = 0; i < 16; i++) {
        if (i % 4 === 0) { tone(62, 0.3, 0.35 * k, 'sine', i * st, 0.6); noise(0.12, 200, 0.6, 0.3 * k, 'lowpass', i * st); }
        if (i % 4 === 2) noise(0.06, 2400, 1, 0.18 * k, 'bandpass', i * st);
        deg = clamp(deg + pick([-1, 1, 1, -1, 2, -2]), 0, HICAZ.length - 1);
        tone(hz(HICAZ[deg] + 12), st * 1.1, 0.05 * k, 'square', i * st, 0, 2600, 0.012);
      }
    },
  };
  S.snd = SND;

  /* ---------------- HUD: konuşma balonu, menü, kazı kazan kartı, nazar sayacı ---------------- */
  const css = document.createElement('style');
  css.textContent = `#spMenu{position:fixed;inset:0;z-index:61;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.5);font:500 15px Rajdhani,Arial,sans-serif;color:#f2f2f2}
  #spMenu .bx{width:min(560px,92vw);max-height:84vh;overflow:auto;background:#16181c;border:1px solid #3a3d44;border-top:4px solid var(--ac,#d9a441);border-radius:8px;padding:16px 20px;box-shadow:0 18px 60px rgba(0,0,0,.6)}
  #spMenu .t{font:700 21px Arial;letter-spacing:.04em}#spMenu .s{opacity:.78;margin:4px 0 10px;line-height:1.35;white-space:pre-line}
  #spMenu .o{display:flex;gap:10px;align-items:center;padding:9px 12px;margin:6px 0;border-radius:6px;background:#23262c;cursor:pointer}#spMenu .o:hover{background:#2c3038}
  #spMenu .o.d{opacity:.45;cursor:default}#spMenu .o b{display:inline-block;min-width:22px;color:#d9a441}#spMenu .o i{margin-left:auto;font-style:normal;color:#ffd25a;font-weight:700}
  #spMenu .x{margin-top:8px;text-align:right;opacity:.7;cursor:pointer}
  #spBub{position:fixed;z-index:22;pointer-events:none;padding:5px 10px;border-radius:9px;background:rgba(10,12,18,.84);color:#fff3dc;font:600 13px Rajdhani,Arial;border:1px solid rgba(217,164,65,.6);display:none;transform:translate(-50%,-100%);white-space:nowrap;max-width:none}
  #spCard{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:23;display:none;gap:10px;padding:12px 16px;background:linear-gradient(#f6e7b4,#e9c96a);border:3px solid #9a6b12;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.5);font:800 34px Arial;color:#6b2a00}
  #spCard span{width:62px;height:62px;display:flex;align-items:center;justify-content:center;background:#b9b9b9;border-radius:8px;transition:background .25s}
  #spCard span.on{background:#fffaf0}
  #spNazar{position:fixed;left:22px;top:64px;z-index:5;font:700 13px Rajdhani,Arial;letter-spacing:.08em;color:#cfe6ff;text-shadow:0 0 6px #000;display:flex;align-items:center;gap:6px;opacity:.92}
  #spNazar i{width:15px;height:15px;border-radius:50%;background:radial-gradient(circle,#111 0 18%,#9fd3ff 19% 38%,#fff 39% 55%,#1d4fb8 56%);box-shadow:0 0 5px #3a7bff}`;
  document.head.appendChild(css);
  const bubEl = document.createElement('div'); bubEl.id = 'spBub'; document.body.appendChild(bubEl);
  const menuEl = document.createElement('div'); menuEl.id = 'spMenu'; document.body.appendChild(menuEl);
  const cardEl = document.createElement('div'); cardEl.id = 'spCard'; document.body.appendChild(cardEl);
  const nazEl = document.createElement('div'); nazEl.id = 'spNazar'; document.body.appendChild(nazEl);
  let bub = null;    // { at: Vector3, y, t }
  function say(at, text, t = 3, y = 2.05) { bub = { at, y, t }; bubEl.textContent = text; if (G.vo) G.vo.bark(text, at); }
  function bubUpdate(dt) {
    if (!bub) return; bub.t -= dt;
    _v.copy(bub.at); _v.y += bub.y; _v.project(G.camera);
    const ok = bub.t > 0 && _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1 && !G.modal && G.camera.position.distanceTo(bub.at) < 45;
    bubEl.style.display = ok ? 'block' : 'none';
    if (ok) { bubEl.style.left = ((_v.x * 0.5 + 0.5) * innerWidth).toFixed(0) + 'px'; bubEl.style.top = ((-_v.y * 0.5 + 0.5) * innerHeight).toFixed(0) + 'px'; }
    if (bub.t <= 0) bub = null;
  }
  // menü: seçenekler 1-9 veya tıklama; Esc kapatır
  let menuItems = null, menuClose = null;
  function menu(title, sub, items, accent = '#d9a441', onClose = null) {
    G.modal = true; document.exitPointerLock?.(); G.input.clearKeys && G.input.clearKeys();
    menuItems = items; menuClose = onClose;
    menuEl.innerHTML = `<div class="bx" style="--ac:${accent}"><div class="t">${title}</div><div class="s">${sub}</div>
      ${items.map((it, i) => `<div class="o${it.dis ? ' d' : ''}" data-i="${i}"><b>${i + 1}</b><div><div style="font:700 15px Arial">${it.t}</div>${it.d ? `<div style="opacity:.7;font-size:13px">${it.d}</div>` : ''}</div><i>${it.k || ''}</i></div>`).join('')}
      <div class="x">Kapat (Esc) · Cüzdan: <b>${TL(G.money || 0)}</b></div></div>`;
    menuEl.style.display = 'flex';
    menuEl.querySelectorAll('[data-i]').forEach((el) => el.addEventListener('click', () => choose(+el.dataset.i)));
    menuEl.querySelector('.x').addEventListener('click', closeMenu);
  }
  function choose(i) { const it = menuItems && menuItems[i]; if (!it || it.dis) return; const keep = it.act && it.act(); if (!keep && menuEl.style.display === 'flex' && menuItems && menuItems.includes(it)) closeMenu(); }
  function closeMenu() {
    if (menuEl.style.display !== 'flex') return;
    menuEl.style.display = 'none'; menuItems = null; G.modal = false;
    const f = menuClose; menuClose = null; if (f) f();
    try { G.renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); } catch (e) {}
  }
  addEventListener('keydown', (e) => {
    if (menuEl.style.display !== 'flex' || e.repeat) return;
    if (e.code === 'Escape') { closeMenu(); return; }
    const m = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (m) { e.preventDefault(); choose(+m[2] - 1); }
  });
  S.menuOpen = () => menuEl.style.display === 'flex';
  (G.modalWho || (G.modalWho = [])).push(S.menuOpen);
  S.closeMenu = closeMenu;

  const pay = (n, who) => {
    if ((G.money || 0) < n) { G.audio.fail && G.audio.fail(); G.hud.toast(who, `Cüzdanda ${TL(n)} yok doktor. ATM'ye uğra.`, 'bad'); return false; }
    G.money -= n; SND.coin(); return true;
  };
  const heal = (n) => { P.hp = Math.min(100, P.hp + n); };
  const rep = (k, n) => { if (G.repAdd) G.repAdd(k, n); };

  /* ---------------- figürler (iskeletli, statik; yalnız yakındayken güncellenir) ---------------- */
  const SKIN = [0xf1c7a5, 0xe0ac86, 0xc58c62, 0xd9a47c, 0xeac09b];
  const figs = [];
  function figure(kind, col, x, z, ry, seatY = null, scale = 1) {
    const h = humanModel(kind, { skin: pick(SKIN), shoes: 0x1e1712, hair: 0x1a1a1a, pants: 0x2a2a2e, shirt: 0x5a5a60, ...col });
    h.root.position.set(x, 0, z); h.root.rotation.y = ry; if (scale !== 1) h.root.scale.setScalar(scale);
    root.add(h.root);
    if (seatY != null) seatHuman(h, x, seatY, z, ry); else { h.play('Idle', 0); h.mixer && h.mixer.update(R() * 3); }
    const f = { h, seated: seatY != null, vis: true, pos: new V(x, 0, z) }; figs.push(f);
    (G.staticNPCs || (G.staticNPCs = [])).push({ p: f.pos, r: 0.35 });
    return f;
  }

  /* ---------------- kaldırım noktaları ---------------- */
  const cands = [];
  for (const e of W.edges) {
    const a = W.nodes[e.a], b = W.nodes[e.b];
    const _ll = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / _ll, dz = (b.z - a.z) / _ll, px = -dz, pz = dx;
    for (let s = 25; s < e.len - 14; s += 30) for (const sd of [-1, 1]) {
      const off = sd * (e.w / 2 + 2.9), x = a.x + dx * s + px * off, z = a.z + dz * s + pz * off;
      if (z > COAST - 5 || W.roadDist(x, z) < 1.6) continue;
      probe.set(x, 0, z); if (W.collideCircle(probe, 1.15, 0, 1.8)) continue;
      cands.push({ x, z, ry: Math.atan2(-px * sd, -pz * sd), nx: -px * sd, nz: -pz * sd, ax: dx, az: dz, used: false });
    }
  }
  S.cands = cands;
  // olaylar için sık kaldırım noktaları (8 m'de bir; çarpışma kullanım anında denetlenir)
  const walks = [];
  for (const e of W.edges) {
    const a = W.nodes[e.a], b = W.nodes[e.b];
    const _ll = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / _ll, dz = (b.z - a.z) / _ll, px = -dz, pz = dx;
    for (let s = 14; s < e.len - 10; s += 8) for (const sd of [-1, 1]) {
      const off = sd * (e.w / 2 + 2.7), x = a.x + dx * s + px * off, z = a.z + dz * s + pz * off;
      if (z > COAST - 5 || W.roadDist(x, z) < 1.4) continue;
      walks.push({ x, z, ry: Math.atan2(-px * sd, -pz * sd), nx: -px * sd, nz: -pz * sd, ax: dx, az: dz });
    }
  }
  const taken = [];
  const farFrom = (c, list, d) => list.every((o) => Math.hypot(o.x - c.x, o.z - c.z) >= d);
  function takeSpot(kind, near, rad = 1.15) {
    const pool = near ? cands.filter((c) => !c.used).sort((a, b) => Math.hypot(a.x - door.x, a.z - door.z) - Math.hypot(b.x - door.x, b.z - door.z))
      : cands.filter((c) => !c.used).map((c) => [c, rnd()]).sort((a, b) => a[1] - b[1]).map((a) => a[0]);
    for (const c of pool) {
      if (!farFrom(c, taken, 14)) continue;
      if (!near && !farFrom(c, taken.filter((t) => t.kind === kind), 75)) continue;
      if (near && Math.hypot(c.x - door.x, c.z - door.z) < 22) continue;
      if (rad > 1.15) { probe.set(c.x, 0, c.z); if (W.collideCircle(probe, rad, 0, 1.8)) continue; }
      c.used = true; taken.push({ x: c.x, z: c.z, kind }); return c;
    }
    return null;
  }
  // nesneyi yerleştir: yola bakan +z, çarpışma kutusu
  function place(obj, c, w, d, h = 2) {
    obj.position.set(c.x, 0, c.z); obj.rotation.y = c.ry; root.add(obj);
    const along = Math.abs(c.ax) > Math.abs(c.az), hw = (along ? w : d) / 2, hd = (along ? d : w) / 2;
    W.addBox(c.x - hw, c.x + hw, c.z - hd, c.z + hd, h, 0, 'prop');
  }
  // eşyanın önündeki (yol tarafı) nokta
  const front = (c, k = 1.1) => new V(c.x + c.nx * k, 0, c.z + c.nz * k);
  // yerel → dünya (spot'a göre)
  const local = (c, lx, lz) => new V(c.x + c.nx * lz + c.nz * lx, 0, c.z + c.nz * lz - c.nx * lx);

  function addItem(it) { it.vis = true; S.items.push(it); return it; }

  /* ================= ETKİLEŞİMLİ EŞYALAR ================= */

  /* ---- ATM ---- */
  // maaş hesabı: para bir yerden gelir. Marvard Acil her sabah 09.00'da günlük hakedişi yatırır (nöbette kurtarılan hasta primi dahil);
  // ATM günlük çekim limiti 3.000 TL (gece yarısı yenilenir). Bakiye ve limit kalıcı.
  const BANK_KEY = 'pendik.bank', BMETA_KEY = 'pendik.bank.meta';
  const DAY_LIMIT = 3000, SALARY = 1800, PER_SAVE = 60;
  G.bank = +(localStorage.getItem(BANK_KEY) || 1500);
  let BM = {}; try { BM = JSON.parse(localStorage.getItem(BMETA_KEY) || '{}'); } catch (e) {}
  const saveBank = () => { localStorage.setItem(BANK_KEY, String(Math.round(G.bank))); localStorage.setItem(BMETA_KEY, JSON.stringify(BM)); };
  const dayIdx = () => Math.floor((G.clock || 0) / 1440) + (G.day || 1) * 0;   // oyun saati dakika: 1440 = bir gün
  const payIdx = () => Math.floor(((G.clock || 0) - 540) / 1440);              // 09.00'da döner
  const withdrawnToday = () => (BM.wDay === dayIdx() ? BM.w || 0 : 0);
  const leftToday = () => Math.max(0, DAY_LIMIT - withdrawnToday());
  function bankTick() {
    const pi = payIdx();
    if (BM.pay == null || pi < BM.pay) { BM.pay = pi; BM.saved0 = (G.stats && G.stats.saved) || 0; saveBank(); return; }   // yeni oturum / saat geri: maaşı tekrar ödeme
    if (pi > BM.pay) {
      const saved = Math.max(0, ((G.stats && G.stats.saved) || 0) - (BM.saved0 || 0)), prim = Math.min(20, saved) * PER_SAVE, n = SALARY + prim;
      G.bank += n; BM.pay = pi; BM.saved0 = (G.stats && G.stats.saved) || 0; BM.last = n; saveBank();
      G.hud && G.hud.toast && G.hud.toast('MAAŞ YATTI', `Marvard Acil günlük hakediş ${TL(SALARY)}${prim ? ` + ${saved} hasta primi ${TL(prim)}` : ''} · Bakiye ${TL(G.bank)}`, 'good');
    }
  }
  function withdraw(n, it) {
    if (G.bank < n) { G.hud.toast('ATM', `Yetersiz bakiye · Hesapta ${TL(G.bank)} var. Maaş her sabah 09.00'da yatar.`, 'bad'); return; }
    if (leftToday() < n) { G.hud.toast('ATM', `Günlük çekim limitin doldu (${TL(DAY_LIMIT)}). Kalan: ${TL(leftToday())} · Limit gece yarısı yenilenir.`, 'bad'); return; }
    G.bank -= n; G.money += n; if (BM.wDay !== dayIdx()) { BM.wDay = dayIdx(); BM.w = 0; } BM.w += n; saveBank(); SND.coin(it.pos);
    G.hud.toast('ATM', `${TL(n)} çekildi · Bakiye ${TL(G.bank)} · Bugün kalan limit ${TL(leftToday())}`, 'good');
  }
  G.bankTick = bankTick;
  const atmTex = signTex('ATM', '#1c5d4a', '#ffffff', '7/24 · PARA ÇEK / YATIR');
  const atmScr = canvasTex(256, 192, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e3a5a'); g.addColorStop(1, '#06182a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#e8f4ff'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.fillText('HOŞ GELDİNİZ', w / 2, 70); x.font = '17px Arial'; x.fillText('Kartınızı takınız', w / 2, 108); x.fillStyle = '#7fd1ff'; x.fillRect(40, 140, w - 80, 4); });
  function buildATM() {
    const p = parts();
    p.box(0.92, 1.95, 0.72, 0, 0.975, 0, 0x8e959c, { metal: true }).box(0.96, 0.08, 0.76, 0, 1.99, 0, 0x2b2f34)
      .box(0.8, 0.9, 0.06, 0, 1.38, 0.37, 0x30353b).box(0.8, 0.12, 0.28, 0, 0.98, 0.45, 0x5a6168, { metal: true })
      .box(0.26, 0.04, 0.18, -0.12, 1.06, 0.48, 0x1c1f23, { rx: -0.35 }).box(0.14, 0.03, 0.02, 0.22, 1.12, 0.45, 0x0a0a0a)
      .box(0.34, 0.03, 0.02, 0, 0.86, 0.39, 0x0a0a0a).box(0.86, 0.05, 0.5, 0, 1.86, 0.55, 0x2b2f34);
    for (let i = 0; i < 12; i++) p.box(0.05, 0.012, 0.04, -0.21 + (i % 3) * 0.06, 1.085 - Math.floor(i / 3) * 0.035, 0.42 + Math.floor(i / 3) * 0.012, 0xd0d4d8);
    const g = p.build();
    const scr = plane(atmScr, 0.42, 0.32, 0.9); scr.position.set(0, 1.42, 0.405); scr.rotation.x = -0.12; g.add(scr);
    const sg = plane(atmTex, 0.9, 0.24, 0.7); sg.position.set(0, 2.15, 0.0); g.add(sg); const sg2 = sg.clone(); sg2.rotation.y = Math.PI; g.add(sg2);
    return g;
  }
  function atmMenu(it) {
    const gun = P.gunOut;
    const cash = G.money || 0;
    const items = [
      { t: 'Para çek', d: 'Maaş hesabından', k: '₺200', dis: G.bank < 200 || leftToday() < 200, act: () => withdraw(200, it) },
      { t: 'Para çek', d: `Büyük çekim · bugün kalan limit ${TL(leftToday())}`, k: '₺1.000', dis: G.bank < 1000 || leftToday() < 1000, act: () => withdraw(1000, it) },
      { t: 'Para yatır', d: 'Cüzdandaki paranın yarısı (soyulursan kaybetmezsin)', k: TL(Math.floor(cash / 2)), dis: cash < 2, act: () => { const n = Math.floor(G.money / 2); G.money -= n; G.bank += n; saveBank(); SND.coin(it.pos); G.hud.toast('ATM', `${TL(n)} yatırıldı · Bakiye ${TL(G.bank)}`, 'good'); } },
      { t: 'Bakiye sorgula', d: 'Hesap özeti', k: TL(G.bank), act: () => { G.hud.toast('ATM', `Bakiye ${TL(G.bank)} · Son maaş ${BM.last ? TL(BM.last) : '—'} (her sabah 09.00, kurtarılan hasta başına +${TL(PER_SAVE)} prim) · Bugün kalan çekim ${TL(leftToday())}`, ''); } },
    ];
    if (gun) items.push({ t: 'ATM\'yi zorla aç', d: 'Silahın kabzasıyla kasayı kır — alarm çalar, polis gelir', k: '★★', dis: (it.robbedT || 0) > G.t, act: () => { startAtmRob(it); } });
    menu('BANKAMATİK', `Marvard Acil maaş hesabı · Bakiye ${TL(G.bank)} · Günlük limit ${TL(DAY_LIMIT)} (kalan ${TL(leftToday())})`, items, '#2fa37a');
  }
  let atmRob = null;
  function startAtmRob(it) { atmRob = { it, t: 0 }; G.hud.toast('ATM', 'Kasayı zorluyorsun… E\'ye basılı tut, yakında olmayan polis duymasın!', 'bad'); }

  /* ---- İÇECEK OTOMATI ---- */
  const vendTex = canvasTex(256, 384, (x, w, h) => {
    x.fillStyle = '#0d0f12'; x.fillRect(0, 0, w, h);
    const cols = ['#e8e8e8', '#d42a2a', '#3a9a3a', '#e8a020', '#3a6ad8', '#c8c040'];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const cx = 22 + c * 38, cy = 30 + r * 66; x.fillStyle = cols[(r * 2 + c) % cols.length]; x.fillRect(cx - 9, cy, 18, 42); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(cx - 7, cy + 2, 4, 38); x.fillStyle = '#ffe9a8'; x.font = 'bold 11px Arial'; x.fillText('₺15', cx - 11, cy + 56); }
    x.fillStyle = '#444'; for (let r = 0; r < 5; r++) x.fillRect(4, 88 + r * 66, w - 8, 3);
  });
  const vendSign = signTex('SOĞUK İÇECEK', '#b3262d', '#ffffff', 'AYRAN · GAZOZ · SU');
  function buildVend() {
    const p = parts();
    p.box(1.0, 1.85, 0.8, 0, 0.925, 0, 0xb3262d).box(1.04, 0.06, 0.84, 0, 1.88, 0, 0x7a1418).box(0.22, 0.7, 0.04, 0.33, 1.1, 0.41, 0x2a2a2e)
      .box(0.1, 0.06, 0.02, 0.33, 1.3, 0.435, 0xd0d0d0, { metal: true }).box(0.6, 0.2, 0.06, -0.12, 0.3, 0.41, 0x141414).box(0.9, 0.06, 0.8, 0, 0.03, 0, 0x2a2a2e);
    for (let i = 0; i < 6; i++) p.box(0.04, 0.04, 0.02, 0.29 + (i % 2) * 0.08, 1.05 - Math.floor(i / 2) * 0.07, 0.435, 0xe0e0e0);
    const g = p.build();
    const gl = plane(vendTex, 0.58, 1.12, 0.75); gl.position.set(-0.12, 1.12, 0.405); g.add(gl);
    const sg = plane(vendSign, 0.96, 0.24, 0.6); sg.position.set(0, 1.74, 0.41); g.add(sg);
    return g;
  }
  const DRINKS = [['Ayran', 'Köpüklü, buz gibi.'], ['Gazoz', 'Mahalle bakkalının tadı.'], ['Soğuk çay', 'Şeftalili.'], ['Maden suyu', 'Limonlu. Mide için birebir.'], ['Vişne suyu', 'Koyu kıvamlı.']];
  function vendUse(it) {
    if (it.stuck) {
      it.kick = (it.kick || 0) + 1; it.shake = 0.5; SND.kick(it.pos); G.shake(0.12);
      const r = R();
      if (r < 0.45 || it.kick >= 3) { it.stuck = false; it.kick = 0; SND.clunk(it.pos); SND.clunk(it.pos); heal(22); G.hud.toast('OTOMAT', 'Bir tekme, iki şişe! Takılan da düştü, bir tane de bonus. +22 can', 'good'); }
      else if (r < 0.62) { G.hud.toast('OTOMAT', '"Kardeşim makineyi kırma, sigortası yok!" — karşı dükkândan bağıran bir ses.', 'bad'); if (G.street) G.street.event(it.pos, 'bump'); }
      else G.hud.toast('OTOMAT', 'Şişe sallandı… ama hâlâ takılı.', '');
      return;
    }
    if (!pay(15, 'OTOMAT')) return;
    if (R() < 0.3) { it.stuck = true; it.kick = 0; G.hud.toast('OTOMAT', 'Şişe spiralde takıldı kaldı! Tekmelemeyi dene (E).', 'bad'); tone(220, 0.4, 0.08, 'square'); return; }
    const d = pick(DRINKS); SND.clunk(it.pos); heal(12); G.hud.toast('OTOMAT', `${d[0]} · ${d[1]} +12 can`, 'good');
  }

  /* ---- KAZI KAZAN GİŞESİ ---- */
  const lotTex = signTex('ŞANS GİŞESİ', '#e0b21c', '#5a1a00', 'KAZI KAZAN · BUGÜN BÜYÜK İKRAMİYE');
  const lotPoster = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#c21d1d'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd84a'; x.font = 'bold 44px Arial'; x.textAlign = 'center'; x.fillText('KAZI', w / 2, 70); x.fillText('KAZAN', w / 2, 120); x.font = 'bold 30px Arial'; x.fillStyle = '#fff'; x.fillText('₺25.000', w / 2, 180); x.font = '18px Arial'; x.fillText('3 aynı simge = ikramiye', w / 2, 220); });
  function buildLottery() {
    const p = parts(), Y = 0xe8c12a, Rd = 0xb02222;
    p.box(1.7, 2.3, 0.08, 0, 1.15, -0.62, Y).box(0.08, 2.3, 1.3, -0.81, 1.15, 0, Y).box(0.08, 2.3, 1.3, 0.81, 1.15, 0, Y)
      .box(1.7, 1.05, 0.1, 0, 0.525, 0.6, Rd).box(1.8, 0.06, 0.4, 0, 1.08, 0.66, 0xd8d2c4).box(1.7, 0.42, 0.1, 0, 2.09, 0.6, Rd)
      .box(1.9, 0.1, 1.5, 0, 2.35, 0.04, 0x7a1616).box(1.5, 0.02, 1.1, 0, 0.03, 0, 0x5a5a5a);
    for (let i = 0; i < 5; i++) p.box(0.18, 0.12, 0.004, -0.5 + i * 0.25, 1.32, -0.57, [0xffd84a, 0x3ad86a, 0xff6a3a, 0x6ad8ff, 0xff4aa8][i]);
    const g = p.build();
    const sg = plane(lotTex, 1.7, 0.4, 0.65); sg.position.set(0, 2.09, 0.66); g.add(sg);
    const po = plane(lotPoster, 0.5, 0.5, 0.45); po.position.set(0.5, 0.55, 0.66); g.add(po);
    return g;
  }
  const SYM = ['★', '♦', '☘', '♥', '₺', '☾'];
  let cardT = 0;
  function scratch(it) {
    if (cardT > 0) return;
    if (!pay(20, 'ŞANS GİŞESİ')) return;
    const r = R();
    let prize = 0, s;
    if (r < 0.004) { prize = 25000; s = ['₺', '₺', '₺']; } else if (r < 0.035) { prize = 1000; s = ['★', '★', '★']; } else if (r < 0.16) { prize = 100; s = ['☘', '☘', '☘']; } else if (r < 0.36) { prize = 20; s = ['♥', '♥', '♥']; }
    else { s = [pick(SYM), pick(SYM), pick(SYM)]; if (s[0] === s[1] && s[1] === s[2]) s[2] = SYM[(SYM.indexOf(s[2]) + 1) % SYM.length]; }
    cardEl.innerHTML = s.map((c) => `<span>${c}</span>`).join(''); cardEl.style.display = 'flex'; cardT = 3.2;
    const sp = cardEl.querySelectorAll('span'); sp.forEach((e, i) => setTimeout(() => { e.classList.add('on'); SND.scratch(); }, 350 + i * 450));
    G.later(1.9, () => {
      if (prize >= 1000) { G.money += prize; SND.win(); G.hud.big(prize >= 25000 ? 'BÜYÜK İKRAMİYE!' : 'KAZANDIN!', `Kazı kazandan ${TL(prize)} çıktı! Gişedeki amca ağzı açık bakıyor.`, 'good', 4); G.audio.money(); }
      else if (prize > 0) { G.money += prize; SND.win(); G.hud.toast('KAZI KAZAN', prize === 20 ? 'Amorti! Paranı geri aldın.' : `${TL(prize)} kazandın! "Uğurlu elin varmış doktor."`, 'good'); }
      else G.hud.toast('KAZI KAZAN', pick(['Boş çıktı. "Bir dahakine abi, kısmet."', 'Hiçbir şey. Kazınan sadece umutların.', 'Boş. Gişeci teselli olarak bir sakız uzattı.']), '');
    });
  }

  /* ---- ANKESÖRLÜ TELEFON ---- */
  const phoneTex = signTex('TELEFON', '#18407a', '#ffd84a', null, 256, 64);
  function buildPhone() {
    const p = parts(), B = 0x1d3f7a;
    p.box(0.1, 1.2, 0.1, 0, 0.6, -0.15, 0x6c737a, { metal: true }).box(0.72, 1.0, 0.06, 0, 1.5, -0.2, B).box(0.06, 1.0, 0.48, -0.33, 1.5, 0.02, B).box(0.06, 1.0, 0.48, 0.33, 1.5, 0.02, B)
      .box(0.76, 0.06, 0.52, 0, 2.02, 0.02, 0x15305e).box(0.34, 0.5, 0.16, 0, 1.45, -0.1, 0x2b2f35, { metal: true })
      .box(0.08, 0.26, 0.08, -0.12, 1.5, 0.0, 0xe8c12a).box(0.18, 0.18, 0.02, 0.05, 1.42, -0.015, 0x15171a)
      .box(0.04, 0.02, 0.02, 0.12, 1.62, -0.015, 0x999999, { metal: true }).box(0.3, 0.02, 0.3, 0, 0.01, -0.1, 0x50555a);
    const g = p.build();
    const sg = plane(phoneTex, 0.68, 0.17, 0.6); sg.position.set(0, 1.9, 0.285); g.add(sg);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0x331111 })); lamp.position.set(0.12, 1.72, -0.01); g.add(lamp); g.userData.lamp = lamp;
    return g;
  }
  const PHONE_IDLE = [
    'Jetonu attın. Hat cızırdıyor… uzaktan bir ses: "Doktor… borcun faiziyle büyüyor." Klik.',
    'Annemi aradın. "Oğlum yemek yedin mi? Nöbetten sonra uyu biraz." İçin ısındı. +5 can',
    'Bir numara çevirdin. "Pendik Lastik, buyrun?" Yanlış numara.',
    'Ahizede hışırtı. Biri nefes alıyor… sonra kapattı.',
    'Hastaneyi aradın: "Acil yoğun hocam, siz neredesiniz?!" Hemen kapattın.',
    'Jeton yuttu. Telefon 2 lira kazandı, sen bir şey kazanmadın.',
  ];

  /* ---- GAZETE BAYİ ---- */
  const newsTex = canvasTex(512, 320, () => {});
  let headline = null;
  function makeHeadline() {
    const st = G.stats || {}, rp = G.rep || { hosp: 45, street: 35 };
    const pool = [];
    if (G.wanted >= 3) pool.push(['PENDİK\'TE BEYAZ ÖNLÜKLÜ ŞÜPHELİ ARANIYOR', `Polis ${G.wanted} yıldızlı alarm verdi: "Doktor kılığında biri şehri birbirine kattı."`]);
    if (G.wanted >= 1) pool.push(['SAHİLDE POLİS KOVALAMACASI', 'Görgü tanıkları: "Önlüklü biri arabayla kaldırıma çıktı."']);
    if ((G.chaos || 0) > 40) pool.push(['SOKAKLAR KARIŞTI, ESNAF KEPENK İNDİRDİ', 'Belediye: "Çay bahçeleri geçici olarak kapalı."']);
    if ((st.saved || 0) >= 3) pool.push([`MARVARD ACİL'İN KAHRAMANI: ${st.saved} HAYAT`, 'Hasta yakınları gece nöbetindeki doktoru anlattı.']);
    if (rp.street > 60) pool.push(['YERALTINDA YENİ BİR İSİM: "DOKTOR"', 'Çeteler arasında konuşulan gizemli kişi kim?']);
    if (rp.hosp > 65) pool.push(['BAŞHEKİMDEN GECE NÖBETİNE ÖVGÜ', '"Böyle hekimler sayesinde acil ayakta."']);
    if ((st.copsDown || 0) > 0) pool.push(['EMNİYETTE ALARM: EKİPLERE SALDIRI', 'Pendik\'te gece boyu yol kontrolleri yapılacak.']);
    pool.push(['SİMİDE YİNE ZAM GELDİ', 'Simitçiler: "Susam ithal, biz ne yapalım?"'], ['MARTILAR BALIKÇILARIN EKMEĞİNE GÖZ DİKTİ', 'Sahilde martı-balıkçı gerginliği sürüyor.'],
      ['LODOS UYARISI: DENİZE YAKLAŞMAYIN', 'Meteoroloji gece boyu kuvvetli rüzgâr bekliyor.'], ['D-100\'DE TRAFİK ÇİLESİ', 'Kartal-Pendik arası 45 dakika sürdü.'],
      ['KAYNARCA\'DA KAYIP KEDİ BULUNDU', 'Tekir "Paşa" üç gün sonra evine döndü.'], ['ACİL SERVİSLERDE NÖBET YOĞUNLUĞU', 'Sağlık çalışanları: "Biz de insanız."']);
    const h = (G.wanted >= 3 || (G.chaos || 0) > 40) && R() < 0.75 ? pool[0] : pick(pool);
    headline = h;
    const x = newsTex._x, w = 512, hh = 320;
    x.fillStyle = '#f2efe6'; x.fillRect(0, 0, w, hh); x.fillStyle = '#b01c1c'; x.fillRect(0, 0, w, 58); x.fillStyle = '#fff'; x.font = 'bold 40px Georgia, serif'; x.textAlign = 'center'; x.fillText('PENDİK POSTASI', w / 2, 44);
    x.fillStyle = '#111'; x.font = 'bold 34px Arial'; x.textAlign = 'left';
    const words = h[0].split(' '); let line = '', y = 104; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (x.measureText(t).width > w - 30) { x.fillText(line, 15, y); line = wd; y += 38; } else line = t; } x.fillText(line, 15, y);
    x.font = '18px Georgia'; x.fillStyle = '#333'; x.fillText(h[1].slice(0, 52), 15, y + 34);
    x.fillStyle = '#8a8a8a'; x.fillRect(15, y + 50, 220, hh - y - 66); x.fillStyle = '#bbb'; for (let i = 0; i < 6; i++) x.fillRect(250, y + 52 + i * 16, 240, 7);
    newsTex.needsUpdate = true;
  }
  makeHeadline();
  function buildNews() {
    const p = parts(), Gn = 0x2c5a3c;
    p.box(1.5, 1.7, 0.08, 0, 0.85, -0.3, Gn).box(0.06, 1.7, 0.66, -0.72, 0.85, 0, Gn).box(0.06, 1.7, 0.66, 0.72, 0.85, 0, Gn)
      .box(1.7, 0.06, 0.95, 0, 1.95, 0.08, 0x1e3e2a).box(0.04, 0.3, 0.04, -0.75, 1.8, 0.5, 0x777777, { metal: true }).box(0.04, 0.3, 0.04, 0.75, 1.8, 0.5, 0x777777, { metal: true });
    for (let r = 0; r < 3; r++) { p.box(1.38, 0.03, 0.3, 0, 0.45 + r * 0.42, -0.1 + r * 0.02, 0x3a3a3a, { rx: -0.25 }); for (let k = 0; k < 4; k++) p.box(0.3, 0.02, 0.26, -0.5 + k * 0.33, 0.48 + r * 0.42, -0.09 + r * 0.02, [0xeeeeee, 0xf2e8d2, 0xe8e8e8, 0xf0eee8][k], { rx: -0.25 }); }
    for (let k = 0; k < 4; k++) p.box(0.3, 0.025, 0.06, -0.5 + k * 0.33, 0.495 + 2 * 0.42, -0.2, [0xb01c1c, 0x1d4f91, 0x111111, 0xe0a020][k], { rx: -0.25 });
    const g = p.build();
    const pg = plane(newsTex, 0.78, 0.49, 0.35); pg.position.set(0, 1.5, 0.0); pg.rotation.x = -0.1; g.add(pg);
    const sg = plane(signTex('GAZETE · DERGİ', '#1e3e2a', '#f2e8c8', null, 512, 96), 1.4, 0.26, 0.5); sg.position.set(0, 2.1, 0.56); g.add(sg);
    return g;
  }

  /* ---- AYAKKABI BOYACISI ---- */
  function buildShine() {
    const p = parts(), Br = 0xc9a03a, Wd = 0x6b3a1c;
    p.box(0.55, 0.32, 0.36, 0, 0.16, 0.25, Wd).box(0.6, 0.04, 0.4, 0, 0.34, 0.25, Br, { metal: true }).box(0.14, 0.16, 0.26, 0, 0.44, 0.25, Wd)
      .box(0.22, 0.04, 0.3, 0, 0.53, 0.25, Br, { metal: true });
    for (let i = 0; i < 4; i++) p.sph(0.05, -0.2 + i * 0.13, 0.4, 0.38, Br, { metal: true, sy: 1.2 });
    for (let i = 0; i < 3; i++) p.cyl(0.035, 0.035, 0.1, -0.18 + i * 0.07, 0.41, 0.12, [0x111111, 0x5a2a10, 0x8a6a40][i], { seg: 8 });
    p.cyl(0.18, 0.16, 0.05, 0, 0.3, -0.25, 0x3a2a1c, { seg: 14 }).cyl(0.03, 0.03, 0.28, 0, 0.14, -0.25, 0x555555, { metal: true }); // tabure
    p.box(0.5, 0.45, 0.45, 0.62, 0.225, 0.1, 0x7a1a1a).box(0.5, 0.5, 0.06, 0.62, 0.7, -0.1, 0x7a1a1a); // müşteri koltuğu
    const g = p.build();
    const sg = plane(signTex('BOYACI', '#3a2010', '#f0d79a', 'AYNA GİBİ PARLATIRIZ', 384, 128), 0.5, 0.17, 0.4); sg.position.set(0, 0.2, 0.44); g.add(sg);
    return g;
  }
  const SHINE_LINES = ['"Ayakkabı adamın aynasıdır abi!"', '"Doktor bey, bu ne çamur? Ameliyattan mı çıktın?"', '"Boya, cila, fırça… Pendik\'in en parlak ayakkabısı!"', '"Kırk yıldır bu köşedeyim, neler gördüm neler."'];

  /* ---- SOKAK MÜZİSYENİ ---- */
  function buildBusker() {
    const p = parts();
    p.box(0.7, 0.1, 0.32, 0, 0.05, 0.55, 0x3a1a10).box(0.66, 0.02, 0.28, 0, 0.1, 0.55, 0x8a1a2a);
    for (let i = 0; i < 9; i++) p.cyl(0.013, 0.013, 0.004, -0.2 + R() * 0.4, 0.115, 0.48 + R() * 0.14, i % 3 ? 0xd8b84a : 0xc0c0c0, { seg: 8, metal: true });
    p.box(0.42, 0.62, 0.02, 0.62, 0.55, 0.3, 0xd8c8a0, { ry: -0.3 }).box(0.03, 0.55, 0.03, 0.62, 0.27, 0.22, 0x5a3a20);
    const g = p.build();
    const sg = plane(signTex('BİR ŞARKI BİR ÇAY', '#d8c8a0', '#3a1a10', 'ne verirsen gönlünden', 384, 256), 0.4, 0.27, 0.15); sg.position.set(0.62, 0.62, 0.32); sg.rotation.y = -0.3; g.add(sg);
    return g;
  }
  function sazMesh() {
    const p = parts();
    p.sph(0.16, 0, 0, 0, 0x8a4a1c, { sy: 0.55, sz: 1.35 }).box(0.045, 0.02, 0.75, 0, 0.02, 0.55, 0x5a2a10).box(0.06, 0.03, 0.12, 0, 0.03, 0.95, 0x3a1a08)
      .box(0.012, 0.005, 1.1, 0, 0.088, 0.35, 0xdddddd, { metal: true });
    const g = p.build(false); return g;
  }

  /* ---- KAHVE FALCISI ---- */
  function buildFal() {
    const p = parts();
    p.cyl(0.38, 0.38, 0.03, 0, 0.66, 0, 0x8a1a3a, { seg: 20 }).cyl(0.4, 0.33, 0.12, 0, 0.6, 0, 0x6a1028, { seg: 20 }).cyl(0.04, 0.04, 0.6, 0, 0.3, 0, 0x2a2a2a, { metal: true })
      .cyl(0.2, 0.2, 0.02, 0, 0.01, 0, 0x2a2a2a, { metal: true, seg: 14 });
    for (const [x, z] of [[0.12, 0.08], [-0.12, -0.05]]) p.cyl(0.07, 0.07, 0.01, x, 0.68, z, 0xf4f0e8, { seg: 14 }).cyl(0.034, 0.026, 0.06, x, 0.715, z, 0xf4f0e8, { seg: 10 }).cyl(0.03, 0.03, 0.005, x, 0.745, z, 0x2a1508, { seg: 10 });
    for (const a of [0, Math.PI]) p.cyl(0.17, 0.17, 0.04, Math.sin(a) * 0.62, 0.44, Math.cos(a) * 0.62, 0x5a3a20, { seg: 12 }).cyl(0.025, 0.025, 0.42, Math.sin(a) * 0.62, 0.21, Math.cos(a) * 0.62, 0x333333, { metal: true });
    // A tipi pano
    p.box(0.55, 0.8, 0.03, 0.85, 0.42, 0.25, 0x2a1a10, { rx: -0.22 }).box(0.55, 0.8, 0.03, 0.85, 0.42, 0.06, 0x2a1a10, { rx: 0.22 });
    const g = p.build();
    const sg = plane(canvasTex(256, 384, (x, w, h) => { x.fillStyle = '#1a1a1a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2e6c8'; x.font = 'bold 40px Georgia'; x.textAlign = 'center'; x.fillText('KAHVE', w / 2, 80); x.fillText('FALI', w / 2, 130); x.font = 'italic 26px Georgia'; x.fillStyle = '#e8b860'; x.fillText('tarot · el', w / 2, 190); x.fillStyle = '#f2e6c8'; x.font = 'bold 34px Arial'; x.fillText('₺25', w / 2, 270); x.font = '20px Georgia'; x.fillText('"Kısmetin açık"', w / 2, 330); }), 0.5, 0.74, 0.2);
    sg.position.set(0.85, 0.45, 0.285); sg.rotation.x = -0.22; g.add(sg);
    return g;
  }
  const FORTUNES = [
    'Fincanın dibinde iki yol görüyorum evladım. Biri bembeyaz, biri kapkara… İkisinde de aynı adam yürüyor.',
    'Bak burada bir kadın var… adı "A" ile başlıyor. Seni hâlâ düşünüyor ama yüzü buğulu.',
    'Kuş görüyorum, kanadı kırık. Haber gelecek… Bir telefon çalacak, sakın açmazlık etme.',
    'Kısmetin açık ama borcun kapanmamış. Para gelir, para gider; sen yine de sağlam dur.',
    'Fincan kapanmış, dibi çamur. Üç vakte kadar biri seni sırtından vurmak istiyor… kapına sağlam kilit tak.',
    'Yol var, uzun yol! Belki deniz, belki bir uçak… Yüksekten bak dünyaya, korkma.',
    'Bir yüzük görüyorum… ama parmakta değil, cebinde. Ne yapacaksın onunla bakalım?',
    'Hastanede beyaz, sokakta kara… Şeytan ikisinin arasında oturmuş çay içiyor.',
    'Balık var fincanında! Bereket gelecek ama önce bir kavga kopacak, uzak dur.',
  ];

  /* ---- TAVLA MASASI ---- */
  const tavTex = canvasTex(256, 192, (x) => {
    x.fillStyle = '#6b3d1f'; x.fillRect(0, 0, 256, 192); x.fillStyle = '#e8d6b0'; x.fillRect(10, 10, 112, 172); x.fillRect(134, 10, 112, 172);
    for (let h = 0; h < 2; h++) for (let k = 0; k < 12; k++) { const bx = (k < 6 ? 10 : 134) + (k % 6) * 18.6; x.fillStyle = k % 2 ? '#8a1c1c' : '#1d1d1d'; x.beginPath(); if (!h) { x.moveTo(bx, 10); x.lineTo(bx + 18.6, 10); x.lineTo(bx + 9.3, 85); } else { x.moveTo(bx, 182); x.lineTo(bx + 18.6, 182); x.lineTo(bx + 9.3, 107); } x.fill(); }
    for (let k = 0; k < 15; k++) { x.fillStyle = k % 2 ? '#f5f0e0' : '#2a2018'; x.beginPath(); x.arc(20 + (k % 5) * 18.6 + (k > 9 ? 124 : 0), k % 2 ? 22 : 170, 8, 0, 7); x.fill(); }
  });
  function buildTavla() {
    const p = parts();
    p.box(0.8, 0.04, 0.6, 0, 0.68, 0, 0x8a6a48).box(0.06, 0.66, 0.06, 0.34, 0.33, 0.24, 0x5a4030).box(0.06, 0.66, 0.06, -0.34, 0.33, 0.24, 0x5a4030)
      .box(0.06, 0.66, 0.06, 0.34, 0.33, -0.24, 0x5a4030).box(0.06, 0.66, 0.06, -0.34, 0.33, -0.24, 0x5a4030);
    for (const z of [-0.62, 0.62]) p.box(0.38, 0.04, 0.38, 0, 0.44, z, 0x3a6a8a).box(0.04, 0.42, 0.04, 0.15, 0.21, z + 0.15, 0x333333).box(0.04, 0.42, 0.04, -0.15, 0.21, z + 0.15, 0x333333).box(0.04, 0.42, 0.04, 0.15, 0.21, z - 0.15, 0x333333).box(0.04, 0.42, 0.04, -0.15, 0.21, z - 0.15, 0x333333);
    p.cyl(0.024, 0.018, 0.07, 0.3, 0.735, -0.2, 0xb8461a, { seg: 8 }).cyl(0.04, 0.04, 0.008, 0.3, 0.705, -0.2, 0xf0f0f0, { seg: 10 });
    const g = p.build();
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.38), new THREE.MeshStandardMaterial({ map: tavTex, roughness: 0.55 })); b.position.set(0, 0.715, 0); b.rotation.y = Math.PI / 2; g.add(b);
    return g;
  }
  const AMCA = ['"Şeş beş! Hadi bakalım doktor, korkma!"', '"Mars olacaksın evlat, haberin olsun."', '"Bu zar hileli değil, ben hileliyim!"', '"Yine mi düşeş? Tövbe tövbe."'];

  /* ---- GÜVERCİN YEMCİSİ ---- */
  function buildYem() {
    const p = parts();
    p.box(0.9, 0.06, 0.55, 0, 0.82, 0, 0x7a5a3a).box(0.9, 0.78, 0.04, 0, 0.4, -0.26, 0x6a4a2a).box(0.04, 0.78, 0.55, -0.43, 0.4, 0, 0x6a4a2a).box(0.04, 0.78, 0.55, 0.43, 0.4, 0, 0x6a4a2a);
    for (let i = 0; i < 6; i++) p.box(0.12, 0.08, 0.1, -0.3 + (i % 3) * 0.3, 0.9, -0.12 + Math.floor(i / 3) * 0.22, 0xd8c890);
    p.cyl(0.13, 0.13, 0.28, 0.6, 0.14, 0.1, 0xc8b07a, { seg: 10 }).cyl(0.13, 0.13, 0.28, 0.6, 0.14, -0.2, 0xc8b07a, { seg: 10 });
    const g = p.build();
    const sg = plane(signTex('GÜVERCİN YEMİ ₺5', '#e8dcc0', '#3a2a10', null, 384, 96), 0.86, 0.22, 0.3); sg.position.set(0, 0.55, 0.285); g.add(sg);
    return g;
  }
  // güvercinler (tek InstancedMesh)
  const PIG_N = 28;
  const pigGeo = (() => { const p = []; const add = (g, c) => p.push(colorize(g, c)); add(new THREE.SphereGeometry(0.09, 8, 6).scale(0.8, 0.75, 1.3).translate(0, 0.12, 0), 0x8a8f99); add(new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0.2, 0.1), 0x6a7080); add(new THREE.ConeGeometry(0.012, 0.04, 5).rotateX(Math.PI / 2).translate(0, 0.195, 0.16), 0xd8a050); add(new THREE.BoxGeometry(0.08, 0.02, 0.1).translate(0, 0.12, -0.14), 0x4a505a); add(new THREE.BoxGeometry(0.22, 0.015, 0.09).translate(0, 0.14, 0), 0x7a808a); return mergeGeometries(p); })();
  const pigs = new THREE.InstancedMesh(pigGeo, VC, PIG_N); pigs.castShadow = false; pigs.frustumCulled = false; pigs.count = 0; root.add(pigs);
  const pigState = []; let pigAt = null, pigT = 0;
  function feedPigeons(at) {
    pigAt = at.clone(); pigT = 22; pigState.length = 0;
    for (let i = 0; i < PIG_N; i++) { const a = R() * 6.28, r = 0.8 + R() * 2.4; pigState.push({ x: at.x + Math.cos(a) * 18, y: 6 + R() * 6, z: at.z + Math.sin(a) * 18, tx: at.x + Math.cos(a) * r, tz: at.z + Math.sin(a) * r, yaw: R() * 6.28, st: 'in', ph: R() * 6, d: R() * 1.5 }); }
    pigs.count = PIG_N; SND.flap(at); G.later(0.6, () => SND.flap(at));
  }
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V(1, 1, 1), _e = new THREE.Euler();
  function pigUpdate(dt) {
    if (!pigAt) return;
    pigT -= dt;
    const scare = pigT <= 0 || (P.pos.distanceTo(pigAt) > 6) || P.vehicle || (G.chaos || 0) > (pigAt._c0 ?? (pigAt._c0 = G.chaos || 0)) + 4;
    let alive = 0;
    for (let i = 0; i < pigState.length; i++) {
      const b = pigState[i];
      if (scare && b.st !== 'out') { b.st = 'out'; b.vx = (R() - 0.5) * 6; b.vz = (R() - 0.5) * 6; if (i === 0) SND.flap(pigAt); }
      if (b.st === 'in') { b.d -= dt; if (b.d < 0) { const k = Math.min(1, dt * 1.6); b.x += (b.tx - b.x) * k; b.z += (b.tz - b.z) * k; b.y += (0 - b.y) * Math.min(1, dt * 2); b.yaw = Math.atan2(b.tx - b.x, b.tz - b.z); if (b.y < 0.05) { b.y = 0; b.st = 'peck'; } } }
      else if (b.st === 'peck') { if (R() < dt * 0.8) { b.tx += (R() - 0.5) * 0.6; b.tz += (R() - 0.5) * 0.6; b.yaw = Math.atan2(b.tx - b.x, b.tz - b.z); } b.x += (b.tx - b.x) * Math.min(1, dt * 2); b.z += (b.tz - b.z) * Math.min(1, dt * 2); if (R() < dt * 0.15) SND.coo(pigAt); }
      else { b.y += dt * 5; b.x += b.vx * dt; b.z += b.vz * dt; b.yaw = Math.atan2(b.vx, b.vz); }
      if (b.y < 30) alive++;
      const flying = b.st !== 'peck', peck = b.st === 'peck' ? Math.max(0, Math.sin(G.t * 9 + b.ph)) * 0.5 : 0;
      _e.set(peck, b.yaw, flying ? Math.sin(G.t * 30 + b.ph) * 0.25 : 0); _q.setFromEuler(_e); _s.set(1, 1, 1);
      _m4.compose(_v.set(b.x, b.y, b.z), _q, _s); pigs.setMatrixAt(i, _m4);
    }
    pigs.instanceMatrix.needsUpdate = true;
    if (!alive || (scare && pigT < -8)) { pigAt = null; pigs.count = 0; }
  }

  /* ---- BALIK EKMEK TEKNESİ ---- */
  function buildBoat() {
    const sh = new THREE.Shape(); sh.moveTo(-3.4, -1.15); sh.lineTo(2.2, -1.15); sh.quadraticCurveTo(3.9, -0.7, 4.1, 0); sh.quadraticCurveTo(3.9, 0.7, 2.2, 1.15); sh.lineTo(-3.4, 1.15); sh.quadraticCurveTo(-3.7, 0, -3.4, -1.15);
    const hull = (d, y, c) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return [g, c]; };
    const p = parts();
    const [g1, c1] = hull(0.7, -0.6, 0xa81e1e), [g2, c2] = hull(0.5, 0.1, 0xf2f2ee), [g3, c3] = hull(0.06, 0.6, 0x1d4f91);
    p.geo(g1, c1).geo(g2, c2).geo(g3, c3).box(6.4, 0.05, 2.0, 0.2, 0.62, 0, 0x8a6a48);
    for (const x of [-2.6, 2.2]) for (const z of [-0.95, 0.95]) p.cyl(0.04, 0.04, 2.0, x, 1.62, z, 0xd8d8d8, { metal: true });
    p.box(5.4, 0.08, 2.3, -0.2, 2.64, 0, 0xc23a2a).box(5.4, 0.04, 0.4, -0.2, 2.6, 1.15, 0xf2f2ee);
    // ızgara + kömür + balıklar + ekmek
    p.box(1.6, 0.5, 0.7, -0.6, 0.9, 0.55, 0x2a2a2a, { metal: true }).box(1.5, 0.02, 0.6, -0.6, 1.16, 0.55, 0x555555, { metal: true });
    for (let i = 0; i < 6; i++) p.box(0.3, 0.05, 0.08, -1.2 + i * 0.24, 1.19, 0.45 + (i % 2) * 0.2, 0xb88a4a, { sz: 1, ry: 0.2 });
    p.box(1.3, 0.4, 0.5, 1.2, 0.85, 0.7, 0x8a6a48).box(1.2, 0.02, 0.45, 1.2, 1.06, 0.7, 0xe8e0d0);
    for (let i = 0; i < 5; i++) p.box(0.32, 0.1, 0.12, 0.8 + i * 0.2, 1.12, 0.62 + (i % 2) * 0.1, 0xd8a050);
    // lastik usturmaçalar
    for (const x of [-2.4, -0.6, 1.2]) p.tor(0.22, 0.08, x, 0.1, 1.2, 0x141414, { seg: 12 });
    const g = p.build();
    const coal = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.7, 0.15) })); coal.position.set(-0.6, 1.14, 0.55); g.add(coal);
    const tex = signTex('BALIK EKMEK', '#c23a2a', '#ffffff', 'TAZE USKUMRU · ₺40', 768, 160);
    const sg = plane(tex, 3.6, 0.75, 0.7, { side: THREE.DoubleSide }); sg.position.set(-0.2, 3.1, 1.16); g.add(sg);
    const lamp = new THREE.PointLight(0xffc890, 60, 14, 2); lamp.position.set(-0.2, 2.4, 0.5); g.add(lamp);
    return g;
  }

  /* ---- MARAŞ DONDURMACISI ---- */
  function buildIce() {
    const p = parts(), Rd = 0xa81e1e, Gd = 0xd8b04a;
    p.box(1.3, 0.9, 0.7, 0, 0.55, 0, Rd).box(1.36, 0.06, 0.76, 0, 1.02, 0, Gd, { metal: true });
    for (let i = 0; i < 3; i++) p.cyl(0.15, 0.15, 0.08, -0.4 + i * 0.4, 1.09, 0, 0xd8d8d8, { metal: true, seg: 16 }).sph(0.07, -0.4 + i * 0.4, 1.15, 0, Gd, { metal: true });
    for (const x of [-0.55, 0.55]) p.cyl(0.18, 0.18, 0.06, x, 0.12, 0.38, 0x1a1a1a, { rx: Math.PI / 2, seg: 14 });
    p.cyl(0.03, 0.03, 1.6, 0.55, 1.8, -0.25, 0xcccccc, { metal: true }).cone(1.0, 0.45, 0.55, 2.7, -0.25, 0xf2e8d0, { seg: 12 });
    for (let i = 0; i < 6; i++) p.box(0.15, 0.02, 0.04, -0.5 + i * 0.2, 0.75, 0.355, i % 2 ? Gd : 0xf2e8d0);
    const g = p.build();
    const sg = plane(signTex('MARAŞ DONDURMASI', '#a81e1e', '#ffe7a0', 'SAKIZLI · KESME · ₺20', 512, 128), 1.25, 0.31, 0.5); sg.position.set(0, 0.62, 0.36); g.add(sg);
    return g;
  }
  const coneMesh = (() => { const p = parts(); p.cone(0.035, 0.12, 0, -0.06, 0, 0xd8a050, { rx: Math.PI, seg: 8 }).sph(0.045, 0, 0.02, 0, 0xf6f0e0); p.cyl(0.008, 0.008, 1.1, 0, -0.6, 0, 0x8a8a8a, { metal: true, seg: 6 }); return p.build(false); })();

  /* ---- LASTİKÇİ · OTO YIKAMA ---- */
  function buildGarage() {
    const p = parts();
    for (let s = 0; s < 2; s++) for (let i = 0; i < 5; i++) p.tor(0.3, 0.11, -1.1 + s * 0.6, 0.11 + i * 0.2, -0.2, 0x141414, { rx: Math.PI / 2, seg: 16 });
    p.box(0.6, 0.7, 0.5, 0.9, 0.35, -0.3, 0xd23a2a).cyl(0.18, 0.18, 0.5, 0.9, 0.95, -0.3, 0x8a8a8a, { metal: true, rz: Math.PI / 2 });
    for (const x of [-1.6, 1.6]) p.box(0.1, 3.1, 0.1, x, 1.55, -0.6, 0x5a5f66, { metal: true });
    p.cyl(0.2, 0.18, 0.3, 0.1, 0.15, 0.2, 0x3a7ad8, { seg: 12 }).tor(0.25, 0.02, 1.5, 0.5, 0.0, 0x1a1a1a, { seg: 14, ry: 0.5 });
    const g = p.build();
    const sg = plane(signTex('LASTİKÇİ · OTO YIKAMA', '#ffd84a', '#141414', '7/24 · LASTİK · BALANS · KÖPÜKLÜ YIKAMA', 1024, 192), 3.3, 0.62, 0.55, { side: THREE.DoubleSide }); sg.position.set(0, 2.85, -0.6); g.add(sg);
    return g;
  }

  /* ================= YERLEŞTİRME ================= */
  const PLAN = [['atm', 7], ['vend', 8], ['lot', 4], ['phone', 6], ['news', 4], ['shine', 3], ['busk', 3], ['fal', 3], ['tavla', 3], ['garage', 3]];
  // ilk tur: her türden biri hastaneye yakın; ikinci tur: şehre yay
  const spotsByKind = {};
  for (const near of [true, false]) for (const [k, n] of PLAN) {
    const need = near ? 1 : n - 1;
    for (let i = 0; i < need; i++) { const c = takeSpot(k, near, k === 'garage' || k === 'lot' ? 1.8 : 1.15); if (c) (spotsByKind[k] || (spotsByKind[k] = [])).push(c); }
  }
  const civ = () => ({ shirt: pick([0x1d4f8a, 0x8a2a2a, 0x2e2e33, 0x5a7a3a, 0x8a5a2a, 0x4a4f5a]), pants: pick([0x1f2a3a, 0x2a2a2a, 0x3a4a5a]), hair: pick([0x1a1a1a, 0x2b1a10, 0x3b2314]) });
  const old = () => ({ shirt: pick([0x6b5a48, 0x4a4f5a, 0x5c3b2e, 0x3d4a3a]), pants: pick([0x2f2f33, 0x3a3328]), hair: pick([0xd8d8d8, 0xbdbdbd, 0x9a9a9a]) });

  for (const c of spotsByKind.atm || []) { const g = buildATM(); place(g, c, 0.95, 0.75, 2.1); addItem({ kind: 'atm', obj: g, pos: front(c, 0.95), c, r: 1.6, prompt: (it) => (atmRob && atmRob.it === it ? `<b>E</b> basılı tut: kasayı kır… %${Math.round(atmRob.t / 4 * 100)}` : `<b>E</b> ATM · para çek / yatır${P.gunOut ? ' · <span style="color:#ff6a6a">soy</span>' : ''}`), act: atmMenu }); }
  for (const c of spotsByKind.vend || []) { const g = buildVend(); place(g, c, 1.0, 0.8, 1.9); addItem({ kind: 'vend', obj: g, pos: front(c, 1.0), c, r: 1.5, prompt: (it) => (it.stuck ? '<b>E</b> Otomatı tekmele (şişe takıldı!)' : '<b>E</b> İçecek al · ₺15'), act: vendUse }); }
  for (const c of spotsByKind.lot || []) {
    const g = buildLottery(); place(g, c, 1.8, 1.4, 2.4);
    const vp = local(c, -0.2, -0.15); const f = figure('ped', { ...old(), shirt: 0x7a6a58 }, vp.x, vp.z, c.ry);
    addItem({ kind: 'lot', obj: g, pos: front(c, 1.3), c, r: 1.7, fig: f, prompt: () => '<b>E</b> Kazı kazan al · ₺20', act: (it) => { scratch(it); if (R() < 0.5) say(f.pos, pick(['"Bol şans doktor!"', '"Dün biri bin lira çıkardı, valla!"', '"Kazanırsan bize de çay ısmarla."']), 2.5); } });
  }
  for (const c of spotsByKind.phone || []) { const g = buildPhone(); place(g, c, 0.8, 0.55, 2.0); addItem({ kind: 'phone', obj: g, pos: front(c, 0.75), c, r: 1.8, prompt: (it) => (it.ringing ? '<b>E</b> <span style="color:#ffd84a">Çalan telefonu aç!</span>' : '<b>E</b> Ankesörlü telefon · ₺2'), act: phoneUse }); }
  for (const c of spotsByKind.news || []) { const g = buildNews(); place(g, c, 1.55, 0.7, 2.0); addItem({ kind: 'news', obj: g, pos: front(c, 1.0), c, r: 1.6, prompt: () => `<b>E</b> Gazete al · ₺5 <span style="opacity:.7">— "${headline[0]}"</span>`, act: () => { if (!pay(5, 'GAZETE')) return; G.hud.big(headline[0], headline[1], '', 4.5); noise(0.3, 3000, 0.6, 0.12, 'highpass'); } }); }
  for (const c of spotsByKind.shine || []) {
    const g = buildShine(); place(g, c, 1.3, 0.8, 0.8);
    const sp = local(c, 0, -0.25); const f = figure('ped', { ...old(), shirt: 0x4a3a2a }, sp.x, sp.z, c.ry, 0.33);
    addItem({ kind: 'shine', obj: g, pos: front(c, 1.1), c, r: 1.6, fig: f, prompt: () => '<b>E</b> Ayakkabı boyat · ₺15', act: (it) => {
      if (!pay(15, 'BOYACI')) return; say(f.pos, pick(SHINE_LINES), 3, 1.4); for (let i = 0; i < 6; i++) noise(0.12, 2600, 1, 0.12 * att(it.pos), 'bandpass', i * 0.22);
      const first = !it.cd || it.cd < G.t; it.cd = G.t + 180; if (first) rep('hosp', 1);
      G.hud.toast('BOYACI', 'Ayakkabıların ayna gibi parlıyor. "Başhekim bile kıskanır abi!"' + (first ? ' · Hastane itibarı +1' : ''), 'good');
    } });
  }
  for (const c of spotsByKind.busk || []) {
    const g = buildBusker(); place(g, c, 0.8, 0.5, 0.3);
    const sp = local(c, 0, -0.1); const f = figure('ped', { ...civ(), shirt: 0x3a2a4a, hair: 0x1a1a1a }, sp.x, sp.z, c.ry);
    const sz = sazMesh(); sz.position.set(0.02, 1.2, 0.26); sz.rotation.set(0.15, 0, 0.9); sz.rotation.order = 'ZXY'; f.h.root.add(sz); f.saz = sz;
    addItem({ kind: 'busk', obj: g, pos: front(c, 1.2), c, r: 2.0, fig: f, playT: 0, prompt: () => '<b>E</b> Müzisyene bahşiş ver · ₺10', act: (it) => {
      if (!pay(10, 'MÜZİSYEN')) return; it.playT = 0; SND.saz(it.pos, 28, 1.6); it.tipped = G.t + 6; heal(5);
      say(f.pos, pick(['"Sağ ol abi! Bu türkü senin için."', '"Nöbetten mi çıktın hocam? Al bakalım bir hicaz!"', '"Allah ne muradın varsa versin!"']), 3);
      G.hud.toast('SOKAK MÜZİSYENİ', 'Hicaz bir türkü çalmaya başladı. Yorgunluğun biraz geçti. +5 can', 'good');
    } });
  }
  for (const c of spotsByKind.fal || []) {
    const g = buildFal(); place(g, c, 1.4, 1.4, 0.9);
    const sp = local(c, 0, -0.62); const f = figure('ped_f', { shirt: 0x5a1a4a, pants: 0x3a1a2a, hair: 0x2a1a10 }, sp.x, sp.z, c.ry, 0.44);
    addItem({ kind: 'fal', obj: g, pos: front(c, 1.15), c, r: 1.5, fig: f, prompt: () => '<b>E</b> Kahve falına bak · ₺25', act: (it) => {
      if (!pay(25, 'FALCI')) return;
      const i = (R() * FORTUNES.length) | 0, txt = FORTUNES[i];
      if (i === 2) S.nextEvent = 'phone';            // "telefon çalacak" falı gerçekten çıkar
      if (i === 4) S.nextEvent = R() < 0.5 ? 'pickpocket' : 'fight';
      if (i === 8) S.nextEvent = 'fight';
      menu('KAHVE FALI', `Falcı Sultan Hanım fincanı çevirdi, soğumasını bekledi, sonra gözlerini kıstı:\n\n"${txt}"`, [{ t: 'Teşekkür et', d: '"Bakarsın, inanmazsın ama…"', act: () => {} }], '#8a1a5a');
    } });
  }
  for (const c of spotsByKind.tavla || []) {
    const g = buildTavla(); place(g, c, 0.8, 1.6, 0.8);
    const sp = local(c, 0, -0.62); const f = figure('ped', old(), sp.x, sp.z, c.ry, 0.46);
    addItem({ kind: 'tavla', obj: g, pos: local(c, 0, 0.95), c, r: 1.5, fig: f, prompt: () => '<b>E</b> Amcayla zar at · ₺20 bahis', act: (it) => {
      if (!pay(20, 'TAVLA')) return; SND.dice(); say(f.pos, pick(AMCA), 2.6, 1.5);
      const a = 1 + ((R() * 6) | 0), b = 1 + ((R() * 6) | 0), c1 = 1 + ((R() * 6) | 0), d = 1 + ((R() * 6) | 0);
      G.later(1.1, () => {
        const me = a + b, he = c1 + d, dub = a === b ? ' (ÇİFT!)' : '';
        if (me > he) { const win = a === b ? 80 : 40; G.money += win; G.audio.money(); G.hud.toast('TAVLA', `Sen ${a}-${b}${dub} · Amca ${c1}-${d}. Kazandın ${TL(win)}! "Hadi bir el daha!"`, 'good'); }
        else if (me === he) { G.money += 20; G.hud.toast('TAVLA', `Sen ${a}-${b} · Amca ${c1}-${d}. Berabere, paran iade.`, ''); }
        else G.hud.toast('TAVLA', `Sen ${a}-${b} · Amca ${c1}-${d}${c1 === d ? ' (düşeş!)' : ''}. Kaybettin. Amca çayını keyifle yudumladı.`, 'bad');
      });
    } });
  }
  for (const c of spotsByKind.garage || []) {
    const g = buildGarage(); place(g, c, 3.4, 1.0, 2.0);
    const sp = local(c, 1.3, 0.4); const f = figure('ped', { shirt: 0x2a3a5a, pants: 0x2a3a5a, hair: 0x1a1a1a }, sp.x, sp.z, c.ry);
    addItem({ kind: 'garage', obj: g, pos: front(c, 4.5), c, r: 6.5, car: true, fig: f, prompt: () => '<b>E</b> Lastikçi · oto yıkama', act: garageMenu });
  }
  function garageMenu(it) {
    const v = P.vehicle; if (!v) return;
    const flats = v.flat ? Object.keys(v.flat).length : 0, hurt = v.hp < v.spec.hp - 1;
    menu('LASTİKÇİ · OTO YIKAMA', `Usta Rıza arabaya şöyle bir baktı: "${flats ? flats + ' lastik patlak abi, nasıl geldin buraya?' : hurt ? 'Kaporta dökülüyor, motor da öksürüyor.' : 'Araba temiz ama biraz toz var.'}"`, [
      { t: 'Patlak lastikleri tamir et', d: flats ? `${flats} lastik · yama + balans` : 'Patlak lastik yok', k: '₺80', dis: !flats, act: () => { if (!pay(80, 'LASTİKÇİ')) return; fixFlats(v); SND.hiss(it.pos); G.hud.toast('LASTİKÇİ', 'Lastikler yamandı, hava basıldı. "Güle güle kullan abi."', 'good'); } },
      { t: 'Tam bakım', d: 'Kaporta, motor, cam, lastik — ne varsa', k: '₺350', dis: !hurt && !flats, act: () => { if (v.exploded || v.hp <= -50) { G.hud.toast('USTA', '"Abi bu araba değil, hurda. Kantara götür."', 'bad'); return; } if (!pay(350, 'USTA')) return; v.repair(); SND.hiss(it.pos); SND.clunk(it.pos); G.hud.toast('USTA RIZA', 'Araba sıfır gibi oldu. "Bir dahakine kaldırıma çıkma doktor."', 'good'); } },
      { t: 'Köpüklü yıkama', d: 'İç-dış, cilalı', k: '₺50', act: () => { if (!pay(50, 'OTO YIKAMA')) return; it.wash = { v, t: 3.2 }; SND.water(it.pos); G.later(1.6, () => SND.water(it.pos)); G.hud.toast('OTO YIKAMA', 'Köpük, tazyikli su, cila… Araban pırıl pırıl!', 'good'); } },
    ], '#ffd84a');
  }
  function fixFlats(v) { if (!v.flat) return; for (const k of Object.keys(v.flat)) { const wh = (v.hubs && v.hubs[k]) || v.wheels[k]; if (wh) { wh.scale.y = 1; wh.position.y += (v.wheelR || 0.32) * 0.24; } } v.flat = null; }

  // sahil: balık-ekmek tekneleri + Maraş dondurmacısı (iskele yanları)
  const coastSpot = (x0, r = 1.3) => { for (let k = 0; k < 40; k++) { const x = x0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 2; for (const z of [SEA - 3.2, SEA - 4.5, SEA - 6]) { probe.set(x, 0, z); if (!W.collideCircle(probe, r, 0, 1.8)) return new V(x, 0, z); } } return null; };
  const boats = [];
  for (const bx of [-30, 190]) {
    const s = coastSpot(bx, 1.0); if (!s) continue;
    const g = buildBoat(); g.position.set(s.x, 0, SEA + 2.4); g.rotation.y = Math.PI; root.add(g); boats.push(g);
    const f = figure('ped', { shirt: 0xf2f2f2, pants: 0x2a2a3a, hair: 0x2a2a2a }, s.x - 0.6, SEA + 2.0, Math.PI);
    f.h.root.position.y = 0.64; f.boat = g;
    addItem({ kind: 'boat', obj: g, pos: new V(s.x, 0, SEA - 2.2), r: 2.4, fig: f, prompt: () => '<b>E</b> Balık ekmek al · ₺40', act: (it) => {
      if (!pay(40, 'BALIK EKMEK')) return; heal(35); say(f.h.root.position, pick(['"Buyur abi, soğanlı, bol limonlu!"', '"Sabah tutuldu, taze uskumru!"', '"Turşu suyu da ister misin?"']), 3, 2.2);
      G.hud.toast('BALIK EKMEK', 'Közde uskumru, soğan, marul, limon… Deniz kokusu eşliğinde. +35 can', 'good');
    } });
  }
  {
    const s = coastSpot(10, 1.4);
    if (s) {
      const c = { x: s.x, z: s.z, ry: Math.PI, nx: 0, nz: -1, ax: 1, az: 0 };
      const g = buildIce(); place(g, c, 1.4, 0.8, 1.2);
      const fp = local(c, 0, -0.75); const f = figure('ped', { shirt: 0xa81e1e, pants: 0x1a1a1a, hair: 0x1a1a1a }, fp.x, fp.z, c.ry);
      const fez = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.13, 12), new THREE.MeshStandardMaterial({ color: 0x9a1010, roughness: 0.7 })); fez.position.set(0, 1.86, 0); f.h.root.add(fez);
      const cone = coneMesh.clone(); root.add(cone); f.cone = cone;
      addItem({ kind: 'ice', obj: g, pos: front(c, 1.2), c, r: 1.6, fig: f, tease: 0, prompt: (it) => (it.tease > 0 ? `<b>E</b> Dondurmayı kap! (${it.tease}/3)` : '<b>E</b> Maraş dondurması · ₺20'), act: iceUse });
      S.ice = S.items[S.items.length - 1];
    }
  }
  function iceUse(it) {
    const f = it.fig;
    if (!it.tease) { if (!pay(20, 'DONDURMACI')) return; it.tease = 1; it.teaseT = 3; it.yank = 1; SND.bell(it.pos); say(f.pos, '"Buyur abi, al bakalım… hop!"', 2.2); return; }
    if (it.tease < 3) { it.tease++; it.teaseT = 3; it.yank = 1; SND.bell(it.pos); say(f.pos, pick(['"Yavaş yavaş! Hop, gitti!"', '"Tut tut… tutamadın!"', '"Ters çevirdim bak, düşmüyor!"', '"Bir daha dene doktor!"']), 2.2); G.shake(0.05); return; }
    it.tease = 0; it.yank = 0; heal(10); SND.win(); say(f.pos, '"Hah! Afiyet olsun, hakkını verdin!"', 2.4);
    G.hud.toast('MARAŞ DONDURMASI', 'Sonunda kaptın! Sakızlı, uzayan, keçi sütünden. Etrafta gülüşmeler. +10 can', 'good');
  }

  // güvercin yemcileri: parklar + cami avlusu
  for (const [px, pz] of [[-180, 60], [-60, 60], [-180, -60], [-60, 150]]) {
    let s = null; for (let k = 0; k < 60 && !s; k++) { const a = k * 2.4, r = 6 + k * 0.6, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; probe.set(x, 0, z); if (!W.collideCircle(probe, 2.6, 0, 1.8) && W.roadDist(x, z) > 3) s = { x, z }; }
    if (!s) continue;
    const ry = Math.atan2(px - s.x, pz - s.z), c = { x: s.x, z: s.z, ry, nx: Math.sin(ry), nz: Math.cos(ry), ax: 1, az: 0 };
    const g = buildYem(); place(g, c, 0.95, 0.6, 1.0);
    const fp = local(c, 0, -0.65); const f = figure('ped', old(), fp.x, fp.z, ry);
    addItem({ kind: 'yem', obj: g, pos: front(c, 1.4), c, r: 1.8, fig: f, prompt: () => '<b>E</b> Güvercin yemi al · ₺5', act: (it) => {
      if (!pay(5, 'YEMCİ')) return; feedPigeons(P.pos); heal(3);
      say(f.pos, pick(['"Avucuna koy, gelirler!"', '"Bunlar benim çocuklarım sayılır."', '"Yavaş at, kavga ediyorlar sonra."']), 2.5);
      G.hud.toast('GÜVERCİNLER', 'Bir avuç buğday serptin. Gökten kanat sesleri… Koşarsan ürkerler. +3 can', 'good');
    } });
  }

  /* ---- SAATLİ SEMT PAZARI (07:00–15:00, Kaynarca Bölge Parkı) ---- */
  const pazar = { g: new THREE.Group(), on: false, stalls: [], center: new V(-60, 0, 60), figs: [] };
  root.add(pazar.g); pazar.g.visible = false;
  {
    const PRODUCE = [['DOMATES', 0xd8301c, 'Domates kilosu 20, gel abla gel!'], ['PORTAKAL', 0xf08a1a, 'Finike portakalı, ballı ballı!'], ['PATLICAN', 0x3a1a4a, 'Kemer patlıcan, közlük!'], ['BİBER', 0x3aa83a, 'Sivri biber, acısı benden!'], ['ELMA', 0xc82a2a, 'Amasya elması, kokusu sokağa taşar!'], ['LİMON', 0xe8d82a, 'Limon üç kilo yüz lira!'], ['MARUL', 0x6ac84a, 'Marul taze, sabah toplandı!'], ['ÇİLEK', 0xd8102a, 'Silivri çileği, tadına bak!']];
    const awnTex = canvasTex(128, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2f0e8' : '#c8302a'; x.fillRect(i * 16, 0, 16, 64); } });
    const awnMat = new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.8, side: THREE.DoubleSide });
    const awnTex2 = canvasTex(128, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2f0e8' : '#2a6ac8'; x.fillRect(i * 16, 0, 16, 64); } });
    const awnMat2 = new THREE.MeshStandardMaterial({ map: awnTex2, roughness: 0.8, side: THREE.DoubleSide });
    const c0 = pazar.center; let n = 0;
    for (let row = 0; row < 2 && n < 8; row++) for (let k = -5; k <= 5 && n < 8; k++) {
      const x = c0.x + k * 4.2, z = c0.z - 6 + row * 12;
      probe.set(x, 0, z); if (W.collideCircle(probe, 2.0, 0, 1.8) || W.roadDist(x, z) < 3) continue;
      const pr = PRODUCE[n], p = parts(), ry = row ? Math.PI : 0;
      p.box(2.6, 0.06, 1.1, 0, 0.82, 0, 0x8a6a48).box(0.06, 0.8, 0.06, 1.25, 0.4, 0.5, 0x555555, { metal: true }).box(0.06, 0.8, 0.06, -1.25, 0.4, 0.5, 0x555555, { metal: true })
        .box(0.06, 0.8, 0.06, 1.25, 0.4, -0.5, 0x555555, { metal: true }).box(0.06, 0.8, 0.06, -1.25, 0.4, -0.5, 0x555555, { metal: true });
      for (const sx of [-1.3, 1.3]) for (const sz of [-0.6, 0.6]) p.box(0.05, 2.3, 0.05, sx, 1.15, sz, 0x6a6a6a, { metal: true });
      for (let cr = 0; cr < 3; cr++) { const cx = -0.85 + cr * 0.85; p.box(0.7, 0.22, 0.5, cx, 0.96, 0.15, 0xb8925a); for (let q = 0; q < 10; q++) p.sph(0.06, cx - 0.25 + (q % 5) * 0.12, 1.1, 0.03 + Math.floor(q / 5) * 0.2, cr === 1 ? (PRODUCE[(n + 3) % 8][1]) : pr[1], { seg: 7, seg2: 5 }); }
      p.box(2.4, 0.5, 0.04, 0, 0.55, 0.55, 0x2a5a8a);
      const g = p.build(); g.position.set(x, 0, z); g.rotation.y = ry;
      const aw = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.5), n % 2 ? awnMat2 : awnMat); aw.rotation.x = -Math.PI / 2 + 0.25; aw.position.set(0, 2.32, 0); g.add(aw);
      const sg = plane(signTex(pr[0], '#f2f0e8', '#1a1a1a', '₺20 / KG', 256, 96), 0.9, 0.34, 0.25); sg.position.set(0, 1.35, 0.42); g.add(sg);
      pazar.g.add(g);
      const fx = x - Math.sin(ry) * 0.95, fz = z - Math.cos(ry) * 0.95;
      pazar.stalls.push({ x, z, ry, pr, pos: new V(x + Math.sin(ry) * 1.5, 0, z + Math.cos(ry) * 1.5), box: [x - 1.35, x + 1.35, z - 0.65, z + 0.65], vend: new V(fx, 0, fz) });
      n++;
    }
  }
  function pazarSet(on) {
    pazar.on = on; pazar.g.visible = on;
    if (on) {
      for (const s of pazar.stalls) { if (!s.col) s.col = W.addBox(s.box[0], s.box[1], s.box[2], s.box[3], 1.0, 0, 'prop'); s.col.broken = false; if (!s.fig) { const h = humanModel(R() < 0.5 ? 'ped' : 'ped_f', { skin: pick(SKIN), ...civ() }); h.root.position.copy(s.vend); h.root.rotation.y = s.ry; h.play('Idle', 0); pazar.g.add(h.root); s.fig = { h, pos: s.vend }; } }
      if (P.pos.distanceTo(pazar.center) < 260) G.hud.toast('SALI PAZARI', 'Salı pazarı Kaynarca Bölge Parkı\'nda kuruldu! Kalabalıkta cüzdanına dikkat et. Tezgâhlardan meyve-sebze al (E).', 'good');
    } else {
      for (const s of pazar.stalls) if (s.col) s.col.broken = true;
    }
  }
  S.pazar = pazar;
  const hour = () => (23 + Math.floor((G.clock || 0) / 60)) % 24;

  /* ---- NAZAR BONCUKLARI (gizli koleksiyon) ---- */
  const NZ_KEY = 'pendik.nazar', NZ_N = 30;
  let nzGot = new Set(JSON.parse(localStorage.getItem(NZ_KEY) || '[]'));
  const nzTex = canvasTex(128, 128, (x) => { const r = [[60, '#173f9e'], [44, '#f6f6f6'], [30, '#8fd0ff'], [14, '#0a0a0a']]; for (const [rr, c] of r) { x.fillStyle = c; x.beginPath(); x.arc(64, 64, rr, 0, 7); x.fill(); } x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(52, 50, 6, 0, 7); x.fill(); });
  const nzMat = new THREE.MeshStandardMaterial({ map: nzTex, emissiveMap: nzTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.1 });
  const nzGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 20).rotateX(Math.PI / 2);
  const nz = new THREE.InstancedMesh(nzGeo, nzMat, NZ_N); nz.frustumCulled = false; root.add(nz);
  const nzPos = [];
  {
    const r2 = rng(777), pool = cands.filter((c) => !c.used).map((c) => [c, r2()]).sort((a, b) => a[1] - b[1]).map((a) => a[0]);
    // bazıları sokak içlerinde/arka bahçede: kaldırımdan binaya doğru kaydır
    for (const c of pool) {
      if (nzPos.length >= NZ_N - 4) break;
      if (!nzPos.every((o) => Math.hypot(o.x - c.x, o.z - c.z) > 55)) continue;
      let x = c.x, z = c.z; const deep = r2() < 0.5;
      if (deep) { const x2 = c.x - c.nx * 2.6, z2 = c.z - c.nz * 2.6; probe.set(x2, 0, z2); if (!W.collideCircle(probe, 0.4, 0, 1.8)) { x = x2; z = z2; } }
      x += c.ax * (r2() - 0.5) * 8; z += c.az * (r2() - 0.5) * 8; probe.set(x, 0, z); if (W.collideCircle(probe, 0.4, 0, 1.8)) { x = c.x; z = c.z; }
      nzPos.push(new V(x, 0, z));
    }
    // birkaç tane özel yer: iskele ucu, park ortası, cami avlusu, sahil
    for (const [x, z] of [[-60, SEA + 100], [158, SEA + 104], [-180, 60], [-60, 205]]) { probe.set(x, 0, z); W.collideCircle(probe, 0.5, 0, 1.8); nzPos.push(probe.clone()); }
  }
  nz.count = nzPos.length;
  nz.visible = false; nazEl.style.display = 'none';   // nazar koleksiyonu kaldırıldı (kullanıcı isteği)
  const nzRender = () => { nazEl.innerHTML = `<i></i>NAZAR ${nzGot.size}/${nzPos.length}`; };
  nzRender();
  function nzUpdate() {
    return;   // kaldırıldı
    const pp = P.vehicle ? P.vehicle.pos : P.pos, rr = P.vehicle ? 2.4 : 1.25;
    for (let i = 0; i < nzPos.length; i++) {
      const p = nzPos[i], got = nzGot.has(i);
      if (got) { _m4.makeScale(0, 0, 0); nz.setMatrixAt(i, _m4); continue; }
      _e.set(0, G.t * 1.6 + i, 0); _q.setFromEuler(_e); _m4.compose(_v.set(p.x, 0.75 + Math.sin(G.t * 2 + i) * 0.08, p.z), _q, _s.set(1, 1, 1)); nz.setMatrixAt(i, _m4);
      if (!P.craft && Math.abs(pp.x - p.x) < rr && Math.abs(pp.z - p.z) < rr && Math.hypot(pp.x - p.x, pp.z - p.z) < rr) {
        nzGot.add(i); localStorage.setItem(NZ_KEY, JSON.stringify([...nzGot])); nzRender();
        [0, 5, 9, 12].forEach((s, k) => tone(hz(76 + s), 0.3, 0.1, 'sine', k * 0.07));
        const n = nzGot.size, tot = nzPos.length;
        if (n === tot) { G.money += 10000; G.hud.big('TÜM NAZARLAR TOPLANDI!', `${tot}/${tot} · Pendik'in en nazarlı doktoru sensin. +₺10.000`, 'good', 5); }
        else if (n % 5 === 0) { G.money += 250; G.hud.toast('NAZAR BONCUĞU', `${n}/${tot} · Beşte bir bereket: +₺250. Kötü gözler senden uzak!`, 'good'); }
        else G.hud.toast('NAZAR BONCUĞU', `${n}/${tot} buldun. "Maşallah" diyen bir ses duydun sanki…`, 'good');
      }
    }
    nz.instanceMatrix.needsUpdate = true;
  }
  S.nazar = { pos: nzPos, got: nzGot };

  /* ---- ankesörlü telefon kullanımı + çağrı ---- */
  let call = null;   // { it, t } çalıyor
  function phoneUse(it) {
    if (it.ringing) { answerCall(it); return; }
    if (!pay(2, 'TELEFON')) return;
    const i = (R() * PHONE_IDLE.length) | 0; if (i === 1) heal(5);
    G.hud.toast('ANKESÖRLÜ TELEFON', PHONE_IDLE[i], '');
  }
  const JOBS = [
    { who: 'Boğuk bir ses', text: '"Doktor… Seni tanıyoruz. Yakındaki işaretli yerde bir zarf var. Al, öbür işarete bırak. Soru sorma, polise de görünme. İki dakikan var."', pay: 650, street: 2, to: { name: 'Kapüşonlu adam', c: { shirt: 0x1d1f24, pants: 0x16181d, hair: 0x111111 }, say: '"Zarf bende. Seni hiç görmedin, ben de seni." Cebinden katlanmış banknotları uzattı.' } },
    { who: 'Telaşlı bir kadın', text: '"Hocam siz misiniz? Allah razı olsun! Kardeşimin ilaçları yolda kaldı, paket şuracıkta. Lütfen eczacı Nuri Bey\'e yetiştirin, vakit az!"', pay: 300, hosp: 3, to: { name: 'Eczacı Nuri Bey', c: { shirt: 0xf1f1ee, pants: 0x3a3d44, hair: 0xb8b8b4 }, say: '"Geldin mi evladım! İlaçlar tamam, hemen kardeşine yetiştiriyorum. Allah razı olsun." Elini sıktı, avucuna para bıraktı.' } },
    { who: 'Kısık bir ses', text: '"Marvard\'ın gece doktoru… Başhekimin dosyası elimizde. Zarfı al, işaretli banka bırak. Konuşmayacaksın."', pay: 900, street: 3, to: { name: 'Takım elbiseli adam', c: { shirt: 0x24282f, pants: 0x1b1e24, hair: 0x2a2a2a }, say: '"Dosya bizde kalır. Sen de unutursun doktor." Zarfı ceketinin içine koydu, yerine kalın bir zarf uzattı.' } },
  ];
  function answerCall(it) {
    it.ringing = false; call = null;
    if (R() < 0.22) {
      menu('ANKESÖRLÜ TELEFON', 'Ahizeyi kaldırdın. Bir çocuk sesi, gülmesini zor tutuyor:\n\n"Abi buzdolabınız çalışıyor mu?"\n"…Evet?"\n"O zaman yakalayın, kaçıyor! HAHAHA!"\n\nKlik. Pendik çocukları…', [{ t: 'Kapat', d: 'İçinden bir küfür geçirdin', act: () => {} }], '#ffd84a');
      return;
    }
    const J = pick(JOBS);
    menu('ANKESÖRLÜ TELEFON', `Ahizeyi kaldırdın. ${J.who}:\n\n${J.text}`, [
      { t: 'Kabul et', d: `Ödül ${TL(J.pay)} · süre 2 dk`, act: () => startJob(J, it) },
      { t: 'Kapat', d: '"Yanlış numara."', act: () => G.hud.toast('TELEFON', 'Kapattın. Arkandan biri seni izliyor muydu? Bilemedin.', '') },
    ], '#ffd84a');
  }

  /* ================= ETKİLEŞİM DÖNGÜSÜ ================= */
  let myPrompt = null, nearIt = null;
  function showPrompt(html) {
    const Hd = G.hud;
    if (G.missions && G.missions.promptOwned) return false;
    const cur = Hd._prompt;
    if (!html) { if (myPrompt && cur === myPrompt) Hd.prompt(null); myPrompt = null; return false; }
    if (cur && cur !== myPrompt) { if (/^<b>F<\/b>/.test(cur)) html = html + ' · ' + cur; else return false; }
    if (cur !== html) Hd.prompt(html);
    myPrompt = html; return true;
  }
  const pressE = () => G.input.pressed('KeyE') || G.input.tbPressed('act');
  // olayların da kendi istemleri olabilir: { pos, r, text, act }
  const extraPrompts = [];

  function interact(dt) {
    let best = null, bd = 1e9;
    const pp = P.vehicle ? P.vehicle.pos : P.pos;
    if (!P.dead && !P.craft && !P.seq && !G.inHospital && !G.clinicOpen) {
      for (const it of S.items) {
        if (!!it.car !== !!P.vehicle) continue;
        if (it.car && P.vehicle.speed > 2) continue;
        const d = Math.hypot(it.pos.x - pp.x, it.pos.z - pp.z); if (d < it.r && d < bd) { bd = d; best = it; }
      }
      for (const e of extraPrompts) { if (!!e.car !== !!P.vehicle) continue; const d = Math.hypot(e.pos.x - pp.x, e.pos.z - pp.z); if (d < e.r && d - 5 < bd) { bd = d - 5; best = e; } }
    }
    nearIt = best;
    bankTick();
    // ATM soygunu: E basılı tut
    if (atmRob) {
      if (!best || best !== atmRob.it || P.vehicle) { atmRob = null; G.hud.toast('ATM', 'Soygunu yarıda bıraktın.', ''); }
      else if (G.input.k('KeyE')) {
        atmRob.t += dt; if (Math.floor(atmRob.t * 3) !== Math.floor((atmRob.t - dt) * 3)) { SND.kick(best.pos); tone(1400, 0.2, 0.06, 'square'); }
        if (atmRob.t > 0.6 && !atmRob.alarm) { atmRob.alarm = true; G.crime(2, 'ATM soygunu'); }
        if (atmRob.t >= 4) { const n = 400 + ((R() * 900) | 0); G.money += n; best.robbedT = G.t + 300; atmRob = null; G.audio.money(); G.hud.big('ATM SOYULDU', `Kasadan ${TL(n)} döküldü. Kamera yüzünü kaydetti mi? Kaç!`, 'bad', 3); if (G.street) G.street.event(best.pos, 'fist'); rep('street', 2); }
      }
    }
    const txt = best ? (typeof best.prompt === 'function' ? best.prompt(best) : best.text || best.prompt) : null;
    const shown = showPrompt(txt);
    if (shown && best && pressE() && !atmRob) { (best.act || (() => {}))(best); }
  }

  /* ================= OLAYLAR ================= */
  const camFwd = () => { G.camera.getWorldDirection(_v2); _v2.y = 0; return _v2.normalize(); };
  const ppos = () => (P.vehicle ? P.vehicle.pos : P.pos);
  function sidewalkNear(min, max, frontOnly = true, minDot = 0.35) {
    const pp = ppos(), f = camFwd(), list = [];
    for (const c of walks) { const dx = c.x - pp.x, dz = c.z - pp.z, d = Math.hypot(dx, dz); if (d < min || d > max) continue; if (frontOnly && (dx * f.x + dz * f.z) / d < minDot) continue; probe.set(c.x, 0, c.z); if (W.collideCircle(probe, 0.9, 0, 1.8)) continue; list.push(c); }
    return list.length ? pick(list) : null;
  }
  function roadPointNear(min, max, frontOnly = true) {
    const pp = ppos(), f = camFwd(), list = [];
    for (const e of W.edges) {
      const A = W.nodes[e.a], B = W.nodes[e.b], L = e.len, dx = (B.x - A.x) / L, dz = (B.z - A.z) / L;
      for (let s = 12; s < L - 12; s += 6) {
        const x = A.x + dx * s, z = A.z + dz * s, d = Math.hypot(x - pp.x, z - pp.z); if (d < min || d > max || z > SEA - 12) continue;
        if (frontOnly && ((x - pp.x) * f.x + (z - pp.z) * f.z) / d < 0.4) continue;
        list.push({ x, z, dx, dz, A, B, e, s });
      }
    }
    return list.length ? pick(list) : null;
  }
  const fakeMarker = (pos, color) => { const m = { pos, color, mat: { uniforms: { uT: { value: 0 } } }, chev: new THREE.Object3D(), remove() { const i = G.markers.indexOf(m); if (i >= 0) G.markers.splice(i, 1); } }; G.markers.push(m); return m; };
  const chevMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.25, 0.2), toneMapped: false });
  const chevGeo = new THREE.ConeGeometry(0.22, 0.4, 4).rotateX(Math.PI);
  const chevron = (mat = chevMat) => { const m = new THREE.Mesh(chevGeo, mat); root.add(m); return m; };
  const greenChev = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2.4, 0.6), toneMapped: false });
  function spawnPed(x, z, colors, opts = {}) {
    probe.set(x, 0, z); W.collideCircle(probe, 0.4, 0);
    const p = G.spawnPed(probe.x, probe.z, { colors: { skin: pick(SKIN), shoes: 0x151515, ...colors } }); if (!p) return null;
    p.mission = true; p.block = null; p.state = 'watch'; p.watchT = 1e9; p.watchAt = P.pos.clone(); p.reviveable = false; Object.assign(p, opts);
    return p;
  }
  const killPed = (p) => { if (p && G.peds.includes(p)) G.removePed(p); };
  const freePed = (p) => { if (p && G.peds.includes(p)) { p.mission = false; } };
  function collapse(p) {
    p.dead = true; p.hp = 0; p.state = 'dead'; p.ragT = 0; p.reviveable = false; p.target = null; p.fallDir = 1;
    p.deadClip = !!(p.h.has && p.h.has('Dead')); if (p.deadClip) { p.deadT = 0; p.h.force('Dead', 0.15); }
  }

  const EV = S.events;

  /* 1) DÜĞÜN KONVOYU */
  EV.wedding = {
    w: 1, start() {
      const pp = ppos(); let best = null, bd = 1e9;
      for (const e of W.edges) { const A = W.nodes[e.a], B = W.nodes[e.b]; if (Math.max(A.z, B.z) > SEA - 12) continue; const dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz; let t = ((pp.x - A.x) * dx + (pp.z - A.z) * dz) / L2; t = clamp(t, 0, 1); const d = Math.hypot(A.x + dx * t - pp.x, A.z + dz * t - pp.z); if (d < bd) { bd = d; best = { e, A, B, t }; } }
      if (!best) return false;
      let { e, A, B, t } = best;
      // oyuncudan ~75 m geride başla, ona doğru gel
      let from = A, to = B, s0 = t * e.len - 75;
      if (s0 < 8) { from = B; to = A; s0 = (1 - t) * e.len - 75; }
      if (s0 < 8) s0 = 8;
      const L = e.len, dx = (to.x - from.x) / L, dz = (to.z - from.z) / L, lane = e.w >= 30 ? 7.5 : e.w / 4;
      const cars = [];
      for (let i = 0; i < 4; i++) {
        const s = Math.max(4, s0 - i * 9), x = from.x + dx * s - dz * lane, z = from.z + dz * s + dx * lane;
        const v = G.spawnVehicle('car', x, z, Math.atan2(dx, dz), { mode: 'traffic', paint: i === 0 ? 0xf4f4f2 : pick([0x1a1a1a, 0x8a1020, 0xc9cdd2, 0x1f3f8a]) });
        v.setEdge(from.id, to.id); v.wasTraffic = true; v.sirenOn = false; v.vx = dx * 9; v.vz = dz * 9; v.wedding = true;
        decorate(v, i === 0); cars.push(v);
      }
      this.cars = cars; this.t = 75; this.honkT = 1; this.musT = 0; this.paid = false; this.mk = fakeMarker(cars[0].pos, '#ff8ad8');
      G.hud.toast('DÜĞÜN KONVOYU', 'Davul zurna, korna sesleri… Bir gelin arabası geçiyor! Araçtaysan korna çal (H): damadın babası bahşiş atabilir.', 'good');
      return true;
    },
    update(dt) {
      this.t -= dt; const pp = ppos();
      const live = this.cars.filter((v) => G.vehicles.includes(v) && v.hp > 0);
      if (!live.length || this.t <= 0) return false;
      const lead = live[0], d = lead.pos.distanceTo(pp);
      this.honkT -= dt; if (this.honkT <= 0) { this.honkT = 0.35 + R() * 0.9; const v = pick(live); if (v.pos.distanceTo(pp) < 120) G.audio.horn(v.pos, 0.9); }
      this.musT -= dt; if (this.musT <= 0) { this.musT = 2.6; SND.zurna(lead.pos); }
      if (!this.paid && P.vehicle && G.input.pressed('KeyH') && d < 30) { this.paid = true; const n = 100 + ((R() * 150) | 0); G.money += n; G.audio.money(); G.hud.toast('DÜĞÜN', `Damadın babası camdan bir tomar para attı: "Bizim düğünümüze sen de ortak ol!" +${TL(n)}`, 'good'); }
      if (!this.paid && !P.vehicle && d < 10 && !this.waved) { this.waved = true; G.hud.toast('DÜĞÜN', 'Arabanın camından "Allah mesut etsin!" diye bağıranlar el sallıyor.', ''); }
      return true;
    },
    end() { this.mk && this.mk.remove(); for (const v of this.cars || []) if (G.vehicles.includes(v) && v !== P.vehicle) { v.wedding = false; } },
  };
  function decorate(v, bride) {
    const L = v.spec.len, Wd = v.spec.wid, Hh = v.spec.hgt, g = new THREE.Group();
    const p = parts();
    if (bride) {
      // kaputa çapraz kırmızı kurdele + çiçek buketi, kapı kollarında tül
      for (const s of [-1, 1]) p.box(0.06, 0.012, L * 0.42, s * Wd * 0.22, 0.98, L * 0.3, 0xd81a2a, { ry: s * 0.38 });
      for (let i = 0; i < 9; i++) p.sph(0.07, (R() - 0.5) * 0.3, 1.04 + R() * 0.08, L * 0.26 + (R() - 0.5) * 0.25, i % 3 ? 0xf6f0f4 : 0xff7aa8, { seg: 7, seg2: 5 });
      p.box(0.3, 0.02, 0.12, 0, 1.0, L * 0.26, 0x2a8a3a);
      for (const s of [-1, 1]) p.box(0.02, 0.35, 0.18, s * Wd * 0.51, 0.72, 0, 0xf6f6f6);
      p.box(0.5, 0.18, 0.04, 0, Hh - 0.2, -L * 0.5, 0xffffff);
    } else for (const s of [-1, 1]) p.box(0.02, 0.32, 0.12, s * Wd * 0.51, 0.75, 0.2, 0xd81a2a);
    p.cyl(0.008, 0.008, 0.6, Wd * 0.3, Hh + 0.25, -L * 0.3, 0x999999, { metal: true, seg: 5 }).box(0.02, 0.16, 0.22, Wd * 0.3, Hh + 0.47, -L * 0.36, bride ? 0xf6f6f6 : 0xd81a2a);
    g.add(p.build(false));
    if (bride) { const t = plane(signTex('GELİN ARABASI', '#ffffff', '#c8102a', null, 256, 64), 0.5, 0.13, 0.4); t.position.set(0, Hh - 0.2, -L * 0.5 - 0.025); t.rotation.y = Math.PI; g.add(t); }
    v.root.add(g);
  }

  /* 2) YANKESİCİ */
  EV.pickpocket = {
    w: 1.2, cond: () => !P.vehicle && (G.money || 0) >= 40,
    start() {
      const back = new V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
      const p = spawnPed(P.pos.x + back.x * 1.4 + back.z * 0.5, P.pos.z + back.z * 1.4 - back.x * 0.5, { shirt: 0x26282c, pants: 0x1c2230, hair: 0x111111 }); if (!p) return false;
      p.temper = 'coward'; p.hp = 25;
      const amt = Math.min(G.money, Math.max(40, Math.round(G.money * 0.18)), 900);
      G.money -= amt; this.amt = amt; this.p = p; this.t = 40; this.ph = 0;
      G.audio.punch(P.pos, 0.3); G.shake(0.08);
      G.hud.toast('YANKESİCİ!', `Biri omzuna çarptı… cüzdanından ${TL(amt)} gitti! Kırmızı işaretli adamı yakala!`, 'bad');
      G.street && G.street.say(p, 'bump', true, 'Pardon abi…');
      this.chev = chevron(); this.mk = fakeMarker(p.pos, '#e30a17');
      return true;
    },
    update(dt) {
      const p = this.p; if (!p || !G.peds.includes(p)) return false;
      this.t -= dt; this.ph += dt;
      this.chev.position.set(p.pos.x, 2.4 + Math.sin(G.t * 5) * 0.1, p.pos.z); this.chev.rotation.y += dt * 3;
      const d = p.pos.distanceTo(P.pos);
      if (!this.caught) {
        if (this.ph > 0.5) { p.state = 'flee'; p.fear = 30; p.fleeFrom = P.pos.clone(); p.panicSp = 6.1; }
        if (p.dead || p.stun > 0 || (d < 1.25 && this.ph > 1.2) || p.hp < 25) {
          this.caught = true; G.money += this.amt; G.audio.money();
          G.hud.toast('YAKALADIN', `Paranı geri aldın: +${TL(this.amt)}. ${p.dead ? 'Yankesici yerde…' : '"Tamam abi tamam, al paranı!"'}`, 'good');
          if (!p.dead) { G.street && G.street.surrender(p); G.street && G.street.say(p, 'surrender', true, 'Tamam abi, al paranı! Vurma!'); }
          rep('street', 1); this.t = 6;
        } else if (d > 85 || this.t <= 0) { G.hud.toast('YANKESİCİ', `Kaçtı… ${TL(this.amt)} gitti. Pendik sokakları affetmez.`, 'bad'); this.lost = true; return false; }
      } else if (this.t <= 0) return false;
      return true;
    },
    end() { this.chev && root.remove(this.chev); this.mk && this.mk.remove(); if (this.p) { if (this.lost && this.p.pos.distanceTo(P.pos) > 40) killPed(this.p); else { this.p.state = this.p.dead ? 'dead' : 'flee'; this.p.fear = 8; freePed(this.p); } } },
  };

  /* 3) KALP KRİZİ */
  EV.heart = {
    w: 1.3, cond: () => !P.vehicle || P.vehicle.speed < 12,
    start() {
      const c = sidewalkNear(7, 22, true); if (!c) return false;
      const p = spawnPed(c.x, c.z, { shirt: 0x6b5a48, pants: 0x2f2f33, hair: 0xbdbdbd }); if (!p) return false;
      this.p = p; this.ph = 0; this.t = 50; this.down = false;
      G.street && G.street.say(p, 'hurt', true, 'Ahh… göğsüm… sıkışıyor…');
      return true;
    },
    update(dt) {
      const p = this.p; if (!p || !G.peds.includes(p)) return false;
      this.ph += dt;
      if (!this.down) {
        p.yaw += Math.sin(G.t * 3) * dt * 0.6;
        if (this.ph > 2.4) {
          this.down = true; collapse(p); G.audio.scream(p.pos); G.later(0.6, () => SND.clunk(p.pos));
          G.hud.big('KALP KRİZİ!', 'Bir amca yere yığıldı. Sen doktorsun — yanına koş, E ile KPR + OED!', 'bad', 3.5);
          this.mk = fakeMarker(p.pos, '#3bff7a'); this.chev = chevron(greenChev);
          this.pr = { pos: p.pos, r: 2.3, text: '<b>E</b> <span style="color:#3bff7a">KPR başlat</span> · göğüs basısı + defibrilatör', act: () => this.cpr() }; extraPrompts.push(this.pr);
          for (const o of G.peds) if (o !== p && !o.dead && !o.cop && !o.gang && o.state === 'walk' && o.pos.distanceTo(p.pos) < 14) { o.state = 'watch'; o.watchT = 12; o.watchAt = p.pos.clone(); if (R() < 0.5) G.street && G.street.say(o, 'watch', false, pick(['Doktor yok mu?!', 'Ambulans çağırın!', 'Amca! Amca!'])); }
        }
        return true;
      }
      if (this.chev) { this.chev.position.set(p.pos.x, 1.4 + Math.sin(G.t * 5) * 0.1, p.pos.z); this.chev.rotation.y += dt * 3; }
      if (this.done) return (this.t -= dt) > 0;
      this.t -= dt;
      if (this.t <= 0) { G.hud.toast('112', 'Ambulans geldiğinde çok geçti… Hasta kaybedildi. "Bir doktor yok muydu?"', 'bad'); rep('hosp', -2); this.done = true; this.t = 4; this.clear(); }
      return true;
    },
    cpr() {
      if (this.done) return; const p = this.p;
      this.clear();
      G.hud.toast('KPR', 'Göğüs basısına başladın: dakikada 100–120, 5 cm derinlik. Defibrilatör geldi: ritim yeşil alandayken şok ver!', '');
      G.defib.start(3, (ok) => {
        this.done = true; this.t = 10;
        if (ok) {
          p.revive(); p.state = 'watch'; p.watchT = 8; p.watchAt = P.pos.clone(); p.block = null;
          G.money += 350; G.stats.saved++; rep('hosp', 4); G.wanted = Math.max(0, G.wanted - 1); G.audio.money();
          G.hud.big('HAYAT KURTARDIN', 'Amca gözlerini açtı: "Evladım… melek misin sen?" +₺350 · Hastane itibarı +4', 'good', 4);
          G.later(1.5, () => G.street && G.street.say(p, 'watch', true, 'Allah senden razı olsun evladım!'));
          for (const o of G.peds) if (!o.dead && o.state === 'watch' && o.pos.distanceTo(p.pos) < 16 && R() < 0.6) G.street && G.street.say(o, 'watch', false, pick(['Bravo doktor!', 'Helal olsun!', 'Alkışlayın!']));
        } else { G.hud.toast('KAYBETTİK', 'Ritim geri gelmedi… Elinden geleni yaptın.', 'bad'); }
      });
    },
    clear() { if (this.pr) { const i = extraPrompts.indexOf(this.pr); if (i >= 0) extraPrompts.splice(i, 1); this.pr = null; } this.mk && this.mk.remove(); this.mk = null; if (this.chev) { root.remove(this.chev); this.chev = null; } },
    end() { this.clear(); if (this.p) { if (!this.p.dead) { this.p.state = 'walk'; freePed(this.p); } else if (this.p.pos.distanceTo(P.pos) > 50) killPed(this.p); else freePed(this.p); } },
  };

  /* 4) KAÇAN MARKET ARABASI */
  const cartGeo = (() => {
    const p = parts(), M = 0xb8bec4;
    for (const s of [-1, 1]) { p.box(0.02, 0.45, 0.9, s * 0.27, 0.78, 0, M, { metal: true }); }
    p.box(0.56, 0.45, 0.02, 0, 0.78, 0.45, M, { metal: true }).box(0.56, 0.45, 0.02, 0, 0.78, -0.45, M, { metal: true }).box(0.56, 0.02, 0.9, 0, 0.56, 0, M, { metal: true });
    for (let i = 0; i < 6; i++) p.box(0.012, 0.44, 0.012, -0.2 + i * 0.08, 0.78, 0.455, 0x8a9096, { metal: true });
    p.box(0.6, 0.04, 0.04, 0, 1.05, -0.52, 0xd02a2a).box(0.4, 0.02, 0.6, 0, 0.18, 0, 0x8a9096, { metal: true });
    for (const s of [-1, 1]) p.box(0.03, 0.4, 0.03, s * 0.2, 0.36, -0.35, 0x8a9096, { metal: true }).box(0.03, 0.4, 0.03, s * 0.2, 0.36, 0.35, 0x8a9096, { metal: true });
    for (const [x, z] of [[-0.2, -0.38], [0.2, -0.38], [-0.2, 0.38], [0.2, 0.38]]) p.cyl(0.06, 0.06, 0.04, x, 0.06, z, 0x141414, { rz: Math.PI / 2, seg: 10 });
    // içinde alışveriş: karpuz, ekmek, poşetler
    p.sph(0.17, -0.08, 0.75, 0.15, 0x2a6a2a, { sz: 1.3 }).box(0.25, 0.1, 0.12, 0.12, 0.68, -0.2, 0xd8a050).box(0.18, 0.3, 0.14, -0.1, 0.72, -0.25, 0xf2f2f2);
    return p;
  })().build();
  EV.cart = {
    w: 0.9, cond: () => !P.vehicle,
    start() {
      const c = sidewalkNear(16, 30, true, 0.5); if (!c) return false;
      const g = cartGeo.clone(); g.position.set(c.x, 0, c.z); root.add(g);
      // kaldırım boyunca oyuncunun olduğu yöne
      const s = Math.sign((P.pos.x - c.x) * c.ax + (P.pos.z - c.z) * c.az) || 1;
      this.g = g; this.vx = c.ax * s * 3.6; this.vz = c.az * s * 3.6; this.t = 30; this.st = 'roll'; this.rT = 0; this.vy = 0; this.spin = 0;
      g.rotation.y = Math.atan2(this.vx, this.vz);
      const lp = new V(c.x - this.vx * 2.2, 0, c.z - this.vz * 2.2);
      const h = humanModel('ped_f', { skin: pick(SKIN), shirt: 0x7a4a6a, pants: 0x3a2a3a, hair: 0x9a9a9a, shoes: 0x2a2018 }); h.root.position.copy(lp); h.play('Run', 0); root.add(h.root); this.lady = h;
      this.pr = { pos: g.position, r: 1.8, text: '<b>E</b> Kaçan arabayı durdur!', act: () => this.stop() }; extraPrompts.push(this.pr);
      say(h.root.position, 'Tutun şunu! Arabam kaçtı!', 3, 2.0); this.chev = chevron(greenChev);
      G.hud.toast('KAÇAN ARABA', 'Bir teyzenin market arabası yokuş aşağı kaçıyor! Önünü kes (E).', '');
      return true;
    },
    stop() { if (this.st !== 'roll') return; this.st = 'saved'; this.vx = this.vz = 0; this.t = 7; SND.clunk(this.g.position); this.dropPr(); },
    dropPr() { if (this.pr) { const i = extraPrompts.indexOf(this.pr); if (i >= 0) extraPrompts.splice(i, 1); this.pr = null; } if (this.chev) { root.remove(this.chev); this.chev = null; } },
    update(dt) {
      const g = this.g; this.t -= dt;
      if (this.chev) { this.chev.position.set(g.position.x, 1.8 + Math.sin(G.t * 5) * 0.1, g.position.z); this.chev.rotation.y += dt * 3; }
      if (this.st === 'roll') {
        const sp = Math.hypot(this.vx, this.vz), k = Math.min(1.3, 1 + dt * 0.08); this.vx *= k > 1.0 && sp < 6 ? k : 1; this.vz *= k > 1.0 && sp < 6 ? k : 1;
        g.position.x += this.vx * dt; g.position.z += this.vz * dt; g.rotation.z = Math.sin(G.t * 20) * 0.02;
        this.rT -= dt; if (this.rT <= 0) { this.rT = 0.26; SND.rattle(g.position); }
        probe.copy(g.position); const hit = W.collideCircle(probe, 0.5, 0, 1.2);
        for (const v of G.vehicles) if (v.pos.distanceTo(g.position) < 2.4 && v.speed > 3) { this.st = 'fly'; this.vx = v.vx * 1.1 + (R() - 0.5) * 3; this.vz = v.vz * 1.1 + (R() - 0.5) * 3; this.vy = 4 + v.speed * 0.15; this.spin = 8; G.audio.crash(0.35, g.position); this.dropPr(); break; }
        if (this.st === 'roll' && hit) { this.st = 'tip'; this.vx = this.vz = 0; this.t = 6; G.audio.crash(0.2, g.position); this.dropPr(); say(this.lady.root.position, 'Eyvah! Yumurtalarım!', 2.5); G.hud.toast('KAÇAN ARABA', 'Araba duvara çarpıp devrildi. Teyze dövünüyor…', ''); }
        if (this.t <= 0) { this.st = 'tip'; this.t = 4; this.dropPr(); }
      } else if (this.st === 'fly') {
        this.vy -= 9.8 * dt; g.position.x += this.vx * dt; g.position.z += this.vz * dt; g.position.y += this.vy * dt; g.rotation.x += this.spin * dt; g.rotation.z += this.spin * 0.6 * dt;
        if (g.position.y <= 0) { g.position.y = 0; this.st = 'tip'; this.t = 6; G.audio.crash(0.2, g.position); G.fx.debris && G.fx.debris(g.position, 4, 0xb8bec4); }
      } else if (this.st === 'tip') { g.rotation.z += (1.45 - g.rotation.z) * Math.min(1, dt * 6); g.position.y = Math.max(0, g.position.y); }
      // teyze koşarak gelir
      const L = this.lady, tp = g.position, dx = tp.x - L.root.position.x, dz = tp.z - L.root.position.z, d = Math.hypot(dx, dz);
      if (d > 1.3) { const sp = this.st === 'roll' ? 3.4 : 2.0; L.root.position.x += dx / d * sp * dt; L.root.position.z += dz / d * sp * dt; L.root.rotation.y = Math.atan2(dx, dz); L.play(this.st === 'roll' ? 'Run' : 'Walk', 0.25); }
      else { L.play('Idle', 0.3); if (this.st === 'saved' && !this.thanked) { this.thanked = true; G.money += 40; heal(15); G.audio.money(); say(L.root.position, '"Allah razı olsun evladım! Al şu böreği."', 3.2); G.hud.toast('TEŞEKKÜR', 'Teyze bir dilim ev böreği ve harçlık verdi: +₺40, +15 can', 'good'); rep('hosp', 1); } }
      L.update(dt);
      return this.t > 0 || d > 1.3 && this.t > -8;
    },
    end() { this.dropPr(); this.g && root.remove(this.g); if (this.lady) root.remove(this.lady.root); },
  };

  /* 5) SOKAK KAVGASI */
  EV.fight = {
    w: 1, cond: () => !P.vehicle || P.vehicle.speed < 10,
    start() {
      const c = sidewalkNear(12, 28, true); if (!c) return false;
      const a = spawnPed(c.x + c.ax * 0.8, c.z + c.az * 0.8, { shirt: 0x8a2a2a, pants: 0x2a2a2a, hair: 0x1a1a1a }), b = spawnPed(c.x - c.ax * 0.8, c.z - c.az * 0.8, { shirt: 0x2a4a8a, pants: 0x1f2a3a, hair: 0x2b1a10 });
      if (!a || !b) { killPed(a); killPed(b); return false; }
      for (const [x, y] of [[a, b], [b, a]]) { x.temper = 'brave'; x.armed = false; x.hp = 45; G.street.fight(x, y); x.fightT = 60; }
      this.a = a; this.b = b; this.t = 60; this.ph = 0;
      G.street.say(a, 'fightP', true); G.later(1.2, () => G.street.say(b, 'angry', true, 'Sen kime omuz atıyorsun lan!'));
      this.c = new V(c.x, 0, c.z); this.pr = { pos: this.c, r: 3.2, text: '<b>E</b> Kavgayı ayır', act: () => this.breakUp() }; extraPrompts.push(this.pr);
      this.mk = fakeMarker(this.c, '#ff9a1a');
      G.hud.toast('SOKAK KAVGASI', 'İki adam birbirine girdi! Yaklaşıp ayırabilirsin (E) — ya da seyret.', '');
      for (const o of G.peds) if (o !== a && o !== b && !o.dead && !o.cop && !o.gang && o.state === 'walk' && o.pos.distanceTo(this.c) < 16) { o.state = 'watch'; o.watchT = 10; o.watchAt = this.c.clone(); }
      return true;
    },
    breakUp() {
      if (this.over) return; this.over = true; this.dropPr();
      const drunk = R() < 0.25;
      for (const x of [this.a, this.b]) if (!x.dead && G.peds.includes(x)) { x.state = 'flee'; x.fear = 4; x.target = null; }
      if (drunk && !this.a.dead) { G.street.fight(this.a, P); G.street.say(this.a, 'angry', true, 'Sana ne be! Sen de mi istiyorsun?!'); G.hud.toast('KAVGA', 'Ayırdın ama kırmızı gömlekli sarhoş sana döndü!', 'bad'); }
      else { G.street.say(this.b, 'watch', true, 'Sağ ol hocam… kafam attı.'); G.hud.toast('KAVGA AYRILDI', 'Araya girip ikisini sakinleştirdin. "Doktor gibi adam!" · İtibar +2', 'good'); rep('hosp', 2); rep('street', 1); }
      this.t = 12;
    },
    dropPr() { if (this.pr) { const i = extraPrompts.indexOf(this.pr); if (i >= 0) extraPrompts.splice(i, 1); this.pr = null; } this.mk && this.mk.remove(); this.mk = null; },
    update(dt) {
      this.t -= dt;
      const A = this.a, B = this.b; if (!G.peds.includes(A) && !G.peds.includes(B)) return false;
      if (this.pr) this.c.copy(A.pos).lerp(B.pos, 0.5);
      if (!this.over && (A.dead || B.dead || A.state !== 'fight' || B.state !== 'fight')) { this.over = true; this.dropPr(); this.t = Math.min(this.t, 15); if (A.dead || B.dead) G.hud.toast('KAVGA', 'Biri yere serildi! Yeşil işaretliyi canlandırabilirsin (E).', 'bad'); }
      return this.t > 0;
    },
    end() { this.dropPr(); for (const x of [this.a, this.b]) if (x) { if (x.dead) x.reviveable = true; if (x.state === 'fight' && x.target !== P) { x.state = 'walk'; x.target = null; } freePed(x); } },
  };

  /* 6) KAYIP ÇOCUK */
  EV.child = {
    w: 0.8, cond: () => !P.vehicle,
    start() {
      const c = sidewalkNear(8, 20, true); if (!c) return false;
      const far = cands.filter((m) => { const d = Math.hypot(m.x - c.x, m.z - c.z); return d > 80 && d < 160 && m.z < COAST - 5; }); if (!far.length) return false;
      const m = pick(far);
      const kid = humanModel('ped', { skin: pick(SKIN), shirt: pick([0xe8c12a, 0x3ab8e8, 0xe84a8a]), pants: 0x2a3a6a, hair: 0x3b2314, shoes: 0xd02a2a }); kid.root.scale.setScalar(0.6); kid.root.position.set(c.x, 0, c.z); kid.play('Idle', 0); root.add(kid.root);
      const mom = humanModel('ped_f', { skin: pick(SKIN), shirt: 0x5a3a6a, pants: 0x2a2a3a, hair: 0x2a1a10, shoes: 0x1a1a1a }); mom.root.position.set(m.x, 0, m.z); mom.root.rotation.y = m.ry; mom.play('Idle', 0); root.add(mom.root);
      this.kid = kid; this.mom = mom; this.momP = new V(m.x, 0, m.z); this.t = 240; this.st = 'cry'; this.cryT = 0;
      this.pr = { pos: kid.root.position, r: 1.8, text: '<b>E</b> Ağlayan çocuğa yardım et', act: () => { this.st = 'follow'; this.dropPr(); this.mk = makeMarker(G, this.momP, '#ff8ad8', 1.6); say(kid.root.position, '"Annem… pembe işaretin oradaydı…"', 3, 1.3); G.hud.toast('KAYIP ÇOCUK', 'Küçük Elif elini tuttu. Annesini bul: haritadaki pembe işaret. Çocuk peşinden gelecek.', ''); } };
      extraPrompts.push(this.pr);
      G.hud.toast('KAYIP ÇOCUK', 'Kaldırımda ağlayan küçük bir kız var. Yalnız görünüyor…', '');
      return true;
    },
    dropPr() { if (this.pr) { const i = extraPrompts.indexOf(this.pr); if (i >= 0) extraPrompts.splice(i, 1); this.pr = null; } },
    update(dt) {
      const k = this.kid, kp = k.root.position; this.t -= dt;
      const dM = kp.distanceTo(this.momP);
      if (this.st === 'cry') { this.cryT -= dt; if (this.cryT <= 0 && kp.distanceTo(P.pos) < 25) { this.cryT = 5; say(kp, pick(['"Anneciğiiim!"', '"Annemi kaybettim…"', '"Eve gitmek istiyorum…"']), 2.5, 1.3); tone(700, 0.5, 0.03 * att(kp), 'triangle', 0, 1.3); } k.play('Idle', 0.3); if (this.t < 120) return false; }
      else if (this.st === 'follow') {
        if (P.vehicle) { k.root.visible = false; kp.copy(P.vehicle.pos); }
        else {
          if (!k.root.visible) { k.root.visible = true; kp.set(P.pos.x - Math.sin(P.yaw) * 1.2, 0, P.pos.z - Math.cos(P.yaw) * 1.2); probe.copy(kp); W.collideCircle(probe, 0.3, 0); kp.copy(probe); }
          const dx = P.pos.x - kp.x, dz = P.pos.z - kp.z, d = Math.hypot(dx, dz);
          if (d > 1.6) { const sp = Math.min(6.8, (d - 1.2) * 2.2); kp.x += dx / d * sp * dt; kp.z += dz / d * sp * dt; W.collideCircle(kp, 0.25, 0); k.root.rotation.y = Math.atan2(dx, dz); k.play(sp > 3 ? 'Run' : 'Walk', 0.25, sp > 3 ? 1 : sp / 1.4 + 0.3); } else k.play('Idle', 0.3);
          if (d > 30) { kp.set(P.pos.x - Math.sin(P.yaw) * 1.2, 0, P.pos.z - Math.cos(P.yaw) * 1.2); }
        }
        if (dM < 3 && k.root.visible) {
          this.st = 'home'; this.t = 8; this.mk && this.mk.remove(); this.mk = null;
          G.money += 200; rep('hosp', 3); G.audio.money();
          say(this.mom.root.position, '"Elif! Kuzum! Doktor bey, size nasıl teşekkür etsem…"', 3.5);
          G.hud.big('AİLE KAVUŞTU', 'Annesi gözyaşları içinde sarıldı. +₺200 · Hastane itibarı +3', 'good', 3.5);
        }
        if (this.t <= 0) { G.hud.toast('KAYIP ÇOCUK', 'Bir polis ekibi çocuğu devraldı. "Biz ilgileniriz doktor."', ''); return false; }
      } else {
        const dx = this.momP.x - kp.x, dz = this.momP.z - kp.z, d = Math.hypot(dx, dz);
        if (d > 0.6) { kp.x += dx / d * 2.4 * dt; kp.z += dz / d * 2.4 * dt; k.play('Run', 0.2); } else k.play('Idle', 0.3);
        this.mom.root.rotation.y = Math.atan2(kp.x - this.momP.x, kp.z - this.momP.z);
        if (this.t <= 0) return false;
      }
      if (kp.distanceTo(G.camera.position) < 60) k.update(dt);
      if (this.momP.distanceTo(G.camera.position) < 60) { if (this.st !== 'home' && R() < dt * 0.3) say(this.mom.root.position, pick(['"Elif! Eliiif!"', '"Kızımı gören var mı?!"']), 2.5); this.mom.update(dt); }
      return true;
    },
    end() { this.dropPr(); this.mk && this.mk.remove(); root.remove(this.kid.root); root.remove(this.mom.root); },
  };

  /* 7) ÇETE KURYESİNİN ÇANTASI */
  const bagMesh = (() => { const p = parts(); p.cyl(0.2, 0.2, 0.62, 0, 0.2, 0, 0x121214, { rz: Math.PI / 2, seg: 14 }).box(0.6, 0.02, 0.06, 0, 0.405, 0, 0x2a2a2e).tor(0.12, 0.015, 0, 0.42, 0, 0x2a2a2e, { seg: 12 }).box(0.04, 0.3, 0.3, 0.32, 0.2, 0, 0x2a2a2e); return p.build(); })();
  EV.bag = {
    w: 0.8, cond: () => G.wanted === 0,
    start() {
      const c = sidewalkNear(14, 26, true); if (!c) return false;
      const g = bagMesh.clone(); g.position.set(c.x - c.nx * 0.8, 0, c.z - c.nz * 0.8); g.rotation.y = R() * 6; root.add(g); this.g = g; this.t = 70; this.st = 'lie';
      const rp = roadPointNear(10, 40, true);
      if (rp) { const v = G.spawnVehicle('car', rp.x - rp.dz * 3.5, rp.z + rp.dx * 3.5, Math.atan2(rp.dx, rp.dz), { mode: 'traffic', paint: 0x0b0b0e }); v.gang = true; v.setEdge(rp.A.id, rp.B.id); v.wasTraffic = true; v.vx = rp.dx * 16; v.vz = rp.dz * 16; G.audio.horn(v.pos, 0.5); }
      this.pr = { pos: g.position, r: 1.6, text: '<b>E</b> Siyah çantayı al <span style="color:#ff6a6a">(çete malı!)</span>', act: () => this.grab() }; extraPrompts.push(this.pr);
      this.chev = chevron(); G.hud.toast('ÇANTA DÜŞTÜ', 'Cam filmli siyah bir araç hızla geçti, kaldırıma bir çanta düştü… Almak cesaret ister.', '');
      return true;
    },
    grab() {
      if (this.st !== 'lie') return; this.st = 'taken'; root.remove(this.g); this.dropPr();
      const n = 900 + ((R() * 900) | 0); G.money += n; G.audio.money(); rep('street', 3); G.vendetta = (G.vendetta || 0) + 1;
      G.hud.big('ÇETE PARASI', `Çantadan ${TL(n)} çıktı! Ama sahipleri bunu öğrenecek…`, 'bad', 3);
      this.t = 70; G.later(6, () => this.thugs());
    },
    thugs() {
      if (this.st !== 'taken' || P.dead || G.inside) return;
      const back = new V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), out = [];
      const armed = (G.rep && G.rep.street > 55) || R() < 0.35;
      for (let i = 0; i < 2; i++) {
        const q = P.pos.clone().addScaledVector(back, 20 + i * 2).add(new V((i - 0.5) * 3, 0, 0));
        const p = spawnPed(q.x, q.z, { shirt: 0x161616, pants: 0x161616, hair: 0x111111 }); if (!p) continue;
        p.gang = armed; p.armed = armed; p.temper = 'brave'; p.hp = 55;
        if (armed && G.GunRig && !p.rig) { p.rig = new G.GunRig(G, p.h, ['pistol']); p.rig.set('pistol'); }
        G.street.fight(p, P); p.fightT = 1e9; p.fireCd = 1.5 + R() * 1.5; out.push(p);
      }
      this.men = out; if (out.length) { G.street.say(out[0], 'angry', true, 'Çantayı ver doktor! Ver dedim!'); G.hud.toast('ÇETE', `Çantanın sahipleri peşinde! ${armed ? 'Silahlılar!' : 'Yumruklarını sıkmışlar.'} Kaç ya da savaş.`, 'bad'); }
    },
    dropPr() { if (this.pr) { const i = extraPrompts.indexOf(this.pr); if (i >= 0) extraPrompts.splice(i, 1); this.pr = null; } if (this.chev) { root.remove(this.chev); this.chev = null; } },
    update(dt) {
      this.t -= dt;
      if (this.chev) { this.chev.position.set(this.g.position.x, 1.3 + Math.sin(G.t * 5) * 0.1, this.g.position.z); this.chev.rotation.y += dt * 3; }
      if (this.men) {
        const live = this.men.filter((p) => G.peds.includes(p) && !p.dead);
        if (!live.length) { G.hud.toast('SOKAK', 'Çetecileri püskürttün. Para senin. Laf yayılacak…', 'good'); rep('street', 2); return false; }
        if (live.every((p) => p.pos.distanceTo(P.pos) > 110)) { G.hud.toast('SOKAK', 'Takipçileri ektin. Çanta senin.', 'good'); return false; }
      }
      return this.t > 0;
    },
    end() { this.dropPr(); if (this.st === 'lie') root.remove(this.g); for (const p of this.men || []) { if (p.dead) freePed(p); else killPed(p); } },
  };

  /* 8) TRAFİK KAZASI */
  const triGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.22, 0); s.lineTo(0.22, 0); s.lineTo(0, 0.38); s.closePath(); const h = new THREE.Path(); h.moveTo(-0.14, 0.05); h.lineTo(0.14, 0.05); h.lineTo(0, 0.29); h.closePath(); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); })();
  const triMat = new THREE.MeshStandardMaterial({ color: 0xe81a1a, emissive: 0xff2010, emissiveIntensity: 0.5, roughness: 0.4 });
  EV.crash = {
    w: 1, cond: () => G.wanted === 0,
    start() {
      const rp = roadPointNear(40, 80, true); if (!rp) return false;
      const lane = rp.e.w / 4, yaw = Math.atan2(rp.dx, rp.dz);
      const x = rp.x - rp.dz * lane, z = rp.z + rp.dx * lane;
      const v1 = G.spawnVehicle('car', x, z, yaw + 0.5, { mode: 'parked' }), v2 = G.spawnVehicle('car', x + rp.dx * 3.6 + rp.dz * 0.8, z + rp.dz * 3.6 - rp.dx * 0.8, yaw + Math.PI - 0.9, { mode: 'parked' });
      for (const [v, s] of [[v1, 1], [v2, -1]]) { v._hits = [{ p: new V(0.3 * s, 0.7, 2.1), d: new V(0, 0, -1) }, { p: new V(-0.5 * s, 0.8, 1.9), d: new V(0.3, 0, -1).normalize() }]; v.damage(v.spec.hp * 0.58); v.accident = true; v.keep = true; }
      this.cars = [v1, v2]; this.t = 170; this.inj = [];
      for (let i = 0; i < 2; i++) {
        const px = x + rp.dz * (2.2 + i * 1.4) + rp.dx * (i * 2.4), pz = z - rp.dx * (2.2 + i * 1.4) + rp.dz * (i * 2.4);
        const p = spawnPed(px, pz, { shirt: pick([0x1d4f8a, 0x8a5a2a, 0xe9e4d8]), pants: 0x2a2a2a }); if (!p) continue;
        p.kill(false, false, null); p.reviveable = true; p.accident = true; this.inj.push(p);
      }
      this.tris = [];
      for (const k of [-9, 9]) { const m = new THREE.Mesh(triGeo, triMat); m.position.set(x + rp.dx * k, 0, z + rp.dz * k); m.rotation.y = yaw + (k > 0 ? 0 : Math.PI); m.rotation.x = -0.25; root.add(m); this.tris.push(m); }
      this.c = new V(x, 0, z); this.mk = fakeMarker(this.c, '#3bff7a');
      G.audio.crash(1, this.c); G.shake(0.15);
      G.hud.big('TRAFİK KAZASI!', 'İleride iki araç çarpıştı, yaralılar var. Yeşil noktalara koş — E ile müdahale et.', 'bad', 3.5);
      return true;
    },
    update(dt) {
      this.t -= dt;
      for (const v of this.cars) if (G.vehicles.includes(v) && v.hp > 0 && R() < dt * 6) G.fx.smoke(v.pos, 0.9, true);
      const left = this.inj.filter((p) => G.peds.includes(p) && p.dead && p.reviveable);
      if (!left.length && !this.ok) { this.ok = true; if (this.inj.some((p) => !p.dead)) { G.hud.toast('KAZA YERİ', 'Yaralılara ilk müdahaleyi yaptın, 112 yolda. "Böyle doktor görmedik!" · İtibar +3', 'good'); rep('hosp', 3); } this.mk && this.mk.remove(); this.mk = null; this.t = Math.min(this.t, 40); }
      return this.t > 0 || (this.t > -150 && ppos().distanceTo(this.c) < 90);
    },
    end() {
      this.mk && this.mk.remove(); for (const m of this.tris || []) root.remove(m);
      for (const v of this.cars || []) if (G.vehicles.includes(v) && v !== P.vehicle) G.removeVehicle(v);
      for (const p of this.inj || []) { if (p.dead) killPed(p); else freePed(p); }
    },
  };

  /* 9) SOKAK KÖPEKLERİ */
  const dogMats = {}; const dm = (c) => dogMats[c] || (dogMats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
  function makeDog(col, sc) {
    const g = new THREE.Group(), M = dm(col), Md = dm(0x1a1410);
    const p = parts(); p.box(0.3, 0.3, 0.72, 0, 0.56, 0, col).box(0.32, 0.34, 0.3, 0, 0.6, 0.24, col).box(0.12, 0.2, 0.14, 0, 0.72, 0.38, col);
    const body = p.build(); g.add(body);
    const head = new THREE.Group(); head.position.set(0, 0.8, 0.44); g.add(head);
    const hp = parts(); hp.box(0.24, 0.22, 0.26, 0, 0, 0.06, col).box(0.14, 0.11, 0.16, 0, -0.04, 0.24, col).box(0.05, 0.04, 0.03, 0, 0, 0.33, 0x111111);
    hp.cone(0.05, 0.13, -0.08, 0.15, 0.0, col, { seg: 4 }).cone(0.05, 0.13, 0.08, 0.15, 0.0, col, { seg: 4 }).sph(0.022, -0.06, 0.04, 0.19, 0x111111, { seg: 6, seg2: 4 }).sph(0.022, 0.06, 0.04, 0.19, 0x111111, { seg: 6, seg2: 4 });
    head.add(hp.build(false));
    const tail = new THREE.Group(); tail.position.set(0, 0.68, -0.36); g.add(tail);
    const tm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.34, 6).translate(0, 0.17, 0), M); tm.rotation.x = -0.6; tail.add(tm);
    const legs = [];
    for (const [x, z] of [[-0.1, 0.26], [0.1, 0.26], [-0.1, -0.26], [0.1, -0.26]]) { const lg = new THREE.Group(); lg.position.set(x, 0.46, z); const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.09).translate(0, -0.23, 0), M); lg.add(m); g.add(lg); legs.push(lg); const paw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.12).translate(0, -0.44, 0.02), Md); lg.add(paw); }
    g.scale.setScalar(sc); g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return { g, head, tail, legs, ph: R() * 6 };
  }
  EV.dogs = {
    // ilk 20 dakika ve hastane çevresinde (180 m) çıkmaz: oyunun başında kapıda köpek kovalaması olmasın
    w: 0, cond: () => false,   // kullanıcı isteğiyle tamamen kapalı (köpek sürüsü çıkmaz)
    start() {
      const c = sidewalkNear(20, 34, true, 0.2); if (!c) return false;
      this.dogs = []; this.t = 100; this.st = 'come'; this.calmT = 0; this.c0 = G.chaos || 0;
      const cols = [0xc8a070, 0x3a2a1a, 0xe8e0d0, 0x8a6a4a, 0x2a2a2a];
      for (let i = 0; i < 4; i++) { const d = makeDog(pick(cols), 0.95 + R() * 0.25); d.pos = new V(c.x + (R() - 0.5) * 3, 0, c.z + (R() - 0.5) * 3); d.yaw = 0; d.barkT = R() * 2; d.biteT = 1; d.off = i * 1.57; root.add(d.g); this.dogs.push(d); }
      this.pr = { pos: this.dogs[0].pos, r: 4.2, text: '<b>E</b> Köpeklere simit at · ₺10 <span style="opacity:.7">(dost olsunlar)</span>', act: () => this.feed() }; extraPrompts.push(this.pr);
      this.lastP = P.pos.clone();
      G.hud.toast('SOKAK KÖPEKLERİ', 'Bir köpek sürüsü havlayarak yaklaşıyor! Koşma — koşarsan kovalarlar. Yavaş yürü ya da simit at (E).', 'bad');
      return true;
    },
    feed() {
      if (this.st === 'friend') return; if (!pay(10, 'KÖPEKLER')) return;
      this.st = 'friend'; this.t = 90; this.dropPr(); G.hud.toast('YENİ DOSTLAR', 'Simidi paylaştın. Sürü kuyruk sallayarak peşine takıldı — bir süre sana eşlik edecekler.', 'good'); rep('street', 1);
    },
    dropPr() { if (this.pr) { const i = extraPrompts.indexOf(this.pr); if (i >= 0) extraPrompts.splice(i, 1); this.pr = null; } },
    update(dt) {
      this.t -= dt;
      const pp = P.pos, mv = Math.hypot(pp.x - this.lastP.x, pp.z - this.lastP.z) / Math.max(dt, 1e-3); this.lastP.copy(pp);
      if (this.st !== 'flee' && (G.chaos || 0) > this.c0 + 6) { this.st = 'flee'; this.t = 6; this.dropPr(); G.hud.toast('KÖPEKLER', 'Gürültüden ürken sürü kuyruğunu kıstırıp kaçtı.', ''); }
      this.c0 = Math.min(this.c0, G.chaos || 0) + 0;
      if (this.st === 'come' && this.dogs[0].pos.distanceTo(pp) < 5) { this.st = 'sniff'; this.calmT = 0; }
      if (this.st === 'sniff') { if (mv > 4.5) { this.st = 'chase'; G.hud.toast('KÖPEKLER', 'Koştun ve sürü peşine düştü!', 'bad'); } else { this.calmT += dt; if (this.calmT > 9) { this.st = 'leave'; this.t = 8; this.dropPr(); G.hud.toast('KÖPEKLER', 'Sakin durdun, sürü seni kokladı ve uzaklaştı.', ''); } } }
      if (this.st === 'chase' && mv < 2 && R() < dt * 0.25) { this.st = 'sniff'; this.calmT = 4; }
      if (this.st === 'chase' && P.vehicle) { this.st = 'leave'; this.t = 6; }
      let any = false;
      for (const d of this.dogs) {
        const dx = pp.x - d.pos.x, dz = pp.z - d.pos.z, dist = Math.hypot(dx, dz);
        let tx = pp.x + Math.cos(G.t * 0.7 + d.off) * 2.6, tz = pp.z + Math.sin(G.t * 0.7 + d.off) * 2.6, sp = 0;
        if (this.st === 'come') sp = 4.2;
        else if (this.st === 'sniff') sp = 1.3;
        else if (this.st === 'chase') { tx = pp.x; tz = pp.z; sp = 7.0; }
        else if (this.st === 'friend') { tx = pp.x - Math.sin(P.yaw + d.off * 0.4) * (1.8 + d.off * 0.3); tz = pp.z - Math.cos(P.yaw + d.off * 0.4) * (1.8 + d.off * 0.3); sp = clamp(dist - 1.5, 0, 7.5); }
        else { tx = d.pos.x - dx; tz = d.pos.z - dz; sp = this.st === 'flee' ? 7 : 3; }
        const ex = tx - d.pos.x, ez = tz - d.pos.z, ed = Math.hypot(ex, ez);
        if (ed > 0.4 && sp > 0) { const want = Math.atan2(ex, ez); d.yaw += angD(d.yaw, want) * Math.min(1, dt * 6); const s = Math.min(sp, ed * 3); d.pos.x += Math.sin(d.yaw) * s * dt; d.pos.z += Math.cos(d.yaw) * s * dt; W.collideCircle(d.pos, 0.35, 0); d.v = s; } else { d.v = 0; d.yaw += angD(d.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 3); }
        if (this.st === 'friend' && P.vehicle) { d.pos.copy(P.vehicle.pos).add(new V(Math.cos(d.off) * 3, 0, Math.sin(d.off) * 3)); }
        // bacak animasyonu
        d.ph += dt * (2 + d.v * 3.2); const sw = Math.min(0.7, d.v * 0.14);
        d.legs[0].rotation.x = d.legs[3].rotation.x = Math.sin(d.ph) * sw; d.legs[1].rotation.x = d.legs[2].rotation.x = -Math.sin(d.ph) * sw;
        d.tail.rotation.z = Math.sin(G.t * (this.st === 'friend' ? 18 : 6) + d.off) * (this.st === 'friend' ? 0.7 : 0.25); d.tail.rotation.x = this.st === 'flee' ? 0.9 : 0;
        d.head.rotation.x = this.st === 'sniff' && d.v < 0.5 ? 0.45 + Math.sin(G.t * 4 + d.off) * 0.1 : 0;
        d.g.position.set(d.pos.x, Math.abs(Math.sin(d.ph)) * 0.02 * Math.min(1, d.v), d.pos.z); d.g.rotation.y = d.yaw;
        d.barkT -= dt; if (d.barkT <= 0 && (this.st === 'come' || this.st === 'chase' || (this.st === 'sniff' && R() < 0.3))) { d.barkT = this.st === 'chase' ? 0.5 + R() * 0.6 : 1.2 + R() * 2; SND.bark(d.pos); d.head.rotation.x = -0.25; }
        if (this.st === 'chase') { d.biteT -= dt; if (dist < 1.1 && d.biteT <= 0) { d.biteT = 1.1; P.hurt(4); G.audio.punch(P.pos, 0.4); SND.growl(d.pos); } }
        if (d.pos.distanceTo(pp) < 120) any = true;
      }
      if (this.pr) this.pr.pos = this.dogs[0].pos;
      if (!any) return false;
      if (this.t <= 0 && this.st !== 'leave' && this.st !== 'flee') { if (this.st === 'friend') G.hud.toast('KÖPEKLER', 'Dostların mahallelerine döndü.', ''); this.st = 'leave'; this.t = 8; this.dropPr(); }
      return this.t > 0 || this.st !== 'leave' && this.st !== 'flee';
    },
    end() { this.dropPr(); for (const d of this.dogs || []) root.remove(d.g); },
  };

  /* 10) ÇALAN ANKESÖRLÜ TELEFON → gizemli iş */
  EV.phone = {
    w: 1, cond: () => (!P.vehicle || P.vehicle.speed < 8) && !(G.airborne && G.airborne()),
    start() {
      const pp = ppos(); let best = null, bd = 75;
      for (const it of S.items) if (it.kind === 'phone') { const d = it.pos.distanceTo(pp); if (d < bd && d > 4) { bd = d; best = it; } }
      if (!best) return false;
      best.ringing = true; call = { it: best, t: 28 }; this.it = best; this.ringT = 0; this.mk = fakeMarker(best.pos, '#ffd84a');
      G.hud.toast('TELEFON ÇALIYOR', 'Yakındaki ankesörlü telefon çalıyor… Kim arıyor olabilir? (E ile aç)', '');
      return true;
    },
    update(dt) {
      const it = this.it; if (!it.ringing) { this.mk && this.mk.remove(); this.mk = null; return !!job; }
      call.t -= dt; this.ringT -= dt; if (this.ringT <= 0) { this.ringT = 2.6; SND.ring(it.pos); }
      it.obj.rotation.z = Math.sin(G.t * 60) * 0.004; if (it.obj.children[0]) { const lamp = it.obj.userData.lamp; if (lamp) lamp.material.color.setHex(Math.floor(G.t * 4) % 2 ? 0xff3030 : 0x331111); }
      if (call.t <= 0) { it.ringing = false; call = null; it.obj.rotation.z = 0; G.hud.toast('TELEFON', 'Telefon sustu. Bir daha çalar mı acaba?', ''); return false; }
      return true;
    },
    end() { this.mk && this.mk.remove(); if (this.it) { this.it.ringing = false; this.it.obj.rotation.z = 0; const l = this.it.obj.userData.lamp; if (l) l.material.color.setHex(0x331111); } },
  };
  // telefon işi (olaydan bağımsız sürer)
  let job = null;
  const envGeo = (() => { const p = parts(); p.box(0.3, 0.02, 0.2, 0, 0.02, 0, 0xd8c8a0).box(0.3, 0.005, 0.1, 0, 0.032, 0.05, 0xc8b890, { rx: 0.15 }); return p.build(); })();
  function startJob(J, it) {
    const pp = P.pos;
    const a = cands.filter((c) => { const d = Math.hypot(c.x - pp.x, c.z - pp.z); return d > 35 && d < 90; }), A = pick(a.length ? a : cands);
    const b = cands.filter((c) => { const d = Math.hypot(c.x - A.x, c.z - A.z); return d > 120 && d < 230; }), B = pick(b.length ? b : cands);
    const env = envGeo.clone(); env.position.set(A.x - A.nx * 0.6, 0, A.z - A.nz * 0.6); root.add(env);
    job = { J, st: 'pick', t: 120, env, A: new V(env.position.x, 0, env.position.z), B: new V(B.x, 0, B.z), mk: makeMarker(G, new V(env.position.x, 0, env.position.z), '#ffd84a', 1.4) };
    G.hud.mission && G.hud.mission('GİZEMLİ ARAMA', 'Zarfı al (sarı işaret).', job.t);
  }
  function jobUpdate(dt) {
    if (!job) return;
    if (G.missions && G.missions.active) { G.hud.toast('TELEFON İŞİ', 'Başka bir işe daldın, zarf işi yattı.', 'bad'); jobEnd(); return; }
    job.t -= dt; const pp = ppos();
    const T = job.J.to;
    if (T && job.st === 'drop' && !job.rcv && Math.hypot(pp.x - job.B.x, pp.z - job.B.z) < 70) {   // teslim alacak kişi işarette bekler
      const r = spawnPed(job.B.x + 0.8, job.B.z + 0.8, T.c); if (r) { job.rcv = r; r.ctrl = () => { const q = ppos(); r.yaw = Math.atan2(q.x - r.pos.x, q.z - r.pos.z); return { sp: 0, anim: 'Idle' }; }; }
    }
    G.hud.mission('GİZEMLİ ARAMA', job.st === 'pick' ? 'Zarfı al (sarı işaret).' : 'Zarfı teslim et (yeşil işaret). Polise görünme.', job.t);
    if (job.st === 'pick' && G.dwell(job.A, 2.2).ok) { job.st = 'drop'; root.remove(job.env); job.mk.remove(); job.mk = makeMarker(G, job.B, '#3bff7a', 1.8); G.audio.pickup && G.audio.pickup(); G.hud.toast('ZARF', 'Zarf elinde. İçinde ne var, bilmek istemiyorsun. Yeşil işarete götür.', ''); }
    else if (job.st === 'drop' && G.dwell(job.B, 2.2).ok) {
      G.money += job.J.pay; G.audio.money(); if (job.J.street) rep('street', job.J.street); if (job.J.hosp) rep('hosp', job.J.hosp);
      const r = job.rcv;
      if (r && !r.dead && G.peds.includes(r)) {   // alan kişi zarfı/paketi alıp uzaklaşır, gözden kaybolunca silinir
        G.hud.big('TESLİM EDİLDİ', `${T.name}: ${T.say} (${TL(job.J.pay)})`, 'good', 4.5);
        const a = Math.atan2(r.pos.x - pp.x, r.pos.z - pp.z), aw = new V(r.pos.x + Math.sin(a) * 60, 0, r.pos.z + Math.cos(a) * 60), t0 = G.t; let wait = 1.2;
        r.ctrl = (d2) => { if (wait > 0) { wait -= d2 || 0.016; return { sp: 0, anim: 'Idle' }; } r.yaw = Math.atan2(aw.x - r.pos.x, aw.z - r.pos.z); return { sp: 1.6, anim: 'Walk' }; };
        const iv = setInterval(() => { if (!G.peds.includes(r)) { clearInterval(iv); return; } if (r.pos.distanceTo(ppos()) > 32 || G.t - t0 > 60) { clearInterval(iv); killPed(r); } }, 500);
        job.rcv = null;
      } else G.hud.big('İŞ TAMAM', `Bir ses: "Aferin doktor." Banktaki zarfın altından ${TL(job.J.pay)} çıktı.`, 'good', 3.5);
      jobEnd(); return;
    }
    if (job.t <= 0) { G.hud.toast('TELEFON İŞİ', 'Süre doldu. Telefondaki ses bir daha aramayacak.', 'bad'); jobEnd(); }
  }
  function jobEnd() { if (!job) return; job.mk && job.mk.remove(); if (job.rcv) killPed(job.rcv); if (job.st === 'pick') root.remove(job.env); job = null; if (!(G.missions && G.missions.active)) G.hud.mission(null); }

  /* ---------------- olay yöneticisi ---------------- */
  let evT = 45, lastName = null;
  const eligible = () => G.started && !G.policeCalm && !((G.quietUntil || 0) > G.t) && !G.modal && !G.inside && !G.inHospital && !(G.missions && G.missions.active) && !P.dead && !P.craft && !G.clinicOpen && !job && G.t > 20;
  function startEvent(name) {
    const E = EV[name]; if (!E) return false;
    let ok = false; try { ok = E.start(); } catch (e) { console.error('surprise', name, e); ok = false; }
    if (ok) { S.ev = { name, E }; lastName = name; }
    return ok;
  }
  function endEvent() { const ev = S.ev; S.ev = null; if (!ev) return; try { ev.E.end(); } catch (e) { console.error(e); } evT = 70 + R() * 80; }
  S.trigger = (name) => { if (S.ev) endEvent(); return startEvent(name); };
  S.endEvent = endEvent;

  /* ---------------- güncelleme ---------------- */
  let visT = 0, newsT = 30;
  S.update = (dt) => {
    // görünürlük (kamera uzaklığı)
    visT -= dt;
    if (visT <= 0) {
      visT = 0.4; const cp = G.camera.position, far = G.inHospital ? 0 : 120;
      for (const it of S.items) { const v = it.obj.position.distanceTo(cp) < far; if (v !== it.vis) { it.vis = v; it.obj.visible = v; } }
      for (const f of figs) { const v = f.pos.distanceTo(cp) < (G.inHospital ? 0 : 60); if (v !== f.vis) { f.vis = v; f.h.root.visible = v; if (f.saz) f.saz.visible = v; if (f.cone) f.cone.visible = v; } }
      nz.visible = !G.inHospital;
      const h = hour(), wd = ((Math.floor(((G.clock || 0) + 1380) / 1440) % 7) + 7) % 7, want = h >= 7 && h < 15 && wd === 1;   // yalnız SALI
      if (want !== pazar.on) pazarSet(want);
      if (pazar.on) pazar.g.visible = pazar.center.distanceTo(cp) < 170 && !G.inHospital;
      if (G.audio.loopSample) { pazar.wl = pazar.wl || G.audio.loopSample('walla_crowd', 80); pazar.wl.set(pazar.on && !G.inHospital ? 0.17 : 0, pazar.center); }
    }
    for (const f of figs) if (f.vis && !f.seated) f.h.update(dt);
    // sahne canlandırma
    for (const b of boats) { b.position.y = Math.sin(G.t * 0.9 + b.position.x) * 0.08; b.rotation.z = Math.sin(G.t * 0.7 + b.position.x) * 0.025; b.rotation.x = Math.sin(G.t * 0.55) * 0.015; if (b.visible && R() < dt * 3) G.fx.smoke(new V(b.position.x + 0.6, 1.2, b.position.z - 0.55), 0, true); }
    for (const it of S.items) {
      if (it.shake > 0) { it.shake -= dt; it.obj.rotation.z = Math.sin(it.shake * 50) * it.shake * 0.08; if (it.shake <= 0) it.obj.rotation.z = 0; }
      if (it.kind === 'busk' && it.vis) {
        it.playT -= dt; const d = it.pos.distanceTo(P.pos);
        if (it.playT <= 0 && d < 22) { it.playT = 3.3; SND.saz(it.pos, 16, (it.tipped || 0) > G.t ? 1.3 : 0.45); }
        if (it.fig.saz) it.fig.saz.rotation.y = Math.sin(G.t * 6) * 0.05;
      }
      if (it.kind === 'ice' && it.fig) {
        const f = it.fig, base = f.pos.clone().add(new V(0.35, 1.6, 0.55).applyAxisAngle(new V(0, 1, 0), it.c.ry));
        if (it.tease > 0) { it.teaseT -= dt; if (it.teaseT <= 0) { it.tease = 0; say(f.pos, '"Hadi abi, almıyor musun?"', 2); } }
        it.yank = Math.max(0, (it.yank || 0) - dt * 2.2);
        const reach = it.tease > 0 ? 0.6 - it.yank * 0.9 : 0, flip = it.yank > 0.2 ? Math.PI * it.yank : 0;
        f.cone.position.copy(base).add(new V(0, -it.yank * 0.3 + Math.sin(G.t * 2) * 0.03, reach).applyAxisAngle(new V(0, 1, 0), it.c.ry)); f.cone.rotation.set(flip, it.c.ry, 0);
      }
      if (it.wash) { const w = it.wash; w.t -= dt; for (let k = 0; k < 3; k++) G.fx.emitN({ x: w.v.pos.x + (R() - 0.5) * 3, y: 0.4 + R() * 1.2, z: w.v.pos.z + (R() - 0.5) * 4, vx: (R() - 0.5), vy: R() * 0.6, vz: (R() - 0.5), max: 1.4, size: 0.35, grow: 0.5, r: 0.9, g: 0.92, b: 0.95, a: 0.7, drag: 1.5 }); if (w.t <= 0) it.wash = null; }
    }
    if (pazar.on && pazar.g.visible) for (const s of pazar.stalls) if (s.fig) { if (s.fig.pos.distanceTo(P.pos) < 40) { s.fig.h.update(dt); if (R() < dt * 0.06) say(s.fig.pos, '"' + s.pr[2] + '"', 2.6); } }
    // pazar tezgâhları istemi
    if (pazar.on && !P.vehicle) {
      let st = null; for (const s of pazar.stalls) if (s.pos.distanceTo(P.pos) < 1.9) { st = s; break; }
      if (st && !extraPrompts.includes(pazar.pr)) { pazar.pr = { pos: st.pos, r: 1.9, text: `<b>E</b> ${st.pr[0].toLowerCase()} al · ₺15`, act: () => { if (!pay(15, 'PAZAR')) return; heal(15); say(st.fig.pos, pick(['"Al abla, bir tane de benden!"', '"Afiyet olsun doktor bey!"', '"Hepsi bal gibi, seç seç al!"']), 2.4); G.hud.toast('SEMT PAZARI', `Bir file ${st.pr[0].toLowerCase()} aldın. Pazarcı bir tane de hediye attı. +15 can`, 'good'); } }; extraPrompts.push(pazar.pr); }
      else if (!st && pazar.pr) { const i = extraPrompts.indexOf(pazar.pr); if (i >= 0) extraPrompts.splice(i, 1); pazar.pr = null; }
    } else if (pazar.pr) { const i = extraPrompts.indexOf(pazar.pr); if (i >= 0) extraPrompts.splice(i, 1); pazar.pr = null; }

    interact(dt);
    pigUpdate(dt);
    nzUpdate();
    bubUpdate(dt);
    jobUpdate(dt);
    if (cardT > 0) { cardT -= dt; if (cardT <= 0) cardEl.style.display = 'none'; }
    newsT -= dt; if (newsT <= 0) { newsT = 40; makeHeadline(); }
    // olaylar
    if (S.ev) {
      let alive = false; try { alive = S.ev.E.update(dt); } catch (e) { console.error('surprise', S.ev.name, e); alive = false; }
      if (!alive) endEvent();
    } else if (eligible()) {
      evT -= dt;
      if (evT <= 0) {
        const names = Object.keys(EV).filter((n) => n !== lastName && (!EV[n].cond || EV[n].cond()));
        let name = S.nextEvent && names.includes(S.nextEvent) ? S.nextEvent : null; S.nextEvent = null;
        if (!name && names.length) { let tot = 0; for (const n of names) tot += EV[n].w; let r = R() * tot; for (const n of names) { r -= EV[n].w; if (r <= 0) { name = n; break; } } }
        if (!name || !startEvent(name)) evT = 8;
      }
    }
  };
  S.stats = () => ({ items: S.items.length, byKind: Object.fromEntries(Object.entries(spotsByKind).map(([k, v]) => [k, v.length])), nazar: nzPos.length, pazar: pazar.stalls.length, boats: boats.length });
  return S;
}
