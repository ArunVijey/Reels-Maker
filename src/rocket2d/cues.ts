import { line, word, type Timing } from "../rocket3d/words";
import json from "./timing.json";
/** When everything happens: the same words and order as the 3D film, timed to the VoxCPM narrator. */
export const T = json as Timing, TAIL = 0.45, END = T.dur + TAIL;
const w = (n: number, s: string, k = 0) => word(T, n, s, k), L = (n: number) => line(T, n);
export const at = {
  missingSaid: w(0, "missing"), drop: w(0, "symbol") + 0.12, pull: w(0, "helped") - 0.12, destroy: w(0, "destroy"), nasa: w(0, "NASA"), rocketSaid: w(0, "rocket"),
  pad: L(1).start - 0.1, year: w(1, "1962"), burn: w(1, "Mariner") - 0.18, go: w(1, "lifts") - 0.02, climb: w(1, "for") - 0.06, venus: w(1, "Venus"),
  link: L(2).start - 0.12, lose: w(2, "loses"), hush: w(2, "signal") - 0.1, okay: L(3).start - 0.1, okaySaid: w(3, "okay"), comp: w(3, "computer") - 0.1, cope: w(3, "cope"),
  code: L(4).start - 0.16, codeSaid: w(4, "code"), tiny: w(4, "tiny"), is: w(4, "is"), missing: w(4, "missing"), alarm: L(5).start - 0.1, computer: w(5, "computer"), sees: w(5, "sees"), ghost: w(5, "problems") - 0.1, arent: w(5, "aren't"),
  steer: L(6).start - 0.06, s1: w(6, "steers"), s2: w(6, "steers", 1), swerve: w(6, "rocket") - 0.12, sw: w(6, "swerves"), clock: L(7).start - 0.08, minutes: w(7, "minutes"), after: w(7, "after"), launch: w(7, "launch"), press: w(7, "launch") + 0.42, blow: w(7, "blow"),
  loss: L(8).start - 0.12, million: w(8, "million"), off: L(8).end + 0.2, alone: w(9, "Gone") - 0.42, gone: w(9, "Gone"), mend: L(10).start - 0.16, weeks: w(10, "weeks"), set: w(10, "they") - 0.12, again: w(10, "they") - 0.02, retry: w(10, "try") + 0.02,
  probe: L(11).start - 0.12, first: w(11, "first"), fly: w(11, "fly") - 0.12, past: w(11, "past"), check: L(12).start - 0.24, checkSaid: w(12, "Check"), work: w(12, "work"), then: w(12, "Then"), check2: w(12, "check", 1), finalAgain: w(12, "again"),
};
