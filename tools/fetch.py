#!/usr/bin/env python3
"""Step 1: download the public source data into CACHE_DIR.
Usage: python3 -I tools/fetch.py CACHE_DIR"""
import json, os, shutil, subprocess, sys, tempfile, urllib.request
C = sys.argv[1]
os.makedirs(C + "/states", exist_ok=True)
B='https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/'
def get(path,extra=''):
    out=[];off=0
    while True:
        u=B+path+f'/query?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultOffset={off}&resultRecordCount=1000{extra}'
        d=json.load(urllib.request.urlopen(u,timeout=120))
        out+=d['features'];off+=len(d['features'])
        if not d['features'] or not (d.get('exceededTransferLimit') or d.get('properties',{}).get('exceededTransferLimit')):break
    return out
for name,path,ex in [('miles','MilePointsFromSpringer/FeatureServer/0',''),('center','ANST_Centerline/FeatureServer/0',''),('shel','ANST_Facilities/FeatureServer/4',''),('vistas','ANST_Facilities/FeatureServer/5','')]:
    f=get(path,ex);json.dump(f,open(C+'/'+name+'.json','w'));print(name,len(f),list(f[0]['properties'])[:14])
def save(url, fn):
    req = urllib.request.Request(url, headers={'User-Agent': 'curl/8.5.0', 'Accept': 'text/html,*/*'})
    open(C + '/' + fn, 'wb').write(urllib.request.urlopen(req, timeout=120).read())
save('https://tnlandforms.us/at/', 'at.html')
repo = tempfile.mkdtemp()
subprocess.run(['git', 'clone', '-q', '--depth', '1', 'https://github.com/jalbertbowden/appalachian-trail-data', repo], check=True)
for e in ('shp', 'shx', 'dbf'):
    shutil.copy(f'{repo}/us-base-data/states.{e}', f'{C}/states/states.{e}')
