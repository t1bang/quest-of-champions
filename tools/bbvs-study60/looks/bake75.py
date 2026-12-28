# bake75.py : light game mesh, unwrap, and textures taken from the pictures (base colour, surface, materials, occlusion)
import sys; sys.path.insert(0,'/home/claude/n1/py')
from sculpt75 import *
from sculpt75 import _l
from scipy.spatial import cKDTree
CLASS=['skin','cotton','leather','denim','metal','hair','shoe','satin']           # red, green, blue, cyan, yellow, magenta, white, orange
KEY=np.array([[255,0,0],[0,255,0],[0,0,255],[0,255,255],[255,255,0],[255,0,255],[255,255,255],[255,128,0]],float)
def lin(c): c=np.asarray(c,float); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(c): c=np.clip(c,0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def align(ref,b,r=5):
    """shift a pass so its outline sits on the colour picture"""
    S=ref.shape[0]
    if b.shape[0]!=S: b=cv2.copyMakeBorder(b,0,max(0,S-b.shape[0]),0,max(0,S-b.shape[1]),cv2.BORDER_CONSTANT)[:S,:S]
    A=ref[...,3]>128; best=(-1,0,0)
    for dy in range(-r,r+1):
        for dx in range(-r,r+1): B=np.roll(np.roll(b[...,3]>128,dy,0),dx,1); best=max(best,((A&B).sum()/(A|B).sum(),dx,dy))
    return np.roll(np.roll(b,best[2],0),best[1],1),best
def simplify(X,F,A,target,lock=None):
    import pymeshlab as pm
    ms=pm.MeshSet(); ms.add_mesh(pm.Mesh(X,F)); ms.meshing_decimation_quadric_edge_collapse(targetfacenum=int(target),qualitythr=.4,preserveboundary=True,boundaryweight=2.,preservenormal=True,planarquadric=True,planarweight=.002,optimalplacement=True); m=ms.current_mesh(); x,f=m.vertex_matrix().copy(),m.face_matrix().copy(); return x,f,carry(X,F,A,x)
def unwrap(X,F,size=2048,pad=6):
    import xatlas
    a=xatlas.Atlas(); a.add_mesh(X.astype(np.float32),F.astype(np.uint32)); co=xatlas.ChartOptions(); co.max_cost=3.; co.normal_deviation_weight=1.; co.max_iterations=3; po=xatlas.PackOptions(); po.resolution=size; po.padding=pad; po.bruteForce=True; a.generate(co,po); vm,f,uv=a[0]; return vm.astype(int),f.astype(int),uv.astype(float),a
def texels(uv,F,T):
    """which triangle covers each texel, with corner weights"""
    P=np.column_stack([uv*T,np.zeros(len(uv))]); 
    P=np.ascontiguousarray(P,np.float32); f=np.ascontiguousarray(F,np.int32); z=np.empty((T,T),np.float32); i=np.empty((T,T),np.int32); _l.raster(P.ctypes.data_as(ctypes.c_void_p),f.ctypes.data_as(ctypes.c_void_p),len(f),T,T,z.ctypes.data_as(ctypes.c_void_p),i.ctypes.data_as(ctypes.c_void_p))
    yy,xx=np.where(i>=0); t=i[yy,xx]; a,b,c=[uv[F[t,k]]*T for k in range(3)]; ar=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]); px,py=xx+.5,yy+.5; w1=((px-a[:,0])*(c[:,1]-a[:,1])-(py-a[:,1])*(c[:,0]-a[:,0]))/ar; w2=((b[:,0]-a[:,0])*(py-a[:,1])-(b[:,1]-a[:,1])*(px-a[:,0]))/ar
    return yy,xx,t,np.stack([1-w1-w2,w1,w2],1)
def occlusion(P,N,X,F,n=48,R1=.055,res=900):
    """short range sky visibility for points P with normals N against mesh X,F"""
    i=np.arange(n)+.5; ph=np.pi*(1+5**.5)*i; ct=1-2*i/n; st=np.sqrt(1-ct*ct); D=np.stack([np.cos(ph)*st,ct,np.sin(ph)*st],1); lo,hi=X.min(0)-.02,X.max(0)+.02; sc=res/np.linalg.norm(hi-lo); C=(lo+hi)/2; occ=np.zeros(len(P)); tot=np.zeros(len(P))
    for d in D:
        up=np.array([0,1.,0]) if abs(d[1])<.9 else np.array([1.,0,0]); u=nrm(np.cross(up,d)); v=np.cross(d,u); M=np.stack([u,v,d],1); Q=(X-C)@M; Q=np.column_stack([Q[:,:2]*sc+res/2,Q[:,2]]); z,_=raster(Q,F,res); w=np.clip(N@d,0,1); k=w>.02
        p=(P[k]+N[k]*.0022-C)@M; x=np.clip((p[:,0]*sc+res/2).astype(int),0,res-1); y=np.clip((p[:,1]*sc+res/2).astype(int),0,res-1); g=z[y,x]-p[:,2]; h=(g>.0018)*np.clip(1-g/R1,0,1)**.5; occ[k]+=w[k]*h; tot[k]+=w[k]
    return 1-occ/np.maximum(1e-6,tot)
class Passes:
    def __init__(s,k,files,V):
        """files: dict alb/id -> prefix"""
        s.V=V; s.alb={}; s.idw={}
        for v in VIEW:
            ref=V.im[v]; a,b=align(ref,cv2.imread(f'{R}ref/{files["alb"]}_{v}.png',-1)); s.alb[v]=np.dstack([lin(a[...,2::-1]/255.).astype(np.float32),(a[...,3]/255.).astype(np.float32)])
            d,_=align(ref,cv2.imread(f'{R}ref/{files["id"]}_{v}.png',-1)); q=d[...,2::-1].astype(np.float32); dist=np.stack([((q-c)**2).sum(2) for c in KEY],2); c=dist.argmin(2); o=(np.eye(len(KEY),dtype=np.float32)[c]*(d[...,3:]>128)); s.idw[v]=cv2.GaussianBlur(o,(0,0),.7)
def project(P,N,X,F,ps,occ=None,power=6.,hold=None):
    """blend the four pictures onto surface points. returns colour, surface normal, class weights, how well seen"""
    V=ps.V; S=V.S; n=len(P); col=np.zeros((n,3)); nn=np.zeros((n,3)); cl=np.zeros((n,len(KEY))); W=np.zeros(n); Wn=np.zeros(n)
    for v in VIEW:
        z,_=raster(cam(X,v,S,V.by[v]),F,S); c=cam(P,v,S,V.by[v]); x=np.clip(c[:,0].astype(int),0,S-1); y=np.clip(c[:,1].astype(int),0,S-1); f=N@DIR[v]; vis=(c[:,2]>z[y,x]-7)&(f>.03)
        zz=np.where(z<-1e20,-900,z).astype(np.float32); jump=((cv2.dilate(zz,np.ones((7,7)))-zz)>40)&(z>-1e20); near=cv2.GaussianBlur(jump.astype(np.float32),(0,0),2.)   # just behind a nearer limb
        if occ is not None: vis&=c[:,2]>occ[v][y,x]-14
        a=V.sample(ps.alb[v],c); q=V.sample(V.N[v],c); l=np.linalg.norm(q,axis=1); d=V.sample(ps.idw[v],c); m=a[:,3]
        w=vis*(m>.97)*(l>.6)*np.clip(f,0,1)**power*(1-.97*np.clip(near[y,x]*1.6,0,1)); col+=w[:,None]*a[:,:3]; nn+=w[:,None]*q/np.maximum(.1,l)[:,None]; cl+=w[:,None]*d; W+=w; Wn+=vis*(m>.97)*f
    k=W>1e-7; col[k]/=W[k,None]; nn=np.where(k[:,None],nn/np.maximum(1e-9,np.linalg.norm(nn,axis=1))[:,None],N); cl[k]/=np.maximum(1e-6,cl[k].sum(1,keepdims=True)); seen=np.clip((W**(1/power)-.10)/.18,0,1); return col,nn,cl,seen
def fillfrom(P,N,seen,vals,part=None,k=6,alpha=.03):
    """hidden texels borrow from the nearest well seen surface that faces a similar way"""
    good=seen>.75; bad=seen<.999; A=np.column_stack([P,N*alpha]); 
    if part is not None: A=np.column_stack([A,part*.5])
    g=np.where(good)[0]; g=g[::max(1,len(g)//400000)]; t=cKDTree(A[g]); d,j=t.query(A[bad],k=k,workers=2); w=1/(d+.0008)**2; w/=w.sum(1,keepdims=True); out=[]
    for v in vals: e=(v[g[j]]*w[...,None]).sum(1); o=v.copy(); s=seen[bad,None]; o[bad]=o[bad]*s+e*(1-s); out.append(o)
    return out
