import { Composition } from "remotion";
import { Editor } from "./Editor";
import { TOTAL } from "./editorData";
import { Laptop } from "./Laptop";
import { Board } from "./niche/Board";
import { DURATION, FPS, Reel } from "./Reel";

export const Root = () => (
  <>
    <Composition id="Reel" component={Reel} width={1080} height={1920} fps={FPS} durationInFrames={DURATION} />
    <Composition id="Editor" component={Editor} width={1920} height={1080} fps={FPS} durationInFrames={TOTAL} />
    <Composition id="Laptop" component={Laptop} width={1080} height={1920} fps={FPS} durationInFrames={TOTAL} />
    <Composition id="Board" component={Board} width={3320} height={1920} fps={FPS} durationInFrames={1} defaultProps={{ row: 0 }} />
  </>
);
