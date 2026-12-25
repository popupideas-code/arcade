import Foundation

/// The small script that runs before the game and links it to the app.
enum Bridge {
    static let channel = "app"
    private static let gameKey = "softlanding.v1"   // the game's own save key
    private static let backupKey = "save.v1"

    /// Keeps a second copy of the save outside the web view, where iOS won't clear it.
    static func save(_ value: String) { UserDefaults.standard.set(value, forKey: backupKey) }

    static func script() -> String {
        let settings: [String: Any] = [
            "key": gameKey,
            "backup": UserDefaults.standard.string(forKey: backupKey) ?? NSNull(),
            "only": TestBuild.worlds ?? NSNull(),
            "open": TestBuild.opensAllWorlds,
            "fps": TestBuild.showsFrameRate,
            "auto": TestBuild.autoStart ?? NSNull(),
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
      Storage.prototype.setItem = function (k, v) { if (k === S.key) send({kind:'save', value:String(v)}); return set.call(this, k, v); };

      // Haptics: iPhones ignore navigator.vibrate, so the app handles it.
      Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => {
        const ms = Array.isArray(p) ? p.reduce((a, b, i) => a + (i % 2 ? 0 : b), 0) : +p || 0;
        if (ms > 0) send({kind:'buzz', ms}); return true;
      } });
      let level = 0;
      window.SLNative = { engine(v) { v = Math.round((v || 0) * 10) / 10; if (v !== level) { level = v; send({kind:'engine', level:v}); } } };

      window.SL_BRAND = {name:'ExoFall', logo:'brand/logo.webp'};
      if (S.only) window.SL_ONLY = S.only;
      if (S.open) window.SL_OPEN = true;

      if (S.fps) addEventListener('DOMContentLoaded', () => {
        const el = document.createElement('div');
        el.style.cssText = 'position:fixed;left:50%;bottom:2px;transform:translateX(-50%);font:600 11px -apple-system;color:#fff;opacity:.6;pointer-events:none;z-index:99;text-shadow:0 1px 2px #000';
        document.body.appendChild(el);
        let n = 0, t0 = performance.now(), last = t0, worst = 0;
        const tick = t => {
          n++; worst = Math.max(worst, t - last); last = t;
          if (t - t0 >= 1000) { el.textContent = Math.round(n * 1000 / (t - t0)) + ' fps, slowest ' + Math.round(worst) + ' ms, phone ' + (window.SL_HEAT || 'cool'); n = 0; t0 = t; worst = 0; }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      if (S.auto) {
        try { localStorage.setItem(S.key, JSON.stringify({v6:1, v7:1, seen:true, seenMine:true, seenAscent:true})); } catch (e) {}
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
