#!/usr/bin/env python3
"""Which A.T. shelters have bear boxes, cables or poles, from the official ATC/NPS inventory (ANST_Facilities layers 4 shelters and 1 campsites).
Usage, from the repo root: python3 -I tools/fetch_bearboxes.py src/bearstore.js
Matched to the game's shelters (data/trail.json) by name; a campsite's box counts for the shelter of the same name."""
import json, re, sys, urllib.request
B = 'https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/ANST_Facilities/FeatureServer/%d/query?where=1%%3D1&outFields=Name,Status,State,Food_Boxe,Food_Cabl,Food_Pole&returnGeometry=false&f=json&resultRecordCount=5000'
def n(v):
    m = re.search(r'\d+', str(v or '')); return int(m.group()) if m else (1 if str(v).strip().lower() in ('y', 'yes', 'true') else 0)
key = lambda s: re.sub(r'[^a-z]', '', re.sub(r'\b(shelters?|lean-?to|leanto|hut|campsite|tentsite|cabin|memorial|lodge|the|mountain|mtn|mt|gap|site|group|camp|#?\d)\b', '', s.lower()))
have = {}
for lay in (4, 1):
    for f in json.load(urllib.request.urlopen(B % lay, timeout=120))['features']:
        a = f['attributes']; k = 'box' if n(a['Food_Boxe']) else 'cables' if n(a['Food_Cabl']) else 'pole' if n(a['Food_Pole']) else ''
        if k and key(a['Name'] or ''): have.setdefault((key(a['Name']), (a['State'] or '')[:2].upper()), (k, a['Name'])); have.setdefault((key(a['Name']), '*'), (k, a['Name']))
sh = json.load(open('data/trail.json'))['shelters']; out = {'box': [], 'cables': [], 'pole': []}; miss = []
for s in sh:
    q = have.get((key(s['n']), s['st'])) or have.get((key(s['n']), '*'))
    if q: out[q[0]].append(s['m'])
    else: miss.append(s['st'])
js = '// Shelters with somewhere to put food out of reach of bears, from the ATC/NPS official facilities inventory (tools/fetch_bearboxes.py): shelter miles.\n// Shelters the inventory says nothing about have none here.\n'
for k, v in out.items(): js += f'const {k.upper()} = new Set({json.dumps(v)});\n'
js += "export const bearStore = (m) => (BOX.has(m) ? 'box' : CABLES.has(m) ? 'cables' : POLE.has(m) ? 'pole' : '');\n"
open(sys.argv[1], 'w').write(js); print({k: len(v) for k, v in out.items()}, 'none:', {k: miss.count(k) for k in dict.fromkeys(miss)}, 'inventory entries with storage', len(have))
