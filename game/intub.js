// ENTÜBASYON (hızlı ardışık entübasyon, RSI) simülasyonu.
// Akış: hazırlık → pozisyon (kulak–sternal çentik hizası) → preoksijenasyon → ilaç/doz → canlı laringoskopi
// (Cormack-Lehane, BURP, buji, aspirasyon; SpO₂ apne süresince düşer) → doğrulama (kapnografi, oskültasyon,
// suprasternal USG çift trakt) → ventilatör. Fizyoloji: oksijen rezervi (güvenli apne süresi) preoksijenasyonla
// dolar, apnede boşalır; bittiğinde SpO₂ hızlanarak düşer. Laringoskopi görüntüsü kodla çizilmiş özgün bir illüstrasyondur.
import * as THREE from 'three';

// epiglot serbest kenarının ekran yüksekliği: maruziyet (e) eşikleri Cormack-Lehane derecelerine denk gelir
const yEdge = (e, gy, k) => { const P = [[0, 150], [0.28, 140], [0.55, 66], [0.8, -40], [1, -128]]; for (let i = 1; i < P.length; i++) if (e <= P[i][0]) { const t = (e - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return gy + (P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t) * k; } return gy - 128 * k; };
const CL = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), MIX = (a, b, t) => a + (b - a) * t;

export function intubSim(H, c) {
  const { G, view, hint, side, sidePanel, logLine, finish } = H;
  H.open();
  const scene = H.scene(), cam = H.cam();
  const raw = c.raw || {}, tx = (c.tx || '').toLocaleLowerCase('tr-TR');
  const male = !/kad/i.test(c.sex || '');
  // --- hasta özellikleri (vaka metninden ya da açık alanlardan) ---
  const has = (k, re) => (raw[k] != null ? !!raw[k] : re.test(tx));
  const F = {
    obese: has('obez', /obez|morbid|bmi ?[4-9]\d|130 kg/),
    mils: has('mils', /servikal|boyunluk|kafa travma|yüksekten düş|motosiklet|trafik kaza/),
    blood: has('kan', /ağızda kan|kanlı sekresyon|kusmuk|hematemez|yüz travma|kafa travma/),
    shock: has('sok', /şok|hipotansi|sepsis|septik/),
    noSux: has('noSux', /hiperkalemi|potasyum 7|crush|ezilme|yanık.*gün|rabdomiyoliz|nöromüsküler|diyaliz/),
    shunt: has('shunt', /pnömoni|ards|akciğer ödemi|hipoksemik/),
    short: has('kisaBoyun', /kısa boyun|kalın boyun|mallampati (3|4|iii|iv)|zor havayolu|anjiyoödem/),
  };
  const kg = raw.kg || (F.obese ? (male ? 130 : 115) : male ? 78 : 64), hcm = male ? 176 : 163, ibw = Math.round((male ? 50 : 45.5) + 0.91 * (hcm - 152.4));
  const vit = raw.vit || [100, '120/75', 94];
  const base = { hr: +vit[0] || 100, sys: +(String(vit[1]).split('/')[0]) || 120, dia: +(String(vit[1]).split('/')[1]) || 75, spo2: Math.min(99, +vit[2] || 94) };
  // --- fizyoloji durumu ---
  const S0 = { spo2: base.spo2, hr: base.hr, sys: base.sys, dia: base.dia, R: 30, apnea: false, bag: false, tube: null, paral: 0, onset: -1, ind: null, etco2: 0, t: 0, dead: false, lowT: 0 };
  const ph = S0;
  const Rmax = 480 * (F.obese ? 0.45 : 1) * (F.shunt ? 0.45 : 1);
  let target = F.shunt ? 93 : 100, speed = 1, apnNC = false, peep = false;
  const score = { prep: 0, pos: 0, preox: 0, drug: 0, lar: 0, conf: 0, post: 0 }, notes = [];
  let attempts = 0, toothBroken = false, minSpo2 = 100, desatT = 0;

  // ================= 3D sahne: baş-boyun eklemli hasta =================
  const P = H.patient();
  if (F.obese) { P.torso.scale.set(0.24, 0.2, 0.37); P.torso.position.y = 0.13; P.pelvis.scale.set(0.23, 0.14, 0.18); }
  const HB = P.bones && P.bones.Neck && P.bones.Head ? P.bones : null;   // gerçekçi insan modeli: boyun/baş kemikleriyle pozisyon
  if (!HB) P.g.children.filter((o) => o.position.z < -0.37).forEach((o) => P.g.remove(o));   // ilkel modelde eklemli baş kur
  if (HB && F.obese) for (const k of ['Spine', 'Spine1', 'Spine2', 'Hips']) if (HB[k]) HB[k].scale.multiply(new THREE.Vector3(1.22, 1, 1.32));
  const skin = P.torso.material;
  const notchY = P.torso.position.y + P.torso.scale.y * Math.sqrt(1 - (0.34 / 0.36) ** 2), notch = new THREE.Vector3(0, notchY, -0.34);
  const ng = new THREE.Group(); ng.position.set(0, F.obese ? 0.125 : 0.11, -0.36); if (!HB) scene.add(ng);
  { const nk = new THREE.Mesh(new THREE.CylinderGeometry(F.obese ? 0.064 : 0.05, 0.056, 0.11, 20), skin); nk.rotation.x = Math.PI / 2; nk.position.z = -0.04; ng.add(nk); }
  const hg = new THREE.Group(); hg.position.set(0, 0, -0.085); ng.add(hg);
  { const hd = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 24), skin); hd.scale.set(1, 0.95, 1.15); hd.position.set(0, 0.02, -0.075); hd.castShadow = true; hg.add(hd);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.104, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c140e, roughness: 0.9 })); hair.rotation.x = -Math.PI / 2 - 0.3; hair.scale.set(1, 1, 1.15); hair.position.set(0, 0.02, -0.085); hg.add(hair);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.03, 12), skin); nose.position.set(0, 0.123, -0.06); hg.add(nose);
    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), skin); chin.position.set(0, 0.075, 0.0); hg.add(chin);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.004, 0.01), new THREE.MeshStandardMaterial({ color: 0x5a2a24 })); mouth.position.set(0, 0.106, -0.022); hg.add(mouth);
    for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), skin); ear.scale.set(0.5, 1, 1.2); ear.position.set(s * 0.1, 0.02, -0.075); hg.add(ear); } }
  const tragus = new THREE.Object3D(); tragus.position.set(0.102, 0.02, -0.07); hg.add(tragus);
  if (HB) { scene.updateMatrixWorld(true); const hp = new THREE.Vector3(); HB.Head.getWorldPosition(hp); HB.Head.add(tragus); tragus.position.copy(HB.Head.worldToLocal(hp.clone().add(new THREE.Vector3(0.085, 0.05, -0.055)))); }
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1, 0.26), new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.95 })); pillow.position.set(0, 0, -0.52); scene.add(pillow);
  const tmark = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd84a, depthTest: false })); tmark.renderOrder = 9; scene.add(tmark);
  const nmark = tmark.clone(); nmark.material = new THREE.MeshBasicMaterial({ color: 0x19f0ff, depthTest: false }); nmark.position.copy(notch).x = 0.02; scene.add(nmark);
  const lineG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), lineM = new THREE.LineDashedMaterial({ color: 0xffd84a, dashSize: 0.012, gapSize: 0.008, depthTest: false });
  const aline = new THREE.Line(lineG, lineM); aline.renderOrder = 9; scene.add(aline);
  const hline = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.02, notchY, -0.25), new THREE.Vector3(0.02, notchY, -0.72)]), new THREE.LineBasicMaterial({ color: 0x19f0ff, transparent: true, opacity: 0.5, depthTest: false })); hline.renderOrder = 9; scene.add(hline);
  const pos = { h: 0, ext: 0 };
  const tw = new THREE.Vector3();
  function applyPose() {
    const fl = Math.asin(CL(pos.h / 0.165, 0, 0.9)), ex = -(pos.ext * Math.PI) / 180, hp = new THREE.Vector3();
    if (HB) { P.rotH('Neck', P.axes.X, fl); P.rotH('Head', P.axes.X, ex); } else { ng.rotation.x = fl; hg.rotation.x = ex; }
    scene.updateMatrixWorld(true); tragus.getWorldPosition(tw); tmark.position.copy(tw);
    if (HB) { HB.Head.getWorldPosition(hp); hp.y -= 0.01; } else hg.children[0].getWorldPosition(hp);
    const ph2 = Math.max(0.004, hp.y - (HB ? 0.075 : 0.093)); pillow.scale.y = ph2; pillow.position.y = ph2 / 2; pillow.visible = ph2 > 0.008;
    lineG.setFromPoints([tw.clone(), new THREE.Vector3(0.02, notchY, -0.34)]); aline.computeLineDistances();
    const dy = tw.y - notchY; lineM.color.set(Math.abs(dy) < 0.012 ? 0x6dff9a : 0xffd84a); return dy;
  }
  const camSide = () => { cam.position.set(0.95, 0.36, -0.36); cam.lookAt(0, 0.14, -0.46); };
  camSide(); applyPose();
  const showMarks = (v) => { tmark.visible = nmark.visible = aline.visible = hline.visible = v; };

  // ================= monitör =================
  const mon = document.createElement('canvas'); mon.width = 632; mon.height = 236; mon.style.cssText = 'width:316px;height:118px;border:1px solid #1d2a36;border-radius:4px;background:#030608;display:block';
  const mx = mon.getContext('2d'), pleth = new Float32Array(316), capn = new Float32Array(316); let mxX = 0, beatPh = 0, breathPh = 0;
  function panel(title, task) { const s = sidePanel(title, `${c.age} yaş · ${c.sex} · ${c.cc}`, task); side.insertBefore(mon, s.task); return s; }
  function drawMon(dt) {
    const hrNow = ph.hr; beatPh += (dt * speed * hrNow) / 60;
    let beep = false; if (beatPh >= 1) { beatPh -= 1; beep = true; }
    const vent = ph.tube === 'trachea' && ph.bag, esoV = ph.tube === 'eso' && ph.bag;
    breathPh += dt * speed * (vent || esoV ? 14 / 60 : 0);
    for (let k = 0; k < 2; k++) { const q = (beatPh + k * 0.01) % 1; pleth[mxX] = ph.spo2 < 50 ? 0.05 : Math.exp(-(((q - 0.25) / 0.09) ** 2)) + 0.35 * Math.exp(-(((q - 0.55) / 0.12) ** 2));
      const b = breathPh % 1; capn[mxX] = vent ? (b < 0.45 ? 0.02 : b < 0.5 ? (b - 0.45) * 20 : b < 0.92 ? 1 - 0.08 * (0.92 - b) : (1 - b) * 12) * (ph.etco2 / 45) : esoV ? Math.max(0, ph.etco2 / 45) * (b > 0.5 && b < 0.8 ? Math.sin(((b - 0.5) / 0.3) * Math.PI) : 0) : 0; mxX = (mxX + 1) % 316; }
    mx.setTransform(2, 0, 0, 2, 0, 0); mx.fillStyle = '#030608'; mx.fillRect(0, 0, 316, 118);
    mx.strokeStyle = '#2aa7ff'; mx.lineWidth = 1.2; mx.beginPath(); for (let x = 0; x < 200; x++) { const v = pleth[(mxX + 116 + x) % 316]; const y = 52 - v * 26; x ? mx.lineTo(x, y) : mx.moveTo(x, y); } mx.stroke();
    mx.strokeStyle = '#ffe14a'; mx.beginPath(); for (let x = 0; x < 200; x++) { const v = capn[(mxX + 116 + x) % 316]; const y = 108 - v * 34; x ? mx.lineTo(x, y) : mx.moveTo(x, y); } mx.stroke();
    mx.font = 'bold 10px Arial'; mx.fillStyle = '#2aa7ff'; mx.fillText('SpO₂ pleth', 4, 12); mx.fillStyle = '#ffe14a'; mx.fillText('EtCO₂', 4, 70);
    const al = ph.spo2 < 90 && Math.floor(performance.now() / 350) % 2;
    mx.fillStyle = al ? '#ff4a4a' : '#2aa7ff'; mx.font = 'bold 30px Arial'; mx.fillText(Math.round(ph.spo2), 214, 40); mx.font = '10px Arial'; mx.fillText('%', 262, 26);
    mx.fillStyle = '#3ddc84'; mx.font = 'bold 18px Arial'; mx.fillText(`♥ ${Math.round(ph.hr)}`, 212, 62);
    mx.fillStyle = '#e8eef4'; mx.font = 'bold 14px Arial'; mx.fillText(`${Math.round(ph.sys)}/${Math.round(ph.dia)}`, 212, 82);
    mx.fillStyle = '#ffe14a'; mx.font = 'bold 18px Arial'; mx.fillText(ph.tube && ph.bag ? Math.round(ph.etco2) : '--', 212, 108); mx.font = '10px Arial'; mx.fillText('mmHg', 252, 108);
    if (ph.apnea) { const safe = Math.max(0, ph.R); mx.fillStyle = safe > 60 ? '#9fb4c6' : '#ff8a4a'; mx.font = 'bold 10px Arial'; mx.fillText(`APNE · O₂ rezervi ~${Math.round(safe)} sn`, 60, 12); }
    if (ph.onset > 0) { mx.fillStyle = '#ffd84a'; mx.font = 'bold 10px Arial'; mx.fillText(`kas gevşemesi: ${Math.ceil(ph.onset)} sn`, 60, 24); }
    if (beep && G.audio && G.audio.beep && root().classList.contains('on')) G.audio.beep(300 + CL(ph.spo2 - 50, 0, 50) * 11, 0.05, 0.035);   // ton SpO₂ ile düşer
  }
  const root = () => document.getElementById('proc');
  // fizyoloji adımı (sim saniyesi)
  function physio(dts) {
    ph.t += dts;
    const ventOK = ph.bag && (ph.tube === 'trachea' || ph.tube === 'bvm');
    if (ph.onset > 0) { ph.onset -= dts; if (ph.onset <= 0) { ph.onset = -1; ph.paral = 1; } }
    if (ph.paral > 0 && !ph.bag) ph.apnea = true;
    if (ventOK) {
      ph.apnea = false; const tgt = ph.tube === 'trachea' ? (ph.mainstem ? 91 : target) : Math.min(target, 97);
      ph.R = Math.min(Rmax * (ph.tube === 'bvm' ? 0.8 : 1), ph.R + dts * 3); ph.spo2 += (tgt - ph.spo2) * Math.min(1, dts * 0.08);
    } else if (ph.preox) {
      ph.R = Math.min(Rmax * (peep ? 1 : F.shunt ? 0.7 : 1), ph.R + dts * (Rmax / 180)); ph.spo2 += ((peep || !F.shunt ? target : target - 4) - ph.spo2) * Math.min(1, dts * 0.03);
    } else if (ph.apnea) {
      ph.R -= dts * (apnNC ? 0.6 : 1);
      if (ph.R <= 0) ph.spo2 -= dts * (0.25 + Math.max(0, 93 - ph.spo2) * 0.05);
    }
    ph.spo2 = CL(ph.spo2, 20, 100); if (ph.onset !== -1 || ph.paral) { minSpo2 = Math.min(minSpo2, ph.spo2); if (ph.spo2 < 90) desatT += dts; }   // ilaçlardan sonra say
    // kalp hızı ve tansiyon
    const hy = ph.spo2 < 80 ? (80 - ph.spo2) * 2.4 : 0; ph.hr += ((ph.spo2 < 72 ? 42 : base.hr - hy * 0.2) - ph.hr) * Math.min(1, dts * 0.05);
    const ind = ph.ind === 'propofol' ? (F.shock ? -38 : -18) : ph.ind === 'ketamin' ? 8 : ph.ind === 'etomidat' ? -4 : 0, ppv = ph.tube === 'trachea' && ph.bag ? (F.shock ? -10 : -4) : 0;
    ph.sys += (base.sys + ind + ppv - ph.sys) * Math.min(1, dts * 0.04); ph.dia = ph.sys * (base.dia / base.sys);
    ph.etco2 += ((ph.tube === 'trachea' && ph.bag ? (F.shock ? 30 : 38) : ph.tube === 'eso' && ph.bag ? 0 : 0) - ph.etco2) * Math.min(1, dts * (ph.tube === 'eso' ? 0.25 : 0.5));
    if (ph.spo2 < 60) { ph.lowT += dts; if (ph.lowT > 25 && !ph.dead) { ph.dead = true; arrest(); } } else ph.lowT = 0;
  }
  function arrest() {
    setLV(false); finish(Math.min(15, total() * 0.2), '<b>KARDİYAK ARREST (hipoksik)</b>: SpO₂ uzun süre %60’ın altında kaldı. Desatürasyonda girişimi bırakıp <b>maske ile ventile etmek (M)</b> gerekiyordu; üç başarısız denemede supraglottik cihaz ya da krikotirotomi. CPR başlatıldı.');
  }
  const total = () => Object.values(score).reduce((a, b) => a + b, 0);

  // ================= laringoskopi görüntüsü (2D illüstrasyon) =================
  const LW = 640, LH = 520, lv = document.createElement('canvas'); lv.width = LW; lv.height = LH;
  lv.style.cssText = 'position:absolute;z-index:2;left:50%;top:50%;transform:translate(-50%,-52%);width:640px;height:520px;border-radius:50%;box-shadow:0 0 0 2000px rgba(3,5,8,.92),0 0 60px rgba(0,0,0,.9) inset;display:none;cursor:none';
  view.appendChild(lv); const lx = lv.getContext('2d'); const ovf0 = view.style.overflow; view.style.overflow = 'hidden';
  const tex = document.createElement('canvas'); tex.width = tex.height = 256; { const t = tex.getContext('2d'); for (let i = 0; i < 2600; i++) { const r = Math.random(); t.fillStyle = r < 0.5 ? 'rgba(255,220,220,.10)' : 'rgba(60,0,0,.12)'; t.beginPath(); t.arc(Math.random() * 256, Math.random() * 256, 0.6 + Math.random() * 2.2, 0, 7); t.fill(); } }
  const pat = lx.createPattern(tex, 'repeat');
  const L = { d: 0.1, lift: 0, lat: 0.3, held: false, burp: false, bougie: false, blood: F.blood ? 0.85 : 0, suct: false, e: 0, grade: 4, tooth: 0, tube: null, tubeAnim: 0, tubeAt: null, warn: '', mx: 320, my: 460 };
  const setLV = (v) => { lv.style.display = v ? 'block' : 'none'; };
  function exposure() {
    const win = CL(1 - Math.abs(L.d - 0.72) / 0.2), lat = L.lat < -0.35 ? -0.28 : L.lat > 0.75 ? -0.12 : 0;
    const posB = posQ >= 0.8 ? 0.1 : posQ >= 0.5 ? 0 : -0.15;
    const diff = 0.05 + (F.obese ? 0.12 : 0) + (F.mils ? 0.22 : 0) + (F.short ? 0.16 : 0);
    let e = L.lift * win * (1 + posB) - diff + (L.burp ? 0.15 : 0) + lat;
    if (L.d < 0.45) e = Math.min(e, 0.12);
    if (L.d > 0.9) e = 0;
    return CL(e);
  }
  function drawLV(now) {
    const x = lx; x.setTransform(1, 0, 0, 1, 0, 0);
    const e = L.e, k = 0.75 + 0.5 * CL((L.d - 0.3) / 0.5), gx = 320 - L.lat * 26 + Math.sin(now / 1900) * 2, gy = 275 - 30 * L.lift + (L.burp ? -14 : 0);
    const deep = L.d > 0.9;
    // arka faringeal duvar
    let g = x.createRadialGradient(gx, gy + 40, 10, gx, gy + 40, 380); g.addColorStop(0, '#c86a62'); g.addColorStop(0.45, '#8e3434'); g.addColorStop(1, '#240405');
    x.fillStyle = g; x.fillRect(0, 0, LW, LH); x.fillStyle = pat; x.globalAlpha = 0.6; x.fillRect(0, 0, LW, LH); x.globalAlpha = 1;
    if (deep) {   // bıçak özofagusa kaçtı: büzüşük pembe mukoza, glottis yok
      x.fillStyle = '#5a1616'; x.beginPath(); x.ellipse(gx, gy + 20, 70 * k, 26 * k, 0, 0, 7); x.fill();
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; x.strokeStyle = 'rgba(255,190,180,.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(gx + Math.cos(a) * 18, gy + 20 + Math.sin(a) * 8); x.lineTo(gx + Math.cos(a) * 80 * k, gy + 20 + Math.sin(a) * 34 * k); x.stroke(); }
    } else {
      const A = [gx, gy - 95 * k], Lp = [gx - 40 * k, gy + 52 * k], Rp = [gx + 40 * k, gy + 52 * k];
      // özofagus girişi (posterior)
      x.fillStyle = '#3a0808'; x.beginPath(); x.ellipse(gx, gy + 118 * k, 46 * k, 9 * k, 0, 0, 7); x.fill();
      // ariepiglottik kıvrımlar: epiglot kenarından aritenoidlere inen pembe duvarlar
      for (const sd of [-1, 1]) { g = x.createLinearGradient(gx + sd * 110 * k, 0, gx + sd * 40 * k, 0); g.addColorStop(0, '#9c3e3c'); g.addColorStop(1, '#d88a80'); x.fillStyle = g;
        x.beginPath(); x.moveTo(gx + sd * 14 * k, gy - 118 * k); x.quadraticCurveTo(gx + sd * 118 * k, gy - 60 * k, gx + sd * 72 * k, gy + 84 * k); x.lineTo(gx + sd * 40 * k, gy + 80 * k); x.quadraticCurveTo(gx + sd * 70 * k, gy - 20 * k, gx + sd * 6 * k, gy - 100 * k); x.fill(); }
      // yalancı kordlar (ventriküler kıvrımlar): gerçek kordların lateralinde, daha kırmızı
      for (const sd of [-1, 1]) { x.fillStyle = '#c76a64'; x.beginPath(); x.moveTo(gx + sd * 6 * k, gy - 96 * k); x.lineTo(gx + sd * 66 * k, gy + 44 * k); x.lineTo(gx + sd * 47 * k, gy + 52 * k); x.lineTo(gx + sd * 3 * k, gy - 88 * k); x.fill(); }
      // glottik açıklık: arkası geniş üçgen; içinde derinde trakea halkaları
      const gp = [[gx, gy - 90 * k], [gx - 31 * k, gy + 52 * k], [gx + 31 * k, gy + 52 * k]];
      x.save(); x.beginPath(); x.moveTo(gp[0][0], gp[0][1]); x.lineTo(gp[1][0], gp[1][1]); x.quadraticCurveTo(gx, gy + 62 * k, gp[2][0], gp[2][1]); x.closePath(); x.clip();
      g = x.createRadialGradient(gx, gy + 18 * k, 2, gx, gy + 6 * k, 110 * k); g.addColorStop(0, '#050101'); g.addColorStop(0.6, '#1c0606'); g.addColorStop(1, '#4a1814'); x.fillStyle = g; x.fillRect(0, 0, LW, LH);
      for (let i = 0; i < 4; i++) { const yy = gy + 40 * k - i * 17 * k, w = 26 * k * (1 - i * 0.18); x.strokeStyle = `rgba(210,170,160,${0.2 - i * 0.04})`; x.lineWidth = 3.2 - i * 0.6; x.beginPath(); x.ellipse(gx, yy, w, 5 * k, 0, 0.15, Math.PI - 0.15); x.stroke(); }
      x.restore();
      // gerçek ses telleri: önde ince, arkada kalın, inci beyazı; iç kenarda ıslak parlama
      for (const sd of [-1, 1]) { g = x.createLinearGradient(gx + sd * 10 * k, 0, gx + sd * 46 * k, 0); g.addColorStop(0, '#fbf7f1'); g.addColorStop(1, '#d8c6ba'); x.fillStyle = g;
        x.beginPath(); x.moveTo(gx + sd * 1 * k, gy - 91 * k); x.lineTo(gx + sd * 31 * k, gy + 53 * k); x.lineTo(gx + sd * 46 * k, gy + 49 * k); x.lineTo(gx + sd * 5 * k, gy - 92 * k); x.fill();
        x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(gx + sd * 3 * k, gy - 84 * k); x.lineTo(gx + sd * 31 * k, gy + 44 * k); x.stroke(); }
      // ön komissür
      x.fillStyle = '#e8b4aa'; x.beginPath(); x.ellipse(gx, gy - 94 * k, 7 * k, 5 * k, 0, 0, 7); x.fill();
      // aritenoidler: kornikulat/kuneiform tüberküllü iki kabarıklık, aralarında interaritenoid çentik
      for (const sd of [-1, 1]) { g = x.createRadialGradient(gx + sd * 34 * k - 5, gy + 62 * k - 7, 2, gx + sd * 36 * k, gy + 68 * k, 28 * k); g.addColorStop(0, '#f6c2b8'); g.addColorStop(0.7, '#c4605a'); g.addColorStop(1, '#8a3030'); x.fillStyle = g;
        x.beginPath(); x.ellipse(gx + sd * 36 * k, gy + 70 * k, 25 * k, 17 * k, sd * 0.35, 0, 7); x.fill();
        x.fillStyle = 'rgba(255,220,210,.55)'; x.beginPath(); x.ellipse(gx + sd * 30 * k, gy + 62 * k, 6 * k, 4 * k, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(gx + sd * 52 * k, gy + 56 * k, 5 * k, 3.5 * k, 0, 0, 7); x.fill(); }
      x.fillStyle = '#8e3a36'; x.beginPath(); x.ellipse(gx, gy + 78 * k, 10 * k, 6 * k, 0, 0, 7); x.fill();
      // kan / sekresyon: posteriordan dolar
      if (L.blood > 0.02) { const yb = gy + 140 * k - L.blood * 190 * k; x.fillStyle = 'rgba(120,6,10,.88)'; x.beginPath(); x.moveTo(0, LH); x.lineTo(0, yb + 30); x.quadraticCurveTo(gx, yb - 18, LW, yb + 30); x.lineTo(LW, LH); x.fill();
        x.fillStyle = 'rgba(255,200,200,.25)'; x.beginPath(); x.ellipse(gx - 40, yb + 18, 40, 5, -0.05, 0, 7); x.fill(); }
      // epiglot: serbest kenarı tıkanma çizgisi (CL derecesini belirler)
      const yE = yEdge(e, gy, k), yT = MIX(L.d < 0.45 ? LH * 0.6 : LH * 0.86, gy - 190 * k, CL(e * 1.5 + (L.d > 0.45 ? 0.1 : 0)));
      if (L.d > 0.42) {
        // dil kökü + vallekula (epiglotun üstünde, bıçak ucu burada)
        g = x.createLinearGradient(0, yE - 230 * k, 0, yE - 120 * k); g.addColorStop(0, '#8a3030'); g.addColorStop(1, '#b8584f'); x.fillStyle = g; x.fillRect(0, -10, LW, yE - 120 * k + 10);
        x.fillStyle = 'rgba(70,10,10,.55)'; x.beginPath(); x.ellipse(gx, yE - 122 * k, 70 * k, 9 * k, 0, 0, 7); x.fill();
        // epiglot: yaprak; serbest kenarı (alttaki kavis) görüşü sınırlar
        g = x.createLinearGradient(0, yE - 130 * k, 0, yE); g.addColorStop(0, '#c87068'); g.addColorStop(0.75, '#eaaea2'); g.addColorStop(1, '#f3c4b8'); x.fillStyle = g;
        x.beginPath(); x.moveTo(gx - 96 * k, yE - 124 * k); x.bezierCurveTo(gx - 100 * k, yE - 60 * k, gx - 82 * k, yE - 22 * k, gx - 50 * k, yE - 6 * k); x.quadraticCurveTo(gx, yE + 10 * k, gx + 50 * k, yE - 6 * k); x.bezierCurveTo(gx + 82 * k, yE - 22 * k, gx + 100 * k, yE - 60 * k, gx + 96 * k, yE - 124 * k); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(150,30,30,.35)'; x.lineWidth = 1.2; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(gx + sd * 20 * k, yE - 110 * k); x.bezierCurveTo(gx + sd * 40 * k, yE - 70 * k, gx + sd * 14 * k, yE - 40 * k, gx + sd * 34 * k, yE - 14 * k); x.stroke(); }
        x.strokeStyle = 'rgba(255,240,235,.6)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(gx - 46 * k, yE - 9 * k); x.quadraticCurveTo(gx, yE + 4 * k, gx + 46 * k, yE - 9 * k); x.stroke(); }
      // küçük dil / yumuşak damak (erken görüş, derine inildikçe kaybolur)
      if (L.d < 0.5) { const a = CL((0.5 - L.d) / 0.25); x.globalAlpha = a; x.fillStyle = '#d27a70'; x.beginPath(); x.ellipse(320, LH - 120 + (0.5 - L.d) * 60, 22, 34, 0, 0, 7); x.fill(); x.fillStyle = '#b85a54'; x.fillRect(0, LH - 150 + (0.5 - L.d) * 60, LW, 12); x.globalAlpha = 1; }
      // dil kökü (en önde, üstten)
      g = x.createLinearGradient(0, 0, 0, yT); g.addColorStop(0, '#7a2a2a'); g.addColorStop(1, '#c4706a'); x.fillStyle = g;
      x.beginPath(); x.moveTo(-10, -10); x.lineTo(-10, yT - 60 + L.lat * 40); x.bezierCurveTo(140, yT + 20, 420, yT + 20, LW + 10, yT - 80 - L.lat * 30); x.lineTo(LW + 10, -10); x.fill(); x.fillStyle = pat; x.globalAlpha = 0.5; x.fill(); x.globalAlpha = 1;
    }
    // bıçak (sağdan, dili sola süpürür) ve ucunda ışık
    const bx = 420 + L.lat * 40, tipY = MIX(LH + 40, 120, L.d);
    g = x.createLinearGradient(bx - 40, 0, bx + 60, 0); g.addColorStop(0, '#5d666e'); g.addColorStop(0.45, '#dfe5ea'); g.addColorStop(1, '#6f7880');
    x.fillStyle = g; x.beginPath(); x.moveTo(bx - 30, LH + 20); x.lineTo(bx - 8, tipY + 24); x.quadraticCurveTo(bx + 8, tipY, bx + 24, tipY + 22); x.lineTo(bx + 70, LH + 20); x.fill();
    g = x.createRadialGradient(bx + 6, tipY + 40, 2, bx + 6, tipY + 40, 140); g.addColorStop(0, 'rgba(255,248,220,.45)'); g.addColorStop(1, 'rgba(255,248,220,0)'); x.fillStyle = g; x.fillRect(0, 0, LW, LH);
    // ışık düşüşü
    g = x.createRadialGradient(320, 280, 120, 320, 280, 330); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); x.fillStyle = g; x.fillRect(0, 0, LW, LH);
    // tüp / buji
    if (L.tubeAt) { const t = CL(L.tubeAnim), ex = MIX(LW + 40, L.tubeAt[0], t), ey = MIX(LH + 60, L.tubeAt[1], t);
      x.strokeStyle = L.bougie && !L.tube ? '#f0d27a' : 'rgba(240,248,250,.92)'; x.lineWidth = L.bougie && !L.tube ? 8 : 26; x.lineCap = 'round'; x.beginPath(); x.moveTo(LW + 40, LH + 60); x.quadraticCurveTo(470, 420, ex, ey); x.stroke();
      if (!(L.bougie && !L.tube)) { x.strokeStyle = 'rgba(60,140,230,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(LW + 30, LH + 60); x.quadraticCurveTo(462, 418, ex - 6, ey); x.stroke(); } }
    // nişangâh (tüp ucu)
    if (st === 'lar' && !L.tubeAt) { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5; x.beginPath(); x.arc(L.mx, L.my, 9, 0, 7); x.moveTo(L.mx - 15, L.my); x.lineTo(L.mx + 15, L.my); x.moveTo(L.mx, L.my - 15); x.lineTo(L.mx, L.my + 15); x.stroke(); }
    // bilgi şeritleri
    x.font = 'bold 15px Rajdhani,Arial'; x.textAlign = 'center';
    const gname = ['', 'I · tüm glottis', 'II · arka glottis/aritenoidler', 'III · yalnız epiglot', 'IV · epiglot görünmüyor'][L.grade];
    x.fillStyle = 'rgba(5,8,12,.7)'; x.fillRect(150, 18, 340, 24); x.fillStyle = L.grade <= 2 ? '#6dff9a' : '#ffd84a'; x.fillText(deep ? 'ÇOK DERİN: özofagus · bıçağı geri çek' : L.d < 0.45 ? 'Dil ve küçük dil · ilerle' : `Cormack-Lehane ${gname}`, 320, 36);
    if (L.warn) { x.fillStyle = 'rgba(80,6,6,.8)'; x.fillRect(110, LH - 70, 420, 26); x.fillStyle = '#ffb0a0'; x.fillText(L.warn, 320, LH - 52); }
    x.textAlign = 'left';
  }

  // ================= aşamalar =================
  let st = 'prep', posQ = 0, tubeSize = 0, keyH = null;
  const pb = (arr) => arr.map(([v, t]) => `<button class="btn" data-v="${v}">${t}</button>`).join('');
  // 1) Hazırlık (SOAP-ME)
  function prep() {
    st = 'prep';
    const S = panel('ENTÜBASYON · RSI', `Endikasyon: <b>${c.cc}</b>. 1) Hazırlık: gerekli olanları işaretle, tüp numarasını seç (${Math.round(kg)} kg). Gereksiz/zararlı olanı seçme.`);
    const ITEMS = [['asp', 'Aspiratör çalışıyor, Yankauer başucunda', 1], ['o2', 'O₂: rezervuarlı maske 15 L/dk + nazal kanül (apneik oksijenasyon)', 1], ['bvm', 'Balon-valf-maske + PEEP valfi, orofaringeal airway', 1], ['lar', 'Laringoskop (Mac 3–4) ışığı denendi, stile + buji hazır', 1], ['mon', 'Monitör: EKG, SpO₂, tansiyon, dalga formlu kapnografi', 1], ['iv', 'İki çalışan damar yolu, sıvı/vazopresör hazır', 1], ['plan', 'Zor havayolu planı: supraglottik cihaz + krikotirotomi seti', 1],
      ['kri', 'Krikoid basıyı rutin uygula ve bırakma', 0], ['skip', 'Zaman kazanmak için preoksijenasyonu atla', 0], ['sed', 'Önce sedatif ver, monitörü sonra bağla', 0]].sort(() => Math.random() - 0.5);
    const pick = new Set();
    S.ctl.innerHTML = ITEMS.map(([k, t]) => `<button class="btn" data-k="${k}">☐ ${t}</button>`).join('') + `<div style="margin:6px 0 4px;font-size:14px">Tüp (iç çap, mm):</div><div style="display:flex;gap:6px">${[6.5, 7, 7.5, 8, 8.5].map((v) => `<button class="btn" data-t="${v}" style="text-align:center">${v}</button>`).join('')}</div><button class="btn go" data-a="ok">Hazırlık tamam ▸</button>`;
    S.ctl.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { const k = b.dataset.k; if (pick.has(k)) pick.delete(k); else pick.add(k); b.innerHTML = (pick.has(k) ? '☑ ' : '☐ ') + ITEMS.find((i) => i[0] === k)[1]; b.style.borderColor = pick.has(k) ? '#19f0ff' : ''; }));
    S.ctl.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { tubeSize = +b.dataset.t; S.ctl.querySelectorAll('[data-t]').forEach((q) => (q.style.borderColor = q === b ? '#19f0ff' : '')); }));
    S.ctl.querySelector('[data-a=ok]').onclick = () => {
      if (!tubeSize) { logLine(S.log, false, 'Tüp numarası seç'); return; }
      let sc = 0; for (const [k, t, need] of ITEMS) { if (need && pick.has(k)) sc += 2.2; if (need && !pick.has(k)) notes.push('Hazırlıkta eksik: ' + t); if (!need && pick.has(k)) { sc -= 3; notes.push('Gereksiz/zararlı: ' + t); } }
      apnNC = pick.has('o2');
      const okT = male ? tubeSize >= 7.5 && tubeSize <= 8 : tubeSize >= 7 && tubeSize <= 7.5; if (okT) sc += 4.6; else notes.push(`Tüp ${tubeSize} uygun değil (${male ? 'erkekte 7.5–8.0' : 'kadında 7.0–7.5'})`);
      score.prep = CL(sc, 0, 20); position();
    };
    hint.textContent = 'SOAP-ME: Suction · Oksijen · Airway · Pozisyon · Monitör · Ekipman/ilaç';
  }
  // 2) Pozisyon
  function position() {
    st = 'pos'; showMarks(true); camSide();
    const S = panel('ENTÜBASYON · POZİSYON', F.mils ? 'Servikal yaralanma şüphesi: boyunluğun önünü aç, <b>manuel hat stabilizasyonu (MILS)</b> uygula; baş nötral kalmalı. Ayarları buna göre yap.' : `Koklama pozisyonu: başın altına yastık/rampa koy ki <b>dış kulak yolu (sarı) sternal çentikle (mavi) aynı yatay</b> çizgide olsun; başı hafifçe ekstansiyona getir.${F.obese ? ' Obez hastada omuz altından başlayan <b>rampa</b> gerekir.' : ''}`);
    S.ctl.innerHTML = `<label style="font-size:14px">Yastık / rampa yüksekliği: <b class="hv">0</b> cm<input type="range" min="0" max="12" step="0.5" value="0" data-k="h" style="width:100%"></label>
      <label style="font-size:14px">Baş ekstansiyonu: <b class="ev">0</b>°<input type="range" min="0" max="40" value="0" data-k="ext" style="width:100%"></label>
      <button class="btn" data-a="mils">☐ Manuel hat stabilizasyonu (asistan başı tutar)</button><div class="al" style="font-size:14px;margin:6px 0"></div><button class="btn go" data-a="ok">Pozisyon tamam ▸</button>`;
    let mils = false;
    const upd = () => { const dy = applyPose(); S.ctl.querySelector('.hv').textContent = pos.h * 100; S.ctl.querySelector('.ev').textContent = pos.ext;
      S.ctl.querySelector('.al').innerHTML = `Kulak – sternal çentik: <b style="color:${Math.abs(dy) < 0.012 ? '#6dff9a' : '#ffd84a'}">${dy >= 0 ? '+' : ''}${(dy * 100).toFixed(1)} cm</b> ${Math.abs(dy) < 0.012 ? '(aynı hizada)' : dy < 0 ? '(kulak aşağıda: yükselt)' : '(kulak yukarıda)'}`; };
    S.ctl.querySelectorAll('input').forEach((s) => (s.oninput = () => { pos[s.dataset.k] = s.dataset.k === 'h' ? +s.value / 100 : +s.value; upd(); }));
    S.ctl.querySelector('[data-a=mils]').onclick = (e) => { mils = !mils; e.target.textContent = (mils ? '☑' : '☐') + ' Manuel hat stabilizasyonu (asistan başı tutar)'; e.target.style.borderColor = mils ? '#19f0ff' : ''; };
    upd();
    S.ctl.querySelector('[data-a=ok]').onclick = () => {
      const dy = applyPose(); let sc = 0;
      if (F.mils) { const ok = mils && pos.ext <= 5 && pos.h <= 0.02; sc = ok ? 15 : mils ? 7 : 0; posQ = ok ? 0.5 : 0.2; logLine(S.log, ok, ok ? 'MILS ile nötral pozisyon: laringoskopi zorlaşır, buji hazır olsun' : 'Servikal hasarda baş hareket ettirildi/MILS yok!'); if (!ok) notes.push('Servikal koruma eksik (MILS, nötral baş)'); }
      else { const al = Math.abs(dy) < 0.012, ex = pos.ext >= 10 && pos.ext <= 30; posQ = (al ? 0.6 : Math.abs(dy) < 0.025 ? 0.3 : 0) + (ex ? 0.4 : 0.1); sc = posQ * 15; if (mils) { sc -= 3; notes.push('Gereksiz MILS ekstansiyonu kısıtladı'); }
        logLine(S.log, posQ >= 0.8, `${al ? 'Kulak–çentik hizalı' : 'Hiza bozuk (' + (dy * 100).toFixed(1) + ' cm)'} · ekstansiyon ${pos.ext}°${ex ? '' : ' (10–30° hedef)'}`); if (posQ < 0.8) notes.push('Pozisyon optimal değildi: glottis görüşü kötüleşir'); }
      score.pos = CL(sc, 0, 15); preox();
    };
    hint.textContent = 'Sarı nokta: dış kulak yolu · Mavi nokta ve çizgi: sternal çentik hizası';
  }
  // 3) Preoksijenasyon
  function preox() {
    st = 'preox'; showMarks(false); cam.position.set(0.55, 0.62, -0.95); cam.lookAt(0, 0.12, -0.35);
    const S = panel('ENTÜBASYON · PREOKSİJENASYON', `3) En az <b>3 dakika</b> (ya da 8 derin soluk) yüksek akımlı O₂.${F.shunt ? ' Bu hastada şant var: rezervuarlı maske yetmeyebilir, <b>PEEP</b>’li balon-maske/NIV düşün.' : ''} Hedef: SpO₂ en yüksek, oksijen rezervi dolu. Zaman burada hızlı akar.`);
    S.ctl.innerHTML = `<button class="btn" data-a="nrb">😷 Rezervuarlı maske 15 L/dk</button><button class="btn" data-a="peep">🎈 Balon-maske + PEEP 5–10 (sıkı maske)</button><div class="pt" style="font-size:14px;margin:6px 0">Süre: 0:00</div><button class="btn go" data-a="ok">İlaçlara geç ▸</button>`;
    let t0 = 0; ph.preox = false; speed = 20;
    const go = (pe) => { ph.preox = true; peep = pe; t0 = t0 || ph.t; logLine(S.log, true, pe ? 'PEEP’li balon-maske ile preoksijenasyon' : 'Rezervuarlı maske ile preoksijenasyon'); };
    S.ctl.querySelector('[data-a=nrb]').onclick = () => go(false); S.ctl.querySelector('[data-a=peep]').onclick = () => go(true);
    const tim = setInterval(() => { if (st !== 'preox') { clearInterval(tim); return; } const s = ph.preox ? ph.t - t0 : 0; const el = S.ctl.querySelector('.pt'); if (el) el.textContent = `Süre: ${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')} · O₂ rezervi ~${Math.round(ph.R)} sn`; }, 200);
    S.ctl.querySelector('[data-a=ok]').onclick = () => {
      const s = ph.preox ? ph.t - t0 : 0; let sc = s >= 170 ? 10 : s >= 90 ? 5 : 0; if (F.shunt && peep) sc += 5; else if (F.shunt) notes.push('Şantlı hastada PEEP’siz preoksijenasyon yetersiz kaldı'); else sc += 5;
      if (s < 170) notes.push(`Preoksijenasyon kısa (${Math.round(s)} sn): güvenli apne süresi azaldı`);
      score.preox = CL(sc, 0, 15); clearInterval(tim); drugs();
    };
    hint.textContent = 'Preoksijenasyon: SpO₂ ve oksijen rezervi monitörde';
  }
  // 4) İlaçlar
  function drugs() {
    st = 'drug'; speed = 1;
    const mg = (x) => Math.round(x * kg);
    const S = panel('ENTÜBASYON · İLAÇLAR', `4) İndüksiyon ajanı ve kas gevşetici seç (${kg} kg; TA ${base.sys}/${base.dia}).`);
    const IND = [['etomidat', `Etomidat 0.3 mg/kg (${mg(0.3)} mg)`], ['ketamin', `Ketamin 1.5 mg/kg (${mg(1.5)} mg)`], ['propofol', `Propofol 2 mg/kg (${mg(2)} mg)`], ['midaz', `Midazolam 0.05 mg/kg (${(0.05 * kg).toFixed(1)} mg)`]];
    const PAR = [['rok', `Roküronyum 1.2 mg/kg (${mg(1.2)} mg)`], ['sux', `Süksinilkolin 1.5 mg/kg (${mg(1.5)} mg)`], ['rok06', `Roküronyum 0.6 mg/kg (${mg(0.6)} mg)`], ['vek', `Vekuronyum 0.1 mg/kg (${mg(0.1)} mg)`]];
    S.ctl.innerHTML = `<div style="font-size:14px;margin-bottom:4px">İndüksiyon:</div>${IND.map(([v, t]) => `<button class="btn" data-i="${v}">${t}</button>`).join('')}<div style="font-size:14px;margin:8px 0 4px">Kas gevşetici:</div>${PAR.map(([v, t]) => `<button class="btn" data-p="${v}">${t}</button>`).join('')}<button class="btn go" data-a="ok">İlaçları ver (itme) ▸</button>`;
    let ind = null, par = null;
    S.ctl.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { ind = b.dataset.i; S.ctl.querySelectorAll('[data-i]').forEach((q) => (q.style.borderColor = q === b ? '#19f0ff' : '')); }));
    S.ctl.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { par = b.dataset.p; S.ctl.querySelectorAll('[data-p]').forEach((q) => (q.style.borderColor = q === b ? '#19f0ff' : '')); }));
    S.ctl.querySelector('[data-a=ok]').onclick = () => {
      if (!ind || !par) { logLine(S.log, false, 'İki ilacı da seç'); return; }
      let sc = 0;
      if (ind === 'propofol' && F.shock) { notes.push('Şokta tam doz propofol: derin hipotansiyon'); logLine(S.log, false, 'Propofol sonrası tansiyon düşüyor!'); }
      else if (ind === 'midaz') { sc += 2; notes.push('Midazolam RSI için yavaş ve öngörülemez'); }
      else if (ind === 'ketamin' && F.shock) sc += 10; else sc += 8;
      if (par === 'sux' && F.noSux) { notes.push('Süksinilkolin bu hastada kontrendike (hiperkalemi riski) → arrest riski'); ph.sys -= 25; base.hr -= 30; logLine(S.log, false, 'Süksinilkolin sonrası geniş QRS, bradikardi!'); }
      else if (par === 'rok' || par === 'sux') sc += 10; else { sc += 3; notes.push(par === 'vek' ? 'Vekuronyum RSI’da yavaş başlar' : 'Roküronyum 0.6 mg/kg RSI dozu değil: geç gevşeme'); }
      ph.ind = ind === 'midaz' ? null : ind; score.drug = CL(sc, 0, 20);
      ph.preox = false; ph.onset = par === 'sux' ? 45 : par === 'rok' ? 60 : 110; ph.paral = 0;
      logLine(S.log, true, `İlaçlar verildi. Gevşeme bekleniyor (${Math.round(ph.onset)} sn)${apnNC ? ' · nazal kanül 15 L/dk açık' : ''}`);
      laryngo();
    };
  }
  // 5) Laringoskopi
  let lastWarnT = 0;
  function laryngo() {
    st = 'lar'; speed = 3; ph.bag = false; ph.tube = null; L.tube = null; L.tubeAt = null; L.tubeAnim = 0; L.d = 0.1; L.lift = 0; L.bougie = false; attempts++;
    cam.position.set(0, 0.42, -0.95); cam.lookAt(0, 0.12, -0.5);
    const S = panel('ENTÜBASYON · LARİNGOSKOPİ', `Deneme ${attempts}. Fareyi <b>yukarı</b> götür: bıçak ilerler (dil → epiglot → vallekula). <b>Sol tuşu basılı tut</b>: sapın doğrultusunda kaldır (kanırtma yok). Bıçağı sağdan sok, dili sola süpür. Kaldırırken bıçak sabit kalır, fare <b>nişangâhı</b> taşır: glottis görününce nişangâhı ses tellerinin arasına getir, <b>Boşluk / T / sağ tık</b> ile tüpü geçir.`);
    S.ctl.innerHTML = `<div style="font-size:13px;opacity:.85;margin-bottom:6px">B: BURP · U: buji · S (basılı): aspirasyon · M: bırak, maskeyle ventile et</div>
      <button class="btn" data-a="burp">BURP (krikoide geri-yukarı-sağa bası): KAPALI</button><button class="btn" data-a="bou">Buji: KAPALI</button><button class="btn" data-a="suc">Aspirasyon (S basılı)</button><button class="btn" data-a="mask">⛑ Girişimi bırak, maskeyle ventile et (M)</button>${attempts >= 3 ? '<button class="btn" data-a="sga">Supraglottik cihaz (i-gel) yerleştir</button><button class="btn" data-a="cric">Cerrahi krikotirotomi</button>' : ''}`;
    const upB = () => { S.ctl.querySelector('[data-a=burp]').textContent = `BURP (krikoide geri-yukarı-sağa bası): ${L.burp ? 'AÇIK' : 'KAPALI'}`; S.ctl.querySelector('[data-a=bou]').textContent = `Buji: ${L.bougie ? 'AÇIK' : 'KAPALI'}`; };
    S.ctl.querySelector('[data-a=burp]').onclick = () => { L.burp = !L.burp; upB(); };
    S.ctl.querySelector('[data-a=bou]').onclick = () => { L.bougie = !L.bougie; upB(); };
    const sb = S.ctl.querySelector('[data-a=suc]'); sb.onmousedown = () => (L.suct = true); sb.onmouseup = sb.onmouseleave = () => (L.suct = false);
    S.ctl.querySelector('[data-a=mask]').onclick = () => mask(S);
    if (attempts >= 3) { S.ctl.querySelector('[data-a=sga]').onclick = () => rescue('sga'); S.ctl.querySelector('[data-a=cric]').onclick = () => rescue('cric'); }
    setLV(true); hint.textContent = 'Fare: bıçak derinliği (yukarı = derin) ve yanı · sol tuş basılı: kaldır (bıçak sabit, fare nişan alır) · Boşluk/T/sağ tık: tüp';
    L.S = S;
    // basılı değilken fare bıçağı yönetir (derinlik/yan); basılıyken bıçak oturur ve fare yalnız tüp nişangâhını taşır
    lv.onmousemove = (e) => { const r = lv.getBoundingClientRect(); L.mx = ((e.clientX - r.left) / r.width) * LW; L.my = ((e.clientY - r.top) / r.height) * LH; if (L.tubeAt || L.held) return; L.d = CL(1.08 - L.my / LH * 1.12, 0, 1); L.lat = CL((L.mx - 320) / 200 + 0.3, -1, 1); };
    lv.onmousedown = (e) => { if (e.button === 0) L.held = true; };
    lv.onmouseup = (e) => { if (e.button === 0) L.held = false; };
    lv.oncontextmenu = (e) => { e.preventDefault(); tryTube(); };
    keyH = (e) => { if (st !== 'lar' || e.repeat) return; if (e.code === 'KeyB') { L.burp = !L.burp; upB(); } if (e.code === 'KeyU') { L.bougie = !L.bougie; upB(); } if (e.code === 'KeyS') L.suct = true; if (e.code === 'KeyM') mask(S); if (e.code === 'KeyT' || e.code === 'Space') { e.preventDefault(); tryTube(); } };
  }
  addEventListener('keydown', (H.onKey = (e) => keyH && keyH(e)));
  addEventListener('keyup', (H.onKeyUp = (e) => { if (e.code === 'KeyS') L.suct = false; }));
  function mask(S) {
    if (st !== 'lar') return; setLV(false); st = 'mask'; ph.tube = 'bvm'; ph.bag = true; ph.paral = 1;
    logLine(S.log, true, 'Laringoskop çıkarıldı, iki elle maske + orofaringeal airway ile ventilasyon'); speed = 6;
    S.task.innerHTML = 'Maske ventilasyonu: SpO₂ toparlanınca yeni deneme. <b>Bir şeyi değiştir</b>: pozisyon, BURP, buji, aspirasyon.';
    S.ctl.innerHTML = '<button class="btn go" data-a="re">Yeniden dene ▸</button>'; S.ctl.querySelector('[data-a=re]').onclick = () => { if (ph.spo2 < 92) { logLine(S.log, false, 'SpO₂ henüz düşük: ventilasyona devam'); return; } laryngo(); };
  }
  function rescue(k) {
    setLV(false); st = 'done'; ph.tube = 'trachea'; ph.bag = true;
    score.lar = k === 'sga' ? 10 : 8; score.conf = 6;
    notes.push(k === 'sga' ? 'Üç başarısız denemeden sonra supraglottik cihaz: doğru kurtarma adımı (oksijenasyon öncelikli)' : 'Entübe edilemiyor/oksijenlenemiyor: krikotirotomi');
    setTimeout(postInt, 600);
  }
  function tryTube() {
    if (st !== 'lar' || L.tubeAt) return;
    if (ph.paral < 1) { L.warn = 'Kaslar henüz gevşemedi: hasta öğürüyor, ısırıyor'; lastWarnT = performance.now(); return; }
    const k = 0.75 + 0.5 * CL((L.d - 0.3) / 0.5), gx = 320 - L.lat * 26, gy = 275 - 30 * L.lift + (L.burp ? -14 : 0), e = L.e;
    const yE = yEdge(e, gy, k), px = L.mx, py = L.my;
    // glottik üçgen içinde mi?
    const A = [gx, gy - 95 * k], Lp = [gx - 40 * k, gy + 52 * k], Rp = [gx + 40 * k, gy + 52 * k];
    const sgn = (p, a, b) => (p[0] - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (p[1] - b[1]);
    const inTri = (() => { const p = [px, py], d1 = sgn(p, A, Lp), d2 = sgn(p, Lp, Rp), d3 = sgn(p, Rp, A); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); })();
    const visible = py > yE + 4 && L.blood < 0.35, eso = Math.abs(px - gx) < 60 * k && py > gy + 92 * k && py < gy + 150 * k;
    let res = null;
    if (L.d > 0.9) res = 'eso';
    else if (inTri && visible) res = 'trachea';
    else if (eso) res = 'eso';
    else if (L.bougie && Math.abs(px - gx) < 45 * k && Math.abs(py - yE) < 40 * k && e > 0.25) res = Math.random() < 0.85 ? 'trachea' : 'eso';
    else if (Math.abs(px - gx) < 50 * k && Math.abs(py - yE) < 50 * k) res = Math.random() < (e > 0.3 ? 0.3 : 0.1) ? 'trachea' : 'eso';
    if (!res) { L.warn = 'Tüp ucu dokuya çarptı (aritenoid/vallekula travması)'; lastWarnT = performance.now(); score.lar -= 2; return; }
    L.tube = res; L.tubeAt = [px, py]; L.tubeAnim = 0; L.gradeAt = L.grade;
    if (L.bougie) logLine(L.S.log, res === 'trachea', res === 'trachea' ? 'Buji: trakeal halkalarda “tık tık”, karinada takılma hissi → tüp buji üzerinden' : 'Buji takılmadan çok derine gitti (özofagus?)');
    setTimeout(confirmStage, 1300);
  }
  // 6) Doğrulama
  function confirmStage() {
    setLV(false); st = 'conf'; speed = 3; ph.tube = L.tube; ph.bag = false;
    const ideal = male ? 23 : 21;
    const S = panel('ENTÜBASYON · DOĞRULAMA', `Tüpün yerini kanıtla. <b>Altın standart: dalga formlu kapnografi</b> (6 solukta süreğen EtCO₂). Dişte derinliği ayarla, kafı şişir, dinle; gerekirse suprasternal USG.`);
    S.ctl.innerHTML = `<label style="font-size:14px">Dişte derinlik: <b class="dv">${ideal + 3}</b> cm<input type="range" min="17" max="28" value="${ideal + 3}" style="width:100%"></label>
      <button class="btn" data-a="cuff">Kafı şişir (20–30 cmH₂O)</button><button class="btn" data-a="bag">🎈 Balonla ventile et (kapnografi)</button>
      <div style="display:flex;gap:4px"><button class="btn" data-a="epi" style="text-align:center">Epigastrium</button><button class="btn" data-a="sag" style="text-align:center">Sağ akciğer</button><button class="btn" data-a="sol" style="text-align:center">Sol akciğer</button></div>
      <button class="btn" data-a="us">USG: suprasternal transvers</button><canvas class="usc" width="300" height="150" style="display:none;width:300px;border:1px solid #24394b;border-radius:3px;margin-bottom:6px"></canvas>
      <div style="font-size:14px;margin:4px 0">Karar:</div>${pb([['ok', 'Tüp trakeada ve derinlik uygun: sabitle'], ['eso', 'Özofagusta: çıkar, maskeyle ventile et, yeniden dene'], ['ms', 'Sağ ana bronşta: kafı indir, geri çek']])}`;
    let depth = ideal + 3, cuff = false, checked = new Set();
    const sl = S.ctl.querySelector('input'); sl.oninput = () => { depth = +sl.value; S.ctl.querySelector('.dv').textContent = depth; ph.mainstem = ph.tube === 'trachea' && depth >= ideal + 3; };
    ph.mainstem = ph.tube === 'trachea' && depth >= ideal + 3;
    S.ctl.querySelector('[data-a=cuff]').onclick = () => { cuff = true; logLine(S.log, true, 'Kaf şişirildi (manometre 25 cmH₂O)'); };
    S.ctl.querySelector('[data-a=bag]').onclick = () => { if (!ph.bag && ph.tube === 'eso') ph.etco2 = 14; ph.bag = true; checked.add('cap'); logLine(S.log, true, 'Balonla ventilasyon: kapnografiyi izle'); };
    const aus = (k) => { checked.add('aus'); const t = ph.tube === 'eso' ? (k === 'epi' ? 'Epigastriumda “fokurtu”, karın şişiyor' : 'Solunum sesi yok') : k === 'epi' ? 'Epigastrium sessiz' : k === 'sol' && ph.mainstem ? 'SOL tarafta solunum sesi YOK' : 'Solunum sesi var'; logLine(S.log, !/yok|fokurtu|YOK/.test(t), `${{ epi: 'Epigastrium', sag: 'Sağ akciğer', sol: 'Sol akciğer' }[k]}: ${t}`); };
    ['epi', 'sag', 'sol'].forEach((k) => (S.ctl.querySelector(`[data-a=${k}]`).onclick = () => aus(k)));
    S.ctl.querySelector('[data-a=us]').onclick = () => { checked.add('us'); const u = S.ctl.querySelector('.usc'); u.style.display = 'block'; drawETTus(u.getContext('2d'), ph.tube === 'eso'); logLine(S.log, ph.tube !== 'eso', ph.tube === 'eso' ? 'Trakeanın sol arka-yanında ikinci hava gölgesi: ÇİFT TRAKT (özofagus entübasyonu)' : 'Tek hava gölgesi (trakea), özofagus kollabe: trakeal entübasyon'); };
    S.ctl.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => {
      const v = b.dataset.v, truth = ph.tube === 'eso' ? 'eso' : ph.mainstem ? 'ms' : 'ok';
      if (!checked.has('cap')) { logLine(S.log, false, 'Önce kapnografiyle doğrula (balonla ventile et)'); return; }
      if (v !== truth) { score.conf -= 6; notes.push(truth === 'eso' ? 'ÖZOFAGUS ENTÜBASYONU fark edilmedi: düz kapnografi “ölü hastada da tüp trakeadadır” demek değildir' : truth === 'ms' ? 'Sağ ana bronş entübasyonu atlandı' : 'Doğru yerdeki tüp gereksiz yere çekildi'); logLine(S.log, false, 'Yanlış yorum'); }
      if (v === 'eso') { if (truth === 'eso') { score.conf += 4; logLine(S.log, true, 'Doğru: düz kapnografi, epigastrik ses → tüp çıkarıldı'); } ph.tube = 'bvm'; ph.bag = true; st = 'mask'; speed = 6; S.task.innerHTML = 'Maske ventilasyonu. SpO₂ toparlanınca yeniden dene.'; S.ctl.innerHTML = '<button class="btn go" data-a="re">Yeniden dene ▸</button>'; S.ctl.querySelector('[data-a=re]').onclick = () => { if (ph.spo2 < 92) { logLine(S.log, false, 'SpO₂ henüz düşük'); return; } laryngo(); }; return; }
      if (v === 'ms') { depth = ideal; sl.value = ideal; S.ctl.querySelector('.dv').textContent = ideal; ph.mainstem = false; if (truth === 'ms') { score.conf += 6; logLine(S.log, true, `Tüp ${ideal} cm’ye çekildi, iki tarafta ses eşit`); } return; }
      // ok
      if (truth !== 'ok') return;
      let sc = 10 + (cuff ? 3 : 0) + (checked.has('aus') ? 3 : 0) + (checked.has('us') ? 2 : 0) + (Math.abs(depth - ideal) <= 1 ? 4 : 0); if (!cuff) notes.push('Kaf şişirilmedi: aspirasyon/kaçak'); if (Math.abs(depth - ideal) > 1) notes.push(`Derinlik ${depth} cm (hedef ~${ideal} cm dişte)`);
      score.conf = CL(score.conf + sc, -10, 22); const g = L.gradeAt || L.grade;
      score.lar += CL((attempts === 1 ? 24 : attempts === 2 ? 14 : 8) - (toothBroken ? 8 : 0) - Math.max(0, desatT - 20) * 0.15, 0, 24);
      logLine(S.log, true, `Trakeal entübasyon (deneme ${attempts}, görüş CL ${['', 'I', 'II', 'III', 'IV'][g]})`); setTimeout(postInt, 500);
    }));
    hint.textContent = 'Kapnografi: düzenli kare dalga = trakea · düşen/düz çizgi = özofagus (ya da arrest)';
  }
  // suprasternal transvers USG çizimi (lineer prob): trakea + özofagus
  function drawETTus(u, eso) {
    const im = u.createImageData(300, 150), d = im.data;
    for (let y = 0; y < 150; y++) for (let x = 0; x < 300; x++) { const i = (y * 300 + x) * 4; let v = 18 + Math.random() * 30 * (1 - y / 200);
      const tr = Math.hypot((x - 150) / 70, (y - 72) / 44); if (tr < 1 && y > 40) v = y < 78 && Math.abs(tr - 0.95) < 0.07 ? 230 : (y > 70 && Math.abs((y - 70) % 22) < 3 ? 120 * Math.exp(-(y - 70) / 50) : 10);   // trakea: parlak hava-mukoza ön yayı + yankılanma
      for (const s of [-1, 1]) { const th = Math.hypot((x - 150 - s * 92) / 42, (y - 50) / 26); if (th < 1) v = 70 + Math.random() * 40; }   // tiroid lobları
      const es = Math.hypot((x - 205) / 20, (y - 110) / 13); if (es < 1) v = eso ? (Math.abs(es - 0.9) < 0.12 && y < 112 ? 235 : y > 108 && (y - 108) % 9 < 2 ? 140 : 12) : Math.abs(es - 0.8) < 0.2 ? 95 : 55;   // özofagus: kollabe hedef / hava dolu ikinci trakt
      const ca = Math.hypot((x - 255) / 16, (y - 90) / 16); if (ca < 1) v = 8;   // karotis
      d[i] = d[i + 1] = d[i + 2] = Math.min(255, v); d[i + 3] = 255; }
    u.putImageData(im, 0, 0); u.font = 'bold 11px Arial'; u.fillStyle = '#19f0ff'; u.fillText('Trakea', 128, 30); u.fillText(eso ? 'ÇİFT TRAKT' : 'Özofagus', eso ? 222 : 226, 132); u.fillText('Tiroid', 30, 30); u.fillStyle = '#9fb4c6'; u.fillText('lineer · suprasternal', 6, 144);
  }
  // 7) Entübasyon sonrası
  function postInt() {
    st = 'post'; speed = 3; ph.bag = true;
    const vt = Math.round(ibw * 7 / 10) * 10;
    const S = panel('ENTÜBASYON · SONRASI', `Tüp sabitlendi. Ventilatör ve sedasyon (ideal kilo ${ibw} kg):`);
    S.ctl.innerHTML = pb([['a', `VT ${vt} mL (6–8 mL/kg İVA), SS 16, PEEP 5, FiO₂ %100 → SpO₂ 94–98’e göre azalt; fentanil + propofol/midazolam infüzyonu hemen`], ['b', `VT ${Math.round(kg * 10 / 10) * 10} mL (gerçek kilo × 10), SS 12, PEEP 0; sedasyon kas gevşetici bitince`], ['c', 'SS 30, VT 300 mL, FiO₂ %40; sedasyon gerekmez, roküronyum etkisi sürüyor'], ['d', `VT ${vt} mL, SS 16, PEEP 5; sedasyonu hasta hareket edince başlat`]]);
    S.ctl.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => {
      const v = b.dataset.v; score.post = v === 'a' ? 10 : v === 'd' ? 4 : 0;
      if (v !== 'a') notes.push(v === 'd' ? 'Uzun etkili paralizide sedasyon gecikirse “uyanık paralizi” olur' : 'Akciğer koruyucu ventilasyon: ideal kiloya göre 6–8 mL/kg, PEEP ≥ 5');
      end();
    }));
  }
  function end() {
    const sc = total();
    const m = [`Deneme: <b>${attempts}</b> · en düşük SpO₂: <b>${Math.round(minSpo2)}%</b>${desatT > 0 ? ` · %90 altında ${Math.round(desatT)} sn` : ''}${toothBroken ? ' · <b>diş kırıldı</b>' : ''}`];
    m.push(`Hazırlık ${Math.round(score.prep)}/20 · Pozisyon ${Math.round(score.pos)}/15 · Preoks ${Math.round(score.preox)}/15 · İlaç ${Math.round(score.drug)}/20 · Laringoskopi ${Math.round(score.lar)}/24 · Doğrulama ${Math.round(score.conf)}/22 · Ventilatör ${Math.round(score.post)}/10`);
    if (notes.length) m.push(notes.slice(0, 7).map((n) => '• ' + n).join('<br>'));
    st = 'end'; cleanup(); finish((sc / 126) * 100, m.join('<br>'));
  }
  const cleanup = () => { st = 'end'; keyH = null; removeEventListener('keydown', H.onKey); removeEventListener('keyup', H.onKeyUp); lv.remove(); mon.remove(); view.style.overflow = ovf0; };
  H.setCleanup(cleanup);
  window.__procDbg = { cam, scene, ph, L, F, score, get st() { return st; }, pos, applyPose, exposure, tryTube, notes };

  // ================= döngü =================
  let last = performance.now();
  H.setCur({ tick() {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (st === 'end') return;
    physio(dt * speed);
    if (st === 'lar' && !ph.dead) {
      if (!L.tubeAt) { L.lift = CL(L.lift + (L.held ? dt * 1.3 : -dt * 1.6)); }
      if (L.held && L.d < 0.5) { L.tooth += dt; L.warn = 'Kanırtma! Üst kesici dişlere bası: önce vallekulaya ilerle, sonra sapın yönünde kaldır'; lastWarnT = now; if (L.tooth > 1.4 && !toothBroken) { toothBroken = true; notes.push('Bıçakla kaldıraç yapıldı: üst kesici diş kırıldı'); logLine(L.S.log, false, 'Üst kesici diş kırıldı!'); } } else L.tooth = Math.max(0, L.tooth - dt);
      if (L.lat < -0.35 && L.d > 0.4 && now - lastWarnT > 1500) { L.warn = 'Dil bıçağın sağına taştı: bıçağı sağdan sok, dili sola süpür'; lastWarnT = now; }
      if (L.suct) L.blood = Math.max(0, L.blood - dt * 0.6); else if (F.blood) L.blood = Math.min(0.9, L.blood + dt * 0.015);
      L.e = exposure(); L.grade = L.d > 0.9 ? 4 : L.e > 0.8 ? 1 : L.e > 0.55 ? 2 : L.e > 0.28 ? 3 : 4;
      if (L.tubeAt) L.tubeAnim = Math.min(1, L.tubeAnim + dt * 1.4);
      if (now - lastWarnT > 2200) L.warn = ph.spo2 < 90 ? 'SpO₂ < %90: bırak ve maskeyle ventile et (M)' : '';
      drawLV(now);
    }
    drawMon(dt);
  } });
  prep();
}
