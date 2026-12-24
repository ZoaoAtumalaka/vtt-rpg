#!/usr/bin/env bash
# Requer compilador C e FFmpeg. Renderização nativa Full HD, sem upscale.
set -euo pipefail
cd "$(dirname "$0")/.."
names=(dourado oceano ametista esmeralda carmesim yacidia-brasa amazonia yacidia brasa)
dir=public/imgs/fundos-ficha
mkdir -p "$dir"
exe=$(mktemp)
trap 'rm -f "$exe"' EXIT
cc -O3 -ffast-math scripts/gerar-fundos-ficha.c -lm -o "$exe"
for i in "${!names[@]}"; do
  name="${names[$i]}"
  "$exe" "$i" 1920 1080 240 | ffmpeg -hide_banner -loglevel error -y \
    -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 24 -i - -an \
    -c:v libx264 -threads 2 -preset fast -crf 22 -maxrate 4200k -bufsize 4200k \
    -pix_fmt yuv420p -movflags +faststart -g 120 "$dir/$name.mp4"
  ffmpeg -hide_banner -loglevel error -y -i "$dir/$name.mp4" -frames:v 1 \
    -c:v libwebp -quality 89 "$dir/$name.webp"
  echo "$name"
done
