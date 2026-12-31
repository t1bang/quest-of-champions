# collars.py : which edges of which fighter get a sewn band
from edge90 import *
NECK=lambda P,W:abs(P[:,0].mean())<.05 and P[:,1].mean()>1.45
def side(s): return lambda P,W:P[:,0].mean()*SIDE(s)>.08 and P[:,1].mean()>1.3 and W[:,[IX['Arm1'+s]]].mean()<.6
HEM=lambda P,W:abs(P[:,0].mean())<.05 and .85<P[:,1].mean()<1.3
WHO={'tonyt':[('top','collar',NECK,dict(kind='rib',w=.020)),('top','tarmR',side('R'),dict(kind='sewn',w=.015,tone=.72)),('top','tarmL',side('L'),dict(kind='sewn',w=.015,tone=.72))],'jory':[('top','collar',NECK,dict(kind='sewn',w=.012))],'saan':[('top','collar',NECK,dict(kind='rib',w=.020))],'ikemidas':[('top','collar',NECK,dict(kind='rib',w=.021))],'jbiii':[('top','collar',NECK,dict(kind='rib',w=.020)),('vest','vneck',NECK,dict(kind='sewn',w=.013)),('vest','varmR',side('R'),dict(kind='sewn',w=.013)),('vest','varmL',side('L'),dict(kind='sewn',w=.013))],'souljagp':[('top','collar',NECK,dict(kind='rib',w=.016))],'ti':[('top','collar',NECK,dict(kind='rib',w=.011))]}
REF={}; KEEP={}
def edges_(name,P,tex,r,log=True):
    P=[dict(p) for p in P]; new=[]; REF.clear(); KEEP.clear()
    for part,nm,pick,kw in WHO.get(name,[]):
        i=[p['name'] for p in P].index(part); n0=len(P[i]['F']); P[i],b=neat(P[i],tex,nm,pick,**dict(kw)); log and print('    edge',nm,'found' if b is not None else 'NOT FOUND','triangles',n0,'->',len(P[i]['F']),0 if b is None else len(b['F'])); 
        if b is not None: new.append(b); REF[nm]=part
    for nm,part in REF.items(): p=P[[q['name'] for q in P].index(part)] if part in [q['name'] for q in P] else None; KEEP[part]=None if p is None else (p['X'].copy(),p['G'].copy())
    return P+new,tex
def follow(name,P,tex,r):
    """the garment was given new weights round the armpits: its bands go along"""
    I={p['name']:i for i,p in enumerate(P)}
    for nm,part in REF.items():
        if nm not in I or KEEP.get(part) is None: continue
        X0,G0=KEEP[part]; q=P[I[part]]; d,j=cKDTree(q['X']).query(X0); ok=d<1e-5; b=dict(P[I[nm]]); dv=q['G'][j]-G0; kx=np.flatnonzero(ok); e,i=cKDTree(G0[kx]).query(b['G'],k=12); w=np.exp(-(e/.012)**2)+1e-9; w/=w.sum(1,keepdims=True); mv=(dv[kx][i]*w[...,None]).sum(1); W=renorm((q['W'][j[kx]][i]*w[...,None]).sum(1)); 
        n=len(b['G']); m=8; k=n//m      # one step along the band moves as one, so its shape stays
        if k*m==n: mv=np.repeat(mv.reshape(k,m,3).mean(1),m,axis=0); W=renorm(np.repeat(W.reshape(k,m,-1).mean(1),m,axis=0))
        b['G']=b['X']=b['G']+mv; b['W']=W; P[I[nm]]=b; print('    ',nm,'goes along with the',part,'by up to %.1f mm'%(np.linalg.norm(mv,axis=1).max()*1000))
    return P,tex
