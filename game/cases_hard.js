// Zorlaştırılmış çeldiriciler: her vaka adımı ve her QUIZ sorusu için 3 yanlış seçenek.
// Doğru seçenek metinleri cases.js içinde değişmeden kalır.
export const HARD = {
  "k1": [
    ["Seri troponin normalleşince efor testi ile risk sınıflaması", "Antiagregan başla; poliklinikte BT koroner anjiyografi planı", "Ağrısız olduğu için 3 saat gözlem, HEART skoruyla taburculuk"],
    ["Nitrat infüzyonu, 30 dk sonra EKG", "Seri troponin sonucuna göre karar", "Yüksek doz statin, 24 saatte anjiyo"]
  ],
  "k2": [
    ["V4R–V6R (sağ) derivasyonlarını çekmek", "Yüksek duyarlı troponini 1 saatte tekrarlamak", "NSTEMI kabul edip 24 saat içinde anjiyografi"],
    ["NSTEMI gibi 24 saat içinde anjiyografi planı", "Troponin yükselişi görülünce reperfüzyon kararı", "Çift antiagregan ile medikal izlem, ertesi gün eko"]
  ],
  "k4": [
    ["Erken repolarizasyon", "Pulmoner emboli", "Anterior STEMI"],
    ["Acil koroner anjiyografi (STEMI dışlamak için) ve heparin infüzyonu", "Toraks BT anjiyografi (diseksiyon/PE) ve D-dimer takibi", "Efor testi (iskemi) ve 24 saatlik ritim Holter kaydı"]
  ],
  "k5": [
    ["Akut perikardit olası; yaygın ST yükselmesi nedeniyle kolşisin ve NSAİİ başlanıp yatırılarak izlenir", "Anterior STEMI dışlanamaz; J noktası yükselmesi nedeniyle kateter laboratuvarı aktive edilip heparin verilir", "Brugada örüntüsü olası; sporcu olduğu için ICD değerlendirmesi amacıyla kardiyoloji servisine yatırılır, spor yasaklanır"]
  ],
  "z1": [
    ["Kardiyojenik şok (sol ventrikül): noradrenalin başla, sıvı verme; dobutamin ve diüretik ekle", "Nitrata bağlı vazovagal yanıt: bacakları kaldır, atropin 0,5 mg ver; nitrat dozunu yarıya indir", "Tamponad (serbest duvar rüptürü): acil perikardiyosentez; reperfüzyon ertelenir, cerrahi çağrılır"],
    ["PKG merkezinde de rutin fibrinoliz (kapıdan ≤30 dk), sonra 24 saatte anjiyo", "Hemodinami düzelene kadar sıvı ve inotrop; stabilleşince 24 saatte PKG", "Troponin pikine göre karar; 12 saat içinde elektif anjiyografi"]
  ],
  "k7": [
    ["NSTEMI: 24 saat içinde erken invaziv strateji", "Hiperkalemi: önce kalsiyum ve insülin-dekstroz", "NSTEMI: fondaparinuks, seri EKG ve troponin"],
    ["Biyokimyada K sonucu çıkana kadar kateterizasyon bekletilir", "Ampirik kalsiyum glukonat verilip EKG değişimi izlenir", "Yatak başı eko ile duvar hareketi görülmeden karar verilmez"]
  ],
  "a1": [
    ["IV amiodaron yükleme (150 mg, 10 dk)", "IV metoprolol 5 mg ile hız kontrolü", "Asenkron defibrilasyon (200 J bifazik şok)"],
    ["Erken ritim kontrolü; heparin bolusu sonrası aynı gün elektif elektriksel kardiyoversiyon, ardından antikoagülasyon gerekmez", "Hız kontrolü için digoksin yüklemesi; CHA₂DS₂-VASc skoru yüksek olsa da 72 yaşında olduğu için antikoagülan yerine aspirin tercih edilir", "Farmakolojik kardiyoversiyon (flekainid 300 mg oral, cep içi hap); kalp yetmezliği olsa da TEE gerekmeden uygulanır"]
  ],
  "a3": [
    ["Adenozin 12 mg hızlı IV puşe", "Karotis sinüs masajı (iki taraflı)", "IV diltiazem 0,25 mg/kg yavaş"],
    ["Amiodaron 300 mg IV (monitör altında, 20 dakikada yükleme)", "Senkronize kardiyoversiyon (hasta stabil olsa da derin sedasyonla hemen)", "Digoksin 0,5 mg IV (hız kontrolü; 6 saat sonra EKG tekrarı)"]
  ],
  "a5": [
    ["Aberan iletili SVT", "Sinüs taşikardisi", "Atriyal flutter"],
    ["Amiodaron 300 mg IV (yanıt yoksa kardiyoversiyon)", "Adenozin 6 mg IV (tanısal amaçla, sonra 12 mg)", "Asenkron şok (nabız varken de 360 J monofazik)"]
  ],
  "a7": [
    ["Atropin 3 mg tek doz; yanıt yoksa izoproterenol ile beklenir, pacing gerekmez", "Kalsiyum glukonat 30 mL IV (beta bloker toksisitesi); pacing hazırlığı ertelenir", "Amiodaron yükleme ile ritim kontrolü (geniş QRS ventriküler kaçış ritmi)"],
    ["Vazovagal tetikleyici, ortostatik hipotansiyon, dehidratasyon, yaşa bağlı ileti", "Hipokalemi, hipertiroidi, demir eksikliği anemisi ve tiazid/ ACE inhibitörü kullanımı öyküsü", "Yalnız yaşa bağlı ileti sistemi dejenerasyonu (Lenègre); ek neden aranmaz"]
  ],
  "a10": [
    ["Akut inferior MI", "Üremik ensefalopati", "Hasta sinüs sendromu"],
    ["Kalsiyum glukonat IV (hiperkalemi için), ardından insülin-glukoz", "Atropin 0,5 mg tekrarlı ve transkütan pacing; antidot gerekmez", "Acil hemodiyaliz (digoksin uzaklaştırma), K düşene kadar devam"]
  ],
  "a11": [
    ["Bradikardi için atropin ve transkütan pacing, ardından ısıtma", "Bradikardi için izoproterenol infüzyonu, ısıtma vitaller düzelince", "Yüzeyel ısıtma için sıcak duş ve ekstremite masajı, monitör"],
    ["Standart ALS: 3–5 dakikada adrenalin ve üç şok sonrası amiodaron", "20 dakika asistoli sürerse ölüm ilan edilir; ısıtma prognozu değiştirmez", "Kompresyon yerine yalnız ısıtma; ritim 30 °C’de değerlendirilir"]
  ],
  "a12": [
    ["Oral K replasmanı, ayaktan takip", "Hızlı IV KCl bolusu (20 mEq, 2 dk)", "IV KCl, %5 dekstroz içinde hızlı"],
    ["Magnezyum K’yi hücre dışına çıkarır; K yükselince Mg verilir", "Hipermagnezemi aritmi yapar; Mg yalnız düzeyi bilinirse verilir", "Mg yalnız torsades gelişirse gerekir; rutin replasman yapılmaz"]
  ],
  "z5": [
    ["İnsülin + dekstroz IV (K’yi hücre içine alma)", "Atropin 1 mg IV (semptomatik bradikardi için)", "Sodyum bikarbonat 50 mEq IV (K’yi düşürmek için)"],
    ["Patiromer oral", "Yüksek doz furosemid", "Salbutamol nebül"]
  ],
  "z6": [
    ["Profilaktik amiodaron başla, K ve Mg düzelt", "Azitromisini sürdür, ondansetronu kes, Holter planla", "Propranolol başla, efor testi ve ayaktan izlem"],
    ["Amiodaron 150 mg IV", "Lidokain 1 mg/kg IV", "Prokainamid 15 mg/kg IV"]
  ],
  "z10": [
    ["Brugada örüntüsü", "Sağ dal bloku (RBBB)", "Lown–Ganong–Levine"],
    ["Kardiyoloji kontrolü, verapamil profilaksisi; atak olursa adenozin ile evde sonlandırma", "Asemptomatik olduğu için yalnız yıllık EKG takibi; spora kısıtlama olmadan devam", "Digoksin ile hız kontrolü, beta bloker eklenmesi; ablasyon yalnız AF gelişirse"]
  ],
  "z9": [
    ["Önce 1 mg adrenalin IV, ardından defibrilasyon (bifazik 200 J)", "Senkronize kardiyoversiyon (bifazik 200 J), sonra nabız kontrolü", "Önce 2 dakika KPR ve entübasyon tamamlanınca ilk şok (360 J monofazik)"],
    ["Hemen nabız kontrolü, sonra KPR", "Ritim kontrolüne kadar 5 dakika", "30 saniye, ardından ritim kontrolü"]
  ],
  "k6": [
    ["Kontrastlı toraks BT", "Akciğer grafisi (kalp gölgesi)", "Sağ kalp kateterizasyonu"],
    ["Noradrenalin infüzyonu ve elektif perikardiyal pencere cerrahisi", "Furosemid ile ödem tedavisi; tansiyon için düşük doz dopamin", "Entübasyon ve pozitif basınçlı ventilasyon; sıvı kısıtlaması"]
  ],
  "s1": [
    ["Orta-yüksek riskli (submasif) PE: RV disfonksiyonu", "Orta-düşük riskli PE: sPESI pozitif ama stabil", "Kardiyojenik şok: akut sol ventrikül yetmezliği"],
    ["Heparin infüzyonu, oksijen; trombolitik yalnız kardiyak arrestte", "IV furosemid ve sıvı kısıtlaması (RV yükünü azaltmak), heparin", "Rivaroksaban 15 mg 2×1 başlayıp yoğun bakımda gözlem, oksijen"]
  ],
  "a9": [
    ["Prokainamid testi ile tanıyı doğrulamak, ateş için ibuprofen; kardiyoloji polikliniği", "Akut koroner sendrom gibi aspirin, heparin ve acil anjiyografi; monitör", "Senkop için amiodaron yükleme, ateş için antibiyotik; ertesi gün Holter"],
    ["Ateşe bağlı örüntüde risk düşük; ateş düşünce takip gerekmez", "Orta risk; beta bloker ile ayaktan izlem yeterlidir", "Vazovagal senkop olası; eğik masa testi ile değerlendirme"]
  ],
  "n2": [
    ["Kontrastlı beyin MR", "Doğrudan lomber ponksiyon", "Kontrastlı beyin BT"],
    ["Nöroloji, heparin profilaksisi, MR venografi", "Lomber ponksiyon, TA kontrolü, aspirin", "Yoğun bakım, sistolik TA <100 hedefi, EEG"]
  ],
  "x3": [
    ["Migren tedavisi (triptan, metoklopramid) ve ağrı geçerse taburcu", "Kontrastlı beyin MR randevusu ile poliklinik takibine yönlendir", "Kontrastsız BT 24 saat sonra tekrarlanır; o zamana kadar analjezi"],
    ["Nikardipin 5 mg/saat IV infüzyon (vazospazm önleme için 21 gün)", "Deksametazon 4 mg IV 6 saatte bir (beyin ödemi ve meningeal irritasyon)", "Asetilsalisilik asit 300 mg (gecikmiş iskemik defisitin önlenmesi için)"]
  ],
  "tr3": [
    ["Taze donmuş plazma iste; varfarini sürdür, 24 saat sonra kontrol BT ile karar ver", "Yalnız IV K vitamini ver; 12-24 saatte etki edince beyin cerrahisine danış", "GKS 14 olduğu için serviste nörolojik takip; kötüleşirse BT’yi tekrarla"]
  ],
  "y3": [
    ["Progresif bilinç kaybı ve hilal şeklinde (konkav) hiperdens koleksiyon", "Ani baş ağrısı ve bazal sisternlerde yaygın hiperdens kanama", "Lucid interval ve gri-beyaz cevher bileşkesinde çoklu peteşi"],
    ["Hava yolu güvenliği, mannitol ve 6 saat sonra kontrol BT ile karar", "Yoğun bakımda nörolojik izlem, profilaktik antiepileptik, seri BT", "Hava yolu güvenliği, uzamış hiperventilasyon (PaCO₂ 25), steroid"]
  ],
  "x1": [
    ["Uyanınca fark edildiyse uyanma saatinden itibaren ≤4.5 saat ve NIHSS ≥4", "Semptom başlangıcından itibaren ≤6 saat ve BT’de erken iskemi bulgusu olması", "Başlangıçtan ≤4.5 saat ve TA’nın tromboliz öncesi <140/90’a düşürülmüş olması"],
    ["TA 172/96 (tromboliz öncesi <140/90 olmalı), yaş >65, son 3 ayda geçirilmiş TİA", "Hafif baş ağrısı, kan şekeri 180 mg/dL, son 7 günde düşük doz aspirin kullanımı", "Trombosit 140 000, varfarin kullanımı ile INR 1.3, BT’de hiperdens MCA bulgusu"]
  ],
  "k8": [
    ["Koroner anjiyografi (troponin)", "D-dimer (negatifse taburculuk)", "Akciğer grafisi (mediasten genişliği)"],
    ["Aspirin 300 mg ve heparin bolusu (troponin sınırda olduğu için), kardiyoloji konsültasyonu ve anjiyografi", "Önce nitroprussid ile TA düşürme (beta bloker vermeden), ardından genel cerrahi konsültasyonu", "Ağrı kontrolü ve hedef sistolik TA 160 (organ perfüzyonu için); cerrahi kararı kontrol BT sonrası verilir"]
  ],
  "x35": [
    ["Önce BT anjiyografi ile rüptürü doğrulamak, sonra vasküler cerrahi", "Agresif kristaloid (2 L) ile SBP >120 hedefi, ardından cerrahi", "Yoğun bakımda noradrenalin, stabilleşince EVAR planlaması"],
    ["Karın grafisi (kalsifiye aort)", "12 derivasyonlu EKG ve troponin", "FAST (perihepatik sıvı)"]
  ],
  "x32": [
    ["Akut pankreatit; sıvı, analjezi, aç bırakma ve lipaz takibi", "Perfore ülser; acil üst endoskopi ile perforasyon kapatılması", "Mezenter iskemisi; heparin infüzyonu, sıvı ve BT anjiyografi"],
    ["Ayakta PA akciğer grafisi", "USG (serbest sıvı)", "Baryumlu mide grafisi"]
  ],
  "x34": [
    ["Agresif kristaloid (ilk 24 saatte 6–8 L), profilaktik karbapenem, uzun süre aç bırakma", "Kolloid ağırlıklı sıvı (albümin), opioid analjezi, total parenteral beslenme", "Erken kristaloid, analjezi, NG dekompresyon ve 72 saat oral alımın kesilmesi"],
    ["Acil MRCP", "Elektif ERCP", "Acil kolesistektomi"]
  ],
  "x31": [
    ["Fekal tıkaç; lavman, laksatif, oral alım", "Kolon tümörü; acil kolonoskopi ve stent", "İnkarsere herni; manuel redüksiyon, gözlem"],
    ["NG’den günde 500 mL üzeri drenaj, hava-sıvı seviyesi", "Distansiyon, tiz bağırsak sesleri, kusma, hipokalemi", "48 saattir gaz çıkaramama, BT’de geçiş noktası"]
  ],
  "x33": [
    ["Acil Hartmann prosedürü (kolostomi), yatış", "Oral antibiyotik (7 gün) ile ayaktan izlem, kolonoskopi", "Acil kolonoskopi ve endoskopik drenaj, yatış"],
    ["Tüm hastalarda IV antibiyotik ve yatış", "İlk atakta elektif sigmoid rezeksiyon", "Acil kolonoskopi ve 2 hafta oral antibiyotik"]
  ],
  "x29": [
    ["Sıvı, geniş spektrumlu antibiyotik, 72 saat sonra elektif ERCP", "Sıvı, antibiyotik ve aynı gün acil açık kolesistektomi", "Sıvı, vazopresör; MRCP (tanı doğrulanınca) sonrası karar"],
    ["Ranson kriterleri: yaş + lökosit + glukoz + LDH", "Murphy bulgusu + USG’de kese duvarı kalınlaşması", "Yalnız Charcot triadının üç bulgusunun birlikte olması"]
  ],
  "y9": [
    ["Kanama riskine karşı hemen laparotomi ve splenektomi", "Stabil olduğu için analjeziyle taburcu, 48 saatte kontrol", "Tanısal periton lavajıyla kanamayı doğrula, sonra karar ver"],
    ["Ertesi gün taburculuk, kontrol BT 24 saatte; temas sporlarına 1 hafta sonra dönüş ve aşılar (pnömokok, Hib) şimdi yapılır", "Hb düşerse embolizasyon yerine doğrudan splenektomi; profilaktik antibiyotik ve DVT için tam doz heparin", "Yatak istirahati, günlük Hb; stabilse oral antikoagülan ve NSAİİ ile analjezi, kontrol muayene gerekmez"]
  ],
  "x36": [
    ["Eritem ve ateş → sedasyon altında manuel redüksiyon, sonra elektif cerrahi", "Lökositoz yoksa strangülasyon dışlanır → analjezi ve redüksiyon denemesi", "Eritem, ateş → IV antibiyotik ve 24 saat gözlem; düzelmezse cerrahi"],
    ["Ağrı ve eritem olsa da ilk 24 saat içinde, sedasyon ve kuvvetle", "Laktat yüksek ama ateş yoksa, Trendelenburg pozisyonu ve buz uygulamasıyla", "BT’de barsak iskemisi olsa da hasta stabilse, analjezi ile"]
  ],
  "z37": [
    ["Evet; akım varsa torsiyon dışlanır, analjezi ve izlem", "Kısmen; 6 saat sonra tekrar Doppler ile karar verilir", "Hayır; ancak MR ile doğrulanmadan cerrahi yapılmaz"],
    ["Acil laparotomi ve ooforektomi (nekroz riski)", "Perkütan kist aspirasyonu ve analjezi (USG ile)", "Analjezi, 48 saat gözlem ve elektif kistektomi"]
  ],
  "y22": [
    ["Transüda", "Hemotoraks", "Belirlenemez"],
    ["Konjestif kalp yetmezliği, siroz, nefrotik sendrom", "Hipoalbüminemi, periton diyalizi, hipotiroidi, KKY", "Atelektazi, miksödem, siroz (hepatik hidrotoraks)"]
  ],
  "renal": [
    ["Agresif IV hidrasyon (taşı itmek için 3 L), spazmolitik; görüntüleme yalnız ateş varsa", "Ampirik IV antibiyotik (hematüri nedeniyle) ve analjezi; acil üreteroskopi planlanır", "Yalnız opioid (NSAİİ böbreğe zararlı), sıvı kısıtlama; görüntüleme 2 hafta sonra"],
    ["Taş 4 mm ve distal üreterde, ağrı tek doz NSAİİ ile kontrol altında", "Makroskopik hematüri, hafif hidronefroz ve öncesinde benzer atak öyküsü", "Ateşsiz, kreatinin normal, 5 mm taş; ağrı ikinci dozda geçmiş"]
  ],
  "s6": [
    ["IV adrenalin 1 mg bolus (hızlı, sulandırmadan)", "IV feniramin + metilprednizolon (hızlı puşe)", "SC adrenalin (deltoide; doz için karta bakın)"],
    ["Antihistaminik ve steroid verilip semptomlar geçince taburcu", "Ayağa kaldırma, oksijen, IV steroid ve 1 saat gözlem", "Beta bloker ile taşikardi kontrolü, oksijen, gözlem"]
  ],
  "x25": [
    ["CO periferik vazokonstriksiyon yapar; arteriyel kan gazında PaO₂ yeterli", "Pembe cilt sinyal parazitine yol açar; parmak yerine kulak probu yeterli", "CO methemoglobin oluşturur; metilen mavisi sonrası SpO₂ güvenilir olur"],
    ["COHb %5 üstü, baş ağrısı, bulantı, taşikardi ve sigara öyküsü", "Yalnız COHb >%50 ise; bilinç kaybı tek başına endikasyon değil", "Normobarik O₂ ile 30 dakikada düzelen baş ağrısı ve sersemlik"]
  ],
  "x21": [
    ["Naloksan 2 mg IV tek bolus, ardından ventilasyon (solunum düzelmezse)", "Hemen entübasyon (naloksan denemeden), sedasyon ve mekanik ventilasyon", "Flumazenil 0.2 mg IV + naloksan 0.4 mg (karışık alım şüphesi), sonra ventilasyon"],
    ["Naloksanla uyanan hasta 30 dakika izlenip kendi isteğiyle taburcu edilebilir", "Naloksan etkisi opioidden uzundur; tek doz sonrası 1 saat izlem yeterli", "Yoksunluk riskine karşı naloksan yerine metadon ile köprüleme ve taburcu"]
  ],
  "x26": [
    ["Muskarinik mantar zehirlenmesi; atropin, sıvı ve 24 saat gözlem", "Cortinarius (orellanin) zehirlenmesi; hemodiyaliz ve destek tedavisi", "Akut viral hepatit (aile içi bulaş); izolasyon, destek ve seroloji"],
    ["Muskarinik zehirlenme", "Gastrointestinal irritan", "Psilosibin zehirlenmesi"]
  ],
  "y36": [
    ["Sıcak bitkinliği; serin ortam, oral sıvı (1 L) ve parasetamol ile ateş düşürme", "Eforlu sıcak çarpması; IV dantrolen ve parasetamol, ıslak havlu ile soğutma", "Nöroleptik malign sendrom; bromokriptin, dantrolen ve yoğun bakım"],
    ["Metabolik alkaloz, hiperkalsemi, trombositoz", "Serebral venöz tromboz, pnömotoraks, perikardit", "Tiroid fırtınası ve akut aort diseksiyonu"]
  ],
  "y37": [
    ["Hemen 30 göğüs kompresyonu, ardından 2 soluk", "Heimlich ile akciğerdeki suyu boşaltıp soluk vermek", "Servikal yaka takıp hareket ettirmeden 112’yi beklemek"],
    ["Profilaktik antibiyotik ve steroid; akciğer grafisi normalse taburcu", "Tatlı su aspirasyonu için furosemid ve sıvı kısıtlaması; 1 saat gözlem", "Hipotermi (35,4 °C) için aktif ısıtma; SpO₂ düzeldiyse 1 saat sonra eve"]
  ],
  "y15": [
    ["Yarayı 5 dk silip primer sütürle kapatmak", "Povidon iyotla silip sargılamak", "Hidrojen peroksitle yarayı doldurmak"],
    ["Kuduz aşısı (0-3-7-14. gün); RIG yalnızca köpek 10 günlük gözlemde ölürse verilir", "Kuduz immünglobulini (RIG) IV tek doz; aşı kararı köpek 10 gün izlendikten sonra verilir", "Kuduz aşısı + RIG aynı enjektörde karıştırılarak gluteal bölgeye tek seansta"]
  ],
  "y47": [
    ["Nebül salbutamol ve ipratropium (20 dk arayla tekrar)", "Ampirik IV seftriakson, antipiretik ve nemli buhar tedavisi", "Nemlendirilmiş soğuk buhar ve antitussif şurup ile taburcu"],
    ["Bronşiolit, bakteriyel sinüzit, laringomalazi", "Akut otitis media, rinit, viral farenjit", "Astım atağı, pnömoni, spazmodik krup"]
  ],
  "y50": [
    ["Bebekte abdominal itme; çocukta parmakla süpürme", "Her yaşta yalnız sırta vurma; göğüs itme yapılmaz", "Çocukta baş aşağı sallama; bebekte göğüs kompresyonu"],
    ["Postüral drenaj ve fizyoterapi", "Nebül salbutamol ve steroid", "Antibiyotik ve kontrol grafisi"]
  ],
  "x12": [
    ["Glukagon depoları tükenmiştir; glukagon infüzyonu ve oral beslenme", "Böbrek yetmezliği insülin direnci yapar; hidrokortizon ve dekstroz", "Sülfonilüre etkisi uzamıştır; tekrarlayan %50 dekstroz bolusu ve taburcu"],
    ["Oktreotid", "Dekstroz", "Beslenme"]
  ],
  "m1": [
    ["İnsülin bolus 0,1 U/kg ve sıvı; K’yi insülinle birlikte izlemek", "Bikarbonat (pH <7,2 olduğu için) ve sıvı; ardından insülin", "Sıvı kısıtlaması (beyin ödemi riski) ve hemen insülin infüzyonu"],
    ["Asidoz düzelince K yükselir; insülinle birlikte K beklenebilir", "İnsülin K’yi hücre dışına çıkarır; K replasmanı insülinden sonra yapılır", "Total vücut K’si normaldir; replasman yalnız K <2,5 ise gerekir"]
  ],
  "y41": [
    ["Erken intrauterin gebelik: 48 saat sonra β-hCG ve USG tekrarı ile izlem", "Düşük tehdidi: progesteron desteği, yatak istirahati ve 1 hafta sonra USG", "Pelvik inflamatuvar hastalık: IV seftriakson; doksisiklin ve metronidazol"],
    ["İndirekt Coombs takibi", "IV immünglobulin (IVIG)", "Folik asit desteği"]
  ],
  "x28": [
    ["Kolik tarzı ağrı, ishal, idrar tetkikinde lökosit; düz karın grafisi", "Ateşin 39 °C üzeri olması, kusma, CRP; ayakta direkt karın grafisi", "Murphy bulgusu, kostovertebral hassasiyet, hematüri; sintigrafi (HIDA)"],
    ["Analjezi ve 24 saat aktif izlem", "Perkütan drenaj ve antibiyotik", "Kolonoskopi ve antibiyotik"]
  ],
  "x8": [
    ["Alın korunmuşsa (kaş rahatça kaldırılabiliyorsa) periferik (Bell) felci; alın tutulmuşsa merkezi neden", "Kulak arkası ağrısı varsa (mastoid bölgede) merkezi neden; ağrı yoksa periferik (Bell) felci", "Göz kapanmıyorsa (lagoftalmi) merkezi neden; yalnız ağız köşesi düşükse periferik (Bell) felci"],
    ["Asiklovir tek başına (800 mg 5×1, 7 gün), göz koruması", "Metilprednizolon 1 g IV (3 gün) ve acil MR, göz kapatma", "Prednizolon (60 mg) ancak 1 hafta sonra düzelme yoksa başlanır"]
  ],
  "y10": [
    ["Önce kranial BT, ardından LP ile BOS kültürü alınır; antibiyotik BOS sonucuna göre başlanır (etken netleşsin diye)", "Kan kültürü ve LP sonrası, BOS Gram boyamasına göre hedefe yönelik IV antibiyotik başlanır; steroid verilmez", "Ampirik IV antibiyotik başlanır; deksametazon ancak BOS’ta pnömokok üremesi gösterildikten sonra eklenir"],
    ["Seftriakson 1 g tek doz (meningokok); tüm hastalarda ampisilin ve gentamisin eklenir", "Ampisilin 2 g + gentamisin (Listeria ve gram negatif); seftriakson yalnız kültür pozitifse", "Meropenem 1 g + linezolid (geniş spektrum); 50 yaş altında ampisilin eklenir"]
  ],
  "y14": [
    ["Yalnız Td/ Tdap (son doz 5 yıldan eskiyse), TIG gerekmez", "Tetanus immünglobulini 250 IU IM tek başına, aşı 1 ay sonra", "Td/ Tdap + tetanus immünglobulini 250 IU aynı enjektörde karıştırılarak"],
    ["İnen flask paralizi, pitozis, diplopi, disfaji", "Ateş, ense sertliği, fotofobi, Kernig bulgusu", "Ritmik klonik nöbetler, bilinç kaybı, postiktal konfüzyon"]
  ],
  "ab_pil": [
    ["Belirgin semptom yoksa 24 saat evde izlem; dışkıda pil takibi, grafi yalnız ateş çıkarsa", "Toraks BT (kontrastsız) ile pilin yerini doğrula; yemek borusundaysa 24 saat içinde elektif endoskopi", "Acil direkt grafi; pil yemek borusundaysa nazogastrik tüple mideye itip dışkıda takip"],
    ["Mıknatıslar alkalen pil gibi elektrik akımı oluşturmaz: asemptomatikse ayaktan izlem, bir hafta içinde dışkıda takip yeterlidir", "Mıknatıslar mide asidinde çözünüp toksik metal salar: şelasyon tedavisi (DMSA) ve ağır metal düzeyi takibi gerekir", "Birden fazla mıknatıs birbirine yapışıp tek cisim gibi davranır: laksatif ve lifli diyetle geçişi hızlandırıp grafiyle izlem"]
  ],
  "ab_cevizi": [
    ["GKS ve nörolojik muayene, kafatası grafisi (ön-arka/ yan); kırık yoksa 4 saat gözlem ve taburculuk", "GKS ve nörolojik muayene; alkol etkisi geçene kadar 6 saat gözlem, düzelmezse kafa BT planlanır", "GKS 14 hafif kafa travması sayılır; servikal koruma gereksiz, antiemetik ve analjezi verildikten sonra taburcu"],
    ["Gece 2 saatte bir uyandırılması zorunlu; baş ağrısı için tramadol, ertesi gün kontrol BT ve 48 saat sonra uçuş serbest", "Normal BT ile geç komplikasyon beklenmez; yazılı uyarı yerine sözlü bilgi yeterli, ertesi gün normal aktiviteye dönüş", "Taburculuk için 24 saat gözlem zorunludur; yatışta 4 saatte bir kontrol BT, taburculukta rutin antiepileptik profilaksi"]
  ],
  "ab_yuzuk": [
    ["Önce dijital blok ve yüzük kesici (her durumda ilk seçenek); kesim sonrası parmak ılık suda bekletilir, nörovasküler muayeneye ise gerek yoktur", "Önce parmağı ılık suya batırıp vazodilatasyon sağlamak; ardından sabunla döndürerek güçlü çekme, başarısızsa ertesi gün el cerrahisi", "Önce turnike ile parmak tabanını sıkıp ödemi azaltmak; ardından zorla çevirerek çıkarma, başarısızsa parmak ucuna insizyon"],
    ["Parmak elevasyonu ve soğuk uygulama ile 1 saat izlenir", "Ödem azalana kadar ip yöntemi tekrarlanır, sonra kesilir", "El cerrahisi konsültasyonu beklenir, yüzük kesilmez"]
  ],
  "ab_panik": [
    ["Kâğıt torbaya soluma ile CO₂ yükseltmek; tetani düzelince organik tetkik yapmadan doğrudan psikiyatriye yönlendirmek", "Hemen IV diazepam 10 mg ve yatış; SpO₂ %99 olduğu için EKG ve laboratuvar tetkiki gereksizdir", "Tetani nedeniyle IV kalsiyum glukonat ve magnezyum; ardından kafein kesilerek taburculuk"],
    ["Atakların kalp kaynaklı olabileceğini söyleyip efor testi istemek, alprazolam 1 mg günde üç kez reçete etmek; psikiyatri yönlendirmesi gereksiz", "Kâğıt torbaya soluma tekniğini öğretmek, kafeini enerji içeceğiyle değiştirmek; atak olursa her seferinde acile başvurması gerektiğini anlatmak", "Uzun süreli benzodiazepin (klonazepam) reçete edip kafeini azaltmak; SSRI ve bilişsel davranışçı tedavi gereksiz, atak tekrarlarsa doz artırımı"]
  ],
  "ab_kulak": [
    ["Önce cımbızla canlı böceği yakalamak (hareketliyken daha kolay), sonra kanalı antibiyotikli damla ile yıkamak", "Önce kanala hidrojen peroksit damlatmak (böceği dışarı itmek için), sonra soğuk su ile irrigasyon", "Önce aspiratörle böceği canlıyken vakumlamak, başarısızsa sabah KBB polikliniğine yönlendirmek"],
    ["Rutin oral antibiyotik (amoksisilin-klavulanat) ve 1 hafta sonra odyometri", "Kanalın alkollü damlayla yıkanması; zar muayenesi ancak ağrı sürerse yapılır", "Böcek tamamen çıktıysa muayene gerekmez; steroidli damla ve analjezi verilir"]
  ],
  "ab_kaynak": [
    ["Akut açı kapanması glokomu: topikal timolol, pilokarpin, IV asetazolamid ve acil oftalmoloji; bilateral göz içi basıncı ölçümü", "Fotokeratit (ark gözü): topikal steroidli damla, sıkı göz pansumanı (48 saat), evde kullanmak üzere topikal anestezik damla reçetesi", "Retina fotik hasarı (solar retinopati): acil fundus muayenesi, sistemik steroid ve lazer tedavisi için oftalmoloji yatışı"],
    ["Evde topikal anestezik damlayı ağrı oldukça kullanmak, gözleri sıkıca kapatıp pansumanla 3 gün açmamak; kontrol gerekmez", "Topikal steroidli antibiyotik damla 2 saatte bir, kontakt lens takarak korneayı korumak; 1 hafta sonra oftalmoloji", "Suni gözyaşı ve oral analjezik; ağrı geçer geçmez maskesiz kısa süreli kaynak işine dönebilir, kontrol gerekmez"]
  ],
  "ab_kasap": [
    ["Beyin BT ve EEG (nöbet ayırımı); öykü kan görmeye bağlı olsa da ilk senkopta rutin nörolojik görüntüleme gerekir", "Troponin, D-dimer ve ekokardiyografi; öykü tipik olsa da 40 yaş üstü her senkopta kardiyak yatış ve 24 saat monitör gerekir", "Vazovagal tablo tipik olduğu için EKG gerekmez; ortostatik yakınması için IV sıvı verip ayağa kalkınca taburcu"],
    ["Prodromda hemen ayağa kalkıp yürümek, tuz kısıtlaması; beta bloker (metoprolol) ile tekrar önleme ilk basamaktır", "Fludrokortizon ve midodrin ile ilk basamak ilaç tedavisi; sıvı kısıtlaması ve kalıcı kalp pili değerlendirmesi", "Kan görmeye alışmak için tetikleyiciye maruz kalma, kafein kısıtlaması; ilk atakta implante loop kaydedici takılması"]
  ],
  "ab_rakı": [
    ["Anafilaksi: IM adrenalin 0,5 mg, IV antihistaminik ve steroid; metronidazole alerji kaydı, ürtiker olmasa da tam tedavi edilir", "Akut alkol intoksikasyonu: IV tiamin, %5 dekstroz, metadoksin; metronidazol sürdürülür, ayaktan gözlem", "Feokromositoma krizi: alfa bloker (fentolamin), ardından beta bloker; plazma metanefrin ve sürrenal BT"],
    ["Yalnız ilaç alımından sonraki ilk 6 saat; dozlar arası serbest", "Tedavi süresince; son dozdan sonra beklemeye gerek yoktur", "Tedavi bitiminden sonra 2 hafta; tedavi sırasında az miktar serbest"]
  ],
  "ab_yumurta": [
    ["Dehidratasyon değerlendirmesi, IV sıvı; salmonella şüphesinde tüm hastalara 5 gün oral siprofloksasin ile taşıyıcılık önlenir", "Dışkı kültürü sonuçlanana kadar ishali kesmek için loperamid ve oral sıvı; ateş geçmezse ampirik antibiyotik başlanır", "Oral alımın tamamen kesilmesi (bağırsak istirahati), IV sıvı ve probiyotik; ateş nedeniyle kan kültürü ve kolonoskopi"],
    ["Günde 10’dan fazla ishali olan, ateşi 38 °C üzeri olan tüm sağlıklı erişkinler ve spor yapanlar", "Yalnız kanlı ishal olanlar; bakteriyemi veya immünsüpresyon antibiyotik endikasyonu oluşturmaz", "Taşıyıcılığı önlemek için gıda çalışanları, sporcular ve aile içi temaslı tüm bireyler"]
  ],
  "ab_enerji": [
    ["Monitör, EKG; ajitasyon için IM haloperidol 10 mg ve fiziksel kısıtlama; elektrolit, glukoz ve CK gerekmez", "Monitör, EKG; dar QRS taşikardi için önce adenozin, yanıtsızsa senkronize kardiyoversiyon; sedasyon kesinlikle verilmez", "Mide lavajı ve aktif kömür; taşikardi için IV verapamil, ajitasyon için fiziksel kısıtlama ve gözlem"],
    ["Sinüs taşikardisi 120 üzeri, el titremesi, bulantı ve midriyazis", "Hiperkalemi, bradikardi, hipotermi ve solunum depresyonu", "Hipertansiyon 150/90, poliüri, uykusuzluk ve hafif kusma"]
  ],
  "ab_ari": [
    ["İğneleri cımbızla tek tek sıkarak çıkar; anafilaksi yoksa oral antihistaminik ve soğuk kompres ile taburcu et", "İğneleri yerinde bırak (kendiliğinden düşer); profilaktik IM adrenalin ve IV steroid, 2 saat gözlem", "İğneleri kazıyarak uzaklaştır; koyu idrar nedeniyle sıvı kısıtlaması ve furosemid ile idrar takibi"],
    ["Spesifik IgE ve triptaz; antihistaminik ve steroid, 2 saat sonra taburcu", "CK ve kreatinin; sıvı kısıtlaması, furosemid ile idrar takibi, ayaktan", "Hemogram ve CRP; profilaktik antibiyotik (çoklu yara), 6 saat gözlem"]
  ],
  "ab_zeytin": [
    ["Öksürmesini teşvik etmek; bilinç kaybolursa abdominal itme", "Parmakla körlemesine süpürme; başarısızsa sırta vurma", "Göğüs itme (ayaktayken); bilinç kaybında ağız içi yoklama"],
    ["Semptomsuz ise değerlendirme gerekmez; boğaz ağrısı için analjezik ve yumuşak diyetle taburculuk", "Rutin acil bronkoskopi ve profilaktik antibiyotik; karın muayenesi ancak ağrı varsa yapılır", "Yalnız akciğer grafisi; normal ise taburcu, abdominal itme organ yaralanması yapmaz"]
  ],
  "ab_lokma": [
    ["Buzlu su (0–5 °C) ile 30 dakika soğutma; diş macunu/yoğurt uygulanmaz; tüm büller patlatılır", "Serin akan su altında yalnızca 5 dakika; ardından gümüş sülfadiazin sürülür ve bül tavanları rutin alınır", "Ilık (35–40 °C) su ile 20 dakika; diş macunu soğutma sağlar; bül iğneyle boşaltılıp sarılır"],
    ["Yalnız %20 üzeri tam kat yanıklar; el/ eklem/ yüz yanıkları ve elektrik yanıkları acilde pansumanla ayaktan izlenir", "Ağrısı en şiddetli olan yüzeyel yanıklar; kimyasal yanıklar ise bol suyla yıkandıktan sonra yönlendirilmeden taburcu edilir", "Yalnızca inhalasyon yanığı ve %50 üzeri vücut yüzeyi; çocuk ve yaşlıda eşik aynıdır, özel bölge önemsizdir"]
  ],
  "ab_spin": [
    ["Gecikmiş kas ağrısı (DOMS): NSAİİ, masaj ve dinlenme; idrar rengi dehidratasyona bağlı", "Rabdomiyoliz: CK, kreatinin; erken furosemid ve sıvı kısıtlaması (ödem riski)", "Derin ven trombozu: bilateral Doppler USG, D-dimer ve DMAH ile antikoagülasyon"],
    ["Hipokalemi, hipofosfatemi, metabolik alkaloz ve polisitemi", "Pulmoner emboli, aort diseksiyonu, pankreatit, menenjit", "Hiperglisemi, karaciğer yetmezliği, perikardit, inme"]
  ],
  "ab_antib": [
    ["Kırmızı bayrak sorgusu ve muayene; Centor 0 olsa da evdeki amoksisilinle 5 günlük tedaviyi tamamlatmak", "Hızlı strep testi, CRP, akciğer grafisi; sonuç beklenirken ampirik makrolid başlayıp kontrole çağırmak", "Muayene ve viral ÜSYE tanısı; bakteriyel süperenfeksiyonu önlemek için profilaktik azitromisin 3 gün"],
    ["Antibiyotikler hem virüs hem bakteriye etkilidir ama direnç yaratabilir; kalan ilaçlar bir sonraki soğuk algınlığı için kapalı kutuda saklanır", "Yarım kalan antibiyotikler eşleştirilerek tamamlanabilir; ateş çıkarsa evdeki en geniş spektrumlu olanla kendi başına başlaması anlatılır", "Direnç yalnızca hastanede gelişir, ayaktan kullanım güvenlidir; kalan ilaçlar çöpe atılır, belirtiler 2 gün sürerse antibiyotiğe başlaması anlatılır"]
  ]
};

export const HARD_QUIZ = [
  ["15 dakika", "20 dakika", "30 dakika"],
  ["50", "40", "100"],
  ["Ailede inme öyküsü varlığı", "Önceki migren atakları", "Sigara içme süresi ve miktarı"],
  ["Kültür sonucu çıktıktan sonra", "Laktat 4 mmol/L üzerine çıkınca", "Sıvı tedavisi tamamlandıktan sonra"],
  ["İnsülin ve dekstroz", "Sodyum bikarbonat", "Salbutamol nebül"],
  ["80–100/dk", "120–140/dk", "60–80/dk"],
  ["1 mg", "0,1 mg", "2 mg"],
  ["Saçlı deride şişlik", "Kısa süreli baş ağrısı", "Yüzde yüzeyel sıyrık"],
  ["Ajitasyon, taşikardi, midriyazis ve terleme", "Koma, hipertermi, geniş pupil ve kuru cilt", "Salivasyon, lakrimasyon, miyozis, bradikardi"],
  ["A-C-B-D-E", "D-A-B-C-E", "B-A-C-D-E"],
  ["Akciğer grafisinde mediasten kayması ile", "Toraks BT ile, dekompresyon öncesinde", "Arteriyel kan gazında hipoksemi ile"],
  ["Uygulama basıncı", "Distal nabız", "Turnike genişliği"]
];
