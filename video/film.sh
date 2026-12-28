#!/bin/bash
# film.sh folder [fps]: renders in 4 parts at the same time (about 4 minutes at 60) -> folder/video.mp4
set -e; cd "$(dirname "$0")"; export DIR="$(cd "$1" && pwd)"; F=${2:-60}; P=""
for k in 0 1 2 3; do node film.js $F $k 4 & P="$P $!"; done; for p in $P; do wait $p; done
for k in 0 1 2 3; do echo "file 'p$k.mp4'"; done > "$DIR/l.txt"
ffmpeg -v error -y -f concat -i "$DIR/l.txt" -i "$DIR/mix.wav" -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$DIR/video.mp4"; ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv "$DIR/video.mp4"
