// HİKÂYE: "Beyaz Önlük, Kirli Para"
// Dr. Deniz, kardeşinin yurt dışındaki karaciğer nakli için Kaynarca'nın tefecisi "Kartal" Cemil Baran'dan borç aldı.
// Borç ödenmedikçe gece nöbetleri ikiye bölünür: hastanede nadir vakalar, sokakta Kartal'ın kirli işleri.
// Bütün kişi ve kurumlar hayal ürünüdür.
import * as THREE from 'three';
import { GunRig } from './weapons.js';
import { createVO } from './vo.js';
import { createSceneBG } from './scenebg.js';
import { makeMarker } from './missions.js';
import { humanModel } from './assets.js';
import { XS, ZS, SEA } from './world.js';

/* ---------------- karakterler ---------------- */
const WHO = {
  sedat: { name: 'SEDAT "SAKAL"', role: "Kartal'ın sağ kolu", c: '#ff9a1a' },
  kartal: { name: 'KARTAL CEMİL', role: 'Kaynarca\'nın babası', c: '#ff3355' },
  ece: { name: 'HEMŞİRE ECE', role: 'Marvard Acil', c: '#19f0ff' },
  aylin: { name: 'KOMİSER AYLİN', role: 'Pendik Asayiş', c: '#3a8cff' },
  kaptan: { name: 'KAPTAN', role: 'Liman Çetesi', c: '#7dff6a' },
  deniz: { name: 'DR. DENİZ', role: 'sen', c: '#e8e8ff' },
  nuri: { name: 'BAKKAL NURİ', role: 'borçlu', c: '#ffd84a' },
  arda: { name: 'ARDA', role: 'kardeşin', c: '#9fe870' },
  kurye: { name: 'KURYE', role: 'Kartal\'ın adamı', c: '#c9a86a' },
  polis: { name: 'POLİS MEMURU', role: 'Pendik Asayiş', c: '#6aa8ff' },
  kartalci: { name: 'KARTAL\'IN ADAMI', role: 'Kaynarca', c: '#ff6a55' },
  dilara: { name: 'ASİSTAN DİLARA', role: 'Acil Tıp · 1. yıl', c: '#7fe0ff' },
  berk: { name: 'ASİSTAN BERK', role: 'Acil Tıp · 1. yıl', c: '#7fe0ff' },
};
import { CREW } from './crew.js';
for (const [k, v] of Object.entries(CREW)) WHO[k] = { name: v.name, role: v.role, c: v.c };
const LIMAN = { skin: 0xc89070, shirt: 0x1c2a44, pants: 0x14161c, shoes: 0x0e0e0e, hair: 0x15100c };
const KAPTAN_C = { skin: 0xb88a68, shirt: 0xe6e2d6, pants: 0x1a2440, shoes: 0x2a1a10, hair: 0x9a9a98 };   // beyaz gömlek, kır saç: kalabalıkta ayırt edilsin
const KARTAL = { skin: 0xd0a080, shirt: 0x0d0d0f, pants: 0x0d0d0f, shoes: 0x050505, hair: 0x0a0806 };

/* ---------------- hikâyeye bağlı nadir vakalar ---------------- */
const SC = {
  s_arda: {
    id: 'HİKÂYE · ARDA', age: 27, sex: 'Erkek', k: 'Nakil Polikliniği / Gastroenteroloji', ok: 'taburcu', cc: 'Ellerinde titreme, baş ağrısı',
    quote: '“Abi, kontrole geldim… iki gündür ellerim titriyor, kafam zonkluyor.”', vit: [92, '148/92', 98, 36.9],
    story: 'Kardeşin Arda. Üç yıl önce karaciğer nakli oldu, günde iki kez takrolimus kullanıyor. Beş gün önce özel bir klinikte sinüzit için klaritromisin başlanmış. İki gündür ellerinde ince titreme ve baş ağrısı var. Ateşi yok, bilinci açık, nörolojik muayenesi titreme dışında normal; sarılık yok. Tahliller: takrolimus çukur düzeyi 18 ng/mL (hedefi 5–8), kreatinin 1,6 mg/dL (bazal 1,1), K 5,3 mmol/L, Mg 1,5 mg/dL; karaciğer testleri normal.',
    steps: [
      { q: 'Tablonun en olası nedeni?', o: ['Klaritromisinin CYP3A4\'ü baskılamasıyla takrolimus toksisitesi', 'Akut hücresel rejeksiyon', 'CMV reaktivasyonu', 'Hepatik ensefalopati'], c: 0, f: 'Makrolidler (özellikle klaritromisin) CYP3A4 ve P-gp\'yi inhibe eder ve takrolimus düzeyini birkaç katına çıkarır. Titreme, baş ağrısı, kreatinin artışı, hiperkalemi ve hipomagnezemi takrolimus toksisitesinin tipik bulgularıdır. Karaciğer testleri normal, bu yüzden rejeksiyon beklenmez.' },
      { q: 'Doğru yönetim hangisi?', o: ['Klaritromisini kes, nakil ekibiyle takrolimusun dozunu geçici azalt ya da bir doz atla, 24–48 saatte düzey ve kreatinini tekrarla', 'Takrolimusu tamamen kes, yüksek doz steroid başla', 'Rejeksiyonu önlemek için takrolimus dozunu artır', 'Hemen hemodiyalize al'], c: 0, f: 'Etkileşimi yapan ilaç kesilir, doz nakil ekibiyle birlikte ayarlanır ve düzey yakından izlenir. İmmünsüpresyonu tamamen kesmek rejeksiyon riski doğurur. Takrolimus diyalizle temizlenmez.' },
      { q: 'Sinüzit tedavisine nasıl devam edilir?', o: ['Etkileşimi olmayan amoksisilin-klavulanata geç', 'Eritromisine geç', 'Tedaviye flukonazol ekle', 'Rifampisine geç'], c: 0, f: 'Eritromisin ve azoller de CYP3A4 inhibitörüdür, düzeyi daha da yükseltir. Rifampisin ise güçlü bir indükleyicidir: düzeyi düşürür ve rejeksiyona yol açabilir. Amoksisilin-klavulanatın anlamlı bir etkileşimi yoktur.' },
      { q: 'Taburcu ederken hangi öneri doğru?', o: ['Yeni ilaçtan ve greyfurttan önce nakil ekibine danış; ateş, sarılık ya da idrarda azalma olursa hemen gel; yarın nakil polikliniği kontrolü', 'Ağrı için düzenli ibuprofen kullan', 'Bu hafta canlı aşılarını tamamla', 'Takrolimus düzeyini yılda bir kez ölçtürmen yeterli'], c: 0, f: 'Greyfurt da CYP3A4\'ü inhibe eder. NSAİİ, kalsinörin inhibitörüyle birlikte böbreğe zarar verir. Bağışıklığı baskılanmış hastaya canlı aşı yapılmaz. İlaç düzeyi düzenli izlenir.' },
    ],
  },
  s_tamp: {
    id: 'HİKÂYE · TOLGA', dispo: 'ameliyat', age: 24, sex: 'Erkek', k: 'Kalp-Damar Cerrahisi', ok: 'yatis', cc: 'Göğüsten ateşli silah yarası',
    quote: '“Doktor, amcam ‘kayda girmesin’ dedi… nefes alamıyorum…”', vit: [134, '78/52', 93, 36.1],
    story: "Tolga, Kartal'ın yeğeni. Takım elbiseli iki adam onu arka kapıdan sürükleyerek getirdi. Sol 4. interkostal aralıkta, sternumun hemen solunda tek bir giriş deliği var, çıkış yok. Boyun venleri dolgun, kalp sesleri uzaktan geliyor gibi; solunum sesleri iki tarafta da duyuluyor, trakea orta hatta. 500 mL kristaloide rağmen tansiyon düşüyor.",
    steps: [
      { q: 'Yatak başında ilk tanısal adım hangisi?', o: ['E-FAST: önce subksifoid kalp penceresi', 'Hemen sağ 2. interkostal iğne dekompresyonu', 'Kontrastlı toraks BT anjiyografi', 'Sol tüp torakostomi, drenaja göre karar'], c: 0, f: 'Beck triadı (hipotansiyon, juguler dolgunluk, derin kalp sesleri) ve parasternal penetran yara perikard tamponadını düşündürür. Solunum sesleri iki tarafta da var, trakea orta hatta: tansiyon pnömotoraks olası değil. Stabil olmayan hasta BT\'ye gitmez.' },
      { q: 'FAST: perikardda sıvı, sağ ventrikül diyastolde çöküyor. Sıradaki doğru yaklaşım?', o: ['Hemen ameliyathane (sternotomi); beklerken köprü olarak USG eşliğinde perikardiyosentez', 'Perikardiyosentez yap, drenaj iyiyse serviste izle', 'Bol kristaloid ve noradrenalinle stabilize edip BT\'ye götür', 'Sol tüp torakostomi, çıkan kana göre torakotomi kararı'], c: 0, f: 'Penetran kalp yaralanmasında kesin tedavi cerrahi onarımdır. Perikardiyosentez yalnızca ameliyathaneye kadar zaman kazandırır, pıhtılaşmış kanı çoğu zaman boşaltamaz.' },
      { q: 'Hasta yolda nabızsızlaştı (yaşam bulgusu 2 dk önce vardı). Ne yaparsın?', o: ['Acil servis torakotomisi: sol anterolateral, perikardiyotomi', 'Standart İYD, 3–5 dk\'da bir adrenalin, şoklanabilir ritim varsa defibrilasyon', 'İki taraflı iğne dekompresyonu, kompresyona devam', 'Mekanik KPR cihazı takıp masif transfüzyonla ameliyathaneye'], c: 0, f: 'Penetran göğüs travmasında tanıklı arrest ve yakın zamanda yaşam bulgusu varsa resüsitatif torakotomi en iyi sonucu verir. Göğüs kompresyonu tamponadda kalbi dolduramaz.' },
      { q: 'Masif transfüzyon protokolünde doğru yaklaşım hangisi?', o: ['ES:TDP:trombosit 1:1:1, ilk 3 saatte traneksamik asit 1 g, iyonize kalsiyumu izle', 'Önce 2 L kristaloid, cevap yoksa eritrosit', 'Yalnız eritrosit; INR 1,5\'i geçince TDP ekle', 'ES:TDP 4:1; kalsiyum ancak EKG değişirse'], c: 0, f: 'Hasarı sınırlayan resüsitasyonda dengeli ürün oranı, erken TXA ve sitrata bağlı hipokalsemiyi düzeltmek mortaliteyi azaltır; büyük hacimli kristaloid koagülopatiyi kötüleştirir.' },
    ],
  },
  s_meth: {
    id: 'HİKÂYE · SAHTE RAKI', age: 31, sex: 'Erkek', k: 'Toksikoloji / Nefroloji', ok: 'yatis', cc: '“Gözlerimin önünde kar yağıyor”',
    quote: '“Düğünde masaya Kaynarca\'dan rakı gelmişti… Dün akşam içtik.”', vit: [108, '132/80', 97, 36.8],
    story: 'Aynı düğünden bu gece üçüncü hasta. Yaklaşık 18 saat önce içki içmiş; karın ağrısı, bulantı ve giderek kötüleşen bulanık görme var. Pupiller geniş, ışığa tepkisi zayıf; derin ve hızlı soluyor. Kan gazı: pH 7,06, HCO₃ 6, anyon açığı 29, ölçülen ve hesaplanan ozmolarite arasındaki fark 34, laktat 2,0. İdrarda kristal yok.',
    steps: [
      { q: 'En olası tanı?', o: ['Metanol zehirlenmesi', 'Etilen glikol zehirlenmesi', 'Alkolik ketoasidoz', 'Salisilat zehirlenmesi'], c: 0, f: 'Yüksek anyon açığı ve yüksek ozmolar açık, birkaç saat sonra ortaya çıkan görme bulgularıyla birlikte metanolü düşündürür. Etilen glikolde göz değil böbrek tutulur ve idrarda kalsiyum oksalat kristali görülür.' },
      { q: 'Antidot tedavisi hangisi?', o: ['Fomepizol 15 mg/kg yükleme; yoksa IV ya da oral etanol', 'pH 7,35 olana dek tek başına sodyum bikarbonat', 'Aktif kömür 1 g/kg, 4 saatte bir tekrar', 'Yalnız tiamin ve piridoksin'], c: 0, f: 'Alkol dehidrogenazı bloke etmek formik asit oluşumunu durdurur. Bikarbonat asidozu destekler ama tek başına yetmez; aktif kömür alkolleri bağlamaz.' },
      { q: 'Hemodiyaliz gerekir mi?', o: ['Evet: görme bozukluğu ve pH < 7,15 var; antidotla birlikte hemen', 'Hayır: fomepizol başlandıysa diyalize gerek yoktur', 'Yalnızca serum metanol düzeyi 100 mg/dL\'nin üstündeyse', 'Yalnızca böbrek yetmezliği gelişirse'], c: 0, f: 'Görme bozukluğu ve ağır asidoz, düzey beklenmeden diyaliz endikasyonudur. Diyaliz hem metanolü hem formatı uzaklaştırır; fomepizol dozu diyaliz sırasında artırılır.' },
      { q: 'Tedaviye eklenmesi gereken kofaktör hangisi?', o: ['Folinik asit (lökovorin) ya da folik asit 50 mg IV, 6 saatte bir', 'Tiamin 100 mg IV', 'Piridoksin 50 mg IV', 'Metilen mavisi 1 mg/kg'], c: 0, f: 'Folat, formik asidin CO₂ ve suya yıkımını hızlandırır. Tiamin ve piridoksin etilen glikol zehirlenmesinde kullanılır; metilen mavisi methemoglobinemi tedavisidir.' },
    ],
  },
  s_op: {
    id: 'HİKÂYE · FERHAT', age: 45, sex: 'Erkek', k: 'Toksikoloji / Yoğun Bakım', ok: 'yatis', cc: 'Ağzından köpükler geliyor',
    quote: '“Liman\'daki lokantada yedik… bizimkilerin hepsi yerde.”', vit: [46, '88/56', 86, 36.4],
    story: "Ferhat, Kartal'ın şoförü. Yemekten yarım saat sonra başlamış: salya akıyor, sırılsıklam terlemiş, pupiller iğne ucu gibi. Akciğerlerde yaygın ral ve ronküs var, kollarında kas seğirmeleri görülüyor; idrar ve gaitasını tutamıyor. Elbiselerinden keskin, sarımsağa benzer bir koku geliyor.",
    steps: [
      { q: 'En olası tanı?', o: ['Organofosfat (kolinesteraz inhibitörü) zehirlenmesi', 'Muskarinik mantar zehirlenmesi (Clitocybe/Inocybe)', 'Opioid zehirlenmesi', 'Karbon monoksit zehirlenmesi'], c: 0, f: 'Muskarinik bulgular (salya, bronkore, bradikardi, miyozis) nikotinik bulgularla (fasikülasyon) bir arada ve tipik koku var. Muskarinik mantarda fasikülasyon olmaz; opioidde salgı artışı beklenmez.' },
      { q: 'Atropin nasıl verilir?', o: ['1–2 mg IV, her 5 dk\'da doz ikiye katlanır; hedef akciğerin ve salgıların kuruması', '0,5 mg IV, nabız 100\'ü geçince kesilir', 'Tek başına glikopirolat (SSS etkisi için yeterli)', 'Önce pralidoksim; atropin yalnızca bradikardi derinleşirse'], c: 0, f: 'Atropin titrasyonunun hedefi bronkoreyi kurutmaktır; taşikardi dozu kesme ölçütü değildir. Glikopirolat beyne geçmez.' },
      { q: 'Entübasyon gerekiyor. Hangi kas gevşetici?', o: ['Roküronyum; süksinilkolinden kaçın', 'Süksinilkolin 1,5 mg/kg', 'Küçük doz vekuronyum, ardından süksinilkolin', 'Kas gevşetici gerekmez, ketamin yeterli'], c: 0, f: 'Süksinilkolin kolinesteraz ile yıkılır; organofosfat zehirlenmesinde etkisi saatlerce uzayabilir.' },
      { q: 'Oksim tedavisi için doğru seçenek?', o: ['Pralidoksim 30 mg/kg yükleme, ardından infüzyon; enzim "yaşlanmadan" erken başla', 'Fizostigmin 1–2 mg IV', 'Yalnızca diazepam profilaksisi', 'Pralidoksim ancak 48 saat sonra bulgular sürerse'], c: 0, f: 'Oksimler fosforile asetilkolinesterazı yeniden etkinleştirir; bağ kalıcılaşmadan (yaşlanma) önce verilmelidir. Fizostigmin bir kolinesteraz inhibitörüdür, tabloyu ağırlaştırır.' },
    ],
  },
  s_kartal: {
    id: 'HİKÂYE · KARTAL', age: 62, sex: 'Erkek', k: 'Genel / Damar Cerrahisi', ok: 'yatis', cc: 'Sol uyluktan ateşli silah yarası, fışkıran kanama',
    quote: '“Deniz… Kaptan beni vurdu. Ya kurtar ya da bitir.”', vit: [138, '72/40', 93, 35.4],
    story: "Kaynarca'nın babası kendi adamlarının kucağında geldi. Sol kasıkta, inguinal ligamanın 6 cm altında giriş deliği var; ritmik, fışkırır tarzda parlak kırmızı kanama oluyor. Cildi soğuk ve soluk, bilinci bulanık. Sedyeye kan göllendi.",
    steps: [
      { q: 'İlk müdahale ne olmalı?', o: ['Yaranın 5–7 cm proksimaline turnike, kanama durana dek sık, saati not et', 'Önce iki geniş damar yolu ve 2 L kristaloid', 'Basınçlı pansuman yeterli, turnike yalnızca amputasyonda', 'Yeri belirlemek için hemen BT anjiyografi'], c: 0, f: 'Ekstremitedeki hayatı tehdit eden kanamada sıralama "C-ABC"dir: önce kanama kontrolü. Turnike bu durumda hayat kurtarır, kısa süreli kullanımda uzuv kaybı riski düşüktür.' },
      { q: 'Kanama tam kontrol edilene dek kan basıncı hedefi?', o: ['Kısıtlı (hipotansif) resüsitasyon: sistolik ~80–90 mmHg, erken kan ürünü', 'Ortalama arter basıncı 85\'i geçene kadar kristaloid', 'Noradrenalin ile sistolik 120 mmHg', 'Sıvı kısıtla, kan ürünlerini ameliyat sonrasına bırak'], c: 0, f: 'Kesin kanama kontrolüne kadar düşük normal basınç pıhtıyı korur; kafa travması yoksa bu yaklaşım önerilir. Sıvıyla basıncı yükseltmek kanamayı artırır.' },
      { q: '"Ölümcül üçlü" hangisi ve nasıl önlenir?', o: ['Hipotermi, asidoz, koagülopati: ısıtılmış ürün, kalsiyum, 1:1:1 transfüzyon', 'Hipotermi, hipoksi, hipoglisemi: oksijen ve dekstroz', 'Asidoz, hiperkalemi, hipokalsemi: bikarbonat ve insülin', 'Taşikardi, hipotansiyon, oligüri: vazopressör'], c: 0, f: 'Travmada hipotermi, asidoz ve koagülopati birbirini besler; ısıtma, dengeli transfüzyon ve kalsiyum bu kısır döngüyü kırar.' },
      { q: 'Traneksamik asit nasıl verilir?', o: ['İlk 3 saatte: 1 g 10 dk\'da, ardından 8 saatte 1 g', 'Herhangi bir zamanda tek doz 2 g bolus', 'Yalnızca fibrinojen 1 g/L\'nin altındaysa', '6. saatten sonra, cerrahi kontrol sağlandıktan sonra'], c: 0, f: 'CRASH-2 verilerine göre TXA ilk 3 saatte fayda sağlar; 3 saatten sonra verildiğinde zararlı olabilir.' },
    ],
  },
  s_bus: {
    id: 'HİKÂYE · E-5 KAZASI', dispo: 'girisim', age: 38, sex: 'Kadın', k: 'Ortopedi / Genel Cerrahi / Girişimsel Radyoloji', ok: 'yatis', cc: 'Otobüs kazası, kalça ağrısı ve şok',
    quote: '“Otobüs devrildi… bacaklarımı hissediyorum ama kalçam parçalanmış gibi…”', vit: [132, '78/46', 95, 35.9],
    story: 'E-5 üzerinde devrilen şehirlerarası otobüsten getirildi. Pelvisi sıkıştırınca şiddetli ağrı oluyor, sol bacak kısa ve dışa dönük duruyor. Perinede ekimoz var, idrar yolu ağzında kan görülüyor. Cildi soğuk ve nemli; iki ünite eritrosit takıldı ama tansiyon toparlanmıyor. E-FAST: perikard, Morison ve dalak çevresi temiz, toraks normal.',
    steps: [
      { q: 'Hemodinamisi bozuk pelvis kırığında ilk mekanik müdahale?', o: ['Pelvik kuşak (binder) tak, pelvisi tekrar tekrar sıkıştırma', 'Hemen eksternal fiksatör için ortopediyi bekle', 'Bacakları bağlayıp yalnızca sıvıyla izle', 'Kırığı görmek için önce pelvis BT çek'], c: 0, f: 'Pelvik kuşak pelvis hacmini küçültüp venöz kanamayı tamponlar. Pelvisi tekrar tekrar "yaylandırmak" pıhtıyı bozar, muayene bir kez yapılır.' },
      { q: 'Pelvik kuşak hangi seviyeye yerleştirilir?', o: ['Büyük trokanterler hizasına', 'İliak kanatların (krista iliaka) üzerine', 'Göbek hizasına', 'Uyluk ortasına'], c: 0, f: 'Kuşak büyük trokanterlerin üstünden geçmelidir. İliak kanatlara takılan kuşak kırığı kapatmaz, hatta açabilir.' },
      { q: 'FAST negatif, iki ünite kana rağmen şok sürüyor. Kanama kaynağı pelvis. Sıradaki adım?', o: ['Pelvik anjiyografi ve embolizasyon; yoksa preperitoneal paketleme', 'Hemen eksploratif laparotomi', 'Üç litre daha kristaloid verip yanıtı izle', 'Stabil olana kadar BT\'de bekle'], c: 0, f: 'FAST negatif olduğu için karın içi kanama beklenmez; laparotomi pelvik hematomu açar. Arteriyel kanamada embolizasyon, yoksa preperitoneal paketleme (ve fiksasyon) yapılır, bu sırada masif transfüzyon sürer.' },
      { q: 'İdrar yolu ağzında kan var. İdrar sondası için doğru karar?', o: ['Sonda takma; önce retrograd üretrografi, gerekirse suprapubik kateter', 'Foley\'i nazikçe tak, dirençte zorlama', 'Küçük çaplı Foley ile dene', 'Mesaneyi doldurmak için hemen sonda tak'], c: 0, f: 'Meatusta kan üretra yaralanması işaretidir. Körlemesine sonda kısmi yırtığı tama çevirebilir; önce retrograd üretrografi yapılır.' },
    ],
  },
  s_dka: {
    id: 'HİKÂYE · ELİF', age: 9, sex: 'Kadın', k: 'Çocuk Endokrinoloji / Çocuk Yoğun Bakım', ok: 'yatis', cc: 'Kusma, karın ağrısı, derin derin soluma',
    quote: '“Babam kızmasın… çok susadım, hep tuvalete gittim…”', vit: [128, '104/66', 98, 37.1],
    story: 'Kaptan\'ın kızı Elif, babasının adamları tarafından getirildi. İki haftadır çok su içiyor, sık idrara çıkıyor ve kilo kaybediyor; bugün kusmaya başlamış. Derin ve hızlı soluyor, nefesinde meyve kokusu var, mukozaları kuru. Kapiller dolum 3 sn. Kan şekeri 540 mg/dL, pH 7,08, HCO₃ 7 mmol/L, K 5,6 mmol/L, idrarda keton +++. Ağırlığı 30 kg.',
    steps: [
      { q: 'Sıvı tedavisi nasıl başlatılır?', o: ['10–20 mL/kg %0,9 NaCl 20–30 dk\'da, kalan açığı 24–48 saate yayarak', '20 mL/kg bolusu 3 kez üst üste, ardından idame', 'Hipotonik (%0,45) sıvıyı hızla, 4 saatte açığı kapat', 'Sıvı vermeden önce insülinle şekeri düşür'], c: 0, f: 'Çocukta DKA\'da şok yoksa 10–20 mL/kg izotonik bolus verilir, kalan açık 24–48 saatte yavaşça yerine konur. Hızlı ve hipotonik sıvı beyin ödemi riskini artırır.' },
      { q: 'İnsülin nasıl verilir?', o: ['0,05–0,1 U/kg/saat IV infüzyon, bolus yok, sıvıdan yaklaşık 1 saat sonra', '0,1 U/kg IV bolus, ardından infüzyon', 'Ciltaltı 0,5 U/kg tek doz', 'Şeker 250\'nin altına inene kadar insülin verme'], c: 0, f: 'Çocukta insülin bolusu yapılmaz; sıvıdan sonra düşük doz infüzyonla başlanır. Şeker 250–300 mg/dL\'ye inince sıvıya dekstroz eklenir, insülin asidoz düzelene kadar kesilmez.' },
      { q: 'Potasyum 5,6 mmol/L. Ne yaparsın?', o: ['Şimdi ekleme; K < 5,5 olup idrar çıkışı varsa sıvıya 40 mmol/L K ekle', 'Hiperkalemi var: kalsiyum glukonat ve bikarbonat ver', 'Hemen 1 mmol/kg K bolus ver', 'İlk 24 saat potasyum hiç verme'], c: 0, f: 'Asidozda K hücre dışına çıktığı için normal ya da yüksek görünür, ama vücuttaki toplam potasyum azalmıştır. İnsülinle düşeceği için K < 5,5 ve idrar varken sıvıya eklenir.' },
      { q: '4. saatte baş ağrısı, huzursuzluk, nabız 62, tansiyon 138/90. Ne yaparsın?', o: ['Beyin ödemi: hemen mannitol 0,5–1 g/kg ya da %3 NaCl 2,5–5 mL/kg, başı kaldır, sıvıyı azalt; BT tedaviyi geciktirmesin', 'Önce beyin BT çek, sonucuna göre karar ver', 'İnsülini kes, 20 mL/kg sıvı bolusu ver', 'Bikarbonat infüzyonu başla'], c: 0, f: 'Bradikardi, hipertansiyon ve bilinç değişikliği beyin ödemini düşündürür; DKA\'da ölümlerin başlıca nedenidir. Tedavi görüntülemeyi beklemeden başlar.' },
    ],
  },
};

export function createStory(G) {
  const SAVE = 'pendik2077.story';
  if (/[?&]story=reset/.test(location.search)) localStorage.removeItem(SAVE);
  const S = Object.assign({ ch: 0, debt: 2000000, flags: {}, ended: null }, JSON.parse(localStorage.getItem(SAVE) || '{}'));
  const save = () => localStorage.setItem(SAVE, JSON.stringify({ ch: S.ch, debt: S.debt, flags: S.flags, ended: S.ended, shift: S.shift || null }));

  /* ---------- arayüz: telefon, diyalog, borç göstergesi ---------- */
  const css = document.createElement('style');
  css.textContent = `
  #dlg{position:fixed;left:50%;bottom:7%;transform:translateX(-50%);width:min(760px,92vw);z-index:50;display:none;font-family:Rajdhani,system-ui,sans-serif}
  #dlg.on{display:block;animation:dlgIn .25s ease-out}
  @keyframes dlgIn{from{opacity:0;transform:translate(-50%,16px)}to{opacity:1;transform:translate(-50%,0)}}
  #dlg .box{display:flex;gap:16px;background:linear-gradient(180deg,rgba(10,12,24,.94),rgba(6,7,14,.96));border:1px solid rgba(255,255,255,.12);border-left:4px solid var(--c);border-radius:12px;padding:16px 18px;box-shadow:0 12px 40px rgba(0,0,0,.6)}
  #dlg .ava{flex:0 0 64px;height:64px;border-radius:50%;display:grid;place-items:center;font:800 22px Orbitron,system-ui;color:#07080f;background:var(--c);box-shadow:0 0 18px var(--c)}
  #dlg .nm{font:800 14px Orbitron,system-ui;letter-spacing:.08em;color:var(--c)} #dlg .rl{font-size:12px;opacity:.6;margin-left:8px;letter-spacing:.05em}
  #dlg .tx{color:#eef1ff;font-size:19px;line-height:1.35;margin-top:4px;min-height:52px}
  #dlg .hint{margin-top:8px;font-size:12px;opacity:.55;text-align:right}
  #dlg .ch{display:flex;flex-direction:column;gap:8px;margin-top:10px}
  #dlg .ch button{all:unset;cursor:pointer;padding:9px 12px;border-radius:8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#fff;font-size:17px}
  #dlg .ch button:hover{background:rgba(255,255,255,.14);border-color:var(--c)} #dlg .ch b{color:var(--c);margin-right:8px;font-family:Orbitron}
  #phone{position:fixed;right:18px;bottom:120px;z-index:20;display:none;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:rgba(8,10,18,.9);border:1px solid #ff9a1a;color:#fff;font:600 15px Rajdhani,system-ui;box-shadow:0 0 18px rgba(255,154,26,.35)}
  #phone.on{display:flex;animation:ring .6s ease-in-out infinite alternate} #phone kbd{font:800 12px Orbitron;background:#ff9a1a;color:#000;border-radius:4px;padding:2px 6px}
  @keyframes ring{from{transform:rotate(-1.5deg)}to{transform:rotate(1.5deg)}}
  #debt{position:fixed;right:18px;top:118px;z-index:5;font:700 11px Orbitron,system-ui;letter-spacing:.1em;color:#ff9a1a;text-shadow:0 0 6px #000;text-align:right}
  #debt small{display:block;color:#bbb;font:600 12px Rajdhani,system-ui;letter-spacing:.04em}
  #chap{position:fixed;inset:0;z-index:45;display:none;place-items:center;background:radial-gradient(ellipse at center,rgba(0,0,0,.55),rgba(0,0,0,.9));pointer-events:none}
  #chap.on{display:grid;animation:chap 4.2s ease forwards} #chap div{text-align:center;color:#fff}
  #chap small{display:block;font:700 13px Orbitron;letter-spacing:.4em;color:#ff9a1a} #chap b{display:block;font:800 46px Orbitron;letter-spacing:.06em;margin:8px 0;text-shadow:0 0 24px #ff3355}
  #chap i{font:500 18px Rajdhani;opacity:.8;font-style:normal}
  #chap .ct{position:relative;z-index:1} #chap .sbg{background:transparent;opacity:.82} #chap b,#chap i{text-shadow:0 2px 12px #000,0 0 24px #ff3355}
  @keyframes chap{0%{opacity:0}12%{opacity:1}80%{opacity:1}100%{opacity:0}}`;
  document.head.appendChild(css);
  const dlg = document.createElement('div'); dlg.id = 'dlg'; document.body.appendChild(dlg);
  const phone = document.createElement('div'); phone.id = 'phone'; document.body.appendChild(phone);
  const debtEl = document.createElement('div'); debtEl.id = 'debt'; (document.getElementById('topright') || document.body).appendChild(debtEl);
  const chap = document.createElement('div'); chap.id = 'chap'; document.body.appendChild(chap);
  const chapTxt = document.createElement('div'); chapTxt.className = 'ct'; chap.appendChild(chapTxt);
  const chapBG = createSceneBG(chap);
  // bölüm kartı arkasındaki sahne (game/img/past)
  const CH_IMG = { 'BORÇ': 'ch_street', 'KAYITDIŞI YARA': 'ch_er', 'TAHSİLAT': 'ch_street', 'KARDEŞ': 'past_0', 'GECE VARDİYASI': 'ch_er', 'SAHTE RAKI': 'past_aylin', 'DEPO': 'ch_depot',
    'LİMAN BASKINI': 'past_3', 'ZEHİR': 'past_5', 'KAN BAĞI': 'ch_er', 'REHİNE': 'ch_bridge', 'İHANET': 'ch_park', 'BABANIN KALBİ': 'ch_er', 'TEMİZ SAYFA': 'past_5', 'AİLENİN DOKTORU': 'ch_park' };
  Object.assign(CH_IMG, { 'ABİ': 'ev_kartal', 'CENAZE': 'ev_cenaze', 'TİCARET': 'past_3', 'EKSİK HESAP': 'ev_ozan', 'AV': 'ch_depot', 'KARDEŞLER': 'ch_street', 'İKİ KİŞİ KALDI': 'ev_tersane', 'KİRLİ KAN': 'ev_kirlikan' });
  const RAINY = new Set(['past_2', 'past_aylin', 'ch_street']);
  const fmt = (n) => '₺' + Math.max(0, Math.round(n)).toLocaleString('tr-TR');
  const showDebt = () => { debtEl.innerHTML = S.ended ? `HİKÂYE BİTTİ<small>${S.ended}</small>` : `${S.flags.dirty ? 'KİRLİ YOL · ABİ' : `KARTAL'A BORÇ ${fmt(S.debt)}`}<small>Bölüm ${Math.min(S.ch + 1, NCH())}/${NCH()} · ${CH[S.ch] ? CH[S.ch].title : ''}</small>`; };

  // diyalog durumu: jeneratörler "while (D.open) yield" ile bekler
  const D = { open: false, choice: -1, lines: [], i: 0, choices: null };
  function render() {
    const L = D.lines[D.i], w = WHO[L[0]] || WHO.deniz, last = D.i === D.lines.length - 1;
    dlg.style.setProperty('--c', w.c);
    dlg.innerHTML = `<div class="box"><div class="ava">${w.name.replace(/[^A-ZÇĞİÖŞÜ ]/g, '').split(' ').filter(Boolean).map((s) => s[0]).slice(0, 2).join('')}</div><div style="flex:1">
      <div><span class="nm">${w.name}</span><span class="rl">${w.role}</span></div><div class="tx">${L[1]}</div>
      ${last && D.choices ? `<div class="ch">${D.choices.map((c, k) => `<button data-k="${k}"><b>${k + 1}</b>${c}</button>`).join('')}</div>` : `<div class="hint">Boşluk / Enter / tıkla ▸</div>`}</div></div>`;
    dlg.querySelectorAll('.ch button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); pick(+b.dataset.k); }));
    // seslendirilmiş replik: bölüm açılış çağrısı ya da sokaktayken Sedat → telefon filtresi
    const lines = D.lines;
    const a = vo.line(L[1], L[0] !== 'deniz' && (callLive || (L[0] === 'sedat' && CH[S.ch] && CH[S.ch].where === 'sokak')), () => D.open && D.lines === lines && D.lines[D.i] === L);
    // yüz yüze teslim konuşmaları (kurye vb.) akıcı: ses bitince / okuma süresi dolunca kendiliğinden sıradaki replik
    clearTimeout(D.autoT);
    if (D.auto && !(last && D.choices)) {
      const i0 = D.i, nx = () => { if (D.open && D.lines === lines && D.i === i0) { D.t0 = 0; advance(); } };
      if (a && a !== 'queued' && a.addEventListener) { a.addEventListener('ended', () => { D.autoT = setTimeout(nx, 160); }); D.autoT = setTimeout(nx, 15000); }
      else D.autoT = setTimeout(nx, Math.min(4200, 700 + L[1].length * 38));
    }
  }
  let callLive = false; // telefon açıldı, ilk konuşma sürüyor
  // karakter telefonla mı konuşuyor: bölüm açılış çağrısı ya da sokaktayken Sedat'ın araması
  G.onPhone = () => D.open && (callLive || (D.lines && D.lines.some((l) => l[0] === 'sedat') && CH[S.ch] && CH[S.ch].where === 'sokak' && !G.inHospital));
  let skipCall = false, retryM = null;
  function talk(lines, choices = null, auto = false) {
    D.open = true; D.auto = auto; D.lines = lines; D.i = 0; D.choices = choices; D.choice = -1; D.t0 = performance.now();
    G.modal = true; document.exitPointerLock?.(); G.input.clearKeys && G.input.clearKeys();
    dlg.classList.add('on'); render(); G.audio.beep && G.audio.beep(900, 0.04, 0.05);
  }
  function close() { D.open = false; callLive = false; vo.stopLine(); dlg.classList.remove('on'); G.modal = false; G.input.clearKeys && G.input.clearKeys(); }
  function advance() { if (performance.now() - D.t0 < 250) return; D.t0 = performance.now(); if (D.i < D.lines.length - 1) { D.i++; render(); } else if (!D.choices) close(); }
  function pick(k) { if (!D.choices || D.i !== D.lines.length - 1 || k < 0 || k >= D.choices.length) return; D.choice = k; close(); }
  addEventListener('keydown', (e) => {
    if (!D.open) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') advance();
    else if (/^Digit[1-4]$/.test(e.code)) pick(+e.code.slice(5) - 1);
  }, true);
  dlg.addEventListener('click', () => { if (!D.choices || D.i < D.lines.length - 1) advance(); });
  /* ---------- Komiser Aylin: konuşmada polis üniformasıyla yanına gelir, bitince ekip arabasına binip gider ---------- */
  const AYC = { skin: 0xe3b48e, shirt: 0x14213d, pants: 0x0d1424, shoes: 0x0a0a0a, hair: 0x2a1810 };
  const ACIL_DOOR = new THREE.Vector3(65, 0, -37);
  let ay = null;   // { h, car, parent, state: come | talk | wait | back | drive, t }
  function ayDrop() { if (!ay) return; if (ay.h) ay.parent.remove(ay.h.root); if (ay.car && G.vehicles.includes(ay.car) && G.player.vehicle !== ay.car) G.removeVehicle(ay.car); ay = null; }
  function ayStep(goal, dt, sp) {
    const r = ay.h.root, p = r.position, dx = goal.x - p.x, dz = goal.z - p.z, d = Math.hypot(dx, dz);
    if (d > 0.05) { const s = Math.min(d, sp * dt); p.x += dx / d * s; p.z += dz / d * s; G.world.collideCircle(p, 0.3, 0); r.rotation.y = Math.atan2(dx, dz); }
    if (G.floorAt) p.y = G.floorAt(p.x, p.z, p.y + 0.5) || 0;
    ay.h.play(d > 0.2 ? (sp > 2.6 ? 'Run' : 'Walk') : 'Idle', 0.2); return d;
  }
  function ayArrive() {
    const P = G.player; if (P.vehicle || P.craft || P.dead || callLive) return false;
    if (ay && ay.h && ay.state !== 'drive') { ay.state = 'come'; ay.t = 0; return true; }   // art arda konuşma: zaten yanında
    ayDrop();
    const h = humanModel('ped_f', AYC); let parent = G.scene, car = null, start;
    if (G.inside) {
      if (!G.inHospital || P.pos.distanceTo(ACIL_DOOR) > 45) return false;   // başka binada / katta: telsizden konuşur
      parent = G.interior.group || G.scene; start = ACIL_DOOR.clone();
    } else {
      // en yakın cadde üstünde, 18–60 m ötede ekip arabasıyla durur (şerit yönünde, sana doğru)
      const px = P.pos.x, pz = P.pos.z, C = [];
      // araba seni geçip durmuş gibi, burnu senden UZAĞA bakar: kalkınca önünde sen olmazsın, yoluna gider
      for (const x of XS) for (const d of [-40, -30, -22, 22, 30, 40]) C.push({ x: x - 3.5 * Math.sign(d), z: pz + d, yaw: d < 0 ? Math.PI : 0 });
      for (const z of ZS) for (const d of [-40, -30, -22, 22, 30, 40]) C.push({ x: px + d, z: z + 3.5 * Math.sign(d), yaw: d < 0 ? -Math.PI / 2 : Math.PI / 2 });
      let best = null, bd = 1e9;
      for (const c of C) {
        const d = Math.hypot(c.x - px, c.z - pz); if (d < 18 || d > 60 || d >= bd || c.z > SEA - 14 || !G.world.onRoad(c.x, c.z)) continue;
        if (G.terrain && G.terrain.inHills && G.terrain.inHills(c.x, c.z)) continue;
        const q = new THREE.Vector3(c.x, 0, c.z); if (G.world.collideCircle(q, 1.6, 0)) continue;
        if (G.vehicles.some((v) => v.pos.distanceTo(q) < 5)) continue;
        bd = d; best = c;
      }
      if (!best) return false;
      car = G.spawnVehicle('police', best.x, best.z, best.yaw);
      car.mode = 'parked'; car.driver = null; car.aylin = true; car.vx = car.vz = 0;
      start = car.doorWorld(1);
    }
    h.root.position.copy(start); parent.add(h.root); h.play('Walk', 0);
    ay = { h, car, parent, state: 'come', t: 0 };
    G.hud.toast('KOMİSER AYLİN', car ? 'Ekip arabasıyla geldi, sana doğru yürüyor.' : 'Acil kapısından içeri girdi, sana doğru geliyor.');
    return true;
  }
  function ayTick(dt) {
    if (!ay) return;
    const P = G.player; ay.t += dt;
    if (ay.h) ay.h.update(dt);
    if (ay.state === 'come') {
      const tgt = P.pos.clone().add(new THREE.Vector3(Math.sin(P.yaw) * 1.6, 0, Math.cos(P.yaw) * 1.6));
      if (ayStep(tgt, dt, ay.t > 6 ? 3.4 : 1.9) < 0.3 || ay.t > 14) { if (ay.t > 14) ay.h.root.position.copy(tgt); ay.state = 'talk'; }
    } else if (ay.state === 'talk' || ay.state === 'wait') {
      const r = ay.h.root; r.rotation.y = Math.atan2(P.pos.x - r.position.x, P.pos.z - r.position.z); ay.h.play('Idle', 0.25);
      if (ay.state === 'wait' && ay.t > 1.2) { ay.state = 'back'; ay.t = 0; }   // kısa bekleme: hemen ardından yeni replik gelebilir
    } else if (ay.state === 'back') {
      const goal = ay.car ? ay.car.doorWorld(1) : ACIL_DOOR;
      if ((ay.car && !G.vehicles.includes(ay.car)) || ay.t > 40) { ayDrop(); return; }
      if (ayStep(goal, dt, 1.8) < 0.35) {
        ay.parent.remove(ay.h.root); ay.h = null;
        if (!ay.car) { ay = null; return; }
        const v = ay.car; G.audio.doorClose && G.audio.doorClose();
        v.driver = 'npc'; v.addNpcDriver && v.addNpcDriver(); v.mode = 'traffic'; v.ai.edge = null; ay.state = 'drive'; ay.t = 0;
      }
    } else if (ay.state === 'drive') {
      const v = ay.car;
      if (!G.vehicles.includes(v) || v.driver !== 'npc') { ay = null; return; }   // oyuncu arabayı çaldıysa artık onun derdi
      if (ay.t > 70 || (ay.t > 6 && v.pos.distanceTo(P.pos) > 110)) { G.removeVehicle(v); ay = null; }
    }
  }
  function* say(lines, choices, auto = false) {
    if (skipCall && !choices) {   // tekrar denemede telefon konuşması yeniden oynamaz: kısa özet
      skipCall = false; const rec = lines.filter((l) => l[0] !== 'deniz').slice(-2).map((l) => l[1]).join(' ');
      if (rec) G.hud.toast('GÖREV ÖZETİ', rec, 'good'); return null;
    }
    skipCall = false;
    const withAylin = lines.some((l) => l[0] === 'aylin') && ayArrive();
    if (withAylin) while (ay && ay.state === 'come') yield;
    talk(lines, choices, auto); while (D.open) yield;
    if (withAylin && ay && ay.state === 'talk') { ay.state = 'wait'; ay.t = 0; }
    return D.choice;
  }

  /* ---------- GEÇMİŞTEN KESİTLER: sinematik metin kartları ---------- */
  const PAST = [
    ['3 YIL ÖNCE · MARVARD ACİL', 'Kardeşim Arda sarılık ve kusmayla geldi. Tahliller kötüydü: fulminan karaciğer yetmezliği.\nYurt dışındaki merkez nakil için 2.000.000 lira istedi. Bankalar kredi dosyamı açmadı bile.'],
    ['2 YIL 10 AY ÖNCE · KAYNARCA', 'Sedat "Sakal" beni bir çay ocağında Kartal Cemil\'le tanıştırdı. Parayı tek bir senetle, faiz bile konuşmadan verdi.\n"Bir gün senden küçük bir iyilik isteyeceğim doktor," dedi.'],
    ['2 YIL ÖNCE · ARKA KAPI, 03.10', 'O iyilik bir gece kapıyı çaldı. Sedat bıçaklanmış bir genci acilin arka kapısından getirdi.\nYarayı diktim, dosyaya hiçbir şey yazmadım. Kartal faizi biraz düşürdü. İlk dikiş, ilk yalan.'],
    ['1 YIL ÖNCE · PENDİK LİMANI', 'Arka kapı her ay biraz daha sık açıldı. Kurşun yaraları, kırık kaburgalar, kayda girmeyen hastalar…\nLiman Çetesi\'nin başı Kaptan, Kartal\'ın adamlarını kimin ayağa kaldırdığını merak etmeye başladı.'],
    ['6 AY ÖNCE · PENDİK ASAYİŞ', 'Komiser Aylin Demir panosuna kaydı olmayan yaralanmaları astı. Yanına da Marvard Acil\'in nöbet çizelgesini.\nSaatler hep aynı nöbetle çakışıyordu. Henüz delil yoktu, ama bir isim çizelgede yuvarlak içine alınmıştı: Dr. Deniz.'],
    ['BU GECE · MARVARD ACİL', 'Arda yaşıyor. Borç faiziyle hâlâ 2.000.000 lira duruyor. Kartal artık "küçük iyilikler" istemiyor.\nNöbet başlıyor. Telefonum titriyor.'],
  ];
  const PAST_AYLIN = [
    ['GEÇEN AY · MARVARD ACİL OTOPARKI', 'Komiser Aylin otoparkta bir siyah sedanın plakasını not etti: Sedat "Sakal"ın arabası, gece üçte acilin arka kapısında.\nO gece kayıtlarda tek bir travma hastası bile yoktu.'],
  ];
  const past = document.createElement('div'); past.id = 'past'; document.body.appendChild(past);
  const pastTxt = document.createElement('div'); pastTxt.className = 'txt'; past.appendChild(pastTxt);
  const pastBG = createSceneBG(past);
  const PAST_IMG = ['past_0', 'past_1', 'past_2', 'past_3', 'past_4', 'past_5'];
  const pcss = document.createElement('style');
  pcss.textContent = '#past{position:fixed;inset:0;z-index:60;background:#020305;display:none;align-items:center;justify-content:center;flex-direction:column;cursor:pointer}' +
    '#past.on{display:flex}#past .txt{position:relative;z-index:1;width:100%;height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:13vh}' +
    '#past .pt{text-shadow:0 2px 6px #000,0 0 18px rgba(0,0,0,.9)!important}#past .pk,#past .ttl{text-shadow:0 2px 10px #000}' +
    '#past .pk{font:700 13px Rajdhani,sans-serif;letter-spacing:.35em;color:#19f0ff;opacity:.85;margin-bottom:22px}' +
    '#past .pt{max-width:760px;padding:0 28px;font:500 23px/1.6 "Courier New",monospace;color:#e8e6dc;white-space:pre-line;min-height:150px;text-shadow:0 0 10px rgba(255,255,255,.12)}' +
    '#past .pt i{display:inline-block;width:.55em;height:1.05em;background:#e8e6dc;vertical-align:-.15em;animation:pblink 1s steps(1) infinite}@keyframes pblink{50%{opacity:0}}' +
    '#past .pf{position:absolute;bottom:30px;left:0;right:0;display:flex;justify-content:space-between;padding:0 40px;font:600 13px Rajdhani,sans-serif;letter-spacing:.2em;color:#7d8794}' +
    '#past .pf b{color:#ffd84a}#past .skip{pointer-events:auto;border:1px solid #445;padding:6px 14px;background:none;color:#cfd6e0;font:700 13px Rajdhani,sans-serif;letter-spacing:.2em;cursor:pointer}' +
    '#past .ttl{font:900 30px Orbitron,Rajdhani,sans-serif;letter-spacing:.25em;color:#ff9a1a;margin-bottom:10px}';
  document.head.appendChild(pcss);
  let pastFinish = null;
  const vo = createVO(G); G.vo = vo;
  function* flashback(cards, title = null, voKeys = null, imgs = null) {
    let i = 0, n = 0, done = false, timer = null;
    const show = () => {
      const [k, t] = cards[i]; n = 0;
      if (imgs) pastBG.set(imgs[i], { rainy: RAINY.has(imgs[i]), dur: 12 });
      pastTxt.innerHTML = `${title && i === 0 ? `<div class="ttl">${title}</div>` : ''}<div class="pk">${k}</div><div class="pt"></div>` +
        `<div class="pf"><span><b>${i + 1}</b> / ${cards.length} · Enter / tıkla: devam</span><span style="display:flex;gap:8px"><button class="skip one">SAHNEYİ GEÇ ▸</button><button class="skip all" title="Esc">TÜM HİKÂYEYİ GEÇ ▸▸</button></span></div>`;
      clearInterval(timer);
      const a = voKeys && voKeys[i] ? vo.play(voKeys[i]) : (vo.stop(), null);
      const t0 = performance.now(); let idle = 0;
      // yazı anlatımla birlikte akar (sesten hafifçe önde); ses yoksa okuma hızında. Bitince kendiliğinden sonraki karta geçer.
      timer = setInterval(() => {
        const el = (performance.now() - t0) / 1000;
        if (a && isFinite(a.duration) && a.duration > 0 && !a.error) n = Math.max(n, Math.min(t.length, Math.ceil(t.length * Math.min(1, (a.currentTime + 0.5) / (a.duration * 0.88)))));
        else if (!a || a.error || el > 1.2) n = Math.min(t.length, n + 1);
        paint();
        if (n >= t.length && (!a || a.ended || a.paused || a.error)) { idle += 0.05; if (idle > 1.6) next(); }
      }, 50);
    };
    const paint = () => { const el = past.querySelector('.pt'); if (el) el.innerHTML = cards[i][1].slice(0, n).replace(/</g, '&lt;') + '<i></i>'; };
    const next = () => {
      if (n < cards[i][1].length) { n = cards[i][1].length; paint(); return; }
      if (++i >= cards.length) finish(); else show();
    };
    const finish = () => { if (done) return; done = true; clearInterval(timer); vo.stop(0.4); pastBG.set(null); past.classList.remove('on'); removeEventListener('keydown', key, true); removeEventListener('mousedown', mouse, true); G.modal = false; G.input.clearKeys && G.input.clearKeys(); };
    let lastT = 0;
    const step = () => { const t = performance.now(); if (t - lastT < 90) return; lastT = t; next(); };
    const key = (e) => {
      const c = e.code || '', k = e.key || '';
      if (c === 'Escape' || k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish(); }
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space' || k === 'Enter' || k === ' ') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) step(); }
    };
    const skipOne = () => { n = cards[i][1].length; if (++i >= cards.length) finish(); else show(); };   // yazıyı/sesi beklemeden sonraki sahne
    const mouse = (e) => { e.preventDefault(); e.stopImmediatePropagation(); const b = e.target && e.target.closest ? e.target.closest('#past .skip') : null; if (b) { if (b.classList.contains('all')) finish(); else skipOne(); } else step(); };
    if (document.pointerLockElement) document.exitPointerLock();
    addEventListener('keydown', key, true); addEventListener('mousedown', mouse, true); pastFinish = finish;
    past.classList.add('on'); show(); G.modal = true;
    while (!done) yield;
  }

  /* ---------- yardımcılar ---------- */
  const A = () => G.missions.api;
  const P = () => G.player;
  const ppos = () => (P().vehicle ? P().vehicle.pos : P().pos);
  const spot = (name) => { if (name === 'Köprü' && G.world.BRIDGE) return G.world.BRIDGE.spot.clone();
    return spot0(name); };
  const spot0 = (name) => { const s = (G.weaponSpots || []).find((x) => x.name.startsWith(name)); const v = s ? new THREE.Vector3(s.x, 0, s.z + 3) : new THREE.Vector3(-200, 0, 200); return G.snapWide ? G.snapWide(v) : v; };
  const LM = (name) => { const l = (G.world.LANDMARKS || []).find((x) => x.name.includes(name)); const v = l ? new THREE.Vector3(l.x, 0, l.z) : new THREE.Vector3(-180, 0, 60); return G.snapWide ? G.snapWide(v) : v; };
  // çatışma tipleri (bölüme göre sırayla): pusu, kovalamaca, savunma (dalgalar), düz çatışma
  function gang(center, n, colors, hp = 55, style = null) {
    style = style || ['pusu', 'kovalama', 'savunma', 'duz'][S.ch % 4];
    const out = [];
    const cv = G.cover ? G.cover.scatter(center, ppos(), 4 + Math.floor(n / 2)) : [];
    const one = (q, extra) => {
      if (G.peds.length > 66) { const far = G.peds.filter((p) => !p.cop && !p.gang && !p.mission).sort((a, b) => b.pos.distanceTo(ppos()) - a.pos.distanceTo(ppos()))[0]; if (far) G.removePed(far); }
      G.world.collideCircle(q, 0.5, 0);
      const p = G.spawnPed(q.x, q.z, { colors }); if (!p) return null;
      p.gang = true; p.mission = true; p.armed = true; p.temper = 'brave'; p.hp = hp; p.block = null; p.reviveable = false;
      if (!p.rig) { p.rig = new GunRig(G, p.h, ['pistol']); p.rig.set('pistol'); }
      p.state = 'fight'; p.target = G.player; p.fightT = 1e9; p.fireCd = 1 + Math.random() * 1.5;
      if (extra) extra(p); out.push(p); return p;
    };
    const ring = (k, m, r0, r1, c = center) => { const a = (k / m) * Math.PI * 2 + Math.random() * 0.6, r = r0 + Math.random() * (r1 - r0); return new THREE.Vector3(c.x + Math.sin(a) * r, 0, c.z + Math.cos(a) * r); };
    if (style === 'pusu') {
      // siperlerin arkasında çömelik bekler; yaklaşınca ya da ateş edince hepsi birden açar
      const spots = cv.map((o) => { const ax = o.pos.x - ppos().x, az = o.pos.z - ppos().z, al = Math.hypot(ax, az) || 1; return new THREE.Vector3(o.pos.x + ax / al * 1.2, 0, o.pos.z + az / al * 1.2); });
      for (let i = 0; i < n; i++) one(spots[i] ? spots[i].clone() : ring(i, n, 9, 14), (p) => { p.ambush = true; p.crouchWant = 1; p.crK = 1; });
      G.hud.toast && G.hud.toast('SESSİZLİK', 'Etraf fazla sakin… Dikkatli ilerle.', '');
    } else if (style === 'kovalama') {
      for (let i = 0; i < n; i++) one(ring(i, n, 7, 12), (p) => { p.retreatT = 3 + Math.random() * 2.5; p.strafe = Math.random() < 0.5 ? -1 : 1; });
      G.hud.toast && G.hud.toast('KAÇIYORLAR', 'Seni görünce dağıldılar. Peşlerine düş!', 'bad');
    } else if (style === 'savunma') {
      // ilk dalga şimdi, ikinci dalga ilki azalınca ya da 15 sn sonra başka yönden
      const n1 = Math.ceil(n / 2); for (let i = 0; i < n1; i++) one(ring(i, n1, 10, 15));
      let waveT = G.t + 15, waved = false;
      out.tick = () => {
        if (waved) return;
        const live = out.filter((p) => !p.dead && G.peds.includes(p)).length;
        if (live <= 1 || G.t > waveT) {
          waved = true; const a = Math.atan2(center.x - ppos().x, center.z - ppos().z) + (Math.random() < 0.5 ? 1.6 : -1.6);
          const c2 = new THREE.Vector3(ppos().x + Math.sin(a) * 22, 0, ppos().z + Math.cos(a) * 22);
          for (let i = 0; i < n - n1; i++) one(ring(i, n - n1, 1.5, 4, c2));
          G.hud.toast && G.hud.toast('İKİNCİ DALGA', 'Yan sokaktan yeni adamlar geliyor!', 'bad'); G.audio.horn && G.audio.horn(c2, 0.8);
        }
      };
      G.hud.toast && G.hud.toast('SAVUN', 'Arkalarından başkaları da gelecek. Mevzini koru.', 'bad');
    } else for (let i = 0; i < n; i++) one(ring(i, n, 9, 15));
    A().cleanup.push(() => { for (const p of out) if (!p.dead && G.peds.includes(p)) G.removePed(p); G.cover && G.cover.clear(cv); });
    return out;
  }
  const alive = (arr) => (arr.tick && arr.tick(), arr).filter((p) => !p.dead && !p.downed && p.hp > 0 && G.peds.includes(p)).length;   // yere yığılan (ağır yaralı) da etkisiz sayılır
  // çatışmayı bitir: kalanları say; son 3 düşman haritada kırmızı işaretle görünür. Uzağa kaçan (110 m+) ya da binaya
  // gömülüp ulaşılamayan düşman yüzünden bölüm takılmasın: 35 sn ölü düşmezse kalanlar sana koşar, 70 sn'de dağılmış sayılır
  function* clearGang(g, txt) {
    const marks = new Map(); let last = -1, since = performance.now();
    const drop = () => { for (const m of marks.values()) m.remove(); marks.clear(); };
    A().cleanup && A().cleanup.push(drop);
    while (true) {
      const n = alive(g); if (n <= 0) break;
      if (n !== last) { last = n; since = performance.now(); }
      const live = g.filter((p) => !p.dead && !p.downed && p.hp > 0 && G.peds.includes(p)), idle = (performance.now() - since) / 1000;
      for (const p of live) {
        if (p.pos.distanceTo(ppos()) > 110) { G.removePed(p); continue; }
        const hit = G.world.collideCircle(p.pos.clone(), 0.35, 0.2, 1.6); if (hit && hit.depth > 0.25) { p.pos.x += hit.nx * (hit.depth + 0.4); p.pos.z += hit.nz * (hit.depth + 0.4); }   // binaya gömülmüşse dışarı
        if (idle > 35) { p.ambush = false; p.retreatT = 0; p.crouchWant = 0; p.state = 'fight'; p.target = G.player; p.fightT = 1e9; }
      }
      if (idle > 70) { for (const p of live) G.removePed(p); break; }
      for (const p of live) if (live.length <= 3 && !marks.has(p)) { const m = { pos: p.pos, color: '#ff3b3b', label: 'DÜŞMAN', mat: { uniforms: { uT: { value: 0 } } }, chev: new THREE.Object3D(), remove() { const i = G.markers.indexOf(m); if (i >= 0) G.markers.splice(i, 1); } }; G.markers.push(m); marks.set(p, m); }
      for (const [p, m] of marks) if (!live.includes(p)) { m.remove(); marks.delete(p); }
      A().text(txt(n) + (idle > 35 ? ' · son adamlar üstüne geliyor' : ''));
      yield;
    }
    drop();
  }
  function* goTo(pos, text, r = 4.5, color = '#ff9a1a') {
    if (G.snapWide) G.snapWide(pos);   // hedef dar ara sokaktaysa en yakın ana cadde kaldırımına
    const R2 = Math.max(3.2, Math.min(r, 6));   // beklenen alan = çizilen sarı alan
    const m = A().marker(pos, color, R2); A().setObj(m); G.target = pos;
    const hd = () => Math.hypot(ppos().x - pos.x, ppos().z - pos.z);   // yatay mesafe (motor/köprü yüksekliği karışmasın)
    // araçtan in, sarı işaretin içinde 2.5 sn bekle (araç içinden görev başlamaz)
    for (;;) { const w = G.dwell(pos, R2); if (w.ok) break; A().text(w.inside ? (w.ride ? 'Araçtan in ve sarı alanda bekle' : `${text} · bekle…`) : `${text} · ${Math.round(hd())} m`); yield; }
    A().setObj(null); G.target = null; G.audio.pickup();
  }
  // gerçekten koltukta mı: araç sürücüsü oyuncuysa ya da taşıtın üstündeyse (artık kalmış bayrak sayılmaz)
  const inRide = () => { const p = P(), v = p.vehicle, c = p.craft;
    if (v && v.driver === 'player' && p.pos.distanceTo(v.pos) < 4) return true;
    if (c && c.rider && p.pos.distanceTo(c.pos) < 6) return true;
    if (c && !c.rider) p.craft = null;
    return false; };
  function* onFoot(msg = 'Araçtan in') {
    const was = inRide();
    while (inRide()) { A().text(P().craft ? msg.replace('Araçtan', 'Motordan / taşıttan') : msg); yield; }
    if (was) yield* settle(msg);
  }
  // araçtan indikten sonra 2.5 sn yaya bekle (tam iniş anında sahne başlamaz); tekrar binersen sayaç sıfırlanır
  function* settle(msg = 'Araçtan in', need = 2.5) {
    let t = 0;
    while (t < need) {
      if (inRide()) { t = 0; A().text(msg); yield; continue; }
      if (!G.modal) { t += G.dt || 0.016; G.dwellRing && G.dwellRing(Math.min(1, t / need), 'Bekle…'); }
      yield;
    }
  }
  function* walkCase(key, intro) {
    // ACİL yeşil alan (ayaktan) hastası olarak hikâye vakası
    const C = G.clinic, pt = C.patients.find((p) => p.kind === 'wait') || C.patients.find((p) => p.kind === 'bed');
    pt.prevC = pt.c; pt.c = SC[key]; pt.away = 0; pt.obj.visible = true;
    let result = null; pt.onDone = (r) => { result = r; };
    A().cleanup.push(() => { if (pt.onDone) { pt.onDone = null; pt.c = pt.prevC || pt.c; } });
    while (!G.inHospital) { A().text(`${intro} Marvard Acil'e dön.`); G.target = G.world.H.acilMarker; yield; }
    G.target = pt.at;
    while (!result) { A().text(`${intro} Yeşil alanda (ayaktan) seni bekliyor: yanına git, E.`); yield; }
    G.target = null;
    return result;
  }
  function* bedCase(key, intro) {
    // ACİL yatağına hikâye hastası yerleştir
    const C = G.clinic, pt = C.patients.find((p) => p.kind === 'bed' && p.bed.state !== 'arrest') || C.patients[0];
    pt.prevC = pt.c; pt.c = SC[key]; pt.away = 0; pt.obj.visible = true;
    let result = null; pt.onDone = (r) => { result = r; };
    A().cleanup.push(() => { if (pt.onDone) { pt.onDone = null; pt.c = pt.prevC || pt.c; } });
    while (!G.inHospital) { A().text(`${intro} Marvard Acil'e dön.`); G.target = G.world.H.acilMarker; yield; }
    G.target = pt.at;
    while (!result) { A().text(`${intro} Kırmızı alanda hasta seni bekliyor: yanına git, E.`); yield; }
    G.target = null;
    return result;
  }
  const pay = (n) => { S.debt -= n; save(); showDebt(); };
  // takım elbiseli korumalar: hedefin iki yanında dikilir, oyuncuya döner; bölüm bitince kalkar
  const SUIT = [{ skin: 0xc89a74, shirt: 0x17181c, pants: 0x17181c, shoes: 0x060606, hair: 0x15100c }, { skin: 0xb98660, shirt: 0x22242a, pants: 0x1a1b20, shoes: 0x060606, hair: 0x0c0a08 }];
  function suits(at, n = 2) {
    const men = [];
    for (let i = 0; i < n; i++) {
      const h = humanModel('ped_m', SUIT[i % 2]), sd = i % 2 ? 1 : -1;
      h.root.position.set(at.x + sd * 1.6, 0, at.z + 0.9 + Math.floor(i / 2) * 1.2); G.scene.add(h.root); h.play('Idle', 0); men.push(h);
    }
    let on = true, last = performance.now();
    const loop = (t) => { if (!on) return; const dt = Math.min(0.05, (t - last) / 1000); last = t;
      for (const h of men) { const p = P().pos; h.root.rotation.y = Math.atan2(p.x - h.root.position.x, p.z - h.root.position.z); h.update(dt); }
      requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    A().cleanup.push(() => { on = false; for (const h of men) G.scene.remove(h.root); });
  }

  /* ---------- bölümler ---------- */
  const CH = [
    { title: 'BORÇ', where: 'sokak', call: 'sedat', run: ch1 },
    { title: 'KAYITDIŞI YARA', where: 'hastane', call: 'ece', run: ch2 },
    { title: 'TAHSİLAT', where: 'sokak', call: 'sedat', run: ch3 },
    { title: 'KARDEŞ', where: 'hastane', call: 'ece', run: chArda },
    { title: 'GECE VARDİYASI', where: 'hastane', call: 'ece', run: chBus },
    { title: 'SAHTE RAKI', where: 'hastane', call: 'ece', run: ch4 },
    { title: 'DEPO', where: 'sokak', call: 'aylin', run: ch5 },
    { title: 'LİMAN BASKINI', where: 'sokak', call: 'aylin', run: chPort },
    { title: 'ZEHİR', where: 'hastane', call: 'ece', run: ch6 },
    { title: 'KAN BAĞI', where: 'hastane', call: 'ece', run: chBlood },
    { title: 'REHİNE', where: 'sokak', call: 'kartal', run: chHostage },
    { title: 'İHANET', where: 'sokak', call: 'kartal', run: ch7 },
    { title: 'BABANIN KALBİ', where: 'hastane', call: 'ece', run: ch8 },
    // KİRLİ YOL (yalnız Bölüm 8'de ekibin abisi olunursa)
    { title: 'CENAZE', where: 'sokak', call: 'serkan', run: kCenaze, dirty: true },
    { title: 'TİCARET', where: 'sokak', call: 'tunc', run: kTicaret, dirty: true },
    { title: 'EKSİK HESAP', where: 'sokak', call: 'ozan', run: kEksikHesap, dirty: true },
    { title: 'AV', where: 'sokak', call: 'serkan', run: kAv, dirty: true },
    { title: 'KARDEŞLER', where: 'sokak', call: 'serkan', run: kSerkan, dirty: true },
    { title: 'İKİ KİŞİ KALDI', where: 'sokak', call: 'tunc', run: kFinal, dirty: true },
  ];
  // teslim alan kişi: ~20 m öteden yürüyerek gelir, eşyayı alır, konuşur, sonra uzaklaşıp kaybolur
  const KURYE_C = { skin: 0xd2a27c, shirt: 0x3a2a1a, pants: 0x14161c, shoes: 0x0a0a0a, hair: 0x1a120c };
  const POLIS_C = { skin: 0xd8a882, shirt: 0x1c2f5a, pants: 0x0d1424, shoes: 0x0a0a0a, hair: 0x20160e };
  function* handoff(colors, label, lines, item) {
    const me = ppos().clone(); let at = null;
    for (let k = 0; k < 16 && !at; k++) { const a = Math.random() * Math.PI * 2, q = new THREE.Vector3(me.x + Math.sin(a) * 20, 0, me.z + Math.cos(a) * 20);
      const h = G.world.collideCircle(q.clone(), 0.5, 0.2, 1.6); if ((!h || h.depth < 0.05) && (!G.lineOfSight || G.lineOfSight(q, me))) at = q; }
    if (!at) { at = me.clone().add(new THREE.Vector3(14, 0, 0)); G.world.collideCircle(at, 0.5, 0); }
    if (G.peds.length > 66) { const far = G.peds.filter((p) => !p.cop && !p.gang && !p.mission).sort((a, b) => b.pos.distanceTo(me) - a.pos.distanceTo(me))[0]; if (far) G.removePed(far); }
    const p = G.spawnPed(at.x, at.z, { colors });
    if (!p) { yield* say(lines); G.hud.toast('TESLİM EDİLDİ', item, 'good'); return; }
    p.mission = true; p.block = null; p.reviveable = false; p.temper = 'calm'; p.crewName = label;
    const mk = { pos: p.pos, color: '#ffd84a', label, mission: true, mat: { uniforms: { uT: { value: 0 } } }, chev: new THREE.Object3D(), remove() { const i = G.markers.indexOf(mk); if (i >= 0) G.markers.splice(i, 1); } };
    G.markers.push(mk);
    let phase = 'come', away = null, t0 = G.t;
    const gone = () => { mk.remove(); if (G.peds.includes(p)) G.removePed(p); };
    A().cleanup.push(() => { if (phase !== 'leave') gone(); });
    p.ctrl = () => {
      const pp = ppos(), d = Math.hypot(pp.x - p.pos.x, pp.z - p.pos.z);
      if (phase === 'come') { p.yaw = Math.atan2(pp.x - p.pos.x, pp.z - p.pos.z); return d > 1.7 ? { sp: d > 8 ? 2.4 : 1.4, anim: 'Walk' } : { sp: 0, anim: 'Idle' }; }
      if (phase === 'talk') { p.yaw = Math.atan2(pp.x - p.pos.x, pp.z - p.pos.z); return { sp: 0, anim: 'Idle' }; }
      p.yaw = Math.atan2(away.x - p.pos.x, away.z - p.pos.z); return { sp: 1.6, anim: 'Walk' };
    };
    while (!p.dead && G.peds.includes(p) && Math.hypot(ppos().x - p.pos.x, ppos().z - p.pos.z) > 2.1) {
      if (G.t - t0 > 25) { const pp = ppos(), dx = p.pos.x - pp.x, dz = p.pos.z - pp.z, l = Math.hypot(dx, dz) || 1; p.pos.set(pp.x + dx / l * 1.8, p.pos.y, pp.z + dz / l * 1.8); }   // takılırsa yanına gelsin
      A().text(`${label} geliyor · onu bekle`); yield;
    }
    if (p.dead || !G.peds.includes(p)) { mk.remove(); return; }
    phase = 'talk'; mk.remove();
    yield* say(lines, null, true);
    G.audio.pickup && G.audio.pickup(); G.hud.toast('TESLİM EDİLDİ', item, 'good');
    const pp = ppos(), dx = p.pos.x - pp.x, dz = p.pos.z - pp.z, l = Math.hypot(dx, dz) || 1; away = new THREE.Vector3(p.pos.x + dx / l * 60, 0, p.pos.z + dz / l * 60);
    phase = 'leave';
    const iv = setInterval(() => { if (!G.peds.includes(p)) { clearInterval(iv); return; } if (p.pos.distanceTo(ppos()) > 32 || G.t - t0 > 90) { clearInterval(iv); gone(); } }, 500);
    yield* waitS(2.2);
  }
  // kısa telefon çalması (görev içinden gelen arama)
  function* callRing(who) {
    const w = WHO[who]; phone.innerHTML = `📱 <b style="color:${w.c}">${w.name}</b> arıyor…`; phone.classList.add('on'); G.audio.ringStart && G.audio.ringStart(); A().text(`Telefon çalıyor: ${w.name}`);
    yield* waitS(1.8); phone.classList.remove('on'); G.audio.ringStop && G.audio.ringStop(); callLive = true;
  }
  function NCH() { return S.flags.dirty ? CH.length : CH.filter((c) => !c.dirty).length; }

  function* ch1() {
    yield* say([
      ['sedat', 'Doktor! Nöbet nasıl gidiyor? Baba selam söyledi. Ayın on beşi geçti, iki milyonun faizi işliyor.'],
      ['deniz', 'Sedat, kardeşimin nakli için aldım o parayı. Ödeyeceğim, söz verdim.'],
      ['sedat', 'Biliyoruz. O yüzden sana kolay bir iş ayarladık. Liman konteynerlerinde bir çanta var; al, Köprü altına getir.'],
      ['sedat', 'Arabanın torpidosuna bir tabanca koydum, 24 mermi. Liman\'ın çocukları bu aralar huysuz.'],
    ]);
    const Pl = P(); Pl.owned.pistol = true; Pl.ammo = (Pl.ammo || 0) + 24; G.hud.weapon && G.hud.weapon();
    G.hud.toast('ENVANTER', 'Tabanca + 24 mermi. 3 tuşu ile çek, sağ tık ile nişan al.', 'good');
    const box = spot('Liman');
    yield* goTo(box, 'Liman konteynerlerinden çantayı al');
    G.hud.toast('ÇANTA ALINDI', 'Ağır… İçinde ne olduğunu sorma.', 'good');
    // Kaptan ve iki adamı karşına çıkar: konuşma onlar görünürken olur, bitince ateş açarlar (dibinde belirmezler)
    yield* waitS(0.8);
    const fw = new THREE.Vector3(); G.camera.getWorldDirection(fw); fw.y = 0; if (fw.lengthSq() < 0.01) fw.set(0, 0, -1); fw.normalize();
    const kAt = ppos().clone().addScaledVector(fw, 11); { const h = G.world.collideCircle(kAt, 0.5, 0.2, 1.6); if (h) { kAt.x += h.nx * (h.depth + 0.6); kAt.z += h.nz * (h.depth + 0.6); } }
    const side = new THREE.Vector3(fw.z, 0, -fw.x);
    const g = [];
    [[0, 0, KAPTAN_C, 90], [-2.2, 1.4, LIMAN, 55], [2.2, 1.4, LIMAN, 55]].forEach(([sx, back, col, hp], i) => {
      const at = kAt.clone().addScaledVector(side, sx).addScaledVector(fw, back); G.world.collideCircle(at, 0.5, 0);
      const t = gang(at, 1, col, hp, 'duz')[0]; if (!t) return; g.push(t);
      t.pos.copy(at); t.state = 'idle'; t.target = null; t.fireCd = 99; if (i === 0) { t.crewName = 'KAPTAN'; t.boss = true; }
      let walk = i === 0 ? 1.4 : 1.0;
      t.ctrl = () => { t.yaw = Math.atan2(ppos().x - t.pos.x, ppos().z - t.pos.z); if (walk > 0) { walk -= G.dt || 0.016; return { sp: 1.2, anim: 'Walk' }; } return { sp: 0, anim: 'Idle' }; };
    });
    const kap = g[0]; let kMark = null;
    if (kap) { kMark = { pos: kap.pos, color: '#7dff6a', label: 'KAPTAN', mission: true, mat: { uniforms: { uT: { value: 0 } } }, chev: new THREE.Object3D(), remove() { const i = G.markers.indexOf(kMark); if (i >= 0) G.markers.splice(i, 1); } };
      G.markers.push(kMark); A().cleanup && A().cleanup.push(() => kMark.remove()); }
    G.hud.big && G.hud.big('KAPTAN', 'Liman Çetesi\'nin başı. Yanında iki adamı var.', 'bad', 2.4);
    yield* waitS(2);
    yield* say([['kaptan', 'O çanta bizim mahallede, bizim limanda duruyordu doktor. Bırak ve yürü.'], ['deniz', 'Ben sadece kuryeyim…'], ['kaptan', 'O zaman kurye gibi öl.']]);
    if (kMark) kMark.remove();
    for (const t of g) if (!t.dead) { t.ctrl = null; t.state = 'fight'; t.target = G.player; t.fightT = 1e9; t.fireCd = 0.8 + Math.random() * 1.2; }
    while (alive(g) && ppos().distanceTo(box) < 120) { A().text(`LİMAN ÇETESİ PUSUSU! Kalan: ${alive(g)} · ya da 120 m uzaklaş (${Math.round(ppos().distanceTo(box))} m)`); yield; }
    yield* goTo(spot('Köprü'), 'Çantayı Köprü altına götür');
    yield* handoff(KURYE_C, 'KURYE', [['kurye', 'Doktor sen misin? Sedat yolladı. Çantayı ver, sen bu akşam hiç burada değildin.'], ['deniz', 'Al şunu. İçinde ne var, bilmek istemiyorum.'], ['kurye', 'İyi, bilme. Bilmeyen uzun yaşar.']], 'Çanta kuryeye verildi.');
    yield* callRing('sedat');
    yield* say([['sedat', 'Helal doktor. Kaptan\'ın adamlarını da gördük, merak etme. Baba bundan 25 bin düştü.'], ['sedat', 'Hastaneye dön, önlüğünü giy. Bizim ihtiyacımız olacak.']]);
    pay(25000); A().finish(true, 1500, 'Borçtan ₺25.000 düştü.');
  }

  function* ch2() {
    yield* say([['ece', 'Doktor, kırmızı alana göğsünden vurulmuş bir genç getirdiler. Yanında takım elbiseli iki adam var, kimseyi yaklaştırmıyorlar!'], ['deniz', 'Geliyorum. Monitöre bağlayın, iki geniş damar yolu açın.']]);
    { const C = G.clinic, pt = C.patients.find((p) => p.kind === 'bed' && p.bed.state !== 'arrest') || C.patients[0]; if (pt && pt.at) suits(pt.at, 2); }
    const r = yield* bedCase('s_tamp', 'Vurulan genç: Tolga.');
    const k = yield* say([
      ['sedat', r.perfect ? 'Çocuğu kurtardın doktor. Baba bunu unutmaz.' : r.okD ? 'Ameliyata aldılar, yaşayacak diyorlar. Sağ ol doktor.' : 'Hâlâ kanıyor… Bir şey yapın!'],
      ['sedat', 'Şimdi bir şey daha var. Kayıtlara "inşaatta düştü, demir saplandı" yazacaksın. Polis bu kapıdan girmeyecek.'],
    ], ['Kayda "iş kazası" yaz (Kartal memnun olur)', 'Gerçeği yaz: ateşli silah yaralanması, polise bildir']);
    if (k === 0) { S.flags.lie = true; yield* say([['sedat', 'Akıllı doktor. Baba bundan 50 bin daha düştü.']]); pay(50000); }
    else { S.flags.truth = true; S.flags.aylin = (S.flags.aylin || 0) + 1; yield* say([['aylin', 'Komiser Aylin Demir. Bildiriminiz bana ulaştı doktor. Kaynarca\'da bu ay dördüncü kurşun yarası… İleride konuşacağız.'], ['sedat', 'Hata yaptın doktor. Babanın canı sıkıldı.']]); }
    save(); A().finish(true, 1200, 'Tolga ameliyata alındı.');
  }

  function* ch3() {
    yield* say([['sedat', 'Bakkal Nuri üç aydır ödemiyor. Mavi arabasıyla Tevfik İleri\'de dolaşıyor. Durdur, parayı al.'], ['deniz', 'Ben doktorum Sedat, tahsildar değil!'], ['sedat', 'Faizin nöbet tutmuyor doktor; o yirmi dört saat çalışıyor, mesai de yazmıyor.']]);
    const sp = A().randomRoad(80, 140);
    const car = G.spawnVehicle('car', sp.x, sp.z, Math.random() * 6.28, { paint: 0x2050c0, mode: 'flee' });
    car.driver = 'npc'; car.mode = 'flee'; car.fleeTarget = A().randomRoad(200, 380); car.hp = 140;
    G.chaseTarget = car; G.chaseLabel = 'NURİ'; A().cleanup.push(() => { if (G.vehicles.includes(car)) G.removeVehicle(car); });
    A().timer = 160;
    // kazanma yolları: arabayı hasarla durdur · önünü kesip sıkıştır (Nuri iner) · Nuri araçtan iner/indirilir · Nuri ölür
    let stuckT = 0, nuri = null, how = '', anchor = car.pos.clone();
    const nearPed = () => { let b = null, bd = 7; for (const q of G.peds) { if (q.dead || q.cop) continue; const dd = q.pos.distanceTo(car.pos); if (dd < bd) { bd = dd; b = q; } } return b; };
    while (true) {
      if (car.driverDead || car.hp <= 0) { how = 'dead'; break; }
      if (car.driver !== 'npc') { nuri = (G.player._jacked && !G.player._jacked.dead && G.player._jacked) || nearPed(); how = 'out'; break; }   // öfkelenip indi ya da sen çekip indirdin
      if (car.hp <= car.spec.hp * 0.45) { how = 'stop'; break; }
      const d = ppos().distanceTo(car.pos);
      // önü kesildi: oyuncu yakındayken araba 2.5 sn'de 3 m'den az yol aldıysa kaçamıyor demektir
      if (d < 18) { stuckT += G.dt; if (car.pos.distanceTo(anchor) > 3) { anchor.copy(car.pos); stuckT = 0; } } else { stuckT = 0; anchor.copy(car.pos); }
      if (stuckT > 2.5) { how = 'stop'; break; }
      A().timer -= G.dt; G.target = car.pos; if (car.pos.distanceTo(car.fleeTarget) < 25) car.fleeTarget = A().randomRoad(150, 380, car.pos);
      A().text(`Nuri'nin mavi arabasını durdur: önünü kes, çarp ya da lastiklerine sık · ${Math.round(d)} m`);
      if (d > 420) { A().finish(false, 0, 'Nuri kayboldu.'); return; }
      if (A().timer <= 0) { A().finish(false, 0, 'Nuri kaçtı.'); return; }
      yield;
    }
    A().timer = null; G.chaseTarget = null;
    if (how !== 'dead') {
      if (car.driver === 'npc') {   // durduruldu: koltuktaki sürücü modelini kaldır, Nuri kapıdan insin (çift Nuri olmasın)
        car.mode = 'parked'; car.driver = null; car.vx = car.vz = 0; car.r = 0;
        if (car.npcDriver) { (car.bodyNode || car.root).remove(car.npcDriver.root); car.npcDriver = null; }
      }
      if (!nuri) { const dw = car.doorWorld(1); nuri = G.spawnPed(dw.x, dw.z); }
      // Nuri ne olursa olsun teslim olmuş bekler: kaçmaz, kavga etmez, arabaya geri binmez
      const hold = () => { if (!nuri || nuri.dead) return; nuri.mission = true; nuri.state = 'surrender'; nuri.surT = 99; nuri.target = null; nuri.fightT = 0; nuri.fear = 0; };
      if (nuri) { G.street.surrender(nuri); hold(); }
      let waitT = 0;
      while (nuri && !nuri.dead && ppos().distanceTo(nuri.pos) > 5) {
        hold(); waitT += G.dt; G.target = nuri.pos;
        A().text(G.player.vehicle ? 'Nuri teslim oldu. Araçtan inip yanına git' : 'Ellerini kaldıran Nuri\'nin yanına git');
        if (waitT > 240) { A().finish(false, 0, 'Nuri ortadan kayboldu.'); return; }
        yield;
      }
      yield* onFoot('Araçtan in, Nuri\'nin yanına git');
      if (nuri && nuri.dead) how = 'dead';
      else if (nuri) hold();
    }
    if (how === 'dead') {
      G.target = null;
      yield* say([['sedat', 'Ne yaptın doktor?! Ölüden borç tahsil edilmez!'], ['sedat', 'Neyse… Kartal\'a "Nuri kaza geçirdi" deriz. Mahalle de ders almış olur. Borcundan 20 bin düşüyorum.']]);
      S.flags.cruel = true; pay(20000);
      if (nuri) A().cleanup.push(() => { if (G.peds.includes(nuri)) nuri.mission = false; });
      save(); A().finish(true, 500, 'Nuri meselesi kanlı kapandı.');
      return;
    }
    const k = yield* say([
      ['nuri', 'Doktor bey! Sen misin? Benim kızımın apandisitini sen almıştın… Dükkân battı, vallahi param yok!'],
      ['nuri', 'Şu zarfta 8 bin var, bütün param bu…'],
    ], ['Zarfı al, Sedat\'a götür', 'Zarfı geri ver; borcunu kendi cebinden öde (−₺4.000)']);
    if (k === 0) { S.flags.cruel = true; yield* say([['sedat', 'İşte böyle doktor. Zarf babaya gidiyor: 8 bini Nuri\'nin borcu, 32 bini de senin tahsilat payın. Borcundan toplam 40 bin düştü.']]); pay(40000); }   // zarf Kartal\'a: cebe para girmez
    else { G.money -= 4000; S.flags.kind = true; S.flags.aylin = (S.flags.aylin || 0) + 1; yield* say([['nuri', 'Allah senden razı olsun doktor… Bir şey diyeceğim: Kartal\'ın adamları eski oto sanayide rakı kaynatıyor. Millet zehirleniyor.']]); }
    if (nuri) A().cleanup.push(() => { if (G.peds.includes(nuri)) { nuri.state = 'flee'; nuri.mission = false; } });
    save(); A().finish(true, 1000, 'Nuri meselesi kapandı.');
  }

  function* ch4() {
    yield* say([['ece', 'Doktor, düğünden gelen üçüncü hasta bu! Gözlerinin önünde kar yağıyormuş. Diğer ikisi yoğun bakımda.']]);
    const r = yield* bedCase('s_meth', 'Metanol şüphesi.');
    if (!S.flags.pastAylin) { yield* flashback(PAST_AYLIN, null, ['past_aylin'], ['past_aylin']); S.flags.pastAylin = true; save(); }
    const k = yield* say([
      ['aylin', 'Doktor, bu hafta Pendik\'te beş metanol vakası, iki ölüm. Rakı Kaynarca\'dan çıkıyor diyorlar.'],
      ['aylin', 'Kaynarca da Kartal Cemil demek. Sizin nöbetlerinizde arka kapıdan gelip kayda girmeyen yaralılar… Sedat "Sakal"ın arabası gece üçte otoparkınızdaydı.'],
      ['deniz', '(Biliyor. Her şeyi değil, ama yeterince. Arda\'nın nakli, senet, ilk dikiş…)'],
      ['aylin', 'Sizi tutuklamaya gelmedim doktor. Şimdilik. Ama Kartal\'ın rakısı insanları kör ediyorsa, bunu durdurabilecek tek tanık sizsiniz.'],
      ['aylin', 'Bir şey biliyorsanız şimdi söyleyin. Sonra suç ortaklığı olur.'],
    ], ['"Eski oto sanayideki depoya bakın" de', '"Bir şey bilmiyorum, ben sadece tedavi ederim" de']);
    if (k === 0) { S.flags.aylin = (S.flags.aylin || 0) + 2; S.flags.snitch = true; yield* say([['aylin', 'Teşekkürler. Yarın sabah baskın var. Bu konuşma hiç yapılmadı.']]); }
    else yield* say([['aylin', 'Peki doktor. Ama siz de biliyorsunuz ki o depo yanmadıkça ölümler sürecek.']]);
    save(); A().finish(true, 1200 + (r.perfect ? 800 : 0), 'Hasta diyalize alındı.');
  }

  function* ch5() {
    const snitch = !!S.flags.snitch;
    yield* say(snitch
      ? [['sedat', 'Doktor, birisi depoyu polise ötmüş! Sabah baskın var. Gece git, yak orayı. Tankerin deposunu vur, gerisini ateş halleder.'], ['deniz', '(Aylin\'e söylediğimi bilmiyorlar… şimdilik.)']]
      : [['sedat', 'Kaptan bizim rakı deposunu bastı, adamlarını koydu. Baba "ya geri al ya yak" diyor. Tankeri vur, her şey yansın.']]);
    const depot = spot('Eski oto');
    yield* goTo(depot, 'Eski oto sanayideki depoya git', 30);
    const tank = G.spawnVehicle('van', depot.x + 4, depot.z + 6, Math.random() * 6.28); tank.mode = 'parked'; tank.driver = null; tank.hp = 120;
    A().cleanup.push(() => { if (G.vehicles.includes(tank) && tank.hp > 0) G.removeVehicle(tank); });
    const g = gang(depot, 5, LIMAN, 60);
    // depo görünmüyor: herhangi bir yerine 6 isabet (oyuncunun kurşunu) tankeri patlatır
    tank.tankHits = 0; const dmg0 = tank.damage.bind(tank);
    tank.damage = (d, byPlayer = false) => { dmg0(d, byPlayer); if (byPlayer && tank.hp > -50) { tank.tankHits++; if (tank.tankHits === 4) G.hud.toast('TANKER', 'Delikten rakı fışkırıyor, ispirto kokusu! Birkaç el daha…', 'bad'); if (tank.tankHits >= 6 && tank.hp > -50) { tank.hp = Math.min(tank.hp, 0); tank.explode(); } } };
    while (tank.hp > 0) { G.target = tank.pos; A().text(`Kaçak rakı tankerini patlat (ateş et: ${Math.min(6, tank.tankHits)}/6 isabet) · Bekçi: ${alive(g)}`); yield; }
    G.target = null; G.crime(2, 'kundaklama');
    yield* say([['deniz', 'Bitti… Şimdi kaybolmam lazım.']]);
    while (G.wanted > 0 && !G.inHospital) { A().text(`Polisten kurtul ya da Marvard Acil'e sığın · ${G.wanted} yıldız`); yield; }
    if (snitch) yield* say([['aylin', 'Depo yanmış doktor. Delil de gitti. Kimin yaptığını sormayacağım… şimdilik.']]);
    else yield* say([['sedat', 'Duman Kartal Tepe\'den görünüyor. Baba 150 bin düştü!']]);
    if (!snitch) pay(150000); save(); A().finish(true, 2500, 'Depo kül oldu.');
  }

  function* ch6() {
    yield* say([['ece', 'Doktor! Liman\'daki lokantadan beş kişi getirdiler, hepsinin ağzından köpük geliyor, nabızları 40\'larda!']]);
    const r = yield* bedCase('s_op', 'Toplu zehirlenme.');
    yield* say([
      ['sedat', r.okD ? 'Ferhat yaşıyor, ötekiler de kurtulacak diyorlar. Kaptan bizim adamların yemeğine böcek ilacı katmış.' : 'Ferhat\'ı yoğun bakıma almışlar… Kaptan yemeğe zehir katmış.'],
      ['sedat', 'Baba seni görmek istiyor. Pendik Millet Bahçesi, gece yarısı. Yalnız gel.'],
    ]);
    save(); A().finish(true, 1500 + (r.perfect ? 800 : 0), 'Zehirlenenler atropinle kurtarıldı.');
  }

  function* chArda() {
    yield* say([['ece', 'Doktor… kardeşin Arda yeşil alanda. Nakil kontrolüne gelmiş ama elleri titriyor, başı ağrıyormuş. Seni sordu.'], ['deniz', 'Arda mı? Geliyorum. Takrolimus düzeyini ve böbrek fonksiyonlarını hemen çalışın.']]);
    const r = yield* walkCase('s_arda', 'Kardeşin Arda.');
    yield* say([
      ['arda', r.okD ? 'Yani o sinüzit ilacı yüzündenmiş… Sağ ol abi. Hep sen kurtarıyorsun beni.' : 'Abi, emin misin? Hâlâ titriyorum…'],
      ['arda', 'Bir şey diyeceğim. Kapıda takım elbiseli bir adam vardı. Bana "Deniz Bey\'e selam söyle, vadeyi unutmasın" dedi. Kim bunlar abi?'],
      ['deniz', '(Sedat. Arda\'nın nerede kontrole geldiğini bile biliyorlar.)'],
      ['deniz', 'Hastanenin müşterileri, takılma. Sen ilacını değiştir, yarın nakil polikliniğine git. Gece dışarı çıkma.'],
    ]);
    S.flags.metArda = true; save(); A().finish(true, 1200 + (r.perfect ? 800 : 0), 'Arda taburcu edildi. Ama Kartal onu tanıyor.');
  }

  function* chHostage() {
    const ratted = !!(S.flags.snitch || S.flags.portEvidence || (S.flags.aylin || 0) >= 3);
    yield* say([
      ['kartal', ratted ? 'Doktor, Komiser Aylin\'le çok sık görüşüyorsun. Kardeşin Arda şimdi bizimle. Merak etme, nakli kimin parasıyla olduğunu ona anlattık.' : 'Doktor, vade doldu. Kardeşin Arda bizim misafirimiz. Karaciğerini kimin parasıyla aldığını hatırlasın diye.'],
      ['deniz', 'Ona dokunursan…'],
      ['kartal', 'Ne yaparsın doktor? Dikiş mi atarsın? Köprü altına gel. Yalnız gel. Ya parayı ya da Kaptan\'ın başını getir.'],
    ]);
    const help = !!S.flags.kaptanDebt;
    if (help) yield* say([['kaptan', 'Doktor, kızımın hayatı sende. Köprü altında Kartal\'ın altı adamı var, iki tanesini benim çocuklar oyaladı. Arda konteynerin arkasında.']]);
    const loc = spot('Köprü');
    yield* goTo(loc, 'Arda\'yı kurtar: Köprü altına git', 12, '#ff3355');
    const n = help ? 4 : 6, g = gang(loc, n, KARTAL, 60);
    const ap = loc.clone().add(new THREE.Vector3(-6, 0, 5)); G.world.collideCircle(ap, 0.6, 0);
    const arda = G.spawnPed(ap.x, ap.z, { colors: { skin: 0xe0b48e, shirt: 0x6d8a5a, pants: 0x2a2f3a, shoes: 0x1a1a1a, hair: 0x2a1a10 } });
    if (arda) { arda.mission = true; arda.hp = 400; arda.reviveable = false; G.street.surrender(arda); arda.surT = 999; }
    A().cleanup.push(() => { if (arda && G.peds.includes(arda)) G.removePed(arda); });
    G.gangFightT = G.t;   // çete baskını: polis kendiliğinden gelmez (Aylin sonra gelir)
    while (alive(g) > 0) {
      if (arda && arda.dead) { A().finish(false, 0, 'Arda çatışmada vuruldu… Tekrar dene.'); return; }
      if (arda && arda.state !== 'surrender') { G.street.surrender(arda); arda.surT = 999; arda.pos.lerp(ap, 0.2); }
      A().text(`KARTAL'IN ADAMLARI! Arda'ya isabet ettirmeden hepsini indir · Kalan: ${alive(g)}`); if (arda) G.target = arda.pos; yield;
    }
    if (arda) { yield* goTo(arda.pos, 'Arda\'nın yanına git', 2.6, '#9fe870'); }
    yield* say([
      ['arda', 'Abi! Geleceğini biliyordum… Bana senetleri gösterdiler. İki milyon. Benim için mi?'],
      ['deniz', 'Sen yaşa diye. Gerisini ben hallederim.'],
      ['arda', 'Artık tek başına taşımayacaksın abi. Komiser Aylin\'e her şeyi anlatırsak…'],
      ['deniz', 'Önce seni güvenli bir yere götürelim. Sonra konuşuruz.'],
    ]);
    S.flags.ardaSaved = true; S.flags.aylin = (S.flags.aylin || 0) + 1; save();
    // silah sesleri üzerine Komiser Aylin olay yerine gelir: Arda'yı Deniz kurtardı; polis onu yalnız güvenli eve götürür
    yield* say([
      ['aylin', 'Doktor! Köprü altından silah sesi ihbarı geldi, ekiple hemen çıktım. Yerdekiler Kartal\'ın adamları… Kardeşinizi tek başınıza mı kurtardınız?'],
      ['deniz', 'Arda\'yı kaçırmışlardı Komiser. Başka çarem yoktu.'],
      ['aylin', 'Kartal bunu yanına bırakmaz, Arda\'yı yine arar. Onu ekip arabamla tanık koruma evine götüreceğim; adresini benden başka kimse bilmeyecek.'],
      ['aylin', 'Sizinle Kartal arasında tek bir bağ kaldı: imzaladığınız o borç senedi. Senedi bulursanız ifadenizle birlikte onu içeri alırız.'],
      ['arda', 'Git abi, ben iyiyim. Komiserle gidiyorum. Kendine dikkat et.'],
    ]);
    if (arda && G.peds.includes(arda)) G.removePed(arda);
    G.hud.toast('ARDA GÜVENDE', 'Komiser Aylin, Arda\'yı ekip arabasıyla tanık koruma evine götürdü.', 'good');
    A().finish(true, 2500, 'Arda\'yı sen kurtardın · şimdi polisin koruması altında.');
  }

  function* chBus() {
    yield* say([['ece', 'Doktor! E-5\'te otobüs devrildi, beş yaralı aynı anda kapıda. Triyajı sen yap, kimi önce alıyoruz?']]);
    const k = yield* say([['deniz', '(START triyajı: yürüyebilen yeşil, solunumu yok siyah, şok ya da bilinç bozukluğu kırmızı.)']],
      ['Kalçası parçalanmış, soğuk terli, nabzı 132 olan kadın', 'Kolu kırık, bağırarak yürüyen genç', 'Havayolu açılınca da solumayan yaşlı adam', 'Bacağında yanık, ağrılı ama tansiyonu iyi şoför']);
    const tri = ['Doğru: şoktaki hasta kırmızı, ilk o.', 'Yürüyebilen hasta yeşil alanda bekleyebilir.', 'Havayolu açılınca solumayan hasta toplu yaralanmada siyah kodlanır; kaynağı yaşatılabilecek hastaya ver.', 'Stabil yanık sarı: beklemeli ama izlenmeli.'][k];
    yield* say([['ece', k === 0 ? 'Tamam hocam, kırmızı alana alıyoruz!' : 'Hocam… ' + tri + ' Kadını kırmızıya alıyorum!']]);
    if (k === 0) G.repAdd && G.repAdd('hosp', 4);
    const r = yield* bedCase('s_bus', 'Pelvis kırığı, şokta.');
    yield* say([['aylin', 'Doktor, otobüsü sıkıştıran kamyon Kaptan\'ın nakliye şirketine ait çıktı. Kaza değil, rakı kaçırırken devrilmişler.'], ['deniz', 'Hasta yaşarsa ifade verir. Ama önce yaşaması lazım.']]);
    save(); A().finish(true, 1600 + (r.perfect ? 900 : 0), r.okD ? 'Kadın embolizasyona alındı.' : 'Hasta yoğun bakıma kaldırıldı.');
  }

  function* chPort() {
    yield* say([['aylin', 'Doktor, bu gece limanda operasyon var. Kaptan\'ın konteynerinde kaçak ilaç olduğunu biliyoruz: sahte insülin, sahte antibiyotik.'], ['aylin', 'İçeride bir doktor gözü lazım. Kutuları tanıyacak birini arıyorum. Ekibim arkanda olacak.'], ['deniz', 'Hastalarıma sahte ilaç mı satıyorlar… Geliyorum.']]);
    const port = spot('Liman');
    yield* goTo(port, 'Pendik limanındaki konteyner sahasına git', 10);
    let g = gang(port, 4, LIMAN, 55);
    yield* clearGang(g, (n) => `LİMAN ÇETESİ! Konteyner bekçilerini indir · Kalan: ${n}`);
    yield* say([['aylin', 'İyi iş doktor! Takviye geliyor, onlar da… Dikkat, ikinci grup sağdan!']]);
    g = gang(port, 4, LIMAN, 65);
    yield* clearGang(g, (n) => `İKİNCİ DALGA! Siper al, kafa çıkarıp ateş et · Kalan: ${n}`);
    const box = port.clone().add(new THREE.Vector3(8, 0, -6)); G.world.collideCircle(box, 0.6, 0);
    yield* goTo(box, 'Konteynerdeki ilaç kolilerini incele', 3.5, '#19f0ff');
    const k = yield* say([['deniz', 'Bu insülin kalemlerinin seri numarası yok… soğuk zincir hiç görmemiş. Bunlar çocuklara gidecekti.'], ['sedat', 'Doktor! Baba limanda olduğunu duydu. O koliler Kaptan\'ı bitirir: bize getir, rakipten kurtuluruz, borcun da erir.']],
      ['Kolileri Komiser Aylin\'e teslim et (delil)', 'Kolileri Sedat\'a ver (−₺200.000 borç)']);
    if (k === 0) yield* handoff(POLIS_C, 'POLİS MEMURU', [['polis', 'Doktor bey, komiserim gönderdi. Kolileri delil torbasına alıyorum, tutanağa da imzanızı atarız.'], ['deniz', 'Seri numarası yok, soğuk zincir yok. Hepsini tek tek kaydedin.']], 'Koliler polise teslim edildi.');
    else yield* handoff(KARTAL, 'KARTAL\'IN ADAMI', [['kartalci', 'Doktor, Sedat abi yolladı. Kolileri arabaya atıyorum, sen yolunda ol.'], ['deniz', 'Bunlar hastaların eline geçmeyecek, değil mi?'], ['kartalci', 'Orası bizim işimiz doktor.']], 'Koliler Kartal\'ın adamına verildi.');
    if (k === 0) { S.flags.aylin = (S.flags.aylin || 0) + 2; S.flags.portEvidence = true; yield* say([['aylin', 'Bu delil için teşekkürler doktor. Kaptan\'ın şirketi mühürlendi.']]); }
    else { S.flags.portKartal = true; pay(200000); yield* say([['sedat', 'Baba memnun. Kaptan\'ın elinde artık koz kalmadı.'], ['aylin', 'Koliler kayboldu doktor. Kime verdiğinizi tahmin edebiliyorum.']]); }
    save(); A().finish(true, 2200, 'Liman operasyonu bitti.');
  }

  function* chBlood() {
    yield* say([['ece', 'Doktor, Liman çetesinin adamları dokuz yaşında bir kız getirdi. Kusuyor, derin derin soluyor. Babası… Kaptan.'], ['kaptan', 'Doktor. Aramızda ne olduysa olsun. Kızıma bak. Ne istersen veririm.'], ['deniz', 'Burada herkes sadece hasta. Ece, şekere bak, damar yolu açalım.']]);
    const r = yield* bedCase('s_dka', 'Kaptan\'ın kızı Elif.');
    yield* say([
      ['kaptan', r.okD ? 'Elif gözlerini açtı, "baba" dedi… Doktor, ben sana borçluyum.' : 'Yoğun bakıma aldılar… Yaşayacak mı doktor?'],
      ['kaptan', 'Kartal sana bir gün tuzak kurarsa, Liman\'ın çocukları senin tarafında olur. Söz.'],
      ['ece', 'Hocam, şeker yavaş yavaş düşüyor. Potasyumu iki saatte bir bakıyoruz.'],
    ]);
    S.flags.kaptanDebt = true; save(); A().finish(true, 2000 + (r.perfect ? 1000 : 0), 'Elif\'in tedavisi sürüyor.');
  }

  function* ch7() {
    yield* say([['kartal', 'Gel doktor, gel. Millet Bahçesi\'nde, havuzun başındayım.']]);
    yield* goTo(LM('MİLLET'), 'Pendik Millet Bahçesi\'ne git', 8);
    const told = (S.flags.aylin || 0) >= 2;
    yield* say(told
      ? [['kartal', 'Doktor… Komiser Aylin\'le kahve içmişsin. Depoyu da sen ötmüşsün.'], ['deniz', 'İnsanlar ölüyordu Cemil Bey! Sahte rakınız çocukları kör ediyordu!'], ['kartal', 'Ben sana kardeşinin hayatını verdim. Sen bana ihanet. Çocuklar, doktoru emekliye ayırın.']]
      : [['kartal', 'Doktor, sana güvendim. Ama Kaptan\'ın adamları "doktor bizimle konuşuyor" diyor.'], ['deniz', 'Yalan! Ben sizin için yaralı diktim, depo yaktım!'], ['kartal', 'Belki. Ama Kartal riski sevmez. Çocuklar…']]);
    const g = gang(LM('MİLLET'), 5, KARTAL, 60);
    G.gangFightT = G.t;
    while (alive(g) > 0 && !G.inHospital) { A().text(`KARTAL'IN ADAMLARI! Hayatta kal: kalanları indir ya da Marvard Acil'e sığın · Kalan: ${alive(g)}`); yield; }
    yield* say([['aylin', 'Doktor, telsizden duydum. Millet Bahçesi\'nde çatışma… Yaşıyorsan iyi. Kaptan bu gece Kartal\'ı vurmaya gidiyor, haberin olsun.']]);
    S.flags.betrayed = true; save(); A().finish(true, 2000, 'Kartal\'ın tuzağından kurtuldun.');
  }

  /* ---------- KİRLİ YOL: yardımcılar ---------- */
  function* waitS(sec) { const t0 = performance.now(); while (performance.now() - t0 < sec * 1000) yield; }
  function* waitFor(st) { while (!st.done) yield; }
  const dead = () => (S.flags.crewDead || (S.flags.crewDead = []));
  const CREW_NAME = (k) => k[0].toUpperCase() + k.slice(1);
  const crewKeys = (except = []) => ['serkan', 'mert', 'ozan', 'burak', 'tunc'].filter((k) => !dead().includes(k) && !except.includes(k));
  // ekip arabayla gelir: yol ağında arkadan yaklaşır, yanaşır, kapılar açılır, inip yürürler
  function* crewArrive(dest, keys) {
    const W = G.world, near = W.nodes.filter((n) => n.adj && n.adj.length).sort((a, b) => Math.hypot(a.x - dest.x, a.z - dest.z) - Math.hypot(b.x - dest.x, b.z - dest.z))[0];
    const from = near && near.adj.map((i) => W.nodes[i]).filter(Boolean).sort((a, b) => Math.hypot(b.x - dest.x, b.z - dest.z) - Math.hypot(a.x - dest.x, a.z - dest.z))[0];
    if (!near || !from) { joinCrew(keys); return; }
    // durak: hedefin 7 m önünde, yolun üstünde
    const stop = new THREE.Vector3(dest.x, 0, dest.z); { const dx = near.x - dest.x, dz = near.z - dest.z, l = Math.hypot(dx, dz) || 1; stop.x += dx / l * Math.min(7, l); stop.z += dz / l * Math.min(7, l); }
    const st0 = new THREE.Vector3(from.x, 0, from.z), mid = new THREE.Vector3(near.x, 0, near.z);
    if (st0.distanceTo(mid) > 80) st0.sub(mid).setLength(80).add(mid);   // 120 m dışında araç güncellenmez: yakından başlasın
    const path = [st0, mid, stop];
    const v = G.spawnVehicle('car', path[0].x, path[0].z, Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z), { mode: 'parked' });
    if (!v) { joinCrew(keys); return; }
    A().cleanup.push(() => { if (G.vehicles.includes(v) && v.driver !== 'player') G.removeVehicle(v); });
    v.driver = 'npc'; let seg = 0, sp = 0, done = false;
    v.kineFn = (dt) => {
      if (done) { v.vx = v.vz = 0; return; }
      const t = path[seg + 1], dx = t.x - v.pos.x, dz = t.z - v.pos.z, d = Math.hypot(dx, dz), last = seg + 1 === path.length - 1;
      const vmax = last ? Math.max(2, Math.min(14, Math.sqrt(2 * 4.5 * d))) : 14; sp += Math.max(-9 * dt, Math.min(5 * dt, vmax - sp));
      if (d < 0.6) { if (last) { done = true; sp = 0; v.vx = v.vz = 0; return; } seg++; return; }
      const want = Math.atan2(dx, dz), df = Math.atan2(Math.sin(want - v.yaw), Math.cos(want - v.yaw));
      // açı farkı büyükse yavaşla ve keskin dön: hedefin etrafında daire çizmesin
      sp = Math.min(sp, Math.max(2, 14 * Math.max(0, Math.cos(df))));
      v.yaw += df * Math.min(1, dt * (d < 8 ? 6 : 3));
      if (d < 3 && Math.abs(df) > 1.2) { seg++; if (seg >= path.length - 1) { done = true; sp = 0; v.vx = v.vz = 0; } return; }   // hedefi kaçırdıysa geçip devam et
      const st = Math.min(d, sp * dt); v.vx = Math.sin(v.yaw) * sp; v.vz = Math.cos(v.yaw) * sp; v.r = 0; v.pos.x += Math.sin(v.yaw) * st; v.pos.z += Math.cos(v.yaw) * st;
    };
    const tArr = G.t + 35;
    while (!done) { A().text('Ekip yolda… Ozan\'ın başında bekle');
      if (G.t > tArr) { v.pos.x = stop.x; v.pos.z = stop.z; done = true; }   // takılırsa sahne beklemesin
      yield; }
    v.kineFn = null; v.driver = null;
    yield* waitS(0.6);
    v.doorT.FL = 1; v.doorT.FR = 1; G.audio.door && G.audio.door(v.pos);
    yield* waitS(0.5);
    // kapılardan inerler
    const ms = G.crew.join(keys, v.pos);
    ms.forEach((mm, i) => { if (!mm || !mm.ped) return; const q = v.doorWorld(i % 2 ? -1 : 1); q.y = 0; mm.ped.pos.copy(q).add(new THREE.Vector3((i > 1 ? -1 : 0) * Math.sin(v.yaw), 0, (i > 1 ? -1 : 0) * Math.cos(v.yaw))); });
    A().cleanup.push(() => G.crew.dismiss());
    yield* waitS(1.1);
    v.doorT.FL = 0; v.doorT.FR = 0; G.audio.door && G.audio.door(v.pos);
  }
  // çatışma bitti: hemen konuşulmaz. Birkaç saniye nefes, etraf kollanır, sonra toplanılır
  function* calmDown(sec = 7) {
    const t0 = performance.now();
    while (performance.now() - t0 < sec * 1000) { A().text('Silah sesleri dindi… Etrafı kolla.'); yield; }
  }
  // olay yerinden uzaklaşma: yakındaki (yoksa yanına bırakılan) arabaya bin, ekip seninle; uzaklaş, sakin bir yerde dur ve in
  function* getaway(minDist = 150, why = 'Ekiple arabaya atlayın, buradan uzaklaşın') {
    const from = ppos().clone();
    let car = G.vehicles.filter((v) => !v.dead && v.kind !== 'police' && v.kind !== 'ambulance' && v.driver !== 'npc' && v.pos.distanceTo(from) < 30).sort((a, b) => a.pos.distanceTo(from) - b.pos.distanceTo(from))[0];
    if (!car) { const q = from.clone().add(new THREE.Vector3(3.5, 0, 2)); G.world.collideCircle(q, 2.2, 0); car = G.spawnVehicle('car', q.x, q.z, Math.random() * 6.28, { mode: 'parked' }); }
    while (!P().vehicle) { G.target = car ? car.pos : null; A().text(why); yield; }
    G.target = null;
    { const t0 = G.t; while (P().vehicle && !G.crew.boarded(P().vehicle) && G.t - t0 < 9) { A().text('Ekip arabaya biniyor… bekle'); yield; } }
    while (ppos().distanceTo(from) < minDist) { A().text(`Olay yerinden uzaklaş · ${Math.round(minDist - ppos().distanceTo(from))} m`); yield; }
    while (P().vehicle) { A().text('Sakin bir yerde dur ve arabadan in'); yield; }
    yield* settle('Sakin bir yerde dur ve arabadan in');
  }
  // ekip konuşmada oyuncuyu ortasına alır (halka), konuşma bitince serbest
  function* huddle(lines, only = null) {
    yield* onFoot('Araçtan in, ekip seni bekliyor');
    const ks = G.crew.alive().filter((k) => !only || only.includes(k)), pc = ppos().clone().setY(0);
    ks.forEach((k, i) => { const an = (i / ks.length) * Math.PI * 2 + 0.4, at = new THREE.Vector3(pc.x + Math.sin(an) * 2.1, 0, pc.z + Math.cos(an) * 2.1); G.world.collideCircle(at, 0.4, 0); G.crew.hold(k, at, pc); });
    yield* waitS(0.9);
    yield* say(lines);
    G.crew.release();
  }
  function joinCrew(keys) {
    const ms = G.crew.join(keys, ppos());
    A().cleanup.push(() => G.crew.dismiss());
    return ms;
  }
  function killCrew(key) { G.crew.kill(key); if (!dead().includes(key)) dead().push(key); save(); }
  // tek başına (ekip yokken) yerde yatan arkadaş: oyuncu gelince son sözlerini söyler
  function calmPolice() {
    G.policeCalm = true; G.wanted = 0; G.starPend = 0; G.wantedHeat = 0;
    for (const v of G.vehicles) if (v.kind === 'police' && v.driver === 'npc') { v.mode = 'traffic'; v.sirenOn = false; if (v.ai) { v.ai.edge = null; v.ai.sees = false; v.ai.lastSeen = null; v.ai.srch = null; v.ai.icpt = null; } }
    for (const p of G.peds) if (p.cop && !p.dead) { p._patrol = true; p._seen = false; p._last = null; p.target = null; if (p.state === 'fight') p.state = 'walk'; }
  }
  function* dyingFriend(key, pos, text, lines) {
    // arkadaş baştan olay yerinde, yerde kanlar içinde yatar: yaklaşırken görürsün; araçtan inip yanına gidince konuşur
    // bu yolda ve sahnede polis peşine düşmez: aranma silinir, yeni suç yıldız getirmez (duygu sahnesi bölünmesin)
    calmPolice(); A().cleanup.push(() => { G.policeCalm = false; });
    const at = pos.clone();
    const m = G.crew.join([key], at)[0];
    if (m && m.ped) { m.ped.pos.copy(at); m.hold = at.clone(); m.dying = true; m.ped.h.force && m.ped.h.force('Dead', 0); }
    let bleedT = 0;
    const fx = () => { if (m && m.ped && (bleedT -= G.dt) <= 0) { bleedT = 2.5; G.fx.ooze && G.fx.ooze(m.ped.pos, 0.2); } };
    A().cleanup.push(() => { if (m) m.dying = false; });
    while (Math.hypot(ppos().x - at.x, ppos().z - at.z) > 14 || inRide()) { fx(); A().text(inRide() && Math.hypot(ppos().x - at.x, ppos().z - at.z) < 40 ? CREW_NAME(key) + ' yerde yatıyor · araçtan in' : `${text} · ${Math.round(Math.hypot(ppos().x - at.x, ppos().z - at.z))} m`); G.target = at; yield; }
    // son adım: cesedin tam yanına (goTo hedefi ana caddeye kaydırır, burada kaydırma yok)
    { const bp = m && m.ped ? m.ped.pos.clone() : at; const mk = A().marker(bp, '#ff3b3b', 2); A().setObj(mk); G.target = bp;
      while (Math.hypot(ppos().x - bp.x, ppos().z - bp.z) > 2.4 || inRide()) { fx(); A().text(inRide() ? 'Araçtan in' : `${CREW_NAME(key)} yerde · yanına koş`); yield; }
      A().setObj(null); G.target = null; }
    yield* waitS(0.6);
    yield* say(lines);
    killCrew(key);   // ekip üyesi sahneye gelemese bile ölüm kaydedilir
    yield* waitS(1.5);
    G.policeCalm = false;   // sahne bitti: polis yeniden normal
  }
  const TUNC_C = { skin: 0xd0a07a, shirt: 0xe8e8ea, pants: 0x101014, shoes: 0x2a1a10, hair: 0x18100a };
  const PARALI = { skin: 0xc29068, shirt: 0x3a3a3c, pants: 0x18191c, shoes: 0x0b0b0b, hair: 0x0c0a08 };
  const NEAR = (x, z) => { const v = new THREE.Vector3(x, 0, z); return G.snapWide ? G.snapWide(v) : v; };

  // büyük olay anı: tam ekran sinematik kare (Gemini görseli), oyun donar
  // ara kart: oyun durur (G.modal), kart KENDİ zamanlayıcısıyla kapanır. Görev kodu modal'dayken ilerlemediği için
  // kapanışı görev döngüsünden beklemek kilitleniyordu.
  let shotOn = false;
  function* shot(img, title, sub, sec = 5) {
    chapterCard('', title, sub, img); G.modal = true; shotOn = true;
    const k = (e) => { if (e.code === 'Enter' || e.code === 'Space') end(); };
    const end = () => { if (!shotOn) return; shotOn = false; clearTimeout(tm); removeEventListener('keydown', k); G.modal = false; };
    const tm = setTimeout(end, Math.min(sec, 4) * 1000); addEventListener('keydown', k);
    A().cleanup && A().cleanup.push(end);
    while (shotOn) yield;
  }

  /* ---------- BÖLÜM 8 (yeni): Kartal ekibiyle gelir, ameliyattan çıkamaz ---------- */
  function* ch8() {
    yield* say([['ece', 'Doktor! Kartal Cemil\'i getirdiler, kasığından vurulmuş, çok kan kaybediyor. Yanında beş adam var, koridoru tuttular, kimseyi yaklaştırmıyorlar.'], ['deniz', 'Hasta hasta. Hazırlayın, geliyorum.']]);
    while (!G.inHospital) { A().text('Kartal vuruldu. Marvard Acil\'e dön.'); G.target = G.world.H.acilMarker; yield; }
    G.target = null;
    // ekip: acil koridorunda, sedyenin başında sıralanmış (sahne oyuncuları)
    const grp = G.interior.group || G.scene, actors = [];
    const base = new THREE.Vector3(60, 0, -46);
    ['serkan', 'mert', 'ozan', 'burak', 'tunc'].forEach((k, i) => {
      const h = humanModel('ped', G.crew.CREW[k].colors); h.root.position.set(base.x + i * 1.35, 0, base.z); h.root.rotation.y = Math.PI; grp.add(h.root); h.play('Idle', 0); actors.push({ k, h });
    });
    const tick = () => { for (const a of actors) a.h.update(1 / 60); };
    A().cleanup.push(() => { for (const a of actors) grp.remove(a.h.root); });
    yield* goTo(base.clone().add(new THREE.Vector3(2.7, 0, -3.2)), 'Kartal\'ın adamları koridorda. Yanlarına git', 3.5, '#ff9a1a');
    // seni ortalarına alırlar: oyuncunun önünde yarım halka (sıralandıkları taraf), yürüyerek yerlerine geçerler
    const pc = P().pos.clone().setY(0), mid = base.clone().add(new THREE.Vector3(2.7, 0, 0)), a0 = Math.atan2(mid.x - pc.x, mid.z - pc.z);
    actors.forEach((a, i) => { const an = a0 + (i - 2) * 0.62; a.spot = new THREE.Vector3(pc.x + Math.sin(an) * 1.9, 0, pc.z + Math.cos(an) * 1.9); a.home = a.spot.clone(); });
    const walkTo = function* (list, sp = 1.3, maxT = 4) {
      const t0 = performance.now();
      for (;;) {
        let moving = false; const dt = 1 / 60;
        for (const a of list) {
          const r = a.h.root.position, d = Math.hypot(a.spot.x - r.x, a.spot.z - r.z);
          if (d > 0.06) { moving = true; const st = Math.min(d, sp * dt); r.x += (a.spot.x - r.x) / d * st; r.z += (a.spot.z - r.z) / d * st; a.h.root.rotation.y = Math.atan2(a.spot.x - r.x, a.spot.z - r.z); a.h.play('Walk', 0.2); }
          else { { let df = Math.atan2(P().pos.x - r.x, P().pos.z - r.z) - a.h.root.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); a.h.root.rotation.y += df * 0.15; } a.h.play('Idle', 0.3); }
          a.h.update(dt);
        }
        if (!moving || performance.now() - t0 > maxT * 1000) break;
        yield;
      }
      for (const a of list) { a.h.root.position.x = a.spot.x; a.h.root.position.z = a.spot.z; a.h.root.rotation.y = Math.atan2(P().pos.x - a.spot.x, P().pos.z - a.spot.z); a.h.play('Idle', 0.3); a.h.update(1 / 60); }
    };
    yield* walkTo(actors);
    tick();
    const Q = {
      serkan: 'Babamız içeride doktor. Ne lazımsa söyle, kan dahil.',
      mert: 'Vuranı biliyorum. Sabaha kadar yaşamaz.',
      ozan: 'Abi… kurtulacak, değil mi?',
      burak: '…',
      tunc: 'Masraf önemli değil doktor. Her şeyin bir fiyatı var, bizde hepsi ödenir.',
    };
    // sırayla: konuşan bir adım öne çıkar, yüzü gösterilir, sonra yerine döner
    for (const a of actors) {
      a.spot = a.home.clone().lerp(P().pos.clone().setY(0), 0.32); yield* walkTo([a], 1.4, 1.5);
      tick(); const st = G.crew.intro(a.h.root, a.k, Q[a.k], 3.4, actors.filter((o) => o !== a).map((o) => o.h.root)); yield* waitFor(st);
      a.spot = a.home.clone(); yield* walkTo([a], 1.4, 1.5);
    }
    const r = yield* bedCase('s_kartal', 'Kartal vuruldu.');
    // ameliyathane: ne yapılırsa yapılsın kurtulamaz
    yield* shot('ev_kartal', '03.47', 'Monitörde düz çizgi. Koridorda beş kişi bekliyor.', 6);
    yield* say([
      ['ece', r.okD ? 'Hocam, kanamayı durdurdunuz ama… yoğun bakımda kalbi durdu. Yirmi dakika çalıştık. Olmadı.' : 'Hocam, kan basıncı alınamıyor… monitör düz çizgi. Yirmi dakika çalıştık. Olmadı.'],
      ['deniz', 'Saat 03.47. Kartal Cemil Baran… vefat etti.'],
      ['serkan', 'Babam… Bizi sokaktan o aldı doktor. Hepimizi.'],
      ['ozan', 'Elinden geleni yaptın abi. Gördüm, yaptın.'],
      ['mert', 'Kaptan\'ın adamları. Hepsini tek tek…'],
      ['tunc', 'Sakin Mert. Önce baba, sonra hesap. Doktor… Baba sana güvenirdi. Artık bizim abimiz sensin. Borcun da yok, defterler de bizde.'],
      ['aylin', 'Doktor, kapıdayım. Kartal\'ın defterleri ve bu çocuklar… hepsini bana teslim edersen bu iş burada biter. Etmezsen bu kapıdan bir daha giremem.'],
    ], ['Defterleri ve ekibi Komiser Aylin\'e teslim et', 'Ekibin abisi ol: Kartal\'ın yerine geç']);
    const k = D.choice;
    if (k === 0) {
      S.ended = 'TEMİZ SAYFA'; S.debt = 0;
      yield* say([['aylin', 'Hepiniz tutuklusunuz. Doktor, ifadeniz yarın saat dokuzda.'], ['ozan', 'Abi… sen de mi?'], ['deniz', 'Bir gün bana teşekkür edeceksin Ozan. Yaşarsan.'], ['ece', 'Bekleme salonu dolu doktor. Hoş geldin.']]);
      save(); showDebt(); A().finish(true, 5000, 'HİKÂYE TAMAMLANDI: ' + S.ended);
      vo.play('end_' + S.ended); chapterCard('SON', S.ended, 'Kartal öldü, defterler polise geçti. Marvard Acil\'de nöbetler sürüyor.');
      return;
    }
    S.flags.dirty = true; S.debt = 0;
    yield* say([['aylin', 'Yanlış tarafı seçtiniz doktor. Bu dosya kapanmadı.'], ['serkan', 'Abi. Yarın öğlen cenaze var, Kaynarca\'da. Yanımızda ol.'], ['ozan', 'Abi! Bize abi dedirttin ya, bitti, artık kaçış yok.'], ['deniz', '(Önlüğüm hâlâ beyaz. Ellerim değil.)']]);
    save(); showDebt(); A().finish(true, 3000, 'Kartal\'ın ekibi artık seni "abi" diye çağırıyor.');
    chapterCard('KİRLİ YOL', 'ABİ', 'Beş kardeş, bir doktor. Bu hayattan sağ çıkan olmadı.');
  }

  /* ---------- K1: cenaze ve baskın ---------- */
  function* kCenaze() {
    yield* say([['serkan', 'Abi, cenaze Kaynarca\'da. Gel, yanımızda dur.'], ['tunc', 'Kaptan\'ın adamları da gelecekmiş diyorlar. Silahını unutma abi.']]);
    const park = LM('KAYNARCA');
    yield* goTo(park, 'Kaynarca\'daki cenazeye git', 9);
    joinCrew(crewKeys());
    yield* huddle([['serkan', 'Babamın mezarına ilk toprağı ben attım. On iki yaşındaydım ilk gördüğümde. Ekmek almıştı bana.'], ['mert', 'Bana da ilk silahı o vermişti. "Kimseyi korkutmak için değil, kimse seni korkutmasın diye" demişti.'], ['ozan', 'Ben tıp okuyacaktım abi. Baba söz vermişti, dershane parasını o verecekti.'], ['deniz', 'Okursun Ozan. Ben söz veriyorum.'], ['burak', 'Geliyorlar. Üç araba.']]);
    let g = gang(park, 6, LIMAN, 60);
    yield* clearGang(g, (n) => `KAPTAN'IN ADAMLARI CENAZEYİ BASTI! Ekiple birlikte karşılık ver · Kalan: ${n}`);
    yield* calmDown(7);
    yield* huddle([['mert', 'Cenazede! Cenazede ateş açtılar ya!'], ['tunc', 'Bu iş artık para işi değil, onur işi. Ama para da lazım. Limandaki işlerini biz alacağız.'], ['serkan', 'Önce bir nefes alalım Tunç. Abi, iyi misin? Elin kanıyor.'], ['deniz', 'Benim değil Serkan. Onların.']]);
    save(); A().finish(true, 3000, 'Cenaze baskını püskürtüldü.');
  }

  /* ---------- K2: ticaret ---------- */
  function* kTicaret() {
    yield* say([['tunc', 'Abi, limanda Kaptan\'ın bıraktığı bir iş var: konteyner, mal, alıcı. Gece teslim. Ben pazarlığı yaparım, siz arkamı kollayın.'], ['ozan', 'Tunç abi her şeyin fiyatını bilir abi. Bir gün bize de öğretecek.']]);
    const port = spot('Liman');
    yield* goTo(port, 'Ekiple limandaki teslimata git', 10);
    joinCrew(crewKeys());
    yield* huddle([['tunc', 'Para çantası bende. Siz etrafı tutun.'], ['burak', 'Alıcı tek başına gelmedi.']]);
    let g = gang(port, 7, LIMAN, 60);
    yield* clearGang(g, (n) => `PUSU! Alıcı Liman çetesiyle geldi · Kalan: ${n}`);
    yield* calmDown(7);
    yield* huddle([['tunc', 'Mal bizde, para bizde. Payları ben dağıtırım: herkese yüz bin.'], ['ozan', 'Yüz bin mi? Konteynerdeki mal dört yüz bin eder demiştin ya Tunç abi…'], ['tunc', 'Masraflar var Ozan. Polise, limana, şoföre… Sen hesabı bana bırak.'], ['mert', 'Ozan, bırak. Tunç olmasa elimizde bir kuruş olmazdı.'], ['ozan', '…Tamam abi.']]);
    // önce limandan uzaklaşılır; sakin bir yerde Ozan ile baş başa
    yield* getaway(160, 'Polis gelmeden ekiple arabaya atlayın, limandan uzaklaşın');
    yield* huddle([['ozan', 'Abi, bir şey diyeceğim. Ben bu işi bırakıp tıbbiyeye girersem… sen bana ders verir misin?'], ['deniz', 'Veririm Ozan. Anatomiyle başlarız. Ama önce bu hayattan çıkman lazım.'], ['ozan', 'Çıkacağım abi. Son bir iş daha.']], ['ozan']);
    G.money += 100000; save(); A().finish(true, 0, 'Payın: ₺100.000. Hesap bir yerde tutmuyor.');
  }

  /* ---------- K3: eksik hesap — Ozan'ı pusu ---------- */
  function* kEksikHesap() {
    yield* say([['ozan', 'Abi… Tunç\'un defterini buldum. Limandan dört yüz değil, yedi yüz bin almış. Bize yalan söylemiş. Mert\'e söyleyemedim, inanmaz.'], ['ozan', 'Sahildeki eski iskeleye gel, kimse yok orada. Defteri sana göstereyim.'], ['deniz', 'Kimseye söyleme Ozan. Geliyorum.']]);
    const pier = NEAR(-240, SEA - 16);
    yield* goTo(pier, 'Sahildeki eski iskelede Ozan seni bekliyor', 8, '#ff3b3b');
    const m = G.crew.join(['ozan'], pier)[0];
    if (m) { m.ped.pos.copy(pier); m.hold = pier.clone(); m.face = ppos().clone(); }
    // araçtan inince Ozan iskelenin ucunda görünür; yanına yürürsün
    yield* goTo(m && m.ped ? m.ped.pos.clone() : pier, 'Ozan iskelede seni bekliyor · yanına yürü', 3.6, '#9fe870');
    yield* waitS(1.2);
    // pusu: uzaktan iki el ateş
    G.audio.shot && G.audio.shot(pier, 1); G.fx.flash && G.fx.flash(pier.clone().add(new THREE.Vector3(18, 1.5, 6)), 0xffb060, 140, 0.06);
    yield* waitS(0.4); G.audio.shot && G.audio.shot(pier, 1);
    // Ozan vurulur ve yere yığılır; konuşma o yatarken başlar
    if (m && m.ped) { m.dying = true; m.ped.h.force && m.ped.h.force('Dead', 0.1); G.fx.blood && G.fx.blood(m.ped.pos); G.audio.hurt && G.audio.hurt(m.ped.pos, 1); }
    yield* waitS(1.6);
    yield* say([['ozan', 'Abi… sırtım… yanıyor…'], ['deniz', 'Bana bak Ozan, bana bak! Bastırıyorum, nefes al!'], ['ozan', 'Defter… cebimde… Tunç… Tunç biliyordu buraya geleceğimi…'], ['ozan', 'Tıbbiyeye… girecektim abi… sen… ders verecektin…'], ['deniz', 'Ozan? Ozan!']]);
    killCrew('ozan');
    yield* shot('ev_ozan', 'OZAN', '19 yaşındaydı. Tıbbiyeye girecekti.', 6);
    // kontrol sende: ekibi ararsın, arabayla gelip inerler, Ozan'ın başına toplanırlar; konuşma ondan sonra
    const body = m && m.ped ? m.ped.pos.clone() : pier.clone();
    G.hud.toast && G.hud.toast('TELEFON', 'Serkan\'ı aradın. "Geliyoruz abi, yerinden kıpırdama." dedi.', '');
    yield* crewArrive(body, crewKeys(['tunc', 'ozan']));
    G.crew.mournAt(body, 'ozan');
    yield* waitS(3);
    yield* onFoot('Araçtan in, ekip Ozan\'ın başında');
    yield* say([['mert', 'OZAN! Kim yaptı bunu?! KİM?!'], ['serkan', 'Daha on dokuz yaşındaydı… Daha bıyığı yeni çıkıyordu…'], ['burak', 'Cebinde defter var. Tunç\'un el yazısı.'], ['deniz', 'Ozan bana bunu göstermek için çağırdı. Tunç bize yalan söylüyormuş. Ve bunu bilen tek kişi Ozan\'dı.'], ['mert', 'Hayır… Tunç bizim kardeşimiz… Hayır!'], ['serkan', 'Telefonu kapalı. Evinde değil. Kaçtı.'], ['burak', 'Bulacağız.']]);
    G.crew.endMourn();
    save(); A().finish(true, 0, 'Ozan öldü. Tunç kayıplarda.');
  }

  /* ---------- K4: av — Burak tek başına ---------- */
  function* kAv() {
    yield* say([['serkan', 'Abi, Tunç sanayide Kaptan\'ın eski deposuna paralı adam toplamış diyorlar. Gidiyoruz.'], ['burak', 'Ben arkadan dolaşacağım. Tac Mahal tarafından. Tek başıma daha sessiz olurum.'], ['mert', 'Dikkat et Burak. Bir kardeş daha kaybedemem.']]);
    const depo = NEAR(240, 240);
    yield* goTo(depo, 'Ekiple Tunç\'un deposuna git', 10);
    joinCrew(crewKeys(['tunc', 'burak']));
    let g = gang(depo, 7, PARALI, 65);
    yield* clearGang(g, (n) => `TUNÇ'UN PARALI ADAMLARI! · Kalan: ${n}`);
    yield* calmDown(6);
    yield* huddle([['mert', 'Tunç burada değil! Bizi buraya o çekti!'], ['serkan', 'Burak telefonu açmıyor… Abi, Burak!']]);
    yield* dyingFriend('burak', LM('TAC MAHAL'), 'Burak\'ı bul (Tac Mahal parkı, tenha köşe)', [['burak', 'Abi… geldin…'], ['burak', 'Tunç… arkamdaydı… "Sen hep fazla sessizdin Burak" dedi… gülümsedi…'], ['burak', 'Mert\'e söyle… tek başına gitmesin…'], ['deniz', 'Burak, kal benimle! Burak!']]);
    yield* shot('ev_burak', 'BURAK', 'Hayatında üç kelimeden fazla konuşmazdı.', 5);
    G.crew.mournAt(LM('TAC MAHAL'), 'burak');
    yield* say([['serkan', 'Burak hayatında üç kelimeden fazla konuşmazdı. Son sözü bile bizim içindi.'], ['mert', 'Ben o adamı kendi ellerimle bulacağım.'], ['serkan', 'Mert, sakın tek başına…']]);
    G.crew.endMourn();
    save(); A().finish(true, 0, 'Burak öldü. Tunç ekibi tek tek avlıyor.');
  }

  /* ---------- K5: Mert ve Serkan ---------- */
  function* kSerkan() {
    yield* say([['serkan', 'Abi, Mert gitti! "Tunç\'un yerini buldum" dedi, Tavşantepe\'ye tek başına gitti!'], ['deniz', 'Ben gidiyorum. Sen çocuklarının yanında kal Serkan.']]);
    yield* dyingFriend('mert', LM('TAVŞANTEPE'), 'Mert\'e yetiş (Tavşantepe metrosunun arkası)', [['mert', 'Abi… haha… bu sefer… pek deli değilmişim…'], ['mert', 'Beni ilk o dövdü biliyor musun… Tunç… on dört yaşında… sonra kardeş olduk…'], ['mert', 'Serkan\'a söyle… çocukları… alıp gitsin… bu şehirden…'], ['deniz', 'Mert, nefes al. Ben buradayım.']]);
    G.crew.mournAt(LM('TAVŞANTEPE'), 'mert');
    yield* waitS(1.5); G.crew.endMourn();
    yield* say([['serkan', 'Abi… Tunç aradı. Millet Bahçesi\'nde konuşalım diyor, "aramızda kalsın" diyor. Çocukları bacanağa bıraktım. Bu işi bitireceğim.'], ['deniz', 'Bekle Serkan! Tek başına gitme, geliyorum!']]);
    yield* dyingFriend('serkan', LM('MİLLET'), 'Serkan\'a yetiş (Millet Bahçesi)', [['serkan', 'Geç kaldın abi… Ama iyi ki geldin…'], ['serkan', 'Tunç… "Pendik\'in tek sahibi ben olacağım" dedi… "Siz hep fazlaydınız" dedi…'], ['serkan', 'Kızım Elif ilkokula başladı… oğlum Emir yürümeyi yeni öğrendi… onlara… babanız bir doktorun kollarında öldü de… güzel bir şey söyle…'], ['deniz', 'Söyleyeceğim Serkan. Söz.']]);
    yield* shot('ev_serkan', 'SERKAN', 'Elif ilkokula başladı. Emir yürümeyi yeni öğrendi.', 6);
    let g = gang(LM('MİLLET'), 5, PARALI, 65);
    yield* clearGang(g, (n) => `TUNÇ'UN ADAMLARI! Hayatta kal · Kalan: ${n}`);
    save(); A().finish(true, 0, 'Beş kardeşten bir sen kaldın. Bir de Tunç.');
  }

  /* ---------- K6: final — iki kişi kaldı ---------- */
  // SON MERMİ: sinema bantları, ağır çekim; 1) yerdeki Tunç'un eline yakın plan 2) namlu ateşi 3) kurşunun arkasından takip
  // 4) Deniz'in göğsüne isabet, yan plan, sendeleme 5) karartma. Zaman gerçek saatle ilerler (ağır çekim oyun zamanını yavaşlatır)

  // FİNAL: vurulduktan sonra Marvard Acil resüsitasyon sedyesinde POV uyanış. Göğüste tüp, başında iki asistan.
  function* wakeUp() {
    const I = G.interior, b = I && I.beds && I.beds[0]; if (!b) return;
    const V = THREE.Vector3, P0 = P(), pr = b.patient.root, wasVis = pr.visible;
    pr.visible = true; pr.updateMatrixWorld(true);
    const head = pr.localToWorld(new V(0, 1.62, 0.05)), feet = pr.localToWorld(new V(0, 0.1, 0.05));
    const chest = pr.localToWorld(new V(0.16, 1.22, 0.13)), axis = feet.clone().sub(head).setY(0).normalize(), side = new V(-axis.z, 0, axis.x);
    pr.visible = false;
    // oyuncu hastaneye; kendi gövdesi gizli (gözünden bakıyoruz)
    if (P0.vehicle) P0.exitVehicle(true);
    P0.pos.copy(b.world); P0.vel && P0.vel.set(0, 0, 0); P0.hp = 100; P0.root.visible = false; G.wanted = 0;
    const sgn = Math.sign(chest.clone().sub(head).dot(side)) || 1;   // tüp göğsün vurulan yanından dışarı çıkar
    // göğüs tüpü + gazlı bez + su altı drenaj kabı
    const grp = new THREE.Group();
    const path = new THREE.CatmullRomCurve3([chest.clone(), chest.clone().addScaledVector(side, sgn * 0.22).add(new V(0, 0.03, 0)), chest.clone().addScaledVector(side, sgn * 0.5).setY(chest.y - 0.12), chest.clone().addScaledVector(side, sgn * 0.62).addScaledVector(axis, 0.25).setY(0.45), chest.clone().addScaledVector(side, sgn * 0.7).addScaledVector(axis, 0.3).setY(0.3)]);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(path, 40, 0.011, 8), new THREE.MeshStandardMaterial({ color: 0xe8f0f0, transparent: true, opacity: 0.85, roughness: 0.2 })));
    const tip = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.getPoints(40).slice(0, 12)), 12, 0.0115, 8), new THREE.MeshStandardMaterial({ color: 0x8a0d12, roughness: 0.4 }));
    grp.add(tip);   // tüpün ilk kısmında kan
    const gauze = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.004, 0.09), new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 1 })); gauze.position.copy(chest).add(new V(0, -0.01, 0)); gauze.rotation.y = Math.atan2(axis.x, axis.z); grp.add(gauze);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.016, 12), new THREE.MeshStandardMaterial({ color: 0x7a1414, roughness: 0.6 })); spot.rotation.x = -Math.PI / 2; spot.position.copy(chest).add(new V(0, -0.007, 0)); grp.add(spot);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.12), new THREE.MeshStandardMaterial({ color: 0xdfe9ee, transparent: true, opacity: 0.55, roughness: 0.1 }));
    box.position.copy(chest).addScaledVector(side, sgn * 0.72).addScaledVector(axis, 0.3).setY(0.15); box.rotation.y = Math.atan2(axis.x, axis.z); grp.add(box);
    const blood = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.1), new THREE.MeshStandardMaterial({ color: 0x7a0c10 })); blood.position.copy(box.position).add(new V(0, -0.1, 0)); blood.rotation.y = box.rotation.y; grp.add(blood);
    G.scene.add(grp);
    // iki asistan: yatak ayak ucunda, sana bakıyor
    const J = G.juniors && G.juniors._idle; if (J) for (const w of Object.values(J)) w.busy = true;
    const mk = (k, f, off) => {
      const h = humanModel(G.assets && G.assets['jr_' + k] ? 'jr_' + k : f ? 'ped_f' : 'ped_m', { skin: f ? 0xe8c0a0 : 0xd8a882, shirt: 0x1d2f55, pants: 0x1d2f55, shoes: 0xf2f2f2, hair: 0x241810 });
      const at = feet.clone().addScaledVector(axis, -0.15).addScaledVector(side, off); at.y = 0;
      h.root.position.copy(at); h.root.rotation.y = Math.atan2(head.x - at.x, head.z - at.z); G.scene.add(h.root); h.play && h.play('Idle', 0); return h;
    };
    const dil = mk('dilara', true, 0.62), brk = mk('berk', false, -0.62);
    // POV: başının olduğu yerden, hafif yukarıdan ayak ucuna doğru; nefesle hafif oynar
    const eye = head.clone().add(new V(0, 0.2, 0)).addScaledVector(axis, 0.1);
    let look = feet.clone().setY(0.9), lookT = feet.clone().setY(1.55), tilt = 0;
    const T0 = performance.now(), sec = () => (performance.now() - T0) / 1000;
    G.cine = true;
    G.cineCam = (camera) => {
      const t = sec(), br = Math.sin(t * 1.6) * 0.012;
      camera.position.set(eye.x, eye.y + br, eye.z); look.lerp(lookT, 0.02);
      camera.up.set(Math.sin(tilt) * side.x, Math.cos(tilt), Math.sin(tilt) * side.z); camera.lookAt(look); camera.up.set(0, 1, 0);
      camera.fov += (55 - camera.fov) * 0.1; camera.updateProjectionMatrix();
    };
    const hudEls = [...document.querySelectorAll('#hud, #minimap, .hud, #shiftBar, #spNazar')]; hudEls.forEach((e) => (e.style.visibility = 'hidden'));
    const lid = document.createElement('div');   // göz kapakları: kırpışarak açılır
    lid.style.cssText = 'position:fixed;inset:0;z-index:58;pointer-events:none;background:radial-gradient(ellipse 70% 42% at 50% 50%, transparent 55%, #000 100%)';
    lid.innerHTML = '<div style="position:absolute;left:0;right:0;top:0;height:50%;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:50%;background:#000"></div>';
    document.body.appendChild(lid); const [up, dn] = lid.children;
    const cv = G.renderer.domElement; cv.style.transition = 'none'; cv.style.filter = 'blur(10px) brightness(0.6) saturate(0.5)';
    let ended = false;
    const end = () => { if (ended) return; ended = true; G.cine = false; G.cineCam = null; lid.remove(); cv.style.filter = ''; hudEls.forEach((e) => (e.style.visibility = '')); grp.removeFromParent(); dil.root.removeFromParent(); brk.root.removeFromParent(); pr.visible = wasVis; P0.root.visible = true; if (J) for (const w of Object.values(J)) w.busy = false; };
    { const a = G.missions.active && A(); a && a.cleanup && a.cleanup.push(end); }
    const lids = (o) => { up.style.height = dn.style.height = (50 * (1 - o)) + '%'; };
    let beepT = 0;
    const tick = function* (dur, fn) { const t1 = sec() + dur; while (sec() < t1) { const dt = 1 / 60; dil.update && dil.update(dt); brk.update && brk.update(dt); if ((beepT -= dt) <= 0) { beepT = 0.82; G.audio.beep && G.audio.beep(1050, 0.06, 0.035); } fn && fn(1 - (t1 - sec()) / dur); yield; } };
    // 1) karanlık, yalnız monitör sesi
    yield* tick(2.2);
    // 2) iki kırpışma, sonra açılış; bulanıklık yavaşça kaybolur
    yield* tick(0.5, (k) => lids(k * 0.35)); yield* tick(0.35, (k) => lids(0.35 * (1 - k)));
    yield* tick(0.7, (k) => lids(k * 0.6)); yield* tick(0.3, (k) => lids(0.6 * (1 - k * 0.7)));
    cv.style.transition = 'filter 4s'; cv.style.filter = 'blur(1.5px) brightness(0.9) saturate(0.85)';
    yield* tick(1.4, (k) => { lids(0.18 + k * 0.82); tilt = 0.06 * (1 - k); });
    lid.style.background = 'radial-gradient(ellipse 80% 60% at 50% 50%, transparent 60%, rgba(0,0,0,.75) 100%)';
    yield* say([['deniz', '(Işık… Bip sesleri… Göğsümde bir ağırlık var… Tüp mü bu?)'], ['dilara', 'Hocam? Hocam, beni duyuyor musunuz? Berk, gözlerini açtı!']], null, true);
    // 3) bakış göğse iner: tüp ve drenaj
    lookT = chest.clone().addScaledVector(side, sgn * 0.42).addScaledVector(axis, 0.3).setY(0.55);
    yield* tick(2.6);
    yield* say([['berk', 'Kurşun sol göğsünüzden girmiş hocam, hemotoraks. Tüpü güvenli üçgenden Dilara taktı, ben iki ünite kan verdim. Tansiyonunuz toparladı.']], null, true);
    lookT = feet.clone().setY(1.55);
    cv.style.filter = '';
    yield* tick(1.4);
    yield* say([['dilara', 'Tebrikler doktor, hayattasın. Eğittiğin asistanların seni kurtardı.'], ['deniz', 'Güvenli üçgen… Beşinci aralık… Aferin size. Sizi iyi yetiştirmişim.'], ['berk', 'Siz dinlenin hocam. Bu gece acil bizde.']], null, true);
    yield* tick(1.6);
    // 4) gözler kapanır: bölüm sonu
    yield* tick(1.6, (k) => lids(1 - k));
    end(); G.cine = true;   // kararmış ekranda kartı bekle
    cv.style.transition = 'none'; cv.style.filter = 'brightness(0)';
  }
  G._wakeUp = wakeUp;   // test: final uyanış sahnesi
  function* lastBullet(t) {
    const V = THREE.Vector3, P0 = P(), tp = t ? t.pos.clone() : ppos().clone().add(new V(2, 0, 0));
    const bars = document.createElement('div');
    bars.style.cssText = 'position:fixed;inset:0;z-index:60;pointer-events:none';
    bars.innerHTML = '<div style="position:absolute;left:0;right:0;top:0;height:0;background:#000;transition:height .6s"></div><div style="position:absolute;left:0;right:0;bottom:0;height:0;background:#000;transition:height .6s"></div><div style="position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(40,0,0,.55));opacity:0;transition:opacity .8s"></div><div style="position:absolute;inset:0;background:#000;opacity:0;transition:opacity 1.1s"></div>';
    document.body.appendChild(bars);
    const [top, bot, vig, black] = bars.children;
    const hudEls = [...document.querySelectorAll('#hud, #minimap, .hud')]; hudEls.forEach((e) => (e.style.visibility = 'hidden'));
    const end = () => { G.cine = false; G.cineCam = null; G.slowmo = 0; G.slowK = 0; bars.remove(); hudEls.forEach((e) => (e.style.visibility = '')); };
    A().cleanup && A().cleanup.push(end);
    requestAnimationFrame(() => { top.style.height = bot.style.height = '11%'; vig.style.opacity = '1'; });
    G.cine = true; G.slowmo = 30; G.slowK = 0.18;
    // oyuncu Tunç'a dönük dursun
    P0.yaw = Math.atan2(tp.x - P0.pos.x, tp.z - P0.pos.z); if (P0.root) P0.root.rotation.y = P0.yaw;
    const chest = P0.pos.clone().setY(1.3), hand = tp.clone().add(chest.clone().sub(tp).setY(0).normalize().multiplyScalar(0.45)).setY(0.25);
    const dir = chest.clone().sub(hand).normalize(), side = new V(-dir.z, 0, dir.x);
    const bullet = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }));
    const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.02, 1, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.35, toneMapped: false, depthWrite: false }));
    let phase = 0, bt = 0, cam = { p: hand.clone().addScaledVector(side, 1.1).add(new V(0, 0.35, 0)).addScaledVector(dir, -0.6), l: hand.clone() };
    G.cineCam = (camera) => {
      camera.position.lerp(cam.p, phase === 2 ? 0.35 : 0.08); const L = new V().copy(cam.l);
      camera.lookAt(L); camera.fov += ((phase === 2 ? 38 : 30) - camera.fov) * 0.1; camera.updateProjectionMatrix();
    };
    const T0 = performance.now(), sec = () => (performance.now() - T0) / 1000;
    // 1) yerdeki el, kalp atışı
    G.audio.heart && G.audio.heart(1);
    while (sec() < 2.4) { cam.p.addScaledVector(dir, 0.002); yield; }
    // 2) namlu ateşi
    if (t && t.rig) t.rig.fire();
    G.fx.shot ? G.fx.shot(hand.clone(), hand.clone().addScaledVector(dir, 0.6)) : G.fx.spark && G.fx.spark(hand);
    G.audio.shot && G.audio.shot(hand, 1);
    phase = 2; G.scene.add(bullet, trail); bullet.position.copy(hand);
    // 3) kurşun takibi (gerçek saatte ~1.6 sn)
    const dist = hand.distanceTo(chest), t3 = sec();
    while (true) {
      bt = Math.min(1, (sec() - t3) / 1.6); const e = bt < 0.85 ? bt : 0.85 + (bt - 0.85) * 0.6;
      bullet.position.copy(hand).addScaledVector(dir, dist * e); bullet.lookAt(chest);
      const tl = Math.min(1.2, dist * e); trail.scale.set(1, 1, tl); trail.position.copy(bullet.position).addScaledVector(dir, -tl / 2); trail.lookAt(chest);
      cam.p.copy(bullet.position).addScaledVector(dir, -0.9).addScaledVector(side, 0.25).add(new V(0, 0.12, 0)); cam.l.copy(bullet.position).addScaledVector(dir, 2);
      if (bt >= 1) break; yield;
    }
    // 4) isabet: yan plan, kan, sendeleme
    G.scene.remove(bullet, trail); bullet.geometry.dispose(); trail.geometry.dispose();
    G.fx.blood && G.fx.blood(P0.pos.clone().setY(0.2), 0.9); G.audio.hurt && G.audio.hurt(P0.pos, 1);
    if (!G.god) P0.hp = Math.min(P0.hp, 6); G.hud.flash && G.hud.flash();
    if (P0.h && P0.h.force && P0.h.has && P0.h.has('Dead')) P0.h.force('Dead', 0.35);
    phase = 1; cam.p.copy(chest).addScaledVector(side, -2.4).addScaledVector(dir, 0.6).setY(1.15); cam.l.copy(chest).setY(1.0);
    const t4 = sec();
    while (sec() - t4 < 2.8) { cam.p.addScaledVector(side, -0.003); cam.l.y -= 0.0012; yield; }
    // 5) karartma
    black.style.opacity = '1';
    yield* waitS(1.2);
    end();
  }
  function* kFinal() {
    yield* say([['tunc', 'Abi. Kalan iki kişiyiz. Eski tersane, gece yarısı. Tek gel.'], ['deniz', 'Neden Tunç? Neden hepsi?'], ['tunc', 'Para abi. Hep paraydı. Onlar kardeşlik diye ağladı, ben hesap yaptım. Gel, bitirelim.']]);
    // son hesaplaşma: tersaneye giderken ve çatışma boyunca polis karışmaz (aranma silinir, yeni suç yıldız getirmez)
    calmPolice(); A().cleanup.push(() => { G.policeCalm = false; });
    const yard = NEAR(360, SEA - 20);
    yield* goTo(yard, 'Eski tersaneye git. Yalnızsın.', 10, '#ff3b3b');
    let g = gang(yard, 4, PARALI, 60);
    yield* clearGang(g, (n) => `TUNÇ'UN SON ADAMLARI · Kalan: ${n}`);
    // Tunç: adamları düşünce kendisi çıkar — karşına dikilir, konuşur, seni vurup yaralar; sonra hesaplaşma
    yield* waitS(1.2);
    const fw = new THREE.Vector3(); G.camera.getWorldDirection(fw); fw.y = 0; if (fw.lengthSq() < 0.01) fw.set(0, 0, -1); fw.normalize();
    const spot = ppos().clone().addScaledVector(fw, 11); { const h = G.world.collideCircle(spot, 0.5, 0.2, 1.6); if (h) { spot.x += h.nx * (h.depth + 0.6); spot.z += h.nz * (h.depth + 0.6); } }
    const t = gang(spot, 1, TUNC_C, 420, 'duz')[0];
    let tMark = null;
    if (t) {
      t.boss = true; t.crewName = 'TUNÇ'; if (t.rig) t.rig.set('pistol');
      t.noGore = true; t.minHp = 40;   // pompalıyla bile parçalanmaz, son konuşmadan önce ölmez
      t.pos.copy(spot); t.state = 'idle'; t.target = null; t.fireCd = 99;
      const face = () => { t.yaw = Math.atan2(ppos().x - t.pos.x, ppos().z - t.pos.z); };
      let walk = 1.6;
      t.ctrl = (dt) => { face(); if (walk > 0) { walk -= dt; return { sp: 1.3, anim: 'Walk' }; } return { sp: 0, anim: 'Idle' }; };   // ağır adımlarla yaklaşır, durur
      tMark = { pos: t.pos, color: '#ff3b3b', label: 'TUNÇ', mission: true, mat: { uniforms: { uT: { value: 0 } } }, chev: new THREE.Object3D(), remove() { const i = G.markers.indexOf(tMark); if (i >= 0) G.markers.splice(i, 1); } };
      G.markers.push(tMark); A().cleanup && A().cleanup.push(() => tMark.remove());
      G.hud.big && G.hud.big('TUNÇ', 'Karşında duruyor. Elinde tabanca.', 'bad', 2.6);
      yield* waitS(2.2);
    }
    yield* say([['tunc', 'Biliyor musun abi, Ozan\'ı ilk vurduğumda elim titredi. Burak\'ta titremedi. Serkan\'da hiç.'], ['deniz', 'Ozan sana abi derdi Tunç.'], ['tunc', 'Herkes bana abi derdi. Sonra sana demeye başladılar.']]);
    if (t && !t.dead) {
      // Tunç ilk ateşi açar: omzundan vurulursun (ölmezsin), yere sendeleyip toparlanırsın
      if (t.rig) t.rig.fire();
      G.audio.shot && G.audio.shot(t.pos, 1);
      G.fx.blood && G.fx.blood(ppos().clone().setY(0.2), 0.5);
      if (!G.god) { P().hp = Math.max(30, Math.min(P().hp, 100) - 55); } G.hud.flash && G.hud.flash();
      G.audio.hurt && G.audio.hurt(ppos(), 1); if (P().h && P().h.oneShot && P().h.has && P().h.has('Hit')) P().h.oneShot('Hit');
      G.cam && G.cam.shake && G.cam.shake(0.8);
      yield* waitS(0.9);
      yield* say([['deniz', 'Ah… omzum…'], ['tunc', 'Bu Ozan\'dan selam abi. Kalk. Yerde ölen adam olma.']]);
      t.ctrl = null; t.state = 'fight'; t.target = G.player; t.fightT = 1e9; t.fireCd = 1.2;   // hesaplaşma
    }
    // hesaplaşma boyunca ölmezsin (son sahne oynanmadan oyun bitmesin): canın en az 8'de kalır
    G.noDie = true; A().cleanup && A().cleanup.push(() => { G.noDie = false; });
    while (t && !t.dead && t.hp > 70) { A().text(`TUNÇ · Canı: ${Math.max(0, Math.round(t.hp / 4.2))}% · yaralısın, siper al`); yield; }
    // Tunç yere yığılır — öldü sanırsın; yanına gidince yerden son mermisini sana sıkar
    if (t && !t.dead) {
      t.hp = 99999; t.target = null; t.fireCd = 99; t.state = 'idle';
      t.ctrl = () => ({ sp: 0, anim: 'Dead' }); t.h.force && t.h.force('Dead', 0.1);
      G.audio.hurt && G.audio.hurt(t.pos, 1); G.fx.ooze && G.fx.ooze(t.pos, 0.6);
      if (tMark) tMark.label = 'TUNÇ · YERDE';
      const t0 = performance.now(); let bl = 0;
      while (performance.now() - t0 < 40000) {
        const d = t.pos.distanceTo(ppos());
        A().text(inRide() ? 'Tunç yerde kıpırdamıyor · araçtan in' : d > 2.6 ? 'Tunç yere yığıldı. Kıpırdamıyor… Yanına git' : '');
        if (d < 2.6 && !inRide()) break;
        if ((bl += 1) % 150 === 0) G.fx.ooze && G.fx.ooze(t.pos, 0.3);
        yield;
      }
      yield* waitS(0.7);
    }
    if (tMark) tMark.remove();
    // son mermi: yerden, sana — ağır çekim sinematik
    yield* lastBullet(t);
    yield* shot('ev_tersane', 'SON MERMİ', 'Yerden. Sana.', 4);
    yield* say([['tunc', 'Son mermim… sana kalmıştı abi… Öldü sandın, değil mi…'], ['deniz', 'Göğsümden… geçti… ben doktorum, biliyorum… çok vaktim yok…'], ['tunc', 'Abi… Ozan\'ın defteri… o hesap… hiç tutmayacaktı zaten…'], ['deniz', 'Hiçbir hesap tutmaz Tunç. Bu hayatta hiçbiri.'], ['tunc', '…'], ['deniz', 'Ozan… Burak… Mert… Serkan… Kartal… Geliyorum…']]);
    if (t && !t.dead) { t.minHp = null; t.hp = 1; t.kill(false, false, null); }
    G.noDie = false; if (t) t.ctrl = null; G.policeCalm = false;
    S.ended = 'KİRLİ KAN'; S.debt = 0; save(); showDebt();
    // karar: yere yığılırsın, karanlık… Marvard Acil'de sedyede uyanırsın
    G.renderer.domElement.style.transition = 'filter 1.2s'; G.renderer.domElement.style.filter = 'brightness(0)';
    yield* waitS(1.6);
    yield* wakeUp();
    G.cine = false;
    // kapanış: bölüm sonu kartı
    const fin = document.createElement('div');
    fin.style.cssText = 'position:fixed;inset:0;z-index:80;background:linear-gradient(rgba(0,0,0,.72),rgba(0,0,0,.88)),url(game/img/past/ev_kirlikan.webp) center/cover #000;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;transition:opacity 2.5s;color:#e8e6dc;font:500 24px/1.7 Georgia,serif;text-align:center;padding:0 12%';
    fin.innerHTML = '<div style="font:900 46px Rajdhani,Arial,sans-serif;letter-spacing:.3em;color:#b3121f;margin-bottom:28px">KİRLİ KAN</div>' +
      '<div>Kartal, Ozan, Burak, Mert, Serkan, Tunç.</div><div style="margin-top:14px">Dr. Deniz hayatta kalan tek kişi oldu. Onu yetiştirdiği asistanlar kurtardı.</div><div style="margin-top:26px;color:#ffd84a">Bu hayata bulaşan herkes, er ya da geç, bir şekilde bedelini öder.</div>' +
      '<div style="margin-top:40px;font:600 14px Rajdhani,sans-serif;letter-spacing:.3em;color:#7d8794">BÖLÜM SONU · Enter</div>';
    fin.id = 'kirliFin'; document.body.appendChild(fin); requestAnimationFrame(() => (fin.style.opacity = '1'));
    // bitiş ekranı: kendi zamanlayıcısıyla kapanır (modal'dayken görev döngüsü ilerlemez)
    G.modal = true; let finDone = false;
    yield* (function* () {
      const t0 = performance.now();
      const close = () => { if (finDone) return; finDone = true; removeEventListener('keydown', k2); clearTimeout(tm); fin.style.opacity = '0'; setTimeout(() => fin.remove(), 2600); G.modal = false; };
      const k2 = (e) => { if ((e.code === 'Enter' || e.code === 'Space') && performance.now() - t0 > 2500) close(); };
      const tm = setTimeout(close, 15000); addEventListener('keydown', k2);
      while (!finDone) yield;
    })();
    // ayakta "görev tamam" yok: kararmanın ardından Marvard Acil'de uyanırsın, hikâye tamamlandı
    // görev bitince görev döngüsü bu jeneratörü artık ilerletmez: uyanış zamanlayıcıyla
    G.renderer.domElement.style.transition = 'filter 0.6s'; G.renderer.domElement.style.filter = 'brightness(0)';
    A().silentEnd = true; A().finish(true, 0, '');
    G.later(1.2, () => {
      const money = G.money;
      if (G.respawnHospital) G.respawnHospital('Marvard Acil. On yıl geçti; göğsündeki tüp izi hâlâ duruyor.');
      G.money = money;   // hikâye sonu: ceza yok
      P().root.visible = true; P().h && P().h.play && P().h.play('Idle', 0.2);
      // 10 YIL SONRA: karakterlerin akıbeti, sonra Marvard Acil'de nöbet sürer (görevler bitti, hasta karşılama serbest)
      const after = () => {
        G.renderer.domElement.style.transition = 'filter 2.5s'; G.renderer.domElement.style.filter = '';
        G.later(1.4, () => G.hud.big('10 YIL SONRA · MARVARD ACİL', 'Hikâye tamamlandı. Görevler bitti; nöbetin sürüyor. Bekleyen hastalar var.', 'good', 7));
      };
      if (G.epilog && !G.epilog.on) {
        G.epilog.show(); G.renderer.domElement.style.filter = '';
        const wt = () => (G.epilog.on ? G.later(0.5, wt) : after()); G.later(0.5, wt);
      } else after();
    });
  }

  /* ---------- akış ---------- */
  function chapterCard(n, title, sub, img) { const im = img || CH_IMG[title] || null; chapBG.set(im, { rainy: RAINY.has(im), dur: 6 }); chapTxt.innerHTML = `<div><small>${n}</small><b>${title}</b><i>${sub}</i></div>`; chap.classList.remove('on'); void chap.offsetWidth; chap.classList.add('on'); }
  let wait = 35, ringing = false, introDone = !!S.flags.intro;
  function ring() {
    const c = CH[S.ch]; const w = WHO[c.call];
    phone.innerHTML = `📱 <b style="color:${w.c}">${w.name}</b> arıyor · <kbd>J</kbd> aç`; phone.classList.add('on'); ringing = true; G.audio.ringStart && G.audio.ringStart();
    G.audio.beep && G.audio.beep(1200, 0.12, 0.06);
  }
  function startChapter(retry) {
    const c = CH[S.ch]; phone.classList.remove('on'); ringing = false; G.audio.ringStop && G.audio.ringStop();
    if (retryM) { retryM.remove(); retryM = null; }
    if (retry) { S.retry = false; skipCall = true; G.hud.toast(`BÖLÜM ${S.ch + 1}: ${c.title}`, 'Kaldığın yerden: görev yeniden başladı.', 'good'); }
    else { chapterCard(`BÖLÜM ${S.ch + 1}`, c.title, c.where === 'hastane' ? 'Marvard Acil · nadir vaka' : 'Pendik sokakları'); vo.play('ch_' + c.title); callLive = true; }
    G.missions.begin({ quiet: true, id: 'story' + S.ch, title: `BÖLÜM ${S.ch + 1}: ${c.title}`, color: '#ff9a1a', desc: c.where === 'hastane' ? 'Marvard Acil\'de seni bekleyen var.' : 'Kartal\'ın işi.', run: c.run,
      onEnd: (ok) => { if (ok) { S.ch++; if (S.ch < NCH() && !S.ended) startShift(S.ch >= 4 ? 3 : 2, 150); save(); wait = 25; } else { S.retry = true; save(); } showDebt(); } });
  }
  /* ---------- BÖLÜM SEÇ (F8): istediğin bölüme atla; ilk atlamada asıl kayıt yedeklenir, tek tuşla geri yüklenir ---------- */
  const jumpEl = document.createElement('div'); jumpEl.id = 'chJump';
  jumpEl.style.cssText = 'position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(6,7,9,.82);font:600 15px Rajdhani,sans-serif;color:#e8e8e4';
  document.body.appendChild(jumpEl);
  const BAK = SAVE + '.yedek';
  function jumpTo(i) {
    if (!localStorage.getItem(BAK)) localStorage.setItem(BAK, localStorage.getItem(SAVE) || JSON.stringify({ ch: S.ch, debt: S.debt, flags: S.flags, ended: S.ended }));
    const M = G.missions; if (M.active) { M.active.onEnd = null; M.api.finish(false, 0, 'Bölüm değiştirildi.'); }
    if (retryM) { retryM.remove(); retryM = null; }
    S.ch = i; S.retry = false; S.ended = null; S.shift = null; shiftEl.style.display = 'none';
    S.flags.intro = true; S.flags.pastSeen = true; introDone = true;
    kit(i);   // atlayınca eli boş kalma: bölüme göre silah + mermi, can dolu
    if (CH[i].dirty) S.flags.dirty = true;
    save(); closeJump(); startChapter(false);
  }
  // hile: silah seti / can. Bölüm atlamada da otomatik verilir
  function kit(i) {
    const P = G.player; if (!P) return;
    P.owned.pistol = true; P.ammo = Math.max(P.ammo || 0, 120);
    if (i >= 6) { P.owned.shotgun = true; P.shells = Math.max(P.shells || 0, 30); }
    if (i >= 10) { P.owned.smg = true; P.ammo = Math.max(P.ammo, 300); }
    if (i >= 13) { P.owned.rifle = true; P.rifleAmmo = Math.max(P.rifleAmmo || 0, 180); }
    P.hp = Math.max(P.hp, 100); G.hud.weapon && G.hud.weapon();
  }
  const CHEATS = {
    SILAHLAR: ['TÜM SİLAHLAR', 'Tabanca, pompalı, hafif makineli, piyade tüfeği ve şok tabancası; mermiler dolu.', (P) => { for (const k of ['pistol', 'shotgun', 'smg', 'rifle', 'taser']) P.owned[k] = true; P.ammo = Math.max(P.ammo || 0, 400); P.shells = Math.max(P.shells || 0, 60); P.rifleAmmo = Math.max(P.rifleAmmo || 0, 300); }],
    MERMI: ['MERMİ DOLDU', 'Bütün silahların mermisi dolduruldu.', (P) => { P.ammo = Math.max(P.ammo || 0, 400); P.shells = Math.max(P.shells || 0, 60); P.rifleAmmo = Math.max(P.rifleAmmo || 0, 300); }],
    CANIM: ['CAN + ZIRH', 'Can ve zırh tamamen doldu.', (P) => { P.hp = 100; P.armor = 100; if (P.gore) { P.gore.bleed = 0; P.gore.limp = 0; } }],
  };
  const norm = (t) => t.trim().toLocaleUpperCase('tr-TR').replace(/İ/g, 'I').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/Ç/g, 'C').replace(/\s+/g, '');
  function tryCheat() {
    const inp = jumpEl.querySelector('#chCheat'), c = CHEATS[norm(inp.value || '')], er = jumpEl.querySelector('#chCheatMsg');
    if (!c) { er.style.color = '#ff5a5a'; er.textContent = 'Böyle bir kod yok.'; G.audio.fail && G.audio.fail(); return; }
    c[2](G.player); G.hud.weapon && G.hud.weapon(); er.style.color = '#7dff9a'; er.textContent = c[0] + ' · ' + c[1]; inp.value = '';
    G.hud.toast && G.hud.toast(c[0], c[1], 'good');
  }
  (G.modalWho || (G.modalWho = [])).push(() => D.open || shotOn || past.classList.contains('on') || jumpEl.style.display === 'flex' || !!document.getElementById('kirliFin') || (G.perfOpen && G.perfOpen()));
  function closeJump() { jumpEl.style.display = 'none'; G.modal = false; if (G.renderer && G.renderer.domElement.requestPointerLock) { /* oyuna tıklayınca kilitlenir */ } }
  // gizli kod: düz yazı tutulmaz, yalnız özeti (FNV-1a) karşılaştırılır; doğru girilince bu oturumda bir daha sorulmaz
  const JUMP_H = 414019563, fnv = (t) => { let x = 0x811c9dc5; for (const c of t.toUpperCase()) { x ^= c.charCodeAt(0); x = Math.imul(x, 0x01000193) >>> 0; } return x; };
  let jumpOK = false;
  function askCode() {
    jumpEl.innerHTML = `<div style="width:min(380px,90vw);padding:18px 20px;border:1px solid #ff9a1a;background:#101215;text-align:center">
      <div style="font:800 20px Rajdhani,sans-serif;color:#ff9a1a;letter-spacing:1px">BÖLÜM SEÇ · KİLİTLİ</div>
      <div style="opacity:.7;margin:6px 0 12px">Gizli kodu gir.</div>
      <input id="chCode" type="password" autocomplete="off" style="width:100%;box-sizing:border-box;padding:8px;background:#05070a;border:1px solid #444;color:#fff;font:700 18px Rajdhani,sans-serif;text-align:center;letter-spacing:3px">
      <div id="chErr" style="color:#ff5a5a;height:18px;margin-top:6px"></div>
      <div style="display:flex;gap:8px;margin-top:6px"><button data-act="code" style="flex:1;padding:8px;border:1px solid #ff9a1a;background:#2a1a08;color:#ffd9a8;font:700 15px Rajdhani,sans-serif;cursor:pointer">AÇ</button>
      <button data-act="close" style="flex:1;padding:8px;border:1px solid #555;background:#1b1d21;color:#ddd;font:700 15px Rajdhani,sans-serif;cursor:pointer">KAPAT</button></div></div>`;
    jumpEl.style.display = 'flex'; G.modal = true; if (document.exitPointerLock) document.exitPointerLock();
    const inp = jumpEl.querySelector('#chCode'); setTimeout(() => inp.focus(), 30);
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') tryCode(); if (e.key === 'Escape') closeJump(); });
    inp.addEventListener('keyup', (e) => e.stopPropagation());
  }
  let tries = 0;
  function tryCode() {
    const v = (jumpEl.querySelector('#chCode') || {}).value || '';
    if (fnv(v.trim()) === JUMP_H) { jumpOK = true; openJump(); return; }
    tries++; const er = jumpEl.querySelector('#chErr'); if (er) er.textContent = tries >= 3 ? 'Yanlış kod. Biraz bekle…' : 'Yanlış kod.';
    G.audio.fail && G.audio.fail();
    if (tries >= 3) { const b = jumpEl.querySelector('[data-act="code"]'); if (b) { b.disabled = true; setTimeout(() => { b.disabled = false; tries = 0; }, 5000); } }
  }
  function openJump() {
    if (!jumpOK) return askCode();
    const hasBak = !!localStorage.getItem(BAK);
    const row = (c, i) => `<button data-i="${i}" style="display:block;width:100%;text-align:left;margin:3px 0;padding:6px 12px;border:1px solid ${i === S.ch ? '#ff9a1a' : '#3a3d42'};background:${i === S.ch ? 'rgba(255,154,26,.15)' : 'rgba(20,22,26,.9)'};color:#e8e8e4;font:600 15px Rajdhani,sans-serif;cursor:pointer">
      <b style="color:${c.dirty ? '#ff5a5a' : '#ffd84a'}">BÖLÜM ${i + 1}</b> · ${c.title} <span style="opacity:.55">· ${c.where === 'hastane' ? 'hastane' : 'sokak'}${c.dirty ? ' · kirli yol' : ''}</span></button>`;
    jumpEl.innerHTML = `<div style="width:min(520px,92vw);max-height:86vh;overflow:auto;padding:18px 20px;border:1px solid #ff9a1a;background:#101215">
      <div style="font:800 22px Rajdhani,sans-serif;color:#ff9a1a;letter-spacing:1px">BÖLÜM SEÇ</div>
      <div style="opacity:.7;margin:4px 0 10px">Seçtiğin bölüm hemen başlar. İlk atlamada asıl kaydın yedeklenir; aşağıdaki düğmeyle kaldığın yere dönebilirsin.</div>
      ${CH.map(row).join('')}
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid #333">
        <div style="font:800 16px Rajdhani,sans-serif;color:#ffd84a;letter-spacing:1px">HİLE KODU</div>
        <div style="opacity:.6;font-size:13px;margin:2px 0 6px">SILAHLAR · MERMI · CANIM</div>
        <div style="display:flex;gap:8px"><input id="chCheat" autocomplete="off" style="flex:1;padding:7px;background:#05070a;border:1px solid #444;color:#fff;font:700 16px Rajdhani,sans-serif;letter-spacing:2px;text-transform:uppercase">
        <button data-act="cheat" style="padding:7px 14px;border:1px solid #ffd84a;background:#2a2408;color:#ffe9a8;font:700 15px Rajdhani,sans-serif;cursor:pointer">UYGULA</button></div>
        <div id="chCheatMsg" style="height:18px;margin-top:5px;font-size:14px"></div>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px">
        ${hasBak ? '<button data-act="restore" style="flex:1;padding:8px;border:1px solid #19f0ff;background:#0d2530;color:#bdf6ff;font:700 15px Rajdhani,sans-serif;cursor:pointer">ASIL KAYDIMA DÖN</button>' : ''}
        <button data-act="close" style="flex:1;padding:8px;border:1px solid #555;background:#1b1d21;color:#ddd;font:700 15px Rajdhani,sans-serif;cursor:pointer">KAPAT (F8)</button>
      </div></div>`;
    jumpEl.style.display = 'flex'; G.modal = true; if (document.exitPointerLock) document.exitPointerLock();
    const ci = jumpEl.querySelector('#chCheat'); ci.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') tryCheat(); if (e.key === 'Escape') closeJump(); }); ci.addEventListener('keyup', (e) => e.stopPropagation());
  }
  jumpEl.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.i != null) jumpTo(+b.dataset.i);
    else if (b.dataset.act === 'close') closeJump();
    else if (b.dataset.act === 'code') tryCode();
    else if (b.dataset.act === 'cheat') tryCheat();
    else if (b.dataset.act === 'restore') { localStorage.setItem(SAVE, localStorage.getItem(BAK)); localStorage.removeItem(BAK); location.reload(); }
  });
  addEventListener('keydown', (e) => { if (e.code !== 'F8') return; e.preventDefault(); if (jumpEl.style.display === 'flex') closeJump(); else openJump(); });
  /* ---------- nöbet arası: bölümler arasında acilde birkaç hasta ---------- */
  const shiftEl = document.createElement('div'); shiftEl.id = 'shiftBar';
  shiftEl.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:25;padding:6px 16px;border:1px solid #19f0ff;background:rgba(4,14,22,.78);color:#bdf6ff;font:600 14px Rajdhani,sans-serif;letter-spacing:.08em;border-radius:4px;pointer-events:none;display:none';
  document.body.appendChild(shiftEl);
  function startShift(need, minT) {
    S.shift = { need, done: 0, t: 0, minT };
    G.hud.toast && G.hud.toast('NÖBET', `Telefon sessizde. İstersen acilde ${need} hasta bak (4 dk sonra telefon kendiliğinden açılır).`, 'good');
    if (G.acilFlow && G.acilFlow.forceArrive) G.acilFlow.forceArrive();
  }
  function onCase(okD) {
    const sh = S.shift; if (!sh) return;
    sh.done++; save();
    G.hud.toast && G.hud.toast('NÖBET', `${Math.min(sh.done, sh.need)}/${sh.need} hasta${sh.done >= sh.need ? ': nöbet sakinleşiyor.' : ''}`, okD ? 'good' : '');
  }
  function shiftTick(dt) {
    const sh = S.shift; if (!sh) { shiftEl.style.display = 'none'; return false; }
    sh.t += dt;
    const lim = Math.max(sh.minT || 0, 240), left = Math.max(0, Math.ceil(lim - sh.t)), mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0');
    shiftEl.style.display = G.clinicOpen || G.modal ? 'none' : '';
    shiftEl.innerHTML = `NÖBET · Acil'de <b>${Math.min(sh.done, sh.need)}/${sh.need}</b> hasta · telefon sessizde · ${mm}:${ss} sonra arama gelir (hastaları bitirirsen daha erken)`;
    // süre dolunca hasta bakılmasa da hikâye devam eder; hastalar bitirilirse 20 sn sonra hemen
    if ((sh.done >= sh.need && sh.t >= 20) || sh.t >= lim) {
      S.shift = null; save(); wait = 10; shiftEl.style.display = 'none';
      G.hud.toast && G.hud.toast('NÖBET SAKİNLEŞTİ', 'Telefonun yeniden açık. Biri arayabilir…', 'good');
      return false;
    }
    return true;
  }
  /* ---------- GÖREVLER paneli: büyük harita (M) açıkken ne yapacağını gösterir ---------- */
  const ql = document.createElement('div'); ql.id = 'questlog';
  ql.style.cssText = 'position:fixed;left:24px;top:90px;width:300px;z-index:60;display:none;padding:14px 16px;border-radius:10px;background:rgba(10,12,16,.9);border:1px solid #ff9a1a;color:#eee;font:14px/1.45 Rajdhani,Arial,sans-serif;pointer-events:none';
  document.body.appendChild(ql);
  let qlT = 0;
  function questLog() {
    if (!G.mapOpen) { ql.style.display = 'none'; return; }
    if ((qlT -= G.dt || 0.016) > 0 && ql.style.display === 'block') return; qlT = 0.3;
    const rows = [], M = G.missions, c = CH[S.ch];
    if (M.active) rows.push(['AKTİF GÖREV', M.active.title, M.text || '']);
    else if (S.retry && c) rows.push(['YARIM KALAN', `BÖLÜM ${S.ch + 1}: ${c.title}`, 'Turuncu işarete git ya da J ile yeniden başla.']);
    else if (S.shift) rows.push(['NÖBET', `Acil'de ${Math.min(S.shift.done, S.shift.need)}/${S.shift.need} hasta`, 'Telefon sessizde. Acil servise dön, hastalara bak.']);
    else if (S.ended || S.ch >= NCH()) rows.push(['HİKÂYE', 'Tamamlandı', 'Şehir senin. Serbest dolaş.']);
    else if (ringing) rows.push(['TELEFON', `${WHO[c.call].name} arıyor`, 'J ile aç.']);
    else rows.push(['SIRADAKİ', `BÖLÜM ${S.ch + 1}: ${c.title}`, 'Biri birazdan arayacak. Bu arada acilde hasta bakabilir ya da şehri gezebilirsin.']);
    if (M.call && !M.active) rows.push(['ÇAĞRI', M.call.title || 'Yan görev', 'Telefonu aç: ' + (M.call.desc || '')]);
    rows.push(['BORÇ', '₺' + Math.max(0, Math.round(S.debt)).toLocaleString('tr-TR'), `Bölüm ${Math.min(S.ch + 1, NCH())} / ${NCH()}`]);
    ql.innerHTML = '<div style="font:700 16px Arial;letter-spacing:.18em;color:#ff9a1a;margin-bottom:8px">GÖREVLER</div>' +
      rows.map(([k, t, d]) => `<div style="margin:8px 0"><small style="color:#999;letter-spacing:.12em">${k}</small><div style="font-weight:700;font-size:16px">${t}</div><div style="color:#cfcfcf">${d}</div></div>`).join('');
    ql.style.display = 'block';
  }
  showDebt();
  return {
    onCase, startShift, openJump, _jump: (i) => jumpTo(i), get shift() { return S.shift; }, get flashbackOpen() { return past.classList.contains('on'); }, skipFlashback: () => pastFinish && pastFinish(),
    S, talk, WHO, get dialog() { return D.open; }, get choice() { return D.choice; }, get aylin() { return ay; }, _sayTest: (l, c) => say(l, c),
    update(dt) {
      ayTick(dt || G.dt || 0.016);
      questLog();
      phone.style.visibility = G.clinicOpen || G.modal ? 'hidden' : '';   // vaka / soru penceresinin seçeneklerini kapatmasın
      if (S.ended || S.ch >= NCH()) { phone.classList.remove('on'); G.audio.ringStop && G.audio.ringStop(); return; }
      if (!introDone && G.t > 6 && !G.modal) {
        introDone = true; S.flags.intro = true; save();
        G.missions.begin({ quiet: true, silentEnd: true, id: 'intro', title: 'BEYAZ ÖNLÜK, KİRLİ PARA', color: '#ff9a1a', desc: 'Hikâye başlıyor.', run: function* () {
          if (!S.flags.pastSeen) { yield* flashback(PAST, 'GEÇMİŞTEN KESİTLER', PAST.map((_, i) => 'past_' + i), PAST_IMG); S.flags.pastSeen = true; save(); }
          yield* say([
            ['ece', 'Doktor, dalmışsın! Hastalar bekliyor. Bu arada telefonun susmuyor, "Sakal" yazıyor.'],
          ]);
          G.missions.api.finish(true, 0, '');
        }, onEnd: () => { wait = 8; startShift(1, 60); save(); } });
        return;
      }
      if (G.missions.active || G.modal || G.player.dead) return;
      if (introDone && !S.flags.pastSeen && G.t > 6) {   /* eski kayıtlar: geçmiş kartları bir kez göster */
        S.flags.pastSeen = true; save();
        G.missions.begin({ quiet: true, silentEnd: true, id: 'past', title: 'GEÇMİŞTEN KESİTLER', color: '#19f0ff', desc: 'Dr. Deniz\'in hikâyesi.', run: function* () { yield* flashback(PAST, 'GEÇMİŞTEN KESİTLER', PAST.map((_, i) => 'past_' + i), PAST_IMG); G.missions.api.finish(true, 0, 'Hikâyeye devam.'); } });
        return;
      }
      if (S.retry) {   // görev başarısız/öldün: telefon yeniden çalmaz, haritada turuncu tekrar işareti
        const c = CH[S.ch], H = G.world.H;
        const spot = c.where === 'hastane' ? H.acilMarker.clone() : H.acilMarker.clone().add(new THREE.Vector3(12, 0, 6));
        if (!retryM) retryM = makeMarker(G, spot, '#ff9a1a', 2.2, `BÖLÜM ${S.ch + 1}`);
        G.target = retryM.pos;
        G.hud.mission(`BÖLÜM ${S.ch + 1}: ${c.title}`, 'Görev yarım kaldı. Haritadaki turuncu işarete git ya da J ile hemen yeniden başla.', null);
        if (G.input.pressed('KeyJ') || G.dwell(retryM.pos, 2.6).ok) startChapter(true);
        return;
      }
      if (shiftTick(dt)) return;
      // havadayken (paraşüt, helikopter, uçak) telefon çalmaz; çalarken havalanırsan susar, indikten sonra arar
      const air = G.airborne && G.airborne();
      if (air) { if (ringing) { phone.classList.remove('on'); ringing = false; G.audio.ringStop && G.audio.ringStop(); } wait = Math.max(wait, 6); return; }
      if (!ringing) { wait -= dt; if (wait <= 0) ring(); return; }
      if (G.input.pressed('KeyJ')) startChapter();
    },
  };
}
