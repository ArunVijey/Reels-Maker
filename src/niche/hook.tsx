import type { ComponentType, ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import { Art, Asset, Block, Box, INKS, Line, Sheet, go, inn, out, rnd, useScene } from "./kit";
import { useClock } from "./clock";
const C = INKS.hook;

/** The hand and phone. Whatever is passed in shows on its screen (1080x1712 content). */
const Phone = ({ x, y, h, rot = 0, children }: { x: number; y: number; h: number; rot?: number; children: ReactNode }) => {
  // screen corners in the 938x1500 cutout: (291,212) (805,158) (364,1025)
  const m = [(805 - 291) / 1080, (158 - 212) / 1080, (364 - 291) / 1712, (1025 - 212) / 1712, 291, 212];
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 938, height: 1500, transformOrigin: "0 0", transform: `scale(${h / 1500}) rotate(${rot}deg)` }}>
      <Asset name="phone" x={0} y={0} h={1500} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1712, overflow: "hidden", transformOrigin: "0 0", transform: `matrix(${m.join(",")})` }}>{children}</div>
      <Asset name="phone_hand" x={0} y={0} h={1500} />
    </div>
  );
};
const Fixed = ({ lines, color, y = 250 }: { lines: [string, number][]; color: string; y?: number }) => (
  <div style={{ position: "absolute", left: 90, top: y, width: 900, color, display: "flex", flexDirection: "column", gap: 16 }}>{lines.map(([s, h], n) => <Line key={n} width={900} size={h}>{s}</Line>)}</div>
);
const STOP: [string, number][] = [["Why can't you", 140], ["stop", 300], ["scrolling?", 205]];
/** The opening poster, holding a phone that shows the opening poster. */
const Nest = ({ depth, pink }: { depth: number; pink: boolean }) => (
  <Sheet color={pink ? C.spot : C.paper}>
    <Fixed color={pink ? C.white : C.ink} lines={STOP} />
    {depth > 0 && <Phone x={0} y={905} h={1560}><Nest depth={depth - 1} pink={!pink} /></Phone>}
  </Sheet>
);
/** A feed that flicks to the next post, forever. */
const Feed = ({ t, every = 0.95 }: { t: number; every?: number }) => {
  const n = Math.floor(t / every), y = (n + go(t - n * every, every - 0.42, every, 0, 1)) * 1712;
  return <>{[n, n + 1].map((k) => <div key={k} style={{ position: "absolute", top: k * 1712 - y, width: 1080, height: 1712, overflow: "hidden" }}><Nest depth={1} pink={k % 2 === 0} /></div>)}</>;
};

const S1 = () => {
  const { t } = useScene();
  return <Sheet color={C.paper}><Block color={C.ink} lines={STOP} /><Phone x={-t * 8} y={905 - t * 12} h={1560 + t * 24}><Feed t={t} /></Phone></Sheet>;
};
const S2 = () => {
  const { t, at } = useScene();
  const w = go(t, at("design") - 0.02, at("design") + 0.5, 430, 900);
  return (
    <Sheet color={C.spot}>
      <Block color={C.white} lines={[["It's not just", 140], ["willpower.", 230]]} />
      {t > at("It's", 1) - 0.02 && <Box x={90} y={840} w={900} h={300} style={{ color: C.ink }}><Line width={420} size={190}>It's</Line></Box>}
      {t > at("design") - 0.02 && <Box x={90} y={1030} w={900} h={400} style={{ color: C.ink }}><Line width={w} size={330}>design.</Line></Box>}
    </Sheet>
  );
};
const S3 = () => {
  const { t, at } = useScene();
  return (
    <Sheet color={C.ink}>
      <Block color={C.paper} lines={[["Old websites", 160], ["had pages.", 210]]} />
      {[3, 2, 1].map((n) => {
        const p = go(t, at("websites") + n * 0.13, at("websites") + n * 0.13 + 0.45, 1, 0);
        return (
          <Box key={n} x={90 + (n - 1) * 130} y={740 + (n - 1) * 90 + p * 1300} w={640} h={1000} color={n === 2 ? C.paper : C.white} style={{ transform: `rotate(${(n - 2) * 3}deg)`, color: C.ink }}>
            {[0, 1, 2, 3].map((k) => <Box key={k} x={60} y={70 + k * 60} w={[520, 480, 520, 300][k]} h={24} color={n === 2 ? C.white : C.paper} />)}
            <Box x={60} y={420} w={200} h={400}><Line width={230} size={420}>{String(n)}</Line></Box>
          </Box>
        );
      })}
    </Sheet>
  );
};
const S4 = () => {
  const { t, at } = useScene();
  const press = go(t, at("next") - 0.05, at("next") + 0.08, 0, 1) - go(t, at("next") + 0.12, at("next") + 0.3, 0, 1);
  const show = at("choose");
  return (
    <Sheet color={C.white}>
      {[0, 1, 2].map((n) => <Box key={n} x={90} y={70 + n * 52} w={[900, 860, 520][n]} h={24} color={C.paper} />)}
      <Block y={275} color={C.ink} lines={[["You reached", 160], ["the bottom,", 210]]} />
      <Block y={655} color={C.ink} after="and" lines={[["and you had to choose.", 100]]} />
      {[1, 2, 3, 4, 5].map((n) => t > show + n * 0.05 && (
        <Box key={n} x={90 + (n - 1) * 183} y={800} w={168} h={168} color={n === 1 ? C.ink : C.paper} style={{ color: n === 1 ? C.white : C.ink, display: "grid", placeItems: "center" }}><Line width={62} size={110}>{String(n)}</Line></Box>
      ))}
      <Box x={90} y={984} w={900} h={250} color={C.spot} style={{ visibility: t > show + 0.3 ? "visible" : "hidden", transform: `scale(${1 - press * 0.06})` }} />
      <Block x={140} width={800} y={1030} color={C.white} after="Click" lines={[["Click next...", 180]]} />
      <Box x={0} y={go(t, at("or") - 0.12, at("or") + 0.25, 1920, 1300)} w={1080} h={640} color={C.ink} />
      <Block y={1370} color={C.paper} after="or" lines={[["or leave.", 210]]} />
    </Sheet>
  );
};
const S5 = () => {
  const { t, at } = useScene();
  const o = go(t, at("exit") - 0.25, at("exit") + 0.45, 0, 1);
  return (
    <Sheet color={C.ink}>
      <Block color={C.paper} lines={[["That tiny pause", 150], ["was your exit.", 180]]} />
      <Art>
        <path d={`M330 1620H750L${750 + 330 * o} 1920H${330 - 330 * o}Z`} fill={C.spot} opacity={o} />
        <rect x={330} y={760} width={420} height={860} fill={o > 0 ? C.white : C.paper} />
        <path d={`M330 760L${750 - 300 * o} ${760 - 70 * o}V${1620 + 110 * o}L330 1620Z`} fill={C.paper} />
        <circle cx={690 - 285 * o} cy={1200 + 20 * o} r={22} fill={C.ink} />
      </Art>
    </Sheet>
  );
};
const S6 = () => {
  const { t, at } = useScene();
  const f = Math.max(0, t - at("removed"));
  return (
    <Sheet color={C.paper}>
      <Block color={C.ink} lines={[["Then, in 2006,", 150], ["a designer", 200], ["removed it.", 210]]} />
      <Box x={90} y={1010 + f * f * 2600} w={900} h={270} color={C.spot} style={{ color: C.white, padding: "42px 50px", boxSizing: "border-box", transformOrigin: "8% 0", transform: `rotate(${Math.min(48, f * 95)}deg)` }}><Line width={800} size={190}>Next page</Line></Box>
    </Sheet>
  );
};
const S7 = () => {
  const { t, at } = useScene();
  const a = at("keeps") - 0.15, u = Math.max(0, t - a), phase = u * 1.7 + u * u * 0.9, k = 0.85;
  return (
    <Sheet color={C.spot}>
      <Block color={C.white} lines={[["No bottom.", 170], ["No next button.", 150], ["The page just", 160]]} />
      {t < at("No", 1) + 0.05 && <Box x={0} y={1500} w={1080} h={420} color={C.ink} style={{ transform: `translateY(${go(t, at("bottom") - 0.1, at("bottom") + 0.35, 0, 600, inn)}px)` }} />}
      {t < a && <Box x={90} y={860} w={900} h={260} style={{ color: C.white, background: t < at("next") ? C.ink : undefined, border: t < at("next") ? undefined : `10px dashed ${C.ink}`, boxSizing: "border-box", padding: "46px 50px" }}>{t < at("next") && <Line width={800} size={180}>Next page</Line>}</Box>}
      {t > a && <div style={{ position: "absolute", left: 0, top: 740, width: 1080, height: 1180, overflow: "hidden" }}>
        {Array.from({ length: 19 }, (_, i) => {
          const n = i + Math.floor(phase) - 1, d = n - phase, w = Math.min(1060, 900 * k ** d), top = 20 + (175 / (1 - k)) * (1 - k ** d);
          return <div key={n} style={{ position: "absolute", left: 540 - w / 2, top, width: w, color: n % 2 ? C.ink : C.white }}><Line width={w} size={215 * k ** d}>{n % 2 ? "loading" : "keeps"}</Line></div>;
        })}
      </div>}
    </Sheet>
  );
};
const S8 = () => {
  const { t, at } = useScene();
  const many = at("never");
  return (
    <Sheet color={C.ink}>
      <Block color={C.white} until="He#1" lines={[["He wanted", 210], ["to help people.", 170]]} />
      {t > at("He", 1) - 0.06 && <Block color={C.paper} after="people." lines={[["He says he", 150], ["never saw", 160], ["the consequences", 130], ["coming.", 190]]} />}
      {t < many - 0.05 && <Phone x={60 - t * 8} y={900 - t * 14} h={1500 + t * 20}><Feed t={t} every={1.3} /></Phone>}
      {t >= many - 0.05 && Array.from({ length: 16 }, (_, n) => {
        const c = n % 4, r = Math.floor(n / 4), order = [5, 6, 9, 4, 10, 1, 7, 2, 8, 0, 11, 3, 13, 12, 14, 15].indexOf(n);
        const s = many - 0.05 + order * 0.06, p = go(t, s, s + 0.3, 1, 0);
        return <div key={n} style={{ position: "absolute", left: c * 270 - 10 + (r % 2) * 40, top: 880 + r * 285 + p * 1300 }}><Phone x={0} y={0} h={440}><Sheet color={n % 3 ? C.spot : C.paper}>{[0, 1, 2, 3, 4, 5].map((k) => <Box key={k} x={120} y={((k * 330 - t * 900) % 1980 + 1980) % 1980 - 260} w={840} h={210} color={n % 3 ? C.white : C.ink} />)}</Sheet></Phone></div>;
      })}
    </Sheet>
  );
};
const S9 = () => {
  const { t, at } = useScene();
  return (
    <Sheet color={C.paper}>
      <Block color={C.ink} lines={[["Now it's in almost", 120], ["every app", 230], ["you open.", 180]]} />
      {Array.from({ length: 16 }, (_, n) => {
        const s = at("almost") + (n % 4 + Math.floor(n / 4)) * 0.07, p = go(t, s, s + 0.25, 0, 1), bg = [C.spot, C.ink, C.white][(n * 2 + Math.floor(n / 4)) % 3];
        return (
          <Box key={n} x={90 + (n % 4) * 233} y={840 + Math.floor(n / 4) * 233} w={201} h={201} color={bg} style={{ borderRadius: 46, overflow: "hidden", transform: `scale(${p})` }}>
            {[0, 1, 2, 3].map((k) => <Box key={k} x={k % 2 ? 60 : 38} y={(((k * 70 - t * (120 + rnd(n) * 90)) % 280) + 280) % 280 - 50} w={k % 2 ? 80 : 125} h={34} color={bg === C.white ? C.spot : C.white} />)}
          </Box>
        );
      })}
    </Sheet>
  );
};
const S10 = () => {
  const { t, at } = useScene();
  const hit = at("bottom"), u = t - hit, y = u < 0 ? go(t, hit - 0.22, hit, 1920, 1180, inn) : 1180;
  const shake = u > 0 ? Math.exp(-u * 9) * Math.sin(u * 55) * 34 : 0;
  return (
    <Sheet color={C.spot}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${-shake}px)` }}>
        <Block color={C.white} lines={[["So put", 220], ["the bottom", 200], ["back.", 320]]} />
        <Box x={0} y={y} w={1080} h={900} color={C.ink} />
      </div>
    </Sheet>
  );
};
const S11 = () => {
  const { t, at } = useScene();
  const a = at("posts"), b = at("stop"), n = Math.round(go(t, a, b, 10, 0, (x) => x));
  return (
    <Sheet color={C.paper}>
      <Block color={C.ink} lines={[["Pick a number.", 180]]} />
      {t > at("Ten") - 0.02 && <Box x={90} y={470} w={900} h={620} style={{ color: C.spot }}><Line width={n > 9 ? 900 : 520} size={680} style={{ marginLeft: n > 9 ? 0 : 190 }}>{String(n)}</Line></Box>}
      <Block y={1130} color={C.ink} after="Ten" lines={[["Ten more posts,", 150], ["then stop.", 210]]} />
    </Sheet>
  );
};
const S12 = () => {
  const { t, at } = useScene();
  const off = go(t, at("one") + 0.35, at("one") + 0.5, 0, 1);
  return (
    <Sheet color={C.ink}>
      <Block color={C.white} lines={[["Starting...", 200], ["after this one.", 170]]} />
      <Phone x={0} y={860} h={1560}><Sheet color={C.spot}><Box x={0} y={0} w={1080} h={1712} color={C.ink} style={{ transform: `scaleY(${off})`, transformOrigin: "50% 100%" }} /><Fixed color={C.white} y={330} lines={[["The", 220], ["bottom", 330]]} /></Sheet></Phone>
    </Sheet>
  );
};
const scenes: ComponentType[] = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12];

/** One long strip. The camera flicks down it like a thumb; there are no cuts. */
export const Hook = ({ wrap, times }: { wrap: (n: number, el: ReactNode) => ReactNode; times: number[] }) => {
  const { t } = useClock();
  let y = 0;
  times.forEach((s, n) => { if (n) y += go(t, s - 0.2, s + 0.3, 0, 1, out); });
  return <AbsoluteFill style={{ background: C.ink }}>{scenes.map((S, n) => Math.abs(n - y) < 1 && <div key={n} style={{ position: "absolute", top: Math.round((n - y) * 1920), width: 1080, height: 1920, overflow: "hidden" }}>{wrap(n, <S />)}</div>)}</AbsoluteFill>;
};
