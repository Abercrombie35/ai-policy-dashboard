# Website Tour video

The narrated tour under the maps on the Map page (`public/media/website-tour.*`) is
recorded from the live site, not edited by hand. `build.sh` regenerates it, and the same tour
recorded in the site's phone layout: `public/media/website-tour-portrait.*` (720x1280), which the
page plays on phones (desktops, laptops and tablets get the landscape tour), and a full-size master for publicity
(`website-tour-portrait.mp4` and `.vtt`, 1080x1920, in this folder and not committed).

The tour goes page by page and says what each page's data shows (the findings of the paper):
the home page, the map and a state, a race page, Party comparison (salience and substance),
Policy analysis (deviation from the party line, words versus actions, campaigns and bills),
Scenarios (the four-step regulatory outlook), Legislation, People, the other pages and the Ask chat box.

- `narration.json`: the spoken lines, one per scene (`s0` title card … `s18` end card).
  Numbers in it must match the live site; check them when the data changes.
- `tts.py`: voices each line with Google Cloud Text-to-Speech. The default voice is
  `en-US-Chirp3-HD-Aoede`. Needs `GOOGLE_TTS_API_KEY`, a key restricted to that API.
- `record.cjs`: drives https://hrishikayshap.com/aipolicy/ in Chromium at 30 fps, with a
  drawn cursor (a touch dot in the phone layout), highlight rings and the cue cards; real clicks
  open each page and the Ask chat box. `ORIENT=landscape` (1600x900 at 1.6x) or `ORIENT=portrait`
  (432x768 phone layout at 2.5x). Each scene lasts at least as long as its line, so one pass is enough.
  Frames go straight to ffmpeg (`raw_<orient>.mp4`); scene timings go to `markers_<orient>.json`.
  `DRY=1` takes one screenshot per scene into `dry_<orient>/` instead, to check a change quickly.
- `post.py`: landscape: scales to 1920x1080 and zooms in on the chat box; portrait: re-encodes.
- `mix.py`: places each line 0.2 s after its scene starts and normalises loudness.
- `vtt.py`: writes captions of the narration with the same timings.

To change a line, edit `narration.json` and run `build.sh`.
