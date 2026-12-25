import { loadFont as besley } from "@remotion/google-fonts/Besley";
import { loadFont as plex } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as jost } from "@remotion/google-fonts/Jost";
import { useLayoutEffect, useRef, useState, useEffect } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, back, outE } from "../rocket3d/ease";
import { captions } from "../rocket3d/words";
import { T } from "./cues";
import { drawFilm } from "./film";
import { AMBER, NAVY, PAPER, fill, line, poly, type C } from "./pen";
import { Press } from "./press";
import { Stage } from "./stage";

const fonts = [besley("normal", { weights: ["900"], subsets: ["latin"] }), jost("normal", { weights: ["800"], subsets: ["latin"] }), plex("normal", { weights: ["700"], subsets: ["latin"] })];
const LIST = captions(T);
/** Captions on a punch card: the words share the original's place, timing and grouping. */
const caption = (c: C, t: number) => {
  const q = LIST.find((k) => t >= k.from - 0.05 && t < k.to - 0.05); if (!q) return; const p = clamp((t - q.from + 0.05) / 0.2), now = q.words.filter((w) => w.t <= t + 0.04).length - 1, px = 68, gap = 6, pad = 13;
  c.font = `800 ${px}px Jost`; c.textAlign = "left"; c.textBaseline = "alphabetic"; const words = q.words.map((w) => w.w.replace(/\.\.\.$/, "")), wide = words.map((w) => c.measureText(w).width + pad * 2), W = wide.reduce((a, b) => a + b, 0) + gap * (words.length - 1) + 30, H = 108, k = 0.9 + 0.1 * (p >= 1 ? 1 : back(p));
  c.save(); c.translate(540, 1168 + H / 2 + (1 - outE(p)) * 14); c.scale(k, k); const card = (dx: number, dy: number) => poly(c, [[-W / 2 + 24 + dx, -H / 2 + dy], [W / 2 + dx, -H / 2 + dy], [W / 2 + dx, H / 2 + dy], [-W / 2 + dx, H / 2 + dy], [-W / 2 + dx, -H / 2 + 24 + dy]]);
  card(8, 9); fill(c, NAVY); line(c, NAVY, 6); card(0, 0); fill(c, PAPER); line(c, NAVY, 6); let x = -W / 2 + 15;
  words.forEach((w, i) => { if (i === now) { const j = i % 2 ? 1.5 : -1.5; poly(c, [[x + 2, -40 + j], [x + wide[i] - 2, -40 - j], [x + wide[i] - 1, 41 + j], [x + 1, 41 - j]]); fill(c, AMBER); } c.fillStyle = NAVY; c.fillText(w, x + pad, px * 0.335); x += wide[i] + gap; }); c.restore();
};
export type Rocket2DProps = { sound: string | null; words: boolean };
export const Rocket2D = ({ sound, words }: Rocket2DProps) => {
  const frame = useCurrentFrame(), { fps, width, height } = useVideoConfig(), el = useRef<HTMLCanvasElement>(null), kit = useRef<{ press: Press; S: Stage; top: C } | null>(null), [ready, set] = useState(false), [wait] = useState(() => delayRender("fonts"));
  useEffect(() => { Promise.all(fonts.map((f) => f.waitUntilDone())).then(() => Promise.all(["900 40px Besley", "800 40px Jost", "700 40px 'IBM Plex Mono'"].map((f) => document.fonts.load(f)))).then(() => { set(true); continueRender(wait); }); }, [wait]);
  useLayoutEffect(() => {
    if (!ready || !el.current) return;
    if (!kit.current) { const sheet = (alpha: boolean) => { const q = document.createElement("canvas"); q.width = width; q.height = height; return q.getContext("2d", { alpha })!; }; kit.current = { press: new Press(el.current), S: new Stage(sheet(false), sheet(false), width / 1080), top: sheet(true) }; }
    const { press, S, top } = kit.current, t = frame / fps, run = drawFilm(S, t); top.setTransform(1, 0, 0, 1, 0, 0); top.clearRect(0, 0, width, height); top.setTransform(width / 1080, 0, 0, width / 1080, 0, 0); if (words) caption(top, t); press.print([S.c.canvas, S.r.canvas, top.canvas], run);
  }, [ready, frame, fps, width, height, words]);
  return <AbsoluteFill style={{ background: "#14284F" }}><canvas ref={el} width={width} height={height} style={{ width: "100%", height: "100%" }} />{sound && <Audio src={staticFile(sound)} />}</AbsoluteFill>;
};
