/* Loads everything, shows the list of missions and moves from one part to the next. */
(() => {
'use strict';
const {$} = X, PICS=X.PICS;
/* the list, with the real telescope turning over the real Earth */
function menu(){
  const st=k=>X.get(k)?X.stars(X.get(k)):'', pics=X.get('pics')||[], n=p=>pics.filter(q=>q[0]===p).length;
  const rows=[['hubble','Save Hubble','Fly around it, latch on and push it higher',st('hubble')],['pics','Hubble pictures','Aim, hold still, and take three real pictures',n('h')+'/3'],['webb','Focus Webb','Turn 18 blurry stars into one',st('webb')],['how','Inside Webb','Look into the 3D model and see how it turns',''],['point','Point Webb','Aim at four places. One is spraying',st('point')],['wpics','Webb pictures','See the same places with new eyes',(n('w')+(X.get('pair')?1:0))+'/3']];
  const seg=()=>['easy','normal','hard'].map(l=>`<button data-a="lv" data-l="${l}" class="${X.level===l?'on':''}">${l[0].toUpperCase()+l.slice(1)}</button>`).join('');
  X.show('sheet pad fade',`<h1>Telescopes</h1><div class="list">${rows.map(r=>`<button data-a="${r[0]}">${r[1]}<b>${r[3]}</b><small>${r[2]}</small></button>`).join('')}</div>${X.host?'<button class="quit" data-a="out" style="width:auto">Worlds</button>':`<div class="row seg">${seg()}</div><div class="row seg"><button data-a="mute">${X.get('mute')?'Sound is off':'Sound is on'}</button></div>`}`,
    {out:()=>X.host.leave(),hubble:how,pics:()=>hub(),webb:()=>X.go(Webb(route)),wpics:()=>web(),point:()=>X.go(Point(route)),how:()=>X.go(Turn(home,'All missions')),lv:b=>{ X.level=b.dataset.l; X.set('level',X.level); for(const q of $('.seg').children) q.className=q===b?'on':''; },mute:b=>{ X.mute(!X.get('mute')); b.textContent=X.get('mute')?'Sound is off':'Sound is on'; }});
  const S={t:Math.random()*20}; S3.setAlt(470); S3.hubble.visible=true; S3.ship.visible=S3.webb.visible=false; S3.hubble.quaternion.setFromEuler(new THREE.Euler(.5,.3,1.05)); S3.flex.value=0;
  return {name:'menu',step(dt){ S.t+=dt; S3.stepFx(dt); },draw(){ const a=.35+S.t*.05, tall=X.W<X.H, r=tall?23:19, c=S3.cam; c.fov=S3.fov(); c.position.set(Math.sin(a)*r,4.5,Math.cos(a)*r); c.up.set(0,1,0); if(tall) c.lookAt(0,-6.5,0); else { c.lookAt(0,-1,0); c.updateMatrixWorld(); c.translateX(-6.5); } S3.draw(); }};
}
const home=()=>X.go(menu());
function how(){
  X.show('sheet pad shade',`<h2>Save Hubble</h2><p>Hubble has no engine, and thin air is slowly dragging it down. The docking ring is at the back, away from the open end.</p><div class="how"><b>Stick</b><span>Swing around the telescope</span><b>Closer</b><span>Fly in. Let go and you keep drifting, because nothing slows you in space</span><b>Brake</b><span>Slow down early. Close in, the gas hits Hubble</span><b>↺ ↻</b><span>Turn the ship to match Hubble’s spin</span></div><div class="row"><button data-a="b">Back</button><button class="go" data-a="g">Fly</button></div>`,{b:home,g:()=>X.go(Hubble(route))}); }
/* pictures: the three from Hubble, or the ones from Webb */
/* Webb turning in the dark, behind its own list */
const far=()=>{ const S={t:0}; return {name:'far',step(dt){ S.t+=dt; },draw(){ S3.hubble.visible=S3.ship.visible=S3.globe.visible=S3.air.visible=false; S3.webb.visible=true; const a=.25+.6*Math.sin(S.t*.16), tall=X.W<X.H, r=tall?34:23, c=S3.cam; c.fov=S3.fov(); c.position.set(Math.sin(a)*r,9,Math.cos(a)*r); c.up.set(0,1,0); if(tall) c.lookAt(0,-9.5,0); else { c.lookAt(0,-1.5,0); c.updateMatrixWorld(); c.translateX(-6.5); } S3.draw(); },end(){ S3.webb.visible=false; S3.hubble.visible=S3.globe.visible=S3.air.visible=true; }}; };
function pick(title,text,ids,extra,back){ X.go(extra?far():menu()); const got=X.get('pics')||[]; X.show('sheet pad fade',`<h2>${title}</h2><p>${text}</p><div class="list">${ids.map(i=>`<button data-a="${i}">${PICS[i].n}<b>${got.includes(i)?'✓':''}</b><small>Aim at ${PICS[i].find}</small></button>`).join('')}${extra?`<button data-a="pair">Two telescopes, one place<b>${X.get('pair')?'✓':''}</b><small>The Pillars, seen by Hubble and by Webb</small></button>`:''}</div><div class="row"><button data-a="home">All missions</button>${extra?'<button class="go" data-a="enc">The spraying moon</button>':'<button class="go" data-a="webb">On to Webb</button>'}</div>`,
  Object.assign({home,webb:()=>X.go(Webb(route)),enc:()=>X.go(Follow(web,land)),pair:()=>X.go(Compare(back))},Object.fromEntries(ids.map(i=>[i,()=>X.go(Expose(i,back))])))); }
const hub=()=>pick('Hubble is yours tonight','Pick something to photograph. The telescope drifts a little, so keep the target in the circle while the light collects.',['h-pillars','h-wester','h-sombrero'],false,hub);
const web=()=>{ pick('Webb is in focus','Take a picture, or lay both telescopes over each other. Then look at the odd one.',['w-cliffs','w-deep'],true,web); };
function land(){ const n=X.host?X.host.next:{title:'Next: Enceladus',text:'In the game, this leads to the mission between those cracks. This test stops here.'}; X.go(menu());
  X.show('sheet pad shade',`<h2>${n.title}</h2><p>${n.text}</p><div class="row"><button class="${n.id?'':'go'}" data-a="h">All telescope missions</button>${n.id?`<button class="go" data-a="g">${n.label}</button>`:''}</div>`,{h:home,g:()=>X.host.go()}); }
const route=k=>({menu:home,pics:hub,wpics:()=>X.go(Point(route)),land})[k]();
addEventListener('pointerdown',X.wake,{passive:true});
/* the game calls this before it takes the page away */
window.SL_END=()=>{ if(X.part&&X.part.end) X.part.end(); X.part=null; X.hiss(0); S3.free(); };
const bar=v=>$('#load i').style.setProperty('--v',v+'%'); bar(12);
window.TEST={home,hub,web,land,route,Hubble,Webb,Expose,Compare,Follow,Point};
Promise.all([S3.loadHubble().then(()=>bar(55)),X.img('earth.jpg').then(()=>bar(80)),X.img('clouds.jpg'),X.img('milkyway.jpg')]).then(()=>{ bar(100); $('#load').remove(); home(); requestAnimationFrame(X.loop); S3.loadWebb().catch(()=>{}); }).catch(e=>{ $('#loadt').textContent='Something did not load ('+(e&&e.message||e)+'). '+(X.host?'Go back and try again.':'Reload the page to try again.'); if(X.host){ const b=document.createElement('button'); b.textContent='Back to Worlds'; b.onclick=()=>X.host.leave(); $('#load').append(b); } });
})();
