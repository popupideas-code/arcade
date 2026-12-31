/* The samples catalog: everything you have brought home, one page for each place, as 3D models that turn slowly.
   Tap one for its page. index.html creates it (see "CT=") and hands over the lists of finds. Models: stones.js and samples.js.
   To add a sample: put it in the list of its world, and a model with the same id in samples.js. MORE holds the extra facts. */
window.SLCat = K => {
'use strict';
const T = window.THREE, {G, act} = K, F = () => K.career().finds || {}, TIER = ['', 'Common', 'Rare', 'Very rare'], TCOL = ['', 'rgba(251,233,208,.8)', '#7fd4ff', '#ffd23d'];
/* two or three more facts for the page of a sample */
const MORE = {
  soil:[['Grain size','Most grains are about as fine as a human hair is wide.'],['Smell','Moonwalkers said fresh dust smelled like spent gunpowder.']],
  rake:[['Why a rake','Small stones land here from far away. One pull shows what a whole region is made of.'],['Size','The real rake kept stones bigger than about 1 cm.']],
  core:[['The real one','The long Apollo 15 core has 42 separate layers.'],['What it tells us','Each layer is dust thrown here by an impact, with the oldest usually at the bottom.']],
  ledge:[['Age','About 3.3 billion years.'],['Made of','Dark minerals, mostly pyroxene, with some grains of green olivine.']],
  lava:[['What made the bubbles','Probably carbon monoxide gas escaping from the lava.'],['On Earth','Fresh rock from volcanoes often looks much the same.']],
  breccia:[['Name','Breccia is an Italian word for broken stones.'],['How it formed','The heat of an impact welded the pieces together.']],
  white:[['Real name','Anorthosite. It is nearly all one pale mineral called feldspar.'],['Famous one','The Genesis Rock from Apollo 15 is more than 4 billion years old.']],
  glass:[['How it formed','Fire fountains threw drops of lava high above the Moon. They froze into beads before they landed.'],['Surprise','In 2008, scientists found traces of water inside beads like these.']],
  iron:[['The real one','It is about as big as a basketball.'],['Why it has dents','Air melted hollows into it as it fell.']],
  hema:[['Size','Most are smaller than a pea.'],['On Earth','Similar round stones formed in Utah, where water carried iron through sandstone.']],
  opal:[['How pure','The soil under the wheel was about 90% silica.'],['Why it matters','On Earth, hot springs that leave silica behind are full of microbes.']],
  sulf:[['Why it was a surprise','Pure sulfur usually forms near volcanoes or hot springs. Nobody expected it there.']],
  gyps:[['The real one','The vein is about as wide as a thumb.'],['On Earth','Gypsum is what plaster and drywall are made of.']],
  oliv:[['As a gem','Clear green olivine is the gemstone peridot.'],['What it tells us','Water slowly turns olivine into other minerals.']],
  ice:[['How they knew','Bright lumps in the trench shrank and vanished within four days, as only ice would.'],['Why it matters','Ice can become drinking water, air and rocket fuel.']],
  clay:[['What it needs','Clay forms when rock sits in water for a long time.'],['The lake','Its water was probably mild enough to drink.']],
  carb:[['On Earth','Limestone and seashells are carbonates.'],['Why it matters','Carbonates lock up carbon dioxide. They may hold some of the thick air Mars once had.']],
  orgn:[['The biggest','In 2025, Curiosity’s team reported chains with up to 12 carbon atoms.'],['Good to know','Organic means built around carbon. It does not mean alive.']],
  brin:[['The trick','Some salts found on Mars keep water liquid down to about -70 °C.'],['Found by','Phoenix and Curiosity both measured those salts.']],
  leop:[['The rock','It is called Cheyava Falls. Perseverance drilled a core from it.'],['The spots','Dark rims rich in iron and phosphorus around pale centers.'],['What is next','Only labs on Earth could settle what made them.']],
  mats:[['On Earth','They are called stromatolites. Some still grow in Shark Bay, Australia.']],
  dust:[['How it forms','Tiny impacts grind the surface down, grain by grain, for billions of years.']],
  rubble:[['What holds it together','Weak gravity and a little stickiness between the grains.']],
  void:[['How it looks','The holes are what is left where rock or ice has gone.']],
  cglass:[['How it forms','An impact melts rock in a flash. It cools too fast for crystals to grow.']],
  ciron:[['On Earth','People used iron from meteorites before they could make their own. Tutankhamun had a dagger made of it.']],
  cice:[['Why it lasts','A cover of dust keeps the ice from turning into gas.']],
  salt:[['On Earth','This salt is used to make glass and soap.']],
  ben:['The real sample','The OSIRIS-REx mission brought 121.6 grams of Bennu to Earth in 2023.'],
  t_haze:[['Up close','The haze grains are thought to be clumps of thousands of tinier balls.']],
  t_dune:[['How big','The real dunes are up to about 100 meters high and circle Titan’s equator.']],
  t_pebb:[['Size','The ones by the probe were a few centimeters across.']],
  t_rain:[['How slow','A big drop falls at about 1.6 meters a second. On Earth it would be about six times faster.']],
  t_miss:[['The molecules','On top is hydrogen. Below it is acetylene, a gas that welders burn on Earth.']],
  t_cyan:[['The model','Each blue ball is the nitrogen end of one molecule. Together they close into a hollow bubble.']]
};
const CK = {glass:'cglass', iron:'ciron', ice:'cice'};
/* the pages. Each entry: id, name, n how many you have, tier, f fact, i more facts, tag, how to get it */
function pages() {
  const f = F(), hs = K.career().hs || {}, met = K.met(), P = [];
  P.push({k:'moon', n:'Moon', c:'#e9e2d2', L:K.moon.map(q => ({id:q.id, n:q.n, got:hs[q.id] || 0, t:q.id === 'glass' ? 3 : /core|lava|white/.test(q.id) ? 2 : 1, f:q.d ? q.d() : 'Apollo 15 brought beads like these home from this same area.', i:MORE[q.id], how:q.id === 'glass' ? 'Hadley Rille on Foot: something green hides inside a long crack' : 'Hadley Rille on Foot: collect it and carry it to the ship'}))});
  if (K.open('rover') || K.mars.some(q => f[q.id])) P.push({k:'mars', n:'Mars', c:'#ff9c5a', L:[...K.mars.filter(q => q.id !== 'bugs' || met || f.bugs).map(q => ({id:q.id, n:q.n, got:f[q.id] || 0, t:q.scope || q.v > 7 ? 3 : q.v >= 5 ? 2 : 1, tag:q.tag, f:q.f, i:MORE[q.id], how:q.scope ? 'Look at science cores through the microscope' : (q.c === 'sci' ? 'A science core. ' : 'Drill for it. ') + 'From the air: ' + K.clue[q.clue].toLowerCase()})), ...K.laser.map(q => ({id:q.id, n:q.n, got:f[q.id] || 0, t:q.tier, tag:'Real', f:q.f, i:q.i, how:'Hidden inside a rock. Uncover it with the rover’s laser'}))]});
  if (K.cores) for (const w of ['phobos', 'vesta', 'ceres']) { const C = (K.career().cores || {})[w] || {}; if (K.open(w) || Object.keys(C).length) { let a = P.find(p => p.k === 'rocks'); if (!a) P.push(a = {k:'rocks', n:'Asteroids', c:'#ffd23d', L:[]}); for (const k in K.cores[w]) a.L.push({id:'c_' + w + '_' + k, n:k === 'vein' ? {phobos:'Dark vein', vesta:'Green olivine', ceres:'Carbon-rich vein'}[w] : K.coreN(w, k), sub:K.name(w), got:C[k] ? 1 : 0, one:1, t:k === 'vein' ? 3 : k === 'dust' || k === 'rubble' ? 1 : 2, f:K.cores[w][k], i:MORE[CK[k] || k], how:k === 'vein' ? 'Drill the gold layer on ' + K.name(w) + ' and keep it whole' : 'Drill this layer cleanly on ' + K.name(w)}); } }
  if (K.open('bennu') || K.bennu.some(q => f[q.id])) P.push({k:'bennu', n:'Bennu', c:'#9aa2b8', L:K.bennu.map(q => ({id:q.id, n:q.n, got:f[q.id] || 0, t:/star|sugr|base/.test(q.id) ? 3 : /amin|phos/.test(q.id) ? 2 : 1, tag:q.tag, f:q.f, i:[MORE.ben], how:'Bring home more rock from Bennu'}))});
  if (K.open('titan') || K.titan.some(q => f[q.id])) P.push({k:'titan', n:'Titan', c:'#ffb25a', L:K.titan.filter(q => q.tag !== 'Fiction' || met || f[q.id]).map(q => ({id:q.id, n:q.n, got:f[q.id] || 0, t:q.tag === 'Fiction' ? 3 : q.tag === 'Possible' ? 2 : 1, tag:q.tag, f:q.f, i:MORE[q.id], how:'Out there somewhere on Titan'}))});
  return P;
}
const seen = () => { const c = K.career(); return c.cv = c.cv || {}; };
function count() { let a = 0, b = 0, nw = 0; const s = seen(); for (const p of pages()) for (const q of p.L) { b++; if (q.got) { a++; if (!s[q.id]) nw++; } } return {a, b, nw}; }

/* ---- drawing: one hidden canvas draws every model on the page, and each card copies its own piece ---- */
let R = null, scene, cam, dark, MD = null, live = [], raf = 0, last = 0, tm = 0, spinY = {}, dead = 0, shown = null;
function gl() {
  if (R || dead > 5) return !!R; try { if (!MD) { const S = window.SLStones(); MD = {S, Q:window.SLSamples(S)}; } R = new T.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true}); R.setPixelRatio(1); R.setClearColor(0, 0); const mine = R; R.domElement.addEventListener('webglcontextlost', () => { if (R === mine) { R = null; stop(); again(); } }); scene = new T.Scene(); cam = new T.PerspectiveCamera(27, 1, .1, 20); cam.position.set(0, 0, 4.9); dark = new T.MeshBasicMaterial({color:0x2b1d3f}); } catch (e) { dead++; R = null; again(); } return !!R;
}
/* the phone took the graphics away: draw the open page again with new ones */
function again() { setTimeout(() => { if (G.mode === 'cat' && !R && shown && !document.hidden) wire(shown); else if (G.mode === 'cat' && !R) again(); }, 1200); }
const YAW = {x_mud:2.2, x_flo:1, x_rub:.5};
function build(v) { const g = MD.Q.model(v.id); if (!g) { v.bad = 1; return; } v.g = new T.Group(); v.g.add(g); v.g.rotation.x = v.tip = .46; v.s = g; g.rotation.y = v.y0 = spinY[v.id] == null ? YAW[v.id] || .4 : spinY[v.id]; }
function drop(v) { if (v.g) v.g.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); v.g = null; }
function stop() { cancelAnimationFrame(raf); raf = 0; live.forEach(drop); live = []; }
function free() { stop(); if (R) { R.renderLists.dispose(); R.setSize(1, 1, false); } }   // the renderer stays: a phone allows only a few, and would take the game's own picture away
function paint(v, dt) {
  const n = v.cv.width; if (!n) return; if (R.domElement.width < n || R.domElement.height < n) R.setSize(Math.max(n, R.domElement.width), Math.max(n, R.domElement.height), false); const H = R.domElement.height;
  if (v.got) { if (!v.hold) { v.vy = (v.vy == null ? .5 : v.vy) + (.5 - (v.vy == null ? .5 : v.vy)) * Math.min(1, dt * 1.2); v.s.rotation.y += v.vy * dt; v.g.rotation.x += (.46 - v.g.rotation.x) * Math.min(1, dt * .8); } spinY[v.id] = v.s.rotation.y; MD.S.tick(v.g, tm); }
  R.setViewport(0, H - n, n, n); R.setScissor(0, H - n, n, n); R.setScissorTest(true); R.clear(); scene.overrideMaterial = v.got ? null : dark; scene.add(v.g); R.render(scene, cam); scene.remove(v.g); const x = v.cv.getContext('2d'); x.clearRect(0, 0, n, n); x.drawImage(R.domElement, 0, 0, n, n, 0, 0, n, n); v.done = 1;
}
function loop(t) {
  raf = 0; if (!live.length || !live[0].cv.isConnected) { stop(); if (G.mode !== 'cat') free(); return; } raf = requestAnimationFrame(loop); const big = live.length === 1, gap = t - last; if (gap < (big ? 12 : 30)) return; const dt = Math.min(.1, gap / 1000); last = t; tm += dt;
  const nw = live.find(v => !v.g && !v.bad && near(v)); if (nw) { build(nw); if (nw.g) paint(nw, 0); }   // one new model each time, so the page stays smooth
  for (const v of live) if (v.g && v !== nw && (v.got || !v.done) && near(v)) paint(v, K.calm() ? 0 : dt);
}
const near = v => { const b = v.cv.getBoundingClientRect(); return b.bottom > -40 && b.top < innerHeight + 40; };
function wire(L) { shown = L; stop(); if (!gl()) return; const d = Math.min(devicePixelRatio || 1, 2); live = [...document.querySelectorAll('canvas[data-smp]')].map(cv => { const q = L.find(o => o.id === cv.dataset.smp), n = Math.round(Math.min(cv.clientWidth, cv.clientHeight) * d); cv.width = cv.height = n; return {cv, id:q.id, got:q.got}; }); if (live.length) { last = 0; raf = requestAnimationFrame(loop); } }
addEventListener('resize', () => { if (G.mode === 'cat' && live.length) setTimeout(() => { if (G.mode === 'cat') for (const v of live) { const n = Math.round(Math.min(v.cv.clientWidth, v.cv.clientHeight) * Math.min(devicePixelRatio || 1, 2)); if (n && n !== v.cv.width) { v.cv.width = v.cv.height = n; if (v.g) paint(v, 0); } } }, 200); });

/* ---- screens ---- */
const css = document.createElement('style'); css.textContent = `
.cgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(102px,1fr));gap:10px}
.csmp{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 6px 10px;border:2px solid var(--line);border-radius:12px;background:rgba(18,9,31,.55);color:var(--ink);font:700 17px/1.1 var(--font);text-align:center;cursor:pointer;min-width:0}
.csmp canvas{position:relative;inset:auto;height:auto;pointer-events:none;width:100%;aspect-ratio:1;display:block}.csmp small{font-size:15px;font-weight:500;color:var(--dim)}.csmp.off{border-style:dashed;color:var(--dim)}
.csmp i{position:absolute;right:7px;top:7px;font-style:normal;font-size:14px;font-weight:800;color:#12091f;background:#ffd23d;border-radius:6px;padding:2px 6px}
.cbig{display:flex;flex-direction:column;gap:12px}.cbig>canvas{position:relative;inset:auto;height:auto;width:min(100%,46vh);aspect-ratio:1;margin:0 auto;display:block;touch-action:none;cursor:grab}
.cinfo{display:flex;flex-direction:column;gap:10px;min-width:0}.cinfo dl{margin:0;display:flex;flex-direction:column;gap:8px}.cinfo dt{font-weight:700;font-size:16px;color:var(--dim)}.cinfo dd{margin:0;font-size:18px}
.ctabs{overflow-x:auto;flex:none}.ctabs button{white-space:nowrap;padding-inline:10px}.ctabs small{display:block;font-size:15px;font-weight:500;margin-top:3px}
@media(orientation:landscape) and (max-height:560px){.cbig{flex-direction:row;align-items:flex-start}.cbig>canvas{width:min(44%,72vh);flex:none;margin:0;position:sticky;top:0}.cinfo{flex:1}}`; document.head.append(css);
let tab = 'moon', from = 'select', keep = 0;
const page = () => { const P = pages(); return P.find(p => p.k === tab) || P[0]; };
function open(t, back) { if (t) tab = t; if (back) from = back; keep = 0; list(); }
function list() {
  G.mode = 'cat'; const P = pages(), p = P.find(q => q.k === tab) || P[0], s = seen(), n = p.L.filter(q => q.got).length, all = n === p.L.length; tab = p.k;
  K.screen(`<div class="screen" id="catscr"><div class="row"><button class="btn small" data-act="catback">Back</button><h2 class="grow">Samples</h2></div>
    <div class="tabs ctabs">${P.map(q => `<button class="${q.k === tab ? 'on' : ''}" data-act="cattab" data-v="${q.k}">${q.n}<small>${q.L.filter(o => o.got).length} of ${q.L.length}</small></button>`).join('')}</div>
    ${all ? `<p class="gold"><b>${p.n} set complete.</b> You found them all.</p>` : ''}
    <div class="cgrid">${p.L.map(q => `<button class="csmp ${q.got ? '' : 'off'}" data-act="catone" data-id="${q.id}" ${q.got ? `style="border-color:${TCOL[q.t]}"` : ''}><canvas data-smp="${q.id}" aria-hidden="true"></canvas>${q.got ? q.n : 'Not found'}<small>${q.sub ? q.sub : q.got > 1 ? q.got + ' found' : TIER[q.t]}</small>${q.got && !s[q.id] ? '<i>New</i>' : ''}</button>`).join('')}</div></div>`);
  const el = document.querySelector('#catscr'); if (el) el.scrollTop = keep; wire(p.L);
}
function one(id) {
  const el = document.querySelector('#catscr'); if (el) keep = el.scrollTop; const p = page(), i = p.L.findIndex(q => q.id === id), q = p.L[i]; if (!q) return; const m = p.L.length, pv = p.L[(i + m - 1) % m], nx = p.L[(i + 1) % m]; if (q.got && !seen()[id]) { seen()[id] = 1; K.save(); }
  const tc = q.tag === 'Real' ? '#5dff8a' : q.tag === 'Fiction' ? '#c9a0ff' : '#ffd23d';
  K.screen(`<div class="screen"><div class="row"><button class="btn small" data-act="catlist">All samples</button><div class="grow"></div><button class="btn small" data-act="catone" data-id="${pv.id}" aria-label="Previous sample">‹</button><button class="btn small" data-act="catone" data-id="${nx.id}" aria-label="Next sample">›</button></div>
    <div class="cbig"><canvas data-smp="${id}" aria-label="${q.got ? q.n + ', drag to turn it' : 'Not found yet'}"></canvas><div class="cinfo"><h2 style="color:${q.got ? TCOL[q.t] : 'var(--dim)'}">${q.got ? q.n : 'Not found yet'}</h2>
    <div class="row" style="flex-wrap:wrap"><span class="chip" style="color:${TCOL[q.t]}">${TIER[q.t]}</span>${q.got && q.tag ? `<span class="chip" style="color:${tc}">${q.tag}</span>` : ''}<span class="chip">${q.sub || p.n}</span>${q.got && !q.one ? `<span class="chip">${q.got} found</span>` : ''}</div>
    ${q.got ? `<p>${q.f}</p>${q.i ? `<dl>${q.i.map(o => `<div><dt>${o[0]}</dt><dd>${o[1]}</dd></div>`).join('')}</dl>` : ''}` : `<p>${q.how}.</p>`}</div></div></div>`);
  wire(p.L); const v = live[0]; if (!v || !q.got) return; v.cv.style.touchAction = 'none'; let a = null;
  v.cv.addEventListener('pointerdown', e => { a = {x:e.clientX, y:e.clientY, t:e.timeStamp}; v.hold = 1; v.vy = 0; v.cv.setPointerCapture(e.pointerId); });
  v.cv.addEventListener('pointermove', e => { if (!a || !v.g) return; const dx = (e.clientX - a.x) * .011, dy = (e.clientY - a.y) * .009, dt = Math.max(.008, (e.timeStamp - a.t) / 1000); v.s.rotation.y += dx; v.g.rotation.x = Math.max(-1.3, Math.min(1.5, v.g.rotation.x + dy)); v.vy = Math.max(-7, Math.min(7, dx / dt)); a = {x:e.clientX, y:e.clientY, t:e.timeStamp}; });
  for (const k of ['pointerup', 'pointercancel']) v.cv.addEventListener(k, () => { a = null; v.hold = 0; });
}
function handle(a, d) { if (a === 'cat') open(d.v, d.from); else if (a === 'cattab') { tab = d.v; keep = 0; list(); } else if (a === 'catone') one(d.id); else if (a === 'catlist') list(); else if (a === 'catback') { free(); K.back(from); } }
return {open, handle, count, pages, free, get live() { return live; }};
};
