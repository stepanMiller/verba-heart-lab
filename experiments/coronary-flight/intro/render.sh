#!/usr/bin/env bash
# Usage: ./render.sh          render 0..187 at 25 fps
#        ./render.sh 0 10 95  render only specific frame numbers
#        IDLE=1 ./render.sh   render a seamless waiting loop and encode ../player/idle.mp4
# $SS is the linear supersampling factor. Output resolution stays at 1920 x 1080.
set -euo pipefail
cd "$(dirname "$0")"
if [[ "${IDLE:-0}" == 1 ]]; then
  mkdir -p idle ../player
else
  mkdir -p frames
fi
export OMP_NUM_THREADS="${OMP_NUM_THREADS:-4}"
ffmpeg -hide_banner -loglevel error -y -i heart.png -pix_fmt rgb24 -f rawvideo heart.rgb
"${CXX:-g++}" -O3 -ffast-math -std=c++17 -march=native -fopenmp -o intro intro.cpp -lz
./intro "${SS:-2}" "$@"
if [[ "${IDLE:-0}" == 1 ]]; then
  ffmpeg -hide_banner -loglevel error -y -framerate 25 -i idle/%04d.png \
    -frames:v 25 -c:v libx264 -crf 15 -preset slow -pix_fmt yuv420p \
    -movflags +faststart -an ../player/idle.mp4
fi
