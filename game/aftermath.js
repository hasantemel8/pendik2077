// Kalıcı sonuçlar: çatışmanın izi mahallede kalır.
//  • Kırılan vitrin / bina camı o gün kırık kalır; ertesi gün (oyun saatiyle) sen bakmıyorken takılır.
//  • Dükkânın önünde ya da yakınında silah patladıysa esnaf seni hatırlar:
//      aynı gün: tedirgin, kepenk yarıda, "tehlike zammı"; aranıyorsan hiç satmaz.
//      camı da kırıldıysa: öfkeli, zam daha yüksek.
//      ertesi gün: camı taktırmıştır, sitem eder, hafif zam.
//      iki gün sonra: her şey eskisi gibi.
import * as THREE from 'three';

const KEY = 'pendik2077.after';
const NEAR = 60;   // dükkâna bu kadar yakın çatışma "onun mahallesinde" sayılır

export function createAftermath(G) {
  const day = () => Math.floor((G.clock || 0) / 1440);
  const shops = () => (G.shops && G.shops.list) || [];
  let mem = {};   // dükkân sırası → { day, n, glass }
  try { mem = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { mem = {}; }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
  const broken = [];   // { b, day }

  const shopIdx = (s) => shops().indexOf(s);
  const centre = (s) => new THREE.Vector3((s.x0 + s.x1) / 2, 0, (s.z0 + s.z1) / 2);
  function note(pos, glassOf = null) {
    const d = day();
    shops().forEach((s, i) => {
      const own = glassOf === s, dist = centre(s).distanceTo(pos);
      if (!own && dist > NEAR) return;
      const m = mem[i] && mem[i].day === d ? mem[i] : (mem[i] = { day: d, n: 0, glass: false });
      m.n++; if (own) m.glass = true;
    });
    persist();
  }
  const shopOfBox = (b) => shops().find((s) => b.x0 >= s.x0 - 0.3 && b.x1 <= s.x1 + 0.3 && b.z0 >= s.z0 - 0.3 && b.z1 <= s.z1 + 0.3) || null;

  // silah sesi / cinayet olayları (street.event) ve cam kırılması
  function hook() {
    if (G.street && G.street.event && !G.street._afterHooked) {
      const ev = G.street.event.bind(G.street); G.street._afterHooked = true;
      let lastT = -9;
      G.street.event = (pos, kind, src) => { if ((kind === 'gun' || kind === 'kill') && pos && G.t - lastT > 2.5 && !G.inHospital) { lastT = G.t; note(pos); } return ev(pos, kind, src); };
    }
    if (G.gore && G.gore.breakGlass && !G.gore._afterHooked) {
      const bg = G.gore.breakGlass.bind(G.gore); G.gore._afterHooked = true;
      G.gore.breakGlass = (b, pt, d) => { const was = b.broken; bg(b, pt, d); if (!was && b.broken) { broken.push({ b, day: day() }); const s = shopOfBox(b); if (s) note(pt, s); } };
    }
  }

  // esnafın bugünkü tavrı
  function mood(s) {
    const m = mem[shopIdx(s)], d = day();
    if (!m) return null;
    if (m.day === d) return m.glass ? 'angry' : 'scared';
    if (m.day === d - 1) return 'sore';
    return null;
  }
  const LINES = {
    scared: ['"Doktor… az önce kapının önünde silahlar patladı. Kepengi yarıya indirdim, çabuk al git."', '"Ellerim hâlâ titriyor. Bugün tehlike zammı var, kusura bakma."'],
    angry: ['"Camımı da kırdınız! Kimin parasıyla taktıracağım ben bunu?"', '"Sen doktor değil misin? Dükkânımın önünde savaş çıkardınız!"'],
    sore: ['"Camı sabah taktırdım. Mahallede herkes seni konuşuyor doktor… Bir daha burada olmasın."', '"Dün geceki gürültüden sonra müşteri gelmedi. Sen yine gel ama, ne yapalım."'],
  };
  const MARK = { scared: 1.25, angry: 1.5, sore: 1.1 };

  let lastShop = null;
  return {
    mood,
    price(s) { const md = mood(s); return Math.round(s.T.price * (md ? MARK[md] : 1)); },
    // aranıyorsan ve bugün mahallesinde çatışma olduysa satmaz
    refuses(s) { const md = mood(s); return (md === 'scared' || md === 'angry') && G.wanted > 0; },
    update(dt) {
      hook();
      // dükkâna girişte esnafın lafı
      const s = G.shop || null;
      if (s !== lastShop) {
        lastShop = s;
        const md = s && mood(s);
        if (md) {
          const L = LINES[md], line = L[(Math.random() * L.length) | 0];
          setTimeout(() => G.hud.toast(s.T.name, G.wanted > 0 && md !== 'sore' ? '"Polis peşinde, seni burada görmesinler. Satmam, çık!"' : `${line} · Fiyat ₺${this.price(s)}`, md === 'sore' ? '' : 'bad'), 1300);
        }
      }
      // ertesi gün: kırık camlar, sen yakında değilken ya da bakmıyorken takılır
      const d = day(), cam = G.camera.position;
      for (let i = broken.length - 1; i >= 0; i--) {
        const e = broken[i]; if (e.day >= d) continue;
        const c = new THREE.Vector3((e.b.x0 + e.b.x1) / 2, 1.5, (e.b.z0 + e.b.z1) / 2);
        const away = c.distanceTo(cam) > 45 || G.camera.getWorldDirection(new THREE.Vector3()).dot(c.clone().sub(cam).normalize()) < 0.2;
        if (!away) continue;
        e.b.broken = false; if (e.b.mesh) e.b.mesh.visible = true; broken.splice(i, 1);
      }
    },
  };
}
