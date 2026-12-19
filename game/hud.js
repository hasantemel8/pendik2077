// HUD: yıldızlar, para, can, mini harita, bildirimler, görev paneli, büyük yazılar.
import { XS, ZS, hW, SEA } from './world.js';

export function createHUD(G) {
  const $ = (id) => document.getElementById(id);
  const el = { hud: $('hud'), stars: $('stars'), money: $('money'), weapon: $('weapon'), zone: $('zone'), clock: $('clock'), hp: $('hp'), ar: $('ar'),
    mm: $('minimap'), speedo: $('speedo'), kmh: $('kmh'), carhp: document.querySelector('#carhp i'), mission: $('mission'), mtitle: $('mtitle'), mtext: $('mtext'),
    mtimer: $('mtimer'), prompt: $('prompt'), toasts: $('toasts'), radio: $('radio'), cross: $('cross'), big: $('big'), mapview: $('mapview'), bigmap: $('bigmap') };
  // sağ üst sütun (para, borç, bölüm, itibar, bölge…) farklı modüllerden geliyor ve yüksekliği değişiyor:
  // duyuruları ve öldürme akışını her zaman o sütunun ALTINA diz, üst üste binmesin
  const SKIP = new Set(['toasts', 'kfeed', 'kstreak', 'lowhp', 'molwarn']);
  setInterval(() => {
    const W = innerWidth; let bottom = 110;
    for (const n of document.querySelectorAll('body > *, #hud > *, #topright')) {
      if (SKIP.has(n.id) || n === el.toasts || !n.offsetParent && getComputedStyle(n).position !== 'fixed') continue;
      const r = n.getBoundingClientRect();
      if (!r.width || !r.height || r.height > 260 || r.top > 300 || r.right < W - 40 || r.left < W * 0.55) continue;
      bottom = Math.max(bottom, r.bottom);
    }
    const top = Math.round(bottom + 12);
    if (el.toasts && el.toasts._top !== top) { el.toasts._top = top; el.toasts.style.top = top + 'px'; }
    const kf = document.getElementById('kfeed');
    if (kf && el.toasts) { const tb = el.toasts.getBoundingClientRect(); kf.style.top = Math.round(Math.max(top, tb.height ? tb.bottom + 8 : top)) + 'px'; }
  }, 250);
  const mctx = el.mm.getContext('2d'), bctx = el.bigmap.getContext('2d');
  let shownMoney = 0, bigT = 0, radioT = 0, flashT = 0;
  // statik harita katmanı (1px = 1m/ölçek)
  const MAP = document.createElement('canvas'); MAP.width = MAP.height = 2048;
  const MS = 2048 / 2400, MO = 1220;          // dünya [-1220,1180] -> [0,2048]: kuzeydeki tepeler (hills.js) ve güneydeki pist de görünsün
  // büyük harita görünümü (waypoint.js tekerlekle yakınlaştırır); G.mapLayer: sonradan kurulan modüller statik haritaya çizer
  G.mapCfg = { MS, MO, BIG: { size: 900, cx: 80, cz: -250, scale: 0.55 } };
  // MAPN: yazısız kopya (küçük harita oyuncuyla döner; basılı yazılar ters okunmasın diye yazılar MAPT listesine alınıp her karede düz çizilir)
  const MAPN = document.createElement('canvas'); MAPN.width = MAPN.height = 2048; const MAPT = [];
  const mctxA = MAP.getContext('2d'), mctxN = MAPN.getContext('2d');
  const mapCtx = new Proxy(mctxA, {
    get(t, k) {
      const v = t[k]; if (typeof v !== 'function') return v;
      if (k === 'fillText' || k === 'strokeText') return (txt, x, y, mw) => {
        const m = t.getTransform(), p = m.transformPoint(new DOMPoint(x, y));
        MAPT.push({ k, txt, x: p.x, y: p.y, a: Math.atan2(m.b, m.a), s: Math.hypot(m.a, m.b), font: t.font, fs: t.fillStyle, ss: t.strokeStyle, lw: t.lineWidth, al: t.textAlign, bl: t.textBaseline });
        return mw === undefined ? t[k](txt, x, y) : t[k](txt, x, y, mw); };
      if (k === 'measureText' || k === 'getTransform' || k === 'getImageData' || k === 'isPointInPath') return v.bind(t);
      return (...a) => { mctxN[k](...a); return v.apply(t, a); };
    },
    set(t, k, v) { t[k] = v; mctxN[k] = v; return true; },
  });
  G.mapLayer = (fn) => fn(mapCtx, MS, MO);
  {
    const g = mapCtx;
    g.fillStyle = '#2c302b'; g.fillRect(0, 0, 2048, 2048);   // zemin: tepelerin yeşiline yumuşak geçen sade gri-yeşil (desen yok)
    g.fillStyle = '#30332f'; g.fillRect((-372 + MO) * MS, (-372 + MO) * MS, 744 * MS, 760 * MS);   // şehir alanı hafif açık
    g.fillStyle = '#16303f'; g.fillRect(0, (SEA + MO) * MS, 2048, 2048);
    for (const b of G.world.colliders) { if (b.tag === 'pole' || b.tag === 'sea' || b.tag === 'barrier' || b.tag === 'bound') continue;
      if (b.x1 - b.x0 < 3 && b.z1 - b.z0 < 3) continue;   // ağaç/küçük eşya: haritada benek yapmasın
      const out = b.x1 < -380 || b.x0 > 380 || b.z1 < -385;   // şehir dışındaki dağınık yapılar: zemine yakın, silik
      g.fillStyle = b.tag === 'hosp' ? '#6b2a2c' : b.tag === 'mosque' ? '#3a4a36' : out ? '#353a34' : '#3e4044'; g.fillRect((b.x0 + MO) * MS, (b.z0 + MO) * MS, (b.x1 - b.x0) * MS, (b.z1 - b.z0) * MS); }
    g.strokeStyle = '#5a5d62';
    for (const e of G.world.edges) { const A = G.world.nodes[e.a], B = G.world.nodes[e.b]; g.lineWidth = e.w * MS; g.strokeStyle = e.w >= 30 ? '#8c7a46' : '#5a5d62';
      g.beginPath(); g.moveTo((A.x + MO) * MS, (A.z + MO) * MS); g.lineTo((B.x + MO) * MS, (B.z + MO) * MS); g.stroke(); }
    // çapraz caddeler + kıvrımlı çarşı sokakları
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const xr of G.world.XROADS || []) { g.lineWidth = xr.w * MS; g.strokeStyle = '#5f6267'; g.beginPath(); xr.poly.forEach((p, k) => (k ? g.lineTo : g.moveTo).call(g, (p.x + MO) * MS, (p.z + MO) * MS)); g.stroke(); }
    g.lineCap = 'butt';
    // havacılık: dolgu yol, pist, F-16 ve helikopter alanı, hastane çatı pisti
    { const SZ = SEA; const R = [100, 1100, SZ + 210, SZ + 256];
      g.fillStyle = '#4a4d52'; g.fillRect((150 + MO) * MS, (SZ + 109 + MO) * MS, 16 * MS, 102 * MS);
      g.fillStyle = '#3c3f44'; g.fillRect((R[0] + MO) * MS, (R[2] + MO) * MS, (R[1] - R[0]) * MS, (R[3] - R[2]) * MS);
      g.strokeStyle = '#d8d8d8'; g.lineWidth = 1; g.setLineDash([6, 5]); g.beginPath(); g.moveTo((R[0] + 20 + MO) * MS, ((R[2] + R[3]) / 2 + MO) * MS); g.lineTo((R[1] - 20 + MO) * MS, ((R[2] + R[3]) / 2 + MO) * MS); g.stroke(); g.setLineDash([]);
      g.textAlign = 'center'; g.font = 'bold 12px Rajdhani, sans-serif'; g.fillStyle = '#9fd0ff';
      g.fillText('✈ ASKERİ PİST · F-16', (240 + MO) * MS, (R[2] - 6 + MO) * MS);
      g.fillText('🚁 POLİS HELİKOPTERİ', (300 + MO) * MS, (R[3] + 14 + MO) * MS);
      g.fillStyle = '#ffd84a'; g.font = '10px Rajdhani, sans-serif'; g.fillText('DOLGU YOL ↓', (158 + MO) * MS, (SZ + 100 + MO) * MS);
      const hp = G.world.H && G.world.H.helipad; if (hp) { g.strokeStyle = '#ff6b6b'; g.lineWidth = 2; g.beginPath(); g.arc((hp.x + MO) * MS, (hp.z + MO) * MS, 6, 0, 7); g.stroke(); g.fillStyle = '#ff6b6b'; g.font = 'bold 9px Arial'; g.fillText('H', (hp.x + MO) * MS, (hp.z + MO) * MS + 3); }
      g.textAlign = 'left'; }
    g.fillStyle = '#e30a17'; g.font = 'bold 26px Arial, sans-serif'; g.fillText('+', (60 + MO) * MS, (-40 + MO) * MS);
    // hastane girişleri: ACİL kapısı (güney cephe, ambulans rampası tarafı) ve ana lobi girişi — kalın ok + etiket
    { const HH = G.world.H || {}, ent = (p, label, col) => { if (!p) return; const x = (p.x + MO) * MS, y = (p.z + MO) * MS;
        g.fillStyle = col; g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x - 7, y + 9); g.lineTo(x + 7, y + 9); g.fill();   // binaya doğru ok (yukarı = kuzey)
        g.fillRect(x - 2, y + 8, 4, 9);
        g.font = 'bold 10px Arial, sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.strokeText(label, x, y + 28); g.fillText(label, x, y + 28); };
      ent(HH.acilDoor, 'ACİL GİRİŞİ (güney cephe)', '#ff3b3b'); ent(HH.main, 'ANA GİRİŞ · LOBİ', '#7fd1ff'); g.textAlign = 'left'; }
    // gerçek yer adları
    g.textAlign = 'center'; g.font = 'bold 11px Rajdhani, sans-serif';
    g.fillStyle = '#ff6b6b'; g.fillText('MARVARD ACİL', (0 + MO) * MS, (-62 + MO) * MS);
    for (const L of G.world.LANDMARKS || []) { g.fillStyle = L.kind === 'metro' ? '#ff4d6d' : L.kind === 'park' ? '#5fd38a' : '#ffd84a'; g.fillText(L.name, (L.x + MO) * MS, (L.z + MO) * MS + (L.kind === 'metro' ? -6 : 4)); }
    g.font = '10px Rajdhani, sans-serif'; g.fillStyle = '#b4b7bb';
    for (const [n, z] of [['ANKARA CD.', -360], ['HUKUKÇULAR CD.', -240], ['KUZEY SK.', -120], ['ZÜMRÜT CD.', 0], ['D-100 KARAYOLU', 120], ['TEVFİK İLERİ CD.', 240], ['SAHİL BULVARI', 360]]) g.fillText(n, (-300 + MO) * MS, (z + MO) * MS + 3);
    g.save(); g.translate((-120 + MO) * MS + 3, (60 + MO) * MS); g.rotate(-Math.PI / 2); g.fillText('MUHSİN YAZICIOĞLU CD.', 0, 0); g.restore();
    g.save(); g.translate((0 + MO) * MS + 3, (-260 + MO) * MS); g.rotate(-Math.PI / 2); g.fillText('MİMAR SİNAN CD.', 0, 0); g.restore();
    g.font = 'bold 13px Rajdhani, sans-serif'; g.fillStyle = 'rgba(235,235,235,0.35)';
    for (const [n, x, z] of [['FEVZİ ÇAKMAK', 60, -150], ['ESENLER', 240, -60], ['KAYNARCA', -240, 180], ['GÖZDAĞI', -240, -300], ['GÜLLÜ BAĞLAR', 240, -300], ['PENDİK MERKEZ', 180, 180], ['PENDİK ÇARŞI', 180, 300], ['BATI MAH.', -180, 300]]) g.fillText(n, (x + MO) * MS, (z + MO) * MS);
    g.textAlign = 'left';
  }
  const blip = (g, x, y, c, r = 4, shape = 'c') => { g.fillStyle = c; g.beginPath(); if (shape === 's') g.rect(x - r, y - r, r * 2, r * 2); else g.arc(x, y, r, 0, 7); g.fill(); };
  const gunIcon = (g, x, y, k, c) => { g.fillStyle = c; g.fillRect(x - 5 * k, y - 2.5 * k, 10 * k, 3.5 * k); g.fillRect(x - 5 * k, y - 2.5 * k, 3.5 * k, 7 * k); };
  function drawMap(g, size, cx, cz, scale, rot, big) {
    g.save(); g.clearRect(0, 0, size, size);
    if (!big) { g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, 7); g.clip(); }
    g.translate(size / 2, size / 2); if (!big) g.rotate(-rot);
    g.scale(scale, scale); g.translate(-(cx + MO) * MS, -(cz + MO) * MS);
    g.drawImage(big ? MAP : MAPN, 0, 0);
    if (!big) {   // yazılar: haritanın üstünde, okuma yönü hep ekrana göre düz
      const R = size / 2 / scale + 60, ox = (cx + MO) * MS, oz = (cz + MO) * MS;
      for (const T of MAPT) { if (Math.abs(T.x - ox) > R || Math.abs(T.y - oz) > R) continue;
        g.save(); g.translate(T.x, T.y); let a = 0; if (Math.abs(T.a) > 0.05) { a = T.a - rot; a = Math.atan2(Math.sin(a), Math.cos(a)); if (a > Math.PI / 2 + 0.01 || a < -Math.PI / 2 - 0.01) a += Math.PI; }   // yatay yazılar ekranda hep yatay, cadde adları cadde yönünde
        g.rotate(a + rot); g.scale(T.s * 0.72, T.s * 0.72);   // küçük haritada yazı biraz küçük: kenarda kesilmesin g.font = T.font; g.textAlign = T.al; g.textBaseline = T.bl;
        if (T.k === 'strokeText') { g.strokeStyle = T.ss; g.lineWidth = T.lw; g.strokeText(T.txt, 0, 0); } else { g.fillStyle = T.fs; g.fillText(T.txt, 0, 0); }
        g.restore(); }
    }
    const W = (x) => (x + MO) * MS;
    const k = 1 / scale;
    // görev işaretleri
    for (const s of G.weaponSpots || []) if (big || true) gunIcon(g, W(s.x), W(s.z), k * (big ? 1 : 1.2), s.respawn > 0 ? '#7a5a30' : '#ff9a1a');
    for (const s of (G.shops && G.shops.list) || []) if (s.T.gun) blip(g, W((s.x0 + s.x1) / 2), W(s.z1), '#ff3b3b', 5 * k, 's');
    // görev etiketleri: haritada "GÖREV" yazısı (küçük haritada dönmeden okunur)
    const tag = (x, y, txt, c) => { g.save(); g.translate(x, y); if (!big) g.rotate(rot); g.scale(k, k); g.font = `bold ${big ? 13 : 15}px Rajdhani, Arial, sans-serif`; g.textAlign = 'center';
      const w = g.measureText(txt).width + 10; g.fillStyle = 'rgba(10,10,12,0.82)'; g.fillRect(-w / 2, -27, w, 17); g.strokeStyle = c; g.lineWidth = 1.5; g.strokeRect(-w / 2, -27, w, 17);
      g.fillStyle = c; g.fillText(txt, 0, -14); g.restore(); };
    let tagged = false;
    for (const m of G.markers) { blip(g, W(m.pos.x), W(m.pos.z), m.color || '#ffd84a', (m.big ? 7 : 5) * k * (big ? 1 : 1.2), 's');
      const isM = m.mission || /^BÖLÜM/.test(m.label || ''); if (isM) { tag(W(m.pos.x), W(m.pos.z), m.label && /^BÖLÜM/.test(m.label) ? `GÖREV · ${m.label}` : 'GÖREV', m.color || '#ffd84a'); if (G.target && m.pos.distanceTo(G.target) < 3) tagged = true; } }
    if (G.target && G.missions && G.missions.active && !tagged) tag(W(G.target.x), W(G.target.z), 'GÖREV', '#ffd84a');
    if (G.waypoint) G.waypoint.drawMap(g, W, k, big);
    if (G.target) blip(g, W(G.target.x), W(G.target.z), '#ffd84a', 7 * k);
    for (const v of G.vehicles) if (v.kind === 'police' && v.hp > 0 && (v.sirenOn || big)) blip(g, W(v.pos.x), W(v.pos.z), (Math.floor(G.t * 4) % 2) ? '#3a8cff' : '#ff3355', 3.5 * k);
    for (const p of G.peds) if (p.dead && p.reviveable) blip(g, W(p.pos.x), W(p.pos.z), '#3bff7a', 2.5 * k);
    if (G.chaseTarget) {   // kovalanan araç: her şeyin üstünde, nabız gibi atan halka + ad etiketi (sahildeki simgeler örtmesin)
      const x = W(G.chaseTarget.pos.x), y = W(G.chaseTarget.pos.z), ph = (G.t * 1.6) % 1, s = big ? 1 : 1.25;
      g.strokeStyle = `rgba(255,40,40,${1 - ph})`; g.lineWidth = 2.5 * k; g.beginPath(); g.arc(x, y, (8 + ph * 16) * k * s, 0, 7); g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 8.5 * k * s, 0, 7); g.fill();
      blip(g, x, y, '#e30a17', 6.5 * k * s);
      tag(x, y - 6 * k, G.chaseLabel || 'KAÇAN', '#ff3b3b');
    }
    // oyuncu oku
    const cr = G.player.craft, pp = cr ? cr.pos : G.player.vehicle ? G.player.vehicle.pos : G.player.pos, py = cr ? cr.yaw : G.player.vehicle ? G.player.vehicle.yaw : G.player.yaw;
    g.save(); g.translate(W(pp.x), W(pp.z)); g.rotate(-py + Math.PI); g.scale(k, k);
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath(); g.fill(); g.restore();
    g.restore();
    // ACİL simgesi: her zaman mini haritada; uzaktaysa kenara yapışır ve yönü gösterir
    { const ad = G.world && G.world.H && G.world.H.acilDoor;
      if (!big && ad) { const dx = ad.x - cx, dz = ad.z - cz, a = Math.atan2(dz, dx) - rot, rr = Math.min(size / 2 - 20, Math.hypot(dx, dz) * MS * scale), x = size / 2 + Math.cos(a) * rr, y = size / 2 + Math.sin(a) * rr, far = rr >= size / 2 - 20;
        g.save(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - 10, y - 10, 20, 20, 5); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.roundRect(x - 8.5, y - 8.5, 17, 17, 4); g.fill();
        g.fillStyle = '#fff'; g.fillRect(x - 2, y - 6, 4, 12); g.fillRect(x - 6, y - 2, 12, 4);
        g.font = 'bold 10px Rajdhani, Arial, sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.8)'; const lb = far ? `ACİL ${Math.round(Math.hypot(dx, dz))} m` : 'ACİL'; const lx = far ? x - Math.cos(a) * 30 : x, ly = far ? y - Math.sin(a) * 22 + 4 : y + 21; g.strokeText(lb, lx, ly); g.fillStyle = '#ff6b6b'; g.fillText(lb, lx, ly); g.textAlign = 'left'; g.restore(); } }
    // hedef yön oku (mini harita dışındaysa)
    if (!big && G.target) {
      const dx = G.target.x - cx, dz = G.target.z - cz, d = Math.hypot(dx, dz);
      if (d * MS * scale > size / 2 - 10) {
        const a = Math.atan2(dz, dx) - rot; const r = size / 2 - 10;
        blip(g, size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r, '#ffd84a', 6);
      }
    }
  }
  const H = {
    show() { el.hud.classList.remove('hidden'); },
    toast(title, text, cls = '') {
      const html = `<b>${title}</b>${text}`;
      // aynı uyarı zaten ekrandaysa yenisini yığma: var olanın süresini uzat (ör. boş şarjörde her tetikte "Mermi bitti")
      for (const o of el.toasts.children) if (o._html === html) { clearTimeout(o._tm); o._tm = setTimeout(() => o.remove(), 6000); if (o !== el.toasts.firstChild) el.toasts.prepend(o); return; }
      const d = document.createElement('div'); d.className = 'toast ' + cls; d.innerHTML = html; d._html = html;
      el.toasts.prepend(d); d._tm = setTimeout(() => d.remove(), 6000);
      while (el.toasts.children.length > 4) el.toasts.lastChild.remove();
    },
    prompt(html) { H._prompt = html || null; if (html) { el.prompt.innerHTML = html; el.prompt.classList.remove('hidden'); } else el.prompt.classList.add('hidden'); },
    mission(title, text, timer) {
      if (!title) { el.mission.classList.add('hidden'); return; }
      el.mission.classList.remove('hidden'); el.mtitle.textContent = title; el.mtext.textContent = text || '';
      el.mtimer.textContent = timer != null ? `${Math.floor(timer / 60)}:${String(Math.floor(timer % 60)).padStart(2, '0')}` : '';
    },
    big(text, sub = '', cls = 'good', dur = 3) { el.big.className = cls; el.big.innerHTML = `${text}<small>${sub}</small>`; bigT = dur; },
    radio(name) { el.radio.textContent = '📻 ' + name; el.radio.classList.remove('hidden'); radioT = 2.5; },
    weapon() { const P = G.player, w = G.WEAPONS[P.weapon]; const m = w.magSize ? (P.mag && P.mag[w.id] != null ? P.mag[w.id] : Math.min(w.magSize, P[w.ammo] || 0)) : null; el.weapon.textContent = w.name + (w.ammo ? (m != null ? ` · ${m} / ${Math.max(0, (P[w.ammo] || 0) - m)}` : ` · ${P[w.ammo]}`) : '') + (P.reloadT > 0 ? ' · DOLDURULUYOR…' : ''); },
    // şarjör değiştirme göstergesi: nişangâhın altında dolan çubuk + yazı; k=-2 "mermi yok" uyarısı, -1 gizle
    reloadBar(k) {
      let r = el.rel; if (!r) { r = el.rel = document.createElement('div'); r.id = 'reloadbar'; r.innerHTML = '<span>ŞARJÖR DEĞİŞİYOR</span><i><b></b></i>'; document.body.appendChild(r); r._b = r.querySelector('b'); r._s = r.querySelector('span'); }
      if (k === -2) { r._s.textContent = 'MERMİ YOK'; r.className = 'on empty'; r._b.style.width = '0%'; clearTimeout(r._t); r._t = setTimeout(() => { r.className = ''; }, 1400); return; }
      if (k < 0) { if (r.classList.contains('on') && !r.classList.contains('empty')) r.className = ''; return; }
      if (!r.classList.contains('on') || r.classList.contains('empty')) { r._s.textContent = 'ŞARJÖR DEĞİŞİYOR'; r.className = 'on'; }
      r._b.style.width = Math.round(k * 100) + '%';
    },
    flash() { flashT = 0.3; },
    hitMark(kill) { const b = el.cross.querySelector('b'); if (!b) return; b.className = ''; void b.offsetWidth; b.className = 'hit' + (kill ? ' kill' : ''); },
    headshot() {
      let e = document.getElementById('hs'); if (!e) { e = document.createElement('div'); e.id = 'hs'; document.body.appendChild(e); }
      e.textContent = 'KAFADAN!'; e.className = ''; void e.offsetWidth; e.className = 'on';
    },
    toggleMap(v) { el.mapview.classList.toggle('hidden', !v); },
    update(dt) {
      const P = G.player, setT = (e, v) => { if (e && e._t !== v) { e._t = v; e.textContent = v; } };
      let s = ''; for (let i = 0; i < 5; i++) s += `<span class="${i < G.wanted ? 'on' : ''}">★</span>`;
      if (el.stars._w !== G.wanted) { el.stars.innerHTML = s; el.stars._w = G.wanted; }
      shownMoney += (G.money - shownMoney) * Math.min(1, dt * 6); if (Math.abs(G.money - shownMoney) < 1) shownMoney = G.money;
      setT(el.money, '₺' + Math.round(shownMoney).toLocaleString('tr-TR'));
      { const hw = Math.round(P.hp * 2) / 2 + '%', aw = Math.round(P.armor * 2) / 2 + '%'; if (el.hp._w !== hw) { el.hp._w = hw; el.hp.style.width = hw; } if (el.ar._w !== aw) { el.ar._w = aw; el.ar.style.width = aw; } }
      const pp = P.craft ? P.craft.pos : P.vehicle ? P.vehicle.pos : P.pos;
      setT(el.zone, G.inHospital ? (G.inAcil ? 'MARVARD ACİL · KIRMIZI ALAN' : 'MARVARD ACİL · LOBİ') : G.shop ? G.shop.T.name : (() => { const z = G.world.zoneName(pp.x, pp.z), s = G.world.streetName && G.world.streetName(pp.x, pp.z); return s && !z.includes(s) ? z + ' · ' + s : z; })());
      const min = Math.floor(G.clock) % 60, hr = (23 + Math.floor(G.clock / 60)) % 24;
      setT(el.clock, `${G.esnaf ? G.esnaf.dayName() + ' ' : ''}${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}  ·  ${G.stats.saved} hayat kurtarıldı${G.esnaf && G.esnaf.health != null ? '  ·  Mahalle sağlığı ' + G.esnaf.health : ''}`);
      if (P.vehicle) { el.speedo.classList.remove('hidden'); el.kmh.textContent = Math.round(Math.abs(P.vehicle.vf) * 3.6); { const gv = P.vehicle, ge = el.gear || (el.gear = document.getElementById('gear')); if (ge) { const t = gv.kind === 'moto' ? '' : (gv.gear < 0 ? 'R' : (Math.abs(gv.vf) < 0.3 && !gv.throttle ? 'N' : String(gv.gear))) + (gv.manual ? ' M' : ''); if (ge.textContent !== t) { ge.textContent = t; ge.classList.remove('pop'); void ge.offsetWidth; ge.classList.add('pop'); } } } el.carhp.style.width = Math.max(0, P.vehicle.hp / P.vehicle.spec.hp * 100) + '%'; }
      else el.speedo.classList.add('hidden');
      el.cross.classList.toggle('on', P.weapon > 0 && (!P.vehicle || G.WEAPONS[P.weapon].gun));
      el.cross.style.setProperty('--g', (6 + (P.spread || 0) * 900).toFixed(0) + 'px');
      el.cross.classList.toggle('foe', !!P.onTarget);
      if (bigT > 0) { bigT -= dt; if (bigT <= 0) el.big.classList.add('hidden'); }
      if (radioT > 0) { radioT -= dt; if (radioT <= 0) el.radio.classList.add('hidden'); }
      if (flashT > 0) { flashT -= dt; el.hud.style.boxShadow = `inset 0 0 ${120 * flashT / 0.3}px rgba(255,0,40,${flashT * 2})`; } else el.hud.style.boxShadow = '';
      if (G.waypoint) G.waypoint.update(dt);
      if (!G.waypoint && !H._wpLoading && G.estate && G.crafts) { H._wpLoading = true; import('./waypoint.js').then((m) => { G.waypoint = m.createWaypoint(G); }).catch((e) => console.error(e)); }
      {
        const sp = P.craft ? Math.min(40, Math.abs(P.craft.speed || 0)) : P.vehicle ? Math.abs(P.vehicle.vf) : 0;
        if (P.craft) G.camYawForMap = -(P.craft.yaw + (G.crafts && G.crafts.oy || 0));
        H._mapF = (H._mapF || 0) + 1;   // mini harita 30 Hz yeterli (her kare çizmek ~3-5 ms)
        if (H._mapF % 2 === 0) drawMap(mctx, 220, pp.x, pp.z, (1.6 - Math.min(0.7, sp / 50) - (P.craft ? 0.35 : 0)) * 1.333, G.camYawForMap + Math.PI, false);
        if (H._mapF % 2 === 1 && !el.mapview.classList.contains('hidden')) { const B = G.mapCfg.BIG; drawMap(bctx, B.size, B.cx, B.cz, B.scale, 0, true); }
      }
    },
  };
  return H;
}
