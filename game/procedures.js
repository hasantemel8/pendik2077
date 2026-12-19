// 3D GİRİŞİMLER: acil vakasının sonunda isteğe bağlı, fareyle yapılan girişimler.
//  usg  : FAST ultrason (4 pencere, serbest sıvı kararı)
//  tube : göğüs tüpü (güvenli üçgende giriş yeri + adım sırası)
//  appy : laparoskopik apendektomi (trokar yerleri → tut, klipsle, kes)
//  suture: yara dikişi (hazırlık sırası + aralıklı dikiş yerleşimi) · needle: iğne dekompresyonu · lp: lomber ponksiyon
// Kendi küçük three.js sahnesi ve renderer'ı vardır; açıkken oyun duraklar (G.modal).
import * as THREE from 'three';
import * as USGPU from './usgpu.js';
import { intubSim } from './intub.js';
import { cvcSim } from './cvc.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
// gerçekçi hasta (MakeHuman/MPFB, iskeletli): yüklenene kadar ilkel gövde kullanılır
// MakeHuman "brown_eye" irisi ışıkta kırmızı duruyor: irisi koyu kahveye çek (sklera korunur)
function browner(tex) { const im = tex && tex.image; if (!im || !im.width) return; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const r = a[i], g = a[i + 1], b = a[i + 2]; if (r > g * 1.35 && r > 40) { const L = 0.3 * r + 0.59 * g + 0.11 * b; a[i] = L * 1.05; a[i + 1] = L * 0.72; a[i + 2] = L * 0.48; } }
  x.putImageData(d, 0, 0); tex.image = c; tex.needsUpdate = true; }
let ANATSRC = null; new GLTFLoader().load('models/anatomy.glb', (g) => { ANATSRC = g.scene; }, undefined, (e) => console.warn('anatomi modeli yüklenemedi', e));   // Blender'da kitap ölçüleriyle (tools/blender/anatomy.py), oyun koordinatında
let HUMSRC = null; new GLTFLoader().load('models/gta/hasta_proc.glb', (g) => { g.scene.traverse((o) => { if (o.isMesh && o.material && /high-poly/i.test(o.material.name)) browner(o.material.map); }); HUMSRC = g.scene; }, undefined, (e) => console.warn('hasta modeli yüklenemedi', e));
USGPU.loadAnatomy();   // Blender anatomi hacmi arka planda yüklensin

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
#proc canvas.us.big{width:540px;height:432px;cursor:crosshair}#proc .usl.big{width:540px;top:456px}
#proc canvas.us.gpu{width:420px;height:626px;top:10px}#proc .usl.gpu{width:420px;top:640px}
#proc canvas.gl.flip{transform:scaleX(-1)}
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
    const lamp = new THREE.SpotLight(0xfff4e0, 60, 12, 0.6, 0.5, 2); lamp.position.set(0.3, 3.2, 0.6); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.03; scene.add(lamp); scene.add(lamp.target);
    const fill = new THREE.DirectionalLight(0x9fc4ff, 0.6); fill.position.set(-2, 1.5, -1); scene.add(fill);
    // ameliyat masası
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 2.6), new THREE.MeshStandardMaterial({ color: 0x2a3a48, roughness: 0.6, metalness: 0.3 })); tbl.position.set(0, -0.05, 0.25); tbl.receiveShadow = true; scene.add(tbl);
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 2.7), new THREE.MeshStandardMaterial({ color: 0x2f6f6a, roughness: 0.9 })); drape.position.set(0, -0.004, 0.25); drape.receiveShadow = true; scene.add(drape);
  }
  let viewShift = 0;   // >0: sahne sola kayar (sağdaki büyük USG ekranı hastayı örtmesin)
  function resize() { const w = view.clientWidth, h = view.clientHeight; renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(w, h, false); cam.aspect = w / h; if (viewShift) cam.setViewOffset(w, h, w * viewShift, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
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
    const out = { g, torso, pelvis, hits: [torso, pelvis] };
    if (HUMSRC) { try { Object.assign(out, humanBody(g, armUp)); } catch (e) { console.warn('hasta modeli kurulamadı', e); } }
    scene.add(g);
    return out;
  }
  // İnsan modeli sırtüstü yatırılır ve görünmez yardımcı gövdeye (torso/pelvis elipsoidi: USG anatomisi, temas, iğne yerleri) oturtulur.
  // İnsan uzayı: y yukarı, z ön. Sahne: x aynı, insan y → −z (baş), insan z → +y (tavan). S: gövdeyi elipsoide uyduran ölçek.
  // iskeletli insanı kopyalar; rotH(kemik, eksen, açı): eksen/açı insanın bağ pozu uzayında (y yukarı, z ön, x insanın solu)
  function rigHuman() {
    const h = SkeletonUtils.clone(HUMSRC); h.updateMatrixWorld(true);
    const B = {}; h.traverse((o) => { if (o.isBone) B[o.name.replace(/^mixamorig:?/, '')] = o; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      const m = o.material; if (m && /high-poly|eye(?!lash|brow)/i.test(m.name)) { o.material = m.clone(); o.material.transparent = false; o.material.alphaTest = 0.5; o.material.side = THREE.FrontSide; o.material.depthWrite = true; o.castShadow = false; }   // göz küresi (kornea katmanı alfa ile atılır): saydam arka yüz kırmızı görünmesin
      else if (m && /eyebrow|eyelash|short0|hair/i.test(m.name)) { o.material = m.clone(); o.material.alphaTest = 0.4; o.material.depthWrite = true; o.castShadow = false; } } });
    const PQ = {}; for (const k in B) { const q = new THREE.Quaternion(); B[k].parent.getWorldQuaternion(q); PQ[k] = q; }   // ölçeksiz ebeveyn dönüşleri
    const BASE = {}; for (const k in B) BASE[k] = B[k].quaternion.clone();
    const rotH = (k, axis, ang, fromBase = true) => { const b = B[k]; if (!b) return; if (fromBase) b.quaternion.copy(BASE[k]); const pq = PQ[k], d = new THREE.Quaternion().setFromAxisAngle(axis, ang); b.quaternion.premultiply(pq.clone().invert().multiply(d).multiply(pq)); };
    return { h, B, rotH };
  }
  function humanBody(g, armUp) {
    const S = new THREE.Vector3(1.2, 1.32, 0.95);
    const { h, B, rotH } = rigHuman();
    const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
    // kollar yanlarda (A-pozdan aşağı); göğüs tüpünde insanın SOL kolu (+x, bu sahnede hastanın sağı) başın üstünde
    rotH('LeftArm', Z, armUp ? 2.15 : -0.68); rotH('RightArm', Z, 0.68);
    rotH('LeftForeArm', Z, armUp ? 0.25 : -0.12); rotH('RightForeArm', Z, 0.12);
    // uzunluk ölçeğini kol/bacak/başta geri al (gövde uzun ama uzuvlar ve baş doğal oranda kalsın)
    for (const k of ['LeftArm', 'RightArm']) if (B[k]) B[k].scale.set(1, 0.8, 1);
    for (const k of ['LeftUpLeg', 'RightUpLeg']) if (B[k]) B[k].scale.set(1, 0.8, 1);
    if (B.Head) B.Head.scale.set(1.1 / S.x, 1.1 / S.y, 1.1 / S.z); if (B.Neck) B.Neck.scale.set(1.05 / S.x, 0.95, 1.05 / S.z);
    const inner = new THREE.Group(); inner.scale.copy(S); inner.position.set(0, -1.524 * 1, 0.105); inner.add(h);
    inner.position.set(0, -(S.y * 1.42 - 0.35), 0.105);
    const outer = new THREE.Group(); outer.rotation.x = -Math.PI / 2; outer.add(inner); g.add(outer);
    // ilkel gövde görünmez kalır (ışın testleri görünürlüğe bakmaz)
    for (const o of [...g.children]) if (o !== outer) o.visible = false;
    return { human: h, bones: B, rotH, axes: { X, Z } };
  }
  // görünür derinin üstüne oturtma: (x, y) noktasından −z yönünde (ya da yukarıdan) insan gövdesine ışın
  const bodyMeshes = (h) => { const a = []; h.traverse((o) => { if (o.isSkinnedMesh && /body/i.test(o.name + (o.material && o.material.name))) a.push(o); }); return a; };
  const rayHit = (meshes, from, dir) => { scene.updateMatrixWorld(true); const rc = new THREE.Raycaster(from, dir.clone().normalize(), 0, 3); return rc.intersectObjects(meshes, false)[0] || null; };
  // LP: sol yan yatış, fetal pozisyon; sırt kameraya (+z), baş −x, omurga y=yS hattında. insan y → −x, insan x → −y (sol yan altta), insan z → −z
  function humanSide(g, yS) {
    const { h, B, rotH } = rigHuman(); const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
    rotH('LeftUpLeg', X, -1.35); rotH('RightUpLeg', X, -1.25); rotH('LeftLeg', X, 1.75); rotH('RightLeg', X, 1.7);   // kalça ve diz bükük
    for (const k of ['Spine', 'Spine1', 'Spine2']) rotH(k, X, 0.2);   // sırt kamburlaşır: dikenler arası açılır
    rotH('Neck', X, 0.35); rotH('Head', X, 0.3);   // çene göğse
    rotH('LeftArm', Z, -0.68); rotH('LeftArm', X, -1.25, false); rotH('RightArm', Z, 0.68); rotH('RightArm', X, -1.1, false);
    rotH('LeftForeArm', X, -0.9); rotH('RightForeArm', X, -0.9);
    const o = new THREE.Group(); o.add(h);
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1)));
    o.position.set(0.054 + 1.06, yS, 0); g.add(o);   // insan y≈1.06 (L4; S2'de kalça yarığı başlar) → x 0.054
    return { o, h, B, meshes: bodyMeshes(h) };
  }
  // dikiş: sırtüstü hasta, sağ kol yana açılmış (kol masası), ön kol +x boyunca; ön kolun üst yüzeyi ortası (0, top, 0)
  function humanArm(top) {
    const { h, B, rotH } = rigHuman(); const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
    rotH('RightArm', Z, -0.82);   // A-pozdan yataya (insanın sağı −x)
    rotH('LeftArm', Z, -0.68);
    const o = new THREE.Group(); o.add(h); o.rotation.x = -Math.PI / 2;   // sırtüstü: baş −z
    const w = new THREE.Group(); w.add(o); w.rotation.y = 0; scene.add(w);
    scene.updateMatrixWorld(true);
    const a = new THREE.Vector3(), b = new THREE.Vector3(); B.RightForeArm.getWorldPosition(a); B.RightHand.getWorldPosition(b);
    const mid = a.clone().lerp(b, 0.45), dir = b.clone().sub(a).setY(0).normalize();
    w.rotation.y = Math.atan2(dir.z, dir.x);   // ön kol ekseni +x'e (el +x'te)
    scene.updateMatrixWorld(true); B.RightForeArm.getWorldPosition(a); B.RightHand.getWorldPosition(b); mid.copy(a).lerp(b, 0.45);
    const hit = rayHit(bodyMeshes(h), new THREE.Vector3(mid.x, mid.y + 0.5, mid.z), new THREE.Vector3(0, -1, 0));
    const ty = hit ? hit.point.y : mid.y + 0.035;
    w.position.set(-mid.x, top - ty, -mid.z);
    return { w, h, B };
  }
  const NM3 = new THREE.Matrix3(), wNormal = (h, out = new THREE.Vector3()) => out.copy(h.face.normal).applyMatrix3(NM3.getNormalMatrix(h.object.matrixWorld)).normalize();   // ölçekli gövdede doğru yüzey normali
  const pickOn = (objs, e) => { scene.updateMatrixWorld(); cam.updateMatrixWorld(); const r = cv.getBoundingClientRect(); mouse.set((((e.clientX - r.left) / r.width) * 2 - 1) * (cv.classList.contains('flip') ? -1 : 1), -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, cam); return ray.intersectObjects(objs, false)[0] || null; };
  function loop() { raf = requestAnimationFrame(loop); if (cur && cur.tick) cur.tick(); renderer.render(scene, cam); }
  function sidePanel(title, sub, task) { side.innerHTML = `<h2>${title}</h2><div class="sub">${sub}</div><div class="task">${task}</div><div class="ctl"></div><div class="log"></div>`; return { ctl: side.querySelector('.ctl'), log: side.querySelector('.log'), task: side.querySelector('.task') }; }
  const logLine = (el, ok, t) => { el.insertAdjacentHTML('beforeend', `<div class="${ok ? 'ok' : 'bad'}">${ok ? '✔' : '✖'} ${t}</div>`); };
  let resolveFn = null, cleanupFn = null;
  let chain = null;   // iki aşamalı girişim (iğne dekompresyonu → göğüs tüpü): ilk aşamanın puanı ve özeti
  function finish(score, msg) {
    if (chain) { const a = chain; chain = null; score = Math.round(Math.min(100, a.sc) * 0.4 + Math.max(0, Math.min(100, score)) * 0.6); msg = `<b>İğne dekompresyonu (${Math.round(Math.min(100, a.sc))}/100):</b> ${a.msg}<br><br><b>Göğüs tüpü:</b> ${msg}`; }
    const sc = Math.max(0, Math.min(100, Math.round(score)));
    cur = null;
    side.innerHTML = `<h2>GİRİŞİM BİTTİ</h2><div class="score">${sc}/100</div><div class="log">${msg}</div><button class="btn go">Devam ▸</button>`;
    side.querySelector('.btn').onclick = () => close({ score: sc, ok: sc >= 60 });
  }
  function close(res) {
    chain = null; if (cleanupFn) { cleanupFn(); cleanupFn = null; } cv.classList.remove('flip');
    cancelAnimationFrame(raf); root.classList.remove('on'); us.style.display = 'none'; usl.style.display = 'none';
    cv.onmousemove = cv.onclick = cv.onmousedown = cv.onmouseup = null; removeEventListener('resize', resize);
    G.modal = false; const f = resolveFn; resolveFn = null; f && f(res || { score: 0, ok: false });
  }
  function open() { viewShift = 0; setup(); root.classList.add('on'); G.modal = true; document.exitPointerLock && document.exitPointerLock(); resize(); addEventListener('resize', resize); cancelAnimationFrame(raf); loop(); }

  /* ======================= SERBEST USG (FAST · aort · safra kesesi) ======================= */
  // Prob istediğin yere konur; zorunlu nokta yok. Görüntü her karede probun YERİNE, DÖNÜŞÜNE (Q/E · tekerlek),
  // EĞİMİNE (W/S: yelpaze) ve SALLANMASINA (A/D) göre gerçek ölçekli iç anatomiden kesilir: kaburga/gaz gölgesi,
  // sıvı arkasında güçlenme, doku beneği, arayüz parlaklığı. Koordinat: x<0 hastanın SAĞI (kamera ayak ucunda),
  // y yukarı (masa 0), z baş(-)/ayak(+), metre.
  const TOR = { c: [0, 0.11, 0], r: [0.2, 0.12, 0.36] }, CAP = { c: [0, 0.11, -0.18], r: [0.19, 0.125, 0.26] }, PEL = { c: [0, 0.1, 0.3], r: [0.19, 0.1, 0.16] };
  const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]; return a * a + b * b + d * d; };
  const hash3 = (x, y, z) => { let h = Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663) ^ Math.imul(z | 0, 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vnoise = (x, y, z) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi; let s = 0;
    for (let k = 0; k < 8; k++) { const dx = k & 1, dy = (k >> 1) & 1, dz = k >> 2; s += hash3(xi + dx, yi + dy, zi + dz) * (dx ? xf : 1 - xf) * (dy ? yf : 1 - yf) * (dz ? zf : 1 - zf); } return s; };
  const T = (k, e, type = 'soft') => ({ k, e, type });
  const AIR = T('hava', 0, 'air'), RIB = T('kaburga', 1, 'bone'), LUNG = T('akciğer', 0.8, 'gas'), GAS = T('bağırsak gazı', 0.9, 'gas'), WALL = T('karın duvarı', 0.3), SOFT = T('yumuşak doku', 0.24);
  // karın duvarı katmanları (atlas görüntülerindeki gibi): deri · cilt altı yağ · fasya · kas · periton
  const U_SKIN = T('karın duvarı', 0.85), U_FAT = T('karın duvarı', 0.1), U_FASC = T('karın duvarı', 0.95), U_MUS = T('karın duvarı', 0.3), U_MUS2 = T('karın duvarı', 0.62), U_PERIT = T('karın duvarı', 0.9);
  const U_MES = T('yumuşak doku', 0.42), U_MES2 = T('yumuşak doku', 0.22), U_BW = T('bağırsak duvarı', 0.1), U_BWM = T('bağırsak duvarı', 0.7), U_DIA = T('diyafram', 1.0), U_PORT = T('karaciğer damarı', 0.95), U_PRF = T('perirenal yağ', 0.75);
  const BONE = T('kemik', 1, 'bone'), SPINE = T('omurga', 1, 'bone');
  const NICE = { karaciger: 'karaciğer', sagbobrek: 'sağ böbrek', solbobrek: 'sol böbrek', dalak: 'dalak', mesane: 'mesane', kalp: 'kalp', kalpboslugu: 'kalp boşlukları', perikard: 'perikard', perikardsivi: 'PERİKARDİYAL SIVI', morison: 'Morison aralığı', splenorenal: 'splenorenal aralık', douglas: 'Douglas/rektovezikal cep', aort: 'aort', aortduvar: 'aort duvarı', vci: 'VCİ', safra: 'safra kesesi', safraduvar: 'safra kesesi duvarı', tas: 'TAŞ', perikolesistik: 'perikolesistik sıvı', mesaneduvar: 'mesane duvarı' };
  function anatomy(cc) {
    const L = [], fl = cc.fluidSites || {};
    const add = (k, c, r, e, type = 'soft', o = {}) => L.push({ k, c, r, e, type, ...o });
    // içten dışa sıralı: ilk eşleşen yapı kazanır
    if (cc.gb === 'tas' || cc.gb === 'kolesistit') [[0.003, 0.012], [-0.003, 0.019], [0.002, 0.025]].forEach(([dx, dz]) => add('tas', [-0.06 + dx, 0.151, -0.055 + dz], [0.0045, 0.0045, 0.0045], 1, 'bone'));
    add('safra', [-0.06, 0.16, -0.055], [0.014, 0.012, 0.034], 0.02, 'fluid');
    add('safraduvar', [-0.06, 0.16, -0.055], cc.gb === 'kolesistit' ? [0.0195, 0.0175, 0.0395] : [0.0156, 0.0136, 0.0356], 0.72);
    if (cc.gb === 'kolesistit') add('perikolesistik', [-0.06, 0.163, -0.055], [0.022, 0.0195, 0.042], 0.03, 'fluid');
    add('kalpboslugu', [0.03, 0.11, -0.26], [0.027, 0.021, 0.029], 0.02, 'fluid', { beat: 1 });
    add('kalpboslugu', [-0.006, 0.106, -0.265], [0.017, 0.019, 0.021], 0.02, 'fluid', { beat: 1 });
    add('kalp', [0.015, 0.11, -0.26], [0.052, 0.04, 0.05], 0.5, 'soft', { beat: 0.5 });
    if (fl.sx) add('perikardsivi', [0.015, 0.11, -0.26], [0.065, 0.051, 0.063], 0.02, 'fluid');
    add('perikard', [0.015, 0.11, -0.26], fl.sx ? [0.069, 0.055, 0.067] : [0.056, 0.044, 0.054], 0.92);
    // serbest sıvı cepleri: sıvı yoksa ince parlak yağ arayüzü (kesitin doğru düzlemden geçtiğini anlamak için adı var)
    add('morison', [-0.1, 0.0965, -0.068], [0.042, fl.ruq ? 0.009 : 0.0035, 0.052], fl.ruq ? 0.01 : 0.62, fl.ruq ? 'fluid' : 'soft');
    add('splenorenal', [0.104, 0.088, -0.105], [0.03, fl.luq ? 0.008 : 0.0035, 0.04], fl.luq ? 0.01 : 0.62, fl.luq ? 'fluid' : 'soft');
    add('douglas', [0, 0.074, 0.34], [0.055, fl.pel ? 0.015 : 0.004, 0.032], fl.pel ? 0.01 : 0.5, fl.pel ? 'fluid' : 'soft');
    for (const [k, c] of [['sagbobrek', [-0.11, 0.07, -0.065]], ['solbobrek', [0.106, 0.064, -0.09]]]) { add(k, c, [0.012, 0.011, 0.03], 0.78); add(k, c, [0.028, 0.024, 0.052], 0.3); }
    add('mesane', [0, 0.125, 0.31], [0.05, 0.035, 0.045], 0.015, 'fluid');
    add('mesaneduvar', [0, 0.125, 0.31], [0.053, 0.038, 0.048], 0.75);
    add('karaciger', [-0.08, 0.14, -0.12], [0.11, 0.06, 0.09], 0.45); add('karaciger', [-0.01, 0.17, -0.175], [0.07, 0.03, 0.05], 0.45);
    add('dalak', [0.11, 0.11, -0.14], [0.035, 0.05, 0.06], 0.5);
    for (const o of L) o.rr = o.r.slice();
    return L;
  }
  function usSampler(cc) {
    const L = anatomy(cc);
    const AL = T('aort', 0.02, 'fluid'), AW = T('aortduvar', cc.aaa ? 0.42 : 0.85), VL = T('vci', 0.02, 'fluid'), VW = T('vci', 0.6);
    let beat = 0, resp = 0;
    const HV = T('karaciğer damarı', 0.02, 'fluid'), HVW = T('karaciğer damarı', 0.75);
    // hepatik venler (VCİ'ye yelpaze gibi açılır) ve portal ven: [x0,y0,z0, x1,y1,z1, yarıçap]
    const VES = [[-0.026, 0.1, -0.2, -0.1, 0.15, -0.14, 0.0045], [-0.026, 0.1, -0.2, -0.05, 0.17, -0.12, 0.004], [-0.026, 0.1, -0.2, 0.02, 0.165, -0.17, 0.0038], [-0.03, 0.105, -0.09, -0.11, 0.13, -0.1, 0.006]];
    const inVes = (x, y, z) => { for (const v of VES) { const ax = v[3] - v[0], ay = v[4] - v[1], az = v[5] - v[2], l2 = ax * ax + ay * ay + az * az; let t = ((x - v[0]) * ax + (y - v[1]) * ay + (z - v[2]) * az) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = x - v[0] - ax * t, dy = y - v[1] - ay * t, dz = z - v[2] - az * t, d2 = dx * dx + dy * dy + dz * dz, r = v[6] * (1 - 0.35 * t); if (d2 < r * r) return HV; if (d2 < (r * 1.25) ** 2 && v === VES[3]) return HVW; } return null; };
    const f = (x, y, z) => {
      const sT = Math.min(ell(x, y, z, TOR.c, TOR.r), ell(x, y, z, CAP.c, CAP.r)), sP = ell(x, y, z, PEL.c, PEL.r), s2 = Math.min(sT, sP);
      if (s2 > 1) return AIR;
      const s = Math.sqrt(s2), ax = Math.abs(x);
      // kaburgalar ve sternum (deri altında, üst karında): aralarından bakılır
      if (s > 0.86 && s < 0.95) {
        if (ax > 0.045 && z < -0.06 + ax * 0.45) { const q = (z + ax * 0.35) / 0.034; if (q - Math.floor(q) < 0.32) return RIB; }
        if (ax < 0.028 && z < -0.215) return RIB;
      }
      if (s > 0.885) { const d = 1 - s, w = 0.115;   // 0 (deri) → 0.115 (periton)
        if (d < 0.006) return U_SKIN; if (d < 0.04) return vnoise(x * 300, y * 90, z * 300) > 0.82 ? U_FASC : U_FAT;   // yağ içinde ince septalar
        if (d < 0.047) return U_FASC; if (d < 0.108) return (Math.sin(d * 1400 + vnoise(x * 60, 0, z * 60) * 3) > 0.55) ? U_MUS2 : U_MUS;   // kas lifleri
        return U_PERIT; }
      // diyafram kubbesi: parlak kavis, üstü akciğer
      const zD = -0.215 + 2.0 * (y - 0.14) * (y - 0.14) + 1.0 * (ax - 0.09) * (ax - 0.09);
      if (ax > 0.035 && z < zD && z > zD - 0.0035 && y > 0.04) return U_DIA;
      for (let i = 0; i < L.length; i++) { const o = L[i]; if (Math.abs(x - o.c[0]) > o.r[0] * 1.1 || Math.abs(z - o.c[2]) > o.r[2] * 1.1 || Math.abs(y - o.c[1]) > o.r[1] * 1.1) continue; let lim = 1; if (o.beat) { const k = 1 + 0.07 * o.beat * beat; lim = k * k; } if (ell(x, y, z, o.c, o.r) < lim) { if (o.k === 'karaciger') { const v = inVes(x, y, z); if (v) return v;
            const cx = Math.floor(x / 0.009), cy = Math.floor(y / 0.009), cz = Math.floor(z / 0.009), hh = hash3(cx, cy, cz);
            if (hh < 0.22) { const px = (cx + 0.2 + 0.6 * hash3(cx, cy, cz + 9)) * 0.009 - x, py = (cy + 0.5) * 0.009 - y, pz = (cz + 0.2 + 0.6 * hash3(cz, cx, cy)) * 0.009 - z; if (px * px + py * py * 4 + pz * pz < 0.0013 * 0.0013) return U_PORT; } }
          return o; } }
      if (ell(x, y, z, [-0.11, 0.07, -0.065], [0.034, 0.03, 0.058]) < 1 || ell(x, y, z, [0.106, 0.064, -0.09], [0.034, 0.03, 0.058]) < 1) return U_PRF;
      // akciğer (diyafram üstü) — kalp hariç
      if (z < zD - 0.0035 && ax > 0.05 && y > 0.04) return LUNG;
      // aort (AAA: infrarenal segment geniş, duvarında trombüs), VCİ (solunumla çap değişir), omurga
      if (z > -0.22 && z < 0.17) {
        const big = cc.aaa && z > -0.02 && z < 0.12, ro = big ? 0.031 : 0.0115, rl = big ? 0.019 : 0.0095, dx = x - 0.012, dy = y - 0.1, d2 = dx * dx + dy * dy;
        if (d2 < rl * rl) return AL; if (d2 < ro * ro) return AW;
        const vr = 0.0105 * (0.75 + 0.25 * resp), ex = x + 0.026, ey = y - 0.098, e2 = ex * ex + ey * ey;
        if (e2 < vr * vr) return VL; if (e2 < (vr + 0.0012) ** 2) return VW;
        const sx = x, sy = y - 0.055; if (sx * sx + sy * sy < 0.026 * 0.026) return SPINE;
      }
      // pelvis kemikleri
      if (ax > 0.11 && z > 0.22 && z < 0.36 && y < 0.12 && sP < 0.85) return BONE;
      // bağırsak gazı: orta karında düzensiz kümeler (epigastrede daha az)
      if (z > -0.07 && z < 0.27 && ax < 0.14 && y > 0.085) { const b = vnoise(x * 34 + 7, y * 34, z * 34), th = z < 0.02 ? 0.74 : 0.66;
        if (b > th) return GAS; if (b > th - 0.025) return U_BWM; if (b > th - 0.06) return U_BW; }
      const m = vnoise(x * 70 + 3, y * 70, z * 70);
      return m > 0.62 ? U_MES : m < 0.36 ? U_MES2 : SOFT;
    };
    f.setT = (t) => { beat = Math.sin(t * 7.5 * (cc.hrK || 1)) * (cc.efK || 1); resp = 0.5 + 0.5 * Math.sin(t * 1.3); };
    f.L = L;
    return f;
  }

  function usg(c) {
    open(); const P = patient();
    // üst göğüs yardımcı gövdesi: elipsoidin sivri tepesi klavikula altında bitiyordu; prob oraya konunca yüzey normali başa bakıp
    // ses demeti göğüs boyunca karına iniyordu. Göğüs pencereleri (ön akciğer, parasternal) için gövde klavikulaya kadar uzar.
    { const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial()); cap.scale.set(...CAP.r); cap.position.set(...CAP.c); cap.visible = false; P.g.add(cap); P.hits.push(cap); }
    cam.position.set(0.05, 1.0, 0.72); cam.lookAt(0, 0.1, -0.02); viewShift = 0.27; resize();
    const exam = c.exam || 'fast', EXN = { fast: 'FAST', efast: 'eFAST', aorta: 'AORT', gb: 'SAFRA', eko: 'EKO' }[exam], isF = exam === 'fast' || exam === 'efast';
    // hastanın sağı / solu: 3D sahnede etiket (x<0 hastanın sağı)
    for (const [tx, x] of [['HASTANIN SAĞI', -0.17], ['HASTANIN SOLU', 0.17]]) { const cvT = document.createElement('canvas'); cvT.width = 256; cvT.height = 64; const g2 = cvT.getContext('2d'); g2.fillStyle = 'rgba(8,14,20,.8)'; g2.beginPath(); g2.roundRect(4, 8, 248, 48, 12); g2.fill(); g2.fillStyle = x < 0 ? '#ffb347' : '#6fd3ff'; g2.font = 'bold 30px Arial'; g2.textAlign = 'center'; g2.fillText(tx, 128, 43);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cvT), depthTest: false, transparent: true })); sp.scale.set(0.15, 0.0375, 1); sp.position.set(x, 0.25, 0.05); sp.renderOrder = 12; scene.add(sp); }
    const S0 = usSampler(c);
    // --- prob ve görüntü düzlemi (3D) ---
    const probe = new THREE.Group(); scene.add(probe);
    const pm = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: 0.35 });
    { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.022), pm); b.position.y = 0.055; probe.add(b);
      const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.012, 0.024), new THREE.MeshStandardMaterial({ color: 0x22262a })); f2.position.y = 0.004; probe.add(f2);
      const mk = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.02, 0.026), new THREE.MeshStandardMaterial({ color: 0xff8a1a, emissive: 0x552200 })); mk.position.set(0.026, 0.04, 0); probe.add(mk);   // işaret çentiği (+m tarafı = ekranın solu)
      const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0x9aa4ae })); cb.position.y = 0.2; probe.add(cb); }
    const NR = 176, NS = 232, DEP = 0.16, TH = 0.62;
    const fanG = new THREE.BufferGeometry(), fv = [0, 0, 0]; for (let i = 0; i <= 24; i++) { const th = TH - (2 * TH * i) / 24; fv.push(Math.sin(th) * DEP, -Math.cos(th) * DEP, 0); }
    const fi = []; for (let i = 1; i <= 24; i++) fi.push(0, i, i + 1); fanG.setAttribute('position', new THREE.Float32BufferAttribute(fv, 3)); fanG.setIndex(fi);
    const fan = new THREE.Mesh(fanG, new THREE.MeshBasicMaterial({ color: 0x19f0ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthTest: false, depthWrite: false })); fan.renderOrder = 9; scene.add(fan);
    // anatomi görünümü (öğrenme): organlar yarı saydam; kullanılırsa puan düşer
    const anat = new THREE.Group(); anat.visible = false; scene.add(anat);
    const COL = { karaciger: 0x9a4a2a, dalak: 0x7a2a4a, sagbobrek: 0xb05a3a, solbobrek: 0xb05a3a, mesane: 0xe8d040, kalp: 0xd02030, kalpboslugu: 0xd02030, safra: 0x3aa040, perikardsivi: 0x3080ff, morison: 0x30a0ff, splenorenal: 0x30a0ff, douglas: 0x30a0ff };
    const FLU = { morison: 1, splenorenal: 1, douglas: 1, perikardsivi: 1 };
    if (ANATSRC) {   // gerçek organ biçimleri; sıvı cepleri elipsoid olarak kalır
      const a3 = ANATSRC.clone(true); a3.traverse((o) => { if (!o.isMesh) return; const bone = /omurga|kaburga|sternum|pelvis/.test(o.name);
        o.material = new THREE.MeshStandardMaterial({ color: o.material.color, roughness: 0.5, transparent: true, opacity: bone ? 0.5 : 0.8, depthWrite: !bone }); o.renderOrder = bone ? 6 : 5; });
      if (c.aaa) { const ao = a3.getObjectByName('aort'); if (ao) ao.scale.set(2.6, 2.6, 1); }
      anat.add(a3);
    }
    for (const o of S0.L) if (COL[o.k] && o.type !== 'bone' && (!ANATSRC || FLU[o.k])) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: COL[o.k], transparent: true, opacity: 0.35, depthTest: false })); m.scale.set(...o.r); m.position.set(...o.c); m.renderOrder = 6; anat.add(m); }
    if (!ANATSRC) { const a = new THREE.Mesh(new THREE.CylinderGeometry(c.aaa ? 0.031 : 0.0115, c.aaa ? 0.031 : 0.0115, 0.39, 16), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.35, depthTest: false })); a.rotation.x = Math.PI / 2; a.position.set(0.012, 0.1, -0.025); a.renderOrder = 6; anat.add(a); }
    const skinMats = []; P.g.traverse((o) => { if (o.material && !skinMats.includes(o.material)) skinMats.push(o.material); });
    let usedAnat = false, mapOn = false, labOn = true, reveal = false;
    const skinMesh = P.human ? bodyMeshes(P.human) : [], snapP = new THREE.Vector3(9, 9, 9), tmp2 = new THREE.Vector3(); let snapOff = 0;
    const LAB = { karaciger: 'Karaciğer', dalak: 'Dalak', sagbobrek: 'Sağ böbrek', solbobrek: 'Sol böbrek', mesane: 'Mesane', kalp: 'Kalp', kalpboslugu: 'Boşluk', aort: 'Aort', vci: 'VCİ', safra: 'Safra kesesi', omurga: 'Omurga', 'karaciğer damarı': 'Ven', 'akciğer': 'Akciğer', kaburga: 'Kaburga' };
    const mapCv = document.createElement('canvas'); mapCv.width = 400; mapCv.height = 320; mapCv.style.cssText = 'position:absolute;left:18px;bottom:52px;width:300px;height:240px;border:1px solid #24394b;border-radius:4px;background:#0b0f14;display:none';
    view.appendChild(mapCv); const mctx = mapCv.getContext('2d'), mimg = mctx.createImageData(400, 320);
    const MCOL = { 'karın duvarı': [150, 110, 90], 'yumuşak doku': [120, 90, 80], kaburga: [235, 230, 215], omurga: [235, 230, 215], kemik: [235, 230, 215], 'akciğer': [60, 70, 90], 'bağırsak gazı': [90, 80, 70], karaciger: [150, 60, 45], dalak: [120, 50, 80], sagbobrek: [170, 90, 60], solbobrek: [170, 90, 60], mesane: [220, 200, 80], mesaneduvar: [240, 230, 180], kalp: [170, 40, 50], kalpboslugu: [110, 10, 20], perikard: [230, 220, 200], perikardsivi: [60, 120, 230], morison: [200, 150, 110], splenorenal: [200, 150, 110], douglas: [200, 150, 110], aort: [200, 30, 30], aortduvar: [230, 200, 190], vci: [70, 60, 160], safra: [60, 150, 60], safraduvar: [200, 230, 180], tas: [255, 255, 255], perikolesistik: [60, 120, 230], 'karaciğer damarı': [80, 60, 170] };
    function drawMap() {
      const inv = new Map(); for (const [o, k] of OID) inv.set(k, (o.type === 'fluid' && /morison|splenorenal|douglas/.test(o.k)) ? [60, 120, 230] : MCOL[o.k] || [110, 110, 110]);
      const d = mimg.data; for (let p = 0; p < W * H; p++) { const k = LI[p], q = p * 4; let c3 = [11, 15, 20]; if (k >= 0) { const id = ids[k + (LF[p * 2] > 0.5 ? NS : 0) + (LF[p * 2 + 1] > 0.5 ? 1 : 0)]; if (id) c3 = inv.get(id) || c3; } d[q] = c3[0]; d[q + 1] = c3[1]; d[q + 2] = c3[2]; d[q + 3] = 255; }
      mctx.putImageData(mimg, 0, 0); mctx.fillStyle = '#9fb4c6'; mctx.font = 'bold 14px Arial'; mctx.fillText('KESİT HARİTASI (öğrenme)', 10, H - 10);
    }
    const skinX = (v) => { for (const m of skinMats) { m.transparent = v; m.opacity = v ? 0.22 : 1; m.depthWrite = !v; m.needsUpdate = true; } };
    const setAnat = (v) => { anat.visible = v; reveal = v; if (GP) { if (v) usedAnat = true; skinX(v); if (frozen) render(); return; } mapOn = v; mapCv.style.display = v ? 'block' : 'none'; if (v) { usedAnat = true; drawMap(); } for (const m of skinMats) { m.transparent = v; m.opacity = v ? 0.35 : 1; m.depthWrite = !v; m.needsUpdate = true; } };

    // --- prob durumu ---
    const pose = { p: new THREE.Vector3(-0.15, 0.2, -0.05), n: new THREE.Vector3(-0.6, 0.8, 0).normalize(), phi: 0, alpha: 0, beta: 0, touch: false };
    { const h = P.torso; ray.set(new THREE.Vector3(-0.13, 0.6, -0.06), new THREE.Vector3(0, -1, 0)); scene.updateMatrixWorld(); const hit = ray.intersectObject(h, false)[0]; if (hit) { pose.p.copy(hit.point); wNormal(hit, pose.n); pose.touch = true; } }
    const M = new THREE.Vector3(), D = new THREE.Vector3(), PN = new THREE.Vector3(), tmp = new THREE.Vector3();
    function frame() {
      const n = pose.n; M.set(0, 0, -1).addScaledVector(n, n.z).normalize();          // φ=0: işaret başa doğru (sagittal)
      M.applyAxisAngle(n, pose.phi);                                                    // φ=+90°: hastanın sağına (transvers)
      D.copy(n).negate().applyAxisAngle(M, pose.alpha);                                 // yelpaze: düzlem M ekseni etrafında eğilir
      PN.crossVectors(M, D).normalize();
      D.applyAxisAngle(PN, pose.beta); M.applyAxisAngle(PN, pose.beta);                 // sallama: düzlem içinde topuk-burun
      const B = new THREE.Matrix4().makeBasis(M, tmp.copy(D).negate(), PN.clone().negate()); probe.quaternion.setFromRotationMatrix(B);
      // görsel prob görünür derinin üstüne oturur (içine batmaz); ses demeti yine pose.p'den hesaplanır
      if (skinMesh.length && snapP.distanceToSquared(pose.p) > 0.000004) { snapP.copy(pose.p); const h = rayHit(skinMesh, tmp.copy(pose.p).addScaledVector(pose.n, 0.3), tmp2.copy(pose.n).negate()); snapOff = h ? h.point.clone().sub(pose.p).dot(pose.n) : 0; snapOff = Math.max(-0.05, Math.min(0.08, snapOff)); window.__snap = snapOff; }
      probe.position.copy(pose.p).addScaledVector(pose.n, snapOff + 0.002);
      fan.quaternion.copy(probe.quaternion); fan.position.copy(probe.position);
    }

    // --- görüntü üretimi ---
    const W = 400, H = 320, AX = 200, AY = -30, RMIN = 36, RMAX = H - 8 - AY, AH = 240, ECGH = 36;
    let GP = null;
    if (USGPU.anatomyReady()) { try { GP = USGPU.createUSG({ cc: c, W, H, AW: W, AH, TH, DEP, AX, AY, RMIN, RMAX }); } catch (e) { console.warn('GPU USG açılamadı, CPU motoru', e); GP = null; } }
    const OY = GP ? AH : 0, HR = Math.round(72 * (c.hrK || 1));
    us.width = 400; us.height = GP ? AH + H + ECGH : 320; us.classList.add('big'); if (GP) { us.classList.add('gpu'); usl.classList.add('gpu'); } us.style.display = 'block'; usl.style.display = 'block'; usl.classList.add('big');
    const ctx = us.getContext('2d');
    // piksel → (ışın, örnek) bilinear arama tablosu
    const LI = new Int32Array(W * H).fill(-1), LF = new Float32Array(W * H * 2);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x - AX, dy = y - AY, rr = Math.hypot(dx, dy), th = Math.atan2(dx, dy);
      if (rr >= RMIN && rr < RMAX && Math.abs(th) < TH) { const fi = ((TH + th) / (2 * TH)) * (NR - 1), fj = Math.min(NS - 1.001, ((rr - RMIN) / (RMAX - RMIN)) * (NS - 1)); const i = Math.min(NR - 2, Math.floor(fi)), j = Math.floor(fj); const p = y * W + x; LI[p] = i * NS + j; LF[p * 2] = fi - i; LF[p * 2 + 1] = fj - j; } }
    const buf = new Float32Array(NR * NS), tmpB = new Float32Array(NR * NS), ids = new Uint8Array(NR * NS), img = ctx.createImageData(W, H);
    const OID = new Map(); const oid = (o) => { let k = OID.get(o); if (k === undefined) { k = OID.size + 1; OID.set(o, k); } return k; };
    const LOG = Math.log1p(5 * 1.25), cen = new Map();
    const GU = 512, GV = 512, SPK = new Float32Array(GU * GV);
    { const raw = new Float32Array(GU * GV); let sd = 1234567; const rnd = () => ((sd = Math.imul(sd ^ (sd >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
      for (let k = 0; k < GU * GV; k++) { const a = rnd() * 2 - 1, b = rnd() * 2 - 1; raw[k] = a; SPK[k] = b; }
      // karmaşık alanı yanal 5, eksenel 2 hücre bulanıklaştır → genlik = Rayleigh benek (yanal uzamış)
      const blur = (A) => { const o = new Float32Array(GU * GV); for (let v = 0; v < GV; v++) for (let u = 0; u < GU; u++) { let s2 = 0; for (let du = -3; du <= 3; du++) { const w = 1 - Math.abs(du) / 4; s2 += w * (A[v * GU + ((u + du) & (GU - 1))]); } o[v * GU + u] = s2; }
        const o2 = new Float32Array(GU * GV); for (let v = 0; v < GV; v++) for (let u = 0; u < GU; u++) o2[v * GU + u] = 0.25 * o[((v + GV - 1) % GV) * GU + u] + 0.5 * o[v * GU + u] + 0.25 * o[((v + 1) % GV) * GU + u]; return o2; };
      const re = blur(raw), im = blur(SPK); let mean = 0; for (let k = 0; k < GU * GV; k++) { SPK[k] = Math.hypot(re[k], im[k]); mean += SPK[k]; } mean /= GU * GV; for (let k = 0; k < GU * GV; k++) SPK[k] /= mean; }
    const PU = new Int32Array(W * H), PV = new Int32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x - AX, dy = y - AY; PU[y * W + x] = Math.floor((Math.atan2(dx, dy) + TH) * 200); PV[y * W + x] = Math.floor(Math.hypot(dx, dy) * 1.6); }
    let spO = 0, spLast = new THREE.Vector3(9, 9, 9), spPhi = 9;
    let counts = {}, total = 0, t = 0, frameN = 0, gain = 1;
    const DIRS = []; for (let i = 0; i < NR; i++) { const th = TH - (2 * TH * i) / (NR - 1); DIRS.push([Math.sin(th), Math.cos(th)]); }
    const last = { p: new THREE.Vector3(), m: new THREE.Vector3(), d: new THREE.Vector3() };
    function render() {
      if (GP) {
        last.p.copy(pose.p); last.m.copy(M); last.d.copy(D);
        GP.render(pose, M, D, t / 60, { gain, reveal }); counts = GP.counts; total = GP.total;
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, us.width, us.height); ctx.drawImage(GP.canvas, 0, 0);
        atlasOverlay(); mmode(); ctx.save(); ctx.translate(0, OY); overlay(GP.cen, GP.NR, GP.NS); ctx.restore(); ecg(); return;
      }
      S0.setT(t / 60); counts = {}; total = 0; cen.clear(); const dr = DEP / NS;
      last.p.copy(pose.p); last.m.copy(M); last.d.copy(D);
      if (!pose.touch) buf.fill(0);
      else for (let i = 0; i < NR; i++) {
        const [sn, cs] = DIRS[i], rx = D.x * cs + M.x * sn, ry = D.y * cs + M.y * sn, rz = D.z * cs + M.z * sn;
        let att = 1, prev = null, out = false;
        for (let j = 0; j < NS; j++) {
          const r = (j + 0.6) * dr, x = pose.p.x + rx * r, y = pose.p.y + ry * r, z = pose.p.z + rz * r;
          let v = 0;
          if (out) { buf[i * NS + j] = 0; ids[i * NS + j] = 0; continue; }
          const o = S0(x, y, z);
          if (o.type === 'air') { if (j > 4) out = true; buf[i * NS + j] = 0; ids[i * NS + j] = 0; prev = o; continue; }
          const sp = 0.55 + 0.9 * vnoise(x * 260, y * 260, z * 260);   // organ içi kaba heterojenlik (2–4 mm)   // dokuya bağlı yumuşak benek (Rayleigh benzeri)
          if (o.type === 'bone') { if (prev !== o) { v = att * 1.3; att *= 0.025; } else v = att * 0.25 * sp; }
          else if (o.type === 'gas') { if (prev !== o) { v = att * 1.1; att *= 0.12; } else v = att * (0.35 + 0.4 * Math.abs(Math.sin(j * 0.9))) * sp; }   // kirli gölge + yansıma
          else if (o.type === 'fluid') { v = att * (o.e + 0.03 * sp); att = Math.min(1.8, att * 1.016); }               // anekoik + arka güçlenme
          else { v = att * o.e * sp; if (prev && prev.e !== o.e && prev.type !== 'air') v += 0.35 * att; }   // parankim + arayüz yansıması
          if (j < 7) v += 0.18 * (1 - j / 7) * (0.6 + sp * 0.5);   // yakın alan yankılanma bandı
          v *= 1 - 0.28 * (j / NS);
          buf[i * NS + j] = v; ids[i * NS + j] = oid(o); prev = o;
          if (att > 0.12 && LAB[o.k] && (o.type !== 'bone' || o.k === 'omurga')) { let a = cen.get(o.k); if (!a) cen.set(o.k, (a = [0, 0, 0])); a[0] += i; a[1] += j; a[2]++; }
          if (att > 0.3) { counts[o.k] = (counts[o.k] || 0) + 1; total++; }
        }
      }
      // kenar yumuşatma: eksenel [1 2 1], yanal [1 2 1] (gerçek cihazdaki nokta yayılım fonksiyonu)
      for (let i = 0; i < NR; i++) { const o = i * NS; tmpB[o] = buf[o]; for (let j = 1; j < NS - 1; j++) tmpB[o + j] = (buf[o + j - 1] + 2 * buf[o + j] + buf[o + j + 1]) * 0.25; tmpB[o + NS - 1] = buf[o + NS - 1]; }
      for (let i = 0; i < NR; i++) { const a = Math.max(0, i - 1) * NS, b = i * NS, c2 = Math.min(NR - 1, i + 1) * NS; for (let j = 0; j < NS; j++) buf[b + j] = (tmpB[a + j] + 2 * tmpB[b + j] + tmpB[c2 + j]) * 0.25; }
      const d = img.data, nz = (t * 0.37) | 0;
      if (spLast.distanceTo(pose.p) > 0.0015 || Math.abs(spPhi - pose.phi - pose.alpha) > 0.02) { spLast.copy(pose.p); spPhi = pose.phi + pose.alpha; spO = (Math.random() * GU * GV) | 0; }   // prob hareket edince benek değişir, durunca sabit
      for (let p = 0; p < W * H; p++) { const k = LI[p], q = p * 4; let g = 0;
        if (k >= 0) { const fi = LF[p * 2], fj = LF[p * 2 + 1], v = (buf[k] * (1 - fj) + buf[k + 1] * fj) * (1 - fi) + (buf[k + NS] * (1 - fj) + buf[k + NS + 1] * fj) * fi;
          const th = Math.abs(fi), edge = 1;   // (yelpaze kenarı)
          const sk = 0.45 + 0.55 * SPK[(((PV[p] & (GV - 1)) * GU + (PU[p] & (GU - 1))) + spO) % (GU * GV)];
          g = (Math.log1p(5 * Math.max(0, v) * sk * 0.82 * gain) / LOG) * 250 + (hash3(p, nz, 1) - 0.5) * 4; }
        d[q] = d[q + 1] = d[q + 2] = g < 0 ? 0 : g > 255 ? 255 : g; d[q + 3] = 255; }
      ctx.putImageData(img, 0, 0);
      if (mapOn) drawMap();
      overlay(cen, NR, NS);
    }
    function overlay(cen, NR, NS) {
      if (labOn && pose.touch) { ctx.font = 'bold 12px Arial'; ctx.textBaseline = 'middle';
        for (const [k, a] of cen) { if (a[2] < 90 || !LAB[k]) continue; const fi = a[0] / a[2], fj = a[1] / a[2], th = (fi / (NR - 1)) * 2 * TH - TH, rr = RMIN + (fj / (NS - 1)) * (RMAX - RMIN), px = AX + rr * Math.sin(th), py = AY + rr * Math.cos(th), tx = LAB[k], w = ctx.measureText(tx).width;
          ctx.fillStyle = '#19f0ff'; ctx.beginPath(); ctx.arc(px - w / 2 - 9, py, 3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(10,14,18,.72)'; ctx.fillRect(px - w / 2 - 3, py - 9, w + 6, 18); ctx.fillStyle = '#e8eef4'; ctx.fillText(tx, px - w / 2, py); }
        ctx.textBaseline = 'alphabetic'; }
      // kaplama: işaret noktası (ekranın solu = prob çentiği), derinlik cetveli, kumpas
      ctx.fillStyle = '#19f0ff'; ctx.beginPath(); ctx.arc(AX - Math.sin(TH) * RMIN - 14, 10, 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#9fb4c6'; ctx.font = '11px Arial';
      for (let cm = 2; cm <= 16; cm += 2) { const y = AY + RMIN + ((RMAX - RMIN) * cm) / 16; ctx.fillRect(W - 14, y, 6, 1); if (cm % 4 === 0) ctx.fillText(cm, W - 30, y + 4); }
      ctx.fillText(`${EXN} · konveks ${exam === 'gb' ? 4 : 3.5} MHz`, 6, H - 6);
      if (!pose.touch) { ctx.fillStyle = '#ffd84a'; ctx.font = 'bold 15px Arial'; ctx.fillText('PROB TEMASTA DEĞİL', 84, 120); }
      if (cal.length) { ctx.strokeStyle = '#ffd84a'; ctx.fillStyle = '#ffd84a'; ctx.lineWidth = 1.5; for (const q of cal) { ctx.beginPath(); ctx.moveTo(q.x - 5, q.y); ctx.lineTo(q.x + 5, q.y); ctx.moveTo(q.x, q.y - 5); ctx.lineTo(q.x, q.y + 5); ctx.stroke(); }
        if (cal.length === 2) { ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(cal[0].x, cal[0].y); ctx.lineTo(cal[1].x, cal[1].y); ctx.stroke(); ctx.setLineDash([]); ctx.font = 'bold 14px Arial'; ctx.fillText(`${(meas * 100).toFixed(2)} cm`, Math.min(cal[0].x, cal[1].x) + 6, Math.max(cal[0].y, cal[1].y) + 16); } }
      ctx.font = '11px Arial'; ctx.fillStyle = '#7f93a6'; ctx.fillText(`${EXN} · 16 cm · ${HR}/dk`, 22, 14);
      if (pose.touch && Math.abs(last.p.x) > 0.02) { const rgt = last.p.x < 0, tx = `${rgt ? 'SAĞ' : 'SOL'} ${last.p.z < -0.13 ? 'HEMİTORAKS' : 'TARAF'}`; ctx.font = 'bold 14px Arial'; const w = ctx.measureText(tx).width; ctx.fillStyle = 'rgba(8,14,20,.75)'; ctx.fillRect(6, H - 42, w + 12, 20); ctx.fillStyle = rgt ? '#ffb347' : '#6fd3ff'; ctx.fillText(tx, 12, H - 27); }
      if (frozen) { ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 13px Arial'; ctx.fillText('❄ DONDURULDU', W - 118, 16); ctx.fillStyle = '#ffb0b0'; ctx.font = '10px Arial'; ctx.fillText('Boşluk: çöz', W - 84, 29); } else { ctx.fillStyle = '#7f93a6'; ctx.font = '11px Arial'; ctx.fillText('CANLI', W - 48, 14); }
    }
    // üst panel: kesit illüstrasyonu üzerine prob, rozetler
    function atlasOverlay() {
      const px = W / 2, py = AH * 0.2;
      ctx.save();
      // kablo + prob gövdesi (yelpazenin tepesinde, vücuttan dışarı)
      ctx.strokeStyle = '#6b737c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px, py - 46); ctx.bezierCurveTo(px + 10, py - 80, px + 70, py - 70, px + 120, py - 95); ctx.stroke();
      const g = ctx.createLinearGradient(px - 13, 0, px + 13, 0); g.addColorStop(0, '#8d959e'); g.addColorStop(0.5, '#e4e8ec'); g.addColorStop(1, '#7a828a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(px - 9, py - 48); ctx.lineTo(px + 9, py - 48); ctx.lineTo(px + 15, py - 6); ctx.quadraticCurveTo(px, py + 2, px - 15, py - 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff8a1a'; ctx.beginPath(); ctx.arc(px - 11, py - 14, 3, 0, 7); ctx.fill();   // işaret çentiği: ekranın solu
      ctx.fillStyle = 'rgba(255,240,200,.55)'; ctx.beginPath(); ctx.ellipse(px, py - 1, 15, 4, 0, 0, 7); ctx.fill();
      // rozetler
      ctx.font = 'bold 11px Arial'; const t1 = 'ÖĞRETİM MODELİ', w1 = ctx.measureText(t1).width; ctx.strokeStyle = '#e8c15a'; ctx.lineWidth = 1.2; ctx.fillStyle = 'rgba(10,14,18,.75)';
      ctx.beginPath(); ctx.roundRect(8, 8, w1 + 16, 20, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8c15a'; ctx.fillText(t1, 16, 22);
      const f = {}; for (const k in counts) f[k] = counts[k] / Math.max(1, total); const cl = classify(f);
      const t2 = cl.length ? cl[0][1] : ({ eko: 'EKO · kalp penceresi ara', fast: 'FAST · pencere ara', efast: 'eFAST · pencere ara', aorta: 'Aort · pencere ara', gb: 'Safra kesesi · pencere ara' })[exam]; ctx.font = 'bold 12px Arial'; const w2 = ctx.measureText(t2).width;
      ctx.fillStyle = cl.length ? '#4fc8f0' : 'rgba(79,200,240,.35)'; ctx.beginPath(); ctx.roundRect(W - w2 - 26, 8, w2 + 18, 22, 11); ctx.fill(); ctx.fillStyle = '#04121a'; ctx.fillText(t2, W - w2 - 17, 23);
      ctx.fillStyle = 'rgba(159,180,198,.6)'; ctx.font = '10px Arial'; ctx.fillText('kesit = probun düzlemi · renkler temsilidir', 8, AH - 8);
      if (reveal) { ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 11px Arial'; ctx.fillText('PATOLOJİ GÖSTERİLİYOR (−10)', W - 190, AH - 8); }
      ctx.fillStyle = '#1d2a36'; ctx.fillRect(0, AH - 1, W, 1);
      ctx.restore();
    }
    // M-mod: orta hattan geçen tek çizginin zamanla akışı. Kayma varsa plevra altı "kum" (deniz kıyısı), pnömotoraksta yatay çizgiler (barkod)
    const MMW = W - 16, MMH = 100, MMY = AH - 112, mmImg = ctx.createImageData(MMW, MMH); let mmX = 0, mmOn = 0;
    for (let k = 3; k < mmImg.data.length; k += 4) mmImg.data[k] = 255;
    function mmode() {
      const lung = GP && GP.lungRays > GP.NR * 0.3 && last.p.z < -0.13; mmOn = lung ? Math.min(20, mmOn + 1) : Math.max(0, mmOn - 1);
      if (!mmOn) return;
      const col = ctx.getImageData(AX, OY + RMIN, 1, Math.round((RMAX - RMIN) * 0.42)).data, n = col.length / 4, d = mmImg.data;
      for (let rep2 = 0; rep2 < 2; rep2++) { for (let y = 0; y < MMH; y++) { const v = col[Math.min(n - 1, Math.floor((y / MMH) * n)) * 4], q = (y * MMW + mmX) * 4; d[q] = d[q + 1] = d[q + 2] = v; } mmX = (mmX + 1) % MMW; }
      for (let y = 0; y < MMH; y++) { const q = (y * MMW + mmX) * 4; d[q] = d[q + 1] = d[q + 2] = 0; }
      ctx.fillStyle = '#05080b'; ctx.fillRect(4, MMY - 16, MMW + 8, MMH + 20); ctx.putImageData(mmImg, 8, MMY);
      ctx.fillStyle = '#ffd84a'; ctx.font = 'bold 11px Arial'; ctx.fillText('M-MOD · kum = kayma var · yalnız düz çizgi (barkod) = pnömotoraks', 8, MMY - 4);
    }
    // EKG şeridi (kalp atımıyla eş zamanlı)
    const ecgBuf = new Float32Array(W); let ecgX = 0, lastBeat = 0;
    function ecg() {
      const y0 = AH + H, hr = HR, ph = ((t / 60) * hr / 60) % 1;
      for (let k = 0; k < 3; k++) { const q = (ph + k * 0.004) % 1; let v = 0; if (q < 0.08) v = 0.12 * Math.sin((q / 0.08) * Math.PI); else if (q > 0.16 && q < 0.18) v = -0.15; else if (q >= 0.18 && q < 0.21) v = 1; else if (q >= 0.21 && q < 0.23) v = -0.3; else if (q > 0.38 && q < 0.52) v = 0.25 * Math.sin(((q - 0.38) / 0.14) * Math.PI); ecgBuf[ecgX] = v; ecgX = (ecgX + 1) % W; }
      ctx.fillStyle = '#05080b'; ctx.fillRect(0, y0, W, ECGH); ctx.strokeStyle = '#3ddc84'; ctx.lineWidth = 1.4; ctx.beginPath();
      for (let x = 0; x < W; x++) { const v = ecgBuf[x], y = y0 + ECGH - 8 - v * 22; if (x === 0 || x === ecgX) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke();
      ctx.fillStyle = '#05080b'; ctx.fillRect(ecgX, y0, 8, ECGH); ctx.fillStyle = '#3ddc84'; ctx.font = '10px Arial'; ctx.fillText(`SR ${hr}/dk`, 6, y0 + 11);
    }
    // görüntü pikseli → 3D nokta (kumpas)
    const pix3D = (px, py) => { const dx = px - AX, dy = py - AY, rr = Math.hypot(dx, dy), th = Math.atan2(dx, dy); if (rr < RMIN || rr > RMAX || Math.abs(th) > TH) return null;
      const r = ((rr - RMIN) / (RMAX - RMIN)) * DEP, sn = Math.sin(-th), cs = Math.cos(th); return last.p.clone().addScaledVector(last.d, cs * r).addScaledVector(last.m, sn * r); };
    let cal = [], meas = 0, calOn = false, frozen = false;
    us.style.pointerEvents = 'auto';
    us.onclick = (e) => {
      if (!calOn) return; const r = us.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W, py = ((e.clientY - r.top) / r.height) * us.height - OY;
      if (!pix3D(px, py)) return; if (cal.length >= 2) cal = []; cal.push({ x: px, y: py, p: pix3D(px, py) });
      if (cal.length === 2) { meas = cal[0].p.distanceTo(cal[1].p); measures.push({ v: meas, k: dominant() }); logLine(S.log, true, `Ölçüm: ${(meas * 100).toFixed(2)} cm`); }
      if (frozen) render();
    };
    const measures = [];
    const dominant = () => Object.entries(counts).sort((a, b) => b[1] - a[1]).map((e) => e[0]);

    // --- panel ---
    const TASK = {
      fast: 'Probu karında <b>serbestçe</b> gezdir. FAST için dört pencereyi kendin bul ve her birinde <b>Boşluk</b> ile görüntüyü kaydet: sağ üst kadran (Morison), sol üst kadran (splenorenal), subksifoid (kalp), suprapubik (mesane). Kaburgalar gölge yapar: probu kaburga aralığına çevir. Sonra karar ver.',
      aorta: 'Epigastrden göbeğe kadar <b>transvers</b> kesitte (prob çentiği hastanın sağına) aortu izle: omurga gövdesinin önündeki yuvarlak siyah yapı. Proksimal, orta ve distal düzeyde kaydet; <b>C</b> ile kumpası açıp ön-arka çapı ölç.',
      efast: 'Genişletilmiş FAST: dört karın penceresine ek olarak <b>iki ön göğüs</b> penceresi. Probu orta klavikular hatta, 2.–4. aralığa uzunlamasına koy: iki kaburga gölgesi arasında parlak <b>plevra çizgisi</b> görünür. Kayma (parıltı) varsa o tarafta pnömotoraks yoktur; kayma yok + yalnız A çizgileri = pnömotoraks. Küçük pnömotoraksta probu yana kaydırırsan <b>lung point</b>u görürsün: ekranın bir yanı kayar, öbür yanı durur ve sınır nefesle yer değiştirir. Her pencereyi <b>Boşluk</b> ile kaydet.',
      eko: 'Yatak başı <b>kalp EKO</b>: en az iki pencere bul ve <b>Boşluk</b> ile kaydet. <b>Subksifoid</b>: probu ksifoidin hemen altına koy, <b>S</b> tuşuyla yelpazeyi yaklaşık −30° başa doğru eğ. <b>Parasternal</b>: sternumun solunda 3.–4. aralık. <b>Apikal</b>: sol meme başının altı-yanı. Bak: kalp çevresinde siyah sıvı (perikardiyal efüzyon) var mı, duvarlar ne kadar güçlü kasılıyor?',
      gb: 'Sağ üst kadranda, kaburga kenarının altında safra kesesini bul (karaciğer içinde siyah armut). Uzun ekseni boyunca kaydet; duvar kalınlığını <b>C</b> kumpasla ölçebilirsin. Taş: parlak nokta + arkasında gölge.',
    }[exam];
    const S = sidePanel(exam === 'eko' ? 'YATAK BAŞI EKO' : exam === 'aorta' ? 'AORT USG' : exam === 'gb' ? 'SAFRA KESESİ USG' : EXN + ' USG', `${c.age} yaş · ${c.sex} · ${c.cc}`, TASK);
    S.ctl.innerHTML = `<div style="font-size:13px;opacity:.8;margin-bottom:6px">Fare: kaydır · Tekerlek / Q-E: döndür · W-S: yelpaze · A-D: salla · Boşluk: dondur + kaydet · C: kumpas · H: anatomi (puan düşer)</div>
      <label style="font-size:13px">Dönüş <input type="range" min="-180" max="180" value="0" data-k="phi" style="width:100%"></label>
      <label style="font-size:13px">Yelpaze <input type="range" min="-70" max="70" value="0" data-k="alpha" style="width:100%"></label>
      <label style="font-size:13px">Sallama <input type="range" min="-35" max="35" value="0" data-k="beta" style="width:100%"></label>
      <button class="btn" data-a="cap">📷 Dondur + kaydet (Boşluk)</button><button class="btn" data-a="cal">📏 Kumpas (C)</button><button class="btn" data-a="lab">🏷 Etiketler: AÇIK (L)</button><button class="btn" data-a="anat">👁 Kesit haritası + anatomi (H · −10)</button><button class="btn go" data-a="dec">Karar ver ▸</button>
      <div class="caps" style="display:flex;flex-wrap:wrap;gap:4px"></div>`;
    const sliders = [...S.ctl.querySelectorAll('input[type=range]')], capsEl = S.ctl.querySelector('.caps');
    const syncSl = () => { for (const s of sliders) s.value = Math.round((pose[s.dataset.k] * 180) / Math.PI); };
    sliders.forEach((s) => (s.oninput = () => { pose[s.dataset.k] = (+s.value * Math.PI) / 180; frozen = false; }));
    hint.textContent = 'Fareyi hastanın üstünde gezdir: prob onu takip eder · Tekerlek: döndür';

    const caps = [];
    const classify = (f) => {
      const out = [];
      if (isF) {
        if (exam === 'efast' && GP && GP.lungRays > GP.NR * 0.3 && last.p.z < -0.15 && Math.abs(last.p.x) > 0.03) out.push([last.p.x < 0 ? 'lr' : 'll', `Akciğer · ${last.p.x < 0 ? 'sağ' : 'sol'} ön göğüs`, Math.min(1, GP.lungRays / (GP.NR * 0.6))]);
        if ((f.karaciger || 0) > 0.08 && (f.sagbobrek || 0) > 0.02 && (f.morison || 0) > 0.0008) out.push(['ruq', 'Sağ üst kadran (Morison)', Math.min(1, (f.sagbobrek / 0.06 + f.karaciger / 0.25) / 2)]);
        if ((f.dalak || 0) > 0.04 && (f.solbobrek || 0) > 0.015 && (f.splenorenal || 0) > 0.0006) out.push(['luq', 'Sol üst kadran (splenorenal)', Math.min(1, (f.solbobrek / 0.05 + f.dalak / 0.15) / 2)]);
        if (((f.kalp || 0) + (f.kalpboslugu || 0)) > 0.04) out.push(['sx', last.p.z < -0.24 && Math.abs(last.p.x) > 0.02 ? 'Parasternal (kalp)' : 'Subksifoid (kalp)', Math.min(1, ((f.kalp || 0) + (f.kalpboslugu || 0)) / 0.12)]);
        if ((f.mesane || 0) > 0.03) out.push(['pel', 'Suprapubik (mesane)', Math.min(1, f.mesane / 0.1)]);
      } else if (exam === 'eko') {
        const hk = (f.kalp || 0) + (f.kalpboslugu || 0) + (f.perikardsivi || 0);
        if (hk > 0.04) { const w = last.p.x > 0.055 && last.p.z > -0.29 ? ['ap', 'Apikal (kalp)'] : last.p.z < -0.235 ? ['ps', 'Parasternal (kalp)'] : ['sx', 'Subksifoid (kalp)']; out.push([w[0], w[1], Math.min(1, hk / 0.12)]); }
      } else if (exam === 'aorta') {
        const tr = Math.abs(last.m.z) < 0.45;
        if ((f.aort || 0) + (f.aortduvar || 0) > 0.003 && tr) out.push([last.p.z < -0.07 ? 'prox' : last.p.z < 0.03 ? 'mid' : 'dist', `Aort transvers · ${last.p.z < -0.07 ? 'proksimal' : last.p.z < 0.03 ? 'orta' : 'distal'}`, 1]);
        else if ((f.aort || 0) > 0.003) out.push(['long', 'Aort uzun eksen', 0.6]);
      } else {
        if ((f.safra || 0) > 0.006) out.push(['gb', `Safra kesesi${Math.abs(last.m.z) > 0.6 ? ' · uzun eksen' : ' · kısa eksen'}`, Math.min(1, f.safra / 0.03)]);
      }
      return out;
    };
    function capture() {
      if (!pose.touch) return; const lo = labOn; labOn = false; render(); labOn = lo; frozen = true;
      const f = {}; for (const k in counts) f[k] = counts[k] / Math.max(1, total);
      const cls = classify(f), seen = Object.entries(f).filter(([k, v]) => v > 0.02 && NICE[k]).sort((a, b) => b[1] - a[1]).map(([k]) => NICE[k]);
      const flS = c.fluidSites || {}, FLK = { morison: flS.ruq, splenorenal: flS.luq, douglas: flS.pel, perikardsivi: flS.sx, perikolesistik: c.gb === 'kolesistit' };
      const fluidSeen = Object.keys(FLK).filter((k) => (GP ? FLK[k] : S0.L.some((o) => o.k === k && o.type === 'fluid')) && (f[k] || 0) > 0.0015);
      const stoneSeen = (f.tas || 0) > 0.0004;
      caps.push({ cls, f, fluidSeen, stoneSeen, z: last.p.z });
      const th = document.createElement('canvas'); th.width = 80; th.height = 64; th.getContext('2d').drawImage(us, 0, OY, W, H, 0, 0, 80, 64); if (labOn) render(); th.style.cssText = 'border:1px solid #24394b;border-radius:2px'; th.title = seen.join(', '); capsEl.appendChild(th);
      logLine(S.log, cls.length > 0, `Kayıt ${caps.length}: ${cls.length ? cls.map((x) => x[1] + (x[2] < 0.5 ? ' (kısmi)' : '')).join(' · ') : 'standart pencere değil'}${seen.length ? ' — görülen: ' + seen.slice(0, 4).join(', ') : ''}`);
    }
    S.ctl.querySelector('[data-a=cap]').onclick = capture;
    S.ctl.querySelector('[data-a=cal]').onclick = () => { calOn = !calOn; cal = []; S.ctl.querySelector('[data-a=cal]').style.borderColor = calOn ? '#ffd84a' : ''; hint.textContent = calOn ? 'Kumpas açık: görüntü üzerinde iki noktaya tıkla (önce Boşluk ile dondur)' : 'Fareyi hastanın üstünde gezdir'; };
    const togLab = () => { labOn = !labOn; S.ctl.querySelector('[data-a=lab]').textContent = `🏷 Etiketler: ${labOn ? 'AÇIK' : 'KAPALI'} (L)`; if (frozen) render(); };
    S.ctl.querySelector('[data-a=lab]').onclick = togLab;
    S.ctl.querySelector('[data-a=anat]').onclick = () => setAnat(!anat.visible);
    S.ctl.querySelector('[data-a=dec]').onclick = decide;

    function decide() {
      const got = {}; for (const cp of caps) for (const [k, , q] of cp.cls) got[k] = Math.max(got[k] || 0, q);
      const opts = exam === 'efast' ? [['00', 'Sıvı YOK · iki akciğerde kayma VAR'], ['10', 'Serbest sıvı VAR · iki akciğerde kayma VAR'], ['0R', 'Sıvı yok · SAĞ pnömotoraks'], ['0L', 'Sıvı yok · SOL pnömotoraks'], ['1R', 'Serbest sıvı VAR + SAĞ pnömotoraks'], ['1L', 'Serbest sıvı VAR + SOL pnömotoraks']]
        : exam === 'fast' ? [['1', 'Serbest sıvı VAR (FAST pozitif)'], ['0', 'Serbest sıvı YOK (FAST negatif)']]
        : exam === 'eko' ? [['normal', 'Normal kasılma, perikardiyal sıvı yok'], ['tamp', 'Perikardiyal efüzyon (kalp çevresinde siyah halka) · tamponad'], ['low', 'Sol ventrikül kasılması belirgin azalmış (düşük EF)'], ['hyper', 'Hiperdinamik, küçük ve boş kalp (hipovolemi)']]
        : exam === 'aorta' ? [['1', 'Abdominal aort anevrizması (çap ≥ 3 cm) → acil damar cerrahisi'], ['0', 'Aort çapı normal']]
        : [['normal', 'Normal safra kesesi'], ['tas', 'Kolelitiazis: taş var, duvar normal'], ['kolesistit', 'Akut kolesistit: taş + kalın duvar + perikolesistik sıvı']];
      S.task.innerHTML = 'Kayıtlarına göre kararın?'; const keep = S.ctl.querySelector('.caps'); S.ctl.innerHTML = opts.map(([v, tx]) => `<button class="btn" data-v="${v}">${tx}</button>`).join(''); S.ctl.appendChild(keep);
      const LBL = Object.fromEntries(opts); S.ctl.querySelectorAll('.btn').forEach((b) => (b.onclick = () => { G.usgLast = { exam: EXN, pick: LBL[b.dataset.v] }; grade(b.dataset.v, got); }));
    }
    function grade(v, got) {
      let sc = 0; const msg = [];
      if (exam === 'efast') {
        const fluid = !!c.fluid, px = c.ptx ? (c.ptx < 0 ? 'R' : 'L') : '0', okF = (v[0] === '1') === fluid, okP = v[1] === px;
        for (const [k, n] of [['ruq', 'Morison'], ['luq', 'splenorenal'], ['sx', 'kalp'], ['pel', 'suprapubik'], ['lr', 'sağ akciğer'], ['ll', 'sol akciğer']]) { sc += 6 * (got[k] || 0); if (!got[k]) msg.push(`${n} penceresi kaydedilmedi`); }
        sc += (okF ? 30 : 0) + (okP ? 34 : 0);
        msg.unshift(`${okF ? '✔' : '✖'} Karın: ${fluid ? 'serbest sıvı vardı' : 'serbest sıvı yoktu'}. ${okP ? '✔' : '✖'} Akciğer: ${px === '0' ? 'iki tarafta da plevra kayması vardı (pnömotoraks yok)' : (px === 'R' ? 'SAĞ' : 'SOL') + ' tarafta kayma yoktu, yalnız A çizgileri: pnömotoraks → göğüs tüpü'}.${c.bline ? ' Ayrıca yaygın B çizgileri: interstisyel sıvı/ödem.' : ''}`);
      } else if (exam === 'fast') {
        const fluid = !!c.fluid, ok = (v === '1') === fluid;
        const W4 = [['ruq', 'Morison'], ['luq', 'splenorenal'], ['sx', 'subksifoid'], ['pel', 'suprapubik']];
        for (const [k, n] of W4) { sc += 12 * (got[k] || 0); if (!got[k]) msg.push(`${n} penceresi kaydedilmedi`); }
        const seenF = caps.some((cp) => cp.fluidSeen.length);
        sc += ok ? 40 : 0; if (fluid && seenF) sc += 12;
        msg.unshift(ok ? (fluid ? `Doğru: FAST pozitif.${seenF ? ' Sıvıyı kayıtta gösterdin.' : ' Ama sıvıyı hiçbir kayıtta göstermedin.'} Hipotansif travma hastasında → acil laparotomi.` : 'Doğru: FAST negatif. Klinik izlem, gerekirse BT ve tekrar FAST.') : (fluid ? 'Yanlış: serbest sıvı vardı (anekoik siyah şerit), kanama atlandı.' : 'Yanlış: sıvı yoktu; siyah görünen mesane/kalp boşluğu ya da damardı.'));
      } else if (exam === 'eko') {
        const truth = c.fluidSites && c.fluidSites.sx ? 'tamp' : c.ef || 'normal', ok = v === truth, nW = ['sx', 'ps', 'ap'].filter((k) => got[k]).length;
        sc += Math.min(2, nW) * 18 + (nW >= 3 ? 6 : 0); if (nW < 2) msg.push('En az iki kalp penceresi kaydedilmeli');
        sc += ok ? 58 : 0;
        const TX = { normal: 'normal kasılma, perikardiyal sıvı yok', tamp: 'perikardiyal efüzyon; diyastolde sağ ventrikül çöküyor → tamponad: perikardiyosentez', low: 'sol ventrikül duvarları zar zor kasılıyor → düşük EF, kardiyojenik tablo: sıvıyı kısıtla, inotrop düşün', hyper: 'küçük, hızlı ve neredeyse tamamen kapanan ventrikül → hipovolemi: sıvı ve kan, kanama odağını ara' };
        msg.unshift(`${ok ? '✔ Doğru' : '✖ Yanlış'}: ${TX[truth]}.`);
      } else if (exam === 'aorta') {
        const aaa = !!c.aaa, ok = (v === '1') === aaa, tru = aaa ? 6.2 : 2.3;
        for (const k of ['prox', 'mid', 'dist']) { if (got[k]) sc += 10; else msg.push(`${k === 'prox' ? 'proksimal' : k === 'mid' ? 'orta' : 'distal'} aort kaydedilmedi`); }
        const best = measures.filter((m) => m.v > 0.012).sort((a, b) => Math.abs(a.v * 100 - tru) - Math.abs(b.v * 100 - tru))[0];
        if (best && Math.abs(best.v * 100 - tru) < 0.6) { sc += 20; msg.push(`Çap ölçümün isabetli (${(best.v * 100).toFixed(1)} cm)`); } else msg.push('Aort çapı doğru ölçülmedi (dıştan dışa, ön-arka)');
        sc += ok ? 40 : 0;
        msg.unshift(ok ? (aaa ? `Doğru: infrarenal aortta ~${tru} cm anevrizma, duvarında trombüs. Hipotansif hastada → doğrudan ameliyathane.` : 'Doğru: aort çapı normal (< 3 cm).') : (aaa ? 'Yanlış: aort ~6 cm genişlemişti — rüptüre AAA atlandı!' : 'Yanlış: aort normal çaptaydı.'));
      } else {
        const truth = c.gb || 'normal', ok = v === truth;
        if (got.gb) sc += 25; else msg.push('Safra kesesi hiçbir kayıtta görünmüyor');
        if (truth !== 'normal' && caps.some((cp) => cp.stoneSeen)) { sc += 15; msg.push('Taşı ve akustik gölgesini kaydettin'); } else if (truth !== 'normal') msg.push('Taş kayıtta görünmüyor');
        if (truth === 'kolesistit' && measures.some((m) => m.v > 0.003 && m.v < 0.012)) { sc += 10; msg.push('Duvar kalınlığını ölçtün'); } else if (truth !== 'kolesistit') sc += 10;
        sc += ok ? 50 : 0;
        msg.unshift(ok ? { normal: 'Doğru: ince duvarlı, taşsız safra kesesi.', tas: 'Doğru: kolelitiazis; duvar ince, sıvı yok → elektif cerrahi.', kolesistit: 'Doğru: akut kolesistit (duvar > 3 mm, perikolesistik sıvı) → antibiyotik + erken kolesistektomi.' }[truth] : `Yanlış: doğrusu ${({ normal: 'normal safra kesesi', tas: 'kolelitiazis', kolesistit: 'akut kolesistit' })[truth]}.`);
      }
      if (usedAnat) { sc -= 10; msg.push('Anatomi görünümü kullanıldı (−10)'); }
      cleanup(); finish(sc, msg.join('<br>'));
    }

    // --- giriş ---
    // gövdenin dışına taşan fare: prob yan duvara (flank / koltuk altı hattı) ve biraz arkaya kayar; böylece sağ-sol üst kadran,
    // splenorenal ve lateral göğüs pencereleri fareyle rahat bulunur
    const flank = () => {
      const q = new THREE.Vector3(); if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.11), q)) return false;
      let best = null;
      for (const E of [TOR, CAP, PEL]) { const dz = (q.z - E.c[2]) / E.r[2]; if (Math.abs(dz) >= 0.97) continue; const f = Math.sqrt(1 - dz * dz), rx = E.r[0] * f;
        if (Math.abs(q.x) <= rx * 0.9) continue; const ex = Math.abs(q.x) - rx, th = -Math.min(0.75, Math.max(0, ex) * 7);   // dışarı çektikçe arkaya döner
        const pt = new THREE.Vector3(Math.sign(q.x) * rx * Math.cos(th), E.c[1] + E.r[1] * f * Math.sin(th), q.z);
        if (!best || rx > best.rx) best = { rx, pt, E }; }
      if (!best) return false;
      const { pt, E } = best; pose.p.copy(pt);
      pose.n.set((pt.x - E.c[0]) / (E.r[0] ** 2), (pt.y - E.c[1]) / (E.r[1] ** 2), (pt.z - E.c[2]) / (E.r[2] ** 2)).normalize();
      return true;
    };
    // dengeli prob: fare hedef noktayı verir, prob oraya yumuşakça kayar; ön yüzde dik (tavana) tutulur, el titremesi görüntüye yansımaz
    const tgtP = new THREE.Vector3(), tgtN = new THREE.Vector3(0, 1, 0), UP = new THREE.Vector3(0, 1, 0), sp0 = new THREE.Vector3(), sn0 = new THREE.Vector3(); let hasTgt = false;
    const setTgt = () => { tgtP.copy(pose.p); tgtN.copy(pose.n); if (tgtN.y > 0.35) tgtN.addScaledVector(UP, 2.2).normalize(); if (!hasTgt) { sp0.copy(tgtP); sn0.copy(tgtN); } hasTgt = true; };
    cv.onmousemove = (e) => { if (frozen) return;   // dondurulmuş görüntü: el oynasa da kayma, ölçüm yapılabilsin (Boşluk ile çöz)
      sp0.copy(pose.p); sn0.copy(pose.n);
      const h = pickOn(P.hits, e); if (h) { pose.p.copy(h.point); wNormal(h, pose.n); } else if (!flank()) return;
      setTgt(); if (pose.touch) { pose.p.copy(sp0); pose.n.copy(sn0); } else { pose.p.copy(tgtP); pose.n.copy(tgtN); } pose.touch = true; frozen = false; };
    const onWheel = (e) => { e.preventDefault(); if (frozen) return; pose.phi += Math.sign(e.deltaY) * 0.12; if (pose.phi > Math.PI) pose.phi -= 2 * Math.PI; if (pose.phi < -Math.PI) pose.phi += 2 * Math.PI; frozen = false; syncSl(); };
    cv.addEventListener('wheel', onWheel, { passive: false });
    const keys = new Set();
    const onKey = (e) => {
      if (e.repeat && (e.code === 'Space' || e.code === 'KeyC' || e.code === 'KeyH' || e.code === 'KeyL')) return;
      if (e.code === 'Space') { e.preventDefault(); if (frozen) { frozen = false; return; } capture(); return; }   // Boşluk: dondur + kaydet / tekrar basınca çöz
      if (e.code === 'KeyC') { S.ctl.querySelector('[data-a=cal]') && S.ctl.querySelector('[data-a=cal]').click(); return; }
      if (e.code === 'KeyH') { setAnat(!anat.visible); return; }
      if (e.code === 'KeyL') { if (S.ctl.querySelector('[data-a=lab]')) togLab(); return; }
      if (!frozen && ['KeyQ', 'KeyE', 'KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(e.code)) keys.add(e.code);
    };
    const onUp = (e) => keys.delete(e.code);
    addEventListener('keydown', onKey); addEventListener('keyup', onUp);
    const cleanup = () => { removeEventListener('keydown', onKey); removeEventListener('keyup', onUp); cv.removeEventListener('wheel', onWheel); us.onclick = null; us.style.pointerEvents = ''; us.classList.remove('big', 'gpu'); usl.classList.remove('big', 'gpu'); setAnat(false); mapCv.remove(); if (GP) GP.dispose(); };
    cleanupFn = cleanup;
    window.__procDbg = { GP, cam, scene, pose, place(x, z) { scene.updateMatrixWorld(); ray.set(new THREE.Vector3(x, 1, z), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObjects(P.hits, false)[0]; if (!h) return false; pose.p.copy(h.point); wNormal(h, pose.n); pose.touch = true; setTgt(); pose.p.copy(tgtP); pose.n.copy(tgtN); return true; }, get counts() { return counts; }, get total() { return total; }, capture, get caps() { return caps; }, render, frame };
    cur = { tick() {
      t++;
      const k = 0.03; if (keys.has('KeyQ')) pose.phi -= k; if (keys.has('KeyE')) pose.phi += k; if (keys.has('KeyW')) pose.alpha = Math.min(1.22, pose.alpha + k); if (keys.has('KeyS')) pose.alpha = Math.max(-1.22, pose.alpha - k);
      if (keys.has('KeyA')) pose.beta = Math.max(-0.6, pose.beta - k); if (keys.has('KeyD')) pose.beta = Math.min(0.6, pose.beta + k); if (keys.size) syncSl();
      if (hasTgt && !frozen) { const dp = pose.p.distanceTo(tgtP); if (dp > 0.0004) pose.p.lerp(tgtP, dp > 0.05 ? 0.5 : 0.22); else pose.p.copy(tgtP); pose.n.lerp(tgtN, 0.18).normalize(); }
      frame();
      if (!frozen && ++frameN % 3 === 0) { render(); const f = dominant().filter((k2) => NICE[k2]).slice(0, 2).map((k2) => NICE[k2]); usl.textContent = pose.touch ? `DÖNÜŞ ${Math.round((pose.phi * 180) / Math.PI)}° · YELPAZE ${Math.round((pose.alpha * 180) / Math.PI)}°` : 'PROBU HASTAYA DEĞDİR'; }
    } };
  }

  /* ======================= GÖĞÜS TÜPÜ ======================= */
  function tube(c) {
    open(); cv.classList.add('flip');   // x>0 tarafı hastanın sağı: aynalı gösterim anatomik olarak doğru taraf
    const P = patient({ armUp: true }); cam.position.set(0.62, 0.5, 0.05); cam.lookAt(0.17, 0.13, -0.17);
    // sağ lateral göğüs: kaburgalar (deri altından seçilir) — 2..8. kaburga, aralıklar numaralı
    // göğüs duvarı yüzeyi (gövde elipsoidi): z boyunca kesit, ang 0 = yan orta hat (masa hizası), ang ~1.2 = ön
    const surf = (z, ang, k = 1.012) => { const f = Math.sqrt(Math.max(0, 1 - (z / 0.36) ** 2)); return new THREE.Vector3(0.2 * f * Math.cos(ang) * k, 0.11 + 0.12 * f * Math.sin(ang) * k, z); };
    const ribM = new THREE.MeshBasicMaterial({ color: 0xf2dcc8, transparent: true, opacity: 0.45, depthTest: false });   // deri altından seçilen kaburgalar: kılavuz çizgi
    for (let i = 0; i < 7; i++) {   // kaburgalar deri altından kabarık çizgiler (2..8)
      const z = -0.29 + i * 0.04, pts = []; for (let a = -0.05; a <= 1.25; a += 0.08) pts.push(surf(z + a * 0.035, a, 1.004));
      P.g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.004, 6), ribM));
    }
    // güvenli üçgen: tepe aksillada, taban meme başı hizasında (ön: pektoral kenar, arka: latissimus kenarı)
    const TRI = { zTop: -0.28, zBase: -0.13, aTop: 0.6, aFront: 1.0, aBack: 0.18 };
    const triPts = []; const edge = (z0, a0, z1, a1) => { for (let t = 0; t <= 1.001; t += 0.1) triPts.push(surf(z0 + (z1 - z0) * t, a0 + (a1 - a0) * t, 1.02)); };
    edge(TRI.zTop, TRI.aTop, TRI.zBase, TRI.aFront); edge(TRI.zBase, TRI.aFront, TRI.zBase, TRI.aBack); edge(TRI.zBase, TRI.aBack, TRI.zTop, TRI.aTop);
    const triL = new THREE.Line(new THREE.BufferGeometry().setFromPoints(triPts), new THREE.LineBasicMaterial({ color: 0x19f0ff, transparent: true, opacity: 0.9, depthTest: false })); triL.renderOrder = 8; scene.add(triL);
    const toZA = (p) => { const f = Math.sqrt(Math.max(1e-4, 1 - (p.z / 0.36) ** 2)); return { z: p.z, a: Math.atan2((p.y - 0.11) / (0.12 * f), p.x / (0.2 * f)) }; };
    window.__procDbg = { cam, torso: P.torso };
    const S = sidePanel('GÖĞÜS TÜPÜ', `${c.age} yaş · ${c.sex} · ${c.cc}`, '1) Giriş yerini seç: <b>güvenli üçgen</b> içinde, 4–5. interkostal aralık, ön–orta aksiller hat, kaburganın <b>üst</b> kenarı. Göğüs duvarına tıkla.');
    hint.textContent = 'Sol tık: giriş noktası · Mavi çizgi: güvenli üçgen';
    const mark = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2a2a })); mark.visible = false; scene.add(mark);
    let score = 0, site = null; const skinOff = new THREE.Vector3();
    // görünen deri (insan modeli) gövde elipsoidinin biraz dışında: işaret/kesi/aletler kamera ışını boyunca deriye taşınır
    const HM = P.human ? bodyMeshes(P.human) : null;
    const skinPt = (p) => { if (!HM) return p.clone(); const dv = p.clone().sub(cam.position); const hh = rayHit(HM, cam.position.clone(), dv.normalize()); return hh && hh.point.distanceTo(p) < 0.2 ? hh.point.clone() : p.clone(); };
    cv.onclick = (e) => {
      if (site) return; const h = pickOn([P.torso], e); if (!h) return; const p = h.point;
      site = p.clone(); skinOff.copy(skinPt(p)).sub(p); mark.position.copy(p).add(skinOff); mark.visible = true;
      const q = toZA(p), tz = (q.z - TRI.zTop) / (TRI.zBase - TRI.zTop), lo = TRI.aTop + (TRI.aBack - TRI.aTop) * tz, hi = TRI.aTop + (TRI.aFront - TRI.aTop) * tz;
      const okSide = p.x > 0, zSpace = q.z, okSpace = tz >= 0.25 && tz <= 1.05, okLine = q.a >= lo - 0.05 && q.a <= hi + 0.05;
      score += okSide ? 10 : 0; score += okSpace ? 20 : 0; score += okLine ? 15 : 0;
      logLine(S.log, okSide && okSpace && okLine, okSide && okSpace && okLine ? 'Güvenli üçgen, 5. aralık, orta aksiller hat' : `Giriş yeri riskli: ${!okSide ? 'yanlış taraf/çok önde · ' : ''}${!okSpace ? (tz < 0.25 ? 'çok yukarı (aksiller damarlar)' : 'çok aşağı (diyafram, karaciğer!)') + ' · ' : ''}${!okLine ? 'çok arkada/önde' : ''}`);
      steps();
    };
    const tubeM = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0xf0f6f8, roughness: 0.3, transparent: true, opacity: 0.85 }));
    tubeM.visible = false; scene.add(tubeM);
    const cut = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, 0.03), new THREE.MeshBasicMaterial({ color: 0x7a0a0a })); cut.visible = false; scene.add(cut);
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 24), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transmission: 0.6, roughness: 0.1, transparent: true, opacity: 0.5 })); bottle.position.set(0.55, -0.05, 0.1); scene.add(bottle);
    const bubbles = []; let bubOn = false;
    // ---- serbest uygulama: alet seç (sıra puanlanır), her adımı elle yap ----
    const F = c.obese ? 1.5 : 1, WALL = 3.4 * F;   // göğüs duvarı (cm): deri+yağ → interkostal kas → plevra
    const TOOLS = [
      { k: 'lido', n: 'Lidokain (cilt, periost, plevra)' }, { k: 'bist', n: 'Bistüri' }, { k: 'kelly', n: 'Kelly klemp (künt diseksiyon)' },
      { k: 'fing', n: 'Parmakla kontrol' }, { k: 'tube', n: 'Göğüs tüpü (28–32 F)' }, { k: 'drain', n: 'Su altı drenajı + dikiş' }];
    let next = 0, wrong = 0, gest = null, tubeIn = 0, sAim = 0;
    const kelly = new THREE.Group(); for (const dx of [-0.0025, 0.0025]) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.0025, 0.0025, 0.15), new THREE.MeshStandardMaterial({ color: 0xc9cfd4, metalness: 0.9, roughness: 0.25 })); j.position.set(dx, 0, -0.075); kelly.add(j); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.002, 6, 16), kelly.children[0].material); ring.position.z = -0.155; kelly.add(ring); kelly.visible = false; scene.add(kelly);
    const tubeOut = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.4, 12), tubeM.material); tubeOut.visible = false; scene.add(tubeOut);
    const cutLine = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 1, 6), new THREE.MeshBasicMaterial({ color: 0x9a0d0d })); cutLine.visible = false; scene.add(cutLine);
    const nrm = () => new THREE.Vector3(site.x, site.y - 0.11, 0).normalize();   // dışa normal (gövde elipsoidi kesiti)
    const ribT = () => { const q = toZA(site), z0 = site.z - q.a * 0.035; return surf(z0 + (q.a + 0.05) * 0.035, q.a + 0.05).sub(surf(z0 + q.a * 0.035, q.a)).normalize(); };
    const ribFr = () => { const q = toZA(site), u = (site.z - (-0.29 + q.a * 0.035)) / 0.04; return { k: Math.floor(u), fr: u - Math.floor(u) }; };
    const scr = (p) => { const v = p.clone().project(cam), r = cv.getBoundingClientRect(), fx = cv.classList.contains('flip') ? -1 : 1; return { x: r.left + (v.x * fx + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; };
    const mx = (ev) => { const r = cv.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width - 0.5) * 2 * (cv.classList.contains('flip') ? -1 : 1), y: -((ev.clientY - r.top) / r.height - 0.5) * 2 }; };
    function toolbar(msg) {
      S.task.innerHTML = msg || `2) Sıradaki aleti seç ve adımı <b>elle</b> uygula. (${next}/${TOOLS.length})`;
      S.ctl.innerHTML = TOOLS.map((t, i) => `<button class="btn${i < next ? ' done' : ''}" data-k="${i}">${t.n}</button>`).join('') + '<div class="tg" style="display:none;font:13px/1.5 inherit;padding:8px;border:1px solid #1d3346;border-radius:8px;background:#0c1620;margin-top:6px"></div>';
      S.ctl.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
        if (gest) return; const i = +b.dataset.k; if (i < next) return;
        if (i !== next) { wrong++; logLine(S.log, false, `Sıra yanlış: önce "${TOOLS[next].n}"`); return; }
        start(TOOLS[i].k);
      }));
    }
    const box = () => { const el = S.ctl.querySelector('.tg'); el.style.display = 'block'; return el; };
    const done = (ok, t, pts) => { logLine(S.log, ok, t); score += pts; gest = null; cv.onmousedown = cv.onmousemove = cv.onmouseup = cv.oncontextmenu = null; next++; if (next < TOOLS.length) toolbar(); };
    function start(k) {
      gest = k; hint.textContent = '';
      if (k === 'lido') { done(true, 'Lokal anestezi: cilt, kaburga periostu ve parietal plevra', 4); return; }
      if (k === 'bist') {   // sürükleyerek kesi: 2–3 cm, kaburgaya paralel, giriş yerinin üstünde
        S.task.innerHTML = '3) <b>Bistüri</b>: giriş noktası üzerinde, <b>kaburgaya paralel</b> 2–3 cm kesi yap. Sol tık basılı sürükle, bırak.'; hint.textContent = 'Sürükle: kesi';
        let p0 = null, p1 = null;
        const draw = () => { if (!p0 || !p1) return; const d = p1.clone().sub(p0), L = d.length(); cutLine.visible = L > 1e-4; cutLine.scale.set(1, Math.max(L, 1e-4), 1); cutLine.position.copy(p0).add(p1).multiplyScalar(0.5).add(skinOff).addScaledVector(nrm(), 0.002); cutLine.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
        cv.onmousedown = (e) => { const h = pickOn([P.torso], e); if (h) { p0 = h.point.clone(); p1 = p0.clone(); } };
        cv.onmousemove = (e) => { if (!p0) return; const h = pickOn([P.torso], e); if (h) { p1 = h.point.clone(); draw(); const el = box(); el.innerHTML = `Kesi: <b>${(p0.distanceTo(p1) * 100).toFixed(1)}</b> cm`; } };
        cv.onmouseup = () => { if (!p0) return; const L = p0.distanceTo(p1) * 100; if (L < 0.6) { p0 = null; cutLine.visible = false; return; }
          const par = Math.abs(p1.clone().sub(p0).normalize().dot(ribT())), mid = p0.clone().add(p1).multiplyScalar(0.5).distanceTo(site) * 100;
          const okL = L >= 1.8 && L <= 4, okP = par > 0.88, okM = mid < 2.2, pts = (okL ? 3 : 0) + (okP ? 3 : 0) + (okM ? 2 : 0);
          done(okL && okP && okM, `Kesi ${L.toFixed(1)} cm${okL ? '' : L < 1.8 ? ' (parmak/tüp sığmaz)' : ' (gereğinden uzun)'} · ${okP ? 'kaburgaya paralel' : 'kaburgaya çapraz (kas lifleri ve damarlar kesilir)'}${okM ? '' : ' · giriş yerinden uzak'}`, pts); };
        return;
      }
      if (k === 'kelly') {   // künt diseksiyon: fare yukarı/aşağı = aralıkta nişan; basılı tut = ilerlet; plevra "pop"
        const { k: rk, fr } = ribFr(); let aim = 0, d = 0, adv = 0, nvb = false, bone = 0, pop = false, lung = false, last = performance.now();
        S.task.innerHTML = '3) <b>Kelly</b>: aralıkta <b>alttaki kaburganın üst kenarına</b> nişan al (üstteki kaburganın alt kenarında damar-sinir paketi var). <b>Fare yukarı/aşağı</b>: nişan · <b>Sol tık basılı</b>: ilerlet · <b>Sağ tık</b>: geri. Plevra “pop” edince dur.';
        hint.textContent = 'Fare: nişan · basılı: ilerlet';
        const el = box(); el.innerHTML = '<canvas width="250" height="150" style="width:100%;border-radius:6px;background:#091018"></canvas><div data-t></div>'; const g2 = el.querySelector('canvas').getContext('2d');
        const inw = nrm().negate(); kelly.visible = true;
        const tipFr = () => fr + aim;
        const paint = () => {   // kesit: iki kaburga (üst/alt), damar-sinir paketi, plevra çizgisi, klemp ucu
          const W2 = 250, H2 = 150, sy = (f) => 20 + f * 110, sx = (cm) => 20 + cm / (WALL + 3) * 210; g2.clearRect(0, 0, W2, H2);
          g2.fillStyle = '#3a2a22'; g2.fillRect(sx(0), 0, sx(WALL) - sx(0), H2); g2.fillStyle = '#5a3324'; g2.fillRect(sx(1.5 * F), 0, sx(WALL) - sx(1.5 * F), H2);
          g2.fillStyle = '#e8dccb'; g2.beginPath(); g2.ellipse(sx(2.4 * F), sy(0), 22, 12, 0, 0, 7); g2.fill(); g2.beginPath(); g2.ellipse(sx(2.4 * F), sy(1), 22, 12, 0, 0, 7); g2.fill();
          g2.fillStyle = '#d23a3a'; g2.beginPath(); g2.arc(sx(2.4 * F), sy(0.16), 4, 0, 7); g2.fill(); g2.fillStyle = '#f2d23a'; g2.beginPath(); g2.arc(sx(2.4 * F) + 8, sy(0.17), 3, 0, 7); g2.fill();
          g2.strokeStyle = '#8fd8ee'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(sx(WALL), 0); g2.lineTo(sx(WALL), H2); g2.stroke();
          g2.fillStyle = '#9fb6c4'; g2.font = '11px sans-serif'; g2.fillText(`${rk + 2}. kaburga`, 4, sy(0) - 14); g2.fillText(`${rk + 3}. kaburga`, 4, sy(1) + 22); g2.fillText('plevra', sx(WALL) + 4, 12);
          const ty = sy(tipFr()); g2.strokeStyle = '#d9e2e8'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(0, ty); g2.lineTo(sx(d), ty); g2.stroke();
          g2.strokeStyle = '#ffffff55'; g2.setLineDash([4, 4]); g2.lineWidth = 1; g2.beginPath(); g2.moveTo(sx(0), ty); g2.lineTo(W2, ty); g2.stroke(); g2.setLineDash([]);
          el.querySelector('[data-t]').innerHTML = `Derinlik <b>${d.toFixed(1)}</b> cm · ${d < 0.05 ? '—' : lung ? '<span style="color:#ff7a7a">AKCİĞER (çok derin)</span>' : pop ? 'plevra boşluğu' : d < 1.5 * F ? 'deri altı' : 'interkostal kas'}`;
          kelly.position.copy(site).add(skinOff).addScaledVector(inw, d / 100).add(new THREE.Vector3(0, 0, (tipFr() - fr) * 0.04)); kelly.lookAt(kelly.position.clone().add(inw)); };
        cv.onmousemove = (e) => { if (d > 1.5 * F && !(bone && d < 1.5 * F)) return; aim = Math.max(-0.7, Math.min(0.7, -mx(e).y * 0.8)); paint(); };
        let kDone = false;
        const endK = () => { if (kDone || gest !== 'kelly') return; kDone = true; const okA = tipFr() >= 0.5 && tipFr() <= 0.93; kelly.visible = false;
          done(!nvb && okA && !lung, `Künt diseksiyon: ${okA ? 'alttaki kaburganın üst kenarından' : 'aralığın ortası/üstünden'}${nvb ? ', damar yaralandı' : ''}${lung ? ', akciğere girildi' : ''}${bone ? `, ${bone} kez kaburgaya çarptı` : ''}`, Math.max(0, (nvb ? 4 : 10) + (okA ? 4 : 0) - bone * 2 - (lung ? 6 : 0))); };
        cv.onmousedown = (e) => { adv = e.button === 2 ? -1 : 1; }; cv.onmouseup = () => { adv = 0; if (pop) setTimeout(endK, 400); }; cv.oncontextmenu = (e) => e.preventDefault();
        paint();
        cur.tick2 = () => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; if (!adv || gest !== 'kelly') return;
          const tf = tipFr(), nd = Math.max(0, d + adv * 1.1 * dt);
          if (adv > 0 && nd > 1.9 * F && (tf < 0.1 || tf > 0.93)) { adv = 0; bone++; logLine(S.log, false, 'Klemp kaburgaya dayandı: geri çek (deri altına), nişanı aralığa al'); d = 1.9 * F; paint(); return; }
          d = nd;
          if (!nvb && d > 2.2 * F && tf >= 0.1 && tf < 0.33) { nvb = true; logLine(S.log, false, 'Kanama! Üst kaburganın alt kenarındaki interkostal damar-sinir paketi'); }
          if (!pop && d >= WALL) { pop = true; adv = 0; G.audio && G.audio.noise && G.audio.noise(0.5, 2000, 0.5, 0.06, 'highpass'); logLine(S.log, true, '“Pop”: parietal plevra açıldı, hava çıkışı'); }
          if (pop && !lung && d > WALL + 1.2) { lung = true; logLine(S.log, false, 'Klemp fazla ilerledi: akciğer yaralanması riski'); }
          paint(); if (pop && adv === 0) setTimeout(endK, 500); };
        return;
      }
      if (k === 'fing') {   // parmakla 360° süpürme
        S.task.innerHTML = '3) <b>Parmak</b>: plevral boşlukta yapışıklık var mı? Giriş noktasının çevresinde <b>basılı tutup daire çiz</b> (bir tam tur).'; hint.textContent = 'Basılı tut + daire çiz';
        const c0 = scr(site); let la = null, acc = 0, on = false; const el = box(); el.innerHTML = 'Süpürme: <b data-p>0</b>%';
        cv.onmousedown = () => { on = true; la = null; }; cv.onmouseup = () => { on = false; };
        cv.onmousemove = (e) => { if (!on) return; const a = Math.atan2(e.clientY - c0.y, e.clientX - c0.x); if (la != null) { let da = a - la; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; acc += Math.abs(da); } la = a;
          el.querySelector('[data-p]').textContent = Math.min(100, Math.round(acc / 6.283 * 100)); if (acc >= 6.283) done(true, 'Parmakla süpürme: yapışıklık yok, akciğer serbest', 4); };
        return;
      }
      if (k === 'tube') {   // fare sağ/sol = yön (apekse/diyaframa), basılı = ilerlet, sağ tık = geri, Enter = sabitle
        S.task.innerHTML = '3) <b>Tüp</b>: klemple kavrayıp içeri sok, <b>arkaya-yukarı (apekse)</b> yönlendir. <b>Fare sağ/sol</b>: yön · <b>Sol tık basılı</b>: ilerlet · <b>Sağ tık</b>: geri · Son yan delik göğüs içine girince <b>Enter</b>.'; hint.textContent = 'Fare: yön · basılı: ilerlet · Enter: sabitle';
        const el = box(); let d = 0, adv = 0, last = performance.now(); tubeM.visible = true;
        const inw = nrm().negate(), up = new THREE.Vector3(0, 0, -1), post = surf(site.z, toZA(site).a - 0.1).sub(site).normalize();
        const dir = () => inw.clone().multiplyScalar(0.55).addScaledVector(up, sAim * 0.95).addScaledVector(post, 0.22).normalize();
        const place = () => { const dv = dir(), tip = site.clone().add(skinOff).addScaledVector(dv, d / 100);   // tüp deri girişinden geçen düz hat
          const E = site.clone().add(skinOff), inL = d / 100;   // iç parça: girişten uca; dış parça: girişten dışarı-aşağı sarkan hortum
          tubeM.scale.set(1, Math.max(inL, 0.001) / 0.5, 1); tubeM.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv); tubeM.position.copy(E).addScaledVector(dv, inL / 2);
          const od = nrm().multiplyScalar(0.55).add(new THREE.Vector3(0, -0.35, 0.6)).normalize(); tubeOut.visible = true; tubeOut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), od); tubeOut.position.copy(E).addScaledVector(od, 0.2);
          tubeIn = Math.max(0, d - WALL); coach();
          el.innerHTML = `${adviceHtml()}Göğüs içinde: <b>${tubeIn.toFixed(1)}</b> cm · Yön: <b>${sAim > 0.3 ? 'apekse (yukarı-arka)' : sAim < -0.2 ? 'diyaframa (aşağı)!' : 'yatay'}</b><div style="font-size:12px;opacity:.8">Son yan delik (sentinel) tüp ucundan 8 cm geride: en az 8 cm içeride olmalı.</div>`; };
        // canlı uyarılar: yön ve ilerletme (her uyarı bir kez günlüğe düşer, kutuda o anki öneri görünür)
        const said = new Set(), say1 = (k, ok, t) => { if (said.has(k)) return; said.add(k); logLine(S.log, ok, t); };
        let advice = ['', ''];
        const coach = () => {
          const aimOk = sAim > 0.3, down = sAim < -0.2;
          if (d < WALL) advice = aimOk ? ['ok', 'Yön iyi: apekse (yukarı-arka). Göğüs duvarından geçince yön kilitlenir.'] : down ? ['bad', 'Yön diyaframa bakıyor! Karaciğer/dalak riski: fareyi sağa çekip apekse yönlendir.'] : ['warn', 'Tüp yatay: hava apekste toplanır, ucu yukarı-arkaya çevir.'];
          else if (down && tubeIn > 1) { advice = ['bad', 'Direnç: tüp diyaframa doğru gidiyor. Sağ tıkla geri çek, yeniden yönlendir.']; say1('down', false, 'Tüp diyaframa yönlendi: geri çek, apekse çevir'); }
          else if (tubeIn < 8) advice = ['warn', `İlerlet: son yan delik henüz göğüs dışında (${(8 - tubeIn).toFixed(1)} cm daha).`];
          else if (tubeIn <= 12) { advice = ['ok', 'Son yan delik içeride. 8–12 cm ideal: Enter ile sabitle.']; say1('in', true, 'Son yan delik plevral boşlukta'); }
          else if (tubeIn <= 15) { advice = ['warn', 'Yeterince derin. Daha ilerletme: apekste bükülür, ağrı yapar.']; say1('deep', false, 'Tüp derinleşiyor: dur ve sabitle'); }
          else { advice = ['bad', 'Çok derin! Apeks/mediasten: geri çek (sağ tık) 10–12 cm\'ye.']; say1('vdeep', false, 'Tüp çok derin: geri çek'); }
          if (d >= WALL && !said.has('wall')) { say1('wall', aimOk, aimOk ? 'Plevraya apekse yönlü girildi' : down ? 'Plevraya diyaframa yönlü girildi: geri çekip düzelt' : 'Plevraya yatay girildi: ucu apekse çevirmek için geri çek'); }
        };
        const adviceHtml = () => advice[1] ? `<div style="margin-bottom:6px;padding:6px 8px;border-radius:6px;font-weight:700;background:${advice[0] === 'ok' ? 'rgba(61,255,154,.12);color:#7dffb4' : advice[0] === 'bad' ? 'rgba(255,60,80,.16);color:#ff8a9a' : 'rgba(255,194,51,.12);color:#ffd36a'}">${advice[0] === 'ok' ? '✔' : '⚠'} ${advice[1]}</div>` : '';
        cv.onmousemove = (e) => { if (d > WALL + 1) { if (!said.has('lock')) { say1('lock', false, 'Tüp göğüs içinde: yön kilitli. Değiştirmek için duvarın dışına geri çek'); } return; } sAim = Math.max(-1, Math.min(1, mx(e).x * 1.3)); place(); };
        cv.onmousedown = (e) => { adv = e.button === 2 ? -1 : 1; }; cv.onmouseup = () => (adv = 0); cv.oncontextmenu = (e) => e.preventDefault();
        const fix = () => { if (gest !== 'tube' || d < WALL) return; removeEventListener('keydown', kd);
          const okD = tubeIn >= 8 && tubeIn <= 15, okA = sAim > 0.3;
          done(okD && okA, `Tüp ${tubeIn.toFixed(0)} cm içeride${tubeIn < 8 ? ' (son yan delik dışarıda: cilt altı amfizem, hava kaçağı)' : tubeIn > 15 ? ' (çok derin: apekste bükülme/ağrı)' : ''} · ${okA ? 'apekse yönlü' : sAim < -0.2 ? 'diyaframa yönlü (karın organı riski)' : 'yatay'}`, (okD ? 6 : 1) + (okA ? 4 : 0)); };
        const kd = (ev) => { if (ev.code === 'Enter') fix(); }; addEventListener('keydown', kd);
        const prev = cleanupFn; cleanupFn = () => { removeEventListener('keydown', kd); prev && prev(); };
        place();
        cur.tick2 = () => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; if (!adv || gest !== 'tube') return; d = Math.max(0, Math.min(WALL + 22, d + adv * (d < WALL ? 1.2 : tubeIn < 8 ? 3 : 1.4) * dt)); place(); };   // son yan delik girince yavaşlar: fazla ilerletmesin
        return;
      }
      if (k === 'drain') { bubOn = true; done(true, 'Su altı drenajına bağlandı, dikişle sabitlendi; kontrol akciğer grafisi', 4);
        setTimeout(() => finish(Math.min(100, score + Math.max(0, 15 - wrong * 5)), (score >= 40 ? 'Tüp güvenli yerden girdi. ' : 'Giriş yeri riskliydi: organ yaralanması olabilirdi. ') + `Sıra hatası: ${wrong}. Su altı drenajında kabarcıklar: hava çıkıyor, akciğer açılıyor.`), 1800); }
    }
    function steps() { toolbar(); }
    cur = { tick2: null, tick() { if (cur.tick2) cur.tick2(); if (bubOn && R() < 0.3) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006 + R() * 0.005, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); b.position.set(0.55 + (R() - 0.5) * 0.05, -0.12, 0.1 + (R() - 0.5) * 0.05); scene.add(b); bubbles.push(b); }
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

  /* ======================= YARA DİKİŞİ (basit ayrı dikiş) ======================= */
  function suture(c) {
    open(); cam.position.set(0, 0.55, 0.32); cam.lookAt(0, 0.08, 0);
    const skin = SKIN();
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.42, 10, 32), skin); arm.rotation.z = Math.PI / 2; arm.position.set(0, 0.06, 0); arm.castShadow = true; scene.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 24, 16), skin); hand.scale.set(1.3, 0.55, 1); hand.position.set(0.29, 0.05, 0); scene.add(hand);
    if (HUMSRC) try { humanArm(0.06 + 0.045); arm.visible = false; hand.visible = false; } catch (e) { console.warn('dikiş: insan modeli kurulamadı', e); }
    const L = 0.07, x0 = -L / 2, x1 = L / 2, top = 0.06 + 0.045;
    const wound = new THREE.Mesh(new THREE.BoxGeometry(L, 0.0025, 0.005), new THREE.MeshStandardMaterial({ color: 0x6a0808, roughness: 0.4 })); wound.position.set(0, top + 0.0003, 0); wound.rotation.y = 0.12; scene.add(wound);
    const ooze = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.05, 0.012), new THREE.MeshBasicMaterial({ color: 0x9a1010, transparent: true, opacity: 0.55, depthWrite: false })); ooze.rotation.x = -Math.PI / 2; ooze.rotation.z = 0.12; ooze.position.set(0, top + 0.0006, 0); scene.add(ooze);
    const ax = new THREE.Vector3(Math.cos(0.12), 0, -Math.sin(0.12));   // yara ekseni
    window.__procDbg = { cam, scene };
    const S = sidePanel('YARA DİKİŞİ', `${c.age} yaş · ${c.sex} · ${c.cc}`, '1) Hazırlığı <b>doğru sırayla</b> yap.');
    const PREP = ['Tendon/sinir muayenesi (distal nörovasküler kontrol)', 'Lokal anestezi (lidokain, yara kenarından)', 'Bol serum fizyolojik ile basınçlı irrigasyon', 'Steril örtü, yabancı cisim için yara tabanını görerek eksplorasyon'];
    let wrong = 0, next = 0;
    S.ctl.innerHTML = PREP.map((t, i) => ({ t, i })).sort(() => R() - 0.5).map((s) => `<button class="btn" data-i="${s.i}">${s.t}</button>`).join('');
    S.ctl.querySelectorAll('.btn').forEach((b) => (b.onclick = () => { const i = +b.dataset.i; if (i !== next) { wrong++; logLine(S.log, false, 'Önce: ' + PREP[next]); return; } b.classList.add('done'); logLine(S.log, true, PREP[i]); next++; if (i === 2) ooze.material.opacity = 0.15; if (next === PREP.length) stitch(); }));
    const st = [], sM = new THREE.MeshStandardMaterial({ color: 0x1a2a8a, roughness: 0.4 });
    const surfP = (p) => new THREE.Vector3(p.x, top + 0.001, p.z);
    function stitch() {
      S.task.innerHTML = '2) Yara boyunca <b>ayrı dikişler</b> at: her dikiş yarayı ortalasın, aralar eşit (~1 cm, toplam 6–8 dikiş). Yaranın üstüne tıkla. Bitince <b>Düğümle ve bitir</b>.';
      S.ctl.innerHTML = '<button class="btn go">Düğümle ve bitir ▸</button>'; hint.textContent = 'Sol tık: dikiş at · Yara mavi iplikle kapanmalı';
      cv.onclick = (e) => { const h = pickOn([arm], e); if (!h) return; const p = h.point; const rel = p.clone().sub(wound.position); const along = rel.dot(ax), off = rel.clone().addScaledVector(ax, -along).length();
        if (Math.abs(along) > L * 0.62) { logLine(S.log, false, 'Yaranın dışı'); return; }
        const g = new THREE.Group(); const arc = new THREE.Mesh(new THREE.TorusGeometry(0.0055, 0.0007, 6, 16, Math.PI), sM); arc.rotation.y = Math.PI / 2; g.add(arc);
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.0013, 8, 6), sM); knot.position.set(0, 0.0055, 0.004); g.add(knot);
        g.position.copy(surfP(p)); g.rotation.y = 0.12; scene.add(g); st.push({ along, off, g });
        logLine(S.log, off < 0.0035, off < 0.0035 ? `Dikiş ${st.length}: kenarlar eşit` : `Dikiş ${st.length}: yara ortalanmadı (kenar dudaklanır)`); };
      S.ctl.querySelector('.btn').onclick = () => {
        if (st.length < 3) { logLine(S.log, false, 'En az birkaç dikiş gerekli'); return; }
        const a = st.map((s) => s.along).sort((p, q) => p - q), gaps = []; for (let i = 1; i < a.length; i++) gaps.push(a[i] - a[i - 1]);
        const ends = Math.max(a[0] - (-L / 2), L / 2 - a[a.length - 1]), mean = gaps.reduce((p, q) => p + q, 0) / gaps.length, sd = Math.sqrt(gaps.reduce((p, q) => p + (q - mean) ** 2, 0) / gaps.length);
        const cen = st.filter((s) => s.off < 0.0035).length / st.length, nOk = st.length >= 6 && st.length <= 9, big = Math.max(...gaps);
        let sc = 30 * cen + (nOk ? 20 : st.length >= 5 && st.length <= 10 ? 10 : 0) + Math.max(0, 25 - sd * 4000) + (ends < 0.008 ? 10 : 0) + Math.max(0, 15 - wrong * 5);
        ooze.visible = false;
        finish(sc, `${st.length} dikiş · ortalama aralık ${(mean * 100).toFixed(1)} cm${big > 0.016 ? ' · bir yerde aralık çok geniş: yara orada açık kalır' : ''}${ends >= 0.008 ? ' · yara uçları kapanmadı' : ''}. Tetanoz aşı durumu sorgulandı; dikişler önkolda 10–14 günde alınır.`);
      };
    }
    cur = { tick() {} };
  }

  /* ======================= İĞNE DEKOMPRESYONU ======================= */
  function needle(c) {
    open(); cv.classList.add('flip');   // bu sahnede x>0 hastanın sağı: ayak ucundan bakınca sağ, ekranın solunda görünsün
    const P = patient({ armUp: true }); cam.position.set(0, 0.95, 0.15); cam.lookAt(0, 0.12, -0.2);   // kol başın üstünde: aksiller hat açılır
    const side = c.side || 1;   // +1: hastanın sağı (x>0)
    const HM = P.human ? bodyMeshes(P.human) : [];
    // kaburga çizgileri ve kateter görünen deriye oturur (insan modeli yoksa gövde elipsoidi)
    const surf = (z, x) => { if (HM.length) { const h = rayHit(HM, new THREE.Vector3(x, 0.8, z), new THREE.Vector3(0, -1, 0)); if (h) return h.point.clone().setY(h.point.y + 0.002); }
      const f = Math.max(1e-3, 1 - (z / 0.36) ** 2 - (x / 0.2) ** 2); return new THREE.Vector3(x, 0.11 + 0.12 * Math.sqrt(f) + 0.002, z); };
    const ribM = new THREE.MeshBasicMaterial({ color: 0xf2dcc8, transparent: true, opacity: 0.5, depthTest: false });
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = -0.29 + i * 0.04, pts = []; for (let x = 0.03; x <= 0.18; x += 0.015) pts.push(surf(z + x * 0.25, s * x)); scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0035, 6), ribM)); }
    const clav = []; for (let x = 0.02; x <= 0.17; x += 0.015) clav.push(surf(-0.325, side * x)); scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(clav), 16, 0.006, 6), ribM));
    const S = sidePanel('İĞNE DEKOMPRESYONU', `${c.age} yaş · ${c.sex} · ${c.cc}`, `Tansiyon pnömotoraks: <b>${side > 0 ? 'SAĞ' : 'SOL'}</b> tarafta solunum sesi yok, trakea karşı tarafa itilmiş, hipotansiyon. Giriş yerini seç: <b>4–5. interkostal aralık, ön aksiller hattın hemen önü</b> (erişkinde ilk tercih) ya da 2. aralık orta klavikular hat. Kaburgayı say, göğse tıkla.`);
    hint.textContent = 'Sol tık: kateter girişi · İnce çizgiler kaburgalar, kalın çizgi klavikula';
    const ndl = new THREE.Group(); const cat = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.09, 8), new THREE.MeshStandardMaterial({ color: 0xcfd8df, metalness: 0.9, roughness: 0.2 })); cat.position.y = 0.045; ndl.add(cat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0xff7a1a })); hub.position.y = 0.095; ndl.add(hub); ndl.visible = false; scene.add(ndl);
    let done = false, puff = 0, sc = 0, msg = '';
    window.__procDbg = { cam, scene };
    cv.onclick = (e) => {
      if (done) return; const h = pickOn(HM.length ? HM : [P.torso], e); if (!h) return; const p = h.point; done = true;
      ndl.position.copy(p); ndl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wNormal(h)); ndl.visible = true;
      const right = Math.sign(p.x) === side, ics = Math.round((p.z + 0.29 - 0.02 - Math.abs(p.x) * 0.25) / 0.04) + 2;   // kaburga aralığı ≈
      const lat = Math.abs(p.x), mcl = Math.abs(lat - 0.09) < 0.03, aal = lat > 0.14;
      sc = 0; msg = '';
      if (!right) msg = 'YANLIŞ TARAF: sağlam akciğere iğne → iki taraflı pnömotoraks!';
      else if (aal && ics >= 4 && ics <= 5) { sc = 70; msg = '4–5. aralık, ön aksiller hat: göğüs duvarı ince, kateter plevraya ulaşır.'; }
      else if (mcl && ics === 2) { sc = 55; msg = '2. aralık orta klavikular hat: kabul edilir, ama göğüs duvarı kalın olabilir; kateter kısa kalabilir.'; }
      else if (lat < 0.05) { msg = 'Sternuma çok yakın: a. mammaria interna / kalp yaralanma riski!'; sc = 5; }
      else { msg = `Uygun olmayan aralık (≈${ics}. aralık).`; sc = 20; }
      logLine(S.log, sc >= 55, msg);
      // aralığın neresi: 0 = üstteki kaburganın alt kenarı (damar-sinir demeti), 1 = alttaki kaburganın üst kenarı (doğru)
      const zr = -0.29 + 0.02 + lat * 0.25, fr = (((p.z - zr) / 0.04) % 1 + 1) % 1;
      const edge = fr > 0.55 ? 'alttaki kaburganın üst kenarı' : fr < 0.3 ? 'üstteki kaburganın alt kenarı (interkostal damar-sinir demeti!)' : 'aralığın ortası';
      sc = Math.round(sc * 0.64) + (fr > 0.55 ? 10 : fr < 0.3 ? 0 : 5); logLine(S.log, fr > 0.55, 'Giriş: ' + edge);
      insert(h, p, right, aal ? 3.4 : 4.3, (add, m2) => { sc += add; msg += ' ' + m2; decide(); });
    };
    // İğneyi göğüs duvarına sok: fare = eğim (dikten sapma), sol tık basılı = ilerlet, sağ tık = geri çek, N = iğneyi çek kateteri bırak
    function insert(h, p, right, wall0, cb) {
      const W0 = wall0 * (c.obese ? 1.5 : 1), n = wNormal(h), t1 = new THREE.Vector3(0, 0, -1).projectOnPlane(n).normalize(), t2 = n.clone().cross(t1);
      let len = 0, d = 0, a = 0, b = 0, adv = 0, air = false, lung = false, fin = false, lastT = performance.now();
      S.task.innerHTML = '2) Kateter boyunu seç, sonra iğneyi göğüs duvarına <b>dik</b> ilerlet. <b>W/S/A/D</b> ya da fareyi sürükle: eğim · <b>Sol tık basılı / Space</b>: ilerlet · <b>Sağ tık / R</b>: geri çek · Hava tıslayınca dur ve <b>N</b>: iğneyi çek, kateteri bırak.';
      S.ctl.innerHTML = `<button class="btn" data-l="5">14G kateter · 5 cm</button><button class="btn" data-l="8">14G kateter · 8 cm</button>
        <div class="lpg" style="display:none;font:13px/1.5 inherit;padding:8px;border:1px solid #1d3346;border-radius:8px;background:#0c1620">Derinlik: <b data-v="d">0.0</b> / <b data-v="L"></b> cm · Dikten sapma: <b data-v="a">0</b>°<div style="height:10px;background:#13222e;border-radius:5px;margin:6px 0;overflow:hidden"><i data-v="bar" style="display:block;height:100%;width:0;background:#ff9a3a"></i></div>Uçta: <b data-v="t">—</b></div>
        <button class="btn go" data-a="n" style="display:none">İğneyi çek, kateteri bırak (N)</button>`;
      const q = (k) => S.ctl.querySelector(`[data-v=${k}]`);
      const dirIn = () => n.clone().negate().addScaledVector(t1, Math.tan(a)).addScaledVector(t2, Math.tan(b)).normalize();
      const place = () => { const dv = dirIn(); ndl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().negate()); ndl.position.copy(p).addScaledVector(dv, d / 100); };
      const eff = () => W0 / Math.max(0.3, Math.cos(Math.hypot(a, b)));   // eğik yol duvarı uzatır
      const ui = () => { if (!len) return; q('d').textContent = d.toFixed(1); q('L').textContent = len; q('a').textContent = Math.round(Math.hypot(a, b) * 57.3); q('bar').style.width = (d / len) * 100 + '%';
        q('t').textContent = d < 0.05 ? '—' : lung ? 'AKCİĞER PARANKİMİ (çok derin!)' : air ? (right ? 'Plevra boşluğu: hava tıslıyor' : 'Plevra boşluğu: hava YOK') : d >= len - 0.01 ? 'Kateter bitti, plevraya ulaşmadı' : d < 0.6 ? 'Deri, deri altı' : 'Kas (interkostal)'; };
      S.ctl.querySelectorAll('[data-l]').forEach((bt) => (bt.onclick = () => { len = +bt.dataset.l; S.ctl.querySelectorAll('[data-l]').forEach((x) => (x.style.display = 'none')); S.ctl.querySelector('.lpg').style.display = 'block'; S.ctl.querySelector('[data-a=n]').style.display = '';
        logLine(S.log, len === 8, len === 8 ? '8 cm kateter: kalın göğüs duvarında da plevraya ulaşır (güncel öneri)' : '5 cm kateter: erişkinlerin önemli kısmında plevraya ulaşmayabilir'); ui(); }));
      const pull = () => { if (fin || !len || d < 0.3) return; fin = true; adv = 0; cleanupFn && cleanupFn();
        let add = 0; const tilt = Math.hypot(a, b) * 57.3;
        if (air && right) add += 10; if (!lung && air) add += 3; if (tilt < 20) add += 3; if (len === 8) add += 0;
        const m2 = !air ? 'Kateter plevraya ulaşmadı: tansiyon sürüyor (daha uzun kateter ya da 4–5. aralık ön aksiller hat).' : !right ? 'Yanlış tarafta plevraya girildi.' : lung ? 'Hava çıktı ama iğne akciğere girdi: yeni hava kaçağı riski.' : 'İğne çekildi, kateter yerinde: tansiyon pnömotoraks basıncı boşaldı.';
        logLine(S.log, air && right && !lung, m2); if (air && right) puff = 1; cb(add, m2); };
      S.ctl.querySelector('[data-a=n]').onclick = pull;
      // eğim: W/S/A/D + farenin yalnız hareketi (mutlak konum değil); duvara girdikten sonra (0,4 cm) yön kilitlenir
      const keys = {}, fl = cv.classList.contains('flip') ? -1 : 1; let mx = null, my = null;
      const steer = (da, db) => { if (d > 0.4 || fin) return; a = Math.max(-0.7, Math.min(0.7, a + da)); b = Math.max(-0.7, Math.min(0.7, b + db)); place(); ui(); };
      cv.onmousemove = (ev) => { if (mx != null) steer(-(ev.clientY - my) * 0.004, (ev.clientX - mx) * 0.004 * fl); mx = ev.clientX; my = ev.clientY; };
      cv.onmouseleave = () => { mx = my = null; };
      cv.onmousedown = (ev) => { if (!fin && len) adv = ev.button === 2 ? -1 : 1; }; cv.onmouseup = () => (adv = 0); cv.oncontextmenu = (ev) => ev.preventDefault();
      const kd = (ev) => { if (ev.code === 'KeyN') pull(); if (/^Key[WASD]$/.test(ev.code)) keys[ev.code] = true; if (ev.code === 'KeyR') adv = -1; if (ev.code === 'Space' && !fin && len) { adv = 1; ev.preventDefault(); } };
      const ku = (ev) => { keys[ev.code] = false; if ((ev.code === 'KeyR' && adv < 0) || (ev.code === 'Space' && adv > 0)) adv = 0; };
      addEventListener('keydown', kd); addEventListener('keyup', ku);
      cleanupFn = () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); cv.onmousemove = cv.onmousedown = cv.onmouseup = cv.oncontextmenu = cv.onmouseleave = null; };
      place(); ui();
      cur.tick = () => { const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; tickPuff();
        { const u = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), l = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); if (u || l) steer(u * 0.5 * dt, l * 0.5 * dt * fl); }
        if (fin || !adv) return; d = Math.max(0, Math.min(len, d + adv * (d < 0.6 ? 0.8 : 1.2) * dt));
        if (!air && d >= eff()) { air = true; adv = 0; if (right) { G.audio && G.audio.noise && G.audio.noise(0.9, 2400, 0.6, 0.08, 'highpass'); logLine(S.log, true, '"Pop" ve hava tıslaması: plevra boşluğu'); } else logLine(S.log, false, 'Plevraya girildi ama hava çıkmadı'); }
        if (air && !lung && d > eff() + 1.5) { lung = true; logLine(S.log, false, 'Fazla ilerledin: akciğer parankimi'); }
        place(); ui(); };
    }
    function decide() {
      setTimeout(() => { S.task.innerHTML = puff ? 'Hava tıslayarak çıktı; tansiyon yükseliyor, SpO₂ toparlanıyor. Sırada ne var?' : 'Hasta düzelmedi. Sırada ne var?';
        S.ctl.innerHTML = ['Kateteri yerinde bırakıp kesin tedavi: göğüs tüpü', 'Kateter yeterli, hasta taburcu', 'Akciğer grafisi çıkana kadar bekle'].map((t, i) => `<button class="btn" data-i="${i}">${t}</button>`).join('');
        S.ctl.querySelectorAll('.btn').forEach((b) => (b.onclick = () => { const ok = b.dataset.i === '0';
          logLine(S.log, ok, ok ? 'Doğru: iğne dekompresyonu geçici bir köprüdür; kateter tıkanabilir ya da yerinden çıkabilir. Kesin tedavi tüp torakostomi.' : 'Yanlış: iğne geçici bir çözümdür; kateter tıkanır ya da çıkar, tansiyon geri gelir. Kesin tedavi göğüs tüpü.');
          S.ctl.innerHTML = ''; S.task.innerHTML = 'Göğüs tüpü seti hazırlanıyor… İğne kateteri, tüp çalışana kadar yerinde kalacak.';
          chain = { sc: sc + (ok ? 30 : 0), msg: msg.trim() + (ok ? ' Kesin tedavi doğru seçildi.' : ' Kesin tedavi geç düşünüldü.') };
          setTimeout(() => { if (cleanupFn) { cleanupFn(); cleanupFn = null; } cv.onclick = cv.onmousemove = cv.onmousedown = cv.onmouseup = null; tube(c); }, 1600); }));
      }, 900);
    }
    const tickPuff = () => { if (puff > 0) { puff -= 0.01; P.torso.scale.y = 0.12 * (1 + 0.02 * Math.sin(performance.now() / 300)); } };
    cur = { tick: tickPuff };
  }

  /* ======================= LOMBER PONKSİYON ======================= */
  function lp(c) {
    open(); cam.position.set(0, 0.55, 0.62); cam.lookAt(0, 0.22, 0);
    const skin = SKIN(), g = new THREE.Group(); scene.add(g);
    // yan yatış, fetal pozisyon: sırt kameraya bakar (x: baş(-)/kalça(+), y yukarı)
    const back = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), skin); back.scale.set(0.34, 0.2, 0.12); back.position.set(-0.08, 0.22, -0.04); g.add(back);
    const hip = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), skin); hip.scale.set(0.16, 0.19, 0.13); hip.position.set(0.24, 0.2, -0.04); g.add(hip);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), skin); head.position.set(-0.47, 0.24, 0.02); g.add(head);
    let HS = null; if (HUMSRC) try { HS = humanSide(g, 0.22); back.visible = hip.visible = head.visible = false; } catch (e) { console.warn('LP: insan modeli kurulamadı', e); HS = null; }
    const zs = (x) => -0.04 + 0.12 * Math.sqrt(Math.max(0, 1 - ((x + 0.08) / 0.34) ** 2)) + 0.001;
    const LV = ['L1', 'L2', 'L3', 'L4', 'L5', 'S1'], sp = [];
    const boneM = new THREE.MeshStandardMaterial({ color: 0xe9cdb4, roughness: 0.7 });
    LV.forEach((n, i) => { const x = -0.06 + i * 0.038, m = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), boneM); m.scale.set(1.4, 0.8, 0.6); m.position.set(x, 0.22, zs(x)); g.add(m); sp.push(x); });
    const crestX = sp[3] - 0.004;   // Tuffier hattı L4 dikeni / L4-L5 hizasında
    // insan modelinde: sırt yüzeyi L4'te ilkel elipsoidle aynı derinliğe getirilir, dikenler deriye oturtulur
    const skinZ = (x, y, z0) => { if (!HS) return z0; const hh = rayHit(HS.meshes, new THREE.Vector3(x, y, 1.2), new THREE.Vector3(0, 0, -1)); return hh ? hh.point.z + 0.0015 : z0; };
    if (HS) { const z4 = skinZ(sp[3], 0.22, null); if (z4 != null) HS.o.position.z += zs(sp[3]) - z4; g.children.filter((m) => m.geometry && m.geometry.type === 'SphereGeometry' && m.material === boneM).forEach((m) => (m.position.z = skinZ(m.position.x, m.position.y, m.position.z))); }
    const bz0 = (x, y) => -0.04 + 0.12 * Math.sqrt(Math.max(0, 1 - ((x + 0.08) / 0.34) ** 2 - ((y - 0.22) / 0.2) ** 2)) + 0.002;   // sırt yüzeyi
    const bz = (x, y) => skinZ(x, y, bz0(x, y));
    { const cr = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), boneM); cr.scale.set(1.6, 0.7, 0.6); cr.position.set(crestX, 0.36, bz(crestX, 0.36)); g.add(cr);   // üstteki iliak kanat tepesi
      const pts = []; for (let y = 0.35; y >= 0.225; y -= 0.005) pts.push(new THREE.Vector3(crestX, y, bz(crestX, y)));
      const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0x19f0ff, dashSize: 0.008, gapSize: 0.006, transparent: true, opacity: 0.8 })); ln.computeLineDistances(); g.add(ln); }   // Tuffier hattı
    const S = sidePanel('LOMBER PONKSİYON', `${c.age} yaş · ${c.sex} · ${c.cc}`, '1) Giriş aralığını seç: iki <b>iliak kanat tepesini</b> birleştiren hat (Tuffier) L4 dikeni hizasından geçer. <b>L3–L4 ya da L4–L5</b> aralığına, orta hatta tıkla.');
    hint.textContent = 'Sol tık: giriş noktası · Küçük çıkıntılar dikenler · kesikli çizgi: iliak kanat tepesinden inen Tuffier hattı';
    const ndl = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0xd0d8de, metalness: 0.9, roughness: 0.2 })); ndl.visible = false; g.add(ndl);
    const drip = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), new THREE.MeshPhysicalMaterial({ color: c.csf === 'bulanik' ? 0xe8e0b0 : c.csf === 'kanli' ? 0xc02020 : 0xf0f8ff, transmission: c.csf === 'kanli' ? 0 : 0.6, roughness: 0.1, transparent: true, opacity: 0.85 })); drip.visible = false; g.add(drip);
    let sc = 0, at = null;
    window.__procDbg = { cam, scene };
    cv.onclick = (e) => {
      if (at) return; const h = pickOn(HS ? HS.meshes : [back, hip], e); if (!h) return; at = h.point.clone();
      const mid = Math.abs(at.y - 0.22) < 0.02; let k = -1; for (let i = 0; i < sp.length - 1; i++) if (at.x > sp[i] && at.x < sp[i + 1]) k = i;
      const nm = k >= 0 ? `${LV[k]}–${LV[k + 1]}` : 'diken üstü';
      const okLvl = k === 2 || k === 3; sc += okLvl ? 25 : k === 1 ? 5 : 0; sc += mid ? 15 : 0;
      logLine(S.log, okLvl && mid, `${nm} aralığı${mid ? ', orta hat' : ', orta hattan kaymış (kemiğe takılır)'}${k <= 1 && k >= 0 ? ' · çok yukarı: konus medullaris riski!' : ''}`);
      cv.onclick = null; advance(k);
    };
    /* İğne serbestçe yönlendirilir ve ilerletilir (gerçek ölçü, cm). Dokuda yön değişmez: yeniden yönlendirmek için deri altına geri çek.
       Kanal: diken çıkıntıları kaudale eğik olduğundan aralık derinde sefalade kayar (~12°); dikenler arası boşluk ±0,55 cm, yanda lamina/faset. */
    function advance(k) {
      const F = c.obese ? 1.5 : 1, gap = k >= 0 ? (sp[k] + sp[k + 1]) / 2 : at.x, e = (at.x - gap) * 100;   // giriş, aralık ortasına göre (+: kaudal)
      const L = [[0.25, 'Deri', 1], [1.8 * F, 'Deri altı yağ', 0.6], [2.3 * F, 'Supraspinöz ligaman', 1.6], [4.2 * F, 'İnterspinöz ligaman', 1.3], [4.8 * F, 'Ligamentum flavum (sert, lastik gibi)', 2.4], [5.3 * F, 'Epidural yağ', 0.7], [6.6 * F, 'Subaraknoid boşluk: BOS', 0.5], [99, 'Ön duvar / venöz pleksus', 1]];
      const tis = (d) => L.findIndex((l) => d < l[0]);
      let th = 0, ph = 0, d = 0, lock = false, adv = 0, bone = 0, hitNow = false, done = false, flavPop = false, duraPop = false, peek = false, bloody = false, lastT = performance.now();
      const ndlG = new THREE.Group(); ndl.visible = true; ndl.position.set(0, 0.05, 0); ndl.rotation.set(0, 0, 0); ndlG.add(ndl);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0035, 0.018, 12), new THREE.MeshStandardMaterial({ color: 0x3a8cff, roughness: 0.35, transparent: true, opacity: 0.85 })); hub.position.y = 0.105; ndlG.add(hub); g.add(ndlG);
      const dirV = () => new THREE.Vector3(-Math.tan(th), Math.tan(ph), -1).normalize();
      const place = () => { const dv = dirV(); ndlG.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().negate()); ndlG.position.copy(at).addScaledVector(dv, d / 100); };
      hint.textContent = 'W/S: sefalad/kaudal · A/D: lateral · fare: ince ayar · Sol tık / Space: ilerlet · Sağ tık / R: geri çek · H: sagittal kesit';
      S.task.innerHTML = '2) İğneyi yönlendir ve ilerlet. <b>W / S</b>: sefalad (göbeğe doğru) / kaudal · <b>A / D</b>: lateral · <b>Fare</b>: ince ayar (sürükledikçe) · <b>Sol tık basılı / Space</b>: ilerlet · <b>Sağ tık / R</b>: geri çek. İpucu: orta hatta, göbeğe doğru <b>~10–15° sefalad</b>, lateral 0°. Dokuda yön değişmez; yönü değiştirmek için deri altına geri çek. Flavumdan sonra ikinci "pop" = dura.';
      S.ctl.innerHTML = `<div class="lpg" style="font:13px/1.5 inherit;padding:8px;border:1px solid #1d3346;border-radius:8px;background:#0c1620">
        <div>Derinlik: <b data-v="d">0.0</b> cm · Sefalad: <b data-v="t">0</b>° · Lateral: <b data-v="p">0</b>°</div>
        <div style="height:10px;background:#13222e;border-radius:5px;margin:6px 0;overflow:hidden"><i data-v="bar" style="display:block;height:100%;width:0;background:#19f0ff"></i></div>
        <div>Uçta hissedilen: <b data-v="tis">—</b></div><div style="opacity:.75">Direnç: <b data-v="r">—</b></div></div>
        <canvas data-v="sag" width="300" height="170" style="display:none;width:100%;margin-top:6px;border-radius:8px;background:#0a1118"></canvas>
        <button class="btn" data-a="sag">👁 Sagittal kesit (H · −10)</button>`;
      const q = (k2) => S.ctl.querySelector(`[data-v=${k2}]`), sag = q('sag'), sx = sag.getContext('2d');
      const toggleSag = () => { if (done) return; peek = !peek; sag.style.display = peek ? 'block' : 'none'; if (peek && !toggleSag.used) { toggleSag.used = 1; sc -= 10; logLine(S.log, false, 'Sagittal kesit açıldı (−10)'); } };
      S.ctl.querySelector('[data-a=sag]').onclick = toggleSag;
      const channelOk = (dd) => { const t = e - dd * Math.tan(th) * 1, cc = -dd * Math.tan(0.21), lat = dd * Math.tan(ph);
        if (dd > 1.8 * F && dd < 4.8 * F && Math.abs(t - cc) > 0.7) return t < cc ? 'üstteki dikenin alt kenarına' : 'alttaki dikenin üst kenarına';
        if (dd > 3.2 * F && Math.abs(lat) > 0.75) return 'laminaya / faset eklemine';
        return null; };
      function drawSag() {
        if (!peek) return; const W = 300, H = 170, cx = 150, top = 22, pc = 22;   // 1 cm = 22 px; sol = sefalad
        sx.clearRect(0, 0, W, H); sx.fillStyle = '#c9a38a'; sx.fillRect(0, top - 4, W, 4); sx.fillStyle = '#e8d29a33'; sx.fillRect(0, top, W, 1.8 * F * pc);
        sx.fillStyle = '#9fb8c955'; sx.fillRect(0, top + 1.8 * F * pc, W, (4.8 - 1.8) * F * pc);
        sx.fillStyle = '#e9e1cf'; for (const o of [-3.8, 0, 3.8]) { const xm = cx + (o - 1.9 + (k >= 0 ? 0 : 0)) * pc; sx.beginPath(); const y0 = top + 1.8 * F * pc, y1 = top + 4.8 * F * pc, sk = Math.tan(0.21) * (y1 - y0);
          sx.moveTo(xm - 1.3 * pc, y0); sx.lineTo(xm + 1.3 * pc, y0); sx.lineTo(xm + 1.3 * pc - sk + 0.0, y1); sx.lineTo(xm - 1.3 * pc - sk, y1); sx.closePath(); sx.fill(); }
        sx.fillStyle = '#d8c84a'; sx.fillRect(0, top + 4.2 * F * pc, W, 0.6 * F * pc); sx.fillStyle = '#4aa0ff55'; sx.fillRect(0, top + 5.3 * F * pc, W, 1.3 * F * pc);
        sx.fillStyle = '#9fb8c9'; sx.font = '10px sans-serif'; sx.fillText('baş ←', 4, 12); sx.fillText('BOS', 6, top + 6 * F * pc);
        const x0 = cx + e * pc, x1 = x0 - d * Math.tan(th) * pc, y1 = top + d * pc; sx.strokeStyle = hitNow ? '#ff4040' : '#19f0ff'; sx.lineWidth = 2; sx.beginPath(); sx.moveTo(x0 + 3 * Math.tan(th) * pc, top - 3 * pc); sx.lineTo(x1, y1); sx.stroke();
      }
      const ui = () => { q('d').textContent = d.toFixed(1); q('t').textContent = Math.round(th * 57.3); q('p').textContent = Math.round(ph * 57.3); q('bar').style.width = Math.min(100, (d / (7 * F)) * 100) + '%';
        const ti = tis(d); q('tis').textContent = d < 0.05 ? '—' : hitNow ? 'KEMİK (sert, ilerlemiyor)' : L[ti][1]; q('r').textContent = d < 0.05 ? '—' : hitNow ? '█████' : '█'.repeat(Math.round(L[ti][2] * 2)); drawSag(); };
      // yön: W/S/A/D tuşları + farenin yalnız HAREKETİ (mutlak konum değil): fare panele gidince iğne savrulmaz
      const TH = 0.6, PH = 0.45, keys = {}; let mx = null, my = null;
      const steer = (dth, dph) => { if (lock || done) return; th = Math.max(-TH, Math.min(TH, th + dth)); ph = Math.max(-PH, Math.min(PH, ph + dph)); place(); ui(); };
      cv.onmousemove = (ev) => { if (mx != null) steer(-(ev.clientY - my) * 0.0035, (ev.clientX - mx) * 0.0028); mx = ev.clientX; my = ev.clientY; };
      cv.onmouseleave = () => { mx = my = null; };
      cv.onmousedown = (ev) => { if (done) return; adv = ev.button === 2 ? -1 : 1; };
      cv.onmouseup = () => (adv = 0); cv.oncontextmenu = (ev) => ev.preventDefault();
      const kd = (ev) => { if (/^Key[WASD]$|^Arrow/.test(ev.code)) { keys[ev.code] = true; ev.preventDefault(); }
        if (ev.code === 'KeyR') adv = -1; if (ev.code === 'Space') { adv = 1; ev.preventDefault(); } if (ev.code === 'KeyH') toggleSag(); };
      const ku = (ev) => { keys[ev.code] = false; if (ev.code === 'KeyR' && adv < 0) adv = 0; if (ev.code === 'Space' && adv > 0) adv = 0; };
      addEventListener('keydown', kd); addEventListener('keyup', ku);
      cleanupFn = () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); cv.onmousemove = cv.onmousedown = cv.onmouseup = cv.oncontextmenu = cv.onmouseleave = null; };
      place(); ui();
      cur.tick = () => {
        const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; tickDrip();
        { const u = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), l = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
          if (u || l) steer(u * 0.45 * dt, l * 0.35 * dt); }
        if (done || !adv) return;
        if (adv < 0) { d = Math.max(0, d - 1.6 * dt); hitNow = false; if (d < 1.5 * F) lock = false; place(); ui(); return; }
        lock = d > 0.3; const ti = tis(d), nd = d + (0.9 / L[ti][2]) * dt, why = channelOk(nd);
        if (why) { if (!hitNow) { hitNow = true; bone++; G.audio && G.audio.beep && G.audio.beep(140, 0.06, 0.12); logLine(S.log, false, `Kemiğe takıldı: ${why}. Deri altına geri çek, yönü düzelt.`); } ui(); return; }
        d = nd;
        if (!flavPop && d > 4.8 * F) { flavPop = true; G.audio && G.audio.beep && G.audio.beep(520, 0.03, 0.08); logLine(S.log, true, '"Pop": ligamentum flavum geçildi (epidural aralık)'); }
        if (!duraPop && d > 5.3 * F) { duraPop = true; adv = 0; G.audio && G.audio.beep && G.audio.beep(640, 0.03, 0.08);
          const n = Math.max(0, 20 - bone * 5); sc += n; logLine(S.log, bone === 0, `İkinci "pop": dura geçildi, subaraknoid aralık · ${bone ? bone + ' kez kemiğe takıldı' : 'tek geçişte'} (+${n})`); done = true; place(); ui(); setTimeout(order, 700); return; }
        if (d > 6.6 * F && !bloody) { bloody = true; }
        place(); ui();
      };
      at.hub = () => { const dv = dirV(); return at.clone().addScaledVector(dv, d / 100 - 0.115); };
    }
    const ORDER = ['Stile çıkar, BOS gelişini gözle', 'Manometre ile açılış basıncını ölç', 'BOS’u 4 tüpe sırayla topla (hücre, biyokimya, kültür, hücre)', 'Stileyi geri tak, iğneyi çıkar'];
    function order() {
      S.task.innerHTML = '3) BOS alma adımlarını <b>sırayla</b> uygula.'; let nx = 0, wr = 0;
      S.ctl.innerHTML = ORDER.map((t, i) => ({ t, i })).sort(() => R() - 0.5).map((s) => `<button class="btn" data-i="${s.i}">${s.t}</button>`).join('');
      S.ctl.querySelectorAll('.btn').forEach((b) => (b.onclick = () => { const i = +b.dataset.i; if (i !== nx) { wr++; logLine(S.log, false, 'Önce: ' + ORDER[nx]); return; } b.classList.add('done'); logLine(S.log, true, ORDER[i]); nx++;
        if (i === 0) { drip.visible = true; drip.position.copy(at.hub ? at.hub() : at); drip.userData.y0 = drip.position.y; }
        if (i === 1) logLine(S.log, true, `Açılış basıncı: ${c.csf === 'bulanik' ? '34' : c.csf === 'kanli' ? '26' : '15'} cmH₂O`);
        if (nx === ORDER.length) setTimeout(() => finish(sc + Math.max(0, 40 - wr * 10), `BOS görünümü: <b>${c.csf === 'bulanik' ? 'bulanık' : c.csf === 'kanli' ? 'kanlı, tüpler boyunca temizlenmiyor (ksantokromi bakılmalı)' : 'berrak'}</b>. Sıra hatası: ${wr}.${c.csf === 'bulanik' ? ' Ampirik antibiyotik LP için geciktirilmez.' : ''}`), 1200); }));
    }
    const tickDrip = () => { if (drip.visible) { drip.position.y -= 0.0012; if (drip.position.y < drip.userData.y0 - 0.12) drip.position.y = drip.userData.y0; } };
    cur = { tick: tickDrip };
  }

  /* ======================= ENTÜBASYON (RSI) — intub.js ======================= */
  function cvc(c) { cvcSim({ G, open, scene: () => scene, cam: () => cam, patient, sidePanel, logLine, finish, view, hint, side, cv, setCur: (o) => (cur = o), setCleanup: (f) => (cleanupFn = f), setShift: (k) => { viewShift = k; resize(); } }, c); }
  function hd(c) { c.forceDial = true; cvc(c); }
  function intub(c) { intubSim({ G, open, scene: () => scene, cam: () => cam, patient, sidePanel, logLine, finish, view, hint, side, setCur: (o) => (cur = o), setCleanup: (f) => (cleanupFn = f) }, c); }

  // vaka metninden uygun girişimi seç
  // vaka → 3D girişim: yalnız açıkça belirtilen (c.proc) ya da aşağıda tek tek eşlenen vakalar.
  // Metinden kelime aramak (yanlış şıklar, "pnömotoraks yok", "eski apandisit ameliyatı") KOAH'a tüp, ileusa apendektomi açıyordu.
  const PROC_OF = { x35: 'aorta', x34: 'gb', x29: 'gb', y9: 'usg', y41: 'usg', x28: 'appy',
    'HİKÂYE · TOLGA': 'efast', 'HİKÂYE · E-5 KAZASI': 'efast', gsw2: 'needle' };
  function kindFor(c) { return (c && (c.proc || PROC_OF[c.id])) || null; }
  const NAMES = { eko: 'Yatak başı kalp EKO', efast: 'eFAST USG (karın + akciğer)', intub: 'Entübasyon (RSI)', aorta: 'Aort USG (serbest prob)', gb: 'Safra kesesi USG (serbest prob)', usg: 'FAST USG (serbest prob)', tube: 'Göğüs tüpü takma', appy: 'Laparoskopik apendektomi', suture: 'Yara dikişi', needle: 'İğne dekompresyonu → göğüs tüpü', lp: 'Lomber ponksiyon', cvc: 'Santral venöz kateter (USG eşliğinde)', hd: 'Diyaliz kateteri + CVVHD bağlantısı' };
  // hasta gelir gelmez yapılacak yatak başı USG türü (yoksa null)
  const USGK = { efast: 1, usg: 1, aorta: 1, gb: 1, eko: 1 };
  const USG_OF = { n_pnx: 'efast', x_aort_dis: null, ab_rakı: null, x_intub_kafa: null, k4: 'eko' };
  function usgFor(c) {
    if (!c) return null; if (c.usg) return c.usg; const k = kindFor(c); if (USGK[k]) return k; if (USG_OF[c.id] !== undefined) return USG_OF[c.id];
    const T = [c.cc, c.story, ...(c.steps || []).map((s) => s.o[s.c])].join(' ').toLocaleLowerCase('tr-TR');
    if (/pnömotoraks|plevral çizgi/.test(T) && !/pnömotoraks[^.]{0,40}yok/.test(T)) return 'efast';
    if (/tamponad|perikardiyal (sıvı|efüzyon)|kardiyojenik şok|akut kalp yetmezliği|akciğer ödemi|düşük ef\b/.test(T)) return 'eko';
    if (/abdominal aort anevriz|\baaa\b/.test(T)) return 'aorta';
    if (/kolesistit|kolelitiazis|safra taşı/.test(T)) return 'gb';
    if (/travma|kaza|çarp|düşme|bıçak|darp|kemer/.test(T) && /hipotansi|şok|serbest sıvı|dalak|laserasyon|fast/.test(T)) return 'efast';
    if (/ektopik/.test(T)) return 'usg';
    return null;
  }
  return {
    kindFor, NAMES, usgFor, USGK,
    // c: vaka; dönen söz {score, ok}
    run(kind, c) {
      return new Promise((res) => {
        resolveFn = res; const cc = { age: c.age || 40, sex: c.sex || '', cc: c.cc || '', fluid: c.fluid != null ? !!c.fluid : /serbest sıvı|dalak|laserasyon|ektopik|hipotansi|şok/i.test(JSON.stringify(c)) };
        const tx = JSON.stringify(c).toLocaleLowerCase('tr-TR'); cc.raw = c; cc.tx = tx; cc.side = c.side != null ? c.side : /\bsol\b/.test(tx) && !/\bsağ\b/.test(tx) ? -1 : 1;
        cc.csf = c.csf || (/menenjit|pürülan/.test(tx) ? 'bulanik' : /subaraknoid|ksantokromi/.test(tx) ? 'kanli' : 'berrak');
        if (kind === 'aorta' || kind === 'gb' || kind === 'efast' || kind === 'eko') { cc.exam = kind; kind = 'usg'; }
        // bulgu metni: yanlış şıklar karışmasın diye öykü + doğru cevaplar
        const tc = (c.steps || []).length ? [c.cc, c.story, ...(c.steps || []).map((s) => s.o[s.c] + ' ' + (s.f || ''))].join(' ').toLocaleLowerCase('tr-TR') : tx;
        if (c.fluid == null) cc.fluid = /serbest sıvı|dalak|laserasyon|ektopik|hemoperiton|fast pozitif|hemorajik şok/.test(tc) && !/fast negatif|serbest sıvı yok|sıvı saptanmadı/.test(tc);
        cc.ptx = c.ptx != null ? c.ptx : /pnömotoraks|pnomotoraks|plevral çizgi/.test(tc) && !/pnömotoraks[^.]{0,40}yok/.test(tc) ? (cc.side > 0 ? -1 : 1) : 0;   // USG koordinatı: x<0 hastanın sağı
        cc.lp = c.lp != null ? c.lp : cc.ptx && /küçük|kısmi|2 cm|apikal|apekste/.test(tc) ? 0.105 : 0;   // küçük pnömotoraks: lung point orta-ön aksiller hatta
        cc.bline = c.bline != null ? !!c.bline : /akciğer ödemi|pulmoner ödem|kalp yetmezliği/.test(tx);
        if (cc.fluid) cc.fluidSites = c.fluidSites || { ruq: 1, pel: 1, luq: R() < 0.5 ? 1 : 0 };
        if (/tamponad|perikardiyal sıvı|perikardiyal efüzyon|perikard efüzyon/.test(tc)) { cc.fluidSites = { ...(cc.fluidSites || {}), sx: 1 }; cc.fluid = true; }
        cc.aaa = c.aaa != null ? !!c.aaa : /anevriz|\baaa\b|rüptür/.test(tx);
        cc.ef = c.ef || (/kardiyojenik şok|kalp yetmezliği|düşük ef|ejeksiyon fraksiyonu|dilate kardiyomiyopati|miyokardit/.test(tc) ? 'low' : /hemorajik şok|hipovolemi/.test(tc) ? 'hyper' : 'normal');
        cc.efK = cc.ef === 'low' ? 0.22 : cc.ef === 'hyper' ? 1.9 : 1; const hr0 = +((c.vit || [])[0]) || 0; cc.hrK = hr0 ? Math.max(0.5, Math.min(2.2, hr0 / 72)) : cc.ef === 'hyper' ? 1.6 : 1;
        cc.gb = c.gb || (/kolesistit/.test(tx) ? 'kolesistit' : /kolelitiazis|safra taşı|biliyer kolik/.test(tx) ? 'tas' : 'normal');
        cc.raw = c; cc.tx = tx;
        ({ usg, tube, appy, suture, needle, lp, intub, cvc, hd })[kind](cc);
      });
    },
    get open() { return root.classList.contains('on'); },
  };
}
