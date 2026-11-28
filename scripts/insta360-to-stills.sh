#!/usr/bin/env bash
# Turns Insta360 X3 360° exports (equirectangular 2:1 MP4, e.g. 5760x2880 from Insta360 Studio)
# into everything the site and the Gaussian splat pipeline need:
#
#   frames/      360° frames at N per second (default 2)                       -> archive / Metashape
#   views/       6-8 normal perspective views per frame, nadir cut off        -> COLMAP / Postshot / Nerfstudio
#   stills/      full-quality 360° stills at given timestamps (junction pauses) -> 360° stops in the app
#   web/         a light 360° clip for the app (H.264, 2880x1440, faststart)   -> media zone video URL
#
# Usage:
#   scripts/insta360-to-stills.sh -i RIZQ_north-corridor_t1_2026-12-01.mp4 [options]
#
# Options:
#   -i FILE     input equirectangular video (required)
#   -o DIR      output folder (default: media/<input name>)
#   -f FPS      frames per second to extract (default 2)
#   -v N        perspective views per frame around the horizon: 6 or 8 (default 8), 0 to skip
#   -p DEG      pitch of the views in degrees (default 0; -15 looks slightly down)
#   -n PCT      percent of the frame height to drop at the bottom (the stick and hand) (default 12)
#   -s LIST     comma-separated timestamps for 360° stills, e.g. 00:00:12,00:00:31.5
#   -w          also make the web clip
#   -q Q        JPEG quality, 2 (best) to 31 (default 2)
#   -h          help
#
# Needs ffmpeg 5 or newer (for the v360 filter). Runs on macOS, Linux and WSL.
set -euo pipefail

usage() { sed -n '2,27p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

IN="" OUT="" FPS=2 VIEWS=8 PITCH=0 NADIR=12 STILLS="" WEB=0 Q=2
while getopts "i:o:f:v:p:n:s:wq:h" opt; do
  case $opt in
    i) IN=$OPTARG ;; o) OUT=$OPTARG ;; f) FPS=$OPTARG ;; v) VIEWS=$OPTARG ;; p) PITCH=$OPTARG ;;
    n) NADIR=$OPTARG ;; s) STILLS=$OPTARG ;; w) WEB=1 ;; q) Q=$OPTARG ;; h) usage 0 ;; *) usage 1 ;;
  esac
done
[[ -n "$IN" && -f "$IN" ]] || { echo "error: give an input video with -i" >&2; usage 1; }
command -v ffmpeg >/dev/null || { echo "error: ffmpeg not found (brew install ffmpeg / apt install ffmpeg)" >&2; exit 1; }
[[ "$VIEWS" =~ ^(0|6|8)$ ]] || { echo "error: -v must be 0, 6 or 8" >&2; exit 1; }

NAME=$(basename "${IN%.*}")
OUT=${OUT:-media/$NAME}
mkdir -p "$OUT/frames"

# Check the input really is 2:1 (an equirectangular 360° export, not a flat 16:9 video).
read -r W H < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$IN" | tr 'x' ' ')
if (( W != 2 * H )); then
  echo "error: $IN is ${W}x${H}, not 2:1. Export it from Insta360 Studio as 360° (equirectangular)." >&2
  exit 1
fi
echo "Input: $IN (${W}x${H})"

# 1. 360° frames, with the bottom strip (stick, hand, shadow) cropped off.
KEEP_H=$(( H * (100 - NADIR) / 100 / 2 * 2 ))
echo "1/4 Extracting 360° frames at ${FPS}/s into $OUT/frames"
ffmpeg -hide_banner -loglevel error -y -i "$IN" \
  -vf "fps=${FPS},crop=${W}:${KEEP_H}:0:0" -q:v "$Q" "$OUT/frames/${NAME}_%05d.jpg"
COUNT=$(find "$OUT/frames" -name '*.jpg' | wc -l | tr -d ' ')
echo "    $COUNT frames"

# 2. Perspective views around the horizon from the uncropped frames, via v360.
if (( VIEWS > 0 )); then
  mkdir -p "$OUT/views"
  STEP=$(( 360 / VIEWS ))
  SIZE=$(( H / 2 ))   # e.g. 1440 px views from a 5760x2880 source
  echo "2/4 Cutting $VIEWS views per frame (90° FOV, pitch ${PITCH}°) into $OUT/views"
  for (( i = 0; i < VIEWS; i++ )); do
    YAW=$(( i * STEP - 180 + STEP / 2 ))
    ffmpeg -hide_banner -loglevel error -y -i "$IN" \
      -vf "fps=${FPS},v360=input=equirect:output=flat:h_fov=90:v_fov=90:yaw=${YAW}:pitch=${PITCH}:w=${SIZE}:h=${SIZE}" \
      -q:v "$Q" "$OUT/views/${NAME}_%05d_yaw$(printf '%+04d' "$YAW").jpg"
  done
  echo "    $(find "$OUT/views" -name '*.jpg' | wc -l | tr -d ' ') views"
else
  echo "2/4 Skipping perspective views"
fi

# 3. Full 360° stills at the junction pauses.
if [[ -n "$STILLS" ]]; then
  mkdir -p "$OUT/stills"
  echo "3/4 Saving 360° stills at $STILLS"
  IFS=',' read -ra TS <<< "$STILLS"
  for t in "${TS[@]}"; do
    ffmpeg -hide_banner -loglevel error -y -ss "$t" -i "$IN" -frames:v 1 -q:v 2 "$OUT/stills/${NAME}_${t//:/-}.jpg"
  done
else
  echo "3/4 No still timestamps given (-s)"
fi

# 4. Light 360° clip for the app.
if (( WEB )); then
  mkdir -p "$OUT/web"
  echo "4/4 Encoding web clip"
  ffmpeg -hide_banner -loglevel error -y -i "$IN" -an \
    -vf "scale=2880:1440" -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart \
    "$OUT/web/${NAME}_web.mp4"
  echo "    $(du -h "$OUT/web/${NAME}_web.mp4" | cut -f1)"
else
  echo "4/4 Skipping web clip (-w)"
fi

echo "Done: $OUT"
echo "Next: align views/ in COLMAP (or frames/ in Metashape), train the splat, compress in SuperSplat to under 15 MB."
