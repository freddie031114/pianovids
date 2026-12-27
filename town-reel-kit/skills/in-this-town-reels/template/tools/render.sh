#!/usr/bin/env bash
# Render one video's picture: tools/render.sh <id>   ->  out/<id>/picture.mp4
set -e
cd "$(dirname "$0")/.."
PATH="$PWD/.venv/bin:$PWD/.venv/Scripts:$PATH"
npx remotion render src/index.ts "$1" "out/$1/picture.mp4" --gl=swangle --concurrency 4 --timeout 240000 \
  --codec h264 --crf 17 --jpeg-quality 95 --muted --log=warn
