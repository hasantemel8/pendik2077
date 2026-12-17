import * as THREE from 'three';

// Harita hedefi (GPS): büyük haritaya sol tık = hedef koy, sağ tık = kaldır.
// Yol ağı üzerinde en kısa rota (Dijkstra) hesaplanır; mini/büyük haritada çizilir,
// oyuncunun ya da aracın üstünde süzülen ok bir sonraki dönüşü gösterir.
export function createWaypoint(G) {
  const W = G.world, scene = G.scene;
  const MC = G.mapCfg || { MS: 1024 / 1400, MO: 700, BIG: { size: 900, cx: 60, cz: 110, scale: 1.12 } }, MS = MC.MS, MO = MC.MO, BIG = MC.BIG;
  const api = { target: null, route: [], dist: 0 };

  /* ---- rota ---- */
  const nodes = W.nodes, edges = W.edges;
  const adj = nodes.map(() => []);
  for (const e of edges) { const L = e.len || Math.hypot(nodes[e.b].x - nodes[e.a].x, nodes[e.b].z - nodes[e.a].z); adj[e.a].push([e.b, L]); adj[e.b].push([e.a, L]); }
  // bir noktayı en yakın yol parçasına iz düşür: [kenar, t, nokta]
  function snap(x, z) {
    let best = null, bd = 1e9;
    for (const e of edges) {
      const A = nodes[e.a], B = nodes[e.b], dx = B.x - A.x, dz = B.z - A.z, L = dx * dx + dz * dz || 1;
      let t = ((x - A.x) * dx + (z - A.z) * dz) / L; t = Math.max(0, Math.min(1, t));
      const px = A.x + dx * t, pz = A.z + dz * t, d = Math.hypot(px - x, pz - z);
      if (d < bd) { bd = d; best = { e, t, x: px, z: pz }; }
    }
    return best;
  }
  function plan(fx, fz, tx, tz) {
    const s = snap(fx, fz), g = snap(tx, tz); if (!s || !g) return [];
    const n = nodes.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    const A0 = nodes[s.e.a], B0 = nodes[s.e.b];
    dist[s.e.a] = Math.hypot(A0.x - s.x, A0.z - s.z); dist[s.e.b] = Math.hypot(B0.x - s.x, B0.z - s.z);
    for (;;) {
      let u = -1, ud = Infinity; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; }
      if (u < 0) break; done[u] = 1;
      for (const [v, L] of adj[u]) if (ud + L < dist[v]) { dist[v] = ud + L; prev[v] = u; }
    }
    const Ag = nodes[g.e.a], Bg = nodes[g.e.b];
    const ca = dist[g.e.a] + Math.hypot(Ag.x - g.x, Ag.z - g.z), cb = dist[g.e.b] + Math.hypot(Bg.x - g.x, Bg.z - g.z);
    let end = ca < cb ? g.e.a : g.e.b; const total = Math.min(ca, cb);
    const path = [];
    // aynı yol parçasındaysak doğrudan
    if (s.e === g.e) path.push({ x: s.x, z: s.z }, { x: g.x, z: g.z });
    else { for (let u = end; u >= 0; u = prev[u]) path.unshift({ x: nodes[u].x, z: nodes[u].z }); path.unshift({ x: s.x, z: s.z }); path.push({ x: g.x, z: g.z }); }
    path.push({ x: tx, z: tz });
    api.dist = s.e === g.e ? Math.hypot(g.x - s.x, g.z - s.z) : total;
    return path;
  }

  /* ---- 3D yön oku ---- */
  const arrow = new THREE.Group();
  // pahlı (bevel) gerçek 3D ok: düz şekil ekstrüde edilir, ön ucu z+
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.5); sh.lineTo(0.36, 0.08); sh.lineTo(0.14, 0.08); sh.lineTo(0.14, -0.42); sh.lineTo(-0.14, -0.42); sh.lineTo(-0.14, 0.08); sh.lineTo(-0.36, 0.08); sh.closePath();
  const aGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3, curveSegments: 1 });
  aGeo.translate(0, 0, -0.045); aGeo.rotateX(-Math.PI / 2); aGeo.computeVertexNormals();
  const aMat = new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0xc87400, emissiveIntensity: 0.55, roughness: 0.32, metalness: 0.15 });
  const body = new THREE.Mesh(aGeo, aMat); arrow.add(body);
  const rim = new THREE.Mesh(aGeo, new THREE.MeshBasicMaterial({ color: 0x3a2500, side: THREE.BackSide })); rim.scale.setScalar(1.08); arrow.add(rim);
  arrow.visible = false; scene.add(arrow);
  // hedefte dikilen ışık sütunu
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc21a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  beam.visible = false; scene.add(beam);

  /* ---- HUD mesafe etiketi ---- */
  const tag = document.createElement('div');
  tag.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:20;pointer-events:none;display:none;padding:4px 12px;background:rgba(14,16,20,.72);border:1px solid rgba(255,194,26,.6);border-radius:6px;font:700 14px Rajdhani,Arial,sans-serif;color:#ffd35a;letter-spacing:.05em';
  document.body.appendChild(tag);

  function set(x, z) {
    api.target = { x, z }; api.route = []; api.replan = 0;
    beam.position.set(x, 30, z); beam.visible = true;
    G.hud.toast('HEDEF', 'Rota çizildi. Sarı ok yolu gösterecek. (Haritada sağ tık: kaldır)');
  }
  function clear(msg) { api.target = null; api.route = []; arrow.visible = false; beam.visible = false; tag.style.display = 'none'; if (msg) G.hud.toast('HEDEF', msg); }
  api.set = set; api.clear = clear;

  /* ---- büyük harita tıklaması ---- */
  const big = document.getElementById('bigmap');
  const toWorld = (ev) => {
    const r = big.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * BIG.size, py = (ev.clientY - r.top) / r.height * BIG.size;
    return { x: (px - BIG.size / 2) / (BIG.scale * MS) + BIG.cx, z: (py - BIG.size / 2) / (BIG.scale * MS) + BIG.cz };
  };
  big.style.cursor = 'crosshair';
  big.addEventListener('mousedown', (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    const w = toWorld(ev);
    if (ev.button === 2) { clear('Hedef kaldırıldı.'); return; }
    if (ev.button === 0) {
      // bir önemli yere yakın tıklandıysa ona kilitlen
      // hastane kampüsünün herhangi bir yerine (bina, MARVARD ACİL yazısı, +) tıklanırsa: acilin ön (cadde) kapısı
      let best = null, bd = 14 / BIG.scale;
      for (const p of pois()) { const d = Math.hypot(p.x - w.x, p.z - w.z); if (d < bd) { bd = d; best = p; } }
      if (best) { set(best.x, best.z); G.hud.toast('HEDEF', best.name); return; }
      // boş yer: basılı tutup sürükle → haritayı kaydır; sürüklemeden bırakılırsa oraya hedef koy
      const r = big.getBoundingClientRect(), k = BIG.size / r.width / (BIG.scale * MS);
      const D = { x0: ev.clientX, y0: ev.clientY, cx: BIG.cx, cz: BIG.cz, moved: false };
      big.style.cursor = 'grabbing';
      const mv = (e) => { const dx = e.clientX - D.x0, dy = e.clientY - D.y0; if (!D.moved && Math.hypot(dx, dy) < 5) return; D.moved = true;
        BIG.cx = Math.max(-900, Math.min(1000, D.cx - dx * k)); BIG.cz = Math.max(-1150, Math.min(600, D.cz - dy * k)); };
      const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); big.style.cursor = 'crosshair'; if (D.moved) return;
        // hastane kampüsünün boş yerine (bina, MARVARD ACİL yazısı) tıklandı: acilin cadde tarafındaki ön kapısı (arka sokağa değil)
        if (Math.abs(w.x) < 116 && w.z > -116 && w.z < -6 && W.H && W.H.acilDoor) { set(W.H.acilDoor.x, W.H.acilDoor.z + 3); G.hud.toast('HEDEF', 'MARVARD ACİL · ön giriş'); }
        else set(w.x, w.z); };
      window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
    }
  });
  big.addEventListener('contextmenu', (ev) => ev.preventDefault());
  // tekerlek: fare altındaki noktaya doğru yakınlaştır / uzaklaştır (tepeler + şehir + pist tek ekranda)
  big.addEventListener('wheel', (ev) => {
    ev.preventDefault(); const w = toWorld(ev), k = ev.deltaY < 0 ? 1.2 : 1 / 1.2, ns = Math.max(0.5, Math.min(2.4, BIG.scale * k)), f = BIG.scale / ns;
    BIG.cx = w.x + (BIG.cx - w.x) * f; BIG.cz = w.z + (BIG.cz - w.z) * f; BIG.scale = ns;
    BIG.cx = Math.max(-900, Math.min(1000, BIG.cx)); BIG.cz = Math.max(-1150, Math.min(600, BIG.cz));
  }, { passive: false });
  // harita açılınca fareyi serbest bırak (tıklanabilsin), kapanınca oyuna geri kilitle
  let wasOpen = false;
  function syncMap() {
    const open = !!G.mapOpen;
    if (open && !wasOpen && document.pointerLockElement) document.exitPointerLock();
    if (!open && wasOpen && !document.pointerLockElement && G.started && !G.modal) { const cv = document.querySelector('canvas'); try { cv && cv.requestPointerLock?.()?.catch?.(() => {}); } catch (e) {} }
    wasOpen = open;
  }

  /* ---- önemli yerler (harita simgeleri) ---- */
  let poiCache = null, poiT = 0;
  function pois() {
    if (poiCache && G.t - poiT < 5) return poiCache;
    const L = [];
    for (const s of (G.shops && G.shops.list) || []) if (s.T && s.T.gun) L.push({ x: (s.x0 + s.x1) / 2, z: s.z1 + 1, name: 'SİLAH BAYİİ', icon: 'gun', col: '#ff3b3b' });
    const E = G.estate; if (E && E.offices) for (const o of E.offices) L.push({ x: o.p.x, z: o.p.z, name: o.name, icon: o.name.includes('GALER') ? 'car' : 'home', col: o.name.includes('GALER') ? '#7fd1ff' : '#5fd38a' });
    if (E && E.props) for (const p of Object.values(E.props)) if (p.door) L.push({ x: p.door.x, z: p.door.z, name: (E.S.owned.includes(p.id) ? 'EVİN · ' : 'SATILIK · ') + p.name.split('·')[0].trim(), icon: 'house', col: E.S.owned.includes(p.id) ? '#5fd38a' : '#c9e8a0' });
    L.push({ x: W.H.acilDoor.x, z: W.H.acilDoor.z + 3, name: 'MARVARD ACİL · ÖN GİRİŞ', icon: 'hosp', col: '#ff3b3b' });
    if (W.H.main) L.push({ x: W.H.main.x, z: W.H.main.z + 4, name: 'HASTANE ANA GİRİŞ ↑', icon: 'hosp', col: '#7fd1ff' });
    L.push({ x: W.H.main.x, z: W.H.main.z, name: 'ÇATI · AMBULANS HELİKOPTERİ', icon: 'heli', col: '#ff6b6b' });
    const SEA = W.H && 384; L.push({ x: 158, z: SEA + 108, name: 'PİST · F-16 / POLİS HELİKOPTERİ', icon: 'jet', col: '#9fd0ff' });
    if (G.hills && G.hills.pois) for (const p of G.hills.pois) L.push(p);
    if (G.crafts) { const seen = new Set(); for (const c of G.crafts.list) if (c.type === 'boat' && !seen.has(Math.round(c.spawn.x / 50))) { seen.add(Math.round(c.spawn.x / 50)); L.push({ x: c.spawn.x, z: c.spawn.z - 30, name: 'İSKELE · TEKNE', icon: 'boat', col: '#7fd1ff' }); } }
    poiCache = L; poiT = G.t; return L;
  }
  const ICON = { gun: '🔫', car: '🚗', home: '🏢', house: '🏠', hosp: '✚', heli: '🚁', jet: '✈', boat: '⚓',
    tea: '☕', food: '🥞', honey: '🍯', binoc: '🔭', para: '🪂', mast: '📡', picnic: '🍖', junk: '🏺', jeep: '🚙', ruin: '🏛', sheep: '🐑', plane: '✈', grass: '🛩' };
  // hud.js her karede çağırır (g: 2B bağlam, W: dünya→harita dönüşümü, k: ölçek düzeltmesi)
  api.drawMap = (g, Wx, k, big) => {
    if (api.route.length > 1) {
      g.strokeStyle = 'rgba(255,194,26,0.95)'; g.lineWidth = (big ? 4 : 5) * k; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(Wx(api.route[0].x), Wx(api.route[0].z)); for (const p of api.route) g.lineTo(Wx(p.x), Wx(p.z)); g.stroke();
    }
    if (api.target) {
      const x = Wx(api.target.x), y = Wx(api.target.z);
      g.fillStyle = '#ffc21a'; g.beginPath(); g.moveTo(x, y); g.arc(x, y - 12 * k, 7 * k, Math.PI * 0.8, Math.PI * 2.2); g.closePath(); g.fill();
      g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(x, y - 12 * k, 2.8 * k, 0, 7); g.fill();
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const dim = !!(G.missions && G.missions.active && (G.chaseTarget || G.target));   // görev varken dükkân simgeleri geri planda kalsın
    g.globalAlpha = dim ? 0.4 : 1;
    for (const p of pois()) {
      const x = Wx(p.x), y = Wx(p.z), r = (big ? 12 : 8) * k;
      g.fillStyle = 'rgba(12,13,15,0.85)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.strokeStyle = p.col; g.lineWidth = 1.6 * k; g.stroke();
      g.fillStyle = p.col; g.font = `${Math.round((big ? 14 : 11) * k)}px "Segoe UI Emoji", Arial`; g.fillText(ICON[p.icon] || '•', x, y + 0.5 * k);
      if (big) { g.font = `bold ${Math.round(12 * k)}px Rajdhani, Arial`; g.fillStyle = '#f2f2f2'; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = 3 * k; g.strokeText(p.name, x, y + r + 8 * k); g.fillText(p.name, x, y + r + 8 * k); }
    }
    g.globalAlpha = 1; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  };

  /* ---- her kare ---- */
  const _f = new THREE.Vector3();
  api.update = (dt) => {
    const now = (G.t || 0) * 1000;
    syncMap();
    const P = G.player; if (!api.target || !P) { arrow.visible = false; return; }
    const src = P.craft || P.vehicle, pos = src ? src.pos : P.pos;
    const dd = Math.hypot(api.target.x - pos.x, api.target.z - pos.z);
    if (dd < (src ? 14 : 6)) { G.audio && G.audio.money && G.audio.money(); clear('Hedefe vardın.'); return; }
    api.replan -= dt;
    if (api.replan <= 0) { api.route = plan(pos.x, pos.z, api.target.x, api.target.z); api.replan = 0.8; }
    // okun bakacağı nokta: rotada 18 m ilerideki nokta
    let look = api.target, acc = 0; const R = api.route;
    if (R.length > 1) {
      let px = pos.x, pz = pos.z, want = src ? 22 : 10;
      // oyuncuya en yakın rota parçasından başla
      // oyuncuyu en yakın rota PARÇASINA izdüşür, oradan ileri yürü (geri dönük düğüme bakmasın)
      let k0 = 1, bd = 1e9;
      for (let k = 1; k < R.length; k++) { const a = R[k - 1], b = R[k], ex = b.x - a.x, ez = b.z - a.z, L2 = ex * ex + ez * ez || 1; const t = Math.max(0, Math.min(1, ((pos.x - a.x) * ex + (pos.z - a.z) * ez) / L2)); const qx = a.x + ex * t, qz = a.z + ez * t, d = Math.hypot(qx - pos.x, qz - pos.z); if (d < bd) { bd = d; k0 = k; px = qx; pz = qz; } }
      look = R[R.length - 1];
      for (let k = k0; k < R.length; k++) { const L = Math.hypot(R[k].x - px, R[k].z - pz); if (acc + L >= want) { const t = (want - acc) / L; look = { x: px + (R[k].x - px) * t, z: pz + (R[k].z - pz) * t }; break; } acc += L; px = R[k].x; pz = R[k].z; }
    }
    // araçta: tavanın hemen üstü, biraz önde (kamera üstünden bakar, ekranı kapatmaz); yayada baş üstü
    const fy = src ? (src.yaw != null ? src.yaw : 0) + (P.craft ? (G.crafts && G.crafts.oy || 0) : 0) : P.yaw;
    const air = P.craft && /heli|jet/.test(P.craft.type), big = P.craft && P.craft.type === 'boat' && P.craft.d && P.craft.d.big;
    const vh = src && src.spec ? (src.spec.h || 1.5) : 1.5;
    const ahead = !src ? 0 : air ? 12 : P.craft ? (P.craft.type === 'moto' ? 2.4 : big ? 14 : 4) : 3.8;
    const hy = !src ? 2.2 : air ? 4 : P.craft ? (P.craft.type === 'moto' ? 1.8 : big ? 9 : 2.4) : vh + 0.75;
    const ax = pos.x + Math.sin(fy) * ahead, az = pos.z + Math.cos(fy) * ahead;
    arrow.position.set(ax, (src && src.pos.y || 0) + hy + Math.sin(now / 320) * 0.05, az);
    const yawW = Math.atan2(look.x - ax, look.z - az);
    let dy = yawW - (api.ayaw == null ? yawW : api.ayaw); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    api.ayaw = (api.ayaw == null ? yawW : api.ayaw + dy * (1 - Math.exp(-8 * dt)));
    arrow.rotation.set(0, api.ayaw, 0, 'YXZ'); arrow.rotateX(0.32);
    arrow.scale.setScalar(!src ? 0.6 : air ? 3 : big ? 2.6 : P.craft ? 0.8 : G.pov ? 0.6 : 1.0);
    arrow.visible = false;   // 3D ok kaldırıldı: yol haritadaki sarı çizgiden izlenir
    const m = api.dist > 0 ? api.dist : dd; tag.style.display = G.inside ? 'none' : 'block';
    tag.textContent = `HEDEF · ${m > 999 ? (m / 1000).toFixed(1) + ' km' : Math.round(m) + ' m'}`;
  };
  return api;
}
