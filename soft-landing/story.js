/* The story (app only): the intro, the order of the missions, the short scenes between them and the chapter page.
   Everything it remembers sits in career.story next to the spoken lines, so it follows the player between devices.
   Nothing in here may hint at the ending before chapter 6. */
window.SLStory = X => {
'use strict';
const {G,GL,THREE,W,WBY,clamp,lerp,TAU} = X;
const CH=[
 {n:'A place to stand',m:['moon','hrover','hclimb']},
 {n:'When somebody calls',m:['station','eva','eva2','eva3','r_moon']},
 {n:'Old rocks',m:['bennu','ceres']},
 {n:'The red planet',m:['mars','rover','jezero','r_mars']},
 {n:'Far ice',m:['europa','enceladus','titan','r_titan']},
 {n:'The survey',m:['tshore']},
 {n:'Home',m:['earth'],home:1}
];
const PATH=CH.reduce((a,c)=>a.concat(c.m),[]), chOf=id=>CH.findIndex(c=>c.m.includes(id));
/* Control's lines. A line gets a voice once its clip voice/s_<key>.mp3 is recorded and its key is listed in CLIPS; until then it is text only. */
const CLIPS=new Set([]);
const LINE={
 in1:'Radio check. Can you hear me? Good.',
 in2:'That ship is all of ExoFall. One ship, one voice on the radio, and as of today, one pilot.',
 in3:'The big companies fly the easy jobs. We take what’s left. Stranded crews. Broken machines. Places nobody has mapped.',
 in4:'I called for help out here once. It was eleven hours before anyone answered. So we have one rule. When somebody calls, we answer.',
 in5:'Do this well, and we build a home down there. Then we go farther.',
 in6:'But first you have to land. Show me.',
 hired:'You’re hired. Don’t let it go to your head.',
 heron:'I left something out. We used to have two ships. Heron came down hard and went quiet. Take the rover, and go and get it talking.',
 fleet:'Look at that. We’re a fleet.',
 hadley:'Two people walked here in 1971. Go and see what they had to leave behind.',
 house:'That’s where the house goes. Give me a little time.',
 ch2:'The station has a small job for us. They always say small.',
 rmoon:'A crew is down, and the big companies are holding meetings. They called us. You know the rule.',
 ch3:'Somebody wants a handful of dust, and they’re paying for the whole trip. I like scientists.',
 ch4:'Mars next. Everyone wants to find something there. Make sure it’s really there first.',
 rmars:'There’s nobody else within fifty million kilometers. So it’s us.',
 ch5:'Out there the Sun is just a bright star. Bring a good radio.',
 ch6:'One last contract. Long flight, simple work. Honestly, it sounds a little dull.',
 home:'Come home. No jobs, no samples. Just you.',
 rule:'When somebody calls, we answer. I never thought to ask who else had that rule.',
 last:'Get some rest. Then come and find me. I think we should call back.'
};
/* scenes that play before a mission, the first time only. pic is img/st-<pic>.webp */
const BEFORE={
 hrover:[{k:'heron',pic:'rover'}], hclimb:[{k:'hadley',pic:'rille'}],
 station:[{k:'house',pic:'ridge'},{k:'ch2',pic:'station',ch:1}], r_moon:[{k:'rmoon',pic:'crew'}],
 bennu:[{k:'ch3',pic:'bennu',ch:2}], mars:[{k:'ch4',pic:'mars',ch:3}], r_mars:[{k:'rmars',pic:'storm'}],
 europa:[{k:'ch5',pic:'europa',ch:4}], tshore:[{k:'ch6',pic:'titan',ch:5}], earth:[{k:'home',pic:'earth',ch:6,at:'14% 40%'}],
 end:[{k:'rule',pic:'tower'},{k:'last',pic:'ridge'}]
};
const mem=()=>{ const c=X.career(); return c.story=c.story||{}; }, had=k=>mem()[k]||0, mark=(k,v)=>{ mem()[k]=v||had(k)+1; X.save(); };
const flown=id=>!!(((X.career().stars||{})[id]||0)&1), done=id=>flown(id)||!!had('sk_'+id);
const next=()=>PATH.find(id=>!done(id))||null;
/* the story has got as far as this mission, so it opens without stars */
const reached=id=>{ const i=PATH.indexOf(id), n=next(); return i>=0&&(!n||i<=PATH.indexOf(n)); };
const chNow=()=>{ const n=next(); return n?chOf(n):CH.length-1; }, chName=i=>CH[i].home?'Home':'Chapter '+(i+1);
const quote=(k,big)=>`<p class="say${big?' big':''}">“${LINE[k]}”</p>`;
function speak(k){ if(CLIPS.has(k)) X.say(LINE[k],'s_'+k,0,'info'); }

/* ---------- where the Story button leads ---------- */
function tap(){
  X.leave(); G.story=1; if(!had('x_intro')){ intro(); return; }
  const id=next(), q=(BEFORE[id||'end']||[]).filter(s=>!had('x_'+s.k)); if(q.length) scenes(q,()=>open(id)); else open(id);
}
function open(id){
  if(!id){ page(); return; }
  if(id==='moon'&&!G.seen){ X.tutorial(); return; }
  G.story=1; X.pick(id);
}
function page(){
  X.leave(); G.story=0; G.mode='story'; const n=next(), c=chNow(), over=!n;
  X.show(`<div class="screen"><div class="row"><button class="btn small" data-act="title">Title</button><div class="grow"></div><button class="btn small" data-act="play">All missions</button></div>
    <h2>${over?'The story so far':chName(c)}</h2>${over?'<p class="sub">You have flown it all. Every mission is open to fly again.</p>':`<p class="sub">${CH[c].home?'One flight left.':CH[c].n}</p>
    <button class="btn primary big launch" data-act="story">${had('x_intro')?'Next: '+WBY[n].name:'Start the story'}</button>`}
    ${CH.map((q,i)=>i>c?(q.home?'':`<div class="crow off"><span><b>Chapter ${i+1}</b></span></div>`):`<h3>${q.home?'Home':chName(i)+': '+q.n}</h3><div class="stack">${q.m.map(id=>{ const w=WBY[id], ok=done(id); return `<button class="up storyrow${id===n?' on':''}" ${ok?`data-act="pick" data-id="${id}"`:id===n?'data-act="story"':'disabled'}><span><b style="color:${w.color}">${w.name}</b><small>${flown(id)?'Done':ok?'Skipped. Tap to fly it':id===n?'Next':'Later'}</small></span><span class="px">${flown(id)?X.stars(id):''}</span></button>`; }).join('')}</div>`).join('')}
    ${had('x_intro')?'<button class="btn" data-act="intro">Watch the intro again</button>':''}</div>`);
}
const titleHTML=()=>{ const n=next(); return `<button class="btn primary big storybtn" data-act="story">Story<small>${!had('x_intro')&&n==='moon'?'Your first day':n?'Next: '+WBY[n].name:'Complete'}</small></button>`; };

/* ---------- results ---------- */
/* called with the result of a flight. was: the story mission before it */
function after(w,ok,was){
  if(was!==w.id||G.chal) return 0; if(!ok||!done(w.id)){ if(!ok) mark('f_'+w.id); return 0; } return 1;
}
const AFTER={moon:'hired'};
const resHTML=w=>`${w.id==='moon'&&X.logo?`<img class="storylogo" src="${X.logo}" alt="ExoFall">`:''}${AFTER[w.id]?quote(AFTER[w.id]):''}<button class="btn primary big" data-act="story">Continue the story</button>`;
const lostHTML=w=>w.id===next()&&had('f_'+w.id)>=3?'<button class="btn" data-act="storyskip">Skip this mission for now</button>':'';
function skip(){ const n=next(); if(n&&had('f_'+n)>=3){ mark('sk_'+n); tap(); } }
/* the very first flight is the guided one, and landing it counts */
function firstLanding(){
  const c=X.career(); c.stars.moon=(c.stars.moon||0)|1; c.flights++; c.wins++; X.save(); G.mode='results';
  X.show(`<div class="screen dim"><div class="grow"></div><div class="panel" style="border-color:${WBY.moon.color}"><h2 class="good">Touchdown</h2>${resHTML(WBY.moon)}</div></div>`);
}

/* ---------- scenes between missions ---------- */
let sc=null;
function scenes(list,then){
  G.mode='tale'; sc={kind:'still',list,i:0,then,t:0}; list.forEach(s=>{ new Image().src='img/st-'+s.pic+'.webp'; }); still();
}
function still(){
  const s=sc.list[sc.i]; sc.t=0; mark('x_'+s.k,1); speak(s.k);
  X.show(`<div class="screen tale" data-act="talenext"><div class="talepic" style="background-image:url(img/st-${s.pic}.webp)${s.at?';background-position:'+s.at:''}"></div><div class="taleshade"></div>
    ${s.ch?`<div class="talehead">${CH[s.ch].home?'':`<small>${chName(s.ch)}</small>`}<b>${CH[s.ch].n}</b></div>`:''}<div class="grow"></div><div class="taletext">${quote(s.k,1)}<span class="btn small">Continue</span></div></div>`);
}

/* ---------- the intro ---------- */
const SHOTS=[{k:'in1',d:5},{k:'in2',d:9},{k:'in3',d:9.5},{k:'in4',d:11.5},{k:'in5',d:8.5},{k:'in6',d:6}];
function intro(again){
  X.leave(); G.mode='tale'; G.story=1; const cut=next()!=='moon'||again; sc={kind:'intro',i:-1,t:0,T:0,again,shots:cut?SHOTS.slice(0,5):SHOTS}; new Image().src='img/st-ridge.webp';
  X.show(`<div class="screen tale" data-act="talenext"><div class="talepic" style="background-image:url(img/st-ridge.webp);opacity:0"></div><div class="cockpit"><svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="ckm" cx=".5" cy="1.5" r="1.2"><stop offset=".84" stop-color="#8d8a84"/><stop offset=".87" stop-color="#2a2a2e"/><stop offset=".9" stop-color="#04050a"/></radialGradient><linearGradient id="ckp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1117"/><stop offset="1" stop-color="#030406"/></linearGradient></defs><path fill="#030407" d="M-600 0H1000V800H-600Z"/>
    <g stroke="#141a22" stroke-width="9" stroke-linejoin="round" fill="url(#ckm)"><path d="M70 170H182V360Z"/><path d="M330 170H218V360Z"/></g><path fill="url(#ckp)" d="M-600 440L60 420H340L1000 440V800H-600Z"/>
    <g fill="none" stroke="#1a232c" stroke-width="2.5"><circle cx="110" cy="520" r="30"/><circle cx="290" cy="520" r="30"/><path d="M110 520L128 503M290 520L275 500M70 580H150M250 580H330"/><path d="M80 600h14v14h-14zM103 600h14v14h-14zM126 600h14v14h-14zM260 600h14v14h-14zM283 600h14v14h-14zM306 600h14v14h-14z"/></g></svg><u></u></div><div class="taleshade"></div><div class="row"><div class="grow"></div><button class="btn small" data-act="taleskip">Skip</button></div><div class="grow"></div><div class="taletext" aria-live="polite"></div></div>`);
  shot(0);
}
const el=q=>X.ui.querySelector(q);
function shot(i){
  sc.i=i; sc.t=0; const s=sc.shots[i], t=el('.taletext'); if(!s){ endIntro(); return; }
  if(t) t.innerHTML=quote(s.k,1); const c=el('.cockpit'); if(c) c.className='cockpit'+(i===0?' dark on':i===3?' on':''); if(i===0||i===3) X.hiss(i?.05:.09,i?1.2:3); if(i!==5) X.tone(1180,.07,'sine',.05); speak(s.k);
}
function endIntro(){
  const again=sc.again; sc=null; mark('x_intro',1); GL.key=null; if(again){ page(); return; }
  if(next()!=='moon'){ tap(); return; } if(!G.seen){ X.tutorial(); return; } G.world=WBY.moon; X.launch();   // no menu: the last words lead straight into the landing
}
function act(a){
  if(!sc) return; if(sc.t<.5&&a==='talenext') return;
  if(sc.kind==='still'){ if(++sc.i<sc.list.length) still(); else { const f=sc.then; sc=null; f(); } return; }
  if(a==='taleskip') endIntro(); else shot(sc.i+1);
}
function tick(dt){
  if(G.mode!=='tale'||!sc) return; sc.t+=dt; sc.T+=dt; if(sc.kind!=='intro') return;
  const s=sc.shots[sc.i], fade=Math.min(sc.t/.6,(s.d-sc.t)/.6,1), t=el('.taletext'), p=el('.talepic'); if(t) t.style.opacity=clamp(fade,0,1);
  if(p){ const k=sc.i===4?clamp((sc.t-3.2)/1.6,0,1)*clamp((s.d-sc.t)/.7,0,1):0; p.style.opacity=k; }
  if(sc.t>=s.d) shot(sc.i+1);
}
const live=()=>!!sc&&sc.kind==='intro', busy=()=>!!sc;

/* the Moon from NASA's maps, a little rougher than it is, so the craters show from here */
function globe(sun){
  const grey=X.tex('stgrey',4,4,x=>{ x.fillStyle='#8a8784'; x.fillRect(0,0,4,4); }), u={c:{value:grey},h:{value:grey},sun:{value:sun.clone()},k:{value:0},lit:{value:1}};
  X.loadImg('moon-globe.webp',t=>{ u.c.value=t; }); X.loadImg('moon-height.webp',t=>{ u.h.value=t; u.k.value=1; });
  const m=new THREE.Mesh(new THREE.SphereGeometry(2000,160,96),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 q; varying vec3 n,e,o; void main(){ q=uv; n=normalize(mat3(modelMatrix)*normal); vec3 a=vec3(normal.z,0.,-normal.x); e=mat3(modelMatrix)*(length(a)>.001?normalize(a):vec3(1.,0.,0.)); o=mat3(modelMatrix)*cross(normal,normalize(a+vec3(1e-5))); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D c,h; uniform vec3 sun; uniform float k,lit; varying vec2 q; varying vec3 n,e,o;
      float H(vec2 p){ return texture2D(h,p).r; }
      // the same relief again, eleven times finer, stands in for the small craters
      void main(){ vec2 d=vec2(1./2048.,1./1024.); float sx=(H(q+vec2(d.x,0.))-H(q-vec2(d.x,0.))), sy=(H(q+vec2(0.,d.y))-H(q-vec2(0.,d.y))); vec2 z=q*vec2(11.,9.)+.37; sx+=(H(z+vec2(d.x,0.))-H(z-vec2(d.x,0.)))*.7; sy+=(H(z+vec2(0.,d.y))-H(z-vec2(0.,d.y)))*.7; vec3 N=normalize(normalize(n)-k*7.*(normalize(e)*sx+normalize(o)*sy));
        float f=max(dot(N,sun),0.)*smoothstep(-.06,.12,dot(normalize(n),sun)); vec3 a=texture2D(c,q).rgb; a*=.72+.45*texture2D(c,z).g; a=a*a; gl_FragColor=vec4(sqrt(a*(f*1.55*lit+.0025)),1.); }`}));
  m.userData.u=u; return m;
}
let O=null;
function build(){
  X.clearScene(); const g=new THREE.Group(), cg=new THREE.Group(); GL.grp=g; GL.camGrp=cg; GL.scene.add(g); GL.camera.add(cg); GL.camera.fov=50; GL.camera.updateProjectionMatrix();
  X.makeSky(cg,0x020204,0x020204,0x020204); const stars=X.orbitStars(); g.add(stars); const sun=new THREE.Vector3(-.72,.42,.5).normalize();
  const moon=new THREE.Group(), ball=globe(sun); moon.add(ball); moon.scale.setScalar(.5); g.add(moon); const E=X.orbitEarth(g,1.9); E.eg.scale.setScalar(.23); E.eu.sun.value.copy(sun);
  GL.hemi.intensity=.1; GL.hemi.color.setHex(0x9fb4d2); GL.hemi.groundColor.setHex(0x8a8580); GL.dl.intensity=1.05; GL.dl.color.setHex(0xfff4e6); GL.dl.position.copy(sun);
  const S=X.lander(g); g.add(S.outer); const pm=(c,s)=>new THREE.MeshPhongMaterial({color:c,shininess:s||20,specular:0x444444});
  for(const [a,y,w,h,c,r] of [[.75,1.5,.95,.7,0x8f8a80,.08],[-.62,1.15,.7,.95,0xb9a27a,-.12],[1.5,2.05,.6,.5,0x6f7480,.2]]){ const o=new THREE.Group(), p=new THREE.Mesh(new THREE.CylinderGeometry(2.66,2.72,h,6,1,true,-w/5.4,w/2.7),pm(c)); o.add(p); o.position.y=y; o.rotation.y=a; p.rotation.z=r*.2; S.yaw.add(o); }
  O={g,moon,ball,E,S,stars,sun,low:new THREE.Vector3(-.93,.3,.2).normalize()};
}
function draw(){
  const c=GL.camera, i=sc.i, t=sc.t, tall=X.H()>X.W(), S=O.S, P=S.outer.position, sh=S.outer, ease=x=>x*x*(3-2*x), clk=sc.T;
  let up=[0,1,0], at, from, thr=0, lit=1, low=0; sh.visible=true; O.E.eg.visible=false; O.moon.position.set(0,-1150,-1300); O.ball.rotation.set(.35,2.2+clk*.004,.12);
  if(i<=1){ const k=t/9; from=[0,3,18]; at=[0,-7,-60]; P.set(lerp(-26,tall?3:12,k),lerp(1,-1,k),lerp(-80,-46,k)); sh.rotation.set(.12,.5+k*.7,-.16+k*.1); O.E.eg.visible=true; O.E.eg.position.set(tall?190:680,tall?300:240,-2450); lit=ease(clamp((t-1)/3.5,0,1)); if(i===0) lit=0; }
  else if(i===2){ const a=-.75+t*.13, r=lerp(19,13.5,ease(clamp(t/9,0,1)))*(tall?1.12:1); P.set(0,0,0); sh.rotation.set(0,0,.05); from=[Math.sin(a)*r,lerp(3.4,2.2,t/9),Math.cos(a)*r]; at=[0,tall?-.2:.6,0]; O.ball.rotation.y=.6+clk*.004; }
  else if(i===4){ sh.visible=false; from=[0,0,0]; at=[0,-1.25+t*.012,-1]; O.ball.rotation.set(.9+t*.02,1.9+t*.012,0); O.moon.position.set(tall?230:600,-1750,-1450); low=1; }
  else { const k=clamp(t/6,0,1), q=ease(clamp((t-.4)/2,0,1)), f=Math.max(0,t-2.6); thr=f>0?Math.min(1,.35+f*.5):0; P.set(0,2-f*f*1.1,-f*3); sh.rotation.set(0,.6-k*.3,lerp(1.25,.08,q)); from=[tall?9:15,9+k*3,tall?26:22]; at=[0,-1-f*f*.8,-6-f*2]; O.ball.rotation.y=3.4+clk*.004; O.moon.position.set(0,-1350,-1450); }
  c.position.set(...from); c.up.set(...up); c.lookAt(...at); c.updateMatrixWorld(true); X.updateSky(); O.stars.position.copy(c.position); O.stars.material.opacity=.85;
  O.ball.userData.u.lit.value=lit; O.ball.userData.u.sun.value.copy(low?O.low:O.sun); GL.dl.intensity=1.05*lit; O.E.eu.t.value=clk*.0002;
  S.flame.visible=S.nozGlow.visible=thr>0; if(thr){ S.flame.scale.set(1,(4+9*thr)*(.88+Math.random()*.24),1); S.nozGlow.scale.setScalar(6+8*thr); } S.navL.visible=Math.sin(clk*3)>.2; S.navR.visible=Math.sin(clk*3+1.6)>.2; S.strobe.visible=clk%1.3<.12;
}
return {CH,PATH,LINE,CLIPS,next,reached,done,had,tap,page,titleHTML,after,resHTML,lostHTML,skip,firstLanding,intro,act,tick,live,busy,build,draw,get key(){ return sc; }};
};
