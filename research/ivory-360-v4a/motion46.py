"""Offline interpolation for the difficult occlusions and the half-angle samples."""
import json
import sys
from subprocess import run

import numpy as np
from interpolate import local, predict
from layers42 import infer

# Source interval, crop origin, inference scale, reflected time, horizontal bias.
# Kept in the A.5 camera. Occlusion masks are applied in polish46.mjs.
regions = {
    'profile': (24, 88, 12, 2, False, 0),
    'jaw': (168, 122, 12, 3, False, 0),
    'wrist': (132, 110, 268, 3, False, 0),
    'sleeve': (144, 88, 257, 2, False, 0),
    'arm': (156, 65, 245, 2, False, 0),
    'palm': (168, 78, 268, 2, False, 0),
    'fingers': (120, 123, 356, 2, False, 0),
    'locks': (12, 156, 142, 3, False, 0),
    'elbow': (36, 61, 234, 2, True, -9),
    'cuff': (96, 184, 264, 3, False, 0),
}


def scale(frame, n):
    m = len(frame)
    if m == n:
        return frame
    q = run(['ffmpeg', '-v', 'error', '-s', f'{m}x{m}', '-f', 'rawvideo',
             '-pix_fmt', 'rgb24', '-i', '-', '-vf', f'scale={n}:{n}:flags=lanczos',
             '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
            input=frame.tobytes(), stdout=-1, check=True)
    return np.frombuffer(q.stdout, np.uint8).reshape(n, n, 3)


def tensor(frame):
    return frame.transpose(2, 0, 1)[None].astype(np.float32, order='C') / 255


def rgb(frame):
    return np.rint(frame[0].clip(0, 1) * 255).astype(np.uint8).transpose(1, 2, 0)


def patches():
    out = local / 'patches46'
    out.mkdir(exist_ok=True)
    for name, (start, x, y, factor, rev, bias) in regions.items():
        def key(i):
            src = local / 'sequence45' / f'{i:03}.rgb'
            if name == 'profile' and i == start:
                src = out / 'foreground.rgb'
            frame = np.fromfile(src, np.uint8).reshape(960, 400, 3)
            return tensor(scale(frame[y:y+192, x:x+192], factor*192))
        a, b = key(start), key(start+12)
        if bias:
            b = np.roll(b, bias*factor, axis=3)
        frames = infer(b, a, 12)[::-1] if rev else infer(a, b, 12)
        for j, f in enumerate(frames, 1):
            if bias:
                f = np.roll(f, round(-bias*factor*j/12), axis=3)
            scale(rgb(f), 192).tofile(out / f'{name}{j}.rgb')
        print(name, flush=True)
    (out / 'regions.json').write_text(json.dumps(regions))


def double():
    src = local / 'pass46'
    out = local / 'mid46'
    out.mkdir(exist_ok=True)

    def frame(i):
        buf = (src / f'{i:03}.rgb').read_bytes()
        data = np.frombuffer(buf, np.uint8).reshape(960, 400, 3)
        return tensor(np.pad(data, ((0, 0), (24, 24), (0, 0)), constant_values=255))

    a = first = frame(0)
    for i in range(192):
        b = frame(i+1) if i < 191 else first
        # Use both time directions. This model leans towards its first
        # input at t=.50. A small offset reduces disagreement in moving
        # edges before matching the two predictions in balance46.mjs.
        for direction, left, right in [('f', a, b), ('r', b, a)]:
            mid = predict(left, right, .522)
            rgb(mid[:, :, :, 24:-24]).tofile(out / f'{direction}{i:03}.rgb')
        a = b
        if i % 24 == 23:
            print((i+1)*2, flush=True)


if __name__ == '__main__':
    double() if '--double' in sys.argv else patches()
