'use strict';
/* ===== world: terraced hill generation, ground queries, ball/flame physics ===== */
const G = 22;          // gravity
const TH = 2.4;        // tier height
const TD = 4.2;        // tier depth
const SD = 2.4;        // stair depth
const NSTEP = 6;
const SW = 1.5;         // side-stair depth (strip along the riser)
const SL = 4.2;         // side-stair run length
const NSS = 7;

const THEMES = {
  green: { line: 0x3dffb0, grid: 0x0f6a44, face: 0x082618, ladder: 0xffd23d, stair: 0x58e8ff, pit: 0xff7a1a, sunA: 0xffe066, sunB: 0xff2d7a, mtn: 0x3dffb0, abyss: 0xff2d7a },
  teal: { line: 0x3de8ff, grid: 0x0b4a5c, face: 0x08232e, ladder: 0xffd23d, stair: 0xff6ad5, pit: 0xff7a1a, sunA: 0xfff0a0, sunB: 0xff3db8, mtn: 0x3de8ff, abyss: 0x8d3dff },
  lava: { line: 0xff7a2a, grid: 0x6a1a08, face: 0x2a0e05, ladder: 0xffe14a, stair: 0xff3d5a, pit: 0xffb13d, sunA: 0xffd060, sunB: 0xff1a1a, mtn: 0xff5a2a, abyss: 0xff3d00, fog: 0x080100 },
  ice: { line: 0xa8c8ff, grid: 0x2a3a7a, face: 0x12183a, ladder: 0xffd23d, stair: 0xc08bff, pit: 0xff7a1a, sunA: 0xd8f4ff, sunB: 0x7a5cff, mtn: 0xa8c8ff, abyss: 0x5a7aff },
  factory: { line: 0xffc23d, grid: 0x5a400a, face: 0x2a1e06, ladder: 0x3dffb0, stair: 0xff6a3d, pit: 0xff5a1a, sunA: 0xffe9a0, sunB: 0xff7a1a, mtn: 0xffc23d, abyss: 0xff9a1a },
  mother: { line: 0xff4df0, grid: 0x5a1460, face: 0x210a28, ladder: 0x3dffd0, stair: 0xffffff, pit: 0xff7a1a, sunA: 0xffffff, sunB: 0xff4df0, mtn: 0xff4df0, abyss: 0x3dffd0 },
};

for (const k in THEMES) THEMES[k].day = DAY_PAL[k];

const W = {
  root: new THREE.Group(), geo: new THREE.Group(),
  mode: 'level', hw: 6, T: 5, tiers: [], ladders: [], stairs: [], pits: [], rocks: [], gaps: [], pickups: [], spikes: [],
  balls: [], flames: [], bolts: [], rings: [], theme: THEMES.green, ice: false, anim: [],
  arenaR: 9, groundFn: null, forceFn: null,
};
R.scene.add(W.root); W.root.add(W.geo); W.root.add(PT.pts);

function clearWorld() {
  [...W.geo.children].forEach(c => disposeTree(c));
  W.balls.forEach(b => b.mesh && W.root.remove(b.mesh)); W.balls = [];
  W.flames.forEach(f => W.root.remove(f.mesh)); W.flames = [];
  W.bolts.forEach(b => W.root.remove(b.mesh)); W.bolts = [];
  W.rings.forEach(r => W.root.remove(r.mesh)); W.rings = [];
  W.tiers = []; W.ladders = []; W.stairs = []; W.pits = []; W.rocks = []; W.gaps = []; W.pickups = []; W.spikes = []; W.anim = [];
  W.groundFn = null; W.forceFn = null; W.root.rotation.set(0, 0, 0); W.root.position.set(0, 0, 0);
  PT.clear();
}

/* ---------- ground queries ---------- */
const VOID = -1e9;
function tierAtZ(z) {
  if (z > 0) return -1;
  const i = Math.floor(-z / TD);
  if (i < W.T) return i;
  if (-z <= W.T * TD + W.summitD) return W.T;
  return W.T + 1; // behind summit (wall)
}
function groundAt(x, z) {
  if (W.groundFn) return W.groundFn(x, z);
  if (x < -W.hw || x > W.hw) return VOID;
  for (const s of W.stairs) {
    if (!inStair(s, x, z)) continue;
    if (s.side) {
      const u = s.side > 0 ? (x - s.x0) / (s.x1 - s.x0) : (s.x1 - x) / (s.x1 - s.x0);
      return W.tiers[s.i].y + (Math.min(NSS - 1, Math.floor(u * NSS)) + 1) * TH / NSS;
    }
    const t = (s.zw + SD - z) / SD; const k = Math.min(NSTEP - 1, Math.floor(t * NSTEP));
    return W.tiers[s.i].y + (k + 1) * TH / NSTEP;
  }
  const i = tierAtZ(z);
  if (i < 0) return VOID;
  if (i > W.T) return W.tiers[W.T].y + 12;
  const tr = W.tiers[i];
  for (const g of W.gaps) if (g.i === i && x > g.x0 && x < g.x1) {
    if (g.state !== 'gone' && Math.abs(z - g.zc) < .75) return tr.y;
    return VOID;
  }
  return tr.y;
}
function inStair(s, x, z) { return x >= s.x0 && x <= s.x1 && z >= s.zw && z <= s.zw + (s.side ? SW : SD); }
function onStairs(x, z) { for (const s of W.stairs) if (inStair(s, x, z)) return s; return null; }
function onSpikes(x, z, pad = 0) { const i = tierAtZ(z); for (const s of W.spikes) if (s.i === i && x > s.x0 + pad && x < s.x1 - pad) return s; return null; }

/* ---------- level generation ---------- */
function buildLevel(P) {
  clearWorld();
  W.mode = 'level';
  const th = W.theme = THEMES[P.theme];
  BG.theme(th);
  const rnd = seeded(P.seed || 1);
  W.hw = (P.width || 12) / 2; W.T = P.tiers; W.summitD = 6; W.ice = !!P.ice;
  const hw = W.hw;
  for (let i = 0; i <= W.T; i++) {
    const d = i === W.T ? W.summitD : TD;
    W.tiers.push({ i, y: i * TH, z0: -i * TD, z1: -i * TD - d, dir: (i % 2 ? -1 : 1) * (W.T % 2 ? -1 : 1), conv: 0 });
  }
  if (P.conveyor) W.tiers.forEach((t, i) => { if (i > 0 && i < W.T && i % 2 === 1) t.conv = t.dir * 1.6; });
  // risers: one guaranteed route on alternating sides (zig-zag climb), plus extras
  for (let i = 0; i < W.T; i++) {
    const zw = W.tiers[i].z1;
    const used = [];  // [x0, x1] spans taken on this riser
    const free = (a, b, gap) => a >= -hw + .3 && b <= hw - .3 && used.every(([u0, u1]) => b + gap < u0 || a - gap > u1);
    const side = (i % 2 ? 1 : -1) * (i > 0 && rnd() < .15 ? -1 : 1);   // which half the main route sits on
    const half = () => side * (hw * .3 + rnd() * (hw * .7 - 1.2));
    const r = rnd();
    let routes = P.ladders || 2;
    if (r < (P.stairs || 0) * .55) {                        // front stairs
      const x0 = clamp(half() - 1, -hw + .3, hw - 2.3); W.stairs.push({ i, x0, x1: x0 + 2, zw, side: 0 }); used.push([x0, x0 + 2]); routes--;
    } else if (r < (P.stairs || 0) * .55 + (P.sideStairs ?? .45)) {  // side stairs climbing along the riser
      const up = rnd() < .5 ? 1 : -1, len = Math.min(SL, hw - .8);
      const lo = side > 0 ? .3 : -hw + .3, hi = side > 0 ? hw - .3 - len : -.3 - len;
      const x0 = lo + rnd() * Math.max(0, hi - lo);
      const s2 = { i, x0, x1: x0 + len, zw, side: up };
      W.stairs.push(s2); used.push([s2.x0, s2.x1]); routes--;
    } else {
      const x = half(); W.ladders.push({ i, x, broken: false }); used.push([x - .5, x + .5]); routes--;
    }
    for (let k = 0; k < Math.max(0, routes); k++) for (let t = 0; t < 30; t++) {
      const x = rnd() < .75 ? side * (.6 + rnd() * (hw - 1.8)) : (rnd() * 2 - 1) * (hw - 1.2);   // mostly on the same side: keeps the zig-zag
      if (free(x - .5, x + .5, 1.6)) { W.ladders.push({ i, x, broken: false }); used.push([x - .5, x + .5]); break; }
    }
    if (P.broken && rnd() < P.broken) for (let t = 0; t < 30; t++) {
      const x = (rnd() * 2 - 1) * (hw - 1.2);
      if (free(x - .5, x + .5, 1.2)) { W.ladders.push({ i, x, broken: true }); used.push([x - .5, x + .5]); break; }
    }
    W.tiers[i].used = used;
  }
  // gaps with crumbling bridges
  for (let k = 0; k < (P.gaps || 0); k++) {
    const i = 1 + Math.floor(rnd() * (W.T - 1));
    if (W.gaps.some(g => g.i === i)) continue;
    const x0 = (rnd() * 2 - 1) * (hw - 3.5), w = 1.6;
    const tr = W.tiers[i], zc = (tr.z0 + tr.z1) / 2 + (rnd() - .5) * 1.2;
    // keep clear of ladders/stairs of this tier and the tier below's riser
    const clash = W.ladders.some(l => (l.i === i || l.i === i - 1) && l.x > x0 - 1 && l.x < x0 + w + 1) || W.stairs.some(s => (s.i === i || s.i === i - 1) && s.x1 > x0 - 1 && s.x0 < x0 + w + 1);
    if (clash) continue;
    W.gaps.push({ i, x0, x1: x0 + w, zc, state: 'solid', t: 0 });
  }
  // spike pits: strips across the full tier depth — jump them
  const nsp = P.spikes ?? 0;
  for (let k = 0; k < nsp; k++) {
    for (let tries = 0; tries < 120; tries++) {
      const i = 1 + Math.floor(rnd() * (W.T - 1)), w = 1.0 + rnd() * .45;
      const x0 = (rnd() * 2 - 1) * (hw - 2.2) - w / 2, x1 = x0 + w;
      const near = (x, m) => x > x0 - m && x < x1 + m;
      if (W.spikes.some(s => s.i === i && (s.x1 + 2.5 > x0 && s.x0 - 2.5 < x1))) continue;
      if (W.ladders.some(l => !l.broken && (l.i === i || l.i === i - 1) && near(l.x, .85))) continue;
      if (W.stairs.some(s => (s.i === i || s.i === i - 1) && s.x1 + .7 > x0 && s.x0 - .7 < x1)) continue;
      if (W.gaps.some(g => g.i === i && g.x1 + 1.5 > x0 && g.x0 - 1.5 < x1)) continue;
      W.spikes.push({ i, x0, x1 }); break;
    }
  }
  // fire pits
  for (let k = 0; k < (P.pits || 0); k++) {
    for (let tries = 0; tries < 30; tries++) {
      const i = Math.floor(rnd() * W.T), tr = W.tiers[i];
      const x = (rnd() * 2 - 1) * (hw - 2), z = lerp(tr.z0 - 1.1, tr.z1 + (W.stairs.some(s => s.i === i) ? SD + .6 : 1.0), rnd());
      if (i === 0 && z > -2) continue;
      if (W.ladders.some(l => (l.i === i || l.i === i - 1) && Math.abs(l.x - x) < 1.8)) continue;
      if (W.stairs.some(s => (s.i === i || s.i === i - 1) && x > s.x0 - 1.2 && x < s.x1 + 1.2)) continue;
      if (W.gaps.some(g => g.i === i && x > g.x0 - 1.5 && x < g.x1 + 1.5)) continue;
      if (W.spikes.some(sp => sp.i === i && x > sp.x0 - 1.3 && x < sp.x1 + 1.3)) continue;
      if (W.pits.some(p => dist2(p.x, p.z, x, z) < 9)) continue;
      W.pits.push({ i, x, z, r: .72 }); break;
    }
  }
  // rocks (deflectors)
  for (let k = 0; k < (P.rocks || 0); k++) {
    for (let tries = 0; tries < 30; tries++) {
      const i = 1 + Math.floor(rnd() * (W.T - 1)), tr = W.tiers[i];
      const x = (rnd() * 2 - 1) * (hw - 2.5), z = lerp(tr.z0 - 1.2, tr.z1 + 1.4, rnd());
      if (W.ladders.some(l => (l.i === i || l.i === i - 1) && Math.abs(l.x - x) < 1.8)) continue;
      if (W.stairs.some(s => (s.i === i || s.i === i - 1) && x > s.x0 - 1.4 && x < s.x1 + 1.4)) continue;
      if (W.pits.some(p => dist2(p.x, p.z, x, z) < 6) || W.gaps.some(g => g.i === i && x > g.x0 - 1.5 && x < g.x1 + 1.5)) continue;
      if (W.spikes.some(sp => sp.i === i && x > sp.x0 - 1.2 && x < sp.x1 + 1.2)) continue;
      W.rocks.push({ i, x, z, r: .55 }); break;
    }
  }
  // weapon pickups
  for (let k = 0; k < (P.weapons || 1); k++) {
    const i = Math.min(W.T - 1, 1 + Math.floor(rnd() * (W.T - 1)) + (k ? 1 : 0)), tr = W.tiers[i];
    let x = (rnd() * 2 - 1) * (hw - 2), z = (tr.z0 + tr.z1) / 2;
    for (let t = 0; t < 20 && (W.pits.some(p => dist2(p.x, p.z, x, z) < 4) || onSpikes(x, z, -.8)); t++) x = (rnd() * 2 - 1) * (hw - 2);
    const m = makePickup(); m.position.set(x, tr.y + 1, z); W.geo.add(m);
    W.pickups.push({ x, y: tr.y, z, mesh: m, taken: false });
  }
  buildHillMeshes(P);
}

function buildHillMeshes(P) {
  const th = W.theme, hw = W.hw, BASE = 3, dp = th.day;
  const faceM = faceMat(th.face), edgeM = lineMat(th.line), gridM = lineMat(th.grid), dimM = lineMat(th.line, .35);
  W.tiers.forEach((tr, i) => {
    const d = tr.z0 - tr.z1, h = tr.y + BASE;
    // x segments split by gaps
    const gs = W.gaps.filter(g => g.i === i).sort((a, b) => a.x0 - b.x0);
    const segs = []; let x = -hw; gs.forEach(g => { segs.push([x, g.x0]); x = g.x1; }); segs.push([x, hw]);
    segs.forEach(([a, b]) => {
      const box = DAY ? vec(new THREE.BoxGeometry(b - a, h, d), ILL.box(i), lineMat(dp.edge, .55), 10) : vec(new THREE.BoxGeometry(b - a, h, d), faceM, edgeM, 10);
      box.position.set((a + b) / 2, tr.y - h / 2, (tr.z0 + tr.z1) / 2); W.geo.add(box);
      // floor grid
      const gp = [];
      for (let gx = Math.ceil(a / 2) * 2; gx <= b - .01; gx += 2) gp.push(gx, tr.y + .01, tr.z0, gx, tr.y + .01, tr.z1);
      for (let gz = tr.z0 - 2; gz > tr.z1; gz -= 2) gp.push(a, tr.y + .01, gz, b, tr.y + .01, gz);
      W.geo.add(lines(gp, DAY ? lineMat(dp.grid, .55) : lineMat(th.line, .16)));
      // riser scanlines (front face of this tier, above the tier below)
      if (i > 0) {
        const rp = []; const y0 = W.tiers[i - 1].y;
        if (DAY) { let row = 0; for (let yy = y0 + .3; yy < tr.y - .05; yy += .3, row++) { rp.push(a, yy, tr.z0 + .01, b, yy, tr.z0 + .01); for (let xx = a + (row % 2) * .35; xx < b; xx += .7) rp.push(xx, yy - .3, tr.z0 + .01, xx, yy, tr.z0 + .01); } }
        else rp.push(a, (y0 + tr.y) / 2, tr.z0 + .01, b, (y0 + tr.y) / 2, tr.z0 + .01);
        W.geo.add(lines(rp, DAY ? lineMat(ILL.mortar(i), .5) : dimM));
      }
    });
    // side rails
    if (i < W.T) {
      const rp = [];
      [-1, 1].forEach(s => { const xx = s * (hw - .05); rp.push(xx, tr.y + .35, tr.z0, xx, tr.y + .35, tr.z1); for (let zz = tr.z0; zz >= tr.z1; zz -= 1.05) rp.push(xx, tr.y, zz, xx, tr.y + .35, zz); });
      W.geo.add(lines(rp, DAY ? lineMat(0x2a2a2a) : edgeM));
      // end-zone chevrons (where balls get funneled off the front)
      const cx = tr.dir > 0 ? hw - .7 : -hw + .7, cp = [];
      for (let zz = tr.z1 + 1; zz < tr.z0 - .4; zz += .9) cp.push(cx - .35, tr.y + .02, zz - .3, cx, tr.y + .02, zz, cx, tr.y + .02, zz, cx + .35, tr.y + .02, zz - .3);
      if (!DAY) W.geo.add(lines(cp, lineMat(th.stair, .6)));
      // roll-direction arrows
      const ap = []; for (let k = -2; k <= 2; k++) { const ax = k * 2.2, az = (tr.z0 + tr.z1) / 2 + .4, s = tr.dir; ap.push(ax - .25 * s, tr.y + .02, az - .25, ax + .25 * s, tr.y + .02, az, ax + .25 * s, tr.y + .02, az, ax - .25 * s, tr.y + .02, az + .25); }
      if (!DAY) W.geo.add(lines(ap, lineMat(th.line, .22)));
    }
    if (tr.conv) {
      const cg = new THREE.Group(); const cp = [];
      for (let xx = -hw - 2; xx < hw + 2; xx += .8) cp.push(xx, tr.y + .03, tr.z0 - .2, xx + .3 * Math.sign(tr.conv), tr.y + .03, (tr.z0 + tr.z1) / 2, xx + .3 * Math.sign(tr.conv), tr.y + .03, (tr.z0 + tr.z1) / 2, xx, tr.y + .03, tr.z1 + .2);
      cg.add(lines(cp, lineMat(th.stair, .55))); W.geo.add(cg);
      W.anim.push(dt => { cg.position.x = (cg.position.x + tr.conv * dt) % .8; });
    }
  });
  // ladders
  W.ladders.forEach(l => {
    const y0 = W.tiers[l.i].y, y1 = W.tiers[l.i + 1].y, z = W.tiers[l.i].z1 + .08;
    const col = l.broken ? 0xff3d3d : th.ladder, p = [];
    p.push(l.x - .38, y0, z, l.x - .38, y1 + .5, z);
    if (l.broken) p.push(l.x + .38, y0, z, l.x + .38, y0 + 1, z, l.x + .38, y0 + 1.45, z, l.x + .5, y1 + .2, z);
    else p.push(l.x + .38, y0, z, l.x + .38, y1 + .5, z);
    for (let yy = y0 + .3; yy < y1; yy += .34) { if (l.broken && yy > y0 + .9 && yy < y1 - .5) continue; p.push(l.x - .38, yy, z, l.x + .38, yy, z); }
    if (DAY) { W.geo.add(ILL.ladder(l, y0, y1, z)); return; }
    const m = lines(p, col); W.geo.add(m);
    if (l.broken) W.anim.push((dt, t) => { m.visible = Math.sin(t * 13 + l.x) > -.6; });
  });
  // stairs
  W.stairs.forEach(s => {
    const y0 = W.tiers[s.i].y;
    if (s.side) {   // side stairs: run along the riser
      const sw = (s.x1 - s.x0) / NSS;
      for (let k = 0; k < NSS; k++) {
        const hgt = (k + 1) * TH / NSS, xa = s.side > 0 ? s.x0 + k * sw : s.x1 - (k + 1) * sw;
        const b = vec(new THREE.BoxGeometry(sw, hgt, SW), DAY ? ILL.stairMats() : faceMat(th.face), DAY ? lineMat(dp.edge, .6) : lineMat(th.stair, .8), 10);
        b.position.set(xa + sw / 2, y0 + hgt / 2, s.zw + SW / 2); W.geo.add(b);
      }
      // low-end hand rail post + rail along the open edge
      const rp = [], zr = s.zw + SW - .06;
      for (let k = 0; k <= NSS; k++) { const xx = s.side > 0 ? s.x0 + k * sw : s.x1 - k * sw, yy = y0 + Math.min(k + 1, NSS) * TH / NSS; rp.push(xx, yy, zr, xx, yy + .55, zr); }
      const xs = s.side > 0 ? s.x0 : s.x1, xe = s.side > 0 ? s.x1 : s.x0;
      rp.push(xs, y0 + TH / NSS + .55, zr, xe, y0 + TH + .55, zr);
      W.geo.add(lines(rp, DAY ? lineMat(0x2a2a2a, .9) : lineMat(th.stair, .9)));
      return;
    }
    for (let k = 0; k < NSTEP; k++) {
      const hgt = (k + 1) * TH / NSTEP, z1 = s.zw + SD - (k + 1) * SD / NSTEP, z0 = z1 + SD / NSTEP;
      const b = vec(new THREE.BoxGeometry(s.x1 - s.x0, hgt, z0 - s.zw), DAY ? ILL.stairMats() : faceMat(th.face), DAY ? lineMat(dp.edge, .6) : lineMat(th.stair, .8), 10);
      b.position.set((s.x0 + s.x1) / 2, y0 + hgt / 2, (s.zw + z0) / 2); W.geo.add(b);
    }
  });
  // gaps + bridges
  W.gaps.forEach(g => {
    const y = W.tiers[g.i].y;
    const br = vec(new THREE.BoxGeometry(g.x1 - g.x0 + .3, .14, 1.5), faceMat(DAY ? 0x8a5a2a : 0x5a4208), lineMat(DAY ? 0x3a2410 : 0xffd23d), 10);
    br.position.set((g.x0 + g.x1) / 2, y - .07, g.zc); W.geo.add(br);
    const cracks = lines([g.x0 + .4, y + .01, g.zc - .6, g.x0 + .7, y + .01, g.zc, g.x0 + .7, y + .01, g.zc, g.x0 + .5, y + .01, g.zc + .6, g.x1 - .4, y + .01, g.zc - .5, g.x1 - .6, y + .01, g.zc + .4], 0xffd23d, .6);
    br.add(cracks); cracks.position.set(-(g.x0 + g.x1) / 2, -y + .07, -g.zc);
    g.mesh = br; g.home = br.position.clone();
  });
  // pits
  W.pits.forEach(p => {
    const y = W.tiers[p.i].y;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(p.r, .05, 4, 24), glowMat(th.pit)); ring.rotation.x = Math.PI / 2; ring.position.set(p.x, y + .03, p.z); W.geo.add(ring);
    const disk = new THREE.Mesh(new THREE.CircleGeometry(p.r, 24), new THREE.MeshBasicMaterial({ color: 0x3a0c00 })); disk.rotation.x = -Math.PI / 2; disk.position.set(p.x, y + .015, p.z); W.geo.add(disk);
    const grill = []; for (let k = -2; k <= 2; k++) { const o = k * p.r * .35, hh = Math.sqrt(Math.max(0, p.r * p.r - o * o)); grill.push(p.x + o, y + .04, p.z - hh, p.x + o, y + .04, p.z + hh); }
    W.geo.add(lines(grill, 0xff4a1a, .7));
    p.y = y;
  });
  // spike pits
  buildSpikes(th);
  // rocks
  W.rocks.forEach(r => { const m = vec(new THREE.DodecahedronGeometry(r.r, 0).scale(1, .8, 1), DAY ? faceMat(0x8a8a86) : faceMat(th.face), DAY ? lineMat(0x3a3a3a, .6) : lineMat(th.line), 10); m.position.set(r.x, W.tiers[r.i].y + r.r * .6, r.z); m.rotation.y = r.x; W.geo.add(m); });
  // summit dressing: gantry arch behind the robot
  const st = W.tiers[W.T], ap = [], zb = st.z1 + .3, yb = st.y;
  [-1, 1].forEach(s => { const x = s * (hw - .6); ap.push(x, yb, zb, x, yb + 7, zb, x, yb + 7, zb, x * .55, yb + 8.4, zb, x, yb, zb, x * .8, yb + 3, zb, x * .8, yb + 3, zb, x, yb + 5, zb); });
  ap.push(-hw * .55, yb + 8.4, zb, hw * .55, yb + 8.4, zb);
  if (DAY) ILL.castle(W, hw, st, zb, yb); else W.geo.add(lines(ap, lineMat(th.line, .8)));
  // UGH sign
  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 96; const sc = signC.getContext('2d');
  sc.font = '900 italic 74px Futura, Avenir Next, sans-serif'; sc.textAlign = 'center'; sc.textBaseline = 'middle'; sc.lineWidth = 3;
  sc.strokeStyle = '#ff3d5a'; sc.shadowColor = '#ff3d5a'; sc.shadowBlur = 10; sc.strokeText('ROBO·HOLD', 256, 50);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signC), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sign.position.set(0, yb + 7.4, zb + .05); if (!DAY) W.geo.add(sign);
  // ball pile next to robot
  const pile = new THREE.Group(); let n = 0;
  for (let row = 0; row < 3; row++) for (let k = 0; k < 3 - row; k++) { const b = makeBallMesh('normal', .45); b.position.set((k - (2 - row) / 2) * .92, .45 + row * .78, 0); pile.add(b); n++; }
  pile.position.set(-hw + 2.2, yb, st.z1 + 1.6); W.geo.add(pile); W.pile = pile;
  if (DAY) ILL.decorate(W);
}

const _sm = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _sv = new THREE.Vector3(), _ss = new THREE.Vector3();
function buildSpikes(th) {
  if (!W.spikes.length) return;
  const pos = [];
  W.spikes.forEach(sp => {
    const tr = W.tiers[sp.i], y = tr.y, w = sp.x1 - sp.x0, d = tr.z0 - tr.z1, zc = (tr.z0 + tr.z1) / 2;
    sp.y = y;
    // dark pit floor + raised lip
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(w, d - .04), new THREE.MeshBasicMaterial({ color: DAY ? 0x1c1410 : 0x0a0206, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    pit.rotation.x = -Math.PI / 2; pit.position.set((sp.x0 + sp.x1) / 2, y + .012, zc); W.geo.add(pit);
    const lip = DAY ? lineMat(0x2a2a2a, .9) : lineMat(0xff3d5a);
    W.geo.add(lines([sp.x0, y + .03, tr.z0, sp.x0, y + .03, tr.z1, sp.x1, y + .03, tr.z0, sp.x1, y + .03, tr.z1], lip));
    // warning stripes on the riser below (so you can see it coming from the front)
    if (!DAY) W.geo.add(lines([sp.x0, y + .05, tr.z0 - .02, sp.x1, y + .05, tr.z0 - .02], 0xff3d5a));
    const cols = Math.max(2, Math.round(w / .36)), rows = Math.round(d / .38);
    for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {
      const x = sp.x0 + (a + .5) * w / cols + (b % 2 ? .08 : -.08), z = tr.z0 - (b + .5) * d / rows;
      pos.push(x, y, z, .7 + ((a * 7 + b * 3) % 5) * .08);
    }
  });
  const n = pos.length / 4;
  const geo = new THREE.ConeGeometry(.12, .5, 5); geo.translate(0, .25, 0);
  const mat = DAY ? new THREE.MeshLambertMaterial({ color: 0xb8bec8 }) : new THREE.MeshLambertMaterial({ color: 0x6a6a7a, emissive: 0x501018 });
  const im = new THREE.InstancedMesh(geo, mat, n);
  for (let k = 0; k < n; k++) { _sv.set(pos[k * 4], pos[k * 4 + 1], pos[k * 4 + 2]); _ss.set(1, pos[k * 4 + 3], 1); _sm.compose(_sv, _sq, _ss); im.setMatrixAt(k, _sm); }
  im.instanceMatrix.needsUpdate = true; W.geo.add(im);
  if (!DAY) { // glinting tips
    const tp = []; for (let k = 0; k < n; k++) tp.push(pos[k * 4], pos[k * 4 + 1] + .5 * pos[k * 4 + 3], pos[k * 4 + 2]);
    W.geo.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)), new THREE.PointsMaterial({ color: 0xff8aa0, size: 3, sizeAttenuation: false })));
  }
}

/* ---------- balls ---------- */
const BALL_R = { normal: .45, heavy: .68, split: .5, small: .32, bomb: .48, debris: .5, dumbbell: .45 };
function spawnBall(type, x, y, z, vx, vy, vz, extra = {}) {
  const r = extra.r || BALL_R[type] || .45;
  const b = Object.assign({ type, x, y, z, vx, vy, vz, r, hp: type === 'heavy' ? 3 : 1, onGround: false, drift: rand(.05, .55), still: 0, fuse: type === 'bomb' ? rand(5, 7) : 0, lad: new Set(), jumped: false, deflect: 0, age: 0, spin: new THREE.Quaternion() }, extra);
  b.mesh = makeBallMesh(type === 'small' ? 'split' : type, r);
  b.mesh.position.set(x, y, z); W.root.add(b.mesh);
  b.shadow = makeShadowRing(); b.shadow.visible = false; W.root.add(b.shadow);
  W.balls.push(b);
  return b;
}
function removeBall(b) { b.dead = true; W.root.remove(b.mesh); W.root.remove(b.shadow); }
const _ax = new THREE.Vector3(), _q = new THREE.Quaternion();

function ballForce(b) {
  if (W.forceFn) return W.forceFn(b);
  let ax = 0, az = 0;
  const s = onStairs(b.x, b.z);
  if (s) { if (s.side) return [-s.side * 9 - b.vx * .3, 1.2 - b.vz * 1.2]; az += 10; return [ax - b.vx * 1.2, az]; }
  const i = tierAtZ(b.z); if (i < 0 || i > W.T) return [0, 0];
  const tr = W.tiers[i];
  const acc = W.ice ? 6.5 : 5.2;
  ax += tr.dir * acc + tr.conv * 1.5;
  az += b.drift + .25;
  if (tr.dir > 0 && b.x > W.hw - 1.5) az += 9;
  if (tr.dir < 0 && b.x < -W.hw + 1.5) az += 9;
  return [ax, az];
}

function stepBalls(dt, ctx) {
  const maxV = ctx.ballMax || 5.5;
  for (const b of W.balls) {
    if (b.dead) continue;
    b.age += dt;
    if (b.deflect > 0) b.deflect -= dt;
    { const g0 = groundAt(b.x, b.z); const f0 = b.y - b.r; if (g0 > f0 + .05 && g0 - f0 < 3) { b.y = g0 + b.r; b.vy = Math.max(0, b.vy); } }
    if (b.onGround && Math.hypot(b.vx, b.vz) < .35) { b.still += dt; if (b.still > 1.2) { b.still = 0; b.vz += 2.5; b.vx += rand(-2, 2); } } else b.still = 0;
    if (b.onGround) {
      const [ax, az] = ballForce(b);
      b.vx += ax * dt; b.vz += az * dt;
      const fr = W.ice ? .15 : .55;
      b.vx *= Math.exp(-fr * dt); b.vz *= Math.exp(-fr * 1.5 * dt);
      const sp = Math.hypot(b.vx, b.vz), cap = b.deflect > 0 ? 16 : (b.type === 'heavy' ? maxV * .8 : b.type === 'small' ? maxV * 1.25 : maxV);
      if (sp > cap) { b.vx *= cap / sp; b.vz *= cap / sp; }
    }
    // side rails (level only)
    let nx = b.x + b.vx * dt, nz = b.z + b.vz * dt;
    if (W.mode === 'level' && b.y < W.tiers[W.T].y + 6) {
      if (nx > W.hw - b.r) { nx = W.hw - b.r; b.vx = -Math.abs(b.vx) * .5; }
      if (nx < -W.hw + b.r) { nx = -W.hw + b.r; b.vx = Math.abs(b.vx) * .5; }
    }
    const foot = b.y - b.r;
    const gx = groundAt(nx, b.z);
    if (gx > foot + .3) { b.vx = -b.vx * .5; nx = b.x; b.vz += 1.2; if (Math.abs(b.vx) > 1.5) sfx('bounce'); }
    const gz = groundAt(nx, nz);
    if (gz > foot + .3) { b.vz = -b.vz * .5; nz = b.z; }
    b.x = nx; b.z = nz;
    // rocks
    for (const r of W.rocks) {
      const dx = b.x - r.x, dz = b.z - r.z, d = Math.hypot(dx, dz), m = b.r + r.r;
      if (d < m && Math.abs(b.y - W.tiers[r.i].y) < 1.2) {
        const nx2 = dx / d, nz2 = dz / d; b.x = r.x + nx2 * m; b.z = r.z + nz2 * m;
        const vn = b.vx * nx2 + b.vz * nz2; if (vn < 0) { b.vx -= 1.7 * vn * nx2; b.vz -= 1.7 * vn * nz2; b.vz += .8; sfx('bounce'); PT.burst(b.x, b.y, b.z, 6, 3, .4, .25, W.theme.line); }
      }
    }
    const g = groundAt(b.x, b.z);
    if (b.onGround) {
      if (g < b.y - b.r - .06) { b.onGround = false; b.vy = 0; b.fallFrom = b.y; }
      else b.y = g + b.r;
    }
    if (!b.onGround) {
      b.vy -= G * dt; b.y += b.vy * dt;
      if (b.y - b.r <= g) {
        b.y = g + b.r;
        const hard = b.vy < -5;
        if (b.vy < -3.5) {
          b.vy = -b.vy * (b.type === 'heavy' ? .2 : .38);
          sfx(b.type === 'heavy' ? 'thud' : 'bounce');
          PT.burst(b.x, g + .05, b.z, hard ? 10 : 5, 3, .45, .22, b.mesh.userData.col, W.theme.line, -4, 1);
          if (hard && ctx.onLand) ctx.onLand(b);
          if (b.type === 'heavy' && hard) camShake(.25);
          if (b.type === 'split' && (b.fallFrom - b.y) > 1.5) { ctx.split && ctx.split(b); continue; }
        } else { b.vy = 0; b.onGround = true; }
      }
    }
    if (b.y < -40 || Math.abs(b.x) > 80 || Math.abs(b.z) > 120) { removeBall(b); continue; }
    // bomb fuse
    if (b.type === 'bomb') { b.fuse -= dt; if (b.mesh.userData.fuse) b.mesh.userData.fuse.visible = Math.sin(b.fuse * (b.fuse < 2 ? 30 : 10)) > 0; if (b.fuse <= 0) { ctx.explode && ctx.explode(b); continue; } }
    // pits
    if (b.onGround && b.type !== 'bomb') for (const p of W.pits) if (dist2(b.x, b.z, p.x, p.z) < p.r * p.r && Math.abs(b.y - b.r - p.y) < .3) { ctx.ignite && ctx.ignite(b, p); break; }
    if (b.dead) continue;
    // ladders: maybe take one down
    if (W.mode === 'level' && b.onGround && b.deflect <= 0) {
      const i = tierAtZ(b.z);
      for (const l of W.ladders) if (l.i === i - 1 && !l.broken && Math.abs(b.x - l.x) < .3 && !b.lad.has(l)) {
        b.lad.add(l);
        const below = ctx.playerY !== undefined && ctx.playerY < b.y - 1;
        if (Math.random() < (ctx.ladderP || .25) * (below ? 1.6 : 1)) { b.x = l.x; b.vx = 0; b.vz = 3.2; b.drift = 2; }
      }
    }
    // mesh: roll
    const sp = Math.hypot(b.vx, b.vz);
    if (sp > .01 && b.type !== 'debris') {
      _ax.set(b.vz, 0, -b.vx).normalize(); _q.setFromAxisAngle(_ax, sp * dt / b.r); b.mesh.quaternion.premultiply(_q);
    } else if (b.type === 'debris') { b.mesh.rotation.x += dt * 3; b.mesh.rotation.z += dt * 2; }
    b.mesh.position.set(b.x, b.y, b.z);
    // shadow / landing warning
    if (!b.onGround && b.y - g > 1.2 && g > VOID / 2) {
      b.shadow.visible = true; b.shadow.position.set(b.x, g + .04, b.z);
      const k = clamp((b.y - g) / 8, 0, 1); b.shadow.scale.setScalar(b.r * (1 + k * 1.3)); b.shadow.material.opacity = .9 - k * .5;
    } else b.shadow.visible = false;
    // trail for fast/deflected
    if (b.deflect > 0) PT.emit(b.x, b.y, b.z, 0, 0, 0, .35, .5, 0xffffff, 0x58b8ff);
    else if (sp > 6.5) PT.emit(b.x, b.y, b.z, 0, 0, 0, .25, .3, b.mesh.userData.col, W.theme.line);
  }
  // ball-ball collisions
  for (let i = 0; i < W.balls.length; i++) {
    const a = W.balls[i]; if (a.dead) continue;
    for (let j = i + 1; j < W.balls.length; j++) {
      const c = W.balls[j]; if (c.dead) continue;
      const dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z, m = a.r + c.r;
      if (dx * dx + dy * dy + dz * dz < m * m) {
        if ((a.deflect > 0 || c.deflect > 0) && ctx.combo) { ctx.combo(a, c); continue; }
        const d = Math.hypot(dx, dz) || .001, nx = dx / d, nz = dz / d;
        const rv = (c.vx - a.vx) * nx + (c.vz - a.vz) * nz;
        if (rv < 0) { const ma = a.r * a.r * a.r, mc = c.r * c.r * c.r, imp = -1.8 * rv / (1 / ma + 1 / mc); a.vx -= imp / ma * nx; a.vz -= imp / ma * nz; c.vx += imp / mc * nx; c.vz += imp / mc * nz; }
        const o = (m - d) / 2; a.x -= nx * o; a.z -= nz * o; c.x += nx * o; c.z += nz * o;
      }
    }
  }
  W.balls = W.balls.filter(b => !b.dead);
}

/* ---------- flames (chasers) ---------- */
function spawnFlame(x, y, z) {
  const f = { x, y: y + .6, z, life: 22 + rand(0, 5), age: 0, mesh: makeFlameCore(), speed: 1.9 };
  f.mesh.position.set(x, f.y, z); W.root.add(f.mesh); W.flames.push(f);
  PT.burst(x, y + .4, z, 30, 5, .8, .6, 0xffd23d, 0xff2a00, 3);
  return f;
}
function stepFlames(dt, target) {
  for (const f of W.flames) {
    if (f.dead) continue;
    f.age += dt; f.life -= dt;
    const sp = Math.min(4.3, f.speed + f.age * .11);
    const dx = target.x - f.x, dz = target.z - f.z, d = Math.hypot(dx, dz) || 1;
    const wob = Math.sin(f.age * 3 + f.x) * .6;
    let mx = (dx / d + (-dz / d) * wob * .4) * sp * dt, mz = (dz / d + (dx / d) * wob * .4) * sp * dt;
    // flames ride the terrain: hover over ground, climb/descend ledges slowly
    const g = groundAt(f.x + mx, f.z + mz);
    const tgtY = (g > VOID / 2 ? g : f.y - .6) + .6;
    if (tgtY - f.y > 1.2 && f.climb === undefined) { f.climb = tgtY; }
    if (f.climb !== undefined) { f.y += 1.8 * dt; mx *= .1; mz *= .1; if (f.y >= f.climb) f.climb = undefined; }
    else f.y = lerp(f.y, Math.max(tgtY, f.y - 4 * dt), 1 - Math.exp(-dt * 6));
    if (W.mode === 'level') { f.x = clamp(f.x + mx, -W.hw + .4, W.hw - .4); } else f.x += mx;
    f.z += mz;
    f.mesh.position.set(f.x, f.y + Math.sin(f.age * 6) * .08, f.z);
    f.mesh.rotation.y = Math.atan2(dx, dz);
    const s = f.life < 2 ? f.life / 2 : 1; f.mesh.scale.setScalar(s);
    if (Math.random() < .8) PT.emit(f.x + rand(-.2, .2), f.y + rand(-.1, .3), f.z + rand(-.2, .2), rand(-.3, .3), rand(1.5, 3), rand(-.3, .3), rand(.35, .6), rand(.5, .9) * s, 0xffd23d, 0xff2200, 1, 1);
    if (f.life <= 0) { f.dead = true; W.root.remove(f.mesh); PT.burst(f.x, f.y, f.z, 12, 2, .5, .4, 0xff7a1a); }
  }
  W.flames = W.flames.filter(f => !f.dead);
}

/* ---------- shockwave rings (bosses) ---------- */
function spawnRing(x, z, y, speed, col = 0xff3d5a, maxR = 16, h = .45) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(1, .07, 4, 48), glowMat(col)); m.rotation.x = Math.PI / 2; m.position.set(x, y + .2, z);
  const r = { x, z, y, r: .5, speed, maxR, h, mesh: m, hit: false }; W.root.add(m); W.rings.push(r); return r;
}
function stepRings(dt) {
  for (const r of W.rings) {
    r.r += r.speed * dt; r.mesh.scale.set(r.r, r.r, 1 + r.r * .05);
    r.mesh.material = r.mesh.material; r.mesh.visible = true;
    if (r.r > r.maxR) { r.dead = true; W.root.remove(r.mesh); }
  }
  W.rings = W.rings.filter(r => !r.dead);
}
