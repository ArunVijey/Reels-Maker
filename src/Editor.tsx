import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Audio, Easing, Freeze, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { loadFont as loadInter } from "@remotion/google-fonts/InterTight";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { ReelPicture, ReelSound, Sound } from "./Reel";
import { FPS, posters } from "./timing";
import peaks from "./peaks.json";
import { END, PLAY, PRESS, STAGE, STEP, TL, agents, buildStart, code, colorOf, cuts, layers, log, names, stops, tx } from "./editorData";

const { fontFamily: ui } = loadInter("normal", { weights: ["400", "500", "700"], subsets: ["latin"] });
const { fontFamily: mono } = loadMono("normal", { weights: ["400", "700"], subsets: ["latin"] });

const BG = "#14161B", PANEL = "#22252C", LINE = "#343842", DIM = "#8A909C", TEXT = "#E8E6DF", ACCENT = "#FFC83D";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.3, 0, 0.1, 1);

/** Which poster is on stage, and which frame of the reel to show. */
const useStage = () => {
  const f = useCurrentFrame();
  if (f < PRESS) return { mode: "empty" as const, i: 0, u: 0, reel: 0 };
  if (f < PLAY) {
    const i = Math.floor((f - PRESS) / STEP), u = (f - PRESS) % STEP;
    const [a, b] = [[0, 92], [131, 215], [251, 330]][i];
    return { mode: "build" as const, i, u, reel: Math.round(interpolate(u, [0, 72], [a, b], clamp)) };
  }
  const reel = Math.min(359, f - PLAY);
  return { mode: "play" as const, i: cuts.findLastIndex((c) => reel >= c), u: 0, reel };
};

const Panel = ({ x, y, w, h, title, right, children }: { x: number; y: number; w: number; h: number; title: string; right?: ReactNode; children: ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: PANEL, borderRadius: 10, overflow: "hidden" }}>
    <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 14px 0", font: `700 14px ${mono}`, color: DIM }}>
      <span>{title}</span><span style={{ fontWeight: 400 }}>{right}</span>
    </div>
    {children}
  </div>
);

const Pop = ({ at, style, children }: { at: number; style?: CSSProperties; children?: ReactNode }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spring({ frame: f - at, fps: FPS, config: { damping: 15, stiffness: 220 } });
  return <div style={{ ...style, opacity: Math.min(1, s * 1.4), transform: `scale(${0.7 + s * 0.3})`, transformOrigin: "left center" }}>{children}</div>;
};

const TopBar = () => {
  const f = useCurrentFrame();
  const { mode } = useStage();
  const exporting = interpolate(f, [END + 4, END + 40], [0, 1], { ...clamp, easing: ease });
  const status = mode === "empty" ? "12 agents ready" : mode === "build" ? "12 agents working" : "2 agents active";
  return (
    <div style={{ position: "absolute", inset: "0 0 auto 0", height: 60, display: "flex", alignItems: "center", padding: "0 18px", gap: 24, color: TEXT, font: `500 18px ${ui}` }}>
      <div style={{ width: 24, height: 24, borderRadius: 7, background: ACCENT }} />
      <b style={{ marginLeft: -12 }}>reel studio</b>
      {["File", "Edit", "Scene", "Cutout", "Sound", "Agents"].map((m) => <span key={m} style={{ color: DIM }}>{m}</span>)}
      <div style={{ position: "absolute", left: 830, textAlign: "center", width: 240, lineHeight: 1.15 }}>
        <b>go_to_bed</b><div style={{ fontSize: 14, color: DIM }}>{mode === "empty" ? "new project" : mode === "build" ? "building" : "saved, 3 posters"}</div>
      </div>
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ display: "flex" }}>
          {agents.map((a, n) => <div key={a.id} style={{ width: 22, height: 22, borderRadius: 11, background: a.color, border: `2px solid ${BG}`, marginLeft: n ? -9 : 0 }} />)}
        </div>
        <span>{status}</span>
        <div style={{ position: "relative", overflow: "hidden", background: ACCENT, color: BG, fontWeight: 700, padding: "9px 0", width: 128, textAlign: "center", borderRadius: 8 }}>
          <div style={{ position: "absolute", inset: 0, width: `${exporting * 100}%`, background: "#7FE3B0" }} />
          <span style={{ position: "relative" }}>{f < END + 4 ? "Export" : exporting < 1 ? "Exporting" : "Done"}</span>
        </div>
      </div>
    </div>
  );
};

const Library = () => {
  const f = useCurrentFrame();
  return (
  <Panel x={12} y={64} w={210} h={616} title="LIBRARY">
    <div style={{ padding: 14, color: TEXT, font: `400 15px ${mono}` }}>
      <div style={{ color: DIM, marginBottom: 8 }}>cutouts</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, height: 182 }}>
        {names.map((n, i) => (
          <Pop key={n} at={buildStart(i) + 4}>
            <div style={{ height: 86, borderRadius: 7, background: "#EFE4C6", display: "grid", placeItems: "center" }}>
              <Img src={staticFile(`${n}.png`)} style={{ maxWidth: 74, maxHeight: 74 }} />
            </div>
          </Pop>
        ))}
      </div>
      <div style={{ color: DIM, margin: "20px 0 10px" }}>sounds</div>
      {[["thud", "#FF8A3D"], ["whoosh", "#3FD0C9"], ["tick", "#F4F1E8"]].map(([n, c], k) => (
        <Pop key={n} at={PRESS + 12 + k * 10} style={{ display: "flex", alignItems: "center", gap: 10, height: 30 }}><i style={{ width: 11, height: 11, borderRadius: 6, background: c }} />{n}.wav</Pop>
      ))}
      <div style={{ height: f < PRESS + 32 ? 90 - 30 * Math.max(0, Math.min(3, Math.floor((f - PRESS - 2) / 10))) : 0 }} />
      <div style={{ color: DIM, margin: "20px 0 10px" }}>voice</div>
      <svg width={182} height={70} style={{ background: BG, borderRadius: 7 }}>
        {peaks.flat().filter((_, n) => n % 5 === 0).map((p, n) => f > PRESS + 20 + n && <rect key={n} x={8 + n * 4} width={2.4} y={35 - p * 27} height={Math.max(2, p * 54)} fill={colorOf("voice")} />)}
      </svg>
    </div>
  </Panel>
  );
};

const Layers = () => {
  const { mode, i } = useStage();
  return (
    <Panel x={230} y={64} w={300} h={270} title="LAYERS" right={mode === "empty" ? "none" : `poster 0${i + 1}`}>
      <div style={{ padding: "10px 14px", color: TEXT, font: `400 16px ${mono}` }}>
        {mode !== "empty" && layers[i].map((l, n) => (
          <Pop key={`${i}${l}`} at={mode === "build" ? buildStart(i) + 4 + n * 8 : 0} style={{ height: 34, display: "flex", alignItems: "center", gap: 10 }}>
            <i style={{ width: 11, height: 11, borderRadius: 3, background: agents[(n * 2 + i) % 12].color }} />{l}
          </Pop>
        ))}
      </div>
    </Panel>
  );
};

const logRows = [
  ...log.flatMap((rows, i) => rows.map(([who, what], n) => ({ at: buildStart(i) + 5 + n * 8, who, what }))),
  ...posters.map((p, i) => ({ at: PLAY + p.keyFrame + 8, who: "review" as const, what: `"${p.key}" on the beat` })),
  { at: END + 6, who: "review" as const, what: "exporting reel.mp4" },
];

const AgentLog = () => {
  const f = useCurrentFrame();
  const shown = logRows.filter((r) => f >= r.at).slice(-10);
  return (
    <Panel x={230} y={342} w={300} h={338} title="AGENT LOG" right={f >= PLAY ? "review ok" : ""}>
      <div style={{ padding: "10px 14px", font: `400 15px ${mono}` }}>
        {shown.map((r) => (
          <div key={r.at + r.what} style={{ height: 28.5, display: "flex", gap: 12, whiteSpace: "nowrap", color: TEXT }}>
            <span style={{ width: 58, color: colorOf(r.who), fontWeight: 700 }}>{r.who}</span>{r.what}
          </div>
        ))}
      </div>
    </Panel>
  );
};

const paint = (line: string) =>
  line.split(/("[^"]*"|\{[^}]*\}|<\/?[A-Z]\w*|\/>|\b(?:const|small|key|src|color|tilt|time|dot|at|in|text|drift|stopAt)\b)/g).map((t, n) => {
    const c = /^"/.test(t) ? "#B7E04A" : /^\{/.test(t) ? "#FF8A3D" : /^<|^\/>/.test(t) ? "#5BD5E8" : t === "const" ? "#C9A7FF" : /^(small|key|src|color|tilt|time|dot|at|in|text|drift|stopAt)$/.test(t) ? "#F0C674" : TEXT;
    return <span key={n} style={{ color: c }}>{t}</span>;
  });

const Code = () => {
  const f = useCurrentFrame();
  const { mode, i, u, reel } = useStage();
  const text = code[i];
  const chars = mode === "build" ? Math.floor(interpolate(u, [2, 62], [0, text.length], clamp)) : mode === "play" ? text.length : 0;
  const lines = text.slice(0, chars).split("\n");
  // While building the last typed line is lit; during playback the light walks down with the poster.
  const lit = mode === "play" ? Math.min(lines.length - 2, 1 + Math.floor(((reel - cuts[i]) / 120) * (lines.length - 2))) : lines.length - 1;
  return (
    <Panel x={538} y={64} w={440} h={616} title="POSTERS.TSX" right={`${mode === "empty" ? 0 : lines.length} lines`}>
      <div style={{ paddingTop: 14, font: `400 16px/29px ${mono}`, whiteSpace: "pre" }}>
        {(mode === "empty" ? [""] : lines).map((l, n) => (
          <div key={n} style={{ display: "flex", background: n === lit ? "rgba(255,200,61,.13)" : undefined, borderLeft: `4px solid ${n === lit ? ACCENT : "transparent"}` }}>
            <span style={{ width: 38, flexShrink: 0, textAlign: "right", paddingRight: 12, color: "#5A606C" }}>{n + 1}</span>
            <span>{paint(l)}{n === lines.length - 1 && mode !== "play" && f % 40 < 24 && <i style={{ display: "inline-block", width: 9, height: 19, background: ACCENT, verticalAlign: "-3px" }} />}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
};

const curves = [
  { name: "expo", d: [0.16, 1, 0.3, 1] }, { name: "inOut", d: [0.8, 0, 0.2, 1] }, { name: "cubic", d: [0.33, 1, 0.68, 1] },
] as const;

const Motion = () => {
  const f = useCurrentFrame();
  const { mode, i, u, reel } = useStage();
  const nearCut = mode === "play" ? cuts.slice(1, 3).some((c) => Math.abs(reel - c) < 14) : u < 14 && i > 0;
  const cur = nearCut ? 1 : i === 0 && reel < 32 ? 2 : 0;
  const [a, b, c, d] = curves[cur].d;
  const local = mode === "empty" ? 0 : interpolate(reel - cuts[i], [0, 60], [0, 1], clamp);
  const y = Easing.bezier(a, b, c, d)(local);
  const W = 296, H = 142;
  const hit = mode === "empty" || reel < posters[i].keyFrame ? 0 : Math.exp(-(reel - posters[i].keyFrame) / 9);
  const sliders: [string, number, string][] = [
    ["Position X", 0.5, "540px"], ["Position Y", 0.86 - y * 0.24, `${Math.round(1390 - y * 260)}px`],
    ["Scale", 0.5 + hit * 0.35 + y * 0.05, `${Math.round(100 + hit * 5 + y * 3)}%`], ["Rotation", 0.4 + y * 0.12, `${(-5 + y * 2).toFixed(1)}°`],
    ["Opacity", mode === "empty" ? 0 : y, `${mode === "empty" ? 0 : Math.round(y * 100)}%`],
  ];
  return (
    <Panel x={986} y={64} w={340} h={616} title="MOTION" right={curves[cur].name}>
      <div style={{ padding: "10px 14px", color: TEXT, font: `400 15px ${ui}` }}>
        <svg width={312} height={158} style={{ background: BG, borderRadius: 7 }}>
          <g transform="translate(8 8)">
            <line x1={local * W} x2={local * W} y1={0} y2={H} stroke={LINE} strokeWidth={2} />
            <path d={`M0 ${H} C${a * W} ${H - b * H} ${c * W} ${H - d * H} ${W} 0`} fill="none" stroke={ACCENT} strokeWidth={4} strokeLinecap="round" />
            <circle cx={local * W} cy={H - y * H} r={7} fill={TEXT} />
          </g>
        </svg>
        <div style={{ display: "flex", gap: 8, margin: "10px 0 8px" }}>
          {curves.map((k, n) => <span key={k.name} style={{ padding: "5px 14px", borderRadius: 6, background: n === cur ? ACCENT : "#30343D", color: n === cur ? BG : TEXT, fontWeight: 700 }}>{k.name}</span>)}
        </div>
        {sliders.map(([n, v, label]) => (
          <div key={n} style={{ display: "flex", alignItems: "center", height: 31 }}>
            <span style={{ width: 86, color: DIM }}>{n}</span>
            <div style={{ position: "relative", width: 150, height: 5, borderRadius: 3, background: LINE }}>
              <div style={{ width: `${v * 100}%`, height: 5, borderRadius: 3, background: TEXT }} />
              <div style={{ position: "absolute", left: `calc(${v * 100}% - 8px)`, top: -6, width: 17, height: 17, borderRadius: 9, background: TEXT }} />
            </div>
            <span style={{ marginLeft: "auto", fontFamily: mono }}>{label}</span>
          </div>
        ))}
        <div style={{ display: "flex", gap: 9, margin: "10px 0 12px" }}>
          {["#EFE4C6", "#D3211D", "#171512", "#4A4029"].map((c, n) => <i key={c} style={{ width: 34, height: 34, borderRadius: 8, background: c, border: `2px solid ${n === [0, 2, 1][i] && mode !== "empty" ? ACCENT : LINE}` }} />)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 18, font: `400 14px/25px ${mono}` }}>
          {agents.map((ag, n) => {
            const on = mode === "build" || (mode === "play" && (ag.id === "rhythm" || ag.id === "review"));
            const w = on ? 14 + 26 * Math.abs(Math.sin(f / 9 + n * 1.7)) : 7;
            return <div key={ag.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: on ? TEXT : DIM }}>{ag.id}<i style={{ width: w, height: 7, borderRadius: 4, background: ag.color, opacity: on ? 1 : 0.5 }} /></div>;
          })}
        </div>
      </div>
    </Panel>
  );
};

const Clip = ({ i, n, from, to, row, color, children }: { i: number; n: number; from: number; to: number; row: number; color: string; children?: ReactNode }) => (
  <Pop at={buildStart(i) + 6 + n * 7} style={{ position: "absolute", left: tx(from) + 1, top: TL.y + row * TL.row, width: tx(to) - tx(from) - 3, height: TL.row - 6, boxSizing: "border-box", border: `2px solid ${color}`, background: `${color}3d`, borderRadius: 6, overflow: "hidden", color: TEXT, font: `500 15px ${ui}`, display: "flex", alignItems: "center", gap: 8, padding: "0 8px", whiteSpace: "nowrap" }}>{children}</Pop>
);

const motions: [number, number, number, string][] = [
  [0, 0, 30, "hands"], [0, 31, 106, "alarm shake"], [1, 109, 131, ""], [1, 132, 179, "cup rise"], [1, 180, 226, "hit"], [2, 229, 251, ""], [2, 252, 269, ""], [2, 270, 350, "moon hit + drift"],
];

const Timeline = () => {
  const f = useCurrentFrame();
  const { mode, reel } = useStage();
  const time = `00:00:0${Math.floor(reel / 60)}:${String(reel % 60).padStart(2, "0")}`;
  return (
    <>
      <div style={{ position: "absolute", left: 12, top: 688, width: 1314, height: 380, background: PANEL, borderRadius: 10 }} />
      <div style={{ position: "absolute", left: 26, top: 697, display: "flex", gap: 14, alignItems: "center", color: TEXT, font: `700 21px ${mono}` }}>
        <span style={{ color: BG, background: ACCENT, borderRadius: 6, width: 30, height: 28, display: "grid", placeItems: "center", fontSize: 13 }}>{mode === "play" ? "❚❚" : "▶"}</span>
        {time}<span style={{ color: DIM, fontWeight: 400, fontSize: 16 }}>/ 00:00:06:00 &nbsp; {mode === "empty" ? "empty" : mode === "build" ? "building" : "playing 1x"}</span>
      </div>
      <div style={{ position: "absolute", right: 1920 - 1312, top: 703, color: DIM, font: `400 16px ${mono}` }}>120 bpm, 1080x1920, 60 fps</div>
      {["posters", "cutouts", "type", "motion", "sound", "voice", "music"].map((t, r) => (
        <div key={t} style={{ position: "absolute", left: 26, top: TL.y + r * TL.row + 9, color: DIM, font: `400 14px ${mono}` }}>{t}</div>
      ))}
      {posters.map((p, i) => (
        <div key={i}>
          <Clip i={i} n={0} row={0} from={cuts[i]} to={cuts[i + 1]} color="#4FBF67">0{i + 1} &nbsp;{p.key}</Clip>
          <Clip i={i} n={1} row={1} from={cuts[i]} to={cuts[i + 1]} color="#E0607F"><Img src={staticFile(`${names[i]}.png`)} style={{ height: 28 }} />{names[i]}</Clip>
          <Clip i={i} n={3} row={2} from={p.small[0].frame} to={p.keyFrame} color="#C99A2E" />
          <Clip i={i} n={4} row={2} from={p.keyFrame} to={cuts[i + 1] - 8} color="#FFC83D">{p.key}</Clip>
          {[{ at: p.keyFrame, c: "#FF8A3D", r: 9 }, ...p.small.map((w) => ({ at: w.frame, c: "#F4F1E8", r: 5 })), ...(i ? [{ at: p.cut - 8, c: "#3FD0C9", r: 7 }] : [])].map((s, n) => (
            <Pop key={n} at={buildStart(i) + 30 + n * 6} style={{ position: "absolute", left: tx(s.at) - s.r, top: TL.y + 4 * TL.row + 19 - s.r, width: s.r * 2, height: s.r * 2, borderRadius: s.r, background: s.c }} />
          ))}
          <svg style={{ position: "absolute", left: tx(p.voiceFrame), top: TL.y + 5 * TL.row }} width={400} height={38}>
            {peaks[i].map((v, n) => f > buildStart(i) + 40 + n * 0.35 && <rect key={n} x={n * (TL.w / 360)} width={2.3} y={19 - v * 17} height={Math.max(2, v * 34)} fill={colorOf("voice")} />)}
          </svg>
          <Pop at={buildStart(i) + 20} style={{ position: "absolute", left: tx(cuts[i]), top: TL.y + 6 * TL.row, width: TL.w / 3, height: 30, background: "#33507D", borderRadius: 4 }}>
            {[0, 1, 2, 3].map((b) => <i key={b} style={{ position: "absolute", left: `${b * 25}%`, top: b ? 9 : 0, width: b ? 2 : 4, height: b ? 12 : 30, background: b ? "#9CC4FF" : ACCENT }} />)}
          </Pop>
        </div>
      ))}
      {motions.map(([i, a, b, t], n) => <Clip key={n} i={i} n={5 + (n % 3)} row={3} from={a} to={b} color={t ? "#FF8A3D" : "#3FD0C9"}>{t}</Clip>)}
      <div style={{ position: "absolute", left: tx(reel) - 1.5, top: TL.y - 8, width: 3, height: 322, background: TEXT }}>
        <div style={{ position: "absolute", left: -7, top: -6, width: 17, height: 17, borderRadius: "9px 9px 9px 2px", transform: "rotate(-45deg)", background: TEXT }} />
      </div>
    </>
  );
};

const Select = ({ x, y, w, h, color, from, to, u }: { x: number; y: number; w: number; h: number; color: string; from: number; to: number; u: number }) =>
  u < from || u > to ? null : (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, border: `4px solid ${color}` }}>
      {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => <i key={`${a}${b}`} style={{ position: "absolute", left: `calc(${a * 100}% - 11px)`, top: `calc(${b * 100}% - 11px)`, width: 18, height: 18, background: "#fff", border: `4px solid ${color}` }} />)}
    </div>
  );

const Stage = () => {
  const f = useCurrentFrame();
  const { mode, i, u, reel } = useStage();
  const box = [[230, 690, 620, 880], [85, 870, 920, 640], [185, 795, 710, 710]][i];
  const flash = mode === "build" ? interpolate(u, [0, 9], [0.55, 0], clamp) : mode === "play" ? interpolate(f, [PLAY, PLAY + 10], [0.8, 0], clamp) : 0;
  const press = interpolate(f, [PRESS - 7, PRESS - 3, PRESS], [0, 1, 1], clamp);
  return (
    <div style={{ position: "absolute", left: STAGE.x, top: STAGE.y, width: STAGE.w, height: STAGE.h, borderRadius: 8, overflow: "hidden", background: "#1B1E25", outline: `2px solid ${LINE}` }}>
      {mode === "empty" ? (
        <div style={{ position: "absolute", inset: 0, display: "grid", placeContent: "center", textAlign: "center", color: TEXT, font: `700 27px ${mono}`, gap: 16 }}>
          EMPTY STAGE
          <span style={{ font: `400 20px ${ui}`, color: DIM }}>press <b style={{ background: press ? ACCENT : "#343842", color: press ? BG : TEXT, borderRadius: 6, padding: "4px 18px", margin: "0 6px" }}>space</b> and the agents start</span>
        </div>
      ) : (
        <div style={{ position: "absolute", width: 1080, height: 1920, transform: `scale(${STAGE.s})`, transformOrigin: "0 0" }}>
          <Freeze frame={reel}><ReelPicture /></Freeze>
          {mode === "build" && <>
            <Select u={u} from={12} to={44} x={box[0]} y={box[1]} w={box[2]} h={box[3]} color={colorOf("cutout")} />
            <Select u={u} from={i === 2 ? 24 : 46} to={76} x={190} y={330} w={700} h={350} color={colorOf("type")} />
          </>}
        </div>
      )}
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      {mode === "build" && <>
        <div style={{ position: "absolute", left: 14, bottom: 14, display: "grid", gap: 5, justifyItems: "start" }}>
          {log[i].slice(0, 6).map(([who, what], n) => u > 5 + n * 8 && (
            <span key={n} style={{ background: "rgba(20,22,27,.86)", color: TEXT, font: `400 14px ${mono}`, padding: "4px 9px", borderRadius: 5, borderLeft: `4px solid ${colorOf(who)}` }}>{what}</span>
          ))}
        </div>
        <span style={{ position: "absolute", right: 12, top: 12, background: "rgba(20,22,27,.9)", color: TEXT, font: `700 15px ${ui}`, padding: "7px 12px", borderRadius: 6 }}><span style={{ color: ACCENT }}>▶</span> 12 agents building</span>
      </>}
    </div>
  );
};

const Cursor = ({ n }: { n: number }) => {
  const f = useCurrentFrame();
  const { id, color } = agents[n];
  const angle = (n / 12) * Math.PI * 2;
  const away: [number, number] = [960 + Math.cos(angle) * 1300, 540 + Math.sin(angle) * 850];
  const stays = id === "rhythm" || id === "review";
  const path: { f: number; p: [number, number] }[] = [{ f: PRESS, p: away }];
  for (let i = 0; i < 3; i++) stops(id, i).forEach((p, k) => path.push({ f: buildStart(i) + 14 + k * 25 + (n % 4) * 3, p }));
  if (id === "review") {
    path.push({ f: PLAY + 40, p: [465, 585] }, { f: PLAY + 190, p: [470, 640] }, { f: PLAY + 280, p: [450, 230] }, { f: END - 10, p: [450, 230] }, { f: END + 3, p: [1822, 36] });
  } else if (!stays) path.push({ f: PLAY + 26 + n, p: away });

  const next = path.findIndex((q) => q.f > f);
  const b = next === -1 ? path[path.length - 1] : path[next];
  const a = next <= 0 ? b : path[next - 1];
  // Move in the last part of each gap, then rest on the target.
  const go = a === b ? 1 : interpolate(f, [Math.max(a.f, b.f - 17), b.f], [0, 1], { ...clamp, easing: ease });
  let x = a.p[0] + (b.p[0] - a.p[0]) * go;
  let y = a.p[1] + (b.p[1] - a.p[1]) * go - Math.sin(go * Math.PI) * 26;
  if (id === "rhythm" && f >= PLAY) {
    const k = interpolate(f, [PLAY, PLAY + 14], [0, 1], clamp);
    x += (tx(Math.min(359, f - PLAY)) - x) * k; y += (TL.y + 6 * TL.row + 14 - y) * k;
  }
  x += Math.sin(f / 13 + n * 2) * 4; y += Math.cos(f / 11 + n) * 4;
  if (f < PRESS) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.45))" }}>
      <svg width={26} height={28} viewBox="0 0 26 28"><path d="M2 2 L23 12 L13 15 L9 26 Z" fill={color} stroke={BG} strokeWidth={2} strokeLinejoin="round" /></svg>
      <span style={{ position: "absolute", left: 19, top: 22, background: color, color: BG, font: `700 16px ${ui}`, padding: "3px 10px 4px", borderRadius: "3px 9px 9px 9px" }}>{id}</span>
    </div>
  );
};

export const EditorPicture = () => (
  <AbsoluteFill style={{ background: BG }}>
    <TopBar /><Library /><Layers /><AgentLog /><Code /><Motion /><Timeline /><Stage />
    {agents.map((a, n) => <Cursor key={a.id} n={n} />)}
  </AbsoluteFill>
);

const EditorSound = () => (
  <>
    <Sound src="tick.wav" at={PRESS - 4} volume={0.8} />
    <Sequence from={PRESS} durationInFrames={PLAY - PRESS} layout="none">
      <Audio src={staticFile("music.wav")} volume={(f) => interpolate(f, [0, 200, 232, 240], [0.3, 0.55, 0.55, 0], clamp)} />
    </Sequence>
    {logRows.map((r) => <Sound key={r.at} src="tick.wav" at={r.at} volume={r.at < PLAY ? 0.16 : 0} />)}
    {[0, 1, 2].map((i) => <Sound key={i} src="whoosh.wav" at={Math.max(0, buildStart(i) - 14)} volume={0.3} />)}
    <Sequence from={PLAY} layout="none"><ReelSound /></Sequence>
    <Sound src="tick.wav" at={END + 4} volume={0.6} />
    <Sound src="thud.wav" at={END + 40} volume={0.4} />
  </>
);

export const Editor = () => <><EditorPicture /><EditorSound /></>;
