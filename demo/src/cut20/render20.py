#!/usr/bin/env python3
"""Intellible demo v3, 20 s cut. Re-renders the v3 scenes (../scenes.html + ../animate.js) with a time remap per beat,
crossfades beats (0.25 s), mixes the per-beat VO, writes SRT/ASS, clean and captioned mp4, contact sheet.

Usage: python3 render20.py [--only words,frames,audio,encode,subs,burn,sheet,vertical] [--workers 3]
"""
import argparse, json, math, os, re, subprocess, sys
from multiprocessing import Process
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE.parent
OUT = SRC.parent  # /workspace/demo-plan/video
WORK = Path("/tmp/intellible-cut20")
TIMING = json.loads((SRC / "timing.json").read_text())
FPS, W, H = 30, 1920, 1080
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
XF = 0.25  # crossfade between beats

# Output beat boundaries (s). VO clip k starts at boundary + VO_LEAD (each clip has ~0.24 s of lead silence).
B = [0.0, 4.5, 8.1, 11.7, 15.7, 20.5]
VO_LEAD = 0.05
# Per beat: piecewise-linear map from local beat time u to global v3 time T (main-cut timeline).
MAPS = [
    [(-1, 1.2), (0.0, 1.3), (4.0, 8.5), (5.0, 9.0)],              # scene 1 funnel 181 -> 13, AED 776,700
    [(-1, 38.8), (0.0, 39.0), (1.9, 43.5), (5.0, 45.4)],          # scene 5 witnesses, Confirmed
    [(-1, 52.0), (0.0, 52.4), (3.6, 61.4), (5.0, 61.6)],          # scene 6 signal feed, Tracking
    [(-1, 62.8), (0.0, 63.0), (1.5, 64.6), (5.0, 70.0)],          # scene 7 ranked piles with owners
    [(-1, 113.9), (0.0, 114.0), (1.0, 114.6), (2.0, 115.4), (5.0, 118.1)],  # scene 12 end card
]
NF = round(B[-1] * FPS)
DUR = NF / FPS


def remap(k, u):
    m = MAPS[k]
    u = min(max(u, m[0][0]), m[-1][0])
    for (u0, t0), (u1, t1) in zip(m, m[1:]):
        if u0 <= u <= u1:
            return t0 + (t1 - t0) * (u - u0) / (u1 - u0)
    return m[-1][1]


def frame_plan(f):
    """[(beat, sourceT, weight)] for output frame f."""
    t = f / FPS
    k = max(i for i in range(5) if B[i] <= t) if t < B[5] else 4
    out = [(k, remap(k, t - B[k]), 1.0)]
    for j in range(1, 5):  # crossfade window centred on each boundary
        a, b = B[j] - XF / 2, B[j] + XF / 2
        if a <= t < b:
            w = (t - a) / XF
            w = w * w * (3 - 2 * w)
            return [(j - 1, remap(j - 1, t - B[j - 1]), 1 - w), (j, remap(j, t - B[j]), w)]
    return out


def src_name(T):
    return f"T{int(round(T * 1000)):07d}.png"


def open_page(p):
    b = p.chromium.launch(executable_path=CHROME if Path(CHROME).exists() else None,
                          args=["--no-sandbox", "--font-render-hinting=none", "--hide-scrollbars"])
    pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
    pg.goto((SRC / "scenes.html").as_uri() + "?s=1")
    pg.wait_for_function("window.READY === true")
    pg.evaluate("t => { window.TIMING = t; }", TIMING)
    pg.add_script_tag(path=str(SRC / "animate.js"))
    pg.wait_for_function("window.ANIM_READY === true")
    return b, pg


def worker(k, n, Ts, d):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b, pg = open_page(p)
        for T in Ts[k::n]:
            out = d / src_name(T)
            if not out.exists():
                pg.evaluate("T => window.setTime(T)", T)
                pg.screenshot(path=str(out), type="png")
        b.close()


def render_frames(workers):
    from PIL import Image
    sd, fd = WORK / "src", WORK / "frames"
    sd.mkdir(parents=True, exist_ok=True); fd.mkdir(parents=True, exist_ok=True)
    plans = [frame_plan(f) for f in range(NF)]
    Ts = sorted({round(T, 3) for pl in plans for _, T, _ in pl})
    ps = [Process(target=worker, args=(k, workers, Ts, sd)) for k in range(workers)]
    [p.start() for p in ps]; [p.join() for p in ps]
    for f, pl in enumerate(plans):
        out = fd / f"f{f:05d}.png"
        if len(pl) == 1:
            Image.open(sd / src_name(round(pl[0][1], 3))).convert("RGB").save(out)
        else:
            a = Image.open(sd / src_name(round(pl[0][1], 3))).convert("RGB")
            b = Image.open(sd / src_name(round(pl[1][1], 3))).convert("RGB")
            Image.blend(a, b, pl[1][2]).save(out)
    print("frames", NF, "unique sources", len(Ts))


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[-3000:])
    return r


def vo_files():
    return [HERE / "vo" / f"beat{k + 1:02d}.mp3" for k in range(5)]


def build_audio():
    ins, chains = [], []
    for k, f in enumerate(vo_files()):
        ins += ["-i", str(f)]
        d = int(round((B[k] + VO_LEAD) * 1000))
        chains.append(f"[{k}:a]aresample=48000,aformat=channel_layouts=mono,adelay={d}:all=1[a{k}]")
    mix = ";".join(chains) + ";" + "".join(f"[a{k}]" for k in range(5)) + \
        f"amix=inputs=5:normalize=0:dropout_transition=0,apad,atrim=0:{DUR:.3f}[m]"
    raw = WORK / "vo_mix.wav"
    run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", mix, "-map", "[m]", "-ar", "48000", str(raw)])
    ln = "loudnorm=I=-16:TP=-1.5:LRA=11"
    r = run(["ffmpeg", "-v", "info", "-i", str(raw), "-af", ln + ":print_format=json", "-f", "null", "-"])
    m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr).group(0))
    second = (f"{ln}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
              f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    out = WORK / "vo_norm.wav"
    run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af",
         second + f",aresample=48000,apad=whole_dur={DUR:.4f},atrim=0:{DUR:.4f}", "-ar", "48000", "-ac", "2", str(out)])
    return out


def encode(frames_glob, audio, out_mp4, extra_vf=None):
    vf = ["-vf", extra_vf] if extra_vf else []
    run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", frames_glob, "-i", str(audio),
         "-map", "0:v", "-map", "1:a", *vf, "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-tune", "stillimage",
         "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-movflags", "+faststart", str(out_mp4)])


def burn(src_mp4, ass, out_mp4):
    fontsdir = "/usr/share/fonts/truetype/sand-box/google/Inter Tight"
    run(["ffmpeg", "-y", "-v", "error", "-i", str(src_mp4), "-vf", f"ass={ass}:fontsdir='{fontsdir}'",
         "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-tune", "stillimage", "-pix_fmt", "yuv420p",
         "-c:a", "copy", "-movflags", "+faststart", str(out_mp4)])


# ---------- words and captions ----------
def load16k(f):
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0


def words():
    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    res = {}
    for k, f in enumerate(vo_files()):
        segs, _ = model.transcribe(load16k(f), word_timestamps=True, language="en", beam_size=5)
        res[str(k + 1)] = [(round(w.start, 3), round(w.end, 3), w.word.strip()) for s in segs for w in s.words]
    (HERE / "vo" / "words.json").write_text(json.dumps(res, indent=1))
    print(json.dumps(res))


# Single-line cues (<= 42 chars), exact VO text. Each entry: (beat, first word index, text).
CUES = [
    (1, 0, "Intellible tells you which lost deals"),
    (1, 6, "to call this week, and why."),
    (2, 0, "Why they left, in their own words."),
    (3, 0, "What has changed since."),
    (4, 0, "Every account lands in one pile,"),
    (4, 6, "with an owner."),
    (5, 0, "Intellible."),
    (5, 1, "Win back what left."),
]


def cue_times():
    ww = json.loads((HERE / "vo" / "words.json").read_text())
    lines = json.loads((HERE / "vo" / "lines.json").read_text())
    # sanity: cue text concatenates to the exact VO line
    for b in range(1, 6):
        assert " ".join(t for bb, _, t in CUES if bb == b) == lines[str(b)], b
    out = []
    for i, (b, w0, text) in enumerate(CUES):
        n = len(text.split())
        w = ww[str(b)]
        off = B[b - 1] + VO_LEAD
        a, e = off + max(w[w0][0], 0.22), off + w[w0 + n - 1][1]
        out.append([a - 0.05, e + 0.3, text])
    for k in range(len(out) - 1):
        out[k][1] = min(out[k][1], out[k + 1][0] - 0.04)
    out[-1][1] = min(out[-1][1] + 0.6, DUR - 0.3)
    return out


def ts(x, sep=","):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d}{sep}{ms % 1000:03d}"


def ass_ts(x):
    cs = int(round(x * 100))
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


ASS_HEAD = """[Script Info]
; Intellible demo v3, 20 s cut. Burned-in captions, same style as demo-v3-captioned.ass. Source: demo-v3-20s.srt.
ScriptType: v4.00+
PlayResX: {w}
PlayResY: {h}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
; Ink box #2C2B2C (solid), text #F6F6F1. BorderStyle 3 = opaque box; Outline = padding.
Style: Cap,Inter Tight,{fs},&H00F1F6F6,&H00F1F6F6,&H002C2B2C,&H002C2B2C,0,0,0,0,100,100,0,0,3,11,0,2,{ml},{ml},{mv},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""


def subs():
    cues = cue_times()
    (OUT / "demo-v3-20s.srt").write_text(
        "".join(f"{k + 1}\n{ts(a)} --> {ts(b)}\n{t}\n\n" for k, (a, b, t) in enumerate(cues)), encoding="utf-8")
    ev = "".join(f"Dialogue: 0,{ass_ts(a)},{ass_ts(b)},Cap,,0,0,0,,{t}\n" for a, b, t in cues)
    (OUT / "demo-v3-20s.ass").write_text(ASS_HEAD.format(w=1920, h=1080, fs=44, ml=200, mv=40) + ev, encoding="utf-8")
    # vertical: same text and timing; caption sits in the lower third, clear of the reframed UI
    (WORK / "vertical.ass").write_text(ASS_HEAD.format(w=1080, h=1920, fs=44, ml=60, mv=110) + ev, encoding="utf-8")
    print(json.dumps(cues, indent=0))


# ---------- QA sheet ----------
KEY = [3.9, 7.6, 11.2, 15.2, 19.9]          # settled frame per beat for the contact sheet
MID = None  # mid-caption frames are computed from cues in qa


def contact_sheet(mp4, png):
    from PIL import Image, ImageDraw, ImageFont
    tw, th, lab = 256, 144, 26
    sheet = Image.new("RGB", (tw * 5, th + lab), "#F8F7F4")
    d = ImageDraw.Draw(sheet)
    font = ImageFont.truetype("/usr/share/fonts/truetype/sand-box/google/Inter Tight/InterTight-VariableFont_wght.ttf", 14)
    for k, t in enumerate(KEY):
        f = WORK / f"key{k + 1}.png"
        run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(mp4), "-frames:v", "1", str(f)])
        sheet.paste(Image.open(f).convert("RGB").resize((tw, th), Image.LANCZOS), (k * tw, 0))
        d.text((k * tw + 8, th + 5), f"Beat {k + 1}   0:{t:05.2f}", fill="#141414", font=font)
    sheet.save(png)


# ---------- vertical reframe ----------
# Each beat's scene is split into its panels (vertical_layout.VCROPS), stacked on the scene background (no bars).
# Crossfades blend the two reframed beats, so the layout never jumps mid-fade.
def vlayout(k, im):
    from PIL import Image
    canvas = Image.new("RGB", (1080, 1920), im.getpixel((8, 1070)))
    lay = VCROPS[k]
    y = lay["y0"]
    for r in lay["rects"]:
        if isinstance(r, dict):  # joined column ranges, optionally from a fixed (settled) source frame
            src = Image.open(WORK / "src" / src_name(r["T"])).convert("RGB") if "T" in r else im
            (y0, y1), s = r["y"], r["s"]
            parts = [src.crop((a, y0, b, y1)) for a, b in r["segs"]]
            c = Image.new("RGB", (sum(p.width for p in parts), y1 - y0))
            xx = 0
            for p in parts:
                c.paste(p, (xx, 0)); xx += p.width
            c = c.resize((round(c.width * s), round(c.height * s)), Image.LANCZOS)
        else:
            x0, y0, x1, y1, s = r
            c = im.crop((x0, y0, x1, y1)).resize((round((x1 - x0) * s), round((y1 - y0) * s)), Image.LANCZOS)
        canvas.paste(c, ((1080 - c.width) // 2, y))
        y += c.height + lay["gap"]
    return canvas


def vertical(out_clean, out_cap, frames=None):
    from PIL import Image
    vd = WORK / "vframes"; vd.mkdir(exist_ok=True)
    sd = WORK / "src"
    for f in (frames if frames is not None else range(NF)):
        ims = [vlayout(k, Image.open(sd / src_name(round(T, 3))).convert("RGB")) for k, T, _ in frame_plan(f)]
        im = ims[0] if len(ims) == 1 else Image.blend(ims[0], ims[1], frame_plan(f)[1][2])
        im.save(vd / f"f{f:05d}.png")
    if frames is None:
        encode(str(vd / "f%05d.png"), WORK / "vo_norm.wav", out_clean)
        burn(out_clean, WORK / "vertical.ass", out_cap)


VCROPS = {}  # filled in vertical_layout.py (imported below if present)
try:
    sys.path.insert(0, str(HERE))
    from vertical_layout import VCROPS  # noqa
except ImportError:
    pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="frames,audio,encode,subs,burn,sheet")
    ap.add_argument("--workers", type=int, default=3)
    a = ap.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    st = a.only.split(",")
    clean, cap = OUT / "demo-v3-20s.mp4", OUT / "demo-v3-20s-captioned.mp4"
    if "words" in st: words()
    if "frames" in st: render_frames(a.workers)
    if "audio" in st or "encode" in st: audio = build_audio()
    if "encode" in st: encode(str(WORK / "frames" / "f%05d.png"), audio, clean); print("video", clean)
    if "subs" in st: subs()
    if "burn" in st: burn(clean, OUT / "demo-v3-20s.ass", cap); print("captioned", cap)
    if "sheet" in st: contact_sheet(clean, OUT / "demo-v3-20s-contact.png"); print("sheet")
    if "vertical" in st:
        build_audio() if not (WORK / "vo_norm.wav").exists() else None
        vertical(OUT / "demo-v3-20s-vertical.mp4", OUT / "demo-v3-20s-vertical-captioned.mp4")
        print("vertical")


if __name__ == "__main__":
    main()
