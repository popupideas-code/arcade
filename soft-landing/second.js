/* The second career (app only): new places only, opened by the discovery at the end of the first one.
   It opens once the player has seen the ending, and nothing here may show before that: every way in goes through met().
   index.html loads this file first and hands it the shared helpers as K (see "SC=" there).
   Saved in career.c2: on = flying it now, said.race = the intro was shown. Stars are in career.stars like every other mission.
   Bridge.swift joins c2 between devices, so a new field here needs a line there. */
window.SLSecond = K => {
'use strict';
const {G} = K, car = () => K.career();
/* go: the world this mission starts. A mission without one is still being built */
const LIST = [
  {go:'dive', n:'Under the Ice', w:'Antarctica, Earth', s:'Test Minnow, your new submarine, under real sea ice.'},
  {tel:1},   // the space telescopes, when telescope.js puts them in this career
  {go:'dark', n:'The Dark Ocean', w:'Enceladus, moon of Saturn', s:'Land by a jet, go down a crack and explore the sea nobody has seen.'},
  {n:'Catch an Asteroid', w:'Near Earth', s:'Match its spin, stop it and bring it home.'},
  {n:'Mars Station', w:'Mars', s:'Dock supplies in orbit, then land and build.'}
];
/* Control's words. They are not recorded yet, so they are shown as text */
const INTRO = [
  'You remember the lake. So does everyone else, now.',
  'We played them the recording. For about a minute, nobody on Earth had anything to say.',
  'Then they all started building. There hasn’t been a race like this since the Moon.',
  'Everyone is asking the same thing. If something answered from one lake, what about all the other water out there?',
  'There’s an ocean under the ice of Enceladus. Nobody has ever been in it. I’d like us to be first.',
  'But our ship can’t swim. So before you go back to Saturn, you’re going to Antarctica. Bring a coat.'
];
const met = () => !!K.native && !!(car().finds || {}).t_lamp;          // the player has seen the ending
const told = () => !!car().c2 && !!(car().c2.said || {}).race;
const two = () => met() && told() && !!car().c2.on && !G.chal && !G.tutorial && !G.story;
function intro() {
  G.mode = 'signs';
  K.screen(`<div class="screen"><div class="row"><button class="btn small" data-act="back">Worlds</button></div><h2>The new space race</h2>
    <p class="sub">Control</p>${INTRO.map(s => `<p style="font-size:20px">${s}</p>`).join('')}
    <button class="btn primary big" data-act="twogo" style="flex:none">${told() ? 'Second career' : 'Start second career'}</button>
    <p class="sub">You keep your ship, budget and finds. Your first career stays as it is, and you can switch between them on the Worlds screen.</p></div>`);
}
const offer = () => '<button class="btn primary big" data-act="two" style="flex:none">There is more to find</button>';
function selHTML() {
  if (!met()) return '';
  if (!told()) return '<button class="up" style="flex:none;border-color:#5fd0ff" data-act="two"><span><b>The new space race</b><small>A second career is open</small></span><span class="px" style="color:#5fd0ff">New</span></button>';
  const on = !!car().c2.on;
  return `<div class="seg" style="flex:none"><button class="${on ? '' : 'on'}" data-act="twoset" data-v="0">First career</button><button class="${on ? 'on' : ''}" data-act="twoset" data-v="1">Second career</button></div>`;
}
/* stands in for the world list while the second career is on */
function listHTML() {
  return `<p class="sub">New places, in search of water and whatever lives in it.</p><div class="stack">${LIST.map(m => { if (m.tel) return K.scope && K.scope.at('second') ? K.scope.rowHTML() : ''; const w = m.go && K.world(m.go);
    return w ? `<button class="up" style="border-color:${w.color}" data-act="pick" data-id="${m.go}"><span><b style="color:${w.color}">${m.n}</b><small>${m.w}. ${m.s}</small></span><span class="px">${K.starStr((car().stars || {})[m.go] || 0)}</span></button>`
      : `<div class="crow off"><span><b>${m.n}</b><small>${m.w}. ${m.s}</small></span><span class="px">In the works</span></div>`; }).join('')}</div>
    <div class="row"><button class="btn grow" data-act="two">Read the intro again</button><button class="btn grow" data-act="hangar">Hangar</button></div>`;
}
const resHTML = (w, res) => w.id === 'tshore' && res.ok && met() && !told() ? offer() : '';
/* the end of the story leads here */
const storyHTML = () => met() && !told() ? offer() : '';
function act(a, d) {
  if (!met()) return; const c = car();
  if (a === 'two') intro();
  else if (a === 'twogo') { c.c2 = c.c2 || {}; c.c2.on = 1; c.c2.said = c.c2.said || {}; c.c2.said.race = 1; K.save(); K.chime(); K.select(); }
  else if (a === 'twoset' && c.c2) { c.c2.on = +d.v; K.save(); K.select(); }
}
return {met, two, storyHTML, resHTML, selHTML, listHTML, act, LIST};
};
