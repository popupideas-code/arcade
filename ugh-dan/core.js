'use strict';
/* ===== Ugh, Dan. — core: renderer, bloom, audio, particles, backdrop ===== */
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = arr => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; };
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- save ---------- */
const SAVE = Object.assign({ name: '', maxStage: 0, best: 0, sound: true, music: true, quality: 'high', style: 'day' },
  (() => { try { return JSON.parse(localStorage.getItem('ughdan') || '{}'); } catch (e) { return {}; } })());
function save() { try { localStorage.setItem('ughdan', JSON.stringify(SAVE)); } catch (e) {} }
const DAY = SAVE.style !== 'neon';   // illustrated daylight look (default) vs neon vector look
document.documentElement.classList.toggle('day', DAY);

/* ---------- renderer ---------- */
const R = {};
(function initRenderer() {
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  r.setClearColor(DAY ? 0x8c97a0 : 0x000000, 1);
  r.outputEncoding = DAY ? THREE.LinearEncoding : THREE.sRGBEncoding;
  $('app').prepend(r.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(DAY ? 0x8c97a0 : 0x000000, DAY ? 0.0075 : 0.012);
  const cam = new THREE.PerspectiveCamera(DAY ? 40 : 48, 1, 0.1, 600);
  if (DAY) {
    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6a5a4a, 0.62));
    var key = new THREE.DirectionalLight(0xfff0d8, 0.62); key.position.set(-7, 12, 6); scene.add(key);
  } else {
    scene.add(new THREE.HemisphereLight(0x8fb8ff, 0x100810, 0.55));
    var key = new THREE.DirectionalLight(0xffffff, 0.75); key.position.set(4, 10, 8); scene.add(key);
  }
  const composer = new THREE.EffectComposer(r);
  composer.addPass(new THREE.RenderPass(scene, cam));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.4, 0.45);
  composer.addPass(bloom);
  Object.assign(R, { draw: () => DAY ? r.render(scene, cam) : composer.render(), r, scene, cam, composer, bloom, key, w: 1, h: 1, shake: 0, shakeT: 0 });
  R.resize = () => {
    const w = innerWidth, h = innerHeight;
    const hi = SAVE.quality === 'high';
    const pr = Math.min(devicePixelRatio || 1, hi ? 2 : 1.25);
    r.setPixelRatio(pr); r.setSize(w, h);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    bloom.setSize(Math.round(w * pr * (hi ? .5 : .35)), Math.round(h * pr * (hi ? .5 : .35)));
    bloom.enabled = !DAY;
    cam.aspect = w / h; cam.updateProjectionMatrix();
    R.w = w; R.h = h;
  };
  addEventListener('resize', R.resize);
  R.resize();
})();
function camShake(a) { R.shake = Math.max(R.shake, a); }
function flash(a = .6, col = '#fff') { const f = $('flash'); f.style.background = col; f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => { f.style.transition = 'opacity .45s'; f.style.opacity = 0; }); }
const _pv = new THREE.Vector3();
function toScreen(v) { _pv.copy(v).project(R.cam); return { x: (_pv.x * .5 + .5) * R.w, y: (-_pv.y * .5 + .5) * R.h, behind: _pv.z > 1 }; }

/* ---------- materials / geometry helpers ---------- */
const MAT = {};
function faceMat(col, opts = {}) {
  const k = 'f' + col + JSON.stringify(opts);
  if (!MAT[k]) MAT[k] = new THREE.MeshLambertMaterial(Object.assign({ color: col, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }, opts));
  return MAT[k];
}
function lineMat(col, opacity = 1) {
  const k = 'l' + col + '_' + opacity;
  if (!MAT[k]) MAT[k] = new THREE.LineBasicMaterial({ color: col, transparent: opacity < 1, opacity });
  return MAT[k];
}
function glowMat(col, opacity = 1) {
  const k = 'g' + col + '_' + opacity;
  if (!MAT[k]) MAT[k] = new THREE.MeshBasicMaterial({ color: col, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  return MAT[k];
}
/* solid dark mesh + bright edge lines */
function vec(geo, face, line, thresh = 22, lineOpacity = 1) {
  const g = new THREE.Group();
  if (face !== null) { const m = new THREE.Mesh(geo, typeof face === 'object' ? face : faceMat(face)); g.add(m); g.userData.mesh = m; }
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, thresh), typeof line === 'object' ? line : lineMat(line, lineOpacity));
  g.add(e); g.userData.edges = e;
  return g;
}
function lines(points, col, opacity = 1) {
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return new THREE.LineSegments(g, typeof col === 'object' ? col : lineMat(col, opacity));
}
function setLineColor(obj, col) { obj.traverse(o => { if (o.isLineSegments || o.isLine) { o.material = o.material.clone(); o.material.color.set(col); } }); }
function disposeTree(o) {
  o.traverse(c => { if (c.geometry) c.geometry.dispose(); });
  if (o.parent) o.parent.remove(o);
}

/* ---------- particles (one big additive point cloud) ---------- */
const PT = (function () {
  const N = 3500;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const vel = new Float32Array(N * 3), life = new Float32Array(N), maxl = new Float32Array(N), s0 = new Float32Array(N), grav = new Float32Array(N), drag = new Float32Array(N);
  const c0 = new Float32Array(N * 3), c1 = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { scale: { value: 400 } },
    vertexShader: 'attribute float size;attribute vec3 color;varying vec3 vC;uniform float scale;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: DAY ? 'varying vec3 vC;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=smoothstep(.5,.2,d);if(a<.02)discard;gl_FragColor=vec4(vC*1.1,a);}' : 'varying vec3 vC;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=smoothstep(.5,0.,d);a=a*a;gl_FragColor=vec4(vC*a*1.6,1.);}',
    blending: DAY ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, transparent: true
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  let head = 0;
  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  function emit(x, y, z, vx, vy, vz, l, sz, ca, cb, g = 0, dr = 0) {
    const i = head; head = (head + 1) % N;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
    life[i] = maxl[i] = l; s0[i] = sz; size[i] = sz; grav[i] = g; drag[i] = dr;
    tmpA.set(ca); tmpB.set(cb === undefined ? ca : cb);
    c0[i * 3] = tmpA.r; c0[i * 3 + 1] = tmpA.g; c0[i * 3 + 2] = tmpA.b;
    c1[i * 3] = tmpB.r; c1[i * 3 + 1] = tmpB.g; c1[i * 3 + 2] = tmpB.b;
  }
  function burst(x, y, z, n, speed, l, sz, ca, cb, g = -6, up = 0) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283, b = Math.acos(rand(-1, 1)), s = speed * rand(.3, 1);
      emit(x, y, z, Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s * .8 + up, Math.sin(b) * Math.sin(a) * s, l * rand(.5, 1), sz * rand(.6, 1.2), ca, cb, g, 1.5);
    }
  }
  function update(dt) {
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) { if (size[i] !== 0) size[i] = 0; continue; }
      life[i] -= dt;
      const t = 1 - Math.max(life[i], 0) / maxl[i];
      const d = Math.exp(-drag[i] * dt);
      vel[i * 3] *= d; vel[i * 3 + 2] *= d; vel[i * 3 + 1] = vel[i * 3 + 1] * d + grav[i] * dt;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      const f = 1 - t;
      col[i * 3] = lerp(c0[i * 3], c1[i * 3], t) * f; col[i * 3 + 1] = lerp(c0[i * 3 + 1], c1[i * 3 + 1], t) * f; col[i * 3 + 2] = lerp(c0[i * 3 + 2], c1[i * 3 + 2], t) * f;
      size[i] = life[i] > 0 ? s0[i] * (0.4 + 0.6 * f) : 0;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.size.needsUpdate = true;
    mat.uniforms.scale.value = R.h * R.r.getPixelRatio() * .5;
  }
  function clear() { life.fill(0); size.fill(0); }
  return { pts, emit, burst, update, clear };
})();

/* ---------- audio ---------- */
const AU = (function () {
  let ctx = null, master, sfxG, musG, noiseBuf, musicTimer = null, step = 0, nextT = 0, song = null;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = .8;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    sfxG = ctx.createGain(); sfxG.gain.value = SAVE.sound ? .7 : 0; sfxG.connect(master);
    musG = ctx.createGain(); musG.gain.value = SAVE.music ? .32 : 0; musG.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // iOS silent-switch workaround: play a near-silent buffer
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
  }
  function setVol() { if (!ctx) return; sfxG.gain.value = SAVE.sound ? .7 : 0; musG.gain.value = SAVE.music ? .32 : 0; }
  function tone(f, dur, type = 'square', vol = .2, f2 = null, dest = null, t0 = 0, attack = .004) {
    if (!ctx) return;
    const t = (t0 || ctx.currentTime);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfxG); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol = .3, fc = 1200, q = 1, type = 'lowpass', dest = null, t0 = 0, fc2 = null) {
    if (!ctx) return;
    const t = t0 || ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rand(.8, 1.2);
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(fc, t); f.Q.value = q;
    if (fc2) f.frequency.exponentialRampToValueAtTime(fc2, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfxG); s.start(t, rand(0, .5)); s.stop(t + dur + .05);
  }
  const S = {
    jump() { tone(320, .16, 'square', .12, 760); },
    land() { noise(.08, .15, 500); },
    shoot() { tone(1400, .12, 'sawtooth', .1, 300); noise(.05, .08, 4000, 1, 'highpass'); },
    shatter() { noise(.25, .35, 3000, .7, 'bandpass', null, 0, 600); tone(900, .2, 'triangle', .12, 120); },
    bounce() { tone(140, .12, 'sine', .25, 60); noise(.05, .12, 900); },
    thud() { tone(80, .3, 'sine', .5, 35); noise(.25, .35, 300); },
    deflect() { tone(600, .1, 'square', .12, 1600); tone(1200, .18, 'triangle', .1, 2400); },
    shieldOn() { tone(300, .2, 'sine', .1, 600); },
    pickup() { [660, 880, 1320].forEach((f, i) => tone(f, .14, 'square', .1, null, null, ctx ? ctx.currentTime + i * .07 : 0)); },
    ignite() { noise(.6, .35, 400, 1, 'lowpass', null, 0, 2400); tone(110, .5, 'sawtooth', .1, 220); },
    boom() { noise(.9, .7, 1800, .6, 'lowpass', null, 0, 80); tone(70, .7, 'sine', .6, 28); },
    hurt() { tone(500, .5, 'sawtooth', .2, 60); noise(.4, .3, 1200, 1, 'bandpass', null, 0, 200); },
    nice() { tone(1046, .08, 'square', .08); tone(1568, .12, 'square', .08, null, null, ctx ? ctx.currentTime + .06 : 0); },
    blip() { tone(880, .05, 'square', .06); },
    talk(pitch = 1) { tone(rand(180, 260) * pitch, .05, 'square', .035); },
    robot() { tone(90, .35, 'sawtooth', .18, 60); tone(140, .3, 'square', .08, 70); },
    servo() { tone(rand(200, 260), .22, 'sawtooth', .05, rand(380, 460)); },
    thrust() { noise(1.8, .5, 300, .5, 'lowpass', null, 0, 2200); },
    win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .25, 'square', .1, null, null, ctx ? ctx.currentTime + i * .1 : 0)); },
    climb() { tone(rand(380, 440), .04, 'triangle', .05); },
    alarm() { tone(880, .15, 'square', .1); tone(660, .15, 'square', .1, null, null, ctx ? ctx.currentTime + .16 : 0); },
    clank() { tone(1900, .09, 'square', .08, 900); noise(.06, .2, 5000, 2, 'bandpass'); },
    crumble() { noise(.5, .3, 600, 1, 'lowpass', null, 0, 150); },
    lever() { tone(200, .3, 'square', .12, 90); noise(.3, .3, 300); },
    ring() { for (let i = 0; i < 6; i++) tone(i % 2 ? 1320 : 1100, .06, 'square', .06, null, null, ctx ? ctx.currentTime + i * .07 : 0); },
  };
  /* music: tiny synthwave sequencer */
  const SONGS = {
    menu: { bpm: 96, root: 45, prog: [0, 0, -4, -4, -2, -2, 3, 3], arp: [0, 7, 12, 15], kick: [1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 1, 0, 0, 0, 1, 0] },
    w1: { bpm: 118, root: 45, prog: [0, 0, 3, 3, -2, -2, -4, -4], arp: [0, 12, 7, 15], kick: [1, 0, 1, 0, 1, 0, 1, 0], snare: [0, 0, 1, 0, 0, 0, 1, 1] },
    w2: { bpm: 124, root: 50, prog: [0, 0, -2, -2, -5, -5, -4, -2], arp: [0, 7, 10, 14], kick: [1, 0, 1, 0, 1, 0, 1, 1], snare: [0, 0, 1, 0, 0, 1, 1, 0] },
    w3: { bpm: 128, root: 40, prog: [0, 0, 1, 1, 0, 0, -2, 1], arp: [0, 12, 3, 7], kick: [1, 0, 1, 1, 1, 0, 1, 0], snare: [0, 0, 1, 0, 0, 0, 1, 0] },
    w4: { bpm: 120, root: 47, prog: [0, 0, -4, -4, -7, -7, -5, -5], arp: [0, 7, 12, 19], kick: [1, 0, 0, 1, 1, 0, 0, 0], snare: [0, 0, 1, 0, 0, 0, 1, 0] },
    boss: { bpm: 140, root: 43, prog: [0, 0, 0, 1, 0, 0, -2, -1], arp: [0, 3, 6, 12], kick: [1, 1, 1, 1, 1, 1, 1, 1], snare: [0, 0, 1, 0, 0, 0, 1, 1] },
    end: { bpm: 100, root: 48, prog: [0, 0, 5, 5, -3, -3, -5, -5], arp: [0, 4, 7, 12], kick: [1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 1, 0, 0, 0, 1, 0] },
  };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function schedule() {
    if (!ctx || !song) return;
    const sp = 60 / song.bpm / 4; // 16ths
    while (nextT < ctx.currentTime + .15) {
      const bar = Math.floor(step / 16) % song.prog.length, s16 = step % 16, r = song.root + song.prog[bar];
      if (s16 % 2 === 0) { // bass 8ths
        tone(mtof(r - 12), sp * 1.6, 'sawtooth', .22, null, musG, nextT, .005);
      }
      const a = song.arp[s16 % song.arp.length];
      tone(mtof(r + 12 + a), sp * .9, 'square', .05, null, musG, nextT, .003);
      if (s16 % 2 === 0) {
        const k = s16 / 2;
        if (song.kick[k]) tone(150, .18, 'sine', .55, 40, musG, nextT, .002);
        if (song.snare[k]) noise(.14, .22, 2200, .8, 'bandpass', musG, nextT);
      }
      noise(.03, s16 % 4 === 2 ? .09 : .04, 8000, 1, 'highpass', musG, nextT);
      if (s16 === 0 && bar % 4 === 0) tone(mtof(r + 24), sp * 14, 'triangle', .04, null, musG, nextT, .3);
      nextT += sp; step++;
    }
  }
  function play(name) {
    if (!ctx) return;
    if (song === SONGS[name]) return;
    song = SONGS[name] || null; step = 0; nextT = ctx.currentTime + .08;
    if (!musicTimer) musicTimer = setInterval(schedule, 50);
  }
  function stop() { song = null; }
  return { init, S, play, stop, setVol, get ctx() { return ctx; } };
})();
const sfx = (n, ...a) => { try { AU.S[n] && AU.S[n](...a); } catch (e) {} };

/* iOS haptics via the switch-checkbox trick (iOS 18+); vibrate elsewhere */
const haptic = (function () {
  let lbl = null, last = 0;
  return function (ms = 15) {
    const now = performance.now(); if (now - last < 60) return; last = now;
    if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} return; }
    try {
      if (!lbl) {
        lbl = document.createElement('label'); lbl.style.cssText = 'position:fixed;left:-99px;top:-99px;opacity:0;pointer-events:none';
        const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); lbl.appendChild(i); document.body.appendChild(lbl);
      }
      lbl.click();
    } catch (e) {}
  };
})();

/* ---------- backdrop: stars, synth sun, wire mountains, abyss grid ---------- */
const BG = (function () {
  const grp = new THREE.Group();
  // stars
  const sp = []; for (let i = 0; i < 1400; i++) { const a = rand(0, 6.283), e = rand(-.15, 1.2), r = rand(260, 320); sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)),
    new THREE.PointsMaterial({ color: 0xbfd8ff, size: 1.3, sizeAttenuation: false, fog: false, transparent: true, opacity: .85 }));
  grp.add(stars);
  // sun
  const sunMat = new THREE.ShaderMaterial({
    uniforms: { cA: { value: new THREE.Color(0xffe066) }, cB: { value: new THREE.Color(0xff2d7a) }, t: { value: 0 } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 vU;uniform vec3 cA,cB;uniform float t;void main(){vec2 p=vU-.5;float d=length(p);if(d>.5)discard;float y=vU.y;vec3 c=mix(cB,cA,smoothstep(.1,.9,y));float band=0.;if(y<.55){float f=fract((y+t*.02)*14.);float w=mix(.55,.05,y/.55);band=step(f,w);}if(band>.5)discard;float edge=smoothstep(.5,.46,d);gl_FragColor=vec4(c*.85*edge,1.);}',
    fog: false, depthWrite: false
  });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sunMat); sun.scale.setScalar(64); sun.renderOrder = -2;
  grp.add(sun);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(0xff2d7a) } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 vU;uniform vec3 c;void main(){float d=length(vU-.5)*2.;float a=pow(max(0.,1.-d),2.6)*.32;gl_FragColor=vec4(c*a,1.);}',
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false
  })); halo.scale.setScalar(170); halo.renderOrder = -3; grp.add(halo);
  // mountains (ridged wire)
  function ridge(r, h, seg, seed) {
    const rnd = seeded(seed), pts = [], hs = [];
    for (let i = 0; i <= seg; i++) hs.push((Math.pow(rnd(), 1.6) * h + rnd() * h * .3) * (0.4 + 0.6 * Math.abs(Math.sin(i * .37))));
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 6.283, a1 = (i + 1) / seg * 6.283;
      const p0 = [Math.cos(a0) * r, hs[i], Math.sin(a0) * r], p1 = [Math.cos(a1) * r, hs[i + 1], Math.sin(a1) * r];
      pts.push(...p0, ...p1);
      pts.push(...p0, Math.cos(a0) * (r + 30), -6, Math.sin(a0) * (r + 30));
    }
    return pts;
  }
  const mtnMat = new THREE.LineBasicMaterial({ color: 0x3dffb0, transparent: true, opacity: .55, fog: false });
  const mtn = lines(ridge(200, 46, 90, 7), mtnMat); grp.add(mtn);
  const mtnMat2 = new THREE.LineBasicMaterial({ color: 0x3dffb0, transparent: true, opacity: .25, fog: false });
  const mtn2 = lines(ridge(150, 26, 70, 19), mtnMat2); grp.add(mtn2);
  // abyss grid far below
  const gp = []; const S = 240, st = 8;
  for (let i = -S; i <= S; i += st) { gp.push(i, 0, -S, i, 0, S, -S, 0, i, S, 0, i); }
  const gridMat = new THREE.LineBasicMaterial({ color: 0xff2d7a, transparent: true, opacity: .35 });
  const grid = lines(gp, gridMat); grid.position.y = -34; grp.add(grid);
  let t = 0;
  function theme(th) {
    sunMat.uniforms.cA.value.set(th.sunA); sunMat.uniforms.cB.value.set(th.sunB);
    halo.material.uniforms.c.value.set(th.sunB);
    mtnMat.color.set(th.mtn); mtnMat2.color.set(th.mtn); gridMat.color.set(th.abyss);
    R.scene.fog.color.set(th.fog || 0x000000);
    if (DAY) { const d = th.day || DAY_PAL.green; R.scene.fog.color.set(d.sky); R.r.setClearColor(d.sky, 1); }
  }
  function update(dt, cam, sunAt) {
    t += dt; sunMat.uniforms.t.value = t;
    grp.position.set(cam.position.x, 0, cam.position.z);
    stars.position.y = cam.position.y * .3;
    sun.position.set(sunAt.x - cam.position.x, sunAt.y, sunAt.z - cam.position.z);
    sun.lookAt(cam.position.x - grp.position.x, cam.position.y, cam.position.z - grp.position.z);
    halo.position.copy(sun.position).multiplyScalar(1.05); halo.quaternion.copy(sun.quaternion);
    grid.position.y = (sunAt.gridY !== undefined ? sunAt.gridY : -34);
    grid.position.x = -cam.position.x % 8; grid.position.z = -cam.position.z % 8 + (t * 4) % 8;
    mtn.position.y = sunAt.mtnY || 0; mtn2.position.y = (sunAt.mtnY || 0) - 4;
  }
  R.scene.add(grp); if (DAY) grp.visible = false;
  return { grp, theme, update };
})();
