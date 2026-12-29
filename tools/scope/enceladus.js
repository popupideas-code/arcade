/* Webb found something odd. First the player finds where the water comes from, square by square, the way the real picture was read.
   Then one zoom that only ever goes closer: the square, the dark moon, the same moon in sunlight, the jets on its edge.
   Every picture is held at a point it shares with the next one, and turns to blocks and back, so each seems to grow out of the last. */
(() => {
'use strict';
const {clamp,lerp,sst,$} = X;
/* the squares of ESA's picture weic2314a, read around the moon. Rows go down, the moon is at row 5, column 9 */
const MAP=`------ ------ ------ 001526 00182c 001729 001421 001727 001727 001725 001729 001526 001830 00182e 001425 011425 011425 001322 011425
011c37 001c34 00162b 001526 001729 01172c 001321 01131f 001727 001b2c 001727 001729 001c34 001a31 001830 00192a 001425 001425 001121
001b30 001b30 011423 011423 001526 01182a 011422 001a2b 00213c 00243c 001f34 001729 001c32 001c34 001729 00182c 001121 001324 001425
001b30 011c37 001526 001526 00111f 001220 001425 001220 002949 001727 001523 001c34 00152a 00162b 011425 001528 001220 001425 00182c
01172c 001c34 001729 00162b 00172b 001528 001321 011629 001528 002f57 001425 001b38 01172c 00152c 00162b 001729 001425 001427 00162b
00162b 001c34 001b36 001c34 011d35 001a31 00162b 003b6f 007ed5 caefff 01509d 001429 001731 001832 001528 001425 001729 001427 00162b
001528 001c34 001f3b 01203d 01203d 001e3a 013161 006cc7 00b5ff 00a7ff 007de1 003d80 00254c 001c3a 01172c 001324 001322 00162b 001729
001526 001b2e 00233f 002647 002a4d 012851 004586 0086e9 02acff 0095fb 007fe6 003e85 002959 001b39 01172c 01172c 001425 001b36 00152a
001729 00162b 001f3b 002645 002f57 003a6c 0059ab 007ee4 0083eb 0091f8 0178e0 005bb6 003f81 00254c 001832 00162b 001729 001830 001830
001a31 001c34 001a33 002343 023666 005099 0060b7 0074d9 007de4 017ae2 0062c3 005eba 01458e 002e5f 001b38 01182a 001429 00172f 01172c
001c32 001e3a 001f3e 00315c 004481 0051a0 005bb6 0074db 0072d5 0062c3 005cb9 004d9f 002653 013064 011f41 001832 001b39 001b36 001429
001c34 001f3e 002448 00396e 014b92 0059b3 003571 0068cb 0068cb 005fbd 0057b3 00448d 013c7e 003571 002859 001d3f 001731 001834 011425
002446 002448 002448 003b75 004d9b 005bb8 0064c3 005dba 005cb9 0057b4 005bb6 004795 003e83 003777 002f65 002653 001f45 001d3f 001731
012e57 002a54 002859 003169 004d9f 0056af 005dbc 0152ab 004ca0 0054ae 0055b0 00448d 004692 013c80 003676 002655 001d45 001d41 011b3c
013162 00346d 002859 00316c 004590 0050a9 0056b3 015ebe 0056ab 0058b0 004795 00438a 013571 003676 00316b 01224d 001e42 011e46 001c41
003166 003b7d 013066 003676 004289 0053a9 0156b1 015ab6 0057b1 004c9c 01499b 004c9a 003470 00316c 002a5c 001d41 021631 001736 001733
002d64 013d83 003c82 013068 003e87 024593 0055af 0057b0 0057b4 0054aa 023672 003e83 013d83 00326d 00295d 001530 ------ ------ ------
003372 00316b 013c7e 002a61 002961 003676 004fa6 0050a9 0156b0 014c9d 00438a 003d80 003a7a 003470 ------ ------ ------ ------ ------
013370 014189 014189 00326f 00316c 003676 003b7d 00489a 014da1 01489a 00438a 002a5b ------ ------ ------ ------ ------ ------ ------
013a7d 00438a 00448d 00387b 003c82 003c82 013d83 00326f 004799 ------ ------ ------ ------ ------ ------ ------ ------ ------ ------
003c82 00438c 00448f 003e85 01387b 003676 002655 ------ ------ ------ ------ ------ ------ ------ ------ ------ ------ ------ ------
00326f 013c7e 003b7d 00448f 03234c ------ ------ ------ ------ ------ ------ ------ ------ ------ ------ ------ ------ ------ ------`.split('\n').map(r=>r.split(' ').map(c=>c[0]==='-'?null:c));
const ROWS=MAP.length, COLS=MAP[0].length, MX=9, MY=5;
/* how much water light is around a square, 0 to 1 */
const water=(x,y) => { let s=0,n=0; for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++){ const c=(MAP[y+j]||[])[x+i]; if(c){ s+=parseInt(c.slice(4),16); n++; } } return n?Math.pow(clamp((s/n-36)/190,0,1),1.6):0; };
/* where water shines in the rainbow of one square, and how strongly */
const LINES=[[.1,.5],[.17,.8],[.25,.62],[.33,1],[.43,.45],[.56,.9],[.63,.7],[.72,1],[.8,.55],[.9,.35]];
/* a: the point and size shared with the picture before. b: the same for the picture after */
const STEPS=[{t:'That square is a moon',f:'The red box is Enceladus, 505 km across. All the blue is water it sprays into space, almost 10,000 km of it.',c:'Credit: NASA, ESA, CSA, STScI, G. Villanueva (NASA’s Goddard Space Flight Center), A. Pagan (STScI). Redrawn square by square.',b:[MX+.5,MY+.5,.5]},
  {i:'c-rings.jpg',t:'Closer: Cassini’s view',f:'That moon in front of Saturn’s rings, with the Sun behind it. Look under it. Those faint streaks are the jets.',c:'Credit: NASA/JPL-Caltech/Space Science Institute',a:[498,188,173],b:[498,188,173],x:.51},
  {i:'c-moon.jpg',t:'The same moon in sunlight',f:'Now you see the ice. Follow the blue cracks down to the bottom edge. That is where the water gets out.',c:'Credit: NASA/JPL/Space Science Institute. False colour.',a:[1212,1203,1183],b:[1180,2384,300]},
  {i:'c-jets.jpg',t:'Jets of ice',f:'The bottom edge, up close. Water from an ocean under the ice sprays out and freezes. Cassini went right through it and tasted salt. In the game, this is where you go next.',c:'Credit: NASA/JPL/Space Science Institute. Turned upside down to match the picture before.',a:[550,339,700],x:.5,flip:1}];
const BLOCKS=[0,4,8,16,32];       // the steps of the sharpening, in points on the screen
window.Follow = (back,next,label='Go there') => {
  const N={easy:14,normal:10,hard:7}[X.level], S={ph:'scan',v:0,at:-1,left:N,used:0,reads:[],seen:{},fl:0,t:0,last:null,say:'Tap a square to read its light. Taller blue spikes mean more water. Find where it comes from.',go:null};
  let I=null, cv=null, hud=null, box=null, slot=null;
  X.show('photo','<div class="cap pad"><h2>Webb is looking at Saturn</h2><p class="dim">Pointing the telescope</p></div>');
  Promise.all(STEPS.map(s=>s.i?X.img(s.i):null)).then(q => { if(X.part!==P) return; I=q.map((im,k)=>mips(im&&STEPS[k].flip?turn(im):im)); hud=X.show('photo side',`<canvas></canvas><button class="quit" data-a="b">Leave</button><div class="cap pad"><h2>Webb found something odd</h2><p class="f"></p><p class="credit"></p><input type="range" min="0" max="3" step="0.001" value="0" aria-label="Zoom in on Enceladus" hidden><button class="go" data-a="n" hidden>Enhance</button></div>`,{b:back,n:() => { if(Math.round(S.v)>=3){ X.set('enc',1); next(); } else if(S.go==null) S.go=Math.round(S.v)+1; }}); cv=$('canvas',hud); cv.style.touchAction='none';
    cv.addEventListener('pointerdown',e => { if(S.ph!=='scan'||!box) return; X.wake(); const r=cv.getBoundingClientRect(); tap(Math.floor((e.clientX-r.left-box.x)/box.u),Math.floor((e.clientY-r.top-box.y)/box.u)); });
    const r=$('input',hud); r.addEventListener('input',() => { X.wake(); S.go=null; S.v=+r.value; }); r.addEventListener('change',() => { S.go=Math.round(S.v); }); }).catch(()=>{ if(X.part===P) X.show('sheet pad shade','<h2>No signal</h2><p>The picture did not load. Check the connection and try again.</p><button class="go" data-a="b">Back</button>',{b:back}); });
  /* smaller and smaller copies, so a far view does not flicker */
  function mips(im){ if(!im) return null; const l=[im]; let c=im; while(c.width>90){ const d=document.createElement('canvas'); d.width=Math.round(c.width/2); d.height=Math.round(c.height/2); const g=d.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(c,0,0,d.width,d.height); l.push(d); c=d; } return l; }
  /* the jets picture has the edge of the moon on top. Turned over, it meets the bottom edge in the picture before */
  function turn(im){ const d=document.createElement('canvas'); d.width=im.width; d.height=im.height; const g=d.getContext('2d'); g.translate(d.width,d.height); g.rotate(Math.PI); g.drawImage(im,0,0); return d; }
  const shrink=(l,s) => l[clamp(Math.floor(Math.log2(1/Math.max(1e-6,s))),0,l.length-1)];
  /* one reading */
  function tap(x,y){ if(x<0||y<0||x>=COLS||y>=ROWS||!MAP[y][x]) return; const w=water(x,y), d=Math.max(Math.abs(x-MX),Math.abs(y-MY)), p=S.last; S.used++; S.left--; for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) S.seen[(x+i)+','+(y+j)]=S.t; S.last={x,y,w,t:S.t}; S.reads.push(S.last); X.tone(220+660*w,.25,'sine',.09); X.buzz(12);
    if(d<=1){ S.ph='flood'; S.fl=0; X.chime(); X.buzz(40); const n=S.used<=Math.ceil(N*.6)?3:S.used<=N?2:1; X.best('encs',n); S.stars=n; S.say='You found it in '+S.used+(S.used===1?' reading':' readings')+'. '+X.stars(n); return; }
    S.say=w<.12?'Almost no water here.':d<=3&&w>.6?'Very strong. The source is right beside this.':!p||p.w<.12?'Water! Now find where it gets stronger.':w>p.w+.03?'Stronger. You are getting closer.':w<p.w-.03?'Weaker. Try another way.':'About the same as before.';
    if(S.left<=0){ S.left=4; S.say+=' You get 4 more readings.'; } }
  /* ---------- where a picture rests, as the place and size of a shared point ---------- */
  const rest=(k,w,H) => { if(k===0) return {s:box.u,x:box.x-slot.x,y:box.y}; const im=I[k][0], s=STEPS[k], b=k===2?Math.min(w*1.16/im.width,H*1.02/im.height):Math.min(Math.max(w/im.width,H*.62/im.height),H/im.height); return {s:b,x:w/2-(k===2?.55:w<H*1.4?s.x:.5)*im.width*b,y:H/2-.5*im.height*b}; };
  const spot=(q,a) => ({x:q.x+a[0]*q.s,y:q.y+a[1]*q.s,r:a[2]*q.s});
  function squares(g,q,all){ for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++){ const c=MAP[y][x]; if(!c) continue; const X0=Math.floor(q.x+x*q.s), Y0=Math.floor(q.y+y*q.s), W=Math.floor(q.x+(x+1)*q.s)-X0, H=Math.floor(q.y+(y+1)*q.s)-Y0, on=all?1:S.ph==='scan'?S.seen[x+','+y]!=null:S.seen[x+','+y]!=null||Math.hypot(x-MX,y-MY)<S.fl*11; if(on) g.fillStyle='#'+c; else { const v=14+((x*37+y*71+x*y*13)%11)+Math.sin(S.t*2.2+x*1.7+y*2.3)*3; g.fillStyle=`rgb(${v|0},${v|0},${v*1.15|0})`; } g.fillRect(X0,Y0,W,H); if(!on){ g.strokeStyle='rgba(255,255,255,.05)'; g.lineWidth=1; g.strokeRect(X0+.5,Y0+.5,W-1,H-1); } } }
  /* a picture, whole or in blocks of n points. The blocks keep their place on the shared point */
  const tiny=document.createElement('canvas');
  function put(g,k,q,n,a,w,h,P0){ if(STEPS[k]&&STEPS[k].flip&&S.v<2.84){ /* the lit moon stays visible until it has faded */ g.save(); g.globalCompositeOperation='lighten'; put2(g,k,q,n,a,w,h,P0); g.restore(); } else put2(g,k,q,n,a,w,h,P0); }
  function put2(g,k,q,n,a,w,h,P0){ g.globalAlpha=a; if(k===0){ squares(g,q,true); g.globalAlpha=1; return; } const l=I[k], im=l[0]; if(!n){ const c=shrink(l,q.s*1.4); g.imageSmoothingEnabled=true; g.imageSmoothingQuality='high'; g.drawImage(c,q.x,q.y,im.width*q.s,im.height*q.s); g.globalAlpha=1; return; }
    const ox=((P0.x-n/2)%n+n)%n-n, oy=((P0.y-n/2)%n+n)%n-n, cw=Math.ceil((w-ox)/n), ch=Math.ceil((h-oy)/n); if(tiny.width!==cw||tiny.height!==ch){ tiny.width=cw; tiny.height=ch; } const t=tiny.getContext('2d'); t.globalAlpha=1; t.clearRect(0,0,cw,ch); t.imageSmoothingEnabled=true; t.imageSmoothingQuality='high'; t.drawImage(shrink(l,q.s/n),(q.x-ox)/n,(q.y-oy)/n,im.width*q.s/n,im.height*q.s/n); g.imageSmoothingEnabled=false; g.drawImage(tiny,ox,oy,cw*n,ch*n); g.imageSmoothingEnabled=true; g.globalAlpha=1; }
  function zoom(g,w,h,H){ const i=Math.min(2,Math.floor(S.v)), f=clamp(S.v-i,0,1), A=STEPS[i], B=STEPS[i+1], a0=spot(rest(i,w,H),A.b), b1=spot(rest(i+1,w,H),B.a), e=sst(.04,.96,f), pt={x:lerp(a0.x,b1.x,e),y:lerp(a0.y,b1.y,e),r:Math.exp(lerp(Math.log(a0.r),Math.log(b1.r),e))};
    const from=(o) => { const s=pt.r/o[2]; return {s,x:pt.x-o[0]*s,y:pt.y-o[1]*s}; }, d=Math.abs(f-.5), lv=d<.07?4:d<.13?3:d<.19?2:d<.25?1:0, n=BLOCKS[lv];
    if(f<.84){ put(g,i,from(A.b),i?n:0,1,w,h,pt); if(f>.56){ g.fillStyle='rgba(0,0,0,'+sst(.56,.84,f)+')'; g.fillRect(0,0,w,h); } } if(f>.455) put(g,i+1,from(B.a),n,sst(.455,.545,f),w,h,pt);
    if(lv!==S.lv){ if(S.lv!=null&&f>0&&f<1) X.tone(f>.5?1250-lv*170:500+(4-lv)*60,.05,'square',.035); S.lv=lv; }
    if(i===0&&f<.4){ g.globalAlpha=1-sst(.25,.4,f); g.strokeStyle='#ff3b30'; g.lineWidth=2.5; g.strokeRect(pt.x-pt.r-1.5,pt.y-pt.r-1.5,pt.r*2+3,pt.r*2+3); g.globalAlpha=1; }
    /* four corners close in on the next target */
    if(f>.02&&f<.8){ const al=sst(.02,.12,f)*(1-sst(.62,.8,f)), z=Math.max(26,Math.min(pt.r*1.12+lerp(60,0,sst(0,.4,f)),Math.min(w,H)*.46)), l=z*.3; g.globalAlpha=al; g.strokeStyle='#5dff8a'; g.lineWidth=2.5; for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ g.beginPath(); g.moveTo(pt.x+x*z,pt.y+y*(z-l)); g.lineTo(pt.x+x*z,pt.y+y*z); g.lineTo(pt.x+x*(z-l),pt.y+y*z); g.stroke(); } g.globalAlpha=1; } }
  /* the rainbow of the last square, with water's own pattern behind it */
  function rainbow(g,x,y,w,h){ const L=S.last, k=L?clamp((S.t-L.t)/.45,0,1):0, f=getComputedStyle(document.body).fontFamily; g.fillStyle='rgba(20,26,44,.9)'; g.beginPath(); g.rect(x,y,w,h); g.fill(); const base=y+h-10, top=h-34; g.lineWidth=5; g.strokeStyle='rgba(255,210,61,.2)'; for(const [a,b] of LINES){ g.beginPath(); g.moveTo(x+a*w,base); g.lineTo(x+a*w,base-b*top); g.stroke(); }
    g.beginPath(); for(let i=0;i<=w;i+=1.5){ const u=i/w; let v=0; if(L) for(const [a,b] of LINES) v+=b*L.w*Math.exp(-Math.pow((u-a)/.009,2)); const s=L?L.x*3.1+L.y*7.7:0; v=v*k+.035*Math.sin(u*190+s+S.t*3)+.03*Math.sin(u*317+s*2-S.t*4); g.lineTo(x+i,base-Math.max(0,v+.05)*top); } g.strokeStyle='#5fc4ff'; g.lineWidth=2.5; g.stroke();
    g.font='700 15px '+f; g.textAlign='left'; g.fillStyle='rgba(255,217,138,.9)'; g.fillText('Gold: water’s pattern',x+8,y+18); g.textAlign='right'; g.fillStyle='#5fc4ff'; g.fillText(L?'Water here: '+Math.round(L.w*100*k)+'%':'No reading yet',x+w-8,y+18); }
  const P={name:'follow',S,tap,water,get box(){ return box; },
    step(dt){ if(!I) return; S.t+=dt; if(S.ph==='flood'){ S.fl+=dt; if(S.fl>2.4){ S.ph='zoom'; $('input',hud).hidden=$('.go',hud).hidden=false; } } if(S.ph!=='zoom') return; if(S.go!=null){ const d=S.go-S.v; S.v+=Math.sign(d)*Math.min(Math.abs(d),dt/1.9); if(Math.abs(S.go-S.v)<1e-4){ S.v=S.go; S.go=null; X.clunk(); } $('input',hud).value=S.v; } },
    text(){ const i=clamp(Math.round(S.v),0,3), k=S.ph==='zoom'?i:-1, h=$('h2',hud), f=$('.f',hud), c=$('.credit',hud); if(k<0){ const s=S.ph==='scan'?S.say+' '+S.left+' left.':S.say; if(f.textContent!==s) f.textContent=s; const cr=S.ph==='scan'?'':STEPS[0].c; if(c.textContent!==cr) c.textContent=cr; return; } if(k===S.at) return; S.at=k; const s=STEPS[k]; h.textContent=s.t; f.textContent=s.f; c.textContent=s.c; $('.go',hud).textContent=k<3?'Enhance':label; },
    draw(){ if(!I) return; let [g,w,h]=X.cv(cv); const tall=w<h, W=w, O=tall?0:w*.42; w-=O; const H=tall?h*.64:h, top=tall?Math.min(60,h*.08):8, u=tall?Math.min(w/(COLS+.6),h*.49/ROWS):Math.min(w/(COLS+.6),(h-16)/ROWS); slot={x:O}; box={u,x:O+(w-u*COLS)/2,y:top}; this.text(); hud.classList.toggle('scan',S.ph==='scan'); g.globalAlpha=1; g.fillStyle='#000'; g.fillRect(0,0,W,h); g.save(); g.translate(O,0); g.beginPath(); g.rect(0,0,w,h); g.clip();
      if(S.ph==='zoom') zoom(g,w,h,H); else { const q={s:u,x:box.x-O,y:box.y}; squares(g,q,false); g.lineWidth=2; for(const r of S.reads){ const last=r===S.last; g.strokeStyle=last?'#fff':'rgba(255,255,255,.4)'; g.strokeRect(q.x+r.x*u+1,q.y+r.y*u+1,u-2,u-2); } if(S.ph==='flood'){ const z=u*(1+3*(1-sst(0,.5,S.fl))); g.strokeStyle='#ff3b30'; g.lineWidth=2.5; g.strokeRect(q.x+(MX+.5)*u-z/2-1.5,q.y+(MY+.5)*u-z/2-1.5,z+3,z+3); } }
      g.restore(); if(S.ph==='scan') tall?rainbow(g,16,top+u*ROWS+12,w-32,Math.min(118,h*.14)):rainbow(g,16,16,O-32,Math.min(130,h*.34)); } };
  return P;
};
})();
