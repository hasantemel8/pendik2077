// Ek vaka havuzu 2 (x_ önekli): 3D girişimli vakalar (proc) ve yeni klasik acil vakaları. Tüm kişiler kurgusaldır.
// proc: suture | needle | lp | tube | usg | efast | aorta | gb | intub | appy  → vaka sonunda "3D girişim" düğmesi bu girişimi açar.
export const EXTRA = [
{
  id: "x_cam_kesi", proc: "suture", age: 29, sex: "Erkek", cc: "Önkolda kanayan kesi",
  quote: "“Mutfakta bardak elimde patladı hocam, kan durmadı, havluyu sardım geldim.”",
  vit: [96, "128/78", 99, 36.6], look: "ofis", ok: "taburcu", k: "Travma",
  story: "Emre Bey, 29 yaşında yazılımcı. Bulaşık yıkarken ince bir su bardağı elinde kırılmış; sol önkolun iç yüzünde yaklaşık 7 cm’lik, düzgün kenarlı bir kesi var. Basıyla kanama durmuş. Parmak hareketleri tam, iki nokta ayrımı normal, kapiller dolum 2 saniyenin altında. Grafide radyoopak yabancı cisim yok. Son tetanoz aşısını 12 yıl önce olmuş.",
  abx: [
    ["Yaraya süper yapıştırıcı sür, “Japon usulü” de", "Emre Bey’in kolu havluya yapıştı. Havlu da artık taburcu edilmeyi bekliyor."],
    ["Kesiyi bantla kapatıp yarın gelmesini söyle", "Bant ilk kol hareketinde açıldı; bekleme salonunda bir kişi daha bayıldı."]
  ],
  steps: [
    { q: "Dikişten önce en önemli değerlendirme hangisi?", o: ["Yara kültürü almak", "Distal nörovasküler muayene ve tendon fonksiyonu; yara tabanını görerek eksplorasyon", "Rutin BT anjiyografi", "Profilaktik geniş spektrumlu antibiyotik"], c: 1, f: "Önkol kesilerinde yüzeyel fleksör tendon, median ve ulnar sinir yaralanması kaçabilir. Kapatmadan önce distal motor/duyu ve tendon fonksiyonu kayda geçirilir, yara kansız bir ortamda tabanı görülerek eksplore edilir." },
    { q: "Tetanoz profilaksisi için doğru seçenek?", o: ["Gerekmez", "Td aşısı (son dozdan 10 yıl geçmiş)", "Yalnız tetanoz immünglobulini", "Üç doz aşı şeması baştan başlanır"], c: 1, f: "Temiz, küçük yarada aşı serisi tamamlanmış ve son dozdan 10 yıldan fazla geçmişse Td/Tdap yapılır. TİG, aşı geçmişi bilinmeyen ya da eksik olan hastada kirli yarada eklenir." }
  ], ecgImg: null
},
{
  id: "x_kasap", proc: "suture", age: 47, sex: "Erkek", cc: "Elinde bıçak kesisi",
  quote: "“Kıyma makinesinin yanında bıçak kaydı, yirmi yıllık kasabım, ilk kez oldu.”",
  vit: [88, "142/88", 98, 36.7], look: "isci", ok: "taburcu", k: "Travma",
  story: "Kasap Rıza Usta, 47 yaşında. Et keserken bıçak kaymış; sol önkol sırt yüzünde 6 cm’lik, temiz kenarlı, cilt altına uzanan bir kesi var. Yaralanma 2 saat önce olmuş. Ekstansör tendonlar sağlam, parmak ekstansiyonu tam. Diyabeti yok. Aşıları tam, son tetanoz 3 yıl önce.",
  abx: [
    ["Kıyma makinesine yaranın fotoğrafını çekip “bak ne yaptın” de", "Makine pişman görünmedi. Rıza Usta ise doktora pişman pişman baktı."],
    ["“Kasabın eli kesilmez” deyip taburcu et", "Rıza Usta dükkâna döndü, müşteri kanı görünce dana kıymayı iptal edip mercimek aldı."]
  ],
  steps: [
    { q: "Bu yarayı primer kapatmak için en uygun yöntem?", o: ["Yara 2 saatlik ve temiz: irrigasyon sonrası primer kapatma (ayrı basit dikiş)", "6 saatten önce asla dikilmez", "Açık bırakılıp sekonder iyileşmeye bırakılır", "Yalnız deri yapıştırıcı"], c: 0, f: "Temiz, taze yaralar bol irrigasyon ve eksplorasyondan sonra primer kapatılır. Gergin ve uzun yaralarda ayrı basit dikiş, kenarları eşit hizalar ve bir dikiş açılsa bile yara tamamen açılmaz." },
    { q: "Dikişler önkolda ne zaman alınır?", o: ["3 gün", "10–14 gün", "1 ay", "Kendiliğinden düşmesi beklenir"], c: 1, f: "Yüzde 5 gün, saçlı deride 7–10, gövde ve üst ekstremitede yaklaşık 10–14 gün, eklem üstü ve alt ekstremitede 14 gün civarı önerilir." }
  ], ecgImg: null
},
{
  id: "x_cocuk_cene", proc: "suture", age: 6, sex: "Erkek", cc: "Düşme sonrası kol kesisi",
  quote: "“Bisikletten düştü, kolunu çite sürttü; çok ağladı ama şimdi uslu.”",
  vit: [110, "100/62", 99, 36.8], look: "cocuk", ok: "taburcu", k: "Pediatri",
  story: "Kerem, 6 yaşında. Parkta bisikletten düşmüş, sağ önkolu demir çite sürtünmüş. 5 cm’lik, kenarları hafif ezik bir kesi var; içinde kum taneleri görülüyor. Bilinç açık, başka yaralanma yok. Aşıları yaşına göre tam. Annesi çok endişeli, Kerem iğneden korkuyor.",
  abx: [
    ["Çocuğa “dikiş değil, örümcek adam ağı” de ve gerçekten ağ ör", "Kerem çok sevindi, annesi ise kolun örgü kazağa döndüğünü fark edince fikrini değiştirdi."],
    ["Kumları ‘doğal peeling’ diye içeride bırak", "Kerem üç gün sonra plaja değil, kızarık ve şiş bir kolla polikliniğe döndü."]
  ],
  steps: [
    { q: "Çocukta ağrısız yara bakımı için ilk adım?", o: ["Fiziksel tespit, anestezisiz hızlı dikiş", "Topikal anestezik (LET) ve gerekirse anksiyolizi; sonra tamponlu lidokain", "Genel anestezi şart", "Yalnız oral parasetamol"], c: 1, f: "Topikal LET (lidokain-epinefrin-tetrakain) 20–30 dk’da etkili olur ve sonraki enjeksiyonu neredeyse ağrısız yapar. Gerekirse intranazal midazolam ile anksiyoliz uygulanır." },
    { q: "Yaradaki kum için doğru yaklaşım?", o: ["Kapatmadan önce bol basınçlı irrigasyon ve görerek temizlik", "Antibiyotikli krem sürüp kapatmak", "Kum kendiliğinden atılır", "Yarayı alkolle ovmak"], c: 0, f: "Yabancı cisim ve kir, enfeksiyon ve travmatik dövme (tatuaj) riskidir. Kapatmadan önce yüksek basınçlı irrigasyon ve görerek debridman gerekir." }
  ], ecgImg: null
},
{
  id: "x_tansiyon_pnx", proc: "needle", side: 1, age: 31, sex: "Erkek", cc: "Motosiklet kazası, nefes alamıyor",
  quote: "“…nefes… alamıyorum…” (cümle tamamlayamıyor)",
  vit: [138, "78/44", 82, 36.2], look: "sporcu", ok: "yatis", k: "Travma",
  story: "Kaan, 31 yaşında kurye. Motosikletle kavşakta otomobille çarpışmış, sağ yanına düşmüş. Ambulansta giderek kötüleşmiş. Ajite, terli, siyanotik. Sağ hemitoraksta solunum sesi alınmıyor, perküsyonda hipersonorite var. Trakea sola deviye, boyun venleri dolgun. Oksijene rağmen saturasyon düşüyor, tansiyon hızla iniyor.",
  abx: [
    ["Akciğer grafisi istemek için radyoloji teknisyenini çağır, raporu bekle", "Teknisyen geldiğinde hasta artık monitöre değil, sana bakmıyordu. Bu klinik bir tanıydı."],
    ["Hastaya balon şişirterek ‘akciğer egzersizi’ yaptır", "Balon değil hasta söndü. Tansiyon pnömotoraks balonla değil iğneyle tedavi edilir."]
  ],
  steps: [
    { q: "Tanı ve ilk müdahale?", o: ["Masif hemotoraks: önce kan transfüzyonu", "Tansiyon pnömotoraks: görüntüleme beklemeden acil iğne dekompresyonu", "Kardiyak tamponad: perikardiyosentez", "Panik atak: anksiyolitik"], c: 1, f: "Tek taraflı solunum sesi kaybı, hipersonorite, trakea deviasyonu, boyun venlerinde dolgunluk ve şok tansiyon pnömotoraks düşündürür. Tanı kliniktir; görüntüleme için beklenmez, hemen dekompresyon yapılır." },
    { q: "ATLS’e göre erişkinde iğne dekompresyonu için tercih edilen yer?", o: ["2. interkostal aralık, midaksiller hat", "4–5. interkostal aralık, midaksiller hattın hemen önü", "Ksifoid altı", "7. interkostal aralık, arka aksiller hat"], c: 1, f: "Güncel ATLS, erişkinde göğüs duvarının daha ince olduğu 4–5. aralık ön/midaksiller hattı önerir. Çocukta 2. aralık orta klavikular hat tercih edilir. İğne geçici bir köprüdür; ardından göğüs tüpü takılır." }
  ], ecgImg: null
},
{
  id: "x_vent_pnx", proc: "needle", side: -1, age: 64, sex: "Kadın", cc: "KOAH, ani kötüleşme",
  quote: "(Yardımcı solunum kaslarını kullanıyor, konuşamıyor)",
  vit: [128, "84/50", 79, 36.9], look: "yasli", ok: "yatis", k: "Solunum",
  story: "Nermin Hanım, 64 yaşında, ileri KOAH’lı. Evde ani başlayan sol göğüs ağrısı ve ağır nefes darlığıyla getirilmiş. Sol hemitoraksta solunum sesi alınmıyor, trakea sağa kaymış, boyun venleri dolgun, tansiyonu hızla düşüyor. Yatak başı USG’de solda akciğer kayması (sliding) yok ve barkod işareti var.",
  abx: [
    ["Nebülizatör sayısını üçe çıkar, ‘bronkodilatör yetmezliği’ de", "Bronşlar açıldı ama göğüs boşluğu yine havayla dolu kaldı."],
    ["Hastayı yemek sonrası rahatlaması için yürüyüşe çıkar", "Hasta koridorun ilk köşesinde durdu. Sen de durdun."]
  ],
  steps: [
    { q: "Bu hastada en olası tanı?", o: ["KOAH alevlenmesi", "Sekonder spontan pnömotoraks, tansiyon fizyolojisiyle", "Pulmoner emboli", "Akut miyokard enfarktüsü"], c: 1, f: "KOAH’lı hastada bül rüptürü sekonder pnömotoraksa yol açar. Hemodinamik bozulma, trakea deviasyonu ve tek taraflı sessiz akciğer tansiyon fizyolojisini gösterir. USG’de sliding kaybı ve barkod işareti destekler." },
    { q: "Dekompresyondan sonra kesin tedavi?", o: ["Yalnız kateter yeterli", "Göğüs tüpü (tüp torakostomi)", "Yüksek akım oksijenle izlem", "Acil bronkoskopi"], c: 1, f: "İğne dekompresyonu tansiyonu geçici olarak giderir. Kateter tıkanabilir ya da yerinden çıkabilir. Kesin tedavi göğüs tüpüdür." }
  ], ecgImg: null
},
{
  id: "x_menenjit", proc: "lp", csf: "bulanik", age: 19, sex: "Erkek", cc: "Ateş, baş ağrısı, ense sertliği",
  quote: "“Başım çatlıyor, ışık gözümü acıtıyor… kusmam durmadı.”",
  vit: [118, "112/70", 97, 39.4], look: "ogrenci", ok: "yatis", k: "Enfeksiyon",
  story: "Barış, 19 yaşında, yurtta kalan bir üniversite öğrencisi. Dün akşam başlayan ateş, şiddetli baş ağrısı ve kusma var. Fotofobisi var, ense sertliği belirgin, Kernig pozitif. Bilinci açık ama uykuya meyilli. Fokal nörolojik bulgu yok, papil ödemi yok, nöbet geçirmemiş. Gövdede birkaç peteşi dikkat çekiyor.",
  abx: [
    ["Odayı karartıp ‘migren’ tanısıyla ağrı kesici ver, sabaha kadar uyut", "Sabah olduğunda peteşiler bacaklarına yayılmıştı. Ateş, ense sertliği ve peteşi migren değildir."],
    ["Önce yurt arkadaşlarının hepsine LP yap", "Yurt boşaldı. Profilaksi LP değil, yakın temaslılara tek doz antibiyotiktir."]
  ],
  steps: [
    { q: "Bu hastada doğru sıra?", o: ["Önce BT, sonra LP, en son antibiyotik", "Kan kültürü alıp deksametazon ve ampirik antibiyotiği geciktirmeden başlamak; kontrendikasyon yoksa LP", "LP sonucunu bekleyip antibiyotiği ona göre seçmek", "Yalnız antipiretik ve sıvı"], c: 1, f: "Bakteriyel menenjit şüphesinde antibiyotik hiçbir tetkik için geciktirilmez. Kan kültürü alınır, deksametazon ve seftriakson (± vankomisin) başlanır. Papil ödemi, fokal defisit, bilinç bozukluğu ya da nöbet yoksa LP öncesi BT gerekmez." },
    { q: "Peteşiyle birlikte menenjitte yakın temaslılar için ne yapılır?", o: ["Hiçbir şey", "Tek doz profilaksi (siprofloksasin ya da rifampisin/seftriakson)", "Hepsine LP", "Hepsine 10 gün antibiyotik"], c: 1, f: "Meningokok düşündüren tabloda yakın temaslılara (aynı odada kalanlar gibi) kemoprofilaksi verilir. Halk sağlığına bildirim yapılır." }
  ], ecgImg: null
},
{
  id: "x_sak", proc: "lp", csf: "kanli", age: 44, sex: "Kadın", cc: "Hayatının en şiddetli baş ağrısı",
  quote: "“Sanki biri ensemden balyozla vurdu… bir saniyede başladı.”",
  vit: [92, "168/96", 98, 36.8], look: "ofis", ok: "yatis", k: "Nöroloji",
  story: "Selin Hanım, 44 yaşında muhasebeci. Spor salonunda ağırlık kaldırırken ani başlayan, saniyeler içinde en şiddetine ulaşan bir baş ağrısı olmuş; bir kez kusmuş. Ensede hafif sertlik var, fokal defisit yok. Başlangıçtan 9 saat sonra çekilen beyin BT normal raporlandı. Klinik şüphe sürüyor.",
  abx: [
    ["BT normal, ‘egzersiz migreni’ deyip taburcu et", "Selin Hanım iki gün sonra daha ağır bir tabloyla geri geldi. İlk kanama çoğu zaman bir uyarı kanamasıdır."],
    ["Tansiyonu düşürmek için hastayı spor salonuna geri gönder", "Ağırlıklar yerinde kaldı; hasta ambulansla döndü."]
  ],
  steps: [
    { q: "6 saatten sonra çekilen BT normalse bir sonraki adım?", o: ["Taburcu", "Lomber ponksiyon: ksantokromi ve tüplerde eritrosit sayısı (ya da BT anjiyografi)", "EEG", "Yalnız MR ile kontrol bir hafta sonra"], c: 1, f: "Başlangıçtan 6 saat sonra BT’nin duyarlılığı azalır. Ani başlangıçlı en şiddetli baş ağrısında BT negatifse LP (başlangıçtan 12 saat sonra ksantokromi en güvenilirdir) ya da BT anjiyografi ile SAK dışlanır." },
    { q: "LP’de travmatik ponksiyonu SAK’tan ayıran bulgu?", o: ["Açılış basıncının düşük olması", "Tüpler boyunca eritrosit sayısının belirgin azalması; ksantokromi olmaması", "BOS glukozunun yüksek olması", "Lökosit olmaması"], c: 1, f: "Travmatik ponksiyonda kan tüpten tüpe hızla temizlenir ve ksantokromi yoktur. SAK’ta eritrosit sayısı tüpler boyunca benzer kalır; ksantokromi (bilirubin) saatler içinde oluşur." }
  ], ecgImg: null
},
{
  id: "x_hemotoraks", proc: "tube", age: 38, sex: "Erkek", cc: "Sağ göğse bıçak darbesi",
  quote: "“Kavga ayırmaya girdim, sağ yanıma bir şey battı… nefesim daralıyor.”",
  vit: [124, "96/60", 91, 36.4], look: "isci", ok: "yatis", k: "Travma",
  story: "Yavuz, 38 yaşında inşaat işçisi. Bir kahvehane kavgasını ayırırken sağ lateral göğsünden, 6. aralık orta aksiller hat düzeyinden bıçaklanmış. Yara 2 cm. Sağ tabanda solunum sesleri azalmış, perküsyonda matite var. E-FAST’te sağ hemitoraksta sıvı görülüyor, perikard normal. İki geniş damar yolu açıldı.",
  abx: [
    ["Bıçağın markasını sor, garantiden yararlansın", "Bıçak garanti dışıymış. Göğüs boşluğundaki kan da öyle."],
    ["Yaraya yara bandı yapıştırıp grafiyi yarına planla", "Bant kanı içeride tuttu, hasta ise dışarıda tutulamadı: tansiyon düştü."]
  ],
  steps: [
    { q: "Hemotoraksta göğüs tüpünden ne zaman acil torakotomi düşünülür?", o: ["İlk anda 1500 mL’den fazla kan ya da 2–4 saat boyunca saatte 200 mL’den fazla süren drenaj", "Herhangi bir miktarda kan gelince", "Tüp takıldıktan 3 gün sonra", "Asla"], c: 0, f: "Masif hemotoraks ölçütleri: tüp takılınca hemen 1500 mL’den fazla kan ya da süren saatte 200 mL üzeri drenaj, ya da hemodinamik instabilite. Bu durumda cerrahi eksplorasyon (torakotomi) gerekir." },
    { q: "Tüp torakostomide hangi kaburga kenarı kullanılır?", o: ["Alttaki kaburganın üst kenarı", "Üstteki kaburganın alt kenarı", "Kaburganın tam ortası", "Fark etmez"], c: 0, f: "İnterkostal damar-sinir paketi kaburganın alt kenarında seyreder. Giriş, alttaki kaburganın üst kenarından yapılır." }
  ], ecgImg: null
},
{
  id: "x_ektopik", proc: "usg", age: 27, sex: "Kadın", cc: "Alt karın ağrısı, baş dönmesi",
  quote: "“Adetim iki hafta gecikti, bugün kasığıma bıçak gibi saplandı, ayağa kalkınca bayılacak gibi oldum.”",
  vit: [122, "88/54", 98, 36.5], look: "ofis", ok: "yatis", k: "Jinekoloji ve Obstetri",
  story: "Duygu Hanım, 27 yaşında. Son adet tarihi 7 hafta önce. Sabah başlayan sol alt kadran ağrısı ve bir kez senkop olmuş. Sağ omzunda da ağrı var. Karında yaygın hassasiyet ve defans var. İdrarda β-hCG pozitif. Taşikardik, tansiyonu düşük. Yatak başı FAST yapılacak.",
  abx: [
    ["“Gaz sancısı” deyip ayran öner", "Ayran gelmeden hasta sedyede bayıldı. Gebelik testi pozitif kadında karın ağrısı ve şok ektopik rüptürdür, aksi kanıtlanana kadar."],
    ["Bebek odası rengi konusunda tavsiye ver", "Duygu Hanım gülümsemeye çalıştı, sonra rengi soldu. Önce damar yolu, sonra her şey."]
  ],
  steps: [
    { q: "Hipotansif, β-hCG pozitif ve FAST’te Morison’da sıvı olan hastada yaklaşım?", o: ["Serum β-hCG takibi için 48 saat sonra kontrol", "Rüptüre ektopik gebelik: sıvı/kan resüsitasyonu ve acil jinekolojik cerrahi", "Metotreksat ile medikal tedavi", "Transvajinal USG için sabah radyolojiye randevu"], c: 1, f: "Hemodinamik instabilite ve serbest intraperitoneal sıvı rüptüre ektopik gebeliği düşündürür. Kan ürünleriyle resüsitasyon yapılır ve hasta vakit kaybetmeden ameliyathaneye alınır. Metotreksat yalnız stabil, rüptüre olmamış seçilmiş olgularda uygundur." },
    { q: "Rh negatif ise ne eklenir?", o: ["Anti-D immünglobulin", "Folik asit", "Aspirin", "Hiçbir şey"], c: 0, f: "Rh(D) negatif kadında ektopik gebelikte alloimmünizasyonu önlemek için anti-D immünglobulin verilir." }
  ], ecgImg: null
},
{
  id: "x_apandisit_cocuk", proc: "appy", age: 14, sex: "Kadın", cc: "Göbek çevresinden sağ alta göçen ağrı",
  quote: "“Sabah göbeğim ağrıyordu, şimdi sağ altım… yürürken daha kötü.”",
  vit: [104, "112/68", 99, 38.1], look: "cocuk", ok: "yatis", k: "GİS ve Cerrahi",
  story: "Zeynep, 14 yaşında. Dün gece göbek çevresinde başlayan ağrı sabah sağ alt kadrana yerleşmiş; iştahsız, bir kez kusmuş. McBurney noktasında hassasiyet, rebound ve Rovsing pozitif. Lökosit 15.800, CRP yüksek. β-hCG negatif. USG’de 8 mm çaplı, basıyla kapanmayan, çevresi ödemli apendiks.",
  abx: [
    ["“Büyüme ağrısı” deyip boy ölç", "Zeynep bir santim uzamadı; apendiks ise beş milimetre şişti."],
    ["Karına ısıtıcı yastık koyup eve gönder", "Yastık ağrıyı biraz azalttı, perforasyonu hiç azaltmadı."]
  ],
  steps: [
    { q: "Pediatrik apandisit şüphesinde ilk görüntüleme?", o: ["Hemen karın BT", "Ultrasonografi (radyasyon yok); gerekirse MR", "Ayakta direkt karın grafisi", "Görüntüleme gerekmez"], c: 1, f: "Çocukta radyasyondan kaçınmak için ilk tercih USG’dir. Tanı belirsiz kalırsa MR ya da düşük dozlu BT düşünülür. Kız hastada gebelik ve over torsiyonu da dışlanmalıdır." },
    { q: "Ameliyat öncesi antibiyotik?", o: ["Gerekmez", "Cerrahi öncesi tek doz geniş spektrumlu profilaksi (ör. sefazolin + metronidazol)", "Yalnız oral amoksisilin", "Ameliyattan bir hafta sonra"], c: 1, f: "Akut apandisitte ameliyat öncesi IV antibiyotik yara enfeksiyonu ve apse riskini azaltır. Komplike (perfore) olgularda tedavi ameliyat sonrasında sürdürülür." }
  ], ecgImg: null
},
{
  id: "x_co", age: 36, sex: "Kadın", cc: "Ailece baş ağrısı ve bulantı",
  quote: "“Kombi bozuktu, sobayı yaktık… sabah hepimiz başımız zonklayarak uyandık.”",
  vit: [102, "118/72", 99, 36.8], look: "ofis", ok: "yatis", k: "Toksikoloji",
  story: "Aynur Hanım, 36 yaşında, eşi ve iki çocuğuyla getirildi. Gece kapalı odada kömür sobası yanmış. Hepsinde baş ağrısı, bulantı ve halsizlik var; küçük çocuk uykuya meyilli. Pulse oksimetre %99 gösteriyor. Venöz kan gazında karboksihemoglobin %24. Nörolojik muayene: hafif konfüzyon, ataksi yok.",
  abx: [
    ["Saturasyon %99, ‘grip salgını’ deyip ailece taburcu et", "Aile eve döndü, soba yine yandı. Pulse oksimetre CO’yu oksijenden ayıramaz."],
    ["Odaya mis kokulu mum yakmalarını öner", "Mum karbonmonoksiti azaltmadı, kokusu güzeldi ama."]
  ],
  steps: [
    { q: "Pulse oksimetre neden yanıltıcı?", o: ["Cihaz bozuk", "Standart oksimetre karboksihemoglobini oksihemoglobin gibi okur; COHb kan gazı/CO-oksimetriyle ölçülür", "Hasta hipotermik", "Oje sürülü"], c: 1, f: "Karboksihemoglobin, standart iki dalga boylu oksimetride oksihemoglobin gibi algılanır ve saturasyon yanıltıcı biçimde normal görünür. Tanı CO-oksimetri ile konur." },
    { q: "İlk tedavi ve hiperbarik oksijen endikasyonu?", o: ["Oda havası yeterli", "Rezervuarlı maskeyle %100 O₂; bilinç değişikliği, senkop, gebelik, COHb >%25 ya da iskemi bulgularında hiperbarik oksijen değerlendirilir", "Yalnız ağrı kesici", "Metilen mavisi"], c: 1, f: "%100 oksijen CO yarı ömrünü yaklaşık 5 saatten 60–90 dakikaya indirir. Nörolojik bulgu, senkop, gebelik, yüksek COHb ya da kardiyak iskemide hiperbarik oksijen için merkezle görüşülür. Tüm aile değerlendirilir; kaynak giderilmeden eve gönderilmez." }
  ], ecgImg: null
},
{
  id: "x_anafilaksi", age: 24, sex: "Kadın", cc: "Fıstıklı tatlı sonrası yüzde şişlik, nefes darlığı",
  quote: "“Boğazım kapanıyor gibi… her yerim kaşınıyor…”",
  vit: [132, "82/48", 90, 36.9], look: "ogrenci", ok: "yatis", k: "Psikiyatri ve Çevresel",
  story: "Melis, 24 yaşında. Bir doğum gününde fıstıklı baklava yedikten 10 dakika sonra yaygın ürtiker, dudak ve dilde şişlik, ses kısıklığı ve hırıltı başlamış. Hipotansif ve taşikardik. Bilinen fıstık alerjisi var ama adrenalin oto-enjektörünü evde unutmuş.",
  abx: [
    ["Antihistaminik ver, etkisini yarım saat bekle", "Yarım saat dolmadan ses tamamen kısıldı. Anafilakside ilk ve tek hayati ilaç adrenalindir."],
    ["Baklavanın tarifini isteyip fıstığı çıkararak yeniden yap", "Tarif çok güzeldi ama hasta onu dinleyecek durumda değildi."]
  ],
  steps: [
    { q: "İlk ilaç, doz ve yol?", o: ["IV 1 mg adrenalin bolus", "IM adrenalin 0,5 mg (1 mg/mL), uyluk dış yan yüz; 5 dk’da bir tekrarlanabilir", "Oral setirizin", "IV metilprednizolon"], c: 1, f: "Anafilakside ilk tedavi uyluk dış yan yüzüne IM adrenalindir (0,01 mg/kg, erişkinde en fazla 0,5 mg). Yanıt yoksa 5 dakikada bir tekrarlanır. IV bolus 1 mg yalnız kardiyak arrestte kullanılır." },
    { q: "İki doz IM adrenaline ve sıvıya rağmen hipotansiyon sürüyor. Sonraki adım?", o: ["Taburcu", "Dirençli anafilaksi: IV adrenalin infüzyonu, yoğun bakım; beta bloker kullanıyorsa glukagon", "Yalnız antihistaminik tekrar", "Kortikosteroid ve bekleme"], c: 1, f: "İki doz IM adrenaline ve sıvı yüklemesine yanıt vermeyen tabloda titre edilen IV adrenalin infüzyonu başlanır. Beta bloker kullanan hastada glukagon eklenebilir. Bifazik reaksiyon için gözlem gerekir; taburculukta iki oto-enjektör reçete edilir." }
  ], ecgImg: null
},
{
  id: "x_diseksiyon", age: 58, sex: "Erkek", cc: "Sırtına vuran yırtılır tarzda göğüs ağrısı",
  quote: "“Göğsümden sırtıma doğru biri bıçakla yırtıyor gibi… bir anda başladı.”",
  vit: [104, "186/102 (sağ) · 148/88 (sol)", 96, 36.6], look: "terli", ok: "sevk", k: "Kardiyoloji",
  story: "Hayri Bey, 58 yaşında, tedavisiz hipertansiyonu var. Ağır kaldırırken ani başlayan, şiddetli, göğüsten sırta yayılan yırtılma tarzı ağrı. Kollar arasında 38 mmHg sistolik fark var. Diyastolik üfürüm duyuluyor. EKG’de sol ventrikül hipertrofisi, ST elevasyonu yok. Akciğer grafisinde mediasten genişlemiş.",
  abx: [
    ["Akut koroner sendrom deyip hemen tam doz heparin ve tiklagrelor yükle", "Antikoagülan, yırtılan aortu durdurmaz; tam tersine kanamayı hızlandırır. Önce diseksiyonu dışla."],
    ["Ağrının psikolojik olduğunu söyleyip sakinleştirici ver", "Hasta sakinleşti; mediasten sakinleşmedi."]
  ],
  steps: [
    { q: "Tanı için en uygun tetkik?", o: ["Efor testi", "Kontrastlı BT anjiyografi (instabilse yatak başı TEE)", "Yalnız troponin takibi", "D-dimer normalse görüntüleme gerekmez"], c: 1, f: "Aort diseksiyonu şüphesinde BT anjiyografi altın standart yöntemdir. İnstabil hastada TEE kullanılır. Yatak başı ekoda perikardiyal sıvı ve aort kökü genişlemesi aranır." },
    { q: "Kesin tanıdan önce hedef kan basıncı ve nabız tedavisi?", o: ["Önce vazodilatör (nitroprusid)", "Önce IV beta bloker (esmolol/labetalol): nabız <60, sistolik 100–120 mmHg; gerekirse ardından vazodilatör", "Sıvı yüklemesi", "Tedavi gerekmez"], c: 1, f: "Önce IV beta blokerle nabız ve aortik duvar stresi (dP/dt) düşürülür. Vazodilatör tek başına refleks taşikardi yapar, bu yüzden beta blokerden sonra eklenir. Tip A diseksiyon acil kalp-damar cerrahisi gerektirir." }
  ], ecgImg: null
},
{
  id: "x_hiperk", age: 71, sex: "Erkek", cc: "Halsizlik, bacaklarda güçsüzlük",
  quote: "“Diyalize iki seans gidemedim, kar yağdı, yol kapandı… bacaklarım tutmuyor.”",
  vit: [44, "104/66", 95, 36.4], look: "yasli", ok: "yatis", k: "Metabolik ve Endokrin",
  story: "Şükrü Amca, 71 yaşında, son dönem böbrek yetmezliği nedeniyle haftada üç gün hemodiyalize giriyor. Hava koşulları yüzünden iki seansı kaçırmış. Belirgin kas güçsüzlüğü var. Monitörde bradikardi, sivri T dalgaları ve genişlemiş QRS görülüyor. Potasyum 7,8 mmol/L.",
  abx: [
    ["Muz yedirip ‘potasyumu dengele’", "Muz potasyum içerir. QRS daha da genişledi."],
    ["Diyaliz ünitesine sabah için randevu bırak ve evine gönder", "Sabah olmadan kalp ritmi sinüs değil sinüzoidal oldu."]
  ],
  steps: [
    { q: "QRS genişlemesi olan hiperkalemide ilk ilaç ve amacı?", o: ["Furosemid: potasyumu atmak", "IV kalsiyum (glukonat ya da klorür): miyokard membranını stabilize etmek", "Oral sodyum polistiren sülfonat", "Sodyum bikarbonat tek başına"], c: 1, f: "EKG değişikliği olan hiperkalemide ilk adım IV kalsiyumdur. Potasyumu düşürmez ama dakikalar içinde membranı stabilize eder ve gerekirse tekrarlanır." },
    { q: "Potasyumu hücre içine almak ve kesin tedavi?", o: ["İnsülin + dekstroz ve inhale salbutamol; kesin tedavi acil hemodiyaliz", "Yalnız sıvı", "Yalnız kalsiyum tekrarı", "Diyetle kısıtlama"], c: 0, f: "Kısa etkili insülin (dekstrozla birlikte) ve beta-2 agonist potasyumu geçici olarak hücre içine alır. Diyaliz hastasında vücuttan atmanın kesin yolu acil hemodiyalizdir." }
  ], ecgImg: null
},
{
  id: "x_intub_sepsis", proc: "intub", age: 68, sex: "Kadın", cc: "Pnömoni, septik şok, solunum yetmezliği",
  quote: "“Üç gündür öksürüyordu, bugün nefesi kesildi, konuşamıyor artık…” (kızı)",
  vit: [124, "84/50", 86, 39.1], look: "yasli", ok: "yatis", k: "Solunum",
  story: "Nadide Hanım, 68 yaşında, diyabetik. Sağ alt lobda konsolidasyon var. Rezervuarlı maskeyle SpO₂ %86, solunum sayısı 36, yardımcı solunum kaslarını kullanıyor ve uykuya meyilli. İki litre kristaloide rağmen tansiyonu 84/50; noradrenalin başlandı. Laktat 5,1. Hızlı ardışık entübasyon kararı verildi. Şant nedeniyle preoksijenasyon zor, hipotansiyon nedeniyle ilaç seçimi kritik.",
  abx: [
    ["Entübasyondan önce hastaya “derin nefes al, geçecek” de", "Nadide Hanım derin nefes almaya çalıştı. SpO₂ bu çabadan etkilenmedi, solunum kasları yoruldu."],
    ["Hipotansiyonu düzeltmek için tam doz propofol ver, “uyuyunca tansiyon toparlar” de", "Uyudu, ama tansiyon toparlanmadı: 52/30. Propofol vazodilatasyon ve miyokard depresyonu yapar."]
  ],
  steps: [
    { q: "Şoktaki hastada RSI için en uygun indüksiyon ajanı?", o: ["Propofol 2 mg/kg", "Ketamin 1–2 mg/kg (ya da azaltılmış dozda etomidat)", "Midazolam 0,3 mg/kg", "İndüksiyon ajanı vermeden yalnız kas gevşetici"], c: 1, f: "Ketamin sempatomimetik etkisiyle hemodinamiyi korur; şokta dozu azaltılır. Etomidat da hemodinamik açıdan nötrdür. Propofol ve yüksek doz benzodiazepin hipotansiyonu derinleştirir. Uyanık hastaya yalnız paralitik vermek kabul edilemez." },
    { q: "Şantlı hipoksemik hastada preoksijenasyonu en iyi ne iyileştirir?", o: ["Oda havasında beklemek", "PEEP’li balon-maske ya da NIV ile 3 dakika, apneik oksijenasyon için nazal kanül 15 L/dk", "Yalnız nazal kanül 2 L/dk", "Preoksijenasyon şantta işe yaramaz, atlanır"], c: 1, f: "Şantta rezervuarlı maske yetersiz kalır; PEEP alveolleri açarak oksijen rezervini artırır. Apnede yüksek akımlı nazal kanül desatürasyonu geciktirir. Kardiyovasküler kollapsa hazırlıklı olunur (vazopresör hazır)." }
  ], ecgImg: null
},
{
  id: "x_intub_kafa", proc: "intub", age: 24, sex: "Erkek", cc: "Motosiklet kazası, kafa travması, GKS 7",
  quote: "“Kask kafasından çıkmış, yolda yatıyordu; ağzından kan geliyordu.” (112 ekibi)",
  vit: [112, "148/90", 92, 36.4], look: "ogrenci", ok: "yatis", k: "Travma",
  story: "Barış, 24 yaşında kurye. Kafa travması var; GKS 7 (G1 V2 M4). Burun ve ağızda kanlı sekresyon var, horlama tarzı soluyor. Servikal boyunluk takılı; omurga hasarı dışlanmadı. Pupiller izokorik. Havayolunu korumak, hipoksi ve hipotansiyondan kaçınmak (ikincil beyin hasarı) için entübasyon yapılacak.",
  abx: [
    ["Boyunluğu çıkarıp başı iyice geriye at, “glottis böyle daha iyi görünür” de", "Glottis gerçekten daha iyi göründü. Omurilik ise bu açıdan hoşlanmadı."],
    ["Kanı aspire etmeden kör tüp it, “nasılsa bir yere girer” de", "Girdi: özofagusa. Kapnografi düz çizgi çizdi, SpO₂ de ona uydu."]
  ],
  steps: [
    { q: "Servikal yaralanma şüphesinde laringoskopi nasıl yapılır?", o: ["Boyunluk takılıyken ağız açılmadan", "Boyunluğun önü açılır, asistan manuel hat stabilizasyonu (MILS) uygular; baş nötral, buji/video laringoskop hazır", "Baş tam ekstansiyonda", "Entübasyon yerine her zaman krikotirotomi"], c: 1, f: "MILS servikal omurgayı nötral tutar ama glottis görüşünü bozar (Cormack-Lehane derecesi kötüleşir). Bu yüzden buji ve mümkünse video laringoskop ilk denemeden hazır olmalıdır. Kanlı havayolunda geniş uçlu aspirasyon şarttır." },
    { q: "Ağır kafa travmasında entübasyon sonrası hedefler?", o: ["Hiperventilasyonla PaCO₂ 25 mmHg", "SpO₂ ≥ %94, sistolik ≥ 100–110 mmHg, normokapni (PaCO₂ 35–40 mmHg), baş 30° yukarı", "Sıvı kısıtlaması ve hipotansiyon", "Yalnız sedasyonsuz izlem"], c: 1, f: "Tek bir hipoksi ya da hipotansiyon atağı bile mortaliteyi belirgin artırır. Profilaktik hiperventilasyon serebral iskemi yapar; yalnız herniasyon bulgusunda kısa süreli köprü olarak kullanılır." }
  ], ecgImg: null
},
{
  id: "x_intub_obez", proc: "intub", age: 52, sex: "Erkek", cc: "Diyaliz hastası, akciğer ödemi, bilinç bulanık",
  quote: "“Bu hafta iki seansı kaçırdı, dün gece oturarak uyudu, şimdi bize cevap vermiyor.” (eşi)",
  vit: [104, "196/112", 84, 36.6], look: "yasli", ok: "yatis", k: "Metabolik ve Endokrin",
  story: "Hayri Bey, 52 yaşında, 132 kg, obez, son dönem böbrek yetmezliği nedeniyle hemodiyalize giriyor. İki seansı kaçırmış. Yaygın raller var, akciğer ödemi tablosu. NIV’yi tolere edemedi, bilinci bulanıklaştı. Potasyum 6,9 mmol/L, EKG’de sivri T dalgaları. Kısa, kalın boyun; çene–tiroid mesafesi kısa. Obezite, şant ve hiperkalemi bir arada.",
  abx: [
    ["Hastayı düz yatırıp başına ince bir yastık koy, “her hasta aynıdır” de", "Kulak sternal çentiğin çok altında kaldı; glottis görüşü Cormack-Lehane IV. Obez hasta rampa ister."],
    ["Süksinilkolin ver, “en hızlı o çalışır” de", "Gerçekten hızlı çalıştı: önce fasikülasyon, sonra geniş QRS. Hiperkalemide süksinilkolin potasyumu daha da yükseltir."]
  ],
  steps: [
    { q: "Obez hastada laringoskopi pozisyonu ve oksijenasyon?", o: ["Tam düz sırtüstü", "Rampa pozisyonu (kulak yolu sternal çentik hizasında), 20–30° baş yukarı, PEEP’li preoksijenasyon ve apneik nazal kanül", "Trendelenburg", "Yan yatış"], c: 1, f: "Obezde fonksiyonel rezidüel kapasite azaldığı için güvenli apne süresi kısadır, desatürasyon dakikalar değil saniyeler içinde gelir. Rampa ve baş yukarı pozisyon hem glottis görüşünü hem oksijen rezervini iyileştirir." },
    { q: "Potasyum 6,9 olan bu hastada kas gevşetici?", o: ["Süksinilkolin 1,5 mg/kg", "Roküronyum 1,2 mg/kg (gerekirse sugammadeks ile geri döndürülür)", "Kas gevşetici gerekmez", "Vekuronyum 0,01 mg/kg"], c: 1, f: "Süksinilkolin serum potasyumunu yaklaşık 0,5 mmol/L artırır; hiperkalemide aritmi ve arreste yol açabilir. RSI dozunda roküronyum güvenli alternatiftir. Entübasyondan sonra kesin tedavi acil hemodiyalizdir." }
  ], ecgImg: null
},
{
  id: "x_efast_pnx", proc: "efast", ptx: -1, fluid: false, age: 33, sex: "Erkek", cc: "İskeleden düşme, sağ göğüs ağrısı",
  quote: "“Dört metreden düştüm, sağ tarafımın üstüne… nefes alınca bıçak gibi saplanıyor.”",
  vit: [118, "112/72", 90, 36.6], look: "isci", ok: "yatis", k: "Travma",
  story: "Mesut Usta, 33 yaşında boya ustası. İskeleden sağ yanının üzerine düşmüş. Sağ hemitoraksta hassasiyet ve krepitasyon var, solunum sesi hafif azalmış ama trakea orta hatta. Tansiyonu korunuyor. Grafi beklenirken yatak başı genişletilmiş FAST (eFAST) yapılacak: karında serbest sıvı ve iki tarafta plevral kayma değerlendirilecek.",
  abx: [
    ["Grafi gelene kadar “akciğer kendiliğinden yapışır” deyip çay söyle", "Çay geldi, akciğer yapışmadı. Pnömotoraks büyüdü, SpO₂ çaydan önce soğudu."],
    ["Ağrı kesici verip hastayı yürüyerek tomografiye yolla", "Tomografi masasına kadar yürüdü, masada nefesi tıkandı. Travmalı hasta yürüyerek değil, sedyeyle gider."]
  ],
  steps: [
    { q: "USG’de pnömotoraksı düşündüren bulgu hangisi?", o: ["B çizgilerinin varlığı", "Plevral kaymanın olmaması, yalnız A çizgileri; M-modda “barkod” ve akciğer noktası (kesin tanı)", "Plevral efüzyon", "Diyafram hareketinin artması"], c: 1, f: "Plevral kayma ya da B çizgisi görülmesi o noktada pnömotoraksı dışlar. Kaymanın olmaması tek başına özgül değildir (entübasyon, bül, yapışıklık). Akciğer noktası, kayan ve kaymayan plevranın buluştuğu yerdir ve pnömotoraks için %100’e yakın özgüllüğe sahiptir." },
    { q: "Hemodinamisi stabil travmatik pnömotoraksta yaklaşım?", o: ["Hiçbir şey yapma", "Göğüs tüpü (pozitif basınçlı ventilasyon ya da sevk gerekecekse mutlaka), oksijen ve analjezi", "İğne dekompresyonu yeterlidir", "Yalnız antibiyotik"], c: 1, f: "Travmatik pnömotoraks genellikle tüp torakostomiyle tedavi edilir. Küçük, okült pnömotorakslar seçilmiş stabil hastalarda izlenebilir; ancak entübasyon ya da hava yolu nakli planlanıyorsa tüp takılır. İğne dekompresyonu yalnız tansiyon pnömotoraksta geçici köprüdür." }
  ], ecgImg: null
},
{
  id: "x_aaa", proc: "aorta", aaa: true, age: 74, sex: "Erkek", cc: "Ani bel ağrısı, bayılma",
  quote: "“Belimden kasığıma bir yırtılma gibi ağrı girdi, sonra gözüm karardı.”",
  vit: [116, "86/52", 96, 36.3], look: "yasli", ok: "yatis", k: "Kardiyoloji",
  story: "Cemal Amca, 74 yaşında, 50 paket-yıl sigara içmiş, hipertansif. Bir saat önce başlayan, sol yan ve bele yayılan şiddetli ağrı ve bir kez senkop var. Göbek çevresinde pulsatil kitle ele geliyor. Femoral nabızları zayıf. Önceki tetkiklerinde “böbrek taşı” denmiş. Yatak başı aort USG yapılacak.",
  abx: [
    ["“Böbrek taşı” deyip idrar söktürücü ver, bol su içir", "Cemal Amca su içti. Aort ise taş değil, yırtığını büyüttü."],
    ["Hemen kontrastlı BT için 40 dakikalık sıraya yaz, ağrı kesici ver", "Sıra gelmeden tansiyon 60’a düştü. İnstabil rüptüre AAA’da tanı yatak başı USG’dir, yeri ameliyathanedir."]
  ],
  steps: [
    { q: "Hipotansif, pulsatil kitleli ve USG’de aortu 6 cm olan hastada doğru yaklaşım?", o: ["BT anjiyo tamamlanmadan cerrahiye haber verilmez", "Damar cerrahisini hemen çağır, doğrudan ameliyathane/EVAR; masif transfüzyon, permisif hipotansiyon (sistolik ~70–90, bilinç korunuyorsa)", "Agresif kristaloidle tansiyonu 140’a çıkar", "Antikoagülan başla"], c: 1, f: "Klasik üçlü: ağrı, hipotansiyon ve pulsatil kitle. Yatak başı USG’de aortun 3 cm’den geniş olması yeterlidir. Agresif sıvı yüklemesi pıhtıyı yerinden oynatıp kanamayı artırabilir. Kan ürünleriyle düşük normal tansiyon hedeflenir." },
    { q: "USG’de abdominal aort çapı nasıl ölçülür, anevrizma sınırı nedir?", o: ["İç lümen, yanlamasına; 5 cm", "Dış duvardan dış duvara, transvers kesitte ön-arka; ≥ 3 cm anevrizma", "Yalnız longitudinal kesitte trombüs dahil edilmez", "Çap ölçülmez, yalnız akım bakılır"], c: 1, f: "Aort transvers kesitte omurga gövdesinin önünde yuvarlak bir yapı olarak izlenir; çap dış duvardan dış duvara ölçülür. Duvardaki trombüs ölçüme dahildir: yalnız lümeni ölçmek anevrizmayı gözden kaçırır. Proksimal, orta ve distal seviyeler ile bifurkasyon değerlendirilir." }
  ], ecgImg: null
},
{
  id: "x_kolesistit", proc: "gb", gb: "kolesistit", age: 46, sex: "Kadın", cc: "Sağ üst karın ağrısı, ateş",
  quote: "“Düğün yemeğinden sonra başladı, sağ kaburgamın altında; bu sefer geçmedi, titriyorum.”",
  vit: [104, "128/80", 98, 38.4], look: "ofis", ok: "yatis", k: "GİS ve Cerrahi",
  story: "Sevgi Hanım, 46 yaşında. Daha önce yağlı yemekten sonra kısa süren sancıları olmuş. Bu kez ağrı 18 saattir sürüyor, sağ omzuna yayılıyor, bir kez kusmuş. Murphy bulgusu pozitif. Lökosit 14.200, CRP yüksek, bilirubin normal. Yatak başı safra kesesi USG yapılacak.",
  abx: [
    ["“Gaz yapmıştır” deyip soda ve limon öner", "Soda köpürdü, safra kesesi de. Ateş 39’a çıktı."],
    ["Ağrı kesiciyle taburcu et, “bir dahaki düğünde az ye” de", "Bir sonraki düğün beklenmedi: hasta iki gün sonra sarılık ve ateşle geri geldi."]
  ],
  steps: [
    { q: "Akut kolesistiti destekleyen USG bulguları?", o: ["Yalnız taş görülmesi yeterlidir", "Taş (gölge yapan, hareketli) + duvar kalınlığı > 3 mm + perikolesistik sıvı + sonografik Murphy", "Safra kesesinin küçük ve kontrakte olması", "Koledok çapının 4 mm olması"], c: 1, f: "Taş ve sonografik Murphy birlikteliği akut kolesistit için yüksek pozitif prediktif değere sahiptir. Duvar kalınlaşması (> 3 mm) ve perikolesistik sıvı destekler. Taş tek başına semptomatik ya da asemptomatik kolelitiazis de olabilir. Koledok genişlemesi (> 6 mm) koledok taşı ve kolanjiti düşündürür." },
    { q: "Tedavi?", o: ["Yalnız oral analjezik", "IV sıvı, analjezi, antibiyotik; erken (ilk 72 saat, tercihen aynı yatışta) laparoskopik kolesistektomi", "6 hafta antibiyotik, sonra karar", "ERCP ilk tercihtir"], c: 1, f: "Erken laparoskopik kolesistektomi gecikmiş cerrahiye göre daha kısa yatış ve daha az tekrar atakla ilişkilidir. Cerrahi için çok yüksek riskli hastada perkütan kolesistostomi bir seçenektir. ERCP koledok taşı ya da kolanjit varlığında endikedir." }
  ], ecgImg: null
},
{
  id: "x_cvvhd", proc: "hd", dial: true, kg: 78, cvcPref: ["ij", "fem"], age: 61, sex: "Erkek", cc: "Anürik akut böbrek hasarı, hiperkalemi, şok",
  quote: "“Üç gündür hiç idrara çıkmadı, bugün de nefesi daraldı, bayılacak gibi oldu.” (oğlu)",
  vit: [118, "86/52", 91, 37.2], look: "yasli", ok: "yatis", k: "Metabolik ve Endokrin",
  story: "Remzi Bey, 61 yaşında. Kolanjit sonrası septik şok gelişmiş; üç gündür anürik. Potasyum 7,1 mmol/L, pH 7,08, bikarbonat 9, üre 240 mg/dL. Akciğerlerde raller var. Noradrenalin altında tansiyon 86/52. Kalsiyum, insülin-dekstroz ve salbutamol verildi, ama potasyum tekrar yükseliyor. Hemodinamisi aralıklı hemodiyalizi kaldırmaz: sürekli renal replasman (CVVHD) kararı verildi. Diyaliz kateterini sen takacaksın, hattı hemşire Ece hazırlayacak.",
  abx: [
    ["Hastaya bol su içir, “böbrekler yıkanır” de", "Remzi Bey anürik: içtiği su akciğerlere gitti. SpO₂ %84’e düştü."],
    ["Diyalizi yarına bırak, “nefroloji sabah bakar” de", "Gece yarısı monitörde sinüs dalgası belirdi. Potasyum 8,2."]
  ],
  steps: [
    { q: "Bu hastada acil diyaliz endikasyonu hangisidir?", o: ["Kreatininin 2 mg/dL olması", "Tedaviye dirençli hiperkalemi, ağır metabolik asidoz ve diüretiğe yanıtsız sıvı yükü (AEIOU)", "Yalnız üre yüksekliği, belirti yok", "Hasta istediği için"], c: 1, f: "Acil diyaliz endikasyonları AEIOU ile hatırlanır: Asidoz (dirençli, pH < 7,1), Elektrolit (dirençli hiperkalemi), Intoksikasyon (diyalizle atılan toksin: lityum, metanol, salisilat), Overload (diüretiğe yanıtsız sıvı yükü), Üremi (perikardit, ensefalopati, kanama)." },
    { q: "Neden aralıklı hemodiyaliz yerine CVVHD?", o: ["CVVHD daha hızlı potasyum düşürür", "Hemodinamisi bozuk (vazopresör altında) hastada sürekli yavaş yöntem, sıvı ve solüt değişimini 24 saate yayarak hipotansiyonu azaltır", "CVVHD kateter gerektirmez", "Aralıklı diyaliz yoğun bakımda yapılamaz"], c: 1, f: "Sürekli renal replasman tedavisi (CRRT) vazopresör alan, hemodinamisi bozuk hastalarda tercih edilir. Potasyumu aralıklı diyaliz kadar hızlı düşürmez, ama hemodinamiyi daha iyi korur ve sıvı dengesini saat saat ayarlamaya izin verir." },
    { q: "Diyaliz kateteri için ilk tercih yer?", o: ["Sol subklavyen ven", "Sağ internal juguler ven (USG eşliğinde); ikinci seçenek femoral ven", "Sağ antekübital ven", "Femoral arter"], c: 1, f: "Sağ internal juguler ven, kavaya düz yol sağladığı için diyaliz kateterinde en iyi akımı ve en düşük disfonksiyonu verir. Subklavyen ven darlık yapar ve ileride aynı kolda AV fistül açılmasını engeller; diyaliz kateterinde kaçınılır. Femoral ven ikinci seçenektir." }
  ], ecgImg: null
},
{
  id: "x_cvc_sepsis", proc: "cvc", cvcPref: ["ij", "fem"], age: 72, sex: "Kadın", cc: "Ürosepsis, septik şok, periferik damar yolu yok",
  quote: "“Damarları hep zor bulunur, hemşireler üç kere denedi.” (gelini)",
  vit: [126, "78/44", 93, 38.9], look: "yasli", ok: "yatis", k: "Metabolik ve Endokrin",
  story: "Saadet Hanım, 72 yaşında. Ürosepsis tablosu var: ateş, konfüzyon, laktat 4,6. 30 mL/kg kristaloide rağmen ortalama arter basıncı 55. Noradrenalin periferden başlandı, ama damar yolu zayıf ve infiltrasyon riski yüksek. Santral venöz kateter takacaksın.",
  abx: [
    ["Noradrenalini kas içine yap, “nasılsa emilir” de", "Kas içi noradrenalin emilmedi, yalnız uyluğu soluklaştırdı. Tansiyon değişmedi."],
    ["Kateteri USG’siz, “kulağımın dibinden bilirim” diyerek tak", "Üç denemede iki kez karotis delindi. Boyunda hematom büyüyor."]
  ],
  steps: [
    { q: "Septik şokta ilk vazopresör ve hedef?", o: ["Dopamin, sistolik 140", "Noradrenalin; ortalama arter basıncı ≥ 65 mmHg", "Adrenalin, nabız 120", "Vazopresin tek başına"], c: 1, f: "Noradrenalin ilk tercihtir; hedef ortalama arter basıncı en az 65 mmHg. Kısa süre ve büyük bir damar yolundan periferik noradrenalin başlanabilir, uzun süre ya da yüksek dozda santral kateter gerekir. İkinci ajan olarak vazopresin eklenir." },
    { q: "Kateterle ilişkili kan dolaşımı enfeksiyonunu en çok azaltan önlem paketi?", o: ["Profilaktik antibiyotik", "El hijyeni, maksimal steril bariyer, klorheksidin, femoralden kaçınma ve gereksiz kateteri hemen çıkarma", "Kateteri haftada bir değiştirmek", "Kateterin ucunu antibiyotikli merhemle kaplamak"], c: 1, f: "Santral kateter paketi: el hijyeni, maksimal steril bariyer (bone, maske, steril önlük, eldiven, tam boy örtü), klorheksidin ile antisepsi, mümkünse femoral yerden kaçınma ve her gün gereksinimin gözden geçirilmesi. Rutin kateter değişimi ve profilaktik antibiyotik önerilmez." }
  ], ecgImg: null
},
{
  id: "x_cvc_femoral", proc: "cvc", cvcPref: ["fem", "ij"], age: 58, sex: "Erkek", cc: "Varis kanaması, hemorajik şok, KPR sonrası",
  quote: "“Kovayla kan kustu, ambulansta kalbi bir kere durdu.” (112 ekibi)",
  vit: [138, "72/40", 90, 35.8], look: "isci", ok: "yatis", k: "GİS ve Cerrahi",
  story: "Nevzat Bey, 58 yaşında, alkolik karaciğer sirozu var. Masif hematemez ve ambulansta kısa süreli kardiyak arrest geçirmiş, 4 dakika KPR ile dolaşım geri gelmiş. INR 2,9, trombosit 48 bin. Havayolu ekibi baş ucunda entübasyona hazırlanıyor, göğüste kompresyon riski hâlâ var. Hızlı ve kalın bir santral yol gerekiyor.",
  abx: [
    ["Boyundan subklavyene gir, “en hızlısı bu” de", "Subklavyen arter delindi. Koagülopatik hastada bu bölgeye bası yapılamıyor; hemotoraks gelişti."],
    ["Kan ürünlerini bekletip yalnız serum ver, “tansiyon önce sudan toparlanır” de", "Tansiyon 30 saniye toparlandı, sonra hemoglobin 5’e düştü. Sulandırılmış kan pıhtılaşmaz."]
  ],
  steps: [
    { q: "Bu hastada santral kateter için en uygun yer?", o: ["Sol subklavyen ven", "Sağ femoral ven: baş ucundaki havayolu ve KPR ile çakışmaz, kanama basıyla kontrol edilir", "Sağ internal juguler ven, entübasyon sırasında", "Kateter gereksiz, yalnız periferik"], c: 1, f: "Koagülopati, süren resüsitasyon ve baş ucunda havayolu ekibi varken femoral ven pratik ve güvenlidir: bası uygulanabilir ve kompresyonları kesmez. Subklavyen bölge basıyla kontrol edilemez; koagülopatide kaçınılır." },
    { q: "Varis kanamasında kanamayı azaltan ilk ilaç tedavisi?", o: ["Beta bloker IV", "Oktreotid (ya da terlipressin) + profilaktik seftriakson, sonra 12 saat içinde endoskopik band ligasyonu", "Yalnız proton pompası inhibitörü", "Taze donmuş plazma ile INR’yi 1’e düşürmek"], c: 1, f: "Vazoaktif ilaç (oktreotid ya da terlipressin) erken başlanır. Sirozda üst GİS kanamasında profilaktik antibiyotik (seftriakson) mortaliteyi azaltır. Endoskopi 12 saat içinde yapılır. Kısıtlayıcı transfüzyon (Hb hedefi 7–8 g/dL) portal basıncı artırmamak için önerilir." }
  ], ecgImg: null
},
{
  id: "x_aby_trop", cons: "İç Hastalıkları", age: 74, sex: "Kadın", cc: "Üç gündür kusma-ishal, halsizlik; troponin yüksek",
  quote: "“Annem üç gündür bir şey yiyip içemiyor, bugün ayağa kalkınca bayılacak gibi oldu.” (kızı)",
  vit: [112, "96/58", 96, 37.4], look: "yasli", ok: "yatis", k: "Metabolik ve Endokrin",
  story: "Hatice Hanım, 74 yaşında; hipertansiyon için ramipril ve hidroklorotiyazid kullanıyor. Üç gündür kusma ve sulu ishal var, idrarı azalmış. Göğüs ağrısı yok. Mukozalar kuru. Kreatinin 3,4 mg/dL (bazal 0,9), üre 128, potasyum 5,6. Yüksek duyarlı troponin I 180 ng/L, ikinci saatte 210. EKG: sinüs taşikardisi, iskemik ST değişikliği yok.",
  abx: [
    ["Troponin yüksek diye hemen yükleme dozu antiplatelet ve heparin başla", "Kanama riski arttı; koroner olay yoktu, sorun sıvı açığıydı."],
    ["Kreatinin yüksek diye hemen diyaliz kateteri tak", "Endikasyon yoktu; sıvıyla kreatinin ertesi gün 1,8'e indi."]
  ],
  steps: [
    { q: "Troponin yüksekliğini nasıl yorumlarsın?", o: ["Kesin NSTEMİ, acil koroner anjiyografi", "Hipovolemi ve böbrek hasarı zemininde, göğüs ağrısı ve iskemik EKG değişikliği olmadan: tip 2 miyokard hasarı olabilir; kardiyoloji ekoyla değerlendirmeli", "Böbrek yetmezliğinde troponin hep yüksektir, önemsiz", "Laboratuvar hatası, tekrar gerek yok"], c: 1, f: "Troponin yüksekliği tek başına miyokard enfarktüsü değildir. Akut böbrek hasarı, hipovolemi, taşikardi ve sepsis miyokard hasarına yol açabilir (tip 2). Seri ölçümde artış, klinik ve EKG ile birlikte yorumlanır; yatak başı ekoda yeni duvar hareket bozukluğu aranır." },
    { q: "Akut böbrek hasarının en olası nedeni ve ilk yaklaşım?", o: ["Postrenal; acil üroloji", "Prerenal (sıvı kaybı + ACE inhibitörü + tiyazid): izotonik sıvı, ACE inhibitörü ve diüretiği kes, idrar çıkışını izle", "İntrinsik; hemen steroid", "Sıvı kısıtla, furosemid ver"], c: 1, f: "Kusma ve ishalle sıvı kaybı, ACE inhibitörü ve diüretikle birleşince prerenal akut böbrek hasarı gelişir. İzotonik kristaloid, nefrotoksik ve antihipertansif ilaçları kesmek ve saatlik idrar takibi ilk adımdır. FENa < %1 prerenali destekler." },
    { q: "Hangi bölümler bu hastayı görmeli ve hasta nereye yatar?", o: ["Yalnız kardiyoloji, koroner yoğun bakım", "Kardiyoloji (troponin, eko) ve nefroloji görüşü alınır; ana sorun sıvı kaybı ve böbrek hasarı olduğu için dahiliye servisine yatar", "Genel cerrahi, ishal nedeniyle", "Taburcu, ağızdan sıvı yeterli"], c: 1, f: "Gerçek acilde çok bölümlü hastada her bölüm kendi alanını değerlendirir. Kardiyoloji primer koroner olayı dışlar, nefroloji diyaliz endikasyonunu değerlendirir; hastanın ana sorunu hangi bölümü ilgilendiriyorsa yatış oraya yapılır." }
  ], ecgImg: null
},
{
  id: "x_multitravma", proc: "efast", cons: "Genel Cerrahi", age: 38, sex: "Erkek", cc: "İnşaat iskelesinden 4 metre düşme",
  quote: "“Sol yanım çok ağrıyor… bacağımı oynatamıyorum.”",
  vit: [104, "118/72", 97, 36.4], look: "isci", ok: "yatis", k: "Travma",
  story: "Yusuf Bey, 38 yaşında inşaat işçisi. İskeleden sol yanı ve başının üzerine düşmüş, kısa süre bilinç kaybı olmuş. GKS 14 (konfüze). Sol alt kaburgalarda hassasiyet, sol üst kadranda hassasiyet. Sağ uylukta deformite, distal nabızlar alınıyor. İki litre kristaloid sonrası hemodinami stabil. BT: sağ frontal 4 mm subdural hematom (kayma yok), dalak grade II laserasyon (aktif kaçak yok), sağ femur cisim kırığı.",
  abx: [
    ["Femur kırığı en dikkat çekici, hastayı doğrudan ortopediye yatır", "Gece hemoglobin 9'a düştü; dalak takibi yapan olmadı."],
    ["Subdural küçük diye beyin cerrahisine danışmadan geç", "Altı saat sonra bilinç düştü; kontrol tomografi istenmemişti."]
  ],
  steps: [
    { q: "Birincil bakıda ilk öncelik?", o: ["Femur grafisi", "ATLS sırası: havayolu ve servikal koruma, solunum, dolaşım (kanama kontrolü, eFAST), nörolojik durum", "Beyin cerrahi konsültasyonu", "Ağrı kesici ve bekleme"], c: 1, f: "Multitravmada ATLS ABCDE sırası korunur. Hemodinami ve gizli kanama (eFAST: batın, perikard, akciğer) değerlendirilmeden tek bir yaralanmaya odaklanılmaz." },
    { q: "Hemodinamisi stabil, aktif kaçağı olmayan grade II dalak laserasyonunda yaklaşım?", o: ["Acil splenektomi", "Non-operatif yönetim: yakın hemodinami ve seri hemoglobin takibi, gerekirse anjiyoembolizasyon", "Taburcu", "Yalnız antibiyotik"], c: 1, f: "Stabil hastada düşük ve orta dereceli dalak yaralanmaları çoğunlukla ameliyatsız izlenir; hemodinami bozulursa ya da aktif kaçak görülürse girişim yapılır." },
    { q: "Bu multitravma hastasının ana branşı?", o: ["Ortopedi, en göze batan kırık", "Genel cerrahi (batın içi organ yaralanması); beyin cerrahisi ve ortopedi konsültan olarak izler", "Beyin cerrahisi", "Acil serviste 48 saat gözlem"], c: 1, f: "Multitravmada hastayı yaşamı en çok tehdit eden yaralanmanın bölümü (çoğunlukla genel cerrahi) devralır, diğer bölümler ortak takip eder. Her bölüm konsültasyon notunu yazar." }
  ], ecgImg: null
},
{
  id: "x_gis_varfarin", cons: "İç Hastalıkları · Gastroenteroloji", age: 81, sex: "Erkek", cc: "İki gündür siyah dışkı, halsizlik, varfarin kullanıyor",
  quote: "“Kalkınca gözüm karardı, tuvalette düştüm. Dışkım zift gibi.”",
  vit: [118, "95/60", 95, 36.5], look: "yasli", ok: "yatis", k: "GİS ve Cerrahi",
  story: "Şevket Bey, 81 yaşında; atriyal fibrilasyon için varfarin, diz ağrısı için iki haftadır naproksen kullanıyor. İki gündür melena. Hemoglobin 7,1 g/dL (bir ay önce 13), INR 4,8, BUN/kreatinin oranı yüksek. Troponin 95'ten 120 ng/L'ye çıkmış; EKG'de AF (hız 118) ve yaygın 1 mm ST çökmesi var, göğüs ağrısı yok.",
  abx: [
    ["ST çökmesi var diye aspirin ve heparin yükle", "Melena arttı, tansiyon 70'e düştü. Kanayan hastaya antitrombotik verilmez."],
    ["INR yüksek, bir hafta sonra endoskopi planla", "Gece yeniden kanadı; Glasgow-Blatchford skoru yüksek hasta 24 saat içinde endoskopi ister."]
  ],
  steps: [
    { q: "Varfarinle ilişkili, hemodinamiyi bozan majör kanamada antikoagülan geri döndürme?", o: ["Yalnız taze donmuş plazma, yavaş", "Varfarini kes; 4 faktörlü protrombin kompleks konsantresi + IV K vitamini", "Protamin", "Traneksamik asit tek başına yeterli"], c: 1, f: "Majör kanamada varfarin etkisi hızla 4F-PCC ile geri çevrilir, etkinin sürmesi için IV K vitamini eklenir. TDP ancak PCC yoksa düşünülür." },
    { q: "Troponin artışı ve ST çökmesi için en doğru yorum?", o: ["STEMİ eşdeğeri, kateter laboratuvarına", "Ağır anemi ve taşikardiye bağlı talep iskemisi (tip 2 miyokard hasarı) olası; önce kanama kontrolü, kardiyoloji ekoyla değerlendirsin", "Önemsiz", "Hemen trombolitik"], c: 1, f: "Ağır anemide oksijen sunumu azalır; troponin artışı ve yaygın ST çökmesi talep iskemisini düşündürür. Tedavi transfüzyon ve kanama kontrolüdür, antitrombotik başlanmaz." },
    { q: "Hastanın yatışı nereye olmalı?", o: ["Kardiyoloji, troponin yüksek", "Gastroenteroloji: acil endoskopi ve kanama yönetimi; kardiyoloji konsültan olarak antikoagülasyonu birlikte planlar", "Genel cerrahi, acil ameliyat", "Acil gözlem, sabah taburcu"], c: 1, f: "Üst GİS kanamasında ana tedavi endoskopik hemostazdır; hasta gastroenterolojiye yatar. AF antikoagülasyonunun yeniden başlanması kardiyolojiyle birlikte kararlaştırılır." }
  ], ecgImg: null
},
{
  id: "x_senkop_af", cons: "Kardiyoloji", age: 68, sex: "Kadın", cc: "Mutfakta bayılma, başını çarpmış",
  quote: "“Çay demlerken bir anda kendimi yerde buldum. Öncesinde çarpıntım oldu.”",
  vit: [52, "108/66", 97, 36.6], look: "yasli", ok: "yatis", k: "Aritmi ve İleti",
  story: "Nermin Hanım, 68 yaşında. Önce çarpıntı, ardından ani bilinç kaybı; kasılma, idrar kaçırma, dil ısırma yok, hemen kendine gelmiş. Kaşında kesi var. Beyin BT normal, nörolojik muayene normal. Monitörde AF (hız 140–150), dönüşte 3,8 saniyelik sinüs duraklamaları görülüyor.",
  abx: [
    ["Hız yüksek diye IV metoprolol yap", "AF sonlanınca 7 saniyelik duraklama oldu; hasta yeniden bayıldı."],
    ["Başını çarptı diye nörolojiye yatır", "Nöroloji bir gece izledi; aritmi tanısı ertesi güne kaldı."]
  ],
  steps: [
    { q: "Senkopun en olası mekanizması?", o: ["Epileptik nöbet", "Kardiyak (aritmik) senkop: taşi-bradi sendromu (hasta sinüs sendromu), AF sonlanınca uzun duraklama", "Vazovagal", "Ortostatik hipotansiyon"], c: 1, f: "Çarpıntının ardından prodromsuz bilinç kaybı ve monitörde AF sonrası uzun duraklamalar taşi-bradi sendromunu gösterir. Postiktal dönemin olmaması nöbete karşı bir bulgudur." },
    { q: "Hız kontrolü için ne yaparsın?", o: ["Hemen beta bloker ya da diltiazem", "Duraklamalar olduğu için AV nodu baskılayan ilaçlar dikkatle; transkutan pace hazır, kardiyoloji konsültasyonu", "Adenozin", "Digoksin yükle, taburcu et"], c: 1, f: "Taşi-bradi sendromunda hız kontrol ilaçları duraklamaları uzatıp asistoliye yol açabilir. Pace hazırlığı ile kardiyoloji yönetir, çoğu hastaya kalıcı pacemaker takılır." },
    { q: "Nöroloji konsültasyonu gerekli mi, hasta nereye yatar?", o: ["Nöroloji yatırmalı, bilinç kaybı oldu", "Nöroloji muayenesi ve BT normal: nörolojik neden düşük olasılık; kardiyoloji (koroner yoğun bakım) yatırır", "Beyin cerrahisi", "Taburcu, Holter dışarıdan"], c: 1, f: "Senkop nörolojik bir tanı değildir; klasik öyküsü ve normal muayenesi olan hastada nöroloji konsültasyonu çoğu zaman gereksizdir. Aritmik senkop kardiyolojiye yatar." }
  ], ecgImg: null
},
{
  id: "x_dka_pank", cons: "İç Hastalıkları · Endokrinoloji", age: 29, sex: "Kadın", cc: "Kusma, karın ağrısı, hızlı nefes; tip 1 diyabet",
  quote: "“Üç gündür insülin yapmadım, midem bulanıyordu, yemek yemedim ki.”",
  vit: [124, "102/64", 98, 37.2], look: "ogrenci", ok: "yatis", k: "Metabolik ve Endokrin",
  story: "Melis Hanım, 29 yaşında, tip 1 diyabet. Üç gündür insülin yapmamış. Derin hızlı solunum, nefeste aseton kokusu. Glukoz 486, pH 7,11, HCO₃ 7, anyon açığı 28, keton pozitif, potasyum 3,9. Epigastrik ağrı sırta yayılıyor; lipaz normalin 4 katı, serum lipemik. BT: ödematöz pankreatit.",
  abx: [["Glukoz yüksek diye hemen yüksek doz insülin bolusu yap", "Potasyum 2,6'ya düştü, monitörde ventriküler ekstrasistoller başladı."], ["Karın ağrısı var diye doğrudan genel cerrahiye yatır", "Cerrahi serviste insülin infüzyonu takibi aksadı; anyon açığı kapanmadı."]],
  steps: [
    { q: "DKA'da insülin infüzyonuna başlamadan önce kontrol edilmesi gereken?", o: ["Kan şekerinin 600'ün üstünde olması", "Potasyum: 3,3 mmol/L altındaysa önce potasyum replasmanı, insülin sonra", "İdrar ketonunun kaybolması", "HbA1c"], c: 1, f: "İnsülin potasyumu hücre içine sokar; potasyum 3,3'ün altındayken insülin başlamak ölümcül hipokalemiye yol açabilir. İlk saatte izotonik sıvı, ardından potasyum düzeyine göre insülin infüzyonu." },
    { q: "Lipazı yüksek bu hastada pankreatitin olası nedeni?", o: ["Safra taşı kesin", "DKA'ya eşlik eden ağır hipertrigliseridemi (lipemik serum)", "Alkol", "İlaç"], c: 1, f: "Lipemik serum hipertrigliseridemiyi düşündürür (trigliserid > 1000 mg/dL pankreatit yapar). DKA'da lipaz pankreatit olmadan da yükselebilir; görüntüleme ve trigliserid ile ayrılır. İnsülin infüzyonu trigliseridi de düşürür." },
    { q: "Hangi bölümler görmeli, hasta nereye yatar?", o: ["Yalnız genel cerrahi", "Genel cerrahi cerrahi patolojiyi dışlar; ana tablo ketoasidoz olduğundan endokrinoloji (yoğun bakım yatağı) yatırır", "Gastroenteroloji, ERCP için", "Acilde 6 saat izle, taburcu"], c: 1, f: "Ödematöz pankreatit cerrahi değil tıbbi bir tablodur. Cerrahi görüş, akut batını dışlamak için alınır; hasta, yönetimi belirleyen ketoasidoz nedeniyle endokrinolojiye yatar." }
  ], ecgImg: null
},
{
  id: "x_kalca_yasli", cons: "Ortopedi ve Travmatoloji", age: 87, sex: "Kadın", cc: "Evde düşme, sağ kalçada ağrı, basamıyor",
  quote: "“Halıya takıldım evladım, kalkamadım, komşu buldu beni.”",
  vit: [96, "148/82", 94, 36.3], look: "yasli", ok: "yatis", k: "Travma",
  story: "Fatma Hanım, 87 yaşında. Kalp yetmezliği (EF %45), AF için apiksaban, hipertansiyon için hidroklorotiyazid kullanıyor. Evde düşmüş, sağ bacağı kısa ve dış rotasyonda. Grafi: deplase femur boyun kırığı. Sodyum 124, bilinci açık. EKG: AF, hız 92.",
  abx: [["Sodyumu hemen %3 NaCl ile 135'e çıkar", "Üç gün sonra disartri ve yutma güçlüğü başladı: ozmotik demiyelinizasyon."], ["Ameliyatı ‘kalbi bozuk’ diye bir hafta ertele", "Yatağa bağlı kaldı; pnömoni ve bası yarası gelişti. Kalça kırığında gecikme mortaliteyi artırır."]],
  steps: [
    { q: "Kalça kırığı olan yaşlıda ameliyat zamanlaması?", o: ["Bir hafta stabilize edip sonra", "Mümkünse 24–48 saat içinde; gecikme mortaliteyi ve komplikasyonları artırır", "Ameliyat gerekmez, yatak istirahati", "Yalnız ağrı kesici ile taburcu"], c: 1, f: "Yaşlı kalça kırıklarında erken cerrahi (48 saat içinde) mortaliteyi, pnömoniyi, bası yarasını ve deliryumu azaltır. Ameliyat öncesi değerlendirme gecikmeye yol açmamalıdır." },
    { q: "Kronik hiponatremide (Na 124, belirtisiz) düzeltme hızı?", o: ["İlk 6 saatte 135'e", "24 saatte en fazla 8–10 mmol/L; tiyazidi kes", "Hiç düzeltme", "Hipertonik salin bolus"], c: 1, f: "Belirtisiz kronik hiponatremide hızlı düzeltme ozmotik demiyelinizasyon yapar. Neden (tiyazid) kesilir, 24 saatte 8 mmol/L'yi geçmeyecek şekilde düzeltilir." },
    { q: "Konsültasyon ve yatış?", o: ["Kardiyoloji yatırsın, kalp yetmezliği var", "Ortopedi yatırır; dahiliye (hiponatremi) ve kardiyoloji (ameliyat öncesi risk) konsültan olarak görüş yazar", "Dahiliye yatırsın, ortopedi sonra bakar", "Acilden huzurevine"], c: 1, f: "Ana sorun cerrahi gerektiren kırıktır; hasta ortopediye yatar. Ek hastalıklar için dahiliye ve kardiyoloji ameliyat öncesi görüş verir; ‘ameliyata engel yok’ ya da önerileriyle notunu yazar." }
  ], ecgImg: null
},
{
  id: "x_ektopik_kons", proc: "usg", cons: "Kadın Hastalıkları ve Doğum", age: 26, sex: "Kadın", cc: "Sağ alt karın ağrısı, baş dönmesi",
  quote: "“Sabah kasıklarım sancıdı, şimdi omzuma vuruyor. Ayağa kalkınca gözüm karardı.”",
  vit: [122, "90/55", 98, 36.6], look: "ofis", ok: "yatis", k: "Jinekoloji ve Obstetri",
  story: "Zehra Hanım, 26 yaşında. Son adetini yedi hafta önce görmüş, ‘düzensizdir’ diyor. Sabah başlayan sağ alt kadran ağrısı, sağ omuza yayılıyor. Soluk, terli. Batında sağ alt kadran ve suprapubik hassasiyet var. Hemoglobin 9,8.",
  abx: [["Apandisit deyip doğrudan genel cerrahiyi ara, beta-hCG'yi atla", "Cerrah ilk soru olarak gebelik testini sordu; yirmi dakika kaybedildi."], ["Ağrı kesici verip ‘adet sancısı’ deyip taburcu et", "Hasta otoparkta bayıldı. Rüptüre ektopik gebelik."]],
  steps: [
    { q: "Doğurganlık çağındaki kadında karın ağrısında ilk istenecek test?", o: ["Batın BT", "İdrar/serum beta-hCG", "Lipaz", "Kolonoskopi"], c: 1, f: "Doğurganlık çağındaki her kadında karın ağrısı ve özellikle hipotansiyon varsa ilk test gebelik testidir. Pozitifse ektopik gebelik dışlanana kadar akılda tutulur." },
    { q: "Beta-hCG pozitif, uterus boş, batında serbest sıvı, hipotansif: tanı ve yaklaşım?", o: ["Düşük tehdidi, istirahat", "Rüptüre ektopik gebelik: geniş damar yolu, kan hazırlığı, acil kadın doğum ve ameliyat", "Metotreksat verip taburcu", "Apandisit, laparoskopik apendektomi"], c: 1, f: "Hemodinamisi bozuk, serbest sıvılı ektopik gebelik cerrahi acildir. Metotreksat yalnız stabil, rüptüre olmamış seçilmiş hastalar içindir." },
    { q: "Genel cerrahi konsültasyonu gerekli miydi?", o: ["Evet, her sağ alt kadran ağrısında önce cerrahi", "Gebelik testi önce istenseydi gereksizdi; doğru bölüm kadın doğum", "Üroloji de çağrılmalı", "Hiç konsültasyon gerekmez"], c: 1, f: "Doğru sıralama işi kısaltır: beta-hCG ve yatak başı USG ile ektopik gebelik tanınınca doğrudan kadın doğum aranır. Gereksiz konsültasyon kritik hastada zaman kaybettirir." }
  ], ecgImg: null
},
{
  id: "x_tas_sepsis", cons: "Üroloji", age: 59, sex: "Kadın", cc: "Sol yan ağrısı, titreme, yüksek ateş",
  quote: "“Böbrek taşım vardı, iki gündür sol yanım ağrıyor, şimdi titremeden duramıyorum.”",
  vit: [128, "84/48", 95, 40.1], look: "yasli", ok: "yatis", k: "Enfeksiyon",
  story: "Sevim Hanım, 59 yaşında, diyabetik. Sol yan ağrısı ve 40 °C ateş. İdrarda bol lökosit, nitrit pozitif. Laktat 4,1, kreatinin 2,1. 30 mL/kg sıvıya rağmen ortalama arter basıncı 58; noradrenalin başlandı. BT: sol üreterde 9 mm taş, grade 3 hidronefroz.",
  abx: [["Yalnız antibiyotikle düzelmesini bekle", "Tıkalı, enfekte böbrek drene edilmedi; hasta 12 saat sonra entübe oldu."], ["Önce taşı kırmak için ESWL planla", "Enfeksiyon varken taş kırma kontrendike; bakteriyemi ağırlaştı."]],
  steps: [
    { q: "Obstrüktif pyelonefritte septik şokun kesin tedavisi?", o: ["Yalnız geniş spektrumlu antibiyotik", "Acil kaynak kontrolü: JJ stent ya da perkütan nefrostomi ile drenaj + antibiyotik", "ESWL", "Diüretik"], c: 1, f: "Enfekte ve tıkalı böbrek ürolojik acildir: antibiyotik tek başına yetmez, acil dekompresyon (retrograd JJ stent ya da nefrostomi) gerekir. Taş tedavisi enfeksiyon geçtikten sonra yapılır." },
    { q: "Enfeksiyon hastalıkları konsültasyonu gerekli mi?", o: ["Evet, antibiyotik başlatmadan önce mutlaka", "Acil kararı değiştirmez; ampirik antibiyotik acilde başlanır, kültüre göre sonra danışılabilir", "Enfeksiyon yatırmalı", "Antibiyotik verilmemeli"], c: 1, f: "Sepsiste antibiyotik ilk saatte, kültürler alınarak acilde başlanır. Asıl belirleyici kaynak kontrolüdür; enfeksiyon görüşü yatış sonrası kültüre göre alınabilir." },
    { q: "Hasta nereye yatar?", o: ["Enfeksiyon servisi", "Üroloji (girişim yapan bölüm); hemodinamiye göre yoğun bakımla birlikte", "Nefroloji, kreatinin yüksek", "Acil gözlem"], c: 1, f: "Kaynak kontrolünü yapan bölüm hastayı devralır. Vazopresör ihtiyacı sürerse girişim sonrası yoğun bakım ortak izler." }
  ], ecgImg: null
},
{
  id: "x_pe_rv", cons: "Göğüs Hastalıkları", age: 52, sex: "Erkek", cc: "Ani nefes darlığı, göğüste batma; iki hafta önce kalça ameliyatı",
  quote: "“Banyoya yürürken birden nefesim kesildi, kalbim küt küt atıyor.”",
  vit: [118, "115/70", 89, 37.0], look: "ofis", ok: "yatis", k: "Solunum",
  story: "Ercan Bey, 52 yaşında. İki hafta önce sol total kalça protezi ameliyatı olmuş, profilaksiyi bırakmış. Ani dispne ve plöritik ağrı. Sol baldırda şişlik. BT anjiyo: bilateral ana pulmoner arterlerde trombüs, sağ ventrikül/sol ventrikül oranı 1,2. Troponin hafif yüksek, NT-proBNP yüksek. Heparin başlandı.",
  abx: [["Troponin yüksek diye koroner anjiyografiye gönder", "Anjiyografide koronerler temizdi; trombüs akciğerdeydi, saatler kaybedildi."], ["Sağ ventrikül zorlanması var diye hipotansiyon yokken hemen tam doz tromboliz", "Ameliyat bölgesinde büyük hematom gelişti, transfüzyon gerekti."]],
  steps: [
    { q: "Bu pulmoner emboli hastasının risk sınıfı?", o: ["Düşük risk, ayaktan tedavi", "Orta-yüksek risk: hipotansiyon yok ama sağ ventrikül disfonksiyonu ve troponin yüksekliği var", "Yüksek risk (masif): şok var", "Pulmoner emboli değil"], c: 1, f: "Hipotansiyon varsa yüksek risk; yoksa sağ ventrikül disfonksiyonu ve troponinin ikisi birden varsa orta-yüksek risk. Bu grup antikoagülasyonla yakın izlenir, kötüleşirse kurtarma trombolizi yapılır." },
    { q: "Rutin sistemik tromboliz bu hastada?", o: ["Hemen tam doz", "Önerilmez; antikoagülasyon + yakın monitör, hemodinami bozulursa kurtarma trombolizi", "Cerrahi embolektomi", "Yalnız oksijen"], c: 1, f: "Orta-yüksek riskte rutin tromboliz kanama riskini artırır, mortaliteyi azaltmaz. Yakın izlem ve bozulmada kurtarma trombolizi önerilir. Cerrahi embolektomi şok ve tromboliz kontrendikasyonu olanlar içindir." },
    { q: "Hangi konsültasyonlar, yatış nereye?", o: ["Kalp damar cerrahisi yatırır", "Kardiyoloji ekoyla sağ ventrikülü değerlendirir; göğüs hastalıkları (yoğun bakım) yatırır. Cerrahi embolektomi endikasyonu yok", "Ortopedi yatırır, ameliyatı onlar yaptı", "Acilde heparin, taburcu"], c: 1, f: "PE yönetimi göğüs hastalıkları ve kardiyolojinin ortak alanıdır; çoğu merkezde göğüs hastalıkları yatırır. Kalp damar cerrahisi yalnız embolektomi endikasyonunda çağrılır." }
  ], ecgImg: null
},
{
  id: "x_inme_af", cons: "Nöroloji", age: 71, sex: "Erkek", cc: "Ani sağ kol-bacak güçsüzlüğü, konuşamıyor",
  quote: "“Kahvaltıda çatalı düşürdü, sonra konuşamadı. Kırk dakika oldu.” (eşi)",
  vit: [138, "185/100", 96, 36.7], look: "yasli", ok: "yatis", k: "Nöroloji",
  story: "Hüseyin Bey, 71 yaşında. Kırk dakika önce başlayan sağ hemipleji, global afazi, sola deviasyon. NIHSS 14. Glukoz 140. Antikoagülan kullanmıyor. EKG: yeni AF, hız 136–140. Kontrastsız BT: kanama yok. BT anjiyo: sol orta serebral arter M1 oklüzyonu.",
  abx: [["AF hızlı diye önce kardiyoversiyon yap, inmeyi sonra düşün", "Tromboliz penceresi kayboluyordu; her dakika iki milyon nöron."], ["Tansiyon yüksek diye 120'ye kadar hızla düşür", "Penumbra perfüzyonu azaldı, NIHSS 20'ye çıktı."]],
  steps: [
    { q: "Tromboliz öncesi kan basıncı hedefi?", o: ["120/80 altı", "185/110 mmHg altı; tromboliz sonrası 24 saat 180/105 altı", "Hiç düşürme", "220/120'ye kadar beklenir"], c: 1, f: "IV tromboliz için kan basıncı 185/110 altına indirilir ve sonrasında 24 saat 180/105 altında tutulur. Agresif düşürme penumbrayı tehlikeye atar." },
    { q: "M1 oklüzyonunda tedavi?", o: ["Yalnız aspirin", "Kontrendikasyon yoksa IV tromboliz + mekanik trombektomi", "Heparin infüzyonu", "Beklemek, kendiliğinden açılır"], c: 1, f: "Büyük damar oklüzyonunda IV tromboliz ile birlikte mekanik trombektomi standart tedavidir; kapı-iğne süresi 60 dakikanın altında olmalıdır." },
    { q: "Kardiyolojinin rolü ve yatış?", o: ["Kardiyoloji yatırır, AF nedeni", "Kardiyoloji hız kontrolü ve antikoagülasyon zamanlamasını önerir; hasta nöroloji (inme ünitesi / yoğun bakım) yatar", "Beyin cerrahisi yatırır", "Acilde 24 saat izle"], c: 1, f: "Akut inme nörolojinin hastasıdır. AF'ye bağlı kardiyoembolik inmede antikoagülasyon enfarkt boyutuna göre günler içinde başlanır; kardiyoloji konsültan olarak katkı verir." }
  ], ecgImg: null
}
];
