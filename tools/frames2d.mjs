// Look at chosen moments of the 2D reel: node tools/frames2d.mjs OUTDIR 0.5 1.2 3 ...
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs";
const [dir, ...times] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") }), chromiumOptions = { gl: "angle" }, inputProps = { sound: null, words: true };
const browser = await openBrowser("chrome", { chromiumOptions }), composition = await selectComposition({ serveUrl, id: "rocket2d", inputProps, puppeteerInstance: browser, chromiumOptions });
const t0 = Date.now(); let i = 0;
await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (i < times.length) { const t = times[i++]; await renderStill({ serveUrl, composition, inputProps, puppeteerInstance: browser, chromiumOptions, frame: Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps)), output: path.join(dir, `f${t}.png`), onBrowserLog: (l) => { if (l.type === "error") console.log(l.text.slice(0, 600)); } }); } }));
console.log("frames", times.length, ((Date.now() - t0) / 1000).toFixed(1) + "s"); await browser.close({ silent: true });
