/* Under the Ice: the submarine Minnow is tested under the sea ice of Antarctica. First mission of the second career.
   index.html loads this file first and hands it the same helpers as climb.js, as K (see "const DV" there). It answers the same calls as climb.js,
   so the mission runs in the 'climb' mode of the game.
   Units are metres. y = 0 is the sea surface, x runs east and z north. The crew's hole in the ice is at 0, 0. Everything alive faces +z in its own model.
   The place is made up. The animals, the ice that grows on the sea floor and floats up, and the brine icicles are real (sources: tools/dive/SOURCES.md). */
window.SLDive = K => {
'use strict';
const {THREE, G, cfg, ctx, GL, clamp, lerp, TAU, mulberry, txt, txtWrap, tone, buzz} = K;
if(!THREE) return null;
const V3=(x,y,z)=>new THREE.Vector3(x||0,y||0,z||0), hyp=Math.hypot, sst=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); }, wrap=a=>{ a=(a+Math.PI)%TAU; return (a<0?a+TAU:a)-Math.PI; }, big=()=>K.H>K.W, low=()=>cfg.gfx==='low';
let S=null;

/* ---------- the place: one height map for the ice above and one for the sea floor. Where they cross there is only ice ---------- */
const HOLE=1.5, C=.8, X0=-84, Z0=-132, NU=211, NV=249, X1=X0+(NU-1)*C, Z1=Z0+(NV-1)*C, CORE={x:-27,z:12}, WATER={x:44,z:30}, MOUTH={x:7,y:-17,z:-37}, GARDEN={x:-14,z:-107}, TRAP=[{x:19,z:-66},{x:-6,z:-87}];
const PATH=[[6,-32,-17,7,6],[10,-48,-18,4.8,4.8],[20,-60,-20,4.4,4.2],[17,-74,-17,4.2,4],[2,-82,-15,4.6,4.2],[-12,-92,-15,5,4.4],[-14,-107,-13,14,8]];   // x, z, height, half width, half height
let CE=null, FL=null;
const lat=(()=>{ const r=mulberry(4127), v=new Float32Array(4096).map(()=>r()); return (x,z)=>v[((z&63)<<6)|(x&63)]; })();
const vn=(x,z)=>{ const a=Math.floor(x), b=Math.floor(z); let u=x-a, v=z-b; u=u*u*(3-2*u); v=v*v*(3-2*v); return lerp(lerp(lat(a,b),lat(a+1,b),u),lerp(lat(a,b+1),lat(a+1,b+1),u),v); };
const fbm=(x,z)=>vn(x,z)*.53+vn(x*2.1+7,z*2.1+3)*.27+vn(x*4.3+1,z*4.3+9)*.14+vn(x*8.9,z*8.9)*.06;
const seg=(x,z,a,b,c,d)=>{ const t=clamp(((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2),0,1); return [hyp(x-a-(c-a)*t,z-b-(d-b)*t),t]; };
function shape(x,z){
  const n=fbm(x*.09+3,z*.09), m=fbm(x*.34,z*.34+5); let c=-2-1.6*n-.9*m, f=-25-9*fbm(x*.035+9,z*.035)-.9*m;
  // pressure ridges: broken ice pushed together, hanging down in jumbled walls
  for(const [a,b,e,g,dp,w] of [[-80,34,-6,27,9,3.4],[-6,27,36,48,7,3.2],[26,-13,82,12,13,4.2],[-80,-22,-34,-14,11,4]]){ const [d]=seg(x,z,a,b,e,g), q=d+(m-.5)*5; c-=dp*(.45+.9*vn(x*.21,z*.21+20))*Math.exp(-((q/w)**2))*(.75+.5*vn(x*.8,z*.8)); }
  f-=11*Math.exp(-(((x-WATER.x)**2+(z-WATER.z)**2)/210)); { const k=sst(5,2.2,hyp(x-CORE.x,z-CORE.z)); c=lerp(c,-3.1,k); } { const k=sst(7,1.5,hyp(x,z)); c=lerp(c,-2.05,k); }
  const B=sst(-35,-41,z+(m-.5)*7+(n-.5)*6);
  if(B>0){ let h=-9, up=-99, dn=99, yc=-15; for(let i=1;i<PATH.length;i++){ const p=PATH[i-1], q=PATH[i], [d,t]=seg(x,z,p[0],p[1],q[0],q[1]), w=lerp(p[3],q[3],t)*(.86+.34*m), u=d/w, y=lerp(p[2],q[2],t), k=u<1?lerp(p[4],q[4],t)*Math.sqrt(1-u*u):-(u-1)*w*1.6; if(k>0){ up=Math.max(up,y+k); dn=Math.min(dn,y-k); } if(k>h){ h=k; yc=y; } }
    if(h<=0){ up=yc+Math.max(h,-5); dn=yc-Math.max(h,-5); } const j=(fbm(x*.5+40,z*.5)-.5)*1.7; c=lerp(c,up+j*(h>0?1:0),B); f=lerp(f,dn-j*(h>0?1:0),B); }
  const e=sst(11,0,Math.min(x-X0,X1-x,Z1-z,z-Z0)+(m-.5)*6); if(e>0){ c=lerp(c,-19,e); f=lerp(f,-13,e); } return [c,f];
}
let OWN=null;
function make(){ if(!OWN){ CE=new Float32Array(NU*NV); FL=new Float32Array(NU*NV); for(let v=0;v<NV;v++) for(let u=0;u<NU;u++){ const q=shape(X0+u*C,Z0+v*C); CE[v*NU+u]=q[0]; FL[v*NU+u]=q[1]; } OWN=[CE,FL]; } CE=OWN[0]; FL=OWN[1]; }
const at=(A,x,z)=>{ const u=clamp((x-X0)/C,0,NU-1.001), v=clamp((z-Z0)/C,0,NV-1.001), a=u|0, b=v|0, k=b*NU+a; return lerp(lerp(A[k],A[k+1],u-a),lerp(A[k+NU],A[k+NU+1],u-a),v-b); };
const ice=(x,z)=>at(CE,x,z), bed=(x,z)=>at(FL,x,z);
/* moves a ball out of the ice and the sea floor. Gives back the direction it was pushed, or null */
const PN=V3();
function push(q,r){
  let hit=null; for(let i=0;i<4;i++){ let any=0; for(const up of [1,0]){ const A=up?CE:FL, y=at(A,q.x,q.z), gx=(at(A,q.x+.5,q.z)-at(A,q.x-.5,q.z)), gz=(at(A,q.x,q.z+.5)-at(A,q.x,q.z-.5)), l=hyp(gx,1,gz), d=(up?y-q.y:q.y-y)/l; if(d<r){ const s=up?1:-1, k=Math.min(r-d,1.2); q.x+=s*gx/l*k; q.y-=s/l*k; q.z+=s*gz/l*k; hit=PN.set(s*gx/l,-s/l,s*gz/l); any=1; } } if(!any) break; } return hit;
}
const inside=(x,y,z,m)=>y<ice(x,z)-m&&y>bed(x,z)+m;
const clear=(a,b)=>{ for(let i=1;i<12;i++){ const t=i/12; if(!inside(lerp(a.x,b.x,t),lerp(a.y,b.y,t),lerp(a.z,b.z,t),t>.8?-.4:.05)) return false; } return true; };

/* ---------- light under water. Every surface uses one shader: daylight through the ice, the headlights, the sonar ring, and the colour of the water in between ---------- */
let NT=null;
function noiseTex(){
  if(NT) return NT; const n=256, r=mulberry(77), P=[...Array(46)].map(()=>[r()*n,r()*n]), H=new Float32Array(n*n), D=new Uint8Array(n*n*4), L=[...Array(4)].map((_,o)=>{ const k=8<<o; return [k,new Float32Array(k*k).map(()=>r())]; });
  const s=([k,v],x,y)=>{ x=x/n*k; y=y/n*k; const a=x|0, b=y|0, u=sst(0,1,x-a), w=sst(0,1,y-b), g=(i,j)=>v[(j%k)*k+i%k]; return lerp(lerp(g(a,b),g(a+1,b),u),lerp(g(a,b+1),g(a+1,b+1),u),w); }, crack=new Float32Array(n*n);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){ let a=1e9,b=1e9; for(const p of P){ let dx=Math.abs(p[0]-x), dy=Math.abs(p[1]-y); if(dx>n/2) dx=n-dx; if(dy>n/2) dy=n-dy; const d=hyp(dx,dy); if(d<a){ b=a; a=d; } else if(d<b) b=d; } const h=s(L[0],x,y)*.5+s(L[1],x,y)*.27+s(L[2],x,y)*.15+s(L[3],x,y)*.08; H[y*n+x]=h+.16*sst(0,9,b-a); crack[y*n+x]=1-sst(0,3.4,b-a); }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const k=(y*n+x)*4, g=(i,j)=>H[((j+n)%n)*n+(i+n)%n]; D[k]=clamp(128+(g(x-1,y)-g(x+1,y))*900,0,255); D[k+1]=clamp(128+(g(x,y-1)-g(x,y+1))*900,0,255); D[k+2]=clamp(H[y*n+x]*230,0,255); D[k+3]=crack[y*n+x]*255; }
  NT=new THREE.DataTexture(D,n,n,THREE.RGBAFormat); NT.wrapS=NT.wrapT=THREE.RepeatWrapping; NT.magFilter=THREE.LinearFilter; NT.minFilter=THREE.LinearMipmapLinearFilter; NT.generateMipmaps=true; NT.anisotropy=4; NT.needsUpdate=true; return NT;
}
const U={t:{value:0},lp:{value:V3()},ld:{value:V3(0,0,1)},lk:{value:1},sp:{value:V3()},sr:{value:0},sk:{value:0},nt:{value:null},co:{value:1},
  dk:{value:0},fg:{value:1},sl:{value:0},sv:{value:0},sd:{value:V3(0,1,0)},
  hf:{value:null},hr:{value:new THREE.Vector4(0,0,1,1)},la:{value:V3()},lb:{value:V3()},oc:{value:Array.from({length:8},()=>new THREE.Vector4(0,999,0,0))},dg:{value:0},vt:{value:[V3(),V3(),V3()]},ht:{value:0}};   // dk: 1 = no daylight; fg: how thick the water is; sl: the crack in the ceiling; sv, sd: sunlight on open ground; hf to oc: heights, lamps and round things, for the rich picture; dg: daylight inside ice; vt, ht: the hot vents, for the heat camera
const WATER_GL=`uniform float t,lk,sr,sk,co,dk,fg,sl,sv,ht; uniform vec3 vt[3];
  // what the heat camera adds: warm water glows orange, in slow rings that run out from the vents
  vec3 warm(vec3 o,vec3 d,float D){ float s=0.; for(int i=0;i<3;i++){ vec3 m=vt[i]-o; float k=clamp(dot(m,d),0.,D); vec3 q=m-d*k; q.y*=q.y<0.?.4:1.2; float r=length(q); s+=(exp(-r*.17)+.9*exp(-r*r*.22))*exp(-length(m)*.017)*(.8+.2*sin(r*1.1-t*1.8)); } return mix(vec3(.95,.30,.05),vec3(1.,.62,.22),min(1.,s))*s*.50*ht; }
  uniform vec3 lp,ld,sp,sd; uniform sampler2D nt;
  float opn(float z){ return mix(.10,1.,smoothstep(-60.,-37.,z))*(1.-dk); }
  vec3 water(vec3 d,float y,float o){ float u=d.y; vec3 c=mix(vec3(.010,.070,.105),vec3(.035,.27,.35),smoothstep(-.75,.12,u)); c=mix(c,vec3(.10,.50,.56),smoothstep(0.,.85,u)); return c*exp(y*.017)*1.08*o*(1.-dk)+vec3(.0012,.006,.010)*dk*min(1.,fg); }`;
/* the rich picture: rays followed through the real shape of the place, light in the water, shadows */
const RAY_GL=`#ifdef HI
  uniform sampler2D hf; uniform vec4 hr,oc[8]; uniform vec3 la,lb; uniform float dg;
#define ign() fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))
  vec2 hgt(vec2 p){ return texture2D(hf,(p-hr.xy)*hr.zw).rg; }
  float clr(vec3 p){ vec2 h=hgt(p.xz); return min(h.x-p.y,p.y-h.y); }
  // a ray from a to b through the real shape of the place: 0 where rock or ice is in the way
  float ray(vec3 a,vec3 b,float j){ vec3 d=b-a; float l=length(d), s=1.; for(int i=0;i<10;i++){ float k=(float(i)+.2+.8*j)/10.5; s=min(s,smoothstep(-.45,.05,clr(a+d*k)+min(.35,k*l*.05))); } return s; }
  // animals and loose ice are round enough to throw round, soft shadows
  float balls(vec3 a,vec3 b){ vec3 d=b-a; float l=length(d), s=1.; d/=l; for(int i=0;i<8;i++){ vec3 m=oc[i].xyz-a; float k=dot(m,d), w=oc[i].w; if(w>0.&&k>w*1.3&&k<l-w*.5) s*=1.-.9*smoothstep(w*1.25,w*.6,length(m-d*k)); } return s; }
  // light scattered toward the eye along the whole ray, summed where it matters most: close to the lamp
  float beam(vec3 o,vec3 d,vec3 p,float D,float j){ float b=dot(p-o,d), h=max(.05,length(o+d*b-p)), a0=atan(-b,h), a1=atan(D-b,h), s=0.; for(int i=0;i<9;i++){ float k=b+h*tan(mix(a0,a1,(float(i)+j)/9.)); vec3 q=o+d*k-p; float r=length(q); s+=smoothstep(.915,.995,dot(q/r,ld))*exp(-r*.085)*smoothstep(.5,2.2,k); } return s*(a1-a0)/9./h; }
  // daylight coming through thin ice, in shafts that sway
  float shafts(vec3 o,vec3 d,float D,float j){ D=min(D,46.); float s=0.; for(int i=0;i<13;i++){ float k=D*(float(i)+j)/13.; vec3 q=o+d*k; vec2 h=hgt(q.xz), u=q.xz+vec2(.22,.16)*q.y; float n=texture2D(nt,u*.031+t*.0035).b*texture2D(nt,u*.047-t*.0045).b; s+=smoothstep(.27,.50,n)*smoothstep(-6.5,-1.8,h.x)*exp(q.y*.05-k*.030)*opn(q.z)*step(q.y,h.x)*smoothstep(0.,3.,k); } return s*D/13.; }
  vec3 air(vec3 o,vec3 d,float D){ float j=ign(); vec3 c=vec3(0.); if(lk>.01) c+=vec3(.95,.97,.86)*(beam(o,d,la,D,.5)+beam(o,d,lb,D,.5))*lk*.20*min(1.,fg+.25); if(dk<.5) c+=vec3(.20,.62,.60)*shafts(o,d,D,.38+.24*j)*.046; return c; }
#endif
`;
const VERT=`attribute vec4 col; attribute float wt; varying vec3 wp,wn,lpos; varying vec4 vc; uniform float am; ${WATER_GL}
#ifdef INST
attribute vec4 ip;
#endif
void main(){ vec3 p=position, n=normal; float ph=0., a=am;
#ifdef INST
  ph=ip.x; a*=ip.y;
#endif
#ifdef SWIM
  p.x+=sin(p.z*KW+t*SP+ph)*a*wt;
#endif
#ifdef FLAP
  p.y+=sin(t*7.+ph)*a*wt; p.z-=cos(t*7.+ph)*a*wt*.4;
#endif
#ifdef JELLY
  if(wt>=0.){ float q=sin(t*1.7+ph-p.y*1.1); p.xz*=1.+.17*q*wt; p.y+=q*.05*wt; } else { p.x+=sin(t*.9+ph+p.y*1.2+p.z*4.)*.24*wt; p.z+=cos(t*.75+ph+p.y*1.05+p.x*4.)*.24*wt; }
#endif
#ifdef LEGS
  { float q=sin(t*2.2+wt*2.4)*a*step(.01,wt); float c=cos(q*.22), s=sin(q*.22); p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c); p.y+=max(0.,cos(t*2.2+wt*2.4))*a*.05*step(.01,wt); }
#endif
#ifdef ANEM
  { float o=ip.y; p.y*=mix(.4,1.,o); p.xz*=mix(1.,mix(.35,1.,o),step(.01,wt)); p.x+=sin(t*1.1+ph+p.z*9.)*.14*wt*o; p.z+=cos(t*.9+ph+p.x*9.)*.14*wt*o; }
#endif
  vc=col; lpos=p;
#ifdef INST
  mat4 M=modelMatrix*instanceMatrix; vc.rgb*=ip.z;
#else
  mat4 M=modelMatrix;
#endif
  vec4 w=M*vec4(p,1.); wp=w.xyz; wn=normalize(mat3(M)*n); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG=`varying vec3 wp,wn,lpos; varying vec4 vc; uniform float gl,op; ${WATER_GL} ${'\n'}${RAY_GL}
  void main(){ vec3 V=wp-cameraPosition; float D=length(V); V/=D; vec3 n=normalize(wn);
#ifdef TWO
    if(dot(n,V)>0.) n=-n;
#endif
    vec3 alb=vc.rgb, em=vec3(0.); float g=gl, o=opn(wp.z), day=exp(wp.y*.02)*o;
#ifdef ROCK
    if(dk<.5&&wp.y>-2.6&&length(wp.xz)<1.5) discard; if(sl>.5&&wp.y>-6.&&abs(wp.x+sin(wp.z*.5)*.5)<1.7*(1.-wp.z*wp.z/400.)) discard;
    vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; vec3 q=wp*.085, q2=wp*.42; vec4 a=texture2D(nt,q.yz)*w.x+texture2D(nt,q.xz)*w.y+texture2D(nt,q.xy)*w.z, b=texture2D(nt,q2.yz)*w.x+texture2D(nt,q2.xz)*w.y+texture2D(nt,q2.xy)*w.z; vec2 k=(a.rg-.502)*2.1+(b.rg-.502)*1.3;
    n=normalize(n+vec3(0.,k)*w.x+vec3(k.x,0.,k.y)*w.y+vec3(k,0.)*w.z);
#ifdef ICE
    float th=vc.a, h=a.b*.65+b.b*.35; alb*=.55+.75*h; float ck=max(a.a*smoothstep(.35,.75,b.b),b.a*.22*smoothstep(.5,.8,a.b));
    em=(vec3(.02,.30,.36)*(.35+1.25*h*h)+vec3(.20,.72,.74)*pow(h,3.)*1.5+vec3(.30,.75,.78)*ck*.32)*th*day; em+=vec3(.012,.115,.235)*(.25+1.5*h*h)*(1.-o)*(.7+ck*1.2)*(1.-dk*.9);   // old glacier ice glows deep blue
    float al=smoothstep(.52,.72,a.b)*smoothstep(-9.,-3.,wp.y)*o; alb=mix(alb,vec3(.40,.30,.10),al*.55); em*=1.-al*.45; g=.5;
#ifdef HI
    // look into the ice: cracks and bubbles at four depths under the surface, seen along the bent ray
    { vec3 rv=refract(V,normalize(wn+(n-wn)*.6),.76), rc=vec3(0.); float ld0=dot(wp-lp,ld), pr=length(wp-lp-ld*ld0), e=max(0.,pr-ld0*.30); vec3 hl=lk*step(0.,ld0)*exp(-e*vec3(2.6,.85,.55))*exp(-ld0*.075)*2.2/(1.+ld0*.05)*vec3(.55,.95,1.);
      for(int i=1;i<5;i++){ float f=float(i)*.42; vec3 z=wp+rv*f; vec2 u=w.y>w.x&&w.y>w.z?z.xz:w.x>w.z?z.yz:z.xy; vec4 s1=texture2D(nt,u*(.30+f*.05)), s2=texture2D(nt,u*1.3+f); rc+=(s1.a*.75+smoothstep(.66,.82,s2.b)*.5+.10*s1.b)*exp(-f*vec3(1.9,.55,.38)); }
      em+=rc*(hl*.30+vec3(.10,.42,.50)*th*day*.34+vec3(.05,.30,.55)*dg*exp(wp.y*.013)*.55); em*=mix(1.,.62,day*(1.-dk)); em+=hl*vec3(.05,.24,.34)*(.5+h)*(1.-.55*day); em+=vec3(.015,.10,.20)*dg*exp(wp.y*.013)*(.4+h*h*2.); g=.9; }
#endif
    float rh=length(wp.xz); em+=vec3(.75,1.,1.)*exp(-rh*rh*.16)*.5*(.45+.7*h)*(1.-dk);
#else
    float h=a.b*.6+b.b*.4; alb*=.5+.95*h; alb=mix(alb,alb*vec3(1.25,1.05,.8),b.a*.3);
    float rf=max(0.,texture2D(nt,wp.xz*.05+t*.004).b*texture2D(nt,wp.xz*.043-t*.005).b*4.-1.1); alb*=1.+rf*.5*o;
#endif
#endif
#ifdef SUB
#ifdef HI
    { vec2 pl=abs(fract(vec2(lpos.z*2.4,atan(lpos.y,lpos.x)*1.9))-.5); float ln=smoothstep(.485,.497,max(pl.x,pl.y)); float wr=texture2D(nt,vec2(lpos.z*.9+lpos.x,lpos.y*1.1)).b; if(vc.a<.1){ alb*=1.-.30*ln*step(.3,alb.b); alb*=.90+.16*wr; } }   // panel lines, and a hull that has been used
#endif
#endif
    vec3 c=alb*(mix(vec3(.02,.09,.12),vec3(.22,.62,.66),n.y*.5+.5)*day+vec3(.030,.066,.090)*(1.-.6*dk)+vec3(1.,.97,.92)*sv*max(0.,dot(n,sd))
#ifdef SNOW
#ifdef HI
      *mix(1.,ray(wp+n*.5,wp+n*.5+sd*26.,ign()),smoothstep(92.,60.,max(abs(wp.x),abs(wp.z))))*balls(wp,wp+sd*90.)
#endif
#endif
      );
#ifdef SNOW
    c+=alb*vec3(.10,.24,.42)*sv*(.25+.75*max(0.,.55-dot(n,sd))); c+=vec3(.03,.22,.42)*vc.a*sv; g=.35;   // sunlight that went into the ice comes out blue
#endif
    float hr=length(wp.xz-vec2(0.,0.)); c+=alb*vec3(.55,.95,.95)*exp(-hr*hr/(9.+wp.y*wp.y*.035))*max(0.,n.y)*exp(wp.y*.035)*.9*(1.-dk);
    vec3 L=wp-lp; float ld2=length(L); L/=ld2; float cs=dot(L,ld), cone=smoothstep(.70,.94,cs)+.20*smoothstep(.0,.9,cs), att=lk*(1.35+2.1*dk)*cone*1.45*(ld2*ld2+.6)/(ld2*ld2+9.+42.*dk)/(1.+ld2*ld2*.0034) ; float df=max(0.,dot(n,-L));
#ifdef HI
    float sh=1.; if(att>.004){
#ifndef SUB
    sh=balls(wp+n*.1,lp); sh*=ray(wp+n*.25,lp,ign());
#endif
    } att*=sh;
#endif
#ifdef THIN
    df=.35+.65*df;
#ifdef HI
    df+=1.1*pow(max(0.,dot(V,-L)),3.)+.5*max(0.,dot(n,L)); em+=alb*vec3(.5,.95,.95)*day*pow(max(0.,V.y),2.)*.55;   // light from behind shines through soft bodies
#endif
#endif
#ifdef WAX
    alb*=.72;
#ifdef HI
    { float e=max(0.,length(wp-lp-ld*dot(wp-lp,ld))-dot(wp-lp,ld)*.28); em+=alb*lk*step(0.,dot(wp-lp,ld))*exp(-e*vec3(.9,1.5,2.6))*vec3(1.,.72,.45)*.34*exp(-ld2*.07); df=.18+.82*df; }
#endif
#endif
    vec3 lc=vec3(1.32,1.,.86)*exp(-ld2*vec3(.020,.008,.008)); c+=alb*lc*att*df*1.5; vec3 hv=normalize(-L-V); c+=lc*att*g*pow(max(0.,dot(n,hv)),46.)*1.4;
#ifdef COMB
    { float r=fract(lpos.y*2.2-t*.55+lpos.x); vec3 rb=clamp(abs(fract(r+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); em+=rb*vc.a*(att*1.6+.18*day); }
#else
#if !defined(ICE) && !defined(SNOW)
    em+=vc.rgb*vc.a;
#endif
#endif
#ifdef SUB
    c+=(alb*vec3(.30,.33,.33)*(.55+.45*n.y)+vec3(.10,.22,.24)*pow(1.-abs(dot(n,V)),3.))*(1.-dk*.3);
#endif
#ifdef HI
#ifdef SUB
    { // what the hull mirrors, found by following the ray until it meets ice or rock
      vec3 rd=reflect(V,n), z=wp+rd*.6; float hit=0., st=.8; for(int i=0;i<9;i++){ if(clr(z)<0.){ hit=1.; break; } z+=rd*st; st*=1.32; } float fr=.09+.91*pow(1.-max(0.,dot(n,-V)),4.); float dk1=1.-smoothstep(.12,.45,dot(alb,vec3(.34))); fr=mix(fr,min(1.,fr*2.6),dk1); vec3 m=z-lp; float ml=length(m); vec3 rc=water(rd,z.y,o)*2.2; if(hit>.5){ float up=step(0.,rd.y); rc=mix(vec3(.16,.17,.16),vec3(.45,.72,.78),up)*(exp(z.y*.02)*opn(z.z)*mix(.35,1.1,up)+lk*smoothstep(.8,.97,dot(m/ml,ld))*14./(9.+ml*ml))*exp(-length(z-wp)*vec3(.058,.024,.0205)); } c+=alb*vec3(.10,.32,.52)*dg*(.6+.4*n.y)*.55*exp(wp.y*.013); rc+=dg*vec3(.05,.20,.34)*exp(wp.y*.013); c=mix(c,c*.72,fr)+rc*min(1.,fr*1.7+.05)*(.5+.5*g); vec3 s0=normalize(vec3(.25,1.,.2)-V); c+=(vec3(.55,.95,1.)*o*exp(wp.y*.03)+dg*vec3(.3,.7,1.)*exp(wp.y*.013))*(pow(max(0.,dot(n,s0)),90.)*1.5+pow(max(0.,dot(n,s0)),14.)*.16); }
#endif
#ifdef ICE
    { float fr=pow(1.-max(0.,dot(n,-V)),4.); c+=fr*(water(reflect(V,n),wp.y,o)*1.3+vec3(.03,.12,.2)*dg*exp(wp.y*.013)); float sp1=pow(texture2D(nt,wp.xz*2.3+V.xy*.35).b*texture2D(nt,wp.yz*2.9-V.xz*.35).b*1.9,14.); c+=vec3(.8,.97,1.)*min(3.,sp1)*(att*3.+day*.10+dg*.08); }
#endif
#ifdef SNOW
    { vec3 hs=normalize(sd-V); float sp1=pow(texture2D(nt,wp.xz*1.7+V.xy*.5).b*texture2D(nt,wp.xz*2.3-V.zx*.4).b*2.05,16.); c+=vec3(.9,.97,1.)*min(5.,sp1)*sv*max(0.,dot(n,sd))*pow(max(0.,dot(n,hs)),3.)*2.; }
#endif
#endif
    c+=em; if(sk>0.){ float r=length(wp-sp), b=sr-r, ring=exp(-b*b*1.1), tr=step(0.,b)*exp(-b*mix(.10,.055,dk)); float ln=smoothstep(.86,1.,abs(fract(r*.4)*2.-1.)); c+=vec3(.25,.95,1.)*(ring*1.1+tr*(.05+.34*ln))*sk; }
    vec3 T=exp(-D*fg*vec3(.058,.024,.0205)); float oa=op;
#ifdef THIN
    if(op<1.){ float fr=1.-abs(dot(n,V)); oa=mix(op*.38,1.,fr*fr); c*=.62+.7*fr; }
#endif
    c=c*T+water(V,mix(cameraPosition.y,wp.y,.5),mix(co,o,.6))*(1.-T);
#ifdef HI
    if(fg>0.) c+=air(cameraPosition,V,D);
#endif
    if(ht>0.) c+=warm(cameraPosition,V,D);
    gl_FragColor=vec4(c,oa); }`;
let HI=false;
/* the heights of ceiling and floor as a picture, so that light rays can be followed through the place */
let HMAP=null;
function heights(ce,fl,nu,nv,x0,z0,c){
  const k=THREE.DataUtils.toHalfFloat, n=nu*nv, a=new Uint16Array(n*4); for(let i=0;i<n;i++){ a[i*4]=k(clamp(ce[i],-900,900)); a[i*4+1]=k(clamp(fl[i],-900,900)); a[i*4+3]=k(1); }
  if(HMAP) HMAP.dispose(); const q=HMAP=new THREE.DataTexture(a,nu,nv,THREE.RGBAFormat,THREE.HalfFloatType); q.minFilter=q.magFilter=THREE.LinearFilter; q.wrapS=q.wrapT=THREE.ClampToEdgeWrapping; q.needsUpdate=true; U.hf.value=q; U.hr.value.set(x0-c*.5,z0-c*.5,1/(nu*c),1/(nv*c));
}
/* the nearest round things in front of the lamps, for their shadows. L: [x,y,z,r] */
function casters(L){ const p=U.lp.value, d=U.ld.value, S8=U.oc.value, A=[]; for(const q of L){ const x=q[0]-p.x, y=q[1]-p.y, z=q[2]-p.z, l=hyp(x,y,z), f=(x*d.x+y*d.y+z*d.z)/(l||1); if(l<26&&l>q[3]&&f>.55) A.push([q[3]*q[3]/l,q]); } A.sort((a,b)=>b[0]-a[0]); for(let i=0;i<8;i++) A[i]?S8[i].set(...A[i][1]):S8[i].set(0,999,0,0); }
const lamps=sub=>{ const [x,y,z]=sub.lamp; U.la.value.set(-x,y,z).applyMatrix4(sub.matrixWorld); U.lb.value.set(x,y,z).applyMatrix4(sub.matrixWorld); };
/* the water itself, all around */
function sky3(g){ const m=new THREE.Mesh(new THREE.SphereGeometry(300,32,20),new THREE.ShaderMaterial({defines:HI?{HI:''}:{},uniforms:U,side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.); gl_Position=p; }',fragmentShader:`varying vec3 d; ${WATER_GL} ${'\n'}${RAY_GL} void main(){ vec3 q=normalize(d), c=water(q,cameraPosition.y,co);
#ifdef HI
  if(fg>0.) c+=air(cameraPosition,q,60.);
#endif
  if(ht>0.) c+=warm(cameraPosition,q,90.);
  gl_FragColor=vec4(c,1.); }`})); m.frustumCulled=false; m.renderOrder=-40; g.add(m); return m; }
function mat(o){ o=o||{}; const d={}; if(HI) d.HI=''; for(const k of o.d||[]) d[k]=''; if(o.inst) d.INST=''; if(d.SWIM==='') { d.KW=(o.kw||3).toFixed(2); d.SP=(o.sp||6).toFixed(2); }
  return new THREE.ShaderMaterial({defines:d,uniforms:Object.assign({am:{value:o.am==null?1:o.am},gl:{value:o.gl||.25},op:{value:o.op||1}},U),vertexShader:VERT,fragmentShader:FRAG,transparent:!!o.op,depthWrite:!o.op||!!o.dw,side:o.two?THREE.DoubleSide:THREE.FrontSide}); }

/* ---------- building models out of simple parts, joined into one mesh each ---------- */
const col=h=>{ const c=new THREE.Color(h); return [c.r,c.g,c.b]; };
/* part: geometry, colour, [x,y,z], [rx,ry,rz], [sx,sy,sz], glow, w = how much it bends (a number, or a function of the point) */
const pt=(g,c,p,r,s,e,w)=>({g,c:typeof c==='function'?c:col(c),m:new THREE.Matrix4().compose(V3(...(p||[0,0,0])),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r||[0,0,0]))),V3(...(s||[1,1,1]))),e:e||0,w:w||0});
function join(L){
  const gs=L.map(q=>{ const g=q.g.index?q.g.toNonIndexed():q.g; g.applyMatrix4(q.m); return g; }), n=gs.reduce((a,g)=>a+g.attributes.position.count,0), P=new Float32Array(n*3), N=new Float32Array(n*3), F=new Float32Array(n*4), W=new Float32Array(n), v=V3(); let o=0;
  gs.forEach((g,i)=>{ const q=L[i], A=g.attributes; P.set(A.position.array,o*3); N.set(A.normal.array,o*3); for(let k=0;k<A.position.count;k++){ v.fromBufferAttribute(A.position,k); const c=typeof q.c==='function'?q.c(v):q.c; F[(o+k)*4]=c[0]; F[(o+k)*4+1]=c[1]; F[(o+k)*4+2]=c[2]; F[(o+k)*4+3]=q.e; W[o+k]=typeof q.w==='function'?q.w(v):q.w; } o+=A.position.count; g.dispose(); });
  const G=new THREE.BufferGeometry(); G.setAttribute('position',new THREE.BufferAttribute(P,3)); G.setAttribute('normal',new THREE.BufferAttribute(N,3)); G.setAttribute('col',new THREE.BufferAttribute(F,4)); G.setAttribute('wt',new THREE.BufferAttribute(W,1)); return G;
}
/* a smooth body along z: rows of [z, width, height, y] */
const smooth=(R,k)=>{ const o=[], m=R.length, cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))); for(let i=0;i<m-1;i++) for(let j=0;j<k;j++){ const a=R[Math.max(0,i-1)], b=R[i], c=R[i+1], d=R[Math.min(m-1,i+2)], t=j/k; o.push(b.map((_,q)=>q===0?lerp(b[0],c[0],t):cr(a[q]||0,b[q]||0,c[q]||0,d[q]||0,t))); } o.push(R[m-1]); return o; };
function loft(R,n,k){ n=n||14; if(k) R=smooth(R.map(q=>[q[0],q[1],q[2],q[3]||0]),k).map(q=>[q[0],Math.max(.001,q[1]),Math.max(.001,q[2]),q[3]]); const p=[], ix=[], m=R.length; for(const [z,w,h,y] of R) for(let i=0;i<=n;i++){ const a=i/n*TAU; p.push(Math.cos(a)*w,Math.sin(a)*h+(y||0),z); } for(let j=0;j<m-1;j++) for(let i=0;i<n;i++){ const a=j*(n+1)+i, b=a+n+1; ix.push(a,a+1,b,a+1,b+1,b); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(ix); if(R[m-1][0]<R[0][0]) for(let i=0;i<ix.length;i+=3){ const t=ix[i]; ix[i]=ix[i+1]; ix[i+1]=t; } g.setIndex(ix); g.computeVertexNormals(); return g; }
const Sph=(r,a,b)=>new THREE.SphereGeometry(r,a||14,b||10), Cyl=(a,b,h,n,o)=>new THREE.CylinderGeometry(a,b,h,n||12,1,!!o), Cone=(r,h,n)=>new THREE.ConeGeometry(r,h,n||8), Box=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
const bar=(a,b,r,c,e,w,r2)=>{ const A=V3(...a), B=V3(...b), q=new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),B.clone().sub(A).normalize()), g=Cyl(r2==null?r:r2,r,A.distanceTo(B),7); return {g,c:col(c),m:new THREE.Matrix4().compose(A.lerp(B,.5),q,V3(1,1,1)),e:e||0,w:w||0}; };
const fin=pts=>{ const s=new THREE.Shape(); pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p)); return new THREE.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}); };

function minnow(){
  const hull=[], dark=0x4a5560, or=0xf06a24; hull.push(pt(loft([[-1.12,.2,.2],[-1.05,.34,.34],[-.8,.44,.44],[-.4,.5,.5],[.4,.5,.5],[.72,.48,.48],[.86,.45,.45]],28),0xf2f1ea));
  hull.push(pt(Sph(.45,28,14),0x12222c,[0,0,.84],[0,0,0],[1,1,.82]),pt(new THREE.TorusGeometry(.462,.035,8,32),dark,[0,0,.86]));
  for(const z of [-.52,.5]) hull.push(pt(Cyl(.508,.508,.13,32,1),or,[0,0,z],[Math.PI/2,0,0]));
  hull.push(pt(Cyl(.17,.2,.3,20),0xf2f1ea,[0,.6,-.05]),pt(Cyl(.175,.175,.05,20),or,[0,.75,-.05]),pt(Cyl(.03,.03,.2,8),dark,[0,.84,-.16]));
  hull.push(pt(new THREE.TorusGeometry(.47,.075,12,32),dark,[0,0,-1.32],[0,0,0],[1,1,2.1])); for(let i=0;i<4;i++){ const a=i*Math.PI/2+Math.PI/4; hull.push(bar([Math.cos(a)*.2,Math.sin(a)*.2,-1.06],[Math.cos(a)*.47,Math.sin(a)*.47,-1.3],.035,dark)); }
  for(const s of [-1,1]){ hull.push(bar([s*.36,-.62,-.72],[s*.36,-.62,.72],.05,dark),bar([s*.36,-.62,-.45],[s*.28,-.36,-.45],.032,dark),bar([s*.36,-.62,.45],[s*.28,-.36,.45],.032,dark)); hull.push(bar([s*.38,.24,.6],[s*.62,.34,.92],.03,dark),pt(Cyl(.1,.075,.16,16),dark,[s*.63,.34,.95],[Math.PI/2,0,0]),pt(Sph(.085,14,8),0xfff6dc,[s*.63,.34,1.02],[0,0,0],[1,1,.5],1.5)); hull.push(pt(Cyl(.11,.11,.24,14,1),dark,[s*.56,0,-.1]),pt(Box(.16,.03,.05),dark,[s*.5,0,-.1])); }
  hull.push(pt(Box(.012,.12,.5),or,[.503,.02,-.02]),pt(Box(.012,.12,.5),or,[-.503,.02,-.02]));
  // bolted frames, weld seams, handles, thruster guards, running lights, camera and a sensor mast
  hull.push(pt(new THREE.TorusGeometry(.40,.016,6,40),0xc8ccd0,[0,0,1.0])); for(let i=0;i<14;i++){ const a=i/14*TAU; hull.push(pt(Sph(.016,6,5),0xd8dcde,[Math.cos(a)*.462,Math.sin(a)*.462,.895])); }
  for(const z of [-.3,.02,.33]) hull.push(pt(new THREE.TorusGeometry(.5,.006,5,40),0x8a929a,[0,0,z]));
  for(const s of [-1,1]){ hull.push(bar([s*.20,.50,.34],[s*.20,.50,-.40],.013,0xc8ccd0)); for(const z of [.34,-.03,-.40]) hull.push(bar([s*.20,.50,z],[s*.18,.45,z],.011,0xc8ccd0)); hull.push(pt(new THREE.TorusGeometry(.115,.014,6,20),or,[s*.56,.12,-.1],[Math.PI/2,0,0]),pt(new THREE.TorusGeometry(.115,.014,6,20),or,[s*.56,-.12,-.1],[Math.PI/2,0,0]),pt(Sph(.026,10,8),s<0?0xff3a3a:0x3aff7a,[s*.47,.2,-.66],0,0,1.6),pt(Cyl(.055,.055,.62,14),0xe8c028,[s*.30,-.47,-.02],[Math.PI/2,0,0]),pt(Sph(.055,10,8),0xe8c028,[s*.30,-.47,.29])); hull.push(bar([s*.63,.42,.95],[s*.63,.42,1.05],.09,dark)); }
  hull.push(pt(Cyl(.07,.07,.12,16),dark,[0,-.52,.62],[Math.PI/2,0,0]),pt(Sph(.055,12,8),0x0a1418,[0,-.52,.69]),pt(Sph(.024,10,8),0xffffff,[0,.95,-.16],0,0,1.8),pt(new THREE.TorusGeometry(.10,.012,6,20),0xc8ccd0,[0,.80,.06],[Math.PI/2,0,0]),bar([.09,.72,-.18],[.09,1.02,-.2],.007,0xc8ccd0));
  const prop=[pt(Sph(.09,12,8),dark)]; for(let i=0;i<3;i++) prop.push(pt(Box(.36,.12,.02),0xc8ccd0,[Math.cos(i*TAU/3)*.2,Math.sin(i*TAU/3)*.2,0],[.5,0,i*TAU/3]));
  const drill=[pt(Cyl(.06,.06,1.5,16),0xc8ccd0,[0,.75,0]),pt(Cyl(.075,.075,.07,16),or,[0,1.48,0])]; for(let i=0;i<9;i++) drill.push(pt(new THREE.TorusGeometry(.07,.014,5,16),0x8a929a,[0,.12+i*.15,0],[Math.PI/2+.25,0,0]));
  return {hull:join(hull),prop:join(prop),drill:join(drill),at:[[0,0,-1.3]],lamp:[.63,.34,1.02],lp:[0,.2,.9]};
}
/* Pike, the sub for other worlds: the shape of the Titan submarine that NASA studied (sub.js), painted, with lamps, propellers and fittings added */
function shell(){
  const q=window.SLSub, b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer, P=new Int16Array(b(q.p)), N=new Int8Array(b(q.n)), k=new Uint8Array(b(q.k)), I=new Uint16Array(b(q.i)), n=k.length, p=new Float32Array(n*3), m=new Float32Array(n*3); for(let i=0;i<n*3;i++){ p[i]=P[i]/32767*q.s; m[i]=N[i]/127; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('normal',new THREE.BufferAttribute(m,3)); g.setAttribute('kind',new THREE.BufferAttribute(new Float32Array(k),1)); g.setIndex(new THREE.BufferAttribute(I,1)); return g;
}
const PAINT=[[.93,.92,.88],[.80,.82,.82],[.92,.40,.12],[.22,.27,.31],[.20,.25,.29],[.30,.35,.39],[.93,.92,.88]];   // hull, fin and mast, tail, belly lamps, nose, pods, tail cone
function pike(){
  const L=[], A=[], dark=0x39434c, or=0xf06a24, o=[.92,.40,.12], LX=.46, LY=.02, LZ=1.42;
  if(window.SLSub){ const g=shell().toNonIndexed(), kd=g.attributes.kind.array; let i=0; L.push(pt(g,v=>{ const c=kd[i++]; if(c===0&&(Math.abs(v.z-1.02)<.05||Math.abs(v.z+1.25)<.05)) return o; if(c===0&&v.z>1.62) return PAINT[4]; if(c===1&&v.y>.80) return o; if(c===1&&v.y<.60&&v.y>.30&&v.z<.55) return [.08,.12,.18]; return PAINT[c]; })); }
  else L.push(pt(loft([[-2.1,.1,.1],[-1.5,.3,.3],[-1,.38,.3],[1,.38,.3],[1.5,.3,.28],[2,.02,.02]],24),0xf2f1ea));
  for(const s of [-1,1]){
    L.push(bar([s*.30,LY,LZ-.12],[s*LX,LY,LZ-.06],.028,dark),pt(Cyl(.085,.06,.17,16),dark,[s*LX,LY,LZ-.07],[Math.PI/2,0,0]),pt(Sph(.072,14,8),0xfff6dc,[s*LX,LY,LZ],[0,0,0],[1,1,.5],1.5));
    // grab rails, a cable run, small thrusters for going sideways, and running lights
    L.push(bar([s*.24,.29,.7],[s*.24,.29,-.9],.012,0xc8ccd0)); for(const z of [.7,.17,-.36,-.9]) L.push(bar([s*.24,.29,z],[s*.24,.22,z],.010,0xc8ccd0));
    for(const z of [.82,-1.05]) L.push(pt(new THREE.TorusGeometry(.075,.018,8,20),dark,[s*.375,.02,z],[0,Math.PI/2,0]),pt(Cyl(.02,.02,.05,8),0xc8ccd0,[s*.375,.02,z],[0,0,Math.PI/2]));
    L.push(pt(Sph(.022,10,8),s<0?0xff3a3a:0x3aff7a,[s*.39,.12,.3],0,0,1.6));
  }
  for(const z of [1.35,-1.5]) L.push(pt(new THREE.TorusGeometry(.03,.009,6,16),0xc8ccd0,[0,z>0?.27:.36,z],[0,Math.PI/2,0]));
  L.push(pt(Sph(.028,10,8),0xffffff,[0,1.04,.72],0,0,1.8));
  const prop=[pt(Sph(.03,10,6),dark)]; for(let i=0;i<3;i++) prop.push(pt(Box(.10,.035,.008),0xc8ccd0,[Math.cos(i*TAU/3)*.055,Math.sin(i*TAU/3)*.055,0],[.5,0,i*TAU/3]));
  return {hull:join(L),prop:join(prop),drill:null,at:[-1,1].flatMap(x=>[-1,1].map(y=>[x*.335,y*.335,-1.99])),lamp:[LX,LY,LZ],lp:[0,.06,1.4]};
}
const seal=()=>{ const t=v=>clamp((.35-v.z)/1.7,0,1)**2, sp=v=>{ const n=vn(v.x*9+20,v.z*9+v.y*7+20), b=sst(.12,-.22,v.y); return n>.66?[.62,.64,.62]:[lerp(.17,.55,b),lerp(.19,.56,b),lerp(.22,.55,b)]; };
  return join([pt(loft([[1.42,.03,.03,.04],[1.36,.11,.1,.04],[1.2,.16,.155,.05],[1,.18,.18,.04],[.75,.27,.26,0],[.35,.41,.38,0],[-.15,.42,.38,0],[-.6,.31,.28,0],[-1,.17,.15,0],[-1.25,.09,.07,0],[-1.32,.02,.02,0]],24,low()?2:5),sp,0,0,0,0,t),
    ...[-1,1].flatMap(s=>[pt(Sph(.03,8,6),0x050505,[s*.12,.13,1.24]),pt(loft([[0,.05,.05],[-.2,.1,.03],[-.42,.05,.015],[-.46,.01,.01]],8),0x23272b,[s*.37,-.16,.5],[0,s*-.75,s*.3]),pt(loft([[0,.05,.03],[-.2,.11,.02],[-.42,.14,.012],[-.44,.02,.01]],8),0x23272b,[s*.06,0,-1.2],[0,s*.28,0],0,0,1.1)])]); };
const penguin=()=>{ const c=v=>v.y<-.04-.02*v.z&&v.z<.42?[.95,.95,.92]:v.z>.4&&v.z<.52&&v.y<.03&&Math.abs(v.x)>.04?[1,.62,.12]:[.06,.07,.09];
  return join([pt(loft([[.82,.008,.008,0],[.66,.03,.025,.01],[.6,.075,.075,.015],[.48,.095,.095,.01],[.38,.11,.105,0],[.2,.17,.16,0],[-.1,.2,.18,0],[-.35,.15,.13,0],[-.52,.06,.05,0],[-.62,.01,.01,0]],20,low()?2:5),c),...[-1,1].flatMap(s=>[pt(loft([[0,.03,.05],[.18,.02,.07],[.4,.012,.045],[.44,.005,.01]].map(r=>[r[0],r[2],r[1]]),8),0x101318,[s*.15,0,.2],[0,s*1.95,0],0,0,v=>Math.max(0,Math.abs(v.x)-.14)*1.3),pt(Box(.06,.02,.16),0x1c1c1e,[s*.07,-.05,-.62])])]); };
const fish=()=>{ const t=v=>clamp((.1-v.z)*3.2,0,1), c=v=>{ const b=v.y<-.01?[.80,.88,.9]:[.42,.50,.48]; return vn(v.z*40+9,v.y*30)>.68?[b[0]*.6,b[1]*.62,b[2]*.6]:b; }; return join([pt(loft([[.15,.004,.004],[.125,.016,.018],[.07,.026,.03],[0,.024,.03],[-.07,.012,.016],[-.12,.005,.009]],10,2),c,0,0,0,0,t),pt(fin([[0,0],[-.05,.032],[-.045,0],[-.05,-.032]]),0x9fb0b0,[.01,0,-.115],[0,-Math.PI/2,0],0,0,1),pt(fin([[.05,0],[-.08,0],[-.05,.022],[.02,.026]]),0x8a9c9c,[.01,.024,0],[0,-Math.PI/2,0],0,0,.4),...[-1,1].map(s=>pt(Sph(.007,6,5),0x050505,[s*.02,.008,.11]))]); };
const krill=()=>join([pt(loft([[.05,.002,.002],[.035,.007,.008],[.01,.008,.009],[-.02,.005,.006],[-.045,.002,.003]],6),0xf0a08a,0,0,0,.12),pt(Sph(.006,6,4),0x100808,[.006,.004,.04]),pt(Sph(.006,6,4),0x100808,[-.006,.004,.04]),pt(Box(.012,.002,.02),0xf0b8a0,[0,0,-.055])]);
function jelly(){ const L=[], pr=[[0,.5],[.2,.48],[.38,.38],[.5,.2],[.54,.02],[.5,-.03]]; const pv=smooth(pr,4).map(p=>new THREE.Vector2(...p)); L.push(pt(new THREE.LatheGeometry(pv,40),0xd8b8a8,0,0,0,.03,v=>clamp(hyp(v.x,v.z)*1.6,0,1))); L.push(pt(Sph(.3,18,10),0xc05a30,[0,.14,0],0,[1,.55,1],.05,.35));
  for(let i=0;i<14;i++){ const a=i/14*TAU, r=.38, n=9; for(let j=0;j<n;j++){ const y0=-j*.52, y1=y0-.55; const q=bar([Math.cos(a)*r,y0,Math.sin(a)*r],[Math.cos(a+.05)*r*.96,y1,Math.sin(a+.05)*r*.96],.016-.0014*j,0xe0b8a0,.05); q.w=v=>Math.min(-.02,v.y*.3); L.push(q); } }
  for(let i=0;i<4;i++){ const a=i*Math.PI/2; for(let j=0;j<4;j++) L.push(pt(Sph(.13-.022*j,8,6),0xcf7a50,[Math.cos(a)*.14,-.1-.26*j,Math.sin(a)*.14],0,[1,1.5,1],.03,v=>Math.min(-.02,v.y*.2))); } return join(L); }
const comb=()=>{ const L=[pt(Sph(.14,18,14),0x9fd0d8,0,0,[1,1.45,1])]; for(let i=0;i<8;i++){ const a=i/8*TAU; for(let j=0;j<22;j++){ const th=-1.05+j*.1, r=.143*Math.cos(th); L.push(pt(Box(.026,.006,.012),0xffffff,[Math.cos(a)*r,Math.sin(th)*.207,Math.sin(a)*r],[0,-a+Math.PI/2,0],0,1)); } } return join(L); };
const spider=()=>{ const L=[pt(loft([[.09,.012,.012],[.05,.02,.02],[-.05,.018,.018],[-.09,.008,.008]],8),0xd8843c),bar([0,0,.08],[0,-.02,.17],.012,0xd8843c)]; for(let i=0;i<4;i++) for(const s of [-1,1]){ const a=(.62-.41*i)*1.25, x=s*Math.cos(a), z=Math.sin(a), w=.4+i+(s>0?.5:0); L.push(bar([x*.02,0,.045-.03*i],[x*.16,.13,z*.16],.008,0xe0944a,0,w),bar([x*.16,.13,z*.16],[x*.27,.05,z*.27],.0065,0xd8843c,0,w),bar([x*.27,.05,z*.27],[x*.33,-.1,z*.33],.005,0xc87030,0,w)); } return join(L); };
const sponge=()=>{ const pr=[[.3,0],[.46,.25],[.5,.7],[.44,1.2],[.36,1.6],[.28,1.62],[.33,1.2],[.36,.7],[.2,.35]], g=new THREE.LatheGeometry(smooth(pr,4).map(p=>new THREE.Vector2(...p)),36), P=g.attributes.position; for(let i=0;i<P.count;i++){ const x=P.getX(i), y=P.getY(i), z=P.getZ(i), k=1+.14*(vn(Math.atan2(z,x)*2+8,y*3+2)-.5)*2; P.setXYZ(i,x*k,y,z*k); } g.computeVertexNormals(); return join([pt(g,v=>{ const n=vn(v.x*14+30,v.y*14+v.z*9+30); return [.80+.15*n,.74+.14*n,.52+.14*n]; })]); };
const star=()=>{ const L=[pt(Sph(.045,8,6),0xd8402c,0,0,[1,.45,1])]; for(let i=0;i<5;i++) L.push(pt(Cone(.032,.13,6),0xe04a32,[Math.cos(i*TAU/5)*.075,-.002,Math.sin(i*TAU/5)*.075],[0,-i*TAU/5,-Math.PI/2],[1,1,.8])); return join(L); };
/* drawn upright with its mouth up. The ones in the ice hang the other way round */
const anemone=()=>{ const L=[pt(Cyl(.05,.035,.24,10),0xf4ece0,[0,.12,0],0,0,.05)]; for(let i=0;i<14;i++){ const a=i/14*TAU, o=i%2?.10:.06; L.push(Object.assign(bar([Math.cos(a)*.035,.24,Math.sin(a)*.035],[Math.cos(a)*(o+.05),.38+(i%2)*.05,Math.sin(a)*(o+.05)],.0085,0xfff4e4,.12,0,.002),{w:v=>Math.max(.02,(v.y-.22)*3)})); } return join(L); };
function chunk(k){ const g=new THREE.IcosahedronGeometry(1,1), P=g.attributes.position, r=mulberry(50+k), cut=[...Array(5)].map(()=>{ const a=r()*TAU, b=r()*2-1; return [Math.cos(a)*Math.sqrt(1-b*b),b,Math.sin(a)*Math.sqrt(1-b*b),.55+r()*.22]; }); for(let i=0;i<P.count;i++){ let x=P.getX(i),y=P.getY(i),z=P.getZ(i); const j=.86+.28*lat(Math.round(x*9+30),Math.round(y*7+z*5+30+k*9)); x*=j; y*=j; z*=j; for(const c of cut){ const d=x*c[0]+y*c[1]+z*c[2]; if(d>c[3]){ x-=c[0]*(d-c[3]); y-=c[1]*(d-c[3]); z-=c[2]*(d-c[3]); } } P.setXYZ(i,x,y,z); } g.computeVertexNormals(); return join([pt(g,0xc4e6ee,0,0,0,.62)]); }
const brine=()=>{ const g=Cyl(.24,.07,1,12,1).translate(0,-.5,0), P=g.attributes.position; return join([pt(g,0xdff4f8,0,0,0,.8),pt(Cyl(.12,.03,1.03,9,1).translate(.1,-.5,.05),0xdff4f8,0,0,0,.8)]); };
const plates=()=>{ const L=[], r=mulberry(9); for(let i=0;i<16;i++){ const a=r()*TAU, d=r()*.24; L.push(pt(Cyl(.16+r()*.16,.12+r()*.1,.014,6),0xd4f2f6,[Math.cos(a)*d,.12+r()*.16,Math.sin(a)*d],[r()*2.4-1.2,r()*3,r()*2.4-1.2],0,.35)); } return join(L); };

/* ---------- what lives here. size = how big it looks in a photo, far = how close you must be ---------- */
const LIFE={
  seal:{n:'Weddell seal',size:2.6,f:'It keeps its breathing holes open by grinding the ice with its teeth. Under the ice it chirps, whistles and trills, and some calls are too high for people to hear.'},
  penguin:{n:'Emperor penguin',size:1.5,f:'On its way up it lets fine bubbles out of its feathers. Scientists think they help it go fast enough to leap onto the ice.'},
  noto:{n:'Bald notothen',size:1.1,f:'This fish lives right under the sea ice. Antifreeze proteins in its blood keep it from freezing solid.'},
  jelly:{n:'Giant Antarctic jelly',size:2.4,f:'Its scientific name is Desmonema glaciale. The bell can grow about a meter wide, with thick tentacles hanging below.'},
  comb:{n:'Comb jelly',size:.7,f:'The rainbow is not its own light. Rows of tiny beating hairs split up the light from your lamps.'},
  krill:{n:'Crystal krill',size:1.6,f:'This krill stays near the ice around the coasts of Antarctica, farther south than its bigger cousin, the Antarctic krill.'},
  spider:{n:'Giant sea spider',size:.9,f:'It has no lungs and no gills. It takes in oxygen through its legs, and here some grow as big as a dinner plate.'},
  sponge:{n:'Giant volcano sponge',size:1.9,f:'It can stand taller than a person. Scientists watched some of them for decades without seeing them grow.'},
  anem:{n:'Ice anemone',size:.9,f:'In 2010 a robot found anemones like these hanging upside down from the bottom of the Ross Ice Shelf. Nobody expected them there.'}
}, IDS=Object.keys(LIFE), WANT=5;
const found=()=>K.career().finds=K.career().finds||{}, known=id=>!!found()['d_'+id];
const DIF={easy:{use:.7,hurt:.6},realistic:{use:1,hurt:1},hard:{use:1.3,hurt:1.5}};

/* ---------- a dive ---------- */
function start(){
  make(); const rg=mulberry(31), dk=K.dif(); S={rg,D:DIF[dk]||DIF.realistic,dk,d:K.diff(dk),st:'go',t:0,intro:0,x:0,y:-3,z:0,vx:0,vy:0,vz:0,a:Math.PI,p:0,ta:Math.PI,tp:0,roll:0,bat:100,hull:100,lamp:1,mode:'swim',mt:0,spd:0,ix:0,iy:0,shake:0,red:0,sk:null,lk:null,bt:null,keys:{},msg:'',msgT:0,said:{},help:null,card:null,ping:null,known:0,blip:[],
    core:0,water:0,shots:[],got:{},ch:[],nx:9,fr:{n:0,t:0,slow:0,max:0,h:new Uint16Array(121)},lf:0,skip:3,fps:0,fa:[],bub:[],br:[],flood:0};
  // loose ice: a jam in the mouth of the cave, and floes under the ceiling
  const add=(x,y,z,r,o)=>S.ch.push(Object.assign({x,y,z,r,vx:0,vy:0,vz:0,g:rg()*3|0,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rg()*6,rg()*6,rg()*6)),w:V3(rg()-.5,rg()-.5,rg()-.5),age:0,hold:0},o||{}));
  const J=PATH[1]; for(let i=0;i<34;i++){ const a=rg()*TAU, d=Math.sqrt(rg()), x=J[0]+Math.cos(a)*d*4.6, z=J[1]+1+(rg()-.5)*5, y=J[2]+Math.sin(a)*d*4.2; if(inside(x,y,z,.3)) add(x,y,z,.7+rg()*.85,{hold:1}); }
  for(let i=0;i<40;i++){ const a=rg()*TAU, d=8+rg()*34, x=Math.cos(a)*d+4, z=Math.sin(a)*d-4, r=.35+rg()*rg()*1.3; if(z>-34) add(x,ice(x,z)-r*.7,z,r,{rest:1}); }
  for(const t of TRAP) t.on=0;
  for(const [x,z,l] of [[-9,-13,7],[-12,-16,5],[15,-20,8],[18,-16,5.5],[-20,22,6],[24,16,7.5],[33,22,6],[-38,2,7],[6,20,5]]) S.br.push({x,z,l,y:ice(x,z)+.2,live:1});
  // animals
  const an=(k,o)=>Object.assign({k,vx:0,vy:0,vz:0,a:0,p:0,ph:rg()*TAU},o); S.seal=[an('seal',{x:-14,y:-9,z:14,m:'swim',t:6,o:1}),an('seal',{x:24,y:-13,z:-20,m:'swim',t:14,o:-1})];
  S.pen=[...Array(6)].map((_,i)=>an('penguin',{x:0,y:4,z:0,u:-1,off:i*.55+rg()*.2,side:(rg()-.5)*2.6,up:(rg()-.5)*1.8})); S.penT=26;
  S.sch={x:-10,z:-9,t:0,tx:-10,tz:-9}; S.fish=[...Array(low()?26:46)].map(()=>{ const a=rg()*TAU, d=rg()*3.6; return an('noto',{x:-10+Math.cos(a)*d,y:-5,z:-9+Math.sin(a)*d,ox:Math.cos(a)*d,oz:Math.sin(a)*d,oy:.5+rg()*1.7}); });
  S.kr={x:28,y:-12,z:6}; S.krill=[...Array(low()?110:240)].map(()=>{ const a=rg()*TAU, d=Math.cbrt(rg())*2.6, e=Math.acos(rg()*2-1); return an('krill',{ox:Math.sin(e)*Math.cos(a)*d*1.5,oy:Math.cos(e)*d*.8,oz:Math.sin(e)*Math.sin(a)*d,x:28,y:-12,z:6,sp:.4+rg()*.8}); });
  S.jel=[an('jelly',{x:22,y:-12,z:26,s:1.7}),an('jelly',{x:-30,y:-14,z:-6,s:1.25})]; S.comb=[[3,-8,-20],[9,-14,-36],[16,-19,-58],[18,-18,-68],[10,-14,-78],[-6,-14,-86],[-20,-9,10],[36,-20,24]].map(p=>an('comb',{x:p[0],y:p[1],z:p[2],hx:p[0],hy:p[1],hz:p[2]}));
  S.spid=[[38,26],[47,35],[-18,20],[8,-24],[-30,-2]].map(([x,z])=>an('spider',{x,z,y:bed(x,z)+.17,a:rg()*TAU,s:1.5,wk:1})); S.spon=[[41,22],[43,37],[50,27],[-16,24],[-24,-4],[12,12],[-4,-22],[30,-6],[-44,16],[4,30]].map(([x,z],i)=>an('sponge',{x,z,y:bed(x,z)-.1,s:.75+rg()*.6}));
  S.gard=[]; for(let i=0;i<900&&S.gard.length<150;i++){ const a=rg()*TAU, d=Math.pow(rg(),.7)*9.5, x=GARDEN.x+Math.cos(a)*d, z=GARDEN.z+Math.sin(a)*d, y=ice(x,z); if(y<-8.5||bed(x,z)>y-3) continue; S.gard.push(an('anem',{x,y:y+.03,z,s:.8+rg()*.9,op:.2})); }
  G.mode='climb'; K.begin('climb',S.d); GL.key=null; if(!(K.career().hw||{}).h_dive) S.wantHelp=1;
}
const msg=(t,s)=>{ S.msg=t; S.msgT=s||4; }, once=(k,t,s)=>{ if(S.said[k]) return; S.said[k]=1; msg(t,s); };
function finish(ok,why){
  if(S.st!=='go') return; S.st=ok?'done':'lost'; S.sk=S.lk=S.bt=null; S.cam=0; const n=Object.keys(S.got).length;
  const f=S.fr, lowf=()=>{ let k=f.n*.01, i=120; for(;i>0&&(k-=f.h[i])>0;) i--; return i?Math.round(1000/i):0; };
  if(ok){ const pay=((S.core?14:0)+(S.water?10:0)+n*3+S.shots.reduce((a,b)=>a+b.q,0)+S.bat*.05)*S.d.pay; K.end({ok:true,kind:'climb',payout:Math.round(pay*10)/10,raw:pay,time:S.t,core:S.core,water:S.water,n,anem:!!S.got.anem,shots:S.shots.map(q=>({id:q.id,q:q.q,url:q.url||(q.url=q.cv.toDataURL('image/jpeg',.8))})),hull:Math.round(S.hull),bat:Math.round(S.bat),fps:f.n?Math.round(1000*f.n/f.t):0,lo:f.n?lowf():0,res:GL.res||1,fx:K.fxOn(),fresh2:[]},1.6); [392,523,659,784].forEach((q,i)=>setTimeout(()=>tone(q,.3,'triangle',.1),i*130)); }
  else { K.end({ok:false,kind:'climb',reason:why,cost:Math.round(7*S.d.crash*10)/10,noDmg:true,fps:f.n?Math.round(1000*f.n/f.t):0,lo:f.n?lowf():0},2.4); tone(120,.6,'sawtooth',.1); buzz(200); }
}
const stars=r=>(r.core&&r.water?1:0)|((r.n||0)>=WANT?2:0)|(r.anem?4:0), goals=()=>['Bring up the ice core and the water','Photograph 5 kinds of sea life in one dive','Find the garden that grows upside down'];
const starRow=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const resultHTML=r=>`<h2 class="good">Minnow is back on the ice</h2><div class="stats"><div><small>Ice core</small><b>${r.core?Math.round(r.core*100)+'% clean':'None'}</b></div><div><small>Water</small><b>${r.water?'Sealed':'None'}</b></div><div><small>Sea life</small><b>${r.n} of ${IDS.length} kinds</b></div><div><small>Power left</small><b>${r.bat}%</b></div></div>${r.shots.length?`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px">${r.shots.map(q=>`<figure style="margin:0"><img src="${q.url}" alt="Your photo: ${LIFE[q.id].n}" style="width:100%;display:block;border-radius:6px"><figcaption class="sub" style="font-size:14px">${LIFE[q.id].n} <span class="gold">${starRow(q.q)}</span></figcaption></figure>`).join('')}</div>`:''}<p class="sub" style="font-size:16px">${r.anem?'You found the garden on the ceiling. If life can hang on there, where else might it?':'Behind the jammed ice there is a cave. Something is growing at the end of it.'}</p>${K.test?`<p class="sub" style="font-size:16px">Speed test: ${r.fps} pictures a second, ${r.lo} in the slowest moments. Sharpness ${Math.round(r.res*100)}%.</p>`:''}`;
const info=()=>`<p class="sub" style="font-size:16px">Crews melt a hole through the sea ice and lower Minnow into the ocean of Antarctica. Drill an ice core, seal a sample of deep water, and photograph what lives here. Then find the hole again.</p><p class="sub" style="font-size:16px">Photo log: ${IDS.filter(known).length} of ${IDS.length} kinds of sea life.</p><p class="sub" style="font-size:16px">This stretch of ice is made up. The animals and the kinds of ice are real.</p><button class="btn" data-act="rvhow">How to play</button>`;
const facts=()=>`<div><small>Water</small><b>-1.9 °C</b></div><div><small>Deepest point</small><b>${K.len(44)}</b></div><div><small>Power</small><b>About ${Math.round(7/(DIF[K.dif()]||DIF.realistic).use)} min</b></div><div><small>Dangers</small><b>Ice, low power</b></div>`;

/* ---------- sound ---------- */
let AU=null;
function sound(k,v){
  const A=K.audio(); if(!A||!A.on) return; const {AC,out,noise}=A, t=AC.currentTime; if(!noise) return;
  try{ if(k==='hum'){ if(!AU||AU.AC!==AC){ const n=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain(), o=AC.createOscillator(), f2=AC.createBiquadFilter(), g2=AC.createGain(); n.buffer=noise; n.loop=true; f.type='lowpass'; f.frequency.value=230; g.gain.value=0; n.connect(f); f.connect(g); g.connect(out); n.start(); o.type='sawtooth'; o.frequency.value=58; f2.type='lowpass'; f2.frequency.value=260; g2.gain.value=0; o.connect(f2); f2.connect(g2); g2.connect(out); o.start(); AU={AC,g,g2,o}; }
      for(const [p,x] of [[AU.g.gain,.075],[AU.g2.gain,.012+.05*v]]){ p.cancelScheduledValues(t); p.setTargetAtTime(x,t,.15); p.setTargetAtTime(0,t+.4,.12); } AU.o.frequency.setTargetAtTime(52+34*v,t,.2); return; }
    const n=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain(), L={crack:[2600,500,.35,.30],hit:[420,90,.4,.35],hiss:[5200,1800,.5,.06],groan:[170,60,2.2,.35],snap:[3800,2200,.09,.4]}[k]; n.buffer=noise; f.type=k==='crack'||k==='snap'?'bandpass':'lowpass'; f.Q.value=k==='groan'?6:1.2; f.frequency.setValueAtTime(L[0],t); f.frequency.exponentialRampToValueAtTime(L[1],t+L[2]); g.gain.setValueAtTime(L[3]*(v==null?1:v),t); g.gain.exponentialRampToValueAtTime(.0008,t+L[2]); n.connect(f); f.connect(g); g.connect(out); n.start(t,Math.random()*.6); n.stop(t+L[2]+.02); }catch(e){}
}
/* a Weddell seal's falling trill */
// The seal: a run of short falling chirps, each lower and closer to the next, as Weddell seals really call. Kept clear of the sonar in pitch pattern and in time.
function trill(v){ const A=K.audio(); if(!A||!A.on||S.ping&&S.ping.t<4) return; const {AC,out}=A; try{ let t=AC.currentTime, gap=.34, f=2300; for(let i=0;i<13;i++){ const o=AC.createOscillator(), g=AC.createGain(), d=Math.min(.13,gap*.7); o.type='sine'; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(f*.55,t+d); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(.045*v,t+.012); g.gain.exponentialRampToValueAtTime(.0004,t+d); o.connect(g); g.connect(out); o.start(t); o.stop(t+d+.02); t+=gap; gap*=.88; f*=.87; } once('call','That was the seal calling.',3); }catch(e){} }
// The sonar: one steady tone, then the same tone coming back from the ice and the rock as a long smooth fade. No sweep and no vibrato. (A small robot's real sonar is far too high to hear; this is the pitch of a ship's.)
function sonar(){ const A=K.audio(); if(!A||!A.on) return; const {AC,out,noise}=A, t=AC.currentTime, F=2600; try{
  const one=(at,len,vol,fade)=>{ const o=AC.createOscillator(), g=AC.createGain(); o.type='sine'; o.frequency.value=F; g.gain.setValueAtTime(0,at); g.gain.linearRampToValueAtTime(vol,at+.008); g.gain.setValueAtTime(vol,at+len); g.gain.setTargetAtTime(0,at+len,fade); o.connect(g); g.connect(out); o.start(at); o.stop(at+len+fade*7); };
  one(t,.16,.1,.02); one(t+.18,.05,.022,.5);
  if(noise){ const n=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain(); n.buffer=noise; n.loop=true; f.type='bandpass'; f.frequency.value=F; f.Q.value=22; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.16,t+.17); g.gain.setTargetAtTime(0,t+.18,.42); n.connect(f); f.connect(g); g.connect(out); n.start(t); n.stop(t+3.2); } }catch(e){} }

/* ---------- ice that breaks ---------- */
const TQ=new THREE.Quaternion(), TV=V3();
function puff(x,y,z,n,k,sp){ const D=GL.dvO&&GL.dvO.bits; if(!D) return; for(let i=0;i<n;i++){ const j=D.h; D.h=(j+1)%D.n; const a=Math.random()*TAU, b=Math.random()*2-1, c=Math.sqrt(1-b*b), v=sp*(.3+Math.random()); D.p[j*3]=x+(Math.random()-.5)*.3; D.p[j*3+1]=y+(Math.random()-.5)*.3; D.p[j*3+2]=z+(Math.random()-.5)*.3; D.v[j*3]=Math.cos(a)*c*v; D.v[j*3+1]=b*v; D.v[j*3+2]=Math.sin(a)*c*v; D.k[j]=k; D.l[j]=k===1?2.6:k===2?3:k===3?1.1+Math.random()*1.4:2.2; } }   // k: 0 ice, 1 bubble, 2 silt, 3 a living spark, 4 frost thrown up on open ground
function shatter(c,vx,vy,vz){
  const s=S, i=s.ch.indexOf(c); if(i<0) return; s.ch.splice(i,1); const n=c.r>1?7:c.r>.6?5:3, d=hyp(c.x-s.x,c.y-s.y,c.z-s.z); for(let k=0;k<n;k++){ const a=Math.random()*TAU, b=Math.random()*2-1, q=Math.sqrt(1-b*b), r=c.r*(.28+Math.random()*.26); if(r<.12) continue; s.ch.push({x:c.x+Math.cos(a)*q*c.r*.55,y:c.y+b*c.r*.55,z:c.z+Math.sin(a)*q*c.r*.55,r,vx:c.vx+Math.cos(a)*q*1.5+vx*.45,vy:c.vy+b*1.1+vy*.45,vz:c.vz+Math.sin(a)*q*1.5+vz*.45,g:Math.random()*3|0,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(a*3,b*5,a)),w:V3(b*3,a-3,q*2),age:0,hold:0}); }
  puff(c.x,c.y,c.z,Math.min(34,10+c.r*18|0),0,1.7); puff(c.x,c.y,c.z,6,1,.6); const v=clamp(1.3-d/26,0,1); if(v>0){ sound('crack',v*(.5+.5*Math.min(1,c.r))); if(d<4){ buzz(22); s.shake=Math.max(s.shake,.25*c.r); } }
  for(const o of s.ch) if(o.hold&&hyp(o.x-c.x,o.y-c.y,o.z-c.z)<c.r+o.r+.35) o.hold=0; scare(c.x,c.y,c.z,7); const lim=low()?90:150; while(s.ch.length>lim){ let j=0, b=1e9; s.ch.forEach((o,k)=>{ if(!o.hold&&o.r-o.age*.01<b){ b=o.r-o.age*.01; j=k; } }); s.ch.splice(j,1); }
}
function snapBrine(b){ b.live=0; const n=Math.ceil(b.l/.7); for(let i=0;i<n;i++) S.ch.push({x:b.x,y:b.y-(i+.5)*.7,z:b.z,r:.34-.02*i,vx:(Math.random()-.5)*1.4,vy:0,vz:(Math.random()-.5)*1.4,g:i%3,q:new THREE.Quaternion(),w:V3(1.5,i%3-1,1),age:0,hold:0}); puff(b.x,b.y-b.l*.5,b.z,26,0,1.6); sound('crack',.8); buzz(20); once('brine','That was a brinicle, a tube of ice that grows down from the sea ice around sinking salt water.',6); }
function rise(x,z,r){ S.ch.push({x,y:bed(x,z)+r*.6,z,r,vx:0,vy:.2,vz:0,g:Math.random()*3|0,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random()*6,Math.random()*6,0)),w:V3(Math.random()-.5,Math.random()-.5,Math.random()-.5),age:0,hold:0,up:1}); puff(x,bed(x,z)+.2,z,14,2,.6); }
function iceStep(dt){
  const s=S; for(let i=s.ch.length-1;i>=0;i--){ const c=s.ch[i]; if(!c) continue; c.age+=dt; const cp=Math.cos(s.p), ax=Math.sin(s.a)*cp, ay=Math.sin(s.p), az=Math.cos(s.a)*cp, al=clamp((c.x-s.x)*ax+(c.y-s.y)*ay+(c.z-s.z)*az,-1,.65), dx=c.x-s.x-ax*al, dy=c.y-s.y-ay*al, dz=c.z-s.z-az*al, d=hyp(dx,dy,dz), R=c.r*.9+.66;   // from the nearest point along the hull
    if(!c.hold&&!c.rest){ const vt=.75+.85*Math.sqrt(c.r); c.vy+=(vt-c.vy)*dt*1.4; const k=Math.exp(-dt*.9); c.vx*=k; c.vz*=k; c.x+=c.vx*dt; c.y+=c.vy*dt; c.z+=c.vz*dt; TQ.set(c.w.x*dt*.5,c.w.y*dt*.5,c.w.z*dt*.5,1).normalize(); c.q.premultiply(TQ); c.w.multiplyScalar(Math.exp(-dt*.25));
      const top=ice(c.x,c.z)-c.r*.72; if(c.y>top){ if(c.vy>1.3&&c.r>.7&&c.up){ c.y=top; shatter(c,0,-1,0); continue; } c.y=top; c.vy=0; c.w.multiplyScalar(.9); if(hyp(c.vx,c.vz)<.05&&c.age>3) c.rest=1; const g=.5; c.vx+=(ice(c.x+g,c.z)-ice(c.x-g,c.z))*dt*.8; c.vz+=(ice(c.x,c.z+g)-ice(c.x,c.z-g))*dt*.8; } const b=bed(c.x,c.z)+c.r*.6; if(c.y<b) c.y=b; }
    if(d<R&&s.st==='go'){ const nx=dx/(d||1), ny=dy/(d||1), nz=dz/(d||1), vn=(s.vx-c.vx)*nx+(s.vy-c.vy)*ny+(s.vz-c.vz)*nz; c.rest=0;
      if(vn>1.15&&c.r>.42){ const m=clamp(c.r*.22,.05,.4); s.vx-=nx*vn*m; s.vy-=ny*vn*m; s.vz-=nz*vn*m; if(vn>3&&c.r>1) hurt((vn-3)*7*c.r); shatter(c,s.vx,s.vy,s.vz); s.broke=(s.broke||0)+1; continue; }
      const o=R-d, m=c.hold?.2:clamp(1.1-c.r*.35,.35,.95); c.x+=nx*o*m; c.y+=ny*o*m; c.z+=nz*o*m; s.x-=nx*o*(1-m); s.y-=ny*o*(1-m); s.z-=nz*o*(1-m); if(vn>0){ if(!c.hold){ c.vx+=nx*vn*.9; c.vy+=ny*vn*.9; c.vz+=nz*vn*.9; c.w.set(nz*vn,vn*.3,-nx*vn); } s.vx-=nx*vn*(1-m); s.vy-=ny*vn*(1-m); s.vz-=nz*vn*(1-m); if(vn>.5) sound('hit',.2); } } }
  for(const b of s.br) if(b.live&&hyp(s.x-b.x,s.z-b.z)<.95&&s.y>b.y-b.l-.6) snapBrine(b);
  // ice crystals that grow on the sea floor break loose and float up, and now and then a big one lets go ahead of you
  if(s.t>s.nx){ s.nx=s.t+9+Math.random()*9; const a=s.a+(Math.random()-.5)*1.4, d=9+Math.random()*9, x=s.x+Math.sin(a)*d, z=s.z+Math.cos(a)*d; if(z>-33&&z<54&&Math.abs(x)<70&&ice(x,z)-bed(x,z)>8){ const n=1+Math.random()*3|0; for(let i=0;i<n;i++) rise(x+(Math.random()-.5)*4,z+(Math.random()-.5)*4,.6+Math.random()*.8); } }
  for(const t of TRAP) if(!t.on&&hyp(s.x-t.x,s.z-t.z)<9){ t.on=s.t+.9; sound('groan',1); buzz(60); s.shake=.5; msg('The ice is moving. Watch below you.',3.5); } else if(t.on>0&&s.t>t.on){ t.on=-1; for(let i=0;i<9;i++){ const x=t.x+(Math.random()-.5)*6, z=t.z+(Math.random()-.5)*6; if(ice(x,z)-bed(x,z)>3) setTimeout(()=>{ if(S===s) rise(x,z,.5+Math.random()*.75); },i*190); } }
}
function hurt(k){ const s=S; k*=s.D.hurt; if(k<1) return; s.hull=Math.max(0,s.hull-k); s.red=.8; s.shake=Math.max(s.shake,.6); buzz(70); if(s.hull<=0) finish(false,'The hull gave way. The crew winched Minnow up by its emergency line.'); else once('hull','Easy. Hard knocks damage the hull.',3); }

/* ---------- animals ---------- */
function scare(x,y,z,r){ for(const f of S.fish){ const d=hyp(f.x-x,f.y-y,f.z-z); if(d<r){ const k=(r-d)*1.1/(d||1); f.vx+=(f.x-x)*k; f.vz+=(f.z-z)*k; f.vy+=(f.y-y)*k*.4; } } for(const q of S.seal) if(hyp(q.x-x,q.y-y,q.z-z)<r&&q.m!=='flee'){ q.m='flee'; q.t=5; } }
/* steer toward a point and turn the body with the motion */
function go(q,tx,ty,tz,sp,ac,dt,m){ let dx=tx-q.x, dy=ty-q.y, dz=tz-q.z; const d=hyp(dx,dy,dz)||1, k=Math.min(1,d/1.5)*sp/d, e=1-Math.exp(-dt*ac); q.vx+=(dx*k-q.vx)*e; q.vy+=(dy*k-q.vy)*e; q.vz+=(dz*k-q.vz)*e; q.x+=q.vx*dt; q.y+=q.vy*dt; q.z+=q.vz*dt; const c=ice(q.x,q.z)-m, b=bed(q.x,q.z)+m; if(q.y>c) q.y=lerp(q.y,c,.2); if(q.y<b) q.y=lerp(q.y,b,.2); const v=hyp(q.vx,q.vz); if(v>.05){ q.a+=wrap(Math.atan2(q.vx,q.vz)-q.a)*Math.min(1,dt*4); q.p+=(Math.atan2(q.vy,v)-q.p)*Math.min(1,dt*4); } return d; }
const lit=q=>{ if(!S.lamp) return 0; const l=U.lp.value, d=U.ld.value, x=q.x-l.x, y=q.y-l.y, z=q.z-l.z, r=hyp(x,y,z); return (x*d.x+y*d.y+z*d.z)/r>.93?clamp(1.4-r/9,0,1):0; };
function lifeStep(dt){
  const s=S, T=s.t; for(const q of s.seal){ q.t-=dt; const d=hyp(q.x-s.x,q.y-s.y,q.z-s.z);
    if(q.m==='swim'){ const a=T*.13*q.o+q.ph, x=Math.cos(a)*24*q.o, z=6+Math.sin(a)*20; go(q,x,-9-4*Math.sin(T*.21+q.ph),z,1.5,1.2,dt,.9); if(q.t<0&&d<24&&s.z>-34){ q.m='look'; q.t=15+Math.random()*6; q.c=0; once('seal','A Weddell seal has come to look at you. Hold still and it stays longer.',5); trill(1); } }
    else if(q.m==='look'){ q.c=(q.c||0)+dt*.42*q.o; const R=4.3+Math.sin(T*.5)*.7; go(q,s.x+Math.sin(q.c+q.ph)*R,s.y+.5+Math.sin(T*.4)*1.1,s.z+Math.cos(q.c+q.ph)*R,s.spd>1.6?2.8:2,2,dt,.9); if((q.tr=(q.tr||5)-dt)<0){ q.tr=6+Math.random()*7; trill(.8); } if(lit(q)>.75&&(q.lt=(q.lt||0)+dt)>2.4){ q.m='flee'; q.t=4; q.lt=0; once('light','Too bright. Seals prefer you with the lights off.',4); } if(q.t<0||d>30||s.z<-36){ q.m='air'; q.t=20; } }
    else if(q.m==='air'){ if(go(q,.3*q.o,-2.6,0,2.4,1.6,dt,.3)<1.6||q.t<0){ q.m='rest'; q.t=5; puff(q.x,q.y,q.z,12,1,.4); } }
    else if(q.m==='rest'){ go(q,.5*q.o,-2.7+Math.sin(T)*.15,.3,.6,2,dt,.2); q.p=lerp(q.p,1.1,.05); if(q.t<0){ q.m='swim'; q.t=9+Math.random()*10; } }
    else { const k=14/(d||1); go(q,q.x+(q.x-s.x)*k,q.y-2,q.z+(q.z-s.z)*k,5,2.4,dt,.9); if(q.t<0){ q.m='swim'; q.t=9; } } }
  // penguins drop in through the hole, race around the sub and shoot back up
  if((s.penT-=dt)<0&&s.z>-30&&s.z<50&&hyp(s.x,s.z)<46){ s.penT=48+Math.random()*20; const a=Math.atan2(s.x,s.z), f=s.a, r=q=>V3(q[0],Math.max(bed(q[0],q[2])+2,Math.min(ice(q[0],q[2])-1.4,q[1])),q[2]), sx=Math.sin(f), sz=Math.cos(f); s.run=new THREE.CatmullRomCurve3([[0,2,0],[0,-3,0],[Math.sin(a)*4,-8,Math.cos(a)*4],[s.x-sx*2+sz*4,s.y+1,s.z-sz*2-sx*4],[s.x+sx*5+sz*2.5,s.y+.6,s.z+sz*5-sx*2.5],[s.x+sx*9-sz*3,s.y-1.5,s.z+sz*9+sx*3],[s.x+sx*4-sz*8,s.y-3,s.z+sz*4+sx*8],[Math.sin(a+.7)*6,-12,Math.cos(a+.7)*6],[0,-5,0],[0,3,0]].map(r),false,'centripetal'); s.runL=s.run.getLength(); for(const q of s.pen) q.u=-q.off; once('pen','Emperor penguins! Get the camera out.',4); }
  for(const q of s.pen){ if(q.u===-1||!s.run) continue; q.u+=dt; const u=q.u*4.6/s.runL; if(q.u<0) continue; if(u>=1){ q.u=-1; q.y=9; continue; } const p=s.run.getPointAt(u,TV), w=sst(0,.12,u)*sst(1,.86,u), x=p.x,y=p.y,z=p.z, t=s.run.getTangentAt(u,TV); q.a=Math.atan2(t.x,t.z); q.p=Math.asin(clamp(t.y,-1,1)); q.x=x+Math.cos(q.a)*q.side*w; q.z=z-Math.sin(q.a)*q.side*w; q.y=y+q.up*w; if(Math.random()<dt*(t.y>.2?26:9)) puff(q.x-t.x*.5,q.y,q.z-t.z*.5,1,1,.15); }
  { const h=s.sch; if((h.t-=dt)<0){ h.t=7+Math.random()*6; const a=Math.random()*TAU, d=6+Math.random()*16; h.tx=Math.cos(a)*d-4; h.tz=Math.sin(a)*d-2; } h.x+=clamp(h.tx-h.x,-1,1)*dt*.5; h.z+=clamp(h.tz-h.z,-1,1)*dt*.5;
    for(const f of s.fish){ const x=h.x+f.ox+Math.sin(T*.6+f.ph)*.5, z=h.z+f.oz+Math.cos(T*.5+f.ph)*.5, d=hyp(f.x-s.x,f.y-s.y,f.z-s.z); if(d<4.6){ const k=(4.6-d)*dt*7/(d||1); f.vx+=(f.x-s.x)*k; f.vy+=(f.y-s.y)*k*.5; f.vz+=(f.z-s.z)*k; } go(f,x,ice(x,z)-f.oy,z,.9+(d<7?1:0),hyp(f.vx,f.vz)>1.6?.7:2,dt,.25); } }
  { const h=s.kr; h.x=28+Math.sin(T*.05)*9; h.z=8+Math.cos(T*.043)*9; h.y=-12+Math.sin(T*.09)*2.5; for(const f of s.krill){ const a=T*f.sp*.5+f.ph, c=Math.cos(a*.6), q=Math.sin(a*.6), x=h.x+f.ox*c-f.oz*q, z=h.z+f.ox*q+f.oz*c, y=h.y+f.oy+Math.sin(a*2)*.2, dx=f.x-s.x, dy=f.y-s.y, dz=f.z-s.z, d=hyp(dx,dy,dz); f.vx+=((x-f.x)*1.2-f.vx)*dt*2; f.vy+=((y-f.y)*1.2-f.vy)*dt*2; f.vz+=((z-f.z)*1.2-f.vz)*dt*2; if(d<3){ const k=(3-d)*dt*14/(d||1); f.vx+=dx*k; f.vy+=dy*k; f.vz+=dz*k; } f.x+=f.vx*dt; f.y+=f.vy*dt; f.z+=f.vz*dt; f.a=Math.atan2(f.vx,f.vz); } }
  const wash=(q,r,m)=>{ const dx=q.x-s.x, dy=q.y-s.y, dz=q.z-s.z, d=hyp(dx,dy,dz); if(d<r){ const k=(r-d)/r*dt*m*(.4+s.spd)/(d||1); q.vx+=dx*k; q.vy+=dy*k; q.vz+=dz*k; } const e=Math.exp(-dt*.7); q.vx*=e; q.vy*=e; q.vz*=e; q.x+=q.vx*dt; q.y+=q.vy*dt; q.z+=q.vz*dt; push(q,.7); };
  for(const q of s.jel){ q.vy+=(.10*Math.max(0,Math.sin(T*1.7+q.ph))-.035-.02*(q.y+12)*.1)*dt*2; q.vx+=Math.sin(T*.07+q.ph)*.05*dt; q.vz+=Math.cos(T*.06+q.ph)*.05*dt; wash(q,4,2.4); if(hyp(q.x-s.x,q.y-s.y,q.z-s.z)<9) once('jelly','That jelly is as wide as your sub. Go around the tentacles.',4); }
  for(const q of s.comb){ q.vx+=(q.hx-q.x)*dt*.05+Math.sin(T*.2+q.ph)*.04*dt; q.vy+=(q.hy-q.y)*dt*.05; q.vz+=(q.hz-q.z)*dt*.05; wash(q,2.6,1.8); }
  for(const q of s.spid){ const d=hyp(q.x-s.x,q.y-s.y,q.z-s.z); q.wk+=((d<4.5?0:1)-q.wk)*Math.min(1,dt*3); q.a+=Math.sin(T*.15+q.ph)*dt*.15; q.x+=Math.sin(q.a)*.07*q.wk*dt; q.z+=Math.cos(q.a)*.07*q.wk*dt; q.y=bed(q.x,q.z)+.15; }
  if(s.z<-88){ let o=0; for(const q of s.gard){ const d=hyp(q.x-s.x,q.y-s.y,q.z-s.z), w=s.spd>1.2&&d<6||d<1.7||(s.lamp&&lit(q)>.85)?0:1; q.op+=(w-q.op)*Math.min(1,dt*(w?.8+q.ph*.1:5)); o+=q.op; } if(s.z<-94) once('gard','The ceiling is alive. Go slowly and they will open.',5); s.open=o/Math.max(1,s.gard.length); }
}

/* ---------- photos ---------- */
function subjects(){ const s=S, L=[]; const c=(k,A,m)=>{ for(const q of A) if(m==null||m(q)) L.push({k,x:q.x,y:q.y,z:q.z}); }; c('seal',s.seal); c('penguin',s.pen,q=>q.u>0&&q.y<-2); L.push({k:'noto',...mid(s.fish)},{k:'krill',x:s.kr.x,y:s.kr.y,z:s.kr.z}); c('jelly',s.jel); c('comb',s.comb); c('spider',s.spid); s.spon.forEach(q=>L.push({k:'sponge',x:q.x,y:q.y+q.s*.8,z:q.z})); if(s.z<-86&&s.gard.length){ let b=null, e=1e9; for(const q of s.gard){ const d=hyp(q.x-s.x,q.y-s.y,q.z-s.z); const p=K.proj(q.x,q.y-.2,q.z), o=d+(p.z>1?99:Math.abs(p.x-K.W/2)/K.W*14+Math.abs(p.y-K.H/2)/K.H*14); if(o<e){ e=o; b=q; } } L.push({k:'anem',x:b.x,y:b.y-.25,z:b.z,shut:b.op<.45}); } return L; }
const mid=A=>{ let b=A[0], e=1e9; for(const q of A){ const d=hyp(q.x-S.x,q.y-S.y,q.z-S.z), p=K.proj(q.x,q.y,q.z), o=p.z>1?d+99:d+Math.abs(p.x-K.W/2)/K.W*8+Math.abs(p.y-K.H/2)/K.H*8; if(o<e){ e=o; b=q; } } return {x:b.x,y:b.y,z:b.z}; };
const frame=()=>{ const W=K.W, H=K.H, w=Math.min(W*.86,H*.56*1.333,560), h=w*.75; return {x:(W-w)/2,y:Math.max(K.SA.t+60,H*.42-h/2),w,h}; };
/* what the camera sees best right now: {k, q: 1 to 3, why} */
function best(){ const f=frame(), c=GL.camera.position; let b=null; for(const o of subjects()){ const p=K.proj(o.x,o.y,o.z); if(p.z>1||p.x<f.x||p.x>f.x+f.w||p.y<f.y||p.y>f.y+f.h) continue; const d=hyp(o.x-c.x,o.y-c.y,o.z-c.z), k=LIFE[o.k].size/d; if(k<.055||!clear(c,o)) continue; const off=Math.max(Math.abs(p.x-f.x-f.w/2)/f.w,Math.abs(p.y-f.y-f.h/2)/f.h); let q=k>.3?3:k>.15?2:1; if(off>.3) q=Math.max(1,q-1); const dark=o.z<-50&&!S.lamp; const v=q+(S.got[o.k]?0:1.5)+k; if(!b||v>b.v) b={k:o.k,q,v,dark,shut:o.shut,x:p.x,y:p.y}; } return b; }
function shoot(){
  const s=S, b=best(); sound('snap',1); buzz(15); s.flash=1; if(!b){ msg('Nothing in the frame. Get closer.',2); return; } if(b.dark){ msg('Too dark in here. Switch the lights on.',2.5); return; } if(b.shut){ msg(s.lamp&&s.spd<1.2?'The light is too bright this close, so they closed up. Back away a little.':'They closed up. Hold still and wait.',3); return; }
  const f=frame(), g=GL.renderer.domElement, k=g.width/K.W, cv=document.createElement('canvas'); cv.width=480; cv.height=360; const x=cv.getContext('2d'); try{ x.drawImage(g,f.x*k,f.y*k,f.w*k,f.h*k,0,0,480,360); }catch(e){}
  const old=s.shots.find(q=>q.id===b.k), first=!old; if(!old) s.shots.push({id:b.k,q:b.q,cv}); else if(b.q>=old.q){ old.q=b.q; old.cv=cv; old.url=null; } s.got[b.k]=1; const nw=!known(b.k); found()['d_'+b.k]=(found()['d_'+b.k]||0)+1; K.save();
  if(first){ s.card={k:b.k,q:b.q,cv,t:0,nw}; letAll(); [660,880].forEach((q,i)=>setTimeout(()=>tone(q,.14,'triangle',.09),i*90)); } else msg(`${LIFE[b.k].n} ${starRow(b.q)}`,2);
}

/* ---------- steering and jobs ---------- */
function stick(){ const s=S, k=s.keys; let x=0,y=0; if(s.sk){ x=(s.sk.cx-s.sk.x)/50; y=-(s.sk.cy-s.sk.y)/50; } x+=(k.KeyD?1:0)-(k.KeyA?1:0); y+=(k.KeyW?1:0)-(k.KeyS?1:0); const m=hyp(x,y); if(m>1){ x/=m; y/=m; } return m<.12?[0,0]:[x,y]; }
function clockIt(){ const s=S, now=performance.now(), d=now-s.lf; s.lf=now; if(s.st!=='go'||s.intro<5||s.card||s.help||G.paused||document.hidden||d>1500){ s.skip=3; return; } if(s.skip>0){ s.skip--; return; } const q=s.fr; q.n++; q.t+=d; if(d>34) q.slow++; q.max=Math.max(q.max,d); q.h[Math.min(120,Math.round(d))]++; s.fa.push(d); if(s.fa.length>=30){ s.fps=30000/s.fa.reduce((a,b)=>a+b); s.fa=[]; } }
function action(){
  const s=S; if(s.mode==='drill') return {k:'drill',t:s.core?'Done':'Drill',c:'#ffd23d',hold:1}; if(s.mode==='water') return null; if(s.cam) return null;
  if(!s.core&&hyp(s.x-CORE.x,s.z-CORE.z)<3.2&&s.y>ice(s.x,s.z)-5) return {k:'core',t:'Core drill',c:'#ffd23d'}; if(!s.water&&hyp(s.x-WATER.x,s.z-WATER.z)<5&&s.y<wy()+7) return {k:'wat',t:'Water sample',c:'#ffd23d'}; if(hyp(s.x,s.z)<3.4&&s.y>-9&&s.t>15) return {k:'home',t:'Surface',c:'#5dff8a'}; return null;
}
const cm=v=>/ft/.test(K.len(10))?Math.round(v*39.37)+' in':Math.round(v*100)+' cm';
const wy=()=>bed(WATER.x,WATER.z)+3.2;
function act(){
  const s=S, a=action(); if(!a) return; if(a.k==='core'){ s.mode='drill'; s.mt=0; s.dr={m:0,h:0,q:1,jam:0}; tone(520,.1,'triangle',.08); msg('Hold Drill. Keep the needle in the green, and let go to cool the bit.',5); }
  else if(a.k==='wat'){ s.mode='water'; s.mt=0; s.wt=0; msg('Hold still in the current while the bottle fills.',4); } else if(a.k==='home'){ if(!s.core||!s.water){ if(!s.sure||s.t>s.sure){ s.sure=s.t+6; msg(`You still need the ${!s.core?'ice core':'water sample'}${!s.core&&!s.water?' and the water sample':''}. Tap again to stop here.`,5); return; } } s.mode='home'; s.mt=0; }
}
function ping(){ const s=S; if(s.ping&&s.ping.t<2.2||s.st!=='go') return; s.ping={x:s.x,y:s.y,z:s.z,t:0}; s.bat-=1.2; s.known=s.t+16; sonar(); buzz(12); s.blip=subjects().map(o=>({...o,d:hyp(o.x-s.x,o.y-s.y,o.z-s.z)})).filter(o=>o.d<42&&!s.got[o.k]).sort((a,b)=>a.d-b.d).filter((o,i,A)=>A.findIndex(q=>q.k===o.k)===i); }
const light=()=>{ S.lamp=S.lamp?0:1; tone(S.lamp?620:420,.06,'square',.05); };
const camera=()=>{ const s=S; s.cam=s.cam?0:1; s.lk=s.bt=null; tone(s.cam?760:560,.07,'triangle',.07); if(s.cam) once('cam','Put the animal in the frame and tap the shutter. Closer is better.',4); };
function step(dt){
  const s=S; clockIt; if(s.intro<5&&s.st==='go'){ s.intro+=dt; const k=sst(.4,4.6,s.intro); s.y=lerp(-.6,-6.5,k); s.p=-1.5*sst(-6.3,-4.2,s.y); if(s.intro>=5){ s.p=s.tp=0; s.intro=9; s.vy=-.6; if(s.wantHelp){ s.wantHelp=0; openHelp(); } else hello(); } return; }
  if(s.card){ s.card.t+=dt; return; } if(s.help) return; if(s.msgT>0) s.msgT-=dt; s.red=Math.max(0,s.red-dt*1.5); s.shake*=Math.exp(-dt*4); s.mt+=dt; if(s.ping&&(s.ping.t+=dt)>4.5) s.ping=null; if(s.st==='done'&&s.y<2.2) s.y+=dt*1.8; if(s.st!=='go') return; s.t+=dt;
  if(s.mode==='home'){   // under the hole first, then nose up, then straight up the shaft: Minnow is longer than the hole is wide
    const e=1-Math.exp(-dt*2.4); s.x=lerp(s.x,0,e); s.z=lerp(s.z,0,e); s.vx=s.vy=s.vz=0; s.roll*=1-e; const off=hyp(s.x,s.z), low1=s.y<-4.4; s.tp=0; s.p=lerp(s.p,s.up1||off<1&&low1?1.5:0,1-Math.exp(-dt*3));
    if(!s.up1){ s.y+=(-5.2-s.y)*(1-Math.exp(-dt*2)); if(off<.08&&s.p>1.4){ s.up1=1; s.mt=0; } } else s.y+=dt*Math.min(2.2,.4+s.mt*1.2);
    lifeStep(dt); iceStep(dt); if(s.y>-1){ s.y=-1; finish(true); } return; }
  const [ix,iy]=s.mode==='drill'?[0,0]:stick(), im=hyp(ix,iy), k=s.keys; s.ix=ix; s.iy=iy; if(k.ArrowLeft) s.ta+=1.5*dt; if(k.ArrowRight) s.ta-=1.5*dt; if(k.ArrowUp) s.tp=Math.min(1.25,s.tp+1.1*dt); if(k.ArrowDown) s.tp=Math.max(-1.25,s.tp-1.1*dt);
  s.ta=wrap(s.ta-ix*Math.abs(ix)*(s.cam?.7:1.5)*dt); const oa=s.a; s.a=wrap(s.a+wrap(s.ta-s.a)*(1-Math.exp(-dt*(s.cam?7:4.2)))); s.p+=(s.tp-s.p)*(1-Math.exp(-dt*(s.cam?7:4.2))); const tr=wrap(s.a-oa)/dt; s.roll+=(clamp(-tr*.28,-.55,.55)-s.roll)*Math.min(1,dt*4);
  const f=V3(Math.sin(s.a)*Math.cos(s.p),Math.sin(s.p),Math.cos(s.a)*Math.cos(s.p)), A=(iy>0?4.1:2.4)*iy*(s.cam?.5:1); s.vx+=f.x*A*dt; s.vy+=f.y*A*dt; s.vz+=f.z*A*dt; const vf=s.vx*f.x+s.vy*f.y+s.vz*f.z, k1=Math.exp(-dt*.95), k2=Math.exp(-dt*2.3); s.vx=f.x*vf*k1+(s.vx-f.x*vf)*k2; s.vy=f.y*vf*k1+(s.vy-f.y*vf)*k2; s.vz=f.z*vf*k1+(s.vz-f.z*vf)*k2;
  if(s.mode==='drill') drill(dt); else if(s.mode==='water') bottle(dt);
  s.x+=s.vx*dt; s.y+=s.vy*dt; s.z+=s.vz*dt; if(s.mode!=='drill'){ let h=push(s,.92); h=h&&h.clone(); for(const [k,w] of [[.62,.7],[-.95,.62]]){ const q={x:s.x+f.x*k,y:s.y+f.y*k,z:s.z+f.z*k}, a=q.x, b=q.y, c=q.z, g=push(q,w); if(g){ s.x+=q.x-a; s.y+=q.y-b; s.z+=q.z-c; h=h?h.add(g).normalize():g.clone(); } } if(h){ const v=s.vx*h.x+s.vy*h.y+s.vz*h.z; if(v<0){ s.vx-=h.x*v*1.3; s.vy-=h.y*v*1.3; s.vz-=h.z*v*1.3; if(v<-.8){ sound('hit',clamp(-v*.3,.1,1)); puff(s.x-h.x*.9,s.y-h.y*.9,s.z-h.z*.9,Math.min(16,-v*5|0),h.y>.4?2:0,.9); buzz(18); } if(v<-2.1) hurt((-v-2.1)*11); } } }
  s.spd=hyp(s.vx,s.vy,s.vz); const use=(.06+(s.lamp?.065:0)+im*.15)*s.D.use; s.bat-=use*dt; sound('hum',im); if(s.bat<=0){ s.bat=0; finish(false,'Minnow ran out of power under the ice. The crew found it by its beacon.'); return; } if(s.bat<30) once('low','Power is low. Ping, then follow the green mark back to the hole.',5); if(s.bat<12&&(s.beep=(s.beep||0)-dt)<=0){ s.beep=1.2; tone(900,.07,'square',.04); }
  if(s.t>38&&!s.core) once('h1','Ping the sonar to see where to drill.',4); if(s.z<-30&&s.z>-46&&hyp(s.x-8,s.z+38)<12) once('jam','Broken ice blocks the way in. Minnow can push through it.',4.5); if(s.core&&s.water) once('all','You have the core and the water. Take photos, or head back to the hole.',5);
  iceStep(dt); if(s.st==='go') lifeStep(dt);
}
const hello=()=>{ msg('Welcome to the bottom of the world. Ping the sonar to look around.',5); };
/* the core drill: push too hard and the bit jams */
function drill(dt){
  const s=S, d=s.dr, y=ice(CORE.x,CORE.z)-1.28, e=1-Math.exp(-dt*2.6); s.x=lerp(s.x,CORE.x,e); s.z=lerp(s.z,CORE.z,e); s.y=lerp(s.y,y,e); s.vx=s.vy=s.vz=0; s.tp=0; if(s.mt<1.1) return; const hold=!!(s.bt&&s.bt.k==='drill')||!!s.keys.KeyE||!!s.keys.Space; d.on=0;
  if(s.core){ if(s.mt>1.4){ s.mode='swim'; s.dr=null; s.vy=-1.2; s.card={core:s.core,t:0}; letAll(); } return; } if(d.jam>0){ d.jam-=dt; d.h=Math.max(.25,d.h-dt*.5); return; }
  d.h+=dt*(hold?.40+.13*Math.sin(s.mt*2.3)+.10*d.m:-.62); d.h=Math.max(0,d.h); if(d.h>=1){ d.h=1; d.jam=1.5; d.q=Math.max(.4,d.q-.15); tone(140,.4,'sawtooth',.1); buzz(120); s.shake=.5; msg('The bit jammed. Ease off sooner.',2); return; }
  if(hold){ d.on=1; const g=d.h>.4&&d.h<.8; d.m+=dt*(g?.15:.055); if(!g&&d.h>=.8) d.q=Math.max(.4,d.q-dt*.05); if(Math.random()<dt*30) puff(CORE.x+(Math.random()-.5)*.2,s.y+1.15,CORE.z+(Math.random()-.5)*.2,1,0,.5); if((d.n=(d.n||0)-dt)<0){ d.n=.11; tone(180+d.h*230,.1,'sawtooth',.028); } if(s.shake<.05) s.shake=.05; }
  if(d.m>=1.2){ s.core=d.q; s.mt=0; s.bt=null; [523,659,784].forEach((q,i)=>setTimeout(()=>tone(q,.18,'triangle',.1),i*100)); buzz(50); }
}
function bottle(dt){
  const s=S, T=s.mt, y=wy(), a=.55*Math.min(1,T/1.5); s.vx+=Math.sin(T*.9+1)*a*dt*1.5; s.vz+=Math.cos(T*.63)*a*dt*1.5; s.vy+=Math.sin(T*1.1)*a*dt*.7; if(T<1){ const e=1-Math.exp(-dt*3); s.x=lerp(s.x,WATER.x,e); s.z=lerp(s.z,WATER.z,e); s.y=lerp(s.y,y,e); s.tp=0; }
  const d=hyp(s.x-WATER.x,s.y-y,s.z-WATER.z); s.wd=d; if(T>1){ s.wt=clamp(s.wt+dt*(d<1.7?1/6:-1/9),0,1); if(Math.random()<dt*5) puff(s.x,s.y-.6,s.z,1,1,.2); } if(d>7&&T>1.5){ s.mode='swim'; msg('You drifted off. Come back to try again.',3); return; }
  if(s.wt>=1){ s.water=1; s.mode='swim'; sound('snap',1); [523,784].forEach((q,i)=>setTimeout(()=>tone(q,.18,'triangle',.1),i*110)); buzz(40); s.card={water:1,t:0}; letAll(); }
}

/* ---------- touch and keys ---------- */
function openHelp(){ S.help={k:'h_dive',t:0}; letAll(); (K.career().hw=K.career().hw||{}).h_dive=1; K.save(); }
const btns=()=>{ const s=S, X=K.W-K.SA.r-16, Y=K.H-K.SA.b-(big()?30:16), r=big()?46:40, q=big()?33:30, o=[]; if(s.mode==='home') return o; if(s.mode==='drill') return [{...action(),x:X-r-6,y:Y-r-6,r:r+10}]; if(s.cam){ o.push({k:'shut',t:'',c:'#fff',x:big()?K.W/2:X-r,y:big()?Y-r-8:K.H*.5,r:r+4}); o.push({k:'cam',t:'Close',c:'#fbe9d0',x:X-q,y:Y-q,r:q}); o.push({k:'light',t:'Lights',c:s.lamp?'#ffe9a8':'#8a94a0',x:X-q,y:Y-q*3.3,r:q}); return o; }
  o.push({k:'cam',t:'Photo',c:'#8fe9ff',x:X-r,y:Y-r,r},{k:'ping',t:'Sonar',c:'#35e0c9',x:X-q-4,y:Y-r*2-q-10,r:q},{k:'light',t:'Lights',c:s.lamp?'#ffe9a8':'#8a94a0',x:X-q-4,y:Y-r*2-q*3-20,r:q}); const a=action(); if(a) o.push({...a,x:X-r*2-r-14,y:Y-r,r}); return o; };
function press(k){ if(k==='cam') camera(); else if(k==='shut') S.snap=1; else if(k==='ping') ping(); else if(k==='light') light(); else act(); }
function down(ev){
  const s=S, id=ev.pointerId, x=ev.clientX, y=ev.clientY; if(s.st!=='go') return; try{ K.cv.setPointerCapture(id); }catch(_){}
  if(s.card){ if(s.card.t>.5) s.card=null; return; } if(s.help){ if(s.help.t>.35){ s.help=null; hello(); tone(700,.07,'triangle',.06); } return; } if(s.intro<5){ if(s.intro>.4) s.intro=Math.max(s.intro,4.6); return; }
  const h=K.helpAt(); if(hyp(x-h.x,y-h.y)<h.r+8){ openHelp(); return; } for(const b of btns()) if(hyp(x-b.x,y-b.y)<b.r+8){ s.bt={id,k:b.k}; if(!b.hold) press(b.k); return; }
  if(x<K.W*.46&&!s.sk) s.sk={id,x,y,cx:x,cy:y}; else if(!s.lk) s.lk={id,x,y};
}
function move(ev){ const s=S, id=ev.pointerId, x=ev.clientX, y=ev.clientY; if(s.sk&&s.sk.id===id){ const k=s.sk; k.cx=x; k.cy=y; const d=hyp(x-k.x,y-k.y); if(d>62){ k.x+=(x-k.x)*(d-62)/d; k.y+=(y-k.y)*(d-62)/d; } } if(s.lk&&s.lk.id===id){ const k=s.cam?.0034:.0062; s.ta=wrap(s.ta-(x-s.lk.x)*k); s.tp=clamp(s.tp-(y-s.lk.y)*k*.85,-1.25,1.25); s.lk.x=x; s.lk.y=y; } }
function up(ev){ for(const k of ['sk','lk','bt']) if(S[k]&&S[k].id===ev.pointerId) S[k]=null; }
function letAll(){ if(S){ S.sk=S.lk=S.bt=null; S.keys={}; } }
addEventListener('keydown',ev=>{ if(G.mode!=='climb'||!S||G.paused||ev.repeat) return; const go=ev.code==='Enter'||ev.code==='Space'||ev.code==='KeyE'; if(S.card){ if(go&&S.card.t>.5) S.card=null; return; } if(S.help){ if(go){ S.help=null; ev.preventDefault(); } return; } if(S.intro<5){ if(go) S.intro=Math.max(S.intro,4.6); return; } S.keys[ev.code]=1; if(/^Arrow|Space/.test(ev.code)) ev.preventDefault(); if(S.st!=='go') return;
  if(ev.code==='KeyC') camera(); else if(ev.code==='KeyQ') ping(); else if(ev.code==='KeyL') light(); else if(ev.code==='Space'&&S.cam) S.snap=1; else if(go&&S.mode!=='drill') act(); });
addEventListener('keyup',ev=>{ if(S) S.keys[ev.code]=0; });

/* ---------- the 3D scene ---------- */
function terrain(g,A,up,m,tint){
  const TU=5, TV_=4, du=(NU-1)/TU, dv=(NV-1)/TV_; for(let b=0;b<TV_;b++) for(let a=0;a<TU;a++){ const u0=a*du, v0=b*dv, w=du+1, h=dv+1, P=new Float32Array(w*h*3), N=new Float32Array(w*h*3), F=new Float32Array(w*h*4), ix=[]; let any=0;
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const u=u0+i, v=v0+j, k=v*NU+u, o=j*w+i, x=X0+u*C, z=Z0+v*C, gx=(A[v*NU+Math.min(NU-1,u+1)]-A[v*NU+Math.max(0,u-1)])/(2*C), gz=(A[Math.min(NV-1,v+1)*NU+u]-A[Math.max(0,v-1)*NU+u])/(2*C), l=hyp(gx,1,gz), s=up?1:-1; P[o*3]=x; P[o*3+1]=A[k]; P[o*3+2]=z; N[o*3]=s*gx/l; N[o*3+1]=-s/l; N[o*3+2]=s*gz/l; const n=fbm(x*.2,z*.2+50), bg=sst(-34,-42,z); if(tint) F.set(tint(x,A[k],z,n),o*4); else if(up){ F[o*4]=.62; F[o*4+1]=.80; F[o*4+2]=.86; F[o*4+3]=clamp(1.15+(A[k]+2.4)*.10,.18,1)*(1-.55*bg); } else { const q=lerp(.27,.36,n); F[o*4]=lerp(q,.60,bg); F[o*4+1]=lerp(q*.98,.78,bg); F[o*4+2]=lerp(q*.86,.86,bg); }
      if(i<w-1&&j<h-1){ if(Math.max(CE[k]-FL[k],CE[k+1]-FL[k+1],CE[k+NU]-FL[k+NU],CE[k+NU+1]-FL[k+NU+1])<-.6) continue; any=1; const p=o, q=o+1, r=o+w, t=r+1; if(up) ix.push(p,q,r,q,t,r); else ix.push(p,r,q,q,r,t); } }
    if(!any) continue; const G2=new THREE.BufferGeometry(); G2.setAttribute('position',new THREE.BufferAttribute(P,3)); G2.setAttribute('normal',new THREE.BufferAttribute(N,3)); G2.setAttribute('col',new THREE.BufferAttribute(F,4)); G2.setAttribute('wt',new THREE.BufferAttribute(new Float32Array(w*h),1)); G2.setIndex(ix); g.add(new THREE.Mesh(G2,m)); }
}
function herd(g,geo,m,n,ip){ const q=new THREE.InstancedMesh(geo,m,n), A=new Float32Array(n*4); for(let i=0;i<n;i++){ const v=ip(i); A.set(v,i*4); } geo.setAttribute('ip',new THREE.InstancedBufferAttribute(A,4)); q.frustumCulled=false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(q); return q; }
const E3=new THREE.Euler(0,0,0,'YXZ'), M4=new THREE.Matrix4(), P3=V3(), S3=V3();
function put(q,i,x,y,z,p,a,r,s,sy){ E3.set(p,a,r); TQ.setFromEuler(E3); q.setMatrixAt(i,M4.compose(P3.set(x,y,z),TQ,S3.set(s,sy||s,s))); }
const plainWater=()=>{ HI=K.fxOn()&&!!THREE.DataUtils; U.dg.value=0; U.oc.value.forEach(q=>q.set(0,999,0,0)); U.nt.value=noiseTex(); U.dk.value=U.sl.value=U.sv.value=0; U.fg.value=1; U.ht.value=0; };
function subMesh(g,O,far){
  const M=far?pike():minnow(), [LX,LY,LZ]=M.lamp, sub=O.sub=new THREE.Group(), sm=mat({gl:.8,d:['TWO','SUB'],two:1}); sub.add(new THREE.Mesh(M.hull,sm)); O.sm=sm; sub.lamp=M.lamp; sub.lp=M.lp; O.prop=M.at.map(a=>{ const q=new THREE.Mesh(M.prop,sm); q.position.set(...a); sub.add(q); return q; }); if(M.drill){ O.drill=new THREE.Mesh(M.drill,sm); O.drill.visible=false; sub.add(O.drill); } g.add(sub); O.hal=[-1,1].map(i=>{ const q=K.glow(0xfff0cc,.6,.9); q.position.set(i*LX,LY,LZ+.06); sub.add(q); return q; });
  O.cone=(HI?[]:[-1,1]).map(i=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(.07,2.5,10,24,1,true).translate(0,-5,0).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n,v; varying float z; void main(){ z=position.z; vec4 w=modelMatrix*vec4(position,1.); n=mat3(modelMatrix)*vec3(normalize(position.xy+1e-5),0.); v=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:`varying vec3 n,v; varying float z; ${WATER_GL} void main(){ float D=length(v), e=abs(dot(normalize(n),v/D)); gl_FragColor=vec4(vec3(1.,.96,.82)*pow(e,2.5)*exp(-z*.32)*smoothstep(10.,5.,z)*.34*lk*smoothstep(.4,2.5,D),1.); }`})); m.position.set(i*LX,LY,LZ); m.rotation.y=-i*.02; m.frustumCulled=false; m.renderOrder=7; sub.add(m); return m; });
  O.rope=new THREE.Mesh(Cyl(.02,.02,1,6).translate(0,.5,0),new THREE.MeshBasicMaterial({color:0xd8c820})); g.add(O.rope);
}
function water3(g,O,rg){
  { const n=low()?350:HI?2400:800, p=new Float32Array(n*3).map(()=>rg()), q=new THREE.BufferGeometry(); q.setAttribute('position',new THREE.BufferAttribute(p,3)); const m=new THREE.Points(q,O.sn=new THREE.ShaderMaterial({uniforms:Object.assign({px:{value:1}},U),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,defines:HI?{HI:''}:{},vertexShader:`varying float a,nz,wm; uniform float px; ${WATER_GL} void main(){ nz=0.; vec3 b=vec3(26.,16.,26.), q=position*b+vec3(sin(t*.1+position.y*30.)*.4,-t*.09,t*.05); vec3 w=mod(q-cameraPosition+b*.5,b)-b*.5+cameraPosition; vec3 L=w-lp; float d=length(L), c=smoothstep(.8,.97,dot(L/d,ld)); float D=length(w-cameraPosition); wm=0.; if(ht>0.) for(int i=0;i<3;i++) wm=max(wm,ht*exp(-max(0.,length(w-vt[i])-5.)*.05)); a=(.10*opn(w.z)+.16*wm+lk*c*9./(6.+d*d))*smoothstep(13.,6.,D)*smoothstep(.5,1.6,D);
#ifdef HI
  float fl=step(.72,fract(position.y*57.)), tw=pow(abs(sin(t*(.8+position.x*2.)+position.z*60.)),14.); a*=1.+fl*tw*7.; float nr=smoothstep(3.2,.7,D); a*=mix(1.,.16,nr); nz=nr;
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); gl_PointSize=clamp(px*(.012+.022*fract(position.x*91.))*(1.+nz*3.)/D,1.,7.+nz*26.); }`,fragmentShader:'varying float a,nz,wm; void main(){ float r=length(gl_PointCoord-.5)*2.; float s=mix(smoothstep(1.,.2,r),smoothstep(1.,.86,r)*(.55+.45*smoothstep(.5,.95,r)),nz); gl_FragColor=vec4(mix(vec3(.8,.97,1.),vec3(1.5,.62,.16),wm)*a*s,1.); }'})); m.frustumCulled=false; m.renderOrder=8; g.add(m); }
  { const n=low()?160:HI?1500:420, q=new THREE.BufferGeometry(), D=O.bits={n,h:0,p:new Float32Array(n*3).fill(-999),v:new Float32Array(n*3),k:new Uint8Array(n),l:new Float32Array(n),a:new Float32Array(n*2)}; D.pa=new THREE.BufferAttribute(D.p,3); D.aa=new THREE.BufferAttribute(D.a,2); q.setAttribute('position',D.pa); q.setAttribute('k',D.aa); const m=new THREE.Points(q,O.bm=new THREE.ShaderMaterial({uniforms:Object.assign({px:{value:1}},U),transparent:true,depthWrite:false,vertexShader:`attribute vec2 k; varying vec2 c; varying float o; uniform float px; ${WATER_GL} void main(){ c=k; o=opn(position.z); vec4 m=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(px*(k.x<.5?.05:k.x<1.5?.06:k.x<2.5?.22:k.x<3.5?.10:.7)/max(.3,-m.z),1.5,k.x>3.5?90.:k.x>1.5?40.:px*.016); if(k.y<=0.) gl_Position=vec4(9.); }`,fragmentShader:'varying vec2 c; varying float o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.) discard; float a=min(1.,c.y); vec3 f=vec3(.75,.95,1.)*(.35+.65*o); if(c.x>3.5){ gl_FragColor=vec4(vec3(.80,.90,.98),a*.13*(1.-r)*(1.-r)); return; } if(c.x>2.5){ float s=pow(1.-r,2.); gl_FragColor=vec4(vec3(.15,.85,1.)*(1.+2.*s),min(1.,c.y*.8)*s); return; } if(c.x>1.5){ gl_FragColor=vec4(vec3(.20,.22,.20)*(.3+.7*o),a*.35*(1.-r)); return; } if(c.x>.5) a*=.25+.75*smoothstep(.5,.95,r)+smoothstep(.35,.0,length(q+vec2(.35,.4))); gl_FragColor=vec4(f,a*.85); }'})); m.frustumCulled=false; m.renderOrder=9; g.add(m); }
}
function build(){
  K.clearScene(); make(); plainWater(); const s=S, g=new THREE.Group(), cg=new THREE.Group(), O=GL.dvO={n:0,init:0,cam:V3(),look:V3()}; GL.grp=g; GL.camGrp=cg; GL.scene.add(g); GL.camera.add(cg); GL.camera.up.set(0,1,0);
  sky3(g); if(HI) heights(CE,FL,NU,NV,X0,Z0,C);
  terrain(g,CE,1,mat({d:['ROCK','ICE']})); terrain(g,FL,0,O.fm=mat({d:['ROCK'],gl:.05}));
  // the hole: a lit shaft through the ice, and the daylight that falls out of it
  const hole=new THREE.Mesh(join([pt(Cyl(HOLE,HOLE,2.4,36,1),0xdff8fa,[0,-.9,0],0,0,.95),pt(new THREE.CircleGeometry(HOLE+.12,36),0xf4ffff,[0,.38,0],[Math.PI/2,0,0],0,1.05)]),mat({two:1,d:['TWO']})); g.add(hole);
  const beam=(r0,r1,len,k,x,y,z)=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,len,36,1,true).translate(0,-len/2,0),new THREE.ShaderMaterial({uniforms:Object.assign({k:{value:k},L:{value:len}},U),transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n,v; varying float y; void main(){ y=position.y; vec4 w=modelMatrix*vec4(position,1.); n=normalize(mat3(modelMatrix)*vec3(position.x,0.,position.z)); v=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:`varying vec3 n,v; varying float y; uniform float k,L; ${WATER_GL} void main(){ float D=length(v), e=abs(dot(normalize(n.xz),normalize(v.xz))); float a=pow(e,2.2)*exp(y/L*2.6)*smoothstep(-L,-L*.7,y)*k*exp(-D*.022)*(.86+.14*sin(t*.8+y*.5+n.x*4.)); gl_FragColor=vec4(vec3(.35,.92,.92)*a,1.); }`})); m.position.set(x,y,z); m.frustumCulled=false; m.renderOrder=6; g.add(m); return m; };
  O.hi=HI; beam(HOLE-.04,3.6,27,HI?.16:.22,0,-2,0); if(!HI) beam(.8,1.9,20,.13,0,-2,0); if(!HI) for(const [x,z,k] of [[-15,-12,.10],[17,8,.09],[-24,17,.08],[8,-23,.10],[33,-2,.07]]) beam(.7,2.4,15,k,x,ice(x,z),z);
  // Minnow
  subMesh(g,O);
  // loose ice
  const cm=mat({inst:1,d:['ROCK','ICE']}), nC=low()?95:160; O.ch=[0,1,2].map(k=>herd(g,chunk(k),cm,nC,()=>[0,1,1,0])); O.br=herd(g,brine(),mat({inst:1,two:1,d:['ROCK','ICE','TWO']}),s.br.length,()=>[0,1,1,0]);
  // the sea floor: stones, stars, sponges, ice crystals
  const rg=mulberry(8), spot=(n,fn,z0)=>{ const L=[]; for(let i=0;i<n*8&&L.length<n;i++){ const x=-70+rg()*140, z=-36+rg()*88; if(ice(x,z)-bed(x,z)>7) L.push([x,z]); } return L; };
  { const L=spot(low()?90:190), q=herd(g,join([pt(new THREE.IcosahedronGeometry(1,1),0x6a665e)]),mat({inst:1,d:['ROCK']}),L.length,()=>[0,1,.5+rg()*.7,0]); L.forEach(([x,z],i)=>{ const r=.08+rg()*rg()*rg()*1.1; put(q,i,x,bed(x,z)+r*.1,z,rg()*3,rg()*6,rg()*3,r,r*.7); }); }
  { const L=spot(low()?50:100).concat(S.spon.map(q=>[q.x+.9,q.z+.3])), q=herd(g,star(),mat({inst:1}),L.length,()=>[0,1,.7+rg()*.5,0]); L.forEach(([x,z],i)=>put(q,i,x,bed(x,z)+.03,z,0,rg()*6,0,1+rg()*1.1)); }
  { const L=spot(low()?60:150), q=herd(g,plates(),mat({inst:1,two:1,d:['TWO','THIN'],gl:1}),L.length,()=>[0,1,1,0]); L.forEach(([x,z],i)=>put(q,i,x,bed(x,z)-.05,z,0,rg()*6,0,.35+rg()*rg()*.8)); }
  { const q=herd(g,sponge(),mat({inst:1,two:1,d:['TWO','ROCK'],gl:.05}),s.spon.length,()=>[0,1,.9+rg()*.2,0]); s.spon.forEach((p,i)=>put(q,i,p.x,p.y,p.z,0,rg()*6,0,p.s)); }
  { const L=spot(low()?40:80), q=herd(g,anemone(),mat({inst:1,d:['ANEM']}),L.length,()=>[rg()*6,1,.55+rg()*.4,0]); L.forEach(([x,z],i)=>put(q,i,x,bed(x,z)-.03,z,0,rg()*6,0,.8+rg()*.8)); }
  // animals
  O.seal=herd(g,seal(),mat({inst:1,d:['SWIM'],kw:1.6,sp:4.2,am:.26,gl:.5}),s.seal.length,()=>[rg()*6,1,1,0]); O.pen=herd(g,penguin(),mat({inst:1,d:['FLAP'],gl:.5}),s.pen.length,()=>[rg()*6,1,1,0]); O.fish=herd(g,fish(),mat({inst:1,two:1,d:['SWIM','TWO'],kw:16,sp:11,am:.022,gl:1}),s.fish.length,()=>[rg()*6,1,.8+rg()*.4,0]); O.krill=herd(g,krill(),mat({inst:1,gl:.8}),s.krill.length,()=>[0,1,.8+rg()*.5,0]);
  O.jel=herd(g,jelly(),mat({inst:1,two:1,op:.86,dw:1,d:['JELLY','TWO','THIN'],gl:.6}),s.jel.length,i=>[s.jel[i].ph,1,1,0]); O.comb=herd(g,comb(),mat({inst:1,op:.55,dw:1,d:['COMB','THIN'],gl:1}),s.comb.length,()=>[rg()*6,1,1,0]); O.spid=herd(g,spider(),mat({inst:1,d:['LEGS']}),s.spid.length,()=>[0,1,1,0]);
  O.gard=herd(g,anemone(),mat({inst:1,d:['ANEM','THIN']}),Math.max(1,s.gard.length),()=>[rg()*6,.2,.95+rg()*.15,0]); s.gard.forEach((p,i)=>put(O.gard,i,p.x,p.y,p.z,Math.PI+(rg()-.5)*.3,rg()*6,0,p.s*1.25));
  // drifting specks, and bits of ice, bubbles and silt
  water3(g,O,rg);
}
/* what the propeller leaves behind: a few bubbles, and in the dark the glow of tiny plankton that light up when stirred */
function wake(sub,dt,glow){ const s=S, v=hyp(s.vx,s.vy,s.vz), p=TV.set((Math.random()-.5)*.9,(Math.random()-.5)*.9,-1.5).applyMatrix4(sub.matrixWorld); if(Math.random()<dt*Math.abs(s.iy)*14) puff(p.x,p.y,p.z,1,1,.25); if(glow&&v>.7&&Math.random()<dt*v*14) puff(p.x,p.y,p.z,2,3,.35); const h=s.y-bed(s.x,s.z); if(h<2.4&&v>.8&&Math.random()<dt*v*8) puff(s.x+(Math.random()-.5),bed(s.x,s.z)+.15,s.z+(Math.random()-.5),1,2,.4); }
function bitsStep(O,dt,T){
  { const D=O.bits; for(let i=0;i<D.n;i++){ if(D.l[i]<=0){ D.a[i*2+1]=0; continue; } D.l[i]-=dt; const k=D.k[i], j=i*3, q=Math.exp(-dt*2.2); D.v[j]*=q; D.v[j+2]*=q; D.v[j+1]+=((k===1?1.3:k===0?.45:k===3?.02:-.1)-D.v[j+1])*(1-q); D.p[j]+=D.v[j]*dt+(k===1?Math.sin(T*9+i)*.25*dt:0); D.p[j+1]+=D.v[j+1]*dt; D.p[j+2]+=D.v[j+2]*dt; if(k<2&&!U.sv.value&&D.p[j+1]>ice(D.p[j],D.p[j+2])-.05) D.v[j+1]=-.02; D.a[i*2]=k; D.a[i*2+1]=D.l[i]; } D.pa.needsUpdate=D.aa.needsUpdate=true; }
}
function update(){
  const s=S, O=GL.dvO; if(!O) return; const dt=G.paused?0:Math.max(GL.dt,0), T=K.clock0(), c=GL.camera, e=k=>O.init?1-Math.exp(-dt*k):1; clockIt(); U.t.value=T%1000; const pxs=GL.renderer.getDrawingBufferSize(O.v2||(O.v2=new THREE.Vector2())).y/(2*Math.tan(c.fov*Math.PI/360)); O.sn.uniforms.px.value=O.bm.uniforms.px.value=pxs;
  // the sub
  const bob=Math.sin(T*.9)*.03, sub=O.sub; sub.position.set(s.x,s.y+bob,s.z); sub.rotation.set(-s.p,s.a,s.roll+Math.sin(T*.7)*.015,'YXZ'); sub.visible=!s.cam||s.mode!=='swim'; sub.updateMatrixWorld(true); O.sp=(O.sp||0)+dt*(3+Math.abs(s.iy)*30)*(s.iy<0?-1:1); O.prop.forEach((q,i)=>q.rotation.z=i%3?O.sp:-O.sp); const dm=s.mode==='drill'; O.drill.visible=dm; if(dm){ const d=s.dr||{m:1.2}; O.drill.position.set(0,.05+.62*sst(.3,1.1,s.mt)*(s.core?1:1)+Math.min(d.m,1.2)*.25,-.05); O.drill.rotation.y+=dt*(d.on?16:0); }
  O.lk=(O.lk==null?1:O.lk)+(s.lamp-(O.lk==null?1:O.lk))*e(9); U.lk.value=O.lk; U.lp.value.set(0,.2,.9).applyMatrix4(sub.matrixWorld); U.ld.value.set(0,0,1).transformDirection(sub.matrixWorld); O.hal.forEach(h=>{ h.material.opacity=.55*O.lk; }); if(O.hi!==(K.fxOn()&&!!THREE.DataUtils)&&O.n>3){ GL.key=null; } if(O.hi){ lamps(sub); casters([].concat(s.seal.map(q=>[q.x,q.y,q.z,.62]),s.pen.map(q=>[q.x,q.y,q.z,.3]),s.jel.map(q=>[q.x,q.y,q.z,.5*q.s]),s.spid.map(q=>[q.x,q.y,q.z,.28*q.s]),s.ch.filter(q=>q.r>.16).map(q=>[q.x,q.y,q.z,q.r]))); if(dt&&s.st==='go'&&s.intro>5) wake(sub,dt,!s.lamp||s.z<-52); } O.cone.forEach(h=>h.visible=O.lk>.02&&!s.cam);
  { const h=s.intro<5||s.mode==='home'; O.rope.visible=h; if(h){ const up=Math.abs(Math.sin(s.p))*(s.p>0?.5:.75)+.7; O.rope.position.set(s.x,s.y+up,s.z); O.rope.scale.y=Math.max(.1,1.6-s.y-up); } }
  if(s.ping){ const p=s.ping; U.sp.value.set(p.x,p.y,p.z); U.sr.value=p.t*24; U.sk.value=sst(4.4,2.6,p.t); } else U.sk.value=0;
  // everything loose and alive
  { const n=[0,0,0], cap=O.ch[0].count0||(O.ch[0].count0=O.ch[0].instanceMatrix.count); for(const q of s.ch){ const m=O.ch[q.g], i=n[q.g]; if(i>=cap) continue; m.setMatrixAt(i,M4.compose(P3.set(q.x,q.y,q.z),q.q,S3.setScalar(q.r))); n[q.g]++; } O.ch.forEach((m,i)=>{ m.count=n[i]; m.instanceMatrix.needsUpdate=true; }); s.br.forEach((b,i)=>{ put(O.br,i,b.x,b.y,b.z,0,i,0,b.live?1.15:.0001,b.live?b.l:.0001); }); O.br.instanceMatrix.needsUpdate=true; }
  const upd=(m,A,fn)=>{ for(let i=0;i<A.length;i++) fn(m,i,A[i]); m.instanceMatrix.needsUpdate=true; }; upd(O.seal,s.seal,(m,i,q)=>put(m,i,q.x,q.y,q.z,-q.p,q.a,Math.sin(T*.5+q.ph)*.2,1)); upd(O.pen,s.pen,(m,i,q)=>put(m,i,q.x,q.y,q.z,-q.p,q.a,Math.sin(T*1.3+q.ph)*.4,1.05)); upd(O.fish,s.fish,(m,i,q)=>put(m,i,q.x,q.y,q.z,-q.p*.6,q.a,0,1.25)); upd(O.krill,s.krill,(m,i,q)=>put(m,i,q.x,q.y,q.z,.3,q.a,0,1.5)); upd(O.jel,s.jel,(m,i,q)=>put(m,i,q.x,q.y,q.z,Math.sin(T*.2+q.ph)*.18,T*.05,Math.cos(T*.17+q.ph)*.15,q.s)); upd(O.comb,s.comb,(m,i,q)=>put(m,i,q.x,q.y,q.z,Math.sin(T*.3+q.ph)*.5,T*.2+q.ph,.3,1.5)); upd(O.spid,s.spid,(m,i,q)=>put(m,i,q.x,q.y,q.z,0,q.a,0,q.s));
  { const A=O.spid.geometry.attributes.ip; s.spid.forEach((q,i)=>A.array[i*4+1]=q.wk); A.needsUpdate=true; if(s.z<-80){ const B=O.gard.geometry.attributes.ip; s.gard.forEach((q,i)=>B.array[i*4+1]=q.op); B.needsUpdate=true; } }
  bitsStep(O,dt,T);
  // the camera
  const f=V3(Math.sin(s.a)*Math.cos(s.p),Math.sin(s.p),Math.cos(s.a)*Math.cos(s.p)); let fov=big()?68:58; if(s.intro<5){ const k=sst(1,5,s.intro); O.cam.set(lerp(2.4,0,k),lerp(-9.5,s.y+1.4,k),lerp(4.2,5.4,k)); O.look.set(0,lerp(-2.4,s.y+.3,sst(0,3.6,s.intro)),lerp(0,-1,k)); O.init=0; c.position.copy(O.cam); c.lookAt(O.look); }
  else if(s.mode==='home'||s.st==='done'){ O.cam.lerp(P3.set(2.2,-10.5,4.4),e(3)); O.look.lerp(P3.set(s.x,s.y+.3,s.z),e(4)); c.position.copy(O.cam); c.lookAt(O.look); O.back=1; }
  else if(s.cam&&s.mode==='swim'){ c.position.set(s.x+f.x*1.1,s.y+f.y*1.1+bob,s.z+f.z*1.1); c.lookAt(s.x+f.x*9,s.y+f.y*9+bob,s.z+f.z*9); fov=big()?56:44; O.back=1; }
  else { const cp=s.mode==='drill'?.3:s.p, ca=s.mode==='drill'?s.a+.75:s.a, D=s.mode==='drill'?(big()?7.4:5.6):6.4, bx=-Math.sin(ca)*Math.cos(cp*.8), bz=-Math.cos(ca)*Math.cos(cp*.8), by=-Math.sin(cp*.8), u=s.mode==='drill'?.1:1.6; let d=1.4; const near=s.ch.filter(o=>o.r>.5&&Math.abs(o.x-s.x)<9&&Math.abs(o.z-s.z)<9); for(let q=1.4;q<=D;q+=.3){ const x=s.x+bx*q, y=s.y+by*q+u*Math.min(1,q/2.5), z=s.z+bz*q; if(!inside(x,y,z,.42)||near.some(o=>hyp(o.x-x,o.y-y,o.z-z)<o.r+.25)) break; d=q; } O.d=O.d==null||O.back?d:O.d+(d-O.d)*e(d<O.d?14:2.5); const X=s.x+bx*O.d, Z=s.z+bz*O.d; let Y=s.y+by*O.d+u*Math.min(1,O.d/2.5); const hi=ice(X,Z)-.42, lo=bed(X,Z)+.42; if(hi>lo) Y=clamp(Y,lo,hi);
    if(!O.init||O.back) O.cam.set(X,Y,Z); else O.cam.lerp(P3.set(X,Y,Z),e(10)); O.back=0; O.look.set(s.x+f.x*3,s.y+f.y*3+.45,s.z+f.z*3); if(s.mode==='drill') O.look.set(s.x,s.y+(big()?-.4:.3),s.z); c.position.copy(O.cam); if(s.shake>.01){ c.position.x+=Math.sin(T*61)*.05*s.shake; c.position.y+=Math.cos(T*53)*.05*s.shake; } c.lookAt(O.look); O.init=1; }
  if(Math.abs((O.fov||0)-fov)>.1){ O.fov=O.fov==null||!O.n?fov:O.fov+(fov-O.fov)*Math.min(1,dt*9+.001); c.fov=O.fov; c.updateProjectionMatrix(); } O.n++; const oz=t=>lerp(.10,1,sst(-60,-37,t)); U.co.value=oz(c.position.z); c.updateMatrixWorld(true);
}

/* ---------- the screen ---------- */
function mark(o,n,colr,sm){ const W=K.W, H=K.H, SA=K.SA, p=K.proj(o.x,o.y,o.z), d=hyp(o.x-S.x,o.y-S.y,o.z-S.z), behind=p.z>1; if(sm&&(behind||p.x<20||p.x>W-20||p.y<90||p.y>H*.74)) return; const px=behind?W-p.x:p.x, off=behind||px<26||px>W-26?px<W/2?-1:1:0, x=off?off<0?SA.l+34:W-SA.r-34:px, y=clamp(behind?H*.45:p.y,SA.t+150,H*.60); ctx.strokeStyle=ctx.fillStyle=colr; ctx.lineWidth=2.5; ctx.beginPath(); if(off){ ctx.moveTo(x+off*14,y); ctx.lineTo(x-off*5,y-11); ctx.lineTo(x-off*5,y+11); ctx.closePath(); ctx.fill(); } else { const r=sm?6:9; ctx.moveTo(x,y-r); ctx.lineTo(x+r,y); ctx.lineTo(x,y+r); ctx.lineTo(x-r,y); ctx.closePath(); ctx.stroke(); } const tx=n+' '+K.len(Math.round(d)); ctx.font='700 14px '+K.FONT; const w=ctx.measureText(tx).width/2+8; txt(tx,clamp(x,SA.l+w,W-SA.r-w),y-16,14,colr,'center',.95,700); }
function round(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function cardHUD(){
  const c=S.card, W=K.W, H=K.H, side=!big(), w=Math.min(W-28,side?680:390), iw=side?w*.46:w-28, ih=c.cv?iw*.75:side?iw*.6:120, L=c.k?LIFE[c.k]:c.core?{n:'Ice core, '+cm(1.2),f:'Tiny algae live in the bottom few centimeters of the sea ice and stain it brown. In winter they feed the krill, and krill feed almost everything else.'}:{n:'Deep water, sealed',f:'This water is colder than freezing, about -1.9 °C. Salt keeps it liquid. The lab will look for traces of everything that swam through it.'}; const fs=side?16:17, tw=side?w-iw-46:w-32; ctx.font='600 '+fs+'px '+K.FONT; let ln=1, cur=''; for(const q of L.f.split(' ')){ const z=cur?cur+' '+q:q; if(cur&&ctx.measureText(z).width>tw){ ln++; cur=q; } else cur=z; }
  const th=ln*fs*1.2+68, h=side?Math.max(ih+28,th+42):ih+28+th+34, x=(W-w)/2, y=Math.max(K.SA.t+8,(H-h)/2), a=clamp(c.t*5,0,1); ctx.globalAlpha=1; ctx.fillStyle='rgba(2,14,22,'+.55*a+')'; ctx.fillRect(0,0,W,H); ctx.fillStyle='#0b1a22'; ctx.strokeStyle='#8fe9ff'; ctx.lineWidth=2; round(x,y,w,h,10); ctx.fill(); ctx.stroke(); const ix=x+14, iy=y+14;
  if(c.cv) ctx.drawImage(c.cv,ix,iy,iw,ih); else if(c.core){ const cy=iy+ih/2, r=Math.min(26,ih*.2); ctx.save(); round(ix+10,cy-r,iw-20,r*2,r*.5); ctx.clip(); const g=ctx.createLinearGradient(ix,0,ix+iw,0); g.addColorStop(0,'#eefaff'); g.addColorStop(.3,'#bfe6f2'); g.addColorStop(.62,'#8fcfe0'); g.addColorStop(.86,'#a8d4d4'); g.addColorStop(.9,'#a08a3c'); g.addColorStop(1,'#5a4414'); ctx.fillStyle=g; ctx.fillRect(ix,cy-r,iw,r*2); const rr=mulberry(5); for(let i=0;i<46;i++){ ctx.fillStyle='rgba(255,255,255,'+.1*rr()+')'; ctx.fillRect(ix+rr()*iw*.86,cy-r,1+rr()*5,r*2); } ctx.fillStyle='rgba(255,255,255,.35)'; ctx.fillRect(ix,cy-r*.6,iw,r*.22); ctx.restore(); txt('Top',ix+12,cy+r+20,14,'#9fc4d0'); txt('Bottom',ix+iw-12,cy+r+20,14,'#d8b860','right'); }
  else { const cx=ix+iw/2, cy=iy+ih/2, k=Math.min(1,ih/130); ctx.fillStyle='#d8e4e8'; ctx.fillRect(cx-60*k,cy-22*k,120*k,44*k); ctx.fillStyle='rgba(40,150,180,.55)'; ctx.fillRect(cx-54*k,cy-17*k,108*k,34*k); ctx.fillStyle='#f06a24'; for(const q of [-1,1]) ctx.fillRect(cx+q*66*k-8*k,cy-28*k,16*k,56*k); }
  const X=side?ix+iw+18:ix+2, Y=side?iy+22:iy+ih+28; txt(L.n,X,Y,23,'#8fe9ff'); let yy=Y+24; if(c.k){ txt(starRow(c.q),X,yy,18,'#ffd23d'); if(c.nw) txt('New in your photo log',X+66,yy,15,'#5dff8a'); } else if(c.core) txt(Math.round(c.core*100)+'% clean',X,yy,16,'#ffd23d'); else txt('From '+K.len(Math.round(-wy()))+' down',X,yy,16,'#ffd23d'); txtWrap(L.f,X,yy+24,fs,'#fbe9d0',tw,'left',1,600); txt('Tap to go on',x+w/2,y+h-14,15,'#9fc4d0','center',.6+.4*Math.sin(c.t*4));
}
/* test pages only: the speed in pictures a second, always on screen, on the left below the gauges */
function speedTag(s){ if(!K.test) return; const x=K.SA.l+8, y=K.H*(K.H>K.W?.30:.52), v=Math.round(s.fps||0); const q=v?'Speed '+v+(HI?' rich':' plain')+' '+Math.round((GL.res||1)*100)+'%':'Speed: measuring'; ctx.globalAlpha=1; ctx.fillStyle='rgba(3,12,22,.75)'; ctx.fillRect(x,y,162,30); txt(q,x+8,y+21,17,v>=50?'#5dff8a':v>=30?'#ffd23d':v?'#ff9a3c':'#fbe9d0'); }
function hud(){
  const s=S, W=K.W, H=K.H, SA=K.SA, bg=big(); if(s.snap){ s.snap=0; if(s.cam&&s.st==='go'&&!s.card) shoot(); } if(G.mode==='results') return;
  if(s.red>0){ const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.65); g.addColorStop(0,'rgba(255,60,80,0)'); g.addColorStop(1,'rgba(255,60,80,'+.5*s.red+')'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
  speedTag(s);
  if(s.intro<5){ const a=clamp(Math.min(s.intro*2,(5-s.intro)*2),0,1); txt('Under the Ice',W/2,H*.16,bg?40:36,'#fbe9d0','center',a,800); txt('Antarctica, Earth. First dive for Minnow.',W/2,H*.16+28,bg?17:17,'#fbe9d0','center',a*.9); return; }
  if(s.help){ K.helpHUD(s); return; } if(s.card){ cardHUD(); return; } if(s.st!=='go'||s.mode==='home') return;
  // gauges
  const x0=SA.l+16, y0=SA.t+18, w=bg?136:160, f=clamp(s.bat/100,0,1), cb=f<.15?'#ff4f6d':f<.3?'#ffc23d':'#35e0c9', hb=s.hull<35?'#ff4f6d':s.hull<70?'#ffc23d':'#fbe9d0', L=[[s.core?'Ice core aboard':'Ice core: not yet',s.core?'#5dff8a':'rgba(251,233,208,.75)'],[s.water?'Water aboard':'Deep water: not yet',s.water?'#5dff8a':'rgba(251,233,208,.75)'],[`Sea life ${Object.keys(s.got).length} of ${IDS.length}`,'#8fe9ff']];
  if(s.cam) L.length=0; ctx.fillStyle='rgba(3,16,24,.5)'; ctx.fillRect(x0-8,y0-13,w+16,66+19*L.length); txt('Power '+Math.ceil(s.bat)+'%',x0,y0+5,17,cb); ctx.fillStyle='rgba(251,233,208,.18)'; ctx.fillRect(x0,y0+11,w,8); ctx.fillStyle=cb; ctx.fillRect(x0,y0+11,w*f,8); ctx.fillStyle='rgba(251,233,208,.18)'; ctx.fillRect(x0,y0+23,w,4); ctx.fillStyle=hb; ctx.fillRect(x0,y0+23,w*s.hull/100,4); txt('Depth '+K.len(Math.round(-s.y)),x0,y0+45,16,'#fbe9d0'); L.forEach((q,i)=>txt(q[0],x0,y0+65+19*i,15,q[1],'left',1,600));
  if(!s.cam&&s.mode==='swim'&&s.known>s.t){ const a=clamp((s.known-s.t)/2,0,1); if(a>.05){ mark({x:0,y:-3,z:0},'Hole','#5dff8a'); if(!s.core) mark({x:CORE.x,y:ice(CORE.x,CORE.z)-.4,z:CORE.z},'Drill here','#ffd23d'); if(!s.water) mark({x:WATER.x,y:wy(),z:WATER.z},'Deep water','#ffd23d'); if(s.z>-44) mark(MOUTH,'Ice cave','#8fd3ff'); if(s.known-s.t>8) for(const o of s.blip) mark(o,known(o.k)?LIFE[o.k].n:'Something alive','#ff9fd6',1); } }
  if(s.cam&&s.mode==='swim'){ const q=frame(), b=best(), cl=b?b.dark||b.shut?'#ffc23d':b.q>2?'#5dff8a':'#ffd23d':'rgba(251,233,208,.8)', l=26; ctx.strokeStyle=cl; ctx.lineWidth=3; ctx.beginPath(); for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){ const X=q.x+u*q.w, Y=q.y+v*q.h, sx=u?-1:1, sy=v?-1:1; ctx.moveTo(X+sx*l,Y); ctx.lineTo(X,Y); ctx.lineTo(X,Y+sy*l); } ctx.stroke(); txt(b?(b.dark?'Too dark':b.shut?'Wait until they open':(known(b.k)?LIFE[b.k].n:'Unknown animal')+'  '+starRow(b.q)):'Find something alive',W/2,q.y+q.h+24,18,cl,'center'); }
  if(s.mode==='drill'&&s.dr){ const d=s.dr, bw=bg?250:280, x=W/2-bw/2, y=bg?H*.64:H*.74; ctx.fillStyle='rgba(3,16,24,.72)'; ctx.fillRect(x-10,y-32,bw+20,84); txt('Core '+cm(Math.min(1.2,d.m))+' of '+cm(1.2),x,y-12,16,'#fbe9d0'); ctx.fillStyle='rgba(251,233,208,.2)'; ctx.fillRect(x,y-4,bw,8); ctx.fillStyle='#8fe9ff'; ctx.fillRect(x,y-4,bw*clamp(d.m/1.2,0,1),8); ctx.fillStyle='rgba(143,233,255,.25)'; ctx.fillRect(x,y+16,bw,16); ctx.fillStyle='rgba(93,255,138,.6)'; ctx.fillRect(x+bw*.4,y+16,bw*.4,16); ctx.fillStyle='rgba(255,79,109,.7)'; ctx.fillRect(x+bw*.8,y+16,bw*.2,16); ctx.fillStyle='#fff'; ctx.fillRect(x+bw*d.h-2.5,y+11,5,26); txt(d.jam>0?'Jammed':'Load on the bit',x,y+48,14,d.jam>0?'#ff6f7d':'#fbe9d0'); }
  if(s.mode==='water'&&s.mt>1){ const p=K.proj(WATER.x,wy(),WATER.z), x=clamp(p.x,60,W-60), y=clamp(p.y,SA.t+130,H*.62), ok=s.wd<1.7, cl=ok?'#5dff8a':'#ffc23d'; ctx.lineWidth=5; ctx.strokeStyle='rgba(251,233,208,.25)'; ctx.beginPath(); ctx.arc(x,y,44,0,TAU); ctx.stroke(); ctx.strokeStyle=cl; ctx.beginPath(); ctx.arc(x,y,44,-Math.PI/2,-Math.PI/2+TAU*s.wt); ctx.stroke(); txt(ok?'Hold still':'Too far, come back',x,y+72,17,cl,'center'); }
  if(s.sk){ ctx.strokeStyle='rgba(251,233,208,.5)'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(s.sk.x,s.sk.y,50,0,TAU); ctx.stroke(); ctx.fillStyle='rgba(251,233,208,.4)'; ctx.beginPath(); ctx.arc(s.sk.cx,s.sk.cy,22,0,TAU); ctx.fill(); } else if(s.t<14&&s.mode==='swim'&&!s.cam){ const x=SA.l+(bg?84:96), y=H-SA.b-(bg?110:86); ctx.strokeStyle='rgba(251,233,208,.35)'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(x,y,44,0,TAU); ctx.stroke(); txt('Drive',x,y+5,15,'#fbe9d0','center',.7); txt('Drag here to steer',W*(bg?.7:.75),H*(bg?.36:.3),15,'#fbe9d0','center',.6); }
  for(const b of btns()){ const held=s.bt&&s.bt.k===b.k; ctx.globalAlpha=1; ctx.fillStyle=held?'rgba(251,233,208,.35)':'rgba(3,16,24,.6)'; ctx.strokeStyle=b.c; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,TAU); ctx.fill(); ctx.stroke(); if(b.k==='shut'){ ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(b.x,b.y,b.r-8,0,TAU); ctx.fill(); continue; } const pr=b.t.split(' '), z=b.r>38?17:14; if(pr.length>1){ txt(pr[0],b.x,b.y-2,z,b.c,'center'); txt(pr.slice(1).join(' '),b.x,b.y+16,z,b.c,'center'); } else txt(b.t,b.x,b.y+5,z,b.c,'center'); }
  { const h=K.helpAt(); ctx.fillStyle='rgba(3,16,24,.6)'; ctx.strokeStyle='#8fe9ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(h.x,h.y,h.r,0,TAU); ctx.fill(); ctx.stroke(); txt('?',h.x,h.y+6,18,'#8fe9ff','center'); }
  if(s.msgT>0&&!(s.cam&&!bg)){ const a=clamp(s.msgT*2,0,1); ctx.font='700 18px '+K.FONT; txtWrap(s.msg,W/2,bg?SA.t+182:SA.t+34,18,'#ffd98a',bg?W-48:Math.min(W-2*(w+90),520),'center',a,700); }
  if(s.flash>0){ ctx.fillStyle='rgba(255,255,255,'+.8*s.flash+')'; ctx.fillRect(0,0,W,H); s.flash=Math.max(0,s.flash-GL.dt*4-.02); }
}
const HOW={h_dive:{t:'Flying Minnow',s:'Steer like a slow aircraft. Power is your timer.',r:[['stick','Drag on the left to drive and turn. Drag on the right to point the nose, up and down too.'],['dvping','Sonar draws the dark for a moment and shows the hole, your jobs and anything alive.'],['dvice','Loose ice breaks when you push into it. Go gently at rock and thick ice.'],['dvcam','Tap Photo, put an animal in the frame and tap the shutter. Many shy away from bright lights.'],['dvhole','Drill the ice core, seal deep water, then come back up through the bright hole.']]}};
const ICONS={
 dvping:(c,x,y,s,T,L,D)=>{ D('#fbe9d0',0,0,.12); for(let i=0;i<3;i++){ const k=(T*.5+i/3)%1; c.globalAlpha=1-k; c.strokeStyle='#35e0c9'; c.lineWidth=3; c.beginPath(); c.arc(x,y,(.15+.8*k)*s,0,TAU); c.stroke(); } c.globalAlpha=1; },
 dvice:(c,x,y,s,T,L,D)=>{ const k=Math.max(0,Math.sin(T*1.5))*.35; c.fillStyle='#c4ecf4'; for(const [a,b,d,e] of [[-.45,-.35,-1,-1],[.05,-.45,.6,-1],[-.35,.1,-.8,1],[.15,.05,1,.7]]){ c.beginPath(); c.moveTo(x+(a+d*k)*s,y+(b+e*k)*s); c.lineTo(x+(a+.42+d*k)*s,y+(b+.08+e*k)*s); c.lineTo(x+(a+.3+d*k)*s,y+(b+.42+e*k)*s); c.closePath(); c.fill(); } },
 dvcam:(c,x,y,s,T,L,D)=>{ L('#8fe9ff',4,[-.8,-.35],[-.8,-.65],[-.45,-.65]); L('#8fe9ff',4,[.8,-.35],[.8,-.65],[.45,-.65]); L('#8fe9ff',4,[-.8,.35],[-.8,.65],[-.45,.65]); L('#8fe9ff',4,[.8,.35],[.8,.65],[.45,.65]); const k=Math.sin(T*2)*.12; c.fillStyle='#ffb48a'; c.beginPath(); c.ellipse(x+k*s,y,.32*s,.16*s,0,0,TAU); c.fill(); L('#ffb48a',5,[-.28+k,0],[-.5+k,-.16]); L('#ffb48a',5,[-.28+k,0],[-.5+k,.16]); },
 dvhole:(c,x,y,s,T,L,D)=>{ L('#8fd3ff',7,[-.95,-.5],[-.3,-.5]); L('#8fd3ff',7,[.3,-.5],[.95,-.5]); c.fillStyle='rgba(143,233,255,.35)'; c.beginPath(); c.moveTo(x-.25*s,y-.5*s); c.lineTo(x+.25*s,y-.5*s); c.lineTo(x+.5*s,y+.9*s); c.lineTo(x-.5*s,y+.9*s); c.fill(); D('#ff9a3c',0,.45-.6*(T*.4%1),.17); }
};
return {start,step,build,update,hud,down,move,up,letAll,stars,goals,resultHTML,info,facts,HOW,ICONS,load(){ },ready:()=>true,failed:()=>false,setTime(){},get s(){ return S; },clear(){ S=null; GL.dvO=null; },
  busy:()=>!!S&&(S.st!=='go'||S.intro<5||!!S.help||!!S.card||S.mode!=='swim'||S.msgT>0),kit:{U,speedTag,WATER_GL,RAY_GL,V3,hyp,sst,wrap,mat,pt,join,loft,Sph,Cyl,Cone,Box,bar,herd,put,vn,fbm,seg,ice,bed,at,inside,push,terrain,subMesh,water3,bitsStep,plainWater,sound,sonar,puff,round,heights,casters,lamps,sky3,hi:()=>HI,grid:{C,X0,Z0,NU,NV},use(c,f){ CE=c; FL=f; }},api:{ice,bed,inside,CORE,WATER,PATH,GARDEN,best,shoot,ping,act,action,subjects,shatter,stick,wy,LIFE,frame}};
};
