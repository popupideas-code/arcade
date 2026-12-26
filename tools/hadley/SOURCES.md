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

## Moon Rover Repair

`img/hadley-drive.bin` holds the plain north of the ship: heights every 2 m from `NAC_DTM_APOLLO15`, and 1,475 craters found in the orbiter photo M111578606 by `7_drive.py`. The game carves the craters in when the mission starts. Made up: ground detail under 2 m, the stones, and the smallest hollows.

Inputs for `7_drive.py`: `dtm.npy` (rows 6284 to 7308 of the height map), `ortoN.npy` (the photo from 200 m west and 640 m north of the ship) and `zero.npy` (the height the game calls 0).

| Note or card | Checked against |
| --- | --- |
| Rover: 210 kg, woven steel wheels, gyro and wheel counting, farthest 7.6 km from the lander | nssdc.gsfc.nasa.gov/planetary/lunar/apollo_lrv.html |
| Titanium treads, rubber tires heavier, folded up | Smithsonian, lunar rover wheel A19750830000, and NASA's roving vehicle guide |
| Walk-back rule | NASA SP-4204, chapter 23, and SP-350 |
| 18 km/h downhill | Guinness World Records, lunar speed record, 13 December 1972 |
| Fender made of four maps, tape and clamps | nasa.gov, "Duct Tape Saves the Day", and airandspace.si.edu, "Duct Tape Auto Repair on the Moon" |
| Moonquakes over ten minutes | NASA, "Moonquakes", 2006 (phys.org/news/2006-03-moonquakes) |
| Two landers tipped over in 2024 | Japan's SLIM in January and Odysseus in February |
| Dust had to be brushed off cameras, batteries and radiators at every stop | NASA reports on Apollo dust problems (ntrs.nasa.gov) |
| Apollo 15 stood tilted by about 11 degrees | nasa.gov, "50 Years Ago, Apollo 15 on the Moon at Hadley-Apennine": 6.9 degrees back and 8.6 left, 11 together |
| Antenna pointed at Earth by hand through a sight | Apollo Lunar Surface Journal, Apollo 15 mission summary |
| Lift-off filmed by the rover's camera, steered from Houston | airandspace.si.edu, "Apollo 17 Liftoff from Moon" |

The rover model follows the real one's size: 3.1 m long, 2.3 m between the axles, wheels 82 cm across. In the game it is a little quicker to turn, and its springs are softer.

## Stars, the Milky Way and the night trip

`8_sky.py` makes `hadley-stars.bin` and `hadley-galaxy.webp` from two files that are not in the repo:

- `milkyway_2020_4k.exr` from NASA's Deep Star Maps 2020 (svs.gsfc.nasa.gov/4851, credit: NASA/Goddard Space Flight Center Scientific Visualization Studio, with Gaia data from ESA/Gaia/DPAC).
- `hip.xml`: every star down to magnitude 7.4 in the Hipparcos catalogue (ESA, 1997), asked for from NASA HEASARC's table service with `SELECT hip_number,ra,dec,vmag,bv_color FROM hipparcos WHERE vmag<7.4`.

The sky is turned for the real spot, 26.09 degrees north and 3.63 east, taking the Moon's axis as square to the ecliptic (it is off by 1.5 degrees). `z` in `SUNS` (climb.js) is the ecliptic longitude overhead. It fits a real date for each position of the Sun.

The night trip is set at the total solar eclipse of 2 August 2027, close to its greatest point near Luxor at about 10:05 UT. From the Moon, Earth is full then, and the Moon's shadow lies on Egypt. Earth's turn and tilt are worked out for that moment.

| Shown or said | Checked against |
| --- | --- |
| Apollo astronauts saw the brighter stars from inside a shadow | onebigmonkey.com/apollo/stars/staquotes.html and universemagazine.com, "Why are the stars not visible in space photos" |
| Full Earth lights the ground about 40 times brighter than a full Moon does ours | en.wikipedia.org/wiki/Earthlight (43 times) and Forbes, "How Bright Is The Earth As Seen From The Moon?" |
| Total eclipse over Egypt on 2 August 2027 | timeanddate.com and en.wikipedia.org/wiki/Solar_eclipse_of_August_2,_2027 |
| About 26,000 light-years to the center of the galaxy | nasa.gov, "Scientists Take Viewers to the Center of the Milky Way" |

Changed for looks: the Milky Way is brighter and more colourful than an eye would see it, above all with a full Earth in the sky. Earth is drawn one and a half times too wide. Eyes get used to the dark in seconds here, not minutes. Planets are left out.
