#!/bin/bash
# Contact sheet of chosen moments: bash tools/look.sh OUTDIR PASSES times...
cd "$(dirname "$0")/.."; d=$1; p=$2; shift 2; rm -rf "$d"; node tools/frames.mjs "$d" $p "$@" 2>&1 | grep -v -i "clock" | tail -8
f=(); for t in "$@"; do f+=("$d/f$t.png"); done; for ((i=0;i<${#f[@]};i+=6)); do tools/venv/Scripts/python tools/sheet.py "$d/s$((i/6+1)).jpg" 330 "${f[@]:i:6}"; done
