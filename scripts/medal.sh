#!/usr/bin/env bash
# Regenerate both local atlases with Rive CLI 1.15 and FFmpeg from the repo root.
set -euo pipefail
render_atlas() {
  local name=$1 side=$2 filters=$3
  local work=art/$name/build
  mkdir -p "$work"
  rive "art/$name" --verify
  for ((frame=0; frame<side*side; frame++)); do
    printf 'screenshot %s/%02d.png\nadvance 3\n' "$work" "$frame"
  done > "$work/commands"
  rive "art/$name" --backend=vulkan --commands="$work/commands"
  "${FFMPEG:-ffmpeg}" -hide_banner -loglevel error -i "$work/%02d.png" \
    -vf "${filters}tile=${side}x${side}" -frames:v 1 -quality 90 -y "study/$name.webp"
}
# The medal uses Rive's default capture matte. Black is transparent in the
# additive glint sprite, so that atlas needs no keying.
if [[ ${1:-all} != glint ]]; then render_atlas medal 8 'colorkey=0x1d1d1d:0.014:0.025,'; fi
render_atlas glint 4 ''
