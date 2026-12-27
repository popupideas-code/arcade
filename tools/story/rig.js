const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg'};
exports.open=async({root=path.join(__dirname,'../..'),w=440,h=956,s=3,ins={t:62,b:34,l:0,r:0},hide=false,gl=s,only=null}={})=>{
  const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); let f=u.startsWith('/brand/')?root+'/ios'+u:root+'/soft-landing'+(u==='/'?'/index.html':u);
    if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}
    let b=fs.readFileSync(f); if(f.endsWith('index.html')){ b=b.toString().replace('h/2*1.06,1)','h/2*2.2,1)').replace('window.devicePixelRatio||1, 2.5','window.devicePixelRatio||1, 9').replace("Math.min(window.devicePixelRatio||1,2)*(GL.res||1)",String(gl)); }
    if(f.endsWith('index.html')) b=b.replace('requestAnimationFrame(t=>{last=t;','window.__e=s=>eval(s);requestAnimationFrame(t=>{last=t;');
    if(f.endsWith('climb.js')) b=b.toString().replace('function letGo()','window.__c=s=>eval(s);\nfunction letGo()');
    r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream'); r.end(b); }).listen(0);
  const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const cx=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:s,hasTouch:true,isMobile:true}); const p=await cx.newPage();
  p.on('pageerror',e=>console.log('ERR',e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/404/.test(m.text())) console.log('con',m.text().slice(0,200)); });
  await p.addInitScript(({ins,hide,only})=>{ if(only) window.SL_ONLY=only;
    let sd=12345; Math.random=()=>{ sd=(sd+0x6D2B79F5)|0; let t=Math.imul(sd^sd>>>15,1|sd); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=1000,q=[]; performance.now=()=>now; window.requestAnimationFrame=f=>{q.push(f);return q.length;};
    window.__tick=(n,dt=1000/60)=>{ for(let i=0;i<n;i++){ now+=dt; const a=q; q=[]; a.forEach(f=>f(now)); } };
    window.__fast=(n,dt,cb)=>{ const r=__e('GL').renderer, o=r&&r.render; if(r) r.render=()=>{}; for(let i=0;i<n;i++){ if(cb&&cb(i)===true) break; __tick(1,dt); } if(r) r.render=o; };
    window.SL_INSETS=ins; window.SL_OPEN=true; const no=()=>{};
    window.SLNative={music:no,testSound:no,gameCenter:no,open:no,engine:no}; window.SL_BRAND={name:'ExoFall',logo:'brand/logo.webp',version:'1.0'};
    Object.defineProperty(navigator,'vibrate',{value:()=>true}); 
    localStorage.setItem('softlanding.v1',JSON.stringify({cfg:{gfx:'high',sound:'off',look:'real',budget:'off'},v6:1,v7:1,seen:true,seenMine:true,seenAscent:true}));
  },{ins,hide,only});
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(1200); await p.evaluate(()=>__tick(5));
  p.e=c=>p.evaluate(c=>__e(c),c);
  p.start=async(id,seed='ECHO7')=>{ await p.e(`G.world=WBY['${id}']; G.seed='${seed}'; G.sel={}; launch(); __tick(1);0`); await p.waitForTimeout(800); };
  p.shot=async f=>{ await p.evaluate(()=>__tick(1)); await p.screenshot({path:f,type:f.endsWith('png')?'png':'jpeg',...(f.endsWith('png')?{}:{quality:85})}); };
  p.done=async()=>{ await br.close(); srv.close(); }; return p; };
