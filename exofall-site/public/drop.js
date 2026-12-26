// Drops six landers from 100 meters using each world's real surface gravity, in real time.
const HEIGHT = 100;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = id => document.getElementById(id);
const clock = t => t >= 60 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : `${t.toFixed(1)} s`;

const ships = [...document.querySelectorAll('.worlds li')].map(el => {
  const g = +el.dataset.g;
  return { el, g, name: el.dataset.name, lands: Math.sqrt(2 * HEIGHT / g), hits: Math.sqrt(2 * g * HEIGHT),
    ship: el.querySelector('.ship'), time: el.querySelector('.t'), note: el.querySelector('.v') };
});
const slowest = ships.reduce((a, b) => a.lands > b.lands ? a : b);
const others = Math.max(...ships.filter(s => s !== slowest).map(s => s.lands));
const say = $('say'), closing = $('phobos'), closingText = closing.textContent;
let start = 0, frame = 0, told = 0;

const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };

function reset() {
  cancelAnimationFrame(frame);
  told = 0;
  for (const s of ships) {
    s.done = false;
    s.el.classList.remove('down', 'hard');
    s.ship.style.setProperty('--s', 0);
    put(s.time, '0.0 s'); put(s.note, '100 m up');
  }
  put(closing, closingText);
}

function land(s) {
  s.done = true;
  s.ship.style.setProperty('--s', 1);
  s.el.classList.add('down');
  s.el.classList.toggle('hard', s.hits > 25);
  put(s.time, clock(s.lands)); put(s.note, `${s.hits.toFixed(s.hits < 10 ? 1 : 0)} m/s`);
}

function finish() {
  put(say, `${slowest.name} is down after ${clock(slowest.lands)}, at walking pace. Gravity there is so weak that you could jump and not come down for minutes.`);
  put(closing, closingText);
  put($('go'), 'Drop them again');
}

function tick(now) {
  const t = (now - start) / 1000;
  for (const s of ships) {
    if (s.done) continue;
    if (t >= s.lands) { land(s); continue; }
    const fallen = s.g * t * t / 2;
    s.ship.style.setProperty('--s', fallen / HEIGHT);
    put(s.time, clock(t)); put(s.note, `${Math.ceil(HEIGHT - fallen)} m up`);
  }
  if (slowest.done) return finish();
  if (t > others) {
    if (!told) { told = 1; put(say, `Five down. ${slowest.name} pulls so weakly that its lander needs ${clock(slowest.lands)} to fall the same distance. Keep reading, it’ll get there.`); }
    put(closing, `${closingText} Meanwhile, the ${slowest.name} lander is still ${Math.ceil(HEIGHT - slowest.g * t * t / 2)} meters up.`);
  }
  frame = requestAnimationFrame(tick);
}

$('go').addEventListener('click', () => {
  reset();
  if (calm.matches) { ships.forEach(land); finish(); return; }
  put($('go'), 'Start over');
  put(say, 'Falling. Earth and Venus will be quick.');
  start = performance.now();
  frame = requestAnimationFrame(tick);
});

document.querySelector('.act').hidden = false;
reset();
