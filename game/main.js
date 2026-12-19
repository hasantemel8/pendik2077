// Marvard Acil — İki Hayat. Ana döngü: render, kamera, nüfus yönetimi, aranma seviyesi, ölüm/yakalanma, iç mekân.
import * as THREE from 'three';
import { debrisUpdate } from './cardparts.js';
import { createLightGuard } from './lightguard.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildWorld, U, SEA } from './world.js';
import { loadAssets, ASSETS, humanModel, setNightUniform } from './assets.js';
import { placeStreetProps, placeHospitalProps, placeCoastProps } from './streetprops.js';
import { createTwoLives } from './twolives.js';
import { createAcilFlow } from './acilflow.js';
import { createJuniors } from './juniors.js';
import { createFeedback } from './feedback.js';
import { createRep } from './rep.js';
import { createTurf } from './turf.js';
import { createPerf, chunkInstanced } from './perf.js';
import { createMatSleep } from './matsleep.js';
import { createWeather } from './weather.js';
import { Vehicle, vehicleContacts } from './vehicles.js';
import { Ped, Player, WEAPONS, nearestVehicle } from './people.js';
import { createFX } from './fx.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createHUD } from './hud.js';
import { createMissions, createPickups, createDefib } from './missions.js';
import { createCrafts } from './craft.js';
import { createTurkiye } from './turkiye.js';
import { createCityLife } from './citylife.js';
import { createRealEstate } from './realestate.js';
import { createEscMenu } from './escmenu.js';
import { buildInterior, buildShops } from './interior.js';
import { createClinic } from './clinic.js';
import { createPolyclinic } from './polyclinic.js';
import { createStretchers } from './stretchers.js';
import { createStory } from './story.js';
import { createCrew } from './crew.js';
import { createProcedures } from './procedures.js';
import { clamp, damp, angDiff, lerp } from './util.js';
import { createGore } from './gore.js';
import { createCover } from './cover.js';
import { createPursuit } from './pursuit.js';
import { createAftermath } from './aftermath.js';
import { createKnock } from './knock.js';
import { createStreet } from './street.js';
import { createArms } from './arms.js';
import { buildHills } from './hills.js';
import { createShells, createTaserFX, GunRig } from './weapons.js';
import { initSurprises } from './surprises.js';

const Q = new URLSearchParams(location.search);
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
// ekran kartı belleği dolup bağlam kaybolursa (bembeyaz ekran): ilerlemeyi kaydet, kaliteyi bir kademe indir ve sayfayı yeniden aç
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  try { const k = localStorage.getItem('pendik.q') || 'orta'; localStorage.setItem('pendik.q', { yuksek: 'orta', orta: 'dusuk', dusuk: 'cokdusuk' }[k] || 'cokdusuk'); } catch (er) {}
  try { if (window.G && G.story && G.story.save) G.story.save(); } catch (er) {}
  setTimeout(() => location.reload(), 600);
}, false);
renderer.debug.checkShaderErrors = /[?&]debug/.test(location.search);   // FPS: gölgelendirici günlüğünü eşzamanlı okumak derlemede takılma yapıyordu
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;   // gölge haritası iki karede bir yenilenir (kare döngüsünde): gölge maliyeti yarıya iner
const MOB = matchMedia('(pointer:coarse)').matches;
let DPR = Math.min(devicePixelRatio, MOB ? 1.25 : 1.75);
renderer.setPixelRatio(DPR); renderer.setSize(innerWidth, innerHeight, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07060f);
scene.fog = new THREE.FogExp2(0x120a22, 0.0042);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 5000);

// gece ışığı: mor-camgöbeği gök, ay ışığı (gölgeli), şehir parıltısı
const hemi = new THREE.HemisphereLight(0x7a6ac0, 0x2a1a30, 1.5); scene.add(hemi);
const moon = new THREE.DirectionalLight(0x9fb4ff, 0.9);
moon.castShadow = true; moon.shadow.mapSize.set(MOB ? 1024 : 2048, MOB ? 1024 : 2048);
const sc = moon.shadow.camera; sc.left = -55; sc.right = 55; sc.top = 55; sc.bottom = -55; sc.near = 1; sc.far = 400;
moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.12;
scene.add(moon, moon.target);
// gökyüzü kubbesi: şehir ışığı yansıyan bulutlar + uzak neon
const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: U.uTime, uDay: U.uDay, uWet: U.uRain },
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform float uTime, uDay, uWet; varying vec3 vD;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
    float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
    void main(){ float y = max(vD.y, 0.0);
      vec3 col = mix(vec3(0.16,0.06,0.22), vec3(0.015,0.01,0.04), pow(y, 0.45));
      col += vec3(0.35,0.08,0.3) * pow(1.0-y, 10.0);
      vec2 p = vD.xz/(vD.y+0.15)*1.5 + vec2(uTime*0.01, 0.0);
      float c = fbm(p); col += vec3(0.22,0.1,0.3) * smoothstep(0.45,0.8,c) * (1.0-y*0.7);
      // gündüz: açık mavi gök + beyaz bulut; yağmurda gri
      vec3 day = mix(vec3(0.72,0.82,0.92), vec3(0.22,0.45,0.82), pow(y, 0.6));
      day = mix(day, vec3(0.95), smoothstep(0.5,0.85,c) * 0.8 * (1.0-y*0.5));
      day = mix(day, vec3(0.5,0.53,0.58) * (0.8 + 0.3*c), uWet * 0.85);
      col = mix(col, day, uDay);
      gl_FragColor = vec4(col, 1.0); }` }));
sky.renderOrder = -10; scene.add(sky);
// neon ortam haritası (ıslak asfalt ve camlarda renkli yansımalar)
{
  const es = new THREE.Scene(); es.background = new THREE.Color(0x0a0612);
  const cols = [0xffd9a0, 0xfff2e0, 0xffb060, 0xdfe8f0, 0xffe6c0];
  for (let i = 0; i < 40; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(4 + Math.random() * 8, 1 + Math.random() * 3, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % 5]).multiplyScalar(1.5) }));
    const a = Math.random() * Math.PI * 2; m.position.set(Math.cos(a) * 40, 2 + Math.random() * 20, Math.sin(a) * 40); m.lookAt(0, m.position.y, 0); es.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.04).texture; scene.environmentIntensity = 0.8;
}

// post: bloom neonları parlatır
const size = renderer.getDrawingBufferSize(new THREE.Vector2());
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: MOB ? 0 : 2 }));   // MSAA 4x → 2x (fark gözle zor seçilir, dolum maliyeti yarı)
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.5, 0.45, 0.92);
composer.addPass(bloom); composer.addPass(new OutputPass());
{ const bs = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => bs(Math.max(1, w >> 1), Math.max(1, h >> 1)); bloom.setSize(size.x, size.y); }   // parıltı yarım çözünürlükte (bulanık olduğu için fark edilmez)
window.__dbg = { bloom, hemi, moon, setCam: (y, p, d) => { camYaw = y; camPitch = p; if (d) camDist = d; } };
function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(DPR); renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(DPR); composer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);

/* ======================= OYUN DURUMU ======================= */
const G = window.G = {
  scene, camera, renderer, t: 0, dt: 0, wanted: 0, wantedHeat: 0, money: 250, clock: 40, inside: false, modal: false,
  vehicles: [], peds: [], markers: [], target: null, chaseTarget: null, WEAPONS, stats: { saved: 0, missions: 0, copsDown: 0 }, god: Q.has('god'),
  camYawForMap: 0,
};
G.input = createInput(canvas);
G.audio = createAudio(G);
G.fx = createFX(scene);
G.fx.onBoom = (p) => { G.audio.boom(p); G.shake(1); };
let shakeK = 0; G.shake = (k) => (shakeK = Math.max(shakeK, k));

const loadmsg = document.getElementById('loadmsg'), playBtn = document.getElementById('play');
playBtn.disabled = true;
G.assets = await loadAssets((p) => (loadmsg.textContent = `Pendik yükleniyor… %${Math.round(p * 100)}`));
G.world = buildWorld(scene);
G.interior = buildInterior(G);
G.shops = buildShops(G);
G.clinic = createClinic(G);
try { G.erx = (await import('./erx.js')).createERX(G); } catch (e) { console.error('erx', e); }   // kötüleşme, kaynaklar, çoklu travma
G.poli = createPolyclinic(G);
G.stretch = createStretchers(G);
G.streetProps = placeStreetProps(G);
G.coastProps = placeCoastProps(G);
G.hospProps = placeHospitalProps(G);
G.twoLives = createTwoLives(G);
G.acilFlow = createAcilFlow(G);
G.juniors = createJuniors(G);
G.feedback = createFeedback(G);
G.repSys = createRep(G);
G.turf = createTurf(G); G.repSys.render();
G.weather = createWeather(G, { hemi, moon, scene });
G.perf = createPerf(G, { renderer, bloom, moon, setDPR: (d) => { DPR = d; resize(); } });
// Gemini görseli → TripoSR → Blender ile üretilen simit arabaları (hastane girişi önü), yanlarında simitçi
if (G.assets.simit) for (const [x, z, ry] of [[47, -26.5, 0.35], [-44, -26.5, -0.3]]) {
  const m = G.assets.simit.scene.clone(true); m.position.set(x, 0, z); m.rotation.y = ry; m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; const mt = o.material.clone(); mt.emissiveMap = mt.map; mt.emissive = new THREE.Color(1, 0.85, 0.6); mt.emissiveIntensity = 0.55; mt.roughness = 0.6; o.material = mt; } }); scene.add(m);   // vitrin ışığı
  G.world.addBox(x - 0.95, x + 0.95, z - 0.9, z + 0.9, 2.0, 0, 'prop');
  const v = humanModel('ped', { shirt: 0xf2f2f2, pants: 0x2b2b2b }); v.root.position.set(x + 1.3 * Math.cos(ry), 0, z - 1.3 * Math.sin(ry)); v.root.rotation.y = ry + Math.PI / 2; scene.add(v.root); v.play('Idle', 0);
  (G.simitList || (G.simitList = [])).push({ h: v, x, z, ry });
}
import('./simitci.js').then((m) => { G.simitci = m.createSimitci(G, G.simitList || []); }).catch((e) => console.warn('simitci', e));
G.hud = createHUD(G);
G.defib = createDefib(G);

/* ---------- yardımcı API ---------- */
G.spawnVehicle = (kind, x, z, yaw, opts) => { const v = new Vehicle(G, kind, x, z, yaw, opts); G.vehicles.push(v); return v; };
G.removeVehicle = (v) => { v.dispose(); const i = G.vehicles.indexOf(v); if (i >= 0) G.vehicles.splice(i, 1); };
G.renderer = renderer;   // performans ölçümü için
G.spawnPed = (x, z, opts) => { if (G.peds.length > 70) return null; const p = new Ped(G, x, z, opts); G.peds.push(p); return p; };
G.removePed = (p) => { p.dispose(); const i = G.peds.indexOf(p); if (i >= 0) G.peds.splice(i, 1); };
G.copsNear = (pos, d) => G.vehicles.some((v) => v.kind === 'police' && v.hp > 0 && v.driver === 'npc' && v.pos.distanceTo(pos) < d) || G.peds.some((p) => p.cop && !p.dead && p.pos.distanceTo(pos) < d);
G.lineOfSight = (a, b) => { const o = a.clone().setY(1.5), d = b.clone().setY(1.2).sub(o); const L = d.length(); d.normalize(); return G.world.raycast(o, d, L) >= L - 0.5; };
G.scare = (pos, r) => {
  for (const p of G.peds) if (!p.cop && !p.dead && !p.gang && p.pos.distanceTo(pos) < r) { p.state = 'flee'; p.fear = 6 + Math.random() * 5; p.fleeFrom = pos.clone(); p.fleeOff = 0; }
  if (G.hospPanic && G.interior.contains(pos)) G.hospPanic(pos);
};
// NPC'lerin (polis, çete) ateşi de çevreyi paniğe sokar (alan başına 1.5 sn'de bir)
let _npcShotT = 0;
G.npcShot = (pos) => { if (G.player && G.player.pos.distanceTo(pos) < 70) G.gunfireT = G.t; if (G.t - _npcShotT < 1.5) return; _npcShotT = G.t; G.street ? G.street.event(pos, 'gun') : G.scare(pos, 40); if (G.hospPanic && G.interior.contains(pos)) G.hospPanic(pos); };
let crimeCd = {};
// araçta kalan üçüncü polis: ekipten birine saldırılırsa o da iner
G.copDriverOut = (v) => {
  if (!v || v.driverOut || v.hp <= 0 || v.driverDead) return; v.driverOut = true;
  if (v.npcDriver) { (v.bodyNode || v.root).remove(v.npcDriver.root); v.npcDriver = null; }
  v.driver = null; v.speed = 0; v.vx = v.vz = 0; v.sirenOn = true;
  const c = G.spawnPed(v.pos.x - Math.cos(v.yaw) * 2.4 + Math.sin(v.yaw) * 0.8, v.pos.z + Math.sin(v.yaw) * 2.4 + Math.cos(v.yaw) * 0.8, { cop: true });
  if (c) { c.unit = v; c.state = 'chase'; }
  G.hud.toast('POLİS TELSİZİ', 'Sürücü koltuğundaki memur da araçtan indi!', 'bad');
};
G.crime = (n, why, minOnly = false) => {
  if (G.policeCalm) return;   // duygusal hikâye sahnesi: polis karışmaz
  if (G.missions && G.missions.active) {   // görevde: polis olaya doğrudan gelmez; ancak bir ekip tesadüfen görürse ya da 15 sn olay yerinde kalırsan 2 yıldız
    const pp = G.player.vehicle ? G.player.vehicle.pos : G.player.pos;
    if (!G.hotCrime) G.hotCrime = { pos: pp.clone(), t: G.t, why }; else { G.hotCrime.pos.copy(pp); G.hotCrime.why = why; }
    G.hotCrime.last = G.t; return; }
  if (n <= 0) return;
  if ((crimeCd[why] || 0) > G.t) return;
  crimeCd[why] = G.t + 3;
  // Pendik Baronu: emniyette tanıdıklar var, ağır suçlarda bir yıldız az
  if (G.rep && G.rep.street >= 80 && n >= 2) n -= 1;
  const before = G.wanted;
  // kademeli aranma: tek olay en fazla +1 yıldız; yıldızlar arası en az 12 sn, artan suç "bekleyen" olarak sıraya girer
  if (minOnly || G.wanted <= 0) { G.wanted = Math.max(G.wanted, 1); G.starT = G.t; G.starPend = (G.starPend || 0) + (minOnly ? 0 : n - 1); }
  else if (G.t - (G.starT || -99) >= 12) { G.wanted = Math.min(5, G.wanted + 1); G.starT = G.t; G.starPend = (G.starPend || 0) + n - 1; }
  else G.starPend = (G.starPend || 0) + n;
  G.starPend = Math.min(G.starPend, 4);
  G.wantedHeat = 0;
  if (G.wanted > before) { G.audio.star(); G.hud.toast('POLİS TELSİZİ', `${'★'.repeat(G.wanted)} Şüpheli doktor önlüklü! Sebep: ${why}`, 'bad'); }
};

// ateşli silahla (ya da patlamayla) öldürme: doğrudan 3 yıldız → polis jop değil silahla gelir
G.gunKill = (why) => {
  if (G.policeCalm || (G.missions && G.missions.active)) return;
  G.crime(2, why);
  if (G.wanted < 3) { G.wanted = 3; G.starT = G.t; G.wantedHeat = 0; G.audio.star(); G.hud.toast('POLİS TELSİZİ', `★★★ Silahlı şüpheli! Sebep: ${why} · ekipler silahlı`, 'bad'); }
};
/* ---------- oyuncu ve başlangıç nüfusu ---------- */
const H = G.world.H;
G.player = new Player(G, H.spawn.x, H.spawn.z);
for (const [x, z, y] of H.amb) G.spawnVehicle('ambulance', x, z, y);
for (const [x, z, y] of G.world.parkSpots) G.spawnVehicle(Math.random() < 0.15 ? 'taxi' : 'car', x, z, y);
G.spawnVehicle('car', 47.2, -19, 0, { paint: 0xc9cdd2 });       // oyuncu için ilk araç (eski Polo): acil girişinde ambulansların yanında
G.missions = createMissions(G);
G.crew = createCrew(G); G.proc = createProcedures(G);
G.story = createStory(G);
G.pickups = createPickups(G);
G.GunRig = GunRig;
// oyun saatiyle gecikme (duraklatmada/arka sekmede kaymaz)
const _later = []; G.later = (sec, fn) => _later.push({ t: G.t + sec, fn });
G.runLater = () => { for (let i = _later.length - 1; i >= 0; i--) if (G.t >= _later[i].t) { const f = _later[i].fn; _later.splice(i, 1); try { f(); } catch (e) { console.error(e); } } };
G.gore = createGore(G); G.cover = createCover(G); G.pursuit = createPursuit(G); G.after = createAftermath(G); G.knock = createKnock(G); G.street = createStreet(G); G.arms = createArms(G); G.shells = createShells(G); G.taserFX = createTaserFX(G);
G.fx.zapSpark = (p) => { for (let i = 0; i < 6; i++) G.fx.emitA({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - 0.5) * 4, vy: Math.random() * 3, vz: (Math.random() - 0.5) * 4, max: 0.2, size: 0.08, r: 0.6, g: 2, b: 3.2, grav: 6 }); };
G.crafts = createCrafts(G);
G.tr = createTurkiye(G);
G.cityLife = createCityLife(G);
G.estate = createRealEstate(G);
import('./homes.js').then((m) => { G.homes = m.createHomes(G); }).catch((e) => console.warn('ev içi', e));
G.escMenu = createEscMenu(G);
try { G.hills = buildHills(G, scene); } catch (e) { console.error("hills", e); }
try { G.suburbs = (await import('./suburbs.js')).buildSuburbs(G, scene); } catch (e) { console.error('suburbs', e); }   // doğu/batı mahalleleri, dereler, Marmaray
import('./rooflift.js').then((m) => { G.roofLift = m.createRoofLift(G, scene); }).catch((e) => console.warn('rooflift', e));   // lobi asansörü ⇄ çatı helikopter pisti
import('./edges.js').then((m) => { G.edges = m.buildEdges(G, scene); }).catch((e) => console.warn('edges', e));   // harita kenarı: sınır duvarlarının önünde görünür bina sırası   // kuzey tepeleri, Tepe Havaalanı, tepe dükkânları (G.terrain)
try { G.surprises = initSurprises(G, scene); } catch (e) { console.error('surprises', e); }
try { G.esnaf = (await import('./esnaf.js')).createEsnaf(G, scene); } catch (e) { console.error('esnaf', e); }   // esnaf rutini, haraç, muayenehane, yankesici
try { G.mahalle = (await import('./mahalle.js')).createMahalle(G, scene); } catch (e) { console.error('mahalle', e); }   // şehir hatırlar: anma, anne, çay, duvar yazıları
try { G.toren = (await import('./toren.js')).createToren(G, scene); } catch (e) { console.error('toren', e); }   // cenaze ve düğün
try { G.epilog = (await import('./epilog.js')).createEpilog(G); } catch (e) { console.error('epilog', e); }   // 10 yıl sonra kartları
import('./combat.js').then((m) => { G.combat = m.createCombat(G); }).catch((e) => console.warn('combat', e));
G.hud.weapon();

G.die = () => {
  if (G.noDie) { G.player.hp = Math.max(G.player.hp, 8); return; }
  if (G.player.dead) return;
  const P = G.player;
  if (P.vehicle) P.exitVehicle(true);
  if (P.craft) G.crafts.exit(true);
  P.seq = null; if (P.root.parent !== scene) scene.attach(P.root);
  P.dead = true; P.downT = 0; P.downed = true; P.rig && P.rig.set(null);
  for (const p of G.peds) if (p.target === P) { p.target = null; p.burstN = 0; if (p.state === 'fight') { p.state = 'walk'; if (p.block) p.snapToBlock(); } }   // yere düşünce kimse ateşe devam etmez
  P.downDeadClip = P.h.has && P.h.has('Dead'); if (P.downDeadClip) P.h.force('Dead', 0.12);
  G.downCam = { yaw: camYaw, k: 0 };
  // ekran: kırmızı kenar + renk solması + nabız
  let ov = document.getElementById('downOv');
  if (!ov) { ov = document.createElement('div'); ov.id = 'downOv'; ov.innerHTML = '<div class="dt">AĞIR YARALANDIN</div><div class="ds">Bilincin kayıyor… 112 yolda.</div>';
    ov.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;opacity:0;transition:opacity 1.2s;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 35%,rgba(120,0,0,.55) 75%,rgba(20,0,0,.95) 100%)';
    const st = document.createElement('style'); st.textContent = '#downOv .dt{font:900 64px/1 Orbitron,Rajdhani,sans-serif;letter-spacing:.12em;color:#ff2d3c;text-shadow:0 0 24px rgba(255,0,30,.8),0 4px 0 #000}#downOv .ds{margin-top:14px;font:600 18px Rajdhani,sans-serif;color:#ffd5d8;letter-spacing:.2em;text-transform:uppercase}#downOv.on .dt{animation:dpulse 1.1s ease-in-out infinite}@keyframes dpulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.04);opacity:.75}}';
    document.head.appendChild(st); document.body.appendChild(ov); }
  ov.classList.add('on'); setTimeout(() => (ov.style.opacity = '1'), 30);
  G.renderer.domElement.style.transition = 'filter 2.5s'; G.renderer.domElement.style.filter = 'saturate(0.15) contrast(1.15) brightness(0.8)';
  G.audio.fail(); G.audio.hurt && G.audio.hurt(P.pos, 1);
  G.later(5.2, () => { ov.style.opacity = '0'; ov.classList.remove('on'); G.renderer.domElement.style.filter = 'brightness(0)'; });
  G.later(6.4, () => {
    G.renderer.domElement.style.filter = ''; P.downed = false; G.downCam = null;
    respawn('Marvard Acil: bir gece müşahede, sabah taburcu. Kendine iyi bak doktor.');
    nextDay();
    G.hud.big('ERTESİ GÜN · TABURCU', `${G.day}. gün sabahı · Marvard Acil'de tedavin tamamlandı. Hastane faturası −%10`, '', 4);
  });
};
// ağır yaralanmadan sonra: dünya bir gün ileri sarılır. Araç enkazları kaldırılır, arabalar onarılır,
// fren izleri silinir; kan lekeleri ve yıkım kalıntıları (enkaz parçaları, kırık eşyalar) yerinde kalır.
function nextDay() {
  const cur = (23 * 60 + G.clock) % 1440; let add = (10 * 60 - cur + 1440) % 1440; if (add < 6 * 60) add += 1440;
  G.clock += add; G.day = (G.day || 1) + 1;
  for (const v of [...G.vehicles]) {
    if (v === G.player.vehicle) continue;
    const ok = v.repair ? v.repair() : v.hp > 0 && !v.exploded;
    if (!ok || v.mode === 'flee' || v.mode === 'held') G.removeVehicle(v);
    else if (!v.repair) v.hp = v.spec.hp;
  }
  const sk = G.vehicles.find((v) => v.skid); sk && sk.skid.clear && sk.skid.clear();
  for (const p of [...G.peds]) if (p.dead && !p.reviveable) G.removePed(p);
  for (const p of G.peds) if (p.state === 'flee' || p.state === 'fight') { p.state = 'walk'; p.target = null; if (p.block && p.snapToBlock) p.snapToBlock(); }
  G.street && G.street.calm && G.street.calm();
  if (G.crafts) for (const c of G.crafts.list) if (!c.rider && (c.crashed || c.fallen)) { c.fallen = false; c.thrown = null; c.root.parent || G.scene.add(c.root); c.pos.set(c.spawn.x, c.spawn.y, c.spawn.z); c.yaw = c.spawn.yaw; c.crashed = false; c.hp = 100; c.root.visible = true; c.root.position.copy(c.pos); c.root.rotation.set(0, c.yaw, 0.16, 'YXZ'); }
}
function respawn(msg) {
  const P = G.player;
  if (P.vehicle) P.exitVehicle(true);
  if (P.seq && P.seq.v && P.seq.v.mode === 'held') { P.seq.v.mode = 'traffic'; P.seq.v.ai.edge = null; }
  if (P.seq && P.seq.v) P.seq.v.doorT.FL = 0;
  P.seq = null; G.scene.attach(P.root); P.root.scale.set(1, 1, 1);
  P.dead = false; P.hp = 100; camYaw = 0; camPitch = 0.22; P.armor = 0; P.pos.copy(H.spawn); P.yaw = 0; P.vel.set(0, 0, 0); P.root.visible = true; P.root.rotation.set(0, 0, 0);
  G.money = Math.floor(G.money * 0.9); G.wanted = 0;
  if (G.missions.active) G.missions.fail('Görev iptal.');
  for (const v of [...G.vehicles]) if (v.kind === 'police' && v.mode === 'police') G.removeVehicle(v);
  for (const p of [...G.peds]) if (p.cop) G.removePed(p);
  G.hud.toast('HİPOKRAT-9', msg, 'good');
}
G.respawnHospital = (msg) => { respawn(msg); nextDay(); };   // hikâye sonu: hastanede uyanış
let bustT = 0;

/* ---------- oyuncu aracının gerçek farları (tek spot, hep sahnede; yayadayken şiddet 0) ---------- */
setNightUniform(U.uNight);
const headSpot = new THREE.SpotLight(0xe8f0ff, 0, 70, 0.5, 0.45, 1.4); scene.add(headSpot, headSpot.target);
function updateHeadlights() {
  const v = G.player.vehicle;
  if (!v || v.hp <= 0 || v.lightsBroken) { headSpot.intensity = 0; return; }
  const f = v.fwd, L = v.spec.len / 2;
  headSpot.position.set(v.pos.x + f.x * L, v.pos.y + 0.85, v.pos.z + f.z * L);
  headSpot.target.position.set(v.pos.x + f.x * (L + 22), v.pos.y + (v.tPitch ? Math.tan(v.tPitch) * 22 : 0), v.pos.z + f.z * (L + 22)); headSpot.target.updateMatrixWorld();
  { const nk = Math.min(1, Math.max(0.1, (U.uNight.value - 0.3) / 0.5)) * (1 + 0.3 * (G.wetK || 0) * (1 - U.uNight.value)); headSpot.intensity = (G.pov ? 380 : 520) * nk; }   // gündüz sönük, gece tam; kör etmesin
}
/* ---------- iç mekân: konuma göre (ışınlanma yok) ---------- */
G.enterInterior = () => {};
let indoorK = 0;
function updateIndoor(dt) {
  const P = G.player, pp = P.vehicle ? P.vehicle.pos : P.pos;
  const was = G.inside;
  G.inHospital = G.interior.contains(pp);
  G.inAcil = G.inHospital && G.interior.inAcil(pp);
  G.shop = G.inHospital ? null : G.shops.at(pp);
  G.inside = G.inHospital || !!G.shop || !!G.inHome;
  const cam = camera.position, camIn = G.interior.contains(cam) || !!G.shops.at(cam) || !!G.inHome;
  G.weather.update(dt);
  { const wk = G.wetK || 0; G.world.roadMat.roughness = 0.9 - wk * 0.38; G.world.roadMat.metalness = 0.04 + wk * 0.12; }   // kuru yol mat, ıslak yol parlak
  G.world.setRain(G.wetK > 0.02 && !G.shops.at(cam) && !G.inHome);   // hastane içi shader'da kırpılır
  indoorK = damp(indoorK, camIn ? 1 : 0, 3, dt);
  const WO = G.weather.out; scene.fog.density = lerp(WO.fog, 0.0022, indoorK); hemi.intensity = lerp(WO.hemi, 0.4, indoorK); scene.environmentIntensity = lerp(0.8, 0.3, indoorK);
  // içeride beyaz duvar/zemin bloom eşiğini aşıp her yeri beyaz sise boğuyordu: eşik yalnız gerçek ışık kaynaklarını yakalasın
  bloom.threshold = lerp(WO.bth, 2.0, indoorK); bloom.strength = lerp(WO.bs, 0.3, indoorK); renderer.toneMappingExposure = lerp(WO.exp, 0.85, indoorK) * (G.settings ? G.settings.bright : 1);
  if (G.inside && !was && G.started) {
    if (G.inHospital) G.hud.toast(G.inAcil ? 'ACİL SERVİS' : 'HASTANE LOBİSİ', 'Klima, floresan ve kahve kokusu. Polis buraya giremez — aranma seviyen hızla düşer.');
    else if (G.shop && !G.after.mood(G.shop)) G.hud.toast(G.shop.T.name, `${G.shop.T.item} · ₺${G.shop.T.price} — tezgâha yaklaş, E ile al.`);
  }
}
/* ---------- kamera ---------- */
let camYaw = Math.PI, camPitch = 0.22, camDist = 5.5, camLookBehind = 0;
G.camLook = (y, p) => { camYaw = y; camPitch = p; };
// namlu alevi gerçek ışık: çevreyi bir an aydınlatır (tek, hep sahnede duran ışık; shader yeniden derlenmez)
const muzzleL = new THREE.PointLight(0xffb060, 0, 9, 2); scene.add(muzzleL); let muzzleT = 0;
G.muzzleFlash = (p, kind) => { if (camera.position.distanceTo(p) > 70) return; muzzleL.position.copy(p); muzzleL.intensity = kind === 'taser' ? 0 : kind === 'shotgun' || kind === 'rifle' ? 60 : 35; muzzleL.color.setHex(kind === 'taser' ? 0x66ccff : 0xffb060); muzzleT = 0.05; };
G.muzzleUpdate = (dt) => { if (muzzleT > 0) { muzzleT -= dt; if (muzzleT <= 0) muzzleL.intensity = 0; } };
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
const vcam = { ax: 0, on: false, rel: new THREE.Vector3(0, 2, -6) };
function updateCamera(dt) {
  const P = G.player, I = G.input;
  const sens = 0.0024 * (G.settings ? G.settings.sens : 1), inv = G.settings && G.settings.invertY ? -1 : 1;
  camYaw -= I.mdx * sens; camPitch = clamp(camPitch + I.mdy * sens * inv - (P.camKick || 0), -0.35, 1.15); P.camKick = (P.camKick || 0) * 0.6; camYaw += (P.camKickYaw || 0); P.camKickYaw = (P.camKickYaw || 0) * 0.55;
  if (I.wheel) camDist = clamp(camDist + I.wheel * 0.6, 3, 14);
  if (G.crafts.camera(dt, camPos, camTgt, camera, I)) return;
  camera.up.set(0, 1, 0);
  const v = P.vehicle;
  let tgt, dist, height;
  if (v) {
    // sürüş kamerası: alçak ve yakın, yön gecikmeli takip (virajın içini gösterir), gaz/frende hafif ileri-geri, hızla uzar
    const sp = v.speed, vf = v.vf, f = v.fwd;
    vcam.ax = damp(vcam.ax, clamp(v.ax || 0, -12, 8), 4, dt);
    if (Math.abs(I.mdx) + Math.abs(I.mdy) > 0.5) camLookBehind = 0; else camLookBehind += dt;
    const auto = camLookBehind > 1.2 || (sp > 4 && camLookBehind > 0.5);
    if (auto) {
      // ileri giderken hız vektörüne, geri giderken de aracın arkasına (ters bakmaz); viraja girerken hafifçe içe döner
      const head = vf > 2 ? Math.atan2(v.vx, v.vz) : v.yaw;
      const into = clamp((v.r || 0) * 0.16, -0.14, 0.14) * Math.min(1, sp / 8);
      camYaw += angDiff(camYaw, head + into) * Math.min(1, dt * (sp > 3 ? 2.2 + Math.min(2.5, sp * 0.06) : 0.9));
      camPitch = damp(camPitch, G.pov ? 0.06 : 0.13 + Math.min(0.05, sp * 0.002), 2.5, dt);
    }
    const len = v.spec.len, hg = v.spec.hgt;
    const ahead = Math.min(2.2, 0.6 + sp * 0.05) * (vf >= -1 ? 1 : 0);
    tgt = v.pos.clone().setY(v.pos.y + hg * 0.72); tgt.x += f.x * ahead; tgt.z += f.z * ahead;
    dist = len * 0.82 + 2.4 + Math.min(2.6, sp * 0.06) + clamp(vcam.ax * 0.05, -0.45, 0.4);
    height = hg * 0.42 + 0.2;
    vcam.on = true;
  } else { tgt = P.pos.clone().setY((G.floorAt ? G.floorAt(P.pos.x, P.pos.z, P.pos.y) : 0) + 1.55 - 0.5 * (P.crK || 0)); dist = camDist; height = 0.25; camLookBehind = 0; vcam.on = false; }
  if (G.downCam && P.downed) {
    const dc = G.downCam; dc.k = Math.min(1, dc.k + dt * 0.28); dc.yaw += dt * 0.12;
    const e = dc.k * dc.k * (3 - 2 * dc.k), sb = P.h.bone && P.h.bone('spine'), body = sb ? sb.getWorldPosition(new THREE.Vector3()) : P.pos.clone(); body.y = Math.min(body.y, 0.5);
    const d = lerp(5, 2.7, e), pit = lerp(0.35, 1.15, e);
    const want = body.clone().add(new THREE.Vector3(-Math.sin(dc.yaw) * Math.cos(pit) * d, Math.sin(pit) * d, -Math.cos(dc.yaw) * Math.cos(pit) * d));
    camPos.lerp(want, 1 - Math.exp(-4 * dt)); camTgt.lerp(body, 1 - Math.exp(-6 * dt));
    camera.position.copy(camPos); camera.lookAt(camTgt); camera.fov = damp(camera.fov, 48, 2, dt); camera.updateProjectionMatrix();
    return;
  }
  // nişan (sağ tık): omuz üstü yakın kamera
  P.adsK = damp(P.adsK || 0, !v && I.aim && G.WEAPONS[P.weapon].gun ? 1 : 0, 12, dt);
  if (!v) { dist = lerp(dist, 2.1, P.adsK); height = lerp(height, 0.12, P.adsK); }
  { const hb = P.h.bone && P.h.bone('head'); if (hb) hb.scale.setScalar((G.pov || P.sitAt) && !P.seq && !v ? 0.001 : 1); }   // POV'da kafa görüşü kapatmasın
  if (G.cockpit) G.cockpit.update(dt, G.pov && !P.seq ? v : null);   // araç içi kokpit yalnız POV'da
  if ((G.pov || P.sitAt) && !P.seq) { povCamera(dt, v); return; }
  if (camera.near !== 0.1) { camera.near = 0.1; P.root.visible = !P.vehicle || P.root.parent !== scene; }
  if (G.inside) dist = Math.min(dist, 4.2);
  const cp = Math.cos(camPitch), back = new THREE.Vector3(-Math.sin(camYaw) * cp, Math.sin(camPitch), -Math.cos(camYaw) * cp);
  // omuz üstü kayma
  const side = !v ? new THREE.Vector3(-Math.cos(camYaw), 0, Math.sin(camYaw)).multiplyScalar(-0.55 - 0.2 * (P.adsK || 0)) : new THREE.Vector3();
  const pivot = tgt.clone().add(side).add(new THREE.Vector3(0, height, 0));
  const want = G.world.raycast(pivot, back, dist + 0.3);
  let d = Math.max(1.2, Math.min(dist, want - 0.3));
  // tepeler: kamera ile oyuncu arasına yamaç girerse kamerayı öne çek (arazinin içinden görüntü olmasın)
  if (G.terrain && G.terrain.inHills(pivot.x, pivot.z)) for (let k = 1; k <= 12; k++) { const t = d * k / 12, px = pivot.x + back.x * t, py = pivot.y + back.y * t, pz = pivot.z + back.z * t;
    if (py < G.terrain.h(px, pz) + 0.45) { d = Math.max(1.2, d * (k - 1) / 12); break; } }
  const desired = pivot.clone().addScaledVector(back, d);
  { const gy = G.terrain ? G.terrain.h(desired.x, desired.z) : 0; if (desired.y < gy + 0.3) desired.y = gy + 0.3; }
  if (v) { const rw = desired.clone().sub(pivot); vcam.rel.lerp(rw, 1 - Math.exp(-(rw.length() < vcam.rel.length() - 0.4 ? 40 : 14) * dt)); camPos.copy(pivot).add(vcam.rel); }   // araca göre bağıl: hızda geride kalmaz, sadece açı yumuşar
  else camPos.lerp(desired, 1 - Math.exp(-18 * dt));
  if (camPos.distanceTo(desired) > 30) camPos.copy(desired);
  if (G.terrain) { const gy = G.terrain.h(camPos.x, camPos.z) + 0.35; if (camPos.y < gy) camPos.y = gy; }
  if (v) camTgt.copy(pivot); else { camTgt.lerp(pivot, 1 - Math.exp(-20 * dt)); if (camTgt.distanceTo(pivot) > 30) camTgt.copy(pivot); }
  if (G.inHome) { const h = G.inHome, Y = G.homes.Y0; camPos.x = Math.max(h.cx - 5.75, Math.min(h.cx + 5.75, camPos.x)); camPos.z = Math.max(h.cz - 4.25, Math.min(h.cz + 4.25, camPos.z)); camPos.y = Math.max(Y + 0.4, Math.min(Y + 2.55, camPos.y)); }   // ev içi: kamera duvarların içinde kalsın
  camera.position.copy(camPos);
  if (shakeK > 0) { camera.position.add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(shakeK * 0.5)); shakeK = Math.max(0, shakeK - dt * 2); }
  camera.lookAt(camTgt);
  camera.fov = damp(camera.fov, (v ? 60 + Math.min(14, v.speed * 0.32) + clamp(vcam.ax * 0.25, -1.5, 1.5) : 60 - 16 * (P.adsK || 0)) + (G.settings ? G.settings.fovAdd : 0), v ? 3 : 10, dt); if (G.fovPunch > 0.01) { camera.fov += G.fovPunch; G.fovPunch *= Math.exp(-dt * 18); } camera.updateProjectionMatrix();
  P.camYaw = camYaw; G.camYawForMap = -camYaw;
}

// birinci şahıs (POV): V ile aç/kapat
let povVYaw = null, povV = null;
import('./cockpit.js').then((m) => { G.cockpit = m.createCockpit(G); }).catch((e) => console.warn('kokpit', e));
function povCamera(dt, v) {
  const P = G.player;
  if (v) {   // araçta: bakış aracın dönüşünü izler, fare ile etrafa bakılır, bırakınca yavaşça öne döner
    if (povV !== v || povVYaw == null) { camYaw = v.yaw; camPitch = 0.06; povV = v; povVYaw = v.yaw; }
    let d = v.yaw - povVYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw += d; povVYaw = v.yaw;
    let off = camYaw - v.yaw; off = Math.atan2(Math.sin(off), Math.cos(off));
    if (Math.abs(v.speed || 0) > 3) camYaw -= off * (1 - Math.exp(-1.5 * dt));
  } else { povV = null; povVYaw = null; }
  camPitch = clamp(camPitch, -1.2, 1.25);
  const cp = Math.cos(camPitch), look = new THREE.Vector3(Math.sin(camYaw) * cp, -Math.sin(camPitch), Math.cos(camYaw) * cp);
  let eye;
  if (v) {
    const lx = v.spec.wid * 0.22, ly = v.spec.hgt * (v.spec.hgt > 2 ? 0.74 : 0.935), lz = v.spec.hgt > 2 ? v.spec.len / 2 - 1.75 : -0.22, c = Math.cos(v.yaw), sn = Math.sin(v.yaw);
    eye = new THREE.Vector3(v.pos.x + lx * c + lz * sn, v.pos.y + ly, v.pos.z - lx * sn + lz * c);
    P.root.visible = false;
  } else {
    if (P.sitAt) {   // poliklinikte bilgisayar başında: oturan doktorun gözünden
      const hb = P.h.bone('head'); eye = hb ? hb.getWorldPosition(new THREE.Vector3()) : P.pos.clone().setY(1.2);
      eye.y += 0.06; eye.x += Math.sin(P.sitAt.rot) * 0.12; eye.z += Math.cos(P.sitAt.rot) * 0.12;
      P.root.visible = true;
    } else {
    eye = P.pos.clone().setY(P.pos.y + 1.6 - 0.5 * (P.crK || 0)).add(new THREE.Vector3(Math.sin(camYaw) * 0.22, 0, Math.cos(camYaw) * 0.22));
    P.yaw = camYaw; P.root.visible = true;
    }
  }
  camPos.copy(eye); camTgt.copy(eye).add(look);
  camera.near = 0.05; camera.position.copy(eye);
  if (shakeK > 0) { camera.position.add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(shakeK * 0.25)); shakeK = Math.max(0, shakeK - dt * 2); }
  camera.lookAt(camTgt);
  camera.fov = damp(camera.fov, v ? 72 + Math.min(12, v.speed * 0.25) : 70, 4, dt); camera.updateProjectionMatrix();
  P.camYaw = camYaw; G.camYawForMap = -camYaw;
}

/* ---------- nüfus yönetimi ---------- */
const TRAFFIC0 = MOB ? 16 : 26, PEDS0 = MOB ? 22 : 38;
let TRAFFIC = TRAFFIC0, PEDS = PEDS0;
G.setDensity = (k) => { TRAFFIC = Math.round(TRAFFIC0 * k); PEDS = Math.round(PEDS0 * k); };   // Çok Düşük ayarda kalabalık azalır
if (G.perf && G.perf.key === 'cokdusuk') G.setDensity(0.55);
function populate(dt) {
  const P = G.player, pp = P.vehicle ? P.vehicle.pos : P.pos;
  // uzaktakileri sil
  for (const v of [...G.vehicles]) {
    const d = v.pos.distanceTo(pp);
    if (v === P.vehicle || v === G.chaseTarget || v.kind === 'ambulance') continue;
    if ((v.mode === 'traffic' || v.mode === 'flee' || (v.mode === 'parked' && v.wasTraffic) || v.hp <= -50) && d > 230) G.removeVehicle(v);
    else if (v.mode === 'police' && d > 320) G.removeVehicle(v);
  }
  for (const p of [...G.peds]) if (p.pos.distanceTo(pp) > 170 && !p.mission) G.removePed(p);
  // trafik
  const traffic = G.vehicles.filter((v) => v.mode === 'traffic').length;
  if (traffic < TRAFFIC) {
    const e = G.world.edges[Math.floor(Math.random() * G.world.edges.length)];
    const A = G.world.nodes[e.a], B = G.world.nodes[e.b];
    const [from, to] = Math.random() < 0.5 ? [A, B] : [B, A];
    const t = 0.25 + Math.random() * 0.5, len = Math.hypot(to.x - from.x, to.z - from.z), dx = (to.x - from.x) / len, dz = (to.z - from.z) / len;
    const lane = e.w >= 30 ? 7.5 : e.w / 4;
    const x = from.x + (to.x - from.x) * t - dz * lane, z = from.z + (to.z - from.z) * t + dx * lane;
    const d = Math.hypot(x - pp.x, z - pp.z);
    const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir);
    const visible = ((x - camera.position.x) * camDir.x + (z - camera.position.z) * camDir.z) > 0 && d < 120;
    if (d > 70 && d < 210 && !visible && z < SEA - 10) {
      const r = Math.random(), kind = r < 0.14 ? 'taxi' : r < 0.22 ? 'dolmus' : r < 0.26 ? 'police' : 'car';
      const gang = kind === 'car' && Math.random() < 0.12;   // siyah, cam filmli çete arabası
      const v = G.spawnVehicle(kind, x, z, Math.atan2(dx, dz), { mode: 'traffic', paint: gang ? 0x0b0b0e : null }); v.gang = gang;
      v.sirenOn = false; v.setEdge(from.id, to.id); v.wasTraffic = true;
      const sp = e.w >= 30 ? 18 : 10; v.vx = dx * sp; v.vz = dz * sp;
    }
  }
  // yayalar
  const civ = G.peds.filter((p) => !p.cop).length;
  // yaya gölgeleri yalnız yakında (35 m): uzaktakiler seçilmiyor ama gölge geçişinde kemikli mesh başına ciddi maliyet
  if ((populate.sT = (populate.sT || 0) - dt) <= 0) {
    populate.sT = 0.5; const cp = camera.position;
    for (const p of G.peds) {
      const on = p.pos.distanceTo(cp) < 35;
      if (p._shOn === on) continue; p._shOn = on;
      if (!p._shM) { p._shM = []; p.root.traverse((o) => { if (o.isMesh && o.castShadow) p._shM.push(o); }); }
      for (const o of p._shM) o.castShadow = on;
    }
  }
  // yakındaki bloklardan doğur (eskiden tüm haritadan rastgele blok seçiliyordu → büyük haritada denemelerin çoğu boşa gidiyor, sokaklar boş kalıyordu)
  if ((populate.nT = (populate.nT || 0) - dt) <= 0) { populate.nT = 1; populate.near = G.world.blocks.filter((b) => !b.hosp && Math.hypot((b.cx ?? (b.x0 + b.x1) / 2) - pp.x, (b.cz ?? (b.z0 + b.z1) / 2) - pp.z) < 170); }
  const wantPeds = Math.round(PEDS * (G.pedMul || 1)), nearB = populate.near || [];
  for (let k = 0, tries = civ < wantPeds * 0.6 ? 4 : 1; k < tries && civ + k < wantPeds && nearB.length; k++) {
    const b = nearB[Math.floor(Math.random() * nearB.length)];
    const side = Math.floor(Math.random() * 4), t = Math.random();
    const x = side < 2 ? b.x0 + t * (b.x1 - b.x0) : side === 2 ? b.x0 : b.x1, z = side >= 2 ? b.z0 + t * (b.z1 - b.z0) : side === 0 ? b.z0 : b.z1;
    const d = Math.hypot(x - pp.x, z - pp.z);
    if (d > 35 && d < 140 && z < SEA - 4) G.spawnPed(x, z, { block: b });
  }
  // polis
  if (G.wanted > 0) {
    const cops = G.vehicles.filter((v) => v.mode === 'police' && v.hp > 0).length;
    if (cops < G.copCap()) {
      const n = G.world.nodes[Math.floor(Math.random() * G.world.nodes.length)];
      const d = Math.hypot(n.x - pp.x, n.z - pp.z);
      if (d > 90 && d < 200) { const v = G.spawnVehicle('police', n.x, n.z, Math.atan2(pp.x - n.x, pp.z - n.z), { mode: 'police' }); v.sirenOn = true; v.driver = 'npc'; }
    }
  }
}

// yıldızlar: polis seni görüyorsa sabit, görüş dışındaysan (arama) yanıp söner
{ const st = document.createElement('style'); st.textContent = '#stars.seen .on{animation:none}'; document.head.appendChild(st); }
// 1★: 1 ekip (ya da 1-2 yaya polis), 2★: 2, 3★: 4, 4★: 6, 5★: 8 ekip
G.copCap = () => [0, 1, 2, 4, 6, 8][clamp(G.wanted | 0, 0, 5)];
let copUnitT = 0;
function copUnits(pp, dt) {
  if ((copUnitT -= dt) > 0) return; copUnitT = 0.5;
  const cap = G.copCap();
  const cars = G.vehicles.filter((v) => v.kind === 'police' && v.mode === 'police' && v.hp > 0 && v.driver === 'npc').sort((a, b) => a.pos.distanceToSquared(pp) - b.pos.distanceToSquared(pp));
  for (let i = cap; i < cars.length; i++) { const v = cars[i]; v.mode = 'traffic'; v.sirenOn = false; v.ai.edge = null; v.ai.chaseT = 0; v.ai.sees = false; v.ai.lastSeen = null; v.ai.srch = null; }
  const feet = G.peds.filter((p) => p.cop && !p.dead).sort((a, b) => a.pos.distanceToSquared(pp) - b.pos.distanceToSquared(pp));
  feet.forEach((p, i) => { const pat = i >= cap * 2; if (pat && !p._patrol) { p._seen = false; p._last = null; p._srch = null; } p._patrol = pat; });
}
// havada mı: yamaç paraşütü ya da yerden 3 m'den yüksekte helikopter/uçak
G.airborne = () => { const P = G.player; if (G.hills && G.hills.gliding) return true; const c = P.craft;
  return !!(c && (c.type === 'heli' || c.type === 'jet') && c.pos.y - (G.floorAt ? G.floorAt(c.pos.x, c.pos.z, c.pos.y) : 0) > 3); };
let glideLoseT = 0;
function wantedLogic(dt) {
  if (G.player.dead) return;
  // yamaç paraşütü: yerdeki polis seni izleyemez — birkaç saniye süzülünce izini kaybeder, yeni ekip çıkmaz
  if (G.hills && G.hills.gliding) {
    if (G.wanted > 0 && (glideLoseT += dt) > 4) { G.wanted = 0; G.starPend = 0; G.hud.toast('İZ KAYBOLDU', 'Polis seni gökyüzünde takip edemedi.', 'good');
      for (const v of G.vehicles) if (v.mode === 'police' && v.driver === 'npc') { v.mode = 'traffic'; v.sirenOn = false; v.ai.edge = null; v.ai.chaseT = 0; v.ai.sees = false; v.ai.lastSeen = null; v.ai.srch = null; } }
    return;
  } else glideLoseT = 0;
  const P = G.player, pp = P.vehicle ? P.vehicle.pos : P.pos;
  // trafik polisleri olayı görürse kovalar
  { let n = G.vehicles.filter((v) => v.kind === 'police' && v.mode === 'police' && v.hp > 0).length; const cap = G.copCap ? G.copCap() : 6;
    for (const v of G.vehicles) if (n < cap && v.kind === 'police' && v.mode === 'traffic' && !v.aylin && G.wanted > 0 && v.pos.distanceTo(pp) < 80) { v.mode = 'police'; v.sirenOn = true; n++; } }
  const copPrompt = () => G.hud._prompt && /POLİS:|ELLER HAVADA|KELEPÇE/.test(G.hud._prompt);
  if (G.wanted <= 0) { G.killedThisWanted = false; G.wantedHeat = 0; G.starPend = 0; G.resistT = 0; { const st = document.getElementById('stars'); if (st && st.classList.contains('seen')) st.classList.remove('seen'); } if (copPrompt()) G.hud.prompt(null); return; }
  // görüş dışında kalma süresi: hiçbir polis (araç ya da yaya) seni görmüyorsa sayaç işler; 1-2 yıldızda ~20 sn, 3+ yıldızda ~35 sn sonra bir yıldız düşer
  const seen = !G.inside && (!!G.heliSees || G.vehicles.some((v) => v.mode === 'police' && v.hp > 0 && v.ai.sees) || G.peds.some((p) => p.cop && !p.dead && p._seen));
  G.copsSee = seen;
  // bekleyen suçlar ve direniş: polis görürken zamanla bir yıldız daha (1→2 ~45 sn, 2→3 ~60 sn direnişte)
  G.resistT = seen && !P.surrender ? (G.resistT || 0) + dt : Math.max(0, (G.resistT || 0) - dt * 0.5);
  if (seen && G.wanted < 5 && G.t - (G.starT || 0) >= 12 && ((G.starPend || 0) > 0 || (G.wanted < 3 && G.resistT > (G.wanted === 1 ? 45 : 60)))) {
    if (G.starPend > 0) G.starPend--; else G.resistT = 0;
    G.wanted++; G.starT = G.t; G.audio.star(); G.hud.toast('POLİS TELSİZİ', `${'★'.repeat(G.wanted)} Şüpheli direniyor, destek ekip yolda!`, 'bad');
  }
  // yıldıza göre ekip sınırı: fazlası devriyeye döner
  copUnits(pp, dt);
  G.wantedHeat = seen ? 0 : G.wantedHeat + dt * (G.inside ? 4 : 1);
  { const st = document.getElementById('stars'); if (st) st.classList.toggle('seen', seen); }
  if (G.wantedHeat > (G.wanted >= 3 ? 35 : 20)) { G.wanted--; G.wantedHeat = 0; G.hud.toast('POLİS TELSİZİ', G.wanted ? 'Şüpheliyi kaybettik, aramaya devam.' : 'Arama sonlandırıldı. Herkes karakola.', 'good'); }
  // polisler araçtan iner
  for (const v of G.vehicles) if (v.mode === 'police' && v.hp > 0 && !v.crewOut && v.pos.distanceTo(pp) < 18 && v.speed < 3 && !P.vehicle) {
    v.crewOut = true;
    for (const s of [-1, 1]) { const c = G.spawnPed(v.pos.x - Math.cos(v.yaw) * 2 * s, v.pos.z + Math.sin(v.yaw) * 2 * s, { cop: true }); if (c) c.unit = v; }
  }
  // yakalanma
  const slow = P.vehicle ? P.vehicle.speed < 1.5 : Math.hypot(P.vel.x, P.vel.z) < 1.2;
  const copClose = G.peds.some((p) => p.cop && !p.dead && p.stun <= 0 && p.pos.distanceTo(pp) < 1.8) || (P.vehicle && G.vehicles.some((v) => v.mode === 'police' && v.hp > 0 && v.pos.distanceTo(pp) < 6.5));
  // yaya polis mesafede bekliyor: teslim ol çağrısı; uzun süre uymazsan yaklaşırlar
  const copNear = !P.vehicle && G.peds.some((p) => p.cop && !p.dead && p.pos.distanceTo(pp) < 22);
  if (copNear && !P.surrender) { G.copStand = (G.copStand || 0) + dt; if (G.copStand > 7) G.copAdvance = true; } else if (!copNear) { G.copStand = 0; G.copAdvance = false; }
  if (copClose && slow && G.wanted > 0) { bustT += dt * (P.surrender ? 1.6 : 1); G.hud.prompt(P.surrender ? `<b>KELEPÇELENİYORSUN…</b> ${Math.max(0, 3 - bustT).toFixed(1)}` : `<b>YAKALANIYORSUN!</b> Kaç! ${Math.max(0, 3 - bustT).toFixed(1)}`); }
  else if (copNear && !P.surrender) G.hud.prompt('<b>POLİS:</b> "Teslim ol!" · <b>T</b> ellerini kaldır · ya da kaç');
  else if (bustT > 0) { bustT = Math.max(0, bustT - dt * 2); if (bustT === 0) G.hud.prompt(null); }
  else if (P.surrender) G.hud.prompt('<b>ELLER HAVADA</b> · polis yaklaşıyor, kıpırdama');
  else if (copPrompt()) G.hud.prompt(null);
  if (bustT > 3) {
    bustT = 0; G.hud.prompt(null);
    const gave = P.surrender; P.surrender = false; G.copAdvance = false; G.copStand = 0;
    if (gave) { G.hud.big('GÖZALTI', 'Teslim oldun. İfaden alındı, idari para cezası kesildi ve serbest bırakıldın.', '', 4); G.money = Math.max(0, G.money - 300); }
    else { G.hud.big('GÖZALTI', 'Rüşvet olarak yarım maaş gitti… Sonra seni hastanenin önüne bıraktılar.', 'bad', 4); G.money = Math.floor(G.money * 0.85); }
    setTimeout(() => respawn('Avukatın Hipokrat-9 seni çıkardı.'), 2500);
    G.player.dead = true;
  }
}

/* ---------- araç-yaya çarpışması ---------- */
function runOvers() {
  for (const v of G.vehicles) {
    if (v.speed < 4) continue;
    const f = v.fwd;
    for (const p of G.peds) {
      if (p.dead) continue;
      const dx = p.pos.x - v.pos.x, dz = p.pos.z - v.pos.z; if (dx * dx + dz * dz > 20) continue;
      const lf = dx * f.x + dz * f.z, ls = dx * -f.z + dz * f.x;
      if (Math.abs(lf) < v.spec.len / 2 + 0.3 && Math.abs(ls) < v.spec.wid / 2 + 0.3) {
        p.kill(false, v.driver === 'player', new THREE.Vector3(v.vx, 0, v.vz).normalize());
        if (v.driver === 'player' && G.street) G.street.event(p.pos, 'car', p);
        if (v.speed > 16 && G.gore && Math.random() < 0.4) G.gore.spray(p.pos.clone().setY(1), new THREE.Vector3(v.vx, 0.3, v.vz).normalize(), 1.4);
        p.pos.x += v.vx * 0.15; p.pos.z += v.vz * 0.15;
        if (v.driver === 'player') { G.audio.crash(0.5, p.pos); G.shake(0.2); if (G.missions.active && G.missions.active.id === 'amb') G.hud.toast('112 MERKEZ', 'Bir hastayı kurtarmaya giderken başka birini ezme doktor!', 'bad'); }
      }
    }
  }
}

/* ---------- etkileşimler ---------- */
let promptOwner = null;
function interactions() {
  const P = G.player, I = G.input;
  if (P.dead) return;
  // silah seçimi
  if (!G.arms.menuOn) for (let i = 0; i < WEAPONS.length; i++) if (I.pressed('Digit' + (i + 1))) P.setWeapon(WEAPONS[i].id);
  if (I.wheel && I.k('AltLeft')) { const own = WEAPONS.filter((w) => P.owned[w.id]); const c = own.indexOf(WEAPONS[P.weapon]); P.setWeapon(own[(c + Math.sign(I.wheel) + own.length) % own.length].id); }
  if ((I.mouse && WEAPONS[P.weapon].auto && I.locked) || I.mousePressed || I.tb.fire) P.attack();
  if (I.pressed('KeyQ')) G.audio.radio();
  if (I.pressed('KeyV')) { G.pov = !G.pov; if (!G.pov) camPitch = 0.2; G.hud.toast('KAMERA', G.pov ? 'Birinci şahıs (POV). V ile geri dön.' : 'Üçüncü şahıs kamera.'); }
  // elle vites: X yükselt, Z düşür (ilk basışta otomatikten çıkar); B otomatiğe döner
  if (P.vehicle && P.vehicle.shift && P.vehicle.kind !== 'moto' && !G.modal) {
    const pv = P.vehicle;
    if (I.pressed('KeyX')) { if (pv.shift(1) && !pv._manTold) { pv._manTold = true; G.hud.toast('ELLE VİTES', 'X vites yükselt · Z düşür · B otomatik', 'info'); } }
    if (I.pressed('KeyZ')) pv.shift(-1);
    if (I.pressed('KeyB') && pv.manual) { pv.manual = false; G.hud.toast('OTOMATİK VİTES', 'Vitesleri araç değiştiriyor', 'info'); }
  }
  if (I.pressed('KeyH') && P.vehicle) { if (P.vehicle.kind === 'moto' && G.audio.hasSample && G.audio.hasSample('moto_horn')) G.audio.sample('moto_horn', null, 0.6); else G.audio.horn(P.vehicle.pos, 1); }
  if (I.pressed('KeyM')) { G.mapOpen = !G.mapOpen; G.hud.toggleMap(G.mapOpen); }
  if (I.pressed('KeyG') && P.vehicle && P.vehicle.siren) P.vehicle.sirenOn = !P.vehicle.sirenOn;
  // araç
  if (I.pressed('KeyF') || I.tbPressed('enter')) {
    if (P.craft) G.crafts.exit();
    else if (P.vehicle) P.exitVehicle();
    else { const v = !G.inside && nearestVehicle(G, P.pos, 3); if (v && v.hp > 0) P.enterVehicle(v); else if (!P.seq && !P.dead) G.crafts.tryEnter(P.pos); }
  }
  let prompt = P.craft || P.vehicle ? null : G.crew && G.crew.interact ? G.crew.interact(P.pos, I.k('KeyE') && !G.modal) : null;   // sahada yaralı ekip arkadaşı
  if (!prompt) prompt = P.craft ? null : G.arms.interact(P, I);
  if (!prompt && G.shop && !(P.vehicle || P.craft) && !G.shop.T.gun) {
    const S = G.shop, T = S.T;
    if (P.pos.distanceTo(S.counter) < 2.6) {
      const price = G.after.price(S), no = G.after.refuses(S);
      prompt = no ? `<b>${T.name}</b> sana satmıyor · polis peşindeyken` : `<b>E</b> ${T.item} al · ₺${price}${price !== T.price ? ' <span style="color:#ff9a1a">(zamlı)</span>' : ''} <span style="opacity:.7">(${T.desc})</span>`;
      if (!no && (I.pressed('KeyE') || I.tbPressed('act'))) {
        if (G.money < price) { G.audio.fail(); G.hud.toast(T.name, 'Paran yetmiyor doktor. Görev yap, hasta kurtar.', 'bad'); }
        else {
          G.money -= price; G.audio.money();
          if (S.kind === 'eczane') P.hp = 100; else if (S.kind === 'doner') P.hp = Math.min(100, P.hp + 40); else if (S.kind === 'kahve') P.hp = Math.min(100, P.hp + 20);
          else if (S.kind === 'zirh') P.armor = 100; else if (S.kind === 'nalbur') { P.ammo = (P.ammo || 0) + 24; G.hud.weapon(); }
          G.hud.toast(T.name, `${T.item} alındı. ${T.desc}`, 'good');
        }
      }
    }
  }
  if (!prompt && !(P.vehicle || P.craft) && !P.seq && G.inHospital && !G.modal && !G.clinicOpen && G.juniors) prompt = G.juniors.interact(P.pos, I.pressed('KeyE') || I.tbPressed('act'));
  if (!prompt && !(P.vehicle || P.craft) && !P.seq && G.inHospital && !G.modal) prompt = G.poli.interact(P.pos, I.pressed('KeyE') || I.tbPressed('act'));
  if (!prompt && !(P.vehicle || P.craft) && !P.seq && G.inHospital && !G.modal && !P.sitAt) prompt = G.stretch.interact(P.pos, I.pressed('KeyE') || I.tbPressed('act'));
  if (!prompt && G.inHome && G.homes && !G.modal) prompt = G.homes.interact(P.pos, I.pressed('KeyE') || I.tbPressed('act')) || '';
  if (!prompt && !(P.vehicle || P.craft) && !P.seq && !G.modal && !G.clinicOpen && !G.inHospital) prompt = G.estate.interact(P.pos, I.pressed('KeyE') || I.tbPressed('act')) || G.tr.interact(P.pos, I.pressed('KeyE') || I.tbPressed('act'));
  if (!prompt && G.simitci && !(P.vehicle || P.craft) && !P.seq && !G.modal && !G.clinicOpen) prompt = G.simitci.interact(P.pos, I.pressed('KeyE') || I.tbPressed('act'));
  if (!prompt && G.roofLift && !(P.vehicle || P.craft) && !P.seq && !G.modal && !G.clinicOpen) prompt = G.roofLift.interact(P.pos, I.pressed('KeyE') || I.tbPressed('act'));
  if (!prompt && !(P.vehicle || P.craft) && !P.seq && !G.modal && !G.clinicOpen) prompt = G.twoLives.interact(P.pos, I.pressed('KeyE') || I.tbPressed('act'));
  if (!prompt && !(P.vehicle || P.craft) && !P.seq && G.inHospital && !P.sitAt) prompt = G.clinic.interact(P.pos, I.pressed('KeyE') || I.tbPressed('act'));
  if (!(P.vehicle || P.craft) && !P.seq) {
    // canlandır
    let down = null, bd = 2.2;
    for (const p of G.peds) if (p.dead && p.reviveable) { const d = p.pos.distanceTo(P.pos); if (d < bd) { bd = d; down = p; } }
    if (down) {
      prompt = '<b>E</b> Hipokrat Yemini: yere düşeni canlandır';
      if (I.pressed('KeyE') || I.tbPressed('act')) {
        down.reviveable = false;
        G.defib.start(2, (ok) => {
          if (ok) { down.revive(); down.state = 'flee'; down.fear = 3; G.money += 200; G.stats.saved++; G.audio.money();
            G.hud.toast('HAYAT KURTARDIN', '+₺200 · Aranma seviyesi düştü. Halk seni seviyor.', 'good'); G.wanted = Math.max(0, G.wanted - 1); }
          else { G.hud.toast('KAYBETTİK', 'Ritim geri gelmedi…', 'bad'); }
        });
      }
    }
    const v = nearestVehicle(G, P.pos, 3);
    if (!prompt && !(v && v.hp > 0)) prompt = G.crafts.prompt(P.pos);
    if (!prompt && v && v.hp > 0) prompt = `<b>F</b> ${v.driver === 'npc' ? 'aracı çal' : 'araca bin'}${v.kind === 'ambulance' ? ' · ambulans' : v.kind === 'police' ? ' · POLİS!' : ''}`;
  } else if (P.vehicle && P.vehicle.siren) prompt = null;
  // görev kendi yazısını gösteriyorsa ona dokunma; sadece kendi gösterdiğimizi güncelle/temizle
  if (!G.missions.promptOwned) { if (prompt) { if (G.hud._prompt !== prompt) G.hud.prompt(prompt); promptOwner = prompt; } else if (promptOwner) { if (G.hud._prompt === promptOwner) G.hud.prompt(null); promptOwner = null; } }
}

/* ======================= DÖNGÜ ======================= */
let last = performance.now() / 1000, started = false, frames = 0;
const fpsW = { sum: 0, n: 0, t: 0 };
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now() / 1000;
  let dt = Math.min(0.05, now - last); last = now;
  tick(dt);
}
// test: oyunu sabit adımlarla ilerlet (arka plandaki sekmede rAF yavaşlar)
window.__dbg.run = (sec, h = 1 / 30) => { for (let t = 0; t < sec; t += h) tick(h, true); };
// sahipsiz pencere bayrağı: G.modal açık ama hiçbir pencere açık değilse oyun donup kalmasın
G.modalWho = G.modalWho || [];
let orphanT = 0;
function modalWatch(dt) {
  if (!G.modal) { orphanT = 0; return; }
  const any = G.modalWho.some((f) => { try { return !!f(); } catch (e) { return true; } });
  if (any) { orphanT = 0; return; }
  if ((orphanT += Math.max(dt, 1 / 60)) > 1) { G.modal = false; orphanT = 0; console.warn('sahipsiz G.modal kapatıldı'); }
}
function tick(dt, quiet = false) {
  modalWatch(dt);
  // ağır çekim (kafadan vuruş): kısa süre zaman yavaşlar
  if (G.slowmo > 0) { G.slowmo -= dt; dt *= G.slowK || 0.3; }
  G.dt = dt; G.t += dt;
  if (G.hotCrime) {   // görev suçu: tanık polis ya da olay yerinde oyalanma
    const H = G.hotCrime, pp = G.player.vehicle ? G.player.vehicle.pos : G.player.pos, near = pp.distanceTo(H.pos) < 30;
    H.stay = near ? (H.stay || 0) + dt : 0;
    const seen = G.t - H.last < 40 && G.copsNear(pp, 28), stayed = H.stay > 15;
    if (seen || stayed) { G.hotCrime = null; const m = G.missions; if (m) m._hot = true;
      const was = G.wanted || 0; G.wanted = Math.max(was, 2); G.starT = G.t; G.wantedHeat = 0;
      if (G.wanted > was) { G.audio.star && G.audio.star(); G.hud.toast('POLİS TELSİZİ', seen ? `★★ Bir ekip seni ${H.why} sırasında gördü! Takip başladı.` : `★★ Olay yerinde fazla oyalandın (${H.why}). Polis geldi!`, 'bad'); } }
    else if (G.t - H.last > 60 && !near) G.hotCrime = null;   // iz soğudu
  }
  const P = G.player;
  if (started && !G.modal && !document.hidden) {
    G.clock += dt * 1.0;   // 24 oyun saati ≈ 24 dk
    interactions();
    P.update(dt);
    G.crafts.update(dt); if (G.homes) G.homes.update(dt); G.tr.update(dt); if (G.cityLife) G.cityLife.update(dt); G.estate.update(dt);
    { const cp = camera.position;   // kameradan 80 m ötedeki sıradan trafik: 2 karede bir (birikmiş süreyle) güncellenir
      for (const v of G.vehicles) { const far = v.driver === 'npc' && v.mode === 'traffic' && v !== G.chaseTarget && v.pos.distanceToSquared(cp) > 6400;
        if (!far) { const a = v._acc || 0; v._acc = 0; v._fc = 0; v.update(dt + a); continue; }
        v._acc = (v._acc || 0) + dt; v._fc = (v._fc || 0) + 1; if (v._fc >= 2) { v.update(v._acc); v._acc = 0; v._fc = 0; } } }
    debrisUpdate(G, dt);
    vehicleContacts(G.vehicles, G);
    runOvers();
    for (const p of G.peds) p.update(dt);
    populate(dt);
    wantedLogic(dt);
    G.missions.update(dt);
    G.pickups.update(dt);
    G.gore.update(dt); G.cover.update(dt); G.pursuit.update(dt); G.after.update(dt); G.knock.update(dt); if (G.suburbs) G.suburbs.update(dt); if (G.esnaf) G.esnaf.update(dt); if (G.mahalle) G.mahalle.update(dt); if (G.toren) G.toren.update(dt); if (G.epilog) G.epilog.update(dt); G.street.update(dt); G.arms.update(dt); G.shells.update(dt);
    G.taserFX.update(dt, G.player.rig && G.player.rig.kind === 'taser' ? G.player.rig.muzzle(new THREE.Vector3()) : null);
    G.clinic.update(dt); G.poli.update(dt); G.stretch.update(dt); G.muzzleUpdate(dt); if (G.streetProps) G.streetProps.update(dt); G.twoLives.update(dt); G.acilFlow.update(dt); G.juniors.update(dt); G.feedback.update(dt); G.runLater(); G.repSys.update(dt); G.turf.update(dt); if (G.idleNPCs) for (const v of G.idleNPCs) v.update(dt);
    G.story.update(dt);
    G.crew.update(dt);
    if (G.roofLift) G.roofLift.update(dt);
    if (G.simitci) G.simitci.update(dt);
    if (G.surprises) G.surprises.update(dt);
    if (G.combat) G.combat.update(dt);
    if (!P.dead && P.hp < 100 && P.hp > 0 && !P.vehicle) P.hp = Math.min(100, P.hp + dt * 0.6);
  } else if (!started) {
    // menü arkasında şehir üzerinde yavaş dönen kamera
    camYaw += dt * 0.05;
  }
  if (G.modal) G.defib.update(dt);
  if (G.modal && started && (G.player.phK > 0.01 || (G.onPhone && G.onPhone()))) G.player.phoneTick(dt);   // konuşma kutusu açıkken de el telefona gider
  updateIndoor(dt);
  updateHeadlights();
  G.interior.update(dt, G.t, camera.position);
  G.shops.update(dt, camera.position);
  if (started) { if (G.cineCam) G.cineCam(camera, dt); else updateCamera(dt); }   // sinematik: hikâye kamerayı devralır
  else { const a = G.t * 0.05; camera.position.set(Math.sin(a) * 170 + 30, 70, Math.cos(a) * 170 - 20); camera.lookAt(30, 10, -40); }
  const pp = P.vehicle ? P.vehicle.pos : P.pos;
  // gölge kamerası oyuncuyu takip eder (texel'e oturtulur)
  const tex = 110 / moon.shadow.mapSize.x;
  moon.target.position.set(Math.round(pp.x / tex) * tex, Math.round((pp.y || 0) / tex) * tex, Math.round(pp.z / tex) * tex);
  moon.position.copy(moon.target.position).add(new THREE.Vector3(-60, 120, 40)); moon.target.updateMatrixWorld();
  sky.position.copy(camera.position);
  G.world.update(G.t, camera.position);
  G.fx.update(dt);
  G.audio.update(dt);
  if (started) G.hud.update(dt);
  G.input.endFrame();
  G.perf.update(dt, camera.position);
  if (!G.lightGuard) G.lightGuard = Q.has('nolg') ? { update() {}, prime() {}, count: {} } : createLightGuard(G);   // ?nolg: karşılaştırma için kapalı
  G.lightGuard.update();
  G._shF = (G._shF || 0) + 1; renderer.shadowMap.needsUpdate = G._shF % 2 === 0 || G._shF < 4;
  if (!G.matSleep) G.matSleep = createMatSleep(scene, new Set(['shops', 'hills', 'suburbs', 'esnaf', 'citylife', 'hospital-interior', 'poliklinik']));
  if (G.matSleepOn !== false) G.matSleep.tick(dt);
  if (G.lite) renderer.render(scene, camera); else composer.render();   // Çok Düşük: son işlem (bloom/MSAA) atlanır
  fpsW.sum += dt; fpsW.n++; fpsW.t += dt;
  // otomatik çözünürlük (bütün ayarlarda): 4 sn ortalaması 32 FPS altındaysa çözünürlük 1/8 adım iner (en fazla ayarın %60'ına),
  // 50 FPS üstüne çıkınca ayarın kendi değerine doğru geri çıkar. Kalite/shader değişmez → takılma yapmaz
  if (fpsW.t > 4 && fpsW.n > 30) { const avg = fpsW.sum / fpsW.n, base = G.perf.dpr || DPR, lo = Math.max(0.5, base * 0.6);
    if (started && !G.modal && !Q.has('nores')) { if (avg > 1 / 32 && DPR > lo + 0.01) { DPR = Math.max(lo, DPR - 0.125); resize(); } else if (avg < 1 / 50 && DPR < base - 0.01) { DPR = Math.min(base, DPR + 0.125); resize(); } }
    fpsW.sum = 0; fpsW.n = 0; fpsW.t = 0; }
  if (frames === 1 && !Q.has('nochunk')) { try { G.chunks = chunkInstanced([G.world.group, scene.children.find((c) => c.name === 'suburbs')]); console.info('bölge parçası', G.chunks.length); } catch (e) { console.warn('chunk', e); } }
  // Düşük/Çok Düşük: büyük dokuları küçült (ekran kartı belleği ~500 MB'tan ~1/4'üne; zayıf kartta bellek dolunca ekran bembeyaz kalıyordu)
  G._texF = (G._texF || 0) + 1;
  if (G._texF % 120 === 30 && G.perf && (G.perf.key === 'dusuk' || G.perf.key === 'cokdusuk')) {
    const MAX = G.perf.key === 'cokdusuk' ? 256 : 512, KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'bumpMap'];
    const done = G._texDone || (G._texDone = new WeakSet());
    scene.traverse((o) => { if (!o.material) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const k of KEYS) {
      const t = m[k]; if (!t || done.has(t)) continue; done.add(t); const im = t.image;
      if (!im || !(im.width > MAX || im.height > MAX) || t.isDataTexture || t.isCompressedTexture || t.isVideoTexture) continue;
      if (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap || im instanceof HTMLImageElement) {
        const f = MAX / Math.max(im.width, im.height);
        createImageBitmap(im, { resizeWidth: Math.max(1, Math.round(im.width * f)), resizeHeight: Math.max(1, Math.round(im.height * f)), resizeQuality: 'medium' })
          .then((bm) => { if (im.close) im.close(); t.image = bm; t.needsUpdate = true; }).catch(() => {});
      }
    } });
  }
  if (frames === 1) {   // küçük sabit eşyalar gölge düşürmez (gölge geçişi her şeyi ikinci kez çizer); yaya/araç/oyuncu hariç
    const dyn = new Set([...G.vehicles.map((v) => v.root), ...G.peds.map((p) => p.root), G.player.root].filter(Boolean)); let nOff = 0; const _s = new THREE.Vector3();
    const walk = (o) => { if (dyn.has(o)) return; if (o.isMesh && o.castShadow) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        const r = g.boundingSphere.radius * Math.max(...o.getWorldScale(_s).toArray());
        if (/^(dash|ydash|zebra|curb|sigLens|sigBox)$/.test(o.name) || (!o.isInstancedMesh && r < 0.5) || (o.isInstancedMesh && g.boundingSphere.radius < 0.45)) { o.castShadow = false; nOff++; } }
      for (const c of o.children) walk(c); };
    walk(scene); console.info('gölgesi kapatılan küçük parça', nOff);
  }
  if (frames === 1) {   // açılışta bütün shader'ları (gizli nesneler dahil) arka planda derle: oyun içinde ilk görülen malzeme donma yapmasın
    G.lightGuard.prime();
    if (renderer.compileAsync) { G._warm = performance.now(); loadmsg.textContent = 'Gölgelendiriciler hazırlanıyor… (yalnız ilk açılışta uzun sürer)'; renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { G._warm = 0; }); }
  }
  if (frames < 2) frames++;
  if (frames === 2 && !(G._warm && performance.now() - G._warm < 40000)) { frames = 3; loadmsg.textContent = 'Hazır. Nöbet başlıyor.'; playBtn.disabled = false; document.getElementById('quizBtn').disabled = false; window.__ready = true; if (Q.has('auto')) playBtn.click(); }
}
requestAnimationFrame(frame);

// 18 yaş onayı: bir kez işaretlenince hatırlanır; işaretlenmeden oyun başlamaz
const ageCb = document.getElementById('age18cb');
try { if (localStorage.getItem('pendik2077.age18')) ageCb.checked = true; } catch (e) {}
ageCb.addEventListener('change', () => { try { ageCb.checked ? localStorage.setItem('pendik2077.age18', '1') : localStorage.removeItem('pendik2077.age18'); } catch (e) {} document.getElementById('age18').style.color = ''; });
const ageOk = () => ageCb.checked || Q.has('auto');
document.getElementById('quizBtn').addEventListener('click', (e) => { if (!ageOk()) { e.stopImmediatePropagation(); document.getElementById('age18').style.color = '#ff5a6e'; } }, true);
playBtn.addEventListener('click', (e) => {
  if (!ageOk()) { e.stopImmediatePropagation(); const l = document.getElementById('age18'); l.style.color = '#ff5a6e'; l.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 260 }); return; }
  document.getElementById('menu').classList.add('hidden');
  G.hud.show(); G.audio.init(); started = true; G.started = true;
  if (MOB || G.input.touch) document.getElementById('touch').classList.remove('hidden');
  else { try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch (e) {} }
  camYaw = 0; camPitch = 0.18; G.player.yaw = 0;
  G.hud.toast('HİPOKRAT-9', 'İyi akşamlar Doktor Deniz. Nöbetin Marvard Acil\'de başladı. Kırmızı kapıdan çıkınca Pendik seni bekliyor.');
  setTimeout(() => G.hud.toast('İPUCU', 'Sarı işaretler görev. F bin/in, M harita, V birinci şahıs. Tabancan yok: haritadaki turuncu silah noktalarından bul, Av & Silah Bayii (kırmızı kare) satın al ya da düşenleri E ile topla. Araçtan da ateş edebilirsin.'), 6500);
});
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && started) { G.mapOpen = false; G.hud.toggleMap(false); }
});

document.getElementById('quizBtn').addEventListener('click', () => { playBtn.click(); setTimeout(() => G.clinic.startQuiz(10, true), 50); });
// fare tekerleği tıklaması (orta tuş): elindeki silah ⇄ yumruk
addEventListener('mousedown', (e) => {
  if (e.button !== 1 || !started || G.modal || G.clinicOpen) return;
  e.preventDefault();
  const P = G.player, cur = WEAPONS[P.weapon].id;
  if (cur !== 'fist') { P.lastGun = cur; P.setWeapon('fist'); G.hud.toast('YUMRUK', 'Silah kılıfta. Tekerleğe tekrar bas: silaha dön.'); }
  else P.setWeapon(P.lastGun && P.owned[P.lastGun] ? P.lastGun : (['rifle', 'smg', 'shotgun', 'pistol', 'taser'].find((k) => P.owned[k]) || 'fist'));
});
addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });
// vurulma yönü: ekran kenarında kırmızı yay (ateşin geldiği tarafı gösterir)
{
  const hd = document.createElement('div'); hd.id = 'hitDirs'; hd.style.cssText = 'position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:30';
  document.body.appendChild(hd);
  G.hud.hitDir = (from) => {
    const P = G.player, a = Math.atan2(from.x - P.pos.x, from.z - P.pos.z) - (P.camYaw ?? 0);
    const e = document.createElement('div');
    e.style.cssText = `position:absolute;left:-90px;top:-190px;width:180px;height:60px;border-top:6px solid rgba(255,40,50,.9);border-radius:50% 50% 0 0;filter:drop-shadow(0 0 8px #f00);transform-origin:90px 190px;transform:rotate(${-a}rad);transition:opacity .9s;opacity:1`;
    hd.appendChild(e); requestAnimationFrame(() => requestAnimationFrame(() => (e.style.opacity = '0'))); setTimeout(() => e.remove(), 1000);
  };
}
