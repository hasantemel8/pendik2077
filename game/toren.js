// CENAZE ve DÜĞÜN
//  · Cenaze: hikâyede ölen ekip arkadaşının cenazesi ertesi gün öğle namazından sonra camiden kalkar (11:30–15:30).
//    Avluda musalla taşı, yeşil örtülü tabut, cemaat, imam ve hayatta kalan ekip. Yaklaşınca helallik alınır,
//    aileyle konuşursun: tabuta omuz ver / başsağlığı dile / kenarda dur. Gitmezsen ekip bunu unutmaz.
//  · Düğün: hikâye bittikten sonra hayatta kalanlardan biri evlenir; davetiye gelir (sonraki cumartesi 19:30–23:30,
//    Pendik Millet Bahçesi). Işık zincirleri, masalar, davul-zurna, halay, gelin-damat. Takı tak, halaya katıl.
// Kayıt: localStorage 'pendik2077.toren'.
import * as THREE from 'three';
import { humanModel } from './assets.js';
import { CREW } from './crew.js';

const KEY = 'pendik2077.toren';
const V = THREE.Vector3, R = Math.random;
const DARKS = [0x15161a, 0x1c1d22, 0x23252b, 0x2a2420, 0x1a1f2a];
const SKIN = [0xd8b090, 0xc89a78, 0xe0c0a0, 0xb08060, 0xd2ab8a];
const pick = (a) => a[(R() * a.length) | 0];
const DAYS = ['PAZARTESİ', 'SALI', 'ÇARŞAMBA', 'PERŞEMBE', 'CUMA', 'CUMARTESİ', 'PAZAR'];
const TL = (n) => '₺' + Math.round(n).toLocaleString('tr-TR');

// ölen ekip arkadaşının ailesi ve vedası
const FAMILY = {
  serkan: { who: 'esi', name: 'ZEYNEP', role: "Serkan'ın eşi", lines: ['İki çocuğum var doktor. Büyüğü "babam ne zaman gelecek" diye soruyor. Ben ne diyeyim?', 'Hep "bu son iş" derdi. Hep.'] },
  mert: { who: 'abi', name: 'HAKAN', role: "Mert'in ağabeyi", lines: ['Küçükken de böyleydi. Önce yumruğu atardı, sonra düşünürdü. Bu sefer düşünecek vakti olmadı.', 'Annem bilmiyor daha. Köyde. Nasıl söyleyeceğim?'] },
  ozan: { who: 'anne', name: 'GÜLSÜM', role: "Ozan'ın annesi", lines: ['On dokuz yaşındaydı. Tıbbiyeye girecekti, biliyor musun? "Deniz abi gibi doktor olacağım" derdi.', 'Senin yanında güvende sanıyordum onu doktor.'] },
  burak: { who: 'anne', name: 'NEBAHAT', role: "Burak'ın annesi", lines: ['Az konuşurdu benim oğlum. Ama her akşam arardı. Bu akşam telefon çalmayacak.', 'Elleri titremezdi. Askerde de öyleydi.'] },
};
const GROOMS = {
  ozan: { bride: 'Selin', line: 'Abi! Geldin ya! Annem inanmadı, "doktor abin gelmez" dedi. Bak geldin işte.' },
  burak: { bride: 'Esra', line: '…Geldin. Sağ ol abi. Ben konuşamam, bilirsin. Ama sağ ol.' },
  mert: { bride: 'Derya', line: 'Bak doktor, bugün kimseye yumruk atmadım. Derya şahit. Hadi halaya!' },
  serkan: { bride: 'Zeynep', line: 'On yıllık evliliği yeniden kutluyoruz abi. Zeynep "hayatta kaldık, bunu kutlayalım" dedi.' },
  arda: { bride: 'Melis', line: 'Abi… Hastane yatağından buraya. Sen olmasan bu gün olmazdı. Kalk, ilk halay senin.' },
  ece: { bride: null, groom: 'Kaan', line: 'Hocam, nöbet çizelgesini bile değiştirdim bugün için! Gelmeseydiniz küsecektim.' },
};

export function createToren(G, scene) {
  const W = G.world, root = new THREE.Group(); root.name = 'toren'; scene.add(root);
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
  st.fun = st.fun || {};   // key → { day, done }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const dayN = () => Math.floor(((G.clock || 0) + 23 * 60) / 1440);
  const hour = () => ((23 * 60 + (G.clock || 0)) % 1440) / 60;
  const weekday = () => ((dayN() % 7) + 7) % 7;
  const P = () => G.player;
  const toast = (a, b, k = '') => G.hud && G.hud.toast && G.hud.toast(a, b, k);
  const story = () => G.story && G.story.S;
  const items = () => (G.surprises && G.surprises.items) || null;
  const WHO = () => (G.story && G.story.WHO) || {};
  const addWho = (k, name, role, c) => { const w = WHO(); if (!w[k]) w[k] = { name, role, c }; };
  addWho('imam', 'İMAM', 'Kaynarca Camii', '#d8d0b8'); addWho('cemaat', 'CEMAAT', '', '#a8a8a8');
  const mk = (pos, color, label) => { const m = { pos, color, label, big: true, mat: { uniforms: { uT: { value: 0 } } }, chev: new THREE.Object3D(), remove() { const i = G.markers.indexOf(m); if (i >= 0) G.markers.splice(i, 1); } }; G.markers.push(m); return m; };
  function* sayG(lines, choices) { G.story.talk(lines, choices); while (G.story.dialog) yield; return G.story.choice; }
  let gen = null;   // aktif konuşma üreteci
  const runGen = () => { if (!gen) return; const r = gen.next(); if (r.done) gen = null; };

  // figür (animasyonlu, çarpışmalı değil; sahne aktörü)
  const actors = [];
  function actor(kind, col, x, z, ry, anim = 'Idle') {
    const h = humanModel(kind, col); h.root.position.set(x, 0, z); h.root.rotation.y = ry; root.add(h.root); h.play(anim, 0); h.mixer && h.mixer.update(R() * 3);
    const a = { h, pos: h.root.position }; actors.push(a); (G.staticNPCs || (G.staticNPCs = [])).push({ p: a.pos, r: 0.32 }); return a;
  }
  function clearActors(list) {
    for (const a of list) { root.remove(a.h.root); const i = actors.indexOf(a); if (i >= 0) actors.splice(i, 1); const j = (G.staticNPCs || []).findIndex((s) => s.p === a.pos); if (j >= 0) G.staticNPCs.splice(j, 1); }
  }

  /* ================= CENAZE ================= */
  const mosqueBox = W.colliders.find((b) => b.tag === 'mosque');
  const MC = mosqueBox ? new V((mosqueBox.x0 + mosqueBox.x1) / 2, 0, (mosqueBox.z0 + mosqueBox.z1) / 2) : new V(-60, 0, 180);
  // avlu: caminin önü (+z), boş bir nokta
  const yard = (() => { const p = new V(); for (const dz of [24, 21, 27, 19, 30]) { p.set(MC.x, 0, MC.z + dz); if (!W.collideCircle(p.clone(), 3.5, 0, 1.8)) return p.clone(); } return new V(MC.x, 0, MC.z + 22); })();
  let F = null;   // aktif cenaze: { key, g, actors, mk, st }
  const stone = new THREE.MeshStandardMaterial({ color: 0xbdb6a6, roughness: 0.8 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.6 });
  const clothTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#1f5a32'; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#c8a850'; g.lineWidth = 6; g.strokeRect(14, 14, 484, 228);
    g.fillStyle = '#d8b860'; g.font = 'italic 700 40px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Kullu nefsin zâikatü\'l-mevt', 256, 128);   // "Her nefis ölümü tadacaktır" (Türk cenazelerinde tabut örtüsü yazısı)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const clothMat = new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.9 });
  function buildFuneral(key) {
    const g = new THREE.Group(); g.position.copy(yard); root.add(g);
    // musalla taşı + tabut (cemaat +z'de durur, tabut -z'ye, camiye bakar)
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    add(new THREE.BoxGeometry(0.9, 0.95, 2.3), stone, 0, 0.475, 0);
    add(new THREE.BoxGeometry(1.1, 0.08, 2.5), stone, 0, 0.99, 0);
    const coffin = new THREE.Group(); coffin.position.set(0, 1.03, 0); g.add(coffin);
    const cbox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.45, 2.0), wood); cbox.position.y = 0.23; cbox.castShadow = true; coffin.add(cbox);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.62, 2.08), clothMat); cloth.position.y = 0.32; coffin.add(cloth);
    const W2 = W.addBox(yard.x - 0.6, yard.x + 0.6, yard.z - 1.3, yard.z + 1.3, 1.6, 0, 'prop');
    // cemaat: saflar halinde, tabuta (camiye) dönük
    const list = [];
    for (let row = 0; row < 3; row++) for (let k = -3; k <= 3; k++) {
      if (row === 0 && Math.abs(k) < 1) continue;
      if (R() < 0.15) continue;
      list.push(actor(R() < 0.8 ? 'ped_m' : 'ped_f', { skin: pick(SKIN), shirt: pick(DARKS), pants: pick(DARKS), shoes: 0x0a0a0a, hair: R() < 0.35 ? 0xb0b0b0 : 0x14100c }, yard.x + k * 0.85, yard.z + 2.6 + row * 1.0, Math.PI));
    }
    // imam: tabutun başında, cemaate dönük
    const imam = actor('ped_m', { skin: 0xd2ab8a, shirt: 0xe8e6de, pants: 0xe8e6de, shoes: 0x2a2a2a, hair: 0xd8d8d8 }, yard.x, yard.z - 1.8, 0);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf4f2ea }));
    const head = imam.h.root.getObjectByProperty && (() => { let hb = null; imam.h.root.traverse((o) => { if (!hb && o.isBone && /head/i.test(o.name)) hb = o; }); return hb; })();
    if (head) { cap.position.set(0, 0.12, 0); cap.scale.setScalar(1 / (imam.h.root.scale.x || 1)); head.add(cap); }
    list.push(imam);
    // aile: tabutun yanında, ön safın önünde
    const fam = FAMILY[key];
    const famA = actor(fam && fam.who === 'abi' ? 'ped_m' : 'ped_f', { skin: 0xd2ab8a, shirt: 0x0b0b0d, pants: 0x0b0b0d, shoes: 0x060606, hair: fam && fam.who === 'anne' ? 0x8a8278 : 0x1a1410 }, yard.x + 1.4, yard.z + 1.4, Math.PI * 0.85);
    list.push(famA);
    // hayatta kalan ekip
    const dead = (story() && story().flags.crewDead) || [];
    let ci = 0;
    for (const k of ['serkan', 'mert', 'ozan', 'burak']) {
      if (k === key || dead.includes(k) || !CREW[k]) continue;
      const c = CREW[k].colors;
      list.push(actor('ped_m', { ...c, shirt: 0x101012 }, yard.x - 1.5 - ci * 0.8, yard.z + 1.6 + (ci % 2) * 0.4, Math.PI * 1.15)); ci++;
    }
    return { key, g, coffin, actors: list, famA, col: W2, st: 'wait', t: 0, carriers: null };
  }
  function endFuneral(fin) {
    if (!F) return;
    if (F.mk) F.mk.remove();
    clearActors(F.actors); if (F.carriers) clearActors(F.carriers);
    root.remove(F.g); if (F.col) F.col.broken = true;
    st.fun[F.key].done = true; st.fun[F.key].went = !!fin; save();
    F = null;
  }
  function* funeralTalk() {
    const key = F.key, nm = CREW[key] ? CREW[key].name : key, fam = FAMILY[key] || { name: 'ANNESİ', role: '', lines: ['…'] };
    addWho('aile_' + key, fam.name, fam.role, '#c8c0b0');
    const dead = (story() && story().flags.crewDead) || [];
    const alive = ['serkan', 'mert', 'ozan', 'burak'].filter((k) => k !== key && !dead.includes(k));
    const crewL = alive[0] ? [[alive[0], { serkan: 'Geldin abi. İyi ettin. Omuz verecek adam lazım.', mert: 'Vuranları buldum doktor. Ama bugün değil. Bugün onun günü.', ozan: 'Abi… inanamıyorum hâlâ. Dün gülüyordu.', burak: '…' }[alive[0]]]] : [];
    yield* sayG([
      ['imam', 'Cemaat-i müslimin! Merhumu nasıl bilirdiniz?'],
      ['cemaat', 'İyi bilirdik!'],
      ['imam', 'Merhuma hakkınızı helal ediyor musunuz?'],
      ['cemaat', 'Helal olsun!'],
      ...crewL,
      ['aile_' + key, fam.lines[0]],
      ['deniz', `(${nm}… Son nefesini verirken yanındaydım. Elimden kayıp gitti.)`],
      ['aile_' + key, fam.lines[1]],
    ]);
    const k = yield* sayG([['deniz', 'Başınız sağ olsun.']], ['Tabuta omuz ver', 'Aileye başsağlığı dile, geri çekil', 'Kenarda dur, kimseyle konuşma']);
    if (k === 0) {
      G.repAdd && G.repAdd('street', 3); G.repAdd && G.repAdd('hosp', 1);
      F.st = 'carry'; F.t = 0;
      toast('CENAZE', `${nm}'in tabutunu omuzladın. Cemaat "Allahu ekber" diye arkanızdan yürüyor.`, 'good');
    } else if (k === 1) {
      G.repAdd && G.repAdd('street', 1);
      yield* sayG([['aile_' + key, 'Sağ ol evladım. Gelmen yeter.']]);
      F.st = 'leave'; F.t = 0;
    } else {
      toast('CENAZE', 'Avlunun köşesinde durdun. Kimse seninle konuşmadı; kimse de yanından ayrılmadı.', '');
      F.st = 'leave'; F.t = 0;
    }
  }
  function funeralTick(dt) {
    const s = story(); if (!s) return;
    const dead = (s.flags.crewDead || []).filter((k) => FAMILY[k]);
    const d = dayN(), h = hour();
    for (const k of dead) if (!st.fun[k]) { st.fun[k] = { day: d + 1, done: false }; save(); }
    if (!F) {
      const k = dead.find((k) => !st.fun[k].done && st.fun[k].day <= d);
      if (!k) return;
      const fd = st.fun[k];
      if (d > fd.day || (d === fd.day && h >= 15.5)) {   // kaçırıldı
        fd.done = true; fd.went = false; save();
        G.repAdd && G.repAdd('street', -2);
        toast('CENAZE', `${CREW[k].name}'in cenazesine gitmedin. Ekip bunu konuşuyor: "Abimiz bile gelmedi."`, 'bad');
        return;
      }
      if (h >= 8 && h < 15.5 && !fd.told) { fd.told = true; save(); toast('VEFAT', `${CREW[k].name} için bugün öğle namazını müteakip Kaynarca Camii'nde cenaze namazı kılınacak. (11:30–15:30)`, ''); }
      if (h >= 11.5 && h < 15.5) { F = buildFuneral(k); F.mk = mk(yard, '#d8d0b8', 'CENAZE'); }
      return;
    }
    F.t += dt;
    for (const a of F.actors) if (a.pos.distanceTo(G.camera.position) < 60) a.h.update(dt);
    const pp = P().pos, dist = Math.hypot(pp.x - yard.x, pp.z - yard.z);
    if (F.st === 'wait') {
      if (dist < 7 && !P().vehicle && !P().craft && !G.modal && !gen && !(G.missions && G.missions.active)) { F.st = 'talk'; gen = funeralTalk(); if (F.mk) { F.mk.remove(); F.mk = null; } }
      if (hour() >= 15.5 && dist > 50) endFuneral(false);
    } else if (F.st === 'carry') {
      // tabut omuzlarda: dört adam tabutun altına girer, kapıya doğru yürür
      if (!F.carriers) {
        F.carriers = [];
        for (const [sx, sz] of [[-0.45, -0.7], [0.45, -0.7], [-0.45, 0.7], [0.45, 0.7]]) F.carriers.push(actor('ped_m', { skin: pick(SKIN), shirt: pick(DARKS), pants: pick(DARKS), shoes: 0x0a0a0a, hair: 0x14100c }, yard.x + sx, yard.z + sz, 0, 'Walk'));
        F.coffinWorld = new V(yard.x, 0, yard.z);
      }
      const k = Math.min(1, F.t / 2.5);
      F.coffin.position.y = 1.03 + k * 0.6;
      // cemaatin yanından (+x) avlu kapısına doğru; tabut taşıma yönüne döner
      const sp = F.t > 2.5 ? 0.9 : 0;
      F.coffinWorld.x += sp * dt;
      const turn = Math.min(1, Math.max(0, (F.t - 2.5) / 1.5));
      F.coffin.position.x = F.coffinWorld.x - yard.x; F.coffin.rotation.y = turn * Math.PI / 2;
      F.carriers.forEach((a, i) => {
        const fx = i < 2 ? -0.7 : 0.7, sx = i % 2 ? 0.45 : -0.45;   // tabut boyunca öne/arkaya, iki yana
        const lx = turn > 0.5 ? fx : sx, lz = turn > 0.5 ? sx : fx;
        a.pos.set(F.coffinWorld.x + lx, 0, yard.z + lz); a.h.root.rotation.y = turn > 0.5 ? Math.PI / 2 : 0; a.h.play(sp ? 'Walk' : 'Idle', 0.2); a.h.update(dt);
      });
      if (F.t > 22 || (F.t > 6 && dist > 40)) { toast('CENAZE', `${CREW[F.key].name} Kaynarca Mezarlığı'na uğurlandı. Mekânı cennet olsun.`, ''); endFuneral(true); }
    } else if (F.st === 'leave') {
      if (F.t > 25 || dist > 45) endFuneral(true);
    }
  }

  /* ================= DÜĞÜN ================= */
  const WEDC = new V(-180, 0, 60);
  let Wd = null;   // { g, actors, couple, dancers, mk, st }
  function groomKey() {
    const s = story(); if (!s || !s.ended) return null;
    const dead = s.flags.crewDead || [];
    if (s.ended !== 'TEMİZ SAYFA') for (const k of ['ozan', 'burak', 'mert', 'serkan']) if (!dead.includes(k)) return k;
    if (s.flags.ardaSaved) return 'arda';
    return 'ece';
  }
  function nextSaturday(d) { const wd = ((d % 7) + 7) % 7; return d + ((5 - wd + 7) % 7 || 0); }
  function invite() {
    const gk = groomKey(); if (!gk) return;
    const d = dayN(), sat = nextSaturday(d + 1);
    const gr = GROOMS[gk], gname = gk === 'ece' ? 'HEMŞİRE ECE & ' + gr.groom.toLocaleUpperCase('tr') : ((CREW[gk] && CREW[gk].name.split(' ').pop()) || (gk === 'arda' ? 'ARDA' : gk)) + ' & ' + gr.bride.toLocaleUpperCase('tr');
    st.wed = { key: gk, day: sat, done: false, names: gname }; save();
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:72;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);cursor:pointer';
    el.innerHTML = `<div style="width:min(440px,88vw);padding:34px 30px;background:linear-gradient(160deg,#fbf6ea,#efe4cc);border:2px solid #b8955a;border-radius:6px;box-shadow:0 30px 80px #000c;text-align:center;font-family:Georgia,serif;color:#3a2a18">
      <div style="font-size:13px;letter-spacing:.3em;color:#8a6a3a">DÜĞÜNÜMÜZE DAVETLİSİNİZ</div>
      <div style="font-size:34px;margin:18px 0 6px;font-style:italic">${gname}</div>
      <div style="width:60%;margin:12px auto;border-top:1px solid #b8955a"></div>
      <div style="font-size:16px;line-height:1.6">Mutluluğumuzu paylaşmanızdan onur duyarız.<br><b>${DAYS[((sat % 7) + 7) % 7]}</b> akşamı · 19:30<br>Pendik Millet Bahçesi</div>
      <div style="margin-top:16px;font-size:12px;color:#8a6a3a">Not: Takı töreni ve halay olacaktır. Doktor abimiz gelmezse düğün olmaz.</div>
      <div style="margin-top:18px;font:12px Arial;color:#9a8a70">(kapatmak için tıkla)</div></div>`;
    document.body.appendChild(el); G.modal = true;
    const close = () => { el.remove(); G.modal = false; removeEventListener('keydown', close); };
    el.addEventListener('click', close); setTimeout(() => addEventListener('keydown', close), 400);
    G.audio.pickup && G.audio.pickup();
  }
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd890, toneMapped: false });
  function buildWedding() {
    const g = new THREE.Group(); g.position.copy(WEDC); root.add(g);
    const add = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const pole = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.5, roughness: 0.4 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.85 }), chairM = new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.6 });
    const cols = [];
    // ışık zinciri: 8 direk çevresinde, aralarında sarkık ampul dizisi
    const posts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = Math.sin(a) * 13, z = Math.cos(a) * 11; posts.push([x, z]); add(new THREE.CylinderGeometry(0.06, 0.08, 4.5, 8), pole, x, 2.25, z); }
    const bulbGeo = new THREE.SphereGeometry(0.07, 8, 6), nb = 8 * 14, bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, nb); let bi = 0; const M4 = new THREE.Matrix4();
    for (let i = 0; i < 8; i++) { const [x0, z0] = posts[i], [x1, z1] = posts[(i + 3) % 8]; for (let k = 0; k < 14; k++) { const t = (k + 0.5) / 14, sag = Math.sin(t * Math.PI) * 1.2; M4.makeTranslation(x0 + (x1 - x0) * t, 4.4 - sag, z0 + (z1 - z0) * t); bulbs.setMatrixAt(bi++, M4); } }
    g.add(bulbs);
    const glow = new THREE.PointLight(0xffc880, 0, 34, 2); glow.position.set(0, 4, 0); g.add(glow); g.userData.glow = glow;
    // masalar: beyaz örtülü yuvarlak masalar + sandalyeler (halay pisti ortada boş)
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, x = Math.sin(a) * 9.5, z = Math.cos(a) * 8;
      if (z < -5 && Math.abs(x) < 4) continue;   // sahne önü boş
      add(new THREE.CylinderGeometry(0.75, 0.75, 0.75, 18), white, x, 0.375, z);
      for (let c = 0; c < 6; c++) { const ca = c / 6 * Math.PI * 2, cx = x + Math.sin(ca) * 1.15, cz = z + Math.cos(ca) * 1.15; add(new THREE.BoxGeometry(0.42, 0.45, 0.42), chairM, cx, 0.225, cz, ca); add(new THREE.BoxGeometry(0.42, 0.5, 0.05), chairM, cx + Math.sin(ca) * 0.2, 0.7, cz + Math.cos(ca) * 0.2, ca); }
      cols.push(W.addBox(WEDC.x + x - 0.8, WEDC.x + x + 0.8, WEDC.z + z - 0.8, WEDC.z + z + 0.8, 0.8, 0, 'prop'));
    }
    // sahne: gelin-damat masası (kuzeyde, -z)
    add(new THREE.BoxGeometry(6, 0.35, 3), new THREE.MeshStandardMaterial({ color: 0x6a1a2a, roughness: 0.7 }), 0, 0.175, -8.5);
    add(new THREE.BoxGeometry(2.2, 0.8, 0.8), white, 0, 0.75, -9.2);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.09, 8, 28, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf0e0e8, roughness: 0.8 })); arch.position.set(0, 0.35, -9.8); g.add(arch);
    for (let i = 0; i < 18; i++) { const a = i / 17 * Math.PI, fl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: i % 3 ? 0xf4f0f4 : 0xd84a6a })); fl.position.set(Math.cos(a) * 2.2, 0.35 + Math.sin(a) * 2.2, -9.8); g.add(fl); }
    cols.push(W.addBox(WEDC.x - 3, WEDC.x + 3, WEDC.z - 10, WEDC.z - 7, 0.4, 0, 'prop'));
    const list = [];
    // gelin-damat
    const gk = st.wed.key;
    const groomCol = gk === 'ece' ? { skin: 0xd8b090, shirt: 0x101014, pants: 0x101014, shoes: 0x050505, hair: 0x1a1410 } : { ...((CREW[gk] && CREW[gk].colors) || { skin: 0xe0b896, hair: 0x3a2414 }), shirt: 0x101014, pants: 0x101014, shoes: 0x050505 };
    const brideCol = gk === 'ece' ? { skin: 0xe8c8a8, shirt: 0xfbfbf8, pants: 0xfbfbf8, shoes: 0xf0f0f0, hair: 0x3a2a1a } : { skin: 0xe8c8a8, shirt: 0xfbfbf8, pants: 0xfbfbf8, shoes: 0xf0f0f0, hair: 0x2a1a10 };
    const groom = actor('ped_m', groomCol, WEDC.x - 0.45, WEDC.z - 8.3, 0), bride = actor('ped_f', brideCol, WEDC.x + 0.45, WEDC.z - 8.3, 0);
    groom.h.root.position.y = bride.h.root.position.y = 0.35;
    // duvak
    const veil = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); let hb = null; bride.h.root.traverse((o) => { if (!hb && o.isBone && /head/i.test(o.name)) hb = o; });
    if (hb) { veil.position.set(0, -0.15, -0.05); veil.scale.setScalar(1 / (bride.h.root.scale.x || 1)); hb.add(veil); }
    list.push(groom, bride);
    // davulcu + zurnacı
    for (const sx of [-4.5, -3.6]) list.push(actor('ped_m', { skin: pick(SKIN), shirt: 0xb02a2a, pants: 0x1a1a1a, shoes: 0x0a0a0a, hair: 0x14100c }, WEDC.x + sx, WEDC.z - 6.2, 0.4));
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.3, 18), new THREE.MeshStandardMaterial({ color: 0xc8a070 })); drum.rotation.z = Math.PI / 2; drum.position.set(-4.5, 1.05, -5.9); g.add(drum);
    // misafirler masalarda
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.55, x = Math.sin(a) * 10.7, z = Math.cos(a) * 9.2; if (z < -5 && Math.abs(x) < 4) continue; list.push(actor(R() < 0.5 ? 'ped_m' : 'ped_f', { skin: pick(SKIN), shirt: pick([0x7a1a3a, 0x1a3a7a, 0x3a5a3a, 0x8a6a2a, 0x2a2a2a, 0x5a2a6a]), pants: pick(DARKS), shoes: 0x111111, hair: pick([0x14100c, 0x3a2414, 0x8a8278]) }, WEDC.x + x, WEDC.z + z, Math.atan2(-x, -z))); }
    // halay halkası
    const dancers = [];
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; dancers.push({ a: actor(i % 2 ? 'ped_f' : 'ped_m', { skin: pick(SKIN), shirt: pick([0x9a1a2a, 0x1a4a9a, 0x2a6a3a, 0xc88a2a, 0xe8e8e8, 0x6a2a7a]), pants: pick(DARKS), shoes: 0x111111, hair: pick([0x14100c, 0x3a2414]) }, WEDC.x, WEDC.z, 0, 'Walk'), ang: a }); }
    list.push(...dancers.map((d) => d.a));
    return { g, actors: list, dancers, groom, bride, cols, st: 'wait', t: 0, mus: 0, halay: 0, takı: false };
  }
  function endWedding() {
    if (!Wd) return; if (Wd.mk) Wd.mk.remove();
    clearActors(Wd.actors); root.remove(Wd.g); for (const c of Wd.cols) c.broken = true;
    if (Wd.pr) { const it = items(); const i = it ? it.indexOf(Wd.pr) : -1; if (i >= 0) it.splice(i, 1); }
    if (G.cine && Wd.halay > 0) G.cine = false;
    st.wed.done = true; save(); if (Wd.wl) Wd.wl.set(0); Wd = null;
  }
  function* weddingTalk() {
    const gk = st.wed.key, gr = GROOMS[gk];
    const who = gk === 'ece' ? 'ece' : gk;
    const k = yield* sayG([[who, gr.line], ['deniz', 'Allah bir yastıkta kocatsın. Bu güne kadar gelebildik ya, gerisi kolay.']],
      ['Takı tak: çeyrek altın (₺5.000)', 'Zarf ver (₺1.000)', 'Sadece tebrik et']);
    if (k === 0 && (G.money || 0) >= 5000) { G.money -= 5000; G.audio.money && G.audio.money(); G.repAdd && G.repAdd('street', 3); toast('TAKI', '"Doktor abimiz bir çeyrek altın takıyor!" Sunucu mikrofona bağırdı, salon alkışladı.', 'good'); }
    else if (k <= 1 && (G.money || 0) >= 1000) { G.money -= 1000; G.audio.money && G.audio.money(); G.repAdd && G.repAdd('street', 1); toast('ZARF', 'Zarfı damadın cebine sıkıştırdın. "Abi gerek yoktu!"', 'good'); }
    else toast('TEBRİK', 'Sarıldınız. Gözleri doldu.', 'good');
    Wd.talked = true;
  }
  function weddingTick(dt) {
    const s = story(); if (!s) return;
    if (!st.wed && s.ended && !G.modal && !G.inHospital && !G.cine && hour() >= 9 && hour() < 21 && (st.endDay == null ? (st.endDay = dayN(), save(), false) : dayN() > st.endDay)) invite();
    if (!st.wed || st.wed.done) return;
    const d = dayN(), h = hour();
    if (!Wd) {
      if (d > st.wed.day || (d === st.wed.day && h >= 23.5)) { st.wed.done = true; save(); toast('DÜĞÜN', 'Düğünü kaçırdın. Ertesi gün telefona bir fotoğraf geldi: halay, gelin, damat… ve boş bir sandalye.', 'bad'); return; }
      if (d === st.wed.day && h >= 19.5 && h < 23.5) {
        Wd = buildWedding(); Wd.mk = mk(WEDC, '#ffd890', 'DÜĞÜN');
        Wd.pr = { pos: new V(1e6, 0, 1e6), r: 3, obj: new THREE.Object3D(), vis: true, prompt: () => (Wd && !P().vehicle ? (Wd.halay > 0 ? null : '<b>E</b> Halaya katıl') : null), act: () => { if (Wd && Wd.halay <= 0) { Wd.halay = 18; G.cine = true; toast('HALAY', 'Mendili kaptın, halay başı sensin! (18 sn)', 'good'); } } };
        const it = items(); if (it) it.push(Wd.pr);
        toast('DÜĞÜN', `${st.wed.names} düğünü başladı! Pendik Millet Bahçesi'nde davul-zurna çalıyor.`, 'good');
      }
      return;
    }
    Wd.t += dt;
    const pp = P().pos, dist = Math.hypot(pp.x - WEDC.x, pp.z - WEDC.z), cam = G.camera.position;
    const near = WEDC.distanceTo(cam) < 90;
    // gece ışığı
    Wd.g.userData.glow.intensity = near ? 18 : 0;
    // müzik
    if (near && (Wd.mus -= dt) <= 0) { Wd.mus = 2.56; G.surprises && G.surprises.snd && G.surprises.snd.zurna(WEDC); }
    // kalabalık uğultusu + gece havai fişek
    if (G.audio.loopSample) { Wd.wl = Wd.wl || G.audio.loopSample('walla_crowd', 70); Wd.wl.set(0.32, WEDC); }
    if (near && G.audio.sample && h >= 21 && (Wd.fw = (Wd.fw == null ? 8 : Wd.fw) - dt) <= 0) { Wd.fw = 25 + Math.random() * 30; G.audio.sample('fireworks', WEDC, 0.9, 1, 260); }
    // halay: halka yavaşça döner, omuz omuza, hafif zıplama
    const ringR = 4.2, w = 0.16;
    Wd.dancers.forEach((dn, i) => {
      dn.ang += w * dt; const a = dn.ang, x = WEDC.x + Math.sin(a) * ringR, z = WEDC.z + 1.5 + Math.cos(a) * ringR;
      dn.a.pos.set(x, Math.abs(Math.sin(Wd.t * 6.3 + i)) * 0.05, z); dn.a.h.root.rotation.y = a + Math.PI / 2;
      if (near) { dn.a.h.play('Walk', 0.2); dn.a.h.update(dt * 0.55); }
    });
    for (const a of Wd.actors) if (!Wd.dancers.some((d) => d.a === a) && near && a.pos.distanceTo(cam) < 50) a.h.update(dt);
    // oyuncu halayda: halkanın başına girer
    if (Wd.halay > 0) {
      Wd.halay -= dt; const lead = Wd.dancers[0], a = lead.ang + 0.55, x = WEDC.x + Math.sin(a) * ringR, z = WEDC.z + 1.5 + Math.cos(a) * ringR;
      P().pos.set(x, 0, z); P().yaw = a + Math.PI / 2; P().h && P().h.play && P().h.play('Walk', 0.2); P().h && P().h.update && P().h.update(dt * 0.55);
      if (Wd.halay <= 0) { G.cine = false; P().hp = Math.min(100, P().hp + 30); G.repAdd && G.repAdd('street', 2); toast('HALAY', 'Halayı bitirdin, ter içindesin. Bütün masalar ayakta alkışlıyor. +30 can', 'good'); Wd.danced = true; }
    }
    // gelin-damatla konuşma istemi: halay alanının ortasından
    Wd.pr.pos.set(WEDC.x, 0, WEDC.z + 1.5);
    if (!Wd.talked && !gen && !G.modal && !P().vehicle && Math.hypot(pp.x - WEDC.x, pp.z - (WEDC.z - 7.6)) < 3.2) gen = weddingTalk();
    if (Wd.st === 'wait' && dist < 20 && !Wd.greeted) { Wd.greeted = true; toast('DÜĞÜN', 'Gelin-damat masasına git (sahne), sonra halay pistinde E ile halaya katıl.', 'good'); }
    if (hour() >= 23.5 && dist > 40) endWedding();
  }

  return {
    state: st, get funeral() { return F; }, get wedding() { return Wd; }, yard, _invite: invite,
    update(dt) {
      runGen();
      if (G.inHospital && !F && !Wd) return;
      try { funeralTick(dt); } catch (e) { console.warn('cenaze', e); }
      try { weddingTick(dt); } catch (e) { console.warn('düğün', e); }
    },
  };
}
