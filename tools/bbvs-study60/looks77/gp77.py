# gp77.py : cap and beard of Soulja GP, taken from the pictures that show him wearing them
import sys; sys.path[:0]=['/home/claude/n3/m4']
from hfin77 import *
import pickle,os,shutil
def big1(m): k,l,s,_=cv2.connectedComponentsWithStats(m.astype(np.uint8)); return l==(1+s[1:,4].argmax())
def beardmask(gv,top=505):
    S=gv.S; r=np.arange(S)[:,None]; x=np.arange(S)[None]-S//2; f=big1((gv.cl['front']==5)&(r>top)&(np.abs(x+4)<np.where(r<740,214,250))); l=big1((gv.cl['left']==5)&(r>top)&(x>-46)); K=np.ones((9,9),np.uint8); f=f|((r>713)&(r<770)&(np.abs(x+4)<72)); f=f|((r>738)&(r<800)&(np.abs(x+4)>62)&(np.abs(x+4)<165)); l=l|((r>748)&(r<800)&(x>140)&(x<272)); f=cv2.dilate(f.astype(np.uint8),K)>0; l=cv2.dilate(l.astype(np.uint8),K)>0; f&=gv.im['front'][...,3]>128; l&=gv.im['left'][...,3]>128; return {'front':f,'left':l,'right':l[:,::-1],'back':np.zeros((S,S),bool)}
def beard(h,gv,inf,hX,hF,target=8000,p=2.15,blur=7.,log=False):
    """the beard as a solid piece that hugs the jaw, open where the face shows. it goes with the jaw"""
    M=beardmask(gv); G=gv.only(M,own=True,blur=blur); rows=spanrows(gv,M,front=('front',),side=('left','right')); c=carver(gv,M,hX,hF,deep={'front':.030,'left':.022,'right':.022}); V,F=solidform(gv,rows,p=p,carve=c); V,F=wholes(V,F,.2); V,F=shape(G,V,F,log=log); V,F=wholes(V,F,.2); _,A0,_=lap(F,len(V))      # rounder: the curls bring the detail
    for i in range(90): V=V+(.55 if i%2==0 else -.565)*(A0@V-V)
    for _ in range(3): V=V+.4*(A0@V-V)
    n0=vnorm(V,F)
    # the lip never shows through the moustache
    z_,_=raster(cam(hX,'front',gv.S,gv.by['front']),hF,gv.S); qx=np.clip((V[:,0]*U+gv.S/2).astype(int),0,gv.S-1); qy=np.clip((gv.by['front']-V[:,1]*U).astype(int),0,gv.S-1); zs=np.where(z_[qy,qx]<-1e20,-9,z_[qy,qx]/U); fm=cv2.erode(M['front'].astype(np.uint8),np.ones((7,7),np.uint8))[qy,qx]>0; push=np.maximum(0,zs+.022-V[:,2])*np.clip((n0[:,2]+.1)/.3,0,1)*fm*(V[:,2]>zs-.06)*(np.abs(V[:,0])<.135)*(qy>690)*(qy<835)
    for _ in range(3): push=np.maximum(.5*push+.5*(A0@push),push*(push>.012))
    V=V+np.array([0,0,1.])*push[:,None]; print('   moustache in front of the lip by up to',round(float(push.max()),3)); n0=vnorm(V,F)
    # moves like the skin it grows on
    X,D=inf['X'],inf['D']; sk=(inf['cav']<.4) if 'cav' in inf else np.ones(len(X),bool); t=cKDTree(X[sk]); d,j=t.query(V,k=12); w=1/(d+.01)**2; w/=w.sum(1,keepdims=True); DV=(D[sk][j].reshape(len(V),12,-1)*w[...,None]).sum(1); _,A,_=lap(F,len(V))
    for _ in range(40): DV=.5*DV+.5*(A@DV)
    DV=DV.reshape(len(V),NA,3); DV[:,1:4,2]*=(1-.75*np.clip((.21-V[:,2])/.10,0,1)*np.clip((.43-V[:,1])/.08,0,1))[:,None]; DV=DV.reshape(len(V),-1)      # what hangs under the jaw does not go into the neck
    x,f=light(V,F,target); n=nrm(nearcarry(V,n0,n0,x,vnorm(x,f))); dd=nearcarry(V,n0,DV,x,vnorm(x,f)).reshape(len(x),NA,3); print('   beard',len(F),'->',len(f),'moves by up to',np.linalg.norm(dd,axis=2).max(0).round(3).tolist())
    return dict(name='beard',X=x,F=f,N=n,D=dd,kind='pic',allow=[5],dens=.80,cls=5,col=None,uvw=None,hi=(V,F,n0),gv=gv,look=dict(sig=20.,deep=.85,fine=14.,amp=1.25,ro=.72,rim=9.,views=('front','left','right'),fn=barefix))
def barefix(P,N,N2,col,ro):
    """skin that shines through the parting of the moustache in the picture is hair on the model"""
    from gear77 import vn
    l=col@np.array([.3,.6,.1]); md=np.median(col,0); m=np.median(l); rg=col[:,0]/np.maximum(1e-4,col[:,1]); r0=np.median(rg); w=np.maximum(np.clip((l/m-1.7)/.8,0,1),np.clip((l/m-1.15)/.5,0,1)*np.clip((rg/r0-1.06)/.10,0,1)); w=w*np.clip((.105-np.abs(P[:,0]))/.02,0,1)*np.clip((P[:,1]-.30)/.03,0,1)*(P[:,1]<.545); return col*(1-w)[:,None]+md*(.60+.75*vn(P*np.array([1.,.35,1.])/.0045))[:,None]*w[:,None],N2,ro
def crownrows(gv):
    """outline of the crown without its brim: half width, front and back for every row"""
    S=gv.S; f=gv.cl['front']==2; b=gv.cl['back']==2; l=gv.cl['left']==2; f=big1(f); b=big1(b); l=big1(l); return f,b,l
def capof(h,gv,X,F,cm,red,black,front,back,brim=(6.6,.0),down=5.,clear=.42,n=84,m=21,log=True):
    """front, back: (height, depth) of the lower edge of the crown over the brow and at the nape. the shape is what the pictures show, never closer to the skull than clear"""
    S=gv.S; by=gv.by['front']; f_,b_,l_=crownrows(gv); pf,pb=np.array([0,*front],float),np.array([0,*back],float); ax=np.array([1.,0,0]); fw=nrm(pf-pb); up=np.cross(fw,ax); up=up if up[1]>0 else -up; c=(pf+pb)/2; R0=np.linalg.norm(pf-pb)/2
    # picture outline: rows of ovals
    rr=np.arange(S); hw=np.full(S,np.nan); zf=np.full(S,np.nan); zb=np.full(S,np.nan); zlim=front[1]+.012
    for r in range(S):
        a=np.where(f_[r])[0]; b=np.where(b_[r])[0]; e=np.where(l_[r])[0]; y=(by-r)/U
        w=[]; 
        if len(a)>3 and y>front[0]-.02: w.append(np.ptp(a)/2/U)
        if len(b)>3: w.append(np.ptp(b)/2/U)
        if len(e)>3 and w: hw[r]=np.mean(w); zf[r]=min((e[-1]-S/2)/U,zlim); zb[r]=(e[0]-S/2)/U
    ok=~np.isnan(hw); g=lambda a:np.interp(rr,rr[ok],a[ok]); hw,zf,zb=[np.convolve(np.pad(g(a),12,'edge'),np.ones(25)/25,'valid') for a in(hw,zf,zb)]; top=rr[ok].min()
    def inside(P):
        r=np.clip(by-P[...,1]*U,0,S-1); a=np.interp(r,rr,hw); f=np.interp(r,rr,zf); b=np.interp(r,rr,zb); zc=(f+b)/2; h2=np.maximum(.004,(f-b)/2); return ((np.abs(P[...,0])/np.maximum(.004,a))**2.3+(np.abs(P[...,2]-zc)/h2)**2.3<1)&(r>top)
    th=np.linspace(0,2*np.pi,n+1); v=np.linspace(0,1,m); T,Vv=np.meshgrid(th,v*np.pi/2,indexing='ij'); dirs=np.cos(Vv)[...,None]*(np.sin(T)[...,None]*ax+np.cos(T)[...,None]*fw)+np.sin(Vv)[...,None]*up; q=np.linspace(.02,.62,240); ins=inside(c+dirs[:,:,None]*q[None,None,:,None]); rp=np.where(ins.any(2),q[ins.shape[2]-1-ins[:,:,::-1].argmax(2)],np.nan)
    # the skull, seen from the same middle
    sk=X-c; r_=np.linalg.norm(sk,axis=1); dd=sk/np.maximum(1e-6,r_)[:,None]; hi=(sk@up>-.05)&(r_>.05); t=cKDTree(dd[hi]); j=t.query_ball_point(dirs.reshape(-1,3),.07); rs=np.array([r_[hi][a].max() if len(a) else 0 for a in j]).reshape(T.shape)+clear*cm
    from scipy.ndimage import gaussian_filter
    sm=lambda A,a,b:np.concatenate([(lambda Z:Z[:, :])(gaussian_filter(np.pad(A[:-1],((0,0),(b*4,b*4)),mode='reflect'),(a,b),mode=('wrap','nearest'))[:,b*4:-b*4])]*1+[np.zeros((0,A.shape[1]))]); 
    def smooth(A,a,b): B=smw(A,a,b); return B
    def smw(A,a,b): Z=gaussian_filter(np.pad(A[:-1],((0,0),(4*b,4*b)),mode='reflect'),(a,b),mode=('wrap','nearest'))[:,4*b:-4*b]; return np.vstack([Z,Z[:1]])
    rp=np.where(np.isnan(rp),np.nanmedian(rp),rp); w=np.clip((v-.72)/.28,0,1)[None]; rp=rp*(1-w)+w*np.mean(rp[:-1,-1]); R=np.maximum(rp,rs); R=smooth(R,2.2,1); R=np.maximum(R,smooth(rs,1.5,1)); R=smooth(R,1.6,1); R=(R+np.vstack([R[:1],R[:0:-1]]))/2; R[:,-1]=R[:-1,-1].mean(); log and print('   cap: outline',np.round(rp[[0,n//4,n//2],0],3).tolist(),'skull',np.round(rs[[0,n//4,n//2],0],3).tolist(),'-> used',np.round(R[[0,n//4,n//2],0],3).tolist(),'top',round(float(R[0,-1]),3))
    P=c+dirs*R[...,None]; rings_=[c+(P[:,0]-c)*.955+up*.25*cm,P[:,0]-up*.02*cm]+[P[:,i] for i in range(m)]; V,K=rings(rings_); K=outward(V,K,c+up*.05); uq=np.r_[0,0,v]; UV=np.vstack([np.column_stack([th/(2*np.pi),np.full(n+1,a),np.zeros(n+1)]) for a in uq]); H=float((P[0,-1]-c)@up); red=np.asarray(red,float); bk=np.asarray(black,float); w3=lambda Q,s,o=0:vn(Q/(cm*s)+o)-.5; hair=np.array([.020,.0115,.0075])
    N=vnorm(V,K); 
    def cloth(P_,N_,Q):
        q_=P_-c; hgt=(q_@up)/cm; rad=np.hypot(q_@ax,q_@fw)/cm; a=Q[:,0]*6; d=np.abs(a-np.round(a))*2*np.pi/6*rad; s=np.exp(-(d/.075)**2); sg=np.sign(a-np.round(a)); st=np.exp(-((d-.34)/.035)**2)*np.clip(np.sin(hgt*2*np.pi/.30)*3+1,0,1); hem=np.exp(-((hgt-.95)/.045)**2)*np.clip(np.sin(Q[:,0]*2*np.pi*rad.max()/.30*1.)*3+1,0,1); fold=np.exp(-((hgt-1.10)/.05)**2); tw=np.sin((P_[:,1]+P_[:,0]*.8+P_[:,2]*.8)/cm*2*np.pi/.085); ph=np.abs(a-np.floor(a)-.5)*2*np.pi/6*rad; ey=np.hypot(ph,(Q[:,1]-.62)*H/cm*1.1); eye=np.exp(-(ey/.17)**4); ring_=np.exp(-((ey-.24)/.06)**2)
        # the opening at the back with its strap
        ab=np.abs((Q[:,0]-.5)*2*np.pi)*rad; arch=np.clip((1-np.hypot(ab/3.4,np.maximum(0,hgt-1.55)/2.5))/.05,0,1)*(hgt>1.5); rimA=np.exp(-((np.hypot(ab/3.4,np.maximum(0,hgt-1.55)/2.5)-1.07)/.035)**2)*(hgt>1.4); strap=(ab<3.7)*(hgt<1.52)*(hgt>.15); snap=np.exp(-(np.hypot(ab-0.,(hgt-.82))/.55)**8); edge=np.exp(-((hgt-1.52)/.06)**2)*(ab<3.7)
        c_=red[None]*(1+.18*w3(P_,.4)+.05*tw+.10*w3(P_,2.5,7.))[:,None]*(1-.60*s-.30*fold-.35*rimA-.35*edge).clip(.1,2)[:,None]; stt=np.clip(st+hem,0,1); c_=c_*(1-.6*stt)[:,None]+red*1.45*(.6*stt)[:,None]; c_=c_*(1-.8*eye)[:,None]*(1-.35*ring_)[:,None]; lines=.55+.9*(vn(np.column_stack([Q[:,0]*2*np.pi*rad*3.2,hgt*.35,np.zeros(len(hgt))]))); c_=c_*(1-arch)[:,None]+(hair*lines[:,None]*(.35+.65*np.clip((1.9-hgt)/2+.6,.25,1))[:,None])*arch[:,None]; c_=c_*(1-snap)[:,None]+bk*snap[:,None]
        g=np.cross(N_,up); N2=nrm(N_+nrm(g+1e-9)*(-sg*s*.55)[:,None]+up*(.02*tw-.35*fold+.30*edge)[:,None]); return c_,N2,np.clip(.90+.1*w3(P_,.5,3.)-.35*snap,0,1),np.zeros(len(P_)),np.zeros(len(P_))
    out=[hp('capcrown',V,K,cloth,UV,dens=.85)]; tp=P[0,-1]; v_,k_=lathe(tp-up*.02*cm,up,fw,[(-.1*cm,1.),(.12*cm,1.),(.28*cm,.80),(.36*cm,.35),(.37*cm,.001)],.62*cm,.62*cm,20,2.); out.append(hp('capbutton',v_,k_,mat(red*.75,.88,cm=cm),dens=.6))
    # the brim: grows out of the front third of the band, arched over the brow
    nu,nv=57,13; a=np.linspace(-1.08,1.08,nu); ri=np.interp(a%(2*np.pi),th,R[:,0]); inn=c+(np.sin(a)*ri)[:,None]*ax+(np.cos(a)*ri)[:,None]*fw+up*.16*cm; dep=brim[0]*cm*np.clip(np.cos(a*1.4544),0,1)**.60; dn_=np.radians(down); bf=np.array([0,-np.sin(dn_),np.cos(dn_)]); bu=np.array([0,np.cos(dn_),np.sin(dn_)]); G=[]
    for j in range(nv): q_=j/(nv-1); s_=np.abs(np.sin(a)); dr=dep*q_; y_=-(brim[1]*cm)*q_-.9*cm*(s_**2.2)*q_-.30*cm*q_**2; k_=np.clip(q_*4,0,1); G.append(inn+(fw*(1-k_)+bf*k_)*dr[:,None]+ax*(np.sin(a)*.20*cm*q_)[:,None]+bu*y_[:,None])
    Tq=np.vstack(G); i=np.arange(nu-1); K=np.vstack([np.vstack([np.stack([j*nu+i,j*nu+i+1,(j+1)*nu+i+1],1),np.stack([j*nu+i,(j+1)*nu+i+1,(j+1)*nu+i],1)]) for j in range(nv-1)]); nn=vnorm(Tq,K)
    if (nn@up).mean()<0: K=K[:,::-1]; nn=-nn
    n0=len(Tq); B_=Tq-nn*.30*cm; e=np.r_[np.arange(nv)*nu,(nv-1)*nu+np.arange(1,nu),(np.arange(nv-2,-1,-1))*nu+nu-1]; Q=[]
    for p,q_ in zip(e[:-1],e[1:]): Q+=[[q_,p,p+n0],[q_,p+n0,q_+n0]]
    V2=np.vstack([Tq,B_]); rk=np.array(Q); mm=Tq.mean(0); r=np.cross(V2[rk[:,1]]-V2[rk[:,0]],V2[rk[:,2]]-V2[rk[:,0]]); rk=rk if (r*(V2[rk].mean(1)-mm)).sum()>0 else rk[:,::-1]; AF=np.vstack([K,K[:,::-1]+n0,rk]); x_,fz,n_=flatshade(V2,AF,.5); UU=np.column_stack([np.tile(np.linspace(0,1,nu),nv),np.repeat(np.linspace(0,1,nv),nu),np.zeros(n0)]); U3=np.vstack([UU,UU])[AF].reshape(-1,3)
    def bill(P_,N_,Q): s=Q[:,1]*brim[0]; r=np.abs(((s+.25)%.62)-.31)/.31; st=np.exp(-((1-r)/.10)**2)*np.clip(np.sin(P_[:,0]/cm*2*np.pi/.26)*3+1.2,0,1); tw=np.sin((P_[:,2]+P_[:,0])/cm*2*np.pi/.09); c_=bk[None]*(1+.25*w3(P_,.4)+.10*tw)[:,None]; c_=c_*(1-.6*st)[:,None]+(bk*2.4+.010)*(.6*st)[:,None]; return c_,N_,np.full(len(P_),.88),np.zeros(len(P_)),np.zeros(len(P_))
    out.append(hp('capbrim',x_,fz,bill,U3,dens=.75,N=n_)); return out,dict(c=c,up=up,fw=fw,ax=ax,th=th,R=R)

def gear(h,inf,cm,gv,B,pl):
    d=np.load(O+h+'_h1.npz'); by=gv.by['front']; y=lambda r:(by-r)/U; b=beard(h,gv,inf,d['X'],d['F']); C_,info=capof(h,gv,d['X'],d['F'],cm,(.158,.0122,.0190),(.011,.0105,.011),(y(422),.262),(y(612),-.262)); pickle.dump({k:v for k,v in info.items()},open(O+h+'_cap.pkl','wb')); return [b]+C_
def tint(h,k=(.50,.455,.42)):
    """brows and short hair of the bare head in the dark brown of beard and hair"""
    for v in('front','left','right','back'):
        f=f'{RF}{h}wA_{v}.png'; b=f+'.tint0'
        if not os.path.exists(b): shutil.copy(f,b)
        A=cv2.imdecode(np.fromfile(b,np.uint8),-1); I=cv2.imread(f'{RF}{h}wI_{v}.png',-1)
        if I is None: print('no classes for',v); continue
        c=nearkey(I[...,2::-1],K8); m=((c==5)&(I[...,3]>128)).astype(np.float32); m=cv2.GaussianBlur(cv2.dilate(m,np.ones((3,3))),(0,0),sigmaX=2.2)[...,None]; q=np.array(k)[::-1]; A[...,:3]=(A[...,:3]*(1-m)+A[...,:3]*q*m).clip(0,255).astype(np.uint8); cv2.imwrite(f,A)
