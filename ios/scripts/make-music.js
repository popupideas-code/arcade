// Writes the game's music as raw 32-bit float stereo at 44.1 kHz: node make-music.js <output folder> [track ...]
// Needs Playwright's Chromium, whose offline audio renderer does the work. Then level each to about -18 LUFS and convert:
// ffmpeg -f f32le -ar 44100 -ac 2 -i title.f32 -af volume=2.7dB,alimiter=limit=0.89:level=disabled -b:a 112k ../../soft-landing/music/title.mp3
const { chromium } = require('playwright');
const fs = require('fs');

function render(name) {
  const nt = n => 440 * Math.pow(2, (n - 69) / 12), SR = 44100;
  let sd = 7; for (const c of name) sd = (sd * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => { sd = (sd + 0x6D2B79F5) >>> 0; let t = sd; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const C = { am: [45, 52, 59, 60, 67], f: [41, 48, 57, 64, 67], c: [48, 55, 62, 64, 67], g: [43, 50, 59, 62, 67], dm: [38, 50, 57, 60, 65], low: [45, 52, 57, 60], dr: [36, 43, 55],
    em: [40, 47, 55, 59, 66], d: [38, 50, 57, 61, 66], bm: [47, 54, 57, 62, 66], gM: [43, 50, 59, 62, 66], a: [45, 52, 59, 61, 64], eb: [39, 46, 55, 58, 65], cm: [36, 48, 55, 58, 63], bb: [34, 46, 53, 60, 62], ab: [44, 51, 60, 63, 67] };
  // bar length b in seconds, chords, then layers: pulse, pluck (chance), bass, drum, bell; cut is brightness
  const T = {
    title:  { b: 6, c: ['d', 'bm', 'gM', 'a', 'd', 'em', 'gM', 'a'], n: 12, v: 1, cut: 1500, pluck: .5, bass: 1, scale: [69, 71, 74, 76, 78, 81] },
    land:   { b: 5, c: ['em', 'gM', 'd', 'bm', 'em', 'c', 'gM', 'd'], n: 16, v: .8, cut: 1000, pulse: .7, bass: 1, pluck: .22, scale: [71, 74, 76, 79, 81] },
    dock:   { b: 7.2, c: ['f', 'c', 'dm', 'am'], n: 12, v: .8, cut: 1100, pluck: .65, waltz: 1, bass: .7, scale: [69, 72, 74, 77, 81] },
    walk:   { b: 9, c: ['cm', 'ab', 'eb', 'bb'], n: 10, v: .8, cut: 700, pluck: .12, scale: [67, 70, 75, 79] },
    rover:  { b: 4.8, c: ['bm', 'gM', 'd', 'a', 'bm', 'gM', 'em', 'a'], n: 18, v: .7, cut: 1300, pulse: .8, bass: 1.2, drum: .8, pluck: .35, scale: [69, 71, 74, 76, 78] },
    drill:  { b: 4, c: ['cm', 'cm', 'ab', 'bb'], n: 20, v: .65, cut: 1100, pulse: 1.1, bass: 1.3, drum: 1, pluck: .15, scale: [67, 70, 72, 75] },
    rescue: { b: 4, c: ['dm', 'am', 'f', 'g', 'dm', 'am', 'bb', 'g'], n: 20, v: .85, cut: 1300, pulse: 1, bass: 1.2, drum: .6, pluck: .2, scale: [69, 72, 74, 77] },
    tdrop:  { b: 4.2, c: ['am', 'f', 'dm', 'g'], n: 16, v: .9, cut: 1000, pulse: 1, bass: .8 },
    tfly:   { b: 7, c: ['am', 'f', 'c', 'g'], n: 12, v: .9, cut: 1200, bell: .42, bass: .6 },
    tlab:   { b: 8, c: ['f', 'c'], n: 8, v: .7, cut: 950, bell: .25 },
    tlake:  { b: 8, c: ['low', 'f', 'low', 'dm'], n: 10, v: .85, cut: 700, bell: .12 },
    ttalk:  { b: 9, c: ['dr'], n: 7, v: .45, cut: 460 },
    trise:  { rise: 1, len: 38 },
  }[name];
  const tail = T.rise ? 0 : 5, len = T.rise ? T.len : T.b * T.n + tail, A = new OfflineAudioContext(2, Math.floor(len * SR), SR);
  const lim = A.createDynamicsCompressor(), m = A.createGain(), w = A.createGain(), cv = A.createConvolver(), n = Math.floor(SR * 3.6), ib = A.createBuffer(2, n, SR);
  for (let c = 0; c < 2; c++) { const d = ib.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const q = i / n; y += ((rnd() * 2 - 1) - y) * (.55 - .42 * q); d[i] = y * Math.pow(1 - q, 2.6); } }
  cv.buffer = ib; w.gain.value = .55; lim.threshold.value = -14; lim.ratio.value = 5; m.connect(lim); m.connect(w); w.connect(cv); cv.connect(lim); lim.connect(A.destination);
  const nb = A.createBuffer(1, SR, SR), nd = nb.getChannelData(0); for (let i = 0; i < SR; i++) nd[i] = rnd() * 2 - 1;
  const out = (g, pan) => { const p = A.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(m); };
  const pad = (n, t, d, v, cut) => { const g = A.createGain(), l = A.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = .6; l.frequency.setValueAtTime(cut * .35, t); l.frequency.linearRampToValueAtTime(cut, t + d * .4); l.frequency.linearRampToValueAtTime(cut * .4, t + d * 1.25);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(1.8, d * .3)); g.gain.setValueAtTime(v, t + d * .75); g.gain.linearRampToValueAtTime(.0001, t + d * 1.3);
    for (const q of [-7, 0, 6]) { const o = A.createOscillator(); o.type = q ? 'sawtooth' : 'triangle'; o.frequency.value = nt(n); o.detune.value = q; o.connect(l); o.start(t); o.stop(t + d * 1.3 + .05); } l.connect(g); out(g, ((n * 7) % 11) / 11 * 1.1 - .55); };
  const bell = (n, t, v, parts = [[1, 1], [2.01, .35], [3.98, .10]], d = 2.4) => { const g = A.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    for (const [k, a] of parts) { const o = A.createOscillator(), q = A.createGain(); o.frequency.value = nt(n) * k; q.gain.value = a; o.connect(q); q.connect(g); o.start(t); o.stop(t + d + .1); } out(g, rnd() * .9 - .45); };
  const pluck = (n, t, v) => bell(n, t, v, [[1, 1], [2, .4], [3, .18], [4.02, .07]], 1.6);
  const bass = (n, t, d, v) => { const o = A.createOscillator(), h = A.createOscillator(), g = A.createGain(), q = A.createGain(); o.frequency.value = nt(n); h.type = 'triangle'; h.frequency.value = nt(n) * 2; q.gain.value = .6; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .04); g.gain.setTargetAtTime(.0001, t + d * .5, d * .25); o.connect(g); h.connect(q); q.connect(g); out(g, 0); o.start(t); h.start(t); o.stop(t + d * 1.8); h.stop(t + d * 1.8); };
  const hit = (t, f, q, d, v, ty) => { const s = A.createBufferSource(), l = A.createBiquadFilter(), g = A.createGain(); s.buffer = nb; l.type = ty; l.frequency.value = f; l.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(l); l.connect(g); out(g, 0); s.start(t, rnd() * .5); s.stop(t + d + .02); };
  const kick = (t, v) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(52, t + .14); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .32); o.connect(g); out(g, 0); o.start(t); o.stop(t + .35); };
  if (T.rise) {
    // the ending, in seconds from its start: [time, chord as notes, length, strength, brightness]. The picture follows the same clock.
    const S = [[0, [33, 45, 52, 57], 5, .5, 420], [3.4, [41, 53, 56, 60], 4.4, .65, 600], [6, [43, 50, 55, 60, 62], 2.9, .95, 1100], [8.1, [36, 48, 55, 60, 64, 67], 5.2, 1.25, 2300], [12.2, [41, 53, 57, 60, 64, 69], 3.6, 1.0, 1800], [15.2, [43, 55, 59, 62, 67, 71], 3.2, 1.1, 2100], [17.7, [45, 52, 60, 64, 69], 3.2, .85, 1500], [20.3, [41, 53, 57, 60, 67], 2.8, .85, 1500], [22.4, [43, 55, 59, 62, 67], 2.6, 1.1, 2100], [24.4, [36, 48, 55, 60, 62, 64, 67, 72], 7.5, 1.5, 3000]];
    for (const [t, ch, d, v, cut] of S) { ch.forEach(n => pad(n, t + .02, d, .050 * v * (n < 44 ? 1.25 : 1), cut)); if (t === 8.1 || t === 24.4) [67, 72, 76, 79, 84, 79, 76, 72, 79, 84, 88, 91].forEach((n, i) => bell(n, t + .12 + i * .17, .075)); }
    for (let t = 12.2; t < 24.2; t += .31) { const k = t < 17.6 ? Math.min(1, (t - 12) / 4) : t < 18.4 ? .1 : t > 22 ? Math.max(0, 23.4 - t) : .8; bell([67, 72, 76, 79][Math.floor(rnd() * 4)] + (rnd() < .3 ? 12 : 0), t, .018 + .03 * k); }
  } else for (let i = 0; i < T.n; i++) {
    const t = i * T.b + .03, ch = C[T.c[i % T.c.length]], first = i < 2, last = i >= T.n - 2, up = i % 8 >= 4 ? 1 : .8;
    ch.forEach(n => pad(n, t, T.b, .042 * T.v * (n < 44 ? 1.2 : 1), T.cut * (.85 + .3 * rnd())));
    if (T.bass && !first) for (const k of [0, .5]) bass(ch[0] < 41 ? ch[0] + 12 : ch[0], t + k * T.b, T.b * .45, .085 * T.bass);
    const st = T.b / 16;
    if (T.pulse && !(i === 0 || last)) for (let k = 0; k < 16; k++) pad(ch[0] + 12 + [0, 0, 7, 0, 12, 0, 7, 0][k % 8], t + k * st, .15, .038 * T.pulse * (k % 4 ? .6 : 1) * up, 900);
    if (T.drum && !first && !last) for (let k = 0; k < 16; k++) { if (k % 8 === 0 || (k === 10 && i % 2)) kick(t + k * st, .22 * T.drum); if (k % 4 === 2) hit(t + k * st, 7000, .8, .05, .030 * T.drum, 'highpass'); if (k % 8 === 4) hit(t + k * st, 1700, .9, .12, .045 * T.drum, 'bandpass'); }
    if (T.pluck && !first) { const e = T.waltz ? 6 : 8; let p = Math.floor(rnd() * T.scale.length); for (let k = 0; k < e; k++) if (rnd() < (k % 2 ? T.pluck * .7 : T.pluck)) { p = Math.max(0, Math.min(T.scale.length - 1, p + Math.floor(rnd() * 3) - 1)); let q = T.scale[p]; if (ch.some(x => Math.abs(((x - q) % 12 + 12) % 12 - 6) > 4.5 && (x - q) % 12)) q = ch[ch.length - 1 - k % 3] + 12; pluck(q, t + k * T.b / e, .05); } }
    if (T.bell) for (let k = 0; k < T.b; k += 1.2) if (rnd() < T.bell) bell([67, 72, 76, 79][Math.floor(rnd() * 4)], t + k, .04);
  }
  return A.startRendering().then(b => { const L = b.getChannelData(0), R = b.getChannelData(1), N = b.length, o = new Float32Array(N * 2); let pk = 0; for (let i = 0; i < N; i++) { o[2 * i] = L[i]; o[2 * i + 1] = R[i]; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
    const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return { pk, len: N / SR, b64: btoa(s) }; });
}

(async () => {
  const [dir, ...only] = process.argv.slice(2);
  const all = ['title', 'land', 'dock', 'walk', 'rover', 'drill', 'rescue', 'tdrop', 'tfly', 'tlab', 'tlake', 'ttalk', 'trise'];
  const b = await chromium.launch(), p = await b.newPage();
  for (const name of only.length ? only : all) { const r = await p.evaluate(render, name); fs.writeFileSync(`${dir}/${name}.f32`, Buffer.from(r.b64, 'base64')); console.log(name, r.len.toFixed(1) + ' s', 'peak', r.pk.toFixed(2)); }
  await b.close();
})();
