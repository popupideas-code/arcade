/* Drill for a core. Hold and pull down to push. Every material wants its own touch, and you can hear and see it. */
'use strict';
const DEPTH=5.5, CELLS=40, HOLE=.105;
/* p: the push it likes, tol: how far off is fine, sp: speed, ht: heat, wr: wear, cl: how fast chips pile up, gr: how often it grabs, ham: speed with the hammer (0 shatters it), tn: pitch */
const MATS={
 dust:{n:'Loose dust',t:0,p:.24,tol:.2,sp:.34,ht:.02,wr:.0,cl:.26,gr:0,ham:.8,tn:.5},
 soil:{n:'Packed soil',t:1,p:.42,tol:.17,sp:.21,ht:.06,wr:.01,cl:.24,gr:0,ham:1.1,tn:.62},
 strata:{n:'Layered rock',t:2,p:.56,tol:.15,sp:.15,ht:.1,wr:.02,cl:.17,gr:.05,ham:1.2,tn:.9},
 basalt:{n:'Hard lava rock',t:3,p:.8,tol:.15,sp:.062,ht:.15,wr:.035,cl:.09,gr:.05,ham:2.5,tn:1.35},
 rubble:{n:'Broken rock',t:4,p:.46,tol:.17,sp:.125,ht:.09,wr:.03,cl:.16,gr:.42,ham:1.1,tn:.8},
 ice:{n:'Ice',t:5,p:.36,tol:.15,sp:.19,ht:.13,wr:.008,cl:.18,gr:0,ham:0,tn:1.7},
 clay:{n:'Sticky clay',t:6,p:.4,tol:.17,sp:.18,ht:.06,wr:.005,cl:.42,gr:.04,ham:.9,tn:.45},
 vein:{n:'Crystals',t:7,p:.22,tol:.13,sp:.085,ht:.07,wr:.02,cl:.08,gr:0,ham:0,tn:2.2},
 slab:{n:'Lava plates',t:8,p:.68,tol:.15,sp:.1,ht:.12,wr:.03,cl:.12,gr:.16,ham:2,tn:1.1}
};
const DW={
 moon:{id:0,name:'Moon',g:1.62,air:0,wind:0,cool:.5,time:95,par:62,s1:'#050506',s2:'#000002',g1:'#5c5a57',g2:'#8d8a85',fog:0,amb:.62,dust:'#8e8a84',glow:'#000000',col:'#cfc9bd',
  twist:'There is no air here to cool the bit, so it stays hot for longer.',
  seq:['dust','soil','rubble','basalt','vein','soil','basalt'],c:{dust:['#8b8782','#5f5c59'],soil:['#76726d','#4a4745'],rubble:['#a7a29a','#5d5955'],basalt:['#4c4a4b','#2f2e31'],vein:['#e08a3c','#8c3a1c']},
  find:{n:'Orange volcanic glass',r:'Rare',f:'Apollo 17 found orange soil in 1972. It is made of tiny glass beads from a volcanic fountain more than 3 billion years ago.'},
  fact:'Apollo 15’s crew drilled about 2.4 meters down, then had to wrench the stuck core out of the ground with their shoulders.'},
 mars:{id:1,name:'Mars',g:3.72,air:.5,wind:1,cool:1,time:95,par:60,s1:'#b98d68',s2:'#8a6a55',g1:'#7d4427',g2:'#a8683f',fog:.022,amb:.66,dust:'#b8703f',glow:'#000000',col:'#ff9c5a',
  twist:'Wet clay packs the drill fast. Lift often to clear it.',
  seq:['dust','strata','clay','rubble','vein','strata','basalt'],c:{dust:['#b06a3c','#7c4122'],strata:['#c08a5c','#7a452a'],clay:['#a8876a','#6f5340'],rubble:['#b5764c','#5e3624'],vein:['#f5ead8','#c9b48e'],basalt:['#5e4a42','#33292a']},
  find:{n:'Gypsum vein',r:'Rare',f:'Opportunity found a bright vein of gypsum in 2011. Water once ran through cracks in the rock and left it behind.'},
  fact:'Perseverance collects rock cores about the size of a stick of chalk and seals each one in its own tube.'},
 enc:{id:2,name:'Enceladus',g:.113,air:0,wind:0,cool:1.3,time:95,par:54,s1:'#04060b',s2:'#000003',g1:'#b9c9d4',g2:'#e8f1f6',fog:0,amb:.6,dust:'#d8e8f2',glow:'#3aa6ff',col:'#a9e4ff',
  twist:'A hot bit melts the ice. Stop while it is hot and the water freezes around the drill.',
  seq:['dust','ice','rubble','ice','vein','ice'],c:{dust:['#e4eef4','#aebfcc'],ice:['#2f6f96','#9ed0e6'],rubble:['#cfe2ec','#6d95ab'],vein:['#fff1cf','#d9b36a']},
  find:{n:'Sea salt crystals',r:'Rare',f:'Cassini flew through the icy spray of Enceladus and found salt in it. That is strong evidence of a salty ocean below.'},
  fact:'Nobody has drilled on Enceladus yet. Its gravity is so weak that a real drill would have to be anchored to the ice.'},
 venus:{id:3,name:'Venus',g:8.87,air:6,wind:.3,cool:.55,time:78,par:62,s1:'#c07a2c',s2:'#7e4a18',g1:'#3f342b',g2:'#6b5641',fog:.05,amb:.6,dust:'#7a5c3a',glow:'#000000',col:'#ffc061',
  twist:'It is 465 °C outside. The drill cooks if you take too long.',
  seq:['soil','slab','basalt','vein','slab','soil'],c:{soil:['#6d5236','#3c2d20'],slab:['#7b6650','#3f3730'],basalt:['#4b3f36','#241f1e'],vein:['#d8c25a','#7d6a24']},
  find:{n:'Pyrite crystals',r:'Possible',f:'Scientists have suggested that pyrite, or fool’s gold, could help explain why some Venus mountains look so bright on radar.'},
  fact:'The Soviet lander Venera 13 drilled into Venus in 1982 and kept working for 127 minutes before the heat won.'}
};
const Drill=(()=>{
  let g=null; const M=MATS;
  function layout(r,w){ const n=w.seq.length, s=w.seq.map((k,i)=>({k,h:(k==='vein'?.3:k==='basalt'?.62:k==='dust'?.5:.85)*(.8+r()*.45)})); // the first layer stays on top, the rest is shuffled a little
    const mid=s.slice(1); for(let i=mid.length-1;i>0;i--){ const j=Math.max(0,i-Math.floor(r()*3)); if(mid[i].k!==mid[j].k) [mid[i],mid[j]]=[mid[j],mid[i]]; } const a=[s[0],...mid].filter((l,i,q)=>!i||q[i-1].k!==l.k); const tot=a.reduce((v,l)=>v+l.h,0); let y=0; return a.map(l=>{ const m=M[l.k], c=w.c[l.k], o={k:l.k,m,t:m.t,y,h:l.h*DEPTH/tot,c:c[0],d:c[1],off:(r()-.5)*.1}; y+=o.h; o.y1=y; return o; }); }
  function start(wk,seed){ const w=DW[wk], r=rngOf(seed); g={wk,w,r,seed,ly:layout(r,w),d:0,cam:0,p:0,tp:0,lift:0,spin:0,spd:0,heat:wk==='venus'?.25:0,wear:0,clog:0,tq:0,tr:[],q:new Float32Array(CELLS).fill(1),qa:new Float32Array(CELLS),qb:new Float32Array(CELLS),ham:false,gb:0,gn:3+r()*3,jam:null,jams:0,eased:0,t:0,ph:'run',pt:0,parts:[],pile:0,shake:0,msg:null,fro:0,snd:0,hs:0,lay:0,said:{},lead:.02}; resize(); g.view0=1; say(w.twist,5.5); return g; }
  function resize(){ DGL.scale=Math.min(W,H*.62,600); DGL.surfY=Math.round(Math.max(H*.27,SAT+206)); if(g&&DGL.ok) DGL.bake(g.w,g.ly.concat({t:g.ly[g.ly.length-1].t,y:DEPTH+.12,c:g.ly[g.ly.length-1].d,d:'#1a1716'}),g.seed); }
  function say(s,t,col){ g.msg={s,t:t||2.2,col:col||INK,a:0}; }
  const at=d=>g.ly.find(l=>d<l.y1)||g.ly[g.ly.length-1], ideal=l=>l.m.p+l.off*(l.m.ham===0?.5:1);
  const HB=()=>({x:W-62,y:H-SAB-66,r:38});
  let ptr=null;
  function down(x,y,id){ if(!g) return; if(g.ph==='core') return; const h=HB(); if(g.jam){ ptr={id,x,y,cx:x,cy:y}; return; } if(Math.hypot(x-h.x,y-h.y)<h.r+12){ hammer(); return; } if(ptr) return; ptr={id,x,y,cx:x,cy:y}; }
  function move(x,y,id){ if(ptr&&ptr.id===id){ ptr.cx=x; ptr.cy=y; if(g.jam) wiggle((x-ptr.x)/90); } }
  function up(x,y,id){ if(ptr&&ptr.id===id) ptr=null; }
  function hammer(){ g.ham=!g.ham; tone(g.ham?300:200,.08,'square',.06); if(g.ham&&at(g.d).m.ham===0) say('The hammer will shatter this',1.6,CORAL); }
  const RNG=()=>Math.min(190,H*.26);
  function wiggle(v){ const j=g.jam; v=clamp(v,-1,1); const o=j.a; j.a=v; if(Math.abs(v)>.8&&Math.sign(v)!==j.last){ j.last=Math.sign(v); j.n++; thunk(1); buzz(30); g.shake=.5; for(let i=0;i<10;i++) chip(true); if(j.n>=j.need){ g.jam=null; ptr=null; g.clog=Math.min(g.clog,.25); g.tq=0; g.heat=Math.min(g.heat,.7); g.gn=5; say('Free!',1.4,GREEN); chime(2); } } }
  function jam(why,need){ g.jams++; g.jam={a:0,last:0,n:0,need:need||6,why}; g.p=0; g.ham=false; ptr=null; g.shake=1; tone(90,.5,'sawtooth',.16,40); hiss(.3,500,1,.25); buzz(200); mark(-.35,2); }
  /* damage or credit for the piece of core at the bit */
  function mark(v,n){ const c=clamp(Math.floor(g.d/DEPTH*CELLS),0,CELLS-1); for(let i=Math.max(0,c-(n||1)+1);i<=c;i++) g.q[i]=clamp(g.q[i]+v,0,1); }
  function chip(big){ const w=g.w; if(g.parts.length>260) return; const s=DGL.scale, l=at(g.d), a=Math.random(), side=Math.random()<.5?-1:1; g.parts.push({x:W/2+side*HOLE*s*(.6+.6*Math.random()),y:DGL.surfY-2,vx:side*(14+a*70)*(w.g<1?.6:1),vy:-(26+Math.random()*(big?120:74))*(w.g<1?.8:1),r:.7+Math.random()*Math.random()*(big?4.5:2.6),c:Math.random()<.6?l.c:l.d,l:0,a:Math.random()*6,va:(Math.random()-.5)*9,m:w.air&&Math.random()<.5}); }
  function step(dt,keys){ if(!g) return; const w=g.w; g.pt+=dt; if(g.msg){ g.msg.a+=dt; if(g.msg.a>g.msg.t) g.msg=null; } parts(dt); g.shake*=Math.exp(-dt*5);
    if(g.ph==='pull'){ g.lift+=dt*(1.2+g.pt*4); g.spin+=dt*3; g.heat*=Math.exp(-dt); if(g.pt>1.5){ g.ph='core'; g.pt=0; g.rev=0; } return; }
    if(g.ph==='core'){ const o=g.rev; g.rev=Math.min(1,g.pt/2.6); const b=Math.floor(g.rev*CELLS); if(Math.floor(o*CELLS)!==b&&b/CELLS<=g.d/DEPTH+.02&&b<=CELLS) tone(280+g.q[Math.min(b,CELLS-1)]*360,.05,'triangle',.05); if(g.pt>3.3&&!g.done){ g.done=true; finish(); } return; }
    g.t+=dt; const l=at(g.d), m=l.m, id=ideal(l); let tp=0; if(!g.jam){ if(ptr) tp=clamp(.3+(ptr.cy-ptr.y)/RNG(),.04,1); if(keys.ArrowDown||keys.Space){ g.kp=clamp((g.kp||.3)+((keys.ArrowDown?1:0)-(keys.ArrowUp?1:0))*dt*.7,.05,1); tp=g.kp; } else g.kp=Math.max(.3,(g.kp||.3)-dt); } else { const k=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0); if(k) wiggle(k); }
    if(g.jam){ g.p=0; g.spd*=Math.exp(-dt*9); g.tq=lerp(g.tq,.95,dt*4); g.heat=Math.max(0,g.heat-dt*.03); }
    else { g.p+=(tp-g.p)*(1-Math.exp(-dt*10)); const on=g.p>.06; g.spd+=((on?1-.35*Math.max(0,g.p-id)*2:.75)-g.spd)*(1-Math.exp(-dt*6)); g.lift+=((on?0:.13)-g.lift)*(1-Math.exp(-dt*(on?16:6)));
      const e=(g.p-id)/m.tol, good=Math.abs(e)<1, ham=g.ham&&on; let rt=0, tq=.1;
      if(on){ const f=e<0?clamp(g.p/id,0,1):Math.max(.2,1-(g.p-id)*2.1); rt=m.sp*1.3*f*(1-.75*sst(.45,1,g.clog))*(1-.5*g.wear)*(ham?(m.ham||1.5):1); if(g.lift>.03) rt=0;
        g.heat+=dt*(m.ht*.8*(ham?1.35:1)*(.5+f*.5)+Math.max(0,e-1)*.17+(g.clog>.6?.14:0)+(m.t===3&&!ham&&e<-1?.06:0)); g.clog+=dt*m.cl*(.35+f); g.wear+=dt*(m.wr*.7*(1+Math.max(0,e-1)*1.6)*(ham&&m.ham>1.5?.75:1)+(g.heat>.8?.05:0));
        const c=clamp(Math.floor(g.d/DEPTH*CELLS),0,CELLS-1); g.qa[c]+=dt; if(e>1) g.q[c]-=dt*(m.ham===0?.75:.3)*Math.min(e-.7,2)*rt/.12; if(ham&&m.ham===0) g.q[c]-=dt*1.6; if(g.heat>.85) g.q[c]-=dt*.35; g.q[c]=clamp(g.q[c],0,1);
        tq=.16+g.p*.35+Math.max(0,e-1)*.12+g.clog*.2+(Math.random()-.5)*(good?.03:.14); if(ham) tq+=.08*Math.random();
        /* a loose stone grabs the bit: ease off at once or it jams */
        if(m.gr&&!g.gb&&(g.gn-=dt*(m.gr*2.6))<=0){ g.gb=1.15; tone(120,.3,'sawtooth',.13,70); buzz(60); if(!g.said.gb){ g.said.gb=1; say('It grabs! Ease off!',1.8,AMBER); } }
      } else { g.clog=Math.max(0,g.clog-dt*1.15); g.heat-=dt*.36*w.cool; if(w.id===2&&g.heat>.5){ g.fro+=dt; if(g.fro>1.3){ g.fro=0; g.heat=.2; jam('The meltwater froze around the drill',5); g.frost=1; } } else g.fro=Math.max(0,g.fro-dt*2); }
      if(on) g.fro=0; g.frost=Math.max(0,(g.frost||0)-dt*.2);
      if(g.gb>0){ g.gb-=dt; tq=.6+.35*(1.15-g.gb)/1.15+Math.random()*.08; g.shake=Math.max(g.shake,.5); if(g.p<Math.min(.17,id*.45)){ g.gb=0; g.gn=2.6+Math.random()*3; g.eased++; say('Nicely eased',1.1,GREEN); tone(880,.2,'triangle',.09); } else if(g.gb<=0){ g.gb=0; jam('A loose stone grabbed the bit',6); return; } }
      if(on) g.gb||(g.shake=Math.max(g.shake,(ham?.32:.05)+Math.max(0,e-1)*.16)); if(g.clog>=1){ g.clog=1; g.ct=(g.ct||0)+dt; if(g.ct>1){ g.ct=0; jam('Packed solid with chips',5); return; } } else g.ct=0;
      if(w.id===3) g.heat+=dt*(.01+g.t*.0008); g.heat=clamp(g.heat,0,1.02); if(g.heat>1){ g.heat=.72; g.wear+=.24; mark(-.5,2); g.shake=1; hiss(.5,2600,1,.3,600); say('The bit is burning up!',2,CORAL); buzz(120); }
      g.tq+=(clamp(tq,0,1)-g.tq)*(1-Math.exp(-dt*14)); g.good=on&&good; const o=at(g.d); g.d=Math.min(DEPTH,g.d+rt*dt); const nl=at(g.d); if(nl!==o){ hiss(.12,900,1,.16); buzz(20); g.lay=1; if(nl.k==='vein'){ say('Crystals! Go gently',2.2,GOLD); tone(1568,.5,'triangle',.07); tone(2093,.6,'triangle',.05,0,.1); } }
      if(on){ g.pile=Math.min(1,g.pile+rt*dt/DEPTH*1.3); if(Math.random()<dt*(18+rt*260)) chip(ham); } }
    g.wear=clamp(g.wear,0,1); g.spin+=dt*g.spd*(g.jam?0:15); g.lay=Math.max(0,g.lay-dt*1.5); if(g.jam) g.spin+=0; if((g.tt=(g.tt||0)-dt)<=0){ g.tt=.045; g.tr.push(g.tq); if(g.tr.length>60) g.tr.shift(); } sound(dt,l);
    const cy=Math.max(0,g.d-(H-DGL.surfY)/DGL.scale*.40); g.cam+=(cy-g.cam)*(1-Math.exp(-dt*3)); coach(l,id);
    if(g.d>=DEPTH) end('bottom'); else if(g.wear>=1) end('bit'); else if(g.t>=w.time) end('time'); }
  function coach(l,id){ if(g.msg||g.jam) return; const s=g.said, on=g.p>.06, e=(g.p-id)/l.m.tol; if(!s.a){ if(!on&&!ptr){ g.hint='Hold, then pull down to push harder'; return; } s.a=1; } g.hint=''; if(g.clog>.72) g.hint='Let go to clear the chips'; else if(g.heat>.74) g.hint='Too hot. Let go to cool it'; else if(on&&e>1.15) g.hint='Grinding. Ease off'; else if(on&&e<-1.3) g.hint='Barely biting. Push harder'; else if(on&&(l.k==='basalt'||l.k==='slab')&&!g.ham&&!s.h){ g.hint='Hard rock. Try the hammer'; } if(g.ham&&l.m.ham>1.5) s.h=1; }
  function sound(dt,l){ if(!AC||(g.hs-=dt)>0) return; const m=l.m, on=g.p>.06&&!g.jam, f=(48+g.spd*52)*(1-.18*g.tq); if(g.jam){ g.hs=.2; tone(46,.18,'square',.035); return; } if(!on){ g.hs=.1; tone(f*1.25,.12,'triangle',.05); hiss(.1,700,1,.02+.06*g.clog); return; }
    const e=(g.p-ideal(l))/m.tol; if(g.ham){ g.hs=.066; hiss(.05,700*m.tn+300,1.4,.26); tone(74,.05,'square',.09); } else if(e>1){ g.hs=.05+Math.random()*.05; hiss(.07,1500*m.tn+Math.random()*900,2.5,.09+.05*Math.min(e,3)); tone(f*(1.6+Math.random()*.5),.07,'sawtooth',.045); } else { g.hs=.085; hiss(.11,420*m.tn+g.p*500,2.6,.055+.03*(1-Math.abs(e))); tone(f,.12,'triangle',.09); tone(f*(1.5),.12,'triangle',.03); if(m.t===7) tone(1800+Math.random()*900,.09,'sine',.012); } }
  function parts(dt){ const w=g.w, G=w.g*42; for(const p of g.parts){ p.l+=dt; p.vy+=G*dt; if(w.air){ const k=Math.exp(-dt*w.air*(p.m?3:1.1)); p.vx=p.vx*k+(1-k)*w.wind*(p.m?46:20); p.vy*=k; } p.x+=p.vx*dt; p.y+=p.vy*dt; p.a+=p.va*dt; const fl=DGL.surfY+2-g.pile*DGL.scale*.05*Math.max(0,1-Math.abs(p.x-W/2)/(DGL.scale*.3)); if(p.y>fl&&p.vy>0){ if(w.g<1&&Math.abs(p.vy)>4){ p.vy*=-.4; p.y=fl; } else p.dead=true; } if(p.l>(w.g<1?7:4)||p.y<-20) p.dead=true; } g.parts=g.parts.filter(p=>!p.dead); }
  function end(why){ if(g.ph!=='run') return; g.ph='pull'; g.pt=0; g.why=why; g.p=0; g.ham=false; ptr=null; g.hint=''; say(why==='bottom'?'Core cut. Bringing it up':why==='bit'?'The bit is worn out':'Out of time',2,why==='bottom'?GREEN:AMBER); if(why==='bottom') chime(3); else tone(220,.4,'triangle',.1,140); }
  const score=()=>{ const n=Math.ceil(g.d/DEPTH*CELLS); let s=0; for(let i=0;i<n;i++) s+=g.q[i]; return n?s/n:0; };
  function finish(){ const q=score(), v=g.ly.find(l=>l.k==='vein'); let got=0; if(v&&g.d>v.y1-.02){ let a=0,n=0; for(let i=Math.floor(v.y/DEPTH*CELLS);i<=Math.floor((v.y1-.01)/DEPTH*CELLS);i++){ a+=g.q[i]; n++; } got=a/n; } const bot=g.d>=DEPTH, st=(bot?1:0)+(q>=.75?1:0)+(bot&&q>=.88&&g.t<=g.w.par&&got>=.6?1:0);
    g.res={stars:st,title:bot?(st===3?'A perfect core':'Core secured'):g.d>DEPTH*.5?'A short core':'Barely a core',rows:[['Depth',Math.round(g.d/DEPTH*140)+' of 140 cm',bot],['Core in one piece',Math.round(q*100)+'%',q>=.75],['Time',Math.round(g.t)+' of '+g.w.par+' s',g.t<=g.w.par&&bot],['Jams',String(g.jams),!g.jams]],need:'Three stars: reach the bottom in '+g.w.par+' seconds, keep 88% of the core whole, and save the crystals.',find:got>=.6?g.w.find:null,miss:got>0&&got<.6?'The crystals broke up. Go gently through them next time.':'',fact:g.w.fact}; Shell.result(g.res); }
  function boxRect(){ const w=Math.min(W-28,620), h=Math.min(w*.72,H*.4); return [(W-w)/2,Math.max(SAT+70,H*.1),w,h]; }
  function draw(){ if(!g) return; const w=g.w, core=g.ph==='core', sk=cfgCalm?0:g.shake; const o={cam:g.cam+(sk?(Math.random()-.5)*sk*.012:0),dep:Math.max(.004,g.d),lift:Math.min(g.lift+(g.ham&&g.p>.06?Math.abs(Math.sin(clock*48))*.014:0),g.d+3),spin:g.spin+(g.jam?g.jam.a*.7:0)+(g.gb?Math.random()*.2:0),heat:g.heat,clog:g.clog,hole:HOLE,push:g.p>.06?1:.5,amb:w.amb,dark:1,wear:g.wear,frost:g.frost,dust:hex(at(g.d).c),glow:hex(w.glow),view:core?1:0,q:g.q,got:g.d/DEPTH,rev:g.rev||0,box:boxRect()}; DGL.frame(o);
    if(core){ const b=o.box; txt('Your core',b[0]+4,b[1]-12,22); txt('140 cm, top left to bottom right',b[0]+b[2]-4,b[1]-12,14,'rgba(251,233,208,.75)','right',500); return; }
    const s=DGL.scale, sy=DGL.surfY; rig(s,sy); for(const p of g.parts){ ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.a); ctx.globalAlpha=p.m?.35*Math.max(0,1-p.l/3):1; ctx.fillStyle=p.c; if(p.m){ ctx.beginPath(); ctx.arc(0,0,p.r*3.4,0,TAU); ctx.fill(); } else { ctx.beginPath(); ctx.moveTo(-p.r,-p.r*.5); ctx.lineTo(p.r*.3,-p.r); ctx.lineTo(p.r,p.r*.3); ctx.lineTo(-p.r*.2,p.r); ctx.fill(); ctx.fillStyle='rgba(255,255,255,.22)'; ctx.fillRect(-p.r*.5,-p.r*.7,p.r*.7,p.r*.5); } ctx.restore(); } ctx.globalAlpha=1;
    hud(s,sy); }
  /* the rig that stands over the hole */
  function rig(s,sy){ const R=HOLE*s, x=W/2, top=Math.max(SAT+40,sy-150), l=at(g.d), py=g.pile*s*.075; const met=(x0,x1,a,b)=>{ const q=ctx.createLinearGradient(x0,0,x1,0); q.addColorStop(0,a); q.addColorStop(.28,b); q.addColorStop(.5,'#83868e'); q.addColorStop(1,'#1a1b20'); return q; };
    ctx.fillStyle='rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x+34,sy-5,R*2.6,7,0,0,TAU); ctx.fill();
    for(const d of [-1,1]){ const g2=met(x+d*R*2.3-5,x+d*R*2.3+5,'#3b3d45','#c8ccd4'); ctx.strokeStyle='#17181d'; ctx.lineWidth=9; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(x+d*R*1.15,sy-74); ctx.lineTo(x+d*R*2.9,sy-6); ctx.stroke(); ctx.strokeStyle=g2; ctx.lineWidth=6; ctx.stroke(); ctx.fillStyle='#2b2d34'; rr(ctx,x+d*R*2.9-15,sy-9,30,9,3); ctx.fill(); ctx.fillStyle='#8f939c'; ctx.fillRect(x+d*R*2.9-14,sy-9,28,2); ctx.fillStyle=met(x+d*R*1.18-6,x+d*R*1.18+6,'#4a4d57','#e5e8ee'); ctx.fillRect(x+d*R*1.18-5,top,10,sy-top-20); ctx.fillStyle='rgba(0,0,0,.4)'; for(let y=top+8;y<sy-26;y+=11) ctx.fillRect(x+d*R*1.18-5,y,10,2); }
    /* string above the ground */
    const hy=lerp(top+24,sy-66,g.d/DEPTH)-g.lift*20+(g.ham&&g.p>.06?Math.abs(Math.sin(clock*48))*4:0); ctx.fillStyle=met(x-R*.55,x+R*.55,'#2c2e35','#c9ccd4'); ctx.fillRect(x-R*.55,hy+30,R*1.1,sy-hy-26); ctx.strokeStyle='#d5d8df'; ctx.lineWidth=3.5; for(let y=0;y<sy-hy-34;y++){ const ph=(y*.2*195/s*2+g.spin)%TAU; if(y%1===0){ const q=ph<0?ph+TAU:ph; if(q<Math.PI&&y%2===0){ ctx.fillStyle=`rgba(${170+60*Math.sin(q*1.3)|0},${174+60*Math.sin(q*1.3)|0},186,.9)`; ctx.fillRect(x-R*.88*Math.cos(q)-3,hy+32+y,6,2); } } }
    /* motor head */
    ctx.fillStyle='#101116'; rr(ctx,x-R*1.55-2,hy-22,R*3.1+4,56,8); ctx.fill(); ctx.fillStyle=met(x-R*1.55,x+R*1.55,'#a86a1c','#ffd489'); rr(ctx,x-R*1.55,hy-20,R*3.1,36,7); ctx.fill(); ctx.fillStyle=met(x-R*1.1,x+R*1.1,'#383a42','#d6d9e0'); rr(ctx,x-R*1.1,hy+14,R*2.2,18,4); ctx.fill(); ctx.fillStyle='rgba(0,0,0,.45)'; for(let i=0;i<5;i++) ctx.fillRect(x-R*1.1+i*R*.47,hy-14,R*.2,22); ctx.fillStyle=g.jam||g.gb?CORAL:g.good?GREEN:'#ffe0a0'; ctx.beginPath(); ctx.arc(x+R*1.3,hy-2,3.5,0,TAU); ctx.fill();
    /* the heap of cuttings */
    if(py>1){ const wd=s*.3*(.4+.6*g.pile); for(const d of [-1,1]){ const q=ctx.createLinearGradient(0,sy-py,0,sy); q.addColorStop(0,g.ly[Math.max(0,g.ly.indexOf(l)-0)].c); q.addColorStop(1,g.ly[0].d); ctx.fillStyle=q; ctx.beginPath(); ctx.moveTo(x+d*R*.95,sy+3); ctx.lineTo(x+d*R*1.05,sy-py*.7); ctx.quadraticCurveTo(x+d*(R*1.2+wd*.2),sy-py*1.15,x+d*(R*1.2+wd*.42),sy-py*.55); ctx.quadraticCurveTo(x+d*(R+wd*.8),sy-py*.1,x+d*(R+wd*1.1),sy+2); ctx.fill(); for(let i=0;i<26;i++){ const t=vn(i*7.3,d*3+9), z=vn(i*3.1,d*5+40)*py*.7*(1-t); ctx.fillStyle=i%2?'rgba(255,240,220,.22)':'rgba(0,0,0,.3)'; ctx.fillRect(x+d*(R*1.2+t*wd),sy-z,2+t*2,1.6); } } } }
  function bar(x,y,w,h,v,col,label,warn){ ctx.fillStyle='rgba(8,5,14,.62)'; rr(ctx,x-3,y-3,w+6,h+6,6); ctx.fill(); ctx.fillStyle='rgba(251,233,208,.14)'; rr(ctx,x,y,w,h,4); ctx.fill(); if(v>.01){ ctx.fillStyle=col; rr(ctx,x,y,Math.max(4,w*clamp(v,0,1)),h,4); ctx.fill(); } txt(label,x,y-8,15,warn?CORAL:INK,'left',600); }
  function hud(s,sy){ const w=g.w, l=at(g.d), y0=SAT+66, tl=Math.max(0,w.time-g.t);
    bar(14,y0+22,92,9,g.heat,g.heat>.74?CORAL:g.heat>.5?AMBER:GOLD,'Heat',g.heat>.74); bar(14,y0+60,92,9,g.clog,g.clog>.7?CORAL:'#d2a878','Chips',g.clog>.7); bar(14,y0+98,92,9,1-g.wear,g.wear>.7?CORAL:TEAL,'Bit',g.wear>.7); txt(Math.ceil(tl)+' s',W-16,y0+30,28,tl<12?CORAL:INK,'right',800);
    /* the hole as a column: what you passed and how well */
    const cx=W-34, cy=sy+30, ch=H-SAB-150-cy; ctx.fillStyle='rgba(8,5,14,.7)'; rr(ctx,cx-4,cy-4,24,ch+8,6); ctx.fill(); for(let i=0;i<CELLS;i++){ const d=(i+.5)/CELLS*DEPTH, z=cy+i/CELLS*ch, h=ch/CELLS+.6; if(d<g.d){ const q=at(d); ctx.fillStyle=q.k==='vein'?GOLD:q.c; ctx.fillRect(cx,z,16,h); if(g.q[i]<.62){ ctx.fillStyle='rgba(10,4,8,.85)'; ctx.fillRect(cx,z+h*.3,16,1.6); ctx.fillStyle=CORAL; ctx.fillRect(cx-3,z,2.5,h); } } } const by=cy+ch*g.d/DEPTH; ctx.fillStyle='#fff'; ctx.beginPath(); ctx.moveTo(cx-1,by); ctx.lineTo(cx-10,by-6); ctx.lineTo(cx-10,by+6); ctx.fill(); txt(Math.round(g.d/DEPTH*140)+' cm',cx-14,by+5,15,INK,'right',700);
    /* name of the layer when you enter it */
    if(g.d>.01) txt(l.m.n,16,sy+34,22,l.k==='vein'?GOLD:INK,'left',800,.75+.25*g.lay);
    /* torque trace */
    { const x=14, y=sy+46, ww=104, h=34; ctx.fillStyle='rgba(8,5,14,.5)'; rr(ctx,x,y,ww,h,6); ctx.fill(); ctx.strokeStyle=g.gb||g.jam?CORAL:g.good?GREEN:g.p>.06?AMBER:'rgba(251,233,208,.6)'; ctx.lineWidth=2.2; ctx.beginPath(); g.tr.forEach((v,i)=>{ const a=x+4+i/59*(ww-8), b=y+h-4-v*(h-8); i?ctx.lineTo(a,b):ctx.moveTo(a,b); }); ctx.stroke(); txt('Strain',x+4,y+h+16,13,'rgba(251,233,208,.8)','left',500); }
    /* the push lever sits under the thumb */
    const lx=ptr&&!g.jam?clamp(ptr.x-78,26,W-150):40, R=RNG(), ly=ptr&&!g.jam?ptr.y-.3*R:H-SAB-R-34; if(!g.jam){ const Z=v=>ly+v*R; ctx.fillStyle='rgba(8,5,14,.55)'; rr(ctx,lx-11,ly-8,22,R+16,11); ctx.fill(); if(guideOn){ const id=ideal(l), a=clamp(id-l.m.tol,0,1), b=clamp(id+l.m.tol,0,1); ctx.fillStyle=g.good?GREEN:'rgba(93,255,138,.42)'; rr(ctx,lx-6,Z(a),12,(b-a)*R,6); ctx.fill(); } const col=g.good?GREEN:g.p>.06?AMBER:INK; ctx.fillStyle=col; ctx.beginPath(); ctx.arc(lx,Z(g.p),13,0,TAU); ctx.fill(); ctx.strokeStyle='#12091f'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(lx-5,Z(g.p)-2); ctx.lineTo(lx,Z(g.p)+4); ctx.lineTo(lx+5,Z(g.p)-2); ctx.stroke(); if(!ptr) txt('Push',lx,ly-16,15,INK,'center',600); }
    const h=HB(), hard=l.m.ham>1.5, bad=l.m.ham===0; ctx.fillStyle=g.ham?(bad?CORAL:GOLD):'rgba(18,9,31,.78)'; ctx.strokeStyle=hard&&!g.ham?`rgba(255,210,61,${.6+.4*Math.sin(clock*6)})`:g.ham?'#fff':'rgba(251,233,208,.5)'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(h.x,h.y,h.r,0,TAU); ctx.fill(); ctx.stroke(); const ic=g.ham?'#12091f':INK; ctx.save(); ctx.translate(h.x,h.y-5); ctx.rotate(-.6+(g.ham&&g.p>.06?Math.sin(clock*40)*.18:0)); ctx.fillStyle=ic; ctx.fillRect(-2.5,-8,5,24); rr(ctx,-12,-15,24,10,2.5); ctx.fill(); ctx.restore(); txt(g.ham?'On':'Hammer',h.x,h.y+h.r+16,14,INK,'center',600);
    if(g.jam){ const j=g.jam, y=H-SAB-150, k=j.n/j.need; ctx.fillStyle='rgba(8,4,14,.78)'; rr(ctx,W/2-165,y-66,330,150,16); ctx.fill(); txt('Jammed',W/2,y-34,30,CORAL,'center',900); txt(j.why,W/2,y-12,16,INK,'center',500); const bx=W/2, bw=110; ctx.strokeStyle='rgba(251,233,208,.35)'; ctx.lineWidth=8; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(bx-bw,y+22); ctx.lineTo(bx+bw,y+22); ctx.stroke(); ctx.strokeStyle=TEAL; const sw=ptr?j.a:Math.sin(clock*4)*.6; for(const d of [-1,1]) if(d!==j.last){ ctx.fillStyle=TEAL; ctx.beginPath(); ctx.arc(bx+d*bw,y+22,13,0,TAU); ctx.fill(); } ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(bx+sw*bw,y+22,16,0,TAU); ctx.fill(); txt('Swipe left and right to rock it loose',W/2,y+60,16,INK,'center',600); ctx.fillStyle=TEAL; ctx.fillRect(W/2-165+16,y+72,298*k,5); }
    else if(g.gb){ txt('Ease off!',W/2,sy+140,38,CORAL,'center',900); } else if(g.msg) txtWrap(g.msg.s,W/2,sy+132,22,g.msg.col,Math.min(W-150,360),Math.min(1,g.msg.a*6,(g.msg.t-g.msg.a)*3)); else if(g.hint) txtWrap(g.hint,W/2,sy+132,22,GOLD,Math.min(W-150,360),1);
    if(g.gb||g.heat>.8){ const a=g.gb?.5:.35*(g.heat-.8)*5, G=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.65); G.addColorStop(0,'rgba(255,60,40,0)'); G.addColorStop(1,`rgba(255,60,40,${a})`); ctx.fillStyle=G; ctx.fillRect(0,0,W,H); } }
  return {start,step,draw,down,move,up,resize,key(k){ if(k==='KeyH') hammer(); },get g(){ return g; },ideal:()=>ideal(at(g.d)),at:()=>at(g.d),levels:Object.keys(DW).map(k=>({k,name:DW[k].name,sub:DW[k].twist}))};
})();
function txtWrap(s,x,y,size,col,w,a){ ctx.font='700 '+size+'px '+FONT; const L=[]; let c=''; for(const q of s.split(' ')){ const t=c?c+' '+q:q; if(ctx.measureText(t).width>w&&c){ L.push(c); c=q; } else c=t; } L.push(c); L.forEach((l,i)=>txt(l,x,y+i*size*1.12,size,col,'center',700,clamp(a,0,1))); }
