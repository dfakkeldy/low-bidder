# A contact sheet of chosen pictures: python3 tools/pick.py out.png columns width file file ...
import sys
from PIL import Image
out, cols, w, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in files]; ims = [i.resize((w, round(w * i.height / i.width)), Image.LANCZOS) for i in ims]; h = max(i.height for i in ims)
sheet = Image.new('RGB', (cols * w, -(-len(ims) // cols) * h))
for n, i in enumerate(ims): sheet.paste(i, (n % cols * w, n // cols * h))
sheet.save(out)
