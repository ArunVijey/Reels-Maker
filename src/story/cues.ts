// Everything on screen is timed from the spoken words in timing.json (made by tools/story_join.py and align.py).
import T from "./timing.json";

export type Word = { w: string; t: number; e: number };
export const FPS = 60;
export const FRAMES = Math.ceil((T.dur + 1) * FPS);
const L = T.lines as { start: number; end: number; words: Word[] }[];

export const CARD_OUT = L[2].start - 0.22; // the post card leaves just before line 3
export const TOW = { in: L[12].start - 0.06, out: L[13].start - 0.02 }; // "A towing company."

// How each line after the card breaks into captions: words per caption, in order (lines counted from 0).
const BREAKS: Record<number, number[]> = {
  2: [3, 2, 1, 2, 2], 3: [2, 2, 2, 2, 2, 2, 2], 4: [3, 3, 3, 2], 5: [2, 3, 2], 6: [2, 2], 7: [3, 2, 1, 3, 1, 1], 8: [3, 3, 3, 2],
  9: [2, 2, 2, 3, 1, 2, 2, 2], 10: [2, 2, 2, 3], 11: [3, 2, 2, 1, 2], 12: [3], 13: [1, 2, 2, 1, 2, 1, 3, 1], 14: [2, 2, 2, 2, 3],
};

export type Chunk = { words: Word[]; from: number; to: number; big: boolean };
export const CHUNKS: Chunk[] = Object.entries(BREAKS).flatMap(([line, sizes]) => {
  const words = L[+line].words;
  if (sizes.reduce((a, b) => a + b, 0) !== words.length) throw new Error(`caption breaks of line ${line} do not add up`);
  let i = 0;
  return sizes.map((n) => ({ words: words.slice(i, (i += n)), from: 0, to: 0, big: +line === 12 }));
});
CHUNKS.forEach((c, i) => {
  c.from = c.words[0].t;
  const end = c.words[c.words.length - 1].e, next = CHUNKS[i + 1]?.words[0].t ?? Infinity;
  c.to = next - end < 0.5 ? next : end + 0.3; // no flicker between captions, but none left hanging over a long pause
});
