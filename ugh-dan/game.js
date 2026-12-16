'use strict';
/* ===== game: input, player, levels, dialogue, cinema, UI ===== */
const N = () => (SAVE.name || 'Sis').trim() || 'Sis';

/* ---------- stages ---------- */
const STAGES = [
  { kind: 'level', n: 1, world: 1, name: 'Greenline Hill', theme: 'green', width: 14, tiers: 8, interval: 1.9, types: { normal: 1 }, pits: 3, ladders: 2, stairs: .4, spikes: 2, sideStairs: 0.3, rocks: 3, gaps: 1, wild: .14, lob: .12, dbl: .1, weapons: 2, ballMax: 6, ladderP: .3, seed: 11, song: 'w1' },
  { kind: 'level', n: 2, world: 1, name: 'Greenline Hill', theme: 'green', width: 14, tiers: 9, interval: 1.75, types: { normal: .85, split: .15 }, pits: 4, ladders: 2, stairs: .45, spikes: 3, sideStairs: 0.3, rocks: 4, gaps: 2, wild: .17, lob: .15, dbl: .14, weapons: 2, ballMax: 6.3, ladderP: .34, seed: 23, song: 'w1' },
  { kind: 'level', n: 3, world: 1, name: 'Greenline Hill', theme: 'green', width: 14, tiers: 10, interval: 1.6, types: { normal: .75, split: .2, heavy: .05 }, pits: 5, ladders: 2, stairs: .45, spikes: 4, sideStairs: 0.35, rocks: 4, gaps: 2, broken: .3, wild: .2, lob: .18, dbl: .18, weapons: 2, ballMax: 6.6, ladderP: .38, seed: 37, song: 'w1' },
  { kind: 'boss', boss: 'robot', name: 'The Robot, Up Close', theme: 'green', song: 'boss' },
  { kind: 'level', n: 4, world: 2, name: 'Switchback Ridge', theme: 'teal', width: 12, tiers: 10, interval: 1.6, types: { normal: .65, heavy: .15, split: .2 }, pits: 4, ladders: 2, stairs: .7, spikes: 4, sideStairs: 0.35, rocks: 5, gaps: 2, broken: .3, wild: .2, lob: .18, dbl: .2, weapons: 2, ballMax: 6.8, ladderP: .38, seed: 41, song: 'w2' },
  { kind: 'level', n: 5, world: 2, name: 'Switchback Ridge', theme: 'teal', width: 12, tiers: 11, interval: 1.5, types: { normal: .6, heavy: .17, split: .23 }, pits: 5, ladders: 2, stairs: .65, spikes: 5, sideStairs: 0.35, rocks: 5, broken: .5, gaps: 2, wild: .22, lob: .2, dbl: .22, weapons: 2, ballMax: 7, ladderP: .4, seed: 53, song: 'w2' },
  { kind: 'level', n: 6, world: 2, name: 'Switchback Ridge', theme: 'teal', width: 12, tiers: 12, interval: 1.45, types: { normal: .55, heavy: .2, split: .25 }, pits: 5, ladders: 2, stairs: .65, spikes: 6, sideStairs: 0.4, rocks: 6, broken: .5, gaps: 3, wild: .24, lob: .22, dbl: .25, weapons: 3, ballMax: 7.2, ladderP: .42, seed: 67, song: 'w2' },
  { kind: 'boss', boss: 'factory', name: 'The Ball Factory', theme: 'teal', song: 'boss' },
  { kind: 'level', n: 7, world: 3, name: 'The Caldera', theme: 'lava', width: 14, tiers: 11, interval: 1.45, types: { normal: .6, bomb: .17, split: .18, heavy: .05 }, pits: 10, ladders: 2, stairs: .5, spikes: 4, sideStairs: 0.35, rocks: 4, gaps: 2, wild: .24, lob: .22, dbl: .25, weapons: 3, ballMax: 7.2, ladderP: .42, seed: 71, song: 'w3' },
  { kind: 'level', n: 8, world: 3, name: 'The Caldera', theme: 'lava', width: 14, tiers: 12, interval: 1.4, types: { normal: .5, bomb: .2, split: .18, heavy: .12 }, pits: 12, ladders: 2, stairs: .5, spikes: 5, sideStairs: 0.35, rocks: 4, broken: .4, gaps: 3, wild: .26, lob: .24, dbl: .28, weapons: 3, ballMax: 7.4, ladderP: .44, seed: 83, song: 'w3' },
  { kind: 'level', n: 9, world: 3, name: 'The Caldera', theme: 'lava', width: 14, tiers: 13, interval: 1.35, types: { normal: .45, bomb: .22, split: .18, heavy: .15 }, pits: 13, ladders: 2, stairs: .5, spikes: 6, sideStairs: 0.4, rocks: 4, gaps: 3, broken: .4, wild: .28, lob: .26, dbl: .3, weapons: 3, ballMax: 7.6, ladderP: .46, seed: 97, song: 'w3' },
  { kind: 'boss', boss: 'tilt', name: 'Tilt', theme: 'lava', song: 'boss' },
  { kind: 'level', n: 10, world: 4, name: 'Black Ice', theme: 'ice', ice: true, width: 14, tiers: 12, interval: 1.4, types: { normal: .6, split: .2, heavy: .2 }, pits: 6, ladders: 2, stairs: .55, spikes: 5, sideStairs: 0.35, rocks: 6, gaps: 2, wild: .26, lob: .24, dbl: .3, weapons: 3, ballMax: 7.8, ladderP: .44, seed: 101, song: 'w4' },
  { kind: 'level', n: 11, world: 4, name: 'Black Ice', theme: 'ice', ice: true, width: 14, tiers: 13, interval: 1.3, types: { normal: .5, split: .17, heavy: .16, bomb: .17 }, pits: 7, ladders: 2, stairs: .55, spikes: 6, sideStairs: 0.4, rocks: 6, gaps: 3, broken: .4, wild: .28, lob: .26, dbl: .32, weapons: 3, ballMax: 8, ladderP: .46, seed: 113, song: 'w4' },
  { kind: 'level', n: 12, world: 4, name: 'The Factory', theme: 'factory', conveyor: true, width: 14, tiers: 14, interval: 1.25, types: { normal: .45, split: .17, heavy: .18, bomb: .2 }, pits: 8, ladders: 2, stairs: .55, spikes: 7, sideStairs: 0.4, rocks: 5, gaps: 3, broken: .35, wild: .3, lob: .28, dbl: .35, weapons: 3, ballMax: 8, ladderP: .48, seed: 127, song: 'w4' },
  { kind: 'boss', boss: 'alpha', name: 'Alpha Dan', theme: 'factory', song: 'boss' },
  { kind: 'level', n: 13, world: 5, final: true, name: 'The Mothership', theme: 'mother', width: 14, tiers: 16, interval: 1.2, types: { normal: .5, split: .15, heavy: .15, bomb: .2 }, pits: 9, ladders: 2, stairs: .55, spikes: 9, sideStairs: 0.4, rocks: 5, gaps: 4, broken: .3, wild: .3, lob: .3, dbl: .35, weapons: 4, ballMax: 8.2, ladderP: .5, debris: 1.1, seed: 139, song: 'boss' },
  { kind: 'boss', boss: 'core', name: 'The Core', theme: 'mother', song: 'boss' },
];
const stageLabel = s => s.kind === 'boss' ? (s.boss === 'core' ? 'FINAL BOSS' : 'BOSS') : (s.final ? 'FINAL CLIMB' : 'LEVEL ' + s.n);

/* ---------- lines ---------- */
const LINES = {
  danStart: ["Took you long enough. I was literally about to bench-press this thing.", "Sis! Hurry up! I'm missing leg day!", "Don't worry, I'm basically rescuing myself. You're just... here.", "This robot doesn't even lift, bro.", "Can you climb faster? My pump is fading.", "If I die, tell everyone I went out alpha."],
  danIdle: ["Yo robot, your throwing form is garbage.", "Fun fact: I could do this hill in like half the time.", "Sis. SIS. Are you even trying?", "I'm not scared. This is my resting face.", "When I get out of here I'm posting about this. 'Kidnapped. Still shredded.'", "Robot. Hey. Robot. Bro. What's your max?", "Climb with your legs, not your ego. ...That's for me, actually.", "Mom's gonna hear about how slow you are.", "Pretty sure I could take this guy. I'm just letting him win.", "Hurry up, my protein shake's getting warm."],
  danDeath: ["Classic. Mom's gonna hear about this.", "Wow. Embarrassing. For both of us. Mainly you.", "Get UP! I've got a shake getting warm!", "Skill issue.", "That's why you don't skip cardio.", "I'd rate that a two. Out of ten. For style.", "You died to a BALL. A ball, sis."],
  danSpike: ["Spikes. You walked into SPIKES. They're pointy, sis. That's the whole thing.", "There's a jump button. It's the big one.", "Leg day would've cleared that.", "Ooh. Pin cushion. Mom's gonna ask about the holes."],
  danMiss: ["Ooh, almost. Do it again but worse.", "Nice jump. Very... adequate.", "I'd have cleared that by like a foot.", "Okay that was kinda sick. Don't tell anyone I said that."],
  danWeapon: ["Don't point that thing at my face. It's my best feature.", "Oh great, she's armed. Robot, we should both be worried."],
  danFlame: ["Bro, the fire's chasing YOU, not me, right?", "Run! Not because I care! Just... run!"],
  danShoot: ["Pew pew. Very cute.", "Okay, Rambo."],
  danClose: ["Finally. Okay, act like I had this handled.", "Almost here! Don't mess it up! You're gonna mess it up."],
  danGrab: ["This is technically a promotion.", "I'm not being kidnapped, I'm being RECRUITED.", "Watch the hair, you tin can!", "Tell my followers I'll be back!", "Sis! Do something! ...Something faster!"],
  sisStart: ["Mom said I have to.", "Every family has one. Mine's Dan.", "I could be at brunch right now.", "One more hill. For Mom. Not for him.", "If he says 'bro' one more time, I'm going home.", "I'm putting this on his tab."],
  sisWeapon: ["Tempting to aim up.", "Oh, I like this.", "Finally, some therapy."],
  sisMiss: ["Nope.", "Too slow, chrome dome.", "Not today.", "Rude."],
  sisDeath: ["...Ow. Okay. That's on Dan.", "I'm adding this to the list.", "Why am I like this."],
  sisCombo: ["Physics, baby.", "Did everyone see that? Dan didn't. Typical."],
  sisDone: ["...Do I have to?", "Oh no. Anyway.", "Cool. Cool cool cool.", "Same time tomorrow, I guess.", "I'm billing Mom for this."],
  sisFlame: ["Oh, the balls catch fire now. Great.", "Of course it's on fire."],
};
const said = {};
function line(cat) { const a = LINES[cat]; let i = (said[cat] = ((said[cat] ?? Math.floor(Math.random() * a.length)) + 1) % a.length); return a[i].replace('{N}', N()); }

/* ---------- characters (persistent) ---------- */
const SIS = makeHuman(SIS_SPEC), DAN = makeHuman(DAN_SPEC), ROBOT = makeRobot();
const GUN = (() => { const g = new THREE.Group(); g.add(vec(new THREE.BoxGeometry(.06, .07, .32).translate(0, -.08, .1), 0x150510, 0xff3d8b)); const tip = new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .06), glowMat(0xffd23d)); tip.position.set(0, -.08, .28); g.add(tip); return g; })();
SIS.userData.rig.aR.hand.add(GUN); GUN.visible = false;
const SHIELD = makeShield(); SIS.add(SHIELD); SHIELD.visible = false;
const BEAM = makeBeam(0xffd23d);
let ALPHA = null;
const ST = { sis: {}, dan: {}, robot: { mode: 'idle' } };

/* ---------- input ---------- */
const IN = { x: 0, z: 0, jump: 0, shield: false, fire: false, keys: {}, stickId: null, sx: 0, sy: 0 };
(function input() {
  const stick = $('stick'), knob = stick.firstElementChild;
  const app = $('app');
  const btn = (id, down, up) => {
    const el = $(id);
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('on'); down(); AU.init(); });
    const end = e => { el.classList.remove('on'); up && up(); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  };
  btn('bJump', () => { IN.jump = .14; });
  btn('bShield', () => { IN.shield = true; }, () => { IN.shield = false; });
  btn('bFire', () => { IN.fire = true; }, () => { IN.fire = false; });
  app.addEventListener('pointerdown', e => {
    AU.init();
    if (STATE === 'cine') { cineTap(); return; }
    if (STATE !== 'play' || IN.stickId !== null) return;
    if (e.target.closest('button,.cbtn,input')) return;
    if (e.clientX > R.w * .62 && e.clientY > R.h * .45) { IN.jump = .14; return; } // right-side tap = jump
    IN.stickId = e.pointerId; IN.sx = e.clientX; IN.sy = e.clientY;
    stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.style.opacity = 1; knob.style.transform = '';
    $('stickHint').style.opacity = 0;
  });
  app.addEventListener('pointermove', e => {
    if (e.pointerId !== IN.stickId) return;
    let dx = e.clientX - IN.sx, dy = e.clientY - IN.sy; const d = Math.hypot(dx, dy), M = 52;
    if (d > M) { // drag the base along (floating stick)
      IN.sx += dx * (1 - M / d); IN.sy += dy * (1 - M / d); dx *= M / d; dy *= M / d;
      stick.style.left = IN.sx + 'px'; stick.style.top = IN.sy + 'px';
    }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const m = Math.hypot(dx, dy) / M;
    if (m < .14) { IN.x = IN.z = 0; } else { IN.x = dx / M; IN.z = dy / M; }
  });
  const endStick = e => { if (e.pointerId !== IN.stickId) return; IN.stickId = null; IN.x = IN.z = 0; stick.style.opacity = 0; };
  app.addEventListener('pointerup', endStick); app.addEventListener('pointercancel', endStick);
  document.addEventListener('touchmove', e => { if (!e.target.closest('.card')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') e.target.blur(); return; }
    AU.init();
    IN.keys[e.code] = true;
    if (e.code === 'Space' || e.code === 'ArrowUp' && false) { e.preventDefault(); }
    if (STATE === 'cine' && (e.code === 'Space' || e.code === 'Enter')) { cineTap(); return; }
    if (e.code === 'Space') IN.jump = .14;
    if ((e.code === 'Escape' || e.code === 'KeyP') && STATE === 'play') pauseGame();
  });
  addEventListener('keyup', e => { IN.keys[e.code] = false; });
  addEventListener('blur', () => { IN.keys = {}; IN.x = IN.z = 0; IN.stickId = null; if (STATE === 'play') pauseGame(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && STATE === 'play') pauseGame(); });
})();
function readInput() {
  const k = IN.keys; let kx = 0, kz = 0;
  if (k.ArrowLeft || k.KeyA) kx -= 1; if (k.ArrowRight || k.KeyD) kx += 1;
  if (k.ArrowUp || k.KeyW) kz -= 1; if (k.ArrowDown || k.KeyS) kz += 1;
  if (kx || kz) { const m = Math.hypot(kx, kz); return { x: kx / m, z: kz / m, shield: IN.shield || k.KeyK || k.KeyX || k.ShiftLeft || k.ShiftRight, fire: IN.fire || k.KeyJ || k.KeyZ || k.KeyF }; }
  return { x: IN.x, z: IN.z, shield: IN.shield || k.KeyK || k.KeyX || k.ShiftLeft || k.ShiftRight, fire: IN.fire || k.KeyJ || k.KeyZ || k.KeyF };
}

/* ---------- run state ---------- */
let STATE = 'boot', STAGE = 0, STG = STAGES[0];
const RUN = { score: 0, lives: 3, nextLife: 20000, bonus: 5000, bonusT: 0, time: 0, combo: 0, comboT: 0, shots: 0, deaths: 0 };
const P = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, state: 'ground', face: Math.PI, shieldE: 1, shielding: false, armed: 0, fireCD: 0, inv: 0, deadT: 0, slideX: 0, slideZ: 0, lad: null, coyote: 0, walk: 0, spawn: { x: 0, z: -1.5 }, aimT: 0 };
const RB = { x: 0, y: 0, z: 0, t: 0, next: 2, mode: 'idle', k: 0, released: false, levelT: 0 };
let BOSS = null;

function addScore(n, at, label) {
  RUN.score += n;
  if (RUN.score >= RUN.nextLife) { RUN.lives++; RUN.nextLife += 20000; toast('EXTRA LIFE', ''); sfx('win'); }
  if (at) pop(label || ('+' + n), at);
}
function pop(text, at, col) {
  const s = toScreen(W.root.localToWorld(_tmpV.set(at.x, at.y, at.z)));
  if (s.behind) return;
  const d = document.createElement('div'); d.className = 'pop'; d.textContent = text; d.style.left = s.x + 'px'; d.style.top = s.y + 'px'; if (col) { d.style.color = col; d.style.textShadow = '0 0 8px ' + col; }
  $('pops').appendChild(d); setTimeout(() => d.remove(), 1000);
}
const _tmpV = new THREE.Vector3(), _tmpV2 = new THREE.Vector3();
let toastT = 0;
function toast(big, small = '', dur = 1.6) { const t = $('toast'); t.innerHTML = big + (small ? `<small>${small}</small>` : ''); t.style.transition = 'none'; t.style.opacity = 1; t.style.transform = 'translate(-50%,-50%) scale(1.15)'; requestAnimationFrame(() => { t.style.transition = 'opacity .4s, transform .3s'; t.style.transform = 'translate(-50%,-50%) scale(1)'; }); toastT = dur; }

/* ---------- speech bubbles ---------- */
const SPEAK = {
  dan: { col: '#ffd23d', who: 'DAN', anchor: () => headPos(ALPHA && ALPHA.parent && BOSS && BOSS.id === 'alpha' ? ALPHA : DAN), pitch: .8 },
  sis: { col: '#3dffd0', who: () => N(), anchor: () => headPos(SIS), pitch: 1.3 },
  robot: { col: '#ff3d5a', who: 'ROBOT', anchor: () => { const r = ROBOT.userData.rig; return r.neck.getWorldPosition(_tmpV2).add(new THREE.Vector3(0, .9, 0)); }, pitch: .5 },
  mom: { col: '#ff9ad5', who: 'MOM', anchor: () => { const r = ROBOT.userData.rig; return r.neck.getWorldPosition(_tmpV2).add(new THREE.Vector3(0, 1.2, 0)); }, pitch: 1.6 },
};
function headPos(h) { const r = h.userData.rig; return r.headJ.getWorldPosition(_tmpV2).add(new THREE.Vector3(0, .45 * h.scale.y, 0)); }
const BUBS = {};
let lastChat = 0;
function say(who, text, dur) {
  const sp = SPEAK[who]; if (!sp) return;
  let b = BUBS[who];
  if (!b) { const el = document.createElement('div'); el.className = 'bub'; el.style.setProperty('--bc', sp.col); el.innerHTML = '<span class="who"></span><span class="t"></span>'; $('bubbles').appendChild(el); b = BUBS[who] = { el, t: 0 }; }
  b.el.querySelector('.who').textContent = typeof sp.who === 'function' ? sp.who() : sp.who;
  b.full = text; b.shown = 0; b.el.querySelector('.t').textContent = '';
  b.t = dur || (2.2 + text.length * .045); b.el.style.opacity = 1;
  if (who === 'dan') ST.dan.talkT = Math.min(2.5, b.t);
  lastChat = RUN.time;
}
function updateBubbles(dt) {
  for (const who in BUBS) {
    const b = BUBS[who], sp = SPEAK[who];
    if (b.t <= 0) { b.el.style.opacity = 0; continue; }
    b.t -= dt;
    if (b.shown < b.full.length) { const n = Math.min(b.full.length, b.shown + dt * 55); if (Math.floor(n / 3) > Math.floor(b.shown / 3)) sfx('talk', sp.pitch); b.shown = n; b.el.querySelector('.t').textContent = b.full.slice(0, Math.ceil(b.shown)); }
    const s = toScreen(sp.anchor());
    const bw = b.el.offsetWidth, bh = b.el.offsetHeight;
    const top = 70 + (BOSS ? 30 : 0);
    let x = clamp(s.x, bw / 2 + 8, R.w - bw / 2 - 8), y = s.y - 10, up = false;
    if (s.behind || y - bh < top) { y = top + bh; up = false; }
    if (y > R.h - 20) y = R.h - 20;
    b.el.style.left = x + 'px'; b.el.style.top = y + 'px';
    b.el.style.setProperty('--tx2', clamp(s.x - x + bw / 2, 14, bw - 14) + 'px');
    b.el.classList.toggle('up', up);
  }
}
function hideBubbles() { for (const k in BUBS) { BUBS[k].t = 0; BUBS[k].el.style.opacity = 0; } }

/* ---------- cinema ---------- */
const CINE = { steps: [], i: 0, t: 0, done: null, wait: false, sub: null, cam: null, camFn: null };
function runCine(steps, done) {
  STATE = 'cine'; CINE.steps = steps; CINE.i = -1; CINE.t = 0; CINE.done = done; CINE.wait = false; CINE.camFn = null;
  $('cine').classList.add('on'); $('skip').classList.remove('hide'); hideCtrl(); hideBubbles(); $('stickHint').style.opacity = 0;
  nextStep();
}
function nextStep() {
  CINE.i++; CINE.t = 0; CINE.wait = false; CINE.sub = null;
  const s = CINE.steps[CINE.i];
  $('sub').style.opacity = 0; $('card').style.opacity = 0;
  if (!s) return endCine();
  if (s.do) { s.do(); return nextStep(); }
  if (s.cam) { CINE.cam = { from: { p: R.cam.position.clone(), l: CINE.look.clone() }, to: { p: new THREE.Vector3(...s.cam[0]), l: new THREE.Vector3(...s.cam[1]) }, t: 0, dur: s.dur || 1.5 }; CINE.camFn = null; if (!s.wait) return nextStep(); }
  if (s.camFn) { CINE.camFn = s.camFn; CINE.cam = null; return nextStep(); }
  if (s.say) {
    const [who, text] = s.say, sp = SPEAK[who];
    const el = $('sub'); el.style.setProperty('--bc', sp.col);
    el.querySelector('.who').textContent = typeof sp.who === 'function' ? sp.who() : sp.who;
    CINE.sub = { full: text, shown: 0, pitch: sp.pitch }; el.querySelector('.txt').textContent = ''; el.style.opacity = 1;
    if (who === 'dan') ST.dan.talkT = 2;
    CINE.wait = true; CINE.auto = s.auto || (2.4 + text.length * .05);
  }
  if (s.card) { const c = $('card'); c.querySelector('.k').textContent = s.card[0]; c.querySelector('.t').textContent = s.card[1]; c.style.opacity = 1; CINE.wait = true; CINE.auto = s.dur || 2.4; }
  if (s.wait !== undefined && !s.say && !s.card && !s.cam) { CINE.auto = s.wait; CINE.wait = true; CINE.noTap = true; }
  else CINE.noTap = false;
  if (s.cam && s.wait) { CINE.auto = s.dur; CINE.wait = true; CINE.noTap = true; }
}
function cineTap() {
  if (!CINE.wait || CINE.noTap) return;
  if (CINE.sub && CINE.sub.shown < CINE.sub.full.length) { CINE.sub.shown = CINE.sub.full.length; $('sub').querySelector('.txt').textContent = CINE.sub.full; return; }
  nextStep();
}
function endCine() {
  $('cine').classList.remove('on'); $('skip').classList.add('hide'); $('sub').style.opacity = 0; $('card').style.opacity = 0;
  CINE.sub = null; CINE.camFn = null; CINE.cam = null;
  const d = CINE.done; CINE.done = null; CINE.steps = []; d && d();
}
function skipCine() {
  if (STATE !== 'cine') return;
  for (let i = CINE.i + 1; i < CINE.steps.length; i++) if (CINE.steps[i].do) CINE.steps[i].do();
  CINE.i = CINE.steps.length; endCine();
}
$('skip').addEventListener('pointerdown', e => { e.stopPropagation(); skipCine(); });
CINE.look = new THREE.Vector3();
function updateCine(dt) {
  CINE.t += dt;
  if (CINE.sub && CINE.sub.shown < CINE.sub.full.length) {
    const n = Math.min(CINE.sub.full.length, CINE.sub.shown + dt * 45);
    if (Math.floor(n / 3) > Math.floor(CINE.sub.shown / 3)) sfx('talk', CINE.sub.pitch);
    CINE.sub.shown = n; $('sub').querySelector('.txt').textContent = CINE.sub.full.slice(0, Math.ceil(n));
  }
  if (CINE.wait && CINE.t > CINE.auto + (CINE.sub ? 1.2 : 0)) nextStep();
  if (CINE.cam) {
    const c = CINE.cam; c.t = Math.min(1, c.t + dt / c.dur); const e = ease(c.t);
    R.cam.position.lerpVectors(c.from.p, c.to.p, e); CINE.look.lerpVectors(c.from.l, c.to.l, e);
  } else if (CINE.camFn) {
    const r = CINE.camFn(dt); R.cam.position.lerp(r.p, 1 - Math.exp(-dt * 4)); CINE.look.lerp(r.l, 1 - Math.exp(-dt * 4));
  }
  R.cam.lookAt(CINE.look);
}
function camTo(p, l, dur = 1.5, wait = false) { return { cam: [p, l], dur, wait }; }

/* ---------- placing characters ---------- */
function resetChar(o, x, y, z, ry = 0) {
  W.root.add(o); o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(1); o.visible = true;
  const r = o.userData.rig; if (r) { r.body.rotation.set(0, 0, 0); }
}
function summitSpots() {
  const st = W.tiers[W.T];
  return { robot: [0, st.y, st.z1 + 2.2], dan: [W.hw - 2.3, st.y, st.z1 + 2.3] };
}
function placeLevelCast() {
  const s = summitSpots();
  resetChar(ROBOT, ...s.robot); RB.x = s.robot[0]; RB.y = s.robot[1]; RB.z = s.robot[2];
  resetChar(DAN, ...s.dan, -.4); W.root.add(BEAM); BEAM.position.set(...s.dan); BEAM.visible = true;
  ROBOT.userData.rig.thr.forEach(t => t.visible = true);
  ST.robot = { mode: 'idle' }; ST.dan = { flexT: 0 };
}

/* ---------- player ---------- */
function resetPlayer(x, z) {
  P.x = x; P.z = z; P.y = Math.max(0, groundAt(x, z)); P.vx = P.vz = P.vy = 0; P.state = 'ground'; P.face = Math.PI; P.shieldE = 1; P.armed = 0; P.inv = 2; P.slideX = P.slideZ = 0; P.lad = null; P.shielding = false; P.deadT = 0;
  resetChar(SIS, P.x, P.y, P.z, P.face); GUN.visible = false; SHIELD.visible = false; P.inv = 1.5;
}
function canStand(nx, nz, gCur) {
  const g = groundAt(nx, nz);
  if (g < VOID / 2) return false;
  if (g > Math.max(P.y, gCur) + .55) return false;
  if (g < gCur - .55) return false;
  for (const r of W.rocks) if (dist2(nx, nz, r.x, r.z) < (r.r + .32) ** 2 && Math.abs(W.tiers[r.i].y - P.y) < 1) return false;
  if (BOSS && BOSS.block && BOSS.block(nx, nz)) return false;
  return true;
}
function updatePlayer(dt, inp) {
  const R2 = SIS.userData.rig;
  if (P.state === 'dead') {
    P.deadT += dt; animHuman(SIS, dt, { dead: true });
    if (P.fallDeath) { P.vy -= G * dt; P.y += P.vy * dt; SIS.position.y = P.y; }
    SIS.visible = P.deadT < 1.2 || Math.sin(P.deadT * 40) > 0;
    if (P.deadT > 1.8) afterDeath();
    return;
  }
  P.inv = Math.max(0, P.inv - dt); P.fireCD -= dt; P.armed = Math.max(0, P.armed - dt);
  if (IN.jump > 0) IN.jump -= dt;
  const m = Math.min(1, Math.hypot(inp.x, inp.z));
  // shield
  const wantShield = inp.shield && P.state !== 'climb';
  if (wantShield && !P.shielding && P.shieldE > .15) { P.shielding = true; sfx('shieldOn'); }
  if (!wantShield || P.shieldE <= 0) P.shielding = false;
  if (P.shielding) P.shieldE = Math.max(0, P.shieldE - dt / 1.6); else P.shieldE = Math.min(1, P.shieldE + dt * (BOSS && BOSS.id === 'factory' ? .5 : .17));
  SHIELD.visible = P.shielding; if (P.shielding) { SHIELD.rotation.y += dt * 2; SHIELD.material.opacity = .6 + Math.sin(RUN.time * 30) * .3; }
  const gCur = groundAt(P.x, P.z);
  if (P.state === 'climb') {
    const l = P.lad, y0 = W.tiers[l.i].y, y1 = W.tiers[l.i + 1].y, zw = W.tiers[l.i].z1;
    P.x = lerp(P.x, l.x, 1 - Math.exp(-dt * 20)); P.z = zw + .32;
    const v = -inp.z * 3.0;
    P.y += v * dt;
    if (Math.abs(v) > .3 && Math.random() < dt * 6) sfx('climb');
    if (P.y >= y1) { P.y = y1; P.z = zw - .45; P.state = 'ground'; P.lad = null; }
    else if (P.y <= y0) { P.y = y0; if (inp.z > -.3) { P.state = 'ground'; P.lad = null; P.z = zw + .45; } }
    P.face = Math.PI;
    animHuman(SIS, dt, { climb: true, climbMove: Math.abs(v) > .3 });
  } else {
    const sp = (P.shielding ? 2.3 : 4.6);
    const tvx = inp.x * sp, tvz = inp.z * sp;
    const acc = P.state === 'air' ? 10 : (W.ice ? 4 : 26);
    P.vx += (tvx - P.vx) * (1 - Math.exp(-acc * dt)); P.vz += (tvz - P.vz) * (1 - Math.exp(-acc * dt));
    let cx = 0; if (W.mode === 'level' && P.state === 'ground') { const ti = tierAtZ(P.z); if (ti >= 0 && ti <= W.T && W.tiers[ti]) cx = W.tiers[ti].conv; }
    const mx = (P.vx + cx) * dt, mz = P.vz * dt;
    if (canStand(P.x + mx, P.z, gCur)) P.x += mx; else P.vx *= .5;
    const g2 = groundAt(P.x, P.z);
    if (canStand(P.x, P.z + mz, g2)) P.z += mz; else P.vz *= .5;
    // tilt slide: can push you off the edge
    if (P.slideX || P.slideZ) { const sx = P.x + P.slideX * dt, sz = P.z + P.slideZ * dt; const gs = groundAt(sx, sz); if (gs <= P.y + .3 && !(BOSS && BOSS.block && BOSS.block(sx, sz))) { P.x = sx; P.z = sz; } }
    if (m > .12) { const tf = Math.atan2(inp.x, inp.z); let d = tf - P.face; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; if (P.aimT <= 0) P.face += d * (1 - Math.exp(-dt * 14)); }
    P.aimT -= dt;
    const g = groundAt(P.x, P.z);
    if (P.state === 'ground') {
      if (g < P.y - .6) { P.state = 'air'; P.vy = 0; P.coyote = .1; }
      else P.y = g;
      if (P.state === 'ground') P.coyote = .1;
    }
    if (P.state !== 'ground') P.coyote -= dt;
    if (IN.jump > 0 && (P.state === 'ground' || P.coyote > 0)) { P.state = 'air'; P.vy = 8.6; IN.jump = 0; P.coyote = 0; sfx('jump'); PT.burst(P.x, P.y + .05, P.z, 6, 2, .3, .2, 0x3dffd0, undefined, 0); }
    if (P.state === 'air') {
      P.vy -= G * dt; P.y += P.vy * dt;
      if (P.y <= g && P.vy <= 0) { P.y = g; P.state = 'ground'; P.vy = 0; sfx('land'); }
      if (P.y < -9) { die('fall'); return; }
    }
    // ladders
    if (W.mode === 'level' && P.state === 'ground') {
      const ti = tierAtZ(P.z);
      for (const l of W.ladders) {
        if (l.broken || Math.abs(P.x - l.x) > .6) continue;
        const zw = W.tiers[l.i].z1;
        if (l.i === ti && inp.z < -.45 && P.z - zw < 1.0) { P.state = 'climb'; P.lad = l; P.vx = P.vz = 0; break; }
        if (l.i + 1 === ti && inp.z > .45 && zw - P.z < 1.0) { P.state = 'climb'; P.lad = l; P.z = zw + .32; P.y -= .05; P.vx = P.vz = 0; break; }
      }
    }
    // pits
    if (P.state === 'ground') for (const p of W.pits) if (dist2(P.x, P.z, p.x, p.z) < (p.r - .12) ** 2 && Math.abs(P.y - p.y) < .3) { die('fire'); return; }
    if (P.state === 'ground' && W.mode === 'level') { const sp = onSpikes(P.x, P.z, .12); if (sp && Math.abs(P.y - sp.y) < .3) { die('spike'); return; } }
    const hs = Math.hypot(P.vx, P.vz) / 4.6;
    P.walk = lerp(P.walk, P.state === 'ground' ? hs : 0, 1 - Math.exp(-dt * 10));
    animHuman(SIS, dt, { walk: P.walk, air: P.state === 'air', shield: P.shielding, shoot: P.aimT > 0, accel: hs });
  }
  // fire
  if ((P.armed > 0 || (BOSS && BOSS.armed)) && inp.fire && P.fireCD <= 0 && P.state !== 'climb') shoot();
  GUN.visible = P.armed > 0 || !!(BOSS && BOSS.armed);
  // pickups
  for (const pk of W.pickups) if (!pk.taken && dist2(P.x, P.z, pk.x, pk.z) < 1 && Math.abs(P.y - pk.y) < 1) {
    pk.taken = true; pk.mesh.visible = false; P.armed = 7; sfx('pickup'); addScore(200, pk, 'BLASTER!'); haptic(20);
    PT.burst(pk.x, pk.y + 1, pk.z, 30, 5, .7, .4, 0xff3d8b, 0xffd23d, -2);
    if (Math.random() < .5) say('sis', line('sisWeapon')); else say('dan', line('danWeapon'));
  }
  SIS.position.set(P.x, P.y, P.z);
  let d = P.face - SIS.rotation.y; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
  SIS.rotation.y += d * (1 - Math.exp(-dt * 18));
  SIS.visible = P.inv <= 0 || Math.sin(P.inv * 30) > -.3;
}
function shoot() {
  P.fireCD = .15; RUN.shots++;
  // auto-aim: nearest threat, favoring the facing direction
  const hx = P.x, hy = P.y + 1.1, hz = P.z;
  const fx = Math.sin(P.face), fz = Math.cos(P.face);
  let best = null, bs = 1e9;
  const consider = (x, y, z, w = 1) => {
    const dx = x - hx, dz = z - hz, d = Math.hypot(dx, dz); if (d > 14 || d < .3) return;
    const dot = (dx * fx + dz * fz) / d; const score = d * (1.6 - dot) / w;
    if (score < bs) { bs = score; best = [x, y, z]; }
  };
  W.balls.forEach(b => consider(b.x, b.y, b.z));
  W.flames.forEach(f => consider(f.x, f.y, f.z, 1.3));
  if (BOSS && BOSS.aimPoint) { const a = BOSS.aimPoint(); if (a) consider(a.x, a.y, a.z, 2.2); }
  let dx, dy, dz;
  if (best) { dx = best[0] - hx; dy = best[1] - hy; dz = best[2] - hz; } else { dx = fx; dy = 0; dz = fz; }
  const l = Math.hypot(dx, dy, dz) || 1, sp = 28;
  P.face = Math.atan2(dx, dz); P.aimT = .35;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, .7), glowMat(0xff6ab0));
  mesh.position.set(hx + dx / l * .5, hy, hz + dz / l * .5); mesh.lookAt(mesh.position.x + dx, mesh.position.y + dy, mesh.position.z + dz);
  W.root.add(mesh);
  W.bolts.push({ x: mesh.position.x, y: hy, z: mesh.position.z, vx: dx / l * sp, vy: dy / l * sp, vz: dz / l * sp, life: .6, mesh });
  sfx('shoot');
  if (Math.random() < .04) say('dan', line('danShoot'));
}
function stepBolts(dt) {
  for (const b of W.bolts) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt;
    b.mesh.position.set(b.x, b.y, b.z);
    PT.emit(b.x, b.y, b.z, 0, 0, 0, .18, .25, 0xff3d8b, 0x8a1aff);
    let hit = false;
    for (const ball of W.balls) if (!ball.dead && dist2(b.x, b.z, ball.x, ball.z) < (ball.r + .3) ** 2 && Math.abs(b.y - ball.y) < ball.r + .5) { hitBall(ball); hit = true; break; }
    if (!hit) for (const f of W.flames) if (!f.dead && dist2(b.x, b.z, f.x, f.z) < .45 && Math.abs(b.y - f.y) < .9) { killFlame(f); hit = true; break; }
    if (!hit && BOSS && BOSS.boltHit && BOSS.boltHit(b)) hit = true;
    if (!hit && groundAt(b.x, b.z) > b.y) hit = true;
    if (hit || b.life <= 0) { b.dead = true; W.root.remove(b.mesh); if (hit) PT.burst(b.x, b.y, b.z, 8, 4, .3, .25, 0xff6ab0); }
  }
  W.bolts = W.bolts.filter(b => !b.dead);
}
function hitBall(b) {
  if (b.type === 'bomb') { explode(b); addScore(300, b); return; }
  b.hp--; sfx('clank');
  if (b.hp > 0) { PT.burst(b.x, b.y, b.z, 6, 3, .3, .25, 0xffd23d); return; }
  shatter(b); addScore(300, b);
}
function shatter(b) {
  removeBall(b); sfx('shatter');
  PT.burst(b.x, b.y, b.z, 26, 6, .7, .35, b.mesh.userData.col, W.theme.line, -8);
}
function killFlame(f) { f.dead = true; W.root.remove(f.mesh); PT.burst(f.x, f.y, f.z, 30, 5, .6, .5, 0xffd23d, 0xff2200, 2); sfx('shatter'); addScore(500, f); }
function explode(b) {
  removeBall(b); sfx('boom'); camShake(.6); flash(.25, '#ff7a3d');
  PT.burst(b.x, b.y, b.z, 70, 9, 1, .7, 0xffd23d, 0xff2200, -3);
  PT.burst(b.x, b.y, b.z, 30, 4, 1.4, 1.1, 0xff6a1a, 0x200000, 2);
  const ring = spawnRing(b.x, b.z, b.y - b.r, 12, 0xffa13d, 2.6); ring.harmless = true;
  for (const o of W.balls) if (!o.dead && dist2(o.x, o.z, b.x, b.z) < 6.5 && Math.abs(o.y - b.y) < 2.5) { if (o.type === 'bomb') { o.fuse = Math.min(o.fuse, .12); } else shatter(o); }
  for (const f of W.flames) if (!f.dead && dist2(f.x, f.z, b.x, b.z) < 6.5) killFlame(f);
  if (STATE === 'play' && P.state !== 'dead' && dist2(P.x, P.z, b.x, b.z) < 5.3 && Math.abs(P.y - b.y) < 2.5) { if (P.shielding) { P.shieldE = Math.max(0, P.shieldE - .4); } else if (P.inv <= 0) die('boom'); }
}
function die(reason) {
  if (P.state === 'dead' || STATE !== 'play') return;
  P.state = 'dead'; P.deadT = 0; P.fallDeath = reason === 'fall'; P.vy = 0; RUN.deaths++;
  sfx('hurt'); camShake(.5); flash(.35, '#ff2a4a'); haptic(60);
  PT.burst(P.x, P.y + 1, P.z, 50, 6, 1, .35, 0x3dffd0, 0xff3d8b, -6);
  if (reason === 'spike') { P.y += .25; PT.burst(P.x, P.y + .3, P.z, 24, 4, .6, .3, 0xd8dde8, 0xff2a4a, -8); }
  if (reason === 'fire') PT.burst(P.x, P.y + .5, P.z, 40, 4, 1, .6, 0xffd23d, 0xff2200, 3);
  SHIELD.visible = false;
  if (reason === 'spike' && Math.random() < .6) { setTimeout(() => say('dan', line('danSpike')), 350); return; }
  setTimeout(() => { if (Math.random() < .7) say('dan', line('danDeath')); else say('sis', line('sisDeath')); }, 350);
}
function afterDeath() {
  RUN.lives--;
  if (RUN.lives < 0) { gameOver(); return; }
  W.balls.forEach(b => removeBall(b)); W.balls = [];
  W.flames.forEach(f => W.root.remove(f.mesh)); W.flames = [];
  W.rings.forEach(r => W.root.remove(r.mesh)); W.rings = [];
  if (BOSS) { BOSS.respawn && BOSS.respawn(); resetPlayer(BOSS.spawn.x, BOSS.spawn.z); }
  else { resetPlayer(P.spawn.x, P.spawn.z); RB.t = 0; RB.next = 2; RB.mode = 'idle'; W.gaps.forEach(g => { g.state = 'solid'; g.t = 0; g.mesh.visible = true; g.mesh.position.copy(g.home); }); }
  SIS.visible = true;
  hud();
}

/* ---------- level play ---------- */
function addCheckpoints() {
  W.checkpoints = [];
  for (let i = 5; i < W.T - 1; i += 5) {
    const l = W.ladders.find(l => l.i === i - 1 && !l.broken) || W.ladders.find(l => l.i === i - 1);
    const s = W.stairs.find(s => s.i === i - 1);
    const x = l ? l.x : s ? (s.x0 + s.x1) / 2 : 0, tr = W.tiers[i], z = tr.z0 - .9;
    const g = new THREE.Group(); g.position.set(x + .9, tr.y, z);
    g.add(lines([0, 0, 0, 0, 2.2, 0], 0xffffff));
    const flag = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 2.2, 0, 0, 1.6, 0, .8, 1.9, 0], 3)), glowMat(0xff3d8b)); flag.material.side = THREE.DoubleSide;
    g.add(flag); W.geo.add(g);
    W.checkpoints.push({ i, x, z, y: tr.y, flag, hit: false });
  }
}
function weightedType(types) { let r = Math.random(), acc = 0; for (const k in types) { acc += types[k]; if (r <= acc) return k; } return 'normal'; }
function updateRobotLevel(dt) {
  RB.t += dt; RB.levelT += dt;
  const st = STG;
  let interval = st.interval * (RB.levelT > 60 ? .8 : 1);
  if (RB.mode === 'idle') { ST.robot.mode = 'idle'; ST.robot.k = 0; if (RB.t > RB.next) { RB.mode = 'wind'; RB.k = 0; sfx('servo'); } }
  else if (RB.mode === 'wind') { RB.k = Math.min(1, RB.k + dt / .6); ST.robot.mode = 'wind'; ST.robot.k = RB.k; if (RB.k >= 1) { RB.mode = 'throw'; RB.k = 0; RB.released = false; } }
  else if (RB.mode === 'throw') {
    RB.k = Math.min(1, RB.k + dt / .32); ST.robot.mode = 'throw'; ST.robot.k = RB.k;
    if (RB.k > .45 && !RB.released) {
      RB.released = true;
      const hp = W.root.worldToLocal(ROBOT.userData.rig.aR.hand.getWorldPosition(new THREE.Vector3()));
      const type = weightedType(st.types);
      const T = W.tiers[W.T];
      const pt = tierAtZ(P.z), r = Math.random();
      if (r < (st.lob || 0) && pt >= 0 && pt < W.T - 1 && P.state !== 'dead') { // lob onto the player's ledge (red ring warns)
        const tz = clamp(P.z + rand(-1.5, .5), W.tiers[pt].z1 + .6, W.tiers[pt].z0 - .6), tx = clamp(P.x + rand(-2.5, 2.5), -W.hw + 1, W.hw - 1);
        throwAt(type, hp, tx, tz, 1.2 + (W.T - pt) * .09);
      } else if (r < (st.lob || 0) + st.wild) { const b = spawnBall(type, hp.x, hp.y, hp.z, (P.x - hp.x) * .25, 3, 8.5); b.drift = 3.5; b.wild = true; }
      else spawnBall(type, hp.x, hp.y, hp.z, T.dir * rand(1.8, 3.4), 2.5, rand(1.8, 2.6));
      if (Math.random() < (st.dbl || 0)) spawnBall(weightedType(st.types), hp.x, hp.y, hp.z, -T.dir * rand(1.8, 3.4), 3, rand(1.8, 2.6));
      sfx('robot');
    }
    if (RB.k >= 1) { RB.mode = 'idle'; RB.t = 0; RB.next = interval * rand(.75, 1.25); }
  }
  // debris rain (final climb)
  if (st.debris) {
    RB.debT = (RB.debT || 0) + dt;
    if (RB.debT > st.debris) { RB.debT = 0; const x = clamp(P.x + rand(-3, 3), -W.hw + 1, W.hw - 1), z = P.z - rand(1, 6); spawnBall('debris', x, P.y + 16, z, 0, -2, rand(0, 1)); }
  }
}
const ballCtx = {
  ballMax: 5.5, ladderP: .25, playerY: 0,
  onLand(b) { if (b.type === 'debris') { camShake(.2); } },
  split(b) {
    removeBall(b); PT.burst(b.x, b.y, b.z, 16, 4, .5, .3, 0x7dff6a); sfx('shatter');
    spawnBall('small', b.x, b.y, b.z, 4, 3, b.vz + 1, { onGround: false }); spawnBall('small', b.x, b.y, b.z, -4, 3, b.vz + 1, { onGround: false });
  },
  ignite(b, p) {
    removeBall(b); sfx('ignite'); spawnFlame(p.x, p.y, p.z); camShake(.15);
    if (Math.random() < .5) setTimeout(() => { if (Math.random() < .5) say('dan', line('danFlame')); else say('sis', line('sisFlame')); }, 200);
  },
  explode(b) { explode(b); },
  combo(a, c) {
    const keep = a.deflect > 0 ? a : c, other = keep === a ? c : a;
    RUN.combo++; RUN.comboT = 3;
    const pts = 500 * RUN.combo;
    if (other.type === 'bomb') explode(other); else shatter(other);
    if (keep.type === 'bomb') explode(keep); else shatter(keep);
    addScore(pts, keep, 'COMBO ×' + RUN.combo + '  +' + pts); haptic(25);
    if (RUN.combo >= 2 && Math.random() < .6) say('sis', line('sisCombo'));
    if (BOSS && BOSS.onCombo) BOSS.onCombo(keep);
  },
};
function playerHits(dt) {
  if (P.state === 'dead') return;
  const feet = P.y, head = P.y + (P.state === 'climb' ? 1.5 : 1.65);
  for (const b of W.balls) {
    if (b.dead) continue;
    const d = Math.sqrt(dist2(P.x, P.z, b.x, b.z));
    const vert = b.y + b.r * .75 > feet && b.y - b.r < head;
    if (P.shielding && d < 1.05 + b.r && b.y - b.r < P.y + 2 && b.y + b.r > P.y - .2) { deflect(b); continue; }
    if (d < b.r + .36 && vert) { if (P.inv <= 0) { die('ball'); return; } continue; }
    if (!b.jumped && P.state === 'air' && d < b.r + .75 && feet > b.y + b.r * .4) { b.jumped = true; addScore(100, { x: P.x, y: P.y + 2, z: P.z }, 'NICE +100'); sfx('nice'); if (Math.random() < .25) say('dan', line('danMiss')); }
    if (!b.nm && d < b.r + 1 && d > b.r + .3 && !vert === false && P.state === 'ground') { b.nm = true; if (Math.random() < .2) say('sis', line('sisMiss')); haptic(10); }
  }
  for (const f of W.flames) if (!f.dead && dist2(P.x, P.z, f.x, f.z) < .42 && Math.abs(P.y + .8 - f.y) < 1.1) {
    if (P.shielding) { const d = Math.sqrt(dist2(P.x, P.z, f.x, f.z)) || 1; f.x += (f.x - P.x) / d * 1.5; f.z += (f.z - P.z) / d * 1.5; f.life -= 3; sfx('deflect'); }
    else if (P.inv <= 0) { die('fire'); return; }
  }
  if (BOSS && BOSS.hitsPlayer && P.inv <= 0 && BOSS.hitsPlayer()) die('boss');
  for (const r of W.rings) if (!r.harmless && !r.hit) {
    const d = Math.sqrt(dist2(P.x, P.z, r.x, r.z));
    if (Math.abs(d - r.r) < .35 && P.y - r.y < r.h) { r.hit = true; if (P.shielding) { P.shieldE = Math.max(0, P.shieldE - .35); sfx('deflect'); } else if (P.inv <= 0) { die('ring'); return; } }
  }
}
function deflect(b) {
  if (b.deflect > 0) return;
  let nx = b.x - P.x, nz = b.z - P.z; const d = Math.hypot(nx, nz) || 1; nx /= d; nz /= d;
  sfx('deflect'); haptic(15); P.shieldE = Math.max(0, P.shieldE - .15);
  PT.burst(b.x, b.y, b.z, 14, 5, .4, .3, 0x58b8ff, 0xffffff, -4);
  if (b.type === 'bomb') { explode(b); return; }
  if (b.type === 'heavy') { b.vx = nx * 3; b.vz = nz * 3; b.x = P.x + nx * (1.1 + b.r); b.z = P.z + nz * (1.1 + b.r); return; }
  let tx = nx, tz = nz, sp = 12;
  if (BOSS && BOSS.deflectTarget) { const t = BOSS.deflectTarget(b); if (t) { tx = t.x - b.x; tz = t.z - b.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; sp = 13; } }
  b.vx = tx * sp; b.vz = tz * sp; b.vy = 2.5; b.onGround = false; b.deflect = 2.2; b.x = P.x + nx * (1.15 + b.r); b.z = P.z + nz * (1.15 + b.r);
  RUN.combo = RUN.comboT > 0 ? RUN.combo : 0;
  addScore(50, b, 'BLOCK');
}

/* gaps / bridges */
function updateBridges(dt) {
  for (const g of W.gaps) {
    const on = P.state !== 'dead' && P.state !== 'climb' && tierAtZ(P.z) === g.i && P.x > g.x0 - .1 && P.x < g.x1 + .1 && Math.abs(P.z - g.zc) < .8 && Math.abs(P.y - W.tiers[g.i].y) < .2;
    if (g.state === 'solid' && on) { g.state = 'shake'; g.t = 0; sfx('crumble'); }
    if (g.state === 'shake') { g.t += dt; g.mesh.position.set(g.home.x + rand(-.05, .05), g.home.y + rand(-.03, .03), g.home.z); if (g.t > .75) { g.state = 'gone'; g.t = 0; sfx('crumble'); PT.burst(g.home.x, g.home.y, g.home.z, 24, 3, .8, .3, 0xffd23d, 0x553300, -10); } }
    if (g.state === 'gone') { g.t += dt; g.mesh.position.y = g.home.y - g.t * g.t * 12; g.mesh.visible = g.t < 1.2; if (g.t > 4.5) { g.state = 'solid'; g.mesh.visible = true; g.mesh.position.copy(g.home); PT.burst(g.home.x, g.home.y, g.home.z, 20, 2, .5, .3, 0xffd23d); } }
  }
}

function updateDanIdle(dt) {
  const s = ST.dan; s.flexT = (s.flexT || 0) + dt; s.talkT = Math.max(0, (s.talkT || 0) - dt);
  const flex = (s.flexT % 9) > 7;
  animHuman(DAN, dt, { flex, talk: s.talkT > 0, dangle: s.dangle, point: s.point });
}

function updatePlay(dt) {
  const inp = readInput();
  RUN.time += dt;
  ballCtx.playerY = P.y; ballCtx.ballMax = STG.ballMax || 6; ballCtx.ladderP = STG.ladderP || .3;
  updatePlayer(dt, inp);
  if (STATE !== 'play') return;
  if (BOSS) BOSS.update(dt); else updateRobotLevel(dt);
  stepBalls(dt, ballCtx);
  stepFlames(dt, { x: P.x, z: P.z });
  stepBolts(dt);
  stepRings(dt);
  updateBridges(dt);
  if (P.state !== 'dead') playerHits(dt);
  RUN.comboT -= dt; if (RUN.comboT <= 0) RUN.combo = 0;
  if (!BOSS) {
    RUN.bonusT += dt; if (RUN.bonusT > 2) { RUN.bonusT = 0; RUN.bonus = Math.max(0, RUN.bonus - 100); }
    // chatter
    if (RUN.time - lastChat > rand(9, 14) && P.state !== 'dead') say('dan', line('danIdle'));
    const ti = tierAtZ(P.z);
    if (ti === W.T - 1 && !RUN.closeSaid) { RUN.closeSaid = true; say('dan', line('danClose')); }
    if (ti === W.T && P.state === 'ground') levelComplete();
    for (const c of W.checkpoints || []) if (!c.hit && ti >= c.i && P.state === 'ground') { c.hit = true; P.spawn = { x: c.x, z: c.z }; c.flag.material = glowMat(0x3dffb0); toast('CHECKPOINT', '', 1.2); sfx('pickup'); addScore(500, { x: c.x, y: c.y + 2, z: c.z }, 'CHECKPOINT +500'); }
  }
  W.pickups.forEach(pk => { if (!pk.taken) { pk.mesh.rotation.y += dt * 2; pk.mesh.position.y = pk.y + 1 + Math.sin(RUN.time * 3) * .15; pk.mesh.userData.ring.rotation.z += dt; } });
  ambient(dt);
  followCam(dt);
  hud();
}
function ambient(dt) {
  // fire pit flames
  for (const p of W.pits) if (Math.random() < .6) PT.emit(p.x + rand(-.45, .45), p.y + .1, p.z + rand(-.45, .45), rand(-.2, .2), rand(1.5, 3), rand(-.2, .2), rand(.3, .6), rand(.25, .45), 0xffb13d, 0xff1a00, 0, 1);
  if (W.theme === THEMES.lava && Math.random() < .5) PT.emit(P.x + rand(-8, 8), P.y - 3, P.z + rand(-10, 4), 0, rand(1, 3), 0, 3, .25, 0xff7a1a, 0xff1a00, 0, 0);
  if (W.theme === THEMES.ice && Math.random() < .4) PT.emit(P.x + rand(-8, 8), P.y + 8, P.z + rand(-10, 4), rand(-.5, .5), -1.5, 0, 5, .12, 0xffffff, 0x8aa8ff, 0, 0);
  W.anim.forEach(f => f(dt, RUN.time));
  // beam shimmer
  if (BEAM.parent) { BEAM.userData.cone.material.opacity = .045 + Math.sin(RUN.time * 4) * .02; BEAM.children.forEach((c, i) => { if (i) c.position.y = ((RUN.time * .8 + i * 1.3) % 3.9) + .1; }); }
}

const CAMV = { look: new THREE.Vector3() };
function followCam(dt) {
  const portrait = R.h > R.w;
  let tx, ty, tz, off, look;
  if (BOSS && BOSS.cam) { const c = BOSS.cam(); off = c.off; tx = c.x; ty = c.y; tz = c.z; look = c.look; }
  else {
    tx = P.x * (portrait ? .55 : .3); ty = P.y; tz = P.z;
    if (DAY) { off = portrait ? [3.2, 16.5, 20] : [3.2, 12.5, 17]; look = [0, 2.6, -8]; }
    else { off = portrait ? [0, 13.5, 17.5] : [0, 10.5, 15]; look = [0, 3, -9]; }
  }
  const tp = W.root.localToWorld(_tmpV.set(tx + off[0], ty + off[1], tz + off[2]));
  const tl = W.root.localToWorld(_tmpV2.set(tx + look[0], ty + look[1], tz + look[2]));
  R.cam.position.lerp(tp, 1 - Math.exp(-dt * 5));
  CAMV.look.lerp(tl, 1 - Math.exp(-dt * 6));
  R.cam.lookAt(CAMV.look);
}

/* ---------- HUD ---------- */
let hudCache = {};
function hud() {
  const s = RUN.score.toString().padStart(6, '0');
  if (hudCache.s !== s) { $('hScore').textContent = s; hudCache.s = s; }
  const b = BOSS ? '—' : RUN.bonus; if (hudCache.b !== b) { $('hBonus').textContent = b; hudCache.b = b; }
  const l = Math.max(0, RUN.lives); if (hudCache.l !== l) { $('lives').innerHTML = '<i></i>'.repeat(Math.min(l, 6)); hudCache.l = l; }
  const armed = P.armed > 0 || !!(BOSS && BOSS.armed);
  $('bFire').classList.toggle('hide', !armed);
  $('fireMeter').setAttribute('stroke-dasharray', (BOSS && BOSS.armed ? 100 : P.armed / 7 * 100) + ' 100');
  $('shieldMeter').setAttribute('stroke-dasharray', (P.shieldE * 100) + ' 100');
  $('bShield').style.opacity = P.shieldE < .15 ? .45 : 1;
  if (BOSS) { $('bossFill').style.width = Math.max(0, BOSS.hp / BOSS.maxHp * 100) + '%'; }
}
function showHUD(on) { $('hud').classList.toggle('hide', !on); }
function showCtrl() { $('ctrl').classList.remove('hide'); }
function hideCtrl() { $('ctrl').classList.add('hide'); IN.stickId = null; IN.x = IN.z = 0; IN.shield = IN.fire = false; $('stick').style.opacity = 0; document.querySelectorAll('.cbtn.on').forEach(e => e.classList.remove('on')); }
function setStageHUD() {
  $('hStage').textContent = stageLabel(STG);
  $('hSub').textContent = STG.kind === 'boss' ? '' : STG.name.toUpperCase();
  $('bossbar').classList.toggle('hide', STG.kind !== 'boss');
  if (STG.kind === 'boss') $('bossName').textContent = STG.name.toUpperCase();
}

/* ---------- stage flow ---------- */
function startStage(i, opts = {}) {
  STAGE = i; STG = STAGES[i];
  SAVE.maxStage = Math.max(SAVE.maxStage, i); save();
  hidePanel(); $('menu').classList.add('hide');
  hideBubbles(); RUN.closeSaid = false;
  W.root.rotation.set(0, 0, 0);
  BOSS = null;
  AU.play(STG.song || 'w1');
  const intro = WORLD_INTROS[i];
  const go = () => STG.kind === 'boss' ? startBoss() : startLevel();
  if (intro && !opts.noIntro) { prepStageWorld(); intro(go); } else go();
}
function prepStageWorld() {
  if (STG.kind === 'boss') { BOSS = BOSSES[STG.boss](); BOSS.build(); }
  else { buildLevel(STG); placeLevelCast(); addCheckpoints(); P.spawn = { x: 0, z: -1.6 }; resetPlayer(P.spawn.x, P.spawn.z); }
  STG._prepped = true;
}
function startLevel() {
  if (!STG._prepped || W.mode !== 'level') prepStageWorld();
  STG._prepped = false;
  RUN.bonus = 6000 + STG.world * 2000; RUN.bonusT = 0; RB.t = 0; RB.next = 2.2; RB.mode = 'idle'; RB.levelT = 0; RB.debT = 0;
  setStageHUD(); showHUD(true);
  const s = summitSpots();
  const T = W.tiers[W.T];
  runCine([
    { do: () => { const c = summitCam(); R.cam.position.set(...c[0]); CINE.look.set(...c[1]); } },
    { card: [stageLabel(STG), STG.name], dur: 1.6 },
    { do: () => say('dan', line('danStart')) },
    camTo([P.x * .55, P.y + 13.5, P.z + 17.5], [P.x * .55, P.y + 3, P.z - 9], 3.2, true),
    { do: () => say('sis', line('sisStart')) },
  ], () => { STATE = 'play'; CAMV.look.copy(CINE.look); showCtrl(); $('stickHint').style.opacity = 1; });
}
function startBoss() {
  if (!STG._prepped || !BOSS) { BOSS = BOSSES[STG.boss](); BOSS.build(); }
  STG._prepped = false;
  setStageHUD(); showHUD(true);
  resetPlayer(BOSS.spawn.x, BOSS.spawn.z);
  runCine(BOSS.intro(), () => { STATE = 'play'; CAMV.look.copy(CINE.look); showCtrl(); BOSS.start && BOSS.start(); });
}
function levelComplete() {
  STATE = 'cine';
  hideCtrl(); P.vx = P.vz = 0;
  const bonus = RUN.bonus;
  W.balls.forEach(b => shatter(b)); W.flames.forEach(f => { f.dead = true; W.root.remove(f.mesh); }); W.flames = [];
  const s = summitSpots(), T = W.tiers[W.T];
  const robot = ROBOT, rig = robot.userData.rig;
  let phase = 0, pt = 0;
  sfx('win');
  const final = STG.final;
  runCine([
    { do: () => { ST.sis = {}; animHuman(SIS, .1, {}); } },
    camTo(...summitCam(-1, .5, 0), 1.2),
    { do: () => { phase = 1; pt = 0; sfx('servo'); } },
    { wait: 1.5 },
    { do: () => { grabDanToHand(false); say('dan', line('danGrab')); phase = 2; pt = 0; sfx('thrust'); } },
    (() => { const [cp, cl] = summitCam(-1, 1.2, 1.5); cl[1] += 7.5; return camTo(cp, cl, 2.6, true); })(),
    { do: () => { phase = 3; } },
    { say: ['sis', final ? "Okay. Inside the giant spaceship. Sure. Why not." : line('sisDone')] },
  ], () => {
    hideBubbles();
    if (final) { startStage(STAGE + 1); return; }
    RUN.score += bonus;
    showComplete(bonus);
  });
  CINE.tick = dt => {
    pt += dt;
    if (phase === 1) { // walk to Dan & grab
      const k = Math.min(1, pt / 1.2);
      robot.position.x = lerp(s.robot[0], s.dan[0] - 1.6, k); robot.rotation.y = lerp(0, .9, k);
      ST.robot = { mode: k < 1 ? 'walk' : 'grab', k: clamp((pt - 1.2) / .3, 0, 1) };
    } else if (phase >= 2) { // fly off
      ST.robot = { mode: 'fly' };
      robot.position.y += dt * (2 + pt * 7); robot.position.z -= dt * pt * 2.5; robot.rotation.x = -.2;
      rig.thr.forEach(t => { const p = t.getWorldPosition(_tmpV); W.root.worldToLocal(p); for (let i = 0; i < 3; i++) PT.emit(p.x, p.y - .3, p.z, rand(-.5, .5), -rand(6, 10), rand(-.5, .5), .5, .7, 0xffd23d, 0xff2a00, 0, 1); });
      if (phase === 2) CINE.camFn = () => ({ p: W.root.localToWorld(new THREE.Vector3(robot.position.x - 2, robot.position.y + 1, robot.position.z + 12)), l: W.root.localToWorld(new THREE.Vector3(robot.position.x, robot.position.y + 2, robot.position.z)) });
      camShake(.05);
    }
  };
}

/* ---------- panels ---------- */
function panel(html) { $('panelCard').innerHTML = html; $('panel').classList.remove('hide'); STATE = STATE === 'play' ? 'panel' : STATE; }
function hidePanel() { $('panel').classList.add('hide'); }
function bindBtn(id, fn) { const e = $(id); if (e) e.onclick = ev => { ev.stopPropagation(); AU.init(); sfx('blip'); fn(); }; }
function showComplete(bonus) {
  STATE = 'panel'; showHUD(true); hud();
  if (RUN.score > SAVE.best) { SAVE.best = RUN.score; save(); }
  panel(`<h2>${stageLabel(STG)} CLEAR</h2>
    <div class="stats"><span>Time bonus</span><b>+${bonus}</b><span>Score</span><b>${RUN.score}</b><span>Lives</span><b>${RUN.lives}</b></div>
    <div class="quote"><span class="who">DAN, FROM SOMEWHERE ABOVE</span>"${pick(["You're gonna follow me, right? ...Right?", "Sis! Bring snacks!", "I'm fine! This is fine! Hurry up!", "If you're not here in five minutes I'm telling Mom."])}"</div>
    <div class="row"><button class="btn" id="pNext">Keep climbing</button></div>
    <div class="row" style="margin-top:10px"><button class="btn pink sm" id="pLeave">Leave him</button></div>`);
  bindBtn('pNext', () => startStage(STAGE + 1));
  bindBtn('pLeave', leaveHim);
}
function leaveHim() {
  const steps = [
    'You turn around.', 'You walk home.', 'You order Thai food. The good place. Extra spring rolls.', 'You take a bath. A long one.', 'Nobody says "bro" at you for nine whole hours.', 'It is the best day of your life.'
  ];
  let i = 0;
  const show = () => {
    if (i < steps.length) {
      panel(`<h2 style="color:var(--c2);text-shadow:0 0 10px var(--c2)">MEANWHILE</h2><p style="font-size:18px;min-height:56px;margin:18px 0">${steps[i]}</p><button class="btn pink sm" id="lNext">▸</button>`);
      bindBtn('lNext', () => { i++; show(); }); return;
    }
    sfx('ring'); const iv = setInterval(() => sfx('ring'), 1100);
    panel(`<div id="phone">📱</div><h2 style="color:var(--c3);text-shadow:0 0 10px var(--c3)">MOM CALLING…</h2><p class="mono" style="font-size:12px;color:var(--mut)">Slide to answer (you have no choice)</p><button class="btn gold" id="lAns">Answer</button>`);
    bindBtn('lAns', () => {
      clearInterval(iv);
      panel(`<div class="quote"><span class="who">MOM</span>"Sweetie, why is your brother texting me from a robot?"</div><div class="quote"><span class="who">${N().toUpperCase()}</span>"...Fine."</div><button class="btn" id="lGo">Go get Dan</button>`);
      bindBtn('lGo', () => startStage(STAGE + 1));
    });
  };
  show();
}
function gameOver() {
  STATE = 'panel'; hideCtrl();
  if (RUN.score > SAVE.best) { SAVE.best = RUN.score; save(); }
  panel(`<h2 style="color:var(--c2);text-shadow:0 0 10px var(--c2)">GAME OVER</h2>
    <div class="quote"><span class="who">DAN</span>"${pick(["Tell Mom it was your fault.", "Wow. I'm gonna be up here forever, huh.", "This is the least alpha thing that's ever happened to me."])}"</div>
    <div class="stats"><span>Score</span><b>${RUN.score}</b><span>Best</span><b>${SAVE.best}</b></div>
    <div class="row"><button class="btn" id="gRetry">Retry ${stageLabel(STG).toLowerCase()}</button></div>
    <div class="row" style="margin-top:8px"><button class="btn sm" id="gMenu">Menu</button></div>`);
  bindBtn('gRetry', () => { newRun(); startStage(STAGE, { noIntro: true }); });
  bindBtn('gMenu', toMenu);
}
function pauseGame() {
  if (STATE !== 'play') return;
  STATE = 'pause'; hideCtrl();
  settingsPanel(true);
}
function settingsPanel(inGame) {
  const on = v => v ? 'ON' : 'OFF';
  $('panelCard').innerHTML = `<h2>${inGame ? 'PAUSED' : 'SETTINGS'}</h2>
    <div class="row" style="margin:12px 0"><button class="btn sm" id="sSnd">Sound: ${on(SAVE.sound)}</button><button class="btn sm" id="sMus">Music: ${on(SAVE.music)}</button><button class="btn sm" id="sQ">Quality: ${SAVE.quality.toUpperCase()}</button><button class="btn sm" id="sStyle">Look: ${DAY ? 'STORYBOOK' : 'NEON'}</button></div>
    ${inGame ? `<div class="row"><button class="btn" id="sRes">Resume</button></div><div class="row" style="margin-top:10px"><button class="btn sm" id="sRst">Restart stage</button><button class="btn sm pink" id="sMenu">Quit to menu</button></div>` : `<div class="row"><button class="btn" id="sBack">Back</button></div>`}`;
  $('panel').classList.remove('hide');
  bindBtn('sSnd', () => { SAVE.sound = !SAVE.sound; save(); AU.setVol(); settingsPanel(inGame); });
  bindBtn('sMus', () => { SAVE.music = !SAVE.music; save(); AU.setVol(); settingsPanel(inGame); });
  bindBtn('sStyle', () => { SAVE.style = DAY ? 'neon' : 'day'; save(); location.reload(); });
  bindBtn('sQ', () => { SAVE.quality = SAVE.quality === 'high' ? 'low' : 'high'; save(); R.resize(); settingsPanel(inGame); });
  bindBtn('sRes', () => { hidePanel(); STATE = 'play'; showCtrl(); });
  bindBtn('sRst', () => { hidePanel(); RUN.lives = Math.max(RUN.lives, 0); startStage(STAGE, { noIntro: true }); });
  bindBtn('sMenu', toMenu);
  bindBtn('sBack', () => { hidePanel(); });
}
$('pauseBtn').addEventListener('pointerdown', e => { e.stopPropagation(); pauseGame(); });

/* ---------- menu ---------- */
function newRun() { Object.assign(RUN, { score: 0, lives: 3, nextLife: 20000, combo: 0, comboT: 0, shots: 0, deaths: 0 }); }
function toMenu() {
  hidePanel(); hideCtrl(); showHUD(false); hideBubbles(); BOSS = null;
  if (STATE === 'cine') { $('cine').classList.remove('on'); $('skip').classList.add('hide'); }
  STATE = 'menu';
  STG = STAGES[0]; buildLevel(STAGES[0]); placeLevelCast(); resetPlayer(0, -1.6); P.inv = 0;
  $('menu').classList.remove('hide');
  $('nameIn').value = SAVE.name || '';
  const cont = SAVE.maxStage > 0;
  $('mCont').classList.toggle('hide', !cont);
  if (cont) $('mCont').textContent = 'Continue · ' + stageLabel(STAGES[SAVE.maxStage]).toLowerCase();
  $('mBest').textContent = SAVE.best ? 'BEST ' + SAVE.best : '';
  AU.play('menu');
}
$('nameIn').addEventListener('input', e => { SAVE.name = e.target.value.replace(/[<>&"]/g, '').slice(0, 12); save(); });
bindBtn('mPlay', () => { newRun(); startStage(0); });
bindBtn('mCont', () => { newRun(); startStage(SAVE.maxStage); });
bindBtn('mLevels', () => {
  let h = '<h2>LEVELS</h2><div id="levels">';
  STAGES.forEach((s, i) => { h += `<button data-i="${i}" class="${s.kind === 'boss' ? 'boss' : ''}" ${i > SAVE.maxStage ? 'disabled' : ''}>${s.kind === 'boss' ? (s.boss === 'core' ? '★' : 'B' + Math.ceil(i / 4)) : (s.final ? 'F' : s.n)}</button>`; });
  h += '</div><p class="mono" style="font-size:11px;color:var(--mut)">B = boss · F = the mothership · ★ = final boss</p><div class="row"><button class="btn sm" id="lvBack">Back</button></div>';
  $('panelCard').innerHTML = h; $('panel').classList.remove('hide');
  $('panelCard').querySelectorAll('#levels button').forEach(b => b.onclick = () => { sfx('blip'); newRun(); startStage(+b.dataset.i); });
  bindBtn('lvBack', hidePanel);
});
bindBtn('mHow', () => {
  $('panelCard').innerHTML = `<h2>HOW TO PLAY</h2><div class="help">
    <p>Your brother <b>Dan</b> has been taken by a robot. Mom says you have to get him back. Climb the hill and reach the top.</p>
    <p><b>Move</b>: drag anywhere on the left side of the screen. Push up at a ladder to climb it.</p>
    <p><b>Jump</b>: the big button, or tap the right side of the screen. Jump over balls for points.</p>
    <p><b>Shield</b>: hold it to bounce balls away. A bounced ball that hits another ball gives you a <b>combo</b>.</p>
    <p><b>Blaster</b>: pick one up and a FIRE button appears. It aims for you.</p>
    <p>Balls that roll into <b>fire pits</b> turn into flames that chase you. Red rings show where a falling ball will land. Bridges fall apart once you step on them. <b>Spike pits</b> cut across some tiers: jump them. Ladders and stairs switch sides as you climb, and some stairs run sideways along the wall.</p>
    <p>There's a boss every three levels.</p>
    <p class="mono" style="font-size:11px;color:var(--mut)">Keyboard: WASD/arrows · Space jump · Shift/K shield · J/F fire · Esc pause</p>
  </div><div class="row"><button class="btn sm" id="hBack">Got it</button></div>`;
  $('panel').classList.remove('hide'); bindBtn('hBack', hidePanel);
});
bindBtn('mSet', () => settingsPanel(false));

function updateMenu(dt) {
  RUN.time += dt;
  const T = W.tiers[W.T], s = summitSpots(), t = RUN.time * .12;
  const cx = Math.sin(t) * 11, cz = T.z1 + 9 + Math.cos(t) * 5;
  R.cam.position.lerp(_tmpV.set(cx, T.y + 5.5 + Math.sin(t * 1.7), cz + 4), 1 - Math.exp(-dt * 2));
  CAMV.look.lerp(_tmpV2.set(s.robot[0] + 1, T.y + 1.5, T.z1 + 1.5), 1 - Math.exp(-dt * 2)); R.cam.lookAt(CAMV.look);
  RB.t += dt;
  if (RB.t > 3.2) { RB.t = 0; const hp = W.root.worldToLocal(ROBOT.userData.rig.aR.hand.getWorldPosition(new THREE.Vector3())); spawnBall('normal', hp.x, hp.y, hp.z, W.tiers[W.T].dir * 2, 2.5, 2.2); }
  ST.robot = { mode: RB.t > 2.4 ? 'wind' : 'idle', k: clamp((RB.t - 2.4) / .6, 0, 1) };
  stepBalls(dt, ballCtx); stepFlames(dt, { x: 0, z: 0 }); ambient(dt);
  animHuman(SIS, dt, {});
}

/* ---------- main loop ---------- */
let last = performance.now(), fpsAcc = 0, fpsN = 0, lowCheck = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (STATE === 'pause' || STATE === 'boot') { R.draw(); return; }
  if (STATE === 'play') updatePlay(dt);
  else if (STATE === 'menu') updateMenu(dt);
  else if (STATE === 'cine') {
    RUN.time += dt;
    if (CINE.tick) CINE.tick(dt);
    if (BOSS && BOSS.cineTick) BOSS.cineTick(dt);
    stepBalls(dt, ballCtx); stepFlames(dt, { x: P.x, z: P.z }); stepRings(dt); ambient(dt);
    if (P.state !== 'dead') animHuman(SIS, dt, ST.sis || {});
    updateCine(dt);
  } else if (STATE === 'panel') { RUN.time += dt; ambient(dt); }
  if (STATE !== 'cine') CINE.tick = null;
  updateDanIdle(dt);
  animRobot(ROBOT, dt, ST.robot);
  if (ALPHA && ALPHA.parent && BOSS && BOSS.animAlpha) BOSS.animAlpha(dt);
  PT.update(dt);
  updateBubbles(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
  // camera shake
  if (R.shake > 0) { R.shake = Math.max(0, R.shake - dt * 1.6); const a = R.shake * R.shake * .6; R.cam.position.x += rand(-a, a); R.cam.position.y += rand(-a, a); }
  BG.update(dt, R.cam, BOSS && BOSS.sunAt ? BOSS.sunAt() : sunAt());
  R.draw();
  // auto quality
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 3) { const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; if (fps < 38 && SAVE.quality === 'high' && ++lowCheck >= 2) { SAVE.quality = 'low'; save(); R.resize(); } }
}
function sunAt() {
  if (W.mode !== 'level' || !W.tiers.length) return { x: 0, y: 30, z: -200, gridY: -34 };
  const T = W.tiers[W.T];
  return { x: 0, y: T.y + 26, z: T.z1 - 190, gridY: -34, mtnY: T.y - 30 };
}
function boot() {
  $('loading').classList.add('hide');
  STATE = 'menu';
  const qs = new URLSearchParams(location.search);
  toMenu();
  if (qs.has('stage')) { newRun(); startStage(+qs.get('stage'), { noIntro: qs.has('nointro') }); if (qs.has('skip')) setTimeout(skipCine, 50); }
  requestAnimationFrame(frame);
}
addEventListener('load', boot);
window.__ugh = { W, P, RUN, STAGES, startStage, skipCine, get STATE() { return STATE; }, IN, die, get BOSS() { return BOSS; } };
