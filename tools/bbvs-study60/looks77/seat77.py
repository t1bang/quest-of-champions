# seat77.py : hair and beard sit on the skin exactly where the pictures show them, and the skin under them never comes through
import cv2,numpy as np
from scipy.spatial import cKDTree
from make77 import *
from sculpt75 import raster,cam
def deep_(X,F,gv,v): z,_=raster(cam(X,v,gv.S,gv.by[v]),F,gv.S); return np.where(z<-1e20,-9.,z/U)
def seat(q,X,F,gv,M,views=('front','left','right'),deep=.007,near=.05,rows=None,log=True):
    """hair over bare skin goes under it: a clean hairline, no crumbs on the forehead or the cheeks"""
    S=gv.S; V=q['X'].copy(); tot=0
    for v in views:
        bare=(gv.cl[v]==0)&~M[v]; k,l,s,_=cv2.connectedComponentsWithStats(bare.astype(np.uint8)); bare=np.isin(l,[i for i in range(1,k) if s[i,4]>900])
        if rows: bare[:rows[0]]=False; bare[rows[1]:]=False
        d=cv2.distanceTransform(bare.astype(np.uint8),cv2.DIST_L2,5); z=deep_(X,F,gv,v); p=proj(V,v,S,gv.by[v]); x=np.clip(np.round(p[:,0]).astype(int),0,S-1); y=np.clip(np.round(p[:,1]).astype(int),0,S-1); w=np.clip((d[y,x]-1.)/5.,0,1); h=V@DIR[v]-z[y,x]; go=np.maximum(0,h+deep)*w*(h>-near)*(h<.10)*(z[y,x]>-8); V-=np.asarray(DIR[v],float)[None]*go[:,None]; tot+=int((go>.003).sum())
    log and print('  ',q['name'],'corners over bare skin sunk',tot); q['X']=V; return q
def neckin(sk,b,ring,pl,room=.030,most=.045,acts=(1,2,3),low=9.):
    """the neck under a beard is drawn in, so it stays under it when the head turns or the jaw drops"""
    X=sk['X']; n=vnorm(b['X'],b['F']); c=(np.asarray(ring['c'])-np.asarray(pl['t']))/pl['s']; r=b['X']-c; r[:,1]=0; r=nrm(r); o=(n*r).sum(1)>.15; hh=((X*pl['s']+np.asarray(pl['t']))-ring['c'])@ring['ax']; k=np.clip((hh-.004)/.022,0,1); lo=(X[:,1]<b['X'][:,1].max()-.10)&((X[:,1]<low)|(X[:,2]<.13)); need=np.zeros(len(X)); 
    for a,m in((None,room),*((i,room*.6) for i in acts)):
        Xb=b['X'][o]+(b['D'][o][:,a] if a is not None else 0); Xs=X+(sk['D'][:,a] if a is not None else 0); d,j=cKDTree(Xb).query(Xs); s=((Xs-Xb[j])*n[o][j]).sum(1); need=np.maximum(need,np.where((d<.11),s+m,0))
    need=np.clip(need,0,most)*lo*k; _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); G=wi[sk['F']]; m=wi.max()+1; e=np.zeros(m); np.maximum.at(e,wi,need); _,A,_=lap(G,m); kk=np.zeros(m); kk[wi]=k*lo
    for _ in range(12): e=np.maximum(.5*e+.5*(A@e),e*.92)*np.clip(kk*4,0,1)
    r=X-c; r[:,1]=0; rl=np.linalg.norm(r,axis=1); r=r/np.maximum(1e-6,rl)[:,None]; face=np.clip((X[:,1]-c[1]-.10)/.04,0,1); y=X-r*(np.minimum(e[wi],rl*.45)*(1-face*(X[:,2]>.12)))[:,None]; sk['X']=y; print('   neck under the beard drawn in: corners',int((e[wi]>.004).sum()),'by up to',round(float(e.max()),3)); return sk
def scalp(gv,M,low,then=None):
    """between the locks one sees the roots, not bare skin"""
    from gear77 import vn
    S=gv.S; dt=cv2.distanceTransform(M['front'].astype(np.uint8),cv2.DIST_L2,5); a=np.asarray(gv.alb['front'][M['front']],float); l=a@np.array([.3,.6,.1]); dark=np.median(a[l<np.percentile(l,45)],0)
    def fn(P,N,N2,col,ro,cl):
        if then is not None: col,N2,ro=then(P,N,N2,col,ro,cl)
        p=proj(P,'front',S,gv.by['front']); x=np.clip(p[:,0].astype(int),0,S-1); y=np.clip(p[:,1].astype(int),0,S-1); w=np.clip((dt[y,x]-4)/10.,0,1)*np.clip((N[:,2]+.6)/.3,0,1); w=np.maximum(w,np.clip((.25-N[:,2])/.3,0,1)); w=w*np.clip((P[:,1]-low)/.03,0,1); return col*(1-w)[:,None]+dark[None]*(.55+.7*vn(P/.004))[:,None]*w[:,None],N2,ro*(1-w)+.85*w
    return fn
def lipclean(P0,cm,then=None):
    """grey or white crumbs round the lips take the colour of the lips and skin beside them"""
    P0=np.asarray(P0); xm=(P0[:,0].min()+P0[:,0].max())/2; hw=np.ptp(P0[:,0])/2; ym=P0[:,1].mean(); zl=P0[:,2].max()
    def fn(P,N,N2,col,ro,cl):
        if then is not None: col,N2,ro=then(P,N,N2,col,ro,cl)
        i=np.where((np.abs(P[:,1]-ym)<1.7*cm)&(np.abs(P[:,0]-xm)<1.30*hw)&(P[:,2]>zl-3.2*cm)&(cl[:,0]>.55))[0]
        if len(i)<50: return col,N2,ro
        c=col[i]; sat=(c.max(1)-c.min(1))/np.maximum(1e-4,c.max(1)); l=c@np.array([.3,.6,.1]); ok=sat>np.median(sat)*.86
        if ok.sum()<50: return col,N2,ro
        d,j=cKDTree(P[i][ok]).query(P[i],k=24); k=1/(d+.002); near=(c[ok][j]*k[...,None]).sum(1)/k.sum(1)[:,None]; ls=np.median(sat[ok][j],1); w=np.clip((.84*ls-sat)/(.16*ls),0,1)*np.clip((l/np.maximum(1e-4,near@np.array([.3,.6,.1]))-.95)/.25,0,1); col=col.copy(); col[i]=c*(1-w[:,None])+near*w[:,None]; print('   crumbs round the lips',int((w>.5).sum())); return col,N2,ro
    return fn
def lidout(parts,room=.004):
    """no eyeball comes through a lid or cheek, whatever the face does"""
    sk=[p for p in parts if p['name']=='skin'][0]; X,D=sk['X'],sk['D']; m=0.
    for p in parts:
        if p['name'] not in('eye0','eye1'): continue
        C,r=np.asarray(p['C'][0],float),float(p['C'][1]); r=max(r,float(np.percentile(np.linalg.norm(p['X']-C,axis=1),98))); d0=np.linalg.norm(X-C,axis=1); i=np.where(d0<r*1.9)[0]; want=r+np.minimum(d0[i]-r,room)
        for a in range(D.shape[1]):
            v=X[i]+D[i,a]-C; d=np.linalg.norm(v,axis=1); g=np.maximum(0,want-d)*(v[:,2]>-.2*r); D[i,a]+=v/np.maximum(1e-6,d)[:,None]*g[:,None]; m=max(m,float(g.max()))
    print('   lids kept off the eyeballs by up to',round(m,4)); return parts
def neckclean(ring,pl,H=.034,hairfrom=.020,then=None,chin=False):
    """the throat keeps its own even skin: painted chin shadows, stray hair and beard end above the join with the body"""
    from gear77 import vn
    def fn(P,N,N2,col,ro,cl):
        if then is not None: col,N2,ro=then(P,N,N2,col,ro,cl)
        Q=P*pl['s']+np.asarray(pl['t'])-ring['c']; hh=Q@ring['ax']; d=np.linalg.norm(Q-hh[:,None]*ring['ax'],axis=1); g_=np.array([.3,.6,.1]); l=col@g_; f=(P[:,2]>.10)&(cl[:,0]>.9)&(hh>.06); ok=f&(l>np.percentile(l[f],35))&(l<np.percentile(l[f],80)); tone=np.median(col[ok],0)*.94; lt=tone@g_; h2=hh+.010*(vn(P/.022)-.5)+.004*(vn(P/.006)-.5); hair=np.clip((cl[:,5]-.35)/.3,0,1); w=np.clip((H-h2)/(.45*H),0,1)*(d<.115); w=w*(1-hair*np.clip((h2-hairfrom)/.008,0,1)); w=w*(1-np.clip((Q[:,2]-.040)/.012,0,1)*np.clip((h2-.007)/.006,0,1)*np.clip((cl[:,5]-.2)/.3,0,1)) if chin else w; w=w*w*(3-2*w); c=tone*(np.clip(l/lt,.42,1.25)**.30)[:,None]*(.97+.06*vn(P/.004))[:,None]; print('   throat cleaned: texels',int((w>.5).sum()),'tone',tone.round(3).tolist()); return col*(1-w)[:,None]+c*w[:,None],nrm(N2*(1-.8*w)[:,None]+N*(.8*w)[:,None]),ro*(1-w)+.54*w
    return fn
