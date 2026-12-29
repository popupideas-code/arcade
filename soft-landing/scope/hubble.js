/* Save Hubble. Seen from outside the whole time. S.ph says which part it is:
   'fly' around the telescope to the docking ring, 'latch' the three hooks, 'push' it to a higher orbit without shaking its wings, 'end'.
   Metres and seconds. The ship is moved in its own frame: toward the telescope, right and up, so pushing the stick sideways swings around it. */
window.Hubble = done => {
'use strict';
const {T,V,Y,cam,hubble,ship,NOSE,flex} = S3, {TAU,clamp,lerp,sst,$} = X;
/* tol: how far off centre, in metres. rol: how far off in degrees. vc: fastest touch, m/s. hurt: how much a mistake shakes the telescope */
const D={easy:{tol:.55,rol:16,vc:.5,hurt:.6,gap:1.35,k:.85},normal:{tol:.36,rol:9,vc:.34,hurt:1,gap:1,k:1},hard:{tol:.24,rol:6,vc:.24,hurt:1.45,gap:.72,k:1.12}}[X.level];
const RING=7.05, LOW=470, HIGH=600, W=TAU/2.7;      // the wings swing once in 2.7 s here
const S={ph:'fly',t:0,pt:0,p:V(-15,7,-19),vr:0,vx:0,vy:0,roll:.9,strain:0,hit:0,say:'',st:0,shake:0,spin:0,q:0,qv:0,th:0,want:0,alt:LOW,fuel:100,trace:[],peak:0,near:0,help:1,over:false,fwd:false,back:false,rl:0,time:0,cut:null,cuts:[LOW+42,LOW+88],tips:{}};
let hud, stick, G={}, view=V(-26,13,-34), look=V(), first=true;
const A=V(0,0,1), RP=V(), d=V(), right=V(), up=V(), tmp=V(), tq=new T.Quaternion(), BASE=new T.Quaternion().setFromUnitVectors(V(0,-1,0),V(0,0,1));
S3.webb.visible=false; hubble.visible=ship.visible=true; S3.setAlt(LOW); S3.burn(0); flex.value=0; ship.scale.setScalar(1);
const say=(s,t=3.4) => { S.say=s; S.st=t; }, tip=(k,s,t) => { if(!S.tips[k]){ S.tips[k]=1; say(s,t); } };
const jolt=(n,why) => { S.strain=Math.min(100,S.strain+n*D.hurt); S.shake=Math.min(1,S.shake+n/22); if(why) say(why); if(S.strain>=100&&!S.over) lose(); };
/* the telescope turns slowly about its long axis and nods a little: it has no hand on the wheel until we hold it */
function pose(){ const calm=S.ph==='fly'?1:Math.max(0,1-S.pt/6), w=.055*calm; S.spin+=(S.ph==='fly'?.021:.021*calm)*S.dt; A.set(Math.sin(S.time*.13)*w,Math.sin(S.time*.09+1)*w,1).normalize(); tq.setFromUnitVectors(V(0,0,1),A); hubble.quaternion.copy(tq).multiply(BASE).multiply(new T.Quaternion().setFromAxisAngle(V(0,-1,0),S.spin)); RP.copy(A).multiplyScalar(RING); }
const rollErr=() => { let e=(S.roll-S.spin)%(TAU/3); if(e>TAU/6) e-=TAU/3; if(e<-TAU/6) e+=TAU/3; return e; };
function frame(){ const n=tmp.copy(S.p).addScaledVector(A,-S.p.dot(A)), ax=S.p.dot(A)-RING, lat=n.length(); S.ax=ax-NOSE; S.lat=lat; const cone=ax>0?sst(1.1,.35,lat/(ax+3)):0; S.near=cone*sst(17,9,ax);
  d.copy(RP).multiplyScalar(cone).sub(S.p).normalize(); d.lerp(tmp.copy(A).negate(),S.near).normalize(); right.crossVectors(d,Y).normalize(); up.crossVectors(right,d).normalize(); S.dist=S.p.length(); }
const aimQ=new T.Quaternion(), mm=new T.Matrix4();
function setShip(dt){ mm.makeBasis(tmp.copy(right).negate(),up,d); aimQ.setFromRotationMatrix(mm).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),-S.roll)); if(first) ship.quaternion.copy(aimQ); else ship.quaternion.slerp(aimQ,1-Math.exp(-dt*7)); ship.position.copy(S.p); }
function camera(dt){ const o=V(); let f=S3.fov(), tall=X.W<X.H;
  if(S.ph==='fly'){ const n=S.near, b=lerp(tall?14.5:12.5,tall?11.5:9.5,n); o.copy(S.p).addScaledVector(d,-b*lerp(1,.52,n)).addScaledVector(up,lerp(4.6,3.9,n)).addScaledVector(right,lerp(-1.2,tall?-6.4:-8,n)); tmp.copy(S.p).lerp(RP,lerp(.35,.5,n)).multiplyScalar(lerp(.92,1,n)); if(n<.5) tmp.addScaledVector(up,-1.2); }
  else if(S.ph==='latch'){ const a=Math.PI-.5-S.pt*.05; o.copy(RP).addScaledVector(A,1.5).add(V(Math.cos(a)*(tall?9:7),2.6,Math.sin(a)*4)); tmp.copy(RP).addScaledVector(V(0,1,0),tall?-1.4:0).addScaledVector(A,.6); }
  else { const a=Math.PI-.25-S.pt*.03-(S.ph==='end'?.5:0), r=(tall?31:20)+(S.ph==='end'?S.et*1.6:0); o.set(Math.cos(a)*r,5.5+2*Math.sin(S.pt*.1),2+Math.sin(a)*r*.75); tmp.set(0,tall?(S.ph==='end'?-9:-3):0,4.4); f+=S.th*4; }
  const k=first?1:1-Math.exp(-dt*(S.ph==='fly'?2.6:1.7)); view.lerp(o,k); look.lerp(tmp,first?1:1-Math.exp(-dt*3.4)); first=false; cam.position.copy(view); if(S.shake>0){ const q=S.shake*.16; cam.position.x+=(Math.random()-.5)*q; cam.position.y+=(Math.random()-.5)*q; } cam.up.copy(Y); cam.lookAt(look); cam.fov=lerp(cam.fov,f,first?1:.08); }
/* does the ship touch the telescope? Works in the telescope's own axes: y is its length, the wings reach out along x */
const iq=new T.Quaternion();
function touch(){ iq.copy(hubble.quaternion).invert(); const l=tmp.copy(S.p).applyQuaternion(iq), r=Math.hypot(l.x,l.z), m=1.75, R=l.y<1?2.15:1.6; if(Math.abs(l.y)<6.6+1.2&&r<R+m) return [l.x/r,0,l.z/r,'Too close. You bumped Hubble']; const ax=Math.abs(l.x); if(ax>2&&ax<5.8+m*.8&&Math.abs(l.z)<6.3+m*.8&&Math.abs(l.y+.6)<m*.9) return [0,Math.sign(l.y+.6)||1,0,'You hit a solar wing. Go around them']; return null; }
const v0=V(), q1=V();
function jets(ax,ay,az,dt){ if(Math.random()>dt*42) return; const put=(dir,sgn) => { q1.copy(S.p).addScaledVector(dir,-sgn*1.6).addScaledVector(d,(Math.random()-.5)*.8); v0.copy(dir).multiplyScalar(-sgn*6); S3.puff(q1,v0,.42,.45); }; if(Math.abs(ax)>.15) put(right,Math.sign(ax)); if(Math.abs(ay)>.15) put(up,Math.sign(ay));
  if(az>.1){ S3.puff(q1.copy(S.p).addScaledVector(d,-2.6),v0.copy(d).multiplyScalar(-7),.5,.5); } if(az<-.1) for(const s of [-1,1]){ q1.copy(S.p).addScaledVector(right,s*1.5).addScaledVector(d,.6); v0.copy(d).multiplyScalar(9).addScaledVector(right,s*1.2); S3.puff(q1,v0,.55,.75); } }
function fly(dt){
  const K=X.keys, ix=clamp(stick.x+(K.d||K.arrowright?1:0)-(K.a||K.arrowleft?1:0),-1,1), iy=clamp(stick.y+(K.w||K.arrowup?1:0)-(K.s||K.arrowdown?1:0),-1,1), fw=S.fwd||K[' '], bk=S.back||K.shift, rl=S.rl+(K.e?1:0)-(K.q?1:0);
  const gap=S.near>.3?Math.max(.4,S.ax):Math.max(2,S.dist-7), vm=clamp(gap*.16,.28,3.2), ac=clamp(gap*.12,.35,2.4), wx=ix*vm, wy=iy*vm*.85, ax=clamp((wx-S.vx)*2.6,-ac,ac), ay=clamp((wy-S.vy)*2.6,-ac,ac); let az=0; const cap=clamp(gap*.16,D.vc*.8,2.8);
  if(fw&&S.vr<cap) az=ac*.8; else if(bk) az=S.vr>-1?-ac*.9:0; else if(X.level==='easy'&&S.vr>cap) az=-ac*.7;
  S.vx+=ax*dt; S.vy+=ay*dt; S.vr+=az*dt; S.cap=cap;
  // stay out of the poles, where up and down would flip
  const el=S.p.y/Math.max(1,S.dist); if(el>.86&&S.vy>0||el<-.8&&S.vy<0) S.vy*=1-Math.min(1,dt*8);
  S.p.addScaledVector(d,S.vr*dt).addScaledVector(right,S.vx*dt).addScaledVector(up,S.vy*dt);
  if(S.near>.4) S.roll+=.021*dt; S.roll-=rl*.55*dt; if(rl) S.rolled=1;
  jets(ax/ac,ay/ac,az/ac,dt); X.hiss(Math.min(.22,(Math.abs(ax)+Math.abs(ay))/ac*.06+(az?.14:0)),az<0?900:600);
  // braking jets fire forward, straight at the telescope
  if(az<-.1&&S.ax<11&&S.near>.3){ const n=dt*8*sst(11,1,S.ax); S.strain=Math.min(100,S.strain+n*D.hurt); S.qv+=n*.5; S.blast=1; tip('blast','Your brakes blow gas at Hubble. Slow down earlier, then coast',4.5); if(S.strain>=100) lose(); } else S.blast=0;
  if(S.dist>60){ S.p.multiplyScalar(60/S.dist); S.vr=Math.max(S.vr,0); tip('far','That is far enough. Hubble is this way'); }
  const h=touch(); if(h&&S.hit<=0){ S.hit=1; const v=Math.hypot(S.vx,S.vy,S.vr); q1.set(h[0],h[1],h[2]).applyQuaternion(hubble.quaternion); S.p.addScaledVector(q1,.5); S.vx=q1.dot(right)*.9; S.vy=q1.dot(up)*.9; S.vr=q1.dot(d)*.9; X.bad(); jolt(16+v*14,h[3]); } if(S.hit>0) S.hit-=dt;
  // the guide petals meet
  if(S.ax<.16&&S.near>.3&&S.lat<2.6){ const re=Math.abs(rollErr())*57.3, sl=Math.hypot(S.vx,S.vy), why=S.lat>D.tol?'Off centre. Watch the round scope':re>D.rol?'The latches do not line up. Turn the ship':S.vr>D.vc?'Too fast. Touch it slower than '+D.vc+' m/s':sl>D.vc?'Drifting sideways. Let go of the stick first':'';
    if(!why){ S.vel=S.vr; S.ph='latch'; S.pt=0; X.clunk(); say('Contact. Now close the latches',3); latchUI(); return; } const v=S.vr; S.p.addScaledVector(A,.25); S.vr=-.55; S.vx*=.2; S.vy*=.2; X.bad(); jolt(9+Math.max(0,v-D.vc)*30,why); }
  if(S.near>.5) tip('spin','Hubble spins slowly. Turn the ship until the gold marks line up',4.5); else if(S.t>1&&S.help) { S.help=0; say('Hubble’s docking ring is at the back. Fly around to it',4.5); }
}
/* ---------- three latches, on a dial ---------- */
const Lx={n:0,a:-Math.PI/2,v:1.7,arcs:[],miss:0,flash:0};
function newArc(){ const w=[.62,.5,.4][Lx.n]*D.gap; Lx.arc=[Lx.a+Math.sign(Lx.v)*(2.2+Math.random()*2),w]; }
function tapLatch(){ if(S.ph!=='latch'||S.pt<.7||Lx.n>2) return; let e=(Lx.a-Lx.arc[0])%TAU; if(e>Math.PI) e-=TAU; if(e<-Math.PI) e+=TAU; if(Math.abs(e)<Lx.arc[1]){ Lx.arcs.push(Lx.n*TAU/3); Lx.n++; Lx.flash=1; X.clunk(); X.tone(440*(1+Lx.n*.25),.25,'sine',.08); Lx.v=-Math.sign(Lx.v)*(1.7+Lx.n*.75); if(Lx.n>2){ S.locked=0; X.chime(); say('Locked on. Hubble is ours to push',3); } else newArc(); } else { Lx.miss++; S.qv+=.8; X.bad(); jolt(7,'Missed. Tap inside the green'); } }
function drawLatch(){ const c=G.dial; if(!c) return; const [g,w,h]=X.cv(c), x=w/2, y=h/2, r=w*.38; g.clearRect(0,0,w,h); g.lineWidth=16; g.strokeStyle='rgba(7,9,18,.72)'; g.beginPath(); g.arc(x,y,r,0,TAU); g.stroke(); g.lineWidth=2; g.strokeStyle='rgba(251,233,208,.4)'; for(const q of [r-9,r+9]){ g.beginPath(); g.arc(x,y,q,0,TAU); g.stroke(); }
  if(Lx.n<3){ g.lineWidth=16; g.strokeStyle='#5dff8a'; g.beginPath(); g.arc(x,y,r,Lx.arc[0]-Lx.arc[1],Lx.arc[0]+Lx.arc[1]); g.stroke(); g.lineWidth=6; g.strokeStyle='#fff'; g.beginPath(); g.moveTo(x+Math.cos(Lx.a)*(r-17),y+Math.sin(Lx.a)*(r-17)); g.lineTo(x+Math.cos(Lx.a)*(r+17),y+Math.sin(Lx.a)*(r+17)); g.stroke(); }
  for(let i=0;i<3;i++){ const a=i*TAU/3-Math.PI/2, on=i<Lx.n; g.save(); g.translate(x+Math.cos(a)*r*.46,y+Math.sin(a)*r*.46); g.rotate(a+Math.PI/2); g.fillStyle=on?'#ffd23d':'rgba(251,233,208,.25)'; g.beginPath(); const s=on?0:9; g.moveTo(-15,-14-s); g.lineTo(15,-14-s); g.lineTo(8,14-s); g.lineTo(-8,14-s); g.fill(); g.restore(); } }
function latchUI(){ hud=X.show('hud',`<div class="msg"></div><div class="gauges"></div><div class="latch"><canvas></canvas><button class="go">Latch</button></div><div class="goal">Tap when the white hand is in the green</div>`); G={dial:$('canvas',hud)}; $('.latch button',hud).addEventListener('pointerdown', e => { e.preventDefault(); X.wake(); tapLatch(); }); newArc(); }
function latch(dt){ const k=1-Math.exp(-dt*3); S.p.lerp(tmp.copy(A).multiplyScalar(RING+NOSE-.12*Lx.n),k); S.near=1; S.roll-=rollErr()*k; d.copy(A).negate(); right.crossVectors(d,Y).normalize(); up.crossVectors(right,d); if(S.pt>.7&&Lx.n<3) Lx.a+=Lx.v*dt; Lx.flash=Math.max(0,Lx.flash-dt*2); if(Lx.n>2&&(S.locked+=dt)>2.2){ S.ph='push'; S.pt=0; pushUI(); } }
/* ---------- the push ---------- */
function pushUI(){ hud=X.show('hud',`<div class="msg"></div><div class="gauges"></div><canvas class="trace"></canvas><div id="lever" role="slider" aria-label="Engine power" tabindex="0"><span>Power</span><b></b></div><div class="goal">Raise Hubble to 600 km. Keep the wings calm</div>`); G={trace:$('.trace',hud),lever:$('#lever',hud)};
  let id=null; const el=G.lever, mv=e => { if(e.pointerId!==id) return; const r=el.getBoundingClientRect(); S.want=clamp(1-(e.clientY-r.top-14)/(r.height-28),0,1); }; el.addEventListener('pointerdown', e => { e.preventDefault(); X.wake(); id=e.pointerId; try{ el.setPointerCapture(id); }catch(_){} mv(e); }); el.addEventListener('pointermove',mv); for(const n of ['pointerup','pointercancel']) el.addEventListener(n,e => { if(e.pointerId===id) id=null; });
  say('Slide the power up in steps. Every change makes the wings swing',5); }
function push(dt){
  const K=X.keys; if(K.arrowup||K.w) S.want=clamp(S.want+dt*.8,0,1); if(K.arrowdown||K.s) S.want=clamp(S.want-dt*.8,0,1);
  let w=S.want; if(S.cuts.length&&S.alt>S.cuts[0]-9&&!S.cut) { S.cut={t:4.2}; S.cuts.shift(); say('Tank change. The engine stops in 4 seconds, so ease the power down',4); X.tone(880,.12,'square',.05); }
  if(S.cut){ S.cut.t-=dt; const t=S.cut.t; if(t>0&&Math.ceil(t)!==S.cut.c){ S.cut.c=Math.ceil(t); if(S.cut.c<4) X.tone(660,.07,'square',.04); } if(t<0){ w=0; if(t<-2.4){ S.cut=null; say('New tank. Bring the power up again',2.6); } } }
  if(S.fuel<=0) w=0; if(S.alt>=HIGH) w=0;
  S.th+=clamp(w-S.th,-dt*5,dt*5); const f=S.th*.6*D.k; S.qv+=(-W*W*(S.q-f)-.32*S.qv)*dt; S.q+=S.qv*dt; const a=Math.abs(S.q); S.peak=Math.max(S.peak,a);
  if(a>.86) { S.strain=Math.min(100,S.strain+dt*(20+130*(a-.86))*D.hurt); S.shake=Math.max(S.shake,.25); tip('sw','The wings are bending too far. Change the power gently',4); if(Math.random()<dt*8) X.tone(90,.12,'sawtooth',.05); if(S.strain>=100) lose(); }
  S.alt+=S.th*3.7*dt; S.fuel=Math.max(0,S.fuel-(.45+1.15*S.th)*dt*(S.th>.01||S.pt>6?1:0)); S3.setAlt(S.alt); S3.burn(S.th); X.hiss(S.th*.42,220+S.th*700);
  if(S.pt>8&&S.th>.05&&S.th<.95) tip('trick','Trick: push halfway, wait for one swing, then push the rest',5);
  if((S.trT=(S.trT||0)+dt)>.04){ S.trT=0; S.trace.push(S.q); if(S.trace.length>130) S.trace.shift(); }
  if(S.fuel<=0&&S.th<.02&&S.alt<HIGH&&!S.over) lose('Out of fuel at '+Math.round(S.alt)+' km. More power for less time uses less fuel.');
  if(S.alt>=HIGH&&S.th<.02&&Math.abs(S.qv)<.25&&Math.abs(S.q)<.12) win(); else if(S.alt>=HIGH) tip('up','You are at 600 km. Let the wings settle',4);
  // the ship and the telescope lean on each other
  S.p.copy(A).multiplyScalar(RING+NOSE-.36); d.copy(A).negate(); right.crossVectors(d,Y).normalize(); up.crossVectors(right,d); S.near=1;
}
function drawTrace(){ const [g,w,h]=X.cv(G.trace), y=v=>h*.54-v*h*.36; g.clearRect(0,0,w,h); g.fillStyle='rgba(255,111,125,.34)'; g.fillRect(0,0,w,y(.86)); g.fillRect(0,y(-.86),w,h); g.strokeStyle='rgba(251,233,208,.3)'; g.lineWidth=1; g.beginPath(); g.moveTo(0,y(0)); g.lineTo(w,y(0)); g.stroke(); g.strokeStyle=Math.abs(S.q)>.86?'#ff6f7d':'#5dff8a'; g.lineWidth=3; g.lineJoin='round'; g.beginPath(); S.trace.forEach((v,i) => { const x=(w-14)*i/129; i?g.lineTo(x,y(v)):g.moveTo(x,y(v)); }); g.stroke(); const n=S.trace.length-1; if(n>0){ g.fillStyle='#fff'; g.beginPath(); g.arc((w-14)*n/129,y(S.trace[n]),5,0,TAU); g.fill(); } g.font='700 15px '+getComputedStyle(document.body).fontFamily; g.fillStyle='#fbe9d0'; g.fillText('Wing bend',10,h-10); g.fillStyle='#ff9aa4'; g.fillText('Too far',10,17); }
/* ---------- results ---------- */
function win(){ if(S.over) return; S.over=true; S.ph='end'; S.et=0; X.hiss(0); X.chime(); const n=1+(S.strain<=35?1:0)+(S.strain<=35&&S.fuel>=30?1:0); X.best('hubble',n); const e=hud; if(e) e.remove(); setTimeout(() => { if(X.part!==P) return;
    X.show('sheet pad fade',`<h2>Hubble is safe</h2><p style="font-size:34px;color:var(--gold);line-height:1">${X.stars(n)}</p><p>You touched it at ${S.vel.toFixed(2)} m/s and carried it up to 600 km. Strain ${Math.round(S.strain)}%, fuel left ${Math.round(S.fuel)}%.</p><p class="dim">${n<3?'For three stars, keep the strain to 35% or less with 30% of the fuel left. ':''}The real Hubble has no engine. It has slipped from about 583 km in 2002 to about 470 km, and NASA is asking companies for ideas to lift it again.</p><div class="row"><button data-a="again">Fly again</button><button class="go" data-a="pics">Use the telescope</button></div>`,{again:()=>X.go(Hubble(done)),pics:()=>done('pics')}); },2600); }
function lose(why){ if(S.over) return; S.over=true; S.lost=true; S.back2=S.ph; X.hiss(0); X.bad(); S.want=0; setTimeout(() => { if(X.part!==P) return; X.show('sheet pad shade',`<h2>Hubble needs a rest</h2><p>${why||'It shook too much, so the crew backed away before anything broke.'}</p><p class="dim">${S.back2==='push'?'Power up in small steps. Wait for a swing to finish before the next one.':'Come in slowly from far away, so you hardly need the brakes near the telescope.'}</p><div class="row"><button data-a="menu">All missions</button><button class="go" data-a="again">${S.back2==='push'?'Try the push again':'Try again'}</button></div>`,{menu:()=>done('menu'),again:()=>{ const p=Hubble(done); X.go(p); if(S.back2==='push') p.jump('push',S.vel); }}); },900); }
function gauges(){ const e=$('.gauges',hud); if(!e||S.lost) return; const c=S.strain>65?'var(--red)':S.strain>35?'var(--amber)':'var(--ink)'; let h=`<div style="color:${c}">Strain ${Math.round(S.strain)}%<i style="--v:${S.strain}%"></i></div>`;
  if(S.ph==='fly'){ const sp=Math.abs(S.vr), hot=S.vr>S.cap*1.15; h+=`<div>Distance ${Math.max(0,S.near>.3?S.ax:S.dist-6).toFixed(S.near>.3?1:0)} m</div><div style="color:${hot?'var(--red)':'var(--green)'}">${S.vr>=-.02?'Closing':'Backing off'} ${sp.toFixed(2)} m/s</div>`; }
  if(S.ph==='push') h+=`<div style="color:${S.fuel<20?'var(--red)':'var(--amber)'}">Fuel ${Math.ceil(S.fuel)}%<i style="--v:${S.fuel}%"></i></div><div style="color:var(--teal)">Height ${Math.round(S.alt)} km<i style="--v:${(S.alt-LOW)/(HIGH-LOW)*100}%"></i></div>`; if(e.innerHTML!==h) e.innerHTML=h; }
/* the round scope: the ring as the ship's nose sees it. Both sets of gold marks have to meet */
function scope(){ const c=G.scope, [g,w]=X.cv(c), r=w/2-3, x=w/2, y=w/2; g.clearRect(0,0,w,200); if(S.near<.12){ c.style.opacity=0; return; } c.style.opacity=Math.min(1,S.near*2); g.fillStyle='rgba(4,14,20,.86)'; g.beginPath(); g.arc(x,y,r,0,TAU); g.fill(); g.strokeStyle='rgba(143,211,255,.5)'; g.lineWidth=2; g.stroke(); g.save(); g.beginPath(); g.arc(x,y,r-1,0,TAU); g.clip();
  const z=r/clamp(S.lat*1.25,1.6,9), q=tmp.copy(RP).sub(S.p), ox=q.dot(right)*z, oy=-q.dot(up)*z, ok=S.lat<D.tol, re=rollErr(), rk=Math.abs(re)*57.3<D.rol, ring=(X0,Y0,R,rot,col,lw) => { g.strokeStyle=col; g.lineWidth=lw; g.beginPath(); g.arc(X0,Y0,R,0,TAU); g.stroke(); g.lineWidth=lw+4; for(let i=0;i<3;i++){ const a=rot+i*TAU/3-Math.PI/2; g.beginPath(); g.moveTo(X0+Math.cos(a)*(R-5),Y0+Math.sin(a)*(R-5)); g.lineTo(X0+Math.cos(a)*(R+6),Y0+Math.sin(a)*(R+6)); g.stroke(); } };
  ring(x+ox,y+oy,z*.93,0,ok&&rk?'#5dff8a':'#ffd23d',4); ring(x,y,z*.72,-re,ok&&rk?'#5dff8a':'#fff',2.5); g.restore(); g.font='700 16px '+getComputedStyle(document.body).fontFamily; g.textAlign='center'; g.fillStyle=ok&&rk?'#5dff8a':'#ffd98a'; g.fillText(!ok?'Slide to the ring':!rk?'Turn the ship':'Lined up',x,w+16); }
function marks(){ const m=G.point; if(S.near>.75){ m.hidden=true; return; } m.hidden=false; const p=S3.proj(RP), hid=S.p.dot(A)<RING+1; let x=p.b?X.W-p.x:p.x, y=p.b?X.H*.5:p.y; x=clamp(x,58,X.W-58); y=clamp(y,150,X.H*.66); m.style.transform=`translate(${x}px,${y}px) translate(-50%,-12px)`; m.lastChild.textContent=hid?'Docking ring, behind':'Docking ring'; }
function flyUI(){ hud=X.show('hud',`<div class="point"><span></span></div><div class="msg"></div><div class="gauges"></div><button class="quit" data-a="menu">Leave</button><canvas class="scope"></canvas><div id="stick"><span></span></div><div class="btns"><div class="two"><button id="rl" aria-label="Turn left">↺</button><button id="rr" aria-label="Turn right">↻</button></div><button id="cl">Closer</button><button id="bk">Brake</button></div><div class="goal"></div>`,{menu:()=>done('menu')});
  stick=X.stick($('#stick',hud)); X.hold($('#cl',hud),v=>S.fwd=v); X.hold($('#bk',hud),v=>S.back=v); X.hold($('#rl',hud),v=>S.rl=v?-1:0); X.hold($('#rr',hud),v=>S.rl=v?1:0); G={scope:$('.scope',hud),point:$('.point',hud),two:$('.two',hud),goal:$('.goal',hud)}; }
const P={ name:'hubble', S,
  step(dt){ S.dt=S.lost&&S.ph==='fly'?dt*.4:dt; S.time+=dt; S.t+=dt; S.pt+=dt; if(S.et!=null) S.et+=dt; S.shake=Math.max(0,S.shake-dt*1.6); pose();
    if(S.ph==='fly'){ frame(); if(!S.lost) fly(dt); else { S.vr=-.8; S.p.addScaledVector(d,S.vr*dt); } if(S.ph==='fly'){ S.qv+=(-W*W*S.q-.5*S.qv)*dt; S.q+=S.qv*dt; } }
    else if(S.ph==='latch') latch(dt); else if(S.ph==='push'){ if(!S.lost) push(dt); else { S.th=Math.max(0,S.th-dt*2); S3.burn(S.th); S.qv+=(-W*W*S.q-.6*S.qv)*dt; S.q+=S.qv*dt; } } else { S.qv+=(-W*W*S.q-.5*S.qv)*dt; S.q+=S.qv*dt; S3.burn(0); }
    if(S.ph!=='push') S.q=clamp(S.q,-1.2,1.2); flex.value=-S.q; setShip(dt); if(S.st>0) S.st-=dt; S3.stepFx(dt);
    S3.hoops.forEach((h,i) => { h.visible=S.ph==='fly'&&!S.lost; h.position.copy(A).multiplyScalar(RING+3+i*4.2); h.quaternion.setFromUnitVectors(V(0,0,1),A); h.material.opacity=(.22+.3*Math.max(0,Math.sin(S.time*3+i*.9)))*(S.p.dot(A)>RING+3+i*4.2-1?1:.55); }); },
  draw(){ camera(S.dt||.016); S3.draw(); if(!hud||!hud.isConnected) return; gauges(); const m=$('.msg',hud); if(m){ const s=S.st>0?S.say:''; if(m.textContent!==s) m.innerHTML=s?'<span>'+s+'</span>':''; m.style.top=X.W<X.H?'calc(var(--t) + '+(S.ph==='fly'&&S.near>.35?236:134)+'px)':''; }
    if(S.ph==='fly'&&!S.lost){ scope(); marks(); G.two.style.visibility=S.near>.35?'visible':'hidden'; const t=S.near>.5?S.ax<1.6?'Let it drift in slower than '+D.vc+' m/s':'Line up the gold marks, then ease in':S.p.dot(A)>RING+2?'Fly into the green rings':'Fly around to the docking ring'; if(G.goal.textContent!==t) G.goal.textContent=t; } if(S.ph==='latch') drawLatch(); if(S.ph==='push'){ drawTrace(); G.lever.style.setProperty('--v',S.want*100+'%'); } },
  end(){ S3.burn(0); flex.value=0; S3.hoops.forEach(h=>h.visible=false); },
  jump(ph,vel){ S.vel=vel||.2; S.ph=ph; S.pt=0; first=true; S.help=0; S.dt=.016; pose(); S.p.copy(A).multiplyScalar(RING+NOSE+(ph==='fly'?14:-.36)); if(ph==='push'){ Lx.n=3; S.roll=S.spin; pushUI(); } if(ph==='latch') latchUI(); }, api:{Lx,rollErr,tapLatch,win,A,RP,D} };
S.dt=.016; pose(); frame(); flyUI(); return P;
};
