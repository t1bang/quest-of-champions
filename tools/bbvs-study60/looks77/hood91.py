# hood91.py : the edges of a hoodie. the opening of the hood runs in one even line and gets a rolled hem, the sleeves end in even rings
import numpy as np
from scipy.spatial import cKDTree
nrm=lambda v:v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
CLOTHBLACK=(.0125,.0120,.0127)
def even(c,K,n=360):
    """closed curve with only its first K waves: walked evenly"""
    q=np.vstack([c,c[:1]]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; t=np.linspace(0,s[-1],n,endpoint=False); p=np.stack([np.interp(t,s,q[:,i]) for i in range(3)],1)
    for _ in range(3):
        f=np.fft.rfft(p,axis=0); w=np.exp(-(np.arange(len(f))/K)**4)[:,None]; p=np.fft.irfft(f*w,n,axis=0); q=np.vstack([p,p[:1]]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; t=np.linspace(0,s[-1],n,endpoint=False); p=np.stack([np.interp(t,s,q[:,i]) for i in range(3)],1)
    return p
def kind(c):
    m=c.mean(0)
    if m[1]>.86 and abs(m[0])<.05: return 'neck'
    if abs(m[0])>.15 and m[1]>.55: return 'sleeve'
    return 'hem'
def loops(F):
    """the open edges as closed walks of corner numbers"""
    e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); u,c=np.unique(np.sort(e,1),axis=0,return_counts=True); b=u[c==1]; nb={}
    for p,q in b: nb.setdefault(int(p),[]).append(int(q)); nb.setdefault(int(q),[]).append(int(p))
    seen=set(); o=[]
    for s0 in nb:
        if s0 in seen: continue
        w=[s0]; seen.add(s0); k=s0
        while True:
            n=[q for q in nb[k] if q not in seen]
            if not n: break
            k=n[0]; seen.add(k); w.append(k)
        if len(w)>20: o.append(np.array(w))
    return o
def smooth(L,K=dict(neck=9,sleeve=2,hem=7),reach=dict(neck=.022,sleeve=.016,hem=.014)):
    X=L['X'].copy(); C=[]; o=[]
    for w_ in loops(L['F']):
        c=X[w_]; k=kind(c); p=even(c,K[k]); _,j=cKDTree(p).query(c); D=p[j]-c; d,j2=cKDTree(c).query(X,k=6); w=1/(d+.0008)**3; w/=w.sum(1,keepdims=True); f=np.clip(1-d[:,0]/reach[k],0,1); f=f*f*(3-2*f); X=X+(D[j2]*w[...,None]).sum(1)*f[:,None]; X[w_]=p[j]; C.append(X[w_].copy()); o.append((k,len(c),round(float(np.linalg.norm(D,axis=1).max()),4)))
    L['X']=X; L['C']=C; print('   edges of the hoodie evened:',o); return L
def normals(X,F):
    N=np.zeros_like(X); g=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); [np.add.at(N,F[:,i],g) for i in range(3)]; return nrm(N)
def lift(L,skins,gap=.0050,low=.845,reach=.030):
    """the hood lies on the neck and shoulders, never under them. skins: [(corners, triangles)]"""
    S=np.vstack([x for x,_ in skins]); N=np.vstack([normals(x,f) for x,f in skins]); m=S[:,1]>low-.03; S,N=S[m],N[m]; t=cKDTree(S); X=L['X']; F=L['F']; c=max((c for c in L['C'] if kind(c)=='neck'),key=len); dr,_=cKDTree(c).query(X); u=np.where((X[:,1]>low)&(dr<reach*1.6))[0]; cn=normals(X,F)[u]; idx=-np.ones(len(X),int); idx[u]=np.arange(len(u)); e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); e=e[(idx[e]>=0).all(1)]; e=idx[e]; tot=np.zeros((len(u),3))
    for k in range(8):
        Y=X[u]+tot; d,j=t.query(Y,k=5); w=1/(d+.002)**2; w/=w.sum(1,keepdims=True); p=(S[j]*w[...,None]).sum(1); n=nrm((N[j]*w[...,None]).sum(1)); s=((Y-p)*n).sum(1); g=gap*np.clip(1.6-dr[u]/reach,0,1); ok=(d[:,0]<.030)&(((n*cn).sum(1)>.25)|(dr[u]<.009)); push=np.where(ok&(s<g),np.minimum(g-s,.020),0)[:,None]*n; tot=tot+push
        for _ in range(4):
            a=np.zeros_like(tot); b=np.zeros(len(u)); np.add.at(a,e[:,0],tot[e[:,1]]); np.add.at(a,e[:,1],tot[e[:,0]]); np.add.at(b,e[:,0],1); np.add.at(b,e[:,1],1); a=a/np.maximum(1,b)[:,None]; tot=np.where(b[:,None]>0,.5*tot+.5*a,tot)
    Y=X[u]+tot; d,j=t.query(Y,k=5); w=1/(d+.002)**2; w/=w.sum(1,keepdims=True); p=(S[j]*w[...,None]).sum(1); n=nrm((N[j]*w[...,None]).sum(1)); s=((Y-p)*n).sum(1); g=gap*.5*np.clip(1.6-dr[u]/reach,0,1); Y=Y+np.where((d[:,0]<.030)&(((n*cn).sum(1)>.25)|(dr[u]<.009))&(s<g),np.minimum(g-s,.020),0)[:,None]*n; X=X.copy(); X[u]=Y; C=[X[w_].copy() for w_ in loops(F)]
    print('   hood lifted off the skin by up to',round(float(np.linalg.norm(X-L['X'],axis=1).max()),4)); L['X']=X; L['C']=C; L['under']=(S,N); return L
def rim(L): c=[c for c in L['C'] if kind(c)=='neck']; return even(max(c,key=len),12,220)
def hem(L,r=.0066,flat=.70,up=.0022,n=10):
    """the rolled hem along the opening of the hood"""
    p=rim(L); X,F=L['X'],L['F']; N=np.zeros_like(X); g=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); [np.add.at(N,F[:,i],g) for i in range(3)]; N=nrm(N); d,j=cKDTree(X).query(p,k=14); nn=nrm(N[j].mean(1))
    for _ in range(14): nn=nrm(.5*nn+.25*np.roll(nn,1,0)+.25*np.roll(nn,-1,0))
    if 'under' in L:
        S,M=L['under']; q=cKDTree(S); p0=p.copy()
        for _ in range(6): d,j=q.query(p,k=6); w=1/(d+.002)**2; w/=w.sum(1,keepdims=True); a=(S[j]*w[...,None]).sum(1); m=nrm((M[j]*w[...,None]).sum(1)); h=((p-a)*m).sum(1); p=p+np.where((h<.0032)&(d[:,0]<.03),.0032-h,0)[:,None]*m; e=p-p0; e=.4*e+.3*np.roll(e,2,0)+.3*np.roll(e,-2,0); p=p0+e
        p=even(p,14,len(p)); d,j=cKDTree(X).query(p,k=14); nn=nrm(N[j].mean(1)); d,j=q.query(p,k=8); nn=nrm(nn+1.5*nrm(M[j].mean(1)))
        for _ in range(14): nn=nrm(.5*nn+.25*np.roll(nn,1,0)+.25*np.roll(nn,-1,0))
    t=nrm(np.roll(p,-1,0)-np.roll(p,1,0)); nn=nrm(nn-(nn*t).sum(1,keepdims=True)*t); b=np.cross(t,nn); a=np.linspace(0,2*np.pi,n,endpoint=False); s=np.sign(np.cos(a))*np.abs(np.cos(a))**.8; q=np.sign(np.sin(a))*np.abs(np.sin(a))**.8
    ce=p.mean(0); b=b if ((b*(p-ce)).sum(1)).mean()>0 else -b; o_=np.clip(s,0,None); wide=np.where(s>0,s*2.5,s)      # wider on the side of the hood, lying flat on the cloth
    V=(p+nn*up)[:,None]+b[:,None]*(wide*r)[None,:,None]+nn[:,None]*(q*r*flat*(1-.55*o_))[None,:,None]; m=len(p)
    ref=[(X,N)]+([L['under']] if 'under' in L else []); t_=(q>-.2)&(s>.25); W=V[:,t_].reshape(-1,3); dirn=np.repeat(nn,int(t_.sum()),0); hi=np.full(len(W),-1.)
    for S,M in ref: k_=cKDTree(S); d,j=k_.query(W,k=6); w=1/(d+.002)**2; w/=w.sum(1,keepdims=True); a_=(S[j]*w[...,None]).sum(1); mm=nrm((M[j]*w[...,None]).sum(1)); h=((W-a_)*mm).sum(1); hi=np.maximum(hi,np.where(d[:,0]<.03,.0014-h,-1))
    hi=np.clip(hi,-.0040,.010).reshape(m,-1); 
    for _ in range(5): hi=.5*hi+.25*np.roll(hi,1,0)+.25*np.roll(hi,-1,0)
    V[:,t_]+=nn[:,None]*(hi*np.clip((s[t_]-.2)/.5,0,1)[None])[...,None]; lowr=(q<=-.2)&(s>.25); V[:,lowr]-=nn[:,None]*.0012; I=np.arange(m*n).reshape(m,n); A,B,C,D=I,np.roll(I,-1,1),np.roll(np.roll(I,-1,0),-1,1),np.roll(I,-1,0); K=np.vstack([np.stack([A.ravel(),B.ravel(),C.ravel()],1),np.stack([A.ravel(),C.ravel(),D.ravel()],1)]); V=V.reshape(-1,3); c=np.repeat(p+nn*up,n,0); f=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); K=K if (f*(V[K].mean(1)-c[K[:,0]])).sum()>0 else K[:,::-1]
    U=np.stack([np.repeat(np.arange(m)/m,n),np.tile(a/(2*np.pi),m),np.zeros(m*n)],1); return V,K,U,p,b
def look(p,b,col=CLOTHBLACK):
    """black sweatshirt cloth with a line of stitches along the hem"""
    tr=cKDTree(p); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    def f(P,N,U):
        d,j=tr.query(P); side=((P-p[j])*b[j]).sum(1); g=np.exp(-((np.abs(side)-.0043)/.00055)**2); st=.5+.5*np.cos(s[j]*2*np.pi/.0021); h=np.random.default_rng(5).normal(size=len(P)); c=np.asarray(col)[None]*(1+.10*h)[:,None]*(1-.45*g)[:,None]+np.asarray(col)[None]*(.9*g*st)[:,None]; return np.clip(c,0,1),N,np.full(len(P),.88),np.zeros(len(P)),np.zeros(len(P))
    return f
