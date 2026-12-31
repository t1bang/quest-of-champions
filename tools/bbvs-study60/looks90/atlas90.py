# atlas90.py : lays all pieces of the paint out again, tighter, without touching a single texel. new pieces come with their own small pictures
import sys; sys.path[:0]=['/home/claude/n4','/home/claude/n3/m4','/home/claude/n1/py']
import numpy as np,cv2,time
from scipy import fft as sfft
from bake75 import texels
def comps(F,n):
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components
    e=np.vstack([F[:,[0,1]],F[:,[1,2]]]); return connected_components(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),directed=False)[1]
def cut(p,src,T,pad=3):
    """charts of one part. src: dict of pictures (base,nrm,mat) that belong to its uv, T their size"""
    F=p['F']; uv=np.asarray(p['uv'],float)*T; lb=comps(F,len(uv)); out=[]; yy,xx,t,_=texels(p['uv'],F,T); lt=lb[F[t,0]]; o=np.argsort(lt,kind='stable'); yy,xx,lt=yy[o],xx[o],lt[o]; cutp=np.flatnonzero(np.r_[True,lt[1:]!=lt[:-1],True]) if len(lt) else [0]
    seen=set()
    for a,b in zip(cutp[:-1],cutp[1:]):
        l=lt[a]; seen.add(l); y,x=yy[a:b],xx[a:b]; v=np.flatnonzero(lb==l); y0,x0=min(y.min(),int(np.floor(uv[v,1].min())))-pad,min(x.min(),int(np.floor(uv[v,0].min())))-pad; y1,x1=max(y.max(),int(np.floor(uv[v,1].max())))+pad+1,max(x.max(),int(np.floor(uv[v,0].max())))+pad+1; m=np.zeros((y1-y0,x1-x0),np.uint8); m[y-y0,x-x0]=1; core=m.copy(); m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*pad+1,2*pad+1)))
        out.append(dict(part=p,v=v,uv=uv[v]-[x0,y0],m=m>0,core=core>0,at=(y0,x0),src=src,T=T,area=int(m.sum())))
    for l in set(np.unique(lb[F[:,0]]))-seen:      # too small for a single texel
        v=np.flatnonzero(lb==l); c=uv[v].mean(0); y0,x0=int(c[1])-1,int(c[0])-1; out.append(dict(part=p,v=v,uv=np.clip(uv[v]-[x0,y0],.2,2.8),m=np.ones((3,3),bool),core=np.ones((3,3),bool),at=(y0,x0),src=src,T=T,area=9))
    return out
def turned(m,k): return np.rot90(m,k)
def turnuv(uv,shape,k):
    """uv in pixels of a block (h,w) that is turned by k quarter turns as np.rot90 does"""
    h,w=shape; x,y=uv[:,0],uv[:,1]
    if k==0: return np.stack([x,y],1)
    if k==1: return np.stack([y,w-x],1)
    if k==2: return np.stack([w-x,h-y],1)
    return np.stack([h-y,x],1)
def place(C,T=2048,cell=4,log=True):
    n=T//cell; occ=np.zeros((n,n),np.float32); occ[-1]=1; occ[:,-1]=1; t0=time.time(); C=sorted(C,key=lambda c:-(max(c['m'].shape)*1.0+c['area']**.5*.6)); fo=None; N=sfft.next_fast_len(2*n,True); left=[]
    for c in C:
        best=None; ks=(0,1,2,3) if c['area']>300 else (0,1)
        if fo is None: fo=sfft.rfft2(occ,(N,N),workers=2)
        for k in ks:
            m=turned(c['m'],k); h,w=m.shape; H,W=-(-h//cell),-(-w//cell)
            if H>=n or W>=n: continue
            q=np.zeros((H*cell,W*cell),bool); q[:h,:w]=m; g=q.reshape(H,cell,W,cell).any((1,3)).astype(np.float32); r=sfft.irfft2(fo*np.conj(sfft.rfft2(g,(N,N),workers=2)),(N,N),workers=2)[:n-H,:n-W]; ok=np.argwhere(r<.5)
            if not len(ok): continue
            s=(ok[:,0]+H)*1.0+ok[:,1]*.25+W*.0; i=s.argmin(); 
            if best is None or s[i]<best[0]: best=(s[i],k,ok[i],g)
        if best is None: left.append(c); continue
        _,k,(y,x),g=best; occ[y:y+g.shape[0],x:x+g.shape[1]]+=g; fo=None; c['k']=k; c['to']=(y*cell,x*cell)
    used=sum(c['area'] for c in C if 'to' in c)/T/T
    if log: print('   pieces',len(C),'left over',len(left),'filled',round(float((occ[:-1,:-1]>0).mean()),3),'paint',round(used,3),round(time.time()-t0,1),'s')
    return left
def paint(C,T=2048,keys=('base','nrm','mat')):
    tex={k:np.zeros((T,T,3),np.float32) for k in keys}; have=np.zeros((T,T),bool); mk=np.zeros((T,T),np.uint8)
    for c in C:
        k=c['k']; (y,x),(y0,x0)=c['to'],c['at']; h,w=c['m'].shape; ys=np.clip(np.arange(y0,y0+h),0,c['T']-1); xs=np.clip(np.arange(x0,x0+w),0,c['T']-1); m=turned(c['m'],k); H,W=m.shape
        for q in keys: b=turned(c['src'][q][np.ix_(ys,xs)],k); s=tex[q][y:y+H,x:x+W]; s[m]=b[m].astype(np.float32)
        have[y:y+H,x:x+W]|=turned(c['core'],k); mk[y:y+H,x:x+W]|=m.astype(np.uint8); p=c['part']; p.setdefault('_uv',np.zeros((len(p['X']),2)))[c['v']]=(turnuv(c['uv'],c['m'].shape,k)+[x,y])/T
    for p in {id(c['part']):c['part'] for c in C}.values(): p['uv']=p.pop('_uv')
    # the free space takes the colour of the nearest piece, so small copies of the sheet stay clean
    d,l=cv2.distanceTransformWithLabels((mk==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l.max()+1,np.int64); ii=np.flatnonzero(mk.ravel()); lut[l.ravel()[ii]]=ii; j=lut[l]
    for q in keys: tex[q]=tex[q].reshape(-1,3)[j].reshape(T,T,3)
    tex['have']=have; return tex
