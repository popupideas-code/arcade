/* The full game (app only): which missions are free, the purchase screen and the buttons that lead to it.
   The app does the buying (ios/SoftLander/Store.swift). It hands the page SLNative.shop {state, buy, restore} and calls SL_SHOPSET(state)
   whenever something changes. state: owned, price (as the App Store writes it, or null), busy ('', 'buy', 'restore'),
   note ('', 'pending', 'failed', 'offline', 'none'), test (a TestFlight build, where nobody is charged).
   index.html loads this file and hands it the shared helpers as K (see "SHOP=" there). The website has no SLNative.shop, so nothing is locked there.
   Nothing here may hint at the ending of the story. */
window.SLShop = K => {
'use strict';
const FREE = ['moon', 'rover', 'station'], S = {owned: false, price: null, busy: '', note: '', test: false, ...K.shop.state};
let want = null;   // the button that led here: it is pressed again after the purchase
const locked = () => !S.owned && !window.SL_OPEN;
const paid = id => locked() && !FREE.includes(id);
const shut = {daily: 1, dailygo: 1, scope: 1};
const stops = (a, d) => locked() && (!!shut[a] || (a === 'pick' || a === 'locked') && paid(d.id) || a === 'launch' && paid(K.world()));
const count = () => K.count();
const here = () => !!K.ui.querySelector('.shop');
/* a: the action that was stopped, or nothing when the player asked for this screen */
function open(a, d) {
  if (here()) return;
  const from = K.ui.querySelector('.screen.title') ? 'title' : K.G.story ? 'story' : 'select';
  want = {from, a, d: {...d}, story: K.G.story}; S.note = '';
  K.leave(); K.G.mode = 'career'; draw(); K.shop.load();
}
const NOTE = {
  pending: 'Waiting for approval. The game opens by itself once the purchase is approved.',
  failed: 'The purchase didn’t go through. Please try again. If you already paid, tap Restore purchase.',
  offline: 'The App Store can’t be reached. Check your connection and try again.',
  none: 'No earlier purchase was found for this Apple Account.'
};
function draw() {
  const row = (n, s) => `<div class="crow"><span><b>${n}</b><small>${s}</small></span></div>`, y = here() ? K.ui.querySelector('.screen').scrollTop : 0;
  K.show(`<div class="screen shop"><div class="shoppic"></div><div class="row"><button class="btn small" data-act="shopno">Not now</button></div>
    <div class="shopgap"></div><h2>The full game</h2><p class="sub">One purchase, yours for good. No ads, and no money or fuel for sale.</p>
    <button class="btn primary big" data-act="shopbuy" style="flex:none" ${S.busy || S.note === 'pending' ? 'disabled' : ''}>${S.busy === 'buy' ? 'Opening the App Store' : S.price ? 'Unlock for ' + S.price : 'Unlock the full game'}</button>
    ${S.note ? `<p class="${S.note === 'pending' ? 'gold' : 'bad'}" role="status">${NOTE[S.note]}</p>` : ''}${S.test ? '<p class="gold">You are testing ExoFall, so you will not be charged.</p>' : ''}
    <div class="stack">${row(`All ${count()} missions`, 'Worlds, spacewalks, asteroids, canyons and rescues. New ones open as you earn stars')}${row('The whole story', 'Fly it from your first day to the last contract')}${row('Daily challenge', 'A new one every day, with a leaderboard')}${row('A second career', 'It opens when you finish the story')}</div>
    <button class="btn" data-act="shoprestore" style="flex:none" ${S.busy ? 'disabled' : ''}>${S.busy === 'restore' ? 'Looking for your purchase' : 'Restore purchase'}</button></div>`);
  K.ui.querySelector('.screen').scrollTop = y;
}
function close() {
  const w = want || {from: 'select'}; want = null;
  if (w.from === 'title') K.title(); else if (w.from === 'story') K.chapters(); else K.select();
}
/* bought: open what the player wanted in the first place */
function done() {
  const w = want; K.chime(); K.toast('The full game is open');
  if (!w || !w.a) { close(); return; }
  want = null; if (w.story) K.G.story = 1;
  const id = w.a === 'launch' ? K.world() : w.d.id;
  if (id && !K.reached(id)) K.select();   // bought, but it still needs stars
  else K.act(w.a === 'launch' ? 'pick' : w.a, w.a === 'launch' ? {id} : w.d);
}
window.SL_SHOPSET = s => {
  const was = S.owned; Object.assign(S, s);
  if (here()) { if (S.owned) done(); else draw(); } else if (was !== S.owned) K.refresh();
};
function act(a) {
  if (a === 'shop') open(); else if (a === 'shopno') close();
  else if (a === 'shopbuy') K.shop.buy(); else if (a === 'shoprestore') K.shop.restore(); else return false;
  return true;
}
/* the way in from the Worlds screen, and after a free mission */
const rowHTML = () => locked() ? `<button class="up" data-act="shop" style="flex:none;border-color:var(--gold)"><span><b>Get the full game</b><small>All ${count()} missions and the whole story</small></span><span class="px gold">${S.price || 'See more'}</span></button>` : '';
const resHTML = (w, ok) => locked() && ok ? `<button class="btn" data-act="shop" style="border-color:var(--gold)">Get the full game${S.price ? ', ' + S.price : ''}</button>` : '';
const setHTML = () => locked() ? '<div class="row"><button class="btn grow" data-act="shop">Get the full game</button></div>' : S.owned ? '<p class="sub">You have the full game. Thank you.</p>' : '';
return {locked, paid, stops, open, act, rowHTML, resHTML, setHTML};
};
