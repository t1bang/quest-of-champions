# calm88.py : single corners that hang on the wrong limb go with the corners around them
import numpy as np, scipy.sparse as sp
from cfg77 import *
def calm(X,F,W,ARM,rounds=6,step=.28,log=None):
    _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); n=wi.max()+1; c=np.bincount(wi,minlength=n); Q=np.stack([np.bincount(wi,W[:,j],minlength=n) for j in range(W.shape[1])],1)/c[:,None]; G=wi[F]; G=G[(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2])]; E=np.unique(np.sort(np.vstack([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]),1),axis=0); A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); tot=0
    ip,ix=A.indptr,A.indices
    for _ in range(rounds):
        a=Q[:,ARM].sum(1); bad=[]
        s=np.where((np.abs(a[E[:,0]]-a[E[:,1]])>step))[0]
        if not len(s): break
        for i in np.unique(E[s]):
            nb=ix[ip[i]:ip[i+1]]
            if len(nb)<3: continue
            m=np.median(a[nb])
            if abs(a[i]-m)>step: k=nb[np.abs(a[nb]-m)<step]; bad.append((i,Q[k].mean(0) if len(k) else Q[nb].mean(0)))
        if not bad: break
        for i,v in bad: Q[i]=v
        tot+=len(bad)
    # what is still steep is spread over its neighbours
    a=Q[:,ARM].sum(1); s=np.abs(a[E[:,0]]-a[E[:,1]])>.34; m=np.zeros(n,bool); m[E[s].ravel()]=True; m|=np.asarray((A@m.astype(float))>0).ravel()
    if s.any():
        d=np.maximum(1,np.asarray(A.sum(1)).ravel()); 
        for _ in range(4): Z=.5*Q+.5*(A@Q)/d[:,None]; Q[m]=Z[m]
    if log: print('   ',log,'corners put back to their limb',tot,'steep places spread',int(s.sum()))
    o=Q[wi]; i=np.argsort(-o,1)[:,4:]; np.put_along_axis(o,i,0,1); return o/np.maximum(1e-9,o.sum(1,keepdims=True))
def underneath(skin,cloths,deep=.0085,fall=.0045,log=None):
    """skin that lies right under a garment moves exactly like the garment over it"""
    import trimesh
    X,W=skin['X'],skin['W'].copy(); N=skin['N'] if 'N' in skin else None; tot=0
    for q in cloths:
        m=trimesh.Trimesh(q['X'],q['F'],process=False); lo,hi=q['X'].min(0)-.012,q['X'].max(0)+.012; i=np.where(((X>lo)&(X<hi)).all(1))[0]
        if not len(i): continue
        p,d,t=trimesh.proximity.closest_point(m,X[i]); b=trimesh.triangles.points_to_barycentric(m.triangles[t],p); b=np.clip(np.nan_to_num(b,nan=1/3),0,1); b/=b.sum(1,keepdims=True); w=np.einsum('ij,ijk->ik',b,q['W'][q['F'][t]]); fn=m.face_normals[t]; out=((p-X[i])*fn).sum(1); same=(N[i]*fn).sum(1)>.35 if N is not None else np.ones(len(i),bool); k=np.clip((deep-d)/fall,0,1)*(same&(out>-.0008)); W[i]=W[i]*(1-k)[:,None]+w*k[:,None]; tot+=int((k>.5).sum())
    if log: print('   ',log,'corners that go with the cloth over them',tot)
    i=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,i,0,1); return W/np.maximum(1e-9,W.sum(1,keepdims=True))

def seat(X,F,W,SI,yc,wide=.10,down=.08,mid=.07,top=.5,up=.20,log=None):
    """trousers between the legs: from one leg to the other the change runs evenly over a hand's breadth, with the hips in the middle.
    each thigh counts as one joint here: the card knows four joints a corner, so the hips would otherwise be the one that is dropped"""
    ss=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1)); I=lambda *n:[SI[a] for a in n]; W=W.copy(); L,R=I('Leg0L','Leg1L','ShinL','AnkleL','ToeL'),I('Leg0R','Leg1R','ShinR','AnkleR','ToeR'); P=SI['Pelvis']; zone=ss((X[:,1]-(yc-.13))/.05)*ss((yc+up+.05-X[:,1])/.05); near=zone*(1-ss((np.abs(X[:,0])-.05)/.05))
    for a,b in(('Leg0L','Leg1L'),('Leg0R','Leg1R')): s=W[:,SI[b]]*near; W[:,SI[b]]-=s; W[:,SI[a]]+=s
    l,r=W[:,L].sum(1),W[:,R].sum(1); t=l+r; side=ss(.5+X[:,0]/(2*mid)); wl=l*(1-near)+t*side*near; wr=r*(1-near)+t*(1-side)*near
    for q,w,j,n in((l,wl,L,'Leg0L'),(r,wr,R,'Leg0R')): f=np.where(q>1e-6,w/np.maximum(q,1e-6),0); W[:,j]*=f[:,None]; W[q<=1e-6,SI[n]]+=w[q<=1e-6]
    k=(1-ss(np.abs(X[:,0])/wide))*ss((X[:,1]-(yc-down))/(down+.012))*ss((yc+up-X[:,1])/.06)*top; s=W[:,L+R].sum(1)*k; W[:,L+R]*=(1-k)[:,None]; W[:,P]+=s
    if log: print('   ',log,'crotch at',round(yc,3))
    i=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,i,0,1); return W/np.maximum(1e-9,W.sum(1,keepdims=True))
def ease(X,F,W,ARM,fixed,R=.036,step=.16,rounds=60,log=None):
    """where bare skin of the arm meets the ribs the change is spread over the width of a hand; skin under a garment stays as it is"""
    from scipy.spatial import cKDTree
    _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); n=wi.max()+1; c=np.bincount(wi,minlength=n); Q=np.stack([np.bincount(wi,W[:,j],minlength=n) for j in range(W.shape[1])],1)/c[:,None]; Y=np.stack([np.bincount(wi,X[:,j],minlength=n) for j in range(3)],1)/c[:,None]; fx=np.bincount(wi,fixed.astype(float),minlength=n)>0
    G=wi[F]; G=G[(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2])]; E=np.unique(np.sort(np.vstack([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]),1),axis=0); l=np.linalg.norm(Y[E[:,0]]-Y[E[:,1]],axis=1); w=1/np.maximum(l,.002); A=sp.coo_matrix((np.r_[w,w],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); d=np.maximum(1e-9,np.asarray(A.sum(1)).ravel()); a=Q[:,ARM].sum(1); s=np.abs(a[E[:,0]]-a[E[:,1]])>step
    if not s.any(): return W
    t=cKDTree(Y[E[s]].mean(1)); r,_=t.query(Y); m=(r<R)&~fx
    for _ in range(rounds): Z=(A@Q)/d[:,None]; Q[m]=.35*Q[m]+.65*Z[m]
    a=Q[:,ARM].sum(1)
    if log: print('   ',log,'steep places',int(s.sum()),'->',int((np.abs(a[E[:,0]]-a[E[:,1]])>step).sum()),'corners eased',int(m.sum()))
    o=Q[wi]; i=np.argsort(-o,1)[:,4:]; np.put_along_axis(o,i,0,1); return o/np.maximum(1e-9,o.sum(1,keepdims=True))

def iron(p,dq,ARM,ylim,keep=None,rounds=45,log=None):
    """the skin of the armpit is ironed in the pose the fighter stands in most of the time: spikes and folds that only show there go flat"""
    j=np.argsort(-p['W'],1)[:,:4]; w=np.take_along_axis(p['W'],j,1); q=dq.reshape(-1,8)[j]; s=np.sign((q[...,:4]*q[:,:1,:4]).sum(-1)); s[s==0]=1; b=(q*(w*s)[...,None]).sum(1); b/=np.linalg.norm(b[:,:4],axis=1,keepdims=True); r,d=b[:,:4],b[:,4:]; v,c=r[:,:3],r[:,3:]; t=2*(c*d[:,:3]-d[:,3:]*v+np.cross(v,d[:,:3])); f=lambda P,v:P+2*np.cross(v,np.cross(v,P)+c*P); X=p['X']; Y=f(p['G'],v)+t; a=p['W'][:,ARM].sum(1)
    _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); n=wi.max()+1; cn=np.bincount(wi,minlength=n); av=lambda V:np.stack([np.bincount(wi,V[:,k],minlength=n) for k in range(V.shape[1])],1)/cn[:,None]; Z=av(Y); aw=av(a[:,None])[:,0]; Xw=av(X); G=wi[p['F']]; G=G[(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2])]; e=np.sort(np.vstack([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]),1); E,k=np.unique(e,axis=0,return_counts=True); rim=np.zeros(n,bool); rim[E[k==1].ravel()]=True; A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); dg=np.maximum(1,np.asarray(A.sum(1)).ravel())
    m=(aw>.10)&(aw<.93)&(Xw[:,1]<ylim)&(np.abs(Xw[:,0])>.075)&~rim
    for _ in range(2): m|=(np.asarray((A@m.astype(float))>0).ravel()&~rim&(Xw[:,1]<ylim+.01)&(aw>.04))
    g=m.astype(float)
    for _ in range(4): g=np.where(m,.5*g+.5*np.asarray(A@g).ravel()/dg,0)
    Z0=Z.copy()
    for i in range(rounds): L=(A@Z)/dg[:,None]-Z; Z=Z+(.6*g)[:,None]*L; L=(A@Z)/dg[:,None]-Z; Z=Z-(.18*g)[:,None]*L
    fn=np.cross(Z[G[:,1]]-Z[G[:,0]],Z[G[:,2]]-Z[G[:,0]]); vn=np.stack([np.bincount(G.ravel(),np.repeat(fn[:,k_],3),minlength=n) for k_ in range(3)],1); vn/=np.maximum(1e-12,np.linalg.norm(vn,axis=1,keepdims=True)); Yn=Y+(Z-Z0)[wi]; ch=g[wi]>.02; p['G']=np.where(ch[:,None],f(Yn-t,-v),p['G']); nn=f(vn[wi],-v); k_=np.clip(g[wi]*2,0,1)[:,None]; N=p['GN']*(1-k_)+nn*k_; p['GN']=N/np.maximum(1e-9,np.linalg.norm(N,axis=1,keepdims=True))
    if log: print('   ',log,'ironed corners',int(m.sum()),'moved by up to',round(float(np.linalg.norm(Z-Z0,axis=1).max())*1000),'mm')

def fill(p,zone,most=.16,log=None):
    """small holes in the skin of the armpit are closed. every new corner takes the colour of the corner next to it"""
    X,F=p['X'],p['F']; _,first,wi=np.unique(np.round(X,5),axis=0,return_index=True,return_inverse=True); wi=wi.ravel(); G=wi[F]; ok=(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2]); H=G[ok]; e=np.vstack([H[:,[0,1]],H[:,[1,2]],H[:,[2,0]]]); s=np.sort(e,1); key=s[:,0].astype(np.int64)*(wi.max()+1)+s[:,1]; _,inv,c=np.unique(key,return_inverse=True,return_counts=True); op=e[c[inv.ravel()]==1]; nx={}
    for a,b in op: nx.setdefault(a,[]).append(b)
    seen=set(); add=[]; n_=0; found=[]
    for a in list(nx):
        if a in seen: continue
        loop=[a]; seen.add(a); cur=a
        while True:
            t=[b for b in nx.get(cur,[]) if b not in seen]
            if not t: break
            cur=t[0]; loop.append(cur); seen.add(cur)
        if len(loop)<3 or a not in nx.get(cur,[]): continue
        P=X[first[loop]]; ln=np.linalg.norm(P-np.roll(P,1,0),axis=1).sum(); mid=P.mean(0); found.append((len(loop),round(float(ln),3),mid.round(3).tolist()))
        if ln>most or not zone(mid): continue
        # ears, the shortest new edge first
        L=list(loop); n_+=1
        while len(L)>3:
            Q=X[first[L]]; k=int(np.argmin(np.linalg.norm(np.roll(Q,1,0)-np.roll(Q,-1,0),axis=1))); add.append((L[k-1],L[(k+1)%len(L)],L[k])); L.pop(k)
        add.append((L[0],L[2],L[1]))
    if log: print('   ',log,'holes closed',n_,'triangles',len(add),'of',sorted(found,reverse=True)[:8])
    if not add: return
    T=first[np.array(add)]; n=len(X); idx=T.ravel()
    for q in list(p):
        if isinstance(p[q],np.ndarray) and q!='F' and len(p[q])==n: v=p[q][idx].copy(); v=np.repeat(p[q][T[:,2]],3,0) if q=='uv' else v; p[q]=np.concatenate([p[q],v])
    p['F']=np.vstack([F,np.arange(len(idx)).reshape(-1,3)+n])
def over(pants,shoes,dq,ylim=.20,gap=.0045,reach=.035,rounds=5,log=None):
    """in the stance the heel leans into the trouser leg: the cloth there is laid over the shoe, softly, and stays outside of it"""
    import trimesh
    def pose(p):
        j=np.argsort(-p['W'],1)[:,:4]; w=np.take_along_axis(p['W'],j,1); q=dq.reshape(-1,8)[j]; s=np.sign((q[...,:4]*q[:,:1,:4]).sum(-1)); s[s==0]=1; b=(q*(w*s)[...,None]).sum(1); b/=np.linalg.norm(b[:,:4],axis=1,keepdims=True); r,d=b[:,:4],b[:,4:]; v,c=r[:,:3],r[:,3:]; t=2*(c*d[:,:3]-d[:,3:]*v+np.cross(v,d[:,:3])); return v,c,t
    f=lambda P,v,c:P+2*np.cross(v,np.cross(v,P)+c*P); v,c,t=pose(pants); Y=f(pants['G'],v,c)+t; vs,cs,ts=pose(shoes); S=f(shoes['G'],vs,cs)+ts; X=pants['X']; _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); n=wi.max()+1; cn=np.bincount(wi,minlength=n); av=lambda V:np.stack([np.bincount(wi,V[:,k],minlength=n) for k in range(V.shape[1])],1)/cn[:,None]; Z=av(Y); Xw=av(X); G=wi[pants['F']]; G=G[(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2])]; E=np.unique(np.sort(np.vstack([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]),1),axis=0); A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); dg=np.maximum(1,np.asarray(A.sum(1)).ravel()); m=trimesh.Trimesh(S,shoes['F'],process=False); Z0=Z.copy(); i=np.where(Xw[:,1]<ylim)[0]; free=np.clip((ylim-Xw[:,1])/.03,0,1)[:,None]; tot=0
    for it in range(rounds):
        p,d,tr=trimesh.proximity.closest_point(m,Z[i]); nn=m.face_normals[tr]; s=((Z[i]-p)*nn).sum(1); hit=(s<gap)&(d<reach); tot=max(tot,int(hit.sum()))
        if not hit.any(): break
        D=np.zeros_like(Z); D[i[hit]]=nn[hit]*(gap-s[hit])[:,None]; D[:,1]*=.35; w=np.zeros(n); w[i[hit]]=1
        for _ in range(5): Dn=np.stack([np.asarray(A@D[:,k]).ravel() for k in range(3)],1)/dg[:,None]; D=np.where((w>0)[:,None],.7*D+.3*Dn,.75*Dn)
        Z=Z+D*free
    Yn=Y+(Z-Z0)[wi]; ch=np.abs(Z-Z0).max(1)[wi]>1e-5; pants['G']=np.where(ch[:,None],f(Yn-t,-v,c),pants['G'])
    if log: print('   ',log,'cloth laid over the shoe: corners inside',tot,'moved by up to',round(float(np.linalg.norm(Z-Z0,axis=1).max())*1000),'mm')
