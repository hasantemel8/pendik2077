// Gün/gece döngüsü (oyun saati, 24 oyun saati ≈ 24 dk) ve değişken hava (yağmurlu / açık).
// Dış mekân ışık değerlerini üretir; main.js iç mekân karışımını bunların üstüne yapar.
import * as THREE from 'three';
import { U } from './world.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = (h) => new THREE.Color(h);
const NIGHT = { hemiS: C(0x5f6a80), hemiG: C(0x33291f), fog: C(0x1a1c22), bg: C(0x0a0d14), moon: C(0xaebbd6) };
const DAY = { hemiS: C(0xcfe0f5), hemiG: C(0x7a6c58), fog: C(0xbfcad6), bg: C(0x9fb8d4), moon: C(0xfff2dc) };
const WET = { fog: C(0x8b939c), bg: C(0x6d747c) };

export function createWeather(G, { hemi, moon, scene }) {
  const out = { hemi: 1.5, fog: 0.0042, exp: 1.0, bth: 0.95, bs: 0.3 };
  let wet = 1, wetT = 1, stateT = 150 + Math.random() * 120, raining = true;
  const tmp = new THREE.Color();
  const W = {
    out,
    get day() { return U.uDay.value; }, get wet() { return wet; },
    get raining() { return raining; },
    set(r) { raining = r; wetT = r ? 1 : 0; stateT = 200 + Math.random() * 160; },
    update(dt) {
      // hava değişimi
      if ((stateT -= dt) <= 0) {
        raining = Math.random() < (raining ? 0.3 : 0.4);
        wetT = raining ? 1 : 0; stateT = 180 + Math.random() * 180;
        G.hud && G.hud.toast('HAVA', raining ? 'Bulutlar toplandı, yağmur başlıyor.' : (U.uDay.value > 0.5 ? 'Yağmur dindi, güneş açıyor.' : 'Yağmur dindi, gökyüzü açıldı.'));
      }
      wet += Math.sign(wetT - wet) * Math.min(Math.abs(wetT - wet), dt / 18);
      G.wetK = wet;
      // saat → gündüz katsayısı (06–08 doğuş, 18:30–20:30 batış)
      const hr = (23 + G.clock / 60) % 24;
      const day = ss(5.8, 7.8, hr) * (1 - ss(18.5, 20.5, hr));
      U.uDay.value = day; U.uNight.value = 1 - day * 0.92; U.uRain.value = wet * (G.rainDensity == null ? 1 : G.rainDensity);
      // dış ışıklar
      hemi.color.copy(NIGHT.hemiS).lerp(DAY.hemiS, day); hemi.groundColor.copy(NIGHT.hemiG).lerp(DAY.hemiG, day);
      moon.color.copy(NIGHT.moon).lerp(DAY.moon, day);
      moon.intensity = THREE.MathUtils.lerp(0.9, 3.2, day) * (1 - 0.55 * wet * day);
      tmp.copy(NIGHT.fog).lerp(DAY.fog, day); tmp.lerp(WET.fog, wet * day * 0.7); scene.fog.color.copy(tmp);
      tmp.copy(NIGHT.bg).lerp(DAY.bg, day); tmp.lerp(WET.bg, wet * day * 0.7); scene.background.copy(tmp);
      out.hemi = THREE.MathUtils.lerp(1.5, 2.3, day) * (1 - 0.2 * wet * day);
      out.fog = THREE.MathUtils.lerp(0.0042, 0.0024, day) + 0.0014 * wet * day;
      out.exp = THREE.MathUtils.lerp(1.0, 0.92, day);
      out.bth = THREE.MathUtils.lerp(0.95, 1.35, day);
      out.bs = THREE.MathUtils.lerp(0.3, 0.2, day);
    },
  };
  return W;
}
