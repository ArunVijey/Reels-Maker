import { AbsoluteFill } from "remotion";
import { Asset, Block, INKS, Sheet } from "./kit";
const C = INKS.mistake;

/** Green engineering pad. */
const Pad = () => (
  <svg width={1080} height={1920} style={{ position: "absolute" }}>
    <defs><pattern id="pad" width={54} height={54} patternUnits="userSpaceOnUse"><path d="M54 0H0V54" fill="none" stroke="#9CC38B" strokeWidth={2} /></pattern></defs>
    <rect width={1080} height={1920} fill="url(#pad)" />
  </svg>
);
const Bar = ({ x, y, w, ghost }: { x: number; y: number; w: number; ghost?: boolean }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: 40, boxSizing: "border-box", background: ghost ? undefined : C.spot, border: ghost ? `7px dashed ${C.spot}` : undefined }} />
);

export const MistakeA = () => (
  <Sheet color={C.ink}>
    <Asset name="rocket" x={-150} y={560} h={2000} style={{ maskImage: "linear-gradient(transparent, #000 14%)" }} />
    <Bar x={90} y={238} w={900} />
    <Block y={306} color={C.white} lines={[["One missing", 160], ["symbol", 260]]} />
  </Sheet>
);

/** The symbol from the guidance equations: R, a dot, a small n, and the bar that was left out. */
export const MistakeB = () => (
  <Sheet color={C.paper}>
    <Pad />
    <Block y={250} color={C.ink} lines={[["One tiny bar", 165]]} />
    <Bar x={300} y={575} w={400} ghost />
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <circle cx={500} cy={690} r={36} fill={C.ink} />
      <g fill="none" stroke={C.ink} strokeWidth={62} strokeLinejoin="round" strokeLinecap="round">
        <path d="M352 1290V800H520a138 138 0 0 1 0 276H352M520 1076L700 1290" />
        <path d="M790 1390V1260M790 1300c22-46 110-52 110 22V1390" strokeWidth={34} />
      </g>
    </svg>
    <Block y={1480} color={C.spot} lines={[["is missing", 190]]} />
  </Sheet>
);

export const MistakeC = () => (
  <Sheet color={C.paper}>
    <Pad />
    <svg width={1080} height={1920} style={{ position: "absolute" }} fill="none">
      <path d="M150 1920C190 1500 300 1130 640 850" stroke={C.ink} strokeWidth={9} strokeDasharray="30 24" />
      <path d="M150 1920C180 1610 235 1390 350 1210C470 1020 640 1010 700 1130C770 1270 600 1370 640 1500C672 1590 800 1590 905 1490" stroke={C.spot} strokeWidth={40} strokeLinecap="round" />
    </svg>
    <Asset name="venus" x={640} y={690} h={330} />
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <g transform="translate(900 1480) rotate(46) scale(1.5)"><path d="M0-120C26-84 32-40 32 0V92H-32V0C-32-40-26-84 0-120Z" fill={C.ink} /><path d="M-32 40L-62 108H-32ZM32 40L62 108H32Z" fill={C.ink} /><path d="M-32-6H32V14H-32Z" fill={C.paper} /></g>
    </svg>
    <Block y={250} color={C.ink} lines={[["The rocket", 150], ["swerves", 260]]} />
  </Sheet>
);
