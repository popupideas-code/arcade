# Telescope missions: test page

A page to try three parts before any of it goes into the game: save Hubble (seen from outside), real pictures, and the Webb mirror puzzle that leads to Enceladus. It lives in `tools/` so that the app build does not pick it up. Open `index.html` from any web server.

## Pictures
All are real, only cut and made smaller. Credits must stay on screen with the picture. ESA pictures are CC BY 4.0.

| File | Source id | Credit |
|---|---|---|
| h-pillars, pair-h | ESA/Hubble heic1501a | NASA, ESA/Hubble and the Hubble Heritage Team |
| h-wester | ESA/Hubble heic1509a | NASA, ESA, the Hubble Heritage Team (STScI/AURA), A. Nota (ESA/STScI), and the Westerlund 2 Science Team |
| h-sombrero | ESA/Hubble opo0328a | NASA/ESA and The Hubble Heritage Team (STScI/AURA) |
| w-cliffs | ESA/Webb weic2205a | NASA, ESA, CSA, and STScI |
| w-deep | ESA/Webb weic2209a | NASA, ESA, CSA, and STScI |
| pair-w | ESA/Webb weic2216b | NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI) |
| the squares in `enceladus.js` | ESA/Webb weic2314a, colours read square by square, box and labels left out | NASA, ESA, CSA, STScI, G. Villanueva (NASA’s Goddard Space Flight Center), A. Pagan (STScI) |
| c-rings | PIA17144 | NASA/JPL-Caltech/Space Science Institute |
| c-jets | PIA11688 | NASA/JPL/Space Science Institute |
| c-moon | PIA06254 (false colour) | NASA/JPL/Space Science Institute |

`pair-h` was turned and scaled to lie over `pair-w`: rotation 37.571 degrees, scale 0.63953, Hubble point (268, 95) on Webb point (295.526, 135.704) in frames 600 px high, then both cut at x 112, y 106, 230 by 298.

`c-jets` is turned upside down when it is shown, so that the edge with the jets meets the bottom edge of the moon in `c-moon`.

## 3D models
`hubble-model.js` and `webb-model.js` come from NASA's 3D Resources: "Hubble Space Telescope (A)" and "James Webb Space Telescope (B)". They were changed from GLB to a plain list of points so that no loader is needed. The part `bracket1-sm` of the Hubble model was left out. The soft capture ring at Hubble's back and the player's ship are drawn in `space.js`.

## Facts still to check at the source before the game uses them
- The age of the Westerlund 2 cluster. NASA gives 1 to 2 million years for its faint young stars.
- The Pillars’ distance and the weight of the Sombrero’s black hole.

## Point Webb: what is real and what is not
- Real, from STScI's JWST documentation: it turns with reaction wheels. It must look between 85 and 135 degrees away from the Sun, and may go all the way around. Sunlight on the shield makes the wheels spin faster, and small thrusters slow them down, which uses fuel. The fuel may last more than 20 years.
- Changed for the game: it turns and its wheels speed up in seconds instead of hours, the four places are not at their true positions in the sky, and the mirror's warming is a simple gauge that starts at 45 K.
- `turn.js` opens NASA's Webb model and adds wheels inside. From NASA papers (NTRS 20230009106 and 20230010809): six wheels, two of them spares, near the balance point of the box under the shield, on soft mounts. From STScI: eight small thrusters, the telescope goes into safe mode if one gets close to its limit, and slowing them takes a few hours. Chosen by us: one wheel for each direction, where each wheel and thruster sits, and how fast everything goes. In the real telescope the wheels share every turn. Common NASA facts, not checked again here: 18 mirror pieces, 6.5 metres, five layers about as thin as a hair, about minus 230 degrees Celsius on the cold side. From NASA: the flap at the back balances part of the push. Not from a source: "a few grains of rice" is our own estimate (sunlight at Earth's distance pushes with 4.5 to 9 millionths of a pascal, on about 150 square metres, which is about a thousandth of a newton).
