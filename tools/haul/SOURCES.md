# Catch an Asteroid: what is real and what is made up

Used by `soft-landing/haul.js`, a mission of the second career. The ship, the rocks and the bag are all drawn from code. Earth, the Moon and the stars reuse pictures already in `soft-landing/img`.

**Real**
- Capture bags that close with drawstrings are being developed by TransAstra, with some NASA funding. A 1-meter one inflated on the space station in October 2025 (https://issnationallab.org/?p=50324). Nobody has caught an asteroid with one.
- NASA studied catching a whole small asteroid in a container as one option of its Asteroid Redirect Mission, canceled in 2017 (https://en.wikipedia.org/wiki/Asteroid_Redirect_Mission).
- Matching the spin before contact, and having to stop ship and rock together afterwards.
- Round solar wings that unfold like a fan, as on NASA's Lucy spacecraft.
- The stars and the Milky Way are in their true places.

**Made up or simplified**
- Pelican, the three rocks and their spins. Weights are worked out from a width of about 9 meters and usual densities, then rounded.
- A pilot at the controls, the speeds, and how fast the spin can be stopped. A real catch would be slower and mostly automatic.
- The bag behaves like one twisted spring.
- Where the rock is: Earth is drawn near the spin axis so that it circles the rock once the spin is matched.

`page.py` makes the private test page.

## Second version: debris, gas jets, sound

- **Debris around a rock: real in kind, far too dense.** NASA's OSIRIS-REx saw Bennu throw off small pieces in 2019, and some circled it for days. They were mostly centimetres across and far apart. Boulders you must dodge are made up for the game.
- **Gas jets: borrowed from comets.** Sunlight on ice drives jets that change a comet's spin, and a few asteroids with ice do this too. A dry stone or rubble rock would not.
- **Wobble: real.** Small asteroids can tumble instead of turning around one line.
- **Sound: what the crew would hear inside.** Space carries no sound. Fans, the hull shaking when thrusters burn, pebbles on metal and breathing would all be heard in the cabin.
- **Race the clock: made up.** A rock this small would burn up or do little harm on Earth, but it would wreck a space station.

## The comet piece

- **Harpoons: real.** ESA's lander Philae carried two to hold on to comet 67P in 2014, but they did not fire. The RemoveDEBRIS satellite harpooned a test target in orbit in 2019. NASA's Goddard center tested a harpoon for taking comet samples on the ground. Reeling a ship in on one is made up.
- **Tail away from the sun, jets where sunlight heats the ice: real.** Jets do change a comet's spin. Real tails are far too thin to see around you, and the glow here is much brighter.
- **Breaking comets: real.** Comet Shoemaker-Levy 9 broke into a string of pieces that hit Jupiter in 1994. The row of blue lights far behind the ice is a nod to it.
- **Water:** the piece is about 9 m wide and is set at 130 tons, about half of it water ice, so 65,000 liters. A crew member on a space station uses about a gallon (3.8 liters) a day. The ice would really last far longer in sunlight than a few minutes.

## The comet piece, second version: circle, harpoon, haul clear

- **The piece is already loose.** A piece in the tail has broken off, so "pulling it free" means hauling it out of the ice cloud, away from the main comet.
- **Circling to match a spin from the side: real physics.** A 9 m piece has almost no gravity, so nothing holds the ship in a circle. It has to keep pushing inward, more for a faster spin or a wider circle. Lining up with the spin axis needs only a roll, which is why the bag goes on from there.
- **Hit the center of mass: real physics.** A pull through it moves the piece; a pull beside it also turns it. That a bad hit breaks a slab off is plausible, since comet ice is weak and crumbly, but the limits are tuned for play.
- **A cable only pulls: real.** Once the piece moves toward the ship it keeps coming, and the ship has to get out of its way.
- **Jets follow the sun: real in kind.** Rosetta saw jets on 67P start and stop with daylight. Here they switch within seconds because the piece turns in under a minute.
- **Made up:** the main comet is about 240 m wide and very close (67P is about 4 km long), the thrusters are far stronger than a real ship's, the cable swings the ship around by itself before the haul, and the haul is 95 m instead of many kilometers.

## The comet piece, third version: scan, cable, cues in play

- **Scanning with radar: real in kind.** The CONSERT radar on Rosetta and Philae sent radio waves through comet 67P to study its inside. A scan that maps solid ice in three seconds and shows the center of mass is made up. So is "burning blurs the scan", though a shaking antenna does hurt a real image.
- **The slack cable: real.** With almost no gravity it does not hang down. It drifts and curls.
- **The tight cable: real.** It is straight, and it vibrates. The change of color is a sign for the player, not something a real cable does.
- **Strands break one by one:** real cables do fray before they part. The load at which they do is tuned for play.
- **The jerk when the slack runs out: real.** A tether that goes tight suddenly is pulled much harder than by the engines alone. The heavier piece answers slowly, and it turns if the harpoon is off center.
- **Cloud streaming past in the haul:** it moves as fast as the piece does, apart from the fine grains, which are drawn 1.6 times as fast.
