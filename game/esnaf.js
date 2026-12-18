// SEYYAR — sokak ekonomisi
//  · Esnaf rutini: her dükkânın/tezgâhın açılış-kapanış saati var; kapanınca kepenk iner (girilmez), sabah kalkar.
//    Nöbetçi eczane gece de açık. Öğlen ve akşam üstü sokaklar kalabalık, gece tenha.
//  · Yeni esnaf: berber (görünüş değişir → düşük aranmada polis zor tanır), terzi (kanlı kıyafeti değiştir),
//    oto tamirci (yakındaki aracını onarır), kokoreççi (akşam tezgâhı).
//  · Haraç: Kartal'ın adamları gün içinde bir esnafa dadanır. Esnafı korursan (adamlarla çatış) indirim ve minnet;
//    haracı sen toplarsan para gelir ama o esnaf sana bir daha satmaz. Karışmazsan esnaf öder.
//  · Mahalle muayenehanesi: boş bir dükkânı kirala; mahalleli tansiyon ölçtürmeye gelir. İlk kontrol ücretsiz.
//    "Mahalle sağlığı" istatistiği; doğru tavsiye arttırır, yanlış düşürür; günlük küçük gelir.
//  · Salı pazarı yalnız salı günleri kurulur; kalabalıkta yankesici dolaşır: cüzdanı kapar kaçar, yakalarsan geri alırsın.
// Kayıt: localStorage 'pendik2077.esnaf'.
import * as THREE from 'three';
import { GunRig } from './weapons.js';
import { humanModel } from './assets.js';

const KEY = 'pendik2077.esnaf';
const V = THREE.Vector3, R = Math.random;
const DAYS = ['PAZARTESİ', 'SALI', 'ÇARŞAMBA', 'PERŞEMBE', 'CUMA', 'CUMARTESİ', 'PAZAR'];
const HOURS = { eczane: [8.5, 19], doner: [10, 23.5], nalbur: [9, 19], kahve: [6.5, 24], zirh: [10, 19], simit: [6.5, 14], cay: [7, 23], midye: [16, 2], berber: [9, 21], terzi: [9, 19], tamirci: [8, 20], kokorec: [19, 3] };
const NAMES = { berber: 'BERBER', terzi: 'TERZİ', tamirci: 'OTO TAMİR', kokorec: 'KOKOREÇÇİ', simit: 'SİMİTÇİ', cay: 'ÇAY OCAĞI', midye: 'MİDYECİ' };
const DARK = { skin: 0xc89a78, shirt: 0x121214, pants: 0x18181c, shoes: 0x0a0a0a, hair: 0x0c0a08 };
const fmtH = (h) => { const hh = Math.floor(h) % 24, mm = Math.round((h - Math.floor(h)) * 60); return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; };
const TL = (n) => '₺' + Math.round(n).toLocaleString('tr-TR');

function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const shutterTex = tex(128, 128, (g, w, h) => {
  g.fillStyle = '#8d9196'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 8) { g.fillStyle = '#a4a8ac'; g.fillRect(0, y, w, 3); g.fillStyle = '#6f7378'; g.fillRect(0, y + 6, w, 2); }
  g.fillStyle = 'rgba(60,40,30,0.25)'; for (let i = 0; i < 30; i++) g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 2 + Math.random() * 12);
});
shutterTex.wrapS = shutterTex.wrapT = THREE.RepeatWrapping;
const signTex = (text, bg, fg, sub = '') => tex(512, 128, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${sub ? 46 : 54}px Arial`; g.fillText(text, w / 2, sub ? 50 : h / 2);
  if (sub) { g.font = '26px Arial'; g.fillText(sub, w / 2, 98); }
});
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.05, ...o });

export function createEsnaf(G, scene) {
  const W = G.world, root = new THREE.Group(); root.name = 'esnaf'; scene.add(root);
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
  st.harac = st.harac || {}; st.clinic = st.clinic || { rented: false, health: 20, seen: 0, payDay: -1 }; st.harac_day = st.harac_day ?? -1;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const hour = () => ((23 * 60 + (G.clock || 0)) % 1440) / 60;
  const dayN = () => Math.floor(((G.clock || 0) + 23 * 60) / 1440);
  const weekday = () => ((dayN() % 7) + 7) % 7;
  const isOpen = (kind, h = hour()) => { const [a, b] = HOURS[kind] || [0, 24]; return a < b ? h >= a && h < b : h >= a || h < b; };
  const P = () => G.player, ppos = () => (P().vehicle ? P().vehicle.pos : P().pos);
  const toast = (a, b, k = '') => G.hud && G.hud.toast && G.hud.toast(a, b, k);
  const items = () => (G.surprises && G.surprises.items) || null;
  const mk = (pos, color, label) => { const m = { pos, color, label, mat: { uniforms: { uT: { value: 0 } } }, chev: new THREE.Object3D(), remove() { const i = G.markers.indexOf(m); if (i >= 0) G.markers.splice(i, 1); } }; G.markers.push(m); return m; };

  // ---------------- tüm esnaf kaydı ----------------
  const E = [];   // { id, kind, name, pos (ön nokta), shop?, tr?, kiosk? }
  // 1) dünya dükkânları (girilebilir): kepenk + çarpışma
  const shopList = (G.shops && G.shops.list) || [];
  const hosp = new V(0, 0, -40);
  let nobetci = null, nbD = 1e9;
  shopList.forEach((s) => { if (s.kind === 'eczane') { const d = Math.hypot((s.x0 + s.x1) / 2 - hosp.x, s.z1 - hosp.z); if (d < nbD) { nbD = d; nobetci = s; } } });
  shopList.forEach((s, i) => {
    const w = s.x1 - s.x0, hgt = 3.3, cx = (s.x0 + s.x1) / 2;
    const geo = new THREE.PlaneGeometry(w + 0.2, hgt).translate(0, -hgt / 2, 0);
    const mat = new THREE.MeshStandardMaterial({ map: shutterTex.clone(), roughness: 0.55, metalness: 0.55, side: THREE.DoubleSide });
    mat.map.needsUpdate = true; mat.map.repeat.set(w / 3, hgt / 3);
    const sh = new THREE.Mesh(geo, mat); sh.position.set(cx, hgt + 0.05, s.z1 + 0.08); sh.scale.y = 0.001; sh.visible = false; sh.receiveShadow = true; root.add(sh);
    const col = W.addBox(s.x0 - 0.1, s.x1 + 0.1, s.z1 - 0.02, s.z1 + 0.25, hgt, 0, 'shutter'); col.broken = true;
    const e = { id: 'shop' + i, kind: s.kind, name: s.T ? s.T.name : s.kind, pos: new V(cx, 0, s.z1 + 1.4), shop: s, sh, col, k: 0 };
    if (s === nobetci) {
      e.nobet = true;
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: signTex('NÖBETÇİ ECZANE', '#c0141f', '#ffffff'), toneMapped: false }));
      sg.position.set(cx, hgt + 0.55, s.z1 + 0.12); root.add(sg);
    }
    E.push(e);
  });
  // 2) sokak tezgâhları (simit / çay / midye): yalnız saat kapısı
  const trShops = (G.tr && G.tr.shops) || [];
  trShops.forEach((s, i) => E.push({ id: 'tr' + i, kind: s.kind, name: NAMES[s.kind] || s.kind, pos: new V(s.x, 0, s.z), tr: s }));

  // 3) yeni esnaf: kaldırım üstü küçük dükkân / tezgâh
  const cands = (G.surprises && G.surprises.cands) || [];
  const used = [];
  let seed = 9173; const SR = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pickSpot = (kind, n, near = null) => {
    const out = [], pool = cands.filter((c) => !c.used && Math.abs(c.x) < 1100).map((c) => [c, near ? Math.hypot(c.x - near.x, c.z - near.z) + SR() * 40 : SR()]).sort((a, b) => a[1] - b[1]).map((a) => a[0]);
    for (const c of pool) {
      if (out.length >= n) break;
      if (used.some((u) => Math.hypot(u.x - c.x, u.z - c.z) < 45)) continue;
      if (used.some((u) => u.kind === kind && Math.hypot(u.x - c.x, u.z - c.z) < 200)) continue;
      const pr = new V(c.x, 0, c.z); if (W.collideCircle(pr, 1.7, 0, 1.8)) continue;
      c.used = true; used.push({ x: c.x, z: c.z, kind }); out.push(c);
    }
    return out;
  };
  const local = (c, lx, lz) => new V(c.x + c.nx * lz + c.nz * lx, 0, c.z + c.nz * lz - c.nx * lx);
  function kiosk(c, kind, label, bg) {
    const g = new THREE.Group(); g.position.set(c.x, 0, c.z); g.rotation.y = c.ry; root.add(g);
    const body = new THREE.Group(); g.add(body); g.userData.body = body;
    const wall = M(0xd8d0c0), frame = M(0x3a3d42, { metalness: 0.5, roughness: 0.4 });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; body.add(o); return o; };
    if (kind === 'kokorec') {
      // seyyar tezgâh: tekerlekli araba + ızgara + tente; kapalıyken kaldırılır
      add(new THREE.BoxGeometry(1.8, 0.9, 0.9), M(0xb8bcc0, { metalness: 0.6, roughness: 0.35 }), 0, 0.75, 0);
      add(new THREE.BoxGeometry(1.5, 0.12, 0.6), M(0x2a2a2a, { metalness: 0.7 }), 0, 1.27, 0);
      for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 8).rotateZ(Math.PI / 2), M(0x8a4a2a, { roughness: 0.9 }), 0, 1.4, -0.18 + i * 0.18);
      for (const sx of [-0.7, 0.7]) add(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 14).rotateX(Math.PI / 2), M(0x222222), sx, 0.25, 0.48);
      add(new THREE.BoxGeometry(2.1, 0.05, 1.3), M(0xc8302a), 0, 2.25, 0);
      for (const sx of [-0.95, 0.95]) add(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), frame, sx, 1.75, 0.55);
      const sg = add(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: signTex(label, bg, '#ffffff'), toneMapped: false }), 0, 2.0, 0.66);
      sg.castShadow = false;
    } else {
      add(new THREE.BoxGeometry(2.8, 2.7, 0.15), wall, 0, 1.35, -0.85);
      for (const sx of [-1.33, 1.33]) add(new THREE.BoxGeometry(0.15, 2.7, 1.8), wall, sx, 1.35, 0);
      add(new THREE.BoxGeometry(2.8, 0.15, 1.8), wall, 0, 2.72, 0);
      add(new THREE.BoxGeometry(2.6, 0.02, 1.7), M(0x6a5a48), 0, 0.02, 0);
      const sg = add(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshBasicMaterial({ map: signTex(label, bg, '#ffffff'), toneMapped: false }), 0, 2.45, 0.92);
      sg.castShadow = false;
      if (kind === 'berber') {
        add(new THREE.BoxGeometry(0.6, 0.5, 0.6), M(0x7a1a1a), 0, 0.5, -0.2); add(new THREE.BoxGeometry(0.6, 0.6, 0.1), M(0x7a1a1a), 0, 0.95, -0.48);
        add(new THREE.PlaneGeometry(1.4, 0.9), M(0xcfe3ee, { metalness: 0.9, roughness: 0.05 }), 0, 1.6, -0.76);
        const pole = add(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 12), new THREE.MeshStandardMaterial({ map: tex(64, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#c8102a', '#f4f4f4', '#1d4f91', '#f4f4f4'][i % 4]; x.save(); x.translate(0, i * 8); x.transform(1, 0.5, 0, 1, 0, 0); x.fillRect(-20, 0, 120, 8); x.restore(); } }) }), 1.5, 2.0, 0.85);
        g.userData.spin = pole;
      } else if (kind === 'terzi') {
        add(new THREE.CylinderGeometry(0.18, 0.22, 0.9, 10), M(0xe8dcc8), 0.6, 1.25, -0.3); add(new THREE.SphereGeometry(0.12, 10, 8), M(0xe8dcc8), 0.6, 1.8, -0.3);
        add(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), frame, 0.6, 0.4, -0.3);
        add(new THREE.BoxGeometry(1.1, 0.75, 0.6), M(0x6a4a30), -0.55, 0.38, -0.35); add(new THREE.BoxGeometry(0.3, 0.25, 0.2), M(0x222222), -0.55, 0.88, -0.35);
      } else if (kind === 'tamirci') {
        for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.3, 0.12, 8, 16).rotateX(Math.PI / 2), M(0x151515, { roughness: 0.9 }), -0.8, 0.12 + i * 0.24, -0.3);
        add(new THREE.BoxGeometry(0.7, 0.4, 0.4), M(0xc0302a, { metalness: 0.4 }), 0.6, 0.2, -0.4); add(new THREE.BoxGeometry(1.2, 0.03, 0.6), M(0x555555, { metalness: 0.6 }), 0.5, 1.4, -0.7);
      } else if (kind === 'muayene') {
        add(new THREE.BoxGeometry(1.0, 0.75, 0.55), M(0xf2f2f2), -0.6, 0.38, -0.45); add(new THREE.BoxGeometry(0.55, 0.45, 0.5), M(0x2f6f8a), 0.6, 0.45, -0.2);
        add(new THREE.BoxGeometry(0.3, 0.2, 0.2), M(0x2a2a2a), -0.6, 0.86, -0.45);
      }
      // kepenk (önde, yukarıdan iner)
      const shm = new THREE.MeshStandardMaterial({ map: shutterTex.clone(), roughness: 0.55, metalness: 0.55, side: THREE.DoubleSide }); shm.map.needsUpdate = true;
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.66, 2.5).translate(0, -1.25, 0), shm); sh.position.set(0, 2.62, 0.9); sh.scale.y = 0.001; sh.visible = false; body.add(sh);
      g.userData.sh = sh;
    }
    // çarpışma (dünya eksenli kaba kutu)
    const along = Math.abs(c.ax) > Math.abs(c.az), hw = (along ? 2.9 : 1.9) / 2, hd = (along ? 1.9 : 2.9) / 2;
    W.addBox(c.x - hw, c.x + hw, c.z - hd, c.z + hd, 2.8, 0, 'prop');
    return g;
  }
  const SKIN = [0xd8b090, 0xc89a78, 0xe0c0a0, 0xb08060];
  const NEW = [['berber', 3, 'BERBER · MAKAS', '#1d4f91'], ['terzi', 2, 'TERZİ · TADİLAT', '#5a3a6a'], ['tamirci', 3, 'OTO TAMİR · LASTİK', '#2a2a2a'], ['kokorec', 3, 'KOKOREÇ', '#a8241c']];
  for (const [kind, n, label, bg] of NEW) {
    for (const c of pickSpot(kind, n)) {
      const g = kiosk(c, kind, label, bg);
      const front = local(c, 0, 1.4);
      let fig = null;
      if (humanModel) { fig = humanModel('ped', { skin: SKIN[(R() * 4) | 0], shirt: kind === 'kokorec' ? 0xf2f2f2 : kind === 'berber' ? 0xe8e8e8 : 0x3a4250, pants: 0x22242a, shoes: 0x111111, hair: 0x14100c });
        const fp = local(c, kind === 'kokorec' ? 0 : 0.3, kind === 'kokorec' ? -0.75 : 0.25); fig.root.position.copy(fp); fig.root.rotation.y = c.ry; root.add(fig.root); fig.play('Idle', 0); }
      const e = { id: kind + '_' + Math.round(c.x) + '_' + Math.round(c.z), kind, name: NAMES[kind], pos: front, kiosk: g, fig, c, k: 0 };
      E.push(e);
      const it = items(); if (it) it.push({ obj: g, pos: front, r: 2.3, vis: true, prompt: () => promptFor(e), act: () => actFor(e) });
    }
  }

  // ---------------- haraç durumu ----------------
  const hState = (e) => st.harac[e.id];
  const refusesE = (e) => hState(e) === 'zorba';
  const discount = (e) => (hState(e) === 'korundu' ? 0.7 : 1);
  if (G.after) {
    const pr = G.after.price.bind(G.after), rf = G.after.refuses.bind(G.after);
    const byShop = (s) => E.find((e) => e.shop === s);
    G.after.price = (s) => { const e = byShop(s); return Math.round(pr(s) * (e ? discount(e) : 1)); };
    G.after.refuses = (s) => { const e = byShop(s); return (e && (refusesE(e) || !isOpenE(e))) || rf(s); };
  }
  const isOpenE = (e) => e.nobet || isOpen(e.kind);

  // ---------------- servisler ----------------
  const SHIRTS = [0x2a3f5f, 0x5a1f1f, 0x2f4a2f, 0x3a3a3a, 0x6a5a40, 0x1a1a1a, 0x8a8f96];
  function pay(n) { if ((G.money || 0) < n) { toast('PARA YOK', 'Cebinde yeterli para yok doktor.', 'bad'); G.audio.fail && G.audio.fail(); return false; } G.money -= n; G.audio.money && G.audio.money(); return true; }
  const nearVeh = () => { let b = null, bd = 12; for (const v of G.vehicles) { if (v.kind === 'police' || v.kind === 'ambulance' || v.hp <= -50) continue; const d = v.pos.distanceTo(P().pos); if (d < bd && (v.driver === 'player' || !v.driver || v === G.lastCar || v.playerOwned)) { bd = d; b = v; } } return b; };
  function promptFor(e) {
    if (P().vehicle) return null;
    if (!isOpenE(e)) return `<b>${e.name}</b> kapalı · açılış ${fmtH(HOURS[e.kind][0])}`;
    if (refusesE(e)) return `<b>${e.name}</b> yüzüne bakmıyor: "Sana satacak malım yok."`;
    const d = discount(e), t = d < 1 ? ' <span style="color:#3bff7a">(minnet indirimi)</span>' : '';
    if (e.kind === 'berber') return `<b>E</b> Saç-sakal tıraşı · ${TL(80 * d)}${t}`;
    if (e.kind === 'terzi') return `<b>E</b> Kıyafet değiştir (kanlı gömlek gider) · ${TL(150 * d)}${t}`;
    if (e.kind === 'kokorec') return `<b>E</b> Yarım ekmek kokoreç · ${TL(90 * d)}${t}`;
    if (e.kind === 'tamirci') { const v = nearVeh(); if (!v) return `<b>${e.name}</b>: "Arabayı getir abi, bakalım."`; const c = repairCost(v); return c <= 0 ? `<b>${e.name}</b>: "Araba tertemiz abi, bir şeyi yok."` : `<b>E</b> Aracı onart · ${TL(c * d)}${t}`; }
    return null;
  }
  const repairCost = (v) => { const mx = v.spec.hp || 100, dmg = Math.max(0, mx - Math.max(0, v.hp)) / mx + ((v.stage || 0) > 0 ? 0.2 : 0); return dmg < 0.02 ? 0 : Math.round(150 + dmg * 1400); };
  function actFor(e) {
    if (P().vehicle || !isOpenE(e) || refusesE(e)) return;
    const d = discount(e);
    if (e.kind === 'berber') {
      if (!pay(80 * d)) return; G.audio.barber && G.audio.barber(e.pos);
      if (G.wanted > 0 && G.wanted <= 2) { G.wanted = Math.max(0, G.wanted - 1); toast('BERBER', '"Sakalı da aldık, kimse tanımaz seni abi." Görünüşün değişti: aranma seviyen düştü.', 'good'); }
      else { P().hp = Math.min(100, P().hp + 6); toast('BERBER', '"Sıhhatler olsun!" Kolonyayı da sıktı. Kendine geldin.', 'good'); }
    } else if (e.kind === 'terzi') {
      if (!pay(150 * d)) return;
      const c = SHIRTS[(R() * SHIRTS.length) | 0]; let n = 0;
      P().root.traverse((o) => { if (o.isMesh && o.material && /shirt|gomlek|top|torso|cloth/i.test((o.material.name || '') + (o.name || ''))) { o.material = o.material.clone(); o.material.color.setHex(c); n++; } });
      if (G.wanted > 0 && G.wanted <= 1) G.wanted = 0;
      toast('TERZİ', n ? '"Bunu giy, kanlı olanı ben yakarım." Kıyafetin değişti.' : '"Ceketini temizledim, iz kalmadı." Kıyafetin temizlendi.', 'good');
    } else if (e.kind === 'kokorec') {
      if (!pay(90 * d)) return; P().hp = Math.min(100, P().hp + 35); toast('KOKOREÇ', '"Bol kekikli, acılı!" +35 can', 'good');
    } else if (e.kind === 'tamirci') {
      const v = nearVeh(); if (!v) return; const c = Math.round(repairCost(v) * d); if (c <= 0) return; if (!pay(c)) return;
      if (v.repair) v.repair(); else v.hp = v.spec.hp; if (G.audio.metal) { G.audio.metal(v.pos, 0.6); setTimeout(() => G.audio.metal(v.pos, 0.5), 700); }
      toast('OTO TAMİR', `"Kaporta, far, motor… Hepsini yaptık usta." Araç onarıldı · ${TL(c)}`, 'good');
    }
  }

  // sokak tezgâhları ve dükkânlar için saat kapısı: turkiye/hills etkileşiminin önüne geçer
  if (G.tr && G.tr.interact) {
    const o = G.tr.interact.bind(G.tr);
    G.tr.interact = (pos, press) => {
      for (const e of E) if (e.tr && Math.hypot(pos.x - e.pos.x, pos.z - e.pos.z) < e.tr.r) {
        if (!isOpenE(e)) return `<b>${e.name}</b> tezgâhı toplamış · ${fmtH(HOURS[e.kind][0])}'de gelir`;
        if (refusesE(e)) return `<b>${e.name}</b>: "Sana simit bile yok. Git başımdan."`;
        break;
      }
      for (const e of E) if (e.shop && !isOpenE(e) && Math.hypot(pos.x - e.pos.x, pos.z - e.pos.z) < 2.6) return `<b>${e.name}</b> kapalı · kepenk iniyor/indi · açılış ${fmtH(HOURS[e.kind][0])}`;
      return o(pos, press);
    };
  }

  // ---------------- haraç turu ----------------
  let H = null;   // { e, men:[], mk, t, stage }
  const KARTAL_C = { skin: 0xd0a080, shirt: 0x0d0d0f, pants: 0x0d0d0f, shoes: 0x050505, hair: 0x0a0806 };
  function haracStart() {
    const pp = ppos();
    const pool = E.filter((e) => !refusesE(e) && isOpenE(e) && !e.nobet).map((e) => [e, e.pos.distanceTo(pp)]).filter(([, d]) => d > 45 && d < 150).sort(() => R() - 0.5);
    if (!pool.length) return false;
    const e = pool[0][0], men = [];
    for (let k = 0; k < 2; k++) {
      const a = R() * 6.28, p = G.spawnPed(e.pos.x + Math.sin(a) * 7, e.pos.z + Math.cos(a) * 7, { colors: KARTAL_C }); if (!p) continue;
      p.mission = true; p.harac = true; p.reviveable = false; p.temper = 'brave'; p.hp = 70; p.block = null;
      const spot = e.pos.clone().add(new V((k ? 1 : -1) * 0.9, 0, 0));
      p.ctrl = () => { const dx = spot.x - p.pos.x, dz = spot.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 0.5) { p.yaw = Math.atan2(dx, dz); return { sp: 1.4, anim: 'Walk' }; } p.yaw = Math.atan2(e.pos.x - p.pos.x - (e.c ? e.c.nx : 0) * 3, e.pos.z - p.pos.z - (e.c ? e.c.nz : 0) * 3); return { sp: 0, anim: 'Idle' }; };
      men.push(p);
    }
    if (!men.length) return false;
    H = { e, men, mk: mk(e.pos, '#ff9a1a', 'HARAÇ'), t: 0, stage: 'wait', bark: 4 };
    toast('HARAÇ', `Kartal'ın adamları ${e.name} esnafına dadandı. Yanına git: <b>E</b> esnafı koru · <b>H</b> haracı sen topla. Karışmazsan esnaf öder.`, 'bad');
    st.harac_day = dayN(); save();
    return true;
  }
  const BARKS = ['"Ustam, bu ayın parası? Kartal Abi selam söyledi."', '"Dükkân güzel, yazık olur bir şey olursa."', '"Geçen ay da eksik verdin, faiziyle alacağız."'];
  function haracEnd(result) {
    if (!H) return;
    const e = H.e; H.mk.remove();
    for (const p of H.men) if (G.peds.includes(p) && !p.dead) { p.ctrl = null; p.harac = false; p.state = 'walk'; p.mission = false; G.later && G.later(20, () => { if (G.peds.includes(p) && !p.dead && p.pos.distanceTo(P().pos) > 30) G.removePed(p); }); }
    if (result === 'korundu') { st.harac[e.id] = 'korundu'; G.repAdd && G.repAdd('street', 2); toast('ESNAF', `${e.name}: "Allah razı olsun doktor! Bu dükkânda senin hesabın hep indirimli." (%30 minnet indirimi)`, 'good'); }
    else if (result === 'zorba') { st.harac[e.id] = 'zorba'; G.repAdd && G.repAdd('hosp', -2); G.repAdd && G.repAdd('street', 1); }
    else if (result === 'odedi') { if (H.e.pos.distanceTo(P().pos) < 150) toast('HARAÇ', `${e.name} haracı ödedi. Adamlar parayı sayıp gitti.`, ''); }
    save(); H = null;
  }
  function haracTick(dt) {
    if (!H) return;
    H.t += dt; const pp = P().pos, near = H.e.pos.distanceTo(pp) < 5 && !P().vehicle;
    const live = H.men.filter((p) => G.peds.includes(p) && !p.dead && p.hp > 0);
    if (H.stage === 'wait') {
      if ((H.bark -= dt) <= 0 && live[0]) { H.bark = 6 + R() * 4; G.street && G.street.bark && G.street.bark(live[0], BARKS[(R() * BARKS.length) | 0]); }
      if (H.t > 100) return haracEnd('odedi');
      if (!live.length) return haracEnd('korundu');
      // başka biri saldırırsa (oyuncu ateş etti vb.) çatışma
      if (live.length < H.men.length || live.some((p) => p.hp < 70)) H.stage = 'fight';
      if (near) {
        G.hud.prompt && (H.pr = true);
        if (G.input.pressed('KeyE')) H.stage = 'fight';
        else if (G.input.pressed('KeyH')) {
          const n = 300 + Math.round(R() * 450); G.money += n; G.audio.money && G.audio.money();
          toast('HARAÇ', `Adamları kenara ittin, parayı kendin aldın: ${TL(n)}. ${H.e.name} gözlerini kaçırdı: "Allah belanı versin doktor." Bu esnaf sana bir daha satmayacak.`, 'bad');
          return haracEnd('zorba');
        }
      }
      if (H.stage === 'fight') {
        live.forEach((p, i) => { p.ctrl = null; p.gang = true; p.armed = i === 0; p.state = 'fight'; p.target = G.player; p.fightT = 60; p.fireCd = 1.5; if (i === 0 && !p.rig) { p.rig = new GunRig(G, p.h, ['pistol']); p.rig.set('pistol'); } });
        G.street && G.street.bark && live[0] && G.street.bark(live[0], '"Doktor mu kahraman mı? Gel bakalım!"');
        toast('HARAÇ', 'Esnafın önüne geçtin. Adamlar üstüne geliyor!', 'bad');
      }
    } else {
      if (!live.length || live.every((p) => p.pos.distanceTo(H.e.pos) > 60)) return haracEnd('korundu');
      if (P().dead || pp.distanceTo(H.e.pos) > 160 || H.t > 240) return haracEnd('odedi');
    }
  }
  // haraç istemi (E/H) — sokak istem sistemine eklenir
  const haracPrompt = { pos: new V(), r: 5, obj: new THREE.Object3D(), vis: true, prompt: () => (H && H.stage === 'wait' && !P().vehicle ? `<b>E</b> Esnafı koru (adamları kov) · <b>H</b> Haracı sen topla` : null), act: () => {} };
  { const it = items(); if (it) it.push(haracPrompt); }

  // ---------------- mahalle muayenehanesi ----------------
  let clinic = null;
  {
    const target = new V(150, 0, 290);   // Pendik Çarşı
    const c = pickSpot('muayene', 1, target)[0];
    if (c) {
      const rented = st.clinic.rented;
      const g = kiosk(c, 'muayene', rented ? 'DR. DENİZ · MUAYENEHANE' : 'KİRALIK DÜKKÂN', rented ? '#0f6a4a' : '#8a6a20');
      clinic = { c, g, pos: local(c, 0, 1.4), queue: [], spawnT: 6 };
      const it = items(); if (it) it.push({ obj: g, pos: clinic.pos, r: 2.4, vis: true, prompt: clinicPrompt, act: clinicAct });
      const mm = { pos: clinic.pos, color: '#3bff7a', label: rented ? 'MUAYENEHANE' : 'KİRALIK', mat: { uniforms: { uT: { value: 0 } } }, chev: new THREE.Object3D(), remove() {} };
      clinic.mapMark = mm;
    }
  }
  const CL_H = [10, 18];
  function relabelClinic() { if (!clinic) return; clinic.g.traverse((o) => { if (o.isMesh && o.material && o.material.map && o.geometry.parameters && o.geometry.parameters.width === 2.6 && o.geometry.parameters.height === 0.55) { o.material.map = signTex('DR. DENİZ · MUAYENEHANE', '#0f6a4a', '#ffffff'); o.material.needsUpdate = true; } }); }
  function clinicPrompt() {
    if (P().vehicle) return null;
    if (!st.clinic.rented) return `<b>E</b> Dükkânı kirala, mahalle muayenehanesi aç · ${TL(2000)}`;
    const h = hour(); if (h < CL_H[0] || h >= CL_H[1]) return `<b>MUAYENEHANE</b> kapalı · ${fmtH(CL_H[0])}–${fmtH(CL_H[1])} · Mahalle sağlığı ${st.clinic.health}`;
    return `<b>MUAYENEHANE</b> açık · bekleyen ${clinic.queue.length} · Mahalle sağlığı <b>${st.clinic.health}</b>/100 · hastaya yaklaş, <b>E</b> muayene`;
  }
  function clinicAct() {
    if (!st.clinic.rented) {
      if (!pay(2000)) return;
      st.clinic.rented = true; save(); relabelClinic();
      G.hud.big && G.hud.big('MAHALLE MUAYENEHANESİ', 'Dükkân senin. Her gün 10:00–18:00 arası mahalleli gelir. İlk kontrol ücretsiz!', 'good', 4);
    }
  }
  const CASES = [
    { who: 'Emekli öğretmen, 68', c: 'Başı ağrıyor, ensesi zonkluyor. İlacını iki gündür almamış.', bp: '178/104', o: ['İlacına bugün başla, yarın tekrar ölçelim; göğüs ağrısı-uyuşma olursa acile', 'Hemen ambulans çağır', 'Bir şey yok, çay iç geçer'], a: 0 },
    { who: 'İnşaat işçisi, 41', c: 'Güneşte çalışmış, başı dönüyor, ağzı kuru.', bp: '96/58', o: ['Tuzsuz diyet ve tansiyon ilacı başla', 'Gölgede dinlen, bol su ve ayran; geçmezse acile', 'Kahve iç, kendine gelirsin'], a: 1 },
    { who: 'Ev hanımı, 55', c: 'Şekeri var, ayağında üç haftadır kapanmayan yara.', bp: '138/86', o: ['Yarayı kolonyayla sil, geçer', 'Ayakkabını değiştir, unut', 'Diyabetik ayak: yarına aile hekimi/yara bakımı, kızarıklık-ateş varsa bugün acile'], a: 2 },
    { who: 'Taksici, 52', c: 'Göğsünde baskı var, sol koluna vuruyor, terlemiş.', bp: '150/95', o: ['Hemen 112! Aspirin çiğnet, oturt, yanından ayrılma', 'Mide ağrısıdır, antiasit ver', 'Eve gidip yatsın'], a: 0 },
    { who: 'Lise öğrencisi, 16', c: 'Merdiven çıkınca nefesi daralıyor, hırıltı var. Spreyi bitmiş.', bp: '118/72', o: ['Spor yapmasın, geçer', 'Aile hekiminden kontrol ve sprey reçetesi; dudak morarır-konuşamazsa acile', 'Antibiyotik başla'], a: 1 },
    { who: 'Pazarcı, 60', c: 'Tansiyonu ölçtürmek istiyor, şikâyeti yok.', bp: '124/80', o: ['Hemen ilaç başla', 'Tansiyon normal; tuzu azalt, yürüyüşe devam', 'Hastaneye yatmalı'], a: 1 },
    { who: 'Genç anne, 29', c: 'Bebeğinin ateşi 38.2, emiyor, oynuyor. Endişeli.', bp: '—', o: ['Hemen antibiyotik', 'Soğuk suya sok', 'Ateş düşürücü uygun dozda, sıvı; havale, morarma, emmeme olursa acile'], a: 2 },
    { who: 'Kahveci, 47', c: 'Günde iki paket sigara, sabahları öksürük.', bp: '142/90', o: ['Sigarayı bırakma desteği, aile hekiminde tansiyon takibi', 'Öksürük şurubu yeter', 'Bir şey olmaz, devam'], a: 0 },
  ];
  let clinicUI = null;
  function openCase(p) {
    if (clinicUI) return;
    const cs = p._case || (p._case = CASES[(R() * CASES.length) | 0]);
    const free = st.clinic.seen === 0;
    const d = document.createElement('div'); d.id = 'muayeneUI';
    d.style.cssText = 'position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(4,8,12,.72);font-family:Rajdhani,Arial,sans-serif';
    d.innerHTML = `<div style="width:min(620px,92vw);background:#0d1726;border:1px solid #2f8a6a;border-radius:12px;padding:20px 24px;color:#e8eef2;box-shadow:0 20px 60px #000a">
      <div style="font:700 13px Orbitron,Arial;letter-spacing:.16em;color:#3bff7a">MAHALLE MUAYENEHANESİ ${free ? '· İLK KONTROL ÜCRETSİZ' : ''}</div>
      <div style="font-size:22px;font-weight:700;margin:10px 0 4px">${cs.who}</div>
      <div style="font-size:17px;color:#c8d4dc">"${cs.c}"</div>
      <div style="margin:12px 0;font-size:18px">Tansiyon: <b style="color:#ffd84a">${cs.bp}</b> · Nabız <b>${70 + ((R() * 30) | 0)}</b></div>
      ${cs.o.map((t, i) => `<button data-i="${i}" style="display:block;width:100%;text-align:left;margin:8px 0;padding:10px 14px;background:#132238;border:1px solid #2a4a66;border-radius:8px;color:#e8eef2;font:600 16px Rajdhani,Arial;cursor:pointer">${i + 1}. ${t}</button>`).join('')}
    </div>`;
    document.body.appendChild(d); G.modal = true; clinicUI = d; G.audio.medBeep && G.audio.medBeep();
    const choose = (i) => {
      if (!clinicUI) return; removeEventListener('keydown', key); d.remove(); clinicUI = null; G.modal = false;
      const ok = i === cs.a, fee = free ? 0 : 150;
      st.clinic.seen++; st.clinic.health = Math.max(0, Math.min(100, st.clinic.health + (ok ? 3 : -2))); save();
      if (ok) { if (fee) { G.money += fee; G.audio.money && G.audio.money(); } G.repAdd && G.repAdd('hosp', 1); toast('MUAYENE', `Doğru tavsiye. ${fee ? '+' + TL(fee) : 'Ücret almadın; mahalle konuşuyor.'} · Mahalle sağlığı ${st.clinic.health}`, 'good'); }
      else toast('MUAYENE', `Yanlış tavsiye. Doğrusu: "${cs.o[cs.a]}" · Mahalle sağlığı ${st.clinic.health}`, 'bad');
      p._done = true;
    };
    const key = (ev) => { const n = parseInt(ev.key, 10); if (n >= 1 && n <= cs.o.length) choose(n - 1); };
    addEventListener('keydown', key);
    d.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => choose(+b.dataset.i)));
  }
  G.modalWho && G.modalWho.push(() => !!clinicUI);
  const PAT_C = () => ({ skin: SKIN[(R() * 4) | 0], shirt: [0x6a5a40, 0x3a4a6a, 0x7a2a2a, 0x2f4a3a, 0x8a8a8a][(R() * 5) | 0], pants: 0x2a2a30, shoes: 0x1a1a1a, hair: R() < 0.4 ? 0xb8b8b8 : 0x1a1410 });
  function clinicTick(dt) {
    if (!clinic || !st.clinic.rented) return;
    const h = hour(), open = h >= CL_H[0] && h < CL_H[1], pp = P().pos, near = clinic.pos.distanceTo(pp) < 22;
    // günlük gelir: mahalle sağlığına göre (muayenehanenin varlığı)
    if (st.clinic.payDay !== dayN() && h >= 18) { st.clinic.payDay = dayN(); const n = 100 + st.clinic.health * 6; G.money += n; save(); if (clinic.pos.distanceTo(pp) < 400) toast('MUAYENEHANE', `Günün kasası: ${TL(n)} (Mahalle sağlığı ${st.clinic.health})`, 'good'); }
    clinic.queue = clinic.queue.filter((p) => G.peds.includes(p) && !p.dead);
    if (open && near && clinic.queue.length < 2 && (clinic.spawnT -= dt) <= 0) {
      clinic.spawnT = 22 + R() * 25;
      const a = R() * 6.28, p = G.spawnPed(clinic.pos.x + Math.sin(a) * 16, clinic.pos.z + Math.cos(a) * 16, { colors: PAT_C() });
      if (p) {
        p.patient = true; p.reviveable = false; p.block = null; const slot = clinic.queue.length; clinic.queue.push(p);
        p.ctrl = () => {
          if (p._done) { const dx = p.pos.x - clinic.pos.x, dz = p.pos.z - clinic.pos.z; p.yaw = Math.atan2(dx, dz); if (Math.hypot(dx, dz) > 25) { G.removePed(p); return { sp: 0, anim: 'Idle' }; } return { sp: 1.3, anim: 'Walk' }; }
          const tgt = local(clinic.c, (slot ? 1.2 : -0.4), 1.6 + slot * 0.4), dx = tgt.x - p.pos.x, dz = tgt.z - p.pos.z, d = Math.hypot(dx, dz);
          if (d > 0.4) { p.yaw = Math.atan2(dx, dz); return { sp: 1.25, anim: 'Walk' }; }
          p.yaw = Math.atan2(clinic.pos.x - p.pos.x - clinic.c.nx * 2, clinic.pos.z - p.pos.z - clinic.c.nz * 2); return { sp: 0, anim: 'Idle' };
        };
      }
    }
    // hastaya E
    if (!G.modal && !P().vehicle) {
      const pt = clinic.queue.find((p) => !p._done && p.pos.distanceTo(pp) < 1.8);
      clinic.pr.pos.copy(pt ? pt.pos : new V(1e6, 0, 1e6)); clinic.pr._pt = pt;
    }
  }
  if (clinic) { clinic.pr = { pos: new V(1e6, 0, 1e6), r: 2.0, obj: new THREE.Object3D(), vis: true, prompt: () => (clinic.pr._pt ? '<b>E</b> Muayene et (tansiyon ölç, dinle, tavsiye ver)' : null), act: () => clinic.pr._pt && openCase(clinic.pr._pt) }; const it = items(); if (it) it.push(clinic.pr); }

  // ---------------- salı pazarı + yankesici ----------------
  let pick = null, pickT = 30, lastDayToast = -1;
  function pickTick(dt) {
    const pz = G.surprises && G.surprises.pazar; if (!pz) return;
    if (pz.on && dayN() !== lastDayToast) { lastDayToast = dayN(); }
    if (!pick) {
      if (!pz.on || P().vehicle || P().pos.distanceTo(pz.center) > 45 || (G.money || 0) < 60) return;
      if ((pickT -= dt) > 0) return;
      pickT = 70 + R() * 90;
      const a = R() * 6.28, p = G.spawnPed(P().pos.x + Math.sin(a) * 14, P().pos.z + Math.cos(a) * 14, { colors: { skin: 0xc8a080, shirt: 0x4a4a52, pants: 0x2a2a30, shoes: 0x202020, hair: 0x1a1410 } });
      if (!p) return;
      p.reviveable = false; p.block = null; p.yanke = true;
      pick = { p, st: 'go', t: 0, stolen: 0, mk: null };
      p.ctrl = () => {
        const pp = P().pos, dx = pp.x - p.pos.x, dz = pp.z - p.pos.z, d = Math.hypot(dx, dz);
        if (pick.st === 'go') { p.yaw = Math.atan2(dx, dz); if (d < 1.5) steal(); return { sp: d > 6 ? 1.5 : 1.25, anim: 'Walk' }; }
        p.yaw = Math.atan2(-dx, -dz); return { sp: 5.2, anim: 'Run' };
      };
    } else {
      const p = pick.p; pick.t += dt;
      if (!G.peds.includes(p)) { if (pick.mk) pick.mk.remove(); pick = null; return; }
      if (pick.st === 'go' && pick.t > 40) { G.removePed(p); pick = null; return; }
      if (pick.st === 'run') {
        const d = p.pos.distanceTo(P().pos);
        if (p.dead || p.hp < p._hp0 || p.stun > 0 || (d < 1.3 && G.input.pressed('KeyE'))) {
          G.money += pick.stolen; G.audio.money && G.audio.money(); if (pick.mk) pick.mk.remove();
          toast('YAKALANDI', `Yankesiciyi yakaladın, cüzdanını geri aldın: ${TL(pick.stolen)}. "Abi kusura bakma, açtım…"`, 'good');
          if (!p.dead) { p.ctrl = null; p.state = 'flee'; p.fear = 10; }
          pick = null; return;
        }
        if (d > 90 || pick.t > 60) { if (pick.mk) pick.mk.remove(); G.removePed(p); toast('YANKESİCİ', `Kalabalıkta kayboldu. ${TL(pick.stolen)} gitti.`, 'bad'); pick = null; }
      }
    }
  }
  function steal() {
    if (!pick || pick.st !== 'go') return;
    const n = Math.min(800, Math.max(40, Math.round((G.money || 0) * (0.1 + R() * 0.15))));
    G.money -= n; pick.stolen = n; pick.st = 'run'; pick.t = 0; pick.p._hp0 = pick.p.hp;
    pick.mk = mk(pick.p.pos, '#ff3b3b', 'YANKESİCİ');
    toast('CÜZDANIN ÇALINDI!', `Biri omuz attı ve ${TL(n)} gitti! Kırmızı işaretli adamı yakala (yanına gidip E ya da durdur).`, 'bad');
    G.audio.punch && G.audio.punch(P().pos, 0.3);
  }

  // ---------------- güncelleme: kepenkler, kalabalık, haraç zamanlaması ----------------
  let sT = 0, pedMul = 1, fireL = null;
  const TOD = (h) => (h >= 12 && h < 14) || (h >= 17 && h < 19.5) ? 1.35 : h >= 1 && h < 6 ? 0.45 : h >= 23 || h < 1 ? 0.7 : 1;
  return {
    E, isOpen: isOpenE, get clinic() { return clinic; }, _harac: () => haracStart(), get harac() { return H; }, weekday, dayName: () => DAYS[weekday()], isTuesday: () => weekday() === 1, state: st,
    get health() { return st.clinic.rented ? st.clinic.health : null; },
    update(dt) {
      const h = hour();
      G.pedMul = TOD(h);
      // kepenk animasyonu (sadece yakındakiler; uzaktakiler anında)
      if ((sT -= dt) <= 0) {
        sT = 0.25;
        const cp = G.camera.position;
        for (const e of E) {
          const want = isOpenE(e) ? 0 : 1, sh = e.sh || (e.kiosk && e.kiosk.userData.sh);
          if (e.shop && want && G.shop === e.shop) continue;   // içerideyken kapatmaz
          if (e.kiosk && e.kind === 'kokorec') { const b = e.kiosk.userData.body, v = !want; if (b.visible !== v && e.pos.distanceTo(cp) > 40) { b.visible = v; if (e.fig) e.fig.root.visible = v; } continue; }
          if (e.fig) e.fig.root.visible = !want || e.kind === 'muayene';
          if (e.shop && e.shop.clerk) e.shop.clerk.root.visible = !want;
          if (!sh) continue;
          const far = e.pos.distanceTo(cp) > 60;
          e.k = far ? want : e.k + Math.sign(want - e.k) * Math.min(Math.abs(want - e.k), 0.25 / 2.2);
          sh.visible = e.k > 0.01; sh.scale.y = Math.max(0.001, e.k);
          if (e.col) e.col.broken = e.k < 0.6;
          if (!far && e.k > 0 && e.k < 1 && !e._snd) { e._snd = true; G.audio.shutter ? G.audio.shutter(e.pos) : G.audio.beep && G.audio.beep(110, 0.08, 0.015); }
          if (e.k <= 0.001 || e.k >= 0.999) e._snd = false;
        }
      }
      for (const e of E) if (e.kiosk && e.kiosk.userData.spin && e.kiosk.visible) e.kiosk.userData.spin.rotation.y += dt * 2;
      for (const e of E) if (e.fig && e.fig.root.visible && e.pos.distanceTo(G.camera.position) < 40) e.fig.update(dt);
      // kokoreç ızgarası: en yakın açık tezgâhın çıtırtısı
      if (G.audio.loopSample) {
        fireL = fireL || G.audio.loopSample('fire_loop', 26);
        let best = null, bd = 1e9; for (const e of E) if (e.kind === 'kokorec' && isOpenE(e) && e.kiosk.userData.body.visible) { const d = e.pos.distanceTo(G.camera.position); if (d < bd) { bd = d; best = e; } }
        fireL.set(best && !G.inHospital ? 0.35 : 0, best ? best.pos : null);
      }
      // kokoreç dumanı
      for (const e of E) if (e.kind === 'kokorec' && e.kiosk.visible && e.kiosk.userData.body.visible && isOpenE(e) && e.pos.distanceTo(G.camera.position) < 50 && R() < dt * 3) G.fx && G.fx.smoke && G.fx.smoke(e.kiosk.position.clone().setY(1.5), 0.6, true);
      // haraç: günde bir kez, 13:00–18:00, hikâye görevi yokken
      const busy = (G.missions && G.missions.active) || G.inHospital || G.modal || G.wanted > 0 || G.policeCalm || P().dead;
      if (!H && !busy && st.harac_day !== dayN() && h >= 13 && h < 18 && R() < dt * 0.01) haracStart();
      if (H) { haracPrompt.pos.copy(H.e.pos); haracTick(dt); } else haracPrompt.pos.set(1e6, 0, 1e6);
      clinicTick(dt);
      pickTick(dt);
    },
  };
}
