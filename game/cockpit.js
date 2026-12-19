// Araç içi kokpit (yalnız birinci şahıs/POV'da): gösterge paneli, canlı ibreler, orta konsol ekranı, havalandırmalar,
// vites kolu, el freni, kapı döşemeleri, yolcu koltuğu, dikiz aynası + sallanan nazar boncuğu, güneşlikler, deri direksiyon.
// Aracın gövde düğümüne bağlanır; konumlar modeldeki direksiyon noktasına göre kurulur. Markalar hayal ürünüdür.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Hareketsiz kokpit parçalarını malzemeye göre tek mesh'te birleştir: kokpit başına ~150 çizim çağrısı → ~15 (FPS)
function mergeStatic(g) {
  const by = new Map();
  for (const o of [...g.children]) { if (!o.isMesh || o.userData.live) continue; const k = o.material; if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
  for (const [mat, list] of by) {
    if (list.length < 2) continue;
    const geos = list.map((o) => { o.updateMatrix(); const ge = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); if (!ge.attributes.uv) ge.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 2), 2)); for (const n of Object.keys(ge.attributes)) if (!['position', 'normal', 'uv'].includes(n)) ge.deleteAttribute(n); return ge; });
    let mg = null; try { mg = mergeGeometries(geos, false); } catch (e) { mg = null; }
    if (!mg) continue;
    for (const o of list) { g.remove(o); o.geometry.dispose(); }
    const m = new THREE.Mesh(mg, mat); m.castShadow = false; m.receiveShadow = false; g.add(m);
  }
}

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.05, ...o });

function grainTex(base, k = 18) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) { const v = Math.random() < 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.05})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(k / 6, k / 6); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function fabricTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#2a2c30'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) { g.fillStyle = ((x + y) / 4) % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)'; g.fillRect(x, y, 4, 4); }
  g.fillStyle = 'rgba(160,30,30,0.35)'; for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 2, 128);   // ince kırmızı çizgi deseni
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createCockpit(G) {
  const shared = {
    pad: M(0x26272a, { map: grainTex('#2a2b2e'), roughness: 0.85, emissive: 0x060607 }),
    plastic: M(0x18191c, { roughness: 0.6 }),
    gloss: M(0x0c0c0e, { roughness: 0.15, metalness: 0.3 }),
    alu: M(0x9da3aa, { metalness: 0.9, roughness: 0.3 }),
    leather: M(0x121214, { map: grainTex('#141416', 30), roughness: 0.55 }),
    fabric: M(0x2a2c30, { map: fabricTex(), roughness: 0.95 }),
    headliner: M(0x55565a, { map: grainTex('#5b5c60', 40), roughness: 1 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0x9fb3c2, metalness: 1, roughness: 0.05 }),
  };
  const built = new WeakMap();
  let cur = null;

  function dialCanvas() { const c = document.createElement('canvas'); c.width = 512; c.height = 200; return c; }
  function drawCluster(cv, v) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, kmh = Math.abs(v.vf != null ? v.vf : v.speed || 0) * 3.6;
    const rpm = v.rpm || 900, rmax = (v.P && v.P.rpmMax) || 6500;
    g.fillStyle = '#060708'; g.fillRect(0, 0, W, H);
    const dial = (cx, val, max, step, label, red) => {
      const r = 86, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
      g.lineWidth = 3; g.strokeStyle = '#2b2f36'; g.beginPath(); g.arc(cx, 104, r, a0, a1); g.stroke();
      for (let x = 0; x <= max + 1e-6; x += step) {
        const a = a0 + (a1 - a0) * x / max, big = Math.round(x / step) % 2 === 0;
        g.strokeStyle = red && x >= red ? '#e23a2e' : '#d8dde3'; g.lineWidth = big ? 3 : 1.5;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - (big ? 14 : 8)), 104 + Math.sin(a) * (r - (big ? 14 : 8))); g.lineTo(cx + Math.cos(a) * r, 104 + Math.sin(a) * r); g.stroke();
        if (big) { g.fillStyle = '#c9ced4'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.fillText(label(x), cx + Math.cos(a) * (r - 30), 104 + Math.sin(a) * (r - 30) + 5); }
      }
      const a = a0 + (a1 - a0) * Math.min(1, val / max);
      g.strokeStyle = '#ff5a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, 104); g.lineTo(cx + Math.cos(a) * (r - 6), 104 + Math.sin(a) * (r - 6)); g.stroke();
      g.fillStyle = '#1b1e22'; g.beginPath(); g.arc(cx, 104, 12, 0, 7); g.fill();
    };
    dial(110, kmh, 240, 20, (x) => String(x));
    dial(W - 110, rpm / 1000, 8, 0.5, (x) => String(Math.round(x)), rmax / 1000);
    // orta LCD: vites, hız, saat, yakıt
    g.fillStyle = '#0d1a1f'; g.fillRect(W / 2 - 62, 40, 124, 120);
    g.fillStyle = '#9fe8ff'; g.textAlign = 'center'; g.font = 'bold 40px Arial'; g.fillText(String(Math.round(kmh)), W / 2, 92);
    g.font = '13px Arial'; g.fillText('km/s', W / 2, 108);
    const gear = v.gear < 0 ? 'R' : Math.abs(kmh) < 1 && !(v.throttle > 0.05) ? 'N' : String(v.gear || 1);
    g.font = 'bold 22px Arial'; g.fillStyle = '#ffd84a'; g.fillText(gear, W / 2, 140);
    const hr = Math.floor((23 + (G.clock || 0) / 60) % 24), mn = Math.floor((G.clock || 0) % 60);
    g.font = '12px Arial'; g.fillStyle = '#9fe8ff'; g.fillText(`${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`, W / 2, 58);
    const fuel = 0.35 + 0.6 * ((v.hp || 100) / (v.maxHp || 100));
    g.fillStyle = '#2b2f36'; g.fillRect(W / 2 - 44, 150, 88, 5); g.fillStyle = fuel < 0.4 ? '#ffb02e' : '#7dd87d'; g.fillRect(W / 2 - 44, 150, 88 * fuel, 5);
    // uyarı lambaları
    if ((v.hp || 100) < (v.maxHp || 100) * 0.3) { g.fillStyle = '#ffb02e'; g.font = 'bold 13px Arial'; g.fillText('⚠ MOTOR', W / 2, 30); }
  }
  function drawScreen(cv) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#0b1724'); grd.addColorStop(1, '#05080c'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e8eef4'; g.font = 'bold 22px Arial'; g.textAlign = 'left'; g.fillText((G.radioName && G.radioName()) || 'PENDİK FM 98.4', 18, 40);
    g.font = '15px Arial'; g.fillStyle = '#9fb3c2'; g.fillText('Türkü · Arabesk · Pop', 18, 64);
    g.fillStyle = '#ffd84a'; for (let i = 0; i < 22; i++) { const h = 6 + Math.abs(Math.sin(performance.now() / 260 + i * 1.7)) * 28; g.fillRect(18 + i * 9, 118 - h, 6, h); }
    g.fillStyle = '#9fb3c2'; g.font = '13px Arial'; g.textAlign = 'right'; g.fillText('DIŞ 14°C · A/C OTO', W - 14, H - 12);
  }

  function build(v) {
    const parent = v.bodyNode || v.root, sp = v.spec, iw = sp.wid / 2 - 0.13;
    parent.updateMatrixWorld(true);
    // göz noktası (main.js povCamera ile aynı): gövde uzayına çevir, her şey buna göre yerleşir
    const lx = sp.wid * 0.22, ly = sp.hgt * (sp.hgt > 2 ? 0.74 : 0.935), lz = sp.hgt > 2 ? sp.len / 2 - 1.75 : -0.22, cy = Math.cos(v.yaw), sy0 = Math.sin(v.yaw);
    const E = parent.worldToLocal(new THREE.Vector3(v.pos.x + lx * cy + lz * sy0, (v.pos.y || 0) + ly, v.pos.z - lx * sy0 + lz * cy));
    const top = E.y - 0.24, ez = E.z;
    // modelin kendi (çok yüksek) iç döşemesini POV'da gizle
    const inv = parent.matrixWorld.clone().invert(), hideList = [], bb = new THREE.Box3(), cc = new THREE.Vector3();
    parent.traverse((o) => {
      if (!o.isMesh || o.userData.skin) return; const mn = (Array.isArray(o.material) ? o.material[0] : o.material || {}).name || '';
      if (/glass|window|paint|chrome|stripe|light|tire|rim/i.test(mn)) return;
      let p = o, inDoor = false; while (p && p !== parent) { if (/^door_/.test(p.name)) inDoor = true; p = p.parent; } if (inDoor) return;
      o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv); bb.getCenter(cc);
      if (Math.abs(cc.x) < 0.7 && cc.y > 0.25 && cc.y < E.y + 0.1 && cc.z > -1.05 && cc.z < 1.1) hideList.push(o);
    });
    const g = new THREE.Group(); g.name = 'cockpit'; parent.add(g);
    const box = (w, h, d, mat, x, y, z, r = 0.02) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), mat); m.position.set(x, y, z); g.add(m); return m; };
    // gösterge paneli: alçak gövde + yumuşak üst kaplama + alüminyum şerit
    box(iw * 2, 0.34, 0.6, shared.plastic, 0, top - 0.17, ez + 0.95, 0.05);
    box(iw * 2 + 0.02, 0.05, 0.66, shared.pad, 0, top, ez + 0.93, 0.024);
    box(iw * 2 - 0.1, 0.018, 0.02, shared.alu, 0, top - 0.13, ez + 0.645, 0.008);
    // gösterge kümesi + siperlik
    box(0.52, 0.09, 0.24, shared.pad, E.x, top + 0.05, ez + 0.74, 0.04);
    const clusterCv = dialCanvas(), clusterTex = new THREE.CanvasTexture(clusterCv); clusterTex.colorSpace = THREE.SRGBColorSpace;
    const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.18), new THREE.MeshBasicMaterial({ map: clusterTex, toneMapped: false }));
    cluster.position.set(E.x, top - 0.035, ez + 0.64); cluster.rotation.set(-0.22, Math.PI, 0); g.add(cluster);
    // orta konsol: ekran, havalandırmalar, düğmeler, dörtlü flaşör
    box(0.36, 0.36, 0.12, shared.plastic, 0, top - 0.2, ez + 0.68, 0.03);
    const scrCv = document.createElement('canvas'); scrCv.width = 256; scrCv.height = 150; const scrTex = new THREE.CanvasTexture(scrCv); scrTex.colorSpace = THREE.SRGBColorSpace;
    box(0.27, 0.165, 0.015, shared.gloss, 0, top - 0.1, ez + 0.618, 0.008);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.145), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }));
    scr.position.set(0, top - 0.1, ez + 0.609); scr.rotation.set(-0.06, Math.PI, 0); g.add(scr);
    const vent = (x, y, z) => { box(0.12, 0.06, 0.03, shared.gloss, x, y, z, 0.01); for (let i = 0; i < 3; i++) box(0.108, 0.005, 0.02, shared.alu, x, y - 0.018 + i * 0.018, z - 0.012, 0.002); };
    vent(0.075, top - 0.035, ez + 0.63); vent(-0.075, top - 0.035, ez + 0.63); vent(iw - 0.1, top - 0.06, ez + 0.64); vent(-iw + 0.1, top - 0.06, ez + 0.64);
    for (let i = 0; i < 3; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 18), shared.alu); k.rotation.x = Math.PI / 2; k.position.set(-0.08 + i * 0.08, top - 0.3, ez + 0.612); g.add(k); }
    box(0.04, 0.022, 0.012, M(0xc8261c, { emissive: 0x500000 }), 0, top - 0.205, ez + 0.613, 0.005);
    box(0.5, 0.004, 0.006, shared.gloss, -iw * 0.55, top - 0.17, ez + 0.648, 0.002);   // torpido kapağı çizgisi
    // orta tünel, vites, el freni, bardaklık
    box(0.26, 0.24, 0.95, shared.plastic, 0, top - 0.52, ez + 0.15, 0.05);
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.08, 12), shared.leather); boot.position.set(0, top - 0.36, ez + 0.36); g.add(boot);
    // vites kolu körüğün dibinden döner (H düzeni): vites değişince boşa geçip yeni yuvaya oturur
    const stick = new THREE.Group(); stick.position.set(0, top - 0.36, ez + 0.36); g.add(stick);
    const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 8), shared.alu); lever.position.set(0, 0.09, 0); stick.add(lever);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.033, 16, 12), shared.leather); knob.position.set(0, 0.17, 0); stick.add(knob);
    const hb = box(0.05, 0.04, 0.24, shared.leather, 0, top - 0.37, ez + 0.02, 0.015); hb.rotation.x = 0.25;
    for (const dz of [0.17, 0.25]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.01, 16), shared.gloss); cup.position.set(-0.06, top - 0.395, ez + dz); g.add(cup); }
    // kapı döşemeleri
    for (const sd of [1, -1]) {
      const x = sd * (iw + 0.02);
      box(0.05, 0.42, 1.0, shared.plastic, x, top - 0.26, ez + 0.1, 0.02);
      box(0.055, 0.15, 0.66, shared.fabric, x - sd * 0.004, top - 0.12, ez + 0.08, 0.02);
      box(0.1, 0.045, 0.42, shared.leather, x - sd * 0.06, top - 0.3, ez + 0.02, 0.02);
      box(0.015, 0.03, 0.1, shared.alu, x - sd * 0.03, top - 0.03, ez + 0.42, 0.006);
      if (sd > 0) for (let i = 0; i < 2; i++) box(0.03, 0.01, 0.035, shared.gloss, x - sd * 0.09, top - 0.272, ez + 0.06 - i * 0.05, 0.004);
    }
    // kapalı kabin kabuğu: halı kaplı taban, ön torpido altı (ayak boşluğu duvarı), kapı alt döşemeleri, eşikler,
    // arka koltuk + arka duvar. POV'da aşağı/yana bakınca asfalt ya da gövde içi boşluk görünmesin.
    { const carpet = M(0x1b1c1f, { map: grainTex('#1d1e21', 60), roughness: 1 });
      const fy = top - 0.8, zF = ez + 1.12, zR = ez - (sp.hgt > 2 ? 1.0 : 1.45), L = zF - zR, W2 = iw * 2 + 0.12;
      const fl = box(W2, 0.04, L, carpet, 0, fy, (zF + zR) / 2, 0.01); fl.receiveShadow = true;
      box(W2, top - 0.3 - fy, 0.05, carpet, 0, (fy + top - 0.3) / 2, zF, 0.01);                       // ayak boşluğu ön duvarı
      const ped = box(0.36, 0.03, 0.3, carpet, 0, fy + 0.13, zF - 0.12, 0.01); ped.rotation.x = 0.55;   // eğimli ayak tabanı
      for (const sd of [1, -1]) {
        const x = sd * (iw + 0.03), hLow = top - 0.46 - fy;
        box(0.05, hLow, L, shared.plastic, x, fy + hLow / 2, (zF + zR) / 2, 0.01);                    // kapı alt döşemesi / yan duvar
        box(0.1, 0.07, L, shared.gloss, x - sd * 0.05, fy + 0.035, (zF + zR) / 2, 0.01);                // eşik
        box(0.05, 0.42, L - 1.0, shared.plastic, x, top - 0.26, zR + (L - 1.0) / 2, 0.02);              // arka kapı üst döşemesi
        box(0.04, top + 0.3 - fy, 0.12, shared.plastic, x - sd * 0.01, (fy + top + 0.3) / 2, ez - 0.48, 0.02);   // B direği iç kaplaması
      }
      if (sp.hgt <= 2) {   // arka koltuk
        box(iw * 2 - 0.04, 0.14, 0.5, shared.fabric, 0, top - 0.58, zR + 0.42, 0.05);
        const rb = box(iw * 2 - 0.04, 0.6, 0.12, shared.fabric, 0, top - 0.24, zR + 0.12, 0.05); rb.rotation.x = -0.14;
      }
      { const ty = sp.hgt > 2 ? E.y + 0.1 : top + 0.04; box(W2, ty - fy, 0.05, shared.plastic, 0, (fy + ty) / 2, zR - 0.03, 0.01); }   // arka duvar (otomobilde bel hizası: arka cam açık kalır)
    }
    // yolcu koltuğu
    { const px = -E.x;
      box(0.5, 0.13, 0.52, shared.fabric, px, top - 0.56, ez + 0.08, 0.05);
      const back = box(0.5, 0.64, 0.13, shared.fabric, px, top - 0.2, ez - 0.24, 0.05); back.rotation.x = -0.16;
      box(0.26, 0.16, 0.09, shared.fabric, px, top + 0.2, ez - 0.31, 0.04); }
    // tavan, güneşlikler, ayna, nazar boncuğu
    const roof = E.y + 0.085;
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(iw * 2, 1.5), shared.headliner); hl.rotation.x = Math.PI / 2; hl.position.set(0, roof, ez + 0.1); g.add(hl);
    for (const sd of [1, -1]) { const vz = box(0.36, 0.018, 0.16, shared.headliner, sd * iw * 0.5, roof - 0.015, ez + 0.5, 0.008); vz.rotation.x = 0.12; }
    box(0.012, 0.05, 0.012, shared.plastic, 0, roof - 0.025, ez + 0.6, 0.004);
    box(0.24, 0.062, 0.028, shared.plastic, 0, roof - 0.08, ez + 0.6, 0.014);
    const mir = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.05), shared.mirror); mir.position.set(0, roof - 0.08, ez + 0.585); mir.rotation.set(0, Math.PI + 0.1, 0); g.add(mir);
    const nazar = new THREE.Group(); nazar.position.set(0, roof - 0.112, ez + 0.6); g.add(nazar);
    const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.11, 4), M(0xc23a2a)); thread.position.y = -0.055; nazar.add(thread);
    const ev = new THREE.Group(); ev.position.y = -0.13; nazar.add(ev);
    for (const [r, c, dz] of [[0.028, 0x0b3a8c, 0], [0.019, 0xffffff, -0.002], [0.013, 0x5fb4f0, -0.004], [0.006, 0x0a0a0a, -0.006]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshStandardMaterial({ color: c, roughness: 0.2, side: THREE.DoubleSide })); d.position.z = dz; d.rotation.y = Math.PI; ev.add(d); }
    // deri direksiyon (sürücüye eğik); modeldekinin yerine
    const wheelT = new THREE.Group(); wheelT.position.set(E.x, top - 0.13, ez + 0.5); wheelT.rotation.x = 0.42; g.add(wheelT);
    const wheel = new THREE.Group(); wheelT.add(wheel); const R = 0.18;
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 12, 48), shared.leather));
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.36, R * 0.4, 0.05, 24), shared.leather); hub.rotation.x = Math.PI / 2; hub.position.z = 0.02; wheel.add(hub);
    for (const a of [0, Math.PI, -Math.PI / 2]) { const s2 = new THREE.Mesh(new THREE.BoxGeometry(R * 0.7, 0.028, 0.02), shared.plastic); s2.position.set(Math.cos(a) * R * 0.63, Math.sin(a) * R * 0.63, 0.01); s2.rotation.z = a; wheel.add(s2); }
    const badgeC = document.createElement('canvas'); badgeC.width = badgeC.height = 64; const bgc = badgeC.getContext('2d'); bgc.fillStyle = '#9da3aa'; bgc.beginPath(); bgc.arc(32, 32, 30, 0, 7); bgc.fill(); bgc.fillStyle = '#16181b'; bgc.font = 'bold 30px Arial'; bgc.textAlign = 'center'; bgc.fillText(v.brandMark || 'D', 32, 43);
    const badge = new THREE.Mesh(new THREE.CircleGeometry(R * 0.15, 20), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(badgeC) })); badge.position.z = -0.006; badge.rotation.y = Math.PI; wheel.add(badge);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 12), shared.plastic); col.rotation.x = Math.PI / 2 + 0.42; col.position.set(E.x, top - 0.08, ez + 0.66); g.add(col);
    // gerçekçilik: pedallar, sinyal/silecek kolları, kontak anahtarı, torpido kolu, hoparlörler, tavan lambası, emniyet kemerleri, A direği kaplamaları
    { const fy = top - 0.8, pz = ez + 0.92;
      for (const [dx, w, h] of [[-0.13, 0.05, 0.08], [0, 0.07, 0.07], [0.12, 0.09, 0.05]]) { const pd = box(w, h, 0.018, shared.leather, E.x + dx, fy + 0.2, pz, 0.006); pd.rotation.x = -0.55;
        const arm = box(0.014, 0.2, 0.014, shared.plastic, E.x + dx, fy + 0.32, pz + 0.07, 0.004); arm.rotation.x = 0.35; }
      for (const sd of [1, -1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.16, 8), shared.plastic); st.rotation.set(Math.PI / 2 + 0.42, 0, sd * 1.25); st.position.set(E.x + sd * 0.1, top - 0.1, ez + 0.6); g.add(st);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), shared.gloss); tip.position.set(E.x + sd * 0.175, top - 0.08, ez + 0.58); g.add(tip); }
      const key = box(0.012, 0.035, 0.008, shared.alu, E.x - 0.13, top - 0.19, ez + 0.6, 0.003); key.rotation.z = 0.3;
      const fob = box(0.03, 0.045, 0.014, shared.gloss, E.x - 0.15, top - 0.22, ez + 0.6, 0.006); fob.rotation.z = 0.3;
      box(0.1, 0.018, 0.012, shared.alu, -iw * 0.55, top - 0.2, ez + 0.645, 0.005);                          // torpido kolu
      for (const sd of [1, -1]) { const sp2 = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), shared.gloss); sp2.position.set(sd * (iw - 0.005), top - 0.5, ez + 0.4); sp2.rotation.y = -sd * Math.PI / 2; g.add(sp2);
        for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.018 + i * 0.014, 0.021 + i * 0.014, 20), shared.alu); ring.position.set(sd * (iw - 0.008), top - 0.5, ez + 0.4); ring.rotation.y = -sd * Math.PI / 2; g.add(ring); } }
      const dome = box(0.16, 0.016, 0.08, M(0xf3efe2, { emissive: 0x3a3428, roughness: 0.4 }), 0, roof - 0.008, ez + 0.05, 0.006);
      const belt = M(0x1a1b1e, { roughness: 0.8 });
      for (const sd of [1, -1]) { const bx = sd * (iw - 0.04), x2 = sd > 0 ? E.x : -E.x;
        const s1 = box(0.045, 0.62, 0.006, belt, (bx + x2) / 2, top - 0.12, ez - 0.3, 0.002); s1.rotation.z = sd * 0.55;   // omuz kemeri
        box(0.03, 0.05, 0.02, shared.alu, bx, top + 0.18, ez - 0.44, 0.005); }                                 // kemer makarası
      for (const sd of [1, -1]) { const ap = box(0.07, 0.62, 0.05, shared.plastic, sd * (iw - 0.04), top + 0.24, ez + 0.5, 0.02); ap.rotation.x = -0.62; ap.rotation.z = -sd * 0.1; }   // A direği kaplaması
    }
    // canlı (hareketli ya da kanvas dokulu) parçalar birleştirilmez
    for (const o of [cluster, scr, mir]) o.userData.live = true;
    mergeStatic(g);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    g.visible = false;
    if (v.steering) hideList.push(v.steering);
    return { g, wheel, stick, stickX: 0, stickZ: 0, hideList, nazar, cluster: { cv: clusterCv, tex: clusterTex }, scr: { cv: scrCv, tex: scrTex }, t: 0, sw: 0, swV: 0, lastV: 0 };
  }
  // minibüs/ambulans: modelin kendi kabini kalır; yalnız kapalı kabuk (taban, yan alt döşeme, tavan, arka bölme)
  function buildShell(v) {
    const parent = v.bodyNode || v.root, sp = v.spec, iw = sp.wid / 2 - 0.1;
    parent.updateMatrixWorld(true);
    const lx = sp.wid * 0.22, ly = sp.hgt * 0.74, lz = sp.len / 2 - 1.75, cy = Math.cos(v.yaw), sy0 = Math.sin(v.yaw), vy = v.pos.y || 0;
    const W = (x, y, z) => parent.worldToLocal(new THREE.Vector3(v.pos.x + x * cy + z * sy0, vy + y, v.pos.z - x * sy0 + z * cy));
    const E = W(lx, ly, lz), ez = E.z, fy = E.y - 1.18, ry = W(0, sp.hgt - 0.12, lz).y;
    const g = new THREE.Group(); g.name = 'cabshell'; parent.add(g);
    const carpet = M(0x1b1c1f, { map: grainTex('#1d1e21', 60), roughness: 1 });
    const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
    const zF = ez + 1.25, zR = ez - 0.75, L = zF - zR, W2 = iw * 2 + 0.1;
    box(W2, 0.05, L, carpet, 0, fy, (zF + zR) / 2);
    box(W2, 0.06, L + 0.1, shared.headliner, 0, ry, (zF + zR) / 2);
    for (const sd of [1, -1]) box(0.05, 0.62, L, shared.plastic, sd * (iw + 0.03), fy + 0.31, (zF + zR) / 2);
    box(W2, ry - fy, 0.06, shared.plastic, 0, (fy + ry) / 2, zR);   // kabin arka bölmesi
    return { g, hideList: [], shell: true };
  }
  // büyük gövde (ör. Bozkurt pikap) küçük temel aracın üstüne giydirilmiş: POV gözü temel aracın tavanının üstünde kalıyor ve
  // altta onun boyalı tavanı görünüyordu → temel gövde tamamen gizlenir, yeni yüksekliğe göre kabin kurulur
  function bigCab(v, g) {
    const parent = v.bodyNode || v.root, sp = v.spec, iw = sp.wid / 2 - 0.13; parent.updateMatrixWorld(true);
    const lx = sp.wid * 0.22, ly = sp.hgt * 0.935, lz = -0.22, cy = Math.cos(v.yaw), sy0 = Math.sin(v.yaw), vy = v.pos.y || 0;
    const W = (x, y, z) => parent.worldToLocal(new THREE.Vector3(v.pos.x + x * cy + z * sy0, vy + y, v.pos.z - x * sy0 + z * cy));
    const E = W(lx, ly, lz), ez = E.z, fy = E.y - 1.12, belt = E.y - 0.42, ry = E.y + 0.2, ex = E.x;
    const carpet = M(0x1b1c1f, { map: grainTex('#1d1e21', 60), roughness: 1 }), paint = (v.paintMats && v.paintMats[0]) || shared.gloss;
    const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.03, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), mat); m.position.set(x, y, z); g.add(m); return m; };
    const zF = ez + 1.0, zR = ez - 0.7, L = zF - zR, W2 = iw * 2 + 0.1;
    box(W2, 0.05, L, carpet, 0, fy, (zF + zR) / 2);                                   // taban
    box(W2, 0.05, L + 0.15, shared.headliner, 0, ry, (zF + zR) / 2);                  // tavan döşemesi
    for (const sd of [1, -1]) {                                                       // kapı panelleri: kolçak + cep
      box(0.06, belt - fy, L, shared.plastic, sd * (iw + 0.03), (fy + belt) / 2, (zF + zR) / 2);
      box(0.1, 0.05, 0.55, shared.pad, sd * (iw - 0.02), fy + 0.62, ez + 0.1);
    }
    box(W2, ry - fy, 0.06, shared.plastic, 0, (fy + ry) / 2, zR - 0.15);             // kabin arka duvarı (pikap)
    for (const x of [ex, -ex]) { box(0.5, 0.12, 0.52, shared.fabric, x, fy + 0.42, ez - 0.05); const bk = box(0.5, 0.66, 0.11, shared.fabric, x, fy + 0.8, ez - 0.36); bk.rotation.x = -0.18;
      box(0.26, 0.17, 0.09, shared.fabric, x, fy + 1.2, ez - 0.44); }                  // koltuk + sırt + baş desteği
    box(0.2, 0.22, 0.6, shared.plastic, 0, fy + 0.2, ez + 0.2);                        // orta konsol
    const hood = box(W2 - 0.04, 0.06, 1.5, paint, 0, belt - 0.04, zF + 0.8); hood.rotation.x = 0.06;   // kaput (aracın rengi)
    for (const sd of [1, -1]) { const ap = box(0.09, 0.75, 0.07, paint, sd * (iw + 0.02), (belt + ry) / 2 + 0.02, zF - 0.05, 0.02); ap.rotation.x = -0.5;   // A direkleri
      box(0.08, ry - belt, 0.12, shared.plastic, sd * (iw + 0.02), (belt + ry) / 2, zR + 0.05, 0.02); }   // B direkleri
    mergeStatic(g);
  }
  // fotoğraftan üretilmiş gövdeli araçlarda POV'da gövde gizlenir, iskelet aracın gerçek iç/kaput parçaları açılır
  const setShown = (c, on) => { c.g.visible = on; const v = c.v;
    if (v && v.skin) { v.skin.visible = !on; for (const o of v.skinOrig) o.visible = on && !c.big; }
    // gövde giydirilmiş araçta eski modelin direksiyonu (skinOrig) dışarıdayken gizli kalmalı: tavanın üstünde görünüyordu
    for (const o of c.hideList) o.visible = !on && !(v && v.skin && v.skinOrig && hasHidden(o, v)); };
  const hasHidden = (o, v) => { let h = false; o.traverse((q) => { if (q.isMesh && v.skinOrig.includes(q)) h = true; }); return h; };

  return {
    update(dt, v) {
      if (cur && cur.v !== v) { setShown(cur.c, false); cur = null; }
      if (!v || !v.spec) return;
      if (v.spec.hgt > 2.2) { let c = built.get(v); if (!c) { c = buildShell(v); c.v = v; built.set(v, c); } if (!cur) setShown(c, true); cur = { v, c }; return; }   // ambulans/minibüs: kendi kabini + kapalı kabuk
      let c = built.get(v); if (!c) { c = build(v); c.v = v; if (v.spec0 && v.spec.hgt - v.spec0.hgt > 0.25) { bigCab(v, c.g); c.big = true; } built.set(v, c); }
      if (!cur) setShown(c, true); cur = { v, c };
      c.wheel.rotation.z = -(v.steerV || 0) * 7;
      if (c.stick) {   // H düzeni: 1-2 sol, 3-4 orta, 5 sağ, R en sağ geri; tekler ileri, çiftler geri
        const gr = v.gear || 1, col = gr < 0 ? 1.5 : gr <= 2 ? -1 : gr <= 4 ? 0 : 1, fw = gr < 0 ? -1 : gr % 2 ? 1 : -1;
        const sa = v.shiftAnim; let tx = fw * 0.32, tz = -col * 0.22;
        if (sa) { sa.t += dt; if (sa.t < 0.09) tx = 0; else if (sa.t > 0.5) v.shiftAnim = null; }   // önce boşa
        const kk = Math.min(1, dt * 22); c.stickX += (tx - c.stickX) * kk; c.stickZ += (tz - c.stickZ) * kk;
        c.stick.rotation.set(c.stickX, 0, c.stickZ);
      }
      // ibreler / ekran (her 2 karede bir)
      c.t += dt; if (c.t > 0.05) { c.t = 0; drawCluster(c.cluster.cv, v); c.cluster.tex.needsUpdate = true; drawScreen(c.scr.cv); c.scr.tex.needsUpdate = true; }
      // nazar boncuğu: ivme ve dönüşle sallanır (sönümlü sarkaç)
      const vf = v.vf != null ? v.vf : v.speed || 0, acc = (vf - c.lastV) / Math.max(dt, 1e-3); c.lastV = vf;
      const force = -acc * 0.035 - c.sw * 9 - c.swV * 1.4; c.swV += force * dt; c.sw += c.swV * dt; c.sw = Math.max(-0.7, Math.min(0.7, c.sw));
      c.nazar.rotation.x = c.sw; c.nazar.rotation.z = (v.steerV || 0) * -2.5 * Math.min(1, Math.abs(vf) / 15);
    },
    hide() { if (cur) { setShown(cur.c, false); cur = null; } },
  };
}
