// Hastane zemin katı: dünyanın İÇİNDE (ışınlanma yok). Podyum binasının alt katı oyulur:
//   Lobi (ana giriş, danışma, bekleme salonu, asansörler, eczane köşesi) ⇄ koridor ⇄ ACİL servis (8 yatak, hemşire istasyonu, triyaj).
// Otomatik sürgülü cam kapılar, tavan panelleri, gerçek nokta ışıklar, oturan hastalar, gezinen personel.
// Ayrıca: dükkân iç mekânları (eczane / döner / nalbur-cephanelik / zırh / kahve) — world.shops listesinden kurulur.
import * as THREE from 'three';
import { makePistol, makeShotgun, makeTaser } from './weapons.js';
import { canvasTex, ecgWave } from './util.js';
import { trSign } from './world.js';
import { humanModel } from './assets.js';
import { hospitalDetail } from './hospital_detail.js';
import { hospitalLife, seatedArms, solveArm } from './hospitallife.js';

export const HOSP = { x0: -56, x1: 92, z0: -68, z1: -32, ceil: 4.7 };
export const ACIL_X = 38.4;

export function buildInterior(G) {
  const W = G.world, g = new THREE.Group(); g.name = 'hospital-interior';
  const box = (x0, x1, z0, z1, y0, h, mat, collide = true, shadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), mat);
    m.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = shadow; g.add(m);
    if (collide) W.addBox(x0, x1, z0, z1, h, y0, 'int');
    return m;
  };
  const { x0, x1, z0, z1, ceil } = HOSP;
  // ---------- malzemeler ----------
  // hastane tipi homojen PVC zemin: yumuşak adaçayı-gri, ince benekli, 2 m'de bir kaynak (birleşim) çizgisi, hafif ton farkı
  const tile = canvasTex(512, 512, (c, w, h) => {
    const g0 = c.createLinearGradient(0, 0, w, h); g0.addColorStop(0, '#6f7f78'); g0.addColorStop(0.5, '#77877f'); g0.addColorStop(1, '#6c7c75'); c.fillStyle = g0; c.fillRect(0, 0, w, h);
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 5200; i++) { const x = rnd() * w, y = rnd() * h, r = 0.6 + rnd() * 1.3, t = rnd(); c.fillStyle = t < 0.45 ? 'rgba(230,234,228,0.55)' : t < 0.8 ? 'rgba(70,82,76,0.45)' : 'rgba(150,140,118,0.5)'; c.fillRect(x, y, r, r); }
    for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '40,50,45'},0.035)`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 40 + rnd() * 90, 20 + rnd() * 60, rnd() * 3, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(60,72,66,0.55)'; c.lineWidth = 1.5; for (const v of [0, 256]) { c.beginPath(); c.moveTo(v + 0.5, 0); c.lineTo(v + 0.5, h); c.stroke(); c.beginPath(); c.moveTo(0, v + 0.5); c.lineTo(w, v + 0.5); c.stroke(); }
  }, { repeat: [(x1 - x0) / 4, (z1 - z0) / 4] });
  const floorMat = new THREE.MeshStandardMaterial({ map: tile, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.28 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe9eef1, roughness: 0.7, emissive: 0x0d1114 });
  const wallAcil = new THREE.MeshStandardMaterial({ color: 0xdfe9ea, roughness: 0.7, emissive: 0x0d1416 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d5f73, roughness: 0.5 });
  const redTrim = new THREE.MeshStandardMaterial({ color: 0xb3202e, roughness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x8fd2ff, roughness: 0.04, metalness: 0.7, transparent: true, opacity: 0.28, depthWrite: false, envMapIntensity: 1.5, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 0.3, metalness: 0.85 });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x23323c, roughness: 0.35, metalness: 0.3 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xc89a6a, roughness: 0.5 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x2b6f8a, roughness: 0.5 });
  const panelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.8, 1.85), toneMapped: false });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x2c6aa6, roughness: 0.45, metalness: 0.2 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc0141f, roughness: 0.5 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.9, emissive: 0x15181b });

  // ---------- zemin / tavan ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), floorMat);
  floor.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); floor.receiveShadow = true; g.add(floor);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(Math.PI / 2), ceilMat);
  ce.position.set((x0 + x1) / 2, ceil, (z0 + z1) / 2); g.add(ce);
  const panels = []; for (let x = x0 + 4; x < x1 - 2; x += 6) for (let z = z0 + 4; z < z1 - 2; z += 6) panels.push([x, z]);
  // birkaç floresan hafif titrer: ayrı malzemeyle çizilir, yalnız renk şiddeti oynar (ışık sayısı sabit)
  const FLK = [[-30, -56], [52, -44], [82, -62], [6, -38]];
  const flickMats = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.8, 1.85), toneMapped: false }));
  const steady = [], flk = [[], []];
  for (const pz of panels) { const fi = FLK.findIndex(([fx, fz]) => Math.abs(fx - pz[0]) < 3 && Math.abs(fz - pz[1]) < 3); if (fi < 0) steady.push(pz); else flk[fi % 2].push(pz); }
  const panelGeo = new THREE.BoxGeometry(2.4, 0.05, 1.2);
  for (const [list, mat] of [[steady, panelMat], [flk[0], flickMats[0]], [flk[1], flickMats[1]]]) {
    if (!list.length) continue;
    const pm = new THREE.InstancedMesh(panelGeo, mat, list.length);
    list.forEach(([x, z], i) => pm.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, ceil - 0.03, z))); g.add(pm);
  }

  // ---------- dış kabuk ----------
  const FT = 0.4;
  const doorsX = [[-34, -26], [61, 69]];
  const front = [[x0, -34], [-26, 61], [69, x1]];
  for (const [a, b] of front) {
    box(a, b, z1 - FT, z1, 0, 0.9, trimMat);
    box(a, b, z1 - FT, z1, 3.9, ceil + 0.3 - 3.9, wallMat, true);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 3.0), glassMat); glass.position.set((a + b) / 2, 2.4, z1 - 0.2); g.add(glass);
    W.addBox(a, b, z1 - FT, z1, 3.0, 0.9, 'glass').mesh = glass;
    for (let x = a; x <= b; x += 3) box(x - 0.06, x + 0.06, z1 - FT, z1, 0.9, 3.0, metal, false, false);
  }
  for (const [a, b] of doorsX) box(a, b, z1 - FT, z1, 3.4, ceil + 0.3 - 3.4, wallMat);
  for (const [a, b] of doorsX) W.addBox(a, b, z1 - FT - 0.4, z1 + 0.4, 3.4, 0, 'vehblock');   // araçlar giremez, insanlar geçer
  box(-100, x0, -70, -32, 0, 5.05, wallMat, true, false);
  box(x1, 100, -70, -32, 0, 5.05, wallMat, true, false);
  box(x0, x1, -70, z0, 0, 5.05, wallMat, true, false);
  // ---------- iç bölmeler ----------
  box(ACIL_X - 0.2, ACIL_X + 0.2, z0, -56, 0, ceil, wallAcil); box(ACIL_X - 0.2, ACIL_X + 0.2, -46, z1 - FT, 0, ceil, wallAcil);
  box(ACIL_X - 0.2, ACIL_X + 0.2, -56, -46, 3.3, ceil - 3.3, wallAcil);
  box(ACIL_X + 0.21, ACIL_X + 0.24, -56, -46, 3.0, 0.1, red, false, false);
  box(ACIL_X, x1, z0, z0 + 0.05, 1.1, 0.12, redTrim, false, false);
  box(x0, ACIL_X, z0, z0 + 0.05, 1.1, 0.12, trimMat, false, false);
  for (let x = x0 + 12; x < ACIL_X - 4; x += 16) for (const z of [-58, -44]) box(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, ceil, wallMat);

  // ---------- tabelalar ----------
  const sign = (text, color, x, y, z, w, h, rotY = 0, sub) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: trSign(text, color, 1024, Math.round(1024 * h / w), Math.round(1024 * h / w * 0.55), sub), color: new THREE.Color(0.95, 0.95, 0.95), toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = rotY; g.add(m); return m;
  };
  sign('MARVARD ACİL · KIRMIZI ALAN', '#ff2040', 65, 3.9, z0 + 0.1, 14, 1.3);
  sign('ACİL ➜', '#ff2040', ACIL_X - 0.25, 3.7, -51, 5, 0.9, -Math.PI / 2);
  sign('◀ LOBİ · POLİKLİNİK', '#19f0ff', ACIL_X + 0.25, 3.7, -51, 6, 0.9, Math.PI / 2);
  sign('DANIŞMA', '#19f0ff', -30, 3.4, -47.4, 6, 0.9);
  sign('ASANSÖRLER · KAT 1-12', '#19f0ff', 0, 3.9, z0 + 0.1, 10, 0.9);
  sign('ECZANE', '#3bff7a', 24, 3.4, z0 + 0.1, 6, 1.0);
  sign('TRİYAJ', '#ffd84a', 52, 3.2, -38.4, 5, 0.9, Math.PI);
  sign('ÇIKIŞ', '#3bff7a', 65, 3.6, z1 - 0.5, 3, 0.7, Math.PI);
  sign('ÇIKIŞ', '#3bff7a', -30, 3.6, z1 - 0.5, 3, 0.7, Math.PI);

  // ---------- lobi ----------
  box(-36, -24, -47, -45.6, 0, 1.1, deskMat); box(-36, -24, -45.62, -45.58, 1.05, 0.05, cyan, false, false);
  box(-35.5, -24.5, -47.6, -47.3, 0, 0.75, deskMat, true);
  for (let k = -2; k <= 2; k++) { box(k * 4 - 1.1, k * 4 + 1.1, z0, z0 + 0.12, 0, 2.6, metal, false); box(k * 4 - 0.02, k * 4 + 0.02, z0 + 0.12, z0 + 0.14, 0, 2.6, deskMat, false, false);
    box(k * 4 - 0.3, k * 4 + 0.3, z0 + 0.13, z0 + 0.15, 2.75, 0.16, cyan, false, false); }
  const seats = [];
  for (const [cx, cz] of [[-48, -40], [-48, -53], [-6, -40], [-6, -52], [12, -40], [12, -52]]) {
    for (let i = 0; i < 6; i++) {
      const x = cx + i * 1.1;
      box(x - 0.45, x + 0.45, cz - 0.35, cz + 0.35, 0.42, 0.08, chairMat, false, false);
      box(x - 0.45, x + 0.45, cz + 0.3, cz + 0.38, 0.45, 0.5, chairMat, false, false);
      seats.push([x, cz]);
    }
    box(cx - 0.6, cx + 6.2, cz - 0.4, cz + 0.4, 0, 0.42, metal, true, false);
  }
  box(19, 29, z0 + 0.2, z0 + 1.6, 0, 1.1, woodMat); box(19, 29, z0 + 1.6, z0 + 1.65, 1.05, 0.05, cyan, false, false);
  for (let s = 0; s < 3; s++) box(19.2, 28.8, z0 + 0.05, z0 + 0.4, 1.4 + s * 0.6, 0.05, woodMat, false, false);
  const potMat = new THREE.MeshStandardMaterial({ color: 0x30343a, roughness: 0.6 }), leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7d46, roughness: 0.7 });
  for (const [x, z] of [[-54, -34], [-14, -34], [36, -34], [-54, -66], [36, -60]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.8, 12), potMat); p.position.set(x, 0.4, z); g.add(p);
    const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), leafMat); l.position.set(x, 1.5, z); l.scale.set(1, 1.3, 1); g.add(l);
    W.addBox(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 1.2, 0, 'int');
  }
  const waitInfo = { min: 47, sari: 12, yesil: 31 };
  const drawWait = (c, w, h) => {
    c.fillStyle = '#0d1a2b'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d4f91'; c.fillRect(0, 0, w, 66); c.fillStyle = '#ffffff'; c.font = '700 30px Arial'; c.fillText('ACİL BEKLEME SÜRESİ', 20, 46);
    c.font = '800 90px Arial'; c.fillStyle = '#ffb21a'; c.fillText(waitInfo.min + ' dk', 20, 150); c.font = '600 24px Arial'; c.fillStyle = '#e8edf2'; c.fillText(`KIRMIZI ALAN: DOLU   SARI: ${waitInfo.sari}   YEŞİL: ${waitInfo.yesil}`, 20, 210);
    c.fillText('Lütfen sıranızı bekleyiniz. Robot-triyaj aktif.', 20, 248); };
  const waitTex = canvasTex(512, 272, drawWait);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), new THREE.MeshBasicMaterial({ map: waitTex, toneMapped: false, color: new THREE.Color(0.95, 0.95, 0.95) }));
  scr.position.set(ACIL_X - 0.25, 2.4, -40); scr.rotation.y = -Math.PI / 2; g.add(scr);

  // ---------- ACİL servis ----------
  box(56, 74, -53, -51.6, 0, 1.15, deskMat); box(56, 74, -51.6, -51.55, 1.1, 0.05, red, false, false);
  box(56, 57.4, -56, -51.6, 0, 1.15, deskMat); box(72.6, 74, -56, -51.6, 0, 1.15, deskMat);
  const ecgMats = [];
  for (let k = 0; k < 4; k++) { const et = ecgTex(k); et.wrapS = THREE.RepeatWrapping; const em = new THREE.MeshBasicMaterial({ map: et, toneMapped: false }); ecgMats.push(em);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), em); sm.position.set(59 + k * 4, 1.9, -51.5); g.add(sm);
    box(59 + k * 4 - 0.85, 59 + k * 4 + 0.85, -51.62, -51.54, 1.4, 1.0, deskMat, false, false); }
  box(48, 56, -38.4, -37, 0, 1.1, deskMat); box(48, 56, -37, -36.95, 1.05, 0.05, cyan, false, false);
  box(76, 91.6, -40, -38.8, 0, 2.1, metal); box(ACIL_X + 0.2, 46, -40, -38.8, 0, 2.1, metal);
  box(86, 90, -48, -46.6, 0, 0.9, metal);
  const beds = [];
  // yatak başı duvar monitörü: hasta varken kayan EKG + SpO2/NIBP rakamları, yeni hasta gelince kırmızı yanıp söner (canvas, ışık yok)
  const drawMon = (c, w, h, b, t) => {
    c.fillStyle = '#020a08'; c.fillRect(0, 0, w, h);
    if (b.flash && Math.floor(t * 2) % 2 === 0) {
      c.fillStyle = '#5a0008'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff2030'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#ff4050'; c.font = '900 34px Arial'; c.textAlign = 'center'; c.fillText('YENİ HASTA', w / 2, 66); c.font = '700 22px Arial'; c.fillText('MUAYENE BEKLİYOR', w / 2, 108); c.textAlign = 'left'; return;
    }
    const on = b.patient.root.visible, v = b.vit || [84, '124/78', 97], hr = on ? +v[0] || 84 : 0, sp = on ? v[2] : '--', bp = on ? v[1] : '---/--';
    if (b.flash) { c.strokeStyle = '#ff2030'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); }
    const TW = 170, sweep = (t * 70) % TW;
    c.lineWidth = 2.5; c.strokeStyle = '#3bff7a'; c.beginPath();
    for (let x = 0; x < TW; x++) { if (Math.abs(x - sweep) < 6) { c.stroke(); c.beginPath(); continue; } const tt = t - (sweep - x + (x > sweep ? TW : 0)) / 70; const y = 52 - (on ? ecgWave(tt, hr) * 30 : 0); c.lineTo(x + 6, y); }
    c.stroke(); c.strokeStyle = '#19f0ff'; c.beginPath();
    for (let x = 0; x < TW; x++) { if (Math.abs(x - sweep) < 6) { c.stroke(); c.beginPath(); continue; } const tt = t - (sweep - x + (x > sweep ? TW : 0)) / 70; const ph = ((tt * (hr || 60) / 60) % 1 + 1) % 1; const y = 118 - (on ? Math.max(0, Math.sin(ph * Math.PI * 1.4)) * 18 * (ph < 0.72 ? 1 : 0.4) : 0); c.lineTo(x + 6, y); }
    c.stroke();
    c.fillStyle = '#3bff7a'; c.font = '600 12px Arial'; c.fillText('HR', 184, 16); c.font = '800 34px Arial'; c.fillText(on ? String(hr) : '--', 184, 48);
    c.fillStyle = '#19f0ff'; c.font = '600 12px Arial'; c.fillText('SpO2', 184, 72); c.font = '800 28px Arial'; c.fillText(String(sp), 184, 100);
    c.fillStyle = '#f2f2f2'; c.font = '600 12px Arial'; c.fillText('NIBP', 10, 146); c.font = '800 20px Arial'; c.fillText(String(bp), 48, 150);
    c.fillStyle = '#ffd84a'; c.font = '600 12px Arial'; c.fillText('RR ' + (on ? 14 + (hr % 7) : '--'), 184, 150);
  };
  // tavandan sarkan yatak monitörü: boşken "BOŞ YATAK", hasta varken vital, yeni hastada büyük kırmızı yanıp sönen uyarı
  const drawCeil = (c, w, h, b, t, n) => {
    if (b.flash) {
      const hi = Math.floor(t * 2) % 2 === 0, cs = b.case || {};
      c.fillStyle = hi ? '#7a000c' : '#1a0003'; c.fillRect(0, 0, w, h); c.strokeStyle = hi ? '#ff3040' : '#80101a'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
      c.textAlign = 'center'; c.fillStyle = hi ? '#ffffff' : '#ff4050'; c.font = '900 38px Arial'; c.fillText('YENİ HASTA', w / 2, 46);
      c.fillStyle = hi ? '#ffd84a' : '#ff6070'; c.font = '900 30px Arial'; c.fillText('YATAK ' + n, w / 2, 84);
      const nm = cs.story && cs.story.split(/[,.]/)[0].length < 22 ? cs.story.split(/[,.]/)[0] : '';
      c.fillStyle = hi ? '#ffffff' : '#ff8090'; c.font = '700 17px Arial'; c.fillText([nm, cs.age ? cs.age + ' yaş' : ''].filter(Boolean).join(' · '), w / 2, 112);
      c.font = '600 15px Arial'; c.fillText(String(cs.cc || '').slice(0, 30), w / 2, 136); c.textAlign = 'left'; return;
    }
    if (b.patient.root.visible) { drawMon(c, w, h, b, t); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(176, 112, 80, 20); c.fillStyle = '#9fb4c0'; c.font = '700 13px Arial'; c.fillText('YATAK ' + n, 184, 127); return; }
    c.fillStyle = '#05101a'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.fillStyle = '#4a6a80'; c.font = '800 26px Arial'; c.fillText('BOŞ YATAK · ' + n, w / 2, 76);
    c.font = '600 15px Arial'; c.fillText('MARVARD ACİL · KIRMIZI ALAN', w / 2, 108); c.textAlign = 'left';
  };
  const tube = (pts, r, mat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 5, false), mat);
  const cableM = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.6 }), padM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0x303030 });
  const clipM = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, emissive: 0xff1010, emissiveIntensity: 0.8 }), cuffM = new THREE.MeshStandardMaterial({ color: 0x1f3f8a, roughness: 0.8 });
  const ivM = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.1, transparent: true, opacity: 0.9 }), bagM = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: 0.2, transparent: true, opacity: 0.75 });
  const padG = new THREE.CylinderGeometry(0.026, 0.026, 0.014, 10), clipG = new THREE.BoxGeometry(0.035, 0.03, 0.06), cuffG = new THREE.CylinderGeometry(0.068, 0.068, 0.15, 14, 1, true);
  // monitörizasyon: göğüste EKG elektrotları + kablolar, parmakta pulsoksimetre, kolda tansiyon manşonu, serum askısından damar yolu hattı
  function monitorKit(b, pt, bedTop) {
    const kit = new THREE.Group(); b.add(kit);
    b.updateMatrixWorld(true); pt.root.updateMatrixWorld(true);
    const bp = (n, fb) => { const o = pt.bone && pt.bone(n); return o ? b.worldToLocal(o.getWorldPosition(new THREE.Vector3())) : fb.clone(); };
    const up = bedTop + 0.12;
    const neck = bp('neck', new THREE.Vector3(0, up, 0.6)), tL = bp('thigh.L', new THREE.Vector3(0.1, up, -0.05)), tR = bp('thigh.R', new THREE.Vector3(-0.1, up, -0.05));
    const pel = tL.clone().add(tR).multiplyScalar(0.5), chest = neck.clone().lerp(pel, 0.32);
    chest.y = Math.max(chest.y, up) + 0.15;
    const arms = ['L', 'R'].map((s) => ({ u: bp('upperarm.' + s, new THREE.Vector3(s === 'L' ? -0.2 : 0.2, up, 0.45)), f: bp('forearm.' + s, new THREE.Vector3(s === 'L' ? -0.24 : 0.24, up, 0.2)), h: bp('hand.' + s, new THREE.Vector3(s === 'L' ? -0.26 : 0.26, up, -0.05)) }));
    arms.sort((a, c) => c.h.x - a.h.x);
    const mon = arms[0], iv = arms[1], monP = new THREE.Vector3(0.85, 1.22, 0.95), axis = neck.clone().sub(pel).setY(0).normalize(), lat = new THREE.Vector3(axis.z, 0, -axis.x);
    const hub = chest.clone().addScaledVector(lat, 0.24).setY(chest.y + 0.02);
    for (const [a, l] of [[0.1, 0.1], [0.1, -0.1], [-0.1, 0.1], [-0.1, -0.1], [0.02, 0.03]]) {
      const e = chest.clone().addScaledVector(axis, a).addScaledVector(lat, l); const pd = new THREE.Mesh(padG, padM); pd.position.copy(e); kit.add(pd);
      kit.add(tube([e, e.clone().lerp(hub, 0.5).setY(e.y + 0.04), hub], 0.004, cableM));
    }
    kit.add(tube([hub, hub.clone().lerp(monP, 0.3).setY(hub.y - 0.05), hub.clone().lerp(monP, 0.7).setY(0.95), monP], 0.007, cableM));
    const fd = mon.h.clone().sub(mon.f).normalize(), clip = new THREE.Mesh(clipG, clipM); clip.position.copy(mon.h).addScaledVector(fd, 0.11); clip.position.y += 0.01;
    clip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), fd); kit.add(clip);
    kit.add(tube([clip.position.clone(), clip.position.clone().add(new THREE.Vector3(0.12, 0.02, 0.1)), monP.clone().setY(0.9), monP], 0.004, cableM));
    const cuffP = mon.u.clone().lerp(mon.f, 0.5), cuff = new THREE.Mesh(cuffG, cuffM); cuff.position.copy(cuffP); cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mon.f.clone().sub(mon.u).normalize()); kit.add(cuff);
    kit.add(tube([cuffP.clone().setY(cuffP.y + 0.06), cuffP.clone().add(new THREE.Vector3(0.15, 0.25, 0.1)), monP], 0.005, cableM));
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.05), bagM); bag.position.set(-0.95, 1.78, 0.9); kit.add(bag);
    const site = iv.f.clone().lerp(iv.h, 0.75); site.y += 0.04; const tape = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.05), padM); tape.position.copy(site); kit.add(tape);
    kit.add(tube([new THREE.Vector3(-0.95, 1.65, 0.9), new THREE.Vector3(-0.9, 1.2, 0.7), site.clone().add(new THREE.Vector3(-0.2, 0.25, 0.1)), site], 0.005, ivM));
    kit.visible = false; return kit;
  }
  const scrFrame = new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.5, metalness: 0.4 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0x67b3c6, roughness: 0.85, side: THREE.DoubleSide, transparent: true, opacity: 0.94 });
  const hwG = { rail: new THREE.BoxGeometry(1.7, 0.16, 0.06), port: new THREE.CylinderGeometry(0.025, 0.025, 0.04, 12), flow: new THREE.CylinderGeometry(0.03, 0.03, 0.16, 12),
    can: new THREE.CylinderGeometry(0.07, 0.065, 0.22, 16), glove: new THREE.BoxGeometry(0.26, 0.13, 0.1), gel: new THREE.BoxGeometry(0.1, 0.22, 0.09), sharps: new THREE.BoxGeometry(0.26, 0.3, 0.18) };
  const hwM = { rail: new THREE.MeshStandardMaterial({ color: 0xd8dde2, roughness: 0.4, metalness: 0.3 }), o2: new THREE.MeshStandardMaterial({ color: 0x2fa84f }), air: new THREE.MeshStandardMaterial({ color: 0x222831 }),
    vac: new THREE.MeshStandardMaterial({ color: 0xf2d22e }), flow: new THREE.MeshPhysicalMaterial({ color: 0xbfe8c8, roughness: 0.1, transmission: 0.5, transparent: true, opacity: 0.8 }),
    can: new THREE.MeshPhysicalMaterial({ color: 0xe8f2f6, roughness: 0.15, transmission: 0.6, transparent: true, opacity: 0.7 }), glove: new THREE.MeshStandardMaterial({ color: 0x3f6fd8, roughness: 0.7 }),
    gel: new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.5 }), sharps: new THREE.MeshStandardMaterial({ color: 0xf2c418, roughness: 0.6 }) };
  for (let i = 0; i < 8; i++) {
    const x = 44.5 + i * 6.1, z = z0 + 2.2;
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = Math.PI; g.add(b);
    let bedTop = 0.62;
    if (G.assets.bed) { const m = G.assets.bed.scene.clone(true); norm(m, 2.1); b.add(m); bedTop = bedTopOf(m); }
    else { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 2.1), new THREE.MeshStandardMaterial({ color: 0xffffff })); m.position.y = 0.3; b.add(m); }
    if (G.assets.monitor) { const m = G.assets.monitor.scene.clone(true); norm(m, 0, 0.5); m.position.set(0.95, 1.25, 1.0); m.rotation.y = Math.PI; b.add(m); }
    if (G.assets.iv) { const m = G.assets.iv.scene.clone(true); norm(m, 0, 2.0); m.position.set(-0.95, 0, 0.9); b.add(m); }
    if (i < 7) { const c = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.5), curtainMat); c.rotation.y = Math.PI / 2; c.position.set(x + 3.05, 1.45, z + 1.4); g.add(c);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 4.3), metal); rail.position.set(x + 3.05, 2.75, z + 1.4); g.add(rail);
      W.addBox(x + 3.0, x + 3.1, z - 0.6, z + 3.4, 2.5, 0, 'int'); }
    const alarm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.05, 0.05), toneMapped: false })); alarm.position.set(-1.05, 2.55, 1.6); b.add(alarm);   // alarm lambası levhanın yanında, yazının önünde değil
    const pt = humanModel('ped', { skin: [0xf1c7a5, 0xc58c62, 0xe0ac86][i % 3], shirt: 0x8fb7d8, pants: 0x8fb7d8, shoes: 0xdddddd, hair: 0x333333 });
    // yatan hasta: ayaklar yatağın ayak ucunda, baş monitör tarafında (yatak grubunun +z'si), sırtüstü
    const lie = new THREE.Group(); lie.rotation.y = Math.PI; b.add(lie);
    pt.pose('Idle', 0); pt.root.rotation.set(-Math.PI / 2, 0, 0); pt.root.position.set(0, bedTop + 0.12, 0.92); lie.add(pt.root);
    W.addBox(x - 0.6, x + 0.6, z - 1.1, z + 1.1, 1.0, 0, 'int');
    const monTex = canvasTex(256, 160, () => {});
    const scrMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: monTex, roughness: 0.35 });
    const scrM = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.69), scrMat); scrM.position.set(x, 2.15, z0 + 0.16); g.add(scrM);
    const scrB = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.8, 0.08), scrFrame); scrB.position.set(x, 2.15, z0 + 0.1); g.add(scrB);
    i === 0 ? sign('YATAK 1 · RESÜSİTASYON', '#ff2040', x, 2.88, z0 + 0.16, 3.4, 0.48) : sign(`YATAK ${i + 1}`, '#ff2040', x, 2.88, z0 + 0.16, 1.7, 0.48);   // yatak numarası (monitörün üstünde)
    const kit = monitorKit(b, pt, bedTop);
    const ceilTex = canvasTex(256, 160, () => {});
    const ceilScr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: ceilTex, roughness: 0.35 }));
    ceilScr.position.set(x + 0.6, ceil - 0.83, z0 + 1.013); g.add(ceilScr);
    // baş duvarı: medikal gaz paneli (O₂ / hava / vakum), aspiratör kavanozu, O₂ debimetresi, eldiven kutusu, el antiseptiği, kesici-delici atık kutusu
    { const wz = z0 + 0.06;
      const rail = new THREE.Mesh(hwG.rail, hwM.rail); rail.position.set(x, 1.48, wz); g.add(rail);
      for (const [dx, m] of [[-0.35, hwM.o2], [-0.15, hwM.air], [0.05, hwM.vac], [0.25, hwM.o2]]) { const o = new THREE.Mesh(hwG.port, m); o.rotation.x = Math.PI / 2; o.position.set(x + dx, 1.48, wz + 0.05); g.add(o); }
      const fl = new THREE.Mesh(hwG.flow, hwM.flow); fl.position.set(x + 0.62, 1.36, wz + 0.07); g.add(fl);
      const can = new THREE.Mesh(hwG.can, hwM.can); can.position.set(x - 0.68, 1.3, wz + 0.09); g.add(can);
      const glove = new THREE.Mesh(hwG.glove, hwM.glove); glove.position.set(x + 1.35, 1.55, wz + 0.05); g.add(glove);
      const gel = new THREE.Mesh(hwG.gel, hwM.gel); gel.position.set(x - 1.35, 1.25, wz + 0.05); g.add(gel);
      const sh = new THREE.Mesh(hwG.sharps, hwM.sharps); sh.position.set(x + 2.35, 1.05, wz + 0.1); g.add(sh); }
    beds.push({ group: b, alarm, patient: pt, world: new THREE.Vector3(x, 0, z + 2.0), state: 'ok', screen: scrMat, monTex, ceilTex, kit, flash: false, monT: Math.random() * 0.1 });
  }

  // ---------- dolgu: sedyeler, tekerlekli sandalyeler, otomatlar, güvenlik ----------
  const sheet = new THREE.MeshStandardMaterial({ color: 0xeef3f6, roughness: 0.8 }), frameM = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0.8, roughness: 0.35 }), blk = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6 });
  const stretchers = [];
  for (const [x, z, ry, occ] of [[60, -41.6, Math.PI / 2, true], [66, -41.6, Math.PI / 2, false], [72, -41.6, Math.PI / 2, true], [82, -56, 0, true], [-44, -64.5, Math.PI / 2, false]]) {
    const st = new THREE.Group(); st.position.set(x, 0, z); st.rotation.y = ry; g.add(st);
    const mat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 2.0), sheet); mat.position.y = 0.82; st.add(mat);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 2.05), frameM); fr.position.y = 0.74; st.add(fr);
    for (const sx of [-0.3, 0.3]) for (const sz of [-0.9, 0.9]) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), frameM); lg.position.set(sx, 0.43, sz); st.add(lg); const wh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), blk); wh.position.set(sx, 0.07, sz); st.add(wh); }
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.35), sheet); pil.position.set(0, 0.93, -0.75); st.add(pil);
    if (occ) { const pt = humanModel('ped', { skin: 0xe0ac86, shirt: 0x8fb7d8, pants: 0x8fb7d8, shoes: 0xdddddd, hair: 0x2b1a10 }); pt.pose('Idle', 0); pt.root.rotation.set(-Math.PI / 2, 0, 0); pt.root.position.set(0, 0.94, 0.92); const lieG = new THREE.Group(); lieG.rotation.y = Math.PI; lieG.add(pt.root); st.add(lieG); st.userData.lie = lieG; st.userData.pt = pt; }
    const hw = ry ? 1.05 : 0.4, hd = ry ? 0.4 : 1.05; const box = W.addBox(x - hw, x + hw, z - hd, z + hd, 1.0, 0, 'int');
    stretchers.push({ st, x, z, ry, occ, box });
  }
  for (const [x, z, ry] of [[-38, -34.6, 0], [-36.8, -34.6, 0], [30, -66, Math.PI], [46, -36, 0.4]]) {   // tekerlekli sandalye
    const wc = new THREE.Group(); wc.position.set(x, 0, z); wc.rotation.y = ry; g.add(wc);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), blk); seat.position.y = 0.5; wc.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.45, 0.04), blk); back.position.set(0, 0.75, -0.22); wc.add(back);
    for (const sx of [-0.28, 0.28]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 6, 20), frameM); w.rotation.y = Math.PI / 2; w.position.set(sx, 0.3, -0.05); wc.add(w); }
    W.addBox(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 1.0, 0, 'int');
  }
  const vendT = (title, col) => canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#2a2e33'; c.fillRect(0, 0, w, h); c.fillStyle = col; c.fillRect(0, 0, w, 36); c.fillStyle = '#fff'; c.font = '700 18px Arial'; c.fillText(title, 10, 25); for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) { c.fillStyle = `hsl(${(r * 60 + k * 23) % 360},70%,55%)`; c.fillRect(12 + k * 27, 44 + r * 32, 20, 22); } c.fillStyle = col; c.fillRect(0, h - 8, w, 8); });
  [['İÇECEK', '#1d4f91', -50], ['ATIŞTIR', '#c0141f', -48.8], ['KAHVE', '#6b4226', -47.6]].forEach(([t, col, x]) => {
    const vm = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.9, 0.8), [blk, blk, blk, blk, new THREE.MeshBasicMaterial({ map: vendT(t, col), toneMapped: false, color: new THREE.Color(0.9, 0.9, 0.9) }), blk]);
    vm.position.set(x, 0.95, z0 + 0.6); g.add(vm); W.addBox(x - 0.5, x + 0.5, z0 + 0.2, z0 + 1.0, 1.9, 0, 'int');
  });
  const guard = humanModel('ped', { skin: 0xc58c62, shirt: 0x14161c, pants: 0x14161c, shoes: 0x0a0a0a, hair: 0x111111 }); guard.root.position.set(-27.5, 0, z1 - 2.2); guard.root.rotation.y = Math.PI; g.add(guard.root); guard.play('Idle', 0);
  const guard2 = humanModel('ped', { skin: 0xe0ac86, shirt: 0x14161c, pants: 0x14161c, shoes: 0x0a0a0a, hair: 0x2b1a10 }); guard2.root.position.set(70.6, 0, z1 - 2.4); guard2.root.rotation.y = Math.PI; g.add(guard2.root); guard2.play('Idle', 0);

  // ---------- otomatik sürgülü kapılar ----------
  const doors = [];
  for (const [a, b] of doorsX) {
    const w = (b - a) / 2, cx = (a + b) / 2;
    const L = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, 0.06), glassMat), R = L.clone();
    const fr = new THREE.Mesh(new THREE.BoxGeometry(b - a + 0.3, 0.2, 0.3), metal); fr.position.set(cx, 3.45, z1 - 0.2); g.add(fr);
    L.position.set(cx - w / 2, 1.7, z1 - 0.2); R.position.set(cx + w / 2, 1.7, z1 - 0.2); g.add(L, R);
    doors.push({ L, R, cx, w, open: 0, z: z1 - 0.2 });
  }

  const detail = hospitalDetail(G, g, HOSP, ACIL_X, { floor: floorMat, ceil: ceilMat });

  // ---------- ışıklar (sabit sayıda; uzaktayken şiddet 0 → shader yeniden derlenmez) ----------
  const lights = [];
  for (const [x, z] of [[-30, -48], [6, -50], [52, -48], [78, -48], [-50, -60], [24, -40], [64, -62], [88, -38]]) {
    const l = new THREE.PointLight(0xfff6ea, 0, 32, 1.7); l.position.set(x, ceil - 0.6, z); g.add(l); lights.push(l);
  }

  // ---------- insanlar ----------
  const npcs = [], sitters = [];
  let guardsRef = null;
  const nurse = humanModel('ped', { skin: 0xe0ac86, shirt: 0x7a3db8, pants: 0x7a3db8, shoes: 0xffffff, hair: 0x2b1a10 });
  nurse.root.position.set(65, 0, -54.5); g.add(nurse.root); nurse.play('Idle', 0); npcs.push(nurse); npcs.push(guard, guard2);
  const recep = humanModel('ped', { skin: 0xf1c7a5, shirt: 0x19a0b8, pants: 0x1a2a33, shoes: 0x222222, hair: 0x5a3a1a });
  recep.root.position.set(-30, 0, -47.4); g.add(recep.root); recep.play('Idle', 0); npcs.push(recep);
  const triage = humanModel('doctor'); triage.root.position.set(52, 0, -39.2); g.add(triage.root); triage.play('Idle', 0); npcs.push(triage);
  const used = new Set();
  for (let k = 0; k < 22; k++) {
    let si = (k * 7 + 3) % seats.length; while (used.has(si)) si = (si + 1) % seats.length; used.add(si);
    const [sx, sz] = seats[si];
    const h = humanModel('ped'); h.root.position.set(sx, 0, sz + 0.05); h.root.rotation.y = Math.PI; g.add(h.root);
    seatHuman(h, sx, 0.5, sz, Math.PI); seatedArms(h);
    sitters.push({ h, world: new THREE.Vector3(sx, 0, sz - 1.1) });
  }
  const walkers = []; G.__walkers = walkers;   // hata ayıklama
  const SCRUB = [{ skin: 0xe0ac86, shirt: 0x2a6fb0, pants: 0x2a6fb0, shoes: 0xffffff, hair: 0x1a1a1a }, { skin: 0xf1c7a5, shirt: 0x7a3db8, pants: 0x7a3db8, shoes: 0xffffff, hair: 0x5a3a1a },
    { skin: 0xc58c62, shirt: 0x8fb7d8, pants: 0x8fb7d8, shoes: 0xdddddd, hair: 0x222222 }, { skin: 0xe0ac86, shirt: 0x1d2430, pants: 0x1d2430, shoes: 0x111111, hair: 0x111111 }];
  for (const [ax, az, bx, bz, kind, col] of [[-20, -50, 30, -50, 'doctor'], [44, -45, 86, -45, 'ped', 0], [-50, -36, 30, -36, 'ped'], [48, -48, 84, -48, 'ped', 1], [40, -60, 90, -60, 'doctor'],
    [-40, -42.4, -10, -42.4, 'ped', 2], [0, -60, 34, -60, 'ped'], [70, -36.6, 87, -36.6, 'ped', 1], [-52, -50, -52, -64, 'ped', 3], [22.5, -47.2, 22.5, -62, 'ped', 0]]) {
    const h = humanModel(kind, col != null ? SCRUB[col] : null); h.root.position.set(ax, 0, az); g.add(h.root); h.play('Walk', 0);
    walkers.push({ h, a: new THREE.Vector3(ax, 0, az), b: new THREE.Vector3(bx, 0, bz), t: Math.random(), dir: 1, staff: kind === 'doctor' || col != null }); npcs.push(h);
  }
  // her yürüyenin bir işi var: uçtaki istasyonda (yatak başı / banko / bekleme) 10-25 sn dosya yazar, hastayı inceler
  // ya da (ziyaretçi) telefonuna bakar; sonra öbür istasyona gider. Sürekli boş gidip gelme yok.
  const boardG = new THREE.BoxGeometry(0.24, 0.015, 0.32), boardM = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.8 });
  const paperM = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.9 }), phoneM = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.4 });
  const wv = new THREE.Vector3(), wv2 = new THREE.Vector3(), wfw = new THREE.Vector3(), wsd = new THREE.Vector3(), wpl = new THREE.Vector3(), wpr = new THREE.Vector3();
  for (const w of walkers) {
    w.state = 'work'; w.workT = 3 + Math.random() * 12; w.t = Math.random() < 0.5 ? 0 : 1; w.dir = w.t ? -1 : 1; w.h.root.position.copy(w.t ? w.b : w.a);
    const prop = new THREE.Group();
    if (w.staff) { prop.add(new THREE.Mesh(boardG, boardM)); const pa = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.004, 0.27), paperM); pa.position.y = 0.01; prop.add(pa); }
    else prop.add(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.009, 0.15), phoneM));
    g.add(prop); prop.visible = false; w.prop = prop;
    const b = (n) => w.h.bone && w.h.bone(n);
    w.rig = { uL: b('upperarm.L'), fL: b('forearm.L'), hL: b('hand.L'), uR: b('upperarm.R'), fR: b('forearm.R'), hR: b('hand.R'), neck: b('neck'), head: b('head') };
    if (!w.rig.uL || !w.rig.hR || !w.rig.neck) w.rig = null;
    w.h.post = () => {
      const r = w.rig, k = w.busyK || 0; if (!r || k < 0.02 || w.dead) { w.prop.visible = false; return; }
      w.h.root.updateMatrixWorld(true);
      const ry = w.h.root.rotation.y; wfw.set(Math.sin(ry), 0, Math.cos(ry)); wsd.set(Math.cos(ry), 0, -Math.sin(ry));
      r.neck.getWorldPosition(wv); const tt = G.t * (w.staff ? 1 : 0.6) + w.ph;
      // pano/telefon göğüs önünde, sol elde; sağ el kalemle yazar ya da ekrana dokunur
      wv2.copy(wv).addScaledVector(wfw, 0.3).addScaledVector(wsd, 0.02); wv2.y -= w.staff ? 0.36 : 0.3;
      w.prop.position.copy(wv2); w.prop.rotation.set(-0.75, ry, 0, 'YXZ'); w.prop.visible = k > 0.6;
      wpl.set(0, -0.6, 0).addScaledVector(wsd, 0.7).addScaledVector(wfw, -0.4); wpr.set(0, -0.6, 0).addScaledVector(wsd, -0.7).addScaledVector(wfw, -0.4);
      r.hL.getWorldPosition(wv); wv.lerp(wv2.clone().addScaledVector(wsd, 0.07).addScaledVector(wfw, -0.03), k); solveArm(r.uL, r.fL, r.hL, wv, wpl);
      const wr = wv2.clone().addScaledVector(wsd, -0.05 + 0.05 * Math.sin(tt * 2.3)).addScaledVector(wfw, 0.03 * Math.sin(tt * 3.1)); wr.y += 0.03;
      r.hR.getWorldPosition(wv); wv.lerp(wr, k); solveArm(r.uR, r.fR, r.hR, wv, wpr);
      // yatak başında: ara ara hastaya bakar
      if (r.head) r.head.rotateX((0.38 - (w.look ? 0.32 * Math.max(0, Math.sin(tt * 0.7)) : 0)) * k);
    };
    w.ph = Math.random() * 10;
  }
  const workFace = (w) => {   // istasyondaki iş yönü: en yakın yatak, yoksa en yakın oturan/banko, yoksa yol yönüne dik
    const c = w.h.root.position; let best = null, bd = 4.5;
    for (const b of beds) { const d = c.distanceTo(b.group.position); if (d < bd) { bd = d; best = b.group.position; } }
    w.look = !!best;
    if (!best) { bd = 3.5; for (const st of sitters) { const q = st.world; const d = c.distanceTo(q); if (d < bd) { bd = d; best = q; } } }
    if (best) return Math.atan2(best.x - c.x, best.z - c.z);
    return Math.atan2(w.b.x - w.a.x, w.b.z - w.a.z) + Math.PI / 2;
  };

  // oyuncu bu kişilerin içinden geçemesin
  G.staticNPCs = (G.staticNPCs || []).concat([nurse, recep, triage, guard, guard2].map((h) => ({ p: h.root.position, r: 0.32 })),
    walkers.map((w) => ({ p: w.h.root.position, r: 0.32 })), sitters.map((s) => ({ p: s.world.clone().setZ(s.world.z + 1.1), r: 0.4 })));
  // hastane personeli de vurulabilir: kanar, sendeler, yere yığılır; hastanede silah = ağır suç
  const statics = G.staticNPCs;
  // hastanede silah sesi: koridordakiler tehlikeden uzağa koşar, oturanlar çığlık atar
  G.hospPanic = (pos) => {
    for (const w of walkers) {
      if (w.dead) continue;
      const c = w.h.root.position; if (c.distanceTo(pos) > 45) continue;
      const fwd = (w.b.x - w.a.x) * w.dir * (c.x - pos.x) + (w.b.z - w.a.z) * w.dir * (c.z - pos.z);
      if (fwd < 0) w.dir *= -1;                     // tehlikeye doğru yürüyorsa dön
      w.panic = 8 + Math.random() * 6;
    }
    if (G.audio.scream) for (let k = 0; k < 2; k++) { const s = sitters[(Math.random() * sitters.length) | 0]; if (s) G.audio.scream(s.world); }
  };
  G.hospNPCs = [...npcs, ...sitters.map((s) => s.h)].map((h) => ({ h, hp: 45, down: false, fall: 0, fd: 1 }));
  const life = hospitalLife(G, g, { seatHuman, ACIL_X, HOSP, sign });
  let waitT = 0;
  G.hospHit = (nh, r, d, w) => {
    const dmg = w.dmg * (r.part === 'head' ? 3 : r.part === 'torso' ? 1.2 : 0.8);
    nh.hp -= dmg; G.gore.spray(r.point, d, r.part === 'head' ? 1.2 : 0.7); G.audio.flesh && G.audio.flesh(r.point); G.audio.hurt(r.point, 0.6);
    G.scare(r.point, 30); G.crime(nh.hp <= 0 ? 3 : 2, 'hastanede silahlı saldırı');
    if (nh.hp <= 0 && !nh.down) {
      nh.down = true; nh.fd = (Math.sin(nh.h.root.rotation.y) * d.x + Math.cos(nh.h.root.rotation.y) * d.z) < 0 ? 1 : -1;
      nh.h.root.rotation.order = 'YXZ'; nh.baseY = nh.h.root.position.y; nh.h.play('Idle', 0.1); const wk = walkers.find((w) => w.h === nh.h); if (wk) wk.dead = true;
      for (const sn of statics) if (sn.p === nh.h.root.position) sn.r = 0;
      G.gore.splat(nh.h.root.position.x + d.x * 0.6, nh.h.root.position.z + d.z * 0.6, 0.9);
      G.hud.toast('MARVARD ACİL', 'Kod Beyaz! Hastanede silahlı saldırı — güvenlik ve polis yolda.', 'bad');
    }
  };
  G.scene.add(g);
  const inBox = (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 - 0.1 && p.y < ceil;
  const tmp = new THREE.Vector3();
  return {
    group: g, beds, nurse, bounds: HOSP, waiting: sitters, stretchers,
    spawn: new THREE.Vector3(65, 0, -45), spawnYaw: 0,
    contains: inBox,
    inAcil: (p) => inBox(p) && p.x > ACIL_X,
    update(dt, t, cam) {
      const P = G.player, pp = P.vehicle ? P.vehicle.pos : P.pos;
      const dCam = Math.hypot(cam.x - (x0 + x1) / 2, cam.z - (z0 + z1) / 2);
      const k = Math.max(0, Math.min(1, (150 - dCam) / 40));
      for (const l of lights) l.intensity = 50 * k;
      detail.light(k); wallMat.emissiveIntensity = wallAcil.emissiveIntensity = 0.4 + 0.5 * k; ceilMat.emissiveIntensity = 0.5 + 0.6 * k;
      for (const b of beds) {
        const on = b.state === 'arrest' && Math.floor(t * 3) % 2 === 0;
        const fl = b.flash && Math.floor(t * 2) % 2 === 0;
        b.alarm.material.color.setRGB(on || fl ? 5 : b.state === 'saved' ? 0.1 : 0.25, b.state === 'saved' ? 2.5 : 0.05, 0.05);
        b.kit.visible = b.patient.root.visible;
        if (dCam < 70 && (b.monT -= dt) <= 0) { b.monT = 0.08; const cv = b.monTex.image; drawMon(cv.getContext('2d'), cv.width, cv.height, b, t); b.monTex.needsUpdate = true;
          const cc = b.ceilTex.image; drawCeil(cc.getContext('2d'), cc.width, cc.height, b, t, beds.indexOf(b) + 1); b.ceilTex.needsUpdate = true; }
      }
      for (const d of doors) {
        let want = 0;
        const check = (p) => { if (Math.abs(p.x - d.cx) < d.w + 1.5 && Math.abs(p.z - d.z) < 4.5) want = 1; };
        check(pp); for (const w of walkers) check(w.h.root.position);
        for (const v of G.vehicles) if (Math.abs(v.pos.z - d.z) < 6) check(v.pos);
        if (want && d.open < 0.05 && P.pos.distanceTo(new THREE.Vector3(d.cx, 0, d.z)) < 8) G.audio.chime && false;
        d.open += (want - d.open) * Math.min(1, dt * 5);
        d.L.position.x = d.cx - d.w / 2 - d.open * d.w * 0.95; d.R.position.x = d.cx + d.w / 2 + d.open * d.w * 0.95;
      }
      life.update(dt, t, cam, dCam);
      if (dCam > 140) return;
      for (let i = 0; i < 2; i++) {
        const s = i * 2.7, n = Math.sin(t * 0.9 + s) * Math.sin(t * 0.23 + s * 1.7);
        const v = n > 0.78 ? (Math.sin(t * 47 + s * 9) > 0.1 ? 1 : 0.25) : 0.97 + 0.03 * Math.sin(t * 90 + s);
        flickMats[i].color.setRGB(1.75 * v, 1.8 * v, 1.85 * v);
      }
      for (let k = 0; k < 4; k++) { ecgMats[k].map.offset.x = (t * (0.18 + k * 0.03)) % 1; }
      ecgMats[3].color.setScalar(Math.floor(t * 1.6) % 2 ? 1.0 : 1.5);
      waitT += dt; if (waitT > 25) { waitT = 0; waitInfo.min = Math.max(18, Math.min(75, waitInfo.min + ((Math.random() * 9) | 0) - 4)); waitInfo.sari = 6 + ((Math.random() * 10) | 0); waitInfo.yesil = 20 + ((Math.random() * 18) | 0); drawWait(waitTex.image.getContext('2d'), 512, 272); waitTex.needsUpdate = true; }
      for (const nh of G.hospNPCs) if (nh.down && nh.fall < 1) { nh.fall = Math.min(1, nh.fall + dt * 2.2); const k = nh.fall * nh.fall; nh.h.root.rotation.x = nh.fd * k * Math.PI / 2; nh.h.root.position.y = nh.baseY + 0.18 * k; }
      for (const w of walkers) {
        if (w.dead) continue;
        // oyuncuyu sürüklemesin: önündeyse yana çekilip yavaşla, çok yakınsa bekle
        const L = w.a.distanceTo(w.b), ux = (w.b.x - w.a.x) / L * w.dir, uz = (w.b.z - w.a.z) / L * w.dir;
        const cur = w.h.root.position, ox = P.pos.x - cur.x, oz = P.pos.z - cur.z;
        const ahead = ox * ux + oz * uz, lat = ox * -uz + oz * ux;          // lat>0: oyuncu sağımızda
        const blocking = !P.vehicle && ahead > -0.3 && ahead < 2.2 && Math.abs(lat) < 1.2;
        w.off = w.off || 0;
        const wantOff = blocking ? -Math.sign(lat || 1) * 0.85 : 0;
        w.off += (wantOff - w.off) * Math.min(1, dt * 4);
        if (w.panic > 0) w.panic -= dt;
        w.busyK = (w.busyK || 0) + (((w.state === 'work' && !(w.panic > 0)) ? 1 : 0) - (w.busyK || 0)) * Math.min(1, dt * 3);
        if (w.state === 'work' && !(w.panic > 0)) {
          if (w.face == null) w.face = workFace(w);
          const ry = w.h.root.rotation.y, da = Math.atan2(Math.sin(w.face - ry), Math.cos(w.face - ry));
          w.h.root.rotation.y = ry + da * Math.min(1, dt * 3);
          if (w.h.play) w.h.play('Idle', 0.35);
          w.workT -= dt; if (w.workT <= 0) { w.state = 'walk'; w.face = null; }
          continue;
        }
        if (w.state === 'work') { w.state = 'walk'; w.face = null; }
        const pace = w.panic > 0 ? 3.4 : blocking && Math.hypot(ox, oz) < 1.1 && Math.abs(w.off) < 0.6 ? 0 : blocking ? 0.6 : 1;
        w.t += w.dir * dt * 1.35 * pace / L;
        if (w.t > 1 || w.t < 0) { w.dir *= -1; w.t = Math.max(0, Math.min(1, w.t)); if (!(w.panic > 0)) { w.state = 'work'; w.workT = 10 + Math.random() * 15; } }
        tmp.lerpVectors(w.a, w.b, w.t); tmp.x += -uz * w.off; tmp.z += ux * w.off;
        w.h.root.position.copy(tmp);
        if (w.h.play) w.h.play(pace === 0 ? 'Idle' : pace > 2 ? 'Run' : 'Walk', 0.25);
        w.h.root.rotation.y = Math.atan2((w.b.x - w.a.x) * w.dir, (w.b.z - w.a.z) * w.dir);
      }
      if (dCam < 80) for (const h of npcs) if (h.model.visible !== false) h.update(dt);
      nurse.root.rotation.y = Math.atan2(pp.x - nurse.root.position.x, pp.z - nurse.root.position.z) * 0.5;
    },
  };
}

// oturan insanı koltuğa oturt: Sit pozunda kalça kemiğini ölç, oturak noktasına hizala
export function seatHuman(h, x, seatY, z, rotY) {
  h.root.rotation.y = rotY;
  if (!h.has('Sit')) { h.root.position.set(x, 0, z); h.pose('Idle'); return; }
  h.pose('Sit', 0.5); h.root.position.set(0, 0, 0); h.root.updateMatrixWorld(true);
  const hp = h.hips();
  if (!hp) { h.root.position.set(x, -0.45, z); return; }
  const o = hp.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  // kalça kemiği oturak yüzeyinin ~10 cm üstünde
  h.root.position.set(x - o.x, seatY + 0.1 - hp.y, z - o.z + 0.12 * Math.cos(rotY) * 0);
}
function bedTopOf(m) {
  // yatağın ortasına yukarıdan ışın at: ilk çarpılan yüzey şilte
  m.updateMatrixWorld(true);
  const wp = new THREE.Vector3(); m.parent.getWorldPosition(wp);
  const rc = new THREE.Raycaster(new THREE.Vector3(wp.x, wp.y + 4, wp.z), new THREE.Vector3(0, -1, 0), 0, 8);
  let best = null;
  for (const dz of [-0.3, 0, 0.3]) { rc.ray.origin.set(wp.x, wp.y + 4, wp.z + dz); const hit = rc.intersectObject(m, true)[0]; if (hit) best = best === null ? hit.point.y : Math.min(best, hit.point.y); }
  return best === null ? 0.62 : Math.min(1.0, Math.max(0.35, best - wp.y));
}
function ecgTex(k) {
  return canvasTex(256, 144, (c, w, h) => {
    c.fillStyle = '#020a08'; c.fillRect(0, 0, w, h); c.strokeStyle = ['#3bff7a', '#ffd84a', '#19f0ff', '#ff2b6a'][k]; c.lineWidth = 3; c.beginPath();
    const hr = [82, 96, 68, 110][k]; for (let x = 0; x < w; x++) { const y = 72 - ecgWave(x / 96 + k * 0.37, hr) * 44; x ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke(); c.fillStyle = c.strokeStyle; c.font = '700 28px Arial'; c.fillText(['HR 82', 'SpO2 97', 'BP 118/76', 'RR 16'][k], 10, 130);
  });
}

/* ===================== DÜKKÂNLAR ===================== */
export const SHOP_TYPES = {
  eczane: { name: 'ECZANE', color: '#c0141f', item: 'İlk yardım kiti', price: 60, desc: 'Can %100' },
  doner:  { name: 'DÖNERCİ HASAN USTA', color: '#e0a030', item: 'Dürüm döner + ayran', price: 25, desc: 'Can +40' },
  nalbur: { name: 'AV & SİLAH BAYİİ', color: '#1f3a5f', item: 'Silah / cephane', price: 60, desc: '1–4 tuşlarıyla seç', gun: true },
  zirh:   { name: 'YELEK', color: '#5a6470', item: 'Kevlar yelek', price: 120, desc: 'Zırh %100' },
  kahve:  { name: 'NÖBET KAHVESİ', color: '#c58a3a', item: 'Üçlü espresso', price: 15, desc: 'Can +20' },
};
export function buildShops(G) {
  const W = G.world, g = new THREE.Group(); g.name = 'shops';
  const out = [];
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c6, roughness: 0.8, emissive: 0x1a1612 });
  const floorTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5d4b3c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3b2f25'; c.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } }, { repeat: [4, 3] });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.4, emissive: 0x0c0806 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.35, metalness: 0.3, emissive: 0x08090a });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xb0e0ff, roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
  const panel = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.25, 1.1) });
  const productGeo = new THREE.BoxGeometry(0.22, 0.3, 0.2);
  for (const s of W.shops || []) {
    const T = SHOP_TYPES[s.kind];
    const { x0, x1, z0, z1, h } = s, cx = (x0 + x1) / 2, sg = new THREE.Group(); g.add(sg);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; sg.add(m); return m; };
    const B = (a, b, c0, c1, y0, hh, mat, col = true) => { add(new THREE.BoxGeometry(b - a, hh, c1 - c0), mat, (a + b) / 2, y0 + hh / 2, (c0 + c1) / 2); if (col) W.addBox(a, b, c0, c1, hh, y0, 'shop'); };
    add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), floorMat, cx, 0.03, (z0 + z1) / 2);
    add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(Math.PI / 2), wallMat, cx, h - 0.01, (z0 + z1) / 2);
    B(x0, x1, z0, z0 + 0.25, 0, h, wallMat); B(x0, x0 + 0.25, z0, z1, 0, h, wallMat); B(x1 - 0.25, x1, z0, z1, 0, h, wallMat);
    const dw = 1.4;
    for (const [a, b] of [[x0, cx - dw], [cx + dw, x1]]) { B(a, b, z1 - 0.2, z1, 0, 0.8, counterMat); B(a, b, z1 - 0.2, z1, 3.2, h - 3.2, wallMat);
      const gm = add(new THREE.PlaneGeometry(b - a, 2.4), glassMat, (a + b) / 2, 2.0, z1 - 0.1); W.addBox(a, b, z1 - 0.2, z1, 2.4, 0.8, 'glass').mesh = gm; }
    B(cx - dw, cx + dw, z1 - 0.2, z1, 3.2, h - 3.2, wallMat);
    B(cx - 2.5, cx + 2.5, z0 + 2.2, z0 + 3.1, 0, 1.05, counterMat);
    const strip = new THREE.MeshStandardMaterial({ color: new THREE.Color(T.color), roughness: 0.5 });
    add(new THREE.BoxGeometry(5, 0.05, 0.05), strip, cx, 1.06, z0 + 3.12);
    const prodMat = new THREE.MeshStandardMaterial({ roughness: 0.5 });
    const im = new THREE.InstancedMesh(productGeo, prodMat, 400); let n = 0; const m4 = new THREE.Matrix4(), c = new THREE.Color();
    for (const side of [x0 + 0.6, x1 - 0.6]) for (let lvl = 0; lvl < 3; lvl++) {
      B(side - 0.35, side + 0.35, z0 + 3.5, z1 - 1.5, 0.4 + lvl * 0.7, 0.04, counterMat, false);
      for (let z = z0 + 3.7; z < z1 - 1.7 && n < 400; z += 0.3) { m4.makeTranslation(side, 0.6 + lvl * 0.7, z); im.setMatrixAt(n, m4); c.setHSL(Math.random(), 0.6, 0.55); im.setColorAt(n, c); n++; }
      if (lvl === 0) W.addBox(side - 0.35, side + 0.35, z0 + 3.5, z1 - 1.5, 2.2, 0, 'shop');
    }
    im.count = n; sg.add(im);
    if (T.gun) {   // arka duvarda silah rafı: gerçek modeller
      const rack = new THREE.Mesh(new THREE.BoxGeometry(Math.min(7, x1 - x0 - 2), 1.9, 0.06), new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.9 }));
      rack.position.set(cx, 2.0, z0 + 0.3); sg.add(rack);
      const W2 = Math.min(7, x1 - x0 - 2);
      for (let i = 0; i < 5; i++) { const sh = makeShotgun(); sh.scale.setScalar(1.25); sh.rotation.set(0, Math.PI / 2, 0); sh.position.set(cx - W2 / 2 + 0.7 + i * (W2 - 1.4) / 4, 2.55, z0 + 0.38); sg.add(sh); }
      for (let i = 0; i < 6; i++) { const pi = makePistol(); pi.scale.setScalar(1.6); pi.rotation.set(0, Math.PI / 2, 0); pi.position.set(cx - W2 / 2 + 0.6 + i * (W2 - 1.2) / 5, 1.5, z0 + 0.4); sg.add(pi); }
      for (let i = 0; i < 3; i++) { const tz = makeTaser(); tz.scale.setScalar(1.5); tz.rotation.set(0, -Math.PI / 2, 0); tz.position.set(cx - 1.2 + i * 1.2, 1.12, z0 + 2.65); sg.add(tz); }
    }
    for (let x = x0 + 1.5; x < x1 - 1; x += 3) add(new THREE.BoxGeometry(1.8, 0.04, 0.5), panel, x, h - 0.04, (z0 + z1) / 2);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(8, x1 - x0 - 1), 1.1), new THREE.MeshBasicMaterial({ map: trSign(T.name, T.color, 1024, 140, 80), color: new THREE.Color(0.95, 0.95, 0.95), toneMapped: false }));
    sm.position.set(cx, h + 0.75, z1 + 0.08); sg.add(sm);
    const clerk = humanModel('ped'); clerk.root.position.set(cx, 0, z0 + 1.4); sg.add(clerk.root); clerk.play('Idle', 0);
    G.staticNPCs = (G.staticNPCs || []).concat([{ p: clerk.root.position, r: 0.32 }]);
    out.push({ ...s, T, counter: new THREE.Vector3(cx, 0, z0 + 3.9), clerk, contains: (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 - 0.1 && p.y < h });
  }
  // dükkânlar için 2 paylaşımlı ışık: en yakın iki dükkâna taşınır (ışık sayısı sabit)
  const lamps = [0, 1].map(() => { const l = new THREE.PointLight(0xfff1dc, 0, 14, 2); g.add(l); return l; });
  G.scene.add(g);
  return {
    list: out,
    at(p) { for (const s of out) if (s.contains(p)) return s; return null; },
    update(dt, cam) {
      const ds = out.map((s) => [Math.hypot(cam.x - (s.x0 + s.x1) / 2, cam.z - (s.z0 + s.z1) / 2), s]).sort((a, b) => a[0] - b[0]);
      lamps.forEach((l, i) => { const e = ds[i]; if (!e || e[0] > 50) { l.intensity = 0; return; } const s = e[1]; l.position.set((s.x0 + s.x1) / 2, s.h - 0.6, (s.z0 + s.z1) / 2); l.intensity = 30; });
      for (const [d, s] of ds) { if (d > 40) break; s.clerk.update(dt); }
    },
  };
}

function norm(m, len = 0, h = 0) {
  const b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const k = len ? len / Math.max(s.x, s.z) : h / s.y; m.scale.setScalar(k);
  m.position.set(-c.x * k, -b.min.y * k, -c.z * k);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
}
