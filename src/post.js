// Far scene, then near scene, into one HDR buffer. Then: contact shading (ambient occlusion),
// puddle reflections, sun shafts, filmic tone mapping and grading.
// Ultra adds: volumetric fog marched through the sun's real shadow map (light shafts between the trees), a wider AO, smoother soft focus,
// a sun flare and a trace of lens colour fringing.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ATM } from './sky.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
const DEPTH = `uniform sampler2D tDepth; uniform mat4 proj, invProj; varying vec2 vUv;
  vec3 viewPos(vec2 uv){ float d = texture2D(tDepth,uv).x; vec4 p = invProj*vec4(uv*2.0-1.0, d*2.0-1.0, 1.0); return p.xyz/p.w; }
  float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }`;
const mat = (uniforms, frag) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VS, fragmentShader: frag });

export class Post {
  constructor(renderer) {
    this.r = renderer;
    const cam = { proj: { value: new THREE.Matrix4() }, invProj: { value: new THREE.Matrix4() }, tDepth: { value: null } };
    this.cam = cam;
    this.aoMat = mat({ ...cam, texel: { value: new THREE.Vector2() }, aoN: { value: 12 }, aoR: { value: 0.85 } }, `${DEPTH}
      uniform vec2 texel; uniform float aoN, aoR;
      void main(){
        float d = texture2D(tDepth,vUv).x;
        if(d > 0.99999){ gl_FragColor = vec4(1.0); return; }
        vec3 P = viewPos(vUv);
        vec3 ax = viewPos(vUv+vec2(texel.x,0.0))-P, bx = P-viewPos(vUv-vec2(texel.x,0.0));
        vec3 ay = viewPos(vUv+vec2(0.0,texel.y))-P, by = P-viewPos(vUv-vec2(0.0,texel.y));
        vec3 N = normalize(cross(abs(ax.z)<abs(bx.z)?ax:bx, abs(ay.z)<abs(by.z)?ay:by));
        float R = aoR, rot = ign(gl_FragCoord.xy)*6.283, occ = 0.0;
        vec2 rad = vec2(proj[0][0], proj[1][1]) * R*0.5 / max(-P.z, 0.6);
        for(int i=0;i<24;i++){
          if(float(i) >= aoN) break;
          float k = (float(i)+0.5)/aoN, a = rot + float(i)*2.39996;
          vec3 v = viewPos(vUv + vec2(cos(a),sin(a))*rad*sqrt(k)) - P;
          float l = length(v);
          occ += max(dot(N,v/max(l,1e-4)) - 0.06, 0.0) * (1.0 - smoothstep(R*0.6, R*1.8, l));
        }
        float ao = clamp(1.0 - occ/aoN*2.4, 0.0, 1.0);
        gl_FragColor = vec4(mix(ao, 1.0, smoothstep(30.0, 70.0, -P.z)), -P.z, 0.0, 1.0);
      }`);
    this.mat = mat({
      ...cam, t: { value: null }, tAO: { value: null }, useAO: { value: 0 }, aoTexel: { value: new THREE.Vector2() },
      up: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector2() }, shaft: { value: 0 }, col: { value: new THREE.Color() }, night: { value: 0 }, rain: { value: 0 },
      tBloom: { value: null }, tBloom2: { value: null }, bloomAmt: { value: 0 }, flash: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1 }, contrast: { value: 1 },
      dof: { value: 0 }, focus: { value: 5 }, lens: { value: 0 }, clock: { value: 0 }, aspect: { value: 1 },
      ultra: { value: 0 }, tVol: { value: null }, volOn: { value: 0 }, dofN: { value: 12 }, shaftN: { value: 28 }
    }, `${DEPTH}
      uniform sampler2D t, tAO, tBloom, tBloom2, tVol; uniform float useAO, shaft, night, rain, bloomAmt, flash, sat, contrast, dof, focus, lens, clock, aspect, ultra, volOn, dofN, shaftN; uniform vec2 sun, aoTexel; uniform vec3 col, up, tint;
      float hsh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      vec2 lensDrops(vec2 uv, out float m){                     // raindrops and spray on the lens: each bends the picture behind it
        m = 0.0; vec2 off = vec2(0.0);
        for(int k=0;k<2;k++){
          vec2 st = uv*vec2(aspect,1.0)*(6.0+float(k)*5.0) + float(k)*13.7; vec2 id = floor(st), f = fract(st)-0.5;
          float h = hsh(id+float(k)*3.1), life = fract(clock*(0.035+0.02*h) + h*9.0);
          f -= (vec2(hsh(id+1.7), hsh(id+4.3))-0.5)*0.45; f.y += life*0.22;
          float r = (0.07 + 0.09*h)*smoothstep(0.0,0.12,life)*(1.0-smoothstep(0.88,1.0,life));
          float d = length(f*vec2(1.0,0.85)), dm = smoothstep(r, r*0.55, d)*step(h, lens*0.6);
          off += -f*dm*0.09/vec2(aspect,1.0); m = max(m, dm);
        }
        return off;
      }
      vec3 dofGather(vec2 uv, vec3 base, float z){                // soft focus: blurs what is nearer or farther than the focus distance
        float coc = clamp(abs(1.0/focus - 1.0/max(z,0.2))*0.008*dof, 0.0, 0.008);
        if(coc < 0.0006) return base;
        vec3 acc = base; float wsum = 1.0, rot = ign(gl_FragCoord.xy)*6.283;
        for(int i=0;i<20;i++){
          if(float(i) >= dofN) break;
          float k = (float(i)+0.5)/dofN, a = rot + float(i)*2.39996; float r = sqrt(k)*coc;
          vec2 o = vec2(cos(a)/aspect, sin(a))*r, u2 = clamp(uv+o, 0.002, 0.998);
          float z2 = -viewPos(u2).z, c2 = clamp(abs(1.0/focus - 1.0/max(z2,0.2))*0.008*dof, 0.0, 0.008);
          float w = smoothstep(r*0.6, r*1.1, max(c2, coc*0.35));
          acc += texture2D(t, u2).rgb*w; wsum += w;
        }
        return acc/wsum;
      }
      vec3 reflection(vec3 base, float k){             // march the reflected ray across the picture
        vec3 P = viewPos(vUv), R = reflect(normalize(P), up);
        float s = 0.14 + ign(gl_FragCoord.xy)*0.025; vec2 last = vec2(-1.0);
        for(int i=0;i<48;i++){
          vec3 q = P + R*s; vec4 c = proj*vec4(q,1.0); vec2 uv = c.xy/c.w*0.5+0.5;
          if(q.z > -0.15 || uv.x<0.0 || uv.x>1.0 || uv.y<0.0 || uv.y>1.0) break;
          float z = -viewPos(uv).z, over = -q.z - z;
          if(over > 0.05 && over < 0.4 + s*0.3 && texture2D(tDepth,uv).x < 0.99999){
            float a = s/1.115, b = s;                  // home in on the hit so reflections stay crisp
            for(int j=0;j<4;j++){ float m=(a+b)*0.5; vec3 h=P+R*m; vec4 hc=proj*vec4(h,1.0); vec2 huv=hc.xy/hc.w*0.5+0.5; if(-h.z > -viewPos(huv).z){ b=m; uv=huv; } else a=m; }
            return mix(base, texture2D(t,uv).rgb, k);
          }
          last = uv; s *= 1.115;
        }
        if(last.x >= 0.0 && texture2D(tDepth,last).x > 0.99999) return mix(base, texture2D(t,last).rgb, k*0.6);
        return base;
      }
      vec3 sunFlare(vec2 uv){                              // Ultra: glow, ghosts and a halo when the sun is in view (hidden behind leaves and trunks)
        if(sun.x < -0.15 || sun.x > 1.15 || sun.y < -0.15 || sun.y > 1.15) return vec3(0.0);
        float vis = 0.0;
        for(int i=0;i<8;i++){ float a = float(i)*0.7854; vec2 q = sun + vec2(cos(a)/aspect, sin(a))*0.014;
          vis += (q.x>0.0 && q.x<1.0 && q.y>0.0 && q.y<1.0 && texture2D(tDepth,q).x > 0.99999) ? 1.0 : 0.0; }
        vis /= 8.0;
        if(vis < 0.01) return vec3(0.0);
        vec2 v = (uv-0.5)*vec2(aspect,1.0), s = (sun-0.5)*vec2(aspect,1.0);
        float ds = length(v - s);
        vec3 f = col*(exp(-ds*ds*55.0)*0.5 + exp(-ds*5.0)*0.07);
        f += mix(col, vec3(0.7,0.85,1.0), 0.5)*exp(-pow((ds-0.2)*17.0, 2.0))*0.045;                   // halo ring
        for(int i=1;i<=4;i++){ vec2 gp = -s*(float(i)*0.42 - 0.2); float r = 0.022 + 0.015*float(i), d = length(v - gp);
          f += mix(vec3(1.0,0.75,0.45), vec3(0.45,0.7,1.0), float(i)/4.0)*smoothstep(r, r*0.5, d)*0.05/float(i); }
        float edge = 1.0 - smoothstep(0.55, 1.15, length(s));
        return f*vis*(0.35 + 0.65*edge);
      }
      vec3 filmic(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
      void main(){
        float lm = 0.0; vec2 uvL = vUv;
        if(lens > 0.01){ uvL += lensDrops(vUv, lm); }
        vec4 s0 = texture2D(t,uvL);
        if(ultra > 0.5){ vec2 ca = (vUv-0.5)*0.0018; s0.r = texture2D(t, uvL + ca).r; s0.b = texture2D(t, uvL - ca).b; }     // faint colour fringing toward the corners
        vec3 c = s0.rgb;
        if(dof > 0.01) c = dofGather(uvL, c, texture2D(tDepth,vUv).x < 0.99999 ? -viewPos(vUv).z : 400.0);
        if(s0.a > 1.95) c = reflection(c, clamp(s0.a-2.0, 0.0, 0.85));
        if(useAO > 0.5){                                // depth-aware blur of the half-size AO
          float zc = -viewPos(vUv).z, sum = 0.0, wsum = 1e-4;
          for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){
            vec2 a = texture2D(tAO, vUv + (vec2(x,y)-0.5)*aoTexel).rg;
            float w = max(0.0, 1.0 - abs(a.g-zc)/(0.08*zc+0.15)); sum += a.r*w; wsum += w;
          }
          float ao = wsum > 0.01 ? sum/wsum : 1.0;
          if(texture2D(tDepth,vUv).x < 0.99999) c *= mix(1.0, ao, 0.85);
        }
        if(volOn > 0.5){                                // Ultra: fog and light shafts from the half-size volume pass (smoothed 5 taps)
          vec2 vt = vec2(1.0)/vec2(textureSize(tVol,0));
          vec4 vv = texture2D(tVol, vUv)*0.36 + (texture2D(tVol, vUv+vec2(vt.x,0.0)) + texture2D(tVol, vUv-vec2(vt.x,0.0)) + texture2D(tVol, vUv+vec2(0.0,vt.y)) + texture2D(tVol, vUv-vec2(0.0,vt.y)))*0.16;
          c = c*vv.a + vv.rgb;
        }
        if(shaft>0.001){
          vec2 d = (sun-vUv)/shaftN; vec2 p = vUv; float acc=0.0, w=1.0;
          p += d*ign(gl_FragCoord.xy);
          for(int i=0;i<48;i++){ if(float(i) >= shaftN) break; p+=d; vec3 s=texture2D(t,clamp(p,0.001,0.999)).rgb; acc += clamp(dot(s,vec3(0.33))-0.6,0.0,1.5)*w; w*=0.95; }
          c += col*acc*shaft*0.07*(1.0 - 0.35*ultra);
        }
        if(bloomAmt > 0.001){ c += (texture2D(tBloom,vUv).rgb*0.6 + texture2D(tBloom2,vUv).rgb*0.7)*bloomAmt; }
        if(ultra > 0.5 && shaft > 0.001) c += sunFlare(vUv)*shaft;
        c += vec3(0.62,0.7,1.0)*flash*0.16;
        if(lm > 0.0) c = mix(c, c*0.82 + vec3(0.05,0.06,0.07)*lm, lm*0.5);
        c *= 0.95;
        float lum = dot(c,vec3(0.3,0.59,0.11));
        c = mix(vec3(lum), c, (0.93 - night*0.3 - rain*0.18)*sat);
        c *= tint;
        c = max((c-0.18)*contrast+0.18, 0.0);
        c *= mix(vec3(0.95,0.99,1.07), vec3(1.05,1.0,0.94), smoothstep(0.02,0.5,lum));   // cool shade, warm sun
        c = filmic(c);
        c = mix(vec3(0.0075,0.0085,0.0095), vec3(1.0), c);                               // lifted, soft blacks
        c *= 1.0 - dot(vUv-0.5,vUv-0.5)*0.3;
        c = mix(c*12.92, 1.055*pow(c,vec3(1.0/2.4))-0.055, step(0.0031308,c));
        c += (ign(gl_FragCoord.xy+17.0)-0.5)/160.0;
        gl_FragColor = vec4(c,1.0);
      }`);
    // volumetric fog, marched at half size through the sun's shadow map: each step asks "does the sun reach this point?"
    this.volMat = mat({
      ...cam, camWorld: { value: new THREE.Matrix4() }, shMat: { value: new THREE.Matrix4() }, tShadow: { value: null }, shOn: { value: 0 },
      camPos: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Vector3() }, ambCol: { value: new THREE.Vector3() },
      dens: { value: 0.004 }, baseY: { value: 0 }, hScale: { value: 40 }, clock: { value: 0 }, wind: { value: new THREE.Vector2(1, 0) }, maxD: { value: 64 }
    }, `#include <packing>
      ${DEPTH}
      uniform mat4 camWorld, shMat; uniform sampler2D tShadow; uniform vec3 camPos, sunDir, sunCol, ambCol; uniform vec2 wind;
      uniform float shOn, dens, baseY, hScale, clock, maxD;
      float vh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(vh(i),vh(i+vec2(1,0)),f.x), mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x), f.y); }
      float fogAt(vec3 p){                                // thickest low in the valleys, drifting in banks
        float hf = exp(-max(p.y - baseY, 0.0)/hScale);
        vec2 q = p.xz*0.034 + wind*clock*0.35*0.03;
        float n = vn(q)*0.6 + vn(q*2.7+7.0)*0.4;
        return dens*hf*(0.3 + 1.5*n*n);
      }
      float sunVis(vec3 p){                               // 1 = sunlit, 0 = in shadow (leaf gaps let light through)
        if(shOn < 0.5) return 1.0;
        vec4 sc = shMat*vec4(p,1.0); sc.xyz /= sc.w;
        if(sc.z >= 1.0 || sc.z <= 0.0) return 1.0;
        vec2 e = abs(sc.xy-0.5)*2.0;
        float inside = 1.0 - smoothstep(0.8, 1.0, max(e.x,e.y));
        float dep = unpackRGBAToDepth(texture2D(tShadow, sc.xy));
        return mix(1.0, step(sc.z - 0.0035, dep), inside);
      }
      void main(){
        float d = texture2D(tDepth, vUv).x;
        vec4 vp = invProj*vec4(vUv*2.0-1.0, 1.0, 1.0); vec3 rv = normalize(vp.xyz/vp.w);
        float dist = d > 0.99999 ? maxD : min(length(viewPos(vUv)), maxD);
        vec3 wd = normalize(mat3(camWorld)*rv);
        float mu = max(dot(wd, sunDir), 0.0);
        float phase = 0.3 + 2.0*pow(mu, 5.0) + 1.0*pow(mu, 28.0);       // fog glows when you look toward the sun
        const int N = 30;
        float ds = dist/float(N), T = 1.0, jit = ign(gl_FragCoord.xy);
        vec3 L = vec3(0.0);
        for(int i=0;i<N;i++){
          vec3 p = camPos + wd*((float(i)+jit)*ds);
          float den = fogAt(p);
          float tr = exp(-den*ds);
          L += T*(1.0-tr)*(sunCol*phase*sunVis(p) + ambCol);
          T *= tr;
        }
        gl_FragColor = vec4(L, T);
      }`);
    const bw = (src, frag) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() }, thr: { value: 1 } }, vertexShader: VS, fragmentShader: frag });
    this.brightMat = bw(0, `uniform sampler2D t; uniform float thr; varying vec2 vUv; void main(){
      vec3 c = texture2D(t,vUv).rgb; float l = dot(c,vec3(0.3,0.59,0.11));
      gl_FragColor = vec4(thr > 0.5 ? c*(smoothstep(1.0,2.6,l)*0.9 + 0.025) : c, 1.0); }`);
    this.blurMat = bw(0, `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv; void main(){
      vec3 a = texture2D(t,vUv).rgb*0.2270;
      a += (texture2D(t,vUv+dir*1.385).rgb + texture2D(t,vUv-dir*1.385).rgb)*0.3162;
      a += (texture2D(t,vUv+dir*3.231).rgb + texture2D(t,vUv-dir*3.231).rgb)*0.0702;
      gl_FragColor = vec4(a,1.0); }`);
    this.bq = new FullScreenQuad(this.brightMat); this.blq = new FullScreenQuad(this.blurMat);
    this.bl = []; this.bloomOn = false;
    this.quad = new FullScreenQuad(this.mat);
    this.vq = new FullScreenQuad(this.volMat); this.vl = null; this.volOn = false; this.shadow = null;
    this.aoQuad = new FullScreenQuad(this.aoMat);
    this.rt = null; this.ao = null; this.v = new THREE.Vector3();
  }
  setSize(w, h, samples, ao, ultra = false) {
    this.rt?.depthTexture?.dispose(); this.rt?.dispose(); this.ao?.dispose(); this.vl?.dispose();
    this.vl = ultra ? new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { type: THREE.HalfFloatType, depthBuffer: false }) : null;
    const U = this.mat.uniforms; U.ultra.value = ultra ? 1 : 0; U.dofN.value = ultra ? 18 : 12; U.shaftN.value = ultra ? 40 : 28;
    this.aoMat.uniforms.aoN.value = ultra ? 20 : 12; this.aoMat.uniforms.aoR.value = ultra ? 1.0 : 0.85;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h) });
    const as = ultra ? 0.66 : 0.5, hw = Math.max(1, Math.round(w * as)), hh = Math.max(1, Math.round(h * as));   // Ultra: AO at two-thirds size
    this.ao = ao ? new THREE.WebGLRenderTarget(hw, hh, { type: THREE.HalfFloatType, depthBuffer: false }) : null;
    this.bl.forEach((x) => x.dispose());
    const mk = (d) => new THREE.WebGLRenderTarget(Math.max(1, w >> d), Math.max(1, h >> d), { type: THREE.HalfFloatType, depthBuffer: false });
    this.bl = ao ? [mk(2), mk(2), mk(3), mk(3)] : [];                     // glow is skipped on the low setting
    this.mat.uniforms.aspect.value = w / h;
    this.aoMat.uniforms.texel.value.set(1 / hw, 1 / hh);
    this.mat.uniforms.aoTexel.value.set(1 / hw, 1 / hh);
  }
  render(scene, camera, farScene, farCam, night) {
    const r = this.r;
    r.setRenderTarget(this.rt); r.clear();
    r.info.autoReset = false; r.info.reset();
    const shadows = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false;
    r.render(farScene, farCam);
    r.shadowMap.needsUpdate = shadows;
    r.clearDepth();
    r.render(scene, camera);
    const u = this.mat.uniforms;
    this.cam.proj.value.copy(camera.projectionMatrix); this.cam.invProj.value.copy(camera.projectionMatrixInverse);
    this.cam.tDepth.value = this.rt.depthTexture;
    u.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    if (this.ao) { r.setRenderTarget(this.ao); this.aoQuad.render(r); u.tAO.value = this.ao.texture; }
    if (this.vl && this.volOn) {
      const V = this.volMat.uniforms, sh = this.shadow, tex = sh?.map?.texture;
      V.camWorld.value.copy(camera.matrixWorld); V.camPos.value.setFromMatrixPosition(camera.matrixWorld);
      V.shOn.value = tex ? 1 : 0; if (tex) { V.tShadow.value = tex; V.shMat.value.copy(sh.matrix); }
      r.setRenderTarget(this.vl); this.vq.render(r); u.tVol.value = this.vl.texture; u.volOn.value = 1;
    } else u.volOn.value = 0;
    u.useAO.value = this.ao ? 1 : 0;
    this.v.copy(ATM.uSunDir.value).multiplyScalar(1000).add(camera.position).project(camera);
    const ahead = -ATM.uSunDir.value.dot(this.v.clone().set(0, 0, 1).applyQuaternion(camera.quaternion));
    u.sun.value.set(this.v.x * 0.5 + 0.5, this.v.y * 0.5 + 0.5);
    u.shaft.value = ahead > 0.2 ? Math.min(1, (ahead - 0.2) * 1.6) * (1 - night) * (1 - ATM.uRain.value) : 0;
    u.col.value.copy(ATM.uSunCol.value); u.night.value = night; u.rain.value = ATM.uRain.value; u.t.value = this.rt.texture;
    if (this.bl.length && u.bloomAmt.value > 0.001) {                     // bright things glow: threshold, then blur at 1/4 and 1/8 size
      const [a, b, c2, d2] = this.bl, blur = (src, dst, x, y, w, h) => { this.blurMat.uniforms.t.value = src.texture; this.blurMat.uniforms.dir.value.set(x / w, y / h); r.setRenderTarget(dst); this.blq.render(r); };
      this.brightMat.uniforms.thr.value = 1; this.brightMat.uniforms.t.value = this.rt.texture; r.setRenderTarget(a); this.bq.render(r);
      blur(a, b, 1, 0, a.width, a.height); blur(b, a, 0, 1, a.width, a.height);
      this.brightMat.uniforms.thr.value = 0; this.brightMat.uniforms.t.value = a.texture; r.setRenderTarget(c2); this.bq.render(r);   // second, wider glow from the first
      blur(c2, d2, 1.6, 0, c2.width, c2.height); blur(d2, c2, 0, 1.6, c2.width, c2.height);
      u.tBloom.value = a.texture; u.tBloom2.value = c2.texture;
    } else u.bloomAmt.value = 0;
    r.setRenderTarget(null);
    this.quad.render(r);
  }
}
