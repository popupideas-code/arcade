"""Makes the Moon globe for the story intro: img/moon-globe.webp (color) and img/moon-height.webp (relief).
Usage: python3 1_globe.py color.jpg height.jpg ../../soft-landing/img   (sources: SOURCES.md)"""
import sys
import numpy as np
from PIL import Image, ImageFilter
color, height, out = sys.argv[1:4]
c = Image.open(color).convert('RGB').resize((3072, 1536), Image.LANCZOS)
a = np.asarray(c).astype(np.float32) / 255
g = a.mean(2, keepdims=True)
a = g + (a - g) * .7                                  # the source is a little warm for this game's light
a = np.clip((a - .06) * 1.25, 0, 1)
Image.fromarray((a * 255).astype(np.uint8)).save(out + '/moon-globe.webp', quality=72, method=6)
h = Image.open(height).convert('L').resize((2048, 1024), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7))
h.save(out + '/moon-height.webp', quality=80, method=6)
