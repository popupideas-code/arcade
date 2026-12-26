# Hadley Rille on foot: where the ground and the notes come from

`soft-landing/img/hadley.bin` and the `hadley-*`, `moon-*`, `moonrock*` and `a15-*` pictures are made here. The game only needs the finished files.

## Data

| What | Source | Terms |
| --- | --- | --- |
| Heights, 2 m a pixel | LROC NAC DTM `NAC_DTM_APOLLO15` (pds.lroc.im-ldi.com, volume LROLRC_2001) | NASA data |
| Photo of the ground, 0.5 m a pixel | The orthophoto from the same set, from frame M111578606 | NASA data |
| Far mountains | SLDEM2015, 512 pixels a degree (LOLA and Kaguya) | NASA data |
| Rocks `moon_rock_01` to `07`, soil `moon_02`, grit `moon_dusted_04`, rock face `cliff_side` | polyhaven.com | CC0, fine in a paid app, no credit needed |
| Photos: lander AS15-82-11057, Hadley Delta AS15-87-11748, gorge AS15-85-11425, rover AS15-88-11901, Genesis Rock S71-42955 | NASA | Name NASA as the source, never suggest NASA endorses the game, no logos or recognisable people |

The place is 26.0878 N, 3.5927 E, about 1.75 km from the Apollo 15 lander.

What is real: the shape of the gorge at 2 m, and the big boulders on the slope. What is made up: detail smaller than 2 m, the steep steps and the crack near the rim, and small stones.

## Sky and sunlight

Seen from here, Earth stands about 64 degrees up in the south and stays there. It is drawn one and a half times its true width so it reads on a phone. Its phase follows the Sun.

The Sun moves about half a degree an hour, so it does not visibly move during a trip. Each trip uses the next of three real Sun positions instead: late afternoon (21 degrees up in the west), late morning (48 degrees) and early morning (29 degrees up in the east). `6_light.py` works out the light for all three. Low Sun on the gorge walls comes from the 2 m heights, so fine grain in the orbiter photo keeps the light it was taken in.

## Rebuilding

Put the inputs in this folder and run the numbered scripts in order. Inputs: `sub.npy` (rows of the 2 m heights around the site), `h5.npy` (the 0.5 m photo), `sl.raw` (SLDEM2015 tile rows as float32) and `ph/` (Poly Haven models). They are too big for the repository. Needs numpy, scipy, Pillow and fast_simplification.

## Field notes

| Note | Checked against |
| --- | --- |
| Hammer and feather | nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html |
| Hadley Delta, 95 m up its lower slope | NASA's LRO page on the Apollo 15 traverse, 95 m on the second moonwalk |
| Gorge made by lava | Kaguya press release (flows about 3.2 billion years old). Open channel or roofed tube is still argued, so the note only says flowing lava |
| Layers, many over 10 m | NTRS 19720017211: the upper 60 m of the wall shows several layers, massive ones average at least 10 m |
| Seat belt rock | Apollo 15 Lunar Surface Journal, sample 15016 |
| Wear of about 1 mm in a million years | Published lunar rock erosion rates |
| Genesis Rock | Sample 15415, from Spur crater |
| Boulder tracks | LROC posts 80 and 509 |
| Why rocks roll | Bickel and others, Nature Communications, 2020 (pmc.ncbi.nlm.nih.gov/articles/PMC7280507): impacts are the primary driver. Heating and cooling: Bickel and others, JGR Planets, 2021. In the game rocks fall far more often than they really do |
| The flyer | Bell Aerosystems and North American Rockwell studies for NASA, January to July 1969: spaceflighthistory.blogspot.com/2015/07/rocket-belts-and-rocket-chairs-lunar.html. The game's flyer borrows the standing platform and handles from one and the four engines from the other, and flies itself |
| Laser mirrors | Apollo 15 left the largest array, still in use |
| Earth hangs in one place, turns daily, has phases | The Moon always keeps one face to Earth |
| Green glass and water | Saal and others, Nature, July 2008; glass dated 3.38 billion years |

## Samples

| Sample | Checked against |
| --- | --- |
| Rake first used on Apollo 15 | Smithsonian, airandspace.si.edu/collection-objects/rake-apollo (used on Apollo 15 to 17) |
| Core, 2.4 m | Lunar Sample Compendium, 15001 to 15006: 242 cm |
| Largest Apollo 15 rock, 9.6 kg, from the rim | Sample 15555, "Great Scott", station 9A |
| Black and white breccia, Imbrium | Samples 15445 and 15455: thought to be impact melt from the Imbrium basin |
| White crust rock | Sample 15415 and the magma ocean idea, which is why the note says "scientists think" |

The places are made up. The tools match the ones used on Apollo: tongs, scoop, rake, hammer and drive tube.
