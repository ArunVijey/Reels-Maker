import type { CSSProperties } from "react";
import { AbsoluteFill, OffthreadVideo, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/InterTight";
import { PRESS } from "./editorData";

// A laptop in a dark room, drawn with CSS 3D. The screen plays public/editor.mp4.
const { fontFamily } = loadFont("normal", { weights: ["400", "500", "700"], subsets: ["latin"] });
const W = 1920, H = 1080, DECK = 1240;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Screen = ({ sound = false, style }: { sound?: boolean; style?: CSSProperties }) => (
  <OffthreadVideo src={staticFile("editor.mp4")} muted={!sound} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", ...style }} />
);

const rows = [
  ["esc", ..."1234567890-=".split(""), "del"],
  ["tab", ..."QWERTYUIOP[]\\".split("")],
  ["caps", ..."ASDFGHJKL;'".split(""), "return"],
  ["shift", ..."ZXCVBNM,./".split(""), "shift"],
  ["fn", "ctrl", "opt", "cmd", " ", "cmd", "opt", "◂", "▾", "▸"],
];
const flex = (k: string) => (k === " " ? 5.6 : ({ caps: 1.75, return: 1.75, shift: 2.3, tab: 1.5, del: 1.5 } as Record<string, number>)[k] ?? 1);

const Keyboard = () => {
  const f = useCurrentFrame();
  const down = interpolate(f, [PRESS - 8, PRESS - 3, PRESS + 3, PRESS + 12], [0, 1, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: 190, top: 70, width: 1540, height: 640, background: "#050505", borderRadius: 18, padding: 10, boxSizing: "border-box", display: "grid", gap: 9 }}>
      {rows.map((r, n) => (
        <div key={n} style={{ display: "flex", gap: 9 }}>
          {r.map((k, m) => {
            const space = k === " ";
            return (
              <div key={m} style={{ flex: flex(k), borderRadius: 12, background: space ? `color-mix(in srgb, #FFC83D ${down * 55}%, #131316)` : "linear-gradient(#17171a, #0e0e10)", boxShadow: "inset 0 2px 0 rgba(255,255,255,.07), 0 0 9px rgba(255,255,255,.1)", transform: space ? `scale(${1 - down * 0.025})` : undefined, display: "grid", placeItems: "center", color: "rgba(255,255,255,.82)", textShadow: "0 0 10px rgba(255,255,255,.6)", font: `500 ${k.length > 1 ? 24 : 38}px ${fontFamily}` }}>{k}</div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export const Laptop = () => {
  const f = useCurrentFrame();
  // Slow push in, plus a little hand shake.
  const push = interpolate(f, [0, 690], [0, 1]);
  const kick = f < PRESS ? 0 : Math.exp(-(f - PRESS) / 7) * 7;
  const sx = Math.sin(f / 41) * 5 + Math.sin(f / 17 + 1) * 1.8, sy = Math.cos(f / 37) * 5 + Math.sin(f / 15) * 1.6 + kick;
  return (
    <AbsoluteFill style={{ background: "#060505", overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "repeating-linear-gradient(91deg, #0b0706 0 26px, #1b100b 52px, #0a0605 92px)", filter: "blur(9px)", opacity: 0.9 }} />
      <AbsoluteFill style={{ perspective: 2300, perspectiveOrigin: "50% 38%", transform: `translate(${sx}px, ${sy}px)` }}>
        <div style={{ position: "absolute", left: 540 - W / 2, top: 1010 - H / 2, width: W, height: H, transformStyle: "preserve-3d", transform: `translate3d(${-140 - push * 22}px, 0, ${-560 + push * 40}px) rotateX(-13deg) rotateY(${-51 + push * 1.5}deg)` }}>
          {/* lid */}
          <div style={{ position: "absolute", inset: "-26px -26px -44px -26px", background: "#050506", borderRadius: "34px 34px 0 0", border: "4px solid #2c2d31", boxSizing: "border-box" }} />
          <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: 10, transform: "translateZ(1px)" }}>
            <Screen sound style={{ filter: "contrast(1.18) saturate(1.1)" }} />
            {/* the far edge falls out of focus */}
            <Screen style={{ filter: "blur(5px) contrast(1.18) saturate(1.1)", maskImage: "linear-gradient(90deg, #000 4%, transparent 42%)" }} />
            <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,.07) 0 1px, transparent 1px 3px)" }} />
            <AbsoluteFill style={{ background: "linear-gradient(100deg, rgba(0,0,0,.4), transparent 50%, rgba(255,255,255,.05))" }} />
          </div>
          {/* keyboard deck, hinged at the bottom of the lid */}
          <div style={{ position: "absolute", left: -26, top: H + 40, width: W + 52, height: DECK, transformOrigin: "50% 0", transform: "rotateX(76deg)", background: "linear-gradient(#1f2024, #34353a 60%, #2a2b30)", overflow: "hidden", borderRadius: "0 0 40px 40px" }}>
            <div style={{ position: "absolute", left: 26, top: 0, width: W, height: DECK }}>
              <Keyboard />
              <div style={{ position: "absolute", left: 600, top: 760, width: 720, height: 420, borderRadius: 22, background: "#2b2c31", border: "2px solid #1b1c1f" }} />
            </div>
            {/* screen light spilling on to the keys */}
            <AbsoluteFill style={{ mixBlendMode: "screen", maskImage: "linear-gradient(#000, rgba(0,0,0,.5) 45%, transparent 95%)" }}>
              <Screen style={{ filter: "blur(70px) saturate(1.5)", transform: "scaleY(-1.25)", opacity: 0.95 }} />
            </AbsoluteFill>
            <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,.45), transparent 9%, transparent 45%, rgba(0,0,0,.72))" }} />
          </div>
        </div>
      </AbsoluteFill>
      {/* bloom around the screen */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 74% 50%, rgba(255,226,170,.07), transparent 60%)", mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 55% 50%, transparent 55%, rgba(0,0,0,.6) 100%)" }} />
      <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: 0.2 }}>
        <svg width="100%" height="100%"><filter id="noise"><feTurbulence type="fractalNoise" baseFrequency={0.75} numOctaves={2} seed={Math.floor(f / 2) % 24} /><feColorMatrix type="saturate" values="0" /></filter><rect width="100%" height="100%" filter="url(#noise)" /></svg>
      </AbsoluteFill>
      <div style={{ position: "absolute", top: 250, width: "100%", textAlign: "center" }}>
        <span style={{ background: "#fff", color: "#111", borderRadius: 16, padding: "13px 26px 16px", font: `700 50px ${fontFamily}`, letterSpacing: "-0.02em" }}>I went to bed. Claude made this reel.</span>
      </div>
    </AbsoluteFill>
  );
};
