#!/bin/bash
# Render the parking story reel: bash tools/story.sh [OUT.mp4] [FRAMES a-b]   (sound first: tools/story_mix.py; STORY=NAME in front for another story)
cd "$(dirname "$0")/.." || exit 1; t=$(mktemp -d); w=$(cygpath -m "$t" 2>/dev/null || echo "$t"); s=${STORY:-}; out=${1:-${s:+out/stories/$s/$s${LOOK:+-$LOOK}.mp4}}; out=${out:-out/story/parking-spot.mp4}; f=${2:+--frames=$2}; mkdir -p "$(dirname "$out")"
if [ -n "$s" ]; then id=story; props="{\"name\":\"$s\",\"sound\":true,\"data\":null,\"look\":\"${LOOK:-captions}\"}"; else id=parkour; props='{"sound":"story/mix.wav"}'; fi; echo "$props" > "$w/p.json"
npx remotion render src/index.ts $id "$w/v.mp4" --props="$w/p.json" $f --concurrency=12 --crf=12 --x264-preset=veryfast --color-space=bt709 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=256k --log=error || exit 1
# two passes, so that the busy shots get the space and the file still suits a phone
enc() { npx remotion ffmpeg -y -v error -i "$w/v.mp4" -c:v libx264 -preset slow -b:v 8000k -maxrate 14000k -bufsize 14000k -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -passlogfile "$w/log" "$@"; }
enc -pass 1 -an -f mp4 "$w/x.mp4" && enc -pass 2 -c:a copy -movflags +faststart "$out"; rm -rf "$t"
