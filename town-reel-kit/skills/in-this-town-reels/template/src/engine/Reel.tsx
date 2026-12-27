// The composition: 3D world + one-word captions + screen effects.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Director, Times, VideoDef, FPS, Shot } from "./director";
import { rng } from "./kit";
import { VIDEOS } from "../videos";

const W = 1080, H = 1920;

const World: React.FC<{ video: VideoDef<any> }> = ({ video }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const dir = useMemo(() => {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    return new Director(video, scene);
  }, [video, scene, gl]);
  dir.update(f, camera as THREE.PerspectiveCamera);
  return <primitive object={dir.root} dispose={null} />;
};

const Captions: React.FC<{ video: VideoDef<any>; t: number; y: number }> = ({ video, t, y }) => {
  const words = video.data.words;
  let i = -1;
  while (i + 1 < words.length && words[i + 1].s <= t + 0.03) i++;
  if (i < 0) return null;
  const w = words[i];
  const next = words[i + 1]?.s ?? video.data.dur;
  if (t > Math.min(next, w.e + 0.45)) return null;
  const age = t - w.s;
  const pop = age < 0.09 ? 0.78 + 0.3 * (age / 0.09) : age < 0.15 ? 1.08 - 0.08 * ((age - 0.09) / 0.06) : 1;
  const size = w.chant ? 132 : 96;
  const fit = Math.min(1, 900 / (w.w.length * size * 0.56));
  const tilt = w.chant ? (i % 2 ? 4 : -4) : 0;
  return (
    <svg width={W} height={260} style={{ position: "absolute", top: H * y - 130, left: 0, transform: `scale(${pop * fit}) rotate(${tilt}deg)` }}>
      {[6, 0].map((dy) => (
        <text key={dy} x={W / 2} y={165 + dy} textAnchor="middle" fontFamily="Nunito" fontWeight={900} fontSize={size}
          fill={dy ? "#0b0b12" : "#ffffff"} stroke="#0b0b12" strokeWidth={size * 0.17} strokeLinejoin="round" paintOrder="stroke" opacity={dy ? 0.45 : 1}>
          {w.w}
        </text>
      ))}
    </svg>
  );
};

const SpeedLines: React.FC<{ frame: number }> = ({ frame }) => {
  const r = rng(Math.floor(frame / 2) * 97 + 13);
  const lines = Array.from({ length: 46 }, () => {
    const a = r() * Math.PI * 2, inner = 560 + r() * 320, half = 0.008 + r() * 0.012;
    const P = (ang: number, d: number) => `${W / 2 + Math.cos(ang) * d},${H / 2 + Math.sin(ang) * d * 1.5}`;
    return `${P(a, inner)} ${P(a - half, 1500)} ${P(a + half, 1500)}`;
  });
  return (
    <svg width={W} height={H} style={{ position: "absolute" }}>
      {lines.map((p, i) => <polygon key={i} points={p} fill="#ffffff" opacity={0.55} />)}
    </svg>
  );
};

export const Reel: React.FC<{ id: string; captionY?: number }> = ({ id, captionY = 0.6 }) => {
  const video = VIDEOS.find((v) => v.id === id)!;
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const [handle] = useState(() => delayRender("fonts"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    new FontFace("Nunito", `url(${staticFile("fonts/Nunito-Black.ttf")})`, { weight: "900" }).load().then((f) => {
      document.fonts.add(f);
      setReady(true);
    });
  }, []);
  useEffect(() => { if (ready) continueRender(handle); }, [ready, handle]);
  const shots: Shot<any>[] = useMemo(() => video.shots(new Times(video.data)).slice().sort((a, b) => a.at - b.at), [video]);
  let s = shots[0];
  for (const x of shots) if (x.at <= t + 1e-4) s = x;
  const fx = s.fx ?? {};
  const flash = fx.flash ? Math.max(0, 1 - (t - s.at) / 0.22) * fx.flash : 0;
  const vig = fx.vignette ?? 0.32;
  const fade = Math.max(0, (t - (video.data.dur - 0.25)) / 0.25);
  if (!ready) return null;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ filter: `saturate(${fx.sat ?? 1.08}) brightness(${fx.bright ?? 1})` }}>
        <ThreeCanvas width={W} height={H} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 40, near: 0.3, far: 1500 }}>
          <World video={video} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 62% at 50% 46%, rgba(0,0,0,0) 55%, rgba(5,6,18,${vig}) 100%)` }} />
      {fx.tint && <AbsoluteFill style={{ background: fx.tint }} />}
      {fx.lines && <SpeedLines frame={frame} />}
      {!fx.hideCaptions && <Captions video={video} t={t} y={captionY} />}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      {fade > 0 && <AbsoluteFill style={{ background: "#000", opacity: Math.min(1, fade) }} />}
    </AbsoluteFill>
  );
};
