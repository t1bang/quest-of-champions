# cling90.py : straps, caps, pouches and buckles go exactly where the finished cloth and skin under them go
import numpy as np
from scipy.spatial import cKDTree
STRAPS=('harness1','harness2','yoke'); SMALL=('rivet','buckle','snap0','snap1','pouch0','pouch1','flap0','flap1','plate')
def four(w):
    i=np.argsort(-w,1)[:,4:]; w=w.copy(); np.put_along_axis(w,i,0,1); return w/np.maximum(1e-9,w.sum(1,keepdims=True))
def near(X,Y,W,k=6):
    d,j=cKDTree(Y).query(X,k=k); q=1/(d+.0015); q/=q.sum(1,keepdims=True); return (W[j]*q[...,None]).sum(1)
def soft(G,F,W,n=12,a=.5):
    import scipy.sparse as sp
    _,wi=np.unique(np.round(G,6),axis=0,return_inverse=True); wi=wi.ravel(); m=wi.max()+1; T=wi[F]; e=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(m,m)).tocsr(); A.data[:]=1; A=sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A; w=np.zeros((m,W.shape[1])); c=np.bincount(wi,minlength=m)[:,None]; np.add.at(w,wi,W); w/=c
    for _ in range(n): w=(1-a)*w+a*(A@w)
    return w[wi]
SKIRT={'tone':(1.06,.98)}      # the hanging part of a long shirt, from here (heights in the game) fully with the trousers
def skirt(name,P):
    """a long shirt over the trousers goes where they go, so no thigh comes through it"""
    hi,lo=SKIRT[name]; P=[dict(p) for p in P]; pants=[p for p in P if p['name'] in('pants','seat')]; Y=np.vstack([p['G'] for p in pants]); W=np.vstack([p['W'] for p in pants])
    for p in P:
        if p['name']!='top': continue
        y=p['G'][:,1]; q=np.clip((hi-y)/(hi-lo),0,1); q=(q*q*(3-2*q))[:,None]; n=soft(p['G'],p['F'],near(p['G'],Y,W,10),16); w=p['W']*(1-q)+n*q; p['W']=four(w); print('   shirt hangs with the trousers: corners',int((q[:,0]>.5).sum()),'lowest',round(float(y.min()),3),'highest of the trousers',round(float(Y[:,1].max()),3))
    return P
TUCK={'tone':(.960,.988,.011)}      # the waist of the trousers goes in under the shirt from here to here, by so much
def tuck(name,P):
    lo,hi,by=TUCK[name]; P=[dict(p) for p in P]
    for p in P:
        if p['name']!='pants': continue
        G=p['G'].copy(); F=p['F']; _,wi=np.unique(np.round(G,5),axis=0,return_inverse=True); wi=wi.ravel(); N=np.zeros((wi.max()+1,3)); fn=np.cross(G[F[:,1]]-G[F[:,0]],G[F[:,2]]-G[F[:,0]]); [np.add.at(N,wi[F[:,k]],fn) for k in range(3)]; N/=np.maximum(1e-12,np.linalg.norm(N,axis=1,keepdims=True)); N=N[wi]; N[:,1]=0; N/=np.maximum(.3,np.linalg.norm(N,axis=1,keepdims=True)); q=np.clip((G[:,1]-lo)/(hi-lo),0,1); q=q*q*(3-2*q); p['G']=G-N*(by*q)[:,None]; print('   trousers tucked under the shirt: corners',int((q>.5).sum()))
    # and nothing of them may lie outside the shirt where the shirt covers them
    from pit92 import samples,vn_
    t=[p for p in P if p['name']=='top'][0]; f=t['F'][(t['G'][t['F']][:,:,1].min(1)<1.10)]; g=t['G']; S=samples(np.c_[g,vn_(g,t['F'])],f,step=.003,size=np.stack([np.linalg.norm(g[f[:,i]]-g[f[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1)); T=cKDTree(S[:,:3])
    for p in P:
        if p['name']!='pants': continue
        G=p['G'].copy(); k=np.flatnonzero(G[:,1]>lo+.004); n=0
        for _ in range(3): d,i=T.query(G[k]); v=G[k]-S[i,:3]; nn=S[i,3:6]/np.maximum(1e-9,np.linalg.norm(S[i,3:6],axis=1,keepdims=True)); sd=(v*nn).sum(1); lat=np.linalg.norm(v-sd[:,None]*nn,axis=1); b=(lat<.006)&(sd>-.0060)&(np.abs(sd)<.06); G[k[b]]-=nn[b]*(sd[b]+.0065)[:,None]; n=max(n,int(b.sum()))
        p['G']=G; print('   and laid inside it: corners',n)
    return P
def cling(name,P,tex,r):
    if name!='tonyt': return P,tex
    P=[dict(p) for p in P]; of=lambda *n:[p for p in P if p['name'] in n]; join=lambda L:(np.vstack([p['G'] for p in L]),np.vstack([p['W'] for p in L])); top=of('top','collar') or of('top'); skin=of('skin','body'); pants=of('pants')
    for p in of(*STRAPS): p['W']=four(soft(p['G'],p['F'],near(p['G'],*join(top)),3))
    for p in of('pad'):
        Y,W=join(top+skin); p['W']=four(soft(p['G'],p['F'],near(p['G'],Y,W,10),14))
    for p in of('thigh0','thigh1'): p['W']=four(soft(p['G'],p['F'],near(p['G'],*join(pants)),6))
    HY,HW=join(of(*STRAPS)+of('pad')); TY,TW=join(of('thigh0','thigh1')); n=0
    for p in P:
        if p['name'] in SMALL:
            c=p['G'].mean(0)[None]; Y,W=(join(pants) if p['name']=='plate' else (TY,TW) if p['name'][-1:] in'01' or cKDTree(TY).query(c)[0][0]<cKDTree(HY).query(c)[0][0] else (HY,HW)); p['W']=np.tile(four(near(c,Y,W,4)),(len(p['G']),1)); n+=1
    print('   clings to what is under it: straps',len(of(*STRAPS)),'caps',len(of('pad')),'small pieces',n); return P,tex
