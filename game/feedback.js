// GERİ BİLDİRİM: oyunun 10. dakikasında bir kez "Oyun nasıl gidiyor?" diye sorar; yıldız + yorum.
// Gönder: oyunun GitHub deposunda önceden doldurulmuş bir "issue" sayfası açar (oyuncu kendi GitHub hesabıyla gönderir).
const REPO = 'https://github.com/hasantemel8/pendik2077';
const KEY = 'pendik2077.feedback';
const CSS = `
#fb{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(2,4,10,.7);backdrop-filter:blur(3px)}
#fb .c{width:min(460px,92vw);background:#0b121b;border:1px solid rgba(25,240,255,.35);border-radius:12px;padding:20px 22px;color:#e8f6ff;font:500 15px/1.4 Rajdhani,system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.6)}
#fb h3{margin:0 0 4px;font:800 18px Orbitron,system-ui;color:#19f0ff;letter-spacing:1px}
#fb .st{display:flex;gap:6px;margin:12px 0 10px;font-size:36px;cursor:pointer;user-select:none} #fb .st span{color:#2a3a4a;transition:color .1s} #fb .st span.on{color:#ffc233}
#fb textarea{width:100%;box-sizing:border-box;height:90px;resize:vertical;background:#03080c;border:1px solid #2a3a4a;border-radius:8px;color:#e8f6ff;padding:8px;font:500 14px Rajdhani,system-ui}
#fb .b{display:flex;gap:8px;justify-content:flex-end;margin-top:12px} #fb button{padding:8px 14px;border-radius:7px;border:1px solid #2a3a4a;background:#141d27;color:#e8f6ff;font:700 13px Orbitron;cursor:pointer}
#fb button.go{background:#0f3d2a;border-color:#1f7a50} #fb button:disabled{opacity:.4;cursor:default} #fb small{opacity:.65;display:block;margin-top:8px}
`;
export function createFeedback(G) {
  let t = 0, shown = false;
  try { shown = !!localStorage.getItem(KEY); } catch (e) {}
  function open() {
    shown = true; try { localStorage.setItem(KEY, 'sorulda'); } catch (e) {}
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = document.createElement('div'); el.id = 'fb';
    el.innerHTML = `<div class="c"><h3>OYUN NASIL GİDİYOR?</h3><div>On dakikadır nöbettesin. Kaç yıldız verirsin?</div>
      <div class="st">${[1, 2, 3, 4, 5].map((i) => `<span data-i="${i}">★</span>`).join('')}</div>
      <textarea placeholder="Beğendiğin, sıkıldığın, hata gördüğün yerler… (isteğe bağlı)"></textarea>
      <small>Gönder, oyunun GitHub sayfasında yorumunu hazır doldurulmuş açar; GitHub hesabınla onaylarsın.</small>
      <div class="b"><button class="no">Sonra</button><button class="go" disabled>Gönder</button></div></div>`;
    document.body.appendChild(el);
    const wasModal = G.modal; G.modal = true; document.exitPointerLock && document.exitPointerLock(); G.input && G.input.clearKeys && G.input.clearKeys();
    let n = 0; const stars = [...el.querySelectorAll('.st span')], go = el.querySelector('.go'), ta = el.querySelector('textarea');
    const paint = (k) => stars.forEach((s, i) => s.classList.toggle('on', i < k));
    stars.forEach((s) => { s.onmouseenter = () => paint(+s.dataset.i); s.onclick = () => { n = +s.dataset.i; go.disabled = false; paint(n); }; });
    el.querySelector('.st').onmouseleave = () => paint(n);
    // oyunun tuş dinleyicileri yazılanı yutmasın
    ta.addEventListener('keydown', (e) => e.stopPropagation());
    const close = () => { el.remove(); G.modal = wasModal; };
    el.querySelector('.no').onclick = close;
    go.onclick = () => {
      const txt = ta.value.trim();
      const title = `Oyuncu yorumu: ${'★'.repeat(n)}${'☆'.repeat(5 - n)} (${n}/5)`;
      const body = `**Puan:** ${n}/5\n\n**Yorum:**\n${txt || '(yorum yazılmadı)'}\n\n---\nOyun içi geri bildirim · ${new Date().toISOString().slice(0, 10)}`;
      window.open(`${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`, '_blank', 'noopener');
      try { localStorage.setItem(KEY, 'gonderildi'); } catch (e) {}
      G.hud && G.hud.toast && G.hud.toast('TEŞEKKÜRLER', 'Yorumun için sağ ol, Doktor.', 'good');
      close();
    };
  }
  return {
    update(dt) {
      if (shown || !G.started) return;
      t += dt;
      // 10. dakika; o an bir kart / girişim / sinematik açıksa kapanmasını bekle
      if (t >= 600 && !G.modal && !G.clinicOpen && !(G.story && G.story.flashbackOpen) && !(G.vo && G.vo.playing)) open();
    },
    open,
  };
}
