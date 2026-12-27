# The plain north of the ship for the rover drive: NASA heights every 2 m, and the craters the orbiter photo shows. See SOURCES.md.
# Inputs: dtm.npy (rows 6284 to 7308 of NAC_DTM_APOLLO15.TIF) and ortoN.npy (the 0.5 m photo, x from -200 m, z from -640 m).
import gzip, json, struct
import numpy as np
from scipy import ndimage as nd
X0, Z0, W, D = -36, -500, 296, 540                       # metres, x east and z south of the ship
a = np.load('dtm.npy').astype('f8'); bad = a < -1e6; a = a[tuple(nd.distance_transform_edt(bad, return_distances=False, return_indices=True))]; r0, c0 = 512.5, 1227.
g = nd.gaussian_filter(a[:, :1700], .9); nx, nz = W // 2 + 1, D // 2 + 1
xx, zz = np.meshgrid(X0 + 2 * np.arange(nx), Z0 + 2 * np.arange(nz))
at = lambda q, x, z: nd.map_coordinates(q, [r0 + z / 2, c0 + x / 2], order=1)
zero = np.load('zero.npy'); H = at(g, xx, zz) - zero
o = np.load('ortoN.npy').astype('f8'); o = np.where(o < 0, 260, o); o = o / nd.gaussian_filter(o, 60) - 1
# which way the light falls in the photo: compare it with the slopes in the heights
Z, X = np.mgrid[-480:0:2., 60:400:2.]; gz, gx = np.gradient(nd.gaussian_filter(a[:, :1700], 1.2), 2.)
p = nd.map_coordinates(nd.gaussian_filter(o, 3), [(Z + 640) * 2, (X + 200) * 2], order=1); A = np.c_[at(gx, X, Z).ravel(), at(gz, X, Z).ravel(), np.ones(X.size)]
k, *_ = np.linalg.lstsq(A, p.ravel(), rcond=None); L = -k[:2] / np.hypot(*k[:2]); print('light from (x east, z south)', L, 'corr', np.corrcoef(A @ k, p.ravel())[0, 1])
# a crater is dark on the side of the light and bright on the other: look for that pair at every size
best = np.zeros(o.shape); size = np.zeros(o.shape)
for r in np.geomspace(1.1, 9, 16):
    s = r * 2 * .62; f = -(L[0] * nd.gaussian_filter(o, s, order=(0, 1)) + L[1] * nd.gaussian_filter(o, s, order=(1, 0))) * s
    m = f > best; best[m] = f[m]; size[m] = r
pk = (best == nd.maximum_filter(best, 7)) & (best > .018); j, i = np.nonzero(pk); L2 = sorted(zip(best[j, i], size[j, i], i / 2 - 200, j / 2 - 640), reverse=True); C = []
for b, r, x, z in L2:
    if not (X0 + 3 < x < X0 + W - 3 and Z0 + 3 < z < Z0 + D - 3) or np.hypot(x, z) < 14 + r: continue
    if H[int((z - Z0) / 2), int((x - X0) / 2)] < -6 and x < 40: continue                          # not on the gorge wall
    if any(np.hypot(x - c[0], z - c[1]) < .8 * (r + c[2]) for c in C): continue
    C.append((x, z, r * 1.25, min(1, b / .09)))
print(len(C), 'craters, radius', np.percentile([c[2] for c in C], [10, 50, 90, 100]), 'depth', np.percentile([c[3] for c in C], [10, 50, 90]))
q = np.round((H - H.min()) / .01).astype('i8'); d = q.copy(); d[:, 1:] = q[:, 1:] - q[:, :-1]; d[1:, 0] = q[1:, 0] - q[:-1, 0]; b = (d & 65535).astype('<u2').tobytes(); b = b[0::2] + b[1::2]
cb = b''.join(struct.pack('<HHBB', int((c[0] - X0) * 100), int((c[1] - Z0) * 100), min(255, int(c[2] * 20)), int(c[3] * 255)) for c in C)
hd = json.dumps(dict(x0=X0, z0=Z0, d=2, nx=nx, nz=nz, min=float(H.min()), q=.01, craters=len(C)), separators=(',', ':')).encode(); hd += b' ' * (-len(hd) % 4)
out = gzip.compress(struct.pack('<I', len(hd)) + hd + b + cb, 9); open('../../soft-landing/img/hadley-drive.bin' if __import__('os').path.exists('../../soft-landing') else 'hadley-drive.bin', 'wb').write(out); print(len(out), H.min(), H.max())
np.save('craters.npy', np.array(C)); np.save('driveH.npy', H)
