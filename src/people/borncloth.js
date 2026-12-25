// The cloth of the owner's Born To Live character game: prints, denim, ribbing, seams, trims, buttons, zips and frayed edges, drawn by the shader from where each point sits
// on the neutral body (aRE: place in decimetres, distance to the hem). Used for the clothes that game cuts from the body, and for its prints on any garment.
import * as THREE from 'three';
import { atmo } from '../sky.js';
import * as Wd from './wardrobe.js';
import { NOISE, TBN, rep, microTexture } from './fineskin.js';

export const PRINTS = { 'b-plain': 'No print', 'b-stripes': 'Even stripes', 'b-dots': 'Dots', 'b-gingham': 'Gingham', 'b-floral': 'Blossoms', 'b-camo': 'Woodland camo', 'b-leopard': 'Leopard', 'b-tiedye': 'Tie-dye swirl', 'b-lace': 'Lace', 'b-tartan': 'Tartan' };
const PRINT_NO = Object.fromEntries(Object.keys(PRINTS).map((k, i) => [k, i + 1]));
const FABRIC = `
vec2 bc_fabUV(vec3 r){ vec3 n=abs(normalize(cross(dFdx(r),dFdy(r))+1e-9)); float ax=abs(r.x); if(r.y>2.2&&ax>1.35+max(0.,4.4-r.y)*.9){ vec2 p=vec2(ax-1.68,r.y-5.25); return vec2(n.z>.6?dot(p,vec2(.772,.636)):r.z,-dot(p,vec2(.636,-.772))+5.); } return vec2(n.z>.62?r.x:r.z+3.,r.y); }
float bc_bar(float x,float w){ float f=fwidth(x),d=abs(fract(x)-.5); return smoothstep(w*.5+f,w*.5-f,d); }
vec3 bc_print(vec3 b,vec3 c,vec2 q,float t,inout float h){
  if(t<2.5) return mix(b,c,bc_bar(q.y*2.1,.42));
  if(t<3.5){ vec2 p=q*2.3; p.x+=.5*mod(floor(p.y),2.); p=fract(p)-.5; float d=length(p),f=fwidth(d); return mix(b,c,smoothstep(.2+f,.2-f,d)); }
  if(t<4.5){ float x=bc_bar(q.x*2.,.5),y=bc_bar(q.y*2.,.5); return mix(b,c,(x+y)*.5); }
  if(t<5.5){ vec3 o=b; for(int k=0;k<2;k++){ vec2 p=q*(k==0?.95:1.7)+float(k)*7.3; vec2 i=floor(p); vec2 g=fract(p)-.5-(bt_h22(i)-.5)*.34; float a=atan(g.y,g.x)+bt_h21(i)*6.28,l=length(g); float pt=.24+.1*cos(a*5.); float f=fwidth(l)*1.5; vec3 pc=mix(c,mix(c.zxy,vec3(.9,.82,.68),.45),step(.55,bt_h21(i+3.1))); pc*=.75+.9*l; float lf=.34*pow(abs(cos(a*1.5+1.)),6.); o=mix(o,mix(vec3(.05,.13,.06),b,.25),smoothstep(lf+f,lf-f,l)*step(.1,l)); o=mix(o,pc,smoothstep(pt+f,pt-f,l)); o=mix(o,vec3(.75,.5,.08),smoothstep(.07+f,.07-f,l)); } return o; }
  if(t<6.5){ vec2 p=q*.95; p+=vec2(bt_vn(p*2.1),bt_vn(p*2.1+9.))*.7; float a=bt_vn(p*1.3),d=bt_vn(p*1.5+31.),e=bt_vn(p*1.8+57.); vec3 o=b; o=mix(o,mix(b,c,.55),smoothstep(.5,.52,a)); o=mix(o,c,smoothstep(.58,.6,d)); return mix(o,b*1.6+.02,smoothstep(.68,.7,e)); }
  if(t<7.5){ vec3 v=bt_voro(q*3.2+bt_vn(q*4.)*.35); float r=v.x+.16*bt_vn(q*17.); float ring=smoothstep(.44,.4,r)*smoothstep(.2,.25,r)*step(.36,bt_vn(q*7.+3.)); vec3 o=mix(b,b*.62,smoothstep(.27,.2,r)); return mix(o,c,ring); }
  if(t<8.5){ vec2 p=q-vec2(.1,3.); float l=length(p),a=atan(p.y,p.x); float s=sin(a*3.+l*3.4+bt_fbm(q*2.)*3.); float k=smoothstep(-.5,.6,s+.6*(bt_fbm(q*5.)-.5)); vec3 o=mix(b,c,k); return mix(o,vec3(.88,.85,.8),smoothstep(.35,.0,abs(s+.1))*.55); }
  if(t<9.5){ vec2 p=q*2.6; vec2 i=floor(p),g=fract(p)-.5; float a=atan(g.y,g.x),l=length(g); float fl=smoothstep(.03,-.0,abs(l-(.25+.09*cos(a*6.)))-.025)+smoothstep(.09,.06,l); vec2 n=fract(q*17.)-.5; float net=smoothstep(.16,.3,length(n)); float w=max(clamp(fl,0.,1.),net*.35); h+=w*.0009; return mix(b*.62,mix(b,c,.8),w); }
  float x=bc_bar(q.x*1.25,.42),y=bc_bar(q.y*1.25,.42),x2=bc_bar(q.x*1.25+.5,.06),y2=bc_bar(q.y*1.25+.5,.06); vec3 o=mix(b,c,(x+y)*.44); return mix(o,vec3(.75,.68,.5),(x2+y2)*.4);
}
// riding jacket: a chunky front zip, two chest pockets, a forearm pocket and stitched panels
void bc_zipper(inout vec3 d,inout float h,float x,float y,float a,float b,float w){
  float in1=step(a,y)*step(y,b), g=fwidth(x)+1e-4, ax=abs(x); float tape=smoothstep(w+g,w-g,ax)*in1; d=mix(d,vec3(.012,.012,.014),tape); float side=step(0.,x), t=fract(y*15.+side*.5); float tooth=smoothstep(w*.62+g,w*.62-g,ax)*step(.22,t)*in1; d=mix(d,vec3(.05,.05,.055),tooth); h+=tooth*.0016-tape*.0004;
  float st=smoothstep(.011+g,.0,abs(ax-w-.045))*in1*step(.3,fract(y*13.)); d*=1.-.42*st; h-=smoothstep(.02,.0,abs(ax-w-.045))*in1*.0008; vec2 p=vec2(x,y-(b-.13)); float pl=max(abs(p.x)-.042,abs(p.y)-.12), gp=fwidth(pl)+1e-4; float k=smoothstep(gp,-gp,pl)*step(b-.4,y); d=mix(d,vec3(.02)+.1*smoothstep(-.02,-.03,pl)*step(.05,p.y),k); h+=k*.0035; }
void bc_zips(inout vec3 d,vec4 r,float cx0,inout float h){
  float ax=abs(r.x); bool arm=r.y>2.2&&ax>1.35+max(0.,4.4-r.y)*.9; vec3 base=d;
  if(!arm&&r.z>.3){ if(ax<.4) bc_zipper(d,h,cx0,r.y,-.2,6.3,.062); float cx=.5+.12*(r.y-4.3); if(r.y>3.4&&ax>.2&&ax<.9) bc_zipper(d,h,r.x-sign(r.x)*cx,r.y,3.75,4.95,.045); float p=ax-.86-.1*sin((r.y-1.)*.8), g=fwidth(p)+1e-4; d*=1.-.35*smoothstep(.011+g,.0,abs(p))*step(.3,fract(r.y*13.))-.12*smoothstep(.02+g,.0,abs(p+.03)); h-=smoothstep(.025,.0,abs(p+.03))*.0011; float hp=abs(r.y-1.35-.55*(ax-1.)); if(ax>.98&&ax<1.6) bc_zipper(d,h,r.y-1.35-.9*(ax-1.),ax,1.0,1.55,.04); }
  if(!arm){ float yk=r.z<.3?r.y-4.75:9.; float g=fwidth(yk)+1e-4; d*=1.-.3*smoothstep(.012+g,.0,abs(yk))*step(.3,fract(r.x*13.)); h-=smoothstep(.025,.0,abs(yk+.03))*.001; float co=smoothstep(-.02,.02,r.y-5.72); h+=co*.001; d*=1.-.25*smoothstep(.02,.0,abs(r.y-5.72-.0)); }
  if(arm){ float s=dot(vec2(ax-1.68,r.y-5.25),vec2(.636,-.772)), ac=dot(vec2(ax-1.68,r.y-5.25),vec2(.772,.636)); if(r.z>.3&&r.x>0.) bc_zipper(d,h,ac-.05-.12*(s-1.),s,.75,1.75,.045); float sm=s-2.15,g=fwidth(sm)+1e-4; d*=1.-.28*smoothstep(.012+g,.0,abs(sm))*step(.3,fract(ac*13.)); h-=smoothstep(.025,.0,abs(sm+.03))*.001; }
}
// a cut edge: loose pale threads of uneven length, and a worn-through patch on one thigh
void bc_fray(inout vec3 d,vec4 r,inout float h){
  float a=(abs(r.x)>.9||r.z>.25?atan(r.z-.2,abs(r.x)-1.05):atan(r.z-.2,abs(r.x)-1.05))*34.+sin(r.y*24.+r.x*9.)*.22, id=floor(a), u=fract(a)-.5, rn=bt_h21(vec2(id,step(0.,r.x)*7.+3.)), len=.1+.2*rn, e=r.w; vec3 th=mix(vec3(.62,.68,.74),vec3(.9,.9,.87),rn);
  if(e<len){ if(abs(u+.22*(rn-.5))>.3-.1*(1.-e/len)) discard; d=mix(th,d,smoothstep(len*.55,len,e)*.8); h+=(.25-u*u)*.002; }
  d=mix(d,d*1.35+.05,smoothstep(.55,.2,e)*.6);
  vec2 p=vec2(r.x-1.28,(r.y+.52)*1.9); float w=length(p*vec2(1.,1.))+.1*(bt_vn(vec2(r.x*9.,r.y*22.))-.5); if(r.z>.35&&w<.3){ float s=fract(r.y*17.+.25*bt_vn(vec2(r.x*7.,r.y*17.))), k=smoothstep(.3,.24,w); if(s<.38&&k>.5&&bt_h21(vec2(floor(r.y*17.),2.))>.3) discard; d=mix(d,vec3(.86,.86,.83)*(.75+.35*s),k); h+=s*.0012*k; }
}
void bc_dress(inout vec3 d,vec3 b,vec4 r,vec2 q,inout float h){
  float e=r.w, ax=abs(r.x), f=fwidth(e)+1e-4;
  if(uFold>0.){ float limb=smoothstep(1.2,-.6,r.y); vec2 p=vec2(q.x,q.y); if(!(r.y>2.2&&ax>1.35+max(0.,4.4-r.y)*.9)) p.x=r.x*.8+r.z*.9; vec2 s=mix(vec2(1.1,.9),vec2(.55,1.25),limb); float w=bt_fbm(p*s+vec2(bt_vn(p*.9)*1.7,0.)), k=1.-abs(2.*fract(w*2.3)-1.); k=k*k*(3.-2.*k); float amt=mix(.45,1.,smoothstep(.1,.8,bt_vn(p*.6+4.))); if(limb>0.) amt*=mix(1.,.3+.8*exp(-((r.y+3.7)/.7)*((r.y+3.7)/.7))+.9*smoothstep(-5.6,-6.9,r.y)+.6*exp(-((r.y+.5)/.5)*((r.y+.5)/.5)),limb); h+=(k*.0042+bt_fbm(p*2.6)*.0025)*uFold*amt; d*=mix(1.,.86+.2*k,min(uFold,1.)*.5*amt); }
  if(uDn>.5){ float n=bt_vn(q*vec2(95.,9.))*.5+bt_vn(q*vec2(9.,95.))*.5; float fade=smoothstep(1.,.0,abs(r.y+1.7)/1.6)*smoothstep(.75,.1,abs(ax-1.35))*step(.35,r.z)+smoothstep(.7,.0,abs(r.y+3.6))*.5*step(.5,r.z); d=mix(d,d*1.9+.035,clamp(fade*.6+(n-.5)*.7,0.,1.)); }
  if(uTr.w>.5){ float a=q.x*11., rb=.5+.5*cos(a*6.2832); float lod=clamp(1.3-fwidth(a)*2.,0.,1.); h+=rb*.0008*lod; d*=mix(1.,.8+.25*rb,lod); }
  if(uRa>.5){ float t=ax-1.02-max(0.,5.3-r.y)*.32; float k=smoothstep(-.012,.012,t)*step(4.3,r.y); if(r.y>2.2&&ax>1.35+max(0.,4.4-r.y)*.9) k=1.; d=mix(d,uRg,k); }
  if(uSd>0.){ float zl=r.y>-.5?.25+.1*smoothstep(.6,3.,r.y)*2.:mix(0.,.25,clamp((r.y+7.5)/3.5,0.,1.)); float s=abs(r.z-zl), g=fwidth(r.z)+1e-4; bool arm=r.y>2.2&&ax>1.35+max(0.,4.4-r.y)*.9; float on=(!arm&&r.y<4.5&&ax>(r.y>0.?.8:r.y>-3.?1.55:1.7))?1.:0.; if(r.y<-3.) on=step(1.7,ax); float k=smoothstep(uSd*.5+g,uSd*.5-g,s)*on; d=mix(d,uSc,k); h-=smoothstep(.03,.0,abs(s-uSd*.5))*on*.0006; }
  bool wb=r.y>.2&&r.y<2.2; float tw=uTr.z>.5&&!wb?min(uTr.x,.09):uTr.x;
  if(tw>0.){ float k=smoothstep(tw+f,tw-f,e); if(uTr.y>.5) d=mix(d,uTc,k); else if(uPat>1.5) d=mix(d,b,k); h+=k*.0007; h-=smoothstep(.022,.0,abs(e-tw))*.0011; d*=1.-.22*smoothstep(.018+f,.0,abs(e-tw)); if(uDn>.5){ float st=smoothstep(.014+f,.0,abs(e-tw+.03))*step(.35,fract((q.x+q.y)*9.)); d=mix(d,vec3(.52,.27,.07),st*.8); } }
  if(uDn>.5&&r.y<1.){ float zl=r.y>-.5?.25:mix(0.,.25,clamp((r.y+7.5)/3.5,0.,1.)); float s=r.z-zl, g=fwidth(r.z)+1e-4; float on=step(r.y>-3.?1.5:1.75,ax); h-=smoothstep(.03,.0,abs(s))*on*.001; float st=smoothstep(.013+g,.0,abs(s-.05))*step(.35,fract(r.y*9.)); float pk=length(vec2(ax-1.55,(r.y-1.05)*1.05)); float gp=fwidth(pk)+1e-4; float pf=(smoothstep(.016+gp,.0,abs(pk-.62)))*step(.25,r.z)*step(.45,ax); h-=smoothstep(.03,.0,abs(pk-.6))*step(.25,r.z)*step(.45,ax)*.0012; d=mix(d,vec3(.52,.27,.07),clamp(st*on+pf*step(.35,fract(atan(r.y-1.05,ax-1.55)*7.)),0.,1.)*.8); if(r.z<0.&&r.y<.75){ vec2 p=vec2(ax-.82,r.y-.1); float bx=max(abs(p.x)-.42,max(p.y-.45,-p.y-.42+abs(p.x)*.3)); float gb=fwidth(bx)+1e-4; d=mix(d,vec3(.52,.27,.07),smoothstep(.014+gb,.0,abs(bx+.03))*step(.35,fract((p.x+p.y)*9.))*.8); h+=smoothstep(.01,-.01,bx)*.0012; } }
  if(uDn>.5&&r.z>.5&&r.y>-.3&&r.y<1.3){ // fly, waist button and belt loops
    float g=fwidth(r.x)+1e-4, fy=.16*sqrt(clamp((r.y-.02)/.35,0.,1.)); float on=step(.02,r.y)*step(e<uTr.x?9.:0.,0.); vec3 tc=vec3(.52,.27,.07); float dash=step(.35,fract(r.y*9.)); d=mix(d,tc,(smoothstep(.013+g,.0,abs(r.x-fy))+smoothstep(.013+g,.0,abs(r.x-fy+.035)))*on*dash*.8); h-=smoothstep(.02,.0,abs(r.x))*on*.0012;
    float yb=.93, l=length(vec2(r.x-.05,r.y-yb+.02)), gl=fwidth(l)+1e-4, k=smoothstep(.075+gl,.075-gl,l); d=mix(d,vec3(.42,.34,.24)*(1.+.5*smoothstep(.05,.0,l)-.5*smoothstep(.012,.0,abs(l-.052))),k); h+=k*smoothstep(.075,.05,l)*.003; }
  if(uDn>.5&&r.y>.6&&e<uTr.x*1.5&&r.y<1.3){ float q1=abs(abs(r.x)-(r.z>.3?.72:.55)), g=fwidth(r.x)+1e-4, k=smoothstep(.045+g,.045-g,q1); h+=k*.002; d*=1.-.35*smoothstep(.014+g,.0,abs(q1-.045)); }
  if(r.y>uBt.x&&r.y<uBt.y&&r.z>.5&&ax<.4){ float g=fwidth(r.x)+1e-4; float in1=smoothstep(.13+g,.13-g,ax); h+=in1*.0009; d*=1.-.3*smoothstep(.014+g,.0,abs(ax-.13)); vec2 p=vec2(r.x,(fract((uBt.y-.22-r.y)/uBt.z+.5)-.5)*uBt.z); float l=length(p),gl=fwidth(l)+1e-4; float k=smoothstep(.055+gl,.055-gl,l); d=mix(d,mix(b*.35+.12,vec3(.75,.7,.62),step(.25,dot(b,vec3(.33)))),k); d*=1.-.6*k*smoothstep(.014+gl,.0,abs(abs(p.x)-.014)+abs(abs(p.y)-.014)-.004); h+=k*smoothstep(.055,.03,l)*.0015; }
}
`;
let weave = null;
const lumOf = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11, clamp = THREE.MathUtils.clamp, NOPIC = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); NOPIC.userData.shared = true; NOPIC.needsUpdate = true;
export const isBorn = (it, o) => (it.born && !(o.pattern && o.pattern !== 'none' && !PRINT_NO[o.pattern]) && !o.two) || (it.fine && !o.two && !(o.pattern && o.pattern !== 'none' && !PRINT_NO[o.pattern])) || (!!PRINT_NO[o.pattern] && !o.two);
// o: { color (dye, null = as made), amt (how strong), gloss (-0.6 shiny .. 0.4 matt), pattern, accent (print colour), ps (print size), div, cut, dirt }
export function bornCloth(it, o) {
  weave ||= Object.assign(microTexture('weave', 256), { userData: { shared: true } });
  const e = it.born || {}, flat = !!it.born, map = Wd.texture(it.tex?.c, o.div), nrm = o.div > 1 ? null : Wd.texture(it.tex?.n, 1), orm = Wd.texture(it.tex?.o, 1), gfx = e.gfx && Wd.texture(it.tex?.g, o.div), C = (x) => ({ value: new THREE.Color(x || '#000') }), fancy = !(o.div > 1);
  const base = new THREE.Color(flat ? e.col : it.photo ? '#ffffff' : '#ffffff'), avg = flat ? lumOf(base) : it.lm || 0.3, pat = PRINT_NO[o.pattern] || 0, own = pat ? 0 : e.pat || 0, metal = !!it.metal, cloth = !metal && !orm && it.slot !== 'shoes', amt = o.color || !(flat || it.photo) ? o.amt ?? 1 : 0;
  const m = new (fancy ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ side: THREE.DoubleSide, roughness: metal ? 0.42 : orm ? 1 : e.gloss ? 0.8 - e.gloss * 1.3 : 0.8, metalness: metal ? 0.75 : orm ? 1 : 0, ...(nrm ? { normalMap: nrm } : {}), normalScale: new THREE.Vector2(1, 1) });
  if (fancy && cloth) { m.sheen = 0.35; m.sheenRoughness = 0.5; m.specularIntensity = 0.45; m.sheenColor.setScalar(clamp(0.12 + avg * 2.4, 0.12, 1)); }
  const U = { tC: { value: map || NOPIC }, tOr: { value: orm || NOPIC }, uBase: { value: base }, uTint: C(o.color || it.tone), uAmt: { value: amt }, uAvg: { value: Math.max(0.004, avg) }, uWeave: { value: metal || orm ? 0 : it.slot === 'shoes' ? 0.12 : 0.4 }, uW: { value: weave }, uWs: { value: flat ? 150 : it.slot === 'shoes' || it.slot === 'hat' ? 26 : 58 }, uRadd: { value: o.gloss || 0 }, uDirt: { value: o.dirt || 0 }, uCutOn: { value: o.cut ? 1 : 0 },
    uPat: { value: pat || own }, uC2: C(pat ? o.accent || '#25305a' : e.c2), uPs: { value: pat ? o.ps || 1 : 1 }, uTr: { value: new THREE.Vector4(e.tw || 0, e.tc ? 1 : 0, e.topTrim ? 1 : 0, e.rib ? 1 : 0) }, uTc: C(e.tc), uSd: { value: e.side || 0 }, uSc: C(e.sdc), uFold: { value: e.fold || 0 }, uDn: { value: e.denim ? 1 : 0 }, uRg: C(e.rag), uRa: { value: e.rag ? 1 : 0 }, uGx: { value: gfx || NOPIC }, uBt: { value: new THREE.Vector3(...(e.btn || [9, 9]), e.bs || 0.38) } };
  const aG = e.gfx || e.zip, key = 'person-born' + (fancy ? 'p' : '') + (flat ? 'c' : '') + (e.gfx ? 'g' : '') + (e.zip ? 'z' : '') + (e.fray ? 'f' : '') + (orm ? 'o' : '') + (nrm ? 'n' : '');
  return atmo(m, key, (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = `attribute vec4 aRE; attribute float aAO, aCut; varying vec4 vR; varying vec2 vUD; varying vec3 vWe; ${aG ? 'attribute vec2 aG; varying vec2 vG;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vR = aRE; vUD = uv; vWe = vec3(aAO, aCut, position.y); ${aG ? 'vG = aG;' : ''}`);
    let f = `varying vec4 vR; varying vec2 vUD; varying vec3 vWe; uniform vec3 uBase,uTint,uC2,uTc,uSc,uRg,uBt; uniform vec4 uTr; uniform float uAmt,uAvg,uWeave,uWs,uRadd,uPat,uPs,uSd,uFold,uDn,uRa,uDirt,uCutOn; uniform sampler2D uW,tC,tOr; ${e.gfx ? 'uniform sampler2D uGx;' : ''} ${aG ? 'varying vec2 vG;' : ''} ${NOISE} ${FABRIC}\n` + s.fragmentShader;
    f = rep(f, '#include <map_fragment>', `if (uCutOn > 0.5 && vWe.y < 0.0) discard; vec2 vUv = vUD; vec3 wv = texture2D(uW, vUv*uWs).rgb; float bmp = 0.0; vec2 qr = bc_fabUV(vR.xyz); vec4 orm = texture2D(tOr, vUv); { vec3 col = texture2D(tC, vUv).rgb*uBase; float lum = dot(col, vec3(.3,.59,.11));
      ${flat ? 'vec3 base = mix(col, uTint, uAmt); col = base; float shade = 1.0;' : 'float shade = clamp(lum/max(uAvg,.02), 0., 2.2); col = mix(col, uTint*shade, uAmt); vec3 base = col;'}
      if (uPat > 1.5) col = bc_print(base, uC2${flat ? '' : '*shade'}, qr*uPs, uPat, bmp);
      ${flat ? 'bc_dress(col, base, vR, qr, bmp);' : ''}
      ${e.gfx ? 'if(vR.z>.55&&vG.x>0.&&vG.x<1.&&vG.y>0.&&vG.y<1.){ vec4 t=texture2D(uGx,vG); col=mix(col,t.rgb*.92,t.a*.96); bmp+=t.a*.0004; }' : ''}
      ${e.zip ? 'bc_zips(col, vR, vG.x, bmp);' : ''} ${e.fray ? 'if(vR.y<.2) bc_fray(col, vR, bmp);' : ''}
      col *= mix(1., .62+.48*wv.b, uWeave); col *= ${flat ? '0.72 + 0.28*vWe.x' : '0.5 + 0.5*vWe.x'}; if (!gl_FrontFacing${flat ? ' && vR.w > 0.02' : ''}) col *= 0.7;
      if (uDirt > 0.0) { float dk = smoothstep(-0.38, -0.86, vWe.z)*uDirt; dk *= smoothstep(0.3, 0.75, bt_vn(vR.xy*1.3+vR.z)*.6 + bt_vn(vR.xy*4.1+vR.z*3.)*.4 + dk*0.35); col = mix(col, vec3(0.085, 0.055, 0.034), dk); }
      diffuseColor.rgb *= col; }`);
    f = rep(f, '#include <roughnessmap_fragment>', `float roughnessFactor = clamp(roughness${orm ? '*orm.g' : ''} + uRadd, .05, 1.);`);
    if (orm) f = rep(f, '#include <metalnessmap_fragment>', 'float metalnessFactor = metalness*orm.b;');
    f = rep(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ ${TBN} vec2 nn=(wv.rg-.5)*uWeave*1.5; float ll=fwidth(vUv.x)*uWs*8.; nn*=clamp(1.4-ll,0.,1.); normal=normalize(normal+(Tn*nn.x+Bn*nn.y)*iv*faceDirection); vec3 gx=dFdx(-vViewPosition),gy=dFdy(-vViewPosition); vec3 r1=cross(gy,normal),r2=cross(normal,gx); float dt2=dot(gx,r1); vec3 gg=sign(dt2)*(dFdx(bmp)*r1+dFdy(bmp)*r2); float gl=length(gg)/max(abs(dt2),1e-12); gg*=min(1.,1.1/max(gl,1e-6)); vec3 bn=max(abs(dt2),1e-12)*normal-gg; float bl=length(bn); if(bl>1e-14) normal=bn/bl; }`);
    s.fragmentShader = f;
  });
}
// where a chest print lands and where a front zip runs, on the shirt as it is worn (metres in, print units out)
export function placeArt(it, pos) {
  const R = it.re, near = (y) => { let b = 0, d = 99; for (let i = 0; i < it.nv; i++) { const q = Math.abs(R[i * 4]) * 2 + Math.abs(R[i * 4 + 1] - y); if (R[i * 4 + 2] > 0.5 && q < d) { d = q; b = i; } } return b; }, [a, b] = (it.pin ||= [near(5.02), near(2.95)]).map((i) => i * 3);
  const ux = pos[a] - pos[b], uy = pos[a + 1] - pos[b + 1], l = Math.hypot(ux, uy) || 1, s = l * 1.04, cx = (pos[a] + pos[b]) / 2, cy = (pos[a + 1] + pos[b + 1]) / 2, A = new Float32Array(it.nv * 2);
  for (let v = 0; v < it.nv; v++) { const x = pos[v * 3] - cx, y = pos[v * 3 + 1] - cy, u = (x * uy - y * ux) / l; if (it.born.zip) A[v * 2] = u * 10; else { A[v * 2] = u / s + 0.5; A[v * 2 + 1] = (x * ux + y * uy) / l / s + 0.5; } }
  return A;
}
