#!/bin/bash
# Render the 3D rocket reel: bash tools/rocket.sh OUT.mp4 SOUND(in public/) [PASSES]
cd "$(dirname "$0")/.." || exit 1; t=$(mktemp -d)
npx remotion render src/index.ts rocket "$t/v.mp4" --props="{\"passes\":${3:-24},\"sound\":\"$2\",\"words\":true}" --gl=angle --concurrency=6 --crf=18 --color-space=bt709 --pixel-format=yuv420p --timeout=120000 --log=error &&
npx remotion ffmpeg -y -v error -i "$t/v.mp4" -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:v copy -c:a aac -b:a 256k -movflags +faststart "$1"; rm -rf "$t"
