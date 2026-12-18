---
name: wechat-channels-video-maker
description: >-
  微信视频号（WeChat Channels）数据驱动短视频端到端策划与 Remotion 自动化制作技能。
  专为「AI + 科技」同好人群打造（兼顾商业与产业视野），坚持“趣味相投、主理人自己爱看、数据扎实可核查”原则，
  内置「查理学AI」圆角品牌视觉模板、暖调人文科技感动态光晕背景、火山引擎豆包语音合成 3.0（默认「儒雅逸辰 3.0」，兼容 edge-tts）词级时间轴对齐字幕、3:4 封面生成、-16 LUFS 响度标准化及视频号后台自动上传保存草稿（P5 子技能）流水线。
  当用户提到「视频号」「生成视频号视频」「周更视频」「把报告/文章做成视频」「查理学AI 视频」「上传视频号草稿」或基于本技能迭代新版本视频时调用。
---

# 微信视频号深度数据视频制作助手（wechat-channels-video-maker）

本技能将外部深度报告、行业数据或长文洞察，端到端转化为克制、可核查、高收藏率的**微信视频号 9:16 竖屏数据动画短视频**（含配音、词级同步字幕、动态数据图表、3:4 封面图与发布文案），支撑每周稳定高质量更新。

---

## 0. 核心定位与不可违背的原则

1. **克制平实的工程师叙事（v1 最优标杆）**：专注服务 **AI + 科技** 人群。坚持 v1 验证最优的“平实、短促、有悬念”节奏——**开场必用 12 秒反问钩子**（1 个强感知数据 + 1 个常识误区设问 + 短促否定翻转，如 *“你可能以为是厂商在打价格战。数据说，不是。”*）；单章严控 **18~25 秒（3 句话以内）**，全片成片严控 **2分20秒 ~ 2分50秒**；双向排除枯燥公文八股与跳脱网梗。详见 [audience-persona-playbook.md](./references/audience-persona-playbook.md)。
2. **克制与可核查**：拒绝震惊体、哗众取宠标题与情绪化站队。开篇必交代**数据源与样本边界**；每一镜底部必标注原报告具体图号/章节；折线图只连接真实报告数据点并加注说明。
3. **版本隔离**：当用户要求做 `v2` 或新单集时，**严禁直接覆盖旧单集目录**，必须使用 `scripts/init_episode.py` 初始化独立的新工程目录。
4. **视觉与排版红线**：严格遵守暖调人文科技感背景（禁用压抑纯黑底色与硬边多边形光束）、圆角品牌 Logo 与视频号 9:16 安全区规范。详见 [visual-and-qa-checklist.md](./references/visual-and-qa-checklist.md)。

---

## 1. 标准六步周更工作流（P0 → P5）

### P0：受众切片与单集设计卡（先规划，有不确定随时确认）
1. 阅读 [audience-persona-playbook.md](./references/audience-persona-playbook.md)，用“制高点四问”（定价权归属、成本曲线杠杆、地缘与基础设施版图、组织投票与合规红线）重切原始素材。
2. 产出 **P0 单集设计卡 + 逐字稿草案**：
   - 明确顶部副标题（严格遵循 `{类型} · {主题简称}` 结构，当前常用类型：`读报告` 适用于行业研报/白皮书，`看实测` 适用于实验长文/测评博客；`主题简称` 须按中文语境意译，拒绝生硬直译，如 `读报告 · 管理九问`、`看实测 · 搜索夹带`）、主命题、章节前缀（随体裁动态匹配，数据研报可用 `信号一~四`，指南/方法论类可用 `第一课~第四课` / `第一关~第四关`，避免机械套用）、4~5 个核心要点与原图出处、时长目标（推荐 `2分30秒 ~ 2分55秒`）。
   - 若选题方向、叙事侧重或栏目命名存在多种高价值方案，先向用户简要展示并确认，再进入渲染环节。

### P1：一键初始化工程与词级语音对齐
1. 运行初始化脚本创建独立工程（自动通过 APFS 写时复制秒级克隆 `node_modules`，零额外磁盘开销，并放入圆角 Logo 与基础组件）：
   ```bash
   python3 ~/.agents/skills/wechat-channels-video-maker/scripts/init_episode.py ~/.gemini/antigravity/scratch/<episode-slug>
   ```
2. 编辑新工程下的 `src/episode.json`（默认使用火山引擎豆包语音合成 3.0「儒雅逸辰 3.0」，详见 [volcengine-tts-v3.md](./references/volcengine-tts-v3.md)；配置栏目名、章节徽章前缀、封面副题数据钩子、主标题以及与主标题数量严格 `1:1` 对应的全宽反常识要点条）和 `script.md`（使用 `## S0 开场`、`## S2 第一课，...` 或 `## S2 信号一，...` 格式——**所有章节标题的序号与标题之间一律加中文逗号 `，`**以留出自然停顿；超长分句用 `|` 标记字幕断点）。
3. 生成配音与词级时间轴 `src/timing.json`：
   ```bash
   cd ~/.gemini/antigravity/scratch/<episode-slug> && python3 tts.py
   ```
   - 检查输出的总时长与任何 `WARN [...] subtitle width > 17.5` 提示；如有超宽字幕，在 `script.md` 中补 `|` 并重跑 `python3 tts.py`。

### P2：编写数据可视化分镜与样张预检
1. 阅读 `src/timing.json` 的词边界时间，在 `src/scenes.tsx` 中用 `src/lib.tsx` 提供的原语（`Area`, `Chapter`, `Stage`, `FadeUp`, `CountUp`, `HBar`, `StackBar`, `Card`, `Pill`, `BrandOutro`, `cue`）实现各分镜图表。
   - **注意**：`S0` 首屏核心视觉锚点必须传 `at={-1}`，确保第 0 帧不空白；章节标题用 `\n` 手动控制两行语义断行。
2. 运行样张快检，并用 `read_file` 目视检查拼图与封面：
   ```bash
   bash render_episode.sh --preview S0:220 S2:320 S3:480 S4:450 S7:380
   ```
   检查 `out/stills/preview.jpg` 与 `out/cover.png`，对照 [visual-and-qa-checklist.md](./references/visual-and-qa-checklist.md) 修正任何裁切、重叠或配色问题。

### P3：全片渲染、响度标准化与时间轴网格抽检
1. 样张通过后，执行全片渲染与 `-16 LUFS` 音频标准化：
   ```bash
   bash render_episode.sh --full
   ```
2. 用 `read_file` 检查生成的 `out/first_frame.png`（确认第 0 帧饱满）和 `out/stills/qa_grid.jpg`（4×4 全片抽帧网格，确认无 `0%` 静止帧、无文字越界）。

### P4：发布包交付与技能自我迭代
1. 在工程目录下生成精简易读版 `post.md`（手机端高扫读体验，拒绝大段文字墙）：
   - **3~5 个视频号短标题备选（硬性限制：总字符数必须 `≤ 16 字`，含中英文、数字、空格与标点；严禁使用逗号、顿号、感叹号、破折号，符号仅支持书名号、引号、冒号、加号、问号、百分号、摄氏度，逗号统一用空格代替）**，克制且有判断力，不写震惊体；
   - **极简正文（严控 180 ~ 240 字以内）**：1 句引子 + 4~5 个核心要点（**每条独立分段空行，仅用数字序号 emoji `1️⃣` `2️⃣` `3️⃣` `4️⃣` 标识，不堆砌花哨杂乱的装饰性 emoji**，单条不超过两行，禁用双引号强调概念词）+ 1 句互动真问题 + 精准话题标签；
   - **短促置顶核查评论**（用简洁圆点 `•` 分行标注原报告来源、核心章节对照与数据边界说明，不滥用 emoji，提升克制专业的信任感与收藏率）。
2. **周更自我进化**：如果本次制作发现了新的排版技巧、TTS 读音坑点、新图表组件模式或用户审美偏好，立即将其沉淀回 `~/.agents/skills/wechat-channels-video-maker/`（更新 `resources/template/` 或追加至 `references/visual-and-qa-checklist.md` 第四节）。

### P5（配套子技能）：自动上传并保存视频号后台草稿
当成片与文案确认定稿、或用户要求“上传到视频号草稿箱 / 自动存草稿”时，激活并调用配套子技能 **`wechat-channels-video-publisher`**（本地路径 `../wechat-channels-video-publisher/SKILL.md`，仓库：`https://github.com/ajaxhe/wechat-channels-video-publisher`）：
1. 阅读 `../wechat-channels-video-publisher/SKILL.md` 及其操作手册 `../wechat-channels-video-publisher/references/publish-draft-playbook.md`；
2. 运行子技能自带的暂存校验脚本，验证短标题 `≤ 16` 字并将成片与 3:4 封面暂存至当前会话 `<Artifact Directory Path>/browser_sandbox/uploads/`：
   ```bash
   python3 ~/.gemini/config/skills/wechat-channels-video-publisher/scripts/stage_draft_uploads.py \
     --episode-dir ~/.gemini/antigravity/scratch/<episode-slug> \
     --artifact-dir <Artifact Directory Path>
   ```
3. 调用 `browser` 子代理（`Model: "flash"`）打开 `https://channels.weixin.qq.com/platform/post/create`：
   - 若无登录态，暂停引导用户在浏览器面板微信快捷登录/扫码；**确认已登录后务必重跑 `stage_draft_uploads.py` 恢复暂存文件，再用 `send_message` 唤醒同一 `conversationId` 续传**；
   - 自动上传 `episode_video.mp4` 与 3:4 封面 `episode_cover.png`，填入 `1️⃣ 2️⃣ 3️⃣ 4️⃣` 空行分段描述与 `#话题`、`≤ 16` 字短标题，结合账号现有合集智能选择最匹配合集，勾选 `声明原创`、确认 `视频标注` 为 `无需标注`，最后点击 **`保存草稿`**（严禁误点 `发表`）。
