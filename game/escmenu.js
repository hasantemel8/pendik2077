// ESC duraklatma menüsü: oyunu durdurur; grafik kalitesi, parlaklık, ses, fare hassasiyeti, görüş alanı, yağmur ayarları.
// Ayarlar localStorage 'pendik.settings' içinde saklanır.
const KEY = 'pendik.settings';

export function createEscMenu(G) {
  const S = Object.assign({ sens: 1, fovAdd: 0, bright: 1, vol: 1, rain: 1, invertY: false, vo: true }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  G.settings = S;
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));
  const applyAll = () => {
    G.audio.setVolume && G.audio.setVolume(S.vol);
    G.vo && G.vo.setVolume();
  };
  { let rd = G.rainDensity ?? 1; Object.defineProperty(G, 'rainDensity', { configurable: true, get: () => rd * S.rain, set: (v) => { rd = v; } }); }
  applyAll();

  const el = document.createElement('div'); el.id = 'escMenu';
  el.style.cssText = 'position:fixed;inset:0;z-index:70;display:none;align-items:center;justify-content:center;background:rgba(6,8,12,.62);backdrop-filter:blur(3px);font:500 15px Rajdhani,Arial,sans-serif;color:#f1f1f1';
  document.body.appendChild(el);
  let tab = 'oyun', isOpen = false;
  (G.modalWho || (G.modalWho = [])).push(() => isOpen);
  const slider = (k, label, min, max, step, fmt) => `<label style="display:flex;align-items:center;gap:12px;margin:10px 0"><span style="width:170px">${label}</span>
    <input data-k="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${S[k]}" style="flex:1;accent-color:#e30a17"><span data-v="${k}" style="width:56px;text-align:right">${fmt(S[k])}</span></label>`;
  const FMT = { sens: (v) => '×' + (+v).toFixed(2), fovAdd: (v) => (v > 0 ? '+' : '') + v + '°', bright: (v) => Math.round(v * 100) + '%', vol: (v) => Math.round(v * 100) + '%', rain: (v) => Math.round(v * 100) + '%' };
  function render() {
    const q = G.perf ? G.perf.key : 'orta';
    const btn = (id, t) => `<div data-tab="${id}" style="padding:8px 14px;cursor:pointer;border-bottom:3px solid ${tab === id ? '#e30a17' : 'transparent'};opacity:${tab === id ? 1 : 0.65}">${t}</div>`;
    let body = '';
    if (tab === 'oyun') body = `
      <div data-act="resume" class="em-b">▶ Oyuna dön</div>
      <div data-act="pov" class="em-b">Kamera: ${G.pov ? 'Birinci şahıs (POV)' : 'Üçüncü şahıs'} — değiştir (V)</div>
      <div data-act="map" class="em-b">Haritayı aç (M)</div>
      <div data-act="restart" class="em-b" style="color:#ff8a8a">Hikâyeyi baştan başlat</div>`;
    else if (tab === 'grafik') body = `
      <div style="margin:6px 0 4px;opacity:.75">Kalite ön ayarı</div>
      <div style="display:flex;gap:8px">${[['cokdusuk', 'Çok Düşük'], ['dusuk', 'Düşük'], ['orta', 'Orta'], ['yuksek', 'Yüksek']].map(([k, n]) => `<div data-q="${k}" class="em-b" style="flex:1;text-align:center;${q === k ? 'border-color:#e30a17;background:#3a1418' : ''}">${n}</div>`).join('')}</div>
      ${slider('bright', 'Parlaklık', 0.6, 1.6, 0.05, FMT.bright)}
      ${slider('fovAdd', 'Görüş alanı (FOV)', -10, 20, 1, FMT.fovAdd)}
      ${slider('rain', 'Yağmur yoğunluğu', 0, 1, 0.05, FMT.rain)}
      <div style="opacity:.6;font-size:13px">Çok Düşük: zayıf/donan bilgisayarlar için (yarım çözünürlük, kısa görüş, az kalabalık). Düşük: gölge ve bloom kapalı. O tuşu: FPS göstergesi.</div>`;
    else if (tab === 'ses') body = `${slider('vol', 'Ana ses', 0, 1.5, 0.05, FMT.vol)}
      <div data-act="vo" class="em-b">Anlatıcı ve karakter sesleri: ${S.vo !== false ? 'açık' : 'kapalı'}</div>
      <div style="opacity:.6;font-size:13px">Anlatıcı ve telefon aramaları (Sedat, Kartal, Ece) yalnızca önemli anlarda konuşur.</div>`;
    else if (tab === 'kontrol') body = `${slider('sens', 'Fare hassasiyeti', 0.3, 2.5, 0.05, FMT.sens)}
      <label style="display:flex;gap:10px;margin:10px 0;cursor:pointer"><input data-inv type="checkbox" ${S.invertY ? 'checked' : ''}> Fare dikey eksenini ters çevir</label>
      <div style="columns:2;font-size:13px;opacity:.85;line-height:1.55;margin-top:8px">
      <b>W A S D</b> yürü / sür<br><b>Shift</b> koş<br><b>Space</b> zıpla / el freni<br><b>F</b> araca / taşıta bin-in<br><b>E</b> etkileşim<br><b>Sol tık</b> ateş / yumruk<br><b>Sağ tık</b> nişan<br><b>Orta tık</b> silah ↔ yumruk<br><b>R</b> şarjör<br><b>T</b> teslim ol<br><b>V</b> POV<br><b>M</b> harita<br><b>Q</b> radyo<br><b>H</b> korna · <b>G</b> siren<br><b>J</b> telefonu aç<br><b>K / L</b> telsiz çağrısı kabul / ret<br><b>Helikopter:</b> Space/C irtifa<br><b>F-16:</b> Space/C gaz, S burun yukarı</div>`;
    el.innerHTML = `<style>#escMenu .em-b{padding:10px 14px;margin:8px 0;border:1px solid #3a3d44;border-radius:6px;background:#1e2126;cursor:pointer}#escMenu .em-b:hover{background:#2a2e35}</style>
      <div style="width:min(600px,92vw);background:#15171b;border:1px solid #33363c;border-top:4px solid #e30a17;border-radius:8px;padding:16px 20px 18px;box-shadow:0 20px 70px rgba(0,0,0,.7)">
      <div style="display:flex;align-items:baseline;justify-content:space-between"><div style="font:700 22px Arial;letter-spacing:.06em">DURAKLATILDI</div><div style="opacity:.55;font-size:13px">Esc: devam</div></div>
      <div style="display:flex;gap:4px;margin:10px 0 6px;border-bottom:1px solid #2c2f35">${btn('oyun', 'Oyun')}${btn('grafik', 'Görüntü')}${btn('ses', 'Ses')}${btn('kontrol', 'Kontroller')}</div>
      ${body}</div>`;
    el.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { tab = b.dataset.tab; render(); });
    el.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => { G.perf && G.perf.apply(b.dataset.q); render(); });
    el.querySelectorAll('input[data-k]').forEach((r) => r.oninput = () => { S[r.dataset.k] = +r.value; el.querySelector(`[data-v="${r.dataset.k}"]`).textContent = FMT[r.dataset.k](+r.value); applyAll(); save(); });
    const inv = el.querySelector('[data-inv]'); if (inv) inv.onchange = () => { S.invertY = inv.checked; save(); };
    el.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'resume') close();
      else if (a === 'pov') { G.pov = !G.pov; render(); }
      else if (a === 'vo') { S.vo = S.vo === false; if (!S.vo && G.vo) G.vo.stop(0); save(); render(); }
      else if (a === 'map') { close(); G.mapOpen = true; G.hud.toggleMap(true); }
      else if (a === 'restart') { if (confirm('Hikâye ilerlemen silinecek. Emin misin?')) location.href = location.pathname + '?story=reset'; }
    });
  }
  function open() {
    if (isOpen || !G.started || G.modal || G.player.dead) return;
    isOpen = true; G.modal = true; G.paused = true; render(); el.style.display = 'flex';
    document.exitPointerLock?.(); G.input.clearKeys && G.input.clearKeys();
  }
  function close() {
    if (!isOpen) return; isOpen = false; el.style.display = 'none'; G.modal = false; G.paused = false;
    try { G.renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); } catch (e) {}
  }
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || e.repeat) return;
    if (isOpen) { close(); e.stopImmediatePropagation(); return; }
    if (G.mapOpen) return;
    if (!document.pointerLockElement) open();
  }, true);
  // kilitliyken Esc tuşu sayfaya gelmez, yalnızca fare kilidi düşer: oyun bunu kendisi istemediyse menüyü aç
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) return;
    setTimeout(() => { if (!document.pointerLockElement && !G.modal && G.started && !G.mapOpen && document.hasFocus()) open(); }, 60);
  });
  return { open, close, get isOpen() { return isOpen; }, S };
}
