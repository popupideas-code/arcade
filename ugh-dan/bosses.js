'use strict';
/* ===== bosses + story cinematics ===== */

function buildArena(themeKey, shape = 'circle', RAD = 7.5) {
  clearWorld();
  W.mode = 'boss'; W.theme = THEMES[themeKey]; BG.theme(W.theme); W.ice = false; W.T = 0; W.hw = RAD;
  W.tiers = [{ i: 0, y: 0, z0: RAD, z1: -RAD, dir: 0, conv: 0 }];
  const th = W.theme;
  if (DAY) { W.groundFn = shape === 'circle' ? (x, z) => x * x + z * z < RAD * RAD ? 0 : VOID : (x, z) => Math.abs(x) < RAD && Math.abs(z) < RAD ? 0 : VOID; ILL.arena(shape, RAD); return; }
  if (shape === 'circle') {
    W.groundFn = (x, z) => x * x + z * z < RAD * RAD ? 0 : VOID;
    const disk = vec(new THREE.CylinderGeometry(RAD, RAD * .8, 1.6, 40, 1), faceMat(th.face), lineMat(th.line), 10); disk.position.y = -.8; W.geo.add(disk);
    const gp = [];
    for (let r = 1.5; r < RAD; r += 1.5) for (let k = 0; k < 48; k++) { const a0 = k / 48 * 6.283, a1 = (k + 1) / 48 * 6.283; gp.push(Math.cos(a0) * r, .01, Math.sin(a0) * r, Math.cos(a1) * r, .01, Math.sin(a1) * r); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; gp.push(Math.cos(a) * 1.5, .01, Math.sin(a) * 1.5, Math.cos(a) * RAD, .01, Math.sin(a) * RAD); }
    W.geo.add(lines(gp, lineMat(th.grid)));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(RAD, .06, 4, 64), glowMat(th.line)); rim.rotation.x = Math.PI / 2; W.geo.add(rim);
    // pillar into the abyss
    const pil = []; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; pil.push(Math.cos(a) * RAD * .8, -1.6, Math.sin(a) * RAD * .8, Math.cos(a) * 2, -26, Math.sin(a) * 2); }
    W.geo.add(lines(pil, lineMat(th.line, .35)));
  } else {
    W.groundFn = (x, z) => Math.abs(x) < RAD && Math.abs(z) < RAD ? 0 : VOID;
    const slab = vec(new THREE.BoxGeometry(RAD * 2, 1.2, RAD * 2), faceMat(th.face), lineMat(th.line), 10); slab.position.y = -.6; W.geo.add(slab);
    const gp = []; for (let i = -RAD + 1; i < RAD; i += 1) gp.push(i, .01, -RAD, i, .01, RAD, -RAD, .01, i, RAD, .01, i);
    W.geo.add(lines(gp, lineMat(th.grid)));
    // under-truss
    const tr = []; for (let i = -RAD; i <= RAD; i += RAD / 2) tr.push(i, -1.2, -RAD, 0, -9, 0, i, -1.2, RAD, 0, -9, 0, -RAD, -1.2, i, 0, -9, 0, RAD, -1.2, i, 0, -9, 0);
    W.geo.add(lines(tr, lineMat(th.line, .4)));
  }
}
const bossCam = (focus) => () => {
  const portrait = R.h > R.w;
  const fx = focus ? focus().x : 0, fz = focus ? focus().z : -3;
  return { x: lerp(P.x, fx, .3) * (portrait ? .75 : .5), y: 0, z: lerp(P.z, fz, .3) * .7 + 1, off: portrait ? [0, 16, 14] : [0, 12.5, 13], look: [0, .4, -3] };
};
const bossSun = () => ({ x: 0, y: 24, z: -190, gridY: -30, mtnY: -26 });
function robotHandWorld() { return W.root.worldToLocal(ROBOT.userData.rig.aR.hand.getWorldPosition(new THREE.Vector3())); }
function throwAt(type, from, tx, tz, tFlight = .9, extra) {
  const vy = (0 - from.y) / tFlight + .5 * G * tFlight;
  return spawnBall(type, from.x, from.y, from.z, (tx - from.x) / tFlight, vy, (tz - from.z) / tFlight, extra);
}
function sectorMesh(a, half, rad, col) {
  const g = new THREE.RingGeometry(.6, rad, 24, 1, a - Math.PI / 2 - half, half * 2); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  m.position.y = .04; return m;
}
function sparks(x, y, z, col, n = 14) { PT.burst(x, y, z, n, 6, .5, .3, col, 0xffffff, -8); }
function bossDown(B, outroSteps, after) {
  B.dead = true; STATE = 'cine'; hideCtrl(); hideBubbles();
  W.balls.forEach(b => shatter(b)); W.flames.forEach(f => { f.dead = true; W.root.remove(f.mesh); }); W.flames = [];
  W.rings.forEach(r => W.root.remove(r.mesh)); W.rings = [];
  addScore(5000);
  sfx('boom'); flash(.6); camShake(1);
  runCine(outroSteps, after || (() => bossWinPanel()));
}
function bossWinPanel() {
  STATE = 'panel'; hud();
  if (RUN.score > SAVE.best) { SAVE.best = RUN.score; save(); }
  panel(`<h2 style="color:var(--c2);text-shadow:0 0 10px var(--c2)">BOSS DOWN</h2>
    <div class="stats"><span>Boss bonus</span><b>+5000</b><span>Score</span><b>${RUN.score}</b><span>Lives</span><b>${RUN.lives}</b></div>
    <div class="quote"><span class="who">${N().toUpperCase()}</span>"${pick(["Can we be done now? We're not done. Got it.", "I'd like to speak to the robot's manager.", "Every time I save him, he gets more annoying."])}"</div>
    <div class="row"><button class="btn" id="bNext">Onward. Ugh.</button></div>`);
  bindBtn('bNext', () => startStage(STAGE + 1));
}
function flyOffWithDan(rig) {
  // returns a tick fn that flies the robot up and away with thrusters
  let t = 0;
  return dt => {
    t += dt; ST.robot = { mode: 'fly' };
    ROBOT.position.y += dt * (1.5 + t * 7); ROBOT.position.z -= dt * t * 3; ROBOT.rotation.x = -.2;
    rig.thr.forEach(th => { const p = W.root.worldToLocal(th.getWorldPosition(new THREE.Vector3())); for (let i = 0; i < 3; i++) PT.emit(p.x, p.y - .3, p.z, rand(-.5, .5), -rand(6, 10), rand(-.5, .5), .5, .7, 0xffd23d, 0xff2a00, 0, 1); });
  };
}
function grabDanToHand(club) {
  const rig = ROBOT.userData.rig;
  rig.aR.hand.add(DAN);
  if (club) { DAN.position.set(0, -.15, 0); DAN.rotation.set(Math.PI, 0, 0); }
  else { DAN.position.set(0, -1.78, .15); DAN.rotation.set(0, 0, 0); }
  DAN.scale.setScalar(1); ST.dan.dangle = true; BEAM.visible = false; if (BEAM.parent) BEAM.parent.remove(BEAM);
}

/* ---------------- BOSS: the robot (and the final core) ---------------- */
function robotBoss(o) {
  const B = { id: o.id, hp: o.hp, maxHp: o.hp, armed: true, spawn: { x: 0, z: 4.6 }, state: 'idle', t: 0, wait: 1.2, n: 0, seq: 0, sector: null, clankT: 0, rx: 0, rz: -3.6, debT: 0 };
  const rig = ROBOT.userData.rig;
  B.cam = bossCam(() => ({ x: B.rx, z: B.rz })); B.sunAt = bossSun;
  B.build = () => {
    buildArena(o.theme, 'circle', 7.5);
    if (o.pits) { [[-4.2, 1.5], [4.2, 1.5]].forEach(([x, z]) => { const p = { i: 0, x, z, r: .72, y: 0 }; W.pits.push(p); const ring = new THREE.Mesh(new THREE.TorusGeometry(p.r, .05, 4, 24), glowMat(0xff7a1a)); ring.rotation.x = Math.PI / 2; ring.position.set(x, .03, z); W.geo.add(ring); const disk = new THREE.Mesh(new THREE.CircleGeometry(p.r, 24), new THREE.MeshBasicMaterial({ color: 0x3a0c00 })); disk.rotation.x = -Math.PI / 2; disk.position.set(x, .015, z); W.geo.add(disk); }); }
    resetChar(ROBOT, B.rx, 0, B.rz, 0); ST.robot = { mode: 'hold' };
    grabDanToHand(true);
    resetPlayer(B.spawn.x, B.spawn.z);
  };
  B.respawn = () => { B.state = 'idle'; B.t = 0; B.wait = 1.6; if (B.sector) { W.root.remove(B.sector); B.sector = null; } };
  B.aimPoint = () => W.root.worldToLocal(rig.core.getWorldPosition(new THREE.Vector3()));
  B.hitsPlayer = () => dist2(P.x, P.z, B.rx, B.rz) < 1.3 * 1.3 && P.y < 3.5;
  B.block = (x, z) => dist2(x, z, B.rx, B.rz) < 1.1 * 1.1;
  B.boltHit = b => {
    if (dist2(b.x, b.z, B.rx, B.rz) > 1.4 * 1.4 || b.y > 4.6 || b.y < 0) return false;
    if (B.state === 'over') {
      B.hp -= o.dmg || 4; sparks(b.x, b.y, b.z, 0xffd23d, 18); sfx('clank'); haptic(8);
      if (B.hp <= 0) B.die();
    } else {
      sparks(b.x, b.y, b.z, 0xffffff, 6); sfx('clank');
      if ((B.clankT -= 1) <= 0) { B.clankT = 14; say(Math.random() < .5 ? 'dan' : 'robot', Math.random() < .5 ? pick(["Aim for the glowy bit, genius!", "It only gets hurt when it's overheating! Everyone knows that!"]) : pick(["INEFFECTIVE.", "THAT TICKLES. I DO NOT TICKLE."])); }
    }
    return true;
  };
  const phase2 = () => B.hp < B.maxHp * .5;
  const SEQ = ['throw', 'stomp', 'swing', 'throw', 'swing', 'stomp'];
  B.update = dt => {
    if (B.dead) return;
    B.t += dt;
    // face + drift toward player
    const ang = Math.atan2(P.x - B.rx, P.z - B.rz);
    let d = ang - ROBOT.rotation.y; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
    if (B.state !== 'swing' || B.t < .8) ROBOT.rotation.y += d * (1 - Math.exp(-dt * (B.state === 'idle' ? 3 : 1.5)));
    const sp = o.speed || 1;
    if (B.state === 'idle') {
      ST.robot = { mode: 'hold' };
      const tx = clamp(P.x * .5, -3, 3), tz = clamp(P.z * .3 - 2.5, -4.5, -1);
      B.rx += (tx - B.rx) * dt * .5; B.rz += (tz - B.rz) * dt * .5;
      if (B.t > B.wait) {
        B.n++;
        if (B.n % (phase2() ? 4 : 3) === 0) { B.state = 'over'; sfx('alarm'); toast('OVERHEATING', 'SHOOT THE CORE', 1.4); say('robot', pick(['WARNING: CORE TEMPERATURE CRITICAL.', 'VENTING. DO NOT LOOK AT ME.'])); }
        else B.state = SEQ[B.seq++ % SEQ.length];
        B.t = 0; B.fired = 0;
      }
    } else if (B.state === 'stomp') {
      const k = Math.min(1, B.t / (1 / sp)); ST.robot = { mode: 'stomp', k }; ROBOT.position.y = Math.sin(k * Math.PI) * 1.4;
      if (k >= 1 && !B.fired) {
        B.fired = 1; ROBOT.position.y = 0; sfx('thud'); camShake(.6); haptic(30);
        spawnRing(B.rx, B.rz, 0, 6.5 * sp, 0xff3d5a); PT.burst(B.rx, .2, B.rz, 40, 8, .6, .4, 0xff3d5a, 0xffd23d, -2);
        if (phase2()) setTimeout(() => { if (!B.dead && STATE === 'play') spawnRing(B.rx, B.rz, 0, 6.5 * sp, 0xff3d5a); }, 480 / sp);
        if (o.id === 'core') setTimeout(() => { if (!B.dead && STATE === 'play') spawnRing(B.rx, B.rz, 0, 8, 0xff4df0); }, 900);
        if (Math.random() < .3) say('dan', pick(["Whoa — head rush!", "WATCH THE HAIR!", "Bro, my FACE!"]));
      }
      if (B.t > 1 / sp + .7) { B.state = 'idle'; B.t = 0; B.wait = .8 / sp; }
    } else if (B.state === 'throw') {
      ST.robot = { mode: B.t < .55 ? 'wind' : 'throw', k: B.t < .55 ? B.t / .55 : Math.min(1, (B.t - .55) / .3) };
      if (B.t > .7 && B.fired < (phase2() ? 3 : 2)) {
        const lead = B.fired * .5;
        const type = o.id === 'core' && Math.random() < .3 ? 'bomb' : (Math.random() < .2 ? 'split' : 'normal');
        throwAt(type, robotHandWorld(), P.x + P.vx * lead + rand(-1, 1), P.z + P.vz * lead + rand(-1, 1), .85);
        B.fired++; B.t = .55; sfx('robot');
      }
      if (B.fired >= (phase2() ? 3 : 2) && B.t > .9) { B.state = 'idle'; B.t = 0; B.wait = 1 / sp; }
    } else if (B.state === 'swing') {
      if (!B.sector) { B.sa = ROBOT.rotation.y; B.sector = sectorMesh(B.sa, 1.05, 6.6, 0xff2a4a); B.sector.position.set(B.rx, .04, B.rz); W.root.add(B.sector); sfx('alarm'); }
      B.sector.material.opacity = .2 + .25 * (Math.sin(B.t * 22) > 0 ? 1 : 0);
      const tele = .95 / sp;
      ST.robot = { mode: 'swing', k: B.t < tele ? 0 : Math.min(1, (B.t - tele) / .3) };
      if (B.t > tele && B.t < tele + .35) {
        B.sector.material.opacity = .6;
        const dx = P.x - B.rx, dz = P.z - B.rz, dd = Math.hypot(dx, dz); let da = Math.atan2(dx, dz) - B.sa; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
        if (dd < 6.6 && Math.abs(da) < 1.05 && P.y < .75 && P.inv <= 0 && P.state !== 'dead') { if (P.shielding) { P.shieldE = 0; sfx('deflect'); P.vx = dx / dd * 8; P.vz = dz / dd * 8; } else die('swing'); }
        if (!B.fired) { B.fired = 1; sfx('thud'); camShake(.3); say('dan', pick(["Watch the hair!", "WHEEEE — I mean, ow!", "I'm a WEAPON now?!", "Not the face! It's my money maker!"])); }
      }
      if (B.t > tele + .7) { W.root.remove(B.sector); B.sector.geometry.dispose(); B.sector = null; B.state = 'idle'; B.t = 0; B.wait = .9 / sp; }
    } else if (B.state === 'over') {
      ST.robot = { mode: 'over', heat: 1 };
      if (Math.random() < .6) { const p = B.aimPoint(); PT.emit(p.x + rand(-.6, .6), p.y + 1.6, p.z + rand(-.4, .4), rand(-.5, .5), rand(2, 4), rand(-.5, .5), 1, .8, 0xffffff, 0x555555, 0, 1); }
      if (B.t > (o.overT || 4.5)) { B.state = 'idle'; B.t = 0; B.wait = 1; say('robot', 'COOLANT RESTORED.'); }
    }
    if (B.state !== 'over') ST.robot.heat = 0;
    ROBOT.position.x = B.rx; ROBOT.position.z = B.rz;
    if (o.debris) { B.debT += dt; if (B.debT > (phase2() ? 1.1 : 1.8)) { B.debT = 0; spawnBall('debris', clamp(P.x + rand(-2.5, 2.5), -6, 6), 16, clamp(P.z + rand(-2.5, 2.5), -6, 6), 0, -2, 0); } }
    // fire pits in the core arena
    for (const p of W.pits) if (Math.random() < .8) PT.emit(p.x + rand(-.5, .5), .1, p.z + rand(-.5, .5), 0, rand(1.5, 3), 0, rand(.4, .8), rand(.4, .8), 0xffd23d, 0xff2a00, 0, 1);
  };
  B.die = () => {
    if (B.dead) return;
    if (B.sector) { W.root.remove(B.sector); B.sector = null; }
    ST.robot = { mode: 'dead' };
    let boomT = 0;
    CINE.tick = dt => { boomT += dt; if (boomT > .25 && Math.random() < .3) { const p = B.aimPoint(); PT.burst(p.x + rand(-1, 1), p.y + rand(-1, 1.5), p.z + rand(-1, 1), 25, 6, .7, .5, 0xffd23d, 0xff2a00, -2); sfx('shatter'); } };
    o.outro(B);
  };
  B.intro = () => o.intro(B);
  return B;
}

/* ---------------- BOSS: ball factory ---------------- */
function factoryBoss() {
  const B = { id: 'factory', hp: 12, maxHp: 12, armed: true, spawn: { x: 0, z: 4.6 }, t: 0, pat: null, patI: 0, rest: 1.5, vents: [], clankT: 0 };
  B.cam = bossCam(() => ({ x: 0, z: -5 })); B.sunAt = bossSun;
  let mach, hop;
  B.build = () => {
    buildArena('teal', 'circle', 7.5);
    const prevG = W.groundFn; W.groundFn = (x, z) => (z < -6 && Math.abs(x) < 5.6) ? 6 : prevG(x, z);
    mach = new THREE.Group(); W.geo.add(mach);
    const body = vec(new THREE.BoxGeometry(11.2, 4.6, 3), faceMat(0x020c12), lineMat(0x3de8ff), 10); body.position.set(0, 2.3, -7.5); mach.add(body);
    const ribs = []; for (let x = -5; x <= 5; x += 1) ribs.push(x, 1.4, -5.99, x, 4.4, -5.99); for (let y = 1.6; y < 4.4; y += .6) ribs.push(-5.5, y, -5.99, 5.5, y, -5.99);
    mach.add(lines(ribs, lineMat(0x3de8ff, .3)));
    [-4.2, 4.2].forEach(x => { const st = vec(new THREE.CylinderGeometry(.45, .6, 3.2, 8), faceMat(0x020c12), lineMat(0x3de8ff), 10); st.position.set(x, 6, -8.2); mach.add(st); });
    // hopper with Dan in it
    hop = vec(new THREE.CylinderGeometry(2.4, 1.1, 2, 8, 1, true), faceMat(0x020c12, { side: THREE.DoubleSide, transparent: true, opacity: .5 }), lineMat(0xffd23d), 10); hop.position.set(0, 5.6, -7.4); mach.add(hop);
    W.root.add(DAN); DAN.position.set(0, 5.0, -7.2); DAN.rotation.set(0, 0, 0); DAN.scale.setScalar(1); ST.dan = { dangle: false };
    B.vents = [-3.6, 0, 3.6].map(x => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.85, .09, 6, 24), glowMat(0xff3d8b)); ring.position.set(x, .9, -5.95); mach.add(ring);
      const disk = new THREE.Mesh(new THREE.CircleGeometry(.78, 24), new THREE.MeshBasicMaterial({ color: 0x3a0820 })); disk.position.set(x, .9, -5.97); mach.add(disk);
      return { x, hp: 4, ring, disk };
    });
    W.forceFn = b => [b.vx * .55, b.vz * .82];
    // robot watches from above the machine
    resetChar(ROBOT, 0, 4.7, -9.4, 0); ST.robot = { mode: 'idle' };
    resetPlayer(B.spawn.x, B.spawn.z);
  };
  B.respawn = () => { B.pat = null; B.rest = 1.6; };
  const open = () => B.vents.filter(v => v.hp > 0);
  B.deflectTarget = b => { const o = open(); if (!o.length) return null; let best = o[0]; o.forEach(v => { if (Math.abs(v.x - b.x) < Math.abs(best.x - b.x)) best = v; }); return { x: best.x, z: -6.2 }; };
  B.aimPoint = () => null;
  B.boltHit = b => {
    if (b.z > -5.9 || Math.abs(b.x) > 5.6) return false;
    sparks(b.x, b.y, -5.9, 0xffffff, 5); sfx('clank');
    if ((B.clankT -= 1) <= 0) { B.clankT = 10; say('dan', pick(["Shooting it won't work! Bounce the balls back in with your shield! ...I read the manual.", "Use the SHIELD, sis. Bounce 'em into the holes. Basic physics. Which I know."])); }
    return true;
  };
  const fire = (v, ang, speed, type = 'normal') => {
    const b = spawnBall(type, v.x, .55, -5.4, Math.sin(ang) * speed, 0, Math.cos(ang) * speed); b.onGround = true;
    PT.burst(v.x, .9, -5.5, 8, 3, .3, .3, 0xff3d8b); v.ring.scale.setScalar(1.3);
  };
  const phase2 = () => B.hp <= 6;
  B.update = dt => {
    if (B.dead) return;
    B.t += dt;
    B.vents.forEach(v => { v.ring.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 6); if (v.hp <= 0 && Math.random() < .4) PT.emit(v.x + rand(-.4, .4), 1.2, -5.8, rand(-.3, .3), rand(1, 2.5), .3, 1.2, .8, 0x888888, 0x222222, 0, 1); });
    for (const x of [-4.2, 4.2]) if (Math.random() < .3) PT.emit(x, 7.7, -8.2, rand(-.2, .2), rand(2, 3), 0, 1.5, 1, 0x3de8ff, 0x0a2030, .5, .5);
    // hits on vents
    for (const b of W.balls) {
      if (b.dead || b.z > -5.45 || b.vz > 0 && b.z > -5.9) continue;
      const v = B.vents.find(v => v.hp > 0 && Math.abs(v.x - b.x) < 1.25);
      if (b.deflect > 0 && v) {
        v.hp--; B.hp--; sfx('boom'); camShake(.5); flash(.2, '#ff3d8b'); haptic(40);
        PT.burst(v.x, .9, -5.8, 50, 8, .8, .5, 0xff3d8b, 0xffd23d, -4);
        v.ring.material = glowMat(v.hp > 0 ? (v.hp === 2 ? 0xffa13d : 0xff3d3d) : 0x333333); v.disk.material.color.set(v.hp > 0 ? 0x3a0820 : 0x050505);
        addScore(1000, { x: v.x, y: 1.5, z: -5.5 }, 'JAMMED +1000');
        if (v.hp === 0) { toast('VENT JAMMED', '', 1.2); say('dan', pick(["Nice! I mean — I loosened it for you.", "Ha! Eat it, machine!", "Okay, that was kinda sick."])); }
        if (B.hp <= 0) { removeBall(b); B.die(); return; }
      } else PT.burst(b.x, b.y, -5.9, 8, 3, .3, .25, 0x3de8ff);
      removeBall(b);
    }
    if (B.pat) {
      const p = B.pat; p.t += dt;
      if (p.t >= p.next) {
        const o = open(); if (!o.length) { B.pat = null; return; }
        const bt = phase2() && Math.random() < .14 ? 'bomb' : (Math.random() < .12 ? 'split' : 'normal');
        const spd = phase2() ? 7.6 : 6.6;
        if (p.kind === 'fan') { const v = o[(o.length / 2) | 0]; const base = Math.atan2(P.x - v.x, P.z + 5.4); for (let k = -2; k <= 2; k++) fire(v, base + k * .3, spd, k === 0 ? bt : 'normal'); p.n++; p.next += 1.1; }
        else if (p.kind === 'stream') { const v = o[p.n % o.length]; fire(v, Math.atan2(P.x - v.x, P.z + 5.4) + rand(-.08, .08), spd + .5, bt); p.n++; p.next += phase2() ? .3 : .4; }
        else { const v = pick(o); fire(v, rand(-.9, .9), spd, bt); p.n++; p.next += phase2() ? .2 : .28; }
        sfx('robot');
        if (p.n >= p.max) { B.pat = null; B.rest = phase2() ? .7 : 1.0; }
      }
    } else {
      B.rest -= dt;
      if (B.rest <= 0) { const k = ['fan', 'stream', 'spray'][B.patI++ % 3]; B.pat = { kind: k, t: 0, next: 0, n: 0, max: k === 'fan' ? 3 : k === 'stream' ? 9 : 14 }; }
    }
    ST.robot = { mode: B.pat ? 'wind' : 'idle', k: B.pat ? .3 : 0 };
    ST.dan.talkT = ST.dan.talkT || 0;
  };
  B.die = () => {
    B.dead = true;
    let t = 0, danV = null;
    bossDown(B, [
      camTo([0, 6, 6], [0, 3, -6], 1.2),
      { do: () => { CINE.tick = dt => { t += dt; if (Math.random() < .35) { PT.burst(rand(-5, 5), rand(1, 5), -6.5, 40, 8, .8, .6, 0xffd23d, 0xff2a00, -2); sfx('boom'); camShake(.4); } if (danV) { danV.vy -= G * dt; DAN.position.x += danV.vx * dt; DAN.position.y += danV.vy * dt; DAN.position.z += danV.vz * dt; if (DAN.position.y <= 0 && danV.vy < 0) { DAN.position.y = 0; danV = null; sfx('thud'); } } }; } },
      { wait: 1.2 },
      { do: () => { danV = { vx: .6, vy: 9, vz: 4.5 }; sfx('boom'); mach.visible = false; ROBOT.visible = false; flash(.7); PT.burst(0, 3, -7.5, 140, 12, 1.4, .8, 0xffd23d, 0xff3d8b, -4); } },
      camTo([2, 2.8, 6], [.7, 1, -1.8], 1.4, true),
      { say: ['dan', "I'M FREE! I did that. You saw me do that."] },
      { say: ['sis', "You did not do that."] },
      { do: () => { resetChar(ROBOT, -3, 14, -3, 1.2); ST.robot = { mode: 'fly' }; CINE.tick = dt => { ROBOT.position.y = lerp(ROBOT.position.y, 1.2, 1 - Math.exp(-dt * 5)); ROBOT.position.x = lerp(ROBOT.position.x, DAN.position.x - 1.3, 1 - Math.exp(-dt * 5)); ROBOT.position.z = lerp(ROBOT.position.z, DAN.position.z - .4, 1 - Math.exp(-dt * 5)); }; sfx('thrust'); } },
      { wait: 1.0 },
      { say: ['robot', "NO."] },
      { do: () => { grabDanToHand(false); sfx('servo'); CINE.tick = flyOffWithDan(ROBOT.userData.rig); say('dan', "Every. Single. Time!"); } },
      { wait: 2.2 },
    ]);
  };
  B.intro = () => [
    { do: () => { R.cam.position.set(0, 4, 4); CINE.look.set(0, 4, -7); } },
    { card: ['BOSS', 'The Ball Factory'], dur: 1.8 },
    camTo([1.5, 6, -1], [0, 5.2, -7.4], 1.2),
    { say: ['dan', "Sis! It's like a ball pit. For adults. Get me out of here."] },
    { say: ['robot', "THE FACTORY PRODUCES 400 BALLS PER MINUTE. I AM VERY PROUD OF IT."] },
    { say: ['sis', "Hold my shield. Actually no, I need it."] },
    camTo([0, 16, 18.6], [0, .4, 1.8], 1.4, true),
    { do: () => toast('HOLD SHIELD', 'BOUNCE BALLS INTO THE VENTS', 2.6) },
  ];
  return B;
}

/* ---------------- BOSS: tilt ---------------- */
function tiltBoss() {
  const B = { id: 'tilt', hp: 100, maxHp: 100, armed: true, spawn: { x: 0, z: 3 }, t: 0, tx: 0, tz: 0, ttx: 0, ttz: 0, retarget: 0, heave: 0, levers: [], li: 0, throwT: 2.5, stun: 0 };
  B.cam = bossCam(() => ({ x: 0, z: -2 })); B.sunAt = bossSun;
  const gl = new THREE.Vector3(), qi = new THREE.Quaternion();
  B.build = () => {
    buildArena('lava', 'square', 7);
    B.levers = [[-4.6, -4.4], [4.6, -3.6], [0, 4.6]].map(([x, z]) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); W.geo.add(g);
      g.add(vec(new THREE.CylinderGeometry(.35, .5, 1.4, 6).translate(0, .7, 0), faceMat(0x120402), lineMat(0xff7a2a), 10));
      const arm = vec(new THREE.BoxGeometry(.12, 1.1, .12).translate(0, .55, 0), faceMat(0x120402), lineMat(0xffd23d)); arm.position.y = 1.4; arm.rotation.z = .6; g.add(arm);
      const knob = new THREE.Mesh(new THREE.OctahedronGeometry(.16), glowMat(0xffd23d)); knob.position.y = 1.1; arm.add(knob);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.15, 40, 1, 0, .001).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3dffb0, side: THREE.DoubleSide })); ring.position.y = .05; g.add(ring);
      const pad = new THREE.Mesh(new THREE.RingGeometry(.95, 1.0, 40).rotateX(-Math.PI / 2), glowMat(0xffd23d, .5)); pad.position.y = .04; g.add(pad);
      return { x, z, g, arm, ring, pad, p: 0, done: false };
    });
    // the robot grips the back edge from below
    R.scene.add(ROBOT); ROBOT.position.set(0, -3.4, -8.6); ROBOT.rotation.set(0, 0, 0); ROBOT.scale.setScalar(1.25);
    ST.robot = { mode: 'lift' };
    ROBOT.userData.rig.neck.add(DAN); DAN.position.set(0, .55, 0); DAN.rotation.set(0, 0, 0); DAN.scale.setScalar(.8); ST.dan = { dangle: false };
    W.forceFn = b => [gl.x * .9 + b.vx * .2, gl.z * .9 + b.vz * .3];
    resetPlayer(B.spawn.x, B.spawn.z);
  };
  B.respawn = () => { B.ttx = B.ttz = 0; B.heave = 0; P.slideX = P.slideZ = 0; };
  B.aimPoint = () => null;
  B.boltHit = () => false;
  B.update = dt => {
    if (B.dead) return;
    B.t += dt; B.retarget -= dt; B.stun -= dt;
    const amp = B.hp < 50 ? .21 : .16;
    if (B.stun > 0) { B.ttx = B.ttz = 0; }
    else if (B.heave > 0) {
      B.heave -= dt; ST.robot = { mode: 'lift' };
      if (B.heave < 1.8) { B.ttz = -.21; B.ttx = Math.sin(B.t * 2) * .05; }
      if (B.heave <= 0) B.retarget = 0;
    } else if (B.retarget <= 0) {
      B.retarget = rand(2.2, 3.4);
      if (Math.random() < .28) { B.heave = 2.8; sfx('robot'); toast('HOLD ON!', 'HEAVE INCOMING', 1); say('robot', pick(['HNNNNGH.', 'INITIATING HEAVE.', 'TILT. TILT. TILT.'])); }
      else { const a = rand(0, 6.283); B.ttx = Math.cos(a) * amp; B.ttz = Math.sin(a) * amp; }
    }
    B.tx = lerp(B.tx, B.ttx, 1 - Math.exp(-dt * 1.4)); B.tz = lerp(B.tz, B.ttz, 1 - Math.exp(-dt * 1.4));
    W.root.rotation.set(B.tz, 0, B.tx);
    // gravity in platform space
    qi.copy(W.root.quaternion).invert(); gl.set(0, -G, 0).applyQuaternion(qi);
    if (P.state === 'ground') { P.slideX += gl.x * .55 * dt; P.slideZ += gl.z * .55 * dt; }
    P.slideX *= Math.exp(-1.5 * dt); P.slideZ *= Math.exp(-1.5 * dt);
    // robot animation: shoulders follow tilt
    ROBOT.position.y = -3.4 + B.tz * 6;
    // throws
    B.throwT -= dt;
    if (B.throwT <= 0 && B.stun <= 0) {
      B.throwT = B.hp < 50 ? 1.0 : 1.5;
      const x = rand(-5, 5), type = B.hp < 50 && Math.random() < .25 ? 'bomb' : (Math.random() < .25 ? 'heavy' : 'normal');
      spawnBall(type, x, 3, -7.6, rand(-1, 1), 5, 4.5); sfx('robot');
    }
    // levers
    B.levers.forEach((l, i) => {
      const active = i === B.li && !l.done;
      l.pad.visible = active; l.ring.visible = active;
      if (!active) return;
      const near = dist2(P.x, P.z, l.x, l.z) < 1.3 && P.state === 'ground';
      l.p = clamp(l.p + (near ? dt / 2.2 : -dt / 1.2), 0, 1);
      l.ring.geometry.dispose(); l.ring.geometry = new THREE.RingGeometry(1.0, 1.2, 40, 1, Math.PI / 2, Math.max(.001, l.p * 6.283)).rotateX(-Math.PI / 2);
      l.arm.rotation.z = lerp(.6, -.6, l.p);
      if (Math.random() < .3) PT.emit(l.x + rand(-1, 1), .1, l.z + rand(-1, 1), 0, 1.5, 0, .6, .3, 0xffd23d, 0xff7a1a, 0, 0);
      if (l.p >= 1) { l.done = true; B.li++; B.pull(l); }
    });
  };
  B.pull = l => {
    sfx('lever'); haptic(40);
    // counterweight drops onto the robot
    const block = vec(new THREE.BoxGeometry(3, 2.4, 2.4), faceMat(0x120402), lineMat(0xffd23d), 10);
    R.scene.add(block); block.position.set(0, 26, -8.6);
    let vy = 0, landed = false;
    const tick = dt => {
      if (landed) return; vy -= 40 * dt; block.position.y += vy * dt;
      if (block.position.y < ROBOT.position.y + 6.4) {
        landed = true; R.scene.remove(block);
        B.hp = Math.max(0, B.hp - 34); B.stun = 2.2; sfx('boom'); camShake(1); flash(.5, '#ffd23d');
        const w = W.root.worldToLocal(new THREE.Vector3(0, ROBOT.position.y + 5, -8.6)); PT.burst(w.x, w.y, w.z, 80, 10, 1, .6, 0xffd23d, 0xff2a00, -6);
        addScore(1500, { x: 0, y: 2, z: -6 }, 'CLANG! +1500');
        say('dan', pick(["My HEAD! ...Do it again, that was sick.", "Whoa! Okay, warn a guy!", "Is it bad that I respect that?"]));
        if (B.hp <= 0) B.die(); else toast('LEVER ' + B.li + '/3', B.li < 3 ? 'FIND THE NEXT ONE' : '', 1.4);
      }
    };
    B.ticks = B.ticks || []; B.ticks.push(tick);
  };
  const baseUpdate = B.update;
  B.update = dt => { baseUpdate(dt); (B.ticks || []).forEach(t => t(dt)); };
  B.die = () => {
    B.dead = true;
    bossDown(B, [
      { do: () => { W.root.rotation.set(0, 0, 0); ST.robot = { mode: 'dead' }; let t = 0; CINE.tick = dt => { t += dt; ROBOT.position.y -= dt * t * 3; ROBOT.rotation.x = -t * .3; }; } },
      camTo([0, 6, 8], [0, -2, -8], 1.2),
      { wait: 1.6 },
      { say: ['sis', "Huh. That was... satisfying."] },
      { do: () => { W.root.add(ROBOT); ROBOT.scale.setScalar(1); ROBOT.position.set(0, -14, -8); ROBOT.rotation.set(0, 0, 0); grabDanToHand(false); ST.robot = { mode: 'fly' }; sfx('thrust'); CINE.tick = flyOffWithDan(ROBOT.userData.rig); } },
      camTo([0, 7, 10], [0, 8, -8], 1.5),
      { say: ['dan', line('danGrab')] },
      { say: ['robot', "THIS IS NOT OVER. ALSO, PLEASE TAKE HIM. I AM BEGGING."] },
    ]);
  };
  B.intro = () => [
    { do: () => { R.cam.position.set(0, 3, 6); CINE.look.set(0, 0, -8); } },
    { card: ['BOSS', 'Tilt'], dur: 1.8 },
    camTo([0, 4, 2], [0, 1, -9], 1.2),
    { say: ['robot', "IF THE HILL CANNOT STOP YOU, I WILL MOVE THE HILL."] },
    { say: ['sis', "That's... actually kind of smart."] },
    { say: ['dan', "I'm up here for moral support! You're welcome!"] },
    camTo([0, 16, 17], [0, .4, .2], 1.4, true),
    { do: () => toast('PULL THE LEVERS', 'STAND ON THE GLOWING PAD', 2.6) },
  ];
  B.sunAt = () => ({ x: 0, y: 24, z: -190, gridY: -30, mtnY: -26 });
  return B;
}

/* ---------------- BOSS: alpha dan ---------------- */
function makeAlpha() {
  const a = makeHuman(Object.assign({}, DAN_SPEC, { shades: 0xff2a4a, line: 0xffd23d }));
  a.scale.setScalar(1.75);
  const rig = a.userData.rig;
  const pack = vec(new THREE.BoxGeometry(.5, .5, .22), faceMat(0x100a02), lineMat(0xff3d5a)); pack.position.set(0, .3, -.24); rig.spine.add(pack);
  rig.spine.add(lines([-.18, .55, -.3, -.28, .95, -.35, .18, .55, -.3, .28, .95, -.35], 0xff3d5a));
  [rig.aL, rig.aR].forEach(ar => { ar.sh.add(lines([-.12, .1, -.12, .12, .1, -.12, .12, .1, -.12, .12, -.32, .1, -.12, .1, -.12, -.12, -.32, .1], 0xff3d5a, .8)); });
  [rig.lL, rig.lR].forEach(lg => { lg.hp.add(lines([-.12, 0, .12, -.12, -.48, .12, .12, 0, .12, .12, -.48, .12, -.12, -.48, .12, .12, -.48, .12], 0xff3d5a, .8)); });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.17, .012, 4, 24), glowMat(0xff3d5a)); halo.rotation.x = Math.PI / 2; halo.position.y = .3; rig.headJ.add(halo);
  return a;
}
function alphaBoss() {
  const B = { id: 'alpha', hp: 140, maxHp: 140, armed: true, spawn: { x: 0, z: 4.6 }, state: 'idle', t: 0, wait: 1.5, n: 0, seq: 0, ax: 0, az: -3, ay: 0, vx: 0, vz: 0, clankT: 0, walk: 0 };
  B.cam = bossCam(() => ({ x: B.ax, z: B.az })); B.sunAt = bossSun;
  let uplink, tele;
  B.build = () => {
    buildArena('factory', 'circle', 7.5);
    if (!ALPHA) ALPHA = makeAlpha();
    W.root.add(ALPHA); ALPHA.position.set(B.ax, 0, B.az); ALPHA.rotation.set(0, 0, 0); ALPHA.userData.rig.body.rotation.set(0, 0, 0);
    if (DAN.parent) DAN.parent.remove(DAN);
    resetChar(ROBOT, 0, 6, -11, 0); ST.robot = { mode: 'fly' };
    uplink = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineDashedMaterial({ color: 0xff3d5a, dashSize: .3, gapSize: .2 }));
    W.geo.add(uplink);
    resetPlayer(B.spawn.x, B.spawn.z);
  };
  B.respawn = () => { B.state = 'idle'; B.t = 0; B.wait = 1.6; if (tele) { W.root.remove(tele); tele = null; } B.ax = clamp(B.ax, -4, 4); B.az = clamp(B.az, -4, 0); };
  B.aimPoint = () => ({ x: B.ax, y: B.ay + 1.7, z: B.az });
  B.hitsPlayer = () => dist2(P.x, P.z, B.ax, B.az) < (B.state === 'charge' && B.t > .85 ? 1.3 : 1.0) ** 2 && Math.abs(P.y - B.ay) < 2.2 && B.state !== 'winded';
  B.block = (x, z) => B.state === 'winded' && dist2(x, z, B.ax, B.az) < 1;
  B.boltHit = b => {
    if (dist2(b.x, b.z, B.ax, B.az) > 1.1 || b.y > B.ay + 3.4) return false;
    if (B.state === 'winded') { B.hp -= 1.5; sparks(b.x, b.y, b.z, 0xffd23d, 16); sfx('clank'); haptic(8); if (Math.random() < .12) say('dan', pick(["Ow! Ow! That's my lats!", "Not the pump! You're deflating the pump!", "Just... resting... between sets..."])); if (B.hp <= 0) B.die(); }
    else { sparks(b.x, b.y, b.z, 0xffffff, 6); sfx('clank'); if ((B.clankT -= 1) <= 0) { B.clankT = 12; say('dan', pick(["Bro, these abs are bulletproof.", "Ha! I don't even feel that! I'm FOCUSED.", "You can't hurt peak performance, sis."])); } }
    return true;
  };
  B.animAlpha = dt => {
    animHuman(ALPHA, dt, { walk: B.walk, pushup: B.state === 'winded', air: B.state === 'pound' && B.ay > .1, flex: B.state === 'flex', talk: (ST.dan.talkT || 0) > 0 });
    ALPHA.position.set(B.ax, B.ay, B.az);
    if (B.state === 'winded') ALPHA.position.y = B.ay + .3;
    if (uplink) { const h = headPos(ALPHA), rp = W.root.worldToLocal(ROBOT.userData.rig.neck.getWorldPosition(new THREE.Vector3())); W.root.worldToLocal(h); uplink.geometry.setFromPoints([rp, h]); uplink.computeLineDistances(); uplink.visible = B.state !== 'winded' && !B.dead; }
  };
  const SEQ = ['charge', 'toss', 'pound', 'charge', 'pound', 'toss'];
  B.update = dt => {
    if (B.dead) return;
    B.t += dt;
    ROBOT.position.y = 6 + Math.sin(RUN.time) * .4;
    const ang = Math.atan2(P.x - B.ax, P.z - B.az);
    const turn = (to, k) => { let d = to - ALPHA.rotation.y; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; ALPHA.rotation.y += d * (1 - Math.exp(-dt * k)); };
    B.walk = 0;
    if (B.state === 'idle') {
      turn(ang, 5);
      const dd = Math.sqrt(dist2(P.x, P.z, B.ax, B.az));
      if (dd > 2.5) { B.ax += Math.sin(ang) * 2.2 * dt; B.az += Math.cos(ang) * 2.2 * dt; B.walk = .5; }
      if (B.t > B.wait) {
        B.n++;
        if (B.n % 4 === 0) { B.state = 'winded'; toast('HE\'S WINDED', 'SHOOT HIM NOW', 1.3); say('dan', pick(["Just... resting... between sets...", "I'm good. I'm good. Is the room spinning?", "Is this... what cardio feels like?"])); }
        else if (B.n % 4 === 1 && Math.random() < .5) { B.state = 'flex'; say('dan', pick(["Behold. Peak male performance.", "I'm not brainwashed. I'm FOCUSED.", "Do you even lift, sis?", "Prepare to get mogged."])); }
        else B.state = SEQ[B.seq++ % SEQ.length];
        B.t = 0; B.fired = 0;
      }
    } else if (B.state === 'flex') { if (B.t > 1.4) { B.state = SEQ[B.seq++ % SEQ.length]; B.t = 0; B.fired = 0; } }
    else if (B.state === 'charge') {
      if (B.t < .85) {
        turn(ang, 8); B.cd = ALPHA.rotation.y;
        if (!tele) { const g = new THREE.PlaneGeometry(1.6, 15).translate(0, 7.5, 0).rotateX(-Math.PI / 2); tele = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff2a4a, transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending })); W.root.add(tele); sfx('alarm'); }
        tele.position.set(B.ax, .05, B.az); tele.rotation.y = B.cd + Math.PI; tele.material.opacity = Math.sin(B.t * 30) > 0 ? .45 : .15;
      } else {
        if (tele) { W.root.remove(tele); tele = null; say('dan', pick(["RAAAAH!", "ALPHA CHARGE!", "LEG DAY!"])); }
        B.walk = 1; const sp = B.hp < 70 ? 17 : 15;
        B.ax += Math.sin(B.cd) * sp * dt; B.az += Math.cos(B.cd) * sp * dt;
        if (Math.random() < .7) PT.emit(B.ax, .2, B.az, rand(-1, 1), rand(.5, 2), rand(-1, 1), .5, .5, 0xffd23d, 0xff3d5a, 0, 1);
        if (B.ax * B.ax + B.az * B.az > 6.3 * 6.3) { const l = Math.hypot(B.ax, B.az); B.ax = B.ax / l * 6.2; B.az = B.az / l * 6.2; sfx('thud'); camShake(.5); B.state = 'stumble'; B.t = 0; }
      }
    } else if (B.state === 'stumble') { if (B.t > .8) { B.state = 'idle'; B.t = 0; B.wait = .6; } }
    else if (B.state === 'pound') {
      const k = Math.min(1, B.t / .9); B.ay = Math.sin(k * Math.PI) * 2.6;
      if (k >= 1 && !B.fired) { B.fired = 1; B.ay = 0; sfx('thud'); camShake(.7); spawnRing(B.ax, B.az, 0, 7, 0xffd23d); setTimeout(() => { if (!B.dead && STATE === 'play') spawnRing(B.ax, B.az, 0, 7, 0xffd23d); }, 420); if (B.hp < 50) setTimeout(() => { if (!B.dead && STATE === 'play') spawnRing(B.ax, B.az, 0, 9, 0xff3d5a); }, 840); PT.burst(B.ax, .2, B.az, 40, 8, .6, .4, 0xffd23d, 0xff3d5a, -2); }
      if (B.t > 1.6) { B.state = 'idle'; B.t = 0; B.wait = .7; }
    } else if (B.state === 'toss') {
      turn(ang, 6);
      if (B.t > .4 + B.fired * .32 && B.fired < (B.hp < 70 ? 5 : 4)) { const from = { x: B.ax, y: 3.4, z: B.az }; throwAt('dumbbell', from, P.x + P.vx * .5 + rand(-1.2, 1.2), P.z + P.vz * .5 + rand(-1.2, 1.2), .9, { hp: 2, r: .5 }); B.fired++; sfx('servo'); }
      if (B.t > 2) { B.state = 'idle'; B.t = 0; B.wait = .7; }
    } else if (B.state === 'winded') {
      if (B.t > 3.6) { B.state = 'idle'; B.t = 0; B.wait = .5; say('dan', pick(["Okay. OKAY. Second wind.", "I'm back. I'm so back."])); }
    }
  };
  B.die = () => {
    B.dead = true; if (tele) { W.root.remove(tele); tele = null; }
    bossDown(B, [
      { do: () => { B.state = 'winded'; CINE.tick = dt => { animHuman(ALPHA, dt, { dead: true }); }; B.animAlpha = () => {}; } },
      camTo([B.ax + 2.5, 3.2, B.az + 8], [B.ax, 1, B.az], 1.2),
      { say: ['dan', "Is... is this... what cardio feels like?"] },
      { say: ['sis', "Yeah. Welcome."] },
      { do: () => { ROBOT.position.set(B.ax - 1.5, 9, B.az - 1); ST.robot = { mode: 'fly' }; sfx('thrust'); CINE.tick = dt => { ROBOT.position.y = lerp(ROBOT.position.y, 2.2, 1 - Math.exp(-dt * 4)); }; } },
      { wait: 1.0 },
      { say: ['robot', "SUBJECT EXHAUSTED. RELOCATING TO MOTHERSHIP."] },
      { do: () => { W.root.remove(ALPHA); W.root.add(DAN); grabDanToHand(false); CINE.tick = flyOffWithDan(ROBOT.userData.rig); flash(.4); } },
      camTo([B.ax, 5, B.az + 8], [B.ax, 12, B.az - 6], 2),
      { say: ['sis', "There's a MOTHERSHIP? Of course there's a mothership."] },
    ]);
  };
  B.intro = () => [
    { do: () => { R.cam.position.set(0, 2.5, 2); CINE.look.set(0, 3, -3); } },
    { card: ['BOSS', 'Alpha Dan'], dur: 1.8 },
    { say: ['robot', "SUBJECT UPGRADED. MUSCLE: AUGMENTED. INTELLIGENCE: UNCHANGED."] },
    { do: () => { B.state = 'flex'; B.t = -10; } },
    { say: ['dan', `${N()}. I've never felt so alpha. Prepare to get mogged.`] },
    { say: ['sis', "Oh, I am going to enjoy this."] },
    { do: () => { B.state = 'idle'; B.t = 0; } },
    camTo([0, 16, 18.6], [0, .4, 1.8], 1.4, true),
    { do: () => toast('WEAR HIM OUT', 'SHOOT HIM WHILE HE\'S WINDED', 2.6) },
  ];
  return B;
}

/* ---------------- registry ---------------- */
const BOSSES = {
  robot: () => robotBoss({
    id: 'robot', theme: 'green', hp: 140, speed: 1.25, dmg: 1.6, overT: 3.2,
    intro: B => [
      { do: () => { R.cam.position.set(4, 3, 2); CINE.look.set(0, 2.6, -3.6); } },
      { card: ['BOSS', 'The Robot, Up Close'], dur: 1.8 },
      { say: ['robot', "YOU HAVE CLIMBED THREE HILLS. THIS IS STATISTICALLY ANNOYING."] },
      { say: ['robot', "PREPARE FOR ELIMINATION."] },
      { say: ['dan', "Wait. Am I the WEAPON? Why am I upside down?! Watch the hair!"] },
      { say: ['sis', "Honestly? Best use of you so far."] },
      camTo([0, 16, 18.6], [0, .4, 1.8], 1.4, true),
      { do: () => toast('JUMP THE RINGS', 'SHOOT THE CORE WHEN IT OVERHEATS', 2.6) },
    ],
    outro: B => bossDown(B, [
      camTo([B.rx + 2.5, 3.6, B.rz + 10], [B.rx, 2.2, B.rz], 1.2),
      { wait: 1.5 },
      { say: ['robot', "CRITICAL... DAMAGE..."] },
      { say: ['sis', "Great. Hand him over, I want to go home."] },
      { do: () => { ST.robot = { mode: 'idle' }; CINE.tick = null; sfx('robot'); } },
      { say: ['robot', "JUST KIDDING. REBOOTING."] },
      { do: () => { grabDanToHand(false); sfx('thrust'); CINE.tick = flyOffWithDan(ROBOT.userData.rig); } },
      camTo([B.rx, 4, B.rz + 9], [B.rx, 9, B.rz - 4], 2),
      { say: ['dan', "Sis! Tell my followers I'll be back!"] },
      { say: ['sis', "You have nine followers. Four of them are Mom."] },
    ]),
  }),
  factory: factoryBoss,
  tilt: tiltBoss,
  alpha: alphaBoss,
  core: () => robotBoss({
    id: 'core', theme: 'mother', hp: 200, speed: 1.45, overT: 3, dmg: 1.8, debris: true, pits: true,
    intro: B => [
      { do: () => { R.cam.position.set(4, 3, 2); CINE.look.set(0, 2.6, -3.6); } },
      { card: ['FINAL BOSS', 'The Core'], dur: 1.8 },
      { say: ['robot', "YOU HAVE PERSISTED. INITIATING FINAL PROTOCOL."] },
      { say: ['sis', "You know you could've just kept him, right?"] },
      { say: ['robot', "THAT WAS NEVER AN OPTION. I HAVE A CONTRACT."] },
      { say: ['dan', "A contract? With who?! Who would PAY to get rid of ME?"] },
      { say: ['sis', "I can think of a few people."] },
      camTo([0, 16, 18.6], [0, .4, 1.8], 1.4, true),
    ],
    outro: B => bossDown(B, ENDING(B), () => showEnding()),
  }),
};

/* ---------------- story cinematics ---------------- */
function summitCam(dx = 0, dy = 0, dz = 0) { const s = summitSpots(), T = W.tiers[W.T], d = R.h > R.w ? 14.5 : 9, cx = (s.robot[0] + s.dan[0]) / 2; return [[cx + 1.5 + dx, T.y + 3.6 + dy, T.z1 + 2.2 + d + dz], [cx, T.y + 2.1, T.z1 + 2.2]]; }
const WORLD_INTROS = {
  0: go => {
    const s = summitSpots(), T = W.tiers[W.T];
    ROBOT.visible = false; BEAM.visible = false; DAN.position.set(0, T.y, T.z1 + 3); DAN.rotation.y = .3;
    let drop = null;
    runCine([
      { do: () => { R.cam.position.set(1.4, T.y + 1.9, T.z1 + 7.6); CINE.look.set(0, T.y + 1.2, T.z1 + 3); ST.dan = { flexT: 7.2 }; } },
      { card: ['SATURDAY · 9:14 AM', 'Hill Sprints'], dur: 2 },
      { say: ['dan', "Yeah buddy! Hill sprints! Nobody out-alphas The Dan!"] },
      { do: () => { ROBOT.visible = true; ROBOT.position.set(-1, T.y + 30, T.z1 + 2.2); ST.robot = { mode: 'fly' }; sfx('thrust'); drop = 0; CINE.tick = dt => { if (drop === null) return; drop += dt; ROBOT.position.y = Math.max(T.y, ROBOT.position.y - dt * (8 + drop * 30)); if (ROBOT.position.y <= T.y && drop < 99) { drop = 99; sfx('thud'); camShake(1.1); flash(.3); ST.robot = { mode: 'idle' }; PT.burst(ROBOT.position.x, T.y + .2, ROBOT.position.z, 60, 9, .8, .5, 0xff3d5a, 0xffd23d, -3); } }; } },
      { wait: 1.4 },
      camTo(...summitCam(-1.5, 0, 0), 1.2),
      { say: ['robot', "SPECIMEN LOCATED."] },
      { say: ['dan', "Whoa. Bro. Do you lift? You look like you lift."] },
      { say: ['dan', "Wanna see my pre-workout routine? It's like forty minutes. Mostly mirror."] },
      { say: ['robot', "PLEASE STOP TALKING."] },
      { do: () => { flash(.8, '#ffd23d'); sfx('servo'); ROBOT.position.set(...s.robot); DAN.position.set(...s.dan); DAN.rotation.y = -.4; W.root.add(BEAM); BEAM.position.set(...s.dan); BEAM.visible = true; ST.robot = { mode: 'idle' }; ST.dan = { flexT: 0 }; } },
      { say: ['dan', "Hey! HEY! Not the hair! SIIIIIS!"] },
      { do: () => { SIS.rotation.y = .5; } },
      camTo([P.x + 1.6, P.y + 1.9, P.z + 4.2], [P.x, P.y + 1.35, P.z], 2.2, true),
      { say: ['sis', "...I could just leave him up there."] },
      { do: () => { sfx('ring'); } },
      { card: ['INCOMING CALL', 'Mom'], dur: 1.8 },
      { say: ['mom', "Sweetie, go get your brother. And be nice."] },
      { say: ['sis', "Fine. FINE."] },
    ], go);
  },
  4: go => {
    const c = summitCam();
    runCine([
      { do: () => { R.cam.position.set(...c[0]); CINE.look.set(...c[1]); } },
      { card: ['WORLD 2', 'Switchback Ridge'], dur: 2 },
      { say: ['dan', "Sis! Over here! I've been doing push-ups to stay warm. Ninety in a row."] },
      { say: ['robot', "HE DID FOUR."] },
      { say: ['dan', "Four SETS."] },
      { say: ['robot', "FOUR. PUSH-UPS."] },
    ], go);
  },
  8: go => {
    const c = summitCam();
    runCine([
      { do: () => { R.cam.position.set(...c[0]); CINE.look.set(...c[1]); } },
      { card: ['WORLD 3', 'The Caldera'], dur: 2 },
      { say: ['dan', "It's like a sauna up here. Honestly great for the pores."] },
      { say: ['sis', "It's a VOLCANO, Dan."] },
      { say: ['dan', "A volcano that's great for the pores."] },
      { say: ['robot', "I HAVE STARTED KEEPING A LIST OF THINGS HE SAYS. IT IS LONG."] },
    ], go);
  },
  12: go => {
    const c = summitCam();
    runCine([
      { do: () => { R.cam.position.set(...c[0]); CINE.look.set(...c[1]); } },
      { card: ['WORLD 4', 'Black Ice'], dur: 2 },
      { say: ['robot', "THE SUBJECT HAS DESCRIBED HIS MORNING ROUTINE ELEVEN TIMES."] },
      { say: ['robot', "I AM CONSIDERING RETURNING HIM."] },
      { say: ['sis', "No returns. Final sale."] },
      { say: ['dan', "Wait, what's that supposed to mean?"] },
    ], go);
  },
  16: go => {
    const c = summitCam();
    runCine([
      { do: () => { R.cam.position.set(...c[0]); CINE.look.set(...c[1]); } },
      { card: ['THE MOTHERSHIP', 'Final Climb'], dur: 2.2 },
      { say: ['dan', "Okay sis. Real talk. My abs are cold and I want my mom."] },
      { say: ['sis', "Our mom."] },
      { say: ['dan', "Our mom. Yeah."] },
      { say: ['sis', "...Hang on. I'm coming."] },
    ], go);
  },
};

function ENDING(B) {
  return [
    camTo([B.rx + 2.5, 3.4, B.rz + 10], [B.rx, 2.2, B.rz], 1.4),
    { wait: 1.6 },
    { say: ['robot', "MISSION... COMPLETE."] },
    { say: ['sis', "Pretty sure you lost."] },
    { say: ['robot', "INCORRECT. PLAYING CLIENT MESSAGE."] },
    { do: () => { CINE.tick = null; ST.robot = { mode: 'over', heat: .3 }; AU.play('end'); W.root.add(DAN); DAN.position.set(B.rx + 2, 0, B.rz + 1.5); DAN.rotation.set(0, -.6, 0); DAN.scale.setScalar(1); ST.dan = { dangle: false, flexT: 0 }; } },
    { say: ['mom', "Hi sweeties! It's Mom! Did you two have fun?"] },
    { say: ['dan', "MOM?!"] },
    { say: ['mom', "You two haven't spent a whole day together in six years. So I hired a nice robot."] },
    { say: ['sis', "You hired a ROBOT to KIDNAP DAN."] },
    { say: ['mom', "It was very reasonably priced. Dinner's at six! Love you both!"] },
    { do: () => { SIS.visible = true; SIS.position.set(B.rx + .1, 0, B.rz + 3.4); SIS.rotation.set(0, .75, 0); SIS.userData.rig.body.rotation.set(0, 0, 0); P.x = B.rx + .1; P.z = B.rz + 3.4; DAN.position.set(B.rx + 1.7, 0, B.rz + 3.2); DAN.rotation.set(0, -.9, 0); } },
    camTo([B.rx + .9, 1.9, B.rz + 11.2], [B.rx + .9, 1.15, B.rz + 3.3], 1.5),
    { say: ['dan', "...So. Sis. Thanks. For real."] },
    { say: ['sis', "Don't make it weird, Dan."] },
    { say: ['dan', "Wanna hit the gym together tomorrow?"] },
    { say: ['sis', "Absolutely not."] },
    { card: ['', 'THE END'], dur: 2.6 },
  ];
}
function showEnding() {
  STATE = 'panel'; showHUD(false); hideCtrl();
  if (RUN.score > SAVE.best) { SAVE.best = RUN.score; save(); }
  panel(`<h1 class="logo" style="font-size:64px">UGH,<span>DAN.</span></h1>
    <p class="mono" style="color:var(--c3);letter-spacing:.2em;margin-top:10px">RESCUE COMPLETE (RELUCTANTLY)</p>
    <div class="stats"><span>Final score</span><b>${RUN.score}</b><span>Best</span><b>${SAVE.best}</b><span>Times you died</span><b>${RUN.deaths}</b><span>Times Dan said "bro"</span><b>${300 + RUN.deaths * 7}</b></div>
    <div class="quote"><span class="who">MOM</span>"So proud of you both. Call your brother sometime."</div>
    <div class="row"><button class="btn" id="eAgain">Play again</button><button class="btn sm" id="eMenu">Menu</button></div>`);
  bindBtn('eAgain', () => { newRun(); startStage(0); });
  bindBtn('eMenu', toMenu);
}
