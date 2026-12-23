"""Dev-only: frames → public/robot/*.avif|webp (needs Pillow 11.3+).
   python encode.py splash | dark | light   (independent: run them in parallel)"""
import glob, os, sys
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, "..", "..", "public", "robot")
os.makedirs(out, exist_ok=True)
what = sys.argv[1]
if what == "splash":
    F = [Image.open(p).convert("RGBA").resize((680, 440), Image.LANCZOS) for p in sorted(glob.glob(os.path.join(here, "frames", "splash-*.png")))]
    F[0].save(os.path.join(out, "greet.avif"), save_all=True, append_images=F[1:], duration=40, loop=0, quality=44, speed=6)
else:
    im = Image.open(os.path.join(here, "frames", f"hero-{what}.png")).convert("RGBA")
    for tag, w in (("", 1200), ("-sm", 720)):
        r = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
        r.save(os.path.join(out, f"hero-{what}{tag}.avif"), quality=58, speed=6)
        r.save(os.path.join(out, f"hero-{what}{tag}.webp"), quality=76, method=4)
for f in sorted(os.listdir(out)): print(f, os.path.getsize(os.path.join(out, f)) // 1024, "KB")
