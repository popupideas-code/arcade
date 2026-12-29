/* Shared by the three minigames: canvas, input, sound, noise, small helpers. */
'use strict';
const TAU=Math.PI*2, clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sst=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const $=s=>document.querySelector(s), INK='#fbe9d0', TEAL='#35e0c9', GOLD='#ffd23d', CORAL='#ff4f6d', GREEN='#5dff8a', AMBER='#ff9a3c', FONT="'Big Shoulders Display','Arial Narrow',Impact,sans-serif";
const cv=$('#cv'), ctx=cv.getContext('2d');
let W=390, H=760, DPR=2, SAT=0, SAB=0, clock=0;
const rngOf=s=>()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const pick=(r,a)=>a[Math.floor(r()*a.length)], shuffle=(r,a)=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function txt(s,x,y,size,col,al,wt,a){ ctx.globalAlpha=a==null?1:a; ctx.font=(wt||700)+' '+size+'px '+FONT; ctx.textAlign=al||'left'; ctx.lineJoin='round'; ctx.strokeStyle='rgba(8,4,14,.75)'; ctx.lineWidth=Math.max(2.5,size*.16); ctx.strokeText(s,x,y); ctx.fillStyle=col||INK; ctx.fillText(s,x,y); ctx.globalAlpha=1; }
function rr(c,x,y,w,h,r){ c.beginPath(); c.roundRect(x,y,w,h,r); }
/* ---- tileable value noise for the pictures drawn in script ---- */
const NZ=(()=>{ const n=256, a=new Float32Array(n*n), r=rngOf(77); for(let i=0;i<a.length;i++) a[i]=r(); return a; })();
function vn(x,y){ const xi=Math.floor(x), yi=Math.floor(y); let u=x-xi, v=y-yi; u=u*u*(3-2*u); v=v*v*(3-2*v); const x0=xi&255, x1=(xi+1)&255, y0=(yi&255)<<8, y1=((yi+1)&255)<<8; const a=NZ[y0+x0], b=NZ[y0+x1], c=NZ[y1+x0], d=NZ[y1+x1]; return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
function fbm(x,y,o){ let s=0, a=.5; for(let i=0;i<o;i++){ s+=a*vn(x,y); x=x*2.03+17.1; y=y*2.03+9.7; a*=.5; } return s; }
/* nearest cells: [distance to the closest point, gap to the second, id] */
const VO=[0,0,0]; function voro(x,y){ const xi=Math.floor(x), yi=Math.floor(y); let a=9, b=9, id=0; for(let j=-1;j<2;j++) for(let i=-1;i<2;i++){ const k=((yi+j)&255)*256+((xi+i)&255), dx=xi+i+NZ[k]-x, dy=yi+j+NZ[(k+7919)&65535]-y, d=dx*dx+dy*dy; if(d<a){ b=a; a=d; id=NZ[(k+31337)&65535]; } else if(d<b) b=d; } VO[0]=Math.sqrt(a); VO[1]=Math.sqrt(b)-VO[0]; VO[2]=id; return VO; }
/* ---- sound: everything is made on the spot ---- */
let AC=null, master=null, nbuf=null; const store={get(k,d){ try{ const v=localStorage.getItem('xfmini_'+k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },set(k,v){ try{ localStorage.setItem('xfmini_'+k,JSON.stringify(v)); }catch(e){} }};
let soundOn=store.get('sound',true);
function wakeAudio(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=soundOn?.8:0; const c=AC.createDynamicsCompressor(); master.connect(c); c.connect(AC.destination); nbuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate); const d=nbuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; }catch(e){ AC=null; } } if(AC&&AC.state!=='running') AC.resume().catch(()=>{}); }
function setSound(v){ soundOn=v; store.set('sound',v); if(master) master.gain.value=v?.8:0; }
function tone(f,d,type,v,to,at){ if(!AC) return; const t=AC.currentTime+(at||0), o=AC.createOscillator(), g=AC.createGain(); o.type=type||'sine'; o.frequency.setValueAtTime(f,t); if(to) o.frequency.exponentialRampToValueAtTime(to,t+d); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v||.1,t+.006); g.gain.exponentialRampToValueAtTime(.0004,t+d); o.connect(g); g.connect(master); o.start(t); o.stop(t+d+.03); }
function hiss(d,f,q,v,to,at){ if(!AC) return; const t=AC.currentTime+(at||0), s=AC.createBufferSource(), b=AC.createBiquadFilter(), g=AC.createGain(); s.buffer=nbuf; b.type='bandpass'; b.frequency.setValueAtTime(f,t); if(to) b.frequency.exponentialRampToValueAtTime(to,t+d); b.Q.value=q||1; g.gain.setValueAtTime(v||.1,t); g.gain.exponentialRampToValueAtTime(.0004,t+d); s.connect(b); b.connect(g); g.connect(master); s.start(t,Math.random()); s.stop(t+d+.03); }
const thunk=v=>{ tone(150,.13,'sine',.3*(v||1),60); hiss(.05,1900,1.2,.14*(v||1)); }, chime=(n,at)=>[523,659,784,1047,1319].slice(0,n||3).forEach((f,i)=>tone(f,.5,'triangle',.09,0,(at||0)+i*.09));
const buzz=ms=>{ try{ navigator.vibrate&&navigator.vibrate(ms); }catch(e){} };
