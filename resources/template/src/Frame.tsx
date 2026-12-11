import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import episode from "./episode.json";
import { C, FONT, NUM, SAFE_TOP } from "./theme";

export const Background: React.FC<{ frameOffset?: number }> = ({ frameOffset = 0 }) => {
  const localFrame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = localFrame + frameOffset;
  const t = f / 30;

  const driftX = Math.sin(t * 0.25) * 4;
  const driftY = Math.cos(t * 0.2) * 2.2;
  const breath = 0.94 + Math.sin(t * 0.45) * 0.06;
  const rot = t * 0.65;
  const cx = width * 0.5;
  const cy = height * 0.36;

  const bokeh = [
    { x: 0.2, y: 0.87, r: 240, a: 0.16, col: "255,196,112", dx: 18, dy: -12, sp: 0.22 },
    { x: 0.8, y: 0.82, r: 280, a: 0.2, col: "255,168,84", dx: -22, dy: 14, sp: 0.18 },
    { x: 0.54, y: 0.94, r: 210, a: 0.22, col: "255,214,142", dx: 14, dy: -10, sp: 0.28 },
    { x: 0.14, y: 0.24, r: 190, a: 0.13, col: "106,168,255", dx: 12, dy: 16, sp: 0.15 },
    { x: 0.88, y: 0.18, r: 230, a: 0.18, col: "255,190,110", dx: -14, dy: 10, sp: 0.2 },
  ];

  const ticks = Array.from({ length: 36 }).map((_, i) => {
    const deg = i * 10;
    const rad = (deg * Math.PI) / 180;
    const major = i % 3 === 0;
    const r1 = 470;
    const r2 = major ? 488 : 479;
    return {
      x1: cx + Math.cos(rad) * r1,
      y1: cy + Math.sin(rad) * r1,
      x2: cx + Math.cos(rad) * r2,
      y2: cy + Math.sin(rad) * r2,
      major,
    };
  });

  const nodes = [
    { r: 340, deg: 35, col: "#FFD08A", size: 4 },
    { r: 470, deg: 148, col: "#7DB6FF", size: 4.5 },
    { r: 470, deg: 312, col: "#FFAE5C", size: 4 },
    { r: 620, deg: 215, col: "#85B8FF", size: 4 },
    { r: 620, deg: 18, col: "#FFD59A", size: 3.5 },
  ];

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(158deg, #1B2333 0%, #171D29 38%, #231D19 74%, #1B1715 100%)",
      }}
    >
      {/* 1. Soft diffused overhead tungsten lamp halo */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 84% 48% at ${50 + driftX}% ${6 + driftY}%, rgba(255,228,176,${(0.30 * breath).toFixed(3)}) 0%, rgba(255,176,92,${(0.16 * breath).toFixed(3)}) 32%, rgba(226,136,64,0.06) 56%, transparent 78%)`,
        }}
      />

      {/* 2. Secondary warm downward ambient wash */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 72% 58% at ${52 + driftX * 0.5}% ${30 + driftY}%, rgba(255,186,108,${(0.11 * breath).toFixed(3)}) 0%, rgba(235,148,74,0.04) 48%, transparent 74%)`,
        }}
      />

      {/* 3. Right-side warm amber bounce */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 68% 58% at ${96 - driftX * 0.4}% ${48 + driftY}%, rgba(235,148,74,0.19) 0%, rgba(196,112,50,0.07) 46%, transparent 76%)`,
        }}
      />

      {/* 4. Left-side cool twilight steel-blue glow */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 72% 58% at ${6 + driftX * 0.4}% ${58 - driftY}%, rgba(92,150,236,0.18) 0%, rgba(62,106,176,0.06) 48%, transparent 78%)`,
        }}
      />

      {/* 5. Delicate humanistic-tech engineering rings & orbital dial */}
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <defs>
          <radialGradient id="ringFade" cx="50%" cy="40%" r="54%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="68%" stopColor="white" stopOpacity="0.55" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="geoMask">
            <rect width={width} height={height} fill="url(#ringFade)" />
          </mask>
        </defs>

        <g mask="url(#geoMask)" opacity={0.85}>
          <g transform={`rotate(${rot} ${cx} ${cy})`}>
            <circle cx={cx} cy={cy} r={340} fill="none" stroke="rgba(255,224,180,0.12)" strokeWidth={1.4} />
            <circle
              cx={cx}
              cy={cy}
              r={470}
              fill="none"
              stroke="rgba(255,224,180,0.11)"
              strokeWidth={1.3}
              strokeDasharray="6 14"
            />
            {ticks.map((tk, i) => (
              <line
                key={i}
                x1={tk.x1}
                y1={tk.y1}
                x2={tk.x2}
                y2={tk.y2}
                stroke={tk.major ? "rgba(255,224,180,0.16)" : "rgba(255,224,180,0.08)"}
                strokeWidth={tk.major ? 1.5 : 1}
              />
            ))}
            <circle
              cx={cx}
              cy={cy}
              r={620}
              fill="none"
              stroke="rgba(130,182,255,0.11)"
              strokeWidth={1.5}
              strokeDasharray="130 42 24 42"
            />
            {nodes.map((nd, i) => {
              const rad = (nd.deg * Math.PI) / 180;
              const nx = cx + Math.cos(rad) * nd.r;
              const ny = cy + Math.sin(rad) * nd.r;
              return (
                <g key={i}>
                  <circle cx={nx} cy={ny} r={nd.size * 3.2} fill={nd.col} opacity={0.14} />
                  <circle cx={nx} cy={ny} r={nd.size} fill={nd.col} opacity={0.5} />
                </g>
              );
            })}
          </g>
          <g transform={`rotate(${-rot * 0.55} ${cx} ${cy})`}>
            <circle
              cx={cx}
              cy={cy}
              r={770}
              fill="none"
              stroke="rgba(255,204,142,0.08)"
              strokeWidth={1.2}
              strokeDasharray="2 18"
            />
          </g>
          <line x1={cx} y1={0} x2={cx} y2={height} stroke="rgba(255,232,200,0.055)" strokeWidth={1} />
          <line x1={0} y1={cy} x2={width} y2={cy} stroke="rgba(255,232,200,0.055)" strokeWidth={1} />
        </g>
      </svg>

      {/* 6. Fine drafting grid */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,230,196,0.048) 1px, transparent 1px), linear-gradient(90deg, rgba(255,230,196,0.048) 1px, transparent 1px)",
          backgroundSize: "90px 90px",
          maskImage: "radial-gradient(ellipse at 50% 42%, black 22%, transparent 78%)",
        }}
      />

      {/* 7. Soft drifting warm bokeh pools */}
      {bokeh.map((b, i) => {
        const bx = b.x * width + Math.sin(t * b.sp + i * 1.7) * b.dx;
        const by = b.y * height + Math.cos(t * b.sp * 0.8 + i * 2.1) * b.dy;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: bx - b.r,
              top: by - b.r,
              width: b.r * 2,
              height: b.r * 2,
              borderRadius: "50%",
              background: `radial-gradient(circle, rgba(${b.col},${b.a}) 0%, rgba(${b.col},${(b.a * 0.35).toFixed(3)}) 45%, transparent 72%)`,
              pointerEvents: "none",
            }}
          />
        );
      })}

      {/* 8. Gentle cinematic edge framing */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 90% 84% at 50% 46%, transparent 56%, rgba(12,14,20,0.34) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

export const Logo: React.FC<{ size?: number }> = ({ size = 68 }) => {
  const radius = Math.round(size * 0.24);
  const borderW = size >= 120 ? 3 : 2;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        overflow: "hidden",
        border: `${borderW}px solid rgba(255,212,152,0.55)`,
        boxShadow:
          size >= 120
            ? "0 0 54px rgba(255,172,82,0.38), 0 14px 34px rgba(0,0,0,0.42)"
            : "0 0 22px rgba(255,172,82,0.34), 0 6px 16px rgba(0,0,0,0.38)",
        flexShrink: 0,
        background: "#1B1A19",
      }}
    >
      <Img
        src={staticFile("logo.jpg")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
        }}
      />
    </div>
  );
};

export const Header: React.FC<{ chapter?: number; total?: number }> = ({ chapter, total = 5 }) => {
  return (
    <div
      style={{
        position: "absolute",
        top: SAFE_TOP - 46,
        left: 70,
        right: 70,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        fontFamily: FONT,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Logo size={68} />
        <div>
          <div style={{ fontSize: 34, fontWeight: 800, color: C.text, lineHeight: 1.1 }}>
            {episode.channelName}
          </div>
          <div style={{ fontSize: 22, color: C.sub, marginTop: 5, letterSpacing: 1 }}>
            {episode.seriesLabel}
          </div>
        </div>
      </div>
      {chapter && total > 0 ? (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {Array.from({ length: total }).map((_, i) => (
            <div
              key={i}
              style={{
                width: i + 1 === chapter ? 44 : 14,
                height: 14,
                borderRadius: 7,
                background: i + 1 <= chapter ? C.accent : "rgba(255,235,210,0.22)",
              }}
            />
          ))}
          <div style={{ fontFamily: NUM, fontSize: 28, fontWeight: 700, color: C.sub, marginLeft: 8 }}>
            {chapter}/{total}
          </div>
        </div>
      ) : null}
    </div>
  );
};
