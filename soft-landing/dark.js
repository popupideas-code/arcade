/* The Dark Ocean: Pike, the sub built for other worlds, goes to Enceladus, a moon of Saturn. Second mission of the second career.
   index.html loads this file after dive.js and hands it the same helpers, as K, and the parts of the dive it shares, as Q (see "kit" at the end of dive.js).
   It answers the same calls as climb.js and dive.js. One mission in four parts, S.ph: 'land' beside the jets, 'crack' on the cable, 'sea', and 'off', the short flight at the end.
   Each part has its own scene. A failed dive starts again at the part it failed in (AGAIN).
   Units are metres. In the sea y = 0 is where the crack opens into the water, and the cable hangs at 0, 0.
   What is real and what is made up: tools/dive/SOURCES.md. */
window.SLDark = (K, Q) => {
'use strict';
if(!Q) return null;
const {THREE, G, ctx, GL, cfg, clamp, lerp, TAU, mulberry, txt, txtWrap, tone, buzz} = K, {U,V3,hyp,sst,wrap,mat,pt,join,loft,Sph,Cyl,Cone,Box,bar,herd,put,vn,fbm,seg,ice,bed,inside,push,puff,sound,round} = Q;
const big=()=>K.H>K.W, low=()=>cfg.gfx==='low', GRAV=.113;
let S=null, AGAIN=null;
const DIF={easy:{use:.7,hurt:.6,hit:1.4},realistic:{use:1,hurt:1,hit:1},hard:{use:1.3,hurt:1.5,hit:.75}};

/* ---------- the ground: a cracked plain of ice, with jets along the crack ---------- */
const PAD={x:-15,z:0}, FOOT=3.35, REACH=34, JETS=[{z:-27,o:0,p:10},{z:9,o:4.6,p:11.5},{z:36,o:7.8,p:10}], BLOW=3.4, WARN=1.7;
const cx0=z=>Math.sin(z*.05)*2.2+(vn(z*.16,3)-.5)*2.6, cw=z=>2.7+vn(z*.12,9)*1.6;
function ground(x,z){
  const d=Math.abs(x-cx0(z)), w=cw(z), far=hyp(x-PAD.x,z-PAD.z); let y=(fbm(x*.03+7,z*.03)-.5)*9*sst(14,46,far)+(fbm(x*.16,z*.16+4)-.5)*1.1*sst(5,14,far); y+=2.3*Math.exp(-(((d-w-3)/3.2)**2));
  for(const [a,b,c,e] of [[-120,-60,-30,-150],[46,60,90,-120],[-90,80,-52,-8]]){ const [q]=seg(x,z,a,b,c,e); y-=3.4*Math.exp(-((q/2.2)**2)); y+=1.6*Math.exp(-(((q-5)/3)**2)); }
  if(d<w) y=lerp(y,-46,sst(w,w*.55,d)); return y-(x*x+z*z)/2600;
}
/* how hard jet j blows now: 0 to 1, and below 0 while it hisses first */
function jet(j,t){ const q=JETS[j], u=(t+q.o)%q.p; return u<WARN?-u/WARN:u<WARN+BLOW?sst(0,.35,u-WARN)*sst(BLOW,BLOW-.7,u-WARN):0; }

/* ---------- the crack: how far to the side its middle is, and half its width, at height y ---------- */
const DEEP=-132, mid=y=>{ const a=sst(-8,-26,y); return a*(Math.sin(y*.062)*3.1+Math.sin(y*.143+1)*1.1); }, half=y=>lerp(4.6,3.3,sst(0,-30,y))-1.15*Math.max(0,Math.sin(y*.105+.6))**3+(y<DEEP+12?1.6*sst(DEEP+12,DEEP,y):0);

/* ---------- the sea: its own ceiling and floor, on the same grid as the dive ---------- */
const VENTS=[{x:-10,z:-97,r:1.9,h:15},{x:27,z:-84,r:1.4,h:9},{x:-41,z:-82,r:1.5,h:11}], GAP={x:19,z:-41}, DEAD=[];
let MAP=null;
function seaMap(){
  const g=Q.grid; if(!MAP){ const n=g.NU*g.NV, c=new Float32Array(n), f=new Float32Array(n), r=mulberry(61);
    for(let v=0;v<g.NV;v++) for(let u=0;u<g.NU;u++){ const x=g.X0+u*g.C, z=g.Z0+v*g.C, a=fbm(x*.05+20,z*.05+3), m=fbm(x*.31+2,z*.31), k=v*g.NU+u; let C=-1.6-5.5*a-1.1*m, F=-29-17*sst(12,-72,z)-6*fbm(x*.04+30,z*.04)-1.5*m;
      C=lerp(C,-2.6,sst(12,5,hyp(x,z)));
      // two walls of rock with a gap between them: the way to the vents
      for(const [ax,az,bx,bz] of [[-90,-26,7,-44],[31,-45,90,-30]]){ const [d]=seg(x,z,ax,az,bx,bz), q=d+(m-.5)*4; F=Math.max(F,-7-7*vn(x*.13,z*.13+8)-2.6*Math.max(0,q-2.5)*(1+.5*m)); }
      // smaller spurs, and a mound under each vent
      for(const [ax,az,bx,bz,h] of [[-34,14,-14,-10,13],[36,18,52,-8,15],[6,-64,20,-70,9],[-28,-108,-24,-92,10]]){ const [d]=seg(x,z,ax,az,bx,bz); F+=h*Math.exp(-(((d+(m-.5)*3)/4.2)**2)); }
      for(const q of VENTS) F+=3.2*Math.exp(-((x-q.x)**2+(z-q.z)**2)/60);
      const e=sst(12,0,Math.min(x-g.X0,-g.X0-x,g.Z0+(g.NV-1)*g.C-z,z-g.Z0)+(m-.5)*6); C=lerp(C,-24,e); F=lerp(F,-16,e); c[k]=C; f[k]=F; }
    MAP=[c,f]; Q.use(c,f); for(const q of VENTS){ q.y=bed(q.x,q.z)-.5; q.top=q.y+q.h; } for(let i=0;i<60&&DEAD.length<13;i++){ const q=VENTS[i%3], a=r()*TAU, d=6+r()*14, x=q.x+Math.cos(a)*d, z=q.z+Math.sin(a)*d; if(z<-118||Math.abs(x)>66||VENTS.concat(DEAD).some(o=>hyp(o.x-x,o.z-z)<4.8)) continue; const h=4+r()*8, y=bed(x,z)-.5; DEAD.push({x,z,r:.8+r()*.8,h,y,top:y+h}); } }
  Q.use(MAP[0],MAP[1]);
}
/* water temperature. Hot only inside a plume, and a little warm for a long way around */
function heatAt(x,y,z){ let t=.02, hot=0; for(const q of VENTS){ const d=hyp(x-q.x,(y-q.top)*.8,z-q.z); t+=2.6*Math.exp(-d/13)+.5*Math.exp(-d/34); const up=y-q.top; if(up>-.6){ const w=1.1+up*.17; hot=Math.max(hot,88*Math.exp(-((hyp(x-q.x,z-q.z)/w)**2)*1.2)*Math.exp(-Math.max(0,up)/8)); } } return Math.max(t,hot); }
const near=()=>{ let b=VENTS[0], m=1e9; for(const q of VENTS){ const d=hyp(S.x-q.x,S.z-q.z); if(d<m){ m=d; b=q; } } return [b,m]; };

/* ---------- a mission ---------- */
const base=ph=>({ph,t0:0,pt:0,fade:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,a:Math.PI,p:0,ta:Math.PI,tp:0,roll:0,mode:'',mt:0});
function start(){
  const dk=K.dif(), again=AGAIN; AGAIN=null; S={D:DIF[dk]||DIF.realistic,dk,d:K.diff(dk),st:'go',t:0,fuel:100,off:0,bat:100,hull:100,lamp:1,ix:0,iy:0,shake:0,red:0,sk:null,lk:null,bt:null,keys:{},msg:'',msgT:0,said:{},help:null,card:null,ping:null,known:0,water:0,rock:0,heat:0,heard:0,ls:0,intro:9,
    fr:{n:0,t:0,h:new Uint16Array(121)},lf:0,skip:3,fps:0,fa:[]};
  if(again){ Object.assign(S,again.keep); part(again.ph); } else part('land'); G.mode='climb'; K.begin('climb',S.d); GL.key=null;
}
function part(ph){
  const s=S; Object.assign(s,base(ph)); letAll(); s.shake=0; GL.key=null; const seen=(K.career().hw||{});
  if(ph==='land'){ Object.assign(s,{x:-44,z:52,y:ground(-44,52)+64,vx:1.1,vz:-1.3,vy:-1.8,burn:0,tx:0,tz:0}); if(!seen.h_dkland) s.want='h_dkland'; }
  else if(ph==='crack'){ Object.assign(s,{x:0,y:1.5,p:-1.5,cv:0}); if(!seen.h_dkcrack) s.want='h_dkcrack'; }
  else if(ph==='sea'){ seaMap(); Object.assign(s,{y:-3,p:-1.5,vy:-1.4}); s.enter=1; if(!seen.h_dksea) s.want='h_dksea'; }
  else if(ph==='off') Object.assign(s,{x:PAD.x,z:PAD.z,y:ground(PAD.x,PAD.z)+FOOT,mode:'off'});
}
const msg=(t,s)=>{ S.msg=t; S.msgT=s||4; }, once=(k,t,s)=>{ if(S.said[k]) return; S.said[k]=1; msg(t,s); }, chimes=(L,g)=>L.forEach((q,i)=>setTimeout(()=>tone(q,.2,'triangle',.1),i*(g||110)));
function swap(ph){ if(!S.next){ S.next=ph; S.out=0; letAll(); } }
function finish(ok,why){
  const s=S; if(s.st!=='go') return; s.st=ok?'done':'lost'; letAll(); const f=s.fr, lowf=()=>{ let k=f.n*.01, i=120; for(;i>0&&(k-=f.h[i])>0;) i--; return i?Math.round(1000/i):0; };
  if(ok){ const pay=(12+(s.water?14:0)+(s.rock?14:0)+(s.heard?8:0)+Math.max(0,10-s.off*.5)+s.bat*.05)*s.d.pay; K.end({ok:true,kind:'climb',payout:Math.round(pay*10)/10,raw:pay,time:s.t,water:s.water,rock:s.rock,heard:s.heard,off:s.off,hull:Math.round(s.hull),bat:Math.round(s.bat),fps:f.n?Math.round(1000*f.n/f.t):0,lo:f.n?lowf():0,res:GL.res||1,fx:K.fxOn(),fresh2:[]},1.4); chimes([392,523,659,784],130); }
  else { if(s.ph!=='land') AGAIN={ph:s.ph,keep:{off:s.off,fuel:s.fuel}}; K.end({ok:false,kind:'climb',reason:why,cost:Math.round(9*s.d.crash*10)/10,noDmg:true},2.4); tone(120,.6,'sawtooth',.1); buzz(200); }
}
const NEARM=10, stars=r=>(r.water&&r.rock?1:0)|(r.off<=NEARM?2:0)|(r.heard?4:0), goals=()=>['Bring home hot water and a piece of the vent',`Land within ${K.len(NEARM)} of the marker`,'Listen in the dark'];
const resultHTML=r=>`<h2 class="good">Pike is home from Enceladus</h2><div class="stats"><div><small>Vent water</small><b>${r.water?'Sealed':'None'}</b></div><div><small>Vent rock</small><b>${r.rock?'Aboard':'None'}</b></div><div><small>Landed</small><b>${K.len(Math.round(r.off))} off</b></div><div><small>Power left</small><b>${r.bat}%</b></div></div><p class="sub" style="font-size:16px">${r.heard?'Four notes, from somewhere past the vents. The lab has the water, the rock and the recording. Only the first two make sense so far.':r.water&&r.rock?'The water holds salt, hydrogen and tiny grains of silica. It has what life would need. Nobody has shown that anything lives there.':'The vents are past the gap in the rock. Follow the warm water.'}</p>${K.test?`<p class="sub" style="font-size:16px">Speed test: ${r.fps} pictures a second, ${r.lo} in the slowest moments. Sharpness ${Math.round(r.res*100)}%.</p>`:''}`;
const info=()=>`<p class="sub" style="font-size:16px">Land beside a crack in the ice of Enceladus, between the jets. Lower Pike through it on a cable, into a sea nobody has seen. Follow the warm water to the hot vents, take samples, and find the cable again.</p>${AGAIN?'<p class="sub" style="font-size:16px">You go on from where the last try ended.</p>':''}<p class="sub" style="font-size:16px">The jets, the ocean and the hot water are real. The way in and the sea floor are made up, and far less deep than the real ones.</p><button class="btn" data-act="rvhow">How to play</button>`;
const facts=()=>`<div><small>Gravity</small><b>${K.g(GRAV)}</b></div><div><small>Light</small><b>None</b></div><div><small>Power</small><b>About ${Math.round(8/(DIF[K.dif()]||DIF.realistic).use)} min</b></div><div><small>Dangers</small><b>Jets, heat</b></div>`;
const hurt=v=>{ const s=S; s.hull-=v*s.D.hurt; s.red=1; s.shake=Math.max(s.shake,.4); buzz(60); if(s.hull<=0){ s.hull=0; finish(false,s.ph==='crack'?'Pike hit the walls too hard and the cable had to pull it up.':'Pike took too much damage and shut down. The cable crew has a spare.'); } };

/* ---------- sound ---------- */
function gas(v,d,f){ const A=K.audio(); if(!A||!A.on||!A.noise) return; try{ const {AC,out,noise}=A, t=AC.currentTime, n=AC.createBufferSource(), b=AC.createBiquadFilter(), g=AC.createGain(); n.buffer=noise; n.loop=true; b.type='lowpass'; b.frequency.setValueAtTime(f*.5,t); b.frequency.linearRampToValueAtTime(f,t+d*.4); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+d*.3); g.gain.linearRampToValueAtTime(0,t+d); n.connect(b); b.connect(g); g.connect(out); n.start(t); n.stop(t+d+.05); }catch(e){} }
/* four soft notes with a long tail, as if from very far away */
function four(){ const A=K.audio(); if(!A||!A.on) return; try{ const {AC,out}=A, t0=AC.currentTime+.1, f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=900; f.connect(out); K.tnt.forEach((q,i)=>{ for(const [dl,v] of [[0,.055],[.42,.022],[.95,.010]]){ const o=AC.createOscillator(), g=AC.createGain(), t=t0+i*1.15+dl; o.type='sine'; o.frequency.value=q; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+.12); g.gain.setTargetAtTime(0,t+.3,.45); o.connect(g); g.connect(f); o.start(t); o.stop(t+3.2); } }); }catch(e){} }

/* ---------- each step ---------- */
function stick(){ const s=S, k=s.keys; let x=0,y=0; if(s.sk){ x=(s.sk.cx-s.sk.x)/50; y=-(s.sk.cy-s.sk.y)/50; } x+=(k.KeyD?1:0)-(k.KeyA?1:0); y+=(k.KeyW?1:0)-(k.KeyS?1:0); const m=hyp(x,y); if(m>1){ x/=m; y/=m; } return m<.12?[0,0]:[x,y]; }
const held=(k,...c)=>!!(S.bt&&S.bt.k===k)||c.some(q=>S.keys[q]);
function clockIt(){ const s=S, now=performance.now(), d=now-s.lf; s.lf=now; if(s.st!=='go'||s.card||s.help||s.next||s.pt<.5||G.paused||document.hidden||d>1500){ s.skip=3; return; } if(s.skip>0){ s.skip--; return; } const q=s.fr; q.n++; q.t+=d; q.h[Math.min(120,Math.round(d))]++; s.fa.push(d); if(s.fa.length>=30){ s.fps=30000/s.fa.reduce((a,b)=>a+b); s.fa=[]; } }
function step(dt){
  const s=S; if(s.next){ s.out+=dt*1.6; if(s.out>=1){ const n=s.next; s.next=null; part(n); } return; } s.fade=Math.max(0,s.fade-dt*1.3); if(s.card){ s.card.t+=dt; return; } if(s.help) return;
  if(s.want&&s.pt>.7){ openHelp(s.want); s.want=null; return; } s.pt+=dt; s.mt+=dt; if(s.msgT>0) s.msgT-=dt; s.red=Math.max(0,s.red-dt*1.5); s.shake*=Math.exp(-dt*4); if(s.ping&&(s.ping.t+=dt)>4.5) s.ping=null;
  if(s.st!=='go'&&s.ph!=='off') { if(s.ph==='land'&&s.fall){ s.vy-=GRAV*dt*8; s.y+=s.vy*dt; } return; } if(s.st==='go') s.t+=dt; ({land,crack,sea,off})[s.ph](dt);
}
function jetsStep(){ const s=S; JETS.forEach((q,j)=>{ const k=jet(j,s.pt), w=k<0?1:k>0?2:0; if(w!==q.w){ const d=hyp(s.x-cx0(q.z),s.z-q.z), v=clamp(1.2-d/90,.15,1); if(w===1) gas(.05*v,WARN,5200); if(w===2) gas(.28*v,BLOW+.4,900); q.w=w; } }); }
function land(dt){
  const s=S, [ix,iy]=stick(); s.ix=ix; s.iy=iy; jetsStep(); if(s.down){ s.dt+=dt; s.tx*=Math.exp(-dt*4); s.tz*=Math.exp(-dt*4); if(s.far){ if(held('burn','Space','KeyE')&&s.dt>.6){ s.down=0; s.vy=.7; s.far=0; } } else if(s.dt>2.6) swap('crack'); return; }
  const on=held('burn','Space','KeyE')&&s.fuel>0; s.burn+=((on?1:0)-s.burn)*Math.min(1,dt*8); if(on) s.fuel=Math.max(0,s.fuel-dt*2.6*s.D.use); if(s.fuel<=0) once('dry','Out of fuel.',3);
  s.tx+=(ix*.3-s.tx)*Math.min(1,dt*4); s.tz+=(-iy*.3-s.tz)*Math.min(1,dt*4); const quiet=hyp(ix,iy)<.12?.3:.06; s.vx+=(ix*.62-s.vx*quiet)*dt; s.vz+=(-iy*.62-s.vz*quiet)*dt; s.vy+=(s.burn*.72-GRAV)*dt;
  const g=ground(s.x,s.z), h=s.y-FOOT-g; s.h=h; let blown=0; JETS.forEach((q,j)=>{ const k=jet(j,s.pt); if(k<=0) return; const X=cx0(q.z), dx=s.x-X, dz=s.z-q.z, d=hyp(dx,dz)||1, r=4+Math.max(0,s.y)*.2, p=k*sst(r*1.5,r*.5,d)*sst(95,20,s.y); if(p<=0) return; s.vx+=dx/d*2.3*p*dt; s.vz+=dz/d*2.3*p*dt; s.vy+=1.3*p*dt; blown=Math.max(blown,p); }); if(blown>.1){ s.shake=Math.max(s.shake,.3*blown); once('jet','That jet is pushing you. Slide away from it.',3); }
  s.x+=s.vx*dt; s.y+=s.vy*dt; s.z+=s.vz*dt; if(s.y>g+90) s.vy=Math.min(s.vy,.2); const D=hyp(s.x-PAD.x,s.z-PAD.z); if(D>150){ s.vx-=(s.x-PAD.x)/D*dt*1.5; s.vz-=(s.z-PAD.z)/D*dt*1.5; once('out','Turn back toward the marker.',3); }
  if(s.pt>3&&h>30) once('go','Slide toward the marker. Burn to slow down.',4);
  if(h<=0){ const over=Math.abs(s.x-cx0(s.z))<cw(s.z)+.8, vh=hyp(s.vx,s.vz), lv=2*s.D.hit, lh=1.5*s.D.hit, was=[-s.vy,vh]; if(over){ s.fall=1; finish(false,'The ship came down in the crack. There is no ground there.'); return; } if(was[0]>lv||vh>lh){ s.shake=1; sound('hit',1); puff(s.x,s.y-FOOT,s.z,40,0,3); finish(false,was[0]>lv?'Came down too fast. Burn sooner to slow the fall.':'Still sliding when the legs touched. Let go of the stick before you land.'); return; }
    s.y=g+FOOT; s.vx=s.vy=s.vz=0; s.burn=0; s.down=1; s.dt=0; s.off=D; sound('hit',.5); buzz(40); puff(s.x,s.y-FOOT,s.z,30,0,2); if(D>REACH){ s.far=1; msg(`The cable is too short from here. Hop closer to the marker.`,6); } else { chimes([523,784]); msg(D<=NEARM?'Down, right beside the crack. Pike is going in.':'Down. Pike is going in.',4); } }
}
/* on the cable: hold Lower to go down, slide away from the walls, and stop for the gusts */
const gust=t=>{ const u=(t+3.5)%9.5; return u<5.6?0:u<7.1?-(u-5.6)/1.5:sst(7.1,7.4,u)*sst(9.5,8.9,u); };
function crack(dt){
  const s=S, [ix]=stick(), g=gust(s.pt), dn=held('low','KeyS','ArrowDown','Space'), up=held('high','KeyW','ArrowUp'); s.ix=ix; const w=g<0?1:g>0?2:0; if(w!==s.gw){ s.gw=w; if(w===1) gas(.05,1.5,5200); if(w===2){ gas(.26,2.5,1000); s.gd=Math.random()<.5?-1:1; } }
  const want=dn?-6.2:up?4.5:0; s.vy+=(want-s.vy)*Math.min(1,dt*3); if(g>0){ s.vy+=g*(s.vy<-1?13:4)*dt; s.vx+=s.gd*g*(s.vy<-1.5?5.2:1.5)*dt; s.shake=Math.max(s.shake,.22*g); }
  s.vx+=(ix*4.4-s.vx*.9-s.x*.16)*dt; s.x+=s.vx*dt; s.y=Math.min(1.5,s.y+s.vy*dt); s.roll+=(clamp(-s.vx*.1,-.4,.4)-s.roll)*Math.min(1,dt*4);
  const c=mid(s.y), e=half(s.y)-.85, d=s.x-c; if(Math.abs(d)>e){ const q=Math.sign(d), rel=s.vx*q+Math.abs(s.vy)*.22; s.x=c+q*e; if(s.vx*q>0) s.vx*=-.45; if(rel>.5&&s.pt>(s.hitT||0)){ s.hitT=s.pt+.5; sound('hit',clamp(rel*.3,.2,1)); puff(s.x+q*.8,s.y,0,14,0,1.4); buzz(25); if(rel>1.5) hurt((rel-1.2)*7); else s.shake=Math.max(s.shake,.2); } }
  if(g<0&&s.gw===1) once('gust','Hear the hiss? Let go of Lower until the gust has passed.',4); if(s.pt>1&&s.y>-4) once('low','Hold Lower. Slide left and right to stay off the walls.',4);
  if(s.y<DEEP+30) once('boil','Water below. With no air above it, it boils and freezes at the same time.',5); sound('hum',.15+Math.abs(s.vy)*.05); if(s.y<DEEP-.5){ sound('hit',.7); gas(.3,1.2,1400); puff(s.x,DEEP,0,40,1,2.5); swap('sea'); }
}
const top=()=>near()[0].top;
function action(){
  const s=S; if(s.ph!=='sea'||s.enter||s.mode==='water'||s.mode==='home') return null; if(s.mode==='rock') return {k:'cut',t:'Cut',c:'#ffd23d',hold:1};
  const [q,d]=near(); if(!s.water&&d<6.5&&s.y>q.top-1&&s.y<q.top+13) return {k:'wat',t:'Take water',c:'#ffd23d'}; if(!s.rock&&d<q.r+3.8&&s.y<q.top+.5&&s.y>q.y+1) return {k:'rock',t:'Cut rock',c:'#ffd23d'};
  if(hyp(s.x,s.y+5,s.z)<5.5&&s.t>20&&s.pt>15) return {k:'home',t:'Hook on',c:'#5dff8a'}; return null;
}
function act(){
  const s=S, a=action(); if(!a) return; const [q]=near(); s.v=q; if(a.k==='wat'){ s.mode='water'; s.mt=0; s.wt=0; msg('Stay in the ring while the bottle fills. The water is hot.',4); } else if(a.k==='rock'){ s.mode='rock'; s.mt=0; s.cut=0; s.sa=Math.atan2(s.x-q.x,s.z-q.z); s.sy=clamp(s.y,q.y+3,q.top-1.5); msg('Hold Cut, and let go before Pike overheats.',4); }
  else if(a.k==='home'){ if((!s.water||!s.rock)&&(!s.sure||s.t>s.sure)){ s.sure=s.t+6; msg(`You still need the ${!s.water?'hot water':'vent rock'}${!s.water&&!s.rock?' and the vent rock':''}. Tap again to stop here.`,5); return; } s.mode='home'; s.mt=0; tone(420,.1,'square',.06); }
}
function ping(){ const s=S; if(s.ph!=='sea'||s.enter||s.ping&&s.ping.t<2.2||s.st!=='go') return; s.ping={x:s.x,y:s.y,z:s.z,t:0}; s.bat-=1; s.known=s.t+15; Q.sonar(); buzz(12); s.ls=0; }
const light=()=>{ S.lamp=S.lamp?0:1; tone(S.lamp?620:420,.06,'square',.05); };
function sea(dt){
  const s=S, [q,qd]=near();
  if(s.enter){ s.p=lerp(s.p,0,s.pt>1.6?1-Math.exp(-dt*2):0); s.y+=(s.y>-7.5?-1.7:0)*dt; if(s.pt>3.6){ s.enter=0; s.p=s.tp=0; s.vy=-.5; msg('No light, no map. Ping the sonar to see.',5); } return; }
  if(s.mode==='home'){ const e=1-Math.exp(-dt*2.4); s.x=lerp(s.x,0,e); s.z=lerp(s.z,0,e); s.vx=s.vy=s.vz=0; s.roll*=1-e; s.tp=0; const off=hyp(s.x,s.z); s.p=lerp(s.p,s.up1||off<1?1.5:0,1-Math.exp(-dt*3)); if(!s.up1){ s.y+=(-7-s.y)*(1-Math.exp(-dt*2)); if(off<.1&&s.p>1.4) s.up1=1; } else { s.y+=dt*2.4; if(s.y>-1.5) swap('off'); } return; }
  const [ix,iy]=s.mode==='rock'?[0,0]:stick(), im=hyp(ix,iy), k=s.keys; s.ix=ix; s.iy=iy; if(k.ArrowLeft) s.ta+=1.5*dt; if(k.ArrowRight) s.ta-=1.5*dt; if(k.ArrowUp) s.tp=Math.min(1.25,s.tp+1.1*dt); if(k.ArrowDown) s.tp=Math.max(-1.25,s.tp-1.1*dt);
  s.ta=wrap(s.ta-ix*Math.abs(ix)*1.5*dt); const oa=s.a; s.a=wrap(s.a+wrap(s.ta-s.a)*(1-Math.exp(-dt*4.2))); s.p+=(s.tp-s.p)*(1-Math.exp(-dt*4.2)); s.roll+=(clamp(-wrap(s.a-oa)/dt*.28,-.55,.55)-s.roll)*Math.min(1,dt*4);
  const f=V3(Math.sin(s.a)*Math.cos(s.p),Math.sin(s.p),Math.cos(s.a)*Math.cos(s.p)), A=(iy>0?4.7:2.4)*iy; s.vx+=f.x*A*dt; s.vy+=f.y*A*dt; s.vz+=f.z*A*dt; const vf=s.vx*f.x+s.vy*f.y+s.vz*f.z, k1=Math.exp(-dt*.95), k2=Math.exp(-dt*2.3); s.vx=f.x*vf*k1+(s.vx-f.x*vf)*k2; s.vy=f.y*vf*k1+(s.vy-f.y*vf)*k2; s.vz=f.z*vf*k1+(s.vz-f.z*vf)*k2;
  // heat: the plume lifts Pike and cooks it
  s.tw=heatAt(s.x,s.y,s.z); const hot=sst(8,45,s.tw); if(s.mode!=='rock'){ s.vy+=hot*1.5*dt; s.heat=clamp(s.heat+dt*(hot>.02?hot*.15*s.D.use:-.3),0,1); }
  if(s.mode==='water') bottle(dt); else if(s.mode==='rock') cut(dt); if(s.heat>=1&&s.mode!=='rock'){ hurt(14*dt); s.red=.8; once('hot','Too hot! Get out of the plume.',3); } if(s.st!=='go') return;
  s.x+=s.vx*dt; s.y+=s.vy*dt; s.z+=s.vz*dt; if(s.mode!=='rock') walls(f);
  s.spd=hyp(s.vx,s.vy,s.vz); s.bat-=(.052+(s.lamp?.06:0)+im*.13)*s.D.use*dt; sound('hum',im); if(s.bat<=0){ s.bat=0; finish(false,'Pike ran out of power in the dark. Its beacon is still ticking.'); return; } if(s.bat<30) once('lowb','Power is low. Ping, then follow the green mark back to the cable.',5); if(s.bat<12&&(s.beep=(s.beep||0)-dt)<=0){ s.beep=1.2; tone(900,.07,'square',.04); }
  // what to do next
  if(s.pt>26&&s.z>-30) once('gap','Rock blocks the way north. Ping to find the gap.',5); if(s.z<-50&&s.tw>.12) once('warm','The water is getting warmer. Follow it.',4); if(qd<16) once('vent','A hot vent, built from minerals in the water. On Earth, whole worlds of life feed on vents like this.',6);
  if(s.water&&s.rock&&!s.heard){ if(!s.all&&s.msgT<=0){ s.all=s.t; } if(s.all) once('hush','Both samples are aboard. Before you go, switch off the lights, hold still and listen.',7); if(!s.lamp&&s.spd<.9&&im<.1&&!s.ping&&s.all){ s.ls+=dt; if(s.ls>2.6){ s.heard=1; s.hn=s.t; four(); msg('...',5.2); } } else s.ls=0; }
  if(s.heard&&s.t-s.hn>5.6) once('hn1','Four notes, from far out in the dark.',4.5); if(s.heard&&s.t-s.hn>11){ once('hn2','Control: “Pike, was that you?”',4); } if(s.heard&&s.t-s.hn>16) once('hn3','Control: “It wasn’t us either. Come home.”',5);
  puffs(dt);
}
function walls(f){
  const s=S; let h=push(s,.92); h=h&&h.clone(); for(const [k,w] of [[1.5,.5],[.8,.7],[-1.3,.68]]){ const q={x:s.x+f.x*k,y:s.y+f.y*k,z:s.z+f.z*k}, a=q.x, b=q.y, c=q.z, g=push(q,w); if(g){ s.x+=q.x-a; s.y+=q.y-b; s.z+=q.z-c; h=h?h.add(g).normalize():g.clone(); } }
  for(const q of VENTS.concat(DEAD)) if(s.y<q.top+.6) for(const k of [0,1.5,.8,-1.5]){ const x=s.x+f.x*k-q.x, z=s.z+f.z*k-q.z, d=hyp(x,z)||.01, u=clamp((s.y-q.y)/q.h,0,1), R=q.r*(1.25-.55*u)+.75; if(d<R){ s.x+=x/d*(R-d); s.z+=z/d*(R-d); h=V3(x/d,0,z/d); } }
  if(!h) return; const v=s.vx*h.x+s.vy*h.y+s.vz*h.z; if(v<0){ s.vx-=h.x*v*1.3; s.vy-=h.y*v*1.3; s.vz-=h.z*v*1.3; if(v<-.8){ sound('hit',clamp(-v*.3,.1,1)); puff(s.x-h.x*.9,s.y-h.y*.9,s.z-h.z*.9,Math.min(16,-v*5|0),2,.9); buzz(18); } if(v<-2.1) hurt((-v-2.1)*11); }
}
/* bubbles of nothing: grains and hot water rising from the vents that are near enough to see */
function puffs(dt){ for(const q of VENTS){ const d=hyp(S.x-q.x,S.z-q.z); if(d<42&&Math.random()<dt*(d<20?26:12)) puff(q.x+(Math.random()-.5)*q.r*.7,q.top+.2,q.z+(Math.random()-.5)*q.r*.7,1,1,.5); } }
function bottle(dt){
  const s=S, q=s.v, y=q.top+5.5, T=s.mt; if(T<1.2){ const e=1-Math.exp(-dt*3); s.x=lerp(s.x,q.x,e); s.z=lerp(s.z,q.z,e); s.y=lerp(s.y,y,e); s.tp=0; } else { s.vx+=Math.sin(T*1.1+1)*.8*dt; s.vz+=Math.cos(T*.8)*.8*dt; s.vy-=.9*dt; }
  const d=hyp(s.x-q.x,s.y-y,s.z-q.z); s.wd=d; if(T>1.2) s.wt=clamp(s.wt+dt*(d<1.9?1/4.5:-1/9),0,1); if(d>7&&T>1.8){ s.mode=''; msg('You drifted off. Come back to try again.',3); return; }
  if(s.wt>=1){ s.water=1; s.mode=''; sound('snap',1); chimes([523,784]); buzz(40); s.card={k:'water',t:0}; letAll(); }
}
function cut(dt){
  const s=S, q=s.v, u=(s.sy-q.y)/q.h, R=q.r*(1.25-.55*u)+2.7, e=1-Math.exp(-dt*3), x=q.x+Math.sin(s.sa)*R, z=q.z+Math.cos(s.sa)*R; s.x=lerp(s.x,x,e); s.z=lerp(s.z,z,e); s.y=lerp(s.y,s.sy,e); s.vx=s.vy=s.vz=0; s.ta=s.sa+Math.PI; s.tp=0; if(s.mt<1.2) return; const on=held('cut','KeyE','Space')&&!(s.jam>0); s.cutOn=on; if(s.jam>0) s.jam-=dt;
  s.heat=clamp(s.heat+dt*(on?.24+.12*s.cut:-.42),0,1); if(s.heat>=1){ s.heat=.98; s.jam=1.6; hurt(9); msg('Too hot. Let go sooner.',2.5); tone(140,.4,'sawtooth',.1); return; }
  if(on){ s.cut+=dt*.17; s.shake=Math.max(s.shake,.05); if(Math.random()<dt*24) puff(lerp(s.x,q.x,.55),s.y,lerp(s.z,q.z,.55),1,2,.6); if((s.cn=(s.cn||0)-dt)<0){ s.cn=.12; tone(170+s.heat*240,.1,'sawtooth',.026); } } if(s.cut>=1){ s.rock=1; s.mode=''; s.cutOn=0; s.vx=Math.sin(s.sa)*1.6; s.vz=Math.cos(s.sa)*1.6; chimes([523,659,784],100); buzz(50); s.card={k:'rock',t:0}; letAll(); }
}
function off(dt){ const s=S; s.vy=s.pt>1?Math.min(9,s.vy+dt*(1+s.pt*.8)):0; s.y+=s.vy*dt; s.burn=s.pt>1?1:0; jetsStep(); if(s.pt>1&&!s.lift){ s.lift=1; gas(.25,4,700); } if(s.pt>4.2) finish(true); }

/* ---------- touch and keys ---------- */
function openHelp(k){ S.help={k,t:0}; letAll(); (K.career().hw=K.career().hw||{})[k]=1; K.save(); }
const btns=()=>{ const s=S, X=K.W-K.SA.r-16, Y=K.H-K.SA.b-(big()?30:16), r=big()?46:40, q=big()?33:30, o=[]; if(s.st!=='go'||s.next||s.ph==='off'||s.enter||s.mode==='home') return o; if(s.ph==='land') return s.down&&!s.far?o:[{k:'burn',t:'Burn',c:'#ff9a3c',hold:1,x:X-r-6,y:Y-r-6,r:r+12}];
  if(s.ph==='crack') return [{k:'low',t:'Lower',c:'#ffd23d',hold:1,x:X-r-6,y:Y-r-6,r:r+10},{k:'high',t:'Raise',c:'#8fe9ff',hold:1,x:X-q-14,y:Y-r*2-q-34,r:q}]; if(s.mode==='rock') return [{...action(),x:X-r-6,y:Y-r-6,r:r+10}];
  o.push({k:'ping',t:'Sonar',c:'#35e0c9',x:X-r,y:Y-r,r},{k:'light',t:'Lights',c:s.lamp?'#ffe9a8':'#8a94a0',x:X-q-4,y:Y-r*2-q-10,r:q}); const a=action(); if(a) o.push({...a,x:X-r*2-r-14,y:Y-r,r}); return o; };
function press(k){ if(k==='ping') ping(); else if(k==='light') light(); else act(); }
const shut=()=>{ S.help=null; tone(700,.07,'triangle',.06); };
function down(ev){
  const s=S, id=ev.pointerId, x=ev.clientX, y=ev.clientY; if(s.st!=='go'||s.next) return; try{ K.cv.setPointerCapture(id); }catch(_){} if(s.card){ if(s.card.t>.5) s.card=null; return; } if(s.help){ if(s.help.t>.35) shut(); return; }
  const h=K.helpAt(); if(hyp(x-h.x,y-h.y)<h.r+8){ openHelp(s.ph==='land'?'h_dkland':s.ph==='crack'?'h_dkcrack':'h_dksea'); return; } for(const b of btns()) if(hyp(x-b.x,y-b.y)<b.r+8){ s.bt={id,k:b.k}; if(!b.hold) press(b.k); return; }
  if((x<K.W*.5||s.ph!=='sea')&&!s.sk) s.sk={id,x,y,cx:x,cy:y}; else if(!s.lk&&s.ph==='sea') s.lk={id,x,y};
}
function move(ev){ const s=S, id=ev.pointerId, x=ev.clientX, y=ev.clientY; if(s.sk&&s.sk.id===id){ const k=s.sk; k.cx=x; k.cy=y; const d=hyp(x-k.x,y-k.y); if(d>62){ k.x+=(x-k.x)*(d-62)/d; k.y+=(y-k.y)*(d-62)/d; } } if(s.lk&&s.lk.id===id){ const k=.0062; s.ta=wrap(s.ta-(x-s.lk.x)*k); s.tp=clamp(s.tp-(y-s.lk.y)*k*.85,-1.25,1.25); s.lk.x=x; s.lk.y=y; } }
function up(ev){ for(const k of ['sk','lk','bt']) if(S[k]&&S[k].id===ev.pointerId) S[k]=null; }
function letAll(){ if(S){ S.sk=S.lk=S.bt=null; S.keys={}; } }
addEventListener('keydown',ev=>{ if(G.mode!=='climb'||!S||G.paused||ev.repeat) return; const go=/^(Enter|Space|KeyE)$/.test(ev.code); if(S.card){ if(go&&S.card.t>.5) S.card=null; return; } if(S.help){ if(go){ shut(); ev.preventDefault(); } return; } S.keys[ev.code]=1; if(/^Arrow|Space/.test(ev.code)) ev.preventDefault(); if(S.st!=='go'||S.ph!=='sea') return; if(ev.code==='KeyQ') ping(); else if(ev.code==='KeyL') light(); else if(go&&S.mode!=='rock') act(); });
addEventListener('keyup',ev=>{ if(S) S.keys[ev.code]=0; });

/* ---------- the scenes ---------- */
/* a sheet of points over a grid: at(i,j) gives the place, tint(p,n) the colour. The normals come from the points themselves */
function sheet(nx,ny,at,tint,flip){ const P=new Float32Array(nx*ny*3), F=new Float32Array(nx*ny*4), ix=[]; for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) P.set(at(i,j),(j*nx+i)*3); for(let j=0;j<ny-1;j++) for(let i=0;i<nx-1;i++){ const a=j*nx+i, b=a+1, c=a+nx, d=c+1; flip?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setIndex(ix); g.computeVertexNormals(); const N=g.attributes.normal.array; for(let k=0;k<nx*ny;k++) F.set(tint(P[k*3],P[k*3+1],P[k*3+2],N[k*3+1]),k*4); g.setAttribute('col',new THREE.BufferAttribute(F,4)); g.setAttribute('wt',new THREE.BufferAttribute(new Float32Array(nx*ny),1)); return g; }
/* spray: points that fly up from the crack. pw: how hard each jet blows */
function spray(g,O,n,tall){
  const r=mulberry(12), p=new Float32Array(n*3), a=new Float32Array(n*2); for(let i=0;i<n;i++){ p.set([r(),r(),r()],i*3); a.set([i%3,r()],i*2); } const q=new THREE.BufferGeometry(); q.setAttribute('position',new THREE.BufferAttribute(p,3)); q.setAttribute('k',new THREE.BufferAttribute(a,2)); O.pw=V3(); O.jp=[0,1,2].map(()=>V3());
  O.spr=new THREE.ShaderMaterial({uniforms:{t:U.t,pw:{value:O.pw},jp:{value:O.jp},px:{value:900},tall:{value:tall}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec2 k; varying float a; uniform float t,px,tall; uniform vec3 pw,jp[3]; void main(){ float u=fract(position.x+t*(.22+.16*k.y)), w=k.x<.5?pw.x:k.x<1.5?pw.y:pw.z; vec3 b=k.x<.5?jp[0]:k.x<1.5?jp[1]:jp[2]; float h=u*tall*(.35+.65*w), s=.5+h*.2; float c=position.y*6.2832, e=sqrt(position.z); vec3 p=b+vec3(cos(c)*e*s,h,sin(c)*e*s*1.4); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(px*(.35+h*.055)/max(1.,-m.z),1.5,90.); a=(.05+.26*w)*smoothstep(0.,.05,u)*pow(1.-u,1.4)/(1.+h*.02); }`,fragmentShader:'varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; float q=max(0.,1.-r); gl_FragColor=vec4(vec3(.80,.93,1.)*a*q*q,1.); }'}); const m=new THREE.Points(q,O.spr); m.frustumCulled=false; m.renderOrder=5; g.add(m);
}
function stars3(cg){ const r=mulberry(5), n=900, p=[], c=[]; for(let i=0;i<n;i++){ const a=r()*TAU, b=r()*2-1, q=Math.sqrt(1-b*b), k=.25+.75*r()**4; p.push(Math.cos(a)*q*3000,b*3000,Math.sin(a)*q*3000); c.push(k,k,k); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); const m=new THREE.Points(g,new THREE.PointsMaterial({size:2.2,sizeAttenuation:false,vertexColors:true,depthWrite:false})); m.frustumCulled=false; m.renderOrder=-30; cg.add(m); }
function build(){
  const s=S; K.clearScene(); Q.plainWater(); U.dk.value=1; const g=new THREE.Group(), cg=new THREE.Group(), O=GL.dvO={n:0,init:0,ph:s.ph,hi:Q.hi(),cam:V3(),look:V3()}; GL.grp=g; GL.camGrp=cg; GL.scene.add(g); GL.camera.add(cg); GL.camera.up.set(0,1,0); ({land:buildLand,off:buildLand,crack:buildCrack,sea:buildSea})[s.ph](g,cg,O);
}
const SUN=V3(-.62,.42,.5).normalize();
function buildLand(g,cg,O){
  { const n=128, c=1.5, x0=-96, z0=-96, A=new Float32Array(n*n).fill(900), F=new Float32Array(n*n); for(let v=0;v<n;v++) for(let u=0;u<n;u++) F[v*n+u]=ground(x0+u*c,z0+v*c); if(O.hi) Q.heights(A,F,n,n,x0,z0,c); } Q.sky3(g);
  U.fg.value=0; U.sv.value=1.2; U.sd.value.copy(SUN); U.lk.value=0; const n=low()?110:170, w=v=>{ const a=v*2-1; return Math.sign(a)*(Math.abs(a)*46+Math.abs(a)**3*190); };
  g.add(new THREE.Mesh(sheet(n,n,(i,j)=>{ const x=w(i/(n-1)), z=w(j/(n-1)); return [x,ground(x,z),z]; },(x,y,z,ny)=>{ const k=lerp(.80,1.02,fbm(x*.07,z*.07)), d=Math.abs(x-cx0(z)), b=sst(cw(z)+9,cw(z),d)*.55; return [k*(1-.35*b),k*(1.02-.08*b),k*(1.06+.1*b),b*1.6]; }),mat({d:['ROCK','SNOW'],gl:.1})));
  { const r=mulberry(9), L=[]; for(let i=0;i<400&&L.length<(low()?60:120);i++){ const x=-60+r()*110, z=-90+r()*150; if(Math.abs(x-cx0(z))<cw(z)+1.5||hyp(x-PAD.x,z-PAD.z)<9) continue; L.push([x,z]); } const q=herd(g,join([pt(new THREE.IcosahedronGeometry(1,1),0xe4eef4)]),mat({inst:1,d:['ROCK','SNOW']}),L.length,()=>[0,1,.8+r()*.3,0]); L.forEach(([x,z],i)=>{ const k=.15+r()**3*1.7; put(q,i,x,ground(x,z)+k*.25,z,r()*3,r()*6,r()*3,k,k*.8); }); }
  stars3(cg); O.sky=new THREE.Group(); g.add(O.sky); if(K.saturn){ K.saturn(O.sky); O.sat=GL.planet.g; GL.planet=null; O.sat.position.set(big()?1330:1750,big()?500:300,-3000); O.sat.scale.setScalar(big()?.95:1.15); }
  GL.dl.position.copy(SUN); GL.dl.intensity=1.05; GL.hemi.intensity=.5; GL.hemi.color.setHex(0xa8b8cc); GL.hemi.groundColor.setHex(0xb8ccd8);
  const L=O.ship=K.lander(g); L.outer.scale.setScalar(.62); L.vents.forEach(v=>v.g.visible=false); L.nozGlow.visible=false; if(L.shadow) L.shadow.visible=false;
  const ring=(r,c,o)=>{ const m=new THREE.Mesh(new THREE.RingGeometry(r-.22,r,56),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:THREE.DoubleSide,depthWrite:false,depthTest:false})); m.rotation.x=-Math.PI/2; m.renderOrder=4; g.add(m); return m; }; O.mark=ring(5,0x5dff8a,.9); O.mark.position.set(PAD.x,ground(PAD.x,PAD.z)+.25,PAD.z); O.mk2=ring(NEARM,0x5dff8a,.35); O.mk2.position.copy(O.mark.position); O.under=ring(2.6,0xffd23d,.9); O.line=new THREE.Mesh(Cyl(.05,.05,1,5).translate(0,-.5,0),new THREE.MeshBasicMaterial({color:0xffd23d,transparent:true,opacity:.55,depthWrite:false})); g.add(O.line);
  O.shade=new THREE.Mesh(new THREE.CircleGeometry(2.7,28),new THREE.MeshBasicMaterial({color:0x04070c,transparent:true,opacity:.55,depthWrite:false})); O.shade.rotation.x=-Math.PI/2; O.shade.renderOrder=3; g.add(O.shade); spray(g,O,low()?500:O.hi?4200:1300,120); JETS.forEach((q,j)=>O.jp[j].set(cx0(q.z),-7,q.z)); bits(g,O);
}
/* water3 of the dive also makes the loose bits that puff() throws */
function bits(g,O){ Q.water3(g,O,mulberry(3)); if(S.ph==='land'||S.ph==='off') g.children[g.children.length-2].visible=false; }
function buildCrack(g,cg,O){
  Q.sky3(g); { const n=8, A=new Float32Array(64).fill(900), F=new Float32Array(64).fill(-900); if(O.hi) Q.heights(A,F,n,n,-40,-40,10); } U.dg.value=1.5;
  U.fg.value=.42; U.sv.value=.5; U.sd.value.set(.15,1,.35).normalize(); const nz=low()?26:42, ny=low()?150:250, Y0=7, Y1=DEEP-14; for(const q of [-1,1]) g.add(new THREE.Mesh(sheet(nz,ny,(i,j)=>{ const y=lerp(Y0,Y1,j/(ny-1)), z=lerp(-19,15,i/(nz-1)), sh=z<0?Math.sqrt(Math.max(0,1-(z/19)**2)):1+z*.045, b=(fbm(z*.22+(q>0?9:2),y*.17)-.42)*2.4*sst(0,3,Math.abs(z)+1.4)+(vn(z*.9+(q>0?5:0),y*.8)-.5)*.35; return [mid(y)+q*(half(y)*sh+(z<-1.5||z>2?b:Math.max(0,b*.5))),y,z]; },(x,y,z)=>[.56,.76,.84,clamp(.9+y*.004,.3,1)],q>0),mat({d:['ROCK','ICE'],two:1,gl:.4})));
  Q.subMesh(g,O,1); g.remove(O.rope); O.rope=new THREE.Mesh(Cyl(.03,.03,1,6).translate(0,.5,0),new THREE.MeshBasicMaterial({color:0xd8c820})); g.add(O.rope); O.sea=new THREE.Mesh(new THREE.PlaneGeometry(30,40,1,1).rotateX(-Math.PI/2).translate(0,DEEP,0),new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:`varying vec3 w; ${Q.WATER_GL} void main(){ vec3 V=w-cameraPosition; float D=length(V); float a=texture2D(nt,w.xz*.09+t*.03).b, b=texture2D(nt,w.xz*.16-t*.045).b; float f=smoothstep(.45,.62,a*b*2.1); vec3 L=w-lp; float d=length(L), c=smoothstep(.6,.95,dot(L/d,ld)); gl_FragColor=vec4((vec3(.01,.05,.07)+vec3(.55,.75,.8)*f*(.12+c*lk*20./(20.+d*d)))*exp(-D*.012),1.); }`})); g.add(O.sea);
  spray(g,O,low()?300:O.hi?1500:700,46); O.spr.uniforms.tall.value=46; bits(g,O);
}
function tower(){ const r=mulberry(21), L=[]; const R=[]; for(let i=0;i<=12;i++){ const u=i/12; R.push([u,1.25-.55*u+(r()-.5)*.24,1.25-.55*u+(r()-.5)*.24,0]); } R.push([1.0,.42,.42,0],[.93,.30,.30,0],[.80,.02,.02,0]); const g=loft(R,16).rotateX(-Math.PI/2); { const P=g.attributes.position; for(let i=0;i<P.count;i++){ const x=P.getX(i), y=P.getY(i), z=P.getZ(i), a=Math.atan2(z,x), k=1+.16*Math.sin(a*3+y*7)+.10*Math.sin(a*7-y*17); P.setXYZ(i,x*k,y,z*k); } g.computeVertexNormals(); }
  L.push(pt(g,v=>{ const k=.75+.25*vn(v.x*4+9,v.y*22); return [.72*k,.70*k,.62*k]; })); for(let i=0;i<16;i++){ const a=r()*TAU, y=.04+r()*.72, w=1.12-.55*y, h=.10+r()*.20, q=.13+r()*.2; L.push(pt(Cone(q,h*1.7,9),v=>{ const k=.8+.2*vn(v.x*5+9,v.y*30); return [.80*k,.77*k,.68*k]; },[Math.cos(a)*w,y+h*.6,Math.sin(a)*w],[Math.sin(a)*.02,0,-Math.cos(a)*.02])); }
  for(let i=0;i<9;i++){ const a=r()*TAU, y=.25+r()*.6, w=1.2-.55*y; L.push(pt(Cyl(.42+r()*.25,.10,.022,12),0xd6cfba,[Math.cos(a)*w,y,Math.sin(a)*w])); }   // ledges, where hot water pools under the rim
  return join(L); }
function buildSea(g,cg,O){
  seaMap(); U.sl.value=1; U.fg.value=.42; const s=S, G0=Q.grid; Q.sky3(g); if(O.hi){ const F=MAP[1].slice(); for(const q of VENTS.concat(DEAD)) for(let v=0;v<G0.NV;v++) for(let u=0;u<G0.NU;u++) if(hyp(G0.X0+u*G0.C-q.x,G0.Z0+v*G0.C-q.z)<q.r*.95) F[v*G0.NU+u]=Math.max(F[v*G0.NU+u],q.top-1); Q.heights(MAP[0],F,G0.NU,G0.NV,G0.X0,G0.Z0,G0.C); } Q.terrain(g,ceilOf(),1,mat({d:['ROCK','ICE']}),(x,y,z,n)=>[.5,.68,.76,.8]); Q.terrain(g,MAP[1],0,mat({d:['ROCK'],gl:.08}),(x,y,z,n)=>{ let w=0; for(const q of VENTS) w=Math.max(w,Math.exp(-((x-q.x)**2+(z-q.z)**2)/170)); const k=lerp(.24,.36,n); return [lerp(k*.95,.62,w*.8),lerp(k*.92,.60,w*.8),lerp(k*.9,.52,w*.8),0]; });
  const T=VENTS.concat(DEAD), q=herd(g,tower(),mat({inst:1,two:1,d:['ROCK','WAX'],gl:.12}),T.length,i=>[0,1,i<3?1.05:.6+.25*vn(i,3),0]); T.forEach((p,i)=>put(q,i,p.x,p.y,p.z,0,i*2.1,0,p.r,p.h));
  { const r=mulberry(14), L=[]; for(let i=0;i<900&&L.length<(low()?90:190);i++){ const x=-66+r()*132, z=-116+r()*170; if(ice(x,z)-bed(x,z)>5) L.push([x,z]); } const m=herd(g,join([pt(new THREE.IcosahedronGeometry(1,1),0x5d574e)]),mat({inst:1,d:['ROCK']}),L.length,()=>[0,1,.6+r()*.6,0]); L.forEach(([x,z],i)=>{ const k=.12+r()**3*1.6; put(m,i,x,bed(x,z)+k*.15,z,r()*3,r()*6,r()*3,k,k*.75); }); }
  Q.subMesh(g,O,1); g.remove(O.rope); O.arm=new THREE.Mesh(Cyl(.05,.05,1.1,10).rotateX(Math.PI/2).translate(0,-.12,2.1),O.sm); O.arm.visible=false; O.sub.add(O.arm); O.rope=new THREE.Mesh(Cyl(.022,.022,1,6).translate(0,.5,0),new THREE.MeshBasicMaterial({color:0xd8c820})); g.add(O.rope); O.bea=K.glow(0x5dff8a,.9,1.6); O.bea.position.set(0,-6,0); g.add(O.bea); O.hook=new THREE.Mesh(join([pt(Cyl(.16,.16,.5,14),0xd8c820,[0,0,0]),pt(Sph(.13),0x5dff8a,[0,-.32,0],0,0,1.4)]),mat({})); O.hook.position.set(0,-5.8,0); g.add(O.hook);
  // hot water over the vents: a pale smoke of mineral grains that only shows in the lights
  { const n=low()?240:O.hi?2100:600, r=mulberry(33), p=new Float32Array(n*3), a=new Float32Array(n*4); for(let i=0;i<n;i++){ const q=VENTS[i%3]; p.set([q.x,q.top-.3,q.z],i*3); a.set([r(),r(),r(),q.r],i*4); } const b=new THREE.BufferGeometry(); b.setAttribute('position',new THREE.BufferAttribute(p,3)); b.setAttribute('k',new THREE.BufferAttribute(a,4)); const m=new THREE.Points(b,O.smk=new THREE.ShaderMaterial({uniforms:Object.assign({px:{value:900}},U),transparent:true,depthWrite:false,vertexShader:`attribute vec4 k; varying float a; uniform float px; ${Q.WATER_GL} void main(){ float u=fract(k.x+t*.075), h=u*17., s=k.w*.34+h*.16, c=k.y*6.283+h*.35; vec3 p=position+vec3(cos(c)*s*k.z+sin(t*.5+h*.4)*h*.05,h,sin(c)*s*k.z); vec3 L=p-lp; float d=length(L), q=smoothstep(.72,.97,dot(L/d,ld)); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(px*(.5+h*.11)/max(.6,-m.z),2.,110.); float D=-m.z; a=(.012+lk*(q*.75+.05)*60./(60.+d*d))*smoothstep(0.,.06,u)*pow(1.-u,1.2)*exp(-D*.03)*.34*smoothstep(.8,3.,D); }`,fragmentShader:'varying float a; void main(){ float r=length(gl_PointCoord-.5)*2., q=max(0.,1.-r); gl_FragColor=vec4(vec3(.86,.88,.80),a*q*q*2.); }'})); m.frustumCulled=false; m.renderOrder=7; g.add(m); } bits(g,O);
}
const ceilOf=()=>MAP[0];
function subPose(O,dt,T){ const s=S, sub=O.sub; sub.position.set(s.x,s.y+(s.ph==='sea'?Math.sin(T*.9)*.03:0),s.z); sub.rotation.set(-s.p,s.a,s.roll,'YXZ'); sub.updateMatrixWorld(true); O.sp=(O.sp||0)+dt*(3+Math.abs(s.iy)*30)*(s.iy<0?-1:1); O.prop.forEach((q,i)=>q.rotation.z=i%3?O.sp:-O.sp); O.lk=(O.lk==null?s.lamp:O.lk)+(s.lamp-(O.lk==null?s.lamp:O.lk))*(1-Math.exp(-dt*9)); U.lk.value=O.lk; U.lp.value.set(...sub.lp).applyMatrix4(sub.matrixWorld); U.ld.value.set(0,0,1).transformDirection(sub.matrixWorld); O.hal.forEach(h=>h.material.opacity=.55*O.lk); O.cone.forEach(h=>h.visible=O.lk>.02); if(O.hi) Q.lamps(sub); }
function update(){
  const s=S, O=GL.dvO; if(!O||O.ph!==s.ph&&!(O.ph==='land'&&s.ph==='off')) return; const dt=G.paused?0:Math.max(GL.dt,0), T=K.clock0(), c=GL.camera, e=k=>O.init?1-Math.exp(-dt*k):1; clockIt(); U.t.value=T%1000; if(O.hi!==(K.fxOn()&&!!THREE.DataUtils)&&O.n>3) GL.key=null; const px=GL.renderer.getDrawingBufferSize(O.v2||(O.v2=new THREE.Vector2())).y/(2*Math.tan(c.fov*Math.PI/360)); O.sn.uniforms.px.value=O.bm.uniforms.px.value=px; if(O.spr) O.spr.uniforms.px.value=px; if(O.smk) O.smk.uniforms.px.value=px; let fov=big()?62:56;
  if(s.ph==='land'||s.ph==='off'){ const L=O.ship, g0=ground(s.x,s.z), tx=s.tx||0, tz=s.tz||0; L.outer.position.set(s.x,s.y+.35,s.z); L.outer.rotation.set(tz,0,-tx); const b=s.burn||0; L.flame.visible=b>.05; L.flame.scale.set(.8,b*(1.1+.25*Math.sin(T*50)),.8); L.nozGlow.visible=b>.05; L.nozGlow.material.opacity=.7*b; O.pw.set(...JETS.map((q,j)=>Math.max(0,jet(j,s.pt)))); const fl=s.ph==='land'&&!s.down; O.under.visible=O.line.visible=fl; O.under.position.set(s.x,g0+.3,s.z); O.line.position.set(s.x,s.y-FOOT,s.z); O.line.scale.y=Math.max(.1,s.y-FOOT-g0); O.mark.visible=O.mk2.visible=fl; O.mark.scale.setScalar(1+.05*Math.sin(T*4)); const h=s.y-FOOT-g0; O.shade.position.set(s.x-SUN.x*h*.6,ground(s.x-SUN.x*h*.6,s.z-SUN.z*h*.6)+.22,s.z-SUN.z*h*.6); O.shade.material.opacity=.55*sst(40,2,h); if(b>.3&&h<9&&Math.random()<dt*50) puff(s.x+(Math.random()-.5)*3,g0+.3,s.z+(Math.random()-.5)*3,2,Math.random()<.6?4:0,5);
    const hi=sst(4,50,h), D=lerp(17,31,hi)*(big()?1.18:1), P=V3(s.x-D*.30,s.y+lerp(4.5,13,hi),s.z+D); P.y=Math.max(P.y,ground(P.x,P.z)+2.5); if(s.ph==='off'){ P.set(PAD.x-9,ground(PAD.x-9,PAD.z+24)+4,PAD.z+24); } if(!O.init) O.cam.copy(P); else O.cam.lerp(P,e(3)); O.look.lerp(P3a.set(s.x+2,s.y-lerp(.5,9,hi),s.z-4),e(5)); c.position.copy(O.cam); O.sky.position.copy(O.cam); }
  else if(s.ph==='crack'){ subPose(O,dt,T); const g=gust(s.pt); O.pw.set(Math.max(0,g),Math.max(0,g)*.8,Math.max(0,g)); O.jp.forEach((q,i)=>q.set(mid(s.y-16)+(i-1)*1.2,s.y-24,(i-1)*2.5)); O.rope.position.set(s.x,s.y+2.15,0); const Y=12-s.y; O.rope.scale.y=Y; O.rope.rotation.z=Math.atan2(s.x,Y); U.sv.value=.5*Math.exp(s.y*.03)+.03; O.sea.visible=s.y<-60; const P=V3(lerp(s.x,mid(s.y+2),.55),s.y+3.4,big()?11.8:9.4); if(!O.init) O.cam.copy(P); else O.cam.lerp(P,e(7)); O.look.lerp(P3a.set(lerp(s.x,mid(s.y-6),.35),s.y-(big()?2.6:1.6),0),e(8)); c.position.copy(O.cam); fov=big()?60:62; }
  else { subPose(O,dt,T); const f=V3(Math.sin(s.a)*Math.cos(s.p),Math.sin(s.p),Math.cos(s.a)*Math.cos(s.p)); const hk=s.enter||s.mode==='home'; O.rope.visible=true; if(hk){ O.rope.position.set(s.x,s.y+(s.p>0?1.95:2.1)*Math.abs(Math.sin(s.p))+.5*Math.cos(s.p),s.z); O.rope.scale.y=Math.max(.1,12-s.y); } else { O.rope.position.set(0,-5.6,0); O.rope.scale.y=17; } O.hook.visible=!hk; O.bea.visible=!hk; O.bea.material.opacity=.35+.6*Math.max(0,Math.sin(T*3))**6; O.arm.visible=s.mode==='rock'; O.arm.position.z=s.cutOn?.35+Math.sin(T*40)*.03:.1*Math.min(1,s.mt);
    if(s.ping){ const p=s.ping; U.sp.value.set(p.x,p.y,p.z); U.sr.value=p.t*24; U.sk.value=sst(4.4,2.6,p.t); } else U.sk.value=0;
    if(hk){ O.cam.lerp(P3a.set(3.2,-9.6,6.2),e(3)); O.look.lerp(P3a.set(s.x,s.y+.2,s.z),e(5)); O.back=1; }
    else { const cp=s.p, side=s.mode==='rock'?.8:0, ca=s.a+side, D=s.mode==='rock'?5.6:6.6, bx=-Math.sin(ca)*Math.cos(cp*.8), bz=-Math.cos(ca)*Math.cos(cp*.8), by=-Math.sin(cp*.8), u=1.6; let d=1.4; for(let q=1.4;q<=D;q+=.3){ const x=s.x+bx*q, y=s.y+by*q+u*Math.min(1,q/2.5), z=s.z+bz*q; if(!inside(x,y,z,.42)||VENTS.concat(DEAD).some(o=>y<o.top+.4&&hyp(o.x-x,o.z-z)<o.r*1.3+.4)) break; d=q; } O.d=O.d==null||O.back?d:O.d+(d-O.d)*e(d<O.d?14:2.5); const X=s.x+bx*O.d, Z=s.z+bz*O.d; let Y=s.y+by*O.d+u*Math.min(1,O.d/2.5); const hi=ice(X,Z)-.42, lo=bed(X,Z)+.42; if(hi>lo) Y=clamp(Y,lo,hi); if(!O.init) O.cam.set(X,Y,Z); else O.cam.lerp(P3a.set(X,Y,Z),e(O.back?4:10)); if(O.back&&O.cam.distanceTo(P3a)<.6) O.back=0; O.look.lerp(P3a.set(s.x+f.x*3,s.y+f.y*3+.45,s.z+f.z*3),O.back?e(5):1); }
    c.position.copy(O.cam); }
  Q.bitsStep(O,dt,T); if(s.shake>.01){ c.position.x+=Math.sin(T*61)*.09*s.shake; c.position.y+=Math.cos(T*53)*.09*s.shake; } c.lookAt(O.look); if(O.n<2||Math.abs((O.fov||0)-fov)>.1){ O.fov=fov; c.fov=fov; c.updateProjectionMatrix(); } O.n++; O.init=1; c.updateMatrixWorld(true);
}
const P3a=V3();

/* ---------- the screen ---------- */
function mark(o,n,colr,at){ const s=at||S, W=K.W, H=K.H, SA=K.SA, p=K.proj(o.x,o.y,o.z), d=hyp(o.x-s.x,o.y-s.y,o.z-s.z), behind=p.z>1, px=behind?W-p.x:p.x, off=behind||px<26||px>W-26?px<W/2?-1:1:0, x=off?off<0?SA.l+34:W-SA.r-34:px, y=clamp(behind?H*.45:p.y,SA.t+(S.ph==='sea'?222:150),H*.62); ctx.strokeStyle=ctx.fillStyle=colr; ctx.lineWidth=2.5; ctx.beginPath(); if(off){ ctx.moveTo(x+off*14,y); ctx.lineTo(x-off*5,y-11); ctx.lineTo(x-off*5,y+11); ctx.closePath(); ctx.fill(); } else { const r=9; ctx.moveTo(x,y-r); ctx.lineTo(x+r,y); ctx.lineTo(x,y+r); ctx.lineTo(x-r,y); ctx.closePath(); ctx.stroke(); } const tx=n+' '+K.len(Math.round(d)); ctx.font='700 14px '+K.FONT; const w=ctx.measureText(tx).width/2+8; txt(tx,clamp(x,SA.l+w,W-SA.r-w),y-16,14,colr,'center',.95,700); }
const CARD={water:{n:'Hot water, sealed',f:'A spacecraft called Cassini found hydrogen in the spray of Enceladus. That points to hot water meeting rock, right here. On Earth, some microbes eat hydrogen.'},rock:{n:'A piece of the vent',f:'Hot water carries minerals out of the rock, and they pile up into towers. Cassini also caught tiny grains of silica, which form in water close to boiling.'}};
function cardHUD(){ const c=S.card, L=CARD[c.k], W=K.W, H=K.H, w=Math.min(W-32,big()?380:520), a=clamp(c.t*5,0,1); ctx.font='600 17px '+K.FONT; let ln=1, cur=''; for(const q of L.f.split(' ')){ const z=cur?cur+' '+q:q; if(cur&&ctx.measureText(z).width>w-36){ ln++; cur=q; } else cur=z; } const h=130+ln*21, x=(W-w)/2, y=(H-h)/2; ctx.globalAlpha=1; ctx.fillStyle='rgba(2,10,18,'+.55*a+')'; ctx.fillRect(0,0,W,H); ctx.fillStyle='#0b1620'; ctx.strokeStyle='#9fe0ff'; ctx.lineWidth=2; round(x,y,w,h,10); ctx.fill(); ctx.stroke(); txt(L.n,x+18,y+38,24,'#9fe0ff'); txtWrap(L.f,x+18,y+70,17,'#fbe9d0',w-36,'left',1,600); txt('Tap to go on',x+w/2,y+h-18,15,'#9fc4d0','center',.6+.4*Math.sin(c.t*4)); }
const fade=a=>{ if(a>0){ ctx.fillStyle='rgba(0,0,0,'+clamp(a,0,1)+')'; ctx.fillRect(0,0,K.W,K.H); } };
function gauge(L,rows){ const x0=K.SA.l+16, y0=K.SA.t+18, w=big()?146:166; ctx.fillStyle='rgba(3,12,22,.55)'; ctx.fillRect(x0-8,y0-13,w+16,L.length*27+rows.length*19+10); let y=y0; for(const [n,f,c] of L){ txt(n,x0,y+5,16,c); ctx.fillStyle='rgba(251,233,208,.18)'; ctx.fillRect(x0,y+10,w,6); ctx.fillStyle=c; ctx.fillRect(x0,y+10,w*clamp(f,0,1),6); y+=27; } rows.forEach((q,i)=>txt(q[0],x0,y+5+19*i,15,q[1],'left',1,600)); return w; }
function hud(){
  const s=S, W=K.W, H=K.H, SA=K.SA, bg=big(); if(G.mode==='results') return; if(s.next){ fade(s.out); return; }
  if(s.red>0){ const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.65); g.addColorStop(0,'rgba(255,60,80,0)'); g.addColorStop(1,'rgba(255,60,80,'+.5*s.red+')'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
  fade(s.fade); if(s.help){ K.helpHUD(s); return; } if(s.card){ cardHUD(); return; } if(s.ph==='land'&&s.pt<4){ const a=clamp(Math.min(s.pt*2,(4-s.pt)*2),0,1); txt('The Dark Ocean',W/2,H*.2,bg?38:34,'#fbe9d0','center',a,800); txt('Enceladus, moon of Saturn',W/2,H*.2+28,17,'#fbe9d0','center',a*.9); }
  if(s.st!=='go'||s.ph==='off'||s.enter||s.mode==='home') return; const T=[], dim='rgba(251,233,208,.8)', ok='#5dff8a', bad='#ff6f7d'; let w=0; const sp=K.test&&s.fps?[['Speed: '+Math.round(s.fps)+' pictures a second',s.fps>=50?ok:s.fps>=30?'#ffd23d':'#ff9a3c']]:[];
  if(s.ph==='land'){ const vh=hyp(s.vx,s.vz), v=K.speed(Math.abs(s.vy)), u=K.speed(vh); w=gauge([['Fuel '+Math.ceil(s.fuel)+'%',s.fuel/100,s.fuel<20?bad:'#ff9a3c']],[['Height '+K.len(Math.max(0,Math.round(s.h||0))),'#fbe9d0'],[(s.vy>0?'Up ':'Down ')+v[0]+' '+v[1],-s.vy>2*s.D.hit?bad:ok],['Sideways '+u[0]+' '+u[1],vh>1.5*s.D.hit?bad:ok]].concat(sp));
    if(!s.down||s.far) mark({x:PAD.x,y:ground(PAD.x,PAD.z)+1,z:PAD.z},'Marker','#5dff8a'); JETS.forEach((q,j)=>{ if(jet(j,s.pt)<0){ const p=K.proj(cx0(q.z),4,q.z); if(p.z<1&&p.x>20&&p.x<W-20) txt('Hiss',p.x,clamp(p.y,150,H*.7),16,'#ffc23d','center',.6+.4*Math.sin(s.pt*18)); } }); }
  else if(s.ph==='crack'){ w=gauge([['Hull '+Math.ceil(s.hull)+'%',s.hull/100,s.hull<35?bad:'#fbe9d0'],['Way down',s.y/DEEP,'#8fe9ff']],[['Cable '+K.len(Math.max(0,Math.round(-s.y))),'#fbe9d0']].concat(sp)); const g=gust(s.pt); if(g<0) txt('Gust coming',W/2,H*.62,22,'#ffc23d','center',.6+.4*Math.sin(s.pt*18)); else if(g>0) txt('Gust',W/2,H*.62,22,bad,'center',.9); }
  else { const f=s.bat/100, up=(s.tw||0)-(s.t0w==null?s.tw:s.t0w); if(s.pt-(s.twT||0)>1.2){ s.twT=s.pt; s.dw=up; s.t0w=s.tw; } const tw=s.tw||0; T.push([`Water ${tw<10?tw.toFixed(2):Math.round(tw)} °C`+(tw<8&&Math.abs(s.dw||0)>.004?s.dw>0?', warmer':', colder':''),tw>30?bad:tw>.2?'#ffb03a':dim],[s.water?'Hot water aboard':'Hot water: not yet',s.water?ok:dim],[s.rock?'Vent rock aboard':'Vent rock: not yet',s.rock?ok:dim]);
    const G1=[['Power '+Math.ceil(s.bat)+'%',f,f<.15?bad:f<.3?'#ffc23d':'#35e0c9'],['Hull '+Math.ceil(s.hull)+'%',s.hull/100,s.hull<35?bad:'#fbe9d0']]; if(s.heat>.02) G1.push([s.heat>.75?'Too hot':'Heat',s.heat,s.heat>.75?bad:'#ffb03a']); w=gauge(G1,T.concat(sp));
    if(s.known>s.t&&clamp((s.known-s.t)/2,0,1)>.05&&!s.mode){ mark({x:0,y:-5,z:0},'Cable','#5dff8a'); if(s.z>-44) mark({x:GAP.x,y:-20,z:GAP.z},'Gap in the rock','#8fd3ff'); else if(!s.water||!s.rock) for(const q of VENTS) if(hyp(q.x-s.x,q.z-s.z)<62) mark({x:q.x,y:q.top,z:q.z},'Something hot','#ffb03a'); }
    if(s.mode==='water'&&s.mt>1.2){ const q=s.v, p=K.proj(q.x,q.top+5.5,q.z), x=clamp(p.x,60,W-60), y=clamp(p.y,SA.t+170,H*.62), g=s.wd<1.9, cl=g?ok:'#ffc23d'; ctx.lineWidth=5; ctx.strokeStyle='rgba(251,233,208,.25)'; ctx.beginPath(); ctx.arc(x,y,46,0,TAU); ctx.stroke(); ctx.strokeStyle=cl; ctx.beginPath(); ctx.arc(x,y,46,-Math.PI/2,-Math.PI/2+TAU*s.wt); ctx.stroke(); txt(g?'Hold still':'Too far, come back',x,y+74,17,cl,'center'); }
    if(s.mode==='rock'&&s.mt>1.2){ const bw=bg?250:280, x=W/2-bw/2, y=bg?H*.64:H*.72; ctx.fillStyle='rgba(3,12,22,.72)'; ctx.fillRect(x-10,y-32,bw+20,84); txt('Rock',x,y-12,16,'#fbe9d0'); ctx.fillStyle='rgba(251,233,208,.2)'; ctx.fillRect(x,y-4,bw,8); ctx.fillStyle='#ffd23d'; ctx.fillRect(x,y-4,bw*clamp(s.cut,0,1),8); ctx.fillStyle='rgba(251,233,208,.2)'; ctx.fillRect(x,y+16,bw,14); ctx.fillStyle=s.heat>.75?bad:'#ffb03a'; ctx.fillRect(x,y+16,bw*s.heat,14); txt(s.jam>0?'Cooling down':'Heat',x,y+46,14,'#fbe9d0'); } }
  if(s.sk){ ctx.strokeStyle='rgba(251,233,208,.5)'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(s.sk.x,s.sk.y,50,0,TAU); ctx.stroke(); ctx.fillStyle='rgba(251,233,208,.4)'; ctx.beginPath(); ctx.arc(s.sk.cx,s.sk.cy,22,0,TAU); ctx.fill(); } else if(s.pt<14&&!s.mode&&!(s.down&&!s.far)){ const x=SA.l+(bg?84:96), y=H-SA.b-(bg?110:86); ctx.strokeStyle='rgba(251,233,208,.35)'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(x,y,44,0,TAU); ctx.stroke(); txt(s.ph==='sea'?'Drive':'Slide',x,y+5,15,'#fbe9d0','center',.7); if(s.ph==='sea') txt('Drag here to steer',W*(bg?.7:.75),H*(bg?.36:.3),15,'#fbe9d0','center',.6); }
  for(const b of btns()){ const on=s.bt&&s.bt.k===b.k; ctx.globalAlpha=1; ctx.fillStyle=on?'rgba(251,233,208,.35)':'rgba(3,12,22,.6)'; ctx.strokeStyle=b.c; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,TAU); ctx.fill(); ctx.stroke(); const pr=b.t.split(' '), z=b.r>38?17:14; if(pr.length>1){ txt(pr[0],b.x,b.y-2,z,b.c,'center'); txt(pr.slice(1).join(' '),b.x,b.y+16,z,b.c,'center'); } else txt(b.t,b.x,b.y+5,z,b.c,'center'); }
  { const h=K.helpAt(); ctx.fillStyle='rgba(3,12,22,.6)'; ctx.strokeStyle='#8fe9ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(h.x,h.y,h.r,0,TAU); ctx.fill(); ctx.stroke(); txt('?',h.x,h.y+6,18,'#8fe9ff','center'); }
  if(s.msgT>0){ const a=clamp(s.msgT*2,0,1); ctx.font='700 18px '+K.FONT; txtWrap(s.msg,W/2,bg?SA.t+150:SA.t+34,18,'#ffd98a',bg?W-48:Math.min(W-2*(w+90),520),'center',a,700); }
}
const HOW={
 h_dkland:{t:'Landing beside the jets',s:'Enceladus pulls so gently that everything happens slowly.',r:[['stick','Drag to slide the ship. Let go and it slows down by itself.'],['dkburn','Hold Burn to slow the fall. Touch down gently and without sliding.'],['dkjet','Jets hiss before they blow, and push the ship away. Wait, or go around.'],['dkmark','Land close to the green marker, but not in the crack.']]},
 h_dkcrack:{t:'Down the crack',s:'Pike hangs on a cable, nose down.',r:[['dkcable','Hold Lower to go down. Let go to stop.'],['stick','Drag left and right to stay off the walls.'],['dkjet','Gusts come up from below. When you hear the hiss, stop and wait.']]},
 h_dksea:{t:'The dark ocean',s:'No sunlight has ever been here. Power is your timer.',r:[['stick','Drag on the left to drive and turn. Drag on the right to point the nose.'],['dvping','Lights show a little, very clearly. Sonar draws the whole place for a moment.'],['dkwarm','Watch the water temperature. It rises on the way to the vents.'],['dkvent','Take hot water from above a vent, and cut rock from its side. Leave before Pike overheats.'],['dkhome','Ping to find the cable again, then hook on.']]}};
const ICONS={
 dkburn:(c,x,y,s,T,L,D)=>{ L('#fbe9d0',5,[-.4,-.1],[-.25,-.6],[.25,-.6],[.4,-.1],[-.4,-.1]); L('#fbe9d0',4,[-.4,-.1],[-.75,.35]); L('#fbe9d0',4,[.4,-.1],[.75,.35]); c.fillStyle='#ff9a3c'; c.beginPath(); c.moveTo(x-.2*s,y); c.lineTo(x+.2*s,y); c.lineTo(x,y+(.6+.2*Math.sin(T*9))*s); c.fill(); },
 dkjet:(c,x,y,s,T,L,D)=>{ L('#8fd3ff',7,[-.95,.75],[-.18,.75]); L('#8fd3ff',7,[.18,.75],[.95,.75]); for(let i=0;i<7;i++){ const k=(T*.6+i/7)%1; c.globalAlpha=1-k; D('#dff4ff',Math.sin(i*2.4)*.45*k,.7-1.5*k,.08+.1*k); } c.globalAlpha=1; },
 dkmark:(c,x,y,s,T,L,D,B,O)=>{ L('#8fd3ff',6,[.55,-.9],[.4,-.2],[.62,.3],[.45,.9]); O('#5dff8a',-.25,0,.5+.05*Math.sin(T*4),4); D('#5dff8a',-.25,0,.1); },
 dkcable:(c,x,y,s,T,L,D)=>{ const k=(T*.4)%1; L('#8fd3ff',6,[-.7,-.95],[-.5,0],[-.7,.95]); L('#8fd3ff',6,[.7,-.95],[.5,0],[.7,.95]); L('#ffd23d',3,[0,-.95],[0,-.5+.7*k]); D('#fbe9d0',0,-.3+.7*k,.2); },
 dkwarm:(c,x,y,s,T,L,D)=>{ const k=.5+.4*Math.sin(T*1.4); L('#fbe9d0',9,[0,-.8],[0,.4]); D('#ffb03a',0,.55,.28); L('#ffb03a',5,[0,.5],[0,.5-1.1*k]); },
 dkvent:(c,x,y,s,T,L,D)=>{ c.fillStyle='#cfc8b4'; c.beginPath(); c.moveTo(x-.5*s,y+.9*s); c.lineTo(x-.2*s,y-.1*s); c.lineTo(x+.2*s,y-.1*s); c.lineTo(x+.5*s,y+.9*s); c.fill(); for(let i=0;i<5;i++){ const k=(T*.4+i/5)%1; c.globalAlpha=1-k; D('#ffd9a0',Math.sin(i*2+k*4)*.22,-.15-.75*k,.08+.12*k); } c.globalAlpha=1; },
 dkhome:(c,x,y,s,T,L,D)=>{ L('#ffd23d',4,[0,-.95],[0,.2]); D('#5dff8a',0,.35,.16+.07*Math.sin(T*4)); }
};
return {start,step,build,update,hud,down,move,up,letAll,stars,goals,resultHTML,info,facts,HOW,ICONS,load(){ },ready:()=>true,failed:()=>false,setTime(){},get s(){ return S; },clear(){ S=null; GL.dvO=null; },busy:()=>!!S&&(S.st!=='go'||!!S.help||!!S.card||S.ph!=='sea'||S.msgT>0),
  api:{ground,cx0,cw,jet,JETS,PAD,mid,half,gust,DEEP,VENTS,DEAD,GAP,heatAt,action,act,ping,part,ice,bed,light,FOOT}};
};
