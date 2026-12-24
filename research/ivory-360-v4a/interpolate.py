"""Run a local RIFE video interpolation test on one closed, calibrated orbit."""
from hashlib import sha256
from pathlib import Path
from time import monotonic
import numpy as np
import onnxruntime as ort

local = Path(__file__).resolve().parent / "local"
model = local / "model.onnx"
if sha256(model.read_bytes()).hexdigest() != "702802d0862ab78f2d72133c6bc3768e7e89b81756f7cd51d1055a2fe3d06577":
    raise ValueError("Expected the pinned RIFE 4.25 lite ONNX export")
opts = ort.SessionOptions()
opts.intra_op_num_threads = 5
opts.inter_op_num_threads = 1
session = ort.InferenceSession(str(model), sess_options=opts, providers=["CPUExecutionProvider"])
folder = local / "sequence"
folder.mkdir(exist_ok=True)
steps = 12
started = monotonic()

def key(i):
    src = (local / "keys" / f"{i % 16}.rgb").read_bytes()
    frame = np.frombuffer(src, np.uint8).reshape(960,400,3)
    # The model requires a multiple of 64 on each axis.
    padded = np.pad(frame, ((0,0),(24,24),(0,0)), mode="constant",constant_values=255)
    return padded.transpose(2,0,1)[None].astype(np.float32).copy(order="C") / 255

def write(index, frame):
    buf = np.rint(frame[0,:,:,24:-24].clip(0,1)*255).astype(np.uint8)
    (folder / f"{index:03}.rgb").write_bytes(buf.transpose(1,2,0).tobytes())

def predict(a,b,t):
    return session.run(["frame"],{"img0":a,"img1":b,"timestep":np.full((1,1,1,1),t,np.float32)})[0]

# Large-angle transitions benefit from a shared midpoint. Generate both
# thirds directly on the last subdivision to keep the sequence reversible.
def midpoint(lo,a,b):
    c = predict(a,b,.5)
    # The occluding heels move further than the upper body. Recenter the
    # inference window on them at three difficult changes of visibility.
    # The network sees both complete shoes and predicts the occlusion.
    shifts = {3:36, 6:12, 8:24}
    arc = lo//steps
    if arc in shifts:
        dx = shifts[arc]
        look = -1 if arc==8 else 1
        p = a[:,:,704:,:]
        q = np.roll(b[:,:,704:,:],dx,axis=3)
        shoes = predict(p[:,:,:,::look],q[:,:,:,::look],.5)
        shoes = np.roll(shoes[:,:,:,::look],-dx//2,axis=3)
        t = np.linspace(0,1,65,dtype=np.float32)[None,None,:,None]
        mask = t*t*(3-2*t)
        c[:,:,744:809,:] += mask*(shoes[:,:,40:105,:]-c[:,:,744:809,:])
        c[:,:,809:,:] = shoes[:,:,105:,:]
    return c

def segment(lo,hi,a,b):
    if hi-lo==3:
        for i in (1,2):
            write(lo+i,predict(a,b,i/3))
        return
    mid=(lo+hi)//2
    c=midpoint(lo,a,b) if hi-lo==steps else predict(a,b,.5)
    write(mid,c)
    segment(lo,mid,a,c)
    segment(mid,hi,c,b)

if __name__ == "__main__":
    for i in range(16):
        write(i*steps,key(i))
    for i in [0,15,1,2,3,4,5,6,7,8,9,10,11,12,13,14]:
        segment(i*steps,(i+1)*steps,key(i),key(i+1))
        print("arc",i,"elapsed",round(monotonic()-started,2),flush=True)
