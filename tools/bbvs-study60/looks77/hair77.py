# hair77.py : lays the locks along the outline the pictures show, over the shoulders and down the back
import sys; sys.path[:0]=['/home/claude/n3/m4']
from shell77 import *
from hairpack import describe as describe_
BARE=None
CAP=None
def over(P,gap=.0030,low=None):
    """a lock that has come out of the hair on the head stays on top of it"""
    if CAP is None: return P
    t,X,N=CAP; P=np.array(P); d,j=t.query(P,k=6); w=1/(d+1e-3); w/=w.sum(1,keepdims=True); q=(X[j]*w[...,None]).sum(1); n=(N[j]*w[...,None]).sum(1); n/=np.maximum(1e-9,np.linalg.norm(n,axis=1,keepdims=True)); s=((P-q)*n).sum(1); near=d[:,0]<.045; out=np.where((s>.0015)&near)[0]
    if len(out)==0: return P
    k=np.arange(len(P))>=out[0]; go=np.where(k&near,np.maximum(0,gap-s),0); go=np.maximum(go,np.convolve(np.pad(go,2,'edge'),[.1,.2,.4,.2,.1],'valid')*k); return P+n*go[:,None]
def describe(G,L,*a,**k):
    """no lock starts on the open face or lies across it"""
    if BARE is None: return describe_(G,L,*a,**k)
    t,near=BARE; o=[]
    for l in L:
        P=np.asarray(l['rest']); u=np.linspace(0,len(P)-1,19); i=np.minimum(u.astype(int),len(P)-2); f=(u-i)[:,None]; d,_=t.query(P[i]*(1-f)+P[i+1]*f); bad=d<near+.30*l['w']
        if not (bad[:9].any() or bad.sum()>3): o.append(l)
    print('locks over the open face left out',len(L)-len(o)); return describe_(G,o,*a,**k)
class Env:
    """how far the hair reaches, per height, in metres from the head joint"""
    def __init__(s,gv,M,loc,zc=None):
        S=gv.S; by=gv.by['front']; ok,X,Z=spanrows(gv,M); r=np.where(ok)[0]; g=lambda x,y,z:loc(np.column_stack([x,y,z])); y=(by-r)/U; L=g(X[r,0],y,Z[r,0]); H=g(X[r,1],y,Z[r,1]); f=lambda a:np.convolve(np.pad(a,15,'edge'),np.ones(31)/31,'valid'); s.y=L[::-1,1]; s.a=f(np.maximum(np.abs(L[:,0]),np.abs(H[:,0])))[::-1]; s.zb=f(L[:,2])[::-1]; s.zf=f(H[:,2])[::-1]; s.top,s.end=s.y.max(),s.y.min(); s.zc=float(np.median((s.zb+s.zf)[s.y>s.top-.10])/2) if zc is None else zc
    def rho(s,th,y,p=2.3):
        a=np.interp(y,s.y,s.a); b=np.where(np.cos(th)<0,s.zc-np.interp(y,s.y,s.zb),np.interp(y,s.y,s.zf)-s.zc); b=np.maximum(b,.03); return (np.abs(np.sin(th)/a)**p+np.abs(np.cos(th)/b)**p)**(-1/p)
    def path(s,th,y0,y1,lay=1.,K=7,turn=0.,body=None,off=.012,flare=0.,m=60):
        """from height y0 down to y1 along the outline at angle th, evenly spaced points"""
        y=np.linspace(min(y0,s.top-.002),y1,m); q=(y0-y)/max(1e-6,y0-y1); t=th+turn*q; r=s.rho(t,np.maximum(y,s.end+.004))*lay*(1+flare*q); P=np.stack([np.sin(t)*r,y,s.zc+np.cos(t)*r],1)
        if body is not None:
            tr,X,N=body
            for _ in range(4): d,j=tr.query(P,k=6); w=1/(d+1e-3); w/=w.sum(1,keepdims=True); c=(X[j]*w[...,None]).sum(1); n=nrm((N[j]*w[...,None]).sum(1)); h=((P-c)*n).sum(1); near=d[:,0]<.09; P=P+n*(np.maximum(0,off-h)*near)[:,None]
            for _ in range(6): P[1:-1]=.25*P[:-2]+.5*P[1:-1]+.25*P[2:]
        L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.linspace(0,L[-1],K); return np.stack([np.interp(u,L,P[:,i]) for i in range(3)],1),L[-1]
def lock(P,L,th,rng,w,t,R,turns,radial,tone,deep): return dict(rest=P,w=w,th=t,R=R,turns=turns,phase=rng.uniform(0,6.28),radial=radial,tone=tone,seed=rng.random(),out=(np.sin(th),.1,np.cos(th)),deep=deep)
def waves(e,body,rng,col,face=1.02,end=None,top=None):
    """long wavy hair"""
    end=e.end if end is None else end; top=e.top if top is None else top; G=[];L=[]; A=lambda n,j=.3:face+(2*np.pi-2*face)*(np.arange(n)+.5+rng.uniform(-j,j,n))/n
    for th in face+.05+(2*np.pi-2*face-.10)*np.arange(16)/15: G.append(e.path(th,top-.075,end+.02,.92,body=body,off=.016)[0])
    for lay,n,y0,dp,off in((1.0,44,(-.045,-.105),1.,.020),(.90,34,(-.06,-.13),.75,.014),(.76,22,(-.09,-.16),.45,.009)):
        for th in A(n): b=abs((th+np.pi)%(2*np.pi)-np.pi); y1=end+rng.uniform(.0,.07)+(.06 if b<1.35 else 0); P,l=e.path(th,top+rng.uniform(*y0[::-1]),y1,lay,body=body,off=off+rng.uniform(0,.006)); L.append(lock(P,l,th,rng,rng.uniform(.014,.023),rng.uniform(.0050,.0080),rng.uniform(.007,.014),l/rng.uniform(.145,.20),.15,rng.choice([0,0,0,0,.30,.65]),dp))
    return describe(G,L,col,segs=(48,28),sides=(7,5))
def curls(e,body,rng,col,face=.95,end=None,top=None):
    """a big head of ringlets"""
    end=e.end if end is None else end; top=e.top if top is None else top; G=[];L=[]; A=lambda n,j=.35,f=face:f+(2*np.pi-2*f)*(np.arange(n)+.5+rng.uniform(-j,j,n))/n
    for th in face+.05+(2*np.pi-2*face-.10)*np.arange(16)/15: G.append(e.path(th,top-.06,end+.03,.88,body=body,off=.016)[0])
    for lay,n,y0,dp,off,y1 in((1.0,58,(-.05,-.13),1.,.020,(.0,.09)),(.88,46,(-.05,-.15),.72,.014,(.0,.10)),(.70,30,(-.08,-.18),.40,.009,(.02,.10)),(1.02,34,(-.018,-.06),1.,.02,(.16,.26))):
        for th in A(n): b=abs((th+np.pi)%(2*np.pi)-np.pi); P,l=e.path(th,top+rng.uniform(*y0[::-1]),end+rng.uniform(*y1)+(.03 if b<1.3 else 0),lay*rng.uniform(.96,1.03),body=body,off=off+rng.uniform(0,.008)); L.append(lock(P,l,th,rng,rng.uniform(.0066,.0094),rng.uniform(.0030,.0044),rng.uniform(.0100,.0150),l/rng.uniform(.036,.050),1.,1. if rng.random()<.27 else rng.uniform(0,.18),dp))
    return describe(G,L,col,segs=(92,54),sides=(6,4),hold=[0,48,28,19,14,11,9],heavy=.35,few=110)
