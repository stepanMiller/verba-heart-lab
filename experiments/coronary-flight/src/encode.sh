#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export OMP_NUM_THREADS="${OMP_NUM_THREADS:-5}"
mkdir -p release player
"${CXX:-g++}" -O3 -ffast-math -std=c++17 -fopenmp src/print.cpp -o print -l:libcairo.so.2
encode(){
  local opts=(-crf 16)
  if [[ "${HIGH:-0}" != 1 ]]; then
    opts=(-b:v 4500k -passlogfile "frames/pass" -pass 2)
    ./print | ffmpeg -hide_banner -v error -f rawvideo -pixel_format rgb24 -video_size 1920x1080 -framerate 25 -i pipe:0 \
      -an -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' -c:v libx264 -preset medium -threads 5 -b:v 4500k -g 50 -profile:v high -level:v 4.1 -pass 1 -passlogfile "frames/pass" -f null /dev/null
  fi
  ./print | ffmpeg -hide_banner -v error -f rawvideo -pixel_format rgb24 -video_size 1920x1080 -framerate 25 -i pipe:0 -i audio/score.wav \
  -map 0:v -map 1:a -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' -c:v libx264 -preset medium -threads 5 "${opts[@]}" -g 50 -profile:v high -level:v 4.1 -colorspace bt709 -color_trc bt709 -color_primaries bt709 \
  -c:a aac -b:a 192k -ar 48000 -metadata title='Как сердце получает кровь? | VERBA' -movflags +faststart -y "$1"
}
encode release/VERBA_Coronary_Flight.mp4
CLEAN=1 encode player/flight.mp4
