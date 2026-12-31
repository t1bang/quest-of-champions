# worn91.py : what the new Tone wears over his clothes: title belt with big plate and side plates, black chain with his T1, hood cords, pearl bracelet, watch
# one picture unit is about 1.9 m
import sys; sys.path[:0]=['/home/claude/n3/m4']
from worn90 import *
import belt91
NOIR=(.020,.020,.022)
B9=dict(y=.6345,plate=.0985,cx=0.,side=(.0800,.1270),bar=.0578,shy=.0540)      # middle of the strap, width of the big plate, arc lengths of side plates and bars
def art(a,size,T_,amp=1.15):
    """surface from a drawn plate. size: width of the picture in units, T_: P -> direction to the right"""
    import cv2
    H=cv2.GaussianBlur(a.H,(0,0),.7); gy,gx=np.gradient(H); gx,gy=gx*amp,gy*amp; h,w=a.H.shape
    def f(P,N,U):
        x,y=(U[:,0]*a.k).astype(np.float32),(U[:,1]*a.k).astype(np.float32); g=lambda I:np.concatenate([cv2.remap(I,x[s:s+30000][None],y[s:s+30000][None],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0] for s in range(0,len(x),30000)]); c=g(a.C); m=g(a.M); r=g(a.R); sx,sy=g(gx),g(gy); T=T_(P); T=nrm(T-(T*N).sum(1,keepdims=True)*N); Wd=np.cross(N,T); Wd=np.where(Wd[:,1:2]<0,-Wd,Wd); face=np.clip((U[:,2]),0,1); sm=noise(P,.010,3.)*.05; n2=nrm(N-(T*sx[:,None]-Wd*sy[:,None])*face[:,None]*.62); return c*(1+sm)[:,None]*(.30+.70*face)[:,None],n2,np.clip(r+sm+.04,.05,1),np.where(m>.5,1.79,m),np.zeros(len(P))
    return f
def outline(a):
    """rows of the drawn plate: left and right edge"""
    m=a.mask>.5; r=np.where(m.any(1))[0]; x0=m[r].argmax(1); x1=m.shape[1]-1-m[r][:,::-1].argmax(1); return r/a.k,x0/a.k,x1/a.k
def shell(R,yc,a,unit,s0,nu,nv,t=.0036,cz=0.,up=.0008,curve=1.):
    """a plate bent round the waist. R(angle): distance of the waist from its axis. unit: size of one drawing point. s0: arc length to its middle"""
    y,x0,x1=outline(a); q=np.linspace(0,1,nv); q=.5-.5*np.cos(q*np.pi)*.35-(1-2*q)*.325; q[0],q[-1]=0,1; yy=y[0]+(y[-1]-y[0])*q; l=np.interp(yy,y,x0)+.6; r=np.interp(yy,y,x1)-.6; u=np.linspace(0,1,nu); X_=l[:,None]*(1-u)+r[:,None]*u; Y_=np.repeat(yy[:,None],nu,1); mid=(a.w/a.k/2,a.h/a.k/2); arc=s0+(X_-mid[0])*unit; an=np.linspace(-np.pi,np.pi,721); rr=R(an); S=np.r_[0,np.cumsum(np.hypot(np.diff(rr),(rr[1:]+rr[:-1])/2*np.diff(an)))]; S-=np.interp(0,an,S); A=np.interp(arc,S,an); A0=float(np.interp(s0,S,an)); rad=np.interp(A,an,rr); P=np.stack([np.sin(A)*(rad+up+t),yc-(Y_-mid[1])*unit,cz+np.cos(A)*(rad+up+t)],-1)
    # stiff metal: a little flatter than the waist
    n0=np.array([np.sin(A0),0,np.cos(A0)]); 
    d=((P-P.reshape(-1,3).mean(0))@n0); P=P-n0*(d*(1-curve))[...,None]
    V=P.reshape(-1,3); U=np.stack([X_,Y_,np.ones_like(X_)],-1).reshape(-1,3); k=lambda i,j:i*nu+j; i,j=np.meshgrid(np.arange(nv-1),np.arange(nu-1),indexing='ij'); a_,b,c,e=k(i,j).ravel(),k(i,j+1).ravel(),k(i+1,j).ravel(),k(i+1,j+1).ravel(); K=np.vstack([np.stack([a_,b,e],1),np.stack([a_,e,c],1)]); n=vnorm(V,K); 
    if (n@n0).mean()<0: K=K[:,::-1]; n=-n
    ring=np.r_[[k(0,j) for j in range(nu)],[k(i,nu-1) for i in range(1,nv)],[k(nv-1,j) for j in range(nu-2,-1,-1)],[k(i,0) for i in range(nv-2,0,-1)]]; c=V.mean(0); out_=V[ring]-c; out_-=np.outer(out_@n0,n0); out_=nrm(out_); 
    r0=V[ring]; r1=r0+out_*.0007-n0*.0010; r2=r0+out_*.0004-n0*(t+up+.0025); m=len(ring); V2=np.vstack([V,r0,r1,r2]); U2=np.vstack([U,U[ring]*[1,1,.6],U[ring]*[1,1,.35],U[ring]*[1,1,.1]]); o=len(V); q=np.arange(m); q2=(q+1)%m; W_=np.vstack([np.vstack([np.stack([o+h*m+q,o+h*m+q2,o+(h+1)*m+q2],1),np.stack([o+h*m+q,o+(h+1)*m+q2,o+(h+1)*m+q],1)]) for h in(0,1)]); f=np.cross(V2[W_[:,1]]-V2[W_[:,0]],V2[W_[:,2]]-V2[W_[:,0]]); s=(f*(V2[W_].mean(1)-c-n0*.0)).sum(1); W_=W_ if ((f*np.repeat(np.tile(out_,(1,1)),1,0)[(W_[:,0]-o)%m]).sum(1)).sum()>0 else W_[:,::-1]; return V2,np.vstack([K,W_]),U2,A0,n
def boxes(L):
    """soft-edged boxes: middle, half sizes along the three directions"""
    V=[];K=[];o=0
    for c,T,Wd,n,a,b,d in L: v,k,_=rbox(np.asarray(c),T,Wd,n,a,b,d,na=5,nb=5); V.append(v); K.append(k+o); o+=len(v)
    return np.vstack(V),np.vstack(K)
def pave(col,p=.0011):
    """small stones set close to each other"""
    col=np.asarray(col,float)
    def f(P,N,U):
        q=P/p; c=np.floor(q); w=np.abs(N); ax=w.argmax(1); g=q-c-.5; g[np.arange(len(g)),ax]=0; d=np.sqrt((g**2).sum(1)); h=np.modf(np.abs(np.sin(c@np.array([12.98,78.23,37.71]))*43758.5))[0]; k=np.clip((.50-d)/.08,0,1); t=nrm(N+.55*g*k[:,None]+.42*(np.stack([h-.5,np.modf(h*7.3)[0]-.5,np.modf(h*3.1)[0]-.5],1))*k[:,None]); return col[None]*(.30+.70*k*(.55+.75*h))[:,None],t,np.clip(.10+.22*(1-k),0,1),np.full(len(P),.85),np.zeros(len(P))
    return f
def bos(k,B,hands,tone):
    import print91; print91.prints_rim.J=B.r['A']
    out=[]; r=B.r; A=r['A']; P_={p['name']:p for p in B.L}; top=P_['top']; Xt,Ft,Wt=top['X'],top['F'],top['W']; X,F,W,N=surf(B); yn,ys=low(B,X); trunk=Wt[:,ARM].sum(1)<.22; T=Xt[trunk]; g=B9; yb=g['y']
    m=np.abs(T[:,1]-yb)<.030; cz=float((T[m][:,2].min()+T[m][:,2].max())/2); print('   top from',round(float(Xt[:,1].min()),3),'to',round(float(Xt[:,1].max()),3),'neck',round(yn,3),'shoulder',round(ys,3),'strap wide',np.abs(T[m][:,0]).max().round(3),'deep',T[m][:,2].min().round(3),T[m][:,2].max().round(3))
    S=Wrap(T,(0,0,cz),'y',sm=(1.,1.)); wt=bindto(Xt,Ft,Wt)
    def Rof(y0,y1,sm=10.):
        an=(np.arange(720)+.5)/720*2*np.pi-np.pi; R=np.max([S.rad(an,np.full(720,y)) for y in np.linspace(y0,y1,13)],0); G_=gaussian_filter(R,sm,mode='wrap'); G_=np.maximum(G_,gaussian_filter(np.maximum(R,G_),3.,mode='wrap')); return lambda a:np.interp(np.asarray(a),np.r_[an[0]-2*np.pi/720,an,an[-1]+2*np.pi/720],np.r_[G_[-1],G_,G_[0]])
    Tn=lambda P:np.column_stack([P[:,2]-cz,np.zeros(len(P)),-P[:,0]])/np.maximum(1e-6,np.hypot(P[:,0],P[:,2]-cz))[:,None]
    big,sd=belt91.main(),belt91.side(); un=g['plate']/(big.w/big.k)
    Rm,Rs=Rof(yb-.050,yb+.046),Rof(yb-.028,yb+.028); V,K,U,A0,_=shell(Rm,yb,big,un,0.,37,41,t=.0042,cz=cz,curve=.80); c=np.array([[0,yb,cz+Rm(0.)]]); wb=wt(np.array([[x,yb+y,cz+float(Rm(0.))] for x in(-.03,0,.03) for y in(-.02,0,.02)])); wb=four4(noarms(wb)).mean(0)[None]; out.append(piece('plate',V,K,one(wb,V),art(big,g['plate'],Tn),U,2.3)); print('   belt plate: from',V.min(0).round(3),'to',V.max(0).round(3),'triangles',len(K))
    us=.0345/(sd.w/sd.k)
    for sg in(1,-1):
        for s0 in g['side']: V,K,U,A0,_=shell(Rs,yb,sd,us,sg*s0,15,17,t=.0032,cz=cz,curve=.9); q=np.array([[np.sin(A0)*Rs(A0),yb+y,cz+np.cos(A0)*Rs(A0)] for y in(-.018,0,.018)]); out.append(piece('sideplate',V,K,one(four4(noarms(wt(q))),V),art(sd,.0345,Tn),U,2.0))
        # a turned gold bar between the plates
        an=np.linspace(-np.pi,np.pi,721); rr=Rs(an); L_=np.r_[0,np.cumsum(np.hypot(np.diff(rr),(rr[1:]+rr[:-1])/2*np.diff(an)))]; L_-=np.interp(0,an,L_)
        a0=float(np.interp(sg*g['bar'],L_,an)); p=np.array([np.sin(a0)*(Rs(a0)+.0022),yb,cz+np.cos(a0)*(Rs(a0)+.0022)]); n=np.array([np.sin(a0),0,np.cos(a0)]); h=g['shy']/2; prof=[(-h,.05),(-h+.0015,.75),(-h+.0035,1.25),(-h+.0055,.70),(-h+.0070,1.1),(-h+.0090,1.1),(-h+.0100,.78)]; prof=prof+[(-.010,.86),(-.008,1.2),(-.006,.86),(0,.95)]; prof=prof+[(-d,k_) for d,k_ in prof[-2::-1]]; v,f=lathe(p,np.array([0,1.,0]),n,prof,.0027,.0027,12,2.); w=one(four4(noarms(wt(np.array([[p[0]-n[0]*.002,yb+y,p[2]-n[2]*.002] for y in(-.018,0,.018)])))),v); out.append(piece('beltbar',v,f,w,gold(ro=.17),dens=1.5))
        # studs that close the strap further back
        for s0 in(.182,.200):
            for dy in(-.014,.014): a0=float(np.interp(sg*s0,L_,an)); n=np.array([np.sin(a0),0,np.cos(a0)]); p=np.array([np.sin(a0)*Rs(a0),yb+dy,cz+np.cos(a0)*Rs(a0)]); v,f=dome(p,n,R=.0034,h=.0018); out.append(piece('snap',v,f,one(four4(noarms(wt(p[None]))),v),gold(ro=.18),dens=1.4))
    # ---- the black chain and his T1
    H=NECK; C,nn,i=draped(X,F,W,N,H['side'],H['yside'],H['yfront'],power=H['power'],lift=.0052,n=121,tuck=H['tuck']); V,K,n,m=curb(C,(C,nn),.0128,.0106,.0066,.0032,tilt=.60,nu=10,nv=5); out.append(piece('chain',V,K,perlink(noarms(carry(X,F,W,V)),m),solid(NOIR,.17,.65,.04),dens=1.05)); print('   chain: links',n,'triangles',len(K),'lowest',C[i].round(3),'ends',C[0].round(3))
    p=C[i]; pn=nrm(nn[i]*np.array([0,.6,1.])); up=nrm(np.array([0,1.,0])-pn*pn[1]); rt=np.cross(up,pn); w0=four4(noarms(carry(X,F,W,(p-up*.012)[None])))[0]; W1=lambda V:np.tile(w0,(len(V),1)); at_=lambda x,y,z=0.:p+rt*x+up*y+pn*(z+H['out'])
    v,f=lathe(at_(0,-.0040,.0014),rt,up,[(-.0036,.80),(-.0032,1.),(.0032,1.),(.0036,.80)],.0030,.0062,18,2.6); out.append(piece('bail',v,f,W1(v),solid((.80,.80,.80),.16,1.,.03),dens=1.3)); z=.0046
    Tt=boxes([(at_(-.0030,-.0135),rt,up,pn,.0300,.0082,z),(at_(-.0030,-.0290),rt,up,pn,.0092,.0310,z),(at_(-.0156,-.0168),rt,up,pn,.0048,.0088,z),(at_(.0096,-.0168),rt,up,pn,.0048,.0088,z),(at_(-.0030,-.0436),rt,up,pn,.0160,.0050,z)]); out.append(piece('letterT',*Tt,W1(Tt[0]),pave((.80,.80,.82)),dens=2.2))
    On=boxes([(at_(.0098,-.0330,.0022),rt,up,pn,.0074,.0290,z),(at_(.0060,-.0205,.0022),nrm(rt+up*.55),nrm(up-rt*.55),pn,.0085,.0050,z),(at_(.0098,-.0478,.0022),rt,up,pn,.0165,.0052,z)]); out.append(piece('letter1',*On,W1(On[0]),pave((.62,.045,.075)),dens=2.2))
    # ---- the rolled hem of the hood
    import hood91; Lt=[L for L in B.L if L['name']=='top'][0]; V,K,U,p_,b_=hood91.hem(Lt); out.append(piece('hoodhem',V,K,four4(noarms(carry(Lt['X'],Lt['F'],Lt['W'],V))),hood91.look(p_,b_),U,1.15))
    # ---- cords of the hood, with metal tips
    for sg,ln in((1,H['cord'][0]),(-1,H['cord'][1])):
        x0,y0=sg*H['cx'],H['cy']; q=np.linspace(0,1,18); fx=x0+sg*.006*np.sin(q*2.4)+sg*.004*q; fy=y0-ln*q; ok=(W[:,ARM].sum(1)<.5)&(N[:,2]>.0); T2=cKDTree(X[ok][:,:2]); d,j=T2.query(np.column_stack([fx,fy]),k=9); fz=X[ok][j][:,:,2].max(1); fz=gaussian_filter(fz,1.2,mode='nearest'); C=np.column_stack([fx,fy,fz+.0026]); C[0,2]-=.0045; V,K=tube3(C,.0019,7); w=four4(noarms(carry(X,F,W,V))); 
        def cord(P,Nn,U): t=np.sin(P[:,1]*2400+np.arctan2(P[:,0],P[:,2])*30); return np.array([.012,.0115,.012])[None]*(1+.35*t)[:,None],Nn,np.full(len(P),.86),np.zeros(len(P)),np.zeros(len(P))
        out.append(piece('cord',V,K,w,cord,dens=1.)); e=C[-1]; v,f=lathe(e+np.array([0,.001,0]),np.array([0,-1.,0]),np.array([0,0,1.]),[(-.001,.8),(0,1.),(.0085,1.),(.0095,.7),(.0096,.02)],.0024,.0024,10,2.); out.append(piece('tip',v,f,np.tile(w[-3],(len(v),1)),solid((.62,.62,.63),.22,1.,.03),dens=1.3))
        c=np.array([x0,y0,fz[0]]); d,j=cKDTree(X).query(c[None],k=12); nrmv=nrm(N[j[0]].mean(0)); v,f=lathe(c,nrmv,np.array([0,1.,0]),[(-.001,1.),(.0012,1.),(.0016,.86),(.0014,.55),(.0004,.50)],.0044,.0044,16,2.); out.append(piece('eyelet',v,f,np.tile(w[1],(len(v),1)),solid((.62,.62,.63),.24,1.,.03),dens=1.3))
    # ---- pearls on the right wrist, a watch on the left
    out+=wrist(r,B,hands,X,F,W)
    print('   worn: triangles',sum(len(p['F']) for p in out)); return dict(parts=out,bare={})
def wrist(r,B,hands,X,F,W):
    out=[]; A=r['A']
    for s,off in(('R',-.0125),('L',-.0175)):
        p_,q_=A['Wrist'+s],A['Elbow'+s]; ax=nrm(p_-q_); Xa=armpoints(B,hands,s); q=Xa-p_; t=q@ax; m=(t>off-.008)&(t<off+.008); c=p_+ax*off+(q[m]-t[m][:,None]*ax).mean(0); e1=nrm(np.cross(ax,[0,0,1.])); e2=np.cross(ax,e1); n_=17 if s=='R' else 64; th=np.linspace(0,2*np.pi,n_+1)[:-1]; a_=np.arctan2((Xa[m]-c)@e2,(Xa[m]-c)@e1); d_=np.hypot((Xa[m]-c)@e2,(Xa[m]-c)@e1); R=np.array([np.percentile(d_[np.abs((a_-h+np.pi)%(2*np.pi)-np.pi)<.35],97) for h in th])
        for _ in range(3 if s=='R' else 10): R=.5*R+.25*np.roll(R,1)+.25*np.roll(R,-1)
        def rigid(V): w=carry(X,F,W,V); k_=np.zeros(w.shape[1]); k_[[SI[z+s] for z in('Fore0','Fore1')]]=1; w=w*k_; w/=np.maximum(1e-6,w.sum(1,keepdims=True)); return one(w,V)
        if s=='R':
            g=np.pi*2*np.median(R)/n_/2; V=[];K=[];o=0
            for h,rr in zip(th,R): v,f=lathe(c+(np.cos(h)*e1+np.sin(h)*e2)*(rr+g*.86),ax,e1,[(-q_*g*.80,r_) for q_,r_ in((1.,.03),(.86,.52),(.5,.87),(0,1.),(-.5,.87),(-.86,.52),(-1.,.03))],g*1.02,g*1.02,9,2.); V.append(v); K.append(f+o); o+=len(v)
            P=lambda h,z,up_:c+np.outer(np.cos(h),e1)*(np.interp(h,np.r_[th,2*np.pi],np.r_[R,R[0]])+up_)[:,None]+np.outer(np.sin(h),e2)*(np.interp(h,np.r_[th,2*np.pi],np.r_[R,R[0]])+up_)[:,None]+np.outer(np.ones_like(h),ax)*z; h_=np.linspace(0,2*np.pi,49); v,f=rings([P(h_,z,u) for z,u in((-.0058,-.0006),(-.0058,.0009),(-.0050,.0014),(.0050,.0014),(.0058,.0009),(.0058,-.0006))]); f=outward(v,f,c); out.append(piece('bandr',v,f,rigid(v),solid((.0135,.0130,.0135),.78,0.,.10),dens=1.0))
            V,K=np.vstack(V),np.vstack(K); out.append(piece('pearls',V,K,rigid(V),lambda P,Nn,U:(np.array([.80,.78,.74])[None]*np.ones((len(P),1)),Nn,np.full(len(P),.22),np.full(len(P),.10),np.zeros(len(P))),dens=1.3))
        else:
            P=lambda h,z,up_:c+np.outer(np.cos(h),e1)*(np.interp(h,np.r_[th,2*np.pi],np.r_[R,R[0]])+up_)[:,None]+np.outer(np.sin(h),e2)*(np.interp(h,np.r_[th,2*np.pi],np.r_[R,R[0]])+up_)[:,None]+np.outer(np.ones_like(h),ax)*z; h=np.linspace(0,2*np.pi,49); rows=[P(h,z,u) for z,u in((-.0072,-.0006),(-.0072,.0016),(-.0064,.0022),(.0064,.0022),(.0072,.0016),(.0072,-.0006))]; V,K=rings(rows); K=outward(V,K,c); out.append(piece('watchband',V,K,rigid(V),solid((.013,.013,.014),.55,0.,.04),dens=1.1))
            # the case sits on the outer side of the wrist
            a0,wr,mid,lat,up=handframe(r,s); hh=np.arctan2(up@e2,up@e1)%(2*np.pi); n=nrm(np.cos(hh)*e1+np.sin(hh)*e2); T_=nrm(np.cross(ax,n)); rr=float(np.interp(hh,np.r_[th,2*np.pi],np.r_[R,R[0]])); cc=c+n*(rr+.0032); v,f,uv=rbox(cc,T_,ax,n,.0245,.0285,.0085); w=rigid(v); out.append(piece('case',v,f,w,solid((.045,.047,.05),.24,.9,.03),uv,1.3)); v,f,uv=rbox(cc+n*.0030,T_,ax,n,.0215,.0255,.0052)
            def glass(P,Nn,U): e=np.maximum(np.abs(U[:,0]),np.abs(U[:,1])); ring=np.exp(-((np.hypot(U[:,0]+.25,U[:,1]-.2)-.42)/.05)**2)*(U[:,2]>.3); bar=(np.abs(U[:,1]+.45)<.07)*(np.abs(U[:,0])<.55)*(U[:,2]>.3); return np.array([.004,.004,.005])[None]+ring[:,None]*np.array([.03,.20,.09])+bar[:,None]*np.array([.16,.16,.17]),Nn,np.full(len(P),.06),np.zeros(len(P)),np.zeros(len(P))
            out.append(piece('dial',v,f,w[:1].repeat(len(v),0),glass,uv,1.6))
    return out
NECK=dict(side=.0560,yside=.9050,yfront=.8180,power=1.35,tuck=.014,out=.0040,cx=.0440,cy=.8870,cord=(.108,.128))
