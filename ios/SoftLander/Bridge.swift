import Foundation

/// The small script that runs before the game and links it to the app.
enum Bridge {
    static let channel = "app"
    private static let gameKey = "softlanding.v1"   // the game's own save key
    private static let backupKey = "save.v1"

    /// Keeps a second copy of the save outside the web view, where iOS won't clear it.
    static func save(_ value: String) { UserDefaults.standard.set(value, forKey: backupKey) }

    /// Shown on the title screen and in Settings, for example "1.0 (4)", the way TestFlight writes it.
    private static var version: String {
        let info = Bundle.main.infoDictionary ?? [:]
        return "\(info["CFBundleShortVersionString"] as? String ?? "?") (\(info["CFBundleVersion"] as? String ?? "?"))"
    }

    /// `shop` is what the store knows so far, or nil in builds that sell nothing.
    static func script(shop: [String: Any]?) -> String {
        let settings: [String: Any] = [
            "key": gameKey,
            "backup": UserDefaults.standard.string(forKey: backupKey) ?? NSNull(),
            "cloud": (TestBuild.autoStart == nil ? CloudSave.current : nil) ?? NSNull(),
            "only": TestBuild.worlds ?? NSNull(),
            "open": TestBuild.opensAllWorlds,
            "fps": TestBuild.showsFrameRate,
            "auto": TestBuild.autoStart ?? NSNull(),
            "sound": TestBuild.soundCheck,
            "version": version,
            "shop": shop ?? NSNull(),
        ]
        let data = (try? JSONSerialization.data(withJSONObject: settings)) ?? Data("{}".utf8)
        return "(\(source))(\(String(decoding: data, as: UTF8.self)));"
    }

    private static let source = #"""
    (S) => {
      const send = m => window.webkit.messageHandlers.app.postMessage(m);
      window.addEventListener('error', e => send({kind:'log', text:(e.message||'failed: '+((e.target&&(e.target.src||e.target.href))||'?'))+' '+(e.filename||'')+':'+(e.lineno||0)}), true);
      window.addEventListener('unhandledrejection', e => send({kind:'log', text:'promise: '+e.reason}));
      const err = console.error; console.error = (...a) => { send({kind:'log', text:a.map(String).join(' ')}); err.apply(console, a); };

      // Saves: put back the app's copy if the web view lost its own, then copy every new save out.
      try { if (S.backup && !localStorage.getItem(S.key)) localStorage.setItem(S.key, S.backup); } catch (e) {}
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (k === S.key) { send({kind:'save', value:String(v)}); if (!S.auto) share(String(v)); } return set.call(this, k, v); };

      // iCloud: two devices can both have played, so join their careers instead of letting the last one win.
      const read = t => { try { return JSON.parse(t) || {}; } catch (e) { return {}; } };
      const most = (a, b) => { const o = {...a}; for (const k in b) o[k] = Math.max(o[k] || 0, b[k] || 0); return o; };
      const join = (a, b) => {   // a is this device, whose settings are kept
        const x = a.career, y = b.career;
        if (!y) return a;
        if (!x) return {...a, ...b, cfg: a.cfg};
        const rx = x.reset || 0, ry = y.reset || 0;
        if (rx !== ry) return rx > ry ? a : {...a, career: y, best: b.best};   // the player erased their career on one device
        const far = c => (c.flights || 0) * 1e9 + (c.score || 0), c = {...(far(y) > far(x) ? y : x)};
        c.stars = {...x.stars}; for (const k in y.stars) c.stars[k] = (c.stars[k] || 0) | y.stars[k];
        c.finds = most(x.finds, y.finds); c.cv = most(x.cv, y.cv); c.story = most(x.story, y.story); c.gold = most(x.gold, y.gold); c.rvw = most(x.rvw, y.rvw);
        c.cores = {}; for (const k in {...x.cores, ...y.cores}) c.cores[k] = most((x.cores || {})[k], (y.cores || {})[k]);
        const {known: kx, ...hx} = x.hs || {}, {known: ky, ...hy} = y.hs || {}; if (x.hs || y.hs) c.hs = {...most(hx, hy), known: most(kx, ky)};   // Moon samples
        const {n: nx, k: jx, ...vx} = x.hr || {}, {n: ny, k: jy, ...vy} = y.hr || {}; if (x.hr || y.hr) c.hr = {...most(vx, vy), n: most(nx, ny), k: most(jx, jy)};   // Moon rover repair
        if (x.hn || y.hn) c.hn = {...most(x.hn, y.hn), on: (x.hn || {}).on || 0};   // Moon notes and cards; day or night stays this device's choice
        c.wins = Math.max(x.wins || 0, y.wins || 0);
        const p = x.daily || {}, q = y.daily || {}, d = (q.d || '') > (p.d || '') ? {...q} : {...p};
        if (p.d && p.d === q.d) Object.assign(d, most({tries: p.tries, best: p.best, top: p.top}, {tries: q.tries, best: q.best, top: q.top}), {st: (p.st || 0) | (q.st || 0)});
        const s = (q.last || '') > (p.last || '') || (q.last === p.last && (q.streak || 0) > (p.streak || 0)) ? q : p;
        d.last = s.last || ''; d.streak = s.streak || 0; c.daily = d;
        if (x.tel || y.tel) { const {pics: px, ...tx} = x.tel || {}, {pics: py, ...ty} = y.tel || {}; c.tel = {...most(tx, ty), pics: [...new Set([...(px || []), ...(py || [])])]}; }   // telescope missions
        if (x.c2 || y.c2) { const p = x.c2 || {}, q = y.c2 || {}, st = {...p.stars}; for (const k in q.stars) st[k] = (st[k] || 0) | q.stars[k]; c.c2 = {on: (c.c2 || x.c2 || y.c2).on || 0, stars: st, signs: most(p.signs, q.signs), said: most(p.said, q.said)}; }   // second career
        return {...a, career: c, best: most(a.best, b.best), seen: a.seen || b.seen, seenMine: a.seenMine || b.seenMine, seenAscent: a.seenAscent || b.seenAscent};
      };
      let cloud = S.cloud || '';
      const share = v => {
        const all = join(read(v), read(cloud)), {cfg, ...rest} = all;
        cloud = JSON.stringify(rest); send({kind:'cloud', value:cloud}); report(all);
      };
      const adopt = () => {   // true if the other devices had something new
        const mine = localStorage.getItem(S.key), all = JSON.stringify(join(read(mine), read(cloud)));
        if (all === JSON.stringify(read(mine))) return false;
        localStorage.setItem(S.key, all); return true;
      };
      // Another device saved while this one is open: load it from the title screen, or the next time the player gets there.
      let waiting = 0;
      window.SL_CLOUD = v => {
        cloud = v; clearInterval(waiting);
        const go = () => { const t = document.querySelector('.screen.title'); if (!t) return; clearInterval(waiting); if (adopt()) { t.style.visibility = 'hidden'; location.reload(); } };   // hidden, so nobody taps a button while it reloads
        waiting = setInterval(go, 1000); go();
      };

      // Game Center: work out achievements from the save, so the game itself needs no changes.
      const report = s => {
        const c = s.career || {}, st = c.stars || {}, d = c.daily || {}, f = c.finds || {}, ids = Object.keys(st).filter(k => st[k]);
        const pct = (n, of) => Math.min(100, Math.floor(n * 100 / of)), has = (...k) => k.some(i => st[i]) ? 100 : 0;
        send({kind:'progress', day: d.d || null, score: d.best || 0, done: {
          first: pct(c.wins || 0, 1), perfect: st.moon === 7 ? 100 : 0, dock: has('station'), spacewalk: has('eva', 'eva2', 'eva3'),
          miner: pct(['phobos', 'vesta', 'ceres'].filter(k => st[k]).length, 3), rescue: ids.some(k => k.startsWith('r_')) ? 100 : 0,
          bennu: has('bennu'), proof: (st.rover | st.jezero) & 2 ? 100 : 0, survey: has('tshore'), streak: pct(d.streak || 0, 7),
          veteran: pct(c.wins || 0, 100), lanterns: f.t_lamp ? 100 : 0 }});
      };
      if (!S.auto) try { if (S.cloud) adopt(); const v = localStorage.getItem(S.key); if (v) share(v); } catch (e) {}

      // Haptics: iPhones ignore navigator.vibrate, so the app handles it.
      Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => {
        const ms = Array.isArray(p) ? p.reduce((a, b, i) => a + (i % 2 ? 0 : b), 0) : +p || 0;
        if (ms > 0) send({kind:'buzz', ms}); return true;
      } });
      let level = 0;
      window.SLNative = { music(name, level, fade, at) { send({kind:'music', name, level, fade, at}); }, testSound() { send({kind:'testsound'}); }, gameCenter() { send({kind:'gamecenter'}); }, open(page) { send({kind:'open', page}); }, engine(v) { v = Math.round((v || 0) * 10) / 10; if (v !== level) { level = v; send({kind:'engine', level:v}); } } };

      if (S.shop) window.SLNative.shop = { state: S.shop, buy() { send({kind:'shop', do:'buy'}); }, restore() { send({kind:'shop', do:'restore'}); }, load() { send({kind:'shop', do:'load'}); } };   // see shop.js

      window.SL_BRAND = {name:'ExoFall', logo:'brand/logo.webp', version:S.version};
      if (S.only) window.SL_ONLY = S.only;
      if (S.open) window.SL_OPEN = true;

      if (S.fps) addEventListener('DOMContentLoaded', () => {
        const el = document.createElement('div');
        el.style.cssText = 'position:fixed;left:50%;bottom:2px;transform:translateX(-50%);font:600 11px -apple-system;color:#fff;opacity:.6;pointer-events:none;z-index:99;text-shadow:0 1px 2px #000';
        document.body.appendChild(el);
        let n = 0, t0 = performance.now(), last = t0, worst = 0;
        const tick = t => {
          n++; worst = Math.max(worst, t - last); last = t;
          if (t - t0 >= 1000) { el.textContent = Math.round(n * 1000 / (t - t0)) + ' fps, slowest ' + Math.round(worst) + ' ms, phone ' + (window.SL_HEAT || 'cool') + ', sound ' + (window.SL_SOUND ? window.SL_SOUND() : 'not loaded'); n = 0; t0 = t; worst = 0; }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      if (S.fps) setInterval(() => { if (window.SL_SOUNDINFO) send({kind:'sound', text:SL_SOUNDINFO()}); }, 3000);
      if (S.sound) addEventListener('load', () => [1, 2, 3, 4, 5].forEach(n => setTimeout(() => { send({kind:'sound', text:'--- test ' + n}); SL_SOUNDTEST(n); }, n * 5000)));

      if (S.auto) {
        try { localStorage.setItem(S.key, JSON.stringify({cfg:{gfx:'low'}, v6:1, v7:1, seen:true, seenMine:true, seenAscent:true})); } catch (e) {}
        const steps = S.auto === 'title' ? [] : ['[data-act=play]', `[data-act=pick][data-id=${S.auto}]`, '[data-act=launch]'];
        const tabs = ['mine', 'dock', 'rescue'];
        addEventListener('load', () => {
          const next = () => { const s = steps[0]; if (!s) { send({kind:'auto'}); return; } const b = document.querySelector(s); if (b) { b.click(); steps.shift(); } else if (s.includes('pick') && tabs.length) { const t = document.querySelector(`.tabs [data-v=${tabs.shift()}]`); if (t) t.click(); } setTimeout(next, 700); };
          setTimeout(next, 1500);
        });
      }
    }
    """#
}
