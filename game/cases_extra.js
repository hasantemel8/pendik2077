// Ek vaka havuzu 2 (x_ önekli): 3D girişimli vakalar (proc) ve yeni klasik acil vakaları. Tüm kişiler kurgusaldır.
// proc: suture | needle | lp | tube | usg | appy  → vaka sonunda "3D girişim" düğmesi bu girişimi açar.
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
}
];
