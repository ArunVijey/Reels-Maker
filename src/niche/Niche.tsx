import type { ReactNode } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig } from "remotion";
import timing from "./timing.json";
import { SceneContext } from "./kit";
import { Hook } from "./hook";
import { Mistake } from "./mistake";
import { History } from "./history";
import { Ai } from "./ai";

export type Id = keyof typeof timing;
const pictures = { hook: Hook, mistake: Mistake, history: History, ai: Ai };
export const seconds = (id: Id) => timing[id].dur;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Sounds placed on spoken words: [scene, word, sound, volume, seconds early]. Scene cuts get `cut`. */
const sounds: Record<Id, { cut: [string, number]; cues: [number, string, string, number, number?][]; hush: [number, string, number][] }> = {
  hook: { cut: ["swipe", 0.3], cues: [[1, "design", "boom", 0.5], [3, "next", "click", 0.7], [4, "exit", "boom", 0.35], [5, "removed", "fall", 0.45], [9, "bottom", "boom", 0.9], [10, "stop", "click", 0.7], [11, "one", "click", 0.6, -0.35]], hush: [[9, "bottom", 0.35], [11, "after", 0.25]] },
  mistake: { cut: ["thud", 0.32], cues: [[0, "One", "boom", 0.6], [4, "missing", "fall", 0.5], [6, "swerves", "swipe", 0.5], [7, "blow", "blast", 0.95], [8, "Gone", "boom", 0.8], [9, "try", "rise", 0.45], [11, "again", "boom", 0.7]], hush: [[7, "blow", 0.5], [8, "Gone", 0.3]] },
  history: { cut: ["pop", 0.4], cues: [[0, "wallpaper", "boom", 0.4], [2, "trapped", "pop", 0.5], [4, "agrees", "fall", 0.4], [6, "flops", "thud", 0.7, -0.45], [7, "failures", "pop", 0.6], [13, "Pop", "bigpop", 1]], hush: [[13, "Pop", 0.7]] },
  ai: { cut: ["paper", 0.4], cues: [[0, "guess", "scratch", 0.4], [3, "Zero", "boom", 0.7], [4, "lucky", "scratch", 0.4], [8, "Honesty", "boom", 0.6], [9, "sure", "boom", 0.5], [10, "mistakes", "scratch", 0.35], [12, "check", "scratch", 0.45]], hush: [[8, "Honesty", 0.4]] },
};

const Sfx = ({ name, at, volume }: { name: string; at: number; volume: number }) => {
  const { fps } = useVideoConfig();
  return <Sequence from={Math.max(0, Math.round(at * fps))} layout="none"><Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} /></Sequence>;
};

export const Niche = ({ id, sound = true }: { id: Id; sound?: boolean }) => {
  const { fps } = useVideoConfig();
  const { scenes, dur } = timing[id], S = sounds[id], Picture = pictures[id];
  const when = (n: number, word: string) => { const w = scenes[n].words.find((q) => norm(q.w) === norm(word)); if (!w) throw new Error(`${id} ${n}: ${word}`); return w.t; };
  const wrap = (n: number, el: ReactNode) => <SceneContext.Provider value={{ start: scenes[n].start, end: scenes[n + 1]?.start ?? dur, words: scenes[n].words }}>{el}</SceneContext.Provider>;
  // music sits under the voice, drops out just before a punchline, and swells once the talking stops
  const last = scenes[scenes.length - 1].words.slice(-1)[0].t + 0.6;
  const level = (f: number) => {
    const t = f / fps;
    let v = interpolate(t, [last, last + 0.4, dur - 0.7, dur], [0.38, 0.75, 0.75, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    for (const [n, w, early] of S.hush) { const a = when(n, w); v *= interpolate(t, [a - early - 0.05, a - early, a - 0.02, a + 0.02], [1, 0, 0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); }
    return v;
  };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Picture wrap={wrap} times={scenes.map((s) => s.start)} />
      {sound && <>
        <Audio src={staticFile(`music/${id}.wav`)} volume={level} />
        <Audio src={staticFile(`reels/${id}.wav`)} volume={1} />
        {scenes.slice(1).map((s, n) => <Sfx key={n} name={S.cut[0]} at={s.start - 0.12} volume={S.cut[1]} />)}
        {S.cues.map(([n, w, name, v, early = 0], k) => <Sfx key={`c${k}`} name={name} at={when(n, w) - early} volume={v} />)}
      </>}
    </AbsoluteFill>
  );
};
