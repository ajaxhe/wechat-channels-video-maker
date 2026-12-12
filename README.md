# wechat-channels-video-maker

微信视频号（WeChat Channels）数据驱动短视频端到端策划与 Remotion 自动化制作 Agent Skill。

将外部深度报告、行业数据或长文洞察，转化为克制、平实、可核查的 **9:16 竖屏数据动画短视频**（1080×1920 MP4 + 词级同步字幕 + 3:4 高清封面 + `-16 LUFS` 响度标准化 + 发布文案），支撑每周稳定高质量更新。

## 核心特性

- **v1 黄金叙事标尺**：聚焦「AI + 科技」人群，采用 **12 秒反问翻转开场 + 单章 20 秒三拍节奏 + 全片 2分20秒~2分50秒极简篇幅**，双向排除枯燥公文八股与轻浮网梗。
- **暖调人文科技感视觉模板**：圆角品牌 Logo + 多层柔和钨丝暖光晕与冷钢蓝平衡底色 + 跨分镜连续旋转精密刻度盘，告别压抑纯黑底色，严格适配视频号 9:16 原生 UI 遮挡安全区。
- **秒级单集脚手架（`scripts/init_episode.py`）**：支持 macOS APFS 写时复制（`cp -cR`）秒级克隆 `node_modules`，0 额外磁盘占用，通过 `src/episode.json` 参数化配置单集栏目抬头、封面与读音词典。
- **词级语音与单行字幕对齐（`scripts/tts.py`）**：基于 `edge-tts` 提取 `WordBoundary` 时间锚点驱动图表动画，自带单行字幕加权宽度预警与 `|` 断句控制。
- **预检与全片质检流水线（`scripts/render_episode.sh`）**：支持 `--preview` 关键帧样张拼图预检，以及 `--full` 全片渲染 + FFmpeg `-16 LUFS` 响度标准化 + 第 0 帧与 4×4 全片抽帧网格质检。
- **P5 自动上传视频号草稿集成**：渲染完成后可无缝衔接配套子技能 [wechat-channels-video-publisher](https://github.com/ajaxhe/wechat-channels-video-publisher)，通过内置浏览器自动上传成片、3:4 封面、`≤16` 字短标题、分段描述与话题、智能匹配现有合集并保存至视频号助手草稿箱。

## 目录结构

```text
wechat-channels-video-maker/
├── SKILL.md                                  # Agent 执行工作流（P0 → P5）
├── assets/
│   └── logo.jpg                              # 默认圆角品牌 Logo 素材
├── references/
│   ├── audience-persona-playbook.md          # 受众定位、12秒反问开场公式与现网数据复盘表
│   └── visual-and-qa-checklist.md            # 真机安全区规格、10项刚性 QA 与实战避坑记录
├── scripts/
│   ├── init_episode.py                       # 一键初始化新单集独立工程
│   ├── tts.py                                # 语音合成与词级时间轴生成
│   └── render_episode.sh                     # 样张快检 / 全片渲染 + 响度标准化 + 网格抽检
└── resources/
    └── template/                             # Remotion 4 + React 19 + TypeScript 参数化模板工程
```

## 快速上手

```bash
# 1. 初始化新单集目录
python3 ~/.agents/skills/wechat-channels-video-maker/scripts/init_episode.py ~/.gemini/antigravity/scratch/my-episode

# 2. 编辑 src/episode.json 与 script.md 后合成配音与时间轴
cd ~/.gemini/antigravity/scratch/my-episode
python3 tts.py

# 3. 编写 src/scenes.tsx 后渲染样张与封面预检
bash render_episode.sh --preview S0:240 S2:330 S7:380

# 4. 渲染最终成片（含 -16 LUFS 标准化、首帧与 4x4 抽帧质检图）
bash render_episode.sh --full
```

## 环境依赖

- Node.js >= 20
- Python >= 3.9 + `edge-tts >= 7.4.2`（`pip3 install -U edge-tts`）
- `ffmpeg` & `ffprobe`
