// EPİLOG — "10 YIL SONRA"
// Hikâye bittikten (TEMİZ SAYFA / KİRLİ KAN) ve hastanede uyandıktan sonra bir kez gösterilir.
// Kararlara göre her karakterin akıbeti: oyunun kendi 3B modelinden çekilmiş "fotoğraf" + kısa metin.
//   hayatta → sepya fotoğraf · vefat → siyah-beyaz, siyah kurdele · cezaevi → sabıka fotoğrafı (boy çizgileri)
// Son kart: Marvard Acil, mahalle, senin hikâyen (istatistikler). Menüden yeniden izlenebilir: G.epilog.show().
import * as THREE from 'three';
import { humanModel } from './assets.js';
import { CREW } from './crew.js';

const KEY = 'pendik2077.epilog';
const KARTAL = { skin: 0xd0a080, shirt: 0x0d0d0f, pants: 0x0d0d0f, shoes: 0x050505, hair: 0x0a0806 };
const AYLIN = { skin: 0xe3b48e, shirt: 0x14213d, pants: 0x0d1424, shoes: 0x0a0a0a, hair: 0x2a1810 };
const ECE = { skin: 0xe8c8a8, shirt: 0x7fd0e0, pants: 0x7fd0e0, shoes: 0xf0f0f0, hair: 0x3a2a1a };
const NURI = { skin: 0xc8a080, shirt: 0x6a5a40, pants: 0x3a3a3a, shoes: 0x1a1a1a, hair: 0xb8b8b8 };
const ARDA = { skin: 0xe0b896, shirt: 0x4a7a3a, pants: 0x2a2f3a, shoes: 0x202020, hair: 0x3a2414 };
const DENIZ = { skin: 0xe0b896, shirt: 0xf2f4f6, pants: 0x2a3a5a, shoes: 0x202020, hair: 0x1a1410 };

const CSS = `
#epilog{position:fixed;inset:0;z-index:80;background:#050505;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#e8e2d6;font-family:Georgia,'Times New Roman',serif;opacity:0;transition:opacity 1.2s}
#epilog.on{opacity:1}
#epilog .yr{font:700 13px Arial;letter-spacing:.5em;color:#8a7a60;margin-bottom:6px}
#epilog .ttl{font-size:46px;letter-spacing:.12em;margin-bottom:28px}
#epilog .card{display:flex;gap:28px;align-items:center;width:min(760px,90vw);opacity:0;transform:translateY(14px);transition:opacity .9s,transform .9s}
#epilog .card.in{opacity:1;transform:none}
#epilog .ph{position:relative;flex:0 0 220px;height:280px;background:#111;padding:10px 10px 34px;box-shadow:0 20px 50px #000;transform:rotate(-2deg)}
#epilog .ph.alive{background:#efe6d2} #epilog .ph.dead{background:#d8d8d8} #epilog .ph.jail{background:#c8ccd0;transform:none}
#epilog .ph canvas{width:200px;height:236px;display:block}
#epilog .ph .cap{position:absolute;left:0;right:0;bottom:8px;text-align:center;font:italic 15px Georgia;color:#3a3020}
#epilog .rib{position:absolute;top:-6px;right:-6px;width:70px;height:70px;overflow:hidden}
#epilog .rib i{position:absolute;top:20px;right:-26px;width:110px;height:16px;background:#0a0a0a;transform:rotate(45deg)}
#epilog .txt{flex:1}
#epilog .nm{font-size:28px;letter-spacing:.06em}
#epilog .st{display:inline-block;margin:8px 0 12px;padding:3px 10px;font:700 12px Arial;letter-spacing:.2em;border:1px solid}
#epilog .st.alive{color:#c8a860;border-color:#c8a860} #epilog .st.dead{color:#9a9a9a;border-color:#9a9a9a} #epilog .st.jail{color:#d06a4a;border-color:#d06a4a}
#epilog .bd{font-size:18px;line-height:1.6;color:#cfc6b4}
#epilog .nav{position:absolute;bottom:26px;font:12px Arial;color:#6a6050;letter-spacing:.15em}
#epilog .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 34px;margin-top:18px;font:15px Arial;color:#a89a80}
#epilog .stats b{display:block;font:700 30px Georgia;color:#e8e2d6}
`;

export function createEpilog(G) {
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const story = () => G.story && G.story.S;

  // --- portre: ayrı küçük sahnede modeli çek, kanvasa al, filtre uygula ---
  let PS = null;
  function portrait(colors, kind, mode) {
    const w = 200, h = 236;
    if (!PS) {
      const sc = new THREE.Scene();
      sc.add(new THREE.HemisphereLight(0xfff4e0, 0x403830, 1.6));
      const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(1.2, 2.2, 2.5); sc.add(key);
      const rim = new THREE.DirectionalLight(0xffe0c0, 1.2); rim.position.set(-2, 2, -1.5); sc.add(rim);
      const cam = new THREE.PerspectiveCamera(24, w / h, 0.1, 20);
      const rt = new THREE.WebGLRenderTarget(w * 2, h * 2, { colorSpace: THREE.SRGBColorSpace });
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 1 })); bg.position.set(0, 1.4, -1.2); sc.add(bg);
      PS = { sc, cam, rt, bg };
    }
    const hm = humanModel(kind, colors); hm.play('Idle', 0); hm.mixer && hm.mixer.update(0.6 + Math.random()); hm.root.updateMatrixWorld(true);
    PS.sc.add(hm.root);
    // baş-göğüs çerçevesi: kafa kemiği yüksekliğine göre
    let hb = null; hm.root.traverse((o) => { if (!hb && o.isBone && /head/i.test(o.name)) hb = o; });
    const hp = new THREE.Vector3(0, 1.6, 0); if (hb) hb.getWorldPosition(hp);
    PS.bg.material.color.setHex(mode === 'jail' ? 0xb8bcc0 : 0x8a8478);
    PS.cam.position.set(hp.x + 0.12, hp.y + 0.02, hp.z + 1.05); PS.cam.lookAt(hp.x, hp.y - 0.06, hp.z);
    const R = G.renderer, prevT = R.getRenderTarget(), prevTM = R.toneMapping, prevExp = R.toneMappingExposure;
    R.setRenderTarget(PS.rt); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
    R.setClearColor(0x777068, 1); R.clear(); R.render(PS.sc, PS.cam);
    const W2 = w * 2, H2 = h * 2, px = new Uint8Array(W2 * H2 * 4); R.readRenderTargetPixels(PS.rt, 0, 0, W2, H2, px);
    R.setRenderTarget(prevT); R.toneMapping = prevTM; R.toneMappingExposure = prevExp;
    PS.sc.remove(hm.root);
    const c = document.createElement('canvas'); c.width = W2; c.height = H2; const g = c.getContext('2d'), im = g.createImageData(W2, H2);
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const si = ((H2 - 1 - y) * W2 + x) * 4, di = (y * W2 + x) * 4;
      let r = px[si], gg = px[si + 1], b = px[si + 2];
      const l = 0.3 * r + 0.59 * gg + 0.11 * b;
      if (mode === 'alive') { r = Math.min(255, l * 1.07 + 22); gg = Math.min(255, l * 0.95 + 12); b = l * 0.74; }
      else { r = gg = b = mode === 'jail' ? l * 0.95 : l * 0.9; }
      const n = (Math.random() - 0.5) * 18;   // film grenı
      im.data[di] = r + n; im.data[di + 1] = gg + n; im.data[di + 2] = b + n; im.data[di + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // vinyet
    const vg = g.createRadialGradient(W2 / 2, H2 * 0.45, W2 * 0.25, W2 / 2, H2 / 2, W2 * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,10,0,0.55)'); g.fillStyle = vg; g.fillRect(0, 0, W2, H2);
    if (mode === 'jail') {   // boy çizgileri + numara
      g.strokeStyle = 'rgba(20,20,20,0.55)'; g.lineWidth = 2; g.font = '700 16px Arial'; g.fillStyle = 'rgba(20,20,20,0.7)';
      for (let i = 0; i < 9; i++) { const y = 40 + i * 48; g.beginPath(); g.moveTo(0, y); g.lineTo(i % 2 ? 30 : 50, y); g.stroke(); g.fillText(String(190 - i * 10), 56, y + 5); }
      g.fillStyle = '#111'; g.fillRect(W2 * 0.18, H2 - 78, W2 * 0.64, 58); g.fillStyle = '#eee'; g.font = '700 22px monospace'; g.textAlign = 'center';
      g.fillText('CEZAEVİ KAYIT', W2 / 2, H2 - 54); g.fillText('No ' + (1000 + Math.floor(Math.random() * 9000)) + '/26', W2 / 2, H2 - 28);
    }
    return c;
  }

  // --- akıbetler ---
  function fates() {
    const S = story() || { flags: {} }, f = S.flags || {}, dead = f.crewDead || [], clean = S.ended === 'TEMİZ SAYFA';
    const out = [];
    const add = (k, name, colors, kind, mode, cap, body) => out.push({ k, name, colors, kind, mode, cap, body });
    add('kartal', 'KARTAL CEMİL BARAN', KARTAL, 'ped_m', 'dead', '1961 – 2026', 'Kaynarca Mezarlığı\'nda yatıyor. Mezar taşında yalnızca "BABA" yazıyor. Her bayram sabahı, kimin bıraktığı bilinmeyen bir demet karanfil oluyor başında.');
    const CF = {
      serkan: { alive: clean ? ['jail', '6 yıl yattı. Çıktığında kızı liseyi bitirmişti. Şimdi Tuzla\'da forklift kullanıyor; akşamları çocuklarını okuldan kendisi alıyor.'] : ['alive', 'Çocukları büyüdü, o yaşlandı. Kahvede tavla oynarken bir genç "Kartal\'ın adamı mıydın abi?" diye sorunca zarı bıraktı, kalkıp gitti.'], dead: 'Eşi Zeynep çocukları alıp Rize\'ye döndü. Büyük oğlu tıp fakültesini kazandı. Odasının duvarında babasının ve senin fotoğrafın var.' },
      mert: { alive: clean ? ['jail', 'Cezaevinde iki kavga, bir boks turnuvası. 9 yıl sonra çıktı; Kurtköy\'de çocuklara boks öğretiyor. "Önce düşün, sonra vur" yazıyor salonun duvarında.'] : ['alive', 'Kaptan\'ın adamlarını tek tek buldu. Son bulduğu onu buldu. Hayatta; ama sol eli artık yumruk yapamıyor.'], dead: 'Ağabeyi Hakan, Mert\'in motorunu hâlâ satmadı. Garajda, örtünün altında, her bahar akünü şarj ediyor.' },
      ozan: { alive: clean ? ['jail', '19 yaşındaydı; hâkim 2 yıl verdi, iyi halden 1 yılda çıktı. Ertesi yıl tıbbiyeyi kazandı. Bugün Marvard Acil\'de asistan. Nöbetlerde "Deniz abi gibi" diyor hemşireler.'] : ['alive', 'Tıbbiyeyi kazandı. Bugün Marvard Acil\'de asistan. Nöbetlerde senin eski dolabını kullanıyor; kapağın içinde hâlâ senin el yazınla "Önce hasta" yazıyor.'], dead: 'Annesi Gülsüm Hanım her yıl tıp fakültesinin kayıt gününde kampüse gelip bir öğrenciye harçlık veriyor. "Oğlumun yerine oku" diyor.' },
      burak: { alive: clean ? ['jail', '7 yıl. Cezaevinde tek kelime etmedi, bir kitap yazdı. Kitabın adı "Nişan Almak". Kimse okumadı; sen okudun.'] : ['alive', 'Pendik\'ten ayrıldı. Kars\'ta bir köyde çobanlık yapıyor diyorlar. Her yılbaşı adresi olmayan bir kartpostal geliyor: "…"'], dead: 'Annesi Nebahat Hanım her akşam saat sekizde telefonun başına oturuyor. On yıldır.' },
      tunc: { alive: ['jail', 'Ağır cezada 14 yıl. Görüş günlerinde kimse gelmiyor. Avukatı, Tunç\'un her gün aynı soruyu sorduğunu söylüyor: "Doktor hâlâ nöbet tutuyor mu?"'], dead: 'Son mermisi sende kaldı. Mezarına kimse gitmiyor. Defterleri, onun öldüğü gece Komiser Aylin\'in masasına bırakılmış bulundu.' },
    };
    for (const k of ['serkan', 'mert', 'ozan', 'burak', 'tunc']) {
      const c = CREW[k], cf = CF[k];
      const isDead = dead.includes(k) || S.ended === 'KİRLİ KAN';   // kirli kan sonu: hikâyeye göre ekipten kimse sağ kalmadı (atlanan bölüm/kayıt eksikliği "hayatta" göstermesin)
      if (isDead) add(k, c.name, c.colors, 'ped_m', 'dead', 'VEFAT', cf.dead);
      else add(k, c.name, c.colors, 'ped_m', cf.alive[0], cf.alive[0] === 'jail' ? 'CEZAEVİ' : 'HAYATTA', cf.alive[1]);
    }
    const ay = f.aylin || 0;
    add('aylin', 'KOMİSER AYLİN DEMİR', AYLIN, 'ped_f', 'alive', 'HAYATTA', ay >= 4 ? 'İstanbul Emniyet Müdür Yardımcısı. Odasında tek bir çerçeve var: senin ilk ifade tutanağın. "Doğruyu söyleyen ilk doktor" diye not düşmüş altına.' : 'Pendik dosyası kapanmadı, o kapandı: Hakkâri\'ye tayin edildi. Geçen yıl emekli oldu. Hâlâ seni arıyor bazen, hiçbir şey demeden kapatıyor.');
    add('arda', 'ARDA', ARDA, 'ped_m', 'alive', 'HAYATTA', f.ardaSaved ? 'Hastalığını yendi. Pendik\'te bir aile sağlığı merkezinde hemşire. Her pazar annenizin mezarına birlikte gidiyorsunuz.' : 'Sağlığı hep kırılgan kaldı ama yaşıyor. Her akşam seni arıyor: "Abi, yemek yedin mi?"');
    add('nuri', 'BAKKAL NURİ', NURI, 'ped_m', f.cruel && !f.kind ? 'alive' : 'alive', 'HAYATTA', f.kind ? 'Bakkal hâlâ açık. Veresiye defterinde senin sayfan yok; yerine "DOKTOR BİZDENDİR" yazılı bir kâğıt var.' : f.cruel ? 'Dükkânı kapandı. Köye döndü. Mahallede kimse ondan söz etmiyor, en çok da sen.' : 'Bakkalı oğluna devretti. Sabahları kapının önünde çay içiyor, geçenlere seni anlatıyor.');
    add('ece', 'HEMŞİRE ECE', ECE, 'ped_f', 'alive', 'HAYATTA', 'Marvard Acil\'in başhemşiresi. Yeni gelen asistanlara ilk gün hep aynı şeyi söylüyor: "Burada bir doktor vardı. İki hayatı vardı. İkisini de bu kapıda bıraktı."');
    return out;
  }
  function finalCard() {
    const S = story() || {}, s = G.stats || {}, rep = G.rep || {}, es = G.esnaf && G.esnaf.state, mh = G.mahalle && G.mahalle.state;
    const kor = es ? Object.values(es.harac || {}).filter((v) => v === 'korundu').length : 0;
    const good = mh ? Object.values(mh.walls || {}).filter((v) => v === 'DOKTOR BİZDENDİR').length : 0, bad = mh ? Object.values(mh.walls || {}).filter((v) => v === 'KATİL DOKTOR').length : 0;
    const hosp = rep.hosp || 0;
    const er = hosp >= 75 ? 'Marvard Acil, Türkiye\'nin en iyi acil servisi seçildi. Giriş kapısının yanında küçük bir pirinç levha var; üstünde senin adın.' : hosp >= 45 ? 'Marvard Acil hâlâ ayakta. Bekleme salonu hâlâ dolu. Nöbet çizelgesinde hâlâ senin adın var.' : 'Marvard Acil iki yıl sonra kapandı. Binası şimdi bir AVM. Eski acil kapısının olduğu yerde bir kahve dükkânı var.';
    const me = S.ended === 'TEMİZ SAYFA' ? 'Defterleri teslim ettin. Kartal\'ın ekibi dağıldı, sen önlüğünü çıkarmadın. On yıldır nöbet tutuyorsun.' : 'Kirli Kan\'dan sağ çıkan tek kişi sensin. Göğsündeki kurşun izi her sabah aynada sana bakıyor. Önlüğünü bir daha hiç çıkarmadın.';
    return { er, me, nums: [[s.saved || 0, 'hayat kurtardın'], [(G.esnaf && G.esnaf.health) ?? '—', 'mahalle sağlığı'], [kor, 'esnafı haraçtan korudun'], [good, 'duvarda "DOKTOR BİZDENDİR"'], [bad, 'duvarda "KATİL DOKTOR"'], [Math.round(hosp), 'hastane itibarı']] };
  }

  // --- gösterim ---
  let el = null, on = false;
  function show() {
    if (on) return; on = true;
    if (!document.getElementById('epilogCss')) { const s = document.createElement('style'); s.id = 'epilogCss'; s.textContent = CSS; document.head.appendChild(s); }
    el = document.createElement('div'); el.id = 'epilog'; document.body.appendChild(el);
    G.modal = true; document.exitPointerLock && document.exitPointerLock();
    const list = fates(), fin = finalCard();
    // portreleri önceden çek (ilk kart hemen hazır olsun)
    const pics = list.map((c) => { try { return portrait(c.colors, c.kind, c.mode); } catch (e) { console.warn('portre', e); return null; } });
    let i = -1, t = null;
    const next = () => {
      clearTimeout(t); i++;
      if (i === 0) { el.innerHTML = `<div class="yr">2036</div><div class="ttl">10 YIL SONRA</div><div class="nav">tıkla / boşluk ▸</div>`; requestAnimationFrame(() => el.classList.add('on')); t = setTimeout(next, 3500); return; }
      const k = i - 1;
      if (k < list.length) {
        const c = list[k];
        el.innerHTML = `<div class="card"><div class="ph ${c.mode}"><div class="cv"></div>${c.mode === 'dead' ? '<div class="rib"><i></i></div>' : ''}<div class="cap">${c.mode === 'jail' ? '' : /\d/.test(c.cap) ? c.cap : c.mode === 'dead' ? '… – 2026' : 'Pendik, 2036'}</div></div>
          <div class="txt"><div class="nm">${c.name}</div><div class="st ${c.mode}">${c.mode === 'dead' ? 'VEFAT' : c.mode === 'jail' ? 'CEZAEVİ' : 'HAYATTA'}</div><div class="bd">${c.body}</div></div></div><div class="nav">${k + 1} / ${list.length + 1} · tıkla / boşluk ▸</div>`;
        if (pics[k]) el.querySelector('.cv').appendChild(pics[k]);
        requestAnimationFrame(() => el.querySelector('.card').classList.add('in'));
        t = setTimeout(next, 9000);
        return;
      }
      if (k === list.length) {
        el.innerHTML = `<div class="card" style="flex-direction:column;align-items:flex-start;gap:6px"><div class="nm">DR. DENİZ</div><div class="bd">${fin.me}</div><div class="bd" style="margin-top:10px">${fin.er}</div>
          <div class="stats">${fin.nums.map(([n, l]) => `<div><b>${n}</b>${l}</div>`).join('')}</div></div><div class="nav">${list.length + 1} / ${list.length + 1} · kapatmak için tıkla</div>`;
        requestAnimationFrame(() => el.querySelector('.card').classList.add('in'));
        t = setTimeout(next, 16000);
        return;
      }
      close();
    };
    const key = (e) => { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); e.code === 'Escape' ? close() : next(); } };
    function close() { clearTimeout(t); removeEventListener('keydown', key, true); el.classList.remove('on'); setTimeout(() => { el && el.remove(); el = null; }, 1200); G.modal = false; on = false; st.seen = true; save(); }
    el.addEventListener('click', next); addEventListener('keydown', key, true);
    next();
  }
  G.modalWho && G.modalWho.push(() => on);

  let wait = null;
  return {
    show, fates, get on() { return on; },
    update(dt) {
      const S = story();
      if (!S || !S.ended || st.seen || on) return;
      // hastanede uyandıktan / son karttan sonra: sakin bir an bekle
      if (G.modal || G.cine || G.player.dead) { wait = null; return; }
      if (wait == null) wait = 14;
      if ((wait -= dt) <= 0) show();
    },
  };
}
