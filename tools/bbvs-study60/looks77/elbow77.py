# elbow77.py : the skin round an elbow bends in one smooth fold, with no corner left behind on the wrong bone
import numpy as np
from bod77 import SI,lap,nrm
D_=[-.090,-.068,-.052,-.037,-.022,-.007,.007,.022,.037,.053]; LO=[0,0,0,0,.05,.24,.55,.86,.96,1.]; HI=[.02,.05,.08,.17,.42,.74,.97,1.,1.,1.]
def smooth(X,F,W,A,wide=.12,log=None):
    W=np.array(W,float); _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); n=wi.max()+1; G=wi[F]; _,N_,_=lap(G,n); cnt=np.bincount(wi,minlength=n)
    for s in'LR':
        S_,E_,W_=[np.asarray(A[q+s]) for q in('Shoulder','Elbow','Wrist')]; ax=nrm(nrm(E_-S_)+nrm(W_-E_)); d=(X-E_)@ax; rad=np.linalg.norm((X-E_)-d[:,None]*ax,axis=1); ia,ifo=[[SI[q+s] for q in b] for b in(('Arm0','Arm1'),('Fore0','Fore1'))]; a=W[:,ia]; f=W[:,ifo]; tot=a.sum(1)+f.sum(1); near=(np.abs(d)<.085)&(rad<wide)&(tot>.45)
        if not near.any(): continue
        sh=f.sum(1)/np.maximum(1e-6,tot); lo,hi=np.interp(d,D_,LO),np.interp(d,D_,HI); s2=np.where(near,np.clip(sh,lo,hi),sh); off=int((np.abs(s2-sh)[near]>.12).sum())
        m=np.bincount(wi,s2,minlength=n)/np.maximum(1,cnt); k=np.bincount(wi,near*np.clip((.085-np.abs(d))/.02,0,1),minlength=n)/np.maximum(1,cnt); lw,hw=[np.bincount(wi,q,minlength=n)/np.maximum(1,cnt) for q in(lo,hi)]
        for _ in range(14): m=m*(1-.5*k)+(N_@m)*.5*k; m=np.where(k>.5,np.clip(m,lw,hw),m)
        s2=np.where(near,m[wi],sh); r1=np.interp(d,[-.09,-.068,-.052,-.037,-.022],[.79,.87,.94,.98,1.]); g1=np.interp(d,[.037,.053,.068,.082,.098],[0,.06,.12,.18,.27]); ra=np.where(a.sum(1)>.12,a[:,1]/np.maximum(1e-6,a.sum(1)),r1); rf=np.where(f.sum(1)>.12,f[:,1]/np.maximum(1e-6,f.sum(1)),g1)
        A2=np.stack([tot*(1-s2)*(1-ra),tot*(1-s2)*ra],1); F2=np.stack([tot*s2*(1-rf),tot*s2*rf],1); W[np.ix_(near,ia)]=A2[near]; W[np.ix_(near,ifo)]=F2[near]
        if log: print('  ',log,'elbow',s,'corners on the wrong bone',off,'of',int(near.sum()))
    return W
def fit(B,same=None):
    if same: like(B,*same)
    A=B.r['A']
    for p in B.L:
        if p['name'] in('skin','top','vest'): p['W']=smooth(p['X'],p['F'],p['W'],A,log=p['name'] if p['name']=='skin' else None)
    f=list(B.full); f[2]=smooth(f[0],f[1],f[2],A); B.full=tuple(f); return B
def frame(A,s):
    S_,E_,W_=[np.asarray(A[q+s]) for q in('Shoulder','Elbow','Wrist')]; ax=nrm(nrm(E_-S_)+nrm(W_-E_)); fw=nrm(np.array([0,0,1.])-ax*ax[2]); return E_,ax,fw,np.cross(ax,fw)*(1. if s=='L' else -1.)
def polar(X,fr): E,ax,fw,sd=fr; q=X-E; d=q@ax; return d,np.arctan2(q@sd,q@fw),np.linalg.norm(q-d[:,None]*ax,axis=1)
def like(B,bad,good,span=.085,free=.0025):
    """an elbow with a spike the other arm does not have is brought back to the other arm's shape"""
    from scipy.ndimage import gaussian_filter
    A=B.r['A']; f=list(B.full); X,F,W=f[0],f[1],f[2]; arm=lambda W_,s:W_[:,[SI[t+s] for t in('Arm0','Arm1','Fore0','Fore1')]].sum(1)>.6; d,a,r=polar(X,frame(A,good)); m=arm(W,good)&(np.abs(d)<.12)&(r<.14); nd,na=24,36; i=np.clip(((d[m]+.12)/.24*nd).astype(int),0,nd-1); j=((a[m]+np.pi)/(2*np.pi)*na).astype(int)%na; s0=np.zeros((nd,na)); c0=np.zeros((nd,na)); np.add.at(s0,(i,j),r[m]); np.add.at(c0,(i,j),1.); g=lambda z:gaussian_filter(z,(1.,1.),mode=('nearest','wrap')); R=g(s0)/np.maximum(1e-6,g(c0))
    from scipy.ndimage import map_coordinates
    def fix(X,F,W):
        d,a,r=polar(X,frame(A,bad)); m=arm(W,bad)&(np.abs(d)<span+.02)&(r<.14); y=(d+.12)/.24*nd-.5; x=(a+np.pi)/(2*np.pi)*na-.5; want=map_coordinates(np.hstack([R[:,-2:],R,R[:,:2]]),[np.clip(y,0,nd-1),x+2],order=1); e=np.where(m,np.maximum(0,r-want-free),0)*np.clip((span+.02-np.abs(d))/.02,0,1); _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); n=wi.max()+1; ew=np.zeros(n); np.maximum.at(ew,wi,e); _,N_,_=lap(wi[F],n)
        for _ in range(6): ew=.5*ew+.5*(N_@ew)
        E,ax,fw,sd=frame(A,bad); q=X-E; rad=nrm(q-(q@ax)[:,None]*ax); Y=X-rad*ew[wi][:,None]; return Y,float(e.max())
    for p in B.L:
        if p['name']=='skin': p['X'],mx=fix(p['X'],p['F'],p['W']); print('   elbow',bad,'brought to the shape of the other by up to',round(mx,4))
    f[0],_=fix(X,F,W); B.full=tuple(f); return B
