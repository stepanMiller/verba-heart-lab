#!/usr/bin/env bash
# Build all clinical illustrations, audio, video and the single-file player.
set -euo pipefail
cd "$(dirname "$0")"
export OMP_NUM_THREADS="${OMP_NUM_THREADS:-6}"
mkdir -p frames release player
bash intro/render.sh
IDLE=1 bash intro/render.sh
ffmpeg -v error -y -i intro/frames/0000.png -q:v 2 -frames:v 1 player/cover.jpg
python3 audio/render_score.py
"${CXX:-g++}" -O3 -ffast-math -march=native -std=c++17 -fopenmp src/flight.cpp -o flight
MOTION_AA=1 ./flight 1920 133 649 1 frames/
ffmpeg -v error -y -framerate 25 -start_number 500 -i frames/%04d.ppm -frames:v 150 -an -c:v libx264 -crf 18 -preset medium -threads 5 -g 50 \
  -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart player/flow.mp4
bash src/encode.sh
python3 src/package.py
ffprobe -loglevel error -show_entries stream=codec_name,nb_frames,duration,width,height,avg_frame_rate,pix_fmt,sample_rate -of compact release/VERBA_Coronary_Flight.mp4
