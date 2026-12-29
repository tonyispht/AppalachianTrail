// What you see and hear when a spirit trial is done, and when the animal is won (the same file in all four trail games).
// Two parts: a picture over the whole screen (2D, nothing in it can be pressed) and light in the world round the hiker (3D, also the few motes that follow a spirit animal).
import * as THREE from 'three';

const TAU = Math.PI * 2, calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } }, out = (t) => 1 - (1 - t) ** 3, back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, cl = (v) => Math.max(0, Math.min(1, v));
const EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
function paw(g, x, y, r, a) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, r * 0.25, r * 0.5, r * 0.42, 0, 0, TAU); for (const [px, py] of [[-0.55, -0.22], [-0.2, -0.55], [0.2, -0.55], [0.55, -0.22]]) { g.moveTo(px * r + r * 0.17, py * r); g.ellipse(px * r, py * r, r * 0.17, r * 0.23, 0, 0, TAU); } g.fill(); g.restore(); }

export function makeScreenFx() {
  let cv = null, g = null, raf = 0, show = null, last = 0; const line = [];
  function open() { if (cv) return; cv = document.createElement('canvas'); cv.id = 'spiritFx'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:19;pointer-events:none'; document.body.append(cv); g = cv.getContext('2d'); fit(); addEventListener('resize', fit); last = performance.now(); raf = requestAnimationFrame(frame); }
  function fit() { if (!cv) return; const k = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * k; cv.height = innerHeight * k; g.setTransform(k, 0, 0, k, 0, 0); }
  function close() { cancelAnimationFrame(raf); removeEventListener('resize', fit); cv?.remove(); cv = g = show = null; }
  const spray = (n, x, y, v, o = {}) => Array.from({ length: n }, () => { const a = Math.random() * TAU, s = v * (0.35 + Math.random() * 0.65); return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.25, r: 2 + Math.random() * 4, a: Math.random() * TAU, w: (Math.random() - 0.5) * 5, k: Math.random(), t: 0, life: 1.4 + Math.random() * 1.6, ...o }; });
  function begin(q) { const W = innerWidth, H = innerHeight, x = W / 2, y = q.big ? H * 0.36 : Math.min(H * 0.3, 230); show = { ...q, t: 0, x, y, len: q.big ? 7.4 : 3.4, bits: [], hit: false, flash: 0 }; q.start?.(); }
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!show) { if (line.length) begin(line.shift()); else return close(); }
    const s = show, W = innerWidth, H = innerHeight, still = calm(), S = Math.min(1, W / 390, H / 500), hitAt = s.big ? 2.7 : 0.42; s.t += dt; g.clearRect(0, 0, W, H); const fade = cl((s.len - s.t) / 0.6), R = (s.big ? 74 : 46) * S;
    if (!s.hit && s.t > hitAt) { s.hit = true; s.flash = still ? 0.25 : 1; s.bits.push(...spray(s.big ? 130 : 46, s.x, s.y, s.big ? 430 : 250)); s.boom?.(); }
    s.flash *= Math.exp(-dt * (s.big ? 2.2 : 5)); const lit = s.hit ? out(cl((s.t - hitAt) / 0.7)) : 0;
    // the world steps back
    { const d = (s.big ? 0.72 : 0.34) * cl(s.t / (s.big ? 1.6 : 0.3)) * fade, v = g.createRadialGradient(s.x, s.y, R, s.x, s.y, Math.max(W, H) * (s.big ? 0.8 : 0.62)); v.addColorStop(0, `rgba(6,10,8,${d * (s.big ? 0.6 : 0.75)})`); v.addColorStop(1, `rgba(6,10,8,${s.big ? d : 0})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
    // before the animal comes: light gathers in a spiral
    if (s.big && !s.hit) { const k = s.t / hitAt; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 90; i++) { const p = (i / 90 + s.t * (0.16 + 0.3 * k)) % 1, a = i * 2.399 + s.t * (1.5 + 5 * k), r = (1 - p) ** 1.5 * Math.max(W, H) * 0.55; g.globalAlpha = p * k * 0.9; g.fillStyle = i % 3 ? s.c : '#fff7dc'; g.beginPath(); g.arc(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r * 0.8, 1 + 3 * p, 0, TAU); g.fill(); } const w = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, R * 2.2 * k + 1); w.addColorStop(0, '#fffbe8'); w.addColorStop(0.35, s.c); w.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = k * 0.9; g.fillStyle = w; g.beginPath(); g.arc(s.x, s.y, R * 2.2 * k + 1, 0, TAU); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (s.hit) {
      g.globalCompositeOperation = 'lighter';
      { const n = 14, L = R * (s.big ? 6.4 : 4.2) * lit; g.save(); g.translate(s.x, s.y); g.rotate(s.t * (still ? 0 : 0.22)); for (let i = 0; i < n; i++) { g.rotate(TAU / n); const q = g.createLinearGradient(0, 0, 0, -L); q.addColorStop(0, s.c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = (i % 2 ? 0.16 : 0.3) * fade; g.fillStyle = q; g.beginPath(); g.moveTo(-R * 0.1, 0); g.lineTo(-L * 0.09, -L); g.lineTo(L * 0.09, -L); g.lineTo(R * 0.1, 0); g.fill(); } g.restore(); }
      for (const [d, w] of s.big ? [[0, 9], [0.22, 5], [0.5, 3]] : [[0, 6], [0.16, 3]]) { const k = cl((s.t - hitAt - d) / 0.95); if (k > 0 && k < 1) { g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = s.c; g.lineWidth = w * (1 - k) + 0.5; g.beginPath(); g.arc(s.x, s.y, R * (0.9 + out(k) * (s.big ? 6 : 3.6)), 0, TAU); g.stroke(); } }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    for (const b of s.bits) { b.t += dt; b.vy += 210 * dt; b.vx *= 1 - dt * 0.9; b.vy *= 1 - dt * 0.9; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; const a = cl((b.life - b.t) / 0.7) * fade; if (a <= 0) continue; g.globalAlpha = a; g.fillStyle = b.k < 0.55 ? s.c : b.k < 0.8 ? '#fff4cf' : '#ffffff'; if (b.k < 0.3) paw(g, b.x, b.y, b.r * 2.2, b.a); else { g.save(); g.translate(b.x, b.y); g.rotate(b.a); const r = b.r * (1.1 + 0.5 * Math.sin(b.t * 14 + b.k * 9)); g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.35 : r * 1.3; g.lineTo(Math.cos(i * TAU / 8) * q, Math.sin(i * TAU / 8) * q); } g.fill(); g.restore(); } } s.bits = s.bits.filter((b) => b.t < b.life);
    if (s.big && s.hit && s.t < s.len - 2 && Math.random() < dt * 26) s.bits.push(...spray(1, Math.random() * W, -10, 60, { vy: 40, life: 4 }));
    if (s.hit) {                                               // the medal, and the words under it
      const p = back(cl((s.t - hitAt) / 0.55)), r = R * Math.max(0, p); g.globalAlpha = fade; const m = g.createRadialGradient(s.x - r * 0.3, s.y - r * 0.4, r * 0.1, s.x, s.y, r + 1); m.addColorStop(0, '#fff6d8'); m.addColorStop(0.45, s.c); m.addColorStop(1, '#3a2a16'); g.shadowColor = s.c; g.shadowBlur = 30 * S; g.fillStyle = m; g.beginPath(); g.arc(s.x, s.y, Math.max(0.1, r), 0, TAU); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#fff3c4'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(14,20,16,.78)'; g.beginPath(); g.arc(s.x, s.y, Math.max(0.1, r * 0.8), 0, TAU); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `${Math.max(1, r * 0.95)}px ${EMO}`; g.fillText(s.icon, s.x, s.y + r * 0.05);
      { const k = cl((s.t - hitAt) / 0.8 - 0.1) * 1.5 % 1.6; if (k > 0 && k < 1.4 && !still) { g.save(); g.beginPath(); g.arc(s.x, s.y, Math.max(0.1, r), 0, TAU); g.clip(); g.globalCompositeOperation = 'lighter'; const q = s.x - r * 2 + k * r * 3, z = g.createLinearGradient(q, 0, q + r * 0.7, 0); z.addColorStop(0, 'rgba(255,255,255,0)'); z.addColorStop(0.5, 'rgba(255,255,255,.55)'); z.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = z; g.fillRect(q, s.y - r, r * 0.7, r * 2); g.restore(); } }
      const tx = cl((s.t - hitAt - 0.2) / 0.45), y = s.y + R + 26 * S; g.globalAlpha = tx * fade; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 10; const words = (t, f, c, yy) => { g.font = f; g.fillStyle = c; g.fillText(t, s.x, yy + (1 - out(tx)) * 16, W - 28); };
      words(s.top, `700 ${(s.big ? 15 : 12.5) * S}px system-ui,sans-serif`, s.c, y); words(s.title, `italic 700 ${(s.big ? 40 : 27) * S}px Georgia,serif`, '#fffbe9', y + (s.big ? 44 : 30) * S); words(s.sub, `500 ${(s.big ? 16 : 14) * S}px system-ui,sans-serif`, 'rgba(255,251,233,.92)', y + (s.big ? 72 : 53) * S);
      if (s.of) { const n = s.of[1], d = Math.min(20 * S, (W - 60) / n), x0 = s.x - d * (n - 1) / 2, yy = y + (s.big ? 100 : 78) * S; for (let i = 0; i < n; i++) { const on = i < s.of[0], pop = i === s.of[0] - 1 ? 1 + 0.7 * (1 - out(cl((s.t - hitAt - 0.5) / 0.5))) : 1; g.globalAlpha = tx * fade * (on ? 1 : 0.35); g.fillStyle = on ? s.c : '#fff'; paw(g, x0 + i * d, yy, 6.4 * S * pop, 0.12 * (i % 2 ? 1 : -1)); } }
      g.shadowBlur = 0; g.globalAlpha = 1;
    }
    if (s.flash > 0.01) { g.globalAlpha = s.flash * (s.big ? 0.95 : 0.28); g.fillStyle = s.big ? '#fffdf2' : s.c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (s.t >= s.len) { const f = s.end; show = null; f?.(); }
  }
  return { play(q) { line.push(q); open(); }, get busy() { return !!show || line.length > 0; } };
}

// light in the world: a ring on the ground and motes that climb round somebody. power 0..1; around a spirit animal only a few motes stay
export function makeAura(scene, n = 110) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('sd', new THREE.BufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4));
  const u = { uT: { value: 0 }, uP: { value: 0 }, uIdle: { value: 0 }, uH: { value: 1.8 }, uC: { value: new THREE.Color(0xffd070) }, uPx: { value: 900 } }, blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ ...blend, uniforms: u, vertexShader: `attribute vec4 sd; uniform float uT,uP,uIdle,uH,uPx; varying float vA; void main(){ float f=fract(sd.x+uT*(.16+.22*sd.y)*(1.+uP)), on=max(step(sd.w,uP), uIdle*step(sd.w,.16)); float a=sd.z*6.2832+uT*(.7+sd.y)*(1.+2.2*uP), r=(.35+.4*sd.w)*(.45+.4*uH)*(1.-.45*f*uP); vec3 p=vec3(cos(a)*r, f*uH*1.25, sin(a)*r); vA=on*smoothstep(0.,.12,f)*smoothstep(1.,.6,f); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(26.,uPx*(.012+.022*sd.y)*(.6+.4*uH)/max(.3,-q.z)); }`, fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.||vA<.01) discard; float a=pow(1.-d,2.2); gl_FragColor=vec4((uC*1.6+vec3(1.,.95,.8)*pow(1.-d,6.)*2.)*a*vA,0.); }' }));
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...blend, side: THREE.DoubleSide, uniforms: u, vertexShader: 'uniform float uH; varying vec2 vQ; void main(){ vQ=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position*(.7+.55*uH),1.); }', fragmentShader: 'uniform vec3 uC; uniform float uP,uT; varying vec2 vQ; void main(){ float r=length(vQ), a=atan(vQ.y,vQ.x); if(r>1.) discard; float k=smoothstep(.05,.0,abs(r-.86))+.6*smoothstep(.03,.0,abs(r-.66))*step(.25,fract(a*2.546+uT*.4))+.35*smoothstep(.9,.0,r); gl_FragColor=vec4(uC*k*uP*1.5,0.); }' }));
  const grp = new THREE.Group(); grp.add(pts, ring); grp.visible = false; pts.frustumCulled = false; pts.renderOrder = ring.renderOrder = 9; scene.add(grp); let left = 0, long = 1;
  return {
    group: grp, burst(sec, color) { left = long = sec; if (color) u.uC.value.set(color); },
    tick(dt, x, y, z, h, idle, color) { left = Math.max(0, left - dt); u.uT.value += dt; const t = long - left; u.uP.value = left > 0 ? Math.min(1, t / 0.5) * Math.min(1, left / 0.9) : 0; u.uIdle.value = idle ? 1 : 0; if (idle && color && !left) u.uC.value.set(color); u.uH.value = Math.max(0.25, h); u.uPx.value = innerHeight * Math.min(2, devicePixelRatio || 1); grp.visible = left > 0 || !!idle; ring.visible = left > 0; grp.position.set(x, y + 0.05, z); },
    dispose() { grp.removeFromParent(); g.dispose(); pts.material.dispose(); ring.geometry.dispose(); ring.material.dispose(); }
  };
}
