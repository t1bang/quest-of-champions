# side102.py : picks the camera for the close-up before a big power from side101's measurements. prints the table for the game
import json,numpy as np,itertools
R={**json.load(open('/tmp/sideA.json')),**json.load(open('/tmp/sideB.json'))}; M=.286; T={}; W={}
S=np.round(np.arange(-3.1,3.11,.1),2); EL=(-.80,-.55,-.30,-.16,-.04,.10,.24)
def frame(f):
    x,y,z,w=f['q']; rot=lambda v:np.array(v)+2*np.cross([x,y,z],np.cross([x,y,z],v)+w*np.array(v)); return rot([0,0,1.]),np.array(f['h'])+rot([0,.055,.025]),([np.array(a) for a in f['a']],[np.array(a) for a in f['l']],np.array(f['c']))
BRIM=('silence','malachi','jlimm','klazik','royce','roro','beezy','capone','bigd','otbkb','dna','uncridikolous')
BULK=dict(bigd=1.35,otbkb=1.35,dna=1.15,beezy=1.3,oxmccoy=1.25,omenblack=1.25,unclu=1.1,rich=1.1,bfields=1.15,ejswavv=1.15,jkilla=1.1,amtrak=1.1,aliciamonee=1.15,ember=1.15,chichi=1.15,tonyt=1.1,saan=1.1,heath=1.15)
def points(parts,bulk):
    arms,legs,chest=parts; P=[];r=[]
    for a in arms:
        for p,q,w in((a[0],a[1],.095*bulk),(a[1],a[2],.070*bulk),(a[2],a[3],.075),(a[0]*.55+chest*.45,a[0],.125*bulk)): P+=[p*(1-t)+q*t for t in(0,.2,.4,.6,.8,1.)]; r+=[w]*6
    for a in legs:
        for p,q,w in((a[0],a[1],.095*bulk),(a[1],a[2],.075*bulk),(a[2],a[3],.075)): P+=[p*(1-t)+q*t for t in(0,.2,.4,.6,.8,1.)]; r+=[w]*6
    return np.array(P),np.array(r)
def score(c,hd,fw,P,r):
    v=hd-c; d0=np.linalg.norm(v); v=v/d0; ang=np.arccos(np.clip(-(fw@v),-1,1)); s=-((ang-.50)/.55)**2 if ang>.5 else -((.50-ang)/.9)**2; hr=.125/d0; U=P-c; d=U@v; m=(d>.06)&(d<d0-.06)
    if not m.any(): return s
    U=U[m]; d=d[m]; q=r[m]/d; l=np.linalg.norm(U-v*d[:,None],axis=1)/d; o=np.clip((hr+q-l)/(hr*1.2),0,1.6); big=np.clip((.55+q-l)/.9,0,1)*np.clip((.42-d)/.3,0,1); return s-2.6*float((o+.9*big).max())
for k,F in sorted(R.items()):
    n,i=k.split(':'); sp=n in('aelo','chichi','baetresy','royce'); fr=[f for f in F if f['k']=='t' and .018<f['t']<.262][::2 if sp else 1]; best=None; Z={}; G=[(frame(f),f) for f in fr]; G=[(fw,hd,*points(pa,BULK.get(n,1.)),f) for (fw,hd,pa),f in G]; wt=np.array([.25+.75*min(1,f['t']/M/.45) for f in fr]); wt/=wt.sum()
    for s in S:
        for e in EL:
            L=[]
            for fw,hd,P,r,f in G:
                H=f['t']/M; dist=1.08-H*.295; az=f['yaw']+s; c=hd+dist*np.array([np.sin(az)*np.cos(e),np.sin(e),np.cos(az)*np.cos(e)]); L.append(score(c,hd,fw,P,r)-(4. if c[1]<.22 else 0.))
            Z[round(s,2),e]=np.array(L)
    m=len(fr); w=np.linspace(0,1,m)
    for s0 in S:
        for s1 in S:
            if abs(s1-s0)>1.25: continue
            for e in EL:
                a=Z[round(s0,2),e]; b=Z[round(s1,2),e]; v=a*(1-w)+b*w; q=(v*wt).sum()+(.45*(v[len(v)//3:]).min() if sp else .70*(v[len(v)//4:]).min())-.30*abs(s1-s0)-.15*abs(e+.04)-.5*max(0,-.3-e)-(1.6*max(0,e+.05) if n in BRIM else 0.)-.10*max(0,abs(s0)-1.)-.10*max(0,abs(s1)-1.)
                if best is None or q>best[0]: best=(q,round(float(s0),2),round(float(s1),2),e,round(float(v.min()),2))
    T.setdefault(n,[None,None])[int(i)]=best[1:4]; W[k]=best[0],best[4]
json.dump(T,open('/home/claude/rig/side102.json','w')); print(len(T)); print('worst',sorted(((round(v[0],2),v[1],k) for k,v in W.items()))[:16])
