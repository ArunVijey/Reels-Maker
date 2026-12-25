import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/InterTight";
import { DURATION, FPS, posters } from "./timing";

export { DURATION, FPS };
const { fontFamily } = loadFont("normal", { weights: ["400", "700", "900"], subsets: ["latin"] });

const PAPER = "#EFE4C6", RED = "#D3211D", INK = "#171512";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.8, 0, 0.2, 1);

/** Quick hit that decays: 1 on the key word, 0 a moment later. */
const useHit = (at: number) => {
  const t = (useCurrentFrame() - at) / FPS;
  return t < 0 ? 0 : Math.exp(-t * 7);
};

const Word = ({ at, children, style }: { at: number; children: ReactNode; style?: CSSProperties }) => {
  const p = interpolate(useCurrentFrame(), [at - 3, at + 7], [0, 1], { ...clamp, easing: out });
  return (
    <span style={{ display: "inline-block", opacity: p, filter: `blur(${(1 - p) * 14}px)`, transform: `translateY(${(1 - p) * 26}px)`, ...style }}>
      {children}
    </span>
  );
};

const Title = ({ i, color, top }: { i: number; color: string; top: number }) => {
  const p = posters[i];
  const hit = useHit(p.keyFrame);
  return (
    <div style={{ position: "absolute", top, width: "100%", textAlign: "center", color, fontFamily }}>
      <div style={{ fontSize: 92, letterSpacing: "-0.045em", lineHeight: 1 }}>
        {p.small.map((w, n) => (
          <Word key={n} at={w.frame} style={{ marginRight: n < p.small.length - 1 ? "0.24em" : 0 }}>{w.text}</Word>
        ))}
      </div>
      <Word at={p.keyFrame} style={{ fontSize: 232, fontWeight: 700, letterSpacing: "-0.035em", wordSpacing: "0.08em", lineHeight: 1 }}>
        <span style={{ display: "inline-block", transform: `scale(${1 + hit * 0.07})` }}>{p.key}</span>
      </Word>
    </div>
  );
};

const Disc = ({ at, color, y, r }: { at: number; color: string; y: number; r: number }) => {
  const s = interpolate(useCurrentFrame(), [at - 6, at + 34], [0.55, 1], { ...clamp, easing: out });
  return <div style={{ position: "absolute", left: 540 - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: color, transform: `scale(${s})` }} />;
};

/** Small print-shop marks: time stamp, registration cross, hairline with a dot. */
const Marks = ({ time, color, dot }: { time: string; color: string; dot: string }) => {
  const x = interpolate(useCurrentFrame() % 120, [0, 120], [0, 60]);
  return (
    <>
      <div style={{ position: "absolute", left: 90, top: 236, display: "flex", alignItems: "center", gap: 10, color, fontFamily, fontWeight: 700, fontSize: 30 }}>
        <div style={{ width: 26, height: 26, borderRadius: 13, background: dot }} />
        <div style={{ width: 26, height: 26, background: color }} />
        <div style={{ border: `3px solid ${color}`, padding: "3px 12px", fontVariantNumeric: "tabular-nums" }}>{time}</div>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute" }} stroke={color} fill="none" strokeWidth={3}>
        <line x1={690} x2={990} y1={256} y2={256} />
        <circle cx={760 + x * 2} cy={256} r={15} fill={dot} stroke="none" />
        <g transform="translate(120 1560)"><path d="M-22 0H22M0 -22V22" /><circle r={13} /></g>
      </svg>
    </>
  );
};

const Cutout = ({ src, i, x, y, w, h, tilt = 0, children }: { src: string; i: number; x: number; y: number; w: number; h: number; tilt?: number; children?: ReactNode }) => {
  const frame = useCurrentFrame();
  const { cut, keyFrame } = posters[i];
  const rise = interpolate(frame, [cut - 8, cut + 30], [260, 0], { ...clamp, easing: out });
  const drift = interpolate(frame, [cut, cut + 130], [0, 1]);
  const hit = useHit(keyFrame);
  const rot = tilt + drift * 2 + Math.sin((frame - keyFrame) * 1.3) * hit * 2.6;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `translateY(${rise}px) rotate(${rot}deg) scale(${1 + drift * 0.03 + hit * 0.05})`, filter: "drop-shadow(0 26px 22px rgba(0,0,0,.34))" }}>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%" }} />
      {children}
    </div>
  );
};

/** Hands race round and stop at 2:00 exactly on the key word. */
const Hands = () => {
  const { keyFrame } = posters[0];
  const minutes = interpolate(useCurrentFrame(), [0, keyFrame], [-190, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <svg viewBox="0 0 837 1200" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <g transform="translate(402 730)" stroke={INK} strokeLinecap="round">
        <line y1={26} y2={-108} strokeWidth={26} transform={`rotate(${60 + minutes / 2})`} />
        <line y1={34} y2={-176} strokeWidth={16} transform={`rotate(${minutes * 6})`} />
        <circle r={24} fill={INK} stroke="none" /><circle r={9} fill={RED} stroke="none" />
      </g>
    </svg>
  );
};

const PosterClock = () => (
  <AbsoluteFill style={{ background: PAPER }}>
    <Disc at={0} color={RED} y={1130} r={430} />
    <Marks time="02:00" color={INK} dot={RED} />
    <Cutout src="clock.png" i={0} x={540} y={1130} w={586} h={840} tilt={-5}><Hands /></Cutout>
    <Title i={0} color={INK} top={350} />
  </AbsoluteFill>
);

const PosterCup = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 56%, #4A4029 0%, ${INK} 58%)`, overflow: "hidden" }}>
      {[0, 1, 2].map((n) => (
        <div key={n} style={{ position: "absolute", top: 1010 + n * 262, left: -260 + (n % 2 ? -1 : 1) * (frame - 180) * 0.9, whiteSpace: "nowrap", fontFamily, fontWeight: 900, fontSize: 300, lineHeight: 1, letterSpacing: "0.09em", color: INK, paintOrder: "stroke", WebkitTextStroke: "6px #3a362c" }}>COLD COLD COLD</div>
      ))}
      <Disc at={posters[1].cut} color={RED} y={1130} r={370} />
      <Marks time="02:14" color={PAPER} dot={RED} />
      <Cutout src="cup.png" i={1} x={545} y={1190} w={900} h={620} tilt={-3} />
      <Title i={1} color={PAPER} top={350} />
    </AbsoluteFill>
  );
};

const PosterMoon = () => (
  <AbsoluteFill style={{ background: RED }}>
    <Disc at={posters[2].cut} color={INK} y={1130} r={430} />
    <Marks time="02:31" color={PAPER} dot={INK} />
    <Cutout src="moon.png" i={2} x={540} y={1150} w={690} h={690} tilt={-8} />
    <Title i={2} color={PAPER} top={350} />
  </AbsoluteFill>
);

const HALF = 11; // frames each side of a cut

/** Sideways whip from poster 1 to 2, blurred by its own speed. */
const Whip = ({ at, children }: { at: number; children: [ReactNode, ReactNode] }) => {
  const frame = useCurrentFrame();
  const pos = (f: number) => interpolate(f, [at - HALF, at + HALF], [0, 1080], { ...clamp, easing: inOut });
  const x = pos(frame);
  const blur = Math.abs(pos(frame + 0.5) - pos(frame - 0.5)) * 0.22;
  return (
    <AbsoluteFill style={{ filter: blur > 0.5 ? "url(#whip)" : undefined }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="whip" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation={`${blur} 0`} edgeMode="duplicate" /></filter>
      </svg>
      {x < 1080 && <AbsoluteFill style={{ transform: `translateX(${-x}px)` }}>{children[0]}</AbsoluteFill>}
      {x > 0 && <AbsoluteFill style={{ transform: `translateX(${1080 - x}px)` }}>{children[1]}</AbsoluteFill>}
    </AbsoluteFill>
  );
};

const Grain = () => (
  <AbsoluteFill style={{ mixBlendMode: "multiply", opacity: 0.22 }}>
    <svg width="100%" height="100%">
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency={0.8} numOctaves={2} seed={3} /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  </AbsoluteFill>
);

export const Sound = ({ src, at, volume }: { src: string; at: number; volume: number }) => (
  <Sequence from={at} layout="none"><Audio src={staticFile(src)} volume={volume} /></Sequence>
);

/** Everything you see, no sound. The editor reuses this on its stage. */
export const ReelPicture = () => {
  const [, cup, moon] = posters;
  // Poster 3 opens as a circle growing out of the red disc.
  const iris = interpolate(useCurrentFrame(), [moon.cut - HALF, moon.cut + HALF], [0, 1400], { ...clamp, easing: inOut });
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Whip at={cup.cut}>{[<PosterClock key="a" />, <PosterCup key="b" />]}</Whip>
      {iris > 0 && <AbsoluteFill style={{ clipPath: `circle(${iris}px at 540px 1130px)` }}><PosterMoon /></AbsoluteFill>}
      <Grain />
    </AbsoluteFill>
  );
};

export const ReelSound = () => {
  const musicVolume = (f: number) =>
    posters.reduce((v, p) => Math.min(v, interpolate(f, [p.voiceFrame - 6, p.voiceFrame, p.voiceEnd, p.voiceEnd + 12], [0.62, 0.31, 0.31, 0.62], clamp)), 0.62);
  return (
    <>
      <Audio src={staticFile("music.wav")} volume={musicVolume} />
      {posters.map((p, i) => (
        <Sequence key={i} from={0} layout="none">
          <Sound src={`voice_${i}.wav`} at={p.voiceFrame} volume={0.95} />
          <Sound src="thud.wav" at={p.keyFrame} volume={0.5} />
          {i > 0 && <Sound src="whoosh.wav" at={p.cut - 16} volume={0.4} />}
          {p.small.map((w, n) => <Sound key={n} src="tick.wav" at={w.frame} volume={0.1} />)}
        </Sequence>
      ))}
    </>
  );
};

export const Reel = () => <><ReelPicture /><ReelSound /></>;
