export type Word = { w: string; t: number; e: number };
export type Timing = { dur: number; lines: { start: number; end: number; words: Word[] }[] };
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** When a word is spoken: line number, the word, and which one if it comes up twice. */
export const word = (T: Timing, n: number, s: string, k = 0) => { const hit = T.lines[n]?.words.filter((q) => norm(q.w) === norm(s))[k]; if (!hit) throw new Error(`"${s}" is not in line ${n}`); return hit.t; };
export const line = (T: Timing, n: number) => T.lines[n];
/** Captions: 2 to 4 words that belong together. */
export const captions = (T: Timing) => T.lines.flatMap((l) => {
  const out: Word[][] = []; let now: Word[] = [];
  l.words.forEach((q, i) => { now.push(q); const left = l.words.length - i - 1, chars = now.reduce((a, b) => a + b.w.length + 1, 0), stop = /[.!?…,]$/.test(q.w);
    if ((stop && now.length > 1) || (stop && /[.!?]/.test(q.w)) || now.length === 4 || (now.length >= 2 && left > 1 && chars + l.words[i + 1].w.length > 17) || !left) { out.push(now); now = []; } });
  return out.map((words, i) => ({ words, from: words[0].t < 0.5 ? -1 : words[0].t, to: out[i + 1]?.[0].t ?? l.end + 0.25 }));
});
