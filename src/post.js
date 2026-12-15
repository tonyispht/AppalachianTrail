// Far scene, then near scene, into one HDR buffer. Then: contact shading (ambient occlusion),
// puddle reflections, sun shafts, filmic tone mapping and grading.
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
    this.aoMat = mat({ ...cam, texel: { value: new THREE.Vector2() } }, `${DEPTH}
      uniform vec2 texel;
      void main(){
        float d = texture2D(tDepth,vUv).x;
        if(d > 0.99999){ gl_FragColor = vec4(1.0); return; }
        vec3 P = viewPos(vUv);
        vec3 ax = viewPos(vUv+vec2(texel.x,0.0))-P, bx = P-viewPos(vUv-vec2(texel.x,0.0));
        vec3 ay = viewPos(vUv+vec2(0.0,texel.y))-P, by = P-viewPos(vUv-vec2(0.0,texel.y));
        vec3 N = normalize(cross(abs(ax.z)<abs(bx.z)?ax:bx, abs(ay.z)<abs(by.z)?ay:by));
        float R = 0.85, rot = ign(gl_FragCoord.xy)*6.283, occ = 0.0;
        vec2 rad = vec2(proj[0][0], proj[1][1]) * R*0.5 / max(-P.z, 0.6);
        for(int i=0;i<12;i++){
          float k = (float(i)+0.5)/12.0, a = rot + float(i)*2.39996;
          vec3 v = viewPos(vUv + vec2(cos(a),sin(a))*rad*sqrt(k)) - P;
          float l = length(v);
          occ += max(dot(N,v/max(l,1e-4)) - 0.06, 0.0) * (1.0 - smoothstep(R*0.6, R*1.8, l));
        }
        float ao = clamp(1.0 - occ/12.0*2.4, 0.0, 1.0);
        gl_FragColor = vec4(mix(ao, 1.0, smoothstep(30.0, 70.0, -P.z)), -P.z, 0.0, 1.0);
      }`);
    this.mat = mat({
      ...cam, t: { value: null }, tAO: { value: null }, useAO: { value: 0 }, aoTexel: { value: new THREE.Vector2() },
      up: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector2() }, shaft: { value: 0 }, col: { value: new THREE.Color() }, night: { value: 0 }, rain: { value: 0 },
      tBloom: { value: null }, tBloom2: { value: null }, bloomAmt: { value: 0 }, flash: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1 }, contrast: { value: 1 },
      dof: { value: 0 }, focus: { value: 5 }, lens: { value: 0 }, clock: { value: 0 }, aspect: { value: 1 }
    }, `${DEPTH}
      uniform sampler2D t, tAO, tBloom, tBloom2; uniform float useAO, shaft, night, rain, bloomAmt, flash, sat, contrast, dof, focus, lens, clock, aspect; uniform vec2 sun, aoTexel; uniform vec3 col, up, tint;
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
        for(int i=0;i<12;i++){
          float k = (float(i)+0.5)/12.0, a = rot + float(i)*2.39996; float r = sqrt(k)*coc;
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
      vec3 filmic(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
      void main(){
        float lm = 0.0; vec2 uvL = vUv;
        if(lens > 0.01){ uvL += lensDrops(vUv, lm); }
        vec4 s0 = texture2D(t,uvL); vec3 c = s0.rgb;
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
        if(shaft>0.001){
          vec2 d = (sun-vUv)/30.0; vec2 p = vUv; float acc=0.0, w=1.0;
          p += d*ign(gl_FragCoord.xy);
          for(int i=0;i<28;i++){ p+=d; vec3 s=texture2D(t,clamp(p,0.001,0.999)).rgb; acc += clamp(dot(s,vec3(0.33))-0.6,0.0,1.5)*w; w*=0.95; }
          c += col*acc*shaft*0.07;
        }
        if(bloomAmt > 0.001){ c += (texture2D(tBloom,vUv).rgb*0.6 + texture2D(tBloom2,vUv).rgb*0.7)*bloomAmt; }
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
    this.aoQuad = new FullScreenQuad(this.aoMat);
    this.rt = null; this.ao = null; this.v = new THREE.Vector3();
  }
  setSize(w, h, samples, ao) {
    this.rt?.depthTexture?.dispose(); this.rt?.dispose(); this.ao?.dispose();
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h) });
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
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
