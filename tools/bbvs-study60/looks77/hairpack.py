# hair as the game reads it: guide strands, and for each lock where it runs between two of them
import numpy as np,base64
def nrm(a): return a/np.maximum(1e-9,np.linalg.norm(a,axis=-1,keepdims=True))
def describe(guides,locks,col,K=7,skull=((0,.045,.012,.112),),hold=None,drag=2.6,heavy=.55,pad=.018,segs=(44,26),sides=(7,5),few=None,hang=.92):
    """guides: n x K x 3 in metres from the head joint. locks: list of dict(rest K x 3, w, th, R, turns, phase, radial, tone, seed, out, deep)"""
    G=np.asarray(guides,float); R=[];L=[]
    for l in locks:
        r=np.asarray(l['rest'],float); d=np.linalg.norm(G[:,1:]-r[None,1:],axis=2).mean(1); a=int(d.argmin()); best=(d[a],a,0.)
        for b in np.argsort(d)[:5]:
            if b==a: continue
            ab=G[b,1:]-G[a,1:]; m=float(np.clip(((r[1:]-G[a,1:])*ab).sum()/max(1e-9,(ab*ab).sum()),0,1)); e=np.linalg.norm(G[a,1:]*(1-m)+G[b,1:]*m-r[1:],axis=1).mean(); best=min(best,(e,int(b),m))
        _,b,m=best; q=r-(G[a]*(1-m)+G[b]*m); R.append(q); o=np.asarray(l['out'],float); o=o/max(1e-9,np.linalg.norm(o)); L.append([a,b,round(m,3),*[round(float(l[z]),5) for z in('w','th','R','turns','phase','radial','tone','seed')],*[round(float(v),3) for v in o],round(float(l.get('deep',1.)),2)])
    R=np.array(R); unit=float(np.abs(R).max()/32000) or 1e-6; b=base64.b64encode(np.round(R/unit).astype(np.int16).tobytes()).decode()
    return dict(K=K,n=len(L),few=few or len(L),unit=unit,res=b,guides=[[round(float(v),4) for v in g.ravel()] for g in G],locks=L,col=[[round(float(v),4) for v in c] for c in col],skull=[[round(float(v),4) for v in s] for s in skull],hold=[round(float(v),2) for v in (hold if hold is not None else np.r_[0,np.interp(np.linspace(0,1,K-1),[0,.35,1],[40,9,2.2])])],drag=drag,heavy=heavy,pad=pad,segs=list(segs),sides=list(sides),hang=hang)
