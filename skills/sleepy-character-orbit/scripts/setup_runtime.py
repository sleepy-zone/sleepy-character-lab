"""Provision an isolated, reusable CPU runtime. Never receives character files."""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import venv

MODEL_URL = ('https://huggingface.co/t9749/rife-4.25-lite-onnx/resolve/'
             '8d1488a82e19fd2f2ca5b3ee1d1bfacd6787b9df/rife_v425lite.onnx')
SHA256 = '702802d0862ab78f2d72133c6bc3768e7e89b81756f7cd51d1055a2fe3d06577'


def verify_model(path):
    if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != SHA256:
        raise ValueError(f'Expected RIFE 4.25 lite at {path} with SHA-256 {SHA256}')


def setup(cache, local_model):
    cache.mkdir(parents=True, exist_ok=True)
    model = cache/'model.onnx'
    if not model.exists():
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            downloaded = Path(tmp)/'model.onnx'
            if local_model:
                shutil.copyfile(local_model, downloaded)
            else:
                print('Downloading RIFE 4.25 lite (22.7 MB)', flush=True)
                with urllib.request.urlopen(MODEL_URL, timeout=90) as src:
                    with downloaded.open('wb') as dst:
                        while block := src.read(1024*1024):
                            dst.write(block)
                            print(f'{dst.tell()/1e6:.1f} MB', flush=True)
            verify_model(downloaded)
            downloaded.replace(model)
    verify_model(model)
    env = cache/'venv'
    python = env/('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
    if not python.exists():
        # Portable CPython distributions can depend on libraries relative
        # to the base executable. Match "python -m venv" on Unix.
        venv.create(env, with_pip=True, symlinks=os.name != 'nt')
    probe = [str(python), '-I', '-c', 'import numpy, onnxruntime']
    if subprocess.run(probe, stderr=subprocess.DEVNULL).returncode:
        subprocess.run([str(python), '-I', '-m', 'pip', 'install', '--only-binary=:all:',
                        'numpy>=1.24,<3', 'onnxruntime>=1.19,<2'], check=True)
        subprocess.run(probe, check=True)
    print(f'Ready: {cache}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--model', type=Path, help='Use a trusted local copy instead of downloading')
    args = parser.parse_args()
    if sys.version_info < (3, 10):
        parser.error('Python 3.10+ required, 3.12 recommended')
    setup(args.cache.resolve(), args.model)
