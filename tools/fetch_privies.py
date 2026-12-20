#!/usr/bin/env python3
"""Download the official A.T. privy inventory (ATC/NPS ANST_Facilities layer 3) as [lat, lon, name, status].
Usage: python3 -I tools/fetch_privies.py OUT.json
Snapping to trail miles needs the game's route: load index.html?test and, for each privy, find the nearest
__game.D.latAt/lonAt sample (every 15 m). src/privies.js holds the result (SHELTER_PRIVY + PRIVIES)."""
import json, sys, urllib.request
u = ('https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/ANST_Facilities/FeatureServer/3/query'
     '?where=1%3D1&outFields=Name,Status&outSR=4326&f=geojson&resultRecordCount=5000')
f = json.load(urllib.request.urlopen(u, timeout=120))['features']
out = [[round(x['geometry']['coordinates'][1], 6), round(x['geometry']['coordinates'][0], 6), x['properties']['Name'].strip(), x['properties']['Status']] for x in f if x.get('geometry')]
json.dump(out, open(sys.argv[1], 'w')); print(len(out), 'privies')
