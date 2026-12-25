import type { ComponentType, ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import { Art, Asset, Block, Box, INKS, Sheet, go, inn, rnd, useScene } from "./kit";
import { useClock } from "./clock";
const C = INKS.history;
const R = 82, DX = 180, DY = 156;

/** 1950s wallpaper: atomic starbursts. */
const Wallpaper = ({ a = C.paper, b = C.spot, id = "w", w = 1080, h = 1920 }: { a?: string; b?: string; id?: string; w?: number; h?: number }) => (
  <svg width={w} height={h} style={{ position: "absolute", background: a }}>
    <defs><pattern id={id} width={360} height={312} patternUnits="userSpaceOnUse">
      {[[90, 78], [270, 234]].map(([x, y], n) => (
        <g key={n} transform={`translate(${x} ${y}) scale(.67)`} fill={b}>{Array.from({ length: 8 }, (_, k) => <path key={k} transform={`rotate(${k * 45})`} d={k % 2 ? "M0-12L7-52L0-74L-7-52Z" : "M0-10C26-40 22-92 0-112C-22-92-26-40 0-10Z"} />)}<circle r={13} fill={C.ink} /></g>
      ))}
    </pattern></defs>
    <rect width={w} height={h} fill={`url(#${id})`} />
  </svg>
);
const Dome = () => <defs><radialGradient id="dome" cx=".38" cy=".3" r=".78"><stop offset="0" stopColor="#fff" stopOpacity=".62" /><stop offset=".45" stopColor="#fff" stopOpacity=".12" /><stop offset=".86" stopColor={C.ink} stopOpacity=".12" /><stop offset="1" stopColor={C.ink} stopOpacity=".42" /></radialGradient></defs>;
const Bubble = ({ x, y, s = 1, flat }: { x: number; y: number; s?: number; flat?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {flat ? <g stroke={C.ink} strokeOpacity={0.55} fill="none" strokeWidth={4}><circle r={R - 6} /><path d="M-44-20L-8 4L-26 40M12-46L-8 4L46 22" /></g>
      : <><circle r={R} fill="url(#dome)" /><path d="M-52-22A58 58 0 0 1-14-56" stroke="#fff" strokeWidth={13} strokeLinecap="round" fill="none" /><path d="M56 24A62 62 0 0 1 26 56" stroke="#fff" strokeOpacity={0.6} strokeWidth={6} strokeLinecap="round" fill="none" /></>}
  </g>
);
/** A sheet of plastic bubbles. `grow` gives each one's size (0 to 1), `flat` says which have popped. */
const Bubbles = ({ grow, flat, cols = 7, rows = 13 }: { grow?: (r: number, c: number) => number; flat?: (r: number, c: number) => boolean; cols?: number; rows?: number }) => (
  <Art><Dome />{Array.from({ length: rows * cols }, (_, i) => { const r = Math.floor(i / cols), c = i % cols, s = grow ? grow(r, c) : 1; return s > 0.01 && <Bubble key={i} x={c * DX + (r % 2 ? DX / 2 : 0)} y={r * DY + 30} s={s} flat={flat?.(r, c)} />; })}</Art>
);

const S1 = () => {
  const { t } = useScene();
  return (
    <Sheet color={C.paper}>
      <Wallpaper /><Bubbles flat={(r, c) => rnd(r * 9 + c) < (t - 0.8) * 0.12} />
      <Box x={0} y={400} w={1080} h={690} color={C.ink} />
      <Block y={462} color={C.paper} lines={[["Bubble wrap", 190], ["was supposed to be", 110], ["wallpaper.", 215]]} gap={34} />
    </Sheet>
  );
};
const S2 = () => {
  const { t, at } = useScene();
  const p = go(t, at("seal") - 0.1, at("together") + 0.1, 1, 0);
  return (
    <Sheet color={C.spot}>
      <Block color={C.white} until="Two" lines={[["1957.", 330]]} />
      {[0, 1].map((n) => (
        <Box key={n} x={n * 540 + (n ? 1 : -1) * p * 380} y={800} w={540} h={1120} style={{ overflow: "hidden", transform: n ? "scaleX(-1)" : undefined }}><Asset name="curtain" x={-150} y={0} h={1240} /></Box>
      ))}
      {t > at("Two") - 0.1 && <Block color={C.white} after="1957." lines={[["Two inventors", 140], ["seal two shower", 130], ["curtains together.", 130]]} />}
    </Sheet>
  );
};
const S3 = () => {
  const { t, at } = useScene();
  const a = at("trapped"), b = at("Bubbles");
  return (
    <Sheet color={C.paper}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.55 }}><Asset name="curtain" x={-500} y={0} h={1920} /></div>
      <Bubbles grow={(r, c) => { const d = Math.hypot(r - 8, c - 3); return r === 8 && c === 3 ? go(t, a - 0.1, a + 0.5, 0, 1) : go(t, b + d * 0.05, b + d * 0.05 + 0.3, 0, 1); }} />
      <Box x={0} y={200} w={1080} h={530} color={C.ink} />
      <Block color={C.paper} until="Bubbles" lines={[["Air gets", 210], ["trapped.", 230]]} />
      <Block color={C.paper} after="Bubbles" lines={[["Bubbles", 230], ["everywhere.", 200]]} />
    </Sheet>
  );
};
/** A 1950s living room, drawn in one ink. */
const Room = ({ drop }: { drop: number }) => (
  <>
    <Box x={0} y={0} w={1080} h={1590} style={{ overflow: "hidden", transformOrigin: "0 0", transform: `rotate(${drop * 24}deg) translateY(${drop * 1500}px)` }}><Wallpaper id="room" /><Bubbles /></Box>
    <Art>
      <rect y={1590} width={1080} height={330} fill={C.ink} />
      <g fill={C.ink}><rect x={250} y={1310} width={640} height={210} rx={50} /><rect x={200} y={1400} width={110} height={170} rx={40} /><rect x={830} y={1400} width={110} height={170} rx={40} /><path d="M290 1560L262 1660H282L322 1560ZM850 1560L878 1660H858L818 1560Z" /></g>
      <g fill={C.spot}><rect x={300} y={1430} width={260} height={90} rx={26} /><rect x={580} y={1430} width={260} height={90} rx={26} /></g>
      <g><rect x={108} y={1230} width={12} height={380} fill={C.ink} /><path d="M60 1230H168L144 1090H84Z" fill={C.white} /><rect x={64} y={1604} width={100} height={16} fill={C.paper} /></g>
    </Art>
  </>
);
const S4 = () => (
  <Sheet color={C.white}>
    <Room drop={0} />
    <Box x={0} y={200} w={1080} h={690} color={C.ink} />
    <Block color={C.paper} lines={[["They think:", 150], ["this belongs", 180], ["on your wall!", 190]]} />
  </Sheet>
);
const S5 = () => {
  const { t, at } = useScene();
  return <Sheet color={C.white}><Room drop={go(t, at("agrees") - 0.05, at("agrees") + 0.7, 0, 1, inn)} /><Box x={0} y={200} w={1080} h={530} color={C.spot} /><Block color={C.white} lines={[["Nobody", 240], ["agrees.", 240]]} /></Sheet>;
};
const S6 = () => {
  const { t, at } = useScene();
  const a = at("greenhouses");
  return (
    <Sheet color={C.spot}>
      <Asset name="greenhouse" x={-420 - t * 18} y={790} h={1200} />
      <div style={{ position: "absolute", inset: 0, clipPath: "inset(790px 0 0 0)" }}><Bubbles grow={(r, c) => go(t, a - 0.35 + (r + c) * 0.03, a + (r + c) * 0.03, 0, 1)} /></div>
      <Block color={C.white} until="Insulation" lines={[["So they", 220], ["try again.", 210]]} />
      <Block color={C.white} after="Insulation" lines={[["Insulation, for", 150], ["greenhouses.", 180]]} />
    </Sheet>
  );
};
const S7 = () => {
  const { t, at } = useScene();
  const f = Math.max(0, t - at("flops") - 0.1), g = Math.min(1, (f / 0.32) ** 2), b = f > 0.32 ? Math.exp(-(f - 0.32) * 8) * Math.abs(Math.sin((f - 0.32) * 13)) : 0;
  return <Sheet color={C.ink}><Block y={400} width={840} color={C.paper} lines={[["That flops", 200], ["too.", 330]]} style={{ transformOrigin: "0 100%", transform: `translateY(${g * 770 - b * 130}px) rotate(${g * 13 - b * 5}deg)` }} /></Sheet>;
};
const S8 = () => {
  const { t, at } = useScene();
  const f = at("failures"), q = at("Most");
  return (
    <Sheet color={C.paper}>
      <Block color={C.ink} until="Most" lines={[["Two failures.", 180], ["One product.", 180]]} />
      <Block color={C.ink} after="Most" lines={[["Most people", 180], ["would quit.", 200]]} />
      <Art><Dome />
        <Bubble x={300} y={920} s={2.3} flat={t > f - 0.1} /><Bubble x={780} y={920} s={2.3} flat={t > f + 0.2} />
        {t > at("One") - 0.05 && <Bubble x={540} y={1370} s={go(t, at("One") - 0.05, at("One") + 0.3, 0, 3.1) + Math.sin(Math.max(0, t - q) * 9) * 0.05} />}
      </Art>
    </Sheet>
  );
};
const S9 = () => {
  const { t, at } = useScene();
  const e = at("expensive") - 0.35;
  return (
    <Sheet color={t > e ? C.spot : C.paper}>
      <Asset name="computer" x={-420 - t * 14} y={840} h={1310} />
      <Block color={C.ink} until="It's" lines={[["Then IBM builds", 140], ["a new computer.", 150]]} />
      {t > e && <Block color={C.white} after="computer." lines={[["It's expensive.", 160], ["It's delicate.", 180]]} />}
    </Sheet>
  );
};
const S10 = () => {
  const { t, at } = useScene();
  return (
    <Sheet color={C.paper}>
      <Block color={C.ink} lines={[["How do you", 180], ["ship it?", 300]]} />
      <Asset name="box" x={90} y={go(t, 0, 0.45, 1920, 860)} h={800} rot={go(t, at("ship"), at("ship") + 0.12, 0, -5) + go(t, at("ship") + 0.12, at("ship") + 0.35, 0, 5)} />
    </Sheet>
  );
};
const S11 = () => {
  const { t, at } = useScene();
  const a = at("wrap"), p = go(t, a - 0.1, a + 0.55, 0, 1, (x) => x);
  return (
    <Sheet color={C.spot}>
      <Asset name="box" x={90} y={860} h={800} />
      <div style={{ position: "absolute", left: 70, top: 830, width: 940, height: 870, overflow: "hidden", clipPath: `inset(0 ${(1 - p) * 100}% 0 0 round 60px)` }}><div style={{ position: "absolute", left: -90, top: -300, opacity: 0.93 }}><Wallpaper id="wrapw" /><Bubbles /></div></div>
      <Block color={C.white} lines={[["You wrap it...", 180], ["in failed", 170], ["wallpaper.", 180]]} />
    </Sheet>
  );
};
const S12 = () => {
  const { t } = useScene();
  return (
    <Sheet color={C.ink}>
      <Art><Dome />
        <circle cx={540} cy={1330} r={430} fill={C.spot} />
        <g fill="none" stroke={C.paper} strokeWidth={7} opacity={0.8}>{[0, 1, 2].map((n) => { const w = Math.abs(Math.cos(((t * 0.35 + n / 3) % 1) * Math.PI)) * 430; return <ellipse key={n} cx={540} cy={1330} rx={w} ry={430} />; })}<path d="M110 1330H970M168 1115H912M168 1545H912" /></g>
      </Art>
      {Array.from({ length: 9 }, (_, n) => { const a = n * 0.698 + t * 0.7, z = Math.sin(a * 1 + 0.4); return <Asset key={n} name="box" x={540 + Math.cos(a) * 470 - 105} y={1330 + z * 330 - 95} h={190} rot={Math.sin(a) * 14} />; })}
      <Block color={C.paper} lines={[["Now it protects", 140], ["parcels all over", 140], ["the world.", 200]]} />
    </Sheet>
  );
};
const S13 = () => {
  const { t, at } = useScene();
  const p = go(t, at("wrong"), at("place") + 0.25, 0, 1);
  return (
    <Sheet color={C.paper}>
      <Art><Dome />
        {Array.from({ length: 30 }, (_, i) => { const r = Math.floor(i / 6), c = i % 6; return !(r === 2 && c === 3) && <Bubble key={i} x={c * DX + (r % 2 ? 0 : 90)} y={1090 + r * DY} />; })}
        <g><circle cx={3 * DX + 90} cy={1090 + 2 * DY} r={R - 4} fill="none" stroke={C.ink} strokeWidth={5} strokeDasharray="16 14" />
          <circle cx={860 + (3 * DX + 90 - 860) * p} cy={870 + (1090 + 2 * DY - 870) * p} r={R} fill={C.spot} /><Bubble x={860 + (3 * DX + 90 - 860) * p} y={870 + (1090 + 2 * DY - 870) * p} /></g>
      </Art>
      <Block color={C.ink} until="It" lines={[["The idea was", 160], ["never bad.", 210]]} />
      <Block color={C.ink} after="It" lines={[["It was just in", 150], ["the wrong place.", 150]]} />
    </Sheet>
  );
};
const S14 = () => {
  const { t, at } = useScene();
  const u = t - at("Pop"), flat = u > 0;
  return (
    <Sheet color={flat ? C.spot : C.paper}>
      {!flat && <Art><Dome /><circle cx={540} cy={960} r={400} fill={C.spot} /><Bubble x={540} y={960} s={4.9} /></Art>}
      {flat && <Art>{Array.from({ length: 18 }, (_, n) => { const a = (n / 18) * 6.283; const d = go(t, at("Pop"), at("Pop") + 0.45, 380, 700 + rnd(n) * 260); return <path key={n} d={`M${540 + Math.cos(a) * d} ${960 + Math.sin(a) * d}L${540 + Math.cos(a) * (d + 130)} ${960 + Math.sin(a) * (d + 130)}`} stroke={C.white} strokeWidth={26} strokeLinecap="round" opacity={go(t, at("Pop") + 0.25, at("Pop") + 0.6, 1, 0)} />; })}</Art>}
      <Block y={740} color={C.white} lines={[["Pop.", 480]]} />
    </Sheet>
  );
};
const scenes: ComponentType[] = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14];
const from: [number, number][] = [[540, 960], [270, 1300], [540, 1280], [820, 1100], [300, 1000], [800, 1500], [540, 800], [300, 920], [540, 1370], [250, 1200], [540, 1260], [540, 1260], [860, 870], [540, 960]];

/** Each scene swells out of a bubble in the one before. */
export const History = ({ wrap, times }: { wrap: (n: number, el: ReactNode) => ReactNode; times: number[] }) => {
  const { t } = useClock();
  return <AbsoluteFill>{scenes.map((S, n) => {
    const a = times[n] - 0.08, next = times[n + 1] === undefined ? 1e9 : times[n + 1] + 0.3;
    if (t < a && n > 0) return null; if (t > next) return null;
    const r = n === 0 ? 2300 : go(t, a, a + 0.36, 0, 2000, inn);
    return <AbsoluteFill key={n} style={r < 2000 ? { clipPath: `circle(${r}px at ${from[n][0]}px ${from[n][1]}px)` } : undefined}>{wrap(n, <S />)}</AbsoluteFill>;
  })}</AbsoluteFill>;
};
