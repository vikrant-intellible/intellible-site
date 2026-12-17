#!/usr/bin/env python3
"""Render one still per scene from scenes.html to stills/sceneNN.png, plus the 4x3 contact sheet."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

SRC = Path(__file__).resolve().parent
STILLS = SRC / "stills"
SHEET = SRC.parent / "stills-sheet-v3.png"
STILLS.mkdir(exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--font-render-hinting=none", "--hide-scrollbars"])
    pg = b.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
    for i in range(1, 13):
        pg.goto((SRC / "scenes.html").as_uri() + f"?s={i}")
        pg.wait_for_function("window.READY === true")
        over = pg.evaluate("""() => { const s=document.querySelector('.scene.on'); const out=[];
          s.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect(); if(r.width&&(r.right>1921||r.bottom>1081)) out.push(e.className+':'+Math.round(r.right)+'x'+Math.round(r.bottom));
          if(e.scrollWidth>e.clientWidth+1 && getComputedStyle(e).overflow!=='visible') out.push('clip '+e.className)}); return out.slice(0,5); }""")
        if over:
            print(f"scene {i} overflow:", over)
        pg.screenshot(path=str(STILLS / f"scene{i:02d}.png"))
    b.close()

tw, th, cols = 320, 180, 4
sheet = Image.new("RGB", (tw * cols, th * 3), "#F8F7F4")
for i in range(12):
    im = Image.open(STILLS / f"scene{i + 1:02d}.png").convert("RGB").resize((tw, th), Image.LANCZOS)
    sheet.paste(im, ((i % cols) * tw, (i // cols) * th))
sheet.save(SHEET)
print("ok", SHEET)
