/* 3D models of every sample in the catalog that stones.js doesn't have: Moon, Mars, asteroids, Bennu and Titan.
   Made from the same parts, so the light matches. SLSamples(S) takes what SLStones() returned and gives {model(id), has(id)}.
   To add one: a line in MAKE that returns a list of meshes. Size and position don't matter, S.fit() centers and scales them. */
window.SLSamples = S => {
'use strict';
const T = window.THREE, TAU = Math.PI * 2, {stone, gem, lump, paint, merge, geo, pl, rnd, quartz, cut, ENV, VERT} = S;

/* ---- more textures for stones. hg: height, mat: color, gloss g and metal m. vC is the color painted on the model ---- */
Object.assign(S.ROCK, {
  bas: `float hg(vec3 p){ return fbm(p*6.)*.07+fbm(p*28.)*.03; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ float k=step(.7,ns(p*38.)),o=step(.8,ns(p*21.+5.)); c=vC*(.6+.8*fbm(p*12.)); c=mix(c,vec3(.42,.41,.39),k*.45); c=mix(c,vec3(.16,.19,.07),o*.6); g=.2+.25*k; m=0.; }`,
  ves: `float ho(vec3 p){ vec3 a=vor(p*3.4),b=vor(p*8.); return max(a.z>.35?smoothstep(.42,.22,a.x):0.,b.z>.5?smoothstep(.38,.2,b.x)*.6:0.); }
    float hg(vec3 p){ return -ho(p)*.13+fbm(p*22.)*.025; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ c=vC*(.6+.8*fbm(p*11.))*(1.-.72*ho(p)); g=.12; m=0.; }`,
  bre: `vec3 cv(vec3 p){ return vor(p*2.7+(vec3(ns(p*4.),ns(p*4.+3.),ns(p*4.+8.))-.5)*.5); }
    float hg(vec3 p){ vec3 v=cv(p); return smoothstep(.02,.2,v.y-v.x)*.045+fbm(p*20.)*.025; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ vec3 v=cv(p); float e=smoothstep(.03,.14,v.y-v.x); vec3 k=v.z<.34?vec3(.06,.06,.07):v.z<.72?vC:vC*1.7+.05; c=mix(vC*.42,k,e)*(.7+.6*fbm(p*13.)); g=.16; m=0.; }`,
  irn: `float dn(vec3 p){ vec3 v=vor(p*2.1); return smoothstep(.75,.0,v.x); }
    float hg(vec3 p){ return -dn(p)*.2+fbm(p*7.)*.03+ns(p*50.)*.002; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ float r=smoothstep(.42,.56,fbm(p*3.+1.)); c=mix(vC,vec3(.16,.08,.045),r*.55); g=mix(.56,.25,r); m=.6-r*.4; }`,
  dst: `float hg(vec3 p){ return ns(p*34.)*.022+ns(p*70.)*.01+fbm(p*6.)*.05; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ c=vC*(.55+.7*ns(p*60.)+.3*fbm(p*7.)); g=.06; m=0.; }`,
  lay: `float bn(vec3 p){ return p.y*15.+fbm(p*2.2)*3.; }
    float hg(vec3 p){ float b=fract(bn(p)); return smoothstep(.0,.25,b)*smoothstep(1.,.75,b)*.045+fbm(p*19.)*.025; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ float b=bn(p),k=h31(vec3(floor(b),3.,7.)),f=fract(b); c=vC*mix(.55,1.35,k)*(.7+.55*fbm(p*11.))*mix(.6,1.,smoothstep(.0,.16,f)); g=.1; m=0.; }`,
  spo: `vec3 sv(vec3 p){ return vor(p*3.1); }
    float hg(vec3 p){ return fbm(p*9.)*.05+ns(p*42.)*.008; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ vec3 v=sv(p); float r=.2+.16*v.z+.05*(ns(p*11.)-.5),d=v.x; float ring=smoothstep(r+.05,r,d)*smoothstep(r-.12,r-.06,d),in1=smoothstep(r-.06,r-.1,d); c=vec3(.42,.17,.09)*(.65+.7*fbm(p*8.)); c=mix(c,vec3(.72,.5,.36),in1); c=mix(c,vec3(.022,.018,.024),ring); float w=smoothstep(.03,.0,abs(p.y-.12-.08*sin(p.x*4.))); c=mix(c,vec3(.8,.76,.68),w); g=.18; m=0.; }`,
  str: `float bn(vec3 p){ return (p.y+.13*sin(p.x*5.)*cos(p.z*4.)+.07*sin(p.x*11.+p.z*7.))*26.+fbm(p*3.)*2.; }
    float hg(vec3 p){ return sin(bn(p))*.02+fbm(p*20.)*.022; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ float b=bn(p),k=smoothstep(-.3,.5,sin(b)); c=mix(vec3(.13,.06,.09),vec3(.56,.38,.3),k); c=mix(c,vec3(.32,.2,.42),.35*h31(vec3(floor(b/6.283),1.,2.)))*(.7+.6*fbm(p*10.)); g=.2; m=0.; }`,
  sug: `float hg(vec3 p){ vec3 v=vor(p*9.); return v.x*.05+vor(p*21.).x*.018; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ vec3 v=vor(p*9.); c=vC*(.72+.45*v.z)*(.85+.3*fbm(p*4.)); g=.62; m=0.; }`,
  cor: `float bn(vec3 p){ return p.x*7.+fbm(p*2.)*1.2; }
    float hg(vec3 p){ float k=h31(vec3(floor(bn(p)),1.,4.)); return ns(p*mix(16.,46.,k))*mix(.05,.02,k)+fbm(p*9.)*.03; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ float b=bn(p),k=h31(vec3(floor(b),1.,4.)); c=vC*mix(.45,1.5,k)*(.6+.7*ns(p*40.)); c=mix(c,vec3(.75,.73,.68),step(.86,ns(p*13.))*.6); g=.08; m=0.; }`,
  pol: `float hg(vec3 p){ return 0.; } void mat(vec3 p,out vec3 c,out float g,out float m){ c=vC; g=.78; m=0.; }`,
  mtl: `float hg(vec3 p){ return ns(vec3(p.x*2.,p.yz*60.))*.002; } void mat(vec3 p,out vec3 c,out float g,out float m){ c=vC*(.85+.3*ns(vec3(p.x*3.,p.yz*40.))); g=.75; m=1.; }`,
  glo: `float hg(vec3 p){ return 0.; } void mat(vec3 p,out vec3 c,out float g,out float m){ c=vC*3.4; g=.3; m=0.; }`
});
/* a clear ball or drop. Light bends through it exactly as in a real sphere */
const DROP = `precision highp float; varying vec3 vP,vW; varying mat3 vM; uniform vec3 tint,glow; uniform float ior,dens,time; ${ENV}
void main(){ vec3 rd=normalize((vW-cameraPosition)*vM),N=normalize(vP); vec3 wN=normalize(vM*N),wr=normalize(vM*rd); float c0=clamp(-dot(wr,wN),0.,1.),f0=pow((ior-1.)/(ior+1.),2.),F=f0+(1.-f0)*pow(1.-c0,5.);
  vec3 r=refract(rd,N,1./ior); float t=max(0.,-2.*dot(vP,r)); vec3 q=vP+r*t,n=normalize(q),o=refract(r,-n,ior); if(dot(o,o)<.01) o=reflect(r,-n); vec3 a=exp(-(1.-tint)*dens*t);
  vec3 b=reflect(r,n),e=refract(b,normalize(q+b),ior); vec3 col=env(reflect(wr,wN))*F*1.2+env(normalize(vM*o))*a*(1.-F)+env(normalize(vM*b))*a*a*.12; float md=length(vP+r*t*.5);
  col+=tint*a*.12+glow*(exp(-md*md*5.)*(.85+.15*sin(time*1.7))+pow(1.-c0,2.)*.18); gl_FragColor=vec4(fin(col),1.); }`;
const at = (m, x, y, z, s) => { m.position.set(x || 0, y || 0, z || 0); if (s) m.scale.setScalar(s); return m; };
const drop = (r, x, y, z, o) => { const g = paint(new T.SphereGeometry(1, 40, 28), 1, 1, 1), m = new T.Mesh(g, new T.ShaderMaterial({vertexShader: VERT, fragmentShader: DROP, uniforms: {tint: {value: new T.Color(...o.tint)}, glow: {value: new T.Color(...(o.glow || [0, 0, 0]))}, ior: {value: o.ior || 1.5}, dens: {value: o.dens || 1}, time: {value: 0}}})); return at(m, x, y, z, r); };
/* one broken rock. c: color, shape: [seed, x, y, z, squareness, cuts] */
const rock = (kind, c, shape, spark) => stone(paint(lump(...shape).g, ...c), kind, spark || 0);
/* many small stones as one mesh */
const peb = (r, x, y, z, c, rg, sq) => { const g = new T.SphereGeometry(r, 18, 12), p = g.attributes.position, sc = [1, .62 + rg() * .3, .75 + rg() * .3], C = []; for (let i = 0; i < 6; i++) { const v = new T.Vector3(rg() - .5, rg() - .5, rg() - .5).normalize(); C.push([v, r * (sq || .72) * (.85 + rg() * .3)]); }
  const v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [n, d] of C) { const e = v.dot(n) - d; if (e > 0) v.addScaledVector(n, -e * .92); } p.setXYZ(i, v.x * sc[0], v.y * sc[1], v.z * sc[2]); } g.computeVertexNormals(); g.rotateY(rg() * TAU); g.rotateX((rg() - .5) * .8); g.translate(x, y, z); return paint(g, ...c); };
const heap = (n, seed, R, H, r0, r1, col) => { const rg = rnd(seed), L = []; for (let i = 0; i < n; i++) { const q = Math.sqrt((i + .5) / n), a = i * 2.39996, r = r0 + rg() * (r1 - r0), k = .75 + rg() * .5, c = typeof col === 'function' ? col(rg) : col; L.push(peb(r, Math.cos(a) * q * R, (1 - q * q) * H + rg() * r * .5, Math.sin(a) * q * R, c.map(v => v * k), rg)); } return merge(L); };
/* a crystal lump with random flat faces, and a cluster of crystal points on a base */
const chunk = (seed, n, s) => { const rg = rnd(seed), P = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + rg() * .9, q = Math.sqrt(1 - y * y), v = [Math.cos(a) * q / s[0], (y + (rg() - .5) * .3) / s[1], Math.sin(a) * q / s[2]], l = Math.hypot(...v); P.push([v[0] / l, v[1] / l, v[2] / l, (.82 + rg() * .3) / l]); } return P; };
const box = (x, y, z) => [pl(1, 0, 0, x), pl(-1, 0, 0, x), pl(0, 1, 0, y), pl(0, -1, 0, y), pl(0, 0, 1, z), pl(0, 0, -1, z), pl(1, 1, 1, (x + y + z) * .555), pl(-1, 1, -1, (x + y + z) * .56), pl(1, -1, -1, (x + y + z) * .555)];
const lean = (m, a, t, d, y) => { m.position.set(Math.cos(a) * d, y || 0, Math.sin(a) * d); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t))); return m; };
/* the pointed double pyramid that sulfur grows in */
const pyr = (w, h) => { const P = [pl(0, 1, 0, h * .8), pl(0, -1, 0, h * .8)]; for (const y of [1, -1]) for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU; P.push(pl(Math.cos(a) * h, y * w, Math.sin(a) * h * 1.15, w * h / Math.hypot(w, h))); } return P; };
/* balls and sticks. A: [x, y, z, element], B: pairs of atoms */
const ATOM = {C: [.05, .055, .07, .3], O: [.75, .03, .02, .28], N: [.05, .12, .85, .29], H: [.8, .8, .78, .19], P: [.95, .32, .02, .34], X: [.2, .75, .5, .3]};
const stick = (a, b, r, c) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new T.CylinderGeometry(r, r, d.length(), 12, 1); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return paint(g, ...c); };
const ball = (a, r, c) => { const g = new T.SphereGeometry(r, 22, 16); g.translate(a[0], a[1], a[2]); return paint(g, ...c); };
const mol = (A, B) => stone(merge(A.map(a => ball(a, ATOM[a[3]][3], ATOM[a[3]].slice(0, 3))).concat(B.map(([i, j]) => stick(A[i], A[j], .09, [.45, .45, .5])))), 'pol');
const base = (seed, c, y, k) => at(rock(k || 'bas', c, [seed, .8, .3, .7, 2.6, 8], .2), 0, y);
const plane = (kind, c, L) => stone(merge(L.map(g => paint(g, ...c))), kind);

const ICE = {tint: [.72, .92, 1], ior: 1.31, dens: .55, glow: [.05, .13, .2], fog: 1.1, core: 2};
const M = {
  /* Moon */
  soil: () => [stone(heap(330, 3, .97, .4, .045, .11, [.2, .195, .185]), 'dst', .5), at(rock('dst', [.2, .195, .185], [5, .96, .24, .96, 2.2, 0], .7), 0, .02)],
  rake: () => [stone(heap(26, 8, .8, .28, .17, .3, r => r() < .3 ? [.33, .31, .28] : [.17, .165, .16]), 'bas', .2)],
  core: () => { const g = new T.CylinderGeometry(.27, .27, 1.9, 40, 24, false, Math.PI, Math.PI); g.rotateZ(Math.PI / 2); const top = new T.PlaneGeometry(1.9, .54, 60, 10); top.rotateX(-Math.PI / 2); const sh = new T.CylinderGeometry(.31, .31, 2, 40, 1, true, Math.PI, Math.PI); sh.rotateZ(Math.PI / 2); const fill = lump(6, 1.02, .16, .27, 8, 0).g; const s2 = plane('mtl', [.55, .56, .6], [sh]); s2.material.side = T.DoubleSide; const O = [at(plane('cor', [.24, .23, .22], [fill]), 0, .02), s2]; for (const x of [-1, 1]) { const r = new T.TorusGeometry(.31, .03, 10, 30, Math.PI); r.rotateZ(Math.PI); r.rotateY(Math.PI / 2); r.translate(x, 0, 0); O.push(plane('mtl', [.62, .5, .2], [r])); } return O.map(m => { m.rotation.x = .25; return m; }); },
  ledge: () => [rock('bas', [.11, .11, .12], [11, 1, .72, .86, 3, 13], .35)],
  lava: () => [rock('ves', [.17, .145, .13], [19, .96, .74, .88, 2.6, 6])],
  breccia: () => [rock('bre', [.34, .335, .33], [23, 1, .76, .86, 3, 11], .2)],
  white: () => [rock('sug', [.74, .73, .69], [31, .94, .78, .84, 2.8, 12], .8)],
  glass: () => { const rg = rnd(4), O = [at(stone(heap(70, 9, .8, .16, .05, .1, [.17, .18, .16]), 'dst'), 0, -.36)]; [[0, .12, 0, .3], [.42, -.05, .18, .22], [-.4, -.04, .24, .24], [.1, -.08, .5, .2], [-.2, -.05, -.42, .23], [.36, -.07, -.36, .2], [-.62, -.16, -.12, .14], [.7, -.17, -.08, .13], [-.12, .42, .12, .15], [.42, -.17, .56, .12], [-.45, -.18, .56, .11], [.2, .3, -.2, .16]].forEach(q => O.push(drop(q[3], q[0], q[1], q[2], {tint: [.16, .85, .3], ior: 1.62, dens: 1.5, glow: [.02, .3 + rg() * .15, .07]}))); return O; },
  /* Mars */
  iron: () => [rock('irn', [.5, .5, .53], [14, 1, .74, .8, 2.3, 4])],
  hema: () => { const rg = rnd(6), b = lump(12, .95, .42, .85, 3, 8), L = []; for (let i = 0; i < 70; i++) { const y = 1 - (i + .5) / 50, a = i * 2.39996 + rg() * .3, q = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * q, y, Math.sin(a) * q], r = b.at(...d), s = .075 + rg() * .06, c = .14 + rg() * .08; L.push(ball([d[0] * r, d[1] * r, d[2] * r], s, [c, c * .95, c * 1.25])); } return [stone(paint(b.g, .42, .19, .1), 'lay'), stone(merge(L), 'ball')]; },
  opal: () => { const O = [rock('sug', [.72, .72, .7], [26, .95, .55, .82, 2.5, 9], .5)]; [[.1, .34, .15, 7, .5], [-.46, .26, -.1, 9, .36], [.52, .22, -.22, 12, .33]].forEach(q => O.push(at(gem(chunk(q[3], 14, [1, .7, .9]), {tint: [.93, .96, 1], ior: 1.45, dens: .7, glow: [.35, .25, .4], fog: 1.3, core: 3}), q[0], q[1], q[2], q[4]))); return O; },
  sulf: () => { const O = [base(15, [.32, .25, .12], -.5)]; [[0, 0, 0, .56], [.5, .5, .42, .36], [2.4, .55, .46, .4], [4.2, .5, .44, .34], [5.4, .7, .5, .26], [1.5, .8, .5, .27], [3.3, .85, .52, .24]].forEach(q => { const m = lean(gem(pyr(.62, 1.15), {tint: [1, .86, .06], ior: 1.95, dens: 1.5, glow: [.5, .34, .01], fog: .3, core: 4}), q[0], q[1], q[2], -.28); m.scale.setScalar(q[3]); O.push(m); }); return O; },
  gyps: () => { const O = [base(18, [.42, .2, .11], -.56, 'lay')]; for (let i = 0; i < 9; i++) { const l = i ? .55 + (i * 37 % 10) * .035 : .85, P = box(.17, l, .055); P.push(pl(.8, 1, 0, l * .82), pl(-.8, -1, 0, l * .82)); const m = lean(gem(P, {tint: [1, .95, .87], ior: 1.52, dens: .35, glow: [.16, .13, .09], fog: .7, core: 3}), i * 2.39996, i ? .5 + (i % 3) * .16 : .05, i ? .22 : 0, -.3 + l * .45); m.rotateY(i * 1.3); O.push(m); } return O; },
  oliv: () => { const O = [base(21, [.09, .09, .1], -.5)]; [[0, .02, .04, .5, 3], [-.52, -.2, .2, .28, 5], [.54, -.2, .12, .3, 8], [.1, -.24, .56, .24, 11], [-.2, -.2, -.5, .28, 14], [.42, -.26, -.42, .2, 17]].forEach(q => { const m = at(gem(chunk(q[4], 16, [.9, 1.05, .85]), {tint: [.5, .86, .1], ior: 1.67, dens: 1.35, glow: [.14, .3, .01], core: 4}), q[0], q[1], q[2], q[3]); m.rotation.set(q[4], q[4] * 2, 0); O.push(m); }); return O; },
  ice: () => { const m = gem(chunk(4, 18, [1.05, .75, .9]), ICE); return [m, at(gem(chunk(9, 13, [1, .8, .9]), ICE), .95, -.42, .45, .33), at(gem(chunk(13, 13, [1, .7, .9]), ICE), -.95, -.45, .4, .26)]; },
  clay: () => [rock('lay', [.44, .32, .21], [29, 1, .5, .82, 4.5, 8])],
  carb: () => { const O = [rock('sug', [.55, .6, .4], [35, .98, .6, .84, 3, 9], .3)]; [[.05, .5, .1, .3, .6], [-.4, .4, .2, .22, 1.7], [.42, .36, -.1, .2, .9]].forEach(q => { const m = at(gem([pl(1, .3, 0, .6), pl(-1, -.3, 0, .6), pl(0, 1, .3, .6), pl(0, -1, -.3, .6), pl(.3, 0, 1, .6), pl(-.3, 0, -1, .6)], {tint: [.92, 1, .8], ior: 1.66, dens: .5, glow: [.35, .42, .22], fog: .5, core: 2}), q[0], q[1], q[2], q[3] * 1.5); m.rotation.set(q[4], q[4] * 2, .4); O.push(m); }); return O; },
  orgn: () => { const O = [rock('lay', [.13, .095, .075], [41, 1, .62, .82, 4, 9], .25)]; return O; },
  brin: () => { const O = [gem(chunk(24, 17, [1, .62, .9]), {tint: [.35, .85, .95], ior: 1.33, dens: 1.1, glow: [.02, .2, .26], fog: 1.4, core: 2.4})]; [[.5, .56, .3, .13], [-.3, .62, .25, .17], [.1, .66, -.25, .11], [-.75, .3, .45, .1], [.82, .12, .5, .12]].forEach(q => O.push(drop(q[3], q[0], q[1], q[2], {tint: [.55, .92, 1], ior: 1.35, dens: 1, glow: [.01, .06, .08]}))); return O; },
  leop: () => [rock('spo', [1, 1, 1], [16, 1, .66, .86, 3.4, 10])],
  mats: () => [rock('str', [1, 1, 1], [44, .98, .74, .84, 3, 8])],
  bugs: () => { const L = [], cap = (x, y, z, l, r, ax, ay, c) => { const g = new T.CylinderGeometry(r, r, l, 20, 1, true), a = new T.SphereGeometry(r, 20, 14), b = a.clone(); a.translate(0, l / 2, 0); b.translate(0, -l / 2, 0); for (const q of [g, a, b]) { q.rotateX(ax); q.rotateY(ay); q.translate(x, y, z); L.push(paint(q, ...c)); } }; const G1 = [.12, .62, .22], G2 = [.2, .75, .3]; cap(-.25, .1, 0, .62, .22, 1.2, .5, G1); cap(.42, .28, -.1, .34, .2, 1.35, 2.2, G2); cap(.68, .33, .23, .34, .2, 1.35, 2.2, G2); cap(.1, -.5, .2, .55, .18, 1.5, 1.4, G1); cap(-.6, -.42, -.3, .4, .16, .8, 3, G2); return [stone(merge(L), 'pol')]; },
  /* asteroids */
  c_phobos_dust: () => [stone(heap(330, 13, .97, .38, .045, .11, [.14, .115, .095]), 'dst'), rock('dst', [.14, .115, .095], [6, .96, .22, .96, 2.2, 0])],
  c_phobos_rubble: () => [stone(heap(15, 17, .7, .5, .26, .42, r => r() < .4 ? [.2, .16, .13] : [.11, .09, .08]), 'bas')],
  c_phobos_void: () => [rock('ves', [.13, .105, .09], [51, .98, .76, .86, 2.6, 7])],
  c_phobos_glass: () => { const O = [at(stone(heap(60, 19, .8, .15, .05, .1, [.13, .11, .09]), 'dst'), 0, -.34)]; [[0, .1, 0, .34], [.5, -.06, .2, .2], [-.46, -.05, .22, .24], [.05, -.1, .56, .18], [-.2, -.06, -.46, .22], [.45, -.1, -.35, .18]].forEach(q => O.push(drop(q[3], q[0], q[1], q[2], {tint: [.3, .5, .42], ior: 1.6, dens: 2, glow: [.02, .07, .06]}))); return O; },
  c_phobos_vein: () => { const O = [rock('irn', [.1, .1, .12], [53, 1, .7, .84, 3, 12], .8)]; [[.2, .5, .3, .24, 3], [-.4, .4, .25, .2, 6]].forEach(q => O.push(at(gem(chunk(q[4], 15, [1, .9, .9]), {tint: [.25, .28, .5], ior: 2, dens: 2.4, glow: [.04, .05, .16]}), q[0], q[1], q[2], q[3]))); return O; },
  c_vesta_iron: () => [rock('irn', [.56, .53, .48], [57, .95, .8, .86, 2.4, 7])],
  c_vesta_glass: () => { const m = gem(chunk(31, 19, [1, .7, .86]), {tint: [.22, .46, .34], ior: 1.55, dens: 1.9, glow: [.03, .09, .06], fog: .4, core: 3}); return [m]; },
  c_vesta_rubble: () => [stone(heap(14, 27, .7, .5, .26, .42, r => r() < .4 ? [.4, .37, .33] : [.22, .2, .18]), 'bre')],
  c_vesta_dust: () => [stone(heap(330, 33, .97, .4, .045, .11, [.42, .39, .35]), 'dst', .6), rock('dst', [.42, .39, .35], [8, .96, .24, .96, 2.2, 0], .6)],
  c_vesta_vein: () => { const O = [base(22, [.18, .17, .16], -.52)]; [[0, .06, 0, .56, 2], [.56, -.2, .1, .3, 7], [-.5, -.2, .24, .3, 10], [0, -.25, .58, .22, 13], [-.1, -.2, -.55, .26, 19]].forEach(q => { const m = at(gem(q[4] === 2 ? cut(1.1) : chunk(q[4], 15, [.9, 1, .9]), {tint: [.42, .95, .16], ior: 1.69, dens: 1.5, glow: [.1, .42, .02], core: 6}), q[0], q[1], q[2], q[3]); m.rotation.set(.4, q[4], .1); O.push(m); }); return O; },
  c_ceres_ice: () => { const O = [at(rock('dst', [.09, .088, .1], [61, .95, .4, .85, 3, 8]), 0, -.42), at(gem(chunk(44, 17, [1, .7, .85]), {...ICE, tint: [.62, .86, 1]}), 0, .08, 0, .72)]; return O; },
  c_ceres_salt: () => { const O = [rock('sug', [.8, .78, .72], [63, .92, .5, .84, 2.8, 8], 1)]; [[0, .42, .1, .26, .5], [-.4, .3, .2, .2, 1.1], [.42, .28, -.06, .2, 1.9], [.1, .32, -.4, .17, .2]].forEach(q => { const m = at(gem(box(1, 1, 1), {tint: [1, .98, .94], ior: 1.5, dens: .3, glow: [.75, .72, .66], fog: .9, core: 1.2}), q[0], q[1], q[2], q[3]); m.rotation.set(q[4], q[4] * 1.7, .3); O.push(m); }); return O; },
  c_ceres_void: () => [rock('ves', [.12, .12, .135], [67, .98, .74, .86, 2.6, 7])],
  c_ceres_dust: () => [stone(heap(330, 37, .97, .38, .045, .11, [.12, .118, .13]), 'dst'), rock('dst', [.12, .118, .13], [9, .96, .22, .96, 2.2, 0])],
  c_ceres_vein: () => { const O = [base(23, [.09, .088, .1], -.5)]; [[0, .04, 0, .54, 4], [.52, -.2, .16, .28, 8], [-.5, -.22, .2, .28, 12], [.06, -.22, -.52, .25, 16]].forEach(q => O.push(at(gem(chunk(q[4], 18, [1, .85, .9]), {tint: [1, .42, .06], ior: 1.54, dens: 2.1, glow: [.5, .16, .01], fog: .6, core: 3}), q[0], q[1], q[2], q[3]))); return O; },
  /* Bennu */
  b_clay: () => [rock('lay', [.075, .07, .068], [71, .98, .6, .84, 3.6, 10], .3)],
  b_carb: () => [stone(heap(330, 41, .97, .4, .04, .11, [.045, .045, .055]), 'bas', 1), rock('dst', [.045, .045, .055], [10, .96, .24, .96, 2.2, 0], 1)],
  b_salt: () => { const O = [rock('bas', [.06, .058, .06], [73, .92, .44, .84, 3, 9])]; for (let i = 0; i < 9; i++) { const a = i * 2.39996, d = .08 + i * .072, m = at(gem(box(1, 1, 1), {tint: [1, .97, .92], ior: 1.54, dens: .25, glow: [.8, .75, .66], fog: .6, core: 1.2}), Math.cos(a) * d, .46 - d * d * .35, Math.sin(a) * d, .17 - i * .009); m.rotation.set(i, i * 1.7, i * .6); O.push(m); } return O; },
  b_phos: () => { const O = [base(25, [.06, .058, .062], -.5)]; [[0, 0, 0, 1.35, .27], [.6, .5, .3, .9, .19], [2.7, .55, .32, .95, .2], [4.6, .5, .3, .85, .18], [1.6, .75, .36, .6, .14], [3.7, .8, .36, .62, .14]].forEach(q => { const P = quartz(q[3], q[4], q[0]); P.push(pl(0, 1, 0, q[3] * .9)); O.push(lean(gem(P, {tint: [.3, .72, 1], ior: 1.63, dens: 1.3, glow: [.03, .2, .42], fog: .3, core: 5}), q[0], q[1], q[2], -.42)); }); return O; },
  b_amin: () => [mol([[-.75, .2, 0, 'C'], [.75, -.1, 0, 'C'], [-1.75, -.95, .1, 'N'], [1.1, -1.25, -.1, 'O'], [1.75, 1, .1, 'O'], [2.7, .72, .1, 'H'], [-.95, .85, .9, 'H'], [-.95, .85, -.9, 'H'], [-2.7, -.62, .25, 'H'], [-1.55, -1.6, -.68, 'H']], [[0, 1], [0, 2], [1, 3], [1, 4], [4, 5], [0, 6], [0, 7], [2, 8], [2, 9]])],
  b_base: () => { const L = [], C4 = [[.95, .16, .1], [.95, .7, .05], [.1, .45, .95], [.15, .75, .3]], N = 15; let p = null; for (let i = 0; i < N; i++) { const y = (i - (N - 1) / 2) * .24, a = i * .62, A = [Math.cos(a) * .8, y, Math.sin(a) * .8], B = [-A[0], y, -A[2]], m = [0, y, 0], k = (i * 7) % 4; L.push(ball(A, .15, [.5, .25, .8]), ball(B, .15, [.5, .25, .8]), stick(A, m, .075, C4[k]), stick(m, B, .075, C4[k ^ 1])); if (p) L.push(stick(p[0], A, .085, [.42, .2, .7]), stick(p[1], B, .085, [.42, .2, .7])); p = [A, B]; } return [stone(merge(L), 'pol')]; },
  b_sugr: () => { const A = [], B = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; A.push([Math.cos(a) * 1.05, (i % 2 - .5) * .22, Math.sin(a) * 1.05, i ? 'C' : 'O']); B.push([i, (i + 1) % 5]); } for (let i = 1; i < 4; i++) { const a = i / 5 * TAU, n = A.length; A.push([Math.cos(a) * 1.75, i === 1 ? .85 : -.85, Math.sin(a) * 1.75, 'O'], [Math.cos(a) * 2.35, i === 1 ? .7 : -.7, Math.sin(a) * 2.35, 'H']); B.push([i, n], [n, n + 1]); } { const a = 4 / 5 * TAU, n = A.length; A.push([Math.cos(a) * 1.8, .85, Math.sin(a) * 1.8, 'C'], [Math.cos(a) * 2.9, .4, Math.sin(a) * 2.9, 'O'], [Math.cos(a) * 1.55, 1.6, Math.sin(a) * 1.7, 'H']); B.push([4, n], [n, n + 1], [n, n + 2]); } return [mol(A, B)]; },
  b_star: () => { const O = [], G = {tint: [1, .8, .3], ior: 2.4, dens: .9, glow: [1.1, .6, .08], core: 5}, m = gem(chunk(77, 20, [1, .95, .95]), G); O.push(m); [[1.15, .5, .2, .2, 3], [-1.05, .62, -.2, .16, 5], [-.8, -.85, .5, .2, 7], [.75, -.95, -.3, .15, 9], [.3, 1.2, .5, .12, 11]].forEach(q => O.push(at(gem(chunk(q[4], 13, [1, 1, 1]), {...G, tint: q[4] % 4 === 3 ? [.6, .8, 1] : G.tint, glow: q[4] % 4 === 3 ? [.15, .4, 1] : G.glow}), q[0], q[1], q[2], q[3]))); return O; },
  /* Titan */
  t_haze: () => { const rg = rnd(9), P = [[0, 0, 0]], L = []; while (P.length < 150) { const b = P[Math.floor(rg() * P.length)], v = new T.Vector3(rg() - .5, (rg() - .5) * .8, rg() - .5).normalize().multiplyScalar(.2); const q = [b[0] + v.x, b[1] + v.y, b[2] + v.z]; if (P.every(o => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) > .17)) P.push(q); } P.forEach(q => { const k = .7 + rg() * .5; L.push(ball(q, .125, [.75 * k, .27 * k, .045 * k])); }); return [stone(merge(L), 'pol')]; },
  t_dune: () => [stone(heap(340, 47, .97, .42, .045, .1, r => r() < .15 ? [.3, .17, .08] : [.13, .065, .035]), 'dst', .3), rock('dst', [.13, .065, .035], [12, .96, .24, .96, 2.2, 0])],
  t_pebb: () => { const O = [at(rock('dst', [.24, .12, .055], [14, 1, .22, .95, 2.4, 0]), 0, -.42)]; [[0, 0, 0, .46, 1, .72, .86], [.6, -.16, .2, .28, 1, .7, .9], [-.58, -.14, .22, .3, .9, .7, 1], [.06, -.2, .6, .23, 1, .7, .8], [-.2, -.16, -.55, .27, 1, .75, .9], [.5, -.2, -.45, .22, .9, .7, 1]].forEach(q => { const m = drop(1, q[0], q[1], q[2], {tint: [.86, .8, .68], ior: 1.31, dens: .9, glow: [.16, .13, .09]}); m.scale.set(q[3] * q[4], q[3] * q[5], q[3] * q[6]); O.push(m); }); return O; },
  t_rain: () => { const o = {tint: [.7, .9, 1], ior: 1.29, dens: .5, glow: [.02, .07, .11]}, m = drop(1, 0, 0, 0, o); m.scale.set(.72, .56, .72); return [m, drop(.17, .72, .62, .1, o), drop(.12, -.7, .55, .25, o), drop(.1, -.5, -.62, .3, o), drop(.13, .55, -.6, -.2, o)]; },
  t_miss: () => [mol([[-.3, .75, 0, 'H'], [.3, .95, 0, 'H'], [-.55, -.5, 0, 'C'], [.55, -.5, 0, 'C'], [-1.45, -.5, 0, 'H'], [1.45, -.5, 0, 'H']], [[0, 1], [2, 3], [2, 4], [3, 5]])],
  t_cyan: () => { const L = []; for (let i = 0; i < 260; i++) { const y = 1 - (i + .5) / 130, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = [Math.cos(a) * q, y, Math.sin(a) * q]; if (d[0] > .25 && d[1] > .2 && d[2] > .1) continue; L.push(ball(d, .055, [.1, .2, .85]), stick(d, d.map(v => v * .86), .02, [.6, .6, .65]), ball(d.map(v => v * .85), .035, [.25, .25, .3])); } return [stone(merge(L), 'pol')]; },
  t_lamp: () => { const L = [], m = drop(1, 0, .3, 0, {tint: [.35, 1, .88], ior: 1.12, dens: .6, glow: [.08, .9, .75]}); m.scale.set(.6, .5, .6); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = .5; let p = [Math.cos(a) * r, .12, Math.sin(a) * r]; for (let k = 1; k < 13; k++) { const q = [Math.cos(a + .25 * Math.sin(k * .7 + i)) * r * (1 - k * .045), .12 - k * .1, Math.sin(a + .25 * Math.sin(k * .7 + i)) * r * (1 - k * .045)]; L.push(stick(p, q, .014, [.1, .5, .42])); if (k % 3 === 0) L.push(ball(q, .03, [.25, .9, .8])); p = q; } } return [m, stone(merge(L), 'glo')]; },
  t_big: () => { const b = lump(81, 1, .42, .5, 2.1, 0), rg = rnd(3), L = []; for (let i = 0; i < 90; i++) { const x = (rg() - .5) * 1.8, a = rg() * TAU, d = new T.Vector3(x, Math.cos(a) * .5, Math.sin(a) * .5).normalize(), r = b.at(d.x, d.y, d.z); L.push(ball([d.x * r, d.y * r, d.z * r], .012 + rg() * .02, [.12, .3, .9])); } return [stone(paint(b.g, .02, .03, .06), 'pol'), stone(merge(L), 'glo')]; }
};
return {has: id => !!M[id] || S.has(id), ids: Object.keys(M), model: id => M[id] ? S.fit(M[id]()) : S.model(id)};
};
