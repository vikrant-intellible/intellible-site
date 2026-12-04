# Renders thumbnails + 320px proofs. Usage: python3 render.py
import pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
here=pathlib.Path(__file__).resolve().parent; out=here.parent
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,(w,h) in {'thumb-1280x720':(1280,720),'thumb-1080x1080':(1080,1080)}.items():
        pg=b.new_page(viewport={'width':w,'height':h})
        pg.goto((here/f'{name}.html').as_uri()); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(out/f'{name}.png'))
        im=Image.open(out/f'{name}.png').convert('RGB')
        im.resize((320,round(320*h/w)),Image.LANCZOS).save(out/f'{name}-at-320.png')
    b.close()
