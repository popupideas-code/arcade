/* Sound and music for Catch an Asteroid. Space carries no sound, so everything here is what reaches the crew inside the ship:
   fans, the hull humming when thrusters burn, pebbles on metal, breathing. index.html loads this before haul.js, which drives it.
   The music is four layers that loop together (music/haul-*.mp3, made by tools/haul/music.py); haul.js decides how loud each one is. */
window.SLHaulSound = K => {
'use strict';
const A=()=>{ const a=K.audio(); return a&&a.noise?a:null; }, LOOP=16*4*60/108, PRE=.5;
let N=null;
/* the steady sounds: made once for each audio context */
function nodes(a){
  if(N&&N.AC===a.AC) return N; const {AC,out,noise}=a, bus=AC.createGain(); bus.gain.value=0; bus.connect(out); N={AC,bus,br:0,pk:0};
  const loop=(type,f,Q,v)=>{ const n=AC.createBufferSource(), b=AC.createBiquadFilter(), g=AC.createGain(); n.buffer=noise; n.loop=true; b.type=type; b.frequency.value=f; b.Q.value=Q; g.gain.value=v; n.connect(b); b.connect(g); g.connect(bus); n.start(0,Math.random()); return g; }, hum=(f,v)=>{ const o=AC.createOscillator(), g=AC.createGain(); o.frequency.value=f; g.gain.value=v; o.connect(g); g.connect(bus); o.start(); return g; };
  loop('lowpass',150,.5,.07); loop('bandpass',430,.7,.030); hum(60,.014); hum(120,.012); hum(240,.005);   // air plant and fans
  N.rum=loop('lowpass',170,.8,0); N.rum2=loop('bandpass',270,.9,0); return N;
}
/* a burst of filtered noise */
function puff(a,to,at,d,type,f,Q,v,rise,f2){ const {AC,noise}=a, n=AC.createBufferSource(), b=AC.createBiquadFilter(), g=AC.createGain(); n.buffer=noise; n.loop=true; b.type=type; b.Q.value=Q; b.frequency.setValueAtTime(f,at); if(f2) b.frequency.exponentialRampToValueAtTime(f2,at+d); g.gain.setValueAtTime(.0001,at); g.gain.linearRampToValueAtTime(v,at+rise); g.gain.exponentialRampToValueAtTime(.0001,at+d); n.connect(b); b.connect(g); g.connect(to); n.start(at,Math.random()); n.stop(at+d+.02); }
function note(a,to,at,d,f,v,f2,type){ const {AC}=a, o=AC.createOscillator(), g=AC.createGain(); o.type=type||'sine'; o.frequency.setValueAtTime(f,at); if(f2) o.frequency.exponentialRampToValueAtTime(f2,at+d*.6); g.gain.setValueAtTime(.0001,at); g.gain.linearRampToValueAtTime(v,at+.004); g.gain.exponentialRampToValueAtTime(.0001,at+d); o.connect(g); g.connect(to); o.start(at); o.stop(at+d+.02); }
const safe=f=>(...q)=>{ const a=A(); if(!a||!a.on) return; try{ f(a,a.AC.currentTime,...q); }catch(e){} };
/* each step of the mission: burn is how hard the thrusters push, tense (0 to 1) how fast the pilot breathes, loud how close the breathing is */
const cabin=safe((a,t,burn,tense,loud)=>{
  const n=nodes(a), G=n.bus.gain; G.cancelScheduledValues(t); G.setTargetAtTime(1,t,.15); G.setTargetAtTime(0,t+.3,.12);   // fades by itself when the steps stop
  n.rum.gain.setTargetAtTime(burn*.30,t,burn>.05?.035:.09); n.rum2.gain.setTargetAtTime(burn*.20,t,.05); if(burn>.05&&!n.on){ note(a,a.out,t,.16,92,.20,46); puff(a,a.out,t,.07,'lowpass',500,.6,.12,.003); } else if(burn<=.05&&n.on) note(a,a.out,t,.10,70,.10,44); n.on=burn>.05;
  if(t>n.br){ const T=3.9-2.5*tense, v=(.05+.10*tense)*(1+1.6*loud); n.br=t+T; puff(a,a.out,t+.02,T*.36,'bandpass',1150,1.1,v*.75,T*.2,1500); puff(a,a.out,t+T*.46,T*.44,'bandpass',760,1,v,T*.10,430); }
});
/* dust and pebbles against the hull */
const tick=safe((a,t,v)=>{ if(t<N_pk()) return; if(N) N.pk=t+.045; const f=1900+Math.random()*2600; note(a,a.out,t,.05+.05*Math.random(),f,.035*v); note(a,a.out,t,.035,f*2.63,.015*v); puff(a,a.out,t,.03,'highpass',3200,.5,.05*v,.002); }), N_pk=()=>N?N.pk:0;
/* something knocks on the ship. v: how hard */
const hit=safe((a,t,v)=>{ note(a,a.out,t,.55,88,.42*v,32); puff(a,a.out,t,.30,'lowpass',520,.7,.50*v,.003,120); for(const [f,d,k] of [[211,.9,.07],[347,.7,.05],[563,.5,.035]]) note(a,a.out,t,d,f*(.97+.06*Math.random()),k*v); });
/* a soft bump through the cord or the bag */
const thud=safe((a,t,v)=>{ note(a,a.out,t,.3,74,.30*v,38); puff(a,a.out,t,.2,'lowpass',340,.7,.34*v,.004,110); });
/* the bag under strain: fabric that sticks and slips */
let cr=0; const creak=safe((a,t)=>{ if(t<cr) return; cr=t+.38+Math.random()*.2; let q=t, f=170+Math.random()*60; for(let i=0;i<9;i++){ puff(a,a.out,q,.05,'bandpass',f,9,2.4*(.4+.6*Math.sin((i+1)/10*Math.PI)),.004); q+=.016+Math.random()*.028; f*=1.05; } });
/* cloth running through a ring, or a cable through a winch */
const zip=safe((a,t,d,f)=>{ for(let i=0;i<d*28;i++) puff(a,a.out,t+i/28,.03,'bandpass',(f||900)*(1+i/(d*28)*.5),3,.07,.003); note(a,a.out,t,.14,80,.2,45); });

/* ---------- music ---------- */
const BUF={}, LV={space:.62,pulse:.55,drums:.62,ice:.62}; let M=null, want=null;
function load(n,a){ if(BUF[n]) return BUF[n]; const q=BUF[n]={}; fetch('music/haul-'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>a.AC.decodeAudioData(b,x=>{ q.b=x; },()=>{})).catch(()=>{}); return q; }
/* mix: how loud each layer should be, 0 to 1. Null lets everything fade out */
function music(mix,fade){ want=mix?{mix,fade:fade||1.6}:null; }
function end(){ if(M){ for(const k in M.g) try{ M.g[k].n.stop(); }catch(e){} try{ M.out.disconnect(); }catch(e){} M=null; } }
setInterval(()=>{
  const a=A(); if(M&&(!a||a.AC!==M.AC)) M=null; if(!a||a.AC.state!=='running') return; const on=want&&K.cfg.music==='on', t=a.AC.currentTime;
  if(on) for(const k in want.mix) load(k,a);
  if(!M){ if(!on||!Object.keys(want.mix).every(k=>BUF[k].b)) return; M={AC:a.AC,out:a.AC.createGain(),g:{},t0:t+.05,lv:{}}; M.out.connect(a.AC.destination); }
  const mix=on?want.mix:{}; for(const k in mix) if(!M.g[k]&&BUF[k].b){ const n=a.AC.createBufferSource(), g=a.AC.createGain(), at=Math.max(t+.03,M.t0); n.buffer=BUF[k].b; n.loop=true; n.loopStart=PRE; n.loopEnd=PRE+LOOP; g.gain.value=0; n.connect(g); g.connect(M.out); n.start(at,PRE+(at-M.t0)%LOOP); M.g[k]={n,g:g.gain}; }
  let loud=0; for(const k in M.g){ const v=(mix[k]||0)*LV[k]*(K.G.paused?.35:1); if(M.lv[k]!==v){ M.lv[k]=v; M.g[k].g.cancelScheduledValues(t); M.g[k].g.setTargetAtTime(v,t,(on?want.fade:1.2)/3); M.q=t; } loud+=v; } if(!loud&&!on&&t-(M.q||0)>4) end();
},200);
return {cabin,tick,hit,thud,creak,zip,music};
};
