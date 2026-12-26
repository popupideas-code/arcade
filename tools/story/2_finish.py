"""Turns the pictures from pictures.js into soft-landing/img/st-*.webp. Usage: python3 2_finish.py <folder with png> ../../soft-landing/img"""
import sys
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]
CROP = {'earth': (0, 0, .9, .9), 'crew': (.05, 0, .95, .9), 'station': (0, .05, .92, .97)}   # keeps the subject in the middle of a tall phone screen
for n in 'rover rille ridge station crew bennu mars storm europa titan earth tower'.split():
    im = Image.open(f'{src}/{n}.png').convert('RGB'); w, h = im.size
    a, b, c, d = CROP.get(n, (0, 0, 1, 1)); im = im.crop((int(a * w), int(b * h), int(c * w), int(d * h))).resize((1000, 1000), Image.LANCZOS)
    if n == 'ridge':                                     # a little more light on the ground, as if the exposure were set for it
        x = np.asarray(im).astype(np.float32) / 255; im = Image.fromarray((np.clip(x * 1.3, 0, 1) ** .88 * 255).astype(np.uint8))
    if n == 'storm':                                     # dust in the air: the same picture seen through a brown haze
        rng = np.random.default_rng(4); z = np.zeros((1000, 1000), np.float32)
        for k, s in ((1, 6), (.6, 14), (.35, 34)):
            z += k * np.asarray(Image.fromarray(rng.random((s, max(3, s // 3))).astype(np.float32)).resize((1000, 1000), Image.BICUBIC))
        z = (z - z.min()) / (z.max() - z.min()); t = (.45 + .42 * z)[..., None]
        x = np.asarray(im.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32); im = Image.fromarray((x * (1 - t) * .8 + np.array([150, 84, 44]) * t).astype(np.uint8))
    im.save(f'{out}/st-{n}.webp', quality=78, method=6)
