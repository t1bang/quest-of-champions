# balls88.py : balls inside a clothed body that loose hair can rest on. the places hair can reach count most
import numpy as np
from scipy.spatial import cKDTree
def balls(X,F,N,lo,m,near,rng=np.random.default_rng(4),tol=.009,log=True):
    """near: points of the resting hair. returns middle and radius of m balls and what stays uncovered of the places that matter"""
    sel=X[:,1]>lo; S=X[sel]; Sn=N[sel]
    if len(S)>9000: i=rng.choice(len(S),9000,replace=False); S,Sn=S[i],Sn[i]
    tr=cKDTree(X[X[:,1]>lo-.30]); w=.12+np.clip((.20-cKDTree(near).query(S)[0])/.12,0,1); w*=np.where(np.abs(S[:,0])>.30,.25,1.); cand=[]; i=rng.choice(len(S),min(3200,len(S)),replace=False,p=w/w.sum())
    for r in(.045,.055,.07,.09,.11,.13,.15,.18,.21,.24): c=S[i]-Sn[i]*r; d,_=tr.query(c); ok=d>r-.007; cand.append(np.column_stack([c[ok],d[ok]]))
    C=np.vstack(cand); C=C[C[:,3]>.036]; C[:,3]-=.001; 
    if len(C)>9000: C=C[rng.choice(len(C),9000,replace=False)]
    gap=np.full(len(S),.045); out=[]; D=np.linalg.norm(S[None].astype(np.float32)-C[:,None,:3].astype(np.float32),axis=2)-C[:,3:].astype(np.float32)
    for _ in range(m): gain=(np.maximum(0,gap[None]-np.maximum(D,tol))*w[None]).sum(1); b=int(gain.argmax()); out.append(C[b]); gap=np.minimum(gap,np.maximum(D[b],tol))
    im=w>.6; log and print('   balls',m,'gap where hair lies: mean',round(float(gap[im].mean())*1000,1),'mm, worst tenth',round(float(np.percentile(gap[im],90))*1000,1),'mm'); return np.array(out),float((gap[im]>.016).mean())
def field(X,F,W,arms,lo=1.02,hi=1.80,step=.025,reach=.09,log=True):
    """how far every place round the trunk is from the clothes, for ropes of hair to rest on. minus is inside"""
    import base64
    f=F[(W[F][:,:,arms].sum(2)<.55).all(1)]; a,b,c=X[f[:,0]],X[f[:,1]],X[f[:,2]]; k=(np.stack([a,b,c],1)[:,:,1].max(1)>lo-.12); f,a,b,c=f[k],a[k],b[k],c[k]; n=np.cross(b-a,c-a); n/=np.maximum(1e-12,np.linalg.norm(n,axis=1,keepdims=True)); V=np.zeros_like(X); np.add.at(V,f.ravel(),np.repeat(np.cross(b-a,c-a),3,0)); V/=np.maximum(1e-12,np.linalg.norm(V,axis=1,keepdims=True)); g=np.array([[i,j,7-i-j] for i in range(8) for j in range(8-i)],float)/7.; P=(g[None,:,0:1]*a[:,None]+g[None,:,1:2]*b[:,None]+g[None,:,2:3]*c[:,None]).reshape(-1,3); Q=(g[None,:,0:1]*V[f[:,0]][:,None]+g[None,:,1:2]*V[f[:,1]][:,None]+g[None,:,2:3]*V[f[:,2]][:,None]).reshape(-1,3); Q/=np.maximum(1e-9,np.linalg.norm(Q,axis=1,keepdims=True)); t=cKDTree(P)
    o=np.array([-.35,lo,P[:,2].min()-.10]); e=np.array([.35,hi,P[:,2].max()+.10]); m=np.ceil((e-o)/step).astype(int)+1; x,y,z=[o[i]+np.arange(m[i])*step for i in range(3)]; G=np.stack(np.meshgrid(x,y,z,indexing='ij'),-1).reshape(-1,3); d,j=t.query(G,k=8,workers=2); w=1/(d+.004); w/=w.sum(1,keepdims=True); s=(((G[:,None]-P[j])*Q[j]).sum(2)*w).sum(1); D=np.where(d[:,0]<.022,s,np.sign(s)*np.maximum(d[:,0],np.abs(s)*.5)); D=D.reshape(m); from scipy.ndimage import gaussian_filter; D=gaussian_filter(D,.35); q=np.clip(np.round(D/reach*127),-127,127).astype(np.int8)
    if log: print('   field',m.tolist(),'values',q.size,'inside',round(float((q<0).mean()),2))
    return dict(o=[round(float(v),4) for v in o],s=step,n=[int(v) for v in m],r=reach,d=base64.b64encode(q.tobytes()).decode())
