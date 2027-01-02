# hair100.py : drawn hair. Big tapered locks with fine strands painted on them, laid over the skull the way the drawing wears it
import numpy as np
from crayon75 import nrm,cKDTree
import gear100 as ge
class Skull:
    """how far the head reaches in every direction from a point inside it"""
    def __init__(s,g,sk):
        V=sk['V']; e=(g.J['eye_l']+g.J['eye_r'])/2; s.e=e; s.c=np.array([0,e[1]+.045,e[2]-.088]); k=V[:,1]>e[1]-.10; d=V[k]-s.c; s.r=np.linalg.norm(d,axis=1); s.t=cKDTree(d/s.r[:,None])
    def dir(s,th,ph): return np.stack([np.sin(th)*np.cos(ph),np.sin(ph),np.cos(th)*np.cos(ph)],-1)
    def rad(s,d): q,i=s.t.query(d,k=8); w=1/(q+.02)**2; return (s.r[i]*w).sum(-1)/w.sum(-1)
    def at(s,th,ph,off=0.): d=s.dir(np.radians(th),np.radians(ph)); return s.c+d*np.asarray(s.rad(d)+off)[...,None]
    def out(s,P,off):
        d=P-s.c; l=np.linalg.norm(d,axis=-1); u=d/l[...,None]; r=s.rad(u)+off; return s.c+u*np.maximum(l,r)[...,None]
    def up(s,P): return nrm(P-s.c)
W_=([0,.15,.45,.75,1.],[.62,.95,1.,.66,.05])
def sweep(P,w,h,U,nv=7,shape=W_):
    """a flat, tapered lock along a path; U says where its back looks"""
    n=len(P); T=nrm(np.gradient(P,axis=0)); A=nrm(U-T*(U*T).sum(1,keepdims=True)); B=np.cross(T,A); s=np.linspace(0,1,n); k=np.interp(s,*shape); an=np.arange(nv)/(nv-1)*2*np.pi+np.pi; ca,sa=np.cos(an),np.sin(an); lift=np.where(ca>0,1.,.35); V=P[:,None]+A[:,None]*(ca*lift)[None,:,None]*(h*k**.8)[:,None,None]+B[:,None]*sa[None,:,None]*(w*k)[:,None,None]; N=nrm(A[:,None]*(ca/np.maximum(.25,lift))[None,:,None]/h+B[:,None]*sa[None,:,None]/w); return V.reshape(-1,3),N.reshape(-1,3)
def locks(L,col,rng,nv=7,light=1.75,dark=.34,name='Lock',ro=.74,shape=W_,twist=0.):
    """L: list of (path, half width, half thickness, back direction, tone). one part with a cell of the picture for each lock"""
    n=len(L[0][0]); V=[];N=[];C=[];F=[]; col=np.array(col,float); f0=ge.grid(n,nv); k=0; s=np.linspace(0,1,n)
    for P,w,h,U,tn in L:
        v,nn=sweep(P,w,h,U,nv,shape); e=np.cross(v[f0[:,1]]-v[f0[:,0]],v[f0[:,2]]-v[f0[:,0]]); f=f0[:,::-1] if (e*nn[f0].mean(1)).sum()<0 else f0; c=(np.asarray(tn) if np.ndim(tn) else col*tn)*np.interp(s,[0,.16,.42,.62,1.],[dark,.72,light,1.,.62])[:,None]; V.append(v); N.append(nn); C.append(np.repeat(c,nv,0)); F.append(f+k); k+=len(v)
    p=ge.part(name,np.vstack(V),np.vstack(N),np.vstack(F),dict(C=np.vstack(C),ro=ro,cls=.09),ge.one('Head'),rib=n*nv,nv=nv); p['cs']=5; p['strands']=int(rng.integers(1,9999)); p['twist']=np.array([np.linalg.norm(np.diff(l[0],axis=0),axis=1).sum()/twist for l in L]) if twist else None; return p
def march(S,p0,flow,L,n,lift,least=.002,bend=None,rng=None,wob=0.):
    """walks over the skull: flow(p,s) says which way, lift(s) how high above the skin"""
    P=[np.array(p0,float)]; st=L/(n-1)
    for i in range(1,n):
        s=i/(n-1); p=P[-1]; u=S.up(p); f=np.array(flow(p,s),float); hold=lift(s); t=f-u*(f@u) if hold is not None else f; q=p+nrm(t)*st
        if hold is not None: d=q-S.c; l=np.linalg.norm(d); un=d/l; r=float(S.rad(un)); q=S.c+un*(r+max(least,hold))
        else: q=S.out(q[None],least)[0]
        P.append(q)
    return np.array(P)
def jit(rng,a): return rng.normal(0,a)
def swept(S,rng,o):
    """thick hair thrown back from the forehead, loose ends at the crown and the neck"""
    L=[]; col=o['col']; fr=o.get('front',18.); k=o.get('k',1.)
    def add(th,ph,flow,l,w,h,lift,tn=1.,least=.002): P=march(S,S.at(th,ph,-.002),flow,l,9,lift,least); L.append((P,w,h,S.up(P),tn*rng.uniform(.75,1.25)))
    # sides and back first, they lie underneath
    for th in np.arange(60,181,10.5):
        for sg in(1,-1):
            for ph,l in((-22,.055),(-6,.070),(12,.080),(30,.085)):
                if th>172 and sg<0: continue
                t_=sg*(th+jit(rng,3)); back=np.array([sg*.10,-.55-.25*(th>130),-1.0 if th<130 else -.25]); add(t_,ph+jit(rng,3)-(10 if th>120 else 0),lambda p,s,b=back:b+np.array([sg*.5*max(0,s-.7),.35*max(0,s-.75)*2,-.2*s]),l*k*rng.uniform(.85,1.25),.0090*k,.0046,lambda s:.003+.010*np.sin(np.pi*min(1,s*1.1))+.022*max(0,s-.7),.85)
    for row,(ph0,l,hh) in enumerate(((fr,.100,.030),(fr+10,.108,.036),(fr+23,.108,.036),(fr+38,.100,.032),(fr+54,.090,.026))):
        m=(15,14,12,10,7)[row]
        for i in range(m):
            u=(i+.5)/m*2-1; th=u*(66-7*row)+jit(rng,2.5); ph=ph0-(14*abs(u)**2.2)*(1-row*.15)+jit(rng,1.6); sw=o.get('sweep',.25); flow=lambda p,s,u=u:np.array([u*.55+sw*(1-s),.9-2.1*s,-.55-1.1*s]); up=hh*rng.uniform(.8,1.25)*k; add(th,ph,flow,l*k*rng.uniform(.8,1.25),.0100*k*rng.uniform(.75,1.25),.0054*k,lambda s,up=up:.002+up*np.sin(np.pi*min(1.,.12+s*.72))+(.014 if s>.8 else 0)*(s-.8)*5,1.)
    return L
def fringe(S,rng,o):
    """hair from the crown down to the brows, messy ends (Felix), or parted like a curtain (Diamond)"""
    L=[]; k=o.get('k',1.); part=o.get('part'); low=o.get('low',-8.); crown=o.get('crown',70.)
    def add(P,w,h,tn): L.append((P,w,h,S.up(P),tn*rng.uniform(.78,1.22)))
    def arc(t0,p0,t1,p1,n=9,lift=.014,end=.006,sway=0.,pw=.8):
        s=np.linspace(0,1,n); th=t0+(t1-t0)*s**pw+sway*np.sin(np.pi*s); ph=p0+(p1-p0)*s**1.15; off=.002+lift*np.sin(np.pi*np.clip(s*.9+.06,0,1))+end*s; return S.at(th,ph,0)+S.up(S.at(th,ph,0))*off[:,None]
    for lay,(lf,en) in enumerate(((.010,.004),(.017,.006),(.024,.009))):      # back and sides, three layers
        for th in np.arange(58+lay*6,181,12.):
            for sg in(1,-1):
                if th>174 and sg<0: continue
                e_=(-34 if th<105 else -45 if th<140 else -54)+lay*8+jit(rng,4); add(arc(sg*(th*.8+20),crown-4+jit(rng,3),sg*(th+jit(rng,4)),e_,lift=lf*k,end=en*k),.0125*k,.0052,.82+.12*lay)
    if part is None:
        for lay,(lf,en,dl) in enumerate(((.012,.005,0),(.020,.009,3.),(.027,.012,7.))):
            m=13-lay*2
            for i in range(m): u=(i+.5)/m*2-1; th=u*60+jit(rng,3); add(arc(u*40+jit(rng,8),crown+jit(rng,3),th,low+dl+8*abs(u)**2*-1+jit(rng,3.2),lift=lf*k,end=en*k,sway=jit(rng,9)),.0118*k*rng.uniform(.8,1.2),.0050,.9+.14*lay)
    else:
        for sg in(1,-1):
            for lay,(lf,dl) in enumerate(((.012,0.),(.020,2.),(.027,6.))):
                m=8-lay
                for i in range(m):
                    u=i/(m-1); t1=sg*(20+46*u)+part*0+jit(rng,2.5); p1=(low-22*u)+dl+jit(rng,2.5); t0=part+sg*(3+8*u); p0=crown-16+14*u; s=np.linspace(0,1,9); th=t0+(t1-t0)*np.sin(s*np.pi/2)**.9; ph=p0+(p1-p0)*s**1.9+9*np.sin(np.pi*s)*(1-.4*u); off=.002+lf*k*np.sin(np.pi*np.clip(s*.85+.08,0,1))+.007*s*k; b=S.at(th,ph,0); add(b+S.up(b)*off[:,None],.0125*k*rng.uniform(.85,1.2),.0054,.9+.14*lay)
    return L
def spikes(S,rng,o):
    """a strip of long hair over the middle that stands up and leans"""
    L=[]; k=o.get('k',1.); W=o.get('half',.036); front=o.get('front',18.)
    for row,ph in enumerate(np.linspace(front,168,o.get('rows',17))):
        for j,x in enumerate(np.linspace(-1,1,7)):
            x=x+jit(rng,.14); th=0. if ph<90 else 180.; p=S.at(th,ph if ph<90 else 180-ph,0); p=S.out(np.array([[x*W,p[1]+.03,p[2]+jit(rng,.004)]]),0)[0]; d=p-S.c; p=S.c+d/np.linalg.norm(d)*(S.rad(d/np.linalg.norm(d))-.003); u=S.up(p); l=(.082-.040*np.clip((ph-95)/70,0,1)-.012*np.clip((40-ph)/25,0,1))*k*rng.uniform(.70,1.25)*(1-.35*abs(x)**2); lean=np.array([x*.55+jit(rng,.16),.10,-.10-.95*np.clip((ph-25)/90,0,1)+jit(rng,.20)]); s=np.linspace(0,1,8); d0=nrm(u*.42+np.array([x*.10,.62,-.06-.30*np.clip((ph-60)/80,0,1)])); P=p+np.outer(s*l*.95,d0)+np.outer(s**2.1*l*.55,lean); L.append((P,.0092*k*rng.uniform(.75,1.2),.0052,nrm(np.repeat([[0,.25,1. if ph<80 else -.6]],8,0)+np.array([x*.8,0,0])),rng.uniform(.75,1.3)*(1.15 if ph<70 else 1.)))
    return L
def tufts(S,rng,o):
    """what comes out under a hat: at the temples, over the ears, at the neck, and if asked for on the forehead"""
    L=[]; k=o.get('k',1.)
    for th in np.arange(o.get('from',52),181,o.get('step',9.)):
        for sg in(1,-1):
            if th>175 and sg<0: continue
            for lay in(0,1):
                t=sg*(th+jit(rng,3)+lay*4); p0=(o.get('root',1) if th<120 else o.get('rootb',o.get('root',1)-10))+lay*3; l=(o.get('side',.040) if th<100 else o.get('neck',.060))*k*rng.uniform(.75,1.3); fl=np.array([sg*.25,-1.,-.35 if th<120 else -.10]); P=march(S,S.at(t,p0,-.002),lambda p,s,f=fl,sg=sg:f+np.array([sg*.9*max(0,s-.55),.5*max(0,s-.6),-.9*max(0,s-.55)]),l,8,lambda s:.004+.006*s+.016*max(0,s-.5)*k); L.append((P,.0088*k*rng.uniform(.8,1.2),.0042,S.up(P),rng.uniform(.75,1.2)))
    if o.get('bangs'):
        m=o['bangs']
        for i in range(m): u=(i+.5)/m*2-1; th=u*46+jit(rng,3); s=np.linspace(0,1,8); ph=o.get('brim',6.)+(o.get('low',-14.)-o.get('brim',6.)+jit(rng,4))*s; t_=th+o.get('sway',10.)*s*(1 if rng.random()<.6 else -.5); b=S.at(t_,ph,0); P=b+S.up(b)*(.004+.010*s)[:,None]; L.append((P,.0068*k*rng.uniform(.7,1.2),.0034,S.up(P),rng.uniform(.75,1.2)))
    return L
def bunch(S,rng,o):
    """a big bun of fat curls on top of the head"""
    L=[]; c=S.at(0,90,0)+np.array(o.get('at',(0,.040,-.020))); R=np.array(o.get('R',(.070,.050,.064))); m=o.get('n',34); g_=np.pi*(3-5**.5)
    for i in range(m):
        y=1-(i+.5)/m*1.7; r=np.sqrt(max(0,1-y*y)); a=i*g_; d=np.array([r*np.cos(a),y,r*np.sin(a)]); t=nrm(np.cross(d,[.15,1.,.1])); t=nrm(t*np.cos(.5)+np.cross(d,t)*np.sin(.5)*(1 if i%2 else -1)); s=np.linspace(-1,1,9); q=d[None]*np.cos(s*.85)[:,None]+t[None]*np.sin(s*.85)[:,None]; q=q*(1+.16*np.cos(s*2.2))[:,None]; P=c+q*R; L.append((P,.0165*rng.uniform(.85,1.2),.0105,nrm(q),rng.uniform(.72,1.25)))
    for i in range(12): a=i/12*2*np.pi; p=c+np.array([np.cos(a)*R[0]*.9,-R[1]*.75,np.sin(a)*R[2]*.9]); s=np.linspace(0,1,9); P=p+np.stack([np.cos(a)*(.016*np.sin(s*5)),.012*np.sin(s*3.1)-s*.030,np.sin(a)*(.016*np.sin(s*5))],1); L.append((P,.0120,.0070,nrm(np.repeat([[np.cos(a),.2,np.sin(a)]],9,0)),rng.uniform(.7,1.1)))
    return L
def longbeard(S,rng,o,sk,g):
    """a long full beard: locks from the jaw and the chin that fall on the chest, the longest in the middle"""
    L=[]; V,N=sk['V'],sk['N']; J=g.J['jaw']; ey=(g.J['eye_l'][1]+g.J['eye_r'][1])/2; chin=V[(np.abs(V[:,0])<.02)&(V[:,2]>J[2]+.04)][:,1].min(); ln=o.get('len',.15); k=o.get('k',1.); top=o.get('top',-.060)
    m=(V[:,1]<ey+top+.02*np.clip(1-np.abs(V[:,0])/.05,0,1)*0)&(V[:,1]>chin-.012)&(V[:,2]>J[2]-.012)&(N[:,2]>-.35)&~((np.abs(V[:,0])<.034)&(V[:,1]>chin+.034)); P0,N0=V[m],N[m]; pick=[]; order=rng.permutation(len(P0))
    for i in order:
        if all(np.linalg.norm(P0[i]-P0[j])>o.get('gap',.0080) for j in pick): pick.append(i)
    for i in pick:
        p,nn=P0[i],N0[i]; side=abs(p[0])/.07; l=ln*(1.-.55*min(1,side)**1.3)*rng.uniform(.80,1.10)*(1-.35*np.clip((p[1]-chin)/.07,0,1)); s=np.linspace(0,1,9); out=nrm(nn*[1,.15,1]); mid=np.array([p[0]*.45,p[1]-l,p[2]*.55+(J[2]+.085)*.45]); c1=p+out*.016*k+np.array([0,-.10*l,0]); b=((1-s)**2)[:,None]*p+(2*s*(1-s))[:,None]*c1+(s**2)[:,None]*mid; wv=np.sin(s*rng.uniform(5,8)+rng.uniform(0,6.28))*(.0035*s); b[:,0]+=wv; b[:,2]+=out[2]*.010*np.sin(np.pi*s)+rng.normal(0,.003)*s; L.append((b-out*.003,.0066*k*rng.uniform(.8,1.25),.0036*k,nrm(np.repeat([[p[0]*5,0.,1.]],9,0)),rng.uniform(.62,1.40)))
    return L
def locs(S,rng,o):
    """thick ropes of hair from everywhere on the scalp, over the crown, beside the face and down to the shoulders"""
    L=[]; k=o.get('k',1.); R=o.get('r',.0074)*k; low=o.get('low',-.165); n=17; cap=o.get('cap',False); ey=S.e[1]
    rows=((20,18),(36,17),(54,14),(74,9)) if not cap else ((-4,20),(-12,18))
    for q,(ph,m) in enumerate(rows):
        for i in range(m):
            th=-180+360*(i+.5+.5*(q%2)+rng.uniform(-.22,.22))/m; th=(th+180)%360-180; a=abs(th); sg=1 if th>0 else -1
            if cap and a<o.get('from',62): continue
            if not cap and a<50 and q==0 and rng.random()<o.get('bare',.0): continue
            a2=a if a>78 else 78-.10*(78-a)+rng.uniform(-9,9)*(.4+.6*(a<50)); a2=min(a2,180); veil=(not cap) and q==0 and o.get('veil') and 18<a<62; a2=54+14*rng.random() if veil else a2; face=a2<96
            end=(o.get('front',-.105) if face else low)*rng.uniform(.78,1.10); s=np.linspace(0,1,n); cut=.50 if q else .44; lift=(.007+.008*q)*k; P=[]
            p2=-34.
            for t in s[s<=cut+1e-9]: f=t/cut; tt=sg*(a+(a2-a)*min(1,f*1.25)**.8); pp=ph+jit(rng,.0)+(p2-ph)*f**1.35; b=S.at(tt,pp,0); P.append(b+S.up(b)*(.001+lift*np.sin(np.pi*min(1,f*.55+.02))+.004*f))
            b=P[-1]; d=nrm(np.array([b[0]-S.c[0],0,b[2]-S.c[2]])); rest=int(n-len(P)); y1=ey+end
            for j in range(1,rest+1): f=j/rest; P.append(np.array([b[0]+d[0]*(.010*f+.004*np.sin(f*3+i)),b[1]+(y1-b[1])*f,b[2]+d[2]*(.006*f)+(.012*f if face else -.004*f)]))
            P=np.array(P); w=R*rng.uniform(.82,1.18); L.append((P,w,w*.95,nrm(P-S.c-np.array([0,1,0])*(P-S.c)[:,1:2]*.6+1e-6),rng.uniform(.70,1.35)))
    return L
LINE=([0,25,45,60,75,90,115,180],[.082,.080,.067,.042,.012,.016,-.014,-.045])
def onrow(S,th,y):
    """the place on the head at this side and this height over the eyes"""
    lo,hi=-60.,88.
    for _ in range(18):
        m=(lo+hi)/2; lo,hi=(m,hi) if S.at(th,m,0)[1]-S.e[1]<y else (lo,m)
    return (lo+hi)/2
def combed(S,rng,o):
    """hair combed back from the whole hairline to where the tail is tied, with a fine uneven edge"""
    L=[]; k=o.get('k',1.); V=o['_sk']['V']; top=V[:,1].max(); m=np.abs(V[:,1]-S.e[1]+.01)<.012; zc=(V[m,2].min()+V[m,2].max())/2; R0=np.array([0.,top-.004+o.get('up',0.),zc-o.get('tail',.058)]); u1=nrm(R0-S.c); r1=np.linalg.norm(R0-S.c)
    for lay in range(o.get('layers',2)):
        M=o.get('m',30)
        for i in range(M):
            th=((i+.5*(lay%2)+rng.uniform(-.25,.25))/(M-1)*2-1)*o.get('span',128); y=np.interp(abs(th),*LINE)+o.get('high',0.)+jit(rng,.0022)+.005*lay; ph=onrow(S,th,y); p0=S.at(th,ph,-.0015); u0=nrm(p0-S.c); s=np.linspace(0,1,10); an=np.arccos(np.clip(u0@u1,-1,1)); U=(np.sin((1-s)*an)[:,None]*u0+np.sin(s*an)[:,None]*u1)/max(1e-5,np.sin(an)); sd=nrm(np.cross(u0,u1)); U=nrm(U+sd*(jit(rng,.035)*np.sin(np.pi*s))[:,None]); r=S.rad(U)+.001+(.0045+.0035*lay)*k*np.sin(np.pi*np.clip(s*.9+.03,0,1))**.7; P=S.c+U*(r*(1-s**6)+r1*s**6)[:,None]; L.append((P,.0108*k*rng.uniform(.75,1.2),.0040,U,rng.uniform(.72,1.28)))
    return L
def strands(S,rng,o):
    """locks that fall out beside the face, from a parting"""
    L=[]; k=o.get('k',1.); part=o.get('part',12.)
    for sg in(1,-1):
        m=o.get('each',5)
        for i in range(m):
            u=i/(m-1) if m>1 else 0.; n1,n2=7,8; s=np.linspace(0,1,n1); t1=sg*(50+20*u)+jit(rng,2); t0=part+sg*(2+9*u); p0=onrow(S,t0,.090+.016*u); p1=-6-10*u+jit(rng,2); th=t0+(t1-t0)*np.sin(s*np.pi/2); ph=p0+(p1-p0)*s**1.7+8*np.sin(np.pi*s)*(1-.5*u); b=S.at(th,ph,0); A=b+S.up(b)*(.002+(.016+.004*u)*k*np.sin(np.pi*np.clip(s*.8+.05,0,1))+.006*s)[:,None]; q=A[-1]; ln=o.get('len',.095)*rng.uniform(.65,1.15)*(1-.25*u); f=np.linspace(0,1,n2+1)[1:]; wv=.0060*np.sin(f*5.2+rng.uniform(0,2)); d=nrm(np.array([q[0]-S.c[0],0,q[2]-S.c[2]])); B=np.stack([q[0]+d[0]*(.006*f)+wv*.8-sg*.010*f**2,q[1]-ln*f,q[2]+d[2]*.004*f+wv],1); P=np.vstack([A,B]); L.append((P,.0066*k*rng.uniform(.7,1.3),.0032,nrm(P-S.c-np.array([0,1,0])*(P-S.c)[:,1:2]*.7+1e-6),rng.uniform(.8,1.3)))
    return L
def framed(S,rng,o): return combed(S,rng,o)+strands(S,rng,o)
def parted(S,rng,o):
    """long wavy hair from a parting over both sides of the head, in two colours if asked for"""
    L=[]; k=o.get('k',1.); part=o.get('part',14.); c2=o.get('col2'); n=15
    for sg in(1,-1):
        for lay in range(3):
            m=11
            for i in range(m):
                u=(i+.5*(lay%2))/(m-1); s=np.linspace(0,1,n); f0=24+118*u+jit(rng,2); t0,p0=(part*(1-u)+sg*3,f0) if f0<90 else (180-sg*3,180-f0); t1=sg*(60+112*u+jit(rng,4)); p1=-34-6*u+jit(rng,4); a=S.dir(np.radians(t0),np.radians(p0)); b=S.dir(np.radians(t1),np.radians(p1)); mid=nrm(a+b+np.array([sg*.75,.30,.10*(1-2*u)])); q=((1-s)**2)[:,None]*a+(2*s*(1-s))[:,None]*mid+(s**2)[:,None]*b; U=nrm(q); sd=nrm(np.cross(np.gradient(U,axis=0),U)); w_=rng.uniform(0,6.28); U=nrm(U+sd*(.075*np.sin(s*13+w_)*np.clip(s*3,0,1))[:,None]); off=.003+((.012+.010*lay)*np.sin(np.pi*np.clip(s*.72+.04,0,1))+.006*np.cos(s*13+w_)*np.clip(s*3,0,1)+.006*s)*k; P=S.c+U*(S.rad(U)+off)[:,None]; tn=rng.uniform(.75,1.3)
                if c2 is not None and ((u<.36 and sg*o.get('side',1)>0) or (u<.20)) : tn=np.array(c2)*tn
                L.append((P,.0112*k*rng.uniform(.8,1.2),.0054,U,tn))
    return L
KIND=dict(combed=combed,strands=strands,framed=framed,parted=parted,locs=locs,swept=swept,fringe=fringe,spikes=spikes,tufts=tufts,bunch=bunch)
def make(g,sk,o,seed=3):
    rng=np.random.default_rng(o.get('seed',seed)); S=Skull(g,sk); o={**o,'_sk':sk}; L=longbeard(S,rng,o,sk,g) if o['kind']=='longbeard' else KIND[o['kind']](S,rng,o); n=max(len(l[0]) for l in L)
    def even(P): s=np.linspace(0,1,len(P)); t=np.linspace(0,1,n); return np.stack([np.interp(t,s,P[:,i]) for i in range(3)],1)
    L=[(even(P),w,h,nrm(even(U)),tn) for P,w,h,U,tn in L]; rope=o['kind']=='locs'; p=locks(L,o['col'],rng,twist=.0155 if rope else 0.,light=o.get('light',1.75),dark=o.get('dark',.34),nv=o.get('nv',7),name=o.get('name','Lock'),shape=([0,.14,.42,.75,1.],[.10,.80,1.,.72,.05]) if o['kind']=='longbeard' else ([0,.06,.5,.9,1.],[.75,1.,1.,.86,.35]) if rope else ([0,.10,.45,.8,1.],[.18,.85,1.,.80,.30]) if o['kind'] in('combed','framed') else W_); print('   drawn hair',o['kind'],len(L),'locks',len(p['F']),'triangles'); return p
