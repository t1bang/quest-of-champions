# worn77.py : what each of the four wears on hands, wrists, arms and neck
import sys; sys.path[:0]=['/home/claude/n3/m4']
from ext77 import *
from gear77 import lathe,merge,tube3
def armpoints(B,hands,s):
    X,F,W=B.full[:3]; x3=hands[s][3]; sg=1 if s=='L' else -1; arm=W[:,[SI[a+s] for a in('Arm0','Arm1','Fore0','Fore1','Hand')]].sum(1)>.5; return np.vstack([X[arm],x3])
def strap(name,B,hands,s,t0,t1,prof,fn,limb='fore',rigid=.6,n=72,dens=1.,pct=96,ell=.55,ownlimb=False):
    r=B.r; A=r['A']; p,q=(A['Wrist'+s],A['Elbow'+s]) if limb=='fore' else (A['Elbow'+s],A['Shoulder'+s]); ax=nrm(p-q); V,K,U,I_=bandround(armpoints(B,hands,s),p,ax,t0,t1,prof,n=n,pct=pct,ell=ell); X,F,W=B.full[:3]; w=carry(X,F,W,V)
    if ownlimb: k_=np.zeros(w.shape[1]); k_[[SI[a+s] for a in(('Arm0','Arm1') if limb=='up' else ('Fore0','Fore1'))]]=1; w=w*k_; w/=np.maximum(1e-6,w.sum(1,keepdims=True)); w=np.where(w.sum(1,keepdims=True)<.5,w[w.sum(1)>.5].mean(0),w)
    w=four4((1-rigid)*w+rigid*w.mean(0)); P=piece(name+s,V,K,w,fn,U,dens); P['N']=seam(P['N'],U,n+1); P['hi']=(V,K,P['N'],w); return P,ax,I_
def leatherstrap(col,ro=.42): 
    f=leather(col,ro,1.,.10)
    def g(P,N,U): c,n2,r,m,s=f(P,N,U); e=np.exp(-((np.minimum(U[:,1],1-U[:,1])-.10)/.012)**2)*np.clip(np.sin(U[:,0]*U[:,2].max()*2*np.pi/.0026)*3+1.2,0,1); return c*(1-.45*e)[:,None],n2,np.clip(r+.2*e,0,1),m,s
    return g
# ---- Kirsten: open-finger fight gloves with a wide wrist strap
def kir(k,B,hands,tone):
    blue=lin(np.array([34,62,176.])/255.); out=[];bare={}
    for s in'LR':
        x1,g1,w1,x3,g3,w3=hands[s]; G,f,FM=glove(k,B.r,s,(x3,g3,w3),blue,cut=.66); out.append(G); bare[s]=lambda x,w,s=s:glovefield(B.r,s,x,w,.66)
        L_=leather(blue*np.array([.80,.85,.92]),.34,1.,.08); a,wr,mid,lat,up=handframe(B.r,s)
        def fn(P,N,U,L_=L_,up=up,wr=wr):
            c,n2,r,m,sk=L_(P,N,U); e=np.exp(-((np.minimum(U[:,1],1-U[:,1])-.13)/.012)**2)*np.clip(np.sin(U[:,0]*U[:,2].max()*2*np.pi/.0024)*3+1.2,0,1); q=P-wr; th=np.arctan2(q@nrm(np.cross(up,mid)),q@up); tab=np.exp(-((np.abs(th-.55)-.0)/.020)**2); c=c*(1-.5*e-.55*tab)[:,None]; return c,nrm(n2+nrm(np.cross(mid,N))*(np.sign(th-.55)*tab*.5)[:,None]),np.clip(r+.2*e,0,1),m,sk
        P,ax,_=strap('strap',B,hands,s,-.041,.0045,soft(.0040,.10),fn,dens=1.1,pct=98,ownlimb=True); out.append(P)
    return dict(parts=out,bare=bare)
# ---- Ti: leather wristbands, a silver chain with a cross
def tib(k,B,hands,tone):
    out=[]
    for s in'LR': P,ax,_=strap('band',B,hands,s,-.021,-.0045,flatband(.0021,.10),leatherstrap((.013,.012,.012),.40),dens=1.2); out.append(P)
    X,F,W=B.full[:3]; N=vnorm(X,F); y=B.r['raw']['neck'][1]; ax_=B.r['A']['ShoulderL'][1]; V,K,p,n=hangchain(X,F,W,N,.052,y-.004,y+.010,y-.062); w=carry(X,F,W,V); w[:,ARM]*=.05; w=four4(w)
    def links(P,Nn,U):      # link by link: dark gaps along the length
        q=np.arctan2(P[:,0],P[:,2])*40+P[:,1]*520; g=np.clip(np.abs(np.sin(q*1.35))*1.6-.25,.12,1); return np.array([.80,.80,.79])*g[:,None],Nn,.18+.2*(1-g),np.ones(len(P)),np.zeros(len(P))
    out.append(piece('chain',V,K,w,links,dens=.9)); x,f=cross(p+n*.0012,n,h=.036,w=.023,t=.0026,b=.0046); w=np.tile(four4((carry(X,F,W,p[None])*np.where(np.isin(np.arange(len(SLOTS)),ARM),.05,1.)[None]))[0],(len(x),1)); out.append(piece('cross',x,f,w,solid((.80,.80,.79),.16,1.,.02),dens=1.6)); return dict(parts=out,bare={})
# ---- Soulja GP: sweatbands on both wrists, an elastic band round the right upper arm
def gpb(k,B,hands,tone):
    out=[]
    for s in'LR': P,ax,_=strap('sweat',B,hands,s,-.050,-.0035,soft(.0046,.16),terry((.012,.012,.013)),dens=1.,pct=97,ownlimb=True); out.append(P)
    P,ax,_=strap('armband',B,hands,'R',-.082,-.058,flatband(.0020,.08),terry((.011,.011,.012),.86,.0024),limb='up',rigid=.80,dens=1.,pct=97,ownlimb=True); out.append(P); return dict(parts=out,bare={})
# ---- JB3: a sports watch and an orange band on the left, a black band on the right
def jbb(k,B,hands,tone):
    out=[]; P,ax,I_=strap('watchband',B,hands,'L',-.0235,-.0120,flatband(.0019,.10),terry((.012,.012,.013),.62,.0030),dens=1.1); out.append(P); P2,_,_=strap('orange',B,hands,'L',-.0345,-.0265,soft(.0017,.2),solid((.62,.145,.012),.48),dens=1.1); out.append(P2); P3,_,_=strap('band',B,hands,'R',-.0215,-.0110,flatband(.0018,.12),leatherstrap((.012,.012,.012),.46),dens=1.1); out.append(P3)
    a,wr,mid,lat,up=handframe(B.r,'L'); up=nrm(up-(up@ax)*ax); X=armpoints(B,hands,'L'); c=wr+ax*(-.01775); q=X-c; m=(np.abs(q@ax)<.008); top=(q[m]@up).max(); c=c+up*(top+.0006); side=np.cross(ax,up); R_=.0118; V,K=lathe(c,up,ax,[(-.0040,.90),(-.0010,1.0),(.0040,1.0),(.0050,.965),(.0053,.90),(.0050,.865)],R_,R_,40,2.); w=np.tile(P['W'].mean(0),(len(V),1)); w=four4(w); out.append(piece('case',V,K,w,solid((.016,.016,.017),.36),dens=1.1)); V,K=lathe(c,up,ax,[(.0050,.87),(.0049,.50),(.0049,.002)],R_,R_,40,2.); 
    def dial(P,N,U):
        q=P-c; x,y=q@side,q@ax; d=np.hypot(x,y)/R_; t=np.arctan2(x,y); tick=np.clip((np.cos(t*12)-.93)/.05,0,1)*np.clip((d-.60)/.04,0,1)*np.clip((.78-d)/.03,0,1); hand=lambda a,L:np.exp(-((x*np.cos(a)-y*np.sin(a))/(.00042))**2)*np.clip((L-d)/.03,0,1)*((x*np.sin(a)+y*np.cos(a))>-.0008); h=np.maximum(hand(-.95,.45),hand(1.05,.66)); sub=np.exp(-((np.hypot(x-.0035,y+.0032)-.0021)/.00028)**2); g=np.clip(np.maximum(np.maximum(tick,h),.6*sub),0,1)[:,None]; return np.array([.006,.0065,.008])*(1-g)+np.array([.62,.66,.60])*g,N,np.full(len(P),.10),np.zeros(len(P)),np.zeros(len(P))
    out.append(piece('dial',V,K,np.tile(w[:1],(len(V),1)),dial,dens=2.2)); V,K=lathe(c+side*0+ax*(-.0),up,ax,[(.0053,.90),(.0060,.93),(.0061,.985),(.0052,1.02)],R_,R_,40,2.); out.append(piece('bezel',V,K,np.tile(w[:1],(len(V),1)),solid((.024,.024,.025),.30,0.),dens=1.1)); return dict(parts=out,bare={})
