/* Moon base speed test: the real ridge near the Moon's south pole, a Sun that never climbs above 1.5 degrees, and the station that will be built there.
   You drive from the landing pad to the base while the game times every frame, first beside one cabin and then beside the full station.
   It only shows up in a page that lists 'mbase' in SL_ONLY. The rover, the astronaut and the screen come from drive.js (RV) and climb.js (X).
   tools/pole/1_bake.py makes img/pole.bin, pole-photo.webp and pole-far.webp. */
window.SLBase = (X,RV) => {
'use strict';
const {K,THREE,V3,sst,wrap,hyp,fx,fz,HD,rockTop,midAt,msg,finishRun} = X, {ctx,GL,clamp,lerp,TAU,mulberry,txt,tone,buzz} = K;
const S=()=>X.S(), C=.5, X0=-340, Z0=-70, NU=841, NV=1001, BOX={x0:-334,x1:74,z0:-64,z1:424};
const SUN=[.92687,.02618,.37448], EARTH=[.12,.09,-1];             // Earth hangs just above the horizon here, and north is the only way to look for it
const AT={x:-271,z:347}, TURN=1.88, ROVER={x:-9,z:11.5,a:Math.atan2(-271,347)}, START={x:-7,z:8};
const P=(x,z)=>({x:AT.x+x*Math.cos(TURN)+z*Math.sin(TURN),z:AT.z-x*Math.sin(TURN)+z*Math.cos(TURN)}), STOP=P(4,9), LOOK=[15,20];
/* everything that stands at the base, in its own directions: x along the front, z out toward the arriving rover. r and h are what blocks you, w and t the shadow it throws */
const ONE=[{k:'cabin',x:1.8,z:-19.5,a:-.12,c:[[-4.6,0,2.7],[-2.3,0,2.7],[0,0,2.7],[2.3,0,2.7],[4.6,0,2.7],[7.3,0,2]],h:5.2,w:5.4,t:5.1},{k:'tower',x:-27,z:-30,s:1,c:[[0,0,1.7]],h:17,w:2.4,t:17},{k:'tower',x:-19.5,z:-43,s:1,c:[[0,0,1.7]],h:17,w:2.4,t:17}];
const FULL=[{k:'habitat',x:-9,z:-20.5,a:.35,c:[[0,0,4.5]],h:10,w:4.4,t:9.6},{k:'site',x:22,z:-25,a:-.42,c:[[-4,0,2.5],[-1.4,0,2.5],[1.4,0,2.5],[4,0,2.5],[-6.3,3.4,.6],[-6.3,-3.4,.6],[6.3,3.4,.6],[6.3,-3.4,.6]],h:8,w:5,t:4.8},
 {k:'tower',x:-35,z:-52,s:1,c:[[0,0,1.7]],h:17,w:2.4,t:17},{k:'tower',x:9,z:-49,s:1,c:[[0,0,1.7]],h:17,w:2.4,t:17},{k:'tower',x:-46,z:-38,s:1,c:[[0,0,1.7]],h:17,w:2.4,t:17},
 {k:'truck',x:15,z:-7,a:2.02,c:[[0,-1.6,1.7],[0,0,1.7],[0,1.6,1.7]],h:3.4,w:2,t:3.5},{k:'cargo',x:12.5,z:-14.5,a:.3,c:[[-2,0,1.4],[0,0,1.6],[2,0,1.4]],h:2.4,w:2.6,t:2.4},{k:'dish',x:-20,z:-12,c:[[0,0,1.4]],h:5,w:1.8,t:5},
 {k:'lamp',x:-17,z:4,c:[[0,0,.55]],h:6,w:.15,t:6},{k:'lamp',x:22,z:4,c:[[0,0,.55]],h:6,w:.15,t:6}];
for(const o of [...ONE,...FULL]) Object.assign(o,{l:P(o.x,o.z)});

/* ---------- the ground ---------- */
const D={st:0};
async function load(){
  if(D.st===1||D.st===2||location.protocol==='file:') return; D.st=1;
  try{
    const rs=await fetch('img/pole.bin'); if(!rs.ok) throw 0; let b=await rs.arrayBuffer(); const h=new Uint8Array(b,0,2); if(h[0]===31&&h[1]===139) b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n=new DataView(b).getUint32(0,true), H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))), at=4+n;
    const grid=(i,w,h,m)=>{ const N=w*h, lo=new Uint8Array(b,at+H.o[i],N), hi=new Uint8Array(b,at+H.o[i]+N,N), O=new Float32Array(N); let left=0; for(let y=0;y<h;y++){ let v=left; for(let x=0;x<w;x++){ const k=y*w+x, d=lo[k]|hi[k]<<8; if(x) v=v+d&65535; else { v=left+d&65535; left=v; } O[k]=v*m.q+m.min; } } return O; };
    D.i=H; D.raw=grid(0,H.near.nx,H.near.nz,H.near); D.mid=grid(1,H.mid.n,H.mid.n,H.mid); D.far=grid(2,H.far.n,H.far.n,H.far); D.vis=new Uint8Array(b,at+H.v,H.near.nx*H.near.nz); D.st=2;
  }catch(e){ D.st=3; }
}
const sample=(A,x,z)=>{ const i=D.i.near, u=clamp((x-i.x0)/i.d,0,i.nx-1.001), v=clamp((z-i.z0)/i.d,0,i.nz-1.001), a=u|0, b=v|0, k=b*i.nx+a; return lerp(lerp(A[k],A[k+1],u-a),lerp(A[k+i.nx],A[k+i.nx+1],u-a),v-b); };
/* Between NASA's 5 m points the small craters, the roughness and the stones are made up, the same every time. The roughness is gentle, because under a Sun this low
   a slope of 1.5 degrees is already dark. */
function make(){
  const H=new Float32Array(NU*NV), A=D.raw, i=D.i.near, nx=i.nx, nz=i.nz, get=(x,z)=>A[clamp(z,0,nz-1)*nx+clamp(x,0,nx-1)], cub=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  const rg=mulberry(89), nn=(s,am)=>{ const w=Math.ceil(NU*C/s)+3, h=Math.ceil(NV*C/s)+3, v=new Float32Array(w*h).map(()=>(rg()*2-1)*am); return (x,z)=>{ const u=x/s, q=z/s, a=u|0, b=q|0, f=u-a, g=q-b, F=f*f*(3-2*f), E=g*g*(3-2*g), k=b*w+a; return lerp(lerp(v[k],v[k+1],F),lerp(v[k+w],v[k+w+1],F),E); }; }, n1=nn(2.6,.012), n2=nn(8,.05);
  for(let v=0;v<NV;v++) for(let u=0;u<NU;u++){ const p=u*C/i.d, q=v*C/i.d, a=p|0, b=q|0, f=p-a, g=q-b, R=[]; for(let j=-1;j<3;j++) R.push(cub(get(a-1,b+j),get(a,b+j),get(a+1,b+j),get(a+2,b+j),f)); H[v*NU+u]=cub(R[0],R[1],R[2],R[3],g)+n1(u*C,v*C)+n2(u*C,v*C); }
  const each=(x,z,R,fn)=>{ const a=Math.max(0,Math.ceil((x-R-X0)/C)), b=Math.min(NU-1,Math.floor((x+R-X0)/C)), c=Math.max(0,Math.ceil((z-R-Z0)/C)), d=Math.min(NV-1,Math.floor((z+R-Z0)/C)); for(let v=c;v<=d;v++) for(let u=a;u<=b;u++) fn(v*NU+u,hyp(X0+u*C-x,Z0+v*C-z)); };
  const bowl=(x,z,r,dp)=>each(x,z,r*1.9,(k,d)=>{ const q=d/r; H[k]+=(q<1?dp*(q*q-1):0)+dp*.24*Math.exp(-(((q-1.06)/.28)**2)); }), road=(x,z)=>{ const L=hyp(STOP.x,STOP.z), t=clamp((x*STOP.x+z*STOP.z)/L/L,0,1); return hyp(x-STOP.x*t,z-STOP.z*t); }, free=(x,z,r)=>hyp(x,z)>15+r&&hyp(x-ROVER.x,z-ROVER.z)>6+r&&hyp(x-STOP.x,z-STOP.z)>12+r&&![...ONE,...FULL].some(o=>hyp(x-o.l.x,z-o.l.z)<11+r);
  const cr=[]; for(let k=0;k<1200;k++){ const x=X0+4+rg()*(NU*C-8), z=Z0+4+rg()*(NV*C-8), r=Math.min(6,.5*Math.pow(1-rg()*.99,-.5)); if(!free(x,z,r)||road(x,z)<r+3) continue; const f=.35+.65*rg(); bowl(x,z,r,r*.24*f); if(f>.7&&r>1.2) cr.push([x,z,r]); }
  const flat=(x,z,r0,r1)=>{ let s=0,n=0; each(x,z,r0,(k,d)=>{ if(d<=r0){ s+=H[k]; n++; } }); s/=n; each(x,z,r1,(k,d)=>{ H[k]=lerp(H[k],s,sst(r1,r0,d)); }); };
  flat(0,0,13,24); for(const o of [...ONE,...FULL]) flat(o.l.x,o.l.z,o.k==='cabin'||o.k==='site'?9:o.k==='habitat'?5:2.6,o.k==='cabin'||o.k==='site'?14:9);
  for(let v=0;v<NV;v++) for(let u=0;u<NU;u++){ const e=Math.min(u,NU-1-u,v,NV-1-v)*C; if(e<14) H[v*NU+u]=lerp(midAt(X0+u*C,Z0+v*C),H[v*NU+u],sst(0,14,e)); }
  const T=H.slice(), Rk=[], o=new THREE.Object3D(), kinds=[1,4,5,6,2], put=(x,z,r)=>{ if(x<X0+2||z<Z0+2||x>X0+NU*C-3||z>Z0+NV*C-3||!free(x,z,r)||r>.28&&road(x,z)<2.6+r) return; const k=kinds[rg()*5|0], q=HD.i.r[k], s=r/(Math.max(q.w,q.d)*.5), sq=.75+rg()*.3, y=H[Math.round((z-Z0)/C)*NU+Math.round((x-X0)/C)], top=q.h*s*sq*.62; o.rotation.set((rg()-.5)*.5,rg()*TAU,(rg()-.5)*.5); o.updateMatrix(); Rk.push({k,x,y:y+q.h*s*sq*.14,z,s:[s,s*sq,s],q:[o.quaternion.x,o.quaternion.y,o.quaternion.z,o.quaternion.w]}); if(r>=.3) each(x,z,r*.92,(k,d)=>{ d/=r*.92; if(d<1) T[k]=Math.max(T[k],y+top*Math.sqrt(1-d*d*.8)); }); };
  for(const [x,z,r] of cr) for(let k=0;k<r*7;k++){ const a=rg()*TAU, d=r*(.85+1.9*rg()*rg()); put(x+Math.cos(a)*d,z+Math.sin(a)*d,Math.min(1.1,.09*Math.pow(1-rg()*.985,-.55))); }
  for(let k=0;k<1900;k++) put(X0+rg()*NU*C,Z0+rg()*NV*C,Math.min(.9,.08*Math.pow(1-rg()*.99,-.48)));
  D.H=H; D.P=T; D.R=Rk;
}
function ground(){ RV.tE.set(...EARTH).normalize(); D.hi=D.hi||Object.assign({},HD.A.i,{x0:X0,z0:Z0,mid:D.i.mid,far:D.i.far}); Object.assign(HD,{mid:D.mid,far:D.far,i:D.hi,W:NU,V:NV,C}); if(!D.H) make(); Object.assign(HD,{H:D.H,P:D.P,R:D.R}); }

/* ---------- where the Sun reaches: small bumps here, the real hills from the bake, and long shadows from everything that was built ---------- */
const SL=hyp(SUN[0],SUN[2]), SX=SUN[0]/SL, SZ=SUN[2]/SL, ST=SUN[1]/SL;
function shade(O,list){
  for(const o of list){ const y=D.H[Math.round((o.l.z-Z0)/C)*NU+Math.round((o.l.x-X0)/C)], len=Math.min(520,(o.t+4)/ST); for(let v=0;v<NV;v++){ const dz=Z0+v*C-o.l.z; for(let u=0;u<NU;u++){ const dx=X0+u*C-o.l.x, d=-(dx*SX+dz*SZ); if(d<0||d>len) continue; const l=Math.abs(dx*SZ-dz*SX), pen=.12+d*.0046; if(l>o.w+pen) continue; const k=v*NU+u, up=y+o.t-d*ST-D.H[k], a=clamp((o.w+pen-l)/(2*pen),0,1)*clamp(.5+up/(.1+d*.0092),0,1), q=((NV-1-v)*NU+u)*4; O[q]*=1-a; } } }
}
function light(){
  const O=new Uint8Array(NU*NV*4), H=D.H, T=D.P, st=[]; for(let d=1;d<44;d*=1.2) st.push([Math.round(SX*d/C),Math.round(SZ*d/C),d*ST,.05+d*.0046]);
  for(let v=0;v<NV;v++) for(let u=0;u<NU;u++){ const k=v*NU+u, y=H[k]+.05; let s=1; for(const q of st){ const a=u+q[0], b=v+q[1]; if(a<0||b<0||a>=NU||b>=NV) break; const e=T[b*NU+a]-y-q[2]; if(e>-q[3]){ s=Math.min(s,clamp(.5-e/q[3]/2,0,1)); if(!s) break; } }
    let m=0; for(const [a,b] of [[7,0],[-7,0],[0,7],[0,-7]]) m+=H[clamp(v+b,0,NV-1)*NU+clamp(u+a,0,NU-1)]; const q=((NV-1-v)*NU+u)*4; O[q]=s*sample(D.vis,X0+u*C,Z0+v*C); O[q+1]=clamp(.95-(m/4-H[k])*.55,.45,1)*255; O[q+3]=255; }
  shade(O,ONE); if(D.tex) D.tex.dispose(); const x=D.tex=new THREE.DataTexture(O,NU,NV,THREE.RGBAFormat); x.magFilter=x.minFilter=THREE.LinearFilter; x.needsUpdate=true; return x;
}
const hold=q=>{ const a=q.x, b=q.z; q.x=clamp(q.x,BOX.x0,BOX.x1); q.z=clamp(q.z,BOX.z0,BOX.z1); return a!==q.x||b!==q.z; };

/* ---------- the test ---------- */
const solids=list=>list.flatMap(o=>o.c.map(([x,z,r])=>{ const a=o.s?0:(o.a||0)+TURN, X=o.l.x+x*Math.cos(a)+z*Math.sin(a), Z=o.l.z-x*Math.sin(a)+z*Math.cos(a); return {x:X,y:rockTop(o.l.x,o.l.z),z:Z,r,h:o.h}; }));
function start(s){
  RV.start(s); const r=s.rov; Object.assign(r,{x:ROVER.x,z:ROVER.z,yaw:ROVER.a,good:[ROVER.x,ROVER.z,ROVER.a]}); s.solid=[{x:0,y:rockTop(0,0),z:0,r:4.6,h:9},s.rs,...solids(ONE)]; RV.settle(r);
  Object.assign(s,{hold,earth:EARTH,fix:1,away:1,mode:'drive',a:r.yaw,cy:r.yaw,x:r.x,z:r.z,ph:0,pt:0}); s.y=r.y-.5; s.got.earth=1; s.said.n1=1; s.hs.off=1;
  s.fr=[0,1,2].map(()=>({n:0,t:0,slow:0,max:0,h:new Uint16Array(121)})); s.lf=0; s.fa=[]; s.fps=0;
}
/* the real time between two pictures. The clock the game runs on is capped, so it would hide the worst ones */
function clock(){
  const s=S(), now=performance.now(), d=now-s.lf; s.lf=now; if(s.st!=='go'||s.intro<5||s.card||s.help||document.hidden||d>1500){ s.skip=3; return; } if(s.skip>0){ s.skip--; return; }
  const q=s.fr[s.ph]; q.n++; q.t+=d; if(d>34) q.slow++; q.max=Math.max(q.max,d); q.h[Math.min(120,Math.round(d))]++; s.fa.push(d); if(s.fa.length>=30){ s.fps=30000/s.fa.reduce((a,b)=>a+b); s.fa=[]; }
}
const near=s=>hyp(s.x-STOP.x,s.z-STOP.z)<13, seen=s=>s.ph&&s.pt>=LOOK[s.ph-1];
function step(dt,ix,iy){
  const s=S(); RV.step(dt,ix,iy); if(s.ph) s.pt+=dt; else if(near(s)){ s.ph=1; s.pt=0; tone(660,.12,'triangle',.1); buzz(25); }
}
function action(){
  const s=S(), r=s.rov, dr=s.mode==='drive'; if(dr&&Math.abs(r.v)>1.1||!dr&&s.mode!=='walk') return null; if(seen(s)) return s.ph===1?{k:'home',t:'Full base',c:'#ffd23d'}:{k:'home',t:'Results',c:'#5dff8a'};
  if(dr) return Math.abs(r.v)<.5&&r.on>2?{k:'off',t:'Get off',c:'#8fd3ff'}:null; const d=hyp(r.x-s.x,r.z-s.z); return d<2.9?r.fen?{k:'on',t:'Drive',c:'#5dff8a'}:{k:'fend',t:'Fix fender',c:'#ffd23d'}:null;
}
function act(q){
  const s=S(); if(q.k!=='home') return RV.act(q); if(s.ph===2){ finishRun(true); return; }
  s.ph=2; s.pt=0; s.solid.push(...solids(FULL)); const O=GL.clO; if(O&&O.full) O.full.visible=true; if(D.tex){ shade(D.tex.image.data,FULL); D.tex.needsUpdate=true; } [392,523,659].forEach((f,i)=>setTimeout(()=>tone(f,.25,'triangle',.1),i*120)); buzz(40); msg('This is the full station, the heaviest picture this level will draw.',4);
}

/* ---------- models ---------- */
/* joins everything in a group that shares a material, so a building costs a handful of draw calls instead of a few hundred */
function join(g){
  g.updateMatrixWorld(true); const inv=g.matrixWorld.clone().invert(), by=new Map(), out=[], drop=[]; g.traverse(m=>{ if(m.isMesh&&!m.isInstancedMesh&&!m.userData.keep){ if(!by.has(m.material)) by.set(m.material,[]); by.get(m.material).push(m); drop.push(m); } });
  for(const [mat,L] of by){ let n=0,k=0; for(const m of L){ n+=m.geometry.attributes.position.count; k+=m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count; } const p=new Float32Array(n*3), o=new Float32Array(n*3), u=new Float32Array(n*2), I=new Uint32Array(k), v=V3(), M=new THREE.Matrix4(), N3=new THREE.Matrix3(); let a=0,b=0;
    for(const m of L){ const q=m.geometry, A=q.attributes; M.multiplyMatrices(inv,m.matrixWorld); N3.getNormalMatrix(M); for(let i=0;i<A.position.count;i++){ v.fromBufferAttribute(A.position,i).applyMatrix4(M).toArray(p,(a+i)*3); v.fromBufferAttribute(A.normal,i).applyMatrix3(N3).normalize().toArray(o,(a+i)*3); if(A.uv){ u[(a+i)*2]=A.uv.getX(i); u[(a+i)*2+1]=A.uv.getY(i); } } const c=q.index?q.index.count:A.position.count; for(let i=0;i<c;i++) I[b++]=a+(q.index?q.index.getX(i):i); a+=A.position.count; }
    const G=new THREE.BufferGeometry(); G.setAttribute('position',new THREE.BufferAttribute(p,3)); G.setAttribute('normal',new THREE.BufferAttribute(o,3)); G.setAttribute('uv',new THREE.BufferAttribute(u,2)); G.setIndex(new THREE.BufferAttribute(I,1)); const m=new THREE.Mesh(G,mat); m.castShadow=!mat.isMeshBasicMaterial; m.receiveShadow=true; out.push(m); }
  for(const m of drop){ m.parent.remove(m); m.geometry.dispose(); } out.forEach(m=>g.add(m));
}
function build(O,g,h){
  RV.build(O,g,h); const rg=mulberry(7), M=(c,sh,sp,o)=>new THREE.MeshPhongMaterial(Object.assign({color:c,shininess:sh,specular:sp},o)), two={side:THREE.DoubleSide}, bas=c=>new THREE.MeshBasicMaterial({color:c});
  const cv=(w,ht,fn)=>{ const c=document.createElement('canvas'); c.width=w; c.height=ht; fn(c.getContext('2d')); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; };
  const panel=cv(256,256,x=>{ x.fillStyle='#fff'; x.fillRect(0,0,256,256); for(let i=0;i<4;i++) for(let j=0;j<4;j++){ const k=236+rg()*19|0; x.fillStyle=`rgb(${k},${k},${k-3})`; x.fillRect(i*64,j*64,64,64); } x.strokeStyle='rgba(70,72,78,.55)'; x.lineWidth=2; for(let i=0;i<4;i++){ x.strokeRect(-4,i*64,264,64); x.strokeRect(i*64,-4,64,264); } x.fillStyle='rgba(60,60,66,.5)'; for(let i=0;i<64;i++) for(const q of [6,58]) x.fillRect(i*4+1,q,1.4,1.4); for(let i=0;i<120;i++){ x.fillStyle=`rgba(120,112,100,${.03+rg()*.05})`; x.fillRect(rg()*256,rg()*256,rg()*40,1+rg()*7); } });
  const cloth=cv(256,256,x=>{ x.fillStyle='#f2efe7'; x.fillRect(0,0,256,256); for(let i=0;i<900;i++){ x.fillStyle=`rgba(${rg()>.5?255:90},${rg()>.5?250:86},${rg()>.5?240:78},.05)`; x.fillRect(rg()*256,rg()*256,2+rg()*26,1+rg()*3); } x.strokeStyle='rgba(110,104,94,.5)'; x.lineWidth=2; for(let i=0;i<8;i++){ x.beginPath(); x.moveTo(i*32,0); x.lineTo(i*32,256); x.stroke(); } });
  const cells=cv(256,512,x=>{ x.fillStyle='#9aa0aa'; x.fillRect(0,0,256,512); for(let j=0;j<16;j++) for(let i=0;i<8;i++){ const k=24+rg()*12; x.fillStyle=`rgb(${k*.8|0},${k*1.3|0},${k*3|0})`; x.fillRect(i*32+1.5,j*32+1.5,29,29); x.strokeStyle='rgba(190,205,235,.3)'; for(let q=1;q<4;q++){ x.beginPath(); x.moveTo(i*32+q*8,j*32+1); x.lineTo(i*32+q*8,j*32+31); x.stroke(); } } });
  const wrapT=(t,u,v)=>{ const q=t.clone(); q.needsUpdate=true; q.repeat.set(u,v); return q; };
  const white=M(0xf0eee9,40,0x555555), hull=M(0xf0eee9,40,0x555555,{map:wrapT(panel,3,3)}), fab=M(0xe6e2d8,8,0x1a1a1a,{map:wrapT(cloth,10,3)}), alu=M(0xb4b8bf,70,0x999999), dark=M(0x2a2c32,30,0x333333), foil=M(0xc9962e,90,0xbb9955,two), orange=M(0xe06a28,30,0x444444), teal=M(0x23a89e,30,0x336666,two), rego=M(0x8b867d,2,0x000000), pv=M(0xffffff,110,0x8899bb,{map:cells,...two}), shell=M(0xf0eee9,40,0x555555,{map:wrapT(panel,3,2),...two}), warm=bas(0xffc98a), cool=bas(0xd8ecff), red=bas(0xff3b30);
  const add=(p,q,m,x,y,z)=>{ const e=new THREE.Mesh(q,m); e.position.set(x||0,y||0,z||0); p.add(e); return e; }, box=(p,m,w,ht,d,x,y,z)=>add(p,new THREE.BoxGeometry(w,ht,d),m,x,y,z), cyl=(p,m,a,b,ht,x,y,z,s)=>add(p,new THREE.CylinderGeometry(a,b,ht,s||28),m,x,y,z), ring=(p,m,r,t,x,y,z,ax)=>{ const q=new THREE.TorusGeometry(r,t,8,56); if(ax==='x') q.rotateY(Math.PI/2); if(ax==='y') q.rotateX(Math.PI/2); return add(p,q,m,x,y,z); };
  const tube=(p,m,a,b,r)=>{ const A=V3(...a), B=V3(...b), q=add(p,new THREE.CylinderGeometry(r,r,A.distanceTo(B),8),m); q.position.copy(A).lerp(B,.5); q.quaternion.setFromUnitVectors(O.up,B.sub(A).normalize()); return q; }, glow=(p,c,s,x,y,z,o)=>{ const q=K.glow(c,o||.8,s); q.position.set(x,y,z); p.add(q); return q; };
  const win=(p,r,x,y,z,ry)=>{ const q=new THREE.Group(); q.position.set(x,y,z); q.rotation.y=ry||0; ring(q,alu,r,.09,0,0,0); add(q,new THREE.CircleGeometry(r,28),warm); box(q,dark,.04,r*2,.03,0,0,.02); p.add(q); glow(q,0xffb060,r*4.2,0,0,.25,.28); };
  const crate=(p,x,y,z,c,a)=>{ const q=new THREE.Group(); q.position.set(x,y,z); q.rotation.y=a||0; q.scale.setScalar(1.15); box(q,white,1.5,1.05,1.05,0,.6,0); for(const i of [-1,1]) for(const j of [-1,1]){ box(q,alu,.09,1.16,.09,i*.75,.6,j*.53); box(q,alu,1.56,.09,.09,0,.6+i*.55,j*.53); } box(q,c,1.52,.22,1.08,0,.72,0); p.add(q); };
  const wheel=(p,r,w,x,y,z)=>{ const q=new THREE.Group(); q.position.set(x,y,z); add(q,new THREE.CylinderGeometry(r,r,w,32,1,true).rotateZ(Math.PI/2),tyre); for(const s of [-1,1]) ring(q,alu,r*.97,.05,s*w/2,0,0,'x'); add(q,new THREE.CylinderGeometry(r*.3,r*.3,w*1.05,18).rotateZ(Math.PI/2),dark); for(let i=0;i<9;i++){ const a=i/9*TAU; box(q,alu,w*.5,r*.72,.05,0,Math.cos(a)*r*.6,Math.sin(a)*r*.6).rotation.x=a; } for(let i=0;i<26;i++){ const a=i/26*TAU; box(q,dark,w*1.02,.035,.07,0,Math.cos(a)*r,Math.sin(a)*r).rotation.x=a; } p.add(q); }, tyre=M(0x6d7076,50,0x666666,two);
  const MAKE={
    cabin(q){ // a metal cabin under bags of moon dirt, with an airlock at one end
      const L=10.5, r=2.15, y=r+.55; add(q,new THREE.CylinderGeometry(r,r,L,56).rotateZ(Math.PI/2),hull,0,y,0); for(const s of [-1,1]){ add(q,new THREE.CylinderGeometry(s>0?r:r*.55,s>0?r*.55:r,.8,56).rotateZ(-Math.PI/2),white,s*(L/2+.4),y,0); ring(q,alu,r+.02,.09,s*L/2,y,0,'x'); ring(q,alu,r+.02,.07,s*L/5,y,0,'x'); for(const e of [-1,1]) box(q,alu,.35,.9,.35,s*L*.36,.35,e*r*.6); }
      const n=420, im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,2),rego,n), o=new THREE.Object3D(), c=new THREE.Color(); let k=0; for(let j=0;j<15;j++){ const th=-1.75+j*.158; for(let i=0;i<L/.62&&k<n;i++){ const R=r+.36+rg()*.06; o.position.set(-L/2+.3+i*.62+(j%2)*.3,y+Math.cos(th)*R,Math.sin(th)*R); o.rotation.set(th+(rg()-.5)*.1,(rg()-.5)*.12,(rg()-.5)*.1); o.scale.set(.34,.17+rg()*.03,.25); o.updateMatrix(); im.setMatrixAt(k,o.matrix); im.setColorAt(k,c.setScalar(.8+rg()*.35)); k++; } } im.count=k; im.castShadow=im.receiveShadow=true; im.frustumCulled=false; q.add(im);
      for(const x of [-3,-1,1,3]) win(q,.42,x,2.75,2.2); const a=new THREE.Group(); a.position.set(7.3,0,0); q.add(a); cyl(a,hull,1.75,1.75,3.6,0,2.35,0,56); cyl(a,alu,1.2,1.78,.4,0,4.35,0,56); ring(a,alu,1.77,.08,0,.6,0,'y'); box(a,dark,1.2,2.1,.12,0,1.8,1.74); box(a,orange,1.36,.1,.14,0,2.92,1.75); for(const s of [-.68,.68]) box(a,orange,.1,2.2,.14,s,1.82,1.75); add(a,new THREE.CircleGeometry(.24,24),warm,0,2.3,1.81); for(let i=0;i<4;i++) box(a,alu,1.5,.07,.34,0,.62-i*.17,2.1+i*.36); for(const s of [-.75,.75]) tube(a,alu,[s,1.6,1.9],[s,.9,3.3],.035); box(a,cool,.7,.07,.12,0,3.15,1.85); glow(a,0xffe0b0,1.9,0,3.15,2,.6); },
    tower(q){ // panels stand on edge because the Sun goes round the horizon
      const H=17; for(let i=0;i<3;i++){ const a=i/3*TAU; tube(q,alu,[0,2.2,0],[Math.cos(a)*2.2,0,Math.sin(a)*2.2],.06); } cyl(q,alu,.09,.13,H,0,H/2,0,14); for(const s of [-1,1]) for(let k=0;k<4;k++){ const d=(H-4.4)/4; add(q,new THREE.PlaneGeometry(2.1,d-.12),pv,s*1.25,4+(k+.5)*d,.06); box(q,alu,2.1,.05,.05,s*1.25,4+k*d,.03); } for(const y of [H-.3,3.95]) box(q,alu,4.8,.09,.09,0,y,0); add(q,new THREE.SphereGeometry(.07,10,8),red,0,H+.08,0); glow(q,0xff3b30,1.1,0,H+.1,0,.8); },
    habitat(q){ // the tall one, with walls that were folded for the flight
      const p=[[0,1.4],[2.6,1.4]]; for(let i=40;i>=0;i--){ const t=i/40, a=(t-.5)*Math.PI; p.push([3+1.35*Math.pow(Math.max(0,Math.cos(a)),.45)+.075*Math.abs(Math.sin(t*Math.PI*7)),8.7-t*7.2]); } p.push([1.3,9.25],[1.1,9.4],[0,9.4]); add(q,new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),64),fab); for(let i=1;i<7;i++) ring(q,alu,4.38*(i===1||i===6?.985:1),.04,0,8.7-i/7*7.2,0,'y');
      cyl(q,alu,2.9,3.1,.5,0,1.25,0); for(let i=0;i<6;i++){ const a=i/6*TAU+.3; tube(q,alu,[Math.cos(a)*2.7,1.2,Math.sin(a)*2.7],[Math.cos(a)*4,.1,Math.sin(a)*4],.1); cyl(q,foil,.42,.5,.12,Math.cos(a)*4,.08,Math.sin(a)*4,24); } cyl(q,alu,1.35,1.7,.35,0,9.5,0); cyl(q,dark,.8,.8,.3,0,9.8,0); for(const [a,y] of [[-.55,6.2],[.15,6.2],[.85,6.2],[-.2,3.8],[.5,3.8]]) win(q,.46,Math.sin(a)*4.46,y,Math.cos(a)*4.46,a); add(q,new THREE.CylinderGeometry(4.47,4.47,.34,72,1,true),teal,0,7.52,0); tube(q,alu,[0,9.8,0],[0,13,0],.05); add(q,new THREE.SphereGeometry(.08,12,8),red,0,13.05,0); glow(q,0xff3b30,1.6,0,13.05,0,.9); },
    site(q){ // the next cabin, half built, under its crane
      const L=9, r=2.15, y=r+.55; for(let i=0;i<7;i++) ring(q,alu,r,.075,-L/2+i*L/6,y,0,'x'); for(let k=0;k<12;k++){ const a=k/12*TAU, c=y+Math.cos(a)*r, d=Math.sin(a)*r; tube(q,alu,[-L/2,c,d],[L/2,c,d],.045); } add(q,new THREE.CylinderGeometry(r+.03,r+.03,L/2,44,1,true,.2,Math.PI*1.25).rotateZ(Math.PI/2),shell,-L/4,y,0); box(q,alu,L,.1,1.8,0,1.1,0); add(q,new THREE.CylinderGeometry(r*.55,r,.8,48).rotateZ(Math.PI/2),white,-L/2-.4,y,0);
      for(const x of [-6.3,6.3]){ for(const s of [-1,1]) tube(q,orange,[x,0,s*3.4],[x,8,s*.5],.13); tube(q,orange,[x,3,-2.3],[x,3,2.3],.08); } for(const s of [-.5,.5]) tube(q,orange,[-6.6,8,s],[6.6,8,s],.13); for(let i=0;i<13;i++) tube(q,orange,[-6.3+i,8,i%2?-.5:.5],[-5.3+i,8,i%2?.5:-.5],.05);
      const e=new THREE.Group(); e.position.set(2.2,5.75,0); e.rotation.y=.18; add(e,new THREE.CylinderGeometry(r+.03,r+.03,L/2.2,36,1,true,.95,1.25).rotateZ(Math.PI/2).translate(0,-r,0),shell); for(const x of [-1.4,1.4]) tube(e,dark,[x,.02,0],[0,1.9,0],.02); q.add(e); box(q,dark,.8,.4,1.3,2.2,7.75,0); glow(q,0xfff0d8,1.8,-6.3,7.7,.7,.7); glow(q,0xbfe0ff,2.2,1.2,3.1,1.7,.9); },
    truck(q){ // the big rover with a cabin. Forward is -z
      const s=new THREE.Shape(); s.moveTo(-1.95,0); s.lineTo(1.9,0); s.quadraticCurveTo(2.75,.1,2.7,.75); s.quadraticCurveTo(2.55,1.75,1.75,2.05); s.lineTo(-1.8,2.05); s.quadraticCurveTo(-2.3,2,-2.3,1.5); s.lineTo(-2.3,.4); s.quadraticCurveTo(-2.3,0,-1.95,0); const e=new THREE.ExtrudeGeometry(s,{depth:2,bevelEnabled:true,bevelSize:.22,bevelThickness:.28,bevelSegments:6,curveSegments:16}); e.translate(0,0,-1); add(q,e,white,0,1.15,0).rotation.y=Math.PI/2;
      const gl=M(0x1a1410,120,0xffffff,{emissive:0x6a3d18}); for(const x of [-.62,.62]) box(q,gl,1.06,.72,.08,x,2.52,-2.72).rotation.x=-.42; for(const i of [-1,1]){ for(const z of [-1.7,-.55]) box(q,gl,.06,.6,.85,i*1.3,2.45,z); box(q,teal,.05,.16,3.6,i*1.29,1.75,.2); for(let k=0;k<4;k++) wheel(q,.62,.42,i*1.5,.6,-2+k*1.38); box(q,dark,.16,.3,4.6,i*1.2,1.05,.1); } box(q,alu,2.1,.1,4.2,0,1.05,.1); box(q,pv,1.9,.05,2.6,0,3.5,.6); tube(q,alu,[.8,3.4,1.8],[.8,4.6,1.8],.025); for(const x of [-1,-.5,.5,1]){ add(q,new THREE.SphereGeometry(.09,12,8),cool,x,1.45,-2.98); glow(q,0xe6f1ff,1.5,x,1.45,-3.15,.7); } box(q,orange,1.3,1.7,.16,0,2.1,2.42); },
    cargo(q){ crate(q,0,0,0,teal); crate(q,2.2,0,.4,orange,.2); crate(q,.4,1.35,0,white,.12); crate(q,.6,0,-2,teal); cyl(q,foil,.5,.5,1.4,-1.7,.75,.2); cyl(q,foil,.5,.5,1.4,-2.8,.75,-.1); },
    dish(q){ for(let i=0;i<3;i++){ const a=i/3*TAU; tube(q,alu,[0,3,0],[Math.cos(a)*1.3,0,Math.sin(a)*1.3],.05); } const d=new THREE.Group(); d.position.y=3.3; add(d,new THREE.SphereGeometry(2.4,44,14,0,TAU,0,.72).translate(0,-2.4,0).rotateX(-Math.PI/2),shell); for(let i=0;i<3;i++){ const a=i/3*TAU; tube(d,alu,[Math.cos(a)*1.4,Math.sin(a)*1.4,.5],[0,0,1.7],.02); } add(d,new THREE.SphereGeometry(.12,14,10),foil,0,0,1.7); d.quaternion.setFromUnitVectors(V3(0,0,1),RV.tE.clone().applyAxisAngle(O.up,-TURN)); q.add(d); },
    lamp(q){ tube(q,alu,[0,0,0],[0,6,0],.06); box(q,dark,.9,.3,.25,0,6,0); box(q,cool,.8,.2,.05,0,6,-.14); glow(q,0xfff2dc,2.6,0,6,-.2,.85); }
  };
  const all=(L)=>{ const G=new THREE.Group(); for(const o of L){ const q=new THREE.Group(); MAKE[o.k](q); join(q); q.position.set(o.l.x,rockTop(o.l.x,o.l.z)-.03,o.l.z); q.rotation.y=o.s?Math.atan2(SUN[0],SUN[2]):(o.a||0)+TURN; G.add(q); } g.add(G); return G; };
  all(ONE); O.full=all(FULL);
  for(const [x,z,a] of [[3.6,-9,-.5],[19,-17.5,2.7]]){ const w=P(x,z), q=K.suit(); q.g.position.set(w.x,rockTop(w.x,w.z),w.z); q.g.rotation.y=a+TURN; O.full.add(q.g); }
  { const q=new THREE.Group(); for(let i=0;i<14;i++) for(const s of [-1,1]){ const w=P(-13+i*2.6,s*3.2+3+Math.sin(i*.5)*3), y=rockTop(w.x,w.z); tube(q,alu,[w.x,y,w.z],[w.x,y+.55,w.z],.02); add(q,new THREE.SphereGeometry(.05,10,8),teal,w.x,y+.58,w.z); glow(q,0x39e0d0,.7,w.x,y+.58,w.z,.7); } join(q); O.full.add(q); }
  O.full.visible=S().ph===2;
}
function place(O,dt){ const s=S(); clock(); RV.place(O,dt); O.sun.intensity=1.35*Math.max(.02,sample(D.vis,s.x,s.z)/255); }

/* ---------- screen ---------- */
const goal=()=>({...STOP,y:rockTop(STOP.x,STOP.z),h:3,n:'Moon base'});
function todo(){
  const s=S(), r=s.rov, dr=s.mode==='drive', n=Math.max(1,Math.ceil(LOOK[Math.max(0,s.ph-1)]-s.pt)); if(!dr&&s.mode!=='walk') return ''; if(!s.ph) return dr?`Drive to the Moon base, ${K.len(hyp(s.x-STOP.x,s.z-STOP.z))}`:r.fen?'Tap Drive to get on the rover':'Fix the fender, then get on the rover';
  if(!seen(s)) return s.ph===1?`Drive around and look at the base, ${n}`:`Now drive around the full base, ${n}`; const stop=dr&&Math.abs(r.v)>1.1?'Stop and tap ':'Tap '; return s.ph===1?stop+'Full base to add the rest':stop+'Results to see how fast it ran';
}
function hud(mark){ const s=S(), r=s.rov; if(s.mode==='tip'){ RV.hud(mark); return; } if(!s.ph) mark(goal(),3,'Moon base','#ffd23d'); if(s.mode==='walk'&&hyp(r.x-s.x,r.z-s.z)>7) mark({x:r.x,y:r.y,z:r.z},1.2,'Rover','#8fd3ff'); RV.gauge(); }
const lines=()=>{ const f=Math.round(S().fps); return [[f?`${f} frames a second`:'Timing',!f||f>=50?'#5dff8a':f>=30?'#ffd23d':'#ff9a3c']]; };
const fps=q=>q.n?Math.round(1000*q.n/q.t):0, low=q=>{ if(!q.n) return 0; let n=q.n*.01, i=120; for(;i>0&&(n-=q.h[i])>0;) i--; return i?Math.round(1000/i):0; };     // low: the slowest one in a hundred pictures
function result(){ const s=S(); return {rv:1,jolts:s.rov.jolts,notes:0,pay:0,res:GL.res||1,fx:K.fxOn(),fr:s.fr.map(q=>({n:q.n,f:fps(q),l:low(q),m:Math.round(q.max)}))}; }
const stars=r=>(r.fr&&r.fr[1].n?1:0)|(r.fr&&r.fr[2].n?2:0)|(r.jolts?0:4), goals=()=>['Drive to the Moon base','See the full station','Finish with no hard knocks'];
const resultHTML=r=>`<h2 class="good">Speed test done</h2><p class="sub" style="font-size:16px">Please send a screenshot of these numbers.</p><div class="stats">${['Driving','One cabin','Full base'].map((n,i)=>`<div><small>${n}</small><b>${r.fr[i].f?r.fr[i].f+' a second':'Not measured'}</b>${r.fr[i].f?`<small>Slow moments ${r.fr[i].l}<br>Longest wait ${r.fr[i].m} ms</small>`:''}</div>`).join('')}<div><small>Picture detail</small><b>${Math.round(r.res*100)}%</b><small>Glow effects ${r.fx?'on':'off'}</small></div></div><p class="sub" style="font-size:16px">60 a second is perfect. Above 30 still plays well.</p>`;
const info=()=>'<p class="sub" style="font-size:16px">Drive from the landing pad to the Moon base on the real ridge near the south pole. The game times every frame and shows the numbers at the end. It takes about three minutes.</p>';
const facts=()=>`<div><small>Gravity</small><b>${K.g(1.62)}</b></div><div><small>Drive</small><b>${K.len(hyp(STOP.x,STOP.z))}</b></div>`;
return {...RV,title:['Moon base speed test','A ridge near the south pole. The hills are real.'],load,ready:()=>D.st===2,failed:()=>D.st===3,ground,light,hold,NOTES:[],WANT:99,START,start,step,action,act,build,place,goal,todo,hud,lines,result,stars,goals,resultHTML,info,facts,HOW:{h_base:{t:'Moon base speed test',s:'Drive to the base, look around, and read the numbers at the end.',r:[['stick','Drag on the left to drive and steer. Pull down to brake and back up. Drag on the right to look around.'],['rknock','Slow down for rocks and crater edges.'],['ship','Follow the marker to the base. Yellow words tell you each next step.']]}},ICONS:{},api:{STOP,AT,ONE,FULL,D}};
};
