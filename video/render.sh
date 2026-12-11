#!/usr/bin/env bash
set -euo pipefail
CHROME=/opt/google/chrome/chrome
HERE="$(cd "$(dirname "$0")" && pwd)"
for n in $(seq 1 12); do
  timeout 60 "$CHROME" --headless=new --no-sandbox --disable-gpu --hide-scrollbars \
    --window-size=1920,1080 --force-device-scale-factor=1 --virtual-time-budget=2500 \
    --screenshot="$HERE/frames/s$(printf '%02d' $n).png" \
    "file://$HERE/scene.html?n=$n" > /dev/null 2>&1
  echo "frame $n $(stat -c%s "$HERE/frames/s$(printf '%02d' $n).png")"
done
