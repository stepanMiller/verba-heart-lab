#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p player/fonts
for spec in 'Cormorant Garamond|roman' 'Cormorant Garamond:style=Italic|italic' 'Manrope|sans'; do
 family=${spec%|*}; name=${spec#*|}
 src=$(fc-match -f '%{file}' "$family")
 pyftsubset "$src" --layout-features='*' --unicodes='U+0000-00FF,U+0400-045F,U+2000-206F,U+2116' --flavor=woff --output-file="player/fonts/$name.woff"
done
