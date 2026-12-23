"""streams (3DHP/NHD) and water bodies crossed by or beside the trail"""
import sys,json,requests,time,numpy as np
LAY=int(sys.argv[1])
from concurrent.futures import ThreadPoolExecutor
z=np.load('align.npz');P,arc=z['P'],z['arc'];STEP=4000.
def get(a):
    s=np.arange(a,min(a+STEP,arc[-1])+1,25.);lo=np.interp(s,arc,P[:,0]);la=np.interp(s,arc,P[:,1]);out={}
    for lay,buf in (((50,12),) if LAY==50 else ((60,60),)):
        d=dict(geometry=json.dumps({"paths":[[[float(x),float(y)] for x,y in zip(lo,la)]],"spatialReference":{"wkid":4326}}),geometryType='esriGeometryPolyline',inSR=4326,outSR=4326,distance=buf,units='esriSRUnit_Meter',spatialRel='esriSpatialRelIntersects',outFields='*',returnGeometry='true',geometryPrecision=6,f='geojson')
        for t in range(6):
            try:
                j=requests.post(f'https://hydro.nationalmap.gov/arcgis/rest/services/3DHP_all/MapServer/{lay}/query',data=d,timeout=120).json();out[lay]=j['features'];break
            except Exception as e:err=repr(e)[:100];time.sleep(3*t+1)
        else:print('fail',a,lay,err,flush=True);out[lay]=[]
    return out
R={LAY:{}}
J=list(np.arange(0,arc[-1],STEP))
with ThreadPoolExecutor(4) as ex:
    for i,o in enumerate(ex.map(get,J)):
        for l in o:
            for f in o[l]:R[l][f['properties'].get('objectid') or f.get('id') or json.dumps(f['geometry'])[:80]]=f
        if i%150==0:print(i,len(J),len(R[LAY]),flush=True)
json.dump(list(R[LAY].values()),open('flow.json' if LAY==50 else 'wb.json','w'));print('done',len(R[LAY]))
