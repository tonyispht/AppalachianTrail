#!/bin/bash
# Photographs every choice in the character creator again: assets/people/thumbs.webp + src/people/thumbs.json. Run it after adding or changing an item (about 2 minutes).
# Needs: npm install (esbuild, three), python3 with playwright and Pillow, Google Chrome.
set -e; cd "$(dirname "$0")"; REPO="$(cd ../../.. && pwd)"; TMP="$(mktemp -d)"; cp lab.html thumbs.js "$TMP/"
node build-lab.mjs "$REPO" "$TMP/lab.out.js"; node serve.mjs 8124 "$TMP" "$REPO" & S=$!; trap 'kill $S; rm -rf "$TMP"' EXIT; sleep 1
python3 -I shot.py thumbs.js "$TMP/thumbs" http://127.0.0.1:8124/lab/lab.html
python3 - "$TMP" "$REPO" <<'PY'
import json, sys, os
from PIL import Image
t, r = sys.argv[1:3]; j = json.load(open(t + '/thumbs.png.json'))
Image.open(t + '/thumbs.png').save(r + '/assets/people/thumbs.webp', quality=78, alpha_quality=80, method=6)
json.dump({'cols': j['cols'], 'size': j['size'], 'ids': j['ids']}, open(r + '/src/people/thumbs.json', 'w')); print(len(j['ids']), 'pictures,', os.path.getsize(r + '/assets/people/thumbs.webp') // 1024, 'KB')
PY
