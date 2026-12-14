// Far scene, then near scene, into one HDR buffer; then sun shafts, tone mapping and grading.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ATM } from './sky.js';

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { t: { value: null }, sun: { value: new THREE.Vector2() }, shaft: { value: 0 }, col: { value: new THREE.Color() }, night: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
      fragmentShader: `uniform sampler2D t; uniform vec2 sun; uniform float shaft, night; uniform vec3 col; varying vec2 vUv;
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
        void main(){
          vec3 c = texture2D(t,vUv).rgb;
          if(shaft>0.001){
            vec2 d = (sun-vUv)/22.0; vec2 p = vUv; float acc=0.0, w=1.0;
            float j = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
            p += d*j;
            for(int i=0;i<20;i++){ p+=d; vec3 s=texture2D(t,clamp(p,0.001,0.999)).rgb; acc += clamp(dot(s,vec3(0.33))-0.75,0.0,1.5)*w; w*=0.93; }
            c += col*acc*shaft*0.055;
          }
          c = aces(c*0.92);
          float l = dot(c,vec3(0.3,0.59,0.11));
          c = mix(vec3(l), c, 1.12 - night*0.35);
          c *= 1.0 - dot(vUv-0.5,vUv-0.5)*0.34;
          c = mix(c*12.92, 1.055*pow(c,vec3(1.0/2.4))-0.055, step(0.0031308,c));
          gl_FragColor = vec4(c,1.0);
        }`
    });
    this.quad = new FullScreenQuad(this.mat);
    this.rt = null; this.v = new THREE.Vector3();
  }
  setSize(w, h, samples) {
    this.rt?.dispose();
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples });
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
    this.v.copy(ATM.uSunDir.value).multiplyScalar(1000).add(camera.position).project(camera);
    const ahead = -ATM.uSunDir.value.dot(this.v.clone().set(0, 0, 1).applyQuaternion(camera.quaternion));
    u.sun.value.set(this.v.x * 0.5 + 0.5, this.v.y * 0.5 + 0.5);
    u.shaft.value = ahead > 0.2 ? Math.min(1, (ahead - 0.2) * 1.6) * (1 - night) : 0;
    u.col.value.copy(ATM.uSunCol.value); u.night.value = night; u.t.value = this.rt.texture;
    r.setRenderTarget(null);
    this.quad.render(r);
  }
}
