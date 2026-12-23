"""Feather moss (the bright carpet of the high Smokies): a tiling picture grown frond by frond, no scan needed.
usage: fernmoss.py <assets/gen>   -> fernmoss-{512,1024}-c.webp (colour only: its brightness is its height)"""
import sys,math,numpy as np,cv2,cairocffi as C
N=2048;R=np.random.default_rng(7);col=C.ImageSurface(C.FORMAT_ARGB32,N,N);hei=C.ImageSurface(C.FORMAT_ARGB32,N,N);c=C.Context(col);h=C.Context(hei)
c.set_source_rgb(.035,.05,.012);c.paint();h.set_source_rgb(0,0,0);h.paint()
# cushions: low, wide swellings that decide which fronds are high (bright) and which lie in the dark between
yy,xx=np.mgrid[0:256,0:256]/256.;cush=np.zeros((256,256))
for i in range(34):
    a,b,r=R.random(),R.random(),R.uniform(.07,.16);d=np.hypot((xx-a+.5)%1-.5,(yy-b+.5)%1-.5)/r;cush=np.maximum(cush,np.clip(1-d*d,0,1)**.6*R.uniform(.6,1))
hv=lambda x,y:cush[int(y/N*256)%256,int(x/N*256)%256]
F=[]
for i in range(15000):
    x,y=R.random()*N,R.random()*N;F.append((hv(x,y)*.75+R.random()*.5,x,y))
F.sort()
def frond(g,x,y,a,l,w,cols,lw):
    """a stem with leaflets that shorten toward the tip"""
    n=13;bend=R.uniform(-.5,.5);px,py=x,y;an=a
    for k in range(n):
        t=k/(n-1);an+=bend/n;qx,qy=px+math.cos(an)*l/n,py+math.sin(an)*l/n;s=w*math.sin(math.pi*min(1,.18+t*.86))**.8;u=cols(t);g.set_source_rgb(*u);g.set_line_width(lw*(1.15-.5*t))
        for sd in(-1,1):
            b=an+sd*(1.05-.35*t);g.move_to(px,py);g.line_to(px+math.cos(b)*s,py+math.sin(b)*s);g.stroke()
        g.set_line_width(lw*.8);g.move_to(px,py);g.line_to(qx,qy);g.stroke();px,py=qx,qy
for g in(c,h):g.set_line_cap(C.LINE_CAP_ROUND)
for e,x,y in F:
    a=R.random()*6.283;l=R.uniform(58,120);w=R.uniform(13,21);v=min(1,e/1.15);q=R.random();st=R.bit_generator.state
    dark=np.array([.10,.17,.03]);mid=np.array([.33,.45,.075]) if q>.25 else np.array([.24,.40,.08]);tip=np.array([.66,.74,.17]) if q<.8 else np.array([.74,.72,.2])
    k=.28+.72*v**1.2;cc=lambda t:tuple((dark*(1-t)+mid*t if t<.55 else mid+(tip-mid)*((t-.55)/.45))*k)
    ch=lambda t:(min(1,v*.8+.2*t),)*3
    for ox in(-N,0,N):
        for oy in(-N,0,N):
            X,Y=x+ox,y+oy
            if -130<X<N+130 and -130<Y<N+130:
                R.bit_generator.state=st;frond(c,X,Y,a,l,w,cc,5.2);R.bit_generator.state=st;frond(h,X,Y,a,l,w,ch,6.4)
    R.bit_generator.state=st;R.random()
A=np.frombuffer(col.get_data(),np.uint8).reshape(N,N,4)[...,:3].copy();H=np.frombuffer(hei.get_data(),np.uint8).reshape(N,N,4)[...,1].astype(np.float32)/255
wrap=lambda m,s:cv2.GaussianBlur(cv2.copyMakeBorder(m,64,64,64,64,cv2.BORDER_WRAP),(0,0),s)[64:-64,64:-64]
ao=np.clip(1-(wrap(H,14)-H)*1.5,.45,1.15);A=np.clip(A*ao[...,None],0,255).astype(np.uint8)
for s in(512,1024):cv2.imwrite(f'{sys.argv[1]}/fernmoss-{s}-c.webp',cv2.resize(A,(s,s),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84])
