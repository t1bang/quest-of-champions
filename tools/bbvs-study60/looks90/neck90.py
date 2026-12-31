# neck90.py : where the head sits on the body. the lower edge of the head lies on the neck, and carries the neck's own paint, relief and shine there, so no line shows
from pit92 import *
def real(p):
    """faces with paint of their own. the last rows under the edge have none, they only close the gap inside the neck"""
    u=p['uv'][p['F']]; a=np.abs((u[:,1,0]-u[:,0,0])*(u[:,2,1]-u[:,0,1])-(u[:,1,1]-u[:,0,1])*(u[:,2,0]-u[:,0,0])); return a>2e-9
def low(p,G):
    """the open edge under the chin and round the neck: the lowest one"""
    b=None
    for l,cl in loops(p['F'][real(p)],G):
        L=np.linalg.norm(np.diff(G[l],axis=0),axis=1).sum()
        if L>.2 and (b is None or G[l][:,1].mean()<b[1]): b=(l,G[l][:,1].mean())
    return None if b is None else b[0]
def dense(P,step=.002):
    Q=np.vstack([P,P[:1]]); d=np.linalg.norm(np.diff(Q,axis=0),axis=1); u=np.r_[0,np.cumsum(d)]; t=np.arange(0,u[-1],step); return np.stack([np.interp(t,u,Q[:,i]) for i in range(3)],1)
def bodyskin(B): n=[p['name'] for p in B]; return B[n.index('skin') if 'skin' in n else n.index('body')]
def fit(G,P,off,B,log=True):
    i=[p['name'] for p in P].index('skin'); s=slice(off[i],off[i+1]); g=G[s].copy(); l=low(P[i],g)
    if l is None: return G
    E=dense(g[l]); dE=cKDTree(E).query(g)[0]; b=bodyskin(B); c=E.mean(0); F=b['F'][np.linalg.norm(b['G'][b['F']].mean(1)-c,axis=1)<.16]; sz=np.stack([np.linalg.norm(b['G'][F[:,i_]]-b['G'][F[:,(i_+1)%3]],axis=1) for i_ in range(3)],1).max(1); Q=samples(np.c_[b['G'],vn_(b['G'],b['F'])],F,step=.003,size=sz); t=cKDTree(Q[:,:3]); m=np.flatnonzero(dE<.020); d,j=t.query(g[m],k=10); w=np.exp(-(d/.005)**2)+1e-9; w/=w.sum(1,keepdims=True); n=nz((Q[j,3:]*w[...,None]).sum(1)); tg=(Q[j,:3]*w[...,None]).sum(1); h=((g[m]-tg)*n).sum(1); inn=np.ones(len(g),bool); inn[P[i]['F'][real(P[i])].ravel()]=False; mv=np.where(inn[m],np.maximum(0,h+.0030),(h-.0006)*(1-ss(.001,.020,dE[m])))*(1-ss(.014,.024,d[:,0])); g[m]-=n*mv[:,None]; G=G.copy(); G[s]=g; log and print('   neck: edge of the head laid on the body, corners',len(m),'moved by up to %.1f mm'%(np.abs(mv).max()*1000)); return G
def tone(tex,G,P,off,B,bt,reach=.045,log=True):
    """paint near the edge goes over into the paint of the neck"""
    i=[p['name'] for p in P].index('skin'); g=G[off[i]:off[i+1]]; p=P[i]; l=low(p,g)
    if l is None: return
    E=dense(g[l]); T=tex['base'].shape[0]; tb=bt['base'].shape[0]; b=bodyskin(B); c=E.mean(0); near=np.linalg.norm(g[p['F']].mean(1)-c,axis=1)<.20; F=p['F'][near&real(p)]; yy,xx,tt,bw=texels(p['uv'],F,T); f=F[tt]; X=(g[f]*bw[...,None]).sum(1); dE,jE=cKDTree(E).query(X); k=dE<reach; yy,xx,X,dE,jE=yy[k],xx[k],X[k],dE[k],jE[k]
    fb=b['F'][np.linalg.norm(b['G'][b['F']].mean(1)-c,axis=1)<.20]; src,Tb=(b['own'],b['T']) if 'own' in b else (bt,tb); y2,x2,t2,w2=texels(b['uv'],fb,Tb); f2=fb[t2]; Xb=(b['G'][f2]*w2[...,None]).sum(1); mb=src['mat'][y2,x2]; ok=(mb[:,2]>.25)&(mb[:,2]<.62); y2,x2,Xb=y2[ok],x2[ok],Xb[ok]; tr=cKDTree(Xb); d,j=tr.query(X,k=4,workers=2); w=1/(d+.0005)**2; w/=w.sum(1,keepdims=True); get=lambda q:(src[q][y2[j],x2[j]]*w[...,None]).sum(1)
    # how much lighter or darker the neck is than the head, along the edge
    tl=cKDTree(X); hc=tex['base'][yy,xx]; nb=np.array([np.median(hc[q],0) if len(q)>20 else np.full(3,np.nan) for q in tl.query_ball_point(E,.014)]); dn_,jn=tr.query(E,k=60); nc=np.median(src['base'][y2[jn],x2[jn]],1); R=np.clip(nc/np.maximum(nb,1e-3),.5,2.); bad=~np.isfinite(R).all(1)|(dn_[:,0]>.02); 
    if bad.all(): return
    R[bad]=np.median(R[~bad],0); n=len(R); fq=np.exp(-(np.arange(n//2+1)/6.)**2); R=np.fft.irfft(np.fft.rfft(R,axis=0)*fq[:,None],n,axis=0); a=1-ss(0,reach,dE); col=hc*(1+(R[jE]-1)*a[:,None]); w1=(1-ss(.002,.020,dE))*(1-ss(.006,.012,d[:,0])); q=w1[:,None]; tex['base'][yy,xx]=col*(1-q)+get('base')*q; nn=tex['nrm'][yy,xx]*(1-q)+get('nrm')*q; tex['nrm'][yy,xx]=nn/np.maximum(1e-6,np.linalg.norm(nn,axis=1,keepdims=True)); mh=tex['mat'][yy,xx]; mm=get('mat'); mh[:,:2]=mh[:,:2]*(1-q)+mm[:,:2]*q; tex['mat'][yy,xx]=mh; log and print('   neck: texels brought together',len(yy),'colour of neck over head',np.median(R,0).round(2))
