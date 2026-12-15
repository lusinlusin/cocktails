#!/bin/sh
# Stamp index.html with a version for style.css, data.js and app.js, taken from their contents.
# GitHub Pages lets browsers keep files for 10 minutes; without a version, a phone can load the
# new page with an old script, and new buttons do nothing. Run this before every commit that
# changes any of those three files.
cd "$(dirname "$0")" || exit 1
v=$(cat style.css data.js app.js | shasum | cut -c1-8)
sed -i '' -E "s/(style\.css|data\.js|app\.js)(\?v=[0-9a-f]+)?\"/\1?v=$v\"/g" index.html
grep -o -E '(style\.css|data\.js|app\.js)\?v=[0-9a-f]+' index.html
