# The ridge near the Moon's south pole

Used by the Moon base speed test (`soft-landing/base.js`), which only appears in pages that list `mbase` in `SL_ONLY`.

| What | Source | Terms |
| --- | --- | --- |
| Heights every 5 m | NASA Goddard, LOLA south pole site 1, `Site01_final_adj_5mpp_surf.tif`, https://pgda.gsfc.nasa.gov/data/LOLA_5mpp/Site01/ | NASA data, name NASA as the source, no hint of endorsement |

`1_bake.py` reads that file (41 MB, not in the repository) and writes `pole.bin`, `pole-photo.webp` and `pole-far.webp` into `soft-landing/img`. It needs numpy, scipy and Pillow and takes under a minute.

## Where things are

The landing pad is at pixel 1564, 1611 of NASA's map and is 0, 0 in the game. The base is at pixel 1510, 1680, about 89.4 degrees south. Up on the map is toward Earth, which is -z in the game.

## What is real and what is made up

- Real: the shape of the ground at 5 m and larger, the hills out to 7.6 km, and which ground they leave in shadow.
- Chosen: the Sun stands 1.5 degrees up, 112 degrees clockwise from the direction of Earth. The base, the pad and the route are ours.
- Made up: craters and roughness smaller than 5 m, and every stone. Hills more than 7.6 km away are missing, so the horizon is lower than it really is in some directions.
- Brightened: flat ground gets more light than it would in a photo with one exposure (`l` in `SUNS`, climb.js), so you can see where you drive.
