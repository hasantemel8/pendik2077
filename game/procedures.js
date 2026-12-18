// 3D GİRİŞİMLER: acil vakasının sonunda isteğe bağlı, fareyle yapılan girişimler.
//  usg  : FAST ultrason (4 pencere, serbest sıvı kararı)
//  tube : göğüs tüpü (güvenli üçgende giriş yeri + adım sırası)
//  appy : laparoskopik apendektomi (trokar yerleri → tut, klipsle, kes)
// Kendi küçük three.js sahnesi ve renderer'ı vardır; açıkken oyun duraklar (G.modal).
import * as THREE from 'three';

const R = Math.random;
const css = `
#proc{position:fixed;inset:0;z-index:75;background:#05080c;display:none;font-family:Rajdhani,Arial,sans-serif;color:#dfe7ee}
#proc.on{display:flex}#proc .view{position:relative;flex:1;min-width:0}#proc canvas.gl{width:100%;height:100%;display:block;cursor:crosshair}
#proc .side{width:360px;padding:22px 22px 18px;background:#0b1118;border-left:1px solid #1d2a36;display:flex;flex-direction:column;gap:12px;overflow:auto}
#proc h2{margin:0;font:800 24px Rajdhani,sans-serif;letter-spacing:.08em;color:#19f0ff}#proc .sub{font-size:14px;opacity:.75;margin-top:-6px}
#proc .task{font:600 17px/1.35 Rajdhani,sans-serif;background:#111b25;border-left:3px solid #ffd84a;padding:10px 12px}
#proc .btn{display:block;width:100%;text-align:left;padding:9px 12px;margin:0 0 6px;background:#13202c;border:1px solid #24394b;color:#e6eef5;font:600 15px Rajdhani,sans-serif;cursor:pointer;border-radius:3px}
#proc .btn:hover{background:#1b3044}#proc .btn.done{opacity:.35;pointer-events:none}#proc .btn.go{background:#0f3d2a;border-color:#1f7a50}
#proc .log{font-size:14px;line-height:1.45;opacity:.9}#proc .log .ok{color:#6dff9a}#proc .log .bad{color:#ff6b6b}
#proc .us{position:absolute;right:18px;top:18px;width:300px;height:240px;border:1px solid #24394b;background:#000;border-radius:4px}
#proc .usl{position:absolute;right:18px;top:262px;width:300px;font:600 13px Rajdhani,sans-serif;letter-spacing:.12em;color:#9fb4c6;text-align:center}
#proc .hint{position:absolute;left:18px;bottom:16px;font:600 14px Rajdhani,sans-serif;color:#9fb4c6;background:rgba(5,8,12,.7);padding:6px 10px;border-radius:3px}
#proc .score{font:800 40px Rajdhani,sans-serif;color:#ffd84a}`;

export function createProcedures(G) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'proc'; document.body.appendChild(root);
  (G.modalWho || (G.modalWho = [])).push(() => root.classList.contains('on'));
  root.innerHTML = '<div class="view"><canvas class="gl"></canvas><canvas class="us" width="300" height="240" style="display:none"></canvas><div class="usl" style="display:none"></div><div class="hint"></div></div><div class="side"></div>';
  const view = root.querySelector('.view'), cv = root.querySelector('canvas.gl'), us = root.querySelector('canvas.us'), usl = root.querySelector('.usl'), hint = root.querySelector('.hint'), side = root.querySelector('.side');
  let renderer = null, scene, cam, raf = 0, cur = null;
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();

  function setup() {
    if (!renderer) { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; }
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a1016);
    cam = new THREE.PerspectiveCamera(38, 1, 0.01, 50);
    scene.add(new THREE.HemisphereLight(0xdfefff, 0x1a1410, 0.8));
    const lamp = new THREE.SpotLight(0xfff4e0, 60, 12, 0.6, 0.5, 2); lamp.position.set(0.3, 3.2, 0.6); lamp.castShadow = true; scene.add(lamp); scene.add(lamp.target);
    const fill = new THREE.DirectionalLight(0x9fc4ff, 0.6); fill.position.set(-2, 1.5, -1); scene.add(fill);
    // ameliyat masası
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 2.1), new THREE.MeshStandardMaterial({ color: 0x2a3a48, roughness: 0.6, metalness: 0.3 })); tbl.position.y = -0.05; tbl.receiveShadow = true; scene.add(tbl);
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 2.2), new THREE.MeshStandardMaterial({ color: 0x2f6f6a, roughness: 0.9 })); drape.position.y = 0.0; drape.receiveShadow = true; scene.add(drape);
  }
  function resize() { const w = view.clientWidth, h = view.clientHeight; renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  // sırtüstü hasta: gövde (elipsoid kesitli), baş, kollar, bacaklar — gövde x: sağ/sol, z: baş(-)/ayak(+)
  const SKIN = () => new THREE.MeshStandardMaterial({ color: 0xd9a888, roughness: 0.62, metalness: 0 });
  function patient({ armUp = false } = {}) {
    const g = new THREE.Group(), skin = SKIN();
    const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), skin); torso.scale.set(0.2, 0.12, 0.36); torso.position.set(0, 0.11, 0); torso.castShadow = true; g.add(torso);
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), skin); pelvis.scale.set(0.19, 0.1, 0.16); pelvis.position.set(0, 0.1, 0.3); g.add(pelvis);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 20), skin); neck.rotation.x = Math.PI / 2; neck.position.set(0, 0.11, -0.39); g.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 24), skin); head.scale.set(1, 0.95, 1.15); head.position.set(0, 0.12, -0.52); g.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.104, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c140e, roughness: 0.9 })); hair.rotation.x = -Math.PI / 2 - 0.3; hair.scale.set(1, 1, 1.15); hair.position.set(0, 0.12, -0.53); g.add(hair);
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.5, 8, 16), skin);
      if (armUp && s === 1) { arm.rotation.x = Math.PI / 2; arm.position.set(0.17, 0.12, -0.62); }   // sağ kol başın üstünde (göğüs tüpü pozisyonu)
      else { arm.rotation.x = Math.PI / 2; arm.position.set(s * 0.25, 0.07, 0.05); }
      g.add(arm);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.7, 8, 16), skin); leg.rotation.x = Math.PI / 2; leg.position.set(s * 0.1, 0.08, 0.78); g.add(leg);
    }
    // göbek, meme başları (yön bulmak için)
    const dark = new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 0.8 });
    const umb = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), dark); umb.position.set(0, 0.228, 0.14); g.add(umb);
    for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.CircleGeometry(0.011, 16), dark); n.position.set(s * 0.1, 0.214, -0.16); n.lookAt(s * 0.25, 0.6, -0.2); g.add(n); }
    scene.add(g);
    return { g, torso, pelvis, hits: [torso, pelvis] };
  }
  const pickOn = (objs, e) => { scene.updateMatrixWorld(); cam.updateMatrixWorld(); const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, cam); return ray.intersectObjects(objs, false)[0] || null; };
  function loop() { raf = requestAnimationFrame(loop); if (cur && cur.tick) cur.tick(); renderer.render(scene, cam); }
  function sidePanel(title, sub, task) { side.innerHTML = `<h2>${title}</h2><div class="sub">${sub}</div><div class="task">${task}</div><div class="ctl"></div><div class="log"></div>`; return { ctl: side.querySelector('.ctl'), log: side.querySelector('.log'), task: side.querySelector('.task') }; }
  const logLine = (el, ok, t) => { el.insertAdjacentHTML('beforeend', `<div class="${ok ? 'ok' : 'bad'}">${ok ? '✔' : '✖'} ${t}</div>`); };
  let resolveFn = null;
  function finish(score, msg) {
    const sc = Math.max(0, Math.min(100, Math.round(score)));
    cur = null;
    side.innerHTML = `<h2>GİRİŞİM BİTTİ</h2><div class="score">${sc}/100</div><div class="log">${msg}</div><button class="btn go">Devam ▸</button>`;
    side.querySelector('.btn').onclick = () => close({ score: sc, ok: sc >= 60 });
  }
  function close(res) {
    cancelAnimationFrame(raf); root.classList.remove('on'); us.style.display = 'none'; usl.style.display = 'none';
    cv.onmousemove = cv.onclick = cv.onmousedown = cv.onmouseup = null; removeEventListener('resize', resize);
    G.modal = false; const f = resolveFn; resolveFn = null; f && f(res || { score: 0, ok: false });
  }
  function open() { setup(); root.classList.add('on'); G.modal = true; document.exitPointerLock && document.exitPointerLock(); resize(); addEventListener('resize', resize); cancelAnimationFrame(raf); loop(); }

  /* ======================= FAST USG ======================= */
  const WIN = [
    { k: 'ruq', name: 'Sağ üst kadran (Morison)', p: new THREE.Vector3(-0.16, 0.17, -0.04) },
    { k: 'luq', name: 'Sol üst kadran (splenorenal)', p: new THREE.Vector3(0.16, 0.17, -0.09) },
    { k: 'sx', name: 'Subksifoid (perikard)', p: new THREE.Vector3(0, 0.22, -0.22) },
    { k: 'pel', name: 'Pelvik (suprapubik)', p: new THREE.Vector3(0, 0.18, 0.4) },
  ];
  function usDraw(ctx, w, near, fluid, t) {
    const W = 300, H = 240; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.moveTo(W / 2, 8); ctx.arc(W / 2, 8, 225, Math.PI / 2 - 0.62, Math.PI / 2 + 0.62); ctx.closePath(); ctx.clip();
    const q = Math.max(0, 1 - near / 0.07);   // pencereye yakınlık: görüntü kalitesi
    // benek (speckle) dokusu
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4; let v = 20 + R() * 70 * (0.4 + 0.6 * (1 - y / H));
      if (q < 0.25) v *= 0.35 + 0.3 * Math.sin(x * 0.08 + t);   // gaz gölgesi: bulanık
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    ctx.globalAlpha = q;
    const blob = (x, y, rx, ry, c, rot = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 7); ctx.fill(); };
    if (w && w.k === 'ruq') { blob(130, 105, 95, 60, 'rgba(150,150,150,.55)', 0.3); blob(190, 165, 48, 26, 'rgba(110,110,110,.7)', 0.4); blob(190, 165, 30, 12, 'rgba(200,200,200,.5)', 0.4); if (fluid) blob(168, 138, 50, 6, '#000', 0.42); }
    if (w && w.k === 'luq') { blob(150, 100, 70, 42, 'rgba(150,150,150,.55)', -0.3); blob(120, 170, 46, 24, 'rgba(110,110,110,.7)', -0.4); if (fluid) blob(135, 136, 44, 7, '#000', -0.35); }
    if (w && w.k === 'sx') { blob(150, 80, 80, 40, 'rgba(150,150,150,.5)'); blob(150, 160, 58, 44, 'rgba(70,70,70,.8)'); blob(132, 160, 16, 26, '#050505'); blob(168, 160, 16, 26, '#050505'); ctx.strokeStyle = 'rgba(230,230,230,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(150, 160, 62 + Math.sin(t * 6) * 2, 48, 0, 0, 7); ctx.stroke(); }
    if (w && w.k === 'pel') { blob(150, 120, 62, 46, '#060606'); ctx.strokeStyle = 'rgba(210,210,210,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(150, 120, 64, 48, 0, 0, 7); ctx.stroke(); blob(150, 190, 70, 26, 'rgba(120,120,120,.6)'); if (fluid) blob(150, 178, 80, 9, '#000'); }
    ctx.globalAlpha = 1; ctx.restore();
    ctx.fillStyle = '#9fb4c6'; ctx.font = '12px Arial'; ctx.fillText('B-mod · 3.5 MHz · konveks', 8, 232); ctx.fillText(`Derinlik 16 cm`, 205, 232);
  }
  function usg(c) {
    open(); const P = patient(); cam.position.set(0.12, 1.25, 0.78); cam.lookAt(0, 0.1, -0.05);
    for (const w of WIN) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.036, 32), new THREE.MeshBasicMaterial({ color: 0x19f0ff, transparent: true, opacity: 0.35, depthTest: false })); ring.position.copy(w.p).add(new THREE.Vector3(0, 0.01, 0)); ring.lookAt(w.p.clone().add(new THREE.Vector3(w.p.x * 2, 0.3, 0))); ring.renderOrder = 5; scene.add(ring); }
    const fluid = c.fluid;
    const probe = new THREE.Group(); const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.11, 20), new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: 0.35 })); pb.position.y = 0.055; probe.add(pb);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.02), new THREE.MeshStandardMaterial({ color: 0x22262a })); probe.add(head); scene.add(probe);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.15, 8), new THREE.MeshStandardMaterial({ color: 0x9aa4ae })); cable.position.y = 0.18; probe.add(cable);
    us.style.display = 'block'; usl.style.display = 'block'; const ctx = us.getContext('2d');
    const S = sidePanel('FAST USG', `${c.age} yaş · ${c.sex} · ${c.cc}`, 'Probu fareyle karın üzerinde gezdir. 4 FAST penceresini bul; görüntü netleşince <b>Sol tık</b> ile kaydet. Sonra serbest sıvı kararını ver.');
    const got = {}; let near = 1, nearW = null, t = 0, frame = 0;
    hint.textContent = 'Fare: probu gezdir · Sol tık: görüntüyü kaydet';
    cv.onmousemove = (e) => { const h = pickOn(P.hits, e); if (!h) return; probe.position.copy(h.point); const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); probe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); let b = 1, bw = null; for (const w of WIN) { const dd = w.p.distanceTo(h.point); if (dd < b) { b = dd; bw = w; } } near = b; nearW = bw; };
    let lastMiss = 0; window.__procDbg = { cam, WIN, get near() { return near; } };
    cv.onclick = () => { if (!nearW || near > 0.05) { if (performance.now() - lastMiss > 1500) { lastMiss = performance.now(); logLine(S.log, false, 'Görüntü yok: bu bölgede bağırsak gazı var. Mavi halkaları dene.'); } return; } if (got[nearW.k]) return; got[nearW.k] = true; logLine(S.log, true, nearW.name + ' kaydedildi'); if (Object.keys(got).length === 4) askFluid(); };
    function askFluid() {
      S.task.innerHTML = 'Dört pencere tamam. Karar?';
      S.ctl.innerHTML = '<button class="btn" data-v="1">Serbest sıvı VAR (FAST pozitif)</button><button class="btn" data-v="0">Serbest sıvı YOK (FAST negatif)</button>';
      S.ctl.querySelectorAll('.btn').forEach((b) => (b.onclick = () => { const v = b.dataset.v === '1'; const ok = v === fluid; finish((ok ? 80 : 25) + Math.min(20, 400 / (t / 60 + 10)), ok ? (fluid ? 'Doğru: Morison/splenorenal aralıkta anekoik sıvı. Hipotansif hastada → acil cerrahi.' : 'Doğru: FAST negatif. Klinik izlem, gerekirse BT ve tekrar FAST.') : (fluid ? 'Yanlış: siyah (anekoik) şerit serbest sıvıydı, kanama atlandı.' : 'Yanlış: görülen siyah alan mesane/kalp boşluğuydu, sıvı değil.')); }));
    }
    cur = { tick() { t++; if (++frame % 3 === 0) { usDraw(ctx, nearW, near, fluid, t / 20); usl.textContent = near < 0.05 ? (nearW.name + ' · NET').toLocaleUpperCase('tr-TR') : 'PENCERE ARANIYOR…'; } } };
  }

  /* ======================= GÖĞÜS TÜPÜ ======================= */
  function tube(c) {
    open(); const P = patient({ armUp: true }); cam.position.set(0.62, 0.5, 0.05); cam.lookAt(0.17, 0.13, -0.17);
    // sağ lateral göğüs: kaburgalar (deri altından seçilir) — 2..8. kaburga, aralıklar numaralı
    // göğüs duvarı yüzeyi (gövde elipsoidi): z boyunca kesit, ang 0 = yan orta hat (masa hizası), ang ~1.2 = ön
    const surf = (z, ang, k = 1.012) => { const f = Math.sqrt(Math.max(0, 1 - (z / 0.36) ** 2)); return new THREE.Vector3(0.2 * f * Math.cos(ang) * k, 0.11 + 0.12 * f * Math.sin(ang) * k, z); };
    const ribM = new THREE.MeshStandardMaterial({ color: 0xe8c9b0, roughness: 0.7, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 7; i++) {   // kaburgalar deri altından kabarık çizgiler (2..8)
      const z = -0.29 + i * 0.04, pts = []; for (let a = -0.05; a <= 1.25; a += 0.08) pts.push(surf(z + a * 0.035, a, 1.004));
      P.g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.004, 6), ribM));
    }
    // güvenli üçgen: tepe aksillada, taban meme başı hizasında (ön: pektoral kenar, arka: latissimus kenarı)
    const TRI = { zTop: -0.28, zBase: -0.13, aTop: 0.6, aFront: 1.0, aBack: 0.18 };
    const triPts = []; const edge = (z0, a0, z1, a1) => { for (let t = 0; t <= 1.001; t += 0.1) triPts.push(surf(z0 + (z1 - z0) * t, a0 + (a1 - a0) * t, 1.02)); };
    edge(TRI.zTop, TRI.aTop, TRI.zBase, TRI.aFront); edge(TRI.zBase, TRI.aFront, TRI.zBase, TRI.aBack); edge(TRI.zBase, TRI.aBack, TRI.zTop, TRI.aTop);
    const triL = new THREE.Line(new THREE.BufferGeometry().setFromPoints(triPts), new THREE.LineBasicMaterial({ color: 0x19f0ff, transparent: true, opacity: 0.9 })); scene.add(triL);
    const toZA = (p) => { const f = Math.sqrt(Math.max(1e-4, 1 - (p.z / 0.36) ** 2)); return { z: p.z, a: Math.atan2((p.y - 0.11) / (0.12 * f), p.x / (0.2 * f)) }; };
    window.__procDbg = { cam, torso: P.torso };
    const S = sidePanel('GÖĞÜS TÜPÜ', `${c.age} yaş · ${c.sex} · ${c.cc}`, '1) Giriş yerini seç: <b>güvenli üçgen</b> içinde, 4–5. interkostal aralık, ön–orta aksiller hat, kaburganın <b>üst</b> kenarı. Göğüs duvarına tıkla.');
    hint.textContent = 'Sol tık: giriş noktası · Mavi çizgi: güvenli üçgen';
    const mark = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2a2a })); mark.visible = false; scene.add(mark);
    let score = 0, site = null;
    cv.onclick = (e) => {
      if (site) return; const h = pickOn([P.torso], e); if (!h) return; const p = h.point;
      mark.position.copy(p); mark.visible = true; site = p.clone();
      const q = toZA(p), tz = (q.z - TRI.zTop) / (TRI.zBase - TRI.zTop), lo = TRI.aTop + (TRI.aBack - TRI.aTop) * tz, hi = TRI.aTop + (TRI.aFront - TRI.aTop) * tz;
      const okSide = p.x > 0, zSpace = q.z, okSpace = tz >= 0.25 && tz <= 1.05, okLine = q.a >= lo - 0.05 && q.a <= hi + 0.05;
      score += okSide ? 10 : 0; score += okSpace ? 20 : 0; score += okLine ? 15 : 0;
      logLine(S.log, okSide && okSpace && okLine, okSide && okSpace && okLine ? 'Güvenli üçgen, 5. aralık, orta aksiller hat' : `Giriş yeri riskli: ${!okSide ? 'yanlış taraf/çok önde · ' : ''}${!okSpace ? (tz < 0.25 ? 'çok yukarı (aksiller damarlar)' : 'çok aşağı (diyafram, karaciğer!)') + ' · ' : ''}${!okLine ? 'çok arkada/önde' : ''}`);
      steps();
    };
    const ORDER = ['Steril hazırlık ve lokal anestezi (lidokain, kaburga periostu ve plevra)', 'Kaburganın üst kenarına paralel 2–3 cm deri kesisi', 'Kelly ile künt diseksiyon, plevrayı delme', 'Parmakla plevral boşluğu kontrol et (yapışıklık?)', 'Tüpü klemp ile içeri, arkaya-yukarı yönlendir', 'Su altı drenajına bağla, dikişle sabitle, akciğer grafisi'];
    const tubeM = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0xf0f6f8, roughness: 0.3, transparent: true, opacity: 0.85 }));
    tubeM.visible = false; scene.add(tubeM);
    const cut = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, 0.03), new THREE.MeshBasicMaterial({ color: 0x7a0a0a })); cut.visible = false; scene.add(cut);
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 24), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transmission: 0.6, roughness: 0.1, transparent: true, opacity: 0.5 })); bottle.position.set(0.55, -0.05, 0.1); scene.add(bottle);
    const bubbles = []; let bubOn = false;
    function steps() {
      S.task.innerHTML = '2) Adımları <b>doğru sırayla</b> uygula.';
      const sh = ORDER.map((t, i) => ({ t, i })).sort(() => R() - 0.5); let next = 0, wrong = 0;
      S.ctl.innerHTML = sh.map((s) => `<button class="btn" data-i="${s.i}">${s.t}</button>`).join('');
      S.ctl.querySelectorAll('.btn').forEach((b) => (b.onclick = () => {
        const i = +b.dataset.i;
        if (i !== next) { wrong++; logLine(S.log, false, 'Sıra yanlış: önce "' + ORDER[next] + '"'); return; }
        b.classList.add('done'); logLine(S.log, true, ORDER[i]); next++;
        if (i === 1) { cut.position.copy(site); cut.lookAt(site.clone().add(new THREE.Vector3(1, 0.2, 0))); cut.visible = true; }
        if (i === 4) { const dir = site.clone().sub(new THREE.Vector3(0, 0.11, site.z)).normalize(); dir.y -= 0.35; dir.normalize(); tubeM.visible = true; tubeM.position.copy(site).addScaledVector(dir, 0.23); tubeM.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); }
        if (i === 5) bubOn = true;
        if (next === ORDER.length) setTimeout(() => finish(score + Math.max(0, 55 - wrong * 9), (score >= 40 ? 'Tüp güvenli yerden girdi. ' : 'Giriş yeri riskliydi: organ yaralanması olabilirdi. ') + `Sıra hatası: ${wrong}. Su altı drenajında kabarcıklar: hava çıkıyor, akciğer açılıyor.`), 1800);
      }));
    }
    cur = { tick() { if (bubOn && R() < 0.3) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006 + R() * 0.005, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); b.position.set(0.55 + (R() - 0.5) * 0.05, -0.12, 0.1 + (R() - 0.5) * 0.05); scene.add(b); bubbles.push(b); }
      for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.position.y += 0.003; if (b.position.y > 0.02) { scene.remove(b); bubbles.splice(i, 1); } } } };
  }

  /* ======================= LAPAROSKOPİK APENDEKTOMİ ======================= */
  function appy(c) {
    open(); const P = patient(); cam.position.set(0.05, 1.05, 0.55); cam.lookAt(0, 0.12, 0.2);
    const S = sidePanel('LAPAROSKOPİK APENDEKTOMİ', `${c.age} yaş · ${c.sex} · ${c.cc}`, '1) Üç trokarı yerleştir: <b>göbek</b> (kamera), <b>suprapubik</b> ve <b>sol alt kadran</b>. Karına tıkla.');
    hint.textContent = 'Sol tık: trokar yeri';
    const SITES = [{ n: 'Göbek (kamera)', p: new THREE.Vector3(0, 0.228, 0.14) }, { n: 'Suprapubik', p: new THREE.Vector3(0, 0.19, 0.36) }, { n: 'Sol alt kadran', p: new THREE.Vector3(0.11, 0.2, 0.27) }];
    const placed = []; let score = 0;
    const trM = new THREE.MeshStandardMaterial({ color: 0x2a2e33, metalness: 0.6, roughness: 0.35 });
    cv.onclick = (e) => {
      const h = pickOn(P.hits, e); if (!h) return;
      let best = null, bd = 1; for (const s of SITES) { if (placed.includes(s)) continue; const d = s.p.distanceTo(h.point); if (d < bd) { bd = d; best = s; } }
      if (!best) return;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.12, 14), trM); tr.position.copy(h.point).add(new THREE.Vector3(0, 0.05, 0)); scene.add(tr);
      placed.push(best); const ok = bd < 0.05; score += ok ? 10 : 3;
      logLine(S.log, ok, ok ? best.n + ' trokarı doğru yerde' : best.n + ' için yer uzak (' + Math.round(bd * 100) + ' cm)');
      if (placed.length === 3) setTimeout(inside, 900);
    };
    function inside() {
      // laparoskop görüntüsü: çekum, iltihaplı apendiks, mezoapendiks
      scene.clear(); scene.background = new THREE.Color(0x1a0505);
      scene.add(new THREE.AmbientLight(0xffd0c0, 0.55)); const spot = new THREE.SpotLight(0xfff2e6, 5, 4, 0.9, 0.5, 2); spot.position.set(0.15, -0.05, 0.9); scene.add(spot); spot.target.position.set(0.15, -0.08, -0.5); scene.add(spot.target);
      cam.position.set(0.15, -0.04, 0.95); cam.lookAt(0.15, -0.07, 0); cam.fov = 50; cam.updateProjectionMatrix();
      const wet = (c2) => new THREE.MeshPhysicalMaterial({ color: c2, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 });
      const wall = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 24), new THREE.MeshStandardMaterial({ color: 0x8a3a30, roughness: 0.7, side: THREE.BackSide })); scene.add(wall);
      const cecum = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.6, -0.15, -0.2), new THREE.Vector3(-0.2, -0.05, -0.1), new THREE.Vector3(0.05, 0.1, -0.15), new THREE.Vector3(0.2, 0.4, -0.25)]), 40, 0.12, 20), wet(0xc4806c)); scene.add(cecum);
      const base = new THREE.Vector3(0.02, -0.02, -0.05);
      const curve = new THREE.CatmullRomCurve3([base, new THREE.Vector3(0.12, -0.12, 0.0), new THREE.Vector3(0.24, -0.16, 0.02), new THREE.Vector3(0.34, -0.1, 0.0)]);
      const app = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.034, 16), wet(0xb3202a)); scene.add(app);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), wet(0xa01822)); tip.position.copy(curve.getPoint(1)); scene.add(tip);
      const meso = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xe0b860, roughness: 0.45, clearcoat: 0.6 })); meso.scale.set(0.15, 0.045, 0.03); meso.position.set(0.18, -0.21, -0.06); meso.rotation.z = 0.12; scene.add(meso);
      const tool = new THREE.Group(); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0x9aa4ae, metalness: 0.9, roughness: 0.25 })); shaft.rotation.x = Math.PI / 2 - 0.5; shaft.position.set(0.12, 0.12, 0.3); tool.add(shaft);
      const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.04, 10), new THREE.MeshStandardMaterial({ color: 0x404850, metalness: 0.9, roughness: 0.3 })); tool.add(jaw); scene.add(tool);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ visible: false })); plane.position.z = -0.03; scene.add(plane);
      const steps = [{ t: '2) Apendiksin <b>ucunu</b> tut ve kaldır (ucuna tıkla).', at: () => curve.getPoint(1), tol: 0.06, name: 'Uç tutuldu, apendiks kaldırıldı' },
        { t: '3) Mezoapendiksi koagüle et (sarı yağlı dokuya tıkla).', at: () => meso.position, tol: 0.1, name: 'Mezoapendiks koagüle edildi (a. appendicularis)' },
        { t: '4) <b>Kökün</b> hemen üstüne 1. klips (çekuma yakın).', at: () => curve.getPoint(0.08), tol: 0.05, name: 'Köke 1. klips' },
        { t: '5) Biraz uzağına 2. klips.', at: () => curve.getPoint(0.3), tol: 0.06, name: '2. klips' },
        { t: '6) İki klipsin <b>arasından</b> kes.', at: () => curve.getPoint(0.19), tol: 0.045, name: 'Apendiks kesildi, endobag ile çıkarılıyor' }];
      window.__procDbg = { cam, steps, jaw, get si() { return si; } };
      let si = 0, miss = 0; S.task.innerHTML = steps[0].t; hint.textContent = 'Fare: aleti yönet · Sol tık: uygula';
      const clipM = new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 1, roughness: 0.2 });
      let lift = 0, gone = 0;
      cv.onmousemove = (e) => { const h = pickOn([plane], e); if (h) { jaw.position.copy(h.point); jaw.position.z = 0.02; jaw.lookAt(h.point.clone().add(new THREE.Vector3(0, 0, -1))); shaft.position.set(h.point.x + 0.12, h.point.y + 0.16, 0.32); shaft.lookAt(h.point); shaft.rotateX(Math.PI / 2); } };
      cv.onclick = () => {
        if (si >= steps.length) return; const s = steps[si], d = Math.hypot(jaw.position.x - s.at().x, jaw.position.y - s.at().y);
        if (d > s.tol) { miss++; logLine(S.log, false, si >= 2 && si <= 3 && d < s.tol * 2.5 ? 'Klips yanlış yere: kök güdüğü uzun kalır/çekum yaralanır' : 'Doku ıskalandı'); return; }
        logLine(S.log, true, s.name);
        if (si === 0) lift = 1;
        if (si === 1) meso.material.color.set(0x8a6a3a);
        if (si === 2 || si === 3) { const cl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.012), clipM); cl.position.copy(s.at()); cl.position.z += 0.01; const tg = curve.getTangent(si === 2 ? 0.08 : 0.3); cl.rotation.z = Math.atan2(tg.y, tg.x); scene.add(cl); }
        if (si === 4) gone = 1;
        si++; if (si < steps.length) S.task.innerHTML = steps[si].t;
        else setTimeout(() => finish(score + Math.max(0, 70 - miss * 8), `Apendiks çıkarıldı. Iskalama: ${miss}. Güdük iki klipsle güvende; hasta yarın taburcu olabilir.`), 1600);
      };
      cur = { tick() { if (lift) { app.position.y += (0.05 - app.position.y) * 0.05; tip.position.y = curve.getPoint(1).y + app.position.y; }
        if (gone) { gone += 0.02; app.position.x += 0.01; tip.position.x += 0.01; app.material.opacity = tip.material.opacity = Math.max(0, 1 - gone * 0.5); app.material.transparent = tip.material.transparent = true; }
        cam.position.x = Math.sin(performance.now() / 900) * 0.01; } };
    }
  }

  // vaka metninden uygun girişimi seç
  function kindFor(c) {
    const t = JSON.stringify(c).toLocaleLowerCase('tr-TR');
    if (/pnömotoraks|pnomotoraks|hemotoraks|göğüs tüpü|tüp torakostomi/.test(t)) return 'tube';
    if (/apandisit|appendisit|sağ alt kadran/.test(t)) return 'appy';
    if (/fast|serbest sıvı|dalak|karaciğer laserasyonu|ektopik|künt karın|trafik kazası|düştü/.test(t)) return 'usg';
    return null;
  }
  const NAMES = { usg: 'FAST USG', tube: 'Göğüs tüpü takma', appy: 'Laparoskopik apendektomi' };
  return {
    kindFor, NAMES,
    // c: vaka; dönen söz {score, ok}
    run(kind, c) {
      return new Promise((res) => {
        resolveFn = res; const cc = { age: c.age || 40, sex: c.sex || '', cc: c.cc || '', fluid: /serbest sıvı|dalak|laserasyon|ektopik|hipotansi|şok/i.test(JSON.stringify(c)) };
        if (kind === 'usg') usg(cc); else if (kind === 'tube') tube(cc); else appy(cc);
      });
    },
    get open() { return root.classList.contains('on'); },
  };
}
