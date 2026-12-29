# mouth77.py : the inside of the mouth, one set that belongs together: the bag behind the lips, two rows of teeth, a tongue. all of it opens with the jaw
import numpy as np
from bod77 import vnorm
from gear77 import vn
NA=5
def nrm(v): return v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def lipring(X,F,D,ym,cm):
    """the open edge between the lips, walked once round: corner, upper lip, corner, lower lip"""
    _,first,wi=np.unique(np.round(X,5),axis=0,return_index=True,return_inverse=True); wi=wi.ravel(); G=wi[F]; e=np.vstack([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]); s=np.sort(e,1); u,c=np.unique(s,axis=0,return_counts=True); b=u[c==1]; P=X[first]; b=b[(np.abs(P[b][:,:,1]-ym)<1.2*cm).all(1)&(np.abs(P[b][:,:,0])<4.5*cm).all(1)&(P[b][:,:,2]>P[:,2].max()-9.*cm).all(1)]
    nb={}
    for a,c_ in b: nb.setdefault(int(a),[]).append(int(c_)); nb.setdefault(int(c_),[]).append(int(a))
    left=set(nb); best=[]
    while left:
        s0=next(iter(left)); w=[s0]; left.discard(s0); 
        while True:
            n=[q for q in nb[w[-1]] if q in left]
            if not n: break
            w.append(n[0]); left.discard(n[0])
        if not best or np.ptp(P[w,0])>np.ptp(P[best,0]): best=w
    L=np.array(best); P=P[L]; Q=D[first][L]; i=int(P[:,0].argmin()); P=np.roll(P,-i,0); Q=np.roll(Q,-i,0); j=int(P[:,0].argmax()); a=Q[1:j,1,1].mean(); b_=Q[j+1:,1,1].mean()
    if a<b_: P=np.roll(P[::-1],1,0); Q=np.roll(Q[::-1],1,0); j=int(P[:,0].argmax())
    return P,Q,j
TW=np.array([1.,.80,.92,.86,.86,1.12,1.12]); TC=np.r_[0,np.cumsum(TW)]/TW.sum()
def paintteeth(up):
    def fn(P,N,U):
        s=np.abs(U[:,0]*2-1); i=np.clip(np.searchsorted(TC,s,side='right')-1,0,len(TW)-1); f=(s-TC[i])/(TC[i+1]-TC[i]); g=np.abs(f-.5)*2; v=U[:,1]; tooth=np.clip((.60-v)/.03,0,1); gap=np.clip((g-.90)/.10,0,1)**1.5; t=nrm(np.stack([N[:,2],np.zeros(len(N)),-N[:,0]],1)); side=np.sign(f-.5)*np.sign(U[:,0]-.5); n2=nrm(N+t*(side*np.clip((g-.45)/.55,0,1)**2*.75*tooth)[:,None]+np.array([0,1.,0])*((v-.25)*(.35 if up else -.35)*tooth)[:,None])
        c=np.array([.66,.585,.465])*(1-.10*(i==2)[:,None])*(1-.55*gap[:,None])*(1-.22*np.clip((v-.30)/.30,0,1))[:,None]; gum=np.array([.30,.085,.080])*(.8+.4*vn(P/.012))[:,None]; return c*tooth[:,None]+gum*(1-tooth)[:,None],n2,.30*tooth+.50*(1-tooth),np.zeros(len(P)),(1-tooth)*.8
    return fn
def piece(name,V,K,D,uv,fn,floor,dens):
    N=vnorm(V,K); q=dict(name=name,X=V,F=K,N=N,D=D,kind='fn',uvw=uv,dens=dens,allow=None,cls=None,col=None)
    def paint(P,N,U): o=fn(P,N,U); q['lidw']=floor(P,N,U)/.80; return o
    q['fn']=paint; return q
def grid(R,DD,closed=True):
    m,n=len(R),len(R[0]); V=np.concatenate(R); D=np.concatenate(DD); K=[]
    for a in range(m-1):
        for b in range(n if closed else n-1): p,q=a*n+b,a*n+(b+1)%n; K+=[[p,q,p+n],[q,q+n,p+n]]
    return V,D,np.array(K)
def mouthset(parts,inf,ml,cm):
    """takes the old inside of the mouth away and puts the new one in"""
    from fin_head import drop2
    from hd77 import lab_
    X0=inf['X'][ml]; ym=float(X0[:,1].mean()); sk=[p for p in parts if p['name']=='skin'][0]; X=sk['X']
    # tongue and gums of the template go
    _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); lc=lab_(wi[sk['F']],wi.max()+1); tc=lc[wi[sk['F'][:,0]]]; main=np.bincount(tc).argmax(); c=X[sk['F']].mean(1); gone=(tc!=main)&(np.abs(c[:,1]-ym)<4*cm)&(np.abs(c[:,0])<4*cm)&(c[:,2]>-.05)
    if gone.any(): x,f,u=drop2(X,sk['F'][~gone]); n0=len(X); sk.update({a:(b[u] if isinstance(b,np.ndarray) and len(b)==n0 and a not in('F',) else b) for a,b in sk.items() if a not in('X','F')}); sk.update(X=x,F=f); X=x
    parts=[p for p in parts if p['name'] not in('mouth','throat') and not p['name'].startswith('tooth')]
    P,Q,j=lipring(X,sk['F'],sk['D'],ym,cm); n=len(P); hw=np.ptp(P[:,0])/2; xm=(P[:,0].min()+P[:,0].max())/2; up=np.zeros(n); up[1:j]=1; up[j+1:]=-1; mid=np.abs(P[:,0]-xm)<.30*hw; zl=float(P[mid,2].mean()); yl=float(P[mid,1].mean()); s=up*np.clip((hw-np.abs(P[:,0]-xm))/(.34*hw),0,1); JD=Q[mid&(up<0)].mean(0); JD=JD*np.array([0.,.80,1.])[None]; UD=np.zeros((NA,3)); JD[4]=[0,.002,0]      # a smirk does not lift the teeth
    print('   mouth',n,'corners round the lips, half width',round(hw/cm,2),'cm, jaw at the yell',(JD[1]/cm).round(2).tolist())
    own=np.where(up[:,None,None]>0,UD[None],JD[None]); own=np.where((up==0)[:,None,None],.5*JD[None],own); own=own*np.clip(np.abs(s),0,1)[:,None,None]+.5*JD[None]*(1-np.clip(np.abs(s),0,1))[:,None,None]
    R=[];DD=[];S_=(( .0,.0,1.,.0,.0,1.),(.10,-.28,1.,.0,.15,1.),(.55,-.62,1.,.0,.6,1.),(1.25,-.80,1.,.0,1.,1.),(1.80,-1.7,.98,.15,1.,1.),(1.95,-3.2,.92,.5,1.,.85),(1.60,-4.8,.74,.85,1.,.55),(.70,-5.9,.45,1.,1.,.3),(.0,-6.2,.02,1.,1.,.2))
    for dy,dz,sx,k,w,q in S_: z=P[:,2]*(1-k)+zl*k+dz*cm*np.where((up<0)&(dz<0)&(dz>-1.5),1.12,1.); y=P[:,1]*(1-k)+yl*k+s*dy*cm; R.append(np.column_stack([xm+(P[:,0]-xm)*sx,y,z])); DD.append(Q*(1-w)+own*w*q)
    V,D,K=grid(R,DD); uv=np.concatenate([np.column_stack([np.arange(n)/n,np.full(n,a/(len(S_)-1)),np.zeros(n)]) for a in range(len(S_))]); nn=vnorm(V,K); K=K if nn[-n:,2].mean()>0 else K[:,::-1]
    def bag(P_,N_,U): a=U[:,1]*(len(S_)-1); k=np.clip(a/5.5,0,1)[:,None]; c=np.array([.30,.080,.070])*(1-k)**1.6+np.array([.030,.006,.005])*(1-(1-k)**1.6); return c*(.85+.3*vn(P_/.015))[:,None],N_,.62+.30*k[:,0],np.zeros(len(P_)),(1-k[:,0])*.5
    out=[piece('mouth',V,K,D,uv,bag,lambda P_,N_,U:np.interp(U[:,1]*(len(S_)-1),[0,2,4,7],[.52,.36,.16,.03]),.45)]
    # teeth: the arch bends back faster than the lips, so they show only when the mouth opens
    m=36; ph=np.linspace(-1.14,1.14,m); xa=np.sin(ph)*min(hw,2.95*cm)*.99;      # a wide grin leaves the corners dark

    for u_ in(True,False):
        h=(1.50 if u_ else 1.40)*cm; z0=zl-(.82 if u_ else 1.22)*cm-(1-np.cos(ph))*4.4*cm; e=yl-.24*cm if u_ else yl-.14*cm; A=[];U=[]
        for v,dz in((-.02,-.22),(.04,-.03),(.22,.05),(.45,.02),(.62,-.05),(1.,-.20)): A.append(np.column_stack([xm+xa*(1. if u_ else .95),np.full(m,e+v*h if u_ else e-v*h),z0+dz*cm])); U.append(np.column_stack([np.arange(m)/(m-1),np.full(m,max(0,v)),np.zeros(m)]))
        V,_,K=grid(A,[np.zeros((m,1))]*len(A),closed=False); nn=vnorm(V,K); K=K if nn[2*m+m//2,2]>0 else K[:,::-1]; out.append(piece('tooth%d'%u_,V,K,np.repeat((UD if u_ else JD)[None],len(V),0),np.concatenate(U),paintteeth(u_),lambda P_,N_,U_:np.full(len(P_),.74 if u_ else .62),.9))
    # tongue: low, behind the lower teeth, with a groove
    a=np.linspace(0,1,13); t=np.linspace(0,2*np.pi,19)[:-1]; A=[];DT=[];U=[]; L=3.7*cm; top=yl-.78*cm; zf=zl-1.95*cm
    for q in a:
        w=np.sqrt(max(0,1-(1-min(1,q/.42))**2.2)); w=max(.02,w); rx=min(1.42*cm,.62*hw)*w; ry=.62*cm*w**.8; x=np.cos(t)*rx; y=np.sin(t)*ry; g=np.exp(-(x/(.30*cm))**2)*np.clip(np.sin(t),0,1)*.17*cm*w; A.append(np.column_stack([xm+x,top-.62*cm+y-g-.20*cm*(1-w)+.30*cm*q**2,np.full(len(t),zf-L*q**1.15)])); DT.append(np.repeat((JD*(1-.62*q)+np.array([0,0,0]))[None],len(t),0)); U.append(np.column_stack([np.full(len(t),q),y/ry,x/rx]))
    V,D,K=grid(A,DT); nn=vnorm(V,K); i=6*len(t)+4; K=K if nn[i,1]>0 else K[:,::-1]
    def lick(P_,N_,U): b=vn(P_/.0045); c=np.array([.27,.072,.066])*(.82+.36*b)[:,None]*(1-.55*U[:,0:1]); return c,nrm(N_+(np.stack([vn(P_/.006+7),vn(P_/.006+13),vn(P_/.006+29)],1)-.5)*.22),np.full(len(P_),.78),np.zeros(len(P_)),np.full(len(P_),.45)
    out.append(piece('tongue',V,K,D,np.concatenate(U),lick,lambda P_,N_,U:np.interp(U[:,0],[0,.4,1.],[.40,.24,.05])*np.clip(.55+.45*N_[:,1],.1,1),.6)); return parts+out
