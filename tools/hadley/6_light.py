# Sunlight for each time of day. Run in order, see SOURCES.md.
# hadley-light-N.webp: red = where the Sun reaches, green = how open the sky is, blue = where bare rock shows.
# hadley-photo-N.webp: the orbiter photo relit from the 2 m heights. hadley-far-N.webp: the mountains, 60 km across.
import json, sys
import numpy as np
from scipy import ndimage as nd
from PIL import Image
OUT = '../../soft-landing/img/'
LAT = np.radians(26.0878)

def sun_at(deg):  # hour angle in degrees, 0 at noon. x east, y up, z south
    h = np.radians(deg)
    return np.array([-np.sin(h), np.cos(LAT) * np.cos(h), np.sin(LAT) * np.cos(h)])

# the first is the Sun the photo and the first version were matched to
SUNS = [np.array([.548, .743, .384]), sun_at(-57), sun_at(66), np.array([-.063, .896, .439])]   # the last is Earth, for the night trip
SUNS = [s / np.linalg.norm(s) for s in SUNS]

def save(a, name, q):
    Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).convert('RGB').save(OUT + name, quality=q, method=6)

def cast(G, base, sun, cell, reach, lift):
    """1 where the Sun is visible over the heights G, softened a little like the real Sun's edge."""
    yy, xx = np.mgrid[0:G.shape[0], 0:G.shape[1]].astype('f4')
    vis = np.zeros(G.shape, 'f4')
    for da, de in ((0, 0), (.008, .004), (-.008, .004), (.005, -.006), (-.005, -.006)):
        a = np.arctan2(sun[2], sun[0]) + da
        t = np.tan(np.arcsin(sun[1]) + de)
        ok = np.ones(G.shape, bool)
        s = cell * 1.25
        while s < reach:
            h = nd.map_coordinates(G, [yy + np.sin(a) * s / cell, xx + np.cos(a) * s / cell], order=1, mode='nearest')
            ok &= h < base + lift + s * t
            s += cell * .8 + s * .03
        vis += ok / 5
    return vis

def slope_light(H, cell, sun):
    gz, gx = np.gradient(H, cell)
    return np.clip((-gx * sun[0] + sun[1] - gz * sun[2]) / np.sqrt(1 + gx * gx + gz * gz), 0, 1)

# ---- the walkable ground ----
d = np.load('near.npz')
Q = .2
G = nd.zoom(d['P'], 2, order=1)[:2 * d['P'].shape[0] - 1, :2 * d['P'].shape[1] - 1].astype('f4')
Hh = nd.zoom(d['H'], 2, order=1)[:G.shape[0], :G.shape[1]].astype('f4')
rock = nd.zoom(d['rock'], 2, order=1)[:G.shape[0], :G.shape[1]]
yy, xx = np.mgrid[0:G.shape[0], 0:G.shape[1]].astype('f4')
ao = np.zeros(G.shape, 'f4')
for i in range(14):
    a = i / 14 * 2 * np.pi
    mx = np.zeros(G.shape, 'f4')
    for s in (.3, .6, 1., 1.6, 2.5, 4, 6.5, 10, 16):
        mx = np.maximum(mx, (nd.map_coordinates(G, [yy + np.sin(a) * s / Q, xx + np.cos(a) * s / Q], order=1, mode='nearest') - Hh) / s)
    ao += (1 - mx / np.sqrt(1 + mx * mx)) / 14
for n, sun in enumerate(SUNS):
    vis = cast(G, Hh, sun, Q, 80, .06)
    im = Image.fromarray((np.clip(np.dstack([vis, ao, rock]), 0, 1) * 255).astype('uint8')).resize((1360, 1180), Image.LANCZOS)
    im.save(f'{OUT}hadley-light-{n}.webp', quality=82, method=6)
    print('ground', n, 'sunlit', round(float(vis.mean()), 2))

# ---- the gorge around it: the photo, relit ----
SZ = 2048
h5 = np.load('h5.npy', mmap_mode='r')
Y, X = (4147 - 1024 - 3000) * 2, (2454 - 1550) * 2
ph = np.array(h5[Y:Y + 4096, X:X + 4100], 'f4')
bad = np.isnan(ph)
med = np.nanmedian(ph)
ph = np.asarray(Image.fromarray(np.where(bad, med, ph)).resize((SZ, SZ), Image.LANCZOS)) / med
sub = np.load('sub.npy', mmap_mode='r')
r0, c0 = (4147 - 1024) // 2, (2454 - 1550) // 2
T = np.array(sub[r0:r0 + 1024, c0:c0 + 1025], 'f4')
T = nd.gaussian_filter(np.where(np.isnan(T), np.nanmedian(T), T), .8)
def big(a): return np.asarray(Image.fromarray(a.astype('f4')).resize((SZ, SZ), Image.BICUBIC))
def shade(sun):
    m = slope_light(T, 2., sun)
    return big(1.25 * m / (m + .42) * (cast(T, T, sun, 2., 900, .8) * .97 + .03))
ref = shade(SUNS[0])
for n, sun in enumerate(SUNS):
    if n == 0: a = ph
    else:  # keep the photo's fine grain, but swap its broad light and shadow for this Sun's
        fine = ph / np.maximum(nd.gaussian_filter(ph, 5), .05)
        broad = nd.gaussian_filter(ph, 5) / np.maximum(nd.gaussian_filter(ref, 5), .15)
        a = np.clip(fine, .35, 2.2) ** .75 * np.clip(broad, .6, 1.5) ** .5 * shade(sun) / np.median(ref)
    save(np.clip(a * .42, 0, 1) ** (1 / 1.5), f'hadley-photo-{n}.webp', 72)

# ---- the mountains ----
j = json.load(open('zero.json'))
F, FD = np.load('far_flat.npy'), 60000 / 1279
for n, sun in enumerate(SUNS):
    m = slope_light(F, FD, sun) * cast(F, F, sun, FD, 14000, 14)
    f = (np.arange(F.shape[0]) - (F.shape[0] - 1) / 2) * FD
    FX, FZ = np.meshgrid(f, f)
    gz, gx = np.gradient(F, FD)
    dist = np.sqrt(FX ** 2 + FZ ** 2 + 1e4)
    mu = np.clip((gx * FX / dist - F / dist + gz * FZ / dist) / np.sqrt(1 + gx * gx + gz * gz), .08, 1)
    grain = 1 + .05 * nd.gaussian_filter(np.random.default_rng(3).standard_normal(F.shape), .7) / .4
    save(np.clip(2 * m / (m + mu + 1e-3) * .42 * grain, .006, 1) ** (1 / 1.5), f'hadley-far-{n}.webp', 74)
print([list(np.round(s, 4)) for s in SUNS])
