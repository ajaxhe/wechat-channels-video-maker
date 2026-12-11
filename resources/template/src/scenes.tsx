import React from "react";
import { Area, Big, FadeUp, Label } from "./lib";

export const S0: React.FC = () => (
  <Area>
    <FadeUp at={-1}>
      <Label>示例分镜</Label>
      <Big>01</Big>
    </FadeUp>
  </Area>
);

export const SCENE_COMPONENTS: Record<string, React.FC> = { S0 };
