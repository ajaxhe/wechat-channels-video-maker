import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import episode from "./episode.json";
import timing from "./timing.json";
import { C, CONTENT_TOP, CONTENT_WIDTH, FONT, NUM, SOURCE_Y, SUB_Y } from "./theme";
import { Logo } from "./Frame";

export type Word = { t: number; text: string };
export type Sub = { text: string; start: number; end: number };
export type SceneData = {
  id: string;
  title: string;
  text: string;
  source: string;
  duration: number;
  chapter?: number;
  subs: Sub[];
  words: Word[];
};

export const SCENES = timing as SceneData[];
export const TOTAL_CHAPTERS = SCENES.reduce((m, s) => Math.max(m, s.chapter ?? 0), 0);
export const scene = (id: string) => SCENES.find((s) => s.id === id)!;

/** Time (s) when the n-th occurrence of `text` starts. Works with both word-level (edge-tts) and char-level (Volcengine Seed TTS 3.0) tokens. */
export const cue = (s: SceneData, text: string, nth = 0): number => {
  // 1) Fast path: single token contains `text`
  let k = 0;
  for (const w of s.words) {
    if (w.text.includes(text)) {
      if (k === nth) return w.t;
      k++;
    }
  }
  // 2) Fallback: match across concatenated tokens (essential for char-level timestamps)
  let joined = "";
  const charTimes: number[] = [];
  for (const w of s.words) {
    const clean = w.text.replace(/\s+/g, "");
    for (const ch of clean) {
      joined += ch;
      charTimes.push(w.t);
    }
  }
  const needle = text.replace(/\s+/g, "");
  let pos = 0;
  let hits = 0;
  while (needle && pos <= joined.length) {
    const idx = joined.indexOf(needle, pos);
    if (idx < 0) break;
    if (hits === nth) return charTimes[idx] ?? 0;
    hits++;
    pos = idx + 1;
  }
  console.warn(`cue not found: ${s.id} "${text}" #${nth}`);
  return 0;
};

/** 0→1 smooth spring progress starting at `at` seconds. Pass `at={-1}` for frame-0 full visibility. */
export const useIn = (at: number, dur = 0.6) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({
    frame: frame - at * fps,
    fps,
    config: { damping: 200 },
    durationInFrames: Math.round(dur * fps),
  });
};

export const useLinear = (at: number, dur: number, ease = Easing.out(Easing.cubic)) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(frame, [at * fps, (at + dur) * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });
};

export const Area: React.FC<{ top?: number; children: React.ReactNode }> = ({
  top = CONTENT_TOP,
  children,
}) => (
  <AbsoluteFill
    style={{
      top,
      left: 90,
      width: CONTENT_WIDTH,
      bottom: "auto",
      height: 1280 - top,
      fontFamily: FONT,
    }}
  >
    {children}
  </AbsoluteFill>
);

export const Label: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({
  children,
  style,
}) => (
  <div style={{ fontSize: 38, color: C.sub, fontWeight: 600, lineHeight: 1.4, ...style }}>
    {children}
  </div>
);

export const Note: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({
  children,
  style,
}) => (
  <div style={{ fontSize: 27, color: C.muted, lineHeight: 1.5, ...style }}>
    {children}
  </div>
);

export const Big: React.FC<{
  children: React.ReactNode;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, color = C.accent, size = 200, style }) => (
  <div
    style={{
      fontFamily: NUM,
      fontSize: size,
      fontWeight: 900,
      color,
      lineHeight: 1,
      letterSpacing: -4,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Pill: React.FC<{
  children: React.ReactNode;
  color?: string;
  filled?: boolean;
  style?: React.CSSProperties;
}> = ({ children, color = C.accent, filled = false, style }) => (
  <span
    style={{
      display: "inline-block",
      fontSize: 25,
      fontWeight: 800,
      color: filled ? C.bg : color,
      background: filled ? color : "transparent",
      border: `2px solid ${color}`,
      borderRadius: 10,
      padding: "3px 14px",
      letterSpacing: 1,
      verticalAlign: "middle",
      ...style,
    }}
  >
    {children}
  </span>
);

export const FadeUp: React.FC<{
  at: number;
  out?: number;
  dy?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ at, out, dy = 40, style, children }) => {
  const p = useIn(at);
  const oo = useIn(out ?? 1e6, 0.4);
  const o = 1 - oo;
  return (
    <div style={{ opacity: p * o, transform: `translateY(${(1 - p) * dy}px)`, ...style }}>
      {children}
    </div>
  );
};

export const CountUp: React.FC<{
  from: number;
  to: number;
  at: number;
  dur?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  style?: React.CSSProperties;
}> = ({ from, to, at, dur = 1, decimals = 0, prefix = "", suffix = "", style }) => {
  const p = useLinear(at, dur);
  const v = from + (to - from) * p;
  return (
    <span style={{ fontFamily: NUM, fontVariantNumeric: "tabular-nums", ...style }}>
      {prefix}
      {v.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
};

export const HBar: React.FC<{
  label: React.ReactNode;
  value: number;
  max: number;
  at: number;
  color?: string;
  valueText?: React.ReactNode;
  width?: number;
  height?: number;
  dim?: boolean;
}> = ({ label, value, max, at, color = C.accent, valueText, width = 860, height = 52, dim }) => {
  const p = useIn(at, 0.9);
  const show = useIn(at, 0.4);
  const w = Math.max(6, (value / max) * (width - 190) * p);
  return (
    <div style={{ opacity: show * (dim ? 0.48 : 1), marginBottom: 22, width }}>
      <div style={{ fontSize: 33, color: C.sub, marginBottom: 8, fontWeight: 600 }}>{label}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ width: w, height, background: color, borderRadius: 10 }} />
        <div style={{ fontFamily: NUM, fontSize: 48, fontWeight: 800, color, opacity: p }}>
          {valueText ?? value}
        </div>
      </div>
    </div>
  );
};

export const StackBar: React.FC<{
  label: React.ReactNode;
  leftPct: number;
  leftText: string;
  rightText: string;
  at: number;
  leftColor?: string;
  rightColor?: string;
  height?: number;
}> = ({
  label,
  leftPct,
  leftText,
  rightText,
  at,
  leftColor = C.accent,
  rightColor = C.blue,
  height = 104,
}) => {
  const p = useIn(at, 0.9);
  return (
    <FadeUp at={at} style={{ marginBottom: 46 }}>
      <Label style={{ marginBottom: 14, fontSize: 35 }}>{label}</Label>
      <div
        style={{
          display: "flex",
          height,
          borderRadius: 16,
          overflow: "hidden",
          background: "rgba(255,255,255,0.08)",
        }}
      >
        <div
          style={{
            width: `${leftPct * p}%`,
            background: leftColor,
            display: "flex",
            alignItems: "center",
            paddingLeft: leftPct < 30 ? 18 : 24,
            fontFamily: NUM,
            fontSize: leftPct < 30 ? 40 : 46,
            fontWeight: 900,
            color: C.bg,
            whiteSpace: "nowrap",
            overflow: "hidden",
          }}
        >
          {leftText}
        </div>
        <div
          style={{
            flex: 1,
            background: rightColor,
            opacity: p,
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            paddingRight: 100 - leftPct < 20 ? 16 : 24,
            fontFamily: NUM,
            fontSize: 100 - leftPct < 20 ? 38 : 46,
            fontWeight: 900,
            color: C.bg,
            whiteSpace: "nowrap",
            overflow: "hidden",
          }}
        >
          {rightText}
        </div>
      </div>
    </FadeUp>
  );
};

export const Card: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({
  style,
  children,
}) => (
  <div
    style={{
      background: C.card,
      border: `2px solid ${C.line}`,
      borderRadius: 26,
      padding: "32px 40px",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Highlight standalone numbers without splitting model names like GPT-6.1 or V4.1 */
const NUM_RE = /((?<![A-Za-z.\-])\d[\d.,]*\s*(?:%|×|倍|亿美元|美元|个百分点|千万亿|万亿|万次|万|亿)?)/g;
export const Highlight: React.FC<{ text: string; color?: string }> = ({
  text,
  color = C.accent,
}) => {
  const parts = text.split(NUM_RE);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <span key={i} style={{ color }}>
            {p}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
};

export const Subtitles: React.FC<{ s: SceneData }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const cur = s.subs.find((x) => t >= x.start - 0.05 && t < x.end + 0.15);
  if (!cur) return null;
  const local = (t - cur.start) * fps;
  const o = interpolate(local, [0, 4], [0.4, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        top: SUB_Y,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          opacity: o,
          fontFamily: FONT,
          fontSize: 52,
          fontWeight: 700,
          color: C.text,
          padding: "14px 34px",
          borderRadius: 18,
          background: "rgba(18,21,29,0.74)",
          border: "1px solid rgba(255,218,168,0.16)",
          letterSpacing: 1,
          whiteSpace: "nowrap",
        }}
      >
        <Highlight text={cur.text} />
      </div>
    </div>
  );
};

export const SourceTag: React.FC<{ text: string }> = ({ text }) =>
  text ? (
    <div
      style={{
        position: "absolute",
        top: SOURCE_Y,
        left: 0,
        right: 0,
        textAlign: "center",
        fontSize: 26,
        color: C.muted,
        fontFamily: FONT,
        letterSpacing: 1,
      }}
    >
      {episode.sourcePrefix}
      {text}
    </div>
  ) : null;

export const Chapter: React.FC<{
  index: number;
  title: React.ReactNode;
  dockAt: number;
  badgeText?: string;
}> = ({ index, title, dockAt, badgeText }) => {
  const enter = useIn(0.05, 0.6);
  const dock = useIn(dockAt - 0.3, 0.7);
  const y = interpolate(dock, [0, 1], [680, 348]);
  const scale = interpolate(dock, [0, 1], [1, 0.54]);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: y,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        transform: `scale(${scale * (0.9 + 0.1 * enter)})`,
        opacity: enter,
        transformOrigin: "center top",
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          fontFamily: NUM,
          fontSize: 38,
          fontWeight: 800,
          color: C.bg,
          background: C.accent,
          padding: "8px 26px",
          borderRadius: 12,
          letterSpacing: 3,
        }}
      >
        {badgeText ?? `${episode.chapterBadgePrefix} 0${index}`}
      </div>
      <div
        style={{
          marginTop: 28,
          fontSize: 80,
          fontWeight: 900,
          color: C.text,
          textAlign: "center",
          lineHeight: 1.25,
          maxWidth: 960,
          whiteSpace: "pre-line",
          fontFamily: FONT,
        }}
      >
        {title}
      </div>
    </div>
  );
};

export const Stage: React.FC<{
  from: number;
  to?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ from, to, children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pin = useIn(from, 0.5);
  const pout = useIn(to !== undefined ? to - 0.25 : 1e6, 0.35);
  if (t < from - 0.1 || (to !== undefined && t > to + 0.3)) return null;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: pin * (1 - pout),
        transform: `translateY(${(1 - pin) * 40 - pout * 30}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const BrandOutro: React.FC<{ at: number }> = ({ at }) => (
  <div style={{ marginTop: 135, display: "flex", flexDirection: "column", alignItems: "center" }}>
    <Logo size={200} />
    <div style={{ fontSize: 104, fontWeight: 900, color: C.text, marginTop: 48 }}>
      {episode.channelName}
    </div>
    <div style={{ fontSize: 42, color: C.sub, marginTop: 20, letterSpacing: 3, textAlign: "center" }}>
      {episode.outroSlogan}
    </div>
    <FadeUp at={at + 1.0}>
      <div
        style={{
          marginTop: 74,
          fontSize: 42,
          fontWeight: 800,
          color: C.accent,
          border: `3px solid ${C.accent}`,
          padding: "16px 58px",
          borderRadius: 60,
        }}
      >
        ＋ 关注，下期见
      </div>
    </FadeUp>
  </div>
);
