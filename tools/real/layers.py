import json,sys,urllib.request,urllib.parse
B='https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/'
def get(p):
    out=[];off=0
    while 1:
        u=B+p+f'/query?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultOffset={off}&resultRecordCount=1000&returnZ=true'
        d=json.load(urllib.request.urlopen(u,timeout=180));out+=d['features'];off+=len(d['features'])
        if not d['features'] or not(d.get('exceededTransferLimit') or d.get('properties',{}).get('exceededTransferLimit')):break
    return out
L=dict(center='ANST_Centerline/FeatureServer/0',helene='APPA_HeleneStatusCenterline/FeatureServer/0',bridges='ANST_Facilities/FeatureServer/0',camps='ANST_Facilities/FeatureServer/1',parking='ANST_Facilities/FeatureServer/2',privies='ANST_Facilities/FeatureServer/3',shel='ANST_Facilities/FeatureServer/4',vistas='ANST_Facilities/FeatureServer/5',side='ANST_Facilities/FeatureServer/6',tread='ANST_Facilities/FeatureServer/7',miles='MilePointsFromSpringer/FeatureServer/0',bld='ANST_Administrative_Features/FeatureServer/0',land='ANST_Administrative_Features/FeatureServer/4',roads='ANST_Administrative_Features/FeatureServer/3')
for n,p in L.items():
    try:
        f=get(p);json.dump(f,open(n+'.json','w'));print(n,len(f),{k:v for k,v in f[len(f)//2]['properties'].items() if v not in(None,'',' ',0)} if f else '')
    except Exception as e:print(n,'ERR',e)
