# sculpt75.py : pull the anatomical template onto a fighter's four pictures. outlines give the size, surface maps give the relief
import sys,ctypes,time; sys.path.insert(0,'/home/claude/n1/py')
from tmpl75 import *
_l=ctypes.CDLL('/home/claude/n1/py/ras.so')
def raster(P,F,S):
    P=np.ascontiguousarray(P,np.float32); F=np.ascontiguousarray(F,np.int32); z=np.empty((S,S),np.float32); i=np.empty((S,S),np.int32)
    _l.raster(P.ctypes.data_as(ctypes.c_void_p),F.ctypes.data_as(ctypes.c_void_p),len(F),S,S,z.ctypes.data_as(ctypes.c_void_p),i.ctypes.data_as(ctypes.c_void_p)); return z,i
def cam(X,v,S,by): p=proj(X,v,S,by); return np.column_stack([p,X@DIR[v]*U])
def subdivide(X,F,W):
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); e,inv=np.unique(E,axis=0,return_inverse=True); n=len(X); m=inv.reshape(3,-1).T+n
    return np.vstack([X,(X[e[:,0]]+X[e[:,1]])/2]),np.vstack([np.stack([F[:,0],m[:,0],m[:,2]],1),np.stack([F[:,1],m[:,1],m[:,0]],1),np.stack([F[:,2],m[:,2],m[:,1]],1),m]),np.vstack([W,(W[e[:,0]]+W[e[:,1]])/2])
def cot(X,F,cap=8.):
    """per corner cotangent, clamped"""
    o=[]
    for i in range(3):
        a,b,c=X[F[:,i]],X[F[:,(i+1)%3]],X[F[:,(i+2)%3]]; u,v=b-a,c-a; o.append(np.clip((u*v).sum(1)/np.maximum(1e-12,np.linalg.norm(np.cross(u,v),axis=1)),.05,cap))
    return np.stack(o,1)
def turn(a,b,k=1.):
    """smallest rotation a->b, scaled by k"""
    ax=np.cross(a,b); s=np.linalg.norm(ax,axis=1); c=(a*b).sum(1); t=np.arctan2(s,c)*k; ax=ax/np.maximum(1e-9,s)[:,None]; K=np.zeros((len(a),3,3)); K[:,0,1]=-ax[:,2];K[:,0,2]=ax[:,1];K[:,1,0]=ax[:,2];K[:,1,2]=-ax[:,0];K[:,2,0]=-ax[:,1];K[:,2,1]=ax[:,0]
    return np.eye(3)[None]+np.sin(t)[:,None,None]*K+(1-np.cos(t))[:,None,None]*(K@K)
class Views:
    """colour, mask and world space normals of the four pictures"""
    def __init__(s,k,kn,gain=1.):
        s.im=masks(k); s.S=s.im['front'].shape[0]; s.by={}; s.N={}; s.M={}; s.ed={}
        for v in VIEW:
            a=s.im[v][...,3]; s.by[v]=np.where(a.max(1)>128)[0].max(); b=cv2.imread(f'{R}ref/{kn}_{v}.png',-1); 
            if b.shape[0]!=s.S: b=cv2.copyMakeBorder(b,0,max(0,s.S-b.shape[0]),0,max(0,s.S-b.shape[1]),cv2.BORDER_CONSTANT)[:s.S,:s.S]
            A=a>128; best=(-1,0,0)
            for dy in range(-5,6):
                for dx in range(-5,6):
                    B=np.roll(np.roll(b[...,3]>128,dy,0),dx,1); q=(A&B).sum()/(A|B).sum(); best=max(best,(q,dx,dy))
            b=np.roll(np.roll(b,best[2],0),best[1],1); n=b[...,2::-1].astype(np.float32)/127.5-1; ok=(b[...,3]>200)&A; l=np.linalg.norm(n,axis=2); n=n/np.maximum(.2,l)[...,None]; n[...,2]=np.maximum(n[...,2],.02); n[...,:2]*=gain; n/=np.linalg.norm(n,axis=2,keepdims=True)
            w=n[...,0:1]*AX[v]+n[...,1:2]*np.array([0,1.,0])+n[...,2:3]*DIR[v]; s.N[v]=(w*ok[...,None]).astype(np.float32); s.M[v]=ok; s.iou=best[0]
            c,_=cv2.findContours(A.astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); c=np.concatenate([q[:,0] for q in c if len(q)>40]).astype(float)+.5
            g=cv2.GaussianBlur(A.astype(np.float32),(0,0),3); gx,gy=cv2.Sobel(g,cv2.CV_32F,1,0),cv2.Sobel(g,cv2.CV_32F,0,1); q=c.astype(int); nn=-np.stack([gx[q[:,1],q[:,0]],gy[q[:,1],q[:,0]]],1); s.ed[v]=(c,nrm(nn))
    def sample(s,I,p):
        n=len(p); w=2048; h=-(-n//w); a=np.zeros((h*w,2),np.float32); a[:n]=p[:,:2]-.5; r=cv2.remap(I,a[:,0].reshape(h,w),a[:,1].reshape(h,w),cv2.INTER_LINEAR); return r.reshape(h*w,-1)[:n]
def fit(X,F,V,free,it=10,k_n=.8,w_s=6.,w_a=.02,flat=None,log=False,near=26,w_n=None,smooth=.0,occ=None,sym=0.,marks=None,noedge=None):
    """free: per vertex 0..1 how far it may move. flat: vertices held on the floor"""
    from scipy.spatial import cKDTree
    n=len(X); X=X.copy(); X0=X.copy(); S=V.S; trees={v:cKDTree(V.ed[v][0]) for v in VIEW}
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); fi=np.tile(np.arange(len(F)),3); o=np.lexsort((E[:,1],E[:,0])); E=E[o]; fi=fi[o]; tw=np.where((E[1:]==E[:-1]).all(1))[0]; ev=E[tw]; ef=np.stack([fi[tw],fi[tw+1]],1)
    for r in range(it):
        t0=time.time(); fn=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); ar=np.linalg.norm(fn,axis=1); fn/=np.maximum(1e-12,ar)[:,None]; vn=vnorm(X,F); cen=X[F].mean(1)
        T=np.zeros_like(fn); Wt=np.zeros(len(F)); rows=[];cols=[];vals=[];rhs=[]; err=[]; m=0
        for v in VIEW:
            P=cam(X,v,S,V.by[v]); z,ids=raster(P,F,S); c=cam(cen,v,S,V.by[v]); ix=np.clip(c[:,0].astype(int),0,S-1),np.clip(c[:,1].astype(int),0,S-1)
            f=fn@DIR[v]; vis=(c[:,2]>z[ix[1],ix[0]]-6)&(f>.05)
            if occ is not None: vis&=c[:,2]>occ[v][ix[1],ix[0]]-14
            # stay away from places where one limb covers another
            zz=np.where(z<-1e20,-900,z); jump=(cv2.dilate(zz,np.ones((9,9)))-cv2.erode(zz,np.ones((9,9)))>45)&(z>-1e20); inside=cv2.erode((z>-1e20).astype(np.uint8),np.ones((9,9),np.uint8))>0; bad=jump&inside
            q=V.sample(V.N[v],c); l=np.linalg.norm(q,axis=1); w=np.clip((f-.08)/.5,0,1)**1.5*vis*(l>.6)*np.where(bad[ix[1],ix[0]],.08,1); T+=w[:,None]*q/np.maximum(.1,l)[:,None]; Wt+=w
            # outline
            Rm=z>-1e20; e=cv2.morphologyEx(Rm.astype(np.uint8),cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8)); pv=P; iv=np.clip(pv[:,0].astype(int),0,S-1),np.clip(pv[:,1].astype(int),0,S-1); gen=np.zeros(n,bool); sg=(fn@DIR[v])>0; ch=sg[ef[:,0]]!=sg[ef[:,1]]; gen[ev[ch].ravel()]=True   # the ridge where the surface turns away from this camera
            rim=gen&(cv2.dilate(e,np.ones((5,5),np.uint8))[iv[1],iv[0]]>0)&(free>0)&(True if noedge is None else ~noedge.get(v,np.zeros(n,bool)))
            i=np.where(rim)[0]; d,j=trees[v].query(pv[i,:2],k=12); C,N2=V.ed[v]; n2=np.stack([vn[i]@AX[v],-vn[i,1]],1); n2=nrm(n2); ag=(N2[j]*n2[:,None]).sum(2); cost=d+np.where(ag>.5,0,1e3); b=cost.argmin(1); d_=cost[np.arange(len(i)),b]; ok=d_<near; i=i[ok]; j=j[np.arange(len(j)),b][ok]; nn=N2[j]; tg=C[j]; g=((tg-pv[i,:2])*nn).sum(1); err.append(np.abs(g).mean())
            # along the outline normal: nn.x*(X.ax)*U - nn.y*X.y*U = ...
            k=len(i); a=np.zeros((k,3)); a+=nn[:,:1]*AX[v]*U; a[:,1]-=nn[:,1]*U; b=nn[:,0]*(tg[:,0]-S/2)+nn[:,1]*(tg[:,1]-V.by[v]); 
            for q_ in range(3): rows.append(m+np.arange(k)); cols.append(3*i+q_); vals.append(a[:,q_]/U)
            rhs.append(b/U); m+=k
        for v,ii,ww,tg,g in (marks or []):
            # face points seen in one picture: weighted corners land on a pixel
            k=len(ii); g=np.broadcast_to(np.sqrt(np.asarray(g,float)/w_s),(k,))
            for e,(ax,b) in enumerate(((AX[v],(tg[:,0]-S/2)/U),(np.array([0,1.,0]),(V.by[v]-tg[:,1])/U))):
                for c_ in range(3):
                    for q_ in range(3):
                        if abs(ax[q_])>1e-9: rows.append(m+np.arange(k)); cols.append(3*ii[:,c_]+q_); vals.append(ww[:,c_]*ax[q_]*g)
                rhs.append(b*g); m+=k
        N=np.where(Wt[:,None]>1e-3,T/np.maximum(1e-6,np.linalg.norm(T,axis=1))[:,None],fn); conf=np.clip(Wt/.5,0,1)*(free[F].min(1)); Rf=turn(fn,N,k_n*conf)
        ct=cot(X,F); I=[];Jc=[];Vv=[];B=np.zeros((n,3))
        for i in range(3):
            a,b=F[:,(i+1)%3],F[:,(i+2)%3]; w=ct[:,i]/2; e=np.einsum('fij,fj->fi',Rf,X[a]-X[b])*w[:,None]; I+=[a,b,a,b];Jc+=[a,b,b,a];Vv+=[w,w,-w,-w]; np.add.at(B,a,e); np.add.at(B,b,-e)
        L=sp.coo_matrix((np.concatenate(Vv),(np.concatenate(I),np.concatenate(Jc))),(n,n)).tocsr(); wa=w_a+1e3*(free<=0)+(0 if flat is None else 0)
        A=sp.kron(L,sp.eye(3))+sp.diags(np.repeat(wa,3)); rh=(B+wa[:,None]*X).ravel()
        Cm=sp.coo_matrix((np.concatenate(vals),(np.concatenate(rows),np.concatenate(cols))),(m,3*n)).tocsr(); A=A+w_s*Cm.T@Cm; rh=rh+w_s*Cm.T@np.concatenate(rhs)
        if flat is not None: D=np.zeros(3*n); D[3*flat+1]=50.; A=A+sp.diags(D)
        Y,info=sl.cg(A.tocsr(),rh,x0=X.ravel(),rtol=1e-5,maxiter=400,M=sp.diags(1/A.diagonal())); Y=Y.reshape(-1,3); X=X+np.clip(Y-X,-.03,.03)
        if sym:
            # both halves of him share the same big shape
            m=X*[-1,1,1]; j=cKDTree(X).query(m)[1]; nv=vnorm(X,F); d=((X[j]-m)*nv[j]).sum(1)[:,None]*nv[j]*[-1,1,1]; _,Au,_=lap(F,n)
            for _ in range(3): d=Au@d
            X=X+.5*sym*np.clip(free,0,1)[:,None]*d
        if smooth:
            _,Au,_=lap(F,n); X=X+smooth*free[:,None]*(Au@X-X)
        if log: q=(Wt>.3); print(r,'outline px',np.round(err,2),'normal deg',np.degrees(np.arccos(np.clip((fn*N).sum(1),-1,1)))[q].mean().round(2),'cg',info,round(time.time()-t0,1),'s',flush=True)
    return X
def shade(X,F,v,S,by,V=None,light=(-.4,.6,.7)):
    P=cam(X,v,S,by); z,i=raster(P,F,S); vn=vnorm(X,F); m=i>=0; f=F[i[m]]; yy,xx=np.where(m); a,b,c=[P[f[:,k]] for k in range(3)]; ar=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]); px,py=xx+.5,yy+.5
    w1=((px-a[:,0])*(c[:,1]-a[:,1])-(py-a[:,1])*(c[:,0]-a[:,0]))/ar; w2=((b[:,0]-a[:,0])*(py-a[:,1])-(b[:,1]-a[:,1])*(px-a[:,0]))/ar; n=nrm(vn[f[:,0]]*(1-w1-w2)[:,None]+vn[f[:,1]]*w1[:,None]+vn[f[:,2]]*w2[:,None])
    l=nrm(np.array(light)); L=l[0]*AX[v]+l[1]*np.array([0,1.,0])+l[2]*DIR[v]; o=np.full((S,S,3),40,np.uint8); c=(55+185*np.clip(n@L,0,1)); o[m]=c[:,None]; return o
def remesh(X,F,L,it=6,sel=None):
    import pymeshlab as pm
    ms=pm.MeshSet(); ms.add_mesh(pm.Mesh(X,F)); ms.meshing_remove_duplicate_vertices(); ms.meshing_remove_unreferenced_vertices(); ms.meshing_repair_non_manifold_edges(); ms.meshing_isotropic_explicit_remeshing(targetlen=pm.PureValue(L),iterations=it,adaptive=False); m=ms.current_mesh(); return m.vertex_matrix().copy(),m.face_matrix().copy()
def carry(X0,F0,A0,X):
    """values at the closest surface point"""
    import trimesh
    m=trimesh.Trimesh(X0,F0,process=False); 
    try: p,_,t=trimesh.proximity.closest_point(m,X)
    except Exception: 
        from scipy.spatial import cKDTree
        return A0[cKDTree(X0).query(X)[1]]
    b=trimesh.triangles.points_to_barycentric(m.triangles[t],p); b=np.clip(np.nan_to_num(b,nan=1/3),0,1); b/=b.sum(1,keepdims=True); return np.einsum('ij,ijk->ik',b,A0[F0[t]])
def drop(X,F,A,keep):
    f=F[keep[F].all(1)]; u=np.unique(f); m=-np.ones(len(X),int); m[u]=np.arange(len(u)); return X[u],m[f],A[u]
def nmap(X,F,v,S,by):
    P=cam(X,v,S,by); z,i=raster(P,F,S); vn=vnorm(X,F); m=i>=0; f=F[i[m]]; yy,xx=np.where(m); a,b,c=[P[f[:,k]] for k in range(3)]; ar=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]); px,py=xx+.5,yy+.5
    w1=((px-a[:,0])*(c[:,1]-a[:,1])-(py-a[:,1])*(c[:,0]-a[:,0]))/ar; w2=((b[:,0]-a[:,0])*(py-a[:,1])-(b[:,1]-a[:,1])*(px-a[:,0]))/ar; n=nrm(vn[f[:,0]]*(1-w1-w2)[:,None]+vn[f[:,1]]*w1[:,None]+vn[f[:,2]]*w2[:,None])
    o=np.full((S,S,3),40,np.uint8); q=np.stack([n@DIR[v],n[:,1],n@AX[v]],1); o[m]=np.clip((q+1)*127.5,0,255); return o

def cover(X,F,V,grow=9):
    """depth of a limb that hides others in the pictures, a little fatter than it is"""
    o={}
    for v in VIEW: z,_=raster(cam(X,v,V.S,V.by[v]),F,V.S); z=np.where(z<-1e20,-1e6,z).astype(np.float32); o[v]=cv2.dilate(z,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*grow+1,2*grow+1)))
    return o
def spans(row,gap=6):
    x=np.where(row)[0]
    if len(x)==0: return []
    c=np.where(np.diff(x)>gap)[0]; return [(x[a],x[b]) for a,b in zip(np.r_[0,c+1],np.r_[c,len(x)-1])]
def boots(V,top):
    """plain boot forms from the outlines: for every height the width from front and back, the length from the sides"""
    S=V.S; ys=np.arange(0,top,.002); out={}
    zs=[]
    for y in ys:
        a=spans(V.M['right'][int(V.by['right']-y*U)],40); b=spans(V.M['left'][int(V.by['left']-y*U)],40); z=[]
        if a: z.append((S/2-a[-1][1],S/2-a[0][0]))      # he looks to image left here
        if b: z.append((b[0][0]-S/2,b[-1][1]-S/2))
        zs.append(np.mean(z,0)/U if z else (np.nan,np.nan))
    zs=np.array(zs)
    for s,sg in(('L',1),('R',-1)):
        xs=[]
        for y in ys:
            q=[]
            for v,m in(('front',1),('back',-1)):
                for a,b in spans(V.M[v][int(V.by[v]-y*U)],3):
                    lo,hi=sorted(((a-S/2)*m/U,(b-S/2)*m/U)); 
                    if (lo+hi)*sg>0 and abs(lo+hi)>.05: q.append((lo,hi))
            xs.append(np.mean(q,0) if q else (np.nan,np.nan))
        o=np.column_stack([np.array(xs),zs]); 
        for i in range(4): c=o[:,i]; k=~np.isnan(c); o[:,i]=np.interp(ys,ys[k],c[k]); o[:,i]=np.convolve(np.pad(o[:,i],4,'edge'),np.ones(9)/9,'valid')
        out[s]=o
    return ys,out
def body0(X,F,V,top=.125,g=.0045):
    """one clean closed skin: the template with boot forms instead of bare feet"""
    from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter
    lo=X.min(0)-.03; lo[1]=-.03; hi=X.max(0)+.03; n=np.ceil((hi-lo)/g).astype(int); P=np.ascontiguousarray((X-lo)/g,np.float32); f=np.ascontiguousarray(F,np.int32); o=np.zeros((n[1],n[0],n[2]),np.uint8)
    _l.solid(P.ctypes.data_as(ctypes.c_void_p),f.ctypes.data_as(ctypes.c_void_p),len(f),int(n[0]),int(n[1]),int(n[2]),o.ctypes.data_as(ctypes.c_void_p)); o=o.astype(np.float32)
    ys,B=boots(V,top+.03); yy=lo[1]+np.arange(n[1])*g; xx=lo[0]+np.arange(n[0])*g; zz=lo[2]+np.arange(n[2])*g
    for j,y in enumerate(yy):
        if y>top: break
        t=np.zeros((n[0],n[2]),np.float32)
        if y>=0:
            for s in 'LR':
                x0,x1,z0,z1=[np.interp(y,ys,B[s][:,i]) for i in range(4)]; cx,a,cz,b=(x0+x1)/2,(x1-x0)/2*.97,(z0+z1)/2,(z1-z0)/2*.95; sg=1 if s=='L' else -1; Zn=(zz-cz)/b; off=sg*.10*a*Zn*np.clip(b/a-1,0,1); w=1-.16*np.clip(-Zn,0,1)     # toes turned out, heel a little narrower
                t=np.maximum(t,((np.abs((xx[:,None]-cx-off[None])/(a*w[None]))**2.5+np.abs(Zn[None])**2.6)<1))
        k=np.clip((top-y)/.02,0,1); o[j]=np.maximum(o[j]*(1-k),t*1.) if y>=0 else 0
    o=gaussian_filter(o,.9); v,fa,_,_=marching_cubes(o,.5); v=v[:,[1,0,2]]*g+lo; fa=fa[:,[0,2,1]]
    q=np.cross(v[fa[:,1]]-v[fa[:,0]],v[fa[:,2]]-v[fa[:,0]]); vol=(q*v[fa[:,0]]).sum()/6
    return v,(fa if vol>0 else fa[:,::-1])
