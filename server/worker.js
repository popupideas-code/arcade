// Arcade leaderboards. Cloudflare serves the games as static files; only /api/* reaches this code.
// Scores live in the D1 database "arcade-scores" (table in server/schema.sql).
import '../whittle/rules.js';

const TOP = 20, MAX_PER_DAY = 5000;
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const fail = (error, status = 400) => json({ error }, status);

// Players are in different time zones, so "today" can be a day either side of UTC.
function openDay(day) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day || '')) return false;
  const t = Date.parse(day + 'T00:00:00Z'), now = Math.floor(Date.now() / 864e5) * 864e5;
  return Math.abs(t - now) <= 864e5;
}

const BLOCKED = ['fuck', 'shit', 'cunt', 'nigg', 'fag', 'bitch', 'whore', 'slut', 'penis', 'pussy', 'vagina', 'nazi', 'hitler', 'porn', 'asshole', 'retard', 'dildo'];
const BLOCKED_WORDS = ['dick', 'cock', 'rape', 'rapist', 'spic', 'kike', 'chink', 'cum', 'kkk', 'ass', 'anal']; // only as whole words, so Grape and Spicy are fine
function cleanName(raw) {
  const name = String(raw ?? '').trim().replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,11}$/u.test(name)) return { error: 'Use 2 to 12 letters or numbers.' };
  const plain = name.toLowerCase().replace(/[013457]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' })[c]);
  const flat = plain.replace(/[^\p{L}]/gu, ''), words = [flat, ...plain.split(/[^\p{L}]+/u)];
  if (BLOCKED.some(w => flat.includes(w)) || BLOCKED_WORDS.some(w => words.includes(w))) return { error: 'Please pick a different nickname.' };
  if (/\d{7,}/.test(name.replace(/\D/g, ''))) return { error: 'Leave phone numbers out of your nickname.' };
  return { name };
}

const row = (r, rank, me) => ({ rank, name: r.name, score: r.score, stage: r.stage, cleared: !!r.cleared, hard: !!r.hard, me });
async function board(db, day, player) {
  const { results } = await db.prepare(
    'SELECT player, name, score, stage, cleared, hard FROM scores WHERE game = ?1 AND day = ?2 ORDER BY score DESC, created LIMIT ?3'
  ).bind('whittle', day, TOP).all();
  // Player ids are private to each device, so they never leave the server.
  const rows = results.map((r, i) => row(r, i + 1, !!player && r.player === player));
  let me = rows.find(r => r.me) || null;
  if (!me && player) {
    const r = await db.prepare('SELECT * FROM scores WHERE game = ?1 AND day = ?2 AND player = ?3').bind('whittle', day, player).first();
    if (r) {
      const n = await db.prepare('SELECT COUNT(*) n FROM scores WHERE game = ?1 AND day = ?2 AND (score > ?3 OR (score = ?3 AND created < ?4))').bind('whittle', day, r.score, r.created).first('n');
      me = row(r, n + 1, true);
    }
  }
  return { rows, me };
}

async function whittle(request, env) {
  const isPlayer = p => /^[0-9a-f]{32}$/.test(p || '');
  if (request.method === 'GET') {
    const day = new URL(request.url).searchParams.get('day'), player = request.headers.get('x-player');
    if (!openDay(day)) return fail('That day is closed.');
    return json(await board(env.SCORES, day, isPlayer(player) ? player : ''));
  }
  if (request.method !== 'POST') return fail('Not allowed.', 405);
  const text = await request.text();
  let b;
  try { b = text.length < 2000 && JSON.parse(text); } catch {}
  if (!b || !isPlayer(b.player)) return fail("That score didn't come through properly.");
  if (!openDay(b.day)) return fail('That day is closed.');
  const { name, error } = cleanName(b.name);
  if (error) return fail(error);
  // Money is recomputed from the moves, so a made-up amount can't be posted.
  const result = WHITTLE.replay(b.hist, !!b.hard);
  if (!result) return fail("That run doesn't add up, so it wasn't posted.");
  const count = await env.SCORES.prepare('SELECT COUNT(*) n FROM scores WHERE game = ?1 AND day = ?2').bind('whittle', b.day).first('n');
  if (count >= MAX_PER_DAY) return fail("Today's board is full.", 429);
  // One score per player per day: the first one stands.
  await env.SCORES.prepare(
    'INSERT INTO scores (game, day, player, name, score, stage, cleared, hard, created) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9) ON CONFLICT DO NOTHING'
  ).bind('whittle', b.day, b.player, name, result.money, result.stage, +result.cleared, +!!b.hard, Date.now()).run();
  return json(await board(env.SCORES, b.day, b.player));
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/scores/whittle') {
      try { return await whittle(request, env); }
      catch (e) { console.error(e); return fail('The leaderboard is having trouble. Try again soon.', 500); }
    }
    if (pathname.startsWith('/api/')) return fail('Not found.', 404);
    return env.ASSETS.fetch(request);
  },
};
