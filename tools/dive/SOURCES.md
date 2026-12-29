# Under the Ice

Used by the ocean test (`soft-landing/dive.js`), the first mission of the second career. The coast, the cave and every height in it are made up. There are no pictures to bake: the ice, the sea floor and the animals are all drawn from code.

| What the game says | Source |
| --- | --- |
| Testing robots under Antarctic ice for ocean worlds | Icefin, https://antarcticsun.usap.gov/science/4396 and BRUIE, https://www.jpl.nasa.gov/robotics-at-jpl/bruie/ |
| Weddell seals chirp, whistle and trill, some of it too high for us to hear | https://sciencedaily.com/releases/2020/12/201221134144.htm |
| Emperor penguins may use bubbles from their feathers to go faster (a hypothesis, and worded as one) | https://orbit.dtu.dk/en/publications/drag-reduction-by-air-release-promotes-fast-ascent-in-jumping-emp/ |
| Bald notothens live under the sea ice and carry antifreeze proteins | https://en.wikipedia.org/wiki/Bald_notothen |
| Desmonema glaciale, bell about a meter wide | https://en.wikipedia.org/wiki/Desmonema_(cnidarian) |
| Comb jelly colors are scattered light | https://oceanexplorer.noaa.gov/multimedia/daily-image/media/20201015.html |
| Crystal krill live near the coast, farther south than Antarctic krill | https://en.wikipedia.org/wiki/Euphausia_crystallorophias |
| Sea spiders breathe through their legs and can be as big as a dinner plate | https://www.hawaii.edu/news/2017/07/10/giant-sea-spiders/ |
| Volcano sponges over two meters tall, no growth seen for 22 years | https://pmc.ncbi.nlm.nih.gov/articles/PMC3584113/ |
| Anemones hanging from the Ross Ice Shelf, found in 2010 | https://www.scientificamerican.com/article/sea-anemones-found-clinging-to-underside-of-antarctic-ice/ |
| Brinicles, and ice that forms on the sea floor | https://www.discoverwildlife.com/animal-facts/marine-animals/ice-brinicles |
| Algae in the bottom few centimeters of sea ice, food for krill in winter | https://www.antarctica.gov.au/news/2012/research-helps-scientists-understand-climate-change-risk-to-antarctic-food-webs/ |

Bigger or closer than life so they can be seen: the sea spiders, the comb jellies, the krill, the ice anemones (really under 2.5 cm) and how many animals live in one small place.

To play it alone, open a page that sets `window.SL_ONLY = ['dive']` before the game loads. That page also shows the frame rate.

## Sounds

All made live in code, no recordings. The sonar is one steady 2,600 Hz tone with a long smooth fade, like the 1 to 10 kHz sonar of ships (https://dosits.org/iw2r). The imaging sonar on a real robot this size works at 200 kHz and more, which nobody can hear. The seal call is a run of short falling chirps.

## The Dark Ocean (Enceladus)

Real:
- Jets of water vapor and ice grains leave long cracks at the south pole, and an ocean lies under the ice. The ice is thinnest there, only a few kilometers (Cadek and others, 2016, https://doi.org/10.1002/2016GL068634).
- The spray holds hydrogen, which points to hot water reacting with rock (Waite and others, 2017, https://doi.org/10.1126/science.aai8703), and tiny grains of silica that form in water of about 90 °C (Hsu and others, 2015, https://doi.org/10.1038/nature14262).
- Gravity is 0.113 m/s². Water open to a vacuum boils and freezes at the same time.
- The pale towers follow the Lost City vents in the Atlantic, which grow where water reacts with rock.

Made up: the thin side cracks near the landing site, side vents in the walls of the crack and their timing, a crack wide enough for a sub, a trip of minutes instead of days, the depth of the ice and the sea, the shape of the sea floor, water this clear, and the four notes. The mission text says so.

The sub is called Pike. Its shape is NASA's Titan submarine, a NIAC study by the COMPASS team at NASA Glenn: https://science.nasa.gov/3d-resources/niac-titan-sub/ . NASA's 3D models are generally free of copyright in the United States; the game must not use the NASA logo or suggest that NASA endorses it (https://www.nasa.gov/nasa-brand-center/images-and-media/). `sub.py` turns the two files into `soft-landing/sub.js`. The lamps, rails, side thrusters and colors are ours.

## The rich picture

With graphics on high, the sea scenes follow light rays through the real height map of the place: shadows from the lamps, round shadows of animals and loose ice, light spreading inside the ice, beams in the water and reflections on the hull. It is not hardware ray tracing. If the phone can't keep up, the game goes back to the plain picture by itself.
