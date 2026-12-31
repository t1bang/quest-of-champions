# skirt90.py : the neck of the first four carries on into the collar. those rows get skin of their own (mirrored from just above) and not one smeared line
from pit92 import *
def grid(skirt,p):
    """the packer's own rows stay for their places; the faces are laid on a clean grid with room for paint"""
    o=skirt(p); n,m,b=o['skirt']; K=o['F'][len(p['F']):].reshape(-1,3,2,3); i=K[:,0,0,2]-n; j=K[:,0,1,2]-n; nx=dict(zip(i.tolist(),j.tolist())); s=[int(i[np.argmin(p['X'][b[i],2])])]; seen={s[0]}
    while nx.get(s[-1]) is not None and nx[s[-1]] not in seen: s.append(nx[s[-1]]); seen.add(s[-1])
    c=len(s); s=np.array(s+[s[0]]); g=len(o['X']); w=c+1; F=[]
    for q in range(3):
        for k in range(c): a,b_,a1,b1=g+q*w+k,g+q*w+k+1,g+(q+1)*w+k,g+(q+1)*w+k+1; F+=[[b_,a,a1],[b_,a1,b1]]
    src=np.concatenate([b[s]]+[n+q*m+s for q in range(3)]); o['F']=np.vstack([p['F'],np.array(F)])
    for k in('X','N','uv','D'): o[k]=np.concatenate([o[k],o[k][src]*(1 if k!='D' else np.r_[np.ones(w),np.zeros(3*w)][:,None,None])])
    o['skirt']=(n,m,b); o['grid']=(g,w,src); print('   neck rows: loop of',c,'of',m); return o
def room(have,h,w,pad=4):
    a=np.pad(np.cumsum(np.cumsum(have.astype(np.int32),0),1),((1,0),(1,0))); H,W=h+2*pad,w+2*pad; s=a[H:,W:]-a[:-H,W:]-a[H:,:-W]+a[:-H,:-W]; y,x=np.nonzero(s==0); return None if not len(y) else (int(y[0])+pad,int(x[0])+pad)
def paint(P,off,Xb,N,uv,h):
    """after the rows have been fitted into the collar"""
    for i,p in enumerate(P):
        if 'grid' not in p: continue
        g,w,src=p['grid']; o=off[i]; Xb[o+g:o+g+4*w]=Xb[o+src]; N[o+g:o+g+4*w]=N[o+src]; R=Xb[o+g:o+g+4*w].reshape(4,w,3); tex=h['tex']; T=tex['base'].shape[0]; L=np.linalg.norm(np.diff(R[0],axis=0),axis=1).sum(); dp=np.r_[0,np.cumsum(np.linalg.norm(np.diff(R,axis=0),axis=2).mean(1))]; at=None
        for d in(900.,700.,520.,400.):
            W_,H_=int(np.ceil(L*d))+4,int(np.ceil(dp[-1]*d))+4; at=room(tex['have'],H_,W_)
            if at: break
        if not at: print('   no room for the neck rows'); continue
        y0,x0=at; cu=np.r_[0,np.cumsum(np.linalg.norm(np.diff(R[0],axis=0),axis=1))]; U=np.stack([np.tile(x0+2+cu*d,4),np.repeat(y0+2+dp*d,w)],1)/T; uv[o+g:o+g+4*w]=U
        # places of the texels, then the same way up over the edge
        X,Y=np.meshgrid(np.arange(W_),np.arange(H_)); u=np.clip((X+.5-2)/d,0,L); v=np.clip((Y+.5-2)/d,0,dp[-1]); at_=lambda r:np.stack([np.interp(u.ravel(),cu,R[r][:,k]) for k in range(3)],1); rows=np.stack([at_(r) for r in range(4)]); q=np.clip(np.searchsorted(dp,v.ravel(),side='right')-1,0,2); f=((v.ravel()-dp[q])/np.maximum(1e-6,dp[q+1]-dp[q]))[:,None]; k=np.arange(len(q)); S=rows[q,k]*(1-f)+rows[q+1,k]*f; E=rows[0]
        n0=p['skirt'][0]; F=p['F'][:-(3*(w-1)*2)]; Xs=Xb[o:o+n0]; c=E.mean(0); F=F[(np.abs(Xs[F].mean(1)[:,1]-c[1])<.09)&(np.linalg.norm((Xs[F].mean(1)-c)[:,[0,2]],axis=1)<.16)]; yy,xx,t,bw=texels(p['uv'][:n0],F,T); Pt=(Xs[F[t]]*bw[...,None]).sum(1); B=tex['base'][yy,xx].astype(np.float32); m=tex['mat'][yy,xx].astype(np.float32); tr=cKDTree(Pt); e_=tr.query(R[0],k=40)[1]; md=np.median(B[e_].reshape(-1,3),0); lu=B@np.array([.3,.55,.15]); ok=(lu>.55*(md@np.array([.3,.55,.15])))&(lu<1.7*(md@np.array([.3,.55,.15])))&(m[:,2]>.25)&(m[:,2]<.62); yy,xx,Pt=yy[ok],xx[ok],Pt[ok]; tr=cKDTree(Pt)
        up=np.array([0,1.,0]); M=E+(E-S)*.55+up*(np.linalg.norm(E-S,axis=1)*.45)[:,None]; di,j=tr.query(M,k=3,workers=2); ww=1/(di+.0004)**2; ww/=ww.sum(1,keepdims=True); de=(v.ravel()/dp[-1])[:,None]; sh=(H_,W_,3)
        for a in('base','nrm','mat'):
            V=(tex[a][yy[j],xx[j]].astype(np.float32)*ww[...,None]).sum(1)
            if a=='nrm':      # the lean follows the rows, the fine relief stays
                nr=nz(np.cross(np.gradient(S.reshape(sh),axis=0).reshape(-1,3),np.gradient(S.reshape(sh),axis=1).reshape(-1,3))); out=S-c; out[:,1]=0; nr*=np.sign((nr*out).sum(1,keepdims=True)+1e-9); ne=nr.reshape(sh)[2:4].mean(0); ne=np.tile(ne,(H_,1)); V=nz(nz(V)+(nr-ne)*.85)
            if a=='mat': V[:,0]*=1-.35*de[:,0]
            if a=='base': V*=1-.12*de
            tex[a][y0:y0+H_,x0:x0+W_]=V.reshape(sh)
        tex['have'][y0:y0+H_,x0:x0+W_]=True; print('   neck rows painted',W_,'x',H_,'at',(x0,y0),'density',d,'deep %.3f'%dp[-1])
