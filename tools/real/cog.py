"""Fast ranged reader for public cloud-optimised rasters: sample any raster at lon/lat points."""
import os,re,io,json,time,threading,math,struct
import numpy as np,requests,imagecodecs,tifffile
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer
import cv2
import logging;logging.getLogger('tifffile').setLevel(logging.CRITICAL)
_L=threading.local();STAT={'b':0,'n':0}
POOL=ThreadPoolExecutor(24)
def sess():
    if not hasattr(_L,'s'):
        _L.s=requests.Session()
    return _L.s
def rng(u,a,n):
    for t in range(6):
        try:
            r=sess().get(u,headers={'Range':f'bytes={a}-{a+n-1}'},timeout=60)
            if r.status_code in(200,206):
                STAT['b']+=len(r.content);STAT['n']+=1;return r.content
            if r.status_code in(403,404,416):return None
        except requests.RequestException:pass
        time.sleep(1.5**t*.5)
    raise IOError(u)
class RF(io.RawIOBase):
    def __init__(s,u):
        s.u=u;s.p=0;s.c={};r=sess().get(u,headers={'Range':'bytes=0-1'},timeout=60);s.n=int(r.headers['Content-Range'].split('/')[1])
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def read(s,n=-1):
        if n<0:n=s.n-s.p
        n=max(0,min(n,s.n-s.p));out=b'';B=262144
        while n>0:
            k=s.p//B
            if k not in s.c:s.c[k]=rng(s.u,k*B,B)
            a=s.p-k*B;d=s.c[k][a:a+n]
            if not d:break
            out+=d;s.p+=len(d);n-=len(d)
        return out
class Cog:
    def __init__(s,url,epsg=None,level=0,head=262144):
        s.url=url;h=rng(url,0,head)
        if h is None:raise FileNotFoundError(url)
        import struct as _st
        far=h[:2]==b'II' and h[2:4]==b'*\0' and _st.unpack('<I',h[4:8])[0]>len(h)
        for _ in range(4):
            try:
                tf=tifffile.TiffFile(RF(url) if far else io.BytesIO(h));pg=tf.pages[level] if level else tf.pages[0]
                p0=tf.pages[0]
                s.off=np.array(pg.dataoffsets);s.cnt=np.array(pg.databytecounts)
                if len(s.off)<2:raise ValueError
                sc=p0.tags['ModelPixelScaleTag'].value;tp=p0.tags['ModelTiepointTag'].value;break
            except Exception:
                head*=4;h=rng(url,0,head)
        else:raise IOError('head '+url)
        s.k=p0.shape[0]/pg.shape[0]
        s.sx=sc[0]*s.k;s.sy=sc[1]*s.k;s.x0=tp[3];s.y0=tp[4];s.H,s.W=pg.shape[:2];s.bh,s.bw=(pg.tilelength,pg.tilewidth) if pg.is_tiled else (pg.rowsperstrip,pg.shape[1])
        s.nb=pg.shape[2] if len(pg.shape)>2 else 1
        s.nd=p0.tags['GDAL_NODATA'].value if 'GDAL_NODATA' in p0.tags else None
        s.dec=pg.decode;s.jt=pg.jpegtables;s.dt=pg.dtype;s.comp=pg.compression
        s.nx=(s.W+s.bw-1)//s.bw
        g=p0.geotiff_tags;s.epsg=epsg or g.get('ProjectedCSTypeGeoKey') or g.get('GeographicTypeGeoKey');s.epsg=int(s.epsg)
        s.tr=None if s.epsg in(4326,4269) else Transformer.from_crs(4326 if s.epsg!=0 else 4269,s.epsg,always_xy=True)
        s.cache={}
    def block(s,i):
        if s.cnt[i]==0:return None
        b=rng(s.url,int(s.off[i]),int(s.cnt[i]))
        a,_,_=s.dec(b,i,jpegtables=s.jt) if s.jt else s.dec(b,i)
        if a is None:return None
        return a.reshape(a.shape[-3:]) if a.ndim>3 else a
    def px(s,lon,lat):
        x,y=(lon,lat) if s.tr is None else s.tr.transform(lon,lat)
        return (np.asarray(x)-s.x0)/s.sx-.5,(s.y0-np.asarray(y))/s.sy-.5
    def sample(s,lon,lat,near=False):
        """bilinear; NaN outside or no data. returns (n,) or (n,bands)"""
        x,y=s.px(lon,lat);n=len(x);nb=s.nb
        out=np.full((n,nb),np.nan,np.float32)
        ok=(x>=0)&(y>=0)&(x<s.W-1)&(y<s.H-1);ids=np.where(ok)[0]
        if not len(ids):return out[:,0] if nb==1 else out
        x=x[ids];y=y[ids]
        if near:x=np.round(x);y=np.round(y)
        ix=np.floor(x).astype(np.int64);iy=np.floor(y).astype(np.int64);fx=(x-ix).astype(np.float32);fy=(y-iy).astype(np.float32)
        need=np.unique(np.concatenate([(iy+b)//s.bh*s.nx+(ix+a)//s.bw for a in(0,1) for b in(0,1)]))
        miss=[int(k) for k in need if int(k) not in s.cache]
        for k,a in zip(miss,POOL.map(s.block,miss)):s.cache[k]=a
        acc=np.zeros((len(ids),nb),np.float32);bad=np.zeros(len(ids),bool)
        for a in(0,1):
            for b in(0,1):
                if near and(a or b):continue
                w=(fx if a else 1-fx)*(fy if b else 1-fy)
                X=ix+a;Y=iy+b;K=Y//s.bh*s.nx+X//s.bw;o=np.argsort(K,kind='stable');ks=K[o];st=np.r_[0,np.where(np.diff(ks))[0]+1,len(ks)]
                v=np.full((len(ids),nb),np.nan,np.float32)
                for q in range(len(st)-1):
                    ii=o[st[q]:st[q+1]];B=s.cache.get(int(ks[st[q]]))
                    if B is None:continue
                    t=B[Y[ii]%s.bh,X[ii]%s.bw];v[ii]=t.reshape(len(ii),nb)
                if s.nd is not None:v[v==np.float32(s.nd)]=np.nan
                if s.dt.kind=='f':v[v<-1000]=np.nan
                z=w<1e-6;v[z]=0;acc+=v*w[:,None]
        out[ids]=acc
        return out[:,0] if nb==1 else out
