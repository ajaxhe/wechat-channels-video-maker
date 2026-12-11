import React from "react";
import { AbsoluteFill, Composition, Series, staticFile, Still } from "remotion";
import { Audio } from "@remotion/media";
import { C, FONT, FPS, H, W } from "./theme";
import { Background, Header } from "./Frame";
import { SCENES, SourceTag, Subtitles, TOTAL_CHAPTERS } from "./lib";
import { SCENE_COMPONENTS } from "./scenes";
import { Cover } from "./Cover";

const TAIL = 0.45;
const sceneFrames = (d: number, i: number) =>
  Math.ceil((d + (i === SCENES.length - 1 ? 1.5 : TAIL)) * FPS);

const sceneStarts = SCENES.reduce<number[]>((acc, _, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + sceneFrames(SCENES[i - 1].duration, i - 1));
  return acc;
}, []);

const SceneShell: React.FC<{ id: string; frameOffset?: number }> = ({ id, frameOffset = 0 }) => {
  const s = SCENES.find((x) => x.id === id)!;
  const Comp = SCENE_COMPONENTS[id];
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <Background frameOffset={frameOffset} />
      <Header chapter={s.chapter} total={TOTAL_CHAPTERS} />
      {Comp ? <Comp /> : null}
      <Subtitles s={s} />
      <SourceTag text={s.source} />
      <Audio src={staticFile(`audio/${id}.mp3`)} />
    </AbsoluteFill>
  );
};

export const Main: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Series>
      {SCENES.map((s, i) => (
        <Series.Sequence key={s.id} durationInFrames={sceneFrames(s.duration, i)} premountFor={FPS}>
          <SceneShell id={s.id} frameOffset={sceneStarts[i]} />
        </Series.Sequence>
      ))}
    </Series>
  </AbsoluteFill>
);

const total = Math.max(30, SCENES.reduce((a, s, i) => a + sceneFrames(s.duration, i), 0));

export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={total} fps={FPS} width={W} height={H} />
    {SCENES.map((s, i) => (
      <Composition
        key={s.id}
        id={`Scene-${s.id}`}
        component={() => <SceneShell id={s.id} frameOffset={sceneStarts[i]} />}
        durationInFrames={sceneFrames(s.duration, i)}
        fps={FPS}
        width={W}
        height={H}
      />
    ))}
    <Still id="Cover" component={Cover} width={1080} height={1440} />
  </>
);
