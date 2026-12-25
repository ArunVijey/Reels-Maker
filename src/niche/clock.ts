import { useCurrentFrame, useVideoConfig } from "remotion";
/** Seconds since the reel began. */
export const useClock = () => ({ t: useCurrentFrame() / useVideoConfig().fps });
