/*
 * Screenshot helper (local use only). Serves ./dist with SPA fallback and captures the page
 * with Electron at several widths, scrolling through the page.
 *
 *   Remove-Item Env:ELECTRON_RUN_AS_NODE
 *   & A:\juskoe\node_modules\electron\dist\electron.exe scripts\shot.cjs [route] [widths comma list] [maxShots]
 *
 * Output: A:\juskoe\.cache\site-<route>-<width>-<n>.png
 */
const { app, BrowserWindow } = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");

const DIST = path.resolve(__dirname, "..", "dist");
const OUT = path.resolve(__dirname, "..", "..", ".cache");
const route = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "/";
const widths = (process.argv[3] || "1440,768,375").split(",").map(Number);
const maxShots = Number(process.argv[4] || 14);
const heights = { 1440: 900, 1024: 800, 768: 1024, 375: 812 };
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon", ".jpg": "image/jpeg", ".json": "application/json", ".txt": "text/plain", ".avif": "image/avif" };

app.on("window-all-closed", () => {});
app.commandLine.appendSwitch("force-device-scale-factor", "1");
app.commandLine.appendSwitch("ignore-gpu-blocklist");
app.commandLine.appendSwitch("enable-webgl");

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  let file = path.join(DIST, p);
  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    const idx = path.join(file, "index.html");
    file = fs.existsSync(idx) && p.startsWith("/checkout") ? idx : path.join(DIST, "index.html");
  }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => server.listen(4173, "127.0.0.1", r));
  await app.whenReady();
  const tag = route.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home";
  for (const w of widths) {
    const h = heights[w] || 900;
    const win = new BrowserWindow({ width: w, height: h, useContentSize: true, show: true, x: 0, y: 0, webPreferences: { backgroundThrottling: false } });
    win.webContents.on("console-message", (_e, level, msg) => {
      if (level >= 2) console.log(`[console ${w}]`, msg.slice(0, 200));
    });
    if (process.env.NOGL || process.env.REDUCE) await win.loadURL("about:blank");
    if (process.env.NOGL) {
      if (!win.webContents.debugger.isAttached()) win.webContents.debugger.attach("1.3");
      await win.webContents.debugger.sendCommand("Page.addScriptToEvaluateOnNewDocument", { source: "const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); };" });
    }
    if (process.env.REDUCE) {
      if (!win.webContents.debugger.isAttached()) win.webContents.debugger.attach("1.3");
      await win.webContents.debugger.sendCommand("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    }
    await win.loadURL(`http://127.0.0.1:4173${route}`);
    await sleep(3500);
    const total = await win.webContents.executeJavaScript("document.documentElement.scrollHeight");
    const overflow = await win.webContents.executeJavaScript("document.documentElement.scrollWidth - document.documentElement.clientWidth");
    console.log(`width ${w}: page height ${total}, horizontal overflow ${overflow}px`);
    if (process.env.EVAL) {
      await win.webContents.executeJavaScript("window.scrollTo(0, document.documentElement.scrollHeight)");
      await sleep(1500);
      const out = await win.webContents.executeJavaScript(process.env.EVAL);
      console.log("EVAL:", JSON.stringify(out));
      win.destroy();
      continue;
    }
    let n = 0;
    for (let y = 0; y < total && n < maxShots; y += Math.round(h * 0.9)) {
      await win.webContents.executeJavaScript(`window.scrollTo(0, ${y})`);
      await sleep(1100);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, `site-${tag}${process.env.REDUCE ? "-reduced" : ""}${process.env.NOGL ? "-nogl" : ""}-${w}-${String(n).padStart(2, "0")}.png`), img.toPNG());
      n++;
    }
    win.destroy();
  }
  server.close();
  app.quit();
}

run().catch((e) => {
  console.error(e);
  server.close();
  app.exit(1);
});





