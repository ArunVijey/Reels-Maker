import type { ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import { Asset, Block, INKS, Line, Sheet } from "./kit";
const C = INKS.hook;

/** The hand and phone. Whatever is passed in shows on its screen (1080x1920 content). */
export const Phone = ({ x, y, h, rot = 0, children }: { x: number; y: number; h: number; rot?: number; children: ReactNode }) => {
  const k = h / 1500;
  // screen corners in the 938x1500 cutout: (291,212) (805,158) (364,1025)
  const m = [(805 - 291) / 1080, (158 - 212) / 1080, (364 - 291) / 1712, (1025 - 212) / 1712, 291, 212];
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 938, height: 1500, transformOrigin: "0 0", transform: `scale(${k}) rotate(${rot}deg)` }}>
      <Asset name="phone" x={0} y={0} h={1500} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1712, overflow: "hidden", transformOrigin: "0 0", transform: `matrix(${m.join(",")})` }}>{children}</div>
      <Asset name="phone_hand" x={0} y={0} h={1500} />
    </div>
  );
};

/** The poster, inside its own phone, inside its own phone. */
export const HookA = ({ depth = 3 }: { depth?: number }) => (
  <Sheet color={depth % 2 ? C.paper : C.spot}>
    <Block y={250} color={depth % 2 ? C.ink : C.white} lines={[["Why can't you", 140], ["stop", 300], ["scrolling?", 205]]} />
    {depth > 0 && <Phone x={0} y={905} h={1560}><HookA depth={depth - 1} /></Phone>}
  </Sheet>
);

const Rule = ({ y, w }: { y: number; w: number }) => <div style={{ position: "absolute", left: 90, top: y, width: w, height: 26, background: C.paper }} />;

/** An old web page that really ends. */
export const HookB = () => (
  <Sheet color={C.ink}>
    <div style={{ position: "absolute", inset: "0 0 620px 0", background: C.white }}>
      {[0, 1, 2].map((n) => <Rule key={n} y={70 + n * 58} w={[900, 860, 520][n]} />)}
      <Block y={300} color={C.ink} lines={[["You reached", 170], ["the bottom", 260]]} />
      <div style={{ position: "absolute", left: 90, top: 800, width: 900, color: C.ink }}>
        <div style={{ display: "flex", gap: 18 }}>
          {["1", "2", "3", "4", "5"].map((t, n) => (
            <div key={t} style={{ width: 165, height: 165, background: n === 0 ? C.ink : C.paper, color: n === 0 ? C.white : C.ink, display: "grid", placeItems: "center" }}><Line width={60} size={110}>{t}</Line></div>
          ))}
        </div>
        <div style={{ marginTop: 18, height: 260, background: C.spot, color: C.white, display: "flex", alignItems: "center", paddingLeft: 50 }}><Line width={800} size={190}>Next page</Line></div>
      </div>
    </div>
    <Block y={1390} color={C.paper} lines={[["or leave", 210]]} />
  </Sheet>
);

/** No bottom: the line keeps coming, closer together and further away. */
export const HookC = () => (
  <Sheet color={C.spot}>
    <AbsoluteFill>
      {Array.from({ length: 13 }, (_, n) => {
        const w = 900 * 0.86 ** n, top = 250 + 1500 * (1 - 0.86 ** n);
        return <div key={n} style={{ position: "absolute", left: 540 - w / 2, top, width: w, color: n % 2 ? C.ink : C.white }}><Line width={w} size={230 * 0.86 ** n}>{n % 2 ? "loading" : "keeps"}</Line></div>;
      })}
    </AbsoluteFill>
  </Sheet>
);
