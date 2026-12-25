import type { CSSProperties, ReactNode } from "react";
import { useEffect, useState } from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile } from "remotion";
import { loadFont } from "@remotion/google-fonts/NanumPenScript";

export const { fontFamily: HAND } = loadFont("normal", { subsets: ["latin"] });

/** Each reel is two inks on coloured paper. */
export const INKS = {
  hook: { paper: "#B9D3F4", ink: "#141E52", spot: "#FF3B77", white: "#FFFFFF" },
  mistake: { paper: "#CBE2BD", ink: "#0E2C22", spot: "#FF5B1F", white: "#FFFFFF" },
  history: { paper: "#F6B3C0", ink: "#540E32", spot: "#0B8A86", white: "#FFFFFF" },
  ai: { paper: "#FFD23E", ink: "#1E1D24", spot: "#2746FF", white: "#FFFFFF" },
};

const face = typeof FontFace === "undefined" ? null : new FontFace("Anybody", `url(${staticFile("Anybody.ttf")})`, { weight: "100 900", stretch: "50% 150%" });
let ready = false;
const loading = face?.load().then((f) => { document.fonts.add(f); ready = true; });

const widths = new Map<string, number>();
const measure = (text: string, wdth: number, wght: number) => {
  const key = `${text}|${wdth}|${wght}`;
  if (!widths.has(key)) {
    const s = document.createElement("span");
    s.textContent = text;
    s.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${wght} 200px Anybody;font-stretch:${wdth}%;letter-spacing:-0.02em`;
    document.body.appendChild(s);
    widths.set(key, s.offsetWidth / 200); // layout width, so the editor's zoom does not change it
    s.remove();
  }
  return widths.get(key)!;
};

/** One line of type stretched to fill `width` exactly: the letters change shape, they are not squashed. */
export const Line = ({ children, width, size, weight = 800, style }: { children: string; width: number; size: number; weight?: number; style?: CSSProperties }) => {
  const [ok, setOk] = useState(ready);
  const [handle] = useState(() => (ready ? null : delayRender("type")));
  useEffect(() => { loading?.then(() => { setOk(true); if (handle !== null) continueRender(handle); }); }, [handle]);
  if (!ok) return null;
  let lo = 50, hi = 150, px = size;
  if (measure(children, 50, weight) * px > width) px = width / measure(children, 50, weight);
  for (let n = 0; n < 9; n++) { const mid = (lo + hi) / 2; if (measure(children, mid, weight) * px > width) hi = mid; else lo = mid; }
  const wdth = Math.round(lo * 4) / 4;
  if (wdth > 149) px = Math.min(width / measure(children, 150, weight), size * 1.6);
  return (
    <div style={{ fontFamily: "Anybody", fontWeight: weight, fontStretch: `${wdth}%`, fontSize: px, letterSpacing: "-0.02em", lineHeight: 0.86, whiteSpace: "pre", ...style }}>{children}</div>
  );
};

/** A phrase as one solid block. Each entry is [text, height]. */
export const Block = ({ lines, x = 90, y, width = 900, color, gap = 14, style }: { lines: [string, number][]; x?: number; y: number; width?: number; color: string; gap?: number; style?: CSSProperties }) => (
  <div style={{ position: "absolute", left: x, top: y, width, color, display: "flex", flexDirection: "column", gap, ...style }}>
    {lines.map(([t, s], n) => <Line key={n} width={width} size={s}>{t}</Line>)}
  </div>
);

export const Asset = ({ name, x, y, h, rot = 0, style }: { name: string; x: number; y: number; h: number; rot?: number; style?: CSSProperties }) => (
  <Img src={staticFile(`assets/${name}.png`)} style={{ position: "absolute", left: x, top: y, height: h, transform: `rotate(${rot}deg)`, ...style }} />
);

export const Sheet = ({ color, children }: { color: string; children: ReactNode }) => (
  <AbsoluteFill style={{ background: color, overflow: "hidden" }}>{children}</AbsoluteFill>
);
