/* The hidden Mars finds as real 3D objects. laser.js uses this file; it needs only three.js.
   model(id) gives a new group (radius 1, best seen from +z) for a viewer such as the catalog; call tick(group, seconds) each frame.
   draw() makes a still picture of one find on any 2D canvas, for the rock and the card.
   Crystals trace light through their cut faces; stones are textured by code. The materials bring their own light, so they
   look the same in every scene. Without WebGL, draw() returns false and laser.js uses its flat drawings. */
window.SLStones = () => {
'use strict';
const T = window.THREE, TAU = Math.PI * 2;
let R = null, bad = !T, scene, cam; const made = {}, SZ = 640;

/* ---- shared shader parts ---- */
const ENV = `
vec3 env(vec3 d){ vec3 c=mix(vec3(.03,.022,.035),vec3(.2,.2,.27),smoothstep(-.7,1.,d.y));
  float k=dot(d,normalize(vec3(-.5,.75,.55))); c+=smoothstep(.88,.95,k)*vec3(7.,6.6,6.)+smoothstep(.3,1.,k)*vec3(.5,.45,.4);
  c+=smoothstep(.1,.03,abs(d.x-.62))*smoothstep(-.4,.1,d.y)*smoothstep(.95,.5,d.y)*vec3(1.6,2.,2.8);
  c+=smoothstep(.75,.97,dot(d,normalize(vec3(.6,-.35,-.7))))*vec3(2.6,1.3,.6); return c+smoothstep(.93,.98,dot(d,normalize(vec3(.35,.5,.8))))*vec3(2.); }
vec3 fin(vec3 c){ c=max(c,0.); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(.4545)); }
float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return ns(p)*.5+ns(p*2.03+7.)*.25+ns(p*4.1+3.)*.13+ns(p*8.3)*.07; }
vec3 vor(vec3 p){ vec3 b=floor(p),f=fract(p); float d1=9.,d2=9.,id=0.; for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) for(int k=-1;k<=1;k++){ vec3 g=vec3(float(i),float(j),float(k)),o=vec3(h31(b+g),h31(b+g+31.),h31(b+g+57.)),r=g+o-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=o.x; } else if(d<d2) d2=d; } return vec3(sqrt(d1),sqrt(d2),id); }
`;
const VERT = `varying vec3 vP,vN,vW,vC; varying mat3 vM; attribute vec3 tint; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vC=tint; vM=mat3(modelMatrix); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

/* ---- cut crystals: a solid made of flat faces. Light bends in, bounces off the inside of the faces and bends out ---- */
const GEM = n => `precision highp float;
varying vec3 vP,vW; varying mat3 vM; uniform vec4 P[${n}]; uniform vec3 tint,glow; uniform float ior,dens,time,fog,core;
${ENV}
vec3 W(vec3 d){ return normalize(vM*d); }
vec3 ev(vec3 d){ vec3 c=env(d); return c*min(vec3(1.),c*1.25+.12); }   // more contrast, so facets flash
void main(){ float s=length(vM[0]); vec3 rd=normalize((vW-cameraPosition)*vM); vec3 N=vec3(0.,1.,0.); float b=-9.; for(int i=0;i<${n};i++){ float e=dot(P[i].xyz,vP)-P[i].w; if(e>b){ b=e; N=P[i].xyz; } }
  float c0=clamp(-dot(rd,N),0.,1.),f0=pow((ior-1.)/(ior+1.),2.),F=f0+(1.-f0)*pow(1.-c0,5.); vec3 col=ev(W(reflect(rd,N)))*F, att=vec3(1.-F), r=refract(rd,N,1./ior), p=vP; float inner=0.;
  for(int k=0;k<5;k++){ float t=9.; vec3 n=N; for(int i=0;i<${n};i++){ float q=dot(P[i].xyz,r); if(q>1e-4){ float u=(P[i].w-dot(P[i].xyz,p))/q; if(u<t){ t=u; n=P[i].xyz; } } } t=max(t,0.);
    float m=clamp(-dot(p,r),0.,t); vec3 q=p+r*m; inner+=exp(-dot(q,q)*core)*dot(att,vec3(.33)); if(fog>0.){ vec3 a=p+r*t*.5; col+=att*fog*smoothstep(.45,.8,fbm(a*4.+vec3(0.,time*.12,0.)))*t*glow; }
    p+=r*t; att*=exp(-(1.-tint)*dens*t); vec3 o=refract(r,-n,ior); float G=1.; if(dot(o,o)>.01){ float c=abs(dot(o,n)); G=f0+(1.-f0)*pow(1.-c,5.); col+=att*(1.-G)*ev(W(o)); } att*=G; r=reflect(r,n); }
  col+=att*tint*.2+glow*inner*(.85+.15*sin(time*1.7));
  gl_FragColor=vec4(fin(col),1.); }`;
// corners where three faces meet and lie inside all the others
function solid(PL) {
  const pos = [], nor = [], tint = [], n = PL.length, pts = PL.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const a = PL[i], b = PL[j], c = PL[k], x = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]], D = a[0] * x[0] + a[1] * x[1] + a[2] * x[2]; if (Math.abs(D) < 1e-5) continue;
    const y = [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]], z = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], v = [0, 1, 2].map(q => (a[3] * x[q] + b[3] * y[q] + c[3] * z[q]) / D);
    if (PL.some(p => p[0] * v[0] + p[1] * v[1] + p[2] * v[2] > p[3] + 1e-4)) continue; for (const q of [i, j, k]) if (!pts[q].some(o => Math.hypot(o[0] - v[0], o[1] - v[1], o[2] - v[2]) < 1e-4)) pts[q].push(v);
  }
  PL.forEach((p, i) => { const V = pts[i]; if (V.length < 3) return; const N = new T.Vector3(p[0], p[1], p[2]), U = new T.Vector3(Math.abs(p[1]) > .9 ? 1 : 0, Math.abs(p[1]) > .9 ? 0 : 1, 0).cross(N).normalize(), Q = N.clone().cross(U), c = [0, 1, 2].map(q => V.reduce((s, v) => s + v[q], 0) / V.length), an = v => { const d = new T.Vector3(v[0] - c[0], v[1] - c[1], v[2] - c[2]); return Math.atan2(d.dot(Q), d.dot(U)); };
    V.sort((a, b) => an(a) - an(b)); for (let k = 1; k < V.length - 1; k++) for (const v of [V[0], V[k], V[k + 1]]) { pos.push(...v); nor.push(p[0], p[1], p[2]); tint.push(1, 1, 1); } });
  return geo(pos, nor, tint);
}
const geo = (p, n, t, ix) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); if (n) g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('tint', new T.Float32BufferAttribute(t, 3)); if (ix) g.setIndex(ix); return g; };
const pl = (x, y, z, d) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, d]; };
function gem(PL, o) { return new T.Mesh(solid(PL), new T.ShaderMaterial({vertexShader: VERT, fragmentShader: GEM(PL.length), uniforms: {P: {value: PL.map(p => new T.Vector4(p[0], p[1], p[2], p[3]))}, tint: {value: new T.Color(...o.tint)}, glow: {value: new T.Color(...(o.glow || [0, 0, 0]))}, ior: {value: o.ior}, dens: {value: o.dens}, fog: {value: o.fog || 0}, core: {value: o.core || 9}, time: {value: 0}}})); }
// a jewel cut: flat top, two rings of facets above the edge, two below
function cut(rx) { const P = [pl(0, 1, 0, .3)], ring = (n, off, tilt, d) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * TAU, c = Math.cos(tilt), s = Math.sin(tilt); P.push([Math.cos(a) * c, s, Math.sin(a) * c, d]); } }; ring(8, 0, .62, .645); ring(16, .25, .86, .57); ring(8, .5, 1.12, .44); ring(8, 0, -.78, .66); ring(8, .5, -.98, .62); return P.map(p => { const x = p[0] / rx, l = Math.hypot(x, p[1], p[2]); return [x / l, p[1] / l, p[2] / l, p[3] / l]; }); }
// a quartz point: six sides and a six-sided tip
function quartz(L, w, q) { const P = [pl(0, -1, 0, 0)]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P.push(pl(Math.cos(a), 0, Math.sin(a), w * (1 + .13 * Math.sin(i * 2.7 + q)))); const b = [Math.cos(a) * .79, .61, Math.sin(a) * .79]; P.push([...b, .61 * L * (1 + .05 * Math.sin(i * 3.9 + q))]); } return P; }

/* ---- stones: kind picks the texture and how rough or shiny it is ---- */
const ROCK = {
  rip: `float hg(vec3 p){ float w=p.x*13.+(ns(p*2.)-.5)*3.; float r=pow(.5+.5*sin(w),1.5); float top=smoothstep(.12,.24,p.y); return mix((sin(p.y*46.+fbm(p*3.)*5.)*.5+.5)*.35,r,top)*.075+fbm(p*22.)*.018; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ float top=smoothstep(.12,.24,p.y),r=.5+.5*sin(p.x*13.+(ns(p*2.)-.5)*3.); c=mix(mix(vec3(.3,.13,.06),vec3(.56,.31,.16),.5+.5*sin(p.y*46.+fbm(p*3.)*5.)),mix(vec3(.2,.075,.03),vec3(.78,.47,.26),r),top)*(.75+.5*fbm(p*9.)); g=.1; m=0.; }`,
  mud: `vec2 hx(vec2 p){ vec2 r=vec2(1.,1.732),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h; vec2 g=dot(a,a)<dot(b,b)?a:b; vec2 q=abs(g); return vec2(.5-max(dot(q,h),q.x),h31(vec3(floor((p-g)*3.+.5),1.))); }
    vec2 cell(vec3 p){ return hx(p.xz*3.3+(vec2(ns(p*3.),ns(p*3.+9.))-.5)*.36); }
    float hg(vec3 p){ float top=smoothstep(.1,.2,p.y),e=cell(p).x; float crack=smoothstep(.0,.05,e),lip=smoothstep(.17,.06,e)*crack; return mix((sin(p.y*40.+fbm(p*3.)*4.)*.5+.5)*.02,crack*.05+lip*.045,top)+fbm(p*20.)*.014; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ float top=smoothstep(.1,.2,p.y); vec2 e=cell(p); vec3 t=mix(vec3(.4,.2,.11),vec3(.62,.37,.22),e.y); t=mix(t,vec3(.86,.76,.62),smoothstep(.17,.08,e.x)*.8); t=mix(vec3(.05,.022,.012),t,smoothstep(.01,.055,e.x)); c=mix(mix(vec3(.26,.12,.07),vec3(.48,.27,.16),.5+.5*sin(p.y*40.+fbm(p*3.)*4.)),t,top)*(.75+.5*fbm(p*8.)); g=.14; m=0.; }`,
  zeb: `float st(vec3 p){ return sin(dot(p,normalize(vec3(.25,1.,.35)))*19.+(fbm(p*1.5)-.4)*5.); }
    float hg(vec3 p){ return st(p)*.007+fbm(p*17.)*.02+ns(p*46.)*.006; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ float s=smoothstep(-.16,.16,st(p)); c=mix(vec3(.018,.017,.022),vec3(.8,.77,.71),s)*(.72+.6*fbm(p*11.)); g=mix(.55,.28,s); m=0.; }`,
  zebf: `float st(vec3 p){ return sin(p.z*21.+(fbm(p*1.6)-.4)*7.); }
    float hg(vec3 p){ return st(p)*.007+fbm(p*17.)*.02; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ float s=smoothstep(-.2,.2,st(p)); c=mix(vec3(.022,.02,.024),vec3(.7,.66,.6),s)*(.7+.6*fbm(p*11.)); g=mix(.45,.2,s); m=0.; }`,
  pur: `float ct(vec3 p){ return smoothstep(.44,.5,fbm(p*2.1+2.)+.05*ns(p*14.)); }
    float hg(vec3 p){ float k=ct(p); return k*.045+fbm(p*(k>.5?5.:15.))*mix(.05,.025,k); }
    void mat(vec3 p,out vec3 c,out float g,out float m){ float k=ct(p); c=mix(vec3(.5,.28,.16)*(.6+.8*fbm(p*9.)),mix(vec3(.13,.03,.3),vec3(.33,.1,.55),fbm(p*5.)),k); g=mix(.06,.85,k); m=k*.35; }`,
  wht: `float hg(vec3 p){ vec3 v=vor(p*5.5); float pit=v.z>.62?smoothstep(.32,.08,v.x):0.; return -pit*.07+fbm(p*7.)*.05+ns(p*40.)*.004; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ vec3 v=vor(p*5.5); float pit=v.z>.62?smoothstep(.34,.1,v.x):0.; c=mix(vec3(.8,.75,.66),vec3(.34,.21,.13),pit*.8)*(.82+.35*fbm(p*5.)); c=mix(c,vec3(.74,.55,.4),smoothstep(.55,.7,fbm(p*2.6+4.))*.45); g=.32; m=0.; }`,
  man: `float hg(vec3 p){ vec3 v=vor(p*3.6); vec3 w=vor(p*12.); return sqrt(max(0.,1.-v.x*v.x*1.3))*.1+sqrt(max(0.,1.-w.x*w.x*1.3))*.022; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ vec3 v=vor(p*3.6); float d=smoothstep(.0,.22,v.y-v.x); c=mix(vec3(.015,.01,.02),mix(vec3(.05,.036,.08),vec3(.13,.085,.19),v.z),d); g=.92; m=.9; }`,
  ball: `float hg(vec3 p){ return fbm(p*26.)*.01; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ c=vC*(.7+.6*fbm(p*20.)); g=.6; m=.45; }`,
  bed: `float hg(vec3 p){ return fbm(p*7.)*.07+fbm(p*24.)*.02; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ c=vC*(.55+.9*fbm(p*8.)); g=.12; m=0.; }`,
  salt: `float hg(vec3 p){ vec3 v=vor(p*17.); return v.x*.022+fbm(p*30.)*.01; }
    void mat(vec3 p,out vec3 c,out float g,out float m){ c=vC*(.75+.5*ns(p*24.)); g=.42; m=0.; }`
};
const STONE = k => `precision highp float; varying vec3 vP,vN,vW,vC; varying mat3 vM; uniform float spark; ${ENV} ${ROCK[k]}
void main(){ vec3 c; float g,m; mat(vP,c,g,m); float e=.006,h=hg(vP); vec3 G=vec3(hg(vP+vec3(e,0,0))-h,hg(vP+vec3(0,e,0))-h,hg(vP+vec3(0,0,e))-h)/e; vec3 n0=normalize(vN),Gw=vM*G; vec3 N=normalize(n0-(Gw-n0*dot(Gw,n0))/length(vM[0])*1.15), V=normalize(cameraPosition-vW);
  vec3 L=normalize(vec3(-.5,.75,.55)); float d=max(dot(N,L),0.)*smoothstep(-.1,.25,dot(n0,L)); vec3 lit=d*vec3(1.32,1.22,1.08)+mix(vec3(.07,.04,.035),vec3(.15,.155,.2),N.y*.5+.5)+max(dot(N,normalize(vec3(.6,-.2,-.6))),0.)*vec3(.55,.24,.1);
  vec3 H=normalize(L+V); float sp=pow(max(dot(N,H),0.),mix(10.,190.,g))*mix(.12,3.2,g*g); float F=pow(1.-max(dot(N,V),0.),4.); vec3 rf=env(reflect(-V,N)); vec3 sc=mix(vec3(1.),c*3.2+vec3(.1,.06,.16),m);
  vec3 o=c*lit*(1.-m*.6)+sp*sc*d+rf*sc*(g*g*(.16+.55*m)+F*g*.5); if(m>.6) o+=(.5+.5*cos(6.283*(dot(N,V)*1.3+vec3(.0,.33,.62))))*.05*g;
  if(spark>0.){ vec3 q=floor(vP*46.); vec3 sn=normalize(vec3(h31(q),h31(q+9.),h31(q+23.))-.5); o+=spark*pow(max(dot(normalize(vM*sn),H),0.),60.)*step(.62,h31(q+3.))*vec3(3.); }
  gl_FragColor=vec4(fin(o),1.); }`;
const stone = (g, k, spark = 0) => new T.Mesh(g, new T.ShaderMaterial({vertexShader: VERT, fragmentShader: STONE(k), uniforms: {spark: {value: spark}, time: {value: 0}}}));
const rnd = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* a broken lump: a ball or slab cut by random flat faces. at(x, y, z) says how far the surface is that way */
function lump(seed, sx, sy, sz, sq, cuts) {
  const rg = rnd(seed), C = []; for (let i = 0; i < cuts; i++) { const v = new T.Vector3(rg() - .5, (rg() - .5) * .8, rg() - .5).normalize(); C.push([v.x, v.y, v.z, .6 + rg() * .28]); }
  const at = (x, y, z) => { let r = Math.pow(Math.pow(Math.abs(x) / sx, sq) + Math.pow(Math.abs(y) / sy, sq) + Math.pow(Math.abs(z) / sz, sq), -1 / sq); for (const c of C) { const d = (x * c[0] + y * c[1] + z * c[2]); if (d > .02) { const q = c[3] * (sy < .7 && Math.abs(c[1]) > .5 ? 9 : 1) / d; if (q < r) r = q + (r - q) * .06; } } return r * (1 + .035 * Math.sin(x * 5 + seed) * Math.sin(z * 6 + y * 4)); };
  const g = new T.SphereGeometry(1, 128, 84), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = at(x, y, z); p.setXYZ(i, x * r, y * r, z * r); } g.computeVertexNormals();
  return {g, at};
}
const paint = (g, r, gr, b) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = gr; a[i * 3 + 2] = b; } g.setAttribute('tint', new T.BufferAttribute(a, 3)); return g; };
const merge = L => { const p = [], n = [], t = [], ix = []; let o = 0; for (const g of L) { const a = g.attributes; p.push(...a.position.array); n.push(...a.normal.array); t.push(...a.tint.array); for (const i of g.index.array) ix.push(i + o); o += a.position.count; } return geo(p, n, t, ix); };

const MAKE = {
  x_rip: () => [stone(paint(lump(4, 1, .4, .86, 5, 9).g, 1, 1, 1), 'rip')],
  x_mud: () => [stone(paint(lump(9, .98, .36, .92, 5, 9).g, 1, 1, 1), 'mud')],
  x_zeb: () => [stone(paint(lump(21, 1, .78, .86, 3, 13).g, 1, 1, 1), 'zeb', .5)],
  x_pur: () => [stone(paint(lump(13, 1, .74, .88, 3, 12).g, 1, 1, 1), 'pur')],
  x_wht: () => [stone(paint(lump(33, .98, .76, .86, 2.6, 10).g, 1, 1, 1), 'wht', .15)],
  x_man: () => [stone(paint(lump(17, .96, .74, .9, 2.4, 5).g, 1, 1, 1), 'man')],
  x_sph: () => {
    const b = lump(6, .86, .64, .78, 2.8, 8), rg = rnd(5), L = []; for (let i = 0; i < 150; i++) { const y = 1 - (i + .5) / 75, a = i * 2.39996 + rg() * .3, q = Math.sqrt(1 - y * y), d = [Math.cos(a) * q, y, Math.sin(a) * q], r = b.at(...d), s = .062 + rg() * .055, g = new T.SphereGeometry(s, 16, 11), c = .1 + rg() * .16;
      if (rg() < .35) { const p = g.attributes.position, h = new T.Vector3(d[0] + rg() * .6 - .3, d[1] + rg() * .6 - .3, d[2] + rg() * .6 - .3).normalize(); for (let k = 0; k < p.count; k++) { const v = new T.Vector3().fromBufferAttribute(p, k), e = v.dot(h) / s; if (e > .86) { v.multiplyScalar(1 - (e - .86) * 4.2); p.setXYZ(k, v.x, v.y, v.z); } } g.computeVertexNormals(); }
      g.translate(d[0] * r, d[1] * r, d[2] * r); L.push(paint(g, c * .95, c, c * 1.2)); }
    return [stone(paint(b.g, .4, .2, .11), 'bed'), stone(merge(L), 'ball')];
  },
  x_flo: () => {   // branching arms like Curiosity's "Blackthorn Salt"
    const rg = rnd(12), L = [], arm = (p, d, r, l, n) => {
      const S = 9, K = 9, pos = [], ix = [], t = [], u = d.clone().cross(new T.Vector3(.3, .9, .2)).normalize(); let c = p.clone(), dir = d.clone(); const bend = new T.Vector3(rg() - .5, rg() * .5, rg() - .5).multiplyScalar(.13);
      for (let i = 0; i <= S; i++) { const e = i / S, w = r * (1 - .35 * e) * (i === S ? .25 : i === S - 1 ? .8 : 1) * (1 + .13 * Math.sin(i * 2.3 + r * 90)), v = dir.clone().cross(u).normalize(); for (let k = 0; k < K; k++) { const a = k / K * TAU; const q = c.clone().addScaledVector(u, Math.cos(a) * w).addScaledVector(v, Math.sin(a) * w); pos.push(q.x, q.y, q.z); const f = Math.min(1, q.length()); t.push(.42 + .46 * f, .2 + .42 * f, .12 + .36 * f); if (i < S) { const A = i * K + k, B = i * K + (k + 1) % K; ix.push(A, B, A + K, B, B + K, A + K); } } c.addScaledVector(dir, l / S); dir.add(bend).normalize(); }
      const g = geo(pos, null, t, ix); g.computeVertexNormals(); L.push(g); if (n) for (let i = 0; i < 2 + (rg() < .5 ? 1 : 0); i++) arm(p.clone().lerp(c, .45 + rg() * .4), dir.clone().add(new T.Vector3(rg() - .5, rg() - .4, rg() - .5).multiplyScalar(1.7)).normalize(), r * .68, l * .62, n - 1); };
    for (let i = 0; i < 13; i++) { const y = 1 - (i + .5) / 9.5, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)); arm(new T.Vector3(0, -.1, 0), new T.Vector3(Math.cos(a) * q, y * .9, Math.sin(a) * q).normalize(), .125, .56, 2); }
    return [stone(merge(L), 'salt', .5)];
  },
  x_qtz: () => {
    const O = [stone(paint(lump(8, .7, .3, .64, 2.6, 7).g, .15, .1, .12), 'bed', .4)]; O[0].position.y = -.62;
    [[0, 0, 1.5, .235], [.62, .3, 1.08, .17], [.7, 2.3, 1.12, .18], [.58, 3.9, .98, .15], [.72, 5.2, 1.05, .165], [1.02, 1.3, .74, .12], [1.08, 3.1, .7, .125], [1.05, 4.6, .74, .115], [.36, 1.2, 1.26, .15], [.33, 4.4, 1.2, .14], [.9, .8, .85, .11], [.86, 3.5, .8, .1]].forEach(([lean, a, L, w], i) => { const m = gem(quartz(L, w, i * 1.7), {tint: [.86, .95, 1], ior: 1.54, dens: .5, glow: [.1, .2, .3], fog: .5}); m.position.set(Math.cos(a) * lean * .2, -.62, Math.sin(a) * lean * .2); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean))); m.rotateY(i); O.push(m); });
    return O;
  },
  x_rub: () => {
    const b = lump(27, .98, .42, .88, 2.8, 10), O = [stone(paint(b.g, .72, .62, .52), 'bed', .5)]; O[0].position.y = -.44;
    const R1 = {tint: [1, .02, .07], ior: 1.77, dens: 3.6, glow: [2.3, .05, .06], fog: .3, core: 13}, big = gem(cut(1.22), R1); big.position.set(0, .16, .04); big.rotation.set(.42, .3, .1); big.scale.setScalar(.74); O.push(big);
    for (let i = 0; i < 7; i++) { const a = i * 2.39996 + .5, e = .7 + (i % 3) * .07, m = gem(quartz(.36, .095, i), {...R1, dens: 3.2, glow: [1.1, .01, .03]}), x = Math.cos(a) * e, z = Math.sin(a) * e * .86; m.position.set(x, -.2 - (i % 3) * .05, z); m.rotation.set(Math.sin(a) * .7, a, -Math.cos(a) * .7); O.push(m); }
    return O;
  }
};
/* ---- the same finds as part of the ground: a lens of rock cut flat and seen from above, with crystals and pebbles sunk into it.
   Its ragged edge fades into the rock around it (host, a color). x runs along the rock layers ---- */
const FLAT = k => STONE(k).replace('uniform float spark;', 'uniform float spark,sc; uniform vec3 host;').replace('void main(){ vec3 c; float g,m; mat(vP,c,g,m);', `void main(){ vec3 P=vec3(vP.x*sc+3.,.5,vP.z*sc+1.); float ed=length(vec2(vP.x,vP.z/.62))+(fbm(vP*4.+5.+sc*31.+spark*17.)-.45)*.55, al=smoothstep(.98,.84,ed); if(al<.01) discard; vec3 c; float g,m; mat(P,c,g,m); c=mix(c,host*(.6+.8*fbm(P*7.)),smoothstep(.45,.95,ed)*.62)*mix(.62,1.,smoothstep(1.,.72,ed)); g*=smoothstep(.95,.6,ed);`)
  .replace(/hg\(vP/g, 'hg(P').replace('/length(vM[0])*1.15', '*1.05').replace('floor(vP*46.)', 'floor(P*30.)').replace('gl_FragColor=vec4(fin(o),1.)', 'gl_FragColor=vec4(fin(o*.86),al)');
function bed(k, col, sc, spark = 0) { const g = new T.PlaneGeometry(2.5, 2.5); g.rotateX(-Math.PI / 2); return new T.Mesh(paint(g, ...col), new T.ShaderMaterial({vertexShader: VERT, fragmentShader: FLAT(k), transparent: true, uniforms: {spark: {value: spark}, sc: {value: sc}, host: {value: new T.Color()}, time: {value: 0}}})); }
const spot = (rg, m) => { const a = rg() * TAU, d = Math.sqrt(rg()) * m; return [Math.cos(a) * d, Math.sin(a) * d * .6]; };
const INLAY = {
  x_rip: () => [bed('rip', [1, 1, 1], 1.5)], x_mud: () => [bed('mud', [1, 1, 1], 1.25)], x_zeb: () => [bed('zebf', [1, 1, 1], 1, .3)],
  x_pur: () => [bed('pur', [1, 1, 1], 1.25)], x_wht: () => [bed('wht', [1, 1, 1], 1.1)], x_man: () => [bed('man', [1, 1, 1], 1.5)],
  x_sph: () => { const rg = rnd(8), L = []; for (let i = 0; i < 120; i++) { const [x, z] = spot(rg, .86), s = .045 + rg() * .05, c = .09 + rg() * .14, g = new T.SphereGeometry(s, 14, 10); g.translate(x, s * (rg() * .7 - .25), z); L.push(paint(g, c, c, c * 1.2)); } return [bed('bed', [.36, .2, .12], 1.4), stone(merge(L), 'ball')]; },
  x_flo: () => { const f = MAKE.x_flo()[0]; f.scale.set(1.02, .26, .66); f.position.y = -.01; return [bed('bed', [.3, .17, .11], 1.4), f]; },
  x_qtz: () => { const rg = rnd(3), O = [bed('bed', [.07, .06, .08], 1.4, .8)]; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU + rg() * .2, e = i % 2 ? .84 : .62, L = .3 + rg() * .24, m = gem(quartz(L, .05 + rg() * .035, i), {tint: [.86, .95, 1], ior: 1.54, dens: .5, glow: [.05, .1, .16], fog: 0}); m.position.set(Math.cos(a) * e, -.05, Math.sin(a) * e * .6); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-Math.cos(a) + rg() * .5 - .25, .42 + rg() * .5, -Math.sin(a) * .8 + rg() * .5 - .25).normalize()); O.push(m); } return O; },
  x_rub: () => { const rg = rnd(14), O = [bed('bed', [.66, .55, .45], 1.4, .5)]; for (let i = 0; i < 15; i++) { const [x, z] = i ? spot(rg, .74) : [.04, 0], s = i ? .085 + rg() * .1 : .27, m = gem(cut(1 + rg() * .3), {tint: [1, .02, .07], ior: 1.77, dens: 3.6 * s * 2.2, glow: [2.3, .05, .06], fog: 0, core: 13}); m.scale.setScalar(s); m.position.set(x, 0, z); m.rotation.set(rg() * .7 - .35, rg() * 6, rg() * .7 - .35); O.push(m); } return O; }
};
let ortho = null; const laid = {};
/* paints find id into the 2D context x: rx long and about .6 rx wide, along the angle ang */
function inlay(x, id, cx, cy, rx, ang, host) {
  if (bad || !INLAY[id] || !start()) return false; if (!ortho) { ortho = new T.OrthographicCamera(-1.25, 1.25, 1.25, -1.25, 1, 60); ortho.position.set(0, 40, 0); ortho.up.set(0, 0, -1); ortho.lookAt(0, 0, 0); }
  const g = laid[id] || (laid[id] = INLAY[id]().reduce((q, m) => q.add(m), new T.Group())), n = Math.min(SZ, Math.ceil(rx * 2.5)); g.rotation.y = -ang; g.children[0].material.uniforms.host.value.setStyle(host).convertSRGBToLinear();
  scene.add(g); R.setViewport(0, SZ - n, n, n); R.setScissor(0, SZ - n, n, n); R.clear(); R.render(scene, ortho); scene.remove(g); x.drawImage(R.domElement, 0, 0, n, n, cx - rx * 1.25, cy - rx * 1.25, rx * 2.5, rx * 2.5); return true;
}
function start() {
  if (R || bad) return !!R;
  try { const c = document.createElement('canvas'); R = new T.WebGLRenderer({canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true}); R.setPixelRatio(1); R.setSize(SZ, SZ, false); R.setClearColor(0, 0); R.setScissorTest(true); c.addEventListener('webglcontextlost', () => { bad = true; }); scene = new T.Scene(); cam = new T.PerspectiveCamera(27, 1, .1, 20); cam.position.set(0, 0, 4.9); }
  catch (e) { bad = true; R = null; } return !!R;
}
/* a new copy of a find, centered and scaled to radius 1. Nothing is shared, so the caller may dispose of it */
const model = id => bad || !MAKE[id] ? null : fit(MAKE[id]());
/* any list of meshes as one group, centered and scaled to radius 1 */
function fit(list) {
  const g = new T.Group(), q = new T.Group(), b = new T.Box3(), v = new T.Vector3(), c = new T.Vector3(); let r = 0; list.forEach(m => q.add(m)); q.updateMatrixWorld(true);
  const all = fn => q.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) fn(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); });
  all(p => b.expandByPoint(p)); b.getCenter(c); all(p => { r = Math.max(r, p.distanceTo(c)); }); q.scale.setScalar(1 / r); q.position.copy(c).multiplyScalar(-1 / r); g.add(q); return g;
}
const tick = (g, t) => g.traverse(m => { const u = m.material && m.material.uniforms; if (u && u.time) u.time.value = t; });
function get(id) { if (made[id]) return made[id]; const tip = new T.Group(), g = model(id); tip.add(g); return made[id] = {tip, g}; }
/* draws find id into the 2D context x, about r around cx, cy. yaw turns it, tip leans it toward the viewer, px is how sharp */
function draw(x, id, cx, cy, r, yaw, tip = .5, time = 0, px = 2) {
  if (bad || !MAKE[id] || !start()) return false; const o = get(id), n = Math.min(SZ, Math.max(48, Math.ceil(r * 2.44 * px)));
  o.tip.rotation.x = tip; o.g.rotation.y = yaw; tick(o.g, time);
  scene.add(o.tip); R.setViewport(0, SZ - n, n, n); R.setScissor(0, SZ - n, n, n); R.clear(); R.render(scene, cam); scene.remove(o.tip);
  x.drawImage(R.domElement, 0, 0, n, n, cx - r * 1.22, cy - r * 1.22, r * 2.44, r * 2.44); return true;
}
return {draw, inlay, model, fit, ROCK, VERT, geo, pl, rnd, tick, gem, cut, quartz, stone, lump, paint, merge, ENV, ok: () => !bad, has: id => !!MAKE[id]};
};
