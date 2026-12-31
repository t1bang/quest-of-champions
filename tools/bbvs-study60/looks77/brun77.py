# brun77.py : puts one of the new four together. brun77.py kir [stages]
import sys; sys.path[:0]=['/home/claude/n3/m4']
from ext77 import *
from hd77 import *
import json,pickle,time,os
def part(L,target,allow,dens=1.,r=None,flat=0.):
    """light game mesh of one layer; the fine one stays for the surface"""
    X,F,W=L['X'],L['F'],L['W']; N=vnorm(X,F); N[np.linalg.norm(N,axis=1)<.5]=[0,1.,0]; jt=np.zeros(len(X))
    for s in'RL':
        for n_,rr in(('Elbow',.05),('Knee',.06),('Shoulder',.05),('Hip',.06)): jt=np.maximum(jt,np.exp(-(np.linalg.norm(X-r['A'][n_+s],axis=1)/rr)**2))
    q=1+3*jt
    if len(L['C']): d=cKDTree(np.vstack(L['C'])).query(X)[0]; q=np.where(d<.0045,7.,q)
    if L.get('ringed') is not None: q=np.where(np.abs((X-L['ringed']['c'])@L['ringed']['ax'])<.004,9.,q)
    x,f=light(X,F,target,q); x=evenrim(x,f) if L['name'] in('top','pants','vest') else x; n=nrm(nearcarry(X,N,N,x,vnorm(x,f),.015)); w=four4(nearcarry(X,N,W,x,vnorm(x,f),.03)); return dict(name=L['name'],X=x,F=f,N=n,D=np.zeros((len(x),1,3)),dens=dens,W=w,kind='pic',allow=allow,hi=(X,F,N,W),C=L['C'],painter=L.get('painter'))
def evenrim(X,F,n=10):
    """open edges run in an even line, without little teeth"""
    e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); s=np.sort(e,1); u,c=np.unique(s,axis=0,return_counts=True); b=u[c==1]
    if not len(b): return X
    deg=np.bincount(b.ravel(),minlength=len(X)); X=X.copy(); ok=deg==2; i=np.where(ok)[0]; S=np.zeros_like(X)
    for k in range(2*n): S[:]=0; np.add.at(S,b[:,0],X[b[:,1]]); np.add.at(S,b[:,1],X[b[:,0]]); X[i]+=(.5 if k%2==0 else -.52)*(S[i]/2-X[i])
    return X
def snap(p,ring,s=1.,t=0.,eps=.0022):
    """edge corners lie exactly on the shared ring"""
    X=p['X']*s+t; F=p['F']; e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); es=np.sort(e,1); u,inv,c=np.unique(es,axis=0,return_inverse=True,return_counts=True); b=np.unique(u[c==1]); q=X[b]-ring['c']; h=q@ring['ax']; m=(np.abs(h)<eps)&(np.linalg.norm(q,axis=1)<.12); b=b[m]; q=X[b]-ring['c']; a=np.arctan2(q@ring['e1'],q@ring['e2']); rr=at(ring['g'],ring['r'],a); X[b]=ring['c']+(np.sin(a)*rr)[:,None]*ring['e1']+(np.cos(a)*rr)[:,None]*ring['e2']; p['X']=(X-t)/s; print('   ring corners',len(b),'of',p['name']); return p
def ringtable(P,V,ring,h0,h1,med=True,n=36):
    q=P-ring['c']; h=q@ring['ax']; m=(h>h0)&(h<h1)&(np.linalg.norm(q,axis=1)<.12); a=np.arctan2(q[m]@ring['e1'],q[m]@ring['e2']); g=np.linspace(-np.pi,np.pi,n,endpoint=False); v=V[m]; o=np.full((n,V.shape[1]),np.nan)
    for i,x in enumerate(g):
        w=np.abs((a-x+np.pi)%(2*np.pi)-np.pi)<np.pi/n*1.6
        if w.sum()>3: o[i]=np.median(v[w],0) if med else v[w].mean(0)
    ok=~np.isnan(o[:,0])
    for i in range(V.shape[1]): o[:,i]=np.interp(g,np.r_[g[ok]-2*np.pi,g[ok],g[ok]+2*np.pi],np.tile(o[ok,i],3))
    for _ in range(3): o=.5*o+.25*np.roll(o,1,0)+.25*np.roll(o,-1,0)
    gg=ring['g']; return np.stack([np.interp(gg,np.r_[g,g[0]+2*np.pi],np.r_[o[:,i],o[:1,i]]) for i in range(o.shape[1])],1)
# the pictures of the whole body show a beard in front of the neck: the neck behind it runs straight down
THROAT={'bos':dict(y0=.898,z=.0365,up=.05)}
def nobeard(k,L,full):
    o=THROAT[k]
    for X,F in [(p['X'],p['F']) for p in L if p['name']=='skin']+[(full[0],full[1])]:
        z=o['z']+o['up']*(X[:,1]-o['y0'])-.026*np.clip(np.abs(X[:,0])/.055,0,1.3)**2; m=(X[:,1]>o['y0']-.006)&(np.abs(X[:,0])<.072)&(X[:,2]>z); w=np.clip((X[:,1]-o['y0']+.006)/.008,0,1)*m; X[:,2]=X[:,2]*(1-w)+(z+.04*(X[:,2]-z))*w; _,A,_=lap(F,len(X)); near=grow(F,len(X),m,3)
        for i in range(16): X[near]+=(.5*(A@X-X))[near]
        print('   beard taken off the neck: corners',int(m.sum()))
class Body:
    def __init__(s,k): s.k=k; s.Vw=bviews(k,k+'N'); s.r=fighter(k); hx=drop(s.r['X0'],s.r['F0'],s.r['W0'],s.r['W0'][:,HAND].sum(1)>.5); s.occ=cover(hx[0],hx[1],s.Vw)
    def build(s,ringat=.45,tilt=0.):
        s.L,s.full=layers(s.k,s.Vw,s.r,s.occ); sk=s.L[-1]; nobeard(s.k,s.L,s.full) if s.k in THROAT else None; h_=O+HEAD[s.k]+'_h0.npz'
        if os.path.exists(h_):
            pl=s.headbox(); d=np.load(h_); H=d['X']*pl['s']+np.array(pl['t']); Xs=neckbend(s.k,[sk['X']]+[L['X'] for L in s.L[:-1]]+[s.full[0]]+[c for L in s.L for c in L['C']],sk['F'],H,d['F'],s.r,ringat,tilt); sk['X']=Xs[0]; j=1
            for L in s.L[:-1]: L['X']=Xs[j]; j+=1
            s.full=(Xs[j],)+tuple(s.full[1:]); j+=1
            for L in s.L: L['C']=[Xs[j+i] for i in range(len(L['C']))]; j+=len(L['C'])
        X,F,W,s.ring=ringbody(s.k,sk['X'],sk['F'],sk['W'],s.r,ringat,tilt); sk.update(X=X,F=F,W=W,ringed=s.ring); return s
    def headbox(s): return json.load(open(O+'place.json'))[s.k]
def weldhead(k,h,ring,s,t,hb=.05):
    d=dict(np.load(O+h+('_h0.npz' if os.path.exists(O+h+'_h0.npz') else '_h1.npz'))); X=d['X']*s+t; d['F']=closesmall(d['X'],d['F']); tabs=[d['acts'],d['cav'],d['tube'],d['body'],d['V0']]; X1,F1,A,ed=ringhead(X,d['F'],ring,tabs,hb); d['X']=(X1-t)/s; d['F']=F1
    for q,a in zip(('acts','cav','tube','body','V0'),A): d[q]=a
    np.savez(O+h+('_h1.npz' if os.path.exists(O+h+'_h0.npz') else '_w1.npz'),**d); return d
def headtables(k,h,ring,s,t,parts,tex):
    """what the head's neck looks like at the ring"""
    p=[q for q in parts if q['name']=='skin'][0]; yy,xx,P,N=p['tex']; Pb=P*s+t; ring['col']=ringtable(Pb,tex['base'][yy,xx].astype(float),ring,.0005,.016); hx,hf,hn=p['hi']; ring['nor']=nrm(ringtable(hx*s+t,hn,ring,-.001,.010,med=False)); return ring
def owncolour(B,cfg):
    """the body pictures' own skin just below the ring"""
    ring=B.ring; Vw=B.Vw; g=ring['g'][::2]; P=[]
    sk=B.L[-1]; X,F=sk['X'],sk['F']; N=vnorm(X,F); q=X-ring['c']; h=q@ring['ax']; m=(h<-.001)&(h>-.030)&(np.linalg.norm(q,axis=1)<.12); fx,ff=light(B.full[0],B.full[1],30000); alb=rich(Vw,Vw.alb,9.,.42,.45,1.45); col,_,cl,see=paint(X[m],N[m],fx,ff,Vw,alb,{v:np.zeros((Vw.S,Vw.S,3),np.float32) for v in VIEW},[0],power=8.,front=1.15,occ=B.occ); ok=see>.5; ring['own']=ringtable(X[m][ok],col[ok],ring,-.030,0.); return ring
