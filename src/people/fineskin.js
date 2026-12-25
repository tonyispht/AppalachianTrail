// The skin and eyes of the owner's Born To Live character game, painted by the same shaders: blood under the skin, pores, stubble and shaved hair dot by dot,
// lips, age and folds, laid into two pictures when a hiker is built (nothing is added per frame). Used close up, for hikers that carry `look.sk`.
import * as THREE from 'three';
import { atmo } from '../sky.js';
import { file } from '../util.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MEAN = {"f0": [0.6963, 0.441, 0.3055], "m0": [0.7693, 0.4306, 0.2723], "fo": [0.687, 0.443, 0.3166], "mo": [0.7819, 0.4603, 0.272]};
export const NOISE = `
float bt_h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 bt_h22(vec2 p){ float n=bt_h21(p); return vec2(n,bt_h21(p+n+17.17)); }
float bt_vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(bt_h21(i),bt_h21(i+vec2(1,0)),f.x),mix(bt_h21(i+vec2(0,1)),bt_h21(i+vec2(1,1)),f.x),f.y); }
float bt_fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*bt_vn(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 bt_voro(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=bt_h22(i+g); float d=length(g+o*.8+.1-f); if(d<a){b=a;a=d;id=bt_h21(i+g+3.3);} else if(d<b) b=d; } return vec3(a,b,id); }
`;
const COMMON = `vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
    float gate(float x,float a){ return smoothstep(a-.02,a+.02,x); }
    vec4 face(){ vec2 p=(vUv-vec2(.75,.37598))/.25; if(p.x<0.||p.y<0.||p.x>1.||p.y>1.) return vec4(0); return vec4(texture2D(t_mFace,p).rgb,1.); }
    vec3 base(vec2 uv,float lod){ vec3 y=mix(lin(texture2D(t_f0,uv,lod).rgb)/u_f0,lin(texture2D(t_m0,uv,lod).rgb)/u_m0,gender), o=mix(lin(texture2D(t_fo,uv,lod).rgb)/u_fo,lin(texture2D(t_mo,uv,lod).rgb)/u_mo,gender); return mix(y,o,age); }
    vec2 fc(){ return vec2((vUv.y-.517)/.075,(vUv.x-.859)/.075); } // face space: x across, y down
    float isHead(){ return step(.5,texture2D(t_mIsl,vUv,-4.).r); }
    float hairDots(vec2 uv,float f,float len){ vec2 p=uv*f; p.y*=len; p+=bt_vn(uv*90.)*1.5; vec3 v=bt_voro(p); return smoothstep(.42,.12,v.x)*(.55+.45*v.z); }
    float beardMask(){ float m=texture2D(t_mHair,vUv).g*isHead(); vec2 p=fc(); m*=1.-texture2D(t_mFace,(vUv-vec2(.75,.37598))/.25).r*face().a; m*=smoothstep(1.05-stubbleCover,1.45-stubbleCover*1.15,length(vec2(0.,p.y-.1))+.35*(1.-smoothstep(.3,1.3,abs(p.x)))+.15); return clamp(m,0.,1.); }
    float tattoo(){ float t=0.; vec4 k=texture2D(t_mTat,vUv); vec2 p;
      if(tatType<.5) return 0.; else if(tatType<1.5) t=smoothstep(.1,.42,k.r); else if(tatType<2.5) t=k.g*(1.-step(.995,vUv.x)); else if(tatType<3.5) t=k.b; else if(tatType<4.5) t=texture2D(t_mTat2,vUv).r;
      else { p=vUv*46.; vec2 i=floor(p),f=fract(p); if(bt_h21(i)>.5) f.x=1.-f.x; float d=min(abs(length(f)-.5),abs(length(f-1.)-.5)); t=smoothstep(.07,.03,d)*step(.35,bt_vn(vUv*9.+3.)); vec3 v=bt_voro(p*.5); t=max(t,smoothstep(.12,.06,v.x)*step(.7,v.z)); }
      return t; }
    // forehead furrows and crow's feet
    float crease(vec2 uv){ vec2 p=vec2((uv.y-.517)/.075,(uv.x-.859)/.075); float s=0.,x=abs(p.x); for(int i=0;i<3;i++){ float k=float(i), y=-.8-.155*k+.055*cos(p.x*2.1+k*1.7)+.07*(bt_vn(vec2(p.x*2.3+k*9.,k))-.5)-.05*x; float a=smoothstep(1.02-.1*k,.55-.08*k,x)*mix(.35,1.,smoothstep(.25,.6,bt_vn(vec2(p.x*2.6+k*5.,3.+k)))); s+=1.35*a*exp(-(p.y-y)*(p.y-y)/(.02*.02)); }
      vec2 q=vec2(x-1.0,p.y+.42); for(int i=0;i<3;i++){ float k=float(i)-1.; float y=k*(.07+q.x*.42)+.02*sin(q.x*9.+k); s+=.75*exp(-(q.y-y)*(q.y-y)/(.018*.018))*smoothstep(.0,.08,q.x)*smoothstep(.42,.12,q.x); } return s; }
    float paint(){ vec2 p=fc(); float n=(bt_fbm(vUv*vec2(160.,60.))-.5)*.28, h=isHead(), e=.05;
      if(paintType<.5) return 0.; float x=abs(p.x);
      if(paintType<1.5) return h*smoothstep(.27,.2,abs(p.y+.44)+n*.5)*smoothstep(1.5,1.2,x+n);
      if(paintType<2.5){ float a=smoothstep(.075,.045,abs(p.y-.02-x*.12)+n*.2), b=smoothstep(.075,.045,abs(p.y-.24-x*.12)+n*.2); return h*max(a,b)*smoothstep(.34,.4,x+n*.3)*smoothstep(1.25,1.1,x+n*.4); }
      if(paintType<3.5) return h*smoothstep(e,-e,p.x+n*.15)*smoothstep(-2.2,-1.6,p.y+n)*smoothstep(1.75,1.5,p.y);
      if(paintType<4.5) return h*smoothstep(.1,.07,x+n*.12)*smoothstep(-2.,-1.5,p.y+n)*smoothstep(1.6,1.4,p.y);
      if(paintType<5.5) return h*smoothstep(.085*(1.25-p.y*.7),.05*(1.25-p.y*.7),abs(x-.5)+n*.1)*smoothstep(-.4,-.3,p.y)*smoothstep(1.25,.7,p.y+n);
      if(paintType<6.5){ float s=smoothstep(.34,.28,length(vec2((x-.52)*.9,p.y+.42))+n*.2); s=max(s,smoothstep(.12,.08,length(vec2(x*1.4,p.y-.12)))); float m=smoothstep(.055,.03,abs(fract(p.x*5.+.5)-.5)*.2)*smoothstep(.2,.14,abs(p.y-.68)); m=max(m,smoothstep(.035,.02,abs(p.y-.68))*smoothstep(1.,.8,x)); return h*max(s,m); }
      return h*smoothstep(-2.4,-1.8,p.y+n)*smoothstep(2.,1.6,p.y)*smoothstep(1.75,1.4,x+n*.4); }
    float scaleH(out float id){ vec2 p=vUv*vec2(92.,92.); vec3 v=bt_voro(p); id=v.z; return smoothstep(0.,.32,v.y-v.x); }
    `;
const PAINT = `void main(){
      vec3 b=base(vUv,0.), bl=base(vUv,5.); vec4 F=face(); vec3 H=texture2D(t_mHair,vUv).rgb; vec2 p=fc(); float hd=isHead();
      float inMouth=texture2D(t_mIsl,vUv,-4.).g;
      vec3 lf=base(vUv,8.); b*=pow(max(lf,.05),vec3(-.85)); vec2 ep=(vUv-vec2(.75,.37598))/.25; vec3 em=texture2D(t_mFace,clamp(ep,0.,1.),5.2).rgb*F.a; float el=clamp((em.g+em.b)*4.5,0.,1.); b=mix(b,vec3(dot(b,vec3(.4,.45,.15))),el*.8); vec3 d=pow(max(b,.02),vec3(contrast)); vec3 c=tone*d;
      float lum=dot(tone,vec3(.3,.59,.11));
      c*=mix(vec3(1.),vec3(1.1,1.,.8),max(warmth,0.))*mix(vec3(1.),vec3(1.02,.95,1.16),max(-warmth,0.));
      c*=mix(vec3(1.),vec3(.78,.62,.5),tan*(.75+.25*bt_fbm(vUv*9.)));
      // flush: cheeks, nose tip, ears, knuckles, knees follow blood supply in the photo source
      float fl=clamp((bl.r/(bl.g+.001)-1.02)*2.2,0.,1.)*mix(.55,1.,hd)+H.r*.8*hd+smoothstep(.3,.05,length(p-vec2(0.,.1)))*.7*hd;
      c=mix(c,c*vec3(1.12,.72,.68),clamp(fl*redness*(1.-el),0.,1.)*(.8+.4*bt_fbm(vUv*70.)));
      c*=1.+(bt_fbm(vUv*55.)-.47)*.13*vec3(.8,1.1,1.2)*contrast; c*=1.+(bt_fbm(vUv*230.)-.47)*.2*vec3(.75,1.,1.05)*contrast;               // blotchy melanin variation
      c=mix(c,c*vec3(.66,.5,.56),eyeDark*smoothstep(.42,.12,length(vec2((abs(p.x)-.5)*.85,(p.y+.33)*1.35)))*hd);
      if(vitiligo>.001){ float v=smoothstep(.62-vitiligo*.3,.64-vitiligo*.3,bt_fbm(vUv*8.+3.)+.25*(bt_fbm(vUv*40.)-.5)); c=mix(c,vec3(.83,.62,.53)*d,v); }
      if(freckles>.001){ vec3 v=bt_voro(vUv*mix(420.,190.,freckleSize)); vec3 v2=bt_voro(vUv*mix(260.,130.,freckleSize)+9.);
        float r=max(smoothstep(.34*v.z,.12*v.z,v.x),smoothstep(.3*v2.z,.1*v2.z,v2.x)*.8), m=hd*smoothstep(1.7,.25,length(p*vec2(.85,1.)-vec2(0.,-.1)))+.55*(1.-hd)*smoothstep(.32,.02,vUv.y)*step(vUv.x,.77); r*=smoothstep(.25,.6,bt_fbm(vUv*30.)+freckles*.4); c=mix(c,c*freckleC,clamp(r*m*freckles*1.3,0.,.85)); }
      if(moles>.001){ vec3 v=bt_voro(vUv*38.+5.7); float r=smoothstep(.055,.035,v.x)*step(1.-moles*.45,v.z); c=mix(c,c*vec3(.3,.2,.17),r*.9); }
      if(veins>.001){ float n=abs(bt_fbm(vUv*13.+vec2(bt_fbm(vUv*7.)*2.))-.48); c=mix(c,c*vec3(.55,.68,.95),smoothstep(.022,.004,n)*veins*(1.-hd*.6)); }
      if(scales>.001){ float id,s=scaleH(id); c*=mix(1.,mix(.42,1.08+id*.25,s),scales); }
      float rough=.66+(bt_fbm(vUv*140.)-.5)*.12; rough-=.07*hd*smoothstep(.55,.0,abs(p.x))*smoothstep(1.2,-.3,p.y); rough=mix(rough,rough+.08,age);
      // shaved hair
      float bm=beardMask(); float sd=hairDots(vUv,760.,.62); c=mix(c,mix(c,stubbleC,.36),bm*stubble*.95); c=mix(c,stubbleC*.7,sd*bm*clamp(stubble*1.25,0.,1.)*.85);
      float sc=H.b*hd; c=mix(c,mix(c,scalpC,.45+.55*max(0.,scalp-1.)),sc*min(scalp,1.)); c=mix(c,scalpC*.7,hairDots(vUv+.37,820.,.6)*sc*min(scalp,1.05)*.9); if(creases>.001) c*=1.-min(.55,crease(vUv)*.3*creases)*hd;
      // lips and makeup
      float lp=F.r; c=mix(c,c*vec3(1.05,.78,.78),lp*.25); rough=mix(rough,.36,lp*.7);
      float dl=clamp(dot(b,vec3(.4)),.5,1.25);
      c=mix(c,blushC*(.75+.35*dl),clamp(H.r*hd*blushOp*.72,0.,1.));
      float sh=F.g; c=mix(c,shadowC*(.6+.4*dl),clamp(sh*shadowOp,0.,1.)); c=mix(c,linerC,clamp(smoothstep(.25,.8,F.b)*linerOp,0.,1.));
      c=mix(c,lipC*(.55+.5*dl)*(.9+.2*bt_fbm(vUv*vec2(200.,900.))),clamp(lp*lipOp,0.,1.)); rough=mix(rough,mix(.5,.13,lipGloss),lp);
      if(scar>.001){ vec2 q=(vUv-vec2(.75,.37598))/.25; vec3 s=(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)?texture2D(t_scar,q).rgb*2.-1.:vec3(0,0,1); float a=smoothstep(.18,.55,length(s.xy))*smoothstep(.17,.08,distance(q,vec2(.42,.25))); c=mix(c,c*vec3(1.12,.72,.7),a*scar); rough=mix(rough,.34,a*scar*.6); }
      float t=tattoo(); c=mix(c,mix(tatC*.9+c*.1,c*tatC,.35),t*tatOp*.92*(.85+.15*bt_vn(vUv*900.)));
      float pt=paint()*paintOp; c=mix(c,paintC*(.82+.18*dl),pt*(.93+.07*bt_vn(vUv*700.))); rough=mix(rough,mix(.62,.24,paintMetal),pt);
      if(dirt>.001){ float n=smoothstep(.42,.75,bt_fbm(vUv*14.)*.75+bt_fbm(vUv*70.)*.35); c=mix(c,vec3(.09,.06,.04),n*dirt*.8); rough=mix(rough,.85,n*dirt); }
      if(inMouth>.5){ c=vec3(.36,.08,.07)*d/max(dot(d,vec3(.33)),.3)*.9; rough=.28; }
      gl_FragColor=pass>.5?vec4(0.,0.,clamp(rough+rough_adj(),.08,1.),1.):vec4(sqrt(clamp(c,0.,1.)),1.); }`;
const FOLDS = `
    float Lm(vec2 u,float l){ vec3 c=base(u,l); return dot(c,vec3(.45,.4,.15)); }
    float hgt(vec2 u){ float a=Lm(u,0.),b=Lm(u,3.6); return clamp(a-b,-.25,.12); }
    void main(){ vec2 px=vec2(1./2048.,0.); vec4 F=face(); float hd=isHead();
      vec3 n=texture2D(t_nrm,vUv).rgb*2.-1.; n.y=-n.y; // texture space here has v pointing down
      float mu=mix(muscle,1.,hd); vec2 g=n.xy*mu;
      float hx=hgt(vUv+px.xy)-hgt(vUv-px.xy), hy=hgt(vUv+px.yx)-hgt(vUv-px.yx); g-=vec2(hx,hy)*(wrinkles*2.4)*mix(1.,1.5,age);
      if(creases>.001&&hd>.5) g+=vec2(crease(vUv+px.xy)-crease(vUv-px.xy),crease(vUv+px.yx)-crease(vUv-px.yx))*.62*creases;
      if(scales>.001){ float i; vec2 o=vUv; float e=.0009; vec2 s0=o; float a0=scaleH(i); vec3 va=bt_voro((o+vec2(e,0.))*92.),vb=bt_voro((o+vec2(0.,e))*92.); g-=vec2(smoothstep(0.,.32,va.y-va.x)-a0,smoothstep(0.,.32,vb.y-vb.x)-a0)*3.2*scales; }
      if(scar>.001){ vec2 q=(vUv-vec2(.75,.37598))/.25; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec3 s=texture2D(t_scar,q).rgb*2.-1.; g+=vec2(s.x,-s.y)*scar*1.5*smoothstep(.2,.08,distance(q,vec2(.42,.25))); } }
      float bm=beardMask()*stubble; if(bm>.01){ float a=hairDots(vUv,760.,.62); g-=vec2(hairDots(vUv+px.xy,760.,.62)-a,hairDots(vUv+px.yx,760.,.62)-a)*bm*.8; }
      float t=tattoo()*tatOp*tatGlow, m=paint()*paintOp*paintMetal;
      gl_FragColor=vec4(clamp(g,-1.,1.)*.5+.5,0.,1.); }`;
export function microTexture(kind,S=512){
  const h=new Float32Array(S*S), rnd=(s=>()=>(s=Math.imul(s^s>>>15,2246822519)+0x9E3779B9|0,((s^s>>>13)>>>0)/4294967296))(kind.length*7919);
  if(kind==='pores'){ for(let i=0;i<2600;i++){ const cx=rnd()*S,cy=rnd()*S,r=2.2+rnd()*3.4,d=.4+rnd()*.6; for(let y=-7;y<=7;y++)for(let x=-7;x<=7;x++){ const q=Math.hypot(x,y)/r; if(q<1.6) h[((cy+y|0)+S)%S*S+((cx+x|0)+S)%S]-=d*Math.exp(-q*q*2.2); } }
    for(let i=0;i<1500;i++){ let x=rnd()*S,y=rnd()*S; const a=(rnd()<.5?.9:-.75)+(rnd()-.5)*.5; for(let k=0;k<22;k++){ h[((y|0)+S)%S*S+((x|0)+S)%S]-=.3; x+=Math.cos(a);y+=Math.sin(a); } } }
  else for(let y=0;y<S;y++)for(let x=0;x<S;x++){ const p=x/8,q=y/8,o=((p|0)+(q|0))&1, u=p%1-.5,v=q%1-.5; h[y*S+x]=o?Math.sqrt(Math.max(0,.25-u*u))+.18*Math.cos(v*Math.PI):Math.sqrt(Math.max(0,.25-v*v))+.18*Math.cos(u*Math.PI); h[y*S+x]+=rnd()*.09; }
  const d=new Uint8Array(S*S*4), H=(x,y)=>h[((y+S)%S)*S+(x+S)%S], k=kind==='pores'?.55:1.1;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){ const gx=(H(x+1,y)-H(x-1,y))*k,gy=(H(x,y+1)-H(x,y-1))*k,o=(y*S+x)*4; d[o]=clamp(128-gx*127,0,255); d[o+1]=clamp(128-gy*127,0,255); d[o+2]=clamp(200+H(x,y)*70,0,255); d[o+3]=255; }
  const t=new THREE.DataTexture(d,S,S); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.generateMipmaps=true; t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.anisotropy=8; t.needsUpdate=true; return t;
}

export const rep=(s,a,b)=>{ if(!s.includes(a)) console.error('shader hook missing:',a); return s.replace(a,b); };
export const TBN=`vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vUv),s1=dFdy(vUv); vec3 q1p=cross(q1,normal),q0p=cross(normal,q0); vec3 Tn=q1p*s0.x+q0p*s1.x, Bn=q1p*s0.y+q0p*s1.y; float dt=max(dot(Tn,Tn),dot(Bn,Bn)); float iv=dt==0.?0.:inversesqrt(dt);`;
function sssChunks(fs){
  fs=rep(fs,'#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
    vec3 sN=normalize(mix(geometryNormal,gSmoothN,.6)); float nS=dot(sN,directLight.direction), nD=dot(geometryNormal,directLight.direction);
    vec3 w=vec3(.42,.16,.07)*uSSS; vec3 nl=vec3(mix(nD,nS,.8*min(uSSS,1.)),mix(nD,nS,.4*min(uSSS,1.)),mix(nD,nS,.15*min(uSSS,1.)));
    vec3 df=clamp((nl+w)/(1.+w),0.,1.); df=df*df*(1.+w*.35)/(df+.12)*1.05;
    float back=pow(clamp(dot(geometryViewDir,-normalize(directLight.direction+geometryNormal*.35)),0.,1.),4.)*uThin;
    reflectedLight.directDiffuse += (df+back*vec3(1.,.22,.1))*directLight.color*BRDF_Lambert(material.diffuseColor);`));
  fs=rep(fs,'#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\([^;]*\)) : 1\.0;/g,'if(directLight.visible&&receiveShadow){ float shd=$1; directLight.color*=mix(vec3(shd),vec3(pow(shd,.55),shd,shd*shd*.5+shd*.5),min(uSSS,1.)); }'));
  return fs.replace('void main() {','uniform float uSSS,uThin; vec3 gSmoothN;\nvoid main() {').replace('uniform float uSSS,uThin; vec3 gSmoothN;\n','').replace('#include <common>','#include <common>\nuniform float uSSS,uThin; vec3 gSmoothN;');
}


/* ---------- what a hiker's skin is made of: Born To Live's own settings, checked ---------- */
// name: [least, most, usual]
const NUMS = { scales: [0, 1, 0], scar: [0, 1, 0], tatType: [0, 5, 0], tatOp: [0, 1, 0.8], tatGlow: [0, 1, 0], shadowOp: [0, 1, 0], linerOp: [0, 1, 0], blushOp: [0, 1, 0], paintType: [0, 7, 0], paintOp: [0, 1, 0.9], paintMetal: [0, 1, 0], pupilShape: [0, 3, 0], eyeGlow: [0, 1, 0], hetero: [0, 1, 0], gazeX: [-0.5, 0.5, 0], gazeY: [-0.35, 0.35, 0], teethTone: [0, 1, 0.7], contrast: [0.4, 2.4, 1.25], redness: [0, 1, 0.4], warmth: [-1, 1, 0], tan: [0, 1, 0], pores: [0, 1.5, 0.6], wrinkles: [0, 2, 0.5], eyeDark: [0, 1, 0.15], freckleSize: [0, 1, 0.3], veins: [0, 1, 0], vitiligo: [0, 1, 0], dirt: [0, 1, 0], stubble: [0, 1, 0], stubbleCover: [0, 1, 0.7], scalp: [0, 1.6, 0.35], muscleDef: [0, 2, 0.45], skinRough: [-0.25, 0.25, 0], oil: [0, 1, 0.08], sss: [0, 1.6, 1], fuzz: [0, 1, 0.3], lipOp: [0, 1, 0.15], lipGloss: [0, 1, 0.35], irisSize: [0.3, 0.85, 0.47], pupil: [0.12, 0.8, 0.34], limbal: [0, 1, 0.6], fibre: [0, 1.4, 1], eyeVein: [0, 1, 0.18], gender: [0, 1, 0.5] };
const COLS = { tatC: '#1c2a30', shadowC: '#7c4a3a', linerC: '#171314', blushC: '#d9766a', paintC: '#a51d26', iris2In: '#6aa0cf', iris2Out: '#1f3f73', lashC: '#0d0b0b', lipC: '#a5383f', irisOut: '#3f2412', sclera: '#e9e2dc' }, BROWS = ['1', '3', '5', '6', '10'];
export const SK = NUMS, SKC = COLS;
export function cleanSkin(o) {
  if (!o || typeof o !== 'object') return null; const out = {};
  for (const [k, [a, b, d]] of Object.entries(NUMS)) { const v = typeof o[k] === 'number' && Number.isFinite(o[k]) ? clamp(o[k], a, b) : d; if (v !== d) out[k] = Math.round(v * 1000) / 1000; }
  for (const [k, d] of Object.entries(COLS)) if (typeof o[k] === 'string' && /^#[0-9a-f]{6}$/i.test(o[k]) && o[k].toLowerCase() !== d) out[k] = o[k];
  if (BROWS.includes(o.brow)) out.brow = o.brow; if (o.stache === true) out.stache = true; return out;
}
const val = (sk, k) => sk[k] ?? (NUMS[k] ? NUMS[k][2] : COLS[k]);

/* ---------- the photographs it is painted from ---------- */
const pics = new Map(); let failed = 0;
const names = (look) => { const g = val(look.sk, 'gender'), old = (look.age ?? 30) > 30; return [...new Set([g > 0.05 ? 'm0' : 'f0', g < 0.95 ? 'f0' : 'm0', ...(old ? [g > 0.05 ? 'mo' : 'fo', g < 0.95 ? 'fo' : 'mo'] : []), 'mface', 'mhair', 'misl', 'nrm', ...(look.sk.tatType ? ['mtat', 'mtat2'] : []), ...(look.sk.scar ? ['scar'] : [])])]; };
function load(k) {
  if (!pics.has(k)) { const e = { im: null }; pics.set(k, e); e.p = new Promise((ok) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { e.im = im; ok(true); }; im.onerror = () => { pics.delete(k); failed = performance.now(); ok(false); }; im.src = file(`assets/people/fs-${k}.webp`); }); }
  return pics.get(k).p;
}
export const fetchFine = (look) => Promise.all(names(look).map(load));
const have = (look) => names(look).every((k) => pics.get(k)?.im);
export const fineReady = (look) => have(look) || (failed && performance.now() - failed < 60000);

/* ---------- painting: a small renderer of its own, so the pictures can be used by the game and by the creator's stage alike ---------- */
let lab = null; const done = new Map();
function studio() {
  if (lab) return lab;
  const canvas = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setPixelRatio(1); r.autoClear = false;
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true; const U = { pass: { value: 0 }, t_scar: { value: blank }, t_mTat: { value: blank }, t_mTat2: { value: blank } };
  for (const k of ['f0', 'm0', 'fo', 'mo', 'mFace', 'mHair', 'mIsl', 'nrm']) U['t_' + k] = { value: blank }; for (const k of ['f0', 'm0', 'fo', 'mo']) U['u_' + k] = { value: new THREE.Vector3(...MEAN[k]) };
  for (const k of ['gender', 'age', 'contrast', 'redness', 'warmth', 'freckles', 'freckleSize', 'moles', 'eyeDark', 'tan', 'pores', 'wrinkles', 'muscle', 'vitiligo', 'veins', 'scales', 'scar', 'stubble', 'stubbleCover', 'scalp', 'lipOp', 'lipGloss', 'shadowOp', 'linerOp', 'blushOp', 'paintOp', 'tatOp', 'tatGlow', 'rough', 'paintType', 'tatType', 'paintMetal', 'dirt', 'creases']) U[k] = { value: 0 };
  for (const k of ['tone', 'stubbleC', 'scalpC', 'lipC', 'shadowC', 'linerC', 'blushC', 'paintC', 'tatC', 'freckleC']) U[k] = { value: new THREE.Color() };
  const decl = 'precision highp float; varying vec2 vUv;\n' + Object.entries(U).map(([k, u]) => 'uniform ' + (k.startsWith('t_') ? 'sampler2D ' : u.value.isVector3 || u.value.isColor ? 'vec3 ' : 'float ') + k + ';').join('\n') + '\n' + NOISE + COMMON;
  const mk = (f, o) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: decl + f, depthTest: false, depthWrite: false, ...o });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(); quad.frustumCulled = false; scene.add(quad);
  const paint = PAINT.replace('void main', 'float rough_adj(){ return rough; }\nvoid main'), A = mk(paint), R = mk(paint, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }), B = mk(FOLDS), G = mk('void main(){ gl_FragColor=vec4(tattoo()*tatOp*tatGlow, paint()*paintOp*paintMetal, 0., 1.); }');
  const tex = {}; return (lab = { canvas, r, U, scene, quad, A, B, R, G, cam: new THREE.Camera(), tex, blank });
}
let rest = 0;
function closeStudio() { if (!lab) return; for (const t of Object.values(lab.tex)) t.dispose(); lab.r.dispose(); lab.r.forceContextLoss(); lab = null; }
function toTexture(src, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d', { alpha: false }).drawImage(src, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.userData.shared = true; return t;
}
// two pictures: colour (as square roots), and folds in rg with roughness in b
export function paintSkin(look, size, hairC, beardC) {
  if (!have(look)) return null;
  const sk = look.sk, bare = !look.hair || ['bald', 'buzz', 'mohawk', 'cornrows', 'dreads'].includes(look.hair.style), P = { gender: val(sk, 'gender'), age: clamp(((look.age ?? 30) - 30) / 50, 0, 1), creases: (look.lines || 0) * 1.5, freckles: look.freckles || 0, muscle: val(sk, 'muscleDef'), rough: val(sk, 'skinRough'), size, tone: look.skin, hairC, beardC };
  for (const k of ['contrast', 'redness', 'warmth', 'tan', 'freckleSize', 'eyeDark', 'vitiligo', 'veins', 'dirt', 'wrinkles', 'stubble', 'stubbleCover', 'lipOp', 'lipGloss', 'scales', 'scar', 'tatOp', 'tatGlow', 'shadowOp', 'linerOp', 'blushOp', 'paintOp', 'paintMetal']) P[k] = val(sk, k); P.moles = look.moles || 0; P.tatType = Math.round(val(sk, 'tatType')); P.paintType = Math.round(val(sk, 'paintType')); for (const k of ['tatC', 'shadowC', 'linerC', 'blushC', 'paintC']) P[k] = val(sk, k); if (look.shadow && sk.shadowOp === undefined) { P.shadowC = look.shadow; P.shadowOp = Math.max(0.55, P.shadowOp); } P.linerOp = sk.linerOp ?? look.liner ?? 0; P.blushOp = sk.blushOp ?? look.blush ?? 0; P.scalp = bare ? look.hair?.style === 'bald' ? Math.min(0.5, val(sk, 'scalp')) : Math.max(0.9, val(sk, 'scalp')) : 0.35; P.lipC = look.lips || val(sk, 'lipC'); if (look.lips && sk.lipOp === undefined) P.lipOp = Math.max(0.6, P.lipOp);
  const id = JSON.stringify(P); if (done.has(id)) { const t = done.get(id); done.delete(id); done.set(id, t); return t; }
  const L = studio(), U = L.U; clearTimeout(rest); rest = setTimeout(closeStudio, 20000);
  if (L.canvas.width !== size) L.r.setSize(size, size, false);
  const need = names(look), g = P.gender, use = { f0: g > 0.95 ? 'm0' : 'f0', m0: g < 0.05 ? 'f0' : 'm0', fo: need.includes('fo') || need.includes('mo') ? (g > 0.95 ? 'mo' : 'fo') : g > 0.95 ? 'm0' : 'f0', mo: need.includes('fo') || need.includes('mo') ? (g < 0.05 ? 'fo' : 'mo') : g < 0.05 ? 'f0' : 'm0', mFace: 'mface', mHair: 'mhair', mIsl: 'misl', nrm: 'nrm', ...(P.tatType ? { mTat: 'mtat', mTat2: 'mtat2' } : {}), ...(P.scar ? { scar: 'scar' } : {}) };
  for (const [u, k] of Object.entries(use)) { if (!L.tex[k]) { const t = (L.tex[k] = new THREE.Texture(pics.get(k).im)); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = k === 'mface' || k === 'scar' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; } U['t_' + u].value = L.tex[k]; if (MEAN[u]) U['u_' + u].value.set(...MEAN[k]); }
  for (const k of ['gender', 'age', 'creases', 'freckles', 'muscle', 'rough', 'contrast', 'redness', 'warmth', 'tan', 'freckleSize', 'eyeDark', 'vitiligo', 'veins', 'dirt', 'wrinkles', 'stubble', 'stubbleCover', 'scalp', 'lipOp', 'lipGloss', 'scales', 'scar', 'tatOp', 'tatGlow', 'shadowOp', 'linerOp', 'blushOp', 'paintOp', 'paintMetal', 'moles', 'tatType', 'paintType']) U[k].value = P[k]; for (const k of ['tatC', 'shadowC', 'linerC', 'blushC', 'paintC']) U[k].value.set(P[k]);
  U.tone.value.set(look.skin || '#d6a27e'); U.lipC.value.set(P.lipC); U.freckleC.value.set('#a8714c'); U.scalpC.value.set(hairC); U.stubbleC.value.set(beardC);
  const shot = (m, clear) => { L.quad.material = m; if (clear) L.r.clear(); L.r.render(L.scene, L.cam); };
  U.pass.value = 0; shot(L.A, true); const a = toTexture(L.canvas, size); shot(L.B, true); U.pass.value = 1; shot(L.R, false); const b = toTexture(L.canvas, size);
  let gl = null; if ((P.tatType && P.tatGlow) || (P.paintType && P.paintMetal)) { shot(L.G, true); gl = toTexture(L.canvas, Math.min(size, 1024)); }
  const t = { a, b, g: gl }; done.set(id, t); if (done.size > 3) { const [k, o] = done.entries().next().value; done.delete(k); o.a.dispose(); o.b.dispose(); o.g?.dispose(); } return t;
}

/* ---------- materials ---------- */
let poreTex = null;
const CLEAR = new THREE.DataTexture(new Uint8Array(4), 1, 1); CLEAR.userData.shared = true; CLEAR.needsUpdate = true;
// pics: from paintSkin. over: tattoos, scars and make-up drawn by the game (premultiplied), or null
export function fineSkin(look, pics, over, blink) {
  const sk = look.sk, oil = clamp((val(sk, 'oil') - 0.08) / 0.92, 0, 1); poreTex ||= Object.assign(microTexture('pores'), { userData: { shared: true } });
  const m = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 0, ior: 1.4, specularIntensity: 0.55, sheen: val(sk, 'fuzz') * 0.3, sheenRoughness: 0.72, sheenColor: new THREE.Color(look.skin || '#d6a27e').lerp(new THREE.Color(1, 1, 1), 0.35), clearcoat: 0.001 + oil * 0.35, clearcoatRoughness: 0.25 }); m.userData.own = over ? [over] : [];
  const U = { tA: { value: pics.a }, tB: { value: pics.b }, tP: { value: poreTex }, tSkO: { value: over || CLEAR }, tGl: { value: pics.g || CLEAR }, uGl: { value: val(sk, 'tatGlow') }, uGlC: { value: new THREE.Color(val(sk, 'tatC')) }, uPores: { value: val(sk, 'pores') }, uSSS: { value: val(sk, 'sss') }, uThin: { value: 0.25 }, uOil: { value: oil }, uBlink: blink || { value: 0 } };
  return atmo(m, 'person-fineskin', (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute float aHide; attribute vec3 aLid; uniform float uBlink; varying float vHide; varying vec2 vUB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHide = aHide; vUB = uv; transformed += aLid*uBlink;');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHide; varying vec2 vUB; uniform sampler2D tA,tB,tP,tSkO,tGl; uniform vec3 uGlC; uniform float uPores,uOil,uGl; vec4 sG; vec4 sB; vec2 vUv;').replace('void main() {', 'void main() {\n if (vHide > 0.995) discard; vUv = vec2(vUB.x, 1.0-vUB.y);');
    f = rep(f, '#include <map_fragment>', 'sG=texture2D(tGl,vUv); vec4 sA=texture2D(tA,vUv); sB=texture2D(tB,vUv); float nearK=1.-smoothstep(2.5,7.,length(vViewPosition)); vec3 po=mix(vec3(.5,.5,.78),texture2D(tP,vUv*10.5).rgb,nearK), po2=mix(vec3(.5,.5,.78),texture2D(tP,vUv*25.+.3).rgb,nearK); diffuseColor.rgb*=sA.rgb*sA.rgb*mix(1.,.36+.42*po.b+.4*po2.b,uPores); { vec4 ov=texture2D(tSkO,vUB); diffuseColor.rgb=diffuseColor.rgb*(1.-ov.a)+ov.rgb; }');
    f = rep(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(sB.b*mix(1.,.45,uOil)+(1.-po.b)*.25*uPores,.06,1.);');
    f = rep(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=sG.g;'); f = rep(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uGlC*sG.r*uGl*6.;');
    f = rep(f, '#include <normal_fragment_maps>', TBN + 'gSmoothN=normal; vec2 nn=sB.rg*2.-1.; nn+=((po.rg-.5)*2.1+(po2.rg-.5)*2.3)*uPores; normal=normalize(normal*sqrt(max(.05,1.-dot(nn,nn)*.8))+(Tn*nn.x+Bn*nn.y)*iv*faceDirection);');
    f = rep(f, '#include <aomap_fragment>', `#include <aomap_fragment>
        float cav=smoothstep(.5,.84,po.b)*smoothstep(.52,.86,po2.b), dry=1.-uOil; cav=mix(1.,cav,min(uPores*1.3,1.));
        reflectedLight.directSpecular*=mix(1.,mix(.42,1.05,cav),dry); reflectedLight.indirectSpecular*=mix(1.,mix(.2,.78,cav),dry);`);
    s.fragmentShader = sssChunks(f);
  });
}
// one eyeball: an iris behind a clear cornea, drawn round whatever the hiker looks at (gaze: Vector3, shared with the caller)
export function fineEye(look, gaze, seed, other) {
  const sk = look.sk, two = other && sk.hetero, inC = two ? val(sk, 'iris2In') : look.eyes || '#8a5a2a', outC = two ? val(sk, 'iris2Out') : sk.irisOut, m = new THREE.MeshPhysicalMaterial({ roughness: 0.35, ior: 1.4, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 0.4 });
  const u = { uGaze: { value: gaze }, uIn: { value: new THREE.Color(inC) }, uOut: { value: new THREE.Color(outC || new THREE.Color(inC).multiplyScalar(0.35)) }, uScl: { value: new THREE.Color(val(sk, 'sclera')) }, uIris: { value: val(sk, 'irisSize') }, uPupil: { value: val(sk, 'pupil') }, uShape: { value: Math.round(val(sk, 'pupilShape')) }, uVein: { value: val(sk, 'eyeVein') }, uGl: { value: val(sk, 'eyeGlow') }, uLimb: { value: val(sk, 'limbal') }, uSeed: { value: seed }, uSSS: { value: 0.5 }, uThin: { value: 0 }, uFib: { value: val(sk, 'fibre') } };
  return atmo(m, 'person-fineeye', (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vD; varying vec3 vVo; uniform vec3 uGaze; uniform float uIris;').replace('#include <beginnormal_vertex>',`vec3 dir=normalize(position); float cg=acos(clamp(dot(dir,uGaze),-1.,1.)); float bk=smoothstep(uIris*1.18,uIris*.35,cg); vec3 tg=dir-uGaze*dot(dir,uGaze); vec3 objectNormal=normalize(dir+tg*.55*smoothstep(uIris*1.15,uIris*.8,cg));`).replace('#include <begin_vertex>',`vec3 transformed=position*(1.+.055*bk); vD=dir; vVo=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-transformed;`);
      let f=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vD,vVo; uniform vec3 uGaze,uIn,uOut,uScl; uniform float uIris,uPupil,uShape,uVein,uGl,uLimb,uSeed,uFib; float irisM; vec3 irisC; ${NOISE}`);
      f=rep(f,'#include <map_fragment>',`
        vec3 d=normalize(vD),g=normalize(uGaze),rt=normalize(cross(vec3(0,1,0),g)),up=cross(g,rt); float ci=acos(clamp(dot(d,g),-1.,1.))/uIris;
        vec3 v=normalize(vVo); vec2 p=vec2(dot(d,rt),dot(d,up))/sin(uIris); float vz=max(dot(v,g),.35); vec2 vp=vec2(dot(v,rt),dot(v,up))/vz;
        p-=vp*.2*(1.-smoothstep(.55,1.05,ci));                       // refraction through the cornea
        float r=length(p),an=atan(p.y,p.x);
        vec2 q=p; if(uShape>.5&&uShape<1.5) q=vec2(p.x*(3.1-uPupil*2.),p.y*.72); else if(uShape>1.5&&uShape<2.5) q=vec2(p.x*.62,p.y*(2.9-uPupil*1.6)); else if(uShape>2.5){ q=p*(1.+.34*cos(an*5.+1.57)); }
        float pr=length(q)-uPupil*(uShape<.5?1.:.95);
        float f1=bt_vn(vec2(an*17.+uSeed+bt_vn(vec2(an*5.,r*4.))*1.6,r*2.6)),f2=bt_vn(vec2(an*46.+uSeed,r*5.5+2.)),f3=bt_fbm(vec2(an*8.,r*7.)+uSeed);
        float t=smoothstep(uPupil*.9,1.02,r); vec3 ic=mix(uIn,uOut,smoothstep(.12,.62,t+(f1-.5)*.35));
        float col=smoothstep(.5,.0,abs(r-uPupil-.17)*5.); ic*=mix(1.,.42+.95*f1*(.55+.75*f2)+.35*f3,uFib); ic+=uIn*col*.22*f2;
        ic*=1.-uLimb*.88*smoothstep(.72,1.02,r+(f3-.5)*.08); ic*=.78+.75*smoothstep(.55,-.85,p.y)*(1.-smoothstep(.8,1.,r));
        ic=mix(vec3(.004),ic,smoothstep(-.015,.055,pr)); ic*=mix(1.,.72,smoothstep(.1,.02,abs(pr-.03)));
        vec3 sc=uScl; float ed=smoothstep(.55,1.45,ci*uIris*1.0); vec2 sp=vec2(d.x*sign(d.x+1e-5),d.y);
        float vei=smoothstep(.055,.0,abs(bt_vn(vec2(an*9.+uSeed,ci*2.)+bt_vn(d.xy*14.+uSeed)*1.3)-.5))*(.35+.65*bt_vn(d.xy*24.)); sc=mix(sc,sc*vec3(.98,.42,.36),vei*ed*uVein); sc=mix(sc,sc*vec3(1.,.72,.66),ed*(.28+uVein*.35)); 
        irisM=1.-smoothstep(.94,1.07,ci+(f3-.5)*.05); irisC=ic; vec3 cc=mix(sc,ic,irisM);
        float occ=smoothstep(.72,.2,abs(d.y+.03))*(.55+.45*smoothstep(.95,.45,abs(d.x))); occ=mix(1.,occ,.75); occ*=mix(1.,.62,smoothstep(.12,.5,d.y));
        diffuseColor.rgb=cc*occ*mix(.56,1.,irisM);`);
      f=rep(f,'#include <roughnessmap_fragment>','float roughnessFactor=mix(.42,.6,irisM);');
      f=rep(f,'#include <normal_fragment_maps>','gSmoothN=normal;');
      f=rep(f,'#include <emissivemap_fragment>','totalEmissiveRadiance+=irisC*irisM*uGl*7.;');
      
      s.fragmentShader = sssChunks(f);
  });
}
