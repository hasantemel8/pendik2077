// Klavye, fare (pointer lock) ve dokunmatik kontroller.
export function createInput(canvas) {
  const keys = new Set(), down = new Set();
  const I = { mdx: 0, mdy: 0, mouse: false, mousePressed: false, touchX: 0, touchY: 0, tb: {}, tbDown: new Set(), locked: false, touch: false };
  addEventListener('keydown', (e) => { I.keyAge && I.keyAge.set(e.code, performance.now()); if (!keys.has(e.code)) down.add(e.code); keys.add(e.code); if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); });
  // takılı tuş koruması: Ctrl/Alt/Cmd bırakılınca, sekme/odak değişince, fare kilidi düşünce hepsini bırak
  const clearAll = () => { keys.clear(); down.clear(); I.mouse = false; I.aim = false; I.touchX = I.touchY = 0; };
  addEventListener('keyup', (e) => { keys.delete(e.code); if (/^(Meta|Control|Alt|OS)/.test(e.key) || /^(Meta|Control|Alt|OS)/.test(e.code)) clearAll(); });
  addEventListener('blur', clearAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearAll(); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) { for (const k of [...keys]) if (!/^(Key[WASD]|Arrow|Shift)/.test(k)) keys.delete(k); } });
  I.keyAge = new Map();
  I.clearKeys = () => { keys.clear(); down.clear(); I.mouse = false; I.mousePressed = false; I.quietUntil = performance.now() + 350; };
  canvas.addEventListener('mousedown', (e) => { if (e.button === 0 && !(performance.now() < (I.quietUntil || 0))) { I.mouse = true; I.mousePressed = true; } if (!I.locked && !I.touch) { try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch (err) {} } });
  addEventListener('mouseup', (e) => { if (e.button === 0) I.mouse = false; if (e.button === 2) I.aim = false; });
  canvas.addEventListener('mousedown', (e) => { if (e.button === 2) I.aim = true; });
  document.addEventListener('pointerlockchange', () => { I.locked = document.pointerLockElement === canvas; });
  addEventListener('mousemove', (e) => { if (I.locked || (e.buttons & 2)) { I.mdx += e.movementX; I.mdy += e.movementY; } });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('wheel', (e) => { I.wheel = (I.wheel || 0) + Math.sign(e.deltaY); }, { passive: true });

  // dokunmatik
  const stick = document.getElementById('stick'), knob = stick.firstElementChild;
  let sid = null, sx = 0, sy = 0, lid = null, lx = 0, ly = 0;
  stick.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; sid = t.identifier; const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; e.preventDefault(); }, { passive: false });
  addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === sid) { let dx = (t.clientX - sx) / 55, dy = (t.clientY - sy) / 55; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
        I.touchX = dx; I.touchY = -dy; knob.style.transform = `translate(${dx * 45}px,${dy * 45}px)`; }
      if (t.identifier === lid) { I.mdx += (t.clientX - lx) * 2.2; I.mdy += (t.clientY - ly) * 2.2; lx = t.clientX; ly = t.clientY; }
    }
  }, { passive: false });
  const endT = (e) => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; I.touchX = I.touchY = 0; knob.style.transform = ''; } if (t.identifier === lid) lid = null; } };
  addEventListener('touchend', endT); addEventListener('touchcancel', endT);
  canvas.addEventListener('touchstart', (e) => { I.touch = true; document.body.classList.add('touch'); for (const t of e.changedTouches) if (lid === null) { lid = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
  for (const b of document.querySelectorAll('#tbtns button')) {
    const k = b.dataset.k;
    b.addEventListener('touchstart', (e) => { I.tb[k] = true; I.tbDown.add(k); e.preventDefault(); }, { passive: false });
    b.addEventListener('touchend', () => { I.tb[k] = false; });
  }
  I.k = (c) => keys.has(c);
  I.pressed = (c) => down.has(c);
  I.tbPressed = (k) => I.tbDown.has(k);
  I.endFrame = () => { down.clear(); I.tbDown.clear(); I.mdx = 0; I.mdy = 0; I.mousePressed = false; I.wheel = 0; };
  return I;
}
