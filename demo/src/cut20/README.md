# Intellible demo v3, 20 s cut

Re-renders the v3 scenes (`../scenes.html`, `../scenes.css`, `../animate.js`, `../fonts`) with a per-beat time remap. No new design.

```
python3 render20.py --only words      # faster-whisper word times for the VO clips -> vo/words.json
python3 render20.py                   # frames, audio, clean mp4, srt/ass, captioned mp4, contact sheet
python3 render20.py --only vertical   # 1080x1920 clean and captioned (needs frames + audio from the run above)
```

- Beats (output s): funnel 0-4.5 (scene 1), witnesses and Confirmed 4.5-8.1 (scene 5), signal feed 8.1-11.7 (scene 6),
  piles 11.7-15.7 (scene 7), end card 15.7-20.5 (scene 12). 0.25 s crossfades. Remaps are `MAPS` in `render20.py`.
- `vo/`: en-GB-RyanNeural clips, one per beat (`edge-tts --voice en-GB-RyanNeural`), exact text in `lines.json`.
  Each clip starts 0.05 s after its beat starts. Mix is loudness-normalised to -16 LUFS (two-pass loudnorm).
- Captions: single-line cues, exact VO text, same style as `demo-v3-captioned.ass` (Inter Tight 44, solid #2C2B2C box).
- `vertical_layout.py`: panel crops stacked for the vertical version (no bars).
- Outputs go to `/workspace/demo-plan/video/` (`demo-v3-20s*.mp4|srt|ass`, `demo-v3-20s-contact.png`). Work files in `/tmp/intellible-cut20`.
