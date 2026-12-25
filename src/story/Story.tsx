// Any story from stories/NAME/story.json, told like the parking story: post card, word-by-word captions, parkour, a drawing or two.
// It reads public/stories/NAME: data.json (tools/story_join.py copy), clip.mp4 and mix.wav.
import type { ReactNode } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, OffthreadVideo, staticFile, useCurrentFrame, type CalculateMetadataFunction } from "remotion";
import { FPS, type Chunk, type Word } from "./cues";
import { ACCENT, Caption, Card, plain, type Post } from "./Parkour";

type Line = { start: number; end: number; words: Word[] };
type Data = Post & { timing: { dur: number; lines: Line[] }; punch: number; art: { name: string; line: number; word: number }[] };
type Props = { name: string; sound: boolean; data: Data | null; look: "captions" | "post" };
const TAIL = 0.4; // seconds after the last word: the most-viewed Shorts stop almost at once (same in tools/story_mix.py)
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const load: CalculateMetadataFunction<Props> = async ({ props }) => {
  const r = await fetch(staticFile(`stories/${props.name}/data.json`));
  if (!r.ok) return {}; // nothing made for this story yet
  const data: Data = await r.json();
  return { props: { ...props, data }, durationInFrames: Math.ceil((data.timing.dur + TAIL) * FPS) };
};

// Captions of one to three words that never run across a comma or a full stop.
const chunks = (d: Data): Chunk[] => {
  const all: Chunk[] = [];
  d.timing.lines.forEach((l, n) => {
    if (n < 2) return; // these are on the card
    let now: Word[] = [];
    l.words.forEach((w, i) => {
      now.push(w);
      const next = l.words[i + 1];
      if (!next || /[,.?!]"?$/.test(w.w) || now.length === 3 || [...now, next].map((x) => x.w).join(" ").length > 15) {
        all.push({ words: now, from: now[0].t, to: 0, big: false });
        now = [];
      }
    });
  });
  all.forEach((c, i) => {
    const end = c.words[c.words.length - 1].e, next = all[i + 1]?.from ?? Infinity;
    c.to = next - end < 0.5 ? next : end + 0.3;
  });
  return all;
};

const ink = "#0b0b0d";
const ART: Record<string, (t: number) => ReactNode> = {
  curry: (t) => (
    <>
      {[190, 260, 330].map((x, i) => (
        <path key={x} d={`M${x} 118 q-22 -24 0 -46 t0 -46`} fill="none" stroke="#fff" strokeWidth={13} opacity={0.55 + 0.35 * Math.sin(t * 6 + i * 2)} transform={`translate(0 ${Math.sin(t * 5 + i) * 6})`} />
      ))}
      <ellipse cx={260} cy={172} rx={196} ry={46} fill="#f4f1ea" />
      <ellipse cx={260} cy={170} rx={164} ry={32} fill="#d9781e" />
      <path d="M100 168 q34 -40 92 -26 q44 14 30 44 q-90 20 -122 -18 Z" fill="#fff7e2" />
      {[[270, 156], [326, 164], [292, 182], [366, 176]].map(([x, y]) => (<rect key={x} x={x} y={y} width={40} height={24} rx={9} fill="#7a3b16" strokeWidth={6} />))}
      <path d="M312 150 q12 -20 28 -8 q-6 16 -28 8 Z" fill="#4fae3c" strokeWidth={5} />
      <path d="M64 178 q12 142 128 146 h136 q116 -4 128 -146 q-196 74 -392 0 Z" fill="#2f7fb8" />
      <path d="M104 236 q156 50 312 0" fill="none" stroke="#fff" strokeWidth={9} opacity={0.8} />
    </>
  ),
  sandwich: () => (
    <>
      <ellipse cx={260} cy={296} rx={224} ry={36} fill="#f4f1ea" />
      <path d="M84 250 h352 v26 q0 16 -16 16 h-320 q-16 0 -16 -16 Z" fill="#e2a85a" />
      <path d="M70 218 h380 l-20 34 h-46 l-28 34 l-30 -34 h-240 Z" fill="#ffc928" />
      <path d="M84 218 v-30 q-26 -62 46 -72 h260 q72 10 46 72 v30 Z" fill="#efbd72" />
      <path d="M120 150 q8 -14 30 -14 h70" fill="none" stroke="#fff" strokeWidth={10} opacity={0.6} />
    </>
  ),
};

const Drawing = ({ name, top, t, from, to }: { name: string; top: number; t: number; from: number; to: number }) => {
  if (t < from || t >= to) return null;
  const pop = interpolate(t, [from, from + 0.2], [0.3, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
  const gone = interpolate(t, [to - 0.14, to], [1, 0], clamp);
  return (
    <svg width={520} height={350} viewBox="0 0 520 350" style={{ position: "absolute", left: 280, top, opacity: gone, transform: `scale(${pop * (0.8 + 0.2 * gone)}) rotate(${Math.sin(t * 4) * 1.6}deg)`, filter: "drop-shadow(0 16px 20px rgba(0,0,0,.45))" }}>
      <g stroke={ink} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round">{ART[name](t)}</g>
    </svg>
  );
};

// The other look: the post stays on screen and its text appears as it is spoken, a new page every 50 words or so.
const PostPage = ({ t, data }: { t: number; data: Data }) => {
  const pages: Line[][] = [[]];
  data.timing.lines.forEach((l) => {
    const page = pages[pages.length - 1], n = page.reduce((a, x) => a + x.words.length, 0);
    if (n && n + l.words.length > 52) pages.push([l]);
    else page.push(l);
  });
  const page = [...pages].reverse().find((p) => t >= p[0].start - 0.05) ?? pages[0];
  const pop = interpolate(t, [page[0].start - 0.05, page[0].start + 0.12], [page === pages[0] ? 1 : 0.94, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const words = page.flatMap((l) => l.words), now = words.filter((w) => t >= w.t - 0.03).length - 1;
  let i = -1;
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 330, padding: "38px 44px 42px", borderRadius: 34, background: "#fff", color: "#14181b", fontFamily: plain, boxShadow: "0 26px 70px rgba(0,0,0,.45)", transform: `scale(${pop})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ width: 76, height: 76, borderRadius: 38, background: "#2f6f62", color: "#fff", fontWeight: 800, fontSize: 42, display: "flex", alignItems: "center", justifyContent: "center" }}>{data.letter}</div>
        <div>
          <div style={{ fontWeight: 800, fontSize: 34 }}>{data.forum}</div>
          <div style={{ fontWeight: 500, fontSize: 27, color: "#66747c" }}>{data.user}</div>
        </div>
      </div>
      {page.map((l) => (t < l.words[0].t - 0.03 && l !== page[0] ? null : (
        <div key={l.start} style={{ marginTop: 22, fontWeight: 700, fontSize: 47, lineHeight: 1.3, letterSpacing: -0.4 }}>
          {l.words.map((w) => {
            i++;
            return i > now && l !== data.timing.lines[0] ? null : <span key={w.t}><span style={{ background: i === now ? ACCENT : "transparent", borderRadius: 8, boxShadow: i === now ? `0 0 0 5px ${ACCENT}` : "none" }}>{w.w}</span> </span>;
          })}
        </div>
      )))}
    </div>
  );
};

export const Story = ({ name, sound, data, look }: Props) => {
  const t = useCurrentFrame() / FPS;
  if (!data) return <AbsoluteFill style={{ background: "#000" }} />;
  const L = data.timing.lines, hit = L[data.punch], end = data.timing.dur + TAIL;
  const punch = interpolate(t, [hit.start - 0.06, hit.start + 0.1, hit.end + 0.1, hit.end + 0.32], [0, 1, 1, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const c = chunks(data).find((x) => t >= x.from && t < x.to);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OffthreadVideo src={staticFile(`stories/${name}/clip.mp4`)} muted style={{ width: "100%", height: "100%", transform: `scale(${1 + 0.11 * punch})`, filter: "saturate(1.05) brightness(.86)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 62% at 50% 50%, rgba(0,0,0,.06) 40%, rgba(0,0,0,.46) 100%)" }} />
      <AbsoluteFill style={{ background: "rgba(8,6,14,.16)", opacity: punch }} />
      {look === "post" ? <PostPage t={t} data={data} /> : <Card t={t} post={data} second={L[1].start} leaves={L[2].start - 0.22} />}
      {data.art.map((a) => (
        <Drawing key={a.line} name={a.name} top={look === "post" ? 1330 : 420} t={t} from={L[a.line].words[a.word].t - 0.05} to={a.line === L.length - 1 ? end : L[a.line].end + 0.12} />
      ))}
      {c && look !== "post" ? <Caption c={c} t={t} most={Math.floor(900 / (0.8 * Math.max(...c.words.map((w) => w.w.length))))} /> : null}
      {sound ? <Audio src={staticFile(`stories/${name}/mix.wav`)} /> : null}
    </AbsoluteFill>
  );
};
