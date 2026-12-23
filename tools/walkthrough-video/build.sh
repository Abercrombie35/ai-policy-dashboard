#!/bin/bash
# Builds the narrated Website Tour shown under the maps on the Map page:
#   public/media/website-tour.mp4 (landscape, 1920x1080), website-tour.vtt (captions) and website-tour-poster.jpg,
#   public/media/website-tour-portrait.* (the phone layout, upright, 720x1280), which the page plays on phones,
# plus the full-size phone master for publicity: website-tour-portrait.mp4 and .vtt (1080x1920) in this folder.
# Needs Playwright with Chromium, ffmpeg, Python 3 with Pillow, network access to the live
# site, and a Google Cloud API key for Text-to-Speech in GOOGLE_TTS_API_KEY.
# Usage: tools/walkthrough-video/build.sh [GOOGLE_VOICE]   (default en-US-Chirp3-HD-Aoede)
set -euo pipefail
cd "$(dirname "$0")"
VOICE="${1:-en-US-Chirp3-HD-Aoede}"
OUT=../../public/media
mkdir -p "$OUT"
python3 tts.py "$VOICE"                 # narration.json -> audio/*.wav + durations.json
for O in landscape portrait; do
  ORIENT=$O node record.cjs             # live site, frame by frame -> raw_$O.mp4 + markers_$O.json
  python3 post.py $O                    # -> tour_silent_$O.mp4 (landscape: 1920x1080, zoomed on the chat box)
done
python3 mix.py tour_silent_landscape.mp4 "$OUT/website-tour.mp4" markers_landscape.json
python3 vtt.py markers_landscape.json > "$OUT/website-tour.vtt"
python3 mix.py tour_silent_portrait.mp4 website-tour-portrait.mp4 markers_portrait.json
python3 vtt.py markers_portrait.json > website-tour-portrait.vtt
# The site's phone copy: 720x1280 keeps the phone layout's text sharp at a little over half the size.
ffmpeg -y -loglevel error -i website-tour-portrait.mp4 -vf scale=720:1280:flags=lanczos -c:v libx264 -preset slow -crf 23 \
  -pix_fmt yuv420p -profile:v high -c:a copy -movflags +faststart "$OUT/website-tour-portrait.mp4"
cp website-tour-portrait.vtt "$OUT/website-tour-portrait.vtt"
ffmpeg -y -loglevel error -ss 1 -i "$OUT/website-tour.mp4" -frames:v 1 -vf scale=1280:720 -q:v 3 "$OUT/website-tour-poster.jpg"
ffmpeg -y -loglevel error -ss 1 -i "$OUT/website-tour-portrait.mp4" -frames:v 1 -q:v 3 "$OUT/website-tour-portrait-poster.jpg"
ls -l "$OUT" website-tour-portrait.*
