"""Infer a few difficult sections of the orbit locally, with fixed endpoints."""
from subprocess import run
import numpy as np
from interpolate import key, local, predict, steps

patches = local / "patches"
patches.mkdir(exist_ok=True)


def scale_video_tensor(frame, size):
    """Use the video scaler for a higher-resolution inference window."""
    h, w = frame.shape[2:]
    raw = np.rint(frame[0].clip(0, 1)*255).astype(np.uint8).transpose(1, 2, 0)
    pipe = run(["ffmpeg", "-v", "error", "-s", f"{w}x{h}", "-pix_fmt", "rgb24",
                "-f", "rawvideo", "-i", "-", "-vf", f"scale={size}:{size}:flags=lanczos",
                "-pix_fmt", "rgb24", "-f", "rawvideo", "-"],
               input=raw.tobytes(), stdout=-1, check=True)
    rgb = np.frombuffer(pipe.stdout, np.uint8).reshape(size, size, 3)
    return rgb.transpose(2, 0, 1)[None].astype(np.float32).copy(order="C")/255


def infer(a, b, count, center=None):
    if count == 3:
        return [predict(a, b, 1/3), predict(a, b, 2/3)]
    mid = center if center is not None else predict(a, b, .5)
    return infer(a, mid, count//2) + [mid] + infer(mid, b, count//2)


def save(kind, arc, i, tensor):
    buf = np.rint(tensor[0].clip(0, 1)*255).astype(np.uint8).transpose(1, 2, 0)
    (patches / f"{kind}-{arc*steps+i}.rgb").write_bytes(buf.tobytes())


for arc in (3, 4, 11, 12):
    # 2x on the profile, limited to the 256x256 head/neck window.
    a, b = [scale_video_tensor(key(j)[:, :, :256, 96:352], 512) for j in (arc, arc+1)]
    for i, frame in enumerate(infer(a, b, steps), 1):
        save("profile", arc, i, scale_video_tensor(frame, 256))

# Swapping the order of the anchors changes the network's choice of visible
# shoe at the centre. Offset only the inference window, never the anchors.
for arc, dx in [(2, 32), (3, 8), (8, 0)]:
    a, b = [key(j)[:, :, 704:, :] for j in (arc, arc+1)]
    moved = np.roll(b, dx, axis=3)
    if arc == 2:
        # Reverse the horizontal inference window at the first heel crossing.
        estimate = predict(a[:, :, :, ::-1], moved[:, :, :, ::-1], .5)[:, :, :, ::-1]
    else:
        estimate = predict(moved, a, .5)
    center = np.roll(estimate, -dx//2, axis=3)
    for i, frame in enumerate(infer(a, b, steps, center), 1):
        save("foot", arc, i, frame[:, :, :, 24:-24])
