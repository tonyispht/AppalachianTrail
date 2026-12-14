#!/usr/bin/env python3
"""Build data/*.bin + data/trail.json from free public sources.
Usage: python3 -I tools/build_data.py CACHE_DIR REPO_DIR
CACHE_DIR must hold: at.html (tnlandforms.us/at), miles.json/center.json/shel.json/vistas.json
(NPS ArcGIS layers), states/states.shp, path.pkl (chained centerline); tiles are cached there."""
import sys, os, re, html, json, math, gzip, pickle, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, cv2, shapefile
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d

C, REPO = sys.argv[1], sys.argv[2]
MI = 1609.344
TOTAL = 2197.9          # 2026 A.T. Thru-Hikers' Companion
STEP = 20.0
KY = 110950.0

# ---------- route ----------
P = pickle.load(open(f'{C}/path.pkl', 'rb'))              # lon,lat
def xy(a):                                                 # rough metric, only for nearest search
    a = np.atleast_2d(a)
    return np.c_[a[:, 0] * math.cos(math.radians(40)) * 111320, a[:, 1] * KY]
seg = np.hypot(np.diff(P[:, 0]) * 111320 * np.cos(np.radians(P[:-1, 1])), np.diff(P[:, 1]) * KY)
keep = np.r_[True, seg > 0.01]
P = P[keep]
seg = np.hypot(np.diff(P[:, 0]) * 111320 * np.cos(np.radians(P[:-1, 1])), np.diff(P[:, 1]) * KY)
arc = np.r_[0, np.cumsum(seg)]                             # GPS metres from Springer
# the source line ends in a knot of repeated points on the Katahdin summit: cut at first arrival
summit = np.hypot((P[:, 0] - P[-1, 0]) * 77500, (P[:, 1] - P[-1, 1]) * KY)
end = int(np.argmax((summit < 8) & (arc > 2100 * MI)))
P, seg, arc = P[:end + 1], seg[:end], arc[:end + 1]
dense_s = np.arange(0, arc[-1], 10.0)
dense = np.c_[np.interp(dense_s, arc, P[:, 0]), np.interp(dense_s, arc, P[:, 1])]
tree = cKDTree(xy(dense))
def snap(lon, lat):
    d, i = tree.query(xy([lon, lat])[0])
    return dense_s[i], d

# ---------- shelters (published miles) ----------
page = open(f'{C}/at.html').read()
rows = []
for r in re.findall(r'<tr[^>]*>(.*?)</tr>', page, re.S):
    c = [html.unescape(re.sub('<[^>]+>', '', x)).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)]
    if len(c) >= 6 and c[0] != 'Shelter': rows.append(c)
CLOSED = ('Overmountain', 'Watauga Lake', 'Antietam', 'Lula Tye', 'Cherry Gap', 'Cloudland')
SKIP = ('Black Gap', 'Carter Gap Shelter (old)', 'Hermit Lake Shelter (2 of 2)')
shelters, closed = [], []
for name, mile, nxt, elev, county, state in (c[:6] for c in rows):
    if name.startswith(SKIP): continue
    name = re.sub(r'\s+X$', '', name).replace(' (new)', '').replace(' (1 of 2)', '')
    if name.startswith(CLOSED): closed.append(name); continue
    shelters.append(dict(n=name, m=float(mile), e=int(elev.rstrip("'")), st=state,
                         off=1 if nxt == 'off' else 0))
shelters.sort(key=lambda s: s['m'])

# calibrate published mile -> GPS arc using NPS shelter positions
def norm(n):
    n = n.lower().replace('mountain', 'mtn').replace('mount ', 'mt ').replace('.', '')
    n = re.sub(r'\b(shelter|shelters|lean-to|lean-tos|hut|campsite|cabin|lodge|the|\d)\b', ' ', n)
    return re.sub(r'[^a-z]', '', n)
nps = {}
for f in json.load(open(f'{C}/shel.json')):
    g = f.get('geometry')
    if g: nps.setdefault(norm(f['properties']['Name'] or ''), g['coordinates'][:2])
anchors = []
for s in shelters:
    k = norm(s['n'])
    if k in nps:
        a, d = snap(*nps[k])
        if d < 700 and abs(a / MI - s['m'] * arc[-1] / MI / TOTAL) < 25: anchors.append((s['m'], a / MI, s['n']))
anchors.sort()
# drop anchors that disagree with their neighbours
ratio = np.array([g - p for p, g, _ in anchors])
med = np.array([np.median(ratio[max(0, i - 4):i + 5]) for i in range(len(ratio))])
good = [a for a, r, m in zip(anchors, ratio, med) if abs(r - m) < 1.5]
am, ag = [0.0], [0.0]
for p, g, _ in good:
    if p > am[-1] + 0.05 and g > ag[-1] + 0.02: am.append(p); ag.append(g)
am.append(TOTAL); ag.append(arc[-1] / MI)
print('shelters', len(shelters), 'closed', closed, 'anchors', len(am), 'max |gps-published| mi', max(abs(np.array(am) - np.array(ag))))
def mile_to_arc(m): return np.interp(m, am, ag) * MI
def arc_to_mile(a): return np.interp(a / MI, ag, am)

# ---------- samples every 20 m of published distance ----------
N = int(math.ceil(TOTAL * MI / STEP)) + 1
smile = np.minimum(np.arange(N) * STEP / MI, TOTAL)
sa = mile_to_arc(smile)
lon = np.interp(sa, arc, P[:, 0]); lat = np.interp(sa, arc, P[:, 1])
lon = gaussian_filter1d(lon, 1.0); lat = gaussian_filter1d(lat, 1.0)

# ---------- elevation tiles (terrarium) ----------
def tile_xy(lon, lat, z):
    n = 2 ** z
    x = (np.asarray(lon) + 180) / 360 * n
    y = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n
    return x, y
os.makedirs(f'{C}/tiles', exist_ok=True)
cache = {}
def fetch(k):
    z, x, y = k
    fn = f'{C}/tiles/{z}_{x}_{y}.png'
    if not os.path.exists(fn):
        for t in range(4):
            try:
                b = urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', timeout=60).read()
                open(fn + '.tmp', 'wb').write(b); os.replace(fn + '.tmp', fn); break
            except Exception:
                if t == 3: raise
def load(k):
    im = cv2.imread(f'{C}/tiles/{k[0]}_{k[1]}_{k[2]}.png', cv2.IMREAD_COLOR)
    b, g, r = (im[:, :, i].astype(np.float32) for i in range(3))
    return r * 256 + g + b / 256 - 32768
def sample(lons, lats, z):
    x, y = tile_xy(lons, lats, z)
    px, py = x * 256 - 0.5, y * 256 - 0.5
    x0, y0 = np.floor(px).astype(np.int64), np.floor(py).astype(np.int64)
    fx, fy = px - x0, py - y0
    def pix(ix, iy):
        out = np.zeros(ix.shape, np.float32)
        key = (ix // 256) * 100000 + iy // 256
        order = np.argsort(key, kind='stable')
        u, start = np.unique(key[order], return_index=True)
        need = [(z, int(k // 100000), int(k % 100000)) for k in u]
        with ThreadPoolExecutor(16) as ex: list(ex.map(fetch, need))
        ends = np.r_[start[1:], len(order)]
        for k, s, e in zip(need, start, ends):
            if k not in cache:
                if len(cache) > 500: cache.clear()
                cache[k] = load(k)
            ids = order[s:e]
            out[ids] = cache[k][iy[ids] % 256, ix[ids] % 256]
        return out
    a, b, c, d = pix(x0, y0), pix(x0 + 1, y0), pix(x0, y0 + 1), pix(x0 + 1, y0 + 1)
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

ele = sample(lon, lat, 13)
ele = np.maximum(ele.astype(np.float64), 37.0)     # bridges: DEM there is the river bed
ele = gaussian_filter1d(ele, 1.5)
d = np.diff(ele)
print('samples', N, 'elev m', ele.min(), ele.max(), 'gain ft', d[d > 0].sum() * 3.28084, 'p99 grade', np.percentile(abs(d) / STEP, 99))
errs = [ele[int(s['m'] * MI / STEP)] * 3.28084 - s['e'] for s in shelters if not s['off']]
print('shelter elev diff ft: median', np.median(np.abs(errs)), 'p90', np.percentile(np.abs(errs), 90))

# ---------- terrain corridors ----------
def corridor(name, dlat, dlon, T, radius, z, quant):
    ix = np.floor(lon / (dlon * T)).astype(int); iy = np.floor(lat / (dlat * T)).astype(int)
    want = set()
    rx, ry = int(radius / (dlon * T * 85000)) + 1, int(radius / (dlat * T * KY)) + 1
    for i in range(0, N, 25):
        cx, cy = lon[i] / (dlon * T), lat[i] / (dlat * T)
        for a in range(-rx, rx + 1):
            for b in range(-ry, ry + 1):
                tx, ty = ix[i] + a, iy[i] + b
                dx = max(tx - cx, 0, cx - tx - 1) * dlon * T * 85000
                dy = max(ty - cy, 0, cy - ty - 1) * dlat * T * KY
                if dx * dx + dy * dy <= radius * radius: want.add((int(tx), int(ty)))
    want = sorted(want, key=lambda t: (t[1], t[0]))
    o = np.arange(T)
    gx, gy = np.meshgrid(o, o)
    lons = np.concatenate([((t[0] * T + gx) * dlon).ravel() for t in want])
    lats = np.concatenate([((t[1] * T + gy) * dlat).ravel() for t in want])
    h = np.round(sample(lons, lats, z) / quant).astype(np.int16).reshape(len(want), T, T)
    # 2-D prediction residuals compress well
    r = h.astype(np.int32)
    pred = np.zeros_like(r)
    pred[:, 0, 1:] = r[:, 0, :-1]; pred[:, 1:, 0] = r[:, :-1, 0]
    pred[:, 1:, 1:] = r[:, 1:, :-1] + r[:, :-1, 1:] - r[:, :-1, :-1]
    res = (r - pred).astype(np.int16).ravel()
    zz = ((res.astype(np.int32) << 1) ^ (res.astype(np.int32) >> 15)).astype(np.uint16)
    planes = np.concatenate([(zz & 255).astype(np.uint8), (zz >> 8).astype(np.uint8)])
    blob = gzip.compress(planes.tobytes(), 9)
    head = np.array([len(want)] + [v for t in want for v in t], np.int32).tobytes()
    open(f'{REPO}/data/{name}.bin', 'wb').write(gzip.compress(head, 9) + b'')
    open(f'{REPO}/data/{name}.dat', 'wb').write(blob)
    print(name, 'tiles', len(want), 'cells', h.size, 'bytes', len(blob))
    return dict(dlat=dlat, dlon=dlon, T=T, q=quant)

near = corridor('near', 0.0010, 0.0013, 32, 2200, 12, 1.0)
far = corridor('far', 0.0060, 0.0080, 16, 32000, 9, 6.0)

# ---------- path file ----------
def zz16(v):
    d = np.diff(v, prepend=0).astype(np.int32)
    return d
ilat = np.round(lat * 1e6).astype(np.int64); ilon = np.round(lon * 1e6).astype(np.int64); ie = np.round(ele * 10).astype(np.int64)
base = [int(ilat[0]), int(ilon[0]), int(ie[0])]
arrs = [np.diff(a, prepend=a[0]).astype(np.int16) for a in (ilat, ilon, ie)]
open(f'{REPO}/data/path.dat', 'wb').write(gzip.compress(b''.join(a.tobytes() for a in arrs), 9))

# ---------- states, vistas, landmarks ----------
sf = shapefile.Reader(f'{C}/states/states.shp')
names = [f[0] for f in sf.fields[1:]]
polys = []
WANT = {'Georgia': 'GA', 'North Carolina': 'NC', 'Tennessee': 'TN', 'Virginia': 'VA', 'West Virginia': 'WV', 'Maryland': 'MD',
        'Pennsylvania': 'PA', 'New Jersey': 'NJ', 'New York': 'NY', 'Connecticut': 'CT', 'Massachusetts': 'MA', 'Vermont': 'VT',
        'New Hampshire': 'NH', 'Maine': 'ME'}
from matplotlib.path import Path as MPath
for sr in sf.iterShapeRecords():
    rec = [str(v) for v in sr.record]
    ab = next((WANT[v] for v in rec if v in WANT), None)
    if not ab: continue
    pts = sr.shape.points; parts = list(sr.shape.parts) + [len(pts)]
    for a, b in zip(parts, parts[1:]): polys.append((ab, MPath(pts[a:b])))
idx = np.arange(0, N, 10)
q = np.c_[lon[idx], lat[idx]]
st = np.array([''] * len(idx), dtype=object)
for ab, p in polys: st[p.contains_points(q) & (st == '')] = ab
states = []
for i, s in zip(idx, st):
    if s and (not states or states[-1][1] != s): states.append([round(float(smile[i]), 1), s])
# remove flicker along the NC/TN and other border ridges
states = [x for i, x in enumerate(states) if i + 1 >= len(states) or states[i + 1][0] - x[0] > 0.8 or x[1] in ('WV', 'TN', 'NC')]
merged = []
for m, s in states:
    if not merged or merged[-1][1] != s: merged.append([m, s])

vist = []
for f in json.load(open(f'{C}/vistas.json')):
    g = f.get('geometry'); p = f['properties']
    if not g: continue
    a, dist = snap(*g['coordinates'][:2])
    if dist > 120: continue
    nm = (p.get('Name') or '').strip()
    nm = re.sub(r'\s*\([A-Z]{2}\)', '', nm)
    L, R = p.get('Left_Beari'), p.get('Right_Bear')
    vist.append((round(float(arc_to_mile(a)), 2), nm, L or 0, R or 0))
vist.sort()
out_v = []
for v in vist:
    if not out_v or v[0] - out_v[-1][0] >= 0.25: out_v.append(v)

LM = [('Springer Mountain', 34.6266, -84.1938), ('Blood Mountain', 34.7398, -83.9370), ('Kuwohi (Clingmans Dome)', 35.5628, -83.4985),
      ('Max Patch', 35.7970, -82.9566), ('Roan High Knob', 36.1064, -82.1221), ('Grayson Highlands', 36.6340, -81.5090),
      ('McAfee Knob', 37.3925, -80.0366), ('Harpers Ferry', 39.3243, -77.7311), ('Bear Mountain', 41.3125, -73.9887),
      ('Mount Greylock', 42.6375, -73.1660), ('Killington Peak area', 43.6045, -72.8201), ('Mount Moosilauke', 44.0246, -71.8309),
      ('Mount Lafayette', 44.1607, -71.6444), ('Mount Washington', 44.2705, -71.3033), ('Saddleback Mountain', 44.9366, -70.5046),
      ('Mount Katahdin', 45.9043, -68.9213)]
lms = []
for nm, la, lo in LM:
    a, dist = snap(lo, la)
    if dist < 600: lms.append((round(float(arc_to_mile(a)), 1), nm))
    else: print('landmark dropped', nm, dist)
print('states', merged); print('landmarks', lms); print('vistas', len(out_v))

json.dump(dict(total=TOTAL, step=STEP, n=N, base=base, near=near, far=far, shelters=shelters, states=merged,
               vistas=out_v, landmarks=sorted(lms)), open(f'{REPO}/data/trail.json', 'w'), separators=(',', ':'))
