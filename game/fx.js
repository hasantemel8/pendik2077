// Parçacıklar: patlama, duman, kıvılcım, kan, namlu ateşi, mermi izi, şok tabancası arkı.
import * as THREE from 'three';

class Particles {
  constructor(scene, max, additive) {
    this.max = max; this.n = 0;
    this.p = []; // {x,y,z,vx,vy,vz,life,max,size,grow,r,g,b,a,drag,grav}
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uScale: { value: innerHeight / 2 } },
      vertexShader: `attribute vec4 aCol; attribute float aSize; uniform float uScale; varying vec4 vC;
        void main(){ vC = aCol; vec4 mv = modelViewMatrix*vec4(position,1.0); vC.a *= smoothstep(1.2, 4.5, -mv.z); gl_PointSize = min(aSize*uScale/-mv.z, 160.0); gl_Position = projectionMatrix*mv; }   // kameraya çok yakın parçacık: ekranı kaplayan beyaz leke olmasın`,
      fragmentShader: `varying vec4 vC; void main(){ vec2 d = gl_PointCoord-0.5; float r = length(d); if(r>0.5) discard;
        float a = smoothstep(0.5, 0.0, r); gl_FragColor = vec4(vC.rgb, vC.a*a); }`,
    });
    this.mat = m;
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.renderOrder = 6;
    scene.add(this.points);
  }
  emit(o) { if (this.p.length >= this.max) this.p.shift(); this.p.push(Object.assign({ drag: 1, grav: 0, grow: 0, a: 1 }, o, { life: o.max })); }
  update(dt) {
    const P = this.p;
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i]; q.life -= dt; if (q.life <= 0) { P.splice(i, 1); continue; }
      q.vy -= q.grav * dt; const dr = Math.exp(-q.drag * dt); q.vx *= dr; q.vy *= dr; q.vz *= dr;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.size += q.grow * dt;
      if (q.y < 0.05) { q.y = 0.05; q.vy *= -0.3; }
    }
    for (let i = 0; i < this.max; i++) {
      const q = P[i];
      if (!q) { this.size[i] = 0; continue; }
      this.pos[i * 3] = q.x; this.pos[i * 3 + 1] = q.y; this.pos[i * 3 + 2] = q.z;
      const k = q.life / q.max;
      this.col[i * 4] = q.r; this.col[i * 4 + 1] = q.g; this.col[i * 4 + 2] = q.b; this.col[i * 4 + 3] = q.a * Math.min(1, k * 2.5);
      this.size[i] = q.size;
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.aCol.needsUpdate = true; g.attributes.aSize.needsUpdate = true;
    this.mat.uniforms.uScale.value = innerHeight / 2;
  }
}

export function createFX(scene) {
  const add = new Particles(scene, 900, true), norm = new Particles(scene, 700, false);
  const lines = [];
  const lineMat = (c) => new THREE.LineBasicMaterial({ color: c, transparent: true, toneMapped: false });
  for (let i = 0; i < 24; i++) {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const l = new THREE.Line(g, lineMat(new THREE.Color(3, 2.4, 1))); l.visible = false; l.frustumCulled = false; scene.add(l); lines.push({ l, t: 0 });
  }
  let li = 0;
  const flashes = [];
  for (let i = 0; i < 4; i++) { const pl = new THREE.PointLight(0xff9a40, 0, 30, 2); scene.add(pl); flashes.push({ pl, t: 0, i0: 0 }); }
  let fi = 0;
  const flash = (pos, color, intensity, dur) => { const f = flashes[fi++ % flashes.length]; f.pl.position.copy(pos); f.pl.color.set(color); f.i0 = intensity; f.t = dur; f.d = dur; };
  const R = Math.random;
  const deb = [];
  const fx = {
    emitN: (o) => norm.emit(o), emitA: (o) => add.emit(o), flash,
    line(a, b, col, life = 0.07) {
      const L = lines[li++ % lines.length]; const p = L.l.geometry.attributes.position;
      p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; L.l.material.color.copy(col); L.l.visible = true; L.t = life;
    },
    // iz mermisi: namludan hedefe tam çizgi (lazer gibi) yerine yolun rastgele bir diliminde kısa, parlak çizgi
    tracer(a, b, col = new THREE.Color(2.6, 1.9, 0.8)) {
      const L = a.distanceTo(b); if (L < 0.5) return;
      const len = Math.min(L, 2.2 + R() * 2.5), t0 = Math.max(0, R() * (L - len)) / L, t1 = Math.min(1, t0 + len / L);
      fx.line(a.clone().lerp(b, t0), a.clone().lerp(b, t1), col, 0.035);
    },
    // sert yüzey isabeti: yüzey normaline doğru beton/sıva tozu bulutu, düşen kıymıklar, ara sıra kıvılcım
    impact(p, n, k = 1, metal = false) {
      for (let i = 0; i < 5 * k; i++) { const s = 0.6 + R() * 1.6; norm.emit({ x: p.x, y: p.y, z: p.z, vx: n.x * s + (R() - 0.5) * 0.7, vy: n.y * s + R() * 0.5, vz: n.z * s + (R() - 0.5) * 0.7, max: 1.1 + R() * 0.8, size: 0.1 + R() * 0.08, grow: 1.6, r: 0.62, g: 0.6, b: 0.56, a: 0.42, drag: 3.2 }); }
      for (let i = 0; i < 7 * k; i++) { const s = 1.5 + R() * 3; norm.emit({ x: p.x, y: p.y, z: p.z, vx: n.x * s + (R() - 0.5) * 2.5, vy: R() * 2.5, vz: n.z * s + (R() - 0.5) * 2.5, max: 0.6 + R() * 0.4, size: 0.022 + R() * 0.02, r: 0.32, g: 0.3, b: 0.28, grav: 11 }); }
      if (metal || R() < 0.3) for (let i = 0; i < (metal ? 9 : 3); i++) add.emit({ x: p.x, y: p.y, z: p.z, vx: n.x * 4 + (R() - 0.5) * 6, vy: R() * 4, vz: n.z * 4 + (R() - 0.5) * 6, max: 0.22, size: 0.05, r: 3, g: 2, b: 0.8, grav: 14 });
    },
    // namlu dumanı: art arda atıştan sonra namludan tüten ince duman
    barrelSmoke(p, k = 1) { norm.emit({ x: p.x, y: p.y, z: p.z, vx: (R() - 0.5) * 0.15, vy: 0.35 + R() * 0.3, vz: (R() - 0.5) * 0.15, max: 1.4, size: 0.05, grow: 2.4, r: 0.75, g: 0.75, b: 0.78, a: 0.16 * k, drag: 1.5 }); },
    shot(a, b) {
      fx.tracer(a, b);
      for (let i = 0; i < 6; i++) add.emit({ x: a.x, y: a.y, z: a.z, vx: (R() - 0.5) * 3, vy: (R() - 0.5) * 3, vz: (R() - 0.5) * 3, max: 0.08, size: 0.5, r: 3, g: 1.8, b: 0.5 });
      flash(a, 0xffb060, 60, 0.06);
    },
    zap(a, b) {
      const c = new THREE.Color(0.6, 2.5, 3.5);
      const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3((R() - 0.5), (R() - 0.5), (R() - 0.5)).multiplyScalar(0.6));
      fx.line(a, mid, c, 0.15); fx.line(mid, b, c, 0.15);
      for (let i = 0; i < 14; i++) add.emit({ x: b.x, y: b.y, z: b.z, vx: (R() - 0.5) * 6, vy: R() * 4, vz: (R() - 0.5) * 6, max: 0.3, size: 0.15, r: 0.5, g: 2, b: 3, grav: 9 });
      flash(b, 0x60e0ff, 40, 0.15);
    },
    spark(p) { for (let i = 0; i < 10; i++) add.emit({ x: p.x, y: p.y, z: p.z, vx: (R() - 0.5) * 8, vy: R() * 5, vz: (R() - 0.5) * 8, max: 0.35, size: 0.08, r: 3, g: 2, b: 0.8, grav: 14 }); },
    // yerde yatana: fışkırma yok, yere yakın sızıp göllenir
    ooze(p, k = 1) { for (let i = 0; i < 10 * k; i++) norm.emit({ x: p.x + (R() - 0.5) * 0.6, y: 0.18, z: p.z + (R() - 0.5) * 0.6, vx: (R() - 0.5) * 0.5, vy: R() * 0.4, vz: (R() - 0.5) * 0.5, max: 0.5, size: 0.08, r: 0.45, g: 0.01, b: 0.03, grav: 10 }); },
    blood(p, k = 1) { for (let i = 0; i < 16 * k; i++) norm.emit({ x: p.x, y: (p.y || 0) + 1.1, z: p.z, vx: (R() - 0.5) * 3, vy: R() * 3, vz: (R() - 0.5) * 3, max: 0.6, size: 0.12, r: 0.5, g: 0.02, b: 0.04, grav: 10 }); },
    smoke(p, y = 1, light = false) {
      norm.emit({ x: p.x + (R() - 0.5), y: p.y + y, z: p.z + (R() - 0.5), vx: (R() - 0.5), vy: 1.5 + R(), vz: (R() - 0.5), max: 2.2, size: 1.2, grow: 1.6, r: light ? 0.4 : 0.06, g: light ? 0.4 : 0.06, b: light ? 0.42 : 0.07, a: 0.55, drag: 0.5 });
      if (!light && R() < 0.6) add.emit({ x: p.x + (R() - 0.5), y: p.y + y, z: p.z + (R() - 0.5), vx: 0, vy: 2, vz: 0, max: 0.5, size: 0.8, r: 3, g: 1, b: 0.2 });
    },
    explosion(p) {
      for (let i = 0; i < 90; i++) { const a = R() * 6.28, s = 3 + R() * 12; add.emit({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vy: R() * 10, vz: Math.sin(a) * s, max: 0.6 + R() * 0.6, size: 1.5 + R() * 2, grow: -1, r: 3.5, g: 1.4 + R(), b: 0.3, drag: 2.5 }); }
      for (let i = 0; i < 40; i++) norm.emit({ x: p.x, y: p.y + 1, z: p.z, vx: (R() - 0.5) * 6, vy: 2 + R() * 4, vz: (R() - 0.5) * 6, max: 3 + R() * 2, size: 2, grow: 2, r: 0.05, g: 0.05, b: 0.05, a: 0.7, drag: 1 });
      flash(p, 0xff8030, 4000, 0.8);
      fx.onBoom && fx.onBoom(p);
    },
    // yanan araç: alev dili + kıvılcım + is (k: 0..1 şiddet)
    fire(p, k = 1, spread = 0.8) {
      if (R() < 0.55 + k * 0.4) { const t = R(); add.emit({ x: p.x + (R() - 0.5) * spread, y: p.y + R() * 0.15, z: p.z + (R() - 0.5) * spread, vx: (R() - 0.5) * 0.4, vy: 1.4 + R() * 1.6 * k, vz: (R() - 0.5) * 0.4, max: 0.28 + R() * 0.35, size: (0.26 + R() * 0.3) * (0.7 + k * 0.5), grow: -0.35, r: 2.0 - t * 0.4, g: 0.55 + t * 0.45, b: 0.05, drag: 1.4 }); }
      if (R() < 0.5 * k) norm.emit({ x: p.x + (R() - 0.5) * spread, y: p.y + 0.9, z: p.z + (R() - 0.5) * spread, vx: (R() - 0.5) * 0.8, vy: 1.8 + R(), vz: (R() - 0.5) * 0.8, max: 2.6 + R() * 1.5, size: 0.9, grow: 1.8, r: 0.05, g: 0.045, b: 0.045, a: 0.6, drag: 0.4 });
      if (R() < 0.2 * k) add.emit({ x: p.x, y: p.y + 0.3, z: p.z, vx: (R() - 0.5) * 3, vy: 3 + R() * 4, vz: (R() - 0.5) * 3, max: 0.9, size: 0.05, r: 3, g: 1.6, b: 0.4, grav: 3 });
    },
    // patlamada fırlayan parçalar (gövde sacı, cam, lastik)
    debris(p, n = 10, color = 0x161412) {
      for (let i = 0; i < n; i++) {
        if (deb.length > 60) { const o = deb.shift(); scene.remove(o.m); }
        const big = i < 3, m = new THREE.Mesh(big ? new THREE.BoxGeometry(0.5 + R() * 0.7, 0.04, 0.4 + R() * 0.6) : new THREE.BoxGeometry(0.08 + R() * 0.2, 0.05, 0.08 + R() * 0.2), new THREE.MeshStandardMaterial({ color: i % 4 === 3 ? 0x0c0c0c : color, roughness: 0.8, metalness: 0.4 }));
        m.position.set(p.x, p.y + 0.6, p.z); m.castShadow = big; scene.add(m);
        const a = R() * 6.28, s = 4 + R() * 9;
        deb.push({ m, v: new THREE.Vector3(Math.cos(a) * s, 5 + R() * 9, Math.sin(a) * s), w: new THREE.Vector3(R() * 12, R() * 12, R() * 12), t: 0, fire: big ? 2.5 : 0 });
      }
    },
    update(dt) {
      for (const d of deb) {
        d.t += dt; if (d.m.position.y <= 0.03 && Math.abs(d.v.y) < 0.5) { if (d.fire > 0) { d.fire -= dt; if (R() < 0.5) fx.fire(d.m.position, 0.25, 0.2); } continue; }
        d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
        if (d.fire > 0 && R() < 0.6) add.emit({ x: d.m.position.x, y: d.m.position.y, z: d.m.position.z, vx: 0, vy: 0.5, vz: 0, max: 0.4, size: 0.3, grow: -0.4, r: 3, g: 1.3, b: 0.2 });
        if (d.m.position.y < 0.03) { d.m.position.y = 0.03; d.v.y *= -0.25; d.v.x *= 0.5; d.v.z *= 0.5; d.w.multiplyScalar(0.4); if (Math.abs(d.v.y) < 0.6) { d.v.set(0, 0, 0); d.m.rotation.x = 0; d.m.rotation.z = 0; } }
      }
      for (let i = deb.length - 1; i >= 0; i--) if (deb[i].t > 90) { scene.remove(deb[i].m); deb.splice(i, 1); }
      add.update(dt); norm.update(dt);
      for (const L of lines) if (L.l.visible) { L.t -= dt; if (L.t <= 0) L.l.visible = false; }
      for (const f of flashes) { if (f.t > 0) { f.t -= dt; f.pl.intensity = f.i0 * Math.max(0, f.t / f.d); f.pl.visible = true; } else f.pl.visible = false; }
    },
  };
  return fx;
}
