/* Hadley Rille on foot: an astronaut climbs down a gorge on the Moon and brings a probe back.
   index.html loads this file first and hands it the shared helpers as K (see "const CL" there).
   Units are metres. x runs along the wall, z points out into the gorge, y is up and the rim is y = 0. */
window.SLClimb = K => {
'use strict';
const {THREE, G, cfg, ctx, GL, clamp, lerp, TAU, mulberry, hashStr, txt, txtWrap, tone, buzz, FONT} = K;
if(!THREE) return null;
const GR=1.62, V3=(x,y,z)=>new THREE.Vector3(x||0,y||0,z||0), sst=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const wrap=a=>{ a=(a+Math.PI)%TAU; return (a<0?a+TAU:a)-Math.PI; };

/* ---------- the level ---------- */
const RIM={id:'rim',x0:-70,x1:150,z0:-80,z1:0,y:0,h:80};
const LEVEL=[
 RIM,
 {id:'L1',x0:-4,x1:6,z0:-3,z1:5,y:-3.2,h:3.4},
 {id:'L2',x0:9.5,x1:15,z0:-3,z1:5,y:-4.2,h:3},
 {id:'C1',x0:18,x1:20.6,z0:-3,z1:3.6,y:-5,h:1,crumb:1},
 {id:'C2',x0:23.6,x1:26.2,z0:-3,z1:3.6,y:-6.2,h:1,crumb:1},
 {id:'L3',x0:29,x1:38,z0:-3,z1:8,y:-7,h:5},
 {id:'P1',x0:31,x1:35,z0:11.5,z1:15,y:-9,h:60,free:1},
 {id:'arm',x0:37.5,x1:51.6,z0:3.3,z1:4.7,y:-7,h:.3,free:1,off:1},
 {id:'L4',x0:51,x1:60,z0:-3,z1:8,y:-7,h:3.6},
 {id:'L5',x0:63,x1:70,z0:-3,z1:6,y:-10.5,h:2.6},
 {id:'L6',x0:73,x1:79,z0:-3,z1:5,y:-14,h:3},
 {id:'S1',x0:80.6,x1:84.2,z0:.8,z1:5,y:-16.4,h:3.6,free:1},
 {id:'cave',x0:59.6,x1:65,z0:-7.4,z1:.7,y:-16.2,h:4}
];
const CAVE={x0:59.9,x1:64.7,z0:-6.7,y0:-16.4,y1:-13.1};
const RINGS=[['L1',1.5,-1.9],['L2',12,-2.9],['L3',30.6,-5.7],['L3',36.6,-5.7],['L4',55,-5.7],['L5',66.5,-9.2]].map((r,i)=>({i,b:r[0],x:r[1],y:r[2],z:.35}));
const START={x:0,y:0,z:-9}, CELL={x:33.2,y:-9,z:13.6}, RELAY={x:33.4,y:-7,z:1.1}, DESK={x:36.7,y:-7,z:6.4}, HOOK={x:31.6,y:-7,z:5.6}, ECHO={x:88,y:-19,z:17}, GLASS={x:62.3,y:-16.2,z:-5.6};
const LINE=17, SAFE=5.2, DEADLY=7.6;   // line length; landing speeds that hurt and that end the climb
const DIF={easy:{o2:.1,crumb:3.4,rock:6.5,hit:6,fall:10,jump:.5},realistic:{o2:.15,crumb:2.4,rock:4.8,hit:10,fall:16,jump:.75},hard:{o2:.21,crumb:1.7,rock:3.8,hit:14,fall:26,jump:1}};

const nz=(()=>{ const n=(i,j)=>{ let h=(i*374761393+j*668265263+991)|0; h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296; }; return (x,z)=>{ const i=Math.floor(x), j=Math.floor(z); let u=x-i, v=z-j; u=u*u*(3-2*u); v=v*v*(3-2*v); const a=n(i,j), b=n(i+1,j), c=n(i,j+1), d=n(i+1,j+1); return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }; })();
const fbm=(x,z)=>nz(x,z)*.55+nz(x*2.1+7,z*2.1+3)*.28+nz(x*4.3+1,z*4.3+9)*.17;
/* the wall is a grid over (x, y) pushed back by this much: layers of old lava with upright cracks */
function wallZ(x,y){
  if(x>CAVE.x0-.2&&x<CAVE.x1+.2&&y>CAVE.y0-.4&&y<CAVE.y1) return CAVE.z0-.5;
  const L=y/2.1+.5*nz(x*.05,3), f=L-Math.floor(L), band=.55*nz(Math.floor(L)*7.7,1)+.35*sst(.0,.16,f)*sst(1,.86,f), col=.4*Math.abs(nz(x*.9,Math.floor(L)*3.1)-.5)*2;
  return -(.9-.7*band+col*.5+1.1*fbm(x*.16,y*.2))+(y<-30&&x<62?(-30-y)*.9*sst(-30,-45,y):0);
}
/* everything out in the gorge: a flat bench where the probe lies, then the long slope down and the far side */
function landY(x,z){
  const bench=sst(48,58,x)*sst(150,112,x)*sst(46,36,z), n=fbm(x*.03+5,z*.03), far=Math.max(0,z-40);
  let y=-64-far*.46+n*16*sst(0,90,far); y=Math.max(y,-265+14*fbm(x*.012,z*.012)); if(z>720) y+=(z-720)*.52+(fbm(x*.006,z*.008)-.5)*90*sst(720,900,z); y=Math.min(y,8+40*fbm(x*.003,2)+Math.max(0,z-1500)*.24*fbm(x*.0016,7));
  return lerp(y,-19+(fbm(x*.16,z*.16)-.5)*.7,bench);
}
const onBench=(x,z)=>x>57&&x<110&&z<37;

/* ---------- state ---------- */
let S=null;
function msg(t,s){ S.msg=t; S.msgT=s||4; }
const block=id=>S.B.find(b=>b.id===id);
const fx=a=>Math.sin(a), fz=a=>Math.cos(a);
function start(){
  const dk=K.dif(), rg=mulberry(hashStr(G.seed+'|climb'));
  S={D:DIF[dk],dk,d:K.diff(dk),rg,st:'go',t:0,B:LEVEL.map(b=>({...b,bot:b.y-b.h,live:!b.off,t:0,drop:0,vy:0})),
    x:START.x,y:START.y,z:START.z,vx:0,vy:0,vz:0,a:0,mode:'walk',mt:0,walk:0,spd:0,base:0,o2:100,falls:0,hits:0,ring:null,clip:null,
    cell:0,power:0,arm:0,armOn:false,probe:0,glass:0,rocks:[],rt:3,quake:0,shake:0,sk:null,lk:null,jp:null,bt:null,keys:{},cy:0,cp:.3,look:0,intro:0,fade:0,msg:'',msgT:0,said:{},help:null,kd:0,crouch:0,red:0,ix:0,iy:0};
  G.mode='climb'; K.begin('climb',S.d); GL.key=null;
  if(!(K.career().hw||{}).h_climb) S.wantHelp=1;
}
function use(n){ S.o2=Math.max(0,S.o2-n*S.D.jump); }
function finish(ok,why){
  if(S.st!=='go') return; S.st=ok?'done':'lost'; S.sk=S.lk=S.jp=S.bt=null;
  if(ok){ const pay=(26+(S.glass?14:0)+S.o2*.08)*S.d.pay, F=K.career().finds=K.career().finds||{}, nw=[]; if(S.glass){ if(!F.m_glass) nw.push('m_glass'); F.m_glass=(F.m_glass||0)+1; }
    K.end({ok:true,kind:'climb',payout:Math.round(pay*10)/10,raw:pay,time:S.t,falls:S.falls,o2:Math.round(S.o2),glass:S.glass,fresh2:nw},1.4); }
  else { K.end({ok:false,kind:'climb',reason:why,cost:Math.round(7*S.d.crash*10)/10,noDmg:true},2.6); tone(120,.6,'sawtooth',.1); buzz(200); }
}
const stars=res=>(res.ok?1:0)|(res.glass?2:0)|(res.falls?0:4);
const goals=()=>['Bring Echo 2 back to the ship','Find the hidden cave','Never fall'];
const resultHTML=res=>`<h2 class="good">Echo 2 is home</h2><div class="stats"><div><small>Time outside</small><b>${K.clock(res.time)}</b></div><div><small>Oxygen left</small><b>${res.o2}%</b></div><div><small>Falls</small><b>${res.falls||'None'}</b></div><div><small>Hidden cave</small><b>${res.glass?'Found':'Not found'}</b></div></div>${res.glass?'<p class="good"><b>Green volcanic glass</b></p><p class="sub" style="font-size:16px">Real. Apollo 15 brought beads like these back from near Hadley Rille. They were sprayed out by lava fountains more than 3 billion years ago, and in 2008 scientists found traces of water inside them.</p>':'<p class="sub" style="font-size:16px">There is a cave in the wall that you can only see from the bottom.</p>'}`;

/* ---------- ground, walls and flying through the gap ---------- */
const inX=(b,x,z,r)=>x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r;
function under(x,z,y){ // the highest ground at or just below y
  let t=-1e9, o=null; for(const b of S.B) if(b.live&&b.y<=y&&b.y>t&&inX(b,x,z,.08)){ t=b.y; o=b; }
  if(onBench(x,z)){ const f=landY(x,z); if(f<=y+.3&&f>t){ t=f; o=null; } } return {y:t,b:o};
}
const inCave=(x,y)=>x>CAVE.x0&&x<CAVE.x1&&y>CAVE.y0-.3&&y<CAVE.y1;
function hold(q){ // keep a body out of the wall and inside the playable part
  if(q.y<-.4){ if(q.z<.42){ if(inCave(q.x,q.y)) q.z=Math.max(q.z,CAVE.z0+.2); else q.z=.42; } if(q.z<.3&&inCave(q.x,q.y)) q.x=clamp(q.x,CAVE.x0+.35,CAVE.x1-.35); if(q.y<-14&&q.x>57){ q.x=clamp(q.x,58.5,106); q.z=Math.min(q.z,34); } }
  else if(q.z<0){ q.x=clamp(q.x,-13,13); q.z=Math.max(q.z,-13); }
}
const EDGE=b=>b.free?['x0','x1','z0','z1']:['x0','x1','z1'];
const NIN={x0:[1,0],x1:[-1,0],z0:[0,1],z1:[0,-1]};   // which way is into the rock from that side
function face(b,s,x,z){ // distance outside that side, and how far past its corners
  const d=s==='x0'?b.x0-x:s==='x1'?x-b.x1:s==='z0'?b.z0-z:z-b.z1, l=s[0]==='x'?Math.max(b.z0-z,z-b.z1):Math.max(b.x0-x,x-b.x1); return [d,l];
}
function grabAt(q,lo,hi,near){
  let best=null, bd=9; for(const b of S.B){ if(!b.live) continue; const h=b.y-q.y; if(h<lo||h>hi) continue; for(const s of EDGE(b)){ const n=NIN[s], [d,l]=face(b,s,q.x,q.z); if(d<-.1||d>near||l>.12) continue; const k=fx(q.a)*n[0]+fz(q.a)*n[1]; if(k<.45) continue; if(d-k<bd){ bd=d-k; best={b,s,n}; } } } return best;
}
function fly(q,dt){ // one step of free flight, used by the astronaut and by the dotted line, so both always agree
  const py=q.y; q.vy-=GR*dt; q.x+=q.vx*dt; q.z+=q.vz*dt; q.y+=q.vy*dt; q.t+=dt;
  for(const b of S.B){ if(!b.live||q.y>=b.y||q.y+1.85<=b.bot||!inX(b,q.x,q.z,.3)) continue;
    if(q.vy<=0&&py>=b.y-.12&&inX(b,q.x,q.z,.12)){ q.y=b.y; return {k:'land',b}; }
    if(b===RIM||b.id==='rim'){ if(q.y<-.1) q.z=Math.max(q.z,.3); continue; }
    let s=null, m=-9; for(const e of ['x0','x1','z0','z1']){ if(e==='z0'&&!b.free) continue; const d=face(b,e,q.x,q.z)[0]; if(d>m){ m=d; s=e; } }
    if(m<-.5&&q.vy>0&&py+1.85<=b.bot+.1){ q.y=b.bot-1.86; q.vy=0; continue; }
    if(s==='x0'){ q.x=b.x0-.31; q.vx=Math.min(0,q.vx); } else if(s==='x1'){ q.x=b.x1+.31; q.vx=Math.max(0,q.vx); } else if(s==='z0'){ q.z=b.z0-.31; q.vz=Math.min(0,q.vz); } else { q.z=b.z1+.31; q.vz=Math.max(0,q.vz); }
  }
  hold(q); if(onBench(q.x,q.z)){ const f=landY(q.x,q.z); if(q.y<=f){ q.y=f; return {k:'land',b:null}; } }
  if(q.vy<1.4&&!(q.ng>0)){ const g=grabAt(q,1.3,2.5,.62); if(g) return {k:'grab',g}; } if(q.ng>0) q.ng-=dt;
  return q.y<-60?{k:'lost'}:null;
}
const PMIN=1.5, PMAX=4.05, UPA=50*Math.PI/180;
function jumpV(p,a){ const v=lerp(PMIN,PMAX,p)*(S.probe===1?.88:S.cell===1?.94:1); return {vx:fx(a)*v*Math.cos(UPA),vz:fz(a)*v*Math.cos(UPA),vy:v*Math.sin(UPA)}; }
function arc(p){ // where this jump would go
  const v=jumpV(p,S.a), q={x:S.x,y:S.y+.02,z:S.z,a:S.a,t:0,...v}, P=[[q.x,q.y,q.z]]; let e=null; for(let i=0;i<420&&!e;i++){ e=fly(q,1/60); if(i%7===6) P.push([q.x,q.y,q.z]); } P.push([q.x,q.y,q.z]);
  const sp=Math.abs(q.vy), k=!e||e.k==='lost'?'bad':e.k==='grab'?'grab':sp>DEADLY?'bad':sp>SAFE?'hurt':'good'; return {P,k,q,e};
}

/* ---------- what the action button does right now ---------- */
const near=(o,r)=>Math.hypot(S.x-o.x,S.z-o.z)<r&&Math.abs(S.y-o.y)<1.6;
function action(){
  const s=S; if(s.st!=='go'||s.help) return null;
  if(s.mode==='hang') return {k:'up',t:'Pull up',c:'#5dff8a'};
  if(s.mode!=='walk'||s.jp) return null;
  if(s.probe===1&&near(HOOK,1.7)) return {k:'hoist',t:'Ride up',c:'#5dff8a'};
  if(!s.probe&&near(ECHO,1.9)) return {k:'echo',t:'Pick up',c:'#ffd23d'};
  if(!s.glass&&near(GLASS,2)) return {k:'glass',t:'Collect',c:'#8dffb0'};
  if(!s.cell&&near(CELL,1.6)) return {k:'cell',t:'Pick up',c:'#ffd23d'};
  if(s.cell===1&&near(RELAY,1.8)) return {k:'plug',t:'Plug in',c:'#5dff8a'};
  if(s.power&&!s.armOn&&near(DESK,1.7)) return {k:'arm',t:'Hold: swing',c:'#ffd23d',hold:1};
  const r=RINGS.find(r=>Math.hypot(s.x-r.x,s.z-r.z)<2.3&&Math.abs(s.y-block(r.b).y)<.5); if(r&&s.clip!==r) return {k:'clip',t:'Clip in',c:'#8fd3ff',r};
  const g=grabAt(s,.46,2.4,.75); if(g) return {k:'climb',t:'Climb',c:'#5dff8a',g};
  const e=edge(); if(e) return {k:'down',t:'Climb down',c:'#fbe9d0',e}; return null;
}
function edge(){ // standing at the lip of a block, looking out
  const b=under(S.x,S.z,S.y+.2).b; if(!b) return null; for(const s of EDGE(b)){ const n=NIN[s], [d,l]=face(b,s,S.x,S.z); if(d>-.75&&l<.05&&-(fx(S.a)*n[0]+fz(S.a)*n[1])>.6){ const x=S.x-n[0]*(.45-d), z=S.z-n[1]*(.45-d), u=under(x,z,b.y-.1); if(b.y-u.y>1) return {b,s,n}; } } return null;
}
function hang(g,auto){
  const s=S, b=g.b, n=g.n; s.mode='hang'; s.mt=0; s.g=g; s.auto=auto?1:0; s.a=Math.atan2(n[0],n[1]); s.vx=s.vy=s.vz=0; s.spd=0; s.jp=null; s.y=b.y-2.12;
  if(g.s==='x0') s.x=b.x0-.42; else if(g.s==='x1') s.x=b.x1+.42; else if(g.s==='z0') s.z=b.z0-.42; else s.z=b.z1+.42;
  if(g.s[0]==='x') s.z=clamp(s.z,b.free?b.z0+.3:.45,b.z1-.3); else s.x=clamp(s.x,b.x0+.3,b.x1-.3); if(b.crumb) b.t=Math.max(b.t,.01);
}
function act(){
  const q=action(); if(!q) return; const s=S;
  if(q.k==='up') pull();
  else if(q.k==='climb'){ hang(q.g,true); use(.8); tone(170,.07,'triangle',.08); }
  else if(q.k==='down'){ hang(q.e,false); s.kd=1; tone(150,.07,'triangle',.08); if(!s.said.hang){ s.said.hang=1; msg('Pull up, or let go to drop. The Moon is kind to your knees.',5); } }
  else if(q.k==='clip'){ s.clip=s.ring=q.r; tone(1250,.05,'square',.07); setTimeout(()=>tone(1700,.06,'square',.07),70); buzz(25); if(!s.said.clip){ s.said.clip=1; msg('Clipped in. If you fall, the line catches you.',4.5); } }
  else if(q.k==='cell'){ s.cell=1; grabFx(); msg('A spare battery. It is heavy, so your jumps are a little shorter.',5); }
  else if(q.k==='plug'){ s.cell=2; s.power=1; buzz(60); [392,523,659].forEach((f,i)=>setTimeout(()=>tone(f,.25,'triangle',.1),i*110)); msg('Relay on. The winch arm has power now.',5); }
  else if(q.k==='echo'){ s.probe=1; grabFx(); s.quake=2.6; s.shake=.6; msg('You have Echo 2. The ground is shaking, so watch for rocks on the way up.',6); }
  else if(q.k==='glass'){ s.glass=1; grabFx(); msg('Green glass beads, sprayed out by a lava fountain 3 billion years ago.',6); }
  else if(q.k==='hoist'){ s.mode='hoist'; s.mt=0; s.clip=null; tone(300,.3,'triangle',.08); msg('Hold tight. The ship is pulling you up.',5); }
}
function grabFx(){ tone(660,.12,'triangle',.1); setTimeout(()=>tone(880,.2,'triangle',.1),110); buzz(40); }
function pull(){ const s=S; if(s.mode!=='hang'||s.mt<.15) return; s.mode='pull'; s.mt=0; use(1); }
function letGo(){ const s=S; if(s.mode!=='hang'||s.mt<.25) return; s.mode='air'; s.mt=0; s.from=s.y; s.ng=.9; s.x-=s.g.n[0]*.06; s.z-=s.g.n[1]*.06; s.vx=-s.g.n[0]*.12; s.vz=-s.g.n[1]*.12; s.vy=0; }
function jump(){ const s=S, j=s.jp; s.jp=null; if(!j||s.mode!=='walk'||j.p<.06) return; Object.assign(s,jumpV(j.p,s.a)); s.mode='air'; s.mt=0; s.from=s.y; s.y+=.02; s.ng=0; use(1+1.2*j.p); dust(s.x,s.y,s.z,14,1); tone(120,.1,'sine',.12); buzz(20); }

/* ---------- time step ---------- */
function land(v){
  const s=S; s.mode='walk'; s.mt=0; s.vx=s.vy=s.vz=0; s.crouch=clamp(v/5,.3,1); dust(s.x,s.y,s.z,Math.round(8+v*6),.5+v*.25); tone(70+20*Math.random(),.14,'sine',clamp(v*.05,.05,.28)); buzz(Math.round(10+v*8));
  if(v>DEADLY) fell('You hit the ground hard.'); else if(v>SAFE){ hurt(S.D.hit*.6,'That was a long drop.'); }
}
function hurt(n,m){ const s=S; s.o2=Math.max(0,s.o2-n); s.hits++; s.red=1; s.shake=1; buzz(120); tone(110,.3,'sawtooth',.1); if(m) msg(m+' Your suit is leaking oxygen.',3.5); }
function fell(m){ const s=S; if(s.mode==='fade') return; s.falls++; s.red=1; s.mode='fade'; s.mt=0; s.why=m||'You fell into the gorge.'; buzz(200); tone(90,.7,'sawtooth',.12); }
function respawn(){
  const s=S, r=s.ring; s.o2=Math.max(0,s.o2-s.D.fall); s.mode='walk'; s.mt=0; s.vx=s.vy=s.vz=0; s.a=r?0:0; if(r){ s.x=r.x; s.z=1.5; s.y=block(r.b).y; s.clip=r; } else { s.x=START.x; s.z=-3; s.y=0; }
  for(const b of s.B) if(b.crumb){ b.live=true; b.t=b.drop=b.vy=0; } s.rocks=[]; s.cy=s.a; msg(s.why+(r?' You are back at your last blue ring.':' Clip in at the blue rings to stay safe.'),5); s.snap=1;
}
function stick(){ const s=S, k=s.keys; let x=0,y=0; if(s.sk){ x=(s.sk.cx-s.sk.x)/50; y=-(s.sk.cy-s.sk.y)/50; } x+=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0); y+=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0); const m=Math.hypot(x,y); if(m>1){ x/=m; y/=m; } return m<.14?[0,0]:[x,y]; }
function step(dt){
  const s=S; if(s.intro<4.2&&s.st==='go'){ s.intro+=dt; if(s.intro>=4.2){ s.intro=9; if(s.wantHelp){ s.wantHelp=0; openHelp(); } else msg('Echo 2 is at the bottom. Walk to the edge and climb down.',6); } return; }
  if(s.help) return; if(s.msgT>0) s.msgT-=dt; s.red=Math.max(0,(s.red||0)-dt*1.6); s.shake*=Math.exp(-dt*4); s.crouch=Math.max(0,(s.crouch||0)-dt*2.2); s.mt+=dt;
  if(s.st!=='go') return; s.t+=dt;
  if(s.mode!=='hoist'&&s.mode!=='fade'){ s.o2-=s.D.o2*dt; if(s.o2<25&&!s.said.low){ s.said.low=1; msg('Oxygen is low. Head back.',4); } if(s.o2<25&&(s.beep=(s.beep||0)-dt)<=0){ s.beep=s.o2<10?.7:1.6; tone(980,.07,'square',.04); } if(s.o2<=0){ s.o2=0; finish(false,'You ran out of oxygen.'); return; } }
  const [ix,iy]=stick(), im=Math.hypot(ix,iy); s.ix=ix; s.iy=iy;
  if(s.mode==='walk') walk(dt,ix,iy,im);
  else if(s.mode==='air'){
    s.vy=s.vy; const q=s, e=fly2(q,dt), drop=(s.from||0)-s.y;
    if(e&&e.k==='land') land(Math.abs(s.vy)); else if(e&&e.k==='grab'){ const v=Math.abs(s.vy); hang(e.g,false); use(.8); tone(200,.08,'triangle',.12); buzz(45); if(v>5) hurt(4); }
    else if(drop>4&&s.vy<-2){ const u=under(s.x,s.z,s.y), deep=s.y-u.y>9; if(deep&&s.clip&&Math.hypot(s.x-s.clip.x,s.z-s.clip.z)<LINE+4){ s.mode='line'; s.mt=0; s.falls++; s.p0=[s.x,s.y,s.z]; s.o2=Math.max(0,s.o2-5); buzz(90); tone(240,.2,'sawtooth',.08); msg('The line caught you.',3); } else if(drop>17||s.y<-46) fell(); }
  }
  else if(s.mode==='line'){ // a short swing, then the winch on your belt brings you back up
    const r=s.clip, k=sst(.7,2.6,s.mt), sw=Math.sin(s.mt*4)*Math.exp(-s.mt*1.2), p=s.p0; s.x=lerp(p[0]+(r.x-p[0])*.4*sst(0,.7,s.mt)+sw*.8,r.x,k); s.z=lerp(Math.max(1,p[2]),1.5,k); s.y=k<.02?p[1]-1.1*sst(0,.35,s.mt)+.4*sw:lerp(p[1]-1.1,block(r.b).y+.6,k); if(s.z<6.5&&s.y<block(r.b).y&&k>0) s.z=lerp(Math.max(p[2],block(r.b).z1+.8),1.5,sst(.82,1,k)); if(s.mt>2.7){ s.mode='walk'; s.y=block(r.b).y; s.x=r.x; s.z=1.5; s.mt=0; for(const b of s.B) if(b.crumb){ b.live=true; b.t=b.drop=b.vy=0; } } }
  else if(s.mode==='hang'){
    const b=s.g.b; if(!b.live){ s.mode='air'; s.mt=0; s.ng=.6; s.from=s.y; s.vx=s.vy=s.vz=0; } else { if(s.auto&&s.mt>.28) pull(); else { if(!s.sk&&!im) s.kd=0; if(iy>.6&&!s.kd&&s.mt>.45) pull(); if(Math.abs(ix)>.3){ const v=ix*.85*dt; if(s.g.s[0]==='x') s.z=clamp(s.z+fx(s.a)*v,b.free?b.z0+.3:.45,b.z1-.3); else s.x=clamp(s.x-fz(s.a)*v,b.x0+.3,b.x1-.3); s.walk+=Math.abs(v)*3; } } s.o2-=dt*.25; }
  }
  else if(s.mode==='pull'){ const b=s.g.b, n=s.g.n, k=clamp(s.mt/1.15,0,1), y0=b.y-2.12; s.y=lerp(y0,b.y,sst(0,.72,k)); const f=sst(.5,1,k)*.95; if(!s.pp) s.pp=[s.x,s.z]; s.x=s.pp[0]+n[0]*f; s.z=s.pp[1]+n[1]*f; if(k>=1){ s.pp=null; s.mode='walk'; s.mt=0; s.y=b.y; dust(s.x,s.y,s.z,6,.4); } }
  else if(s.mode==='hoist'){ const k=clamp(s.mt/6.5,0,1); s.y=lerp(-7,.5,sst(.04,.93,k)); s.x=lerp(HOOK.x,HOOK.x-.4,k)+Math.sin(s.mt*1.3)*.12; s.z=lerp(HOOK.z,HOOK.z+.6,k); s.a=Math.PI; if(k>=1) finish(true); }
  else if(s.mode==='fade'){ s.vy-=GR*dt; s.y=Math.max(s.y+s.vy*dt,s.y>-19.6&&onBench(s.x,s.z)?landY(s.x,s.z):-62); if(s.mt>1.5) respawn(); if(s.o2<=0) finish(false,'You ran out of oxygen.'); }
  if(s.clip&&s.mode==='walk'&&Math.hypot(s.x-s.clip.x,s.z-s.clip.z)>LINE){ s.clip=null; tone(500,.08,'square',.05); if(!s.said.un){ s.said.un=1; msg('Your line ran out and let go. Clip in at the next blue ring.',4.5); } }
  hazards(dt); if(s.bt&&s.bt.k==='arm'&&s.power&&!s.armOn){ s.arm=Math.min(1,s.arm+dt/3.2); if((s.tick=(s.tick||0)-dt)<0){ s.tick=.14; tone(90+s.arm*60,.05,'square',.05); } if(s.arm>=1){ s.armOn=true; block('arm').live=true; s.bt=null; s.shake=.5; tone(80,.3,'sine',.25); buzz(80); msg('Locked in place. Now it is a bridge.',4); } } else if(!s.armOn&&s.arm>0) s.arm=Math.max(0,s.arm-dt*.16);
  // things worth saying once, when you get there
  const say=(k,c,t,n)=>{ if(c&&!s.said[k]){ s.said[k]=1; msg(t,n||5.5); } };
  const u=under(s.x,s.z,s.y+.3).b, on=s.mode==='walk'&&u?u.id:''; say('L1',on==='L1','Hold Jump to see where you will land. Slide up for more power, then let go.',7); say('L2',on==='L2','The next ledges are cracked. Keep moving or they will break under you.',6); say('L3',on==='L3'&&!s.power,'The relay is dead. There is a spare battery out on the pillar.',6); say('L4',on==='L4','Echo 2 is close. Its signal is coming from below.',5); say('L5',on==='L5','Loose rocks up there. A ring on the ground shows where one will land.',6); say('S1',s.y<-18&&!s.probe,'Follow the signal. And have a look back at the wall.',5.5); say('back',s.probe===1&&on==='L3','The ship has dropped a hook by the relay. Grab it to ride up.',6);
}
function fly2(q,dt){ const n=Math.max(1,Math.ceil(dt*60)); let e=null; for(let i=0;i<n&&!e;i++) e=fly(q,dt/n); return e; }
function walk(dt,ix,iy,im){
  const s=S;
  if(s.jp){ s.a=wrap(s.a-ix*1.5*dt); s.spd=0; if(s.keys.Space) s.jp.p=Math.min(1,s.jp.p+dt*.6); return; }
  let tx=0,tz=0; if(im){ const f=[fx(s.cy),fz(s.cy)]; tx=f[0]*iy-f[1]*ix; tz=f[1]*iy+f[0]*ix; const a=Math.atan2(tx,tz); s.a=wrap(s.a+wrap(a-s.a)*Math.min(1,dt*9)); }
  const vmax=(s.probe===1?2.35:2.7)*im; s.spd+=(vmax-s.spd)*Math.min(1,dt*5); if(s.spd<.02) s.spd=0;
  if(s.spd){ const v=s.spd*dt, l=Math.hypot(tx,tz)||1, dx=(im?tx/l:fx(s.a))*v, dz=(im?tz/l:fz(s.a))*v; let mv=false; for(const [a,b] of [[dx,dz],[dx,0],[0,dz]]){ if(!a&&!b) continue; const q={x:s.x+a,y:s.y,z:s.z+b}; if(free(q)){ hold(q); s.x=q.x; s.z=q.z; mv=true; break; } } if(!mv) s.spd*=.6;
    s.walk+=s.spd*dt; const st=Math.floor(s.walk/.95); if(st!==s.lst){ s.lst=st; foot(st); } }
  const u=under(s.x,s.z,s.y+.46); if(s.y-u.y>.6){ s.mode='air'; s.mt=0; s.from=s.y; s.ng=.3; s.vx=fx(s.a)*s.spd; s.vz=fz(s.a)*s.spd; s.vy=0; s.jp=null; return; } s.y+=(u.y-s.y)*Math.min(1,dt*14);
}
function free(q){ // can you stand there? Walking never takes you over an edge
  for(const b of S.B) if(b.live&&b.y>S.y+.45&&b.bot<S.y+1.85&&b.id!=='rim'&&inX(b,q.x,q.z,.32)) return false;
  for(const o of S.solid||[]) if(Math.abs(o.y-S.y)<2&&Math.hypot(q.x-o.x,q.z-o.z)<o.r+.3&&Math.hypot(q.x-o.x,q.z-o.z)<Math.hypot(S.x-o.x,S.z-o.z)) return false;
  const h={...q}; hold(h); return S.y-under(h.x+(h.x-S.x)*2,h.z+(h.z-S.z)*2,S.y+.46).y<.5;
}
function hazards(dt){
  const s=S; for(const b of s.B){ if(!b.crumb) continue; if(b.live){ const on=(s.mode==='walk'&&Math.abs(s.y-b.y)<.1&&inX(b,s.x,s.z,.1))||(s.mode==='hang'||s.mode==='pull')&&s.g.b===b; if(on||b.t>0){ if(!b.t){ tone(150,.2,'sawtooth',.07); buzz(40); } b.t+=dt; if(Math.random()<dt*22) dust(lerp(b.x0,b.x1,Math.random()),b.y-.6,b.z1*Math.random(),1,.3); if((b.tk=(b.tk||0)-dt)<0){ b.tk=.35; buzz(15); tone(70+Math.random()*40,.08,'sawtooth',.05); } } if(b.t>s.D.crumb){ b.live=false; b.vy=0; s.shake=.7; tone(60,.4,'sine',.25); buzz(110); dust((b.x0+b.x1)/2,b.y,2,26,1.4); if(on&&s.mode==='pull') { s.pp=null; s.mode='air'; s.mt=0; s.from=s.y; s.ng=.6; s.vx=s.vy=s.vz=0; } } } else { b.vy-=GR*dt; b.drop+=b.vy*dt; } }
  // rocks: a ring on the ground first, then a slow Moon fall
  s.quake=Math.max(0,s.quake-dt); if(s.quake>0){ s.shake=Math.max(s.shake,.35); if((s.qk=(s.qk||0)-dt)<0){ s.qk=.25; buzz(30); tone(45+Math.random()*20,.25,'sine',.16); } }
  const zone=s.x>61&&s.x<86&&s.z<9; if(zone&&s.mode!=='fade'){ s.rt-=dt*(s.probe?1.6:1); if(s.rt<=0){ s.rt=s.D.rock*(.7+.6*s.rg()); const b=s.B.filter(b=>['L5','L6','S1'].includes(b.id)).sort((a,c)=>Math.abs((a.x0+a.x1)/2-s.x)-Math.abs((c.x0+c.x1)/2-s.x))[0], mine=s.rg()<.6; const x=mine&&inX(b,s.x,s.z,0)?clamp(s.x+(s.rg()-.5)*1.6,b.x0+.5,b.x1-.5):lerp(b.x0+.6,b.x1-.6,s.rg()), z=mine?clamp(s.z+(s.rg()-.5)*1.2,.9,b.z1-.6):lerp(1,b.z1-.6,s.rg()); s.rocks.push({x,z,y:b.y+10.5,gy:b.y,vy:-1,r:.42+.3*s.rg(),t:0,T:0,sp:s.rg()*3}); tone(55,.3,'sine',.14); buzz(25); } }
  for(const r of s.rocks){ r.t+=dt; if(r.t<.7){ if(Math.random()<dt*20) dust(r.x,r.y-r.r,r.z,1,.2); continue; } r.vy-=GR*dt; r.y+=r.vy*dt; if(s.mode!=='fade'&&s.mode!=='line'&&Math.hypot(r.x-s.x,r.z-s.z)<r.r+.36&&r.y-r.r<s.y+1.95&&r.y+r.r>s.y){ r.dead=1; boomAt(r); hurt(s.D.hit,'A rock hit you.'); if(s.mode==='hang'||s.mode==='pull'){ s.pp=null; s.mode='air'; s.mt=0; s.from=s.y; s.ng=.8; s.vx=-s.g.n[0]*.4; s.vz=-s.g.n[1]*.4; s.vy=0; } else if(s.mode==='walk') s.jp=null; } else if(r.y-r.r<r.gy){ r.dead=1; boomAt(r); } }
  s.rocks=s.rocks.filter(r=>!r.dead);
}
function boomAt(r){ dust(r.x,r.gy+.1,r.z,30,1.6); const d=Math.hypot(r.x-S.x,r.z-S.z); S.shake=Math.max(S.shake,clamp(.9-d*.12,0,.8)); tone(58,.3,'sine',clamp(.3-d*.03,.05,.3)); buzz(d<4?60:20); const O=GL.clO; if(O) for(let i=0;i<5;i++) O.chips.push({x:r.x,y:r.gy+.2,z:r.z,vx:(Math.random()-.5)*3,vy:1+Math.random()*1.8,vz:(Math.random()-.5)*3,s:r.r*(.2+Math.random()*.25),t:0,gy:r.gy}); }

/* ---------- touch and keys ---------- */
const big=()=>K.H>K.W;
const btns=()=>{ const X=K.W-K.SA.r-20, Y=K.H-K.SA.b-(big()?34:20), r=big()?50:44; const o=[{k:'jump',x:X-r,y:Y-r,r}]; const a=action(); if(a) o.push({...a,x:big()?X-r*1.05:X-r*3.35,y:big()?Y-r*3.35:Y-r,r:big()?46:42}); return o; };
function openHelp(){ S.help={k:'h_climb',t:0}; S.sk=S.lk=S.jp=S.bt=null; (K.career().hw=K.career().hw||{}).h_climb=1; K.save(); }
function down(ev){
  const s=S, id=ev.pointerId, x=ev.clientX, y=ev.clientY; if(s.st!=='go') return; try{ K.cv.setPointerCapture(id); }catch(_){}
  if(s.help){ if(s.help.t>.35){ s.help=null; msg('Echo 2 is at the bottom. Walk to the edge and climb down.',6); tone(700,.07,'triangle',.06); } return; }
  if(s.intro<4.2){ if(s.intro>.4) s.intro=4.19; return; }
  const h=K.helpAt(); if(Math.hypot(x-h.x,y-h.y)<h.r+8){ openHelp(); return; }
  for(const b of btns()) if(Math.hypot(x-b.x,y-b.y)<b.r+10){ if(b.k==='jump'){ if(s.mode==='hang') letGo(); else if(s.mode==='walk') s.jp={id,x,y,cx:x,cy:y,p:.55}; } else { s.bt={id,k:b.k}; if(!b.hold) act(); } return; }
  if(x<K.W*.5&&!s.sk) s.sk={id,x,y,cx:x,cy:y}; else if(!s.lk) s.lk={id,x,y};
}
function move(ev){
  const s=S, id=ev.pointerId, x=ev.clientX, y=ev.clientY;
  if(s.sk&&s.sk.id===id){ const k=s.sk; k.cx=x; k.cy=y; const d=Math.hypot(x-k.x,y-k.y); if(d>62){ k.x+=(x-k.x)*(d-62)/d; k.y+=(y-k.y)*(d-62)/d; } }
  if(s.jp&&s.jp.id===id){ const j=s.jp; s.a=wrap(s.a-(x-j.cx)*.007); j.cx=x; j.cy=y; j.p=clamp(.55+(j.y-y)/130,0,1); }
  if(s.lk&&s.lk.id===id){ s.cy=wrap(s.cy-(x-s.lk.x)*.0065); s.cp=clamp(s.cp+(y-s.lk.y)*.005,-.45,1.15); s.lk.x=x; s.lk.y=y; s.look=1.6; }
}
function up(ev){ const s=S, id=ev.pointerId; if(s.jp&&s.jp.id===id){ if(ev.type==='pointercancel') s.jp=null; else jump(); } for(const k of ['sk','lk','bt']) if(s[k]&&s[k].id===id) s[k]=null; }
addEventListener('keydown',ev=>{ if(G.mode!=='climb'||!S||G.paused||ev.repeat) return; S.keys[ev.code]=1; if(S.help){ if(ev.code==='Enter'||ev.code==='Space'){ S.help=null; ev.preventDefault(); } return; }
  if(ev.code==='Space'){ ev.preventDefault(); if(S.intro<4.2) S.intro=4.19; else if(S.mode==='hang') letGo(); else if(S.mode==='walk') S.jp={id:'k',p:.25,x:0,y:0,cx:0,cy:0}; } if(ev.code==='KeyE'||ev.code==='Enter'){ const a=action(); if(a){ if(a.hold) S.bt={id:'k',k:a.k}; else act(); } } });
addEventListener('keyup',ev=>{ if(!S) return; S.keys[ev.code]=0; if(ev.code==='Space'&&S.jp&&S.jp.id==='k') jump(); if((ev.code==='KeyE'||ev.code==='Enter')&&S.bt&&S.bt.id==='k') S.bt=null; });
function letAll(){ if(S){ S.sk=S.lk=S.jp=S.bt=null; S.keys={}; } }

/* ---------- picture ---------- */
const ALB=.56;   // Moon dust is about as dark as worn asphalt
const lowG=()=>cfg.gfx==='low';
function dust(x,y,z,n,k){ const D=GL.clO&&GL.clO.dust; if(!D) return; for(let i=0;i<n;i++){ const j=D.h; D.h=(j+1)%D.n; const a=Math.random()*TAU, v=(.3+Math.random())*k; D.p[j*3]=x+Math.cos(a)*.15; D.p[j*3+1]=y+.05; D.p[j*3+2]=z+Math.sin(a)*.15; D.v[j*3]=Math.cos(a)*v; D.v[j*3+1]=(.3+Math.random()*.9)*k; D.v[j*3+2]=Math.sin(a)*v; D.l[j]=2.4; D.g[j]=y; } }
function foot(i){ const O=GL.clO; if(!O||S.armOn&&inX(block('arm'),S.x,S.z,-.1)&&Math.abs(S.y+7)<.2) return; const s=i%2?1:-1, F=O.feet, o=O.o; o.position.set(S.x+fz(S.a)*.15*s,S.y+.035,S.z-fx(S.a)*.15*s); o.rotation.set(0,S.a,0); o.scale.set(1,1,1); o.updateMatrix(); F.setMatrixAt(F.userData.i=(F.userData.i+1)%F.count,o.matrix); F.instanceMatrix.needsUpdate=true; dust(S.x,S.y,S.z,3,.45); tone(62,.05,'sine',.05); }
function grid(nx,ny,f,col,mat,flip){ const P=[],C=[],I=[]; for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){ const p=f(i/nx,j/ny); P.push(p[0],p[1],p[2]); const c=col(p,i/nx,j/ny); C.push(c*ALB,c*ALB*.985,c*ALB*.955); if(i<nx&&j<ny){ const a=j*(nx+1)+i, b=a+nx+1; if(flip) I.push(a,a+1,b,a+1,b+1,b); else I.push(a,b,a+1,a+1,b,b+1); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); g.computeVertexNormals(); const m=new THREE.Mesh(g,mat); m.receiveShadow=true; m.frustumCulled=false; return m; }
/* a ledge: a box with a worn top, a pale lip you can read from afar and a rough underside that shrinks into the wall */
function rockBlock(b,mat){
  const w=b.x1-b.x0, d=b.z1-b.z0, h=Math.min(b.h,b.id==='P1'?55:b.h), q=lowG()?.9:.5, g=new THREE.BoxGeometry(w,h,d,Math.ceil(w/q),Math.max(3,Math.ceil(Math.min(h,20)/q)),Math.ceil(d/q)), P=g.attributes.position, C=[], cx=(b.x0+b.x1)/2, cz=(b.z0+b.z1)/2;
  for(let i=0;i<P.count;i++){ let x=P.getX(i), y=P.getY(i), z=P.getZ(i); const t=clamp((h/2-y)/h,0,1), X=x+cx, Y=y-h/2+b.y, Z=z+cz, ex=w/2-Math.abs(x), ez=b.free?d/2-Math.abs(z):d/2-z, e=Math.min(ex,ez), n=nz(X*1.7+Y*1.3,Z*1.7-Y*1.1)-.5, n2=nz(X*.7+40,Y*.9+Z*.7)-.5;
    if(t>.001){ const k=b.free?-.10*Math.min(1,t*6)-(b.h>20?-t*2.2:t*.25):-(t*t*.55+.02); x+=x*k*(w>5?.35:.6)+(ex<.01?Math.sign(x)*(n*.5+n2*.6)*Math.min(1,t*5):0); if(ez<.01||!b.free) z+=(b.free?z*k*.35:-(d-3)*t*t*.5)+(ez<.01?(n*.5+n2*.6)*Math.min(1,t*5)*(b.free?Math.sign(z):1):0); y+=n*.12; } else y+=n*.05-.02;
    P.setXYZ(i,x,y,z); const top=t<.001, L=Math.floor((Y+n)/1.1); C.push(...[1,.985,.955].map(c=>c*ALB*(top?(e<.3?2.75:1.95+n*.4):(e<.01&&t<.08?2.5:1.25+.4*nz(L*5.3,2)+n*.6)*(b.crumb?.8:1)))); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.computeVertexNormals(); const m=new THREE.Mesh(g,mat); m.position.set(cx,b.y-h/2,cz); m.castShadow=m.receiveShadow=true;
  if(b.crumb){ const l=[], r=mulberry(b.x0*9|0); for(let c=0;c<7;c++){ let x=(r()-.5)*w*.8, z=b.z1-cz-r()*3.4, a=r()*TAU; for(let i=0;i<5;i++){ const x2=clamp(x+Math.cos(a)*.38,-w/2,w/2), z2=clamp(z+Math.sin(a)*.38,-cz,d/2); l.push(x,h/2+.05,z,x2,h/2+.05,z2); x=x2; z=z2; a+=(r()-.5)*1.6; } } const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(l,3)); m.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x0a0a0c}))); }
  return m;
}
/* Echo 2, the small sister of the probe in the winch missions: gold drum, white cap, teal band, coral lifting ring */
function echo(){
  const P4=THREE.MeshPhongMaterial, g=new THREE.Group(), add=(ge,c,x,y,z,o)=>{ const m=new THREE.Mesh(ge,new P4(Object.assign({color:c,shininess:50,specular:0x666666},o))); m.position.set(x,y,z); m.castShadow=true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(.8,.8,1.1,8),0xc08a2c,0,.85,0,{flatShading:true,shininess:80,specular:0xd0a860}); add(new THREE.CylinderGeometry(.84,.84,.14,8),0x35e0c9,0,1.42,0,{emissive:0x0a4038}); add(new THREE.CylinderGeometry(.62,.8,.2,8),0xeeeeee,0,1.57,0); add(new THREE.TorusGeometry(.26,.06,10,24),0xff4f6d,0,1.88,0,{emissive:0x501018});
  for(let i=0;i<3;i++){ const a=i*TAU/3, l=add(new THREE.CylinderGeometry(.05,.05,.7,6),0x9da1ab,Math.cos(a)*.85,.28,Math.sin(a)*.85); l.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*-.5); } add(new THREE.CylinderGeometry(.02,.03,1.3,5),0xcfd6df,.5,2.2,0); const b=K.glow(0xffd23d,1,1); b.position.set(.5,2.9,0); g.add(b); g.userData.lamp=b; return g;
}
function build(){
  K.clearScene(); const s=S, g=new THREE.Group(), cg=new THREE.Group(), P4=THREE.MeshPhongMaterial, low=lowG(); GL.grp=g; GL.camGrp=cg; GL.scene.add(g); GL.camera.add(cg); GL.camera.fov=big()?62:52; GL.camera.up.set(0,1,0); GL.camera.updateProjectionMatrix(); K.makeSky(cg,0x000001,0x010103,0x010103);
  const O=GL.clO={o:new THREE.Object3D(),B:{},cam:V3(),look:V3(),hL:V3(),hR:V3(),a:V3(),b:V3(),chips:[],init:0,dist:5,ec:V3()}, rock=K.rockMat({vc:1}), rm=K.rockMat();
  GL.hemi.intensity=.5; GL.hemi.color.setHex(0xaab2c4); GL.hemi.groundColor.setHex(0x55504a); GL.dl.intensity=0;
  const sun=O.sun=new THREE.DirectionalLight(0xfff3e2,1.5); O.sd=V3(-.5,.56,.66).normalize(); sun.castShadow=true; const ms=low?1024:2048, c=sun.shadow.camera; sun.shadow.mapSize.set(ms,ms); c.left=c.bottom=-17; c.right=c.top=17; c.near=2; c.far=130; sun.shadow.bias=-.0007; sun.shadow.normalBias=.05; g.add(sun,sun.target);
  // rock: rim, wall, gorge
  g.add(grid(low?220:420,low?60:110,(u,v)=>{ const q=u*2.4-.7, x=q<0?-70-Math.pow(-q/.7,2)*700:q>1?150+Math.pow((q-1)/.7,2)*1100:lerp(-70,150,q), y=-Math.pow(v,1.25)*76; return [x,v<.001?.0:y,v<.001?-.05:wallZ(x,y)]; },p=>1.12+.75*nz(Math.floor(p[1]/2.1+.5*nz(p[0]*.05,3))*5.1,4)+.35*(nz(p[0]*1.3,p[1]*.7)-.5),rock));
  g.add(grid(low?110:180,low?50:80,(u,v)=>{ const x=Math.sign(u-.5)*Math.pow(Math.abs(u-.5)*2,1.9)*1250+40, z=-Math.pow(v,2.4)*1400, d=Math.max(0,Math.max(-z-18,Math.abs(x)-22)); return [x,(fbm(x*.09,z*.09)-.5)*.9*sst(0,14,d)+(z<-300?(-300-z)*.22*fbm(x*.004,z*.004):0)-.0,z]; },(p)=>(p[2]>-.4?2.7:1.75)+.45*(fbm(p[0]*.4,p[2]*.4)-.5),rock,1));
  { const m=grid(low?130:230,low?100:170,(u,v)=>{ const x=u<.62?lerp(44,116,u/.62):116+Math.pow((u-.62)/.38,2.2)*1500, z=v<.4?lerp(-2.6,44,v/.4):44+Math.pow((v-.4)/.6,2.1)*2300; return [x,landY(x,z),z]; },p=>1.7+.5*(fbm(p[0]*.35,p[2]*.35)-.5)+(p[2]>700?.35:0),rock); g.add(m); const m2=grid(low?50:90,low?100:170,(u,v)=>{ const x=44-Math.pow(1-u,2)*1500, z=v<.4?lerp(-2.6,44,v/.4):44+Math.pow((v-.4)/.6,2.1)*2300; return [x,landY(x,z),z]; },p=>1.6+.5*(fbm(p[0]*.35,p[2]*.35)-.5)+(p[2]>700?.35:0),rock); g.add(m2); }
  for(const b of s.B){ if(b.id==='rim'||b.id==='arm') continue; const m=rockBlock(b,rock); O.B[b.id]=m; g.add(m); }
  // boulders: some you walk around, many for the view
  const rg=mulberry(4711), L=[], put=(x,y,z,r,f)=>L.push({p:V3(x,y+r*.25,z),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rg()*.8,rg()*TAU,rg()*.8)),s:r,f:f||.6+rg()*.35,k:Math.floor(rg()*3),t:(1.35+rg()*.6)*ALB}); s.solid=[];
  const solid=(x,z,r,y)=>{ put(x,y,z,r); s.solid.push({x,y,z,r:r*.85}); }; solid(62.4,5.4,2.1,-19); solid(74,13,1.7,-19); solid(80,22,2.4,-19); solid(93,12,1.9,-19); solid(69,24,1.5,-19); solid(97,24,2.8,-19); solid(5.5,-6.5,.9,0); solid(-5,-5,.6,0); solid(9,-10,1.3,0);
  for(let i=0;i<(low?260:700);i++){ const x=58+rg()*52, z=1+rg()*36; if(Math.hypot(x-ECHO.x,z-ECHO.z)<2.4) continue; put(x,landY(x,z)-.05,z,.05+Math.pow(rg(),3)*.32); } for(let i=0;i<(low?80:220);i++){ const x=-13+rg()*36, z=-.8-rg()*30; put(x,-.03,z,.04+Math.pow(rg(),3)*.24); } for(let i=0;i<(low?120:360);i++){ const x=-300+rg()*900, z=44+Math.pow(rg(),1.6)*600; put(x,landY(x,z),z,1+Math.pow(rg(),4)*9); } for(const b of s.B) if('L1L2L3L4L5L6'.includes(b.id)) for(let i=0;i<10;i++) put(lerp(b.x0+.3,b.x1-.3,rg()),b.y-.02,.3+rg()*.7,.05+rg()*rg()*.28);
  K.rocks(g,L,rm,true);
  // props
  const grey=new P4({color:0x9da1ab,shininess:60,specular:0x777777}), dark=new P4({color:0x2a2d35,shininess:40}), gold=new P4({color:0xe0b23c,shininess:60,specular:0x886622}), blue=new P4({color:0x2f7fe8,shininess:60,emissive:0x0a2a60}), box=(w,h,d,m,x,y,z,p)=>{ const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); q.position.set(x,y,z); q.castShadow=q.receiveShadow=true; (p||g).add(q); return q; };
  O.rings=RINGS.map(r=>{ const t=new THREE.Mesh(new THREE.TorusGeometry(.2,.045,10,28),blue); t.position.set(r.x,r.y,r.z); t.castShadow=true; const bk=box(.14,.14,1.5,grey,r.x,r.y+.2,r.z-.75); const gl=K.glow(0x6fb7ff,.6,1.6); gl.position.set(r.x,r.y,r.z+.1); g.add(t,gl); return gl; });
  O.cell=new THREE.Group(); box(.5,.42,.36,gold,0,.25,0,O.cell); box(.54,.1,.4,dark,0,.48,0,O.cell); O.cell.add(Object.assign(K.glow(0xffd23d,.7,1.5),{})); O.cell.position.set(CELL.x,CELL.y,CELL.z); g.add(O.cell);
  { const r=new THREE.Group(); box(1,1.2,.6,grey,0,.6,0,r); box(.7,.4,.06,dark,0,.8,.32,r); box(.09,3.4,.09,grey,.3,2.4,0,r); const p=box(1.5,.05,.9,new P4({color:0x18306a,shininess:90,specular:0x88aaff}),.3,3.6,0,r); p.rotation.x=.5; O.rl=[]; for(let i=0;i<3;i++){ const l=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),new THREE.MeshBasicMaterial({color:0x401010})); l.position.set(-.2+i*.2,.8,.37); r.add(l); O.rl.push(l); } r.position.set(RELAY.x,RELAY.y,RELAY.z-.3); g.add(r); s.solid.push({x:RELAY.x,y:-7,z:RELAY.z-.3,r:.55}); }
  { box(.6,1,.5,grey,DESK.x+.6,DESK.y+.5,DESK.z+.6); O.desk=box(.5,.05,.36,new THREE.MeshBasicMaterial({color:0x301818}),DESK.x+.6,DESK.y+1.03,DESK.z+.6); s.solid.push({x:DESK.x+.6,y:-7,z:DESK.z+.6,r:.4}); }
  { const a=O.arm=new THREE.Group(), l=[]; a.position.set(37.7,-7,4); box(14,.1,1.3,dark,7,-.05,0,a); for(const z of [-.62,.62]) box(14,.14,.09,gold,7,-.02,z,a); for(let i=0;i<14;i++) l.push([i,-.1,-.5,i+1,-.9,0,.05],[i+1,-.9,0,i+1,-.1,.5,.05],[i,-.1,.5,i+1,-.9,0,.05]); l.push([0,-.9,0,14,-.9,0,.08]); K.struts(l,grey,a); g.add(a); box(.35,1.6,.35,grey,37.7,-7.9,4); }
  O.hook=new THREE.Group(); { const cb=box(.04,40,.04,dark,0,21.6,0,O.hook); cb.castShadow=false; const h=new THREE.Mesh(new THREE.TorusGeometry(.2,.05,10,24,4.6),new P4({color:0xff4f6d,shininess:60,emissive:0x401018})); h.position.y=1.5; O.hook.add(h); const gl=K.glow(0x5dff8a,.8,2.2); gl.position.y=1.6; O.hook.add(gl); } O.hook.position.set(HOOK.x,HOOK.y+.6,HOOK.z); g.add(O.hook);
  O.gl=new THREE.Group(); for(let i=0;i<46;i++){ const m=new THREE.Mesh(new THREE.SphereGeometry(.025+rg()*.05,8,6),O.gm||(O.gm=new P4({color:0x4fd07a,shininess:120,specular:0xccffdd,emissive:0x0f5a2a}))); const a=rg()*TAU, q=Math.sqrt(rg())*.55; m.position.set(Math.cos(a)*q,.03,Math.sin(a)*q); O.gl.add(m); } { const q=K.glow(0x5dffa0,.35,2.2); q.position.y=.3; O.gl.add(q); } O.gl.position.set(GLASS.x,GLASS.y,GLASS.z); g.add(O.gl); O.cv=new THREE.PointLight(0x7dffb0,.55,9); O.cv.position.set(GLASS.x,GLASS.y+1,GLASS.z+.6); g.add(O.cv);
  O.echo=K.probe?K.probe():echo(); O.echo.scale.setScalar(.4); O.echo.position.set(ECHO.x,landY(ECHO.x,ECHO.z)-.1,ECHO.z); O.echo.rotation.set(.35,.4,.3); g.add(O.echo);
  { const sh=K.lander(g); sh.outer.position.set(-9,6.0*.62,-15); sh.outer.scale.setScalar(.62); sh.flame.visible=sh.nozGlow.visible=false; sh.vents.forEach(v=>v.g.visible=false); s.solid.push({x:-9,y:0,z:-15,r:4.6}); sh.outer.traverse(o=>{ if(o.isMesh&&!o.material.transparent) o.castShadow=true; }); O.beam=K.glow(0xfff2d0,.8,7); O.beam.position.set(-9,8.2,-15); g.add(O.beam); O.ship=sh; }
  { const e=new THREE.MeshPhongMaterial({map:K.earthTex(),shininess:20,emissive:0x0a1424}); K.loadImg('earth.jpg',t=>{ e.map=t; e.needsUpdate=true; }); O.earth=new THREE.Mesh(new THREE.SphereGeometry(105,48,32),e); O.earth.position.set(700,2050,2600); O.earth.rotation.set(.3,2.4,.2); g.add(O.earth); const q=K.glow(0x5aa0ff,.18,330); q.position.copy(O.earth.position); g.add(q); }
  // lights that come on with the relay
  O.lamps=[[30,-6.6,.9],[38,-6.7,2.8],[51.4,-6.7,2.8],[59.4,-6.7,1],[63.6,-10.2,1],[69.6,-10.2,1],[73.6,-13.7,1],[78.6,-13.7,1]].map(p=>{ box(.12,.3,.12,grey,p[0],p[1]-.2,p[2]); const q=K.glow(0xffc46a,0,1.5); q.position.set(...p); g.add(q); return q; });
  // the astronaut
  const A=O.S=K.suit(); A.g.scale.setScalar(1); g.add(A.g); O.lamp=new THREE.SpotLight(0xf4f8ff,.5,22,.55,.7,1); g.add(O.lamp,O.lamp.target); const cz=document.createElement('canvas'); cz.width=cz.height=128; O.gc=cz; O.gt=new THREE.CanvasTexture(cz); const gm=new THREE.Mesh(new THREE.PlaneGeometry(.4,.4),new THREE.MeshBasicMaterial({map:O.gt,transparent:true,depthWrite:false})); gm.position.set(0,1.4,.425); gm.userData.tex=O.gt; A.g.add(gm); O.gm2=gm;
  O.line=new THREE.InstancedMesh(new THREE.CylinderGeometry(.018,.018,1,5),new P4({color:0xf4f6fa,emissive:0x30343c}),14); O.line.frustumCulled=false; g.add(O.line);
  O.arc=new THREE.InstancedMesh(new THREE.SphereGeometry(.075,10,8),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}),64); O.arc.frustumCulled=false; O.arc.renderOrder=50; g.add(O.arc); O.spot=new THREE.Mesh(new THREE.RingGeometry(.42,.56,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x5dff8a,depthTest:false,transparent:true,side:THREE.DoubleSide})); O.spot.renderOrder=51; g.add(O.spot);
  O.feet=new THREE.InstancedMesh(new THREE.CircleGeometry(.5,14).scale(.14,.31,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x1c1b1a,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),low?60:160); O.feet.userData.i=0; O.feet.frustumCulled=false; O.o.scale.set(0,0,0); O.o.updateMatrix(); for(let i=0;i<O.feet.count;i++) O.feet.setMatrixAt(i,O.o.matrix); g.add(O.feet);
  O.rk=[]; const rgx=K.rockGeo(1), rkm=K.rockMat(); rkm.color.setScalar(.95); for(let i=0;i<6;i++){ const m=new THREE.Mesh(rgx,rkm); m.castShadow=true; m.visible=false; const t=new THREE.Mesh(new THREE.RingGeometry(.82,1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xff4f6d,transparent:true,depthWrite:false})); t.visible=false; const f=new THREE.Mesh(new THREE.CircleGeometry(1,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xff4f6d,transparent:true,opacity:.25,depthWrite:false})); t.add(f); g.add(m,t); O.rk.push({m,t,f}); }
  O.ch=new THREE.InstancedMesh(rgx,rkm,40); O.ch.frustumCulled=false; g.add(O.ch);
  { const n=low?120:360, D=O.dust={n,h:0,p:new Float32Array(n*3).fill(-999),v:new Float32Array(n*3),l:new Float32Array(n),g:new Float32Array(n)}, ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.BufferAttribute(D.p,3)); D.m=new THREE.Points(ge,new THREE.PointsMaterial({size:.13,map:GL.ptex,color:0xc9c4bb,transparent:true,opacity:.55,depthWrite:false})); D.m.frustumCulled=false; g.add(D.m); }
}
const setB=(A,n,x,z,l)=>{ const r=A.by[n].rotation; r.x+=(x-r.x)*l; r.z+=((z||0)-r.z)*l; };
function update(){
  const s=S, O=GL.clO, dt=Math.max(GL.dt,0), T=K.clock0(), A=O.S, ease=k=>O.init&&!s.snap?1-Math.exp(-dt*k):1, c=GL.camera, P=O.a, w=O.b;
  // body
  let bob=0, lean=0; const m=s.mode, ph=s.walk*3.3, sp=clamp(s.spd/2.7,0,1); if(m==='walk'){ bob=Math.abs(Math.sin(ph))*.13*sp-(s.jp?.2:0)-.22*s.crouch; lean=.1*sp+(s.jp?.18:0)+.15*s.crouch; } else if(m==='air') lean=clamp(-s.vy*.03,-.1,.16); else if(m==='pull') lean=.35*Math.sin(Math.PI*clamp(s.mt/1.15,0,1));
  A.g.position.set(s.x,s.y+bob,s.z); O.ya=O.ya==null?s.a:O.ya+wrap(s.a-O.ya)*ease(14); A.g.rotation.set(0,O.ya+Math.PI,0); A.g.rotateX(-lean); if(m==='line') A.g.rotateZ(Math.sin(s.mt*4)*.35*Math.exp(-s.mt)); if(m==='fade') A.g.rotateX(-s.mt*1.6); A.g.updateMatrixWorld(true);
  { const l=ease(12), sw=Math.sin(ph)*sp; if(m==='walk'){ const cr=(s.jp?.55:0)+.6*s.crouch; setB(A,'thL',sw*.6+cr*.8,0,l); setB(A,'thR',-sw*.6+cr*.8,0,l); setB(A,'shL',-Math.max(0,-sw)*.8-cr*1.2,0,l); setB(A,'shR',-Math.max(0,sw)*.8-cr*1.2,0,l); }
    else if(m==='air'||m==='fade'){ const k=clamp(s.vy*.3,-.6,.6); setB(A,'thL',.55-k*.3,.05,l); setB(A,'thR',.1+k*.2,-.05,l); setB(A,'shL',-.6,0,l); setB(A,'shR',-.35,0,l); }
    else if(m==='pull'){ const k=Math.sin(Math.PI*clamp(s.mt/1.15,0,1)); setB(A,'thL',1.2*k,0,l); setB(A,'shL',-1.1*k,0,l); setB(A,'thR',.2*k,0,l); setB(A,'shR',-.3*k,0,l); }
    else { const k=Math.sin(T*1.3)*.08, h=Math.sin(s.walk*3)*.25; setB(A,'thL',.25+k+h,.04,l); setB(A,'thR',.05-k-h,-.04,l); setB(A,'shL',-.45,0,l); setB(A,'shR',-.25,0,l); } A.g.updateMatrixWorld(true); }
  for(const i of [0,1]){ const q=i?O.hR:O.hL, e=i?-1:1, sw=Math.sin(ph)*sp*e; if(m==='hang'||m==='pull'&&s.mt<.8){ const b=s.g.b, n=s.g.n, rx=n[1], rz=-n[0]; P.set(s.x,b.y+.04,s.z); if(s.g.s==='x0') P.x=b.x0; else if(s.g.s==='x1') P.x=b.x1; else if(s.g.s==='z0') P.z=b.z0; else P.z=b.z1; P.x+=n[0]*.14-rx*.27*e*(1); P.z+=n[1]*.14-rz*.27*e; }
    else { if(m==='hoist') P.set(.12*e,2.25,-.12); else if(m==='air') P.set(.62*e,1.35+.12*Math.sin(T*2+i*2),-.28); else if(m==='line') P.set(.16*e,1.95,-.25); else if(m==='fade') P.set(.66*e,1.6+.3*Math.sin(T*7+i*2),-.1); else if(s.cell===1) P.set(.2*e,1.08,-.46); else if(s.bt) P.set(.18*e,1.1,-.5); else P.set(.46*e,1.02+.04*Math.sin(T*1.4+i)-(s.jp?.1:0),-.2-.26*sw+(s.jp?.3:0)); A.g.localToWorld(P); }
    q.lerp(P,ease(m==='hang'||m==='hoist'?26:16)); K.reach(A,i?'R':'L',q); }
  A.g.updateMatrixWorld(true);
  // props that follow the story
  if(s.cell===1){ P.set(0,.86,-.5); A.g.localToWorld(P); O.cell.position.copy(P); O.cell.rotation.y=O.ya; } else if(s.cell===2) O.cell.position.set(RELAY.x-.75,RELAY.y,RELAY.z+.1);
  if(s.probe){ P.set(0,1.5,.52); A.g.localToWorld(P); O.echo.position.copy(P); O.echo.rotation.set(0,O.ya+Math.PI,0); O.gm2.visible=false; } O.echo.userData.lamp&&(O.echo.userData.lamp.material.opacity=T%1.2<.2?1:.12); O.gl.visible=!s.glass; O.cv.intensity=s.glass?.12:.55;
  O.rl.forEach((l,i)=>l.material.color.setHex(s.power?0x5dff8a:i===0&&T%1<.5?0xff3030:0x401010)); O.desk.material.color.setHex(s.armOn?0x5dff8a:s.power?0xffd23d:0x301818); O.arm.rotation.y=-(1-sst(0,1,s.arm))*Math.PI/2; O.lamps.forEach((l,i)=>l.material.opacity=s.power?.75+.15*Math.sin(T*2+i):0);
  O.rings.forEach((q,i)=>{ const on=s.clip===RINGS[i]; q.material.opacity=on?.25:.45+.35*Math.sin(T*3); }); O.hook.visible=s.probe===1; if(m==='hoist'||s.st==='done') O.hook.position.set(s.x,s.y+.72,s.z); O.beam.material.opacity=.5+.3*Math.sin(T*1.5);
  for(const b of s.B) if(b.crumb){ const q=O.B[b.id], k=b.live&&b.t>0?.02+.05*b.t/s.D.crumb:0; q.visible=b.drop>-60; q.position.set((b.x0+b.x1)/2+Math.sin(T*70)*k,b.y-Math.min(b.h,55)/2+b.drop+Math.cos(T*61)*k*.6,(b.z0+b.z1)/2); q.rotation.set(-b.drop*.02,0,b.drop*.035); }
  O.rk.forEach((q,i)=>{ const r=s.rocks[i]; q.m.visible=q.t.visible=!!r; if(!r) return; q.m.position.set(r.x,r.y,r.z); q.m.scale.setScalar(r.r); q.m.rotation.set(r.t*r.sp,r.t,0); const h=clamp((r.y-r.gy)/10.5,0,1); q.t.position.set(r.x,r.gy+.09,r.z); q.t.scale.setScalar(r.r+.42); q.t.material.opacity=.55+.4*Math.sin(T*12); q.f.scale.setScalar(Math.max(.05,1-h)); });
  { const o=O.o; O.chips=O.chips.filter(k=>k.t<4); for(let i=0;i<O.ch.count;i++){ const k=O.chips[O.chips.length-1-i]; if(k){ k.t+=dt; k.vy-=GR*dt; k.x+=k.vx*dt; k.y+=k.vy*dt; k.z+=k.vz*dt; if(k.y<k.gy+k.s*.4&&k.vy<0&&S.B.some(b=>b.live&&Math.abs(b.y-k.gy)<.3&&inX(b,k.x,k.z,0))){ k.y=k.gy+k.s*.4; k.vy*=-.25; k.vx*=.5; k.vz*=.5; } o.position.set(k.x,k.y,k.z); o.rotation.set(k.t*2,k.t,0); o.scale.setScalar(k.s*clamp((4-k.t)*2,0,1)); } else o.scale.setScalar(0); o.updateMatrix(); O.ch.setMatrixAt(i,o.matrix); } O.ch.instanceMatrix.needsUpdate=true; }
  { const D=O.dust; for(let i=0;i<D.n;i++) if(D.l[i]>0){ D.l[i]-=dt; D.v[i*3+1]-=GR*dt; D.p[i*3]+=D.v[i*3]*dt; D.p[i*3+1]+=D.v[i*3+1]*dt; D.p[i*3+2]+=D.v[i*3+2]*dt; if(D.l[i]<=0||D.p[i*3+1]<D.g[i]-.02&&D.v[i*3+1]<0&&D.l[i]<2){ D.l[i]=0; D.p[i*3+1]=-999; } } D.m.geometry.attributes.position.needsUpdate=true; }
  // safety line
  { const o=O.o, on=!!s.clip&&m!=='hoist'; O.line.visible=on; if(on){ P.set(.12,1.02,-.2); A.g.localToWorld(P); const r=s.clip, L=Math.hypot(P.x-r.x,P.y-r.y,P.z-r.z), sag=m==='line'?0:clamp((LINE-L)*.07,.05,.9); let px=r.x,py=r.y,pz=r.z; const n=O.line.count; for(let i=1;i<=n;i++){ const t=i/n, x=lerp(r.x,P.x,t), y=lerp(r.y,P.y,t)-Math.sin(Math.PI*t)*sag, z=lerp(r.z,P.z,t)+Math.sin(Math.PI*t)*.12; o.position.set((x+px)/2,(y+py)/2,(z+pz)/2); w.set(x-px,y-py,z-pz); const l=w.length()||1e-3; o.quaternion.setFromUnitVectors(O.up||(O.up=V3(0,1,0)),w.divideScalar(l)); o.scale.set(1,l,1); o.updateMatrix(); O.line.setMatrixAt(i-1,o.matrix); px=x; py=y; pz=z; } O.line.instanceMatrix.needsUpdate=true; } }
  // jump preview
  { const j=s.jp&&m==='walk'&&s.jp.p>=.06?arc(s.jp.p):null; s.pv=j; O.arc.visible=!!j; O.spot.visible=!!j&&j.k!=='bad'; if(j){ const col=j.k==='good'?0x5dff8a:j.k==='grab'?0xffd23d:j.k==='hurt'?0xff9a3c:0xff4f6d, o=O.o; O.arc.material.color.setHex(col); O.spot.material.color.setHex(col); o.rotation.set(0,0,0); for(let i=0;i<O.arc.count;i++){ const p=j.P[i]; if(p&&p[1]>s.y-20){ o.position.set(p[0],p[1]+.15,p[2]); o.scale.setScalar(1); } else o.scale.setScalar(0); o.updateMatrix(); O.arc.setMatrixAt(i,o.matrix); } O.arc.instanceMatrix.needsUpdate=true; if(j.e&&j.e.k==='grab') O.spot.position.set(j.q.x+j.e.g.n[0]*.4,j.e.g.b.y+.1,j.q.z+j.e.g.n[1]*.4); else O.spot.position.set(j.q.x,j.q.y+.1,j.q.z); O.spot.scale.setScalar(1+.1*Math.sin(T*8)); } }
  camera(O,c,dt,T,ease);
  O.sun.target.position.set(s.x,s.y,s.z); O.sun.position.set(s.x,s.y,s.z).addScaledVector(O.sd,60); P.set(0,1.85,-.3); A.g.localToWorld(P); O.lamp.position.copy(P); P.set(0,.9,-6); A.g.localToWorld(P); O.lamp.target.position.copy(P); O.lamp.intensity=inCave(s.x,s.y)&&s.z<.6?1.5:.35;
  { const f=clamp(s.o2/100,0,1), k=Math.round(f*60)+'|'+(f<.25&&T%.7<.35?1:0); if(k!==O.gk){ O.gk=k; const x=O.gc.getContext('2d'), col=f<.25?'#ff4f6d':f<.45?'#ffc23d':'#35e0ff'; x.clearRect(0,0,128,128); x.fillStyle='rgba(12,16,26,.92)'; x.beginPath(); x.arc(64,64,62,0,TAU); x.fill(); x.lineWidth=15; x.strokeStyle='rgba(255,255,255,.14)'; x.beginPath(); x.arc(64,64,47,Math.PI*.75,Math.PI*2.25); x.stroke(); x.strokeStyle=col; x.beginPath(); x.arc(64,64,47,Math.PI*.75,Math.PI*(.75+1.5*f)); x.stroke(); O.gt.needsUpdate=true; } }
  O.init=1; s.snap=0;
}
function camera(O,c,dt,T,ease){
  const s=S, m=s.mode, P=O.a, L=O.b, bg=big();
  if(s.intro<4.2){ // from out in the gorge, across the ship and the Earth, to behind the astronaut
    const k=sst(0,4.2,s.intro), th=lerp(.55,Math.PI,k), R=lerp(32,5.6,sst(0,.85,k)); O.cam.set(s.x+Math.sin(th)*R,lerp(6,2.9,k),s.z+Math.cos(th)*R); O.look.set(lerp(-7,s.x,k),lerp(4,1.4,k),lerp(-13,s.z+1.5,k)); s.cy=0; c.position.copy(O.cam); c.lookAt(O.look); c.updateMatrixWorld(true); K.updateSky(); O.init=1; return; }
  s.look=Math.max(0,s.look-dt); if(!s.look&&!s.lk){ const face=m==='hang'||m==='pull'||s.jp||m==='air'||m==='line', mv=m==='walk'&&s.spd>.3; const r=s.jp?5:m==='hang'||m==='pull'?4:face?1.6:mv?1.3*clamp(Math.abs(s.ix||0)+.25,0,1)*(Math.abs(wrap(s.a-s.cy))>2.5?0:1):0; const off=s.jp?(fz(s.a+.42)<fz(s.a-.42)?.42:-.42):0; s.cy=wrap(s.cy+wrap(s.a+off-s.cy)*(1-Math.exp(-dt*r))); s.cp+=((s.jp?.6:m==='hang'?.22:inCave(s.x,s.y)&&s.z<1.5?.1:.3)-s.cp)*(1-Math.exp(-dt*(face||mv?1.6:0))); }
  const want=(bg?5.9:5)+(s.jp?1.3+1.5*s.jp.p:0)+(m==='air'?.8:0), cp=s.cp, sd=bg?0:.5; O.dist+=(want-O.dist)*ease(3);
  L.set(s.x,s.y+1.55,s.z); const hx=-fx(s.cy)*Math.cos(cp), hz=-fz(s.cy)*Math.cos(cp); let D=O.dist; const bad=(x,y,z)=>{ if(y<-.05&&z<wallZ(x,y)+.35&&!(z<.6&&inCave(x,y)&&z>CAVE.z0+.1)) return true; if(y<.25&&z<0&&y>-.05) return true; for(const b of s.B) if(b.id!=='rim'&&b.live&&y<b.y+.2&&y>b.bot-.2&&inX(b,x,z,.2)) return true; return onBench(x,z)&&y<landY(x,z)+.25; };
  let ok=0; for(let i=1;i<=14;i++){ const d=D*i/14; if(bad(L.x+hx*d,L.y+Math.sin(cp)*d,L.z+hz*d)) break; ok=d; } const lost=D-ok; P.set(L.x+hx*ok,L.y+Math.sin(cp)*ok,L.z+hz*ok); if(lost>.3){ const u=Math.min(3.2,lost*.62); let y=0; for(let i=1;i<=6;i++){ if(bad(P.x,P.y+u*i/6,P.z)) break; y=u*i/6; } P.y+=y; if(P.distanceTo(L)<1.5&&s.y<-.4&&!inCave(s.x,s.y)) P.z+=1.6; }
  L.x+=fx(s.cy)*1.1; L.z+=fz(s.cy)*1.1; L.y-=bg?.15:.05; if(m==='hoist'||s.st==='done'){ P.set(s.x+7,s.y+2.5+sst(3,6,s.mt)*1.5,s.z+9.5); L.set(s.x-3,s.y+1.6,s.z-3); }
  O.cam.lerp(P,ease(lost>.3?9:m==='air'?6:7.5)); O.look.lerp(L,ease(9)); { const near=O.cam.distanceTo(O.ec.set(s.x,s.y+1.3,s.z))<1.35; O.S.g.visible=!near; if(s.probe) O.echo.visible=!near; } c.position.copy(O.cam); if(s.shake>.01){ c.position.y+=Math.sin(T*63)*.09*s.shake; c.position.x+=Math.cos(T*51)*.07*s.shake; } c.up.set(0,1,0); c.lookAt(O.look); c.updateMatrixWorld(true); K.updateSky();
}

/* ---------- screen overlay ---------- */
function goalPoint(){ const s=S; if(s.probe) return {...HOOK,y:-5.4,n:'Winch hook'}; if(s.x>50||s.armOn) return {...ECHO,y:-18.2,n:'Echo 2'}; if(s.x>26&&!s.power) return s.cell===1?{...RELAY,y:-5.4,n:'Relay'}:{...CELL,y:-8.3,n:'Battery'}; if(s.power&&!s.armOn) return {...DESK,y:-5.6,n:'Winch arm'}; return {...ECHO,y:-18.2,n:'Echo 2'}; }
function hud(){
  const s=S, W=K.W, H=K.H, SA=K.SA, T=K.clock0(), bg=big(); if(G.mode==='results') return;
  if(s.mode==='fade'||s.fadeIn>0){ ctx.fillStyle='rgba(4,3,8,'+clamp((s.mt-.7)*1.6,0,1)+')'; ctx.fillRect(0,0,W,H); } if(s.red>0){ const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.65); g.addColorStop(0,'rgba(255,60,80,0)'); g.addColorStop(1,'rgba(255,60,80,'+.55*s.red+')'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
  if(s.intro<4.2){ const a=clamp(Math.min(s.intro*2,(4.2-s.intro)*2),0,1); txt('Hadley Rille',W/2,H*.2,bg?40:36,'#fbe9d0','center',a,800); txt('The Moon, 26° north. Apollo 15 parked nearby in 1971.',W/2,H*.2+28,bg?15:16,'#fbe9d0','center',a*.85); return; }
  if(s.help){ K.helpHUD(s); return; } if(s.st!=='go') return;
  // oxygen
  const x0=SA.l+16, y0=SA.t+18, w=bg?130:160, f=clamp(s.o2/100,0,1), col=f<.25?'#ff4f6d':f<.45?'#ffc23d':'#35e0c9'; ctx.fillStyle='rgba(8,6,12,.5)'; ctx.fillRect(x0-8,y0-13,w+16,s.probe===1?82:63); ctx.fillStyle='rgba(251,233,208,.18)'; ctx.fillRect(x0,y0+12,w,10); ctx.fillStyle=col; if(f>=.25||T%.7<.45) ctx.fillRect(x0,y0+12,w*f,10); txt('Oxygen '+Math.ceil(s.o2)+'%',x0,y0+5,17,col,'left',1,700); txt(s.clip?'Clipped in':'Not clipped',x0,y0+42,15,s.clip?'#8fd3ff':'rgba(251,233,208,.6)','left',1,600); if(s.probe===1) txt('Echo 2 on board',x0,y0+61,15,'#ffd23d','left',1,600);
  // where to go
  if(!s.jp){ const g=goalPoint(), p=K.proj(g.x,g.y,g.z), d=Math.hypot(g.x-s.x,g.y-s.y,g.z-s.z); if(d>3.5){ const behind=p.z>1; let x=behind?W-p.x:p.x, y=behind?H*.7:p.y; const cx=clamp(x,SA.l+36,W-SA.r-36), cy=clamp(y,SA.t+104,H*.62); ctx.globalAlpha=.9; ctx.strokeStyle='#ffd23d'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(cx,cy-8); ctx.lineTo(cx+8,cy); ctx.lineTo(cx,cy+8); ctx.lineTo(cx-8,cy); ctx.closePath(); ctx.stroke(); ctx.globalAlpha=1; const lx=clamp(cx,SA.l+60,W-SA.r-60); txt(g.n+' '+K.len(d),lx,cy-15,14,'#ffd23d','center',.95,700); } }
  // buttons
  for(const b of btns()){ const j=b.k==='jump', hangs=s.mode==='hang', dim=j&&s.mode!=='walk'&&!hangs, held=j?!!s.jp:s.bt&&s.bt.k===b.k, cl=j?(hangs?'#ff9a3c':'#fbe9d0'):b.c; ctx.globalAlpha=dim?.35:1; ctx.fillStyle=held?'rgba(251,233,208,.35)':'rgba(16,9,14,.62)'; ctx.strokeStyle=cl; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,TAU); ctx.fill(); ctx.stroke(); const t=j?(hangs?'Let go':'Jump'):b.t; const pr=t.split(' '); if(t.length>8&&pr.length>1){ const h=Math.ceil(pr.length/2); txt(pr.slice(0,h).join(' '),b.x,b.y-2,16,cl,'center',ctx.globalAlpha,700); txt(pr.slice(h).join(' '),b.x,b.y+16,16,cl,'center',ctx.globalAlpha,700); } else txt(t,b.x,b.y+6,18,cl,'center',ctx.globalAlpha,700); ctx.globalAlpha=1;
    if(b.k==='arm'&&s.arm>0){ ctx.strokeStyle='#5dff8a'; ctx.lineWidth=6; ctx.beginPath(); ctx.arc(b.x,b.y,b.r+7,-Math.PI/2,-Math.PI/2+TAU*s.arm); ctx.stroke(); }
    if(j&&s.jp&&s.pv){ const k=s.pv.k, c2=k==='good'?'#5dff8a':k==='grab'?'#ffd23d':k==='hurt'?'#ff9a3c':'#ff4f6d', bx=b.x-b.r-26, bh=b.r*2.3, by=b.y+b.r-bh; ctx.fillStyle='rgba(8,6,12,.6)'; ctx.fillRect(bx,by,10,bh); ctx.fillStyle=c2; ctx.fillRect(bx,by+bh*(1-s.jp.p),10,bh*s.jp.p); txt(s.jp.p<.06?'Let go to cancel':k==='good'?'Safe landing':k==='grab'?'You will grab the edge':k==='hurt'?'A hard landing':'Too far to fall',W/2,H*(bg?.7:.8),19,c2,'center',1,700); } }
  { const k=s.sk, x=k?k.x:SA.l+84, y=k?k.y:H-SA.b-(bg?104:84); ctx.fillStyle='rgba(16,9,14,.4)'; ctx.globalAlpha=k?.95:.7; ctx.strokeStyle='#fbe9d0'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(x,y,52,0,TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle='#35e0c9'; let dx=k?k.cx-k.x:0, dy=k?k.cy-k.y:0; const l=Math.hypot(dx,dy); if(l>50){ dx*=50/l; dy*=50/l; } ctx.beginPath(); ctx.arc(x+dx,y+dy,20,0,TAU); ctx.fill(); ctx.globalAlpha=1; if(!k&&s.t<12) txt('Walk',x,y-62,15,'#fbe9d0','center',.8); }
  if(s.msgT>0&&!s.jp){ ctx.font='600 18px '+FONT; const mw=Math.min(W-40,bg?360:430); { const n=Math.ceil(ctx.measureText(s.msg).width/mw+.08), y=bg?H*.2:SA.t+44, wd=Math.min(mw,ctx.measureText(s.msg).width)+24; ctx.fillStyle='rgba(8,6,12,'+.5*clamp(s.msgT*2,0,1)+')'; ctx.fillRect(W/2-wd/2,y-22,wd,n*22+12); } txtWrap(s.msg,W/2,bg?H*.2:SA.t+44,18,'#fbe9d0',mw,'center',clamp(s.msgT*2,0,1)); }
  const h=K.helpAt(); ctx.fillStyle='rgba(16,9,14,.62)'; ctx.strokeStyle='#8fe9ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(h.x,h.y,h.r,0,TAU); ctx.fill(); ctx.stroke(); txt('?',h.x,h.y+6,18,'#8fe9ff','center');
}
/* ---------- how-to card and its icons ---------- */
const HOW={h_climb:{t:'Climbing the gorge',s:'Plan each jump. On the Moon you cannot steer in the air.',r:[['stick','Drag on the left to walk. Drag on the right to look around.'],['hjump','Hold Jump to see your path. Slide up or down for power, sideways to aim. Let go to jump.'],['hgrab','A yellow path means you will grab the edge. Then pull up.'],['hclip','Clip in at blue rings. The line catches you if you fall.'],['hrock','Cracked ledges break. Red rings show where a rock will land.']]}};
const ICONS={
 hjump:(c,x,y,s,T,L,D)=>{ L('#cfc8bc',5,[-.95,.55],[-.4,.55]); L('#cfc8bc',5,[.4,.55],[.95,.55]); for(let i=0;i<7;i++){ const k=i/6; D('#5dff8a',-.6+1.25*k,.42-1.05*Math.sin(Math.PI*k),.07); } const k=T*.5%1; D('#fbe9d0',-.6+1.25*k,.42-1.05*Math.sin(Math.PI*k),.16); },
 hgrab:(c,x,y,s,T,L,D)=>{ L('#cfc8bc',6,[.05,.9],[.05,-.3],[.95,-.3]); const k=Math.max(0,Math.sin(T*1.6))*.5; D('#fbe9d0',-.3+k*.5,-.05-k*1.1,.2); L('#fbe9d0',4,[-.3+k*.5,.15-k*1.1],[-.3+k*.5,.65-k*1.1]); L('#ffd23d',4,[-.2+k*.4,.1-k],[.12,-.34]); },
 hclip:(c,x,y,s,T,L,D)=>{ c.strokeStyle='#4f9bff'; c.lineWidth=5; c.beginPath(); c.arc(x-.5*s,y-.5*s,.3*s,0,TAU); c.stroke(); const w=Math.sin(T*2)*.25; L('#fff',2.5,[-.5,-.22],[.1+w,.3]); D('#fbe9d0',.16+w,.45,.22); },
 hrock:(c,x,y,s,T,L,D)=>{ const k=T*.6%1; c.strokeStyle='#ff4f6d'; c.lineWidth=3; c.beginPath(); c.ellipse(x,y+.65*s,.6*s,.2*s,0,0,TAU); c.stroke(); D('#a9a39a',0,-.75+1.25*k*k,.27); }
};
const info=()=>`<p class="sub" style="font-size:16px">Park on the rim of a real gorge that Apollo 15 visited, then climb down on foot. Read the wall, line up each jump, and bring back the small probe Echo 2. This is a short test level.</p><p class="sub" style="font-size:16px">Oxygen is your timer. Jumping and climbing use more of it, and falls cost the most.</p><button class="btn" data-act="rvhow">How to play</button>`;
const facts=()=>`<div><small>Gravity</small><b>${K.g(GR)}</b></div><div><small>Way down</small><b>${K.len(19)}</b></div><div><small>Oxygen</small><b>${K.clock(100/DIF[K.dif()].o2)}</b></div><div><small>Dangers</small><b>Rocks, weak ledges</b></div>`;
return {start,step,build,update,hud,down,move,up,letAll,stars,goals,resultHTML,info,facts,HOW,ICONS,get s(){ return S; },clear(){ S=null; },
  busy:()=>!!S&&(S.st!=='go'||S.intro<4.2||!!S.help||!!S.jp||S.mode!=='walk'||S.rocks.length>0||S.quake>0),api:{arc,action,under,act,jump,letGo,block}};
};
