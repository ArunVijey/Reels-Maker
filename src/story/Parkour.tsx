// The parking spot story: a Reddit-style post and word-by-word captions over Minecraft parkour.
import { AbsoluteFill, Audio, Easing, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame } from "remotion";
import { loadFont as montserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as inter } from "@remotion/google-fonts/Inter";
import { CARD_OUT, CHUNKS, FPS, TOW, type Chunk } from "./cues";
import timing from "./timing.json";

const heavy = montserrat("normal", { weights: ["900"], subsets: ["latin"] }).fontFamily;
export const plain = inter("normal", { weights: ["500", "700", "800"], subsets: ["latin"] }).fontFamily;
const SECOND = timing.lines[1].start;
export const ACCENT = "#ffe135";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type Post = { letter: string; forum: string; user: string; title: string; second: string };
const PARKING: Post = { letter: "P", forum: "r/pettyparking", user: "u/lot_nineteen", title: "My neighbour stole my parking spot every day for a year.", second: "So I gave it to him." };

// Card and Caption are shared with Story.tsx.
export const Card = ({ t, post = PARKING, second = SECOND, leaves = CARD_OUT }: { t: number; post?: Post; second?: number; leaves?: number }) => {
  const f = useCurrentFrame();
  const pop = spring({ frame: f + 2, fps: FPS, config: { damping: 12, stiffness: 220, mass: 0.6 } }); // already there on frame 0
  const out = interpolate(t, [leaves - 0.04, leaves + 0.2], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const more = interpolate(t, [second - 0.08, second + 0.12], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }); // the second half of the hook, as it is spoken
  if (out >= 1) return null;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 560, padding: "46px 52px 52px", borderRadius: 48, background: "#fff", color: "#14181b", fontFamily: plain, boxShadow: "0 30px 80px rgba(0,0,0,.45)", opacity: 1 - out, transform: `translateY(${-out * 260}px) scale(${(0.84 + 0.16 * pop) * (1 - 0.12 * out)})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <div style={{ width: 92, height: 92, borderRadius: 46, background: "#2f6f62", color: "#fff", fontWeight: 800, fontSize: 50, display: "flex", alignItems: "center", justifyContent: "center" }}>{post.letter}</div>
        <div>
          <div style={{ fontWeight: 800, fontSize: 40 }}>{post.forum}</div>
          <div style={{ fontWeight: 500, fontSize: 32, color: "#66747c" }}>{post.user}</div>
        </div>
      </div>
      <div style={{ marginTop: 34, fontWeight: 800, fontSize: 70, lineHeight: 1.18, letterSpacing: -1, textWrap: "balance" }}>{post.title}</div>
      <div style={{ overflow: "hidden", height: 110 * more, opacity: more }}>
        <div style={{ paddingTop: 28, fontWeight: 700, fontSize: 58, lineHeight: 1.3, color: "#c8401f" }}>{post.second}</div>
      </div>
    </div>
  );
};

export const Caption = ({ c, t, most = Infinity }: { c: Chunk; t: number; most?: number }) => {
  const k = interpolate(t - c.from, [0, 0.11], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2.2)) });
  const said = c.words.filter((w) => t >= w.t - 0.005).length - 1;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 660, height: 600, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignContent: "center", columnGap: 30, rowGap: 6, fontFamily: heavy, fontWeight: 900, fontSize: Math.min(most, c.big ? 132 : c.words.map((w) => w.w).join(" ").length >= 12 ? 96 : 112), lineHeight: 1.12, textTransform: "uppercase", transform: `scale(${0.82 + 0.18 * k})` }}>
        {c.words.map((w, i) => (
          <span key={i} style={{ whiteSpace: "nowrap", color: i === Math.max(0, said) ? ACCENT : "#fff", WebkitTextStroke: "20px #0b0b0d", paintOrder: "stroke fill", textShadow: "0 10px 22px rgba(0,0,0,.45)" }}>
            {w.w}
          </span>
        ))}
      </div>
    </div>
  );
};

// A small flat tow truck that drives past above "A towing company", pulling a car by its front wheels.
const Truck = ({ t }: { t: number }) => {
  if (t < TOW.in || t > TOW.out) return null;
  const x = interpolate(t, [TOW.in, TOW.in + 0.42, TOW.out - 0.36, TOW.out], [1100, 300, 230, -640], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const bob = Math.sin(t * 34) * 2, ink = "#0b0b0d";
  const wheel = (cx: number, cy: number) => (<g><circle cx={cx} cy={cy} r={31} fill={ink} /><circle cx={cx} cy={cy} r={12} fill="#cfd6da" /></g>);
  return (
    <svg width={600} height={240} viewBox="0 0 600 240" style={{ position: "absolute", left: x, top: 500, filter: "drop-shadow(0 14px 18px rgba(0,0,0,.4))" }}>
      <g transform={`translate(0 ${bob})`} stroke={ink} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round">
        <path d="M20 180 V122 L58 72 H146 V180 Z" fill="#ffb21f" />
        <path d="M62 88 H126 V124 H36 Z" fill="#bfe6ff" />
        <rect x={146} y={140} width={150} height={40} fill="#ffb21f" />
        <rect x={82} y={50} width={38} height={20} rx={8} fill={Math.floor(t * 8) % 2 ? "#ff5a36" : "#ffe135"} />
        <path d="M168 140 L300 56" stroke={ink} strokeWidth={26} />
        <path d="M168 140 L300 56" stroke="#ffb21f" strokeWidth={10} />
        <path d="M300 56 L340 156" fill="none" strokeWidth={7} />
        <g transform="rotate(-9 540 196)">
          <path d="M330 184 V144 L372 136 L410 98 H496 L538 138 L578 146 V184 Z" fill="#e4483b" />
          <path d="M418 110 H452 V136 H392 Z M468 110 H492 L520 136 H468 Z" fill="#bfe6ff" />
          {wheel(524, 188)}
          {wheel(384, 188)}
        </g>
      </g>
      {wheel(70, 190)}
      {wheel(232, 190)}
    </svg>
  );
};

export const Parkour = ({ sound }: { sound: string | null }) => {
  const t = useCurrentFrame() / FPS;
  const punch = interpolate(t, [TOW.in, TOW.in + 0.16, TOW.out, TOW.out + 0.22], [0, 1, 1, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const chunk = CHUNKS.find((c) => t >= c.from && t < c.to);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OffthreadVideo src={staticFile("story/clip.mp4")} muted style={{ width: "100%", height: "100%", transform: `scale(${1 + 0.11 * punch})`, filter: "saturate(1.05) brightness(.86)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 62% at 50% 50%, rgba(0,0,0,.06) 40%, rgba(0,0,0,.46) 100%)" }} />
      <AbsoluteFill style={{ background: "rgba(8,6,14,.16)", opacity: punch }} />
      <Card t={t} />
      <Truck t={t} />
      {chunk ? <Caption c={chunk} t={t} /> : null}
      {sound ? <Audio src={staticFile(sound)} /> : null}
    </AbsoluteFill>
  );
};
