// Serves the files in public/, which wrangler packs into the Worker (see wrangler.jsonc).
const TYPES = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8',
  txt: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8', svg: 'image/svg+xml',
  png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2',
};
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

// The name is built first so the bundler leaves this import to be looked up at run time.
const load = path => { const name = './public' + path; return import(name).then(m => m.default, () => null); };

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.hostname === 'www.exofall.app') { url.hostname = 'exofall.app'; return Response.redirect(url, 301); }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });

    let path = url.pathname;
    if (path === '/') path = '/index.html';
    else if (!/\.\w+$/.test(path)) path = `${path.replace(/\/$/, '')}.html`;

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
