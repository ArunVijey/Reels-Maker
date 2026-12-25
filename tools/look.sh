#!/bin/bash
# Contact sheet of chosen moments: bash tools/look.sh OUTDIR PASSES times...
cd "$(dirname "$0")/.."; d=$1; p=$2; shift 2; rm -rf "$d"; node tools/frames.mjs "$d" $p "$@" 2>&1 | grep -v -i "clock" | tail -8
f=(); for t in "$@"; do f+=("$d/f$t.png"); done; tools/venv/Scripts/python tools/sheet.py "$d/s1.jpg" 330 "${f[@]:0:6}"; [ ${#f[@]} -gt 6 ] && tools/venv/Scripts/python tools/sheet.py "$d/s2.jpg" 330 "${f[@]:6:6}"; true
