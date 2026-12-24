"""Generate intermediate video layers with the same offline RIFE session."""
import numpy as np
from interpolate import local, predict

folder = local / "layers42"


def read(foot, index):
    window = np.fromfile(folder / f"{foot}{index:03}.rgb", np.uint8).reshape(256, 192, 3)
    return window.transpose(2, 0, 1)[None].astype(np.float32, order="C") / 255


def infer(a, b, count):
    if count == 3:
        return [predict(a, b, t / 3) for t in (1, 2)]
    mid = predict(a, b, .5)
    return infer(a, mid, count // 2) + [mid] + infer(mid, b, count // 2)


def generate():
    for foot in "NF":
        for start in (96, 108):
            source = 'E' if foot == 'F' and start == 108 else foot
            frames = infer(read(source, start), read(foot, start + 12), 12)
            for index, frame in enumerate(frames, start + 1):
                rgb = np.rint(frame[0].clip(0, 1) * 255).astype(np.uint8)
                rgb.transpose(1, 2, 0).tofile(folder / f"{foot}{index:03}.rgb")


if __name__ == "__main__":
    generate()
