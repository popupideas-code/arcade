/* Short true facts mission control tells in quiet moments. Loaded before the game, used by factTick() in index.html.
   Each clip is voice/fa_<name>.mp3 and the text is its script, so record again after changing a line.
   Sources are in voices/facts-to-record.csv in the project files. Nothing here may hint at life on Titan: that is the ending. */
window.SL_FACTS={
 moon:{
  moon1:"The Moon drifts almost four centimeters farther away every year. About as fast as your fingernails grow.",
  moon2:"Apollo crews said Moon dust smelled like spent gunpowder. Nobody is quite sure why.",
  moon3:"Apollo astronauts left mirrors on the Moon. We still bounce lasers off them today."
 },
 mars:{
  mars1:"Sunsets on Mars are blue. The dust is just the right size to let blue light through.",
  mars2:"A Mars day is about forty minutes longer than yours. Imagine sleeping in a little, every single day.",
  mars3:"The first helicopter on Mars was built for five flights. It made seventy two.",
  mars4:"The tallest volcano we know of is on Mars. Olympus Mons is well over twice the height of Everest."
 },
 rover:{
  rover1:"A rover here once made oxygen out of Martian air. Enough to keep a small dog breathing for ten hours.",
  rover2:"Curiosity's wheels leave Morse code in the sand. It spells J P L, the lab that built it.",
  rover3:"Opportunity was built to last ninety days on Mars. It kept going for more than fourteen years.",
  rover4:"In 2018, one dust storm wrapped around all of Mars. It turned day into night for one of the rovers."
 },
 europa:{
  europa1:"Some of these cracks run for thousands of kilometers. Most are only a mile or so wide.",
  europa2:"A spacecraft called Europa Clipper is on its way here right now. It arrives in 2030.",
  europa3:"Europa goes around Jupiter every three and a half days, and always shows it the same face."
 },
 titan:{
  titan1:"The rain here is methane. It should fall in big, fat drops, about as slowly as snowflakes at home.",
  titan2:"A probe called Huygens landed on Titan in 2005. Nothing we built has ever landed farther from home.",
  titan3:"NASA is building a drone the size of a car to fly on Titan. It's called Dragonfly.",
  titan4:"There are dunes on Titan. They look a lot like piles of coffee grounds.",
  titan5:"The biggest sea on Titan is about the size of the Caspian. It's filled with liquid methane, not water."
 },
 mercury:{
  mercury1:"One day here, from noon to noon, takes two whole Mercury years.",
  mercury2:"This close to the Sun, and there is still ice here. It hides in craters that never see daylight.",
  mercury3:"Mercury is shrinking. As its core cools, the ground wrinkles up into cliffs.",
  mercury4:"From down there, the Sun looks more than three times as big as it does at home."
 },
 venus:{
  venus1:"Venus spins so slowly that one full turn takes longer than its year.",
  venus2:"Venera 13 was built to last half an hour down there. It lasted more than two hours.",
  venus3:"The air on the ground pushes as hard as the sea does nine hundred meters down.",
  venus4:"It rains acid on Venus, but the ground stays dry. The heat boils the rain away on its way down.",
  venus5:"Venus turns backward. If you could see the Sun from there, it would rise in the west."
 },
 earth:{
  earth1:"The heat of coming home isn't mostly friction. You are squeezing the air in front of you faster than it can get away.",
  earth2:"One Falcon 9 booster has already flown more than thirty times. Rockets used to be thrown away after one.",
  earth3:"Space starts about a hundred kilometers up. If you could drive there, it would take about an hour."
 },
 phobos:{
  phobos1:"Phobos goes around Mars three times a day. From the ground, it rises in the west.",
  phobos2:"Gravity is so weak here that a good, hard throw would send a ball off into space for good."
 },
 vesta:{
  vesta1:"One huge crater on Vesta has a mountain in the middle, more than twice as tall as Everest.",
  vesta2:"Vesta has a metal core, like Earth does. It started growing into a planet, and never finished.",
  vesta3:"On a very dark night, you can sometimes see Vesta from home without a telescope."
 },
 ceres:{
  ceres1:"When Ceres was found in 1801, people called it a planet. It kept that title for about fifty years.",
  ceres2:"There's one lonely mountain on Ceres. It looks like a volcano that erupted salty mud, not lava.",
  ceres3:"A whole day on Ceres lasts only nine hours."
 },
 belt:{
  belt1:"The asteroid belt is mostly empty. The rocks are about a million kilometers apart, on average.",
  belt2:"One spacecraft, called Dawn, orbited both Vesta and Ceres. It ran out of fuel, and still circles Ceres today."
 },
 bennu:{
  bennu1:"A real spacecraft touched Bennu in 2020. It would have kept sinking if it hadn't fired its thrusters.",
  bennu2:"The real mission brought home about a hundred and twenty grams of Bennu. Twice what it was sent for.",
  bennu3:"Sunlight is making Bennu spin faster. Its day gets about one second shorter every hundred years.",
  bennu4:"A third grader named this asteroid, and beat more than eight thousand other entries to do it."
 },
 station:{
  station1:"To catch something ahead of you in orbit, you slow down first. You drop lower, and lower orbits are faster.",
  station2:"Gravity up here is almost as strong as at home. You float because you are falling, and so is everything else.",
  station3:"Somebody has been living up here every single day since November of 2000.",
  station4:"The station recycles about ninety eight percent of its water. Yes, that includes what you think it includes.",
  station5:"Fire makes little round balls up here. Hot air doesn't rise, so a flame has no reason to point up."
 },
 eva:{
  eva1:"On the first spacewalk, Alexei Leonov's suit puffed up so stiff that he had to let air out to get back in.",
  eva2:"Your suit holds only a third of the air pressure you're used to. Any more, and it gets too stiff to work in.",
  eva3:"In 2008, a tool bag floated away on a spacewalk. People spotted it from their backyards.",
  eva4:"Two clean pieces of bare metal can weld themselves together out here. No heat needed.",
  eva5:"In 1984, Bruce McCandless flew a jetpack almost a hundred meters from his ship, with no tether at all."
 },
 space:{
  space1:"Voyager 1 left home in 1977. It's so far out now that its radio signal takes a whole day to reach us.",
  space2:"Sunlight takes about eight minutes to reach Earth. You always see the Sun as it was, never as it is."
 },
 hadley:{
  hadley1:"Apollo 15 landed beside this canyon in 1971, and brought along the first car ever driven on the Moon.",
  hadley2:"Right here, an astronaut dropped a hammer and a feather. With no air, they hit the ground together.",
  hadley3:"Flowing lava carved this canyon, billions of years ago. No river ever ran here.",
  hadley4:"The Apollo 15 crew picked up a white rock near here that is about four billion years old."
 },
 enceladus:{
  enceladus1:"The ice blasting out of these cracks feeds a whole ring around Saturn.",
  enceladus2:"Enceladus is only five hundred kilometers across. Nothing else we know of reflects sunlight this well.",
  enceladus3:"A spacecraft called Cassini flew right through these plumes, and tasted salt.",
  enceladus4:"Four long cracks do all the spraying. Scientists call them the tiger stripes."
 }
};
