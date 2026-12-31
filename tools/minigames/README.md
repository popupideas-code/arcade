# Minigames on their own
A page to play the game's three minigames without a mission: drilling, packing the case and reconnecting pipes. The games themselves are in `soft-landing/mini.js`; `shell.js` here has only the menu, results and loop. No build step: serve the repository's root folder and open `/tools/minigames/`.

Numbers to tune are at the top of each game in `mini.js`: `MATS`, `DW` and `DEASE` for the drill, `SMP` and `PLV` for packing, `LLV` for the pipes. How a mission opens one is in `soft-landing/index.html`: `boreOpen` (asteroids), `rvCore` (Mars), `packOffer`, `clPipes` (Coolant Leak) and the `line` job in `drive.js` (Moon Rover Repair).
