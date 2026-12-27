/* The second career (app only). It opens once the player has seen the ending, and nothing here may show before that: every way in goes through met().
   index.html loads this file first and hands it the shared helpers as K (see "const SC" there).
   Saved in career.c2: on = flying it now, stars = its own stars per mission, signs = lanterns recorded, said = radio lines already shown.
   Bridge.swift joins c2 between devices, so a new field here needs a line there. */
window.SLSecond = K => {
'use strict';
const {THREE, G, GL, ctx, cfg, clamp, TAU, mulberry, hashStr, txt, tone, buzz} = K;
const $ = s => document.querySelector(s), car = () => K.career(), run = () => K.run();
/* ---------- what there is to find ----------
   Lanterns are made up. The "real" line under each one is true. Order is the order of their notes in the song. n = petals, a and b = colours */
const SIGNS = {
  moon:     {name:'Dust lantern',  n:3, a:'#ff4fb8', b:'#8ff3ff', real:'In 2019 a cotton seed sprouted inside a Chinese lander on the far side of the Moon. It was the first plant known to sprout there.'},
  europa:   {name:'Ice lantern',   n:5, a:'#5a8dff', b:'#d8fbff', real:'On Earth, whole communities live around hot vents on the dark sea floor. The sea floor of Europa may have vents too.'},
  titan:    {name:'Rain lantern',  n:3, a:'#ff7a3c', b:'#ffe08a', real:'Titan’s air holds vinyl cyanide. In liquid methane, that molecule might form something like the wall of a living cell.'},
  mars:     {name:'Wind lantern',  n:4, a:'#ff5a5a', b:'#ffd0a0', real:'The Curiosity rover measured faint traces of methane that rise in summer and fall in winter. Nobody is sure why.'},
  phobos:   {name:'Drift lantern', n:6, a:'#b48cff', b:'#fff0d8', real:'Rocks hitting Mars throw dust into space, and some of it lands on Phobos. A scoop of this moon may hold pieces of Mars.'},
  vesta:    {name:'Iron lantern',  n:4, a:'#ffae3c', b:'#fff2c0', real:'Vesta has dark patches rich in carbon and water-bearing minerals. Other asteroids brought them when they crashed here.'},
  ceres:    {name:'Salt lantern',  n:5, a:'#8f7dff', b:'#ffffff', real:'The Dawn spacecraft found organic material on Ceres, near a crater called Ernutet. Organic means built on carbon, not alive.'},
  jezero:   {name:'Delta lantern', n:3, a:'#ff6f9c', b:'#9dffcf', real:'In 2024 the Perseverance rover drilled a rock with leopard spots here. Microbes could make spots like that. So could plain chemistry.'},
  enceladus:{name:'Steam lantern', n:6, a:'#35c8ff', b:'#e8ffff', real:'Cassini found salt, hydrogen and phosphorus in the spray from this moon. Life as we know it needs phosphorus.'},
  mercury:  {name:'Shade lantern', n:4, a:'#ff9a5c', b:'#cfe8ff', real:'Some craters at the poles of Mercury never see the Sun. They hold water ice, on the planet closest to it.'},
  venus:    {name:'Cloud lantern', n:5, a:'#ffc83c', b:'#ffffe0', real:'About 50 kilometers up, the air of Venus is as warm as a summer day on Earth. Some scientists wonder if anything could live in those clouds.'},
  earth:    {name:'Sea lantern',   n:7, a:'#2fe0b0', b:'#c8fff0', real:'Three out of four animals seen in the open water off California can make their own light.'}
};
const IDS = Object.keys(SIGNS), PAY = 15;
/* the ship's chime is the first seven notes (see chime() in index.html), the worlds add the other five */
const HZ = [392, 523.3, 659.3, 784], SONG = [2, 3, 1, 0, 1, 2, 3, 2, 1, 0, 2, 1];
const call = id => { const i = IDS.indexOf(id); return [0, 1, 2, 3].map(k => SONG[(i + k) % 12]); };
/* Radio lines are shown as text. Once clips named voice/s_two_<key>.mp3 exist, set CLIPS to true and they are spoken as well.
   There is no fallback to the phone's own voice: it would not sound like mission control. */
const CLIPS = false;
const RADIO = {
  go:'We played the four notes back against every old recording we have. Twelve of them answer. You were there each time.',
  moon:'Your first landing site was never quiet. We just did not know how to listen.',
  europa:'Same ice, same cracks. This time, follow the notes and not the pad lights.',
  titan:'You are a long way from the lake. It seems word gets around.',
  mars:'The wind covers most of it. Get close, then hold still.',
  phobos:'Hardly any gravity, so waiting costs you nothing. Take your time and listen.',
  vesta:'It has been humming on this rock since long before there were ears.',
  ceres:'Remember the salt? Something here seems to like it.',
  jezero:'Drive out, park, and be very quiet.',
  enceladus:'It is in the crack, about halfway down to Echo. Mind the jets while you listen.',
  mercury:'Strong signal, which makes no sense this close to the Sun. Go and see.',
  venus:'The hull is still on a clock down there. Listen fast.',
  earth:'One of them is here. I think it has been here the whole time.',
  heard:'Four notes, loud and clear. Now bring the recording home.',
  half:'That is six of twelve. Put them in order and it starts to sound like a tune.',
  all:'That is all twelve. Your ship has been humming the first half since the day you launched.'
};
const met = () => !!K.native && !!(car().finds || {}).t_lamp;          // the player has seen the ending
const two = () => met() && !!car().c2 && !!car().c2.on && !G.chal && !G.tutorial && !G.story;   // the story keeps the player's own difficulty
const has = id => !!((car().c2 || {}).signs || {})[id], count = () => IDS.filter(has).length;
const starsOf = id => two() && id !== 'jet' ? (car().c2.stars[id] || 0) : ((car().stars || {})[id] || 0);   // the fly-around is the same in both careers
const total = () => K.worlds.reduce((t, w) => { const n = starsOf(w.id); return t + (n & 1) + (n >> 1 & 1) + (n >> 2 & 1); }, 0);
const fix = () => { const c = car().c2; if (c) { c.stars = c.stars || {}; c.signs = c.signs || {}; c.said = c.said || {}; } };
/* ---------- radio ---------- */
let box = null, boxT = 0, boxM = '';
function radio(k, max) {
  const c = car().c2; if (!c || cfg.voice === 'off' || (c.said[k] || 0) >= (max || 1)) return;
  c.said[k] = (c.said[k] || 0) + 1; K.save();
  if (!box) { box = document.createElement('div'); box.id = 'radio'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
  box.innerHTML = '<small>Mission control</small>' + RADIO[k]; box.className = G.mode === 'select' || G.mode === 'results' || G.mode === 'signs' ? 'on low' : G.mode === 'rover' ? 'on drv' : 'on'; boxM = G.mode; boxT = 3 + RADIO[k].length * .065;
  tone(1700, .05, 'square', .04); if (CLIPS) K.talk('s_two_' + k, 1);
}
const hush = () => { boxT = 0; if (box) box.classList.remove('on'); };
/* ---------- a lantern in a mission ---------- */
const note = (c, v, d) => { tone(HZ[c], d || 1.1, 'sine', .11 * (v || 1)); tone(HZ[c] * 2, (d || 1.1) * .8, 'sine', .025 * (v || 1)); tone(HZ[c] * 1.5, d || 1.1, 'triangle', .018 * (v || 1)); };
const STEP = .8, LEAD = .35;   // seconds between its notes, and before the first
/* called once for each new flight or drive */
function arm(r) {
  const id = r.world.id; if (!two() || !SIGNS[id] || !GL.on) return; fix();
  const rg = mulberry(hashStr(r.seed + '|lantern|' + id)), s = {id, old: has(id), p: 0, n: 0, g: 0, t: 0, ph: rg() * TAU, call: call(id), done: false}, hard = K.dif() === 'hard';
  if (r.mode === 'rover') {
    const L = K.rover().L, ok = (x, z, t) => L.slope(x, z) < (t < 300 ? 9 : 16) && L.parts(x, z)[0] < .5 && !L.sites.some(q => Math.hypot(q.x - x, q.z - z) < 13) && !L.near(x, z).some(q => q.s > .6 && Math.hypot(q.x - x, q.z - z) < 5) && !L.slab.concat(L.crk, L.kick).some(q => Math.hypot(q.x - x, q.z - z) < 12);
    for (let t = 0; t < 600; t++) { const a = rg() * TAU, d = 75 + rg() * 60, x = Math.sin(a) * d, z = Math.cos(a) * d; s.x = x; s.z = z; if (ok(x, z, t)) break; }
    s.y = L.at(s.x, s.z) + 2.3; s.R = 11; s.max = .5;
  } else if (r.pb) {
    const m = r.pb.T.main, i = Math.round(m.n * .52); s.x = m.c[i]; s.y = m.fy + i; s.R = hard ? 20 : 24; s.max = 6;
  } else {
    const T = r.T, mn = r.world.kind === 'mine', gap = p => p.kind === 'catch' ? 95 : mn ? 32 : 48, far = x => r.pads.every(p => Math.abs(K.dxw(p.x, x, T.W)) > gap(p));
    for (let t = 0; t < 200; t++) { const d = mn ? 70 + rg() * 80 : 140 + rg() * 150; s.x = K.wrapX(T.W / 2 + (rg() < .5 ? -d : d), T.W); if (far(s.x)) break; }
    let top = -1e9; for (let d = -24; d <= 24; d += 4) top = Math.max(top, K.ground(T, K.wrapX(s.x + d, T.W))); s.y = top + (mn ? 24 + rg() * 8 : 46 + rg() * 20); s.R = mn ? 20 : hard ? 22 : 26; s.max = mn ? 5 : 9;
  }
  if (!s.old && r.fuel && r.mode !== 'rover') { r.fuel *= 1.25; r.fuelMax *= 1.25; }   // the detour costs fuel, so the ship carries more until the lantern is recorded
  r.sg = s;
}
/* how far the player is and how fast: [distance, speed], or null when nobody can listen */
function where(r, s) {
  if (G.mode === 'rover') { const v = K.rover(); if (!v || v.st !== 'go' || v.help) return null; const d = v.drone; if (v.mode === 'drone') return [Math.hypot(d.x - s.x, d.z - s.z), Math.hypot(d.vx, d.vz) * .3]; return v.mode === 'drive' ? [Math.hypot(v.x - s.x, v.z - s.z), Math.abs(v.v)] : null; }
  if (G.mode !== 'fly' || r.mode !== 'fly' || r.state !== 'fly') return null; const L = r.L;
  return [Math.hypot(r.pb ? s.x - L.x : K.dxw(s.x, L.x, r.T.W), s.y - L.y), Math.hypot(L.vx, L.vy)];
}
function tick(dt) {
  if (boxT > 0 && !G.paused && (boxT -= dt) <= 0) hush();
  if (boxT > 0 && G.mode !== boxM) hush();
  const r = run(), s = r && r.sg;
  if (!s || G.paused) return; s.g = Math.max(0, s.g - dt * 1.3); s.wh = null; const w = where(r, s); if (!w) return;
  s.t += dt; s.wh = w; if (s.old) { if (w[0] < s.R && !s.hi) { s.hi = 1; s.g = 1; note(s.call[0], .7); } return; }
  if (s.t > 7) radio(s.id, 2); if (s.done) return;
  const near = w[0] < s.R, slow = w[1] < s.max; s.st = !near ? 0 : slow ? 2 : 1;
  s.p = s.st === 2 ? s.p + dt : Math.max(0, s.p - dt * .4); const n = Math.min(4, Math.max(0, Math.floor((s.p - LEAD) / STEP) + 1));
  if (n > s.n) { s.g = 1; note(s.call[n - 1]); buzz(18); } s.n = n;
  if (n === 4) { s.done = true; setTimeout(() => { if (run() === r) { s.g = 1.6; s.call.forEach(c => note(c, .5, 2)); buzz(60); radio('heard', 3); } }, 900); }
}
/* ---------- drawing it ---------- */
const VS = 'uniform float t,ph,g; varying vec2 q; void main(){ q=vec2(uv.x*2.-1.,uv.y); float v=q.y, w=sin(3.1416*pow(v,.7))*.36+.02, o=.95+.16*sin(t*.9+ph)-.25*g, b=sin(v*4.6-t*2.1+ph)*.13*v; vec3 p=vec3(q.x*w,0.,0.); p.y=v*cos(o)+b*sin(o)+q.x*q.x*w*.5; p.z=v*sin(o)-b*cos(o)-v*v*.12; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }';
const FS = 'uniform float t,ph,g; uniform vec3 a,b; varying vec2 q; void main(){ float u=abs(q.x), v=q.y, rim=smoothstep(.7,1.,u), mid=exp(-u*u*90.), side=pow(abs(sin(u*5.-v*13.)),16.)*(1.-u)*.8, run=exp(-pow((v-fract(t*.35+ph))*7.,2.))*.5+g*(.5+.5*sin(v*9.-t*9.)); vec3 c=a*(.55+.5*v)+b*(rim*1.1+mid*.8+side*.7)+mix(a,vec3(1.),.5)*run*(.35+mid+side); float al=.34+rim*.5+mid*.45+side*.35+run*.25; gl_FragColor=vec4(c,clamp(al,0.,.95)*smoothstep(0.,.05,v)); }';
function build(s) {
  const D = SIGNS[s.id], g = new THREE.Group(), ge = new THREE.PlaneGeometry(1, 1, 8, 16), low = cfg.gfx === 'low', col = h => new THREE.Color(h);
  s.U = []; for (let i = 0; i < D.n; i++) {
    const U = {t: {value: 0}, ph: {value: i * 1.7 % TAU}, g: {value: 0}, a: {value: col(D.a)}, b: {value: col(D.b)}}, p = new THREE.Mesh(ge, new THREE.ShaderMaterial({uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide}));
    p.rotation.y = i / D.n * TAU; p.frustumCulled = false; g.add(p); s.U.push(U);
  }
  s.halo = K.glow(D.a, .2, 2.6); s.core = K.glow('#ffffff', .9, .3); s.halo.renderOrder = -1; g.add(s.halo, s.core);
  s.mote = []; for (let i = 0; i < (low ? 5 : 11); i++) { const m = K.glow(D.b, .8, .09); m.userData.k = i; g.add(m); s.mote.push(m); }
  s.m = g; s.grp = GL.grp; GL.grp.add(g);
}
/* runs before every 3D frame */
function pose() {
  const r = run(), s = r && r.sg; if (!s || !GL.grp || !(r.mode === 'rover' ? GL.rvO : r.T)) return; if (s.grp !== GL.grp) build(s);
  const t = K.clock() + s.ph, rover = r.mode === 'rover', k = rover ? 1.8 : 12 * Math.max(1, Math.min(2, 22 / (13.6 * K.cam.s)));
  s.m.position.set(rover || r.pb ? s.x : r.L.x + K.dxw(s.x, r.L.x, r.T.W), s.y + Math.sin(t * .7) * k * .12, rover ? s.z : r.pb ? -7 : -15);
  s.m.rotation.y = t * .22; s.m.scale.setScalar(k * (1 + .08 * s.g)); for (const U of s.U) { U.t.value = t; U.g.value = Math.min(1, s.g); }
  s.halo.material.opacity = .13 + .04 * Math.sin(t * 1.3) + .22 * Math.min(1, s.g); s.halo.scale.setScalar(2.6 + s.g); s.core.scale.setScalar(.24 + .16 * s.g);
  for (const m of s.mote) { const i = m.userData.k, a = t * (.25 + .05 * (i % 4)) + i * 2.4, d = .55 + .5 * ((i * .37) % 1); m.position.set(Math.cos(a) * d, .2 + Math.sin(t * .5 + i) * .55, Math.sin(a) * d); m.material.opacity = .45 + .4 * Math.sin(t * 2 + i); }
}
/* marker, distance and the four notes, drawn over the 3D view */
function hud() {
  const r = run(), s = r && r.sg; if (!s || s.old || !s.wh || !s.m || G.mode === 'results' || cfg.hud === 'off') return;
  const W = K.W, H = K.H, SA = K.SA, D = SIGNS[s.id], P = s.m.position, rover = G.mode === 'rover', v = GL.v.copy(P).applyMatrix4(GL.camera.matrixWorldInverse), side = v.x < 0, behind = v.z > 0, q = K.proj(P.x, P.y, P.z);
  if (rover && (K.rover().big)) return;
  if (s.done) { txt('Recording aboard', W / 2, rover ? H * .36 : SA.t + 60, 17, D.a, 'center', .95); return; }
  const on = !behind && q.x > 40 && q.x < W - 40 && q.y > SA.t + 60 && q.y < H - 40, d = K.len(Math.round(s.wh[0]));
  if (!on && !s.st) {
    const left = behind || q.x < 40 || q.x > W - 40 ? side : q.x < W / 2, x = left ? SA.l + 22 : W - SA.r - 22, y = rover ? H * .46 : clamp(behind ? H * .4 : q.y, SA.t + 246, Math.max(SA.t + 246, H - SA.b - 290));
    ctx.fillStyle = D.a; ctx.beginPath(); ctx.moveTo(x + (left ? -10 : 10), y); ctx.lineTo(x + (left ? 8 : -8), y - 11); ctx.lineTo(x + (left ? 8 : -8), y + 11); ctx.closePath(); ctx.fill();
    txt('Signal  ' + d, x + (left ? 16 : -16), y + 5, 16, D.a, left ? 'left' : 'right', 1, 700); return;
  }
  const y = on ? q.y - (rover ? 40 : 30 + 11 * K.cam.s) : H * .34, x = on ? clamp(q.x, 80, W - 80) : W / 2;
  if (!s.st) { txt('Signal  ' + d, x, y, 16, D.a, 'center', .95); return; }
  if (s.st === 1) txt(rover ? 'Stop to listen' : 'Slow down to listen', x, y - 14, 17, '#ffd23d', 'center');
  else txt('Hold still', x, y - 14, 17, '#5dff8a', 'center');
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - 27 + i * 18, y, 6, 0, TAU); ctx.fillStyle = i < s.n ? D.b : 'rgba(13,7,34,.6)'; ctx.strokeStyle = D.a; ctx.lineWidth = 2; ctx.fill(); ctx.stroke(); }
}
/* ---------- after a mission ---------- */
function bank(r, res, mask) {
  if (!two()) return; fix(); const c = car().c2, s = r.sg; c.stars[r.world.id] = (c.stars[r.world.id] || 0) | mask;
  if (!s || s.old || !s.done) return; if (!res.ok) { res.lost = s.id; return; }
  c.signs[s.id] = 1; res.sign = s.id; if (cfg.budget === 'on') car().budget = Math.round((car().budget + PAY) * 10) / 10;
  const n = count(); if (n === 6) setTimeout(() => radio('half'), 1500); if (n === 12) setTimeout(() => radio('all'), 1500);
}
const icon = (id, px, on) => { const D = SIGNS[id]; return `<svg viewBox="-32 -32 64 64" width="${px}" height="${px}" style="flex:none" aria-hidden="true">${petals(D, on)}</svg>`; };
const petals = (D, on) => Array.from({length: D.n}, (_, i) => `<path transform="rotate(${i / D.n * 360})" d="M0 -3 C-11 -12 -8 -25 0 -29 C8 -25 11 -12 0 -3 Z M0 -4 V-24" fill="${on ? D.a : 'none'}" fill-opacity=".45" stroke="${on ? D.b : 'rgba(251,233,208,.3)'}" stroke-width="1.6"/>`).join('') + `<circle r="${on ? 4 : 2}" fill="${on ? '#fff' : 'rgba(251,233,208,.35)'}"/>`;
function resHTML(w, res) {
  if (res.lost) return `<p class="sub">You had the recording of the ${SIGNS[res.lost].name.toLowerCase()}, but it was lost with the mission.</p>`;
  if (res.sign) { const D = SIGNS[res.sign], n = count(); return `<div class="row">${icon(res.sign, 72, true)}<span class="grow"><b style="font-size:21px;color:${D.a}">${D.name} recorded</b><br><span class="sub">${n} of 12 signs of life.${cfg.budget === 'on' ? ' <b class="gold">+' + K.money(PAY) + '</b>' : ''}</span></span></div><p class="fact"><b>Real life</b>${D.real}</p>${n === 6 ? '<p class="good"><b>New exhaust trail in the hangar</b></p>' : ''}${n === 12 ? '<p class="good"><b>New hull paint in the hangar</b></p>' : ''}<button class="btn ${n === 12 ? 'primary big' : ''}" data-act="signs">${n === 12 ? 'Play the whole song' : 'Listen to the song so far'}</button>`; }
  return w.id === 'tshore' && res.ok && !res.story && met() && !car().c2 ? '<button class="btn primary big" data-act="two">There is more to find</button>' : '';
}
/* ---------- screens ---------- */
function intro() {
  G.mode = 'signs'; const hard = cfg.difficulty === 'hard', to = cfg.difficulty === 'easy' ? 'Realistic' : 'Hard';
  K.screen(`<div class="screen"><div class="row"><button class="btn small" data-act="back">Worlds</button></div><div style="text-align:center">${icon('moon', 120, true)}</div><h2>Second career</h2>
    <p style="font-size:21px">The lake answered your ship’s chime. So we played those notes back against every old recording we have, and twelve of them answer too.</p>
    <p style="font-size:21px">Something was there each time you landed. Go back and find it.</p>
    <div class="stack" style="gap:6px;font-size:19px"><div><b class="gold">Signs of life.</b> Twelve places hide a lantern. Follow the signal, get close and hold still for four notes. Then finish the mission to bring the recording home.</div>
      <div><b class="gold">Harder flying.</b> ${hard ? 'You already fly on Hard, so that stays.' : 'Everything is one step harder than your setting, so you will fly on ' + to + '.'} Landings, mining and the rover always have two twists.</div>
      <div><b class="gold">New stars.</b> You start again at zero stars, with every mission open. You keep your ship, budget and finds.</div></div>
    <button class="btn primary big" data-act="twogo" style="flex:none">Start second career</button><p class="sub">Your first career stays as it is. You can switch between them on the Worlds screen.</p></div>`);
}
function selHTML() {
  if (!met()) return ''; const c = car().c2, line = '#ff4fb8';
  if (!c) return `<button class="up" style="flex:none;border-color:${line}" data-act="two"><span><b>Something answered</b><small>A second career is open</small></span><span class="px" style="color:${line}">New</span></button>`;
  return `<div class="seg" style="flex:none"><button class="${c.on ? '' : 'on'}" data-act="twoset" data-v="0">First career</button><button class="${c.on ? 'on' : ''}" data-act="twoset" data-v="1">Second career</button></div>` + (c.on ? row() : '');
}
const row = () => `<button class="up" style="flex:none;border-color:#ff4fb8" data-act="signs"><span><b>Signs of life</b><small>${count() === 12 ? 'You have the whole song' : 'Find the lanterns and finish their song'}</small></span><span class="px">${count()} of 12</span></button>`;
const tag = id => !two() || !SIGNS[id] ? '' : `<span style="color:${SIGNS[id].a};font-weight:700">${has(id) ? 'Lantern recorded' : 'Signal here'}</span>`;
function loadHTML(w) {
  if (!two()) return ''; const D = SIGNS[w.id]; if (!D) return '';
  if (has(w.id)) return `<div class="row">${icon(w.id, 46, true)}<span class="sub" style="font-size:16px">${D.name} recorded. It still lives here.</span></div>`;
  return `<div class="row">${icon(w.id, 46, false)}<span style="font-size:16px"><b style="color:${D.a}">A signal comes from here.</b> <span class="sub" style="font-size:16px">${w.kind === 'rover' ? 'Follow it, park beside the lantern, and wait for four notes. The drone can listen too. Then get back to the lander.' : 'Fly to the lantern, slow down, and stay close for four notes. Then ' + (w.kind === 'probe' ? 'bring Echo home' : w.kind === 'mine' ? 'finish the drilling and lift off' : 'land safely') + ' to keep the recording. Extra fuel is aboard for the detour.'}</span></span></div>`;
}
function signs() {
  G.mode = 'signs'; const n = count(), R = 118, at = i => { const a = i / 12 * TAU - Math.PI / 2; return [Math.cos(a) * R, Math.sin(a) * R]; };
  const link = IDS.map((id, i) => { const j = (i + 1) % 12, p = at(i), q = at(j); return has(id) && has(IDS[j]) ? `<path d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}" stroke="${SIGNS[id].b}" stroke-opacity=".5" stroke-width="1.4"/>` : ''; }).join('');
  K.screen(`<div class="screen"><div class="row"><button class="btn small" data-act="back">Worlds</button><div class="grow"></div><span class="chip">${n} of 12</span></div><h2>Signs of life</h2>
    <svg viewBox="-160 -160 320 320" style="width:min(100%,380px);align-self:center;flex:none" role="img" aria-label="${n} of 12 lanterns recorded">${link}${IDS.map((id, i) => { const p = at(i); return `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(.92)"><g class="lant" id="lant${i}">${petals(SIGNS[id], has(id))}</g></g>`; }).join('')}
      <text text-anchor="middle" y="-2" style="font:900 30px var(--font)" fill="#fbe9d0">${n === 12 ? 'The song' : n + ' of 12'}</text><text text-anchor="middle" y="22" style="font:500 17px var(--font)" fill="rgba(251,233,208,.62)">${n === 12 ? 'complete' : 'notes found'}</text></svg>
    <button class="btn primary" data-act="song" style="flex:none" ${n ? '' : 'disabled'}>${n === 12 ? 'Play the song' : 'Play the notes you have'}</button>
    ${n === 12 ? '<p style="font-size:20px">The first seven notes are your ship’s chime. The rest was always out there, one note to a world, waiting for somebody to come back and listen.</p>' : '<p class="sub">Each lantern adds one note. Six earn an exhaust trail, and all twelve earn a hull paint.</p>'}
    <div class="stack">${IDS.map(id => { const D = SIGNS[id], w = K.world(id), on = has(id); return `<div class="crow ${on ? '' : 'off'}">${icon(id, 44, on)}<span><b style="color:${on ? D.a : 'inherit'}">${on ? D.name : 'Unknown signal'}</b><small>${w.name}${on ? '. ' + D.real : ''}</small></span></div>`; }).join('')}</div>
    ${n ? '<p class="sub" style="font-size:14px">The lanterns are made up. The facts beside them are real.</p>' : ''}</div>`);
}
let playing = 0;
function song() {
  const me = ++playing; IDS.forEach((id, i) => setTimeout(() => { const e = $('#lant' + i); if (me !== playing || !e || G.mode !== 'signs') return; if (!has(id)) return; note(SONG[i], 1, i === 6 || i === 11 ? 2.2 : 1.2); e.classList.remove('sing'); void e.getBoundingClientRect(); e.classList.add('sing'); }, 150 + i * 430));
}
function act(a, d) {
  if (!met()) return; const c = car();
  if (a === 'two') intro(); else if (a === 'signs') { if (run()) K.leave(); fix(); if (c.c2) signs(); } else if (a === 'song') song();
  else if (a === 'twogo') { c.c2 = c.c2 || {}; c.c2.on = 1; fix(); K.save(); K.chime(); K.select(); radio('go'); }
  else if (a === 'twoset' && c.c2) { c.c2.on = +d.v; fix(); K.save(); hush(); K.select(); }
}
fix();
/* the end of the story leads here */
const storyHTML = () => met() && !car().c2 ? '<button class="btn primary big" data-act="two" style="flex:none">There is more to find</button>' : '';
return {met, two, storyHTML, arm, tick, pose, hud, bank, resHTML, selHTML, loadHTML, tag, row, starsOf, total, act, count, fix, SIGNS, IDS, SONG, call,
  waits: id => two() && !!SIGNS[id] && !has(id), harder: d => two() ? (d === 'easy' ? 'realistic' : 'hard') : d,
  look: k => k === 'trail' ? (met() && count() >= 6) : (met() && count() >= 12)};
};
