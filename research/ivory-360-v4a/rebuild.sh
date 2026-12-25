#!/bin/sh
# Build just the final offline demo and its diagnostics from the local source plates.
set -eu
cd "$(dirname "$0")"
python="${PYTHON:-local/venv/bin/python}"
test -x "$python" || { echo "Set PYTHON to the Python executable with numpy and onnxruntime." >&2; exit 1; }
test -f local/model.onnx || { echo "Missing local/model.onnx. See README.md." >&2; exit 1; }

node inputs.mjs
"$python" interpolate.py
node check.mjs

"$python" refine.py
node finish.mjs
node check.mjs --refined

node feet42.mjs --prepare
"$python" layers42.py
node feet42.mjs
node check.mjs --layered

node side43.mjs --prepare
"$python" side43.py
node side43.mjs
"$python" side43.py --join
node side43.mjs --join
node check.mjs --side

node toe44.mjs --prepare
"$python" side43.py --toe
node toe44.mjs
node check.mjs --toe

node stabilize45.mjs
node check.mjs --stable
node polish46.mjs --prepare
"$python" motion46.py
node polish46.mjs
"$python" motion46.py --double
node balance46.mjs
node check.mjs --fine
node pack.mjs --fine
node compare46.mjs
