// KONSÜLTASYON: telefon rehberi (dahili / nöbetçi cep), sesli telefon görüşmesi, konsültanın acile yürüyüp gelmesi,
// yatak başı değerlendirme ve "bizlik / bizlik değil" kararı. Kaşeyle zorla yatışta konsültan üzgün gelir.
// Metinler ve ses anahtarları: consult_data.js (tools/make_consult_data.py üretir).
import * as THREE from 'three';
import { humanModel } from './assets.js';
import { canvasTex } from './util.js';
import { CONSULT_DATA as D } from './consult_data.js';

export const DEPTS = D.depts;
const byName = new Map(DEPTS.map((d) => [d.name, d]));
export const deptOf = (name) => byName.get(name) || byName.get('İç Hastalıkları');
export const byNumber = (n) => { for (const d of DEPTS) { if (d.dah === n) return [d, 'dah']; if (d.cep === n) return [d, 'cep']; } return [null, null]; };
export const caseData = (c) => (c && D.cases[c.id]) || null;
export const TEXT = { meReq: ['me', D.me_req, 'cg_me_req'], eceNoAns: ['ece', D.ece_noans, 'ece_noans'], eceKase: ['ece', D.ece_kase, 'ece_kase'] };
// genel replik: [kim, metin, ses anahtarı]
export const gen = (d, k) => ['c', d.g[k], `cg_${d.v}_${k}`];

const CSS = `
#csub{position:fixed;left:50%;bottom:13%;transform:translateX(-50%);z-index:45;max-width:min(820px,88vw);pointer-events:auto;cursor:pointer;
  background:rgba(4,10,18,.86);border:1px solid rgba(120,220,255,.28);border-left:4px solid #19f0ff;border-radius:8px;padding:10px 16px;
  font:500 17px/1.4 Rajdhani,system-ui,sans-serif;color:#e8f6ff;box-shadow:0 8px 30px rgba(0,0,0,.45);display:none}
#csub b{display:block;font:800 12px Orbitron,system-ui;letter-spacing:1px;margin-bottom:3px}
#csub.me{border-left-color:#ffc233} #csub.jr{border-left-color:#7dff6a} #csub.ece{border-left-color:#ff7ac8}
`;
let subEl = null, silent = false;   // silent: oyuncu meşgulken konsültan notunu sessizce yazar
function sub() {
  if (subEl) return subEl;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  subEl = document.createElement('div'); subEl.id = 'csub'; document.body.appendChild(subEl);
  return subEl;
}

// diyalog: satırları sırayla seslendirir; el verilirse metin oraya (telefon ekranı), yoksa alt yazıya yazılır.
// skip.on = true: o anki satırı geç (tıklama / Enter)
export async function speak(lines, { phone = false, d = null, el = null, skip = { on: false }, names = null } = {}) {
  if (silent && !el) return;
  const box = el || sub();
  for (const [who, text, key] of lines) {
    if (!text) continue;
    const name = names && names[who] ? names[who] : who === 'me' ? 'DR. DENİZ' : who === 'ece' ? 'HEMŞİRE ECE' : `${d ? d.dr.toLocaleUpperCase('tr-TR') : 'KONSÜLTAN'}${d ? ' · ' + d.name.toLocaleUpperCase('tr-TR') : ''}`;
    if (el) { el.insertAdjacentHTML('beforeend', `<div class="ln ${who}"><b>${name}</b>${text}</div>`); el.scrollTop = el.scrollHeight; }
    else { box.className = who === 'j' ? 'jr' : who; box.innerHTML = `<b>${name}</b>${text}`; box.style.display = 'block'; box.onclick = () => (skip.on = true); }
    const a = G.vo && G.vo.nkey ? G.vo.nkey(key, phone && who === 'c') : null;
    const t0 = performance.now(), lim = (a ? 4 + text.length * 0.11 : 1.6 + text.length * 0.055) * 1000;
    skip.on = false;
    await new Promise((res) => { const iv = setInterval(() => { if (skip.on || performance.now() - t0 > lim || (a && (a.ended || (a.error && performance.now() - t0 > 600)))) { clearInterval(iv); res(); } }, 60); });
    if (skip.on && a) a.pause();
    await new Promise((r) => setTimeout(r, 120));   // satırlar arası kısa nefes: konuşma akıcı
  }
  if (!el) box.style.display = 'none';
}

// ad etiketi
export function tag(d, sad) {
  const t = canvasTex(320, 72, (c, w, h) => { c.fillStyle = 'rgba(5,12,20,.84)'; c.fillRect(0, 0, w, h); c.strokeStyle = sad ? '#ff9a3c' : '#19f0ff'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4);
    c.fillStyle = '#fff'; c.font = '800 26px Arial'; c.textAlign = 'center'; c.fillText(d.dr, w / 2, 30); c.fillStyle = sad ? '#ffb070' : '#8fe8ff'; c.font = '600 19px Arial'; c.fillText(d.name.replace('İç Hastalıkları · ', '').replace(' (Yoğun Bakım)', '').slice(0, 30), w / 2, 56); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, toneMapped: false, transparent: true })); s.scale.set(1.1, 0.25, 1); return s;
}
const SURG = /Cerrah|Ortopedi|Üroloji|Kadın|Kulak/;
const ppos = () => (G.player && (G.player.pos || (G.player.root && G.player.root.position))) || new THREE.Vector3();

// konsültan acile gelir: asansörden çıkar, koridordan kırmızı alana yürür, yatağın / oyuncunun yanında durur.
// onArrive (async) bitince geri döner, asansöre yürür ve kaybolur.
const walkers = [];
export function visit(p, d, { sad = false, onArrive, from = null, home = null, onHome = null } = {}) {
  const I = G.interior; if (!I || !I.group) { onArrive && onArrive(null); return; }
  const col = d.col || { skin: [0xe0ac86, 0xc58c62, 0xf0c8a8][(Math.random() * 3) | 0], shirt: SURG.test(d.name) ? 0x3f7f6a : 0xf2f4f6, pants: SURG.test(d.name) ? 0x3f7f6a : 0x27324a, shoes: 0xeeeeee, hair: [0x1a120c, 0x3a2414, 0x6a4a2a][(Math.random() * 3) | 0] };
  const h = humanModel(d.kind || (d.f ? 'ped_f' : 'ped_m'), col); const lbl = tag(d, sad);
  // servis koridorundan (asansör holü çıkışı) gelir
  const start = from ? from.clone() : new THREE.Vector3(44, 0, -50); h.root.position.copy(start); I.group.add(h.root); I.group.add(lbl); h.play('Walk', 0);
  const lane = p && p.at ? (p.at.x < 65 ? 54.6 : 75.6) : 54.6;
  const path = from ? [] : [new THREE.Vector3(lane, 0, -44.2)];
  if (p && p.kind === 'bed') path.push(new THREE.Vector3(lane, 0, -61.4), new THREE.Vector3(p.at.x + 0.9, 0, -61.4));
  const w = { h, lbl, d, path, home, onHome, sp: sad ? 1.2 : 1.9, phase: 'come', t: 0, p, onArrive, sad };
  walkers.push(w);
  if (!from) G.hud && G.hud.toast && G.hud.toast(sad ? 'KAŞELİ YATIŞ' : 'KONSÜLTAN GELİYOR', `${d.dr} · ${d.name}${sad ? ' (yüzü asık)' : ''}`, sad ? 'bad' : '');
  return w;
}
export function update(dt) {
  for (let i = walkers.length - 1; i >= 0; i--) {
    const w = walkers[i], r = w.h.root; w.t += dt;
    if (w.phase === 'come' || w.phase === 'leave') {
      let tgt = w.path[0];
      if (!tgt && w.phase === 'come') {   // son ayak: oyuncunun yanına
        const pp = ppos(), dx = r.position.x - pp.x, dz = r.position.z - pp.z, l = Math.hypot(dx, dz) || 1;
        if (G.modal && l < 30) {   // oyuncu başka bir kartta / girişimde: biraz bekler, sonra notunu yazıp servisine döner (alanı kalabalık etmez)
          w.wait = (w.wait || 0) + dt; w.h.play('Idle', 0.25); w.h.update && w.h.update(dt); w.t = Math.min(w.t, 30);
          if (w.wait > 25) { w.phase = 'talk'; w.silent = true; run(w); }
          continue; }
        if (l < 2.0 || l > 30) { w.phase = 'talk'; w.h.play('Idle', 0.25); r.rotation.y = Math.atan2(pp.x - r.position.x, pp.z - r.position.z); run(w); }
        else tgt = new THREE.Vector3(pp.x + dx / l * 1.6, 0, pp.z + dz / l * 1.6);
      }
      if (w.phase === 'come' && w.t > 40) { const pp = ppos(); r.position.set(pp.x + 1.6, 0, pp.z); w.path.length = 0; continue; }   // takılırsa yanına gelsin
      if (tgt) {
        const dx = tgt.x - r.position.x, dz = tgt.z - r.position.z, dd = Math.hypot(dx, dz);
        if (dd < 0.15) w.path.shift();
        else { const s = Math.min(dd, w.sp * dt); r.position.x += dx / dd * s; r.position.z += dz / dd * s; const ry = Math.atan2(dx, dz); r.rotation.y += Math.atan2(Math.sin(ry - r.rotation.y), Math.cos(ry - r.rotation.y)) * Math.min(1, dt * 8); w.h.play('Walk', 0.2); }
        if (w.phase === 'leave' && !w.path.length) { r.parent && r.parent.remove(r); w.lbl.parent && w.lbl.parent.remove(w.lbl); w.onHome && w.onHome(); walkers.splice(i, 1); continue; }
      }
    } else if (w.phase === 'talk') { const pp = ppos(); const ry = Math.atan2(pp.x - r.position.x, pp.z - r.position.z); r.rotation.y += Math.atan2(Math.sin(ry - r.rotation.y), Math.cos(ry - r.rotation.y)) * Math.min(1, dt * 4); }
    w.h.update && w.h.update(dt); w.lbl.position.set(r.position.x, r.position.y + 2.12, r.position.z);
  }
}
async function run(w) {
  if (w.silent) { silent = true; if (!w.d.col) G.hud && G.hud.toast && G.hud.toast('KONSÜLTASYON NOTU', `${w.d.dr} meşgul olduğunu görüp notunu sisteme yazdı, servisine döndü.`, ''); }
  try { if (w.onArrive) await w.onArrive(w); } catch (e) { console.warn(e); }
  silent = false;
  w.phase = 'leave'; w.sp = 1.25; w.t = 0;   // işi bitti: yavaşça asansöre, servisine
  if (w.home) { w.path = [w.home.clone()]; return; }   // asistan: işine (yatağın başına) döner
  const r = w.h.root, lane = w.p && w.p.at ? (w.p.at.x < 65 ? 54.6 : 75.6) : 54.6;
  w.path = [new THREE.Vector3(lane, 0, Math.max(-61.4, Math.min(-44.2, r.position.z))), new THREE.Vector3(lane, 0, -44.2), new THREE.Vector3(44, 0, -50), new THREE.Vector3(37.4, 0, -51), new THREE.Vector3(8, 0, -51), new THREE.Vector3(6, 0, -62), new THREE.Vector3(4, 0, -66.4)];
}
export const busy = () => walkers.some((w) => w.phase !== 'leave');
