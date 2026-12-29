# fin_head.py : finished head set for the game. light meshes, one texture sheet, face expressions, eyes, teeth, jewellery
import sys; sys.path.insert(0,'/home/claude/n1/py')
from head75 import *
from t_head import ball,disc,ACTS,lab_
import pieces75
from pieces75 import pmask,PC
import bake75
from bake75 import simplify,unwrap,texels,occlusion,lin,srgb,fillfrom
from scipy.spatial import cKDTree
from extra75 import ribbons,isocut
def nearcarry(X0,N0,A0,X,N,al=.03):
    t=cKDTree(np.column_stack([X0,N0*al])); o=np.zeros((len(X),A0.shape[1]))
    for a in range(0,len(X),300000):
        d,j=t.query(np.column_stack([X[a:a+300000],N[a:a+300000]*al]),k=3,workers=2); w=1/(d+1e-5)**2; w/=w.sum(1,keepdims=True); o[a:a+300000]=(A0[j]*w[...,None]).sum(1)
    return o
def dirs(n):
    i=np.arange(n)+.5; ph=np.pi*(1+5**.5)*i; c=1-2*i/n; s=np.sqrt(1-c*c); return np.stack([np.cos(ph)*s,c,np.sin(ph)*s],1)
def seen(X,F,n=110,res=900):
    lo,hi=X.min(0),X.max(0); C=(lo+hi)/2; sc=res*.96/np.linalg.norm(hi-lo); hit=np.zeros(len(F),bool)
    for d in dirs(n):
        up=np.array([0,1.,0]) if abs(d[1])<.9 else np.array([1.,0,0]); u=nrm(np.cross(up,d)); v=np.cross(d,u); Q=(X-C)@np.stack([u,v,d],1); P=np.column_stack([Q[:,:2]*sc+res/2,Q[:,2]*sc]); _,i=raster(P,F,res); hit[np.unique(i[i>=0])]=True
    return hit
def grow(F,hit,n,k=2):
    for _ in range(k): v=np.zeros(n,bool); v[F[hit]]=True; hit=v[F].any(1)
    return hit
def light(X,F,target,q=None):
    import pymeshlab as pm
    ms=pm.MeshSet(); m=pm.Mesh(X,F) if q is None else pm.Mesh(X,F,v_scalar_array=q); ms.add_mesh(m); ms.meshing_remove_unreferenced_vertices(); ms.meshing_decimation_quadric_edge_collapse(targetfacenum=int(target),qualitythr=.35,preserveboundary=True,boundaryweight=3.,preservenormal=True,optimalplacement=True,planarquadric=True,planarweight=.002,qualityweight=q is not None); m=ms.current_mesh(); return m.vertex_matrix().copy(),m.face_matrix().copy()
def tuck(k,X,F,P):
    """skull under a hat or curls stays inside them"""
    d=np.load(O+k+'_p1.npz'); ok,Xr,Zr=d['ok'],d['Xr'],d['Zr']; Vw=HV(k); S=Vw.S; M={v:cv2.erode(cv2.morphologyEx((pmask(k,v,Vw.cl[v])|(Vw.im[v][...,3]<128)).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)),np.ones((45,45),np.uint8))>0 for v in VIEW}; n=vnorm(X,F); cov=np.zeros(len(X)); tot=np.zeros(len(X))
    for v in VIEW:
        f=np.clip(n@DIR[v],0,1); q=proj(X,v,S,S); x=np.clip(q[:,0].astype(int),0,S-1); y=np.clip(q[:,1].astype(int),0,S-1); cov+=f*M[v][y,x]; tot+=f
    c=cov/np.maximum(1e-6,tot); rr=np.where(ok)[0]; r=S-X[:,1]*U; p=PC[k]['p']; m=.045; q=[np.interp(r,rr,a[rr]) for a in(Xr[:,0],Xr[:,1],Zr[:,0],Zr[:,1])]; a,b=(q[1]-q[0])/2-m,(q[3]-q[2])/2-m; cx,cz=(q[0]+q[1])/2,(q[2]+q[3])/2; rho=(np.abs((X[:,0]-cx)/np.maximum(.02,a))**p+np.abs((X[:,2]-cz)/np.maximum(.02,b))**p)**(1/p); w=np.clip((c-.80)/.18,0,1); b0,b1,t0,t1=EARBOX[k]; zc=X[:,2]*U+S/2; w=w*(1-np.exp(-(np.clip(np.maximum(b0-zc,zc-b1-40),0,None)/22)**2)*np.exp(-(np.clip(np.maximum(t0-r,r-t1),0,None)/16)**2)); T=X.copy(); s=np.where(rho>1,1/rho,1); T[:,0]=cx+(X[:,0]-cx)*s; T[:,2]=cz+(X[:,2]-cz)*s; top=(S-rr.min())/U-.075; T[:,1]=np.minimum(T[:,1],top-.25*np.clip(T[:,1]-top,0,.4)); D=(T-X)*w[:,None]; _,An,_=lap(F,len(X))
    for _ in range(12): D=.5*D+.5*(An@D)
    return X+D*np.clip(c*1.2-.2,0,1)[:,None]
def blink(X,LP,eyes,d0):
    """lids turn about the eyeball until the edges meet. d0: the template's own blink, used as weights"""
    D=np.zeros_like(X); m=np.linalg.norm(d0,axis=1)
    for l,(C,r) in zip(LP,eyes):
        L=X[l]; near=np.linalg.norm(X-C,axis=1)<r*3.; an=lambda P:np.arctan2(P[:,1]-C[1],P[:,2]-C[2]); x0,x1=L[:,0].min(),L[:,0].max(); g=np.linspace(x0,x1,24); aL=an(L); mid=np.interp(L[:,0],g,[np.median(aL)]*24); xs=(L[:,0]-x0)/(x1-x0); yl=np.interp(xs,[0,1],[L[L[:,0].argmin(),1],L[L[:,0].argmax(),1]]); up=L[:,1]>yl; iu=np.where(up)[0][np.argsort(L[up,0])]; il=np.where(~up)[0][np.argsort(L[~up,0])]; U_=lambda x:np.interp(x,L[iu,0],aL[iu]); Lo=lambda x:np.interp(x,L[il,0],aL[il]); w=np.clip(m/np.maximum(1e-9,np.percentile(m[l][up],85)),0,1)*near; down=(d0[:,1]<0)
        th=(Lo(X[:,0])-U_(X[:,0]))*w*np.where(down,.93,-.07)*np.where(down,1,1); y,z=X[:,1]-C[1],X[:,2]-C[2]; c_,s_=np.cos(th),np.sin(th); P=X.copy(); P[:,1]=C[1]+y*c_+z*s_; P[:,2]=C[2]+z*c_-y*s_; bulge=1+.010/r*np.sin(np.pi*np.clip(w,0,1)); D+=(P-X)*(w>0)[:,None]
    return D
def tooth(M,w,h,up,s,n=26):
    """a row of teeth on an arc"""
    ph=np.linspace(-1.25,1.25,n); x=np.sin(ph)*w/np.sin(1.25); z=(np.cos(ph)-1)*w*1.15; V=[];uv=[]
    for j,(yy,dz) in enumerate(((0,-.004),(.18,.004),(.75,.006),(1.25,-.002))): V+=[[a,(yy*h if up else -yy*h),b+dz*s] for a,b in zip(x,z)]; uv+=[[i/(n-1),yy/1.25] for i in range(n)]
    F=[]
    for j in range(3):
        for i in range(n-1): a,b,c,d=j*n+i,j*n+i+1,(j+1)*n+i,(j+1)*n+i+1; F+=[[a,b,c],[b,d,c]] if up else [[a,c,b],[b,c,d]]
    return np.array(V)*[1,1,1]+M,np.array(F),np.array(uv)
def torus(C,R1,r,ax,a0=0,a1=2*np.pi,nu=22,nv=8):
    """ring round axis ax through C"""
    ax=nrm(np.array(ax,float)); u=nrm(np.cross(ax,[0,0,1.] if abs(ax[2])<.9 else [0,1.,0])); v=np.cross(ax,u); full=abs(a1-a0-2*np.pi)<1e-6; A=np.linspace(a0,a1,nu,endpoint=not full); V=[];F=[]
    for a in A:
        d=np.cos(a)*u+np.sin(a)*v
        for j in range(nv): b=2*np.pi*j/nv; V.append(C+d*(R1+r*np.cos(b))+ax*r*np.sin(b))
    m=len(A) if full else len(A)-1
    for i in range(m):
        for j in range(nv): a,b,c,d=i*nv+j,i*nv+(j+1)%nv,((i+1)%len(A))*nv+j,((i+1)%len(A))*nv+(j+1)%nv; F+=[[a,c,b],[b,c,d]]
    V,F=np.array(V),np.array(F); 
    q=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); 
    if (q*(V[F].mean(1)-V[F].mean((0,1)))).sum()<0 and full: F=F[:,::-1]
    return V,F
def sphere(C,r): return ball(np.array(C,float),r,14,9)
def patch(k,Vw,X,F):
    """a leather eye patch over the face"""
    c=Vw.cl['front']; m=disc(c); m=cv2.erode(m.astype(np.uint8),np.ones((9,9),np.uint8)); S=Vw.S; ys,xs=np.where(m); cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; ra,rb=(xs.max()-xs.min())/2,(ys.max()-ys.min())/2; z,_=raster(cam(X,'front',S,S),F,S); th=np.radians(CH[k]['yaw']); V=[];Fc=[]; nr,na=9,40
    zz=cv2.GaussianBlur(np.where(z<-1e20,np.nan,z).astype(np.float32),(0,0),1); base=[]
    for i in range(nr+1):
        q=i/nr
        for j in range(na): a=2*np.pi*j/na; base.append((cx+ra*q*np.cos(a),cy+rb*q*np.sin(a),q))
    base=np.array(base); d=z[base[:,1].astype(int).clip(0,S-1),base[:,0].astype(int).clip(0,S-1)]/U; 
    # one smooth shell: a plane through the rim plus a dome
    rim=base[:,2]>.95; A=np.column_stack([base[:,0]-cx,base[:,1]-cy,np.ones(len(base))]); pl=np.linalg.lstsq(A[rim],d[rim],rcond=None)[0]; dep=A@pl; dep=np.maximum(dep+.055*(1-base[:,2]**2)**.8+.010,d*0+dep+.010); need=(d-dep)[base[:,2]<.97]; dep+=max(0,np.percentile(need,99.5)+.004); xc=(base[:,0]-S/2)/U; Y=(S-base[:,1])/U; P=np.column_stack([np.cos(th)*xc-np.sin(th)*dep,Y,np.sin(th)*xc+np.cos(th)*dep])
    for i in range(nr):
        for j in range(na): a,b,c_,e=i*na+j,i*na+(j+1)%na,(i+1)*na+j,(i+1)*na+(j+1)%na; Fc+=([[a,b,c_],[b,e,c_]] if i else [[a,e,c_]])
    # a rim that turns back towards the skin
    b0=len(P); rimv=P[-na:]; P=np.vstack([P,rimv-[0,0,.03]]); 
    for j in range(na): a,b,c_,e=b0-na+j,b0-na+(j+1)%na,b0+j,b0+(j+1)%na; Fc+=[[a,b,c_],[b,e,c_]]
    Fc=np.array(Fc); n=vnorm(P,Fc); 
    if n[5*na,2]<0: Fc=Fc[:,::-1]
    return P,Fc
EYES={'toneh':('5a3216','2a1408'),'dachamanh':('6b3d1a','301a0a'),'tonyth':('5a3216','2a1408'),'oxh':('66757c','252f36')}
def rgb(h): return np.array([int(h[i:i+2],16) for i in(0,2,4)])/255.
def metalcolor(col,met):
    """gold and steel instead of painted yellow and grey"""
    lum=col@np.array([.3,.6,.1]); sat=(col.max(1)-col.min(1))/np.maximum(.02,col.max(1)); g=np.clip((sat-.35)/.25,0,1)[:,None]; t=np.array([1.,.60,.17])*g+np.array([.60,.585,.57])*(1-g); v=np.clip(lum/np.where(g[:,0]>.5,.45,.35),.25,1.25)[:,None]; return np.where(met[:,None]>.5,t*(.35+.65*np.minimum(v,1.)),col)
def eyecolor(d,k,rng):
    """linear colour for directions d on the eyeball"""
    a=np.arccos(np.clip(d[:,2],-1,1)); ph=np.arctan2(d[:,1],d[:,0]); ir,pu=.555,.215; A,B=[lin(rgb(h)) for h in EYES[k]]; n1=.5+.5*np.sin(ph*37+3*np.sin(ph*9)); n2=.5+.5*np.sin(ph*71+2*np.sin(ph*13)); t=np.clip((a-pu)/(ir-pu),0,1); I=A[None]*(.55+.75*(n1*.6+n2*.4))[:,None]*(1.25-.75*t[:,None]**2); I=I*(1-.75*np.clip((t-.82)/.18,0,1))[:,None]+B*.25*np.clip((t-.82)/.18,0,1)[:,None]; w=np.array([.60,.56,.52]); vein=np.clip(.55+.45*np.sin(ph*23+a*9+2*np.sin(ph*7)),0,1)**6*np.clip((a-.65)/.6,0,1)*.35; sc=w[None]*(1-np.array([.05,.55,.55])[None]*vein[:,None]); e=np.clip((a-ir)/.05,0,1)[:,None]; c=I*(1-e)+sc*e; p=np.clip((a-pu)/.03,0,1)[:,None]; return c*p+np.array([.004,.003,.003])*(1-p)
def gaze(k,Vw,eyes):
    """where the irises sit in the front picture, as a turn of each eyeball"""
    from head75 import white
    S=Vw.S; im=cv2.cvtColor(Vw.im['front'][...,:3],cv2.COLOR_BGR2LAB).astype(np.float32); o=[]
    for (C,r),q in zip(eyes,white(k)):
        if q is None: o.append(None); continue
        m=np.zeros((S,S),np.uint8); cv2.fillPoly(m,[np.round(q).astype(np.int32)],1); m=cv2.erode(m,np.ones((5,5),np.uint8))>0; L=im[...,0]; t=np.percentile(L[m],38); d=m&(L<t); ys,xs=np.where(d); x=np.median(xs)+.5; y=np.median(ys)+.5; ix,iy=(x-S/2)/U,(S-y)/U; th=np.radians(CH[k]['yaw']); cx=C[0]*np.cos(th)+C[2]*np.sin(th); o.append((np.clip((ix-cx)/r,-.4,.4),np.clip((iy-C[1])/r,-.35,.35)))
    g=[v for v in o if v is not None]; my=np.mean([v[1] for v in g]); mx=np.mean([v[0] for v in g]); print('   gaze',[None if v is None else np.round(v,3).tolist() for v in o]); return [None if v is None else (v[0]-mx*.6,my) for v in o]
def hiN(Vw,sig):
    """fine surface detail of the pictures without their broad slopes"""
    o={}
    for v in VIEW:
        m=Vw.M[v].astype(np.float32); w=cv2.GaussianBlur(m,(0,0),sig); n=cv2.GaussianBlur(Vw.N[v]*m[...,None],(0,0),sig)/np.maximum(.08,w)[...,None]; o[v]=((Vw.N[v]-n)*(m*np.clip((w-.55)/.35,0,1))[...,None]).astype(np.float32)
    return o


ROUGH=[.56,.93,.42,.86,.27,.72,.50,.36,.05,.22]      # skin cotton leather denim metal hair shoe satin eye tooth
def paint(P,N,XX,FF,Vw,alb,det,allow,power=14.,front=1.4,sig=None,occ=None,expect=None,views=VIEW,ban=None,turn=None):
    """colour, fine normal detail, class and how well seen, from the four pictures"""
    S=Vw.S; n=len(P); col=np.zeros((n,3)); dn=np.zeros((n,3)); cl=np.zeros((n,8)); W=np.zeros(n); best=np.zeros(n)
    for v in views:
        z,_=raster(cam(XX,v,S,Vw.by[v]),FF,S); c=cam(P,v,S,Vw.by[v]); x=np.clip(c[:,0].astype(int),0,S-1); y=np.clip(c[:,1].astype(int),0,S-1); f=N@DIR[v]; vis=(c[:,2]>z[y,x]-9)&(f>.06)
        if occ is not None: vis&=c[:,2]>occ[v][y,x]-14
        cls=Vw.cl[v]; ok=np.isin(cls,allow)&(Vw.im[v][...,3]>200); ok=ok if ban is None else ok&~ban(v,cls); ok=cv2.erode(ok.astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32); m=V_s(Vw,ok,c)[:,0]
        zz=np.where(z<-1e20,-900,z).astype(np.float32); jump=((cv2.dilate(zz,np.ones((9,9)))-zz)>40)&(z>-1e20); near=cv2.GaussianBlur(jump.astype(np.float32),(0,0),2.5)
        w=vis*np.clip((m-.9)/.1,0,1)*np.clip(f,0,1)**power*(front if v=='front' else 1.)*(1-.97*np.clip(near[y,x]*1.6,0,1)); a=V_s(Vw,alb[v],c); d=V_s(Vw,det[v],c); q=np.clip(cls[y,x],0,7); e_=1. if expect is None else np.clip((expect[np.arange(n),q]/np.maximum(1e-6,expect.max(1))-.35)/.30,0,1); dt=cv2.distanceTransform((Vw.im[v][...,3]>128).astype(np.uint8),cv2.DIST_L2,5); de=V_s(Vw,dt,c)[:,0]; w=w*e_*(np.clip((de-2)/14,0,1)**1.5+.004); w=w*(1. if turn is None or v in('left','right') else np.clip((turn-np.abs(N[:,0]))/.25,.003,1)); e_=e_*np.clip(de/7,0,1); col+=w[:,None]*a[:,:3]; dn+=w[:,None]*d; cl[np.arange(n),q]+=w; W+=w; best=np.maximum(best,vis*np.clip((m-.9)/.1,0,1)*f*(1-.97*np.clip(near[y,x]*1.6,0,1))*e_)
    k=W>1e-9; col[k]/=W[k,None]; dn[k]/=W[k,None]; cl[k]/=W[k,None]; return col,dn,cl,np.clip((best-.16)/.22,0,1)
def V_s(Vw,I,p): return Vw.sample(I.astype(np.float32),p)
def rich(Vw,alb,sig,ex,lo=.35,hi=1.7,classes=None):
    """small shadows of the lit pictures go into the flat colours: folds, strands, pores"""
    o={}
    for v in alb:
        L=(lin(Vw.im[v][...,2::-1]/255.)@np.array([.3,.6,.1])).astype(np.float32); m=(Vw.cl[v]>=0).astype(np.float32); w=cv2.GaussianBlur(m,(0,0),sig); B=cv2.GaussianBlur(L*m,(0,0),sig)/np.maximum(.05,w); r=np.clip((L+.004)/(B+.004),lo,hi)**ex
        if classes is not None: r=np.where(np.isin(Vw.cl[v],classes),r,1)
        o[v]=(alb[v][...,:3]*(r*m+1-m)[...,None]).astype(np.float32)
    return o
def bleed(img,have):
    """fill the empty texels from the nearest used one"""
    from scipy.ndimage import distance_transform_edt
    i=distance_transform_edt(~have,return_distances=False,return_indices=True); return img[i[0],i[1]]
HT={}      # corners for heads whose hair is part of the skull
def make_head(k,T=2048,log=True):
    t0=time.time(); turncam(CH[k]['yaw']); d=np.load(O+k+'_h1.npz'); X,F,cav,acts,tube=d['X'],d['F'],d['cav'],d['acts'].astype(float),d['tube']; s=float(d['s']); eyes=list(zip(d['eyeC'],d['eyeR'])); LP=[d['eye0'],d['eye1']]; ml=d['mouth']; Vw=HV(k); S=Vw.S; rng=np.random.default_rng(3); parts=[]; nA=len(ACTS)
    if k in PC and k!='oxh': X=tuck(k,X,F,None)
    D=acts.reshape(len(X),nA,3)*s; D[:,0]=blink(X,LP,eyes,D[:,0]); N=vnorm(X,F); lb=lab_(F,len(X)); body=np.bincount(lb[F.ravel()]).argmax(); tong=(lb!=body)&(np.bincount(lb,minlength=lb.max()+1)[lb]>60); useF=F[(lb[F]==body).all(1)|tong[F].all(1)]
    # the mouth: middle line and jaw motion
    Mx=X[ml]; mc=(Mx.min(0)+Mx.max(0))/2; hw=np.ptp(Mx[:,0])/2; front=X[ml[np.abs(Mx[:,0]-mc[0]).argmin()]]; li=ml[np.argsort(Mx[:,1]-np.interp(Mx[:,0],np.sort(Mx[:,0]),Mx[np.argsort(Mx[:,0]),1]))]; jaw=D[(cav<.5)&(X[:,1]<front[1]-.10)&(X[:,1]>front[1]-.22)&(np.abs(X[:,0]-mc[0])<.06)&(X[:,2]>front[2]-.12)].mean(0)
    def add(name,X,F,D=None,kind='pic',allow=None,dens=1.,cls=None,N=None,col=None,uvw=None): parts.append(dict(name=name,X=X,F=F,D=np.zeros((len(X),nA,3)) if D is None else D,kind=kind,allow=allow,dens=dens,cls=cls,N=vnorm(X,F) if N is None else N,col=col,uvw=uvw))
    # hidden skin goes away; the mouth stays
    hi={}
    if k in PC: p=np.load(O+k+'_p1.npz'); PX,PF=p['X'],p['F']; hi['piece']=(PX,PF)
    if k=='oxh':
        pn=vnorm(PX,PF); p_=np.zeros(len(PX)); w_=np.zeros(len(PX)); AX_=np.vstack([X,PX]); AF_=np.vstack([useF,PF+len(X)])
        for v in VIEW[:3] if 'back' not in VIEW[:3] else [v for v in VIEW if v!='back']:
            m=(Vw.cl[v]==5).astype(np.float32); m[:470]*=0; g_=(Vw.cl[v]>=0).astype(np.float32); m=cv2.GaussianBlur(m,(0,0),2.5)/np.maximum(.05,cv2.GaussianBlur(g_,(0,0),2.5)); z,_=raster(cam(PX,v,S,Vw.by[v]),PF,S); c=cam(PX,v,S,Vw.by[v]); x_=np.clip(c[:,0].astype(int),0,S-1); y_=np.clip(c[:,1].astype(int),0,S-1); f_=np.clip(pn@DIR[v],0,1); u=(c[:,2]>z[y_,x_]-14)*(f_>.22)*f_**2.5; p_+=u*m[y_,x_]; w_+=u
        hv=w_>.03; p_=np.where(hv,p_/np.maximum(1e-6,w_),1.); _,An,_=lap(PF,len(PX))
        for _ in range(2): p_=.5*p_+.5*(An@p_)
        PX,PF,_ij,ed_=isocut(PX,PF,.5-p_); lb2=lab_(PF,len(PX)); bb=np.bincount(lb2[PF.ravel()]).argmax(); PF=PF[lb2[PF[:,0]]==bb]; ed_=ed_[lb2[ed_[:,0]]==bb]; hi['piece']=(PX,PF); hi['edge']=PX[ed_].copy(); print('   beard edge',len(ed_))
    allX=np.vstack([X]+([PX] if k in PC else [])+[ball(C,r)[0] for C,r in eyes]); allF=np.vstack([useF]+([PF+len(X)] if k in PC else [])+[ball(C,r)[1]+0 for C,r in eyes]); o=len(X)+(len(PX) if k in PC else 0); e1=len(ball(*eyes[0])[0]); nb=len(ball(*eyes[0])[1]); allF[-2*nb:-nb]+=o; allF[-nb:]+=o+e1
    h=seen(allX,allF); hs=grow(useF,h[:len(useF)],len(X),3)|(cav[useF]>.3).any(1)|tong[useF].all(1); Fs=useF[hs]
    q=np.ones(len(X)); 
    for l in LP: q=np.maximum(q,1+14*np.exp(-(cKDTree(X[l]).query(X)[0]/.05)**2))
    q=np.maximum(q,1+10*np.exp(-(cKDTree(X[ml]).query(X)[0]/.07)**2)); q=np.maximum(q,1+3*np.exp(-(np.linalg.norm((X-front-[0,.17,0])*[1,.7,.7],axis=1)/.12)**2)); q=np.where(cav>.5,np.minimum(q,.4),q)
    if k in PC: q=np.where(~np.isin(np.arange(len(X)),np.unique(useF[grow(useF,h[:len(useF)],len(X),0)])),.3,q)
    Xo=X+.6*D[:,1]; No=vnorm(Xo,F); x,f=light(Xo,Fs,HT.get(k,10500),q); no=vnorm(x,f); a=nearcarry(Xo,No,np.column_stack([D.reshape(len(X),-1),cav,tube,N]),x,no); x=x-.6*a[:,3:6]; n=nrm(a[:,3*nA+2:3*nA+5]); add('skin',x,f,a[:,:3*nA].reshape(-1,nA,3),'pic',[0,5],1.,None,n); parts[-1]['hi']=(X,F,N); cv0=a[:,3*nA]; full=parts.pop()
    for nm,sel,dn_ in(('skin',(cv0[f]<=.5).any(1),1.),('mouth',(cv0[f]>.5).all(1),.33)): g_=f[sel]; xx_,ff_,u_=drop2(x,g_); q_=dict(full); q_.update(name=nm,X=xx_,F=ff_,N=n[u_],D=full['D'][u_],dens=dn_,cav=cv0[u_]*(nm=='mouth')); parts.append(q_)
    if k in PC:
        hp=grow(PF,h[len(useF):len(useF)+len(PF)],len(PX),2); fp=PF[hp]
        x,f=light(PX,fp,{'toneh':4200,'dachamanh':8500,'oxh':7000}[k]); pn=vnorm(PX,PF); n=nrm(nearcarry(PX,pn,pn,x,vnorm(x,f))); dd=None
        if k=='oxh':        # the beard goes with the jaw, softer towards the cheeks
            w=np.clip((front[1]+.03-x[:,1])/.12,0,1)*np.clip((x[:,2]-(front[2]-.62))/.35,0,1); dd=jaw[None]*w[:,None,None]
        add(PC[k]['name'],x,f,dd,'pic',{'toneh':[2],'dachamanh':[5],'oxh':[5]}[k],{'toneh':.62,'dachamanh':.72,'oxh':.80}[k],{'toneh':1,'dachamanh':5,'oxh':5}[k],n); parts[-1]['hi']=(PX,PF,pn); parts[-1]['edge']=hi.get('edge')
    for p_ in parts:
        if p_['name']=='skin': p_['front_y']=front[1]
    gz=gaze(k,Vw,eyes)
    for j,(C,r) in enumerate(eyes):
        if CH[k].get('patch') and j==1: continue
        x,f=ball(C,r); c=x[f].mean(1); f=f[c[:,2]>C[2]-.05*r]; x,f,_=drop2(x,f); add('eye%d'%j,x,f,None,'eye',None,2.4,8); parts[-1]['C']=(C,r); parts[-1]['gaze']=gz[j]
    th=hw*.80
    for up in(True,False):
        M=np.array([mc[0],front[1]+(-.016 if up else -.020),front[2]-(.034 if up else .040)*(s/3.6)]); x,f,uvw=tooth(M,th*(1. if up else .92),.050 if up else .042,up,1.); dd=None if up else np.repeat(jaw[None],len(x),0); add('tooth%d'%up,x,f,dd,'tooth',None,.8,9,uvw=uvw)
    if k=='tonyth':
        x,f=patch(k,Vw,X,F); add('patch',x,f,None,'flat',None,1.1,2,col=np.array([.016,.015,.015])); parts[-1]['rough']=.38; parts[-1]['grain']=1.
        ring=x[8*40:9*40]; mid_=x[:40].mean(0); G=[];GF=[]
        for j_ in range(0,40,2):
            c_=ring[j_]*.55+x[9*40+j_]*.45; q_=c_+nrm(c_-mid_)*.0+np.array([0,0,.004]); v_,g_=ball(q_,.0125,10,7); GF.append(g_+sum(len(a_) for a_ in G)); G.append(v_)
        add('studs',np.vstack(G),np.vstack(GF),None,'flat',None,.55,4,col=np.array([.62,.61,.60])); PT=dict(x=x,mid=mid_)
    if k=='tonyth':
        K=np.array([[.36,.868,.16],[.375,.862,-.05],[.33,.855,-.27],[.18,.862,-.45],[0,.885,-.49],[-.19,.93,-.43],[-.33,.985,-.24],[-.365,1.03,-.02],[-.33,1.052,.16],[-.23,1.035,.31],[-.09,.985,.40],[.03,.925,.435]]); from scipy.interpolate import CubicSpline; u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(K,axis=0),axis=1))]; C_=CubicSpline(u,K)(np.linspace(0,u[-1],72)); ax_=np.array([0,.80,-.06]); hv=cKDTree(X[cav<.5]); 
        # each point is pressed onto the skin along its line to the middle of the head
        Q=[]; Xo_=X[cav<.5]; 
        for p_ in C_:
            d_=nrm(p_-np.array([0,p_[1],-.05])); T_=np.array([0,p_[1],-.05])[None]+d_[None]*np.linspace(.15,.62,160)[:,None]; dd,jj=hv.query(T_); b_=Xo_[jj]; s_=((T_-b_)*N[cav<.5][jj]).sum(1); i_=np.where(s_>0)[0]; Q.append(T_[i_[0]] if len(i_) else p_)
        Q=np.array(Q); Q=np.vstack([Q[:1],(Q[:-2]+2*Q[1:-1]+Q[2:])/4,Q[-1:]])
        # both ends go under the rim of the patch
        rim_=PT['x'][9*40:10*40]
        for e_,sl in((0,slice(0,9)),(-1,slice(-9,None))):
            t_=rim_[np.linalg.norm(rim_-Q[e_],axis=1).argmin()]; t_=t_+(PT['mid']-t_)*.10; w_=np.linspace(1,0,9)**1.0; w_=w_ if e_==0 else w_[::-1]; Q[sl]=Q[sl]+(t_-Q[e_])[None]*w_[:,None]
        tn=nrm(np.gradient(Q,axis=0)); out_=nrm(Q-np.column_stack([np.zeros(72),Q[:,1],np.full(72,-.05)])); out_=nrm(out_-(out_*tn).sum(1,keepdims=True)*tn); sd=np.cross(tn,out_); V_=[]; F_=[]
        for i_ in range(72):
            for a_ in np.arange(8)*np.pi/4: V_.append(Q[i_]+out_[i_]*(.004+.0075*np.sin(a_))+sd[i_]*.0125*np.cos(a_))
        for i_ in range(71):
            for j_ in range(8): a_,b_,c_,e_=i_*8+j_,i_*8+(j_+1)%8,(i_+1)*8+j_,(i_+1)*8+(j_+1)%8; F_+=[[a_,c_,b_],[b_,c_,e_]]
        V_,F_=np.array(V_),np.array(F_); vn_=vnorm(V_,F_); F_=F_ if ((vn_*(V_-np.repeat(Q,8,0))).sum()>0) else F_[:,::-1]; add('strap',V_,F_,None,'flat',None,.6,2,col=np.array([.018,.016,.015]))
    if k=='toneh':
        C0,C1=[np.array(e[0]) for e in eyes]; r_=eyes[0][1]; zf=max(C0[2],C1[2])+r_; th=np.radians(CH[k]['yaw']); G=[];GF=[]
        def put(V_,F_): GF.append(np.array(F_)+sum(len(a) for a in G)); G.append(np.array(V_))
        def ring(cx,cy,cz,w_,h_,t_,dz,rr=.030,n_=40):
            a_=np.linspace(0,2*np.pi,n_,endpoint=False); e_=5.; f_=lambda w,h:np.stack([np.sign(np.cos(a_))*np.abs(np.cos(a_))**(2/e_)*w,np.sign(np.sin(a_))*np.abs(np.sin(a_))**(2/e_)*h],1); o_,i_=f_(w_,h_),f_(w_-t_,h_-t_*.85); bend=lambda p:-.55*np.abs(p[:,0]+cx)**2*1.2; V_=[]; 
            for q_,z_ in((o_,dz),(o_,-dz),(i_,-dz),(i_,dz)): V_.append(np.column_stack([q_[:,0]+cx,q_[:,1]+cy,cz+z_+bend(q_)]))
            V_=np.vstack(V_); F_=[]
            for s_ in range(4):
                for j_ in range(n_): a1,b1_,c1,d1=s_*n_+j_,s_*n_+(j_+1)%n_,((s_+1)%4)*n_+j_,((s_+1)%4)*n_+(j_+1)%n_; F_+=[[a1,c1,b1_],[b1_,c1,d1]]
            put(V_,F_)
        def bar(p0,p1,wy,wz):
            p0,p1=np.array(p0,float),np.array(p1,float); d_=nrm(p1-p0); u_=nrm(np.cross(d_,[0,1.,0])); v_=np.cross(u_,d_); V_=[p+a*u_*wz+b*v_*wy for p in(p0,p1) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]; put(V_,[[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[0,2,1],[0,3,2],[4,5,6],[4,6,7]])
        cy_=(C0[1]+C1[1])/2-.006; dx_=(C1[0]-C0[0])/2; W_,H_=.118,.080; zc=zf+.046
        for sx in(-1,1): ring(sx*(dx_+.004),cy_,zc,W_,H_,.017,.0085)
        bar([-(dx_-W_+.002),cy_+.030,zc+.004],[(dx_-W_+.002),cy_+.030,zc+.004],.0085,.007); xo=dx_+W_; zo=zc-.55*1.2*(xo+.004)**2; b0,b1,t0_,t1_=EARBOX[k]; ze=(b1-10-S/2)/U
        for sx in(-1,1):
            q_=(np.abs(X[:,1]-(cy_+.045))<.03)&(X[:,0]*sx>.2)&(X[:,2]>ze-.02)&(X[:,2]<zo-.02)&(cav<.5); xm=np.abs(X[q_,0]).max()+.012 if q_.any() else xo; xm=max(xm,xo-.01); bar([sx*(xo-.004),cy_+.045,zo+.004],[sx*xm,cy_+.045,zo-.05],.0135,.0065); bar([sx*xm,cy_+.045,zo-.045],[sx*(xm-.012),cy_+.055,ze-.03],.0125,.006)
        x_,f_=np.vstack(G),np.vstack(GF); from t_head import lab_ as _l
        # flat faces: corners are not shared
        xf=x_[f_].reshape(-1,3); ff_=np.arange(len(xf)).reshape(-1,3); n_=np.repeat(nrm(np.cross(xf[1::3]-xf[0::3],xf[2::3]-xf[0::3])),3,0); smooth=vnorm(x_,f_)[f_].reshape(-1,3); n_=np.where(((n_*smooth).sum(1)>.80)[:,None],smooth,n_); add('glasses',xf,ff_,None,'flat',None,.55,2,N=n_,col=np.array([.010,.010,.011])); parts[-1]['rough']=.22
    gold,steel=np.array([1.,.60,.17]),np.array([.62,.61,.60])
    b0,b1,t0_,t1_=EARBOX[k]
    if k=='toneh':
        for sg in(1,-1):
            q_=np.where((X[:,0]*sg>.30)&(np.abs(S-X[:,1]*U-935)<14)&(np.abs(X[:,2]*U+S/2-773)<14)&(cav<.5))[0]; p=X[q_[(X[q_,0]*sg).argmax()]]; x,f=sphere(p+[sg*.012,0,0],.024); add('stud%d'%sg,x,f,None,'flat',None,.5,4,col=gold)
    if k=='tonyth':
        for sg in(1,-1):
            q_=np.where((X[:,0]*sg>.30)&(np.abs(S-X[:,1]*U-700)<16)&(np.abs(X[:,2]*U+S/2-560)<16)&(cav<.5))[0]; p=X[q_[(X[q_,0]*sg).argmax()]]; x,f=torus(p+[sg*.004,-.036,.0],.034,.0075,[1,0,.25*sg]); add('hoop%d'%sg,x,f,None,'flat',None,.5,4,col=steel)
    if k=='oxh':
        lm=np.load(O+k+'w_lm.npy'); nb_=np.where((np.abs(X[:,0])<.02)&(np.abs(S-X[:,1]*U-lm[2,1]+14)<22)&(cav<.5))[0]; p=X[nb_[X[nb_,2].argmax()]]; x,f=torus(p+[0,-.012,-.012],.026,.0062,[0,.25,1.],np.pi*.62,np.pi*2.38,18); add('ring',x,f,None,'flat',None,.5,4,col=steel)
    return parts,Vw,s,dict(eyes=eyes,LP=LP,front=front,jaw=jaw,X=X,F=useF,D=D),t0
def drop2(X,F): u=np.unique(F); m=-np.ones(len(X),int); m[u]=np.arange(len(u)); return X[u],m[F],u

def atlas(parts,T,pad=5,cost=6.):
    """one sheet for all pieces; bigger share where detail matters"""
    import xatlas
    a=xatlas.Atlas(); co=xatlas.ChartOptions(); co.max_cost=cost; co.normal_deviation_weight=1.2; co.max_iterations=4; po=xatlas.PackOptions(); po.resolution=T; po.padding=pad; po.bruteForce=False
    for p in parts: a.add_mesh((p['X']*p['dens']).astype(np.float32),p['F'].astype(np.uint32),p['N'].astype(np.float32))
    a.generate(co,po); out=[]
    for i,p in enumerate(parts):
        vm,f,uv=a[i]; vm=vm.astype(int); q=dict(p); q['X']=p['X'][vm]; q['N']=p['N'][vm]; q['D']=p['D'][vm]; q['F']=f.astype(int); q['uv']=uv.astype(float); q['vm']=vm
        for k_ in('cav','uvw','W'):
            if p.get(k_) is not None: q[k_]=p[k_][vm]
        out.append(q)
    print('   sheet',a.width,a.height,'charts',a.chart_count,'used',round(float(a.utilization),2) if not hasattr(a.utilization,'__len__') else a.utilization,'pages',a.atlas_count); return out
HAIR={'oxh':dict(n=950,L=(.075,.19),W=(.011,.020),lift=.30,wave=.16,curl=.06),'tonyth':dict(n=420,L=(.030,.062),W=(.0055,.0095),lift=.42,wave=.10,curl=.05),'dachamanh':dict(n=240,L=(.020,.042),W=(.0055,.0085),lift=.55,wave=.45,curl=.45),'toneh':dict(n=260,L=(.016,.030),W=(.0045,.007),lift=.40,wave=.05,curl=.0)}
def along(X,own,n,seg,tr,xx,yy,W,T,sc):
    """sheet coordinates for ribbons: each follows the painted strands under it"""
    k_=2*seg+1; V=X.reshape(n,k_,3); C=np.stack([(V[:,2*s]+V[:,2*s+1])/2 for s in range(seg)]+[V[:,-1]],1); j=tr[0].query(C.reshape(-1,3))[1].reshape(n,seg+1)*tr[1]; u=np.stack([xx[j]+.5,yy[j]+.5],2).astype(float); L3=np.linalg.norm(np.diff(C,axis=1),axis=2)
    for s in range(1,seg+1):
        d=np.linalg.norm(u[:,s]-u[:,s-1],axis=1); bad=d>L3[:,s-1]*sc*1.8+3; prev=(u[:,s-1]-u[:,s-2]) if s>1 else np.zeros((n,2)); u[bad,s]=u[bad,s-1]+prev[bad]*.4
    dr=u[:,-1]-u[:,0]; l=np.linalg.norm(dr,axis=1,keepdims=True); dr=np.where(l>2,dr/np.maximum(l,1e-6),np.array([0,1.])); pr=np.stack([-dr[:,1],dr[:,0]],1); o=np.zeros((n,k_,2))
    for s in range(seg): w=(W*(1-.80*(s/seg)**1.4)*sc*.5)[:,None]; o[:,2*s]=u[:,s]-pr*w; o[:,2*s+1]=u[:,s]+pr*w
    o[:,-1]=u[:,-1]; return np.clip(o.reshape(-1,2)/T,0,1)
def loose(k,parts,base,mat,T):
    """loose hair on beards and curls: thin ribbons painted from the same sheet"""
    o=HAIR[k]; rng=np.random.default_rng(11); nm={'oxh':'beard','dachamanh':'curls'}.get(k,'skin'); i=[p['name'] for p in parts].index(nm); p=parts[i]; yy,xx,P,N=p['tex']; col=base[yy,xx]; lum=col@np.array([.3,.6,.1]); y0=P[:,1]
    if nm=='skin': hair=p['hair']>.80; hair&=(P[:,1]<p['mouthy']+.09)&(P[:,2]>-.35)&(P[:,1]>p['mouthy']-.40); ok=np.where(hair)[0]
    elif k=='oxh': ok=np.arange(len(P)); 
    else: ok=np.arange(len(P))
    if len(ok)<2000: return parts
    if k=='oxh': w=.35+1.6*np.clip((np.median(P[:,1])-P[ok,1])/.5,0,1)+.8*np.clip(np.abs(N[ok,0])*1.2-.3,0,1); w*=N[ok,2]>-.35
    elif k=='dachamanh': w=1.*np.ones(len(ok))
    else: w=.25+1.3*np.clip(-N[ok,1]*1.3,0,1)+.9*np.clip(np.abs(N[ok,0])-.35,0,1)
    r=ok[rng.choice(len(ok),o['n'],replace=False,p=w/w.sum())]; R,Nr=P[r],N[r]; uv=np.column_stack([(xx[r]+.5)/T,(yy[r]+.5)/T]); L=rng.uniform(*o['L'],len(r)); W_=rng.uniform(*o['W'],len(r)); down=np.array([0,-1.,0])
    if k=='dachamanh': D=nrm(rng.normal(size=(len(r),3))+Nr*.4+np.column_stack([R[:,0]*.6,np.full(len(r),-.25),R[:,2]*.4]))
    elif k=='oxh': D=nrm(down+np.column_stack([R[:,0]*1.1,np.zeros(len(r)),np.full(len(r),.12)])+rng.normal(size=(len(r),3))*.22); L=L*(.70+.75*np.clip((np.median(P[:,1])-R[:,1])/.55,0,1))
    else: D=nrm(down*.9+np.column_stack([R[:,0]*.9,np.zeros(len(r)),np.full(len(r),.35)])+rng.normal(size=(len(r),3))*.25)
    X,F,own=ribbons(R-Nr*.004,Nr,D,L,W_,rng,o['lift'],o['wave'],o['curl']); Dm=p['D']; tr=cKDTree(p['X']); j=tr.query(R)[1]; DD=Dm[j][own]; q3=p['F'][::7]; a3=np.linalg.norm(np.cross(p['X'][q3[:,1]]-p['X'][q3[:,0]],p['X'][q3[:,2]]-p['X'][q3[:,0]]),axis=1); u3=p['uv']*T; a2=np.abs((u3[q3[:,1],0]-u3[q3[:,0],0])*(u3[q3[:,2],1]-u3[q3[:,0],1])-(u3[q3[:,1],1]-u3[q3[:,0],1])*(u3[q3[:,2],0]-u3[q3[:,0],0])); sc=float(np.sqrt(a2.sum()/a3.sum())); TR=(cKDTree(P[::3]),3); UV=along(X,own,len(r),3,TR,xx,yy,W_,T,sc); NN=Nr[own]
    if k=='oxh':         # a fringe that starts on the cheek and falls over the edge of the beard
        E=p['edge']; ln=np.linalg.norm(E[:,1]-E[:,0],axis=1); q=rng.choice(len(E),720,p=ln/ln.sum()); t=rng.random(720)[:,None]; R=E[q,0]*(1-t)+E[q,1]*t; tr2=cKDTree(P[::7]); jj=tr2.query(R)[1]*7; Nr=N[jj]; D=nrm(down+np.column_stack([np.sign(R[:,0])*.25+R[:,0]*.5,np.zeros(720),np.full(720,.18)])+rng.normal(size=(720,3))*.20); D=nrm(D-(D*Nr).sum(1,keepdims=True)*Nr); L=rng.uniform(.07,.145,720); R0=R-D*L[:,None]*rng.uniform(.18,.42,720)[:,None]+Nr*.002; w4=rng.uniform(.007,.014,720); sf=(cKDTree(P[::5]),P[::5],N[::5]); X2,F2,o2=ribbons(R0,Nr,D,L,w4,rng,.05,.10,.0,seg=4,surf=sf,off=.010); jc=tr2.query(R+D*.05+Nr*0)[1]*7; Xs=X2.reshape(720,9,3)+(D*.045)[:,None]; u2=along(Xs.reshape(-1,3),o2,720,4,TR,xx,yy,w4,T,sc); F=np.vstack([F,F2+len(X)]); DD=np.vstack([DD,p['D'][tr.query(R)[1]][o2]]); UV=np.vstack([UV,u2]); NN=np.vstack([NN,N[jc][o2]]); X=np.vstack([X,X2])
    parts.append(dict(name='strands',X=X,F=F,N=NN,D=DD,uv=UV,dens=1.,cls=5,kind='hair')); print('   loose hair',len(X),len(F)); return parts
def bake_head(k,parts,Vw,T=2048):
    t0=time.time(); parts=atlas(parts,T); S=Vw.S; alb={v:lin(cv2.imread(f'{R}ref/{k}wA_{v}.png',-1)[...,2::-1]/255.).astype(np.float32) for v in VIEW}; hair=k in('dachamanh','oxh'); albS=rich(Vw,alb,7.,.38,.5,1.35); albH=rich(Vw,alb,22.,.85,.16,1.9); albK=rich(Vw,alb,9.,.55,.4,1.5); det={'skin':hiN(Vw,9.),'piece':hiN(Vw,16. if hair else 9.)}; XX=np.vstack([p['X'] for p in parts]); off=np.r_[0,np.cumsum([len(p['X']) for p in parts])]; FF=np.vstack([p['F']+o for p,o in zip(parts,off)]); UV=np.vstack([p['uv'] for p in parts]); NN=np.vstack([p['N'] for p in parts]); base=np.zeros((T,T,3),np.float32); nrmm=np.zeros((T,T,3),np.float32); mat=np.zeros((T,T,3),np.float32); have=np.zeros((T,T),bool); rng=np.random.default_rng(1)
    for i,p in enumerate(parts):
        yy,xx,t,w=texels(p['uv'],p['F'],T); f=p['F'][t]; ev=lambda A:(A[f]*w[...,None]).sum(1); P=ev(p['X']); N=nrm(ev(p['N'])); n=len(P)
        if p['kind']=='pic':
            hx,hf,hn=p['hi']; 
            if p['name']!='patch': N=nrm(nearcarry(hx,hn,hn,P,N))
            col,dn,cl,see=paint(P,N,XX,FF,Vw,albH if p['name'] in('beard','curls') else albK if p['name']=='hat' else albS,det['skin' if p['name'] in('skin','patch','mouth') else 'piece'],p['allow'],views=('front',) if p['name']=='patch' else VIEW,ban=(lambda v,c:((c==5)&(np.arange(S)[:,None]>560))|(cv2.dilate((c==4).astype(np.uint8),np.ones((9,9),np.uint8))>0)) if k=='oxh' and p['name']=='skin' else (lambda v,c:cv2.dilate(((c==2)|(c==4)).astype(np.uint8)*(np.arange(S)[:,None]<700).astype(np.uint8),np.ones((25,25),np.uint8))>0) if k=='tonyth' and p['name']=='skin' else None); cv_=ev(p['cav'][:,None])[:,0] if 'cav' in p else np.zeros(n); inn=(cv_>.5)|(p['name']=='mouth'); see=np.where(inn,0,see); dkp=(col@np.array([.3,.6,.1])<.12) if k=='oxh' and p['name']=='skin' else np.zeros(n,bool); topz=(N[:,1]>.80)&(p['name']=='skin')&(k=='oxh'); see=np.where(topz&(P[:,1]>P[:,1].max()-.12),np.minimum(see,.70 if False else 0.),see); keep=~inn
            q=np.where(keep)[0]; see_=see; c2,d2,l2=(col[q],dn[q],cl[q]) if len(q)==0 else fillfrom(P[q],N[q],see_[q],[col[q],dn[q]*.0+dn[q]*see[q,None],cl[q]]); cl0=cl.copy(); col[q],dn[q],cl[q]=c2,d2,l2
            if topz.any():      # the crown: plain skin from around it, no smeared paint
                tz=np.where((see<.5)&(N[:,1]>.55)&(P[:,1]>P[:,1].max()-.20))[0]; g_=np.where((see>.75)&~dkp&(cl0[:,0]>.8)&(col@np.array([.3,.6,.1])>.22)&(P[:,1]>P[:,1].max()-.45))[0]; g_=g_[::max(1,len(g_)//80000)]
                if len(g_)>500 and len(tz): dd_,jj_=cKDTree(P[g_]).query(P[tz],k=60,workers=2); ww=1/(dd_+.03)**2; ww/=ww.sum(1,keepdims=True); col[tz]=(col[g_][jj_]*ww[...,None]).sum(1); dn[tz]=0; cl[tz]=0; cl[tz,0]=1
            if p['name']=='skin':      # hidden skin far from any seen hair is skin, not hair
                un=keep&(see<.5); hs=np.where((see>.75)&(cl0[:,5]>.6))[0]; sk0=np.where((see>.75)&(cl0[:,0]>.88)&(cl0.sum(1)>.2)&~dkp)[0]
                if len(hs)>50 and un.any(): ui=np.where(un)[0]; dh=cKDTree(P[hs[::4]]).query(P[ui],workers=2)[0]; fr_=ui[(dh>.040)&((cl[ui,5]>.12)|(col[ui]@np.array([.3,.6,.1])<.45*np.median(col[sk0]@np.array([.3,.6,.1]))))]; g_=sk0[::max(1,len(sk0)//120000)]; dd_,jj_=cKDTree(np.column_stack([P[g_],N[g_]*.03])).query(np.column_stack([P[fr_],N[fr_]*.03]),k=8,workers=2); ww=1/(dd_+.01); ww/=ww.sum(1,keepdims=True); col[fr_]=(col[g_][jj_]*ww[...,None]).sum(1); dn[fr_]=0; cl[fr_]=0; cl[fr_,0]=1; print('   hidden skin cleaned',len(fr_))
            amp={'skin':1.15,'hat':1.2,'curls':1.15,'beard':1.2,'patch':1.}.get(p['name'],1.); amp_=np.full((n,1),amp); amp_=amp_*(.30+.70*np.clip((col@np.array([.3,.6,.1])-.02)/.10,0,1))[:,None] if k=='oxh' and p['name']=='skin' else amp_; N2=nrm(N+dn*amp_); cl/=np.maximum(1e-6,cl.sum(1,keepdims=True)); col=metalcolor(col,cl[:,4]); ro=cl@np.array(ROUGH[:8]); ro={'hat':np.full(n,.96),'curls':np.full(n,.66),'beard':np.full(n,.74)}.get(p['name'],ro); met=cl[:,4]; sk=cl[:,0]*(p['name'] in('skin','mouth'))
            if p['name'] in('skin','mouth'):
                lum=col@np.array([.3,.6,.1]); 
                # lips and nose tip a little wetter
                red=np.clip((col[:,0]/np.maximum(.01,col[:,1])-1.9)*.8,0,1); ro-=.06*red*sk
                sk=np.maximum(sk,cl[:,5]*.55)
                m=inn; col[m]=np.array([.22,.035,.03])*(.4+.6*np.clip((P[m,2]-P[m,2].min())/max(1e-6,np.ptp(P[m,2])),0,1))[:,None] if m.any() else col[m]; ro[m]=.22; sk[m]=1; N2[m]=N[m]
        elif p['kind']=='eye': C,r=p['C']; d=nrm(P-C); gx,gy=p['gaze']; a_,b_=np.arcsin(gx),np.arcsin(gy); R1=np.array([[np.cos(a_),0,-np.sin(a_)],[0,1,0],[np.sin(a_),0,np.cos(a_)]]); R2=np.array([[1,0,0],[0,np.cos(b_),-np.sin(b_)],[0,np.sin(b_),np.cos(b_)]]); dg=d@(R2@R1).T; col=eyecolor(dg,k,rng); N2=d; ro=np.full(n,.06); met=np.zeros(n); sk=np.zeros(n); col*=(.62+.38*np.clip((.42-d[:,1])/.45,0,1))[:,None]
        elif p['kind']=='tooth':
            u=ev(np.asarray(p['uvw'])); g=np.abs(((u[:,0]*9.)%1)-.5)*2; line=np.clip((g-.90)/.10,0,1); col=np.array([.70,.63,.50])[None]*(1-.55*line)[:,None]; gum=np.clip((u[:,1]-.62)/.08,0,1)[:,None]; col=col*(1-gum)+np.array([.32,.07,.07])*gum; N2=N; ro=np.full(n,.18); met=np.zeros(n); sk=gum[:,0]*.8
        elif p.get('grain'): g1=np.sin(P[:,0]*190+2.*np.sin(P[:,1]*160))*np.sin(P[:,1]*210+2.*np.sin(P[:,0]*150)); g2=np.sin(P[:,0]*430+3*g1)*np.sin(P[:,1]*390); col=np.tile(p['col'],(n,1))*(1+.25*g1)[:,None]; N2=nrm(N+np.column_stack([g1*.05+g2*.04,g2*.05-g1*.03,np.zeros(n)])); ro=np.full(n,p['rough'])+.05*g1; met=np.zeros(n); sk=np.zeros(n)
        else: col=np.tile(p['col'],(n,1)); N2=N; ro=np.full(n,p.get('rough',ROUGH[p['cls']])); met=np.full(n,1. if p['cls']==4 else 0.); sk=np.zeros(n)
        if p['name']=='beard': col=col*np.array([.80,.715,.65])
        base[yy,xx]=col; nrmm[yy,xx]=N2; mat[yy,xx]=np.stack([np.ones(n),ro,np.where(met>.5,1.,.5*sk)],1); have[yy,xx]=True
        p['tex']=(yy,xx,P,N)
        if p['name']=='skin': p['hair']=cl[:,5]; p['mouthy']=p['front_y']
    # soft shade in the hollows
    P=np.vstack([p['tex'][2] for p in parts]); N=np.vstack([p['tex'][3] for p in parts]); yy=np.concatenate([p['tex'][0] for p in parts]); xx=np.concatenate([p['tex'][1] for p in parts]); s_=np.random.default_rng(0).choice(len(P),min(len(P),260000),replace=False); ao=occlusion(P[s_],N[s_],XX,FF,n=72,R1=.42,res=900); d,j=cKDTree(np.column_stack([P[s_],N[s_]*.05])).query(np.column_stack([P,N*.05]),k=4,workers=2); w=1/(d+.002); a=(ao[j]*w).sum(1)/w.sum(1); mat[yy,xx,0]=a
    parts=loose(k,parts,base,mat,T)
    out={'base':bleed(base,have),'nrm':bleed(nrmm,have),'mat':bleed(mat,have),'have':have}; print('   baked',round(time.time()-t0,1),'s, texels used',round(have.mean(),2)); return parts,out
