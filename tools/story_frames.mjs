// Look at chosen moments of the parking story: node tools/story_frames.mjs OUTDIR 0 1.2 3 ...   (STORY=NAME in front for another story)
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs";
const [dir, ...times] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") }), name = process.env.STORY, inputProps = name ? { name, sound: false, data: null, look: process.env.LOOK ?? "captions" } : { sound: null };
const browser = await openBrowser("chrome"), composition = await selectComposition({ serveUrl, id: name ? "story" : "parkour", inputProps, puppeteerInstance: browser });
let i = 0;
await Promise.all([0, 1, 2, 3].map(async () => { while (i < times.length) { const t = times[i++]; await renderStill({ serveUrl, composition, inputProps, puppeteerInstance: browser, frame: Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps)), output: path.join(dir, `f${t}.png`) }); } }));
console.log("frames", times.length, "of", composition.durationInFrames); await browser.close({ silent: true });
