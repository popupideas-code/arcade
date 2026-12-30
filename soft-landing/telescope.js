/* The telescope missions (app only): the way in, the way out and the save. The missions themselves are a page of their own in scope/,
   shown in a frame on top of the game while the game's own picture stands still. That page finds HOST below as parent.SL_SCOPE.
   index.html loads this file before second.js and hands it the shared helpers as K (see "TL=" there).
   Saved in career.tel: hubble, webb, point, encs = stars out of 3, pics = pictures taken, pair = 1 once the slider was seen.
   Bridge.swift joins tel between devices, so a new field that is not a plain number needs a line there. */
window.SLScope = K => {
'use strict';
/* where the missions are listed: 'main' is the Station tab of the first career, 'second' is the second career's list */
const PLACE = 'second';
const {G} = K, tel = () => K.career().tel || {};
let box = null, H = null;
const at = p => p === PLACE;
/* in the first career they open after the first docking, because Hubble needs the same skill */
const open = () => at('second') || !!window.SL_OPEN || K.free() || !!(K.career().stars || {}).station;
const stars = () => ['hubble', 'webb', 'point'].reduce((n, k) => n + Math.min(3, tel()[k] || 0), 0);
const shots = () => (tel().pics || []).length + (tel().pair ? 1 : 0);
const NAME = 'Space telescopes', LINE = 'Save Hubble, focus Webb and take real pictures.';
function rowHTML() {
  if (!open()) return `<button class="up" style="flex:none;opacity:.6" data-act="scopelock"><span><b>${NAME}</b><small>Dock with the space station first</small></span><span class="px">Locked</span></button>`;
  return `<button class="up" style="flex:none;border-color:#ffd23d" data-act="scope"><span><b style="color:#ffd23d">${NAME}</b><small>${LINE}</small></span><span class="px">${stars()} of 9 ★</span></button>`;
}
/* the same, as a card in the second career */
const ICON = '<svg viewBox="0 0 64 64" width="54" height="54" fill="none" stroke="#ffd23d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 22 L42 14 L50 36 L28 44 Z M42 14 L48 12 L56 34 L50 36 M24 33 L14 37 L11 29 L21 25"/><path d="M8 50 L22 46 M44 24 L58 8 M34 42 L30 56"/></svg>';
const cardHTML = nx => `<button class="card" style="--c:#ffd23d" data-act="scope">${nx ? '<em>Next</em>' : ''}${ICON}<b>${NAME}</b><span>Hubble and Webb</span><span class="tag">${stars()} of 9 ★</span><span>${shots()} of 6 pictures</span></button>`;
const careerHTML = () => at('main') ? `<h3>Telescopes</h3><div class="stack"><div class="crow ${open() ? '' : 'off'}"><span><b style="color:#ffd23d">${NAME}</b><small>${open() ? shots() + ' of 6 pictures taken' : 'Dock with the space station first'}</small></span><span class="px">${stars()} of 9 ★</span></div></div>` : '';
/* where the picture of the spraying moon leads. Nothing here may mention the second career while the missions are in the first */
function next() {
  if (at('second')) return {title: 'Next: The Dark Ocean', text: 'You land beside those jets, go down a crack and look for what is keeping the water warm.', label: 'Go there', id: 'dark'};
  const w = K.world('enceladus'), n = K.need('enceladus');
  return K.open(w) ? {title: 'Next: Enceladus', text: 'Fly down between those cracks yourself. A lost probe is waiting there, and the jets push hard.', label: 'Go there', id: 'enceladus'}
    : {title: 'Next: Enceladus', text: `You can fly between those cracks yourself. That mission opens at ${n} stars.`};
}
/* the frame can't read the safe areas, so it gets the game's */
function edges() { try { const s = box.contentDocument.documentElement.style, a = K.SA(); for (const k of 'tblr') s.setProperty('--' + k, a[k] + 'px'); } catch (e) {} }
function start() {
  if (box || !open()) return;
  K.leave(); G.mode = 'scope'; K.screen(''); if (document.activeElement) document.activeElement.blur();
  H = window.SL_SCOPE = {
    level: {easy: 'easy', hard: 'hard'}[K.dif()] || 'normal', mute: K.cfg.sound !== 'on', data: JSON.parse(JSON.stringify(tel())), next: next(), edges,
    save(d) { const c = K.career(), t = c.tel = c.tel || {}; for (const k in d) t[k] = d[k]; K.save(); },
    buzz: K.buzz, leave: () => setTimeout(() => stop()), go: () => setTimeout(() => { const id = next().id; stop(); if (id) K.pick(id); })
  };
  box = document.createElement('iframe'); box.title = NAME; box.src = 'scope/index.html';
  box.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:50;background:#070912'; document.body.appendChild(box);
}
/* gives the memory back at once, because a phone allows only a few 3D pictures */
function stop() {
  if (!box) return; try { box.contentWindow.SL_END(); } catch (e) {}
  box.remove(); box = H = null; delete window.SL_SCOPE; window.focus(); G.tab = at('main') ? 'dock' : G.tab; K.select();
}
addEventListener('resize', () => { if (box) edges(); });
function act(a) { if (a === 'scope') start(); else if (a === 'scopelock') K.toast('Dock with the space station first'); else return false; return true; }
return {at, name: NAME, stars, cardHTML, rowHTML, careerHTML, act, start, stop, get on() { return !!box; }};
};
