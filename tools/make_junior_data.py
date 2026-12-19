# Çömez asistan diyalogları: acilde hastayı alan asistanlar gelip soru sorar, işi beceremeyince yardım ister.
# Üretir: game/junior_data.js + tools/vo_nurse.json'a jr_ anahtarları + tools/vo_junior_voices.json
# Seslendirme: python tools/make_nurse_vo.py
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

JUNIORS = {
    'berk': {'name': 'Asistan Berk', 'role': 'Acil Tıp · 1. yıl', 'f': False, 'voice': {'voice_id': 'emre', 'speed': 1.14, 'seed': 401}},
    'dilara': {'name': 'Asistan Dilara', 'role': 'Acil Tıp · 1. yıl', 'f': True, 'voice': {'voice_id': 'asli', 'speed': 1.1, 'seed': 402}},
}
# senaryo: j (asistan), open (asistan açılış), opts: [oyuncu cümlesi, [yanıt satırları], etki]
#   etki: ok True/False/None (puan), proc: 3D girişim türü (oyuncu kendisi gösterir)
#   satır: ['j' | 'me', metin]
SCEN = [
 {'id': 'tube', 'j': 'berk', 'open': [
    ['j', 'Abi, şey... yedi numaradaki travmalıya göğüs tüpü takmaya çalıştım. Takamadım abi.'],
    ['j', 'Kaburgaya dayandım, bir türlü geçemedim. Hasta da bana "kasap mısın oğlum" dedi.']],
  'opts': [
    ['Yıl olmuş 2077, hâlâ bir tüpü takamadın mı oğlum? Çekil, göstereyim.', [['j', 'Haklısın abi, rezil oldum. İzliyorum, not alıyorum.']], {'ok': True, 'proc': 'tube'}],
    ['Kaburganın üst kenarından gir, alt kenarda damar sinir paketi var. Künt diseksiyon, parmağını sok, sonra tüp. Bir daha dene.', [['j', 'Üst kenar, künt diseksiyon... tamam abi. Gidiyorum, bu sefer takacağım.'], ['me', 'Takamazsan nöbet listesinde bayramı sana yazarım, haberin olsun.'], ['j', 'Abi yapma ya! Tamam, takacağım.']], {'ok': True}],
    ['Bana ne oğlum, hasta senin değil mi? Git bir daha dene.', [['j', 'Abi ama hasta morarıyor... Peki, tamam.'], ['me', 'Dur dur, gel. Morarıyorsa iş ciddi. Göster bakayım.']], {'ok': False, 'proc': 'tube'}]]},
 {'id': 'intub', 'j': 'dilara', 'open': [
    ['j', 'Hocam! Üç numarayı entübe edemedim. İki deneme oldu, satürasyon seksen sekize düştü.'],
    ['j', 'Kordları göremiyorum hocam, her yer salya.']],
  'opts': [
    ['Dur! Denemeyi bırak, önce maske balonla oksijenle. Aspiratörü aç, sonra beraber bakarız.', [['j', 'Tamam hocam, balonluyorum. Satürasyon toparlanıyor.'], ['me', 'Aferin. Üçüncü deneme benden. Videolaringoskopu getir.']], {'ok': True, 'proc': 'intub'}],
    ['Bir daha dene, üçüncüde olur. Ben de ilk yılımda böyleydim.', [['j', 'Hocam... satürasyon yetmiş beş! Bradikardi başladı!'], ['me', 'Tamam tamam, çekil! Balon maske! Hiç denemeye devam edilir mi böyle?']], {'ok': False, 'proc': 'intub'}],
    ['2077\'de hâlâ tüpü kordlardan geçiremiyorsak yazık bize. Gel, laringoskopu tutuşundan başlayalım.', [['j', 'Hocam ben laringoskopu bıçak gibi tutuyordum galiba.'], ['me', 'Bileğini kırma, kolunla kaldır. Hadi, birlikte.']], {'ok': True, 'proc': 'intub'}]]},
 {'id': 'potas', 'j': 'berk', 'open': [
    ['j', 'Abi, diyaliz hastasının potasyumu altı virgül sekiz çıktı. EKG\'de sivri T var.'],
    ['j', 'Kayeksalat versem, sabaha düşer herhalde, değil mi abi?']],
  'opts': [
    ['Sabaha hasta kalmaz oğlum. Önce kalsiyum glukonat, kalbi koru. Sonra insülin dekstroz, salbutamol nebül. Nefrolojiyi de ara.', [['j', 'Kalsiyum, insülin, salbutamol. Tamam abi, koşuyorum!'], ['me', 'Koş koş. Kalsiyumu yavaş ver, monitörden ayrılma.']], {'ok': True}],
    ['Ver kayeksalatı, sabah bakarız.', [['j', 'Abi... monitörde QRS genişledi galiba.'], ['me', 'Ne duruyorsun! Kalsiyum glukonat, şimdi! Önce kalbi koruyoruz, kayeksalat çay kaşığıyla deniz boşaltmak gibi.']], {'ok': False}],
    ['Diyalize hemen bağlansın, başka bir şeye gerek yok.', [['j', 'Abi diyaliz ekibi kırk dakikaya gelirmiş.'], ['me', 'O zaman beklerken kalsiyum, insülin dekstroz, salbutamol. Diyaliz kesin tedavi ama köprüyü kurman lazım.']], {'ok': False}]]},
 {'id': 'trop', 'j': 'dilara', 'open': [
    ['j', 'Hocam, ishalli yaşlı teyzenin troponini biraz yüksek çıktı. Kardiyolojiyi arayayım mı?'],
    ['j', 'Geçen sefer Doktor Selin bana telefonda çok kızdı da...']],
  'opts': [
    ['Önce EKG ve kliniğe bak. Göğüs ağrısı yok, böbreği bozuk, hipovolemik. Seri troponin al, artış varsa ara. Ararken de EKG\'yi hazır tut.', [['j', 'Tamam hocam. Seri troponin, EKG... Sonra notlarımla arayacağım.'], ['me', 'Bak, hazırlıklı ararsan kimse sana kızmaz. Kızarsa da bana yönlendir.']], {'ok': True}],
    ['Ara tabii, troponin yüksekse hep kardiyoloji bakar.', [['j', 'Aradım hocam... Doktor Selin "EKG\'ye baktın mı kızım" dedi, kapattı.'], ['me', 'Haklı. Önce EKG, öykü, seri troponin. Sonra yine ararız, bu sefer beraber.']], {'ok': False}]]},
 {'id': 'lp', 'j': 'berk', 'open': [
    ['j', 'Abi LP yapıyorum, üç kere kemiğe çarptım. Hasta "doktor bey kemik mi topluyorsun" dedi.'],
    ['j', 'Ben galiba LP\'yi sevmiyorum abi.']],
  'opts': [
    ['LP de seni sevmiyor zaten. Hastayı fetal pozisyona al, iğneyi göbeğe doğru hafif sefalad ver. Çekil, göstereyim.', [['j', 'Fetal pozisyon, sefalad... Tamam abi, kamera kayıtta, izliyorum.']], {'ok': True, 'proc': 'lp'}],
    ['Daha kalın iğne al, kemiği deler geçersin.', [['j', 'Abi... bu doğru mu? Hemşire Ece bana garip garip baktı.'], ['me', 'Şaka yaptım oğlum, kalın iğne baş ağrısı yapar. Gel, beraber yapalım.']], {'ok': False, 'proc': 'lp'}]]},
 {'id': 'simit', 'j': 'berk', 'open': [
    ['j', 'Abi kantinden simit aldım, sana da aldım. Bir de... yeşil alanda yirmi hasta bekliyor.'],
    ['j', 'Hepsine ben mi bakayım?']],
  'opts': [
    ['Simit kabul, hastalar senin çömez. Takıldığında çağır, ama her soğuk algınlığı için değil.', [['j', 'Anlaşıldı abi. Bir de çay getireyim mi?'], ['me', 'Getir, ama hastaları bekletme. Kıdem böyle bir şey oğlum.']], {'ok': None}],
    ['Yarısı senin, yarısı benim. Ama ben kırmızı alandayım, yeşilin hepsi senin.', [['j', 'Abi bu hesapta bir yanlışlık var ama... tamam.'], ['me', 'Matematik değil bu, hiyerarşi. Hadi bakalım.']], {'ok': None}]]},
 {'id': 'ng', 'j': 'dilara', 'open': [
    ['j', 'Hocam, GİS kanamalı amcaya nazogastrik takmaya çalıştım, sonda ağzından çıktı.'],
    ['j', 'Amca da "kızım ben de bunu istemiyorum zaten" dedi.']],
  'opts': [
    ['Amca haklı. Burnu ölç, başı hafif öne eğik, yutkundururken ilerlet. Ağızdan çıkıyorsa kıvrılıyordur; sondayı soğut, sertleşsin.', [['j', 'Soğutmak! Aklıma hiç gelmedi hocam. Hemen deniyorum.'], ['me', 'Bak bakalım, bu sefer mideye gitsin, amca da gönlünü versin.']], {'ok': True}],
    ['2077\'de hâlâ nazogastrikle mi uğraşıyoruz? Bırak, endoskopi zaten bakacak.', [['j', 'Hocam gastroenteroloji kırk dakikaya gelecekmiş.'], ['me', 'Olsun. Endoskopiye kadar kanamayı izlemen lazım, tak şunu. Başı öne eğ, yutkundur.']], {'ok': False}]]},
]
ME_BACK = {  # 3D girişimden sonra asistanın yorumu
    'hi': ['j', 'Abi sen efsanesin! Ben bunu bir ayda öğrenemem.'],
    'mid': ['j', 'Tamam abi, oldu. Bu sefer bir sonrakini ben yapacağım.'],
    'lo': ['j', 'Abi... sen de biraz zorlandın ama. Merak etme, kimseye söylemem.'],
}
HI_ME = {'hi': ['me', 'Öğrenirsin. Ben de ilk yılımda kaburga saydım durdum.'], 'mid': ['me', 'Tamam, bir sonraki senin. Ben de arkanda olacağım.'], 'lo': ['me', 'Söylersen nöbet listesinde bayramı sana yazarım.']}

# hasta sunumu: asistan gerçek bir yatak hastasını muayene edip sana anlatır (ayrıntılar alt yazıda, vakadan)
PRES = {
    'o': ['j', 'Hocam, bir hastayı muayene ettim. Size sunabilir miyim?'],
    'p0': ['me', 'Anlat bakalım. Gel, dosyaya beraber bakalım.'],
    'r0': ['j', 'Tamam hocam, dosyayı açıyorum.'],
    'p1': ['me', 'Güzel. Tetkiklerini iste, monitöre al, sonuçlar çıkınca bana gel.'],
    'r1': ['j', 'Tamam hocam, kan tahlilleri ve EKG istiyorum. Çıkınca gelirim.'],
}
def key(*a): return 'jr_' + '_'.join(re.sub(r'[^a-z0-9]', '', str(x).lower()) for x in a)
vo = json.loads((ROOT / 'tools' / 'vo_nurse.json').read_text(encoding='utf-8'))
for k in [k for k in vo if k.startswith('jr_')]: del vo[k]
out = {'juniors': {k: {x: v[x] for x in ('name', 'role', 'f')} for k, v in JUNIORS.items()}, 'scen': [], 'back': {}}
def L(sid, j, part, i, w, t):
    k = key(sid, part, i) if sid not in ('back', 'pres') else key(sid, j, part, i); vo[k] = {'who': 'deniz' if w == 'me' else 'j_' + j, 't': t}; return [w, t, k]
for sc in SCEN:
    j = sc['j']; o = {'id': sc['id'], 'j': j, 'open': [L(sc['id'], j, 'o', i, w, t) for i, (w, t) in enumerate(sc['open'])], 'opts': []}
    for n, (me, rep, eff) in enumerate(sc['opts']):
        o['opts'].append({'me': L(sc['id'], j, f'p{n}', 0, 'me', me), 'rep': [L(sc['id'], j, f'r{n}', i, w, t) for i, (w, t) in enumerate(rep)], **eff})
    out['scen'].append(o)
for j in JUNIORS:
    out['back'][j] = {q: [L('back', j, q, 0, *ME_BACK[q]), L('back', j, q + 'me', 0, *HI_ME[q])] for q in ME_BACK}
out['pres'] = {j: {q: L('pres', j, q, 0, *PRES[q]) for q in PRES} for j in JUNIORS}
(ROOT / 'tools' / 'vo_junior_voices.json').write_text(json.dumps({'j_' + k: v['voice'] for k, v in JUNIORS.items()}, ensure_ascii=False, indent=1), encoding='utf-8')
(ROOT / 'tools' / 'vo_nurse.json').write_text(json.dumps(vo, ensure_ascii=False, indent=1), encoding='utf-8')
(ROOT / 'game' / 'junior_data.js').write_text('// tools/make_junior_data.py üretir; elle düzenleme\nexport const JUNIOR_DATA = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')
print('senaryo', len(SCEN), 'ses', sum(1 for k in vo if k.startswith('jr_')))
