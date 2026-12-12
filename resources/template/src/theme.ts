import { loadFont } from "@remotion/google-fonts/Inter";

const { fontFamily: inter } = loadFont("normal", {
  weights: ["500", "700", "800", "900"],
  subsets: ["latin"],
});

// 查理学AI 视觉模板：暖调人文科技底色 + 钨丝暖橙主色 + 理性钢蓝对照色
export const C = {
  bg: "#141821",
  bg2: "#1D222D",
  text: "#F7F4EE",
  sub: "#C0C6D4",
  muted: "#8C94A6",
  line: "rgba(255,226,188,0.13)",
  card: "rgba(255,246,234,0.055)",
  accent: "#FF9A47", // 主色：暖钨丝橙
  accentSoft: "rgba(255,154,71,0.18)",
  blue: "#6AA8FF", // 对照色：理性科技蓝
  blueSoft: "rgba(106,168,255,0.17)",
  warn: "#FFD06B",
  teal: "#5EEAD4", // 第三辅助色（政策/治理/安全维度可选）
};

export const FONT = `${inter}, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
export const NUM = `${inter}, "PingFang SC", sans-serif`;

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// 微信视频号 9:16 竖屏真机安全区：顶部状态栏+返回/浮窗/更多按钮实测占至 ~210px，底部约 460px 被原生文案与点赞栏遮挡
export const SAFE_TOP = 272; // Header 置于 SAFE_TOP - 46 = 226px，完全避开顶部原生图标
export const CONTENT_TOP = 368; // 非章节分镜内容区起点（含章节分镜建议使用 top={516}）
export const CONTENT_WIDTH = 900; // 左右各留 90px 边距
export const SUB_Y = 1330; // 字幕区（真机验证最佳位置，保持固定）
export const SOURCE_Y = 1440; // 数据出处标注区（真机验证最佳位置，保持固定）
