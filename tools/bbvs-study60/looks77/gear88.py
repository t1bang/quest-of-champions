# gear88.py : Lou's hat, hoops and beard, Ike's sunglasses and studs, Jay's chin beard. in the head's own frame
import sys; sys.path[:0]=['/home/claude/n3/m4']
from gear77 import *
import beard88
def lobe(h,X):
    """the ear lobe on his left"""
    import head75; S=1056; b0,b1,t0,t1=head75.EARBOX[h]; cm=.025; yl=(S-t1)/1000.+.45*cm; zl=((b0*.35+b1*.65)-S/2)/1000.; q=(np.abs(X[:,1]-yl)<.35*cm)&(np.abs(X[:,2]-zl)<1.6*cm)&(X[:,0]>0); p=X[q][X[q,0].argmax()]; print('   ear lobe at',p.round(3)); return p
def outset(V,K,mid): return outward(V,K,mid)
def gridfaces(nu,nv,wrap=False):
    i=np.arange(nu if wrap else nu-1); i2=(i+1)%nu; return np.vstack([np.vstack([np.stack([j*nu+i,j*nu+i2,(j+1)*nu+i2],1),np.stack([j*nu+i,(j+1)*nu+i2,(j+1)*nu+i],1)]) for j in range(nv-1)])
def look(V,K,out):
    """turn all triangles so that they face along out (one direction per triangle, or one for all)"""
    q=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); return K if (q*out).sum()>0 else K[:,::-1]
# ---- a wide felt hat: sizes read off the four pictures of the design, in thousandths of the head picture
def fedora(cm,c=(0.,.835,-.120),half=(.292,.356),red=(.36,.010,.012),band=(.011,.011,.012),H=.292,rx=.0,log=True):
    """c: middle of the band's lower edge. half: half width and half length there"""
    n=60; th=np.linspace(0,2*np.pi,n+1); f=np.cos(th); s=np.sin(th); e=2.15; k=(np.abs(s)**e+np.abs(f)**e)**(-1/e); ex,ez=s*k*half[0],f*k*half[1]; y0=c[1]+.042*f+.004*np.abs(s)      # the hat sits higher over the brow than at the neck
    base=np.stack([c[0]+ex,y0,c[2]+ez],1)
    # crown: up the side, round over the top
    prof=[(-.03,.985),(.0,1.),(.10,.985),(.22,.965),(.36,.940),(.50,.912),(.63,.882),(.75,.845),(.85,.800),(.925,.735),(.97,.655),(.992,.56),(1.0,.45),(1.0,.34),(.998,.23),(.996,.12),(.995,.002)]; R=[];U_=[]
    for h,q in prof: R.append(np.column_stack([c[0]+ex*q,y0*(1-min(1,max(0,h))*.0)+H*h-.020*f*max(0,h),c[2]-.012*max(0,h)+ez*q])); U_.append(np.column_stack([th/(2*np.pi),np.full(n+1,h),np.zeros(n+1)]))
    V=np.vstack(R); U_=np.vstack(U_); m=len(prof); K=gridfaces(n+1,m); K=outward(V,K,np.array([c[0],c[1]+H*.4,c[2]]))
    # the crease along the top and the two pinches in front
    X=V-np.array(c); hgt=X[:,1]/H; top=np.clip((hgt-.60)/.35,0,1); zz=X[:,2]/half[1]; crease=np.exp(-(X[:,0]/.062)**2)*np.clip((zz+.80)/.30,0,1)*np.clip((.86-zz)/.22,0,1)*top; ridge=np.exp(-((np.abs(X[:,0])-.125)/.055)**2)*np.clip((zz+.80)/.4,0,1)*np.clip((.80-zz)/.3,0,1)*top; V[:,1]+=-.078*crease+.014*ridge
    for sg in(1,-1):
        p=np.array([sg*.170,H*.72,.205]); d=np.linalg.norm((X-p)/np.array([.075,.085,.105]),axis=1); g=np.exp(-d**2.4); V-=np.array([sg*.78,.10,.55])*(.058*g)[:,None]
    red=np.asarray(red,float); w=lambda P,q,o=0:vn(P/(cm*q)+o)-.5
    def felt(P,N,Q): h=lambda A:.006*cm*(w(A,.10)+.7*w(A,.05,3.)); e_=.002*cm; g=np.stack([(h(P+np.eye(3)[q]*e_)-h(P))/e_ for q in range(3)],1); g-=(g*N).sum(1,keepdims=True)*N; return red[None]*(1+.16*w(P,.35)+.12*w(P,2.6,7.))[:,None],nrm(N-g),np.clip(.90+.1*w(P,.5,3.),0,1),np.zeros(len(P)),np.zeros(len(P))
    out=[hp('hatcrown',V,K,felt,U_,dens=.95)]
    # the ribbon and its flat bow on his left
    bh=.112; R=[]; Ub=[]
    for h,o in((-.004,.000),(.000,.0078),(.006,.0098),(.056,.0100),(bh-.006,.0092),(bh,.0070),(bh+.001,-.004)):
        q=np.interp(h/H,[a for a,_ in prof],[b for _,b in prof]); r=np.hypot(ex*q,ez*q); R.append(np.column_stack([c[0]+ex*q*(1+o/r),y0+h-.020*f*max(0,h/H),c[2]-.012*max(0,h/H)+ez*q*(1+o/r)])); Ub.append(np.column_stack([th/(2*np.pi),np.full(n+1,h/bh),np.zeros(n+1)]))
    V,K=np.vstack(R),gridfaces(n+1,len(R)); K=outward(V,K,np.array([c[0],c[1]+bh/2,c[2]])); blk=np.asarray(band,float)
    def satin(P,N,Q): r=np.sin(Q[:,1]*np.pi*26); e_=np.exp(-((np.minimum(Q[:,1],1-Q[:,1])-.05)/.018)**2); N2=nrm(N+np.array([0,1.,0])*(.05*r)[:,None]); return blk[None]*(1+.25*w(P,.9)-.35*e_+.10*r)[:,None],N2,np.clip(.36+.10*w(P,.7,4.)+.15*e_,.1,1),np.zeros(len(P)),np.zeros(len(P))
    out.append(hp('hatband',V,K,satin,np.vstack(Ub),dens=.85))
    ph=np.linspace(-1,1,25); tb=np.pi/2+ph*.33-.10; hs=np.linspace(.004,bh-.004,7); G=[];UU=[]
    for h in hs:
        s_,f_=np.sin(tb),np.cos(tb); k_=(np.abs(s_)**e+np.abs(f_)**e)**(-1/e); x_,z_=s_*k_*half[0],f_*k_*half[1]; q=np.interp(h/H,[a for a,_ in prof],[b for _,b in prof]); r=np.hypot(x_*q,z_*q); pl=.0135+.0075*np.abs(np.sin((ph*1.5+.5)*np.pi))**.7-.008*np.clip((np.abs(ph)-.86)/.14,0,1); G.append(np.column_stack([c[0]+x_*q*(1+pl/r),c[1]+.042*f_+.004*np.abs(s_)+h-.020*f_*h/H,c[2]+z_*q*(1+pl/r)])); UU.append(np.column_stack([(ph+1)/2,np.full(25,h/bh),np.zeros(25)]))
    V=np.vstack(G); K=gridfaces(25,7); K=look(V,K,np.array([1.,0,0])); rim=[]; 
    def bow(P,N,Q): r=np.sin(Q[:,1]*np.pi*26); d=np.min(np.abs(Q[:,0][:,None]-np.array([.0,.333,.667,1.])[None]),1); e_=np.exp(-(d/.014)**2); return blk[None]*(1+.25*w(P,.9)-.55*e_+.10*r)[:,None],nrm(N+np.array([0,1.,0])*(.05*r)[:,None]),np.clip(.34+.10*w(P,.7,4.)+.2*e_,.1,1),np.zeros(len(P)),np.zeros(len(P))
    out.append(hp('hatbow',V,K,bow,np.vstack(UU),dens=.9))
    # brim: falls away all round, most at the back, with a rolled edge
    ol=(.572,.612); cz=-.093; ko=(np.abs(s)**2.05+np.abs(f)**2.05)**(-1/2.05); ox,oz=s*ko*ol[0],f*ko*ol[1]; yo=np.interp(f,[-1,-.6,0,.6,1],[.592,.632,.706,.752,.768]); q=np.array([0,.09,.24,.44,.66,.86,1.]); T=[];B_=[]; thk=.0125
    for a in q: x=c[0]+ex*.985*(1-a)+ox*a; z=(c[2]+ez*.985)*(1-a)+(cz+oz)*a; y=(y0+.004)*(1-a)+yo*a+.030*np.sin(np.pi*a)*(1-.35*np.abs(s))*np.where(f<0,1.35,1.)+.010*np.clip((a-.80)/.2,0,1)**2; T.append(np.stack([x,y,z],1))
    T_=np.vstack(T); m=len(q); K=gridfaces(n+1,m); K=look(T_,K,np.array([0,1.,0])); nn=vnorm(T_,K); nn[::n+1]=nn[n::n+1]=nrm(nn[::n+1]+nn[n::n+1]); lo=T_-nn*thk; edge=T_[-(n+1):]+nrm((T_[-(n+1):]-T_[-2*(n+1):-(n+1)]))*thk*.42-nn[-(n+1):]*thk*.5; V=np.vstack([T_,edge,lo[-(n+1):]]+[lo[i*(n+1):(i+1)*(n+1)] for i in range(m-2,-1,-1)]); mm=2*m+1; K=gridfaces(n+1,mm); K=K if (np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]])[:2*(m-1)*n,1]).sum()>0 else K[:,::-1]; Ur=np.column_stack([np.tile(th/(2*np.pi),mm),np.repeat(np.r_[q,1.02,q[::-1]],n+1),np.repeat(np.r_[np.zeros(m),.5,np.ones(m)],n+1)])
    def brim(P,N,Q): c_,n2,ro,me,sk=felt(P,N,Q); ln=np.exp(-((Q[:,1]-.945)/.010)**2); c_=c_*(1-.45*ln-.10*Q[:,2])[:,None]; return c_,n2,ro,me,sk
    out.append(hp('hatbrim',V,K,brim,Ur,dens=.85))
    for p in out: p['N']=ringseam(p,n+1) if p['name']!='hatbow' else p['N']
    log and print('   hat: triangles',sum(len(p['F']) for p in out)); return out
def ringseam(p,m):
    N=p['N'].copy(); 
    if len(N)%m: return N
    N[::m]=N[m-1::m]=nrm(N[::m]+N[m-1::m]); return N
def lou(h,inf,cm,gv,B,pl):
    X=inf['X']; from cfg77 import O; d=np.load(O+h+'_h1.npz'); hF=d['F']; L=lobe(h,X); return fedora(cm)+hoops(L,cm,r=1.30,t=.19,gold=(1.,.62,.18))+[beard88.beard(h,inf,X,hF)]
def jay(h,inf,cm,gv,B,pl):
    X=inf['X']; from cfg77 import O; d=np.load(O+h+'_h1.npz'); return [beard88.beard(h,inf,X,d['F'],target=2600)]
# ---- thick black sunglasses with a row of teeth along the top of the lenses
def shades(ye,zf,half,cm,ear,top,bot):
    """ye: height of the eyes, zf: how far forward, half: half width, ear: (half width, height, depth) where the arms end, top, bot: upper and lower edge"""
    fr=.0165; mid=(top+bot)/2; xi,xo=.030,half-.026; e_=.0036; ax_=np.array([0,.010,.020,xi-e_,xi+e_,xi+.012,xi+.024,.080,.110,.140,.170,xo-.030,xo-.016,xo-e_,xo+e_,half-.009,half]); ax_=np.unique(np.round(ax_,5)); x=np.r_[-ax_[:0:-1],ax_]; nu=len(x); u=x/half; t=np.abs(u); X_=np.abs(x); tp=top-.012*np.exp(-(x/.030)**2); bt=bot+(.052*np.exp(-(X_/.036)**2.4))+.026*np.clip((t-.80)/.20,0,1)**1.5; wrap=.055*t**2.6
    low=lambda X:np.interp(X,[xi,xi+.02,xo-.03,xo],[mid-.012,bot+fr+.004,bot+fr,bot+fr+.020]); up_=top-fr-.004; inn=(X_>xi)&(X_<xo); lo=np.where(inn,low(X_),np.nan); rows=[]
    a0=np.where(inn,lo,bt+(tp-bt)*.22); a1=np.where(inn,up_,bt+(tp-bt)*.80)
    for w_,b_ in((bt,0),(bt+np.minimum(.004,(a0-bt)*.3),0),(a0-np.minimum(e_,(a0-bt)*.4),0),(a0+e_,1),(a0*.72+a1*.28,1),(a0*.45+a1*.55,1),(a0*.18+a1*.82,1),(a1-e_,1),(a1+np.minimum(e_,(tp-a1)*.4),0),(tp-np.minimum(.004,(tp-a1)*.3),0),(tp,0)): rows.append((w_,b_))
    nv=len(rows); G=[];Q=[]
    for y,b_ in rows: z=zf-wrap-np.where(inn&(b_>0),.0085,0.)+np.where((~inn)&(X_<xi+.001),-.0015,0.); G.append(np.stack([x,y,z],1)); Q.append(np.column_stack([x,y,np.zeros(nu)]))
    V=np.vstack(G); Q=np.vstack(Q)
    K=gridfaces(nu,nv); K=look(V,K,np.array([0,0,1.])); n0=len(V); th=.030; Vb=V.copy(); Vb[:,2]=(zf-np.tile(wrap,nv))-th; ed=np.r_[np.arange(nu),nu-1+nu*np.arange(1,nv),n0-1-np.arange(1,nu),nu*np.arange(nv-2,0,-1)]; S_=[]
    for a,b in zip(ed,np.roll(ed,-1)): S_+=[[b,a,a+n0],[b,a+n0,b+n0]]
    V2=np.vstack([V,Vb]); S_=np.array(S_); S_=S_ if (np.cross(V2[S_[:,1]]-V2[S_[:,0]],V2[S_[:,2]]-V2[S_[:,0]])*(V2[S_].mean(1)-V.mean(0)))[:,:2].sum()>0 else S_[:,::-1]; K2=np.vstack([K,K[:,::-1]+n0,S_]); U2=np.vstack([Q,Q+[0,0,1]]); x_,f_,nn=flatshade(V2,K2,.72); U3=U2[K2].reshape(-1,3)
    def fn(P,N,A):
        X_,Y_=np.abs(A[:,0]),A[:,1]; lo=low(X_); up=up_; d=np.minimum(np.minimum(X_-xi,xo-X_),np.minimum(Y_-lo,up-Y_)); L=np.clip((d-.002)/.002,0,1)*(A[:,2]<.5)*np.clip((N[:,2]-.3)/.2,0,1); g=np.clip((Y_-(bot+fr))/(up-bot-fr),0,1); w=(xo-xi)/3.; ph=((X_-xi)/w)%1; tooth=(1-np.abs(ph-.5)*2); hang=np.clip(((1-g)-.95*tooth*.72)/.03,0,1); base=np.array([.0045,.0045,.005]); gl=np.array([.10,.105,.115])*(.15+.85*g**1.6)[:,None]+np.array([.006,.006,.0065]); inner=np.array([.006,.006,.0065])[None]*(1+1.2*np.clip((1-g)/.7,0,1))[:,None]; c=gl*hang[:,None]+inner*(1-hang)[:,None]; c=base[None]*(1-L)[:,None]+c*L[:,None]; return c,N,np.where(L>.5,.07,.24),np.zeros(len(P)),np.zeros(len(P))
    out=[dict(hp('shades',x_,f_,fn,U3,dens=1.25,N=nn))]; L=[]
    for sg in(1,-1):
        a=np.array([sg*(half-.004),top-.030,zf-.055-.006]); e=np.array([sg*(ear[0]+.012),ear[1]+.020,ear[2]+.035]); m1=a+np.array([sg*.012,.0,-.030]); C=np.array([a,m1,m1*.5+e*.5+[sg*.004,.002,0],e,e+np.array([-sg*.006,-.030,-.055])]); u_=np.linspace(0,1,14); C=np.stack([np.interp(u_,np.linspace(0,1,5),C[:,i]) for i in range(3)],1); r=np.interp(u_,[0,.12,.6,1],[.026,.024,.019,.013]); L.append(tube3(C,r,10,flat=.36,ref=(0,1.,0)))
    v,k=merge(L); out.append(hp('arms',v,k,mat((.0045,.0045,.005),.26,cm=cm),dens=.7)); print('   sunglasses: triangles',sum(len(p['F']) for p in out)); return out
def studs(L,cm,a=.62,t=.55):
    """square stones in both ears"""
    out=[]
    for sg in(1,-1):
        c=np.array([sg*(L[0]+.02*cm),L[1]+.10*cm,L[2]]); ax=nrm(np.array([sg*.80,0,.60])); up=np.array([0,1.,0]); s=np.cross(up,ax); R=[c+ax*d*cm+np.array([x*s*k*a*cm+y*up*k*a*cm for x,y in((-1,-1),(1,-1),(1,1),(-1,1),(-1,-1))]) for d,k in((-.25,.92),(.12,1.),(.30,1.),(t,.62),(t,.002))]; V=np.vstack(R); K=gridfaces(5,5); K=outward(V,K,c); out.append((V,K))
    v,k=merge(out); x,f,n=flatshade(v,k,.99)
    def ice(P,N,U): q=vn(P/(.16*cm)); r=nrm(np.stack([vn(P/(.13*cm)+3.),vn(P/(.13*cm)+9.),vn(P/(.13*cm)+17.)],1)-.5); return np.array([.72,.76,.82])[None]*(.55+.75*q)[:,None],nrm(N+r*.38),np.full(len(P),.07),np.ones(len(P))*.0,np.zeros(len(P))
    return [hp('studs',x,f,ice,None,dens=1.5,N=n)]
def ike(h,inf,cm,gv,B,pl):
    X=inf['X']; L=lobe(h,X); import json; from cfg77 import O; lm=np.load(O+h+'w_lm.npy'); ye=(1056-lm[[33,263],1].mean())/1000.; top,bot=ye+.062,ye-.076; k=(np.abs(X[:,1]-(ye-.02))<.012)&(np.abs(X[:,0])<.028); zb=X[k,2].max(); k=(np.abs(X[:,0])>.05)&(np.abs(X[:,0])<.19)&(X[:,1]>bot-.004)&(X[:,1]<top+.004); zc=(X[k,2]+.055*(np.abs(X[k,0])/.224)**2.6).max(); zf=max(zb+.012,zc+.018); import head75; b0,b1,t0,t1=head75.EARBOX[h]; ez=((b0+b1)/2-528)/1000.; ey=(1056-t0)/1000.-.020; m=(np.abs(X[:,1]-ey)<.02)&(np.abs(X[:,2]-ez-.03)<.04); ex=np.abs(X[m,0]).min() if m.any() else .2; k=(np.abs(X[:,1]-(top-.03))<.02)&(X[:,2]>ez+.06)&(X[:,2]<ez+.20); half=max(.224,float(np.abs(X[k,0]).max())+.012); print('   glasses: eyes',round(ye,3),'nose',round(float(zb),3),'cheek',round(float(zc),3),'front',round(float(zf),3),'half width',round(half,3),'ear',round(float(ex),3),round(ey,3),round(ez,3)); return shades(ye,zf,half,cm,(half-.020,ey,ez),top,bot)+studs(L,cm)
if __name__=='__main__':
    import face,json,hb77,head75; from cfg77 import O
    h=sys.argv[1]; d=np.load(O+h+'_h1.npz'); X,F=d['X'],d['F']; s=float(d['s']); inf=dict(X=X,D=d['acts'].astype(float).reshape(len(X),5,3)*s,cav=d['cav'],LP=[d['eye0'],d['eye1'],d['mouth']]); lm=np.load(O+h+'w_lm.npy'); head75.turncam(head75.CH[h]['yaw']); cm=(lm[152,1]-lm[[33,263],1].mean())/1000./11.8; P=dict(louh=lou,ikeh=ike,jayh=jay)[h](h,inf,cm,None,None,None); Y=[X];G=[F];C=[np.tile([200.,205,210],(len(X),1))]; o=len(X); T={'hatcrown':(60,60,200),'hatband':(50,50,50),'hatbow':(70,70,70),'hatbrim':(70,70,210),'beard':(90,120,200),'hoops':(60,190,230),'shades':(70,70,75),'arms':(60,60,60),'studs':(240,235,230)}
    for p in P: V,K=(p['hi'][0],p['hi'][1]) if p.get('hi') is not None else (p['X'],p['F']); Y.append(V); G.append(np.asarray(K)+o); C.append(np.tile(np.array(T.get(p['name'],(150,150,150)),float),(len(V),1))); o+=len(V)
    Y,G,C=np.vstack(Y),np.vstack(G),np.vstack(C); cy=.70 if h=='louh' else .56; q=[face.close(Y,G,y,p,(0,cy,1.25 if h=='louh' else .85),620,col=C) for y,p in((0,0),(-40,0),(-90,0),(180,0),(20,30),(-60,-20))]; cv2.imwrite(f'/tmp/m76/gr_{h}.jpg',np.vstack([np.hstack(q[:3]),np.hstack(q[3:])]))
