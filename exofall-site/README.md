# exofall.app

The public page for ExoFall, plus `/support` and `/privacy` for the App Store listing. Plain files in `public/`, packed into a Cloudflare Worker named `exofall` (`worker.js` serves them). It is separate from the arcade site.

- Pushing to `main` does not update it. Deploy from this folder with `npx wrangler deploy`.
- `drop.js` runs the 100 meter race. The gravity numbers are in `index.html` (`data-g`) and match the game.
- Screenshots come from the game itself. Keep Titan's drone mission out of the text and pictures: its ending is a surprise.
- When the app is live, put the App Store link in the closing section and the top of `index.html`.
- `/privacy` must match what the app does. Update it before shipping a change to saves, Game Center or purchases.
