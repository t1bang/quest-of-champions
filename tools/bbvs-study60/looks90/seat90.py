# seat90.py : the seat between the legs. no picture shows it, so it came out torn. a clean piece of the same cloth is laid in, made with the legs apart, exactly as the hollow under the arm is
import pit92
from pit92 import *
def straddled(r,ab=34.,fwd=0.):
    """dual quaternions of a body standing with both legs to the side"""
    h=dict(bind={n:[list(np.asarray(p,float)),list(np.asarray(R,float).ravel())] for n,(p,R) in r['bind'].items()}); P,Q=bones(h); sp,sq=P.copy(),Q.copy()
    for s,sg in(('L',1.),('R',-1.)):
        i0=IX['Leg0'+s]; q=qmul(axq([1,0,0],-fwd),axq([0,0,1],sg*ab))
        for n in('Leg0','Leg1','Shin','Ankle','Toe'): i=IX[n+s]; sp[i]=P[i0]+qrot(q,P[i]-P[i0]); sq[i]=qmul(q,Q[i])
    return todq(sp,sq,P,Q),(P,Q,sp,sq)
class Legs(Tmpl):
    def __init__(s,r): s.r=r; s.X,s.F,s.W=r['X0'],r['F0'],r['W0']; s.G=r['togame'](s.X,s.W); s.dq,s.fr=straddled(r); s.Y,s.b=go(s.G,s.W,s.dq); s.N=vn_(s.Y,s.F); s.tree=cKDTree(s.Y); s.NX=vn_(s.X,s.F); s.A={}; s.Z={}
class Seat(Zone):
    def __init__(z,t,reach=.34):
        z.t=t; z.s='C'; z.sg=1.; wl=t.W[:,[IX['Leg0L'],IX['Leg1L']]].sum(1); wr=t.W[:,[IX['Leg0R'],IX['Leg1R']]].sum(1); low=np.flatnonzero((np.abs(t.X[:,0])<.0012)&(np.abs(wl-wr)<.03)&(t.W[:,[IX['Pelvis'],IX['Lumbar']]].sum(1)>.6)); c=low[t.G[low,1].argmin()]; z.c=t.Y[c]; z.cX=t.X[c]; z.ax=np.array([0,-1.,0]); z.sh=z.c; z.L=9.; g=graph(t.Y,t.F); d=dijkstra(g,indices=c,limit=reach*1.5); k=(d<reach)&(t.Y[:,1]<z.c[1]+.30); F,u=sub(t.F,k); l=atlas90.comps(F,len(u)); F,u2=sub(F,l==l[np.flatnonzero(u==c)[0]]); u=u[u2]; z.u=u
        A0=[t.Y[u],t.X[u],t.W[u],np.ones((len(u),1)),d[u][:,None]]; z.F1,A1=smoothsub(F,len(u),A0); z.n1=len(A1[0]); z.F,A2=smoothsub(z.F1,z.n1,A1); o=A2[3]; z.Y,z.X,z.W=A2[0]/o,A2[1]/o,A2[2]/o; z.dg=(A2[4]/o)[:,0]; z.n=len(z.Y); z.N=vn_(z.Y,z.F); z.NX=vn_(z.X,z.F); e=np.unique(np.sort(edges(z.F),1),axis=0); z.E=e; z.A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(z.n,z.n)).tocsr(); z.ar=np.zeros(z.n); z.tree=cKDTree(z.Y); z.dc=np.linalg.norm(z.Y-z.c,axis=1)
        q=np.sort(edges(z.F),1); uq,ct=np.unique(q,axis=0,return_counts=True); z.rimv=np.zeros(z.n,bool); z.rimv[uq[ct==1].ravel()]=True; z.db,_=cKDTree(z.Y[z.rimv]).query(z.Y); z.area=np.zeros(z.n); ta=area3(z.Y,z.F); [np.add.at(z.area,z.F[:,i],ta/3) for i in range(3)]
        rest=np.ones(len(t.X),bool); rest[u]=False; ri=np.flatnonzero(rest); z.cX_=np.vstack([z.X,t.X[ri]]); z.cN_=np.vstack([z.NX,t.NX[ri]]); z.cY_=np.vstack([z.Y,t.Y[ri]]); z.cW_=np.vstack([z.W,t.W[ri]]); z.full=cKDTree(z.cX_); z.ti=np.arange(len(z.cX_)); z.tors=z.full; z.cA_=np.zeros(len(z.cX_))
        w=np.flatnonzero(d<.16); z.a=dict(u=w,U=np.stack([t.Y[w,0]-z.c[0],t.Y[w,2]-z.c[2]],1),c=c)
    def mine(z,X): return np.ones(len(X),bool)
def area_of(z,front=.052,back=.060,leg=.135,dg=.24):
    """what is replaced: a saddle, longer down the legs than up the front and the back"""
    v=z.Y-z.c; side=np.abs(v[:,0]); f=v[:,2]; up=v[:,1]; a=np.sqrt((side/leg)**2+(np.where(f>0,f/front,f/back)*.8)**2+np.clip(up/.10,0,9)**2); return (z.dg<dg)&(a<1.)
def denim(P,tex,part='pants'):
    p=P[[q['name'] for q in P].index(part)]; T=tex['base'].shape[0]; yy,xx,t,bw=texels(p['uv'],p['F'],T); c=tex['base'][yy,xx][::37].astype(np.float64); l=c@np.array([.3,.55,.15]); a,b=np.percentile(l,[58,88]); mid=np.median(c[(l>a)&(l<b)],0)
    def f(U,col): 
        tw=np.sin((U[:,0]*.8+U[:,1]*.6)*2*np.pi/.0023)*.035+.07*fnoise(U,.0016,31)+.05*fnoise(U,.010,32)+.06*fnoise(U,.045,33); return (np.minimum(col,mid[None]*.9)*.72+mid[None]*.28)*(1+tw)[:,None]
    return f
WHO={'souljagp':dict()}
def seat(name,P,tex,r,log=True):
    if name not in WHO: return P,tex
    P=[dict(p) for p in P]; n=[p['name'] for p in P]; i=n.index('pants'); p=P[i]; o_=WHO[name]; t=Legs(r); z=Seat(t,o_.get('reach',.34)); t.Z['C']=z; o=np.r_[0,np.cumsum([len(q['X']) for q in P])]; X=np.vstack([q['X'] for q in P]); F=np.vstack([q['F']+k for q,k in zip(P,o)]); vis=visible(X,F,p['X']+vn_(p['X'],p['F'])*.004,vn_(p['X'],p['F'])); fo=area_of(z,leg=o_.get('leg',.135),dg=o_.get('dg',.24)); z.only=z.near(fo)<.030; q,new=pit(p,'C',t,r,tex,vis,kind='cloth',exemplar=denim(P,tex),allXF=(X,F),force=fo,fold=.7,rim=.085); P[i]=q
    if new is not None: m=new['own']['mat']; m[:,:,0]*=.72; new['name']='seat'; P.append(new)
    return P,tex
if __name__=='__main__':
    import pre_io,pits as PV,gc
    from try90 import setsof
    from pits import posedq
    rows=[]
    for n in sys.argv[1:]:
        k,d,r=body(n); P=pre_io.load_(n); tex={q:np.asarray(v,np.float32) if q!='have' else v for q,v in d['tex'].items()}; hd,st=load('/home/claude/w88',n); PV.HD[n]=(hd,st); h=dict(bind=hd['bind'],fist=None); WHO.setdefault(n,{}); P2,_=seat(n,P,tex,r)
        import inner90; P3,_=inner90.inner(n,P2,tex,r)
        for Q in(P,P3):
            o=setsof([q for q in Q if q['name'] in('pants','top','seat','skin','inner','inner2')],tex); row=[]
            for lb,y,u in(('body 0',0,-.05),('body 0',0,-.5),('guard 14',20,-.2),('signature 24',0,-.2),('body 0',180,-.2)):
                dq,p=posedq(n,lb,h); M=np.array(p['m'],float).reshape(4,4).T; B,Qb=bones(h); sp_,sq=world(dq,B,Qb); R=M[:3,:3]/np.linalg.norm(M[:3,0]); c=M[:3,:3]@sp_[IX['Pelvis']]+M[:3,3]; up=R@qrot(sq[IX['Pelvis']],np.array([0,1.,0])); f_=R@qrot(sq[IX['Pelvis']],np.array([0,0,1.])); s_=np.cross(up,f_); c=c-up*.10; a=np.radians(y); dd=nz(f_*np.cos(a)+s_*np.sin(a)+up*u); row.append(look(o,dq,p['m'],c+dd*.95,c,32,420,420))
            rows.append(np.hstack(row)); [q.clear() for q in o]; gc.collect()
    cv2.imwrite('/tmp/m90/f.jpg',np.vstack(rows),[cv2.IMWRITE_JPEG_QUALITY,88])
