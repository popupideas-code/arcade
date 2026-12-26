// Bennu in 3D: the shape is NASA's height map, the same file the game uses. Loads only when it's nearly on screen.
const stage = document.getElementById('stage'), info = document.getElementById('site'), picks = [...document.querySelectorAll('.sites button')];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
const rad = Math.PI / 180;

async function unpack() {
  const file = await fetch('/img/bennu.bin');
  let b = await file.arrayBuffer();
  if (new Uint8Array(b)[0] === 31) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  let o = 4 + n;
  const take = c => { o += c; return new Uint8Array(b, o - c, c); };
  // Numbers are stored as differences, low bytes first and then high bytes.
  const wide = (a, m, q, f) => { for (let j = 0, e = 0; j < q; j++) { let l = 0; for (let k = 0; k < m; k++, e++) { l = (l + a[e] + (a[e + m * q] << 8)) & 65535; f(k, j, l); } } };
  const slim = (a, m, q, f) => { for (let j = 0, e = 0; j < q; j++) { let l = 0; for (let k = 0; k < m; k++, e++) { l = (l + a[e]) & 255; f(k, j, l); } } };
  const V = H.v, P = new Float32Array(V * 3), N = new Int8Array(V * 3), C = new Uint8Array(V * 3), I = new Uint16Array(H.i), R = new Float32Array(H.rw * H.rh);
  wide(take(V * 6), V, 3, (k, j, l) => { P[k * 3 + j] = H.lo[j] + l * (H.hi[j] - H.lo[j]) / 65535; });
  slim(take(V * 3), V, 3, (k, j, l) => { N[k * 3 + j] = l > 127 ? l - 256 : l; });
  slim(take(V * 3), V, 3, (k, j, l) => { C[k * 3 + j] = l; });
  wide(take(H.i * 2), H.i, 1, (k, j, l) => { I[k] = l; });
  wide(take(H.rw * H.rh * 2), H.rw, H.rh, (k, j, l) => { R[j * H.rw + k] = H.r0 + l * (H.r1 - H.r0) / 65535; });
  return { P, N, C, I, R, w: H.rw, h: H.rh };
}

const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), e = t => t * t * (3 - 2 * t), a = e(x - i), b = e(y - j), c = e(z - k), m = (p, q, t) => p + (q - p) * t;
  const row = (J, K) => m(hash(i, J, K), hash(i + 1, J, K), a);
  return m(m(row(j, k), row(j + 1, k), b), m(row(j, k + 1), row(j + 1, k + 1), b), c) - 0.5;
}

async function start() {
  const [data] = await Promise.all([unpack(), script('/three.min.js')]), T = window.THREE;
  const { R, w, h } = data;
  const height = (x, y, z) => {
    const u = (Math.atan2(z, x) / (2 * Math.PI) + 0.5) * w, v = (Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI + 0.5) * (h - 1), j = Math.min(h - 2, Math.floor(v)), i = Math.floor(u), a = u - i, b = v - j, q = (I, J) => R[J * w + ((I % w) + w) % w];
    const r = (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b, X = x * r, Y = y * r, Z = z * r;
    return r + 7 * noise(X / 26, Y / 26, Z / 26) + 4 * noise(X / 9, Y / 9, Z / 9) + 1.8 * noise(X / 3.5, Y / 3.5, Z / 3.5);
  };

  const gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.outputEncoding = T.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 10, 4000), rock = new T.Group();
  scene.add(rock, new T.HemisphereLight(0x9fb4e0, 0x15131c, 0.22));
  const sun = new T.DirectionalLight(0xfff0dc, 2.1); sun.position.set(-520, 380, 560); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 1.2;
  Object.assign(sun.shadow.camera, { left: -340, right: 340, top: 340, bottom: -340, near: 100, far: 1500 }); scene.add(sun);

  const texture = await new T.TextureLoader().loadAsync('/img/rock.jpg'); texture.wrapS = texture.wrapT = T.RepeatWrapping;
  const A = 220, B = 110, pos = [], uv = [], tint = [], index = [];
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
    const la = (j / B - 0.5) * Math.PI, lo = (i % A) / A * 2 * Math.PI - Math.PI, x = Math.cos(la) * Math.cos(lo), y = Math.sin(la), z = Math.cos(la) * Math.sin(lo), r = height(x, y, z);
    pos.push(x * r, y * r, z * r); uv.push(i / A * 26, j / B * 13);
    const c = 0.72 + 0.5 * noise(x * r / 60, y * r / 60, z * r / 60) + 0.25 * noise(x * r / 8, y * r / 8, z * r / 8); tint.push(c, c * 0.985, c * 0.96);
    if (i < A && j < B) { const a = j * (A + 1) + i, b = a + A + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const body = new T.BufferGeometry();
  body.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); body.setAttribute('color', new T.Float32BufferAttribute(tint, 3)); body.setIndex(index); body.computeVertexNormals();
  const n = body.attributes.normal;   // close the seam where the map wraps round
  for (let j = 0; j <= B; j++) { const a = j * (A + 1), b = a + A, v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  const ground = new T.Mesh(body, new T.MeshStandardMaterial({ color: 0x8d8a88, vertexColors: true, roughness: 1, bumpMap: texture, bumpScale: 2.2 }));
  // Project the rock grain from three sides, because wrapping it like a map pinches it at the poles.
  ground.material.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot, vOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position / 60.0; vOut = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <bumpmap_pars_fragment>', `varying vec3 vSpot, vOut;
${T.ShaderChunk.bumpmap_pars_fragment.replace(/vec2 dHdxy_fwd\(\) \{[\s\S]*?\n\t\}/, `float grain(vec3 p) {
      vec3 w = pow(abs(normalize(vOut)), vec3(4.0)); w /= w.x + w.y + w.z;
      return texture2D(bumpMap, p.yz).x * w.x + texture2D(bumpMap, p.zx).x * w.y + texture2D(bumpMap, p.xy).x * w.z;
    }
    vec2 dHdxy_fwd() {
      float here = grain(vSpot);
      return bumpScale * vec2(grain(vSpot + dFdx(vSpot)) - here, grain(vSpot + dFdy(vSpot)) - here);
    }`)}`);
  };
  ground.castShadow = ground.receiveShadow = true; rock.add(ground);

  // Boulders, scattered with a fixed seed so Bennu looks the same every time.
  let seed = 9; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spot = (la, lo) => new T.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo));
  const places = picks.map(p => ({ p, d: spot(p.dataset.lat * rad, p.dataset.lon * rad), lat: p.dataset.lat * rad, lon: p.dataset.lon * rad }));
  for (let kind = 0; kind < 3; kind++) {
    const g = new T.IcosahedronGeometry(1, 1), q = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).normalize(); v.multiplyScalar(0.85 + 0.75 * noise(v.x * 1.6 + kind * 7 + 20, v.y * 1.6 + 20, v.z * 1.6 + 20)); q.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    const many = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0x96928f, roughness: 1, flatShading: true }), 330), o = new T.Object3D(), c = new T.Color();
    for (let i = 0; i < 330; i++) {
      let d; do d = spot(Math.asin(rnd() * 2 - 1), rnd() * 2 * Math.PI); while (places.some(s => s.d.dot(d) > 0.9965));
      const size = 1.8 + 15 * Math.pow(rnd(), 5), t = 0.6 + rnd() * 0.55;
      o.position.copy(d).multiplyScalar(height(d.x, d.y, d.z) + size * 0.15); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.scale.set(size, size * (0.6 + rnd() * 0.4), size * (0.7 + rnd() * 0.4)); o.updateMatrix();
      many.setMatrixAt(i, o.matrix); many.setColorAt(i, c.setRGB(t, t * 0.98, t * 0.95));
    }
    many.castShadow = many.receiveShadow = true; many.frustumCulled = false; rock.add(many);
  }

  // The spacecraft, drawn far larger than life so you can see it.
  const ship = new T.BufferGeometry();
  ship.setAttribute('position', new T.BufferAttribute(data.P, 3)); ship.setAttribute('normal', new T.BufferAttribute(data.N, 3, true)); ship.setAttribute('color', new T.BufferAttribute(data.C, 3, true)); ship.setIndex(new T.BufferAttribute(data.I, 1));
  const craft = new T.Mesh(ship, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 })); craft.scale.setScalar(17); craft.castShadow = true; craft.frustumCulled = false; scene.add(craft);
  const parked = new T.Vector3(235, -150, 260), over = new T.Vector3(70, 78, 380), aim = parked.clone(); craft.position.copy(parked);

  for (const s of places) {
    s.top = s.d.clone().multiplyScalar(height(s.d.x, s.d.y, s.d.z) + 3);
    s.pin = document.createElement('span'); s.pin.className = 'pin'; s.pin.textContent = s.p.textContent; s.pin.setAttribute('aria-hidden', 'true'); s.pin.addEventListener('click', () => s.p.click()); stage.append(s.pin);
  }

  let yaw = 0.4, pitch = 0.25, vy = 0, vp = 0, to = null, held = null, frame = 0, last = 0, intro = calm ? 0 : 4;
  const point = new T.Vector3(), face = new T.Vector3();
  function size() { const W = stage.clientWidth, H = stage.clientHeight; gl.setSize(W, H, false); camera.aspect = W / H; camera.position.z = 1180 * Math.max(1, 0.98 * H / W); camera.updateProjectionMatrix(); wake(); }
  function wake() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; let busy = !!held;
    if (to) {
      const k = calm ? 1 : 1 - Math.exp(-3.4 * dt), dy = ((to.yaw - yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, dp = to.pitch - pitch;
      yaw += dy * k; pitch += dp * k; if (Math.abs(dy) + Math.abs(dp) < 0.002) to = null; else busy = true;
    } else if (!held) {
      if (intro > 0) { intro -= dt; vy = -0.35 * Math.min(1, intro); busy = true; }
      yaw += vy * dt; pitch += vp * dt; vy *= Math.exp(-2 * dt); vp *= Math.exp(-2 * dt); if (Math.abs(vy) + Math.abs(vp) > 0.003) busy = true;
    }
    pitch = Math.max(-1.2, Math.min(1.2, pitch));
    rock.rotation.set(pitch, yaw, 0);
    craft.position.lerp(aim, calm ? 1 : 1 - Math.exp(-2.2 * dt)); if (craft.position.distanceTo(aim) > 0.5) busy = true;
    craft.rotation.set(0.5, 0.5 + craft.position.x * 0.0015, 0.25);
    gl.render(scene, camera);
    for (const s of places) {
      point.copy(s.top).applyEuler(rock.rotation); face.copy(s.d).applyEuler(rock.rotation); const shown = face.z > 0.22; point.project(camera);
      s.pin.classList.toggle('shown', shown); s.pin.style.transform = `translate(${(point.x + 1) / 2 * stage.clientWidth}px, ${(1 - point.y) / 2 * stage.clientHeight}px)`;
    }
    frame = busy ? requestAnimationFrame(tick) : 0;
  }

  const view = gl.domElement; view.tabIndex = 0; view.setAttribute('role', 'img'); view.setAttribute('aria-label', 'Asteroid Bennu in 3D. Drag it or use the arrow keys to turn it.'); stage.prepend(view);
  view.addEventListener('pointerdown', e => { intro = 0; to = null; vy = vp = 0; held = { x: e.clientX, y: e.clientY, at: performance.now() }; view.setPointerCapture(e.pointerId); wake(); });
  view.addEventListener('pointermove', e => {
    if (!held) return; const now = performance.now(), dt = Math.max(0.008, (now - held.at) / 1000), dx = (e.clientX - held.x) * 0.006, dy = (e.clientY - held.y) * 0.006;
    yaw += dx; pitch += dy; vy = dx / dt * 0.6; vp = dy / dt * 0.6; held = { x: e.clientX, y: e.clientY, at: now };
  });
  for (const end of ['pointerup', 'pointercancel']) view.addEventListener(end, () => { held = null; wake(); });
  view.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault(); intro = 0; to = null; vy = k[0] * 0.9; vp = k[1] * 0.9; wake(); });
  for (const s of places) s.p.addEventListener('click', () => { intro = 0; vy = vp = 0; to = { yaw: s.lon - Math.PI / 2, pitch: s.lat }; aim.copy(over); for (const q of places) q.pin.classList.toggle('on', q === s); wake(); });
  new ResizeObserver(size).observe(stage); size();
  stage.classList.add('live');
}

for (const p of picks) p.addEventListener('click', () => { for (const q of picks) q.setAttribute('aria-pressed', q === p); info.textContent = p.dataset.text; });
new IntersectionObserver((e, me) => { if (!e.some(q => q.isIntersecting)) return; me.disconnect(); start().catch(err => { console.warn('Bennu could not load in 3D', err); stage.classList.add('still'); }); }, { rootMargin: '600px' }).observe(stage);
