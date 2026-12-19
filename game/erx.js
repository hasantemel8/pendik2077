// ACİL SERVİS DİNAMİKLERİ
//  · bekleyen hasta kötüleşir: dosyası açılmayan hastanın vitalleri triyaj rengine göre zamanla bozulur, monitör alarm verir, Ece haber verir
//  · stabil pnömotoraks beklerken tansiyon pnömotoraksa döner
//  · kaynaklar sınırlı: yoğun bakım yatağı, 0 Rh(−) kan, BT sırası, ameliyathane salonu
//  · kırmızı alan doluyken çoklu travma gelir: hangi hastaları sarı alana kaydıracağına sen karar verirsin (clinic.mci)
import { CASES } from './cases.js';

const STEP = { 'KIRMIZI': [70, 160, 270], 'SARI': [170, 340, 540] };   // kötüleşme eşikleri (sn, dosya açılmadan bekleme)
const PNX_STABLE = new Set(['n_pnx', 'x_efast_pnx']);
const sysOf = (bp) => parseInt(bp) || 120, diaOf = (bp) => parseInt(String(bp).split('/')[1]) || 80;

export function createERX(G) {
  const R = { yb: 2, ybMax: 4, kan: 8, kanMax: 10, bt: 0, or: 0, ybBack: [], kanT: 0 };
  let beepT = 0, mciT = 240 + Math.random() * 240;
  const C = () => G.clinic;
  const bedNo = (p) => (G.interior && G.interior.beds ? G.interior.beds.indexOf(p.bed) + 1 : 0);
  const tri = (v, c) => { const [hr, bp, sp] = v || []; const sys = sysOf(bp); if (sp < 90 || sys < 90 || hr > 130 || hr < 45) return 'KIRMIZI'; if (sp < 94 || sys > 180 || hr > 110 || hr < 55) return 'SARI'; return 'YEŞİL'; };
  const toast = (t, m, k = 'bad') => G.hud && G.hud.toast && G.hud.toast(t, m, k);

  function vitAt(c, l) {
    const [hr, bp, sp, t] = c.vit || [84, '124/78', 97, 36.8];
    const s = Math.max(60, sysOf(bp) - 13 * l), d = Math.max(35, diaOf(bp) - 8 * l);
    const h = +hr || 84;   // bradikardide nabız daha da düşer, diğerlerinde taşikardi artar
    return [h < 60 ? Math.max(28, h - 6 * l) : Math.min(165, h + 13 * l), `${s}/${d}`, Math.max(76, (+sp || 97) - 3 * l), t];
  }
  // klinik kartı bu vitali gösterir
  const vitOf = (c, p) => (p && p.dvC === (c && c.id) && p.dv ? p.vitNow : c && c.vit);

  function worsen(p) {
    const c = p.c; p.dv = (p.dvC === c.id ? p.dv || 0 : 0) + 1; p.dvC = c.id; p.vitNow = vitAt(c, p.dv);
    p.bed.vit = p.vitNow; p.bed.flash = true;
    const [hr, bp, sp] = p.vitNow, n = bedNo(p);
    // stabil pnömotoraks: beklerken tansiyon pnömotoraksa döner
    if (p.dv >= 2 && PNX_STABLE.has(c.id)) {
      const tp = CASES.find((x) => x.id === 'x_tansiyon_pnx');
      if (tp) {
        p.c = tp; p.dv = 0; p.dvC = null; p.bed.vit = tp.vit; p.bed.case = tp;
        toast('HEMŞİRE ECE · ACİL', `Hocam ${n} numara! Pnömotorakslı hasta bekliyordu, şimdi SpO₂ ${tp.vit[2]}, tansiyon ${tp.vit[1]}, trakea kaymış, boyun venleri dolgun. Tansiyon pnömotoraksa döndü!`);
        G.audio.beep && G.audio.beep(1400, 0.25, 0.08); return;
      }
    }
    toast('HEMŞİRE ECE · MONİTÖR ALARMI', `Hocam ${n} numaradaki hasta kötüleşiyor: nabız ${hr}, tansiyon ${bp}, SpO₂ %${sp}. ${p.dv >= 3 ? 'Hemen bakmanız lazım!' : 'Bekletmeyelim.'}`);
  }

  function update(dt) {
    const cl = C(); if (!cl) return;
    const k = G.inHospital ? 1 : 0.35;   // dışarıdayken de zaman işler (daha yavaş)
    let alarm = 0, occ = 0, bedsN = 0;
    for (const p of cl.patients) {
      if (p.kind !== 'bed') continue; bedsN++;
      if (!p.c || p.away > 0 || p.reserved || p.sup) continue;
      occ++;
      if (p.openedC === p.c.id) continue;   // doktor dosyayı açtı: bakımda, kötüleşme durur
      if (p.wtC !== p.c.id) { p.wtC = p.c.id; p.wt = 0; }
      p.wt += dt * k;
      const th = STEP[tri(p.c.vit, p.c)] || (PNX_STABLE.has(p.c.id) ? STEP.SARI : null); if (!th) continue;
      const lv = th.filter((s) => p.wt >= s).length, cur = p.dvC === p.c.id ? p.dv || 0 : 0;
      if (lv > cur) worsen(p);
      if ((p.dvC === p.c.id ? p.dv : 0) >= 2) alarm++;
    }
    // monitör alarmı (kırmızı alanda iki ve üzeri kötüleşme)
    if (alarm && G.inHospital && !G.modal && (beepT -= dt) <= 0) { beepT = 1.1; G.audio.beep && (G.audio.beep(960, 0.12, 0.05), setTimeout(() => G.audio.beep(960, 0.12, 0.05), 180)); }
    // kaynaklar zamanla açılır
    R.bt = Math.max(0, R.bt - dt); R.or = Math.max(0, R.or - dt);
    R.ybBack = R.ybBack.filter((t) => { if (G.t >= t) { R.yb = Math.min(R.ybMax, R.yb + 1); return false; } return true; });
    if ((R.kanT += dt) >= 150) { R.kanT = 0; R.kan = Math.min(R.kanMax, R.kan + 1); }
    // kırmızı alan doluyken çoklu travma
    if (G.inHospital && !G.modal && !G.clinicOpen && !G.cine) {
      mciT -= dt;
      if (mciT <= 0) { if (occ >= bedsN - 1 && bedsN >= 6 && cl.mci) { cl.mci(); mciT = 900 + Math.random() * 600; } else mciT = 60; }
    }
  }

  function opened(p) {
    if (!p.c) return;
    if (p.openedC !== p.c.id) { p.openedC = p.c.id; p.lateDv = p.dvC === p.c.id ? p.dv || 0 : 0; if (p.bed) p.bed.flash = false; }
    // BT sırası: bu hastanın görüntülemesi sıraya girer
    if (p.btC !== p.c.id) { p.btC = p.c.id; const needBT = !!p.c.img || /\bBT\b|tomografi/i.test((p.c.steps || []).map((s) => s.o[s.c]).join(' ')); p.btReady = needBT ? G.t + 25 + Math.min(90, R.bt * 0.5) : 0; if (needBT) R.bt += 60; }
  }
  const btLeft = (p) => Math.max(0, (p.btReady || 0) - G.t);

  // vaka bitti: kaynak tüketimi ve gecikme bedeli. Döndürür: ek bekleme süresi (yatak boşalmaz)
  function finished(p, c, okD) {
    let hold = 0; const T = [c.story, ...(c.steps || []).map((s) => s.o[s.c])].join(' ');
    if (p.lateDv >= 2) { G.repAdd && G.repAdd('hosp', -1); toast('KALİTE', `Hasta dosyası açılmadan önce ${p.lateDv} kez kötüleşti. Kırmızı alanda bekleyen hastayı önce gör.`); }
    if (!okD) return 0;
    if (/kanama|hemoraj|transfüzyon|eritrosit|masif/i.test(T)) {
      if (R.kan >= 2) R.kan -= 2;
      else { G.repAdd && G.repAdd('hosp', -1); toast('KAN BANKASI', '0 Rh(−) kan kalmadı. Kan grubuna uygun çapraz karşılaştırmalı kan hazırlanana kadar hasta acilde bekleyecek.'); hold += 60; }
    }
    if (/yoğun bakım|YB\b|koroner yoğun/i.test(T) && c.ok === 'yatis') {
      if (R.yb > 0) { R.yb--; R.ybBack.push(G.t + 600); }
      else { toast('YATAK YÖNETİMİ', 'Yoğun bakımda boş yatak yok. Hasta yer açılana kadar kırmızı alanda yoğun bakım hastası olarak bekliyor (yatak dolu).'); hold += 150; }
    }
    if ((c.dispo === 'ameliyat' || /ameliyat|laparotomi|debridman|embolektomi|dekompresyon|onarım|eksplorasyon/i.test(T)) && c.ok === 'yatis') {
      if (R.or > 0) { toast('AMELİYATHANE', `Salonlar dolu; hasta ${Math.ceil(R.or / 60)} dk sonra ameliyata alınacak. O zamana kadar acilde.`); hold += Math.min(180, R.or * 0.5); }
      R.or += 300;
    }
    return hold;
  }
  const resHtml = () => `<div class="sub" style="margin-top:8px;font-size:12px;line-height:1.5;opacity:.85">YB ${R.yb}/${R.ybMax} boş · 0 Rh(−) ${R.kan} ü · BT sırası ${R.bt > 0 ? Math.ceil(R.bt / 60) + ' dk' : 'boş'} · Ameliyathane ${R.or > 0 ? Math.ceil(R.or / 60) + ' dk dolu' : 'boş salon var'}</div>`;

  return { R, update, opened, finished, vitOf, btLeft, resHtml, tri };
}
