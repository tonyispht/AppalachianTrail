import urllib.request,urllib.parse,re,json
from concurrent.futures import ThreadPoolExecutor
B='https://prd-tnm.s3.amazonaws.com/?list-type=2&'
def ls(prefix,delim=None):
    tok=None;keys=[];pre=[]
    while 1:
        u=B+'prefix='+urllib.parse.quote(prefix)+(('&delimiter='+delim) if delim else '')+(('&continuation-token='+urllib.parse.quote(tok,safe='')) if tok else '')
        x=urllib.request.urlopen(u,timeout=60).read().decode()
        keys+=re.findall('<Key>([^<]*)',x);pre+=re.findall('<CommonPrefixes><Prefix>([^<]*)',x)
        m=re.search('<NextContinuationToken>([^<]*)',x)
        if not m:break
        tok=m.group(1)
    return keys,pre
_,p=ls('StagedProducts/Elevation/1m/Projects/','/')
print(len(p))
st=[q for q in p if re.search(r'/(GA|NC|TN|VA|WV|MD|PA|NJ|NY|CT|MA|VT|NH|ME|ME_|New|South|FEMA|USGS|SC|DC|DE|KY|Northeast|Eastern|CT_|NRCS)[_A-Za-z0-9]*',q)]
print(len(st))
def f(q):
    k,_=ls(q+'TIFF/');return [x for x in k if x.endswith('.tif')]
with ThreadPoolExecutor(24) as ex: r=[y for x in ex.map(f,st) for y in x]
print(len(r),r[:3],r[-2:]);json.dump(r,open('tiles1m.json','w'))
