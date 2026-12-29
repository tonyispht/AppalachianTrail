// The feeling of speed in a dive or a boost (birds; the same file in all four trail games), taken over from Born To Live: streaks of moisture tearing past, vapour drawn from both
// wing tips and a ring of cloud when you break through. The motion blur itself is in post.js (uniforms mb, mc, rb). Distances in metres.
import * as THREE from 'three';
import { ATM } from './sky.js';

const N = 34, V = () => new THREE.Vector3();
export function makeRush(scene, count = 70) {
  const col = { value: new THREE.Color() }, eye = { value: V() }, vel = { value: V().set(0, 0, 1) }, share = { uCol: col, uCam: eye, uV: vel };
  const put = (m, order) => { m.frustumCulled = false; m.visible = false; m.renderOrder = order; m.matrixAutoUpdate = false; scene.add(m); return m; };
  // everything is worked out relative to the camera, so nothing trembles far from the middle of the map
  const AXES = 'vec3 d=normalize(uV), a=normalize(cross(d,vec3(.13,1.,.07))), b=cross(d,a);', OUT = 'gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*q,1.0);';
  const sq = new THREE.InstancedBufferGeometry(); sq.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); sq.setIndex([0, 1, 2, 0, 2, 3]);
  sq.setAttribute('sd', new THREE.InstancedBufferAttribute(new Float32Array(count * 4).map(() => Math.random()), 4)); sq.instanceCount = count;
  const st = put(new THREE.Mesh(sq, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide,
    uniforms: { ...share, uAt: { value: V() }, uQ: { value: 0 }, uRun: { value: 0 }, uS: { value: 1 } },
    vertexShader: `attribute vec4 sd; uniform vec3 uCam,uV,uAt; uniform float uQ,uRun,uS; varying vec2 vQ; varying float vA;
      void main(){ ${AXES} float an=sd.x*6.2832, r=(2.4+15.*sd.y*sd.y)*uS, f=fract(sd.z+uRun*(.7+.6*sd.w)); vec3 p=uAt-uCam+(a*cos(an)+b*sin(an))*r+d*(38.-76.*f)*uS; float L=(2.+13.*uQ*(.5+sd.w))*uS;
        vec3 q=p+d*(position.y-.5)*L, s=normalize(cross(d,-q)); float z=length(q); q+=s*position.x*(.004+.0015*z); vQ=position.xy; vA=uQ*smoothstep(0.,.15,f)*smoothstep(1.,.8,f)*smoothstep(1.*uS,3.5*uS,z)*(.35+.65*sd.w); ${OUT} }`,
    fragmentShader: 'uniform vec3 uCol; varying vec2 vQ; varying float vA; void main(){ float a=(1.-vQ.x*vQ.x)*smoothstep(0.,.3,vQ.y)*smoothstep(1.,.6,vQ.y); gl_FragColor=vec4(uCol*.62*a*vA,0.); }' })), 10);
  const tq = new THREE.BufferGeometry(), I = []; tq.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12), 3)); tq.setAttribute('a', new THREE.BufferAttribute(new Float32Array(N * 8), 2));
  for (let k = 0; k < 2; k++) for (let i = 0; i < N - 1; i++) { const o = k * N * 2 + i * 2; I.push(o, o + 1, o + 3, o, o + 3, o + 2); } tq.setIndex(I);
  const tr = put(new THREE.Mesh(tq, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...share }, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec2 a; varying vec2 vA; void main(){ vec3 q=position; vA=vec2(a.x*smoothstep(.15,.9,length(q)),a.y); ${OUT} }`,          // already relative to the camera
    fragmentShader: 'uniform vec3 uCol; varying vec2 vA; void main(){ float s=1.-vA.y*vA.y; gl_FragColor=vec4(uCol*1.25,vA.x*s*s); }' })), 9);
  const rg = put(new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 24, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...share, uV: { value: V().set(0, 0, 1) }, uAt: { value: V() }, uR: { value: 1 }, uF: { value: 0 }, tNoise: ATM.tNoise }, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `uniform vec3 uCam,uV,uAt; uniform float uR; varying vec2 vQ; void main(){ ${AXES} vQ=position.xy; vec3 q=uAt-uCam+(a*position.x+b*position.y)*uR-d*uR*.22*dot(position.xy,position.xy); ${OUT} }`,
    fragmentShader: `uniform vec3 uCol; uniform sampler2D tNoise; uniform float uF,uR; varying vec2 vQ; void main(){ float r=length(vQ); if(r>1.) discard; float n=texture2D(tNoise,vec2(atan(vQ.x,vQ.y)*.05,r*.03+uR*.002)).r; float a=smoothstep(.50,.86,r+(n-.5)*.25)*smoothstep(1.,.90,r)+.10*smoothstep(1.,.2,r); gl_FragColor=vec4(uCol*1.3,a*uF*(.55+.7*n)); }` })), 11);
  let H = [], tt = 0, rt = 9, size = 1;
  return {
    off() { st.visible = tr.visible = rg.visible = false; H = []; rt = 9; },
    lost() { H = []; },                                              // the world was laid again round a new middle: old points are no longer true
    bang(at, v, s) { rt = 0; size = s; rg.material.uniforms.uV.value.copy(v).normalize(); rg.material.uniforms.uAt.value.copy(at).addScaledVector(v, 0.05); rg.visible = true; },
    // k: how fast it feels 0..1, at: the bird, v: metres a second, tips: [left, right] wing tips in the world, s: size of the bird (1 = an eagle)
    update(dt, k, at, v, tips, camera, s = 1) {
      const e = camera.matrixWorld.elements; eye.value.set(e[12], e[13], e[14]); col.value.copy(ATM.uHorizon.value).multiplyScalar(0.8); const c = ATM.uSunCol.value, n = 1 - ATM.uNight.value; col.value.r += c.r * 0.16 * n; col.value.g += c.g * 0.16 * n; col.value.b += c.b * 0.16 * n;
      const sp = v.length(); if (sp > 1) vel.value.copy(v); const u = st.material.uniforms, S = Math.max(0.45, s); st.visible = k > 0.02; u.uQ.value = k; u.uS.value = S; u.uAt.value.copy(at); u.uRun.value = (u.uRun.value + dt * sp / (76 * S)) % 1000;
      if (tips) {
        tt += dt; const p = [tips[0].x, tips[0].y, tips[0].z], q = [tips[1].x, tips[1].y, tips[1].z]; if (!H.length || tt > 0.014) { tt = 0; H.unshift([p, q, k]); if (H.length > N) H.pop(); } else if (dt) H[0] = [p, q, k];
        tr.visible = H.length > 2 && H.some((h) => h[2] > 0.02);
        if (tr.visible) {
          const P = tq.attributes.position.array, A = tq.attributes.a.array, X = eye.value;
          for (let h = 0; h < 2; h++) for (let i = 0; i < N; i++) {
            const j = Math.min(i, H.length - 1), a = H[j][h], b = H[Math.min(j + 1, H.length - 1)][h], z = H[Math.max(0, j - 1)][h], x1 = z[0] - b[0], y1 = z[1] - b[1], z1 = z[2] - b[2], x2 = X.x - a[0], y2 = X.y - a[1], z2 = X.z - a[2]; let sx = y1 * z2 - z1 * y2, sy = z1 * x2 - x1 * z2, sz = x1 * y2 - y1 * x2;
            const g = j / N, w = (0.010 + 0.15 * g) * S / (Math.hypot(sx, sy, sz) || 1), o = (h * N + i) * 2; sx *= w; sy *= w; sz *= w;
            for (let d = 0; d < 2; d++) { const f = d ? 1 : -1, m = (o + d) * 3; P[m] = a[0] - X.x + sx * f; P[m + 1] = a[1] - X.y + sy * f; P[m + 2] = a[2] - X.z + sz * f; A[(o + d) * 2] = H[j][2] * (1 - g) * (1 - g) * 0.6 * Math.min(1, j / 2); A[(o + d) * 2 + 1] = f; }
          }
          tq.attributes.position.needsUpdate = tq.attributes.a.needsUpdate = true;
        }
      } else { tr.visible = false; H = []; }
      if (rg.visible) { rt += dt; const q = rg.material.uniforms; q.uR.value = (1.6 + 26 * (1 - Math.exp(-rt * 3.4))) * Math.max(0.5, size); q.uF.value = Math.max(0, 1 - rt) * 0.7; if (rt > 1) rg.visible = false; }
    }
  };
}
