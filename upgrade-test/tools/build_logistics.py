#!/usr/bin/env python3
"""Build data/logistics.json: trail towns and water sources at northbound miles.
usage: python3 -I tools/build_logistics.py DIR   (DIR holds bridges.json from NPS ANST_Facilities layer 0)"""
import sys, json, gzip, math
import numpy as np
from scipy.spatial import cKDTree

T = json.load(open('data/trail.json'))
n = T['n']
d = np.frombuffer(gzip.decompress(open('data/path.dat', 'rb').read()), np.int16).astype(np.int64)
lat = (T['base'][0] + np.cumsum(d[:n])) / 1e6
lon = (T['base'][1] + np.cumsum(d[n:2 * n])) / 1e6
xy = lambda lo, la: np.c_[np.asarray(lo) * 111320 * math.cos(math.radians(40)), np.asarray(la) * 110950]
tree = cKDTree(xy(lon, lat))

# Resupply towns: northbound mile, name, level (2 full, 1 partial, 0 limited).
# Source: The Trek, "Appalachian Trail Resupply Points" (2026 mileages).
F, P, L = 2, 1, 0
TOWNS = [(31, 'Mountain Crossings', F), (52, 'Hiawassee (via Unicoi Gap)', F), (69, "Hiawassee (via Dicks Creek Gap)", F), (109, 'Franklin', F),
 (137, 'Nantahala Outdoor Center', F), (164, 'Fontana Village', P), (208, 'Gatlinburg', F), (242, 'Standing Bear Farm', P), (275, 'Hot Springs', F),
 (344, 'Erwin', F), (396, 'Mountain Harbour, US 19E', L), (423, 'Hampton', P), (471, 'Damascus', F), (520, 'Troutdale', L), (535, 'Marion', F),
 (556, 'Quarter Way Inn', F), (592, 'Bland', F), (610, "Trent's Grocery", P), (636, 'Pearisburg', F), (705, 'Catawba', P), (731, 'Daleville', F),
 (788, 'Glasgow', P), (810, 'Buena Vista', F), (865, 'Waynesboro, VA', F), (894, 'Loft Mountain', P), (919, 'Lewis Mountain', P), (927, 'Big Meadows', P),
 (935, 'Skyland', L), (945, 'Luray', F), (954, 'Elkwallow', P), (973, 'Front Royal', F), (1027, 'Harpers Ferry', L), (1058, 'Smithsburg', F),
 (1071, 'Waynesboro, PA', F), (1086, 'Fayetteville', F), (1106, 'Pine Grove Furnace', P), (1125, 'Boiling Springs', P), (1133, 'Carlisle / Mechanicsburg', F),
 (1150, 'Duncannon', P), (1195, 'Pine Grove', P), (1221, 'Port Clinton / Hamburg', F), (1262, 'Palmerton', F), (1282, 'Wind Gap', F),
 (1298, 'Delaware Water Gap', P), (1341, 'Port Jervis', F), (1350, 'Unionville', P), (1362, 'Vernon', F), (1374, 'Greenwood Lake', P),
 (1410, 'Fort Montgomery', P), (1416, 'Peekskill', F), (1452, 'Pawling', P), (1473, 'Kent', P), (1508, 'Salisbury', F), (1528, 'Great Barrington', F),
 (1558, 'Lee', F), (1577, 'Dalton', P), (1585, 'Cheshire', L), (1600, 'North Adams / Williamstown', F), (1618, 'Bennington', F),
 (1658, 'Manchester Center', F), (1708, 'Rutland', F), (1712, 'Killington', P), (1755, 'Hanover', F), (1808, 'North Woodstock / Lincoln', F),
 (1878, 'Gorham', F), (1951, 'Andover', P), (1977, 'Rangeley', F), (2009, 'Stratton', F), (2046, 'Caratunk', F), (2083, 'Monson', F), (2183, 'Abol Bridge', F)]

water = {}
def add(m, name, kind):
    k = round(m, 1)
    if k not in water: water[k] = [k, name, kind]

# Georgia Appalachian Trail Club water source list (2026)
for m, nm in [(1.6,'Davis Creek'),(2.3,'small stream'),(2.7,'Stover Creek'),(3.8,'Stover Creek'),(4.4,'Three Forks'),(5.2,'Long Creek Falls'),(7.9,'stream'),(8.4,'small stream'),
  (14.3,'Justus Creek'),(15.5,'Blackwell Creek'),(17.0,'Walden Creek'),(19.8,'stream'),(20.7,'Woody Gap'),(22.1,'spring'),(23.9,'Lance Creek'),(26.2,'Jarrard Gap'),(28.1,'Slaughter Creek'),
  (31.3,'Neel Gap'),(32.4,'Bull Gap'),(34.2,'Rock Top spring'),(35.6,'Baggs Creek Gap'),(38.2,'Hogpen Gap'),(43.1,'stream'),(45.2,'stream'),(47.8,'Chattahoochee Gap'),(49.4,'Rocky Knob'),
  (53.1,'stream'),(55.8,'stream'),(56.2,'Cheese Factory'),(59.8,'Steel Trap'),(62.8,'Sassafras Gap'),(63.7,'Addis Gap'),(68.1,'Moreland Gap'),(69.2,"Dick's Creek"),(70.3,'spring'),
  (73.3,'small stream'),(76.0,'piped spring'),(78.2,'Bly Gap')]: add(m, nm, 'stream')
# National Park Service, Shenandoah natural water sources on the A.T.
for m, nm in [(872.9,'stream'),(873.5,'Jarman Gap spring'),(890.5,'Doyles River Trail'),(894.8,'Ivy Creek'),(907.2,'Hightop box spring'),(909.8,'Swift Run Gap stream'),
  (912.7,'South River'),(932.9,'Crescent Rock stream'),(948.2,'Beahms Gap spring'),(952.9,'Elkwallow Gap'),(957.0,'Hogback'),(967.0,'Indian Run')]: add(m, nm, 'spring')
# every shelter: nearly all are sited by water
for s in T['shelters']:
    if 'water at' not in s['n']: add(s['m'], s['n'], 'shelter')
# real stream crossings: National Park Service A.T. bridges
for f in json.load(open(sys.argv[1] + '/bridges.json'))['features']:
    g = f.get('geometry')
    if not g: continue
    lo, la = g['coordinates'][:2]
    dist, i = tree.query(xy(lo, la)[0])
    if dist > 90: continue
    m = i * T['step'] / 1609.344
    nm = (f['properties'].get('Name') or 'stream').replace(' Foot Bridge', '').replace(' Footbridge', '').replace(' Bridge', '').strip()
    low = nm.lower()
    if any(w in low for w in ('brook', 'creek', 'run', 'river', 'stream', 'spring', 'branch', 'kill', 'hollow', 'pond')) and not any(w in low for w in ('road', 'highway', 'route', 'railroad', 'interstate', ' i-', 'us ')):
        if all(abs(m - k) > 0.25 for k in water): add(m, nm, 'stream')

W = sorted(water.values())
gaps = sorted(((b[0] - a[0], a[0], b[0]) for a, b in zip(W, W[1:])), reverse=True)[:4]
print('towns', len(TOWNS), 'water', len(W), 'longest dry gaps (mi, from, to):', [(round(g, 1), a, b) for g, a, b in gaps])
json.dump(dict(towns=TOWNS, water=W), open('data/logistics.json', 'w'), separators=(',', ':'))
