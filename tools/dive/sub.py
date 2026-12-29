"""Makes soft-landing/sub.js, the shape of Minnow, from NASA's Titan submarine (NIAC, NASA Glenn COMPASS team).

Get both files from https://science.nasa.gov/3d-resources/niac-titan-sub/ (main body and aft cone), then:
  pip install numpy trimesh fast-simplification scipy networkx
  python3 sub.py main-body.stl aft-cone.stl ../../soft-landing/sub.js
Units in the output: metres in the game, nose toward +z, the long axis of the hull at 0, 0.
"""
import base64, json, sys
import numpy as np, trimesh, fast_simplification as fs

LEN, NOSE, AXIS, CREASE = 4.2, 2.0, 567.4, np.cos(np.radians(38))
body, aft = (trimesh.load(p) for p in sys.argv[1:3])
aft.apply_translation([5559.5 - 100, AXIS - 174, AXIS - 174])          # the plug of the cone goes into the hull
k = LEN / (aft.bounds[1][0] - body.bounds[0][0])

parts = []                                                             # (mesh, kind, how many triangles to keep)
for m in sorted(body.split(only_watertight=False), key=lambda q: -len(q.faces)):
    lo, hi = m.bounds
    if len(m.faces) < 100: continue
    kind, keep = ('hull', 1700) if hi[0] - lo[0] > 5000 else ('fin', 1300) if hi[1] > 1900 else ('tail', 1500) if hi[2] - lo[2] > 1100 else ('lamp', 150) if lo[1] > 180 and hi[1] < 260 else ('nose', 200) if lo[0] < 30 else ('pod', 180)
    parts.append((m, kind, keep))
parts.append((aft, 'cone', 700))

KINDS = ['hull', 'fin', 'tail', 'lamp', 'nose', 'pod', 'cone']
P, N, K, I, n0 = [], [], [], [], 0
for m, kind, keep in parts:
    m.merge_vertices()
    v, f = np.asarray(m.vertices, np.float32), np.asarray(m.faces)
    if len(f) > keep: v, f = fs.simplify(v, f, target_count=keep, agg=7)
    v = np.stack([(v[:, 2] - AXIS) * k, (v[:, 1] - AXIS) * k, NOSE - (v[:, 0] - body.bounds[0][0]) * k], 1)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); ar = np.linalg.norm(fn, axis=1); ok = ar > 1e-9; f, fn = f[ok], fn[ok] / ar[ok, None]; ar = ar[ok]
    at = [[] for _ in v]                                               # faces around each vertex, for normals that keep sharp edges sharp
    for i, t in enumerate(f):
        for c in t: at[c].append(i)
    seen, idx = {}, []
    for i, t in enumerate(f):
        for c in t:
            q = [j for j in at[c] if fn[j] @ fn[i] > CREASE]; n = (fn[q] * ar[q, None]).sum(0); n /= np.linalg.norm(n) + 1e-12
            key = (c, *np.round(n * 100).astype(int))
            if key not in seen: seen[key] = n0 + len(seen); P.append(v[c]); N.append(n); K.append(KINDS.index(kind))
            idx.append(seen[key])
    n0 += len(seen); I += idx
P, N = np.array(P), np.array(N); s = float(np.abs(P).max())
e = lambda a: base64.b64encode(a.tobytes()).decode()
out = dict(s=round(s, 5), p=e(np.round(P / s * 32767).astype('<i2')), n=e(np.round(N * 127).astype('i1')), k=e(np.array(K, 'u1')), i=e(np.array(I, '<u2')))
open(sys.argv[3], 'w').write('/* The shape of NASA\'s Titan submarine, a NIAC study by the COMPASS team at NASA Glenn. Made by tools/dive/sub.py from\n   https://science.nasa.gov/3d-resources/niac-titan-sub/ . NASA does not endorse this game. */\nwindow.SLSub=' + json.dumps(out, separators=(',', ':')) + ';\n')
print(len(P), 'points', len(I) // 3, 'triangles', P.min(0).round(2), P.max(0).round(2), 'scale', k)
