import type { ComponentType, ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import { Art, Asset, Block, Box, HAND, INKS, Line, Sheet, go, out, rnd, useScene } from "./kit";
import { useClock } from "./clock";
const C = INKS.ai, RULE = "#C9D2FF";

const Rules = ({ from = 550, w = 1080, n = 15 }: { from?: number; w?: number; n?: number }) => <>{Array.from({ length: n }, (_, k) => <line key={k} x1={0} x2={w} y1={from + k * 100} y2={from + k * 100} stroke={RULE} strokeWidth={4} />)}</>;
/** A ruled exam paper with a margin. */
const Paper = ({ top, rot = 0, children }: { top: number; rot?: number; children?: ReactNode }) => (
  <Box x={60} y={top} w={960} h={1600} color={C.white} style={{ transform: `rotate(${rot}deg)` }}>
    <Art><Rules from={130} w={960} /><line x1={120} x2={120} y1={0} y2={1600} stroke={C.spot} strokeWidth={4} /></Art>{children}
  </Box>
);
/** Handwriting that is written, not faded in. */
const Hand = ({ x, y, size, color = C.ink, from, over = 0.6, children }: { x: number; y: number; size: number; color?: string; from?: number; over?: number; children: string }) => {
  const { t } = useScene();
  const p = from === undefined ? 1 : go(t, from, from + over, 0, 1, (q) => q);
  return <div style={{ position: "absolute", left: x, top: y, fontFamily: HAND, fontSize: size, lineHeight: 1, color, whiteSpace: "nowrap", padding: "0 20px", clipPath: `inset(-10% ${(1 - p) * 100}% -20% 0)` }}>{children}</div>;
};
const Ink = ({ d, from, over = 0.35, w = 18, color = C.spot }: { d: string; from: number; over?: number; w?: number; color?: string }) => {
  const { t } = useScene(); const p = go(t, from, from + over, 0, 1, (q) => q);
  return <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={p ? 1 : 0} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
};
/** Drawn from its tip. */
const Pencil = ({ x, y, rot = 42 }: { x: number; y: number; rot?: number }) => (
  <Art><g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d="M0 0L250-95C226-62 226-32 250-30C224 0 224 28 250 30C226 34 226 66 250 95Z" fill={C.white} /><path d="M0 0L250-95M0 0L250 95" stroke={C.ink} strokeWidth={8} /><path d="M0 0L84-32C72-10 72 10 84 32Z" fill={C.ink} />
    <path d="M250-95H1700V-30H250C226-32 226-62 250-95Z" fill="#6C82FF" /><path d="M250-30H1700V30H250C224 28 224 0 250-30Z" fill={C.spot} /><path d="M250 30H1700V95H250C226 66 226 34 250 30Z" fill="#1529A8" />
  </g></Art>
);
const RING = "M560 720C250 700 130 930 170 1190C210 1480 560 1560 790 1430C1010 1290 990 900 800 780C690 700 520 690 400 770";

const S1 = () => {
  const { t, at } = useScene();
  const g = at("guess"), writing = t > g + 0.5, w = go(t, g + 0.5, g + 1.1, 0, 1, (q) => q);
  return (
    <Sheet color={C.paper}>
      <Block color={C.ink} lines={[["AI would rather", 140], ["guess", 300]]} />
      <Paper top={790} rot={-4}>
        <Box x={160} y={66} w={700} h={60} style={{ color: C.ink }}><Line width={700} size={64} weight={600}>When is her birthday?</Line></Box>
        <Hand x={140} y={190} size={170} from={0.1} over={0.5}>I don't know</Hand>
        <Art style={{ top: 100 }}><Ink d="M150 205C330 150 640 230 850 160C640 190 380 130 170 150" from={at("guess")} over={0.4} w={16} /></Art>
        <Hand x={140} y={390} size={170} from={g + 0.5} over={0.6}>14 August!</Hand>
      </Paper>
      <Pencil x={writing ? 250 + w * 560 : t > g ? go(t, g, g + 0.4, 250, 880, (q) => q) : go(t, g - 0.25, g, 840, 250)} y={writing ? 1330 - w * 40 + Math.sin(t * 40) * (w < 1 ? 16 : 2) : 1110} />
    </Sheet>
  );
};
const S2 = () => <Sheet color={C.spot}><Block y={560} color={C.white} lines={[["And we", 300], ["taught it to.", 220]]} /></Sheet>;
const S3 = () => {
  const { t, at } = useScene();
  const u = at("You");
  return (
    <Sheet color={C.ink}>
      <Block color={C.paper} until="You" lines={[["Think of a", 170], ["school exam.", 180]]} />
      <Block color={C.paper} after="You" lines={[["You don't know", 150], ["the answer.", 180]]} />
      <Paper top={go(t, 0, 0.45, 1920, 740)} rot={3}>
        <Box x={160} y={56} w={700} h={60} style={{ color: C.ink }}><Line width={560} size={70} weight={600}>Question 7</Line></Box>
        {[0, 1, 2].map((n) => <Box key={n} x={160} y={175 + n * 100} w={[690, 640, 380][n]} h={30} color={C.ink} />)}
        {t > u && <Hand x={330} y={560} size={400} from={u + 0.3} over={0.3}>?</Hand>}
      </Paper>
      <Pencil x={640 + Math.sin(t * 5) * 16} y={1440 + Math.abs(Math.sin(t * 9)) * -26} />
    </Sheet>
  );
};
const S4 = () => {
  const { t, at } = useScene();
  const z = at("Zero");
  return (
    <Sheet color={C.white}>
      <Art><Rules /><Ink d={RING} from={z + 0.12} over={0.45} w={24} /></Art>
      <Block color={C.ink} lines={[["Leave it blank?", 210]]} />
      {t > z - 0.02 && <Box x={390} y={840} w={370} h={600} style={{ color: C.spot, transform: `scale(${go(t, z - 0.02, z + 0.14, 1.25, 1)})` }}><Line width={370} size={640}>0</Line></Box>}
    </Sheet>
  );
};
const Choice = ({ x, y, r, letter, fill, ink = C.ink }: { x: number; y: number; r: number; letter: string; fill: number; ink?: string }) => (
  <Box x={x - r} y={y - r} w={r * 2} h={r * 2} style={{ borderRadius: "50%", border: `${r * 0.09}px solid ${ink}`, boxSizing: "border-box", display: "grid", placeItems: "center", color: ink, overflow: "hidden" }}>
    <Box x={-r * 0.1} y={-r * 0.1} w={r * 2.2} h={r * 2.2} color={C.spot} style={{ borderRadius: "50%", transform: `scale(${fill})` }} /><div style={{ position: "relative", color: fill > 0.6 ? C.white : ink }}><Line width={r * 0.9} size={r * 1.15}>{letter}</Line></div>
  </Box>
);
const S5 = () => {
  const { t, at } = useScene();
  const g = at("Guess"), l = at("lucky");
  return (
    <Sheet color={C.paper}>
      <Block color={C.ink} lines={[["Guess?", 240], ["You might get lucky.", 120]]} />
      {["A", "B", "C", "D"].map((k, n) => <Choice key={k} letter={k} x={310 + (n % 2) * 460} y={860 + Math.floor(n / 2) * 430} r={185} fill={n === 2 ? go(t, g + 0.25, g + 0.5, 0, 1) : 0} />)}
      <Art><Ink d="M215 1290L320 1420L640 1010" from={l} over={0.3} w={52} color={C.ink} /></Art>
    </Sheet>
  );
};
const S6 = () => {
  const { t, at } = useScene();
  return (
    <Sheet color={C.white}>
      <Block color={C.ink} lines={[["So you", 220], ["guess.", 300]]} />
      {Array.from({ length: 40 }, (_, n) => { const r = Math.floor(n / 5), c = n % 5, pick = Math.floor(rnd(r + 3) * 4); return c === 0 ? <Box key={n} x={90} y={800 + r * 118} w={120} h={90} style={{ color: C.ink }}><Line width={r > 1 ? 70 : 60} size={84}>{String(r + 7)}</Line></Box> : <Choice key={n} x={150 + c * 195} y={835 + r * 118} r={48} letter={"ABCD"[c - 1]} fill={c - 1 === pick ? go(t, at("you") + r * 0.09, at("you") + r * 0.09 + 0.1, 0, 1) : 0} />; })}
    </Sheet>
  );
};
const S7 = () => {
  const { t, at } = useScene();
  return (
    <Sheet color={C.spot}>
      <Block color={C.white} lines={[["Most AI tests", 160], ["are scored", 190], ["the same way.", 160]]} />
      {Array.from({ length: 6 }, (_, n) => { const s = at("tests") + n * 0.14, p = go(t, s, s + 0.35, 1, 0); return (
        <Box key={n} x={120 + (n % 2) * 30} y={870 + n * 75 + p * 1200} w={810} h={1000} color={C.white} style={{ transform: `rotate(${(rnd(n) - 0.5) * 9}deg)`, border: `5px solid ${C.ink}`, boxSizing: "border-box" }}>
          <Art><Rules from={210} w={800} n={8} /><path d="M610 60L660 120L750 20" stroke={C.spot} strokeWidth={24} fill="none" /></Art><Box x={50} y={50} w={420} h={90} style={{ color: C.ink }}><Line width={430} size={84}>{`Test ${n + 1}`}</Line></Box>
        </Box>); })}
    </Sheet>
  );
};
const S8 = () => {
  const { t, at } = useScene();
  const a = at("wins"), b = at("nothing");
  return (
    <Sheet color={C.paper}>
      <Block color={C.ink} until="I" lines={[["A right answer", 150], ["wins.", 290]]} />
      <Block color={C.ink} after="I" lines={[["\"I don't know\"", 150], ["gets nothing.", 170]]} />
      <Box x={90} y={1560 - go(t, a - 0.05, a + 0.4, 0, 760)} w={430} h={go(t, a - 0.05, a + 0.4, 0, 760)} color={C.spot} />
      <Box x={560} y={1544} w={430} h={16} color={C.ink} />
      <Box x={90} y={1590} w={430} h={90} style={{ color: C.ink }}><Line width={430} size={84}>Right</Line></Box><Box x={560} y={1590} w={430} h={90} style={{ color: C.ink }}><Line width={430} size={84}>Don't know</Line></Box>
      {t > a && <Box x={210} y={900} w={200} h={280} style={{ color: C.white }}><Line width={170} size={300}>1</Line></Box>}
      {t > b && <Box x={690} y={1260} w={200} h={280} style={{ color: C.ink }}><Line width={180} size={300}>0</Line></Box>}
    </Sheet>
  );
};
const S9 = () => {
  const { t, at } = useScene();
  const g = at("a#1") - 0.08, h = at("Honesty") - 0.05, hit = go(t, at("one"), at("one") + 0.3, 0, 1);
  return (
    <Sheet color={t > h ? C.ink : C.spot}>
      <Art>{t > g && Array.from({ length: 365 }, (_, n) => { const me = n === 225; return <circle key={n} cx={108 + (n % 19) * 48} cy={800 + Math.floor(n / 19) * 48} r={me && t < h ? 15 + 22 * hit : go(t, g + n * 0.0012, g + n * 0.0012 + 0.1, 0, 15)} fill={me && t < h ? C.paper : C.white} opacity={t > h ? 0.18 : me ? 1 : 0.5} />; })}</Art>
      <Asset name="cake" x={go(t, g, g + 0.45, 100, 290)} y={go(t, g, g + 0.45, 830, 1310)} h={go(t, g, g + 0.45, 720, 480)} style={{ opacity: t > h ? 0 : 1 }} />
      <Block color={C.white} until="a#1" lines={[["Ask for", 190], ["a stranger's", 160], ["birthday.", 180]]} />
      <Block color={C.white} after="birthday." until="Honesty" lines={[["A guess has a", 150], ["one in 365", 190], ["chance.", 160]]} />
      <Block color={C.paper} after="Honesty" lines={[["Honesty", 230], ["has none.", 210]]} />
    </Sheet>
  );
};
const S10 = () => {
  const { t, at } = useScene();
  const e = at("even") - 0.05, w = Math.round(go(t, e, at("isn't") + 0.2, 900, 100));
  return (
    <Sheet color={t > e ? C.white : C.paper}>
      <Block color={C.ink} until="even" lines={[["So AI learned", 160], ["to sound", 210]]} />
      {t > e && <Block color={C.ink} after="even" lines={[["even when", 200], ["it isn't.", 260]]} />}
      {t > at("sure") - 0.02 && <Box x={90} y={820} w={900} h={600} style={{ color: C.spot }}><Line width={900} size={520} weight={w}>sure</Line></Box>}
    </Sheet>
  );
};
const S11 = () => {
  const { t, at } = useScene();
  const p = at("Punish") - 0.06;
  const row = (y: number, label: string, mark: string, when: number, color: string) => t > when - 0.1 && (
    <><Hand x={70} y={y} size={150} from={when - 0.1} over={0.35}>{label}</Hand>{t > when + 0.3 && <Box x={770} y={y - 10} w={220} h={180} style={{ color, transform: `scale(${go(t, when + 0.3, when + 0.45, 1.3, 1)})` }}><Line width={220} size={190}>{mark}</Line></Box>}</>
  );
  return (
    <Sheet color={t > p ? C.white : C.spot}>
      {t > p && <Art><Rules from={1000} n={10} /></Art>}
      <Block y={560} color={C.white} until="Punish" lines={[["One fix?", 330]]} />
      {t > p && <Block color={C.ink} after="Punish" lines={[["Punish", 210], ["confident mistakes", 110], ["more than", 160], ["honest doubt.", 150]]} />}
      {row(1035, "14 August!", "-2", at("mistakes"), C.spot)}{row(1335, "I don't know", "0", at("doubt"), C.ink)}
    </Sheet>
  );
};
const S12 = () => {
  const { t, at } = useScene();
  const a = at("where");
  return (
    <Sheet color={C.paper}>
      <Block color={C.ink} lines={[["Until then,", 190], ["ask it:", 260]]} />
      {t > a - 0.12 && <Art style={{ transformOrigin: "200px 1560px", transform: `scale(${go(t, a - 0.12, a + 0.15, 0.3, 1)})` }}><path d="M60 800H1020V1440H420L200 1620V1440H60Z" fill={C.white} stroke={C.ink} strokeWidth={14} strokeLinejoin="round" /></Art>}
      {t > a - 0.02 && <Block x={130} width={820} y={890} color={C.spot} after="where" lines={[["where did you", 190], ["get that?", 260]]} />}
    </Sheet>
  );
};
const S13 = () => {
  const { at } = useScene();
  return (
    <Sheet color={C.spot}>
      <Block color={C.white} lines={[["Then check", 200], ["it yourself.", 210]]} />
      <Art><rect x={215} y={830} width={650} height={650} fill={C.white} stroke={C.ink} strokeWidth={34} /><Ink d="M330 1150L510 1340L900 740" from={at("check") + 0.1} over={0.35} w={110} color={C.paper} /></Art>
    </Sheet>
  );
};
const scenes: ComponentType[] = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13];

/** Each scene is a sheet slapped down on the pile. */
export const Ai = ({ wrap, times }: { wrap: (n: number, el: ReactNode) => ReactNode; times: number[] }) => {
  const { t } = useClock();
  return <AbsoluteFill>{scenes.map((S, n) => {
    const a = times[n] - 0.14; if (n && t < a) return null; if (times[n + 1] !== undefined && t > times[n + 1] + 0.3) return null;
    const p = n ? go(t, a, a + 0.3, 1, 0, out) : 0;
    return <AbsoluteFill key={n} style={{ transform: p ? `translateY(${p * 2000}px) rotate(${p * (n % 2 ? 9 : -9)}deg)` : undefined }}>{wrap(n, <S />)}</AbsoluteFill>;
  })}</AbsoluteFill>;
};
