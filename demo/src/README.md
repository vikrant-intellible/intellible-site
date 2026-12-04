# Intellible demo video v3: source

Re-render everything (frames, audio, mp4, srt, contact sheet) into the parent folder:

```
python3 render.py --workers 3
```

Needs Python 3 with `playwright` (Chromium or Google Chrome; set `CHROME=/path/to/chrome` if not at `/usr/bin/google-chrome`) and `Pillow`, plus `ffmpeg`.

## What does what
- `scenes.html` + `scenes.css` + `fonts/`: the 12 scene designs (approved stills).
- `animate.js`: deterministic animation layer. `window.setTime(T)` sets every element's pose for global time T. There is no real-time animation, so each frame depends only on T.
- `timing.json`: scene starts and ends (total 118.312 s, 30 fps). Each VO clip starts `vo_offset` (0.25 s) into its scene. At each scene join the old scene fades out and the new one fades in over 0.3 s, so their text never overlaps.
- `vo/`: VO clips (en-GB-RyanNeural), `lines.json` (exact VO text), `words.json` (word timestamps used to time the captions).
- `render.py`: renders frames with Playwright (`setTime(frame / 30)` then a screenshot), mixes VO at the timing.json offsets, normalises it to -16 LUFS in two loudnorm passes, encodes H.264 yuv420p 1080p30 with AAC 192k and +faststart, writes the SRT and the 4x3 contact sheet.
- `render_stills.py`: renders one still per scene from the static designs.

Run only some steps with `--only frames,audio,encode,srt,sheet`. Frames are cached in `/tmp/intellible-demo-v3-render/frames`. Delete that folder after changing the scenes.
