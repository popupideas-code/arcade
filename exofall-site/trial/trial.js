// Turns the game into the free browser trial: three missions and the fly-around, and a way back to exofall.app.
// Loaded before the game. build.mjs adds it.
(() => {
  window.SL_ONLY = ['moon', 'rover', 'station', 'jet'];
  window.SL_BRAND = { name: 'ExoFall', logo: 'brand/logo.webp' };
  window.SL_OPEN = true;

  const more = (where, note = true) => {
    const a = document.createElement('a');
    a.className = 'btn trialmore'; a.href = '/#missions'; a.textContent = 'See the full game';
    a.style.cssText = 'text-align:center;text-decoration:none';
    if (!note) return where.append(a);
    const p = document.createElement('p');
    p.className = 'sub trialmore';
    p.textContent = 'You’re playing the free missions. The full game is coming soon to iPhone and iPad.';
    where.append(p, a);
  };

  addEventListener('DOMContentLoaded', () => {
    const ui = document.getElementById('ui');
    const dress = () => {
      if (ui.querySelector('.trialmore')) return;
      const title = ui.querySelector('[data-act="play"]'), worlds = ui.querySelector('[data-act="pick"]');
      const quit = ui.querySelector('[data-act="quit"]'), paused = ui.querySelector('[data-act="resume"]');
      if (title) more(title.parentElement, false);
      else if (worlds) more(worlds.closest('.screen') || ui);
      else if (quit && !paused) more(quit.parentElement);
    };
    new MutationObserver(dress).observe(ui, { childList: true, subtree: true });

    // /play/game/?m=rover opens that mission's briefing. The Moon starts from the title, where a first flight gets its lesson.
    const id = new URLSearchParams(location.search).get('m');
    addEventListener('load', () => {
      dress();
      if (!window.SL_ONLY.includes(id)) return;
      const b = document.createElement('button');
      b.hidden = true;
      if (id === 'moon') b.dataset.act = 'play'; else { b.dataset.act = 'pick'; b.dataset.id = id; }
      ui.append(b); b.click(); b.remove();
    });
  });
})();
