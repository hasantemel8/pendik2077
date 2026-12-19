# POCUS Simülatörü – Teknik Şartname (kitaplardan derlenmiş)

**Kaynaklar ve kısaltmalar** (sayfa numaraları **PDF sayfa** numarasıdır; Reardon'da kitap sayfası = PDF − 13):

| Kısaltma | Kitap | Durum |
|---|---|---|
| **REA** | Reardon, Ma, Mateer – *Pocket Atlas of Emergency Ultrasound* 2. bs. (2017) | Ana görüntü atlası; metni kısa, görüntüsü bol |
| **CON** | Connolly ve ark. – *Emergency Point-of-Care Ultrasound* 2. bs. (2017) | En ayrıntılı metin ve eşik değerler |
| **UTM** | Schmidt/Hofer – *Ultrasound Teaching Manual* 3. bs. | Fizik, artefaktlar, normal değer tablosu (s.134) |
| **BLA** | Blaivas – *Ultrasound Program Management* (2018) | Prob/cihaz özellikleri, simülatör gereksinimleri; görüntü anatomisi yok |
| **TIN** | Tintinalli 9e (2019) | Yalnızca birkaç doğrulama |
| — | *ESSENTIAL ECHOCARDIOGRAPHY.pdf* | **Dosya 0 bayt (boş/bozuk), kullanılamadı.** Kardiyak bölüm REA + CON'dan yazıldı. |

Klasörde başka USG/eko kitabı yok (ATLS, Broder, Radiology Assistant vb. genel radyoloji/travma; yalnızca TIN'den kısa doğrulama alındı).

> **[GENEL]** etiketi: kitaplarda sayısal karşılığı bulunamayan, standart fizik bilgisi olarak eklenmiş değer. Simülatör parametresi olarak kullanılabilir, ama kitap kaynaklı değildir.

---

## 1. Fizik ve ekranda görüntü oluşumu

### 1.1 Temel ilkeler
- Ses hızı yumuşak dokuda 1540 m/s kabul edilir. Derinlik formülü d = v·t/2 (CON s.22–23). UTM'ye göre dokulardaki hızlar birbirine çok yakın: karaciğer 1549, dalak 1566, kas ~1568, kemik 3360 m/s. Bu yüzden tek ortalama hızla yapılan derinlik hesabı neredeyse doğru çıkar (UTM s.8).
- Puls süresi yaklaşık 1 µs, dinleme süresi 100–300 µs. Kare hızını derinlik ve tarama çizgisi sayısı belirler: **derinlik artınca kare hızı düşer** (CON s.22–23). Kardiyak preset >20 kare/sn ister (CON s.62).
- **Ekojenite (yansıtıcılık), fiziksel yoğunluk değildir.** Belirleyici olan empedans uyumsuzluğunun sayısıdır. Yağlı karaciğer, BT'de daha az yoğun görünmesine rağmen USG'de daha **parlaktır** (UTM s.9).
- **Speküler yansıtıcılar** (diyafram, böbrek kapsülü, damar duvarı) yalnızca ışına **90°** dik olduklarında parlak görünür. Eğik duvar sönükleşir. Örnek: aort duvarı yalnızca ışına dik olan kesimlerde net görünür (CON s.24, Şekil 1.3).
- **Diffüz yansıma ve saçılma**, solid organlara özgü **taneli doku (speckle / echo texture)** görünümünü oluşturur. Komşu organların göreceli parlaklığı da buradan gelir (CON s.24, Şekil 1.4). 5 MHz'de dalga boyu yaklaşık 0,3 mm (CON s.24).
- **Zayıflama (attenuation)** üç yolla olur: yansıma, saçılma ve emilim. Yumuşak dokuda en büyük pay emilimdir. Saçılma frekansla belirgin artar. TGC bu kaybı derinliğe göre dengeler (CON s.25). [GENEL] Yumuşak dokuda yaklaşık 0,5–0,7 dB/cm/MHz; sıvı (safra/idrar/kan) yaklaşık 0,05–0,2; kemik ve hava ise neredeyse tam yansıtır/zayıflatır. BLA s.256 düzenleyici hesaplarda 0,3 dB/cm·MHz'lik "derating" değeri kullanır.
- Hava ve kemikte **total yansıma** olur, arkalarında görüntü oluşmaz (akustik gölge) (UTM s.8).

### 1.2 Ekojenite sıralaması (kitaplarla doğrulanmış)
Parlaktan koyuya:
1. **Kemik korteksi / kalsifikasyon / taş / hava–doku arayüzü**: parlak beyaz çizgi ve arkasında gölge (UTM s.17; REA s.32).
2. **Böbrek sinüsü** (yağ, damar, toplayıcı sistem duvarları): kortekse göre belirgin hiperekoik (UTM s.49; CON s.189 "highly echogenic central region").
3. **Pankreas**: gençte karaciğere yakın, yaşla ve obezitede giderek daha **hiperekoik** olur (UTM s.31–32).
4. **Karaciğer ≈ dalak**: ince, homojen, orta gri speckle. Yağlı karaciğer daha parlaktır (UTM s.9). *Dalak ≥ karaciğer ilişkisi bu kitaplarda açıkça yazmıyor* [GENEL: dalak genelde karaciğerle eş veya hafif hiperekoiktir].
5. **Böbrek korteksi**: UTM'ye göre normalde karaciğerle **izoekoik**, korteks kalınlığı ≥1,3 cm (s.49). CON'a göre karaciğerden **hafif daha az** ekojenik (s.190, Şekil 15.2c). Korteks karaciğerden parlaksa medikal böbrek hastalığı düşünülür (UTM s.52–53; CON s.196).
6. **Kas / psoas, medüller piramitler**: hipoekoik. Piramitler korteks ile sinüs arasında "inci dizisi" gibi koyu üçgenlerdir; kist ya da kaliks ile karıştırılmamalıdır (UTM s.49; CON s.188).
7. **Sıvılar** (kan, idrar, safra, BOS, plevral/perikardiyal sıvı, asit, kist): **anekoik, yani siyah** (UTM s.9). Pıhtılaşmış kan gri ve ekojeniktir (CON s.97, s.111).

### 1.3 Artefaktlar: ekranda nasıl görünürler
| Artefakt | Görünüm | Kaynak |
|---|---|---|
| **Temiz akustik gölge** (taş, kemik) | Yansıtıcının hemen arkasında homojen, **koyu siyah**, kenarları keskin bant; görüntü dibine kadar iner | REA s.32 (Şek. 1-13); UTM s.17; CON s.182 |
| **Kirli gölge** (bağırsak gazı) | Gölge içinde açık gri, düzensiz yankılar ve parlak yüzey çizgisi; "kirli", heterojen | REA s.33 (Şek. 1-14); CON s.182 (WES'e karşı) |
| **Posterior akustik güçlenme** | Sıvı dolu yapının (mesane, safra kesesi, kist, büyük damar) **arkasındaki doku parlak** görünür; yapının genişliğinde dikey parlak sütun oluşur | UTM s.18; REA s.34 (Şek. 1-16); CON s.105, s.193 |
| **Reverberasyon / A-çizgileri** | Güçlü yansıtıcıya paralel, **eşit aralıklı** yatay parlak çizgiler; aralık = cilt ile yansıtıcı arası mesafe. Mesane ön duvarında ve plevrada görülür | UTM s.18; REA s.35, s.56; CON s.30 |
| **Kuyruklu yıldız / B-çizgisi** | Plevra hattından çıkan, **lazer gibi dikey**, **ekranın dibine kadar sönmeden** inen, kaymayla senkron hareket eden parlak çizgi; A-çizgilerini siler. Z-çizgileri ise birkaç cm sonra söner | CON s.30, s.37; REA s.131 |
| **Ayna (mirror) görüntüsü** | Diyaframın **üzerinde** karaciğer/dalak dokusunun (bazen İVK'nın) kopyası görünür. **Normal bulgudur**: akciğer havalı demektir. Plevral sıvı varsa kaybolur, yerine siyah alan gelir | UTM s.19; REA s.36, s.135; CON s.97, s.100 |
| **Kenar (edge/refraksiyon) gölgesi** | Yuvarlak kistik yapıların (safra kesesi, aort, damar) **yan kenarlarından** aşağı inen ince, koyu, dikey gölge. Taş gölgesiyle karıştırılmamalıdır | UTM s.19; REA s.34 (Şek. 1-15); CON s.178 |
| **Yan lob (side lobe)** | Anekoik bir boşluğun içine (mesane, kese) projekte olan **yay şeklinde**, soluk, sahte yankı | UTM s.20; REA s.36; CON s.200 |
| **Kesit kalınlığı artefaktı** | Işına teğet duvar bulanık ve kalın görünür; mesane/kese tabanında sahte çamur (sludge) izlenimi verir | UTM s.18 |
| **Gaz dağılımı** | Bağırsak gazı aortu kısmen kapatır | REA s.35 (Şek. 1-17) |
| **Twinkle** (power Doppler) | Böbrek veya UVJ taşında renkli titrek sinyal | CON s.193 |

### 1.4 Kontrollerin etkisi
- **Gain**: Fazla gain, olmaması gereken yerlerde yankı yaratır ve doku ayrımını bozar. Az gain görüntüyü karartır (REA s.24–25). Kural olarak gain, **damar ve mesane içi tam siyah** görünecek şekilde ayarlanır (CON s.93, s.105, s.193). Mesane muayenesinde gain genellikle **düşürülür** (CON s.105).
- **TGC**: Yakın ya da uzak alanın yanlış ayarı o bölgedeki yapıları gizler (REA s.26–27). Mesane arkasındaki güçlenmeyi dengelemek için **far gain düşürülür** (CON s.107, s.193).
- **Derinlik**: Hedef yapının tamamını içeren en küçük derinlik seçilir. Çok sığ olursa yapı kesilir, çok derin olursa ekran boşa gider (REA s.22–23; CON s.23). Zoom piksel büyütür ve derinliği azaltmaktan daha az keskindir (REA s.24).
- **Frekans**: Yüksek frekans çözünürlüğü artırır, penetrasyonu azaltır. Kural: yeterli derinliğe ulaşan en yüksek frekans (CON s.25; UTM s.11). 1,9 MHz görüntü "taneli ve pikselli", 5 MHz görüntü daha pürüzsüzdür (REA s.30–31).
- **Fokus**: Lateral çözünürlük fokal zonda en iyidir. Ekranın yanında ok ile gösterilir (REA s.21).
- **Dinamik aralık**: Kardiyak presette düşük tutulur; kan ve endokard arasında sert kontrast oluşur (CON s.62). Aort muayenesinde orta–düşük aralık önerilir. Yüksek aralıkta trombüs daha iyi görünür, düşük aralıkta duvar daha iyi seçilir (CON s.88–90).
- **Doku harmoniği, spatial compounding, speckle reduction** görüntüyü iyileştirir (REA s.21, s.28).

### 1.5 Problar
| Prob | Frekans | Görüntü şekli | Kullanım | Kaynak |
|---|---|---|---|---|
| Konveks (curvilinear) | 2–6 MHz (abdomen; merkez 3,5–3,75) | "Kahve filtresi" yelpaze; yakın alanda dar yay | FAST, aort, kese, böbrek, mesane | REA s.16 (3–3,5 MHz); UTM s.11; BLA s.175–176 |
| Phased array (sektör) | 2–8 MHz (kardiyak 2–3,5) | Tepesi noktasal üçgen; yakın alan çözünürlüğü kötü, uzak alanda çizgi seyrek | Kalp, İVK, obez hastada FAST | REA s.14; UTM s.11; BLA s.176 |
| Lineer | 5–13 MHz (7,5–10) | Dikdörtgen | Plevra (kayma), havayolu/ETT, damar | REA s.18; BLA s.175; CON s.29, s.346 |
| Mikrokonveks | 2–8 MHz | Küçük yelpaze | Akciğer tek prob olarak, sublingual havayolu | CON s.29, s.346 |
| Endokaviter | 5–13 MHz | Dar yay | OB/GYN | REA s.19; BLA s.176 |

### 1.6 Muayeneye göre tipik derinlik
| Muayene | Derinlik | Kaynak |
|---|---|---|
| RUQ (Morison) | Başlangıç ~15 cm | CON s.97 |
| LUQ | Çoğu zaman <15 cm | CON s.98 |
| Suprapubik | ~15 cm | CON s.102 |
| Subksifoid kardiyak | ~20 cm (örnekte 18 cm) | CON s.107–108 |
| Kardiyak genel | 15–16 cm; obezde apikal/subkostal >25 cm | CON s.62 |
| Plevra / kayma | ~5 cm (REA); 4–8 cm (CON) | REA s.61, s.127; CON s.29 |
| B-çizgisi / akciğer tabanları | 10–15 cm (REA); ≥15 cm (CON) | REA s.127; CON s.29–30 |
| Aort | Vertebra cisminin hemen altına kadar, fokus damar düzeyinde | CON s.88 |

---

## 2. Ekran ve yön konvansiyonları
- **Abdominal/radyolojik konvansiyon**: Ekrandaki marker (nokta/logo) **sol üstte** durur. Sagittal/longitudinal kesitte prob işareti **hastanın başına** bakar, yani **ekran solu = kranial**. Transvers kesitte işaret **hastanın sağına** bakar, yani **ekran solu = hastanın sağı** (ayaklardan bakış) (REA s.20; UTM s.21; CON s.53).
- **Kardiyak konvansiyon**: Marker **ekranın sağında** durur (REA s.20; CON s.53–54). Aynı prob pozisyonu iki presette birbirinin **ayna görüntüsünü** verir (CON s.54, Şekil 4.1). Birçok kullanıcı tüm probları tek yöne sabitler (CON s.53).
- **Kitaplar arası fark, subksifoid görüntü**: REA (kardiyak preset) marker'ı hastanın **soluna** koyar (s.76). CON FAST bölümü (abdominal preset) marker'ı hastanın **sağına** koyar (s.107). İkisinde de ekranda aynı görüntü çıkar: karaciğer üstte, RV/RA ekrana en yakın tarafta.
- **İVK longitudinal**: REA'ya göre marker ayaklara (abdominal preset ile), kardiyologlar başa doğru koyar (s.80). CON Tablo 5.2'de marker başa (long) ya da hastanın soluna (transvers) doğrudur (s.63).
- **Kardiyak eksenler**: Uzun eksen saat 10–4 hattında (sağ omuz → sol kalça), kısa eksen saat 2–8 hattındadır (REA s.75; CON s.53, s.59).
- **Uygulama önerisi**: Simülatörde preset değişince ekran yatayda aynalanmalı ve marker noktası sol ↔ sağ yer değiştirmelidir.

---

## 3. Muayeneler

### 3.1 FAST: Sağ üst kadran (RUQ / Morison)
- **Prob ve hasta**: Konveks 2,5–5 MHz (obezde phased array) (CON s.97; REA s.61). Hasta sırtüstü.
- **Yerleşim**:
  - REA: orta aksiller hat (MAL), **8.–11. kosta aralıkları**, oblik plan, işaret **sağ arka aksillaya** dönük. Kraniale açılandırılarak diyafram görülür. Sonra koronal plana çevrilip (işaret kraniale) kaudale kaydırılır ve parakolik oluk/pararenal alan taranır (s.45).
  - CON: başlangıç **ön aksiller hat**, kostalara paralel plan, işaret **posterior ve kraniale**. Morison genellikle **7.–9. kosta aralıkları** hizasındadır; her seviyede fan yapılır (s.97).
  - UTM: sağ ön aksiller hat (s.114).
  - Kitaplar arası fark: REA MAL'den başlar, CON ve UTM ön aksiller hattan. Simülatörde ön aksiller–orta aksiller hat arasında 7.–11. aralıkların tamamı geçerli pencere sayılmalıdır.
- **Görüntü** (abdominal konvansiyon; ekran solu = kranial, üst = lateral cilt):
  - Yakın alan (0–3 cm): cilt, ciltaltı ve interkostal kas bantları; kosta denk gelirse dikey siyah gölgeler (CON s.99e).
  - Orta alan: **karaciğer** ince homojen orta gri dokuda; içinde siyah portal/hepatik damar kesitleri. Portal dalların duvarı hiperekoik "set" gibidir, hepatik venlerin duvarı görünmez (UTM s.37).
  - **Ekran solunda** kavisli, parlak beyaz **diyafram** çizgisi; üzerinde **ayna görüntüsü** (karaciğer dokusu kopyası) (CON s.97–98, Şek. 8.2).
  - **Ekran sağ/orta–derinde** (~8–12 cm) **sağ böbrek**: hiperekoik kapsül ve sinüs, hipoekoik korteks ve piramitler. Karaciğer ile böbrek arasında ince parlak çizgi = **Morison poşu** (potansiyel boşluk).
  - En derinde (12–15 cm) psoas ve vertebra gölgesi (CON s.98, Şek. 8.2).
- **Taranacak dört boşluk** (yukarıdan aşağı): plevral → subfrenik → hepatorenal (Morison) → böbrek alt kutbu/parakolik oluk (CON s.97–98, Şek. 8.1).
- **Patoloji**:
  - Serbest sıvı **siyahtır, duvarı yoktur**, doku planlarını izleyen **"sivri" (pointy)**, köşeli şekiller yapar (CON s.98, s.111).
  - Sıvı en sık **Morison'da** toplanır: pozitif FAST'ların **>%60'ında** RUQ'da sıvı vardır (CON s.97). Sırtüstü hastada sıvı Morison, sol subfrenik alan, parakolik oluklar ve pelvise toplanır. Pelvis en derin noktadır ama sıvı Morison'da daha kolay görülür (REA s.43). UTM'ye göre lordoz nedeniyle Douglas ve kranial periton boşluğu toplanma yerleridir; sıvı orta hattan laterale kayar (s.114).
  - Morison'da saptanabilen en az hacim **~250 mL** (CON s.96).
  - **Hemotoraks**: diyafram üstünde siyah şerit görülür, ayna görüntüsü kaybolur, göğüs duvarı ve omurga görünür hale gelir, atelektatik akciğer "dil" gibi sallanır (REA s.63; CON s.98).
  - **Taze kan anekoik**, **pıhtı hafif ekojen ve gri** (REA s.64, Şek. 2-16). Pıhtı omentum/yağ ile karışabilir; yanında siyah "tell-tale" sıvı aranmalıdır (CON s.97, s.111). Deneyimli göz asidin mutlak anekoikliğini kanın hafif ekojenitesinden ayırabilir (CON s.110).
- **Tuzaklar**:
  - **Perirenal yağ**: bilateraldir, iplikli yağ dokusu ekosu verir, dekübitusla değişmez, vücut yapısına uyar (CON s.111, Şek. 8.10).
  - **İVK**: tübüler yapıdır ve sağ atriyuma kadar izlenebilir (CON s.98; REA s.70).
  - **Safra kesesi**: duvarı vardır ve yuvarlaktır (CON s.98).
  - Pozitif Morison bulunsa da perikard ve plevra yine bakılmalıdır (CON s.98).

### 3.2 FAST: Sol üst kadran (LUQ / splenorenal + subfrenik)
- **Yerleşim**:
  - REA: **arka aksiller hat, 7.–9. aralıklar**, oblik, işaret sol arka aksillaya; kraniale açılandırılır; sonra koronal plana geçilip kaudale inilir (s.50).
  - CON: orta–arka aksiller hat arası; "operatörün parmak boğumları neredeyse sedyeye değer"; plan kostalara paralel, işaret kraniale (s.98).
  - UTM: sol arka aksiller hat, öne doğru açılandırma (s.115).
  - Dalak penceresi karaciğerden çok daha küçüktür (REA s.61). Ekspiryumda bakmak akciğer gölgesini azaltır. "Perde (curtain)" manevrası işe yarar (UTM s.73).
- **Görüntü**: ekran solunda diyafram ve ayna görüntüsü; ortada **dalak** (karaciğere benzer homojen doku, ~4 × 7 × 11 cm; "4711" kuralı, uzun eksen 13 cm'ye kadar normal) (UTM s.73); dalağın altında ve derinde **sol böbrek**. Bazı hastalarda dalağın altında böbrek değil **mide** vardır (CON s.102, Şek. 8.5d). Diyafram üstünde z-çizgisi veya reverberasyon varsa akciğer havalıdır, hemotoraks dışlanır (CON s.101).
- **Patoloji**: Solda sıvı ilk olarak **dalağın alt/posterior ucunda ve sol subfrenik alanda** toplanır; splenorenal boşluk ise **daha az sıklıkla** dolar (CON s.100, s.102, s.111). REA'da splenorenal reseste anekoik şerit ve subdiyafragmatik alanda pıhtı görülür (s.65–66).
- **Tuzaklar**: **Sıvı dolu mide** konumu, rugaları, gaz kabarcığı reverberasyonu ve "sivri olmayan" yuvarlak şekliyle ayırt edilir (CON s.100; REA s.71). Splenik hiler damarlar renkli Doppler ile ayrılır (CON s.100).

### 3.3 FAST: Subksifoid kardiyak
- **Prob**: Konveks ya da phased array. Prob **neredeyse karna yatırılır**, ksifoidin hemen altına konur ve **sol omuza** yönlendirilir. Pencere sol karaciğer lobudur (CON s.107; REA s.45, s.76). CON (kardiyak bölüm) **sol skapulaya** doğru yönlendirmeyi tarif eder (s.58).
- **Marker**: Kardiyak presette hastanın soluna (REA s.76; CON s.58, s.63), abdominal presette hastanın sağına (CON s.107).
- **Manevralar**: dik açı ve aşağı doğru baskı, derin inspirasyonda tutma (REA s.61); öne–arkaya sweep (REA s.45); dizler bükük (CON s.59); karaciğer penceresi zayıfsa prob hastanın sağına kaydırılır (CON s.107).
- **Görüntü** (üstten alta, derinlik 18–20 cm):
  - Yakın alan: karın duvarı, ardından sol karaciğer lobu (0–~6 cm).
  - Parlak diyafram/perikard çizgisi (karaciğer bitişiğinde ikisi ayırt edilemez) (CON s.107).
  - **RV ve RA ekrana en yakın** (üstte), **LV ve LA derinde**. Septum ekranı çapraz keser (CON s.107; REA s.77). Kalbin arkasında reverberasyon görülür; bu, visseral plevra ve akciğerin göstergesidir (CON s.108).
- **Normal**: Perikard kalbi saran **tek parlak çizgi** olarak görünür (REA s.45; CON s.107).
- **Patoloji**:
  - Sıvı, parietal ve visseral perikard arasında **siyah şerit** olarak görülür. İlk toplanma yeri sıklıkla **posteriordur** (CON s.107; REA s.62).
  - Travmada hızla biriken **<100 mL** tamponada yol açabilir; kronik efüzyon >1000 mL olabilir (CON s.107). **5 mm sirkumferensiyel efüzyon (~80 mL)** bile tamponat yapabilir (CON s.367). Akut **>1 cm** sorunludur, **>3 cm** çok büyüktür (CON s.65).
  - Organize pıhtı, visseral ve parietal perikard arasında ekojen bir kitle oluşturur ve çevresinde ince siyah sıvı halkası bulunur (CON s.109, Şek. 8.9b).
- **Tamponat bulguları**:
  - RV'nin **erken diyastolik kollapsı** en sensitif ve spesifik bulgudur (REA s.38, s.146; CON s.368).
  - RA kollapsı (duvarda konkavite; normal kasılmadan ayırt edilmelidir) daha sensitif ama daha az spesifiktir (CON s.368).
  - **Pletorik, sabit İVK** destekleyici bulgudur. Pletorik İVK yoksa tamponat çok olası değildir (REA s.146; CON s.368).
- **Tuzaklar**:
  - **Epikardiyal yağ yastığı** RV'nin **önündedir** ve LV'nin arkasında bulunmaz. Hipoekoiktir ya da gri yankı içerir, ince çizgilenme gösterir, miyokardla birlikte hareket eder, sirkumferensiyel değildir, apekse doğru incelir (REA s.72, Şek. 2-24; CON s.107, s.367).
  - **Plevral sıvı**, PLAX'ta inen aortun **arkasında** kalır; perikard sıvısı ise inen aortun **önünde** incelir (CON s.368, Şek. 33.3).
  - Diğer karışabilecekler: inen aort, pulmoner damarlar, koroner sinüs (CON s.367).

### 3.4 FAST: Suprapubik (transvers + sagittal)
- **Yerleşim**:
  - Prob orta hatta, **simfizis pubisin hemen üstüne** konur ve **kaudale açılandırılır** (CON s.102; REA s.53; UTM s.115).
  - REA ve UTM önce **sagittal** (işaret başa) bakar, sonra işareti hastanın sağına çevirip transvers bakar (REA s.53).
  - CON önce **transvers** (işaret sağa) bakar, sonra **90° saat yönünde** döndürüp longitudinal kesite geçer; longitudinal kesit daha sensitif olabilir (s.102).
  - Kesit Foley takılmadan önce alınmalıdır (REA s.53).
- **Görüntü**:
  - Transvers: rektus kasları altında **dolu mesane**, köşeleri yuvarlatılmış dikdörtgen şeklinde (UTM s.61). Arkada kadında uterus, onun arkasında havalı rektum; erkekte simetrik, yuvarlak, hipoekoik **seminal veziküller** (CON s.104, Şek. 8.6).
  - Sagittal: mesane üçgen görünür (UTM s.61). Kadında uterus arkada ve kranialde (REA s.53); erkekte prostat kaudal-arkada.
  - Mesane arkasında **posterior güçlenme** olur; far gain düşürülerek dengelenir (CON s.105, s.107).
- **Patoloji**: Sıvı erkekte **rektovezikal**, kadında **rektouterin (Douglas)** boşlukta toplanır; büyük kanamada vezikouterin boşluk da dolar (CON s.102). Ayrıca mesanenin üstünde, yanında, arkasında ve bağırsak ansları çevresinde görülebilir (CON s.104). Erkekte kan mesanenin **arkasında ve kranialinde** toplanır (REA s.66). Kadında **≤15 mL** fizyolojik sayılabilir (CON s.104).
- **Tuzaklar**:
  - Peritoneal refleksiyon erkekte seminal veziküllerin kranialinde, kadında serviksin alt ucundadır. Bu seviyelerin altındaki sıvı FAST için anlamsızdır (CON s.104–105).
  - İliak damarlar tübüler, dallanan ve "yuvarlak" yapılardır, Doppler'de akım gösterir (CON s.107).
  - Seminal veziküller yuvarlak ve simetriktir.
  - Büyük sıvı mesaneyle karışabilir; mesane kubbesi tanınmalıdır (CON s.107).
  - Boş mesanede Foley ile **250–500 mL** (CON s.105) ya da **400 mL** (REA s.53) serum verilerek pencere oluşturulabilir.

### 3.5 eFAST: Plevra / akciğer kayması
- **Prob**: Lineer 7,5–10 MHz (kayma daha iyi görülür) ya da konveks 3,5 MHz ("yarasa işareti" daha tutarlı) (REA s.57–58; CON s.29).
- **Yerleşim**: **Midklaviküler hat, 2.–4. kosta aralığı**, sagittal plan, işaret kraniale (REA s.56). Sırtüstü hastada en yüksek nokta önce bakılır; klavikula altından diyaframa kadar her aralık taranır (CON s.35). Lung point için prob kostalara paralel çevrilip laterale kaydırılır (REA s.56, s.60). Derinlik ~5 cm.
- **Görüntü** (üstten alta): cilt ve kas bantları → iki kosta (parlak üst kenar, altında siyah dikey gölge) → aralarında **parlak plevra hattı** (kostaların ~0,5 cm altında): **"yarasa işareti"** (REA s.57). Plevra 0,2–0,4 mm kalınlığındadır (CON s.30). Altında eşit aralıklı **A-çizgileri** bulunur (REA s.56–57).
- **Normal**: Plevrada solunumla "karınca yürüyüşü" kayması ve lung pulse görülür. M-modda **"deniz kıyısı" (seashore)**: üstte düz çizgiler, plevranın altında granüler kum (REA s.59; CON s.36). Ara sıra B- ve z-çizgileri görülebilir (CON s.30).
- **Pnömotoraks**: kayma yok, lung pulse yok, B-çizgisi yok. A-çizgisi varsa özgüllük artar. M-modda **barkod / stratosfer** görünümü (REA s.67–68; CON s.34–36). **Lung point** (kayan ve kaymayan akciğerin solunumla yer değiştiren sınırı) tanı koydurur (CON s.37). Herhangi bir B-çizgisi o noktada PTX'i dışlar (REA s.127; CON s.34).
- **B-çizgileri / interstisyel sendrom**: bir aralıkta **≥3 B-çizgisi** = pozitif bölge. 8 bölgeli muayenede **iki tarafta ≥2 pozitif bölge** = pozitif test (CON s.37; REA s.132). B-çizgileri birleşirse "beyaz akciğer" oluşur.
- **Tuzaklar**: Apne, bül, ana bronş entübasyonu, plörodez, adezyon ve ciltaltı hava kayma yokluğu yapar. Fasya ya da kas planları plevra sanılabilir. Diyafram altı sıvının ayna görüntüsü plevral efüzyon sanılabilir (REA s.135; CON s.35).
- **Akciğer tabanı**: Sağda MAL 8.–11. aralık, solda PAL 7.–9. aralık. **Perde (curtain) işareti**: solunumla akciğer, karaciğer veya dalağı örtüp açar (REA s.123–127). Plevral sıvı diyafram üstünde siyah alan olarak görülür, içinde kompresif atelektazi bulunur (REA s.134). Fizyolojik plevral sıvı 3–5 mL USG'de görülebilir; ayakta akciğer grafisinde görünmesi için ≥150 mL gerekir (CON s.31).

### 3.6 Abdominal aort
- **Prob ve ayar**: Konveks ~3 MHz, abdominal preset, orta–düşük dinamik aralık, harmonik açık. Aort ile İVK, Doppler'e değil **B-mod anatomisine** göre ayırt edilir (CON s.88). Bağırsak gazı için **sabit ve sıkı baskı**, "jiggling" hareketi, sol dekübitus; gerekirse koronal pencere kullanılır (REA s.165; CON s.93; UTM s.21).
- **Yerleşim**: Transvers kesitte ksifoidin hemen altında, orta hatta, işaret hastanın sağına konur ve **bifurkasyona kadar** kaudale kaydırılır. Longitudinal kesitte işaret başa konur, prob hafif **sola** eğilince aort, hafif **sağa** eğilince İVK görülür (REA s.157, s.161; CON s.89). Koronal kesitte MAL'den karaciğer penceresiyle bakılır; aort **İVK'nın derininde** görünür (REA s.163; CON s.90–91).
- **Anatomi**: Aort T12 civarında karına girer, **orta hattın solunda** vertebra önünden iner ve **L4 / umbilikus** düzeyinde bifurke olur (CON s.84; REA s.155). İVK sağdadır.
- **Görüntü, transvers** (üstten alta; zayıf hastada aort 6–10 cm derinlikte):
  - Karın duvarı → sol karaciğer lobu → pankreas ve splenik ven (bu düzeyde) → **SMA** (aortun hemen önünde küçük yuvarlak) → **aort** (ekranda sağ-orta, yuvarlak, kalın parlak duvarlı, siyah lümenli) ve **İVK** (ekranda solda, oval veya yarık şeklinde, ince duvarlı) → **vertebra cismi**: parlak hilal ve altında tam siyah gölge (REA s.158–159; CON s.86, Şek. 7.3).
  - Sol renal ven, SMA ile aort arasından geçer (UTM s.23).
  - Bifurkasyonda iki yuvarlak iliak arter görülür (REA s.160).
- **Görüntü, longitudinal**: Aort vertebra cisimlerinin hemen önünde tüp şeklindedir. **Çölyak trunkus** ilk öne dalan arterdir; **SMA** hemen altından çıkar ve aorta paralel seyreder (REA s.162). SMA ve çölyak, renal arterlerin sırasıyla ~1 ve ~2 cm üstünden çıkar (CON s.90).
- **Ölçüm**: En geniş yerde **ön-arka (AP)**, **dış duvardan dış duvara** ölçülür. Trombüs içindeki akım kanalı ölçülmez (CON s.89–93). Transvers oblik kesit çapı **abartır** ("salam dilimi"); longitudinal kesit merkez dışından alınırsa çapı **küçük gösterir** (CON s.92).
- **Eşikler** (kitaplar arası fark var):
  - Normal: CON'a göre **1,4–2,5 cm**, diyaframda en geniş (s.84–85). UTM'ye göre suprarenal **<2,5 cm**, infrarenal **<2,0 cm** (s.134).
  - Ektazi **2,5–3,0 cm**, anevrizma **≥3 cm** (CON s.85; UTM s.25, s.134). Ayrıca segmentte >%50 fokal genişleme anevrizmadır.
  - İliak arter normal 1,1–1,4 cm, **>1,4 cm** anevrizma (CON s.85).
  - Rüptür riski: <4,5 cm için <%2/yıl, 4,5–5,5 cm için %2–4/yıl; **≥5,5 cm** cerrahi eşiği (CON s.84). UTM >6 cm'yi risk artışı olarak verir (s.25).
  - Aort ile vertebra arası **<5 mm** olmalıdır (UTM s.24).
- **Patolojik görünüm**: Fuziform ya da sakküler genişleme. **Mural trombüs**, lümen çevresinde (sıklıkla önde) gri ve tabakalı ekolar halinde görülür. Kalsifikasyon gölge yapar (REA s.166–168; CON s.92). Diseksiyonda lümende ince parlak hareketli **intimal flep** vardır (REA s.171–172). Rüptür çoğunlukla **retroperitonealdir**; serbest sıvı yokluğu rüptürü dışlamaz (REA s.170, s.172; CON s.93).
- **Tuzaklar**: Aort ile İVK karıştırılabilir; ikisi de pulsatildir (CON s.88, Tablo 7.1). **Vertebra gölgesi AAA sanılabilir** (REA s.172). Transvers kolon gazı epigastriumda ~5 cm'lik bir alanı kapatabilir (CON s.93). Fazla gain trombüsü lümen gibi gösterir (CON s.93).

### 3.7 Safra kesesi
- **Prob ve hasta**: Konveks 3–5 MHz (CON s.176). **Sol lateral dekübitus** genellikle en iyisidir. **Derin inspirasyonda tutma** keseyi aşağı indirir (REA s.187; CON s.178). Hasta aç olmalıdır (UTM s.46).
- **Yerleşim**:
  - Longitudinal: sağ kosta kenarı altında, **midklaviküler hatta**, işaret başa; prob kraniale, kosta altına açılandırılır. Gerekirse döndürülür (REA s.176–177).
  - Transvers: 90° **saat yönü tersine** döndürülür (REA s.179).
  - İnterkostal: ön aksiller hatta alt aralıklar (REA s.181).
  - CON epigastriumdan başlayıp kosta kenarı boyunca laterale kaymayı önerir; işaret önce hastanın sağına konur (s.176–178).
  - Kese orta hat ile MAL arasında herhangi bir yerde ve değişken eksende olabilir, ama **her zaman karaciğer kenarının hemen altındadır** (CON s.176).
- **Görüntü**:
  - Karaciğer penceresi altında **armut şeklinde siyah kese**; ön duvarı **ince, keskin, parlak çizgi**dir (CON s.177).
  - Kese boynu **portal vene** komşudur. Lobar fissür, keseyi portal vene bağlayan parlak bir çizgi ("ünlem işareti") olarak görülür (REA s.174, s.178; CON s.177).
  - Kesenin arkasında posterior güçlenme, yanlarında kenar gölgesi bulunur.
  - Transvers kesitte keseden medialde portal triad görülür: CBD portal venin **önünde-lateralinde**, hepatik arter **önünde-medialinde**. Görünüm "Mickey Mouse" gibidir; CBD "tren rayı" şeklinde paralel iki çizgidir (REA s.183–185; CON s.178).
- **Normal ölçüler**:
  - Duvar: REA **>3 mm anormal** (s.176); CON **<3 mm normal** (s.176); UTM **<4 mm** (aç), **<7 mm** (tok) (s.47, s.134). Ölçüm **ön duvardan**, tercihen transvers kesitte yapılır; arka ve yan duvarlar güvenilir değildir (CON s.176–178).
  - Boyut: UTM'ye göre **<11 × 4 cm**; transvers çap **>4 cm** ise hidrops, armut şeklinden yuvarlağa dönüş daha güvenilir bulgudur (UTM s.47, s.134). Tok hastada kese ~3 cm'ye kadar küçülebilir (CON s.176).
  - **CBD** (iç duvardan iç duvara): REA **<7 mm** (s.183); CON **<6 mm** ya da yaş/10, hangisi büyükse (s.176); UTM **≤6 mm**, 7–9 mm sınırda ve kolesistektomi sonrası **<9 mm** normal (s.45, s.134). CON'a göre >6 mm obstrüksiyon düşündürür (s.184).
- **Patoloji**:
  - **Taş**: bağımlı bölgede **parlak ekojen odak** ve **temiz akustik gölge**; pozisyonla yer değiştirir. <2 mm taşlar gölge yapmayabilir, çoksa ortak "perde" gölgesi oluşturur (CON s.179; REA s.191–193). Boyuna sıkışmış taş en kritik ve en kolay kaçan bulgudur (CON s.179; REA s.194).
  - **WES işareti** (wall–echo–shadow): parlak duvar çizgisi → ince siyah safra şeridi → parlak taş yüzeyi → güçlü temiz gölge. Kese taşla dolu ve büzülmüştür (REA s.195; CON s.179, s.182).
  - **Kolesistit**: duvar kalınlaşması (örnekte 7 mm), çok katlı ödemli duvar ("çift kontur", çizgilenme), **perikolesistik sıvı** (duvarı saran hipo- veya anekoik şerit), boyunda taş, **sonografik Murphy** (prob tam keseye bastırıldığında maksimal hassasiyet olması ve uzak noktalarda olmaması) (REA s.196–197; CON s.183; UTM s.47). Murphy ile taş ya da kalın duvar birlikteyse sensitivite ve spesifite yüksektir. Murphy de taş da yoksa NPV ~%95 (CON s.184).
  - Gangrenöz veya amfizematöz kolesistitte asimetrik duvar, lümende soyulmuş mukoza ve duvardan çıkan ince reverberasyonlar görülür (CON s.184).
  - **Çamur (sludge)**: bağımlı, gölgesiz, orta düzey ekolar; tuhaf ve kıvrımlı bir yüzey verir (REA s.203; CON s.179).
  - **Polip**: duvara yapışık, gölgesiz, hareketsiz (REA s.204; CON s.179).
- **Tuzaklar**: Asit, KKY, böbrek yetmezliği ve hipoalbüminemi duvarı kalınlaştırır (REA s.69, s.205–206; CON s.184). Tok kese kalın görünür (CON s.183). Duodenum gazının gölgesi taş sanılabilir (UTM s.19). Kenar gölgesi taş sanılabilir (REA s.205). Frigya başlığı ve Heister kıvrımları da yanıltabilir (REA s.189–190). Porselen kese WES'e benzer (CON s.184).

### 3.8 Böbrek ve hidronefroz
- **Yerleşim**:
  - **Sağ böbrek**: subkostal ya da interkostal girilir, karaciğer pencere olarak kullanılır, işaret başa veya arka aksillaya (REA s.210); ya da aksiller hatta, sırtüstü ve derin inspirasyonda (UTM s.49).
  - **Sol böbrek**: daha posteriordan interkostal girilir (REA s.215; CON s.191). Dekübitus ve yastık aralıkları açar (CON s.192).
  - Transvers kesit için 90° saat yönü tersine döndürülür (REA s.214; CON s.189).
- **Anatomi**: Sol böbrek T11–L2 düzeyindedir. Sağ böbrek **bir vertebra aşağıdadır** (CON s.188; REA s.208). İnspirasyonda **3–7 cm** aşağı iner (UTM s.49).
- **Normal ölçüler**: uzunluk 10–12 cm, genişlik 4–6 cm, parankim 1,3–2,5 cm. Parankim/pelvis indeksi <30 yaşta >1,6, 30–60 yaşta 1,2–1,6, >60 yaşta 1,1 (UTM s.49, s.134).
- **Görüntü**: Uzun eksende ovaldir. Parlak kapsül (Gerota) → hipoekoik korteks → daha koyu üçgen piramitler → **parlak merkezi sinüs**. Böbreğin arkasında psoas görülür (UTM s.49; CON s.190).
- **Hidronefroz** (parlak sinüs içinde anekoik alanlar) (CON s.192–196, Tablo 15.1; REA s.221–223):
  - **Derece 1 (hafif)**: toplayıcı sistemde minimal ayrışma.
  - **Derece 2 (orta)**: renal pelviste hafif dilatasyon, kaliks dilatasyonu yok.
  - **Derece 3 (ağır)**: pelvis ve kalikslerde dilatasyon ("pençe/çiçek" görünümü).
  - **Derece 4**: dilatasyonla birlikte **parankim incelmesi**.
  - Üç dereceli sistem de kullanılır (hafif/orta/ağır).
  - Taş **parlak odak + gölge** olarak görülür. Sinüs içindeki taş çoğu zaman **yalnızca gölgesiyle** fark edilir (CON s.193). En sık **UVJ**'de takılır ve mesane arkasında görülür (CON s.191, s.193).
  - Hematüri ile birlikte tek taraflı hidronefrozun taş için sensitivitesi %83, spesifitesi %92 (CON s.191).
- **Tuzaklar**: Belirgin piramitler, sinüs kistleri, ekstrarenal pelvis, dolu mesane ve gebelik hidronefrozu taklit eder. Dehidratasyon hidronefrozu maskeler (REA s.234; CON s.193, s.196). Hafif hidronefroz damarla karışır; renkli Doppler kullanılır (CON s.194).

### 3.9 Mesane hacmi
- **Teknik**: Transvers kesitte maksimum genişlik ve AP, sagittal kesitte kraniokaudal uzunluk ölçülür. Pubis gölgesinden kaçmak için prob kaudale eğilir (UTM s.61).
- **Formül**: **V = A × B × C × 0,5** (UTM s.61). CON düzeltme katsayısını **0,7** olarak verir (s.199). Kitaplar arasında katsayı farkı vardır; simülatör kalibrasyonu için 0,52 kullanılabilir [GENEL].
- **Değerler**:
  - Postvoid rezidü **>50 mL** çıkım obstrüksiyonu düşündürür (UTM s.61, s.134). Yaşlıda 50–100 mL olabilir (CON s.199). Kauda ekina şüphesinde **>100–200 mL** ileri görüntüleme gerektirir (CON s.197).
  - Kapasite: kadında <550 mL, erkekte <750 mL (UTM s.134).
  - Duvar kalınlığı: dolu mesanede <4 mm, boş mesanede <8 mm (UTM s.134).
- **Görüntü**: Dolu mesane anekoiktir, köşeleri yuvarlak dikdörtgendir ve arkasında güçlü posterior güçlenme oluşturur. Ön duvar altında reverberasyon çizgileri görülür (UTM s.18). Foley balonu yuvarlak ekojen halka olarak görünür (CON s.199).

### 3.10 İVK
- **Prob ve yerleşim**: Phased array ya da konveks, 2–4 MHz (CON s.129). Subksifoid sagittal kesitte prob orta hatta, sol karaciğer lobu üzerine konur (REA s.80). Alternatif olarak sağ interkostal, transhepatik pencere kullanılır (CON s.129). İVK, transvers kesitte aortla birlikte tanımlanmalı, sonra sağ atriyuma girişi izlenmelidir (CON s.129–130).
- **Görüntü** (sagittal): karaciğer → İVK (karaciğerin arkasında, posteriorda, siyah tüp). Hepatik venler öne girer. İVK kranialde sağ atriyuma, ekranda diyaframdan kalbe uzanır (REA s.81; CON s.132).
- **Ölçüm yeri**: REA'ya göre RA'dan **~3 cm distalde** (s.80); CON'a göre hepatik ven birleşiminin **1–3 cm altında** (s.131). Kaliperler iç duvarlara konur. M-mod en yavaş tarama hızında kullanılır (CON s.131–132).
- **Değerler**:
  - CON (ASE): üst sınır **21 mm**; hipotansif hastada **<9 mm** belirgin hipovolemi. Normal kollaps indeksi %25–75, **>%75** hipovolemi (s.135–136, s.365).
  - REA: **<1 cm ve tam kollaps** düşük CVP; **≥2 cm ve değişmeyen çap** yüksek CVP (s.140–141).
  - UTM: normal <2,0 cm, sporcuda <2,5 cm (s.134).
  - Kollaps indeksi = (maks − min) / maks.
  - Not: REA s.80'deki "yükselmiş basınç için kollaps >%50" ifadesi bir **OCR/baskı hatasıdır**. Anlamlı okuma şudur: >%50 kollaps normal CVP, <%50 kollaps CVP > 10.
- **Tuzaklar**: Aort İVK ile karıştırılabilir. Aortun duvarı kalındır ve sistol başında hızla **dışa** hareket eder; İVK ise diyastol başında **içe** hareket eder (CON s.130, s.136). Uzun eksenli kesitte silindir-teğet etkisi kollapsı abartır (CON s.131). Pozitif basınçlı ventilasyon, tamponat, PE ve TY İVK'yı genişletir (CON s.136).

### 3.11 Temel kardiyak pencereler (kardiyak konvansiyon: marker ekranın sağında)
| Görünüm | Prob yeri ve yönü | Ekranda ne nerede |
|---|---|---|
| **PLAX** | Sternumun hemen solu, **3.–4. aralık** (CON: 2.–4.); işaret **sağ omza** (saat 10). Sol lateral dekübitus ve ekspiryumda daha iyi (REA s.83; CON s.55) | Üstte (ekrana yakın) **RV** (ince şerit) → septum → **LV** (ekran solunda/ortada; apeks ekranın solunda dışarıda kalır) → mitral kapak → altta **LA** (sağ-alt). **Aort kökü ve aort kapağı** sağ-orta, LA'nın üstünde. **İnen aort** LA'nın arkasında küçük yuvarlak olarak görülür (REA s.84; CON s.56; CON s.368) |
| **PSAX** | PLAX'tan **90° saat yönünde**; işaret **sol omza** (REA s.85; CON s.56) | Papiller kas düzeyinde **LV halka** ("donut") ortada, iki papiller kas görülür; **RV** sol-üstte hilal şeklinde. Bazale doğru tilt yapılınca mitral "balık ağzı", ardından aort kapağında "Mercedes" işareti görülür (REA s.87–90) |
| **A4C** | **Sol meme altında PMI**; işaret hastanın **soluna** (saat 3), sağ omza doğru açılandırılır. Gerçek apeks genellikle palpe edilen noktanın lateral ve inferiorundadır (REA s.91; CON s.57, s.63) | **Apeks ekranın tepesinde**. **Ekran solunda RV ve RA**, **sağında LV ve LA**. Septum dikey, atriyumlar altta. Öne tilt yapılınca beşinci boşluk (aort) görülür. LV kısa ve yuvarlak görünüyorsa prob çok kranialdedir (REA s.91–92) |
| **Subkostal 4C** | Ksifoid altında, düz; işaret hastanın soluna (kardiyak preset) (REA s.76; CON s.58) | Karaciğer üstte. RV karaciğere bitişik. Septum sol-üstten sağ-alta çapraz uzanır |

- **Normaller**:
  - PLAX'ta RV:LV **≈0,6:1** ve her zaman <1 (CON s.56). RV, LV'nin ≤2/3'ü olmalıdır; RV = LV hafif, **RV > LV ağır** dilatasyondur (CON s.65). A4C'de RV orta çapı **>3,5 cm** genişlemedir (REA s.104).
  - LVEDD 3,5–5,5 cm; <3,5 cm hipovolemi, >5,5 cm dilatasyon. IVS >1,2 cm hipertrofi. Fraksiyonel kısalma %25–40, FAC >%55 (CON s.65–66).
  - LA <4 cm ve aort kökü kadar; aort kökü <4 cm (CON s.65). PLAX'ta LA, aort ve RV yaklaşık eşit boyuttadır (CON s.67).
  - TAPSE >1,6 cm (CON s.65).
  - **EPSS <7 mm** normal, **>12 mm** EF <%35 (REA s.101).
- **Patolojik görünümler**:
  - Hipovolemi: küçük, hiperdinamik LV; sistolde kavite silinir ("kissing walls") (REA s.149).
  - Kardiyojenik şok: büyük, hipokinetik LV + pletorik İVK + B-çizgileri (REA s.137, s.143).
  - Masif PE: dilate, yuvarlak RV; septum sola düzleşir veya bombeleşir ("D" işareti); McConnell işareti (REA s.104, s.147; CON s.365).
  - Efüzyon: PLAX'ta önde ve arkada siyah şerit; arkada inen aortun önünde incelir (REA s.98; CON s.368).
- **Tuzaklar**: ters orientasyon, perikard yağı, gain/derinlik hatası, fazla yüksek dinamik aralık (REA s.118).

### 3.12 Havayolu ve ETT doğrulama
- **Prob**: Lineer **10–5 MHz** (CON s.346), transvers.
- **Yerleşim**: Suprasternal çentiğin hemen üstüne, ya da **krikoidin ~1 cm altına** transvers konur (CON s.350). PHC çalışmasına göre kaudal (suprasternal) yerleşim krikoid üzerinden daha doğrudur (CON s.437).
- **Görüntü** (üstten alta): cilt → strap kaslar → tiroid lobları iki yanda → **trakea**: orta hatta öne konveks **parlak hava–mukoza çizgisi (A-M arayüzü)**, altında tekrarlayan reverberasyon ve **siyah gölge** (lümen görülmez) → yanda karotis arterleri (yuvarlak, siyah, pulsatil) (CON s.349, s.366). Özofagus genellikle trakeanın **sol posterolateralinde** küçük yassı hedef şeklinde görülür ya da hiç görülmez (CON s.350, s.437).
- **Doğru entübasyon**: Tek hava gölgesi trakeadadır; tüp geçerken trakeada "snowstorm"/sallanma, belirgin reverberasyon ve comet tail görülür; özofagus değişmez (CON s.349, s.437). Vokal kordlar ters "V" şeklinde, tüp geçerken genişler (CON s.349). Kafı salinle şişirince kaf trakeada doğrudan görülür (CON s.350).
- **Özofageal entübasyon**: "**Double tract**", yani trakeanın yanında **ikinci yuvarlak hava–parlak çizgi ve gölge** (genelde solda) görülür (CON s.366, Şek. 33.1; s.437, s.458).
- **Dolaylı doğrulama**:
  - **Bilateral akciğer kayması**: 3.–4. aralık, ön göğüs. Yalnız sağda kayma varsa sağ ana bronş entübasyonudur (CON s.350).
  - **Bilateral diyafram hareketi**: phased array 5–2 MHz, ksifoid altı. Özofageal entübasyonda paradoks hareket olabilir (CON s.350).
- Değerler: Sensitivite ve spesifite %100 (OR çalışması), kadavrada %95,7 / %98,2 (CON s.437). Zor havayolu öngörüsünde cilt ile hiyoid/epiglot/vokal kord arası yumuşak doku kalınlığı kullanılır (CON s.346–348).

---

## 4. Simülasyon kontrol listesi (her görüntü için zorunlu görsel özellikler)

**Genel (tüm görüntüler)**
- [ ] Prob tipine göre çerçeve: konvekste yakın alanda yaylı yelpaze (~60–75°), phased array'de noktasal tepeli ~90° sektör, lineerde dikdörtgen. Çerçeve dışı siyah olmalıdır.
- [ ] Marker noktası: abdominal presette sol üstte, kardiyak presette sağ üstte. Preset değişince görüntü aynalanmalıdır.
- [ ] Sol veya sağ kenarda cm ölçek çizgisi, fokus oku, derinlik değeri (cm), gain ve frekans etiketleri bulunmalıdır.
- [ ] Speckle: **Rayleigh dağılımlı**, ışın yönünde kısa (eksenel çözünürlük iyi), yanlarda geniş (lateral kötü) taneler kullanılmalıdır. Tane boyutu frekansla ters orantılı ve derinlikle büyür; konveks ve phased array'de taneler derinlikle **yelpaze boyunca açılır**. Görüntü log-sıkıştırılmalıdır (dinamik aralık 50–70 dB [GENEL]).
- [ ] Derinlikle zayıflama ve TGC eğrisi; fokal zonda keskinlik artmalıdır. Gain kontrolü: fazlası sıvıyı griye çevirir, azı dokuyu kaybettirir.
- [ ] Yakın alanda cilt, ciltaltı ve kas katmanları parlak ve çizgili olmalı, ilk 0,5–1 cm'de reverberasyon bantları bulunmalıdır.
- [ ] Sıvılar tam siyah; arkalarında **posterior güçlenme sütunu**; yuvarlak kistik yapıların yanlarında **kenar gölgesi**.
- [ ] Kosta: parlak kavisli üst yüzey ve **temiz siyah dikey gölge**. Bağırsak gazı: parlak düzensiz yüzey ve **kirli gri gölge**, zaman içinde peristaltizmle titremeli.
- [ ] Diyaframın üstünde **ayna görüntüsü** (normal); sıvı varsa siyah alan ve görünür omurga ("spine sign").
- [ ] Solunumla organların kranio-kaudal hareketi (böbrek 3–7 cm), kalp atımı ve İVK nabzı.
- [ ] Yanlış pencerede (kosta veya akciğer üzeri) görüntü gölgeyle kaplanmalı; doğru açı ve tilt ile açılmalıdır.

**RUQ**: ekran solunda kavisli parlak diyafram ve ayna; ortada ince homojen karaciğer ve siyah damar kesitleri; sağda ve derinde 8–12 cm'de böbrek (parlak kapsül, koyu korteks ve piramitler, parlak sinüs); karaciğer–böbrek arası ince parlak çizgi; pozitifte bu çizgide **köşeli siyah şerit**, büyük hacimde böbrek alt kutbunda ve karaciğer ucunda sıvı; pıhtı gri.
**LUQ**: daha küçük pencere, daha çok kosta gölgesi; dalak üst ve posteriorda; pozitifte sıvı önce **dalak ucu ve subfrenik alanda**; mide alternatifi (rugalı, gazlı, yuvarlak).
**Subksifoid**: karaciğer üstte; RV ve RA ekrana yakın; perikard tek parlak çizgi; efüzyonda posteriora öncelikli siyah halka; tamponatta RV serbest duvarının diyastolde içe çökmesi ve pletorik İVK; epikard yağı yalnız RV önünde gri ve çizgili.
**Suprapubik**: siyah mesane (transversde dikdörtgen, sagittalde üçgen), çok parlak posterior güçlenme, ön duvar altında A-tipi reverberasyon; erkekte seminal veziküller, kadında uterus; pozitifte mesane arkasında ve kubbesinde sivri siyah sıvı, bağırsak ansları "yüzer".
**Aort transvers**: vertebra hilali ve tam siyah gölge; hemen önünde sağ-ortada yuvarlak kalın duvarlı aort, solda oval İVK, aort önünde SMA "nokta"; AAA'da ≥3 cm genişleme, lümen çevresinde tabakalı gri trombüs, duvar kalsifikasyonu gölgesi; kaliper dış duvardan dış duvara.
**Aort longitudinal**: vertebra cisimlerinin önünde tüp; çölyak ve SMA öne dallanır; İVK ise karaciğer içinden RA'ya girer.
**Safra kesesi**: karaciğer kenarı altında armut şeklinde siyah kese, ince parlak ön duvar, portal ven boyuna yakın; taşta parlak hilal ve temiz gölge (hasta dönünce yuvarlanmalı); WES'te üç katman (duvar – safra – taş) ve gölge; kolesistitte ≥3–4 mm, çok katlı ve çizgili duvar ile perikolesistik siyah halka; sludge'da bağımlı gri tabaka.
**Böbrek**: ovaldir; hidronefroz derecesine göre sinüs içinde siyah dallanan alanlar; derece 4'te ince korteks.
**İVK**: karaciğerin arkasında RA'ya giren tüp; hepatik venler öne birleşir; solunumla çap değişimi (hipovolemide yarık şeklinde, pletoride sabit ve yuvarlak).
**PLAX**: üstte RV şeridi, ortada LV ve septum, sağda aort kökü ve LA, LA arkasında inen aort; mitral ön yaprağın septuma yaklaşması (EPSS).
**A4C**: apeks tepede; solda RV ve RA, sağda LV ve LA; çaprazda AV kapaklar; RV/LV oranı yaklaşık 0,6.
**Akciğer A-çizgileri**: iki kosta gölgesi arasında parlak plevra ("yarasa"), altında eşit aralıklı yatay A-çizgileri, plevrada titreşen kayma; M-modda seashore.
**Akciğer B-çizgileri**: plevradan çıkıp ekranın dibine kadar sönmeyen, kaymayla sallanan dikey lazer çizgileri; A-çizgilerini siler; aralık başına ≥3 = pozitif.
**Pnömotoraks**: kayma yok, B-çizgisi yok, A-çizgisi belirgin; M-modda barkod; lung point animasyonu.
**ETT**: trakea A-M arayüzü ve reverberasyon; doğru tüpte tek hava yapısı ve geçiş sırasında titreşim; özofageal tüpte solda ikinci hava–gölge yapısı (double tract).

---

## 5. Referans görüntüler (yalnızca dahili görsel karşılaştırma için)
`docs/usg_ref/` (110 dpi sayfa render'ı; dosya adındaki sayfa = PDF sayfası):

| Dosya | İçerik |
|---|---|
| ruq_normal_reardon_p47.png | Sağ interkostal oblik, normal Morison (konveks C60) |
| ruq_normal_connolly_p98.png | Normal RUQ, 4 boşluk ve ayna |
| ruq_positive_reardon_p64.png | Morison'da sıvı; pıhtılaşmış ekojen kan |
| ruq_positive_connolly_p99.png | Hemotoraks, Morison sıvısı, böbrek alt kutbu sıvısı (a–e) |
| luq_normal_connolly_p101.png | Normal LUQ, ayna ve z-çizgisi |
| luq_positive_reardon_p65.png | Dalak çevresinde sıvı ve pıhtı |
| luq_positive_connolly_p102.png | Subfrenik ve splenorenal sıvı, mide varyantı |
| subxiphoid_normal_reardon_p46.png | Subksifoid 4C normal |
| subxiphoid_normal_connolly_p108.png | Subksifoid normal, derinlik 18 cm |
| subxiphoid_effusion_reardon_p62.png | Hemoperikardiyum |
| subxiphoid_effusion_connolly_p109.png | Küçük hemoperikard ve organize pıhtı |
| tamponade_reardon_p146.png | RV kollapsı ve dilate İVK |
| suprapubic_normal_connolly_p104.png | Erkek/kadın transvers ve sagittal normal |
| suprapubic_positive_connolly_p106.png | Pelvik hemoperiton, mesane rüptürü |
| suprapubic_positive_reardon_p66.png | Splenorenal sıvı ve erkek pelvisinde kan |
| aorta_trans_normal_reardon_p158.png | Çölyak düzeyinde transvers aort ve İVK |
| aorta_trans_aaa_reardon_p166.png | 7 cm AAA, ön mural trombüs (B-mod ve renkli) |
| aorta_long_normal_reardon_p162.png | Longitudinal aort (çölyak, SMA) ve İVK |
| aorta_long_aaa_reardon_p167.png | Longitudinal 7 cm AAA |
| gb_normal_reardon_p178.png | Normal kese longitudinal ve Doppler |
| gb_stone_reardon_p191.png | Tek büyük taş ve gölge |
| gb_wes_reardon_p195.png | WES işareti, tümefaktif sludge |
| gb_cholecystitis_reardon_p197.png | Ödemli kalın duvar, hemorajik kolesistit |
| plax_reardon_p84.png | PLAX şema ve görüntü |
| a4c_reardon_p92.png | A4C şema ve görüntü |
| lung_alines_reardon_p57.png | Yarasa işareti ve A-çizgileri (konveks) |
| lung_blines_reardon_p130.png | B-çizgisi paterni |
| ivc_reardon_p141.png | Yüksek CVP: geniş İVK |
| hydronephrosis_reardon_p222.png | Hafif ve orta hidronefroz |
| fast_overview_utm_p114.png | FAST prob pozisyonları, perikard ve Morison |
