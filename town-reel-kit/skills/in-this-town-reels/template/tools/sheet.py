"""Contact sheet of stills: python tools/sheet.py <id> [cols] [tile_w]"""
import sys, glob, os
from PIL import Image, ImageDraw
vid = sys.argv[1]; cols = int(sys.argv[2]) if len(sys.argv) > 2 else 6; tw = int(sys.argv[3]) if len(sys.argv) > 3 else 270
files = sorted(glob.glob(f"out/{vid}/stills/*.jpg"))
th = tw * 16 // 9
sheet = Image.new("RGB", (cols * tw, ((len(files) + cols - 1) // cols) * th), "black")
for i, f in enumerate(files):
    im = Image.open(f).resize((tw, th)); d = ImageDraw.Draw(im)
    n = int(os.path.basename(f)[:-4]); d.rectangle([0, 0, 92, 14], fill="black"); d.text((3, 2), f"{n} {n/30:.2f}s", fill="white")
    sheet.paste(im, ((i % cols) * tw, (i // cols) * th))
sheet.save(f"out/{vid}/sheet.jpg", quality=86)
print(f"out/{vid}/sheet.jpg", sheet.size, len(files))
