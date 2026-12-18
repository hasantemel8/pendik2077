// Kodla kurulan araç gövdeleri: gerçek ölçülerden yan profil → pahlı ekstrüzyon (pürüzsüz sac, keskin hat),
// ayrı cam / far / stop / tampon / ızgara / ayna / kapı çizgisi / plaka. Hayali modeller; logo ve marka yok.
// Eksenler: +z ön, +y yukarı, x genişlik. Tekerlekleri oyunun kendi tekerlekleri (assets.js SKINS) oturur.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// L uzunluk, W genişlik, H yükseklik, f/r aks z, rad lastik, clr taban, belt kemer, hood ön kaput yüksekliği,
// ws ön cam dibi z, rf/rr tavan ön/arka z, rw arka cam dibi z, deck bagaj kapağı yüksekliği, type gövde tipi
export const CAR_SPECS = {
  sedan:  { L: 4.35, W: 1.66, H: 1.42, f: 1.3, r: -1.306, rad: 0.3, clr: 0.2, belt: 0.86, hood: 0.8, ws: 0.62, rf: 0.12, rr: -0.95, rw: -1.42, deck: 0.86, type: 'sedan',
            paint: 0xe9e7e0, trim: 'chrome', grille: 'bars' },
  sedan2: { L: 4.35, W: 1.66, H: 1.42, f: 1.19, r: -1.266, rad: 0.3, clr: 0.2, belt: 0.86, hood: 0.8, ws: 0.6, rf: 0.1, rr: -0.95, rw: -1.4, deck: 0.86, type: 'sedan',
            paint: 0x6a1820, trim: 'chrome', grille: 'bars' },
  hatch:  { L: 4.0, W: 1.74, H: 1.46, f: 1.002, r: -1.302, rad: 0.31, clr: 0.16, belt: 0.92, hood: 0.84, ws: 0.72, rf: 0.0, rr: -1.62, rw: -1.9, deck: 0.92, type: 'hatch',
            paint: 0xf2c218, roof: 0x141518, trim: 'black', grille: 'mesh' },
  turbo:  { L: 4.55, W: 1.96, H: 1.26, f: 1.196, r: -1.567, rad: 0.33, clr: 0.12, belt: 0.74, hood: 0.62, ws: 0.6, rf: -0.25, rr: -0.95, rw: -1.95, deck: 0.82, type: 'sport',
            paint: 0xf0640e, trim: 'black', grille: 'mesh', wing: true },
  gt:     { L: 4.5, W: 1.9, H: 1.3, f: 1.1, r: -1.661, rad: 0.33, clr: 0.13, belt: 0.78, hood: 0.66, ws: 0.55, rf: -0.25, rr: -0.95, rw: -1.95, deck: 0.84, type: 'sport',
            paint: 0x1b3592, trim: 'black', grille: 'mesh', wing: true, stripes: 0xf4f4f4 },
  pikap:  { L: 5.2, W: 1.84, H: 1.8, f: 1.431, r: -1.466, rad: 0.35, clr: 0.3, belt: 1.12, hood: 1.04, ws: 0.95, rf: 0.38, rr: -0.62, rw: -0.72, deck: 1.12, type: 'pikap',
            paint: 0xeceeee, trim: 'black', grille: 'bars' },
  wagon:  { L: 4.7, W: 1.7, H: 1.48, f: 1.284, r: -1.326, rad: 0.3, clr: 0.2, belt: 0.88, hood: 0.82, ws: 0.72, rf: 0.18, rr: -2.05, rw: -2.28, deck: 0.88, type: 'wagon',
            paint: 0xc4a27e, trim: 'chrome', grille: 'bars', rails: true },
  suv:    { L: 4.6, W: 1.85, H: 1.72, f: 1.125, r: -1.328, rad: 0.35, clr: 0.24, belt: 1.08, hood: 1.0, ws: 0.95, rf: 0.28, rr: -1.95, rw: -2.18, deck: 1.08, type: 'suv',
            paint: 0x2c4732, trim: 'black', grille: 'mesh', rails: true },
};

const M = {};
function mats(s) {
  const k = s.paint + ':' + (s.roof || 0);
  if (M[k]) return M[k];
  const o = (M[k] = {
    paint: new THREE.MeshPhysicalMaterial({ name: 'paint', color: s.paint, roughness: 0.32, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06 }),
    roof: new THREE.MeshPhysicalMaterial({ name: s.roof != null ? 'roof' : 'paint', color: s.roof ?? s.paint, roughness: 0.32, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1014, roughness: 0.04, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.4, side: THREE.DoubleSide }),
    black: new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.62, metalness: 0.1 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xd6d9dd, roughness: 0.18, metalness: 1 }),
    head: new THREE.MeshStandardMaterial({ color: 0xf4f2ea, roughness: 0.1, metalness: 0.3, emissive: 0xfff3d8, emissiveIntensity: 0.55 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x8a0a0a, roughness: 0.2, metalness: 0.1, emissive: 0xc00000, emissiveIntensity: 0.6 }),
    amber: new THREE.MeshStandardMaterial({ color: 0xf08a10, roughness: 0.2, emissive: 0x803000, emissiveIntensity: 0.4 }),
    plate: new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: 0.5 }),
    seam: new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.8 }),
  });
  for (const [n, mt] of Object.entries(o)) if (mt && mt.isMaterial && !mt.name) mt.name = n;   // isabet bölgesi tanınsın (cam = 'glass')
  return o;
}

// (z,y) profilini x boyunca w genişliğinde, pahlı ekstrüde et; x merkezli
function extrude(pts, w, bevel, holes = []) {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z, y))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: w - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelOffset: -bevel * 0.9, bevelSegments: 4, curveSegments: 10 });
  g.rotateY(-Math.PI / 2); g.translate(w / 2 - bevel, 0, 0);
  g.computeVertexNormals(); return g;
}
const arc = (zc, yc, R, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [zc + Math.cos(a) * R, yc + Math.sin(a) * R]; });
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

export function buildCar(name) {
  const s = CAR_SPECS[name], m = mats(s), out = new THREE.Group();
  const { L, W, H, clr, belt, hood, ws, rf, rr, rw, deck } = s, zf = L / 2, zr = -L / 2, R = s.rad + 0.07;
  // sürücü koltuğu: alçak gövdede (spor) koltuk aşağıda, oturan başın tepesi tavanın altında kalır (oturan boy ≈ 1.22 m)
  { const st = new THREE.Object3D(); st.name = 'seat_driver'; st.position.set(W * 0.22, Math.min(0.2, H - 1.22), L * 0.02); out.add(st); }
  const add = (geo, mat, cast = true) => { const me = new THREE.Mesh(geo, mat); me.castShadow = cast; me.receiveShadow = true; me.userData.keep = true; out.add(me); return me; };

  // ---- alt gövde: taban + çamurluk kavisleri (tekerlek yuvası kesik), kaput, bagaj ----
  const yA = s.rad;   // aks yüksekliği
  const archDz = Math.sqrt(Math.max(0.01, R * R - (clr - yA) ** 2)), a0 = Math.asin((clr - yA) / R);
  const low = [];
  low.push([zr + 0.14, clr]);
  low.push([s.r - archDz, clr]); low.push(...arc(s.r, yA, R, Math.PI - a0, a0, 16).slice(1, -1)); low.push([s.r + archDz, clr]);
  low.push([s.f - archDz, clr]); low.push(...arc(s.f, yA, R, Math.PI - a0, a0, 16).slice(1, -1)); low.push([s.f + archDz, clr]);
  low.push([zf - 0.12, clr]);
  const sport = s.type === 'sport';
  // ön yüz
  low.push([zf, clr + 0.14], [zf + 0.01, hood - (sport ? 0.2 : 0.12)], [zf - (sport ? 0.25 : 0.1), hood]);
  // kaput → ön cam dibi
  low.push([ws + 0.12, belt + (sport ? 0.02 : 0.03)], [ws, belt]);
  // kemer → arka
  if (s.type === 'pikap') {
    low.push([rr, belt]);                                    // kabin arkası
    low.push([zr + 0.06, deck], [zr, deck - 0.06]);         // kasa kenarı
  } else if (s.type === 'sedan' || sport) {
    low.push([rw, belt + (sport ? 0.02 : 0)], [zr + 0.25, deck + 0.02], [zr + 0.04, deck - 0.05]);
  } else {
    low.push([rw, belt], [zr + 0.05, belt - 0.03]);
  }
  low.push([zr - 0.01, clr + 0.18], [zr + 0.08, clr]);
  const bev = 0.07;
  add(extrude(low, W, bev), m.paint);

  // ---- kabin (cam evi): daralan üst gövde ----
  const cw = W * (sport ? 0.8 : 0.86), top = H;
  let cab;
  if (sport) cab = [[ws, belt], [rf, top], [rf - 0.35, top + 0.005], [rr, top - 0.06], [rw, belt + 0.02]];
  else if (s.type === 'sedan') cab = [[ws, belt], [rf, top], [rr + 0.12, top], [rr - 0.12, top - 0.05], [rw, belt]];
  else if (s.type === 'pikap') cab = [[ws, belt], [rf, top], [rr + 0.05, top], [rr, top - 0.04], [rr - 0.02, belt]];
  else cab = [[ws, belt], [rf, top], [rr + 0.1, top], [rr - 0.04, top - 0.06], [rw, belt]];
  add(extrude(cab, cw, 0.06), m.roof);

  // ---- camlar: kabinin yüzeyine oturan ince paneller ----
  const inset = (pts, d) => {   // çokgeni merkeze doğru d kadar daralt (basit: ağırlık merkezine ölçek)
    const cz = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    return pts.map(([z, y]) => { const dz = z - cz, dy = y - cy, l = Math.hypot(dz, dy) || 1; return [z - dz / l * d, y - dy / l * d]; });
  };
  const side = inset(cab, 0.075);
  // yan camı B direğinden ikiye böl
  const zb = sport ? (ws + rw) / 2 + 0.1 : (ws + rr) / 2 + 0.05, sideA = [], sideB = [];
  const clipZ = (poly, zc, keepFront) => {
    const res = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], ip = keepFront ? p[0] >= zc : p[0] <= zc, iq = keepFront ? q[0] >= zc : q[0] <= zc;
      if (ip) res.push(p); if (ip !== iq) { const t = (zc - p[0]) / (q[0] - p[0]); res.push([zc, p[1] + (q[1] - p[1]) * t]); } } return res; };
  sideA.push(...clipZ(side, zb + 0.06, true)); sideB.push(...clipZ(side, zb - 0.06, false));
  const doorGlass = sideA.length > 2 ? new THREE.ShapeGeometry(new THREE.Shape(sideA.map(([z, y]) => new THREE.Vector2(z, y)))).rotateY(-Math.PI / 2) : null;
  for (const poly of [sideB]) if (poly.length > 2) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([z, y]) => new THREE.Vector2(z, y))));
    for (const sd of [-1, 1]) { const gg = g.clone().rotateY(-Math.PI / 2); gg.translate(sd * (cw / 2 + 0.004), 0, 0); add(gg, m.glass, false); }
  }
  // ön ve arka cam: kabinin eğik kenarlarına yaslanan dörtgen
  const pane = (p0, p1, wdt, mat) => {
    const [z0, y0] = p0, [z1, y1] = p1, len = Math.hypot(z1 - z0, y1 - y0);
    const g = new THREE.PlaneGeometry(wdt, len - 0.08); g.rotateX(-Math.PI / 2 + Math.atan2(y1 - y0, z1 - z0) * (z1 > z0 ? 1 : -1));
    const n = new THREE.Vector2(-(y1 - y0), z1 - z0).normalize().multiplyScalar(z1 > z0 ? 0.012 : -0.012);
    g.translate(0, (y0 + y1) / 2 + Math.abs(n.y), (z0 + z1) / 2 + n.x); return add(g, mat, false);
  };
  { const w2 = cw - 0.12;
    const fs = new THREE.Vector3(0, cab[0][1], cab[0][0]), fe = new THREE.Vector3(0, cab[1][1], cab[1][0]);
    const glassQuad = (a, b, outward) => { const g = new THREE.PlaneGeometry(w2, a.distanceTo(b) - 0.1); const mid = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a).normalize();
      const me = add(g, m.glass, false); const nrm = new THREE.Vector3(0, -dir.z, dir.y).multiplyScalar(outward); me.position.copy(mid).addScaledVector(nrm, 0.012);
      me.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0).multiplyScalar(outward), dir.clone().multiplyScalar(1), nrm.clone().normalize())); };
    glassQuad(fs, fe, 1);
    if (s.type !== 'pikap') { const n = cab.length; glassQuad(new THREE.Vector3(0, cab[n - 1][1], cab[n - 1][0]), new THREE.Vector3(0, cab[n - 2][1], cab[n - 2][0]), -1); }
    else glassQuad(new THREE.Vector3(0, belt + 0.05, rr - 0.015), new THREE.Vector3(0, top - 0.06, rr - 0.015), -1);
  }

  // ---- ön yüz: farlar, ızgara, tampon, plaka ----
  const fy = hood - (sport ? 0.23 : 0.13), lw = sport ? 0.42 : s.type === 'sedan' || s.type === 'wagon' ? 0.32 : 0.38;
  const geo = { black: [], chrome: [], head: [], tail: [], amber: [], plate: [], seam: [] };
  let doorSpan = null, rearSpan = null;
  for (const sd of [-1, 1]) {
    geo.head.push(box(lw, sport ? 0.08 : 0.15, 0.06, sd * (W / 2 - lw / 2 - 0.08), fy, zf - 0.02));
    if (s.type === 'sedan' || s.type === 'wagon') geo.amber.push(box(0.09, 0.12, 0.06, sd * (W / 2 - 0.06), fy, zf - 0.03));
    // stoplar
    const ty = s.type === 'sedan' || sport ? deck - 0.12 : belt - 0.05, tw = sport ? 0.5 : s.type === 'suv' || s.type === 'hatch' ? 0.22 : 0.36, th = s.type === 'suv' || s.type === 'hatch' || s.type === 'wagon' ? 0.3 : 0.14;
    geo.tail.push(box(tw, th, 0.06, sd * (W / 2 - tw / 2 - 0.06), ty - th / 2 + 0.06, zr + 0.02));
    // aynalar
    geo[s.trim === 'chrome' ? 'chrome' : 'black'].push(box(0.07, 0.04, 0.05, sd * (cw / 2 + 0.06), belt + 0.06, ws - 0.04));
    const mir = box(0.1, 0.11, 0.16, sd * (cw / 2 + 0.14), belt + 0.13, ws - 0.06); (s.trim === 'chrome' ? geo.black : geo.black).push(mir);
    // kapı aralıkları + kollar (her iki yanda)
    const xs = sd * (W / 2 + 0.002), doorF = ws - 0.02, doorB = s.type === 'pikap' || sport ? (sport ? rw + 0.4 : rr + 0.02) : rr + 0.05, lowY = clr + 0.14, hiY = belt + 0.02;
    const cuts = sport ? [doorF, (doorF + doorB) / 2 + 0.15] : [doorF, zb, doorB];
    for (const zc of cuts) geo.seam.push(box(0.012, hiY - lowY, 0.012, xs, (hiY + lowY) / 2, zc));
    geo.seam.push(box(0.012, 0.012, cuts[0] - cuts[cuts.length - 1], xs, lowY, (cuts[0] + cuts[cuts.length - 1]) / 2));
    doorSpan = [cuts[0], cuts[1]]; rearSpan = cuts.length > 2 ? [cuts[1], cuts[2]] : null;
    for (let i = 1; i < cuts.length - 1; i++) geo[s.trim === 'chrome' ? 'chrome' : 'black'].push(box(0.03, 0.035, 0.16, sd * (W / 2 + 0.01), belt - 0.07, cuts[i] - 0.2));
    if (s.trim === 'chrome') geo.chrome.push(box(0.02, 0.035, Math.abs(cuts[0] - cuts[cuts.length - 1]) + 0.6, sd * (W / 2 + 0.006), clr + 0.32, (cuts[0] + cuts[cuts.length - 1]) / 2));
  }
  // ızgara
  const gw = W - 2 * lw - 0.3;
  if (s.grille === 'bars') { geo.black.push(box(gw, 0.17, 0.04, 0, fy, zf - 0.005)); for (let k = 0; k < 4; k++) geo.chrome.push(box(gw, 0.012, 0.02, 0, fy - 0.06 + k * 0.04, zf + 0.012)); }
  else geo.black.push(box(gw * (sport ? 1.15 : 1), sport ? 0.2 : 0.22, 0.05, 0, sport ? clr + 0.22 : fy - 0.03, zf - 0.005));
  // tamponlar
  const bm = s.trim === 'chrome' ? 'chrome' : 'black';
  geo[bm].push(box(W + 0.02, 0.1, 0.12, 0, clr + 0.12, zf - 0.02)); geo[bm].push(box(W + 0.02, 0.1, 0.12, 0, clr + 0.12, zr + 0.05));
  if (s.trim === 'chrome') { geo.black.push(box(W - 0.1, 0.04, 0.06, 0, clr + 0.04, zf - 0.06)); geo.black.push(box(W - 0.1, 0.04, 0.06, 0, clr + 0.04, zr + 0.08)); }
  // plakalar (yazısız, beyaz)
  geo.plate.push(box(0.52, 0.12, 0.02, 0, clr + 0.24, zf + 0.045)); geo.plate.push(box(0.52, 0.12, 0.02, 0, clr + 0.3, zr - 0.005));
  geo.black.push(box(0.04, 0.12, 0.021, -0.25, clr + 0.24, zf + 0.047));   // TR mavi bant yerine koyu şerit (logo yok)
  // pikap kasası iç boşluğu, tavan rayı, spoyler/kanat, şeritler
  if (s.type === 'pikap') { geo.black.push(box(W - 0.2, 0.04, -rr + zr + 0.14, 0, deck - 0.34, (rr - 0.05 + zr + 0.1) / 2)); for (const sd of [-1, 1]) geo.black.push(box(0.06, 0.06, -(rr - zr) + 0.1, sd * (W / 2 - 0.05), deck + 0.005, (rr + zr) / 2)); }
  if (s.rails) for (const sd of [-1, 1]) geo.black.push(box(0.05, 0.05, (rf - rr) * 0.9, sd * (cw / 2 - 0.12), H + 0.03, (rf + rr) / 2));
  if (s.wing) { geo.black.push(box(W * 0.86, 0.025, 0.28, 0, deck + 0.32, zr + 0.22)); for (const sd of [-1, 1]) geo.black.push(box(0.03, 0.3, 0.12, sd * 0.45, deck + 0.17, zr + 0.24)); }
  if (s.type === 'hatch') geo.black.push(box(cw * 0.8, 0.03, 0.18, 0, H - 0.02, rr - 0.04));
  for (const [k, list] of Object.entries(geo)) if (list.length) add(mergeGeometries(list), m[k], k !== 'seam' && k !== 'plate');
  if (s.stripes) {
    const st = new THREE.MeshPhysicalMaterial({ color: s.stripes, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
    for (const sd of [-1, 1]) {
      const hoodS = extrude([[ws + 0.1, belt + 0.035], [zf - 0.24, hood + 0.008], [zf - 0.2, hood - 0.002], [ws + 0.14, belt + 0.025]], 0.14, 0.002); hoodS.translate(sd * 0.13, 0.004, 0); add(hoodS, st, false);
      const roofS = box(0.14, 0.006, rf - rr + 0.1, sd * 0.13, top + 0.004, (rf + rr) / 2 - 0.15); add(roofS, st, false);
    }
  }
  // ---- ÖN KAPILAR: menteşe ön kenarda, ayrı pivot (door_FL +x, door_FR -x); vehicles.js açar/kapatır ----
  {
    const [zF, zB] = doorSpan, lowY = clr + 0.14, hiY = belt + 0.02, dl = zF - zB;
    const dark = m.cav || (m.cav = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.85, side: THREE.DoubleSide }));
    const trimIn = m.din || (m.din = new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.8 }));
    for (const sd of [1, -1]) {
      // gövdedeki kapı boşluğu (kapı kapalıyken görünmez, açılınca koyu iç görünür)
      const cav = add(new THREE.PlaneGeometry(dl - 0.02, hiY - lowY - 0.02).rotateY(sd * Math.PI / 2).translate(sd * (W / 2 + 0.003), (hiY + lowY) / 2, (zF + zB) / 2), dark, false);
      const piv = new THREE.Group(); piv.name = sd > 0 ? 'door_FL' : 'door_FR'; piv.position.set(sd * (W / 2 + 0.004), 0, zF); out.add(piv);
      const put = (g, mat, cast = true) => { const me = new THREE.Mesh(g, mat); me.castShadow = cast; me.receiveShadow = true; me.userData.keep = true; piv.add(me); return me; };
      // dış sac (hafif pahlı), iç döşeme, cam, kol, ayna kapıda
      put(new THREE.BoxGeometry(0.035, hiY - lowY - 0.008, dl - 0.012).translate(sd * 0.0175, (hiY + lowY) / 2, -dl / 2), m.paint);
      put(new THREE.BoxGeometry(0.02, hiY - lowY - 0.06, dl - 0.08).translate(-sd * 0.012, (hiY + lowY) / 2, -dl / 2), trimIn, false);
      if (doorGlass) { const gg = doorGlass.clone(); gg.translate(sd * (cw / 2 + 0.004) - sd * (W / 2 + 0.004), 0, -zF); put(gg, m.glass, false); }
      put(box(0.03, 0.035, 0.16, sd * 0.04, belt - 0.07, -0.2), s.trim === 'chrome' ? m.chrome : m.black);
    }
    // ---- ARKA KAPILAR (4 kapılı gövdeler): menteşe kapının ön kenarında (door_RL +x, door_RR -x); ekip bunlardan biner ----
    if (rearSpan) {
      const [rF, rB] = rearSpan, rl = rF - rB;
      for (const sd of [1, -1]) {
        add(new THREE.PlaneGeometry(rl - 0.02, hiY - lowY - 0.02).rotateY(sd * Math.PI / 2).translate(sd * (W / 2 + 0.003), (hiY + lowY) / 2, (rF + rB) / 2), dark, false);
        const piv = new THREE.Group(); piv.name = sd > 0 ? 'door_RL' : 'door_RR'; piv.position.set(sd * (W / 2 + 0.004), 0, rF); out.add(piv);
        const put = (g, mat, cast = true) => { const me = new THREE.Mesh(g, mat); me.castShadow = cast; me.receiveShadow = true; me.userData.keep = true; piv.add(me); return me; };
        put(new THREE.BoxGeometry(0.035, hiY - lowY - 0.008, rl - 0.012).translate(sd * 0.0175, (hiY + lowY) / 2, -rl / 2), m.paint);
        put(new THREE.BoxGeometry(0.02, hiY - lowY - 0.06, rl - 0.08).translate(-sd * 0.012, (hiY + lowY) / 2, -rl / 2), trimIn, false);
        put(box(0.03, 0.035, 0.16, sd * 0.04, belt - 0.07, -0.2), s.trim === 'chrome' ? m.chrome : m.black);
      }
    }
  }
  // yuva içi koyu (tekerlek kemerinin içinden gövde boş görünmesin)
  const well = m.well || (m.well = new THREE.MeshStandardMaterial({ color: 0x070708, roughness: 0.9, side: THREE.DoubleSide }));
  for (const zc of [s.f, s.r]) add(new THREE.CylinderGeometry(R - 0.01, R - 0.01, W - 0.3, 20, 1, true).rotateZ(Math.PI / 2).translate(0, yA, zc), well, false);
  return out;
}
