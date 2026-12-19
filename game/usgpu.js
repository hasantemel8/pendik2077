// GPU USG motoru: Blender'da kitap ölçüleriyle üretilen anatomi hacmi (models/anatomy_vol.*) üzerinden
//  · üst panel: probun düzleminden geçen vücut kesiti (öğretim illüstrasyonu) + yelpaze + prob
//  · alt panel: B-mod görüntü — her piksel GPU'da: doku ekojenitesi, arayüz yansıması, benek (Rayleigh, yanal uzamış)
//    ışın boyunca zayıflama (kaburga/gaz gölgesi, sıvı arkası güçlenme) CPU'da hesaplanıp dokuya yazılır.
// Koordinat: x<0 hastanın sağı, y ön (+), z baş(-)/ayak(+), metre.
import * as THREE from 'three';

let ANA = null, ANAP = null;
export function loadAnatomy() {
  if (ANAP) return ANAP;
  ANAP = (async () => {
    const meta = await (await fetch('models/anatomy_vol.json')).json();
    const r = await fetch('models/anatomy_vol.bin.gz');
    const ds = r.body.pipeThrough(new DecompressionStream('gzip'));
    const vol = new Uint8Array(await new Response(ds).arrayBuffer());
    if (vol.length !== meta.nx * meta.ny * meta.nz) throw new Error('anatomi hacmi boyutu');
    ANA = { meta, vol }; return ANA;
  })().catch((e) => { console.warn('anatomi yüklenemedi', e); ANAP = null; return null; });
  return ANAP;
}
export const anatomyReady = () => ANA;

// tip: 0 hava · 1 yumuşak · 2 sıvı · 3 kemik · 4 gaz
const EX = { duvar: 40, diyafram: 41, akciger: 42, gaz: 43, bagduvar: 44, bagduvar2: 45, aortduvar: 46, tas: 47, yumusak: 48, mezenter: 49, mezenter2: 50, deri: 51, yag: 52, fasya: 53, kas: 54, kas2: 55, periton: 56, mideGaz: 57, aaaLumen: 58, portal: 59 };

function tables(meta, cc) {
  const fl = cc.fluidSites || {}, ID = {}; meta.labels.forEach((k, i) => (ID[k] = i));
  const P = new Array(64).fill(null).map(() => [0.24, 1]);   // [eko, tip]
  const C = new Array(64).fill(null).map(() => [0.36, 0.27, 0.25]);
  const set = (k, e, t, col) => { const i = typeof k === 'number' ? k : ID[k]; if (i == null) return; P[i] = [e, t]; if (col) C[i] = col; };
  const FLUIDC = [0.2, 0.02, 0.03];
  set('bos', 0.24, 1, [0.38, 0.29, 0.26]);
  set('karaciger', 0.45, 1, [0.47, 0.16, 0.13]); set('safra', 0.015, 2, [0.25, 0.42, 0.16]); set('safraduvar', 0.72, 1, [0.72, 0.8, 0.55]);
  set('sagbobrek', 0.3, 1, [0.55, 0.22, 0.15]); set('solbobrek', 0.3, 1, [0.55, 0.22, 0.15]); set('sagbobrek_sinus', 0.8, 1, [0.86, 0.72, 0.4]); set('solbobrek_sinus', 0.8, 1, [0.86, 0.72, 0.4]);
  set('dalak', 0.5, 1, [0.42, 0.12, 0.24]); set('kalp', 0.5, 1, [0.55, 0.1, 0.12]); set('kalpboslugu', 0.02, 2, [0.28, 0.03, 0.05]);
  set('aort', 0.02, 2, [0.78, 0.08, 0.08]); set('vci', 0.03, 2, [0.22, 0.18, 0.52]); set('damar', 0.03, 2, [0.3, 0.2, 0.5]);
  set('omurga', 1, 3, [0.88, 0.83, 0.7]); set('kaburga', 1, 3, [0.88, 0.83, 0.7]); set('sternum', 1, 3, [0.88, 0.83, 0.7]); set('pelviskemik', 1, 3, [0.88, 0.83, 0.7]);
  set('mesane', 0.012, 2, [0.75, 0.62, 0.22]); set('pankreas', 0.52, 1, [0.8, 0.6, 0.4]); set('mide', 0.3, 1, [0.62, 0.38, 0.33]);
  set('perirenal', 0.72, 1, [0.82, 0.72, 0.45]);
  // potansiyel boşluklar: normalde yağ/arayüz, travmada kan
  set('morison', fl.ruq ? 0.01 : 0.3, fl.ruq ? 2 : 1, fl.ruq ? FLUIDC : [0.6, 0.48, 0.3]); set('morison_ic', fl.ruq ? 0.01 : 0.66, fl.ruq ? 2 : 1, fl.ruq ? FLUIDC : [0.75, 0.62, 0.4]);
  set('splenorenal', fl.luq ? 0.01 : 0.3, fl.luq ? 2 : 1, fl.luq ? FLUIDC : [0.6, 0.48, 0.3]); set('splenorenal_ic', fl.luq ? 0.01 : 0.66, fl.luq ? 2 : 1, fl.luq ? FLUIDC : [0.75, 0.62, 0.4]);
  set('douglas', fl.pel ? 0.01 : 0.28, fl.pel ? 2 : 1, fl.pel ? FLUIDC : [0.4, 0.3, 0.27]);
  set('perikard_ic', fl.sx ? 0.01 : 0.38, fl.sx ? 2 : 1, fl.sx ? FLUIDC : [0.62, 0.52, 0.32]); set('perikard_dis', 0.92, 1, [0.85, 0.78, 0.6]);
  const kol = cc.gb === 'kolesistit';
  set('safra_dis1', kol ? 0.58 : 0.45, 1, kol ? [0.7, 0.75, 0.5] : [0.47, 0.16, 0.13]); set('safra_dis2', kol ? 0.012 : 0.45, kol ? 2 : 1, kol ? [0.35, 0.3, 0.12] : [0.47, 0.16, 0.13]);
  // analitik dokular
  set(EX.duvar, 0.3, 1, [0.42, 0.3, 0.27]); set(EX.diyafram, 1.0, 1, [0.7, 0.55, 0.5]); set(EX.akciger, 0.8, 4, [0.24, 0.26, 0.3]); set(EX.gaz, 0.9, 4, [0.33, 0.27, 0.25]);
  set(EX.bagduvar, 0.1, 1, [0.38, 0.29, 0.26]); set(EX.bagduvar2, 0.7, 1, [0.38, 0.29, 0.26]); set(EX.aortduvar, cc.aaa ? 0.42 : 0.85, 1, [0.6, 0.2, 0.2]); set(EX.tas, 1, 3, [0.95, 0.9, 0.7]);
  set(EX.yumusak, 0.24, 1, [0.38, 0.29, 0.26]); set(EX.mezenter, 0.33, 1, [0.38, 0.29, 0.26]); set(EX.mezenter2, 0.22, 1, [0.38, 0.29, 0.26]);
  set(EX.deri, 0.85, 1, [0.72, 0.55, 0.47]); set(EX.yag, 0.1, 1, [0.78, 0.66, 0.42]); set(EX.fasya, 0.95, 1, [0.85, 0.8, 0.7]); set(EX.kas, 0.3, 1, [0.5, 0.2, 0.18]); set(EX.kas2, 0.62, 1, [0.56, 0.26, 0.22]); set(EX.periton, 0.9, 1, [0.8, 0.72, 0.6]);
  set(EX.mideGaz, 0.9, 4, [0.3, 0.3, 0.3]); set(EX.aaaLumen, 0.02, 2, [0.78, 0.08, 0.08]); set(EX.portal, 0.95, 1, [0.82, 0.78, 0.7]);
  // gizli mod: kesit illüstrasyonu patolojiyi ele vermesin (sıvı cepleri, kalın duvar, taş normal renkte)
  const Ch = C.map((c) => c.slice());
  const hide = (k, col) => { const i = typeof k === 'number' ? k : ID[k]; if (i != null) Ch[i] = col; };
  hide('morison', [0.6, 0.48, 0.3]); hide('morison_ic', [0.75, 0.62, 0.4]); hide('splenorenal', [0.6, 0.48, 0.3]); hide('splenorenal_ic', [0.75, 0.62, 0.4]);
  hide('douglas', [0.4, 0.3, 0.27]); hide('perikard_ic', [0.62, 0.52, 0.32]); hide('safra_dis1', [0.47, 0.16, 0.13]); hide('safra_dis2', [0.47, 0.16, 0.13]);
  return { P, C, Ch, ID };
}

// ---------------- doku fonksiyonu (GLSL ile birebir) ----------------
const GLSL_COMMON = /* glsl */`
precision highp float; precision highp sampler3D;
uniform sampler3D uVol; uniform sampler2D uProps; uniform vec3 uV0; uniform vec3 uVE; uniform float uVH;
uniform float uBeat, uResp, uAAA, uJit, uSwing; uniform vec4 uSt[3];
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float ellS(vec3 p, vec3 c, vec3 r){ vec3 q = (p - c) / r; return dot(q, q); }
vec3 warp(vec3 p){
  vec3 hc = vec3(0.03, 0.125, -0.26), d = p - hc; float f = exp(-dot(d, d) / 0.0036);
  p = hc + d * (1.0 + 0.05 * uBeat * f);
  p.x += uSwing * 0.006 * sin(uBeat * 1.57 + 0.6) * f;   // büyük perikardiyal efüzyonda kalp sıvı içinde sallanır
  p.z -= uResp * 0.012 * smoothstep(0.08, -0.1, p.z);
  return p; }
float labelAt(vec3 p){
  vec3 j = vec3(vn(p * 260.0), vn(p * 260.0 + 17.0), vn(p * 260.0 + 41.0)) - 0.5;   // hafif organik düzensizlik
  vec3 g = (p + j * uVH * 0.9 * uJit - uV0) / uVH - 0.5; vec3 i0 = floor(g), f = g - i0;
  ivec3 n = ivec3(uVE / uVH + 0.5);
  float L[8]; float Wt[8];
  for (int k = 0; k < 8; k++) { ivec3 o = ivec3(k & 1, (k >> 1) & 1, k >> 2); ivec3 c = ivec3(i0) + o;
    vec3 w3 = mix(1.0 - f, f, vec3(o)); Wt[k] = w3.x * w3.y * w3.z;
    L[k] = (any(lessThan(c, ivec3(0))) || any(greaterThanEqual(c, n))) ? 0.0 : floor(texelFetch(uVol, c, 0).r * 255.0 + 0.5); }
  // ağırlıklı çoğunluk: sınırlar 0.5 eşdeğer yüzeyinde, pürüzsüz
  float best = L[0], bw = -1.0;
  for (int a = 0; a < 8; a++) { float s = 0.0; for (int b = 0; b < 8; b++) s += L[b] == L[a] ? Wt[b] : 0.0; if (s > bw) { bw = s; best = L[a]; } }
  return best; }
vec2 props(float id){ vec4 t = texelFetch(uProps, ivec2(int(id), 0), 0); return vec2(t.r, floor(t.g * 5.0 + 0.5)); }
// dönüş: (kimlik, eko, tip)
vec3 tissue(vec3 p){
  float sT = min(ellS(p, vec3(0.0, 0.11, 0.0), vec3(0.2, 0.12, 0.36)), ellS(p, vec3(0.0, 0.11, -0.18), vec3(0.19, 0.125, 0.26))),   // + üst göğüs (klavikulaya kadar)
        sP = ellS(p, vec3(0.0, 0.1, 0.3), vec3(0.19, 0.1, 0.16)), s2 = min(sT, sP);
  if (s2 > 1.0) return vec3(-1.0, 0.0, -1.0);
  float s = sqrt(s2), ax = abs(p.x);
  vec3 q = warp(p); float id = labelAt(q); vec2 pr = props(id);
  if (pr.y == 3.0) return vec3(id, pr.x, 3.0);
  if (s > 0.885) { float d = 1.0 - s;
    if (d < 0.006) return vec3(51.0, 0.85, 1.0);
    if (d < 0.04) return vn(p * vec3(300.0, 90.0, 300.0)) > 0.82 ? vec3(53.0, 0.95, 1.0) : vec3(52.0, 0.1, 1.0);
    if (d < 0.047) return vec3(53.0, 0.95, 1.0);
    if (d < 0.108) return sin(d * 1400.0 + vn(p * vec3(60.0, 0.0, 60.0)) * 3.0) > 0.55 ? vec3(55.0, 0.62, 1.0) : vec3(54.0, 0.3, 1.0);
    return vec3(56.0, 0.9, 1.0); }
  { float zL = -0.215 + 2.0 * (p.y - 0.14) * (p.y - 0.14) + (ax - 0.09) * (ax - 0.09) - 0.0035;   // ön akciğer örtüsü (kalp çentiği hariç)
    if (p.z < zL && s > 0.62 && ax > 0.045 && p.y > 0.04 && !(p.x > 0.0 && p.x < 0.085 && p.z > -0.3 && p.y > 0.14)) return vec3(42.0, 0.8, 4.0); }
  if (uAAA > 0.5 && p.z > -0.02 && p.z < 0.12) { float r = length(p.xy - vec2(0.012, 0.1)); if (r < 0.019) return vec3(58.0, 0.02, 2.0); if (r < 0.031) return vec3(46.0, 0.36 + 0.25 * vn(p * 400.0), 1.0); }
  for (int i = 0; i < 3; i++) if (uSt[i].w > 0.0 && length(q - uSt[i].xyz) < uSt[i].w) return vec3(47.0, 1.0, 3.0);
  if (id == 19.0 && q.y > 0.168) return vec3(57.0, 0.9, 4.0);
  if (id == 1.0) { vec3 c = floor(q / 0.009), hh = vec3(h3(c), h3(c + 9.1), h3(c + 4.3)); if (hh.x < 0.22) { vec3 o = (c + vec3(0.2 + 0.6 * hh.y, 0.5, 0.2 + 0.6 * hh.z)) * 0.009 - q; if (dot(o * vec3(1.0, 2.0, 1.0), o * vec3(1.0, 2.0, 1.0)) < 0.0013 * 0.0013) return vec3(59.0, 0.95, 1.0); } }
  if (id > 0.5) return vec3(id, pr.x, pr.y);
  float zD = -0.215 + 2.0 * (p.y - 0.14) * (p.y - 0.14) + 1.0 * (ax - 0.09) * (ax - 0.09);
  if (ax > 0.035 && p.z < zD && p.z > zD - 0.0035 && p.y > 0.04) return vec3(41.0, 1.0, 1.0);
  if (p.z < zD - 0.0035 && ax > 0.05 && p.y > 0.04) return vec3(42.0, 0.8, 4.0);
  if (p.z > -0.07 && p.z < 0.27 && ax < 0.14 && p.y > 0.085) { float b = vn(p * 34.0 + vec3(7.0, 0.0, 0.0)), th = p.z < 0.02 ? 0.74 : 0.66;
    if (b > th) return vec3(43.0, 0.9, 4.0); if (b > th - 0.025) return vec3(45.0, 0.7, 1.0); if (b > th - 0.06) return vec3(44.0, 0.1, 1.0); }
  float m = 0.65 * vn(p * 70.0 + vec3(3.0, 0.0, 0.0)) + 0.35 * vn(p * 160.0 + vec3(9.0, 2.0, 0.0));
  return m > 0.62 ? vec3(49.0, 0.42, 1.0) : m < 0.36 ? vec3(50.0, 0.22, 1.0) : vec3(48.0, 0.24, 1.0);
}`;

const fract = (x) => x - Math.floor(x), f32 = Math.fround;
function h3(x, y, z) { x = fract(x * 0.3183099 + 0.1) * 17; y = fract(y * 0.3183099 + 0.1) * 17; z = fract(z * 0.3183099 + 0.1) * 17; return fract(x * y * z * (x + y + z)); }
function vn(x, y, z) { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(ix, iy, iz), h3(ix + 1, iy, iz), fx), L(h3(ix, iy + 1, iz), h3(ix + 1, iy + 1, iz), fx), fy), L(L(h3(ix, iy, iz + 1), h3(ix + 1, iy, iz + 1), fx), L(h3(ix, iy + 1, iz + 1), h3(ix + 1, iy + 1, iz + 1), fx), fy), fz); }

export function createUSG(opt) {
  const { meta, vol } = ANA, cc = opt.cc, W = opt.W, H = opt.H, AW = opt.AW, AH = opt.AH;
  const TH = opt.TH, DEP = opt.DEP, AX = opt.AX, AY = opt.AY, RMIN = opt.RMIN, RMAX = opt.RMAX;
  const tb = tables(meta, cc);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H + AH;
  const gl = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, alpha: false });
  gl.setPixelRatio(1); gl.setSize(W, H + AH, false); gl.autoClear = false;
  // hacim dokusu
  const vt = new THREE.Data3DTexture(vol, meta.nx, meta.ny, meta.nz); vt.format = THREE.RedFormat; vt.type = THREE.UnsignedByteType; vt.minFilter = vt.magFilter = THREE.NearestFilter; vt.unpackAlignment = 1; vt.needsUpdate = true;
  const pd = new Uint8Array(64 * 4), cd = new Uint8Array(64 * 4);
  for (let i = 0; i < 64; i++) { pd[i * 4] = Math.round(Math.min(1, tb.P[i][0]) * 255); pd[i * 4 + 1] = Math.round((tb.P[i][1] / 5) * 255); pd[i * 4 + 3] = 255; const c = tb.C[i]; cd[i * 4] = c[0] * 255; cd[i * 4 + 1] = c[1] * 255; cd[i * 4 + 2] = c[2] * 255; cd[i * 4 + 3] = 255; }
  const mk = (d, w, h, f = THREE.NearestFilter) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.minFilter = t.magFilter = f; t.needsUpdate = true; return t; };
  const cdh = new Uint8Array(64 * 4); for (let i = 0; i < 64; i++) { const c = tb.Ch[i]; cdh[i * 4] = c[0] * 255; cdh[i * 4 + 1] = c[1] * 255; cdh[i * 4 + 2] = c[2] * 255; cdh[i * 4 + 3] = 255; }
  const propT = mk(pd, 64, 1), colT = mk(cd, 64, 1), colH = mk(cdh, 64, 1);
  // benek alanı (yanal uzamış Rayleigh): 512x512
  const GU = 512; const spk = new Uint8Array(GU * GU * 4);
  { let sd = 1234567; const rnd = () => ((sd = (Math.imul(sd ^ (sd >>> 15), 2246822519) + 0x9e3779b9) | 0) >>> 0) / 4294967296;
    const re = new Float32Array(GU * GU), im = new Float32Array(GU * GU); for (let k = 0; k < GU * GU; k++) { re[k] = rnd() * 2 - 1; im[k] = rnd() * 2 - 1; }
    const blur = (A) => { const o = new Float32Array(GU * GU); for (let v = 0; v < GU; v++) for (let u = 0; u < GU; u++) { let s = 0; for (let du = -3; du <= 3; du++) s += (1 - Math.abs(du) / 4) * A[v * GU + ((u + du) & (GU - 1))]; o[v * GU + u] = s; }
      const o2 = new Float32Array(GU * GU); for (let v = 0; v < GU; v++) for (let u = 0; u < GU; u++) o2[v * GU + u] = 0.25 * o[((v + GU - 1) & (GU - 1)) * GU + u] + 0.5 * o[v * GU + u] + 0.25 * o[((v + 1) & (GU - 1)) * GU + u]; return o2; };
    const a = blur(re), b = blur(im); let mean = 0; const m = new Float32Array(GU * GU); for (let k = 0; k < GU * GU; k++) { m[k] = Math.hypot(a[k], b[k]); mean += m[k]; } mean /= GU * GU;
    for (let k = 0; k < GU * GU; k++) { const v = Math.min(255, (m[k] / mean) * 85); spk[k * 4] = spk[k * 4 + 1] = spk[k * 4 + 2] = v; spk[k * 4 + 3] = 255; } }
  const spkT = mk(spk, GU, GU, THREE.LinearFilter); spkT.wrapS = spkT.wrapT = THREE.RepeatWrapping;
  // ışın zayıflama dokusu
  const NR = 192, NS = 220, attD = new Uint8Array(NR * NS * 4), attT = mk(attD, NS, NR, THREE.LinearFilter);
  const st = [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)];   // w = yarıçap (0: taş yok)
  if (cc.gb === 'tas' || cc.gb === 'kolesistit') { const f = meta.landmarks.gb_fundus, n = meta.landmarks.gb_neck; [0.12, 0.27, 0.4].forEach((t, i) => st[i].set(f[0] + (n[0] - f[0]) * t + 0.002 * (i - 1), f[1] + (n[1] - f[1]) * t - 0.008, f[2] + (n[2] - f[2]) * t, 0.0045 - i * 0.0005)); }
  const U = {
    uVol: { value: vt }, uProps: { value: propT }, uCols: { value: colT }, uSpk: { value: spkT }, uAtt: { value: attT },
    uV0: { value: new THREE.Vector3(meta.x0, meta.y0, meta.z0) }, uVE: { value: new THREE.Vector3(meta.nx * meta.h, meta.ny * meta.h, meta.nz * meta.h) }, uVH: { value: meta.h },
    uJit: { value: 1 }, uSwing: { value: cc.fluidSites && cc.fluidSites.sx ? 1 : 0 }, uBeat: { value: 0 }, uResp: { value: 0 }, uAAA: { value: cc.aaa ? 1 : 0 }, uSt: { value: st },
    uP: { value: new THREE.Vector3() }, uM: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3() },
    uTH: { value: TH }, uDEP: { value: DEP }, uAX: { value: AX }, uAY: { value: AY }, uRMIN: { value: RMIN }, uRMAX: { value: RMAX }, uRes: { value: new THREE.Vector2(W, H) },
    uSpO: { value: new THREE.Vector2() }, uPtx: { value: cc.ptx || 0 }, uLP: { value: cc.lp || 0 }, uBL: { value: cc.bline ? 1 : 0 }, uGain: { value: 1 }, uTouch: { value: 1 }, uT: { value: 0 }, uAScale: { value: 0.0012 }, uAProbe: { value: new THREE.Vector2(AW / 2, AH * 0.2) }, uARes: { value: new THREE.Vector2(AW, AH) },
  };
  const VS = `out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const FS_US = GLSL_COMMON + /* glsl */`
  uniform sampler2D uSpk, uAtt; uniform vec3 uP, uM, uD; uniform float uTH, uDEP, uAX, uAY, uRMIN, uRMAX, uGain, uTouch, uT, uPtx, uBL, uLP; uniform vec2 uRes, uSpO;
  in vec2 vUv; out vec4 oc;
  void main(){
    vec2 px = vec2(vUv.x * uRes.x, (1.0 - vUv.y) * uRes.y), d = px - vec2(uAX, uAY);
    float rr = length(d), th = atan(d.x, d.y);
    if (rr < uRMIN || rr > uRMAX || abs(th) > uTH || uTouch < 0.5) { oc = vec4(0.0, 0.0, 0.0, 1.0); return; }
    float fr = (rr - uRMIN) / (uRMAX - uRMIN), r = fr * uDEP, fi = (th + uTH) / (2.0 * uTH);
    vec3 dir = uD * cos(th) + uM * sin(-th), p = uP + dir * r;
    vec3 t0 = tissue(p), t1 = tissue(p - dir * 0.0009), t2 = tissue(p - dir * 0.0018);
    float att = texture(uAtt, vec2(fr, fi)).r * 2.0;
    float het = 0.55 + 0.9 * vn(warp(p) * 260.0);
    float v;
    if (t0.z < 0.0) v = 0.0;
    else if (t0.z == 2.0) v = t0.y * att * (0.8 + 0.4 * het);
    else if (t0.z == 3.0) v = (t1.x != t0.x || t2.x != t0.x) ? 1.35 * texture(uAtt, vec2(max(0.0, fr - 0.012), fi)).r * 2.0 : 0.08 * att * het;
    else if (t0.x == 42.0) {   // akciğer: plevra çizgisi + kayma, A çizgileri (yankılanma), B çizgileri (ödem)
      float fp = texture(uAtt, vec2(fr, fi)).g, a0 = texture(uAtt, vec2(max(0.0, fp - 0.01), fi)).r * 2.0, dr = fr - fp;
      float lpx = uLP + 0.012 * sin(uT * 1.3);   // lung point: küçük pnömotoraksta yan tarafa doğru kayma geri gelir, sınır nefesle oynar
      float slide = (uPtx != 0.0 && sign(p.x) == uPtx && (uLP <= 0.0 || abs(p.x) < lpx)) ? 0.0 : 1.0, tt = uT * slide;
      float osc = slide * 0.1 * sin(uT * 1.3);   // solunumla ileri-geri kayma (karıncalar yürüyor gibi)
      float ln = 0.7 + 0.6 * vn(vec3((th + osc) * 160.0 + tt * 1.5, dr * 900.0, tt * 4.0));       // kayan plevrada parıltı
      v = a0 * 1.25 * exp(-pow(dr / 0.005, 2.0)) * ln;
      float bm = 0.0;   // B çizgisi maskesi: bulunduğu yerde A çizgilerini siler
      if (uBL > 0.0) for (int b = 0; b < 4; b++) { float tb = (h3(vec3(float(b), 3.0, 7.0)) - 0.5) * 1.6 * uTH + 0.012 * sin(uT * 1.3) * slide; bm = max(bm, exp(-pow((th - tb) / 0.03, 2.0))); }
      for (int k = 2; k <= 5; k++) { float fk = float(k); v += (1.0 - bm) * a0 * pow(0.5, fk - 1.0) * exp(-pow((fr - fk * fp) / 0.006, 2.0)) * (0.8 + 0.4 * vn(vec3(th * 40.0, fk, 1.0))); }
      v += a0 * (slide > 0.5 ? 0.17 : 0.04) * het * exp(-dr * 12.0) * (0.5 + vn(vec3((th + osc) * 90.0 + tt * 1.2, dr * 260.0, tt * 3.0)));   // plevra altı kirli doku: kaymada canlı (M-modda kum), pnömotoraksta yok
      if (uBL > 0.0) for (int b = 0; b < 4; b++) { float tb = (h3(vec3(float(b), 3.0, 7.0)) - 0.5) * 1.6 * uTH + 0.012 * sin(uT * 1.3) * slide;
        v += a0 * 0.85 * exp(-pow((th - tb) / 0.022, 2.0)) * smoothstep(0.0, 0.01, dr); }
    }
    else if (t0.z == 4.0) { float ent = (t1.x != t0.x) ? 1.0 : 0.0; float a0 = texture(uAtt, vec2(max(0.0, fr - 0.012), fi)).r * 2.0; v = ent > 0.5 ? 1.15 * a0 : att * (0.35 + 0.45 * abs(sin(r * 1600.0))) * het; }
    else { v = t0.y * het * att; if (t1.x != t0.x && t1.z >= 0.0) v += 0.9 * abs(t0.y - t1.y) * att; }   // yansıma ∝ akustik empedans farkı
    if (r < 0.004) v += 0.25 * (1.0 - r / 0.004);
    v *= 1.0 - 0.25 * fr;
    vec2 sp = vec2((th + uTH) * 200.0, rr * 1.6) / 512.0 + uSpO;
    float sk = 0.45 + 0.55 * texture(uSpk, sp).r * 3.0;
    float g = log(1.0 + 5.0 * max(0.0, v) * sk * 0.82 * uGain) / log(1.0 + 6.25);
    g += (h3(vec3(px, uT)) - 0.5) * 0.015;
    oc = vec4(vec3(clamp(g, 0.0, 1.0)), 1.0);
  }`;
  const FS_AT = GLSL_COMMON + /* glsl */`
  uniform sampler2D uCols; uniform vec3 uP, uM, uD; uniform float uTH, uDEP, uAScale; uniform vec2 uAProbe, uARes;
  in vec2 vUv; out vec4 oc;
  vec3 colAt(vec2 px){ vec2 q = (px - uAProbe) * uAScale; vec3 p = uP - uM * q.x + uD * q.y; vec3 t = tissue(p); if (t.z < 0.0) return vec3(-1.0); return texelFetch(uCols, ivec2(int(t.x), 0), 0).rgb; }
  void main(){
    vec2 px = vec2(vUv.x * uARes.x, (1.0 - vUv.y) * uARes.y);
    vec3 c = colAt(px);
    vec3 bg = vec3(0.035, 0.045, 0.06);
    if (c.x < 0.0) { oc = vec4(bg, 1.0); return; }
    vec3 a = colAt(px + vec2(1.5, 0.0)), b = colAt(px + vec2(0.0, 1.5)), e = colAt(px - vec2(1.5, 0.0)), f = colAt(px - vec2(0.0, 1.5));
    float edge = (distance(c, a) + distance(c, b) + distance(c, e) + distance(c, f)) > 0.08 ? 1.0 : 0.0;
    vec2 q = (px - uAProbe) * uAScale; float sh = 0.86 + 0.14 * vn(vec3(q * 90.0, 1.0));
    vec3 col = c * sh;
    col = mix(col, vec3(0.93, 0.86, 0.72), edge * 0.55);
    // yelpaze: yarı saydam pembe + kenar çizgisi
    float rr = length(q), th = atan(-q.x, q.y);
    if (q.y > 0.0 && rr < uDEP && abs(th) < uTH) { col = mix(col, vec3(0.95, 0.55, 0.6), 0.22); if (uTH - abs(th) < 0.012 || uDEP - rr < 0.0012) col = mix(col, vec3(1.0, 0.8, 0.82), 0.6); }
    oc = vec4(col, 1.0);
  }`;
  const mat = (fs) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(FS_US)), sc = new THREE.Scene(); sc.add(quad); const oc = new THREE.Camera();
  const mUS = quad.material, mAT = mat(FS_AT);

  // ---------- CPU: zayıflama + sayımlar (GLSL tissue ile aynı mantık) ----------
  const P = tb.P, nx = meta.nx, ny = meta.ny, nz = meta.nz, hh = meta.h;
  let beat = 0, resp = 0;
  const kol = cc.gb === 'kolesistit', sx = !!(cc.fluidSites && cc.fluidSites.sx);
  const NM = { bos: 'yumuşak doku', sagbobrek_sinus: 'sagbobrek', solbobrek_sinus: 'solbobrek', damar: 'karaciğer damarı', sternum: 'kaburga', pelviskemik: 'kemik', morison_ic: 'morison', splenorenal_ic: 'splenorenal',
    perikard_ic: sx ? 'perikardsivi' : 'perikard', perikard_dis: 'perikard', safra_dis1: kol ? 'safraduvar' : 'karaciger', safra_dis2: kol ? 'perikolesistik' : 'karaciger', perirenal: 'perirenal yağ' };
  const NAMEOF = {}; meta.labels.forEach((k, i) => (NAMEOF[i] = NM[k] || k));
  Object.assign(NAMEOF, { [EX.duvar]: 'karın duvarı', [EX.diyafram]: 'diyafram', [EX.akciger]: 'akciğer', [EX.gaz]: 'bağırsak gazı', [EX.bagduvar]: 'bağırsak duvarı', [EX.aortduvar]: 'aortduvar', [EX.tas]: 'tas', [EX.yumusak]: 'yumuşak doku', [EX.mideGaz]: 'mide', [EX.aaaLumen]: 'aort' });
  const MIDE = tb.ID.mide;
  const ellS = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz; return a * a + b * b + c * c; };
  function label(x, y, z) { const i = Math.floor((x - meta.x0) / hh), j = Math.floor((y - meta.y0) / hh), k = Math.floor((z - meta.z0) / hh); if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return 0; return vol[(k * ny + j) * nx + i]; }
  function tissueJS(x, y, z) {   // [id, tip]
    const s2 = Math.min(ellS(x, y, z, 0, 0.11, 0, 0.2, 0.12, 0.36), ellS(x, y, z, 0, 0.11, -0.18, 0.19, 0.125, 0.26), ellS(x, y, z, 0, 0.1, 0.3, 0.19, 0.1, 0.16)); if (s2 > 1) return -1;
    const s = Math.sqrt(s2), ax = Math.abs(x);
    let qx = x, qy = y, qz = z; { const dx = x - 0.03, dy = y - 0.125, dz = z + 0.26, f = Math.exp(-(dx * dx + dy * dy + dz * dz) / 0.0036), k = 1 + 0.05 * beat * f; qx = 0.03 + dx * k; qy = 0.125 + dy * k; qz = -0.26 + dz * k;
      const t = Math.min(1, Math.max(0, (0.08 - qz) / 0.18)); qz -= resp * 0.012 * t * t * (3 - 2 * t); }
    const id = label(qx, qy, qz); if (P[id][1] === 3) return id;
    if (s > 0.885) return EX.duvar;
    { const zL = -0.215 + 2 * (y - 0.14) * (y - 0.14) + (ax - 0.09) * (ax - 0.09) - 0.0035; if (z < zL && s > 0.62 && ax > 0.045 && y > 0.04 && !(x > 0 && x < 0.085 && z > -0.3 && y > 0.14)) return EX.akciger; }
    if (cc.aaa && z > -0.02 && z < 0.12) { const r = Math.hypot(x - 0.012, y - 0.1); if (r < 0.019) return EX.aaaLumen; if (r < 0.031) return EX.aortduvar; }
    for (const v of st) if (v.w > 0 && Math.hypot(qx - v.x, qy - v.y, qz - v.z) < v.w) return EX.tas;
    if (id === MIDE && qy > 0.168) return EX.mideGaz;
    if (id > 0) return id;
    const zD = -0.215 + 2 * (y - 0.14) * (y - 0.14) + (ax - 0.09) * (ax - 0.09);
    if (ax > 0.035 && z < zD && z > zD - 0.0035 && y > 0.04) return EX.diyafram;
    if (z < zD - 0.0035 && ax > 0.05 && y > 0.04) return EX.akciger;
    if (z > -0.07 && z < 0.27 && ax < 0.14 && y > 0.085) { const b = vn(x * 34 + 7, y * 34, z * 34), th = z < 0.02 ? 0.74 : 0.66; if (b > th) return EX.gaz; if (b > th - 0.06) return EX.bagduvar; }
    return EX.yumusak;
  }
  const counts = {}, cen = new Map(); let total = 0, lungRays = 0;
  function cpu(pose, M, D) {
    for (const k in counts) delete counts[k]; cen.clear(); total = 0; lungRays = 0;
    const dr = DEP / NS;
    for (let i = 0; i < NR; i++) {
      const th = (i / (NR - 1)) * 2 * TH - TH, cs = Math.cos(th), sn = Math.sin(-th), rx = D.x * cs + M.x * sn, ry = D.y * cs + M.y * sn, rz = D.z * cs + M.z * sn;
      let att = 1, prev = -2, out = false, jp = -1;
      for (let j = 0; j < NS; j++) {
        const r = (j + 0.5) * dr;
        if (!out && pose.touch) {
          const id = tissueJS(pose.p.x + rx * r, pose.p.y + ry * r, pose.p.z + rz * r);
          if (id < 0) { if (r > 0.02) out = true; att = r > 0.02 ? 0 : att; }   // probun altındaki ilk 2 cm: jel/temas boşluğu, ışın sürer
          else {
            const t = P[id][1];
            if (id === EX.akciger && jp < 0) jp = j;
            if (id !== prev) { if (t === 3) att *= 0.025; else if (t === 4) att *= id === EX.akciger ? 0.03 : 0.12; }
            if (t === 2) att = Math.min(1.8, att * 1.008); else att *= 0.9975;
            if (att > 0.3) { const nm = NAMEOF[id] || 'yumuşak doku'; counts[nm] = (counts[nm] || 0) + 1; total++;
              let a = cen.get(nm); if (!a) cen.set(nm, (a = [0, 0, 0])); a[0] += i; a[1] += j; a[2]++; }
            prev = id;
          }
        } else att = 0;
        attD[(i * NS + j) * 4] = Math.min(255, (att / 2) * 255);
      }
      const g = jp < 0 ? 255 : Math.round((jp / NS) * 255); for (let j = 0; j < NS; j++) attD[(i * NS + j) * 4 + 1] = g; if (jp >= 0) lungRays++;
    }
    attT.needsUpdate = true;
  }
  let spL = new THREE.Vector3(9, 9, 9), spPhi = 9;
  return {
    canvas: cv, counts, cen, get total() { return total; }, get lungRays() { return lungRays; }, NR, NS, tables: tb, tissueJS, label, NAMEOF,
    render(pose, M, D, t, opts = {}) {
      beat = Math.sin(t * 7.5 * (cc.hrK || 1)) * (cc.efK || 1); resp = 0.5 + 0.5 * Math.sin(t * 1.3);
      U.uBeat.value = beat; U.uResp.value = resp; U.uT.value = t;
      U.uP.value.copy(pose.p); U.uM.value.copy(M); U.uD.value.copy(D); U.uTouch.value = pose.touch ? 1 : 0; U.uGain.value = opts.gain || 1;
      if (spL.distanceTo(pose.p) > 0.0015 || Math.abs(spPhi - pose.phi - pose.alpha) > 0.02) { spL.copy(pose.p); spPhi = pose.phi + pose.alpha; U.uSpO.value.set(Math.random(), Math.random()); }
      cpu(pose, M, D);
      gl.setViewport(0, 0, W, H); quad.material = mUS; gl.render(sc, oc);                // alt: USG
      const aaa = U.uAAA.value, sw = st.map((v) => v.w);
      if (!opts.reveal) { U.uAAA.value = 0; st.forEach((v) => (v.w = 0)); U.uCols.value = colH; } else U.uCols.value = colT;
      U.uJit.value = 0; gl.setViewport(0, H, AW, AH); quad.material = mAT; gl.render(sc, oc); U.uJit.value = 1;   // üst: kesit illüstrasyonu
      U.uAAA.value = aaa; st.forEach((v, i) => (v.w = sw[i]));
    },
    dispose() { gl.dispose(); vt.dispose(); propT.dispose(); colT.dispose(); colH.dispose(); spkT.dispose(); attT.dispose(); mUS.dispose(); mAT.dispose(); gl.forceContextLoss && gl.forceContextLoss(); },
    probeAtlas: () => ({ x: AW / 2, y: AH * 0.2, s: U.uAScale.value }),
  };
}
