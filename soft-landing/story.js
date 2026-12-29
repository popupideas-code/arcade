/* The story (app only): the intro, the order of the missions, the short scenes between them and the chapter page.
   Everything it remembers sits in career.story next to the spoken lines, so it follows the player between devices.
   Nothing in here may hint at the ending before chapter 6. */
window.SLStory = X => {
'use strict';
const {G,GL,THREE,W,WBY,clamp,lerp,TAU} = X;
/* never two spacewalks in a row */
const CH=[
 {n:'A place to stand',m:['moon','hrover','hclimb']},
 {n:'When somebody calls',m:['station','eva','r_moon','eva2']},
 {n:'Old rocks',m:['bennu','eva3','ceres']},
 {n:'The red planet',m:['mars','rover','jezero','r_mars']},
 {n:'Far ice',m:['europa','enceladus','titan','r_titan']},
 {n:'The survey',m:['tshore']},
 {n:'Home',m:['earth'],home:1}
];
const PATH=CH.reduce((a,c)=>a.concat(c.m),[]), chOf=id=>CH.findIndex(c=>c.m.includes(id));
/* Control's lines. A line gets a voice once its clip voice/s_<key>.mp3 is recorded and its key is listed in CLIPS; until then it is text only. */
const CLIPS=new Set(['in1','in2','in3','in4','in5','in6','hired','heron','fleet','hadley','house','ch2','rmoon','ch3','ch4','rmars','ch5','ch6','home','rule','last']);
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
/* later: let the line that is playing finish first */
function speak(k,later){ if(CLIPS.has(k)) X.talk('s_'+k,later); else X.hush(); }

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
/* a finished or skipped mission flown again from the chapters. The story stays where it was, and leaving the mission leads back to its row */
let from=null;
function redo(id){ if(!done(id)) return; X.leave(); G.story=1; from=id; X.pick(id); }
/* the scenes of a chapter that have been seen */
const seen=i=>CH[i].m.concat(CH[i].home?['end']:[]).reduce((a,id)=>a.concat(BEFORE[id]||[]),[]).filter(s=>had('x_'+s.k));
function rewatch(i){ const q=CH[i]?seen(i):[]; if(q.length){ X.leave(); scenes(q,page); } }
function page(){
  X.leave(); G.story=0; G.mode='story'; const n=next(), c=chNow(), over=!n;
  X.show(`<div class="screen"><div class="row"><button class="btn small" data-act="title">Title</button><div class="grow"></div><button class="btn small" data-act="play">All missions</button></div>
    <h2>${over?'The story so far':chName(c)}</h2>${over?'<p class="sub">You have flown it all. Every mission is open to fly again.</p>'+X.more():`<p class="sub">${CH[c].home?'One flight left.':CH[c].n}</p>
    <button class="btn primary big launch" data-act="story">${had('x_intro')?'Next: '+WBY[n].name:'Start the story'}</button>`}
    ${CH.map((q,i)=>i>c?(q.home?'':`<div class="crow off"><span><b>Chapter ${i+1}</b></span></div>`):`<div class="row chrow"><h3 class="grow">${q.home?'Home':chName(i)+': '+q.n}<small>${q.m.filter(flown).length} of ${q.m.length} done</small></h3>${seen(i).length?`<button class="btn small" data-act="storyscenes" data-i="${i}" aria-label="Watch the scenes of ${q.home?'Home':chName(i)} again">Scenes</button>`:''}</div><div class="stack">${q.m.map(id=>{ const w=WBY[id], ok=done(id); return `<button class="up storyrow${id===n?' on':''}" ${ok?`data-act="storyredo" data-id="${id}"`:id===n?'data-act="story"':'disabled'}><span><b style="color:${w.color}">${w.name}</b><small>${flown(id)?'Done. Fly again':ok?'Skipped. Fly it now':id===n?'Next':'Later'}</small></span><span class="px">${flown(id)?X.stars(id):''}</span></button>`; }).join('')}</div>`).join('')}
    ${had('x_intro')?'<button class="btn" data-act="intro">Watch the intro again</button>':''}</div>`);
  if(from){ const b=el(`[data-id="${from}"]`); from=null; if(b) b.scrollIntoView({block:'center'}); }
}
const titleHTML=()=>{ const n=next(); return `<button class="btn primary big storybtn" data-act="story">Story<small>${!had('x_intro')&&n==='moon'?'Your first day':n?'Next: '+WBY[n].name:'Complete'}</small></button>`; };
const begun=()=>!!had('x_intro')||PATH.some(done);

/* ---------- results ---------- */
/* called with the result of a flight. was: the story mission before it */
function after(w,ok,was){
  if(was!==w.id||G.chal) return 0; if(!ok||!done(w.id)){ if(!ok) mark('f_'+w.id); return 0; } if(AFTER[w.id]) speak(AFTER[w.id],1); return 1;
}
const AFTER={moon:'hired'};
const resHTML=w=>`${w.id==='moon'&&X.logo?`<img class="storylogo" src="${X.logo}" alt="ExoFall">`:''}${AFTER[w.id]?quote(AFTER[w.id]):''}<button class="btn primary big" data-act="story">Continue the story</button>`;
const lostHTML=w=>w.id===next()&&had('f_'+w.id)>=3?'<button class="btn" data-act="storyskip">Skip this mission for now</button>':'';
function skip(){ const n=next(); if(n&&had('f_'+n)>=3){ mark('sk_'+n); tap(); } }
/* the very first flight is the guided one, and landing it counts */
function firstLanding(){
  const c=X.career(); c.stars.moon=(c.stars.moon||0)|1; c.flights++; c.wins++; X.save(); G.mode='results'; speak(AFTER.moon,1);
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
const SHOTS=[{k:'in1',d:5},{k:'in2',d:9},{k:'in3',d:9.5},{k:'in4',d:15},{k:'in5',d:8.5},{k:'in6',d:6}];
/* back: where to go afterwards when it was started from the settings */
function intro(again,back){
  X.leave(); G.mode='tale'; G.story=1; const cut=next()!=='moon'||again; sc={kind:'intro',i:-1,t:0,T:0,again,back,shots:cut?SHOTS.slice(0,5):SHOTS}; new Image().src='img/st-ridge.webp';
  X.show(`<div class="screen tale" data-act="talenext"><div class="talepic" style="background-image:url(img/st-ridge.webp);opacity:0"></div><div class="cockpit"><svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="ckm" cx=".5" cy="1.5" r="1.2"><stop offset=".84" stop-color="#8d8a84"/><stop offset=".87" stop-color="#2a2a2e"/><stop offset=".9" stop-color="#04050a"/></radialGradient><linearGradient id="ckp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1117"/><stop offset="1" stop-color="#030406"/></linearGradient></defs><path fill="#030407" d="M-600 0H1000V800H-600Z"/>
    <g stroke="#141a22" stroke-width="9" stroke-linejoin="round" fill="url(#ckm)"><path d="M70 170H182V360Z"/><path d="M330 170H218V360Z"/></g><path fill="url(#ckp)" d="M-600 440L60 420H340L1000 440V800H-600Z"/>
    <g fill="none" stroke="#1a232c" stroke-width="2.5"><circle cx="110" cy="520" r="30"/><circle cx="290" cy="520" r="30"/><path d="M110 520L128 503M290 520L275 500M70 580H150M250 580H330"/><path d="M80 600h14v14h-14zM103 600h14v14h-14zM126 600h14v14h-14zM260 600h14v14h-14zM283 600h14v14h-14zM306 600h14v14h-14z"/></g></svg><u></u></div><div class="taleshade"></div><div class="row"><div class="grow"></div><button class="btn small" data-act="taleskip">Skip</button></div><div class="grow"></div><div class="taletext" aria-live="polite"></div></div>`);
  shot(0);
}
const el=q=>X.ui.querySelector(q);
function shot(i){
  sc.i=i; sc.t=0; const s=sc.shots[i], t=el('.taletext'); if(!s){ endIntro(); return; }
  if(t) t.innerHTML=quote(s.k,1); const c=el('.cockpit'); if(c) c.className='cockpit'+(i===0?' dark on':''); if(i===0||i===3) X.hiss(i?.05:.09,i?1.2:3); if(i!==5) X.tone(1180,.07,'sine',.05); speak(s.k);
}
function endIntro(){
  const again=sc.again, back=sc.back; sc=null; X.hush(); mark('x_intro',1); GL.key=null; if(again){ if(back) back(); else page(); return; }
  if(next()!=='moon'){ tap(); return; } if(!G.seen){ X.tutorial(); return; } G.world=WBY.moon; X.launch();   // no menu: the last words lead straight into the landing
}
function act(a){
  if(!sc) return; if(sc.t<.5&&a==='talenext') return;
  if(sc.kind==='still'){ if(++sc.i<sc.list.length) still(); else { const f=sc.then; sc=null; X.hush(); f(); } return; }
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
/* "I called for help out here once." One old ship on the dark floor of a crater, one person beside it, and nobody else. Made up, not a real place. z+ is ahead, x+ is left */
const LONE=new THREE.Vector3(.95,.2,.12).normalize(), SHIP=[3,4];
let CR=null, LAND=null, SK=null;
function ground(){
  if(LAND) return LAND;
  let a=77; const R=()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }, hash=(i,j)=>{ const v=Math.sin(i*127.1+j*311.7)*43758.5453; return v-Math.floor(v); };
  const noise=(x,z)=>{ const i=Math.floor(x), j=Math.floor(z), f=x-i, g=z-j, u=f*f*(3-2*f), v=g*g*(3-2*g); return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)*2-1; };
  CR=[[0,0,36,8.5]]; for(let i=0;i<260;i++){ const d=8+640*Math.pow(R(),1.7), q=R()*TAU, r=Math.min(1.1+Math.pow(R(),3)*9+d*.03*R(),46), x=Math.cos(q)*d, z=Math.sin(q)*d; if(Math.hypot(x-SHIP[0],z-SHIP[1])>r+7&&(d<140||r>d*.055)) CR.push([x,z,r,r*.19*(.5+R()*.5)]); }
  const H=(x,z)=>{ const far=Math.hypot(x,z); let h=noise(x*.021,z*.021)*2.2+noise(x*.09,z*.09)*.5+noise(x*.33,z*.33)*.12; const m=clamp((far-240)/900,0,1); h+=m*m*(150+130*noise(x*.0022+4,z*.0022)+60*noise(x*.007,z*.007)+10*noise(x*.013,z*.013));
    for(const c of CR){ const dx=x-c[0], dz=z-c[1], q=dx*dx+dz*dz; if(q>c[2]*c[2]*4) continue; const d=Math.sqrt(q)/c[2]; h+=d<1?c[3]*(Math.pow(d,2.6)*1.24-1):c[3]*.24*Math.pow(2-d,2.5); } return h; };
  // the grid is fine near the ship and coarse far away
  const N=300, A=80, B=1120, at=u=>A*u+B*u*u*u*u*u, inv=x=>{ let u=clamp(x/A,-1,1); if(Math.abs(x)>40) u=Math.sign(x)*Math.min(1,Math.pow(Math.abs(x)/(A+B),.2)); for(let k=0;k<5;k++) u-=(at(u)-x)/(A+5*B*u*u*u*u); return clamp(u,-1,1); };
  const n=N+1, P=new Float32Array(n*n*3), L=new Float32Array(n*n), I=[], hs=new Float32Array(n*n); for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=j*n+i, x=at(i/N*2-1), z=at(j/N*2-1); P[k*3]=x; P[k*3+2]=z; P[k*3+1]=hs[k]=H(x,z); if(i<N&&j<N) I.push(k,k+n,k+1,k+1,k+n,k+n+1); }
  const get=(x,z)=>{ const u=(inv(x)+1)/2*N, v=(inv(z)+1)/2*N, i=Math.min(N-1,u|0), j=Math.min(N-1,v|0), f=u-i, g=v-j, k=j*n+i; return lerp(lerp(hs[k],hs[k+1],f),lerp(hs[k+n],hs[k+n+1],f),g); };
  const sl=Math.hypot(LONE.x,LONE.z), sx=LONE.x/sl, sz=LONE.z/sl, ta=LONE.y/sl; for(let k=0;k<n*n;k++){ let m=-9, d=.9; for(let q=0;q<44&&d<900;q++){ const x=P[k*3]+sx*d, z=P[k*3+2]+sz*d; if(Math.abs(x)>1190||Math.abs(z)>1190) break; m=Math.max(m,(get(x,z)-hs[k])/d); d*=1.17; } L[k]=clamp((ta-m)/(.04+Math.min(.05,Math.hypot(P[k*3],P[k*3+2])*.00025))+.5,0,1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('l',new THREE.BufferAttribute(L,1)); g.setIndex(I); g.computeVertexNormals(); return LAND={g,H};
}
function lone(){
  const G0=ground(), g=new THREE.Group(), grey=X.tex('stgrey',4,4,x=>{ x.fillStyle='#8a8784'; x.fillRect(0,0,4,4); }), y=G0.H(...SHIP), u={c:{value:grey},h:{value:grey},s:{value:LONE},lamp:{value:new THREE.Vector4(SHIP[0]-1.5,y+4.6,SHIP[1]-4.5,1.5)},red:{value:0}};
  X.loadImg('moon-soil.webp',t=>{ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.needsUpdate=true; u.c.value=t; }); X.loadImg('moon-height.webp',t=>{ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.needsUpdate=true; u.h.value=t; });
  const m=new THREE.Mesh(G0.g.clone(),new THREE.ShaderMaterial({uniforms:u,vertexShader:'attribute float l; varying float k; varying vec3 n,p; void main(){ k=l; n=normal; p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D c,h; uniform vec3 s; uniform vec4 lamp; uniform float red; varying float k; varying vec3 n,p;
      float B(vec2 q){ return texture2D(h,q*.11).r*.62+texture2D(h,q.yx*.37+.3).r*.25+texture2D(h,q*.023+.6).r*1.1; }
      void main(){ float far=length(p-cameraPosition), e=.05+far*.0016, b=B(p.xz*.1); vec2 g=vec2(B((p.xz+vec2(e,0.))*.1)-b,B((p.xz+vec2(0.,e))*.1)-b)/e; vec3 N=normalize(normalize(n)-vec3(g.x,0.,g.y)*mix(.6,.3,smoothstep(20.,300.,far)));
        vec3 a=mix(texture2D(c,p.xz*.21).rgb,texture2D(c,p.xz*.037).rgb,smoothstep(8.,70.,far)); a=vec3(.6,.585,.565)*dot(a,vec3(.33))*(.75+.5*texture2D(h,p.xz*.004).r);
        float f=max(dot(N,s),0.)*k*smoothstep(-.02,.06,dot(normalize(n),s)); vec3 L=lamp.xyz-p; float r=length(L), w=max(dot(N,L/r),0.)/(1.+r*r*.022)*exp(-r*.045);
        vec3 o=a*(vec3(1.,.97,.92)*f*4.2+vec3(.42,.6,1.)*.075*(.5+.5*N.y)+vec3(1.,.78,.5)*w*2.2*lamp.w+vec3(1.,.12,.06)*w*red); gl_FragColor=vec4(pow(1.-exp(-o*1.5),vec3(.62)),1.); }`})); m.frustumCulled=false; g.add(m);
  // someone standing by the ship, looking up
  const man=new THREE.Group(), pm=c=>new THREE.MeshPhongMaterial({color:c,shininess:8,specular:0x222222}), W=pm(0xd9d9d6), put=(ge,x,y,z,mt)=>{ const o=new THREE.Mesh(ge,mt||W); o.position.set(x,y,z); man.add(o); return o; };
  for(const q of [-.15,.15]) put(new THREE.CylinderGeometry(.12,.14,.9,8),q,.45,0); put(new THREE.CylinderGeometry(.27,.25,.75,10),0,1.2,0); put(new THREE.BoxGeometry(.54,.78,.3),0,1.32,-.32); put(new THREE.SphereGeometry(.23,14,10),0,1.76,.02); for(const q of [-1,1]) put(new THREE.CylinderGeometry(.09,.1,.75,8),q*.37,1.14,.02).rotation.z=q*.16; put(new THREE.PlaneGeometry(.3,.07),0,1.5,-.48,new THREE.MeshBasicMaterial({color:0x7df5ea})).rotation.y=Math.PI;
  const mx=SHIP[0]-7.2, mz=SHIP[1]-3.5; man.position.set(mx,G0.H(mx,mz)-.03,mz); man.rotation.y=-.15; g.add(man);
  SK=window.SLSky?window.SLSky({THREE,K:{loadImg:X.loadImg},GL}):null; const sky=SK?SK.build(g,262,true):null; g.visible=false; return {g,u,sky,y,cam:G0.H(0,0)};
}
let O=null;
function build(){
  X.clearScene(); const g=new THREE.Group(), cg=new THREE.Group(); GL.grp=g; GL.camGrp=cg; GL.scene.add(g); GL.camera.add(cg); GL.camera.fov=50; GL.camera.updateProjectionMatrix();
  X.makeSky(cg,0x020204,0x020204,0x020204); const stars=X.orbitStars(); g.add(stars); const sun=new THREE.Vector3(-.72,.42,.5).normalize();
  const moon=new THREE.Group(), ball=globe(sun); moon.add(ball); moon.scale.setScalar(.5); g.add(moon); const E=X.orbitEarth(g,1.9); E.eg.scale.setScalar(.23); E.eu.sun.value.copy(sun);
  GL.hemi.intensity=.1; GL.hemi.color.setHex(0x9fb4d2); GL.hemi.groundColor.setHex(0x8a8580); GL.dl.intensity=1.05; GL.dl.color.setHex(0xfff4e6); GL.dl.position.copy(sun);
  const S=X.lander(g); g.add(S.outer); const pm=(c,s)=>new THREE.MeshPhongMaterial({color:c,shininess:s||20,specular:0x444444});
  for(const [a,y,w,h,c,r] of [[.75,1.5,.95,.7,0x8f8a80,.08],[-.62,1.15,.7,.95,0xb9a27a,-.12],[1.5,2.05,.6,.5,0x6f7480,.2]]){ const o=new THREE.Group(), p=new THREE.Mesh(new THREE.CylinderGeometry(2.66,2.72,h,6,1,true,-w/5.4,w/2.7),pm(c)); o.add(p); o.position.y=y; o.rotation.y=a; p.rotation.z=r*.2; S.yaw.add(o); }
  const L=lone(); g.add(L.g); O={g,L,moon,ball,E,S,stars,sun,low:new THREE.Vector3(-.93,.3,.2).normalize()};
}
function draw(){
  const c=GL.camera, i=sc.i, t=sc.t, tall=X.H()>X.W(), S=O.S, P=S.outer.position, sh=S.outer, ease=x=>x*x*(3-2*x), clk=sc.T;
  let up=[0,1,0], at, from, thr=0, lit=1, low=0; const L=O.L, alone=i===3; L.g.visible=alone||i===0; if(i===0&&L.sky) L.sky.set(.9); /* behind the dark first shot everything gets ready, so the pan starts without a hitch */ O.moon.visible=O.stars.visible=!alone; O.E.eg.scale.setScalar(alone?.075:.23); sh.visible=true; O.E.eg.visible=false; O.moon.position.set(0,-1150,-1300); O.ball.rotation.set(.35,2.2+clk*.004,.12);
  if(i<=1){ const k=t/9; from=[0,3,18]; at=[0,-7,-60]; P.set(lerp(-26,tall?3:12,k),lerp(1,-1,k),lerp(-80,-46,k)); sh.rotation.set(.12,.5+k*.7,-.16+k*.1); O.E.eg.visible=true; O.E.eg.position.set(tall?190:680,tall?300:240,-2450); lit=ease(clamp((t-1)/3.5,0,1)); if(i===0) lit=0; }
  else if(i===2){ const a=-.75+t*.13, r=lerp(19,13.5,ease(clamp(t/9,0,1)))*(tall?1.12:1); P.set(0,0,0); sh.rotation.set(0,0,.05); from=[Math.sin(a)*r,lerp(3.4,2.2,t/9),Math.cos(a)*r]; at=[0,tall?-.2:.6,0]; O.ball.rotation.y=.6+clk*.004; }
  else if(alone){ // down in the crater, up past the Earth, and on to the Milky Way
    const a=ease(clamp((t-2.6)/4,0,1)), b=ease(clamp((t-7.6)/5.2,0,1)), e=lerp(lerp(-.3,.17,a),.94,b)+t*.002, w=lerp(lerp(.03,-.02,a),.05,b); from=[-3,L.cam+(tall?23:19)+t*.12,(tall?-60:-49)+t*.25]; at=[from[0]+Math.sin(w)*Math.cos(e),from[1]+Math.sin(e),from[2]+Math.cos(w)*Math.cos(e)];
    P.set(SHIP[0],L.y+4,SHIP[1]); sh.rotation.set(.05,2.5,.13); O.E.eg.visible=true; const q=tall?.0:.12; O.E.eg.position.set(from[0]+Math.sin(q)*2350,from[1]+560,from[2]+2350); L.sky&&L.sky.set(clamp(.3+.6*(t-3)/6,0,.9)); lit=.62; L.u.red.value=clk%1.6<.16?2.6:0; }
  else if(i===4){ sh.visible=false; from=[0,0,0]; at=[0,-1.25+t*.012,-1]; O.ball.rotation.set(.9+t*.02,1.9+t*.012,0); O.moon.position.set(tall?230:600,-1750,-1450); low=1; }
  else { const k=clamp(t/6,0,1), q=ease(clamp((t-.4)/2,0,1)), f=Math.max(0,t-2.6); thr=f>0?Math.min(1,.35+f*.5):0; P.set(0,2-f*f*1.1,-f*3); sh.rotation.set(0,.6-k*.3,lerp(1.25,.08,q)); from=[tall?9:15,9+k*3,tall?26:22]; at=[0,-1-f*f*.8,-6-f*2]; O.ball.rotation.y=3.4+clk*.004; O.moon.position.set(0,-1350,-1450); }
  c.position.set(...from); c.up.set(...up); c.lookAt(...at); c.updateMatrixWorld(true); X.updateSky(); O.stars.position.copy(c.position); O.stars.material.opacity=.85;
  O.ball.userData.u.lit.value=lit; O.ball.userData.u.sun.value.copy(low?O.low:O.sun); GL.dl.intensity=1.05*lit; O.E.eu.sun.value.copy(alone?LONE:O.sun); O.E.eu.t.value=clk*.0002; if(alone) GL.dl.position.set(-.7,.5,-.8); else GL.dl.position.copy(O.sun);
  S.flame.visible=S.nozGlow.visible=thr>0; if(thr){ S.flame.scale.set(1,(4+9*thr)*(.88+Math.random()*.24),1); S.nozGlow.scale.setScalar(6+8*thr); } S.navL.visible=Math.sin(clk*3)>.2; S.navR.visible=Math.sin(clk*3+1.6)>.2; S.strobe.visible=alone?O.L.u.red.value>0:clk%1.3<.12;
}
return {CH,PATH,LINE,CLIPS,next,reached,done,had,tap,page,redo,rewatch,begun,titleHTML,after,resHTML,lostHTML,skip,fleet:()=>{ speak('fleet',1); return LINE.fleet; },firstLanding,intro,act,tick,live,busy,build,draw,get key(){ return sc; }};
};
