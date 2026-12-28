# pieces75.py : hats, curls and beards as their own solid pieces, from outlines and surface maps
import sys; sys.path.insert(0,'/home/claude/n1/py')
from head75 import *
import t_head
from t_head import skip,comp_top
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
PC={'toneh':dict(name='hat',p=2.25,blur=2.),'dachamanh':dict(name='curls',p=2.15,blur=6.),'oxh':dict(name='beard',p=2.05,blur=7.)}
def pmask(k,v,c):
    """where the piece is, per picture"""
    S=c.shape[0]
    if k=='toneh': return comp_top(c==2)
    if k=='dachamanh': return skip(k,v,c)
    if k=='oxh': return comp_top(cv2.morphologyEx((c==5).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))>0)&(np.arange(S)[:,None]>470)
def ranges(k,Vw,M):
    S=Vw.S; X=np.full((S,2),np.nan); Z=np.full((S,2),np.nan)
    for r in range(S):
        x=[]; z=[]
        for v,sg in(('front',1),('back',-1)):
            if k=='oxh' and v=='back': continue
            e=np.where(M[v][r])[0]
            if len(e)>3: q=np.sort((e[[0,-1]]-S/2)*sg/U); x.append(q)
        for v,sg in(('left',1),('right',-1)):
            e=np.where(M[v][r])[0]
            if len(e)>3: z.append(np.sort((e[[0,-1]]-S/2)*sg/U))
        if x: X[r]=np.mean(x,0)
        if z: Z[r]=np.mean(z,0)
    ok=~np.isnan(X[:,0])&~np.isnan(Z[:,0]); return ok,X,Z
def loft(ok,X,Z,S,p,g=.008,grow=0.):
    r=np.where(ok)[0]; r0,r1=r.min(),r.max(); f=lambda a:np.convolve(np.pad(np.interp(np.arange(r0,r1+1),r,a[r]),4,'edge'),np.ones(9)/9,'valid'); x0,x1,z0,z1=f(X[:,0]),f(X[:,1]),f(Z[:,0]),f(Z[:,1]); lo=np.array([x0.min(),(S-r1)/U,z0.min()])-.05; hi=np.array([x1.max(),(S-r0)/U,z1.max()])+.05; n=np.ceil((hi-lo)/g).astype(int); o=np.zeros((n[1],n[0],n[2]),np.float32); xx=lo[0]+np.arange(n[0])*g; zz=lo[2]+np.arange(n[2])*g
    for j in range(n[1]):
        rr=S-(lo[1]+j*g)*U
        if rr<r0 or rr>r1: continue
        q=[np.interp(rr,np.arange(r0,r1+1),a) for a in(x0,x1,z0,z1)]; a,b=(q[1]-q[0])/2+grow,(q[3]-q[2])/2+grow
        if a<.004 or b<.004: continue
        o[j]=((np.abs((xx[:,None]-(q[0]+q[1])/2)/a)**p+np.abs((zz[None]-(q[2]+q[3])/2)/b)**p)<1)
    o=gaussian_filter(o,1.3); v,fa,_,_=marching_cubes(o,.5); v=v[:,[1,0,2]]*g+lo; fa=fa[:,[0,2,1]]; q=np.cross(v[fa[:,1]]-v[fa[:,0]],v[fa[:,2]]-v[fa[:,0]]); vol=(q*v[fa[:,0]]).sum()/6; return v,(fa if vol>0 else fa[:,::-1])
def inside(k,X,ok,Xr,Zr,S,p,margin=.03):
    """push skull points that would stick out of the hat or curls back inside"""
    r=S-X[:,1]*U; rr=np.where(ok)[0]; r0,r1=rr.min(),rr.max(); q=[np.interp(r,rr,a[rr]) for a in(Xr[:,0],Xr[:,1],Zr[:,0],Zr[:,1])]; return q,r0,r1
def make(k,log=False):
    turncam(CH[k]['yaw']); Vw=HV(k,lambda k,v,c:~pmask(k,v,c),own=True); S=Vw.S; M={v:pmask(k,v,Vw.cl[v])&(Vw.im[v][...,3]>128) for v in VIEW}
    if k=='oxh': Vw.N['back'][:]=0; Vw.M['back'][:]=False; Vw.ed['back']=(np.full((20,2),-1e4),np.tile([[1.,0]],(20,1)))
    bl=PC[k].get('blur',0)                                   # strands stay in the surface map, the form takes the locks
    if bl:
        for v in VIEW:
            m_=Vw.M[v].astype(np.float32); w=cv2.GaussianBlur(m_,(0,0),bl); n=cv2.GaussianBlur(Vw.N[v]*m_[...,None],(0,0),bl)/np.maximum(.05,w)[...,None]; l=np.linalg.norm(n,axis=2,keepdims=True); Vw.N[v]=(n/np.maximum(.05,l)*Vw.M[v][...,None]).astype(np.float32)
    ok,X,Z=ranges(k,Vw,M); V,F=loft(ok,X,Z,S,PC[k]['p'])
    for L,it,near in((.022,8,60),(.0135,8,30),(.0095,5,14)):
        V,F=remesh(V,F,L); V=fit(V,F,Vw,np.ones(len(V)),it=it,k_n=.9,w_s={.022:4.,.0135:2.}.get(L,.8),near=near,smooth={.022:.08,.0135:.04}.get(L,.015),log=log)
    return V,F,Vw,(ok,X,Z)
if __name__=='__main__':
    o=[]
    for k in sys.argv[1:]:
        t0=time.time(); V,F,Vw,(ok,Xr,Zr)=make(k,log=True); print(k,PC[k]['name'],len(V),len(F),round(time.time()-t0,1),'s'); np.savez(O+k+'_p1.npz',X=V,F=F,ok=ok,Xr=Xr,Zr=Zr); d=np.load(O+k+'_h1.npz'); XX=np.vstack([d['X'],V]); FF=np.vstack([d['F'],F+len(d['X'])]); r=[]
        for v in VIEW: r.append(cv2.resize(shade(V,F,v,Vw.S,Vw.by[v]),(480,480),interpolation=cv2.INTER_AREA)); 
        o.append(np.hstack(r)); r=[cv2.resize(shade(XX,FF,v,Vw.S,Vw.by[v]),(480,480),interpolation=cv2.INTER_AREA) for v in VIEW]; o.append(np.hstack(r))
    cv2.imwrite('/tmp/a.jpg',np.vstack(o))
