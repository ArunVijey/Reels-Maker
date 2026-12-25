import { posters } from "./timing";

// Editor timeline, in frames at 60 fps
export const PRESS = 30;            // the key press
export const STEP = 80;             // build time per poster
export const PLAY = PRESS + STEP * 3; // finished reel starts playing
export const END = PLAY + 360;      // reel over, export starts
export const TOTAL = END + 60;

export const STAGE = { x: 1340, y: 74, s: 0.51, w: 1080 * 0.51, h: 1920 * 0.51 };
export const TL = { x: 118, y: 738, w: 1190, row: 44 }; // timeline: left edge, first track, width of 6 s, track height
export const tx = (reelFrame: number) => TL.x + (reelFrame / 360) * TL.w;
export const buildStart = (i: number) => PRESS + i * STEP;

export const cuts = [...posters.map((p) => p.cut), 360];
export const names = ["clock", "cup", "moon"];

export const agents = [
  { id: "scenes", color: "#8B7BFF" }, { id: "cutout", color: "#FF6F91" }, { id: "type", color: "#FFC83D" },
  { id: "cuts", color: "#3FD0C9" }, { id: "motion", color: "#FF8A3D" }, { id: "sound", color: "#B7E04A" },
  { id: "voice", color: "#58D68D" }, { id: "camera", color: "#F4F1E8" }, { id: "color", color: "#FF5145" },
  { id: "rhythm", color: "#5BA8FF" }, { id: "code", color: "#C9A7FF" }, { id: "review", color: "#7FE3B0" },
] as const;
export type AgentId = (typeof agents)[number]["id"];
export const colorOf = (id: string) => agents.find((a) => a.id === id)!.color;

type P = [number, number];
const st = (x: number, y: number): P => [STAGE.x + x * STAGE.s, STAGE.y + y * STAGE.s];
const track = (reelFrame: number, row: number): P => [tx(reelFrame), TL.y + row * TL.row + 26];

/** Three stops for each agent while poster i is being built. */
export const stops = (id: AgentId, i: number): [P, P, P] => {
  const c = cuts[i], k = posters[i].keyFrame, up = i * 34;
  const map: Record<AgentId, [P, P, P]> = {
    scenes: [[330, 128 + up], st(190, 330), track(c + 50, 0)],
    cutout: [[60 + i * 62, 250], st(620, 1240), st(800, 900)],
    type: [st(330, 420), st(700, 620), track(k + 20, 2)],
    cuts: [track(c + 4, 1), track(cuts[i + 1] - 6, 0), track(c + 30, 3)],
    motion: [[1080, 210], track(k + 25, 3), st(300, 1500)],
    sound: [[80, 440], track(k, 4), track(c + 60, 4)],
    voice: [[100, 560], track(posters[i].voiceFrame + 20, 5), track(posters[i].voiceEnd, 5)],
    camera: [[1190, 312 + up], st(880, 1650), st(560, 1500)],
    color: [[1040 + i * 44, 478], st(260, 1050), [1080, 478]],
    rhythm: [track(c + 15, 6), track(k, 6), track(cuts[i + 1] - 20, 6)],
    code: [[640, 170 + up], [760, 300 + up], [690, 420 + up]],
    review: [[440, 520], st(900, 300), [450, 640]],
  };
  return map[id];
};

export const layers = [
  ["paper sheet", "red disc", "clock cutout", "clock hands", "print marks", "title"],
  ["night gradient", "COLD pattern", "red disc", "cup cutout", "print marks", "title"],
  ["red sheet", "black disc", "moon cutout", "print marks", "title", "grain"],
];

export const log: [AgentId, string][][] = [
  [["scenes", "poster 01 paper"], ["color", "one red, on cream"], ["cutout", "clock.png"], ["code", "hands set to 2:00"], ["type", 'small "It\'s"'], ["type", 'key "2 a.m."'], ["sound", "thud on beat 1"], ["voice", "line 1 placed"], ["review", "poster 01 ok"]],
  [["scenes", "poster 02 night"], ["cuts", "in: whip left"], ["cutout", "cup.png"], ["motion", "COLD pattern drifts"], ["type", 'key "cold."'], ["sound", "whoosh on the cut"], ["sound", "thud on beat 6"], ["voice", "line 2 placed"], ["review", "poster 02 ok"]],
  [["scenes", "poster 03 red"], ["cuts", "in: iris from disc"], ["cutout", "moon.png"], ["color", "disc to black"], ["type", 'key "bed."'], ["sound", "thud on beat 9"], ["rhythm", "120 bpm locked"], ["voice", "line 3 placed"], ["review", "poster 03 ok"]],
];

export const code = [
  `const PosterClock = () => (
  <Sheet color={PAPER}>
    <Disc color={RED} y={1130} r={430} />
    <Marks time="02:00" dot={RED} />
    <Cutout src="clock.png" tilt={-5}>
      <Hands stopAt="2:00" />
    </Cutout>
    <Title small="It's" key="2 a.m." />
    <Sound src="thud.wav" at={30} />
  </Sheet>
);`,
  `const PosterCup = () => (
  <Sheet color={INK} in="whip">
    <Pattern text="COLD" drift={0.9} />
    <Disc color={RED} y={1130} r={370} />
    <Marks time="02:14" dot={RED} />
    <Cutout src="cup.png" tilt={-3} />
    <Title small="The coffee is"
           key="cold." />
    <Sound src="whoosh.wav" at={104} />
    <Sound src="thud.wav" at={180} />
  </Sheet>
);`,
  `const PosterMoon = () => (
  <Sheet color={RED} in="iris">
    <Disc color={INK} y={1130} r={430} />
    <Marks time="02:31" dot={INK} />
    <Cutout src="moon.png" tilt={-8} />
    <Title small="Go to" key="bed." />
    <Sound src="whoosh.wav" at={224} />
    <Sound src="thud.wav" at={270} />
  </Sheet>
);`,
];
