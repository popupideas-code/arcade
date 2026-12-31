// Serves the files in public/, which wrangler packs into the Worker (see wrangler.jsonc).
const TYPES = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8',
  txt: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8', svg: 'image/svg+xml',
  png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2',
  mp3: 'audio/mpeg', mp4: 'video/mp4', vtt: 'text/vtt; charset=utf-8', bin: 'application/octet-stream',
};
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

// The name is built first so the bundler leaves this import to be looked up at run time.
const load = path => { const name = './public' + path; return import(name).then(m => m.default, () => null); };

// The browser trial is too big to pack into the Worker, so its files live in KV (see trial/build.mjs).
const GAME_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";
async function stored(request, env, ctx, name, isGame) {
  const page = isGame && (name === '' || name === 'index.html'), key = page ? `${env.GAME}/index.html` : name;
  const at = new URL(`https://exofall.app/kv/${key}`), cache = caches.default;
  let hit = await cache.match(at.href), data;
  if (hit) data = await hit.arrayBuffer();
  else {
    data = await env.PLAY.get(key, 'arrayBuffer');
    if (!data) return null;
    ctx.waitUntil(cache.put(at.href, new Response(data, { headers: { 'Cache-Control': 'public, max-age=2592000' } })));
  }
  const headers = {
    'Content-Type': TYPES[key.split('.').pop()] || 'application/octet-stream',
    'Cache-Control': page ? 'public, max-age=300, no-transform' : 'public, max-age=31536000, immutable, no-transform',
    'Content-Security-Policy': GAME_CSP, 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };
  if (isGame) headers['X-Robots-Tag'] = 'noindex';
  // Safari only plays sound from a server that answers byte ranges.
  const size = data.byteLength, r = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
  let status = 200;
  if (r && (r[1] || r[2])) {
    const from = r[1] ? +r[1] : Math.max(0, size - r[2]), to = r[1] && r[2] ? Math.min(+r[2], size - 1) : size - 1;
    if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    data = data.slice(from, to + 1); status = 206; headers['Content-Range'] = `bytes ${from}-${to}/${size}`;
  }
  return new Response(request.method === 'HEAD' ? null : data, { status, headers });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname === 'www.exofall.app') { url.hostname = 'exofall.app'; return Response.redirect(url, 301); }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });

    let path = url.pathname;
    if (path === '/play/game') return Response.redirect(`${url.origin}/play/game/${url.search}`, 301);
    if (path.startsWith('/play/game/')) { const found = await stored(request, env, ctx, path.slice(11), true); if (found) return found; }
    if (path === '/') path = '/index.html';
    else if (!/\.\w+$/.test(path)) path = `${path.replace(/\/$/, '')}.html`;

    // Clips, music and voices for the site's own pages, uploaded by trial/media.mjs.
    if (path.startsWith('/media/')) { const found = await stored(request, env, ctx, path.slice(1), false); if (found) return found; }

    let body = /^[\w/.-]+$/.test(path) && !path.includes('..') ? await load(path) : null, status = 200;
    if (!body) { path = '/404.html'; status = 404; body = await load(path); }

    const type = path.split('.').pop();
    const age = status === 404 ? 'no-store' : type === 'woff2' ? 'public, max-age=31536000, immutable'
      : /webp|png|jpg|svg/.test(type) ? 'public, max-age=86400' : 'public, max-age=300, no-transform';   // no-transform stops Cloudflare adding its analytics script, which /privacy says we don't have
    return new Response(request.method === 'HEAD' ? null : body, { status, headers: {
      'Content-Type': TYPES[type] || 'application/octet-stream', 'Cache-Control': age,
      'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
    } });
  },
};
