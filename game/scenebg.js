// SAHNE ARKA PLANI: hikâye kartlarının arkasında "animatif fotoğraf".
// Ken Burns (yavaş zoom + kayma), kartlar arası çapraz geçiş, film greni, vinyet, alt koyu gradyan, isteğe bağlı yağmur.
// Görseller game/img/past/*.webp (Gemini ile üretildi, yazısız/logosuz). Yalnız etkin kartın görseli yüklenir.
const DIR = 'game/img/past/';
let cssDone = false, grainURL = '';

function css() {
  if (cssDone) return; cssDone = true;
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const x = c.getContext('2d'), d = x.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); grainURL = c.toDataURL('image/png');
  const s = document.createElement('style');
  s.textContent = `
  .sbg{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0;background:#020305}
  .sbg .ly{position:absolute;inset:-3%;background-size:cover;background-position:center;opacity:0;transition:opacity 1.3s ease;will-change:transform,opacity;
    animation:kb var(--d,11s) cubic-bezier(.25,.1,.3,1) forwards}
  .sbg .ly.in{opacity:1}
  @keyframes kb{from{transform:scale(var(--s0)) translate(var(--x0),var(--y0))}to{transform:scale(var(--s1)) translate(var(--x1),var(--y1))}}
  .sbg .rain{position:absolute;inset:-20% 0 0 0;opacity:0;transition:opacity 1.3s;
    background-image:repeating-linear-gradient(104deg,transparent 0 46px,rgba(190,210,230,.16) 46px 47px,transparent 47px 93px),repeating-linear-gradient(100deg,transparent 0 71px,rgba(190,210,230,.11) 71px 72px,transparent 72px 140px);
    background-size:280px 320px,360px 420px;animation:rain .55s linear infinite}
  .sbg .rain.on{opacity:1}
  @keyframes rain{to{background-position:-60px 320px,-70px 420px}}
  .sbg .shade{position:absolute;inset:0;background:linear-gradient(to top,rgba(2,3,5,.95) 0%,rgba(2,3,5,.78) 30%,rgba(2,3,5,.25) 62%,rgba(2,3,5,.45) 100%),radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.7) 100%)}
  .sbg .grain{position:absolute;inset:-50%;opacity:.075;mix-blend-mode:overlay;animation:grain .6s steps(5) infinite}
  @keyframes grain{0%{transform:translate(0,0)}20%{transform:translate(-7%,4%)}40%{transform:translate(5%,-6%)}60%{transform:translate(-4%,-3%)}80%{transform:translate(6%,5%)}100%{transform:translate(0,0)}}
  @media (prefers-reduced-motion:reduce){.sbg .grain,.sbg .rain{animation:none}.sbg .rain{display:none}}`;
  document.head.appendChild(s);
}

// ken burns yönü: her görsel için farklı ama tutarlı
function kb(el, seed, dur) {
  const r = (k) => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  // "hareketi azalt" açıksa da çok yavaş, daha küçük bir kayma kalır (kullanıcı animasyon istedi)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.45 : 1;
  const zoomIn = r(1) > 0.35, a = 1.04, b = 1.04 + 0.12 * calm;
  const dx = (r(2) - 0.5) * 5 * calm, dy = (r(3) - 0.5) * 3 * calm;
  el.style.setProperty('--d', dur + 's');
  el.style.setProperty('--s0', zoomIn ? a : b); el.style.setProperty('--s1', zoomIn ? b : a);
  el.style.setProperty('--x0', -dx + '%'); el.style.setProperty('--x1', dx + '%');
  el.style.setProperty('--y0', -dy + '%'); el.style.setProperty('--y1', dy + '%');
}

export function createSceneBG(host) {
  css();
  const root = document.createElement('div'); root.className = 'sbg';
  root.innerHTML = `<div class="rain"></div><div class="shade"></div><div class="grain" style="background-image:url(${grainURL})"></div>`;
  host.prepend(root);
  const rain = root.querySelector('.rain');
  let token = 0, cur = null;
  function set(name, { rainy = false, dur = 11 } = {}) {
    const my = ++token;
    rain.classList.toggle('on', !!rainy);
    if (!name) { if (cur) { const o = cur; cur = null; o.classList.remove('in'); setTimeout(() => o.remove(), 1400); } return; }
    const url = DIR + name + '.webp', img = new Image();
    img.onload = () => {
      if (my !== token) return; // bu arada başka karta geçildi
      const ly = document.createElement('div'); ly.className = 'ly'; ly.style.backgroundImage = `url(${url})`;
      kb(ly, name.length * 7 + name.charCodeAt(name.length - 1), dur);
      root.insertBefore(ly, rain);
      const old = cur; cur = ly;
      void ly.offsetWidth; ly.classList.add('in'); // reflow → geçiş başlar (rAF gizli sekmede durur)
      if (old) { old.classList.remove('in'); setTimeout(() => old.remove(), 1400); }
    };
    img.src = url;
  }
  return { set, el: root, get current() { return cur ? cur.style.backgroundImage : null; } };
}
