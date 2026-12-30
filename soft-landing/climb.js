/* Hadley Rille on foot: an astronaut explores the edge of a real gorge on the Moon and brings a probe back.
   index.html loads this file first and hands it the shared helpers as K (see "const CL" there).
   The ground is NASA's own height map of the place, and the big boulders lie where the orbiter photo shows them. tools/hadley makes img/hadley.bin.
   Units are metres. x runs east, z south, y up. The ship stands at the origin and the gorge is to the west. */
window.SLClimb = K => {
'use strict';
const {THREE, G, cfg, ctx, GL, clamp, lerp, TAU, mulberry, hashStr, txt, txtWrap, tone, buzz, FONT} = K;
if(!THREE) return null;
const GR=1.62, V3=(x,y,z)=>new THREE.Vector3(x||0,y||0,z||0), sst=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const wrap=a=>{ a=(a+Math.PI)%TAU; return (a<0?a+TAU:a)-Math.PI; }, hyp=Math.hypot, fx=a=>Math.sin(a), fz=a=>Math.cos(a);
/* The Sun moves only half a degree an hour here, so each visit is on another day of the Moon's two-week daytime. Directions come from tools/hadley/6_light.py.
   z: which part of the sky stands overhead, for sky.js. f: how much the sunlit far wall brightens the shadows. In the early morning it faces the Sun, and you walk in its glow */
const SUNS=[{d:[.5481,.7431,.384],t:'Late morning, day 5 of 14',z:313,f:1},{d:[.8387,.4892,.2395],t:'Early morning, day 3 of 14',z:313,f:2.7},{d:[-.9135,.3653,.1789],t:'Late afternoon, day 13 of 14',z:230,f:1.3},
 {d:[-.063,.8962,.4391],t:'Midnight, 2 August 2027',z:313,f:1.5,n:1},
 /* the Moon base near the south pole, where the Sun never climbs higher than this. l lifts the ground so it reads in such flat light, e is the exposure */
 {d:[.92687,.02618,.37448],t:'The Sun rolls along the horizon',f:.5,l:.22,e:1.05}];
/* the rover repair mission lives in drive.js and shares everything here. isRv: is that the mission now? */
let DR=null, ROVE=null, BASE=null; const isBase=()=>!!(BASE&&G.world&&G.world.id==='mbase'), isRv=()=>{ const b=isBase(); if(b) DR=BASE; else DR=ROVE; return b||!!(DR&&G.world&&G.world.id==='hrover'); };
/* the night trip: the light comes from a full Earth, and the date is real. That day the Moon's shadow crosses Earth */
const wantNight=()=>!!(K.career().hn||{}).on, night=()=>!!SUNS[S.light].n;
const lightNow=()=>isBase()?4:wantNight()?3:[2,0,1][(isRv()?((K.career().hr||{}).v||0)+1:K.career().hv||0)%3];
let SUN=SUNS[0].d;
const EARTH=[-.063,.896,.439], SUNSIZE=.0093, EARTHSIZE=.05;  // Earth stands 64 degrees up in the south and stays there. It is drawn one and a half times its true width

/* ---------- the place ---------- */
const HD={st:0}, SHOTS=['light','photo','far'], shot=(f,i)=>i===4?`pole-${f}.webp`:`hadley-${f}-${i}.webp`, IMGS=['moon-soil.webp','moon-grit.webp','moon-cliff.webp',...[1,2,3,4,5,6,7].map(i=>'moonrock'+i+'.webp')];
const fetchImg=f=>K.loadImg(f,t=>{ t.wrapT=THREE.RepeatWrapping; if(/^(hadley|pole)/.test(f)) t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; });
const SKYS=window.SLSky?window.SLSky({THREE,K,GL}):null;
const need=()=>[...IMGS,...SHOTS.filter(f=>f!=='light'||!isBase()).map(f=>shot(f,lightNow()))];
async function load(){
  if(isRv()) DR.load(); if(SKYS) SKYS.load();
  if(HD.st===2) need().forEach(f=>{ if(!GL.im||GL.im[f]===undefined) fetchImg(f); });
  if(HD.st===1||HD.st===2||location.protocol==='file:') return; HD.st=1;
  try{
    const rs=await fetch('img/hadley.bin'); if(!rs.ok) throw 0; let b=await rs.arrayBuffer(); const h=new Uint8Array(b,0,2); if(h[0]===31&&h[1]===139) b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n=new DataView(b).getUint32(0,true), H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))), o=4+n, part=i=>o+H.o[i][0];
    const grid=(i,w,h,q,a)=>{ const N=w*h, lo=new Uint8Array(b,part(i),N), hi=new Uint8Array(b,part(i)+N,N), O=new Float32Array(N); let left=0; for(let y=0;y<h;y++){ let v=left; for(let x=0;x<w;x++){ const k=y*w+x, d=lo[k]|hi[k]<<8; if(x) v=v+d&65535; else { v=left+d&65535; left=v; } O[k]=v*q+a; } } return O; };
    HD.H=grid(0,H.nu,H.nv,H.hq,H.hmin); const top=grid(1,H.nu,H.nv,H.pq,0); HD.P=HD.H.slice(); for(let i=0;i<top.length;i++) HD.P[i]+=top[i];
    HD.mid=grid(2,H.mid.n,H.mid.n,H.mid.q,H.mid.min); HD.far=grid(3,H.far.n,H.far.n,H.far.q,H.far.min);
    const m=H.rocks, p=new Int32Array(b.slice(part(5),part(5)+m*12)), s=new Uint16Array(b.slice(part(5)+m*12,part(5)+m*18)), q=new Int16Array(b.slice(part(5)+m*18,part(5)+m*26)), t=new Uint8Array(b,part(5)+m*26,m);
    HD.R=[]; for(let i=0;i<m;i++) HD.R.push({k:t[i],x:p[i*3]/50,y:p[i*3+1]/200,z:p[i*3+2]/50,s:[s[i*3]/2000,s[i*3+1]/2000,s[i*3+2]/2000],q:[q[i*4]/32767,q[i*4+1]/32767,q[i*4+2]/32767,q[i*4+3]/32767]});
    HD.G=H.r.map(r=>r.l.map(([v,f,at])=>{ const a=part(6)+at, P=new Uint16Array(b.slice(a,a+v*6)), U=new Uint16Array(b.slice(a+v*6,a+v*10)), T=new Uint8Array(b.slice(a+v*10,a+v*11)), I=new Uint16Array(b.slice(a+v*11+(v&1),a+v*11+(v&1)+f*6)), g=new THREE.BufferGeometry(), F=new Float32Array(v*3), W=new Float32Array(v*2), D=new Float32Array(v); for(let i=0;i<v*3;i++) F[i]=(P[i]/65535*2-1)*1.6; for(let i=0;i<v;i++){ W[i*2]=U[i*2]/65535; W[i*2+1]=1-U[i*2+1]/65535; D[i]=T[i]/128; }
      g.setAttribute('position',new THREE.BufferAttribute(F,3)); g.setAttribute('uv',new THREE.BufferAttribute(W,2)); g.setAttribute('tn',new THREE.BufferAttribute(D,1)); g.setIndex(new THREE.BufferAttribute(I,1)); g.computeVertexNormals(); return g; }));
    HD.i=H; HD.W=H.nu; HD.V=H.nv; HD.C=H.c; HD.A={H:HD.H,P:HD.P,R:HD.R,i:H,W:H.nu,V:H.nv,C:H.c,mid:HD.mid,far:HD.far}; need().forEach(fetchImg); HD.st=2;
  }catch(e){ HD.st=3; }
}
const ready=()=>HD.st===2&&(!isRv()||DR.ready())&&need().every(f=>GL.im&&GL.im[f]!==undefined&&GL.im[f]!==1);
function at(A,x,z){ const u=clamp((x-HD.i.x0)/HD.C,0,HD.W-1.001), v=clamp((z-HD.i.z0)/HD.C,0,HD.V-1.001), i=u|0, j=v|0, f=u-i, g=v-j, k=j*HD.W+i, a=A[k], b=A[k+1], c=A[k+HD.W], d=A[k+HD.W+1]; return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g; }
const soil=(x,z)=>at(HD.H,x,z), rockTop=(x,z)=>at(HD.P,x,z);
const midAt=(x,z)=>{ const m=HD.i.mid, u=clamp((x-m.x0)/m.d,0,m.n-1.001), v=clamp((z-m.z0)/m.d,0,m.n-1.001), i=u|0, j=v|0, f=u-i, g=v-j, k=j*m.n+i, A=HD.mid; return lerp(lerp(A[k],A[k+1],f),lerp(A[k+m.n],A[k+m.n+1],f),g); };
const BOX={x0:-212,x1:38,z0:-72,z1:142};
const START={x:-8,z:3}, RELAY={x:-74,z:16}, PAD={x:-79,z:10.5}, HOME={x:-2.5,z:-6}, CELL={x:-46.3,z:25}, ECHO={x:-149,z:68}, GLASS={x:-35.4,z:18.6};
const RINGS=[[-30.5,8],[-54.5,5.5],[-75.5,20],[-112,46],[-145,62]].map((r,i)=>({i,x:r[0],z:r[1]}));
/* flat stones jammed in the crack: c ones give way under you */
const SLABS=[{x:-41.1,z:8.7,r:2,c:1},{x:-43.4,z:10.5,r:2,c:1},{x:-37.6,z:17.2,r:2.2},{x:-34.6,z:20.6,r:2.2},{x:-54.6,z:-10.6,r:2,c:1},{x:-52.6,z:-12,r:2,c:1}];
const SAFE=4.6, DEADLY=6.6, LINE=30;               // landing speeds that hurt and that end the climb; length of the safety line
const DIF={easy:{o2:.055,crumb:3.2,rock:11,hit:6,fall:8,jump:.4},realistic:{o2:.085,crumb:2.2,rock:7.5,hit:10,fall:12,jump:.6},hard:{o2:.12,crumb:1.5,rock:5.5,hit:14,fall:20,jump:.8}};

/* ---------- field notes: true things to find. Sources are in tools/hadley/SOURCES.md ---------- */
const NOTES=[
 {id:'lm',x:4,z:-13,t:'Your neighbors',p:'lm',d:()=>`Apollo 15 landed about ${K.len(1750)} northeast of here in 1971. The lower half of the lander is still standing there.`},
 {id:'feather',x:13,z:21,t:'A hammer and a feather',d:()=>'On the same plain, the Apollo 15 commander dropped a hammer and a falcon feather side by side. With no air to slow the feather, they landed together.'},
 {id:'delta',x:-24,z:34,t:'Hadley Delta',p:'delta',d:()=>`The mountain to the south is Hadley Delta. The Apollo 15 crew drove about ${K.len(95)} up its lower slope to look for old rocks.`},
 {id:'rille',x:-33,z:-6,t:'An old river of lava',p:'rille',d:()=>`This gorge is about ${K.len(300)} deep here. Flowing lava most likely made it more than three billion years ago.`},
 {id:'layers',x:-59,z:-2,t:'Layer on layer',d:()=>`These steps are the edges of old lava flows, stacked up like pages. Apollo 15 saw layers like them in the far wall. Many were over ${K.len(10)} thick.`},
 {id:'bubbles',x:-66,z:38,t:'The seat belt rock',p:'rover',d:()=>'Gas bubbles froze into some of the lava here. The Apollo 15 commander stopped to grab a rock like that on the drive home. He told Houston he was only fixing his seat belt.'},
 {id:'dust',x:-94,z:4,t:'Sandblasted',d:()=>'Tiny grains from space hit the Moon all the time. They wear a rock down by about a millimeter every million years, so these edges stay sharp for a very long time.'},
 {id:'map',x:-103,z:62,t:'This boulder is real',d:()=>'NASA photographed this slope from orbit. The big boulders around you lie where they lie on the Moon today.'},
 {id:'genesis',x:-126,z:22,t:'The Genesis Rock',p:'genesis',d:()=>'A few kilometers from here, the crew found a white rock that is over four billion years old. It is a piece of the Moon\'s first crust.'},
 {id:'track',x:-168,z:36,t:'Rolling stones',d:()=>'Boulders still roll down slopes like this one, and orbiters can see their tracks. The main cause is rocks from space. When they hit, they shake the ground and crack the rock below. Hot days and freezing nights widen the cracks.'},
 {id:'mirror',x:-172,z:92,t:'Mirrors left behind',d:()=>'Apollo 15 left the largest set of laser mirrors on the Moon. Scientists still bounce light off it to measure how far away the Moon is.'},
 {id:'flyer',x:-5.2,z:-8.2,t:'The flyer that never flew',d:()=>'In 1969, two companies designed small rocket platforms for NASA, so one astronaut could hop across the Moon. NASA sent a car instead. Your flyer is based on those plans.'},
 {id:'glass',x:GLASS.x,z:GLASS.z,t:'Green volcanic glass',secret:1,d:()=>'Lava fountains sprayed out beads like these more than three billion years ago. Apollo 15 brought some home. In 2008, scientists found traces of water inside.'}
], WANT=6, SKY={id:'earth',t:'Home',d:()=>S&&night()?'A full Earth lights this ground about 40 times brighter than a full Moon lights yours. The dark smudge is the Moon\'s own shadow. Under it, people in Egypt are watching a total eclipse of the Sun.':'Earth always hangs in almost the same spot in this sky. It turns once a day and goes through phases, just like the Moon does at home.'}, NALL=NOTES.length+1;
/* ---------- samples to bring back: tool, how it is won, and what it is. Each trip uses another of its three places ---------- */
const KINDS=[
 {id:'soil',n:'Moon dust',tool:'scoop',w:1.8,at:[[5.5,5],[-15.5,-18],[17,-25.5]],d:()=>'Moon dust is rock and glass, crushed by billions of years of impacts. The grains stay sharp, because no wind or water wears them smooth.'},
 {id:'rake',n:'Rake pebbles',tool:'rake',w:2.4,at:[[-22.5,24],[19.5,37.5],[-16.5,-36]],d:()=>'One pull of the rake picks many small stones out of the dust. The Apollo 15 crew were the first to use one on the Moon.'},
 {id:'core',n:'Core sample',tool:'tube',hits:4,at:[[-6.5,26],[-2,-31],[-99,31.5]],d:()=>'The tube keeps the layers in order, like pages in a book. Apollo 15 drilled a core about 2.4 meters (8 feet) long and brought it home.'},
 {id:'ledge',n:'Rim basalt',tool:'hammer',hits:3,look:[2,.42,[.8,.78,.74],0],at:[[-52.5,8.5],[-24,-11.5],[-56.5,18.5]],d:()=>'Hard, dark lava from the edge of the gorge. The biggest rock Apollo 15 brought home came from the rim too. It weighed 9.6 kilograms (21 pounds).'},
 {id:'lava',n:'Bubbly basalt',tool:'tongs',w:1.6,look:[5,.17,[.62,.58,.54],-.8],at:[[-63,30],[-65,-21],[-84,20]],d:()=>'This lava was full of gas. The bubbles froze in place as it cooled, so the rock looks a bit like a sponge.'},
 {id:'breccia',n:'Black and white breccia',tool:'hammer',hits:3,look:[6,.45,[.62,.62,.64],1.5],at:[[-100.5,55],[-108,11],[-132,46]],d:()=>'A huge impact melted some rock and glued broken pieces into it. Apollo 15 found some like this, probably from the impact that dug out the Imbrium basin.'},
 {id:'white',n:'White crust rock',tool:'tongs',w:1.6,look:[4,.16,[2.5,2.5,2.45],0],at:[[-120.5,39],[-143,18],[-116,67]],d:()=>'Scientists think the young Moon was covered in melted rock. Light minerals floated up and became its first crust. This is a piece of it.'},
 {id:'glass',n:'Green glass'}
], KIND=Object.fromEntries(KINDS.map(k=>[k.id,k])), BAG=4, CASE={x:-6.4,z:-1.4}, ORANGE='#ff9f5a';
const coll=()=>{ const c=K.career(); return c.hs=c.hs||{}; }, inBag=()=>S.bag.filter(b=>b.k!=='glass').length;
const seen=()=>{ const c=K.career(); return c.hn=c.hn||{}; };

/* ---------- state ---------- */
let S=null;
function msg(t,s){ S.msg=t; S.msgT=s||4; }
function start(){
  const rv=isRv(); Object.assign(HD,HD.A); if(rv) DR.ground();
  const dk=K.dif(), rg=mulberry(hashStr(G.seed+'|climb'));
  S={D:rv?{...DIF[dk],o2:DIF[dk].o2*1.5}:DIF[dk],dk,d:K.diff(dk),rg,st:'go',t:0,slabs:SLABS.map(b=>({...b,live:true,t:0,drop:0,vy:0,y:slabY(b)})),solid:[],
    x:START.x,z:START.z,y:0,vx:0,vy:0,vz:0,a:-Math.PI/2,mode:'walk',mt:0,walk:0,spd:0,o2:100,falls:0,hits:0,ring:null,clip:null,
    cell:0,power:0,probe:0,glass:0,got:{},bag:[],box:[],wk:null,card:null,rocks:[],rt:9,quake:0,shake:0,sk:null,lk:null,jp:null,bt:null,keys:{},cy:-Math.PI/2,cp:.3,look:0,intro:0,msg:'',msgT:0,said:{},help:null,crouch:0,red:0,ix:0,iy:0,ps:0};
  S.y=under(S.x,S.z,99).y; S.smp=KINDS.filter(k=>k.at).map((k,i)=>{ const p=k.at[((K.career().hv||0)+i)%3]; return {k,x:p[0],z:p[1]}; }); const T=[CASE,...S.smp,RELAY,CELL,ECHO,GLASS,PAD,HOME,...RINGS,...NOTES]; T.forEach(o=>o.y=rockTop(o.x,o.z));
  S.solid=[{x:0,y:HOME.y,z:0,r:4.6,h:9},{...RELAY,r:.6,h:3},{...ECHO,r:.4,h:.8,k:'echo'},{...CELL,r:.28,h:.5,k:'cell'},{...HOME,r:1.05,h:1.8,k:'fly'},{...CASE,r:.38,h:.6},...S.smp.filter(q=>q.k.tool==='hammer').map(q=>({x:q.x,y:q.y,z:q.z,r:.3,h:.6})),...RINGS.map(o=>({x:o.x,y:o.y,z:o.z,r:.05,h:1.5})),...NOTES.filter(n=>!n.secret).map(n=>({x:n.x,y:n.y,z:n.z,r:.03,h:.9}))];
  S.fly={...HOME,a:-Math.PI/2,st:'ship',tilt:0}; S.light=lightNow(); SUN=SUNS[S.light].d; if(rv){ S.rv=1; S.smp=[]; S.slabs=[]; Object.assign(S,DR.START); S.y=gy(S.x,S.z,99); S.a=S.cy=2.3; DR.start(S); } G.mode='climb'; K.begin('climb',S.d); GL.key=null; if(!(K.career().hw||{})[isBase()?'h_base':rv?'h_rove':'h_climb2']) S.wantHelp=1;
}
/* a jammed stone sits level with the lower of the two lips beside it */
function slabY(b){ let hi=[]; for(let i=0;i<16;i++){ const a=i/16*TAU; hi.push(rockTop(b.x+Math.cos(a)*4.4,b.z+Math.sin(a)*4.4)); } hi.sort((p,q)=>q-p); return hi[6]-.25; }
const nGot=()=>Object.keys(S.got).length-(S.rv&&S.got.earth?1:0);
function use(n){ S.o2=Math.max(0,S.o2-n*S.D.jump); }
const CASED={soil:'dust',glass:'beads'};
function finish(ok,why){
  if(S.st!=='go') return; if(ok&&!s2rv()&&!S.pk&&K.packOffer){ S.pk=1; stow(1); const s=S; S.sk=S.lk=S.jp=S.bt=null; K.packOffer('climb',S.box.map(b=>CASED[b.k]||b.k),p=>{ if(S===s){ s.pack=p; finish(true); } }); return; } S.st=ok?'done':'lost'; S.sk=S.lk=S.jp=S.bt=null; if(s2rv()) return finishRv(ok,why); K.career().hv=(K.career().hv||0)+1;
  if(ok){ const fresh=stow(1), echo=S.probe===1, n=nGot(), pay=((echo?24:0)+S.box.reduce((a,b)=>a+3*b.q,0)+fresh*3+n*2+(S.glass?8:0)+(echo?S.o2*.08:0))*S.d.pay, pk=K.packPay?K.packPay(pay,S.pack):0, F=K.career().finds=K.career().finds||{}, nw=[]; if(S.glass){ if(!F.m_glass) nw.push('m_glass'); F.m_glass=(F.m_glass||0)+1; }
    K.end({ok:true,kind:'climb',pack:S.pack,packPay:Math.round(pk*10)/10,payout:Math.round((pay+pk)*10)/10,raw:pay,time:S.t,falls:S.falls,o2:Math.round(S.o2),glass:S.glass,notes:n,echo,samples:S.box.length,fresh2:nw},1.4); }
  else { K.end({ok:false,kind:'climb',reason:why+(S.box.length?' The samples you stowed at the ship are safe.':''),cost:Math.round(7*S.d.crash*10)/10,noDmg:true},2.6); tone(120,.6,'sawtooth',.1); buzz(200); }
}
const s2rv=()=>!!S.rv;
function finishRv(ok,why){ const c=K.career(), R=DR.result(ok); if(!isBase()) (c.hr=c.hr||{}).v=(c.hr.v||0)+1; const base={kind:'climb',time:S.t,falls:S.falls,o2:Math.round(S.o2),fresh2:[],...R};
  if(ok) K.end({...base,ok:true,payout:Math.round(R.pay*10)/10,raw:R.pay},1.4); else { K.end({ok:false,kind:'climb',rv:1,reason:why,cost:Math.round(7*S.d.crash*10)/10,noDmg:true},2.6); tone(120,.6,'sawtooth',.1); buzz(200); } }
const stars=res=>res.rv?DR.stars(res):(res.ok&&res.echo!==false?1:0)|((res.notes||0)>=WANT?2:0)|(res.glass?4:0);
const goals=()=>isRv()?DR.goals():['Bring Echo 2 back to the ship',`Find ${WANT} field notes in one trip`,'Find the green glass'];
const resultHTML=res=>res.rv?DR.resultHTML(res):`<h2 class="good">${res.echo===false?'Back at the ship':'Echo 2 is home'}</h2><div class="stats"><div><small>Time outside</small><b>${K.clock(res.time)}</b></div><div><small>Oxygen left</small><b>${res.o2}%</b></div><div><small>Field notes</small><b>${res.notes} of ${NALL}</b></div><div><small>Samples</small><b>${res.samples||'None'}</b></div></div><p class="sub" style="font-size:16px">${res.glass?'You found the green glass. Apollo 15 brought beads like these home from this same area.':'Something green is still hidden here. Look inside the long crack below the rim.'}</p><p class="sub" style="font-size:16px">All trips so far: ${Object.keys(seen()).length} of ${NALL} field notes and ${KINDS.filter(k=>coll()[k.id]).length} of ${KINDS.length} kinds of sample.</p>`;

/* ---------- ground, stones and flying ---------- */
function under(x,z,y){ let t=rockTop(x,z), o=null; for(const b of S.slabs) if(b.live&&b.y<=y+.05&&b.y>t&&hyp(x-b.x,z-b.z)<b.r){ t=b.y; o=b; } return {y:t,b:o}; }
const gy=(x,z,y)=>under(x,z,y).y;
/* your body is about 70 cm wide. If rock, the ship or gear stands closer than that, this moves you out of it. low: how high a stone right at your boots may be before it is in the way, a little more further out */
const BODY=.4, RAYS=[...Array(12)].map((_,i)=>[Math.cos(i/12*TAU),Math.sin(i/12*TAU)]);
function body(q,low){
  const x0=q.x, z0=q.z; for(const o of S.solid){ if(o.off||q.y>o.y+o.h||q.y<o.y-3) continue; const dx=q.x-o.x, dz=q.z-o.z, d=hyp(dx,dz)||1e-3, w=o.r+Math.min(BODY,o.r+.2)-d; if(w>0){ q.x+=dx/d*w; q.z+=dz/d*w; } }
  for(let n=0;n<4;n++){ let b=.01, m=null; for(const c of RAYS) for(let d=.1;d<=BODY;d+=.06) if(BODY+.03-d>b&&gy(q.x+c[0]*d,q.z+c[1]*d,q.y+.5)-q.y>low+d*.7){ b=BODY+.03-d; m=c; break; } if(!m) break; q.x-=m[0]*b*.8; q.z-=m[1]*b*.8; }
  return q.x!==x0||q.z!==z0;
}
function hold(q){ if(S.rv){ if(DR.hold(q)&&q===S&&!(S.far>0)){ S.far=8; msg('That is as far as your radio reaches.',3); } return; } const a=q.x, b=q.z; q.x=clamp(q.x,BOX.x0,BOX.x1); q.z=clamp(q.z,BOX.z0,BOX.z1); if((a!==q.x||b!==q.z)&&q===S&&!(S.far>0)){ S.far=8; msg('That is as far as your radio reaches.',3); } }
/* look along a direction for the lip of a step you could get your hands on */
function lip(x,z,y,a,lo,hi,reach){
  const dx=fx(a), dz=fz(a); for(let d=.1;d<=reach+.001;d+=.1){ const h=gy(x+dx*d,z+dz*d,y+hi); if(h-y<lo*.6) continue; const e=d+.3, X=x+dx*e, Z=z+dz*e, t=gy(X,Z,y+hi+.4), t2=gy(X+dx*.35,Z+dz*.35,y+hi+.8); if(t-y>=lo&&t-y<=hi&&Math.abs(t2-t)<.45) return {x:x+dx*(d+.05),z:z+dz*(d+.05),y:t,a}; if(t-y>hi) return null; } return null;
}
function fly(q,dt){ // one step of free flight, used by the astronaut and by the dotted line, so both always agree
  const px=q.x, pz=q.z, py=q.y; q.vy-=GR*dt; q.x+=q.vx*dt; q.z+=q.vz*dt; q.y+=q.vy*dt; q.t+=dt; hold(q);
  { const a=q.x, b=q.z; if(body(q,.36)&&gy(q.x,q.z,py+.5)-py>.3){ q.x=a; q.z=b; } } let u=under(q.x,q.z,Math.max(py,q.y)+.02);
  if(q.y<=u.y){ if(u.y-py>.3){ // a wall: slide along it or stop
      const a=gy(q.x,pz,py+.1), b=gy(px,q.z,py+.1); if(a-py<=.3&&Math.abs(q.vx)>.05){ q.z=pz; q.vz=0; } else if(b-py<=.3&&Math.abs(q.vz)>.05){ q.x=px; q.vx=0; } else { q.x=px; q.z=pz; q.vx=q.vz=0; } u=under(q.x,q.z,Math.max(py,q.y)+.02); if(q.y>u.y||u.y-py>.3) u=null; }
    if(u){ q.y=u.y; return {k:'land',b:u.b}; } }
  if(q.vy<1.2&&!(q.ng>0)){ const g=lip(q.x,q.z,q.y,q.a,1.25,2.5,.6); if(g) return {k:'grab',g}; } if(q.ng>0) q.ng-=dt; return null;
}
const PMIN=1.4, PMAX=4, UPA=48*Math.PI/180;
function jumpV(p,a){ const v=lerp(PMIN,PMAX,p)*(S.probe===1?.9:S.cell===1?.94:1); return {vx:fx(a)*v*Math.cos(UPA),vz:fz(a)*v*Math.cos(UPA),vy:v*Math.sin(UPA)}; }
function arc(p){ const v=jumpV(p,S.a), q={x:S.x,y:S.y+.02,z:S.z,a:S.a,t:0,...v}, P=[[q.x,q.y,q.z]]; let e=null; for(let i=0;i<460&&!e;i++){ e=fly(q,1/60); if(i%7===6) P.push([q.x,q.y,q.z]); } P.push([q.x,q.y,q.z]); const sp=Math.abs(q.vy), k=!e?'bad':e.k==='grab'?'grab':sp>DEADLY?'bad':sp>SAFE?'hurt':'good'; return {P,k,q,e}; }

/* ---------- what the action button does right now ---------- */
const near=(o,r)=>hyp(S.x-o.x,S.z-o.z)<r&&Math.abs(S.y-o.y)<2.4;
const NTS=()=>S&&S.rv?DR.NOTES:NOTES, notesAll=()=>S.rv?DR.NOTES.length:NALL;
const noteNear=()=>NOTES.find(n=>!S.got[n.id]&&near(n,n.secret?2.2:3));
function action(){
  const s=S; if(s.st!=='go'||s.help||s.card) return null; if(s.mode==='hang') return {k:'up',t:'Pull up',c:'#5dff8a'}; if(s.rv&&!s.jp){ const a=DR.action(); if(a!==0) return a; } if(s.mode==='work') return s.wk.q.k.hits?{k:'hit',t:'Hit',c:'#5dff8a'}:null; if(s.mode!=='walk'||s.jp) return null; const fly=s.fly;
  if(!s.rv){
  if(fly.st==='pad'&&near(PAD,2.6)) return {k:'ride',t:s.probe===1?'Fly home':'Fly up',c:'#5dff8a'};
  if(!s.probe&&near(ECHO,2.2)) return {k:'echo',t:'Pick up',c:'#ffd23d'};
  if(!s.cell&&near(CELL,1.9)) return {k:'cell',t:'Pick up',c:'#ffd23d'};
  if(s.cell===1&&near(RELAY,2.2)) return {k:'plug',t:'Plug in',c:'#5dff8a'};
  if(near(CASE,2)&&(s.bag.length||s.box.length||s.probe===1)) return s.bag.length?{k:'stow',t:'Stow',c:ORANGE}:{k:'end',t:'Go inside',c:'#5dff8a'};
  const q=s.smp.find(q=>!q.got&&near(q,1.7)); if(q) return {k:'take',t:'Collect',c:ORANGE,q};
  const n=noteNear(); if(n) return {k:'note',t:n.secret?'Collect':'Look',c:'#5fe0d0',n};
  if(fly.st==='ship'&&s.power&&near(HOME,2.4)) return {k:'ride',t:'Fly down',c:'#5dff8a'};
  if(fly.st==='ship'&&s.power&&near(RELAY,2.2)) return {k:'call',t:'Call flyer',c:'#5dff8a'};
  const r=RINGS.find(r=>near(r,2.4)); if(r&&s.clip!==r) return {k:'clip',t:'Clip in',c:'#8fd3ff',r};
  }
  const g=lip(s.x,s.z,s.y,s.a,.5,2.45,.9); if(g) return {k:'climb',t:'Climb',c:'#5dff8a',g};
  const e=edge(); if(e) return {k:'down',t:'Climb down',c:'#fbe9d0',e}; return null;
}
function edge(){ // at the lip of a drop, looking out
  const s=S, dx=fx(s.a), dz=fz(s.a); for(let d=.3;d<1;d+=.1){ const h=gy(s.x+dx*d,s.z+dz*d,s.y+.1); if(s.y-h>1.7){ const x=s.x+dx*(d-.1), z=s.z+dz*(d-.1); return {x,z,y:gy(x-dx*.2,z-dz*.2,s.y+.3),a:wrap(s.a+Math.PI)}; } } return null;
}
function hang(g,auto){ const s=S; s.mode='hang'; s.mt=0; s.g=g; s.auto=auto?1:0; s.a=g.a; s.vx=s.vy=s.vz=0; s.spd=0; s.jp=null; s.h0=[s.x,s.y,s.z]; }
const hangAt=g=>[g.x-fx(g.a)*.42,g.y-2.1,g.z-fz(g.a)*.42];
function act(){
  const q=action(); if(!q) return; const s=S;
  if(s.rv&&/^(on|off|home|fend|job)$/.test(q.k)) DR.act(q);
  else if(q.k==='up') pull();
  else if(q.k==='climb'){ hang(q.g,true); use(.8); tone(170,.07,'triangle',.08); }
  else if(q.k==='down'){ hang(q.e,false); s.kd=1; tone(150,.07,'triangle',.08); if(!s.said.hang){ s.said.hang=1; msg('Pull up, or let go to drop. The Moon is kind to your knees.',5); } }
  else if(q.k==='clip'){ s.clip=s.ring=q.r; tone(1250,.05,'square',.07); setTimeout(()=>tone(1700,.06,'square',.07),70); buzz(25); if(!s.said.clip){ s.said.clip=1; msg('Clipped in. If you fall, the line catches you, and you come back here.',5); } }
  else if(q.k==='note') openNote(q.n);
  else if(q.k==='cell'){ s.cell=1; s.solid.find(o=>o.k==='cell').off=1; grabFx(); msg('A spare battery. The landing beacon needs one.',5); }
  else if(q.k==='plug'){ s.cell=2; s.power=1; buzz(60); [392,523,659].forEach((f,i)=>setTimeout(()=>tone(f,.25,'triangle',.1),i*110)); msg(s.probe?'Beacon on. The flyer is on its way down.':'Beacon on. The flyer is coming. It can take you up to the ship and back.',5.5); send(); }
  else if(q.k==='echo'){ s.probe=1; grabFx(); s.quake=2.6; s.shake=.6; s.rt=3.5; s.solid.find(o=>o.k==='echo').off=1; send(); msg(s.power?'You have Echo 2. The ground is shaking. Watch the slope above you.':'You have Echo 2. The flyer needs a beacon to land by, so find a battery for it.',6); }
  else if(q.k==='call'){ send(); tone(523,.12,'triangle',.1); msg('The flyer is on its way down.',4); }
  else if(q.k==='stow'){ const n=s.bag.length, first=!s.box.length&&!s.air; stow(); tone(300,.08,'square',.05); setTimeout(()=>tone(660,.16,'triangle',.1),90); buzz(30); if(first){ s.air=1; s.o2=Math.min(100,s.o2+35); } msg((n>1?n+' samples stowed.':'Sample stowed.')+(first?' You also topped up your oxygen from the ship.':''),4.5); }
  else if(q.k==='end'){ if(s.probe===1||s.sure>s.t){ finish(true); } else { s.sure=s.t+6; msg('Tap Go inside again to end this trip. Echo 2 is still out there.',5); } }
  else if(q.k==='take') work(q.q); else if(q.k==='hit') strike();
  else if(q.k==='ride'){ s.mode='ride'; s.mt=0; s.spd=0; s.clip=null; s.p0=[s.x,s.y,s.z]; go(s.fly.st==='pad'?-1:1,1); quiet(); tone(300,.3,'triangle',.08); msg('Hold on to the handles. The flyer knows the way.',5); }
}
/* ---------- collecting ---------- */
function stow(all){ const s=S, c=coll(); let fresh=0; for(const b of s.bag){ if(!c[b.k]) fresh++; c[b.k]=(c[b.k]||0)+1; s.box.push(b); } s.fresh=(s.fresh||0)+fresh; s.bag=[]; K.save(); return s.fresh; }
function work(q){
  const s=S; if(inBag()>=BAG){ msg('Your bag is full. Take the samples back to the case by the ship.',4.5); tone(200,.12,'square',.05); return; }
  s.mode='work'; s.mt=0; s.spd=0; s.jp=null; s.a=Math.atan2(q.x-s.x,q.z-s.z); s.wk={q,t:0,ok:0,miss:0,sw:9,free:0,dp:0}; if(q.k.hits&&!s.said.hit){ s.said.hit=1; msg('Tap Hit when the marker is in the green.',5); }
}
const HITW={easy:.17,realistic:.13,hard:.09}, hitAt=t=>.5-.5*Math.cos(t*2.7);
function strike(){ const s=S, w=s.wk; if(!w||w.sw<.35||w.t<.35) return; w.sw=0; if(Math.abs(hitAt(w.t)-.5)<HITW[s.dk]){ w.ok++; tone(w.q.k.tool==='tube'?240+w.ok*60:520+w.ok*70,.1,'triangle',.13); buzz(25); dust(w.q.x,w.q.y+.1,w.q.z,8,.9); } else { w.miss++; use(1); tone(140,.09,'square',.06); buzz(12); msg('That one glanced off.',1.6); } }
function working(dt,im){
  const s=S, w=s.wk, k=w.q.k; w.t+=dt; w.sw+=dt; if(im<.3) w.free=1; else if(w.free&&im>.6&&w.t>.3){ s.mode='walk'; s.wk=null; return; } // walk away to stop
  const d=hyp(w.q.x-s.x,w.q.z-s.z), want=k.tool==='hammer'?.75:.7; if(Math.abs(d-want)>.03){ const m=clamp(d-want,-dt,dt), X=s.x+(w.q.x-s.x)/(d||1)*m, Z=s.z+(w.q.z-s.z)/(d||1)*m, y=gy(X,Z,s.y+.5); if(Math.abs(y-s.y)<.25){ s.x=X; s.z=Z; s.y=y; } }
  if(!k.hits&&(w.tk=(w.tk||0)-dt)<0){ w.tk=.3; tone(90+Math.random()*50,.05,'triangle',.05); if(k.tool!=='tongs') dust(w.q.x,w.q.y,w.q.z,3,.4); }
  w.dp+=((k.hits?w.ok/k.hits:clamp(w.t/k.w,0,1))-w.dp)*Math.min(1,dt*14);
  if(k.hits?w.ok>=k.hits&&w.sw>.45:w.t>=k.w){ w.q.got=1; s.bag.push({k:k.id,q:clamp(1-w.miss*.15,.4,1)}); s.mode='walk'; s.wk=null; grabFx(); const c=coll(), n=inBag(); c.known=c.known||{};
    if(!c.known[k.id]){ c.known[k.id]=1; K.save(); s.card={n:{t:k.n,d:k.d,hd:'New sample'},t:0}; s.sk=s.lk=s.bt=null; } else msg(`${k.n}. ${n} of ${BAG} in your bag.`,4); }
}
function openNote(n){ const s=S; s.got[n.id]=1; if(s.rv){ const c=K.career(); (c.hr=c.hr||{}).n=c.hr.n||{}; c.hr.n[n.id]=1; } else seen()[n.id]=1; K.save(); if(n.secret){ s.glass=1; s.bag.push({k:'glass',q:1}); } s.card={n,t:0}; s.sk=s.lk=s.jp=s.bt=null; s.spd=0; if(n.p) K.loadImg('a15-'+n.p+'.webp',()=>{}); tone(784,.1,'triangle',.09); setTimeout(()=>tone(988,.16,'triangle',.09),90); buzz(30); }
function closeCard(){ const s=S, was=s.card; s.card=null; tone(700,.07,'triangle',.06); if(was&&was.n.hd&&!s.rv){ if(inBag()>=BAG) msg('Your bag is full. Take the samples back to the case by the ship.',5); return; } if(was&&was.n.after) was.n.after(); if(was&&was.n.hd) return; const n=nGot(), w=s.rv?DR.WANT:WANT; if(n===w&&was.n!==SKY) msg(`That's ${w} field notes. Goal reached.`,4); }
function grabFx(){ tone(660,.12,'triangle',.1); setTimeout(()=>tone(880,.2,'triangle',.1),110); buzz(40); }
function pull(){ const s=S; if(s.mode!=='hang'||s.mt<.15) return; s.mode='pull'; s.mt=0; use(1); }
function letGo(){ const s=S; if(s.mode!=='hang'||s.mt<.25) return; s.mode='air'; s.mt=0; s.from=s.y; s.ng=.9; s.x-=fx(s.g.a)*.1; s.z-=fz(s.g.a)*.1; s.vx=-fx(s.g.a)*.15; s.vz=-fz(s.g.a)*.15; s.vy=0; }
function jump(){ const s=S, j=s.jp; s.jp=null; if(!j||s.mode!=='walk'||j.p<.06) return; Object.assign(s,jumpV(j.p,s.a)); s.mode='air'; s.mt=0; s.from=s.y; s.y+=.02; s.ng=0; s.t2=0; use(1+1.2*j.p); dust(s.x,s.y,s.z,14,1); tone(120,.1,'sine',.12); buzz(20); }

/* ---------- time step ---------- */
function land(v){
  const s=S; s.mode='walk'; s.mt=0; s.vx=s.vy=s.vz=0; s.crouch=clamp(v/5,.12,1); dust(s.x,s.y,s.z,Math.round(6+v*6),.4+v*.25); if(v>.8){ tone(70+20*Math.random(),.14,'sine',clamp(v*.05,.05,.28)); buzz(Math.round(8+v*8)); }
  if(v>DEADLY) fell('You hit the ground hard.'); else if(v>SAFE) hurt(S.D.hit*.6,'That was a long drop.');
}
function hurt(n,m){ const s=S; s.o2=Math.max(0,s.o2-n); s.hits++; s.red=1; s.shake=1; buzz(120); tone(110,.3,'sawtooth',.1); if(m) msg(m+' Your suit is leaking oxygen.',3.5); }
function fell(m){ const s=S; if(s.mode==='fade') return; s.falls++; s.red=1; s.mode='fade'; s.mt=0; s.why=m; buzz(200); tone(90,.7,'sawtooth',.12); }
function quiet(){ const s=S; s.rocks.forEach(r=>{ if(r.o) s.solid.splice(s.solid.indexOf(r.o),1); }); s.rocks=[]; }
function respawn(){ const s=S, r=s.ring; s.o2=Math.max(0,s.o2-s.D.fall); s.mode='walk'; s.mt=0; s.vx=s.vy=s.vz=0; backTo(r||(s.rv?{x:s.rov.x,z:s.rov.z+2.6}:START)); s.clip=r; quiet(); s.cy=s.a; msg(s.why+(r?' You are back at your last blue ring.':' Clip in at the blue rings to stay safe.'),5); s.snap=1; }
/* the flattest standing place beside a ring */
function spot(r,R=1.1){ if(r.sp) return r.sp; let b=null, bd=1e9; for(let i=0;i<12;i++){ const a=i/12*TAU, x=r.x+Math.cos(a)*R, z=r.z+Math.sin(a)*R, no=S.solid.some(o=>!(o.x===r.x&&o.z===r.z)&&hyp(o.x-x,o.z-z)<o.r+BODY+.1), y=rockTop(x,z); let d=Math.abs(y-rockTop(r.x,r.z))+(no?50:0); for(let j=0;j<8;j++) d+=Math.abs(rockTop(x+Math.cos(j/8*TAU)*.7,z+Math.sin(j/8*TAU)*.7)-y); if(d<bd){ bd=d; b=[x,z]; } } return r.sp=b; }
function backTo(r){ const s=S; [s.x,s.z]=spot(r); s.y=gy(s.x,s.z,999); for(const b of s.slabs){ b.live=true; b.t=b.drop=b.vy=0; } }
function stick(){ const s=S, k=s.keys; let x=0,y=0; if(s.sk){ x=(s.sk.cx-s.sk.x)/50; y=-(s.sk.cy-s.sk.y)/50; } x+=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0); y+=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0); const m=hyp(x,y); if(m>1){ x/=m; y/=m; } return m<.14?[0,0]:[x,y]; }
function step(dt){
  const s=S; if(s.intro<5&&s.st==='go'){ s.intro+=dt; if(s.intro>=5){ s.intro=9; if(s.wantHelp){ s.wantHelp=0; openHelp(); } else hello(); } return; }
  if(s.card){ s.card.t+=dt; return; } if(s.help) return; if(s.msgT>0) s.msgT-=dt; if(s.far>0) s.far-=dt; s.red=Math.max(0,s.red-dt*1.6); s.shake*=Math.exp(-dt*4); s.crouch=Math.max(0,s.crouch-dt*2.2); s.mt+=dt;
  if(s.st!=='go') return; s.t+=dt;
  if(s.mode!=='ride'&&s.mode!=='fade'&&s.mode!=='lift'){ s.o2-=s.D.o2*dt; if(s.o2<25&&!s.said.low){ s.said.low=1; msg(s.rv?'Oxygen is low. Get back to the ship.':'Oxygen is low. Head back to the beacon.',4); } if(s.o2<25&&(s.beep=(s.beep||0)-dt)<=0){ s.beep=s.o2<10?.7:1.6; tone(980,.07,'square',.04); } if(s.o2<=0){ s.o2=0; finish(false,'You ran out of oxygen.'); return; } }
  const [ix,iy]=stick(), im=hyp(ix,iy); s.ix=ix; s.iy=iy;
  flyer(dt); if(s.mode==='walk') walk(dt,ix,iy,im); else if(s.mode==='work') working(dt,im);
  else if(s.mode==='air'){
    const e=fly2(s,dt); if(e&&e.k==='land') land(Math.abs(s.vy)); else if(e){ const v=Math.abs(s.vy); hang(e.g,false); use(.8); tone(200,.08,'triangle',.12); buzz(45); if(v>5) hurt(4); }
    else if(s.clip&&s.vy<-SAFE-.1&&s.y-gy(s.x,s.z,s.y)>1.5&&hyp(s.x-s.clip.x,s.z-s.clip.z)<LINE+4){ s.mode='line'; s.mt=0; s.falls++; s.p0=[s.x,s.y,s.z]; s.o2=Math.max(0,s.o2-4); buzz(90); tone(240,.2,'sawtooth',.08); msg('The line caught you.',3); }
  }
  else if(s.mode==='line'){ const r=s.clip, k=sst(.6,2.4,s.mt), p=s.p0, sw=Math.sin(s.mt*4)*Math.exp(-s.mt*1.2), [X,Z]=spot(r); s.x=lerp(p[0],X,k)+sw*.5*(1-k); s.z=lerp(p[2],Z,k); s.y=lerp(p[1]-1.1*sst(0,.35,s.mt)+.4*sw,r.y,k)+Math.sin(Math.PI*k)*2.5; s.y=Math.max(s.y,gy(s.x,s.z,999)+.1); if(s.mt>2.5){ s.mode='walk'; s.mt=0; backTo(r); } }
  else if(s.mode==='hang'){
    const g=s.g, h=hangAt(g), k=sst(0,.22,s.mt); s.x=lerp(s.h0[0],h[0],k); s.y=Math.max(lerp(s.h0[1],h[1],k),gy(s.x,s.z,s.y+.4)); s.z=lerp(s.h0[2],h[2],k);
    if(s.auto&&s.mt>.28) pull(); else { if(!s.sk&&!im) s.kd=0; if(iy>.6&&!s.kd&&s.mt>.45) pull(); else if(Math.abs(ix)>.3&&s.mt>.25){ const v=ix*.85*dt, x=g.x-fz(g.a)*v, z=g.z+fx(g.a)*v, q=lip(x-fx(g.a)*.6,z-fz(g.a)*.6,g.y-2,g.a,1.5,2.5,1); if(q){ g.x=lerp(g.x,q.x,.4)-fz(g.a)*v*.6; g.z=lerp(g.z,q.z,.4)+fx(g.a)*v*.6; g.y+=(q.y-g.y)*.2; s.walk+=Math.abs(v)*3; } } } s.o2-=dt*.2; }
  else if(s.mode==='pull'){ const g=s.g, k=clamp(s.mt/(g.y-s.h0[1]<1.3&&s.auto?.75:1.1),0,1), h=hangAt(g); if(!s.pp) s.pp=[s.x,s.y,s.z]; const f=sst(.45,1,k)*1.02, X=g.x+fx(g.a)*.5, Z=g.z+fz(g.a)*.5; s.x=lerp(s.pp[0],X,f); s.z=lerp(s.pp[2],Z,f); s.y=lerp(s.pp[1],gy(X,Z,g.y+.6),sst(0,.72,k)); if(k>=1){ s.pp=null; s.mode='walk'; s.mt=0; s.x=X; s.z=Z; s.y=gy(X,Z,g.y+.6); dust(s.x,s.y,s.z,6,.4); } }
  else if(s.mode==='ride'){ const f=s.fly, k=sst(0,1,s.mt), D=f.y+DECK; if(s.mt<1.2){ s.x=lerp(s.p0[0],f.x,k); s.z=lerp(s.p0[2],f.z,k); s.y=lerp(s.p0[1],D,k)+.45*Math.sin(Math.PI*k); s.a=wrap(s.a+wrap(f.a-s.a)*Math.min(1,dt*6)); } else { const q=Math.sin(f.tilt)*DECK; s.x=f.x+fx(f.a)*q; s.z=f.z+fz(f.a)*q; s.y=D; s.a=f.a; } }
  else if(s.mode==='fade'){ if(s.mt>1.5) respawn(); if(s.o2<=0) finish(false,'You ran out of oxygen.'); }
  if(s.clip&&s.mode==='walk'&&hyp(s.x-s.clip.x,s.z-s.clip.z)>LINE){ s.clip=null; tone(500,.08,'square',.05); if(!s.said.un){ s.said.un=1; msg('Your line ran out and let go. Clip in at the next blue ring.',4.5); } }
  if(s.rv){ DR.step(dt,ix,iy); return; }
  hazards(dt); ping(dt);
  const say=(k,c,t,n)=>{ if(c&&!s.said[k]&&!(s.msgT>1.2)){ s.said[k]=1; msg(t,n||5.5); } };
  say('sky',s.t>45&&!s.got.earth,'Drag up on the right to look at the sky. Earth is in the south.',5); say('n1',NOTES.some(n=>!s.got[n.id]&&!n.secret&&near(n,14))&&s.t>4,'The teal light marks something worth a look.',5); say('edge',s.x<-27&&s.x>-40,'Hold Jump to see where you will land. Slide up for more power, then let go.',7); say('crack',s.x<-33&&hyp(s.x+41,s.z-9)<13,'A deep crack. The stones in it are loose, so cross fast, jump it, or walk around.',6);
  say('smp',s.smp.some(q=>!q.got&&near(q,16)),'Orange lights mark samples. Your bag holds four.',5); say('relay',s.x<-56&&!s.power&&hyp(s.x-RELAY.x,s.z-RELAY.z)<15,'The landing beacon is dead. There is a battery on top of the big boulder uphill.',6.5); say('roll',s.x<-82&&!s.probe,'Loose rock can roll down here. Red dots show its path.',6); say('ech',!s.probe&&hyp(s.x-ECHO.x,s.z-ECHO.z)<40,'Echo 2 is close. Follow the beeps.',5); say('back',s.probe===1&&s.power,'Head back up to the beacon. The flyer can take you home.',6);
}
const hello=()=>S.rv?msg('Walk up to the rover and tap Drive.',6):msg('Echo 2 is down the slope. Look around on the way.',6);
function ping(dt){ const s=S; if(s.probe||s.mode==='ride') return; const d=hyp(s.x-ECHO.x,s.z-ECHO.z); if(d>60) return; if((s.pg=(s.pg||0)-dt)<0){ s.pg=clamp(d/22,.35,2.6); tone(1320,.07,'sine',.02+.05*(1-d/60)); } }
function fly2(q,dt){ const n=Math.max(1,Math.ceil(dt*60)); let e=null; for(let i=0;i<n&&!e;i++) e=fly(q,dt/n); return e; }
/* can you walk that way? 1 yes, 2 a step up you could climb, 3 a drop, 0 no */
function way(x,z,dx,dz){
  const s=S; for(const o of s.solid) if(!o.off&&s.y<o.y+o.h&&s.y>o.y-3&&hyp(x+dx*.12-o.x,z+dz*.12-o.z)<o.r+Math.min(BODY,o.r+.2)&&dx*(o.x-x)+dz*(o.z-z)>0) return 0;
  const h1=gy(x+dx*.16,z+dz*.16,s.y+.6), h2=gy(x+dx*.36,z+dz*.36,s.y+.6), up=Math.max(h1,h2-.1)-s.y; if(up>.38) return 2; let lo=0; for(const d of [.4,.65,.95]) lo=Math.max(lo,s.y-gy(x+dx*d,z+dz*d,s.y+.4)-d*.75); return lo>.85?3:1;
}
function walk(dt,ix,iy,im){
  const s=S, x0=s.x, z0=s.z; if(s.jp){ s.a=wrap(s.a-ix*1.5*dt); s.spd=0; if(s.keys.Space) s.jp.p=Math.min(1,s.jp.p+dt*.6); return; }
  let tx=0,tz=0; if(im){ const f=[fx(s.cy),fz(s.cy)]; tx=f[0]*iy-f[1]*ix; tz=f[1]*iy+f[0]*ix; const l=hyp(tx,tz)||1; tx/=l; tz/=l; s.a=wrap(s.a+wrap(Math.atan2(tx,tz)-s.a)*Math.min(1,dt*9)); }
  const gr=(gy(s.x+fx(s.a)*.7,s.z+fz(s.a)*.7,s.y+1)-gy(s.x-fx(s.a)*.7,s.z-fz(s.a)*.7,s.y+1))/1.4; s.gr=lerp(s.gr||0,clamp(gr,-1,1),Math.min(1,dt*6));
  const vmax=(s.probe===1?3.1:3.5)*im*clamp(1-.62*Math.max(0,s.gr),.5,1); s.spd+=(vmax-s.spd)*Math.min(1,dt*4); if(s.spd<.02) s.spd=0;
  if(s.spd){ const dx=im?tx:fx(s.a), dz=im?tz:fz(s.a); let ok=null, w0=way(s.x,s.z,dx,dz); const v=s.spd*dt, fits=(X,Z)=>{ const q={x:s.x+X*v,z:s.z+Z*v,y:s.y}; body(q,.36); return (q.x-s.x)*X+(q.z-s.z)*Z>v*.5; }; if(w0===1&&!fits(dx,dz)) w0=2; if(w0===1) ok=[dx,dz,1]; else for(const a of [.45,-.45,.9,-.9,1.25,-1.25]){ const c=Math.cos(a), n=Math.sin(a), X=dx*c-dz*n, Z=dx*n+dz*c; if(way(s.x,s.z,X,Z)===1&&fits(X,Z)){ ok=[X,Z,c]; break; } }
    if(w0!==1&&im>.6){ s.ps+=dt; if(s.ps>.2&&w0===2){ const g=lip(s.x,s.z,s.y,Math.atan2(dx,dz),.36,1.25,.8); if(g){ s.ps=0; hang(g,true); s.mt=.1; use(.4); return; } } if(s.ps>.45&&w0===3){ const q={x:s.x,y:s.y+.02,z:s.z,a:s.a,t:0,ng:1,vx:dx*1.7,vy:.35,vz:dz*1.7}; let e=null; for(let i=0;i<300&&!e;i++) e=fly(q,1/60); s.ps=0; // hop down only where the landing is safe
      if(e&&Math.abs(q.vy)<SAFE-.7){ s.mode='air'; s.mt=0; s.from=s.y; s.ng=1; s.vx=dx*1.7; s.vz=dz*1.7; s.vy=.35; return; } if(!s.said.far){ s.said.far=1; msg('Too far to hop down. Use Climb down to hang from the edge first.',4.5); } } } else s.ps=0;
    if(ok){ const l=v*Math.max(.35,ok[2]); s.x+=ok[0]*l; s.z+=ok[1]*l; hold(s); s.walk+=l; const st=Math.floor(s.walk/1.15); if(st!==s.lst){ s.lst=st; foot(st); } } else s.spd*=.5; }
  else s.ps=0;
  { const a=s.x, b=s.z; if(body(s,.36)&&Math.abs(gy(s.x,s.z,s.y+.5)-gy(a,b,s.y+.5))>.35){ s.x=a; s.z=b; } }
  const u=gy(s.x,s.z,s.y+.7); if(s.y-u>.75&&s.y-gy(x0,z0,s.y+.7)<=.75&&(x0!==s.x||z0!==s.z)){ // you never run off a dangerous edge by accident: stop there, and Climb down or Jump take it from here
    const q={x:s.x,y:s.y+.02,z:s.z,a:s.a,t:0,ng:.5,vx:fx(s.a)*s.spd,vy:0,vz:fz(s.a)*s.spd}; let e=null; for(let i=0;i<300&&!e;i++) e=fly(q,1/60); if(!e||Math.abs(q.vy)>=SAFE-.7){ s.x=x0; s.z=z0; s.spd=0; return; } }
  if(s.y-u>.75){ s.mode='air'; s.mt=0; s.from=s.y; s.ng=.5; s.vx=fx(s.a)*s.spd; s.vz=fz(s.a)*s.spd; s.vy=0; s.jp=null; return; } s.y+=(u-s.y)*Math.min(1,dt*13);
}
/* a boulder that rolls and hops down the slope. Its whole path is worked out first, so the red dots tell the truth */
function rollPath(x,z){
  const P=[], R=.75, H=(x,z)=>lerp(rockTop(x,z),(rockTop(x-.4,z)+rockTop(x+.4,z)+rockTop(x,z-.4)+rockTop(x,z+.4))/4,.6), q={x,z,y:H(x,z)+1.2,vx:-1.2,vy:0,vz:.6}; if(rockTop(x,z)-soil(x,z)>.5) return P; let still=0;
  for(let i=0;i<60*14;i++){ const ox=q.x, oz=q.z; q.vy-=GR/60; q.x+=q.vx/60; q.y+=q.vy/60; q.z+=q.vz/60; const e=1.1; let g=H(q.x,q.z)+R*.85, hit=0;
    if(g-q.y>.35){ const nx=H(ox-e,oz)-H(ox+e,oz), nz=H(ox,oz-e)-H(ox,oz+e), l=hyp(nx,nz)||1, d=(q.vx*nx+q.vz*nz)/l; if(d<0){ q.vx-=nx/l*d*1.45; q.vz-=nz/l*d*1.45; } else { q.vx*=-.4; q.vz*=-.4; } q.x=ox; q.z=oz; g=H(ox,oz)+R*.85; hit=1; } // the side of a boulder: bounce off it
    if(q.y<g){ const nx=(H(q.x-e,q.z)-H(q.x+e,q.z))/(2*e), nz=(H(q.x,q.z-e)-H(q.x,q.z+e))/(2*e), l=hyp(nx,1,nz), d=(q.vx*nx+q.vy+q.vz*nz)/l; q.y=g; if(d<0){ const k=-d*1.42/l; q.vx+=nx*k; q.vy+=k; q.vz+=nz*k; } q.vx+=nx*GR*.012; q.vz+=nz*GR*.012; const v=hyp(q.vx,q.vz); if(v>8.5){ q.vx*=8.5/v; q.vz*=8.5/v; } if(d<-.25) hit=1; }
    if(i%2===0) P.push([q.x,q.y,q.z,0]); if(hit) P[P.length-1][3]=1; still=hyp(q.vx,q.vz)<.25?still+1:0; if(still>30||q.x<BOX.x0-10||q.z>BOX.z1+10||q.z<BOX.z0-10) break; } return P;
}
/* the flyer: a small rocket platform like the ones NASA had designed in 1969. It waits by the ship and comes down once the beacon has power, and carries you either way */
const DECK=.63, RIDE=10;
function go(dir,rider){ const f=S.fly; f.st='fly'; f.dir=dir; f.r=rider; f.t=rider?-1.2:0; S.solid.find(o=>o.k==='fly').off=1; }   // dir 1 goes down to the pad, -1 up to the ship
function send(){ if(S.fly.st==='ship'&&S.power) go(1,0); }
function flyAt(k){ // 0 beside the ship, 1 on the pad: straight up, across, straight down, and never close to the rock
  const e=sst(.1,.9,k), x=lerp(HOME.x,PAD.x,e), z=lerp(HOME.z,PAD.z,e), up=Math.min(sst(0,.3,k),sst(1,.7,k)); return [x,Math.max(lerp(HOME.y,PAD.y,sst(.3,.95,k))+9*up*(1-k*.4),rockTop(x,z)+5*Math.min(1,up*2.5)),z];
}
function flyer(dt){
  const s=S, f=s.fly; f.on=0; f.tilt=0; if(f.st!=='fly') return; f.t+=dt; const j=clamp(f.t/RIDE,0,1), end=f.dir>0?PAD:HOME, from=f.dir>0?HOME:PAD, p=flyAt(f.dir>0?j:1-j);
  f.x=p[0]; f.y=p[1]; f.z=p[2]; f.on=j>0&&j<1?1:0; if(f.on){ f.tilt=.2*Math.sin(TAU*clamp(j*1.25-.125,0,1)); f.a=wrap(f.a+wrap(Math.atan2(end.x-from.x,end.z-from.z)-f.a)*Math.min(1,dt*2.5)); }
  if(j>=1){ f.st=f.dir>0?'pad':'ship'; Object.assign(s.solid.find(o=>o.k==='fly'),{x:end.x,y:end.y,z:end.z,off:0}); if(!f.r){ if(!(s.msgT>1)) msg('The flyer has landed by the beacon.',4); } else if(f.dir<0&&s.probe===1) finish(true); else { f.r=0; [s.x,s.z]=spot(end,1.75); s.y=gy(s.x,s.z,s.y+.5); s.mode='walk'; s.mt=0; s.spd=0; if(f.dir<0&&s.bag.length) msg('The sample case is by the leg of the ship.',4); } return; }
  if(!f.on) return; const g=rockTop(f.x,f.z), h=f.y-g; if(h<5) for(let i=0;i<3;i++) if(Math.random()<dt*50){ const a=Math.random()*TAU, q=.8+h*.3; dust(f.x+Math.cos(a)*q,g,f.z+Math.sin(a)*q,1,3.2-h*.45); }
  if(f.r){ s.shake=Math.max(s.shake,.12); if((f.s=(f.s||0)-dt)<0){ f.s=.16; tone(44+Math.random()*10,.24,'sawtooth',.035); } }
}
function hazards(dt){
  const s=S; for(const b of s.slabs){ if(!b.c) continue; if(b.live){ const on=s.mode==='walk'&&Math.abs(s.y-b.y)<.15&&hyp(s.x-b.x,s.z-b.z)<b.r; if(on||b.t>0){ if(!b.t){ tone(150,.2,'sawtooth',.07); buzz(40); } b.t+=dt; if(Math.random()<dt*22) dust(b.x+(Math.random()-.5)*2,b.y-.5,b.z+(Math.random()-.5)*2,1,.3); if((b.tk=(b.tk||0)-dt)<0){ b.tk=.35; buzz(15); tone(70+Math.random()*40,.08,'sawtooth',.05); } } if(b.t>s.D.crumb){ b.live=false; b.vy=0; s.shake=.7; tone(60,.4,'sine',.25); buzz(110); dust(b.x,b.y,b.z,26,1.4); } } else if(b.drop>-14){ b.vy-=GR*dt; b.drop+=b.vy*dt; } }
  s.quake=Math.max(0,s.quake-dt); if(s.quake>0){ s.shake=Math.max(s.shake,.35); if((s.qk=(s.qk||0)-dt)<0){ s.qk=.25; buzz(30); tone(45+Math.random()*20,.25,'sine',.16); } }
  if(s.x<-86&&s.mode!=='fade'&&s.rocks.filter(r=>!r.rest).length<2){ s.rt-=dt*(s.probe?1.5:.6); if(s.rt<=0){ s.rt=s.D.rock*(.7+.6*s.rg()); // pick the start whose path passes nearest to where you are heading
      let best=null,bd=1e9; for(let i=0;i<7;i++){ const P=rollPath(clamp(s.x+34+s.rg()*14,-150,-62),s.z-26+s.rg()*34); let m=1e9; for(const p of P) m=Math.min(m,hyp(p[0]-s.x-fx(s.a)*s.spd*2,p[2]-s.z-fz(s.a)*s.spd*2)); if(m<bd){ bd=m; best=P; } } if(best&&best.length>40&&bd<14){ s.rocks.push({P:best,t:-2.2,r:.75,x:best[0][0],y:best[0][1],z:best[0][2],sp:0}); tone(55,.4,'sine',.16); buzz(35); } } }
  for(const r of s.rocks){ r.t+=dt; const i=Math.max(0,r.t*30), k=Math.min(r.P.length-2,i|0), f=Math.min(1,i-k), a=r.P[k], b=r.P[k+1], ox=r.x, oz=r.z; r.x=lerp(a[0],b[0],f); r.y=lerp(a[1],b[1],f); r.z=lerp(a[2],b[2],f); r.sp+=hyp(r.x-ox,r.z-oz)/r.r; r.hd=Math.atan2(r.x-ox,r.z-oz)||r.hd; if(i>=r.P.length-2){ if(!r.rest){ r.rest=1; r.o={x:r.x,y:r.y-r.r,z:r.z,r:r.r*.85,h:r.r*2}; s.solid.push(r.o); } continue; } if(r.t<0) continue; const d=hyp(r.x-s.x,r.z-s.z);
    if((a[3]||b[3])&&!r.dn){ r.dn=1; dust(r.x,r.y-.6,r.z,8,.9); if(d<40) tone(50+Math.random()*12,.14,'sine',clamp(.24-d*.006,0,.24)); } else if(!a[3]&&!b[3]) r.dn=0;
    if(!r.hit&&s.mode!=='fade'&&s.mode!=='line'&&s.mode!=='ride'&&d<r.r+.3&&r.y-r.r<s.y+1.8&&r.y+r.r>s.y){ r.hit=1; hurt(s.D.hit,'A rock hit you.'); s.pp=null; s.mode='air'; s.mt=0; s.from=s.y; s.ng=.8; s.jp=null; s.vx=fx(r.hd)*1.6; s.vz=fz(r.hd)*1.6; s.vy=1.5; s.y+=.05; } }
  { const L=s.rocks.filter(r=>r.rest); if(L.length>4||L.length&&hyp(L[0].x-s.x,L[0].z-s.z)>60){ const r=L[0]; s.rocks.splice(s.rocks.indexOf(r),1); s.solid.splice(s.solid.indexOf(r.o),1); } }   // a rock that has stopped stays where it lies
}

/* ---------- touch and keys ---------- */
const big=()=>K.H>K.W;
const btns=()=>{ if(S.rv&&S.mode!=='walk'&&S.mode!=='air'&&S.mode!=='hang'&&S.mode!=='pull') return DR.btns(); const X=K.W-K.SA.r-20, Y=K.H-K.SA.b-(big()?34:20), r=big()?50:44; const o=[{k:'jump',x:X-r,y:Y-r,r}]; const a=action(); if(a) o.push({...a,x:big()?X-r*1.05:X-r*3.35,y:big()?Y-r*3.35:Y-r,r:big()?46:42}); return o; };
function openHelp(){ S.help={k:isBase()?'h_base':S.rv?'h_rove':'h_climb',t:0}; S.sk=S.lk=S.jp=S.bt=null; (K.career().hw=K.career().hw||{})[isBase()?'h_base':S.rv?'h_rove':'h_climb2']=1; K.save(); }
function down(ev){
  const s=S, id=ev.pointerId, x=ev.clientX, y=ev.clientY; if(s.st!=='go') return; try{ K.cv.setPointerCapture(id); }catch(_){}
  if(s.card){ if(s.card.t>.4) closeCard(); return; } if(s.help){ if(s.help.t>.35){ s.help=null; hello(); tone(700,.07,'triangle',.06); } return; } if(s.intro<5){ if(s.intro>.4) s.intro=4.99; return; } if(s.mode==='lift'){ if(s.mt>2.5) DR.endLift(); return; }
  const h=K.helpAt(); if(hyp(x-h.x,y-h.y)<h.r+8){ openHelp(); return; }
  for(const b of btns()) if(hyp(x-b.x,y-b.y)<b.r+10){ if(b.k==='jump'){ if(s.mode==='hang') letGo(); else if(s.mode==='walk') s.jp={id,x,y,cx:x,cy:y,p:.55}; } else { s.bt={id,k:b.k}; if(b.fn) b.fn(); else if(!b.hold) act(); } return; }
  if(s.mode==='job'){ DR.touch('down',ev); return; }
  if(x<K.W*.5&&!s.sk) s.sk={id,x,y,cx:x,cy:y}; else if(!s.lk) s.lk={id,x,y};
}
function move(ev){
  const s=S, id=ev.pointerId, x=ev.clientX, y=ev.clientY; if(s.mode==='job') DR.touch('move',ev);
  if(s.sk&&s.sk.id===id){ const k=s.sk; k.cx=x; k.cy=y; const d=hyp(x-k.x,y-k.y); if(d>62){ k.x+=(x-k.x)*(d-62)/d; k.y+=(y-k.y)*(d-62)/d; } }
  if(s.jp&&s.jp.id===id){ const j=s.jp; s.a=wrap(s.a-(x-j.cx)*.007); j.cx=x; j.cy=y; j.p=clamp(.55+(j.y-y)/130,0,1); }
  if(s.lk&&s.lk.id===id){ s.cy=wrap(s.cy-(x-s.lk.x)*.0065); s.cp=clamp(s.cp+(y-s.lk.y)*.005,-1.3,1.15); s.lk.x=x; s.lk.y=y; s.look=1.6; }
}
function up(ev){ const s=S, id=ev.pointerId; if(s.mode==='job') DR.touch('up',ev); if(s.jp&&s.jp.id===id){ if(ev.type==='pointercancel') s.jp=null; else jump(); } for(const k of ['sk','lk','bt']) if(s[k]&&s[k].id===id) s[k]=null; }
addEventListener('keydown',ev=>{ if(G.mode!=='climb'||!S||G.paused||ev.repeat) return; S.keys[ev.code]=1; const go=ev.code==='Enter'||ev.code==='Space'||ev.code==='KeyE'; if(S.card){ if(go&&S.card.t>.4){ closeCard(); ev.preventDefault(); } return; } if(S.help){ if(go){ S.help=null; ev.preventDefault(); } return; }
  if(ev.code==='Space'){ ev.preventDefault(); if(S.intro<5) S.intro=4.99; else if(S.mode==='hang') letGo(); else if(S.mode==='work') strike(); else if(S.mode==='walk') S.jp={id:'k',p:.25,x:0,y:0,cx:0,cy:0}; } if(ev.code==='KeyE'||ev.code==='Enter') act(); });
addEventListener('keyup',ev=>{ if(!S) return; S.keys[ev.code]=0; if(ev.code==='Space'&&S.jp&&S.jp.id==='k') jump(); });
function letAll(){ if(S){ S.sk=S.lk=S.jp=S.bt=null; S.keys={}; } }

/* ---------- light and ground ---------- */
const lowG=()=>cfg.gfx==='low';
/* How the Moon reflects light: dust sends it back the way it came, so sunlit ground looks evenly bright, with no soft falloff toward the edges.
   Shadows are nearly black, because there is no air to scatter light into them. */
const MOONLIT=`uniform vec3 uS, uH, uHD, uC; uniform float uHI, uE, uF, uL;
 vec3 moonlit(vec3 N,vec3 P,float sh,float ao,float alb){ vec3 V=normalize(cameraPosition-P); float m0=max((dot(N,uS)+uL)/(1.+uL),0.), m=max(dot(N,V),0.); float ls=m0/(m0+m+.12)*1.5, la=m0*1.12, c=dot(V,uS); float ph=.8+.24*c+.42*exp((c-1.)*9.); float k=mix(ls,la,.78)*ph*sh; float am=.052*ao*(.62+.38*N.y)+.03*ao*max(0.,dot(N,vec3(-uS.x,.25,-uS.z))); am*=uF;
  vec3 hd=P-uH; float d=length(hd); hd/=d; float sp=smoothstep(.80,.93,dot(hd,uHD))*max(dot(N,-hd),0.)*uHI/(1.+d*d*.035);
  return (uC*k+vec3(.86,.93,1.12)*am*(uC.r<.5?.10:1.)+vec3(.92,.96,1.)*sp)*alb*uE; }
 vec3 outc(vec3 c){ return pow(max(c,vec3(0.)),vec3(1./2.2)); }`;
const FRAG0='#include <common>\n#include <packing>\n#include <bsdfs>\n#include <lights_pars_begin>\n#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>\n'+MOONLIT;
const VERT0='#include <common>\n#include <shadowmap_pars_vertex>\nvarying vec3 vW, vN;\n', VERT1=`
 #include <beginnormal_vertex>
 #include <defaultnormal_vertex>
 #include <begin_vertex>
 vec4 mvPosition=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 mvPosition=instanceMatrix*mvPosition;
 #endif
 vec4 worldPosition=modelMatrix*mvPosition; mvPosition=viewMatrix*worldPosition; gl_Position=projectionMatrix*mvPosition; vW=worldPosition.xyz;
 #include <shadowmap_vertex>
`;
function mat(O,u,vs,fs,o){ const m=new THREE.ShaderMaterial(Object.assign({uniforms:Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.lights]),O.U,u),vertexShader:VERT0+vs,fragmentShader:FRAG0+fs,lights:true},o)); m.toneMapped=false; return m; }
function materials(O){
  const T=f=>({value:GL.im[f]||null}), i=HD.i; O.U={uS:{value:V3(...SUN).normalize()},uH:{value:V3()},uHD:{value:V3(0,0,1)},uHI:{value:0},uE:{value:SUNS[S.light].e||.5},uF:{value:SUNS[S.light].f},uL:{value:SUNS[S.light].l||0},uC:{value:night()?V3(.115,.150,.215):V3(1,.955,.885)},uK:{value:night()?V3(.36,.41,.49):V3(1,1,1)}};
  const L={tL:S.rv?{value:DR.light(SUN)}:T(shot('light',S.light)),tS:T('moon-soil.webp'),tG:T('moon-grit.webp'),tC:T('moon-cliff.webp'),tP:T(shot('photo',S.light)),bx:{value:new THREE.Vector4(i.x0,i.z0,(HD.W-1)*HD.C,(HD.V-1)*HD.C)}};
  const PHOTO=`uniform sampler2D tP; uniform vec3 uK; vec3 photo(vec3 P){ float a=texture2D(tP,vec2((P.x+1550.)/2050.,1.-(P.z+1024.)/2048.)).g; return vec3(1.,.985,.955)*uK*a; }`;
  O.mG=mat(O,L,`void main(){ ${VERT1} vN=normal; }`,PHOTO+`uniform sampler2D tL,tS,tG,tC; uniform vec4 bx; varying vec3 vW,vN;
   void main(){ vec2 uv=(vW.xz-bx.xy)/bx.zw; vec3 li=texture2D(tL,vec2(uv.x,1.-uv.y)).rgb; vec3 N=normalize(vN); float D=distance(cameraPosition,vW);
    vec2 p=vW.xz; vec3 a=texture2D(tS,p/3.7).rgb, b=texture2D(tS,vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6)/15.3).rgb, g=texture2D(tG,p/.62).rgb; float nk=smoothstep(30.,6.,D);
    float st=smoothstep(.70,.55,N.y); st=max(st,smoothstep(.35,.75,li.b)*smoothstep(.93,.80,N.y+(b.b-.5)*.2));
    vec2 q=(a.rg-.5)*2.6*smoothstep(110.,14.,D)+(b.rg-.5)*2.1+(g.rg-.5)*2.2*nk; vec3 M=normalize(N+vec3(q.x,0.,-q.y)); float al=.60*(1.+(a.b-.5)*.4+(b.b-.5)*.45+(g.b-.5)*.4*nk);
    if(st>.01){ vec3 w=abs(N); w=pow(w,vec3(4.)); w/=w.x+w.y+w.z; vec3 cx=texture2D(tC,vec2(p.y,vW.y)/4.6).rgb, cz=texture2D(tC,vec2(p.x,vW.y)/4.6).rgb, cy=texture2D(tC,p/5.2).rgb; vec3 d=w.x*vec3(0.,cx.g-.5,cx.r-.5)+w.z*vec3(cz.r-.5,cz.g-.5,0.)+w.y*vec3(cy.r-.5,0.,.5-cy.g); float h=w.x*cx.b+w.z*cz.b+w.y*cy.b;
     vec3 C=normalize(N+d*2.1+vec3(q.x,0.,-q.y)*.35); M=normalize(mix(M,C,st)); al=mix(al,.70*(.78+.44*h),st); li.g*=mix(1.,.62+.6*h,st); }
    float dyn=getShadowMask(), sh=min(dyn,smoothstep(.12,.72,li.r)); vec3 c=outc(moonlit(M,vW,sh,li.g,al));
    vec2 e=min(uv,1.-uv)*bx.zw; float k=smoothstep(4.,30.,min(e.x,e.y))*smoothstep(170.,95.,D); vec3 f=photo(vW); c=mix(f*(1.+(b.b-.5)*.25),c,k); gl_FragColor=vec4(c,1.); }`);
  O.mM=mat(O,L,`void main(){ ${VERT1} vN=normal; }`,PHOTO+`uniform sampler2D tS; uniform vec4 bx; varying vec3 vW,vN; void main(){ vec2 e=(vW.xz-bx.xy)/bx.zw*bx.zw; e=min(e,bx.zw-e); if(min(e.x,e.y)>3.) discard; float D=distance(cameraPosition,vW); float t=(texture2D(tS,vW.xz/19.).b-.5)*.22+(texture2D(tS,vW.xz/61.).b-.5)*.14; gl_FragColor=vec4(photo(vW)*(1.+t*smoothstep(900.,60.,D)),1.); }`);
  O.rockM=(k,t)=>mat(O,Object.assign({uT:{value:new THREE.Vector4(...t)},tN:T('moonrock'+(k+1)+'.webp')},L),`attribute float tn; varying vec2 vU; varying float vT; varying vec3 m0,m1,m2; void main(){ ${VERT1} mat3 I=mat3(modelMatrix)
   #ifdef USE_INSTANCING
   *mat3(instanceMatrix)
   #endif
   ; m0=I[0]/dot(I[0],I[0]); m1=I[1]/dot(I[1],I[1]); m2=I[2]/dot(I[2],I[2]); vN=normalize(m0*normal.x+m1*normal.y+m2*normal.z); vU=uv; vT=tn; }`,`uniform sampler2D tN,tG,tS,tL; uniform vec4 bx, uT; varying vec3 vW,vN; varying vec2 vU; varying float vT; varying vec3 m0,m1,m2;
   void main(){ vec3 n=texture2D(tN,vU).xyz*2.-1.; vec3 N=normalize(m0*n.x+m1*n.y+m2*n.z); N=normalize(mix(normalize(vN),N,1.)); float D=distance(cameraPosition,vW); vec3 g=texture2D(tG,vW.xz*.8+vW.y*vec2(.53,.61)).rgb, s=texture2D(tS,vW.xz*.31+vW.y*vec2(.23,.27)).rgb; float nk=smoothstep(26.,5.,D); N=normalize(N+(vec3(g.r,g.b,g.g)-.5)*.55*nk+(vec3(s.r,s.b,s.g)-.5)*.4);
    float du=smoothstep(.72,.93,N.y+(s.b-.5)*.3); float al=mix(.74*vT*(1.+(s.b-.5)*.35+(g.b-.5)*.3*nk),.6,du*.75); vec2 uv=(vW.xz-bx.xy)/bx.zw; al*=uT.w>0.?mix(1.,1.+uT.w,smoothstep(.5,.56,texture2D(tS,vU*3.1).b)):mix(1.,1.+uT.w,smoothstep(.52,.6,texture2D(tS,vU*9.).b)); float ao=.9; if(uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.) ao=mix(texture2D(tL,vec2(uv.x,1.-uv.y)).g,1.,smoothstep(-.35,.7,N.y))*.95; gl_FragColor=vec4(outc(moonlit(N,vW,getShadowMask(),ao,al)*uT.rgb),1.); }`); O.mR=HD.G.map((_,k)=>O.rockM(k,[1,1,1,0]));
  O.mF=new THREE.MeshBasicMaterial({map:GL.im[shot('far',S.light)]||null,color:night()?0x5c697d:0xfffaf2}); O.mF.depthWrite=false; O.mF.toneMapped=false;
}
/* the walkable ground in square pieces, each with a fine, a middle and a coarse version */
const CH=40;
function strips(st){ // triangles for one piece, with a short wall round the edge so different versions never show a gap
  const n=CH/st+1, w=CH+1, I=[], a=(i,j)=>j*st*w+i*st; for(let j=0;j<n-1;j++) for(let i=0;i<n-1;i++){ const p=a(i,j), q=a(i+1,j), r=a(i,j+1), s=a(i+1,j+1); if((i+j)&1) I.push(p,r,q,q,r,s); else I.push(p,r,s,p,s,q); }
  const base=w*w, sk=(e,i)=>base+e*w+i*st; for(let i=0;i<n-1;i++){ I.push(a(i,0),a(i+1,0),sk(0,i),a(i+1,0),sk(0,i+1),sk(0,i)); I.push(a(i,n-1),sk(1,i),a(i+1,n-1),a(i+1,n-1),sk(1,i),sk(1,i+1)); I.push(a(0,i),sk(2,i),a(0,i+1),a(0,i+1),sk(2,i),sk(2,i+1)); I.push(a(n-1,i),a(n-1,i+1),sk(3,i),a(n-1,i+1),sk(3,i+1),sk(3,i)); } return new THREE.BufferAttribute(new Uint16Array(I),1);
}
function groundMesh(O,g){
  const W=HD.W, V=HD.V, C=HD.C, H=HD.H, IX=[1,2,4].map(strips), w=CH+1; O.ch=[];
  for(let cj=0;cj*CH<V-1;cj++) for(let ci=0;ci*CH<W-1;ci++){ const P=new Float32Array((w*w+4*w)*3), N=new Int8Array((w*w+4*w)*4); let lo=1e9,hi=-1e9;
    const put=(k,i,j,d)=>{ i=Math.min(i,W-1); j=Math.min(j,V-1); const c=j*W+i, h=H[c]; P[k*3]=HD.i.x0+i*C; P[k*3+1]=h-d; P[k*3+2]=HD.i.z0+j*C; const nx=H[j*W+Math.max(0,i-1)]-H[j*W+Math.min(W-1,i+1)], nz=H[Math.max(0,j-1)*W+i]-H[Math.min(V-1,j+1)*W+i], l=127/hyp(nx,2*C,nz); N[k*4]=nx*l; N[k*4+1]=2*C*l; N[k*4+2]=nz*l; if(h<lo) lo=h; if(h>hi) hi=h; };
    for(let j=0;j<w;j++) for(let i=0;i<w;i++) put(j*w+i,ci*CH+i,cj*CH+j,0); for(let i=0;i<w;i++){ put(w*w+i,ci*CH+i,cj*CH,1.2); put(w*w+w+i,ci*CH+i,cj*CH+CH,1.2); put(w*w+2*w+i,ci*CH,cj*CH+i,1.2); put(w*w+3*w+i,ci*CH+CH,cj*CH+i,1.2); }
    const pa=new THREE.BufferAttribute(P,3), na=new THREE.BufferAttribute(N,4,true), x=HD.i.x0+(ci+.5)*CH*C, z=HD.i.z0+(cj+.5)*CH*C, sp=new THREE.Sphere(V3(x,(lo+hi)/2,z),hyp(CH*C*.71,(hi-lo)/2+1.2)), G3=IX.map(ix=>{ const q=new THREE.BufferGeometry(); q.setAttribute('position',pa); q.setAttribute('normal',na); q.setIndex(ix); q.boundingSphere=sp; return q; });
    const m=new THREE.Mesh(G3[2],O.mG); m.receiveShadow=true; g.add(m); O.ch.push({m,G3,x,z,l:2}); }
}
function lodGround(O,x,z){ const k=lowG()?.6:1; for(const c of O.ch){ const d=Math.max(Math.abs(c.x-x),Math.abs(c.z-z))-8, l=d<17*k?0:d<48*k?1:2; if(l!==c.l){ c.l=l; c.m.geometry=c.G3[l]; } c.m.castShadow=d<9; } }
function wide(O,g){ // the gorge around it, with the orbiter photo on top, then the mountains
  { const m=HD.i.mid, n=m.n, P=new Float32Array(n*n*3), N=new Float32Array(n*n*3).fill(0), I=new Uint32Array((n-1)*(n-1)*6); for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=j*n+i; P[k*3]=m.x0+i*m.d; P[k*3+1]=HD.mid[k]; P[k*3+2]=m.z0+j*m.d; N[k*3+1]=1; } let o=0; for(let j=0;j<n-1;j++) for(let i=0;i<n-1;i++){ const k=j*n+i; I[o++]=k; I[o++]=k+n; I[o++]=k+1; I[o++]=k+1; I[o++]=k+n; I[o++]=k+n+1; } const q=new THREE.BufferGeometry(); q.setAttribute('position',new THREE.BufferAttribute(P,3)); q.setAttribute('normal',new THREE.BufferAttribute(N,3)); q.setIndex(new THREE.BufferAttribute(I,1)); const M=new THREE.Mesh(q,O.mM); M.frustumCulled=false; g.add(M); }
  { const m=HD.i.far, n=m.n, P=new Float32Array(n*n*3), U=new Float32Array(n*n*2), I=[], q=new THREE.BufferGeometry(), at=i=>{ const f=i/(n-1)*2-1; return Math.sign(f)*Math.pow(Math.abs(f),m.p)*m.l; };
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=j*n+i, x=at(i), z=at(j); P[k*3]=x; P[k*3+1]=HD.far[k]; P[k*3+2]=z; U[k*2]=x/m.l*.5+.5; U[k*2+1]=.5-z/m.l*.5; }
    for(let j=0;j<n-1;j++) for(let i=0;i<n-1;i++){ if(at(i)>-1500&&at(i+1)<450&&at(j)>-980&&at(j+1)<980) continue; const k=j*n+i; I.push(k,k+n,k+1,k+1,k+n,k+n+1); }
    q.setAttribute('position',new THREE.BufferAttribute(P,3)); q.setAttribute('uv',new THREE.BufferAttribute(U,2)); q.setIndex(I); O.far=new THREE.Mesh(q,O.mF); O.far.frustumCulled=false; O.far.renderOrder=-5; g.add(O.far); }   // drawn small and close around the camera so it stays inside the view range
}
/* stones: scanned shapes, a detailed version close by and a light one further off, chosen again a few times a second */
function stones(O,g){
  const low=lowG(), cap=[low?70:150,low?500:1100]; O.im=HD.G.map((G2,k)=>G2.map((ge,l)=>{ const m=new THREE.InstancedMesh(ge,O.mR[k],cap[l]); m.frustumCulled=false; m.receiveShadow=l===0; m.castShadow=l===0; m.count=0; g.add(m); return m; }));
  const o=O.o; O.R=HD.R.map(r=>{ o.position.set(r.x,r.y,r.z); o.quaternion.set(...r.q); o.scale.set(...r.s); o.updateMatrix(); return {k:r.k,x:r.x,y:r.y,z:r.z,r:Math.max(r.s[0],r.s[2]),m:o.matrix.clone()}; }); O.peb=new Map(); O.pl=[];
}
function pebbles(O,x,z){ // small stones only near you, always the same ones in the same place
  const C=2, R=lowG()?7:12, L=[]; const i0=Math.floor((x-R)/C), i1=Math.floor((x+R)/C), j0=Math.floor((z-R)/C), j1=Math.floor((z+R)/C); for(let i=i0;i<=i1;i++) for(let j=j0;j<=j1;j++){ const key=i*4096+j; let c=O.peb.get(key); if(!c){ c=[]; const rg=mulberry((i*73856093^j*19349663)>>>0), sl=clamp(-soil(i*C,j*C)/4,0,1), n=Math.floor(rg()*rg()*(9+12*sl)); for(let q=0;q<n;q++){ const X=(i+rg())*C, Z=(j+rg())*C, s=.035+Math.pow(rg(),3)*.27, a=rg()*TAU; O.o.position.set(X,soil(X,Z)+s*.12,Z); O.o.rotation.set(rg()*.8,a,rg()*.8); O.o.scale.set(s,s*(.7+rg()*.4),s); O.o.updateMatrix(); c.push({k:[1,4,5,6,2][Math.floor(rg()*5)],x:X,y:soil(X,Z),z:Z,r:s,m:O.o.matrix.clone()}); } O.peb.set(key,c); if(O.peb.size>900) O.peb.delete(O.peb.keys().next().value); } L.push(...c); } O.pl=L;
}
function pickStones(O,c,x,z){
  const f=O.fr||(O.fr=new THREE.Frustum()), pm=O.pm||(O.pm=new THREE.Matrix4()), sp=O.sph||(O.sph=new THREE.Sphere()); f.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)); for(const a of O.im) for(const m of a) m.count=0; const k=lowG()?.6:1, cx=c.position.x, cz=c.position.z;
  const add=r=>{ const d=hyp(r.x-cx,r.z-cz), dn=hyp(r.x-x,r.z-z); if(d>(16+r.r*70)*k) return; sp.center.set(r.x,r.y,r.z); sp.radius=r.r*1.5+.6; if(dn>13+r.r*2&&!f.intersectsSphere(sp)) return; const l=d<(r.r<.32?4+r.r*14:9+r.r*7)*k||(dn<11&&r.r>.8)?0:1, a=O.im[r.k]; let m=a[l]; if(m.count>=m.instanceMatrix.count){ m=a[1-l]; if(m.count>=m.instanceMatrix.count) return; } m.setMatrixAt(m.count++,r.m); };
  O.R.forEach(add); O.pl.forEach(add); for(const a of O.im) for(const m of a) m.instanceMatrix.needsUpdate=true;
}

/* ---------- picture ---------- */
function dust(x,y,z,n,k){ const D=GL.clO&&GL.clO.dust; if(!D) return; for(let i=0;i<n;i++){ const j=D.h; D.h=(j+1)%D.n; const a=Math.random()*TAU, v=(.3+Math.random())*k; D.p[j*3]=x+Math.cos(a)*.15; D.p[j*3+1]=y+.05; D.p[j*3+2]=z+Math.sin(a)*.15; D.v[j*3]=Math.cos(a)*v; D.v[j*3+1]=(.3+Math.random()*.9)*k; D.v[j*3+2]=Math.sin(a)*v; D.l[j]=2.4; D.g[j]=y-1; } }
function foot(i){ const O=GL.clO; if(!O) return; const s=i%2?1:-1, F=O.feet, o=O.o, x=S.x+fz(S.a)*.15*s, z=S.z-fx(S.a)*.15*s, e=.25, h=rockTop(x,z); if(Math.abs(h-S.y)<.4){ const n=O.a2.set(rockTop(x-e,z)-rockTop(x+e,z),2*e,rockTop(x,z-e)-rockTop(x,z+e)).normalize(); if(n.y>.72&&h-soil(x,z)<.06){ o.position.set(x,h+.03,z); o.quaternion.setFromUnitVectors(O.up,n); O.q2.setFromAxisAngle(O.up,S.a); o.quaternion.multiply(O.q2); o.scale.set(1,1,1); o.updateMatrix(); F.setMatrixAt(F.userData.i=(F.userData.i+1)%F.count,o.matrix); F.instanceMatrix.needsUpdate=true; } } dust(S.x,S.y,S.z,S.spd>2?5:3,.35+.12*S.spd); tone(62,.05,'sine',.05); }
function treadTex(){ // a boot print: dark ridges with sunlit edges
  const w=48,h=96,D=new Uint8Array(w*h*4); for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const x=(i+.5)/w*2-1, y=(j+.5)/h*2-1, hw=.78-.16*Math.cos(y*3.1+.3), e=1-Math.max(Math.abs(x)/hw,Math.abs(y)/.96), k=(j*w+i)*4, rid=(j%10)<5, lit=e>0&&e<.1&&x<0; D[k]=D[k+1]=D[k+2]=lit?235:rid?8:40; D[k+3]=e>0?(lit?120:rid?165:95):0; } const t=new THREE.DataTexture(D,w,h,THREE.RGBAFormat); t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return t;
}
/* Echo 2, the small sister of the probe in the winch missions, in case that model is missing */
function echo(){ const P4=THREE.MeshPhongMaterial, g=new THREE.Group(), add=(ge,c,y)=>{ const m=new THREE.Mesh(ge,new P4({color:c,shininess:50,specular:0x666666})); m.position.y=y; m.castShadow=true; g.add(m); return m; }; add(new THREE.CylinderGeometry(.8,.8,1.1,10),0xc08a2c,.85); add(new THREE.CylinderGeometry(.5,.8,.4,10),0xeef0f4,1.6); add(new THREE.TorusGeometry(.3,.07,8,20),0xff4f6d,2.1); return g; }
function build(){
  K.clearScene(); const s=S, g=new THREE.Group(), cg=new THREE.Group(), P4=THREE.MeshPhongMaterial, low=lowG(); GL.grp=g; GL.camGrp=cg; GL.scene.add(g); GL.camera.add(cg); GL.camera.fov=big()?62:52; GL.camera.up.set(0,1,0); GL.camera.updateProjectionMatrix(); K.makeSky(cg,0x000001,0x000001,0x010102);
  const O=GL.clO={o:new THREE.Object3D(),up:V3(0,1,0),q2:new THREE.Quaternion(),a2:V3(),cam:V3(),look:V3(),hL:V3(),hR:V3(),a:V3(),b:V3(),chips:[],init:0,dist:5,ec:V3(),n:0};
  GL.hemi.intensity=.34; GL.hemi.color.setHex(0xaab2c4); GL.hemi.groundColor.setHex(0x8a847a); GL.dl.intensity=0;
  const sun=O.sun=new THREE.DirectionalLight(0xfff0dc,1.05); O.sd=V3(...SUN).normalize(); sun.castShadow=true; const ms=low?1024:2048, c=sun.shadow.camera; sun.shadow.mapSize.set(ms,ms); c.left=c.bottom=-13; c.right=c.top=13; c.near=2; c.far=110; sun.shadow.bias=-.0006; sun.shadow.normalBias=.035; g.add(sun,sun.target); g.add(new THREE.HemisphereLight(0x10141c,0xcfc6b8,night()?.12:.34));   // light thrown back up by the bright ground
  if(SKYS&&!isBase()) O.sky=SKYS.build(g,SUNS[s.light].z,low); if(night()){ if(O.sky) O.sky.set(1); sun.color.setHex(0xa9c4ff); sun.intensity=.62; GL.hemi.intensity=.17; O.dim=1; const l=O.lamp=new THREE.SpotLight(0xf2f5ff,1.5,26,.52,.6,1); g.add(l,l.target); }
  materials(O); groundMesh(O,g); wide(O,g); stones(O,g); lodGround(O,s.x,s.z); pebbles(O,s.x,s.z);
  const grey=new P4({color:0x9da1ab,shininess:60,specular:0x777777}), dark=new P4({color:0x2a2d35,shininess:40}), gold=new P4({color:0xe0b23c,shininess:60,specular:0x886622}), blue=new P4({color:0x2f7fe8,shininess:60,emissive:0x0a2a60}), box=(w,h,d,m,x,y,z,p)=>{ const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); q.position.set(x,y,z); q.castShadow=q.receiveShadow=true; (p||g).add(q); return q; }, cyl=(a,b,h,m,x,y,z,p,n)=>{ const q=new THREE.Mesh(new THREE.CylinderGeometry(a,b,h,n||10),m); q.position.set(x,y,z); q.castShadow=q.receiveShadow=true; (p||g).add(q); return q; };
  const gg=new THREE.Group(); gg.visible=!s.rv; g.add(gg);   // gear of the climbing mission
  // the loose stones in the crack
  O.sl=s.slabs.map((b,i)=>{ const k=3, d=HD.i.r[k], m=new THREE.Mesh(HD.G[k][0],O.mR[k]), sx=b.r*1.18/.69, sz=b.r*1.12; m.scale.set(sx,3.1,sz); m.castShadow=m.receiveShadow=true; m.userData={y:b.y-d.h*3.1+.1,a:i*1.9}; gg.add(m); return m; });
  // stakes with a blue ring to clip your line to
  O.rings=RINGS.map(r=>{ const p=new THREE.Group(); cyl(.03,.045,1.5,grey,0,.6,0,p); const t=new THREE.Mesh(new THREE.TorusGeometry(.17,.035,10,28),blue); t.position.y=1.42; t.castShadow=true; p.add(t); const gl=K.glow(0x6fb7ff,.6,1.3); gl.position.y=1.42; p.add(gl); p.position.set(r.x,r.y,r.z); p.rotation.y=.6; gg.add(p); return gl; });
  O.cell=new THREE.Group(); box(.5,.42,.36,gold,0,.25,0,O.cell); box(.54,.1,.4,dark,0,.48,0,O.cell); O.cell.add(K.glow(0xffd23d,.6,1.4)); O.cell.position.set(CELL.x,CELL.y,CELL.z); gg.add(O.cell);
  { const r=new THREE.Group(); for(let i=0;i<3;i++){ const l=cyl(.035,.035,1.3,grey,Math.cos(i*2.1)*.4,.5,Math.sin(i*2.1)*.4,r); l.rotation.set(Math.sin(i*2.1)*.35,0,-Math.cos(i*2.1)*.35); } box(.8,.62,.55,gold,0,1.2,0,r); box(.6,.4,.05,dark,0,1.2,.3,r); cyl(.04,.05,3.2,grey,.25,2.9,-.1,r); const dish=new THREE.Mesh(new THREE.SphereGeometry(.55,20,8,0,TAU,0,.9),new P4({color:0xe8eaee,side:THREE.DoubleSide,shininess:50})); dish.position.set(.25,4.2,-.1); dish.rotation.set(2.5,0,.5); dish.castShadow=true; r.add(dish); const p=box(1.7,.04,1,new P4({color:0x18306a,shininess:90,specular:0x88aaff}),-.4,2.3,0,r); p.rotation.x=.6; O.rl=[]; for(let i=0;i<3;i++){ const l=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),new THREE.MeshBasicMaterial({color:0x401010})); l.position.set(-.18+i*.18,1.2,.34); r.add(l); O.rl.push(l); } r.position.set(RELAY.x,RELAY.y,RELAY.z); r.rotation.y=.8; gg.add(r); }
  { const f=O.fly=new THREE.Group(), foil=new P4({color:0xc9962e,shininess:80,specular:0xaa8844}), white=new P4({color:0xdfe2e6,shininess:70,specular:0x888888}), tube=(a,b,r,m)=>{ const p=V3(...a), q=V3(...b), l=cyl(r,r,p.distanceTo(q),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,f,8); l.quaternion.setFromUnitVectors(O.up,q.sub(p).normalize()); return l; }, ring=(R,r,m,x,y,z,arc,rz)=>{ const t=new THREE.Mesh(new THREE.TorusGeometry(R,r,8,30,arc||TAU),m); t.position.set(x,y,z); t.rotation.set(Math.PI/2,0,rz||0); t.castShadow=true; f.add(t); return t; };
    cyl(.6,.6,.04,grey,0,DECK-.02,0,f,24); ring(.61,.025,dark,0,DECK-.02,0); for(let i=-2;i<=2;i++) box(.03,.012,1.06-.1*i*i,dark,i*.2,DECK+.004,0,f); box(.78,.2,.78,foil,0,.48,0,f); box(.5,.14,.5,dark,0,.33,0,f);
    for(const x of [-1,1]) for(const z of [-1,1]){ tube([x*.36,.55,z*.36],[x*.86,.05,z*.86],.028,white); tube([x*.3,.4,z*.36],[x*.68,.23,z*.68],.016,grey); cyl(.13,.16,.045,foil,x*.86,.03,z*.86,f,16); const n=cyl(.04,.11,.2,dark,x*.3,.2,z*.3,f,14); n.material=O.noz=O.noz||new P4({color:0x55585f,shininess:90,specular:0x999999,side:THREE.DoubleSide}); }
    for(const x of [-1,1]){ const t=new THREE.Mesh(new THREE.SphereGeometry(.27,24,16),x<0?white:foil); t.position.set(x*.8,.78,.12); t.castShadow=true; f.add(t); ring(.275,.014,grey,x*.8,.78,.12); tube([x*.36,.5,.1],[x*.72,.56,.12],.022,grey); tube([x*.5,DECK,.2],[x*.62,.82,.15],.014,grey); }
    { const t=new THREE.Mesh(new THREE.SphereGeometry(.15,18,12),white); t.position.set(0,.55,.6); t.castShadow=true; f.add(t); }
    for(const x of [-1,1]){ tube([x*.3,DECK,-.46],[x*.3,1.62,-.52],.02,white); tube([x*.3,1.62,-.52],[x*.3,1.7,-.34],.018,dark); tube([x*.55,DECK,-.1],[x*.55,1.42,-.1],.016,white); } ring(.55,.016,white,0,1.42,-.06,Math.PI,Math.PI); tube([-.3,1.62,-.52],[.3,1.62,-.52],.018,white); { const b=box(.34,.2,.06,dark,0,1.72,-.56,f); b.rotation.x=-.5; const q=new THREE.Mesh(new THREE.PlaneGeometry(.26,.12),new THREE.MeshBasicMaterial({color:0x2f8f88})); q.position.set(0,1.735,-.52); q.rotation.x=-.5; f.add(q); }
    O.jets=[]; const jg=new THREE.CylinderGeometry(.09,.5,2.2,16,6,true).translate(0,-1.1,0), jc=new Float32Array(jg.attributes.position.count*3).map((_,i)=>Math.pow(clamp(1+jg.attributes.position.getY(i/3|0)/2.2,0,1),2.2)); jg.setAttribute('color',new THREE.BufferAttribute(jc,3)); const jm=new THREE.MeshBasicMaterial({color:0x9fc4ff,vertexColors:true,transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}); for(const x of [-1,1]) for(const z of [-1,1]){ const j=new THREE.Mesh(jg,jm); j.position.set(x*.3,.1,z*.3); f.add(j); const q=K.glow(0xbfd8ff,.75,.42); q.position.set(x*.3,.08,z*.3); f.add(q); O.jets.push(j,q); }
    O.fg=K.glow(0x5dff8a,.8,1.1); O.fg.position.set(0,1.86,-.56); f.add(O.fg); gg.add(f); }
  O.gl=new THREE.Group(); { const rg=mulberry(9), gm=new P4({color:0x4fd07a,shininess:120,specular:0xccffdd,emissive:0x0f5a2a}); for(let i=0;i<70;i++){ const m=new THREE.Mesh(new THREE.SphereGeometry(.015+rg()*.035,8,6),gm), a=rg()*TAU, q=Math.sqrt(rg())*.7, X=GLASS.x+Math.cos(a)*q, Z=GLASS.z+Math.sin(a)*q; m.position.set(X-GLASS.x,rockTop(X,Z)-GLASS.y+.02,Z-GLASS.z); O.gl.add(m); } } { const q=K.glow(0x5dffa0,.3,2.6); q.position.y=.4; O.gl.add(q); } O.gl.position.set(GLASS.x,GLASS.y,GLASS.z); gg.add(O.gl);
  // samples: a small stake with an orange light, and the rock itself where there is one
  { const om=new THREE.MeshBasicMaterial({color:0xffa860}), hm=new THREE.MeshBasicMaterial({color:0x14130f,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
    O.sp=s.smp.map((q,i)=>{ const p=new THREE.Group(), b=new THREE.Mesh(new THREE.SphereGeometry(.05,12,10),om), gl=K.glow(0xff9f5a,.75,.85), px=q.x+.5, pz=q.z-.3, py=rockTop(px,pz)-q.y; cyl(.01,.016,.7,grey,.5,py+.33,-.3,p,6); b.position.set(.5,py+.7,-.3); gl.position.copy(b.position); p.add(b,gl); let m=null; const L=q.k.look;
      if(L){ m=new THREE.Mesh(HD.G[L[0]][0],O.rockM(L[0],[...L[2],L[3]])); m.scale.set(L[1],L[1]*.85,L[1]); m.rotation.set(.2,i*1.7,.1); m.position.y=L[1]*.42; m.castShadow=m.receiveShadow=true; p.add(m); }
      const h=new THREE.Mesh(new THREE.CircleGeometry(q.k.tool==='rake'?.3:q.k.tool==='tube'?.05:.13,18).rotateX(-Math.PI/2),hm); { const e=.25; h.quaternion.setFromUnitVectors(O.up,V3(rockTop(q.x-e,q.z)-rockTop(q.x+e,q.z),2*e,rockTop(q.x,q.z-e)-rockTop(q.x,q.z+e)).normalize()); } h.position.y=.02; h.visible=false; p.add(h); p.position.set(q.x,q.y,q.z); gg.add(p); return {p,b,gl,m,h}; }); }
  // the sample case by the ship, and the bag on your hip
  { const c=new THREE.Group(), al=new P4({color:0xb9bec6,shininess:80,specular:0x999999}); box(.62,.26,.4,al,0,.17,0,c); box(.66,.03,.44,dark,0,.31,0,c); const lid=new THREE.Group(); lid.position.set(0,.32,-.2); lid.rotation.x=-1.9; box(.62,.05,.4,al,0,.02,.2,lid); c.add(lid); for(const x of [-.24,.24]) box(.05,.05,.03,gold,x,.24,.215,c); O.cs=[0,1,2,3,4,5,6,7].map(i=>{ const b=box(.12,.09,.13,new P4({color:0xf1f1ec,shininess:20}),-.22+(i%4)*.147,.34+(i>3?.08:0),-.06+(i%2)*.12,c); b.visible=false; return b; }); O.cg=K.glow(0xff9f5a,.6,1); O.cg.position.y=.55; c.add(O.cg); c.position.set(CASE.x,CASE.y,CASE.z); c.rotation.y=-1.3; gg.add(c); }
  // hand tools. Each one is a handle that reaches from the glove to the sample, with its own end
  { const T1={}, mk=(id,f)=>{ const t=new THREE.Group(), e=new THREE.Group(), h=cyl(.013,.013,1,grey,0,0,0,t,8); f(e); t.add(e); t.visible=false; g.add(t); T1[id]={t,e,h}; };
    mk('scoop',e=>{ box(.13,.015,.16,grey,0,0,0,e); box(.015,.06,.16,grey,-.065,.03,0,e); box(.015,.06,.16,grey,.065,.03,0,e); box(.13,.06,.015,grey,0,.03,-.08,e); }); mk('rake',e=>{ box(.3,.02,.04,grey,0,.06,0,e); for(let i=0;i<9;i++) cyl(.004,.004,.13,grey,-.14+i*.035,0,0,e,5); }); mk('tongs',e=>{ for(let i=0;i<4;i++){ const a=i*Math.PI/2, l=cyl(.006,.006,.2,grey,Math.cos(a)*.05,-.02,Math.sin(a)*.05,e,5); l.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5); } });
    mk('hammer',e=>{ box(.05,.05,.16,dark,0,0,0,e); }); O.tools=T1; O.tube=new THREE.Group(); cyl(.022,.022,.62,grey,0,.31,0,O.tube,14); cyl(.03,.03,.05,gold,0,.62,0,O.tube,14); O.tube.visible=false; g.add(O.tube); }
  O.echo=K.probe?K.probe():echo(); O.echo.scale.setScalar(.4); O.echo.position.set(ECHO.x,ECHO.y-.12,ECHO.z); O.echo.rotation.set(.35,.4,.3); O.echo.traverse(o=>{ if(o.isMesh&&!o.material.transparent) o.castShadow=true; }); gg.add(O.echo);
  // small teal lights where there is something to read
  O.nt=NTS().map(n=>{ if(n.secret) return null; const p=new THREE.Group(); cyl(.012,.018,.9,grey,0,.42,0,p,6); const b=new THREE.Mesh(new THREE.SphereGeometry(.055,12,10),new THREE.MeshBasicMaterial({color:0x7dfff0})); b.position.y=.9; p.add(b); const q=K.glow(0x35e0c9,.8,.9); q.position.y=.9; p.add(q); p.position.set(n.x,n.y,n.z); g.add(p); return {p,b,q}; });
  { const sh=K.lander(g); sh.outer.position.set(0,rockTop(0,0)+6*.62,0); sh.outer.scale.setScalar(.62); sh.flame.visible=sh.nozGlow.visible=false; sh.vents.forEach(v=>v.g.visible=false); sh.outer.traverse(o=>{ if(o.isMesh&&!o.material.transparent) o.castShadow=true; }); O.ship=sh; }
  { const e=new THREE.ShaderMaterial({uniforms:{m:{value:K.earthTex()},s:{value:O.sd},e:{value:V3(0,0,0)}},vertexShader:'varying vec3 n,w; varying vec2 u; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=normalize(cameraPosition-p.xyz); u=uv; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader:'uniform sampler2D m; uniform vec3 s,e; varying vec3 n,w; varying vec2 u; void main(){ vec3 N=normalize(n); float d=smoothstep(-.06,.2,dot(N,s)), r=pow(1.-max(dot(N,normalize(w)),0.),2.5); vec3 c=pow(texture2D(m,u).rgb,vec3(.72))*1.25; if(dot(e,e)>.1){ float q=length(cross(N,e)); d=max(d,.0)*(1.-.97*pow(max(0.,1.-q/.5),1.35)); } gl_FragColor=vec4((c+vec3(.22,.42,.75)*(.25+r))*d+vec3(.004,.006,.012),1.); }'}); K.loadImg('earth.jpg',t=>{ e.uniforms.m.value=t; }); O.earth=new THREE.Mesh(new THREE.SphereGeometry(3000*EARTHSIZE/2,48,32),e); O.ep=V3(...(s.earth||EARTH)).normalize().multiplyScalar(3000); O.earth.rotation.set(.3,2.4,.2); if(night()&&O.sky){ e.uniforms.s.value=V3(...EARTH).normalize().negate(); O.earth.quaternion.copy(SKYS.globe(O.sky.turn,SUNS[s.light].z,17.8,30)); e.uniforms.e.value.set(Math.cos(.446)*Math.cos(.579),Math.sin(.446),-Math.cos(.446)*Math.sin(.579)).applyQuaternion(O.earth.quaternion); } g.add(O.earth); O.eg=K.glow(0x5aa0ff,night()?.42:.12,night()?620:230); g.add(O.eg);
    O.sunG=new THREE.Group(); const sd=new THREE.Mesh(new THREE.CircleGeometry(3000*SUNSIZE/2*1.4,32),new THREE.MeshBasicMaterial({color:0xffffff})); sd.material.toneMapped=false; O.sunG.add(K.glow(0xfff4e0,.5,900),K.glow(0xffffff,.9,190),sd); O.sunG.visible=!night(); g.add(O.sunG); }
  if(s.rv) DR.build(O,g,{grey,dark,gold,blue,box,cyl});
  // the astronaut
  const A=O.S=K.suit(); A.g.scale.setScalar(1); g.add(A.g); const cz=document.createElement('canvas'); cz.width=cz.height=128; O.gc=cz; O.gt=new THREE.CanvasTexture(cz); O.bag=box(.17,.24,.13,new P4({color:0xeeeee8,shininess:15}),.3,.98,.1,A.g); O.bag.visible=false; const gm=new THREE.Mesh(new THREE.PlaneGeometry(.4,.4),new THREE.MeshBasicMaterial({map:O.gt,transparent:true,depthWrite:false})); gm.position.set(0,1.4,.385); gm.rotation.y=-.06; gm.userData.tex=O.gt; A.g.add(gm); O.gm2=gm;
  O.line=new THREE.InstancedMesh(new THREE.CylinderGeometry(.013,.013,1,5),new P4({color:0xe4e6ea,emissive:0x202228}),22); O.line.frustumCulled=false; g.add(O.line);
  O.arc=new THREE.InstancedMesh(new THREE.SphereGeometry(.06,10,8),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}),70); O.arc.frustumCulled=false; O.arc.renderOrder=50; g.add(O.arc); O.spot=new THREE.Mesh(new THREE.RingGeometry(.42,.54,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x5dff8a,depthTest:false,transparent:true,side:THREE.DoubleSide})); O.spot.renderOrder=51; g.add(O.spot);
  const tt=treadTex(); O.feet=new THREE.InstancedMesh(new THREE.PlaneGeometry(.17,.36).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tt,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),low?80:260); O.feet.userData={i:0,tex:tt}; O.feet.frustumCulled=false; O.o.scale.set(0,0,0); O.o.updateMatrix(); for(let i=0;i<O.feet.count;i++) O.feet.setMatrixAt(i,O.o.matrix); g.add(O.feet);
  O.rk=[0,1,2,3,4,5,6].map(i=>{ const m=new THREE.Mesh(HD.G[4][0],O.mR[4]); m.castShadow=m.receiveShadow=true; m.visible=false; g.add(m); return m; }); O.dots=new THREE.InstancedMesh(new THREE.CircleGeometry(.2,12).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xff4f5f,transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),120); O.dots.frustumCulled=false; O.dots.count=0; g.add(O.dots);
  { const n=low?140:420, D=O.dust={n,h:0,p:new Float32Array(n*3).fill(-999),v:new Float32Array(n*3),l:new Float32Array(n),g:new Float32Array(n)}, ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.BufferAttribute(D.p,3)); D.m=new THREE.Points(ge,new THREE.PointsMaterial({size:.12,map:GL.ptex,color:0xb5b0a6,transparent:true,opacity:.5,depthWrite:false})); D.m.frustumCulled=false; g.add(D.m); }
}
const setB=(A,n,x,z,l)=>{ const r=A.by[n].rotation; r.x+=(x-r.x)*l; r.z+=((z||0)-r.z)*l; };
function update(){
  const s=S, O=GL.clO, dt=Math.max(GL.dt,0), T=K.clock0(), A=O.S, ease=k=>O.init&&!s.snap?1-Math.exp(-dt*k):1, c=GL.camera, P=O.a, w=O.b;
  // the Moon walk is a lope: push, float, land
  let bob=0, lean=0; const m=s.mode, ph=s.walk*2.73, sp=clamp(s.spd/3.5,0,1); if(m==='walk'){ bob=Math.pow(Math.abs(Math.sin(ph)),.8)*.24*sp*sp-(s.jp?.2:0)-.22*s.crouch; lean=.17*sp+(s.jp?.18:0)+.15*s.crouch+clamp((s.gr||0)*.25,-.08,.2)*sp; } else if(m==='air') lean=clamp(-s.vy*.03,-.1,.16); else if(m==='ride') lean=s.fly.tilt; else if(m==='work'){ const k=sst(0,.35,s.wk.t); bob=-.17*k; lean=.42*k; } else if(m==='pull') lean=.35*Math.sin(Math.PI*clamp(s.mt/1.1,0,1));
  A.g.position.set(s.x,s.y+bob,s.z); O.ya=O.ya==null?s.a:O.ya+wrap(s.a-O.ya)*ease(12); A.g.rotation.set(0,O.ya+Math.PI,0); A.g.rotateX(-lean); if(m==='walk') A.g.rotateZ(Math.sin(ph)*.045*sp); if(m==='line') A.g.rotateZ(Math.sin(s.mt*4)*.35*Math.exp(-s.mt)); if(m==='fade') A.g.rotateX(-Math.min(1.4,s.mt*2)); A.g.updateMatrixWorld(true);
  { const l=ease(12), sw=Math.sin(ph)*sp; if(m==='walk'){ const cr=(s.jp?.55:0)+.6*s.crouch; setB(A,'thL',sw*.72+cr*.8+.1*sp,0,l); setB(A,'thR',-sw*.72+cr*.8+.1*sp,0,l); setB(A,'shL',-Math.max(0,-sw)*1.05-cr*1.2-.12*sp,0,l); setB(A,'shR',-Math.max(0,sw)*1.05-cr*1.2-.12*sp,0,l); }
    else if(m==='air'||m==='fade'){ const k=clamp(s.vy*.3,-.6,.6); setB(A,'thL',.55-k*.3,.05,l); setB(A,'thR',.1+k*.2,-.05,l); setB(A,'shL',-.6,0,l); setB(A,'shR',-.35,0,l); }
    else if(m==='pull'){ const k=Math.sin(Math.PI*clamp(s.mt/1.1,0,1)); setB(A,'thL',1.2*k,0,l); setB(A,'shL',-1.1*k,0,l); setB(A,'thR',.2*k,0,l); setB(A,'shR',-.3*k,0,l); }
    else if(m==='work'){ const k=sst(0,.35,s.wk.t); setB(A,'thL',.95*k,0,l); setB(A,'shL',-1.05*k,0,l); setB(A,'thR',.35*k,0,l); setB(A,'shR',-.95*k,0,l); }
    else { const k=Math.sin(T*1.3)*.08, h=Math.sin(s.walk*3)*.25; setB(A,'thL',.25+k+h,.04,l); setB(A,'thR',.05-k-h,-.04,l); setB(A,'shL',-.45,0,l); setB(A,'shR',-.25,0,l); } A.g.updateMatrixWorld(true); }
  for(const i of [0,1]){ const q=i?O.hR:O.hL, e=i?-1:1, sw=Math.sin(ph)*sp*e; if(m==='hang'&&s.mt>.1||m==='pull'&&s.mt<.75){ const g=s.g, rx=fz(g.a), rz=-fx(g.a); P.set(g.x+fx(g.a)*.1-rx*.27*e,0,g.z+fz(g.a)*.1-rz*.27*e); P.y=clamp(gy(P.x,P.z,g.y+.4),g.y-.3,g.y+.25)+.04; }
    else { if(m==='work'){ const w=s.wk, hit=w.q.k.hits, u=w.sw<.1?1-w.sw/.1:clamp((w.sw-.12)/.4,0,1); if(!i) P.set(.24,hit?.98:1.0,hit?-.5:-.36); else if(hit) P.set(-.2,1.0+.38*u,-.46+.1*u); else P.set(-.2,1.04+.05*Math.sin(w.t*7),-.5+.06*Math.cos(w.t*7)); } else if(m==='ride'&&s.mt>.8) P.set(.3*e,1.09,-.36); else if(m==='air') P.set(.62*e,1.35+.12*Math.sin(T*2+i*2),-.28); else if(m==='line') P.set(.16*e,1.95,-.25); else if(m==='fade') P.set(.66*e,1.6+.3*Math.sin(T*7+i*2),-.1); else if(s.cell===1) P.set(.2*e,1.08,-.46); else P.set(.47*e,1.04+.1*sp+.03*Math.sin(T*1.4+i)-(s.jp?.1:0),-.22-.24*sw+(s.jp?.3:0)); A.g.localToWorld(P); }
    q.lerp(P,m==='ride'&&s.mt>1.2?1:ease(m==='hang'?26:16)); K.reach(A,i?'R':'L',q); }
  const rm=s.rv&&(DR.seated(s)||m==='job'||m==='fend'); if(s.rv) DR.place(O,dt); if(rm){ DR.pose(O,A,setB,ease,dt); K.reach(A,'L',O.hL); K.reach(A,'R',O.hR); }
  A.g.updateMatrixWorld(true);
  { const w=m==='work'?s.wk:null; for(const k in O.tools){ const t=O.tools[k], on=!!w&&w.t>.12&&(w.q.k.tool===k||w.q.k.tool==='tube'&&k==='hammer'); t.t.visible=on; if(!on) continue; P.copy(O.hR); const q=w.q, L=q.k.look; O.a2.set(q.x,q.y+(L?L[1]*.7:.03),q.z); if(w.q.k.tool==='tube') O.a2.y=q.y+.68-.5*w.dp; O.a2.sub(P); const d=k==='hammer'?.34:Math.max(.2,O.a2.length()), u=w.sw<.1?1-w.sw/.1:clamp((w.sw-.12)/.4,0,1); O.a2.normalize(); if(k==='hammer'){ O.a2.y+=1.5*u; O.a2.normalize(); }
      t.t.position.copy(P); t.t.quaternion.setFromUnitVectors(O.ec.set(0,-1,0),O.a2); t.h.scale.y=d; t.h.position.y=-d/2; t.e.position.y=-d; }
    O.tube.visible=!!w&&w.q.k.tool==='tube'&&w.t>.12; if(w) O.tube.position.set(w.q.x,w.q.y+.02-.5*w.dp,w.q.z);
    s.smp.forEach((q,i)=>{ const o=O.sp[i]; o.b.visible=o.gl.visible=!q.got; o.gl.material.opacity=.5+.3*Math.sin(T*2.6+i); o.h.visible=!!q.got&&!q.k.look; if(o.m){ if(q.k.tool==='tongs'){ o.m.visible=!q.got; } else if(q.got) o.m.scale.setScalar(q.k.look[1]*.8); } }); O.cs.forEach((b,i)=>b.visible=i<s.box.length); O.cg.material.opacity=s.bag.length?.55+.3*Math.sin(T*3):0; const nb=s.bag.length; O.bag.visible=nb>0; O.bag.scale.set(.75+.12*nb,.6+.14*nb,.75+.12*nb); }
  if(s.cell===1){ P.set(0,.86,-.5); A.g.localToWorld(P); O.cell.position.copy(P); O.cell.rotation.y=O.ya; } else if(s.cell===2) O.cell.position.set(RELAY.x-.9,gy(RELAY.x-.9,RELAY.z+.4,999),RELAY.z+.4);
  if(s.probe){ P.set(0,1.5,.52); A.g.localToWorld(P); O.echo.position.copy(P); O.echo.rotation.set(0,O.ya+Math.PI,0); O.gm2.visible=false; } O.echo.userData.lamp&&(O.echo.userData.lamp.material.opacity=T%1.2<.2?1:.12); O.gl.visible=!s.glass;
  O.rl.forEach((l,i)=>l.material.color.setHex(s.power?0x5dff8a:i===0&&T%1<.5?0xff3030:0x401010)); O.rings.forEach((q,i)=>{ const on=s.clip===RINGS[i]; q.material.opacity=on?.2:.4+.3*Math.sin(T*3); });
  O.nt.forEach((q,i)=>{ if(!q) return; const n=NTS()[i], got=s.got[n.id]; q.q.material.opacity=got?0:.55+.35*Math.sin(T*2.4+i); q.b.material.color.setHex(got?0x4a5a58:0x7dfff0); });
  { const f=s.fly, q=O.fly; q.position.set(f.x,f.y,f.z); q.rotation.set(0,f.a+Math.PI,0); q.rotateX(-f.tilt); O.jets.forEach((j,i)=>{ j.visible=!!f.on; if(!(i&1)) j.scale.y=.85+.3*Math.random(); }); O.fg.material.opacity=f.st==='pad'||f.st==='ship'&&s.power?.55+.35*Math.sin(T*4):f.on?.5:.12; }
  s.slabs.forEach((b,i)=>{ const q=O.sl[i], k=b.live&&b.t>0?.02+.05*b.t/s.D.crumb:0; q.visible=b.drop>-13; q.position.set(b.x+Math.sin(T*70)*k,q.userData.y+b.drop+Math.cos(T*61)*k*.6,b.z); q.rotation.set(-b.drop*.06,q.userData.a,b.drop*.09); });
  { let n=0; const o=O.o; O.rk.forEach((q,i)=>{ const r=s.rocks[i]; q.visible=!!r; if(!r) return; q.position.set(r.x,r.y,r.z); q.scale.setScalar(r.r); q.quaternion.setFromAxisAngle(P.set(fz(r.hd||0),0,-fx(r.hd||0)),r.sp); const from=Math.max(0,Math.floor(r.t*30)); for(let j=from-from%7+7;j<r.P.length&&n<120;j+=7){ const p=r.P[j]; if(hyp(p[0]-s.x,p[2]-s.z)>34) continue; const x=p[0], z=p[2], e=.4; o.position.set(x,rockTop(x,z)+.05,z); o.quaternion.setFromUnitVectors(O.up,w.set(rockTop(x-e,z)-rockTop(x+e,z),2*e,rockTop(x,z-e)-rockTop(x,z+e)).normalize()); o.scale.setScalar(r.t<0?1+.25*Math.sin(T*12-j*.3):1); o.updateMatrix(); O.dots.setMatrixAt(n++,o.matrix); } }); O.dots.count=n; O.dots.instanceMatrix.needsUpdate=true; }
  { const D=O.dust; for(let i=0;i<D.n;i++) if(D.l[i]>0){ D.l[i]-=dt; D.v[i*3+1]-=GR*dt; D.p[i*3]+=D.v[i*3]*dt; D.p[i*3+1]+=D.v[i*3+1]*dt; D.p[i*3+2]+=D.v[i*3+2]*dt; if(D.l[i]<=0||D.v[i*3+1]<0&&D.p[i*3+1]<soil(D.p[i*3],D.p[i*3+2])){ D.l[i]=0; D.p[i*3+1]=-999; } } D.m.geometry.attributes.position.needsUpdate=true; }
  // safety line, laid over the ground between the stake and your belt
  { const o=O.o, on=!!s.clip&&m!=='ride'; O.line.visible=on; if(on){ P.set(.12,1.02,-.2); A.g.localToWorld(P); const r=s.clip, ax=r.x, ay=r.y+1.42, az=r.z, L=hyp(P.x-ax,P.y-ay,P.z-az), sag=m==='line'?0:clamp(L*.09,.1,1.6), n=O.line.count; let px=ax,py=ay,pz=az; for(let i=1;i<=n;i++){ const t=i/n, x=lerp(ax,P.x,t), z=lerp(az,P.z,t); let y=lerp(ay,P.y,t)-Math.sin(Math.PI*t)*sag; if(i<n) y=Math.max(y,rockTop(x,z)+.04); o.position.set((x+px)/2,(y+py)/2,(z+pz)/2); w.set(x-px,y-py,z-pz); const l=w.length()||1e-3; o.quaternion.setFromUnitVectors(O.up,w.divideScalar(l)); o.scale.set(1,l,1); o.updateMatrix(); O.line.setMatrixAt(i-1,o.matrix); px=x; py=y; pz=z; } O.line.instanceMatrix.needsUpdate=true; } }
  { const j=s.jp&&m==='walk'&&s.jp.p>=.06?arc(s.jp.p):null; s.pv=j; O.arc.visible=!!j; O.spot.visible=!!j&&j.k!=='bad'; if(j){ const col=j.k==='good'?0x5dff8a:j.k==='grab'?0xffd23d:j.k==='hurt'?0xff9a3c:0xff4f6d, o=O.o; O.arc.material.color.setHex(col); O.spot.material.color.setHex(col); o.rotation.set(0,0,0); for(let i=0;i<O.arc.count;i++){ const p=j.P[i]; if(p){ o.position.set(p[0],p[1]+.12,p[2]); o.scale.setScalar(1); } else o.scale.setScalar(0); o.updateMatrix(); O.arc.setMatrixAt(i,o.matrix); } O.arc.instanceMatrix.needsUpdate=true; const q=j.e&&j.e.k==='grab'?j.e.g:j.q; O.spot.position.set(q.x,q.y+.1,q.z); O.spot.scale.setScalar(1+.1*Math.sin(T*8)); } }
  camera(O,c,dt,T,ease);
  { const st=.05, X=Math.round(s.x/st)*st, Z=Math.round(s.z/st)*st; O.sun.target.position.set(X,s.y,Z); O.sun.position.set(X,s.y,Z).addScaledVector(O.sd,55); }
  P.set(0,1.85,-.3); A.g.localToWorld(P); O.U.uH.value.copy(P); P.set(0,.9,-6); A.g.localToWorld(P); O.U.uHD.value.copy(P).sub(O.U.uH.value).normalize(); { const li=gy(s.x,s.z,s.y+.5)-s.y, dp=clamp((lipRing(s.x,s.z)-s.y-3)/3,0,1); O.li=lerp(O.li||0,.12+.75*dp,ease(3)); O.U.uHI.value=O.li*(1+1.5*(s.ad||0)); if(night()){ const dr=s.rv&&DR.seated(s); O.U.uHI.value=dr?7:3.2; if(dr){ P.set(0,1.1,-1.6); A.g.localToWorld(P); O.U.uH.value.copy(P); P.set(0,.3,-9); A.g.localToWorld(P); O.U.uHD.value.copy(P).sub(O.U.uH.value).normalize(); } O.lamp.position.copy(O.U.uH.value); O.lamp.target.position.copy(O.lamp.position).add(O.U.uHD.value); const jb=s.mode==='job'&&s.jb&&s.jb.j; if(jb) O.lamp.target.position.set(DR.HERON.x+jb.m[0],DR.HERON.y+jb.m[1]-.3,DR.HERON.z+jb.m[2]); O.lamp.target.updateMatrixWorld(); O.lamp.intensity=dr?2.2:jb?.55:1.5; } }
  O.far.position.copy(c.position).multiplyScalar(.86); O.far.scale.setScalar(.14); O.sunG.position.copy(c.position).addScaledVector(O.sd,3000); O.sunG.lookAt(c.position); O.earth.position.copy(c.position).add(O.ep); O.eg.position.copy(O.earth.position);
  if(O.n++%8===0||s.snap){ lodGround(O,s.x,s.z); if(!O.pp||hyp(O.pp[0]-s.x,O.pp[1]-s.z)>1.5){ O.pp=[s.x,s.z]; pebbles(O,s.x,s.z); } pickStones(O,c,s.x,s.z); }
  { const f=clamp(s.o2/100,0,1), k=Math.round(f*60)+'|'+(f<.25&&T%.7<.35?1:0); if(k!==O.gk){ O.gk=k; const x=O.gc.getContext('2d'), col=f<.25?'#ff4f6d':f<.45?'#ffc23d':'#35e0ff'; x.clearRect(0,0,128,128); x.fillStyle='rgba(12,16,26,.92)'; x.beginPath(); x.arc(64,64,62,0,TAU); x.fill(); x.lineWidth=15; x.strokeStyle='rgba(255,255,255,.14)'; x.beginPath(); x.arc(64,64,47,Math.PI*.75,Math.PI*2.25); x.stroke(); x.strokeStyle=col; x.beginPath(); x.arc(64,64,47,Math.PI*.75,Math.PI*(.75+1.5*f)); x.stroke(); O.gt.needsUpdate=true; } }
  O.init=1; s.snap=0;
}
/* how high the rock around you rises: deep in the crack the helmet lamp comes on */
const lipRing=(x,z)=>{ const a=[]; for(let i=0;i<8;i++) a.push(rockTop(x+Math.cos(i*.785)*5,z+Math.sin(i*.785)*5)); a.sort((p,q)=>p-q); return a[3]; };
/* By day the bright ground keeps your pupils small and the sky black. Stand in deep shadow and look up, and the stars come out as your eyes get used to the dark.
   A real eye takes some minutes for that. s.ad: how far it has come */
const STARS={hd:'Night sky',t:'Stars at midday',d:()=>'The stars are always out here. Sunlit ground makes your pupils small, so the sky looks black. Apollo astronauts said they could see the brighter stars from inside a shadow, too.'};
const GALAXY={hd:'Night sky',t:'The Milky Way',d:()=>'With no air above you, stars do not twinkle, and the Milky Way reaches all the way down to the ground. The brightest part is the center of our galaxy, about 26,000 light-years away.'};
const topAt=(x,z)=>{ const i=HD.i, a=x-i.x0, b=z-i.z0; return a>2&&b>2&&a<(HD.W-3)*HD.C&&b<(HD.V-3)*HD.C?rockTop(x,z):midAt(x,z); };
function shaded(x,y,z,far){ const s=S, l=hyp(SUN[0],SUN[2]), t=SUN[1]/l, dx=SUN[0]/l, dz=SUN[2]/l; for(let d=.8;d<far;d*=1.16){ const X=x+dx*d, Z=z+dz*d, Y=y+d*t; if(topAt(X,Z)>Y||s.solid.some(o=>!o.off&&o.r>.5&&Y<o.y+o.h&&hyp(X-o.x,Z-o.z)<o.r*.9)) return 1; } return 0; }
/* how much of the view is sunlit ground, from 0 to 1. Even a little of it keeps the stars away */
function glare(O,c){ const p=c.position, d=O.a2, H=Math.tan(c.fov*Math.PI/360)*.85, W=H*c.aspect; let n=0; for(let i=-1;i<2;i++) for(let j=-1;j<2;j++){ d.set(i*W,j*H,-1).normalize().transformDirection(c.matrixWorld); for(let q=1;q<420;q*=1.17){ const x=p.x+d.x*q, y=p.y+d.y*q, z=p.z+d.z*q, h=topAt(x,z); if(h>y){ if(!shaded(x,h+.4,z,60)) n++; break; } } } return n/9; }
function eyes(O,c,dt){
  const s=S; if(!O.sky) return; if(s.ad===undefined){ s.ad=night()?1:0; s.shT=0; } const go=s.st==='go'&&!s.card&&!s.help; c.getWorldDirection(O.ec); const up=O.ec.y, mem=()=>{ const q=K.career(); return q.hn=q.hn||{}; };
  if(night()){ const e=O.ec.dot(O.ep)/3000, w=1-.5*sst(.86,.97,e); s.ad+=(w-s.ad)*(1-Math.exp(-dt*1.4)); O.sky.set(s.ad); if(go&&s.mode==='walk'&&up>.12&&e<.8&&s.t>3){ s.gz=(s.gz||0)+dt; if(s.gz>1.6&&!mem().g){ mem().g=1; K.save(); openIt(GALAXY); } } return; }
  if((s.shT-=dt)<0){ s.shT=.2; s.shd=s.mode==='walk'||s.mode==='hang'?shaded(s.x,s.y+1.7,s.z,70):0; s.gl=s.shd&&up>.1?glare(O,c):0; } const look=s.shd&&up>.26&&O.ec.dot(O.sd)<.8&&s.gl<.12; if(go&&s.shd&&up>.26&&s.gl>=.12&&!s.said.eyes&&!s.said.glare&&s.msgT<=0){ s.said.glare=1; msg('Sunlit rock is too bright for stars. Turn to where you see only dark sky.',5); } s.ad=clamp(s.ad+(look?dt/(s.ad<.3?5:9):-dt/.9),0,1); O.sky.set(s.ad*.84); O.U.uF.value=SUNS[s.light].f*(1+1.6*s.ad);
  s.dk0=s.shd&&go&&s.mode==='walk'?(s.dk0||0)+dt:0; if(s.dk0>2.5&&!mem().s&&!s.said.dark&&s.msgT<=0){ s.said.dark=1; msg('You are in deep shadow. Drag up on the right to look at the sky, and wait.',6); }
  if(!go) return; if(look&&s.ad>.03&&s.ad<.3&&!s.said.eyes){ s.said.eyes=1; msg('Keep looking up. Your eyes are getting used to the dark.',5); } if(s.ad>=1&&!mem().s){ mem().s=1; K.save(); openIt(STARS); }
}
const openIt=n=>{ S.card={n,t:0}; S.sk=S.lk=S.jp=S.bt=null; };
function camera(O,c,dt,T,ease){
  const s=S, m=s.mode, P=O.a, L=O.b, bg=big();
  if(s.rv&&s.intro<5){ DR.intro(O,sst(0,5,s.intro)); c.position.copy(O.cam); c.lookAt(O.look); c.updateMatrixWorld(true); K.updateSky(); O.init=1; return; }
  if(s.intro<5){ // from out over the gorge, past the ship, to behind the astronaut
    const k=sst(0,5,s.intro), th=lerp(.35,-Math.PI/2+Math.PI,k), R=lerp(46,5.6,sst(0,.9,k)); O.cam.set(s.x+Math.sin(th)*R*(1),lerp(17,s.y+2.9,k),s.z+Math.cos(th)*R); O.look.set(lerp(-26,s.x-1.4,k),lerp(-6,s.y+1.4,k),lerp(-6,s.z,k)); O.cam.y=Math.max(O.cam.y,rockTop(O.cam.x,O.cam.z)+1.2); s.cy=-Math.PI/2; c.position.copy(O.cam); c.lookAt(O.look); c.updateMatrixWorld(true); K.updateSky(); O.init=1; return; }
  s.look=Math.max(0,s.look-dt); if(!s.look&&!s.lk){ const face=m==='hang'||m==='pull'||s.jp||m==='air'||m==='line', mv=m==='walk'&&s.spd>.3; const r=m==='drive'?(Math.abs(s.rov.v)>.4?1.9:0):m==='work'?2.6:s.jp?5:m==='hang'||m==='pull'?4:face?1.6:mv?1.3*clamp(Math.abs(s.ix||0)+.25,0,1)*(Math.abs(wrap(s.a-s.cy))>2.5?0:1):0; const off=m==='work'?-1.45:s.jp?.42:0; s.cy=wrap(s.cy+wrap(s.a+off-s.cy)*(1-Math.exp(-dt*r))); const sl=clamp((s.gr||0),-.6,.5); s.cp+=((s.jp?.6:m==='hang'?.22:(night()?.08:.27)-sl*.32)-s.cp)*(1-Math.exp(-dt*(face||mv||m==='work'||m==='drive'&&s.rov.v>.4?1.4:0))); }
  const want=(bg?5.7:4.9)+(s.jp?1.3+1.5*s.jp.p:0)+(m==='air'?.8:0)+(m==='drive'||m==='tip'?2.3+.25*Math.abs(s.rov.v):0)-(m==='work'?1.9:0), cp=Math.max(s.cp,-.2); O.lift=(O.lift||0)+(Math.max(0,-.2-s.cp)-(O.lift||0))*ease(12); O.dist+=(want-O.dist)*ease(3);
  // keep the camera out of the rock: tilt up over whatever hides the astronaut, or come closer if tilting does not help
  L.set(s.x,s.y+1.55,s.z); const D=O.dist, feet=m==='walk'||m==='air'; let best=-9, lost=0;
  for(const w of [0,.7,-.7,1.4,-1.4]){ if(w&&best>1.9) break; const sx=-fx(s.cy+w), sz=-fz(s.cy+w); for(let q=0;q<7;q++){ const p=cp+q*.16, h=Math.cos(p), v=Math.sin(p); let ok=.4; for(let i=1;i<=14;i++){ const d=D*i/14; const X=L.x+sx*h*d, Y=L.y+v*d, Z=L.z+sz*h*d; if(Y<rockTop(X,Z)+.3||s.solid.some(o=>o.r>.5&&!o.off&&Y<o.y+o.h&&hyp(X-o.x,Z-o.z)<o.r+.25)) break; ok=d; }
    let sc=ok-q*.22-Math.abs(w)*.3; if(feet) for(let i=2;i<=9;i++){ const f=i/10, X=L.x+sx*h*ok*f, Z=L.z+sz*h*ok*f; if(lerp(s.y+.45,L.y+v*ok,f)<rockTop(X,Z)-.02){ sc-=1.6; break; } }
    if(sc>best+.05){ best=sc; lost=D-ok+q; P.set(L.x+sx*h*ok,L.y+v*ok,L.z+sz*h*ok); } if(sc>D-q*.22-.05) break; } }
  if(m==='work'){ const q=s.wk.q; L.set(lerp(s.x,q.x,.55),lerp(s.y,q.y,.5)+(bg?.95:.75),lerp(s.z,q.z,.55)); } else { L.x+=fx(s.cy)*1.1; L.z+=fz(s.cy)*1.1; L.y-=bg?.15:.05; } if(m==='ride'||s.st==='done'){ P.set(s.x+9,s.y+3+sst(3,7,s.mt)*2,s.z+11); P.y=Math.max(P.y,rockTop(P.x,P.z)+1.5); L.set(s.x-2,s.y+1.2,s.z-2); }
  const fx3=s.rv?DR.cam(O,P,L,T):0; if(!fx3) O.S.g.visible=true; if(fx3===2){ O.cam.copy(P); O.look.copy(L); }
  O.cam.lerp(P,ease(lost>.3&&!fx3?8:m==='air'?6:7.5)); O.cam.y=Math.max(O.cam.y,rockTop(O.cam.x,O.cam.z)+.22); O.look.lerp(L,ease(9)); { const near=O.cam.distanceTo(O.ec.set(s.x,s.y+1.3,s.z))<1.2||fx3>1; O.S.g.visible=!near; if(s.probe) O.echo.visible=!near; } c.position.copy(O.cam); if(s.shake>.01){ c.position.y+=Math.sin(T*63)*.09*s.shake; c.position.x+=Math.cos(T*51)*.07*s.shake; } c.up.set(0,1,0); c.lookAt(O.look); if(O.lift>.002) c.rotateX(O.lift); c.updateMatrixWorld(true); K.updateSky();
  eyes(O,c,dt);
  if(!s.got.earth&&!s.card&&!s.help&&s.st==='go'&&m==='walk'){ c.getWorldDirection(O.ec); s.eye=O.ec.dot(O.ep)>3000*.9?(s.eye||0)+dt:0; if(s.eye>.7) openNote(SKY); }
}

/* ---------- screen overlay ---------- */
function goalPoint(){ const s=S; if(s.rv) return DR.goal(); if(!s.probe) return s.cell===1&&hyp(s.x-RELAY.x,s.z-RELAY.z)<45?{...RELAY,h:1.6,n:'Beacon'}:{...ECHO,h:1,n:'Echo 2'}; return s.power?{...(s.fly.st==='ship'?RELAY:PAD),h:2,n:'Flyer'}:s.cell===1?{...RELAY,h:1.6,n:'Beacon'}:{...CELL,h:.8,n:'Battery'}; }
function mark(o,h,n,col,sm,near){ const s=S, W=K.W, H=K.H, SA=K.SA, p=K.proj(o.x,o.y+h,o.z), d=hyp(o.x-s.x,o.y-s.y,o.z-s.z), behind=p.z>1; if(sm&&(behind||p.x<20||p.x>W-20||p.y<90||p.y>H*.72)) return; const px=behind?W-p.x:p.x, off=!sm&&!near&&(behind||px<20||px>W-20)?px<W/2?-1:1:0, x=off?off<0?SA.l+36:W-SA.r-36:clamp(px,SA.l+36,W-SA.r-36), y=clamp(behind?H*.7:p.y,SA.t+(s.rv&&(off<0||px<200)?142:104),H*(o.e||.62)), r=sm?5:8; ctx.strokeStyle=col; ctx.lineWidth=2.5; ctx.globalAlpha=.9; ctx.beginPath(); if(off){ ctx.moveTo(x+off*14,y); ctx.lineTo(x-off*5,y-11); ctx.lineTo(x-off*5,y+11); ctx.closePath(); ctx.fillStyle=col; ctx.fill(); } else { ctx.moveTo(x,y-r); ctx.lineTo(x+r,y); ctx.lineTo(x,y+r); ctx.lineTo(x-r,y); ctx.closePath(); ctx.stroke(); } ctx.globalAlpha=1; if(n) txt(near?n:n+' '+K.len(d),clamp(x,SA.l+60,W-SA.r-60),y-15,14,col,'center',.95,700); }
function lines(t,size,wd,w){ ctx.font=(w||600)+' '+size+'px '+FONT; const L=['']; for(const q of t.split(' ')){ const a=L[L.length-1], b=a?a+' '+q:q; if(ctx.measureText(b).width>wd&&a) L.push(q); else L[L.length-1]=b; } return L; }
function cardHUD(){
  const s=S, n=s.card.n, W=K.W, H=K.H, SA=K.SA, bg=big(), k=sst(0,.22,s.card.t), im=n.p&&GL.im&&GL.im['a15-'+n.p+'.webp'], pic=im&&im!==1&&im.image, wd=Math.min(W-32,bg?400:620), tw=(bg||!pic?wd-40:wd*.52-30), L=lines(n.d(),19,tw), ph=pic?(bg?(wd-40)*.62:0):0, h=bg?92+(pic?ph+34:0)+L.length*25+44:Math.max(pic?wd*.46*.62+80:0,88+L.length*25+40), x=(W-wd)/2, y=(bg?H-SA.b-h-24:(H-h)/2)+(1-k)*30;
  ctx.globalAlpha=k; ctx.fillStyle='rgba(4,3,8,.35)'; ctx.fillRect(0,0,W,H); ctx.fillStyle='rgba(16,12,20,.95)'; ctx.strokeStyle=n.hd?ORANGE:'#5fe0d0'; ctx.lineWidth=2; ctx.beginPath(); ctx.rect(x,y,wd,h); ctx.fill(); ctx.stroke(); txt(n.hd||(n===SKY&&s.rv?'Field note':`Field note ${nGot()} of ${notesAll()}`),x+20,y+30,15,n.hd?ORANGE:'#5fe0d0','left',k,600); txt(n.t,x+20,y+62,27,'#fbe9d0','left',k,800); let ty=y+94;
  if(pic){ const pw=bg?wd-40:wd*.46, hh=pw*.62, px=bg?x+20:x+wd-pw-20, py=bg?y+78:y+34; ctx.drawImage(im.image,px,py,pw,hh); txt(n.p==='genesis'?'NASA photo, 1971':'NASA photo, 1971',px,py+hh+18,14,'rgba(251,233,208,.65)','left',k,500); if(bg) ty=py+hh+52; }
  L.forEach((q,i)=>txt(q,x+20,ty+i*25,19,'#fbe9d0','left',k,600)); txt('Tap to go on',x+wd-20,y+h-16,15,'#5fe0d0','right',k*(.65+.3*Math.sin(K.clock0()*3)),600); ctx.globalAlpha=1;
}
function hud(){
  const s=S, W=K.W, H=K.H, SA=K.SA, T=K.clock0(), bg=big(); if(G.mode==='results') return;
  if(s.mode==='fade'){ ctx.fillStyle='rgba(4,3,8,'+clamp((s.mt-.7)*1.6,0,1)+')'; ctx.fillRect(0,0,W,H); } if(s.red>0){ const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.65); g.addColorStop(0,'rgba(255,60,80,0)'); g.addColorStop(1,'rgba(255,60,80,'+.55*s.red+')'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
  if(s.intro<5){ const a=clamp(Math.min(s.intro*2,(5-s.intro)*2),0,1); txt(s.rv?DR.title[0]:'Hadley Rille',W/2,H*.16,bg?40:36,'#fbe9d0','center',a,800); txt(s.rv?DR.title[1]:'The Moon, 26° north. This ground is real.',W/2,H*.16+28,bg?16:17,'#fbe9d0','center',a*.85); txt(SUNS[s.light].t,W/2,H*.16+52,bg?15:16,'#ffd98a','center',a*.85); return; }
  if(s.help){ K.helpHUD(s); return; } if(s.card){ cardHUD(); return; } if(s.st!=='go') return;
  const x0=SA.l+16, y0=SA.t+18, w=bg?130:160, f=clamp(s.o2/100,0,1), col=f<.25?'#ff4f6d':f<.45?'#ffc23d':'#35e0c9'; ctx.fillStyle='rgba(8,6,12,.5)'; const ex=s.rv?DR.lines():null; ctx.fillRect(x0-8,y0-13,w+16,(ex?63+19*ex.length:82)+(s.probe===1?19:0)+(s.bag.length||s.box.length?19:0)); ctx.fillStyle='rgba(251,233,208,.18)'; ctx.fillRect(x0,y0+12,w,10); ctx.fillStyle=col; if(f>=.25||T%.7<.45) ctx.fillRect(x0,y0+12,w*f,10); txt('Oxygen '+Math.ceil(s.o2)+'%',x0,y0+5,17,col,'left',1,700); txt(notesAll()?`Field notes ${nGot()} of ${notesAll()}`:'Speed test',x0,y0+42,15,'#5fe0d0','left',1,600); if(ex) ex.forEach((q,i)=>txt(q[0],x0,y0+61+19*i,15,q[1],'left',1,600)); else txt(s.clip?'Clipped in':'Not clipped',x0,y0+61,15,s.clip?'#8fd3ff':'rgba(251,233,208,.6)','left',1,600); if(s.bag.length||s.box.length) txt(`Bag ${inBag()} of ${BAG}`+(s.box.length?`, ${s.box.length} stowed`:''),x0,y0+80,15,ORANGE,'left',1,600); if(s.probe===1) txt('Echo 2 on board',x0,y0+(s.bag.length||s.box.length?99:80),15,'#ffd23d','left',1,600);
  if(s.rv){ DR.hud(mark,x0,y0); if(s.mode==='tip') return; } else if(!s.jp&&s.mode!=='ride'&&s.mode!=='work'){ const g=goalPoint(); if(hyp(g.x-s.x,g.z-s.z)>3.5) mark(g,g.h,g.n,'#ffd23d'); if(!s.cell&&!s.power&&hyp(CELL.x-s.x,CELL.z-s.z)<32) mark(CELL,.8,'Battery','#ffd23d',1); for(const n of NOTES) if(!s.got[n.id]&&!n.secret&&hyp(n.x-s.x,n.z-s.z)<30) mark(n,1.35,'','#5fe0d0',1); }
  if(!s.jp&&s.mode==='walk'){ for(const q of s.smp) if(!q.got&&hyp(q.x-s.x,q.z-s.z)<30) mark(q,1.1,'',ORANGE,1); if(s.bag.length&&hyp(CASE.x-s.x,CASE.z-s.z)<60) mark(CASE,.8,'Sample case',ORANGE,1); }
  if(s.wk&&s.mode==='work'){ const w=s.wk, k=w.q.k, bw=bg?230:260, x=W/2-bw/2, y=bg?SA.t+130:SA.t+46; txt(k.n,W/2,y-18,19,'#fbe9d0','center',1,700); ctx.fillStyle='rgba(8,6,12,.7)'; ctx.fillRect(x-4,y-4,bw+8,22); if(k.hits){ const z=HITW[s.dk]; ctx.fillStyle='rgba(93,255,138,.55)'; ctx.fillRect(x+bw*(.5-z),y,bw*z*2,14); ctx.fillStyle='#fff'; ctx.fillRect(x+bw*hitAt(w.t)-2.5,y-5,5,24); for(let i=0;i<k.hits;i++){ ctx.fillStyle=i<w.ok?'#5dff8a':'rgba(251,233,208,.3)'; ctx.beginPath(); ctx.arc(W/2+(i-(k.hits-1)/2)*22,y+36,7,0,TAU); ctx.fill(); } } else { ctx.fillStyle=ORANGE; ctx.fillRect(x,y,bw*clamp(w.t/k.w,0,1),14); } }
  for(const r of s.rocks) if(!r.rest&&r.t<1.2&&hyp(r.x-s.x,r.z-s.z)<60){ txt('Rolling rock',W/2,H*(bg?.3:.36),22,'#ff6f7d','center',.6+.4*Math.sin(T*10),800); break; }
  for(const b of btns()){ const j=b.k==='jump', hangs=s.mode==='hang', dim=j&&s.mode!=='walk'&&!hangs, held=j?!!s.jp:s.bt&&s.bt.k===b.k, cl=j?(hangs?'#ff9a3c':'#fbe9d0'):b.c; ctx.globalAlpha=dim?.35:1; ctx.fillStyle=held?'rgba(251,233,208,.35)':'rgba(16,9,14,.62)'; ctx.strokeStyle=cl; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,TAU); ctx.fill(); ctx.stroke(); const t=j?(hangs?'Let go':'Jump'):b.t, pr=t.split(' '); if(t.length>8&&pr.length>1){ const h=Math.ceil(pr.length/2); txt(pr.slice(0,h).join(' '),b.x,b.y-2,16,cl,'center',ctx.globalAlpha,700); txt(pr.slice(h).join(' '),b.x,b.y+16,16,cl,'center',ctx.globalAlpha,700); } else txt(t,b.x,b.y+6,18,cl,'center',ctx.globalAlpha,700); ctx.globalAlpha=1;
    if(j&&s.jp&&s.pv){ const k=s.pv.k, c2=k==='good'?'#5dff8a':k==='grab'?'#ffd23d':k==='hurt'?'#ff9a3c':'#ff4f6d', bx=b.x-b.r-26, bh=b.r*2.3, by=b.y+b.r-bh; ctx.fillStyle='rgba(8,6,12,.6)'; ctx.fillRect(bx,by,10,bh); ctx.fillStyle=c2; ctx.fillRect(bx,by+bh*(1-s.jp.p),10,bh*s.jp.p); txt(s.jp.p<.06?'Let go to cancel':k==='good'?'Safe landing':k==='grab'?'You will grab the edge':k==='hurt'?'A hard landing':'Too far to fall',W/2,H*(bg?.7:.8),19,c2,'center',1,700); } }
  if(s.mode!=='job'&&s.mode!=='lift'&&s.mode!=='fend'){ const k=s.sk, x=k?k.x:SA.l+84, y=k?k.y:H-SA.b-(bg?104:84); ctx.fillStyle='rgba(16,9,14,.4)'; ctx.globalAlpha=k?.95:.7; ctx.strokeStyle='#fbe9d0'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(x,y,52,0,TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle='#35e0c9'; let dx=k?k.cx-k.x:0, dy=k?k.cy-k.y:0; const l=hyp(dx,dy); if(l>50){ dx*=50/l; dy*=50/l; } ctx.beginPath(); ctx.arc(x+dx,y+dy,20,0,TAU); ctx.fill(); ctx.globalAlpha=1; if(!k&&(s.t<12||s.mode==='drive'&&s.rov.v<.2)) txt(s.mode==='drive'?'Drive':'Walk',x,y-62,15,'#fbe9d0','center',.8); }
  { const td=s.rv&&s.msgT<=0?DR.todo():'', q=td||(s.msgT>0?s.msg:''), al=td?1:clamp(s.msgT*2,0,1); if(q&&!s.jp){ ctx.font='600 18px '+FONT; const mw=Math.min(W-40,bg?360:430), n=Math.ceil(ctx.measureText(q).width/mw+.08), y=(bg?H*.2:SA.t+44)+(s.mode==='work'||s.mode==='job'?bg?64:74:0), wd=Math.min(mw,ctx.measureText(q).width)+24; ctx.fillStyle='rgba(8,6,12,'+.5*al+')'; ctx.fillRect(W/2-wd/2,y-22,wd,n*22+12); txtWrap(q,W/2,y,18,td?'#ffe08a':'#fbe9d0',mw,'center',al); } }
  const h=K.helpAt(); ctx.fillStyle='rgba(16,9,14,.62)'; ctx.strokeStyle='#8fe9ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(h.x,h.y,h.r,0,TAU); ctx.fill(); ctx.stroke(); txt('?',h.x,h.y+6,18,'#8fe9ff','center');
}
/* ---------- how-to card and its icons ---------- */
const HOW={h_climb:{t:'Exploring on foot',s:'Take your time and look around. Oxygen is your timer.',r:[['stick','Drag on the left to walk. Drag on the right to look around.'],['hjump','Hold Jump to see your path. Slide up or down for power, sideways to aim. Let go to jump.'],['hgrab','Push against a low step to climb it. A yellow path means you will grab the edge.'],['hnote','Teal lights mark field notes. Orange lights mark samples. Stow samples in the case by the ship.'],['hrock','Red dots show where a rock will roll. Loose stones break under you.']]}};
const ICONS={
 hjump:(c,x,y,s,T,L,D)=>{ L('#cfc8bc',5,[-.95,.55],[-.4,.55]); L('#cfc8bc',5,[.4,.55],[.95,.55]); for(let i=0;i<7;i++){ const k=i/6; D('#5dff8a',-.6+1.25*k,.42-1.05*Math.sin(Math.PI*k),.07); } const k=T*.5%1; D('#fbe9d0',-.6+1.25*k,.42-1.05*Math.sin(Math.PI*k),.16); },
 hgrab:(c,x,y,s,T,L,D)=>{ L('#cfc8bc',6,[.05,.9],[.05,-.3],[.95,-.3]); const k=Math.max(0,Math.sin(T*1.6))*.5; D('#fbe9d0',-.3+k*.5,-.05-k*1.1,.2); L('#fbe9d0',4,[-.3+k*.5,.15-k*1.1],[-.3+k*.5,.65-k*1.1]); L('#ffd23d',4,[-.2+k*.4,.1-k],[.12,-.34]); },
 hnote:(c,x,y,s,T,L,D)=>{ L('#cfc8bc',3,[0,.8],[0,-.3]); D('#5fe0d0',0,-.45,.17+.05*Math.sin(T*3)); L('#cfc8bc',3,[.6,.8],[.6,.1]); D('#ff9f5a',.6,0,.15+.05*Math.sin(T*3+2)); },
 hclip:(c,x,y,s,T,L,D)=>{ c.strokeStyle='#4f9bff'; c.lineWidth=5; c.beginPath(); c.arc(x-.5*s,y-.5*s,.3*s,0,TAU); c.stroke(); const w=Math.sin(T*2)*.25; L('#fff',2.5,[-.5,-.22],[.1+w,.3]); D('#fbe9d0',.16+w,.45,.22); },
 hrock:(c,x,y,s,T,L,D)=>{ const k=T*.6%1; c.strokeStyle='#ff4f6d'; c.lineWidth=3; c.beginPath(); c.ellipse(x,y+.65*s,.6*s,.2*s,0,0,TAU); c.stroke(); D('#a9a39a',0,-.75+1.25*k*k,.27); }
};
const times=()=>SKYS?`<div class="seedrow"><span class="sub">Time</span><button class="btn small${wantNight()?'':' primary'}" data-act="cltime" data-v="0">Day</button><button class="btn small${wantNight()?' primary':''}" data-act="cltime" data-v="1">Night</button></div>`:'';
function setTime(v){ const c=K.career(); (c.hn=c.hn||{}).on=+v; K.save(); load(); }
const info=()=>times()+(isRv()?DR.info():`<p class="sub" style="font-size:16px">Explore the edge of a real gorge on the Moon, built from NASA's own maps and photos. Bring back the lost probe Echo 2, find field notes about the place, and collect rock samples for the ship.</p><p class="sub" style="font-size:16px">Sample collection: ${KINDS.filter(k=>coll()[k.id]).length} of ${KINDS.length} kinds.</p><p class="sub" style="font-size:16px">There are several ways down, and something green is hidden in the rock.</p><button class="btn" data-act="rvhow">How to play</button>`);
const facts=()=>isRv()?DR.facts(K.clock(100/DIF[K.dif()].o2/1.5)):`<div><small>Gravity</small><b>${K.g(GR)}</b></div><div><small>Way down</small><b>${K.len(HD.st===2?-Math.round(soil(ECHO.x,ECHO.z)):93)}</b></div><div><small>Oxygen</small><b>${K.clock(100/DIF[K.dif()].o2)}</b></div><div><small>Dangers</small><b>Rolling rocks, loose stones</b></div>`;
function spray(x,y,z,a,b,c){ const D=GL.clO&&GL.clO.dust; if(!D) return; const j=D.h; D.h=(j+1)%D.n; D.p[j*3]=x; D.p[j*3+1]=y; D.p[j*3+2]=z; D.v[j*3]=a; D.v[j*3+1]=b; D.v[j*3+2]=c; D.l[j]=4; }
if(window.SLDrive){ const Y={K,THREE,GR,V3,sst,wrap,hyp,fx,fz,HD,EARTH,rockTop,soil,midAt,gy,msg,dust,spray,action,night,S:()=>S,finishRun:finish,openNote,openCard:n=>{ S.card={n,t:0}; S.sk=S.lk=S.jp=S.bt=null; }}; ROVE=DR=window.SLDrive(Y); Object.assign(Y,{track:DR.track,dirt:DR.dirt,rub:DR.rub,panelAt:DR.panelAt}); Object.assign(HOW,DR.HOW); Object.assign(ICONS,DR.ICONS); if(window.SLBase) { BASE=window.SLBase(Y,ROVE); Object.assign(HOW,BASE.HOW); } }
return {kinds:KINDS,drive:DR,setTime,start,step,build,update,hud,down,move,up,letAll,stars,goals,resultHTML,info,facts,HOW,ICONS,load,ready,failed:()=>HD.st===3||isRv()&&DR.failed(),get s(){ return S; },clear(){ S=null; },
  busy:()=>!!S&&(S.st!=='go'||S.intro<5||!!S.help||!!S.card||!!S.jp||S.mode!=='walk'&&!(S.mode==='drive'&&S.t>20)||S.rocks.some(r=>!r.rest)||S.quake>0||S.msgT>0),api:{CASE,strike,hitAt,body,arc,action,under,act,jump,letGo,lip,way,rockTop,soil,NOTES,RINGS,ECHO,RELAY,CELL,PAD,GLASS,closeCard}};
};
