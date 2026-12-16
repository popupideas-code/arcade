'use strict';
/* ===== day: illustrated daylight look (default style) — palettes + prop builders ===== */
const DAY_PAL = {
  green:   { sky: 0x8c97a0, top: 0xe2cf9e, front: 0xb8643c, alt: 0x8e9096, side: 0x8e9096, mortar: 0x6a2e18, altMortar: 0x55575c, grid: 0x9a8158, edge: 0x3a2a18, wall: 0x8e9096, turf: 0x5f9a3a },
  teal:    { sky: 0x93aeb8, top: 0xd6dcc4, front: 0x4f7f86, alt: 0x7d8f8a, side: 0x6d7f7c, mortar: 0x1f3a3e, altMortar: 0x3e4c4a, grid: 0x8a9a84, edge: 0x1f2c2c, wall: 0x6d7f7c, turf: 0x4f8a4a },
  lava:    { sky: 0x8a6a5c, top: 0x6a5a52, front: 0x8a3a22, alt: 0x4a3e3a, side: 0x4a3e3a, mortar: 0x3a1408, altMortar: 0x241c1a, grid: 0x4a3a34, edge: 0x1a1210, wall: 0x4a3e3a, turf: 0x7a5a2a },
  ice:     { sky: 0xb4c4d8, top: 0xf0f6ff, front: 0x7f9cc4, alt: 0xa8b8d0, side: 0x9aaac4, mortar: 0x3e5478, altMortar: 0x6a7a94, grid: 0xb8c8e0, edge: 0x2a3650, wall: 0x9aaac4, turf: 0xdfeeff },
  factory: { sky: 0x9a9284, top: 0xa8a49a, front: 0x8a5a2e, alt: 0x6e7072, side: 0x6e7072, mortar: 0x3e2612, altMortar: 0x3a3c3e, grid: 0x7a766c, edge: 0x22201c, wall: 0x6e7072, turf: 0x8a7a3a },
  mother:  { sky: 0x5c5470, top: 0xd4d0e0, front: 0x6a4a8a, alt: 0x8a86a0, side: 0x7a7690, mortar: 0x2e1a40, altMortar: 0x3e3a52, grid: 0xa09ab8, edge: 0x1e1a2a, wall: 0x7a7690, turf: 0x9a6ad0 },
};

const ILL = (() => {
  const cache = {};
  const m = (col) => cache[col] || (cache[col] = new THREE.MeshLambertMaterial({ color: col, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const wood = new THREE.MeshLambertMaterial({ color: 0x9a6530 });
  const iron = new THREE.MeshLambertMaterial({ color: 0x9aa0a8 });
  const pal = () => (W.theme && W.theme.day) || DAY_PAL.green;
  // box face order: +x, -x, +y, -y, +z (front), -z
  const box = i => { const p = pal(); return i % 3 === 1 ? [m(p.side), m(p.side), m(p.top), m(p.side), m(p.alt), m(p.side)] : [m(p.side), m(p.side), m(p.top), m(p.side), m(p.front), m(p.side)]; };
  const mortar = i => (i % 3 === 1 ? pal().altMortar : pal().mortar);
  const stairMats = () => { const p = pal(); return [m(p.side), m(p.side), m(p.top), m(p.side), m(p.top), m(p.side)]; };
  const solid = col => m(col);
  function ladder(l, y0, y1, z) {
    const g = new THREE.Group();
    [-.38, .38].forEach(dx => { const r = new THREE.Mesh(new THREE.BoxGeometry(.09, y1 - y0 + .5, .09), wood); r.position.set(l.x + dx, (y0 + y1 + .5) / 2, z + .05); g.add(r); });
    for (let yy = y0 + .3; yy < y1; yy += .34) { if (l.broken && yy > y0 + .9 && yy < y1 - .5) continue; const r = new THREE.Mesh(new THREE.BoxGeometry(.76, .06, .06), wood); r.position.set(l.x, yy, z + .05); g.add(r); }
    if (l.broken) { const r = new THREE.Mesh(new THREE.BoxGeometry(.09, 1.1, .09), wood); r.position.set(l.x + .5, y0 + 1.6, z + .12); r.rotation.z = -.5; g.add(r); }
    return g;
  }
  function torch(x, y, z) {
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.05, .04, .4, 6), new THREE.MeshLambertMaterial({ color: 0x3a2a1a })); h.rotation.x = .5; g.add(h);
    const f = new THREE.Mesh(new THREE.ConeGeometry(.12, .3, 6), new THREE.MeshBasicMaterial({ color: 0xffb030 })); f.position.set(0, .3, .1); g.add(f);
    const c = new THREE.Mesh(new THREE.ConeGeometry(.06, .18, 6), new THREE.MeshBasicMaterial({ color: 0xfff1a0 })); c.position.set(0, .27, .13); g.add(c);
    g.userData.flame = f; g.position.set(x, y, z); return g;
  }
  function tuft(x, y, z, rnd) {
    const g = new THREE.Group(), gm = m(pal().turf);
    for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.06, .35 + rnd() * .2, 4), gm); c.position.set(x + (rnd() - .5) * .35, y + .15, z + (rnd() - .5) * .2); c.rotation.z = (rnd() - .5) * .8; g.add(c); }
    return g;
  }
  const clearOf = (W, i, x, w) => !W.ladders.some(l => (l.i === i - 1) && Math.abs(l.x - x) < w + .5) && !W.stairs.some(s => s.i === i - 1 && x > s.x0 - w && x < s.x1 + w);
  function decorate(W) {
    const rnd = seeded(5), flames = [];
    W.tiers.forEach((tr, i) => {
      if (i > 0) for (let k = 0; k < 2; k++) { const x = (rnd() * 2 - 1) * (W.hw - 1.5); if (clearOf(W, i, x, .9)) { const t = torch(x, W.tiers[i - 1].y + 1.5, tr.z0 + .12); flames.push(t.userData.flame); W.geo.add(t); } }
      for (let k = 0; k < 4; k++) { const x = (rnd() * 2 - 1) * (W.hw - .5); if (!W.spikes.some(s => s.i === i && x > s.x0 - .3 && x < s.x1 + .3)) W.geo.add(tuft(x, tr.y, tr.z0 - .2 - rnd() * .3, rnd)); }
      if (i > 0 && rnd() < .6) { // arched doorway in the riser
        const x = (rnd() * 2 - 1) * (W.hw - 2); if (!clearOf(W, i, x, 1.3)) return;
        const y0 = W.tiers[i - 1].y, dm = new THREE.MeshBasicMaterial({ color: 0x2a1c12 });
        const d = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.3), dm); d.position.set(x, y0 + .65, tr.z0 + .02); W.geo.add(d);
        const arch = new THREE.Mesh(new THREE.CircleGeometry(.4, 12, 0, Math.PI), dm); arch.position.set(x, y0 + 1.3, tr.z0 + .02); W.geo.add(arch);
      }
    });
    W.anim.push((dt, t) => flames.forEach((f, k) => { f.scale.y = 1 + Math.sin(t * 17 + k * 2.1) * .18; }));
  }
  function castle(W, hw, st, zb, yb) {
    const p = pal(), wm = m(p.wall), tm = m(p.top), em = lineMat(p.edge, .5);
    const wall = vec(new THREE.BoxGeometry(hw * 2 + 6, 9, 2), wm, em, 10); wall.position.set(0, yb + 4.5, zb - 1.2); W.geo.add(wall);
    [-1, 1].forEach(s => {
      const t = vec(new THREE.BoxGeometry(3, 11, 3), [wm, wm, tm, wm, wm, wm], em, 10); t.position.set(s * (hw + 1), yb + 5.5, zb - 1); W.geo.add(t);
      for (let k = -1; k <= 1; k++) { const c = vec(new THREE.BoxGeometry(.7, .7, 3), [wm, wm, tm, wm, wm, wm], em); c.position.set(s * (hw + 1) + k * 1.1, yb + 11.35, zb - 1); W.geo.add(c); }
      const win = new THREE.Mesh(new THREE.PlaneGeometry(.7, 1.1), new THREE.MeshBasicMaterial({ color: 0x1a1410 })); win.position.set(s * (hw + 1), yb + 7, zb + .52); W.geo.add(win);
    });
    for (let k = -3; k <= 3; k++) { const c = vec(new THREE.BoxGeometry(.8, .8, 2), [wm, wm, tm, wm, wm, wm], em); c.position.set(k * (hw * 2 + 3) / 7, yb + 9.4, zb - 1.2); W.geo.add(c); }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), new THREE.MeshBasicMaterial({ color: 0x4a2a14 })); door.position.set(-hw + 4.5, yb + 1.2, zb - .18); W.geo.add(door);
    const flames = [];
    for (let k = 0; k < 4; k++) { const t = torch(-hw + 1.5 + k * (hw * 2 - 3) / 3, yb + 3, zb - .15); flames.push(t.userData.flame); W.geo.add(t); }
    W.anim.push((dt, t) => flames.forEach((f, k) => { f.scale.y = 1 + Math.sin(t * 15 + k) * .2; }));
    // banner where the neon sign used to be
    const bc = document.createElement('canvas'); bc.width = 512; bc.height = 96; const c = bc.getContext('2d');
    c.fillStyle = '#7a1a1a'; c.fillRect(0, 0, 512, 96); c.strokeStyle = '#e8c060'; c.lineWidth = 6; c.strokeRect(6, 6, 500, 84);
    c.font = '900 58px Georgia, serif'; c.fillStyle = '#f4d47a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ROBO·HOLD', 256, 52);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(5, .95), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc) })); ban.position.set(0, yb + 6.8, zb - .18); W.geo.add(ban);
    const rail = []; for (let x = -hw + 1; x <= hw - 1; x += .5) rail.push(x, yb, st.z0 - .1, x, yb + .7, st.z0 - .1); rail.push(-hw + 1, yb + .7, st.z0 - .1, hw - 1, yb + .7, st.z0 - .1);
    W.geo.add(lines(rail, lineMat(0x2a2a2a)));
  }
  // boss arena in daylight: stone disk / slab
  function arena(shape, RAD) {
    const p = pal(), em = lineMat(p.edge, .5);
    if (shape === 'circle') {
      const disk = vec(new THREE.CylinderGeometry(RAD, RAD * .8, 1.6, 40, 1), [m(p.front), m(p.top), m(p.side)], em, 10); disk.position.y = -.8; W.geo.add(disk);
      const gp = []; for (let r = 1.5; r < RAD; r += 1.5) for (let k = 0; k < 48; k++) { const a0 = k / 48 * 6.283, a1 = (k + 1) / 48 * 6.283; gp.push(Math.cos(a0) * r, .01, Math.sin(a0) * r, Math.cos(a1) * r, .01, Math.sin(a1) * r); }
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; gp.push(Math.cos(a) * 1.5, .01, Math.sin(a) * 1.5, Math.cos(a) * RAD, .01, Math.sin(a) * RAD); }
      W.geo.add(lines(gp, lineMat(p.grid, .7)));
      const col = vec(new THREE.CylinderGeometry(RAD * .8, 2.2, 26, 16, 1, true), m(p.side), em, 10); col.position.y = -14.6; W.geo.add(col);
    } else {
      const slab = vec(new THREE.BoxGeometry(RAD * 2, 1.2, RAD * 2), [m(p.side), m(p.side), m(p.top), m(p.side), m(p.front), m(p.side)], em, 10); slab.position.y = -.6; W.geo.add(slab);
      const gp = []; for (let i = -RAD + 1; i < RAD; i += 1) gp.push(i, .01, -RAD, i, .01, RAD, -RAD, .01, i, RAD, .01, i);
      W.geo.add(lines(gp, lineMat(p.grid, .7)));
      const tr = []; for (let i = -RAD; i <= RAD; i += RAD / 2) tr.push(i, -1.2, -RAD, 0, -9, 0, i, -1.2, RAD, 0, -9, 0, -RAD, -1.2, i, 0, -9, 0, RAD, -1.2, i, 0, -9, 0);
      W.geo.add(lines(tr, lineMat(0x2a2a2a, .7)));
    }
  }
  return { box, mortar, stairMats, solid, ladder, decorate, castle, arena, torch, wood, iron, pal };
})();
