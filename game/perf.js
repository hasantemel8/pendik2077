// Performans: uzak iç mekânları/araçları/yayaları çizme, kalite ön ayarları (Düşük/Orta/Yüksek), O tuşu ile ayar paneli.
// Not: ışıkları asla gizleme — ışık sayısı değişirse three.js bütün materyalleri yeniden derler (takılma yapar).
import * as THREE from 'three';
import { HOSP } from './interior.js';
import { HUMANS } from './assets.js';

const PRESETS = {
  cokdusuk: { name: 'Çok Düşük (zayıf bilgisayar)', dpr: 0.5, shadow: 0, bloom: false, rain: 0.15, veh: 75, ped: 45, props: 60, lite: true, far: 650, dens: 0.55 },
  dusuk:  { name: 'Düşük',  dpr: 0.75, shadow: 0,    bloom: false, rain: 0.35, veh: 120, ped: 70,  props: 90 },
  orta:   { name: 'Orta',   dpr: 1.0,  shadow: 1024, bloom: true,  rain: 0.7,  veh: 170, ped: 100, props: 150 },
  yuksek: { name: 'Yüksek', dpr: 1.5,  shadow: 2048, bloom: true,  rain: 1.0,  veh: 260, ped: 150, props: 220 },
};

export function createPerf(G, { renderer, bloom, moon, setDPR }) {
  const meshesOf = (root) => { const a = []; root.traverse((o) => { if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o !== root) a.push(o); }); return a; };
  const hosp = G.scene.children.filter((c) => c.name === 'hospital-interior' || c.name === 'poliklinik').flatMap(meshesOf);
  const shops = (G.scene.children.find((c) => c.name === 'shops') || { children: [] }).children.map((c) => {
    const b = new THREE.Box3().setFromObject(c), ctr = b.getCenter(new THREE.Vector3());
    return { ctr, r: b.getSize(new THREE.Vector3()).length() / 2, list: meshesOf(c), on: true };
  });
  let hospOn = true, q = null, key = localStorage.getItem('pendik.q') || (matchMedia('(pointer:coarse)').matches ? 'dusuk' : 'orta');
  const setVis = (list, v) => { for (const o of list) o.visible = v; };

  // byAuto: FPS düşünce otomatik iniş. Gölgeyi KAPATMAZ (kapatmak bütün shader'ları yeniden derletir = saniyelerce donma);
  // onun yerine gölge haritasını küçültür (derleme gerektirmez), çözünürlüğü/mesafeleri düşürür.
  function apply(k, silent, byAuto) {
    key = PRESETS[k] ? k : 'orta'; q = PRESETS[key]; localStorage.setItem('pendik.q', key);
    if (byAuto && q.shadow === 0 && renderer.shadowMap.enabled) q = { ...q, shadow: 512 };
    setDPR(Math.min(devicePixelRatio, q.dpr));
    bloom.enabled = q.bloom;
    const sh = q.shadow > 0;
    if (renderer.shadowMap.enabled !== sh) { renderer.shadowMap.enabled = sh; G.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true)); }); if (!silent && G.hud) G.hud.toast('GRAFİK', 'Gölge ayarı değişti: birkaç saniye takılma olabilir (shader yeniden derleniyor).'); }
    moon.castShadow = sh;
    if (sh && moon.shadow.mapSize.x !== q.shadow) { moon.shadow.mapSize.set(q.shadow, q.shadow); if (moon.shadow.map) { moon.shadow.map.dispose(); moon.shadow.map = null; } }
    G.rainDensity = q.rain;
    // Çok Düşük: görüş mesafesi kısa, trafik/yaya az; elle seçilince son işlem de atlanır (otomatik inişte atlanmaz: shader yeniden derlenip donmasın)
    if (G.camera) { G.camera.far = q.far || 5000; G.camera.updateProjectionMatrix(); }
    G.setDensity && G.setDensity(q.dens || 1);
    const lite = !!q.lite && !byAuto;
    if (!!G.lite !== lite) { G.lite = lite; if (!silent && G.hud) G.hud.toast('GRAFİK', 'Görüntü işleme değişti: bir kereliğine birkaç saniye takılabilir.', ''); }
    render();
    if (!silent) G.hud && G.hud.toast('GRAFİK', `Kalite: ${q.name}`, 'good');
  }

  // ---------- panel (O) ----------
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;background:#0b1622ee;border:1px solid #19f0ff66;border-radius:12px;padding:18px 22px;font:600 14px Rajdhani,sans-serif;color:#dff;display:none;min-width:300px;box-shadow:0 0 30px #000';
  document.body.appendChild(el);
  function render() {
    el.innerHTML = `<div style="font:800 15px Orbitron;letter-spacing:.12em;color:#19f0ff;margin-bottom:10px">GRAFİK AYARLARI</div>
      ${Object.entries(PRESETS).map(([k, p]) => `<button data-q="${k}" style="all:unset;cursor:pointer;display:block;margin:6px 0;padding:8px 12px;border-radius:8px;border:1px solid ${k === key ? '#19f0ff' : '#ffffff22'};background:${k === key ? '#19f0ff22' : 'transparent'}">${p.name} · çözünürlük ×${p.dpr} · gölge ${p.shadow ? p.shadow : 'kapalı'} · parıltı ${p.bloom ? 'açık' : 'kapalı'}</button>`).join('')}
      <label style="display:block;margin-top:10px;cursor:pointer"><input type="checkbox" data-auto ${auto ? 'checked' : ''}> FPS düşerse kaliteyi otomatik azalt</label>
      <div style="opacity:.6;margin-top:10px">O: kapat · FPS: <span data-fps>–</span></div>`;
    el.querySelectorAll('button[data-q]').forEach((b) => b.addEventListener('click', () => apply(b.dataset.q)));
    el.querySelector('[data-auto]').addEventListener('change', (e) => { auto = e.target.checked; localStorage.setItem('pendik.auto', auto ? '1' : '0'); });
  }
  let auto = localStorage.getItem('pendik.auto') !== '0';
  G.perfOpen = () => el.style.display !== 'none';
  const toggle = (v = el.style.display === 'none') => { el.style.display = v ? 'block' : 'none'; G.modal = v || (G.story && G.story.dialog) || false; if (v) document.exitPointerLock?.(); };
  addEventListener('keydown', (e) => { if (e.code === 'KeyO' && !e.repeat && !(G.story && G.story.dialog) && !G.clinicOpen) toggle(); });

  // araç ayrıntı kademesi: 35 m ötesinde küçük parçalar gizlenir + gölge yok, 90 m ötesinde orta parçalar da gizlenir.
  // Yalnız kendi gizlediklerimizi geri açarız (oyunun gizlediği far/stop/eski gövde parçalarına dokunulmaz).
  const _ws = new THREE.Vector3();
  function vehLod(v, d2) {
    const tier = d2 > 90 * 90 ? 2 : d2 > 35 * 35 ? 1 : 0;
    let L = v._lod;
    if (!L || L.n !== v.root.children.length || L.skin !== v.skinName) {   // önbellek (skin değişince yeniden)
      if (L) restore(L);
      L = v._lod = { n: v.root.children.length, skin: v.skinName, tier: 0, small: [], mid: [], cast: [] };
      const ctl = [v.beam, v.siren].filter(Boolean), under = (o) => { for (let x = o; x && x !== v.root; x = x.parent) if (ctl.includes(x)) return true; return false; };   // görünürlüğünü oyunun yönettiği parçalar (far konisi, siren)
      v.root.traverse((o) => { if (!o.isMesh || !o.visible || o.userData.noLod || under(o)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        const r = g.boundingSphere.radius * o.getWorldScale(_ws).length() / 1.732;
        if (r < 0.3) L.small.push(o); else if (r < 0.7) L.mid.push(o); if (o.castShadow) L.cast.push(o); });
    }
    if (tier === L.tier) return;
    restore(L); L.tier = tier;
    if (tier >= 1) { for (const o of L.small) if (o.visible) { o.visible = false; o.userData.lodHid = true; } for (const o of L.cast) o.castShadow = false; }
    if (tier >= 2) for (const o of L.mid) if (o.visible) { o.visible = false; o.userData.lodHid = true; }
  }
  function restore(L) { for (const o of L.small) if (o.userData.lodHid) { o.visible = true; o.userData.lodHid = false; } for (const o of L.mid) if (o.userData.lodHid) { o.visible = true; o.userData.lodHid = false; } for (const o of L.cast) o.castShadow = true; L.tier = 0; }
  G.vehLodReset = (v) => { if (v && v._lod) { restore(v._lod); v._lod = null; } };

  // insan iskeletleri (~13 bin kemik) her karede yeniden hesaplanıyordu: 40 m içi her kare, 90 m'ye kadar 2 karede bir,
  // ötesi 4, görünmeyenler 8 karede bir (kademeli; animasyon zamanı birikir, kayma olmaz)
  let hf = 0;
  function thinHumans(cam) {
    hf++;
    for (const h of HUMANS) {
      let vis = h.visible, q = h.parent; while (q && q.parent) { if (!q.visible) vis = false; q = q.parent; }
      if (q !== G.scene) { h.matrixWorldAutoUpdate = true; h.userData.frz = false; h.userData.off = (h.userData.off || 0) + 1; if (h.userData.off > 900) HUMANS.delete(h); continue; }
      h.userData.off = 0;
      const e = h.matrixWorld.elements, dx = e[12] - cam.x, dz = e[14] - cam.z, d2 = dx * dx + dz * dz;
      const k = !vis ? 8 : d2 < 1600 ? 1 : d2 < 8100 ? 2 : 4, on = k === 1 || (hf + h.id) % k === 0;
      h.matrixWorldAutoUpdate = on; h.userData.frz = !on;
    }
  }
  apply(key, true);
  let t = 0, fpsT = 0, fpsN = 0, slow = 0;
  const c = new THREE.Vector3();
  return {
    get key() { return key; }, get dpr() { return Math.min(devicePixelRatio, q.dpr); }, apply, toggle,
    update(dt, cam) {
      fpsT += dt; fpsN++; thinHumans(cam);
      if (fpsT > 3) {
        const fps = fpsN / fpsT; fpsT = 0; fpsN = 0;
        const f = el.querySelector('[data-fps]'); if (f) f.textContent = Math.round(fps);
        if (auto && G.started && !G.modal) {
          slow = fps < 32 ? slow + 1 : 0;
          if (key === 'dusuk') slow = fps < 22 ? slow : 0;   // Düşük'te de çok yavaşsa Çok Düşük'e in
          if (slow >= 2 && key !== 'cokdusuk') { slow = 0; apply(key === 'yuksek' ? 'orta' : key === 'orta' ? 'dusuk' : 'cokdusuk', true, true); G.hud.toast('GRAFİK', `FPS düştü (${Math.round(fps)}) → kalite ${q.name}. O tuşu ile değiştir.`); }
        }
      }
      if ((t -= dt) > 0) return; t = 0.25;
      // hastane içi: kamera binaya 60 m'den uzaksa hiç çizilmez
      const dx = Math.max(HOSP.x0 - cam.x, 0, cam.x - HOSP.x1), dz = Math.max(HOSP.z0 - cam.z, 0, cam.z - HOSP.z1);
      const hv = Math.hypot(dx, dz) < 60;
      if (hv !== hospOn) { hospOn = hv; setVis(hosp, hv); }
      for (const s of shops) { const v = s.ctr.distanceTo(cam) - s.r < 45; if (v !== s.on) { s.on = v; setVis(s.list, v); } }
      // bölge parçaları: küçük eşya kalite mesafesinde, büyükler sisin her şeyi örttüğü ~450 m'de kesilir
      if (G.chunks) { const lim = Math.max(140, q.props * 1.6), far = Math.min(450, (q.far || 5000) - 20);
        for (const ch of G.chunks) { const d = ch.ctr.distanceTo(cam) - ch.r, v = d < (ch.small ? lim : far); if (v !== ch.on) { ch.on = v; ch.m.visible = v; } } }
      for (const v of G.vehicles) { const root = v.root; if (!root) continue; const d2 = c.copy(v.pos).sub(cam).lengthSq(); root.visible = v.driver === 'player' || d2 < q.veh * q.veh; if (root.visible) vehLod(v, v.driver === 'player' ? 0 : d2); }
      for (const p of G.peds) { if (p.root && !p.dead && p.root.parent === G.scene && !p.inCar && p.state !== 'car') p.root.visible = c.copy(p.pos).sub(cam).lengthSq() < q.ped * q.ped; }
    },
  };
}

// ---------- haritaya yayılmış tekrar eden parçaları bölgelere böl ----------
// Tek bir InstancedMesh bütün haritaya yayılınca ekranda küçük bir köşesi görünse bile tamamı çizilir (ayıklanamaz).
// Açılışta bir kez: her biri ~110 m'lik hücrelere bölünür; hücre kendi sınır küresini taşır → kamera dışındaysa ya da
// uzaktaysa hiç çizilmez. Oyun sırasında sıra numarasıyla güncellenen parçalar (trafik ışığı, hareketli olanlar) bölünmez.
export function chunkInstanced(roots, { cell = 110, skip = /^sig/ } = {}) {
  const chunks = [], m4 = new THREE.Matrix4(), p = new THREE.Vector3(), c = new THREE.Color();
  const list = [];
  for (const r of roots) if (r) r.traverse((o) => { if (o.isInstancedMesh && o.count >= 24 && !skip.test(o.name || '') && o.instanceMatrix.usage !== THREE.DynamicDrawUsage && !o.userData.noChunk) list.push(o); });
  for (const im of list) {
    const cells = new Map();
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z);
      const k = Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell); (cells.get(k) || cells.set(k, []).get(k)).push(i); }
    if (cells.size < 2 || Math.max(x1 - x0, z1 - z0) < cell * 1.5) continue;
    if (!im.geometry.boundingSphere) im.geometry.computeBoundingSphere();
    const small = im.geometry.boundingSphere.radius < 2;
    for (const idx of cells.values()) {
      const n = new THREE.InstancedMesh(im.geometry, im.material, idx.length);
      idx.forEach((i, j) => { im.getMatrixAt(i, m4); n.setMatrixAt(j, m4); if (im.instanceColor) { im.getColorAt(i, c); n.setColorAt(j, c); } });
      n.name = im.name; n.castShadow = im.castShadow; n.receiveShadow = im.receiveShadow; n.renderOrder = im.renderOrder; n.layers.mask = im.layers.mask;
      n.customDepthMaterial = im.customDepthMaterial; n.customDistanceMaterial = im.customDistanceMaterial; n.userData = { ...im.userData, chunk: true };
      n.position.copy(im.position); n.quaternion.copy(im.quaternion); n.scale.copy(im.scale); n.visible = im.visible;
      n.computeBoundingSphere(); im.parent.add(n);
      chunks.push({ m: n, small, ctr: n.boundingSphere.center.clone().applyMatrix4(im.matrixWorld), r: n.boundingSphere.radius, on: true });
    }
    im.parent.remove(im);
  }
  return chunks;
}
