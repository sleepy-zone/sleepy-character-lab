"""V4-A.6 video stage: 16 stops -> 192 samples -> 384 balanced samples."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

import numpy as np
import onnxruntime as ort

from setup_runtime import verify_model


def smooth(a, b, x):
    u = np.clip((x-a)/(b-a), 0, 1)
    return u*u*(3-2*u)


def timing(diff):
    # Same triangular 32x32 windows and 16px spacing as balance46.mjs.
    kernel = 16 - np.abs(np.arange(-16, 16, dtype=np.float32))
    for axis in (0, 1):
        rows = np.swapaxes(diff, axis, 0)
        windows = np.lib.stride_tricks.sliding_window_view(
            np.pad(rows, ((16, 16), (0, 0))), 32, axis=0)[::16]
        diff = np.swapaxes(np.einsum('ijk,k->ij', windows, kernel), axis, 0)
    return diff


def expand(grid):
    t = np.arange(16, dtype=np.float32)[None, :, None] / 16
    for axis in (0, 1):
        rows = np.swapaxes(grid, axis, 0)
        out = rows[:-1, None, :] * (1-t) + rows[1:, None, :] * t
        grid = np.swapaxes(out.reshape(-1, rows.shape[1]), axis, 0)
    return grid


def balance(a, b, f, r):
    # Work in pixel units. Choose a direction locally at occlusions instead
    # of superimposing two disagreeing outlines at a constant 50 percent.
    a, b, f, r = (buf.astype(np.float32) for buf in (a, b, f, r))
    def error(q):
        return timing(np.abs(q-a[:, :, 1]) - np.abs(q-b[:, :, 1]))
    green, other = f[:, :, 1], r[:, :, 1]
    left, right = error(green), error(other)
    d = right-left
    w = expand(np.clip(.5-.5*(left+right)*d/(d*d+1e8), 0, 1))
    w += (smooth(.3, .7, w)-w)*smooth(7, 30, np.abs(green-other))

    def detail(x):
        return 4*x-sum(np.roll(x, offset, axis) for axis in (0, 1) for offset in (-1, 1))
    high = np.clip(((1-w)*detail(green)+w*detail(other))*.053, -3, 3)
    mid = f+(r-f)*w[:, :, None]
    avg = (a+b)*.5
    active = np.maximum(smooth(1, 7, np.abs(a-b)), smooth(1, 6, np.abs(mid-avg)))
    output = np.rint(avg+active*(mid+high[:, :, None]-avg)).clip(0, 255).astype(np.uint8)
    output[[0, -1]] = 255
    output[:, [0, -1]] = 255
    return output


def inspect(arcs, keys):
    """Check anchors and transitions, including the last step across zero."""
    previous = np.fromfile(arcs[-1], np.uint8)[-keys[0].size:].reshape(keys[0].shape)
    changes = []
    for i, arc in enumerate(arcs):
        samples = np.fromfile(arc, np.uint8).reshape(24, *keys[0].shape)
        if not np.array_equal(samples[0], keys[i]):
            raise ValueError(f'Bad cached anchor at {arc}')
        for sample in samples:
            change = np.abs(sample.astype(np.int16)-previous).mean()
            if not change:
                raise ValueError(f'Repeated frame at {len(changes)} in {arc}')
            changes.append(change)
            previous = sample
    # Compare both steps around each new half-angle. Pair 383 with 0.
    delta = np.roll(changes, -1).reshape(-1, 2)
    return {'frames': len(changes), 'stops': len(keys),
            'seam_over_median': float(changes[0]/np.median(changes)),
            'largest_step_to_frame': int(np.argmax(changes)),
            'mean_rgb_imbalance': float((np.abs(delta[:, 0]-delta[:, 1])/delta.sum(1)).mean())}


def render(job, model):
    verify_model(model)
    layout = json.loads((job/'calibration.json').read_text())
    h, w = layout['height'], layout['width']
    if h != 960 or w % 16 or not 400 <= w <= 1024:
        raise ValueError('Invalid calibration dimensions')
    pad = (-w % 64)//2
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = min(5, os.cpu_count() or 1)
    opts.inter_op_num_threads = 1
    session = ort.InferenceSession(str(model), sess_options=opts, providers=['CPUExecutionProvider'])

    def tensor(frame):
        data = np.pad(frame, ((0, 0), (pad, pad), (0, 0)), constant_values=255)
        return data.transpose(2, 0, 1)[None].astype(np.float32, order='C') / 255

    def rgb(t):
        return np.rint(t[0, :, :, pad:pad+w].clip(0, 1)*255).astype(np.uint8).transpose(1, 2, 0)

    def predict(a, b, t):
        return session.run(['frame'], {'img0': a, 'img1': b,
                            'timestep': np.full((1, 1, 1, 1), t, np.float32)})[0]

    def segment(a, b, steps):
        if steps == 3:
            yield rgb(a)
            for t in (1/3, 2/3):
                yield rgb(predict(a, b, t))
        else:
            mid = predict(a, b, .5)
            yield from segment(a, mid, steps//2)
            yield from segment(mid, b, steps//2)

    # Cache complete arcs independently, so replacing a bad view or resuming
    # after interruption only reruns the neighbouring arcs that changed.
    cache = job/'arcs'
    cache.mkdir(exist_ok=True)
    keys = [np.fromfile(job/'keys'/f'{i}.rgb', np.uint8).reshape(h, w, 3) for i in range(16)]
    version = Path(__file__).read_bytes() + ort.__version__.encode()
    arcs = []
    for i, start in enumerate(keys):
        end = keys[(i+1) % 16]
        digest = hashlib.sha256(version)
        digest.update(start)
        digest.update(end)
        path = cache/f'{i}.rgb'
        marker = cache/f'{i}.sha256'
        arcs.append(path)
        if (path.exists() and path.stat().st_size == 24*w*h*3 and marker.exists()
                and marker.read_text() == digest.hexdigest()):
            print(f'Arc {i+1}/16 cached', flush=True)
            continue
        print(f'Arc {i+1}/16', flush=True)
        frames = list(segment(tensor(start), tensor(end), 12)) + [end]
        partial = path.with_suffix('.part')
        with partial.open('wb') as out:
            for a, b in zip(frames, frames[1:]):
                ta, tb = tensor(a), tensor(b)
                f = rgb(predict(ta, tb, .522))
                r = rgb(predict(tb, ta, .522))
                out.write(a.tobytes())
                out.write(balance(a, b, f, r).tobytes())
        if partial.stat().st_size != 24*w*h*3:
            raise ValueError('Incomplete arc')
        marker.unlink(missing_ok=True)
        partial.replace(path)
        marker.write_text(digest.hexdigest())

    # The final half step approaches frame zero without duplicating it.
    report = inspect(arcs, keys)
    target = job/'orbit.pending.mp4'
    command = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
               '-s', f'{w}x{h}', '-framerate', '48', '-i', '-', '-an', '-c:v', 'libx264',
               '-crf', '13', '-pix_fmt', 'yuv420p', '-g', '24', '-movflags', '+faststart', str(target)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for arc in arcs:
            encoder.stdin.write(arc.read_bytes())
        encoder.stdin.close()
        if encoder.wait():
            raise ValueError('H.264 encoding failed')
    target.replace(job/'orbit.mp4')
    (job/'motion.json').write_text(json.dumps(report, indent=2))


if __name__ == '__main__':
    render(Path(sys.argv[1]), Path(sys.argv[2]))
