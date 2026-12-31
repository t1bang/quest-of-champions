# gear91.py : Tone's headphones, aviators, nose ring and full beard. in the head's own frame. gear91.py : try it on the bare head
import sys; sys.path[:0]=['/home/claude/n3/m4']
from gear88 import *
import beard88
beard88.B['bosh']=dict(y0=750,y1=636,hw=236,z=(.33,.02),blur=11.,p=1.95,back=-.01,sm=70)
def closed(P,n):
    from scipy.interpolate import CubicSpline
    P=np.vstack([P,P[:1]]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1)**.6)]; s=CubicSpline(d,P,bc_type='periodic'); q=s(np.linspace(0,d[-1],2000)); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; g=np.linspace(0,L[-1],n,endpoint=False); return np.stack([np.interp(g,L,q[:,i]) for i in range(P.shape[1])],1)
LENS=np.array([(-2.45,1.62),(-1.2,1.88),(.4,1.90),(1.9,1.72),(2.78,1.15),(2.95,.15),(2.45,-1.25),(1.35,-2.45),(.10,-2.85),(-1.25,-2.35),(-2.25,-1.05),(-2.72,.45)])
def aviators(ye,zf,half,cm,ear):
    """thin gold wire and teardrop glass, dark on top and red brown below. ye: height of the eyes, zf: how far forward the glass is over the nose, half: half width of the face at the temples, ear: (half width, height, depth)"""
    x0,y0=3.22*cm,ye-.42*cm; dep=lambda x,y:zf-1.10*cm*(np.abs(x)/(6.2*cm))**2.1-.16*cm*((y-y0)/(2.7*cm))**2; O=closed(LENS*1.02,56)*cm; glass=[];wire=[]; UG=[]
    for sg in(1,-1):
        o=np.column_stack([sg*(x0+O[:,0]),y0+O[:,1]]); c=np.array([sg*(x0+.05*cm),y0-.25*cm]); R=[]
        for q in(1.,.93,.78,.58,.36,.14): p=c+(o-c)*q; R.append(np.column_stack([p,dep(p[:,0],p[:,1])+.12*cm*(1-q**2)]))
        n=len(o); V=np.vstack(R+[np.r_[c,dep(c[0:1],c[1:2])+.12*cm][None]]); i=np.arange(n); j=(i+1)%n; K=np.vstack([np.vstack([np.stack([h*n+i,h*n+j,(h+1)*n+j],1),np.stack([h*n+i,(h+1)*n+j,(h+1)*n+i],1)]) for h in range(5)]+[np.stack([5*n+i,5*n+j,np.full(n,6*n)],1)]); K=look(V,K,np.array([0,0,1.])); B_=V.copy(); B_[:,2]-=.16*cm; glass.append((np.vstack([V,B_]),np.vstack([K,K[:,::-1]+len(V)]))); u=np.column_stack([(V[:,0]*sg-x0)/cm,(V[:,1]-y0)/cm,np.zeros(len(V))]); UG+=[u,u+[0,0,1]]
        C=np.column_stack([o,dep(o[:,0],o[:,1])]); C=np.vstack([C,C[:1]]); wire.append(tube3(C,.105*cm,8,ref=(0,0,1.)))
        # hinge and temple
        a=np.array([sg*(x0+2.88*cm),y0+1.05*cm,0]); a[2]=dep(a[:1],a[1:2])[0]; b=np.array([sg*(half+.10*cm),y0+1.25*cm,zf-3.4*cm]); e=np.array([sg*(max(half,ear[0]-.8*cm)+.10*cm),ear[1]+1.7*cm,ear[2]+1.5*cm]); wire.append(tube3([a,a+np.array([sg*.35*cm,.10*cm,-.15*cm]),(a+b)/2+np.array([sg*.28*cm,.05*cm,.1*cm]),b,(b+e)/2+np.array([sg*.05*cm,.1*cm,0]),e],np.array([.13,.15,.12,.11,.11,.10])*cm,8,flat=.7,ref=(0,1.,0)))
    xi=x0-2.55*cm; t=np.linspace(-1,1,9); top=np.column_stack([t*xi*1.12,y0+(1.55+.10*(1-t**2))*cm,dep(t*xi*1.12,np.full(9,y0+1.6*cm))+.10*cm]); wire.append(tube3(top,.095*cm,8,ref=(0,0,1.))); low=np.column_stack([t*xi*.98,y0+(.42+.34*(1-t**2))*cm,dep(t*xi,np.full(9,y0+.5*cm))+.14*cm*(1-t**2)]); wire.append(tube3(low,.085*cm,8,ref=(0,0,1.)))
    v,k=merge(glass); U=np.vstack(UG)
    def lens(P,N,Q):
        g=np.clip((Q[:,1]+2.6)/4.3,0,1); g=g*g*(3-2*g); c=np.array([.150,.019,.008])*(1-g)[:,None]+np.array([.0095,.0052,.0056])*g[:,None]; s=np.exp(-(((Q[:,0]*.8+Q[:,1]*.55)-.75)/.30)**2)*np.clip((Q[:,1]+.4)/1.6,0,1)+.6*np.exp(-(((Q[:,0]*.8+Q[:,1]*.55)-1.45)/.13)**2)*np.clip((Q[:,1]+.2)/1.4,0,1); f=(Q[:,2]<.5)*np.clip((N[:,2]-.2)/.3,0,1); c=c+(s*f)[:,None]*np.array([.075,.080,.095]); return c,N,np.full(len(P),.055),np.full(len(P),.12),np.zeros(len(P))
    w,q=merge(wire); return [hp('lens',v,k,lens,U,dens=1.15),hp('frame',w,q,mat((.62,.36,.14),.22,1.,cm=cm,n=.02),dens=.8)]
def phones(E,top,cm,front=.0):
    """big black studio headphones. E: middle of the ear on his left (x>0), top: height of the cap"""
    import belt91; a=belt91.Art(100,100,2.); Tm=a.text('T',belt91.ARCH,62,38,50,46); On=a.text('1',belt91.ARCH,62,68,52,24); black=(.0085,.0085,.0095); steel=(.60,.60,.62); P={'cups':[],'pads':[],'rods':[]}; A_,B_=3.95*cm,4.75*cm; frames=[]
    for sg in(1,-1):
        c=np.array([sg*E[0],E[1],E[2]]); ax=nrm(np.array([sg,.05,-.10])); up=nrm(np.array([0,1.,-.10])-ax*(np.array([0,1.,-.10])@ax)); s=np.cross(up,ax)
        P['pads'].append(lathe(c,ax,up,[(-.9*cm,.72),(-.75*cm,.90),(-.30*cm,1.03),(.25*cm,1.07),(.80*cm,1.05),(1.10*cm,.97),(1.15*cm,.90)],A_,B_,44,2.3)); P['cups'].append(lathe(c,ax,up,[(1.05*cm,.86),(1.10*cm,.95),(1.45*cm,.99),(2.05*cm,.985),(2.55*cm,.94),(2.85*cm,.86),(2.92*cm,.79)],A_,B_,44,2.3)); P['rods'].append(lathe(c,ax,up,[(2.88*cm,.80),(3.02*cm,.785),(3.06*cm,.755),(3.00*cm,.73),(2.90*cm,.725)],A_,B_,44,2.3)); P['cups'].append(lathe(c,ax,up,[(2.86*cm,.735),(2.96*cm,.70),(3.04*cm,.55),(3.08*cm,.30),(3.09*cm,.002)],A_,B_,44,2.3)); frames.append((c+ax*3.0*cm,ax,up,s,sg))
        # the arm that holds the cup: a flat fork behind it up to the band
        for dz in(-1,1): P['rods'].append(tube3([c+ax*2.2*cm+up*.4*cm+s*dz*A_*1.04,c+ax*2.3*cm+up*2.7*cm+s*dz*A_*.96,c+ax*2.0*cm+up*4.9*cm+s*dz*A_*.52,c+ax*1.5*cm+up*6.0*cm+s*dz*.55*cm],np.array([.30,.32,.32,.30])*cm,8,flat=.55,ref=tuple(ax)))
    # band over the cap
    xb,y0=E[0]+1.35*cm,E[1]+5.2*cm; H=top+.62*cm-y0; th=np.linspace(-1,1,53); C=np.stack([np.sin(th*np.pi/2)*xb*(1+.0*th),y0+H*np.cos(th*np.pi/2)**.86,E[2]-.55*cm+.4*cm*np.cos(th*np.pi/2)],1); T=nrm(np.gradient(C,axis=0)); Z=np.array([0,0,1.]); Nn=nrm(np.cross(T,Z)); Nn=np.where(((Nn*(C-[0,y0-2*cm,E[2]])).sum(1)<0)[:,None],-Nn,Nn); O=oval(1.35*cm,.50*cm,20,3.4); w=1+.16*np.cos(th*np.pi/2); R=[C[i]+np.outer(O[:,0]*w[i],Z)+np.outer(O[:,1],Nn[i]) for i in range(len(C))]; V,K=rings(R); q=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); cen=np.repeat(C,20,0)[K[:,0]]; K=K if (q*(V[K].mean(1)-cen)).sum()>0 else K[:,::-1]; U=np.column_stack([np.repeat(np.abs(th),20),np.tile(np.linspace(0,1,20),len(C)),np.zeros(len(V))])
    pad=mat((.012,.0115,.0118),.50,cm=cm,grain=1.1); gl=mat(black,.16,cm=cm,n=.02)
    def band(P_,N,Q):
        c1,n1,r1,m1,s1=pad(P_,N,Q); c2,n2,r2,m2,_=gl(P_,N,Q); k=np.clip((Q[:,0]-.60)/.02,0,1); st=np.exp(-((Q[:,0]-.60)/.012)**2)+np.exp(-((Q[:,0]-.90)/.012)**2); st=np.clip(st,0,1); c=c1*(1-k)[:,None]+c2*k[:,None]; return c*(1-st)[:,None]+np.array(steel)*st[:,None],nrm(n1*(1-k)[:,None]+n2*k[:,None]),(r1*(1-k)+r2*k)*(1-st)+.2*st,np.maximum(m1,st),s1
    def cup(P_,N,Q):
        import cv2
        c,n,ro,me,s_=gl(P_,N,Q); g=np.zeros(len(P_)); g1=np.zeros(len(P_))
        for o,ax,up,s,sg in frames:
            d=P_-o; k=(d@ax>-.35*cm)&(np.abs(d@ax)<.6*cm)&(N@ax>.55); x=(d@s)*(1 if (np.cross(up,ax)@s)*1>0 else -1); x=d@np.cross(up,ax); u=(x/(5.6*cm)+.5)*a.w; v=(.5-(d@up)/(5.6*cm))*a.h; m=lambda I:np.concatenate([cv2.remap(I,u[q:q+30000].astype(np.float32)[None],v[q:q+30000].astype(np.float32)[None],cv2.INTER_LINEAR,borderValue=0)[0] for q in range(0,len(u),30000)]); g=np.where(k,m(Tm),g); g1=np.where(k,m(On),g1)
        g=g*(1-g1); c=c*(1-g-g1)[:,None]+np.array([.62,.62,.64])*g[:,None]+np.array([.42,.010,.014])*g1[:,None]; return c,n,ro+.12*np.maximum(g,g1),np.maximum(me,g*.9),s_
    f=lambda n:merge(P[n]); out=[]; v,k=f('cups'); out.append(hp('phones',v,k,cup,np.zeros((len(v),3)),dens=1.15)); v,k=f('pads'); out.append(hp('phonepads',v,k,mat((.012,.0115,.0118),.52,cm=cm,grain=1.3),dens=.75)); v,k=f('rods'); out.append(hp('phonearms',v,k,mat(steel,.20,1.,cm=cm,n=.02),dens=.7)); out.append(hp('phoneband',V,K,band,U,dens=.85)); return out
def nosering(X,lm,S,cm):
    from fin_head import torus
    px=lambda i:np.array([(lm[i,0]-S/2)/1000.,(S-lm[i,1])/1000.]); a=px(358); b=px(327); q=np.array([a[0]*.72+b[0]*.28,b[1]*.55+a[1]*.45-.10*cm]); k=(np.hypot(X[:,0]-q[0],X[:,1]-q[1])<.30*cm)&(X[:,2]>0); z=np.percentile(X[k,2],85) if k.any() else X[:,2].max(); c=np.array([q[0]+.06*cm,q[1]-.12*cm,z+.02*cm]); n=nrm(np.array([.62,0,.78])); v,k=torus(c,.43*cm,.060*cm,nrm(np.cross(n,[0,1.,0])),nu=30,nv=7); print('   nose ring at',c.round(3)); return [hp('nosering',v,k,mat((1.,.62,.20),.16,1.,cm=cm,n=.01),dens=.6)]
# the beard's outline, read off the pictures: half width, front and back edge at every height
BEARDHULL={'bosh':dict(y=[.136,.155,.171,.189,.207,.225,.243,.261,.279,.297,.333,.369,.405,.441,.52],w=[.040,.082,.108,.131,.150,.164,.176,.187,.195,.202,.219,.233,.244,.250,.252],zf=[.226,.248,.262,.274,.280,.282,.281,.281,.278,.272,.257,.250,.240,.240,.250],zb=[.150,.128,.106,.084,.062,.042,.024,.008,-.006,-.022,-.042,-.056,-.060,-.052,-.036],top=.515,free=.300)}
LAST={}
def curls(P,N,N2,col,ro):
    """thick curly beard hair: strands about a millimetre wide that turn this way and that, lit tops and dark gaps"""
    from gear77 import vn
    col,N2,ro=beard88.darkends(P,N,N2,col,ro); T=nrm(np.cross(np.array([0,1.,0]),N)+np.array([1e-5,0,0])); B=np.cross(N,T)
    def h(Q):
        u=np.arctan2(Q[:,0],Q[:,2]+.05)*.24; v=Q[:,1]; f=2*np.pi*(.70*vn(Q/.050)+.30*vn(Q/.024+5.)); c=u*np.cos(f)+v*np.sin(f)*.8; s=.5+.5*np.sin(c*2*np.pi/.0120+8.*vn(Q/.034+3.)); r=.5+.5*np.sin((v*.8+u*.35)*2*np.pi/.0100+10.*vn(Q/.028+11.)); t=.5+.5*np.sin(c*2*np.pi/.0038+8.*vn(Q/.034+3.)); return .50*np.maximum(s,.8*r)**1.3+.22*s*r+.16*t+.12*vn(Q/.0050)
    e=.0010; h0=h(P); a=(h(P+T*e)-h0)/e; b=(h(P+B*e)-h0)/e; g=np.hypot(a,b); k=np.minimum(1,420/np.maximum(1e-6,g)); N2=nrm(N2-(T*(a*k)[:,None]+B*(b*k)[:,None])*.0026); q=np.clip((h0-.15)/.65,0,1); return col*(.35+1.25*q)[:,None],N2,np.clip(.74-.16*q,0,1)
def slicer(X,F,y,zc,al):
    """how far the skin is from the axis (0,zc) at height y, in the directions al"""
    a,b,c=(X[F[:,q]] for q in range(3)); P=[]
    for p,q in((a,b),(b,c),(c,a)):
        m=(p[:,1]-y)*(q[:,1]-y)<0; t=((y-p[:,1])/np.where(m,q[:,1]-p[:,1],1))[:,None]; P.append((m,p+(q-p)*t))
    M=np.stack([p[0] for p in P],1); Q=np.stack([p[1] for p in P],1)[:,:,[0,2]]; ok=M.sum(1)==2; M,Q=M[ok],Q[ok]
    if not len(M): return np.zeros(len(al))
    o=np.argsort(~M,1,kind='stable'); A=Q[np.arange(len(Q)),o[:,0]]-[0,zc]; B=Q[np.arange(len(Q)),o[:,1]]-[0,zc]; d=np.stack([np.sin(al),np.cos(al)],1); e=B-A
    den=d[:,None,0]*e[None,:,1]-d[:,None,1]*e[None,:,0]; den=np.where(np.abs(den)<1e-12,1e-12,den); r=(A[None,:,0]*e[None,:,1]-A[None,:,1]*e[None,:,0])/den; u=(A[None,:,0]*d[:,None,1]-A[None,:,1]*d[:,None,0])/den; r=np.where((u>=-1e-6)&(u<=1+1e-6)&(r>0),r,0); return r.max(1)
def fullbeard(h,inf,hX,hF,cm,target=5600):
    """a full beard as one hull: its outline from the front and the side pictures, laid over the skin where it is short, hanging free below the jaw"""
    from hfin77 import GV,lap,light,cKDTree,nearcarry,wholes
    beard88.bset(h); gv=GV(h,'b'); S=gv.S; lm=np.load(beard88.O+h+'w_lm.npy'); chin=(S-lm[152,1])/U; lips=(S-lm[17,1])/U; H=BEARDHULL[h]; Y=np.arange(H['y'][0]-.006,H['top'],.0040); th=np.radians(np.linspace(-88,88,133)); f_=lambda q:np.interp(Y,H['y'],H[q])
    sm=lambda a,k: np.convolve(np.pad(a,k,mode='edge'),np.hanning(2*k+3)[1:-1]/np.hanning(2*k+3)[1:-1].sum(),'valid')
    w,zf,zb=(sm(f_(q),4) for q in('w','zf','zb')); r0=np.clip((Y-H['y'][0]+.004)/.022,0,1); r0=np.sqrt(np.clip(1-(1-r0)**2,.0,1)); w=w*r0; zf=zb+(zf-zb)*np.maximum(r0,.05); K={v:cv2.GaussianBlur((gv.cl[v]==5).astype(np.float32),(0,0),4.) for v in('front','left','right')}
    g=lambda v,x,y:cv2.remap(K[v],x.astype(np.float32)[None],np.full((1,len(x)),S-y*U,np.float32),cv2.INTER_LINEAR,borderValue=0)[0]; p=2/H.get('p',2.25); P=np.zeros((len(Y),len(th),3)); T_=np.zeros(P.shape[:2]); free=np.zeros(P.shape[:2])
    for i,y in enumerate(Y):
        hx=w[i]*np.sign(np.sin(th))*np.abs(np.sin(th))**p; hz=(zf[i]-zb[i])*np.abs(np.cos(th))**p; al=np.arctan2(hx,hz); R=np.hypot(hx,hz); q=slicer(hX,hF,y,zb[i],al); low=np.clip((H['free']-y)/.05,0,1); low=low*low*(3-2*low); x=hx+0; z=hz+zb[i]; m=np.clip(g('front',S/2+q*np.sin(al)*U,y),0,1); s_=.5*(g('left',S/2+(zb[i]+q*np.cos(al))*U,y)+g('right',S/2-(zb[i]+q*np.cos(al))*U,y)); k=np.clip((np.abs(np.degrees(al))-38)/22,0,1); m=m*(1-k)+s_*k
        m=np.maximum(m,np.clip((.352-y)/.022,0,1)*np.clip((np.abs(q*np.sin(al))-.080)/.022,0,1)*(np.abs(np.degrees(al))<84)); m=np.maximum(m,low); T_[i]=m; P[i]=np.stack([np.sin(al),np.full(len(al),y),np.cos(al)],1); free[i]=low; P[i,:,0],P[i,:,2]=np.sin(al),np.cos(al); T_[i]=m; R_=np.where(q>0,q,R); short=cm*(.13+.34*np.clip((lips+.05-y)/.12,0,1)); RR=(q+short)*(1-low)+np.maximum(R,np.where(q>0,np.minimum(q+short,R+.02),0))*low; cap=np.clip((.43-y)/.05,0,1); RR=RR*(1-cap)+np.minimum(RR,R+.010)*cap; P[i,:,0]=al; P[i,:,2]=np.where(RR>0,RR,R)
    # smooth the distances and the mask, then let the sheet dip under the skin where no hair grows
    R=P[:,:,2]; al=P[:,:,0]; M=cv2.GaussianBlur(np.pad(T_,8,mode='edge'),(0,0),2.5)[8:-8,8:-8]; Rs=cv2.GaussianBlur(np.pad(R,8,mode='edge'),(0,0),1.1)[8:-8,8:-8]; q=np.stack([slicer(hX,hF,y,zb[i],al[i]) for i,y in enumerate(Y)]); e=np.clip((M-.22)/.30,0,1); e=e*e*(3-2*e); down=np.where(q>0,np.minimum(q-.007,Rs),Rs); Rn=np.maximum(Rs*e+down*(1-e),0); Rn=np.where(free>.5,np.maximum(Rs,Rn),Rn); V=np.stack([Rn*np.sin(al),np.repeat(Y[:,None],len(th),1),zb[:,None]+Rn*np.cos(al)],2)
    # the ends go into the skin of the neck
    def ends(V,c,s): e0=V[:,c]; return [e0+np.stack([-np.sign(e0[:,0])*np.minimum(np.abs(e0[:,0])*a,b),np.zeros(len(Y)),np.full(len(Y),-d)],1) for a,b,d in s]
    L=ends(V,0,((.10,.010,.012),(.35,.045,.020),(.75,.12,.020))); Q=ends(V,-1,((.10,.010,.012),(.35,.045,.020),(.75,.12,.020))); V=np.concatenate([np.stack(L[::-1],1),V,np.stack(Q,1)],1); M=np.concatenate([np.repeat(M[:,:1],3,1),M,np.repeat(M[:,-1:],3,1)],1); ny,nx=V.shape[:2]; I=np.arange(ny*nx).reshape(ny,nx); a,b,c,d=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,1:].ravel(),I[1:,:-1].ravel(); F_=np.vstack([np.stack([a,b,c],1),np.stack([a,c,d],1)]); V=V.reshape(-1,3); M=M.ravel(); F_=F_[M[F_].max(1)>.12]; u=np.unique(F_); r=-np.ones(len(V),int); r[u]=np.arange(len(u)); F_=r[F_]; V=V[u]; M=M[u]; V0_=V.copy(); V,F_=wholes(V,F_,.12); M=M[cKDTree(V0_).query(V)[1]]; n0=vnorm(V,F_)
    if (n0*(V-[0,0,.05]))[:,[0,2]].sum()<0: F_=F_[:,::-1]; n0=-n0
    _,A,_=lap(F_,len(V)); b_=np.zeros(len(V),bool); ee=np.sort(np.vstack([F_[:,[0,1]],F_[:,[1,2]],F_[:,[2,0]]]),1); uu,cc=np.unique(ee,axis=0,return_counts=True); b_[uu[cc==1].ravel()]=True
    for i in range(16): D_=A@V-V; D_[b_]=0; V=V+(.5 if i%2==0 else -.52)*D_
    LAST.update(V=V.copy(),M=M.copy() if len(M)==len(V) else None)
    n0=vnorm(V,F_); print('   full beard: corners',len(V),'from',V.min(0).round(3).tolist(),'to',V.max(0).round(3).tolist(),'chin',round(chin,3))
    X,D=inf['X'],inf['D']; ok=(inf['cav']<.4) if 'cav' in inf else np.ones(len(X),bool); w_=cKDTree(X[ok]); dd,j=w_.query(V,k=12); w=1/(dd+.01)**2; w/=w.sum(1,keepdims=True); DV=(D[ok][j].reshape(len(V),12,-1)*w[...,None]).sum(1); k=(np.abs(X[:,0])<.03)&(np.abs(X[:,1]-chin-.02)<.02)&(X[:,2]>.15)&ok; dc=D[k].mean(0).reshape(-1); e=np.clip((chin+.02-V[:,1])/.05,0,1)[:,None]; DV=DV*(1-e)+dc[None]*e; _,A,_=lap(F_,len(V))
    for _ in range(30): DV=.5*DV+.5*(A@DV)
    x,f_=light(V,F_,target); nn=nrm(nearcarry(V,n0,n0,x,vnorm(x,f_))); dv=nearcarry(V,n0,DV,x,vnorm(x,f_)).reshape(len(x),NA,3); print('   beard',len(F_),'->',len(f_))
    return dict(name='beard',X=x,F=f_,N=nn,D=dv,kind='pic',allow=[5],dens=.85,cls=5,col=None,uvw=None,hi=(V,F_,n0),gv=gv,look=dict(sig=20.,deep=.85,fine=14.,amp=1.25,ro=.72,rim=5.,views=('front','left','right'),fn=curls))
def bos(h,inf,cm,gv,B,pl,parts=('phones','aviators','ring','beard')):
    import json,head75; from cfg77 import O
    X=inf['X']; d=np.load(O+h+'_h1.npz'); lm=np.load(O+h+'w_lm.npy'); S=json.load(open(f'{O}{h}w.json'))['S']; b0,b1,t0,t1=head75.EARBOX[h]; ye=(S-lm[[33,263],1].mean())/U; ey=(S-(t0+t1)/2)/U; ez=((b0+b1)/2-S/2)/U; m=(np.abs(X[:,1]-ey)<.03)&(np.abs(X[:,2]-ez)<.05); ex=np.abs(X[m,0]).max(); m=(np.abs(X[:,1]-ye)<.03)&(X[:,2]>ez+.10)&(X[:,2]<ez+.20); half=np.abs(X[m,0]).max(); k=(np.abs(X[:,1]-(ye-.004))<.025)&(np.abs(X[:,0])<.03); zb=X[k,2].max(); k=(np.abs(X[:,0])>1.2*cm)&(np.abs(X[:,0])<5.4*cm)&(np.abs(X[:,1]-(ye-.3*cm))<2.6*cm); zc=(X[k,2]+1.10*cm*(np.abs(X[k,0])/(6.2*cm))**2.1).max(); zf=max(zb+.30*cm,zc+.30*cm); top=float(X[:,1].max()); print('   ears at',round(ex,3),round(ey,3),round(ez,3),'eyes',round(ye,3),'glass',round(float(zf),3),'nose',round(float(zb),3),'cheek',round(float(zc),3),'half',round(float(half),3),'top',round(top,3),'cm',round(cm,4)); out=[]
    if 'phones' in parts: out+=phones((ex-.35*cm,ey+.1*cm,ez-.1*cm),top,cm)
    if 'aviators' in parts: out+=aviators(ye,zf,half,cm,(ex,ey,ez))
    if 'ring' in parts: out+=nosering(X,lm,S,cm)
    if 'beard' in parts: out.append(fullbeard(h,inf,d['X'],d['F'],cm))
    return out
if __name__=='__main__':
    import face,json,hb77,head75; from cfg77 import O
    h='bosh'; d=np.load(O+h+'_h1.npz'); X,F=d['X'],d['F']; s=float(d['s']); inf=dict(X=X,D=d['acts'].astype(float).reshape(len(X),5,3)*s,cav=d['cav'],LP=[d['eye0'],d['eye1'],d['mouth']]); lm=np.load(O+h+'w_lm.npy'); head75.turncam(head75.CH[h]['yaw']); cm=(lm[152,1]-lm[[33,263],1].mean())/1000./11.8; P=bos(h,inf,cm,None,None,None,parts=sys.argv[1].split(',') if len(sys.argv)>1 else ('phones','aviators','ring','beard')); Y=[X];G=[F];C=[np.tile([200.,205,210],(len(X),1))]; o=len(X); T={'phones':(60,60,60),'phonepads':(40,40,45),'phonearms':(190,190,190),'phoneband':(70,70,75),'lens':(40,40,120),'frame':(60,150,200),'beard':(90,120,200),'nosering':(60,190,230)}
    for p in P: V,K=(p['hi'][0],p['hi'][1]) if p.get('hi') is not None else (p['X'],p['F']); Y.append(V); G.append(np.asarray(K)+o); C.append(np.tile(np.array(T.get(p['name'],(150,150,150)),float),(len(V),1))); o+=len(V)
    Y,G,C=np.vstack(Y),np.vstack(G),np.vstack(C); q=[face.close(Y,G,y,p,(0,.56,.95),620,col=C) for y,p in((0,0),(-40,0),(-90,0),(180,0),(20,30),(-60,-20))]; cv2.imwrite(f'/tmp/m76/gr_{h}.jpg',np.vstack([np.hstack(q[:3]),np.hstack(q[3:])]))
