// Harita kenarı: görünmez sınır duvarlarının ('bound' çarpışma kutuları) önüne görünür, içinden geçilmez bina sırası.
// Çarpışma zaten o kutularda; burada sınırın iç yüzüne tam oturan apartman blokları (denizde taş mendirek) çizilir,
// böylece oyuncu boşluğa değil bir binaya çarptığını görür. Tek birleşik geometri: 1 çizim çağrısı (+ mendirek).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEA } from './world.js';

const PAL = [0xd9c9a8, 0xc8b08a, 0xe6dccb, 0xb9a48a, 0xd4b59a, 0xa9b3a6, 0xc9cfd4, 0xe0c9b0, 0xb48c6e, 0xcfc2a2, 0xd8a98a, 0x9fb0b8];

function facadeTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  // bir kat (3 m) × iki pencere (her biri 3 m genişlik) — renk tepe noktası rengiyle çarpılır
  for (let fy = 0; fy < 2; fy++) for (let fx = 0; fx < 2; fx++) {
    const x = fx * 64, y = fy * 64;
    g.fillStyle = '#dcdcdc'; g.fillRect(x, y + 50, 64, 6);                 // kat silmesi
    g.fillStyle = fx === fy ? '#3b4650' : '#4a5560'; g.fillRect(x + 14, y + 12, 36, 32);   // cam
    g.fillStyle = '#6f7a82'; g.fillRect(x + 31, y + 12, 2, 32);
    g.fillStyle = '#efefef'; g.fillRect(x + 11, y + 43, 42, 4);            // denizlik
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildEdges(G, scene) {
  const W = G.world, H = (x, z) => (G.terrain ? G.terrain.h(x, z) : 0);
  let seed = 9173; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const bounds = W.colliders.filter((b) => b.tag === 'bound');
  const parts = [], rocks = [];
  const col = new THREE.Color();

  // UV'leri metre cinsinden ver (6 m = bir doku tekrarı → 2 pencere × 2 kat)
  function box(x0, x1, z0, z1, y0, y1, hex) {
    const w = x1 - x0, d = z1 - z0, h = y1 - y0;
    const g = new THREE.BoxGeometry(w, h, d).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      const sx = ay > 0.5 ? 0 : ax > 0.5 ? d : w;              // çatı: düz renk (pencere yok)
      uv.setXY(i, uv.getX(i) * sx / 6, ay > 0.5 ? 0.02 : uv.getY(i) * h / 6);
    }
    col.set(hex).offsetHSL(0, (r() - 0.5) * 0.06, (r() - 0.5) * 0.08);
    const c = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) { const roof = Math.abs(n.getY(i)) > 0.5; c[i * 3] = col.r * (roof ? 0.55 : 1); c[i * 3 + 1] = col.g * (roof ? 0.55 : 1); c[i * 3 + 2] = col.b * (roof ? 0.55 : 1); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    parts.push(g);
  }

  for (const b of bounds) {
    const thinX = b.x1 - b.x0 < b.z1 - b.z0;
    // iç yüz (oynanan alana bakan taraf): x-ince kutular için merkeze doğru; z-ince kutular için tepe bölgesine (kuzeye) ya da şehre doğru
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    const inX = thinX ? (cx > 0 ? -1 : 1) : 0, inZ = thinX ? 0 : (b.inZ || (cz < -900 ? 1 : -1));
    const a0 = thinX ? b.z0 : b.x0, a1 = thinX ? b.z1 : b.x1;
    const face = thinX ? (inX < 0 ? b.x0 : b.x1) : (inZ < 0 ? b.z0 : b.z1);
    let t = a0;
    while (t < a1 - 2) {
      const w = Math.min(a1 - t, 16 + r() * 22), dep = 14 + r() * 12;
      const m = t + w / 2;
      const mx = thinX ? face : m, mz = thinX ? m : face;
      if (mz > SEA - 3 && thinX) {                            // denizde: taş mendirek
        rocks.push([mx - inX * 2.5, mz, w]);
        t += w; continue;
      }
      // dış yöne doğru derinlik
      const ox = -inX, oz = -inZ;
      const fx0 = thinX ? Math.min(face, face + ox * dep) : t, fx1 = thinX ? Math.max(face, face + ox * dep) : t + w;
      const fz0 = thinX ? t : Math.min(face, face + oz * dep), fz1 = thinX ? t + w : Math.max(face, face + oz * dep);
      const g0 = Math.min(H(fx0, fz0), H(fx1, fz0), H(fx0, fz1), H(fx1, fz1), H((fx0 + fx1) / 2, (fz0 + fz1) / 2));
      const hills = G.terrain && G.terrain.inHills && G.terrain.inHills(mx + inX * 3, mz + inZ * 3);
      const hgt = (hills ? 15 + r() * 21 : 27 + r() * 45);   // tepede alçak siteler, şehir kenarında yüksek bloklar
      const y0 = g0 - 3, y1 = Math.max(...[H(fx0, fz0), H(fx1, fz0), H(fx0, fz1), H(fx1, fz1)]) + Math.round(hgt / 3) * 3;
      // iç yüz tam sınıra otursun (5 cm içeride: z-kavgası yok, boşluk yok)
      const eps = 0.05;
      if (thinX) box(inX < 0 ? fx0 - eps : fx0, inX < 0 ? fx1 : fx1 + eps, fz0, fz1, y0, y1, PAL[(r() * PAL.length) | 0]);
      else box(fx0, fx1, inZ < 0 ? fz0 - eps : fz0, inZ < 0 ? fz1 : fz1 + eps, y0, y1, PAL[(r() * PAL.length) | 0]);
      t += w + (r() < 0.25 ? 0.6 : 0);                         // arada ince derz; geçit yok
    }
  }

  const out = new THREE.Group(); out.name = 'edges';
  if (parts.length) {
    const geo = mergeGeometries(parts); parts.forEach((g) => g.dispose());
    const mat = new THREE.MeshStandardMaterial({ map: facadeTex(), vertexColors: true, roughness: 0.88, metalness: 0.02 });
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; out.add(mesh);
  }
  if (rocks.length) {
    const rg = new THREE.DodecahedronGeometry(1.6, 0), rm = new THREE.MeshStandardMaterial({ color: 0x8d8a83, roughness: 1, flatShading: true });
    const n = rocks.reduce((s, q) => s + Math.ceil(q[2] / 1.8) * 2, 0), im = new THREE.InstancedMesh(rg, rm, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    let k = 0;
    for (const [x, z, w] of rocks) for (let i = 0; i < Math.ceil(w / 1.8); i++) for (let j = 0; j < 2; j++) {
      E.set(r() * 3, r() * 3, r() * 3); Q.setFromEuler(E); const s = 1 + r() * 0.8;
      M.compose(new THREE.Vector3(x + (j - 0.5) * 2.6 + (r() - 0.5), -0.6 + r() * 1.6 + j * 0.8, z - w / 2 + i * 1.8), Q, new THREE.Vector3(s, s * 0.8, s)); im.setMatrixAt(k++, M);
    }
    im.count = k; out.add(im);
  }
  out.updateMatrixWorld(true); scene.add(out);
  return { group: out, count: parts.length };
}
