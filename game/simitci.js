// Hastane önündeki simitçiler: arabasının etrafında dolaşır, simitleri düzeltir, bağırır, yaklaşınca sana döner ve
// simit uzatır; E ile simit alırsın (can +), dikkatini çekince sohbet eder. Silah çekersen ellerini kaldırıp geri çekilir.
import * as THREE from 'three';

const CALLS = ['Simiiit! Taze simit!', 'Susamlı çıtır simit, sıcak sıcak!', 'Gel abi gel, simit ayran!', 'Nöbetçi doktora simit benden!', 'Fırından yeni çıktı, kokusu buraya geliyor!'];
const OFFER = ['Doktor bey, bir simit? Nöbet uzun.', 'Buyur hocam, sıcacık!', 'Hastaya da al bir tane, moral olur.'];
const THANKS = ['Afiyet olsun doktor!', 'Allah zihin açıklığı versin hocam.', 'Ayranı da yarın getiriyorum, söz.', 'Kolay gelsin, çok hasta var bugün galiba.'];
const CHAT = ['Bu ambulanslar sabaha kadar durmadı.', 'Karşıdaki çay ocağı zam yaptı, ben yapmadım.', 'Kartal\'ın adamları buralarda dolanıyor, dikkat et.', 'Sabah dörtte kalkıyorum fırın için.', 'Eskiden bu hastane iki katlıydı, bak ne oldu.'];
const pick = (a) => a[(Math.random() * a.length) | 0];
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createSimitci(G, list) {
  const bubble = document.createElement('div');
  bubble.style.cssText = 'position:fixed;z-index:22;pointer-events:none;padding:4px 9px;border-radius:9px;background:rgba(10,14,22,.8);color:#ffe9c2;font:600 13px Rajdhani,Arial;display:none;transform:translate(-50%,-100%);white-space:nowrap';
  document.body.appendChild(bubble);
  let bub = null;
  const say = (s, text, t = 3) => { bub = { s, text, t }; if (G.vo) G.vo.bark(text, s.pos); };
  const vs = list.map(({ h, x, z, ry }) => {
    const front = new THREE.Vector3(x + Math.sin(ry) * 1.4, 0, z + Math.cos(ry) * 1.4);
    const home = h.root.position.clone();
    return { h, cart: new THREE.Vector3(x, 0, z), ry, home, front, pos: home.clone(), yaw: h.root.rotation.y, st: 'idle', t: 2 + Math.random() * 3, goal: null, callT: 4 + Math.random() * 6, offerT: 0, chat: 0 };
  });
  // arabanın etrafında dolaşma noktaları (araba kutusunun dışında)
  const spots = (s) => { const out = []; for (let i = 0; i < 6; i++) { const a = s.ry + Math.PI / 2 + (i - 2.5) * 0.55, r = 1.6 + (i % 2) * 0.7; out.push(new THREE.Vector3(s.cart.x + Math.sin(a) * r, 0, s.cart.z + Math.cos(a) * r)); } return out; };
  for (const s of vs) s.spots = spots(s);
  const nearest = (pos) => { let b = null, bd = 2.4; for (const s of vs) { const d = Math.hypot(s.pos.x - pos.x, s.pos.z - pos.z); if (d < bd && s.st !== 'scared') { bd = d; b = s; } } return b; };

  function update(dt) {
    const P = G.player, pp = P.vehicle ? P.vehicle.pos : P.pos;
    for (const s of vs) {
      const d = Math.hypot(pp.x - s.pos.x, pp.z - s.pos.z);
      if (d > 90) { s.h.root.visible = d < 140; continue; }
      s.h.root.visible = true; s.t -= dt; s.callT -= dt; s.offerT -= dt;
      let sp = 0, anim = 'Idle', face = null;
      // silah çekilmiş ve yakınsa: korkar, arabasının arkasına çekilir
      if (P.gunOut && !P.vehicle && d < 9) { if (s.st !== 'scared') { s.st = 'scared'; say(s, pick(['Abi yapma, simitçiyim ben!', 'Tamam tamam, kasa senin!', 'Doktor ne yapıyorsun?!'])); } }
      else if (s.st === 'scared') { s.st = 'idle'; s.t = 2; say(s, 'Ödüm koptu doktor…'); }
      if (s.st === 'scared') {
        const away = s.cart.clone().sub(pp).setY(0).normalize(); s.goal = s.cart.clone().addScaledVector(away, 1.7);
        face = Math.atan2(pp.x - s.pos.x, pp.z - s.pos.z);
      } else if (!P.vehicle && d < 6 && !P.dead) {   // müşteri geldi: dön, simit uzat
        if (s.st !== 'serve') { s.st = 'serve'; s.goal = s.pos.distanceTo(s.front) > 0.6 ? s.front.clone() : null; if (s.offerT <= 0) { s.offerT = 25; say(s, pick(OFFER)); } }
        face = Math.atan2(pp.x - s.pos.x, pp.z - s.pos.z);
        if (s.goal && s.pos.distanceTo(pp) < 1.6) s.goal = null;
      } else {
        if (s.st === 'serve') { s.st = 'idle'; s.t = 1.5; s.goal = null; }
        if (s.st === 'idle' && s.t <= 0) {   // yeni bir nokta: simitleri düzelt, kaldırıma bak, bağır
          s.st = 'walk'; s.goal = Math.random() < 0.35 ? s.home.clone() : pick(s.spots).clone();
        }
        if (s.callT <= 0 && d < 45) { s.callT = 9 + Math.random() * 10; say(s, pick(CALLS), 2.6); G.audio.voice && G.audio.voice(s.pos, 'male'); }
      }
      if (s.goal) {
        const dx = s.goal.x - s.pos.x, dz = s.goal.z - s.pos.z, dd = Math.hypot(dx, dz);
        if (dd > 0.15) { sp = s.st === 'scared' ? 2.6 : 1.1; anim = s.st === 'scared' ? 'Run' : 'Walk'; const w = Math.atan2(dx, dz); s.yaw += ang(w - s.yaw) * Math.min(1, dt * 6); const st = Math.min(dd, sp * dt); s.pos.x += Math.sin(s.yaw) * st; s.pos.z += Math.cos(s.yaw) * st; }
        else { s.goal = null; if (s.st === 'walk') { s.st = 'idle'; s.t = 3 + Math.random() * 5; s.lookYaw = s.ry + Math.PI / 2 + (Math.random() - 0.5) * 2.2; } }
      } else if (face == null && s.lookYaw != null) face = s.lookYaw;
      if (face != null && !s.goal) s.yaw += ang(face - s.yaw) * Math.min(1, dt * 4);
      // oyuncuyla iç içe geçme
      if (!P.vehicle) { const ox = s.pos.x - P.pos.x, oz = s.pos.z - P.pos.z, o2 = ox * ox + oz * oz; if (o2 < 0.49 && o2 > 1e-6) { const o = Math.sqrt(o2); s.pos.x += ox / o * (0.7 - o); s.pos.z += oz / o * (0.7 - o); } }
      G.world.collideCircle(s.pos, 0.3, 0);
      s.h.play(anim, 0.25, anim === 'Walk' ? sp / 1.4 : 1);
      s.h.root.position.copy(s.pos); s.h.root.rotation.set(0, s.yaw, 0);
      s.h.update(dt);
      // eller havada (korkunca) / simit uzatma (serve, yakın)
      if (s.st === 'scared' || (s.st === 'serve' && d < 2.6)) pose(s, s.st === 'scared');
    }
    // konuşma balonu
    if (bub) {
      bub.t -= dt; const hd = bub.s.h.bone && bub.s.h.bone('head');
      const w = hd ? hd.getWorldPosition(new THREE.Vector3()) : bub.s.pos.clone().setY(1.7); w.y += 0.35;
      const v = w.clone().project(G.camera);
      if (bub.t <= 0 || v.z > 1 || w.distanceTo(G.camera.position) > 35) { bubble.style.display = bub.t <= 0 ? 'none' : bubble.style.display; if (bub.t <= 0) bub = null; else bubble.style.display = 'none'; }
      else { bubble.textContent = bub.text; bubble.style.display = 'block'; bubble.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; bubble.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; }
    } else bubble.style.display = 'none';
  }
  // basit kol pozu (animasyondan sonra): ileri uzanan sağ kol ya da iki kol yukarı
  function pose(s, up) {
    const h = s.h, b = (n) => h.bone && h.bone(n);
    for (const S of up ? ['L', 'R'] : ['R']) {
      const ua = b('upperarm.' + S), fa = b('forearm.' + S); if (!ua) continue;
      ua.rotateX(up ? -2.4 : -1.1); if (fa) fa.rotateX(up ? -0.4 : -0.25);
    }
  }

  return {
    update,
    interact(pos, pressed) {
      const s = nearest(pos); if (!s) return null;
      if (pressed) {
        if ((G.money || 0) < 15) { say(s, 'Para yoksa da al be doktor, yarın verirsin.'); }
        else { G.money -= 15; G.audio.money && G.audio.money(); }
        const P = G.player; P.hp = Math.min(100, (P.hp || 0) + 15);
        s.chat++; say(s, s.chat % 3 === 0 ? pick(CHAT) : pick(THANKS), 3.2);
        G.hud.toast('SİMİT', `Sıcak susamlı simit · ${(G.money || 0) >= 0 ? '₺15' : ''} · can +15`, 'good');
        return null;
      }
      return '<b>E</b> Simit al · ₺15 <span style="opacity:.7">(can +15 · simitçiyle laflaş)</span>';
    },
  };
}
