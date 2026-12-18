// Işık havuzu + shader ön derleme.
//
// Sorun: three.js her malzemenin shader'ını sahnedeki görünür ışık SAYISINA göre derler (Windows'ta ANGLE/D3D11 ile tek
// shader 0,2–0,5 sn). Bir silah parlaması, molotof ateşi, uzaktaki bir dükkân lambası görünür olup kaybolunca sayı
// değişir ve ekrandaki bütün malzemeler yeniden derlenir: saniyelerce donma. Işık sayısı arttıkça her derleme de uzar.
//
// Çözüm: oyunun bütün nokta ışıkları "sanal": kendi katmanları kapatılır, three.js onları hiç saymaz. Sahnede sabit
// sayıda (POOL) gerçek ışık var; her kare kameraya en çok etki eden sanal ışıkların konum/renk/şiddeti bunlara kopyalanır.
// Shader'ın gördüğü ışık sayısı hiç değişmez → oyun içinde ışıktan kaynaklı derleme yok; az ışık → hızlı derleme ve çizim.
// Ek olarak sahneye sonradan eklenen ve hiç çizilmemiş malzemesi olan nesne, shader'ı arka planda derlenene dek gizlenir.
import * as THREE from 'three';

const POOL = 8;

export function createLightGuard(G) {
  const scene = G.scene, renderer = G.renderer, props = renderer.properties;
  const virt = [], pool = [], spots = { real: [], pad: [], target: 0 };
  let dirty = true, enabled = false;
  const mine = (o) => o.userData && o.userData.__lg;
  const hasLight = (o) => { let f = false; o.traverse((c) => { if (!f && (c.isPointLight || c.isSpotLight) && !mine(c)) f = true; }); return f; };

  for (let i = 0; i < POOL; i++) {
    const l = new THREE.PointLight(0x000000, 0, 1, 2); l.userData.__lg = true; l.castShadow = false; l.position.set(0, -1000, 0);
    scene.add(l); pool.push(l);
  }

  function rescan() {
    virt.length = 0; spots.real.length = 0;
    scene.traverse((o) => {
      if (mine(o)) return;
      if (o.isPointLight && !o.castShadow) { o.layers.mask = 0; virt.push(o); }   // sanal: three.js saymaz
      else if (o.isSpotLight) spots.real.push(o);
    });
    dirty = false;
  }
  const seen = (o) => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q === scene) return true; } return false; };
  const _p = new THREE.Vector3(), cand = [];
  function update() {
    if (dirty) rescan();
    const cam = G.camera.position;
    cand.length = 0;
    for (const o of virt) {
      if (!(o.intensity > 0) || !seen(o)) continue;
      o.getWorldPosition(_p);
      const d = _p.distanceTo(cam), R = o.distance > 0 ? o.distance : 60;
      if (d > R + 45) continue;   // menzili kameraya hiç ulaşmayan ışık ekranda da etkisiz sayılır
      const lum = o.intensity * (o.color.r + o.color.g + o.color.b);
      cand.push({ o, s: lum / (1 + d * d * 0.02) * (d < R ? 1 : 0.3), x: _p.x, y: _p.y, z: _p.z });
    }
    cand.sort((a, b) => b.s - a.s);
    for (let i = 0; i < POOL; i++) {
      const l = pool[i], c = cand[i];
      if (!c) { l.intensity = 0; continue; }
      l.position.set(c.x, c.y, c.z); l.color.copy(c.o.color); l.intensity = c.o.intensity; l.distance = c.o.distance; l.decay = c.o.decay;
    }
    // spot ışıkları azdır: sayıyı en yüksek görülen değerde sabit tut (eksiği sönük yer tutucu)
    let n = 0; for (const o of spots.real) if (seen(o)) n++;
    if (n > spots.target) spots.target = n;
    while (spots.pad.length < spots.target) { const s = new THREE.SpotLight(0x000000, 0, 0.01); s.userData.__lg = true; s.position.set(0, -1000, 0); scene.add(s, s.target); spots.pad.push(s); }
    for (let i = 0; i < spots.pad.length; i++) spots.pad[i].visible = i < spots.target - n;
  }

  // sahneye sonradan eklenen nesne: hiç çizilmemiş malzemesi varsa, o MALZEME shader'ı paralel derlenene dek çizilmez
  // (material.visible). Nesnenin kendisine dokunulmaz: ışın testleri (mermi, oturuş ölçümü) ve oyun kodunun visible'ı etkilenmez.
  // Hiç çizilmemiş malzeme yalnız yeni nesnelerde olabilir; başka bir şeyi gizlemez.
  const pending = new Set(); let warmN = 0;
  const inScene = (o) => { for (let q = o; q; q = q.parent) if (q === scene) return true; return false; };
  const isFresh = (m) => m && m.visible && !m.userData.__warm && !props.get(m).currentProgram;
  function warm(x) {
    if (!renderer.compileAsync || x.isLight) return;
    const ms = []; x.traverse((c) => { if (c.material) for (const m of [].concat(c.material)) if (isFresh(m) && !ms.includes(m)) ms.push(m); });
    if (!ms.length) return;
    for (const m of ms) { m.userData.__warm = true; m.visible = false; }
    pending.add(x); warmN++;
    const done = () => { pending.delete(x); for (const m of ms) if (m.userData.__warm) { m.userData.__warm = false; m.visible = true; } };
    let p; try { p = renderer.compileAsync(x, G.camera, scene); } catch (e) { done(); return; }
    Promise.race([p, new Promise((r) => setTimeout(r, 5000))]).catch(() => {}).finally(done);
  }
  G.warmShaders = warm;

  const A = THREE.Object3D.prototype.add, R = THREE.Object3D.prototype.remove;
  THREE.Object3D.prototype.add = function (...o) {
    for (const x of o) if (x && x.isObject3D && hasLight(x)) dirty = true;
    const r = A.apply(this, o);
    if (enabled && inScene(this)) for (const x of o) if (x && x.isObject3D && x.parent === this) { if (dirty) rescan(); warm(x); }
    return r;
  };
  THREE.Object3D.prototype.remove = function (...o) { for (const x of o) if (x && x.isObject3D && hasLight(x)) dirty = true; return R.apply(this, o); };

  // çizimden hemen önce: görünür nesnelerde hiç derlenmemiş malzeme kaldıysa (sonradan malzemesi değişen nesne) onu da
  // arka planda derlenene dek gizle. Her karede yalnız malzeme başına bir WeakMap bakışı: ucuz.
  const sweep = (o) => {
    if (!o.visible) return;
    const m = o.material;
    if (m) { if (m.isMaterial) { if (isFresh(m)) warm(o); } else for (const x of m) if (isFresh(x)) { warm(o); break; } }
    const ch = o.children; for (let i = 0; i < ch.length; i++) sweep(ch[i]);
  };
  let sweepMs = 0;
  function preRender() { if (!enabled) return; const t = performance.now(); sweep(scene); sweepMs = sweepMs * 0.95 + (performance.now() - t) * 0.05; }
  function prime() { rescan(); update(); enabled = true; }
  return { update: () => { update(); preRender(); }, prime, get count() { return { virtual: virt.length, pool: POOL, spots: spots.target, sweepMs: +sweepMs.toFixed(2), warmN, pending: pending.size }; } };
}
