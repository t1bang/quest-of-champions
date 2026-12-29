# curl88.py : a full head of short curls. big soft clumps that lie over each other like tiles, thinner curls between them that break the outline
import numpy as np
from scipy.spatial import cKDTree
nr=lambda v:v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def spread(P,N,w,n,rng,near):
    """n places, evenly spread"""
    i=int(rng.choice(len(P),p=w/w.sum())); o=[i]; d=np.linalg.norm(P-P[i],axis=1); d[w<=0]=-1
    while len(o)<n:
        j=int(np.argmax(d*(.92+.16*rng.random(len(P))))); 
        if d[j]<near: break
        o.append(j); d=np.minimum(d,np.linalg.norm(P-P[j],axis=1))
    return o
def locks(V,F,rng,front,K=6,n=(150,120),face=None,brow=None):
    """V,F: the calm mass in metres, y up, face towards +z. face(P): True where the open face is"""
    A,B,C=V[F[:,0]],V[F[:,1]],V[F[:,2]]; ar=np.linalg.norm(np.cross(B-A,C-A),axis=1); vn=np.zeros_like(V); np.add.at(vn,F.ravel(),np.repeat(np.cross(B-A,C-A),3,0)); vn=nr(vn); r=rng.choice(len(F),16000,p=ar/ar.sum()); g=rng.dirichlet([1,1,1],16000); P=A[r]*g[:,:1]+B[r]*g[:,1:2]+C[r]*g[:,2:]; N=nr(vn[F[r,0]]*g[:,:1]+vn[F[r,1]]*g[:,1:2]+vn[F[r,2]]*g[:,2:]); t=cKDTree(P); top=V[:,1].max(); lo=V[:,1].min(); zc=(V[:,2].max()+V[:,2].min())/2; W0=np.array([.004,top-.004,zc-.030]); ok=(N[:,1]>-.45).astype(float); ok*=1.-.75*((P[:,1]<lo+.022)&(P[:,2]<zc)); L=[]
    ctr=np.array([0,(top+lo)/2+.03,zc])
    for kind,(m,near) in enumerate(((n[0],.012),(n[1],.012))):
        for i in spread(P,N,ok,m,rng,near):
            p,a=P[i],N[i]; rad=p-W0; rad=rad-a*(rad@a); rad=nr(rad) if np.linalg.norm(rad)>.012 else nr(np.cross(a,[1.,.2,0])); dn=np.array([0,-1.,0]); dn=dn-a*(dn@a); fl=nr(rad*.9+dn*(1.15*(1-max(0,a[1])))); an=rng.normal(0,.50 if kind==0 else .8); b=np.cross(a,fl); tg=nr(fl*np.cos(an)+b*np.sin(an)); b=np.cross(a,tg)
            fr=(p[2]>zc+.055)&(p[1]<brow+.045 if brow is not None else False)      # the fringe falls onto the forehead
            ln=rng.uniform(.058,.080) if kind==0 else rng.uniform(.050,.072); ln*=.92 if fr else 1.; sg=rng.choice([-1,1]); be=rng.uniform(.15,.75) if kind==0 else rng.uniform(.5,1.25); ax=nr(a*np.cos(be)*sg+b*np.sin(be)*(1 if kind==0 and rng.random()<.60 else -1)); th=np.radians(rng.uniform(95,185) if kind==0 else rng.uniform(150,270)); m_=28; d=nr(tg+a*(.40 if kind==0 else .55)); q=p-tg*ln*.30-a*.010; Q=[q]
            for z in range(m_-1): f=(z+.5)/(m_-1); w=th/(m_-1)*2.1*f**1.1; d=d*np.cos(w)+np.cross(ax,d)*np.sin(w)+ax*(ax@d)*(1-np.cos(w)); Q.append(Q[-1]+d*ln/(m_-1))
            Q=np.array(Q); dd,j=t.query(Q,k=6); w=1/(dd+.002); w/=w.sum(1,keepdims=True); S=(P[j]*w[...,None]).sum(1); Sn=nr((N[j]*w[...,None]).sum(1)); h=((Q-S)*Sn).sum(1); s=np.linspace(0,1,m_); want=np.interp(s,[0,.22,.6,1],[-.010,.0035,.0095,.0070]) if kind==0 else np.interp(s,[0,.25,.6,1],[-.008,.006,.0135,.0175]); want=want*(1.+.35*rng.normal(0,.6)); hold=np.interp(s,[0,.4,1],[1.,.85,.55]); near_=np.clip((.035-dd[:,0])/.02,0,1); Q=Q+Sn*((want-h)*hold*near_)[:,None]
            L.append(dict(path=Q,p=p,a=a,kind=kind,w=rng.uniform(.0105,.0140) if kind==0 else rng.uniform(.0048,.0070),th=rng.uniform(.0046,.0062) if kind==0 else rng.uniform(.0024,.0034),tone=float(rng.choice([0,0,.15,.35])),seed=float(rng.random())))
    return L
def tubes(L,S=18,A=8):
    """the locks as they are drawn, for a look without the game"""
    V=[];F=[];o=0
    for l in L:
        Q=l['path']; T=nr(np.gradient(Q,axis=0)); ou=nr(np.array([l['a'][0],l['a'][1]*.6,l['a'][2]])); B=nr(np.cross(T,ou+[.001,0,.002])); M=np.cross(B,T); s=np.linspace(0,len(Q)-1,S+1); i=np.minimum(s.astype(int),len(Q)-2); f=(s-i)[:,None]; g=lambda X:X[i]*(1-f)+X[i+1]*f; q,b,m=g(Q),g(B),g(M); t=np.linspace(0,1,S+1); ta=np.clip((t+.03)/.20,0,1); ta=ta*ta*(3-2*ta)*(1-.95*np.clip((t-.45)/.55,0,1)**1.3**1); W=l['w']*ta; H=l['th']*(.75*ta+.25); an=np.arange(A)/A*2*np.pi; V.append((q[:,None]+b[:,None]*(np.cos(an)[None]*W[:,None])[...,None]+m[:,None]*(np.sin(an)[None]*H[:,None])[...,None]).reshape(-1,3))
        for x in range(S):
            for y in range(A): u=o+x*A+y; v=o+x*A+(y+1)%A; F+=[[u,v,u+A],[v,v+A,u+A]]
        o+=(S+1)*A
    return np.vstack(V),np.array(F)
