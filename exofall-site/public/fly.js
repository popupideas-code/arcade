// The race at the top of the page. Each world's patch falls 100 meters under real gravity, and holding a world fires its engine.
const HEIGHT = 100, SOFT = 3;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = id => document.getElementById(id);
const clock = t => t >= 60 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : `${t.toFixed(1)} s`;
const speed = v => `${v.toFixed(v < 10 ? 1 : 0)} m/s`;
const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const rand = (a, b) => a + Math.random() * (b - a);

const list = document.querySelector('.worlds'), canvas = $('sparks'), ctx = canvas.getContext('2d');
const say = $('say'), closing = $('phobos'), closingText = closing.textContent, go = $('go');
const ships = [...list.children].map(el => ({
  el, g: +el.dataset.g, name: el.dataset.name, dust: el.dataset.dust, sky: el.querySelector('.sky'), patch: el.querySelector('.ship'),
  main: el.querySelector('.t'), note: el.querySelector('.v'), state: 'ready', h: HEIGHT, v: 0, t: 0, spin: 0, burn: false, box: null,
}));
const phobos = ships[0];
const tell = detail => document.dispatchEvent(new CustomEvent('exofall', { detail: { ...detail, left: ships.filter(q => q.state === 'falling').length } }));   // show.js makes the sounds
let bits = [], frame = 0, last = 0, scale = 1, seen = true;

function measure() {
  const r = list.getBoundingClientRect(), tall = ships[0].sky.offsetHeight;
  scale = Math.min(2, devicePixelRatio || 1);
  canvas.width = r.width * scale; canvas.height = tall * scale;
  canvas.style.height = `${tall}px`;
  for (const s of ships) {
    const track = s.sky.querySelector('.track');
    s.box = { x: s.el.offsetLeft, w: s.el.offsetWidth, top: track.offsetTop, tall: track.offsetHeight, size: s.patch.offsetWidth };
  }
}

function place(s) {
  s.el.style.setProperty('--fall', 1 - s.h / HEIGHT);
  s.patch.style.setProperty('--spin', `${s.spin}deg`);
}

function lift(s) {
  Object.assign(s, { state: 'ready', h: HEIGHT, v: 0, t: 0, spin: 0, burn: false });
  s.el.classList.remove('soft', 'hard', 'burn', 'falling');
  put(s.main, '100 m'); put(s.note, 'ready');
  place(s);
}

function release(s) {
  lift(s);
  s.state = 'falling';
  s.el.classList.add('falling');
  if (calm.matches) { s.v = Math.sqrt(2 * s.g * HEIGHT); s.t = Math.sqrt(2 * HEIGHT / s.g); s.h = 0; land(s); return; }
  run();
}

function land(s) {
  const soft = s.v <= SOFT, b = s.box;
  s.h = 0; s.burn = false; s.spin = 0; s.state = 'down';
  s.el.classList.remove('burn', 'falling');
  tell({ type: 'burn', burning: ships.some(q => q.burn) });
  s.el.classList.add(soft ? 'soft' : 'hard');
  put(s.main, soft ? 'Gold!' : `Hit at ${speed(s.v)}`);
  put(s.note, soft ? `${speed(s.v)}, ${clock(s.t)}` : `after ${clock(s.t)}`);
  place(s);
  if (!calm.matches) {
    const x = b.x + b.w / 2, y = b.top + b.tall, n = soft ? 26 : Math.min(110, 30 + s.v * 2);
    // Dust flies off at real speeds and falls back under this world's own gravity.
    for (let i = 0; i < n; i++) { const a = rand(0.08, Math.PI - 0.08), v = rand(0.3, 1) * Math.min(16, 1 + s.v * 0.45); bits.push({ s, x: x + rand(-12, 12), y, vx: Math.cos(a) * v * 1.5, vy: -Math.sin(a) * v, r: rand(0.8, soft ? 2 : 3.2), c: s.dust, life: rand(2, 6), t: 0, dust: true }); }
    if (soft) for (let i = 0; i < 34; i++) { const a = rand(0, 6.28), v = rand(30, 120); bits.push({ s, x, y: y - b.size / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(1, 2.4), c: i % 3 ? '#ffd23d' : '#fff3e2', life: rand(0.5, 1.1), t: 0 }); }
    else if (s.v > 10) bits.push({ s, x, y, ring: true, life: 0.5, t: 0, c: s.dust });
  }
  report(s, soft);
  tell({ type: 'land', name: s.name, soft, speed: s.v });
}

function report(s, soft) {
  const down = ships.filter(q => q.state === 'down'), gold = down.filter(q => q.el.classList.contains('soft'));
  if (gold.length === ships.length) put(say, 'Six for six. Every patch is gold, and nobody got a scratch. You’re ready for the real thing.');
  else if (s === phobos && soft) put(say, `Phobos is down after ${clock(s.t)}, at walking pace. Its gravity is so weak that it’s hard to land badly.`);
  else if (soft) put(say, `${s.name}: a soft landing at ${speed(s.v)}. That patch is gold.`);
  else if (down.length === 5 && phobos.state === 'falling') put(say, 'Five down. Phobos pulls so weakly that its patch needs over three minutes to fall. Keep reading, it’ll get there.');
  else put(say, `${s.name}: ${speed(s.v)} at the ground${s.g > 8 ? ', faster than a car on the highway' : ''}. Press it to try again, and hold to fire the engine.`);
}

function flames(s, dt) {
  const b = s.box, x = b.x + b.w / 2, y = b.top + (1 - s.h / HEIGHT) * b.tall - b.size * 0.06;
  s.owe = (s.owe || 0) + dt * 130;
  while (s.owe > 1) {
    s.owe--;
    bits.push({ s, x: x + rand(-5, 5) * b.size / 70, y, vx: rand(-16, 16), vy: rand(130, 260), r: rand(1.6, 4.4) * b.size / 70, c: Math.random() < 0.4 ? '#d9fffa' : '#25e0c8', life: rand(0.14, 0.38), t: 0, glow: true });
  }
}

function draw(dt) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  bits = bits.filter(p => (p.t += dt) < p.life);
  for (const s of ships) {
    const mine = bits.filter(p => p.s === s), b = s.box, floor = b.top + b.tall, px = b.tall / HEIGHT;
    if (!mine.length) continue;
    ctx.save(); ctx.beginPath(); ctx.rect(b.x, 0, b.w, canvas.height); ctx.clip();
    for (const p of mine) {
      const left = 1 - p.t / p.life;
      if (p.ring) { ctx.globalAlpha = left * 0.8; ctx.strokeStyle = p.c; ctx.lineWidth = 3 * left; ctx.beginPath(); ctx.ellipse(p.x, p.y, (1 - left) * b.w * 0.7, (1 - left) * b.w * 0.16, 0, 0, 6.29); ctx.stroke(); continue; }
      if (p.dust) { p.vy += s.g * dt; p.x += p.vx * px * dt; p.y += p.vy * px * dt; if (p.y > floor + p.r * 5 && p.vy > 0) { p.life = 0; continue; } }
      else { p.x += p.vx * dt; p.y += p.vy * dt; if (p.glow && p.y > floor) { p.y = floor; p.vx = (p.vx < 0 ? -1 : 1) * rand(60, 150); p.vy = 0; } }
      ctx.globalCompositeOperation = p.glow ? 'lighter' : 'source-over';
      ctx.globalAlpha = p.dust ? Math.min(1, left * 2) * 0.85 : left;
      ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.glow ? 0.4 + left : 1), 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }
}

function step(s, dt) {
  const push = s.burn ? Math.max(3 * s.g, 0.8) : 0;
  s.v += (s.g - push) * dt; s.h -= s.v * dt; s.t += dt;
  if (s.h > HEIGHT) { s.h = HEIGHT; s.v = Math.max(0, s.v); }
  if (s.h <= 0) { s.v = Math.max(0, s.v); land(s); return; }
  // A tumble while falling, which the engine steadies.
  if (s.burn) s.spin *= Math.exp(-6 * dt); else s.spin = (s.spin + Math.min(300, s.v * 14) * dt) % 360;
}

function tick(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  for (const s of ships) {
    if (s.state !== 'falling') continue;
    for (let k = 0; k < 4 && s.state === 'falling'; k++) step(s, dt / 4);
    if (s.state !== 'falling') continue;
    place(s);
    if (s.burn && seen) flames(s, dt);
    put(s.main, `${Math.ceil(s.h)} m`);
    put(s.note, s.v < -0.05 ? `up ${speed(-s.v)}` : speed(Math.max(0, s.v)));
  }
  if (seen) draw(dt); else bits = [];
  put(closing, closingText + (phobos.state === 'falling' && phobos.t > 20 ? ` Meanwhile, your Phobos patch is still ${Math.ceil(phobos.h)} meters up.` : ''));
  if (bits.length || ships.some(s => s.state === 'falling')) frame = requestAnimationFrame(tick);
  else { frame = 0; draw(0); }
}
function run() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }

const fire = (s, on) => { s.burn = on && s.state === 'falling'; s.el.classList.toggle('burn', s.burn); tell({ type: 'burn', burning: ships.some(q => q.burn) }); };
for (const s of ships) {
  const press = () => { if (s.state === 'falling') fire(s, true); else { release(s); tell({ type: 'drop' }); if (s.state === 'falling') put(say, `${s.name} is falling. Hold it to fire the engine, and touch down under ${SOFT} m/s.`); } };
  s.sky.addEventListener('pointerdown', e => { if (e.button) return; try { s.sky.setPointerCapture(e.pointerId); } catch {} press(); });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) s.sky.addEventListener(end, () => fire(s, false));
  s.sky.addEventListener('keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) press(); });
  s.sky.addEventListener('keyup', () => fire(s, false));
  s.sky.addEventListener('contextmenu', e => e.preventDefault());
}

go.addEventListener('click', () => {
  bits = [];
  ships.forEach(release);
  tell({ type: 'drop' });
  put(go, 'Drop them again');
  if (calm.matches) put(say, 'Animation is off, so here are the results: how fast each one hits, and how long it takes.');
  else put(say, 'Falling. Hold a world to fire its engine. Earth and Venus need you first.');
});

addEventListener('resize', () => { measure(); draw(0); });
new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(list);

// Patches and mission cards lean toward the pointer.
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calm.matches) {
  const lean = (el, target, most) => {
    el.addEventListener('pointermove', e => {
      const r = target.getBoundingClientRect(), x = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5)), y = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
      target.style.setProperty('--ry', `${x * most}deg`); target.style.setProperty('--rx', `${-y * most}deg`);
      target.style.setProperty('--gx', `${(x + 0.5) * 100}%`); target.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
    });
    el.addEventListener('pointerleave', () => { target.style.setProperty('--ry', '0deg'); target.style.setProperty('--rx', '0deg'); });
  };
  for (const s of ships) lean(s.sky, s.patch, 50);
  for (const f of document.querySelectorAll('.shot')) lean(f, f, 16);
  for (const p of document.querySelectorAll('.wall button')) lean(p, p, 44);
}

// The patch wall: press one to turn it gold and see what gold takes.
const goals = $('goals');
for (const b of document.querySelectorAll('.wall button')) b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on);
  goals.querySelector('h3').textContent = b.dataset.name;
  goals.querySelector('ul').replaceChildren(...b.dataset.goals.split('|').map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
});

document.documentElement.classList.add('js');
go.hidden = false;
measure();
ships.forEach(lift);
