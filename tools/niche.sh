#!/bin/bash
# Render the niche reels to out/drafts: bash tools/niche.sh [hook mistake history ai]
cd "$(dirname "$0")/.." || exit 1
mkdir -p out/drafts out/.tmp
npx remotion bundle src/index.ts --out-dir=out/.tmp/bundle --log=error
declare -A name=([hook]=1-hook [mistake]=2-mistake [history]=3-history [ai]=4-ai)
for id in ${@:-hook mistake history ai}; do (
  npx remotion render out/.tmp/bundle niche-$id out/.tmp/$id.mp4 --props="{\"id\":\"$id\",\"sound\":true}" --crf=17 --color-space=bt709 --pixel-format=yuv420p --concurrency=6 --log=error &&
  npx remotion ffmpeg -y -v error -i out/.tmp/$id.mp4 -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:v copy -c:a aac -b:a 256k -movflags +faststart out/drafts/${name[$id]}.mp4
) & done; wait; rm -rf out/.tmp
