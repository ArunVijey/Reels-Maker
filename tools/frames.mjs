// Look at chosen moments of the 3D reel: node tools/frames.mjs OUTDIR PASSES 0.5 1.2 3 ...
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs";
const [dir, passes, ...times] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const chromiumOptions = { gl: "angle" }, inputProps = { passes: Number(passes), sound: null, words: true };
const browser = await openBrowser("chrome", { chromiumOptions });
const composition = await selectComposition({ serveUrl, id: "rocket", inputProps, puppeteerInstance: browser, chromiumOptions });
const t0 = Date.now(); let i = 0;
await Promise.all([0, 1, 2].map(async () => { while (i < times.length) { const t = times[i++]; await renderStill({ serveUrl, composition, inputProps, puppeteerInstance: browser, chromiumOptions, frame: Math.round(t * composition.fps), output: path.join(dir, `f${t}.png`), timeoutInMilliseconds: 110000, onBrowserLog: (l) => { if (l.type === "error" || /THREE|shader/i.test(l.text)) console.log(l.text.slice(0, 600)); } }); } }));
console.log("frames", times.length, ((Date.now() - t0) / 1000).toFixed(1) + "s"); await browser.close({ silent: true });
