// Far scene, then near scene, into one HDR buffer. Then: contact shading (ambient occlusion),
// puddle reflections, sun shafts, filmic tone mapping and grading.
// Ultra adds: volumetric fog marched through the sun's real shadow map (light shafts between the trees), a wider AO, smoother soft focus,
// a sun flare and a trace of lens colour fringing.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ATM } from './sky.js';
import { RIP, RIP_GLSL } from './waves.js';
import { FAST } from './fast.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
const DEPTH = `uniform sampler2D tDepth; uniform mat4 proj, invProj; varying vec2 vUv;
  ${FAST.post ? `float viewZ(vec2 uv){ return -proj[3][2]/(texture2D(tDepth,uv).x*2.0-1.0 + proj[2][2]); }        // the same place as below, worked out directly instead of with a whole matrix
  vec3 viewPos(vec2 uv){ float z = viewZ(uv); return vec3(-z*(uv*2.0-1.0 + vec2(proj[2][0],proj[2][1]))/vec2(proj[0][0],proj[1][1]), z); }` : `vec3 viewPos(vec2 uv){ float d = texture2D(tDepth,uv).x; vec4 p = invProj*vec4(uv*2.0-1.0, d*2.0-1.0, 1.0); return p.xyz/p.w; }
  float viewZ(vec2 uv){ return viewPos(uv).z; }`}
  float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }`;
// one broken pixel (not a number) must never reach a blur: it would spread into a black square
const SANE = 'vec3 sane(vec3 c){ return any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : clamp(c, 0.0, 500.0); }';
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
      ...RIP, ax: { value: new THREE.Vector3() }, az: { value: new THREE.Vector3() }, camXZ: { value: new THREE.Vector2() }, up: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector2() }, shaft: { value: 0 }, col: { value: new THREE.Color() }, night: { value: 0 }, rain: { value: 0 },
      tBloom: { value: null }, tBloom2: { value: null }, bloomAmt: { value: 0 }, flash: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1 }, contrast: { value: 1 },
      dof: { value: 0 }, focus: { value: 5 }, lens: { value: 0 }, clock: { value: 0 }, aspect: { value: 1 },
      ultra: { value: 0 }, expo: { value: 1.4 }, sharp: { value: 0.22 }, tShaft: { value: null }, px: { value: new THREE.Vector2() }, tVol: { value: null }, volOn: { value: 0 }, dofN: { value: 12 }, shaftN: { value: 28 }
    }, `${DEPTH}
      uniform sampler2D t, tAO, tBloom, tBloom2, tVol, tShaft; uniform vec2 px; uniform float expo, sharp, useAO, shaft, night, rain, bloomAmt, flash, sat, contrast, dof, focus, lens, clock, aspect, ultra, volOn, dofN, shaftN; uniform vec2 sun, aoTexel; uniform vec3 col, up, tint, ax, az; uniform vec2 camXZ;
      ${RIP_GLSL}
      ${SANE}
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
          float z2 = -viewZ(u2), c2 = clamp(abs(1.0/focus - 1.0/max(z2,0.2))*0.008*dof, 0.0, 0.008);
          float w = smoothstep(r*0.6, r*1.1, max(c2, coc*0.35));
          acc += sane(texture2D(t, u2).rgb)*w; wsum += w;
        }
        return acc/wsum;
      }
      vec3 reflection(vec3 base, float k){             // march the reflected ray across the picture
        vec3 P = viewPos(vUv), nn = up; { vec2 ru; float rk = ripIn(vec2(dot(P,ax),dot(P,az))+camXZ, ru); if (rk > 0.0) { vec2 s2 = ripAt(ru).xy*rk*1.5; nn = normalize(up + ax*s2.x + az*s2.y); } }      // waves bend the mirror image
        vec3 R = reflect(normalize(P), nn);
        float s = 0.14 + ign(gl_FragCoord.xy)*0.025; vec2 last = vec2(-1.0);
        for(int i=0;i<48;i++){
          vec3 q = P + R*s; vec4 c = proj*vec4(q,1.0); vec2 uv = c.xy/c.w*0.5+0.5;
          if(q.z > -0.15 || uv.x<0.0 || uv.x>1.0 || uv.y<0.0 || uv.y>1.0) break;
          float z = -viewZ(uv), over = -q.z - z;
          if(over > 0.05 && over < 0.4 + s*0.3 && texture2D(tDepth,uv).x < 0.99999){
            float a = s/1.155, b = s;                  // home in on the hit so reflections stay crisp
            for(int j=0;j<4;j++){ float m=(a+b)*0.5; vec3 h=P+R*m; vec4 hc=proj*vec4(h,1.0); vec2 huv=hc.xy/hc.w*0.5+0.5; if(-h.z > -viewZ(huv)){ b=m; uv=huv; } else a=m; }
            return mix(base, texture2D(t,uv).rgb, k*smoothstep(0.0,0.07,uv.x)*smoothstep(1.0,0.93,uv.x)*smoothstep(1.0,0.95,uv.y));      // fades out toward the edges of the picture, where the mirror image runs out
          }
          last = uv; s *= 1.155;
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
        f += mix(col, vec3(0.7,0.85,1.0), 0.5)*exp(-(ds-0.2)*(ds-0.2)*289.0)*0.045;                   // halo ring
        for(int i=1;i<=4;i++){ vec2 gp = -s*(float(i)*0.42 - 0.2); float r = 0.022 + 0.015*float(i), d = length(v - gp);
          f += mix(vec3(1.0,0.75,0.45), vec3(0.45,0.7,1.0), float(i)/4.0)*smoothstep(r, r*0.5, d)*0.05/float(i); }
        float edge = 1.0 - smoothstep(0.55, 1.15, length(s));
        return f*vis*(0.35 + 0.65*edge);
      }
      // AgX film curve (Troy Sobotka): bright greens and sunsets roll off to white like film instead of turning neon
      vec3 film(vec3 c, float punch, float sa){
        c = mat3(0.842479062253094,0.0423282422610123,0.0423756549057051, 0.0784335999999992,0.878468636469772,0.0784336, 0.0792237451477643,0.0791661274605434,0.879142973793104)*c;
        vec3 x = (clamp(log2(max(c,vec3(1e-6))), -12.47393, 4.026069) + 12.47393)/16.5, x2 = x*x, x4 = x2*x2;
        x = 15.5*x4*x2 - 40.14*x4*x + 31.96*x4 - 6.868*x2*x + 0.4298*x2 + 0.1191*x - 0.00232;
        x = pow(max(x,0.0), vec3(punch)); float l = dot(x, vec3(0.2126,0.7152,0.0722)); x = l + sa*(x-l);
        return clamp(mat3(1.19687900512017,-0.0528968517574562,-0.0529716355144438, -0.0980208811401368,1.15190312990417,-0.0980434501171241, -0.0990297440797205,-0.0989611768448433,1.15107367264116)*x, 0.0, 1.0);
      }
      void main(){
        float lm = 0.0; vec2 uvL = vUv;
        if(lens > 0.01){ uvL += lensDrops(vUv, lm); }
        vec4 s0 = texture2D(t,uvL);
        if(ultra > 0.5){ vec2 ca = (vUv-0.5)*0.0018; s0.r = texture2D(t, uvL + ca).r; s0.b = texture2D(t, uvL - ca).b; }     // faint colour fringing toward the corners
        vec3 c = sane(s0.rgb);
        if(sharp > 0.0){                                 // crisp detail back after smoothing, held in check around bright edges
          vec3 a = sane(texture2D(t, uvL+vec2(px.x,0.0)).rgb), b = sane(texture2D(t, uvL-vec2(px.x,0.0)).rgb), e = sane(texture2D(t, uvL+vec2(0.0,px.y)).rgb), f = sane(texture2D(t, uvL-vec2(0.0,px.y)).rgb);
          vec3 mn = min(c,min(min(a,b),min(e,f))), mx = max(c,max(max(a,b),max(e,f))); c = clamp(c + (c - (a+b+e+f)*0.25)*sharp*1.6, mn*0.85, mx*1.08); }
        if(dof > 0.01) c = dofGather(uvL, c, texture2D(tDepth,vUv).x < 0.99999 ? -viewZ(vUv) : 400.0);
        if(s0.a > 1.95) c = reflection(c, clamp(s0.a-2.0, 0.0, 0.85));
        if(useAO > 0.5){                                // depth-aware blur of the half-size AO
          float zc = -viewZ(vUv), sum = 0.0, wsum = 1e-4;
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
        if(shaft>0.001) c += texture2D(tShaft,vUv).rgb*(1.0 - 0.35*ultra);
        if(bloomAmt > 0.001){ c += (texture2D(tBloom,vUv).rgb*0.6 + texture2D(tBloom2,vUv).rgb*0.7)*bloomAmt; }
        if(ultra > 0.5 && shaft > 0.001) c += sunFlare(vUv)*shaft;
        c += vec3(0.62,0.7,1.0)*flash*0.16;
        if(lm > 0.0) c = mix(c, c*0.82 + vec3(0.05,0.06,0.07)*lm, lm*0.5);
        c = sane(c)*expo*tint;
        float lum = dot(c,vec3(0.3,0.59,0.11));
        c *= mix(vec3(0.98,0.99,1.03), vec3(1.05,1.0,0.93), smoothstep(0.03,0.6,lum));   // cool shade, warm sun
        c = film(c, 1.0 + (contrast-1.0)*1.2 + 0.32 - 0.24*night, (1.26 - night*0.35 - rain*0.24)*sat);
        c *= 1.0 - dot(vUv-0.5,vUv-0.5)*0.34;
        c += (ign(gl_FragCoord.xy+17.0)-0.5)/160.0;
        gl_FragColor = vec4(c,1.0);
      }`);

    // volumetric fog, marched at half size through the sun's shadow map: each step asks "does the sun reach this point?"
    this.volMat = mat({
      ...cam, camWorld: { value: new THREE.Matrix4() }, shMat: { value: new THREE.Matrix4() }, tShadow: { value: null }, shOn: { value: 0 },
      camPos: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Vector3() }, ambCol: { value: new THREE.Vector3() },
      tNoise: ATM.tNoise, dens: { value: 0.004 }, baseY: { value: 0 }, hScale: { value: 40 }, clock: { value: 0 }, wind: { value: new THREE.Vector2(1, 0) }, maxD: { value: 64 }
    }, `#include <packing>
      ${DEPTH}
      uniform mat4 camWorld, shMat; uniform sampler2D tShadow; uniform vec3 camPos, sunDir, sunCol, ambCol; uniform vec2 wind;
      uniform float shOn, dens, baseY, hScale, clock, maxD;
      uniform sampler2D tNoise; float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return textureLod(tNoise,(i+f+0.5)/256.0,0.0).r; }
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
    this.brightMat = bw(0, `uniform sampler2D t; uniform float thr; varying vec2 vUv; ${SANE} void main(){
      vec3 c = sane(texture2D(t,vUv).rgb); float l = dot(c,vec3(0.3,0.59,0.11));
      gl_FragColor = vec4(thr > 0.5 ? c*(smoothstep(1.0,2.6,l)*0.9 + 0.025) : c, 1.0); }`);
    this.blurMat = bw(0, `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv; void main(){
      vec3 a = texture2D(t,vUv).rgb*0.2270;
      a += (texture2D(t,vUv+dir*1.385).rgb + texture2D(t,vUv-dir*1.385).rgb)*0.3162;
      a += (texture2D(t,vUv+dir*3.231).rgb + texture2D(t,vUv-dir*3.231).rgb)*0.0702;
      gl_FragColor = vec4(a,1.0); }`);
    // sun shafts, gathered at quarter size: the picture's bright parts smeared away from the sun
    this.shaftMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, tDepth: { value: null }, sun: { value: new THREE.Vector2() }, col: { value: new THREE.Color() }, k: { value: 0 }, n: { value: 24 } }, vertexShader: VS, fragmentShader: `uniform sampler2D t, tDepth; uniform vec2 sun; uniform vec3 col; uniform float k, n; varying vec2 vUv; ${SANE} void main(){
      vec2 d = (sun-vUv)/n, p = vUv + d*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))); float acc = 0.0, w = 1.0;
      for(int i=0;i<40;i++){ if(float(i) >= n) break; p += d; vec2 q = clamp(p,0.001,0.999); acc += clamp(dot(sane(texture2D(t,q).rgb),vec3(0.33))-0.6,0.0,1.5)*step(0.9999,texture2D(tDepth,q).x)*w; w *= 0.955; }
      gl_FragColor = vec4(col*acc*k*0.055*28.0/n, 1.0); }` });
    this.sq = new FullScreenQuad(this.shaftMat); this.sh = [];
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
    const U = this.mat.uniforms; U.ultra.value = ultra ? 1 : 0; U.dofN.value = ultra ? 18 : 12; 
    this.aoMat.uniforms.aoN.value = ultra ? 20 : 12; this.aoMat.uniforms.aoR.value = ultra ? 1.0 : 0.85;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h), stencilBuffer: FAST.order, resolveStencilBuffer: false }); if (FAST.order) { this.rt.depthTexture.format = THREE.DepthStencilFormat; this.rt.depthTexture.type = THREE.UnsignedInt248Type; }
    const as = ultra ? 0.66 : 0.5, hw = Math.max(1, Math.round(w * as)), hh = Math.max(1, Math.round(h * as));   // Ultra: AO at two-thirds size
    this.ao = ao ? new THREE.WebGLRenderTarget(hw, hh, { type: THREE.HalfFloatType, depthBuffer: false }) : null;
    this.bl.forEach((x) => x.dispose()); this.sh.forEach((x) => x.dispose()); this.mat.uniforms.px.value.set(1 / w, 1 / h); this.shaftMat.uniforms.n.value = ultra ? 40 : ao ? 24 : 14;
    const mk = (d) => new THREE.WebGLRenderTarget(Math.max(1, w >> d), Math.max(1, h >> d), { type: THREE.HalfFloatType, depthBuffer: false });
    this.bl = ao ? [mk(2), mk(2), mk(3), mk(3)] : [];                     // glow is skipped on the low setting
    this.sh = [mk(2), mk(2)]; this.mat.uniforms.aspect.value = w / h;
    this.aoMat.uniforms.texel.value.set(1 / hw, 1 / hh);
    this.mat.uniforms.aoTexel.value.set(1 / hw, 1 / hh);
  }
  render(scene, camera, farScene, farCam, night) {
    const r = this.r; this.before?.(camera);
    r.info.autoReset = false; r.info.reset();
    if (FAST.order) {
      const rt = this.rt, n = rt.samples; scene.updateMatrixWorld(); this.shade?.draw(camera); const shadows = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false;
      r.setRenderTarget(rt); r.clear(); rt.samples = 0; r.render(farScene, farCam); rt.samples = n;      // samples 0: do not smooth the edges yet, the near things are still to come (three.js did it twice)
      r.shadowMap.needsUpdate = shadows; r.clearDepth(); scene.matrixWorldAutoUpdate = false; r.render(scene, camera); scene.matrixWorldAutoUpdate = true;
      if (n) { const gl = r.getContext(), fb = r.properties.get(rt).__webglMultisampledFramebuffer; if (fb) { r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_STENCIL_ATTACHMENT]); } }      // the big edge-smoothing buffers are done with: tell the graphics chip not to save them
    } else {
    r.setRenderTarget(this.rt); r.clear();
    const shadows = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false;
    r.render(farScene, farCam);
    r.shadowMap.needsUpdate = shadows;
    r.clearDepth();
    r.render(scene, camera);
    }
    const u = this.mat.uniforms;
    this.cam.proj.value.copy(camera.projectionMatrix); this.cam.invProj.value.copy(camera.projectionMatrixInverse);
    this.cam.tDepth.value = this.rt.depthTexture;
    u.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); u.ax.value.set(1, 0, 0).transformDirection(camera.matrixWorldInverse); u.az.value.set(0, 0, 1).transformDirection(camera.matrixWorldInverse); u.camXZ.value.set(camera.matrixWorld.elements[12], camera.matrixWorld.elements[14]);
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
    if (u.shaft.value > 0.001) {
      const S = this.shaftMat.uniforms, [a, b] = this.sh; S.t.value = this.rt.texture; S.tDepth.value = this.rt.depthTexture; S.sun.value.copy(u.sun.value); S.col.value.copy(u.col.value); S.k.value = u.shaft.value; r.setRenderTarget(a); this.sq.render(r);
      const B = this.blurMat.uniforms; B.t.value = a.texture; B.dir.value.set(1 / a.width, 1 / a.height); r.setRenderTarget(b); this.blq.render(r); u.tShaft.value = b.texture;
    }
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
