// Matris uykusu: three.js her karede sahnedeki ~28 bin düğümün yerel matrisini yeniden kurar (updateMatrixWorld, CPU'nun ~%20'si).
// Konumu/dönüşü/ölçeği bir süre hiç değişmeyen düğümlerde matrixAutoUpdate kapatılır ("uyur"); her karede sahnenin bir dilimi
// kontrol edilir, uyuyan düğüm yeniden hareket ettiyse hemen uyandırılır (en çok birkaç kare gecikmeyle). Kemikler, sürekli
// hareket eden ve zaten elle yönetilen (matrixAutoUpdate=false) düğümler dokunulmadan kalır.
export function createMatSleep(scene, names) {
  let list = [], idx = 0, rebuildT = 0;
  const SLICE = 7000, CALM = 4;   // CALM: art arda kaç kontrolde değişmezse uyusun
  const snap = (o) => { const s = o._ms || (o._ms = new Float32Array(10)); const p = o.position, q = o.quaternion, k = o.scale;
    s[0] = p.x; s[1] = p.y; s[2] = p.z; s[3] = q.x; s[4] = q.y; s[5] = q.z; s[6] = q.w; s[7] = k.x; s[8] = k.y; s[9] = k.z; };
  const same = (o) => { const s = o._ms, p = o.position, q = o.quaternion, k = o.scale;
    return s[0] === p.x && s[1] === p.y && s[2] === p.z && s[3] === q.x && s[4] === q.y && s[5] === q.z && s[6] === q.w && s[7] === k.x && s[8] === k.y && s[9] === k.z; };
  function rebuild() {
    const a = [];
    const walk = (o) => { if (o.isBone || o.isCamera || o.isSkinnedMesh) return; if (o._msOwn === undefined) o._msOwn = o.matrixAutoUpdate; if (o._msOwn) a.push(o); const ch = o.children; for (let i = 0; i < ch.length; i++) walk(ch[i]); };
    for (const c of scene.children) if (names.has(c.name)) walk(c);
    list = a; idx = 0;
  }
  let on = true, slept = 0;
  function tick(dt) {
    if (!on) return;
    if ((rebuildT -= dt) <= 0) { rebuild(); rebuildT = 2; }
    const n = list.length; if (!n) return;
    for (let c = 0; c < SLICE && c < n; c++) {
      if (idx >= n) idx = 0; const o = list[idx++];
      if (!o._ms) { snap(o); o._msC = 0; continue; }
      if (same(o)) { if (o.matrixAutoUpdate && ++o._msC >= CALM) { o.updateMatrix(); o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; slept++; } }
      else { snap(o); o._msC = 0; if (!o.matrixAutoUpdate) { o.matrixAutoUpdate = true; slept--; } }
    }
  }
  // dışarıdan: bir nesneyi hemen uyandır (ör. kapı açılırken gecikme olmasın)
  function wake(o) { if (o && o._msOwn) { o._msC = 0; if (!o.matrixAutoUpdate) { o.matrixAutoUpdate = true; slept--; } } }
  return { tick, wake, get slept() { return slept; }, get total() { return list.length; }, set enabled(v) { on = v; if (!v) for (const o of list) if (o._msOwn) o.matrixAutoUpdate = true; } };
}
