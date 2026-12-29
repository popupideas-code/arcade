/* Small helpers that every part of the telescope test shares: screens, sound, saved stars and the main loop. */
window.X = (() => {
'use strict';
const TAU = Math.PI*2, clamp = (v,a,b) => v<a?a:v>b?b:v, lerp = (a,b,t) => a+(b-a)*t, sst = (a,b,x) => { x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const ui = document.getElementById('ui'), $ = (s,r=document) => r.querySelector(s);
const X = {TAU, clamp, lerp, sst, $, ui, W:0, H:0, part:null, level:'normal', t:0};
/* one layer on top of the 3D picture. Buttons carry data-a, the key of the function to run */
X.show = (cls, html, acts={}) => { const d=document.createElement('div'); d.className=cls; d.innerHTML=html; ui.replaceChildren(d);
  d.addEventListener('click', e => { const b=e.target.closest('[data-a]'); if(b&&acts[b.dataset.a]){ X.wake(); X.tone(520,.05,'triangle',.05); acts[b.dataset.a](b); } }); return d; };
X.stars = n => '★'.repeat(n)+'☆'.repeat(3-n);
/* inside the game (see telescope.js) stars and pictures go into the player's career, and level and sound come from the game's settings.
   Opened alone, as a test page, everything is saved on this device */
let host=null; try{ if(parent!==window) host=parent.SL_SCOPE||null; }catch(e){}
X.host=host;
let mem={}; if(host){ mem=host.data; mem.mute=host.mute; X.level=host.level; } else try{ mem=JSON.parse(localStorage.getItem('exofall-scope')||'{}'); }catch(e){}
if(host){ host.edges(); try{ if(navigator.audioSession) navigator.audioSession.type='playback'; }catch(e){}
  for(const n of ['error','unhandledrejection']) addEventListener(n,e=>parent.console.error('telescopes: '+(e.message||e.reason||((e.target&&e.target.src)||'')+' did not load')),true); }
X.get = k => mem[k]; X.set = (k,v) => { mem[k]=v; if(host){ host.save({[k]:v}); return; } try{ localStorage.setItem('exofall-scope',JSON.stringify(mem)); }catch(e){} };
X.best = (k,n) => X.set(k,Math.max(mem[k]||0,n));
if(!host&&mem.level) X.level=mem.level;
/* sound, made here and started by the first touch */
let ac=null, out=null, jet=null;
X.wake = () => { if(!ac){ const A=window.AudioContext||window.webkitAudioContext; if(!A) return; try{ ac=new A(); }catch(e){ return; } out=ac.createGain(); out.gain.value=mem.mute?0:.9; out.connect(ac.destination);
    const n=ac.sampleRate*2, b=ac.createBuffer(1,n,ac.sampleRate), d=b.getChannelData(0); let q=0; for(let i=0;i<n;i++){ q=q*.93+(Math.random()*2-1)*.07; d[i]=q*3; }
    const s=ac.createBufferSource(); s.buffer=b; s.loop=true; const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=500; const g=ac.createGain(); g.gain.value=0; s.connect(f); f.connect(g); g.connect(out); s.start(); jet={f,g}; }
  if(ac.state==='suspended') ac.resume(); };
X.mute = m => { X.set('mute',m); if(out) out.gain.value=m?0:.9; };
X.tone = (f,d=.1,type='sine',v=.08,to) => { if(!ac||ac.state!=='running') return; const o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime; o.type=type; o.frequency.setValueAtTime(f,t); if(to) o.frequency.exponentialRampToValueAtTime(to,t+d); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(out); o.start(t); o.stop(t+d+.02); };
X.hiss = (v,f=500) => { if(jet){ jet.g.gain.setTargetAtTime(v,ac.currentTime,.05); jet.f.frequency.setTargetAtTime(f,ac.currentTime,.08); } };
X.clunk = () => { X.tone(150,.22,'square',.07,60); X.tone(420,.09,'triangle',.09,200); X.buzz(35); };
X.chime = () => [523,659,784,1047].forEach((f,i) => setTimeout(() => X.tone(f,.5,'sine',.09),i*110));
X.bad = () => { X.tone(150,.3,'sawtooth',.07,80); X.buzz([40,40,40]); };
X.buzz = p => { if(host){ host.buzz(p); return; } try{ navigator.vibrate&&navigator.vibrate(p); }catch(e){} };
/* a button that counts while it is held */
X.hold = (b,cb) => { const set=v => e => { if(e) e.preventDefault(); X.wake(); b.classList.toggle('on',v); cb(v); };
  b.addEventListener('pointerdown', e => { try{ b.setPointerCapture(e.pointerId); }catch(_){} set(true)(e); }); for(const k of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(k,set(false)); b.addEventListener('contextmenu',e=>e.preventDefault()); };
X.stick = el => { const S={x:0,y:0}, k=$('span',el); let id=null; const mv=e => { if(e.pointerId!==id) return; const r=el.getBoundingClientRect(), R=r.width/2; let x=(e.clientX-r.left-R)/(R*.72), y=(e.clientY-r.top-R)/(R*.72); const m=Math.hypot(x,y); if(m>1){ x/=m; y/=m; } S.x=x; S.y=-y; k.style.transform=`translate(${x*R*.6}px,${y*R*.6}px)`; };
  el.addEventListener('pointerdown', e => { e.preventDefault(); X.wake(); id=e.pointerId; try{ el.setPointerCapture(id); }catch(_){} mv(e); }); el.addEventListener('pointermove',mv);
  for(const n of ['pointerup','pointercancel']) el.addEventListener(n, e => { if(e.pointerId===id){ id=null; S.x=S.y=0; k.style.transform=''; } }); return S; };
X.keys = {}; addEventListener('keydown', e => { X.keys[e.key.toLowerCase()]=true; }); addEventListener('keyup', e => { X.keys[e.key.toLowerCase()]=false; }); addEventListener('blur', () => { X.keys={}; });
/* a 2D canvas that is sharp on any screen */
X.cv = c => { const r=c.getBoundingClientRect(), d=Math.min(devicePixelRatio||1,2.5), w=Math.max(1,Math.round(r.width*d)), h=Math.max(1,Math.round(r.height*d)); if(c.width!==w||c.height!==h){ c.width=w; c.height=h; } const g=c.getContext('2d'); g.setTransform(d,0,0,d,0,0); return [g,r.width,r.height]; };
const imgs={}; X.img = n => imgs[n]||(imgs[n]=new Promise((ok,no) => { const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>{ delete imgs[n]; no(new Error(n)); }; i.src='img/'+n; }));
X.go = p => { if(X.part&&X.part.end) X.part.end(); X.hiss(0); X.part=p; };
let last=0; X.tick = dt => { X.t+=dt; if(X.part&&X.part.step) X.part.step(dt); };
X.loop = now => { requestAnimationFrame(X.loop); const dt=Math.min(.05,(now-last)/1000||0); last=now; X.tick(dt); if(X.part&&X.part.draw) X.part.draw(); };
document.addEventListener('visibilitychange', () => { if(document.hidden){ X.hiss(0); if(ac) ac.suspend(); } else if(ac) ac.resume(); });
return X;
})();
