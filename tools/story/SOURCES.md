# The Moon globe in the story intro

Used by `soft-landing/story.js`.

| What | Source | Terms |
| --- | --- | --- |
| Color and relief | NASA's Scientific Visualization Studio, CGI Moon Kit, https://svs.gsfc.nasa.gov/4720 (`lroc_color_poles_4k` and `ldem_16_uint`, taken as 4096 px JPEG), from Lunar Reconnaissance Orbiter data | NASA data, name NASA as the source, no hint of endorsement |

`1_globe.py` makes `moon-globe.webp` and `moon-height.webp`. The relief is much stronger than on the real Moon, so craters show from far away. In the intro, Earth stands far larger and closer to the Moon than it really is.

The pictures in `soft-landing/img/st-*.webp` are taken from the game itself. `pictures.js` takes them (it needs Playwright; `rig.js` serves and drives the game) and `2_finish.py` crops them. Dust in `st-storm` is added by that script.

The crater in "I called for help out here once" is made up in `story.js`. Its sky is the one of the Moon missions on foot (`sky.js`, see `tools/hadley/SOURCES.md`): Hipparcos stars and NASA's Milky Way map, brighter than the eye would see. Earth is about twice its real size and stands lower than it would beside that part of the sky.
