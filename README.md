# PENDİK 2077 — Gece Nöbeti

Pendik'te geçen, siberpunk havasında, tarayıcıda oynanan açık dünya aksiyon oyunu (Three.js r169).
Asi bir acil doktoru olarak Pendik'teki Marvard Acil kampüsü çevresinde dolaş, araç çal, polisten kaç,
ambulansla hasta yetiştir, acil serviste Kod Mavi'ye koş.

> Hayal ürünü bir oyundur; gerçek kurum ve kişilerle resmi bağı yoktur.

## Oynamak
- **GitHub Pages:** klasörü repoya yükle → Settings → Pages → `main` / `(root)`. `index.html` oyunu açar.
- **Yerelde:** `file://` ile açma (modüller ve .glb engellenir). Klasörde:
  ```
  python -m http.server 8000      # sonra http://localhost:8000
  ```
- İnternet gerekir: Three.js ve yazı tipleri CDN'den gelir.

## Kontroller
| Tuş | İş |
|-----|----|
| W A S D | yürü / sür |
| Fare (tıkla → kilitlenir) · sağ tık sürükle | kamera |
| Shift | koş |
| Boşluk | zıpla / el freni (drift) |
| F | araca bin / in (kapıya yürür, kapıyı açar) — dolu araçta sürücüyü kapıdan çeker; hızlıyken F = araçtan atla |
| Sol tık | yumruk / ateş (araçtayken de: silah pencereden çıkar) |
| Sağ tık (basılı) | nişan al |
| 1 2 3 4 | yumruk · şok tabancası · tabanca · pompalı |
| V | birinci şahıs (POV) aç/kapat |
| E | görev başlat · dükkânda satın al · yerdeki silahı al · hastayla konuş · yerde yatanı canlandır |
| H korna · G siren · Q radyo · M harita · fare tekerleği kamera uzaklığı | |

Mobilde dokunmatik joystick ve düğmeler çıkar.

## Dünya
- Oyun **Marvard Acil'in** içinde başlar. Hastanenin zemin katı dünyanın parçasıdır (ışınlanma yok): ACİL (8 yatak, hemşire
  istasyonu, triyaj), koridor, lobi (danışma, bekleme salonu, asansörler, eczane köşesi). Otomatik sürgülü kapılardan
  yürüyerek girip çıkılır (araçlar kapıdan giremez). Öldüğünde de burada uyanırsın.
- Pendik ve orta bölgede **girilebilir dükkânlar**: Eczane (can %100), Dönerci (can +40), Nöbet Kahvesi (can +20),
  Siber-Zırh (zırh %100). Tezgâha yaklaş, **E**.
- **Av & Silah Bayii** (haritada kırmızı kare): 1–7 tuşlarıyla tabanca, pompalı, 9 mm, av fişeği, **hafif makineli (otomatik)**, **piyade tüfeği (otomatik)** ve 7.62 mermi satın al. Silahlar 1–6 tuşlarıyla seçilir; otomatiklerde sol tık basılı tutulur.
- **Silah noktaları** (haritada turuncu tabanca simgesi): konteyner, çöplük, inşaat gibi 8 yerde gizli silah/cephane; 150 sn'de yenilenir.
  Ölen polisin, silahlı vatandaşın silahı yere düşer; **E** ile al.
- **Yaralanma:** isabet bölgesi (baş/gövde/kol/bacak) ayrı hesaplanır; yön bağımlı kan, yerde kan izi ve göl, vücutta yara izi;
  kol/bacak/baş kopabilir (fırlayan parça + kanayan güdük); yakın pompalıda iç organ parçaları. Bacaktan vurulan topallar.
  Parçalanan kişi canlandırılamaz.
- **Araçlar:** kurşun deliği, cam çatlağı, lastik patlaması (araç o yana çeker), motor isabeti (güç düşer), depo isabeti
  (yakıt sızar, sonunda yanar). Sürücü camdan vurulursa araç kontrolsüz kayar, korna takılı kalır. Yanan araçta alev
  motordan başlar ve büyür, patlamada parçalar fırlar, enkaz bir süre için için yanar. İçindeyken patlarsa ağır yaralanırsın.
- **Sokak tepkileri:** yayaların mizacı var (cesur/normal/korkak). Vurursan karşılık verirler, kavga çıkar; silah doğrultursan
  el kaldırırlar; tanıklar kaçar, bağırır, polisi arar (ihbar → aranma). Arabana çarptığın sürücü inip kavga edebilir.
  Kaos göstergesi yükseldikçe sokak kavgaları çıkar, trafik kaçar. Konuşma balonları ne düşündüklerini söyler.
- **Harita:** Marvard Acil (başlangıç hastanesi) merkezde; çevresi OpenStreetMap'teki gerçek yerleşime göre yaklaşık 1:4 ölçekte dizildi:
  kuzeyde Mimar Sinan Cd. ve Ankara Cd., batıda Muhsin Yazıcıoğlu Cd., güneyde D-100, Tevfik İleri Cd., Sahil Bulvarı ve iskele.
  Semtler: Fevzi Çakmak, Esenler, Kaynarca, Gözdağı, Güllü Bağlar, Pendik Merkez/Çarşı. Simge yerler: Fevzi Çakmak–Hastane ve
  Tavşantepe metro girişleri, Pendik Belediyesi, Pendik Millet Bahçesi, Kaynarca Bölge Parkı. Sol üstte semt · cadde adı yazar.
- **Araçlar:** vernikli boya, füme cam, lastik/jant/krom, TR plakalar, egzoz dumanı, geri vites lambası. Gaz ve fren pedalı
  kademeli, gaz bırakınca motor freni, tam gaz kalkışta patinaj ve lastik dumanı. Dolu araçta kapı yavaşça açılır, sürücü
  yakasından çekilip yere indirilir; kimi kalkıp yumruğa gelir, elinde silah varsa kaçar ya da el kaldırır.
- **Polis:** kafa kafaya bindirmez; arkana yerleşip uzun süre kovalar, ancak uzun takipten sonra (3+ yıldız) sıkıştırır.
  2+ yıldızda araç camından ateş eder.
- **Yumruk:** sol jab → sağ direkt → kanca kombosu (art arda tıkla); gövde dönüşü, gard, hedefe atılma.
- Ağır yaralanınca: "Marvard Acil'de tedavin tamamlandı, taburcu oluyorsun" (fatura −%10).
- Sürüş: kayma açılı lastik modeli, ağırlık aktarımı, sürtünme dairesi, otomatik vites + devir, ABS benzeri fren,
  el freni drifti, gövde yalpası. Ambulans/dolmuş ağır ve yüksek ağırlık merkezli; polis aracı en çevik.
- Ses tamamen sentez: yağmur, şehir uğultusu, ayak sesleri, vitesli motor, lastik sesi, siren, uzak korna,
  hastane monitör bipleri, radyo (Q).

## Görevler
- **112 Çağrısı** (sarı, ACİL önü): ambulansla yaralıyı al, süre bitmeden ACİL'e getir. 5 seviyelik seri.
- **Kod Mavi** (kırmızı, ACİL kapısı): acil serviste 3 hasta arrest olur; defibrilatör mini oyunuyla kurtar.
- **Kan Kuryesi** (camgöbeği, ana giriş): 3 durağa soğuk zincir teslimatı.
- **Organ Kaçakçıları** (pembe, park): Kaynarca Biyotek'in kara minibüsünü durdur, organları ACİL'e yetiştir.
- Serbest dolaşımda yerde yatan yayaları (mini haritada yeşil) **E** ile canlandır: para + aranma düşer.
- Aranma yıldızları: suç işle → polis gelir; 3+ yıldızda ateş açarlar. Gözden kaybol ya da hastaneye saklan.

## Yapı
```
index.html            menü + HUD iskeleti
game/main.js          renderer, bloom, kamera, ana döngü, nüfus, aranma seviyesi
game/world.js         şehir üretimi: yol ağı, binalar (pencere shader'ı), neon tabelalar, hastane, cami, iskele, deniz, yağmur
game/vehicles.js      araç fiziği (lastik modeli, vites), trafik ve polis yapay zekâsı, çarpışma, fren izi, patlama
game/people.js        yayalar, polis, oyuncu, silahlar
game/missions.js      görevler, işaretler, toplanabilirler, defibrilatör mini oyunu
game/interior.js      hastane zemin katı (dünya içinde) + dükkân iç mekânları
game/hud.js, audio.js, fx.js, input.js, util.js, style.css
models/gta/*.glb      Blender'da kodla üretilen araçlar ve kemikli/animasyonlu insanlar (tools/blender/)
models/*.glb          eski oyundan: ambulans, yatak, monitör, serum askısı, tabanca
acilde-bir-gun.html   eski birinci şahıs oyun (menüden açılır)
```

## Hata ayıklama adres parametreleri
`?auto` menüyü atlar · `?god` ölümsüzlük.

## Modelleri yeniden üretmek
`tools/blender/` içindeki betikler Blender 5.x ile arka planda çalışır:
```
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P tools/blender/<betik>.py
```

## Hikâye modu: "Beyaz Önlük, Kirli Para"
Dr. Deniz, kardeşinin nakli için Kaynarca'nın tefecisi "Kartal" Cemil'e ₺2.000.000 borçlandı. Telefon çalınca **J** ile açılır, diyaloglar **Boşluk/Enter** ile ilerler, seçimler **1–2** ile yapılır.
8 bölüm sokak görevleri (pusu, takip, depo baskını, ihanet) ile Marvard Acil'deki 4 nadir hikâye vakası (perikard tamponadı, metanol, organofosfat, femoral arter yaralanması) arasında gider. Seçimler finali belirler: **TEMİZ SAYFA** ya da **AİLENİN DOKTORU**. İlerleme tarayıcıda kaydedilir; baştan başlamak için adrese `?story=reset` ekle.

## Polis, camlar, isabet
- Yaya polisler üstüne koşmaz: ~10 m'de durup silah doğrultur ve "Teslim ol!" diye seslenir. **T** ile ellerini kaldırırsan yürüyerek gelip kelepçeler (hafif ceza). Kıpırdarsan teslimiyet bozulur. Uzun süre uymazsan yavaşça yaklaşırlar; 3 yıldızda ya da silahını onlara doğrultursan ateş ederler. Polis arabaları yayayken seni ezmez, 9–10 m'de durur.
- Vitrin ve hastane camları tek kurşunda tuzla buz olur, kurşun içinden geçer. Araç camları ilk kurşunda çatlar, ikincide kırılır. Bina cephesinde üst katlarda pencere çatlar.
- Kafadan vuruşta kısa ağır çekim ve "KAFADAN!" yazısı çıkar. Hastane personeli de vurulabilir (ağır suç).
