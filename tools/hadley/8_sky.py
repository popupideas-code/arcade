# The stars and the Milky Way. Needs milkyway_2020_4k.exr and hip.xml in this folder, see SOURCES.md.
# hadley-stars.bin: one row of 8 bytes a star, brightest first. Direction in ecliptic coordinates (3 x int16), magnitude, colour.
# hadley-galaxy.webp: the Milky Way without the bright stars, in galactic coordinates, 54 degrees to each side.
import base64, re
import numpy as np
import OpenEXR
from scipy import ndimage as nd
from PIL import Image
OUT = '../../soft-landing/img/'
r = np.radians

def vec(lon, lat):
    return np.array([np.cos(r(lat)) * np.cos(r(lon)), np.cos(r(lat)) * np.sin(r(lon)), np.sin(r(lat))])

e = r(23.4393)
ECL = np.array([[1, 0, 0], [0, np.cos(e), np.sin(e)], [0, -np.sin(e), np.cos(e)]])   # equatorial to ecliptic
gz, gx = vec(192.8595, 27.1283), vec(266.4051, -28.9362)
GAL = np.array([gx, np.cross(gz, gx), gz])                                            # equatorial to galactic

raw = base64.b64decode(re.search(r'<STREAM encoding="base64">(.*?)</STREAM>', open('hip.xml').read(), re.S).group(1))
s = np.frombuffer(raw, np.dtype([('id', '>i4'), ('ra', '>f8'), ('dec', '>f8'), ('v', '>f8'), ('bv', '>f8')]))
s = s[np.isfinite(s['v'])]
s = s[np.argsort(s['v'])]
d = (ECL @ vec(s['ra'], s['dec'])).T
b = np.zeros(len(s), np.dtype([('d', '<i2', 3), ('v', 'u1'), ('c', 'u1')]))
b['d'] = np.round(d * 32767)
b['v'] = np.clip(np.round((s['v'] + 1.5) * 28), 0, 255)
b['c'] = np.clip(np.round((np.nan_to_num(s['bv'], nan=.6) + .4) * 100), 0, 255)
b.tofile(OUT + 'hadley-stars.bin')
print(len(s), 'stars, brightest', s['v'][0], 'faintest', s['v'][-1])

ch = OpenEXR.File('milkyway_2020_4k.exr').channels()
m = np.asarray(ch['RGB'].pixels, 'f4')[..., :3]
W, H, LAT = 4096, 1229, 54.
lon, lat = np.meshgrid((np.arange(W) + .5) / W * 360 - 180, LAT - (np.arange(H) + .5) / H * 2 * LAT)   # the centre of the galaxy is in the middle
v = np.tensordot(GAL.T, vec(lon, lat), 1)
ra, dec = np.degrees(np.arctan2(v[1], v[0])), np.degrees(np.arcsin(np.clip(v[2], -1, 1)))
X, Y = ((.5 - ra / 360) % 1) * m.shape[1] - .5, (90 - dec) / 180 * m.shape[0] - .5                      # right ascension grows to the left
o = np.dstack([nd.map_coordinates(m[..., c], [Y, X], order=1, mode='grid-wrap') for c in range(3)])
# the faint parts are grainy with stars too dim to matter. Smooth those, and keep the detail where the Milky Way is bright
k = np.clip((nd.gaussian_filter(o.mean(2), 3) - .016) / .05, 0, 1)[..., None]
o = o * k + nd.gaussian_filter(o, (1.2, 1.2, 0)) * (1 - k)
Image.fromarray((np.clip(o, 0, 1) ** .5 * 255 + .5).astype('u1')).save(OUT + 'hadley-galaxy.webp', quality=86, method=6)
print('galaxy', o.max())
