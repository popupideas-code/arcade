# PopUpIdeas Arcade

One repo, one folder per game. Cloudflare serves it as a static site (a Worker named `arcade`).

- `index.html` is the arcade home page. `embed.html` is the same grid for Squarespace.
- `games.json` lists the games, in the order they appear (top of the file = first in the gallery). Both pages read it, so a new entry shows up everywhere on the next deploy.
- `squarespace-snippet.html` is the paste-in code for Squarespace (set it up once).

## Add a game
1. Make a folder (e.g. `warpath/`) with `index.html` and any assets (music, `thumb.png`).
2. `python3 tools/add_game.py warpath "Warpath" "One-line pitch"`
3. `git add -A && git commit -m "Add Warpath" && git push`

Cloudflare redeploys in about a minute.

## Cloudflare
Every push to `main` deploys. `wrangler.jsonc` holds the settings, and `.assetsignore` lists files that stay off the public site.

## Leaderboards
`server/worker.js` answers `/api/*`; everything else is a plain file. Scores are in the D1 database `arcade-scores` (`server/schema.sql`). Whittle's prices and payouts are in `whittle/rules.js`, shared by the game and the server.

Remove a score: Cloudflare dashboard, D1, `arcade-scores`, Console: `DELETE FROM scores WHERE game='whittle' AND day='2026-12-21' AND name='...'`
