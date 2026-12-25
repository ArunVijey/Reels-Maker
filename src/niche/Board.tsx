import type { ComponentType } from "react";
import { AbsoluteFill } from "remotion";
import { HookA, HookB, HookC } from "./hook";
import { MistakeA, MistakeB, MistakeC } from "./mistake";
import { HistoryA, HistoryB, HistoryC } from "./history";
import { AiA, AiB, AiC } from "./ai";

/** Every key screen side by side, for judging the look. One row per reel. */
const rows: ComponentType[][] = [[HookA, HookB, HookC], [MistakeA, MistakeB, MistakeC], [HistoryA, HistoryB, HistoryC], [AiA, AiB, AiC]];
export const Board = ({ row }: { row: number }) => (
  <AbsoluteFill style={{ background: "#fff" }}>
    {rows[row].map((S, n) => <div key={n} style={{ position: "absolute", left: n * 1120, width: 1080, height: 1920, overflow: "hidden" }}><S /></div>)}
  </AbsoluteFill>
);
