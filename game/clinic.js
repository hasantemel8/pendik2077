import { ecgWave } from './util.js';
// KLİNİK: hastalarla etkileşim. ACİL yataklarındaki ve lobide bekleyen her hastanın bir vakası var.
//   E → muayene: hasta dosyası (öykü, monitör, EKG) → çok adımlı sorular → karar (YATIŞ / TABURCU; 3. basamak: sevk yok).
// SORU-CEVAP MODU: hemşire istasyonunda (ya da menüden) 10 soruluk zamanlı tur.
// Zorluk: cases_hard.js varsa çeldiriciler onunla değişir (doğru cevap uzunluğuyla ele vermesin).
import { CASES, QUIZ } from './cases.js';
import { FAMILY, relOf } from './family.js';
import { lesson, lessons as lessonsOf, critLabs, makeOrder, orderHtml, addOrder, cancelOrder, ORDER_CSS } from './orders.js';
import { DEPTS, byNumber, caseData, TEXT, gen, speak, visit, update as consultUpdate } from './consult.js';

let HARD = null, HARD_QUIZ = null;
import('./cases_hard.js').then((m) => { HARD = m.HARD; HARD_QUIZ = m.HARD_QUIZ; }).catch(() => {});

const CSS = ORDER_CSS + `
#clinic{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(6,14,24,.78),rgba(2,3,8,.92));backdrop-filter:blur(4px);font-family:Rajdhani,sans-serif;color:#e6f4f8}
#clinic.hidden{display:none}
#clinic .card{position:relative;width:min(1040px,95vw);max-height:92vh;overflow:auto;background:linear-gradient(180deg,#0d1726 0%,#09101b 100%);border:1px solid rgba(120,220,255,.35);border-radius:14px;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px rgba(0,0,0,.4) inset;animation:cpop .22s ease-out}
@keyframes cpop{from{transform:translateY(10px) scale(.985);opacity:0}to{transform:none;opacity:1}}
#clinic .top{display:flex;align-items:center;gap:12px;padding:12px 20px;border-bottom:1px solid rgba(120,220,255,.15);background:rgba(255,255,255,.02);font:700 13px Orbitron;letter-spacing:.14em;color:#8fd8ee}
#clinic .top .sp{flex:1}
#clinic .pill{padding:4px 10px;border-radius:999px;font:700 12px Orbitron;letter-spacing:.1em;background:rgba(143,216,238,.12);color:#bfeefa}
#clinic .tri-r{background:#ff3355;color:#fff} #clinic .tri-y{background:#ffc233;color:#1a1300} #clinic .tri-g{background:#2fd47a;color:#04170b}
#clinic .body{display:grid;grid-template-columns:270px 1fr;gap:0}
#clinic .side{padding:18px;border-right:1px solid rgba(120,220,255,.12);background:rgba(0,0,0,.18)}
#clinic .main{padding:18px 24px 20px}
#clinic .ava{width:74px;height:74px;border-radius:50%;display:grid;place-items:center;font:800 26px Orbitron;color:#0a1622;background:linear-gradient(135deg,#9fe9ff,#59b7d6);box-shadow:0 0 0 3px rgba(159,233,255,.18)}
#clinic .who{font:800 20px Rajdhani;margin:10px 0 2px;color:#fff}
#clinic .sub{font-size:15px;color:#9fb8c4}
#clinic .mon{margin-top:14px;background:#02090a;border:1px solid #12372d;border-radius:10px;padding:10px 12px}
#clinic .mon canvas{width:100%;height:46px;display:block}
#clinic .mrow{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;margin-top:6px}
#clinic .mv{font:700 11px Orbitron;letter-spacing:.08em;color:#5f8f80}
#clinic .mv b{display:block;font:800 22px Orbitron;letter-spacing:0;color:#3dff9a}
#clinic .mv.bp b{color:#ff6b8b} #clinic .mv.sp b{color:#4fd8ff} #clinic .mv.t b{color:#ffd36b}
#clinic .mv.bad b{animation:blink .8s steps(2) infinite} @keyframes blink{50%{opacity:.35}}
#clinic .cc{font:800 25px Rajdhani;color:#fff;line-height:1.15;margin:0 0 6px}
#clinic .quote{font-size:19px;font-style:italic;color:#bfe0ea;border-left:3px solid #59b7d6;padding:2px 0 2px 12px;margin:8px 0 12px}
#clinic .story{font-size:17.5px;line-height:1.55;color:#d3e2ea}
#clinic .ecg{margin-top:12px;border-radius:8px;overflow:hidden;border:1px solid #23455a;background:#fff}
#clinic .ecg img{display:block;max-width:100%;max-height:min(30vh,290px);width:auto;margin:0 auto;object-fit:contain;cursor:zoom-in}
#clinic .ecg.zoom img{max-height:78vh;cursor:zoom-out}
#clinic .ecg em{display:block;font:11px Arial;color:#6f8fa0;text-align:center;padding:3px;background:#0b1a24;font-style:normal}
#clinic .ecg span{display:block;background:#0b1a24;color:#8fd8ee;font:700 11px Orbitron;letter-spacing:.12em;padding:5px 10px}
#clinic .steps{display:flex;gap:6px;margin-bottom:12px}
#clinic .steps i{flex:1;height:5px;border-radius:3px;background:rgba(143,216,238,.15)}
#clinic .steps i.on{background:#59b7d6} #clinic .steps i.ok{background:#2fd47a} #clinic .steps i.no{background:#ff3355}
#clinic .ques{font:700 22px Rajdhani;color:#fff;margin:2px 0 14px;line-height:1.3}
#clinic .opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#clinic button.o{all:unset;box-sizing:border-box;cursor:pointer;display:flex;gap:12px;align-items:flex-start;min-height:74px;padding:12px 14px;font-size:17px;line-height:1.3;color:#e6f4f8;background:rgba(143,216,238,.05);border:1px solid rgba(143,216,238,.22);border-radius:10px;transition:background .12s,border-color .12s,transform .12s}
#clinic button.o:hover{background:rgba(143,216,238,.13);border-color:rgba(143,216,238,.55);transform:translateY(-1px)}
#clinic button.o b{flex:none;width:26px;height:26px;border-radius:7px;display:grid;place-items:center;font:800 13px Orbitron;color:#0a1622;background:#8fd8ee}
#clinic button.o.ok{background:rgba(47,212,122,.16);border-color:#2fd47a} #clinic button.o.ok b{background:#2fd47a}
#clinic button.o.no{background:rgba(255,51,85,.14);border-color:#ff3355} #clinic button.o.no b{background:#ff3355;color:#fff}
#clinic .card.locked button.o{cursor:default;transform:none}
#clinic .card.locked button.o:not(.ok):not(.no){opacity:.45}
#clinic .card.arming .opts{opacity:.5;pointer-events:none}
#clinic .fb{margin-top:14px;padding:12px 16px;font-size:17px;line-height:1.5;border-radius:10px;background:rgba(143,216,238,.06);border:1px solid rgba(143,216,238,.18);animation:cpop .2s}
#clinic .fb h4{margin:0 0 4px;font:800 14px Orbitron;letter-spacing:.12em}
#clinic .fb.good h4{color:#2fd47a} #clinic .fb.bad h4{color:#ff5577}
#clinic .nav{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;font-size:14px;color:#7d97a3}
#clinic button.go{all:unset;cursor:pointer;font:800 14px Orbitron;letter-spacing:.18em;padding:11px 24px;border-radius:9px;color:#06121a;background:linear-gradient(135deg,#9fe9ff,#59b7d6)}
#clinic button.go:hover{filter:brightness(1.12)}
#clinic button.go.sec{background:transparent;color:#9fe9ff;border:1px solid rgba(159,233,255,.5)}
#clinic .dispo{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#clinic .dispo button.o{min-height:96px;flex-direction:column;align-items:flex-start;font:800 20px Orbitron;letter-spacing:.12em}
#clinic .dispo button.o small{font:500 15px Rajdhani;letter-spacing:0;color:#9fb8c4}
#clinic .res{text-align:center;padding:26px 24px}
#clinic .res .big{font:800 54px Orbitron;color:#fff;margin:6px 0}
#clinic .res .stars{font-size:34px;letter-spacing:6px;color:#ffc233}
#clinic .bar{height:5px;background:rgba(255,255,255,.08);border-radius:3px;margin-top:14px;overflow:hidden} #clinic .bar i{display:block;height:100%;background:linear-gradient(90deg,#ffc233,#ff3355);transition:width .1s linear}
#clinic kbd{font:700 11px Orbitron;color:#06121a;background:#8fd8ee;padding:2px 6px;border-radius:4px}
#menu .alt{font:800 16px Orbitron;letter-spacing:.2em;padding:10px 26px;color:var(--cy);background:transparent;border:2px solid var(--cy);cursor:pointer}
#menu .alt:hover{background:rgba(25,240,255,.15)} #menu .alt:disabled{opacity:.4}
#clinic .cnotes{display:flex;flex-direction:column;gap:6px;margin:8px 0 10px;max-height:34vh;overflow:auto}
#clinic .cn{border:1px solid rgba(120,220,255,.18);border-left:4px solid #ff5a6e;border-radius:6px;padding:7px 10px;background:rgba(10,20,32,.6);font-size:14px;line-height:1.35}
#clinic .cn.own{border-left-color:#3dff9a} #clinic .cn.way{border-left-color:#ffc233} #clinic .cn b{color:#e8f6ff} #clinic .cn i{float:right;font:800 11px Orbitron;color:#ff8a9a;font-style:normal} #clinic .cn.own i{color:#3dff9a} #clinic .cn.way i{color:#ffc233}
#clinic .cn div{opacity:.85;margin-top:3px}
#clinic .cphone{position:absolute;inset:0;z-index:5;background:rgba(2,6,12,.94);display:flex;gap:18px;padding:18px;align-items:stretch;justify-content:center}
#clinic .cphone .ph{width:300px;flex:none;background:#0b1118;border:2px solid #2a3a4a;border-radius:28px;padding:16px 14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 0 40px rgba(25,240,255,.08)}
#clinic .cphone .scr{background:#03080c;border-radius:14px;padding:10px;flex:1;min-height:200px;display:flex;flex-direction:column}
#clinic .cphone .num{font:700 26px Orbitron;color:#e8f6ff;text-align:center;letter-spacing:2px;min-height:34px}
#clinic .cphone .st{font:600 13px Rajdhani;color:#8fe8ff;text-align:center;min-height:18px}
#clinic .cphone .tr{flex:1;overflow:auto;max-height:36vh;margin-top:6px;font-size:13px;line-height:1.35}
#clinic .cphone .tr .ln{margin:5px 0;padding:5px 7px;border-radius:7px;background:rgba(25,240,255,.07)} #clinic .cphone .tr .ln.me{background:rgba(255,194,51,.09)} #clinic .cphone .tr .ln.ece{background:rgba(255,122,200,.09)}
#clinic .cphone .tr b{display:block;font:800 10px Orbitron;opacity:.8}
#clinic .cphone .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
#clinic .cphone .pad button{height:42px;border-radius:21px;border:1px solid #2a3a4a;background:#141d27;color:#e8f6ff;font:700 19px Orbitron;cursor:pointer}
#clinic .cphone .pad button[data-k="✆"]{background:#13633a;border-color:#1f9a58} #clinic .cphone .pad button:hover{filter:brightness(1.3)}
#clinic .cphone .cls{height:34px;border-radius:17px;border:1px solid #6a2a34;background:#3a1219;color:#ffd0d6;font:700 13px Orbitron;cursor:pointer}
#clinic .cphone .reh{flex:1;max-width:520px;overflow:auto;font-size:13px}
#clinic .cphone .reh table{width:100%;border-collapse:collapse;margin:6px 0}
#clinic .cphone .reh td{padding:4px 6px;border-bottom:1px solid rgba(120,220,255,.08)} #clinic .cphone .reh td.n{font:700 12px Orbitron;color:#8fe8ff;cursor:pointer;white-space:nowrap} #clinic .cphone .reh td.n:hover{color:#fff;text-decoration:underline}
#clinic .kase{display:grid;grid-template-columns:1fr 1fr;gap:6px;max-height:52vh;overflow:auto;margin-top:8px}
#clinic .kase button{text-align:left;padding:7px 10px;border-radius:6px;border:1px solid rgba(255,154,60,.3);background:rgba(40,22,8,.6);color:#ffe2c8;font:600 14px Rajdhani;cursor:pointer}
#clinic .kase button:hover{background:rgba(90,48,14,.8)}
@media (max-width:760px){#clinic .body{grid-template-columns:1fr}#clinic .side{border-right:0;border-bottom:1px solid rgba(120,220,255,.12)}#clinic .opts,#clinic .dispo{grid-template-columns:1fr}}
`;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const LET = ['A', 'B', 'C', 'D', 'E'];
document.addEventListener('click', (e) => { const im = e.target && e.target.closest && e.target.closest('#clinic .ecg'); if (im) im.classList.toggle('zoom'); });
// vaka görüntü ailesi → img/med'deki BT kesiti (eski oyunun atlasından bu derlemede olanlar)
// etiket yalnızca tetkik türünü söyler; bulgu/tanı adı yazılmaz (soruyu ele vermesin)
const FAM2CT = { sah: ['ct_19_18', 'Nonkontrast kraniyal BT · aksiyal kesit'], sdh: ['ct_22_24', 'Nonkontrast kraniyal BT · aksiyal kesit'], edh: ['ct_20_20', 'Nonkontrast kraniyal BT · aksiyal kesit'],
  inme: ['ct_30_55', 'Nonkontrast kraniyal BT · aksiyal kesit'], aort: ['ct_097_5', 'Toraks BT anjiyografi · aksiyal kesit'], aaa: ['ct_651_7', 'Abdomen BT · aksiyal kesit'],
  free: ['ct_500_1', 'Abdomen BT · aksiyal kesit'], divert: ['ct_548_8', 'Abdomen BT · aksiyal kesit'], ileus: ['ct_507_2', 'Abdomen BT · aksiyal kesit'],
  dalak: ['ct_623_0', 'Abdomen BT · aksiyal kesit'], fitik: ['ct_510_11', 'Abdomen-pelvis BT · aksiyal kesit'], efuz: ['ct_095_0', 'Toraks BT · aksiyal kesit'] };
const DISPO = { yatis: 'YATIŞ', taburcu: 'TABURCU', ameliyat: 'AMELİYAT', girisim: 'ACİL GİRİŞİM' };
// vakada ameliyat / acil girişim kararı adımlarda zaten verildiyse (c.dispo) yatış-taburcu sorulmaz, hasta doğrudan yatırılır
const AUTO_NOTE = {
  ameliyat: (c) => `${consultOf(c)} konsültasyonu: hasta ameliyathaneye alındı; ameliyat sonrası servise / yoğun bakıma yatırılacak.`,
  girisim: (c) => `${consultOf(c)} konsültasyonu: hasta acil girişim için alındı; işlem sonrası servise / yoğun bakıma yatırılacak.`,
};
const okDispo = (c) => (c.ok === 'taburcu' ? 'taburcu' : 'yatis');    // 3. basamak: sevkler burada yatırılır
// konsültasyon: yatış kararı yerine "hangi bölüm?" sorulur (öğretici). Her vaka tek tek eşlendi.
const KARD = 'Kardiyoloji', GC = 'Genel Cerrahi', BC = 'Beyin ve Sinir Cerrahisi', NRL = 'Nöroloji', GH = 'Göğüs Hastalıkları', KDC = 'Kalp ve Damar Cerrahisi',
  YB = 'Anesteziyoloji ve Reanimasyon (Yoğun Bakım)', NEF = 'İç Hastalıkları · Nefroloji', END = 'İç Hastalıkları · Endokrinoloji', GAS = 'İç Hastalıkları · Gastroenteroloji',
  KD = 'Kadın Hastalıkları ve Doğum', ENF = 'Enfeksiyon Hastalıkları', DAH = 'İç Hastalıkları', HIP = 'Sualtı Hekimliği ve Hiperbarik Tıp', GCR = 'Göğüs Cerrahisi', CGAS = 'Çocuk Gastroenterolojisi';
const CONSULT = {
  k1: KARD, k2: KARD, z1: KARD, k7: KARD, k6: KARD, a1: KARD, a5: KARD, a7: KARD, a10: KARD, z6: KARD, z9: KARD, a9: KARD, ab_enerji: KARD,
  a12: DAH, z5: NEF, ab_spin: NEF, ab_ari: NEF, a11: YB, x21: YB, y36: YB, y37: YB,
  s1: GH, y22: GH, s6: DAH, n2: BC, x3: BC, tr3: BC, y3: BC, x1: NRL, k8: KDC, x35: KDC,
  x32: GC, x34: GC, x31: GC, x33: GC, y9: GC, x36: GC, x28: GC, x29: GAS, x26: GAS,
  z37: KD, y41: KD, x25: HIP, x_co: HIP, x12: END, m1: END, y10: ENF, y50: GCR, ab_pil: CGAS,
  // hikâye / iki hayat vakaları
  'HİKÂYE · TOLGA': KDC, 'HİKÂYE · SAHTE RAKI': NEF, 'HİKÂYE · FERHAT': YB, 'HİKÂYE · KARTAL': KDC, 'HİKÂYE · E-5 KAZASI': GC,
  'HİKÂYE · ELİF': 'Çocuk Yoğun Bakım', gsw1: KDC, gsw2: GCR,
};
const CAT2DEPT = { 'Kardiyoloji': KARD, 'Aritmi ve İleti': KARD, 'Solunum': GH, 'Nöroloji': NRL, 'Travma': GC, 'GİS ve Cerrahi': GC, 'Jinekoloji ve Obstetri': KD,
  'Toksikoloji': YB, 'Psikiyatri ve Çevresel': YB, 'Enfeksiyon': ENF, 'Pediatri': 'Çocuk Sağlığı ve Hastalıkları', 'Metabolik ve Endokrin': END };
const consultOf = (c) => CONSULT[c.id] || c.cons || CAT2DEPT[c.k] || (c.k && !/Acil/.test(c.k) ? c.k.split('/')[0].trim() : DAH);
// yakın (kafa karıştırıcı) bölümler: çeldiriciler buradan
const NEAR = { [KARD]: [KDC, GH, DAH, NRL], [GC]: [GAS, KD, 'Üroloji', KDC], [BC]: [NRL, YB, 'Ortopedi ve Travmatoloji'], [NRL]: [BC, KARD, DAH],
  [GH]: [GCR, KARD, ENF], [KDC]: [KARD, GC, 'Üroloji'], [YB]: [DAH, NRL, KARD], [NEF]: [KARD, END, DAH], [END]: [NEF, DAH, NRL], [GAS]: [GC, DAH, ENF],
  [KD]: [GC, 'Üroloji', DAH], [ENF]: [NRL, DAH, BC], [DAH]: [KARD, NEF, END], [HIP]: [NRL, YB, GH], [GCR]: ['Kulak Burun Boğaz', GH, 'Çocuk Sağlığı ve Hastalıkları'],
  [CGAS]: ['Çocuk Cerrahisi', GC, 'Kulak Burun Boğaz'], 'Çocuk Sağlığı ve Hastalıkları': ['Kulak Burun Boğaz', GH, ENF], 'Çocuk Yoğun Bakım': ['Çocuk Sağlığı ve Hastalıkları', END, YB],
  'Üroloji': [GC, NEF, KD], 'Ortopedi ve Travmatoloji': ['Fiziksel Tıp ve Rehabilitasyon', BC, 'Plastik Cerrahi'], 'Kulak Burun Boğaz': [GCR, ENF, 'Göz Hastalıkları'],
  'Göz Hastalıkları': [NRL, 'Kulak Burun Boğaz', BC], 'Ruh Sağlığı ve Hastalıkları': [NRL, YB, DAH], 'Plastik Cerrahi': [GC, 'Ortopedi ve Travmatoloji', YB] };
const dispoLabel = (k) => (k === 'taburcu' ? 'TABURCU' : k.startsWith('kons:') ? k.slice(5).toLocaleUpperCase('tr-TR') + ' KONS.' : (DISPO[k] || k));

// seçenekler: doğru + (varsa zor çeldiriciler, yoksa orijinal yanlışlar) — şaka seçeneği yok
function optionsFor(s, hard) {
  const right = s.o[s.c];
  const wrong = hard && hard.length === 3 ? hard : s.o.filter((_, i) => i !== s.c);
  return shuffle([{ t: right, ok: true }, ...wrong.map((t) => ({ t, ok: false }))]);
}
// triyaj: yaşam bulguları + yüksek risk durumu (ESI 2 mantığı: bulgular normal olsa da GKS düşüklüğü, antikoagülanla kafa travması,
// acil ameliyat/girişim gereken tablo kırmızı; yatış/sevk gerektiren ya da riskli yakınma en az sarı)
function triage(v, c) {
  const [hr, bp, sp] = v || []; const sys = parseInt(bp) || 120;
  const tx = c ? `${c.cc || ''} ${c.story || ''}`.toLocaleLowerCase('tr') : '';
  const gks = /(gks|gcs)\s*(\d{1,2})/.exec(tx), lowGks = gks && +gks[2] < 15;
  if (sp < 90 || sys < 90 || hr > 130 || hr < 45) return ['tri-r', 'KIRMIZI'];
  if (c && (c.dispo === 'ameliyat' || c.dispo === 'girisim' || lowGks || /arrest|şok tablosu|entübe|bilinci kapalı|aktif kanama|inme|felç|konuşma bozuk|yırtıl|gök gürültüsü/.test(tx))) return ['tri-r', 'KIRMIZI'];
  if (sp < 94 || sys > 180 || hr > 110 || hr < 55) return ['tri-y', 'SARI'];
  if (c && (c.ok === 'yatis' || c.ok === 'sevk' || /göğüs ağrısı|varfarin|kan sulandırıcı|antikoag|senkop|bayıl|nöbet|kanama|nefes darlığı/.test(tx))) return ['tri-y', 'SARI'];
  return ['tri-g', 'YEŞİL'];
}

export function createClinic(G) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'clinic'; root.className = 'hidden';
  (G.modalWho || (G.modalWho = [])).push(() => !root.classList.contains('hidden') || G.clinicOpen); root.innerHTML = '<div class="card"></div>'; document.body.appendChild(root);
  const card = root.querySelector('.card');
  let armT = 0, keyFn = null, timer = null, monRAF = 0;
  // iki deste: yatış vakaları ve taburcu vakaları. ACİL yataklarına çoğunlukla yatış, bekleme salonuna çoğunlukla taburcu
  // vakası gelir; ama ~%30 tersi olur ki yerinden tahmin edilmesin.
  const ids = (want) => CASES.map((c, i) => [c, i]).filter(([c]) => okDispo(c) === want).map(([, i]) => i);
  const decks = { yatis: [], taburcu: [] };
  const SOLVED_KEY = 'pendik2077.solved', SEEN_KEY = 'pendik2077.seen';
  const loadSet = (k) => { try { return new Set(JSON.parse(localStorage.getItem(k) || '[]')); } catch (e) { return new Set(); } };
  const solved = loadSet(SOLVED_KEY), seen = loadSet(SEEN_KEY);
  const saveSets = () => { try { localStorage.setItem(SOLVED_KEY, JSON.stringify([...solved])); localStorage.setItem(SEEN_KEY, JSON.stringify([...seen])); } catch (e) {} };
  const inPlay = () => { let L = []; try { L = patients; } catch (e) {} return new Set(L.filter((p) => p.away <= 0 || p.reserved).map((p) => p.c && p.c.id)); };
  // önce hiç görülmemiş vakalar, sonra görülmüş ama çözülememişler; çözülmüş vaka havuz tükenene dek gelmez
  const draw = (want) => {
    const all = ids(want), busy = inPlay();
    let pool = all.filter((i) => !solved.has(CASES[i].id) && !busy.has(CASES[i].id));
    if (!pool.length) {   // bu türün tüm vakaları çözüldü: havuz yenilenir
      for (const i of all) solved.delete(CASES[i].id); saveSets();
      G.hud && G.hud.toast && G.started && G.hud.toast('VAKA HAVUZU', 'Bu türdeki tüm vakaları çözdün! Havuz yeniden karıştırıldı.', 'good');
      pool = all.filter((i) => !busy.has(CASES[i].id)); if (!pool.length) pool = all;
    }
    const fresh = pool.filter((i) => !seen.has(CASES[i].id)), from = fresh.length ? fresh : pool;
    if (!decks[want].length || !decks[want].some((i) => from.includes(i))) decks[want] = shuffle(from.slice());
    let i; do { i = decks[want].pop(); } while (decks[want].length && !from.includes(i));
    if (!from.includes(i)) i = from[(Math.random() * from.length) | 0];
    return CASES[i];
  };
  G.caseLog = { solved, seen, mark(c, ok) { if (!c || !c.id) return; seen.add(c.id); if (ok) solved.add(c.id); saveSets(); } };
  const nextCase = (kind = 'bed') => kind === 'ayaktan' ? draw('taburcu') : draw(Math.random() < (kind === 'bed' || kind === 'sedye' ? 0.72 : kind === 'poli' ? 0.38 : 0.28) ? 'yatis' : 'taburcu');

  const I = G.interior;
  const patients = [];
  for (const b of I.beds) patients.push({ kind: 'bed', bed: b, obj: b.patient.root, at: b.world, c: nextCase('bed'), away: 0 });
  for (const w of I.waiting || []) patients.push({ kind: 'wait', obj: w.h.root, at: w.world, c: nextCase('wait'), away: 0 });

  function open(html, keys, cls = '') {
    cancelAnimationFrame(monRAF);
    card.className = 'card ' + cls; card.innerHTML = html; root.classList.remove('hidden'); G.modal = true; G.clinicOpen = true;
    document.exitPointerLock?.(); keyFn = keys || null; card.scrollTop = 0; G.input.clearKeys && G.input.clearKeys();
    armT = performance.now() + 650; card.classList.add('arming'); setTimeout(() => card.classList.remove('arming'), 650);
  }
  const armed = () => performance.now() >= armT;
  function close() { G.input.clearKeys && G.input.clearKeys(); root.classList.add('hidden'); G.modal = false; G.clinicOpen = false; keyFn = null; clearInterval(timer); cancelAnimationFrame(monRAF); }
  addEventListener('keydown', (e) => { if (!G.clinicOpen || (G.proc && G.proc.open)) return;   // 3D girişim açıkken tuşlar ona gitsin
  e.stopImmediatePropagation(); if (e.target && e.target.tagName === 'INPUT' && e.code !== 'Escape' && e.code !== 'Enter') return;   // order arama kutusuna yazı
    e.preventDefault(); if (e.repeat) return; if (e.code === 'Escape') { close(); return; } if (armed() && keyFn) keyFn(e); }, true);
  const onClick = (sel, fn) => card.querySelectorAll(sel).forEach((el) => el.addEventListener('click', () => { if (armed()) fn(+el.dataset.i, el); }));
  const keyIndex = (e, n) => { const k = e.code.startsWith('Digit') ? +e.code.slice(5) - 1 : 'ABCDE'.indexOf(e.key.toUpperCase()); return k >= 0 && k < n ? k : -1; };

  // yan panel: hasta kimliği + canlı monitör
  function side(c, p) {
    const [hr, bp, sp, t] = (G.erx ? G.erx.vitOf(c, p) : c.vit) || [];
    const sys = parseInt(bp) || 120, ini = (c.sex || '?')[0] + (c.age || '');
    return `<div class="side">
      <div class="ava">${esc(ini)}</div>
      <div class="who">${c.age} yaş · ${esc(c.sex)}</div>${(() => { const a = +c.age; if (!(a >= 1 && a <= 12)) return '';   // APLS tahmini kilo: 1–5 yaş 2×yaş+8, 6–12 yaş 3×yaş+7
        const kg = a <= 5 ? 2 * a + 8 : 3 * a + 7;
        return `<div class="sub" style="color:#7fe0ff" title="APLS formülü. Doz hesabında gerçek tartı yoksa kullanılır.">Tahmini kilo ≈ ${kg} kg · sıvı bolusu ${kg * 10}–${kg * 20} mL · adrenalin (arrest) ${(kg * 0.01).toFixed(2).replace('.', ',')} mg</div>`; })()}
      <div class="sub">${p ? (p.kind === 'bed' ? 'ACİL · Kırmızı alan yatağı' : p.kind === 'poli' ? 'Poliklinik 3 · ayaktan hasta' : p.kind === 'sedye' ? 'ACİL · Koridor sedyesi (yatak bekliyor)' : 'Bekleme salonu') : 'Soru-cevap'}${c.k ? ' · ' + esc(c.k) : ''}</div>
      <div class="mon"><canvas width="460" height="80"></canvas>
        <div class="mrow">
          <div class="mv ${hr > 120 || hr < 50 ? 'bad' : ''}">NABIZ<b>${hr ?? '–'}</b></div>
          <div class="mv bp ${sys > 180 || sys < 90 ? 'bad' : ''}">TANSİYON<b>${esc(bp ?? '–')}</b></div>
          <div class="mv sp ${sp < 92 ? 'bad' : ''}">SpO₂<b>${sp ?? '–'}%</b></div>
          <div class="mv t ${t > 38.3 || t < 35.5 ? 'bad' : ''}">ATEŞ<b>${t ?? '–'}°</b></div>
        </div></div>${hr && sys && +c.age >= 16 ? (() => { const si = hr / sys, col = si >= 1 ? 'color:#ff4a5a;font-weight:700' : si >= 0.7 ? 'color:#ffc04a' : 'opacity:.75';
          return `<div class="sub" style="margin-top:8px;${col}" title="Şok indeksi = nabız / sistolik tansiyon. 0,7 altı normal; 1 ve üzeri ciddi kan kaybı / şok düşündürür.">Şok indeksi ${si.toFixed(2).replace('.', ',')}${si >= 1 ? ' · ŞOK?' : si >= 0.7 ? ' · sınırda' : ''}</div>`; })() : ''}${p && p.ord ? `<div class="sub" style="margin-top:8px;${p.ord.allergy ? 'color:#ff6a6a;font-weight:700' : 'opacity:.75'}">${p.ord.allergy ? '⚠ ALERJİ: ' + esc(p.ord.allergy) : 'Bilinen ilaç alerjisi yok'}</div>` : ''}${p && p.kind === 'bed' && p.dvC === c.id && p.dv ? `<div class="sub" style="margin-top:6px;color:#ff9a3c;font-weight:700">▼ Beklerken ${p.dv} kez kötüleşti</div>` : ''}${p && p.usgRes && p.usgRes.cid === c.id ? `<div class="sub" style="margin-top:6px;color:#5fe0a0;font-weight:700" title="Başta yaptığın yatak başı USG'nin kendi kararın">◉ USG (${esc(p.usgRes.exam)}): ${esc(p.usgRes.pick || 'karar verilmedi')} · ${p.usgRes.score}/100</div>` : ''}${p && p.kind === 'bed' && G.erx ? G.erx.resHtml() : ''}${critLabs(c).length ? `<div class="sub" style="margin-top:6px;color:#ff4a5a;font-weight:700">⛔ KRİTİK DEĞER: ${esc(critLabs(c).join(' · '))}</div>` : ''}</div>`;
  }
  function startMonitor(hr = 80) {
    const cv = card.querySelector('.mon canvas'); if (!cv) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, PXS = 150; // 150 px/s tarama hızı
    let x = 0, t0 = performance.now(), tl = 0, last = H / 2;
    g.fillStyle = '#02090a'; g.fillRect(0, 0, W, H);
    const tick = (now) => {
      const t = Math.min((now - t0) / 1000, tl + 0.1);
      g.strokeStyle = '#3dff9a'; g.lineWidth = 2; g.lineJoin = 'round';
      // her piksel kendi zamanıyla örneklenir: QRS hiçbir zaman atlanmaz
      while (tl < t) {
        tl += 1 / PXS; const ny = H / 2 - ecgWave(tl, hr) * H * 0.36;
        g.fillStyle = '#02090a'; g.fillRect(x + 1, 0, 10, H);
        if (x > 0) { g.beginPath(); g.moveTo(x - 1, last); g.lineTo(x, ny); g.stroke(); }
        last = ny; x++; if (x > W) x = 0;
      }
      monRAF = requestAnimationFrame(tick);
    };
    monRAF = requestAnimationFrame(tick);
  }
  const top = (left, right = '') => `<div class="top"><span>${left}</span><span class="sp"></span>${right}</div>`;
  const stepBar = (n, cur, res) => `<div class="steps">${Array.from({ length: n }, (_, i) => `<i class="${res[i] === true ? 'ok' : res[i] === false ? 'no' : i === cur ? 'on' : ''}"></i>`).join('')}</div>`;

  /* ================= VAKA ================= */
  // hasta biter bitmez kaybolmaz: yatak hastası yürüyerek ya da sedyeyle çıkar; çıkana dek yatak dolu sayılır
  function leave(p, walk) {
    if (p.kind === 'wait') { p.obj.visible = false; return; }   // bekleme salonundaki koltuk boşalır, yeni hasta gelince dolar
    if (p.kind !== 'bed' || !G.stretch || !G.stretch.escort) { p.obj.visible = false; return; }
    const away = p.away; p.away = Infinity; p.reserved = true; p.obj.visible = true;
    G.stretch.escort(p, walk ? 'walk' : 'gurney', () => { p.reserved = false; p.obj.visible = false; p.away = p.managed ? Infinity : Math.max(8, away - 20); });
  }
  G.clinicLeave = leave;
  function startCase(p) {
    if (p.c) p.seenCid = p.c.id;
    if (G.acilFlow && G.acilFlow.seen) G.acilFlow.seen(p);
    if (G.erx && p.kind === 'bed') G.erx.opened(p);
    const c = p.c, steps = c.steps || [], hard = HARD && HARD[c.id];
    const [tc, tl] = triage(G.erx ? G.erx.vitOf(c, p) : c.vit, c);
    const ecg = c.ecgImg ? `<div class="ecg"><span>12 DERİVASYON EKG</span><img src="img/med/${c.ecgImg}.jpg" alt="EKG"><em>Büyütmek için tıkla</em></div>` : '';
    const ct = c.img && FAM2CT[c.img.fam];
    // görüntü, eski oyundaki gibi ilgili adımda gösterilir (tanıyı öyküde ele vermesin)
    const ctHtml = ct ? `<div class="ecg"><span>${esc(ct[1].toLocaleUpperCase('tr-TR'))}</span><img src="img/med/${ct[0]}.jpg" alt="BT"><em>Büyütmek için tıkla</em></div>` : '';
    const ctAt = c.img ? (c.img.at ?? 0) : -1;
    if (p.kind === 'bed' && (!p.ord || p.ord.cid !== c.id)) { p.ord = makeOrder(c, (G.juniors && G.juniors.whoAt && G.juniors.whoAt(p)) || (Math.random() < 0.5 ? 'Asistan Berk' : 'Asistan Dilara')); p.ord.cid = c.id; }
    if (p.critCid !== c.id && critLabs(c).length) {   // laboratuvar kritik değeri telefonla bildirir (dosya ilk açıldığında bir kez)
      p.critCid = c.id; const bi = G.interior && G.interior.beds ? G.interior.beds.indexOf(p.bed) + 1 : 0;
      setTimeout(() => G.hud && G.hud.toast && G.hud.toast('LABORATUVAR · KRİTİK DEĞER', `Hocam ${bi > 0 ? bi + ' numaradaki hastanın' : 'hastanın'} sonucu: ${critLabs(c).join(' · ')}. Bildirimi kayda geçtim.`, 'bad'), 900);
    }
    const ord = p.kind === 'bed' ? p.ord : null;
    const auto = AUTO_NOTE[c.dispo] ? c.dispo : null, nBar = steps.length + (auto ? 0 : 1);
    const res = []; let step = 0;
    const shell = (inner, right) => `${top(`VAKA DOSYASI · ${esc(c.id || '')}`, `<span class="pill ${tc}">TRİYAJ ${tl}</span>${right || ''}`)}<div class="body">${side(c, p)}<div class="main">${inner}</div></div>`;
    // hasta gelir gelmez yatak başı USG: sorulardan ve karardan önce
    const uk = G.proc && G.proc.usgFor && p.kind !== 'poli' && p.usgCid !== c.id ? G.proc.usgFor(c) : null;
    let usgBusy = false;
    const usgFirst = () => { if (usgBusy) return; usgBusy = true; const rt = card.closest('#clinic') || card; rt.style.visibility = 'hidden';
      G.proc.run(uk, c).then((r) => { rt.style.visibility = ''; p.usgCid = c.id; p.usgRes = { cid: c.id, exam: (G.usgLast && G.usgLast.exam) || 'USG', pick: G.usgLast && G.usgLast.pick, score: r ? r.score : 0 }; G.usgLast = null; const bonus = Math.round((r ? r.score : 0) * 1.5); if (bonus) { G.money += bonus; G.audio.money && G.audio.money(); }
        G.hud.toast('YATAK BAŞI USG', `${r ? r.score : 0}/100${bonus ? ' · +₺' + bonus : ''} · Şimdi değerlendirme ve karar.`, r && r.score >= 60 ? 'good' : 'bad'); ask(); }); };
    const intro = () => {
      open(shell(`
        <div class="cc">${esc(c.cc)}</div>
        <div class="quote">${esc(c.quote)}</div>
        <div class="story">${esc(c.story)}</div>${ecg}
        <div class="nav"><span><kbd>Esc</kbd> sonra bak</span>${uk ? `<button class="go ev" style="background:#0f3d2a;border:1px solid #1f7a50">ÖNCE YATAK BAŞI USG ▸ ${esc(G.proc.NAMES[uk] || 'USG')}</button>` : '<button class="go ev">DEĞERLENDİR ▸</button>'}</div>`),
      (e) => { if (e.code === 'Enter' || e.code === 'Space') (uk ? usgFirst() : ask()); });
      card.querySelector('button.ev').onclick = () => armed() && (uk ? usgFirst() : ask());
      startMonitor(c.vit && c.vit[0]);
    };
    // order: asistanın yazdığı istemler; eksiği arayıp ekle
    const orders = () => {
      const tmp = document.createElement('div');
      const fwd = () => { ord.checked = true; ask(); };
      open(shell(stepBar(nBar, steps.length, res) + orderHtml(ord)), (e) => { if (e.code === 'Enter') { const b = card.querySelector('.oh'); if (b) b.click(); else if (!card.querySelector('#ordq').value.trim()) fwd(); } });
      const inp = card.querySelector('#ordq'); setTimeout(() => inp && inp.focus(), 60);
      const bind = () => card.querySelectorAll('.oh').forEach((b) => (b.onclick = () => add(b.textContent)));
      inp.addEventListener('input', () => { tmp.innerHTML = orderHtml(ord, inp.value); card.querySelector('.ohits').innerHTML = tmp.querySelector('.ohits').innerHTML; bind(); });
      card.querySelector('button.back').onclick = () => armed() && fwd();
      card.querySelectorAll('.ox').forEach((b) => (b.onclick = () => {
        const r = cancelOrder(ord, +b.dataset.x); if (!r) return;
        if (r[0] === 'harm') { G.money += 80; G.audio.money && G.audio.money(); G.repAdd && G.repAdd('hosp', 2); G.hud.toast('ORDER', `Yakaladın: "${r[1]}" iptal. ${r[2]}. ${ord.by.replace('Asistan ', '')}: "Sağ olun hocam, bir daha yapmam." · ders ${lesson(ord.by)} · +₺80`, 'good'); }
        else if (r[0] === 'extra') { G.money += 20; G.audio.money && G.audio.money(); G.hud.toast('ORDER', `Gereksiz tetkik iptal: "${r[1]}" bu hastanın tanısını değiştirmez, bekleme ve maliyet yaratır. ${ord.by.replace('Asistan ', '')}: "Haklısınız hocam." · ders ${lesson(ord.by)} · +₺20`, 'good'); }
        else if (r[0] === 'need') { G.money = Math.max(0, G.money - 15); G.audio.fail && G.audio.fail(); G.hud.toast('ORDER', `"${r[1]}" bu hastada gerekliydi, iptal etmemeliydin · −₺15 (yeniden ekleyebilirsin)`, 'bad'); }
        armT = 0; orders(); }));
      bind();
      function add(item) {
        const r = addOrder(ord, item);
        if (r === 'found') { G.money += 60; G.audio.money && G.audio.money(); G.repAdd && G.repAdd('hosp', 1); G.hud.toast('ORDER', `İyi yakaladın: ${ord.by} "${item}" istemini unutmuştu · ders ${lesson(ord.by)} · +₺60`, 'good'); }
        else if (r === 'wrong') { G.money = Math.max(0, G.money - 10); G.audio.fail && G.audio.fail(); G.hud.toast('ORDER', `"${item}" bu hastada gereksiz · −₺10`, 'bad'); }
        armT = 0; orders();
      }
    };
    const ask = () => {
      if (step >= steps.length && ord && !ord.checked) return orders();   // tanı/tedavi kararından sonra: yatış / taburculuk öncesi order kontrolü
      if (step >= steps.length) return auto ? finish('yatis') : p.kind === 'poli' ? dispo() : consultPanel();
      const s = steps[step], opts = optionsFor(s, hard && hard[step]);
      // hastane itibarı: Başhekim adayı (80+) her soruda bir yanlış şıkkı eler; Uzman (60+) yalnız arada bir (yaklaşık her üç soruda bir)
      const hosp = G.rep ? G.rep.hosp : 0;
      const elim = hosp >= 80 ? 1 : hosp >= 60 && Math.random() < 0.34 ? 1 : 0;
      opts.filter((o) => !o.ok).slice(0, elim).forEach((o) => (o.x = true));
      let answered = false;
      open(shell(`
        ${stepBar(nBar, step, res)}
        <div class="sub" style="margin-bottom:4px">SORU ${step + 1} / ${steps.length}</div>
        ${step === ctAt ? (G.erx && p.kind === 'bed' && G.erx.btLeft(p) > 0 ? `<div class="ecg btw" style="display:flex;align-items:center;justify-content:center;min-height:120px;color:#ffc04a;font:700 15px Rajdhani,sans-serif;letter-spacing:.12em">BT ÇEKİLİYOR · RAPOR BEKLENİYOR <span class="btc" style="margin-left:8px">${Math.ceil(G.erx.btLeft(p))} sn</span></div>` : ctHtml) : ""}<div class="ques">${esc(s.q)}</div>
        <div class="opts">${opts.map((o, i) => `<button class="o" data-i="${i}"${o.x ? ' disabled style="opacity:.28;text-decoration:line-through"' : ''}><b>${LET[i]}</b><span>${esc(o.t)}</span></button>`).join('')}</div>
        ${elim ? `<div class="sub" style="color:#19f0ff;margin-top:6px">✚ ${hosp >= 80 ? 'Başhekim adayı' : 'Uzman'} sezgisi: 1 yanlış şık elendi</div>` : ''}
        <div class="fbw"></div>
        <div class="nav"><span><kbd>A–D</kbd> ya da <kbd>1–4</kbd> seç</span><span class="act"></span></div>`),
      (e) => { const k = keyIndex(e, opts.length); if (!answered && k >= 0) pick(k); else if (answered && (e.code === 'Enter' || e.code === 'Space')) next(); });
      startMonitor(c.vit && c.vit[0]);
      { const bw = card.querySelector('.btw'); if (bw) { const iv = setInterval(() => { if (!bw.isConnected) return clearInterval(iv); const l = G.erx.btLeft(p); if (l <= 0) { clearInterval(iv); const t = document.createElement('div'); t.innerHTML = ctHtml; bw.replaceWith(t.firstElementChild); G.hud.toast('RADYOLOJİ', 'BT raporu çıktı.', 'good'); } else bw.querySelector('.btc').textContent = Math.ceil(l) + ' sn'; }, 500); } }
      const next = () => { step++; ask(); };
      const pick = (i) => {
        if (answered || (opts[i] && opts[i].x)) return; answered = true; card.classList.add('locked');
        const o = opts[i]; res[step] = o.ok; o.ok ? G.audio.pickup() : G.audio.fail();
        card.querySelectorAll('button.o').forEach((el, k) => { if (opts[k].ok) el.classList.add('ok'); else if (k === i) el.classList.add('no'); });
        card.querySelector('.steps').outerHTML = stepBar(nBar, step, res);
        card.querySelector('.fbw').innerHTML = `<div class="fb ${o.ok ? 'good' : 'bad'}"><h4>${o.ok ? '✔ DOĞRU' : '✖ YANLIŞ'}</h4>${esc(s.f)}</div>`;
        const act = card.querySelector('.act'); act.innerHTML = '<button class="go">DEVAM ▸</button>';
        act.querySelector('button').onclick = () => armed() && next();
        armT = performance.now() + 400;
      };
      onClick('button.o', pick);
    };
    const dispo = () => {
      // doğru bölüm + yakın bölümlerden 2 çeldirici + acilden taburcu; taburcu vakalarında 3 yakın bölüm + taburcu
      const dep = consultOf(c), tab = okDispo(c) === 'taburcu';
      const pool = [...new Set([...(NEAR[dep] || []), DAH, KARD, GC, NRL].filter((x) => x !== dep))].sort(() => Math.random() - 0.5);
      const deps = tab ? pool.slice(0, 3) : [dep, ...pool.slice(0, 2)].sort(() => Math.random() - 0.5);
      const keys = [...deps.map((d) => 'kons:' + d), 'taburcu'];
      open(shell(`
        ${stepBar(steps.length + 1, steps.length, res)}
        <div class="sub" style="margin-bottom:4px">KARAR · KONSÜLTASYON</div>
        <div class="ques">Hastayı hangi bölüme konsülte edip yatırıyorsun, yoksa acilden taburcu mu?</div>
        <div class="opts">${keys.map((k, i) => `<button class="o" data-i="${i}"><b>${LET[i]}</b><span>${k === 'taburcu' ? 'Acilden taburcu<small style="display:block;opacity:.7">Önerilerle eve, poliklinik kontrolü</small>' : esc(k.slice(5)) + '<small style="display:block;opacity:.7">Konsültasyon · yatış</small>'}</span></button>`).join('')}</div>
        <div class="nav"><span><kbd>A–D</kbd> ya da <kbd>1–4</kbd> seç</span></div>`),
      (e) => { const k = keyIndex(e, keys.length); if (k >= 0) finish(keys[k]); });
      startMonitor(c.vit && c.vit[0]);
      onClick('button.o', (i) => finish(keys[i]));
    };

    /* ---------- KONSÜLTASYON: telefon, konsültanın gelmesi, kabul / ret, kaşeyle yatış ---------- */
    const CD = caseData(c), wantDept = () => (okDispo(c) === 'taburcu' ? null : consultOf(c));
    const cons = () => { if (!p.cs || p.cs.cid !== c.id) p.cs = { cid: c.id, notes: [], asked: new Set(), late: {}, way: null, kase: null, kaseOk: false, res: null, stall: null, unans: 0, t0: 0 }; return p.cs; };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const consultPanel = () => {
      const S = cons(); S.res = res.slice();
      const acc = S.notes.filter((n) => n.own);
      // kaşe: bölüm hastayı kabul ettiyse anlamı yok; yalnız konsültan işi uzatınca ya da uzun süre cevap gelmeyince açılır
      const waitLong = S.unans >= 2 || (S.t0 && performance.now() - S.t0 > 180000 && !S.notes.length);
      const noneDis = CD && CD.dispute === 'none' && S.notes.filter((n) => !n.own).length >= 2;   // iki bölüm de "bizlik değil": kararı sen ver
      const kaseOn = !acc.length && (S.stall || waitLong || noneDis), kaseWhy = noneDis ? 'Konsültanlar anlaşamıyor, ikisi de reddetti' : S.stall ? `${S.stall.name} işi uzattı` : waitLong ? 'Konsültasyona uzun süredir cevap yok' : '';
      const disTxt = acc.length >= 2 ? `⚠ ANLAŞMAZLIK: ${acc.map((n) => esc(n.d.name)).join(' ve ')} hastayı istiyor. Son karar senin: hastanın en acil ve hayatı tehdit eden sorununu hangi bölüm tedavi edecek?` : noneDis ? '⚠ ANLAŞMAZLIK: iki bölüm de "bizlik değil" diyor. Son karar senin: kanıta dayanarak doğru bölümü seç, kaşeyle yatır.' : '';
      open(shell(`
        ${stepBar(steps.length + 1, steps.length, res)}
        <div class="sub" style="margin-bottom:4px">KARAR · KONSÜLTASYON</div>
        <div class="ques">Gereken bölümleri telefonla ara; konsültan gelip hastayı görsün. Hastayı kabul eden bölüme yatır, ya da acilden taburcu et.</div>
        ${disTxt ? `<div class="sub" style="margin:6px 0;padding:8px 10px;border:1px solid #ffb03a;border-radius:6px;color:#ffd08a;font-weight:700">${disTxt}</div>` : ''}<div class="cnotes">${S.way ? `<div class="cn way"><b>${esc(S.way.name)} · ${esc(S.way.dr)}</b><i>YOLDA</i><div>Konsültan acile geliyor.</div></div>` : ''}${S.notes.map((n) => `<div class="cn ${n.own ? 'own' : ''}"><b>${esc(n.d.name)} · ${esc(n.d.dr)}</b><i>${n.own ? 'YATIŞ KABUL' : n.stall ? 'İŞİ UZATIYOR' : 'BİZLİK DEĞİL'}</i>${n.exam ? `<div>${esc(n.exam)}</div>` : ''}<div>“${esc(n.sum)}”</div></div>`).join('') || (S.way ? '' : '<div class="sub" style="opacity:.7">Henüz konsültasyon notu yok. Rehber telefonda.</div>')}</div>
        <div class="opts">
          <button class="o" data-a="tel"><b>✆</b><span>Telefon: konsültan ara<small style="display:block;opacity:.7">Rehber · dahili / nöbetçi cep</small></span></button>
          ${acc.map((n) => `<button class="o" data-a="yat" data-d="${esc(n.d.name)}"><b>▸</b><span>${esc(n.d.name)} servisine yatır<small style="display:block;opacity:.7">${esc(n.d.dr)} hastayı kabul etti</small></span></button>`).join('')}
          ${acc.length ? '' : `<button class="o" data-a="kase"${kaseOn ? '' : ' disabled style="opacity:.38"'}><b>✎</b><span>Kaşeyle yatır<small style="display:block;opacity:.7">${kaseOn ? esc(kaseWhy) + ' · bölüme zorla yatış' : 'Konsültan işi uzatırsa ya da uzun süre cevap vermezse açılır'}</small></span></button>`}
          <button class="o" data-a="tab"><b>⌂</b><span>Acilden taburcu<small style="display:block;opacity:.7">Önerilerle eve, poliklinik kontrolü</small></span></button>
        </div>
        <div class="nav"><span><kbd>T</kbd> telefon · <kbd>Esc</kbd> sonra dön (notlar kalır)</span></div>`),
      (e) => { if (e.code === 'KeyT') phone(); });
      startMonitor(c.vit && c.vit[0]);
      card.querySelectorAll('.opts button.o').forEach((b) => b.addEventListener('click', () => { if (!armed() || b.disabled) return; const a = b.dataset.a;
        if (a === 'tel') phone(); else if (a === 'yat') { p.cs.res = null; finish('kons:' + b.dataset.d); } else if (a === 'kase') kasePick(); else { p.cs.res = null; finish('taburcu'); } }));
    };
    const kasePick = () => {
      const box = document.createElement('div'); box.className = 'cphone'; box.style.flexDirection = 'column'; box.style.justifyContent = 'flex-start';
      box.innerHTML = `<div class="sub">KAŞEYLE YATIŞ · hangi bölüme?</div><div class="story" style="opacity:.8">Konsültan görmeden hasta o bölümün yatış listesine girer; bölüm sonradan gelip hastayı devralır.</div>
        <div class="kase">${DEPTS.map((d, i) => `<button data-i="${i}">${esc(d.name)}</button>`).join('')}</div><button class="cls" style="margin-top:8px;max-width:200px">Vazgeç</button>`;
      card.appendChild(box);
      box.querySelector('.cls').onclick = () => box.remove();
      box.querySelectorAll('.kase button').forEach((b) => (b.onclick = async () => {
        const d = DEPTS[+b.dataset.i], S = cons(); S.kase = d; S.kaseOk = d.name === wantDept(); S.res = null; box.innerHTML = '<div class="tr" style="max-width:640px;margin:auto;width:100%"></div>';
        await speak([TEXT.eceKase], { el: box.firstChild });
        const own = S.kaseOk;
        finish('kons:' + d.name);
        visit(p, d, { sad: true, onArrive: () => speak([gen(d, own ? 'kaseok' : 'kase')], { d }) });
      }));
      keyFn = (e) => { if (e.code === 'Backspace') box.remove(); };
    };
    const phone = () => {
      const S = cons(), skip = { on: false }; let num = '', inCall = false, hung = false;
      const ov = document.createElement('div'); ov.className = 'cphone';
      ov.innerHTML = `<div class="ph"><div class="scr"><div class="num">&nbsp;</div><div class="st">Numarayı tuşla</div><div class="tr"></div></div>
        <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✆'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}</div><button class="cls">Telefonu kapat</button></div>
        <div class="reh"><div class="sub">HASTANE REHBERİ · NÖBETÇİ LİSTESİ</div><table><tr><td style="opacity:.6">Bölüm</td><td style="opacity:.6">Dahili</td><td style="opacity:.6">Nöbetçi cep</td></tr>${DEPTS.map((d) => `<tr><td>${esc(d.name)}<small style="opacity:.6"> · ${esc(d.dr)}</small></td><td class="n" data-n="${d.dah}">${d.dah}</td><td class="n" data-n="${d.cep}">${d.cep.slice(0, 3)} ${d.cep.slice(3)}</td></tr>`).join('')}</table>
        <div class="sub" style="opacity:.7">Numaraya tıkla ya da tuşla (klavye rakamları), <kbd>Enter</kbd> ara. Dahili açılmazsa nöbetçinin cebini dene.</div></div>`;
      card.appendChild(ov);
      const numEl = ov.querySelector('.num'), stEl = ov.querySelector('.st'), tr = ov.querySelector('.tr');
      const show = () => (numEl.innerHTML = num ? (num.length > 4 ? num.slice(0, 3) + ' ' + num.slice(3) : num) : '&nbsp;');
      const press = (k) => { if (inCall) { if (k === '✆') skip.on = true; return; } if (k === '⌫') num = num.slice(0, -1); else if (k === '✆') return call(); else if (num.length < 7) { num += k; G.audio.beep && G.audio.beep(900 + (+k) * 40, 0.06, 0.05); } show(); };
      const shut = () => { if (inCall) { hung = true; skip.on = true; G.vo && G.vo.stop && G.vo.stop(0.05); } ov.remove(); consultPanel(); };   // görüşme sürerken: telefonu kapat
      ov.querySelectorAll('.pad button').forEach((b) => (b.onclick = () => press(b.dataset.k)));
      ov.querySelectorAll('td.n').forEach((t) => (t.onclick = () => { if (inCall) return; num = t.dataset.n; show(); }));
      ov.querySelector('.cls').onclick = shut;
      keyFn = (e) => { const m = /^(Digit|Numpad)(\d)$/.exec(e.code); if (m) press(m[2]); else if (e.code === 'Backspace') press('⌫'); else if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (inCall) skip.on = true; else call(); } else if (e.code === 'KeyT') shut(); };
      const ring = async (n) => { for (let i = 0; i < n; i++) { G.audio.beep && G.audio.beep(425, 0.9, 0.05); await wait(1700); } };
      async function call() {
        if (inCall || num.length < 4) { stEl.textContent = 'Dahili 4, cep 7 hane'; return; }
        inCall = true; const [d, via] = byNumber(num); tr.innerHTML = ''; if (!S.t0) S.t0 = performance.now();
        stEl.textContent = 'Aranıyor…';
        if (!d) { await ring(1); stEl.textContent = 'Aradığınız numara kullanılmamaktadır.'; G.audio.fail && G.audio.fail(); inCall = false; num = ''; show(); return; }
        const cd = CD && CD.c[d.v];
        if (S.late[d.v] == null) S.late[d.v] = cd ? !!cd.late : Math.random() < 0.3;
        if (via === 'dah' && S.late[d.v]) { await ring(4); if (hung) return; stEl.textContent = `${d.name} · dahili cevap vermiyor`; S.unans++; await speak([TEXT.eceNoAns], { el: tr, skip }); if (hung) return; inCall = false; num = ''; show(); return; }
        await ring(via === 'cep' ? 2 : 1); if (hung) return; stEl.textContent = `Bağlandı · ${d.dr} (${d.name})`;
        if (S.asked.has(d.v) || (S.way && S.way.v === d.v)) { await speak([gen(d, 'again')], { phone: true, d, el: tr, skip }); inCall = false; stEl.textContent = 'Görüşme bitti'; return; }
        // çocuk hasta yetişkin bölüme danışıldı: konsültan çocuk bölümünü yönlendirir
        const PED = { 'İç Hastalıkları · Gastroenteroloji': 'Çocuk Gastroenterolojisi', 'Genel Cerrahi': 'Çocuk Cerrahisi', 'Anesteziyoloji ve Reanimasyon (Yoğun Bakım)': 'Çocuk Yoğun Bakım', 'İç Hastalıkları': 'Çocuk Sağlığı ve Hastalıkları', 'İç Hastalıkları · Nefroloji': 'Çocuk Sağlığı ve Hastalıkları', 'İç Hastalıkları · Endokrinoloji': 'Çocuk Sağlığı ve Hastalıkları', 'Kardiyoloji': 'Çocuk Sağlığı ve Hastalıkları', 'Göğüs Hastalıkları': 'Çocuk Sağlığı ve Hastalıkları', 'Enfeksiyon Hastalıkları': 'Çocuk Sağlığı ve Hastalıkları' }[d.name];
        if (PED && +c.age < 18 && !cd && d.name !== wantDept()) {
          const tx = `Hocam hastanız çocuk yaş grubunda. Bu hastayla ${PED} ilgileniyor; bizim yatırmamız uygun olmaz. ${PED} nöbetçisini arayın.`;
          await speak([gen(d, 'ans'), TEXT.meReq, ['c', tx, `cg_${d.v}_ped`]], { phone: true, d, el: tr, skip }); if (hung) return;
          S.asked.add(d.v); inCall = false; stEl.textContent = 'Görüşme bitti'; S.notes.push({ d, own: false, exam: '', sum: tx, tel: true }); await wait(900); ov.remove(); consultPanel(); return;
        }
        const right = d.name === wantDept();
        // doğru bölüm de bazen işi uzatır ("önce diğer branşlar görsün"): o zaman kaşe hakkı doğar
        const stall = !cd && right && !S.stall && Math.random() < 0.3;
        // yatacak hastada yanlış branş çoğu zaman telefonda reddetmez: gelir, muayene eder, sonra "bizlik değil" der (gerçek acil gibi)
        const comeNot = !cd && !right && !stall && !!wantDept() && Math.random() < 0.6 && !!d.g.notbed;
        const lines = cd ? cd.call : [gen(d, via === 'cep' && S.late[d.v] ? 'cep' : 'ans'), TEXT.meReq, gen(d, stall ? 'stall' : right || comeNot ? 'gel' : 'not')];
        await speak(lines, { phone: true, d, el: tr, skip });
        if (hung) return;   // yarıda kapattın: konsültasyon istenmiş sayılmaz
        S.asked.add(d.v); inCall = false; stEl.textContent = 'Görüşme bitti';
        if (stall) { S.stall = d; S.notes.push({ d, own: false, stall: true, exam: '', sum: d.g.stall }); await wait(900); ov.remove(); consultPanel(); return; }
        if (!cd && !right && !comeNot) { S.notes.push({ d, own: false, exam: '', sum: d.g.not, tel: true }); await wait(900); ov.remove(); consultPanel(); return; }
        // konsültan geliyor: kart kapanır, oyuncu acilde bekler; konsültan yatağın başına gelip konuşur
        S.way = d; await wait(700); close();
        const own = cd ? !!cd.own : !comeNot;
        visit(p, d, { onArrive: async () => {
          G.hud && G.hud.toast && G.hud.toast(`${d.dr} hastayı değerlendiriyor`, cd ? cd.exam : 'Muayene ediyor, tetkikleri inceliyor.', '');
          await wait(2600);
          const say = cd ? cd.say : [gen(d, comeNot ? 'notbed' : 'own')];
          await speak(say, { d });
          const last = [...say].reverse().find((l) => l[0] === 'c');
          if (p.cs === S) { S.way = null; S.notes.push({ d, own, exam: cd ? cd.exam : '', sum: last ? last[1] : '' }); }
          if (p.cs === S && !G.modal && p.c === c) startCase(p);
          else { const bi = G.interior && G.interior.beds ? G.interior.beds.indexOf(p.bed) + 1 : 0, yer = bi > 0 ? `${bi} numaradaki hastaya` : 'hastaya';
            G.hud && G.hud.toast && G.hud.toast('HEMŞİRE ECE', `Hocam, ${yer} ${d.name} baktı: ${own ? 'yatışını kabul etti, servise yatırabilirsiniz' : 'bizlik değil dedi'}. Notu dosyada. (E ile dosyayı açın)`, own ? 'good' : ''); }
        } });
      }
    };
    const consEval = () => {
      const S = p.cs && p.cs.cid === c.id ? p.cs : null; if (!S || p.kind === 'poli') return { money: 0, html: '' };
      const it = []; let m = 0;
      if (CD) for (const [v, e] of Object.entries(CD.c)) { const dd = DEPTS.find((x) => x.v === v); if (!dd) continue;
        if (e.need) { if (S.asked.has(v)) { m += 25; it.push(`✔ ${dd.name} konsültasyonu`); } else { m -= 15; it.push(`✖ Eksik: ${dd.name} değerlendirmesi`); } }
        else if (S.asked.has(v)) { m -= 10; it.push(`• Gereksiz konsültasyon: ${dd.name}`); } }
      const extra = S.notes.filter((n) => n.tel).length; if (extra) { m -= 5 * extra; it.push(`• ${extra} gereksiz telefon (bölüm hastayı ilgilendirmiyor dedi)`); }
      if (S.kase) { const fair = S.kaseOk && (S.stall === S.kase || S.unans >= 2); m += S.kaseOk ? (fair ? 15 : -10) : -30;
        it.push(!S.kaseOk ? `✖ Kaşeyle yanlış bölüme yatış: ${S.kase.name} hastayı istemeden devraldı` : fair ? `✔ Kaşe yerinde: ${S.kase.name} işi uzatıyordu, hasta doğru bölüme yattı` : '• Kaşeyle yatış: bölüm doğru, ama önce konsültanla konuşmak beklenirdi'); }
      return { money: m, html: it.length ? `<div class="story" style="margin-top:8px;text-align:left;display:inline-block;font-size:14px">${it.map(esc).join('<br>')}</div>` : '' };
    };
    const finish = (d) => {
      const want = okDispo(c) === 'taburcu' ? 'taburcu' : 'kons:' + consultOf(c), okD = auto ? true : d === want, correct = res.filter(Boolean).length, n = steps.length, perfect = okD && correct === n;
      const cev = consEval(), money = Math.max(0, correct * 40 + (okD ? 60 : 0) + (perfect ? 50 : 0) + cev.money);
      G.money += money; if (okD) G.stats.saved++;
      if (G.vo && p.kind !== 'poli') { if (perfect && Math.random() < 0.5) G.vo.nurse('ece_perfect', { gap: 15 }); else if (!auto) G.vo.nurse(d !== 'taburcu' ? ['ece_yat1', 'ece_yat2'] : ['ece_tab1', 'ece_tab2'], { gap: 15, chance: 0.75 }); }
      if (money) G.audio.money(); if (perfect) G.audio.mission();
      let pk = G.proc && p.kind !== 'poli' ? G.proc.kindFor(c) : null;
      if (pk && G.proc.USGK && G.proc.USGK[pk] && p.usgCid === c.id) pk = null;   // USG başta yapıldı
      const stars = (correct + (okD ? 1 : 0)), tot = n + 1;
      open(`${top('VAKA KAPANDI', `<span class="pill ${okD ? 'tri-g' : 'tri-r'}">${auto ? DISPO[auto] : dispoLabel(d)}</span>`)}
        <div class="res">
          <div class="stars">${'★'.repeat(stars)}${'☆'.repeat(tot - stars)}</div>
          <div class="big">${perfect ? 'MÜKEMMEL' : okD ? 'İYİ İŞ' : 'TEKRAR'}</div>
          <div class="story">${correct}/${n} soru doğru${auto ? '' : ' · karar ' + (okD ? 'doğru' : 'yanlış — doğrusu: ' + (want === 'taburcu' ? 'acilden taburcu' : want.slice(5) + ' konsültasyonu'))}</div>${auto ? `<div class="story" style="color:#8fd8ee;margin-top:6px">${esc(AUTO_NOTE[auto](c))}</div>` : ''}
          <div class="story" style="opacity:.8;margin-top:8px">${perfect ? 'Hasta ve yakınları teşekkür ederek ayrıldı. Hipokrat-9 notunu yükseltti.' : okD ? 'Hasta doğru yere gitti; kaçırdığın adımlara göz at.' : 'Başhekim dosyayı inceleyecek. Bir dahakine.'}</div>
          ${cev.html}
          <div class="nav" style="justify-content:center;gap:24px"><span style="font:800 22px Orbitron;color:#ffc233">+₺${money}</span>${pk ? `<button class="go proc3d" style="margin-left:8px;background:#0f3d2a;border:1px solid #1f7a50">3D GİRİŞİME GEÇ ▸ ${G.proc.NAMES[pk]} <span class="cnt" style="opacity:.7"></span></button>` : '<button class="go">KAPAT</button>'}</div>
        </div>`,
      (e) => { if (e.code === 'Enter' || e.code === 'Space') { if (pk) startProc(true); else done(); } });
      // 3D girişimi olan vakada girişim zorunlu: sonuç kısa görünür, ardından girişim kendiliğinden açılır (Enter ile hemen)
      let started = false;
      const startProc = (now) => { if (started || (now && !armed())) return; started = true; clearInterval(cdIv); const rt = card.closest('#clinic') || card; rt.style.visibility = 'hidden';
        G.proc.run(pk, c).then((res) => { rt.style.visibility = ''; const bonus = Math.round(res.score * 2); G.money += bonus; if (bonus) G.audio.money(); G.hud && G.hud.toast && G.hud.toast(`3D girişim: ${res.score}/100 · +₺${bonus}`); done(); }); };
      let cdIv = null;
      if (pk) { const pb = card.querySelector('button.proc3d'), cn = pb.querySelector('.cnt'); let left = 3; cn.textContent = `(${left})`; pb.onclick = () => startProc(true);
        cdIv = setInterval(() => { if (root.classList.contains('hidden') || !card.isConnected) { clearInterval(cdIv); return; } left--; if (left <= 0) startProc(false); else cn.textContent = `(${left})`; }, 900); }
      else card.querySelector('button.go').onclick = () => armed() && done();
      function done() { if (p.cs && p.cs.cid === c.id) p.cs = null;
        if (ord && ord.harm && !ord.harm.done) { G.repAdd && G.repAdd('hosp', -2); G.hud.toast('ORDER', `Hastaya zararlı istem uygulandı: "${ord.harm.item}". ${ord.harm.why}. Karar öncesi order'ı dikkatle kontrol et.`, 'bad'); }
        if (ord && ord.extra && !ord.extraCut) { G.money = Math.max(0, G.money - 15); G.hud.toast('ORDER', `Gereksiz tetkik yapıldı: "${ord.extra}" · −₺15 ve BT/laboratuvar sırası uzadı.`, 'bad'); }
        if (ord && ord.miss.some((x) => !ord.found.includes(x))) G.hud.toast('ORDER', `Gözden kaçtı: ${ord.by} "${ord.miss[0]}" istemini unutmuştu. Karar öncesi order'ı dikkatle kontrol et.`, 'bad');
        if (p.kind !== 'wait' && Math.random() < 0.35) G.later(2.5, () => family(c, okD));   // hasta yakını / hasta ile konuşma
        if (p.ord && p.ord.cid === c.id) p.ord = null; G.caseLog && G.caseLog.mark(p.c, correct === n && okD); close(); G.repAdd && G.repAdd('hosp', okD ? 3 : -4); G.story && G.story.onCase && G.story.onCase(okD); const cb = p.onDone; if (cb) { p.onDone = null; p.c = p.prevC || nextCase(p.kind); p.prevC = null; cb({ correct, n, okD, perfect }); return; } const hold = G.erx && p.kind === 'bed' ? G.erx.finished(p, c, okD) : 0; p.away = p.managed ? Infinity : 25 + Math.random() * 30; p.c = nextCase(p.kind);
        if (hold > 0) { p.reserved = true; p.away = Infinity; p.obj.visible = true; G.later(hold, () => { p.reserved = false; p.away = p.managed ? Infinity : 25; leave(p, false); }); } else leave(p, !auto && d === 'taburcu'); G.acilFlow && G.acilFlow.done(p); G.hud.toast('HASTA', auto ? (auto === 'ameliyat' ? 'Ameliyathaneye alındı.' : 'Acil girişime alındı.') : d === 'yatis' ? 'Servise çıkarıldı.' : 'Taburcu oldu, geçmiş olsun.', okD ? 'good' : 'bad'); }
    };
    if (p.cs && p.cs.cid === c.id && p.cs.res && p.kind !== 'poli') { res.push(...p.cs.res); step = steps.length; consultPanel(); } else intro();
  }

  /* ================= SORU-CEVAP MODU ================= */
  const pool = () => {
    const out = QUIZ.map((q, i) => ({ q: q[0], o: q[1], c: 0, f: q[3], hard: HARD_QUIZ && HARD_QUIZ[i], c0: null }));
    for (const c of CASES) (c.steps || []).forEach((s, k) => out.push({ q: s.q, o: s.o, c: s.c, f: s.f, hard: HARD && HARD[c.id] && HARD[c.id][k], c0: c }));
    return shuffle(out);
  };
  function startQuiz(n = 10, fromMenu = false) {
    const qs = pool().slice(0, n), res = []; let i = 0, score = 0, streak = 0;
    G.vo && G.vo.nurse('ece_qstart');
    const best = +(localStorage.getItem('pendik2077.quizBest') || 0);
    const ask = () => {
      if (i >= qs.length) return end();
      const q = qs[i], opts = optionsFor(q, q.hard), c = q.c0;
      let left = 30, answered = false;
      const inner = `
        ${stepBar(qs.length, i, res)}
        <div class="sub" style="margin-bottom:4px">SORU ${i + 1} / ${qs.length} · PUAN ${score}${streak > 1 ? ' · SERİ ×' + streak : ''}</div>
        ${c ? `<div class="cc" style="font-size:20px">${esc(c.cc)}</div><div class="story" style="font-size:16px">${esc(c.story)}</div>` : ''}
        <div class="ques" style="margin-top:12px">${esc(q.q)}</div>
        <div class="opts">${opts.map((o, k) => `<button class="o" data-i="${k}"><b>${LET[k]}</b><span>${esc(o.t)}</span></button>`).join('')}</div>
        <div class="bar"><i style="width:100%"></i></div><div class="fbw"></div>
        <div class="nav"><span><kbd>A–D</kbd> seç · <kbd>Esc</kbd> çık</span><span class="act"></span></div>`;
      open(c ? `${top('SORU-CEVAP MODU', `<span class="pill">REKOR ${best}</span>`)}<div class="body">${side(c, null)}<div class="main">${inner}</div></div>`
        : `${top('SORU-CEVAP MODU', `<span class="pill">REKOR ${best}</span>`)}<div class="main">${inner}</div>`,
      (e) => { const k = keyIndex(e, opts.length); if (!answered && k >= 0) pick(k); else if (answered && (e.code === 'Enter' || e.code === 'Space')) next(); });
      if (c) startMonitor(c.vit && c.vit[0]);
      const bar = card.querySelector('.bar i');
      clearInterval(timer); timer = setInterval(() => { left -= 0.1; bar.style.width = Math.max(0, left / 30 * 100) + '%'; if (left <= 0 && !answered) pick(-1); }, 100);
      const next = () => { i++; ask(); };
      const pick = (k) => {
        if (answered) return; answered = true; clearInterval(timer); card.classList.add('locked');
        const o = opts[k], ok = !!(o && o.ok); res[i] = ok;
        if (ok) { streak++; score += 10 + Math.round(left / 3) + (streak > 2 ? 5 : 0); G.audio.pickup(); } else { streak = 0; G.audio.fail(); }
        if (G.vo) G.vo.nurse(k < 0 ? 'ece_qtime' : ok ? ['ece_qok1', 'ece_qok2', 'ece_qok3'] : ['ece_qno1', 'ece_qno2'], { gap: 7, chance: 0.6 });
        card.querySelectorAll('button.o').forEach((el, j) => { if (opts[j].ok) el.classList.add('ok'); else if (j === k) el.classList.add('no'); });
        card.querySelector('.steps').outerHTML = stepBar(qs.length, i, res);
        card.querySelector('.fbw').innerHTML = `<div class="fb ${ok ? 'good' : 'bad'}"><h4>${ok ? '✔ DOĞRU' : k < 0 ? '⏱ SÜRE DOLDU' : '✖ YANLIŞ'}</h4>${esc(q.f)}</div>`;
        const act = card.querySelector('.act'); act.innerHTML = '<button class="go">DEVAM ▸</button>';
        act.querySelector('button').onclick = () => armed() && next();
        armT = performance.now() + 400;
      };
      onClick('button.o', pick);
    };
    const end = () => {
      const money = score * 2; G.money += money; if (money) G.audio.money();
      G.vo && G.vo.nurse(score >= 110 ? 'ece_qend_hi' : 'ece_qend_lo');
      const nb = score > best; if (nb) localStorage.setItem('pendik2077.quizBest', score);
      const correct = res.filter(Boolean).length;
      open(`${top('SORU-CEVAP BİTTİ', `<span class="pill ${nb ? 'tri-y' : ''}">${nb ? 'YENİ REKOR!' : 'REKOR ' + best}</span>`)}
        <div class="res"><div class="stars">${correct}/${qs.length}</div><div class="big">${score} PUAN</div>
        <div class="story">${score >= 200 ? 'Nihal Hanım bile alkışladı. Asistanlar not alıyor.' : score >= 110 ? 'Fena değil doktor, nöbet boyu böyle devam.' : 'Biraz kitap, biraz kahve… Tekrar dene.'}</div>
        <div class="nav" style="justify-content:center;gap:14px"><span style="font:800 22px Orbitron;color:#ffc233">+₺${money}</span><button class="go sec" id="qagain">TEKRAR</button><button class="go" id="qclose">${fromMenu ? 'OYUNA GEÇ' : 'KAPAT'}</button></div></div>`,
      (e) => { if (e.code === 'Enter') close(); });
      card.querySelector('#qagain').onclick = () => armed() && startQuiz(n, fromMenu);
      card.querySelector('#qclose').onclick = () => armed() && close();
    };
    open(`${top('SORU-CEVAP MODU', `<span class="pill">REKOR ${best}</span>`)}
      <div class="res"><div class="big" style="font-size:36px">HEMŞİRE ECE'NİN ANİ SINAVI</div>
      <div class="story" style="max-width:620px;margin:10px auto">${n} soru, her biri 30 saniye. Hızlı ve art arda doğru cevap ekstra puan getirir. Sorular gerçek acil vakalarından: EKG, travma, toksikoloji, nöroloji… Kazandığın puanın iki katı ₺ olarak hesabına geçer.</div>
      <div class="nav" style="justify-content:center"><button class="go">BAŞLA ▸</button></div></div>`,
    (e) => { if (e.code === 'Enter' || e.code === 'Space') ask(); });
    card.querySelector('button.go').onclick = () => armed() && ask();
  }

  /* ================= HASTA YAKINI: kötü haber, onam, tedavi reddi, taburculuk ================= */
  const famIx = { kotu: 0, onam: 0, red: 0, tabur: 0 };
  function family(c, okD) {
    if (G.modal || G.clinicOpen || G.cine) { G.later(6, () => family(c, okD)); return; }
    const T = [c.story, ...(c.steps || []).map((s) => s.o[s.c])].join(' '), red = triage(c.vit, c)[1] === 'KIRMIZI';
    const kind = Math.random() < 0.15 ? 'red' : c.ok === 'taburcu' ? 'tabur' : (red || /yoğun bakım/i.test(T)) && /yoğun bakım|entüb|şok|arrest|ağır/i.test(T) ? 'kotu' : 'onam';   // yatışta: ağır tabloda kötü haber, değilse girişim / yatış onamı
    const L = FAMILY[kind], it = L[famIx[kind]++ % L.length], y = relOf(c);
    const TITLE = { kotu: 'KÖTÜ HABER', onam: 'AYDINLATILMIŞ ONAM', red: 'TEDAVİ REDDİ', tabur: 'TABURCULUK KONUŞMASI' }[kind];
    const opts = it.o.map((t, i) => ({ t, ok: i === it.c })).sort(() => Math.random() - 0.5);
    let done = false;
    open(`${top(`${TITLE} · ${esc(c.age + ' yaş · ' + c.cc)}`, `<span class="pill tri-y">${esc(y)}</span>`)}<div class="body" style="display:block;padding:18px 22px">
        <div class="ques" style="font-size:16px">${esc(it.q(y.toLocaleLowerCase('tr-TR')))}</div>
        <div class="opts">${opts.map((o, i) => `<button class="o" data-i="${i}"><b>${LET[i]}</b><span>${esc(o.t)}</span></button>`).join('')}</div>
        <div class="fbw"></div><div class="nav"><span><kbd>A–D</kbd> seç · <kbd>Esc</kbd> geç</span><span class="act"></span></div></div>`,
      (e) => { const k = keyIndex(e, opts.length); if (!done && k >= 0) pick(k); else if (done && (e.code === 'Enter' || e.code === 'Space')) close(); });
    onClick('button.o', (i) => !done && pick(i));
    function pick(i) {
      done = true; const o = opts[i];
      card.querySelectorAll('button.o').forEach((b, j) => { b.disabled = true; if (opts[j].ok) b.style.outline = '2px solid #3bff7a'; else if (j === i) b.style.outline = '2px solid #ff4a5a'; });
      if (o.ok) { G.money += 40; G.repAdd && G.repAdd('hosp', 1); G.audio.money && G.audio.money(); } else { G.repAdd && G.repAdd('hosp', -1); G.audio.fail && G.audio.fail(); }
      card.querySelector('.fbw').innerHTML = `<div class="fb ${o.ok ? 'ok' : 'no'}" style="margin-top:10px">${o.ok ? '✔ Doğru yaklaşım · +₺40' : '✖ Daha iyi bir yol vardı'} — ${esc(it.f)}</div>`;
      card.querySelector('.act').innerHTML = '<button class="go">TAMAM ▸</button>'; card.querySelector('.act button').onclick = () => armed() && close();
    }
  }

  /* ================= DENETİMLİ YÖNETİM: kıdemli asistan hastayı yönetir, planını sen onaylarsın ================= */
  function supervise(p, by, onEnd) {
    if (!p || !p.c || p.sup || !(p.c.steps || []).length) return false;
    const berk = /Berk/.test(by); p.sup = { by, t: berk ? 20 : 35, onEnd, c: p.c };
    if (G.erx) G.erx.opened(p);
    G.hud.toast('DENETİMLİ YÖNETİM', `${by} ${I.beds.indexOf(p.bed) + 1} numaradaki hastayı yönetiyor. Planı hazır olunca onayına getirecek.`, 'good');
    return true;
  }
  function supCard(p) {
    const S = p.sup, c = S.c, by = S.by, berk = /Berk/.test(by), L = lessonsOf(by);
    const q = Math.min(berk ? 0.93 : 0.96, (berk ? 0.66 : 0.78) + (berk ? 0.025 : 0.018) * L);   // her adımda doğru seçme olasılığı
    const plan = (c.steps || []).map((s) => { const ok = Math.random() < q; const wrong = (s.o || []).map((_, i) => i).filter((i) => i !== s.c); const pick = ok || !wrong.length ? s.c : wrong[(Math.random() * wrong.length) | 0]; return { s, pick, ok: pick === s.c }; });
    const allOk = plan.every((x) => x.ok), bn = I.beds.indexOf(p.bed) + 1;
    open(`${top(`DENETİMLİ YÖNETİM · YATAK ${bn}`, `<span class="pill tri-y">${esc(by)}</span>`)}<div class="body">${side(c, p)}<div class="main">
        <div class="cc">${esc(c.cc)}</div><div class="sub" style="margin:4px 0 10px">${esc(by)} hastayı muayene etti, tetkikleri istedi ve planını sundu. Planın her adımı doğru mu?</div>
        ${plan.map((x, i) => `<div class="sub" style="margin:6px 0 2px;opacity:.8">${i + 1}. ${esc(x.s.q)}</div><div class="story" style="margin:0 0 6px">▸ ${esc(x.s.o[x.pick])}</div>`).join('')}
        <div class="nav"><span><kbd>Enter</kbd> onayla · <kbd>D</kbd> düzelt</span><span><button class="go sd" style="margin-right:8px;background:#3a2a10">DÜZELT ✎</button><button class="go so">PLANI ONAYLA ✓</button></span></div></div></div>`,
      (e) => { if (e.code === 'Enter') fin(true); else if (e.code === 'KeyD') fin(false); });
    startMonitor((c.vit || [])[0]);
    card.querySelector('button.so').onclick = () => armed() && fin(true);
    card.querySelector('button.sd').onclick = () => armed() && fin(false);
    function fin(approve) {
      const bad = plan.filter((x) => !x.ok);
      if (approve && allOk) { G.money += 60; G.repAdd && G.repAdd('hosp', 2); G.audio.money && G.audio.money(); G.hud.toast('DENETİM', `${by}'nin planı doğruydu; onayladın. Hasta ${c.ok === 'yatis' ? c.cons + ' bölümüne yatırıldı' : 'taburcu edildi'}. +₺60`, 'good'); }
      else if (approve) { G.repAdd && G.repAdd('hosp', -3); G.audio.fail && G.audio.fail(); G.hud.toast('DENETİM', `Hatalı planı onayladın. "${bad[0].s.q}" için doğrusu: ${bad[0].s.o[bad[0].s.c]}. ${(bad[0].s.f || '').slice(0, 160)}`, 'bad'); }
      else if (allOk) { G.repAdd && G.repAdd('hosp', -1); G.hud.toast('DENETİM', `${by}'nin planı aslında doğruydu; gereksiz müdahale ettin. Asistanına güven de öğrenilir.`, 'bad'); }
      else { G.money += 80; G.repAdd && G.repAdd('hosp', 2); G.audio.money && G.audio.money(); lesson(by); G.hud.toast('DENETİM', `Hatayı yakaladın: "${bad[0].s.q}" → ${bad[0].s.o[bad[0].s.c]}. ${by}: "Not aldım hocam." · ders · +₺80`, 'good'); }
      G.caseLog && G.caseLog.mark(c, allOk || !approve);
      close(); const cb = S.onEnd; p.sup = null; cb && cb(p);
      const hold = G.erx ? G.erx.finished(p, c, allOk || !approve) : 0;
      p.c = nextCase(p.kind); p.away = p.managed ? Infinity : 25 + Math.random() * 30;
      if (hold > 0) { p.reserved = true; p.away = Infinity; p.obj.visible = true; G.later(hold, () => { p.reserved = false; p.away = p.managed ? Infinity : 25; leave(p, false); }); } else leave(p, c.ok === 'taburcu');
      G.acilFlow && G.acilFlow.done(p);
    }
  }

  /* ================= ÇOKLU TRAVMA: kırmızı alan doluyken iki ağır yaralı geliyor ================= */
  function mci() {
    if (G.clinicOpen || G.modal) return;
    const beds = patients.filter((p) => p.kind === 'bed' && p.c && p.away <= 0 && !p.reserved && !p.sup);
    if (beds.length < 3) return;
    const acu = (p) => { const v = (G.erx ? G.erx.vitOf(p.c, p) : p.c.vit) || [80, '120/80', 98]; const t = triage(v, p.c)[1]; const si = (+v[0] || 80) / (parseInt(v[1]) || 120);
      return (t === 'KIRMIZI' ? 30 : t === 'SARI' ? 20 : 10) + si * 5 + (100 - (+v[2] || 98)) * 0.4; };
    const list = beds.map((p) => ({ p, a: acu(p), n: I.beds.indexOf(p.bed) + 1, v: (G.erx ? G.erx.vitOf(p.c, p) : p.c.vit) || [] })).sort((x, y) => x.n - y.n);
    const best = [...list].sort((x, y) => x.a - y.a).slice(0, 2).map((x) => x.p);
    const sel = new Set();
    G.audio.beep && G.audio.beep(1300, 0.3, 0.08);
    const draw = () => open(`${top('KOD SARI · ÇOKLU TRAVMA', '<span class="pill tri-r">112 · 2 AĞIR YARALI · 4 DK</span>')}<div class="body" style="display:block;padding:18px 22px">
        <div class="ques" style="font-size:16px">Otoyolda zincirleme kaza: iki ağır yaralı geliyor. Kırmızı alan dolu. Hangi <b>iki</b> hastayı sarı alana kaydırırsın?</div>
        <div class="sub" style="margin:4px 0 10px">En stabil hastaları kaydır; kaydırılan hasta sarı alanda takip edilir. ${G.erx ? G.erx.resHtml() : ''}</div>
        <div class="opts">${list.map((x, i) => { const [tc, tl] = triage(x.v, x.p.c); return `<button class="o mci" data-i="${i}"><b>${i + 1}</b><span>Yatak ${x.n} · ${esc(x.p.c.age + ' yaş · ' + x.p.c.cc)} · <span class="pill ${tc}" style="font-size:11px;padding:1px 6px">${tl}</span> · Nb ${x.v[0]} · TA ${esc(String(x.v[1]))} · SpO₂ %${x.v[2]}</span></button>`; }).join('')}</div>
        <div class="nav"><span class="mcs">Seçili: 0/2 · tıkla ya da numara</span><button class="go mgo" style="opacity:.4">KAYDIR VE YARALILARI AL ▸</button></div></div>`,
      (e) => { const k = e.code.startsWith('Digit') ? +e.code.slice(5) - 1 : -1; if (k >= 0 && k < list.length) tog(k); else if (e.code === 'Enter' && sel.size === 2) go(); });
    const tog = (i) => { if (sel.has(i)) sel.delete(i); else if (sel.size < 2) sel.add(i);
      card.querySelectorAll('button.mci').forEach((b) => { const on = sel.has(+b.dataset.i); b.style.outline = on ? '2px solid #19f0ff' : ''; b.style.background = on ? '#0d2a36' : ''; });
      card.querySelector('.mcs').textContent = `Seçili: ${sel.size}/2 · tıkla ya da numara`; card.querySelector('button.mgo').style.opacity = sel.size === 2 ? '1' : '.4'; };
    const bind = () => { card.querySelectorAll('button.mci').forEach((b) => (b.onclick = () => tog(+b.dataset.i))); const g = card.querySelector('button.mgo'); if (g) g.onclick = () => sel.size === 2 && go(); };
    const go = () => {
      const moved = [...sel].map((i) => list[i]); let good = 0;
      const trauma = CASES.filter((c) => /travma|kaza|düşme|bıçak|ateşli/i.test(c.k + ' ' + c.cc) && triage(c.vit, c)[1] === 'KIRMIZI');
      const waits = patients.filter((q) => q.kind === 'wait');
      for (const x of moved) {
        const ok = best.includes(x.p); if (ok) good++;
        const w = waits.find((q) => q.away > 0 && !q.reserved) || null;   // kaydırılan hasta sarı alanda (bekleme salonu) devam eder
        if (w) { w.c = x.p.c; w.away = 0; w.obj.visible = true; }
        const tc = trauma[(Math.random() * trauma.length) | 0];
        x.p.openedC = null; x.p.dv = 0; x.p.dvC = null;
        if (G.acilFlow && G.acilFlow.toBed && tc) G.acilFlow.toBed(x.p, tc); else if (tc) x.p.c = tc;
      }
      close();
      const wrong = moved.filter((x) => !best.includes(x.p)).map((x) => `${x.n} (${triage(x.v, x.p.c)[1]})`);
      if (good === 2) { G.money += 120; G.audio.money && G.audio.money(); G.repAdd && G.repAdd('hosp', 3); G.hud.big('DOĞRU TRİYAJ', 'En stabil iki hastayı kaydırdın; yaralılar kırmızı alana alındı. +₺120', 'good', 4); }
      else { G.repAdd && G.repAdd('hosp', good ? -1 : -3); G.hud.toast('TRİYAJ', `Daha stabil hastalar vardı: ${best.map((b) => I.beds.indexOf(b.bed) + 1).join(' ve ')} numara. Kaydırdığın ${wrong.join(', ')} kırmızı alanda kalmalıydı.`, 'bad'); }
      G.hud.toast('HEMŞİRE ECE', 'Hocam yaralılar geldi, kaydırdığınız yataklara aldık. Kaydırılanları sarı alanda takip ediyoruz.', 'good');
    };
    draw(); bind();
  }

  const nurseSpot = { x: 65, z: -50.6 };
  return {
    patients, startCase, startQuiz, close, nextCase, mci, supervise, family,
    get open() { return !!G.clinicOpen; },
    update(dt) { consultUpdate(dt); if (G.erx) G.erx.update(dt);
      for (const p of patients) if (p.sup && (p.sup.t -= dt) <= 0 && !G.modal && !G.clinicOpen && !G.cine) supCard(p); for (const p of patients) if (p.away > 0 && p.away !== Infinity) { p.away -= dt; if (p.away <= 0) p.obj.visible = true; } },
    interact(pos, pressed) {
      if (!G.inHospital) return null;
      let best = null, bd = 1.9;
      for (const p of patients) {
        if (p.away > 0 || (p.kind === 'bed' && p.bed.state === 'arrest')) continue;
        const d = Math.hypot(pos.x - p.at.x, pos.z - p.at.z); if (d < bd) { bd = d; best = p; }
      }
      if (best) { if (pressed) startCase(best); return `<b>E</b> hastayı muayene et · <span style="opacity:.8">${best.c.age} yaş · ${esc(best.c.cc)}</span>`; }
      if (Math.hypot(pos.x - nurseSpot.x, pos.z - nurseSpot.z) < 2.6) { if (pressed) startQuiz(10); return '<b>E</b> Hemşire Ece: SORU-CEVAP MODU'; }
      return null;
    },
  };
}
