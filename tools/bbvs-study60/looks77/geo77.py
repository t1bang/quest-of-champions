# geo77.py : clothes as real layers. smooth cut lines, turned edges, and what lies under them carries on underneath
import sys; sys.path[:0]=['/home/claude/n3/m4']
import cfg77
from cfg77 import *
from fin_head import *
from extra75 import isocut,rim,taubin
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import connected_components
def harmonic(F,n,P,conf,it=90):
    """known values stay, the rest is filled in smoothly along the skin"""
    _,A,_=lap(F,n); c=conf[:,None]; q=P*c; w=conf.copy()
    for _ in range(it): q=c*P+(1-c)*(A@q); w=conf+(1-conf)*(A@w)
    return q/np.maximum(1e-6,w)[:,None]
def tidy(F,X,p,least):
    """specks smaller than least (square units) change sides"""
    p=p.copy(); E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); a=np.linalg.norm(np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]),axis=1)/6; va=np.zeros(len(X)); [np.add.at(va,F[:,i],a) for i in range(3)]
    for _ in range(3):
        s=p>.5; e=E[s[E[:,0]]==s[E[:,1]]]; n,l=connected_components(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(X),len(X))),directed=False); ar=np.bincount(l,va,minlength=n); bad=ar[l]<least
        if not bad.any(): break
        p[bad]=np.where(s[bad],.35,.65)
    return p
def chains(ed):
    """border edges -> ordered lines. closed ones are marked"""
    nb={}
    for a,b in ed: nb.setdefault(a,[]).append(b); nb.setdefault(b,[]).append(a)
    left=set(nb); out=[]
    ends=[v for v in nb if len(nb[v])==1]
    def walk(v):
        l=[v]; left.discard(v)
        while True:
            q=[u for u in nb[l[-1]] if u in left]
            if not q: break
            l.append(q[0]); left.discard(q[0])
        return l
    for v in ends:
        if v in left: out.append((np.array(walk(v)),False))
    while left: l=walk(next(iter(left))); out.append((np.array(l),len(l)>2 and l[0] in nb[l[-1]]))
    return out
def lowpass(P,closed,wave):
    """a clean curve: nothing shorter than wave stays"""
    d=np.linalg.norm(np.diff(np.vstack([P,P[:1]]) if closed else P,axis=0),axis=1); L=d.sum(); u=np.r_[0,np.cumsum(d)]; m=max(24,int(L/.0025)); t=np.arange(m)*L/m if closed else np.linspace(0,L,m); Q=np.stack([np.interp(t,u,(np.vstack([P,P[:1]]) if closed else P)[:,i]) for i in range(3)],1)
    if closed: f=np.fft.rfftfreq(m,L/m); g=np.exp(-(f*wave)**2*.7); return np.fft.irfft(np.fft.rfft(Q,axis=0)*g[:,None],m,axis=0)
    a,b=Q[0],Q[-1]; s=np.linspace(0,1,m)[:,None]; line=a*(1-s)+b*s; r=Q-line; r2=np.vstack([r,-r[-2:0:-1]]); f=np.fft.rfftfreq(len(r2),L/m); g=np.exp(-(f*wave)**2*.7); return line+np.fft.irfft(np.fft.rfft(r2,axis=0)*g[:,None],len(r2),axis=0)[:m]
def border(X,F,N,p,wave=.045,least=.05,flatten=None):
    """signed distance to the smooth edge of a garment, negative inside. p: how sure each corner is garment"""
    X1,F1,_,ed=isocut(X,F,.5-p); tr=cKDTree(X); C=[]; T=[]
    for l,cl_ in chains(ed):
        P=X1[l]; L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum()
        if L<least: continue
        Q=lowpass(P,cl_,wave)
        if flatten is not None: Q=flatten(Q,cl_)
        # back onto the cloth
        for _ in range(2): d,j=tr.query(Q,k=4); w=1/(d+1e-4); w/=w.sum(1,keepdims=True); n=nrm((N[j]*w[...,None]).sum(1)); c=(X[j]*w[...,None]).sum(1); Q=Q-n*((Q-c)*n).sum(1,keepdims=True)
        t=nrm(np.roll(Q,-1,0)-np.roll(Q,1,0)) if cl_ else nrm(np.gradient(Q,axis=0)); C.append(Q); T.append(t)
    if not C: return np.where(p>.5,-1.,1.),[]
    sg=[]
    for Q,t in zip(C,T):      # garment on the left of the line
        d,j=cKDTree(Q).query(X); m=(d<.018)&(d>.003); side=(np.cross(t[j[m]],X[m]-Q[j[m]])*N[m]).sum(1); sg.append(1. if (np.sign(side)*(p[m]-.5)).sum()<0 else -1.)
    A=np.vstack(C); TT=np.vstack([t*s for t,s in zip(T,sg)]); d,j=cKDTree(A).query(X); side=(np.cross(TT[j],X-A[j])*N).sum(1); near=d<.020; s=np.where(near&(np.abs(side)>.15*d),np.sign(side),np.where(p>.5,-1.,1.))*d; return s,C
def lip(X,F,edge,N,t):
    """a rounded edge: the cloth turns down and ends inside what it lies on"""
    b=np.unique(edge); m={v:i for i,v in enumerate(b)}; n0=len(X); kd=np.zeros((len(X),3)); cn=np.zeros(len(X)); c=X[F].mean(1); isb=np.zeros(len(X),bool); isb[b]=True; tb=isb[F].any(1)
    for q in range(3): v=F[tb,q]; np.add.at(kd,v,c[tb]-X[v]); np.add.at(cn,v,1)
    out=-nrm(kd[b]/np.maximum(1,cn[b])[:,None]); nn=N[b]; out=nrm(out-(out*nn).sum(1,keepdims=True)*nn); nb=np.zeros((len(b),3)); ct=np.zeros(len(b))
    for u,v in edge: i,j=m[u],m[v]; nb[i]+=out[j]; nb[j]+=out[i]; ct[i]+=1; ct[j]+=1
    out=nrm(out+nb/np.maximum(1,ct)[:,None]); R=[X[b]-nn*t*.30+out*t*.42,X[b]-nn*t*.85+out*t*.50,X[b]-nn*t*1.9+out*t*.05]; Xo=np.vstack([X]+R); k=len(b); Q=[]
    for u,v in edge:
        a,c_=m[u],m[v]; r=[(u,v)]+[(n0+q*k+a,n0+q*k+c_) for q in range(3)]
        for (p,q),(p1,q1) in zip(r[:-1],r[1:]): Q+=[[q,p,p1],[q,p1,q1]]
    Q=np.array(Q,int); fn=np.cross(Xo[Q[:,1]]-Xo[Q[:,0]],Xo[Q[:,2]]-Xo[Q[:,0]]); bi=np.array([m[u] for u,_ in edge]).repeat(6); Q[(fn*out[bi]).sum(1)<0]=Q[(fn*out[bi]).sum(1)<0][:,::-1]; return Xo,np.vstack([F,Q]),np.r_[np.arange(n0),b,b,b]
def peel(X,F,W,s,under=.022,deep=.0022,thick=.0018,back=.008,lift=0.,extra=None):
    """garment piece with a turned edge, and the rest that carries on under it"""
    N=vnorm(X,F); tab=W if extra is None else np.column_stack([W,extra])
    X1,F1,(I,J,T),ed=isocut(X,F,s); A1=np.vstack([tab,tab[I]*(1-T)[:,None]+tab[J]*T[:,None]]) if len(I) else tab; X1,F1,u=drop2(X1,F1); m=-np.ones(max(u.max(),ed.max() if len(ed) else 0)+1,int); m[u]=np.arange(len(u)); ed=m[ed]; ed=ed[(ed>=0).all(1)]; A1=A1[u]; N1=vnorm(X1,F1); X1=X1+N1*lift
    if len(ed): Xr,Fr,src=lip(X1,F1,ed,N1,thick); A1=A1[src]; X1,F1=Xr,Fr
    ramp=np.clip((.004-s)/.009,0,1); ramp=ramp*ramp*(3-2*ramp); X2=X-N*(deep*ramp)[:,None]; X2,F2,(I,J,T),e2=isocut(X2,F,-(s+under)); A2=np.vstack([tab,tab[I]*(1-T)[:,None]+tab[J]*T[:,None]]) if len(I) else tab; s2=np.r_[s,s[I]*(1-T)+s[J]*T] if len(I) else s; X2,F2,u=drop2(X2,F2); return (X1,F1,A1,len(ed)),(X2,F2,A2[u],s2[u],u)
def flatloop(C0,ax,n=3,only=None):
    """a loop round a limb or the waist: its height along ax becomes a smooth function of the angle"""
    def f(Q,closed):
        if not closed or (only is not None and not only(Q)): return Q
        e1=nrm(np.cross(ax,[0,0,1.] if abs(ax[2])<.9 else [1.,0,0])); e2=np.cross(ax,e1); c=Q.mean(0); a=np.arctan2((Q-c)@e2,(Q-c)@e1); h=(Q-c)@ax; B=np.stack([np.ones(len(a))]+[g(i*a) for i in range(1,n+1) for g in(np.cos,np.sin)],1); w=np.ones(len(a))
        for _ in range(5): q=np.linalg.lstsq(B*w[:,None],h*w,rcond=None)[0]; r=np.abs(h-B@q); k=1.5*np.median(r)+1e-5; w=np.where(r<k,1,k/np.maximum(r,1e-9))
        return Q+ax*(B@q-h)[:,None]
    return f

def fair(X,F,free,soft=None,k=2,even=False):
    """spots no picture has seen: the smoothest surface through what is around them (least bending)"""
    import scipy.sparse.linalg as sl
    n=len(X); free=free.copy(); i=np.concatenate([F[:,0],F[:,1],F[:,2]]); j=np.concatenate([F[:,1],F[:,2],F[:,0]]); 
    # cotangent weights
    a,b,c=X[F[:,0]],X[F[:,1]],X[F[:,2]]; cot=lambda u,v:(u*v).sum(1)/np.maximum(1e-12,np.linalg.norm(np.cross(u,v),axis=1)); w=np.concatenate([cot(a-c,b-c),cot(b-a,c-a),cot(c-b,a-b)])/2; w=np.ones_like(w) if even else np.clip(w,.02,4.); W=sp.coo_matrix((np.r_[w,w],(np.r_[i,j],np.r_[j,i])),(n,n)).tocsr(); L=sp.diags(np.asarray(W.sum(1)).ravel())-W; L=sp.diags(1/np.maximum(1e-9,np.asarray(W.sum(1)).ravel()))@L; Q=(L.T@L) if k==2 else L
    f=np.where(free)[0]; g=np.where(~free)[0]
    if not len(f): return X
    A=Q[f][:,f]+1e-9*sp.eye(len(f)); 
    if soft is not None: A=A+sp.diags(soft[f]); B=-(Q[f][:,g]@X[g])+soft[f][:,None]*X[f]
    else: B=-(Q[f][:,g]@X[g])
    Y=X.copy(); Y[f]=sl.splu(A.tocsc()).solve(np.asarray(B)); return Y
def grow(F,n,m,r=1):
    m=m.copy()
    for _ in range(r): q=m[F].any(1); m[F[q].ravel()]=True
    return m

def closesmall(X,F,most=24,log=True):
    """little holes left by the cutting are closed with a fan of the corners round them"""
    F=np.asarray(F); e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); k=e[:,0].astype(np.int64)*len(X)+e[:,1]; r=e[:,1].astype(np.int64)*len(X)+e[:,0]; b=e[~np.isin(k,r)]; nx={}
    for a,c in b: nx.setdefault(int(a),[]).append(int(c))
    add=[];seen=set();n=0
    for a in list(nx):
        if a in seen or len(nx[a])!=1: continue
        l=[a]; c=nx[a][0]
        while c!=a and c in nx and len(nx[c])==1 and len(l)<=most and c not in l: l.append(c); c=nx[c][0]
        if c==a and 3<=len(l)<=most:
            seen.update(l); n+=1
            for i in range(1,len(l)-1): add.append([l[0],l[i+1],l[i]])
    log and print('   small holes closed',n); return np.vstack([F,np.array(add,F.dtype)]) if add else F
