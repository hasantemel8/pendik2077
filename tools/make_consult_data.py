# Konsültasyon verisi: bölüm rehberi (dahili / nöbetçi cep), konsültan sesleri ve vaka diyalogları.
# Üretir: game/consult_data.js (oyun) + tools/vo_nurse.json'a cg_/cs_ anahtarları (seslendirme: make_nurse_vo.py)
# Kullanım: python tools/make_consult_data.py
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

# v: ses anahtarı · dah: dahili · cep: nöbetçi cep (7 hane) · dr: konsültanın adı
DEPTS = [  # (bölüm adı, kısa kod, dahili, nöbetçi cep, konsültan, cinsiyet f/m)
    ('Kardiyoloji', 'kard', '2210', '5321210', 'Dr. Selin', 'f'),
    ('İç Hastalıkları', 'dah', '2300', '5331300', 'Dr. Kemal', 'm'),
    ('İç Hastalıkları · Nefroloji', 'nef', '2320', '5331320', 'Dr. Gül', 'f'),
    ('İç Hastalıkları · Gastroenteroloji', 'gas', '2330', '5331330', 'Dr. Onur', 'm'),
    ('İç Hastalıkları · Endokrinoloji', 'end', '2340', '5331340', 'Dr. Pınar', 'f'),
    ('Genel Cerrahi', 'gc', '2410', '5341410', 'Dr. Barış', 'm'),
    ('Beyin ve Sinir Cerrahisi', 'bc', '2450', '5341450', 'Dr. Cem', 'm'),
    ('Ortopedi ve Travmatoloji', 'orto', '2470', '5341470', 'Dr. Volkan', 'm'),
    ('Üroloji', 'uro', '2480', '5341480', 'Dr. Emre', 'm'),
    ('Plastik Cerrahi', 'plas', '2490', '5341490', 'Dr. Can', 'm'),
    ('Nöroloji', 'nrl', '2510', '5351510', 'Dr. Ayşe', 'f'),
    ('Göğüs Hastalıkları', 'gh', '2350', '5331350', 'Dr. Ezgi', 'f'),
    ('Göğüs Cerrahisi', 'gcr', '2420', '5341420', 'Dr. Hakan', 'm'),
    ('Kalp ve Damar Cerrahisi', 'kdc', '2230', '5321230', 'Dr. Tarık', 'm'),
    ('Anesteziyoloji ve Reanimasyon (Yoğun Bakım)', 'yb', '2600', '5361600', 'Dr. Nalan', 'f'),
    ('Enfeksiyon Hastalıkları', 'enf', '2360', '5331360', 'Dr. Serdar', 'm'),
    ('Kadın Hastalıkları ve Doğum', 'kd', '2700', '5371700', 'Dr. Esra', 'f'),
    ('Çocuk Sağlığı ve Hastalıkları', 'cocuk', '2800', '5381800', 'Dr. İrem', 'f'),
    ('Çocuk Yoğun Bakım', 'cyb', '2810', '5381810', 'Dr. Sibel', 'f'),
    ('Çocuk Gastroenterolojisi', 'cgas', '2820', '5381820', 'Dr. Melike', 'f'),
    ('Çocuk Cerrahisi', 'ccr', '2830', '5381830', 'Dr. Okan', 'm'),
    ('Kulak Burun Boğaz', 'kbb', '2520', '5351520', 'Dr. Erdem', 'm'),
    ('Göz Hastalıkları', 'goz', '2530', '5351530', 'Dr. Derya', 'f'),
    ('Ruh Sağlığı ve Hastalıkları', 'psi', '2540', '5351540', 'Dr. Neslihan', 'f'),
    ('Fiziksel Tıp ve Rehabilitasyon', 'ftr', '2550', '5351550', 'Dr. Hülya', 'f'),
    ('Sualtı Hekimliği ve Hiperbarik Tıp', 'hip', '2560', '5351560', 'Dr. Levent', 'm'),
]
SHORT = {'kard': 'Kardiyoloji', 'dah': 'Dahiliye', 'nef': 'Nefroloji', 'gas': 'Gastroenteroloji', 'end': 'Endokrinoloji', 'gc': 'Genel cerrahi', 'bc': 'Beyin cerrahi',
         'orto': 'Ortopedi', 'uro': 'Üroloji', 'plas': 'Plastik cerrahi', 'nrl': 'Nöroloji', 'gh': 'Göğüs hastalıkları', 'gcr': 'Göğüs cerrahisi', 'kdc': 'Kalp damar cerrahisi',
         'yb': 'Yoğun bakım', 'enf': 'Enfeksiyon', 'kd': 'Kadın doğum', 'cocuk': 'Çocuk sağlığı', 'cyb': 'Çocuk yoğun bakım', 'cgas': 'Çocuk gastroenteroloji', 'ccr': 'Çocuk cerrahisi',
         'kbb': 'Kulak burun boğaz', 'goz': 'Göz', 'psi': 'Psikiyatri', 'ftr': 'Fizik tedavi', 'hip': 'Hiperbarik'}
FV = ['leyla', 'zeynep', 'asli', 'elif', 'nesrin', 'nermin', 'sevgi']; MV = ['tolga', 'selim', 'kerem', 'hakan', 'emre', 'deniz']
# genel replikler (vakaya özel diyalog yoksa)
def generic(v, dr):
    s = SHORT[v]; dr = dr.replace('Dr. ', 'Doktor ')
    return {
        'ans': 'Alo, efendim hocam.',
        'cep': 'Alo, efendim hocam. Elim doluydu, dahiliyi duyamadım.',
        'not': f'Hocam anlattığınıza göre bu tablo bizi ilgilendirmiyor. Konsültasyona gerek görmüyorum; başka bir şey olursa yine arayın.',
        'gel': 'Tamam hocam, tetkikleri sistemden açıyorum. Geliyorum, beş dakikaya oradayım.',
        'notbed': f'Hocam hastayı muayene ettim, tetkiklerine de baktım. {s} açısından acil bir patoloji yok, bizlik değil. Notumu sisteme yazdım; ilgili branşa danışın.',
        'own': f'Hocam baktım, tetkiklerini de inceledim. Hasta bizlik; {s.lower() if s != "Dahiliye" else "dahiliye"} servisine yatırıyoruz. Tedavisini ben düzenlerim.',
        'stall': 'Hocam, şu an bize ait bir tablo göremiyorum. Önce diğer branşlar bir görsün, tetkikler tamamlansın, sonra biz değerlendiririz.',
        'again': 'Hocam az önce baktım, notumu sisteme yazdım. Yeni bir gelişme varsa söyleyin.',
        'kase': f'Hocam, hastayı kaşeyle bize yatırmışsınız. Bir telefon edip konuşsaydık keşke. Peki, servise alıyoruz; ama bu hasta aslında bizlik değildi.',
        'kaseok': f'Hocam, kaşeli yatışı gördüm. Haklısınız, hasta zaten bizlikti; uzattık, kusura bakmayın. Servise alıyoruz.',
    }
ME_REQ = 'Hocam merhaba, ben acilden Doktor Deniz. Bir hastam için konsültasyon istiyorum.'
ECE_NOANS = 'Hocam dahili açmıyor. Nöbetçinin cep numarası rehberde yazıyor, oradan deneyin.'
ECE_KASE = 'Tamam hocam, kaşenizi bastım, hasta yatış listesine girdi. Konsültanı haberdar ediyorum.'

# vaka diyalogları: call (telefon), exam (muayene/tetkik), say (yatak başı konuşma); c = konsültan, me = biz
CASES = {
 'x_aby_trop': {'final': 'İç Hastalıkları', 'c': {
   'kard': {'need': True, 'own': False,
     'call': [['c', 'Alo, efendim hocam.'],
              ['me', 'Hocam acilden Deniz. Yetmiş dört yaşında kadın hasta; üç gündür kusma ve ishal var. Prerenal akut böbrek hasarı düşündük, kreatinin üç virgül dört. Troponin yüz seksen, kontrolde iki yüz on. Göğüs ağrısı yok.'],
              ['c', 'EKG\'de iskemik değişiklik var mı?'],
              ['me', 'Sinüs taşikardisi var, ST değişikliği yok.'],
              ['c', 'Tamam, eko cihazını alıp geliyorum, bir bakalım.']],
     'exam': 'Yatak başı EKO: EF %60, segmenter duvar hareket bozukluğu yok, kapaklar normal, perikardiyal efüzyon yok. VCI ince ve solunumla kollabe (hipovolemi).',
     'say': [['c', 'Hocam baktım. Ekoda duvar hareket bozukluğu yok, kasılma iyi. Hasta hipovolemik ve böbrek fonksiyonu bozuk; bu troponin yüksekliği sekonder, tip iki miyokard hasarı. Primer koroner olay düşünmüyorum.'],
             ['me', 'Kardiyoloji yatışı düşünmüyorsunuz yani.'],
             ['c', 'Hayır hocam, bizlik değil. Dahiliyeye yatsın, sıvısını alsın; seri troponin ve EKG takibi yapılsın. Göğüs ağrısı olursa tekrar ararsınız.']]},
   'nef': {'need': True, 'own': False,
     'call': [['c', 'Alo, efendim hocam.'],
              ['me', 'Hocam acilden arıyorum. Yetmiş dört yaşında kadın, üç gündür kusma ishal, kreatinin bazalde sıfır virgül dokuz, şimdi üç virgül dört.'],
              ['c', 'Potasyum kaç, idrar çıkışı var mı?'],
              ['me', 'Potasyum beş virgül altı. İdrar az ama var, sonda taktık, saatlik takipteyiz.'],
              ['c', 'Tamam, gelip bakayım.']],
     'exam': 'Kan gazı: pH 7,31, HCO₃ 18. İdrar sodyumu < 20 mmol/L, FENa %0,6 (prerenal). Sıvı yükü bulgusu yok.',
     'say': [['c', 'Hocam prerenal akut böbrek hasarı, hipovolemiye bağlı. Acil diyaliz endikasyonu yok: ağır asidoz yok, potasyum beş virgül altı, sıvı yükü yok.'],
             ['c', 'Dahiliye servisine yatsın. Sıvı replasmanı, nefrotoksik ilaçları kessinler, idrar çıkışını izlesinler. Ben konsültan olarak takip ederim.']]},
   'dah': {'need': True, 'own': True, 'late': True,
     'call': [['c', 'Alo, efendim hocam. Serviste kod vardı, dahiliyi duyamadım.'],
              ['me', 'Hocam yetmiş dört yaşında kadın; prerenal akut böbrek hasarı ve troponin yüksekliği var. Kardiyoloji eko yaptı, sekonder dedi; nefroloji de dahiliye yatışını önerdi.'],
              ['c', 'Notları sistemden görüyorum. Tamam, geliyorum.']],
     'exam': 'Dahiliye değerlendirmesi: hipovolemik, mukozalar kuru, ortostatik hipotansiyon. Kardiyoloji ve nefroloji önerileri okundu.',
     'say': [['c', 'Hocam notları okudum. Prerenal akut böbrek hasarı ve sekonder troponin yüksekliği. Hasta bizim, dahiliye servisine yatırıyoruz.'],
             ['me', 'Teşekkürler hocam. Sıvısı başladı, saatlik idrar takibindeyiz.'],
             ['c', 'Tamam, sabah vizitte nefroloji de görsün. Elinize sağlık.']]}}},
 'x_multitravma': {'final': 'Genel Cerrahi', 'c': {
   'bc': {'need': True, 'own': False,
     'call': [['c', 'Alo, efendim hocam.'],
              ['me', 'Hocam acilden arıyorum. Otuz sekiz yaşında erkek, iskeleden dört metre düşmüş. GKS on dört. Beyin tomografisinde sağ frontalde dört milimetrelik subdural hematom var.'],
              ['c', 'Orta hat kayması var mı, antikoagülan kullanıyor mu?'],
              ['me', 'Kayma yok, ilaç kullanmıyor. Pupiller izokorik.'],
              ['c', 'Tamam, görüntülere bakıp geliyorum.']],
     'exam': 'Nörolojik muayene: GKS 14 (V4), lateralize bulgu yok. BT: sağ frontal 4 mm SDH, orta hat kayması yok, bazal sisternler açık.',
     'say': [['c', 'Hocam dört milimetre subdural, kayma yok; cerrahi endikasyon yok. Altı saat sonra kontrol tomografi, saatlik nörolojik takip.'],
             ['me', 'Hastayı siz mi alırsınız?'],
             ['c', 'Hayır hocam, hastanın ana sorunu batın. Genel cerrahi yatırsın, biz konsültan olarak izleriz. Bilinç düşerse hemen arayın.']]},
   'gc': {'need': True, 'own': True,
     'call': [['c', 'Alo, efendim hocam.'],
              ['me', 'Hocam otuz sekiz yaşında erkek, yüksekten düşme. Tomografide dalakta grade iki laserasyon var, aktif kaçak yok. İki litre sıvıdan sonra tansiyon yüz on sekize yetmiş iki, nabız doksan sekiz.'],
              ['c', 'Hemoglobin kaç, kontrolü baktınız mı?'],
              ['me', 'On iki virgül bir, bir saat sonra on bir virgül sekiz.'],
              ['c', 'Geliyorum hocam.']],
     'exam': 'Batın: sol üst kadranda hassasiyet, defans yok. FAST: perisplenik az miktarda sıvı. Hemodinami stabil.',
     'say': [['c', 'Hocam dalak grade iki, hemodinami stabil, aktif kontrast kaçağı yok. Ameliyat düşünmüyoruz, non-operatif takip.'],
             ['c', 'Hasta multitravma, ana branş biziz. Genel cerrahi yoğun bakımına alıyoruz; altı saatte bir hemoglobin. Beyin cerrahi ve ortopedi konsültan olarak izlesin.'],
             ['me', 'Tamam hocam, ortopediye de haber verdim.']]},
   'orto': {'need': True, 'own': False, 'late': True,
     'call': [['c', 'Alo, efendim hocam. Ameliyattaydım, yeni çıktım.'],
              ['me', 'Hocam otuz sekiz yaşında erkek, yüksekten düşme; sağ femur cisim kırığı var, distal nabızlar alınıyor.'],
              ['c', 'Açık kırık mı? Kompartman bulgusu var mı?'],
              ['me', 'Kapalı, kompartman bulgusu yok. Ateli biz yaptık.'],
              ['c', 'Tamam, geliyorum.']],
     'exam': 'Sağ uyluk: deformite, kapalı kırık. Distal nabızlar palpabl, kompartman bulgusu yok. Grafi: femur cisim transvers kırığı.',
     'say': [['c', 'Hocam femur cisim kırığı, kapalı, nörovasküler sağlam. Şimdilik iskelet traksiyonu, yirmi dört saat içinde intramedüller çivi planlarız.'],
             ['me', 'Hastayı ortopediye mi yatıralım?'],
             ['c', 'Hayır hocam, dalak laserasyonu ve kafa travması varken ana branş genel cerrahi olmalı. Biz ortak takip ederiz, ameliyatı oradan planlarız.']]}}},
 'x_gis_varfarin': {'final': 'İç Hastalıkları · Gastroenteroloji', 'c': {
   'gas': {'need': True, 'own': True, 'late': True,
     'call': [['c', 'Alo, efendim hocam. Endoskopi ünitesindeydim, buyurun.'],
              ['me', 'Hocam seksen bir yaşında erkek, varfarin kullanıyor. İki gündür melena var, hemoglobin yediye düşmüş, INR dört virgül sekiz. Glasgow-Blatchford skoru yüksek.'],
              ['c', 'Hemodinamisi nasıl, kan istediniz mi?'],
              ['me', 'Nabız yüz on sekiz, tansiyon doksan beşe altmış. İki ünite eritrosit, protrombin kompleks konsantresi ve K vitamini verdik. PPİ infüzyonu başladı.'],
              ['c', 'Çok iyi. Endoskopiyi hazırlatıyorum, hemen geliyorum.']],
     'exam': 'Acil endoskopi: bulbus ön duvarda Forrest 1b sızıntı tarzı kanayan ülser. Adrenalin enjeksiyonu + hemoklips ile hemostaz sağlandı.',
     'say': [['c', 'Hocam bulbusta sızıntı yapan ülser vardı, adrenalin ve klipsle durdurduk. Hasta bizim; gastroenteroloji servisine yatıyor.'],
             ['c', 'Yüksek doz PPİ infüzyonu, yetmiş iki saat yakın takip. Helikobakter biyopsisi de aldık.'],
             ['me', 'Antikoagülanı ne yapalım hocam?'],
             ['c', 'Şimdilik kesik kalsın. Kanama durdu; kardiyoloji ile birlikte birkaç gün içinde yeniden başlarız.']]},
   'kard': {'need': True, 'own': False,
     'call': [['c', 'Alo, efendim hocam.'],
              ['me', 'Hocam seksen bir yaşında erkek, AF nedeniyle varfarin kullanıyor; üst GİS kanaması var, hemoglobin yedi. Troponin doksan beşten yüz yirmiye çıktı, EKG\'de yaygın bir milimetre ST çökmesi var.'],
              ['c', 'Göğüs ağrısı tarifliyor mu?'],
              ['me', 'Yok, yalnız halsizlik ve baş dönmesi.'],
              ['c', 'Tamam, bakmaya geliyorum.']],
     'exam': 'Yatak başı EKO: EF %50, yeni segmenter duvar hareket bozukluğu yok. AF, ventrikül hızı 118.',
     'say': [['c', 'Hocam bu tablo anemiye bağlı; tip iki miyokard hasarı. Ekoda yeni duvar hareket bozukluğu yok. Önce kanama durmalı.'],
             ['c', 'Bizlik değil. Transfüzyonla hemoglobini sekiz civarında tutun, hız kontrolünü sıvı ve kanla sağlarız. Antikoagülanı kanama kontrol altına alınınca yeniden değerlendiririz.']]}}},
 'x_senkop_af': {'final': 'Kardiyoloji', 'c': {
   'nrl': {'need': False, 'own': False,
     'call': [['c', 'Alo, efendim hocam.'],
              ['me', 'Hocam altmış sekiz yaşında kadın, mutfakta bayılmış, başını çarpmış. Beyin tomografisi normal.'],
              ['c', 'Nöbet tarifliyorlar mı? Nörolojik defisit var mı?'],
              ['me', 'Kasılma yok, idrar kaçırma yok. Muayene normal. Monitörde AF ve duraklamalar görüyoruz.'],
              ['c', 'Yine de gelip bakayım.']],
     'exam': 'Nörolojik muayene normal. Postiktal dönem yok, dil ısırma yok. BT normal.',
     'say': [['c', 'Hocam nörolojik muayene tamamen normal, nöbet öyküsü yok. Monitördeki duraklamalarla bu kardiyak senkop.'],
             ['c', 'Bizlik değil, kardiyolojiye danışın. Nöroloji yatışı gerekmiyor.']]},
   'kard': {'need': True, 'own': True,
     'call': [['c', 'Alo, efendim hocam.'],
              ['me', 'Hocam altmış sekiz yaşında kadın, senkop. EKG\'de yeni AF, hız yüz elliye çıkıyor, aralarda üç virgül sekiz saniyelik duraklamalar var.'],
              ['c', 'Hız kontrolü için bir şey verdiniz mi?'],
              ['me', 'Vermedik, duraklamalar yüzünden bekledik. Transkutan pace pedleri takılı.'],
              ['c', 'Çok doğru. Hemen geliyorum.']],
     'exam': 'Monitör: AF, hız 60–150 arasında; dönüşte 3,8 sn sinüs duraklaması. EKO: EF %55, sol atriyum geniş.',
     'say': [['c', 'Hocam taşi-bradi sendromu, hasta sinüs düğümü hastalığı. Hız kontrol ilacı verilseydi duraklamalar uzardı, iyi ki beklemişsiniz.'],
             ['c', 'Hasta bizim; koroner yoğun bakıma alıyoruz, geçici pace hazır. Kalıcı pacemaker planlanacak. Antikoagülasyonu da biz başlatırız.']]}}},
}

import sys; sys.path.insert(0, str(Path(__file__).resolve().parent))
from consult_cases2 import CASES2
CASES.update(CASES2)
from consult_cases3 import CASES3
CASES.update(CASES3)
from consult_cases4 import CASES4
CASES.update(CASES4)
from consult_cases5 import CASES5
CASES.update(CASES5)

def keyify(*a): return '_'.join(re.sub(r'[^a-z0-9]', '', str(x).lower()) for x in a)
vo = json.loads((ROOT / 'tools' / 'vo_nurse.json').read_text(encoding='utf-8'))
for k in [k for k in vo if k.startswith(('cg_', 'cs_'))]: del vo[k]
out = {'depts': [], 'cases': {}, 'me_req': ME_REQ, 'ece_noans': ECE_NOANS, 'ece_kase': ECE_KASE}
vo['ece_noans'] = {'who': 'ece', 't': ECE_NOANS}; vo['ece_kase'] = {'who': 'ece', 't': ECE_KASE}
vo['cg_me_req'] = {'who': 'deniz', 't': ME_REQ}
voices = {'deniz': {'voice_id': 'murat', 'speed': 1.0, 'seed': 7}}
nf = nm = 0
for name, v, dah, cep, dr, sx in DEPTS:
    if sx == 'f': vid = FV[nf % len(FV)]; sp = 1.04 + 0.03 * (nf // len(FV)); nf += 1
    else: vid = MV[nm % len(MV)]; sp = 1.0 + 0.05 * (nm // len(MV)); nm += 1
    voices['c_' + v] = {'voice_id': vid, 'speed': round(sp, 2), 'seed': 300 + len(voices)}
    g = generic(v, dr); out['depts'].append({'name': name, 'v': v, 'dah': dah, 'cep': cep, 'dr': dr, 'f': sx == 'f', 'g': g})
    for gk, t in g.items(): vo[f'cg_{v}_{gk}'] = {'who': 'c_' + v, 't': t}
for cid, C in CASES.items():
    oc = {'final': C['final'], 'c': {}}
    if C.get('dispute'): oc['dispute'] = C['dispute']
    for v, d in C['c'].items():
        e = {k: d[k] for k in ('need', 'own', 'exam') if k in d}; e['late'] = d.get('late', False)
        for part in ('call', 'say'):
            e[part] = []
            for i, (w, t) in enumerate(d[part]):
                k = keyify('cs', cid[2:], v, part, i); vo[k] = {'who': 'deniz' if w == 'me' else 'c_' + v, 't': t}
                e[part].append([w, t, k])
        oc['c'][v] = e
    out['cases'][cid] = oc
(ROOT / 'tools' / 'vo_consult_voices.json').write_text(json.dumps(voices, ensure_ascii=False, indent=1), encoding='utf-8')
(ROOT / 'tools' / 'vo_nurse.json').write_text(json.dumps(vo, ensure_ascii=False, indent=1), encoding='utf-8')
(ROOT / 'game' / 'consult_data.js').write_text('// tools/make_consult_data.py üretir; elle düzenleme\nexport const CONSULT_DATA = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')
print('bölüm', len(DEPTS), 'vaka', len(CASES), 'ses anahtarı', sum(1 for k in vo if k.startswith(('cg_', 'cs_'))))
