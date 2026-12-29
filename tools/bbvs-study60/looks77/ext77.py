# ext77.py : gloves, wrist bands, watch, necklace: solid pieces made to measure, painted by rule
import sys; sys.path[:0]=['/home/claude/n3/m4']
from bod77 import *
M=1.9            # picture units -> metres, roughly
def noise(P,s,o=0): return vn(P*M/s+o)-.5
def bump(P,N,fs):
    """bend the normal by a height given as a function of the place, in metres"""
    e=.00025/M; h=fs(P); g=np.stack([(fs(P+np.eye(3)[q]*e)-h)/(e*M) for q in range(3)],1); g-=(g*N).sum(1,keepdims=True)*N; return nrm(N-g)
def leather(col,ro=.40,grain=1.,wear=.12,crease=1.):
    col=np.asarray(col,float)
    def f(P,N,U):
        h=lambda Q:.00016*grain*noise(Q,.0016)+.00035*crease*np.abs(noise(Q,.010,3.))**.7*noise(Q,.028,9.); n=noise(P,.012); w=np.clip(noise(P,.030,5.)*2.2,0,1)*wear; return col[None]*(1+.22*n)[:,None]*(1-w)[:,None]+w[:,None]*(col*.55+.10),bump(P,N,h),np.clip(ro+.16*n+.2*w,.08,1),np.zeros(len(P)),np.zeros(len(P))
    return f
def terry(col,ro=.95,ribs=.0032):
    col=np.asarray(col,float)
    def f(P,N,U): r=np.sin(U[:,0]*U[:,2].max()*2*np.pi/ribs); h=lambda Q:.0007*noise(Q,.0016)+.0004*noise(Q,.004,2.); n=noise(P,.0022); return col[None]*(1+.35*n+.12*r)[:,None],bump(P,N,h),np.full(len(P),ro),np.zeros(len(P)),np.zeros(len(P))
    return f
def solid(col,ro,met=0.,n=.05): col=np.asarray(col,float); return lambda P,N,U:(col[None]*(1+n*2*noise(P,.004))[:,None],N,np.clip(ro+.5*n*noise(P,.006,4.),.04,1)*np.ones(len(P)),np.full(len(P),met),np.zeros(len(P)))
def rings(rows,closed=True,n=None):
    """rows of n corners -> faces, first column repeated so patterns close"""
    m=rows[0].shape[0]; V=np.vstack(rows); K=[]
    for j in range(len(rows)-1): i=np.arange(m-1); a,b,c,d=j*m+i,j*m+i+1,(j+1)*m+i,(j+1)*m+i+1; K+=[np.stack([a,b,d],1),np.stack([a,d,c],1)]
    return V,np.vstack(K)
def outward(V,K,mid):
    q=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); return K if (q*(V[K].mean(1)-mid)).sum()>0 else K[:,::-1]
def bandround(X,c0,ax,t0,t1,prof,n=72,sm=10,ell=.55,pct=96):
    """a band round a limb between two heights along ax. prof: (share of the width, height over the skin)"""
    e1=nrm(np.cross(ax,[0,0,1.])); e2=np.cross(ax,e1); p=X-c0; t=p@ax; m=(t>min(t0,t1)-.002)&(t<max(t0,t1)+.002); x,y,t=p[m]@e1,p[m]@e2,t[m]; cx,cy=(np.percentile(x,1)+np.percentile(x,99))/2,(np.percentile(y,1)+np.percentile(y,99))/2; a=np.arctan2(y-cy,x-cx); d=np.hypot(x-cx,y-cy); an=np.arange(n)*2*np.pi/n; r=np.zeros((2,n))
    for i,q in enumerate(an):
        w=np.abs((a-q+np.pi)%(2*np.pi)-np.pi)<.20
        for h in(0,1): u=w&((t>(t0+t1)/2) if h else (t<=(t0+t1)/2)); r[h,i]=np.percentile(d[u],pct) if u.sum()>3 else np.nan
    for h in(0,1): k=~np.isnan(r[h]); r[h]=np.interp(an,an[k],r[h][k],period=2*np.pi) if k.any() else r[1-h]
    for _ in range(sm): r=.5*r+.25*np.roll(r,1,1)+.25*np.roll(r,-1,1)
    A=np.stack([np.ones(n),np.cos(an),np.sin(an),np.cos(2*an),np.sin(2*an)],1)
    for h in(0,1): q=A@np.linalg.lstsq(A,r[h],rcond=None)[0]; r[h]=np.maximum((1-ell)*r[h]+ell*q,r[h]-.0008)
    H=t1-t0; R=[];U=[]; ag=np.r_[an,2*np.pi]; L=2*np.pi*r.mean()
    for h,o in prof: g=np.clip((h-.25)/.5,0,1); q=r[0]*(1-g)+r[1]*g+o; q=np.r_[q,q[:1]]; R.append(c0+ax*(t0+h*H)+np.outer(cx+q*np.cos(ag),e1)+np.outer(cy+q*np.sin(ag),e2)); U.append(np.column_stack([ag/(2*np.pi),np.full(n+1,h),np.full(n+1,L)]))
    V,K=rings(R); return V,outward(V,K,c0+ax*(t0+H/2)+e1*cx+e2*cy),np.vstack(U),dict(e1=e1,e2=e2,cx=cx,cy=cy,r=r,an=an,H=H)
def soft(t,e=.12): return [(.10,-.0014),(.03,-.0004),(0.,.35*t),(.5*e,.80*t),(e,t),(.30,1.08*t),(.5,1.12*t),(.70,1.08*t),(1-e,t),(1-.5*e,.80*t),(1.,.35*t),(.97,-.0004),(.90,-.0014)]
def flatband(t,e=.05): return [(.10,-.0014),(.02,-.0004),(0.,.55*t),(.4*e,.92*t),(e,t),(.5,t),(1-e,t),(1-.4*e,.92*t),(1.,.55*t),(.98,-.0004),(.90,-.0014)]
def limbw(W,V,X,F,near=None):
    w=carry(X,F,W,V); return four4(w)
def piece(name,V,K,W,fn,uvw=None,dens=1.): N=vnorm(V,K); return dict(name=name,X=V,F=K,N=N,D=np.zeros((len(V),1,3)),W=W,kind='fn',fn=fn,uvw=uvw,dens=dens,hi=(V,K,N,W))
def seam(N,U,m):
    """first and last column share one direction"""
    N=N.copy(); N[::m]=N[m-1::m]=nrm(N[::m]+N[m-1::m]); return N
def handframe(r,s):
    a=template_joints(r,s); wr=a['wrist']; mid=nrm((a['f3']+a['f4'])/2-wr); lat=nrm((a['f2']-a['f5'])-((a['f2']-a['f5'])@mid)*mid); up=np.cross(mid,lat)*(1 if s=='R' else -1); th=a['f1']-wr
    if (th-th@mid*mid)@up>0: up=-up
    return a,wr,mid,lat,up
def glovefield(r,s,x,w,cut=.70,thumb=.62):
    """negative where the glove is: palm, back and the first part of every finger"""
    a,wr,mid,lat,up=handframe(r,s); own=np.stack([sum(w[:,SI[q+s+j]] for j in('','PIP','DIP')) for q in FING],1); T=np.zeros((len(x),5))
    for i in range(5): p,q=a[f'k{i+1}1'],a[f'k{i+1}2']; d=nrm(q-p); L=np.linalg.norm(q-p); T[:,i]=(x-p)@d-(cut if i else thumb)*L
    o=np.clip((own-.25)/.35,0,1); o=o*o*(3-2*o); m=o.sum(1); o/=np.maximum(1e-6,m)[:,None]; m=np.clip(m,0,1); return (o*T).sum(1)*m-.02*(1-m)      # no jumps between the fingers, so the edge stays even
def lighter(p,tris):
    """fewer corners in the game, the fine shape stays in the surface"""
    from fin_head import light,nearcarry
    X,F,N,W=p['hi']; e_=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u_,c_=np.unique(e_,axis=0,return_counts=True); b_=np.unique(u_[c_==1]); q_=np.ones(len(X))
    if len(b_): q_=np.where(cKDTree(X[b_]).query(X)[0]<.0028,12.,1.)      # open edges keep their fine line
    x,f=light(X,F,tris,q_); n=nrm(nearcarry(X,N,N,x,vnorm(x,f),.008)); p.update(X=x,F=f,N=n,D=np.zeros((len(x),1,3)),W=four4(carry(X,F,W,x)),fine=True); return p
def glove(k,r,s,hnd,blue,cut=.70,off=.0024,tris=3300):
    """an open-finger fight glove over the hand. hnd: (corners, faces, weights) of the smooth hand"""
    x,g,w=hnd; a,wr,mid,lat,up=handframe(r,s); f=glovefield(r,s,x,w,cut); _,Ah,_=lap(g,len(x))
    for _ in range(6): f=.5*f+.5*(Ah@f)
    q0=(x-wr)@mid; k0=np.clip((-.001-q0)/max(.004,-.001-float(np.percentile(q0,.3))),0,1); rad=(x-wr)-q0[:,None]*mid; x=x-rad*(.95*k0**1.25)[:,None]      # the end at the wrist hides inside the strap
    X1,F1,(I,J,T),ed=isocut(x,g,f); W1=np.vstack([w,w[I]*(1-T)[:,None]+w[J]*T[:,None]]); X1,F1,u=drop2(X1,F1); m=-np.ones(max(u.max(),ed.max())+1,int); m[u]=np.arange(len(u)); ed=m[ed]; W1=W1[u]; F1=pieces(F1,X1,1e-4); mv=np.ones(len(X1)); mv[np.unique(ed)]=.35; X1=taubin(X1,F1,mv*.8,26); N1=vnorm(X1,F1)
    # padding over the knuckles and the back of the hand
    q=X1-wr; L=np.linalg.norm((a['f3']+a['f4'])/2-wr); t=(q@mid)/L; b=(q@lat)/L; dors=np.clip((N1@up-.05)/.45,0,1); pad=np.clip((t-.42)/.14,0,1)*np.clip((1.26-t)/.14,0,1)*np.clip((.62-np.abs(b-.04))/.10,0,1)*dors; groove=np.exp(-((t-.80)/.030)**2)*.5; h=off+.0036*pad*(1-groove)+.0008*np.clip(-(N1@up)*1.2,0,1); X2=X1+N1*h[:,None]; X2=taubin(X2,F1,mv*.6,10); N2=vnorm(X2,F1); X3,F3,src=lip(X2,F1,ed,N2,.0019)
    blue=np.asarray(blue,float); N3=vnorm(X3,F3); FM=dict(wr=wr,mid=mid,lat=lat,up=up,L=L)
    base=leather(blue,.36,1.1,.10)
    def fn(P,N,U):
        c,n2,ro,me,sk=base(P,N,U); q=P-wr; t=(q@mid)/L; b=(q@lat)/L; dz=np.clip((N@up-.1)/.3,0,1); line=np.exp(-((t-.80)/.008)**2)*dz+np.exp(-((np.abs(b-.04)-.60)/.012)**2)*dz*np.clip((t-.40)/.05,0,1)*np.clip((1.2-t)/.05,0,1)+np.exp(-((t-.42)/.010)**2)*dz*(np.abs(b-.04)<.60); line=np.clip(line,0,1); palm=np.clip(-(N@up)*1.5-.2,0,1); c=c*(1-.55*line-.35*palm)[:,None]; return c,n2,np.clip(ro+.25*line+.22*palm,0,1),me,sk
    W3=four4(W1[src]); return lighter(dict(piece('glove'+s,X3,F3,W3,fn,dens=1.15),N=N3,hi=(X3,F3,N3,W3)),tris),f,FM
def necklace(X,F,W,N,yb,yf,zc=0.,link=.0036,r=.0011,gap=.0052,pend=None):
    """a fine chain lying on neck and chest: a tilted cut through the body. yb, yf: heights at the back and in front"""
    m=(np.abs(X[:,0])<.03)&(X[:,1]>min(yb,yf)-.03)&(X[:,1]<yb+.03); zb=X[m&(X[:,2]<X[m,2].mean())][:,2].min(); q=m&(np.abs(X[:,1]-yf)<.02); zf=X[q,2].max(); n=nrm(np.array([0,zf-zb,-(yf-yb)])); n=n if n[1]>0 else -n; o=np.array([0,yb,zb]); s=(X-o)@n; far=(np.abs(X[:,0])>.13)|(X[:,1]>yb+.06)|(X[:,1]<yf-.08); s=np.where(far,-1.,s); X1,F1,_,ed=isocut(X,F,s); L=max((l for l,c in chains(ed)),key=len); C=X1[L]; i=np.argmax(C[:,2]); C=np.roll(C,-i-len(C)//2,axis=0); C=lowpass(C,True,.03); j=np.argmax(C[:,2]); C=np.roll(C,-j-len(C)//2,axis=0)
    ang=np.arctan2(C[:,0],C[:,2]-(zb+zf)/2); C[:,1]-=.010*np.exp(-(C[:,0]/.022)**2)*(C[:,2]>(zb+zf)/2); tr=cKDTree(X); d,j=tr.query(C,k=5); w=1/(d+1e-4); w/=w.sum(1,keepdims=True); nn=nrm((N[j]*w[...,None]).sum(1)); C=C-nn*(((C-(X[j]*w[...,None]).sum(1))*nn).sum(1,keepdims=True)); C=np.vstack([C,C[:1]]); nn=np.vstack([nn,nn[:1]])
    for _ in range(6): nn[1:-1]=nrm(nn[:-2]+2*nn[1:-1]+nn[2:])
    V,K=chain(C*M,nn,link=link,r=r,gap=gap,seg=8,sid=5); V=V/M; i=np.argmin(np.where(C[:,2]>(zb+zf)/2,C[:,1],9)); return V,K,C[i],nn[i]
def hangchain(X,F,W,N,side,yside,yback,yfront,r=.00125,n=150,lift=.0020):
    """a fine chain from the back of the neck over both sides of it, hanging down in front. side: half width where it leaves the neck"""
    from gear77 import tube3
    ok=W[:,ARM].sum(1)<.6; ft=np.where(ok&(N[:,2]>.05)&(np.abs(X[:,0])<side*1.6)&(X[:,1]<yside+.03))[0]; tf=cKDTree(X[ft][:,:2]); P=[]
    u=np.linspace(-1,1,61); fx=u*side; fy=yfront+(yside-yfront)*np.abs(u)**1.45; d,j=tf.query(np.column_stack([fx,fy]),k=6); w=1/(d+.002); w/=w.sum(1,keepdims=True); fz=(X[ft][j][:,:,2]*w).sum(1); zs=(fz[0]+fz[-1])/2; bk=np.where(ok&(X[:,1]>min(yside,yback)-.03)&(X[:,1]<yback+.04)&(np.abs(X[:,0])<side*1.5))[0]; zb=X[bk][np.abs(X[bk,0])<.02][:,2].min(); 
    a=np.linspace(np.pi/2,3*np.pi/2,41)[1:-1]; bx=side*np.sin(a); by=yside+(yback-yside)*np.clip(-np.cos(a),0,1)**.8; q=(zs-zb); bz=zs+np.cos(a)*q; t2=cKDTree(X[bk]); C=np.vstack([np.column_stack([fx,fy,fz]),np.column_stack([bx,by,bz])]); C=np.vstack([C[30:],C[:30]]); C=np.roll(C,len(C)//2,axis=0); tr=cKDTree(X[ok]); Xo,No=X[ok],N[ok]
    for _ in range(5): d,j=tr.query(C,k=6); w=1/(d+1e-3); w/=w.sum(1,keepdims=True); nn=nrm((No[j]*w[...,None]).sum(1)); C=C-nn*(((C-(Xo[j]*w[...,None]).sum(1))*nn).sum(1)-r-lift)[:,None]; C=lowpass(C,True,.02)
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.vstack([C,C[:1]]),axis=0),axis=1))]; g=np.linspace(0,L[-1],n); D=np.vstack([C,C[:1]]); D=np.stack([np.interp(g,L,D[:,i]) for i in range(3)],1); V,K=tube3(D,r,6); i=int(np.argmin(np.where(D[:,2]>(zs+zb)/2,D[:,1],9))); d,j=tr.query(D[i],k=8); pn=nrm(No[j].mean(0)); print('   chain',round(L[-1],3),'long, lowest at',D[i].round(3)); return V,K,D[i],pn
def cross(p,n,h=.0245,w=.0155,t=.0019,b=.0033):
    """a small cross hanging from p, lying on a surface facing n"""
    u=nrm(np.array([0,1.,0])-n*n[1]); s=np.cross(u,n); V=[];K=[]
    def bar(c,a,la,bb,lb):      # bevelled bar
        q=[(-1,-1),(1,-1),(1,1),(-1,1)]; i0=len(V); R=[]
        for z,e in((0,1.),(t*.62,1.),(t,.62)): R.append([c+a*(x*(la-(1-e)*lb))+bb*(y*lb*e)+n*z for x,y in q])
        for r_ in R: V.extend(r_)
        for j in range(2):
            for i in range(4): a0,b0,c0,d0=i0+j*4+i,i0+j*4+(i+1)%4,i0+(j+1)*4+i,i0+(j+1)*4+(i+1)%4; K.extend([[a0,b0,d0],[a0,d0,c0]])
        K.extend([[i0+8,i0+9,i0+10],[i0+8,i0+10,i0+11]])
    top=p-u*.0030+n*.0012; bar(top-u*h/2,u,h/2,s,b/2); bar(top-u*h*.30,s,w/2,u,b/2); V=np.array(V); K=np.array(K); x=V[K].reshape(-1,3); f=np.arange(len(x)).reshape(-1,3); return x,f
