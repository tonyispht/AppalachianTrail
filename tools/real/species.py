import json,requests,time,numpy as np
from concurrent.futures import ThreadPoolExecutor
z=np.load('align.npz');P,arc=z['P'],z['arc'];s=np.arange(0,arc[-1],200.);lo=np.interp(s,arc,P[:,0]);la=np.interp(s,arc,P[:,1])
SP='American_basswood American_beech American_mountain_ash ash_spp Balsam_fir bigtooth_aspen black_cherry black_locust black_oak black_spruce blackgum buckeye_spp Carolina_hemlock chestnut_oak cucumbertree eastern_hemlock eastern_redcedar eastern_white_pine Fraser_fir Fraser_magnolia gray_birch hickory_spp pignut_hickory northern_red_oak northern_white_cedar paper_birch pitch_pine quaking_aspen red_maple red_pine red_spruce sassafras scarlet_oak shortleaf_pine sugar_maple sweet_birch Table_Mountain_pine Virginia_pine white_ash white_oak yellow_birch yellow_buckeye yellow_poplar'.split()
B='https://imagery.geoplatform.gov/iipp/rest/services/Vegetation/USFS_EDW_FHP_TreeSpeciesMetrics_BasalArea/ImageServer/getSamples'
import os
os.makedirs('sp',exist_ok=True)
def q(url,a,var=None):
    fn=f"sp/{var or url.split('_')[-2]}_{a}.npy"
    if os.path.exists(fn):return a,var,np.load(fn)
    r=q0(url,a,var)
    if not np.isnan(r[2]).any():np.save(fn,r[2])
    return r
def q0(url,a,var=None):
    pts=[[round(float(x),6),round(float(y),6)] for x,y in zip(lo[a:a+200],la[a:a+200])];d=dict(geometry=json.dumps({"points":pts,"spatialReference":{"wkid":4326}}),geometryType='esriGeometryMultipoint',returnFirstValueOnly='false' if var else 'true',interpolation='RSP_NearestNeighbor',sampleCount=1000,f='json')
    if var:d['mosaicRule']=json.dumps({"mosaicMethod":"esriMosaicNone","multidimensionalDefinition":[{"variableName":var,"dimensionName":"year","values":[2002]}]})
    out=np.zeros(len(pts));r_=None
    for t in range(12):
        try:
            r_=requests.post(url,data=d,timeout=25);j=r_.json()
            if j.get('error',{}).get('code')==400:return a,var,out
            for x in j['samples']:
                try:v=float(x['value'].split()[0])
                except:continue
                if v<60000:out[x['locationId']]=max(out[x['locationId']],v)
            return a,var,out
        except Exception as e:err=repr(e)[:60];time.sleep(2)
    print('fail',a,var,err);return a,var,out*np.nan
jobs=[(B,a,v) for v in SP for a in range(0,len(s),200)]+[(f'https://lfps.usgs.gov/arcgis/rest/services/Landfire_LF2024/LF2024_{k}_CONUS/ImageServer/getSamples',a,None) for k in() for a in range(0,len(s),200)]
A=np.zeros((len(SP)+2,len(s)),np.float32);t0=time.time()
with ThreadPoolExecutor(4) as ex:
    for i,(j,r) in enumerate(zip(jobs,ex.map(lambda j:q(*j),jobs))):
        k=SP.index(j[2]) if j[2] else len(SP)+('EVH' in j[0]);A[k,r[0]:r[0]+len(r[2])]=r[2]
        if i%300==0:print(i,len(jobs),round(time.time()-t0),flush=True)
np.savez('species.npz',s=s,A=A,names=SP+['EVT','EVH'])
e=requests.get('https://lfps.usgs.gov/arcgis/rest/services/Landfire_LF2024/LF2024_EVT_CONUS/ImageServer/rasterAttributeTable?f=json',timeout=100).json();json.dump(e,open('evt_rat.json','w'))
