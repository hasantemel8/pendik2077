// BİR DOKTOR, İKİ HAYAT — sokaktaki çatışmanın yaralıları ACİL'e düşer.
// Sokakta vurulanların bir kısmı hayatta kalır; 112 onları ~1 dk sonra Marvard Acil'e getirir (sedye hattı).
// Hastayı sen vurduysan seni tanıyabilir: iyi tedavi → "hayal gördüm" der; kötü tedavi → ifadesinde seni suçlar.
// Çete üyesiyse arkadaşları koridorda bekler: kurtarırsan teşekkür parası, kaybedersen intikam.

const ab = [
  ['Kurşunu cımbızla çıkarıp hatıra olarak hastaya ver', 'Hasta kurşunu boynuna kolye yaptı. Adli tabip seni aradı, sesi hiç hoş değildi.'],
  ['Yarayı bantla kapat, “sokakta bunlar olur” de', 'Bant tuttu, tansiyon tutmadı. Başhekim koridorda seni bekliyor.'],
];

export const GSW = [
  {
    id: 'gsw1', age: 27, sex: 'Erkek', cc: 'Sağ uyluktan ateşli silah yaralanması', quote: '“Bacağım… ıslak, her yer ıslak!”',
    vit: [138, '84/50', 95, 36.1], look: 'soluk', ok: 'yatis', k: 'Damar Cerrahisi', ecg: null, ecgImg: null, abx: ab,
    story: 'Sahil yolundaki çatışmadan 112 ile getirildi. Sağ uyluk iç yüzünde giriş deliği, pantolon kanla ıslanmış; yaradan nabız gibi atan parlak kırmızı kanama var. Ayak bileğinde nabız zayıf.',
    steps: [
      { q: 'İlk yapılacak müdahale nedir?', o: ['Yaraya sıkı direkt bası ve yaranın 5–8 cm proksimaline turnike', 'Önce bacak röntgeni çekmek', 'Yarayı serum fizyolojikle yıkayıp gazlı bezle kapatmak', 'Kurşunu bulmak için yarayı eksplore etmek'], c: 0, f: 'Ekstremitede hayatı tehdit eden arteriyel kanamada öncelik kanamayı durdurmaktır (önce C, sonra ABC): direkt bası ve proksimal turnike. Görüntüleme kanama kontrolünden sonra gelir.' },
      { q: 'Turnikeye rağmen nabız 140, TA 78/45. Sıvı/kan desteği nasıl olmalı?', o: ['2 litre kristaloid hızlıca, sonra bakarız', 'Masif transfüzyon protokolü (eritrosit:TDP:trombosit ≈ 1:1:1) ve ilk 3 saatte traneksamik asit', 'Yalnız albümin', 'Vazopresör başlayıp sıvı kısıtlamak'], c: 1, f: 'Hemorajik şokta fazla kristaloid koagülopatiyi ve hipotermiyi kötüleştirir. Dengeli kan ürünü (1:1:1) ve yaralanmadan sonraki ilk 3 saatte traneksamik asit sağkalımı artırır.' },
    ],
  },
  {
    id: 'gsw2', dispo: 'ameliyat', age: 34, sex: 'Erkek', cc: 'Sol göğüsten ateşli silah yaralanması, nefes darlığı', quote: '“Nefes… alamıyorum…”',
    vit: [132, '86/54', 84, 36.4], look: 'siyanotik', ok: 'yatis', k: 'Göğüs Cerrahisi', ecg: null, ecgImg: null, abx: ab,
    story: 'Kurtköy yolundaki bir hesaplaşmadan getirildi. Sol 4. interkostal aralıkta giriş deliği. Sol hemitoraksta solunum sesi alınmıyor, perküsyonda hipertimpanik ses; boyun venleri dolgun, trakea sağa itilmiş.',
    steps: [
      { q: 'En olası tanı ve hemen yapılacak işlem?', o: ['Pnömoni; antibiyotik başla', 'Tansiyon pnömotoraks; röntgen beklemeden iğne ya da parmak dekompresyonu, ardından göğüs tüpü', 'Kalp krizi; aspirin ver', 'Panik atak; sakinleştir'], c: 1, f: 'Tansiyon pnömotoraks klinik bir tanıdır: hipotansiyon, solunum sesi kaybı, hipertimpani, trakea deviasyonu. Görüntüleme beklenmez; dekompresyon yapılır (erişkinde 4.–5. interkostal aralık, ön/orta aksiller hat) ve göğüs tüpü takılır.' },
      { q: 'Göğüs tüpü takılınca hemen 1600 mL kan geldi, hasta hâlâ hipotansif. Ne yaparsın?', o: ['Tüpü klempleyip sabaha kadar izlemek', 'Masif hemotoraks: kan ürünleriyle resüsitasyon ve acil torakotomi için göğüs cerrahisi', 'Tüpü çekip yeniden takmak', 'Taburcu edip poliklinik kontrolü vermek'], c: 1, f: 'Tüp takılınca hemen ≥1500 mL kan gelmesi ya da saatte >200 mL süren drenaj masif hemotoraks demektir: cerrahi (torakotomi) endikasyonu vardır.' },
    ],
  },
  {
    id: 'gsw3', age: 22, sex: 'Erkek', cc: 'Sol kolda kurşun sıyırması', quote: '“Abi bir şey yok, sadece sıyırdı, hemen çıkayım.”',
    vit: [96, '128/78', 99, 36.8], look: 'huzursuz', ok: 'taburcu', k: 'Acil Tıp', ecg: null, ecgImg: null, abx: ab,
    story: 'Yenişehir’deki kargaşada kolunu kurşun sıyırmış. Sol üst kol dış yüzünde 4 cm’lik yüzeyel, kirli bir yara var; giriş-çıkış deliği yok. Distal nabızlar, his ve motor fonksiyon normal. Son tetanoz aşısını hatırlamıyor.',
    steps: [
      { q: 'Nörovasküler muayene normal. Yaraya ne yapılır?', o: ['Bol irrigasyon ve debridman; kirli olduğu için gerekirse geciktirilmiş kapama', 'Yıkamadan hemen sıkı sütür', 'Yaraya toz antibiyotik serpip açık bırakmak', 'Yalnız buz uygulamak'], c: 0, f: 'Ateşli silah sıyrıkları kirli yara kabul edilir: bol basınçlı irrigasyon ve debridman yapılır. Kontamine yaralarda primer kapama yerine açık bırakma ya da geciktirilmiş primer kapama tercih edilir.' },
      { q: 'Aşı öyküsü bilinmiyor, yara kirli. Tetanoz profilaksisi?', o: ['Gerek yok', 'Yalnız tetanoz immünglobulini', 'Tetanoz-difteri aşısı (Td) ve tetanoz immünglobulini birlikte', 'Bir hafta sonra kontrolde karar verilir'], c: 2, f: 'Aşı öyküsü bilinmeyen ya da 3 dozdan az aşılı hastada kirli/büyük yarada hem Td aşısı hem tetanoz immünglobulini (TIG) yapılır.' },
    ],
  },
];

import * as THREE from 'three';
import { makeMarker } from './missions.js';
import { humanModel } from './assets.js';

// Kayıt dışı hasta: çete arka kapıya yaralı getirir; dosya açmadan, kimseye görünmeden tedavi et.
const BACK = new THREE.Vector3(97, 0, -73);

export function createTwoLives(G) {
  const queue = [];
  let job = null, nextJob = 150 + Math.random() * 120;
  function startJob() {
    // gizli tedavi: hasta stabil, yüzeyel yara · basit pansuman ve aşıyla gönderilebilecek tablo (ağır hasta arka kapıda tedavi edilmez)
    const c = { ...GSW[2], id: 'gsw_kd', vit: [88, '126/80', 99, 36.7], look: 'huzursuz',
      story: 'Arka kapıya kendi ayağıyla yürüyerek getirildi. Sol üst kol dış yüzünde kurşunun sıyırdığı 4 cm’lik yüzeyel, kirli bir yara var; giriş-çıkış deliği yok, kanama sızıntı şeklinde ve bası ile durmuş. Distal nabızlar, his ve motor fonksiyon normal. Bilinci açık, solunumu rahat. Son tetanoz aşısını hatırlamıyor.' };
    c.quote = '“Doktor, kayıt yok, polis yok. Kurtar onu, paran hazır.”';
    const g = new THREE.Group(); G.scene.add(g);
    const pt = humanModel('ped', { shirt: 0x1d1d1d, pants: 0x2a2a35 }); pt.pose('Idle', 0); pt.root.rotation.set(-Math.PI / 2, 0, 0.3); pt.root.position.set(BACK.x, 0.12, BACK.z); g.add(pt.root);
    const guards = [[-1.4, 1.2], [1.5, 0.9]].map(([dx, dz]) => { const h = humanModel('ped', { shirt: 0x111111, pants: 0x111111 }); h.root.position.set(BACK.x + dx, 0, BACK.z + dz); h.root.rotation.y = Math.PI; h.play('Idle', 0); g.add(h.root); return h; });
    job = { c, g, pt, guards, t: 100, marker: makeMarker(G, BACK, '#ff3b5c', 2.2, 'KAYIT DIŞI') };
    G.audio && G.audio.chime && G.audio.chime();
    G.hud.toast('GİZLİ NUMARA', '“Doktor, hastanenin arka köşesindeyiz. Kardeşim vuruldu. Kayıt açarsan hepimiz yanarız.” (100 sn)', 'bad');
  }
  function endJob(msg, kind) {
    if (!job) return; G.scene.remove(job.g); job.marker.remove(); job = null; nextJob = 300 + Math.random() * 180;
    if (msg) G.hud.toast('KAYIT DIŞI', msg, kind);
  }
  let lastArrival = -999, deck = [];
  const draw = () => { if (!deck.length) deck = [0, 1, 2].sort(() => Math.random() - 0.5); return GSW[deck.pop()]; };

  return {
    // people.js → kill(): sokakta vurulan biri
    casualty(ped, byPlayer) {
      if (!ped || ped.blast) return;
      if (G.interior && G.interior.contains && G.interior.contains(ped.pos)) return;
      if (queue.length >= 2 || Math.random() > (byPlayer ? 0.4 : 0.3)) return;
      queue.push({ due: G.t + 45 + Math.random() * 40, byPlayer, gang: !!ped.gang, cop: !!ped.cop });
    },
    update(dt = 0) {
      for (const h of job ? job.guards : []) h.update(dt);
      if (job && !G.clinicOpen) { job.t -= dt; if (job.t <= 0) { endJob('Yaralıyı götürdüler. Çete arıyor: “Bize sırtını döndün doktor.”', 'bad'); G.vendetta = (G.vendetta || 0) + 1; G.repAdd && G.repAdd('street', -6); } }
      if (!job && !G.clinicOpen && !(G.missions && G.missions.active) && !(G.wanted > 0) && (nextJob -= dt) <= 0) startJob();
      if (!queue.length || !G.stretch || !G.stretch.forceArrival) return;
      const q = queue[0];
      if (G.t < q.due || G.t - lastArrival < 50) return;
      const base = draw();
      const c = { ...base };
      if (q.byPlayer) c.quote = '“Sen… seni tanıyorum… o sokakta… sendin!”';
      const meta = {
        tag: q.cop ? ['POLİS · ATEŞLİ SİLAH', '#4aa3ff'] : ['ATEŞLİ SİLAH', '#ff3b5c'],
        onResult: (r) => this.result(q, r),
      };
      if (!G.stretch.forceArrival(c, meta)) return;          // boş sedye yoksa sonra dene
      queue.shift(); lastArrival = G.t;
      G.audio && G.audio.chime && G.audio.chime();
      G.hud.toast('112 · MARVARD ACİL', q.byPlayer ? 'Sokaktaki çatışmadan bir yaralı geliyor… Tarif edilen saldırgan beyaz önlüklüymüş.' : 'Çatışmadan ateşli silah yaralısı getiriliyor. KIRMIZI ALAN hazırlansın!', 'bad');
    },
    result(q, r) {
      const good = r && r.okD && r.correct >= Math.ceil((r.n || 2) / 2);
      if (q.byPlayer) {
        if (good) { G.wanted = Math.max(0, (G.wanted || 0) - 1); G.hud.toast('HASTA', '“Kusura bakma doktor… kafam karışmış. Beni vuran sen olamazsın.” Şüpheler dağıldı.', 'good'); }
        else G.crime && G.crime(2, 'Yaralı hasta ifadesinde doktoru suçladı');
      }
      if (q.gang) {
        if (good) { G.money = (G.money || 0) + 1500; G.hud.toast('KORİDOR', 'Çetenin adamları zarfı bıraktı: “Kardeşimizi kurtardın, doktor.” +₺1500', 'good'); G.repAdd && G.repAdd('street', 5); G.vendetta = Math.max(0, (G.vendetta || 0) - 1); }
        else { G.hud.toast('KORİDOR', 'Çete üyeleri koridorda bağırıyor: “Bunun hesabını sokakta soracağız!”', 'bad'); G.vendetta = (G.vendetta || 0) + 1; }
      }
      if (q.cop && good) G.hud.toast('EMNİYET', 'Yaralı polis memuru kurtuldu. Amiri teşekkür etti.', 'good');
    },
    interact(pos, pressed) {
      if (!job || pos.distanceTo(BACK) > 2.6) return null;
      if (pressed) {
        const p = { kind: 'sedye', obj: job.pt.root, at: BACK, c: job.c, away: 0 };
        p.onDone = (r) => {
          const good = r && r.okD && r.correct >= Math.ceil((r.n || 2) / 2);
          if (good) { G.money = (G.money || 0) + 3000; G.audio.money && G.audio.money(); endJob('Yaralı kurtuldu, kimse görmedi. Zarf cebinde: +₺3000', 'good'); G.repAdd && G.repAdd('street', 8); }
          else { G.crime && G.crime(1, 'Kayıt dışı tedavi'); endJob('Yara iyi temizlenmedi ve aşı yapılmadı; iki gün sonra enfekte kol ile başka bir hastaneye düştü, olay duyuldu.', 'bad'); G.vendetta = (G.vendetta || 0) + 1; G.repAdd && G.repAdd('street', -6); }
        };
        G.clinic.startCase(p);
      }
      return `<b>E</b> kayıt dışı yaralıyı tedavi et · <span style="opacity:.8">${Math.ceil(job.t)} sn</span>`;
    },
    get job() { return job; },
    forceJob() { nextJob = 0; },
    get pending() { return queue.length; },
  };
}
