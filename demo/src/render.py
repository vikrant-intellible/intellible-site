#!/usr/bin/env python3
"""Render Intellible demo v3: frames (Playwright, deterministic time stepping) -> mp4 with VO, SRT, contact sheet.

Usage: python3 render.py [--workers 3] [--only frames,audio,encode,srt,sheet] [--out DIR]
"""
import argparse, json, math, os, re, shutil, subprocess, sys
from multiprocessing import Process
from pathlib import Path

SRC = Path(__file__).resolve().parent
TIMING = json.loads((SRC / "timing.json").read_text())
FPS, W, H = TIMING["fps"], TIMING["width"], TIMING["height"]
TOTAL = TIMING["total"]
NFRAMES = math.ceil(TOTAL * FPS - 1e-6)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")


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


def worker(k, n, frames_dir):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b, pg = open_page(p)
        for f in range(k, NFRAMES, n):
            out = frames_dir / f"f{f:05d}.png"
            if out.exists():
                continue
            pg.evaluate("T => window.setTime(T)", f / FPS)
            pg.screenshot(path=str(out), type="png")
        b.close()


def render_frames(frames_dir, workers):
    frames_dir.mkdir(parents=True, exist_ok=True)
    ps = [Process(target=worker, args=(k, workers, frames_dir)) for k in range(workers)]
    [p.start() for p in ps]
    [p.join() for p in ps]
    missing = [f for f in range(NFRAMES) if not (frames_dir / f"f{f:05d}.png").exists()]
    if missing:
        sys.exit(f"missing {len(missing)} frames, first {missing[:5]}")


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[-3000:])
    return r


def build_audio(work):
    """Each VO clip at scene start + vo_offset, mixed, two-pass loudnorm to -16 LUFS, padded to video length."""
    dur = NFRAMES / FPS
    ins, chains = [], []
    for k, s in enumerate(TIMING["scenes"]):
        ins += ["-i", str(SRC / s["vo_file"])]
        d = int(round((s["start"] + s["vo_offset"]) * 1000))
        chains.append(f"[{k}:a]aresample=48000,aformat=channel_layouts=mono,adelay={d}:all=1[a{k}]")
    n = len(TIMING["scenes"])
    mix = ";".join(chains) + ";" + "".join(f"[a{k}]" for k in range(n)) + \
        f"amix=inputs={n}:normalize=0:dropout_transition=0,apad,atrim=0:{dur:.3f}[m]"
    raw = work / "vo_mix.wav"
    run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", mix, "-map", "[m]", "-ar", "48000", str(raw)])
    ln = "loudnorm=I=-16:TP=-1.5:LRA=11"
    r = run(["ffmpeg", "-v", "info", "-i", str(raw), "-af", ln + ":print_format=json", "-f", "null", "-"])
    m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr).group(0))
    second = (f"{ln}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
              f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    out = work / "vo_norm.wav"
    run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", second + f",aresample=48000,apad=whole_dur={dur:.4f},atrim=0:{dur:.4f}",
         "-ar", "48000", "-ac", "2", str(out)])
    return out


def encode(frames_dir, audio, out_mp4):
    run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", str(frames_dir / "f%05d.png"), "-i", str(audio),
         "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-tune", "stillimage",
         "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-movflags", "+faststart", str(out_mp4)])


def ts(x):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def wrap2(text, width=44):
    words, lines, cur = text.split(), [], ""
    for w in words:
        if cur and len(cur) + 1 + len(w) > width:
            lines.append(cur); cur = w
        else:
            cur = (cur + " " + w).strip()
    lines.append(cur)
    if len(lines) > 2:  # rebalance into two lines
        half = len(text) / 2
        best = min((abs(len(" ".join(words[:i])) - half), i) for i in range(1, len(words)))[1]
        lines = [" ".join(words[:best]), " ".join(words[best:])]
    return "\n".join(lines)


def write_srt(out_srt):
    """Exact VO lines, split into sentences (long ones at a comma), timed from word timestamps of each clip."""
    words = json.loads((SRC / "vo" / "words.json").read_text())
    lines = json.loads((SRC / "vo" / "lines.json").read_text())
    cues = []
    for s in TIMING["scenes"]:
        n = str(s["scene"])
        ww = []
        for a, b, w in words[n]:
            if w.startswith("-") and ww:
                ww[-1] = (ww[-1][0], b, ww[-1][2] + w)
            else:
                ww.append((a, b, w))
        sents = re.split(r"(?<=[.?!])\s+", lines[n].strip())
        parts = []
        for x in sents:
            if len(x) > 84 and "," in x:
                cs = [m.end() for m in re.finditer(r",\s", x)]
                c = min(cs, key=lambda c: abs(c - len(x) / 2))
                parts += [x[:c].strip(), x[c:].strip()]
            else:
                parts.append(x)
        counts = [len(p.split()) for p in parts]
        assert sum(counts) == len(ww), (n, sum(counts), len(ww))
        i, off = 0, s["start"] + s["vo_offset"]
        for p, c in zip(parts, counts):
            a, b = ww[i][0], ww[i + c - 1][1]
            cues.append([off + a, off + b + 0.25, p])
            i += c
    for k in range(len(cues) - 1):  # no overlaps, small gap
        cues[k][1] = min(cues[k][1], cues[k + 1][0] - 0.04)
    out_srt.write_text("".join(f"{k + 1}\n{ts(a)} --> {ts(b)}\n{wrap2(t)}\n\n" for k, (a, b, t) in enumerate(cues)),
                       encoding="utf-8")


def key_time(s):
    return s["end"] - 0.4


def contact_sheet(mp4, out_png, work):
    from PIL import Image, ImageDraw, ImageFont
    tw, th, lab, cols = 320, 180, 30, 4
    sheet = Image.new("RGB", (tw * cols, (th + lab) * 3), "#F8F7F4")
    d = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
    except OSError:
        font = ImageFont.load_default()
    for k, s in enumerate(TIMING["scenes"]):
        t = key_time(s)
        f = work / f"key{k + 1:02d}.png"
        run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(mp4), "-frames:v", "1", str(f)])
        im = Image.open(f).convert("RGB").resize((tw, th), Image.LANCZOS)
        x, y = (k % cols) * tw, (k // cols) * (th + lab)
        sheet.paste(im, (x, y))
        d.text((x + 8, y + th + 6), f"Scene {k + 1}   {int(t // 60)}:{t % 60:05.2f}", fill="#141414", font=font)
    sheet.save(out_png)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--only", default="frames,audio,encode,srt,sheet")
    ap.add_argument("--out", default=str(SRC.parent))
    ap.add_argument("--work", default="/tmp/intellible-demo-v3-render")
    a = ap.parse_args()
    out, work = Path(a.out), Path(a.work)
    work.mkdir(parents=True, exist_ok=True)
    frames = work / "frames"
    steps = a.only.split(",")
    mp4, srt, png = out / "demo-v3.mp4", out / "demo-v3.srt", out / "contact-sheet-demo-v3.png"
    if "frames" in steps:
        render_frames(frames, a.workers); print("frames", NFRAMES)
    if "audio" in steps or "encode" in steps:
        audio = build_audio(work); print("audio", audio)
    if "encode" in steps:
        encode(frames, audio, mp4); print("video", mp4)
    if "srt" in steps:
        write_srt(srt); print("srt", srt)
    if "sheet" in steps:
        contact_sheet(mp4, png, work); print("sheet", png)


if __name__ == "__main__":
    main()
