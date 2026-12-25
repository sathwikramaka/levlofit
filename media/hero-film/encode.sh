#!/usr/bin/env bash
# encode.sh <wide frames dir> <tall frames dir> <out dir>: the rendered frames over flat orange, plus a still of each.
set -euo pipefail
W=$1 T=$2 O=$3
X="-c:v libx264 -preset veryslow -tune animation -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart -an"
V="scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+full_chroma_inp+lanczos,format=yuv420p"
# film <frames> <rendered size> <filter before encoding> <frames a second> <quality> <name>
film() { ffmpeg -v error -y -f lavfi -i "color=0xFF6B1B:s=$2:r=60" -framerate 60 -i "$1/%04d.png" -filter_complex "[0]format=rgb24[c];[c][1]overlay=format=rgb:shortest=1,$3$V" -r $4 -frames:v $((12 * $4)) $X -g $((4 * $4)) -crf $5 "$O/$6.mp4"; }
still() { ffmpeg -v error -y -f lavfi -i "color=0xFF6A1A:s=$2" -i "$1/0001.png" -filter_complex "[0]format=rgb24[c];[c][1]overlay=format=rgb$3" -frames:v 1 -c:v libwebp -quality 90 "$O/$4.webp"; }
film "$W" 2560x1440 "" 60 20 level-wide &
film "$T" 1440x2000 "" 60 20 level-tall &
film "$T" 1440x2000 "scale=1080:1500:flags=lanczos," 30 21 level-phone &
wait
still "$W" 2560x1440 "" level-wide; still "$T" 1440x2000 "" level-tall; still "$T" 1440x2000 ",scale=1080:1500:flags=lanczos" level-phone
