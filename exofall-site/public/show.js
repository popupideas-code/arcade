// Moving mission cards and the page's sound. Clips, music and voices come from /media/ (see README).
const MEDIA = '/media/1/';
const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;

// Pictures marked data-clip turn into silent clips of the game while they are on screen.
if (!quiet) {
  const near = new IntersectionObserver(list => {
    for (const { target, isIntersecting } of list) {
      let v = target.querySelector('video');
      if (!isIntersecting) { v?.pause(); continue; }
      if (!v) {
        v = document.createElement('video');
        v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
        v.addEventListener('playing', () => v.classList.add('on'), { once: true });
        v.src = `${MEDIA}${target.dataset.clip}.mp4`;
        target.append(v);
      }
      v.play().catch(() => {});
    }
  }, { threshold: 0.25 });
  for (const el of document.querySelectorAll('[data-clip]')) near.observe(el);
}

// Sound is off until the visitor turns it on.
const button = document.getElementById('sound'), film = document.getElementById('film');
if (button) {
  const FACTS = { Phobos: ['phobos1', 'phobos2'], Vesta: ['vesta1', 'vesta3'], Moon: ['moon1', 'moon2'], Mars: ['mars1', 'mars4'], Venus: ['venus2', 'venus5'], Earth: ['earth1', 'earth3'] };
  let on = false, ac, engine, tune, voice, waiting, falling = 0;

  const start = () => {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = noise.getChannelData(0);
    let b = 0; for (let i = 0; i < d.length; i++) { b = (b + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = b * 9; }
    const src = ac.createBufferSource(), low = ac.createBiquadFilter();
    src.buffer = noise; src.loop = true; low.type = 'lowpass'; low.frequency.value = 420;
    engine = ac.createGain(); engine.gain.value = 0;
    src.connect(low).connect(engine).connect(ac.destination); src.start();
    engine.noise = noise;
    tune = new Audio(`${MEDIA}title.mp3`); tune.loop = true; tune.volume = 0.35;
  };
  const ramp = (p, v, t) => p.setTargetAtTime(v, ac.currentTime, t);
  const note = (from, to, long, loud, type = 'sine', wait = 0) => {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + long);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + long);
  };
  const thud = hard => {
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = engine.noise; g.gain.setValueAtTime(0.5 * hard, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    s.connect(g).connect(ac.destination); s.start(t, Math.random(), 0.6); note(110, 32, 0.5, 0.5 * hard);
  };
  const speak = (key, then) => {
    voice?.pause(); voice = new Audio(`${MEDIA}voice/${key}.mp3`); tune.volume = 0.14;
    const done = () => { tune.volume = 0.35; then?.(); };
    voice.addEventListener('ended', done, { once: true }); voice.play().catch(done);
  };
  // The scientist tells one fact about the last world you reached, once the radio is clear.
  const fact = name => { const list = FACTS[name], key = list?.shift(); if (key) { list.push(key); speak(`fa_${key}`); } };

  const set = want => {
    on = want;
    if (on && !ac) start();
    button.setAttribute('aria-pressed', on); button.querySelector('span').textContent = on ? 'Sound on' : 'Sound off';
    if (on) { ac.resume(); film?.pause(); tune.play().catch(() => set(false)); speak('s_in1'); }
    else { voice?.pause(); tune?.pause(); clearTimeout(waiting); ac?.suspend(); }
  };
  button.hidden = false;
  button.addEventListener('click', () => set(!on));
  film?.addEventListener('play', () => on && set(false));
  document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) { tune.pause(); voice?.pause(); ac.suspend(); } else { tune.play().catch(() => {}); ac.resume(); } });

  document.addEventListener('exofall', e => {
    const { type, name, soft, speed, burning, left } = e.detail;
    falling = left ?? falling;
    if (!on) return;
    if (type === 'burn') { ramp(engine.gain, burning ? 0.5 : 0, burning ? 0.04 : 0.12); return; }
    if (type === 'drop') { clearTimeout(waiting); note(520, 180, 0.35, 0.08, 'triangle'); return; }
    if (soft) { note(523, 523, 0.5, 0.16, 'triangle'); note(784, 784, 0.8, 0.16, 'triangle', 0.13); speak('td'); } else thud(Math.min(1, 0.3 + speed / 45));
    clearTimeout(waiting);
    const tell = () => { if (falling > 1) return; if (voice && !voice.paused) { waiting = setTimeout(tell, 500); return; } fact(name); };   // Phobos may still be on its way down
    waiting = setTimeout(tell, 1600);
  });
}
