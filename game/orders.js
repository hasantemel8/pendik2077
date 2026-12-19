// HASTA ORDERI: asistanın yazdığı order (tetkik, ilaç, görüntüleme, izlem). Vakaya göre gerekenler kurallardan çıkar;
// asistan bazen birini unutur. Uzman olarak order'ı açıp (O) eksiği arama kutusundan bulup eklersin: doğruysa ek para + itibar.
const BASE = ['Monitörizasyon (EKG, SpO₂, TA)', 'Damar yolu', 'Hemogram', 'Biyokimya (BUN, kreatinin, elektrolit)'];
// [desen (vaka metni: şikâyet + öykü + doğru şıklar), orderlar]
const RULES = [
  [/göğüs ağrı|troponin|akut koroner|STEMI|NSTEMI|iskemi/i, ['12 derivasyon EKG', 'Troponin', 'Asetilsalisilik asit 300 mg çiğnetme']],
  [/STEMI|ST elevasyon/i, ['Kardiyoloji acil konsültasyonu', 'Heparin (yükleme)']],
  [/aritmi|AF\b|atriyal fibrilasyon|taşikardi|bradikardi|blok|QT|senkop|çarpıntı/i, ['12 derivasyon EKG', 'Magnezyum', 'Kalsiyum']],
  [/kalp yetmezli|ödem|BNP|ortopne/i, ['NT-proBNP', 'Akciğer grafisi', 'Furosemid IV']],
  [/sepsis|septik|ateş|enfeksiyon|pnömoni|menenjit|piyelonefrit|selülit/i, ['Kan kültürü (2 set)', 'Laktat', 'CRP', 'Prokalsitonin', 'Geniş spektrumlu antibiyotik']],
  [/pnömoni|öksürük|balgam|dispne|nefes darlığı|KOAH|astım/i, ['Akciğer grafisi', 'Arter kan gazı']],
  [/KOAH|astım|wheez|hışıltı/i, ['Salbutamol + ipratropium nebül', 'Metilprednizolon IV']],
  [/emboli|D-dimer|DVT/i, ['D-dimer', 'BT pulmoner anjiyografi', 'Arter kan gazı']],
  [/inme|hemipleji|afazi|fasiyal|bilinç|konfüzyon|nöbet|epilep|baş ağrısı|subaraknoid/i, ['Kan şekeri (parmak ucu)', 'Beyin BT']],
  [/inme|hemipleji|afazi|tromboliz/i, ['BT anjiyografi', 'PT/INR, aPTT']],
  [/nöbet|epilep|status/i, ['Lorazepam / diazepam IV', 'Magnezyum', 'Kalsiyum']],
  [/menenjit|ense sertliği/i, ['Lomber ponksiyon', 'Seftriakson IV']],
  [/travma|kaza|düşme|yaralanma|kırık|darp|bıçak|ateşli silah/i, ['Kan grubu + cross-match', 'FAST / eFAST USG', 'Tetanoz profilaksisi']],
  [/kafa travma|kafasını|GKS|subdural|epidural/i, ['Beyin BT', 'Servikal BT']],
  [/kırık|deformite|kalça/i, ['Etkilenen bölge grafisi', 'Analjezi (parasetamol / opioid)']],
  [/kanama|melena|hematemez|hematokezya|GİS|hemoglobin düş/i, ['Kan grubu + cross-match', 'PT/INR, aPTT', 'Pantoprazol IV', 'Eritrosit süspansiyonu hazırlığı']],
  [/varfarin|antikoagül|INR/i, ['PT/INR, aPTT', 'K vitamini IV']],
  [/karın ağrı|apandisit|kolesist|pankreatit|ileus|perforasyon|akut batın/i, ['Amilaz / lipaz', 'Karaciğer fonksiyon testleri', 'Batın USG', 'Tam idrar tetkiki']],
  [/ileus|perforasyon|obstrüksiyon/i, ['Ayakta direkt batın grafisi', 'Nazogastrik sonda', 'Genel cerrahi konsültasyonu']],
  [/pankreatit/i, ['Trigliserid', 'Kalsiyum']],
  [/gebelik|gebe|vajinal kanama|ektopik|adet gecikme|β-hCG|beta hCG/i, ['β-hCG', 'Kan grubu + cross-match', 'Transvajinal / pelvik USG']],
  [/diyabet|ketoasidoz|DKA|hiperglisemi|hipoglisemi|şeker/i, ['Kan şekeri (parmak ucu)', 'Venöz kan gazı', 'İdrarda keton', 'İnsülin infüzyonu']],
  [/hipoglisemi/i, ['%10–20 dekstroz IV']],
  [/potasyum|hiperkalemi|hipokalemi|böbrek|kreatinin|diyaliz/i, ['Venöz kan gazı', 'Tam idrar tetkiki', '12 derivasyon EKG']],
  [/hiperkalemi/i, ['Kalsiyum glukonat IV', 'İnsülin + dekstroz']],
  [/sodyum|hiponatremi|hipernatremi/i, ['İdrar sodyum / osmolalite', 'Serum osmolalite']],
  [/tiroid|tirotoksik|miksödem/i, ['TSH, sT4']],
  [/zehirlen|intoksikasyon|ilaç alımı|doz aşımı|içmiş|yutmuş/i, ['Parasetamol + salisilat düzeyi', 'Venöz kan gazı', '12 derivasyon EKG', 'Ulusal Zehir Danışma Merkezi (114)']],
  [/karbon ?monoksit|soba|COHb|karboksihemoglobin/i, ['Karboksihemoglobin (CO-oksimetri)', '%100 O₂ rezervuarlı maske', 'Hiperbarik tıp konsültasyonu']],
  [/organofosfat|pestisit|ilaçlama/i, ['Atropin IV', 'Kolinesteraz düzeyi']],
  [/alkol|metanol|sahte rakı/i, ['Venöz kan gazı', 'Serum osmolalite', 'Tiamin IV']],
  [/anafilaksi|alerji|ürtiker|anjiyoödem/i, ['Adrenalin 0,5 mg IM', 'Feniramin IV', 'Metilprednizolon IV']],
  [/yanık/i, ['Parkland sıvı hesabı (RL)', 'Analjezi (parasetamol / opioid)', 'Tetanoz profilaksisi']],
  [/hipotermi|donma/i, ['Isıtılmış IV sıvı', 'Merkezi ısı ölçümü']],
  [/çocuk|bebek|pediatri/i, ['Kilo bazlı ilaç dozu hesabı']],
  [/şok|hipotansi|kan basıncı düş/i, ['İzotonik sıvı 20–30 mL/kg', 'Laktat', 'İdrar sondası (saatlik idrar)']],
];
// asistanın bazen yazdığı zararlı / kontrendike istem: [vaka deseni, istem, neden]
const HARM = [
  [/kanama|melena|hematemez|GİS|varfarin|subdural|epidural|hemoraj/i, 'Enoksaparin SC', 'Aktif kanamada antikoagülan kontrendike'],
  [/inme|hemipleji|afazi/i, 'Asetilsalisilik asit 300 mg çiğnetme', 'BT ile kanama dışlanmadan antiagregan verilmez'],
  [/hiperkalemi|potasyum yüksek/i, 'Potasyum klorür replasmanı', 'Hiperkalemide potasyum vermek ölümcül aritmiye yol açar'],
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
export const CATALOG = [...new Set([...BASE, ...RULES.flatMap((r) => r[1]),
  'Hepatit belirteçleri', 'Ferritin', 'B12, folat', 'Lipid profili', 'Kas enzimleri (CK)', 'Ürik asit', 'Sedimantasyon', 'Kan alkol düzeyi', 'Toksikoloji idrar paneli',
  'Diz grafisi', 'El bilek grafisi', 'Lomber MR', 'Kranial MR', 'Skrotal Doppler USG', 'Alt ekstremite venöz Doppler', 'Ekokardiyografi', 'Holter',
  'Ondansetron IV', 'Metoklopramid IV', 'Parasetamol IV', 'Diklofenak IM', 'Tramadol IV', 'Morfin IV', 'Ketamin IV', 'Midazolam IV', 'Haloperidol IM',
  'Amiodaron IV', 'Diltiazem IV', 'Metoprolol IV', 'Adenozin IV', 'Atropin IV', 'Nitrogliserin dil altı', 'Klopidogrel 600 mg', 'Tikagrelor 180 mg',
  'Enoksaparin SC', 'Traneksamik asit IV', 'Taze donmuş plazma', 'Trombosit süspansiyonu', 'Mannitol IV', '%3 NaCl', 'N-asetilsistein IV', 'Aktif kömür',
  'Nalokson IV', 'Flumazenil IV', 'Sodyum bikarbonat IV', 'Glukagon IM', 'Oksitosin', 'Rh immünglobulin', 'Tetanoz profilaksisi',
  'Oksijen nazal kanül', ...HARM.map((h) => h[1]), 'Non-invaziv mekanik ventilasyon', 'Göğüs tüpü seti', 'Santral venöz kateter', 'Arter kateteri', 'Psikiyatri konsültasyonu', 'Sosyal hizmet bildirimi'])];

const lc = (s) => String(s || '').toLocaleLowerCase('tr-TR');
export function makeOrder(c, juniorName) {
  const T = [c.k, c.cc, c.story, ...(c.steps || []).map((s) => (s.o || [])[s.c])].join(' ');
  const need = [...BASE];
  for (const [re, items] of RULES) if (re.test(T)) for (const it of items) if (!need.includes(it)) need.push(it);
  const extra = need.filter((x) => !BASE.includes(x));
  // asistan çoğu zaman bir şeyi unutur (vakaya özgü, temel olmayan bir order)
  const miss = extra.length && Math.random() < 0.65 ? [extra[(Math.random() * extra.length) | 0]] : [];
  // bazen de zararlı bir istem yazar (kontrendike): uzman iptal etmeli
  const hs = HARM.filter(([re, it]) => re.test(T) && !need.includes(it)), harm = hs.length && Math.random() < 0.4 ? hs[(Math.random() * hs.length) | 0] : null;
  const list = need.filter((x) => !miss.includes(x)); if (harm) list.splice(1 + ((Math.random() * (list.length - 1)) | 0), 0, harm[1]);
  return { by: juniorName, need, list, miss, found: [], wrong: [], harm: harm ? { item: harm[1], why: harm[2], done: false } : null, cut: [] };
}
// order paneli: card içine çizilir; host = { open, shell, close, back }
export function orderHtml(o, q = '') {
  const hits = q.trim() ? CATALOG.filter((x) => lc(x).includes(lc(q.trim())) && !o.list.includes(x)).slice(0, 8) : [];
  return `<div class="ord">
    <div class="sub" style="margin-bottom:6px">ORDER · ${o.by} yazdı · ${o.list.length} kalem</div>
    <div class="olist">${o.list.map((x, i) => `<div class="oi ${o.found.includes(x) ? 'new' : ''}"><button class="ox" data-x="${i}" title="İptal et">✖</button>${o.found.includes(x) ? '✚ ' : ''}${x}</div>`).join('')}</div>
    ${o.cut.length ? `<div class="sub" style="margin:-4px 0 8px;color:#ff9a7a">İptal: ${o.cut.join(' · ')}</div>` : ''}
    <div class="osrch"><input id="ordq" placeholder="Order ara ve ekle (ör. kültür, laktat, BT)…" value="${q.replace(/"/g, '&quot;')}" autocomplete="off"></div>
    <div class="ohits">${hits.map((x, i) => `<button class="oh" data-i="${i}">${x}</button>`).join('') || (q.trim() ? '<div class="sub">Bulunamadı</div>' : '<div class="sub">Eksik gördüğün tetkik / ilacı yaz, listeden seç. Hastaya zararlı istemi ✖ ile iptal et. Gereksiz order puan kırar.</div>')}</div>
    <div class="nav"><span><kbd>Enter</kbd> ilk sonucu ekle · <kbd>Esc</kbd> kapat</span><button class="go back">DOSYAYA DÖN ▸</button></div></div>`;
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
  return ['other', item];
}
