#!/bin/bash
# Render the 2D rocket reel: bash tools/rocket2d.sh OUT.mp4 [SOUND in public/] [FRAMES a-b]
cd "$(dirname "$0")/.." || exit 1; t=$(mktemp -d); w=$(cygpath -m "$t" 2>/dev/null || echo "$t"); f=${3:+--frames=$3}
npx remotion render src/index.ts rocket2d "$w/v.mp4" --props="{\"sound\":\"${2:-rocket/voxcpm.wav}\",\"words\":true}" $f --gl=angle --concurrency=20 --crf=10 --x264-preset=veryfast --color-space=bt709 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=256k --log=error || exit 1
# two passes, so that the busy shots get the space and the file still suits a phone
enc() { npx remotion ffmpeg -y -v error -i "$w/v.mp4" -c:v libx264 -preset slow -b:v 4900k -maxrate 14000k -bufsize 14000k -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -passlogfile "$w/log" "$@"; }
enc -pass 1 -an -f mp4 "$w/x.mp4" && enc -pass 2 -c:a copy -movflags +faststart "$1"; rm -rf "$t"
