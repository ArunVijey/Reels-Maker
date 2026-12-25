import type { ComponentType, ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import { Art, Asset, Block, Box, INKS, Line, Sheet, go, inn, rnd, useScene } from "./kit";
import { useClock } from "./clock";
const C = INKS.mistake;
const Y = 306; // headlines hang below the bar

/** Green engineering pad. */
const Pad = ({ children }: { children?: ReactNode }) => (
  <Sheet color={C.paper}>
    <Art>
      <defs><pattern id="pad" width={54} height={54} patternUnits="userSpaceOnUse"><path d="M54 0H0V54" fill="none" stroke="#9CC38B" strokeWidth={2} /></pattern></defs>
      <rect width={1080} height={1920} fill="url(#pad)" />
    </Art>
    {children}
  </Sheet>
);
/** The missing symbol. It sits over every headline until the moment it goes. */
const Bar = ({ x = 90, y = 238, w = 900, h = 40, style }: { x?: number; y?: number; w?: number; h?: number; style?: object }) => <Box x={x} y={y} w={w} h={h} color={C.spot} style={style} />;
const Rocket = ({ x, y, rot = 0, s = 1, flame = 0, body = C.ink, band = C.paper }: { x: number; y: number; rot?: number; s?: number; flame?: number; body?: string; band?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    {flame > 0 && <path d={`M-24 100C-30 ${140 + flame * 40} -8 ${150 + flame * 60} 0 ${190 + flame * 90}C8 ${150 + flame * 60} 30 ${140 + flame * 40} 24 100Z`} fill={C.spot} />}
    <path d="M0-120C26-84 32-40 32 0V92H-32V0C-32-40-26-84 0-120Z" fill={body} /><path d="M-32 40L-62 108H-32ZM32 40L62 108H32Z" fill={body} /><path d="M-32-6H32V14H-32Z" fill={band} />
  </g>
);
type P = [number, number];
/** Sample a chain of cubic curves into points. */
const trace = (from: P, segs: [P, P, P][]) => {
  const pts: P[] = [from]; let a = from;
  for (const [b, c, d] of segs) { for (let n = 1; n <= 60; n++) { const u = n / 60, v = 1 - u; pts.push([0, 1].map((k) => v ** 3 * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u ** 3 * d[k]) as P); } a = d; }
  return pts;
};
const ride = (pts: P[], p: number) => {
  const n = Math.max(1, Math.min(pts.length - 1, p * (pts.length - 1))), i = Math.floor(n), f = n - i, a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)], q = pts[i - 1];
  const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
  const [dx, dy] = i + 1 < pts.length ? [b[0] - a[0], b[1] - a[1]] : [a[0] - q[0], a[1] - q[1]];
  return { x, y, rot: Math.atan2(dx, -dy) * 57.3, d: "M" + pts.slice(0, i + 1).map((v) => v.join(" ")).join("L") + `L${x} ${y}` };
};
const plan = trace([150, 1920], [[[190, 1500], [300, 1230], [640, 900]]]);
const swerve = trace([150, 1920], [[[180, 1640], [235, 1470], [350, 1320]], [[470, 1160], [660, 1150], [710, 1260]], [[770, 1390], [560, 1430], [590, 1560]], [[620, 1690], [800, 1690], [890, 1560]]]);

const S1 = () => {
  const { t } = useScene();
  return (
    <Sheet color={C.ink}>
      <Asset name="rocket" x={-60} y={890 - t * 26} h={1750} style={{ maskImage: "linear-gradient(transparent, #000 12%)" }} />
      <Bar w={go(t, 0, 0.35, 0, 900)} />
      <Block y={Y} color={C.white} lines={[["One missing", 150], ["symbol", 210], ["helped destroy", 120], ["a NASA rocket.", 130]]} />
    </Sheet>
  );
};
const S2 = () => {
  const { t, at, dur } = useScene();
  const r = ride(plan, go(t, at("lifts") - 0.1, dur + 0.4, 0, 0.72, (x) => x * x * (2 - x)));
  return (
    <Pad>
      <Art><path d={ride(plan, 1).d} stroke={C.ink} strokeWidth={8} strokeDasharray="28 24" fill="none" /><path d={r.d} stroke={C.spot} strokeWidth={34} fill="none" strokeLinecap="round" /></Art>
      <Asset name="venus" x={640} y={760} h={330} />
      <Art><Rocket {...r} s={1.2} /></Art>
      <Bar /><Block y={Y} color={C.ink} lines={[["July, 1962.", 150], ["Mariner 1", 170], ["lifts off for Venus.", 110]]} />
    </Pad>
  );
};
const S3 = () => {
  const { t, at } = useScene();
  const lost = go(t, at("loses"), at("signal") + 0.2, 0, 1, (x) => x);
  return (
    <Sheet color={C.ink}>
      <Art>
        {Array.from({ length: 6 }, (_, n) => {
          const u = ((t * 0.9 + n / 6) % 1), r = 120 + u * 760;
          return <path key={n} d={`M${540 - r * 0.72} ${1400 - r * 0.7}A${r} ${r} 0 0 1 ${540 + r * 0.72} ${1400 - r * 0.7}`} fill="none" stroke={C.spot} strokeWidth={30 * (1 - lost * 0.75)} strokeDasharray={lost ? `${Math.max(4, 90 * (1 - lost))} ${20 + 160 * lost}` : undefined} opacity={(1 - u) * (1 - go(t, at("signal"), at("signal") + 0.35, 0, 1))} />;
        })}
        <g fill={C.paper}><path d="M250 1370A290 290 0 0 0 830 1370Z" /><rect x={526} y={1180} width={28} height={220} /><circle cx={540} cy={1180} r={34} /><path d="M480 1640H600L700 1920H380Z" /></g>
      </Art>
      <Bar /><Block y={Y} color={C.white} lines={[["Then its antenna", 140], ["loses the signal.", 150]]} />
    </Sheet>
  );
};
const S4 = () => {
  const { t } = useScene();
  return (
    <Sheet color={C.paper}>
      <Asset name="computer_green" x={-430 - t * 14} y={830} h={1300} />
      <Bar /><Block y={Y} color={C.ink} until="The" lines={[["That's okay.", 230]]} />
      <Block y={Y} color={C.ink} after="The" lines={[["The computer", 180], ["is meant to cope.", 150]]} />
    </Sheet>
  );
};
const S5 = () => {
  const { t, at } = useScene();
  const f = Math.max(0, t - at("missing")), fall = { transform: `translateY(${f * f * 3400}px) rotate(${f * 70}deg)` };
  const on = t > at("tiny") - 0.02;
  return (
    <Pad>
      <Bar style={{ transform: `translateY(${f * f * 2600}px) rotate(${-f * 26}deg)` }} />
      <Block y={Y} color={C.ink} lines={[["But in the code,", 130], ["one tiny bar", 170]]} />
      <Art><g transform="translate(130 60) scale(.8)">
        <circle cx={500} cy={860} r={36} fill={C.ink} />
        <g fill="none" stroke={C.ink} strokeWidth={62} strokeLinejoin="round" strokeLinecap="round"><path d="M352 1460V970H520a138 138 0 0 1 0 276H352M520 1246L700 1460" /><path d="M790 1560V1430M790 1470c22-46 110-52 110 22V1560" strokeWidth={34} /></g>
      </g></Art>
      {f > 0 && <Box x={370} y={655} w={320} h={36} style={{ boxSizing: "border-box", border: `6px dashed ${C.spot}` }} />}
      {on && <Bar x={370} y={655} w={go(t, at("tiny"), at("tiny") + 0.25, 0, 320)} h={36} style={fall} />}
      <Block y={1350} color={C.ink} after="above" lines={[["above a letter", 130], ["is missing.", 170]]} />
    </Pad>
  );
};
const S6 = () => {
  const { t, at } = useScene();
  return (
    <Pad>
      <Art>
        <path d="M60 1700C330 1500 420 1240 1020 1040" stroke={C.ink} strokeWidth={12} fill="none" />
        {Array.from({ length: 22 }, (_, n) => {
          const s = at("sees") + n * 0.075, x = 110 + rnd(n) * 860, y = 880 + rnd(n + 50) * 800, p = go(t, s, s + 0.16, 2.2, 1);
          return t > s && <g key={n} transform={`translate(${x} ${y}) scale(${p})`} stroke={C.spot} strokeWidth={15} fill="none"><path d="M-34-34L34 34M34-34L-34 34" /></g>;
        })}
      </Art>
      <Block y={Y} color={C.ink} lines={[["Now the computer", 130], ["sees problems", 160], ["that aren't there.", 130]]} />
    </Pad>
  );
};
const S7 = () => {
  const { t, at, dur } = useScene();
  const a = at("steers"), b = at("steers", 1), c = at("swerves");
  const p = t < b ? go(t, a - 0.2, b, 0.02, 0.32, (x) => x) : t < c ? go(t, b, c, 0.32, 0.56, (x) => x) : go(t, c, dur + 0.2, 0.56, 1, (x) => x);
  const r = ride(swerve, p);
  return (
    <Pad>
      <Art><path d={ride(plan, 1).d} stroke={C.ink} strokeWidth={8} strokeDasharray="28 24" fill="none" /><path d={r.d} stroke={C.spot} strokeWidth={40} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Art>
      <Asset name="venus" x={650} y={750} h={330} />
      <Art><Rocket {...r} s={1.35} /></Art>
      <Block y={Y} color={C.ink} until="The" lines={[["So it steers.", 180], ["And steers.", 200]]} />
      <Block y={Y} color={C.ink} after="The" lines={[["The rocket", 170], ["swerves.", 220]]} />
    </Pad>
  );
};
const burst = (r: number, seed: number) => "M" + Array.from({ length: 36 }, (_, n) => { const a = (n / 36) * 6.283, q = r * (n % 2 ? 0.55 + rnd(n + seed) * 0.15 : 0.85 + rnd(n + seed) * 0.4); return `${Math.cos(a) * q} ${Math.sin(a) * q}`; }).join("L") + "Z";
const S8 = () => {
  const { t, at } = useScene();
  const b = at("blow"), u = t - b, sec = Math.round(go(t, 0, b, 0, 293, (x) => x));
  const k = u > 0 ? Math.exp(-u * 6) * Math.sin(u * 70) * 26 : 0;
  return (
    <Sheet color={C.ink}>
      <div style={{ position: "absolute", inset: 0, transform: `translate(${k}px,${-k}px)` }}>
        <Block y={Y} color={C.paper} until="they" lines={[["Less than", 170], ["five minutes", 180], ["after launch,", 170]]} />
        {u < 0 && <Box x={90} y={1010} w={900} h={400} style={{ color: C.spot }}><Line width={900} size={420}>{`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`}</Line></Box>}
        {u > -0.04 && <Art><g transform="translate(540 1330)">
          <path d={burst(go(t, b - 0.04, b + 0.5, 60, 1900), 1)} fill={C.spot} /><path d={burst(go(t, b + 0.03, b + 0.7, 20, 640), 9)} fill={C.white} /><path d={burst(go(t, b + 0.12, b + 0.9, 0, 380), 20)} fill={C.ink} />
          {Array.from({ length: 14 }, (_, n) => { const a = rnd(n) * 6.283, d = go(t, b, b + 1.4, 40, 500 + rnd(n + 9) * 700); return <rect key={n} x={-22} y={-9} width={30 + rnd(n) * 60} height={24} fill={n % 3 ? C.ink : C.white} transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d}) rotate(${n * 40 + d})`} />; })}
        </g></Art>}
        <Block y={Y} color={C.ink} after="they" lines={[["they blow", 210], ["it up.", 330]]} />
      </div>
    </Sheet>
  );
};
const S9 = () => {
  const { t, at } = useScene();
  const gone = t > at("Gone") - 0.04;
  return (
    <Sheet color={gone ? C.ink : C.spot}>
      <Block y={Y} color={C.ink} until="Gone" lines={[["Over eighteen", 150], ["million dollars.", 150]]} />
      {!gone && Array.from({ length: 11 }, (_, n) => { const s = at("eighteen") + n * 0.06; return t > s && <Box key={n} x={90} y={1560 - n * 92} w={900} h={78} color={n % 2 ? C.white : C.ink} style={{ transform: `translateX(${go(t, s, s + 0.18, 300, (rnd(n) - 0.5) * 50)}px)`, color: n % 2 ? C.ink : C.white, textAlign: "center", overflow: "hidden", display: "grid", placeItems: "center" }}><Line width={300} size={64}>$ $ $ $ $</Line></Box>; })}
      <Block y={840} color={C.white} after="Gone" lines={[["Gone.", 300]]} />
    </Sheet>
  );
};
const S10 = () => {
  const { t, at } = useScene();
  const u = Math.max(0, t - at("try") + 0.1);
  return (
    <Pad>
      <Art><rect x={0} y={1700} width={1080} height={220} fill={C.ink} /><Rocket x={540} y={1330 - u * u * 420} s={3.3} flame={u > 0 ? 0.7 + Math.sin(t * 60) * 0.3 : 0} /></Art>
      <Block y={Y} color={C.ink} lines={[["Five weeks later,", 140], ["they try again.", 160]]} />
    </Pad>
  );
};
const S11 = () => {
  const { t, at, dur } = useScene();
  return (
    <Sheet color={C.ink}>
      <Art>{Array.from({ length: 70 }, (_, n) => <circle key={n} cx={rnd(n) * 1080} cy={rnd(n + 200) * 1920} r={2 + rnd(n + 90) * 4} fill={C.paper} opacity={0.7} />)}</Art>
      <Asset name="venus" x={go(t, 0, dur, 480, 330, (x) => x)} y={1130} h={980} />
      <Asset name="mariner2" x={go(t, 0, dur, -160, 400, (x) => x)} y={go(t, 0, dur, 1090, 850, (x) => x)} h={620} rot={go(t, 0, dur, -14, 8, (x) => x)} />
      <Block y={Y} color={C.white} after="Mariner" until="spacecraft" lines={[["Mariner 2", 200], ["becomes the first", 130]]} />
      {t > at("spacecraft") - 0.1 && <Block y={Y} color={C.white} after="spacecraft" lines={[["spacecraft to fly past", 110], ["another planet.", 160]]} />}
    </Sheet>
  );
};
const S12 = () => {
  const { t, at } = useScene();
  const tick = (word: string, nth: number, x: number) => { const p = go(t, at(word, nth) + 0.05, at(word, nth) + 0.35, 0, 1, (q) => q); return <path d="M0 130L110 250L330 0" transform={`translate(${x} 1090)`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={p ? 1 : 0} fill="none" stroke={C.ink} strokeWidth={62} />; };
  const land = at("again");
  return (
    <Pad>
      {t > land - 0.2 && <Bar y={go(t, land - 0.2, land, -80, 238, inn)} />}
      <Block y={Y} color={C.ink} until="Then" lines={[["Check", 260], ["your work.", 200]]} />
      <Block y={Y} color={C.ink} after="Then" lines={[["Then check it", 160], ["again.", 280]]} />
      <Art>{tick("work", 0, 130)}{tick("again", 0, 610)}</Art>
    </Pad>
  );
};
const scenes: ComponentType[] = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12];

/** Hard cuts on the beat. */
export const Mistake = ({ wrap, times }: { wrap: (n: number, el: ReactNode) => ReactNode; times: number[] }) => {
  const { t } = useClock();
  const n = Math.max(0, times.filter((s) => s <= t + 0.001).length - 1), S = scenes[n];
  return <AbsoluteFill>{wrap(n, <S />)}</AbsoluteFill>;
};
