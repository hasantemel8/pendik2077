// Ev içi: satın alınan müstakil evlere girilir. Salon (koltuk, TV), mutfak (tezgâh, buzdolabı, ocak, yemek masası),
// yatak odası (çift kişilik yatak, komodin, gardırop). Eve girince polis izini kaybeder (aranma düşer), içeride
// uyuyup sabaha uyanılır, buzdolabından yemek yenir, gardıroptan ev menüsü (cephanelik, garaj…) açılır.
// İç mekân her evin tam üstünde, gökyüzünde ayrı bir kat olarak kurulur (zemin G.floorFns, duvarlar y0'lı kutular).
import * as THREE from 'three';

const Y0 = 140;                       // iç mekân zemin yüksekliği
const HX = 6, HZ = 4.5, CEIL = 2.8;   // 12 x 9 m, tavan 2.8 m

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0.02, ...o });
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return t;
}
const woodTex = () => canvasTex(256, 256, (g, w, h) => {
  for (let i = 0; i < 8; i++) { const y = i * 32; g.fillStyle = ['#8a6240', '#946a45', '#7f5a3a', '#9a7049'][i % 4]; g.fillRect(0, y, w, 32);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, w, 1.5); const off = (i * 97) % w; g.fillRect(off, y, 1.5, 32);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(60,35,15,${Math.random() * 0.12})`; g.fillRect(Math.random() * w, y + Math.random() * 32, 20 + Math.random() * 60, 1); } }
}, [3, 3]);
const tileTex = () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e9e6df'; g.fillRect(0, 0, w, h); g.fillStyle = '#bdb8ad'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 32, 0, 1.5, h); g.fillRect(0, i * 32, w, 1.5); } }, [6, 4]);
const kilimTex = () => canvasTex(256, 160, (g, w, h) => {
  g.fillStyle = '#8c1f1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2b04a'; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = '#8c1f1a'; g.fillRect(18, 18, w - 36, h - 36);
  for (let i = 0; i < 5; i++) { const cx = 40 + i * 44, cy = h / 2; g.fillStyle = i % 2 ? '#1f4f6b' : '#e2b04a'; g.beginPath(); g.moveTo(cx, cy - 34); g.lineTo(cx + 18, cy); g.lineTo(cx, cy + 34); g.lineTo(cx - 18, cy); g.fill(); }
});
const skyTex = (night) => canvasTex(128, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, night ? '#0b1530' : '#8fc3ec'); gr.addColorStop(1, night ? '#24304d' : '#e3eef7'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = night ? '#ffd890' : '#9aa7a0'; for (let i = 0; i < 6; i++) g.fillRect(i * 22 + 4, h - 30 - (i % 3) * 12, 16, 40);   // karşı evler
});

export function createHomes(G) {
  const W = G.world, scene = G.scene;
  const homes = {};
  let cur = null, eatCd = 0, decayT = 0, busy = false;
  const fade = document.createElement('div');
  fade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .6s;z-index:60';
  document.body.appendChild(fade);
  const blackout = (mid) => { busy = true; fade.style.opacity = '1'; setTimeout(() => { mid(); setTimeout(() => { fade.style.opacity = '0'; busy = false; }, 450); }, 650); };

  function build(id, cx, cz) {
    const g = new THREE.Group(); g.position.set(cx, Y0, cz); g.visible = false; scene.add(g);
    const box = (w, h, d, m, x, y, z, ry = 0, sh = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
    const col = (x0, x1, z0, z1, h = CEIL) => W.addBox(cx + x0, cx + x1, cz + z0, cz + z1, h, Y0, 'home');
    const wallM = M(0xefe7d8), wall2 = M(0xd9e4e8), wood = M(0xffffff, { map: woodTex() }), tile = M(0xffffff, { map: tileTex() });
    const dark = M(0x2a2b2e, { roughness: 0.5 }), white = M(0xf4f4f2, { roughness: 0.4 }), steel = M(0xc9ccd0, { metalness: 0.7, roughness: 0.3 });
    const fabric = M(0x5a6e7a, { roughness: 0.95 }), linen = M(0xf1ede4, { roughness: 0.95 }), quilt = M(0x9c3b2e, { roughness: 0.9 });
    // zemin: salon/yatak ahşap, mutfak fayans; tavan
    box(12, 0.1, 9, wood, 0, -0.05, 0, 0, false);
    box(5.2, 0.012, 3.6, tile, -3.4, 0.006, -2.7, 0, false);
    box(12, 0.1, 9, M(0xf6f4ef), 0, CEIL + 0.05, 0, 0, false);
    // dış duvarlar (ön duvarda giriş kapısı boşluğu x -1.6..-0.4)
    box(12.2, CEIL, 0.2, wallM, 0, CEIL / 2, -HZ - 0.1); col(-HX, HX, -HZ - 0.2, -HZ);
    box(0.2, CEIL, 9, wallM, -HX - 0.1, CEIL / 2, 0); col(-HX - 0.2, -HX, -HZ, HZ);
    box(0.2, CEIL, 9, wall2, HX + 0.1, CEIL / 2, 0); col(HX, HX + 0.2, -HZ, HZ);
    box(4.4, CEIL, 0.2, wallM, -3.8, CEIL / 2, HZ + 0.1); col(-HX, -1.6, HZ, HZ + 0.2);
    box(6.4, CEIL, 0.2, wallM, 2.8, CEIL / 2, HZ + 0.1); col(-0.4, HX, HZ, HZ + 0.2);
    box(1.2, CEIL - 2.2, 0.2, wallM, -1.0, 2.2 + (CEIL - 2.2) / 2, HZ + 0.1);
    const door = box(1.1, 2.15, 0.05, M(0x6b4528, { roughness: 0.6 }), -1.0, 1.075, HZ + 0.02);
    box(0.06, 0.06, 0.12, steel, -0.6, 1.0, HZ - 0.04);
    // yatak odası bölme duvarı (x = 1.5), kapı boşluğu z -0.2..0.9
    box(0.15, CEIL, 4.3, wall2, 1.5, CEIL / 2, -2.35); col(1.43, 1.57, -HZ, -0.2);
    box(0.15, CEIL, 3.6, wall2, 1.5, CEIL / 2, 2.7); col(1.43, 1.57, 0.9, HZ);
    box(0.15, CEIL - 2.1, 1.1, wall2, 1.5, 2.1 + (CEIL - 2.1) / 2, 0.35);
    // pencereler (dışarısı: saatine göre gündüz/gece manzarası)
    const winMats = [];
    const win = (x, z, ry, w = 1.6) => { const m = new THREE.MeshBasicMaterial({ map: skyTex(false), toneMapped: false }); winMats.push(m);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.2), m); p.position.set(x, 1.55, z); p.rotation.y = ry; g.add(p);
      const fr = box(w + 0.12, 1.32, 0.04, white, x, 1.55, z, ry, false); fr.position.x += Math.sin(ry) * -0.012; fr.position.z += Math.cos(ry) * -0.012; fr.renderOrder = -1;
      box(w + 0.2, 0.05, 0.22, white, x + Math.sin(ry) * 0.1, 0.93, z + Math.cos(ry) * 0.1, ry); };
    win(-HX + 0.005, 1.8, Math.PI / 2); win(3.8, -HZ + 0.005, 0); win(HX - 0.005, 2.4, -Math.PI / 2); win(-3.2, HZ - 0.005, Math.PI, 1.3);
    // MUTFAK: tezgâh dizisi arka duvarda, buzdolabı, ocak + davlumbaz, evye, üst dolaplar
    box(5.0, 0.9, 0.62, white, -3.4, 0.45, -HZ + 0.31); col(-HX, -0.9, -HZ, -HZ + 0.62, 0.9);
    box(5.04, 0.04, 0.66, M(0x3a3a3c, { roughness: 0.3 }), -3.4, 0.92, -HZ + 0.33);
    box(4.2, 0.7, 0.36, white, -3.0, 2.0, -HZ + 0.18);
    const fridge = box(0.75, 1.85, 0.7, steel, -HX + 0.42, 0.925, -HZ + 0.37); col(-HX, -HX + 0.8, -HZ, -HZ + 0.74, 1.85);
    box(0.02, 0.5, 0.03, dark, -HX + 0.72, 1.25, -HZ + 0.73);
    box(0.6, 0.02, 0.55, dark, -2.4, 0.95, -HZ + 0.33);
    for (const [dx, dz] of [[-0.14, -0.12], [0.14, -0.12], [-0.14, 0.12], [0.14, 0.12]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 18), steel); r.rotation.x = Math.PI / 2; r.position.set(-2.4 + dx, 0.97, -HZ + 0.33 + dz); g.add(r); }
    box(0.7, 0.35, 0.45, steel, -2.4, 2.25, -HZ + 0.23);
    box(0.5, 0.12, 0.4, steel, -4.3, 0.88, -HZ + 0.33);
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 14), M(0xb3201c, { roughness: 0.4 })); kettle.position.set(-2.55, 1.07, -HZ + 0.25); g.add(kettle);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.13, 16), steel); pot.position.set(-2.26, 1.03, -HZ + 0.42); g.add(pot);
    // yemek masası + 4 sandalye + ekmek sepeti, çay bardakları
    box(1.5, 0.05, 0.9, wood, -3.4, 0.76, -1.5); for (const [x, z] of [[-4.05, -1.85], [-2.75, -1.85], [-4.05, -1.15], [-2.75, -1.15]]) box(0.05, 0.74, 0.05, dark, x, 0.37, z);
    col(-4.15, -2.65, -1.95, -1.05, 0.78);
    for (const [x, z, ry] of [[-3.75, -2.25, 0], [-3.05, -2.25, 0], [-3.75, -0.75, Math.PI], [-3.05, -0.75, Math.PI]]) {
      box(0.42, 0.04, 0.42, wood, x, 0.46, z); box(0.42, 0.45, 0.04, wood, x, 0.7, z + (ry ? 0.2 : -0.2)); for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(0.03, 0.45, 0.03, dark, x + a, 0.225, z + b, 0, false); }
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.08, 16), M(0x9a6b35)); tray.position.set(-3.4, 0.82, -1.5); g.add(tray);
    for (const dx of [-0.45, 0.45]) { const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.08, 10), M(0xb5401c, { transparent: true, opacity: 0.8, roughness: 0.1 })); gl.position.set(-3.4 + dx, 0.82, -1.5); g.add(gl); }
    // SALON: kilim, kanepe (sol duvar), sehpa, TV ünitesi (bölme duvarına), saksı
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), M(0xffffff, { map: kilimTex(), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(-2.6, 0.012, 2.4); g.add(rug);
    box(0.9, 0.45, 2.3, fabric, -HX + 0.55, 0.225, 2.4); box(0.25, 0.85, 2.3, fabric, -HX + 0.14, 0.43, 2.4); for (const dz of [-1.1, 1.1]) box(0.9, 0.62, 0.16, fabric, -HX + 0.55, 0.31, 2.4 + dz);
    for (const dz of [-0.5, 0.5]) box(0.55, 0.14, 0.95, M(0x6a7f8b, { roughness: 1 }), -HX + 0.6, 0.52, 2.4 + dz);
    col(-HX, -HX + 1.0, 1.15, 3.65, 0.9);
    box(1.0, 0.04, 0.6, wood, -3.3, 0.42, 2.4); box(0.9, 0.38, 0.5, dark, -3.3, 0.2, 2.4); col(-3.8, -2.8, 2.1, 2.7, 0.44);
    box(0.45, 0.5, 1.8, wood, 1.2, 0.25, 2.6); col(0.95, 1.43, 1.7, 3.5, 0.5);
    const tv = box(0.05, 0.62, 1.1, M(0x0a0a0c, { roughness: 0.2, emissive: 0x1a2c44, emissiveIntensity: 0.6 }), 1.18, 0.95, 2.6);
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.4, 12), M(0x9b5a35)); pl.position.set(-HX + 0.35, 0.2, 4.1); g.add(pl);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), M(0x3d6b2c, { roughness: 1 })); leaf.position.set(-HX + 0.35, 0.82, 4.1); g.add(leaf);
    // YATAK ODASI: çift kişilik yatak (başlık arka duvarda), komodinler + abajur, gardırop, aynalı şifonyer
    box(1.7, 0.35, 2.1, wood, 3.9, 0.2, -3.35); box(1.62, 0.22, 2.0, linen, 3.9, 0.48, -3.35); box(1.66, 0.08, 1.4, quilt, 3.9, 0.62, -3.0);
    for (const dx of [-0.42, 0.42]) box(0.62, 0.14, 0.38, linen, 3.9 + dx, 0.66, -4.1);
    box(1.8, 1.1, 0.08, wood, 3.9, 0.75, -HZ + 0.06); col(3.05, 4.75, -HZ, -2.3, 0.7);
    for (const dx of [-1.25, 1.25]) { box(0.45, 0.5, 0.42, wood, 3.9 + dx, 0.25, -HZ + 0.3); const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.2, 14), M(0xfff2d6, { emissive: 0xffd9a0, emissiveIntensity: 0.9 })); lamp.position.set(3.9 + dx, 0.72, -HZ + 0.3); g.add(lamp); }
    box(0.62, 2.1, 1.8, M(0x7a5536, { roughness: 0.7 }), HX - 0.33, 1.05, 2.9); box(0.01, 2.0, 0.02, dark, HX - 0.635, 1.05, 2.9); col(HX - 0.65, HX, 2.0, 3.8, 2.1);
    box(1.2, 0.8, 0.45, wood, 3.4, 0.4, HZ - 0.25); const mir = box(0.8, 0.9, 0.02, M(0xb8c6cf, { metalness: 1, roughness: 0.05 }), 3.4, 1.4, HZ - 0.06); col(2.8, 4.0, HZ - 0.5, HZ, 0.8);
    // aydınlatma: tavan lambaları
    const lights = [];
    for (const [x, z, k] of [[-3.4, -1.6, 1], [-2.6, 2.4, 1], [3.9, -0.5, 0.9]]) {
      const l = new THREE.PointLight(0xffe7c4, 9 * k, 9, 1.8); l.position.set(x, CEIL - 0.25, z); g.add(l); lights.push(l);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.12, 16, 1, true), M(0xfff6e8, { emissive: 0xffe2b8, emissiveIntensity: 1.2, side: THREE.DoubleSide })); sh.position.set(x, CEIL - 0.12, z); g.add(sh);
    }
    G.floorFns = G.floorFns || [];
    G.floorFns.push((x, z, y) => (y > Y0 - 4 && Math.abs(x - cx) < HX + 0.3 && Math.abs(z - cz) < HZ + 0.3 ? Y0 : null));
    const L = (x, z) => new THREE.Vector3(cx + x, Y0, cz + z);
    homes[id] = { id, g, cx, cz, winMats, lights, tv,
      spots: { exit: L(-1.0, HZ - 0.6), fridge: L(-HX + 1.25, -HZ + 0.75), table: L(-3.4, -0.35), bed: L(2.75, -3.0), wardrobe: L(HX - 1.15, 2.9), tv: L(-4.4, 2.4) } };
  }

  function enter(prop) {
    if (busy) return;
    if (!homes[prop.id]) build(prop.id, prop.door.x, prop.door.z);
    const h = homes[prop.id], P = G.player;
    blackout(() => {
      cur = { h, prop }; h.g.visible = true; G.inHome = h;
      const night = (G.clock % 1440) < 360 || (G.clock % 1440) > 1230;
      for (const m of h.winMats) { m.map = skyTex(night); m.needsUpdate = true; }
      P.pos.copy(h.spots.exit).add(new THREE.Vector3(0, 0, -0.6)); P.vel && P.vel.set(0, 0, 0); P.yaw = Math.PI; G.camLook && G.camLook(Math.PI, 0.25);
      const w0 = G.wanted || 0;
      if (w0 > 0) { G.wanted = Math.max(0, w0 - 2); G.hud.toast('EVİNE SAKLANDIN', G.wanted ? `Polis izini kaybediyor · aranma ${w0}★ → ${G.wanted}★. İçeride bekledikçe tamamen düşer.` : 'Polis izini kaybetti. Aranmıyorsun.', 'good'); }
      else G.hud.toast(prop.name.toUpperCase(), 'Evine hoş geldin. Mutfakta yemek, yatak odasında uyku, gardıropta ev menüsü.', 'good');
      decayT = 0;
    });
  }
  function exit() {
    if (!cur || busy) return; const { h, prop } = cur, P = G.player;
    blackout(() => { h.g.visible = false; cur = null; G.inHome = null; P.pos.set(prop.door.x, 0, prop.door.z + 1.2); P.vel && P.vel.set(0, 0, 0); });
  }
  function sleep() {
    const P = G.player;
    blackout(() => {
      const t = G.clock % 1440, toMorning = ((480 - t) + 1440) % 1440;   // sabah 08:00'e kadar (en az 2 saat)
      G.clock += toMorning < 120 ? toMorning + 1440 : toMorning; P.hp = 100; G.wanted = 0;
      for (const m of cur.h.winMats) { m.map = skyTex(false); m.needsUpdate = true; }
      const hh = Math.floor((G.clock % 1440) / 60), mm = Math.floor(G.clock % 60);
      G.hud.big && G.hud.big('GÜNAYDIN', `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · dinlendin`);
      G.hud.toast('UYANDIN', 'Can doldu, aranma sıfırlandı. Kahvaltı mutfakta, nöbet seni bekliyor.', 'good');
    });
  }
  function eat(kind) {
    const P = G.player;
    if (eatCd > 0) { G.hud.toast('TOKSUN', 'Daha yeni yedin. Biraz sindir.', ''); return; }
    eatCd = 90; P.hp = Math.min(100, P.hp + (kind === 'table' ? 45 : 25)); G.clock += kind === 'table' ? 30 : 10;
    G.audio.pickup && G.audio.pickup();
    G.hud.toast(kind === 'table' ? 'SOFRA' : 'BUZDOLABI', kind === 'table' ? 'Mercimek çorbası, pilav, çay. Can +45.' : 'Peynir, domates, dünden kalan börek. Can +25.', 'good');
  }

  return {
    enter, exit, Y0,
    inside: () => !!cur,
    interact(pos, press) {
      if (!cur || busy) return null; const s = cur.h.spots;
      const near = (p, r) => Math.hypot(pos.x - p.x, pos.z - p.z) < r;
      if (near(s.exit, 1.1)) { if (press) exit(); return '<b>E</b> Dışarı çık'; }
      if (near(s.bed, 1.4)) { if (press) sleep(); return '<b>E</b> Uyu · sabaha kadar (can dolar, aranma sıfırlanır)'; }
      if (near(s.table, 1.3)) { if (press) eat('table'); return '<b>E</b> Sofraya otur · sıcak yemek (can +45)'; }
      if (near(s.fridge, 1.2)) { if (press) eat('fridge'); return '<b>E</b> Buzdolabı · atıştır (can +25)'; }
      if (near(s.wardrobe, 1.2)) { if (press && G.estate.homeMenu) G.estate.homeMenu(cur.prop); return '<b>E</b> Gardırop · cephanelik, zırh, garaj'; }
      if (near(s.tv, 1.0)) return 'Kanepe · TV açık: akşam haberleri';
      return null;
    },
    update(dt) {
      if (eatCd > 0) eatCd -= dt;
      if (!cur) return;
      const P = G.player;
      if (P.pos.y < Y0 - 3 && !busy) { P.pos.copy(cur.h.spots.exit).add(new THREE.Vector3(0, 0, -0.6)); }   // güvenlik: düşerse içeri geri
      cur.h.tv.material.emissiveIntensity = 0.45 + 0.25 * Math.abs(Math.sin(G.t * 2.3) * Math.sin(G.t * 0.7));
      if ((G.wanted || 0) > 0) { decayT += dt; if (decayT > 12) { decayT = 0; G.wanted--; G.hud.toast('POLİS TELSİZİ', G.wanted ? `Şüpheli görüş dışında · ${G.wanted}★` : 'Arama durduruldu. Şüpheli kayıp.', G.wanted ? '' : 'good'); } }
    },
  };
}
