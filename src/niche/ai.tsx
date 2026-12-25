import type { ReactNode } from "react";
import { Asset, Block, HAND, INKS, Line, Sheet } from "./kit";
const C = INKS.ai;

/** A ruled exam paper with a margin. */
const Paper = ({ top, rot, children }: { top: number; rot: number; children?: ReactNode }) => (
  <div style={{ position: "absolute", left: 60, top, width: 960, height: 1600, background: C.white, transform: `rotate(${rot}deg)` }}>
    <svg width={960} height={1600} style={{ position: "absolute" }}>
      {Array.from({ length: 15 }, (_, n) => <line key={n} x1={0} x2={960} y1={130 + n * 100} y2={130 + n * 100} stroke="#C9D2FF" strokeWidth={4} />)}
      <line x1={120} x2={120} y1={0} y2={1600} stroke={C.spot} strokeWidth={4} />
    </svg>
    {children}
  </div>
);
const Hand = ({ x, y, size, color = C.ink, children }: { x: number; y: number; size: number; color?: string; children: ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: HAND, fontSize: size, lineHeight: 1, color, whiteSpace: "nowrap" }}>{children}</div>
);

/** Points left from (x, y), the tip. */
const Pencil = ({ x, y, rot }: { x: number; y: number; rot: number }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M0 0L250-95C226-62 226-32 250-30C224 0 224 28 250 30C226 34 226 66 250 95Z" fill={C.white} />
      <path d="M0 0L250-95M0 0L250 95" stroke={C.ink} strokeWidth={8} />
      <path d="M0 0L84-32C72-10 72 10 84 32Z" fill={C.ink} />
      <path d="M250-95H1500V-30H250C226-32 226-62 250-95Z" fill="#6C82FF" />
      <path d="M250-30H1500V30H250C224 28 224 0 250-30Z" fill={C.spot} />
      <path d="M250 30H1500V95H250C226 66 226 34 250 30Z" fill="#1529A8" />
    </g>
  </svg>
);

export const AiA = () => (
  <Sheet color={C.paper}>
    <Block y={250} color={C.ink} lines={[["AI would rather", 140], ["guess", 330]]} />
    <Paper top={830} rot={-4}>
      <div style={{ position: "absolute", left: 160, top: 68, color: C.ink }}><Line width={700} size={64} weight={600}>When is her birthday?</Line></div>
      <Hand x={160} y={190} size={170}>I don't know</Hand>
      <svg width={960} height={400} style={{ position: "absolute", top: 100 }}><path d="M150 205C330 150 640 230 850 160M170 150C380 240 600 130 840 230" fill="none" stroke={C.spot} strokeWidth={16} strokeLinecap="round" /></svg>
      <Hand x={160} y={390} size={170}>14 August!</Hand>
    </Paper>
    <Pencil x={590} y={1430} rot={42} />
  </Sheet>
);

export const AiB = () => (
  <Sheet color={C.white}>
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {Array.from({ length: 19 }, (_, n) => <line key={n} x1={0} x2={1080} y1={550 + n * 100} y2={550 + n * 100} stroke="#C9D2FF" strokeWidth={4} />)}
      <path d="M560 720C250 700 130 930 170 1190C210 1480 560 1560 790 1430C1010 1290 990 900 800 780C690 700 520 690 400 770" fill="none" stroke={C.spot} strokeWidth={24} strokeLinecap="round" />
    </svg>
    <Block y={250} color={C.ink} lines={[["Leave it blank?", 210]]} />
    <div style={{ position: "absolute", left: 390, top: 840, color: C.spot }}><Line width={370} size={640}>0</Line></div>
  </Sheet>
);

/** One stranger's birthday among 365 days. */
export const AiC = () => (
  <Sheet color={C.spot}>
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {Array.from({ length: 365 }, (_, n) => { const hit = n === 225; return <circle key={n} cx={108 + (n % 19) * 48} cy={620 + Math.floor(n / 19) * 48} r={hit ? 30 : 15} fill={hit ? C.paper : C.white} opacity={hit ? 1 : 0.5} />; })}
    </svg>
    <Block y={250} color={C.white} lines={[["A one in 365", 160], ["chance", 210]]} />
    <Asset name="cake" x={190} y={1130} h={640} />
  </Sheet>
);
