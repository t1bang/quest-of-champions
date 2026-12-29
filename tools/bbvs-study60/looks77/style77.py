# style77.py : how the hair of each one falls
import sys; sys.path[:0]=['/home/claude/n3/m4']
from hair77 import *
def under_(e,Xc,th,y,inn=.012):
    """a point just under the hair cap at angle th and height y"""
    q=np.arctan2(Xc[:,0],Xc[:,2]-e.zc); d=np.abs((q-th+np.pi)%(2*np.pi)-np.pi)*.10; k=np.argsort(np.hypot(d,Xc[:,1]-y))[:8]; r=np.hypot(Xc[k,0],Xc[k,2]-e.zc).mean()-inn; return np.array([np.sin(th)*r,y,e.zc+np.cos(th)*r])
def hairline(e,Xc):
    """how far down the hair on the skull reaches, for every angle round the head"""
    a=np.arctan2(Xc[:,0],Xc[:,2]-e.zc); g=np.linspace(-np.pi,np.pi,73); y=np.array([np.percentile(Xc[np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<.10,1],3) if (np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<.10).sum()>4 else np.nan for t in g]); k=~np.isnan(y); y=np.interp(g,g[k],y[k]); y=np.convolve(np.r_[y[-3:-1],y,y[1:3]],np.ones(5)/5,'valid'); return lambda th:float(np.interp((th+np.pi)%(2*np.pi)-np.pi,g,y))
def kir(e,body,rng,col,Xc):
    """long combed waves, parted near the middle: from under the cap over the shoulders and down the back"""
    low=hairline(e,Xc); end=e.end; G=[];L=[]; face=1.02; back=lambda th:abs((th+np.pi)%(2*np.pi)-np.pi); A=lambda n,j=.42:face+(2*np.pi-2*face)*(np.arange(n)+.5+rng.uniform(-j,j,n))/n
    def way(th,y0,y1,lay,off,K=7):
        lo=low(th); y0=lo+y0
        sd=(th+np.pi)%(2*np.pi)-np.pi; P,l=e.path(th,y0,y1,lay,body=body,off=off,K=30,turn=np.sign(sd)*.42*np.clip((1.75-abs(sd))/.55,0,1)); c0=np.array([0,0,e.zc])
        for i in range(len(P)):      # out of the hair on the skull, over it, then along the outline
            if P[i,1]<lo-.02: break
            u=under_(e,Xc,th,max(P[i,1],lo+.025),inn=0.); rc=np.hypot(u[0],u[2]-e.zc); d_=P[i]-c0; r=np.hypot(d_[0],d_[2]); k=np.clip((y0-P[i,1])/.055,0,1); k=k*k*(3-2*k); f=np.clip((P[i,1]-(lo-.02))/.03,0,1); r2=(rc+.001)*(1-k)+max(r,(rc+.0045)*lay)*k; r2=r2*f+r*(1-f); P[i,0]=d_[0]*r2/max(1e-6,r); P[i,2]=e.zc+d_[2]*r2/max(1e-6,r)
        P=over(P)
        d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.linspace(0,d[-1],K); return np.stack([np.interp(u,d,P[:,i]) for i in range(3)],1),d[-1]
    for th in face+.05+(2*np.pi-2*face-.10)*np.arange(18)/17: G.append(way(th,.055,end+.02,.94,.016)[0])
    # neighbours wave together: the phase follows the way round the head, each layer a little shifted
    ph=lambda th,k:1.9*np.sin(1.5*th+k)+.8*np.sin(4*th+2*k)+k*.9
    for q,(lay,n,y0,dp,off,w) in enumerate(((1.015,78,(.055,.150),1.,.024,(.0095,.0165)),(.96,72,(.045,.13),.85,.018,(.011,.019)),(.88,46,(.03,.09),.55,.011,(.014,.022)))):
        for th in A(n):
            y1=end+rng.uniform(0,.085)**1.0+(.045 if back(th)<1.35 else 0)+.02*q; P,l=way(th,rng.uniform(*y0)*(.55 if back(th)<1.5 else 1),y1,lay*rng.uniform(.985,1.02),off+rng.uniform(0,.006)); o=lock(P,l,th,rng,rng.uniform(*w),rng.uniform(.0022,.0036),rng.uniform(.0085,.0135),l/rng.normal(.160,.004),.12,rng.choice([0,0,0,.12,.30,.55]),dp); o['phase']=float(ph(th,q)+rng.normal(0,.24)); L.append(o)
    return describe(G,L,col,segs=(40,24),sides=(6,4),few=96,heavy=1.0,pad=.006,hold=[0,40,30,20,13,8,5.5])

def tib(e,body,rng,col,Xc):
    """a big head of ringlets, dark at the roots, gold in the lengths"""
    low=hairline(e,Xc); end=e.end; G=[];L=[]; face=1.10; back=lambda th:abs((th+np.pi)%(2*np.pi)-np.pi); A=lambda n,j=.45:face+(2*np.pi-2*face)*(np.arange(n)+.5+rng.uniform(-j,j,n))/n
    def way(th,y0,y1,lay,off,K=7):
        lo=low(th); y0=lo+y0; sd=(th+np.pi)%(2*np.pi)-np.pi; P,l=e.path(th,y0,y1,lay,body=body,off=off,K=30,turn=np.sign(sd)*.42*np.clip((1.75-abs(sd))/.55,0,1)); c0=np.array([0,0,e.zc])
        for i in range(len(P)):
            if P[i,1]<lo-.02: break
            u=under_(e,Xc,th,max(P[i,1],lo+.025),inn=0.); rc=np.hypot(u[0],u[2]-e.zc); d_=P[i]-c0; r=np.hypot(d_[0],d_[2]); k=np.clip((y0-P[i,1])/.05,0,1); k=k*k*(3-2*k); f=np.clip((P[i,1]-(lo-.02))/.03,0,1); r2=(rc-.002)*(1-k)+max(r,(rc+.004)*lay)*k; r2=r2*f+r*(1-f); P[i,0]=d_[0]*r2/max(1e-6,r); P[i,2]=e.zc+d_[2]*r2/max(1e-6,r)
        P=over(P)
        d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.linspace(0,d[-1],K); return np.stack([np.interp(u,d,P[:,i]) for i in range(3)],1),d[-1]
    for th in face+.05+(2*np.pi-2*face-.10)*np.arange(18)/17: G.append(way(th,.05,end+.03,.92,.016)[0])
    # curls sit in bunches: neighbours of a bunch share their gold and roughly their size
    for q,(lay,n,y0,dp,off) in enumerate(((1.03,30,(.03,.12),1.,.024),(.97,30,(.02,.10),.88,.018),(.88,24,(.0,.07),.55,.011),(1.04,13,(.09,.165),1.,.024))):
        for th0 in A(n):
            gold=rng.random()<(.36 if q in(0,3) else .22 if q==1 else .05); size=rng.uniform(.75,1.3); pitch=rng.uniform(.038,.070); m=int(rng.integers(1,4)) if q<3 else 1
            for z in range(m):
                th=th0+rng.normal(0,.055); y1=end+rng.uniform(0,.115)+(.035 if back(th)<1.35 else 0)+(rng.uniform(.09,.20) if q==3 else 0); P,l=way(th,rng.uniform(*y0)*(.5 if back(th)<1.6 else 1),y1,lay*rng.uniform(.95,1.045),off+rng.uniform(0,.010)); P=P+np.r_[0,np.linspace(.2,1,len(P)-1)][:,None]*rng.normal(0,.0065,3)
                L.append(lock(P,l,th,rng,rng.uniform(.0042,.0070)*size,rng.uniform(.0020,.0033)*size,rng.uniform(.0070,.0122)*size,l/(pitch*rng.uniform(.88,1.14)),1.,rng.uniform(.70,1.) if gold else rng.uniform(0,.10),dp))
    dark=[(.0105,.0072,.0060),(.024,.0125,.0085),(.036,.0170,.0095),(.40,.215,.072)]
    return describe(G,L,dark,segs=(74,42),sides=(5,4),hold=[0,48,28,19,14,11,9],heavy=.35,few=100,hang=.72)

def gpb(e,body,rng,col,ctx):
    """a big curly beard, and loose hair that comes out from under a cap"""
    import pickle; from cfg77 import O; from scipy.spatial import cKDTree
    gm,R_,gs,h=ctx['gm'],ctx['R'],ctx['gs'],ctx['h']; gv=ctx['gv']; b=[p for p in ctx['H']['parts'] if p['name']=='beard'][0]; X,F=gm(b['X']),b['F']; from bod77 import vnorm; _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); u=np.zeros(wi.max()+1,int); u[wi]=np.arange(len(X)); N=vnorm(X[u],wi[F])[wi]; D=(b['D'].reshape(len(X),5,3)*gs)@R_; y0,y1=np.percentile(X[:,1],78),X[:,1].min(); sway=np.clip((y0-X[:,1])/(y0-y1),0,1)**1.35*.40; t=cKDTree(X); mouth=gm(np.array([[0,(gv.by['front']-775)/1000.,.30]]))[0]; print('mouth',mouth.round(3),'beard',X.min(0).round(3),X.max(0).round(3))
    G=[];L=[];face=[];sw=[]
    # ---- beard: curls that grow out of the surface and fall
    A,B,C=X[F[:,0]],X[F[:,1]],X[F[:,2]]; ar=np.linalg.norm(np.cross(B-A,C-A),axis=1); n=N[F].mean(1); c=(A+B+C)/3; q=ar*np.clip(n@nrm_(np.array([0,.05,1.]))+.85,0,1); near=np.hypot((c[:,0]-mouth[0])/.034,(c[:,1]-mouth[1])/.013)<1; q*=~near; q*=(c[:,1]<mouth[1]+.024); q*=(n[:,1]<.55); q*=(c[:,2]>mouth[2]-.105); q*=np.where(c[:,1]>mouth[1]-.004,.75,1.); sk=[p for p in ctx['H']['parts'] if p['name']=='skin'][0]; SX=gm(sk['X']); SN=vnorm(SX,sk['F']); ts=cKDTree(SX); dd_,jj=ts.query(c,k=4); hs_=((c-SX[jj[:,0]])*SN[jj[:,0]]).sum(1); q*=(hs_>.0035)|(dd_[:,0]>.02); q*=~((c[:,1]>mouth[1]+.004)&(np.abs(c[:,0]-mouth[0])>.030))
    def grow(i,ln,lift,out,K=7,m=26):
        w=rng.dirichlet([1,1,1]); p=(X[F[i]]*w[:,None]).sum(0); a=nrm_((N[F[i]]*w[:,None]).sum(0)); a=nrm_(np.array([a[0],min(a[1],.15),a[2]])); p0=p-a*.0035; P=[p0]; side=1. if p[0]>0 else -1.; high=p[1]>mouth[1]-.006; d=nrm_(a*1.1+np.array([side*.55 if high else side*.10,-.55,0])+rng.normal(0,.14,3)); st=ln/(m-1)
        for z in range(m-1):
            f=z/(m-2); g=nrm_(d*(1-f)*1.2+np.array([side*(.55 if high else .06),-1.,.10])*(.25+f)); x=P[-1]+g*st; dd,j=t.query(x,k=5); ww=1/(dd+1e-3); ww/=ww.sum(); s_=X[j].T@ww; nn=nrm_(N[j].T@ww); hgt=(x-s_)@nn; want=out*np.sin(min(1,f*1.6)*np.pi/2)
            if dd[0]<.03: x=x+nn*np.clip(want-hgt,-.35*st,.8*st)
            x[1]=min(x[1],P[-1][1]-.12*st); P.append(x)
        P=np.array(P); l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; k=np.linspace(0,l[-1],K); return np.stack([np.interp(k,l,P[:,a_]) for a_ in range(3)],1),l[-1],a
    pick=lambda n_:rng.choice(len(F),n_,replace=False,p=q/q.sum())
    # guides: well spread
    cand=pick(700); cc=c[cand]; sel=[int(np.argmin(cc[:,1]))]; dm=np.linalg.norm(cc-cc[sel[0]],axis=1)
    while len(sel)<34: j=int(dm.argmax()); sel.append(j); dm=np.minimum(dm,np.linalg.norm(cc-cc[j],axis=1))
    for j in sel:
        P,_,_=grow(cand[j],.034 if cc[j][1]>mouth[1]-.01 else .052,.0,.006); G.append(P); i=t.query(P[0])[1]; face.append([round(float(v),4) for v in D[i].ravel()]); sw.append(round(float(sway[i]),3))
    nb=0
    for i in np.r_[pick(150)]:
        high=c[i][1]>mouth[1]-.006; low=np.clip((mouth[1]-c[i][1])/.06,0,1); ln=rng.uniform(.018,.028) if high else rng.uniform(.030,.050)+.016*low; P,l,a=grow(i,ln,0,rng.uniform(.0035,.0085)); th=np.arctan2(a[0],a[2]); size=rng.uniform(.75,1.25); o=lock(P,l,th,rng,rng.uniform(.0034,.0052)*size,rng.uniform(.0017,.0026)*size,rng.uniform(.0030,.0052)*size*(.75 if high else 1),l/rng.uniform(.015,.024),1.,rng.choice([.25,.3,.35,.45,.6,.85]),1.); o['out']=(float(a[0]),float(a[1])*.5+.1,float(a[2])); L.append(o); nb+=1
    # ---- hair: from under the rim of the cap to the collar
    I=pickle.load(open(O+h+'_cap.pkl','rb')); c0,up,fw,ax,R=I['c'],I['up'],I['fw'],I['ax'],I['R'][:,0]; rim=lambda th,k,z:gm((c0+(np.sin(th)*ax+np.cos(th)*fw)*np.interp(th%(2*np.pi),I['th'],R)*k+up*z)[None])[0]; tr,BX,BN=body; hg=[]
    def fall(th,k,ln,out,flip,K=7,m=26):
        p=rim(th,k,.018); s=1 if np.sin(th)>0 else -1; back=np.clip((np.abs((th+np.pi)%(2*np.pi)-np.pi)-1.6)/.8,0,1); P=[p]; o_=nrm_(np.array([np.sin(th),0,np.cos(th)])); st=ln/(m-1)
        for z in range(m-1):
            f=z/(m-2); g=nrm_(np.array([0,-1.,0])+o_*(.10+flip*np.clip((f-.62)/.38,0,1)**1.5*2.2)+rng.normal(0,.03,3)); x=P[-1]+g*st; dd,j=tr.query(x,k=6); ww=1/(dd+1e-3); ww/=ww.sum(); sx=BX[j].T@ww; nn=nrm_(BN[j].T@ww); hh=(x-sx)@nn; want=out*min(1,.25+f*1.6)
            if dd[0]<.05: x=x+nn*np.clip(want-hh,-.30*st,1.2*st)
            P.append(x)
        P=np.array(P); l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u_=np.linspace(0,l[-1],K); return np.stack([np.interp(u_,l,P[:,a_]) for a_ in range(3)],1),l[-1]
    ears=1.42
    for th in np.linspace(ears,2*np.pi-ears,16): G.append(fall(th,.86,.075,.012,.35)[0]); face.append(0); sw.append(0)
    ph=lambda th,k:2.1*np.sin(1.7*th+k)+.7*np.sin(5*th+2*k)+k
    for q_,(n_,k,l0,l1,out,dp) in enumerate(((52,.93,.090,.130,.018,1.),(46,.87,.084,.120,.013,.8),(26,.80,.074,.104,.008,.5))):
        for z in range(n_):
            th=ears+(2*np.pi-2*ears)*(z+.5+rng.uniform(-.45,.45))/n_; bk=abs((th+np.pi)%(2*np.pi)-np.pi); ln=rng.uniform(l0,l1)*(.82 if bk>2.5 else 1.); P,l=fall(th,k*rng.uniform(.985,1.01),ln,out*rng.uniform(.8,1.25),rng.uniform(.1,.9) if q_==0 else rng.uniform(0,.3)); curl=rng.random()<.72; o=lock(P,l,th,rng,rng.uniform(.0040,.0064),rng.uniform(.0019,.0030),rng.uniform(.0032,.0062),l/(rng.uniform(.030,.050) if curl else rng.uniform(.055,.070)),1. if curl else .12,rng.choice([.05,.1,.2,.3,.5]) if curl else 0.,dp)
            if not curl: o['phase']=float(ph(th,q_)+rng.normal(0,.35))
            L.append(o)
    # colours of the pictures: beard and hair share one brown
    col=[tuple(np.array(c_)*k) for c_,k in zip(((.0125,.0074,.0050),(.0205,.0122,.0080),(.0260,.0155,.0100),(.0950,.0580,.0365)),(1,1,1,1))]
    d=describe(G,L,col,segs=(40,24),sides=(5,4),hold=[0,60,44,34,26,20,16],heavy=.22,few=130,hang=.55,skull=((0,.060,-.005,.088),)); d['face']=face; d['sway']=sw; print('beard curls',nb,'hair locks',len(L)-nb); return d
def nrm_(a): return a/max(1e-9,float(np.linalg.norm(a)))
