import { AbsoluteFill } from "remotion";
import { Asset, Block, INKS, Sheet } from "./kit";
const C = INKS.history;
const R = 82, DX = 180, DY = 156;

/** 1950s wallpaper: atomic starbursts and boomerang petals. */
const Wallpaper = ({ a = C.paper, b = C.spot }: { a?: string; b?: string }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", background: a }}>
    <defs><pattern id={`wall${b.slice(1)}`} width={360} height={312} patternUnits="userSpaceOnUse">
      {[[90, 78], [270, 234]].map(([x, y], n) => (
        <g key={n} transform={`translate(${x} ${y}) scale(.67)`} fill={b}>{Array.from({ length: 8 }, (_, k) => <path key={k} transform={`rotate(${k * 45})`} d={k % 2 ? "M0-12L7-52L0-74L-7-52Z" : "M0-10C26-40 22-92 0-112C-22-92-26-40 0-10Z"} />)}<circle r={13} fill={C.ink} /></g>
      ))}
    </pattern></defs>
    <rect width={1080} height={1920} fill={`url(#wall${b.slice(1)})`} />
  </svg>
);

/** A sheet of plastic bubbles. `popped` lists bubbles that have gone flat, as "row,col". */
export const Bubbles = ({ popped = [], from = 0, to = 13 }: { popped?: string[]; from?: number; to?: number }) => (
  <svg width={1080} height={1920} style={{ position: "absolute" }}>
    <defs>
      <radialGradient id="dome" cx=".38" cy=".3" r=".78"><stop offset="0" stopColor="#fff" stopOpacity=".62" /><stop offset=".45" stopColor="#fff" stopOpacity=".12" /><stop offset=".86" stopColor={C.ink} stopOpacity=".12" /><stop offset="1" stopColor={C.ink} stopOpacity=".42" /></radialGradient>
    </defs>
    {Array.from({ length: to - from }, (_, i) => i + from).flatMap((r) => Array.from({ length: 7 }, (_, c) => {
      const x = c * DX + (r % 2 ? DX / 2 : 0), y = r * DY + 30;
      return popped.includes(`${r},${c}`)
        ? <g key={`${r}${c}`} transform={`translate(${x} ${y})`} stroke={C.ink} strokeOpacity={0.5} fill="none" strokeWidth={4}><circle r={R - 6} /><path d="M-44-20L-8 4L-26 40M12-46L-8 4L46 22" /></g>
        : <g key={`${r}${c}`} transform={`translate(${x} ${y})`}><circle r={R} fill="url(#dome)" /><path d="M-52-22A58 58 0 0 1-14-56" stroke="#fff" strokeWidth={13} strokeLinecap="round" fill="none" /><path d="M56 24A62 62 0 0 1 26 56" stroke="#fff" strokeOpacity={0.6} strokeWidth={6} strokeLinecap="round" fill="none" /></g>;
    }))}
  </svg>
);

export const HistoryA = () => (
  <Sheet color={C.paper}>
    <Wallpaper />
    <Bubbles popped={["9,1", "10,4"]} />
    <div style={{ position: "absolute", left: 0, top: 420, width: 1080, height: 720, background: C.ink }} />
    <Block y={478} color={C.paper} lines={[["Bubble wrap", 190], ["was supposed to be", 110], ["wallpaper", 225]]} gap={34} />
  </Sheet>
);

export const HistoryB = () => (
  <Sheet color={C.spot}>
    {[0, 1].map((n) => (
      <div key={n} style={{ position: "absolute", left: n * 540, top: 690, width: 540, height: 1230, overflow: "hidden", transform: n ? "scaleX(-1)" : undefined }}><Asset name="curtain" x={-150} y={0} h={1240} /></div>
    ))}
    <AbsoluteFill style={{ clipPath: "inset(690px 270px 0 270px)" }}><Bubbles from={4} /></AbsoluteFill>
    <Block y={250} color={C.white} lines={[["Two shower", 170], ["curtains", 240]]} />
  </Sheet>
);

export const HistoryC = () => (
  <Sheet color={C.paper}>
    <Asset name="computer" x={-440} y={690} h={1250} />
    <AbsoluteFill style={{ clipPath: "inset(690px 0 0 0)" }}><Bubbles from={4} popped={["8,2"]} /></AbsoluteFill>
    <Block y={250} color={C.ink} lines={[["How do you", 160], ["ship it?", 260]]} />
  </Sheet>
);
