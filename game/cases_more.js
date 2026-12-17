// Ek vaka havuzu (n_ önekli): soru tekrarını azaltmak için mevcut CASES'e eklenir.
// Tüm kişiler ve kurumlar kurgusaldır.
export const MORE = [
{
  id: "n_pnx", age: 23, sex: "Erkek", cc: "Ani sol göğüs ağrısı, hafif nefes darlığı",
  quote: "“Ders çalışırken göğsüme bir şey battı sanki, derin nefes alınca daha kötü.”",
  vit: [92, "122/76", 97, 36.6], look: "ogrenci", ok: "taburcu", k: "Solunum",
  story: "Oğuzhan, 23 yaşında, uzun boylu ve zayıf bir mühendislik öğrencisi; günde bir paket sigara içiyor. Yurtta masa başında otururken sol göğsünde ani, batıcı bir ağrı başlamış, ardından hafif nefes darlığı olmuş. Daha önce akciğer hastalığı yok. Konuşurken zorlanmıyor, solunum sayısı 18/dk. Sol üst zonda solunum sesleri hafif azalmış. Akciğer grafisinde sol apekste ince plevral çizgi; hilus düzeyinde kollaps payı 2 cm’nin altında, mediasten ortada.",
  abx: [
    ["Akciğere hava pompalamak için bisiklet pompası iste", "Hemşire pompayı getirdi ama yalnızca sedyenin tekerini şişirdi. Sedye artık acilin en hızlı aracı."],
    ["“Sigara içen akciğer kendini tamir eder” deyip bahçede bir sigara molası öner", "Oğuzhan çakmağı çıkardı, güvenlik görevlisi oksijen tüpünü gösterip kaşlarını çattı. Mola iptal, ders başladı."]
  ],
  steps: [
    { q: "Minimal semptomlu, stabil primer spontan pnömotorakslı bu hastada en uygun yaklaşım?", o: ["Hemen geniş çaplı göğüs tüpü takmak", "Konservatif izlem: birkaç saat sonra kontrol grafisi, stabilse yakın kontrolle taburcu", "Acil VATS ile bleblerin rezeksiyonu", "Yüksek akımlı oksijenle yatırıp bir hafta izlemek"], c: 1, f: "Güncel kılavuzlarda belirgin semptomu olmayan, stabil primer spontan pnömotoraksta konservatif izlem önerilir. Kontrol grafide ilerleme yoksa net uyarılarla taburcu edilir ve 2–4 hafta içinde kontrole çağrılır." },
    { q: "Taburculukta hangi öneri doğrudur?", o: ["Uçak yolculuğu ertesi gün serbesttir", "Tüplü dalış bir ay sonra serbesttir", "Grafide tam düzelme gösterilene kadar uçulmaz; sigara mutlaka bırakılmalı, dalıştan kalıcı kaçınılmalı", "Ağır egzersiz akciğeri genişletir, önerilir"], c: 2, f: "Pnömotoraks tam düzelene kadar uçuş önerilmez. Cerrahi yapılmadıkça tüplü dalıştan kalıcı olarak kaçınılır. Sigara nüks riskini belirgin artırır." }
  ],
  ecgImg: null
},
{
  id: "n_kornea", age: 34, sex: "Erkek", cc: "Gözde batma, yabancı cisim hissi",
  quote: "“Taşlama yaparken gözüme bir şey kaçtı usta, kirpik gibi batıyor.”",
  vit: [80, "128/80", 99, 36.7], look: "isci", ok: "taburcu", k: "Travma",
  story: "Halil Usta, 34 yaşında demir doğramacı. Öğleden sonra koruyucu gözlük takmadan avuç taşlamasıyla çalışırken sağ gözüne bir parça kaçmış; o andan beri batma, sulanma ve ışığa hassasiyet var. Görme keskinliği sağda 9/10, solda 10/10. Biyomikroskopide kornea parasantralinde küçük, gömülü metalik cisim ve etrafında pas halkası var. Floresein boyamada Seidel testi negatif, ön kamara derin ve sakin, pupil yuvarlak.",
  abx: [
    ["Gözüne güçlü bir mıknatıs tutup “gel bakalım” de", "Mıknatıs cismi çekmedi ama Halil Usta’nın anahtarlığını ve hemşirenin makasını çekti. Göz yerinde, makas tavanda."],
    ["Ustanın kendi taşlamasıyla “ters yönde” bir tur atmasını öner", "Atölyeye gidildi, taşlama çalıştırıldı, bu kez sol göze de bir şey kaçtı. Artık iki göz, iki pas halkası."]
  ],
  steps: [
    { q: "Penetran yaralanma bulgusu olmayan bu hastada uygun girişim?", o: ["Kulak çubuğuyla sertçe silerek çıkarmak", "Cismi bırakıp kendiliğinden düşmesini beklemek", "Göz kapalı basınçlı bantla 48 saat kapatmak", "Topikal anestezi altında biyomikroskopla iğne ucu veya çapak frezi ile çıkarmak; pas halkasını mümkünse temizlemek"], c: 3, f: "Yüzeyel korneal metalik cisim topikal anestezi sonrası biyomikroskop altında iğne ucuyla çıkarılır. Pas halkası korneayı irrite eder; çapak frezi ile ya da kontrolde göz hekimi tarafından temizlenir." },
    { q: "Taburculukta hangisi YANLIŞTIR?", o: ["Ağrı için eve topikal anestezik damla vermek", "Topikal antibiyotik damla reçete etmek", "24–48 saat içinde göz kontrolüne çağırmak", "İşte koruyucu gözlük kullanmasını önermek"], c: 0, f: "Topikal anestezik damlanın evde tekrarlı kullanımı epitel iyileşmesini bozar, toksik keratopatiye ve ülsere yol açabilir. Antibiyotik damla, oral analjezik ve erken kontrol verilir." }
  ],
  ecgImg: null
},
{
  id: "n_ayak", age: 19, sex: "Erkek", cc: "Ayak bileği burkulması",
  quote: "“Topa vururken ayağım içe döndü, çıt diye bir ses geldi sanki.”",
  vit: [84, "124/72", 99, 36.6], look: "sporcu", ok: "taburcu", k: "Travma",
  story: "Mert, 19 yaşında amatör lig futbolcusu. Halı sahada top sürerken sağ ayağı içe dönmüş (inversiyon), yere düşmüş. Sahadan arkadaşlarının yardımıyla çıkmış ama acile topallayarak, kendi adımlarıyla girmiş. Lateral malleol önünde şişlik ve ekimoz var; en çok anterior talofibular bağ hizasında hassas. Lateral ve medial malleolün arka kenarı ile alt 6 cm’si, naviküler kemik ve 5. metatars tabanı palpasyonla ağrısız. Nörovasküler muayene normal.",
  abx: [
    ["Ayağı ters yöne çevirip “sıfırladım” de", "Mert bağırdı, tribündeki arkadaşları gol sanıp sevindi. Bağlar sevinmedi."],
    ["Altı hafta tam boy alçıya al ve sedyeyle eve gönder", "Mert alçıyla taburcu oldu; altı hafta sonra ayak bileği taş gibi sertleşti. Antrenör “bu bağ mı, beton mu?” diye sordu."]
  ],
  steps: [
    { q: "Ottawa ayak bileği kurallarına göre grafi gerekir mi?", o: ["Hayır; malleollerin arka kenarında, navikülerde ve 5. metatars tabanında hassasiyet yok ve hasta 4 adım atabiliyor", "Evet; ekimoz olduğu için grafi şarttır", "Evet; çıt sesi duyulduysa her zaman grafi gerekir", "Hayır, ama hemen MR gerekir"], c: 0, f: "Ottawa kurallarında grafi; malleol arka kenarı/uç kısmında, navikülerde veya 5. metatars tabanında kemik hassasiyeti ya da hem hemen sonra hem acilde 4 adım atamama durumunda gerekir. Şişlik ve ekimoz tek başına ölçüt değildir." },
    { q: "Lateral bağ burkulması için uygun tedavi?", o: ["Altı hafta alçı ve tam istirahat", "Bir hafta kesin yatak istirahati, ayağa basmamak", "Erken cerrahi bağ onarımı", "Kısa süre soğuk uygulama, elevasyon, NSAİİ; ağrı izin verdikçe erken yük verme ve ortezle fonksiyonel tedavi"], c: 3, f: "Akut lateral ayak bileği burkulmasında fonksiyonel tedavi (ortez/bandaj, erken mobilizasyon, egzersiz) uzun süreli immobilizasyondan daha iyi sonuç verir." }
  ],
  ecgImg: null
},
{
  id: "n_colles", age: 68, sex: "Kadın", cc: "Düşme sonrası el bileğinde şekil bozukluğu",
  quote: "“Buzda kaydım, elimin üstüne düştüm… bileğim çatal gibi oldu.”",
  vit: [90, "142/84", 98, 36.5], look: "yasli", ok: "taburcu", k: "Travma",
  story: "Nermin Hanım, 68 yaşında emekli terzi. Sabah ekmek almaya giderken buzlu kaldırımda kaymış, gergin sol elinin üzerine düşmüş. El bileğinde “çatal sırtı” görünümünde şekil bozukluğu ve şişlik var. Parmak uçları pembe, kapiller dolum normal, el ayasında his tam. Grafide distal radiusta eklem dışı, dorsale açılanmış ve hafif kısalmış kırık; ulna stiloidi de kırık. Kemik erimesi için daha önce hiç değerlendirilmemiş.",
  abx: [
    ["Bileği dikiş makinesi pedalı gibi ritmik olarak ileri geri hareket ettir", "Nermin Hanım’ın gözlerinden yaş geldi, kırık da “ritme uymadı”. Ortopedi asistanı nota yazdı: “Terzilik başka, ortopedi başka.”"],
    ["Kırığı düzeltmek için kolu kapı pervazına asıp bırak", "Kapı gıcırdadı, hasta “ben çamaşır değilim!” dedi. Hematom bloğu fikri birden çok cazip göründü."]
  ],
  steps: [
    { q: "Açılanmış bu distal radius kırığında acilde uygun yaklaşım?", o: ["Redüksiyonsuz elastik bandajla eve göndermek", "Hematom bloğu (lidokain) veya bölgesel anestezi altında kapalı redüksiyon, atel ve redüksiyon sonrası grafi", "Anestezi yapmadan hızlıca çekip düzeltmek", "Tüm distal radius kırıklarını acil ameliyata almak"], c: 1, f: "Belirgin dorsal açılanma ve kısalmada analjezi altında kapalı redüksiyon yapılır, U atel ya da dorsal atelle tespit edilir ve kontrol grafisi çekilir. Kararsız kırıklar ortopedi kontrolünde cerrahi açısından değerlendirilir." },
    { q: "Redüksiyon sonrası hangi komplikasyon yakından izlenmelidir ve taburculukta ne eklenir?", o: ["Median sinir basısı (akut karpal tünel); osteoporoz değerlendirmesine yönlendirme", "Radial arter yırtılması; ömür boyu antikoagülan", "Ulnar sinir kesisi; hemen sinir onarımı", "Hiçbir komplikasyon beklenmez; kontrol gerekmez"], c: 0, f: "Distal radius kırıklarında akut karpal tünel sendromu gelişebilir; parmak duyusu ve ağrı artışı sorgulanır. Düşük enerjili düşme ile oluşan kırık kırılganlık kırığıdır, osteoporoz taraması önerilir." }
  ],
  ecgImg: null
},
{
  id: "n_kafa", age: 31, sex: "Erkek", cc: "Kafa çarpması, kısa bilinç kaybı",
  quote: "“Telefona bakarken direğe çarptım, bir an kararmış her şey.”",
  vit: [76, "128/78", 99, 36.6], look: "ofis", ok: "taburcu", k: "Travma",
  story: "Serdar, 31 yaşında sigorta danışmanı. Yürürken telefona bakıp sokak lambası direğine alnını çarpmış; yanındaki arkadaşına göre birkaç saniye bayılmış, sonra kalkmış. Olayın öncesini hatırlıyor, sonrasındaki yaklaşık 5 dakikayı hatırlamıyor. Kusma yok, hafif baş ağrısı var, kan sulandırıcı kullanmıyor. Acile geldikten iki saat sonra GKS 15, nörolojik muayene normal; alında küçük bir şişlik dışında kafatası kırığına ait bulgu yok.",
  abx: [
    ["Direğe tutanak tutup trafik cezası kes", "Direk itiraz etmedi. Serdar’ın arkadaşı tutanağı paylaştı, belediye “direkte kusur yoktur” açıklaması yaptı."],
    ["Hafızasını test etmek için 200 haneli pi sayısını ezberlet", "Serdar 3,14’te kaldı. Hemşire 3,1415’e kadar gitti. Kimse uyumadı ama kimsenin hafızası da test edilmedi."]
  ],
  steps: [
    { q: "Kanada BT Kafa Kuralı’na göre bu hastada beyin BT gerekli mi?", o: ["Evet; bilinç kaybı olan herkese BT gerekir", "Evet; baş ağrısı olduğu için BT şarttır", "Hayır; yüksek ve orta risk ölçütü yok (2. saatte GKS 15, kusma yok, <65 yaş, travma öncesi amnezi <30 dk, tehlikeli mekanizma yok)", "Hayır; ama mutlaka 24 saat yatırılmalı"], c: 2, f: "Kanada BT Kafa Kuralı; 2. saatte GKS <15, açık/çökme kırığı şüphesi, kafa tabanı kırığı bulgusu, ≥2 kusma, ≥65 yaş, travma öncesi ≥30 dk amnezi ve tehlikeli mekanizmada BT önerir. Antikoagülan kullanımı kuralın dışında tutulur ve ayrı değerlendirilir." },
    { q: "Taburculukta hangi öneri doğrudur?", o: ["Yalnız yaşıyorsa sorun yok, istediği gibi gidebilir", "Yanında sorumlu bir yetişkinle; tekrarlayan kusma, artan baş ağrısı, konfüzyon, nöbet veya güçsüzlükte hemen geri gelmeli; aktiviteye kademeli dönmeli", "Gece iki saatte bir uyandırılması zorunludur, yoksa ölür", "Ertesi gün maça çıkabilir"], c: 1, f: "Hafif kafa travmasında yazılı uyarı bilgisi ve yanında bir yetişkinle taburculuk yapılır. Sarsıntı sonrası spora ve işe kademeli dönülür; alkolden kaçınılır." }
  ],
  ecgImg: null
},
{
  id: "n_selulit", age: 46, sex: "Erkek", cc: "Bacakta kızarıklık, şişlik",
  quote: "“Bacağım iki gündür kıpkırmızı, sıcak sıcak yanıyor.”",
  vit: [92, "134/82", 98, 37.8], look: "isci", ok: "taburcu", k: "Enfeksiyon",
  story: "Yunus, 46 yaşında inşaat işçisi. İki gündür sol baldırında giderek yayılan kızarıklık, sıcaklık ve ağrı var; dün akşam hafif titremesi olmuş. Ayak parmak aralarında beyaz, soyulan ve kaşıntılı lezyonlar (tinea pedis) var. Baldırda sınırları belirsiz, ılık, hassas eritem; püy, fluktuasyon, bül veya krepitasyon yok. Ağrı muayene bulgularıyla orantılı. Genel durumu iyi, ağızdan alabiliyor.",
  abx: [
    ["Kızarıklığı kapatmak için bacağa yeşil boya sür ve “kamuflaj tamam” de", "Bacak yeşil oldu, eritem hâlâ altta. Enfeksiyon hastalıkları uzmanı “bu tanı değil, sanat” dedi."],
    ["“Ayak mantarı yararlıdır, ekosistemdir” deyip mantara dokunma", "Mantar mutlu, selülit de mutlu. Üç ay sonra Yunus aynı bacakla, aynı yakınmayla geri döndü."]
  ],
  steps: [
    { q: "Püysüz, sistemik ağır bulgusu olmayan selülitte uygun tedavi?", o: ["Hemen IV vankomisin + meropenem ile yatış", "Yalnız topikal antibiyotikli krem", "Streptokoku kapsayan oral antibiyotik (ör. sefaleksin 500 mg günde 4 kez) 5 gün, eritem sınırı işaretlenir, bacak yukarı kaldırılır", "Antibiyotik gerekmez, sıcak kompres yeterli"], c: 2, f: "Püysüz selülitte etken çoğunlukla beta-hemolitik streptokoktur; oral beta-laktam ile 5 günlük tedavi çoğu hastada yeterlidir, yanıt yavaşsa uzatılır. Sınırın işaretlenmesi kontrolde ilerlemeyi gösterir." },
    { q: "Tekrarları önlemek için en önemli ek adım hangisidir?", o: ["Parmak arası mantar enfeksiyonunun tedavisi", "Profilaktik ömür boyu kinolon", "Bacağın sıkı bandajla sarılması", "Rutin venöz Doppler"], c: 0, f: "Tinea pedis cilt bariyerini bozup tekrarlayan selülite zemin hazırlar. Predispozan faktörlerin (ödem, cilt çatlakları, mantar) tedavisi nüksü azaltır." }
  ],
  ecgImg: null
},
{
  id: "n_gut", age: 56, sex: "Erkek", cc: "Ayak başparmağında ani ağrı, şişlik",
  quote: "“Gece çarşaf değse çığlık atıyorum, başparmağım alev alev!”",
  vit: [88, "148/90", 98, 37.6], look: "sef", ok: "taburcu", k: "Metabolik ve Endokrin",
  story: "Selahattin Bey, 56 yaşında kebapçı ustası. Dün akşam bir düğün sofrasında bol et ve alkol tüketmiş; gece yarısı sağ ayak başparmağının dibinde dayanılmaz ağrıyla uyanmış. Hipertansiyon için hidroklorotiyazid kullanıyor. Birinci metatarsofalangeal eklem kızarık, şiş, sıcak ve dokunmaya aşırı hassas. Ateşi 37,6 °C, genel durumu iyi; deride yara veya giriş yeri yok. Böbrek fonksiyonları normal.",
  abx: [
    ["Başparmağı ızgaranın üstüne koyup “ateşi ateşle söndürürüz” de", "Selahattin Usta parmağını çekti, ızgaradan bir şiş kebap düştü. Romatolog hem kebabı hem fikri reddetti."],
    ["Ağrıyı unutması için bütün gece göbek atmasını sağla", "Selahattin Bey üçüncü göbekte başparmağını yere vurdu. Düğünün geri kalanını sedyeden yönetti."]
  ],
  steps: [
    { q: "Akut gut atağında uygun ilk tedavi hangisidir?", o: ["Hemen yüksek doz allopürinol başlayıp antiinflamatuvar vermemek", "Eklemi cerrahi olarak açmak", "Sadece buz ve bekleme; ilaç gerekmez", "NSAİİ (ör. naproksen) veya düşük doz kolşisin (1 mg, 1 saat sonra 0,5 mg) ya da kısa süreli steroid"], c: 3, f: "Akut atakta NSAİİ, düşük doz kolşisin veya kortikosteroid eşdeğer seçeneklerdir; böbrek, gastrointestinal ve kardiyak duruma göre seçilir. Ürat düşürücü tedavi zaten kullanılıyorsa kesilmez." },
    { q: "Atak sırasında ölçülen serum ürik asit 6,2 mg/dL (normal) çıktı. Yorum?", o: ["Normal ürik asit gut tanısını dışlamaz; atak sırasında düşük ölçülebilir", "Ürik asit normalse kesinlikle septik artrittir", "Gut tanısı kesin olarak dışlanmıştır", "Hidroklorotiyazid dozu artırılmalıdır"], c: 0, f: "Akut atak sırasında serum ürik asit normal hatta düşük olabilir; düzey 2–4 hafta sonra tekrarlanır. Kesin tanı eklem sıvısında negatif çift kırılımlı iğne kristalleridir. Tiyazidler ürik asidi yükseltir; uygun alternatif düşünülür." }
  ],
  ecgImg: null
},
{
  id: "n_zona", age: 68, sex: "Kadın", cc: "Göğüste yanma ve su toplamış döküntü",
  quote: "“İki gündür sağ böğrüm yanıyordu, bugün kabarcıklar çıktı.”",
  vit: [82, "136/80", 98, 37.2], look: "yasli", ok: "taburcu", k: "Enfeksiyon",
  story: "Saadet Hanım, 68 yaşında emekli öğretmen. Üç gün önce sağ göğüs yan tarafında yanma ve karıncalanma başlamış, “kalp mi?” diye korkmuş. Bugün aynı bölgede, sırttan göğüs önüne uzanan ve orta hattı geçmeyen bir bant boyunca kızarık zemin üzerinde gruplaşmış veziküller çıkmış. Çocukken su çiçeği geçirmiş. Bağışıklığı baskılayan bir hastalığı veya ilacı yok. Yüzde, gözde veya burunda lezyon yok.",
  abx: [
    ["Kabarcıkları balonlu naylon gibi tek tek patlat", "Saadet Hanım “bu çok tatmin edici değil” dedi; ağrı arttı, enfeksiyon riski de. Hemşire balonlu naylonu kargo odasına geri götürdü."],
    ["Torunlarını çağırıp “su çiçeği partisi” düzenle", "Torunlar geldi, aşısız olan biri hemen kaşınmaya başladı. Parti iptal, aşı kartları kontrol edildi."]
  ],
  steps: [
    { q: "Döküntü başlangıcından itibaren 72 saat içinde gelen bu hastada uygun tedavi?", o: ["Topikal steroid krem", "Oral antiviral: valasiklovir 1 g günde 3 kez 7 gün (veya asiklovir 800 mg günde 5 kez) ve yeterli analjezi", "Yalnız oral antibiyotik", "Tedavi gereksiz, zona kendiliğinden geçer"], c: 1, f: "Yaşlı ve şiddetli ağrılı hastalarda ilk 72 saatte başlanan antiviral iyileşmeyi hızlandırır ve akut ağrıyı azaltır. Lezyonlar kabuklanana kadar bulaştırıcıdır; aşısız gebe ve bağışıklığı baskılanmış kişilerden uzak durulur." },
    { q: "Hangi bulgu olsaydı acil göz hastalıkları konsültasyonu gerekirdi?", o: ["Burun ucunda vezikül (Hutchinson bulgusu)", "Sırtta 2 cm’lik ek lezyon", "Hafif kaşıntı", "37,5 °C ateş"], c: 0, f: "Burun ucu, nazosiliyer sinir dalının tutulumunu gösterir ve herpes zoster oftalmikus ile göz tutulumu riskini artırır; acil göz değerlendirmesi gerekir." }
  ],
  ecgImg: null
},
{
  id: "n_migren", age: 27, sex: "Kadın", cc: "Zonklayıcı tek taraflı baş ağrısı, bulantı",
  quote: "“Yine o bildiğim ağrı ama bu sefer ilaçlar hiç kesmedi, ışık gözümü delip geçiyor.”",
  vit: [86, "124/76", 99, 36.7], look: "ofis", ok: "taburcu", k: "Nöroloji",
  story: "Damla, 27 yaşında sosyal medya editörü. Lise yıllarından beri tanılı migreni var; ataklar hep sol şakakta, zonklayıcı, ışık ve sesten rahatsızlıkla seyrediyor. Bu atak 14 saattir sürüyor, evde aldığı iki ağrı kesiciye rağmen geçmemiş, iki kez kusmuş. Ağrı karakteri her zamankiyle aynı, ani başlamamış, ateşi yok. Nörolojik muayene ve fundus normal; ense sertliği yok. Gebelik testi negatif.",
  abx: [
    ["Odadaki tüm ışıkları kapatıp disko topu as", "Disko topu döndü, Damla’nın fotofobisi dans etti. Nöroloji “ritim güzel, tedavi yanlış” notunu düştü."],
    ["Ağrıyı başka yere dağıtmak için ayak parmağına basmasını söyle", "Artık iki ağrı vardı. Damla “en azından baş ağrımı unuttum” dedi, sonra tekrar hatırladı."]
  ],
  steps: [
    { q: "Kırmızı bayrak taşımayan bu migren atağında acilde uygun tedavi?", o: ["IV morfin ilk tercihtir", "Yalnız oksijen ve bekleme", "Acil beyin BT ve LP olmadan tedavi verilmez", "IV metoklopramid 10 mg + NSAİİ (ör. ketorolak/deksketoprofen), IV sıvı"], c: 3, f: "Dopamin antagonisti antiemetik ve NSAİİ kombinasyonu acil migren tedavisinin temelidir. Opioidler daha az etkilidir ve geri dönüşü artırır; tipik, değişmemiş ve normal muayeneli atakta rutin görüntüleme gerekmez." },
    { q: "Taburculuk sonrası 72 saat içinde baş ağrısının geri dönmesini azaltmak için ne eklenebilir?", o: ["Tek doz IV deksametazon 10 mg", "Oral antibiyotik", "Uzun etkili benzodiazepin", "Günlük opioid reçetesi"], c: 0, f: "Acilde verilen tek doz deksametazon (10–24 mg) migrende erken tekrar riskini azaltır; akut ağrıya etkisi sınırlıdır." }
  ],
  ecgImg: null
},
{
  id: "n_astim", age: 21, sex: "Kadın", cc: "Hırıltılı solunum, nefes darlığı",
  quote: "“Parkta polenler uçuşuyordu, sonra göğsüm sıkıştı, fısıldar gibi nefes alıyorum.”",
  vit: [104, "122/74", 94, 36.8], look: "ogrenci", ok: "taburcu", k: "Solunum",
  story: "Ece, 21 yaşında üniversite öğrencisi; çocukluktan beri astımı var ama kontrol ilacını “iyiyim” diye aylardır kullanmıyor. Bugün çimlerde piknik sonrası giderek artan hırıltı ve göğüs sıkışması başlamış. Cümlelerle konuşabiliyor, solunum sayısı 22/dk, yardımcı solunum kası kullanımı minimal. Her iki akciğerde yaygın ekspiratuvar ronküs var. PEF beklenen değerin %60’ı. Daha önce yoğun bakım yatışı veya entübasyon öyküsü yok.",
  abx: [
    ["Polen sayısını azaltmak için parktaki tüm çiçekleri tek tek kopar", "Belediye ekibi geldi, Ece’ye değil sana ceza yazdı. Polenler etkilenmedi, arılar sinirlendi."],
    ["Akciğerini açsın diye 20 balon şişirmesini iste", "Ece üçüncü balonda morardı, balonlar da kendiliğinden patladı. Hırıltıya bir de patlama sesi eklendi."]
  ],
  steps: [
    { q: "Orta şiddetli astım atağında ilk tedavi?", o: ["Kısa etkili beta-2 agonist (salbutamol) tekrarlı dozlarda, ilk saatte 20 dakikada bir; erken oral prednizolon 40–50 mg, SpO₂ %93–95 hedefli oksijen", "Hemen entübasyon", "Yalnız antihistaminik", "Önce akciğer BT"], c: 0, f: "Akut atağın temeli inhale SABA (gerekirse ipratropiyum eklenir) ve erken sistemik kortikosteroiddir. Ağır atakta IV magnezyum düşünülür." },
    { q: "Bir saat sonra PEF %80, rahatladı. Taburculuk için en doğru plan?", o: ["Yalnız gerektiğinde salbutamol, başka ilaç gerekmez", "Oral prednizolon 40–50 mg 5–7 gün, inhale kortikosteroid içeren kontrol tedavisi, inhaler tekniği eğitimi ve kısa sürede kontrol", "İki hafta antibiyotik", "Kontrol ilacını tamamen bırakması"], c: 1, f: "Tedaviden sonra PEF >%60–80 ve klinik iyiyse taburcu edilebilir. Kısa oral steroid kürü ve ICS içeren kontrol tedavisi erken nüksü ve ölümcül atak riskini azaltır." }
  ],
  ecgImg: null
},
{
  id: "n_febril", age: 1, sex: "Erkek", cc: "Ateşli nöbet",
  quote: "(Babası: “Ateşi çıktı, birden gözleri kaydı, kolu bacağı kasıldı… iki dakika sürdü!”)",
  vit: [138, "92/58", 98, 39.1], look: "cocuk", ok: "taburcu", k: "Pediatri",
  story: "Alp, 18 aylık. İki gündür burun akıntısı ve öksürüğü var, bu akşam ateşi 39 °C’ye çıkmış; ardından yaklaşık iki dakika süren, tüm vücudu tutan tonik-klonik bir nöbet geçirmiş ve kendiliğinden durmuş. Acile geldiğinde uyanık, annesinin kucağında oynuyor, aşıları tam. Ense sertliği, fontanel kabarıklığı, peteşi yok; nörolojik muayene normal. Boğazı kızarık, burun akıntısı var. Ailede ateşli nöbet öyküsü mevcut.",
  abx: [
    ["Ateşi düşsün diye bebeği buzlu suya tamamen batır", "Alp buz gibi suyu protesto etti, titremeye başladı, ateş inatla yerinde kaldı. Pediatri hemşiresi havluyla koşup kurtardı."],
    ["Babaya “nöbet tutmuş, nöbet değişimi yapalım” deyip bebeği hemşireye devret", "Hemşire “benim nöbetim 08:00’de bitiyor” dedi. Bebek güldü, baba anlamadı, nöbet kavramı karıştı."]
  ],
  steps: [
    { q: "Basit ateşli nöbet geçiren ve muayenesi normal bu çocukta uygun yaklaşım?", o: ["Rutin LP, EEG ve beyin MR", "Uzun süreli antiepileptik başlamak", "Ateş odağını belirle, aileyi bilgilendir, rutin LP/EEG/görüntüleme olmadan gözlem sonrası taburcu", "Profilaktik IV antibiyotik ile yatış"], c: 2, f: "Basit ateşli nöbet: 6 ay–5 yaş, jeneralize, <15 dk, 24 saatte tek, nörolojik muayene normal. Rutin LP, EEG ya da görüntüleme önerilmez; menenjit bulgusu, eksik aşı veya önceden antibiyotik kullanımı varsa LP düşünülür." },
    { q: "Aileye verilecek bilgi hangisinde doğrudur?", o: ["Düzenli ateş düşürücü nöbet tekrarını kesin önler", "Bu nöbet ileride kesin epilepsiye dönüşür", "Nöbette çocuğun ağzına kaşık sokulmalıdır", "Ateş düşürücüler tekrarı önlemez; tekrar riski yaklaşık 1/3’tür; nöbet 5 dakikayı geçerse 112 aranmalı"], c: 3, f: "Antipiretikler konfor sağlar ama nöbeti önlemez. Ailede öykü ve küçük yaş tekrar riskini artırır. Nöbet sırasında çocuk yan yatırılır, ağza bir şey konmaz; uzarsa bukkal midazolam veya rektal diazepam gerekebilir." }
  ],
  ecgImg: null
},
{
  id: "n_pyelo", age: 29, sex: "Kadın", cc: "Ateş, yan ağrısı, idrarda yanma",
  quote: "“Üç gündür idrarda yanma vardı, şimdi titreme ve sağ belimde ağrı başladı.”",
  vit: [102, "118/72", 98, 38.6], look: "ofis", ok: "taburcu", k: "Enfeksiyon",
  story: "Gizem, 29 yaşında banka gişe görevlisi. Üç gün önce sık idrara çıkma ve yanma başlamış, bugün titremeyle ateş ve sağ böğür ağrısı eklenmiş. Bir kez kusmuş ama şimdi su ve ilaç içebiliyor. Sağ kosta-vertebra açısında hassasiyet var, karın muayenesi rahat. Gebelik testi negatif, ek hastalığı yok. Tam idrar tetkikinde nitrit ve lökosit esteraz pozitif, bol lökosit; kreatinin normal.",
  abx: [
    ["Mikropları yorsun diye hastayı saatlerce merdiven inip çıkart", "Mikroplar hiç yorulmadı, Gizem yoruldu. Asansör görevlisi ilk kez kendini bu kadar önemli hissetti."],
    ["Bel ağrısı için sıcak su torbası yerine sıcak çay demliğini beline koy", "Çay demliği yan ağrısını unutturdu, yerine yanık bıraktı. Hemşire çayı bardağa, demliği mutfağa geri koydu."]
  ],
  steps: [
    { q: "Ağızdan alabilen, sepsis bulgusu olmayan, gebe olmayan bu hastada uygun yaklaşım?", o: ["İdrar kültürü al; ilk doz parenteral antibiyotik (ör. seftriakson 1 g IV) ardından yerel direnç oranına göre oral tedavi, 48–72 saatte kontrol", "Kültür almadan yalnız fosfomisin tek doz", "Antibiyotiksiz, yalnız bol su", "Rutin acil BT ve 10 gün yatış"], c: 0, f: "Komplike olmayan piyelonefritte ayaktan tedavi uygundur. Kinolon direnci yüksek bölgelerde başlangıçta uzun etkili parenteral doz önerilir ve tedavi kültür sonucuna göre düzenlenir. Fosfomisin ve nitrofurantoin piyelonefritte yeterli doku düzeyine ulaşmaz." },
    { q: "Tedaviye rağmen 72 saatte ateşi düşmezse ne düşünülmelidir?", o: ["Antibiyotik dozunu ikiye katlayıp beklemek", "Tıkanıklık veya renal/perirenal apse; acil görüntüleme (USG/BT)", "Bu normaldir, tedaviyi kesmek", "Psikosomatik ateş"], c: 1, f: "Yanıt yoksa obstrüksiyon (taş), apse veya dirençli mikroorganizma araştırılır. Obstrüktif piyelonefrit acil ürolojik drenaj gerektirebilir." }
  ],
  ecgImg: null
},
{
  id: "n_bartholin", age: 27, sex: "Kadın", cc: "Vulvada ağrılı şişlik",
  quote: "“Oturamıyorum bile, aşağıda ceviz gibi şişlik var, çok acıyor.”",
  vit: [86, "118/74", 99, 37.1], look: "ofis", ok: "taburcu", k: "Jinekoloji ve Obstetri",
  story: "Tuğçe, 27 yaşında halkla ilişkiler uzmanı. Üç gündür vulvanın sol alt tarafında giderek büyüyen, oturmakla ve yürümekle artan ağrılı bir şişlik var. Ateşi yok, genel durumu iyi. Muayenede sol labium majusun arka kısmında, saat 4–5 hizasında 3 cm’lik, kızarık, sıcak ve fluktuasyon veren kitle var; çevrede yaygın selülit yok. Gebelik testi negatif. Daha önce benzer bir şikâyeti olmamış.",
  abx: [
    ["Ağrıyı azaltmak için hastayı simit yastık yerine gerçek simidin üstüne oturt", "Simit dağıldı, susamlar her yere yayıldı. Ağrı aynı kaldı, temizlik ekibi isyan etti."],
    ["Apseyi “küsmesin” diye kendi haline bırakıp bir hafta sonra gel de", "Apse küsmedi, büyüdü. Tuğçe bir hafta sonra ayakta duramayarak geri geldi."]
  ],
  steps: [
    { q: "Fluktuasyon veren Bartholin apsesinde uygun girişim?", o: ["Yalnız oral antibiyotik ve sıcak oturma banyosu yeterli", "Acil genel anestezide bezin tamamen çıkarılması", "Lokal anestezi altında küçük insizyonla drenaj ve Word kateteri yerleştirilmesi (veya marsupiyalizasyon)", "İğneyle aspirasyon yapıp bırakmak"], c: 2, f: "Basit insizyon-drenaj sonrası nüks sık olduğundan epitelizasyon için Word kateteri 4–6 hafta bırakılır ya da marsupiyalizasyon yapılır. Çevre selülit, sistemik bulgu veya cinsel yolla bulaşan enfeksiyon şüphesi yoksa rutin antibiyotik gerekmez." },
    { q: "Hangi durumda Bartholin kitlesinden biyopsi alınması düşünülür?", o: ["40 yaş üstü, özellikle menopoz sonrası kadında yeni ya da düzensiz/sert kitle", "20 yaşında ilk apse", "Ağrının çok şiddetli olması", "Kitlenin sol tarafta olması"], c: 0, f: "İleri yaşta ortaya çıkan Bartholin kitlelerinde nadir de olsa karsinom dışlanmalıdır; drenaj sırasında biyopsi alınması önerilir." }
  ],
  ecgImg: null
},
{
  id: "n_bppv", age: 58, sex: "Kadın", cc: "Yatakta dönünce baş dönmesi",
  quote: "“Yatakta sağa dönünce oda fırıl fırıl dönüyor, yarım dakikada geçiyor.”",
  vit: [78, "132/80", 98, 36.6], look: "yasli", ok: "taburcu", k: "Nöroloji",
  story: "Leyla Hanım, 58 yaşında market kasiyeri. Üç gündür sabahları yatakta sağa dönünce ya da başını yukarı kaldırıp rafa uzanınca başlayan, 20–30 saniye süren şiddetli dönme hissi var; atak sırasında bulantı oluyor. Aralarda tamamen iyi, kulak çınlaması veya işitme kaybı yok. Konuşma, yürüme, koordinasyon ve kranial sinir muayenesi normal. Sağa yapılan Dix-Hallpike testinde birkaç saniyelik gecikmeyle başlayan, yukarı vuran ve torsiyonel, giderek sönen nistagmus görülüyor.",
  abx: [
    ["Odanın dönmesini dengelemek için hastayı ters yöne döndür, yarım saat boyunca", "Leyla Hanım değil, hemşire başı dönerek yere oturdu. Oda hâlâ dönüyordu, artık iki kişi için."],
    ["Kulaktaki kristalleri görmek için dürbünle kulağa bak", "Dürbünde kristal yok, sadece kulak kiri var. Leyla Hanım “kristal bende değil, mağazada” dedi."]
  ],
  steps: [
    { q: "Sağ posterior kanal BPPV için en etkili tedavi?", o: ["Uzun süreli vestibüler süpresan (meklizin) tek başına", "Acil beyin BT", "Bir hafta yatak istirahati", "Sağa Epley (kanalit repozisyon) manevrası"], c: 3, f: "Posterior kanal BPPV’de Epley manevrası tek seansta hastaların çoğunda yakınmaları giderir. Vestibüler süpresanlar kompansasyonu geciktirir; yalnız kısa süreli semptomatik kullanılır." },
    { q: "Sürekli vertigosu olan başka bir hastada hangisi santral (inme) nedeni düşündürür?", o: ["Patolojik baş itme (head impulse) testi", "Yön değiştiren nistagmus veya vertikal kayma (skew deviasyonu)", "Tek yönlü, horizontal nistagmus", "Kulak çınlaması"], c: 1, f: "HINTS: normal baş itme testi, yön değiştiren nistagmus ve skew deviasyonu santral nedeni düşündürür. Periferik akut vestibüler sendromda baş itme testi patolojiktir ve nistagmus tek yönlüdür." }
  ],
  ecgImg: null
},
{
  id: "n_bel", age: 42, sex: "Erkek", cc: "Ağır kaldırdıktan sonra bel ağrısı",
  quote: "“Koli kaldırırken belim tutuldu, doğrulamıyorum, felç mi oldum?”",
  vit: [88, "136/86", 99, 36.6], look: "isci", ok: "taburcu", k: "Nöroloji",
  story: "Engin, 42 yaşında depo işçisi. İki gün önce yere eğilip ağır bir koli kaldırırken belinde ani ağrı başlamış; ağrı hareketle artıyor, dinlenince azalıyor ve dizin altına yayılmıyor. Ateşi, kilo kaybı, kanser öyküsü, travma veya madde kullanımı yok. İdrar ve dışkılama normal, perianal bölgede his kaybı yok. Paravertebral kaslarda spazm ve hassasiyet var; düz bacak kaldırma testi negatif, alt ekstremite güç, duyu ve refleksleri normal.",
  abx: [
    ["Belini düzeltmek için hastayı kapı kasası arasında asılı bırak", "Engin “ben barfiks çeken değil, kolici işçisiyim” dedi. Kapı kasası çatırdadı, bel ağrısı aynı kaldı."],
    ["İki hafta sert tahtada kıpırdamadan yatmasını yaz", "Engin iki hafta yattı, bel kasları tatile çıktı. Döndüğünde ağrının yanında üç kilo da fazlası vardı."]
  ],
  steps: [
    { q: "Kırmızı bayrağı olmayan akut mekanik bel ağrısında uygun yaklaşım?", o: ["Acil lomber MR", "Görüntüleme gerekmez; NSAİİ/parasetamol, aktif kalma ve yatak istirahatinden kaçınma, gerekirse kısa süreli kas gevşetici", "Yatış ve IV opioid infüzyonu", "Hemen beyin cerrahisi konsültasyonu"], c: 1, f: "Kırmızı bayraksız akut bel ağrısında ilk 4–6 haftada rutin görüntüleme önerilmez. Yakınmaların çoğu birkaç hafta içinde düzelir; aktif kalmak iyileşmeyi hızlandırır." },
    { q: "Hangi bulgu gelişirse acil MR gerekir?", o: ["Sabah tutukluğu", "Ağrının oturunca artması", "Eyer tarzı anestezi, idrar retansiyonu veya inkontinans, iki taraflı ilerleyen güçsüzlük", "Kasların sertleşmesi"], c: 2, f: "Kauda ekina sendromu acil cerrahi gerektirir; idrar retansiyonu ve perianal his kaybı en önemli bulgulardır. Ateş, kanser öyküsü, IV madde kullanımı ve ciddi travma da kırmızı bayraktır." }
  ],
  ecgImg: null
},
{
  id: "n_hipo_t1", age: 19, sex: "Erkek", cc: "Bilinç bulanıklığı, terleme",
  quote: "(Oda arkadaşı: “Spordan döndü, saçma sapan konuşmaya başladı, ter içindeydi!”)",
  vit: [108, "128/70", 99, 36.4], look: "sporcu", ok: "taburcu", k: "Metabolik ve Endokrin",
  story: "Barış, 19 yaşında tip 1 diyabetli üniversite öğrencisi. Akşam yemeğinden önce her zamanki hızlı etkili insülin dozunu yapmış, sonra yemeği atlayıp iki saat basketbol oynamış. Yurda dönünce terlemeye, titremeye ve anlamsız konuşmaya başlamış; oda arkadaşı 112’yi aramış. Acilde bilinci bulanık ama hava yolunu koruyor, kapiller kan şekeri 38 mg/dL. Böbrek hastalığı, sülfonilüre ya da alkol kullanımı yok. Damar yolu açıldı.",
  abx: [
    ["Şekeri yükseltmek için hastanın ağzına bir kesme şeker yerine bir çuval şeker dök", "Çuval yırtıldı, acil bir anda tatlıcı dükkânına döndü. Bilinci bulanık hasta yutamadı, karıncalar bayram etti."],
    ["“Spor yapmış, enerjisi bitmiş” deyip telefonunu şarja tak", "Telefon %100 oldu, Barış hâlâ 38 mg/dL. Oda arkadaşı “şarj edilecek olan o değil” dedi."]
  ],
  steps: [
    { q: "Bilinci bulanık, damar yolu açık hipoglisemide ilk tedavi?", o: ["Ağızdan meyve suyu içirmek", "IV dekstroz: %10 dekstroz 150–200 mL (15–20 g) hızlı, 15 dk sonra glukoz kontrolü", "Önce HbA1c sonucunu beklemek", "Subkutan insülin dozunu azaltıp beklemek"], c: 1, f: "Bilinci bozuk hastada aspirasyon riski nedeniyle ağızdan verilmez. IV dekstroz verilir (%10 tercih edilir, %20–50 ekstravazasyonda daha zararlıdır); damar yolu yoksa 1 mg IM glukagon yapılır." },
    { q: "Barış uyandı ve yemek yedi. Hangisi taburculuğa uygundur?", o: ["Neden belli (öğün atlama + egzersiz), oral alım iyi, gözlemde glukoz stabil, yanında bir yetişkin var; glukagon ve egzersiz öncesi doz ayarı eğitimi verilir", "Uyandıktan hemen sonra yalnız başına eve yürüyerek göndermek", "Taburculuk asla mümkün değildir, mutlaka yoğun bakım", "Bir hafta insülini kesmesini önermek"], c: 0, f: "Kısa etkili insülinle olan, nedeni açık ve tekrarlamayan hipoglisemide gözlem ve eğitim sonrası taburculuk uygundur. Sülfonilüre veya uzun etkili insülin aşırı dozunda uzamış izlem gerekir. İnsülin tip 1 diyabette kesilmez (DKA riski)." }
  ],
  ecgImg: null
},
{
  id: "n_otit", age: 3, sex: "Kadın", cc: "Kulak ağrısı, ateş",
  quote: "(Annesi: “Bütün gece kulağını çekiştirip ağladı, ateşi de 38’in üstünde.”)",
  vit: [124, "94/58", 99, 38.4], look: "cocuk", ok: "taburcu", k: "Pediatri",
  story: "Ela, 3 yaşında, kreşe gidiyor. Üç gündür burun akıntısı ve öksürüğü varmış, dün geceden beri sağ kulağını tutarak ağlıyor, ateşi 38,4 °C. Genel durumu iyi, oyun oynuyor, ağızdan alabiliyor. Otoskopide sağ kulak zarı kırmızı, belirgin bombeli ve ışık refleyi kaybolmuş; kulak akıntısı yok. Sol kulak zarı normal. Ense sertliği yok, mastoid bölgede hassasiyet veya şişlik yok. Bilinen ilaç alerjisi yok.",
  abx: [
    ["Kulağı dinlendirmek için çocuğa 24 saat kulaklıkla rock müzik dinlet", "Ela gitar sololarına alıştı, kulak zarı alışmadı. Annesi kulaklıkları da reçetesiz buldu."],
    ["Kulağa sarımsak ve zeytinyağı damlatıp salata gibi servis et", "Kulak salata gibi koktu, iltihap yerinde durdu. Pediatri asistanı tabak ve çatal istedi."]
  ],
  steps: [
    { q: "2 yaş üstü, tek taraflı, ağır olmayan akut otitis mediada uygun yaklaşım?", o: ["Kulak zarının hemen delinmesi", "Analjezi (ibuprofen/parasetamol) ve aileyle ortak kararla 48–72 saat izlem (güvenlik ağı reçetesi) ya da antibiyotik", "Hemen IV seftriakson ile yatış", "Antibiyotikli kulak damlası tek başına"], c: 1, f: "Ağır olmayan (ateş <39 °C, ağrı hafif-orta), tek taraflı ve akıntısız AOM’de 2 yaş üstünde gözlem seçeneği vardır; ağrı kesici mutlaka verilir. 48–72 saatte düzelme yoksa antibiyotik başlanır." },
    { q: "Antibiyotik başlanırsa ilk seçenek ve doz?", o: ["Siprofloksasin 20 mg/kg/gün", "Azitromisin ilk seçenektir", "Yüksek doz amoksisilin 80–90 mg/kg/gün, iki doza bölünmüş", "Amoksisilin 20 mg/kg/gün tek doz"], c: 2, f: "Pnömokok direncine karşı yüksek doz amoksisilin ilk seçenektir. Son 30 günde amoksisilin kullanımı veya konjonktivit eşlik ediyorsa amoksisilin-klavulanat tercih edilir." }
  ],
  ecgImg: null
},
{
  id: "n_farenjit", age: 24, sex: "Erkek", cc: "Boğaz ağrısı, ateş",
  quote: "“Yutkunurken cam yutuyor gibiyim, ateşim de çıktı.”",
  vit: [96, "122/76", 99, 38.5], look: "ogrenci", ok: "taburcu", k: "Enfeksiyon",
  story: "Kerem, 24 yaşında hukuk fakültesi öğrencisi. İki gündür ani başlayan boğaz ağrısı, yutma güçlüğü ve 38,5 °C ateşi var; öksürüğü ve burun akıntısı yok. Her iki tonsil hipertrofik ve üzerinde beyaz eksüda var, ön servikal lenf nodları büyük ve hassas. Uvula orta hatta, ağız açıklığı normal, salya akıntısı veya “sıcak patates” sesi yok. Penisilin alerjisi yok.",
  abx: [
    ["Boğazı soğutmak için hastaya üç kilo dondurma ye de", "Kerem keyifle yedi, boğaz biraz serinledi, streptokok hiç etkilenmedi. Kantin o ayın satış rekorunu kırdı."],
    ["Bademcikleri cımbızla kendin almaya kalk", "Kerem ağzını kapattı, cımbız kantinde unutuldu. KBB uzmanı “yok artık” diyerek yanından geçti."]
  ],
  steps: [
    { q: "Centor ölçütleri 4/4 olan bu hastada en uygun yaklaşım?", o: ["Antibiyotik asla gerekmez", "Hızlı streptokok antijen testi; pozitifse antibiyotik", "Acil boyun BT", "Tonsillektomi için hemen ameliyat"], c: 1, f: "Ateş, tonsil eksüdası, hassas ön servikal lenfadenopati ve öksürük yokluğu A grubu streptokok olasılığını artırır. Gereksiz antibiyotiği önlemek için hızlı antijen testi ya da kültürle doğrulama önerilir." },
    { q: "Test pozitif çıktı. Uygun tedavi?", o: ["Penisilin V 10 gün (veya amoksisilin 10 gün) ya da tek doz IM benzatin penisilin 1,2 milyon ünite", "Siprofloksasin 3 gün", "Azitromisin ilk seçenektir", "Sadece antiviral"], c: 0, f: "A grubu streptokok farenjitinde penisilin ilk seçenektir ve akut romatizmal ateşi önlemek için 10 gün sürdürülür. Penisilin alerjisinde sefaleksin, klindamisin veya makrolid seçilebilir." }
  ],
  ecgImg: null
},
{
  id: "n_dirsek", age: 2, sex: "Kadın", cc: "Kolunu kullanmıyor",
  quote: "(Babası: “Yola fırlayacaktı, elinden çektim… o andan beri kolunu hiç oynatmıyor.”)",
  vit: [118, "92/56", 99, 36.8], look: "cocuk", ok: "taburcu", k: "Pediatri",
  story: "Duru, 2 yaşında. Babası onu karşıdan karşıya geçerken yola fırlamaması için sol elinden sertçe çekmiş; çocuk ağlamış ve o andan beri sol kolunu yanında, hafif fleksiyon ve pronasyonda tutuyor, oyuncağına uzanırken hep sağ elini kullanıyor. Kolda şişlik, ekimoz veya belirgin şekil bozukluğu yok. Radius başı hizasında hafif hassasiyet var, nörovasküler muayene normal. Düşme veya başka bir travma olmamış.",
  abx: [
    ["Kolu “sıfır kilometre” hale getirmek için iki taraftan uzun uzun çek", "Duru ağladı, baba bayılacak oldu. Ortopedi koşarak gelip “çekmek sorundu, çözüm değil” dedi."],
    ["Çocuğun kolunu kullanması için önüne en sevdiği tableti koy ama sadece sol elle kilit aç", "Duru tableti sağ elle açmayı başardı, şifreyi de babasına söyledi. Kol hâlâ yerindeydi."]
  ],
  steps: [
    { q: "Öykü ve muayene tipik. En uygun yaklaşım?", o: ["Rutin dirsek MR", "Uzun kol alçısı ve üç hafta tespit", "Ağrı kesici verip bir hafta beklemek", "Grafi gerekmeden radius başı subluksasyonu redüksiyonu (hiperpronasyon ya da supinasyon-fleksiyon manevrası)"], c: 3, f: "“Dadı dirseği” 1–4 yaş arasında, uzanmış kolun çekilmesiyle oluşur. Öykü tipik ve şişlik/şekil bozukluğu yoksa grafi gerekmez. Hiperpronasyon manevrasının başarı oranı daha yüksek ve daha az ağrılıdır." },
    { q: "Redüksiyondan 20 dakika sonra çocuk hâlâ kolunu kullanmıyorsa?", o: ["Tekrar manevra denenebilir; yine başarısızsa veya öykü atipikse kırık dışlamak için grafi", "Hemen ameliyat", "Bu normaldir, hiçbir şey yapılmaz", "Kolu sıkı bandajla vücuda sarıp eve göndermek"], c: 0, f: "Başarılı redüksiyon sonrası çocuk genellikle 10–15 dakikada kolunu kullanmaya başlar. Kullanmıyorsa manevra tekrarlanır; başarısızlıkta suprakondiler veya diğer kırıklar için grafi çekilir." }
  ],
  ecgImg: null
},
{
  id: "n_htu", age: 62, sex: "Erkek", cc: "Tansiyon yüksekliği",
  quote: "“Eczanede ölçtüler, 19’a 11 çıktı, korktum geldim. Bir şikâyetim yok aslında.”",
  vit: [78, "196/112", 98, 36.6], look: "yasli", ok: "taburcu", k: "Kardiyoloji",
  story: "Nazif Bey, 62 yaşında emekli kırtasiyeci. Yıllardır hipertansiyon için amlodipin kullanıyor ama bir haftadır ilacı bitmiş, yenisini almamış. Eczanede tesadüfen ölçülen tansiyonu yüksek bulununca acile gelmiş. Baş ağrısı, göğüs ağrısı, nefes darlığı, görme bozukluğu veya nörolojik yakınması yok. Tekrarlanan ölçümlerde TA 190–196/108–112. Nörolojik muayene ve fundus normal, akciğerler temiz. EKG’de sol ventrikül hipertrofisi dışında yeni değişiklik yok; kreatinin ve idrar tetkiki normal.",
  abx: [
    ["Tansiyonu düşürmek için hastayı bulunduğu kattan zemin kata indir", "Nazif Bey asansörle indi, tansiyon yukarıda kaldı. “Basınç irtifayla düşer” teorisi bilim kurulunda reddedildi."],
    ["Dilaltı nifedipin kapsülünü patlatıp “hızlı hızlı” düşür", "Hemşire elini tuttu ve kılavuzu masaya koydu. Nifedipin kutusu kendi kendine rafa geri döndü."]
  ],
  steps: [
    { q: "Hedef organ hasarı olmayan ciddi tansiyon yüksekliğinde doğru yaklaşım?", o: ["IV nitrogliserin infüzyonu ile bir saatte normale indirmek", "Dilaltı nifedipin ile hızlı düşürmek", "Yoğun bakıma yatış", "Sessiz ortamda tekrar ölçüm, oral tedaviyi yeniden başlat/düzenle; birkaç gün içinde kademeli düşüş ve bir hafta içinde poliklinik kontrolü"], c: 3, f: "Hedef organ hasarı yoksa acil IV tedavi gerekmez; hızlı düşürme serebral ve koroner hipoperfüzyona yol açabilir. Kısa etkili dilaltı nifedipin kontrendikedir." },
    { q: "Aşağıdakilerden hangisi tabloyu hipertansif acil duruma çevirir?", o: ["Tansiyonun 200/115 ölçülmesi tek başına", "Kulak çınlaması", "Yeni başlayan konfüzyon, papilödem, göğüs ağrısı veya akut böbrek hasarı", "Hastanın endişeli olması"], c: 2, f: "Hipertansif acil durumu değerin yüksekliği değil akut hedef organ hasarı belirler: ensefalopati, inme, akut koroner sendrom, akut kalp yetmezliği/akciğer ödemi, aort diseksiyonu, akut böbrek hasarı, eklampsi." }
  ],
  ecgImg: null
},
{
  id: "n_hhs", age: 78, sex: "Kadın", cc: "Halsizlik, bilinç bulanıklığı",
  quote: "(Kızı: “Bir haftadır sürekli su içip tuvalete gidiyordu, bugün beni tanımadı.”)",
  vit: [112, "98/58", 95, 37.9], look: "yasli", ok: "yatis", cons: "İç Hastalıkları · Endokrinoloji", k: "Metabolik ve Endokrin",
  story: "Hayriye Hanım, 78 yaşında, tip 2 diyabet için metformin kullanıyor. Bir haftadır idrarda yanma, çok idrara çıkma ve susama varmış; iştahsızlık nedeniyle az su içmiş, son iki gündür uyuklama hali başlamış. Mukozalar çok kuru, cilt turgoru azalmış, GKS 13. Kan şekeri 940 mg/dL, Na 148 mmol/L, serum osmolalitesi 352 mOsm/kg. pH 7,34, HCO₃ 20 mmol/L, kan ketonu 1,2 mmol/L, K 4,6 mmol/L, kreatinin 2,1 mg/dL. İdrarda nitrit pozitif.",
  abx: [
    ["Şekeri seyreltmek için hastaya sınırsız çay içir", "Hayriye Hanım uyukladığı için çay yutamadı, çay bardağı da şekerli çıktı. Endokrinolog bardağı uzaktan izledi."],
    ["Kan şekerini hızla normale indirmek için yüksek doz bolus insülin yap ve keyfine bak", "Şeker hızla düştü, hasta daha da dalgınlaştı. Nefrolog ve nörolog aynı anda “neden bu kadar hızlı?” diye sordu."]
  ],
  steps: [
    { q: "Hiperglisemik hiperozmolar durumda ilk öncelik?", o: ["Hemen yüksek doz insülin infüzyonu", "Bikarbonat infüzyonu", "Sıvı resüsitasyonu: %0,9 NaCl ile başla (ör. ilk saatte 1 L); insülin, sıvıyla glukoz düşüşü yavaşlayınca düşük dozda (0,05 ünite/kg/saat) eklenir", "Yalnız oral sıvı ve gözlem"], c: 2, f: "HHS’de sıvı açığı DKA’dan fazladır ve tek başına sıvı glukozu belirgin düşürür. Ketonemi belirgin değilse insülin erken ve yüksek dozda verilmez; sıvının glukozu düşürmesi beklenir." },
    { q: "Tedavide hangi ilke doğrudur?", o: ["Sodyum ilk 24 saatte en fazla ~10 mmol/L düşmeli, osmolalite yavaş azaltılmalı; tromboprofilaksi verilmeli", "Glukoz ilk saatte normale indirilmeli", "Sodyumun yükselmesi her zaman tehlikelidir, hemen %5 dekstroz verilir", "Tromboembolik risk yoktur"], c: 0, f: "Osmolalitenin hızlı düşmesi serebral ödem ve osmotik demiyelinizasyona yol açabilir; glukoz düşerken sodyumun hafif yükselmesi beklenebilir. HHS’de tromboembolik risk yüksektir; kontrendikasyon yoksa DMAH profilaksisi önerilir." }
  ],
  ecgImg: null
},
{
  id: "n_tiro", age: 38, sex: "Kadın", cc: "Ateş, çarpıntı, ajitasyon",
  quote: "(Eşi: “Guatrı vardı, ilacını kesti; üç gündür ishal, ateş, şimdi de söylediklerini anlamıyoruz.”)",
  vit: [148, "152/68", 96, 39.4], look: "terli", ok: "yatis", cons: "Anesteziyoloji ve Reanimasyon (Yoğun Bakım)", k: "Metabolik ve Endokrin",
  story: "Sevda, 38 yaşında kuaför. Graves hastalığı tanısıyla metimazol kullanıyormuş ama iki aydır “iyiyim” diye bırakmış. Üç gündür ishal ve boğaz ağrısı, bugün yüksek ateş, aşırı terleme, titreme ve huzursuzluk başlamış; konuşması dağınık. Belirgin guatr, ekzoftalmus ve ince tremor var, cilt sıcak ve nemli. EKG’de sinüs taşikardisi 148/dk. Serbest T4 belirgin yüksek, TSH baskılanmış; Burch-Wartofsky skoru 65.",
  abx: [
    ["Tiroidi serinletmek için hastanın boynuna buzlu bira şişesi bağla", "Bira şişesi ısındı, Sevda soğumadı. Yoğun bakım hemşiresi şişeyi “kanıt” olarak saklamak istedi."],
    ["Ajitasyonu yatıştırmak için kuaför salonuna götürüp fön çek", "Saçlar harika oldu, tiroid fırtınası devam etti. Fön makinesi bile ateşi yükseltti."]
  ],
  steps: [
    { q: "Tiroid fırtınasında doğru tedavi sırası?", o: ["Önce Lugol iyodu, sonra gerekirse tiyonamid", "Yalnız parasetamol ve gözlem", "Beta bloker (ör. propranolol), tiyonamid (ör. PTU yükleme); tiyonamidden en az 1 saat sonra iyot; IV hidrokortizon; destek tedavisi", "Acil tiroidektomi ilk tedavidir"], c: 2, f: "Tiyonamid hormon sentezini bloke etmeden verilen iyot yeni hormon sentezine substrat olabilir; bu yüzden iyot en az 1 saat sonra verilir. Hidrokortizon T4→T3 dönüşümünü azaltır ve göreceli adrenal yetmezliği karşılar. Tetikleyici (enfeksiyon) aranır." },
    { q: "Ateşi düşürmek için hangisinden kaçınılmalıdır?", o: ["Parasetamol", "Aspirin (salisilat)", "Soğutucu battaniye", "IV sıvı"], c: 1, f: "Salisilatlar tiroid hormonunu bağlayıcı proteinlerden ayırarak serbest hormon düzeyini artırır; tiroid fırtınasında antipiretik olarak parasetamol ve dış soğutma tercih edilir." }
  ],
  ecgImg: null
},
{
  id: "n_adrenal", age: 45, sex: "Erkek", cc: "Kusma, halsizlik, tansiyon düşüklüğü",
  quote: "“İki gündür kusuyorum, kortizon hapımı da tutamadım, ayağa kalkınca bayılıyorum.”",
  vit: [118, "78/46", 97, 37.8], look: "kirik", ok: "yatis", cons: "İç Hastalıkları · Endokrinoloji", k: "Metabolik ve Endokrin",
  story: "Tarık, 45 yaşında muhasebeci; beş yıldır primer adrenal yetmezlik (Addison) nedeniyle hidrokortizon ve fludrokortizon kullanıyor. İki gün önce başlayan gastroenterit nedeniyle sürekli kusuyor, ilaçlarını alamamış ve doz artırmamış. Ciltte koyu renkli pigmentasyon, mukozalarda kuruluk var; karnında yaygın hafif hassasiyet var ama defans yok. Na 126 mmol/L, K 5,8 mmol/L, glukoz 62 mg/dL, kreatinin 1,6 mg/dL. Yanında “steroid acil kartı” var.",
  abx: [
    ["Hastaya kortizonu kendisi üretsin diye korku filmi izlet", "Tarık korktu, kortizol üretemedi; çünkü üretecek böbreküstü bezi kalmamıştı. Film de kötüydü."],
    ["Tansiyonu yükseltmek için ona tuzlu ayran yerine bir paket kaya tuzu ver", "Tarık tuzu kustu, tansiyon aynı kaldı. Diyetisyen “ölçü” kelimesini sözlükten gösterdi."]
  ],
  steps: [
    { q: "Adrenal kriz şüphesinde ilk yapılacak?", o: ["Kortizol ve ACTH sonucunu beklemek, sonra tedavi", "Hemen hidrokortizon 100 mg IV/IM ve hızlı %0,9 NaCl (ilk saatte 1 L), hipoglisemiyi düzelt", "Sadece fludrokortizon dozunu artırmak", "Deksametazon 0,5 mg oral"], c: 1, f: "Bilinen adrenal yetmezlikte tetkik beklenmeden hidrokortizon verilir; tanı konmamış hastada öncesinde kan örneği alınabilir ama tedavi geciktirilmez. Hidrokortizonun bu dozda mineralokortikoid etkisi de vardır." },
    { q: "İlk dozdan sonra steroid tedavisi nasıl sürdürülür?", o: ["Hidrokortizon 200 mg/24 saat (ör. 50 mg 6 saatte bir IV veya sürekli infüzyon); bu dozda ek fludrokortizon gerekmez", "Steroid kesilir, tansiyon düzelince yeniden başlanır", "Prednizolon 5 mg günde bir oral ile hemen taburcu", "Yalnız sıvıya devam"], c: 0, f: "Klinik düzelene kadar yüksek doz hidrokortizon sürdürülür, ardından kademeli olarak idame dozuna inilir. Taburculukta “hastalık günü kuralları” (ateşte doz artırma, kusmada parenteral doz) ve acil enjeksiyon eğitimi verilir." }
  ],
  ecgImg: null
},
{
  id: "n_hipona", age: 74, sex: "Kadın", cc: "Kusma, uyuklama hali",
  quote: "(Oğlu: “Annem son günlerde dalgındı, bugün kustu ve gözlerini zor açıyor.”)",
  vit: [84, "138/76", 97, 36.6], look: "yasli", ok: "yatis", cons: "İç Hastalıkları · Nefroloji", k: "Metabolik ve Endokrin",
  story: "Fikriye Hanım, 74 yaşında; hipertansiyon için tiyazid kullanıyor ve üç hafta önce depresyon nedeniyle sertralin başlanmış. Sıcak havalarda “bol su için” tavsiyesine uyup günde 4–5 litre su içiyormuş. Son iki gündür baş ağrısı ve dalgınlık, bugün iki kez kusma ve uyku hali başlamış. GKS 12, odak nörolojik bulgu yok, ödem veya belirgin dehidratasyon yok. Serum Na 114 mmol/L, K 3,1 mmol/L, glukoz normal.",
  abx: [
    ["Sodyumu artırmak için hastaya bir kase turşu suyu içir", "Turşu suyu kusmayla geri geldi, sodyum 114’te kaldı. Nefrolog “bu tuz değil, umut” dedi."],
    ["Bir torba %3 NaCl’yi tamamen açıp “ne kadar hızlı o kadar iyi” de", "Hemşire infüzyon pompasının fişini kendi eliyle çekti. Nöroloji ODS ile ilgili 40 slaytlık sunum hazırladı."]
  ],
  steps: [
    { q: "Ağır semptomlu (kusma, bilinç bozukluğu) akut hiponatremide ilk tedavi?", o: ["Sıvı kısıtlaması tek başına", "Hızlı %0,9 NaCl 3 L", "Tolvaptan ve taburcu", "%3 NaCl 150 mL IV 20 dakikada; Na kontrol edilerek gerekirse 1–2 kez tekrar, ilk hedef +5 mmol/L"], c: 3, f: "Ağır semptomlu hiponatremide beyin ödemini azaltmak için hipertonik salin bolusu verilir. İlk birkaç saatte 4–6 mmol/L artış semptomları düzeltmeye genellikle yeter." },
    { q: "Düzeltme hızında güvenli sınır nedir ve bu hastada neden ayrıca önemlidir?", o: ["İlk 24 saatte ≤10 mmol/L (yüksek riskli hastada ≤8); hipokalemi osmotik demiyelinizasyon riskini artırır", "İlk 24 saatte en az 20 mmol/L artırılmalı", "Sınır yoktur, ne kadar hızlı o kadar iyi", "Yalnız kronik hiponatremide sınır vardır, bu hasta kronik değildir"], c: 0, f: "Hızlı düzeltme osmotik demiyelinizasyon sendromuna yol açar. Hipokalemi, alkolizm, malnütrisyon ve Na ≤105 mmol/L riski artırır. Aşırı düzeltmede su ve/veya desmopressin ile geri alınır; tiyazid ve SSRI kesilir." }
  ],
  ecgImg: null
},
{
  id: "n_anjio", age: 58, sex: "Erkek", cc: "Dudak ve dil şişliği",
  quote: "“Sabah kalktım dudağım balon gibi, dilim de ağzıma sığmıyor… ama kaşıntı yok.”",
  vit: [88, "148/90", 97, 36.7], look: "yasli", ok: "yatis", cons: "Kulak Burun Boğaz", k: "Solunum",
  story: "Vedat Bey, 58 yaşında emekli polis. İki yıldır hipertansiyon için ramipril kullanıyor. Sabah uyandığında alt dudağında ve dilinde belirgin, giderek artan şişlik fark etmiş. Ürtiker, kaşıntı, hırıltı veya hipotansiyon yok; yeni bir besin ya da ilaç almamış. Sesi hafif boğuklaşmış, stridor yok, salyasını yutabiliyor. Ailesinde kalıtsal anjiyoödem öyküsü yok.",
  abx: [
    ["Dili küçültmek için hastaya üst üste 10 tekerleme söylet", "Vedat Bey “Şu köşe yaz köşesi” derken dili şişti, tekerleme bozuldu. KBB uzmanı tekerlemeyi değil hava yolunu değerlendirdi."],
    ["Şişliği gizlemek için hastaya bıyık çiz", "Bıyık güzel durdu, dudak hâlâ balon gibi. Anestezi “bıyık entübasyonu zorlaştırmaz ama dil zorlaştırır” dedi."]
  ],
  steps: [
    { q: "ACE inhibitörüne bağlı anjiyoödemde en önemli yaklaşım?", o: ["Antihistaminik ve steroid verip hemen taburcu", "Bradikinin aracılı olduğunu bil: ACE inhibitörünü kes, hava yolunu yakından izle, zor hava yolu hazırlığı (gerekirse uyanık fiberoptik entübasyon); dirençli olguda ikatibant veya C1-inhibitör düşünülebilir", "Sadece buz uygulaması", "ACE inhibitörü dozunu artırmak"], c: 1, f: "ACE inhibitörü anjiyoödemi histamin aracılı değildir; antihistaminik, steroid ve adrenalinin etkisi sınırlıdır. Dil, ağız tabanı ve larenks tutulumunda ani hava yolu kaybı olabilir; bu yüzden gözlem/yatış gerekir." },
    { q: "Taburculukta tansiyon tedavisi nasıl düzenlenir?", o: ["ACE inhibitörü kalıcı olarak kontrendike; farklı gruptan bir ilaca (ör. kalsiyum kanal blokeri) geçilir", "Ramipril yerine başka bir ACE inhibitörü verilir", "Aynı ilaç yarım dozda devam eder", "Antihipertansif tamamen kesilir"], c: 0, f: "Tüm ACE inhibitörleri sınıf etkisiyle aynı riski taşır. ARB’lerle çapraz reaksiyon düşüktür ama dikkatli kullanılmalıdır; ilaç değişiminden sonra da haftalar içinde atak görülebilir." }
  ],
  ecgImg: null
},
{
  id: "n_pta", age: 22, sex: "Erkek", cc: "Ağız açamıyor, yutamıyor",
  quote: "“Ağzımı açamıyorum, tükürüğümü bile yutamıyorum, sesim de garip.”",
  vit: [108, "124/78", 98, 38.7], look: "ogrenci", ok: "yatis", cons: "Kulak Burun Boğaz", dispo: "girisim", k: "Enfeksiyon",
  story: "Burak, 22 yaşında mimarlık öğrencisi. Beş gündür boğaz ağrısı varmış, evdeki antibiyotiği iki gün kullanıp bırakmış. Son iki günde ağrı sol tarafa yerleşmiş, kulağa vuruyor; ağzını iki parmak açabiliyor (trismus), sesi “ağzında sıcak patates varmış gibi” boğuk. Salya akıntısı var, sıvıları da yutamıyor. Sol peritonsiller bölgede kabarıklık, uvula sağa itilmiş. Stridor yok, boyunda yaygın şişlik veya boyun hareket kısıtlılığı yok.",
  abx: [
    ["Ağzını açması için hastaya üç kat hamburger ısmarla", "Burak hamburgere âşık oldu ama ağzı ancak bir kat açıldı. Hamburger morali yükseltti, trismusu değil."],
    ["Apseyi patlatsın diye hastaya bütün gün gargara ile opera söylet", "Burak üçüncü aryada sustu, apse alkışlamadı. KBB servisi konseri iptal etti."]
  ],
  steps: [
    { q: "Peritonsiller apse için uygun tedavi?", o: ["Yalnız oral antibiyotik ve ev istirahati", "Hemen tonsillektomi tüm hastalarda şarttır", "Antibiyotik vermeden sadece analjezik", "İğne aspirasyonu veya insizyon-drenaj + IV antibiyotik, analjezi ve IV sıvı; KBB değerlendirmesi"], c: 3, f: "Peritonsiller apsenin temel tedavisi drenajdır (iğne aspirasyonu ya da insizyon) ve antibiyotikle birlikte uygulanır. Ağızdan alamayan, toksik görünümlü hastalar yatırılır; kısa süreli steroid ağrı ve trismusu azaltabilir." },
    { q: "Ampirik antibiyotik seçimi için uygun olan hangisidir?", o: ["Siprofloksasin tek başına", "Ampisilin-sulbaktam (penisilin alerjisinde klindamisin)", "Antifungal flukonazol", "Antibiyotik gerekmez"], c: 1, f: "Peritonsiller apsede genellikle A grubu streptokok ve oral anaeroplar etkendir. Beta-laktam/beta-laktamaz inhibitörü ya da klindamisin bu etkenleri kapsar." }
  ],
  ecgImg: null
},
{
  id: "n_glokom", age: 64, sex: "Kadın", cc: "Gözde şiddetli ağrı, baş ağrısı, kusma",
  quote: "“Sinemadan çıktık, sağ gözüm patlayacak gibi, ışıkların etrafında gökkuşağı görüyorum.”",
  vit: [92, "164/92", 98, 36.7], look: "yasli", ok: "yatis", cons: "Göz Hastalıkları", dispo: "girisim", k: "Nöroloji",
  story: "Zehra Hanım, 64 yaşında, hipermetrop olduğu için kalın gözlük kullanıyor. Karanlık bir sinema salonunda film izledikten sonra sağ gözünde ani başlayan şiddetli ağrı, aynı taraflı baş ağrısı, bulantı ve iki kez kusma gelişmiş. Işıkların etrafında halelerden yakınıyor, sağ gözde görme bulanık. Sağ göz kırmızı, kornea buğulu, pupil orta derecede dilate ve ışığa yanıtsız; gözü elle palpe edince taş gibi sert. Tonometride göz içi basıncı sağda 58 mmHg, solda 16 mmHg.",
  abx: [
    ["Gözü rahatlatmak için hastayı tekrar karanlık sinemaya geri gönder ve ikinci filmi izlet", "Zehra Hanım ikinci filmi izleyemedi; karanlık pupili daha da genişletti. Sinema “bu film göz yorar” uyarısı astı."],
    ["Basıncı düşürmek için göze bisiklet pompasını ters bağla", "Pompa vınladı, göz içi basıncı inatla 58’de kaldı. Göz hekimi pompayı müzeye kaldırdı."]
  ],
  steps: [
    { q: "Akut açı kapanması glokomunda acil yaklaşım?", o: ["Topikal steroid ve 1 hafta sonra kontrol", "Göz içi basıncını düşürmek: topikal beta bloker (timolol), alfa agonist, gerekirse pilokarpin; IV/oral asetazolamid 500 mg, gerekirse IV mannitol; acil göz konsültasyonu (lazer iridotomi)", "Sadece antiemetik ve analjezik", "Pupili genişletmek için tropikamid damla"], c: 1, f: "Hedef göz içi basıncını hızla düşürmek ve açıyı açmaktır. Kesin tedavi lazer periferik iridotomidir; diğer göze de profilaktik iridotomi önerilir." },
    { q: "Bu hastaya hangi ilaç grubu verilmemelidir?", o: ["Antikolinerjik/midriyatik etkili ilaçlar (ör. atropin, skopolamin, birinci kuşak antihistaminikler)", "Ondansetron", "Parasetamol", "Topikal timolol"], c: 0, f: "Pupil dilatasyonu iris kökünü açıya doğru iterek açı kapanmasını tetikler veya ağırlaştırır. Antiemetik olarak antikolinerjik etkisi olmayan ilaçlar seçilir." }
  ],
  ecgImg: null
},
{
  id: "n_status", age: 34, sex: "Erkek", cc: "Durmayan nöbet",
  quote: "(Ambulans ekibi: “Evde başlamış, yolda da durmadı; arada hiç kendine gelmedi.”)",
  vit: [128, "162/94", 91, 37.6], look: "isci", ok: "yatis", cons: "Nöroloji", k: "Nöroloji",
  story: "Fırat, 34 yaşında oto tamircisi; çocukluğundan beri epilepsisi var ve son iki haftadır ilaçlarını düzensiz kullanıyormuş. Eşine göre evde jeneralize tonik-klonik nöbet başlamış ve acile gelene kadar yedi dakikadır, arada bilinci açılmadan devam ediyor. Ağzında köpük, dilinde ısırık var; oksijen maskesi takıldı, damar yolu açıldı. Parmak ucu kan şekeri 102 mg/dL. Kafa travması öyküsü yok, vücut ağırlığı yaklaşık 80 kg.",
  abx: [
    ["Nöbeti durdurmak için hastanın en sevdiği şarkıyı çalıp “ritmini bozalım” de", "Şarkı bitti, nöbet bitmedi. Hemşire playlisti kapatıp lorazepamı uzattı."],
    ["Dilini yutmasın diye ağzına kaşık sokmaya çalış", "Kaşık kırıldı, bir dişi de gitti. Nöroloji “dil yutulmaz, kaşık yutulur” uyarısını panoya astı."]
  ],
  steps: [
    { q: "5 dakikayı aşan konvülzif status epileptikusta ilk ilaç tedavisi?", o: ["Hemen propofol infüzyonu ile entübasyon", "Önce beyin BT, sonra ilaç", "Benzodiazepin: IV lorazepam 0,1 mg/kg (en fazla 4 mg/doz) veya IM midazolam 10 mg (>40 kg) veya IV diazepam 10 mg; 5 dk sonra gerekirse bir kez tekrar", "Fenitoin yüklemesi tek başına ilk seçenektir"], c: 2, f: "Status epileptikusta ilk basamak yeterli dozda benzodiazepindir; yetersiz doz sık yapılan bir hatadır. Damar yolu yoksa IM midazolam IV lorazepam kadar etkilidir." },
    { q: "İki doz benzodiazepine rağmen nöbet sürüyor. Sıradaki adım?", o: ["Üçüncü ve dördüncü doz benzodiazepin", "İkinci basamak: IV levetirasetam 60 mg/kg (en fazla 4500 mg) veya valproat 40 mg/kg veya fosfenitoin 20 mg FE/kg", "Magnezyum sülfat", "Beklemek, kendiliğinden durur"], c: 1, f: "ESETT çalışmasında levetirasetam, valproat ve fosfenitoin benzer etkinlik gösterdi. Nöbet yine sürerse refrakter status kabul edilir; entübasyon ve anestezik infüzyon (midazolam, propofol) için yoğun bakım gerekir." }
  ],
  ecgImg: null
},
{
  id: "n_gbs", age: 36, sex: "Erkek", cc: "Bacaklardan yukarı çıkan güçsüzlük",
  quote: "“Önce ayaklarım karıncalandı, şimdi merdiven çıkamıyorum, ellerim de zayıfladı.”",
  vit: [104, "146/88", 97, 36.8], look: "ofis", ok: "yatis", cons: "Nöroloji", k: "Nöroloji",
  story: "Levent, 36 yaşında satış temsilcisi. İki hafta önce birkaç gün süren ishal geçirmiş. Dört gündür ayaklarında karıncalanma ve giderek artan güçsüzlük var; bugün sandalyeden kalkamıyor ve ellerinde kavrama zayıflamış. Muayenede alt ekstremitelerde 3/5, üst ekstremitelerde 4/5 simetrik güçsüzlük var; derin tendon refleksleri alınamıyor. Duyu seviyesi yok, idrar-dışkı kontrolü normal. Konuşurken nefes nefese kalıyor; vücut ağırlığı 80 kg, yatak başı FVC 1,8 L.",
  abx: [
    ["Bacaklarını güçlendirmek için hastayı koşu bandına çıkar", "Levent bant hareket edince yere oturdu, bant onsuz devam etti. Fizyoterapist bandı kapattı ve “önce tanı” dedi."],
    ["Refleksleri getirmek için çekiçle daha güçlü vur", "Çekiç kırıldı, refleks gelmedi. Nörolog yeni çekiç sipariş etti ve seni çekiç kullanma kursuna yazdırdı."]
  ],
  steps: [
    { q: "En olası tanı ve tedavi?", o: ["Miyastenia gravis; piridostigmin", "Spinal kord basısı; acil yüksek doz steroid", "Hipokalemik periyodik paralizi; yalnız potasyum", "Guillain-Barré sendromu; IVIG 0,4 g/kg/gün 5 gün veya plazmaferez"], c: 3, f: "Enfeksiyon sonrası simetrik, asendan güçsüzlük ve arefleksi GBS’yi düşündürür. BOS’ta albüminositolojik disosiyasyon ilk haftada görülmeyebilir. Steroidlerin GBS’de yararı yoktur." },
    { q: "Hangi bulgu yoğun bakım ve entübasyon gereksinimini gösterir?", o: ["FVC <20 mL/kg, maksimum inspiratuvar basınç -30 cmH₂O’dan daha az negatif, maksimum ekspiratuvar basınç <40 cmH₂O (20/30/40 kuralı)", "SpO₂’nin %97 olması", "Hafif ayak karıncalanması", "Taşikardi tek başına"], c: 0, f: "GBS’de solunum yetmezliği sinsi gelişir ve SpO₂ geç düşer; seri FVC/NIF takibi yapılır. Bu hastada FVC 22,5 mL/kg sınırdadır; ayrıca otonom instabilite (aritmi, labil TA) yakından izlenmelidir." }
  ],
  ecgImg: null
},
{
  id: "n_temporal", age: 74, sex: "Kadın", cc: "Yeni başlayan baş ağrısı, gözde kararma",
  quote: "“Haftalardır şakağım zonkluyor, çiğnerken çenem yoruluyor; bu sabah sağ gözüm bir anda karardı.”",
  vit: [84, "142/80", 97, 37.4], look: "yasli", ok: "yatis", cons: "İç Hastalıkları", k: "Nöroloji",
  story: "Mukaddes Hanım, 74 yaşında emekli ebe. Üç haftadır sağ şakakta yeni başlayan baş ağrısı, saçını tararken saçlı deride hassasiyet ve yemek yerken çenesinde yorulma (çene kladikasyosu) var; omuz ve kalçalarında sabah tutukluğu da olmuş. Bu sabah sağ gözünde 10 dakika süren ani görme kaybı olmuş, şimdi görme düzelmiş. Sağ temporal arter kalın, nodüler ve hassas, nabzı zayıf. Sedimantasyon 92 mm/saat, CRP 64 mg/L.",
  abx: [
    ["Baş ağrısı için hastaya yeni bir saç modeli öner, “belki tokası sıkıyordur”", "Mukaddes Hanım tokasını çıkardı, ağrı geçmedi. Kuaför “bu iş benim branşım değil” diyerek çekildi."],
    ["Çenesi yorulmasın diye bir ay boyunca sadece pipetle çorba içmesini söyle", "Çorba bitti, arterit bitmedi. Göz hâlâ risk altında, pipet ise mutfakta yorgun."]
  ],
  steps: [
    { q: "Görme belirtisi olan dev hücreli arterit şüphesinde ilk yapılacak?", o: ["Biyopsi sonucu gelene kadar steroid başlamamak", "Yüksek doz steroidi beklemeden başlamak (görme belirtisi varsa IV metilprednizolon 500–1000 mg/gün, 3 gün)", "Yalnız NSAİİ ve poliklinik kontrolü", "Aspirin ve antikoagülan ile taburcu"], c: 1, f: "Dev hücreli arteritte kalıcı körlük riski yüksektir; klinik şüphe yeterliyse steroid hemen başlanır. Görme tutulumu olmayan hastada oral prednizolon 40–60 mg/gün kullanılabilir." },
    { q: "Steroid başlandıktan sonra tanı doğrulaması için ne söylenebilir?", o: ["Steroid başlandıysa biyopsi artık hiçbir şey göstermez", "Biyopsi için steroid bir hafta kesilmelidir", "Temporal arter biyopsisi steroidin ilk 1–2 haftasında tanısal değerini korur; temporal arter USG’sinde “halo” bulgusu da kullanılabilir", "Tanı yalnız beyin BT ile konur"], c: 2, f: "Steroid tedavisi biyopsiyi hemen negatifleştirmez. Hızlı erişilebilen merkezlerde vaskülit USG’si ilk tanı aracı olarak önerilmektedir." }
  ],
  ecgImg: null
},
{
  id: "n_nekrotizan", age: 52, sex: "Erkek", cc: "Bacakta dayanılmaz ağrı, yayılan kızarıklık",
  quote: "“Bahçede küçük bir sıyrık oldu, şimdi bacağım yanıyor, ağrıdan duramıyorum.”",
  vit: [124, "92/54", 96, 38.9], look: "terli", ok: "yatis", cons: "Genel Cerrahi", dispo: "ameliyat", k: "Enfeksiyon",
  story: "Remzi Bey, 52 yaşında, kontrolsüz tip 2 diyabeti olan bir bahçıvan. İki gün önce gül budarken sağ baldırını çizmiş; dün akşamdan beri bacakta muayeneyle orantısız, şiddetli ağrı başlamış. Kızarıklık saatler içinde dizine kadar yayılmış; ciltte gri-mor alanlar, hemorajik bül ve kenarlarında hipoestezi var, palpasyonda krepitasyon hissediliyor. Hasta taşikardik, hipotansif ve terli. Lökosit 24.000/µL, Na 129 mmol/L, CRP 280 mg/L, glukoz 320 mg/dL, kreatinin 1,8 mg/dL.",
  abx: [
    ["Kızarıklığın ilerleyişini izlemek için bacağa saatli harita çiz ve beklemeye devam et", "Harita çok başarılı oldu: kızarıklık sınırı her saat yeni bir ülkeye geçti. Cerrah haritayı katlayıp ameliyathaneye koştu."],
    ["Gül dikenlerini suçlayıp bahçedeki bütün gülleri sök", "Güller söküldü, bakteri yerinde kaldı. Komşular şikâyet etti, Remzi Bey’in ateşi düşmedi."]
  ],
  steps: [
    { q: "Nekrotizan yumuşak doku enfeksiyonu şüphesinde en kritik adım?", o: ["BT/MR sonucu gelene kadar ameliyatı ertelemek", "Oral antibiyotikle taburcu", "Acil cerrahi debridman + geniş spektrumlu IV antibiyotik (ör. piperasilin-tazobaktam veya karbapenem + vankomisin veya linezolid + klindamisin), sepsis resüsitasyonu", "Yalnız bacağı yukarı kaldırıp buz uygulamak"], c: 2, f: "Muayeneyle orantısız ağrı, bül, krepitasyon, cilt anestezisi ve sistemik toksisite nekrotizan fasiitin kırmızı bayraklarıdır. Görüntüleme cerrahiyi geciktirmemelidir; mortaliteyi en çok belirleyen erken ve yeterli debridmandır." },
    { q: "Rejime klindamisin eklenmesinin temel nedeni?", o: ["Streptokok ve klostridyum toksin üretimini baskılamak", "Gram negatif etkiyi artırmak", "Böbrekleri korumak", "Kan şekerini düşürmek"], c: 0, f: "Klindamisin protein sentezini inhibe ederek bakteriyel toksin üretimini azaltır ve inokülum etkisinden daha az etkilenir. Linezolid de benzer toksin baskılayıcı etkiye sahiptir." }
  ],
  ecgImg: null
},
{
  id: "n_septik", age: 67, sex: "Erkek", cc: "Dizde ağrılı şişlik, ateş",
  quote: "“Dizim iki gündür balon gibi, hiç büküp basamıyorum, bir de titreme geldi.”",
  vit: [106, "128/74", 97, 38.4], look: "yasli", ok: "yatis", cons: "Ortopedi ve Travmatoloji", dispo: "ameliyat", k: "Enfeksiyon",
  story: "Cevdet Bey, 67 yaşında emekli fırıncı; diyabeti var ve geçen hafta ayağındaki bir yarayı kendisi pansuman etmiş. İki gündür sağ dizinde giderek artan ağrı, şişlik ve kızarıklık, dün geceden beri titreme ile ateş var. Diz sıcak, belirgin efüzyonlu; pasif hareket ve özellikle aksiyel yüklenme çok ağrılı. Daha önce gut veya romatizmal hastalık tanısı yok. Lökosit 15.800/µL, CRP 186 mg/L.",
  abx: [
    ["Dizdeki sıvıyı boşaltmak için hastayı ters çevirip silkele", "Cevdet Bey ters döndü, sıvı yerinde kaldı, takma dişleri ise yere düştü. Ortopedi “artrosentez bu değil” dedi."],
    ["Dizine sıcak ekmek sarıp “fırıncıya fırın tedavisi” uygula", "Ekmek nefis koktu, diz daha da kızardı. Hemşire ekmeği kahvaltıya ayırdı."]
  ],
  steps: [
    { q: "Septik artrit şüphesinde ilk adım?", o: ["Antibiyotik başlamadan önce eklem aspirasyonu (hücre sayımı, Gram boyama, kültür, kristal) ve kan kültürleri", "Önce 3 gün NSAİİ ile yanıt beklemek", "Eklem içi steroid enjeksiyonu", "Ampirik oral antibiyotikle taburcu"], c: 0, f: "Septik artrit dakikalar-saatler içinde kıkırdak yıkımına yol açabilir. Tanının anahtarı sinoviyal sıvı analizidir; aspirasyon antibiyotiği geciktirmeyecek şekilde hemen yapılır." },
    { q: "Sinoviyal sıvıda lökosit 85.000/µL (%92 PNL), Gram boyamada küme yapan gram pozitif kok ve ayrıca CPPD kristalleri görüldü. Yorum ve yönetim?", o: ["Kristal görüldüğü için tanı psödogut; yalnız kolşisin", "Sonuç belirsiz, bir hafta sonra tekrar aspirasyon", "Steroid enjeksiyonu yapılır", "Kristal varlığı septik artriti dışlamaz; IV antibiyotik (stafilokok için vankomisin, kültüre göre daraltılır) ve ortopedi ile eklem drenajı/lavajı"], c: 3, f: "Kristal artropatisi ve septik artrit aynı eklemde birlikte bulunabilir. Gram boyama pozitifliği ve yüksek PNL hâkimiyeti septik artrit lehinedir; eklem tekrarlayan aspirasyon, artroskopik veya açık lavajla boşaltılır." }
  ],
  ecgImg: null
},
{
  id: "n_kalca", age: 84, sex: "Kadın", cc: "Düşme sonrası kalça ağrısı, ayağa kalkamama",
  quote: "(Komşusu: “Sabah kapıyı açmayınca girdik, gece banyoda düşmüş, yerde yatıyordu.”)",
  vit: [96, "132/78", 95, 35.9], look: "yasli", ok: "yatis", cons: "Ortopedi ve Travmatoloji", dispo: "ameliyat", k: "Travma",
  story: "Nadide Nine, 84 yaşında, yalnız yaşıyor; hipertansiyon için ilaç kullanıyor. Gece tuvalete kalkarken banyoda düşmüş ve yaklaşık on saat yerde kalmış; sabah komşusu bulmuş. Sağ bacağı kısalmış ve dışa rotasyonda, kalçayı oynatınca çok ağrılı. Bilinci açık ama zaman zaman dalgın, cildi soğuk. Grafide sağ femur boynunda deplase kırık var. Düşmeden önce baş dönmesi veya çarpıntı olup olmadığını hatırlamıyor.",
  abx: [
    ["Kısa kalan bacağı eşitlemek için diğer ayağına kalın topuklu ayakkabı giydir", "Nadide Nine “ben bu yaşta topuklu giymem” dedi. Kırık topukluya da itiraz etti."],
    ["Kalçayı yerine oturtmak için halay çekmesini iste", "Halay başladı, Nadide Nine sedyeden mendil salladı. Kalça ve ortopedi halaya katılmadı."]
  ],
  steps: [
    { q: "Acilde analjezi için en uygun yaklaşım?", o: ["Yalnız yüksek doz IM opioid, tekrar tekrar", "Fasya iliaka kompartman bloğu veya femoral sinir bloğu + düzenli parasetamol; opioidi en aza indirmek", "Ağrı kesici vermemek, ameliyatta zaten uyutulacak", "Diazepam ile sedasyon"], c: 1, f: "Periferik sinir blokları yaşlı kalça kırığı hastalarında ağrıyı etkili azaltır, opioid gereksinimini ve deliryum riskini düşürür. Cerrahi tercihen ilk 36–48 saat içinde yapılmalıdır." },
    { q: "On saat yerde kalan bu hastada başka neler değerlendirilmelidir?", o: ["Sadece kalça grafisi yeterlidir", "Yalnızca kemik yoğunluğu ölçümü", "CK, böbrek fonksiyonları ve elektrolitler (rabdomiyoliz), basınç yaraları, hipotermi ve düşmenin nedeni (EKG, senkop, enfeksiyon, ilaçlar)", "Hiçbir şey; yaşlılarda düşme normaldir"], c: 2, f: "Uzun süre yerde kalma rabdomiyoliz, akut böbrek hasarı, hipotermi ve bası yaralarına yol açar. Düşmenin altında aritmi, senkop, enfeksiyon veya ilaç etkisi olabilir; deliryum taraması yapılır." }
  ],
  ecgImg: null
},
{
  id: "n_parasetamol", age: 19, sex: "Kadın", cc: "Fazla miktarda ilaç alımı",
  quote: "“Sevgilimden ayrıldım, kutudaki bütün ağrı kesicileri içtim… şimdi midem bulanıyor.”",
  vit: [92, "112/70", 99, 36.8], look: "ogrenci", ok: "yatis", cons: "İç Hastalıkları", k: "Toksikoloji",
  story: "Selin, 19 yaşında üniversite birinci sınıf öğrencisi; 55 kg. Beş saat önce tek seferde 30 adet 500 mg parasetamol (15 g, yaklaşık 270 mg/kg) içtiğini söylüyor; başka ilaç veya alkol almamış. Bulantısı ve bir kez kusması var, bunun dışında yakınması yok. Bilinci açık, muayenesi normal. Alımdan 5 saat sonra alınan parasetamol düzeyi 180 µg/mL; AST, ALT ve INR henüz normal.",
  abx: [
    ["Parasetamolü nötralize etsin diye hastaya bir şişe gazoz içir", "Gazoz köpürdü, karaciğer köpürmedi ama Selin geğirdi. Toksikoloji konsültanı “nomogramda gazoz yok” dedi."],
    ["Ayrılık acısı için eski sevgiliyi arayıp telefonda barıştırmaya çalış", "Eski sevgili telefonu kapattı. NAC kimseyi terk etmedi, tedaviye başlandı."]
  ],
  steps: [
    { q: "Alımdan 5 saat sonra düzey 180 µg/mL. Doğru yaklaşım?", o: ["Düzey tedavi çizgisinin üstünde: hemen IV N-asetilsistein (ör. 21 saatlik rejim 150 mg/kg 1 saatte, 50 mg/kg 4 saatte, 100 mg/kg 16 saatte)", "Karaciğer enzimleri normal, taburcu", "24 saat sonra düzeyi tekrarlayıp karar vermek", "Hemen hemodiyaliz"], c: 0, f: "Rumack-Matthew nomogramında 4. saatte 150 µg/mL’den başlayan tedavi çizgisinin üzerindeki her düzey NAC gerektirir. NAC ilk 8 saatte başlandığında hepatotoksisiteye karşı neredeyse tam koruma sağlar." },
    { q: "İnfüzyonun ilk saatinde kaşıntı, ürtiker ve hafif hırıltı gelişti. Ne yapılır?", o: ["NAC tamamen ve kalıcı olarak kesilir", "İnfüzyonu geçici durdur, antihistaminik (gerekirse bronkodilatör) ver; belirtiler geçince daha yavaş hızla yeniden başla", "Hemen adrenalin 1 mg IV bolus", "İnfüzyon hızını iki katına çıkar"], c: 1, f: "NAC’ye bağlı anafilaktoid reaksiyonlar genellikle yükleme dozunda görülür ve doz-hız ilişkilidir. Tedavi çoğunlukla sürdürülebilir. Tıbbi tedavi bitince intihar riski açısından psikiyatri değerlendirmesi şarttır." }
  ],
  ecgImg: null
},
{
  id: "n_organofosfat", age: 46, sex: "Erkek", cc: "Terleme, kusma, nefes darlığı",
  quote: "(Oğlu: “Serada ilaçlama yapıyordu, maske takmadı; sonra kustu, her yeri ıslandı, nefesi hırıldıyor.”)",
  vit: [48, "96/60", 86, 36.9], look: "isci", ok: "yatis", cons: "Anesteziyoloji ve Reanimasyon (Yoğun Bakım)", k: "Toksikoloji",
  story: "Nusret, 46 yaşında seracı. Kapalı serada koruyucu ekipman olmadan iki saat organofosfatlı tarım ilacı püskürtmüş; ardından bulantı, kusma, ishal, aşırı terleme ve salya akıntısı başlamış. Acile getirildiğinde kıyafetleri ilaç kokuyor. Pupiller iğne ucu, bronşlarda yaygın ral ve ronküs, bol bronşiyal sekresyon var; kollarında ve göğsünde kas seyirmeleri görülüyor. Nabız 48/dk, SpO₂ %86. Bilinci uykuya meyilli ama sözlü uyaranı yanıtlıyor.",
  abx: [
    ["Ter ve sekresyonları kurutmak için hastayı sıcak hava fönüyle kurula", "Fön iki dakika dayandı, sekresyonlar dayandı. Hemşire fönü fişten çekip atropin şırıngasını uzattı."],
    ["İlaç kokusunu bastırmak için hastanın üzerine bir şişe kolonya dök", "Acil limon kokusuyla doldu, bronkore değişmedi. Ekip kendi maskelerini taktı."]
  ],
  steps: [
    { q: "Dekontaminasyon (personel koruyucu ekipmanla giysi çıkarma, cildin yıkanması) yapılırken ilk ilaç tedavisi ve hedefi?", o: ["Atropin 0,01 mg tek doz, pupil genişleyince dur", "Fizostigmin IV", "Atropin 1–2 mg IV, yanıt yetersizse her 5 dakikada dozu iki katına çıkararak; hedef bronşiyal sekresyonların kuruması ve yeterli oksijenlenme", "Sadece oksijen ve bekleme"], c: 2, f: "Muskarinik bulgulara (bronkore, bronkospazm, bradikardi) karşı yüksek ve titre edilen doz atropin gerekir. Tedavi hedefi pupil veya kalp hızı değil, akciğerlerin temizlenmesidir; taşikardi atropin için kontrendikasyon sayılmaz." },
    { q: "Kas seyirmeleri ve güçsüzlük için ne eklenir; entübasyonda nelere dikkat edilir?", o: ["Pralidoksim (ör. 30 mg/kg yükleme, ardından 8 mg/kg/saat infüzyon); entübasyonda süksinilkolinden kaçınılır", "Atropin dozu artırılır, başka ilaç gerekmez", "Neostigmin eklenir", "Kalsiyum glukonat verilir"], c: 0, f: "Atropin nikotinik etkileri (fasikülasyon, kas güçsüzlüğü) düzeltmez; oksimler asetilkolinesterazı yaşlanma olmadan yeniden aktive eder. Süksinilkolin kolinesteraz inhibisyonu nedeniyle uzamış paraliziye yol açar." }
  ],
  ecgImg: null
},
{
  id: "n_alkol", age: 52, sex: "Erkek", cc: "Titreme, terleme, huzursuzluk",
  quote: "“İki gündür içmedim doktor, ellerim titriyor, duvarda böcekler geziyor.”",
  vit: [118, "158/96", 97, 37.8], look: "terli", ok: "yatis", cons: "İç Hastalıkları", k: "Psikiyatri ve Çevresel",
  story: "Ercan, 52 yaşında işsiz bir garson. Yirmi yıldır her gün yaklaşık bir şişe rakı içiyor; parası bittiği için 36 saattir hiç içmemiş. Ellerinde belirgin tremor, aşırı terleme, bulantı, huzursuzluk ve uykusuzluk var; duvarda böcekler gördüğünü söylüyor ama yönelimi kısmen korunmuş. Daha önce yoksunluk sırasında bir kez nöbet geçirmiş. CIWA-Ar skoru 22. Kan şekeri 88 mg/dL, Na 133 mmol/L, K 3,2 mmol/L, Mg düşük.",
  abx: [
    ["Yoksunluğu bitirmek için kantinden bir şişe rakı getir", "Kantin sadece ayran satıyordu. Ercan ayranı içti, tremor sürdü, garsonluk refleksiyle bardakları topladı."],
    ["Böcekleri kovmak için duvara böcek ilacı sık", "Duvarda böcek yoktu, ama sprey herkesi öksürttü. Halüsinasyonlar ilaçtan hiç etkilenmedi."]
  ],
  steps: [
    { q: "Orta-ağır alkol yoksunluğunda temel tedavi?", o: ["Haloperidol tek başına ilk seçenek", "Benzodiazepin (ör. diazepam 10–20 mg IV/oral), CIWA-Ar ile semptom tetiklemeli titrasyon; IV tiamin, sıvı ve elektrolit (K, Mg) replasmanı", "Sadece IV %5 dekstroz", "Fiziksel kısıtlama ve gözlem"], c: 1, f: "Benzodiazepinler yoksunluk nöbetlerini ve deliryum tremensi önler. Antipsikotikler nöbet eşiğini düşürür, yalnız yeterli benzodiazepine ek olarak kullanılır." },
    { q: "Gözlemde konfüzyon, ataksi ve göz hareketlerinde kısıtlılık (nistagmus, oftalmopleji) gelişti. Doğru yaklaşım?", o: ["Wernicke ensefalopatisi: yüksek doz IV tiamin (ör. 500 mg günde 3 kez), glukozdan önce/birlikte", "Deliryum tremens: tiamin gereksiz", "Beyin BT sonucuna kadar tedavi verilmez", "Oral tiamin 100 mg yeterlidir"], c: 0, f: "Klasik üçlü hastaların azında tam görülür; şüphe yeterlidir. Tiamin olmadan verilen glukoz Wernicke’yi tetikleyebilir. Tedavi edilmezse Korsakoff sendromuna ilerler." }
  ],
  ecgImg: null
},
{
  id: "n_bronsiolit", age: 1, sex: "Erkek", cc: "Hızlı nefes alma, emmeme",
  quote: "(Annesi: “Üç gündür burnu akıyordu, bugün göğsü çekiliyor, memeyi yarısında bırakıyor.”)",
  vit: [164, "88/50", 89, 37.8], look: "cocuk", ok: "yatis", cons: "Çocuk Sağlığı ve Hastalıkları", k: "Pediatri",
  story: "Aras, 11 aylık, zamanında doğmuş ve bugüne kadar sağlıklı. Abisinin soğuk algınlığından sonra üç gündür burun akıntısı ve öksürüğü var; bugün nefes alıp verişi hızlanmış ve emme miktarı her zamankinin yarısının altına düşmüş. Solunum sayısı 64/dk, interkostal ve subkostal çekilmeler var, burun kanadı solunumu mevcut. Akciğerlerde yaygın ince raller ve hışıltı duyuluyor. Oda havasında SpO₂ %89, apne öyküsü yok, bez ıslaklığı azalmış.",
  abx: [
    ["Bebeğin nefesini düzene sokmak için ona nefes egzersizi videosu izlet", "Aras videonun ilk saniyesinde uyudu, solunum sayısı 64’te kaldı. Video yapımcısı da çocukları hedef kitleden çıkardı."],
    ["Burnu açsın diye bebeğe nane limon çayı içir", "Aras çayı reddetti, anne “daha 4 aylık!” dedi. Pediatri hemşiresi burun aspiratörünü getirdi."]
  ],
  steps: [
    { q: "Bronşiolitte kanıta dayalı tedavi hangisidir?", o: ["Rutin salbutamol nebülü ve sistemik steroid", "Rutin antibiyotik", "Burun aspirasyonu, SpO₂ ≥%90–92 hedefli oksijen ve yeterli hidrasyon (gerekirse NG veya IV sıvı); rutin bronkodilatör, steroid ve antibiyotik önerilmez", "Göğüs fizyoterapisi her saat"], c: 2, f: "Bronşiolit viral bir hastalıktır; tedavi destekleyicidir. Rutin salbutamol, adrenalin, steroid ve antibiyotiğin sonuçlara etkisi gösterilmemiştir. Hipoksemi ve beslenmenin yarıdan fazla azalması yatış nedenidir." },
    { q: "Oksijene rağmen solunum iş yükü artıyor. Sıradaki destek?", o: ["Hemen sistemik steroid", "Yüksek akımlı nazal kanül (HFNC) oksijen; yanıt yoksa CPAP ve yoğun bakım değerlendirmesi", "Oksijeni kesip beklemek", "Oral salbutamol şurubu"], c: 1, f: "Standart oksijene yanıtsız hipoksemi veya artan solunum sıkıntısında HFNC kullanılabilir; ilerleyen yetmezlik, apne veya yorgunlukta CPAP/NIV ve çocuk yoğun bakımı gerekir." }
  ],
  ecgImg: null
},
{
  id: "n_invaj", age: 1, sex: "Erkek", cc: "Ataklarla ağlama, kusma, kanlı dışkı",
  quote: "(Babası: “Çeyrek saatte bir bacaklarını karnına çekip çığlık atıyor, arada sızıyor; bezinde jöle gibi kan vardı.”)",
  vit: [150, "90/56", 98, 37.6], look: "cocuk", ok: "yatis", cons: "Genel Cerrahi", dispo: "girisim", k: "Pediatri",
  story: "Kaan, 13 aylık. Bir hafta önce üst solunum yolu enfeksiyonu geçirmiş. Bu sabahtan beri 15–20 dakikada bir tekrarlayan, bacaklarını karnına çekerek şiddetle ağladığı ataklar var; ataklar arasında solgun ve uykuya meyilli. Üç kez kusmuş, son bezinde “frenk üzümü jölesi” görünümünde kanlı mukuslu dışkı var. Sağ üst kadranda sosis şeklinde kitle ele geliyor; peritonit bulgusu yok. Yatak başı USG’de “hedef” görünümü (ileokolik invajinasyon) saptandı.",
  abx: [
    ["Bağırsakları çözmek için bebeği hamakta 20 kez döndür", "Hamak döndü, bebek kustu, invajinasyon olduğu yerde kaldı. Baba hamağı söküp eve götürdü."],
    ["Karın krampına karşı bebeğe rezene çayı ve “gaz çıkarma” masajı öner", "Rezene kokusu güzeldi ama bağırsak teleskop gibi iç içe kalmaya devam etti. Cerrah çayı bırakıp radyolojiyi aradı."]
  ],
  steps: [
    { q: "Peritonit ve perforasyon bulgusu olmayan ileokolik invajinasyonda ilk tedavi?", o: ["Acil laparotomi ilk seçenektir", "Laksatif ve gözlem", "48 saat beklemek, kendiliğinden düzelir", "Sıvı resüsitasyonu sonrası USG veya floroskopi eşliğinde hidrostatik/pnömatik redüksiyon; çocuk cerrahisi hazır"], c: 3, f: "Lavman ile redüksiyon olguların çoğunda başarılıdır. Başarısızlık, peritonit, perforasyon veya şok varsa cerrahi gerekir; redüksiyon sonrası ilk 24 saatte nüks olabilir." },
    { q: "Hangisi lavmanla redüksiyonun kontrendikasyonudur?", o: ["Kanlı mukuslu dışkı", "Kusma", "Serbest hava (perforasyon), peritonit veya düzeltilemeyen şok", "Yaşın 1’den küçük olması"], c: 2, f: "Perforasyon ve peritonitte basınçlı lavman kontaminasyonu artırır; doğrudan cerrahi uygulanır. Kanlı dışkı ve kusma geç bulgular olabilir ama tek başına kontrendikasyon değildir." }
  ],
  ecgImg: null
},
{
  id: "n_ugik", age: 63, sex: "Erkek", cc: "Siyah dışkı, kahve telvesi gibi kusma",
  quote: "“İki gündür dışkım katran gibi, bu sabah kahve telvesi gibi kustum, başım dönüyor.”",
  vit: [112, "98/62", 97, 36.5], look: "yasli", ok: "yatis", cons: "İç Hastalıkları · Gastroenteroloji", dispo: "girisim", k: "GİS ve Cerrahi",
  story: "Ramazan Bey, 63 yaşında emekli şoför. Kalp krizi korkusuyla kendi kendine her gün aspirin, diz ağrısı için de bir aydır yüksek doz ibuprofen kullanıyor. İki gündür siyah, yapışkan ve kötü kokulu dışkı, bu sabah kahve telvesi kıvamında kusma olmuş; ayağa kalkınca başı dönüyor. Konjonktivalar soluk, epigastrik hafif hassasiyet var, rektal tuşede melena saptandı. Hb 7,4 g/dL, BUN 58 mg/dL, kreatinin 1,1 mg/dL. Karaciğer hastalığı bulgusu yok.",
  abx: [
    ["Kahve telvesi kusması için hastanın falına bak", "Fincanda “yol” ve “ülser” çıktı. Gastroenterolog falcıyı değil, endoskopu hazırlattı."],
    ["Siyah dışkıyı açmak için bol çamaşır suyu içir", "Hemşire şişeyi elinden kaptı. Zehir danışma hattı aradı, “bunu kim önerdi?” diye sordu."]
  ],
  steps: [
    { q: "Üst GİS kanamasında acil yönetim hangisidir?", o: ["Hb 10 g/dL üzerine çıkana kadar liberal transfüzyon", "İki geniş damar yolu, kristaloid; restriktif transfüzyon (Hb <7 g/dL, kardiyovasküler hastalıkta <8), IV yüksek doz PPI; 24 saat içinde endoskopi", "Oral demir ve taburcu", "Önce baryumlu grafi"], c: 1, f: "Restriktif transfüzyon stratejisi tekrar kanama ve mortaliteyi azaltır. Hemodinamisi bozuk hastada daha erken (≤12 saat) endoskopi düşünülür. Aspirin ve NSAİİ kesilir." },
    { q: "Hangi skor, ayaktan izlenebilecek çok düşük riskli üst GİS kanamalı hastayı seçmeye yardım eder?", o: ["Glasgow-Blatchford skoru ≤1", "CURB-65", "Wells skoru", "Ranson ölçütleri"], c: 0, f: "Glasgow-Blatchford skoru ≤1 olan hastalar endoskopi için ayaktan izlenebilir. Bu hastanın skoru yüksektir; yatış ve erken endoskopi gerekir." }
  ],
  ecgImg: null
},
{
  id: "n_koah", age: 71, sex: "Erkek", cc: "Artan nefes darlığı, koyu balgam",
  quote: "“Üç gündür nefesim hiç yetmiyor, balgamım yeşil oldu, evdeki pompa da kesmiyor.”",
  vit: [108, "148/86", 84, 37.9], look: "yasli", ok: "yatis", cons: "Göğüs Hastalıkları", k: "Solunum",
  story: "Hasan Bey, 71 yaşında emekli maden işçisi; 50 paket-yıl sigara öyküsü ve bilinen KOAH’ı var. Üç gündür nefes darlığında artış, balgam miktarında artış ve balgamda pürülan renk değişikliği var. Dudak büzerek nefes alıyor, yardımcı solunum kaslarını kullanıyor, solunum sayısı 28/dk. Yaygın ekspiratuvar ronküs ve uzamış ekspiryum var; bilinci açık ve koopere. Akciğer grafisinde pnömotoraks veya yeni konsolidasyon yok.",
  abx: [
    ["Oksijen satürasyonu %100 olsun diye hastaya maksimum akımla rezervuarlı maske tak", "Satürasyon yükseldi, Hasan Bey uykuya daldı, CO₂ ise yükselmeye devam etti. Göğüs hastalıkları “hedef %100 değil” diye koşarak geldi."],
    ["Akciğerlerini açsın diye hastayı yokuş yukarı koşuya çıkar", "Hasan Bey ilk adımda durdu, “madende bile böyle zorlanmadım” dedi. Koşu yerine nebül başladı."]
  ],
  steps: [
    { q: "KOAH alevlenmesinde oksijen hedefi ve ilk tedavi?", o: ["SpO₂ %88–92 hedefli kontrollü oksijen (ör. venturi maske %24–28); inhale kısa etkili beta agonist + ipratropiyum, oral prednizolon 40 mg 5 gün, pürülan balgamda antibiyotik", "SpO₂ %100 hedefi, yüksek akımlı rezervuarlı maske", "Oksijen kesinlikle verilmez", "Yalnız antibiyotik"], c: 0, f: "CO₂ retansiyonu riskli hastalarda yüksek konsantrasyonda oksijen hiperkapniyi ve asidozu artırır. Kısa süreli sistemik steroid iyileşmeyi hızlandırır, 5 gün yeterlidir." },
    { q: "Bir saatlik optimal tedaviye rağmen kan gazında pH 7,30, PaCO₂ 62 mmHg. Sıradaki adım?", o: ["Oksijen akımını artırmak", "Non-invaziv mekanik ventilasyon (BiPAP)", "Bikarbonat infüzyonu", "Taburcu edip evde nebül önermek"], c: 1, f: "pH <7,35 ve PaCO₂ >45 mmHg olan hiperkapnik solunum yetmezliğinde NIV entübasyon ve mortaliteyi azaltır. NIV’e yanıtsızlık, bilinç bozukluğu veya hemodinamik instabilitede entübasyon gerekir." }
  ],
  ecgImg: null
},
{
  id: "n_testis", age: 15, sex: "Erkek", cc: "Ani testis ağrısı, kusma",
  quote: "“Sabah beşte uyandım, sol yumurtalığımda bıçak gibi ağrı var, iki kere kustum.”",
  vit: [104, "128/76", 99, 36.8], look: "ogrenci", ok: "yatis", cons: "Üroloji", dispo: "ameliyat", k: "GİS ve Cerrahi",
  story: "Emir, 15 yaşında lise öğrencisi. Sabaha karşı uykudan, sol skrotumda ani başlayan şiddetli ağrıyla uyanmış, iki kez kusmuş; ailesine utandığı için iki saat söylememiş. Ateşi ve idrar yakınması yok, travma yok. Sol testis yukarıda ve yatay konumda, şiş ve çok hassas; sol kremaster refleksi alınamıyor. Testisi kaldırmak ağrıyı azaltmıyor. Ağrı başlayalı yaklaşık 3 saat olmuş.",
  abx: [
    ["Utanmasın diye ağrıyı “mide ağrısı” olarak kaydedip antiasit ver", "Antiasit mideyi rahatlattı, testis hâlâ dönüyordu. Ürolog “dönmüş olan mide değil” notunu düştü."],
    ["Testisin kendiliğinden dönmesi için hastayı tek ayak üstünde zıplat", "Emir üçüncü zıplamada yere çöktü. Dönen tek şey ailenin başı oldu."]
  ],
  steps: [
    { q: "Klinik olarak testis torsiyonu düşünülen bu hastada en doğru yaklaşım?", o: ["Antibiyotik başlayıp ertesi gün kontrol", "Acil üroloji ile cerrahi eksplorasyon; klinik şüphe yüksekse Doppler USG için ameliyatı geciktirme", "Soğuk uygulama ve analjezik ile taburcu", "Sabah poliklinikte USG planlamak"], c: 1, f: "Testis torsiyonu klinik tanıdır; ani ağrı, kusma, yüksek yerleşimli yatay testis ve kremaster refleks kaybı tipiktir. Doppler USG şüpheli olgularda yardımcıdır ama yüksek olasılıkta cerrahiyi geciktirmemelidir." },
    { q: "Süre ile ilgili hangisi doğrudur?", o: ["24 saate kadar kurtarma oranı değişmez", "İlk 6 saatte testis kurtarma oranı çok yüksektir, süre uzadıkça orşiektomi riski artar; karşı testis de fiksasyona alınır", "Ameliyat yalnız 12 saatten sonra yapılır", "Torsiyon kendiliğinden düzelirse tedavi gerekmez"], c: 1, f: "Kurtarma oranı ilk 6 saatte %90 üzerindeyken 12–24 saatte belirgin düşer. Ameliyatı beklerken manuel detorsiyon (“kitap açma”, içten dışa) geçici olarak denenebilir; bilateral orşiopeksi yapılır." }
  ],
  ecgImg: null
},
{
  id: "n_yanik", age: 35, sex: "Erkek", cc: "Tüp patlaması sonrası yaygın yanık",
  quote: "(Komşusu: “Mutfakta tüp patladı, alevlerin içinden çıktı, sesi kısılıyor!”)",
  vit: [124, "118/72", 93, 36.9], look: "isci", ok: "sevk", cons: "Plastik Cerrahi", k: "Travma",
  story: "Serkan, 35 yaşında aşçı; 80 kg. Kapalı mutfakta tüp kaçağı sonrası parlama olmuş ve yaklaşık bir dakika alevler içinde kalmış. Yüzde, boyunda, göğüs önünde ve her iki kolda kısmi ve tam kat yanıklar var; toplam yanık yüzeyi (ikinci derin ve üçüncü derece) yaklaşık %30. Burun kılları yanmış, ağız içinde ve balgamında is, sesi giderek kısılıyor; stridor henüz yok. Hastanemizde yanık ünitesi bulunmuyor, en yakın yanık merkezi 40 dakika uzaklıkta.",
  abx: [
    ["Yanıklara diş macunu ve salça sür, “mutfakta yandı, mutfakla iyileşir” de", "Serkan menemene döndü. Plastik cerrah tüm salçayı tek tek temizlerken mutfağa küstü."],
    ["Sesi kısıldığı için ona bal ve limon ver, “pastil de alırsın” de", "Bal boğazda yapıştı, ödem ilerledi. Anestezist “şimdi entübe etmezsek bir saat sonra edemeyiz” dedi."]
  ],
  steps: [
    { q: "Bu hastada sevk öncesi en öncelikli adım?", o: ["Hava yolu ödemi ilerlemeden erken entübasyon (deneyimli ekip, zor hava yolu hazırlığı) ve %100 oksijen (CO zehirlenmesini de düşün)", "Önce yanıkları pansuman edip resim çekmek", "Hava yolu sorunsuz görünüyor, entübasyon gerekmez", "Steroid ile hava yolu ödemini önlemek"], c: 0, f: "Yüz yanığı, yanmış burun kılları, ağızda is, ses kısıklığı ve kapalı alan inhalasyon yaralanmasını gösterir. Ödem saatler içinde artar ve geç entübasyon çok zorlaşır; transfer öncesi hava yolu güvenceye alınır. SpO₂ CO varlığında yanıltıcıdır." },
    { q: "Parkland formülüne göre ilk 24 saatlik sıvı planı?", o: ["Toplam 2400 mL, eşit dağıtılmış", "Toplam 9600 mL Ringer laktat; yarısı (4800 mL) yanık anından itibaren ilk 8 saatte, kalanı sonraki 16 saatte; idrar çıkışı 0,5 mL/kg/saat hedefiyle titre edilir", "Toplam 19.200 mL, ilk 4 saatte", "Sıvı gerekmez, oral alım yeterli"], c: 1, f: "Parkland: 4 mL × kg × %TYY (4 × 80 × 30 = 9600 mL). Süre hastaneye varıştan değil yanık anından başlar. Aşırı sıvı kompartman sendromu ve ödeme yol açabildiğinden idrar çıkışına göre ayarlanır; güncel öneriler 2 mL/kg/%TYY ile başlamayı da destekler." }
  ],
  ecgImg: null
},
{
  id: "n_iskemi", age: 74, sex: "Erkek", cc: "Bacakta ani ağrı, soğukluk",
  quote: "“Bacağım birden buz kesti, uyuşuyor, parmaklarımı zor oynatıyorum.”",
  vit: [104, "150/88", 96, 36.6], look: "yasli", ok: "sevk", cons: "Kalp ve Damar Cerrahisi", dispo: "ameliyat", k: "Kardiyoloji",
  story: "Şevket Bey, 74 yaşında emekli öğretmen; atriyal fibrilasyonu var ama kan sulandırıcısını iki ay önce “morluk yapıyor” diye kendisi bırakmış. Üç saat önce oturduğu yerden kalkarken sağ bacağında ani başlayan şiddetli ağrı olmuş. Sağ bacak dizden aşağı soluk ve soğuk; popliteal ve ayak nabızları alınamıyor, sol bacak nabızları normal. Ayak parmaklarının ötesine uzanan his kaybı ve hafif ayak bileği güçsüzlüğü var; kas rijiditesi yok. EKG’de hızlı ventrikül yanıtlı AF var. Hastanemizde kalp ve damar cerrahisi bulunmuyor.",
  abx: [
    ["Bacağı ısıtmak için sıcak su torbası koy ve battaniyeyle sar", "Bacak ısınmadı, sadece dışı yandı. Damar cerrahı “sorun termos değil, tıkaç” dedi."],
    ["Pıhtıyı yerinden oynatmak için bacağa sıkı masaj yap", "Masaj terapisti sertleşen kasları gördü ve geri çekildi. Pıhtı yerinden kıpırdamadı, iskemi saati işlemeye devam etti."]
  ],
  steps: [
    { q: "Akut ekstremite iskemisinde acilde ilk yapılacak?", o: ["Hemen IV fraksiyone olmayan heparin (ör. 80 ünite/kg bolus) ve vasküler cerrahinin olduğu merkeze acil sevk/revaskülarizasyon (embolektomi veya kateter tedavisi)", "Aspirin verip ertesi gün Doppler", "Bacağı yukarı kaldırıp ısıtmak", "Sadece analjezi ve poliklinik kontrolü"], c: 0, f: "Ağrı, solukluk, nabızsızlık, parestezi, paralizi ve soğukluk (6P) akut iskemiyi gösterir. Heparin trombüs ilerlemesini durdurur; duyu ve motor kaybı başlamış (Rutherford IIb) ekstremitede saatler içinde revaskülarizasyon gerekir." },
    { q: "Hangi bulgu ekstremitenin geri dönüşsüz kaybedildiğini (Rutherford III) gösterir?", o: ["Ayakta hafif solukluk", "Kapiller dolumun yavaşlaması tek başına", "Ayak parmaklarında hafif karıncalanma", "Derin his kaybı, belirgin paralizi, kas rijiditesi ve hem arteryel hem venöz Doppler sinyalinin alınamaması"], c: 3, f: "Rutherford III’te doku kaybı geri dönüşsüzdür ve revaskülarizasyon reperfüzyon hasarı ile hayatı tehdit edebilir; genellikle amputasyon gerekir. IIb’de ise hemen revaskülarizasyonla ekstremite kurtarılabilir." }
  ],
  ecgImg: null
},
{
  id: "n_lityum", age: 62, sex: "Kadın", cc: "Titreme, dengesizlik, konfüzyon",
  quote: "(Kızı: “Annem bipolar, yıllardır lityum içiyor; bir haftadır elleri titriyor, yürürken sallanıyor, bugün saçmalıyor.”)",
  vit: [62, "122/70", 97, 36.9], look: "yasli", ok: "sevk", cons: "İç Hastalıkları · Nefroloji", dispo: "girisim", k: "Toksikoloji",
  story: "Ülkü Hanım, 62 yaşında emekli kütüphaneci; 20 yıldır bipolar bozukluk nedeniyle lityum kullanıyor. Üç hafta önce dizi için düzenli ibuprofen, geçen hafta tansiyon için hidroklorotiyazid başlanmış; son günlerde ishal olmuş ve az su içmiş. Kaba tremor, ataksi, dizartri ve konfüzyon var; myoklonik seyirmeler görülüyor. Serum lityum düzeyi 3,8 mEq/L, kreatinin 2,4 mg/dL (önceki 0,9). EKG’de sinüs bradikardisi ve yaygın T düzleşmesi var. Hastanemizde acil hemodiyaliz yapılamıyor.",
  abx: [
    ["Lityumu “şarj ederek” boşaltmak için hastanın eline telefon şarj aleti tutuştur", "Telefon doldu, lityum düzeyi aynı kaldı. Teknik servis “bu pil başka pil” dedi."],
    ["Lityumu bağlasın diye bir kova aktif kömür içir", "Ülkü Hanım kömürü içti, ağzı simsiyah oldu, lityum ise kömüre hiç yanaşmadı. Nefrolog diyaliz makinesini gösterdi."]
  ],
  steps: [
    { q: "Böbrek fonksiyonu bozulmuş, bilinci etkilenmiş kronik lityum zehirlenmesinde en uygun yaklaşım?", o: ["Lityumu yarım dozda sürdürüp gözlem", "Sadece furosemid ile zorlu diürez", "Lityum ve etkileşen ilaçları kes, izotonik sıvı başla; bilinç bozukluğu ve böbrek yetmezliği nedeniyle hemodiyaliz (diyaliz yapılabilen merkeze sevk)", "Hemen yüksek doz haloperidol"], c: 2, f: "EXTRIP önerilerine göre böbrek fonksiyonu bozukken lityum >4,0 mEq/L, bilinç bozukluğu, nöbet veya ölümcül aritmi varsa hemodiyaliz önerilir; >2,5 mEq/L ile konfüzyon varsa önerilebilir. NSAİİ, tiyazid ve ACE inhibitörleri lityum atılımını azaltır." },
    { q: "Lityum zehirlenmesinde hangisi doğrudur?", o: ["Aktif kömür lityumu bağlar, mutlaka verilir", "Aktif kömür lityumu bağlamaz; büyük miktarda yavaş salımlı tablet akut alımında tüm bağırsak irrigasyonu düşünülebilir", "Lityum düzeyi tedavi sonrası hiç yeniden yükselmez", "Diyaliz lityumu uzaklaştıramaz"], c: 1, f: "Lityum gibi küçük iyonlar aktif kömüre bağlanmaz. Diyaliz sonrası dokulardan yeniden dağılım nedeniyle düzey tekrar yükselebilir (rebound); seri ölçüm gerekir." }
  ],
  ecgImg: null
},
{
  id: "n_preeklampsi", age: 31, sex: "Kadın", cc: "Gebelikte baş ağrısı, görme bozukluğu",
  quote: "“Yedi aylık hamileyim, başım çatlıyor, gözümün önünde ışıklar çakıyor, midemin üstü de ağrıyor.”",
  vit: [92, "168/112", 98, 36.8], look: "ofis", ok: "sevk", cons: "Kadın Hastalıkları ve Doğum", k: "Jinekoloji ve Obstetri",
  story: "Merve, 31 yaşında, ilk gebeliği; 31 haftalık. İki gündür yüzünde ve ellerinde şişlik, bugün şiddetli baş ağrısı, gözlerinde ışık çakmaları ve sağ üst karın ağrısı başlamış. On beş dakika arayla ölçülen TA 168/112 ve 170/110. İdrarda protein 3+, trombosit 92.000/µL, AST 140 U/L, ALT 128 U/L. Fetal kalp sesleri olağan. Hastanemizde 31 haftalık bebek için yenidoğan yoğun bakım ünitesi bulunmuyor.",
  abx: [
    ["Baş ağrısı için hastaya karanlık oda ve kulağına ninni çal", "Merve ninniyle uyumadı, tansiyon 170’te kaldı. Jinekolog ninniyi kesip magnezyum torbasını astı."],
    ["Şişlikleri “hamilelikte normaldir” deyip hastayı eve gönder ve tuzsuz yemesini söyle", "Tuzsuz yemek tadsızdı, tansiyon ise hiç tadsızlaşmadı. Merve ertesi gün daha kötü halde geri geldi."]
  ],
  steps: [
    { q: "Ağır özellikli preeklampside sevk öncesi yapılması gereken?", o: ["Yalnız oral parasetamol ve gözlem", "Diüretik ile ödemi gidermek", "Hemen sezaryen, sevk gerekmez", "Magnezyum sülfat 4 g IV 15–20 dakikada yükleme, ardından 1 g/saat; ağır hipertansiyonu (≥160/110) IV labetalol, oral nifedipin veya hidralazinle düşürme; fetal akciğer gelişimi için betametazon 12 mg IM; yenidoğan yoğun bakımı olan merkeze sevk"], c: 3, f: "Magnezyum sülfat eklampsi nöbetlerini önlemede en etkili ilaçtır. Ağır hipertansiyon 30–60 dakika içinde tedavi edilmelidir. 34 haftadan önce antenatal steroid verilir; anne stabil hale getirilip uygun merkeze sevk edilir." },
    { q: "Magnezyum infüzyonu sırasında patella refleksi kayboldu, solunum sayısı 10/dk’ya düştü. Ne yapılır?", o: ["Magnezyum hızını artırmak", "İnfüzyonu durdur, kalsiyum glukonat 1 g IV (%10’luk 10 mL) yavaş ver, solunumu destekle, serum Mg düzeyini kontrol et", "Nalokson vermek", "Hemen diazepam yüklemek"], c: 1, f: "Magnezyum toksisitesinde ilk derin tendon refleksleri kaybolur, ardından solunum depresyonu ve kardiyak arrest gelişebilir. Refleksler, solunum sayısı ve idrar çıkışı düzenli izlenir; antidot kalsiyum glukonattır." }
  ],
  ecgImg: null
}
];
