import script from "../script.json";
import words from "./words.json";

export const FPS = 60;
const BPM = 120;
const beat = 60 / BPM;

// For each poster: the beat it cuts in on, and the beat its key word lands on.
const beats = [
  { cut: 0, key: 1 },
  { cut: 4, key: 6 },
  { cut: 8, key: 9 },
];
export const DURATION = 12 * beat * FPS;

const f = (seconds: number) => Math.round(seconds * FPS);

export const posters = script.map((line, i) => {
  const small = line.small.split(" ");
  const spoken = words[i].words;
  const keyAt = beats[i].key * beat;
  const voiceAt = keyAt - spoken[small.length].t; // slide the voice so the key word hits the beat
  return {
    cut: f(beats[i].cut * beat),
    keyFrame: f(keyAt),
    voiceFrame: f(voiceAt),
    voiceEnd: f(voiceAt + words[i].dur),
    small: small.map((text, n) => ({ text, frame: f(voiceAt + spoken[n].t) })),
    key: line.key,
  };
});
