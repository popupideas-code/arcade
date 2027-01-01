/* Catch an Asteroid: Pelican, a space tug with a folded bag at its nose, catches a small rock that is passing Earth. Third world of the second career.
   index.html loads this file after dark.js and hands it the shared helpers as K. It answers the same calls as climb.js, dive.js and dark.js.
   One mission, S.ph: 'intro' (a look at the ship), 'fly' (line up, match the spin, bag it), 'cinch' (the bag closes), 'stop' (take the spin out), 'won'.
   Units are metres, seconds and radians. The rock sits at 0, 0, 0 and the ship moves around it.
   The ship's nose points along its own -z, so +x is right and +y is up on the screen. A positive roll turns the ship to the left.
   What is real and what is made up: tools/haul/SOURCES.md. */
window.SLHaul = K => {
'use strict';
const {THREE, G, ctx, GL, cfg, clamp, lerp, TAU, mulberry, txt, txtWrap, tone, buzz} = K;
if(!THREE) return null;
const V3=(x,y,z)=>new THREE.Vector3(x||0,y||0,z||0), hyp=Math.hypot, sst=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); }, big=()=>K.H>K.W, low=()=>cfg.gfx==='low', DEG=180/Math.PI, ease=(k,dt)=>1-Math.exp(-dt*k);
const X=V3(1,0,0), Y=V3(0,1,0), Z=V3(0,0,1);
let S=null, AGAIN=null, PICK=0;
/* hurt: how easily the bag tears. damp: how fast a slide fades by itself. om: spin of the rock. use: fuel. cone: how far the axis itself wanders */
const DIF={easy:{hurt:.6,damp:1.3,om:.8,use:.7,cone:0},realistic:{hurt:1,damp:.6,om:1,use:1,cone:0},hard:{hurt:1.4,damp:.28,om:1.3,use:1.25,cone:.02}};
/* om: spin, below 0 is to the right. I: how hard it is to stop. t: tons */
const ROCKS=[
 {k:'stone',n:'Stone',om:.25,I:60,t:700,pay:1,s:'A solid piece of stone. The best one to learn on.',f:'Most meteorites that fall on Earth are stone like this one. Almost half the weight of that rock is oxygen, locked up in the minerals.'},
 {k:'metal',n:'Metal',om:-.17,I:112,t:1900,pay:1.7,s:'Iron and nickel. It spins slowly but is very hard to stop.',f:'Metal asteroids may be pieces from the cores of small worlds that broke apart. A NASA spacecraft is on its way to a big metal-rich one called Psyche.'},
 {k:'rubble',n:'Rubble',om:.3,I:54,t:480,pay:1.35,s:'Loose rocks that barely hold together. Every bump costs you some.',f:'Bennu is a pile of rubble too. When a NASA spacecraft touched it in 2020, the arm sank in as if the ground were a ball pit.'}];
const FAR=46, BASE=3.3, LONG=11, MOUTH=6.2, LIMIT=.61, FAST=.9, IN=10.5, SLOW=.024;   // FAR: starting distance. BASE, LONG: where the bag starts and how long it is. LIMIT: twist the bag can take. IN: the rock is inside from here. SLOW: spin that no longer counts

/* ---------- the shape of the rock: distance from the middle in a direction ---------- */
const lat3=(()=>{ const r=mulberry(977), v=new Float32Array(4096).map(()=>r()); return (x,y,z)=>v[(((z&15)<<8)|((y&15)<<4)|(x&15))]; })();
function n3(x,y,z){ const a=Math.floor(x), b=Math.floor(y), c=Math.floor(z), f=t=>t*t*(3-2*t), u=f(x-a), v=f(y-b), w=f(z-c), q=(k)=>lerp(lerp(lat3(a,b,k),lat3(a+1,b,k),u),lerp(lat3(a,b+1,k),lat3(a+1,b+1,k),u),v); return lerp(q(c),q(c+1),w); }
const PITS=(()=>{ const r=mulberry(31), L=[[.62,.35,.70,.50]]; for(let i=0;i<15;i++){ const a=r()*TAU, z=r()*2-1, q=Math.sqrt(1-z*z); L.push([Math.cos(a)*q,Math.sin(a)*q,z,.12+r()*.24]); } return L; })();
const CUTS=(()=>{ const r=mulberry(12), L=[]; for(let i=0;i<9;i++){ const a=r()*TAU, z=(r()*2-1)*.9, q=Math.sqrt(1-z*z); L.push([Math.cos(a)*q,Math.sin(a)*q,z,.80+r()*.14]); } return L; })();
/* the rock spins around its own z, its shortest side, as real ones tend to */
function rad(k,x,y,z){
  let r=1/Math.sqrt((x/4.75)**2+(y/3.75)**2+(z/3.5)**2); if(k!=='rubble') for(const c of CUTS){ const d=x*c[0]+y*c[1]+z*c[2]; if(d>.3) r=Math.min(r,4.3*c[3]/d); }
  const a=n3(x*1.6+5,y*1.6+5,z*1.6+5)-.5, b=n3(x*4+9,y*4+9,z*4+9)-.5, c=n3(x*10+3,y*10+3,z*10+3)-.5; r+=a*1.1+b*.34+c*.13;
  for(let i=0;i<(k==='rubble'?4:PITS.length);i++){ const p=PITS[i], d=Math.acos(clamp(x*p[0]+y*p[1]+z*p[2],-1,1))/(p[3]*(k==='metal'?1.25:1)); if(d<1.5) r+=p[3]*(d<1?-(1-d*d)*1.25+.18*d*d:.18*sst(1.5,1,d)); }
  return Math.min(4.9,r);
}

/* ---------- small parts ---------- */
const P4=o=>new THREE.MeshPhongMaterial(o);
function part(g,geo,m,p,r){ const o=new THREE.Mesh(geo,m); if(p) o.position.set(...p); if(r) o.rotation.set(...r); o.castShadow=o.receiveShadow=!m.transparent; g.add(o); return o; }
const Box=(a,b,c)=>new THREE.BoxGeometry(a,b,c), Cyl=(a,b,h,n,o)=>new THREE.CylinderGeometry(a,b,h,n||16,1,!!o);
function tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t; }
/* many thin struts in one mesh */
function sticks(g,L,r,m){ const q=new THREE.InstancedMesh(Cyl(1,1,1,6),m,L.length), M=new THREE.Matrix4(), T=new THREE.Quaternion(); L.forEach(([a,b],i)=>{ const A=V3(...a), B=V3(...b), d=B.clone().sub(A), l=d.length(); T.setFromUnitVectors(Y,d.normalize()); M.compose(A.lerp(B,.5),T,V3(r,l,r)); q.setMatrixAt(i,M); }); q.castShadow=q.receiveShadow=true; q.frustumCulled=false; g.add(q); return q; }

/* ---------- Pelican ---------- */
function buildShip(g,O){
  const s=O.ship=new THREE.Group(), hi=!low(); g.add(s);
  const gold=P4({color:0xffffff,shininess:70,specular:0xffd58a,map:tex(128,128,(x,w,h)=>{ const r=mulberry(5); x.fillStyle='#b9842e'; x.fillRect(0,0,w,h); for(let i=0;i<260;i++){ const a=r()*w, b=r()*h, k=r(); x.fillStyle=k<.5?`rgba(90,54,10,${.10+r()*.25})`:`rgba(255,222,140,${.10+r()*.30})`; x.beginPath(); x.moveTo(a,b); x.lineTo(a+r()*22-11,b+r()*22-11); x.lineTo(a+r()*22-11,b+r()*22-11); x.fill(); } })}),
    white=P4({color:0xe6e8ec,shininess:40,specular:0x555555}), grey=P4({color:0x8d939e,shininess:70,specular:0x888888}), dark=P4({color:0x2a2d35,shininess:50,specular:0x555555}), teal=P4({color:0x1fae9c,shininess:40,specular:0x335555});
  // nose: the drum the bag is packed in, with a striped collar
  const haz=P4({color:0xffffff,shininess:30,map:tex(128,16,(x,w,h)=>{ for(let i=0;i<8;i++){ x.fillStyle=i%2?'#20222a':'#ffb52e'; x.beginPath(); x.moveTo(i*16,0); x.lineTo(i*16+16,0); x.lineTo(i*16+24,h); x.lineTo(i*16+8,h); x.fill(); } })});
  const ax=[Math.PI/2,0,0]; part(s,Cyl(1.25,1.25,1.7,32),white,[0,0,-2.2],ax); part(s,Cyl(1.36,1.36,.34,32,true),haz,[0,0,-2.9],ax); part(s,new THREE.TorusGeometry(1.25,.12,10,36),grey,[0,0,-3.1]); part(s,new THREE.TorusGeometry(1.25,.07,8,36),teal,[0,0,-1.5]);
  O.fold=part(s,Cyl(1.12,1.12,.3,24),P4({color:0xcfc8b8,shininess:80,specular:0xaaaaaa,flatShading:true}),[0,0,-3.15],ax);
  // the body
  part(s,Cyl(1.5,1.5,2.6,8),gold,[0,0,-.1],[Math.PI/2,Math.PI/8,0]); part(s,Cyl(1.25,1.5,.35,8),grey,[0,0,-1.55],[-Math.PI/2,Math.PI/8,0]); part(s,Box(1.5,.12,1.7),white,[0,1.42,-.1]); part(s,Box(.9,.10,.5),dark,[0,1.5,-.4]); part(s,Box(1.1,.04,.16),teal,[0,1.5,.4]);
  for(const q of [-1,1]){ part(s,Cyl(.11,.11,.9,10),dark,[q*.55,1.62,-1.0],ax); part(s,new THREE.CircleGeometry(.09,16),new THREE.MeshBasicMaterial({color:0x9fe8ff}),[q*.55,1.62,-1.46],[0,Math.PI,0]); }   // two cameras that watch the rock
  // truss, tanks, engines. They lie behind the player's eye while flying, so nothing but the nose is ever in the way
  const L=[], n=7, z0=1.2, st=1.55, c=[[.55,.55],[-.55,.55],[-.55,-.55],[.55,-.55]]; for(let i=0;i<n;i++) for(let j=0;j<4;j++){ const a=c[j], b=c[(j+1)%4], z=z0+i*st; L.push([[a[0],a[1],z],[a[0],a[1],z+st]],[[a[0],a[1],z],[b[0],b[1],z]],[[a[0],a[1],z],[b[0],b[1],z+st]]); } sticks(s,L,.05,white);
  for(let j=0;j<4;j++){ const a=j/4*TAU+Math.PI/4; part(s,new THREE.SphereGeometry(.72,22,14),j%2?gold:white,[Math.cos(a)*1.25,Math.sin(a)*1.25,3.4]); part(s,Cyl(.5,.5,1.9,20),white,[Math.cos(a)*1.15,Math.sin(a)*1.15,5.9],ax); }
  const zb=z0+n*st; part(s,Cyl(1.25,1.0,1.1,24),dark,[0,0,zb+.4],ax); O.ion=[]; for(const [x,y] of [[0,0],[.95,.55],[-.95,.55],[0,-1.1]]){ part(s,Cyl(.42,.30,.5,22,true),P4({color:0x5a5f6b,shininess:80,side:THREE.DoubleSide}),[x,y,zb+1.15],ax); const e=new THREE.Mesh(new THREE.CircleGeometry(.36,24),new THREE.MeshBasicMaterial({color:0x2a7fa8})); e.position.set(x,y,zb+1.3); s.add(e); const q=K.glow(0x58c8ff,.8,1.9); q.position.set(x,y,zb+1.7); s.add(q); O.ion.push(q); }
  // two round solar wings on long arms, as on the Lucy spacecraft, far back
  const cell=tex(256,256,(x,w,h)=>{ x.fillStyle='#0d1f52'; x.fillRect(0,0,w,h); for(let i=0;i<w;i+=16) for(let j=0;j<h;j+=32){ x.fillStyle=`rgb(${16+(i*7+j)%18},${40+(i*3+j)%26},${104+(i+j*3)%44})`; x.fillRect(i+1,j+1,14,30); } x.fillStyle='rgba(210,220,240,.5)'; for(let i=0;i<w;i+=64) x.fillRect(i,0,1.5,h); });
  const pan=P4({map:cell,shininess:90,specular:0x6688cc,side:THREE.DoubleSide,emissive:0x060c22}); O.wing=[]; for(const q of [-1,1]){ const w=new THREE.Group(); w.position.set(q*.6,0,z0+st*5.2); s.add(w); const H=5.1; part(w,Cyl(.09,.09,3.2,8),grey,[q*1.6,0,0],[0,0,Math.PI/2]); const d=part(w,new THREE.CircleGeometry(H,hi?40:20),pan,[q*(3.0+H),0,0]); part(w,new THREE.TorusGeometry(H,.09,8,hi?60:30),white,[q*(3.0+H),0,0]); const R=[]; for(let i=0;i<10;i++){ const a=i/10*TAU; R.push([[q*(3+H),0,.03],[q*(3+H)+Math.cos(a)*H,Math.sin(a)*H,.03]]); } sticks(w,R,.035,white); O.wing.push(w); }
  // dish and antenna
  { const d=new THREE.Group(); d.position.set(0,1.9,4.4); d.rotation.set(-.9,.4,0); s.add(d); part(d,new THREE.SphereGeometry(1.1,24,10,0,TAU,0,.9),P4({color:0xf0f0f0,side:THREE.DoubleSide,shininess:30}),[0,1.0,0],[Math.PI,0,0]); part(d,Cyl(.03,.03,1,6),grey,[0,.6,0]); part(s,Cyl(.06,.06,1.5,8),grey,[0,1.2,4.4]); }
  // thrusters: short arms with four nozzles each, and a soft plume for each push
  O.jet={}; const pm=()=>new THREE.ShaderMaterial({uniforms:{k:{value:0},t:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:'varying float h; varying vec3 n,w; void main(){ h=uv.y; vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); w=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',fragmentShader:'uniform float k,t; varying float h; varying vec3 n,w; void main(){ float e=pow(abs(dot(normalize(n),normalize(w))),1.5); gl_FragColor=vec4(vec3(.72,.88,1.)*e*pow(h,1.6)*k*(.8+.2*sin(t*70.+h*9.)),1.); }'});
  const cone=new THREE.CylinderGeometry(.07,.85,3.6,18,1,true).translate(0,-1.8,0); const jet=(k,p,d)=>{ const m=O.jet[k]=O.jet[k]||[], q=new THREE.Mesh(cone,pm()); q.position.set(...p); q.quaternion.setFromUnitVectors(V3(0,-1,0),V3(...d).normalize()); q.visible=false; s.add(q); m.push(q); const gl=K.glow(0xcfeaff,.9,1.5); gl.position.set(...p); gl.visible=false; s.add(gl); m.push(gl); };
  const A=2.35, arms=[]; for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){ arms.push([[x*1.3,y*1.3,-.5],[x*A,y*A,-.5]]); part(s,Box(.44,.44,.44),grey,[x*A,y*A,-.5]); } sticks(s,arms,.08,white);
  jet('r',[-A-.2,0,-.5],[-1,0,0]); jet('l',[A+.2,0,-.5],[1,0,0]); jet('u',[0,-A-.2,-.5],[0,-1,0]); jet('d',[0,A+.2,-.5],[0,1,0]);   // a push to the right blows to the left
  jet('L',[A,-.25,-.5],[0,-1,0]); jet('L',[-A,.25,-.5],[0,1,0]); jet('L',[.25,A,-.5],[1,0,0]); jet('R',[A,.25,-.5],[0,1,0]); jet('R',[-A,-.25,-.5],[0,-1,0]); jet('R',[-.25,A,-.5],[-1,0,0]);
  jet('B',[A,0,-.8],[.45,0,-1]); jet('B',[-A,0,-.8],[-.45,0,-1]); jet('F',[A,0,-.2],[0,0,1]); jet('F',[-A,0,-.2],[0,0,1]);
}

/* ---------- the bag: a grid of points that folds out, closes around the rock and wrings when it is twisted ---------- */
const NU=42, NV=24;
function buildBag(O){
  const g=new THREE.BufferGeometry(), n=(NU+1)*(NV+1), I=[]; g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3)); for(let v=0;v<NV;v++) for(let u=0;u<NU;u++){ const a=v*(NU+1)+u, b=a+NU+1; I.push(a,b,a+1,a+1,b,b+1); } g.setIndex(I);
  O.bagM=P4({color:0x8c877c,transparent:true,opacity:.12,side:THREE.DoubleSide,flatShading:true,shininess:40,specular:0x554a38,depthWrite:false}); O.bag=new THREE.Mesh(g,O.bagM); O.bag.frustumCulled=false; O.bag.visible=false; O.ship0.add(O.bag);
  O.ribM=P4({color:0xffffff,shininess:50,specular:0x666666,emissive:0x1a1a1a}); O.nr=6*NV+3*NU; O.ribs=new THREE.InstancedMesh(Cyl(1,1,1,7),O.ribM,O.nr); O.ribs.frustumCulled=false; O.ribs.visible=false; O.ribs.castShadow=true; const c=new THREE.Color(); for(let i=0;i<O.nr;i++) O.ribs.setColorAt(i,i<6*NV?c.setHex(0xcfcabb):i<6*NV+NU*2?c.setHex(0xb8bcc4):c.setHex((i%4)<2?0xff8a2e:0xfff3d8)); O.ship0.add(O.ribs); O.wrap=null;
}
/* where the closed bag lies, worked out once when the rock is caught */
function wrapUp(O){ const s=S, q=s.rel.clone().invert(), W=O.wrap=new Float32Array((NU+1)*(NV+1)*3), d=V3(), r=mulberry(8); for(let v=0;v<=NV;v++) for(let u=0;u<=NU;u++){ const t=v/NV, th=u%NU/NU*TAU, al=lerp(.50,Math.PI-.03,clamp((t-.2)/.8,0,1)), sa=Math.sin(al), k=(v*(NU+1)+u)*3; d.set(sa*Math.cos(th),sa*Math.sin(th),Math.cos(al)); const e=d.clone().applyQuaternion(q), fold=(.16+.26*sst(.72,1,t)+.20*sst(.45,.2,t))*Math.abs(Math.sin(th*7+Math.sin(al*3)*.6)), R=rad(s.rk.k,e.x,e.y,e.z)+.14+(s.rk.k==='rubble'?.35:0)+fold+(u<NU?(r()-.5)*.14:0); let x=d.x*R, y=d.y*R, z=d.z*R; if(t<.2){ const f=t/.2, h=sst(0,1,f); x=lerp(Math.cos(th)*1.15,x,h); y=lerp(Math.sin(th)*1.15,y,h); z=lerp(s.Lh-BASE,z,f); } W[k]=x; W[k+1]=y; W[k+2]=z; }
  for(let v=0;v<=NV;v++) for(let j=0;j<3;j++) W[(v*(NU+1)+NU)*3+j]=W[v*(NU+1)*3+j]; }
const A1=V3(), B1=V3(), M1=new THREE.Matrix4(), Q1=new THREE.Quaternion(), S1=V3();
/* o: how far it is open. k: how far it is closed around the rock. tw: twist of the ship against the rock */
function bagStep(O,T){
  const s=S, o=s.open, k=s.shut, tw=s.tw||0, P=O.bag.geometry.attributes.position, A=P.array, on=o>.01; O.bag.visible=O.ribs.visible=on; O.fold.visible=o<.5; if(!on) return; const spring=o<1?1+.10*Math.sin(o*Math.PI*3)*(1-o)*2:1, puffy=s.bump||0;
  for(let v=0;v<=NV;v++){ const t=v/NV, z=-(BASE+LONG*sst(0,.7,o)*t), R=lerp(1.05,lerp(3.2,MOUTH,sst(0,.42,t))*spring,sst(.15,1,o)*sst(-.16,.13,t))*(1+.012*Math.sin(T*1.7+t*5)), kt=O.wrap?sst(0,1,k*1.7-(1-t)*.7):0, w=(1-sst(.0,.34,t)), ca=Math.cos(tw*w), sa=Math.sin(tw*w), neck=1-.5*Math.min(1,Math.abs(tw)/LIMIT)*Math.exp(-(((t-.11)/.07)**2));
    for(let u=0;u<=NU;u++){ const i=(v*(NU+1)+u)*3, th=u/NU*TAU, r=R*(1+.02*Math.cos(th*6)+puffy*.07*Math.sin(th*2+T*14)*t); let x=Math.cos(th)*r, y=Math.sin(th)*r, q=z; if(kt>0){ const W=O.wrap; x=lerp(x,(W[i]*ca-W[i+1]*sa)*neck+s.cx*w*0,kt); y=lerp(y,(W[i]*sa+W[i+1]*ca)*neck,kt); q=lerp(q,W[i+2]-s.L,kt); } A[i]=x; A[i+1]=y; A[i+2]=q; } }
  P.needsUpdate=true; const m=O.bagM, op=lerp(.12,1,sst(.35,.95,k)); m.opacity=op; if((op>.99)===m.transparent){ m.transparent=op<=.99; m.depthWrite=op>.99; m.needsUpdate=true; O.bag.castShadow=op>.99; O.bag.receiveShadow=op>.99; }
  const at=(v,u,V)=>{ const i=(v*(NU+1)+(u%NU))*3; return V.set(A[i],A[i+1],A[i+2]); }; let n=0; const seg=(v,u,a,b,r)=>{ at(v,u,A1); at(a,b,B1); const l=A1.distanceTo(B1); B1.sub(A1); A1.addScaledVector(B1,.5); Q1.setFromUnitVectors(Y,B1.normalize()); O.ribs.setMatrixAt(n++,M1.compose(A1,Q1,S1.set(r,l*1.06,r))); }, rr=lerp(.09,.08,k);
  for(let j=0;j<6;j++) for(let v=0;v<NV;v++) seg(v,j*NU/6,v+1,j*NU/6,rr); for(const [v,r] of [[8,.07],[16,.07],[NV,lerp(.22,.16,k)]]) for(let u=0;u<NU;u++) seg(v,u,v,u+1,r); O.ribs.instanceMatrix.needsUpdate=true;
}

/* ---------- the scene ---------- */
const AX=V3(0.663,0.600,0.449).normalize();   // the way the rock's axis points. Behind the rock lies the heart of the Milky Way
const E1=V3().crossVectors(Y,AX).normalize(), E2=V3().crossVectors(AX,E1);   // two directions square to it
const aim=(a,b)=>AX.clone().negate().multiplyScalar(Math.cos(a)).addScaledVector(E1,Math.sin(a)*Math.cos(b)).addScaledVector(E2,Math.sin(a)*Math.sin(b));
const SUN=AX.clone().multiplyScalar(.95).addScaledVector(E1,-.62).addScaledVector(E2,.62).normalize(), EARTH=aim(.33,.55), MOON=aim(.47,3.5);
function build(){
  const s=S; K.clearScene(); const g=new THREE.Group(), cg=new THREE.Group(), O=GL.dvO={n:0,ph:'haul',cam:V3(),look:V3(),up:V3(0,1,0)}; GL.grp=g; GL.camGrp=cg; GL.scene.add(g); GL.camera.add(cg); GL.scene.fog=null;
  GL.dl.intensity=0; GL.hemi.intensity=.38; GL.hemi.color.setHex(0x8fb4e8); GL.hemi.groundColor.setHex(0x1c2234); const sl=O.sl=new THREE.DirectionalLight(0xfff3e2,1.35); sl.position.copy(SUN).multiplyScalar(60); sl.castShadow=true; sl.shadow.mapSize.set(low()?512:1024,low()?512:1024); { const c=sl.shadow.camera; c.left=c.bottom=-17; c.right=c.top=17; c.near=5; c.far=120; } sl.shadow.bias=-.003; sl.shadow.normalBias=.3; g.add(sl); g.add(sl.target);
  if(window.SLSky){ O.sky=window.SLSky({THREE,K,GL}).build(g,40,low()); } { const r=mulberry(3), p=[]; for(let i=0;i<700;i++){ const a=r()*TAU, z=r()*2-1, q=Math.sqrt(1-z*z); p.push(Math.cos(a)*q*3000,Math.sin(a)*q*3000,z*3000); } const b=new THREE.BufferGeometry(); b.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); O.st=new THREE.Points(b,new THREE.PointsMaterial({color:0xdfe8ff,size:1.7,sizeAttenuation:false,transparent:true,opacity:.75,depthWrite:false})); O.st.frustumCulled=false; O.st.renderOrder=-97; g.add(O.st); }
  // Earth and Moon, near the axis, so they circle the rock once the ship turns with it
  O.far=new THREE.Group(); g.add(O.far); const ball=(d,r,f,u,frag,img)=>{ const m=new THREE.ShaderMaterial({uniforms:Object.assign({m:{value:null},on:{value:0},s:{value:SUN}},u),vertexShader:'varying vec3 n,w; varying vec2 u; void main(){ u=uv; n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=cameraPosition-p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:frag}), o=new THREE.Mesh(new THREE.SphereGeometry(r,64,40),m); o.position.copy(d).multiplyScalar(2400); o.rotation.set(...f); o.renderOrder=-50; O.far.add(o); K.loadImg(img,t=>{ m.uniforms.m.value=t; m.uniforms.on.value=1; }); return o; };
  O.earth=ball(EARTH,330,[.3,2.4,.4],{c:{value:null},cn:{value:0}},'uniform sampler2D m,c; uniform float on,cn; uniform vec3 s; varying vec3 n,w; varying vec2 u; void main(){ vec3 N=normalize(n); float q=dot(N,s), d=smoothstep(-.10,.30,q), r=pow(1.-max(dot(N,normalize(w)),0.),2.6); vec3 k=on>.5?pow(texture2D(m,u).rgb,vec3(.8))*1.2:vec3(.10,.25,.50); if(cn>.5){ float l=texture2D(c,u).r; k=mix(k,vec3(1.),smoothstep(.22,.8,l)*.92); } vec3 o=(k+vec3(.25,.5,.9)*(.06+r*1.1))*d; gl_FragColor=vec4(o+vec3(.9,.35,.12)*.14*smoothstep(.22,.0,abs(q-.03))+vec3(.004,.007,.016),1.); }','earth.jpg'); K.loadImg('clouds.jpg',t=>{ const u=O.earth.material.uniforms; u.c.value=t; u.cn.value=1; });
  { const h=new THREE.Mesh(new THREE.SphereGeometry(352,48,32),new THREE.ShaderMaterial({uniforms:{s:{value:SUN}},side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n,w; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=cameraPosition-p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:'uniform vec3 s; varying vec3 n,w; void main(){ float r=-dot(normalize(n),normalize(w)), d=smoothstep(-.25,.4,dot(normalize(n),s)); gl_FragColor=vec4(vec3(.28,.58,1.)*pow(clamp(r*2.6,0.,1.),1.6)*d*.9,1.); }'})); h.position.copy(O.earth.position); h.renderOrder=-49; O.far.add(h); }
  ball(MOON,78,[0,1.2,0],{},'uniform sampler2D m; uniform float on; uniform vec3 s; varying vec3 n,w; varying vec2 u; void main(){ float d=pow(max(dot(normalize(n),s),0.),.7); vec3 k=on>.5?texture2D(m,u).rgb*1.15:vec3(.5); gl_FragColor=vec4(k*d+vec3(.006,.008,.014),1.); }','moon-globe.webp');
  // the rock
  const R=O.rock=new THREE.Group(), kd=s.rk.k; g.add(R); { const nu=low()?80:132, nv=low()?48:80, ge=new THREE.SphereGeometry(1,nu,nv), p=ge.attributes.position, c=new Float32Array(p.count*3), T=kd==='metal'?[1.05,.90,.76]:kd==='rubble'?[.80,.77,.76]:[1.12,.97,.80]; for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), r=rad(kd,x,y,z); p.setXYZ(i,x*r,y*r,z*r); let k=.72+.7*n3(x*2.6+2,y*2.6+2,z*2.6+2)*(.5+n3(x*9+2,y*9+4,z*9+7)), e=Math.acos(clamp(x*PITS[0][0]+y*PITS[0][1]+z*PITS[0][2],-1,1)); k*=1+.9*sst(.62,.30,e)*(kd==='metal'?.3:1); c[i*3]=T[0]*k; c[i*3+1]=T[1]*k; c[i*3+2]=T[2]*k; }
    ge.setAttribute('color',new THREE.BufferAttribute(c,3)); ge.computeVertexNormals(); const N=ge.attributes.normal; for(let j=0;j<=nv;j++){ const a=j*(nu+1), b=a+nu; for(let q=0;q<3;q++){ const v=(N.array[a*3+q]+N.array[b*3+q])/2; N.array[a*3+q]=N.array[b*3+q]=v; } } const m=K.rockMat({vc:1}); if(kd==='metal'){ m.shininess=38; m.specular.setHex(0x9a8a74); } O.rockM=new THREE.Mesh(ge,m); O.rockM.castShadow=O.rockM.receiveShadow=true; R.add(O.rockM);
    if(kd!=='metal'){ const r=mulberry(44), L=[]; for(let i=0;i<(kd==='rubble'?(low()?110:230):46);i++){ const z=r()*2-1, a=r()*TAU, q=Math.sqrt(1-z*z), x=Math.cos(a)*q, y=Math.sin(a)*q, w=kd==='rubble'?.10+r()**2.4*.62:.05+r()**3*.28, t=(kd==='rubble'?.78:.95)*(.7+r()*.6), d=rad(kd,x,y,z); L.push({k:i%3,p:V3(x,y,z).multiplyScalar(d+w*.15),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(r()*6,r()*6,r()*6)),s:w,f:.75,t}); } const m2=K.rockMat(); K.rocks(R,L,m2,true); } }
  // the axis, and rings that lead to it
  O.ax=new THREE.Group(); g.add(O.ax); const am=O.axM=new THREE.MeshBasicMaterial({color:0x5fd0ff,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}); { const a=new THREE.Mesh(Cyl(.07,.07,1,8).rotateX(Math.PI/2).translate(0,0,.5),am); a.scale.z=70; a.position.z=-15; O.ax.add(a); for(let i=0;i<6;i++){ const t=new THREE.Mesh(new THREE.TorusGeometry(i%2?1.2:2,.07,8,48),am); t.position.z=8+i*6.4; O.ax.add(t); } }
  O.ship0=new THREE.Group(); g.add(O.ship0); buildShip(O.ship0,O); buildBag(O);
  // chips of rock and grains of dust
  O.nb=36; O.bits=new THREE.InstancedMesh(K.rockGeo(0),K.rockMat(),O.nb); O.bits.frustumCulled=false; g.add(O.bits); O.bl=Array.from({length:O.nb},()=>({p:V3(),v:V3(),s:0,l:0,r:0})); { const c=new THREE.Color(1.8,1.6,1.4); for(let i=0;i<O.nb;i++) O.bits.setColorAt(i,c); }
  O.nd=low()?120:320; { const b=new THREE.BufferGeometry(); O.dp=new Float32Array(O.nd*3); O.da=new Float32Array(O.nd); O.dv=new Float32Array(O.nd*3); O.dh=0; b.setAttribute('position',new THREE.BufferAttribute(O.dp,3)); b.setAttribute('a',new THREE.BufferAttribute(O.da,1)); O.du={px:{value:900}}; O.dust=new THREE.Points(b,new THREE.ShaderMaterial({uniforms:O.du,transparent:true,depthWrite:false,vertexShader:'attribute float a; uniform float px; varying float k; void main(){ k=a; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(px*(.16+.5*(1.-a))/max(1.,-m.z),1.5,60.); }',fragmentShader:'varying float k; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.||k<=0.) discard; gl_FragColor=vec4(vec3(.86,.78,.66),(1.-r*r)*k*.5); }'})); O.dust.frustumCulled=false; O.dust.renderOrder=6; g.add(O.dust); }
  if(s.shut>0) wrapUp(O);
}
/* rock chips and dust from a knock, at a spot in the world */
function chips(p,n,sp){ const O=GL.dvO; if(!O||!O.bl) return; for(let i=0;i<n*5;i++){ const j=O.dh; O.dh=(j+1)%O.nd; O.da[j]=1; for(let q=0;q<3;q++){ O.dp[j*3+q]=p.getComponent(q)+(Math.random()-.5)*1.2; O.dv[j*3+q]=(Math.random()-.5)*sp*1.6; } } for(let i=0;i<n;i++){ const b=O.bl.reduce((a,c)=>c.l<a.l?c:a); b.l=5+Math.random()*3; b.s=.06+Math.random()**2*(S.rk.k==='rubble'?.42:.16); b.p.copy(p).add(V3(Math.random()-.5,Math.random()-.5,Math.random()-.5)); b.v.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(sp*2); b.r=Math.random()*6; } }

/* ---------- a mission ---------- */
const right=V3(), upv=V3(), back=V3(), axes=()=>{ right.copy(X).applyQuaternion(S.Q); upv.copy(Y).applyQuaternion(S.Q); back.copy(Z).applyQuaternion(S.Q); };
const learned=()=>(K.career().stars||{}).haul>0;
function start(){
  const dk=K.dif(), D=DIF[dk]||DIF.realistic, ag=AGAIN, rk=ROCKS[ag?ag.pick:PICK], om=rk.om*D.om; AGAIN=null;
  S={D,dk,d:K.diff(dk),rk,pick:ROCKS.indexOf(rk),st:'go',ph:ag?'fly':'intro',t:0,pt:0,fuel:100,bag:100,kept:100,p:AX.clone(),v:V3(),Q:new THREE.Quaternion(),rho:0,om,A:AX.clone(),Qr:new THREE.Quaternion().setFromUnitVectors(Z,AX),rel:new THREE.Quaternion(),
    lock:0,lk:0,lt:0,mt:0,match:0,open:0,opn:0,shut:0,L:FAR,Lh:9.4,cx:0,cy:0,off:0,tick:0,tw:0,ws:0,wr:0,wb:{x:0,y:0},ix:0,iy:0,u:0,f:0,sk:null,bts:[],keys:{},msg:'',msgT:0,said:{},help:null,shake:0,red:0,bump:0,vc:0,worst:0,gl:'',glT:0,want:null,un:{},
    fr:{n:0,t:0,h:new Uint16Array(121)},lf:0,skip:3,fps:0,fa:[]};
  const s=S, a=.86, b=2.2; if(ag){ s.fuel=ag.fuel; s.t=ag.t; s.kept=ag.kept; s.p.multiplyScalar(30); s.Q.setFromUnitVectors(Z,s.A); s.rho=om; s.lock=s.lk=s.match=1; s.un={roll:1,go:1}; s.said.lock=s.said.match=1; }
  else { s.p.copy(AX).multiplyScalar(Math.cos(a)).addScaledVector(E1,Math.sin(a)*Math.cos(b)).addScaledVector(E2,Math.sin(a)*Math.sin(b)).multiplyScalar(FAR); s.Q.setFromUnitVectors(Z,s.p.clone().normalize()); if(learned()) s.un={roll:1,go:1}; }
  s.R=s.p.length(); G.mode='climb'; K.begin('climb',S.d); GL.key=null;
}
const msg=(t,s)=>{ S.msg=t; S.msgT=s||4; }, once=(k,t,s)=>{ if(S.said[k]) return; S.said[k]=1; msg(t,s); }, chimes=(L,g)=>L.forEach((q,i)=>setTimeout(()=>tone(q,.2,'triangle',.1),i*(g||110)));
const seen=k=>(K.career().hw||{})[k], ask=k=>{ if(!seen(k)) S.want=k; };
function finish(ok,why){
  const s=S; if(s.st!=='go') return; s.st=ok?'done':'lost'; letAll(); const f=s.fr, lo=()=>{ let k=f.n*.01, i=120; for(;i>0&&(k-=f.h[i])>0;) i--; return i?Math.round(1000/i):0; }, sp={fps:f.n?Math.round(1000*f.n/f.t):0,lo:f.n?lo():0,res:GL.res||1};
  if(ok){ const raw=(22+s.bag*.10+s.fuel*.12)*s.rk.pay*s.kept/100, pay=raw*s.d.pay; K.end(Object.assign({ok:true,kind:'climb',payout:Math.round(pay*10)/10,raw:pay,time:s.t,bag:Math.round(s.bag),fuel:Math.round(s.fuel),kept:Math.round(s.kept),rk:s.pick,fresh2:[]},sp),5.5); PICK=(s.pick+1)%ROCKS.length; }
  else { if(s.match&&s.fuel>25) AGAIN={pick:s.pick,fuel:Math.max(60,s.fuel),t:s.t,kept:Math.max(70,s.kept)}; K.end(Object.assign({ok:false,kind:'climb',reason:why,cost:Math.round(8*s.d.crash*10)/10,noDmg:true},sp),2.6); tone(120,.6,'sawtooth',.1); buzz(200); }
}
const STRONG=80, THRIFT=60, stars=r=>1|(r.bag>=STRONG?2:0)|(r.fuel>=THRIFT?4:0), goals=()=>['Catch a rock and stop its spin',`Keep the bag ${STRONG}% strong or better`,`Have ${THRIFT}% of your fuel left`];
const resultHTML=r=>{ const k=ROCKS[r.rk]; return `<h2 class="good">You caught an asteroid</h2><div class="stats"><div><small>${k.n} rock</small><b>About ${Math.round(k.t*r.kept/100/10)*10} tons</b></div><div><small>Rock kept</small><b>${r.kept}%</b></div><div><small>Bag</small><b>${r.bag}%</b></div><div><small>Fuel left</small><b>${r.fuel}%</b></div></div><p class="sub" style="font-size:16px">${k.f}</p><p class="sub" style="font-size:16px">Next up: ${ROCKS[PICK].n.toLowerCase()}. ${ROCKS[PICK].s}</p>${K.test?`<p class="sub" style="font-size:16px">Speed test: ${r.fps} pictures a second, ${r.lo} in the slowest moments. Sharpness ${Math.round(r.res*100)}%.</p>`:''}`; };
const info=()=>`<p class="sub" style="font-size:16px">A rock as big as a house is passing Earth. Turn your tug, Pelican, exactly as fast as it spins, catch it in a giant bag, and bring it to a stop.</p>${AGAIN?'<p class="sub" style="font-size:16px">You go on from in front of the rock.</p>':''}<div class="row" style="gap:8px;flex-wrap:wrap">${ROCKS.map((r,i)=>`<button class="btn small" data-act="cltime" data-v="${i}" style="flex:1 1 90px;${i===PICK?'border-color:#5dff8a;color:#5dff8a':''}">${r.n}</button>`).join('')}</div><p class="sub" style="font-size:16px">${ROCKS[PICK].s}</p><p class="sub" style="font-size:16px">Real teams are testing capture bags now, but nobody has caught an asteroid in one yet. A real catch would be slower and mostly automatic.</p><button class="btn" data-act="rvhow">How to play</button>`;
const facts=()=>{ const r=ROCKS[PICK], D=DIF[K.dif()]||DIF.realistic; return `<div><small>Gravity</small><b>Almost none</b></div><div><small>Width</small><b>${K.len(9)}</b></div><div><small>Weight on Earth</small><b>${r.t} tons</b></div><div><small>One turn</small><b>${Math.round(TAU/Math.abs(r.om*D.om))} s</b></div>`; };
function hurt(v,why){ const s=S; v*=s.D.hurt; s.bag=Math.max(0,s.bag-v); if(v>1.5){ s.red=1; s.shake=Math.max(s.shake,Math.min(1,.2+v*.03)); buzz(50); } if(s.bag<=0) finish(false,why||'The bag tore open and the rock drifted away.'); }
function crumble(v,p){ const s=S; if(s.rk.k!=='rubble') v*=.12; const was=Math.floor(s.kept); s.kept=Math.max(35,s.kept-v); if(p&&v>.3) chips(p,Math.min(10,2+v|0),1.2); if(s.rk.k==='rubble'&&was>s.kept+1) once('crum','Pieces are breaking off. Be gentle.',3.5); }

/* ---------- sound ---------- */
function hiss(v){ const A=K.audio(); if(!A||!A.on||!A.noise) return; try{ const {AC,out,noise}=A, t=AC.currentTime; let h=hiss.h; if(!h||h.AC!==AC){ const n=AC.createBufferSource(), b=AC.createBiquadFilter(), g=AC.createGain(); n.buffer=noise; n.loop=true; b.type='bandpass'; b.frequency.value=1500; b.Q.value=.5; g.gain.value=0; n.connect(b); b.connect(g); g.connect(out); n.start(); h=hiss.h={AC,g}; } h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(v,t,.03); h.g.gain.setTargetAtTime(0,t+.15,.05); }catch(e){} }
function thud(v,f){ const A=K.audio(); if(!A||!A.on||!A.noise) return; try{ const {AC,out,noise}=A, t=AC.currentTime, n=AC.createBufferSource(), b=AC.createBiquadFilter(), g=AC.createGain(); n.buffer=noise; b.type='lowpass'; b.frequency.setValueAtTime(f||420,t); b.frequency.exponentialRampToValueAtTime(70,t+.5); g.gain.setValueAtTime(.5*v,t); g.gain.exponentialRampToValueAtTime(.001,t+.6); n.connect(b); b.connect(g); g.connect(out); n.start(t,Math.random()); n.stop(t+.7); }catch(e){} }
/* cloth under load: a low creak as the bag nears its limit */
function creak(){ const s=S; if(s.pt<(s.ck||0)) return; s.ck=s.pt+.42; tone(95+Math.random()*30,.16,'sawtooth',.035); }

/* ---------- each step ---------- */
function stick(){ const s=S, k=s.keys; let x=0,y=0; if(s.sk){ x=(s.sk.cx-s.sk.x)/50; y=-(s.sk.cy-s.sk.y)/50; } x+=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0); y+=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0); const m=hyp(x,y); if(m>1){ x/=m; y/=m; } return m<.14?[0,0]:[x,y]; }
const held=(k,c)=>S.bts.some(b=>b.k===k)||!!S.keys[c];
function clockIt(){ const s=S, now=performance.now(), d=now-s.lf; s.lf=now; if(s.st!=='go'||s.help||G.paused||document.hidden||d>1500){ s.skip=3; return; } if(s.skip>0){ s.skip--; return; } const q=s.fr; q.n++; q.t+=d; q.h[Math.min(120,Math.round(d))]++; s.fa.push(d); if(s.fa.length>=30){ s.fps=30000/s.fa.reduce((a,b)=>a+b); s.fa=[]; } }
function step(dt){
  const s=S; if(s.help) return; s.pt+=dt; if(s.want&&s.ph!=='intro'&&s.pt>(s.ph==='stop'?.9:.5)){ openHelp(s.want); s.want=null; return; } if(s.msgT>0) s.msgT-=dt; s.red=Math.max(0,s.red-dt*1.6); s.shake*=Math.exp(-dt*4); s.bump*=Math.exp(-dt*3);
  if(s.D.cone&&s.ph==='fly'){ const q=s.t*TAU/24, A=AX.clone().addScaledVector(E1,Math.cos(q)*s.D.cone).addScaledVector(E2,Math.sin(q)*s.D.cone).normalize(); Q1.setFromUnitVectors(s.A,A); s.Qr.premultiply(Q1); s.A.copy(A); }
  if(s.ph==='intro'){ turnRock(dt); if(s.pt>6.5||s.hop) toFly(); return; }
  if(s.st==='go') s.t+=dt; if(s.ph==='fly') fly(dt); else if(s.ph==='cinch') cinch(dt); else if(s.ph==='stop') stop(dt); else if(s.ph==='won') s.tw*=Math.exp(-dt*2);
  const n=Math.max(hyp(s.ix,s.iy),Math.abs(s.u),Math.abs(s.f)); if(n>.05&&s.st==='go') hiss(.05+.05*n);
}
function toFly(){ const s=S; s.ph='fly'; s.pt=0; ask('h_hline'); }
function turnRock(dt){ const s=S; s.Qr.premultiply(Q1.setFromAxisAngle(s.A,s.om*dt)); }
function burn(k,dt){ const s=S; s.fuel=Math.max(0,s.fuel-k*1.6*s.D.use*dt); if(s.fuel<20) once('lowf','Fuel is low. Short pushes only.',4); if(s.fuel<=0){ s.dry=(s.dry||0)+dt; if(s.dry>2.5) finish(false,'Pelican ran out of fuel. A tanker is on its way.'); } }
function fly(dt){
  const s=S, go=s.st==='go'; let [ix,iy]=go&&s.fuel>0?stick():[0,0]; const u0=go&&s.fuel>0?(held('left','KeyQ')?1:0)-(held('right','KeyE')?1:0):0, u=s.capt?0:u0, f=go&&s.fuel>0&&s.un.go?(held('fwd','Space')?1:0)-(held('back','KeyX')?1:0):0; s.ix=ix; s.iy=iy; s.u=u; s.f=f; if(!go) s.v.multiplyScalar(Math.exp(-dt));
  turnRock(dt); axes(); burn(.75*hyp(ix,iy)+.6*Math.abs(u)+.7*Math.abs(f),dt);
  // roll. Once it matches, the flight computer holds it
  if(!u0) s.capt=0; const r0=s.om-s.rho; s.rho=clamp(s.rho+u*.13*dt,-.7,.7); if(u&&r0*(s.om-s.rho)<=0&&s.dk!=='hard'){ s.rho=s.om; s.capt=1; tone(520,.08,'triangle',.06); buzz(20); } const rel=s.om-s.rho; s.dr=rel; s.tick+=rel*dt; if(!u&&Math.abs(rel)<.035){ s.rho+=rel*ease(1.6,dt); }
  // sideways and forward
  const acc=s.lock?1.05:3.1; s.v.addScaledVector(right,ix*acc*dt).addScaledVector(upv,iy*acc*dt).addScaledVector(back,-f*1.15*dt);
  const al=s.v.dot(s.A), side=s.v.clone().addScaledVector(s.A,-al), idle=hyp(ix,iy)<.1, dk=s.lock?s.D.damp*(idle?1:.5):(idle?1.5:.32); if(s.lock){ side.multiplyScalar(Math.exp(-dk*dt)); s.v.copy(side).addScaledVector(s.A,al); } else s.v.multiplyScalar(Math.exp(-dk*dt));
  s.p.addScaledVector(s.v,dt); if(!s.lock){ s.p.setLength(s.R); const r=s.p.clone().normalize(); s.v.addScaledVector(r,-s.v.dot(r)); if(s.p.dot(s.A)<-4){ once('far','You are behind it. Steer back toward the blue dot.',3); } }
  const along=s.p.dot(s.A), e=s.A.clone().multiplyScalar(along).sub(s.p); s.off=along>0?e.length():s.R*2-e.length(); s.L=along;
  if(along>62){ s.v.addScaledVector(s.A,-Math.max(0,s.v.dot(s.A))); once('away','That is far enough. Hold Forward to come back.',3); }
  // lined up?
  const sv=side.length(); if(!s.lock){ s.lt=s.off<2.3&&along>0?s.lt+dt:0; if(s.lt>.35&&go){ s.lock=1; s.v.multiplyScalar(.35); s.un.roll=1; if(!s.said.lock){ s.said.lock=1; chimes([523,784]); buzz(30); msg('Lined up. You are looking straight down its axis.',3.5); } } } else if(s.off>9.5&&s.L>13){ s.lock=0; s.R=Math.max(20,s.p.length()); s.v.multiplyScalar(.4); msg('You slid off the axis. Line up again.',3); }
  s.lk+=((s.lock?1:0)-s.lk)*ease(2.2,dt); const bt=s.p.clone().normalize().lerp(s.A,s.lk).normalize(); Q1.setFromUnitVectors(back,bt); s.Q.premultiply(Q1); s.Q.premultiply(Q1.setFromAxisAngle(bt,s.rho*dt)).normalize(); axes();
  s.ex=e.dot(right); s.ey=e.dot(upv);
  // matched?
  s.mt=s.lock&&Math.abs(rel)<.03?s.mt+dt:0; if(s.mt>.7&&!s.match){ s.match=1; s.un.go=1; chimes([392,523,659,784],130); buzz(60); msg('Matched. The rock stands still, and now the stars turn.',5); ask('h_hbag'); s.ht=s.pt+4.4; }
  if(s.opn) s.open=Math.min(1,s.open+dt/2.3);
  s.vc=-s.v.dot(s.A); contact(dt,along);
}
/* the rock meets the bag */
function contact(dt,L){
  const s=S, ed=s.pt>(s.bt||0), toRock=s.A.clone(); if(s.st!=='go') return;
  if(s.open<.95){ if(L<9.6&&s.off<9){ const v=Math.max(.2,s.vc); s.v.addScaledVector(s.A,v*1.5); s.p.addScaledVector(s.A,.1); thud(.5); s.shake=.5; if(ed){ s.bt=s.pt+1; msg(s.opn?'Back off while the bag opens.':'Too close. Hold Back, then open the bag.',3); } } return; }
  const d=L-(BASE+LONG), R=4.45; if(d>R) {  return; }
  if(Math.abs(s.dr)>.05){ hurt(Math.abs(s.dr)*55*dt); s.bump=Math.max(s.bump,.4); if(ed){ s.bt=s.pt+.6; thud(.25,900); msg('It is scraping the bag. Match its spin again.',2); } }
  const r=Math.sqrt(Math.max(0,R*R-Math.min(0,Math.max(-R,d))**2-Math.max(0,d)**2)), room=d>-R?Math.max(.5,MOUTH-r):MOUTH-R+.25; if(s.off>room){
    const n=s.A.clone().multiplyScalar(s.p.dot(s.A)).sub(s.p).normalize(), vs=s.v.dot(n); s.p.addScaledVector(n,Math.min(.25,s.off-room)); const hit=Math.max(0,-vs)+(d>0?Math.max(0,s.vc)*.9:0); if(vs<0) s.v.addScaledVector(n,-vs*1.35); if(d>0&&s.vc>0) s.v.addScaledVector(s.A,s.vc*1.5);
    if(hit>.12&&ed){ s.bt=s.pt+.5; thud(clamp(.3+hit*.5,0,1)); s.bump=Math.min(1,.3+hit); hurt(2+hit*11); crumble(1+hit*7,n.clone().multiplyScalar(R)); msg(d>0?'It hit the rim. Steer toward the blue dot and try again.':'It brushed the side. Keep it in the middle.',3); } }
  const end=BASE+R+.75; if(L<end&&s.vc>0){ const v=s.vc; s.p.addScaledVector(s.A,end-L); s.v.addScaledVector(s.A,v*1.22); if(ed&&v>.1){ s.bt=s.pt+.6; thud(clamp(.25+v*.5,0,1)); s.bump=Math.min(1,.3+v); if(v>FAST){ hurt((v-FAST)*34+4); crumble((v-FAST)*16+2,s.A.clone().multiplyScalar(-R)); msg('Too fast. It slammed into the back of the bag.',3); } } }
}
const inside=()=>S.open>=.95&&S.L<IN&&S.off<2.4;
function bagKey(){
  const s=S; if(s.ph!=='fly'||s.st!=='go') return; if(!s.opn){ if(!s.match){ msg('Match its spin first.',2.5); return; } s.opn=1; s.open=.02; tone(300,.3,'triangle',.06); thud(.35,1400); buzz(30); msg('The bag is filling with gas.',2.4); return; }
  if(s.open<.95) return; if(!inside()){ tone(200,.1,'square',.04); msg('Not yet. The rock must be all the way in.',2.5); return; }
  if(Math.abs(s.dr)>.06){ tone(200,.1,'square',.04); msg('Match its spin again before you pull the cord.',2.5); return; }
  const v=Math.abs(s.v.dot(s.A)); axes(); s.ph='cinch'; s.pt=0; s.L0=s.L; s.cx=-s.ex*0+(-s.p.dot(right)); s.cy=-s.p.dot(upv); s.wob=clamp(.5+s.off*.25+v*.2,.5,1); s.rel.copy(s.Q).invert().multiply(s.Qr); letAll(); s.ix=s.iy=s.u=s.f=0; if(GL.dvO&&GL.dvO.ship0) wrapUp(GL.dvO); thud(.5,1600); tone(240,.5,'sawtooth',.04); buzz(40); msg(v>FAST?'Got it, but that was fast. The cord strained the bag.':'Got it! The cord is closing the bag.',2.8); if(v>FAST) hurt((v-FAST)*30+4);
}
/* holds the ship in front of the rock: the rock's middle is at cx, cy, -L as the ship sees it */
const hold=()=>{ const s=S; axes(); s.p.copy(back).multiplyScalar(s.L).addScaledVector(right,-s.cx).addScaledVector(upv,-s.cy); };
function cinch(dt){
  const s=S; s.shut=Math.min(1,s.shut+dt/1.9); const e=ease(2.4,dt); s.L+=(s.Lh-s.L)*e; s.cx*=1-e; s.cy*=1-e; s.rho+=(s.om-s.rho)*e; s.Q.premultiply(Q1.setFromAxisAngle(back,s.rho*dt)); hold(); s.Qr.copy(s.Q).multiply(s.rel); if(s.shut>=1&&!s.snug){ s.snug=1; thud(.8); buzz(70); s.shake=.5; chimes([523,659,784],110); }
  if(s.pt>2.7){ s.ph='stop'; s.pt=0; s.ws=s.wr=s.om; s.tw=0; const a=1.1; s.wb={x:Math.cos(a)*s.wob,y:Math.sin(a)*s.wob}; msg('Its spin is yours now. Take it out, gently.',4); ask('h_hstop'); }
}
/* ship and rock are joined by the bag, which acts like a twisted spring. Long burns wind it up, short ones don't */
function stop(dt){
  const s=S, go=s.st==='go'&&s.fuel>0, [ix,iy]=go?stick():[0,0], u=go?(held('left','KeyQ')?1:0)-(held('right','KeyE')?1:0):0; s.ix=ix; s.iy=iy; s.u=u; s.f=0; burn(1.15*Math.abs(u)+.7*hyp(ix,iy),dt); if(s.st!=='go') return;
  for(let i=0;i<4;i++){ const h=dt/4, q=-5.5*s.tw-.75*(s.ws-s.wr); s.ws+=(u*3.9+q)*h; s.wr-=q/s.rk.I*h; s.tw+=(s.ws-s.wr)*h; } s.sp=(s.ws+s.rk.I*s.wr)/(1+s.rk.I); if(!u&&Math.abs(s.sp)<SLOW){ const e=ease(1.8,dt); s.wr-=s.wr*e; s.ws-=s.ws*e; }
  const a=Math.abs(s.tw)/LIMIT; s.str=a; s.worst=Math.max(s.worst,a); if(a>.72) creak(); if(a>1){ hurt((3+(a-1)*60)*dt,'The bag was twisted until it tore. Use short bursts.'); s.shake=Math.max(s.shake,.25); s.red=Math.max(s.red,.5); crumble((3+(a-1)*30)*dt,Math.random()<dt*5?V3(Math.random()-.5,Math.random()-.5,Math.random()-.5).setLength(4.6):null); if(s.pt>(s.bt||0)){ s.bt=s.pt+2.5; msg('Let go! The bag is twisting too far.',2); buzz(40); } } if(s.st!=='go') return;
  const k=.3*Math.sqrt(60/s.rk.I), w=s.wb, r=s.wr*1.1*dt, c=Math.cos(r), q=Math.sin(r), x=w.x-ix*k*dt, y=w.y-iy*k*dt; w.x=x*c-y*q; w.y=x*q+y*c; let m=hyp(w.x,w.y); if(m>1.15){ w.x*=1.15/m; w.y*=1.15/m; } if(m<.17&&hyp(ix,iy)<.1){ const e=Math.exp(-dt*1.6); w.x*=e; w.y*=e; } s.wm=m=hyp(w.x,w.y); if(m<.17&&!s.still){ s.still=1; tone(660,.15,'triangle',.07); }  if(m>.3) s.still=0;
  axes(); s.Q.premultiply(Q1.setFromAxisAngle(upv,w.x*.15*dt)).premultiply(Q1.setFromAxisAngle(right,-w.y*.15*dt)).premultiply(Q1.setFromAxisAngle(back,s.wr*dt)).normalize(); hold(); s.Qr.copy(s.Q).multiply(s.rel);
  const calm=Math.abs(s.sp)<SLOW&&a<.35&&m<.17; s.calm=calm?(s.calm||0)+dt:0; if(s.calm>.6){ s.ph='won'; s.pt=0; s.wr=s.ws=0; s.shake=0; chimes([392,523,659,784,1047],140); buzz([40,60,90]); msg('Everything is still. The rock is yours.',5); finish(true); }
}

/* ---------- what to do next ---------- */
function stage(){ const s=S; if(s.ph==='stop') return 'stop'; if(s.ph!=='fly') return ''; if(!s.lock) return 'line'; if(!s.match||Math.abs(s.dr)>.05) return 'spin'; if(!s.opn) return 'open'; if(s.open<.95) return 'wait'; return inside()?'cord':'in'; }
/* the line at the bottom, and the control that should blink */
function goal(){
  const s=S, g=stage(), lr=x=>x>0?'left':'right', mid=s.off>(s.L<22?.9:1.9); if(g==='line') return ['Steer toward the blue dot','stick']; if(g==='spin'){ const near=Math.abs(s.dr)<.03; return near?[s.bts.length?'Let go now':'Matched','']:[`Hold Roll ${lr(s.dr)} until the rock stands still`,lr(s.dr)]; } if(g==='open') return ['Tap Open bag','bag']; if(g==='wait') return ['Wait for the bag to open',''];
  if(g==='cord') return ['Pull the cord now','bag']; if(g==='in'){ if(s.vc>FAST&&s.L<22) return ['Hold Back until you are slow','back']; if(mid) return ['Steer toward the blue dot. Keep the rock in the middle','stick']; if(s.vc<(s.L>28?1.1:.25)) return [s.L<16?'Tap Forward to ease in':'Hold Forward, then let go and glide','fwd']; return [s.L>24?'Gliding in':'Nice and slow','']; }
  if(g==='stop'){ if((s.str||0)>.8) return ['Let go until the bag untwists','']; const sp=Math.abs(s.sp==null?s.wr:s.sp)>=SLOW; if((s.wm||1)>.17&&(s.wm>.5||!sp)) return ['Steer toward the blue dot to stop the swinging','stick']; if(sp) return [`Tap Roll ${lr(-(s.sp==null?s.wr:s.sp))} in short bursts`,lr(-(s.sp==null?s.wr:s.sp))]; return ['Hold still','']; } return ['',''];
}

/* ---------- touch and keys ---------- */
function openHelp(k){ S.help={k,t:0}; letAll(); (K.career().hw=K.career().hw||{})[k]=1; K.save(); }
function btns(){ const s=S, g=big(), R=K.W-K.SA.r-14, B=K.H-K.SA.b-(g?46:30), o=[]; if(s.st!=='go'||s.help) return o; const r=s.ph==='stop'?44:g?36:32, gap=10; if(s.ph!=='fly'&&s.ph!=='stop') return o;
  if(s.un.roll||s.ph==='stop') o.push({k:'right',t:'Roll',ic:-1,c:'#8fe9ff',x:R-r,y:B-r,r},{k:'left',t:'Roll',ic:1,c:'#8fe9ff',x:R-r*3-gap,y:B-r,r}); if(s.ph==='fly'&&s.un.go) o.push({k:'fwd',t:'Forward',c:'#ff9a3c',x:R-r,y:B-r*3-gap,r},{k:'back',t:'Back',c:'#fbe9d0',x:R-r*3-gap,y:B-r*3-gap,r});
  if(s.ph==='fly'&&s.match&&(!s.opn||s.open>=.95)){ const q=40, on=!s.opn||inside(); o.push({k:'bag',t:s.opn?'Pull cord':'Open bag',c:on?'#5dff8a':'rgba(251,233,208,.45)',tap:1,hot:on,x:g?R-q:R-r*4-gap*2-q,y:g?B-r*4-gap*2-q:B-q,r:q}); } return o; }
const shut=()=>{ S.help=null; tone(700,.07,'triangle',.06); };
function down(ev){
  const s=S, id=ev.pointerId, x=ev.clientX, y=ev.clientY; if(s.help){ if(s.help.t>.35) shut(); return; } if(s.ph==='intro'){ if(s.pt>.6) s.hop=1; return; } if(s.st!=='go') return; try{ K.cv.setPointerCapture(id); }catch(_){}
  const h=K.helpAt(); if(hyp(x-h.x,y-h.y)<h.r+8){ openHelp(s.ph==='stop'?'h_hstop':s.match?'h_hbag':'h_hline'); return; } let hit=null, best=1e9; for(const b of btns()){ const d=hyp(x-b.x,y-b.y)-b.r; if(d<9&&d<best){ best=d; hit=b; } } if(hit){ if(hit.tap) bagKey(); else s.bts.push({id,k:hit.k}); return; }
  if(x<K.W*.54&&!s.sk) s.sk={id,x,y,cx:x,cy:y};
}
function move(ev){ const s=S, id=ev.pointerId, x=ev.clientX, y=ev.clientY; if(s.sk&&s.sk.id===id){ const k=s.sk; k.cx=x; k.cy=y; const d=hyp(x-k.x,y-k.y); if(d>62){ k.x+=(x-k.x)*(d-62)/d; k.y+=(y-k.y)*(d-62)/d; } } }
function up(ev){ if(!S) return; if(S.sk&&S.sk.id===ev.pointerId) S.sk=null; S.bts=S.bts.filter(b=>b.id!==ev.pointerId); }
function letAll(){ if(S){ S.sk=null; S.bts=[]; S.keys={}; } }
addEventListener('keydown',ev=>{ if(G.mode!=='climb'||!S||G.paused||ev.repeat) return; const go=/^(Enter|Space|KeyF)$/.test(ev.code); if(S.help){ if(go){ shut(); ev.preventDefault(); } return; } if(S.ph==='intro'){ if(go) S.hop=1; return; } S.keys[ev.code]=1; if(/^Arrow|Space/.test(ev.code)) ev.preventDefault(); if(ev.code==='KeyF'||ev.code==='Enter') bagKey(); });
addEventListener('keyup',ev=>{ if(S) S.keys[ev.code]=0; });

/* ---------- drawing a frame ---------- */
const CP=V3(), LP=V3(), UP=V3(), H1=V3();
/* a spot as the ship sees it, in the world */
const loc=(x,y,z,o)=>o.set(x,y,z).applyQuaternion(S.Q).add(S.p);
function update(){
  const s=S, O=GL.dvO; if(!O||O.ph!=='haul') return; const dt=G.paused||s.help?0:Math.max(GL.dt,0), T=K.clock0(), c=GL.camera; clockIt(); axes(); O.ship0.position.copy(s.p); O.ship0.quaternion.copy(s.Q); O.ship.rotation.z=s.tw||0; O.rock.quaternion.copy(s.Qr); O.rock.visible=s.shut<1||s.bag<=0; if(s.bag<=0) s.bump=.8; bagStep(O,T); if(s.bag<=0) O.bag.visible=false;   // torn: only the frame is left
  const J=O.jet, on=s.st==='go'&&s.fuel>0, k={r:Math.max(0,s.ix),l:Math.max(0,-s.ix),u:Math.max(0,s.iy),d:Math.max(0,-s.iy),L:Math.max(0,s.u),R:Math.max(0,-s.u),F:Math.max(0,s.f),B:Math.max(0,-s.f)}; for(const q in J) for(const m of J[q]){ const v=on?k[q]:0; m.visible=v>.05; if(m.material.uniforms){ m.material.uniforms.k.value=v*1.5; m.material.uniforms.t.value=T%100; } else m.material.opacity=.8*v; } O.ion.forEach((q,i)=>q.material.opacity=.22+.6*Math.max(0,s.f)+.04*Math.sin(T*9+i));
  const guide=s.ph==='fly'&&!s.opn||s.ph==='intro'; O.ax.visible=s.ph==='fly'||guide; O.ax.quaternion.setFromUnitVectors(Z,s.A); O.axM.color.setHex(s.lock?0x5dff8a:0x5fd0ff); O.axM.opacity=(s.opn?.22:s.match?.35:.9)*(s.ph==='intro'?.35:1); O.ax.children.forEach((m,i)=>{ if(i) m.visible=m.position.z<s.L-16||!s.lock; });
  // chips and dust
  for(const b of O.bl) if(b.l>0){ b.l-=dt; b.p.addScaledVector(b.v,dt); } O.bl.forEach((b,i)=>{ Q1.setFromAxisAngle(H1.set(.5,.7,.5).normalize(),b.r+T*.9); O.bits.setMatrixAt(i,M1.compose(b.p,Q1,S1.setScalar(b.l>0?b.s*Math.min(1,b.l):0))); }); O.bits.instanceMatrix.needsUpdate=true; if(dt>0){ for(let i=0;i<O.nd;i++) if(O.da[i]>0){ O.da[i]=Math.max(0,O.da[i]-dt*.45); for(let q=0;q<3;q++) O.dp[i*3+q]+=O.dv[i*3+q]*dt; } O.dust.geometry.attributes.position.needsUpdate=O.dust.geometry.attributes.a.needsUpdate=true; } O.du.px.value=GL.renderer.getDrawingBufferSize(O.v2||(O.v2=new THREE.Vector2())).y/(2*Math.tan(c.fov*Math.PI/360));
  // the eye. It sits above the ship and ahead of its wings, so only the nose and the clear bag are ever between it and the rock
  const P=big(); let fov=P?60:50, rate=4; UP.copy(upv); if(s.ph==='intro'){ const a=clamp(s.pt/6.5,0,1), q=sst(.55,1,a), an=lerp(.75,2.15,sst(0,.75,a)), D=P?31:24; loc(Math.sin(an)*D*(1-q),lerp(lerp(4,9,a),9.5,q),lerp(4-Math.cos(an)*D,13,q),CP); LP.copy(s.p).addScaledVector(back,4).lerp(H1.copy(s.p).addScaledVector(back,-FAR*.9),q); rate=99; }
  else if(s.ph==='fly'){ const o=sst(.1,1,s.open); loc(0,lerp(9,P?15.5:13.5,o),lerp(13,15,o),CP); loc(0,lerp(P?-.5:1.5,P?-4:-1,o),-s.R*0-lerp(46,clamp(s.L,14,46),o),LP); }
  else if(s.ph==='cinch'||s.ph==='stop'){ loc(P?8:9,P?14:10,P?9:7,CP); loc(0,P?-1:-.5,-8,LP); rate=1.8; fov=P?62:52; }
  else { if(!O.end){ // the ship low in the picture with Earth over it, seen from above the wings so they don't hide the bag
      const q=V3(), a=V3().crossVectors(EARTH,Y).normalize(), b=V3().crossVectors(EARTH,a); let m=-9; O.end=V3(); for(let i=0;i<36;i++){ const t=i/36*TAU; q.copy(EARTH).multiplyScalar(-Math.cos(.5)).addScaledVector(a,Math.sin(.5)*Math.cos(t)).addScaledVector(b,Math.sin(.5)*Math.sin(t)); const v=Math.abs(q.dot(upv)); if(v>m){ m=v; O.end.copy(q); } } O.eu=EARTH.clone().addScaledVector(O.end,-EARTH.dot(O.end)).normalize(); }
    LP.copy(back).multiplyScalar(5); CP.copy(O.end).multiplyScalar(P?46:32).add(LP); LP.addScaledVector(O.eu,P?10:6); UP.copy(O.eu); rate=.9; fov=P?60:50; }
  const e=O.n?ease(rate,dt):1, lx=V3().copy(O.cam); if(s.ph==='fly'&&O.was==='fly'){ O.cam.copy(CP); O.look.copy(LP); O.up.copy(UP); } else { if(s.ph==='fly'&&O.was!=='fly'){ O.was='fly'; O.cam.copy(CP); O.look.copy(LP); O.up.copy(UP); } else { O.cam.lerp(CP,e); O.look.lerp(LP,e); O.up.lerp(UP,e).normalize(); } } if(s.ph!=='fly') O.was=s.ph; O.fov=O.n?lerp(O.fov,fov,Math.min(1,e*1.2)):fov;
  c.position.copy(O.cam); if(s.shake>.01){ c.position.addScaledVector(right,Math.sin(T*61)*.16*s.shake).addScaledVector(upv,Math.cos(T*53)*.16*s.shake); } c.up.copy(O.up); c.lookAt(O.look); if(Math.abs(c.fov-O.fov)>.02||O.n<2){ c.fov=O.fov; c.updateProjectionMatrix(); } O.far.position.copy(c.position); O.st.position.copy(c.position); if(O.sky){ O.sky.set(.82); O.st.visible=!O.sky.pts; } O.n++; c.updateMatrixWorld(true); c.up.set(0,1,0);
}

/* ---------- the screen ---------- */
const INK='#fbe9d0', OK='#5dff8a', BAD='#ff6f7d', WARN='#ffc23d', BLUE='#5fd0ff', PANEL='rgba(3,10,22,.68)';
function round(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
const ring=(x,y,r,c,w,a,b)=>{ ctx.strokeStyle=c; ctx.lineWidth=w; ctx.beginPath(); ctx.arc(x,y,r,a||0,b==null?TAU:b); ctx.stroke(); }, disc=(x,y,r,c)=>{ ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.fill(); };
const turn=()=>(Math.abs(S.ph==='stop'?S.sp==null?S.wr:S.sp:S.dr||0)*DEG).toFixed(1);
/* the dial: the cross is you, the blue dot is where to go. The marks on the rim turn as fast as the rock does in your eyes */
function dial(){
  const s=S, r=big()?58:46, x=K.W-K.SA.r-r-16, y=K.SA.t+r+62, st=s.ph==='stop'; ctx.globalAlpha=1; disc(x,y,r,'rgba(4,14,28,.80)'); const still=st?Math.abs(s.sp==null?s.wr:s.sp)<SLOW:Math.abs(s.dr||0)<.03, rc=still&&(st||s.lock)?OK:'rgba(251,233,208,.75)'; s.tk=(s.tk||0)+(G.paused||s.help?0:GL.dt)*(st?s.wr:(s.dr||0)); for(let i=0;i<12;i++){ const a=-s.tk+i/12*TAU, c=Math.cos(a), q=Math.sin(a), l=i%3?5:10; ctx.strokeStyle=rc; ctx.lineWidth=i?2.5:5; ctx.beginPath(); ctx.moveTo(x+c*(r-1),y+q*(r-1)); ctx.lineTo(x+c*(r-1-l),y+q*(r-1-l)); ctx.stroke(); } ring(x,y,r,rc,2);
  let dx,dy,m,good; if(st){ m=s.wm==null?hyp(s.wb.x,s.wb.y):s.wm; dx=s.wb.x; dy=s.wb.y; good=m<.17; const q=m?Math.min(1,m)/m:0; dx*=q; dy*=q; } else { m=s.off; const q=m>.01?(m/(m+5))*1.15/m:0; dx=(s.ex||0)*q; dy=(s.ey||0)*q; good=m<(s.L<22?.9:1.9); const k=hyp(dx,dy); if(k>1){ dx/=k; dy/=k; } } const R=r-16, tol=st?.17:.22; ring(x,y,tol*R+5,good?OK:'rgba(95,208,255,.6)',2); ctx.strokeStyle='rgba(251,233,208,.8)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(x-5,y); ctx.lineTo(x+5,y); ctx.moveTo(x,y-5); ctx.lineTo(x,y+5); ctx.stroke(); disc(x+dx*R,y-dy*R,7,good?OK:BLUE);
  s.dd=[dx,dy]; const t=st?(good?'Steady':'Swinging'):good&&s.lock?'Lined up':K.len(Math.round(m))+' off'; txt(t,x,y+r+21,16,good?OK:BLUE,'center'); txt(still&&(st||s.lock)?(st?'No spin':'Spin matched'):(st?'Spin ':'Turning ')+turn()+'° a second',x,y+r+40,14,still&&(st||s.lock)?OK:INK,'center',.95,600);
}
const panelAt=(w,h)=>{ const b=big(), x=b?K.W/2-w/2:K.SA.l+158, y=b?K.H*.685-h:K.H-K.SA.b-46-h; ctx.globalAlpha=1; ctx.fillStyle=PANEL; round(x,y,w,h,9); ctx.fill(); return [x,y]; };
/* from the side: the bag, the rock, and where the cord can be pulled */
function sideHUD(){ const s=S, w=big()?250:280, h=78, [x,y]=panelAt(w,h), far=26, k=(w-44)/far, X0=x+18, yy=y+h/2-4, px=L=>X0+(L-BASE)*k; const end=px(BASE+LONG), R=MOUTH*k*.62, rr=4.3*k*.62, rx=px(Math.min(s.L,BASE+far)), ok=inside(); ctx.fillStyle=ok?'rgba(93,255,138,.32)':'rgba(93,255,138,.14)'; ctx.fillRect(px(8.4),yy-R,px(IN)-px(8.4),R*2); ctx.strokeStyle=INK; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(end,yy-R); ctx.lineTo(X0+12,yy-R); ctx.lineTo(X0,yy-5); ctx.lineTo(X0,yy+5); ctx.lineTo(X0+12,yy+R); ctx.lineTo(end,yy+R); ctx.stroke(); disc(rx,yy-clamp(0,-1,1),Math.max(rr,8),ok?OK:'#c9a98a'); txt(ok?'The rock is in. Pull the cord':s.L<BASE+LONG+4?'Until it is inside the green part':K.len(Math.max(0,Math.round(s.L-BASE-LONG)))+' to the bag',x+w/2,y+h-7,14,ok?OK:INK,'center',1,600); }
/* how far the bag is twisted */
function twistHUD(){ const s=S, w=big()?270:320, h=58, [x,y]=panelAt(w,h), m=x+w/2, l=w/2-14, yy=y+14; const z=(a,b,c)=>{ ctx.fillStyle=c; for(const q of [-1,1]) ctx.fillRect(q>0?m+a*l:m-b*l,yy,(b-a)*l,12); }; z(0,.5,'rgba(93,255,138,.55)'); z(.5,.77,'rgba(255,194,61,.6)'); z(.77,1,'rgba(255,90,110,.8)'); const v=clamp(s.tw/LIMIT*.77,-1,1), c=Math.abs(v)>.77?BAD:Math.abs(v)>.5?WARN:OK; ctx.fillStyle='#fff'; round(m-v*l-3.5,yy-6,7,24,3); ctx.fill(); txt(Math.abs(v)>.77?'Too much twist':'Twist in the bag',m,y+h-9,15,c==='#5dff8a'?INK:c,'center',1,600); }
/* your roll against the rock's */
function spinHUD(){ const s=S, w=big()?270:320, h=60, [x,y]=panelAt(w,h), m=x+w/2, l=w/2-16, yy=y+14, f=v=>m-clamp(v/.42,-1,1)*l; ctx.fillStyle='rgba(251,233,208,.2)'; ctx.fillRect(m-l,yy+3,l*2,6); const r=f(s.om), q=f(s.rho), ok=Math.abs(s.dr)<.03; ctx.fillStyle=ok?'rgba(93,255,138,.9)':'rgba(93,255,138,.45)'; round(r-11,yy-5,22,22,5); ctx.fill(); ctx.fillStyle='#fff'; round(q-3.5,yy-7,7,26,3); ctx.fill(); txt(ok?'You turn exactly as it does':'Bring your roll (white) to the rock’s (green)',m,y+h-9,14,ok?OK:INK,'center',1,600); }
function gauge(L,rows){ const x0=K.SA.l+16, y0=K.SA.t+18, w=big()?142:164; ctx.globalAlpha=1; ctx.fillStyle='rgba(3,10,22,.55)'; ctx.fillRect(x0-8,y0-13,w+16,L.length*27+rows.length*19+8); let y=y0; for(const [n,f,c] of L){ txt(n,x0,y+5,16,c); ctx.fillStyle='rgba(251,233,208,.18)'; ctx.fillRect(x0,y+10,w,6); ctx.fillStyle=c; ctx.fillRect(x0,y+10,w*clamp(f,0,1),6); y+=27; } rows.forEach((q,i)=>txt(q[0],x0,y+5+19*i,15,q[1],'left',1,600)); return w; }
function rollIcon(x,y,r,q,c){ ctx.strokeStyle=c; ctx.lineWidth=3.5; ctx.lineCap='round'; const a=q>0?-.2:Math.PI+.2, b=q>0?-Math.PI+.35:-.35; ctx.beginPath(); ctx.arc(x,y,r,a,b,q>0); ctx.stroke(); const X=x+Math.cos(b)*r, Y1=y+Math.sin(b)*r; ctx.beginPath(); ctx.moveTo(X-q*-7,Y1-5); ctx.lineTo(X,Y1+4); ctx.lineTo(X-q*6,Y1-7); ctx.stroke(); ctx.lineCap='butt'; }
function hud(){
  const s=S, W=K.W, H=K.H, SA=K.SA, P=big(); if(G.mode==='results') return; if(s.help){ K.helpHUD(s); return; }
  if(s.ph==='intro'){ const a=clamp(Math.min(s.pt*1.5,(6.3-s.pt)*1.5),0,1), y=H*(P?.16:.18); txt('Catch an Asteroid',W/2,y,P?36:34,INK,'center',a,800); txt('Pelican, the tug that carries a bag',W/2,y+27,17,INK,'center',a*.9); if(s.pt>1.2) txt('Tap to skip',W/2,H-SA.b-30,15,INK,'center',.55*a); return; }
  if(s.red>0){ const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.65); g.addColorStop(0,'rgba(255,60,80,0)'); g.addColorStop(1,'rgba(255,60,80,'+.5*s.red+')'); ctx.globalAlpha=1; ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
  const note=(w)=>{ if(s.msgT>0) txtWrap(s.msg,W/2,P?SA.t+(s.ph==='won'?90:258):SA.t+34,19,'#ffd98a',P?W-48:Math.min(W-2*(w+90),460),'center',clamp(s.msgT*2,0,1),700); }; if(s.ph==='won'||s.ph==='cinch'||s.st!=='go'){ note(150); return; }
  const g=stage(), [tip,hint]=goal(), L=[['Fuel '+Math.ceil(s.fuel)+'%',s.fuel/100,s.fuel<20?BAD:'#ff9a3c']], rows=[]; if(s.opn) L.push(['Bag '+Math.ceil(s.bag)+'%',s.bag/100,s.bag<35?BAD:s.bag<STRONG?WARN:INK]); if(s.ph==='fly'){ rows.push(['Distance '+K.len(Math.max(0,Math.round(s.L>0?s.p.length():s.R))),INK]); if(s.un.go){ const v=K.speed(Math.abs(s.vc)); rows.push([(s.vc<-.05?'Backing ':'Closing ')+v[0]+' '+v[1],s.opn&&s.vc>FAST&&s.L<22?BAD:OK]); } } if(s.rk.k==='rubble') rows.push(['Rock left '+Math.round(s.kept)+'%',s.kept<80?WARN:INK]); const w=gauge(L,rows); dial();
  if(K.test&&s.fps){ const x=SA.l+8, y=SA.t+18+L.length*27+rows.length*19+4; txt(Math.round(s.fps)+' pictures a second',x,y+14,13,s.fps>=50?OK:s.fps>=30?WARN:BAD,'left',.8,600); }
  if(g==='spin') spinHUD(); else if(g==='in'||g==='cord') sideHUD(); else if(g==='stop') twistHUD();
  // the blue dot out in the world, so the eye stays on the rock
  if(s.ph==='fly'&&!s.opn&&s.dd&&!(s.lock&&s.off<1.9)){ const p=K.proj(0,0,0), a=Math.atan2(-s.dd[1],s.dd[0]), q=Math.min(W*.33,130), x=p.x+Math.cos(a)*q, y=p.y+Math.sin(a)*q; ctx.globalAlpha=.65+.35*Math.sin(s.pt*6); ctx.strokeStyle=BLUE; ctx.lineWidth=6; ctx.lineJoin='round'; for(let i=0;i<2;i++){ const X=x+Math.cos(a)*i*13, Y1=y+Math.sin(a)*i*13; ctx.beginPath(); ctx.moveTo(X+Math.cos(a+2.45)*13,Y1+Math.sin(a+2.45)*13); ctx.lineTo(X,Y1); ctx.lineTo(X+Math.cos(a-2.45)*13,Y1+Math.sin(a-2.45)*13); ctx.stroke(); } ctx.globalAlpha=1; }
  // the stick
  if(s.sk){ ring(s.sk.x,s.sk.y,50,'rgba(251,233,208,.5)',2.5); disc(s.sk.cx,s.sk.cy,22,'rgba(251,233,208,.4)'); } else { const x=SA.l+(P?84:96), y=H-SA.b-(P?118:96), on=hint==='stick'; ring(x,y,44,on?BLUE:'rgba(251,233,208,.3)',on?3.5:2.5); if(on&&s.dd){ const k=.5+.5*Math.sin(s.pt*4), d=hyp(...s.dd)||1; disc(x+s.dd[0]/d*30*k,y-s.dd[1]/d*30*k,17,'rgba(95,208,255,.55)'); } txt('Steer',x,y+5,15,INK,'center',on?1:.6); }
  for(const b of btns()){ const on=s.bts.some(q=>q.k===b.k)||(b.k==='left'&&s.u>0)||(b.k==='right'&&s.u<0)||(b.k==='fwd'&&s.f>0)||(b.k==='back'&&s.f<0), h=hint===b.k; ctx.globalAlpha=1; disc(b.x,b.y,b.r,on?'rgba(251,233,208,.38)':h&&b.tap?'rgba(20,90,50,.85)':'rgba(3,12,22,.62)'); ring(b.x,b.y,b.r,b.c,3); if(h&&!on){ const k=s.pt*1.3%1; ctx.globalAlpha=1-k; ring(b.x,b.y,b.r+2+k*13,OK,4); ctx.globalAlpha=1; } if(b.ic){ rollIcon(b.x,b.y-3,b.r*.45,b.ic,b.c); txt(b.t,b.x,b.y+b.r*.62,13,b.c,'center'); } else { const q=b.t.split(' '); if(q.length>1){ txt(q[0],b.x,b.y-2,18,b.c,'center'); txt(q[1],b.x,b.y+17,18,b.c,'center'); } else txt(b.t,b.x,b.y+5,16,b.c,'center'); } }
  { const h=K.helpAt(); disc(h.x,h.y,h.r,'rgba(3,12,22,.6)'); ring(h.x,h.y,h.r,'#8fe9ff',2); txt('?',h.x,h.y+6,18,'#8fe9ff','center'); }
  if(tip!==s.gl){ s.gl=tip; s.glT=s.pt; } if(tip){ let z=P?17:18; ctx.font='700 '+z+'px '+K.FONT; let tw=ctx.measureText(tip).width; if(tw>W-50){ z*=(W-50)/tw; tw=W-50; } const y=H-SA.b-(P?14:14); ctx.globalAlpha=1; ctx.fillStyle='rgba(3,12,22,.78)'; round(W/2-tw/2-13,y-z-2,tw+26,z+13,8); ctx.fill(); txt(tip,W/2,y,z,s.pt-s.glT<2&&Math.sin(s.pt*9)>0?'#ffffff':OK,'center'); }
  note(w);
}
const HOW={
 h_hline:{t:'Match the spin',s:'First get behind the rock’s axis, then turn with it.',r:[['hlaxis','The rock turns around the blue line. Steer toward the blue dot until you look straight down that line.'],['hlroll','Then hold Roll to turn your ship the same way. Keep going until the rock stands still and the stars turn.']]},
 h_hbag:{t:'Bag it',s:'Slow and straight.',r:[['hlbag','Tap Open bag and wait until it is full.'],['hlglide','Hold Forward for a moment, then let go and glide. There is nothing out here to slow you down, so use Back to brake.'],['hlmid','Keep the dot in the ring so the rock goes in the middle.'],['hlcord','When the rock is all the way in, pull the cord.']]},
 h_hstop:{t:'Stop the spin',s:'Now you and the rock turn together.',r:[['hltap','Tap Roll against the spin, in short bursts. Let the bag untwist between them.'],['hltwist','A long burn winds the bag up until it tears. Watch the twist bar.'],['hlaxis','Steer toward the blue dot to stop the swinging.']]}};
const rk=(D,x,y,r,a)=>{ D('#a98c72',x,y,r); D('#7d6552',x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.5,r*.28); };
const ICONS={
 hlaxis:(c,x,y,s,T,L,D,B,O)=>{ const k=Math.max(0,Math.cos(T*1.3)); O('rgba(95,208,255,.7)',0,0,.34,3); L('#fbe9d0',3,[-.14,0],[.14,0]); L('#fbe9d0',3,[0,-.14],[0,.14]); D(k<.25?'#5dff8a':'#5fd0ff',.75*k,-.6*k,.16); },
 hlroll:(c,x,y,s,T,L,D,B,O)=>{ const a=-T*1.2, q=sst(.8,2.6,T%5); rk(D,0,0,.5,a*(1-q)); for(let i=0;i<7;i++){ const b=i*.9-a*q; D('#fbe9d0',Math.cos(b)*.85,Math.sin(b)*.85,.05); } },
 hlbag:(c,x,y,s,T,L,D)=>{ const k=sst(.2,1.5,T%3), w=.12+.6*k, e=-.2+1.1*k; L('#fbe9d0',5,[-.85,0],[-.35,0]); L('#ff9a3c',4,[-.35,-.1],[-.2,-w],[e,-w]); L('#ff9a3c',4,[-.35,.1],[-.2,w],[e,w]); },
 hlglide:(c,x,y,s,T,L,D)=>{ const k=T%3/3; L('#fbe9d0',6,[-.95+k,0],[-.45+k,0]); if(k<.25) L('#ff9a3c',5,[-1.0+k,0],[-1.25+k,0]); D('#a98c72',.72,0,.28); },
 hlmid:(c,x,y,s,T,L,D,B,O)=>{ const k=Math.sin(T*1.6)*.35; O('#fbe9d0',0,0,.85,4); D('#a98c72',k,0,.46); if(Math.abs(k)>.3) O('#ff6f7d',0,0,.85,5); },
 hlcord:(c,x,y,s,T,L,D)=>{ const k=sst(.6,1.5,T%2.6), q=.6*(1-.85*k); D('#a98c72',-.1,0,.42); L('#ff9a3c',4,[-.85,0],[-.6,-.6],[.3,-.6],[.7,-q]); L('#ff9a3c',4,[-.85,0],[-.6,.6],[.3,.6],[.7,q]); L('#ffd23d',5,[.7,-q],[.7,q]); },
 hltap:(c,x,y,s,T,L,D,B,O)=>{ const k=T%1.3; rk(D,0,0,.48,T*.8); if(k<.35) L('#8fe9ff',6,[.55,.55],[.95,.55]); O(k<.35?'#5dff8a':'rgba(251,233,208,.4)',0,0,.78,3); },
 hltwist:(c,x,y,s,T,L,D)=>{ const k=Math.sin(T*1.5); L('#5dff8a',8,[-.45,0],[.45,0]); L('#ff6f7d',8,[-.9,0],[-.6,0]); L('#ff6f7d',8,[.6,0],[.9,0]); L('#ffffff',5,[k*.75,-.3],[k*.75,.3]); }
};
return {start,step,build,update,hud,down,move,up,letAll,stars,goals,resultHTML,info,facts,HOW,ICONS,load(){ },ready:()=>true,failed:()=>false,setTime(v){ PICK=clamp(+v||0,0,ROCKS.length-1); AGAIN=null; },get s(){ return S; },clear(){ S=null; GL.dvO=null; },busy:()=>!!S,api:{bagKey,inside,stage,goal,ROCKS,LIMIT,btns}};
};
