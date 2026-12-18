// Performans: uzak iç mekânları/araçları/yayaları çizme, kalite ön ayarları (Düşük/Orta/Yüksek), O tuşu ile ayar paneli.
// Not: ışıkları asla gizleme — ışık sayısı değişirse three.js bütün materyalleri yeniden derler (takılma yapar).
import * as THREE from 'three';
import { HOSP } from './interior.js';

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

  apply(key, true);
  let t = 0, fpsT = 0, fpsN = 0, slow = 0;
  const c = new THREE.Vector3();
  return {
    get key() { return key; }, apply, toggle,
    update(dt, cam) {
      fpsT += dt; fpsN++;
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
      for (const v of G.vehicles) { const root = v.root; if (root) root.visible = v.driver === 'player' || c.copy(v.pos).sub(cam).lengthSq() < q.veh * q.veh; }
      for (const p of G.peds) { if (p.root && !p.dead && p.root.parent === G.scene && !p.inCar && p.state !== 'car') p.root.visible = c.copy(p.pos).sub(cam).lengthSq() < q.ped * q.ped; }
    },
  };
}
