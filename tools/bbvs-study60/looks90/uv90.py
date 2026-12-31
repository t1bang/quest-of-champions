# uv90.py : the hand cut open where a fist hides it, and laid flat as six neat pieces: five fingers and the palm
from sculpt90 import *
import scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.sparse.csgraph import dijkstra,connected_components
def area3(X,F): return np.linalg.norm(np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]),axis=1)/2
def edges(F): return np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]])
def parts_of(F,g):
    """faces -> piece number: same group and joined over an edge"""
    e=np.sort(edges(F),1); f=np.tile(np.arange(len(F)),3); k=e[:,0].astype(np.int64)*(F.max()+1)+e[:,1]; o=np.argsort(k,kind='stable'); k,f=k[o],f[o]; m=k[1:]==k[:-1]; a,b=f[:-1][m],f[1:][m]; q=g[a]==g[b]; return connected_components(sp.coo_matrix((np.ones(q.sum()),(a[q],b[q])),shape=(len(F),)*2),directed=False)[1]
def split(F,cut):
    """corners that lie on both sides of a cut become two. cut: set of (a,b) a<b. returns new faces and the old number of every new corner"""
    n=F.max()+1; e=np.sort(edges(F),1); f=np.tile(np.arange(len(F)),3); k=e[:,0].astype(np.int64)*n+e[:,1]; ck=np.array([a*n+b for a,b in cut],np.int64); o=np.argsort(k,kind='stable'); k,f,e=k[o],f[o],e[o]; m=(k[1:]==k[:-1])&~np.isin(k[1:],ck); a,b,ee=f[:-1][m],f[1:][m],e[1:][m]
    # corner = 3*face+j ; join the corners of both faces at both ends of a shared edge
    pos=lambda fa,v:np.where(F[fa,0]==v,0,np.where(F[fa,1]==v,1,2)); r=[];c=[]
    for j in(0,1): r.append(3*a+pos(a,ee[:,j])); c.append(3*b+pos(b,ee[:,j]))
    r,c=np.concatenate(r),np.concatenate(c); _,lb=connected_components(sp.coo_matrix((np.ones(len(r)),(r,c)),shape=(3*len(F),)*2),directed=False); u,i,v=np.unique(lb,return_index=True,return_inverse=True); return v.reshape(-1,3),F.ravel()[i]
def rings(F):
    e=edges(F); s=np.sort(e,1); k=s[:,0].astype(np.int64)*(F.max()+1)+s[:,1]; _,inv,c=np.unique(k,return_inverse=True,return_counts=True); o=e[c[inv.ravel()]==1]; nx={int(a):int(b) for a,b in o}; out=[]
    while nx:
        a=next(iter(nx)); l=[a]; b=nx.pop(a)
        while b!=a and b in nx: l.append(b); b=nx.pop(b)
        out.append(np.array(l))
    return sorted(out,key=len,reverse=True)
def flat(X,F,it=400,log=''):
    """as rigid as possible: every triangle keeps its shape and size as well as it can"""
    n=len(X); R=rings(F); per=[np.linalg.norm(X[l]-X[np.roll(l,-1)],axis=1).sum() for l in R]; R=[R[i] for i in np.argsort(per)[::-1]]; Fv=[F]; nn=n
    for l in R[1:]: Fv.append(np.stack([np.roll(l,-1),l,np.full(len(l),nn)],1)); nn+=1      # holes are closed for the start only
    Fv=np.vstack(Fv); e=np.unique(np.sort(edges(Fv),1),axis=0); A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(nn,nn)).tocsr(); l=R[0]; d=np.linalg.norm(X[l]-X[np.roll(l,-1)],axis=1); a=-2*np.pi*np.r_[0,np.cumsum(d)[:-1]]/d.sum(); B=np.stack([np.cos(a),np.sin(a)],1)*np.sqrt(area3(X,F).sum()/np.pi); inn=np.ones(nn,bool); inn[l]=False; L=(sp.diags(np.asarray(A.sum(1)).ravel())-A).tocsr(); U=np.zeros((nn,2)); U[l]=B; U[inn]=sl.spsolve(L[inn][:,inn].tocsc(),-(L[inn][:,l]@B)); U=U[:n]
    a,b,c=[X[F[:,i]] for i in range(3)]; ex=nz(b-a); nrm_=nz(np.cross(b-a,c-a)); ey=np.cross(nrm_,ex); Z=np.stack([np.zeros((len(F),2)),np.stack([((b-a)*ex).sum(1),((b-a)*ey).sum(1)],1),np.stack([((c-a)*ex).sum(1),((c-a)*ey).sum(1)],1)],1)     # every triangle lying flat
    if ((U[F[:,1]]-U[F[:,0]])[:,0]*(U[F[:,2]]-U[F[:,0]])[:,1]-(U[F[:,1]]-U[F[:,0]])[:,1]*(U[F[:,2]]-U[F[:,0]])[:,0]).sum()<0: U[:,0]*=-1
    cot=np.stack([np.clip(((Z[:,(i+1)%3]-Z[:,i])*(Z[:,(i+2)%3]-Z[:,i])).sum(1)/np.maximum(1e-12,2*area3(X,F)),.02,10) for i in range(3)],1); r=[];cc=[];v=[]
    for i in range(3): p,q=F[:,(i+1)%3],F[:,(i+2)%3]; w=cot[:,i]; r+=[p,q,p,q]; cc+=[q,p,p,q]; v+=[-w,-w,w,w]
    M=sp.coo_matrix((np.concatenate(v),(np.concatenate(r),np.concatenate(cc))),shape=(n,n)).tocsc()+sp.eye(n)*1e-9; so=sl.splu(M.tocsc())
    for k in range(it):
        S=np.zeros((len(F),2,2))
        for i in range(3): p,q=(i+1)%3,(i+2)%3; S+=cot[:,i,None,None]*np.einsum('ni,nj->nij',U[F[:,p]]-U[F[:,q]],Z[:,p]-Z[:,q])
        an=np.arctan2(S[:,1,0]-S[:,0,1],S[:,0,0]+S[:,1,1]); c_,s_=np.cos(an),np.sin(an); Ro=np.stack([np.stack([c_,-s_],1),np.stack([s_,c_],1)],1); b_=np.zeros((n,2))
        for i in range(3):
            p,q=(i+1)%3,(i+2)%3; d=cot[:,i,None]*np.einsum('nij,nj->ni',Ro,Z[:,p]-Z[:,q])
            for j in(0,1): b_[:,j]+=np.bincount(F[:,p],d[:,j],minlength=n)-np.bincount(F[:,q],d[:,j],minlength=n)
        U=so.solve(b_)
    s2=((U[F[:,1]]-U[F[:,0]])[:,0]*(U[F[:,2]]-U[F[:,0]])[:,1]-(U[F[:,1]]-U[F[:,0]])[:,1]*(U[F[:,2]]-U[F[:,0]])[:,0])/2/area3(X,F); c=U-U.mean(0); w=np.linalg.svd(c,full_matrices=False)[2]; w=w if np.linalg.det(w)>0 else w*[[1],[-1]]; U=c@w.T; 
    if log: print('   ',log,'faces',len(F),'size cm',np.round(np.ptp(U,axis=0)*100,1),'area ratio 2/50/98 %',np.percentile(s2,[2,50,98]).round(2),'turned over',int((s2<0).sum()))
    return U-U.min(0)
def open_hand(h,top=.045,log=True):
    n=len(h['X']); X,W=h['X3'][:n],h['W3'][:n]; F=h['F']; F=F[(X[F][:,:,1]<top).all(1)]; g=np.zeros(len(F),int)
    for a,f in enumerate(FING): w=W[:,[FC(f,j) for j in range(3)]].sum(1)[F].mean(1); g[w>(.62 if f!='Thumb' else .75)]=a+1
    pc=parts_of(F,g); big={}
    for p in np.unique(pc): big.setdefault(g[pc==p][0],[]).append((int((pc==p).sum()),p))
    for q,l in big.items():
        for c,p in sorted(l)[:-1]: g[pc==p]=0 if q else -1
    # stray bits join a neighbour
    while (g<0).any():
        e=np.sort(edges(F),1); f=np.tile(np.arange(len(F)),3); k=e[:,0].astype(np.int64)*n+e[:,1]; o=np.argsort(k); m=k[o][1:]==k[o][:-1]; a,b=f[o][:-1][m],f[o][1:][m]
        for a_,b_ in np.r_[np.c_[a,b],np.c_[b,a]]:
            if g[a_]<0<=g[b_]: g[a_]=g[b_]
    nw=vn_(X,h['F']); out=[]; cost=lambda e,pal:np.linalg.norm(X[e[:,0]]-X[e[:,1]],axis=1)*(1+6*np.clip(1-pal[e].mean(1),0,2)); T=h['tips']
    def path(f,src,dst,pal): e=np.unique(np.sort(edges(f),1),axis=0); G=sp.coo_matrix((np.r_[cost(e,pal)]*2 if False else np.r_[cost(e,pal),cost(e,pal)],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); d,pr,_=dijkstra(G,indices=src,return_predecessors=True,min_only=True); t=dst[np.argmin(d[dst])]; l=[t]; [l.append(pr[l[-1]]) for _ in range(400) if pr[l[-1]]>=0]; return l
    for a,f in enumerate(FING):
        q=F[g==a+1]; r=rings(q)[0]; tip=np.unique(q); tv=tip[np.argmin(np.linalg.norm(X[tip]-(T[f]+nz(T[f]-h['P'][FI(f,2)])*.01),axis=1))]; pal=nw@(np.array([1.,0,0]) if f!='Thumb' else -nz(np.array([.25,.30,.92]))); l=path(q,r,np.array([tv]),pal); cut={(min(a_,b_),max(a_,b_)) for a_,b_ in zip(l[:-1],l[1:])}; q2,old=split(q,cut); out.append((f,q2,old,flat(X[old],q2,log=f if log else '')))
    q=F[g==0]; rr=rings(q); top_=rr[np.argmax([X[l,1].mean() for l in rr])]; hole=lambda f:min(rr,key=lambda l:np.linalg.norm(X[l].mean(0)-h['P'][FI(f,0)])); pal=nw@nz(np.array([.75,0,-.66])); cut=set(); chain=['Pinky','Ring','Middle','Index']; l=path(q,top_,hole('Pinky'),pal); cut|={(min(a_,b_),max(a_,b_)) for a_,b_ in zip(l[:-1],l[1:])}
    for f0,f1 in zip(chain[:-1],chain[1:]): l=path(q,hole(f0),hole(f1),nw@np.array([1.,0,0])); cut|={(min(a_,b_),max(a_,b_)) for a_,b_ in zip(l[:-1],l[1:])}
    q2,old=split(q,cut); out.append(('Palm',q2,old,flat(X[old],q2,log='Palm' if log else ''))); return out
if __name__=='__main__':
    h=pickle.load(open('/home/claude/n4/o/master.pkl','rb')); o=open_hand(h); S=16; im=[]
    for f,q,old,U in o:
        U=U*100*S*1.6; w,hh=np.ceil(np.ptp(U,axis=0)).astype(int)+10; m=np.full((hh,w,3),30,np.uint8)
        for t in q: cv2.polylines(m,[np.round(U[t]+5).astype(int)],True,(200,200,120),1)
        im.append(m)
    H=max(m.shape[0] for m in im); cv2.imwrite('/tmp/m90/f.jpg',np.hstack([np.vstack([m,np.full((H-m.shape[0],m.shape[1],3),60,np.uint8)]) for m in im])); pickle.dump(o,open('/home/claude/n4/o/uv.pkl','wb'))
