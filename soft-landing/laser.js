/* What the rover's laser shows inside a rock on Mars. index.html loads this file first and calls SLLaser once,
   and hands it the shared helpers as K (see LZ= there).
   Three things: every kind of rock has its own look, two real Mars discoveries are hidden in each rock,
   and a reading shows the elements, how the zap sounded and how close the nearest hidden thing is.
   Nothing here may hint at life: it is on screen long before the ending. */
window.SLLaser = K => {
'use strict';
const {TAU, FR, FONT, G, ctx, clamp, mulberry, hashStr, txt, txtWrap, proj, tone, buzz, emit, save, rvFace, rvFaceMat, rvMsg} = K;
/* tier 1 common, 2 rare, 3 very rare. i: more facts, for the catalog. b: how much more a core with it inside is worth. r: size. el: elements */
const LFIND = [
  {id:'x_rip', n:'Lake ripples',     tier:1, b:.15, r:.23, col:'#e8b98a', el:['Ca','S'],  f:'Small waves on a shallow lake left ripples like these. Curiosity found some in 2022, turned to stone.',
   i:[['Size','The real ripples sit about 4.5 cm apart.'],['How it formed','Wind pushed small waves over a lake less than 2 meters deep, and the waves shaped the sand below.'],['What it tells us','Ripples like this need open water, so ice did not cover this lake.']]},
  {id:'x_mud', n:'Mud cracks',       tier:1, b:.15, r:.23, col:'#d9a679', el:['Ca','S'],  f:'Curiosity found six-sided mud cracks in 2021. That shape needs mud that got wet and dried out again and again.',
   i:[['How it formed','Mud cracks as it dries. Each time it got wet again the corners softened, until the cracks made hexagons.'],['Why it lasted','Curiosity\u2019s laser found a hard, salty crust along the cracks. It kept them from wearing away for billions of years.']]},
  {id:'x_sph', n:'Strange spheres',  tier:1, b:.15, r:.2,  col:'#aab4c8', el:['Fe','Si'], f:'Perseverance found a rock packed with hundreds of tiny dark spheres in 2025. Some even have pinholes.',
   i:[['Where','On a loose rock called St. Pauls Bay, on the rim of Jezero Crater.'],['Size','Each real sphere is only millimeters wide.'],['Mystery','Older finds like this grew in groundwater. Nobody is sure yet what made these.']]},
  {id:'x_pur', n:'Purple coating',   tier:1, b:.15, r:.22, col:'#c08cff', el:['H','Fe'],  f:'Perseverance sees purple paint-like patches on rocks all over Jezero Crater. Nobody is sure how they formed.',
   i:[['What it is','A thin coat with iron oxide in it, the same family as rust.'],['Laser result','Perseverance\u2019s laser found hydrogen in the coat, a hint that water helped make it.'],['Mystery','It may come from ancient water, or from dust that slowly stuck to the rock.']]},
  {id:'x_wht', n:'Bleached stone',   tier:1, b:.15, r:.17, col:'#f4f0e6', el:['Al','Si'], f:'Perseverance has spotted thousands of these pale stones. On Earth, this clay forms after millions of years of rain.',
   i:[['What it is','Kaolinite, a soft clay full of aluminum.'],['How it formed','Long years of rain can wash other minerals out of a rock and leave this pale clay behind.'],['Mystery','Nobody knows yet where on Mars these stones came from.']]},
  {id:'x_qtz', n:'Quartz crystals',  tier:2, b:.3,  r:.18, col:'#cfeaff', el:['Si','O'],  f:'Perseverance found the first clear case of quartz rock on Mars. Hot water underground probably grew the crystals.',
   i:[['What it is','Silicon and oxygen. A lot of beach sand on Earth is quartz too.'],['How it formed','Hot water left it in the rock. The impact that made Jezero Crater may have supplied the heat.'],['Where','In loose stones that Perseverance passed in Jezero Crater.']]},
  {id:'x_zeb', n:'Zebra stone',      tier:2, b:.3,  r:.18, col:'#ffffff', el:['Si','Al'], f:'Perseverance found a black and white striped rock in 2024. The team had never seen anything like it on Mars.',
   i:[['Where','A loose stone called Freya Castle, about 20 cm wide.'],['How it formed','Molten rock may have made the stripes, or great heat and pressure later on.'],['Mystery','It probably rolled down from higher up the crater rim.']]},
  {id:'x_man', n:'Manganese seam',   tier:2, b:.3,  r:.2,  col:'#b79ad6', el:['Mn','O'],  f:'Curiosity\u2019s laser found a surprising amount of manganese by an ancient lake shore. It takes a lot of oxygen to make it.',
   i:[['What it is','Manganese mixed with oxygen. On Earth we use manganese in steel and batteries.'],['Where','In old sandy rock in Gale Crater, near what was once a shore.'],['Mystery','This is hard to make on Mars today, so the old air or water must have been different.']]},
  {id:'x_flo', n:'Mineral flower',   tier:2, b:.3,  r:.16, col:'#ffd0a8', el:['Mg','S'],  f:'Curiosity found one in 2022, just 1 cm wide. Minerals in old water built its branches. It was never a plant.',
   i:[['Size','The real one, called Blackthorn Salt, is about 1 cm wide.'],['How it formed','Minerals came out of ancient water and built up branch by branch.']]},
  {id:'x_rub', n:'Ruby grains',      tier:3, b:.75, r:.18, col:'#ff5a7a', el:['Al','Cr'], f:'Perseverance\u2019s laser made tiny crystals in a pale rock glow red. They are corundum, the same mineral as ruby.',
   i:[['What it is','Aluminum and oxygen. A little chromium makes it glow red.'],['Size','The real grains are about 0.2 mm wide, as small as fine sand.'],['How it formed','An asteroid strike probably heated and squeezed the rock.']]}
];
const ST = window.SLStones ? window.SLStones() : null, PIC = {};
/* a still picture of a find in 3D, made once for each size. null when 3D is off, and then the flat drawing is used */
function lzPic(id, r) {
  const px = Math.min(2.5, window.devicePixelRatio || 1), n = Math.ceil(r / 8) * 8, k = id + n; if (PIC[k] !== undefined) return PIC[k];
  const c = document.createElement('canvas'); c.width = c.height = Math.ceil(n * 2.44 * px); let ok = false; try { ok = ST && ST.draw(c.getContext('2d'), id, c.width / 2, c.height / 2, n * px, YAW[id] || .4, .5, 1, 1); } catch (e) {} return PIC[k] = ok ? c : null;
}
const YAW = {x_mud: 2.2, x_flo: 1, x_rub: .5};
function lzStill(c, id, x, y, r, full = r) { if (r < 1) return; const p = lzPic(id, full); if (p) c.drawImage(p, x - r * 1.22, y - r * 1.22, r * 2.44, r * 2.44); else lzArt(c, id, x, y, r, 0, mulberry(7)); }
const LFBY = Object.fromEntries(LFIND.map(f => [f.id, f]));
/* where each element glows, in nanometers. These are real lines */
const LZEL = {C:[248,'Carbon'],P:[254,'Phosphorus'],Si:[288,'Silicon'],Ni:[352,'Nickel'],Ca:[393,'Calcium'],Al:[396,'Aluminum'],Mn:[403,'Manganese'],Cr:[425,'Chromium'],Fe:[438,'Iron'],Mg:[518,'Magnesium'],S:[545,'Sulfur'],Na:[589,'Sodium'],H:[656,'Hydrogen'],O:[777,'Oxygen'],Cl:[837,'Chlorine']};
const LZROCK = {
  iron:{c:'#5d6069',el:['Fe','Ni']}, hema:{c:'#6b3a2c',el:['Fe','O']}, opal:{c:'#8f8983',el:['Si','O','H']}, sulf:{c:'#6e5a2a',el:['S']},
  gyps:{c:'#77604f',el:['Ca','S','H']}, oliv:{c:'#454f31',el:['Mg','Fe','Si']}, ice:{c:'#5c6a74',el:['H','O']}, clay:{c:'#7b6149',el:['Si','Al','H']},
  carb:{c:'#707058',el:['C','Ca','Mg']}, orgn:{c:'#4f4037',el:['C','Si']}, brin:{c:'#46525a',el:['Na','Cl','H']}, leop:{c:'#7d5443',el:['C','Fe','P']}
};
const lzHue = nm => nm < 380 ? '#a98bff' : nm < 420 ? '#9a6bff' : nm < 480 ? '#5f8bff' : nm < 530 ? '#4dff8f' : nm < 570 ? '#c8ff4d' : nm < 600 ? '#ffc93d' : '#ff5a4d';

const away = (P, u, v) => { let b = 9; for (let i = 1; i < P.length; i++) { const [x, y] = P[i - 1], dx = P[i][0] - x, dy = P[i][1] - y, t = clamp(((u - x) * dx + (v - y) * dy) / (dx * dx + dy * dy), 0, 1); b = Math.min(b, Math.hypot(u - x - dx * t, v - y - dy * t)); } return b; };
/* ---- what is hidden: two things in each rock, always the same for the same seed ---- */
function lzHide(s, F) {
  const rg = mulberry(hashStr(G.seed + '|hid|' + s.j)), T = t => LFIND.filter(f => f.tier === t), pick = a => a[Math.floor(rg() * a.length)];
  const A = pick(T(1)); let B; const q = rg(); do B = pick(T(q < .16 ? 3 : q < .72 ? 2 : 1)); while (B === A);
  F.hid = [];
  for (const f of [A, B]) {
    // look for a place clear of the basalt, which would cover it, and of the other find
    let u = 0, v = 0, best = -9;
    for (let i = 0; i < 90; i++) {
      let U, V; if (f.tier === 3) { const P = F.fr[Math.floor(rg() * F.fr.length)], p = P[Math.floor(rg() * P.length)], a = rg() * TAU; U = p[0] + Math.cos(a) * .19; V = p[1] + Math.sin(a) * .19; }   // the best ones sit beside a crack, so drilling there is a gamble
      else { const a = rg() * TAU, d = .3 + rg() * .68; U = Math.cos(a) * d; V = Math.sin(a) * d; }
      const d = Math.hypot(U, V); if (d < .28 || d > 1) continue;
      const c = Math.min(...F.ve.map(q => away(q.p, U, V) - q.w - f.r), ...F.hid.map(h => Math.hypot(h.u - U, h.v - V) - .68)); if (c > best) { best = c; u = U; v = V; } if (c > 0) break;
    }
    const l = Math.hypot(u, v); if (l > 1) { u /= l; v /= l; }
    F.hid.push({f, u, v, a: rg() * TAU, sd: Math.floor(rg() * 1e9), on: 0});
  }
}
const lzAt = (s, u, v) => rvFace(s).hid.find(h => h.on && Math.hypot(h.u - u, h.v - v) < h.f.r) || null;

/* ---- the picture of the rock, painted once for each rock ---- */
function lzPaint(s, F, S) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), rg = mulberry(hashStr(G.seed + '|art|' + s.j)), k = S / 2 / FR, X = u => (u / FR * .5 + .5) * S;
  const id = s.f.id, R = LZROCK[id] || LZROCK.hema, B = (a, b) => a + rg() * (b - a), at = () => rg() * S;
  const line = P => { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(X(p[0]), X(p[1])) : x.moveTo(X(p[0]), X(p[1]))); };
  const poly = (cx, cy, r, n, jag, rot = 0) => { x.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, d = r * (1 - rg() * jag); i ? x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d) : x.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } x.closePath(); };
  const ball = (cx, cy, r, hi, lo) => { const g = x.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r); g.addColorStop(0, hi); g.addColorStop(1, lo); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
  const wave = (y, amp, per, ph) => { x.beginPath(); for (let i = 0; i <= S; i += S / 48) { const Y = y + Math.sin(i / S * per + ph) * amp; i ? x.lineTo(i, Y) : x.moveTo(i, Y); } };
  x.lineCap = x.lineJoin = 'round';
  // the cut face: base color, soft blotches and fine grain
  x.fillStyle = R.c; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) { const cx = at(), cy = at(), r = B(.06, .2) * S, g = x.createRadialGradient(cx, cy, 0, cx, cy, r), c = rg() < .55 ? '0,0,0' : '255,225,190'; g.addColorStop(0, `rgba(${c},.13)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
  const u = S / 1024;
  for (let i = 0; i < 5200; i++) { x.fillStyle = rg() < .5 ? `rgba(0,0,0,${B(.08, .3)})` : `rgba(255,236,210,${B(.05, .22)})`; const z = B(1, 3.4) * u; x.fillRect(at(), at(), z, z); }
  // what this kind of rock looks like
  if (id === 'iron') { for (let j = 0; j < 3; j++) { x.save(); x.translate(S / 2, S / 2); x.rotate(.4 + j * TAU / 6); for (let i = -S * .75; i < S * .75; i += B(14, 34) * u) { x.fillStyle = `rgba(${rg() < .6 ? '214,220,232' : '30,32,40'},${B(.12, .34)})`; x.fillRect(-S * .75 + B(0, .5) * S, i, B(.2, .8) * S, B(3, 10) * u); } x.restore(); } }
  else if (id === 'hema') { for (let i = 0; i < 170; i++) ball(at(), at(), B(7, 17) * u, '#a9b0cc', '#2c2b3c'); }
  else if (id === 'opal') { for (let y = -40 * u; y < S; y += B(16, 44) * u) { wave(y, 14 * u, 9, 2); x.strokeStyle = ['rgba(255,255,255,.34)', 'rgba(190,225,235,.3)', 'rgba(255,214,226,.24)', 'rgba(90,78,74,.3)'][Math.floor(rg() * 4)]; x.lineWidth = B(5, 22) * u; x.stroke(); } }
  else if (id === 'sulf') { for (let i = 0; i < 380; i++) { const cx = at(), cy = at(), r = B(9, 34) * u; poly(cx, cy, r, 5, .5, rg() * TAU); x.fillStyle = ['#ffe25a', '#f2c52e', '#fff3a0', '#c9961c'][Math.floor(rg() * 4)]; x.globalAlpha = B(.45, .9); x.fill(); x.strokeStyle = 'rgba(70,46,8,.5)'; x.lineWidth = 1.5 * u; x.stroke(); } x.globalAlpha = 1; }
  else if (id === 'gyps') { for (let i = 0; i < 15; i++) { let cx = at(), cy = at(), a = rg() * TAU; x.beginPath(); x.moveTo(cx, cy); for (let j = 0; j < 9; j++) { a += B(-.5, .5); cx += Math.cos(a) * 58 * u; cy += Math.sin(a) * 58 * u; x.lineTo(cx, cy); } x.strokeStyle = 'rgba(255,246,228,.62)'; x.lineWidth = B(2, 8) * u; x.stroke(); } }
  else if (id === 'oliv') { for (let i = 0; i < 720; i++) { poly(at(), at(), B(10, 30) * u, 6, .4, rg() * TAU); x.fillStyle = ['#8fae4e', '#b7d873', '#5f7d34', '#d2e79a', '#2f2b22'][Math.floor(rg() * 5)]; x.globalAlpha = B(.4, .85); x.fill(); x.strokeStyle = 'rgba(20,24,10,.6)'; x.lineWidth = 1.5 * u; x.stroke(); } x.globalAlpha = 1; }
  else if (id === 'ice') { for (let i = 0; i < 34; i++) { poly(at(), at(), B(26, 74) * u, 9, .5); x.fillStyle = `rgba(196,234,255,${B(.2, .5)})`; x.fill(); } for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(255,255,255,${B(.5, 1)})`; x.beginPath(); x.arc(at(), at(), B(1, 3.4) * u, 0, TAU); x.fill(); } }
  else if (id === 'clay') { for (let y = 0; y < S; y += B(7, 20) * u) { wave(y, 5 * u, 5, 1); x.strokeStyle = rg() < .5 ? 'rgba(48,32,22,.4)' : 'rgba(228,200,164,.28)'; x.lineWidth = B(1.5, 9) * u; x.stroke(); } }
  else if (id === 'carb') { for (let i = 0; i < 46; i++) { const cx = at(), cy = at(), r = B(16, 54) * u; for (let j = 4; j > 0; j--) { poly(cx, cy, r * j / 4, 11, .14); x.fillStyle = j % 2 ? 'rgba(226,234,204,.4)' : 'rgba(96,110,78,.42)'; x.fill(); } } }
  else if (id === 'orgn') { for (let y = 0; y < S; y += B(10, 32) * u) { wave(y, 9 * u, 7, 4); x.strokeStyle = rg() < .62 ? `rgba(14,9,8,${B(.35, .7)})` : 'rgba(206,164,126,.3)'; x.lineWidth = B(2, 15) * u; x.stroke(); } }
  else if (id === 'brin') { for (let i = 0; i < 16; i++) { poly(at(), at(), B(50, 130) * u, 12, .4); x.fillStyle = 'rgba(14,26,34,.24)'; x.fill(); } for (let i = 0; i < 150; i++) { x.save(); x.translate(at(), at()); x.rotate(rg() * TAU); const r = B(5, 17) * u; x.fillStyle = `rgba(226,246,252,${B(.35, .8)})`; x.fillRect(-r / 2, -r / 2, r, r); x.strokeStyle = 'rgba(60,100,116,.7)'; x.lineWidth = 1.4 * u; x.strokeRect(-r / 2, -r / 2, r, r); x.restore(); } }
  else if (id === 'leop') { for (let i = 0; i < 210; i++) { const cx = at(), cy = at(), r = B(9, 24) * u; poly(cx, cy, r, 10, .22); x.fillStyle = '#e6cdb4'; x.fill(); x.strokeStyle = '#221a1c'; x.lineWidth = r * .32; x.stroke(); } }
  // rock layers. They all run one way and bend around each find
  const bd = B(-.5, .5), cb = Math.cos(bd), sb = Math.sin(bd), LEN = 1.9;
  for (let v = -FR * 1.5; v < FR * 1.5; v += B(.02, .062)) {
    const P = [], ph = rg() * TAU; for (let a = -FR * 1.5; a <= FR * 1.5; a += .04) { let w = v + .022 * Math.sin(a * 3.1 + v * 2) + .008 * Math.sin(a * 9 + ph); for (const h of F.hid) { const da = a - (h.u * cb + h.v * sb), dv = w - (-h.u * sb + h.v * cb), rx = h.f.r * LEN, ry = rx * .66; w += (dv < 0 ? -1 : 1) * ry * Math.exp(-da * da / (rx * rx)) * Math.exp(-Math.abs(dv) / (ry * .9)); } P.push([a * cb - w * sb, a * sb + w * cb]); }
    x.strokeStyle = rg() < .6 ? `rgba(18,9,6,${B(.1, .32)})` : `rgba(255,232,202,${B(.07, .2)})`; x.lineWidth = B(.004, .026) * k; line(P); x.stroke();
  }
  // loose patch: a hollow full of pebbles
  for (const b of F.bl) { const cx = X(b[0]), cy = X(b[1]), r = b[2] * k, g = x.createRadialGradient(cx, cy, r * .3, cx, cy, r); g.addColorStop(0, 'rgba(120,82,24,.95)'); g.addColorStop(.86, 'rgba(150,104,34,.9)'); g.addColorStop(1, 'rgba(255,205,110,.25)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
  for (const d of F.dots) { const r = d[2] * k * 1.25; x.fillStyle = 'rgba(40,22,6,.6)'; x.beginPath(); x.arc(X(d[0]) + r * .25, X(d[1]) + r * .35, r, 0, TAU); x.fill(); ball(X(d[0]), X(d[1]), r, '#fff2c4', '#d9a548'); }
  for (const p of F.fr) { x.strokeStyle = 'rgba(90,220,255,.3)'; x.lineWidth = .17 * k; line(p); x.stroke(); }
  // the finds, cut flat with the rock they grew in. Cracks come later, so they run across them
  for (const h of F.hid) { let ok = false; try { ok = ST && ST.inlay(x, h.f.id, X(h.u), X(h.v), h.f.r * LEN * k, bd, R.c); } catch (e) {} if (!ok) lzArt(x, h.f.id, X(h.u), X(h.v), h.f.r * k, h.a, mulberry(h.sd)); }
  // crack: a dark gap with side cracks and a blue edge
  for (const p of F.fr) {
    for (let i = 1; i < p.length - 1; i += 1) { let a = rg() * TAU, cx = X(p[i][0]), cy = X(p[i][1]); x.beginPath(); x.moveTo(cx, cy); for (let j = 0; j < 3; j++) { a += B(-.6, .6); cx += Math.cos(a) * .045 * k; cy += Math.sin(a) * .045 * k; x.lineTo(cx, cy); } x.strokeStyle = 'rgba(160,240,255,.75)'; x.lineWidth = .011 * k; x.stroke(); }
    const J = []; for (let i = 1; i < p.length; i++) for (let j = 0; j < 5; j++) { const t = j / 5; J.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t + B(-.018, .018), p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t + B(-.018, .018)]); }
    x.strokeStyle = '#8df0ff'; x.lineWidth = .06 * k; line(J); x.stroke(); x.strokeStyle = '#04161d'; x.lineWidth = .032 * k; line(J); x.stroke();
  }
  // hard basalt: a band that glows orange, full of crystals
  for (const q of F.ve) {
    x.strokeStyle = '#ff7a3c'; x.lineWidth = q.w * 2 * k; line(q.p); x.stroke();
    x.strokeStyle = '#43201a'; x.lineWidth = q.w * 1.74 * k; line(q.p); x.stroke();
    for (let i = 1; i < q.p.length; i++) for (let j = 0; j < 30; j++) { const t = rg(), a = q.p[i - 1], b = q.p[i], o = B(-.74, .74) * q.w, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; poly(X(a[0] + (b[0] - a[0]) * t + nx * o), X(a[1] + (b[1] - a[1]) * t + ny * o), B(.012, .038) * k, 5, .45, rg() * TAU); x.fillStyle = ['rgba(255,150,80,.75)', 'rgba(20,8,8,.7)', 'rgba(226,84,36,.8)'][Math.floor(rg() * 3)]; x.fill(); }
  }
  return cv;
}
/* one hidden thing, drawn r wide around x, y */
function lzArt(c, id, x, y, r, a, rg) {
  const B = (p, q) => p + rg() * (q - p), C = n => a => { c.fillStyle = a; c.fill(); };
  const blob = (R, n, j) => { c.beginPath(); for (let i = 0; i < n; i++) { const t = i / n * TAU, d = R * (1 - rg() * j); i ? c.lineTo(Math.cos(t) * d, Math.sin(t) * d) : c.moveTo(Math.cos(t) * d, Math.sin(t) * d); } c.closePath(); };
  const ball = (X, Y, R, hi, lo) => { const g = c.createRadialGradient(X - R * .35, Y - R * .4, R * .1, X, Y, R); g.addColorStop(0, hi); g.addColorStop(1, lo); c.fillStyle = g; c.beginPath(); c.arc(X, Y, R, 0, TAU); c.fill(); };
  c.save(); c.translate(x, y); c.rotate(a); c.lineCap = c.lineJoin = 'round';
  c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = r * .3;
  if (id === 'x_rip') { blob(r, 16, .12); c.fillStyle = '#a8703f'; c.fill(); c.shadowBlur = 0; c.clip(); for (let i = -5; i <= 5; i++) { for (const [o, col, w] of [[0, '#5e3417', .1], [-.07, '#f3cfa2', .07]]) { c.beginPath(); for (let t = -1; t <= 1.01; t += .1) { const Y = (i * .2 + o + Math.sin(t * 4 + i * .5) * .035) * r; t === -1 ? c.moveTo(t * r, Y) : c.lineTo(t * r, Y); } c.strokeStyle = col; c.lineWidth = r * w; c.stroke(); } } }
  else if (id === 'x_mud') { blob(r, 16, .12); c.fillStyle = '#3a2012'; c.fill(); c.shadowBlur = 0; c.clip(); const q = r * .27; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const X = (i + (j & 1) / 2) * q * 1.73, Y = j * q * 1.5; c.beginPath(); for (let k = 0; k < 6; k++) { const t = k * TAU / 6 + TAU / 12, d = q * B(.8, .92); k ? c.lineTo(X + Math.cos(t) * d, Y + Math.sin(t) * d) : c.moveTo(X + Math.cos(t) * d, Y + Math.sin(t) * d); } c.closePath(); c.fillStyle = `hsl(${B(22, 30)},${B(38, 50)}%,${B(50, 66)}%)`; c.fill(); c.strokeStyle = 'rgba(255,238,214,.75)'; c.lineWidth = r * .025; c.stroke(); } }
  else if (id === 'x_sph') { blob(r, 14, .16); c.fillStyle = '#8d6248'; c.fill(); c.shadowBlur = r * .06; for (let i = 0; i < 80; i++) { const t = i * 2.4, d = Math.sqrt(i / 80) * r * .9, R = r * B(.075, .125), X = Math.cos(t) * d, Y = Math.sin(t) * d; ball(X, Y, R, '#c2cadb', '#2a2d38'); if (rg() < .3) { c.fillStyle = '#0c0d12'; c.beginPath(); c.arc(X + R * .15, Y + R * .1, R * .22, 0, TAU); c.fill(); } } }
  else if (id === 'x_pur') { for (let i = 0; i < 8; i++) { c.save(); c.translate(i ? B(-.5, .5) * r : 0, i ? B(-.5, .5) * r : 0); blob(i ? r * B(.25, .5) : r * .75, 14, .3); c.fillStyle = ['#7a3fc4', '#9a5be6', '#5d2a9c'][i % 3]; c.globalAlpha = .9; c.fill(); c.shadowBlur = 0; c.restore(); } for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse(B(-.5, .5) * r, B(-.5, .5) * r, r * B(.05, .16), r * .03, B(0, 3), 0, TAU); c.fillStyle = 'rgba(236,210,255,.55)'; c.fill(); } }
  else if (id === 'x_wht') { blob(r, 11, .16); const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c9bda8'); c.fillStyle = g; c.fill(); c.shadowBlur = 0; c.clip(); for (let i = 0; i < 40; i++) { ball(B(-1, 1) * r, B(-1, 1) * r, r * B(.02, .06), '#b9a98f', '#d8cdb9'); } }
  else if (id === 'x_qtz') { blob(r, 14, .2); c.fillStyle = '#2b2530'; c.fill(); c.shadowBlur = r * .1; for (let i = 0; i < 13; i++) { c.save(); c.rotate(i * 2.4); const L = r * (1 - i * .045), w = r * B(.13, .2), g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#6fa6cf'); g.addColorStop(.45, '#f6fdff'); g.addColorStop(.55, '#cfeaff'); g.addColorStop(1, '#4d7ea8'); c.beginPath(); c.moveTo(-w * .7, 0); c.lineTo(-w, L * .72); c.lineTo(0, L); c.lineTo(w, L * .72); c.lineTo(w * .7, 0); c.closePath(); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(20,50,80,.6)'; c.lineWidth = r * .018; c.stroke(); c.restore(); } }
  else if (id === 'x_zeb') { blob(r, 12, .14); c.fillStyle = '#f6f3ec'; c.fill(); c.shadowBlur = 0; c.clip(); for (let i = -4; i <= 4; i++) { c.beginPath(); for (let t = -1; t <= 1.01; t += .1) { const Y = (i * .25 + Math.sin(t * 2.6 + i) * .06) * r; t === -1 ? c.moveTo(t * r, Y) : c.lineTo(t * r, Y); } c.strokeStyle = '#15131a'; c.lineWidth = r * B(.08, .14); c.stroke(); } }
  else if (id === 'x_man') { blob(r, 16, .3); c.fillStyle = '#171021'; c.fill(); c.shadowBlur = 0; for (let i = 0; i < 9; i++) { const t0 = i / 9 * TAU, go = (X, Y, t, l, n) => { if (!n) return; const X2 = X + Math.cos(t) * l, Y2 = Y + Math.sin(t) * l; c.beginPath(); c.moveTo(X, Y); c.lineTo(X2, Y2); c.strokeStyle = n > 2 ? '#8f6fc0' : '#c9aef0'; c.lineWidth = r * .022 * n; c.stroke(); go(X2, Y2, t + B(.25, .6), l * .66, n - 1); go(X2, Y2, t - B(.25, .6), l * .66, n - 1); }; go(0, 0, t0, r * .4, 4); } }
  else if (id === 'x_flo') { for (let i = 0; i < 15; i++) { c.save(); c.rotate(i * 2.4); const L = r * (1.05 - i * .035); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-r * .2, L * .4, -r * .16, L * .9, 0, L); c.bezierCurveTo(r * .16, L * .9, r * .2, L * .4, 0, 0); const g = c.createLinearGradient(0, 0, 0, L); g.addColorStop(0, '#7a3c22'); g.addColorStop(1, '#ffe0c0'); c.fillStyle = g; c.fill(); c.shadowBlur = r * .08; c.restore(); } ball(0, 0, r * .2, '#ffe9d0', '#a05a34'); }
  else if (id === 'x_rub') { blob(r, 12, .15); c.fillStyle = '#efe4d6'; c.fill(); c.shadowColor = '#ff1f4f'; c.shadowBlur = r * .5; for (let i = 0; i < 12; i++) { const t = i * 2.4, d = Math.sqrt(i / 12) * r * .78, X = Math.cos(t) * d, Y = Math.sin(t) * d, R = r * B(.13, .22); c.beginPath(); for (let k = 0; k < 6; k++) { const q = k * TAU / 6 + i; k ? c.lineTo(X + Math.cos(q) * R, Y + Math.sin(q) * R) : c.moveTo(X + Math.cos(q) * R, Y + Math.sin(q) * R); } c.closePath(); const g = c.createRadialGradient(X - R * .3, Y - R * .3, 0, X, Y, R); g.addColorStop(0, '#ffb3c4'); g.addColorStop(.45, '#ff2f5c'); g.addColorStop(1, '#8e0628'); c.fillStyle = g; c.fill(); } }
  c.restore();
}
/* shows the painted rock inside every circle the laser has scanned */
function lzDraw(s, x, S) {
  const F = rvFace(s), X = u => (u / FR * .5 + .5) * S, k = S / 2 / FR; if (!F.art || F.art.width !== S) F.art = lzPaint(s, F, S);
  x.clearRect(0, 0, S, S); x.save(); x.beginPath(); for (const h of F.sh) if (h.r > 0) { x.moveTo(X(h.u) + h.r * k, X(h.v)); x.arc(X(h.u), X(h.v), h.r * k, 0, TAU); } x.clip(); x.drawImage(F.art, 0, 0);
  x.restore();
  for (const h of F.sh) if (h.r > 0) { x.strokeStyle = h.r < h.R ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.35)'; x.lineWidth = (h.r < h.R ? .013 : .006) * k * 2; x.beginPath(); x.arc(X(h.u), X(h.v), h.r * k, 0, TAU); x.stroke(); }
}

/* ---- playing it ---- */
const LZSND = {bas: ['Sharp snap: hard rock', 2900], sol: ['Clean snap: solid rock', 2150], frac: ['Hollow snap: a crack', 1500], reg: ['Soft puff: loose bits', 950]};
function lzOpen(r, s) { r.lzc = null; setTimeout(() => rvFace(s).hid.forEach(h => lzPic(h.f.id, 24)), 60); const H = (c => c.hw = c.hw || {})(K.career()); if (!Object.keys(K.career().finds || {}).some(k => LFBY[k]) && (H.lzo || 0) < 3) { H.lzo = (H.lzo || 0) + 1; rvMsg('Two things are hidden in this rock. Drag to aim, tap to fire.', 6); } }
const lzTone = r => (LZSND[r.lzm] || LZSND.sol)[1];
function lzShot(r, s) { r.lzm = rvFaceMat(s, r.hit.u, r.hit.v); }
/* called every frame while the laser is open: the growing circle uncovers what is inside it */
function lzStep(r, s, dt) {
  const F = rvFace(s); if (r.lzc) r.lzc.t += dt; for (const h of F.hid) if (h.on) h.t += dt;
  for (const h of F.hid) if (!h.on && F.sh.some(q => q.r > 0 && Math.hypot(q.u - h.u, q.v - h.v) < q.r - .02)) {
    h.on = 1; h.t = 0; r.fd = true; const f = h.f, C = (c => c.finds = c.finds || {})(K.career()), nw = !C[f.id]; C[f.id] = (C[f.id] || 0) + 1; r.lz = r.lz || []; if (nw) r.lz.push(f.id); save();
    s.sh = Math.min(r.D.shots, s.sh + 1); r.lzc = {f, t: 0, nw}; r.msgT = 0; buzz(f.tier > 1 ? 70 : 35);
    const N = f.tier === 3 ? [659, 880, 1109, 1319, 1760] : f.tier === 2 ? [784, 988, 1319] : [784, 1047]; N.forEach((q, i) => setTimeout(() => tone(q, .22, 'triangle', .09), i * 95));
    const x = s.cx + h.u, z = s.cz + h.v, y = r.L.at(x, z), c = new THREE.Color(f.col); for (let i = 0; i < 10 + f.tier * 8; i++) emit(x, y + .1, z, (Math.random() - .5) * 1.8, .8 + Math.random() * 1.6, (Math.random() - .5) * 1.8, .7, c.r, c.g, c.b);
  }
}
/* the core brings the hidden thing up with it when the marked spot is on it */
const lzCore = s => s.pick && s.face ? lzAt(s, s.pick.u, s.pick.v) : null;
/* a ring of light around a find at the moment it is uncovered */
function lzStones(r, s) {
  for (const h of rvFace(s).hid) if (h.on && h.t < 1.1) {
    const x = s.cx + h.u, z = s.cz + h.v, y = r.L.at(x, z) + .06, p = proj(x, y, z), q = proj(x + .5, y, z + .5), t = h.t / 1.1, R = Math.hypot(q.x - p.x, q.y - p.y) * 1.4 * h.f.r * (1.4 + t * 1.6);
    ctx.globalAlpha = 1 - t; ctx.strokeStyle = h.f.col; ctx.lineWidth = 5 * (1 - t) + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y, R, R * .62, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  }
}
/* the reading, or the card for what was just found, at the bottom beside the buttons */
function lzHUD(r, s) {
  const W = K.W(), H = K.H(), SA = K.SA(), big = H > W, F = rvFace(s), x = SA.l + 14, w = big ? Math.min(W - SA.r - 108 - x, 330) : clamp(W / 2 - 112 - x, 220, 330), base = H - SA.b - (big ? 64 : 10), fs = 14, c = r.lzc;
  const wrapN = t => { ctx.font = '500 ' + fs + 'px ' + FONT; let n = 1, l = ''; for (const q of t.split(' ')) { const z = l ? l + ' ' + q : q; if (l && ctx.measureText(z).width > w - 28) { n++; l = q; } else l = z; } return n; };
  const box = (h, col) => { ctx.fillStyle = 'rgba(14,8,14,.86)'; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.rect(x, base - h, w, h); ctx.fill(); ctx.stroke(); return base - h; };
  if (c && c.t < 9) {
    const f = c.f, n = wrapN(f.f), y = box(76 + n * fs * 1.24, f.col);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, 60); ctx.clip(); lzStill(ctx, f.id, x + 35, y + 35, 24); ctx.restore();
    txt(f.n, x + 66, y + 30, 20, f.col, 'left'); txt((c.nw ? 'New find. ' : '') + 'One shot back', x + 66, y + 50, 14, '#5dff8a', 'left', 1, 600); txtWrap(f.f, x + 14, y + 80, fs, '#fbe9d0', w - 28, 'left', 1, 500); return;
  }
  const last = F.sh[F.sh.length - 1]; if (!last || last.r <= 0) return;
  const got = F.hid.filter(h => h.on), left = F.hid.filter(h => !h.on), nr = left.reduce((b, h) => Math.min(b, Math.hypot(h.u - last.u, h.v - last.v)), 9), here = got.find(h => Math.hypot(h.u - last.u, h.v - last.v) < last.R), el = [...new Set((LZROCK[s.f.id] || LZROCK.hema).el.concat(here ? here.f.el : []))];
  const h = 112, y = box(h, 'rgba(143,233,255,.6)'), gx = x + 12, gw = w - 24, gy = y + 68, gh = 36, PX = nm => gx + (nm - 230) / 630 * gw, k = clamp(last.r / last.R, 0, 1), near = left.length ? clamp(1 - (nr - last.R) / .95, .12, 1) : 0;
  txt('Laser reading', x + 12, y + 20, 14, '#8fe9ff', 'left'); txt(got.length + ' of ' + F.hid.length + ' found', x + w - 12, y + 20, 14, got.length === F.hid.length ? '#5dff8a' : '#ffd23d', 'right', 1, 600);
  // peaks: one for each element, and a purple one that grows as shots land closer to something hidden
  const P = el.map((e, i) => ({x: PX(LZEL[e][0]), h: .92 - i * .14, c: lzHue(LZEL[e][0]), t: e})); if (left.length) P.push({x: PX(710), h: near, c: '#e08cff', t: '?'});
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(251,233,208,.28)'; ctx.beginPath(); for (let i = 0; i <= gw; i += 3) { const Y = gy - 1 - Math.abs(Math.sin(i * 1.7) * Math.sin(i * .37)) * 4; i ? ctx.lineTo(gx + i, Y) : ctx.moveTo(gx, Y); } ctx.stroke();
  for (const p of P) { const T = gy - gh * p.h * k * (p.t === '?' ? .9 + .1 * Math.sin(r.t * 6) : 1); ctx.fillStyle = p.c; ctx.globalAlpha = .85; ctx.beginPath(); ctx.moveTo(p.x - 5, gy); ctx.quadraticCurveTo(p.x - 1, gy - 2, p.x, T); ctx.quadraticCurveTo(p.x + 1, gy - 2, p.x + 5, gy); ctx.fill(); ctx.globalAlpha = 1; txt(p.t, p.x + 5, T + 9, 12, p.c, 'left', 1, 700); }
  txt((LZSND[r.lzm] || LZSND.sol)[0], x + 12, gy + 17, 13, '#fbe9d0', 'left', .9, 600);
  txt(!left.length ? 'You found everything in here.' : near > .8 ? 'Something is right beside that shot.' : near > .5 ? 'Something is nearby.' : 'Something is hidden farther away.', x + 12, gy + 35, 13, left.length ? '#e9b3ff' : '#5dff8a', 'left', 1, 600);
}
const lzNewHTML = L => L && L.length ? `<p class="good">New laser finds: ${L.map(i => LFBY[i].n).join(', ')}</p>` : '';
/* the laser part of the Mars finds page */
function lzFindsHTML(F) {
  const n = LFIND.filter(f => F[f.id]).length;
  return `<h3 style="margin-top:14px">Laser finds, ${n} of ${LFIND.length}</h3><p class="sub">Hidden inside the rock. Scan with the laser to uncover them. All of them are real.</p>` + LFIND.map(f => F[f.id] ? `<div class="panel" style="border-color:${f.col}"><div class="row"><h3 class="grow" style="color:${f.col}">${f.n}</h3><span class="chip" style="color:#5dff8a">Real</span></div><p style="font-size:16px">${f.f}</p></div>` : `<div class="crow off"><span><b>Not found yet</b><small>${['', 'Common', 'Rare', 'Very rare'][f.tier]}, inside any rock</small></span><span class="px">Real</span></div>`).join('');
}
return {LFIND, LFBY, ST, lzHide, lzAt, lzStill, lzStones, lzDraw, lzOpen, lzTone, lzShot, lzStep, lzCore, lzHUD, lzNewHTML, lzFindsHTML};
};
