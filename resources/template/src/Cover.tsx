import React from "react";
import { AbsoluteFill } from "remotion";
import episode from "./episode.json";
import { C, FONT, NUM } from "./theme";
import { Background, Logo } from "./Frame";

type TitleSeg = { text: string; accent?: boolean; blue?: boolean };

/** 微信视频号封面 3:4（1080×1440），全部文案从 episode.json 读取 */
export const Cover: React.FC = () => {
  const { cover } = episode;
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <Background />
      <AbsoluteFill style={{ padding: "176px 88px 96px", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <Logo size={80} />
          <div style={{ fontSize: 40, fontWeight: 800, color: C.text }}>
            {episode.channelName}
            {cover.headerSuffix ? ` · ${cover.headerSuffix}` : ""}
          </div>
        </div>

        <div style={{ marginTop: 64, fontSize: 42, fontWeight: 700, color: C.sub }}>
          {cover.eyebrow}
        </div>

        <div style={{ marginTop: 18, fontSize: 112, fontWeight: 900, color: C.text, lineHeight: 1.18 }}>
          {(cover.titleLines as TitleSeg[][]).map((line, li) => (
            <React.Fragment key={li}>
              {li > 0 && <br />}
              {line.map((seg, si) => (
                <span
                  key={si}
                  style={{
                    color: seg.accent ? C.accent : seg.blue ? C.blue : C.text,
                  }}
                >
                  {seg.text}
                </span>
              ))}
            </React.Fragment>
          ))}
        </div>

        <div style={{ marginTop: 56, display: "flex", flexDirection: "column", gap: 18 }}>
          {cover.tags.map((t, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                fontSize: 40,
                fontWeight: 800,
                color: C.text,
                background: C.card,
                border: `2px solid ${C.line}`,
                borderRadius: 18,
                padding: "18px 26px",
              }}
            >
              <span
                style={{
                  color: C.bg,
                  background: C.accent,
                  fontFamily: NUM,
                  fontSize: 32,
                  fontWeight: 900,
                  borderRadius: 10,
                  padding: "4px 14px",
                  letterSpacing: 1,
                  flexShrink: 0,
                }}
              >
                0{i + 1}
              </span>
              <span>{t}</span>
            </div>
          ))}
        </div>

        <div style={{ flex: 1 }} />
        <div style={{ fontSize: 29, color: C.muted }}>{cover.footnote}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
