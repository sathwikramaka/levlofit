#!/usr/bin/env bash
# encode.sh <wide frames dir> <tall frames dir> <out dir>: the rendered frames over flat orange, plus a still of each.
set -euo pipefail
W=$1 T=$2 O=$3
X="-c:v libx264 -preset veryslow -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart -an -g 360 -crf 26"
V="scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+full_chroma_inp+lanczos,format=yuv420p"
film() { ffmpeg -v error -y -f lavfi -i "color=0xFF6B1B:s=$2:r=30" -framerate 30 -i "$1/%04d.png" -filter_complex "[0]format=rgb24[c];[c][1]overlay=0:$3:format=rgb:shortest=1,$V" -frames:v 360 $X "$O/$4.mp4"; }
still() { ffmpeg -v error -y -f lavfi -i "color=0xFF6A1A:s=$2" -i "$1/0001.png" -filter_complex "[0]format=rgb24[c];[c][1]overlay=0:$3:format=rgb" -frames:v 1 -c:v libwebp -quality 84 "$O/$4.webp"; }
film "$W" 1600x900 0 level-wide; film "$T" 720x1920 920 level-tall
still "$W" 1600x900 0 level-wide; still "$T" 720x1920 920 level-tall
