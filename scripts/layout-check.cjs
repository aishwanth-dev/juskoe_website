/*
 * Real-browser layout checks (local use only, test tooling: it edits no product source and adds no package).
 * Serves ./dist like Vercel does (static files, directory index, SPA fallback) and loads routes in an Electron window.
 *
 *   npm run build                                   (in website, first)
 *   Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
 *   & A:\juskoe\node_modules\electron\dist\electron.exe scripts\layout-check.cjs [options]
 *
 * Options (all optional):
 *   --routes=/,/login,/modes/ai   routes to load (default "/")
 *   --widths=375,768,1024,1440    viewport widths (default 375,768,1024,1440)
 *   --checks=navbar,hero,...      names of assertion groups to run (default none: the page only loads and is screenshotted)
 *   --scroll=200                  window.scrollTo(0, n) after load, before the checks
 *   --wait=2500                   ms to wait after load (default 2500)
 *   --shots=0|1                   write a screenshot per route and width to A:\juskoe\.cache (default 1)
 *   --reduce=1                    emulate prefers-reduced-motion: reduce
 *   --list                        print the available check names and exit
 *
 * Exit code: 0 when every assertion passed (or none were requested), 1 on any failed assertion, 2 on a harness error.
 * Output: one line per assertion ("PASS"/"FAIL", check, route, width, detail) and a JSON summary in .cache/layout-check-result.json.
 *
 * Checks live in the CHECKS registry below. A check is `{ routes?: string[], widths?: number[], run(ctx) }` and returns an
 * array of `{ name, pass, detail }`. `ctx` offers: eval(js), sleep(ms), scrollTo(y), hover(selector), unhover(), rect(selector), w, route.
 */
const { app, BrowserWindow } = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");

const DIST = path.resolve(__dirname, "..", "dist");
const OUT = path.resolve(__dirname, "..", "..", ".cache");

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : def;
};
const flag = (name) => argv.includes(`--${name}`);

const routes = opt("routes", "/").split(",").filter(Boolean);
const widths = opt("widths", "375,768,1024,1440").split(",").map(Number);
const checkNames = opt("checks", "").split(",").filter(Boolean);
const scrollTo = Number(opt("scroll", "0"));
const waitMs = Number(opt("wait", "2500"));
const shots = opt("shots", "1") !== "0";
const reduce = opt("reduce", "0") === "1";
const heights = { 375: 812, 768: 1024, 1024: 800, 1280: 800, 1440: 900 };

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon", ".jpg": "image/jpeg", ".json": "application/json", ".txt": "text/plain", ".avif": "image/avif", ".woff2": "font/woff2", ".woff": "font/woff", ".xml": "application/xml" };

app.on("window-all-closed", () => {});
app.commandLine.appendSwitch("force-device-scale-factor", "1");
app.commandLine.appendSwitch("ignore-gpu-blocklist");
app.commandLine.appendSwitch("enable-webgl");

/** Mirrors vercel.json: filesystem first, the two static hand-off pages by directory index, everything else is the SPA. */
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  let file = path.join(DIST, p);
  const inside = file.startsWith(DIST);
  const isFile = inside && fs.existsSync(file) && fs.statSync(file).isFile();
  if (!isFile) {
    const dirIndex = path.join(file, "index.html");
    if (inside && fs.existsSync(dirIndex) && (p.startsWith("/checkout") || p.startsWith("/auth/callback"))) file = dirIndex;
    else file = path.join(DIST, "index.html");
  }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- geometry helpers that run inside the page ---------- */
const PAGE_HELPERS = `
  window.__lc = {
    box(el) {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: +b.left.toFixed(1), y: +b.top.toFixed(1), r: +b.right.toFixed(1), b: +b.bottom.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) };
    },
    visible(el) {
      if (!el) return false;
      const cs = getComputedStyle(el);
      const b = el.getBoundingClientRect();
      return cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.opacity) > 0 && b.width > 0 && b.height > 0 && el.getClientRects().length > 0;
    },
  };
`;

/** Overlap of two boxes {x,y,r,b} in px, or null when they do not intersect (touching edges do not count). */
function overlap(a, b) {
  if (!a || !b) return null;
  const ox = Math.min(a.r, b.r) - Math.max(a.x, b.x);
  const oy = Math.min(a.b, b.b) - Math.max(a.y, b.y);
  return ox > 0.5 && oy > 0.5 ? { ox: +ox.toFixed(1), oy: +oy.toFixed(1) } : null;
}

/* ---------- the assertion registry: tasks 2, 3 and 6 add their checks here ---------- */
const CHECKS = {};

/* ===== task 3: hero buttons (hover background, reduced motion) and hero blob overlap ===== */
const BTN_STYLE = (sel) => `(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; const cs = getComputedStyle(el); return { bgImage: cs.backgroundImage, bgColor: cs.backgroundColor, transform: cs.transform, filter: cs.filter, boxShadow: cs.boxShadow.slice(0, 60), reduce: matchMedia("(prefers-reduced-motion: reduce)").matches }; })()`;
const alpha0 = (c) => c === "transparent" || /^rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)$/.test(c);

CHECKS.heroButtons = {
  routes: ["/"],
  async run(ctx) {
    const out = [];
    for (const [name, sel] of [["windows-purple", "section#top a.btn-purple"], ["mac-black", "section#top a.btn-black"]]) {
      await ctx.unhover();
      await ctx.scrollTo(0);
      const before = await ctx.eval(BTN_STYLE(sel));
      if (!before) { out.push({ name: `${name}-present`, pass: false, detail: `${sel} not found` }); continue; }
      const ok = await ctx.hover(sel);
      const hov = await ctx.eval(BTN_STYLE(sel));
      const gone = hov.bgImage === "none" && alpha0(hov.bgColor);
      out.push({ name: `${name}-hover-background-visible`, pass: ok && !gone, detail: `hovered=${ok} ` + `before bg=${before.bgImage.slice(0, 48)}/${before.bgColor} | hover bg=${hov.bgImage.slice(0, 48)}/${hov.bgColor} transform=${hov.transform} reduce=${hov.reduce}` });
      await ctx.unhover();
    }
    return out;
  },
};

/** Run with --reduce=1: hover must not move the button, background must stay. */
CHECKS.heroReduced = {
  routes: ["/"],
  async run(ctx) {
    const out = [];
    for (const [name, sel] of [["windows-purple", "section#top a.btn-purple"], ["mac-black", "section#top a.btn-black"], ["nav-download", "nav a.btn"]]) {
      await ctx.unhover();
      const ok = await ctx.hover(sel);
      const hov = await ctx.eval(BTN_STYLE(sel));
      const still = !hov.transform || hov.transform === "none" || hov.transform === "matrix(1, 0, 0, 1, 0, 0)";
      out.push({ name: `${name}-no-transform-on-hover`, pass: ok && hov.reduce && still, detail: `reduceMatches=${hov.reduce} hover transform=${hov.transform} filter=${hov.filter}` });
      await ctx.unhover();
    }
    return out;
  },
};

const HERO_BOXES = `(() => {
  const L = window.__lc;
  const hero = document.querySelector("section#top");
  const wrap = hero && hero.querySelector(":scope > div.mx-auto");
  const show = hero && hero.querySelector("[data-hero-kind]");     // HeroShowcase root
  if (!show) return null;
  const frame = show.querySelector("[data-hero-window]"), body = show.querySelector("[data-app-body]");
  const dock = show.querySelector("[data-orb-dock]");
  const blob = dock && dock.querySelector("[data-orb]"), pillText = dock && dock.querySelector("span.truncate"), pill = pillText && pillText.parentElement;
  const text = wrap ? [...wrap.children].filter((e) => /^(H1|P|SPAN)$/.test(e.tagName)).map((e) => ({ n: e.tagName.toLowerCase() + ":" + e.textContent.trim().slice(0, 18), box: L.box(e) })) : [];
  return {
    overlayAbsolute: dock ? getComputedStyle(dock).position === "absolute" : null,
    blob: L.box(blob), pill: L.box(pill), dock: L.box(dock), win: L.box(frame), body: L.box(body),
    text,
    keycaps: [...hero.querySelectorAll(".keycap")].map((e, i) => ({ n: "keycap" + i + ":" + e.textContent.trim(), box: L.box(e) })),
  };
})()`;

CHECKS.heroBlob = {
  routes: ["/"],
  async run(ctx) {
    const out = [];
    await ctx.scrollTo(0);
    const d = await ctx.eval(HERO_BOXES);
    if (!d || !d.blob || !d.pill) return [{ name: "hero-found", pass: false, detail: "hero window, orb or pill not found" }];
    const f = (b) => `(${b.x},${b.y})-(${b.r},${b.b})`;
    out.push({ name: "overlay-absolute", pass: d.overlayAbsolute === false, detail: `dock is in the page flow below the window (absolute? ${d.overlayAbsolute}) blob=${f(d.blob)} pill=${f(d.pill)} window=${f(d.win)}` });
    const cx = (b) => (b.x + b.r) / 2;
    out.push({ name: "dock-centred-on-window", pass: Math.abs(cx(d.dock) - cx(d.win)) <= 4, detail: `dock centre ${Math.round(cx(d.dock))} window centre ${Math.round(cx(d.win))}` });
    out.push({ name: "blob-round", pass: Math.abs((d.blob.r - d.blob.x) - (d.blob.b - d.blob.y)) <= 1 && d.blob.r - d.blob.x >= 48, detail: `blob ${d.blob.r - d.blob.x}x${d.blob.b - d.blob.y}` });
    out.push({ name: "overlaps-window-bottom-edge", pass: d.blob.y >= d.win.b - 2 && d.pill.y >= d.blob.b - 2, detail: `orb is outside and below the window: blob y ${d.blob.y}-${d.blob.b} pill y ${d.pill.y}-${d.pill.b} window bottom ${d.win.b}` });
    out.push({ name: "inside-window-width", pass: d.dock.x >= d.win.x - 1 && d.dock.r <= d.win.r + 1, detail: `dock ${d.dock.x}-${d.dock.r} window ${d.win.x}-${d.win.r}` });
    out.push({ name: "clear-of-app-text", pass: d.dock.y >= d.body.b - 2 || d.blob.y >= d.body.b - 2, detail: `dock top ${d.dock.y} app body bottom ${d.body.b}` });
    const others = [...d.text, ...d.keycaps];
    for (const [label, box] of [["blob", d.blob], ["pill", d.pill]]) {
      const hits = others.map((o) => ({ n: o.n, o: ctx.overlap(box, o.box) })).filter((h) => h.o);
      out.push({ name: `${label}-clear-of-heading-text-keys`, pass: hits.length === 0, detail: hits.length ? hits.map((h) => `${h.n} ${h.o.ox}x${h.o.oy}px`).join("; ") : "disjoint" });
    }
    return out;
  },
};
/* ===== task 6: horizontal scroll on every route, gaps between major home sections, dust layering ===== */
CHECKS.horizontal = {
  async run(ctx) {
    // scrollWidth is compared with clientWidth (the width WITHOUT the 17px classic scrollbar), which is stricter than innerWidth.
    const m = await ctx.eval(`(() => {
      const d = document.documentElement, cw = d.clientWidth;
      const wide = [...document.querySelectorAll("body *")].map((e) => ({ e, r: e.getBoundingClientRect() })).filter((x) => x.r.width > 0 && x.r.right > cw + 1 && getComputedStyle(x.e).position !== "fixed")
        .slice(0, 3).map((x) => x.e.tagName.toLowerCase() + "." + String(x.e.className).slice(0, 40) + " right=" + Math.round(x.r.right));
      return { path: location.pathname, sw: d.scrollWidth, cw, iw: innerWidth, bodySw: document.body.scrollWidth, wide };
    })()`);
    return [{ name: "no-horizontal-scroll", pass: m.sw <= m.cw, detail: `final path=${m.path} scrollWidth=${m.sw} clientWidth=${m.cw} innerWidth=${m.iw}${m.wide.length ? " wide: " + m.wide.join(" | ") : ""}` }];
  },
};

const GAP_MIN = (w) => (w >= 1440 ? 160 : w <= 375 ? 112 : null); // the spec fixes 160 at 1440 and 112 at 375 only
CHECKS.spacing = {
  routes: ["/"],
  async run(ctx) {
    const out = [];
    // reveal every whileInView block first (they start offset and invisible), then come back to the top
    const total = await ctx.eval("document.documentElement.scrollHeight");
    for (let y = 0; y < total; y += Math.round(ctx.inner.ih * 0.7)) { await ctx.eval(`window.scrollTo(0, ${y})`); await ctx.sleep(120); }
    await ctx.scrollTo(0);
    const count = await ctx.eval(`document.querySelectorAll("main > section").length`);
    const gaps = [];
    for (let i = 0; i < count - 1; i++) {
      // put the boundary between section i and i+1 at 60% of the window, so sticky content of i is at the end of its track and of i+1 at its start
      await ctx.eval(`(() => { const s = document.querySelectorAll("main > section"); window.scrollTo(0, window.scrollY + s[${i}].getBoundingClientRect().bottom - innerHeight * 0.6); })()`);
      await ctx.sleep(900);
      const g = await ctx.eval(`(() => {
        const secs = document.querySelectorAll("main > section");
        const bounds = (sec) => {
          const sh = sec.getBoundingClientRect().height; let top = Infinity, bottom = -Infinity;
          const w = document.createTreeWalker(sec, NodeFilter.SHOW_ELEMENT); let n;
          while ((n = w.nextNode())) {
            let visual = /^(IMG|SVG|CANVAS|VIDEO)$/i.test(n.tagName);
            if (!visual) for (const c of n.childNodes) if (c.nodeType === 3 && c.textContent.trim()) { visual = true; break; }
            if (!visual) continue;
            const cs = getComputedStyle(n); if (cs.display === "none" || cs.visibility === "hidden") continue;
            const r = n.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
            if (r.height > sh * 0.9) continue; // full-height backgrounds are not content
            top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom);
          }
          return { top, bottom };
        };
        const a = bounds(secs[${i}]), b = bounds(secs[${i + 1}]);
        const label = (s) => (s.id || String(s.className).split(" ")[0] || s.tagName) + ":" + (s.querySelector("h1,h2,h3")?.textContent || "").trim().slice(0, 24);
        return { a: label(secs[${i}]), b: label(secs[${i + 1}]), gap: Math.round(b.top - a.bottom), between: [...Array.from(secs[${i}].parentElement.children)].slice(Array.from(secs[${i}].parentElement.children).indexOf(secs[${i}]) + 1, Array.from(secs[${i}].parentElement.children).indexOf(secs[${i + 1}])).length };
      })()`);
      gaps.push(g);
    }
    const min = GAP_MIN(ctx.w);
    const worst = gaps.reduce((a, b) => (b.gap < a.gap ? b : a), gaps[0] || { gap: Infinity });
    out.push({ name: "gaps-measured", pass: gaps.length > 0, detail: `${gaps.length} section boundaries. ` + gaps.map((g) => `${g.a} -> ${g.b}: ${g.gap}px`).join(" | ") });
    if (min !== null) {
      const bad = gaps.filter((g) => g.gap < min);
      out.push({ name: `min-gap-${min}px`, pass: bad.length === 0, detail: bad.length ? `below ${min}px: ` + bad.map((g) => `${g.a} -> ${g.b} = ${g.gap}px`).join("; ") + ` | smallest=${worst.gap}px` : `smallest=${worst.gap}px` });
    }
    return out;
  },
  widths: [375, 1440],
};

CHECKS.dust = {
  async run(ctx) {
    const d = await ctx.eval(`(() => {
      const parents = [...document.querySelectorAll("section, footer, .dust")];
      const rows = parents.map((p) => {
        const ps = getComputedStyle(p, "::before"), cs = getComputedStyle(p);
        return { z: ps.zIndex, content: ps.content, position: ps.position, isolation: cs.isolation, mask: ps.maskImage !== "none" || ps.webkitMaskImage !== "none", opacity: ps.opacity };
      });
      const over = [];
      for (const p of parents) {
        const w = document.createTreeWalker(p, NodeFilter.SHOW_ELEMENT); let n;
        while ((n = w.nextNode())) {
          const cs = getComputedStyle(n); const z = parseInt(cs.zIndex, 10);
          if (cs.position === "static" || Number.isNaN(z) || z >= 0) continue;
          const bears = /^(IMG|SVG|CANVAS|VIDEO)$/i.test(n.tagName) || [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) || !!n.querySelector("img,svg,canvas,video") || (n.textContent || "").trim().length > 0;
          if (bears) over.push(n.tagName.toLowerCase() + "." + String(n.className).slice(0, 30) + " z=" + z);
        }
      }
      return { n: parents.length, rows, over: [...new Set(over)].slice(0, 6), overCount: over.length };
    })()`);
    const bad = (f) => d.rows.filter((r) => !f(r)).length;
    const num = (r) => parseInt(r.z, 10);
    return [
      { name: "dust-parents-found", pass: d.n > 0, detail: `${d.n} elements with section/footer/.dust` },
      { name: "pseudo-z-index-negative", pass: bad((r) => num(r) < 0) === 0, detail: `${bad((r) => num(r) < 0)} of ${d.n} have ::before z-index >= 0 or auto. sample z=${d.rows.slice(0, 3).map((r) => r.z)}` },
      { name: "parent-isolated", pass: bad((r) => r.isolation === "isolate") === 0, detail: `${bad((r) => r.isolation === "isolate")} of ${d.n} parents are not isolation:isolate` },
      { name: "pseudo-generated-and-absolute", pass: bad((r) => r.content !== "none" && r.content !== "normal" && r.position === "absolute") === 0, detail: `${bad((r) => r.content !== "none" && r.position === "absolute")} of ${d.n} miss the generated absolute ::before` },
      { name: "edge-fade-mask", pass: bad((r) => r.mask) === 0, detail: `${bad((r) => r.mask)} of ${d.n} have no mask-image on ::before` },
      { name: "no-content-behind-dust", pass: d.overCount === 0, detail: d.overCount ? `${d.overCount} content-bearing positioned descendants with z-index < 0: ${d.over.join(" | ")}` : "none" },
    ];
  },
};

/* ===== task 2: active link on the real page (measurement, not logic) ===== */
CHECKS.activeLink = {
  routes: ["/"],
  widths: [1024, 1280, 1440],
  async run(ctx) {
    const out = [];
    const exists = await ctx.eval(`["features","meetings","pricing","faq"].map((id) => [id, !!document.getElementById(id)])`);
    out.push({ name: "section-ids-present", pass: exists.every(([, e]) => e), detail: JSON.stringify(exists) });
    const active = () => ctx.eval(`[...document.querySelectorAll('nav[aria-label="Main"] a[aria-current="page"]')].map((a) => a.textContent.trim())`);
    await ctx.scrollTo(0);
    out.push({ name: "at-top-is-Home", pass: JSON.stringify(await active()) === JSON.stringify(["Home"]), detail: JSON.stringify(await active()) });
    const want = { features: "Features", meetings: "Meetings", pricing: "Pricing", faq: "FAQ" };
    for (const id of Object.keys(want)) {
      // put the top of the section 120px below the top of the window: it is above the 35% reading line
      await ctx.scrollTo(await ctx.eval(`(() => { const el = document.getElementById(${JSON.stringify(id)}); return el ? Math.max(0, el.getBoundingClientRect().top + window.scrollY - 120) : 0; })()`));
      const a = await active();
      out.push({ name: `reading-${id}`, pass: JSON.stringify(a) === JSON.stringify([want[id]]), detail: `active=${JSON.stringify(a)} expected=["${want[id]}"]` });
    }
    return out;
  },
};

/* ===== task 2: navbar (bug conditions 1.2.x) ===== */
const NAV_BOXES = `(() => {
  const L = window.__lc;
  const nav = document.querySelector('nav[aria-label="Main"]');
  if (!nav) return null;
  const home = [...nav.querySelectorAll("a")].find((a) => a.textContent.trim() === "Home");
  const links = home && home.parentElement;
  const logo = nav.querySelector('a[aria-label="Juskoe home"]');
  const signin = nav.querySelector('a[href="/login"]');
  const dl = nav.querySelector("a.btn");
  const one = (el) => ({ box: L.box(el), visible: L.visible(el), text: el ? el.textContent.trim().slice(0, 20) : null });
  return { nav: L.box(nav), shell: nav.getAttribute("data-scrolled"), logo: one(logo), links: one(links), signin: one(signin), download: one(dl),
    linkItems: links ? [...links.querySelectorAll("a")].map((a) => ({ t: a.textContent.trim(), box: L.box(a) })) : [] };
})()`;

CHECKS.navbar = {
  routes: ["/"],
  async run(ctx) {
    const out = [];
    await ctx.scrollTo(200);
    const n = await ctx.eval(NAV_BOXES);
    if (!n) return [{ name: "nav-present", pass: false, detail: "nav[aria-label=Main] not found" }];
    const fmt = (b) => (b ? `(${b.x},${b.y})-(${b.r},${b.b})` : "none");
    const info = `scrolled=${n.shell} signin=${fmt(n.signin.box)} visible=${n.signin.visible} links=${fmt(n.links.box)} download=${fmt(n.download.box)} text="${n.download.text}"`;
    out.push({ name: "scrolled-state", pass: n.shell === "true", detail: `data-scrolled=${n.shell}` });
    const pair = (name, a, b) => {
      const o = ctx.overlap(a.box, b.box);
      out.push({ name, pass: !o && a.visible !== undefined, detail: o ? `overlap ${o.ox}px x ${o.oy}px. ${info}` : "disjoint" });
    };
    out.push({ name: "signin-visible", pass: n.signin.visible && n.signin.box && n.signin.box.r <= ctx.inner.iw, detail: info });
    if (n.signin.visible && n.links.visible) pair("signin-vs-links", n.signin, n.links);
    if (n.signin.visible && n.download.visible) pair("signin-vs-download", n.signin, n.download);
    if (n.logo.visible && n.links.visible) pair("logo-vs-links", n.logo, n.links);
    if (n.links.visible && n.download.visible) pair("links-vs-download", n.links, n.download);
    // which individual link does Sign in land on?
    if (n.signin.visible) {
      const hit = n.linkItems.filter((l) => ctx.overlap(n.signin.box, l.box)).map((l) => l.t);
      out.push({ name: "signin-vs-each-link", pass: hit.length === 0, detail: hit.length ? `Sign in covers: ${hit.join(", ")}` : "none" });
    }
    return out;
  },
};

/* ===== task 18: Key Features plays the Grammar demo, then the AI demo, one after another ===== */
CHECKS.demoSequence = {
  routes: ["/"],
  widths: [1440],
  async run(ctx) {
    await ctx.eval(`document.getElementById("key-features").scrollIntoView({ block: "center", behavior: "instant" })`);
    await ctx.sleep(600);
    const seen = [];
    const t0 = Date.now();
    while (Date.now() - t0 < 26000) {
      const s = await ctx.eval(`(() => { const d = document.querySelector("#mode-panel [data-demo]"); const tab = document.querySelector('[role=tab][aria-selected=true]'); return d ? d.getAttribute("data-demo") + ":" + d.getAttribute("data-step") + " tab=" + (tab && tab.textContent) : "none tab=" + (tab && tab.textContent); })()`);
      if (seen[seen.length - 1] !== s) seen.push(s);
      if (seen.some((x) => x.startsWith("ai:3"))) break;
      await ctx.sleep(250);
    }
    const order = seen.filter((x) => !x.startsWith("none")).map((x) => x.split(" ")[0]).filter((x, k, a) => a[k - 1] !== x); // collapse repeats (the tab changes while the last frame is still showing)
    const want = ["grammar:0", "grammar:1", "grammar:2", "grammar:3", "ai:0", "ai:1", "ai:2", "ai:3"];
    const fits = JSON.stringify(order) === JSON.stringify(want);
    return [{ name: "grammar-then-ai-in-order", pass: fits, detail: `seen ${JSON.stringify(seen)}` }];
  },
};

/* ===== demo status pill: the label of every step must show in full (no ellipsis), and the pill must stay inside its card ===== */
CHECKS.demoPill = {
  routes: ["/modes/ai"],
  widths: [375],
  async run(ctx) {
    await ctx.eval(`document.querySelector("[data-demo]").scrollIntoView({ block: "center", behavior: "instant" })`);
    const seen = {};
    const t0 = Date.now();
    while (Date.now() - t0 < 24000) {
      const s = await ctx.eval(`(() => {
        const d = document.querySelector("[data-demo]"); if (!d) return null;
        const t = d.querySelector("[data-orb-dock] span.truncate"); if (!t) return null;
        const pill = t.parentElement, card = d.getBoundingClientRect(), pr = pill.getBoundingClientRect();
        return { label: t.textContent.trim(), step: d.getAttribute("data-step"), clipped: t.scrollWidth > t.clientWidth + 0.5, text: Math.round(t.scrollWidth), box: Math.round(t.clientWidth), pill: Math.round(pr.width), inside: pr.left >= card.left - 0.5 && pr.right <= card.right + 0.5 };
      })()`);
      if (s && s.label && !seen[s.label]) {
        seen[s.label] = s;
        await ctx.sleep(450); // let the 300ms fade-in finish, then take the picture
        const img = await ctx.win.webContents.capturePage();
        const safe = s.label.replace(/\W+/g, "_");
        fs.writeFileSync(path.join(OUT, `demopill-${ctx.w}-${safe}.png`), img.toPNG());
      }
      if (seen["Done"]) break;
      await ctx.sleep(120);
    }
    const out = [];
    for (const want of ["Listening", "Processing", "Pasting", "Done"]) {
      const s = seen[want];
      out.push({ name: `pill-${want.replace(/\W+/g, "-")}`, pass: !!s && !s.clipped && s.inside, detail: s ? `text ${s.text}px in box ${s.box}px, pill ${s.pill}px, clipped=${s.clipped}, inside card=${s.inside}` : "label never seen" });
    }
    return out;
  },
};


/* ===== Key Features demos: the window shows all its content, and the whole demo fits inside its lavender panel ===== */
CHECKS.demoFit = {
  routes: ["/", "/modes/ai", "/modes/grammar"],
  async run(ctx) {
    const out = [];
    const measure = `(() => {
      const d = document.querySelector("[data-demo]"); if (!d) return null;
      const frame = d.firstElementChild, panel = d.closest('[class*="rounded-[30px]"]') || d.closest('[class*="rounded-[32px]"]');
      const dock = d.querySelector("[data-orb-dock]"), fr = frame.getBoundingClientRect(), dr = dock.getBoundingClientRect(), pr = panel.getBoundingClientRect();
      const cs = getComputedStyle(panel), padB = parseFloat(cs.paddingBottom) || 0;
      return { kind: d.getAttribute("data-demo"), content: frame.scrollHeight, box: frame.clientHeight, dockBottom: Math.round(dr.bottom), panelInner: Math.round(pr.bottom - padB), frameBottom: Math.round(fr.bottom) };
    })()`;
    const tabs = ctx.route === "/" ? ["Grammar", "AI mode"] : [null];
    for (const tab of tabs) {
      if (ctx.route === "/") {
        await ctx.eval(`document.querySelector("#modes, section[aria-label*='Every mode'], [role=tablist]").scrollIntoView({ block: "center", behavior: "instant" })`);
        await ctx.eval(`[...document.querySelectorAll('[role=tab]')].find((b) => b.textContent.trim() === ${JSON.stringify(tab)}).click()`);
      } else await ctx.eval(`document.querySelector("[data-demo]").scrollIntoView({ block: "center", behavior: "instant" })`);
      await ctx.sleep(1500);
      const seen = new Set();
      for (let k = 0; k < 4; k++) {
        const m = await ctx.eval(measure);
        if (m) out.push({ name: `fit-${ctx.route === "/" ? "kf-" : ""}${m.kind}-${k}`, pass: m.content <= m.box + 1 && m.dockBottom <= m.panelInner + 1, detail: `window content ${m.content} in ${m.box}, dock bottom ${m.dockBottom} panel inner bottom ${m.panelInner}` });
        await ctx.sleep(3100);
      }
    }
    return out;
  },
};

/* ===== hero: every Gmail email fits its body box once pasted (the loop shows six examples, so it watches for about 2.5 minutes) ===== */
CHECKS.heroFit = {
  routes: ["/"],
  async run(ctx) {
    await ctx.scrollTo(0);
    const seen = new Map();
    const t0 = Date.now();
    while (Date.now() - t0 < 150000) {
      const m = await ctx.eval(`(() => {
        const h = document.querySelector("[data-hero-kind]"); if (!h || h.getAttribute("data-hero-step") !== "3") return null;
        const p = h.querySelector('[aria-label="Email body"]');
        if (p) { const box = p.parentElement; return { id: "gmail:" + p.textContent.slice(0, 24), over: Math.round(p.offsetHeight + 20 - box.clientHeight) }; }
        const w = h.querySelector('[aria-label="Antigravity"]'); if (w) return { id: "antigravity", over: Math.max(0, w.scrollHeight - w.clientHeight) };
        return null;
      })()`);
      if (m && !seen.has(m.id)) seen.set(m.id, m.over);
      await ctx.sleep(900);
    }
    return [...seen].map(([id, over]) => ({ name: "hero-fit-" + id.replace(/\W+/g, "-"), pass: over <= 0, detail: "overflow " + over + "px" }));
  },
};
/* ===== testimonials heading: 2 or 3 lines at 1440, no overlap between the heading column and the cards, no horizontal scroll ===== */
CHECKS.testimonials = {
  routes: ["/"],
  async run(ctx) {
    await ctx.eval(`document.querySelector("section.testimonials").scrollIntoView({ block: "center", behavior: "instant" })`);
    await ctx.sleep(1800);
    const m = await ctx.eval(`(() => {
      const g = document.querySelector(".testi-grid"), h = g.querySelector("h2"), cs = getComputedStyle(h);
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.1;
      // layout boxes (offset*) ignore the resting tilt of the cards, which would otherwise make their bounding boxes overlap
      const items = [...g.children].map((e) => ({ n: e.className.match(/testi-\\w+/)?.[0] || e.tagName, l: e.offsetLeft, t: e.offsetTop, r: e.offsetLeft + e.offsetWidth, b: e.offsetTop + e.offsetHeight }));
      const hit = [];
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], b = items[j]; if (a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5) hit.push(a.n + "x" + b.n); }
      const mid = g.querySelector(".testi-mid");
      const d = document.documentElement;
      return { lines: Math.round(h.getBoundingClientRect().height / lh), h2w: Math.round(h.getBoundingClientRect().width), fs: cs.fontSize, midW: mid.offsetWidth, hit, sw: d.scrollWidth, cw: d.clientWidth };
    })()`);
    const out = [
      { name: "testimonials-no-overlap", pass: m.hit.length === 0, detail: `overlaps: ${JSON.stringify(m.hit)} midWidth=${m.midW}` },
      { name: "testimonials-no-horizontal-scroll", pass: m.sw <= m.cw, detail: `scrollWidth=${m.sw} clientWidth=${m.cw}` },
    ];
    if (ctx.w >= 1024) out.push({ name: "testimonials-heading-2-or-3-lines", pass: m.lines >= 2 && m.lines <= 3, detail: `lines=${m.lines} heading width=${m.h2w} font-size=${m.fs}` });
    else out.push({ name: "testimonials-heading-lines (info)", pass: true, detail: `lines=${m.lines} heading width=${m.h2w} font-size=${m.fs}` });
    return out;
  },
};

/* ===== task 13.8: the static desktop hand-off page still relays tokens and still shows its error state ===== */
CHECKS.staticHandoff = {
  routes: ["/auth/callback/"],
  widths: [1024],
  async run(ctx) {
    const out = [];
    const wc = ctx.win.webContents;
    const origin = new URL(wc.getURL()).origin;
    const seen = [];
    // Electron versions differ in which event reports a script-initiated navigation, so listen to all three; nothing is blocked
    // (the relay port is closed, so the load simply fails and the page stays as it is).
    const onNav = (a, b) => {
      const url = typeof a === "string" ? a : (a && a.url) || (typeof b === "string" ? b : "");
      if (url && url.includes("localhost:47831") && !seen.includes(url)) seen.push(url);
    };
    const events = ["will-navigate", "will-frame-navigate", "did-start-navigation"];
    for (const ev of events) wc.on(ev, onNav);
    try {
      // with tokens: the inline script must navigate to the local relay (the navigation is intercepted, nothing leaves the machine)
      await ctx.win.loadURL("about:blank"); // a hash-only change would not reload the page, so its script would not run again
      try {
        await ctx.win.loadURL(`${origin}/auth/callback/#access_token=AAA&refresh_token=BBB`);
      } catch (e) {
        // loadURL rejects with ERR_ABORTED when the page navigates away by itself, which is exactly what is being tested
        const m = String((e && e.message) || e);
        const hit = m.match(/'(http:\/\/localhost:47831[^']*)'/);
        if (hit && !seen.includes(hit[1])) seen.push(hit[1]);
        else if (!hit) throw e;
      }
      await ctx.sleep(800);
      const want = "http://localhost:47831/auth-complete?access_token=AAA&refresh_token=BBB";
      out.push({ name: "tokens-relayed-to-localhost-47831", pass: seen.includes(want), detail: `navigations seen: ${JSON.stringify(seen)}` });
      // without tokens: the error state is shown and nothing is relayed
      seen.length = 0;
      await ctx.win.loadURL(`${origin}/auth/callback/`);
      await ctx.sleep(800);
      const t = await ctx.eval(`({ title: document.getElementById("t").textContent, cls: document.getElementById("t").className, spinnerHidden: document.getElementById("sp").style.display === "none", font: getComputedStyle(document.body).fontFamily.slice(0, 20), bg: getComputedStyle(document.body).backgroundColor, radius: getComputedStyle(document.querySelector(".card")).borderRadius })`);
      out.push({ name: "missing-tokens-shows-error", pass: t.title === "No Authentication Data" && t.cls === "err" && t.spinnerHidden && seen.length === 0, detail: JSON.stringify(t) });
      out.push({ name: "uses-redesign-tokens", pass: /Switzer/.test(t.font) && t.radius === "32px", detail: `font=${t.font} radius=${t.radius}` });
    } finally {
      for (const ev of events) wc.removeListener(ev, onNav);
    }
    return out;
  },
};

/* ---------- runner ---------- */
const results = [];
function record(check, route, w, r) {
  const entry = { check, route, width: w, name: r.name, pass: !!r.pass, detail: r.detail || "" };
  results.push(entry);
  console.log(`${entry.pass ? "PASS" : "FAIL"} [${check}:${r.name}] ${route} @${w} ${entry.detail}`);
}

async function run() {
  if (flag("list")) {
    console.log("checks:", Object.keys(CHECKS).join(", ") || "(none)");
    app.exit(0);
    return;
  }
  for (const n of checkNames) if (!CHECKS[n]) throw new Error(`unknown check "${n}". Available: ${Object.keys(CHECKS).join(", ") || "(none)"}`);
  if (!fs.existsSync(path.join(DIST, "index.html"))) throw new Error("website/dist is missing. Run `npm run build` in website first.");
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  await app.whenReady();

  for (const w of widths) {
    const h = heights[w] || 900;
    const win = new BrowserWindow({ width: w, height: h, useContentSize: true, show: true, x: 0, y: 0, webPreferences: { backgroundThrottling: false } });
    const wc = win.webContents;
    wc.on("console-message", (_e, level, msg) => { if (level >= 3) console.log(`[console ${w}]`, String(msg).slice(0, 160)); });
    if (reduce) {
      await win.loadURL("about:blank");
      if (!wc.debugger.isAttached()) wc.debugger.attach("1.3");
      await wc.debugger.sendCommand("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    }
    const evalJs = (js) => wc.executeJavaScript(js, true); // results must be structured-cloneable (no functions)

    for (const route of routes) {
      await win.loadURL(`http://127.0.0.1:${port}${route}`);
      await sleep(waitMs);
      await evalJs(`${PAGE_HELPERS}; undefined`);
      if (scrollTo) { await evalJs(`window.scrollTo(0, ${scrollTo})`); await sleep(1200); }
      const inner = await evalJs("({ iw: innerWidth, ih: innerHeight, path: location.pathname, sw: document.documentElement.scrollWidth })");
      if (Math.abs(inner.iw - w) > 1) console.log(`WARN requested width ${w} but innerWidth is ${inner.iw}`);

      const ctx = {
        w, route, win, inner,
        eval: evalJs,
        sleep,
        overlap,
        scrollTo: async (y) => { await evalJs(`window.scrollTo(0, ${y})`); await sleep(1200); },
        rect: (sel) => evalJs(`window.__lc.box(document.querySelector(${JSON.stringify(sel)}))`),
        /** Moves the real mouse over the centre of the first element matching `sel` (scrolls it into view first). */
        // Returns true only when the browser really reports `:hover` on the element (retries a few times, so a pass never rests on a missed hover).
        hover: async (sel) => {
          win.focus();
          for (let attempt = 0; attempt < 4; attempt++) {
            const c = await evalJs(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; el.scrollIntoView({ block: "center", behavior: "instant" }); const b = el.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; })()`);
            if (!c) return false;
            await sleep(150);
            wc.sendInputEvent({ type: "mouseMove", x: c.x - 4, y: c.y - 4 });
            wc.sendInputEvent({ type: "mouseMove", x: c.x, y: c.y });
            await sleep(700);
            if (await evalJs(`!!document.querySelector(${JSON.stringify(sel)}).matches(":hover")`)) return true;
          }
          return false;
        },
        unhover: async () => { wc.sendInputEvent({ type: "mouseMove", x: 1, y: 1 }); await sleep(500); },
      };

      for (const name of checkNames) {
        const check = CHECKS[name];
        if (check.routes && !check.routes.includes(route)) continue;
        if (check.widths && !check.widths.includes(w)) continue;
        try {
          const out = await check.run(ctx);
          for (const r of out || []) record(name, route, w, r);
        } catch (e) {
          record(name, route, w, { name: "harness-error", pass: false, detail: String(e && e.message || e) });
        }
      }

      if (shots) {
        const tag = route.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home";
        const img = await wc.capturePage();
        fs.writeFileSync(path.join(OUT, `layout-${tag}-${w}${scrollTo ? "-s" + scrollTo : ""}${reduce ? "-reduced" : ""}.png`), img.toPNG());
      }
      console.log(`LOADED ${route} @${w} -> ${inner.path} (innerWidth ${inner.iw}, scrollWidth ${inner.sw})`);
    }
    win.destroy();
  }

  const failed = results.filter((r) => !r.pass);
  fs.writeFileSync(path.join(OUT, "layout-check-result.json"), JSON.stringify({ when: new Date().toISOString(), argv, total: results.length, failed: failed.length, results }, null, 2));
  console.log(`SUMMARY assertions=${results.length} failed=${failed.length}`);
  server.close();
  app.exit(failed.length ? 1 : 0);
}

run().catch((e) => {
  console.error("HARNESS ERROR", e);
  server.close();
  app.exit(2);
});

