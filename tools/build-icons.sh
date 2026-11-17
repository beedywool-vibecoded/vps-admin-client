#!/usr/bin/env sh
# Material Symbols Rounded subset (FILL axis included) for the icons of Icon.vue.
# Run again after adding an icon: sh tools/build-icons.sh
set -eu
cd "$(dirname "$0")/.."
names=$(grep -oE "^  [a-zA-Z]+: '[a-z0-9_]+'" web/src/components/Icon.vue | sed -E "s/.*'([a-z0-9_]+)'/\1/" | sort -u | paste -sd, -)
css=$(curl -sSf -A 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' \
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400,0..1,0&icon_names=$names&display=block")
url=$(printf '%s' "$css" | grep -oE 'https://[^)]+' | head -1)
curl -sSf -o web/src/assets/fonts/material-symbols-rounded.woff2 "$url"
echo "$(printf '%s' "$names" | tr ',' '\n' | wc -l) icons -> web/src/assets/fonts/material-symbols-rounded.woff2"
