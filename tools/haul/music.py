"""Makes the music for the catch missions: layers that loop together, so the game can fade each one in and out.
Usage: python3 tools/haul/music.py   (needs numpy and ffmpeg; writes soft-landing/music/haul-*.mp3)
Every layer is 16 bars. Notes and echoes that run past the end wrap around to the start, so the loop has no seam.
Each file holds half a second from the end, the loop, then half a second from the start: haul.js loops the middle."""
import pathlib, subprocess
import numpy as np
SR, BPM, BARS = 44100, 108, 16
BEAT = 60 / BPM; BAR = BEAT * 4; N = int(round(BAR * BARS * SR)); S16 = BEAT / 4
OUT = pathlib.Path(__file__).resolve().parents[2] / 'soft-landing/music'
rg = np.random.default_rng(12)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
# D minor: low root, then the chord
CH = [(38, [50, 57, 62, 65]), (38, [50, 57, 60, 65]), (34, [50, 58, 62, 65]), (34, [50, 57, 62, 65]), (31, [50, 55, 58, 62]), (31, [50, 55, 58, 65]), (33, [49, 57, 61, 64]), (33, [52, 57, 62, 64]),
      (38, [50, 57, 62, 65]), (36, [48, 55, 60, 64]), (34, [46, 53, 58, 62]), (29, [48, 53, 57, 60]), (31, [46, 50, 55, 62]), (34, [46, 53, 58, 65]), (33, [45, 52, 57, 62]), (33, [45, 52, 57, 61])]

def add(buf, t, x, v=1., pan=0.):
    i = (int(round(t * SR)) + np.arange(len(x))) % N
    np.add.at(buf[0], i, x * v * np.cos((pan + 1) * np.pi / 4)); np.add.at(buf[1], i, x * v * np.sin((pan + 1) * np.pi / 4))
def lowpass(x, fc, order=2):
    f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (f / fc) ** (2 * order)), len(x))
def highpass(x, fc, order=2):
    f = np.fft.rfftfreq(len(x), 1 / SR); f[0] = 1e-3; return np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (fc / f) ** (2 * order)), len(x))
tt = lambda d: np.arange(int(d * SR)) / SR
def saw(f, d, det=(0,)):
    t = tt(d); return sum(2 * ((t * f * 2 ** (c / 1200) + rg.random()) % 1) - 1 for c in det) / len(det)
def env(d, a, r):
    n = int(d * SR); e = np.ones(n); A, R = max(1, int(a * SR)), max(1, int(r * SR)); e[:A] = np.linspace(0, 1, A) ** 1.5; e[-R:] *= np.linspace(1, 0, R) ** 1.5; return e
def reverb(buf, wet, sec=3.2, bright=.45, pre=.02):
    n = int(sec * SR); out = buf.copy()
    for c in (0, 1):
        ir = np.random.default_rng(50 + c).standard_normal(n) * np.exp(-5.5 * np.arange(n) / n); ir = lowpass(ir, 9000 * bright); ir /= np.sqrt((ir ** 2).sum())
        k = np.zeros(N); k[int(pre * SR):int(pre * SR) + n] = ir; out[c] += wet * np.fft.irfft(np.fft.rfft(buf[c]) * np.fft.rfft(k), N)
    return out
def echo(buf, d, fb, wet):
    out = buf.copy(); g = wet; s = int(d * SR)
    for i in range(1, 6): out += g * np.roll(buf[::-1] if i % 2 else buf, s * i, axis=1); g *= fb
    return out
new = lambda: np.zeros((2, N))

def space():
    b = new()
    for i, (r, c) in enumerate(CH):
        d = BAR * 1.55
        for j, n in enumerate(c):
            x = lowpass(saw(hz(n), d, (-8, 0, 7)), 420 + 260 * (i % 4) / 3) * env(d, BAR * .5, BAR * .7); add(b, i * BAR, x, .16, (j - 1.5) * .45)
        t = tt(d); add(b, i * BAR, np.sin(TAU * hz(r) * t) * env(d, .6, BAR * .6), .20)
    for bar, beat, n in [(1, 2, 77), (3, 0, 74), (5, 1, 79), (7, 2, 76), (9, 0, 76), (10, 2, 77), (12, 1, 74), (14, 2, 81), (15, 2, 76)]:
        t = tt(3.5); add(b, bar * BAR + beat * BEAT, (np.sin(TAU * hz(n) * t) + .3 * np.sin(TAU * hz(n) * 2.01 * t)) * np.exp(-t * 1.3) * np.minimum(1, t / .03), .055, rg.uniform(-.7, .7))
    return reverb(echo(b, BEAT * 1.5, .5, .25), .9)
def pulse():
    b, a = new(), new()
    duck = lambda d: 1 - .55 * np.exp(-tt(d) / .09)
    for i, (r, c) in enumerate(CH):
        for k in range(16):
            t0 = i * BAR + k * S16
            if k % 2 == 0 or k in (7, 15):
                d = S16 * 1.7; n = r + (12 if k in (6, 14) else 0); f = hz(n); t = tt(d); x = lowpass(saw(f, d, (-5, 5)), 300 + 340 * (1 + np.sin(i * .8))) * env(d, .004, d * .6) + .55 * np.sin(TAU * f * t) * env(d, .004, d * .5); add(b, t0, x * (duck(d) if k % 4 == 0 else 1), .40)
            n = (c + [c[1] + 12, c[2] + 12, c[3] + 12])[[0, 2, 4, 3, 5, 2, 6, 4, 0, 3, 5, 2, 6, 4, 5, 3][k]] + 12
            d = .22; t = tt(d); x = lowpass(saw(hz(n), d, (0, 9)), 900 + 1500 * (i % 8) / 7) * np.exp(-t * 15); add(a, t0, x, .13 * (1 if k % 4 == 0 else .7), .55 * (-1) ** k)
    return b + reverb(echo(a, S16 * 3, .55, .45), .35, 1.8)
def drums():
    b, h = new(), new()
    def kick(t0, v): t = tt(.42); add(b, t0, np.sin(TAU * (46 * t + 95 / 30 * (1 - np.exp(-t * 30)) / 1)) * np.exp(-t * 8), v)
    def tom(t0, f, v, p): t = tt(.7); x = np.sin(TAU * (f * t + f * .5 / 16 * (1 - np.exp(-t * 16)))) * np.exp(-t * 6) + .25 * lowpass(rg.standard_normal(len(t)), 1400) * np.exp(-t * 26); add(h, t0, x, v, p)
    def hat(t0, v, r=40): t = tt(.12); add(b, t0, highpass(rg.standard_normal(len(t)), 7500) * np.exp(-t * r), v, .25)
    def snap(t0, v): t = tt(.35); add(h, t0, (highpass(lowpass(rg.standard_normal(len(t)), 5200), 500) * np.exp(-t * 17) + .5 * np.sin(TAU * 175 * t) * np.exp(-t * 22)), v)
    for i in range(BARS):
        T = i * BAR; fill = i % 8 == 7
        for k in (0, 6, 8) if i % 2 == 0 else (0, 3, 8, 11): kick(T + k * S16, .62)
        for k in (4, 12): snap(T + k * S16, .20)
        for k in range(16): hat(T + k * S16, .035 if k % 2 else .06, 40 if k % 4 != 2 else 18)
        for k, f, v in ([(0, 73, .42), (3, 98, .25), (6, 73, .32), (10, 110, .28), (13, 98, .25)] if not fill else [(8, 147, .36), (9, 147, .3), (10, 131, .38), (11, 131, .3), (12, 110, .42), (13, 98, .36), (14, 82, .46), (15, 73, .42)]): tom(T + k * S16, f, v, rg.uniform(-.5, .5))
        if i % 4 == 0:   # a low brass hit at the start of each phrase
            r, c = CH[i]; d = BAR * .9; t = tt(d); x = sum(lowpass(saw(hz(n), d, (-9, 0, 9)), 1000) for n in (r, r + 12, c[1], c[2])) * np.minimum(1, t / .02) * np.exp(-t * 1.9); add(h, T, x, .16)
    return b + reverb(h, .5, 2.2, .35)
def ice():
    b = new()
    for i, (r, c) in enumerate(CH):
        d = BAR * 1.5
        for j, n in enumerate(c): x = lowpass(saw(hz(n + 12), d, (-6, 6)), 900) * env(d, BAR * .6, BAR * .6); add(b, i * BAR, x, .075, (j - 1.5) * .5)
        t = tt(d); add(b, i * BAR, np.sin(TAU * hz(r) * t) * env(d, .6, BAR * .6), .18)
        for k in (0, 3, 6, 8, 11, 14):
            if rg.random() < .25: continue
            n = c[int(rg.integers(0, 4))] + int(rg.choice([24, 24, 36])); t = tt(1.8); f = hz(n); x = (np.sin(TAU * f * t) + .5 * np.sin(TAU * f * 2.76 * t) * np.exp(-t * 6) + .22 * np.sin(TAU * f * 5.4 * t) * np.exp(-t * 12)) * np.exp(-t * 3.2) * np.minimum(1, t / .004); add(b, i * BAR + k * S16, x, .05 * rg.uniform(.6, 1), rg.uniform(-.8, .8))
    return reverb(echo(b, S16 * 3, .55, .4), .85, 3.6, .8)
TAU = 2 * np.pi
for name, f, peak, rate, ch in [('space', space, .5, 96, 2), ('pulse', pulse, .6, 96, 2), ('drums', drums, .75, 96, 1), ('ice', ice, .5, 96, 2)]:
    x = f(); x = np.tanh(x / np.percentile(np.abs(x), 99.7) * .85) * peak; h = SR // 2; y = np.concatenate([x[:, -h:], x, x[:, :h]], axis=1).T.astype('<f4')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-ac', str(ch), '-b:a', f'{rate}k', str(OUT / f'haul-{name}.mp3')], input=y.tobytes(), check=True)
    print(name, round(N / SR, 4), 'seconds, rms', round(float(np.sqrt((x ** 2).mean())), 3))
