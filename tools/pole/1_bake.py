# The ridge near the Moon's south pole for the Moon base: heights, and the ground further away already lit by a Sun 1.5 degrees up. See SOURCES.md.
# Input: Site01_final_adj_5mpp_surf.tif from pgda.gsfc.nasa.gov/data/LOLA_5mpp/Site01 in this folder (or give its path).
# Game directions: x runs right on NASA's map, z down, so Earth is toward -z. The landing pad is at 0,0.
import gzip, json, struct, sys
import numpy as np
from scipy import ndimage as nd
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
a = np.array(Image.open(sys.argv[1] if len(sys.argv) > 1 else 'Site01_final_adj_5mpp_surf.tif'), 'f4')
PX, PY, R = 1564, 1611, 1737400.
OUT = '../../soft-landing/img/'
zero = a[PY, PX]
AZ, EL = np.radians(112), np.radians(1.5)
SUN = np.array([np.sin(AZ) * np.cos(EL), np.sin(EL), -np.cos(AZ) * np.cos(EL)])
LIFT, EXPO, FILL = .22, 1.05, .5          # the same numbers as in base.js

def at(x, z, order=3):
    return nd.map_coordinates(a, [PY + z / 5, PX + x / 5], order=order, mode='nearest') - zero

def vis(H, x, z, first=6., reach=14000):
    """How much of the Sun shows over the real hills from each point"""
    v = np.ones_like(H); d = first
    while d < reach:
        h = at(x + np.sin(AZ) * d, z - np.cos(AZ) * d, 1) - d * d / 2 / R
        e = np.degrees(np.arctan((h - H - .1) / d)) - 1.5
        v = np.minimum(v, np.clip(.5 - e / .53, 0, 1)); d *= 1.1
    return v

def shade(H, cell, v):
    gz, gx = np.gradient(H, cell)
    n = np.sqrt(1 + gx * gx + gz * gz)
    m = np.clip(((-gx * SUN[0] + SUN[1] - gz * SUN[2]) / n + LIFT) / (1 + LIFT), 0, 1)
    k = (m / (m + .37) * 1.5 * .22 + m * 1.12 * .78) * .85 * v
    return ((k + .052 * FILL) * .6 * EXPO) ** (1 / 2.2)

def save(q, name):
    im = Image.fromarray((np.clip(q, 0, 1) * 255).astype('u1')).convert('RGB'); im.save(OUT + name, quality=74, method=6)

def dl(q):
    q = q.astype('i8'); o = q.copy(); o[:, 1:] = q[:, 1:] - q[:, :-1]; o[1:, 0] = q[1:, 0] - q[:-1, 0]
    b = (o & 65535).astype('<u2').tobytes(); return b[0::2] + b[1::2]

# the ground you can reach: NASA's 5 m points, the game fills in the rest
X0, Z0, NX, NZ = -340, -70, 85, 103
xx, zz = np.meshgrid(X0 + 5. * np.arange(NX), Z0 + 5. * np.arange(NZ)); N = at(xx, zz, 1); NV = vis(N, xx, zz, 30.)
# out to 1.5 km, and then to the edge of the map
xx, zz = np.meshgrid(-1550 + 8. * np.arange(257), -1024 + 8. * np.arange(257)); M = at(xx, zz)
FN, FL, FP = 261, 7600., 1.6
f = np.arange(FN) / (FN - 1) * 2 - 1; f = np.sign(f) * np.abs(f) ** FP * FL
xx, zz = np.meshgrid(f, f); F = at(xx, zz) - (xx ** 2 + zz ** 2) / 2 / R
parts, body, off = [], b'', []
def part(q, step):
    global body
    b = dl(np.round((q - q.min()) / step)); b += b'\0' * (-len(b) % 4); off.append(len(body)); body += b
    return dict(min=float(q.min()), q=step)
hd = dict(near=dict(x0=X0, z0=Z0, d=5, nx=NX, nz=NZ, **part(N, .01)), mid=dict(n=257, d=8, x0=-1550, z0=-1024, **part(M, .02)), far=dict(n=FN, l=FL, p=FP, **part(F, .05)), sun=[round(float(s), 5) for s in SUN], o=off, v=len(body))
body += (NV * 255).astype('u1').tobytes()
j = json.dumps(hd, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
out = gzip.compress(struct.pack('<I', len(j)) + j + body, 9); open(OUT + 'pole.bin', 'wb').write(out)
rg = np.random.default_rng(3)
S = 2048; c = 2050 / S; xx, zz = np.meshgrid(-1550 + c * (np.arange(S) + .5), -1024 + (np.arange(S) + .5)); xx = xx.astype('f4'); zz = zz.astype('f4')
H = at(xx, zz); H += nd.gaussian_filter(rg.standard_normal(H.shape).astype('f4'), 2.2) * .35
save(shade(H, 1., vis(H, xx, zz)) * (1 + .05 * nd.gaussian_filter(rg.standard_normal(H.shape), .8)), 'pole-photo.webp')
xx, zz = np.meshgrid(np.linspace(-FL, FL, 1280, dtype='f4'), np.linspace(-FL, FL, 1280, dtype='f4')); H = at(xx, zz, 1)
save(shade(H, 2 * FL / 1279, vis(H, xx, zz, 14.)), 'pole-far.webp')
print(len(out), 'near', N.min(), N.max(), 'lit', NV.mean(), NV.min(), hd['sun'])
