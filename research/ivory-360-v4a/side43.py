"""Interpolate two registered foot tracks with the local V4 RIFE model."""
import numpy as np
from layers42 import infer, local

folder = local / "side43"


def read(foot, index, directory):
    raw = np.fromfile(directory / f"{foot}{index:03}.rgb", np.uint8).reshape(256, 192, 3)
    return raw.transpose(2, 0, 1)[None].astype(np.float32, order="C") / 255


def generate(directory=folder, start=36, feet='NF'):
    for foot in feet:
        frames = infer(read(foot, start, directory), read(foot, start + 12, directory), 12)
        for index, frame in enumerate(frames, start + 1):
            rgb = np.rint(frame[0].clip(0, 1) * 255).astype(np.uint8)
            rgb.transpose(1, 2, 0).tofile(directory / f"{foot}{index:03}.rgb")


def join_stops():
    # Short-baseline pass across the first and last transitions to match
    # the visible edges of the untouched stops, including their occlusions.
    from interpolate import predict

    def window(index):
        raw = np.fromfile(local / "sequence43" / f"{index:03}.rgb", np.uint8)
        area = raw.reshape(960, 400, 3)[704:, 48:304]
        return area.transpose(2, 0, 1)[None].astype(np.float32, order="C") / 255

    for index in (37, 47):
        mid = predict(window(index - 1), window(index + 1), .5)
        rgb = np.rint(mid[0].clip(0, 1) * 255).astype(np.uint8)
        rgb.transpose(1, 2, 0).tofile(folder / f"J{index:03}.rgb")


if __name__ == "__main__":
    import sys
    if "--toe" in sys.argv:
        generate(local / 'toe44', 24, 'N')
    elif "--join" in sys.argv:
        join_stops()
    else:
        generate()
