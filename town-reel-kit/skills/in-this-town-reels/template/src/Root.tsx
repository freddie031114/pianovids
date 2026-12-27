import React from "react";
import { Composition } from "remotion";
import { Reel } from "./engine/Reel";
import { FPS } from "./engine/director";
import { VIDEOS } from "./videos";

export const Root: React.FC = () => (
  <>
    {VIDEOS.map((video) => (
      <Composition key={video.id} id={video.id} component={Reel} defaultProps={{ id: video.id }}
        durationInFrames={Math.round(video.data.dur * FPS)} fps={FPS} width={1080} height={1920} />
    ))}
  </>
);
