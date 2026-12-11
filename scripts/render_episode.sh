#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   bash render_episode.sh --preview S0:240 S2:330 S3:500 S7:380
#   bash render_episode.sh --full

MODE="${1:---full}"
shift || true

echo "==> Typechecking TypeScript..."
npx tsc

mkdir -p out/stills

if [[ "$MODE" == "--preview" ]]; then
  SPECS=("$@")
  if [[ ${#SPECS[@]} -eq 0 ]]; then
    SPECS=("S0:200")
  fi
  INPUTS=()
  COUNT=0
  for spec in "${SPECS[@]}"; do
    id="${spec%%:*}"
    fr="${spec##*:}"
    out_png="out/stills/${id}_${fr}.png"
    echo "==> Rendering preview still Scene-${id} @ frame ${fr}..."
    npx remotion still "Scene-${id}" "$out_png" --frame="$fr" --log=error
    INPUTS+=("-i" "$out_png")
    COUNT=$((COUNT + 1))
  done
  echo "==> Rendering 3:4 Cover..."
  npx remotion still Cover out/cover.png --log=error
  if [[ $COUNT -gt 1 ]]; then
    ffmpeg -y -loglevel error "${INPUTS[@]}" -filter_complex "hstack=${COUNT},scale=$((540 * COUNT)):-1" out/stills/preview.jpg
  else
    cp "${INPUTS[1]}" out/stills/preview.jpg
  fi
  echo "==> Preview ready: out/stills/preview.jpg & out/cover.png"
  exit 0
fi

if [[ "$MODE" == "--full" ]]; then
  echo "==> Rendering 3:4 Cover -> out/cover.png..."
  npx remotion still Cover out/cover.png --log=error

  echo "==> Rendering Frame 0 check -> out/first_frame.png..."
  npx remotion still Main out/first_frame.png --frame=0 --log=error

  echo "==> Rendering full video -> out/video_raw.mp4..."
  npx remotion render Main out/video_raw.mp4 --codec=h264 --crf=18 --log=error

  echo "==> Normalizing loudness (-16 LUFS, -1.5 dBTP) -> out/video.mp4..."
  ffmpeg -y -loglevel error -i out/video_raw.mp4 \
    -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11 -c:a aac -b:a 192k \
    out/video.mp4
  rm -f out/video_raw.mp4

  echo "==> Generating 4x4 full-timeline QA grid -> out/stills/qa_grid.jpg..."
  DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/video.mp4)
  STEP=$(python3 -c "d=float('$DUR'); print(max(30, int(d*30/16)))")
  ffmpeg -y -loglevel error -i out/video.mp4 \
    -vf "select='not(mod(n\,${STEP}))',scale=270:-1,tile=4x4" \
    -frames:v 1 out/stills/qa_grid.jpg

  echo "==> Done!"
  ffprobe -v error -show_entries format=duration,size -of csv=p=0 out/video.mp4
  ls -lh out/video.mp4 out/cover.png out/first_frame.png out/stills/qa_grid.jpg
  exit 0
fi

echo "Unknown mode: $MODE (expected --preview or --full)" >&2
exit 1
