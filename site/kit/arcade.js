/*
 * Arcade kit: shared top bar, XP, levels, badges and toasts for the ghostland-dev demos.
 * Every demo lives on ghostland-dev.github.io, so progress is shared between them through localStorage.
 * Everything still works when storage is blocked; progress just isn't remembered.
 *
 * Usage: <script src="kit/arcade.js"></script>
 *        Arcade.init({ project: "parking", title: "Parking Spot Detector", accent: "#2563eb" });
 *        Arcade.xp(20, "First scan"); Arcade.badge("park-first");
 */
(function () {
  "use strict";
  var KEY = "ghostland.arcade.v1";
  var HOME = "https://ghostland-dev.github.io/opencv-projects/";

  var PROJECTS = {
    parking: { name: "Parking Spot Detector", emoji: "🅿️", url: "https://ghostland-dev.github.io/parking-spot-detector/" },
    blur: { name: "Stream Text Blur", emoji: "🔍", url: "https://ghostland-dev.github.io/stream-text-blur/" },
    geo: { name: "Geo Exploration AI", emoji: "⛏️", url: "https://ghostland-dev.github.io/geo-exploration-ai/" },
    creative: { name: "Creative AI Engine", emoji: "🧠", url: "https://ghostland-dev.github.io/creative-ai-engine/" },
    recorder: { name: "Screen Recorder", emoji: "🎥", url: "https://ghostland-dev.github.io/pyqt-screen-recorder/" }
  };

  var BADGES = {
    "first-steps": { p: "all", e: "👣", t: "First steps", d: "Open your first demo" },
    "explorer": { p: "all", e: "🧭", t: "Explorer", d: "Try 3 different demos" },
    "completionist": { p: "all", e: "🏆", t: "Completionist", d: "Try all 5 demos" },
    "park-first": { p: "parking", e: "🚗", t: "First scan", d: "Analyse a car park" },
    "park-eagle": { p: "parking", e: "🦅", t: "Eagle eye", d: "Guess the exact number of free spots" },
    "park-streak": { p: "parking", e: "🔥", t: "Hot streak", d: "3 close guesses in a row" },
    "park-architect": { p: "parking", e: "📐", t: "Lot architect", d: "Draw or fix spots by hand" },
    "park-birdseye": { p: "parking", e: "🛰️", t: "Bird's-eye view", d: "Scan an aerial photo" },
    "blur-first": { p: "blur", e: "🛡️", t: "Privacy shield", d: "Blur your first frame" },
    "blur-hunter": { p: "blur", e: "🕵️", t: "Leak hunter", d: "Find every leak in a challenge" },
    "blur-speed": { p: "blur", e: "⚡", t: "Speed runner", d: "Win a challenge in under 20 s" },
    "blur-own": { p: "blur", e: "📸", t: "Own footage", d: "Protect one of your own screenshots" },
    "geo-first": { p: "geo", e: "🪨", t: "Field geologist", d: "Run your first analysis" },
    "geo-3d": { p: "geo", e: "🧊", t: "Subsurface modeler", d: "Build a 3D model" },
    "geo-drill": { p: "geo", e: "🛢️", t: "Driller", d: "Optimise a drilling plan" },
    "geo-mission": { p: "geo", e: "🎖️", t: "Chief geologist", d: "Complete the whole mission" },
    "cre-first": { p: "creative", e: "✨", t: "Spark", d: "Generate your first idea" },
    "cre-polymath": { p: "creative", e: "🎭", t: "Polymath", d: "Use all 5 generators" },
    "cre-muse": { p: "creative", e: "🪄", t: "Muse", d: "Generate 10 times" },
    "rec-first": { p: "recorder", e: "🎬", t: "Director", d: "Record a clip in your browser" },
    "rec-desktop": { p: "recorder", e: "💾", t: "Desktop ready", d: "Download the desktop app" }
  };

  // XP needed to reach each level.
  var LEVELS = [0, 60, 150, 300, 500, 800, 1200, 1800, 2600];
  var TITLES = ["Rookie", "Apprentice", "Explorer", "Analyst", "Engineer", "Expert", "Master", "Grandmaster", "Legend"];

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === "object") return fill(s); } catch (e) {}
    return fill({});
  }
  function fill(s) { s.xp = s.xp || 0; s.badges = s.badges || {}; s.tried = s.tried || {}; s.stats = s.stats || {}; return s; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var state = load();

  function levelOf(xp) {
    var i = 0; while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1]) i++;
    var next = LEVELS[i + 1];
    return { n: i + 1, title: TITLES[i], from: LEVELS[i], to: next, pct: next ? (xp - LEVELS[i]) / (next - LEVELS[i]) : 1 };
  }

  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CSS = [
    ".ar-bar{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:12px;padding:10px 16px;",
    "background:color-mix(in srgb,var(--ar-bg) 82%,transparent);backdrop-filter:saturate(1.4) blur(12px);-webkit-backdrop-filter:saturate(1.4) blur(12px);",
    "border-bottom:1px solid var(--ar-line);font:500 14px/1.2 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--ar-text)}",
    ".ar-bar a{color:inherit;text-decoration:none}",
    ".ar-home{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:8px;color:var(--ar-muted)!important}",
    ".ar-home:hover{background:var(--ar-hover);color:var(--ar-text)!important}",
    ".ar-title{font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
    ".ar-sp{flex:1}",
    ".ar-pill{display:inline-flex;align-items:center;gap:10px;padding:5px 12px 5px 5px;border-radius:999px;border:1px solid var(--ar-line);",
    "background:var(--ar-panel);cursor:pointer;color:var(--ar-text);font:inherit}",
    ".ar-pill:hover{border-color:var(--ar-accent)}",
    ".ar-pill:focus-visible,.ar-home:focus-visible,.ar-x:focus-visible{outline:2px solid var(--ar-accent);outline-offset:2px}",
    ".ar-ring{--p:0;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:750;",
    "background:conic-gradient(var(--ar-accent) calc(var(--p)*1turn),var(--ar-line) 0)}",
    ".ar-ring span{width:24px;height:24px;border-radius:50%;background:var(--ar-panel);display:grid;place-items:center}",
    ".ar-xp{font-variant-numeric:tabular-nums;white-space:nowrap}.ar-xp small{color:var(--ar-muted);font-weight:500}",
    ".ar-pop{animation:ar-pop .5s ease}@keyframes ar-pop{40%{transform:scale(1.12)}}",
    ".ar-toasts{position:fixed;right:16px;bottom:16px;z-index:100;display:flex;flex-direction:column;gap:10px;max-width:min(360px,calc(100vw - 32px))}",
    ".ar-toast{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:12px;background:var(--ar-panel);color:var(--ar-text);",
    "border:1px solid var(--ar-line);box-shadow:0 10px 30px rgba(0,0,0,.18);font:14px/1.35 Inter,system-ui,sans-serif;animation:ar-in .35s cubic-bezier(.2,.9,.3,1.3)}",
    ".ar-toast.badge{border-color:var(--ar-accent)}",
    ".ar-toast .e{font-size:26px;line-height:1}.ar-toast b{display:block}.ar-toast small{color:var(--ar-muted)}",
    ".ar-toast.out{opacity:0;transform:translateY(8px);transition:.3s}",
    "@keyframes ar-in{from{opacity:0;transform:translateY(16px) scale(.96)}}",
    ".ar-dlg{border:1px solid var(--ar-line);border-radius:16px;padding:0;width:min(560px,calc(100vw - 32px));max-height:min(80vh,720px);",
    "background:var(--ar-panel);color:var(--ar-text);font:14px/1.45 Inter,system-ui,sans-serif}",
    ".ar-dlg::backdrop{background:rgba(10,12,16,.55);backdrop-filter:blur(3px)}",
    ".ar-dh{display:flex;align-items:center;gap:14px;padding:18px 20px;border-bottom:1px solid var(--ar-line)}",
    ".ar-dh h2{margin:0;font-size:18px}.ar-dh p{margin:2px 0 0;color:var(--ar-muted);font-size:13px}",
    ".ar-x{margin-left:auto;border:1px solid var(--ar-line);background:transparent;color:var(--ar-text);border-radius:8px;width:34px;height:34px;cursor:pointer;font-size:16px}",
    ".ar-db{padding:16px 20px 20px;overflow:auto;max-height:calc(min(80vh,720px) - 80px)}",
    ".ar-bar2{height:8px;border-radius:99px;background:var(--ar-line);overflow:hidden;margin:6px 0 4px}",
    ".ar-bar2 i{display:block;height:100%;background:var(--ar-accent);border-radius:99px}",
    ".ar-grp{margin:18px 0 8px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--ar-muted)}",
    ".ar-bg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}",
    ".ar-b{display:flex;gap:10px;align-items:center;padding:10px;border-radius:10px;border:1px solid var(--ar-line)}",
    ".ar-b .e{font-size:22px}.ar-b b{display:block;font-size:13px}.ar-b small{color:var(--ar-muted);font-size:11.5px;line-height:1.3;display:block}",
    ".ar-b.lock{opacity:.5}.ar-b.lock .e{filter:grayscale(1)}",
    ".ar-tried{display:flex;flex-wrap:wrap;gap:6px}.ar-tried a{padding:4px 10px;border-radius:99px;border:1px solid var(--ar-line);color:var(--ar-text);text-decoration:none;font-size:13px}",
    ".ar-tried a.on{border-color:var(--ar-accent);background:color-mix(in srgb,var(--ar-accent) 12%,transparent)}",
    ".ar-reset{margin-top:18px;border:0;background:none;color:var(--ar-muted);text-decoration:underline;cursor:pointer;font:inherit;font-size:12px;padding:0}",
    ".ar-confetti{position:fixed;inset:0;pointer-events:none;z-index:99}",
    "@media (max-width:520px){.ar-xp small,.ar-home .t{display:none}}"
  ].join("");

  var bar, pill, toasts, dlg, opts = {};

  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function renderPill(pop) {
    if (!pill) return;
    var L = levelOf(state.xp);
    pill.innerHTML = '<span class="ar-ring" style="--p:' + L.pct.toFixed(3) + '"><span>' + L.n + "</span></span>" +
      '<span class="ar-xp">' + state.xp + " XP <small>· " + L.title + "</small></span>";
    pill.setAttribute("aria-label", "Level " + L.n + " " + L.title + ", " + state.xp + " XP. Show badges");
    if (pop && !reduced) { pill.classList.remove("ar-pop"); void pill.offsetWidth; pill.classList.add("ar-pop"); }
  }

  function toast(html, cls, ms) {
    if (!toasts) return;
    var t = el("div", "ar-toast " + (cls || ""), html);
    t.setAttribute("role", "status");
    toasts.appendChild(t);
    while (toasts.children.length > 3) toasts.firstChild.remove();
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 320); }, ms || 3200);
  }

  function confetti() {
    if (reduced) return;
    var c = el("canvas", "ar-confetti"), ctx = c.getContext("2d"), dpr = window.devicePixelRatio || 1;
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; document.body.appendChild(c); ctx.scale(dpr, dpr);
    var colors = [opts.accent || "#6366f1", "#f59e0b", "#10b981", "#ef4444", "#3b82f6", "#ec4899"];
    var parts = [];
    for (var i = 0; i < 120; i++) parts.push({ x: innerWidth / 2, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: Math.random() * -12 - 3,
      s: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: colors[i % colors.length] });
    var t0 = performance.now();
    (function tick(t) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach(function (p) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= .99;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (t - t0 < 2200) requestAnimationFrame(tick); else c.remove();
    })(t0);
  }

  function openPanel() {
    if (!dlg) {
      dlg = el("dialog", "ar-dlg"); dlg.setAttribute("aria-label", "Your progress");
      document.body.appendChild(dlg);
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    }
    var L = levelOf(state.xp), got = Object.keys(state.badges).length, total = Object.keys(BADGES).length;
    var h = '<div class="ar-dh"><div class="ar-ring" style="--p:' + L.pct.toFixed(3) + ';width:46px;height:46px;font-size:16px"><span style="width:38px;height:38px">' + L.n + "</span></div>" +
      "<div><h2>Level " + L.n + " · " + L.title + "</h2><p>" + state.xp + " XP" + (L.to ? " · " + (L.to - state.xp) + " XP to level " + (L.n + 1) : " · max level") +
      " · " + got + "/" + total + ' badges</p></div><button class="ar-x" aria-label="Close">✕</button></div><div class="ar-db">' +
      '<div class="ar-bar2"><i style="width:' + Math.round(L.pct * 100) + '%"></i></div>' +
      '<div class="ar-grp">Demos tried</div><div class="ar-tried">';
    Object.keys(PROJECTS).forEach(function (k) {
      var p = PROJECTS[k]; h += '<a class="' + (state.tried[k] ? "on" : "") + '" href="' + p.url + '">' + p.emoji + " " + esc(p.name) + (state.tried[k] ? " ✓" : "") + "</a>";
    });
    h += "</div>";
    var groups = [["all", "Across all demos"]].concat(Object.keys(PROJECTS).map(function (k) { return [k, PROJECTS[k].emoji + " " + PROJECTS[k].name]; }));
    if (opts.project) groups.sort(function (a, b) { return (b[0] === opts.project) - (a[0] === opts.project); });
    groups.forEach(function (g) {
      h += '<div class="ar-grp">' + esc(g[1]) + '</div><div class="ar-bg">';
      Object.keys(BADGES).forEach(function (id) {
        var b = BADGES[id]; if (b.p !== g[0]) return;
        var on = !!state.badges[id];
        h += '<div class="ar-b' + (on ? "" : " lock") + '" title="' + esc(b.d) + '"><span class="e">' + b.e + "</span><span><b>" + esc(b.t) + "</b><small>" + esc(b.d) + "</small></span></div>";
      });
      h += "</div>";
    });
    h += '<button class="ar-reset" type="button">Reset my progress</button></div>';
    dlg.innerHTML = h;
    dlg.querySelector(".ar-x").onclick = function () { dlg.close(); };
    dlg.querySelector(".ar-reset").onclick = function () {
      if (confirm("Reset your XP and badges in every demo?")) { state = fill({}); save(); renderPill(); dlg.close(); }
    };
    dlg.showModal();
  }

  var Arcade = {
    PROJECTS: PROJECTS, BADGES: BADGES,
    state: function () { return state; },
    level: function () { return levelOf(state.xp); },
    levelOf: levelOf,

    init: function (o) {
      opts = o || {};
      var st = el("style"); st.textContent = CSS; document.head.appendChild(st);
      var root = document.documentElement.style;
      if (opts.accent) root.setProperty("--ar-accent", opts.accent);
      toasts = el("div", "ar-toasts"); toasts.setAttribute("aria-live", "polite"); document.body.appendChild(toasts);
      if (opts.bar !== false) {
        bar = el("header", "ar-bar");
        var home = el("a", "ar-home", '<span aria-hidden="true">←</span><span class="t">All projects</span>'); home.href = HOME;
        var title = el("span", "ar-title", esc(opts.title || ""));
        pill = el("button", "ar-pill"); pill.type = "button"; pill.onclick = openPanel;
        bar.append(home, title, el("span", "ar-sp"), pill);
        document.body.insertBefore(bar, document.body.firstChild);
        renderPill();
      }
      if (opts.project) Arcade.visit(opts.project);
      // Progress made in another tab or in an embedded demo (same origin) shows up here right away.
      window.addEventListener("storage", function (e) {
        if (e.key !== KEY) return;
        state = load(); renderPill();
        if (typeof opts.onChange === "function") opts.onChange(state);
      });
      return Arcade;
    },

    visit: function (p) {
      if (!PROJECTS[p] || state.tried[p]) return;
      state.tried[p] = Date.now(); save();
      var n = Object.keys(state.tried).length;
      Arcade.badge("first-steps");
      if (n >= 3) Arcade.badge("explorer");
      if (n >= 5) Arcade.badge("completionist");
    },

    xp: function (n, why) {
      var before = levelOf(state.xp).n;
      state.xp += n; save(); renderPill(true);
      var L = levelOf(state.xp);
      if (L.n > before) {
        toast('<span class="e">⬆️</span><span><b>Level ' + L.n + " · " + L.title + "</b><small>Keep going!</small></span>", "badge", 4000);
        confetti();
      } else if (why) {
        toast('<span class="e">✨</span><span><b>+' + n + " XP</b><small>" + esc(why) + "</small></span>", "", 2200);
      }
    },

    badge: function (id) {
      var b = BADGES[id];
      if (!b || state.badges[id]) return false;
      state.badges[id] = Date.now(); save();
      toast('<span class="e">' + b.e + '</span><span><b>Badge unlocked: ' + esc(b.t) + "</b><small>" + esc(b.d) + "</small></span>", "badge", 4200);
      confetti();
      Arcade.xp(40);
      return true;
    },

    has: function (id) { return !!state.badges[id]; },
    stat: function (k, inc) { state.stats[k] = (state.stats[k] || 0) + (inc == null ? 1 : inc); save(); return state.stats[k]; },
    get: function (k) { return state.stats[k] || 0; },
    toast: function (title, sub, emoji) {
      toast('<span class="e">' + (emoji || "💡") + "</span><span><b>" + esc(title) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</span>");
    },
    confetti: confetti,
    open: openPanel
  };
  window.Arcade = Arcade;
})();
