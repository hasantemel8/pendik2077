// HASTA ORDERI: asistanın yazdığı order (tetkik, ilaç, görüntüleme, izlem). Vakaya göre gerekenler kurallardan çıkar;
// asistan bazen birini unutur. Uzman olarak order'ı açıp (O) eksiği arama kutusundan bulup eklersin: doğruysa ek para + itibar.
const BASE = ['Monitörizasyon (EKG, SpO₂, TA)', 'Damar yolu', 'Hemogram', 'Biyokimya (BUN, kreatinin, elektrolit)'];
// [desen (vaka metni: şikâyet + öykü + doğru şıklar), orderlar]
// kural: [desen, orderlar, seçenek]  on: 'cc' (şikâyet + kategori) | 'dx' (şikâyet + kategori + doğru şıklar); not: dışlayan desen
// öykü metni bilerek taranmaz: "troponin normal", "gebelik testi negatif" gibi geçen sözcükler yanlış order üretiyordu
const BLEED = /kanama|melena|hematemez|hematokezya|subdural|epidural|varfarin|antikoagül|hemoraj|inme|hemipleji|afazi/i;
const RULES = [
  [/göğüs ağrı|akut koroner|STEMI|NSTEMI|anjina/i, ['12 derivasyon EKG', 'Troponin'], { on: 'cc' }],
  [/göğüs ağrı|akut koroner|STEMI|NSTEMI|anjina/i, ['Asetilsalisilik asit 300 mg çiğnetme'], { on: 'dx', not: BLEED }],
  [/STEMI|ST elevasyon/i, ['Kardiyoloji acil konsültasyonu'], { on: 'dx', not: BLEED }],
  [/aritmi|atriyal fibrilasyon|taşikardi|bradikardi|blok|senkop|bayılma|çarpıntı|İleti/i, ['12 derivasyon EKG', 'Magnezyum'], { on: 'cc' }],
  [/kalp yetmezli|ortopne|bacaklarda şişlik|akciğer ödemi/i, ['NT-proBNP', 'Akciğer grafisi'], { on: 'dx' }],
  [/sepsis|septik|ateş|pnömoni|menenjit|piyelonefrit|selülit|ürosepsis/i, ['Kan kültürü (2 set)', 'Laktat', 'CRP', 'Geniş spektrumlu antibiyotik'], { on: 'dx' }],
  [/öksürük|balgam|nefes darlığı|dispne|KOAH|astım|Solunum/i, ['Akciğer grafisi', 'Arter kan gazı'], { on: 'cc' }],
  [/KOAH|astım|hışıltı|wheez/i, ['Salbutamol + ipratropium nebül', 'Metilprednizolon IV'], { on: 'dx' }],
  [/pulmoner emboli|PE\b|DVT|derin ven/i, ['BT pulmoner anjiyografi', 'Arter kan gazı'], { on: 'dx' }],
  [/inme|hemipleji|afazi|konuşamıyor|güçsüzlük|kuvvet kaybı/i, ['Kan şekeri (parmak ucu)', 'Beyin BT', 'BT anjiyografi', 'PT/INR, aPTT'], { on: 'cc', not: /hiperkalemi|potasyum|hipokalemi|kalemi|K⁺|K\+|KOAH|Metabolik|kalsiyum \(glukonat|hemodiyaliz/i }],
  [/bilinç|konfüzyon|nöbet|kasıl|baş ağrısı|Nöroloji/i, ['Kan şekeri (parmak ucu)', 'Beyin BT'], { on: 'cc' }],
  [/status|nöbet geçir|kasılma/i, ['Lorazepam / diazepam IV'], { on: 'cc' }],
  [/menenjit|ense sertliği/i, ['Lomber ponksiyon', 'Seftriakson IV'], { on: 'dx' }],
  [/travma|kaza|düşme|düştü|yaralanma|darp|bıçak|ateşli silah|çarpma|Travma/i, ['Kan grubu + cross-match', 'FAST / eFAST USG', 'Tetanoz profilaksisi'], { on: 'cc', not: /kesi|kesik|laserasyon/i }],
  [/kafa|GKS|bilinç kaybı/i, ['Beyin BT', 'Servikal BT'], { on: 'cc', not: /baş ağrısı/i }],
  [/kırık|deformite|kalça/i, ['Etkilenen bölge grafisi', 'Analjezi (parasetamol / opioid)'], { on: 'cc', not: /nefes darlığı|emboli|göğüs ağrı/i }],
  [/kesi|laserasyon|kesik/i, ['Yara irrigasyonu + sütür seti', 'Tetanoz profilaksisi'], { on: 'cc' }],
  [/melena|hematemez|hematokezya|kanlı kusma|siyah dışkı|GİS kanama|varis kanama/i, ['Kan grubu + cross-match', 'PT/INR, aPTT', 'Pantoprazol IV', 'Eritrosit süspansiyonu hazırlığı'], { on: 'dx' }],
  [/varfarin|INR yüksek/i, ['PT/INR, aPTT', 'K vitamini IV'], { on: 'cc' }],
  [/karın ağrı|apandisit|kolesist|pankreatit|ileus|perforasyon|akut batın|GİS ve Cerrahi/i, ['Amilaz / lipaz', 'Karaciğer fonksiyon testleri', 'Batın USG', 'Tam idrar tetkiki'], { on: 'cc' }],
  [/ileus|bağırsak tıkanıklığı|safralı kusma|karın şişliği/i, ['Ayakta direkt batın grafisi', 'Nazogastrik sonda'], { on: 'dx' }],
  [/pankreatit/i, ['Trigliserid', 'Kalsiyum'], { on: 'dx' }],
  [/vajinal kanama|ektopik|adet gecikme|gebe|Jinekoloji/i, ['β-hCG', 'Kan grubu + cross-match', 'Transvajinal / pelvik USG'], { on: 'cc', sex: 'kadın' }],
  [/karın ağrı|bulantı|kusma|senkop|bayılma/i, ['β-hCG'], { on: 'cc', sex: 'kadın', age: [15, 50] }],
  [/ketoasidoz|DKA|hiperglisemi|şekeri yüksek/i, ['Kan şekeri (parmak ucu)', 'Venöz kan gazı', 'İdrarda keton', 'İnsülin infüzyonu'], { on: 'dx' }],
  [/hipoglisemi|şekeri düşük/i, ['Kan şekeri (parmak ucu)', '%10–20 dekstroz IV'], { on: 'dx' }],
  [/hiperkalemi|potasyum yüksek|kalsiyum \(glukonat|insülin \+ dekstroz/i, ['12 derivasyon EKG', 'Venöz kan gazı', 'Kalsiyum glukonat IV', 'İnsülin + dekstroz'], { on: 'dx' }],
  [/akut böbrek|kreatinin|diyaliz|idrar çıkış/i, ['Venöz kan gazı', 'Tam idrar tetkiki'], { on: 'dx' }],
  [/hiponatremi|hipernatremi|sodyum/i, ['İdrar sodyum / osmolalite', 'Serum osmolalite'], { on: 'dx' }],
  [/tirotoksik|tiroid fırtına|miksödem/i, ['TSH, sT4'], { on: 'dx' }],
  [/zehirlen|intoksikasyon|ilaç alımı|doz aşımı|içmiş|yutmuş|Toksikoloji/i, ['Venöz kan gazı', '12 derivasyon EKG', 'Ulusal Zehir Danışma Merkezi (114)'], { on: 'cc', not: /karbon ?monoksit|soba|COHb|ailece baş ağrısı/i }],
  [/ilaç alımı|doz aşımı|intihar|çok sayıda hap/i, ['Parasetamol + salisilat düzeyi'], { on: 'dx' }],
  [/karbon ?monoksit|soba|COHb|karboksihemoglobin|ailece baş ağrısı/i, ['Karboksihemoglobin (CO-oksimetri)', '%100 O₂ rezervuarlı maske', 'Hiperbarik tıp konsültasyonu'], { on: 'dx' }],
  [/organofosfat|pestisit|ilaçlama/i, ['Atropin IV', 'Kolinesteraz düzeyi'], { on: 'dx' }],
  [/metanol|sahte rakı/i, ['Venöz kan gazı', 'Serum osmolalite', 'Fomepizol / etanol'], { on: 'dx' }],
  [/anafilaksi|alerji|ürtiker|anjiyoödem/i, ['Adrenalin 0,5 mg IM', 'Feniramin IV', 'Metilprednizolon IV'], { on: 'dx' }],
  [/yanık/i, ['Parkland sıvı hesabı (RL)', 'Analjezi (parasetamol / opioid)', 'Tetanoz profilaksisi'], { on: 'cc' }],
  [/hipotermi|donma/i, ['Isıtılmış IV sıvı', 'Merkezi ısı ölçümü'], { on: 'dx' }],
  [/./, ['Kilo bazlı ilaç dozu hesabı'], { on: 'cc', age: [0, 15] }],
  [/şok|hipotansi|tansiyon düşük/i, ['İzotonik sıvı 20–30 mL/kg', 'Laktat', 'İdrar sondası (saatlik idrar)'], { on: 'dx' }],
];
// asistanın bazen yazdığı zararlı / kontrendike istem: [vaka deseni, istem, neden]
const HARM = [
  [/kanama|melena|hematemez|GİS kanama|varfarin|subdural|epidural|hemoraj/i, 'Enoksaparin SC', 'Aktif kanamada antikoagülan kontrendike'],
  [/inme|hemipleji|afazi/i, 'Asetilsalisilik asit 300 mg çiğnetme', 'BT ile kanama dışlanmadan antiagregan verilmez'],
  [/hiperkalemi|potasyum yüksek|kalsiyum \(glukonat|insülin \+ dekstroz/i, 'Potasyum klorür replasmanı', 'Hiperkalemide potasyum vermek ölümcül aritmiye yol açar'],
  [/astım|KOAH|bronkospazm/i, 'Metoprolol IV', 'Bronkospazmda beta bloker kontrendike'],
  [/hipotansi|şok|septik/i, 'Nitrogliserin dil altı', 'Hipotansif hastada nitrat tansiyonu daha da düşürür'],
  [/gebelik|gebe|ektopik/i, 'Abdominal BT (kontrastlı)', 'Gebelikte önce USG; radyasyon gereksiz risk'],
  [/böbrek|kreatinin|diyaliz|akut böbrek/i, 'Diklofenak IM', 'Böbrek hasarında NSAİİ nefrotoksik'],
  [/organofosfat|pestisit/i, 'Süksinilkolin (entübasyon)', 'Organofosfatta süksinilkolin uzamış paralizi yapar'],
  [/ileus|obstrüksiyon/i, 'Metoklopramid IV', 'Mekanik obstrüksiyonda prokinetik kontrendike'],
  [/apandisit|akut batın|perforasyon/i, 'Laksatif / lavman', 'Akut batında laksatif perforasyon riskini artırır'],
  [/karbon ?monoksit|COHb|karboksihemoglobin/i, 'Oksijen nazal kanül 2 L/dk', 'CO zehirlenmesinde %100 O₂ (rezervuarlı maske) gerekir'],
  [/digoksin/i, 'Kalsiyum glukonat IV', 'Digoksin toksisitesinde kalsiyum riskli kabul edilir'],
];
// hasta alerjisi: asistan alerjiye rağmen ilgili ilacı yazar → uzman iptal edip uyumlu alternatifi eklemeli
// [alerji, need içindeki istem, asistanın yazdığı ilaç, alternatif, gerekçe]
const ALLERGY = [
  ['Penisilin (anafilaksi öyküsü)', 'Geniş spektrumlu antibiyotik', 'Piperasilin-tazobaktam IV', 'Beta-laktam dışı antibiyotik (alerji uyumlu)', 'Penisilin anafilaksisi öyküsünde piperasilin-tazobaktam verilmez; beta-laktam dışı bir rejim (ör. kinolon / aztreonam ± vankomisin) seçilir.'],
  ['Morfin (anafilaksi öyküsü)', 'Analjezi (parasetamol / opioid)', 'Morfin IV', 'Parasetamol IV', 'Morfine anafilaksi öyküsü var; analjezi parasetamol ya da yapısal olarak farklı bir ajanla sağlanır.'],
  ['NSAİİ (bronkospazm öyküsü)', 'Analjezi (parasetamol / opioid)', 'Diklofenak IM', 'Parasetamol IV', 'NSAİİ ile bronkospazm öyküsünde diklofenak ağır bronkospazm tetikleyebilir.'],
  ['Aspirin (anjiyoödem öyküsü)', 'Asetilsalisilik asit 300 mg çiğnetme', 'Asetilsalisilik asit 300 mg çiğnetme', 'Klopidogrel 600 mg', 'Aspirine anjiyoödem öyküsünde aspirin verilmez; P2Y12 inhibitörü (klopidogrel) ile devam edilir, desensitizasyon sonra planlanır.'],
];
export const CATALOG = [...new Set([...BASE, ...ALLERGY.flatMap((a) => [a[2], a[3]]), ...RULES.flatMap((r) => r[1]),
  'Hepatit belirteçleri', 'Ferritin', 'B12, folat', 'Lipid profili', 'Kas enzimleri (CK)', 'Ürik asit', 'Sedimantasyon', 'Kan alkol düzeyi', 'Toksikoloji idrar paneli',
  'Diz grafisi', 'El bilek grafisi', 'Lomber MR', 'Kranial MR', 'Skrotal Doppler USG', 'Alt ekstremite venöz Doppler', 'Ekokardiyografi', 'Holter',
  'Ondansetron IV', 'Metoklopramid IV', 'Parasetamol IV', 'Diklofenak IM', 'Tramadol IV', 'Morfin IV', 'Ketamin IV', 'Midazolam IV', 'Haloperidol IM',
  'Amiodaron IV', 'Diltiazem IV', 'Metoprolol IV', 'Adenozin IV', 'Atropin IV', 'Nitrogliserin dil altı', 'Klopidogrel 600 mg', 'Tikagrelor 180 mg',
  'Enoksaparin SC', 'Traneksamik asit IV', 'Taze donmuş plazma', 'Trombosit süspansiyonu', 'Mannitol IV', '%3 NaCl', 'N-asetilsistein IV', 'Aktif kömür',
  'Nalokson IV', 'Flumazenil IV', 'Sodyum bikarbonat IV', 'Glukagon IM', 'Oksitosin', 'Rh immünglobulin', 'Tetanoz profilaksisi',
  'Oksijen nazal kanül', ...HARM.map((h) => h[1]), 'Non-invaziv mekanik ventilasyon', 'Göğüs tüpü seti', 'Santral venöz kateter', 'Arter kateteri', 'Psikiyatri konsültasyonu', 'Sosyal hizmet bildirimi'])];

// asistan eğitimi: yakaladığın her hata o asistana "ders" olur; ders arttıkça unutma / zararlı istem olasılığı azalır
const EDU = 'pendik2077.jredu';
const edu = () => { try { return JSON.parse(localStorage.getItem(EDU) || '{}'); } catch (e) { return {}; } };
export function lesson(by) { const e = edu(); e[by] = (e[by] || 0) + 1; try { localStorage.setItem(EDU, JSON.stringify(e)); } catch (x) {} return e[by]; }
export const lessons = (by) => edu()[by] || 0;
const lc = (s) => String(s || '').toLocaleLowerCase('tr-TR');
export function makeOrder(c, juniorName) {
  const TC = [c.k, c.cc].join(' '), TD = [TC, ...(c.steps || []).map((s) => (s.o || [])[s.c])].join(' ');
  const sex = String(c.sex || '').toLocaleLowerCase('tr-TR'), age = +c.age || 40;
  const need = [...BASE];
  for (const [re, items, o = {}] of RULES) {
    const T = o.on === 'cc' ? TC : TD;
    if (!re.test(T) || (o.not && o.not.test(TD)) || (o.sex && sex !== o.sex) || (o.age && (age < o.age[0] || age > o.age[1]))) continue;
    for (const it of items) if (!need.includes(it)) need.push(it);
  }
  // kişilik: Berk hızlı ama ayrıntı kaçırır; Dilara titiz ama yavaş, gereksiz tetkik ister
  const PER = /Berk/.test(juniorName) ? { miss: 1.3, harm: 1.2, extra: 0.1 } : /Dilara/.test(juniorName) ? { miss: 0.55, harm: 0.5, extra: 0.55 } : { miss: 1, harm: 1, extra: 0.2 };
  const T = TD, sk = Math.max(0.35, 1 - 0.05 * lessons(juniorName));   // öğrenme eğrisi
  const extra = need.filter((x) => !BASE.includes(x));
  // asistan çoğu zaman bir şeyi unutur (vakaya özgü, temel olmayan bir order)
  const miss = extra.length && Math.random() < Math.min(0.9, 0.65 * sk * PER.miss) ? [extra[(Math.random() * extra.length) | 0]] : [];
  // bazen de zararlı bir istem yazar (kontrendike): uzman iptal etmeli
  const hs = HARM.filter(([re, it]) => re.test(T) && !need.includes(it)), harm = hs.length && Math.random() < 0.4 * sk * PER.harm ? hs[(Math.random() * hs.length) | 0] : null;
  // zararlı istem yoksa bazen hasta alerjisi: asistan alerjik olduğu ilacı yazmış
  const al = !harm && Math.random() < 0.45 * sk ? (() => { const m = ALLERGY.filter((a) => need.includes(a[1])); return m.length ? m[(Math.random() * m.length) | 0] : null; })() : null;
  if (al) { const i = need.indexOf(al[1]); need.splice(i, 1, al[3]); for (let k = miss.length - 1; k >= 0; k--) if (miss[k] === al[1]) miss.splice(k, 1); }
  const list = need.filter((x) => !miss.includes(x) && !(al && x === al[3])); if (al) list.splice(Math.min(list.length, 3 + ((Math.random() * 3) | 0)), 0, al[2]);
  if (harm) list.splice(1 + ((Math.random() * (list.length - 1)) | 0), 0, harm[1]);
  const H = harm ? { item: harm[1], why: harm[2], done: false } : al ? { item: al[2], why: al[4], done: false, allergy: al[0], alt: al[3] } : null;
  if (al) miss.push(al[3]);   // uyumlu alternatif eklenmeli
  // gereksiz tetkik: vakayla ilgisiz pahalı bir istem (iptal edilmeli)
  const NOISE = ['Kranial MR', 'Lomber MR', 'Holter', 'Ekokardiyografi', 'Lipid profili', 'Hepatit belirteçleri', 'Ferritin', 'B12, folat', 'Toksikoloji idrar paneli', 'Sedimantasyon'].filter((x) => !need.includes(x));
  const extra2 = NOISE.length && Math.random() < PER.extra * Math.max(0.4, sk) ? NOISE[(Math.random() * NOISE.length) | 0] : null;
  if (extra2) list.splice(Math.min(list.length, 2 + ((Math.random() * 4) | 0)), 0, extra2);
  return { by: juniorName, need, list, miss, found: [], wrong: [], harm: H, allergy: al ? al[0] : null, cut: [], extra: extra2 };
}
// order paneli: card içine çizilir; host = { open, shell, close, back }
export function orderHtml(o, q = '') {
  const hits = q.trim() ? CATALOG.filter((x) => lc(x).includes(lc(q.trim())) && !o.list.includes(x)).slice(0, 8) : [];
  return `<div class="ord">
    <div class="ques" style="font-size:15px;margin-bottom:6px">Tanını koydun. ${o.by} order'ı yazdı: eksik bir istem ya da hastaya zararlı bir istem var mı? Yatış / taburculuktan önce kontrol et.</div>${o.allergy ? `<div class="sub" style="margin-bottom:6px;color:#ff6a6a;font-weight:700">⚠ ALERJİ: ${o.allergy}</div>` : ''}<div class="sub" style="margin-bottom:6px">ORDER · ${o.by} yazdı · ${o.list.length} kalem</div>
    <div class="olist">${o.list.map((x, i) => `<div class="oi ${o.found.includes(x) ? 'new' : ''}"><button class="ox" data-x="${i}" title="İptal et">✖</button>${o.found.includes(x) ? '✚ ' : ''}${x}</div>`).join('')}</div>
    ${o.cut.length ? `<div class="sub" style="margin:-4px 0 8px;color:#ff9a7a">İptal: ${o.cut.join(' · ')}</div>` : ''}
    <div class="osrch"><input id="ordq" placeholder="Order ara ve ekle (ör. kültür, laktat, BT)…" value="${q.replace(/"/g, '&quot;')}" autocomplete="off"></div>
    <div class="ohits">${hits.map((x, i) => `<button class="oh" data-i="${i}">${x}</button>`).join('') || (q.trim() ? '<div class="sub">Bulunamadı</div>' : '<div class="sub">Eksik gördüğün tetkik / ilacı yaz, listeden seç. Hastaya zararlı istemi ✖ ile iptal et. Gereksiz order puan kırar.</div>')}</div>
    <div class="nav"><span><kbd>Enter</kbd> ilk sonucu ekle (kutu boşken: devam)</span><button class="go back">ORDER TAMAM · KARARA GEÇ ▸</button></div></div>`;
}
export const ORDER_CSS = `.ord .olist{display:grid;grid-template-columns:1fr 1fr;gap:3px 14px;font:600 14px/1.35 Rajdhani,system-ui;color:#dfefff;margin-bottom:10px;max-height:34vh;overflow:auto}
.ord .oi.new{color:#7dff6a}.ord .osrch input{width:100%;box-sizing:border-box;padding:9px 12px;border-radius:7px;border:1px solid rgba(25,240,255,.4);background:rgba(3,10,18,.9);color:#fff;font:600 16px Rajdhani,system-ui}
.ord .ohits{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 10px;min-height:34px}.ord .oh{padding:6px 10px;border-radius:6px;border:1px solid rgba(25,240,255,.35);background:rgba(6,20,32,.92);color:#cdf6ff;font:600 14px Rajdhani,system-ui;cursor:pointer}
.ord .oh:hover{background:rgba(20,60,80,.95)}
.ord .ox{border:0;background:none;color:#ff6a6a;cursor:pointer;font:700 12px system-ui;padding:0 6px 0 0;opacity:.55}.ord .ox:hover{opacity:1}`;
// ekleme sonucu: 'found' (asistanın unuttuğu, doğru), 'need' (gerekli ama zaten vardı), 'wrong' (gereksiz)
export function addOrder(o, item) {
  if (o.list.includes(item)) return 'dup';
  o.list.push(item);
  if (o.miss.includes(item)) { o.found.push(item); return 'found'; }
  o.wrong.push(item); return 'wrong';
}
// iptal: 'harm' (zararlı istemi yakaladın), 'need' (gerekli istemi sildin), 'other'
export function cancelOrder(o, i) {
  const item = o.list[i]; if (item == null) return null;
  o.list.splice(i, 1); o.cut.push(item);
  if (o.harm && item === o.harm.item) { o.harm.done = true; return ['harm', item, o.harm.why]; }
  if (o.need.includes(item)) { if (!o.miss.includes(item)) o.miss.push(item); return ['need', item]; }
  if (o.extra && item === o.extra) { o.extraCut = true; return ['extra', item]; }
  return ['other', item];
}

// kritik laboratuvar değerleri: öyküdeki sonuçlardan eşik dışı olanlar (laboratuvar telefonla bildirir, dosyada kırmızı)
const CRIT = [['K⁺', /potasyum(?: düzeyi)?\s*:?\s*(\d+[,.]?\d*)/i, (v) => v >= 6 || v <= 2.5], ['Laktat', /laktat\s*:?\s*(\d+[,.]?\d*)/i, (v) => v >= 4],
  ['Glukoz', /(?:glukoz|kan şekeri)\s*:?\s*(\d+)/i, (v) => v >= 400 || v <= 50], ['Hb', /(?:hemoglobin|Hb)\s*:?\s*(\d+[,.]?\d*)/i, (v) => v < 7],
  ['Na⁺', /sodyum\s*:?\s*(\d+)/i, (v) => v <= 120 || v >= 160], ['pH', /pH\s*:?\s*(\d[,.]\d+)/i, (v) => v < 7.2], ['INR', /INR\s*:?\s*(\d+[,.]?\d*)/i, (v) => v >= 5]];
export function critLabs(c) {
  const out = [];
  for (const [k, re, f] of CRIT) { const m = String(c && c.story || '').match(re); if (m && f(parseFloat(m[1].replace(',', '.')))) out.push(`${k} ${m[1]}`); }
  return out;
}
