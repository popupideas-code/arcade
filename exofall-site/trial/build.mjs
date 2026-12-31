// Builds the free browser trial from the game's source and, with --upload, puts it in the PLAY KV namespace.
//   node trial/build.mjs <game checkout>/soft-landing <version> [--upload]
// Files go to trial/out/. The Worker serves them under /play/game/ (see worker.js).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const [src, version, flag] = process.argv.slice(2), here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'out');
if (!src || !/^[\w.-]+$/.test(version || '')) throw new Error('usage: build.mjs <soft-landing folder> <version> [--upload]');
const ACCOUNT = '142d39e53905cc60f232bd069db60329', NAMESPACE = fs.readFileSync(path.join(here, '../wrangler.jsonc'), 'utf8').match(/"binding": "PLAY", "id": "(\w+)"/)?.[1];

const SCRIPTS = ['facts', 'stones', 'laser', 'mini', 'samples'];                    // the rest is only for missions the trial leaves out
const IMG = /^(earth|clouds|earth-night|emu\.|orion|tarantula|moon-|moonrock|mars-|rover\.|iss\.|milkyway)/;
const MUSIC = ['title', 'land', 'rover', 'dock', 'walk'];                             // walk plays while you look around the station
const NOVOICE = /^(tt|s|bn|cl|pb|ev)_|^jet_(?!go)|^st_(Alpha|Bravo|Charlie|Delta)|^start_(?!moon)|^fa_(?!moon|rover|station|space)|^rsc/;

fs.rmSync(out, { recursive: true, force: true });
const put = (name, data) => { const f = path.join(out, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
const copy = (dir, keep) => { for (const f of fs.readdirSync(path.join(src, dir))) if (keep(f)) put(`${dir}/${f}`, fs.readFileSync(path.join(src, dir, f))); };
copy('img', f => IMG.test(f)); copy('lib', f => !f.endsWith('.md')); copy('brand', () => true);
copy('music', f => MUSIC.includes(f.replace('.mp3', ''))); copy('voice', f => !NOVOICE.test(f));
for (const s of SCRIPTS) put(`${s}.js`, fs.readFileSync(path.join(src, `${s}.js`)));
put('trial.js', fs.readFileSync(path.join(here, 'trial.js')));

let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const swap = (from, to) => { if (!html.includes(from) && !(from instanceof RegExp && from.test(html))) throw new Error(`not found in the game: ${from}`); html = html.replace(from, () => to); };
html = html.replace(/<script src="(\w+)\.js"><\/script>\n?/g, (m, n) => SCRIPTS.includes(n) ? m : '');
swap('<title>Soft Landing</title>', `<title>Play ExoFall in your browser</title>
<base href="/play/game/${version}/">
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.png">
<script src="trial.js"></script>`);
swap("<p class=\"sub\">Test build with '+list.length+' missions.</p>", '');
put('index.html', html);

const files = fs.readdirSync(out, { recursive: true }).filter(f => fs.statSync(path.join(out, f)).isFile());
console.log(files.length, 'files,', (files.reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0) / 1e6).toFixed(1), 'MB');

if (flag === '--upload') {
  const api = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/storage/kv/namespaces/${NAMESPACE}/bulk`;
  const send = async list => {
    const r = await fetch(api, { method: 'PUT', headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(list) });
    const j = await r.json(); if (!j.success) throw new Error(JSON.stringify(j.errors));
  };
  let batch = [], size = 0;
  for (const f of files.sort((a, b) => (a === 'index.html') - (b === 'index.html'))) {     // the page goes last, once its files are there
    const value = fs.readFileSync(path.join(out, f)).toString('base64');
    if (size + value.length > 8e6) { await send(batch); batch = []; size = 0; }
    batch.push({ key: `${version}/${f}`, value, base64: true }); size += value.length;
  }
  await send(batch); console.log('uploaded as', version);
}
