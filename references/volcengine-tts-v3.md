# 火山引擎豆包语音合成 3.0（Seed TTS 3.0）接入与音色参考

本参考手册用于指导「查理学AI」视频号流水线中 `scripts/tts.py` 调用豆包语音合成大模型 3.0，以及换音色、试音与排查对齐问题。

---

## 一、接口协议与鉴权规范

- **接口地址（HTTP 单向流式）**：
  `POST https://voice.cn-beijing.volces.com/api/v3/text-to-speech/{voice_id}/streaming`
- **鉴权方式（3.0 专属，不再使用 `X-Api-Resource-Id`）**：
  - `X-Api-Key: <API Key>`
  - `Content-Type: application/json`
- **凭据读取顺序（严禁硬编码进代码或仓库）**：
  1. 环境变量 `VOLCENGINE_SPEECH_API_KEY`
  2. 环境变量 `VOLC_TTS_API_KEY`
  3. 本机配置文件 `~/.config/volcengine-tts.env`（权限 `600`，内容如 `VOLC_TTS_API_KEY=...`）
- **核心请求参数**：
  - `model_id`: `"doubao-seed-tts-3.0"`
  - `language_code`: `"zh"`（中文大陆开启字幕对齐必须显式指定，避免 `auto` 误判）
  - `output_format`: `{"format": "mp3", "sample_rate": 24000, "bit_rate": 160000}`
  - `voice_settings`: `{"speed": 1.06, "fidelity_boost": true}`（可选 `instructions: ["..."]` 注入风格指令）
  - `enable_subtitle`: `true`（返回 `event == "alignment"` 毫秒级单字时间戳）

---

## 二、已实测验证的 3.0 男声音色速查表

| 音色名称 | `voice_id`（仅 3.0 可用） | 风格特征 | 建议用法 |
|---|---|---|---|
| **儒雅逸辰 3.0（默认）** | `multi_male_ruyayichen_v3_uranus_bigtts` | 视频配音质感、叙事舒展克制、少播报腔 | **查理学AI 周更默认音色**（推荐 `speed: 1.06`） |
| 云舟 3.0 | `multi_male_m191_v3_uranus_bigtts` | 稳重专业、带轻微磁性 | 深度报告、产业宏观类备选 |
| 小天 3.0 | `multi_male_taocheng_v3_uranus_bigtts` | 年轻利落、语速偏快 | 短平快资讯、实测快评备选 |
| 悠悠君子 3.0 | `multi_male_youyoujunzi_v3_uranus_bigtts` | 豆包同款、松弛自然 | 轻松观点类备选 |
| 深夜播客 3.0 | `multi_male_shenyeboke_v3_uranus_bigtts` | 剪映同款、低沉慢节奏 | 长访谈/人物故事类备选（建议调快 `speed`） |

> 若需临时切回微软 `edge-tts`，在工程 `src/episode.json` 的 `tts` 字段改回 `"provider": "edge"`、`"voice": "zh-CN-YunxiNeural"` 即可无缝兼容。

---

## 三、3.0 实测特性与避坑说明

1. **英文简称自然朗读**：豆包 3.0 能原生自然朗读 `AI` 等常见简称，不再需要沿用 `edge-tts` 的 `["AI", "A I"]` 空格替换（默认 `fixes: []`）。
2. **章节标题必须加逗号停顿**：在 `script.md` 中使用 `## S2 信号一，带着答案去搜`，序号与标题之间的中文逗号 `，` 会自然产出 `0.55s ~ 0.75s` 气口停顿。
3. **单字级 `alignment` 与 `cue()` 兼容**：3.0 返回单字级时间戳（如 `"引"`、`"用"`），`src/lib.tsx` 的 `cue()` 已支持跨单字 token 拼接检索，可直接写 `cue(s, "搜索引擎")` 精准命中起拍。
4. **多位数时间戳尾桩修正**：3.0 偶尔会把多位数（如 `13248`、`447`、`131`）的时间戳对齐到读音末尾的 `30~50ms` 尾桩，`scripts/tts.py` 中的 `synth_volcengine()` 已内置自动回填逻辑，在合成阶段直接将其起始时间回填至前一个词结束后，确保数字字幕与图表动画贴合起拍。
