import { Composition } from "remotion";
import { Editor } from "./Editor";
import { TOTAL } from "./editorData";
import { Laptop } from "./Laptop";
import { Niche, seconds, type Id } from "./niche/Niche";
import { Rocket3D } from "./rocket3d/Rocket3D";
import { TAIL } from "./rocket3d/second";
import rocketTime from "./rocket3d/timing.json";
import { Rocket2D } from "./rocket2d/Rocket2D";
import { END as rocket2dEnd } from "./rocket2d/cues";
import { DURATION, FPS, Reel } from "./Reel";
import { Parkour } from "./story/Parkour";
import { FRAMES as parkourFrames } from "./story/cues";
import { load, Story } from "./story/Story";

export const Root = () => (
  <>
    <Composition id="Reel" component={Reel} width={1080} height={1920} fps={FPS} durationInFrames={DURATION} />
    <Composition id="Editor" component={Editor} width={1920} height={1080} fps={FPS} durationInFrames={TOTAL} />
    <Composition id="Laptop" component={Laptop} width={1080} height={1920} fps={FPS} durationInFrames={TOTAL} />
    {(["hook", "mistake", "history", "ai"] as Id[]).map((id) => (
      <Composition key={id} id={`niche-${id}`} component={Niche} width={1080} height={1920} fps={30} durationInFrames={Math.ceil(seconds(id) * 30)} defaultProps={{ id, sound: true }} />
    ))}
    <Composition id="rocket" component={Rocket3D} width={1080} height={1920} fps={60} durationInFrames={Math.ceil((rocketTime.dur + TAIL) * 60)} defaultProps={{ passes: 24, sound: null, words: true }} />
    <Composition id="rocket2d" component={Rocket2D} width={1080} height={1920} fps={60} durationInFrames={Math.ceil(rocket2dEnd * 60)} defaultProps={{ sound: null, words: true }} />
    <Composition id="parkour" component={Parkour} width={1080} height={1920} fps={60} durationInFrames={parkourFrames} defaultProps={{ sound: null }} />
    <Composition id="story" component={Story} width={1080} height={1920} fps={60} durationInFrames={60} defaultProps={{ name: "lunch-thief", sound: false, data: null, look: "captions" as const }} calculateMetadata={load} />
  </>
);
