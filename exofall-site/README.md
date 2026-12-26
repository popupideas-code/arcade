# exofall.app

The public page for ExoFall, plus `/support`, `/privacy` and `/testflight` for the App Store and TestFlight. Plain files in `public/`, packed into a Cloudflare Worker named `exofall` (`worker.js` serves them). It is separate from the arcade site.

- Pushing to `main` does not update it. Deploy from this folder with `npx wrangler deploy`.
- `fly.js` runs the 100 meter fall, the tilting cards and the patch wall. The gravity numbers are in `index.html` (`data-g`) and match the game.
- `bennu.js` draws the asteroid with `three.min.js`. Its shape (`img/bennu.bin`), rock and landing sites come from the game.
- `img/patches.webp` and `img/patches-gold.webp` hold the 25 mission patches in a 5 by 5 grid. The game's Titan lake patch is left out on purpose.
- Screenshots come from the game itself. Keep Titan's drone mission out of the text and pictures: its ending is a surprise.
- When the app is live, put the App Store link in the closing section and the top of `index.html`.
- `/privacy` must match what the app does. Update it before shipping a change to saves, Game Center or purchases.
