#!/bin/sh
# Headless screenshots of the demos and the style matrix: sh tools/shots.sh  (needs google-chrome and python3)
set -e
cd "$(dirname "$0")/.."; mkdir -p shots
(python3 -m http.server 8811 >/dev/null 2>&1 &) ; sleep 1
shot() { google-chrome --headless=new --no-sandbox --hide-scrollbars --use-angle=swiftshader --enable-unsafe-swiftshader --window-size=$2 --virtual-time-budget=8000 --screenshot=shots/$3.png "http://localhost:8811/$1" 2>/dev/null; }
shot "demos/iris-read.html" 1440,900 iris-read-ink
shot "demos/iris-read.html?theme=sodium&preset=sodium-rain&pattern=burst" 1440,900 iris-read-sodium
shot "demos/archive-hero.html?theme=night" 1440,900 archive-night
shot "gallery/matrix.html" 1440,2600 matrix
pkill -f "http.server 8811" || true
echo "wrote shots/"
