# Lays a folder of pictures out on contact sheets: python3 tools/sheet.py folder out.png columns width
import sys, glob
from PIL import Image
files = sorted(glob.glob(sys.argv[1] + '/*.png')); cols = int(sys.argv[3]); w = int(sys.argv[4])
if len(sys.argv) > 5: a, b = map(int, sys.argv[5].split('-')); files = files[a:b]
ims = [Image.open(f).convert('RGB') for f in files]; h = round(w * ims[0].height / ims[0].width); rows = -(-len(ims) // cols)
out = Image.new('RGB', (cols * w, rows * h))
for i, im in enumerate(ims): out.paste(im.resize((w, h), Image.LANCZOS), (i % cols * w, i // cols * h))
out.save(sys.argv[2]); print(out.size, [f.split('/')[-1] for f in files])
