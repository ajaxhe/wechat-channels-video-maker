#!/usr/bin/env python3
"""Generate per-scene voiceover and build subtitle/word timing JSON.

Supports two providers configured in src/episode.json (`tts.provider`):
  - "edge" (default): Microsoft edge-tts (`zh-CN-YunxiNeural`, etc.)
  - "volcengine": Volcengine Doubao Seed TTS 3.0 HTTP streaming API
      Endpoint: https://voice.cn-beijing.volces.com/api/v3/text-to-speech/{voice}/streaming
      API key lookup order:
        1) env VOLCENGINE_SPEECH_API_KEY
        2) env VOLC_TTS_API_KEY
        3) ~/.config/volcengine-tts.env

Outputs: public/audio/S*.mp3, src/timing.json
"""
from __future__ import annotations
import asyncio
import base64
import json
import os
import pathlib
import re
import subprocess
import sys
import urllib.error
import urllib.request
import uuid

ROOT = pathlib.Path(__file__).resolve().parent
OUT_AUDIO = ROOT / "public" / "audio"
OUT_AUDIO.mkdir(parents=True, exist_ok=True)

PUNCT = "|，。；：？！、,.;:?!“”\"'（）() 　"
CHAPTER_RE = re.compile(
    r"^(?:\[C(\d+)\]\s*|((?:反常识|看点|洞察|制高点|发现|趋势|信号|命题)[一二三四五六七八九十\d]+|第[一二三四五六七八九十\d]+(?:课|关|问|层|步|条|点)))"
)


def load_volc_api_key() -> str:
    for k in ("VOLCENGINE_SPEECH_API_KEY", "VOLC_TTS_API_KEY"):
        if os.environ.get(k):
            return os.environ[k].strip()
    env_file = pathlib.Path.home() / ".config" / "volcengine-tts.env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() in ("VOLCENGINE_SPEECH_API_KEY", "VOLC_TTS_API_KEY"):
                return v.strip().strip('"').strip("'")
    sys.exit(
        "ERROR: Missing Volcengine TTS API key. Set VOLCENGINE_SPEECH_API_KEY "
        "or write VOLC_TTS_API_KEY=... to ~/.config/volcengine-tts.env"
    )


def load_config():
    ep_path = ROOT / "src" / "episode.json"
    if ep_path.exists():
        ep = json.loads(ep_path.read_text(encoding="utf-8"))
        tts_cfg = ep.get("tts", {})
    else:
        tts_cfg = {}
    return {
        "provider": tts_cfg.get("provider", "edge"),
        "voice": tts_cfg.get("voice", "zh-CN-YunxiNeural"),
        "rate": tts_cfg.get("rate", "+8%"),
        "speed": tts_cfg.get("speed", 1.05),
        "model_id": tts_cfg.get("model_id", "doubao-seed-tts-3.0"),
        "language_code": tts_cfg.get("language_code", "zh"),
        "sample_rate": tts_cfg.get("sample_rate", 24000),
        "bit_rate": tts_cfg.get("bit_rate", 160000),
        "instructions": tts_cfg.get("instructions", []),
        "pronunciation_dictionary": tts_cfg.get("pronunciation_dictionary"),
        "speak_chapter": tts_cfg.get("speakChapterTitle", True),
        "fixes": tts_cfg.get(
            "fixes",
            [["查理学AI", "查理学 AI"], ["GPT-6.1", "GPT 6.1"], ["ZDR", "Z D R"]],
        ),
    }


def parse_script():
    script_path = ROOT / "script.md"
    if not script_path.exists():
        sys.exit(f"ERROR: {script_path} not found.")
    s = script_path.read_text(encoding="utf-8")
    scenes = []
    chap_idx = 0
    for m in re.finditer(r"^## (S\d+)\s+(.+?)\n([\s\S]*?)(?=^## |\Z)", s, re.M):
        sid, raw_title, body = m.groups()
        raw_title = raw_title.strip()
        lines = [
            l.strip()
            for l in body.split("\n")
            if l.strip() and not l.startswith("【") and not l.startswith(">")
        ]
        src = re.search(r"【(.+?)】", body)
        cm = CHAPTER_RE.match(raw_title)
        clean_title = re.sub(r"^\[C\d+\]\s*", "", raw_title)
        chapter = None
        if cm:
            chap_idx += 1
            chapter = int(cm.group(1)) if cm.group(1) else chap_idx
        scenes.append(
            {
                "id": sid,
                "title": clean_title,
                "body_text": "".join(lines),
                "source": src.group(1) if src else "",
                "chapter": chapter,
            }
        )
    return scenes


def wlen(t: str) -> float:
    return sum(0.55 if ord(c) < 128 else 1.0 for c in t)


def split_phrases(text: str, maxw: float = 17.5):
    parts = re.split(r"(?<=[，。；：？！|])", text)
    out = []
    long_warnings = []
    for p in parts:
        disp = p.strip().rstrip("，。；：！|、").strip()
        if disp:
            wl = wlen(disp)
            if wl > maxw:
                long_warnings.append((disp, round(wl, 1)))
            out.append(disp)
    return out, long_warnings


def norm(t: str) -> str:
    return "".join(c for c in t if c not in PUNCT).lower()


def probe_duration(path: pathlib.Path) -> float:
    return float(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "csv=p=0",
                str(path),
            ]
        ).strip()
    )


async def synth_edge(sid: str, text: str, cfg: dict):
    import edge_tts

    tts_text = text.replace("|", "")
    for a, b in cfg["fixes"]:
        tts_text = tts_text.replace(a, b)
    comm = edge_tts.Communicate(
        tts_text, cfg["voice"], rate=cfg["rate"], boundary="WordBoundary"
    )
    audio = bytearray()
    words = []
    async for ch in comm.stream():
        if ch["type"] == "audio":
            audio.extend(ch["data"])
        elif ch["type"] == "WordBoundary":
            words.append(
                {
                    "t": ch["offset"] / 1e7,
                    "d": ch["duration"] / 1e7,
                    "text": ch["text"],
                }
            )
    path = OUT_AUDIO / f"{sid}.mp3"
    path.write_bytes(audio)
    return tts_text, words, probe_duration(path)


def synth_volcengine(sid: str, text: str, cfg: dict, api_key: str):
    tts_text = text.replace("|", "")
    for a, b in cfg["fixes"]:
        tts_text = tts_text.replace(a, b)

    voice_id = cfg["voice"]
    url = f"https://voice.cn-beijing.volces.com/api/v3/text-to-speech/{voice_id}/streaming"
    voice_settings = {
        "speed": cfg["speed"],
        "fidelity_boost": True,
    }
    if cfg.get("instructions"):
        voice_settings["instructions"] = cfg["instructions"]

    body = {
        "text": tts_text,
        "model_id": cfg["model_id"],
        "language_code": cfg["language_code"],
        "output_format": {
            "format": "mp3",
            "sample_rate": cfg["sample_rate"],
            "bit_rate": cfg["bit_rate"],
        },
        "voice_settings": voice_settings,
        "enable_subtitle": True,
    }
    if cfg.get("pronunciation_dictionary"):
        body["pronunciation_dictionary"] = cfg["pronunciation_dictionary"]

    req = urllib.request.Request(
        url,
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={
            "X-Api-Key": api_key,
            "Content-Type": "application/json",
            "X-Request-Id": str(uuid.uuid4()),
        },
        method="POST",
    )

    audio = bytearray()
    words = []
    finished = False
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            for raw_line in resp:
                line = raw_line.decode("utf-8").strip()
                if not line:
                    continue
                frame = json.loads(line)
                ev = frame.get("event")
                if ev == "audio" and frame.get("audio"):
                    audio.extend(base64.b64decode(frame["audio"]))
                elif ev == "alignment":
                    for w in frame.get("words", []):
                        st = float(w.get("startTime", 0.0))
                        et = float(w.get("endTime", st))
                        words.append(
                            {
                                "t": st,
                                "d": max(0.0, et - st),
                                "text": w.get("word", ""),
                            }
                        )
                elif ev == "error":
                    raise RuntimeError(f"Volcengine TTS error [{sid}]: {frame.get('error')}")
                elif ev == "final":
                    finished = bool(frame.get("is_final"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        sys.exit(f"ERROR Volcengine TTS [{sid}] HTTP {e.code}: {err_body}")

    if not finished or not audio:
        sys.exit(f"ERROR Volcengine TTS [{sid}]: incomplete audio stream")

    path = OUT_AUDIO / f"{sid}.mp3"
    path.write_bytes(audio)

    # Seed TTS 3.0 sometimes emits multi-digit numeric tokens as a ~30-50ms stub
    # at the *end* of the spoken numeral (leaving a 0.3-1.8s gap after the previous
    # token). Back-fill the real start time so subtitles and cue() fire on onset.
    for i, w in enumerate(words):
        if any(c.isdigit() for c in w["text"]) and w["d"] < 0.12 and i > 0:
            prev = words[i - 1]
            prev_end = prev["t"] + prev["d"]
            gap = w["t"] - prev_end
            if gap > 0.15:
                pad = 0.22 if prev["text"].rstrip().endswith(("，", "。", "、", "；", "：", ",", ".")) else 0.05
                new_t = min(w["t"], prev_end + pad)
                w["d"] = round((w["t"] + w["d"]) - new_t, 3)
                w["t"] = round(new_t, 3)

    return tts_text, words, probe_duration(path)


def align(display_text: str, tts_text: str, words: list):
    nd, nt = norm(display_text), norm(tts_text)
    anchors = []
    cur = 0
    for w in words:
        wt = norm(w["text"])
        if not wt:
            continue
        idx = nt.find(wt, cur)
        if idx < 0 or idx - cur > 14:
            continue
        di = round(idx * len(nd) / max(1, len(nt)))
        anchors.append((di, w["t"], w["t"] + w["d"]))
        cur = idx + len(wt)
    return nd, anchors


def time_at(anchors: list, ci: int, end: bool = False) -> float:
    if not anchors:
        return 0.0
    best = None
    for a in anchors:
        if a[0] <= ci:
            best = a
        else:
            break
    if best is None:
        return anchors[0][1]
    return best[2] if end else best[1]


async def main():
    cfg = load_config()
    scenes = parse_script()
    provider = cfg["provider"]
    api_key = load_volc_api_key() if provider == "volcengine" else ""
    print(f"TTS provider={provider} | voice={cfg['voice']}")

    result = []
    all_warnings = []
    for sc in scenes:
        full_text = sc["body_text"]
        if sc["chapter"] and cfg["speak_chapter"]:
            full_text = sc["title"] + "。" + full_text
        if provider == "volcengine":
            tts_text, words, dur = synth_volcengine(sc["id"], full_text, cfg, api_key)
        else:
            tts_text, words, dur = await synth_edge(sc["id"], full_text, cfg)

        nd, anchors = align(full_text, tts_text, words)
        phrases, warns = split_phrases(full_text)
        for disp, wl in warns:
            all_warnings.append(f"  WARN [{sc['id']}] subtitle width {wl} > 17.5: {disp}")
        subs = []
        ci = 0
        for p in phrases:
            np_ = norm(p)
            start_i = nd.find(np_, ci) if np_ else ci
            if start_i < 0:
                start_i = ci
            end_i = start_i + max(0, len(np_) - 1)
            subs.append(
                {
                    "text": p,
                    "start": round(time_at(anchors, start_i), 3),
                    "end": round(time_at(anchors, end_i, True), 3),
                }
            )
            ci = start_i + len(np_)
        for i in range(len(subs) - 1):
            if subs[i + 1]["start"] - subs[i]["end"] < 0.6:
                subs[i]["end"] = subs[i + 1]["start"]
        item = {
            "id": sc["id"],
            "title": sc["title"],
            "text": full_text,
            "source": sc["source"],
            "duration": round(dur, 3),
            "subs": subs,
            "words": [{"t": round(w["t"], 3), "text": w["text"]} for w in words],
        }
        if sc["chapter"]:
            item["chapter"] = sc["chapter"]
        result.append(item)
        print(f"{sc['id']} ({sc['title']}): {dur:.1f}s, {len(subs)} subs, {len(words)} tokens")

    for w in all_warnings:
        print(w)

    (ROOT / "src").mkdir(exist_ok=True)
    (ROOT / "src" / "timing.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    total_speech = sum(r["duration"] for r in result)
    est_video = total_speech + 0.45 * max(0, len(result) - 1) + 1.5
    print(f"Total speech: {total_speech:.1f}s | Est. video duration: {est_video:.1f}s")


if __name__ == "__main__":
    asyncio.run(main())
