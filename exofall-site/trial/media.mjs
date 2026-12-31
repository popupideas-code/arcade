// Uploads the site's clips, music and voices to the PLAY KV namespace, under media/<version>/.
//   node trial/media.mjs <folder> <version>
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const [dir, version] = process.argv.slice(2), here = path.dirname(fileURLToPath(import.meta.url));
if (!dir || !/^\w+$/.test(version || '')) throw new Error('usage: media.mjs <folder> <version>');
const ns = fs.readFileSync(path.join(here, '../wrangler.jsonc'), 'utf8').match(/"binding": "PLAY", "id": "(\w+)"/)[1];
const api = `https://api.cloudflare.com/client/v4/accounts/142d39e53905cc60f232bd069db60329/storage/kv/namespaces/${ns}/bulk`;
const files = fs.readdirSync(dir, { recursive: true }).filter(f => fs.statSync(path.join(dir, f)).isFile());
for (const f of files) {
  const r = await fetch(api, { method: 'PUT', headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify([{ key: `media/${version}/${f}`, value: fs.readFileSync(path.join(dir, f)).toString('base64'), base64: true }]) });
  const j = await r.json(); if (!j.success) throw new Error(f + JSON.stringify(j.errors));
}
console.log(files.length, 'files uploaded as', `media/${version}`);
