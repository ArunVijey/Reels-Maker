#!/bin/bash
# Render a story reel in four parts at once, each at final quality, then join them with the sound: STORY=NAME [LOOK=captions] bash tools/story_render.sh OUT.mp4
cd "$(dirname "$0")/.." || exit 1; t=$(mktemp -d); w=$(cygpath -m "$t" 2>/dev/null || echo "$t"); out=$1; trap 'rm -rf "$t"' EXIT; mkdir -p "$(dirname "$out")"
n=$(node -e 'const d=require("./public/stories/"+process.env.STORY+"/data.json").timing.dur;console.log(Math.ceil((d+0.4)*60))') || exit 1     # as in Story.tsx
echo "{\"name\":\"$STORY\",\"sound\":false,\"data\":null,\"look\":\"${LOOK:-post}\"}" > "$w/p.json"
npx remotion bundle src/index.ts --out-dir="$w/b" --log=error > /dev/null || exit 1
pids=(); for i in 0 1 2 3; do
  npx remotion render "$w/b" story "$w/$i.mp4" --props="$w/p.json" --frames=$((n*i/4))-$((n*(i+1)/4-1)) --muted --concurrency=8 --crf=21 --x264-preset=medium --color-space=bt709 --pixel-format=yuv420p --log=error & pids+=($!); done
for p in "${pids[@]}"; do wait "$p" || { echo "a part failed" >&2; exit 1; }; done
printf "file '%s'\n" 0.mp4 1.mp4 2.mp4 3.mp4 > "$w/list.txt"
npx remotion ffmpeg -y -v error -f concat -safe 0 -i "$w/list.txt" -i "public/stories/$STORY/mix.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$out"
