# USG simülatörü · ChatGPT ve Gemini'den alınan öneriler (özet)

Soru: FAST, akciğer, kalp EKO, aort ve safra kesesi B-mod görüntülerinin gerçekçi olması için sayısal tarif ve uygun lisanslı 3D anatomi kaynakları.

## Ortak öneriler
- **Ekojenite sırası** (koyudan parlağa): serbest sıvı/kan < böbrek medullası < böbrek korteksi < karaciğer < dalak < renal sinüs yağı/diyafram/fasya < kemik korteksi (arkasında gölge).
- **Serbest sıvı** keskin açılı kama/hilal biçiminde, organ yüzeylerini izler; arkasında posterior güçlenme olur. Yuvarlak balon gibi çizilmemeli. Sıvı yokken potansiyel boşluk siyah yarık gibi görünmemeli.
- **Solunum:** inspiryumda diyafram, karaciğer ve böbrek 1–2 cm kaudale kayar.
- **Plevra** en parlak, ince yatay çizgidir (kaburgalarla "yarasa işareti").
  - Sliding nefesle ileri-geri kayan parıltıdır; yalnız plevra ve hemen altı hareket eder, üstteki dokular sabittir.
  - Gemini her nefeste yaklaşık 0,5–1,5 cm yatay öteleme önerdi; ChatGPT 1–10 mm'yi animasyon için başlangıç değeri olarak verdi.
- **A çizgileri** plevra derinliğinin katlarında tekrarlar ve sönümlenir. **B çizgileri** plevradan başlayıp ekranın altına kadar sönmeden uzanır, sliding ile salınır ve geçtikleri yerde A çizgilerini siler.
- **M-mod:** deniz kıyısında plevranın üstü sabit çizgiler, altı kum gibidir; barkodda her yer düz çizgidir. Barkod tek başına pnömotoraks tanısı değildir.
- **Lung point:** kısmi pnömotoraksta kayan ve kaymayan plevranın sınırıdır, nefesle yer değiştirir.
- **Kalp:**
  - Ölçüler: normal EF %55–70, düşük EF <%30–40, hiperdinamikte ventrikül sistolde neredeyse kapanır.
  - Efüzyon boyutu: küçük <1 cm, orta 1–2 cm, büyük >2 cm. Büyük efüzyonda kalp sıvı içinde sallanır.
  - Tamponad bulguları: diyastolde RV serbest duvarının çökmesi ve sağ atriyumun sistolik çökmesi.
  - PE: RV/LV oranı >1, D-şekilli septum.
  - VCİ: >2,1 cm ve kollaps <%50 ise basınç yüksek.
- **Aort:** normal çap <3 cm, AAA ≥3 cm, ölçüm dış duvardan dış duvara. Mural trombüs gri yarımay biçimindedir, akan lümen eksantrik olabilir.
- **Safra kesesi:** normal duvar ≤3 mm. Taş parlak bir odak olarak görünür ve arkasında temiz bir gölge bırakır. Kolesistitte duvar ≥3 mm, katmanlıdır ve çevresinde ince hilal biçiminde sıvı vardır. Çamur (sludge) gölge vermez.

## Lisanslı 3D kaynaklar (indirmeden önce her dosyanın kendi lisansına bak)
- BodyParts3D: organ mesh'leri (OBJ). Lisans CC BY 4.0 ya da CC BY-SA 2.1 JP; sürüme göre değişiyor.
- Z-Anatomy: BodyParts3D türevi, temiz topoloji, Blender/GLB biçiminde, CC BY-SA 4.0.
- NIH 3D / Heart Library: MRI'dan üretilmiş, odacıklı kalp modelleri; lisans modele göre değişiyor.
- 3D-IRCADb-01: gerçek BT'den çıkarılmış karaciğer damarları (lisansı kontrol edilmeli).

## Oyuna geçirilenler (2026-12-19)
- Sliding genliği artırıldı; plevra altı dokusu kaymada canlı, pnömotoraksta yok. M-mod şeridi eklendi.
- B çizgileri bulundukları yerde A çizgilerini siliyor.
- Perikardiyal efüzyonda kalp sallanıyor (swinging heart).
- Kalp EKO muayenesi: subksifoid, parasternal ve apikal pencereler; normal, efüzyon/tamponad, düşük EF ve hiperdinamik kalp.

## Sonraya kalanlar
- Lung point, diyafram üstü ayna artefaktı, odacıklı kalp modeli (RV çökmesi, PE'de RV dilatasyonu) ve VCİ çapı/kollapsı.
