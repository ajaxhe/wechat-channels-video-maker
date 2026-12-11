#!/usr/bin/env python3
"""Generate per-scene voiceover with edge-tts and build subtitle/word timing JSON.

Reads configuration from src/episode.json and script from script.md.
Outputs: public/audio/S*.mp3, src/timing.json
"""
from __future__ import annotations
import asyncio
import json
import pathlib
import re
import subprocess
import sys
import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent
OUT_AUDIO = ROOT / "public" / "audio"
OUT_AUDIO.mkdir(parents=True, exist_ok=True)

PUNCT = "|，。；：？！、,.;:?!“”\"'（）() 　"
CHAPTER_RE = re.compile(
    r"^(?:\[C(\d+)\]\s*)?((?:反常识|看点|洞察|制高点|发现|趋势|信号|命题)[一二三四五六七八九十\d]+)"
)


def load_config():
    ep_path = ROOT / "src" / "episode.json"
    if ep_path.exists():
        ep = json.loads(ep_path.read_text(encoding="utf-8"))
        tts_cfg = ep.get("tts", {})
    else:
        tts_cfg = {}
    return {
        "voice": tts_cfg.get("voice", "zh-CN-YunxiNeural"),
        "rate": tts_cfg.get("rate", "+8%"),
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
        disp = p.strip().rstrip("，。；：！|").strip()
        if disp:
            wl = wlen(disp)
            if wl > maxw:
                long_warnings.append((disp, round(wl, 1)))
            out.append(disp)
    return out, long_warnings


def norm(t: str) -> str:
    return "".join(c for c in t if c not in PUNCT).lower()


async def synth(sid: str, text: str, cfg: dict):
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
    dur = float(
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
    return tts_text, words, dur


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
    result = []
    all_warnings = []
    for sc in scenes:
        full_text = sc["body_text"]
        if sc["chapter"] and cfg["speak_chapter"]:
            full_text = sc["title"] + "。" + full_text
        tts_text, words, dur = await synth(sc["id"], full_text, cfg)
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
        print(f"{sc['id']} ({sc['title']}): {dur:.1f}s, {len(subs)} subs")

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
