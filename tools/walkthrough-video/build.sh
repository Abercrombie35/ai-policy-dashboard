#!/bin/bash
# Builds the narrated Website Tour shown under the maps on the Map page:
#   public/media/website-tour.mp4, website-tour.vtt (captions) and website-tour-poster.jpg.
# Needs Playwright with Chromium, ffmpeg, Python 3 with Pillow, network access to the live
# site, and a Google Cloud API key for Text-to-Speech in GOOGLE_TTS_API_KEY.
# Usage: tools/walkthrough-video/build.sh [GOOGLE_VOICE]   (default en-US-Chirp3-HD-Aoede)
set -euo pipefail
cd "$(dirname "$0")"
VOICE="${1:-en-US-Chirp3-HD-Aoede}"
OUT=../../public/media
mkdir -p "$OUT"
python3 tts.py "$VOICE"              # narration.json -> audio/*.wav + durations
cp markers.pass1.json markers.json   # scene timings of an unpadded recording
python3 plan.py                      # -> pads.json: extra seconds per scene so each line fits
node record.cjs                      # live site, frame by frame -> frames/ + markers.json
python3 post.py                      # 1920x1080 with the zoom on the chat box -> frames_out/
ffmpeg -y -loglevel error -framerate 30 -i frames_out/f%05d.jpg -c:v libx264 -preset slow -crf 23 \
  -pix_fmt yuv420p -movflags +faststart tour_silent.mp4
python3 mix.py tour_silent.mp4 "$OUT/website-tour.mp4"
python3 vtt.py > "$OUT/website-tour.vtt"
python3 -c "from PIL import Image; Image.open('frames_out/f00010.jpg').resize((1280, 720), Image.LANCZOS).save('$OUT/website-tour-poster.jpg', quality=85)"
ls -l "$OUT"
