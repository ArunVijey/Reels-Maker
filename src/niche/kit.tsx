import type { CSSProperties, ReactNode } from "react";
import { createContext, useContext, useEffect, useState } from "react";
import { AbsoluteFill, Easing, Img, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/NanumPenScript";

export const { fontFamily: HAND } = loadFont("normal", { subsets: ["latin"] });

/** Each reel is two inks on coloured paper. */
export const INKS = {
  hook: { paper: "#B9D3F4", ink: "#141E52", spot: "#FF3B77", white: "#FFFFFF" },
  mistake: { paper: "#CBE2BD", ink: "#0E2C22", spot: "#FF5B1F", white: "#FFFFFF" },
  history: { paper: "#F6B3C0", ink: "#540E32", spot: "#0B8A86", white: "#FFFFFF" },
  ai: { paper: "#FFD23E", ink: "#1E1D24", spot: "#2746FF", white: "#FFFFFF" },
};

/* ---------- time ---------- */
export type SceneTime = { start: number; end: number; words: { w: string; t: number }[] };
export const SceneContext = createContext<SceneTime | null>(null);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** t = seconds since this scene began; at("word") = when that word is spoken, on the same clock. */
export const useScene = () => {
  const s = useContext(SceneContext)!;
  const { fps } = useVideoConfig();
  const at = (name: string, index = 0) => {   // "a#1" means the second "a"
    const [word, n] = name.split("#"), nth = n ? Number(n) : index;
    const hits = s.words.filter((w) => norm(w.w) === norm(word));
    if (!hits[nth]) throw new Error(`"${word}" is not spoken in: ${s.words.map((w) => w.w).join(" ")}`);
    return hits[nth].t - s.start;
  };
  return { t: useCurrentFrame() / fps - s.start, dur: s.end - s.start, at, words: s.words, start: s.start };
};
export const out = Easing.bezier(0.16, 1, 0.3, 1);
export const inn = Easing.bezier(0.6, 0, 0.9, 0.4);
export const go = (t: number, from: number, to: number, a: number, b: number, easing: (n: number) => number = out) =>
  interpolate(t, [from, to], [a, b], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });
/** Steady pseudo-random number, 0 to 1. */
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- type ---------- */
const face = typeof FontFace === "undefined" ? null : new FontFace("Anybody", `url(${staticFile("Anybody.ttf")})`, { weight: "100 900", stretch: "50% 150%" });
let ready = false;
const loading = face?.load().then((f) => { (document.fonts as unknown as Set<FontFace>).add(f); ready = true; });
const widths = new Map<string, number>();
const measure = (text: string, wdth: number, wght: number) => {
  const key = `${text}|${wdth}|${wght}`;
  if (!widths.has(key)) {
    const s = document.createElement("span");
    s.textContent = text;
    s.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${wght} 200px Anybody;font-stretch:${wdth}%;letter-spacing:-0.02em`;
    document.body.appendChild(s);
    widths.set(key, s.offsetWidth / 200);
    s.remove();
  }
  return widths.get(key)!;
};

/** One line of type stretched to fill `width` exactly: the letters change shape, they are not squashed.
 *  With `times`, each word is stamped on at its moment. */
export const Line = ({ children, width, size, weight = 800, times, t = 0, style }: { children: string; width: number; size: number; weight?: number; times?: number[]; t?: number; style?: CSSProperties }) => {
  const [ok, setOk] = useState(ready);
  const [handle] = useState(() => (ready ? null : delayRender("type")));
  useEffect(() => { loading?.then(() => { setOk(true); if (handle !== null) continueRender(handle); }); }, [handle]);
  if (!ok) return null;
  let lo = 50, hi = 150, px = size;
  const thin = measure(children, 50, weight);
  if (thin * px > width) px = width / thin;
  for (let n = 0; n < 9; n++) { const mid = (lo + hi) / 2; if (measure(children, mid, weight) * px > width) hi = mid; else lo = mid; }
  const wdth = Math.round(lo * 4) / 4;
  if (wdth > 149) px = Math.min(width / measure(children, 150, weight), size * 1.6);
  return (
    <div style={{ fontFamily: "Anybody", fontWeight: weight, fontStretch: `${wdth}%`, fontSize: px, letterSpacing: "-0.02em", lineHeight: 0.86, whiteSpace: "pre", ...style }}>
      {times ? children.split(" ").map((w, n) => (
        <span key={n}>{n > 0 && " "}<span style={{ display: "inline-block", visibility: t >= times[n] - 0.02 ? "visible" : "hidden", transform: `scale(${go(t, times[n] - 0.02, times[n] + 0.12, 1.09, 1)})` }}>{w}</span></span>
      )) : children}
    </div>
  );
};

/** A phrase as one solid block, each word stamped on as it is spoken. Each entry is [text, height].
 *  `after` skips the spoken words before that one; `until` hides the block when that word is spoken. */
export const Block = ({ lines, x = 90, y = 250, width = 900, color, gap = 16, after, until, style }: { lines: [string, number][]; x?: number; y?: number; width?: number; color: string; gap?: number; after?: string; until?: string; style?: CSSProperties }) => {
  const { t, words, start, at } = useScene();
  let p = after ? words.findIndex((w) => norm(w.w) === norm(after)) : 0;
  const times = lines.map(([text]) => text.split(" ").map((w) => {
    while (p < words.length && norm(words[p].w) !== norm(w)) p++;
    if (p >= words.length) throw new Error(`"${w}" (${text}) is not spoken in: ${words.map((q) => q.w).join(" ")}`);
    return words[p++].t - start;
  }));
  if (until && t >= at(until) - 0.06) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width, color, display: "flex", flexDirection: "column", gap, ...style }}>
      {lines.map(([text, s], n) => <Line key={n} width={width} size={s} times={times[n]} t={t}>{text}</Line>)}
    </div>
  );
};

/* ---------- pictures ---------- */
export const Asset = ({ name, x, y, h, rot = 0, style }: { name: string; x: number; y: number; h: number; rot?: number; style?: CSSProperties }) => (
  <Img src={staticFile(`assets/${name}.png`)} style={{ position: "absolute", left: x, top: y, height: h, transform: `rotate(${rot}deg)`, ...style }} />
);
export const Sheet = ({ color, children }: { color: string; children?: ReactNode }) => (
  <AbsoluteFill style={{ background: color, overflow: "hidden" }}>{children}</AbsoluteFill>
);
export const Art = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", ...style }}>{children}</svg>
);
export const Box = ({ x, y, w, h, color, style, children }: { x: number; y: number; w: number; h: number; color?: string; style?: CSSProperties; children?: ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: color, ...style }}>{children}</div>
);
