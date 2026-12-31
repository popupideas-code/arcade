# exofall.app

The public page for ExoFall, plus the free browser trial (`/play`) and `/support`, `/privacy` and `/testflight` for the App Store and TestFlight. Plain files in `public/`, packed into a Cloudflare Worker named `exofall` (`worker.js` serves them). It is separate from the arcade site.

- Pushing to `main` does not update it. Deploy from this folder with `npx wrangler deploy`.
- `fly.js` runs the 100 meter fall, the tilting cards and the patch wall. The gravity numbers are in `index.html` (`data-g`) and match the game.
- `bennu.js` draws the asteroid with `three.min.js`. Its shape (`img/bennu.bin`), rock and landing sites come from the game.
- `img/patches.webp` and `img/patches-gold.webp` hold the 25 mission patches in a 5 by 5 grid. The game's Titan lake patch is left out on purpose.
- Screenshots come from the game itself. Keep Titan's drone mission out of the text and pictures: its ending is a surprise.
- On launch day, change the "Coming soon to iPhone and iPad" button at the top of `index.html`, the closing section, the first question and the same words on the `/play` pages to the App Store link. `trial/trial.js` says it too.
- Page data for search engines is in each page's `application/ld+json`. Don't add ratings there until the App Store has real ones. After changing pages, update `sitemap.xml` and tell Bing and others: POST the URLs to `https://api.indexnow.org/indexnow` with the key in `public/<key>.txt`.

## The browser trial

Moon, Mars Rover and Space Station from the real game, which are also free in the app, plus Fly Around, which is not. The files (about 20 MB) are too big for the Worker, so they live in the KV namespace `exofall-play`, and `worker.js` serves them under `/play/game/`.

1. `node trial/build.mjs <game checkout>/soft-landing <version> --upload` builds `trial/out/` and uploads it. Use a new version name every time, such as `19` or `19b`, because browsers keep old files for a year.
2. Set `GAME` in `wrangler.jsonc` to that version and deploy.

`trial/trial.js` limits the game to those missions and adds the way back to the site. `/play/game/?m=rover` opens one mission directly.

- `/privacy` must match what the app does. Update it before shipping a change to saves, Game Center or purchases.

## Clips, music, voices and trailer

`show.js` plays them: silent clips over pictures marked `data-clip`, and sound once the visitor presses the sound button. They were recorded from build 18 and live in the same KV namespace under `media/1/`, served at `/media/1/`. To replace them, run `node trial/media.mjs <folder> 2` and change the number in `show.js` and `index.html`. The voices come from the game. Don't use the story clips `s_rule`, `s_home` or `s_last`: they give the ending away.
