# Website Tour video

The narrated tour under the maps on the Map page (`public/media/website-tour.*`) is
recorded from the live site, not edited by hand. `build.sh` regenerates all three files.

- `narration.json`: the spoken lines, one per scene (`s0` title card … `s11` end card).
- `tts.py`: voices each line with Google Cloud Text-to-Speech. The default voice is
  `en-US-Chirp3-HD-Aoede`. Needs `GOOGLE_TTS_API_KEY`, a key restricted to that API.
- `plan.py`: lengthens each scene just enough for its line (`pads.json`), using the scene
  timings of an unpadded recording in `markers.pass1.json`.
- `record.cjs`: drives https://hrishikayshap.com/aipolicy/ in Chromium at 30 fps, with a
  drawn cursor, highlight rings and the cue cards; real clicks open each page and the Ask
  chat box.
- `post.py`: scales the frames to 1920x1080 and zooms in on the chat box.
- `mix.py`: places each line 0.2 s after its scene starts and normalises loudness.
- `vtt.py`: writes captions of the narration with the same timings.

To change a line, edit `narration.json` and run `build.sh`. If the site's pages change
enough to alter the scene timings, measure them again first: delete `pads.json`, run
`node record.cjs`, then `cp markers.json markers.pass1.json`.
