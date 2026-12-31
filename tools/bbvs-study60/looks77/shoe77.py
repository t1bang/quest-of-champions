from scipy.spatial import cKDTree
# shoe77.py : shoes and boots with a clean shape. the outline comes from the side picture, the width from a real last
import sys; sys.path[:0]=['/home/claude/n3/m4']
from geo77 import *
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
# all in thousandths of the picture: x along the foot as in the side picture, y up from the floor. back: heel line upwards, front: from the toe tip up along the instep, top: sole edge against the upper
SH={
'kir':dict(back=[(-72,2),(-72,14),(-71,30),(-70,45),(-67,62),(-63,75),(-62,88),(-62,112)],front=[(100,4),(110,14),(113,24),(111,33),(104,42),(92,48),(76,52),(60,56),(50,63),(41,74),(33,86),(26,97),(20,106),(19,114)],top=[(-72,29),(-40,26),(-5,21),(18,17),(45,14),(70,14),(95,20),(113,30)],floor=[(-72,7),(-62,2),(-40,1),(40,0),(75,2),(95,7),(113,18)],ball=34,heel=28.5,shaft=28,lip=1.6,round=2.5),
'tib':dict(back=[(-91,2),(-92,14),(-91,36),(-89,50),(-86,62),(-82,75),(-79,90),(-79,105),(-80,120),(-82,138),(-82,150)],front=[(92,6),(102,14),(103,24),(100,34),(94,42),(86,48),(74,53),(60,56),(47,59),(38,64),(29,73),(19,83),(9,91),(2,101),(-2,112),(-4,124),(-6,138),(-6,150)],top=[(-92,38),(-60,34),(-35,29),(-10,22),(15,18),(42,17),(65,20),(85,28),(103,38)],floor=[(-92,3),(-80,0),(-42,0),(-39,5),(-35,12),(-22,7),(-4,2),(40,0),(65,2),(85,8),(103,18)],ball=36.5,heel=31,shaft=31,lip=3.4,round=2.7),
'gpb':dict(back=[(-104,2),(-106,14),(-105,38),(-103,55),(-100,75),(-98,95),(-97,118)],front=[(68,4),(78,14),(80,24),(78,34),(72,42),(63,48),(52,52),(40,57),(29,64),(18,74),(8,84),(0,94),(-6,104),(-8,118)],top=[(-106,38),(-75,31),(-40,26),(-10,22),(12,21),(40,24),(60,30),(80,40)],floor=[(-106,8),(-95,4),(-60,2),(-10,0),(25,0),(50,3),(68,8),(80,16)],ball=37,heel=31.5,shaft=31,lip=3.2,round=2.6),
'jbb':dict(back=[(-93,2),(-94,12),(-92,43),(-89,60),(-85,75),(-82,87),(-82,110),(-84,122),(-84,140)],front=[(88,6),(99,14),(101,25),(99,35),(93,44),(83,50),(70,55),(56,58),(45,63),(36,71),(26,81),(16,91),(8,101),(3,113),(1,126),(1,140)],top=[(-94,43),(-65,37),(-40,31),(-20,24),(5,17),(35,15),(60,17),(80,25),(101,38)],floor=[(-94,5),(-84,1),(-44,0),(-41,5),(-37,13),(-24,8),(-6,2),(30,0),(60,2),(82,7),(101,17)],ball=38,heel=33,shaft=34,lip=3.0,round=2.7)}
SH.update(
bos=dict(back=[(-94,2),(-98,6),(-99,14),(-99,28),(-96,37),(-94,42),(-93,50),(-90,62),(-87,75),(-85,84),(-85,95),(-85,105),(-83,111),(-77,113),(-76,150)],front=[(70,1),(90,5),(106,10),(115,15),(118,22),(117,30),(113,38),(108,44),(99,48),(86,52),(70,56),(56,60),(46,66),(36,72),(28,78),(20,84),(14,90),(8,97),(3,104),(-1,112),(-5,122),(-9,130),(-14,136),(-15,150)],top=[(-97,38),(-80,35),(-60,33.5),(-40,32.5),(-20,30),(0,27),(20,25.5),(40,25),(60,25.5),(80,27),(95,30),(105,33.5),(116,38)],floor=[(-99,10),(-92,5),(-82,3),(-60,2),(0,2),(30,0),(60,2),(80,4),(96,8),(108,12),(118,20)],sock=[(-110,113),(-85,111),(-70,110),(-50,112),(-36,117),(-28,120),(-24,127),(-10,131),(0,133),(20,137),(60,145)],ball=45,heel=40,shaft=33,lip=3.0,round=2.4),
tny=dict(back=[(-92,2),(-103,8),(-104,18),(-103,28),(-95,37),(-93,48),(-90,62),(-87,75),(-84,84),(-76,93),(-74,130)],front=[(78,3),(100,8),(109,14),(111,22),(110,29),(106,36),(99,41),(90,45),(78,49),(65,52),(54,56),(46,61),(37,68),(28,75),(21,83),(14,91),(8,98),(2,104),(-2,115),(-4,130)],top=[(-104,38),(-83,33),(-68,35),(-53,38),(-38,36),(-18,31),(-3,27),(12,24),(42,23),(72,23),(92,26),(110,34)],floor=[(-104,9),(-90,2),(-68,0),(-40,1),(-20,4),(-6,4),(6,1),(40,0),(62,1),(82,5),(98,10),(111,20)],sock=[(-110,96),(-85,86),(-77,75),(-66,67),(-52,65),(-40,68),(-26,76),(-16,84),(-10,95),(-2,105),(8,108),(60,135)],ball=42,heel=36,shaft=30,lip=3.0,round=2.7),
jor=dict(back=[(-94,2),(-96,14),(-94,32),(-92,50),(-89,62),(-87,75),(-86,90),(-86,105),(-86,117),(-78,126),(-76,150)],front=[(98,2),(102,12),(101,20),(97,30),(88,37),(72,41),(58,44),(47,50),(34,58),(24,66),(13,74),(5,83),(1,93),(0,105),(-1,118),(-4,130),(-12,140),(-14,150)],top=[(-96,19),(-50,17),(0,15),(40,14),(70,15),(102,19)],floor=[(-96,4),(-88,1),(-60,0),(60,0),(90,1),(102,6)],ball=37.5,heel=32,shaft=29,lip=2.4,round=2.6),
saa=dict(back=[(-98,2),(-110,10),(-111,20),(-106,32),(-101,42),(-98,54),(-96,64),(-93,74),(-90,82),(-87,92),(-84,98),(-76,106),(-75,130)],front=[(93,2),(108,10),(115,20),(114,28),(108,38),(96,46),(80,50),(64,54),(50,61),(38,69),(27,76),(17,85),(10,95),(3,105),(-7,114),(-11,130)],top=[(-108,42),(-85,36),(-60,31),(-40,29),(-10,28),(10,24),(30,22),(60,20),(90,22),(105,28),(114,31)],floor=[(-111,14),(-104,5),(-94,1),(-40,0),(-20,2),(0,1),(60,0),(85,1),(100,6),(114,20)],sock=[(-110,96),(-88,86),(-78,77),(-60,73),(-42,77),(-28,88),(-16,99),(-6,107),(8,108),(20,112),(60,140)],ball=43,heel=37,shaft=29,lip=3.2,round=2.7),
ike=dict(back=[(-95,2),(-103,12),(-102,22),(-99,35),(-96,45),(-93,58),(-90,68),(-88,78),(-86,84),(-77,93),(-75,130)],front=[(104,2),(120,7),(129,15),(129,26),(126,33),(118,43),(108,47),(95,50),(80,54),(68,62),(58,70),(48,79),(41,90),(35,98),(31,107),(20,117),(8,130)],top=[(-100,40),(-85,37),(-60,33),(-40,31),(-20,31),(10,26),(40,23),(70,21),(95,23),(115,28),(128,33)],floor=[(-103,10),(-94,2),(-80,0),(-25,0),(-15,4),(20,4),(32,0),(80,0),(100,1),(114,6),(128,14)],ball=46.5,heel=40,shaft=33,lip=3.4,round=2.7),
lou=dict(back=[(-96,2),(-98,20),(-97,40),(-95,56),(-92,68),(-89,78),(-86,83),(-77,91),(-75,130)],front=[(95,5),(110,9),(111,14),(107,21),(104,28),(96,34),(82,38),(66,41),(52,46),(40,53),(31,61),(23,69),(14,79),(8,88),(1,96),(-9,106),(-13,130)],top=[(-98,27),(-70,24),(-40,20),(-20,13),(0,8),(20,7),(50,7),(80,10),(110,16)],floor=[(-98,0),(-40,0),(-34,3),(-31,12),(-20,9),(0,2),(12,0),(55,0),(80,4),(100,8),(110,11)],ball=37.5,heel=31.5,shaft=27,lip=2.0,round=2.6),
jay=dict(back=[(-95,2),(-103,8),(-104,18),(-103,30),(-101,45),(-99,55),(-94,62),(-83,71),(-79,115)],front=[(94,2),(110,8),(119,15),(120,24),(117,31),(113,39),(104,46),(90,50),(75,54),(62,60),(50,67),(40,74),(29,82),(16,91),(6,101),(2,115)],top=[(-102,30),(-80,28),(-40,25),(0,22),(40,21),(70,22),(95,26),(118,31)],floor=[(-104,8),(-94,2),(-60,1),(60,0),(88,1),(105,6),(118,12)],ball=43,heel=37,shaft=31,lip=3.0,round=2.7))
def last(s):
    """half width of a shoe along its length, 1 at the ball"""
    x=[0,.012,.035,.075,.13,.22,.34,.46,.58,.68,.76,.84,.90,.945,.975,.992,1.]; y=[0,.30,.52,.70,.80,.82,.79,.82,.92,.99,1.0,.955,.85,.70,.50,.29,0]; from scipy.interpolate import PchipInterpolator; return PchipInterpolator(x,y)(np.clip(s,0,1))
def solid(k,g=.00165):
    c=SH[k]; q=lambda n:np.array(c[n],float)/1000.; B,Fr,Tp,Fl=q('back'),q('front'),q('top'),q('floor'); u0,u1=B[:,0].min(),Fr[:,0].max(); y1=min(B[-1,1],Fr[-1,1]); uu=np.arange(u0-.012,u1+.012,g); yy=np.arange(-.008,y1+.008,g); vv=np.arange(-.060,.060+g/2,g)
    ub=np.interp(yy,B[:,1],B[:,0]); uf=np.interp(yy,Fr[:,1],Fr[:,0]); st=np.interp(uu,Tp[:,0],Tp[:,1]); fl=np.interp(uu,Fl[:,0],Fl[:,1]); s=(uu-u0)/(u1-u0); W=last(s)*c['ball']/1000.; hs=c['heel']/c['ball']/.80; W*=np.interp(s,[0,.25,.55,1],[hs,hs,1,1]); 
    # height of the instep over every place along the foot
    o=np.argsort(Fr[:,0]); h=np.interp(uu,Fr[o,0],Fr[o,1]); T_=Fr[Fr[:,0].argmax():][::-1]; h=np.interp(uu,T_[:,0],T_[:,1]) if k in('jor','saa','ike','lou','jay','tny','bos') else h; h=np.where(uu>u1,0,h); lim=np.interp(uu,[u0,u0+.03,u0+.075,u0+.12],[.050,.056,.066,.200]); h1=np.minimum(h,lim); Uu,Yy,Vv=np.meshgrid(uu,yy,vv,indexing='ij'); cen=-.0035*np.clip(s,0,1)**2; v=Vv-cen[:,None,None]; w=np.maximum(W,1e-4)[:,None,None]
    # upper: rises from the edge of the footprint with a round shoulder, also over the toe
    from scipy.ndimage import distance_transform_edt
    g2=g/2; ua=np.arange(uu[0],uu[-1],g2); va=np.arange(vv[0],vv[-1],g2); sa=(ua-u0)/(u1-u0); Wa=last(sa)*c['ball']/1000.*np.interp(sa,[0,.25,.55,1],[hs,hs,1,1]); ca=-.0035*np.clip(sa,0,1)**2; m2=(np.abs(va[None]-ca[:,None])<Wa[:,None])&((sa>0)&(sa<1))[:,None]; d2=(distance_transform_edt(m2)-distance_transform_edt(~m2))*g2; d2=gaussian_filter(d2.astype(np.float32),2.); from scipy.interpolate import RegularGridInterpolator as RG; D2=RG((ua,va),d2,bounds_error=False,fill_value=-.02)(np.stack(np.meshgrid(uu,vv,indexing='ij'),-1))
    ut=u1-.024; hc=np.minimum(np.where(uu>ut,np.interp(ut,uu,h),h),lim); hc=gaussian_filter(hc,3.); Rk=np.interp(s,[0,.35,.70,1.],[.016,.022,.030,.027])[:,None]; q_=np.clip(D2/Rk,0,1); gg=(1-(1-q_)**2.35)**(1/2.1); y0=np.minimum(st,hc-.004); H=y0[:,None]+(hc-y0)[:,None]*gg; f1=np.minimum(D2[:,None,:]*1.1,(H[:,None,:]-Yy)*.8); f1=np.where((Yy<st[:,None,None]),np.minimum(f1,D2[:,None,:]),f1)
    # heel, instep ridge and shaft: ovals, one per height
    bw=np.interp(yy,[0,.030,.060,.085,.110,.15],np.array([.98,.98,.93,.95,1.,1.])*np.array([c['heel'],c['heel'],c['heel'],c['shaft'],c['shaft'],c['shaft']])/1000.); uc,a=(ub+uf)/2,np.maximum(.004,(uf-ub)/2); r2=(np.abs(Uu-uc[None,:,None])/a[None,:,None])**2.5+(np.abs(v)/bw[None,:,None])**2.35; f2=(1-r2**(1/2.4))*np.minimum(bw,a)[None,:,None]
    k_=.0035; d=f1-f2; up=np.maximum(f1,f2)+np.maximum(0,k_-np.abs(d))**2/(4*k_); up=np.minimum(up,Yy-st[:,None,None]+.006); up=np.minimum(up,y1-Yy)
    # sole: a slab with a small lip round the upper
    lip=c['lip']/1000.; f0=np.minimum(np.minimum((W+lip)[:,None,None]-np.abs(v),st[:,None,None]-Yy),Yy-fl[:,None,None]); ends=np.minimum(uu-(u0-lip*.7),(u1+lip*.7)-uu)[:,None,None]; f0=np.minimum(f0,ends); f0=np.where(W[:,None,None]>.002,f0,-.01); f=np.maximum(up,f0-.0004)
    f=gaussian_filter(f.astype(np.float32),.75); V,F,_,_=marching_cubes(f,0.); V=V*g+np.array([uu[0],yy[0],vv[0]]); q=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=F if (q*V[F[:,0]]).sum()>0 else F[:,::-1]; _,A,_=lap(F,len(V))
    for i in range(18): V=V+(.45 if i%2==0 else -.47)*(A@V-V)
    return V,F,dict(st=(Tp[:,0],Tp[:,1]),u0=u0,u1=u1,top=y1)
def frame(k,s,r,hem=None):
    """where the shoe stands: the shaft in the middle of the trouser hem, turned like the foot of the skeleton"""
    a,t=r['A']['Ankle'+s],r['A']['Toe'+s]; d=np.array([t[0]-a[0],0,t[2]-a[2]]); d/=np.linalg.norm(d); sg=1. if s=='L' else -1.; lat=np.array([sg*d[2],0,-sg*d[0]]); lat=lat if lat[0]*sg>0 else -lat; c=SH[k]; q=np.array(c['back'],float),np.array(c['front'],float); y=(hem[1] if hem is not None else a[1]+.02)*1000; um=(np.interp(y,q[0][:,1],q[0][:,0])+np.interp(y,q[1][:,1],q[1][:,0]))/2000.; at_=(hem if hem is not None else a); o=np.array([at_[0],0,at_[2]])-d*um; return o,d,lat
def put(V,fr): o,d,l=fr; return o+V[:,:1]*d+V[:,1:2]*np.array([0,1.,0])+V[:,2:]*l
def fit(B,k,log=True):
    """the lumpy shoes of the sculpt go, clean ones take their place"""
    from bod77 import SI,SLOTS,four4,carry,U
    i=[j for j,p in enumerate(B.L) if p['name']=='shoes'][0]; old=B.L[i]; pn=[p for p in B.L if p['name']=='pants'][0]; V,F,inf=solid(k); XX=[];FF=[];WW=[];FR={}
    for s in'LR':
        sg=1 if s=='L' else -1; C=[c for c in pn['C'] if c[:,1].mean()<.25 and c[:,0].mean()*sg>0]; c=max(C,key=len) if C else None; hem=np.array([(c[:,0].min()+c[:,0].max())/2,c[:,1].mean(),(c[:,2].min()+c[:,2].max())/2]) if c is not None else None; fr=frame(k,s,B.r,hem); FR[s]=fr; X=put(V,fr); G=F; qv=np.cross(X[G[:,1]]-X[G[:,0]],X[G[:,2]]-X[G[:,0]]); G=G if (qv*(X[G[:,0]]-X.mean(0))).sum()>0 else G[:,::-1]
        X=inside(X,G,pn,sg,c,log) if k in('ike','jay','lou','saa','jor','tny','bos') and c is not None else X
        m=old['X'][:,0]*sg>0; f=old['F'][m[old['F']].all(1)]; u=np.unique(f); rn=-np.ones(len(m),int); rn[u]=np.arange(len(u)); W=carry(old['X'][u],rn[f],old['W'][u],X); _,A,_=lap(G,len(X))
        for _ in range(30): W=.5*W+.5*(A@W)
        tj=(B.r['A']['Toe'+s]-fr[0])@fr[1]; t=np.clip((V[:,0]-(tj-.016))/.030,0,1); t=t*t*(3-2*t); a_,b_=SI['Ankle'+s],SI['Toe'+s]; q=W[:,a_]+W[:,b_]; W[:,b_]=q*t; W[:,a_]=q*(1-t)
        if k in('ike','jay','lou','saa','jor','tny','bos') and c is not None:      # what is inside the trouser leg moves with the leg, not with the foot
            hy=c[cKDTree(c[:,[0,2]]).query(X[:,[0,2]])[1],1]; u=np.clip((X[:,1]-hy+.012)/.020,0,1); u=(u*u*(3-2*u))[:,None]; sh=np.zeros(W.shape[1]); sh[SI['Shin'+s]]=1; W=W*(1-u)+sh*u
        XX.append(X); FF.append(G+len(X)*(s=='R')); WW.append(four4(W)); log and print('   shoe',s,'hem at',None if hem is None else hem.round(3).tolist(),'heel at',fr[0].round(3).tolist(),'turned %.1f'%np.degrees(np.arctan2(fr[1][0],fr[1][2])))
    B.L[i]=dict(old,X=np.vstack(XX),F=np.vstack(FF),W=np.vstack(WW),C=[],painter=painter(k,FR,inf)); return B
def inside(X,G,pn,sg,C,log=True,gap=.0085):
    """what stands higher than the hem stays inside the trouser leg"""
    from bod77 import vnorm
    from sculpt75 import lap as lap_
    PX,PF=pn['X'],pn['F']; N=vnorm(PX,PF); m=(PX[:,0]*sg>0)&(PX[:,1]<.26); Q,QN=PX[m],N[m]; t=cKDTree(Q); tc=cKDTree(C[:,[0,2]]); X=X.copy(); ax=(C.min(0)+C.max(0))/2; mv=np.zeros(len(X)); _,A,_=lap_(G,len(X))
    for it in range(8):
        d2,j=tc.query(X[:,[0,2]]); hem=C[j,1]; up=np.clip((X[:,1]-hem+.004)/.006,0,1); i=np.where(up>0)[0]
        if not len(i): break
        d,q=t.query(X[i],k=6); w=1/(d+.002); w/=w.sum(1,keepdims=True); s=(((X[i][:,None]-Q[q])*QN[q]).sum(2)*w).sum(1); n=(QN[q]*w[...,None]).sum(1); n[:,1]=0; n/=np.maximum(1e-6,np.linalg.norm(n,axis=1))[:,None]; e=np.maximum(0,s+gap)*up[i]; D=np.zeros_like(X); D[i]=-n*e[:,None]
        for _ in range(3): D=np.where((np.abs(D).sum(1)>0)[:,None],.6*D+.4*(A@D),D)
        X=X+D; mv+=np.linalg.norm(D,axis=1)
        if e.max()<.0006: break
    log and print('   shoe kept inside the leg: corners moved',int((mv>.0005).sum()),'by up to',round(float(mv.max())*1000,1),'mm'); return X
def painter(k,FR,inf):
    from bod77 import VIEW,DIR,U
    def f(P,N,Vw,alb,det):
        S=Vw.S; n=len(P); col=np.zeros((n,3)); dn=np.zeros((n,3)); W=np.zeros(n)
        ok={v:cv2.erode(((Vw.cl[v]==6)&(Vw.im[v][...,3]>200)).astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32) for v in('front','left','back')}
        for s in'LR':
            o,d,l=FR[s]; i=np.where((P[:,0]>0)==(s=='L'))[0]; q=P[i]-o; u,v,y=q@d,q@l,P[i,1]; nu,nl,ny=N[i]@d,N[i]@l,N[i,1]
            # from the side: the same picture serves both sides of the shoe
            p=np.column_stack([S/2+u*U,Vw.by['left']-np.maximum(y,.0045)*U]); g=lambda I:Vw.sample(np.asarray(I,np.float32),p); w=(np.abs(nl)+.06+.10*np.maximum(0,ny))**3.*np.clip((g(ok['left'])[:,0]-.6)/.4,0,1); c=g(alb['left']); e=g(det['left']); dv=np.asarray(DIR['left'],float); e=e[:,2:3]*np.sign(dv[0] if abs(dv[0])>.5 else 1)*0+e[:,2:3]; w_=w; col[i]+=c[:,:3]*w_[:,None]; dw=g(det['left']); dl=dw@dv; dn[i]+=(dw[:,2:3]*d+dw[:,1:2]*np.array([0,1.,0])+(dl*np.sign(nl+1e-6))[:,None]*l)*w_[:,None]; W[i]+=w_
            for vw,sg in(('front',1.),('back',-1.)):
                f_=N[i]@np.asarray(DIR[vw],float); p2=np.column_stack([S/2+sg*P[i,0]*U,Vw.by[vw]-np.maximum(y,.0045)*U]); g2=lambda I:Vw.sample(np.asarray(I,np.float32),p2); far=np.clip((u*sg-(-.02 if sg>0 else .015))/.03,0,1); w=(np.maximum(0,f_)+(.22*np.maximum(0,ny) if sg>0 else 0))**3.*far*np.clip((g2(ok[vw])[:,0]-.6)/.4,0,1)*(1.25 if sg>0 else 1.); col[i]+=g2(alb[vw])[:,:3]*w[:,None]; dn[i]+=g2(det[vw])*w[:,None]; W[i]+=w
        m=W>1e-5; col[m]/=W[m,None]; dn[m]/=W[m,None]; so=SH[k].get('sock')
        if so is not None:      # above the collar of the shoe one sees the sock
            so=np.array(so,float)/1000.
            for s in'LR': o,d,l=FR[s]; i=np.where((P[:,0]>0)==(s=='L'))[0]; q=P[i]-o; e=np.clip((P[i,1]-np.interp(q@d,so[:,0],so[:,1]))/.0016,0,1)[:,None]; rib=1+.25*np.sin(np.arctan2(q@l,q@d+.045)*44); col[i]=col[i]*(1-e)+np.array([.0095,.0095,.0105])[None]*rib[:,None]*e; dn[i]*=(1-.8*e)
        cl=np.zeros((n,8)); cl[:,6]=1; return col,dn,cl,np.clip(W/.02,0,1)*m
    return f
if __name__=='__main__':
    import face
    o=[]
    for k in(sys.argv[1:] or list(SH)):
        V,F,i=solid(k); X=np.column_stack([V[:,2],V[:,1],V[:,0]]); F=F[:,::-1]; print(k,len(V),len(F)); o.append(np.hstack([face.close(X,F,y,p,(0,.06,.20),420,col=np.tile([170.,180,190],(len(X),1))) for y,p in((-90,0),(0,5),(-40,20),(180,5),(0,85))]))
    cv2.imwrite('/tmp/m76/z.jpg',np.vstack(o))
