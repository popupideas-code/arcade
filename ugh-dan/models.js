'use strict';
/* ===== models: humans (faceted vector style), the robot, props ===== */

/* tapered limb hanging down from its joint (top at y=0) */
function limb(len, r0, r1, seg, face, line, zs = 1) {
  const g = new THREE.CylinderGeometry(r0, r1, len, seg, 1);
  g.translate(0, -len / 2, 0); if (zs !== 1) g.scale(1, 1, zs);
  return vec(g, face, line, 50, .75);
}
function joint(parent, x, y, z) { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; }

/* spec: {kind:'sis'|'dan', face, line, accent, skin, hair} */
function makeHuman(spec) {
  const M = spec.kind === 'dan';
  const F = spec.face, L = spec.line, A = spec.accent, SK = spec.skin, SKL = spec.skinLine;
  const root = new THREE.Group();
  const body = joint(root, 0, 0, 0); // used for whole-body tilts
  const legLen = M ? .98 : .96;
  const hips = joint(body, 0, legLen, 0);
  // pelvis
  const pelvis = vec(new THREE.CylinderGeometry(M ? .16 : .155, M ? .15 : .16, .2, 8).scale(1, 1, .7), F, L, 18); pelvis.position.y = .02; hips.add(pelvis);
  // spine/chest
  const spine = joint(hips, 0, .1, 0);
  const chestH = M ? .5 : .46;
  const chestG = new THREE.CylinderGeometry(M ? .3 : .185, M ? .17 : .14, chestH, 8, 1).scale(1, 1, M ? .62 : .64); chestG.translate(0, chestH / 2, 0);
  const chest = vec(chestG, M ? SK : F, M ? SKL : L, 50, .8); spine.add(chest);
  if (M) { // tank top over the chest (slightly inset)
    const tk = new THREE.CylinderGeometry(.27, .17, chestH * .82, 8, 1, true).scale(1.03, 1, .66); tk.translate(0, chestH * .41, 0);
    spine.add(vec(tk, F, L, 18));
    // gold chain
    const ch = []; for (let i = 0; i < 12; i++) { const a0 = Math.PI * (.15 + .7 * i / 12), a1 = Math.PI * (.15 + .7 * (i + 1) / 12); ch.push(Math.cos(a0) * .13, chestH - .02 - Math.sin(a0) * .1, .19 - Math.sin(a0) * .02, Math.cos(a1) * .13, chestH - .02 - Math.sin(a1) * .1, .19 - Math.sin(a1) * .02); }
    const chain = lines(ch, A); chain.rotation.x = .25; spine.add(chain);
  } else { // jacket collar + accent stripe + belt
    spine.add(lines([-.17, chestH - .02, .07, -.05, chestH - .2, .12, .17, chestH - .02, .07, .05, chestH - .2, .12, -.12, .06, .095, .12, .06, .095], A));
    const pack = vec(new THREE.BoxGeometry(.2, .22, .07), F, L); pack.position.set(0, .26, -.13); spine.add(pack);
  }
  // neck + head
  const neckJ = joint(spine, 0, chestH, 0);
  neckJ.add(limb(.09, .05, .055, 6, SK, SKL).translateY(.09));
  const headJ = joint(neckJ, 0, .1, 0);
  const headG = new THREE.IcosahedronGeometry(.115, 1).scale(.86, 1.1, .98); headG.translate(0, .11, .005);
  const head = vec(headG, SK, SKL, 45, .7); headJ.add(head);
  // jaw/face planes
  headJ.add(lines([-.06, .035, .085, 0, .0, .11, 0, .0, .11, .06, .035, .085], SKL, .7));
  // eyes / shades
  if (M) {
    const sh = vec(new THREE.BoxGeometry(.2, .035, .03), 0x111111, spec.shades || 0xffffff); sh.position.set(0, .125, .1); headJ.add(sh);
    const shg = new THREE.Mesh(new THREE.BoxGeometry(.19, .028, .02), glowMat(spec.shades || 0xffffff)); shg.position.set(0, .125, .108); headJ.add(shg);
    // backwards cap
    const cap = new THREE.SphereGeometry(.122, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(.95, .75, 1.04); cap.translate(0, .16, -.005);
    headJ.add(vec(cap, F, A, 20));
    const brim = vec(new THREE.BoxGeometry(.17, .012, .12), F, A); brim.position.set(0, .165, -.16); brim.rotation.x = -.15; headJ.add(brim);
  } else {
    const eyeM = glowMat(spec.eyes || 0xffffff);
    [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.BoxGeometry(.034, .01, .01), eyeM); e.position.set(.038 * s, .128, .102); e.rotation.z = -.12 * s; headJ.add(e); });
    // hair: swept cap + side fringe
    const hair = new THREE.SphereGeometry(.128, 10, 6, 0, Math.PI * 2, 0, Math.PI * .58).scale(.93, .95, 1.06); hair.translate(0, .135, -.01);
    headJ.add(vec(hair, spec.hair, spec.hairLine, 45, .8));
    const fr = new THREE.ConeGeometry(.05, .16, 4); fr.rotateZ(.5); fr.translate(.07, .15, .07);
    headJ.add(vec(fr, spec.hair, spec.hairLine, 20));
  }
  // ponytail (chain of joints, simulated sway)
  const tail = [];
  if (!M) {
    let p = joint(headJ, 0, .19, -.11); p.rotation.x = .9;
    const tie = new THREE.Mesh(new THREE.TorusGeometry(.03, .01, 4, 8), glowMat(A)); tie.rotation.x = Math.PI / 2; p.add(tie);
    for (let i = 0; i < 3; i++) {
      const seg = limb(.12, .045 - i * .01, .035 - i * .01, 5, spec.hair, spec.hairLine); p.add(seg);
      tail.push(p); const n = joint(p, 0, -.12, 0); p = n;
    }
  }
  // arms
  const sw = M ? .3 : .2;
  const arm = s => {
    const sh = joint(spine, sw * s, chestH - .06, 0);
    if (M) { const delt = vec(new THREE.IcosahedronGeometry(.1, 0).scale(1, .9, .9), SK, SKL); sh.add(delt); }
    else { const pad = vec(new THREE.IcosahedronGeometry(.072, 0), F, L); sh.add(pad); }
    const up = M ? limb(.3, .085, .06, 6, SK, SKL) : limb(.29, .055, .045, 6, F, L); sh.add(up);
    if (!M) up.add(lines([.05 * s, -.02, 0, .04 * s, -.27, 0], A));
    const el = joint(sh, 0, M ? -.3 : -.29, 0);
    el.add(M ? limb(.27, .065, .045, 6, SK, SKL) : limb(.26, .045, .036, 6, SK, SKL));
    const hand = joint(el, 0, -.27, 0);
    hand.add(vec(new THREE.BoxGeometry(.06, .09, .035).translate(0, -.04, 0), M ? SK : F, M ? SKL : A));
    return { sh, el, hand };
  };
  const aL = arm(1), aR = arm(-1);
  // legs
  const leg = s => {
    const hp = joint(hips, (M ? .1 : .09) * s, -.02, 0);
    const th = limb(legLen * .5, M ? .1 : .085, M ? .07 : .06, 7, F, L); hp.add(th);
    if (!M) th.add(lines([.075 * s, -.02, 0, .055 * s, -.44, 0], A));
    const kn = joint(hp, 0, -legLen * .5, 0);
    kn.add(limb(legLen * .46, M ? .07 : .058, M ? .05 : .042, 7, F, L));
    const an = joint(kn, 0, -legLen * .46, 0);
    const foot = vec(new THREE.BoxGeometry(M ? .1 : .085, .06, M ? .24 : .2).translate(0, -.025, .05), F, M ? L : A); an.add(foot);
    return { hp, kn, an };
  };
  const lL = leg(1), lR = leg(-1);
  root.userData.rig = { body, hips, spine, neckJ, headJ, aL, aR, lL, lR, tail, M, phase: 0, tailV: [0, 0, 0], tailA: [0, 0, 0] };
  return root;
}

/* pose: {walk:0..1 speed, air, climb, shoot, shield, dead, flex, pushup, dangle, talk} */
function animHuman(root, dt, st) {
  const R = root.userData.rig; if (!R) return;
  const t = (R.t = (R.t || 0) + dt);
  const w = st.walk || 0;
  R.phase += dt * (st.climb ? 7 : 4 + w * 7) * (st.climb ? (st.climbMove ? 1 : 0) : (w > .05 ? 1 : .0));
  const ph = R.phase, s = Math.sin(ph), c = Math.cos(ph);
  const sm = (o, k, v) => { o.rotation[k] = lerp(o.rotation[k], v, 1 - Math.exp(-dt * 16)); };
  let hy = 0, spX = 0, spY = 0;
  let laX = 0, laZ = .08, leX = 0, raX = 0, raZ = -.08, reX = 0, lhX = 0, lkX = 0, rhX = 0, rkX = 0, headX = 0, headY = 0, bodyX = 0;
  if (st.dead) {
    bodyX = -1.45; laX = -2.6; raX = -2.4; laZ = .5; raZ = -.5; lkX = .3; rkX = .5; lhX = -.2;
  } else if (st.pushup) {
    const p = (Math.sin(t * 5) + 1) / 2;
    bodyX = 1.45 - 0.02; laX = -1.5; raX = -1.5; leX = -.6 * p - .1; reX = leX; headX = -.5;
  } else if (st.climb) {
    const p = st.climbMove ? 1 : 0;
    laX = -2.6 + s * .4 * p; raX = -2.6 - s * .4 * p; leX = -.6 - Math.max(0, s) * .5 * p; reX = -.6 - Math.max(0, -s) * .5 * p;
    lhX = -.8 - s * .5 * p; rhX = -.8 + s * .5 * p; lkX = 1.2 + s * .3 * p; rkX = 1.2 - s * .3 * p; headX = -.3;
  } else if (st.dangle) {
    laX = -2.9; raX = -2.9; laZ = .3; raZ = -.3; lhX = Math.sin(t * 9) * .6; rhX = -Math.sin(t * 9) * .6; lkX = .6 + Math.sin(t * 9 + 1) * .5; rkX = .6 - Math.sin(t * 9 + 1) * .5;
    headX = Math.sin(t * 3) * .2;
  } else if (st.air) {
    laX = -.4; raX = -.4; laZ = .7; raZ = -.7; leX = -.8; reX = -.8; lhX = -.9; lkX = 1.3; rhX = -.3; rkX = .8;
  } else {
    lhX = -s * .75 * w; rhX = s * .75 * w; lkX = Math.max(0, c) * 1.1 * w + .05; rkX = Math.max(0, -c) * 1.1 * w + .05;
    laX = s * .7 * w; raX = -s * .7 * w; leX = -.35 * w - .12; reX = -.35 * w - .12;
    hy = Math.abs(c) * .05 * w; spX = .12 * w;
    // idle breathing / weight shift
    spY = Math.sin(t * 1.3) * .03 * (1 - w); headY = Math.sin(t * .7) * .25 * (1 - w);
  }
  if (st.flex && !st.dead) { laX = 0; laZ = 1.5; leX = -2.2; raZ = -1.5; raX = 0; reX = -2.2; headX = -.15; }
  if (st.talk && !st.dead && !st.flex) { raX = -1.0 + Math.sin(t * 6) * .3; reX = -1.2; raZ = -.3; }
  if (st.shoot && !st.dead) { raX = -1.55; reX = -.05; raZ = .05; spY += .15; }
  if (st.shield && !st.dead) { laX = -1.4; leX = -1.4; raX = -1.4; reX = -1.4; laZ = -.3; raZ = .3; }
  if (st.point && !st.dead) { raX = -1.6; reX = 0; raZ = -.2; }
  sm(R.body, 'x', bodyX);
  R.hips.position.y = (R.M ? .98 : .96) + hy;
  sm(R.spine, 'x', spX); sm(R.spine, 'y', spY);
  sm(R.headJ, 'x', headX); sm(R.headJ, 'y', headY);
  sm(R.aL.sh, 'x', laX); sm(R.aL.sh, 'z', laZ); sm(R.aL.el, 'x', leX);
  sm(R.aR.sh, 'x', raX); sm(R.aR.sh, 'z', raZ); sm(R.aR.el, 'x', reX);
  sm(R.lL.hp, 'x', lhX); sm(R.lL.kn, 'x', lkX); sm(R.lR.hp, 'x', rhX); sm(R.lR.kn, 'x', rkX);
  sm(R.lL.an, 'x', -lkX * .3 - lhX * .2); sm(R.lR.an, 'x', -rkX * .3 - rhX * .2);
  // ponytail spring
  const drive = -(st.accel || 0) * .25 + (st.air ? .4 : 0) + Math.sin(t * 2) * .05 + w * .5 * Math.sin(ph * 2) * .3;
  R.tail.forEach((j, i) => {
    const target = (i === 0 ? .9 : -.3) + drive * (i + 1) * .3;
    R.tailV[i] += (target - j.rotation.x) * 90 * dt; R.tailV[i] *= Math.exp(-7 * dt);
    j.rotation.x += R.tailV[i] * dt;
    j.rotation.z = Math.sin(t * 3 + i) * .08 * (1 + w);
  });
}

/* ---------- the robot ---------- */
function makeRobot(col = DAY ? 0x2a2a2a : 0xff2a4a, face = DAY ? 0x7d848c : 0x4a0f1c) {
  const root = new THREE.Group();
  const L = col, F = face;
  const body = joint(root, 0, 0, 0);
  const hips = joint(body, 0, 2.0, 0);
  hips.add(vec(new THREE.BoxGeometry(1.1, .4, .7), F, L));
  const spine = joint(hips, 0, .25, 0);
  const torG = new THREE.CylinderGeometry(1.15, .7, 1.5, 4, 1); torG.rotateY(Math.PI / 4); torG.scale(1, 1, .62); torG.translate(0, .75, 0);
  spine.add(vec(torG, F, L, 10));
  // ribs
  const rib = []; for (let i = 0; i < 4; i++) { const y = .3 + i * .26, w = .55 + i * .1; rib.push(-w, y, .52, -w * .55, y, .58, w * .55, y, .58, w, y, .52); }
  spine.add(lines(rib, L, .6));
  // core
  const core = new THREE.Group(); core.position.set(0, .95, .52); spine.add(core);
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(.26, .045, 6, 16), glowMat(0xffd23d)); core.add(coreRing);
  const coreIn = new THREE.Mesh(new THREE.CircleGeometry(.2, 16), new THREE.MeshBasicMaterial({ color: 0xff6a1a })); coreIn.position.z = .01; core.add(coreIn);
  // backpack + thrusters
  const pack = vec(new THREE.BoxGeometry(1.0, .9, .4), F, L); pack.position.set(0, .9, -.55); spine.add(pack);
  const thr = [];
  [-1, 1].forEach(s => { const t = vec(new THREE.CylinderGeometry(.16, .24, .5, 8), F, 0xffd23d); t.position.set(.35 * s, .4, -.6); spine.add(t); thr.push(t); });
  // head
  const neck = joint(spine, 0, 1.5, 0);
  const headG = new THREE.BoxGeometry(.7, .5, .6); const head = vec(headG, F, L); head.position.y = .3; neck.add(head);
  const jaw = vec(new THREE.BoxGeometry(.56, .16, .5), F, L); jaw.position.set(0, .03, .06); neck.add(jaw);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(.6, .1, .02), glowMat(0x330006)); visor.position.set(0, .34, .31); neck.add(visor);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(DAY ? .18 : .14, DAY ? .1 : .08, .03), glowMat(DAY ? 0xffd23d : 0xff2a4a)); eye.position.set(0, .34, .32); neck.add(eye);
  const ant = lines([.2, .55, 0, .3, 1.0, -.05], L); neck.add(ant);
  const antTip = new THREE.Mesh(new THREE.OctahedronGeometry(.05), glowMat(0xffd23d)); antTip.position.set(.3, 1.0, -.05); neck.add(antTip);
  // arms
  const arm = s => {
    const sh = joint(spine, 1.05 * s, 1.3, 0);
    sh.add(vec(new THREE.IcosahedronGeometry(.32, 0), F, L));
    const up = vec(new THREE.BoxGeometry(.3, .8, .3).translate(0, -.45, 0), F, L); sh.add(up);
    const el = joint(sh, 0, -.9, 0);
    el.add(vec(new THREE.BoxGeometry(.42, .85, .42).translate(0, -.45, 0), F, L));
    el.add(lines([0, -.1, .22, 0, -.8, .22], 0xffd23d, .8));
    const hand = joint(el, 0, -.95, 0);
    hand.add(vec(new THREE.BoxGeometry(.38, .22, .32), F, L));
    const fingers = [];
    for (let i = 0; i < 3; i++) {
      const f = joint(hand, (i - 1) * .12, -.1, i === 1 ? -.1 : .08);
      f.add(vec(new THREE.BoxGeometry(.08, .32, .08).translate(0, -.16, 0), F, L));
      fingers.push(f);
    }
    return { sh, el, hand, fingers };
  };
  const aL = arm(1), aR = arm(-1);
  const leg = s => {
    const hp = joint(hips, .42 * s, -.1, 0);
    hp.add(vec(new THREE.BoxGeometry(.38, .95, .42).translate(0, -.45, 0), F, L));
    const kn = joint(hp, 0, -.95, 0);
    kn.add(vec(new THREE.IcosahedronGeometry(.22, 0), F, L));
    kn.add(vec(new THREE.CylinderGeometry(.24, .32, .9, 6).translate(0, -.45, 0), F, L));
    const foot = vec(new THREE.BoxGeometry(.6, .2, .85).translate(0, -.95, .12), F, L); kn.add(foot);
    return { hp, kn };
  };
  const lL = leg(1), lR = leg(-1);
  root.userData.rig = { body, hips, spine, neck, aL, aR, lL, lR, core, coreRing, coreIn, eye, visor, thr, t: 0, heat: 0 };
  return root;
}
/* pose: {mode:'idle'|'wind'|'throw'|'grab'|'fly'|'stomp'|'swing'|'over'|'walk'|'hold', k:0..1} */
function animRobot(root, dt, st) {
  const R = root.userData.rig; R.t += dt; const t = R.t;
  const sm = (o, k, v, sp = 10) => { o.rotation[k] = lerp(o.rotation[k], v, 1 - Math.exp(-dt * sp)); };
  let spX = 0, spY = 0, nX = 0, nY = Math.sin(t * .8) * .3, laX = 0, laZ = .15, leX = -.3, raX = 0, raZ = -.15, reX = -.3, lhX = 0, lkX = 0, rhX = 0, rkX = 0, hy = 2.0, fing = .2;
  const m = st.mode || 'idle', k = st.k || 0;
  if (m === 'idle') { spY = Math.sin(t * .6) * .1; hy += Math.sin(t * 2) * .03; laX = Math.sin(t * 1.2) * .1; raX = -Math.sin(t * 1.2) * .1; }
  if (m === 'wind') { raX = -2.8 * k; reX = -1.4 * k; spY = -.4 * k; spX = -.15 * k; nX = -.2 * k; fing = .5; }
  if (m === 'throw') { raX = lerp(-2.8, -.6, k); reX = lerp(-1.4, -.1, k); spY = lerp(-.4, .35, k); spX = .25 * Math.sin(k * Math.PI); fing = -.2; }
  if (m === 'grab') { raX = -1.2 * k; reX = -.6 * k; raZ = -.6 * k; spY = -.5 * k; spX = .3 * k; hy -= .3 * k; lkX = .5 * k; lhX = -.4 * k; rkX = .5 * k; rhX = -.4 * k; fing = .6 - k * .5; }
  if (m === 'hold') { raX = -.9; reX = -.9; raZ = -.5; fing = -.1; laX = -.2; spY = .1; }
  if (m === 'fly') { laX = .4; laZ = .5; raX = -.6; reX = -1.2; raZ = -.5; lhX = .3; rhX = .5; lkX = .6; rkX = .8; spX = .2; fing = -.1; }
  if (m === 'stomp') { const up = Math.sin(k * Math.PI); lhX = -.9 * up; lkX = 1.6 * up; rhX = -.9 * up; rkX = 1.6 * up; laX = -2.2 * up; raX = -2.2 * up; spX = -.2 * up; }
  if (m === 'swing') { spY = lerp(1.3, -1.3, k); raX = -1.6; reX = -.2; raZ = -.4; laX = .3; spX = .1; fing = -.1; }
  if (m === 'over') { spX = .35; nX = .5; laX = .2; raX = .2; laZ = .5; raZ = -.5; hy -= .35; lkX = .7; lhX = -.6; rkX = .7; rhX = -.6; }
  if (m === 'walk') { const s = Math.sin(t * 5); lhX = -s * .5; rhX = s * .5; lkX = Math.max(0, s) * .7; rkX = Math.max(0, -s) * .7; laX = s * .4; raX = -s * .4; hy += Math.abs(s) * .08; }
  if (m === 'lift') { laX = -2.5 + Math.sin(t * 1.3) * .08; raX = -2.5 - Math.sin(t * 1.3) * .08; leX = -.5; reX = -.5; laZ = .25; raZ = -.25; spX = .25; nX = -.25; fing = .7; }
  if (m === 'dead') { spX = .8; nX = .7; laX = .6; raX = .6; hy -= 1.0; lkX = 1.6; lhX = -1.6; rkX = 1.6; rhX = -1.6; }
  R.hips.position.y = lerp(R.hips.position.y, hy, 1 - Math.exp(-dt * 12));
  sm(R.spine, 'x', spX); sm(R.spine, 'y', spY, m === 'swing' ? 20 : 10); sm(R.neck, 'x', nX); sm(R.neck, 'y', nY);
  sm(R.aL.sh, 'x', laX); sm(R.aL.sh, 'z', laZ); sm(R.aL.el, 'x', leX);
  sm(R.aR.sh, 'x', raX, m === 'throw' ? 22 : 10); sm(R.aR.sh, 'z', raZ); sm(R.aR.el, 'x', reX);
  sm(R.lL.hp, 'x', lhX); sm(R.lL.kn, 'x', lkX); sm(R.lR.hp, 'x', rhX); sm(R.lR.kn, 'x', rkX);
  [R.aL, R.aR].forEach(a => a.fingers.forEach((f, i) => sm(f, 'x', (i === 1 ? -fing : fing))));
  // eye scan
  R.eye.position.x = Math.sin(t * (st.angry ? 7 : 2.2)) * .22;
  // core heat glow
  const heat = st.heat || 0;
  R.coreIn.material.color.setRGB(1, .4 + .6 * heat * (0.6 + .4 * Math.sin(t * 20)), .1 + heat * .8);
  R.core.scale.setScalar(1 + heat * .35 * (0.5 + .5 * Math.sin(t * 14)));
  R.thr.forEach(o => o.visible = true);
}

/* ---------- props ---------- */
function makeBallMesh(type, r) {
  const g = new THREE.Group();
  const cols = { normal: 0xe8fbff, heavy: 0xff9a3d, split: 0x7dff6a, bomb: 0xff3d5a, debris: 0xd38bff, dumbbell: 0xffd23d, deflect: 0xffffff };
  const col = cols[type] || 0xffffff;
  if (type === 'dumbbell') {
    [-1, 1].forEach(s => { const b = vec(new THREE.IcosahedronGeometry(r * .62, 0), 0x4a4a4a, col); b.position.x = s * r * .6; g.add(b); });
    g.add(vec(new THREE.CylinderGeometry(r * .12, r * .12, r * 1.4, 6).rotateZ(Math.PI / 2), 0x4a4a4a, col));
  } else if (type === 'debris') {
    g.add(vec(new THREE.OctahedronGeometry(r, 0).scale(1, .7, 1.2), 0x3a2050, col));
  } else if (DAY && type !== 'deflect') {
    const base = { normal: 0x2a2a30, heavy: 0x6a3a1a, split: 0x2a5a2a, bomb: 0x5a1010 }[type] || 0x2a2a30;
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshPhongMaterial({ color: base, specular: 0x888888, shininess: 60 })));
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * .985, r * .07, 6, 28), new THREE.MeshLambertMaterial({ color: { normal: 0x8a8a90, heavy: 0xc07a3a, split: 0x8ad06a, bomb: 0xff5a3a }[type] || 0x8a8a90 }));
    g.add(band); const b2 = band.clone(); b2.rotation.y = Math.PI / 2; g.add(b2);
    if (type === 'bomb') { const fuse = new THREE.Mesh(new THREE.OctahedronGeometry(r * .28), glowMat(0xffd23d)); fuse.position.y = r; g.add(fuse); g.userData.fuse = fuse; }
  } else {
    g.add(vec(new THREE.IcosahedronGeometry(r, type === 'heavy' ? 2 : 1), ({ normal: 0x6a7480, heavy: 0x5a3010, split: 0x1f5a1f, bomb: 0x5a0e1a })[type] || 0x6a7480, col, 30, .7));
    if (type === 'bomb') {
      const fuse = new THREE.Mesh(new THREE.OctahedronGeometry(r * .28), glowMat(0xffd23d)); fuse.position.y = r; g.add(fuse); g.userData.fuse = fuse;
    }
    if (type === 'split') { g.add(lines([-r * 1.02, 0, 0, r * 1.02, 0, 0, 0, -r * 1.02, 0, 0, r * 1.02, 0], 0xffffff, .8)); }
    if (type === 'heavy') { const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.01, r * .06, 4, 20), glowMat(0xffd23d)); g.add(band); }
  }
  g.userData.col = col;
  return g;
}
function makeShadowRing() {
  const m = new THREE.Mesh(new THREE.RingGeometry(.7, .85, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3d5a, transparent: true, opacity: .8, depthWrite: false }));
  m.renderOrder = 2; return m;
}
function makePickup() {
  const g = new THREE.Group();
  const gun = new THREE.Group(); g.add(gun);
  gun.add(vec(new THREE.BoxGeometry(.7, .16, .16), 0x150510, 0xff3d8b));
  gun.add(vec(new THREE.BoxGeometry(.14, .3, .14).translate(-.2, -.18, 0), 0x150510, 0xff3d8b));
  gun.add(vec(new THREE.CylinderGeometry(.09, .09, .3, 6).rotateZ(Math.PI / 2).translate(.45, 0, 0), 0x150510, 0xffd23d));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.6, .025, 4, 32), glowMat(0xff3d8b)); ring.rotation.x = Math.PI / 2; g.add(ring);
  const ring2 = ring.clone(); ring2.scale.setScalar(.75); g.add(ring2);
  g.userData = { gun, ring, ring2 };
  return g;
}
function makeShield() {
  const m = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.05, 1)), new THREE.LineBasicMaterial({ color: 0x58b8ff, transparent: true, opacity: .9 }));
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(1.03, 1), new THREE.MeshBasicMaterial({ color: 0x58b8ff, transparent: true, opacity: .08, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.add(inner); m.position.y = .9; return m;
}
function makeBeam(col) {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(.7, .9, 4, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  cone.position.y = 2; g.add(cone);
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.8, .02, 4, 24), glowMat(col)); r.rotation.x = Math.PI / 2; r.position.y = .1 + i * 1.3; g.add(r); }
  g.userData.cone = cone;
  return g;
}
function makeFlameCore() {
  const g = new THREE.Group();
  g.add(vec(new THREE.OctahedronGeometry(.32, 0).scale(1, 1.4, 1), 0x8a3000, 0xffb13d));
  const eyeM = glowMat(0xffffff);
  [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.BoxGeometry(.08, .04, .02), eyeM); e.position.set(.1 * s, .1, .3); e.rotation.z = .4 * s; g.add(e); });
  return g;
}
/* character factories */
const SIS_SPEC = DAY ? { kind: 'sis', face: 0xc23a2c, line: 0x4a1410, accent: 0x2f6db5, skin: 0xe6b08a, skinLine: 0x7a4a30, hair: 0x7a4020, hairLine: 0x3a1a0a, eyes: 0x222222 } : { kind: 'sis', face: 0x0f4a52, line: 0x3dffd0, accent: 0xff3d8b, skin: 0x6a3c2c, skinLine: 0xffc2a8, hair: 0x5a1010, hairLine: 0xff5a4a, eyes: 0xbffcff };
const DAN_SPEC = DAY ? { kind: 'dan', face: 0x34548a, line: 0x182a48, accent: 0xd8a830, skin: 0xe0a878, skinLine: 0x6a3a20, shades: 0x222222 } : { kind: 'dan', face: 0x26262c, line: 0xffd23d, accent: 0xffd23d, skin: 0x7a4a26, skinLine: 0xffb070, shades: 0xffffff };
