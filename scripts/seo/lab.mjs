// Lab measurements and behaviour checks with a throwaway headless Chrome profile.
// Usage: node lab-check.mjs <base_url> <out_dir> <profile_dir> [runs]
// Nothing is submitted and no account is used.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [base, out, profile, runsArg] = process.argv.slice(2);
const RUNS = Number(runsArg || 3);
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PATHS = ["/", "/what-we-do/art-for-places/murals/", "/what-we-do/public-art/large-scale-murals/",
  "/what-we-do/art-for-brands/live-painting/", "/what-we-do/art-for-brands/creative-workshops/",
  "/what-we-do/art-for-brands/product-customisation/", "/what-we-do/art-for-brands/brand-activations/",
  "/gcc/", "/saudi-arabia/murals/", "/saudi-arabia/live-painting/", "/qatar/", "/kuwait/"];
// Lab profiles. Mobile: 390x844 at 3x, 4x CPU, ~Fast 4G. Desktop: 1350x940, 40 Mbit.
const PROFILES = {
  mobile: { metrics: { width: 390, height: 844, deviceScaleFactor: 3, mobile: true }, cpu: 4, net: { latency: 150, downloadThroughput: (9 * 1e6) / 8, uploadThroughput: (1.5 * 1e6) / 8 } },
  desktop: { metrics: { width: 1350, height: 940, deviceScaleFactor: 1, mobile: false }, cpu: 1, net: { latency: 40, downloadThroughput: (40 * 1e6) / 8, uploadThroughput: (10 * 1e6) / 8 } },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(join(out, "screens"), { recursive: true });

const PORT = 9333;
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: "ignore" });

async function target() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error("Chrome did not start");
}

const ws = new WebSocket(await target());
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
let listeners = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); }
  else for (const l of listeners) l(m);
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const n = ++id;
  const timer = setTimeout(() => reject(new Error(method + " timed out")), 90000);
  pending.set(n, (m) => { clearTimeout(timer); m.error ? reject(new Error(method + ": " + m.error.message)) : resolve(m.result); });
  ws.send(JSON.stringify({ id: n, method, params }));
});
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;

for (const domain of ["Page", "Runtime", "Network", "Log"]) await send(domain + ".enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: `
  window.__m = { lcp: 0, lcpEl: "", shifts: [], long: [] };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { __m.lcp = e.startTime; const x = e.element; __m.lcpEl = x ? x.tagName.toLowerCase() + " " + (x.currentSrc || x.textContent || "").trim().slice(0, 90) : e.url || ""; } }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) __m.shifts.push([e.startTime, e.value]); }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) __m.long.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true });
` });

const COLLECT = `(async () => {
  const nav = performance.getEntriesByType("navigation")[0];
  const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime || 0;
  let cls = 0, win = 0, start = 0, last = 0;
  for (const [t, v] of __m.shifts) { if (t - last > 1000 || t - start > 5000) { win = 0; start = t; } win += v; last = t; cls = Math.max(cls, win); }
  const tbt = __m.long.filter(([t]) => t > fcp).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
  return { ttfb: Math.round(nav.responseStart), fcp: Math.round(fcp), lcp: Math.round(__m.lcp), lcpElement: __m.lcpEl, cls: +cls.toFixed(3), tbt: Math.round(tbt), load: Math.round(nav.loadEventEnd) };
})()`;

const CHECKS = `(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
  await new Promise((r) => setTimeout(r, 1500));
  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { return JSON.parse(s.textContent); } catch { return "PARSE_ERROR"; } });
  const cta = [...document.querySelectorAll('main a[href*="/discuss-a-project"]')].map((a) => a.getAttribute("href"));
  return {
    h1: document.querySelectorAll("h1").length,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    brokenImages: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc),
    imagesNoAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
    videos: document.querySelectorAll("video").length,
    mainCtas: cta.length, ctaTargets: [...new Set(cta)],
    jsonLdBlocks: ld.length, jsonLdErrors: ld.filter((x) => x === "PARSE_ERROR").length,
    words: document.querySelector("main")?.innerText.split(/\\s+/).filter(Boolean).length || 0,
  };
})()`;

async function visit(url, profileName, withChecks) {
  const p = PROFILES[profileName];
  await send("Page.navigate", { url: "about:blank" });
  await sleep(200);
  await send("Network.clearBrowserCache");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Emulation.setDeviceMetricsOverride", p.metrics);
  await send("Emulation.setCPUThrottlingRate", { rate: p.cpu });
  await send("Network.emulateNetworkConditions", { offline: false, ...p.net });
  const req = new Map(), errors = [];
  let status = 0, loaded = false;
  listeners = [(m) => {
    const q = m.params || {};
    if (m.method === "Network.responseReceived") { req.set(q.requestId, { type: q.type, url: q.response.url, status: q.response.status, bytes: 0 }); if (q.type === "Document" && !status) status = q.response.status; }
    else if (m.method === "Network.dataReceived") { const r = req.get(q.requestId); if (r) r.bytes += q.encodedDataLength || 0; }
    else if (m.method === "Network.loadingFinished") { const r = req.get(q.requestId); if (r) r.bytes = Math.max(r.bytes, q.encodedDataLength); }
    else if (m.method === "Runtime.exceptionThrown") errors.push(q.exceptionDetails.exception?.description?.split("\n")[0] || q.exceptionDetails.text);
    else if (m.method === "Log.entryAdded" && q.entry.level === "error") errors.push(q.entry.text + " " + (q.entry.url || ""));
    else if (m.method === "Page.loadEventFired") loaded = true;
  }];
  await send("Page.navigate", { url });
  for (let i = 0; i < 300 && !loaded; i++) await sleep(100);
  await sleep(4000);
  const metrics = await evaluate(COLLECT);
  const sum = (f) => Math.round([...req.values()].filter(f).reduce((a, r) => a + r.bytes, 0) / 1024);
  const result = { ...metrics, status, requests: req.size, kbTotal: sum(() => true), kbImages: sum((r) => r.type === "Image"), kbMedia: sum((r) => r.type === "Media"), kbScripts: sum((r) => r.type === "Script"), failed: [...req.values()].filter((r) => r.status >= 400).map((r) => r.status + " " + r.url), errors };
  if (withChecks) {
    const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 60 });
    const name = (new URL(url).pathname.replace(/\//g, "_").replace(/^_|_$/g, "") || "home") + "." + profileName + ".jpg";
    writeFileSync(join(out, "screens", name), Buffer.from(shot.data, "base64"));
    await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await send("Emulation.setCPUThrottlingRate", { rate: 1 });
    result.checks = await evaluate(CHECKS);
  }
  listeners = [];
  return result;
}

const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const rows = [], detail = [];
const save = () => {
  const cols = Object.keys(rows[0] || {});
  const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""').replace(/\s+/g, " ")}"` : String(v));
  writeFileSync(join(out, "performance_baseline.csv"), [cols.join(","), ...rows.map((r) => cols.map((k) => cell(r[k])).join(","))].join("\n") + "\n");
  writeFileSync(join(out, "lab_detail.json"), JSON.stringify(detail, null, 1));
};
try {
  for (const path of (process.env.LAB_PATHS ? process.env.LAB_PATHS.split(",").map((p) => p.replace(/^@/, "/")) : PATHS)) {
    for (const profileName of Object.keys(PROFILES)) {
      const runs = [];
      for (let i = 0; i < RUNS; i++) {
        try { runs.push(await visit(base + path, profileName, i === 0)); }
        catch (e) { console.log("retry", path, profileName, e.message); listeners = []; await sleep(3000); runs.push(await visit(base + path, profileName, i === 0)); }
      }
      const m = (k) => median(runs.map((r) => r[k]));
      const c = runs[0].checks;
      rows.push({ path, profile: profileName, runs: RUNS, status: runs[0].status, ttfb_ms: m("ttfb"), fcp_ms: m("fcp"), lcp_ms: m("lcp"), cls: m("cls"), tbt_ms: m("tbt"), requests: m("requests"), kb_total: m("kbTotal"), kb_images: m("kbImages"), kb_media: m("kbMedia"), kb_scripts: m("kbScripts"), lcp_element: runs[0].lcpElement, h1: c.h1, overflow_x: c.overflowX, broken_images: c.brokenImages.length, images_no_alt: c.imagesNoAlt, videos: c.videos, main_ctas: c.mainCtas, json_ld_errors: c.jsonLdErrors, words: c.words, console_errors: runs[0].errors.length, failed_requests: runs[0].failed.length });
      detail.push({ path, profile: profileName, runs });
      save();
      console.log(path, profileName, "LCP", rows.at(-1).lcp_ms, "CLS", rows.at(-1).cls, "TBT", rows.at(-1).tbt_ms, "KB", rows.at(-1).kb_total);
    }
  }
} finally {
  save();
  chrome.kill();
  ws.close();
}
