// SANTRAL VENÖZ KATETER (USG eşliğinde, Seldinger): sağ internal juguler ya da sağ femoral ven.
// Diyaliz vakasında (c.dial) çift lümenli hemodiyaliz kateteri takılır ve hasta CVVHD cihazına bağlanır;
// cihaz ayarlarını hemşire Ece yapar. Ölçüler santimetre; USG görüntüsü probun gerçek konumundan hesaplanır:
// enine kesit, ekranın solu hastanın sağı (işaret), ven basınca kapanır, arter atar ve kapanmaz.
import * as THREE from 'three';

const R = Math.random;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function cvcSim(E, c) {
  const { G, open, patient, sidePanel, logLine, finish, view, hint, cv, setCur, setCleanup, setShift } = E;
  open(); const scene = E.scene(), cam = E.cam();
  const dial = !!c.forceDial || !!(c.raw && c.raw.dial) || /diyaliz|cvvhd|crrt|hemodiyaliz/.test(c.tx || '');
  const pref = (c.raw && c.raw.cvcPref) || (dial ? ['ij', 'fem'] : /arrest|kardiyak arrest|kpr|koagülopati|inr/.test(c.tx || '') ? ['fem', 'ij'] : ['ij', 'fem']);
  const F = c.raw && c.raw.obese ? 1.45 : 1;
  const P = patient(); scene.updateMatrixWorld(true);
  const HM = []; if (P.human) P.human.traverse((o) => { if (o.isSkinnedMesh && /body/i.test(o.name + (o.material && o.material.name))) HM.push(o); });
  let pants = null; if (P.human) P.human.traverse((o) => { if (o.isSkinnedMesh && /pants|trouser|jean/i.test(o.name + (o.material && o.material.name))) pants = o; });
  const HIT = HM.length ? HM : [P.torso, P.pelvis];
  // yükseklik haritası: iskeletli derinin (ve pantolonun) pozlu üçgenleri bir kez ızgaraya işlenir → örtü ve deri hizası hızlı
  function heightMap(x0, z0, w, d, cell = 0.004, meshes = HIT, dil = 0) {
    const nx = Math.ceil(w / cell) + 1, nz = Math.ceil(d / cell) + 1, Hm = new Float32Array(nx * nz).fill(-1), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const m of meshes) { const g = m.geometry, ix = g.index, n = ix ? ix.count : g.attributes.position.count; m.updateMatrixWorld(true);
      const cache = new Map(); const vp = (i) => { let c = cache.get(i); if (!c) { c = new THREE.Vector3(); m.getVertexPosition(i, c); c.applyMatrix4(m.matrixWorld); cache.set(i, c); } return c; };
      for (let t = 0; t < n; t += 3) { const a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t + 1) : t + 1, cc = ix ? ix.getX(t + 2) : t + 2;
        const A0 = vp(a), B0 = vp(b), C0 = vp(cc);
        const mnx = Math.min(A0.x, B0.x, C0.x), mxx = Math.max(A0.x, B0.x, C0.x), mnz = Math.min(A0.z, B0.z, C0.z), mxz = Math.max(A0.z, B0.z, C0.z);
        if (mxx < x0 || mnx > x0 + w || mxz < z0 || mnz > z0 + d) continue;
        const i0 = Math.max(0, Math.floor((mnx - x0) / cell)), i1 = Math.min(nx - 1, Math.ceil((mxx - x0) / cell)), j0 = Math.max(0, Math.floor((mnz - z0) / cell)), j1 = Math.min(nz - 1, Math.ceil((mxz - z0) / cell));
        const den = (B0.z - C0.z) * (A0.x - C0.x) + (C0.x - B0.x) * (A0.z - C0.z); if (Math.abs(den) < 1e-12) continue;
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const px = x0 + i * cell, pz = z0 + j * cell;
          const l1 = ((B0.z - C0.z) * (px - C0.x) + (C0.x - B0.x) * (pz - C0.z)) / den, l2 = ((C0.z - A0.z) * (px - C0.x) + (A0.x - C0.x) * (pz - C0.z)) / den, l3 = 1 - l1 - l2;
          if (l1 < -0.02 || l2 < -0.02 || l3 < -0.02) continue; const y = l1 * A0.y + l2 * B0.y + l3 * C0.y, k = i * nz + j; if (y > Hm[k]) Hm[k] = y; } } }
    if (dil) { const H2 = Hm.slice(); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { let m = H2[i * nz + j];
      for (let a = -dil; a <= dil; a++) for (let b = -dil; b <= dil; b++) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < nx && jj < nz) m = Math.max(m, H2[ii * nz + jj]); } Hm[i * nz + j] = m; } }
    return { at(x, z) { const i = clamp(Math.round((x - x0) / cell), 0, nx - 1), j = clamp(Math.round((z - z0) / cell), 0, nz - 1); const y = Hm[i * nz + j]; return y < 0 ? 0.005 : y; } };
  }
  // vücuda oturan steril örtü: pencere (win) açık kalır; inside=true ise yalnız pencere (antiseptik boyası)
  function drape(hm, x0, z0, w, d, win, mat, lift, inside = false, n = 70) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const x = x0 + w * i / n, z = z0 + d * j / n; pos.push(x, Math.max(0.006, hm.at(x, z)) + lift, z); uv.push(i / n * 4, j / n * 4); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const cx = x0 + w * (i + 0.5) / n, cz = z0 + d * (j + 0.5) / n, inW = Math.abs(cx - win.x) < win.w / 2 && Math.abs(cz - win.z) < win.d / 2;
      if (inW !== inside) continue; const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  }
  const clothTex = (() => { const c2 = document.createElement('canvas'); c2.width = c2.height = 128; const x = c2.getContext('2d'); x.fillStyle = '#3f7f8c'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${R() < 0.5 ? 255 : 0},${R() < 0.5 ? 255 : 0},255,0.05)`; x.fillRect(R() * 128, R() * 128, 2, 1); } const t = new THREE.CanvasTexture(c2); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  let HMAP = null, WIN = null, DMAP = null, DZ = null;
  const rc = new THREE.Raycaster();
  const skinY = (x, z) => { if (HMAP && WIN && Math.abs(x - WIN.x) < 0.12 && Math.abs(z - WIN.z) < 0.12) return HMAP.at(x, z); rc.set(new THREE.Vector3(x, 1, z), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObjects(HIT, false)[0]; return h ? h.point.y : 0.2; };
  // iskeletten yer işaretleri (insan modeli yoksa elipsoid gövdeye göre)
  const B = P.bones || {}, wp = (k) => (B[k] ? B[k].getWorldPosition(new THREE.Vector3()) : null);
  const hipR = wp('RightUpLeg'), hipL = wp('LeftUpLeg'), neck = wp('Neck'), shR = wp('RightShoulder'), head = wp('Head');
  const RS = hipR && hipL ? Math.sign(hipR.x - hipL.x) || -1 : -1;   // hastanın sağı hangi x yönünde
  const L = {
    ij: { x: (neck ? neck.x : 0) + RS * 0.034, z: shR ? shR.z - 0.045 : -0.42 },
    fem: { x: hipR ? hipR.x * 0.7 : RS * 0.075, z: hipR ? hipR.z + 0.035 : 0.42 },
  };
  const ligZ = hipR ? hipR.z - 0.005 : 0.385;   // inguinal ligament (SIAS – pubik tüberkül hattı)
  if (dial) L.fem.z += 0.005;

  // ---------- USG ekranı (kendi tuvali) ----------
  const usc = document.createElement('canvas'); usc.width = 380; usc.height = 300;
  usc.style.cssText = 'position:absolute;right:18px;top:18px;width:380px;height:300px;border:1px solid #24394b;border-radius:4px;background:#000;display:none';
  const usl = document.createElement('div'); usl.style.cssText = 'position:absolute;right:18px;top:322px;width:380px;font:600 13px Rajdhani,sans-serif;letter-spacing:.1em;color:#9fb4c6;text-align:center;display:none';
  const sch = document.createElement('canvas'); sch.width = 380; sch.height = 150;
  sch.style.cssText = 'position:absolute;right:18px;top:346px;width:380px;height:150px;border:1px solid #3a2a12;border-radius:4px;background:#0a0c10;display:none';
  view.append(usc, usl, sch);
  const ug = usc.getContext('2d');
  const noise = document.createElement('canvas'); noise.width = 380; noise.height = 300;
  { const n = noise.getContext('2d'), im = n.createImageData(380, 300); for (let i = 0; i < im.data.length; i += 4) { const v = 70 + R() * 185 * (R() < 0.85 ? 0.75 : 1); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } n.putImageData(im, 0, 0); }
  const tmp = document.createElement('canvas'); tmp.width = 380; tmp.height = 300; const tg = tmp.getContext('2d');

  // ---------- sahne nesneleri ----------
  const steel = new THREE.MeshStandardMaterial({ color: 0xd6dde2, metalness: 0.95, roughness: 0.2 });
  const probe = new THREE.Group();
  { const head0 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.012), new THREE.MeshStandardMaterial({ color: 0x1d242b, roughness: 0.5 })); head0.position.y = 0.006; probe.add(head0);
    const body0 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.085, 0.022), new THREE.MeshStandardMaterial({ color: 0xe9edf0, roughness: 0.4 })); body0.position.y = 0.054; probe.add(body0);
    const mk = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.01, 0.024), new THREE.MeshBasicMaterial({ color: 0x19f0ff })); mk.position.set(-0.016 * -RS, 0.03, 0); probe.add(mk);   // işaret: hastanın sağı
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.25, 8), new THREE.MeshStandardMaterial({ color: 0x2a2f35 })); cable.position.y = 0.2; probe.add(cable);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.11, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xbfe3f2, transparent: true, opacity: 0.35, roughness: 0.2, side: THREE.DoubleSide })); sleeve.position.y = 0.06; sleeve.visible = false; probe.add(sleeve); probe.userData.sleeve = sleeve; }
  probe.visible = false; scene.add(probe);
  const ndl = new THREE.Group();
  { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 0.07, 8), steel); sh.position.y = 0.035; ndl.add(sh);
    const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.012, 12), new THREE.MeshStandardMaterial({ color: 0x2e8b57 })); hubM.position.y = 0.076; ndl.add(hubM);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.06, 16), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, roughness: 0.1 })); barrel.position.y = 0.112; ndl.add(barrel);
    const blood = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.001, 16), new THREE.MeshBasicMaterial({ color: 0x5a0710 })); blood.position.y = 0.084; ndl.add(blood); ndl.userData.blood = blood;
    const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 16), new THREE.MeshStandardMaterial({ color: 0x333333 })); plunger.position.y = 0.086; ndl.add(plunger); ndl.userData.plunger = plunger;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.07, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd })); rod.position.y = 0.12; ndl.add(rod); ndl.userData.rod = rod; }
  ndl.visible = false; scene.add(ndl);
  const wireM = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 1, 6), new THREE.MeshStandardMaterial({ color: 0x9fb8c8, metalness: 0.6, roughness: 0.3 })); wireM.visible = false; scene.add(wireM);
  const dilM = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0026, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0x3b6fd8, roughness: 0.4 })); dilM.visible = false; scene.add(dilM);
  const cath = new THREE.Group(); cath.visible = false; scene.add(cath);
  const cathTube = new THREE.Mesh(new THREE.CylinderGeometry(dial ? 0.0023 : 0.0013, dial ? 0.0023 : 0.0013, 1, 12), new THREE.MeshStandardMaterial({ color: dial ? 0xf1f4f6 : 0xf5f7f8, roughness: 0.35 })); cath.add(cathTube);
  const hubs = [];
  function lineMesh(pts, r, col) { return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })); }

  // ---------- durum ----------
  let site = null, X0 = null, sgn = 1, pX = 0, pZ = 0, pW = 0, comp = 0, scanT = 0, inst = null, mode = 'none', score = 0, schUsed = false, showSch = false;
  const keys = {};
  const kd = (e) => { keys[e.code] = true; if (e.code === 'KeyH' && (mode === 'needle' || mode === 'scan')) { showSch = !showSch; sch.style.display = showSch ? 'block' : 'none'; if (showSch && !schUsed) { schUsed = true; logLine(S.log, false, 'Şema açıldı (gerçekte yok): −5'); } } };
  const ku = (e) => { keys[e.code] = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  setCleanup(() => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); usc.remove(); usl.remove(); sch.remove(); cv.onmousemove = cv.onmousedown = cv.onmouseup = cv.oncontextmenu = cv.onclick = null; });

  // hastaya göre anatomi (cm, x: sahne x*100 ile aynı yön, derinlik deriden)
  const A = {};
  function anat() {
    const mx = RS * -1;   // medial yön (+x hastanın solu ise RS=-1 → medial +)
    if (site === 'ij') {
      const vx = L.ij.x * 100 + (R() - 0.5) * 0.6;
      A.vein = { x: vx, d: 1.35 * F, a: 0.8, b: 0.55, name: 'İJV' };
      A.art = { x: vx + mx * (1.05 + R() * 0.35), d: 1.95 * F, r: 0.34, name: 'KA' };   // karotis: medial ve biraz derin, kısmen arkada
      A.muscle = { d0: 0.25 * F, d1: 0.85 * F };   // SKM
      A.thy = { x: L.ij.x * 100 + mx * 2.4, d: 0.5, w: 1.6, h: 1.6 };
      A.pleura = 3.6 * F; A.depth = 4; A.wire = [12, 18]; A.cathD = dial ? [14, 16] : [14, 17]; A.vein.b *= 1;
    } else {
      const vx = L.fem.x * 100 + (R() - 0.5) * 0.5;
      A.vein = { x: vx, d: 2.3 * F, a: 0.62, b: 0.48, name: 'FV' };
      A.art = { x: vx - mx * 1.25, d: 2.15 * F, r: 0.42, name: 'FA' };   // femoral arter lateralde
      A.nerve = { x: vx - mx * 2.5, d: 1.9 * F };
      A.depth = 5 * Math.max(1, F * 0.9); A.wire = [15, 25]; A.cathD = dial ? [20, 25] : [15, 21];
    }
  }
  const veinB = () => A.vein.b * (site === 'ij' && trend ? 1.35 : 1) * (1 + 0.08 * Math.sin(performance.now() / 900)) * (1 - 0.92 * comp) * (1 - tent * 0.6);
  const artR = () => A.art.r * (1 + 0.07 * Math.max(0, Math.sin(performance.now() / 130)));
  let trend = false, tent = 0;

  // ---------- iğne (USG çerçevesi: u yanal cm, v derinlik cm, w prob düzlemine dik cm) ----------
  const N = { d: 0, th: 0.75, ph: 0, u0: 0, lock: false, inV: false, flash: false, back: false, art: false, artHits: 0, passes: 1, wasIn: false, ptx: false, high: false, adv: 0 };
  const tipAt = (d) => ({ u: N.u0 + d * Math.cos(N.th) * Math.sin(N.ph), v: d * Math.sin(N.th), w: -1 + d * Math.cos(N.th) * Math.cos(N.ph) });
  const inVein = (q) => { const b = veinB(); return ((q.u - (A.vein.x - pX)) / A.vein.a) ** 2 + ((q.v - A.vein.d) / Math.max(0.05, b)) ** 2 < 1; };
  const inArt = (q) => Math.hypot(q.u - (A.art.x - pX), q.v - A.art.d) < artR();
  // dünya: USG çerçevesi → sahne
  const toW = (q) => new THREE.Vector3(X0.x + q.u / 100, X0.y - q.v / 100, X0.z + sgn * q.w / 100);
  const ndir = () => new THREE.Vector3(Math.cos(N.th) * Math.sin(N.ph), -Math.sin(N.th), sgn * Math.cos(N.th) * Math.cos(N.ph)).normalize();
  const entry = () => { const e = toW({ u: N.u0, v: 0, w: -1 }); e.y = skinY(e.x, e.z); return e; };
  const placeAlong = (obj, len, d, back = 0) => { const dv = ndir(), e = entry(); obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv); obj.scale.set(1, len, 1); obj.position.copy(e).addScaledVector(dv, d / 100 - len / 2 - back); };
  function placeNeedle() { const dv = ndir(), e = entry(); ndl.visible = true; ndl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().negate()); ndl.position.copy(e).addScaledVector(dv, N.d / 100); }

  // ---------- USG çizimi ----------
  function drawUS(extra) {
    const W = 380, H = 300, D = A.depth, sy = (v) => 14 + (v / D) * (H - 24);
    const X = (u) => W / 2 - (u * RS) / 4.2 * W;   // ekran solu = hastanın sağı (RS yönü)
    tg.globalCompositeOperation = 'source-over'; tg.fillStyle = '#000'; tg.fillRect(0, 0, W, H);
    const grad = tg.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#9a9a9a'); grad.addColorStop(0.08, '#d0d0d0'); grad.addColorStop(1, '#4a4a4a'); tg.fillStyle = grad; tg.fillRect(0, 0, W, H);
    const ell = (u, v, a, b, col) => { tg.fillStyle = col; tg.beginPath(); tg.ellipse(X(u), sy(v), Math.max(1, Math.abs(X(u + a) - X(u))), Math.max(0.5, sy(v + b) - sy(v)), 0, 0, 7); tg.fill(); };
    if (site === 'ij') {
      tg.fillStyle = '#7d7d7d'; tg.beginPath(); tg.moveTo(0, sy(A.muscle.d0)); tg.bezierCurveTo(W * 0.3, sy(A.muscle.d0 - 0.1), W * 0.7, sy(A.muscle.d0 + 0.05), W, sy(A.muscle.d0 + 0.2)); tg.lineTo(W, sy(A.muscle.d1 + 0.3)); tg.bezierCurveTo(W * 0.6, sy(A.muscle.d1), W * 0.3, sy(A.muscle.d1 + 0.1), 0, sy(A.muscle.d1)); tg.fill();   // SKM (hipoekoik kas)
      ell(A.thy.x - pX, A.thy.d + 0.8, A.thy.w, 0.9, '#e6e6e6');
      tg.fillStyle = '#5a5a5a'; tg.fillRect(0, sy(A.pleura), W, H);   // derin: prevertebral / plevra
    } else {
      tg.fillStyle = '#8c8c8c'; tg.fillRect(0, sy(1.3 * F), W, 6);   // fasya lata
      ell(A.nerve.x - pX, A.nerve.d, 0.45, 0.3, '#f0f0f0');   // sinir: bal peteği, parlak
      tg.fillStyle = '#6a6a6a'; tg.fillRect(0, sy(A.depth * 0.82), W, H);
    }
    ell(A.art.x - pX, A.art.d, artR(), artR(), '#060606');
    ell(A.vein.x - pX, A.vein.d, A.vein.a, veinB(), '#030303');
    tg.globalCompositeOperation = 'multiply'; tg.drawImage(noise, (scanT * 37 | 0) % 7 - 3, 0); tg.globalCompositeOperation = 'source-over';
    // arter ve ven duvarları (parlak), arka akustik güçlenme
    tg.strokeStyle = 'rgba(255,255,255,0.75)'; tg.lineWidth = 2;
    tg.beginPath(); tg.ellipse(X(A.art.x - pX), sy(A.art.d), Math.abs(X(A.art.x - pX + artR()) - X(A.art.x - pX)), sy(A.art.d + artR()) - sy(A.art.d), 0, 0, 7); tg.stroke();
    tg.strokeStyle = 'rgba(255,255,255,0.4)'; tg.lineWidth = 1.2;
    tg.beginPath(); tg.ellipse(X(A.vein.x - pX), sy(A.vein.d), Math.abs(X(A.vein.x - pX + A.vein.a) - X(A.vein.x - pX)), Math.max(0.5, sy(A.vein.d + veinB()) - sy(A.vein.d)), 0, 0, 7); tg.stroke();
    tg.fillStyle = 'rgba(255,255,255,0.08)'; tg.fillRect(X(A.vein.x - pX) - 22, sy(A.vein.d + veinB()), 44, H);
    if (extra) extra(tg, X, sy);
    ug.drawImage(tmp, 0, 0);
    ug.fillStyle = '#19f0ff'; ug.font = 'bold 13px sans-serif'; ug.fillText('●', 8, 14); ug.fillStyle = '#9fb4c6'; ug.font = '11px sans-serif'; ug.fillText(`L12-4 · ${D.toFixed(0)} cm · ${site === 'ij' ? 'SAĞ BOYUN' : 'SAĞ KASIK'} · enine`, 26, 14);
    for (let i = 1; i < D; i++) { ug.fillStyle = '#9fb4c6'; ug.fillRect(W - 8, sy(i), 6, 1); }
    ug.strokeStyle = 'rgba(255,216,74,0.35)'; ug.setLineDash([4, 5]); ug.beginPath(); ug.moveTo(W / 2, 18); ug.lineTo(W / 2, H); ug.stroke(); ug.setLineDash([]);   // orta çizgi
  }
  function drawSch() {   // uzunlamasına şema: derinlik × w (gerçekte görünmez)
    const g = sch.getContext('2d'), W = 380, H = 150, sw = (w) => 40 + (w + 1.5) / 6 * (W - 60), sv = (v) => 12 + v / A.depth * (H - 20);
    g.fillStyle = '#0a0c10'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a2a22'; g.fillRect(0, sv(0), W, H);
    g.fillStyle = '#3a0d12'; g.fillRect(0, sv(A.vein.d - veinB()), W, sv(A.vein.d + veinB()) - sv(A.vein.d - veinB()));
    g.fillStyle = '#c8262c55'; g.fillRect(0, sv(A.art.d - A.art.r), W, sv(A.art.d + A.art.r) - sv(A.art.d - A.art.r));
    g.strokeStyle = '#ffd84a'; g.beginPath(); g.moveTo(sw(pW), 0); g.lineTo(sw(pW), H); g.stroke();
    if (site === 'fem') { g.strokeStyle = '#8fd8ee'; g.setLineDash([3, 3]); const lw = ((pZ - ligZ) * 100) * -1; g.beginPath(); g.moveTo(sw(lw), 0); g.lineTo(sw(lw), H); g.stroke(); g.setLineDash([]); g.fillStyle = '#8fd8ee'; g.fillText('lig.', sw(lw) + 3, 10); }
    const q = tipAt(N.d); g.strokeStyle = '#e8eef2'; g.lineWidth = 2; g.beginPath(); g.moveTo(sw(-1), sv(0)); g.lineTo(sw(q.w), sv(q.v)); g.stroke(); g.lineWidth = 1;
    g.fillStyle = '#9fb4c6'; g.font = '11px sans-serif'; g.fillText(`ŞEMA (gerçekte yok) · uç ${q.v.toFixed(1)} cm derin · ven ${A.vein.d.toFixed(1)} cm`, 6, H - 6);
  }

  // ---------- yan panel / akış ----------
  const S = sidePanel(dial ? 'DİYALİZ KATETERİ + CVVHD' : 'SANTRAL VENÖZ KATETER', `${c.age} yaş · ${c.sex} · ${c.cc}`, '1) Kateter yerini seç.');
  hint.textContent = '';
  cam.position.set(0.55, 0.9, 0.1); cam.lookAt(0, 0.1, 0);
  const SITES = [['ij', 'Sağ internal juguler ven (USG)'], ['fem', 'Sağ femoral ven (USG)'], ['sub', 'Sol subklavyen ven (landmark)']];
  S.ctl.innerHTML = SITES.map(([k, t]) => `<button class="btn" data-s="${k}">${t}</button>`).join('');
  S.ctl.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => {
    const k = b.dataset.s;
    if (k === 'sub') { score -= 6; logLine(S.log, false, dial ? 'Subklavyen: diyalizde santral ven darlığı yapar (ileride AV fistül kolunu bozar); USG ile de zor. Başka yer seç.' : 'Subklavyen: kanama basıyla durdurulamaz, pnömotoraks riski yüksek; bu hastada USG ile juguler/femoral daha güvenli.'); b.classList.add('done'); return; }
    site = k; score += k === pref[0] ? 10 : 6;
    const why = k === 'ij' ? (dial ? 'Sağ juguler: diyaliz kateterinde ilk tercih (düz yol, düşük disfonksiyon ve tromboz)' : 'Sağ juguler: enfeksiyon riski düşük, USG ile kolay, kanama basıyla kontrol edilir') : (pref[0] === 'fem' ? 'Femoral: KPR/koagülopatide uygun, göğüs ve havayoluyla çakışmaz' : 'Femoral: hızlı ve güvenli; enfeksiyon/tromboz riski juguler’den yüksek, hasta yatağa bağımlı kalır');
    logLine(S.log, k === pref[0], why); begin();
  }));

  // juguler pozisyonu: baş karşı tarafa (hastanın soluna) ~35° döner, boyun hafif ekstansiyonda → sağ boyun ve SKM üçgeni açılır.
  // rotH ekseni insanın bağ pozu uzayında: y yukarı, z ön, x insanın solu (+y dönüşü yüzü sola çevirir, −x dönüşü çeneyi kaldırır)
  function headPose() {
    if (!P.rotH) return; const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
    try { P.rotH('Neck', X, -0.16); P.rotH('Neck', Y, 0.24, false); P.rotH('Head', Y, 0.38); P.rotH('Head', X, -0.1, false); } catch (e) {}
    scene.updateMatrixWorld(true);
  }
  function begin() {
    sgn = site === 'ij' ? 1 : -1;
    const Ls = L[site]; pX = Ls.x * 100; pZ = Ls.z; anat();
    if (site === 'ij') headPose();
    if (site === 'fem' && pants) {   // kasık açılır: kıyafet altındaki deri modelde yok → giysi yüzeyi deri tonuyla, çevresi steril örtüyle
      pants.material = new THREE.MeshStandardMaterial({ color: 0xd9a888, roughness: 0.62 }); HIT.push(pants); }
    WIN = site === 'ij' ? { x: Ls.x - RS * 0.005, z: Ls.z, w: 0.09, d: 0.11 } : { x: Ls.x - RS * 0.005, z: Ls.z - 0.005, w: 0.1, d: 0.1 };
    HMAP = heightMap(WIN.x - 0.3, WIN.z - 0.3, 0.6, 0.6);
    const ALL = []; if (P.human) P.human.traverse((o) => { if (o.isSkinnedMesh && !/eye|teeth|lash|brow|high-poly/i.test(o.name)) ALL.push(o); });
    DZ = site === 'ij' ? [WIN.z - 0.075, 0.45] : [WIN.z - 0.32, 0.62];   // juguler: örtü başı kapatmaz (pozisyon görünsün)
    DMAP = heightMap(WIN.x - 0.3, DZ[0], 0.6, DZ[1], 0.006, ALL.length ? ALL : HIT, 2);
    const y0 = skinY(Ls.x, Ls.z); X0 = new THREE.Vector3(Ls.x, y0, Ls.z);
    if (setShift) setShift(0.16);
    if (site === 'ij') { cam.position.set(Ls.x + RS * 0.4, y0 + 0.47, Ls.z - 0.2); cam.lookAt(Ls.x + RS * 0.01, y0 - 0.01, Ls.z + 0.01); }
    else { cam.position.set(Ls.x + RS * 0.3, y0 + 0.4, Ls.z + 0.2); cam.lookAt(Ls.x, y0 - 0.02, Ls.z - 0.01); }
    // yer işaretleri: IJ → SKM'nin iki başı + klavikula; femoral → inguinal ligament (SIAS–pubik tüberkül)
    const lm = new THREE.LineBasicMaterial({ color: 0x19f0ff, transparent: true, opacity: 0.55, depthTest: false });
    const onSkin = (x, z) => new THREE.Vector3(x, skinY(x, z) + 0.002, z);
    const poly = (pts) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lm); l.renderOrder = 7; scene.add(l); };
    if (site === 'ij') {
      const cl = Ls.z + 0.045, mdx = RS * -1;
      const seg = (x0, z0, x1, z1) => { const a = []; for (let t = 0; t <= 1.001; t += 0.1) a.push(onSkin(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)); poly(a); };
      seg(Ls.x + mdx * 0.022, cl, Ls.x + mdx * 0.012, Ls.z - 0.07);    // sternal baş
      seg(Ls.x - mdx * 0.022, cl, Ls.x + mdx * 0.004, Ls.z - 0.07);    // klavikular baş
      seg(Ls.x + mdx * 0.03, cl + 0.004, Ls.x - mdx * 0.08, cl + 0.01); // klavikula
    } else {
      const a = []; for (let t = 0; t <= 1.001; t += 0.05) { const x = Ls.x + RS * 0.05 + (RS * -1) * 0.14 * t; a.push(onSkin(x, ligZ - 0.02 + 0.03 * t)); } poly(a);
    }
    prep();
  }

  // hazırlık sırası
  function prep() {
    const ORD = [
      site === 'ij' ? 'Pozisyon: Trendelenburg 10–15°, baş hafif karşı tarafa' : 'Pozisyon: sırtüstü, bacak hafif abdüksiyon + dış rotasyon',
      'El hijyeni + maksimal steril bariyer (bone, maske, steril önlük, eldiven, tam boy örtü)',
      'Klorheksidin-alkol ile cilt antisepsisi, kurumasını bekle',
      'USG probuna steril kılıf ve steril jel',
      dial ? 'Kateter lümenlerini serum fizyolojik ile doldur, klempleri kapat' : 'Kateter lümenlerini serum fizyolojik ile doldur (hava embolisi önlemi)'];
    S.task.innerHTML = '2) Hazırlığı <b>doğru sırayla</b> yap.';
    const sh = ORD.map((t, i) => ({ t, i })).sort(() => R() - 0.5); let nx = 0, wr = 0;
    S.ctl.innerHTML = sh.map((s) => `<button class="btn" data-i="${s.i}">${s.t}</button>`).join('');
    S.ctl.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.i; if (i !== nx) { wr++; logLine(S.log, false, 'Sıra yanlış: önce "' + ORD[nx] + '"'); return; }
      b.classList.add('done'); nx++;
      if (i === 0 && site === 'ij') trend = true;
      if (i === 1) drape(DMAP, WIN.x - 0.3, DZ[0], 0.6, DZ[1], WIN, new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.95, side: THREE.DoubleSide }), 0.008);
      if (i === 2) drape(HMAP, WIN.x - WIN.w / 2, WIN.z - WIN.d / 2, WIN.w, WIN.d, { x: WIN.x, z: WIN.z, w: WIN.w * 0.98, d: WIN.d * 0.98 }, new THREE.MeshStandardMaterial({ color: 0xd2763a, transparent: true, opacity: 0.32, roughness: 0.3, depthWrite: false }), 0.0012, true, 30);
      if (i === 3) probe.userData.sleeve.visible = true;
      if (nx === ORD.length) { score += Math.max(0, 10 - wr * 3); logLine(S.log, wr === 0, `Hazırlık tamam${wr ? ` (${wr} sıra hatası)` : ''}`); scan(); }
    }));
  }

  // serbest tarama: prob fareyi izler, Space bastır, venü ortala
  function scan() {
    mode = 'scan'; usc.style.display = 'block'; usl.style.display = 'block'; probe.visible = true;
    S.task.innerHTML = '3) Probu deride gezdir, <b>veni</b> bul ve görüntünün <b>ortasına</b> al. <b>Space</b> basılı: bastır (ven kapanır, arter kapanmaz ve atar). Hazırsan <b>Bu ven ▸</b>.';
    S.ctl.innerHTML = '<button class="btn go" data-a="ok">Bu ven ▸ (iğneye geç)</button>';
    hint.textContent = 'Fare: prob · Space: bastır · H: şema (−5)';
    let pressed = false;
    cv.onmousemove = (e) => { if (mode !== 'scan') return; const r = cv.getBoundingClientRect(), m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      rc.setFromCamera(m, cam); const h = rc.intersectObjects(HIT, false)[0]; if (!h) return; const Ls = L[site];
      const x = clamp(h.point.x, Ls.x - 0.05, Ls.x + 0.05), z = clamp(h.point.z, Ls.z - 0.04, Ls.z + 0.04); pX = x * 100; pZ = z; X0.set(x, skinY(x, z), z); };
    S.ctl.querySelector('[data-a=ok]').onclick = () => {
      const off = A.vein.x - pX, offA = A.art.x - pX;
      if (Math.abs(offA) < A.art.r && Math.abs(off) > A.vein.a * 0.6) { score -= 5; logLine(S.log, false, 'Ortadaki yapı ARTER: atıyor, bastırınca kapanmıyor. Veni yeniden bul.'); return; }
      if (Math.abs(off) > 0.45) { logLine(S.log, false, `Ven ortada değil (${(off * 10).toFixed(0)} mm kayık). Probu kaydır.`); return; }
      score += pressed ? 10 : 6; logLine(S.log, pressed, pressed ? 'Ven doğrulandı: bastırınca kapanıyor, arter ayrı ve pulsatil' : 'Ven ortalandı (bastırma testi yapılmadı: −4)');
      if (site === 'fem' && pZ < ligZ + 0.01) { score -= 6; logLine(S.log, false, 'Prob inguinal ligamentin üstünde/çok yakın: ligament üstü ponksiyon retroperitoneal kanama yapar'); }
      needle();
    };
    cur.tick2 = () => { const want = keys.Space ? 1 : 0; comp += (want - comp) * 0.25; if (comp > 0.7) pressed = true; scanT++;
      probe.position.set(X0.x, X0.y, X0.z); probe.rotation.set(0, 0, 0); probe.translateY(-0.002 * comp);
      drawUS(); usl.textContent = comp > 0.5 ? 'BASTIRILIYOR' : 'ENİNE KESİT · SOL = HASTANIN SAĞI'; if (showSch) drawSch(); };
  }

  // iğne: dışarıdan-düzlem (out-of-plane), uç takibi W/S ile
  function needle() {
    mode = 'needle';
    S.task.innerHTML = `4) Lokal anestezi, sonra iğne. Prob düzleminin ${site === 'ij' ? 'baş' : 'ayak'} tarafından gir. <b>Fare yukarı/aşağı</b>: açı · <b>sağ/sol</b>: yön · <b>Sol tık basılı</b>: ilerlet (şırıngada aspirasyonla) · <b>Sağ tık</b>: geri · <b>W/S</b>: probu kaydırıp ucu izle. Kan gelince bırak.`;
    S.ctl.innerHTML = '<button class="btn" data-a="lido">Lidokain ile cilt + cilt altı</button><div class="lpg" style="font:13px/1.5 inherit;padding:8px;border:1px solid #1d3346;border-radius:8px;background:#0c1620"><span data-v></span></div>';
    let lido = false; const lv = S.ctl.querySelector('[data-v]');
    S.ctl.querySelector('[data-a=lido]').onclick = (e) => { lido = true; e.target.classList.add('done'); logLine(S.log, true, 'Lokal anestezi'); };
    hint.textContent = 'Fare: açı/yön · basılı: ilerlet · sağ tık: geri · W/S: prob · H: şema';
    const pX0 = pX; N.u0 = 0;
    cv.onmousemove = (e) => { if (mode !== 'needle' || (N.lock && N.d > 1)) return; const r = cv.getBoundingClientRect(); N.th = clamp(0.35 + (1 - (e.clientY - r.top) / r.height) * 0.95, 0.35, 1.3); N.ph = clamp(((e.clientX - r.left) / r.width - 0.5) * 0.6, -0.3, 0.3) * -RS * -1; };
    cv.onmousedown = (e) => { if (mode !== 'needle') return; if (!lido && e.button === 0) { logLine(S.log, false, 'Önce lokal anestezi'); lido = true; score -= 3; } N.adv = e.button === 2 ? -1 : 1; }; cv.onmouseup = () => { N.adv = 0; if (N.flash && mode === 'needle') bloodCheck(); }; cv.oncontextmenu = (e) => e.preventDefault();
    let last = performance.now();
    cur.tick2 = () => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; scanT++;
      comp *= 0.8; if (keys.KeyW) pW = Math.min(4.5, pW + dt * 1.6); if (keys.KeyS) pW = Math.max(-0.8, pW - dt * 1.6);
      probe.position.copy(toW({ u: 0, v: 0, w: pW })); probe.position.y = skinY(probe.position.x, probe.position.z);
      if (N.adv && mode === 'needle') {
        N.d = clamp(N.d + N.adv * 1.15 * dt, 0, 8); if (N.d > 1.2) N.lock = true; if (N.adv < 0 && N.d < 0.8 && N.lock) { N.lock = false; if (N.wasIn || N.artHits) N.passes++; }
        const q = tipAt(N.d), iv = inVein(q), ia = inArt(q);
        const vtop = A.vein.d - A.vein.b, near = Math.abs(q.u - (A.vein.x - pX)) < A.vein.a && q.v > vtop - 0.35 && q.v < vtop + 0.05;
        tent = near && N.adv > 0 && !N.inV ? clamp(tent + dt * 1.6, 0, 1) : Math.max(0, tent - dt * 3);
        if (iv && !N.inV && N.adv > 0) { N.inV = true; N.wasIn = true; N.flash = true; tent = 0; G.audio && G.audio.click && G.audio.click(); logLine(S.log, true, 'Şırıngaya koyu, akışı pulsatil olmayan kan (venöz)'); }
        if (!iv && N.inV && N.adv > 0) { N.inV = false; N.flash = false; N.back = true; logLine(S.log, false, 'Ven arka duvarı geçildi! Kan kesildi — yavaşça geri çek'); }
        if (!iv && N.inV && N.adv < 0) { N.inV = false; N.flash = false; }
        if (N.adv < 0 && iv && !N.inV) { N.inV = true; N.flash = true; logLine(S.log, true, 'Geri çekerken lümene girildi: kan yine geliyor'); }
        if (ia && !N.art) { N.art = true; N.artHits++; N.adv = 0; score -= 12; logLine(S.log, false, 'PARLAK KIRMIZI, PULSATİL KAN: ARTER! İğneyi çek, 10 dk bası uygula'); }
        if (!ia) N.art = false;
        if (site === 'ij' && q.v > A.pleura && q.w > 1 && !N.ptx) { N.ptx = true; score -= 15; logLine(S.log, false, 'Hava aspire edildi: PLEVRA delindi (pnömotoraks riski)'); }
        if (site === 'fem' && N.inV && !N.high && (pZ - sgn * q.w / 100) < ligZ) { N.high = true; score -= 8; logLine(S.log, false, 'Ven ligament üstünden delindi: retroperitoneal kanama riski'); }
      }
      placeNeedle(); const bl = ndl.userData.blood; bl.visible = N.flash || N.art; bl.material.color.set(N.art ? 0xd1141c : 0x4a050c); bl.scale.y = N.flash || N.art ? 14 : 1; bl.position.y = 0.084 + (N.flash || N.art ? 0.007 : 0);
      const q = tipAt(N.d);
      drawUS((g, X, sy) => {
        if (N.d < 0.05) return;
        const dW = q.w - pW;   // uç düzlemin ötesindeyse gövde kesiti görünür
        let du = null, dv = null, tipIn = false;
        if (Math.abs(dW) < 0.18) { du = q.u; dv = q.v; tipIn = true; }
        else if (dW > 0) { const t = (pW + 1) / (Math.cos(N.th) * Math.cos(N.ph)); const s = tipAt(t); if (t > 0 && t < N.d) { du = s.u; dv = s.v; } }
        if (du != null) { const x = X(du), y = sy(dv);
          g.fillStyle = tipIn ? '#ffffff' : 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(x, y, tipIn ? 3.6 : 2.6, 0, 7); g.fill();
          if (tipIn) for (let k = 1; k < 4; k++) { g.fillStyle = `rgba(255,255,255,${0.35 / k})`; g.fillRect(x - 3, y + k * 7, 6, 2); } }   // tekrarlama artefaktı
      });
      lv.innerHTML = `Derinlik: <b>${N.d.toFixed(1)}</b> cm · Açı: <b>${Math.round(N.th * 57.3)}</b>° · Prob: <b>${pW >= 0 ? '+' : ''}${(pW * 10).toFixed(0)}</b> mm<br>Şırınga: ${N.art ? '<b style="color:#ff5a5a">parlak kırmızı, pulsatil!</b>' : N.flash ? '<b style="color:#e07a7a">koyu kan geliyor</b>' : '—'}`;
      usl.textContent = Math.abs(q.w - pW) < 0.18 && N.d > 0.05 ? 'İĞNE UCU DÜZLEMDE (parlak nokta + kuyruk)' : N.d > 0.05 ? 'İğne ucu düzlemde değil — W/S ile probu kaydır' : 'ENİNE KESİT';
      if (showSch) drawSch(); };
  }
  function bloodCheck() {
    if (!N.flash || mode !== 'needle') return; mode = 'wire';
    let sc = 25 - (N.passes - 1) * 6 - (N.back ? 6 : 0) - (schUsed ? 5 : 0); score += Math.max(0, sc);
    logLine(S.log, N.passes === 1 && !N.back && !N.artHits, `Ven ponksiyonu: ${N.passes}. girişte${N.back ? ', arka duvar geçildi' : ''}${N.artHits ? `, ${N.artHits} arter ponksiyonu` : ''}`);
    wire();
  }

  // kılavuz tel
  function wire() {
    S.task.innerHTML = '5) Şırıngayı çıkar, <b>J uçlu kılavuz teli</b> iğneden ilerlet. <b>Sol tık basılı</b>: ilerlet · <b>Sağ tık</b>: geri. Teli USG’de damarda gör, sonra <b>Tel yerinde ▸</b>.';
    S.ctl.innerHTML = '<div class="lpg" style="font:13px/1.5 inherit;padding:8px;border:1px solid #1d3346;border-radius:8px;background:#0c1620"><span data-v></span></div><button class="btn go" data-a="ok">Tel yerinde ▸</button>';
    hint.textContent = 'Basılı: teli ilerlet · sağ tık: geri';
    ndl.userData.blood.visible = false; ndl.userData.rod.visible = false; ndl.userData.plunger.visible = false; ndl.children[2].visible = false;
    let wl = 0, adv = 0, ect = 0, lastE = 0, seen = false, last = performance.now(); const lv = S.ctl.querySelector('[data-v]');
    cv.onmousemove = null; cv.onmousedown = (e) => { adv = e.button === 2 ? -1 : 1; }; cv.onmouseup = () => (adv = 0);
    S.ctl.querySelector('[data-a=ok]').onclick = () => {
      if (wl < A.wire[0] - 2) { logLine(S.log, false, `Tel yetersiz (${wl.toFixed(0)} cm): dilatasyonda çıkabilir`); return; }
      if (site === 'ij' && wl > 20) { logLine(S.log, false, 'Tel çok derin: aritmi sürüyor, geri çek'); return; }
      score += 10 - (ect ? 3 : 0) - (seen ? 0 : 3); logLine(S.log, !ect && seen, `Tel ${wl.toFixed(0)} cm${seen ? ', USG’de ven lümeninde (parlak çizgi)' : ' (USG ile doğrulanmadı)'}${ect ? ', ekstrasistol oldu' : ''}`);
      ndl.visible = false; seldinger(wl);
    };
    cur.tick2 = () => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; scanT++;
      if (adv) wl = clamp(wl + adv * 6 * dt, 0, 45);
      if (site === 'ij' && wl > 20 && now - lastE > 700) { lastE = now; ect++; G.audio && G.audio.beep && G.audio.beep(); if (ect === 1) logLine(S.log, false, 'Monitörde ventriküler ekstrasistoller: tel sağ ventrikülde, geri çek'); }
      const dv = ndir(), e = entry(), len = (N.d + wl) / 100; wireM.visible = wl > 0.1; wireM.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv); wireM.scale.set(1, len + 0.12, 1); wireM.position.copy(e).addScaledVector(dv, (N.d + wl) / 100 - (len + 0.12) / 2);
      drawUS((g, X, sy) => { if (wl > 2) { seen = seen || true; const x = X(A.vein.x - pX), y = sy(A.vein.d + veinB() * 0.4); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - 3, y + 6, 6, 2); } });
      usl.textContent = wl > 2 ? 'TEL VEN LÜMENİNDE' : 'ENİNE KESİT';
      lv.innerHTML = `Tel içeride: <b>${wl.toFixed(0)}</b> cm (hedef ${A.wire[0]}–${A.wire[1]})${site === 'ij' && wl > 20 ? ' · <b style="color:#ff6b6b">EKSTRASİSTOL</b>' : ''}`; };
  }

  // Seldinger: alet sırası + elle ilerletme
  function seldinger(wl) {
    mode = 'sel'; cur.tick2 = null;
    const T = [
      ['ndl', 'İğneyi tel üzerinden çıkar (tel elde)'], ['bist', 'Bistüri: telin giriş yerine 3–4 mm kesi (keskin yüz yukarı)'],
      ['dil', 'Dilatatör: tel üzerinden döndürerek, cilt altı + damar duvarı'], ['hold', 'Telin arka ucunu kateterin distal lümeninden çıkar ve tut'],
      ['cath', dial ? 'Diyaliz kateterini (13,5 F, çift lümen) tel üzerinden ilerlet' : 'Kateteri (7 F, üç lümen) tel üzerinden ilerlet'], ['wout', 'Teli tamamen çıkar ve say (kayıp tel yok)'],
      ['asp', 'Her lümeni aspire et (kan geliyor), SF ile yıka, klemple'], ['fix', 'Dikişle sabitle, klorheksidinli şeffaf pansuman'],
    ];
    if (site === 'ij') T.push(['cxr', 'Akciğer grafisi: kateter ucu kavoatriyal bileşkede mi, pnömotoraks var mı?']);
    if (dial) T.push(['crrt', 'CVVHD cihazına bağla']);
    let nx = 0, wr = 0, gest = null, cd = 0;
    const bar = () => {
      S.task.innerHTML = `6) Seldinger: sıradaki adımı seç (${nx}/${T.length}).`;
      S.ctl.innerHTML = T.map(([k, t], i) => `<button class="btn${i < nx ? ' done' : ''}" data-k="${i}">${t}</button>`).join('') + '<div class="tg" style="display:none;font:13px/1.5 inherit;padding:8px;border:1px solid #1d3346;border-radius:8px;background:#0c1620;margin-top:6px"></div>';
      S.ctl.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { if (gest) return; const i = +b.dataset.k; if (i < nx) return;
        if (T[i][0] === 'cath' && nx < i && T[nx][0] === 'hold') { wr++; score -= 8; logLine(S.log, false, 'Telin ucunu tutmadan kateteri ilerlettin: tel damara kaçabilir! Önce teli kateterin arkasından çıkar'); return; }
        if (i !== nx) { wr++; logLine(S.log, false, `Sıra yanlış: önce "${T[nx][1]}"`); return; } act(T[i][0]); }));
    };
    const box = () => { const el = S.ctl.querySelector('.tg'); el.style.display = 'block'; return el; };
    const done = (ok, t, pts = 0) => { logLine(S.log, ok, t); score += pts; gest = null; cur.tick2 = null; cv.onmousedown = cv.onmouseup = null; nx++; if (nx < T.length) bar(); else end(); };
    const hold = (label, max, rate, onTick, onDone) => {   // basılı tut ilerlet, sağ tık geri, düğme ile bitir
      let d = 0, adv = 0, last = performance.now(); const el = box();
      el.innerHTML = `<div data-v></div><button class="btn go" data-a="f" style="margin-top:6px">Tamam ▸</button>`;
      cv.onmousedown = (e) => { adv = e.button === 2 ? -1 : 1; }; cv.onmouseup = () => (adv = 0); cv.oncontextmenu = (e) => e.preventDefault();
      el.querySelector('[data-a=f]').onclick = () => onDone(d);
      cur.tick2 = () => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; if (adv) d = clamp(d + adv * rate * dt, 0, max); onTick(d); el.querySelector('[data-v]').innerHTML = label(d); };
    };
    function act(k) {
      gest = k; hint.textContent = '';
      if (k === 'ndl') { done(true, 'İğne çıkarıldı, tel yerinde (tel hiç bırakılmadı)', 2); return; }
      if (k === 'bist') { done(true, 'Cilde küçük kesi (tel kesilmedi)', 2); return; }
      if (k === 'dil') { S.task.innerHTML = '7) <b>Dilatatör</b>: basılı tutarak ilerlet; yalnız cilt altı ve damar duvarını genişlet (damarın derinliği + ~1 cm), sonra çıkar.'; hint.textContent = 'Basılı: ilerlet · sağ tık: geri';
        const tgt = A.vein.d + 1.0; dilM.visible = true;
        hold((d) => `Dilatatör: <b>${d.toFixed(1)}</b> cm (ven ~${A.vein.d.toFixed(1)} cm derin)`, 9, 1.2, (d) => placeAlong(dilM, 0.1, d), (d) => { dilM.visible = false;
          const ok = d >= A.vein.d && d <= tgt + 1.2; done(ok, `Dilatasyon ${d.toFixed(1)} cm${d < A.vein.d ? ' (damar duvarına ulaşmadı: kateter takılır)' : d > tgt + 1.2 ? ' (çok derin: damar arka duvarı / mediasten yaralanması riski)' : ''}`, ok ? 6 : 0); });
        return; }
      if (k === 'hold') { done(true, 'Tel kateterin arkasından çıktı ve elde tutuluyor', 2); return; }
      if (k === 'cath') { S.task.innerHTML = `7) <b>Kateter</b>: tel üzerinden basılı tutarak ilerlet. Hedef derinlik: <b>${A.cathD[0]}–${A.cathD[1]} cm</b> (cilt işaretine göre).`; hint.textContent = 'Basılı: ilerlet · sağ tık: geri';
        cath.visible = true; buildHubs();
        hold((d) => `Kateter cilt işaretinde: <b>${d.toFixed(0)}</b> cm`, 30, 3.2, (d) => placeCath(d), (d) => { inst = d;
          const ok = d >= A.cathD[0] && d <= A.cathD[1];
          done(ok, `Kateter ${d.toFixed(0)} cm${d < A.cathD[0] ? (dial ? ' (kısa: uç üst vena kavada, akım yetersiz kalır)' : ' (kısa: uç damarda kıvrılabilir)') : d > A.cathD[1] ? (site === 'ij' ? ' (derin: uç sağ atriyumda, aritmi/perforasyon)' : ' (çok derin)') : ''}`, ok ? 8 : 2); });
        return; }
      if (k === 'wout') { wireM.visible = false; done(true, 'Tel çıkarıldı, sayıldı', 2); return; }
      if (k === 'asp') { done(true, 'Tüm lümenlerden kolay aspirasyon ve yıkama' + (dial ? ' (diyaliz lümenleri kilit çözeltisiyle değil, SF ile)' : ''), 3); return; }
      if (k === 'fix') { done(true, 'Sabitlendi, steril şeffaf pansuman', 2); return; }
      if (k === 'cxr') { const ok = inst >= A.cathD[0] && inst <= A.cathD[1];
        done(ok && !N.ptx, `Grafi: ${ok ? 'uç kavoatriyal bileşkede' : inst < A.cathD[0] ? 'uç üst vena kavada yüksek' : 'uç sağ atriyumda, 2 cm geri çek'}${N.ptx ? ', apikal PNÖMOTORAKS var' : ', pnömotoraks yok'}`, 3); return; }
      if (k === 'crrt') { crrt(); return; }
    }
    bar();
    function end() {
      const tot = Math.max(0, Math.min(100, score));
      setTimeout(() => finish(tot, `${site === 'ij' ? 'Sağ internal juguler' : 'Sağ femoral'} ${dial ? 'hemodiyaliz kateteri' : 'santral venöz kateter'} yerleştirildi. Ponksiyon: ${N.passes}. girişte${N.artHits ? `, ${N.artHits} arter ponksiyonu` : ''}${N.ptx ? ', pnömotoraks' : ''}.${dial ? ' Hasta CVVHD’ye bağlandı; ayarları hemşire Ece yaptı.' : ''}`), dial ? 2600 : 1200);
    }
    // kateter ve göbekleri
    function buildHubs() {
      for (const h of hubs) h.parent && h.parent.remove(h); hubs.length = 0;
      const cols = dial ? [[0xd2202a, 'ART'], [0x1f5fd8, 'VEN']] : [[0x8a5a2a, 'D'], [0x1f5fd8, 'M'], [0xf2f2f2, 'P']];
      cols.forEach(([col], i) => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(dial ? 0.0028 : 0.0016, dial ? 0.0028 : 0.0016, dial ? 0.09 : 0.07, 10), new THREE.MeshStandardMaterial({ color: 0xf4f6f7, roughness: 0.3 })); t.position.y = dial ? 0.045 : 0.035; g.add(t);
        const clampM = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.008), new THREE.MeshStandardMaterial({ color: col })); clampM.position.y = dial ? 0.05 : 0.04; g.add(clampM);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(dial ? 0.0055 : 0.0035, dial ? 0.0055 : 0.0035, 0.012, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })); hub.position.y = dial ? 0.096 : 0.076; g.add(hub); hub.userData.lumen = i; g.userData.hub = hub;
        scene.add(g); hubs.push(g); });
    }
    function placeCath(d) {
      const dv = ndir(), e = entry(); cathTube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv); const len = d / 100 + 0.02; cathTube.scale.set(1, len, 1); cathTube.position.copy(e).addScaledVector(dv, d / 100 - len / 2);
      const back = e.clone().addScaledVector(dv, -0.02), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(dv, up).normalize();
      hubs.forEach((g, i) => { const spread = (i - (hubs.length - 1) / 2) * 0.35; const dir = dv.clone().negate().multiplyScalar(0.8).addScaledVector(up, 0.45).addScaledVector(side, spread).normalize();
        g.position.copy(back); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); });
    }
  }

  // ---------- CVVHD: hatları bağla, ayarları hemşire yapar ----------
  function crrt() {
    usc.style.display = 'none'; usl.style.display = 'none'; sch.style.display = 'none'; probe.visible = false; if (setShift) setShift(0);
    const Ls = L[site], side = RS;   // cihaz hastanın sağında
    const M0 = new THREE.Vector3(Ls.x + side * 0.78, 0, Ls.z + (site === 'ij' ? 0.25 : -0.05));
    const mach = new THREE.Group(); mach.position.copy(M0); mach.position.y = -0.88; mach.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(mach);
    const grey = new THREE.MeshStandardMaterial({ color: 0xd9dee2, roughness: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.05, 0.42), grey); body.position.y = 0.7; mach.add(body);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.5), dark); base.position.y = 0.05; mach.add(base);
    const scrC = document.createElement('canvas'); scrC.width = 512; scrC.height = 384; const sg = scrC.getContext('2d'); const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.225), new THREE.MeshBasicMaterial({ map: scrT, toneMapped: false })); scr.position.set(0, 1.1, 0.212); scr.rotation.x = -0.15; mach.add(scr);
    const pumps = [];
    [[-0.13, 0.86, 0xc0262c], [0.0, 0.86, 0x2a8a4a], [0.13, 0.86, 0xd8a62a], [0.0, 0.66, 0x6a5acd]].forEach(([x, y, col]) => { const p0 = new THREE.Group(); p0.position.set(x, y, 0.215); mach.add(p0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 24), new THREE.MeshStandardMaterial({ color: col })); p0.add(ring);
      const rot = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.01), dark); p0.add(rot); pumps.push(rot); });
    const filt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 16), new THREE.MeshPhysicalMaterial({ color: 0xf0f4f8, transparent: true, opacity: 0.7, roughness: 0.1 })); filt.position.set(0.19, 0.6, 0.24); mach.add(filt);
    const fibers = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 12), new THREE.MeshBasicMaterial({ color: 0xe8e2d8 })); fibers.position.copy(filt.position); mach.add(fibers);
    for (const [x, col] of [[-0.16, 0xe8f3fa], [0.16, 0xf4efd6]]) { const bag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.03), new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: 0.75, roughness: 0.2 })); bag.position.set(x, 0.18, 0.24); mach.add(bag); }
    scene.updateMatrixWorld(true);
    const portW = (x, y) => mach.localToWorld(new THREE.Vector3(x, y, 0.23));
    // hatların hasta ucu (bağlantı noktaları): yatağın kenarında
    const e = hubs[0].getWorldPosition(new THREE.Vector3());
    const ends = [{ col: 0xd2202a, name: 'erişim (kırmızı)' }, { col: 0x1f5fd8, name: 'dönüş (mavi)' }].map((o, i) => {
      const tip = e.clone().add(new THREE.Vector3(side * (0.09 + i * 0.03), 0.04, 0.04 + i * 0.02)); const from = portW(-0.06 + i * 0.12, 0.98);
      const edge = new THREE.Vector3(side * 0.46, 0.03, tip.z + 0.06 + i * 0.03), mid = from.clone().lerp(edge, 0.5); mid.y = edge.y - 0.09;
      const path = (t) => [from, mid, edge, t.clone().lerp(edge, 0.4).setY(t.y + 0.03), t];
      const ln = lineMesh(path(tip), 0.0042, o.col); ln.material.transparent = true; ln.material.opacity = 0.85; scene.add(ln);
      const route = (t) => { ln.geometry.dispose(); ln.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path(t)), 40, 0.0042, 8); };
      const conn = new THREE.Mesh(new THREE.SphereGeometry(0.007, 12, 8), new THREE.MeshStandardMaterial({ color: o.col, emissive: o.col, emissiveIntensity: 0.4 })); conn.position.copy(tip); scene.add(conn); conn.userData.line = i;
      return { ...o, ln, conn, tip, route };
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ color: 0x3a4650, roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.88; floor.receiveShadow = true; scene.add(floor);
    for (const sx of [-0.3, 0.3]) for (const sz of [-0.8, 1.3]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 10), new THREE.MeshStandardMaterial({ color: 0x8c99a3, metalness: 0.7, roughness: 0.3 })); leg.position.set(sx, -0.48, sz); scene.add(leg); }
    const scW = scr.getWorldPosition(new THREE.Vector3()), look = e.clone().lerp(scW, 0.45); look.y = (e.y + scW.y) / 2 - 0.05;
    cam.position.set(e.x - side * 0.05, e.y + 0.95, e.z + (site === 'ij' ? -0.95 : 0.95)); cam.lookAt(look);   // baş (femoralde ayak) ucundan: cihaz ve kateter aynı karede
    const link = [-1, -1]; let sel = null, swaps = 0;
    const scrDraw = (lines, run) => { sg.fillStyle = '#081420'; sg.fillRect(0, 0, 512, 384); sg.fillStyle = '#19f0ff'; sg.font = 'bold 30px sans-serif'; sg.fillText('CVVHD', 20, 42); sg.font = '20px sans-serif'; sg.fillStyle = run ? '#6dff9a' : '#ffd84a'; sg.fillText(run ? '● ÇALIŞIYOR' : '○ HAZIRLIK', 340, 40);
      sg.fillStyle = '#dfe7ee'; sg.font = '21px sans-serif'; lines.forEach((t, i) => sg.fillText(t, 20, 84 + i * 32)); scrT.needsUpdate = true; };
    scrDraw(['Set takıldı, hatlar SF ile dolduruldu', 'Hasta bağlantısı bekleniyor…'], false);
    S.task.innerHTML = '8) Hemşire Ece seti doldurdu. Kateterin <b>arteriyel (kırmızı)</b> lümenini cihazın <b>kırmızı erişim</b> hattına, <b>venöz (mavi)</b> lümenini <b>mavi dönüş</b> hattına bağla: önce lümen göbeğine, sonra hat ucuna tıkla.';
    S.ctl.innerHTML = '<div class="tg" style="font:13px/1.5 inherit;padding:8px;border:1px solid #1d3346;border-radius:8px;background:#0c1620"></div>';
    hint.textContent = 'Tık: lümen göbeği → hat ucu';
    G.vo && G.vo.nurse && G.vo.nurse('ece_crrt_set');
    const tgEl = S.ctl.querySelector('.tg'); const st = () => (tgEl.innerHTML = `Kırmızı lümen → ${link[0] < 0 ? '—' : ends[link[0]].name} · Mavi lümen → ${link[1] < 0 ? '—' : ends[link[1]].name}`); st();
    const pick = (ev) => { const r = cv.getBoundingClientRect(), m = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); rc.setFromCamera(m, cam);
      const objs = [...hubs.map((g) => g.userData.hub), ...ends.map((x) => x.conn)]; rc.params.Points = {}; const h = rc.intersectObjects(objs, false)[0]; return h ? h.object : null; };
    cv.onmousedown = cv.onmouseup = null;
    cv.onclick = (ev) => { const o = pick(ev); if (!o) return;
      if (o.userData.lumen != null) { sel = o.userData.lumen; o.material.emissive = new THREE.Color(0x444444); return; }
      if (o.userData.line != null && sel != null) { const li = o.userData.line; for (let k = 0; k < 2; k++) if (link[k] === li) link[k] = -1; link[sel] = li; hubs[sel].userData.hub.material.emissive = new THREE.Color(0);
        const E2 = ends[li], hp = hubs[sel].userData.hub.getWorldPosition(new THREE.Vector3()); E2.conn.position.copy(hp); E2.route(hp); sel = null; st();
        if (link[0] >= 0 && link[1] >= 0) {
          if (link[0] !== 0) { swaps++; score -= 6; logLine(S.log, false, 'Ters bağlantı: kırmızı lümen dönüş hattına bağlandı → resirkülasyon, filtre verimi düşer. Düzelt.'); for (const x of ends) { x.conn.position.copy(x.tip); x.route(x.tip); } link[0] = link[1] = -1; st(); return; }
          cv.onclick = null; logLine(S.log, true, 'Arteriyel lümen → erişim, venöz lümen → dönüş hattı. Bağlantılar sıkı, klempler açıldı'); score += swaps ? 4 : 10; nurseSet(); } } };
    function nurseSet() {
      S.task.innerHTML = '9) Hemşire Ece cihazı ayarlıyor. Sen hastayı izle.';
      const W8 = (c.raw && c.raw.kg) || 80;
      const L2 = ['Mod: CVVHD', 'Kan akımı (Qb): 150 mL/dk', `Diyalizat: 25 mL/kg/sa → ${Math.round(W8 * 25 / 100) * 100} mL/sa`, 'Net sıvı çekimi: 50 mL/sa (tansiyona göre)', 'Antikoagülasyon: bölgesel sitrat + Ca', 'Alarm: art −150 / ven +150 mmHg, TMP < 200'];
      const shown = []; let i = 0;
      G.vo && G.vo.nurse && setTimeout(() => G.vo.nurse('ece_crrt_go'), 400);
      const iv = setInterval(() => { if (!root()) { clearInterval(iv); return; } shown.push(L2[i]); scrDraw(shown, false); S.log.insertAdjacentHTML('beforeend', `<div class="ok">Ece: ${L2[i]}</div>`); i++;
        if (i >= L2.length) { clearInterval(iv); start(); } }, 650);
    }
    function start() {
      let t = 0; const red = new THREE.Color(0x9a1420);
      for (const x of ends) { x.ln.material.color.lerp(red, 0); }
      cur.tick2 = () => { t += 0.016; for (const p of pumps) p.rotation.z -= 0.12; for (const x of ends) x.ln.material.color.lerp(red, 0.03); fibers.material.color.lerp(new THREE.Color(0x7a1a1a), 0.01);
        if (((t * 60) | 0) % 20 === 0) scrDraw(['Qb 150 mL/dk · Diyalizat ' + Math.round(((c.raw && c.raw.kg) || 80) * 25 / 100) * 100 + ' mL/sa', `Arteriyel: −${(78 + Math.sin(t) * 6) | 0} mmHg`, `Venöz: +${(96 + Math.sin(t * 1.3) * 5) | 0} mmHg`, `TMP: ${(62 + Math.sin(t * 0.7) * 4) | 0} mmHg`, 'Sitrat 3 mmol/L · Ca 1,7 mmol/L', 'Filtre sonrası iCa hedef 0,25–0,35'], true); };
      logLine(S.log, true, 'Kan pompası çalışıyor: basınçlar normal, hat kanla doldu');
      // seldinger'in end()'i: son adım bitti
      const fin = Math.max(0, Math.min(100, score));
      setTimeout(() => finish(fin, `${site === 'ij' ? 'Sağ internal juguler' : 'Sağ femoral'} hemodiyaliz kateteri takıldı ve hasta CVVHD’ye bağlandı (ayarlar: hemşire Ece). Ponksiyon: ${N.passes}. girişte${N.artHits ? `, ${N.artHits} arter ponksiyonu` : ''}${N.ptx ? ', pnömotoraks' : ''}${swaps ? `, ${swaps} ters bağlantı düzeltildi` : ''}. Saatlik potasyum, iCa ve sıvı dengesi izlenecek.`), 3200);
    }
  }
  const root = () => document.body.contains(usc);

  const cur = { tick2: null, tick() { if (cur.tick2) cur.tick2(); } };
  setCur(cur);
  window.__procDbg = { cam, scene, L, A, N, get site() { return site; }, get X0() { return X0; }, get pX() { return pX; }, get mode() { return mode; } };
}
