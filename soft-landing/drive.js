/* Moon Rover Repair: drive a rover across the plain beside Hadley Rille to a cargo lander that came down hard, fix it by hand, and drive back.
   It shares the ground, the astronaut and the screen with climb.js, which loads this file's parts through X.
   The plain is NASA's height map of the place at 2 m, and the craters lie where the orbiter photo shows them. tools/hadley/7_drive.py makes img/hadley-drive.bin. */
window.SLDrive = X => {
'use strict';
const {K,THREE,GR,V3,sst,wrap,hyp,fx,fz,HD,EARTH,rockTop,soil,midAt,gy,msg,dust,openNote,openCard,finishRun} = X, {G,ctx,GL,clamp,lerp,TAU,mulberry,txt,tone,buzz} = K;
const S=()=>X.S(), mem=()=>{ const c=K.career(); return c.hr=c.hr||{}; };
const SHIP_R=22, HERON={x:146,z:-391}, ROVER={x:10.5,z:-6.5,a:2.78}, START={x:7.2,z:-3.2}, CLEAR=45, WANT=5;
const C=.5, X0=-36, Z0=-500, NU=593, NV=1081, BOX={x0:-32,x1:256,z0:-496,z1:36};

/* ---------- the plain ---------- */
const D={st:0};
async function load(){
  if(D.st===1||D.st===2||location.protocol==='file:') return; D.st=1;
  try{
    const rs=await fetch('img/hadley-drive.bin'); if(!rs.ok) throw 0; let b=await rs.arrayBuffer(); const h=new Uint8Array(b,0,2); if(h[0]===31&&h[1]===139) b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n=new DataView(b).getUint32(0,true), H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))), N=H.nx*H.nz, lo=new Uint8Array(b,4+n,N), hi=new Uint8Array(b,4+n+N,N), O=new Float32Array(N); let left=0;
    for(let y=0;y<H.nz;y++){ let v=left; for(let x=0;x<H.nx;x++){ const k=y*H.nx+x, d=lo[k]|hi[k]<<8; if(x) v=v+d&65535; else { v=left+d&65535; left=v; } O[k]=v*H.q+H.min; } }
    D.raw=O; D.i=H; const dv=new DataView(b,4+n+2*N); D.cr=[]; for(let i=0;i<H.craters;i++) D.cr.push({x:dv.getUint16(i*6,true)/100+H.x0,z:dv.getUint16(i*6+2,true)/100+H.z0,r:dv.getUint8(i*6+4)/20,k:dv.getUint8(i*6+5)/255}); D.st=2;
  }catch(e){ D.st=3; }
}
/* Fills in what 2 m heights cannot show: the smaller craters, a little roughness and the stones. Always the same, so the place stays one place. */
function make(){
  const H=new Float32Array(NU*NV), A=D.raw, i=D.i, nx=i.nx, nz=i.nz, get=(x,z)=>A[clamp(z,0,nz-1)*nx+clamp(x,0,nx-1)], cub=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  const rg=mulberry(71), nn=(s,am)=>{ const w=Math.ceil(NU*C/s)+3, h=Math.ceil(NV*C/s)+3, v=new Float32Array(w*h).map(()=>(rg()*2-1)*am); return (x,z)=>{ const u=x/s, q=z/s, a=u|0, b=q|0, f=u-a, g=q-b, F=f*f*(3-2*f), E=g*g*(3-2*g), k=b*w+a; return lerp(lerp(v[k],v[k+1],F),lerp(v[k+w],v[k+w+1],F),E); }; }, n1=nn(2.6,.05), n2=nn(7,.10);
  for(let v=0;v<NV;v++) for(let u=0;u<NU;u++){ const fxx=u*C/i.d, fzz=v*C/i.d, a=fxx|0, b=fzz|0, f=fxx-a, g=fzz-b, R=[]; for(let j=-1;j<3;j++) R.push(cub(get(a-1,b+j),get(a,b+j),get(a+1,b+j),get(a+2,b+j),f)); H[v*NU+u]=cub(R[0],R[1],R[2],R[3],g)+n1(u*C,v*C)+n2(u*C,v*C); }
  const bowl=(x,z,r,dp)=>{ const R=r*1.9, a=Math.max(0,Math.ceil((x-R-X0)/C)), b=Math.min(NU-1,Math.floor((x+R-X0)/C)), c=Math.max(0,Math.ceil((z-R-Z0)/C)), d=Math.min(NV-1,Math.floor((z+R-Z0)/C)); for(let v=c;v<=d;v++) for(let u=a;u<=b;u++){ const q=hyp(X0+u*C-x,Z0+v*C-z)/r; H[v*NU+u]+=(q<1?dp*(q*q-1):0)+dp*.24*Math.exp(-(((q-1.06)/.28)**2)); } };
  for(const c of D.cr) bowl(c.x,c.z,c.r,c.r*.3*c.k*(1-.75*sst(3.5,9,c.r)));   // the big ones are already in the heights
  for(let k=0;k<900;k++){ const x=X0+4+rg()*(NU*C-8), z=Z0+4+rg()*(NV*C-8), r=.5+.9*rg()*rg(); bowl(x,z,r,r*.22*rg()); }
  const flat=(x,z,r0,r1,y)=>{ if(y==null){ let s=0,n=0; for(let q=0;q<40;q++){ const a=q*2.4, r=r0*Math.sqrt(q/40); s+=H[Math.round((z+Math.sin(a)*r-Z0)/C)*NU+Math.round((x+Math.cos(a)*r-X0)/C)]; n++; } y=s/n; } for(let v=Math.max(0,Math.floor((z-r1-Z0)/C));v<=Math.min(NV-1,(z+r1-Z0)/C);v++) for(let u=Math.max(0,Math.floor((x-r1-X0)/C));u<=Math.min(NU-1,(x+r1-X0)/C);u++){ const k=sst(r1,r0,hyp(X0+u*C-x,Z0+v*C-z)); H[v*NU+u]=lerp(H[v*NU+u],y,k); } };
  flat(0,0,13,24,null); flat(HERON.x,HERON.z,5,11,null); for(const n of NOTES) flat(n.x,n.z,1,3,null); bowl(HERON.x-1.75,HERON.z+1.75,.85,.3);
  { const y0=H[Math.round(-Z0/C)*NU+Math.round(-X0/C)]; D.sy=y0; }
  for(let v=0;v<NV;v++) for(let u=0;u<NU;u++){ const e=Math.min(u,NU-1-u,v,NV-1-v)*C; if(e<14){ const k=sst(0,14,e), q=v*NU+u; H[q]=lerp(midAt(X0+u*C,Z0+v*C),H[q],k); } }
  // stones: thrown out around the fresh craters, more on the steep rim, and a few anywhere
  const P=H.slice(), Rk=[], at=(x,z)=>H[clamp(Math.round((z-Z0)/C),0,NV-1)*NU+clamp(Math.round((x-X0)/C),0,NU-1)], clear=(x,z,r)=>x>X0+2&&x<X0+NU*C-3&&z>Z0+2&&z<Z0+NV*C-3&&hyp(x,z)>14+r&&hyp(x-HERON.x,z-HERON.z)>9+r&&hyp(x-ROVER.x,z-ROVER.z)>6&&!NOTES.some(n=>hyp(x-n.x,z-n.z)<2.6+r), o=new THREE.Object3D(), kinds=[1,4,5,6,2];
  const put=(x,z,r)=>{ if(!clear(x,z,r)) return; const k=kinds[rg()*5|0], q=HD.i.r[k], s=r/(Math.max(q.w,q.d)*.5), sq=.75+rg()*.3; o.rotation.set((rg()-.5)*.5,rg()*TAU,(rg()-.5)*.5); o.updateMatrix(); const y=at(x,z), top=q.h*s*sq*.62; Rk.push({k,x,y:y+q.h*s*sq*.14,z,s:[s,s*sq,s],q:[o.quaternion.x,o.quaternion.y,o.quaternion.z,o.quaternion.w]}); if(r<.3) return;
    const R=r*.92; for(let v=Math.ceil((z-R-Z0)/C);v<=(z+R-Z0)/C;v++) for(let u=Math.ceil((x-R-X0)/C);u<=(x+R-X0)/C;u++){ const d=hyp(X0+u*C-x,Z0+v*C-z)/R; if(d<1&&u>=0&&v>=0&&u<NU&&v<NV) P[v*NU+u]=Math.max(P[v*NU+u],y+top*Math.sqrt(1-d*d*.8)); } };
  for(const c of D.cr) if(c.k>.55&&c.r>1.7){ const n=Math.round((c.r*2.6+2)*c.k); for(let k=0;k<n;k++){ const a=rg()*TAU, d=c.r*(.85+1.9*rg()*rg()); put(c.x+Math.cos(a)*d,c.z+Math.sin(a)*d,Math.min(.95,.09*Math.pow(1-rg()*.985,-.55))); } }
  for(let k=0;k<1500;k++) put(X0+rg()*NU*C,Z0+rg()*NV*C,Math.min(.8,.08*Math.pow(1-rg()*.99,-.48)));
  for(let k=0;k<2600;k++){ const x=X0+rg()*70, z=-60+rg()*100; if(Math.abs(at(x+2,z)-at(x-2,z))+Math.abs(at(x,z+2)-at(x,z-2))>1.7) put(x,z,Math.min(1.6,.22*Math.pow(1-rg()*.985,-.5))); }
  D.H=H; D.P=P; D.R=Rk.concat(HD.A.R.filter(r=>!(r.x>X0-1&&r.x<X0+NU*C&&r.z>Z0&&r.z<Z0+NV*C))); D.hi=Object.assign({},HD.i,{x0:X0,z0:Z0});
}
/* where the Sun reaches and how open the ground is, worked out here because the Sun is somewhere else on each trip */
function light(sun){
  const w=NU, h=NV, H=D.H, P=D.P, O=new Uint8Array(w*h*4), l=hyp(sun[0],sun[2]), dx=sun[0]/l, dz=sun[2]/l, t=sun[1]/l, st=[]; for(let d=1;d<34;d*=1.22) st.push([Math.round(dx*d/C),Math.round(dz*d/C),d*t]);
  for(let v=0;v<h;v++) for(let u=0;u<w;u++){ const k=v*w+u, y=H[k]+.04; let s=1; for(const q of st){ const a=u+q[0], b=v+q[1]; if(a<0||b<0||a>=w||b>=h) break; const e=P[b*w+a]-y-q[2]; if(e>-.12){ s=Math.min(s,clamp(-e/.12,0,1)); if(!s) break; } }
    let m=0; for(const [a,b] of [[7,0],[-7,0],[0,7],[0,-7]]) m+=H[clamp(v+b,0,h-1)*w+clamp(u+a,0,w-1)]; const q=((h-1-v)*w+u)*4; O[q]=s*255; O[q+1]=clamp(.95-(m/4-H[k])*.55,.45,1)*255; O[q+2]=0; O[q+3]=255; }
  if(D.tex) D.tex.dispose(); const x=D.tex=new THREE.DataTexture(O,w,h,THREE.RGBAFormat); x.magFilter=x.minFilter=THREE.LinearFilter; x.needsUpdate=true; return x;
}
function ground(){ tE.set(...EARTH).normalize(); if(!D.H) make(); Object.assign(HD,{H:D.H,P:D.P,R:D.R,i:D.hi,W:NU,V:NV,C}); }
const rim=z=>z<-52?-99:lerp(-24,-9,clamp((z+52)/60,0,1));
function hold(q){ if(S().hold) return S().hold(q); const a=q.x, b=q.z; q.x=clamp(q.x,Math.max(BOX.x0,rim(q.z)),BOX.x1); q.z=clamp(q.z,BOX.z0,BOX.z1); return a!==q.x||b!==q.z; }

/* ---------- field notes. Sources are in tools/hadley/SOURCES.md ---------- */
const NOTES=[
 {id:'r_wheel',x:16,z:-17,t:'Wheels made of wire',p:'rover',d:()=>`The Apollo rovers rolled on woven steel wire with titanium treads. Rubber tires would have been much heavier. The whole rover had a mass of ${K.kg(210)} and rode to the Moon folded up.`},
 {id:'r_compass',x:49,z:-86,t:'No compass here',d:()=>'The Moon has no global magnetic field, so a compass is useless. The rover used a gyro and counted wheel turns to work out the way back to the lander.'},
 {id:'r_walk',x:38,z:-178,t:'The walk-back rule',d:()=>`Crews never drove farther than they could walk home if the rover broke down. The longest trip still reached ${K.far(7600)} from the lander.`},
 {id:'r_speed',x:112,z:-226,t:'The fastest car on the Moon',d:()=>`In December 1972, the Apollo 17 crew noted ${K.kmh(18)} while driving downhill. That is still the record for a driver on another world.`},
 {id:'r_fender',x:60,z:-300,t:'Fixed with maps and tape',d:()=>'On Apollo 17, a hammer knocked a fender off the rover, and dust rained down on the crew. They taped four maps together and clamped them on as a new fender. It worked.'},
 {id:'r_quake',x:193,z:-291,t:'The Moon shakes',d:()=>'Apollo left instruments that felt moonquakes. Some shook the ground for more than ten minutes. On Earth, most quakes fade in about half a minute.'},
 {id:'r_crater',x:117,z:-364,t:'Hit after hit',d:()=>'Almost every hollow here is a crater, from a rock that hit the Moon. This one is real. It shows in photos taken from orbit, and so do hundreds of the others you drove past.'},
 {id:'r_tip',x:160,z:-404,t:'Landing is hard',d:()=>'In 2024, two robot landers reached the Moon in one piece but ended up tipped over. One was from Japan and one from an American company. Both still sent data home.'}
];
/* ---------- the repairs ---------- */
const JOBS=[
 {id:'panel',n:'Solar panel',b:'Brush',x:.0,z:2.95,a:Math.PI,m:[0,1.5,2.1],how:'Rub the panel to brush off the dust.',t:'Power is back',d:()=>'Moon dust sticks to everything and blocks light. Apollo crews had to brush off their cameras, batteries and radiators at every stop.'},
 {id:'jack',n:'Sunken leg',b:'Jack up',x:-2.75,z:2.55,a:2.36,m:[-1.95,.6,1.95],how:'Hold Raise until the bubble sits in the middle.',t:'Standing straight',d:()=>'A lander has to stand nearly level to take off safely. On Apollo 15, the lander touched down on the edge of a small crater and stood tilted by about eleven degrees.'},
 {id:'line',n:'Leaking fuel line',b:'Reconnect',x:-2.75,z:-.35,a:Math.PI/2,m:[-1.95,1.2,-.35],how:'Lead the fuel around the leak.',t:'The leak has stopped',d:()=>'With no air around it, leaking gas does not swirl or drift. It shoots straight out and spreads until it is gone.'},
 {id:'aim',n:'Antenna',b:'Aim',x:2.55,z:-1.5,a:0,m:[2.45,1.9,-.75],how:'Drag to aim. Hold Earth in the ring.',t:'Signal found',d:()=>'The Apollo rover had a dish like this one. At each stop, an astronaut looked through a sight and pointed it at Earth by hand, so people at home could watch.'}
], JOB=Object.fromEntries(JOBS.map(j=>[j.id,j]));
const JD={easy:{jack:.075,turn:.24,aim:.06},realistic:{jack:.05,turn:.17,aim:.042},hard:{jack:.034,turn:.115,aim:.03}};
const LIFT={hd:'Lift-off',t:'Filmed from Earth',d:()=>'When Apollo 17 left the Moon, a camera on the parked rover followed it up. A man in Houston steered that camera, and he had to send each command early, because radio takes over a second to get there.'};

/* ---------- start ---------- */
function start(s){
  const r=s.rov={x:ROVER.x,z:ROVER.z,y:0,yaw:ROVER.a,vx:0,vz:0,vy:0,p:0,q:0,pv:0,qv:0,v:0,st:0,on:0,spin:0,c:[.08,.08,.08,.08],w:[0,0,0,0],jolts:0,fen:1,trk:0,good:[ROVER.x,ROVER.z,ROVER.a]};
  s.jobs={}; s.tilt=1; s.hy=0; s.fix=0; s.away=0; s.jk=0; s.jv=0; s.cl=[0,0,0]; s.az=(s.rg()<.5?-1:1)*(.55+s.rg()*.4); s.el=.45+s.rg()*.25; s.dirt=0;
  for(const o of [...NOTES,HERON]) o.y=rockTop(o.x,o.z); s.hy=HERON.y;
  s.rs={x:r.x,z:r.z,y:0,r:1.15,h:1.3,k:'rov'}; s.hs={x:HERON.x,y:HERON.y,z:HERON.z,r:1.95,h:4,k:'heron'};
  s.solid=[{x:0,y:rockTop(0,0),z:0,r:4.6,h:9},s.rs,s.hs,...NOTES.map(n=>({x:n.x,y:n.y,z:n.z,r:.03,h:.9}))]; settle(r); s.rs.y=r.y-.6;
}
const HW=1.15, TW=.92, WR=.41, C0=.08, KS=GR/4/C0, KD=1.05, VMAX=4.7;    // half the wheelbase and the track, wheel radius, how far the springs give at rest, springs, dampers
const WL=[[HW,-TW],[HW,TW],[-HW,-TW],[-HW,TW]];                          // along, to the right
const wg=(x,z)=>(rockTop(x-.16,z)+rockTop(x+.16,z)+rockTop(x,z-.16)+rockTop(x,z+.16))/4;
function settle(r){ const a=r.yaw, G4=WL.map(([al,si])=>wg(r.x+fx(a)*al-fz(a)*si,r.z+fz(a)*al+fx(a)*si)); r.y=(G4[0]+G4[1]+G4[2]+G4[3])/4+.5-C0; r.p=clamp((G4[0]+G4[1]-G4[2]-G4[3])/(4*HW),-.6,.6); r.q=clamp((G4[0]+G4[2]-G4[1]-G4[3])/(4*TW),-.6,.6); r.vx=r.vz=r.vy=r.pv=r.qv=r.v=0; r.c=[C0,C0,C0,C0]; r.w=G4; }

/* ---------- driving: four wheels on springs, on ground with a sixth of the weight ---------- */
function drive(r,dt,thr,ste,brk){
  const n=Math.max(1,Math.ceil(dt*120)), h=dt/n; let hit=0;
  for(let k=0;k<n;k++){
    const a=r.yaw, dx=fx(a), dz=fz(a), rx=-dz, rz=dx; let F=0, Mp=0, Mq=0, on=0;
    for(let i=0;i<4;i++){ const [al,si]=WL[i], g=wg(r.x+dx*al+rx*si,r.z+dz*al+rz*si); r.w[i]=g; const c=g-(r.y-.5+r.p*al-r.q*si), cd=clamp((c-r.c[i])/h,-6,6); r.c[i]=c; if(c<=0) continue; let f=KS*c+KD*cd; if(c>.27){ f+=70*(c-.27)+3*Math.max(0,cd); if(cd>2.1) hit=Math.max(hit,cd); } f=Math.max(0,Math.min(f,24)); F+=f; Mp+=f*al; Mq-=f*si; on++; }
    const N=clamp(F/GR,0,1.4); r.on=on; r.N=N; let v=r.vx*dx+r.vz*dz, l=r.vx*rx+r.vz*rz;
    const top=(r.fen?VMAX:VMAX*.68)*(1-.35*clamp(Math.abs(r.q)*2-.3,0,1)); let ax=0; if(brk) ax=-Math.sign(v)*Math.min(1.9,Math.abs(v)/h); else if(thr>.05) ax=v<-.05?1.8:clamp((top*thr-v)*1.6,-.6,1.25); else if(thr<-.05) ax=v>.05?-1.8:clamp((1.5*thr-v)*1.6,-.9,.6); else ax=-Math.sign(v)*Math.min(.65,Math.abs(v)/h);
    ax=clamp(ax,-1.6,1.6)*Math.min(1,N); if(!(Math.abs(v)<.06&&Math.abs(thr)<.05)) ax-=GR*.8*Math.sin(clamp(r.p,-1,1))*Math.min(1,N); v+=ax*h;
    const dl=clamp(-l,-1.5*N*h,1.5*N*h); l+=dl; r.vx=dx*v+rx*l; r.vz=dz*v+rz*l; r.v=v; r.slip=Math.abs(l);
    const want=ste*.5/(1+Math.abs(v)*.3); r.st+=(want-r.st)*Math.min(1,h*5); if(on>1) r.yaw=wrap(r.yaw-v*Math.tan(r.st)/1.45*h);
    r.vy+=(F-GR)*h; r.pv+=(Mp/1.05-ax*.12)*h; r.qv+=(Mq/.75-(dl/h)*.42)*h; r.pv*=1-.6*h; r.qv*=1-.6*h; r.x+=r.vx*h; r.z+=r.vz*h; r.y+=r.vy*h; r.p+=r.pv*h; r.q+=r.qv*h;
    // rocks too tall to roll over, the ship and the lander
    for(const [al,si] of v>=0?[[1.5,-.75],[1.5,0],[1.5,.75]]:[[-1.5,-.75],[-1.5,0],[-1.5,.75]]){ const x=r.x+dx*al+rx*si, z=r.z+dz*al+rz*si; if(rockTop(x,z)-soil(x,z)>.44&&rockTop(x,z)>r.y-.5+r.p*al+.25){ const q=Math.abs(v); if(q>.1){ hit=Math.max(hit,q*1.15); const u=-Math.sign(v); r.vx=dx*u*Math.min(.5,q*.25); r.vz=dz*u*Math.min(.5,q*.25); r.x+=dx*u*.06; r.z+=dz*u*.06; } break; } }
    for(const o of S().solid) if(o.r>.5&&o!==S().rs) for(const al of [1,0,-1]){ const x=r.x+dx*al, z=r.z+dz*al, ex=x-o.x, ez=z-o.z, d=hyp(ex,ez)||1, w=o.r+.95-d; if(w>0){ const q=-(r.vx*ex+r.vz*ez)/d; r.x+=ex/d*w; r.z+=ez/d*w; if(q>0){ hit=Math.max(hit,q*1.15); r.vx+=ex/d*q*1.2; r.vz+=ez/d*q*1.2; } } }
    if(hold(r)){ const v2=r.vx*dx+r.vz*dz; if(Math.abs(v2)>.3){ r.vx*=.9; r.vz*=.9; } if(!(S().far>0)){ S().far=8; msg(!S().hold&&r.z>-60&&r.x<0?'Too close to the edge of the gorge.':'That is as far as your radio reaches.',3); } }
    r.spin+=v*h/WR;
  }
  return hit;
}
function knock(v){ const s=S(), r=s.rov; if((r.kt||0)>s.t) return; if(v<1.5){ if(v>.7){ tone(75,.12,'sine',.16); buzz(20); r.kt=s.t+.4; } return; }
  r.kt=s.t+1.3; r.jolts++; s.shake=Math.min(1.6,.5+v*.25); buzz(110); tone(62,.35,'sawtooth',.14); tone(190,.1,'square',.06); dust(r.x,r.y-.4,r.z,24,1.5); if(r.fen){ r.fen=0; msg('Hard knock. A fender broke off, and dust is covering the batteries. Stop and fix it to get your speed back.',6.5); } else msg('Hard knock. Go easier over rocks and crater edges.',3.5); }
function rover(dt,ix,iy){
  const s=S(), r=s.rov, br=s.bt&&s.bt.k==='brake'||s.keys.Space, hit=drive(r,dt,Math.abs(iy)>.12?iy:0,Math.abs(ix)>.1?ix:0,br); if(hit) knock(hit); if(s.mode!=='drive') return;
  if(Math.abs(r.p)>1.15||Math.abs(r.q)>.98){ s.mode='tip'; s.mt=0; r.jolts++; s.shake=1; buzz(180); tone(70,.6,'sawtooth',.14); dust(r.x,r.y,r.z,40,1.7); return; }
  if(r.on>3&&Math.abs(r.p)<.3&&Math.abs(r.q)<.3&&(r.gt=(r.gt||0)+dt)>1){ r.gt=0; r.good=[r.x,r.z,r.yaw]; }
  if(!r.on&&r.y-r.w[0]>.9) r.air=(r.air||0)+dt; const v=Math.abs(r.v);
  if(r.on&&v>.5){ // rooster tails: with no air, every grain flies its own curve. A missing fender throws it over the driver
    const a=r.yaw, dx=fx(a), dz=fz(a); for(let i=0;i<4;i++) if(Math.random()<dt*(6+v*9)*(i>1?1:.6)){ const [al,si]=WL[i], bad=!r.fen&&i===3; X.spray(r.x+dx*(al-.3)-dz*si,r.w[i]+.08,r.z+dz*(al-.3)+dx*si,-dx*v*(bad?-.25:.45)+(Math.random()-.5)*.6,bad?v*.55+.7:v*.22+Math.random()*.5,-dz*v*(bad?-.25:.45)+(Math.random()-.5)*.6); if(bad) for(let q=0;q<2;q++) X.spray(r.x+dx*al-dz*si,r.w[i]+.5,r.z+dz*al+dx*si,dx*v*.5+(Math.random()-.5),1.2+Math.random()*v*.4,dz*v*.5+(Math.random()-.5)); }
    if((r.trk+=v*dt)>.42){ r.trk=0; X.track(r); } }
  if((r.hum=(r.hum||0)-dt)<0){ r.hum=.13; if(v>.15) tone(52+v*17+(br?-8:0),.17,'triangle',.028+.006*v); if(r.slip>.7&&r.on) tone(95+Math.random()*30,.12,'sawtooth',.02); }
}
/* Heron takes off once you are clear of it, on the rover or on foot. s.lb is what you were doing */
const seated=s=>s.mode==='drive'||s.mode==='tip'||s.mode==='lift'&&s.lb!=='walk', clearOf=s=>hyp(s.x-HERON.x,s.z-HERON.z);
function step(dt,ix,iy){
  const s=S(), r=s.rov; if(s.mode==='drive') rover(dt,ix,iy); else if(s.mode!=='lift'){ if(hyp(r.vx,r.vz)>.02||!r.still){ drive(r,dt,0,0,1); r.still=hyp(r.vx,r.vz)<.02&&Math.abs(r.vy)<.02; } }
  if(s.mode==='tip'){ if(s.mt>1.6&&!s.tipd){ s.tipd=1; [r.x,r.z,r.yaw]=r.good; settle(r); s.o2=Math.max(0,s.o2-6); r.fen=0; } if(s.mt>2.3){ s.tipd=0; s.mode='drive'; s.mt=0; s.snap=1; msg('You tipped over. The rover is light here, so you pushed it upright again.',5.5); } }
  if(seated(s)){ s.x=r.x; s.z=r.z; s.y=r.y-.5; s.a=r.yaw; s.spd=0; }
  if(s.mode==='job') job(dt); if(s.mode==='fend'){ if(Math.random()<dt*6) tone(700+Math.random()*300,.03,'square',.02); if(s.mt>3.4){ s.mode='walk'; s.mt=0; r.fen=1; tone(660,.12,'triangle',.1); buzz(30); msg('Fender fixed with tape and an old map. Your speed is back.',5); } }
  if(s.mode==='lift') lift(dt); s.rs.off=seated(s); if(!s.rs.off){ s.rs.x=r.x; s.rs.z=r.z; s.rs.y=r.y-.6; }
  if(s.fix&&!s.away&&!s.card&&(s.mode==='drive'&&Math.abs(r.q)<.35||s.mode==='walk'&&!s.jp)&&clearOf(s)>CLEAR){ s.lb=s.mode; s.spd=0; s.mode='lift'; s.mt=0; s.lk=s.sk=s.bt=null; r.vx=r.vz=0; s.hv=0; msg('Heron is taking off.',3.5); }
  const say=(k,c,t,n)=>{ if(c&&!s.said[k]&&!(s.msgT>1.2)){ s.said[k]=1; msg(t,n||5.5); } }, dr=s.mode==='drive', H=hyp(s.x-HERON.x,s.z-HERON.z);
  say('go',dr&&s.t>1,'Push the stick up to drive. Pull it down to brake and back up.',5.5); say('n1',NOTES.some(n=>!s.got[n.id]&&hyp(n.x-s.x,n.z-s.z)<30)&&r.v>.5,'The teal light marks a field note. Stop next to it to read it.',5); say('bump',dr&&r.v>4,'You weigh a sixth as much here, so the rover floats over bumps and slides in turns.',6);
  say('near',!s.fix&&H<60,'There is Heron. It came down hard with one leg in a crater.',5); say('stop',dr&&!s.fix&&H<13,'Stop here and tap Get off.',4); say('jobs',!dr&&!s.fix&&s.mode==='walk'&&H<9,'Four things to fix. Yellow markers show where.',5);
  say('low',s.o2<35&&!s.away,'Oxygen is getting low. Leave enough for the drive back.',5);
}

/* ---------- what the action button does ---------- */
const jobAt=j=>({x:HERON.x+j.x,z:HERON.z+j.z}), left=s=>JOBS.filter(j=>!s.jobs[j.id]), atShip=s=>hyp(s.x,s.z)<SHIP_R;
function action(){
  const s=S(), r=s.rov, n=NOTES.find(n=>!s.got[n.id]&&hyp(n.x-s.x,n.z-s.z)<(s.mode==='drive'?5.5:3)&&Math.abs(n.y-s.y)<3);
  if(s.mode==='drive'){ if(Math.abs(r.v)>1.1) return null; if(n) return {k:'note',t:'Look',c:'#5fe0d0',n}; if(atShip(s)&&s.away) return {k:'home',t:'Go inside',c:'#5dff8a'}; return Math.abs(r.v)<.5&&r.on>2?{k:'off',t:'Get off',c:'#8fd3ff'}:null; }
  if(s.mode!=='walk') return null;
  if(!s.fix) for(const j of JOBS) if(!s.jobs[j.id]){ const p=jobAt(j); if(hyp(p.x-s.x,p.z-s.z)<1.35) return {k:'job',t:j.b,c:'#ffd23d',j}; }
  if(n) return {k:'note',t:'Look',c:'#5fe0d0',n}; const d=hyp(r.x-s.x,r.z-s.z); if(!r.fen&&d<2.9) return {k:'fend',t:'Fix fender',c:'#ffd23d'}; if(d<2.9) return {k:'on',t:'Drive',c:'#5dff8a'};
  if(hyp(s.x,s.z)<8.5&&(s.away||s.t>30)) return {k:'home',t:'Go inside',c:'#5dff8a'}; return 0;
}
function act(q){
  const s=S(), r=s.rov;
  if(q.k==='on'){ s.mode='drive'; s.mt=0; s.p0=[s.x,s.y,s.z]; s.clip=null; s.jp=null; r.still=0; tone(330,.08,'triangle',.08); setTimeout(()=>tone(440,.12,'triangle',.08),90); buzz(25); }
  else if(q.k==='off'){ const a=r.yaw, side=[[-1.9,0],[1.9,0],[-1.9,-1],[1.9,-1],[0,-2.6]], ok=side.map(([si,al])=>{ const x=r.x+fx(a)*al-fz(a)*si, z=r.z+fz(a)*al+fx(a)*si; return {x,z,b:Math.abs(rockTop(x,z)-(r.y-.5))+(s.solid.some(o=>o!==s.rs&&hyp(o.x-x,o.z-z)<o.r+.5)?9:0)}; }), b=ok.find(o=>o.b<.4)||ok.reduce((p,o)=>o.b<p.b?o:p); s.mode='walk'; s.mt=0; s.x=b.x; s.z=b.z; s.y=rockTop(b.x,b.z); r.vx=r.vz=0; s.spd=0; tone(260,.1,'triangle',.08); dust(s.x,s.y,s.z,8,.6); }
  else if(q.k==='home'){ if(s.away||s.sure>s.t) finishRun(true); else { s.sure=s.t+6; msg('Tap Go inside again to end this trip. '+(s.fix?'Heron has not taken off yet.':'Heron still needs you.'),5); } }
  else if(q.k==='fend'){ s.mode='fend'; s.mt=0; s.spd=0; s.a=Math.atan2(r.x-s.x,r.z-s.z); msg('Taping on a new fender.',3); }
  else if(q.k==='job'){ const j=q.j, p=jobAt(j); if(j.id==='aim'&&!s.jobs.panel){ msg(X.night()?'Clean the solar panel first. Heron needs it at sunrise.':'The radio has no power. Clean the solar panel first.',4); tone(200,.12,'square',.05); return; } s.mode='job'; s.mt=0; s.spd=0; s.p0=[s.x,s.z,s.a]; s.jb={j,p,t:0,ok:0,hx:0,hy:0,ax:Math.random()*TAU}; s.lk=s.sk=null; if(j.id==='line') s.jb.i=s.cl.filter(c=>c).length; if(j.id==='line') nextClamp(s); msg(j.how,4.5); tone(520,.06,'triangle',.07); }
}
function nextClamp(s){ s.jb.q=0; s.jb.z=.62+Math.random()*.18; s.jb.was=0; }
const held=(s,k)=>s.bt&&s.bt.k===k;
function job(dt){
  const s=S(), b=s.jb, j=b.j, k=sst(0,.45,s.mt), J=JD[s.dk]; b.t+=dt; s.x=lerp(s.p0[0],b.p.x,k); s.z=lerp(s.p0[1],b.p.z,k); s.y=rockTop(s.x,s.z); s.a=wrap(s.p0[2]+wrap(j.a-s.p0[2])*k); if(s.mt<.45) return; const main=held(s,'main')||s.keys.KeyE||s.keys.Space;
  if(j.id==='panel'){ if(main){ const T=b.t*1.1, y=(T*.11)%1; wipe(.5+.46*Math.sin(T*3.2),y); } if(b.done===undefined&&s.clean>.9){ b.done=0; X.dirt(1); fixed(); } }
  else if(j.id==='jack'){ const want=main?.34:held(s,'low')||s.keys.KeyQ?-.26:0; s.jv+=(want-s.jv)*Math.min(1,dt*3.2); s.jk=clamp(s.jk+s.jv*dt,0,1.6); if((s.jk<=0&&s.jv<0)||(s.jk>=1.6&&s.jv>0)) s.jv=0; s.tilt=1-s.jk; if(Math.abs(s.jv)>.05&&(b.tk=(b.tk||0)-dt)<0){ b.tk=.22; tone(120+s.jk*60,.06,'square',.03); buzz(8); } if(Math.abs(s.jk-1)<J.jack&&Math.abs(s.jv)<.05&&!main){ b.ok+=dt; if(b.ok>.8){ s.jk=1; s.tilt=0; fixed(); } } else b.ok=0; }
  else if(j.id==='line'&&K.pipes&&!b.old){ if(!b.go){ b.go=1; const N=s.pn=(s.pn||0)+1, out=()=>{ s.mode='walk'; s.mt=0; s.jb=null; s.bt=null; }; if(!K.pipes('heron',N*977+Math.floor(s.t*7),{title:'Fuel lines',time:1+.15*(N-1),one:1,quit:['Leave',()=>{ if(S()===s) out(); }],win:()=>{ if(S()===s&&s.jb){ s.cl=[1,1,1]; fixed(); } },fail:()=>{ if(S()!==s) return; out(); s.o2=Math.max(0,s.o2-3); buzz(90); msg('The tank ran dry before the lines were joined. Take a breath and try again.',4); }})) b.old=1; } }
  else if(j.id==='line'){ if(main){ b.was=1; b.q+=dt*(.34+.5*b.q); if((b.tk=(b.tk||0)-dt)<0){ b.tk=.09; tone(300+b.q*420,.03,'square',.03); } if(b.q>1.02){ b.q=0; b.was=0; s.bt=null; s.keys.KeyE=s.keys.Space=0; s.o2=Math.max(0,s.o2-1.5); tone(130,.2,'sawtooth',.08); buzz(70); msg('Too tight. The clamp slipped, so start it again.',3); } } else if(b.was){ b.was=0; if(Math.abs(b.q-b.z)<J.turn/2){ s.cl[b.i]=1; b.i++; tone(620+b.i*90,.12,'triangle',.12); buzz(35); if(b.i>=3) fixed(); else nextClamp(s); } else msg(b.q<b.z?'Not tight enough yet.':'A bit too tight. Try again.',2); } else b.q=Math.max(0,b.q-dt*.6); }
  else { const dx=(s.keys.ArrowRight||s.keys.KeyD?1:0)-(s.keys.ArrowLeft||s.keys.KeyA?1:0), dy=(s.keys.ArrowUp||s.keys.KeyW?1:0)-(s.keys.ArrowDown||s.keys.KeyS?1:0); turn(dx*dt*.4,dy*dt*.4); const e=aimErr(s); b.sig=Math.exp(-((e/.16)**2)); if((b.tk=(b.tk||0)-dt)<0){ b.tk=e<J.aim?.12:.2+Math.min(.9,e); tone(420+900*b.sig,.05,'sine',.02+.05*b.sig); } if(e<J.aim){ b.ok+=dt; if(b.ok>1.5) fixed(); } else b.ok=Math.max(0,b.ok-dt*2); }
}
/* the antenna is s.az and s.el away from Earth, in radians */
const EA=Math.atan2(EARTH[0],EARTH[2]), EE=Math.asin(EARTH[1]/hyp(...EARTH));
function turn(a,e){ const s=S(); s.az=clamp(s.az-a/Math.cos(EE)*1,-1.4,1.4); s.el=clamp(s.el-e,-.35,.95); }
const aimDir=(s,o)=>{ const a=EA+s.az, e=EE-s.el; return o.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)); }, tv=V3(), tE=V3(...EARTH).normalize(), aimErr=s=>Math.acos(clamp(aimDir(s,tv).dot(tE),-1,1));
function fixed(){ const s=S(), j=s.jb.j; s.jobs[j.id]=1; s.mode='walk'; s.mt=0; s.jb=null; s.bt=null; tone(660,.12,'triangle',.1); setTimeout(()=>tone(880,.2,'triangle',.1),110); buzz(50); const n=left(s).length, m=mem(); if(!n) s.fix=1; const all=()=>{ if(!n){ [392,523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.28,'triangle',.1),i*130)); msg('Heron is awake. It takes off once you are '+K.len(CLEAR)+' away.',5); } else msg((j.id==='panel'&&X.night()?'Ready for sunrise':j.t)+'. '+(n===1?'One more repair':n+' more repairs')+' to go.',4); };
  m.k=m.k||{}; if(!m.k[j.id]){ m.k[j.id]=1; K.save(); openCard({t:j.id==='panel'&&X.night()?'Ready for sunrise':j.t,d:j.d,hd:'Repair done',after:all}); } else all(); }
function lift(dt){
  const s=S(), t=s.mt-1.6; if(t>0){ s.hv+=(.55+Math.min(1.4,t*.35))*dt; s.hy+=s.hv*dt; s.hs.off=1; const h=s.hy-HERON.y; if(h<16) for(let i=0;i<5;i++) if(Math.random()<dt*60){ const a=Math.random()*TAU, v=(5+Math.random()*5)*(1-h/20); X.spray(HERON.x+Math.cos(a)*(1+h*.2),HERON.y+.1,HERON.z+Math.sin(a)*(1+h*.2),Math.cos(a)*v,.3+Math.random()*1.4,Math.sin(a)*v); } if((s.lf=(s.lf||0)-dt)<0&&t<1.5){ s.lf=.12; tone(40+Math.random()*12,.2,'sine',.09); } }
  if(s.mt>4&&!s.flt){ s.flt=1; const q=K.fleet&&K.fleet(); if(q) msg('“'+q+'”',4.5); }
  if(s.mt>9.5) endLift();
}
function endLift(){ const s=S(); s.away=1; s.mode=s.lb||'drive'; s.mt=0; s.snap=1; s.hs.off=1; const m=mem(); if(!m.lift){ m.lift=1; K.save(); openCard({...LIFT}); } }
/* brushing: pictures of the dust are wiped away under your finger */
let WG=null;
function wipe(u,v){ const s=S(); if(u<-.05||u>1.05||v<-.05||v>1.05) return; s.jb.hx=u; s.jb.hy=v; if(!WG||WG.s!==s) WG={s,g:new Uint8Array(20*12),n:0}; const R=.1; for(let j=0;j<12;j++) for(let i=0;i<20;i++){ const k=j*20+i; if(!WG.g[k]&&hyp((i+.5)/20-u,((j+.5)/12-v)*.6)<R){ WG.g[k]=1; WG.n++; } } s.clean=WG.n/240; X.rub(u,v,R); if((s.jb.wt||0)<s.t){ s.jb.wt=s.t+.09; tone(2200+Math.random()*900,.05,'sawtooth',.006); } }
function touch(kind,ev){ // fingers while a repair is open
  const s=S(), b=s.jb, x=ev.clientX, y=ev.clientY; if(!b) return; if(kind==='down'){ b.pt={id:ev.pointerId,x,y}; } if(!b.pt||b.pt.id!==ev.pointerId) return; if(kind==='up'){ b.pt=null; return; }
  if(b.j.id==='panel'){ const a=X.panelAt(b.pt.x,b.pt.y), c=X.panelAt(x,y); if(a&&c){ const n=Math.max(1,Math.ceil(hyp(a[0]-c[0],a[1]-c[1])/.05)); for(let i=1;i<=n;i++) wipe(lerp(a[0],c[0],i/n),lerp(a[1],c[1],i/n)); } } else if(b.j.id==='aim') turn((x-b.pt.x)*.0021,-(y-b.pt.y)*.0021); b.pt.x=x; b.pt.y=y;
}
function leave(){ const s=S(); s.mode='walk'; s.mt=0; s.jb=null; s.bt=null; tone(400,.06,'triangle',.06); }
function btns(){
  const s=S(), W=K.W, H=K.H, SA=K.SA, bg=H>W, R=bg?50:44, x=W-SA.r-20-R, y=H-SA.b-(bg?34:20)-R; if(s.mode==='drive'){ const o=[{k:'brake',t:'Brake',c:'#fbe9d0',x,y,r:R,hold:1}], a=X.action(); if(a) o.push({...a,x:bg?x-R*.05:x-R*2.35,y:bg?y-R*2.35:y,r:bg?46:42}); return o; }
  if(s.mode==='job'){ const o=[{k:'leave',t:'Step back',c:'#fbe9d0',x:SA.l+20+R*.9,y,r:R*.9,fn:leave}], j=s.jb.j.id; if(j==='jack') o.push({k:'main',t:'Raise',c:'#5dff8a',x,y:bg?y-R*2.35:y,r:R,hold:1},{k:'low',t:'Lower',c:'#ffd23d',x:bg?x:x-R*2.35,y,r:R,hold:1}); else if(j==='line'&&s.jb.old) o.push({k:'main',t:'Turn',c:'#5dff8a',x,y,r:R,hold:1}); return o; }
  return [];
}

/* ---------- models ---------- */
function build(O,g,h){
  const {grey,dark,gold,blue,box,cyl}=h, P4=THREE.MeshPhongMaterial, s=S(), M=(c,o)=>new P4(Object.assign({color:c,shininess:45,specular:0x555555},o)), add=(p,ge,m,x,y,z)=>{ const q=new THREE.Mesh(ge,m); q.position.set(x||0,y||0,z||0); q.castShadow=q.receiveShadow=true; p.add(q); return q; };
  const alu=M(0xb4b8bf,{shininess:70,specular:0x888888}), white=M(0xe6e7e4), foil=M(0xc9962e,{shininess:90,specular:0xbb9955}), orange=M(0x8a5230,{side:THREE.DoubleSide,shininess:12,specular:0x222222}), web=M(0x8d9096,{shininess:8,side:THREE.DoubleSide}), tube=(p,a,b,r,m)=>{ const A=V3(...a), B=V3(...b), l=add(p,new THREE.CylinderGeometry(r,r,A.distanceTo(B),8),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2); l.quaternion.setFromUnitVectors(O.up,B.sub(A).normalize()); return l; };
  { // the rover. Forward is -z, and the middle of the frame is half a metre up
    const r=new THREE.Group(), q=O.rov={g:r,w:[],fen:[]}; for(const x of [-.46,.46]) tube(r,[x,.05,-1.5],[x,.05,1.5],.032,alu); for(const z of [-1.5,-.72,.72,1.5]) tube(r,[-.46,.05,z],[.46,.05,z],.028,alu); box(.96,.02,1.42,alu,0,.075,0,r); for(let i=-5;i<=5;i++) box(.94,.012,.02,dark,0,.092,i*.13,r);
    box(.86,.22,.6,white,0,.18,-1.13,r); box(.8,.02,.54,M(0xf4f4f2,{shininess:120,specular:0xaaaaaa}),0,.3,-1.13,r); box(.34,.16,.3,foil,-.2,.38,-1.2,r); box(.3,.12,.26,dark,.22,.36,-1.18,r);
    for(const x of [-.42,.42]){ for(const e of [-.24,.24]){ tube(r,[x+e,.1,.42],[x+e,.42,.34],.015,alu); tube(r,[x+e,.42,-.12],[x+e,.42,.36],.017,alu); tube(r,[x+e,.42,.34],[x+e,.98,.56],.017,alu); tube(r,[x+e,.1,-.12],[x+e,.42,-.12],.015,alu); } box(.46,.02,.48,web,x,.425,.11,r); const b=box(.46,.5,.015,web,x,.72,.46,r); b.rotation.x=.375; tube(r,[x-.24,.98,.56],[x+.24,.98,.56],.017,alu); box(.4,.02,.26,alu,x,.13,-.62,r).rotation.x=.5; }
    tube(r,[0,.09,-.45],[0,.66,-.52],.025,alu); { const c=box(.42,.26,.1,dark,0,.76,-.55,r); c.rotation.x=-.45; const f=add(r,new THREE.PlaneGeometry(.36,.2),new THREE.MeshBasicMaterial({color:0x1d4a48}),0,.775,-.498); f.rotation.x=-.45; f.castShadow=false; } box(.1,.05,.3,alu,0,.5,.0,r); q.hc=tube(r,[0,.5,-.1],[0,.62,-.1],.014,dark); q.hb=tube(r,[-.07,.62,-.1],[.07,.62,-.1],.017,dark);
    // masts, the umbrella dish and the camera at the front
    tube(r,[-.42,.1,-1.45],[-.42,1.62,-1.45],.016,alu); { const d=add(r,new THREE.SphereGeometry(.52,28,8,0,TAU,0,.86),new P4({color:0xd9b455,side:THREE.DoubleSide,shininess:70,specular:0xccaa66,transparent:true,opacity:.62}),-.42,1.62,-1.45); d.geometry=d.geometry.clone().translate(0,-.52,0).rotateX(Math.PI); q.dish=d; const f=tube(r,[-.42,1.62,-1.45],[-.42,1.95,-1.45],.008,alu); q.feed=f; } tube(r,[.42,.1,-1.45],[.42,.78,-1.45],.016,alu); box(.13,.13,.26,white,.42,.86,-1.45,r); { const l=cyl(.045,.055,.12,dark,.42,.86,-1.63,r,14); l.rotation.x=Math.PI/2; } box(.15,.02,.28,foil,.42,.94,-1.45,r); tube(r,[.5,.42,-.35],[.5,1.45,-.35],.009,alu); cyl(.03,.03,.16,white,.5,1.5,-.35,r,10);
    // tools and bags at the back
    for(const x of [-.4,.4]) tube(r,[x,.08,1.34],[x,.86,1.38],.014,alu); tube(r,[-.4,.86,1.38],[.4,.86,1.38],.014,alu); box(.8,.03,.5,alu,0,.12,1.15,r); box(.34,.24,.36,white,-.2,.26,1.12,r); box(.28,.3,.3,M(0xd8d4c8,{shininess:10}),.2,.28,1.12,r); for(let i=0;i<4;i++) tube(r,[-.28+i*.18,.1,1.42],[-.26+i*.18,1.02+.06*(i%2),1.44],.009,i%2?alu:dark);
    // wheels: a woven wire tyre with chevron treads
    const n=96, c=document.createElement('canvas'); c.width=c.height=n; const cx=c.getContext('2d'); cx.strokeStyle='#d6d8da'; cx.lineWidth=5; for(let i=-2;i<=4;i++){ cx.beginPath(); cx.moveTo(i*24,0); cx.lineTo(i*24+96,96); cx.moveTo(i*24+96,0); cx.lineTo(i*24,96); cx.stroke(); } q.wt=new THREE.CanvasTexture(c); q.wt.wrapS=q.wt.wrapT=THREE.RepeatWrapping; q.wt.repeat.set(20,3); const mesh=new P4({map:q.wt,color:0xb9bcc0,alphaTest:.4,side:THREE.DoubleSide,shininess:60,specular:0x888888}), prof=[]; for(let i=0;i<=8;i++){ const a=(i/8-.5)*Math.PI*.92; prof.push(new THREE.Vector2(.27+.14*Math.cos(a),.115*Math.sin(a)/Math.sin(Math.PI*.46))); } const tg=new THREE.LatheGeometry(prof,40).rotateZ(Math.PI/2), tr=new THREE.BoxGeometry(.13,.012,.035), tm=M(0x6d6a64);
    const hub=new THREE.CylinderGeometry(.24,.27,.05,28).rotateZ(Math.PI/2), cap=new THREE.CylinderGeometry(.1,.13,.13,18).rotateZ(Math.PI/2);
    WL.forEach(([al,si],i)=>{ const st=new THREE.Group(), w=new THREE.Group(); st.position.set(si,0,-al); add(w,tg,mesh); const I=new THREE.InstancedMesh(tr,tm,64), o=O.o; for(let k=0;k<64;k++){ const a=(k>>1)/32*TAU, e=k&1?1:-1; o.position.set(e*.052,Math.cos(a)*.412,Math.sin(a)*.412); o.quaternion.setFromEuler(new THREE.Euler(a,0,0)); o.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,e*.55,0))); o.scale.set(1,1,1); o.updateMatrix(); I.setMatrixAt(k,o.matrix); } I.castShadow=true; w.add(I); add(w,hub,foil); add(w,cap,alu,Math.sign(si)*.03); for(let k=0;k<6;k++){ const a=k/6*TAU; box(.06,.03,.03,dark,Math.sign(si)*.03,Math.cos(a)*.19,Math.sin(a)*.19,w); } st.add(w);
      const f=new THREE.Mesh(new THREE.CylinderGeometry(.49,.49,.25,18,1,true,-1.0,2.0).rotateZ(Math.PI/2),orange); f.rotation.x=0; f.castShadow=true; const F=new THREE.Group(); F.add(f); f.rotation.x=(al>0?.2:-.2); st.add(F); q.fen.push(F); r.add(st); q.w.push({st,w,F}); q['a'+i]=tube(r,[Math.sign(si)*.46,.04,-al],[Math.sign(si)*.82,.0,-al],.03,alu); });
    { const m=new THREE.Group(), pc=document.createElement('canvas'); pc.width=96; pc.height=64; const p=pc.getContext('2d'); p.fillStyle='#e9e4d2'; p.fillRect(0,0,96,64); p.strokeStyle='#8c9a86'; p.lineWidth=1.5; for(let i=0;i<7;i++){ p.beginPath(); p.ellipse(30+i*7,34,9+i*5,6+i*3,.4,0,TAU); p.stroke(); } p.fillStyle='#9aa0a8'; p.fillRect(44,0,8,64); p.fillRect(0,28,96,7); const t=new THREE.CanvasTexture(pc), f=new THREE.Mesh(new THREE.CylinderGeometry(.51,.51,.3,14,1,true,-1.0,1.9).rotateZ(Math.PI/2),new P4({map:t,side:THREE.DoubleSide})); f.castShadow=true; m.add(f); m.visible=false; q.w[3].st.add(m); q.map=m; q.mt=t; }
    r.rotation.order='YXZ'; g.add(r); }
  { // Heron, the cargo lander
    const o=O.her=new THREE.Group(), b=new THREE.Group(); o.add(b); const oct=(r1,r2,ht,m,y)=>{ const c=add(b,new THREE.CylinderGeometry(r1,r2,ht,8),m,0,y,0); c.rotation.y=Math.PI/8; return c; }; oct(1.35,1.35,.72,foil,1.35); oct(1.4,1.4,.05,alu,1.73); oct(1.4,1.4,.05,alu,.98); oct(1.15,1.3,.2,dark,.86); const bell=add(b,new THREE.CylinderGeometry(.16,.42,.55,24,1,true),M(0x6a6d74,{side:THREE.DoubleSide,shininess:90,specular:0x999999}),0,.55,0); bell.receiveShadow=false;
    for(const [x,z] of [[-.62,-.55],[.62,-.55],[-.62,.5]]) add(b,new THREE.SphereGeometry(.36,26,18),white,x,2.0,z); box(.95,.7,.8,white,.45,2.12,.42,b); box(.97,.05,.82,M(0x3b77c9),.45,2.12,.42,b); box(.6,.45,.6,alu,-.1,2.0,-.75,b); tube(b,[0,1.75,0],[0,3.1,0],.02,alu); O.hl=K.glow(0xff4040,.9,.7); O.hl.position.y=3.15; b.add(O.hl); O.hb=add(b,new THREE.SphereGeometry(.05,12,10),new THREE.MeshBasicMaterial({color:0xff4040}),0,3.15,0);
    for(const x of [-1,1]) for(const z of [-1,1]){ tube(b,[x*.88,1.45,z*.88],[x*1.66,.14,z*1.66],.05,alu); tube(b,[x*1.05,.98,z*.6],[x*1.5,.42,z*1.5],.025,alu); tube(b,[x*.6,.98,z*1.05],[x*1.5,.42,z*1.5],.025,alu); const f=add(b,new THREE.CylinderGeometry(.3,.34,.08,22),foil,x*1.66,.05,z*1.66); }
    // solar panel on the south side
    const p=O.pan=new THREE.Group(); p.position.set(0,1.42,2.02); p.rotation.x=-.3; const cell=document.createElement('canvas'); cell.width=220; cell.height=130; const c=cell.getContext('2d'); c.fillStyle='#0f1f4d'; c.fillRect(0,0,220,130); for(let i=0;i<10;i++) for(let j=0;j<6;j++){ c.fillStyle=(i+j)%2?'#17306f':'#1b397f'; c.fillRect(i*22+1.5,j*21.6+1.5,19,18.6); } c.strokeStyle='rgba(210,220,240,.5)'; for(let i=0;i<30;i++){ c.beginPath(); c.moveTo(i*7.33+3,0); c.lineTo(i*7.33+3,130); c.stroke(); } const ct=new THREE.CanvasTexture(cell); box(2.3,1.4,.05,alu,0,0,-.03,p); const face=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.3),new P4({map:ct,shininess:110,specular:0x8899bb})); face.receiveShadow=true; p.add(face); for(const x of [-.8,.8]) tube(p,[x,-.3,-.05],[x,0,-.75],.025,alu);
    const dc=O.dc=document.createElement('canvas'); dc.width=256; dc.height=152; O.dt=new THREE.CanvasTexture(dc); X.dirt(0,O); const du=O.du=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.3),new P4({map:O.dt,transparent:true,shininess:0,specular:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})); du.position.z=.006; du.receiveShadow=true; p.add(du); b.add(p); O.br=new THREE.Group(); box(.26,.05,.09,M(0x54391f),0,0,.05,O.br); box(.24,.06,.05,M(0xe8dcc0,{shininess:4}),0,0,.01,O.br); tube(O.br,[0,0,.05],[.5,-1.1,1.9],.017,alu); { const q=tube(O.br,[.42,-.93,1.6],[.56,-1.24,2.14],.055,white); q.castShadow=false; } O.br.visible=false; p.add(O.br);
    // fuel line with three clamps on the west side
    const L=O.ln=new THREE.Group(); L.position.set(-1.95,1.2,-.35); box(.1,1.1,1.25,alu,.12,0,0,L); box(.5,.08,.9,dark,.4,.1,0,L); tube(L,[0,-.02,-.6],[0,-.02,.6],.045,white); tube(L,[0,-.02,-.6],[.1,.35,-.6],.045,white); tube(L,[0,-.02,.6],[.1,-.4,.6],.045,white); O.cm=[-.36,0,.36].map(z=>{ const k=new THREE.Group(); const t=add(k,new THREE.TorusGeometry(.07,.022,10,22),new P4({color:0xd23a2c,shininess:60})); const w=box(.03,.13,.03,dark,-.06,.09,0,k); k.position.set(0,-.02,z); L.add(k); return {k,t}; }); b.add(L); O.wr=new THREE.Group(); box(.035,.26,.02,alu,0,.13,0,O.wr); box(.07,.05,.025,dark,0,0,0,O.wr); O.wr.visible=false; L.add(O.wr);
    const lg=new THREE.CylinderGeometry(.02,.34,1.7,18,8,true).translate(0,-.85,0); lg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(lg.attributes.position.count*3).map((_,i)=>Math.pow(clamp(1+lg.attributes.position.getY(i/3|0)/1.7,0,1),1.8)),3)); O.leak=[-.36,0,.36].map(z=>{ const j=new THREE.Mesh(lg,new THREE.MeshBasicMaterial({color:0xdfeaff,vertexColors:true,transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide})); j.position.set(-.05,-.02,z); j.rotation.z=-1.9; j.rotation.y=z*1.2; L.add(j); return j; });
    // antenna on the east side, and the jack under the sunken leg
    tube(b,[1.2,1.5,-.6],[2.35,1.72,-.75],.04,alu); tube(b,[1.25,1.0,-.6],[2.3,1.68,-.75],.025,alu); const ds=O.hd=new THREE.Group(); ds.position.set(2.45,1.9,-.75); const dg=new THREE.SphereGeometry(.62,30,8,0,TAU,0,.62).translate(0,-.62,0).rotateX(-Math.PI/2); add(ds,dg,new P4({color:0xe9ebee,side:THREE.DoubleSide,shininess:60}),0,0,0); tube(ds,[0,0,0],[0,0,.36],.012,alu); add(ds,new THREE.SphereGeometry(.035,12,8),gold,0,0,.36); b.add(ds);
    const jk=O.jk=new THREE.Group(); cyl(.2,.24,.06,dark,0,.03,0,jk,20); cyl(.06,.06,.5,M(0xd8452e),0,.3,0,jk,16); O.js=cyl(.04,.04,.5,alu,0,.5,0,jk,14); O.jh=tube(jk,[0,.32,0],[-.42,.62,.36],.014,alu); jk.position.set(HERON.x-1.95,rockTop(HERON.x-1.95,HERON.z+1.95),HERON.z+1.95); g.add(jk);
    O.hf=[]; { const jg=new THREE.CylinderGeometry(.3,1.9,6,20,8,true).translate(0,-3,0), jc=new Float32Array(jg.attributes.position.count*3).map((_,i)=>Math.pow(clamp(1+jg.attributes.position.getY(i/3|0)/6,0,1),2)); jg.setAttribute('color',new THREE.BufferAttribute(jc,3)); const f=new THREE.Mesh(jg,new THREE.MeshBasicMaterial({color:0xa9c4ff,vertexColors:true,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide})); f.position.y=.35; b.add(f); const w=K.glow(0xcfe0ff,.95,3.2); w.position.y=.3; b.add(w); O.hf=[f,w]; }
    o.traverse(m=>{ if(m.isMesh&&m.material.transparent) m.castShadow=false; }); g.add(o); }
  // wheel tracks
  { const w=32,ht=64,A=new Uint8Array(w*ht*4); for(let j=0;j<ht;j++) for(let i=0;i<w;i++){ const x=Math.abs((i+.5)/w*2-1), k=(j*w+i)*4, c=((j+x*12)%16)<5; A[k]=A[k+1]=A[k+2]=c?6:x>.86?150:40; A[k+3]=x>.97?0:c?150:x>.86?70:85; } const t=O.tt=new THREE.DataTexture(A,w,ht,THREE.RGBAFormat); t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=8; t.needsUpdate=true;
    O.tr=new THREE.InstancedMesh(new THREE.PlaneGeometry(.23,.46).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),K.cfg.gfx==='low'?500:1400); O.tr.frustumCulled=false; O.tr.userData={i:0,tex:t}; O.o.scale.set(0,0,0); O.o.updateMatrix(); for(let i=0;i<O.tr.count;i++) O.tr.setMatrixAt(i,O.o.matrix); g.add(O.tr); }
}
function track(r){ const O=GL.clO; if(!O||!O.tr) return; const o=O.o, a=r.yaw, e=.25; for(const i of [2,3]){ if(r.c[i]<=0) continue; const [al,si]=WL[i], x=r.x+fx(a)*al-fz(a)*si, z=r.z+fz(a)*al+fx(a)*si, h=rockTop(x,z); if(h-soil(x,z)>.06) continue; O.a2.set(rockTop(x-e,z)-rockTop(x+e,z),2*e,rockTop(x,z-e)-rockTop(x,z+e)).normalize(); o.position.set(x,h+.025,z); o.quaternion.setFromUnitVectors(O.up,O.a2); O.q2.setFromAxisAngle(O.up,Math.atan2(r.vx,r.vz)); o.quaternion.multiply(O.q2); o.scale.set(1,1,1); o.updateMatrix(); O.tr.setMatrixAt(O.tr.userData.i=(O.tr.userData.i+1)%O.tr.count,o.matrix); } O.tr.instanceMatrix.needsUpdate=true; }
function dirt(clean,O){ O=O||GL.clO; if(!O||!O.dc) return; const x=O.dc.getContext('2d'); x.globalCompositeOperation='source-over'; x.clearRect(0,0,256,152); if(!clean){ x.fillStyle='rgba(112,106,98,.96)'; x.fillRect(0,0,256,152); const rg=mulberry(5); for(let i=0;i<900;i++){ const v=80+rg()*70|0; x.fillStyle=`rgba(${v},${v-4},${v-10},.35)`; x.beginPath(); x.arc(rg()*256,rg()*152,1+rg()*6,0,TAU); x.fill(); } } O.dt.needsUpdate=true; }
function rub(u,v,R){ const O=GL.clO; if(!O||!O.dc) return; const x=O.dc.getContext('2d'), X1=u*256, Y=v*152, r=R*256; x.globalCompositeOperation='destination-out'; const g=x.createRadialGradient(X1,Y,r*.45,X1,Y,r*1.12); g.addColorStop(0,'rgba(0,0,0,.95)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.beginPath(); x.arc(X1,Y,r*1.12,0,TAU); x.fill(); O.dt.needsUpdate=true; if(Math.random()<.5){ const p=O.pan.localToWorld(O.a2.set((u-.5)*2.2,(.5-v)*1.3,.1)); X.spray(p.x,p.y,p.z,(Math.random()-.5)*.8,.1+Math.random()*.4,.4+Math.random()*.6); } }
const pa=V3(), pb=V3();
function panelAt(x,y){ const O=GL.clO, c=GL.camera; if(!O||!O.pan) return null; pa.copy(c.position); pb.set(x/K.W*2-1,1-y/K.H*2,.5).unproject(c); O.pan.worldToLocal(pa); O.pan.worldToLocal(pb); pb.sub(pa); if(Math.abs(pb.z)<1e-5) return null; const t=-pa.z/pb.z; if(t<0) return null; return [(pa.x+pb.x*t)/2.2+.5,.5-(pa.y+pb.y*t)/1.3]; }

/* ---------- picture ---------- */
function seat(A,O){ const s=S(), r=s.rov, q=O.rov.g; q.updateMatrixWorld(true); O.a.set(-.42,-.42,.18); q.localToWorld(O.a); A.g.position.copy(O.a); A.g.quaternion.copy(q.quaternion); }     // the suit model stands with its feet at 0, so sitting puts the hips on the seat
function place(O,dt){
  const s=S(), r=s.rov, q=O.rov, T=K.clock0(); q.g.position.set(r.x,r.y,r.z); q.g.rotation.set(clamp(Math.atan(r.p),-1.5,1.5),r.yaw+Math.PI,-clamp(Math.atan(r.q),-1.5,1.5)); if(s.mode==='tip'){ const k=Math.sin(Math.PI*clamp(s.mt/2.2,0,1)); q.g.rotation.z=-(r.q>0?1:-1)*(Math.max(Math.abs(r.q),1.9*k)); q.g.position.y+=.3*k; }
  q.w.forEach((w,i)=>{ const c=clamp(r.c[i],-.02,.3); w.st.position.y+=(-.5+WR+c-w.st.position.y)*Math.min(1,dt*30||1); w.st.rotation.y=i<2?-r.st:r.st; w.w.rotation.x=-r.spin; }); q.w[3].F.visible=!!r.fen&&!r.mended; if(!r.fen) r.mended=1; q.map.visible=!!r.mended&&!!r.fen; { O.ec.copy(tE); q.g.updateMatrixWorld(true); const m=O.q2.copy(q.g.quaternion).invert(); O.ec.applyQuaternion(m); q.dish.quaternion.setFromUnitVectors(O.up,O.ec); q.feed.visible=false; } q.hb.position.x=.0+.03*(s.ix||0); 
  const o=O.her, t=s.tilt*.2; o.position.set(HERON.x,s.hy-.02,HERON.z); o.rotation.set(t*.7,s.mode==='lift'?.0:0,t*.72); if(s.tilt>0) o.position.y-=.12*s.tilt; o.visible=!s.away; O.jk.visible=!s.away; const f=s.mode==='lift'&&s.mt>1.4; O.hf[0].visible=O.hf[1].visible=f; if(f) O.hf[0].scale.y=.9+.25*Math.random(); const live=s.fix; O.hb.material.color.setHex(live?0x5dff8a:0xff4040); O.hl.material.color.setHex(live?0x5dff8a:0xff4040); O.hl.material.opacity=live?.5+.4*Math.sin(T*5):T%1.6<.25?.9:.08; O.hb.visible=live||T%1.6<.25;
  O.js.position.y=.42+.3*s.jk; O.jh.rotation.z=O.jh.rotation.z||0; O.cm.forEach((c,i)=>{ c.t.material.color.setHex(s.cl[i]?0x5dff8a:0xd23a2c); O.leak[i].visible=!s.cl[i]; O.leak[i].scale.set(1,.8+.25*Math.random(),1); }); aimDir(s,O.ec); O.a2.copy(O.hd.position); o.localToWorld(O.a2); O.hd.lookAt(O.a2.add(O.ec)); O.wr.visible=false; O.br.visible=false;
}
function pose(O,A,setB,ease,dt){ // arms and legs, and where the hands go. Returns the two hand places
  const s=S(), m=s.mode, l=ease(14), L=O.hL, R=O.hR; if(seated(s)){ seat(A,O); setB(A,'thL',1.42,.06,l); setB(A,'thR',1.42,-.06,l); setB(A,'shL',-1.05,0,l); setB(A,'shR',-1.05,0,l); A.g.updateMatrixWorld(true); O.a.set(-.72,.52,-.18); O.rov.g.localToWorld(O.a); L.copy(O.a); O.a.set(-.02+.03*(s.ix||0),.64,-.1-.03*(s.iy||0)); O.rov.g.localToWorld(O.a); R.copy(O.a); }
  else if(m==='fend'){ setB(A,'thL',.1,.05,l); setB(A,'shL',-.12,0,l); setB(A,'thR',.04,-.05,l); setB(A,'shR',-.06,0,l); A.g.updateMatrixWorld(true); for(const i of [0,1]){ O.a.set((i?.16:-.16)+.04*Math.sin(s.mt*8+i*2),1.02+.05*Math.cos(s.mt*7+i),-.52); A.g.localToWorld(O.a); (i?R:L).lerp(O.a,ease(14)); } }
  else { const j=s.jb.j.id, k=sst(0,.45,s.mt); if(j==='jack'){ setB(A,'thL',.95*k,0,l); setB(A,'shL',-1.05*k,0,l); setB(A,'thR',.35*k,0,l); setB(A,'shR',-.95*k,0,l); } else { setB(A,'thL',.06,.05,l); setB(A,'thR',.02,-.05,l); setB(A,'shL',-.08,0,l); setB(A,'shR',-.05,0,l); } A.g.updateMatrixWorld(true); O.her.updateMatrixWorld(true);
    if(j==='panel'){ const u=clamp(s.jb.hx||.62,.02,.98), v=clamp(s.jb.hy||.5,.02,.98); O.br.visible=true; O.br.position.set((u-.5)*2.2,(.5-v)*1.3,.03); O.a.set((u-.5)*2.2,(.5-v)*1.3-.02,.12); O.pan.localToWorld(O.a); R.lerp(O.a,ease(22)); O.a.set(.42,1.02,-.24); A.g.localToWorld(O.a); L.lerp(O.a,ease(10)); }
    else if(j==='jack'){ const a=Math.sin(s.jk*26)*.12; O.jh.rotation.y=0; for(const i of [0,1]){ O.a.set(HERON.x-1.95-.36,O.jk.position.y+.6+a*(1+i*.15)+i*.05,HERON.z+1.95+.32+i*.05); (i?R:L).lerp(O.a,ease(18)); } }
    else if(j==='line'){ const c=O.cm[Math.min(2,s.jb.i||0)].k, a=-.9+1.8*(s.jb.q||0); O.wr.visible=true; O.wr.position.copy(c.position); O.wr.position.x-=.09; O.wr.rotation.set(a,0,0); O.a.set(-.12,-.02+.24*Math.cos(a),c.position.z+.24*Math.sin(a)); O.ln.localToWorld(O.a); R.lerp(O.a,ease(20)); O.a.set(-.1,-.03,c.position.z+.22); O.ln.localToWorld(O.a); L.lerp(O.a,ease(14)); }
    else for(const i of [0,1]){ O.a.copy(O.hd.position); O.a.x+=i?-.3:.3; O.a.y-=.12; O.a.z-=.16; O.her.localToWorld(O.a); (i?R:L).lerp(O.a,ease(14)); } }
}
function cam(O,P,L,T){ // fixed views. Returns false when the usual camera should follow
  const s=S(), H=HERON, bg=K.H>K.W; if(s.mode==='job'){ const j=s.jb.j.id; O.S.g.visible=j!=='aim'&&j!=='panel'; if(j==='panel'){ P.set(H.x,H.y+2.3,H.z+(bg?7.1:4.7)); L.set(H.x,H.y+(bg?1.15:1.35),H.z+2); return 3; } else if(j==='jack'){ P.set(H.x-(bg?5.9:5),H.y+1.75,H.z+(bg?.35:.5)); L.set(H.x-2,H.y+(bg?1.0:1.15),H.z+1.9); } else if(j==='line'){ P.set(H.x-(bg?2.75:2.7),H.y+2.0,H.z-(bg?2.7:2.2)); L.set(H.x-2.15,H.y+(bg?.95:1.1),H.z-.2); } else { aimDir(s,O.ec); O.a2.copy(O.hd.position); O.her.localToWorld(O.a2); P.copy(O.a2).addScaledVector(O.ec,-.75); O.a2.set(0,1,0).addScaledVector(O.ec,-O.ec.y).normalize(); P.addScaledVector(O.a2,.86); L.copy(P).addScaledVector(O.ec,40); P.y=Math.max(P.y,rockTop(P.x,P.z)+.25); return 2; } return 1; }
  if(s.mode==='lift'){ const dx=s.x-H.x, dz=s.z-H.z, d=hyp(dx,dz)||1, k=sst(1.2,4,s.mt); P.set(s.x+dx/d*6.5+dz/d*2.4,s.y+2.3,s.z+dz/d*6.5-dx/d*2.4); P.y=Math.max(P.y,rockTop(P.x,P.z)+1); L.set(lerp(s.x,H.x,.92),lerp(s.y+1.6,s.hy+3,.92),lerp(s.z,H.z,.92)); const z=lerp(bg?62:52,bg?30:20,sst(.8,3,s.mt)); if(Math.abs(GL.camera.fov-z)>.05){ GL.camera.fov=z; GL.camera.updateProjectionMatrix(); } O.zo=1; return 1; } if(O.zo){ O.zo=0; GL.camera.fov=bg?62:52; GL.camera.updateProjectionMatrix(); } return 0;
}
function intro(O,k){ const s=S(), R=lerp(19,6.2,sst(0,.92,k)), th=lerp(s.a+Math.PI+2.1,s.a+Math.PI,k); O.cam.set(s.x+Math.sin(th)*R,s.y+lerp(11,2.6,k),s.z+Math.cos(th)*R); O.look.set(lerp(s.rov.x,s.x,sst(.3,1,k)),lerp(s.y+2,s.y+1.4,k),lerp(s.rov.z-2,s.z,sst(.3,1,k))); O.cam.y=Math.max(O.cam.y,rockTop(O.cam.x,O.cam.z)+1.2); }

/* ---------- screen ---------- */
const SHIP={x:0,z:0,h:5,n:'Ship'};
function goal(){ const s=S(), r=s.rov; if(!s.fix) return {...HERON,h:3.4,n:'Heron'}; if(s.mode==='walk'&&!atShip(s)&&hyp(r.x-s.x,r.z-s.z)<hyp(s.x,s.z)) return {...r,h:1.4,n:'Rover'}; return {...SHIP,y:rockTop(0,0)}; }
/* the next step, always on screen when no message is showing */
function todo(){
  const s=S(), r=s.rov, dr=s.mode==='drive', d=clearOf(s), n=left(s).length, toR=hyp(r.x-s.x,r.z-s.z), up=()=>r.fen?toR<2.9?'Tap Drive to get on the rover':s.t<40&&!s.fix?'Walk to the rover':'Walk back to the rover':'Fix the fender, then get on the rover'; if(!dr&&s.mode!=='walk') return '';
  if(s.away) return atShip(s)?dr&&Math.abs(r.v)>1.1?'Stop here and tap Go inside':dr||hyp(s.x,s.z)<8.5?'Tap Go inside to finish':'Walk to your ship':dr?`Drive back to your ship, ${K.len(hyp(s.x,s.z))}`:up();
  if(s.fix){ const m=K.len(Math.max(1,Math.ceil(CLEAR-d))); return dr?`Heron is ready. Drive toward your ship, ${m} more`:up(); }
  if(dr) return d<13?'Stop here and tap Get off':`Drive to Heron, ${K.len(d)}`; if(d<16) return `Fix Heron: ${n} ${n===1?'repair':'repairs'} left`; return up();
}
function gauge(){ // speed, while you drive
  const s=S(), r=s.rov, W=K.W, H=K.H, SA=K.SA, bg=H>W, T=K.clock0(); if(s.mode!=='drive') return;
  const v=Math.abs(r.v), x=W/2, y=H-SA.b-(bg?52:34), f=clamp(v/VMAX,0,1); ctx.lineWidth=7; ctx.strokeStyle='rgba(8,6,12,.55)'; ctx.beginPath(); ctx.arc(x,y,34,Math.PI*.8,Math.PI*2.2); ctx.stroke(); ctx.strokeStyle=r.fen?'#35e0c9':'#ff9a3c'; ctx.beginPath(); ctx.arc(x,y,34,Math.PI*.8,Math.PI*(.8+1.4*f)); ctx.stroke(); const [a,u]=K.speed(v); txt(a,x,y+6,24,'#fbe9d0','center',1,800); txt(u,x,y+24,13,'#fbe9d0','center',.8,600); if(!r.fen) txt('Fender off',x,y-46,15,'#ff9a3c','center',.7+.3*Math.sin(T*5),700);
}
function hud(mark,x0,y0){
  const s=S(), r=s.rov, W=K.W, H=K.H, SA=K.SA, bg=H>W, T=K.clock0(); if(s.mode==='lift') return;
  if(s.mode==='tip'){ ctx.fillStyle='rgba(4,3,8,'+clamp(1-Math.abs(s.mt-1.6)*2.2,0,1)+')'; ctx.fillRect(0,0,W,H); return; }
  if(s.mode!=='job'){ const d=hyp(s.x-HERON.x,s.z-HERON.z), g=goal(); if(!s.fix&&d<16&&s.mode!=='drive') for(const j of JOBS){ if(s.jobs[j.id]) continue; const p=jobAt(j); mark({x:HERON.x+j.m[0],y:HERON.y,z:HERON.z+j.m[2]},j.m[1]+.35,hyp(p.x-s.x,p.z-s.z)<4.5?j.n:'','#ffd23d',0,1); } else if(hyp(g.x-s.x,g.z-s.z)>(g.n==='Rover'?2.9:6)) mark(g,g.h,g.n,g.n==='Ship'?'#5dff8a':'#ffd23d'); if(s.fix&&g.n!=='Ship') mark({...SHIP,e:.53,y:rockTop(0,0)},SHIP.h,'Ship','#5dff8a'); if(s.mode==='walk'&&hyp(r.x-s.x,r.z-s.z)>7&&(d>16||s.fix)&&g.n!=='Rover') mark({x:r.x,y:r.y,z:r.z},1.2,'Rover','#8fd3ff'); for(const n of NOTES) if(!s.got[n.id]&&hyp(n.x-s.x,n.z-s.z)<(s.mode==='drive'?110:35)) mark(n,1.35,'','#5fe0d0',1); }
  gauge();
  if(s.mode==='job'){ const b=s.jb, j=b.j, bw=bg?240:280, x=W/2-bw/2, y=bg?SA.t+134:SA.t+44, J=JD[s.dk]; txt(j.n,W/2,y-18,20,'#fbe9d0','center',1,700); const bar=()=>{ ctx.fillStyle='rgba(8,6,12,.72)'; ctx.fillRect(x-4,y-4,bw+8,24); }, green='rgba(93,255,138,.55)';
    if(j.id==='panel'){ bar(); ctx.fillStyle='#ffd23d'; ctx.fillRect(x,y,bw*clamp((s.clean||0)/.9,0,1),16); }
    else if(j.id==='jack'){ bar(); const p=clamp((s.jk-1)/1.1,-1,.6); ctx.fillStyle=green; ctx.fillRect(x+bw*(.5-J.jack/2.2),y,bw*J.jack/1.1,16); const ok=Math.abs(s.jk-1)<J.jack; ctx.fillStyle=ok?'#5dff8a':'#fff'; ctx.beginPath(); ctx.ellipse(x+bw*(.5+p*.48),y+8,11,7,0,0,TAU); ctx.fill(); if(ok) txt('Hold it there',W/2,y+42,16,'#5dff8a','center',1,700); }
    else if(j.id==='line'){ bar(); ctx.fillStyle=green; ctx.fillRect(x+bw*(b.z-J.turn/2),y,bw*J.turn,16); ctx.fillStyle='#fff'; ctx.fillRect(x+bw*clamp(b.q,0,1)-2.5,y-5,5,26); for(let i=0;i<3;i++){ ctx.fillStyle=s.cl[i]?'#5dff8a':'rgba(251,233,208,.3)'; ctx.beginPath(); ctx.arc(W/2+(i-1)*24,y+38,7,0,TAU); ctx.fill(); } }
    else { bar(); ctx.fillStyle=b.sig>.8?'#5dff8a':'#ffd23d'; ctx.fillRect(x,y,bw*(b.sig||0),16); txt('Signal',W/2,y+40,15,'#fbe9d0','center',.85,600); const f=H/2/Math.tan(GL.camera.fov*Math.PI/360), R=Math.max(16,f*J.aim*1.35), e=aimErr(s), ok=e<J.aim; ctx.strokeStyle=ok?'#5dff8a':'#fff'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(W/2,H/2,R,0,TAU); ctx.stroke(); ctx.beginPath(); for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){ ctx.moveTo(W/2+a*(R+5),H/2+c*(R+5)); ctx.lineTo(W/2+a*(R+18),H/2+c*(R+18)); } ctx.stroke(); if(b.ok>0){ ctx.strokeStyle='#5dff8a'; ctx.lineWidth=6; ctx.beginPath(); ctx.arc(W/2,H/2,R+8,-Math.PI/2,-Math.PI/2+TAU*clamp(b.ok/1.5,0,1)); ctx.stroke(); }
      const p=K.proj(GL.camera.position.x+tE.x*500,GL.camera.position.y+tE.y*500,GL.camera.position.z+tE.z*500), off=p.z>1||p.x<30||p.x>W-30||p.y<30||p.y>H-30; if(!off){ ctx.strokeStyle='#8fd3ff'; ctx.lineWidth=2; ctx.globalAlpha=.8; ctx.beginPath(); ctx.arc(p.x,p.y,f*.034,0,TAU); ctx.stroke(); ctx.globalAlpha=1; if(e>J.aim*2) txt('Earth',p.x,p.y+f*.034+17,15,'#8fd3ff','center',1,700); } else { const a=Math.atan2(-s.el+0,-s.az*Math.cos(EE)), dx=Math.cos(a), dy=Math.sin(a), q=R+44; const ux=s.az>0?1:-1; const vx=ux*Math.abs(s.az*Math.cos(EE)), vy=-s.el, l=hyp(vx,vy)||1; const X1=W/2+vx/l*q, Y1=H/2+vy/l*q; ctx.fillStyle='#8fd3ff'; ctx.beginPath(); ctx.moveTo(X1+vx/l*14,Y1+vy/l*14); ctx.lineTo(X1-vy/l*10,Y1+vx/l*10); ctx.lineTo(X1+vy/l*10,Y1-vx/l*10); ctx.fill(); txt('Earth',X1+vx/l*34,Y1+vy/l*30+5,16,'#8fd3ff','center',1,700); } } }
}
function lines(){ const s=S(), n=JOBS.length-left(s).length, L=[[s.away?'Heron is flying again':`Repairs ${n} of ${JOBS.length}`,s.away||n===JOBS.length?'#5dff8a':'#ffd23d']]; if(s.rov.jolts) L.push([`Hard knocks ${s.rov.jolts}`,'#ff9a3c']); return L; }

/* ---------- result ---------- */
function result(ok){ const s=S(), n=Object.keys(s.got).filter(k=>k!=='earth').length, j=JOBS.length-left(s).length; return {rv:1,away:s.away?1:0,jobs:j,jolts:s.rov.jolts,notes:n,pay:((s.away?30:j*3)+n*2+(s.away&&!s.rov.jolts?8:0)+(s.away?s.o2*.08:0))*s.d.pay}; }
const stars=r=>(r.away?1:0)|(r.notes>=WANT?2:0)|(r.away&&!r.jolts?4:0), goals=()=>['Fix Heron and drive home',`Find ${WANT} field notes in one trip`,'Finish with no hard knocks'];
const resultHTML=r=>`<h2 class="good">${r.away?'Heron is flying again':'Back at the ship'}</h2><div class="stats"><div><small>Time outside</small><b>${K.clock(r.time)}</b></div><div><small>Oxygen left</small><b>${r.o2}%</b></div><div><small>Field notes</small><b>${r.notes} of ${NOTES.length}</b></div><div><small>Hard knocks</small><b>${r.jolts||'None'}</b></div></div><p class="sub" style="font-size:16px">${r.away?'The cargo is on its way. Your wheel tracks will stay here for millions of years.':'Heron is still waiting out there with '+(JOBS.length-r.jobs)+' repair'+(JOBS.length-r.jobs===1?'':'s')+' to go.'}</p>`;
const info=()=>`<p class="sub" style="font-size:16px">A cargo lander called Heron came down hard across the plain and went silent. Drive out in the rover, get off, fix it with your own hands, and drive home.</p><p class="sub" style="font-size:16px">The ground comes from NASA's height maps, and the craters lie where photos from orbit show them.</p><button class="btn" data-act="rvhow">How to play</button>`;
const facts=o2=>`<div><small>Gravity</small><b>${K.g(GR)}</b></div><div><small>Drive</small><b>${K.len(hyp(HERON.x,HERON.z))} each way</b></div><div><small>Oxygen</small><b>${o2}</b></div><div><small>Dangers</small><b>Rocks, crater edges</b></div>`;
const HOW={h_rove:{t:'Driving on the Moon',s:'Drive to Heron, fix it, and come home. Oxygen is your timer.',r:[['stick','Drag on the left to drive and steer. Pull down to brake and back up. Drag on the right to look around.'],['rknock','Slow down for rocks and crater edges. A hard knock breaks a fender, and dust slows you down.'],['hnote','Stop beside a teal light to read a field note.'],['rfix','Get off beside Heron. Yellow markers show the four repairs.'],['ship','When Heron is fixed, drive toward your ship. Heron takes off once you are clear.']]}};
const ICONS={ rknock:(c,x,y,s,T,L,D,B)=>{ const k=Math.abs(Math.sin(T*2.2))*.22; L('#cfc8bc',4,[-.95,.62],[-.1,.62],[.1,.36],[.35,.36],[.5,.62],[.95,.62]); B('#fbe9d0',-.6,-.22-k,1.1,.2); D('#b9bcc0',-.42,.34-k*.5,.24); D('#b9bcc0',.3,.1-k,.24); L('#ff9a3c',3,[.62,-.1],[.9,-.35]); L('#ff9a3c',3,[.7,.15],[.98,.08]); }, rfix:(c,x,y,s,T,L,D)=>{ const a=Math.sin(T*2)*.35-.7, X1=Math.cos(a), Y=Math.sin(a); L('#cfc8bc',7,[-.35,.45],[-.35+X1*.9,.45+Y*.9]); D('#ffd23d',-.35,.45,.3); D('#160c12',-.35,.45,.13); } };
return {load,ready:()=>D.st===2,failed:()=>D.st===3,ground,light:s=>light(s),hold,NOTES,WANT,START,HERON,JOBS,BOX,start,step,action,act,btns,touch,build,place,pose,cam,intro,goal,todo,seated,hud,lines,result,stars,goals,resultHTML,info,facts,HOW,ICONS,track,dirt,rub,tE,gauge,title:['Moon Rover Repair','The plain beside Hadley Rille. These craters are real.'],panelAt,wipe,endLift,turn,aimErr,drive,settle,api:{JOBS,HERON,NOTES,jobAt,aimErr,turn,wipe,leave}};
};
