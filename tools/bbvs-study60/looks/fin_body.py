# fin_body.py : the clothed body and the hands, finished for the game
import sys; sys.path.insert(0,'/home/claude/n1/py')
from fin_head import *
from bake75 import align,KEY as K8
import rig75,json,pickle
from extra75 import *
HAND=[SI[n] for n in SLOTS if n.startswith('Hand') or any(n.startswith(f) for f in FING)]
SKIN={'toneb':None,'dachaman':None,'tonyt':None,'oxb':None}
def nohair(c):
    """a thin line between two other materials is only a blend of their key colours: give it to the nearest real one"""
    c=c.copy(); thin=np.zeros(c.shape,bool); near={q:cv2.dilate((c==q).astype(np.uint8),np.ones((7,7),np.uint8))>0 for q in range(8)}
    for q in range(8):
        m=(c==q).astype(np.uint8)
        if not m.any(): continue
        op=cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))),np.ones((3,3),np.uint8))>0; oth=sum(near[j].astype(int) for j in range(8) if j!=q); thin|=(m>0)&~op&(oth>=2)
    good=(c>=0)&~thin; _,l=cv2.distanceTransformWithLabels((~good).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l.max()+1,int); lut[l[good]]=c[good]; return np.where(thin,lut[l],c)
def bviews(k,kn):
    AX['front']=np.array([1.,0,0]); DIR['front']=np.array([0,0,1.]); V=Views(k,kn); V.cl={}; V.alb={}
    for v in VIEW:
        ref=V.im[v]; a,_=align(ref,cv2.imread(f'{R}ref/{k}A_{v}.png',-1)); V.alb[v]=lin(a[...,2::-1]/255.).astype(np.float32); d,_=align(ref,cv2.imread(f'{R}ref/{k}I_{v}.png',-1)); q=d[...,2::-1].astype(np.float32); c=np.stack([((q-x)**2).sum(2) for x in K8],2).argmin(2); c[d[...,3]<128]=-1; V.cl[v]=nohair(cv2.medianBlur((c+1).astype(np.uint8),3).astype(int)-1); V.by[v]=V.by[v]
    return V
def bare(k,Vw):
    """the pictures without arms, set onto the others by legs and head"""
    o={}; S=Vw.S; r=np.arange(S)[:,None]; keep=(r>S*.56)|(r<S*.10)
    for v in VIEW:
        b=cv2.imread(f'{R}ref/{k}B_{v}.png',-1); 
        if b.shape[0]!=S: b=cv2.copyMakeBorder(b,0,max(0,S-b.shape[0]),0,max(0,S-b.shape[1]),cv2.BORDER_CONSTANT)[:S,:S]
        A=(Vw.im[v][...,3]>128)&keep; best=(-1,0,0)
        for dy in range(-7,8):
            for dx in range(-7,8): B=(np.roll(np.roll(b[...,3],dy,0),dx,1)>128)&keep; best=max(best,((A&B).sum()/(A|B).sum(),dx,dy))
        b=np.roll(np.roll(b,best[2],0),best[1],1); o[v]=(lin(b[...,2::-1]/255.).astype(np.float32),cv2.erode((b[...,3]>200).astype(np.uint8),np.ones((5,5),np.uint8))>0)
    return o
class Bare:
    def __init__(s,Vw,o): s.S=Vw.S; s.by=Vw.by; s.im={v:np.dstack([np.zeros((s.S,s.S,3),np.uint8),(o[v][1]*255).astype(np.uint8)]) for v in VIEW}; s.cl={v:np.where(o[v][1],1,-1) for v in VIEW}; s.alb={v:o[v][0] for v in VIEW}; s.sample=Vw.sample
def vclass(X,N,Vw,XX,FF,occ):
    """material per corner, from the pictures that see it"""
    S=Vw.S; s=np.zeros((len(X),8))
    for v in VIEW:
        z,_=raster(cam(XX,v,S,Vw.by[v]),FF,S); c=cam(X,v,S,Vw.by[v]); x=np.clip(c[:,0].astype(int),0,S-1); y=np.clip(c[:,1].astype(int),0,S-1); f=np.clip(N@DIR[v],0,1); vis=(c[:,2]>z[y,x]-10)&(c[:,2]>occ[v][y,x]-14); zz=np.where(z<-1e20,-900,z).astype(np.float32); jump=((cv2.dilate(zz,np.ones((15,15)))-zz)>25)&(z>-1e20); q=Vw.cl[v][y,x]; ok=vis&(q>=0)&~jump[y,x]&(f>.25); s[np.where(ok)[0],q[ok]]+=f[ok]**4
    return s
def hands(k,r):
    """template hands, subdivided for smooth shading, cut inside the cuff"""
    X0,W0,F0=r['X0'],r['W0'],r['F0']; hw=W0[:,HAND].sum(1); out=[]
    for sg,s in((1,'L'),(-1,'R')):
        f=F0[((hw[F0]>.02).all(1))&((X0[F0][:,:,0]*sg>0).all(1))]; x,g,u=drop2(X0,f); w=W0[u]; from t_head import smoothsub
        n=len(x); g2,(x2,w2)=smoothsub(g,n,[x,w]); g3,(x3,w3)=smoothsub(g2,len(x2),[x2,w2]); out.append((s,x,g,w,x3,g3,w3))
    return out
def make_body(k,h,log=True):
    t0=time.time(); d=np.load(f'{O}{k}_t1.npz'); X,W,F=d['X'],d['W'],d['F'].astype(int); Vw=bviews(k,k+'N'); S=Vw.S; r=rig75.fighter(k); pl=json.load(open(O+'place.json'))[k]; hx=drop(r['X0'],r['F0'],r['W0'],r['W0'][:,HAND].sum(1)>.5); occ=cover(hx[0],hx[1],Vw); N=vnorm(X,F); cs=vclass(X,N,Vw,X,F,occ); cl=np.where(cs.sum(1)>1e-3,cs.argmax(1),-1)
    if k=='tonyt':      # the tee between the lapels is one smooth front
        m=((cl==1)&(N[:,2]>.15)&(np.abs(X[:,0])<.115)&(X[:,1]>.50)).astype(float); _,An,_=lap(F,len(X))
        for _ in range(6): m=An@m
        X=taubin(X,F,np.clip(m*1.6-.3,0,1),150); N=vnorm(X,F)
    # hands lay over the thighs in the side pictures: what they pressed into the cloth is smoothed away
    lg=W[:,[SI[a_+s_] for a_ in('Leg0','Leg1') for s_ in'RL']].sum(1); m=np.zeros(len(X)); am_=[SI[a_+s_] for a_ in('Arm0','Arm1','Fore0','Fore1','Hand') for s_ in'RL']
    for v in VIEW:
        hm=np.isin(Vw.cl[v],[0]+([4] if k!='tonyt' else [])).astype(np.uint8); rr_=np.arange(S)[:,None]; hm=hm*((rr_>S*.40)&(rr_<S*.72)); hm=cv2.dilate(hm.astype(np.uint8),np.ones((21,21),np.uint8)); c=cam(X,v,S,Vw.by[v]); q_=hm[np.clip(c[:,1].astype(int),0,S-1),np.clip(c[:,0].astype(int),0,S-1)]>0; m=np.maximum(m,q_*((N@DIR[v])>.12))
    m*=np.clip((lg-.35)/.3,0,1); _,An,_=lap(F,len(X))
    for _ in range(5): m=np.maximum(m,.9*(An@m))
    for _ in range(4): m=An@m
    if m.max()>.1: X=taubin(X,F,np.clip(m*1.2,0,1),160); N=vnorm(X,F); print('   thighs smoothed',int((m>.3).sum()))
    # the neck belongs to the head piece: cut along the line the pictures show, and give the collar an edge
    hd=pickle.load(open(O+h+'_fin.pkl','rb')); HX=np.vstack([p['X'] for p in hd['parts'] if p['name']=='skin'])*pl['s']+pl['t']; nh_=cKDTree(HX).query(X)[0]; zone=((W[:,SI['Neck']]+W[:,SI['Head']]>.08)&(nh_<.045))|((nh_<.050)&(X[:,1]>HX[:,1].min()-.012)&(W[:,HAND].sum(1)<.05)&(k!='oxb')); p_=np.zeros(len(X)); w_=np.zeros(len(X))
    for v in VIEW:
        m=np.isin(Vw.cl[v],[0,5]).astype(np.float32); g_=(Vw.cl[v]>=0).astype(np.float32); m=cv2.GaussianBlur(m,(0,0),2.2)/np.maximum(.05,cv2.GaussianBlur(g_,(0,0),2.2)); z,_=raster(cam(X,v,S,Vw.by[v]),F,S); c=cam(X,v,S,Vw.by[v]); x_=np.clip(c[:,0].astype(int),0,S-1); y_=np.clip(c[:,1].astype(int),0,S-1); f_=np.clip(N@DIR[v],0,1); u=(c[:,2]>z[y_,x_]-10)*(f_>.2)*f_**3; p_+=u*m[y_,x_]; w_+=u
    hv=w_>.02; p_=np.where(hv,p_/np.maximum(1e-6,w_),0); _,An,_=lap(F,len(X)); q_=p_*hv; g_=hv*1.
    for _ in range(25): q_=np.where(hv,p_,An@q_); g_=np.where(hv,1.,An@g_)
    p_=q_/np.maximum(1e-6,g_)
    for _ in range(6): p_=.5*p_+.5*(An@p_)
    hw_=W[:,HAND].sum(1); wrist=hw_>.10; s_=np.where(zone|wrist,p_-.5,-1.); s_=np.where(hw_>.50,np.maximum(s_,.2),s_); ring={}
    for a_ in'LR':
        wr_=r['A']['Wrist'+a_]; ax_=nrm(wr_-r['A']['Elbow'+a_]); t_=(X-wr_)@ax_; sd_=(W[:,[SI['Fore0'+a_],SI['Fore1'+a_],SI['Hand'+a_]]].sum(1)+W[:,HAND].sum(1)*(X[:,0]*wr_[0]>0)>.4)&(X[:,0]*wr_[0]>0); te_=float(np.percentile(t_[sd_],99.7)); q_=sd_&(hw_>.25)&(p_>.55)&(t_>-.014); t0_=float(np.percentile(t_[q_],12)) if q_.sum()>4 else te_-.004; e1_=nrm(np.cross(ax_,[0,0,1.])); e2_=np.cross(ax_,e1_); f_=sd_&(t_>-.035); ph=np.floor((np.arctan2((X-wr_)@e2_,(X-wr_)@e1_)+np.pi)/(2*np.pi)*20).astype(int)%20; tm=np.array([t_[f_&(ph==q)].max() if (f_&(ph==q)).any() else np.nan for q in range(20)]); t0_=float(np.clip(min(t0_,np.nanmin(tm)-.0012),-.024,te_-.0035)); s_=np.where(sd_&(t_>t0_-.040),np.clip((t_-t0_)/.02,-1,1),s_); s_=np.where(sd_&(t_<=t0_-.040),-1.,s_); ring[a_]=(wr_,ax_,t0_); print('   wrist',a_,'cut at',round(t0_*1.9,4),'m from the joint, from',int(q_.sum()))
    if k in BAND: s_,mid_=neckline(k,X,F,s_,cl,HX)
    X1,F1,(I_,J_,T_),ed=isocut(X,F,s_); c=lab_(F1,len(X1)); b=np.bincount(c[F1.ravel()]).argmax(); F1=F1[c[F1[:,0]]==b]; ed=ed[c[ed[:,0]]==b]; W1=np.vstack([W,W[I_]*(1-T_)[:,None]+W[J_]*T_[:,None]]) if len(I_) else W
    for it_ in range(6 if k in('toneb','oxb') else 44):
        nb=np.zeros((len(X1),3)); ct=np.zeros(len(X1)); np.add.at(nb,ed[:,0],X1[ed[:,1]]); np.add.at(nb,ed[:,1],X1[ed[:,0]]); np.add.at(ct,ed[:,0],1); np.add.at(ct,ed[:,1],1); g_=ct>1; lam_=.5 if it_<6 or it_%2==0 else -.515; X1[g_]=(1-lam_)*X1[g_]+lam_*nb[g_]/ct[g_][:,None]
    N1=vnorm(X1,F1); N1[np.linalg.norm(N1,axis=1)<.5]=[0,1.,0]; n0,n1=len(X),len(X1); ub=np.unique(ed); border=X1[ub]; border=border[border[:,1]>.70].copy(); Xr,Fr,src=rim(X1,F1,ed,N1,np.where(X1[np.unique(ed)][:,1]<.70,.0022,{'tonyt':.0036,'dachaman':.0032}.get(k,.0024))[:,None],.007); print('   collar edge',len(ed),'zone',int(zone.sum())); cs=np.vstack([cs,np.zeros((n1-n0,8))])[src]
    X,F,W=Xr,Fr,W1[src]; N=vnorm(X,F); N[np.linalg.norm(N,axis=1)<.5]=[0,1.,0]; F1=F
    q=np.ones(len(X)); jt=np.zeros(len(X))
    for s in'RL':
        for n_,rr in(('Elbow',.05),('Knee',.06),('Shoulder',.05),('Hip',.06)): jt=np.maximum(jt,np.exp(-(np.linalg.norm(X-r['A'][n_+s],axis=1)/rr)**2))
    q=1+3*jt; q[n0:]=6.; q[np.unique(ed)]=6.; x,f=light(X,F1,17600,q); n=nrm(nearcarry(X,N,N,x,vnorm(x,f),.015)); w=carry(X,F,W,x); i=np.argsort(-w,1)[:,4:]; np.put_along_axis(w,i,0,1); w/=w.sum(1,keepdims=True)
    parts=[dict(name='body',X=x,F=f,N=n,D=np.zeros((len(x),1,3)),dens=1.,W=w,kind='pic',allow=list(range(8)),hi=(X,F,N,W))]
    for s,x1,g1,w1,x3,g3,w3 in hands(k,r):
        n3=vnorm(x3,g3); n1=nrm(nearcarry(x3,n3,n3,x1,vnorm(x1,g1),.01)); w1=w1.copy(); i=np.argsort(-w1,1)[:,4:]; np.put_along_axis(w1,i,0,1); w1/=w1.sum(1,keepdims=True); parts.append(dict(name='hand'+s,X=x1,F=g1,N=n1,D=np.zeros((len(x1),1,3)),dens=1.05,W=w1,kind='hand',hi=(x3,g3,n3,w3)))
    _,An,_=lap(F,len(X)); sc=cs/np.maximum(1e-6,cs.sum(1,keepdims=True)); hv=(cs.sum(1)>.05)*1.; num=sc*hv[:,None]; den=hv.copy()
    for _ in range(14): num=An@num; den=An@den
    ex=num/np.maximum(1e-6,den)[:,None]; parts[0]['ex']=(X,N,ex); rg=np.stack([W[:,[SI[n] for n in SLOTS if n.startswith(p)]].sum(1) for p in('ArmX','LegX')] if False else [W[:,[SI[a+s] for a in('Arm0','Arm1','Fore0','Fore1','Hand')]].sum(1) for s in'RL']+[W[:,[SI[a+s] for a in('Leg0','Leg1','Shin','Ankle','Toe')]].sum(1) for s in'RL'],1); parts[0]['rg']=rg
    if k=='toneb':      # gold chain resting on the shirt round the collar
        import trimesh
        tm=trimesh.Trimesh(x,f,process=False); ax=border.mean(0); an=np.arctan2(border[:,0]-ax[0],border[:,2]-ax[2]); A_=np.linspace(-2.75,2.75,140); dd_=np.abs((A_[:,None]-an[None]+np.pi)%(2*np.pi)-np.pi); w2=np.exp(-(dd_/.12)**2)+1e-9; bs=(w2[...,None]*border[None]).sum(1)/w2.sum(1,keepdims=True); out_=np.stack([np.sin(A_),A_*0,np.cos(A_)],1); dr=.0045+.0170*np.clip(np.cos(A_/2),0,1)**5; tg=bs+out_*(.010+dr[:,None]*.55)-np.array([0,1.,0])*dr[:,None]*1.0+[0,.006,0]; pt,_,ti=trimesh.proximity.closest_point(tm,tg); bc=np.clip(np.nan_to_num(trimesh.triangles.points_to_barycentric(x[f[ti]],pt),nan=1/3),0,1); nn=nrm((n[f[ti]]*bc[...,None]).sum(1)); pt=np.array(pt)
        for _ in range(8): pt[1:-1]=(pt[:-2]+2*pt[1:-1]+pt[2:])/4; nn[1:-1]=nrm(nn[:-2]+2*nn[1:-1]+nn[2:])
        V_,F_=chain(pt*1.9,nn,link=.0088,r=.0031,gap=.0115,seg=10,sid=6); V_=V_/1.9; wc=carry(X,F,W,V_); ak_=[i_ for i_,n_ in enumerate(SLOTS) if n_.startswith(('Arm','Fore','Hand','Clav','Shoulder'))]; wc[:,ak_]*=.12; i=np.argsort(-wc,1)[:,4:]; np.put_along_axis(wc,i,0,1); wc/=wc.sum(1,keepdims=True); vn_=vnorm(V_,F_); parts.append(dict(name='chain',X=V_,F=F_,N=vn_,D=np.zeros((len(V_),1,3)),dens=.55,W=wc,kind='flat',col=np.array([1.,.60,.17]),rough=.23,met=1.,hi=(V_,F_,vn_,wc))); print('   chain',len(V_),len(F_))
    if k=='toneb':      # gold cuffs: made of solid metal instead of painted on
        for a_ in'LR':
            wr_,ax_,t0_=ring[a_]; t_=(X-wr_)@ax_; sd_=(X[:,0]*wr_[0]>0)&(W[:,[SI['Fore0'+a_],SI['Fore1'+a_],SI['Hand'+a_]]].sum(1)>.4); gm=sd_&(np.r_[cs[:,4]>.5*np.maximum(1e-6,cs.sum(1))])&(cs[:,4]>.05)&(t_>t0_-.075)&(t_<t0_+.004); lo=float(np.percentile(t_[gm],4)) if gm.sum()>30 else t0_-.034; lo=min(lo,t0_-.026); V_,F_=cuff(X[sd_],wr_,ax_,lo-.0030,t0_+.0022); md_=np.abs(t_-(lo+t0_)/2)<.012; wq=W[sd_&md_].mean(0); i=np.argsort(-wq)[4:]; wq[i]=0; wq/=wq.sum(); vn_=vnorm(V_,F_); parts.append(dict(name='cuff'+a_,X=V_,F=F_,N=vn_,D=np.zeros((len(V_),1,3)),dens=.75,W=np.tile(wq,(len(V_),1)),kind='flat',col=np.array([1.,.60,.17]),rough=.19,met=1.,hi=(V_,F_,vn_,np.tile(wq,(len(V_),1))))); ring[a_]=(wr_,ax_,t0_,lo); print('   cuff',a_,'from',round((lo-t0_)*1.9,4),'m, gold corners',int(gm.sum()))
    parts[0]['ring']=ring
    if k=='toneb':      # sleeves end in a sewn hem on one smooth line
        c1=np.where(cs.sum(1)>1e-3,cs.argmax(1),-1); hems={}
        for a_ in'LR':
            sh_,el_=r['A']['Shoulder'+a_],r['A']['Elbow'+a_]; ax_=nrm(el_-sh_); sd_=(X[:,0]*sh_[0]>0)&(W[:,[SI['Arm0'+a_],SI['Arm1'+a_],SI['Fore0'+a_]]].sum(1)>.45); t_=(X-sh_)@ax_; L0=np.linalg.norm(el_-sh_); sd_&=(t_>.2*L0)&(t_<1.1*L0); h_,er_=hemline(X[sd_],c1[sd_],sh_,ax_); V_,F_,U_,L_,rg_=hemband(X[sd_],sh_,ax_,h_); wc=carry(X,F,W,V_); i=np.argsort(-wc,1)[:,4:]; np.put_along_axis(wc,i,0,1); wc/=wc.sum(1,keepdims=True); vn_=vnorm(V_,F_); vn_[::73]=vn_[72::73]=nrm(vn_[::73]+vn_[72::73]); parts.append(dict(name='hem'+a_,X=V_,F=F_,N=vn_,D=np.zeros((len(V_),1,3)),dens=1.7,W=wc,kind='band',len=L_,cav=U_,hi=(V_,F_,vn_,wc))); hems[a_]=(sh_,ax_,h_,rg_); print('   sleeve',a_,'at',round(float(h_[2][0])*1.9,3),'m from the shoulder, off by',round(er_*1.9,4))
        parts[0]['hems']=hems
    if k!='toneb':      # leather cuffs with a turned edge
        for a_ in'LR':
            wr_,ax_,t0_=ring[a_]; t_=(X-wr_)@ax_; sd_=(X[:,0]*wr_[0]>0)&(W[:,[SI['Fore0'+a_],SI['Fore1'+a_],SI['Hand'+a_]]].sum(1)>.35)&(t_>-.08); h_=(nrm(np.cross(ax_,[0,0,1.])),np.cross(ax_,nrm(np.cross(ax_,[0,0,1.]))),np.array([t0_+.0016,0,0,0,0])); V_,F_,U_,L_,_g=hemband(X[sd_],wr_,ax_,h_,w=.0135); wc=carry(X,F,W,V_); wq=wc.mean(0); wc=.4*wc+.6*wq; i=np.argsort(-wc,1)[:,4:]; np.put_along_axis(wc,i,0,1); wc/=wc.sum(1,keepdims=True); vn_=vnorm(V_,F_); vn_[::73]=vn_[72::73]=nrm(vn_[::73]+vn_[72::73]); parts.append(dict(name='wrist'+a_,X=V_,F=F_,N=vn_,D=np.zeros((len(V_),1,3)),dens=1.5,W=wc,kind='band',len=L_,cav=U_,src=2,hi=(V_,F_,vn_,wc)))
    if k in BAND:      # the tee gets a sewn neckband
        fb=border[np.abs(np.arctan2(border[:,0]-mid_[0],border[:,2]-mid_[1]))<.75] if k!='toneb' else border; V_,F_,U_,L_,in_=neckband(k,X,F,N,fb,mid_); wc=carry(X,F,W,V_); i=np.argsort(-wc,1)[:,4:]; np.put_along_axis(wc,i,0,1)
        if k!='toneb': g_=np.exp(-(np.linalg.norm(X[:,None]-np.array([mid_[0],fb[:,1].mean(),fb[:,2].max()]),axis=2)[:,0]/.03)**2); wq=(W*g_[:,None]).sum(0); wq/=wq.sum(); wc=.35*wc+.65*wq
        i=np.argsort(-wc,1)[:,4:]; np.put_along_axis(wc,i,0,1); wc/=wc.sum(1,keepdims=True); vn_=vnorm(V_,F_); vn_[::133]=vn_[132::133]=nrm(vn_[::133]+vn_[132::133]); parts.append(dict(name='band',X=V_,F=F_,N=vn_,D=np.zeros((len(V_),1,3)),dens=2.1,W=wc,kind='band',par=U_,len=L_,cav=U_,hi=(V_,F_,vn_,wc))); parts[0]['rawborder']=border; border=in_; print('   neckband',len(V_),'round',round(L_*1.9,3),'m')
    if log: print(k,'body parts',[(p['name'],len(p['X']),len(p['F'])) for p in parts],round(time.time()-t0,1),'s')
    parts[0]['border']=border
    return parts,Vw,r,occ,pl,hd
def skintone(k,Vw):
    """median lit-free skin of the forearms"""
    c=[]
    for v in VIEW: m=(Vw.cl[v]==0); r=np.where(m.any(1))[0]; m=m&(np.arange(Vw.S)[:,None]>Vw.S*.30)&(np.arange(Vw.S)[:,None]<Vw.S*.62); c.append(Vw.alb[v][m])
    c=np.vstack(c); return np.median(c,0)
def handcolor(P,N,r,s,tone,x3,g3):
    """skin of a hand: lighter palm, darker knuckles, nails"""
    a=template_joints(r,s); wr=a['wrist']; mid=nrm((a['f3']+a['f4'])/2-wr); lat=nrm((a['f2']-a['f5'])-((a['f2']-a['f5'])@mid)*mid); up=np.cross(mid,lat)*(1 if s=='R' else -1); th=a['f1']-wr
    if (th-th@mid*mid)@up>0: up=-up          # the thumb sits towards the palm, up is the back of the hand
    pn=N@up; palm=np.clip((-pn-.05)/.5,0,1); dark=np.clip(1-(tone@np.array([.3,.6,.1]))/.42,0,1); pc=tone*(1-.55*dark)+np.array([.50,.27,.18])*.55*dark; pc=pc*np.array([1.06,.95,.93]); col=tone[None]*(1-palm[:,None])+pc[None]*palm[:,None]; ro=np.full(len(P),.52)-.04*palm
    # knuckles and finger joints
    for i in range(1,6):
        for j in(1,2,3):
            p=a.get(f'k{i}{j}'); 
            if p is None: continue
            e=np.exp(-(np.linalg.norm(P-p,axis=1)/(.0125 if j==1 else .008))**2)*np.clip(pn*1.4,0,1); col*=1-(.26 if dark>.3 else .08)*e[:,None]*np.array([.8,1.,1.05]); 
            if dark<.3: col*=1+e[:,None]*np.array([.10,-.10,-.10])
    # nails: the outer end of every finger, on the back
    for i in range(1,6):
        p,q=a[f'k{i}3'],a[f't{i}']; L=np.linalg.norm(q-p); d_=(q-p)/L; t=(P-p)@d_/L; u=up if i>1 else nrm(up-(up@d_)*d_); 
        if i==1: u=nrm(np.cross(d_,lat)); u=u if u@up>0 else -u
        rad=np.linalg.norm((P-p)-((P-p)@d_)[:,None]*d_,axis=1); m=np.clip((t-.42)/.06,0,1)*np.clip((1.04-t)/.05,0,1)*np.clip((N@u-.62)/.10,0,1)*(rad<.014); nc=tone*.55+np.array([.62,.40,.33])*.45; col=col*(1-m[:,None]*.8)+nc*m[:,None]*.8; ro=ro*(1-m)+.24*m
    # fine mottling
    h=np.sin(P[:,0]*900+3*np.sin(P[:,1]*700))*np.sin(P[:,1]*820+2*np.sin(P[:,2]*640))*np.sin(P[:,2]*760); col*=1+.05*h[:,None]; return np.clip(col,0,1),ro
def template_joints(r,s):
    t='.'+s; from tmpl75 import template
    T,a=template.T,template.a; g=lambda n:T['Hand'+s](a[n+t][None])[0]; Wa,lab,V0=template.Wa,template.lab,template.V0; o={'wrist':r['A']['Wrist'+s]}
    for i in range(1,6):
        for j in(1,2,3): o[f'k{i}{j}']=g(f'finger{i}-{j}')
        o[f'f{i}']=o[f'k{i}1']; tip=T['Hand'+s](V0[Wa[:,lab.index(f'finger{i}-3{t}')]>.6]); d=nrm(o[f'k{i}3']-o[f'k{i}2']); o[f't{i}']=o[f'k{i}3']+d*np.max((tip-o[f'k{i}3'])@d)
    return o
def bake_body(k,parts,Vw,r,occ,hd,pl,T=2048):
    t0=time.time(); parts=atlas(parts,T,cost=5.); S=Vw.S; det=hiN(Vw,5.); wrow=int(cam(np.array([[0,r['A']['WristL'][1]-.004,0]]),'front',S,Vw.by['front'])[0,1])
    for v in VIEW: hm=np.isin(Vw.cl[v],[0]+([4] if k!='tonyt' else [])).astype(np.uint8); hm[:wrow]=0; hm[int(S*.74):]=0; det[v]=det[v]*(1-cv2.GaussianBlur(cv2.dilate(hm,np.ones((33,33),np.uint8)).astype(np.float32),(0,0),4))[...,None]
    btree=cKDTree(parts[0].get('rawborder',parts[0]['border']))
    tone=skintone(k,Vw); print('   skin',np.round(srgb(tone)*255)); XX=np.vstack([p['X'] for p in parts]); off=np.r_[0,np.cumsum([len(p['X']) for p in parts])]; FF=np.vstack([p['F']+o for p,o in zip(parts,off)]); base=np.zeros((T,T,3),np.float32); nm=np.zeros((T,T,3),np.float32); mat=np.zeros((T,T,3),np.float32); have=np.zeros((T,T),bool); B=parts[0]; bx,bf=B['X'],B['F']; Bv=Bare(Vw,bare(k,Vw)); albR=rich(Vw,Vw.alb,9.,.42,.45,1.45); allP=[];allN=[];YY=[];XC=[]
    for p in parts:
        yy,xx,t,w=texels(p['uv'],p['F'],T); f=p['F'][t]; ev=lambda A:(A[f]*w[...,None]).sum(1); P=ev(p['X']); hx,hf,hn,hw=p['hi']; N=nrm(nearcarry(hx,hn,hn,P,nrm(ev(p['N'])),.012)); n=len(P)
        if p['kind']=='pic':
            EX,EN,ex=p['ex']; er=nearcarry(EX,EN,np.column_stack([ex,p['rg']]),P,N,.012); col,dn,cl,see=paint(P,N,bx,bf,Vw,albR,det,p['allow'],power=14.,front=1.15,occ=occ,expect=er[:,:8]); er_=er[:,:8]; am=er[:,8:10].sum(1)>.4; sk_=am&(er_[:,0]>.3); rt=col[:,0]/np.maximum(.004,col[:,1]); md=np.median(rt[sk_&(see>.8)]) if (sk_&(see>.8)).sum()>500 else 2.; odd=sk_&(rt>md*1.55)&(P[:,1]<r['A']['ShoulderL'][1]-.10); odd|=(k=='oxb')&(er[:,8:10].sum(1)>.62)&(er_[:,0]>.35)&(cl[:,1:4].sum(1)>.15)&(P[:,1]>r['A']['ElbowL'][1]); see=np.where(odd,0,see); er[odd,0]=1; er[odd,1:8]=0; lab_e=np.eye(8)[er[:,:8].argmax(1)]; arm=np.clip((er[:,8:10].sum(1)-.35)/.3,0,1)
            # body and legs take their colours from the pictures without arms; sleeves are matched to them
            fa=np.isin(np.arange(len(bx)),np.where(B['W'][:,[SI[a+s] for a in('Arm0','Arm1','Fore0','Fore1','Hand') for s in'RL']].sum(1)>.55)[0]); bn=bf[~fa[bf].any(1)]; Z0={v:np.zeros((S,S,3),np.float32) for v in VIEW}; rw=[int(cam(np.array([[0,y_,0]]),'front',S,Vw.by['front'])[0,1]) for y_ in(.488,.105)]
            nored=(lambda v,c_:(v in('front','back'))&(Bv.alb[v][...,0]>1.7*Bv.alb[v][...,1])&(Bv.alb[v][...,0]>.03)&(np.arange(S)[:,None]>rw[0])&(np.arange(S)[:,None]<rw[1])) if k=='toneb' else None
            c2,_,_,s2=paint(P,N,bx,bn,Bv,Bv.alb,Z0,[1],power=16.,front=1.05,turn=.80,ban=nored); 
            leg=er[:,10:12].sum(1)>.35; bad=leg&(cl[:,0]+(0 if k=='tonyt' else cl[:,4]+cl[:,6]*(P[:,1]>.12))>.08); see=np.where(bad,0,see); e2=er[:,:8].copy(); e2[:,0]=0; e2[:,4]*=(k=='tonyt'); cl[bad]=np.eye(8)[e2[bad].argmax(1)]; er[leg,0]=0; dn[bad]=0
            # the insides of the legs and shoes are never in a picture: they borrow from the outsides, mirrored
            for sg in(1,-1):
                g_=leg&(P[:,0]*sg>0); yb=np.linspace(0,.5,60); i_=np.clip(np.searchsorted(yb,P[:,1]),0,59); vb=bx[(bx[:,0]*sg>0.002)&(bx[:,1]<.5)]; ib=np.clip(np.searchsorted(yb,vb[:,1]),0,59); cxm=np.array([(vb[ib==q,0].min()+vb[ib==q,0].max())/2 if (ib==q).sum()>3 else np.nan for q in range(60)]); ok_=~np.isnan(cxm); cxm=np.interp(np.arange(60),np.where(ok_)[0],cxm[ok_]); red2=(c2[:,0]>1.9*c2[:,1])&(c2[:,0]>.03)&(P[:,1]>.105)&(k=='toneb'); inn=(P[:,0]-cxm[i_])*sg<0; s2=np.where(g_&inn&(P[:,1]<.105)&(N[:,0]*sg<-.12)&(N[:,1]>-.6),0,s2); src=np.where(g_&(s2>.75)&~red2&~inn)[0]; dst=np.where(g_&(s2<.45)&inn)[0]
                if len(src)<500 or len(dst)<50: continue
                src=src[::max(1,len(src)//250000)]; Pm=P[dst].copy(); Pm[:,0]=2*cxm[i_[dst]]-Pm[:,0]; Nm=N[dst]*[-1,1,1]; ax_=np.array([.22,1.,1.]); d_,j_=cKDTree(np.column_stack([P[src]*ax_,N[src]*.008])).query(np.column_stack([Pm*ax_,Nm*.008]),k=3,workers=2); w3=1/(d_+.0006)**2; w3/=w3.sum(1,keepdims=True); f3=np.clip((.026-d_[:,0])/.012,0,1)*(1-s2[dst]/.45); c2[dst]=c2[dst]*(1-f3)[:,None]+(c2[src][j_]*w3[...,None]).sum(1)*f3[:,None]; dm=(dn[src][j_]*w3[...,None]).sum(1)*[-1,1,1]; dn[dst]=dn[dst]*(1-f3)[:,None]+dm*f3[:,None]; cl[dst]=cl[dst]*(1-f3)[:,None]+(cl[src][j_]*w3[...,None]).sum(1)*f3[:,None]; s2[dst]=np.maximum(s2[dst],.9*f3); see[dst]=np.maximum(see[dst],.9*f3)

            for q in range(8):
                m=(cl[:,q]>.6)&(see>.8)&(s2>.8)&(arm<.05); 
                if m.sum()>3000: g_=np.median(c2[m],0)/np.maximum(.004,np.median(col[m],0)); g_=np.clip(g_,.55,1.8); u_=cl[:,q:q+1]; col=col*(1-u_)+col*g_[None]*u_ if q!=4 else col
            seeC=see*arm+np.where(arm<1,s2,0)*(1-arm); col=col*arm[:,None]+c2*(1-arm[:,None])
            if True:
                # a collar's edge is cloth, never skin; and what no picture shows is not metal
                db=btree.query(P,workers=2)[0]; nb=(db<.0085)&((cl[:,0]>.06)|(db<.0050)); see=np.where(nb,0,see); s2=np.where(nb,0,s2); er[db<.0085,0]=0; seeC=np.where(nb,0,seeC)
                if k!='oxb':      # above the waist only hands and forearms show skin on these three: the rest is cloth
                    tq=np.log(np.maximum(1e-3,tone)); lc=np.log(np.maximum(1e-3,col)); like=(np.abs((lc[:,0]-lc[:,1])-(tq[0]-tq[1]))<.28)&(np.abs((lc[:,1]-lc[:,2])-(tq[1]-tq[2]))<.34)&(col@np.array([.3,.6,.1])>.42*(tone@np.array([.3,.6,.1]))); up_=(er[:,8:10].sum(1)<.30)&(P[:,1]>.62); ns_=up_&((cl[:,0]>.06)|like); see=np.where(ns_,0,see); seeC=np.where(ns_,0,seeC); er[up_,0]=0
                    if k=='tonyt': pu=(np.abs(P[:,0])<.075)&(P[:,2]>.02)&(P[:,1]>.55)&(P[:,1]<.86)&(col[:,0]>1.25*col[:,1])&(col[:,2]>1.25*col[:,1])&(er[:,7]<.55); see=np.where(pu,0,see); seeC=np.where(pu,0,seeC); er[pu,7]=0; er[pu,1]=1
                if k=='oxb': fa_=(er[:,8:10].sum(1)>.80)&(P[:,1]>r['A']['ElbowL'][1]-.01)&(cl[:,0]<.75); see=np.where(fa_,0,see); seeC=np.where(fa_,0,seeC); er[fa_,1:8]=0; er[fa_,0]=1
                er[:,4]*=(er[:,4]>.85); er[:,0]+=(er[:,:8].sum(1)<1e-3)*1.
            hs_=(see>.8)&(db>.0100)&(cl.max(1)>.7)&(cl[:,0]<.3)&(P[:,1]>.55); nb=(db<.0110)&(P[:,1]>.55)&(see<.5)
            if hs_.sum()>200 and nb.any():
                q_=np.where(hs_)[0]; q_=q_[::max(1,len(q_)//150000)]; _,j_=cKDTree(P[q_]).query(P[nb],workers=2); lb=cl[q_[j_]].argmax(1); er[nb,:8]=np.eye(8)[lb]; lab_e[nb]=np.eye(8)[lb]
            if k=='toneb':      # above the hem cloth, below it skin
                for a_ in'LR':
                    sh_,ax_,h_,rg_=B['hems'][a_]; q0=P-sh_; xe,ye=q0@h_[0]-rg_[0],q0@h_[1]-rg_[1]; inn_=np.hypot(xe,ye)<np.interp(np.arctan2(ye,xe),rg_[2],rg_[3],period=2*np.pi)+.0012; t_=q0@ax_; tb_=four(np.arctan2(q0@h_[1],q0@h_[0]),2)@h_[2]; L0=np.linalg.norm(r['A']['Elbow'+a_]-sh_); q_=(P[:,0]*sh_[0]>0)&((er[:,8:10].sum(1)>.40)|((er[:,8:10].sum(1)>.08)&inn_&(t_>tb_-.001)))&(np.abs(t_-tb_)<.055)&(t_>.15*L0); up_=q_&(t_<tb_-.0010); dn_=q_&(t_>=tb_-.0010); m_=up_&((cl[:,1]<.85)|(t_>tb_-.0045)); see=np.where(m_,0,see); seeC=np.where(m_,0,seeC); er[up_,:8]=np.eye(8)[1]; lab_e[up_]=np.eye(8)[1]; m_=dn_&((cl[:,0]<.85)|(t_<tb_+.0050)|(col[:,0]>3.4*col[:,1])); see=np.where(m_,0,see); seeC=np.where(m_,0,seeC); er[dn_,:8]=np.eye(8)[0]; lab_e[dn_]=np.eye(8)[0]
            if k=='toneb':      # under and round the cuffs the arm is bare skin
                for a_ in'LR':
                    wr_,ax_,t0_,lo=B['ring'][a_]; t_=(P-wr_)@ax_; q_=(P[:,0]*wr_[0]>0)&(er[:,8:10].sum(1)>.5)&(t_>lo-.024)&((cl[:,0]<.75)|(t_>lo-.006)); see=np.where(q_,0,see); seeC=np.where(q_,0,seeC); er[q_,1:8]=0; er[q_,0]=1; lab_e[q_]=np.eye(8)[0]
            cl=np.where(see[:,None]>.5,cl,er[:,:8]); col=fillfrom(P,N,seeC,[col],part=np.column_stack([er[:,8:]*.30,lab_e*.10]),alpha=.02)[0]; _c,dn,cl=fillfrom(P,N,see,[np.zeros((n,1)),dn*see[:,None],cl],part=np.column_stack([er[:,8:]*.30,lab_e*.10]),alpha=.02); cl[:,4]*=np.clip((np.maximum(see,seeC)-.25)/.3,0,1); cl[:,4]*=np.clip((np.maximum(see,seeC)-.25)/.3,0,1); cl/=np.maximum(1e-6,cl.sum(1,keepdims=True)); col=metalcolor(col,cl[:,4]); N2=nrm(N+dn*1.15); ro=cl@np.array(ROUGH[:8]); met=cl[:,4]; sk=cl[:,0]; lum=col@np.array([.3,.6,.1])
            if k=='tonyt':      # a plain black tee without painted creases, and a collar that is all leather
                gl=np.array([.3,.6,.1]); m_=(P[:,2]>0)&(np.abs(P[:,0])<.105)&(P[:,1]>.50)&(P[:,1]<.90)&(cl[:,1]>.45)&(N[:,2]>.05); tc_=np.median(col[m_],0); l_=np.clip((col[m_]@gl)/(tc_@gl),.80,1.22); col[m_]=tc_[None]*l_[:,None]; fl_=np.clip((cl[m_,1]-.45)/.3,0,1)[:,None]; N2[m_]=nrm(N[m_]+(N2[m_]-N[m_])*(1-.72*fl_)); ro[m_]=np.maximum(ro[m_],.82); met=np.where(m_,0,met); print('   plain tee',int(m_.sum()))
                m_=(cl[:,2]>.4)&(P[:,1]>.84)&(col[:,0]>1.28*col[:,2]); l_=np.minimum(col[m_]@gl,.055); col[m_]=l_[:,None]*np.array([1.03,1.,.98]); print('   collar cleaned',int(m_.sum()))
            YCOL=dict(P=P,col=col,cl=cl,see=np.maximum(see,seeC))
            dw=np.minimum(np.linalg.norm(P-r['A']['WristL'],axis=1),np.linalg.norm(P-r['A']['WristR'],axis=1)); q_=(er[:,8:10].sum(1)>.8)&(cl[:,0]>.8)&(np.maximum(see,seeC)>.8)&(dw<.125)
            if q_.sum()>3000 and .86<(np.median(col[q_],0)@np.array([.3,.6,.1]))/(tone@np.array([.3,.6,.1]))<1.16: t1_=np.median(col[q_],0); print('   hand tone',np.round(srgb(tone)*255),'->',np.round(srgb(t1_)*255)); tone=t1_
        elif p['kind']=='flat': col=np.tile(p['col'],(n,1)); N=nrm(ev(p['N'])); N2=N; ro=np.full(n,p['rough'])+(.13*vn(P*1.9/.009)*vn(P*1.9/.0022) if p['name'].startswith('cuff') else 0); met=np.full(n,p['met']); sk=np.zeros(n)
        elif p['kind']=='band':
            U_=ev(p['cav']); N=nrm(ev(p['N'])); neck_=p['name']=='band'; near_=(btree.query(P,workers=2)[0]<9); B0=parts[0]; sc_=p.get('src',1); q_=(np.abs(YCOL['P'][:,1]-P[:,1].min())<.05)&(YCOL['cl'][:,sc_]>.8)&(YCOL['see']>.8)&(np.linalg.norm(YCOL['P'][:,[0,2]]-P[:,[0,2]].mean(0),axis=1)<.11); q_=q_ if q_.sum()>200 else YCOL['cl'][:,sc_]>.8; tc=np.median(YCOL['col'][q_],0) if q_.sum()>50 else np.array([.018,.017,.018]); s_=U_[:,0]*p['len']; rib=np.sin(s_*2*np.pi/.0021)*neck_; on=np.clip((U_[:,1]-.03)/.06,0,1)*np.clip((.90-U_[:,1])/.04,0,1); T_=nrm(np.cross(N,np.cross(np.column_stack([-(P[:,2]-P[:,2].mean()),0*s_,P[:,0]-P[:,0].mean()]),N))); T_=-T_; seam=np.exp(-((U_[:,1]-.93)/.035)**2); st_=(np.sin(s_*2*np.pi/.0030)>.1)*np.exp(-((U_[:,1]-1.0)/.02)**2); N2=nrm(N-T_*(np.cos(s_*2*np.pi/.0021)*.42*on*neck_)[:,None]); col=tc[None]*(.95+.10*rib*on)[:,None]*(1-.55*seam)[:,None]*(1+.10*(vn(P*1.9/.004)-.5))[:,None]; col=np.where((U_[:,1]<-.05)[:,None],col*.8,col); ro=np.full(n,.86 if sc_==1 else .40)+(0 if sc_==1 else .12*(vn(P*1.9/.006)-.5)); N2=N2 if sc_==1 else nrm(N2+.10*np.stack([vn(P*1.9/.0045+7*q)-.5 for q in range(3)],1)); met=np.zeros(n); sk=np.zeros(n); print('   band colour',np.round(srgb(tc)*255),int(q_.sum()))
        else:
            col,ro=handcolor(P,N,r,p['name'][-1],tone,hx,hf); sd_=p['name'][-1]; a_=template_joints(r,sd_); wr_=a_['wrist']; mid=nrm((a_['f3']+a_['f4'])/2-wr_); lat=nrm((a_['f2']-a_['f5'])-((a_['f2']-a_['f5'])@mid)*mid); up=np.cross(mid,lat)*(1 if sd_=='R' else -1); th_=a_['f1']-wr_
            if (th_-th_@mid*mid)@up>0: up=-up
            g_=1.9; jm={q:v*g_ for q,v in a_.items()}; Pm=P*g_; e_=.00025; h0,cr,ve=handfield(Pm,jm,up,lat,mid,None); gr=np.stack([(handfield(Pm+np.eye(3)[q]*e_,jm,up,lat,mid,None)[0]-h0)/e_ for q in range(3)],1); gr-=(gr*N).sum(1,keepdims=True)*N; l_=np.linalg.norm(gr,axis=1,keepdims=True); gr*=np.minimum(1,.9/np.maximum(1e-6,l_)); N2=nrm(N-gr); dk=np.clip(1-(tone@np.array([.3,.6,.1]))/.42,0,1); col=col*(1-(.13+.07*dk)*cr)[:,None]*(1-ve[:,None]*np.array([.10,.05,.02])); col*=(1+.10*(vn(Pm/.004)-.5)+.12*(vn(Pm/.011)-.5))[:,None]; met=np.zeros(n); sk=np.ones(n)
        NM=r['nmat'](p['W']).astype(np.float32); mm=(NM[f]*w[...,None].astype(np.float32)).sum(1).reshape(-1,3,3); N3=nrm(np.einsum('ni,nij->nj',N2,mm)); del mm; base[yy,xx]=col; nm[yy,xx]=N3; mat[yy,xx]=np.stack([np.ones(n),ro,np.where(met>.5,1.,.5*sk)],1); have[yy,xx]=True; allP.append(P);allN.append(N);YY.append(yy);XC.append(xx)
    P,N,yy,xx=np.vstack(allP),np.vstack(allN),np.concatenate(YY),np.concatenate(XC); HX=np.vstack([p['X'] for p in hd['parts']])*pl['s']+pl['t']; ho=np.r_[0,np.cumsum([len(p['X']) for p in hd['parts']])]; HF=np.vstack([p['F']+o for p,o in zip(hd['parts'],ho)]); AX_=np.vstack([XX,HX]); AF=np.vstack([FF,HF+len(XX)]); s_=np.random.default_rng(0).choice(len(P),min(len(P),260000),replace=False); ao=occlusion(P[s_],N[s_],AX_,AF,n=72,R1=.085,res=1100); d,j=cKDTree(np.column_stack([P[s_],N[s_]*.01])).query(np.column_stack([P,N*.01]),k=4,workers=2); w=1/(d+.0005); mat[yy,xx,0]=(ao[j]*w).sum(1)/w.sum(1)
    print('   baked body',round(time.time()-t0,1),'s, used',round(have.mean(),2)); return parts,{'base':bleed(base,have),'nrm':bleed(nm,have),'mat':bleed(mat,have),'have':have}
PAIR={'toneb':'toneh','dachaman':'dachamanh','tonyt':'tonyth','oxb':'oxh'}
if __name__=='__main__':
    from t_bakeh import tclose
    for k in sys.argv[1:]:
        parts,Vw,r,occ,pl,hd=make_body(k,PAIR[k]); parts,tex=bake_body(k,parts,Vw,r,occ,hd,pl); 
        for p in parts: p['G']=r['togame'](p['X'],p['W']); p['GN']=r['tonormal'](p['N'],p['W'])
        pickle.dump(dict(parts=[{a:b for a,b in p.items() if a not in('hi','tex','ex','rg','par','rawborder','ring','cav','hems')} for p in parts],tex={a:b.astype(np.float16) if b.dtype!=bool else b for a,b in tex.items()},J=r['J'],bind=r['bind'],g=r['g']),open(O+k+'_fin.pkl','wb')); X=np.vstack([p['G'] for p in parts]); off=np.r_[0,np.cumsum([len(p['X']) for p in parts])]; F=np.vstack([p['F']+o for p,o in zip(parts,off)]); uv=np.vstack([p['uv'] for p in parts]); cv2.imwrite(f'/tmp/b_{k}.jpg',np.hstack([tclose(X,F,uv,tex,y,0,(0,.85,2.05),900) for y in(0,-40,-90,180)])); print(k,'done')
