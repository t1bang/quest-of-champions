# garment.py : cut garments out of the body surface, give them a sewing pattern, drape them
import numpy as np, ctypes, scipy.sparse as sp, os
from numpy.ctypeslib import ndpointer as P_
from base import *
L_=ctypes.CDLL(os.path.join(os.path.dirname(__file__),'libcloth.so')); F32=lambda a:np.ascontiguousarray(a,np.float32); I32=lambda a:np.ascontiguousarray(a,np.int32); vp=lambda a:a.ctypes.data_as(ctypes.c_void_p); fl=ctypes.c_float
def vnorm(V,F):
    e1,e2,e0=V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]],V[F[:,2]]-V[F[:,1]]; fn=np.cross(e1,e2); fu=nrm(fn); N=np.zeros_like(V)
    l1,l2,l0=[np.maximum(1e-9,np.linalg.norm(e,axis=1)) for e in(e1,e2,e0)]
    a=np.arccos(np.clip((e1*e2).sum(1)/l1/l2,-1,1)); b=np.arccos(np.clip(-(e1*e0).sum(1)/l1/l0,-1,1)); c=np.pi-a-b
    for k,w in enumerate((a,b,c)): np.add.at(N,F[:,k],fu*w[:,None])
    return nrm(N)
class SDF:
    def __init__(s,V,F,h=.006,band=.04,pad=.06):
        N=vnorm(V,F); s.h=h; lo=V.min(0)-pad; s.org=F32(lo); s.D=I32(np.ceil((V.max(0)+pad-lo)/h)+1); s.phi=np.zeros(int(np.prod(s.D.astype(np.int64))),np.float32); v,n,f=F32(V),F32(N),I32(F)
        L_.sdf(vp(v),vp(n),len(v),vp(f),len(f),vp(s.org),fl(h),vp(s.D),fl(band),vp(s.phi))
    def __call__(s,P):
        p=F32(P); o=np.zeros(len(p),np.float32); g=np.zeros_like(p); L_.sample(vp(s.phi),vp(s.org),fl(s.h),vp(s.D),vp(p),len(p),vp(o),vp(g)); return o,g
def edges(F):
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); return np.unique(E,axis=0)
def nearest(V,F,P,cell=.02,maxd=.3):
    if len(F)==0 or len(P)==0: return np.full(len(P),-1,np.int32),np.zeros((len(P),3),np.float32),np.full(len(P),maxd,np.float32)
    v,f,p=F32(V),I32(F),F32(P); t=np.zeros(len(p),np.int32); b=np.zeros((len(p),3),np.float32); d=np.zeros(len(p),np.float32); L_.nearest(vp(v),len(v),vp(f),len(f),vp(p),len(p),fl(cell),fl(maxd),vp(t),vp(b),vp(d)); return t,b,d
def loop(F,n):
    """Loop subdivision: sparse matrix (new x old) and faces"""
    E,inv=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0,return_inverse=True); inv=inv.ravel(); m=len(F); opp=np.concatenate([F[:,2],F[:,0],F[:,1]]); cnt=np.bincount(inv,minlength=len(E)); bd=cnt==1
    r=[];c=[];w=[]; e=np.arange(len(E))+n
    wi=np.where(bd,.5,.375); r+=[e,e]; c+=[E[:,0],E[:,1]]; w+=[wi,wi]; q=~bd[inv]; r.append(inv[q]+n); c.append(opp[q]); w.append(np.full(q.sum(),.125))
    A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); deg=np.asarray(A.sum(1)).ravel(); bv=np.zeros(n,bool); bv[E[bd].ravel()]=True
    beta=np.where(deg>3,3/(8*np.maximum(deg,1)),3/16); i=np.where(~bv&(deg>0))[0]; r.append(i); c.append(i); w.append(1-deg[i]*beta[i]); C=A.tocoo(); k=~bv[C.row]; r.append(C.row[k]); c.append(C.col[k]); w.append(beta[C.row[k]])
    b=np.where(bv)[0]; r.append(b); c.append(b); w.append(np.full(len(b),.75)); be=E[bd]; r+=[be[:,0],be[:,1]]; c+=[be[:,1],be[:,0]]; w+=[np.full(len(be),.125)]*2
    iso=np.where(deg==0)[0]; r.append(iso); c.append(iso); w.append(np.ones(len(iso)))
    S=sp.coo_matrix((np.concatenate(w),(np.concatenate(r),np.concatenate(c))),(n+len(E),n)).tocsr(); a,b_,c_=inv[:m]+n,inv[m:2*m]+n,inv[2*m:]+n
    return S,np.concatenate([np.stack([F[:,0],a,c_],1),np.stack([F[:,1],b_,a],1),np.stack([F[:,2],c_,b_],1),np.stack([a,b_,c_],1)])
def clip(F,g,n):
    """keep g>0. returns sparse (new x old), faces, boundary flag for cut verts"""
    pos=g>0; k=pos[F].sum(1); keep=F[k==3]; r=[];c=[];w=[]; cut={}; nxt=[n]; out=[keep]
    def ev(a,b):
        key=(a,b) if a<b else (b,a)
        if key not in cut: t=g[a]/(g[a]-g[b]); cut[key]=nxt[0]; r.extend((nxt[0],nxt[0])); c.extend((a,b)); w.extend((1-t,t)); nxt[0]+=1
        return cut[key]
    T=[]
    for f in F[(k==1)|(k==2)]:
        p=pos[f]
        if p.sum()==1: i=int(np.argmax(p)); a,b,d=f[i],f[(i+1)%3],f[(i+2)%3]; T.append((a,ev(a,b),ev(a,d)))
        else: i=int(np.argmin(p)); a,b,d=f[i],f[(i+1)%3],f[(i+2)%3]; x,y=ev(a,b),ev(a,d); T.append((x,b,d)); T.append((x,d,y))
    Fn=np.concatenate([keep,np.array(T,np.int64).reshape(-1,3)]); N=nxt[0]; S=sp.vstack([sp.identity(n,format='csr'),sp.coo_matrix((w,(np.array(r,int)-n,c)),(N-n,n)).tocsr()]).tocsr()
    u,iv=np.unique(Fn,return_inverse=True); iscut=u>=n; return S[u],iv.reshape(-1,3),iscut
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
class Coords:
    """body coordinates on template verts: arm t (0 shoulder,1 elbow,2 wrist), leg t, side"""
    def __init__(s,b,V=None):
        V=b.V if V is None else V; W=b.W; s.arm=np.zeros(len(V)); s.leg=np.zeros(len(V)); s.aw=np.zeros(len(V)); s.lw=np.zeros(len(V)); s.side=np.sign(V[:,0])
        for S,x in(('R',-1),('L',1)):
            q=V[:,0]*x>0; sh,R=b.bind['Arm'+S]; el=b.bind['Fore'+S][0]; wr=b.bind['Hand'+S][0]
            du=el-sh; df=wr-el; tu=((V-sh)@du)/(du@du); tf=((V-el)@df)/(df@df); s.arm=np.where(q,np.minimum(tu,1)+np.maximum(tf,0),s.arm)
            hp=b.bind['Leg'+S][0]; kn=b.bind['Shin'+S][0]; an=b.bind['Ankle'+S][0]; a=kn-hp; c=an-kn; t1=((V-hp)@a)/(a@a); t2=((V-kn)@c)/(c@c); s.leg=np.where(q,np.minimum(t1,1)+np.maximum(t2,0),s.leg)
            s.aw+=sum(W[:,SI[n+S]] for n in('Arm0','Arm1','Fore0','Fore1','Hand')); s.lw+=sum(W[:,SI[n+S]] for n in('Leg0','Leg1','Shin','Ankle','Toe'))
def axes(b,V,W):
    """unit direction along the limb at each vertex (for the pattern)"""
    A=np.zeros((len(V),3)); 
    for k in range(len(SLOTS)):
        n=SLOTS[k]; s=n[-1]
        for f_ in FING:
            if n.startswith(f_): s=n[len(f_)]
        if n[:4] in('Arm0','Arm1'): d=-b.bind['Arm'+s][1][:,1]
        elif n[:5] in('Fore0','Fore1') : d=-b.bind['Fore'+s][1][:,1]
        elif n.startswith('Hand') or any(n.startswith(f) for f in FING): d=-b.bind['Fore'+s][1][:,1]
        elif n[:4] in('Leg0','Leg1'): d=-b.bind['Leg'+s][1][:,1]
        elif n[:4] in('Shin',): d=-b.bind['Shin'+s][1][:,1]
        else: d=np.array([0,-1.,0])
        A+=W[:,k,None]*d
    return nrm(A)
def girth(V,F,y):
    """circumference of the torso slice at height y (arms excluded by caller)"""
    a=V[F]; s=a[:,:,1]-y; q=(s.min(1)<0)&(s.max(1)>0); T=a[q]; S=s[q]; L=0
    for t,u in zip(T,S):
        p=[t[i]+(t[(i+1)%3]-t[i])*(u[i]/(u[i]-u[(i+1)%3])) for i in range(3) if (u[i]<0)!=(u[(i+1)%3]<0)]
        if len(p)==2: L+=np.linalg.norm((p[0]-p[1])[[0,2]])
    return L
def drape(X,F,rest,sdf,thick,pinT=None,pinK=None,stretch=2e-7,squash=6e-7,bend=4e-5,steps=60,sub=12,g=-9.8,damp=.012,mu=.45,maxv=1.2,mass=None,wind=(0,0)):
    X=F32(X).copy(); n=len(X); E=edges(F); r=rest(E)
    # bending: distance across each shared edge
    ed=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); op=np.concatenate([F[:,2],F[:,0],F[:,1]]); o=np.lexsort((ed[:,1],ed[:,0])); ed,op=ed[o],op[o]; same=(ed[1:]==ed[:-1]).all(1); B=np.stack([op[:-1][same],op[1:][same]],1)
    rb=rest(B); Ea=np.concatenate([E,B]); La=np.concatenate([r,rb]); ac=np.concatenate([np.full(len(E),stretch),np.full(len(B),bend)]); cm=np.concatenate([np.full(len(E),squash),np.full(len(B),bend)])
    # shuffle for even relaxation
    q=np.random.RandomState(1).permutation(len(Ea)); Ea,La,ac,cm=I32(Ea[q]),F32(La[q]),F32(ac[q]),F32(cm[q])
    pt=F32(X if pinT is None else pinT); pk=F32(np.zeros(n) if pinK is None else pinK); th=F32(np.broadcast_to(thick,(n,))); ms=F32(np.ones(n) if mass is None else mass); mv=F32([maxv])
    L_.cloth(vp(X),n,vp(Ea),vp(La),vp(ac),vp(cm),len(Ea),vp(pt),vp(pk),vp(th),vp(sdf.phi),vp(sdf.org),fl(sdf.h),vp(sdf.D),fl(wind[0]),fl(g),fl(wind[1]),int(steps),int(sub),fl(1/60),fl(damp),fl(mu),vp(mv),vp(ms)); return X.astype(float)
def smooth(X,F,it,lam=.5,w=None):
    E=edges(F); n=len(X); A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); d=np.maximum(1,np.asarray(A.sum(1)).ravel()); A=sp.diags(1/d)@A; k=lam if w is None else lam*np.asarray(w).reshape(-1,*[1]*(X.ndim-1))
    for _ in range(it): X=X+k*(A@X-X)
    return X
