import { Composition } from "remotion";
import { DURATION, FPS, FairlanceDemo, H, W } from "./FairlanceDemo";

export function RemotionRoot() {
  return <Composition id="FairlanceDemo" component={FairlanceDemo} durationInFrames={DURATION} fps={FPS} width={W} height={H} />;
}
