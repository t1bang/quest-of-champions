# paint100.py : prints, stripes, checks, trims, ink. Everything drawn here from numbers, no one else's marks
import numpy as np, glob
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from crayon75 import lin,cv2,nrm
H=lambda h:lin(np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.)
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def font(n,s): return ImageFont.truetype(glob.glob(f'/usr/share/fonts/**/{n}*.ttf',recursive=True)[0],s)
def mix(d,k,col,ro=None,cls=None):
    """lays a colour over the cloth and keeps its folds"""
    k=np.clip(k,0,1); c=np.asarray(col,float); c=np.repeat(c[None],len(k),0) if c.ndim==1 else c; f=d['c'].mean(1,keepdims=True); m=max(1e-6,float(np.median(f))); sh=np.clip(f/m,.55,1.35); d['c']=d['c']*(1-k[:,None])+c*sh*k[:,None]
    if ro is not None: d['ro']=d['ro']*(1-k)+ro*k
    if cls is not None: d['cls']=np.where(k>.5,cls,d['cls'])
def stamp(d,im,cx,cy,w,side=1,ro=None,limit=.12):
    """a picture on the chest (side 1) or the back (-1). im: RGBA"""
    a=np.asarray(im).astype(np.float32)/255.; h,l=a.shape[:2]; X=d['X']; u=((X[:,0]*side-cx)/w+.5)*l; v=(.5-(X[:,1]-cy)/(w*h/l))*h; ok=(u>0)&(u<l-1)&(v>0)&(v<h-1)&(d['N'][:,2]*side>limit); i=np.where(ok)[0]
    if not len(i): return
    f=max(1.,l/(w*900)); A=cv2.GaussianBlur(a,(0,0),f*.45) if f>1.2 else a; n=len(i); m=int(np.ceil(n/8192)); q=np.zeros((m*8192,2),np.float32); q[:n]=np.stack([u[i],v[i]],1); r=cv2.remap(A,q[:,0].reshape(m,-1),q[:,1].reshape(m,-1),cv2.INTER_LINEAR).reshape(-1,a.shape[2])[:n]; al=r[:,3]*S(limit,limit+.15,d['N'][i,2]*side); k=np.zeros(len(X)); k[i]=al; c=np.zeros((len(X),3)); c[i]=lin(np.clip(r[:,:3],0,1)); mix(d,k,c,ro)
def canvas(w=1024,h=1024): im=Image.new('RGBA',(w,h),(0,0,0,0)); return im,ImageDraw.Draw(im)
def words(t,f,size,fill,edge=None,ew=0,w=1024,h=512,skew=0.):
    im,d=canvas(w,h); b=d.textbbox((0,0),t,font=font(f,size),stroke_width=ew); d.text(((w-b[2]-b[0])/2,(h-b[3]-b[1])/2),t,font=font(f,size),fill=fill,stroke_width=ew,stroke_fill=edge); return im.transform(im.size,Image.AFFINE,(1,skew,-skew*h/2,0,1,0),Image.BICUBIC) if skew else im
def star(edge='#d8247f',low='#1d3e9c',col='#f4f6ff'):
    """a star with a coloured outline and a hard shadow"""
    im,d=canvas(); q=lambda c,r,k=.42,t=-.10:[(c[0]+(r if i%2==0 else r*k)*np.sin(i*np.pi/5+t),c[1]-(r if i%2==0 else r*k)*np.cos(i*np.pi/5+t)) for i in range(10)]
    d.polygon(q((560,580),430),fill=low); d.polygon(q((490,500),455,.46),fill=edge); d.polygon(q((490,500),330,.41),fill=col); return im
def sunset():
    im,d=canvas(1024,1024); top,bot=np.array([255,214,64]),np.array([255,40,120])
    for y in range(120,760):
        t=(y-120)/640; 
        if y>430 and ((y-430)//(46-int(t*8)))%2==1 and (y-430)%46>22: continue
        r=max(0,330**2-(y-440)**2)**.5
        if r>0: d.line([(512-r,y),(512+r,y)],fill=tuple((top*(1-t)+bot*t).astype(int))+(255,))
    d.rectangle([120,742,904,760],fill='#ff3c86'); rng=np.random.default_rng(3); x=150
    while x<880: w=int(rng.integers(36,80)); h=int(rng.integers(60,210)); d.rectangle([x,752-h,x+w,752],fill='#1b1140'); x+=w+6
    for bx,s in((190,-1),(840,1)):
        for k in range(40): y=750-k*13; x=bx+s*-(k*k)*.045; d.ellipse([x-9+k*.08,y-9,x+9-k*.08,y+9],fill='#12092e')
        tx,ty=bx-s*40*40*.045,750-39*13
        for a in np.linspace(-.3,np.pi+.3,8): d.line([(tx,ty),(tx+80*np.cos(a),ty-52*np.sin(a)+8),(tx+140*np.cos(a),ty-30*np.sin(a)+60)],fill='#12092e',width=15,joint='curve')
    return im
def bars(cols=9):
    im,d=canvas(1024,700); rng=np.random.default_rng(8); hs=[7,10,6,12,9,13,8,11,6,9][:cols]
    for i,h in enumerate(hs):
        x=60+i*(904//cols)
        for k in range(h): y=640-k*46; f='#33e06a' if k<5 else '#ffd83a' if k<9 else '#ff3b3b'; d.rounded_rectangle([x,y-34,x+904//cols-16,y],6,fill=f)
    return im
def scratch(col='#e8e8ea',red='#d31f28'):
    im,d=canvas(1024,1024); rng=np.random.default_rng(5)
    for cx,cy,s in((300,300,1),(740,250,-1)):
        for k in range(5):
            x0,y0=cx-190+k*18,cy+k*26-40; pts=[(x0+i*42,y0+s*-i*12+rng.normal(0,9)) for i in range(9)]; 
            for i in range(8): d.line([pts[i],pts[i+1]],fill=col,width=max(2,int(13*np.sin((i+.7)/8.6*np.pi))))
    for c in((330,640),(440,700),(360,760),(470,610)):
        for _ in range(14): a,r=rng.uniform(0,6.28),rng.uniform(0,58); q=rng.uniform(12,44); d.ellipse([c[0]+r*np.cos(a)-q,c[1]+r*np.sin(a)-q,c[0]+r*np.cos(a)+q,c[1]+r*np.sin(a)+q],fill=red)
    return im
def car():
    im,d=canvas(1024,640); d.rounded_rectangle([30,30,994,610],18,fill='#8fd0ee'); d.rectangle([30,420,994,592],fill='#d9a441')
    for x,y,r in((210,140,52),(270,120,64),(340,145,50),(720,110,48),(780,95,60),(840,118,44)): d.ellipse([x-r,y-r*.6,x+r,y+r*.6],fill='#f4fbff')
    d.polygon([(150,420),(200,400),(360,390),(440,318),(650,318),(730,390),(880,404),(905,440),(900,500),(130,500),(128,450)],fill='#1d4fae'); d.polygon([(390,388),(455,332),(540,332),(540,388)],fill='#cfe9f5'); d.polygon([(556,332),(640,332),(700,388),(556,388)],fill='#cfe9f5'); d.rectangle([128,452,902,464],fill='#f3f3f3')
    for x in(270,770): d.ellipse([x-62,438,x+62,562],fill='#121214'); d.ellipse([x-34,466,x+34,534],fill='#d8d8de'); d.ellipse([x-12,488,x+12,512],fill='#777')
    return im
def sidestripe(d,g,col,n=1,w=.011,gap=.020,ymin=.10,legs=True,ro=None):
    """stripes down the outside of the trousers or along the sleeves"""
    X,N=d['X'],d['N']
    for l,s in(('l',1),('r',-1)):
        A,B,C=(g.J['thigh_'+l],g.J['calf_'+l],g.J['foot_'+l]) if legs else (g.J['upperarm_'+l],g.J['lowerarm_'+l],g.J['hand_'+l]); k0=(X[:,0]*s>0)
        for P,Q in((A,B),(B,C)):
            dr=nrm(Q-P); t=((X-P)@dr)/np.linalg.norm(Q-P); ou=nrm(np.array([s*1.,0,-.05])-dr*(np.array([s*1.,0,-.05])@dr)) if legs else nrm(np.cross(dr,np.array([0,0,1.]))*(1 if s<0 else -1)*-1+np.array([s*.9,.7,0])); ou=nrm(ou-dr*(ou@dr)); b=np.cross(dr,ou); v=X-P; x=v@b; out=v@ou; lo,hi=(-.35,1.0) if P is A else (1e-6,1.25); m=k0&(t>lo)&(t<=hi)&(out>0)&(N@ou>.35)
            for j in range(n): c=(j-(n-1)/2)*gap; mix(d,m*(1-S(w/2-.0008,w/2+.0008,np.abs(x-c))),col,ro)
def arm_t(g,X):
    """place along the nearer arm: 0 shoulder, 1 elbow, 2 wrist; distance from the bone; angle"""
    o=np.full(len(X),-1.); r=np.full(len(X),9.); an=np.zeros(len(X))
    for l in'lr':
        A,B,C=g.J['upperarm_'+l],g.J['lowerarm_'+l],g.J['hand_'+l]
        for k,(P,Q) in enumerate(((A,B),(B,C))): d=nrm(Q-P); L=np.linalg.norm(Q-P); v=X-P; t=(v@d)/L; u=nrm(np.cross(d,[0,0,1.])); w=np.cross(d,u); x,y=v@u,v@w; q=np.hypot(x,y); m=(t>(-.25 if k==0 else 0))&(t<(1 if k==0 else 1.3))&(q<r)&(q<.14); o[m]=(t+k)[m]; r[m]=q[m]; an[m]=np.arctan2(y,x)[m]*(1 if l=='l' else -1)
    return o,r,an
def ink(d,g,lo=.15,hi=1.93,col=(.010,.013,.020),amt=.80,seed=0.,dense=.10):
    """sleeves of tattoos: turning bands of curls and blades"""
    t,r,a=arm_t(g,d['X']); m=(t>lo)&(t<hi)&(r<.10); x,y=a*1.,t*3.4+seed; u=x+.55*np.sin(2.1*y+.8*np.sin(3*x)); v=y+.45*np.sin(2*x+1.3*y); f=np.sin(3*u+2.2*np.sin(2.6*v+seed))*np.cos(3.1*v+1.7*np.cos(2*u)); q=np.sin(9*u-4*v)*np.cos(7*v+3*u); k=np.maximum(S(dense,dense+.10,f)*(1-.75*S(.25,.55,q)),S(.03,.0,np.abs(f+.22))*.8); k=k*S(lo,lo+.12,t)*(1-S(hi-.1,hi,t)); d['c']=d['c']*(1-(k*m*amt)[:,None])+np.array(col)*(k*m*amt)[:,None]
def legwear(d,g,col,top,bot=.11,ro=.75):
    """tights or socks painted on the legs"""
    y=d['X'][:,1]; m=(y<top)&(y>bot)&(np.abs(d['X'][:,0])<.34); m&=~((arm_t(g,d['X'])[0]>.2)); k=m*1.; f=d['ao'].clip(.4,1); d['c']=np.where(m[:,None],np.asarray(col)*f[:,None],d['c']); d['cls']=np.where(m,.09,d['cls']); d['ro']=np.where(m,ro,d['ro'])
def plaid(d,a,b,c,s=.052):
    X=d['X']; x,y=X[:,0]+X[:,2]*.25,X[:,1]; f=lambda v,w:(np.abs(((v/s)%1)-.5)<w); mix(d,np.ones(len(X)),a); mix(d,f(x,.24)*.55+f(y,.24)*.55,b); mix(d,(np.abs(((x/s+.5)%1)-.5)<.05)|(np.abs(((y/s+.5)%1)-.5)<.05),c)
def flowers(d,leaf,pet,mid,step=.085,seed=2):
    from scipy.spatial import cKDTree
    X=d['X']; R=np.random.default_rng(seed); lo,hi=X.min(0)-.05,X.max(0)+.05; n=np.ceil((hi-lo)/step).astype(int)+1; g=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).reshape(-1,3)*step+lo; g+=R.uniform(-.34,.34,g.shape)*step; dd,i=cKDTree(g).query(X); N=d['N']; u=nrm(np.cross(N,[0,1.,.01])); v=np.cross(N,u); q=X-g[i]; x,y=(q*u).sum(1),(q*v).sum(1); r=np.hypot(x,y); ph=R.uniform(0,6.28,len(g))[i]; a=np.arctan2(y,x)+ph; rad=step*.40*(.62+.38*np.abs(np.cos(2.5*a))); big=R.random(len(g))[i]>.28; lf=step*.47*np.abs(np.cos(1.5*a+1))**2; mix(d,(~big)*(1-S(lf-.002,lf+.001,r)),leaf); mix(d,big*(1-S(rad-.002,rad+.001,r)),pet); mix(d,big*(1-S(.008,.0105,r)),mid)
def scrolls(d,k,col=(.95,.58,.14)):
    """gold leaf scrollwork where k is 1"""
    X=d['X']; x,y=(np.abs(X[:,0])+X[:,2]*.3)*42,X[:,1]*42; u=x+1.1*np.sin(y*.9+np.sin(x*1.3)); v=y+1.1*np.cos(x*.9+np.cos(y*1.2)); f=np.sin(u*1.7)*np.cos(v*1.7)+.5*np.sin(u*3.1+v*2.3); g_=S(.05,.25,f)*(1-.5*S(.75,1.1,f)); q=k*g_; d['c']=d['c']*(1-q[:,None])+np.array(col)*q[:,None]; d['me']=np.where(q>.5,1.,d['me']); d['ro']=d['ro']*(1-q)+.34*q
def camo(d,cols,s=.055,seed=1):
    X=d['X']/s; R=np.random.default_rng(seed)
    def f(k): a,b,c=R.uniform(.7,1.4,3),R.uniform(0,6.28,3),R.uniform(.5,1.3,3); return np.sin(X[:,0]*a[0]+b[0]+1.3*np.sin(X[:,1]*c[0]))+np.sin(X[:,1]*a[1]+b[1]+1.3*np.sin(X[:,2]*c[1]))+np.sin(X[:,2]*a[2]+b[2]+1.3*np.sin(X[:,0]*c[2]))
    mix(d,np.ones(len(X)),cols[0]); [mix(d,S(t,t+.12,f(i)),c) for i,(c,t) in enumerate(zip(cols[1:],(.35,.75,1.1)))]
def zipper(d,g,col=(.62,.62,.65),w=.0045,x0=0.,top=9.,bot=-9.,me=1.,line=True):
    X,N=d['X'],d['N']; m=(N[:,2]>.1)&(X[:,1]<top)&(X[:,1]>bot); k=m*(1-S(w-.0006,w+.0006,np.abs(X[:,0]-x0))); t=(np.sin(X[:,1]*1450)>0)*.45+.55; 
    if line: mix(d,m*(1-S(w*2.3,w*2.6,np.abs(X[:,0]-x0))),(.006,.006,.007))
    d['c']=d['c']*(1-k[:,None])+np.array(col)*t[:,None]*k[:,None]; d['me']=np.where(k>.5,me,d['me']); d['ro']=np.where(k>.5,.34,d['ro'])
def belt(d,g,col=(.010,.008,.007),y=None,w=.019,ro=.5):
    X=d['X']; m=1-S(w-.001,w+.001,np.abs(X[:,1]-y)); d['c']=d['c']*(1-m[:,None])+np.array(col)*m[:,None]; d['ro']=d['ro']*(1-m)+ro*m; d['cls']=np.where(m>.5,0.,d['cls'])
def rips(d,g,at=((.10,.76,.032),(-.13,.66,.03),(.14,.50,.026)),thread=(.62,.64,.66),skin=None):
    X,N=d['X'],d['N']
    for x,y,r in at:
        u,v=(X[:,0]-x)/r,(X[:,1]-y)/(r*.52); q=np.hypot(u,v)+.16*np.sin(u*9+y*50)+.1*np.sin(v*17); m=(N[:,2]>.15)*(1-S(.82,1.,q)); s=S(-.2,.5,np.sin(X[:,1]*1500+np.sin(X[:,0]*300)*1.5)); c=np.asarray(thread)*s[:,None]+(np.asarray(skin) if skin is not None else np.array([.02,.03,.05]))*(1-s[:,None]); d['c']=d['c']*(1-m[:,None])+c*m[:,None]; e=(N[:,2]>.15)*S(.72,.9,q)*(1-S(1.0,1.18,q)); d['c']=d['c']*(1-.6*e[:,None])+np.array([.55,.58,.62])*.6*e[:,None]
