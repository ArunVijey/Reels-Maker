import { loadFont as archivo } from "@remotion/google-fonts/Archivo";
import { loadFont as plex } from "@remotion/google-fonts/IBMPlexMono";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, getRemotionEnvironment, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { clamp, outE } from "./ease";
import { buildFilm } from "./film";
import { Lens } from "./lens";
import { AMBER, CREAM, INK } from "./props";
import { captions, type Timing } from "./words";
import timing from "./timing.json";

const { fontFamily: SANS, waitUntilDone: a } = archivo("normal", { weights: ["700", "800"], subsets: ["latin"] });
const { waitUntilDone: b } = plex("normal", { weights: ["600", "700"], subsets: ["latin"] });

/** Hands the canvas to our own lens, which averages many passes per frame. */
const Film = ({ passes }: { passes: number }) => {
  const gl = useThree((s) => s.gl), frame = useCurrentFrame(), { fps, width, height } = useVideoConfig();
  const rig = useMemo(() => buildFilm(gl, timing as Timing), [gl]);
  const size = gl.getDrawingBufferSize(new THREE.Vector2()), lens = useMemo(() => new Lens(size.x || width, size.y || height), [size.x, size.y, width, height]);
  useEffect(() => () => lens.dispose(), [lens]);
  useFrame(() => { gl.shadowMap.type = THREE.PCFShadowMap; lens.draw(gl, rig, frame / fps, 0.5 / Math.min(fps, 30), passes); }, 1);
  return null;
};

const Captions = ({ y = 1168 }: { y?: number }) => {
  const t = useCurrentFrame() / useVideoConfig().fps, list = useMemo(() => captions(timing as Timing), []), c = list.find((q) => t >= q.from - 0.05 && t < q.to - 0.05);
  if (!c) return null;
  const p = clamp((t - c.from + 0.05) / 0.16), now = c.words.filter((q) => q.t <= t + 0.04).length - 1;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", gap: 4, padding: "13px 16px 15px", borderRadius: 22, background: INK, boxShadow: `0 0 0 3px ${CREAM}22, 0 14px 40px #0009`, transform: `translateY(${(1 - outE(p)) * 16}px) scale(${0.93 + 0.07 * outE(p)})`, opacity: Math.min(1, p * 3), fontFamily: SANS, fontWeight: 800, fontSize: 62, lineHeight: 1, letterSpacing: "-0.025em", whiteSpace: "nowrap" }}>
        {c.words.map((q, i) => <span key={i} style={{ padding: "9px 11px 11px", borderRadius: 13, background: i === now ? AMBER : "transparent", color: i === now ? INK : CREAM }}>{q.w.replace(/\.\.\.$/, "")}</span>)}
      </div>
    </div>
  );
};

export type RocketProps = { passes: number; sound: string | null; words: boolean };
export const Rocket3D = ({ passes, sound, words }: RocketProps) => {
  const { width, height } = useVideoConfig(), [ready, set] = useState(false), [wait] = useState(() => delayRender("fonts"));
  useEffect(() => { Promise.all([a(), b()]).then(() => Promise.all([document.fonts.load("800 40px Archivo"), document.fonts.load("700 40px 'IBM Plex Mono'"), document.fonts.load("600 40px 'IBM Plex Mono'")])).then(() => { set(true); continueRender(wait); }); }, [wait]);
  return (
    <AbsoluteFill style={{ background: INK }}>
      {ready && <ThreeCanvas width={width} height={height} dpr={getRemotionEnvironment().isRendering ? 1 : 0.5} gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }} shadows><Film passes={getRemotionEnvironment().isRendering ? passes : 6} /></ThreeCanvas>}
      {words && <Captions />}
      {sound && <Audio src={staticFile(sound)} />}
    </AbsoluteFill>
  );
};
