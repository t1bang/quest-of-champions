# hero75.py name.. : puts a Crayon person into the game's look files (one mesh file, six pictures for computers, six for phones)
import sys; sys.path[:0]=['/home/claude/x100/py']
from crayon75 import *
import crayon75 as cr, glob
FISTREF=glob.glob('/home/claude/rig/site100/games/big-bang-vs/look-dachaman-*.bin')[0]
def header(f): b=open(f,'rb').read(); k=struct.unpack('<I',b[:4])[0]; return json.loads(b[4:4+k])
LR=lambda d:{a+s:v for a,v in d.items() for s in(('Left','Right') if a.startswith(('eye','brow','mouthS','mouthF','mouthU','mouthL','mouthD','mouthP','cheekS','nose')) and a not in('browInnerUp','mouthFunnel','mouthPucker','mouthShrugLower','mouthShrugUpper') else ('',))}
MOODS=dict(
 angry=LR(dict(browDown=.75,eyeSquint=.18,noseSneer=.3,mouthPress=.35,mouthFrown=.28)),
 snarl={**LR(dict(browDown=.85,eyeSquint=.22,noseSneer=.62,mouthUpperUp=.50,mouthLowerDown=.52,mouthStretch=.34,cheekSquint=.25,mouthFrown=.15)),'jawOpen':.035},
 calm=LR(dict(browDown=.28,eyeSquint=.22,mouthPress=.15)),
 cocky={**LR(dict(eyeSquint=.35,mouthPress=.10)),'mouthSmileLeft':.42,'mouthSmileRight':.12,'browDownRight':.35,'browOuterUpLeft':.25,'mouthDimpleLeft':.3},
 smile={**LR(dict(eyeSquint=.35,mouthSmile=.72,cheekSquint=.45,mouthUpperUp=.25)),'jawOpen':.05},
 grin={**LR(dict(eyeSquint=.42,mouthSmile=.95,cheekSquint=.62,mouthUpperUp=.62,mouthLowerDown=.50,mouthStretch=.22,mouthDimple=.30,browDown=.12)),'jawOpen':.06},
 meangrin={**LR(dict(eyeSquint=.35,mouthSmile=.92,cheekSquint=.55,mouthUpperUp=.66,mouthLowerDown=.55,mouthStretch=.25,mouthDimple=.30,browDown=.62,noseSneer=.22)),'jawOpen':.06},
 halfgrin={**LR(dict(eyeSquint=.25,browDown=.55)),'mouthSmileRight':.95,'mouthSmileLeft':.45,'mouthUpperUpRight':.62,'mouthUpperUpLeft':.28,'mouthLowerDownRight':.52,'mouthLowerDownLeft':.26,'cheekSquintRight':.5,'mouthDimpleRight':.3,'jawOpen':.045})
FACE=dict(
 yell={**LR(dict(browDown=.85,eyeSquint=.5,noseSneer=.75,mouthUpperUp=.55,mouthLowerDown=.6,mouthStretch=.35,cheekSquint=.4)),'jawOpen':.62},
 hurt={**LR(dict(browDown=.55,eyeSquint=.9,eyeBlink=.62,noseSneer=.7,mouthStretch=.75,mouthFrown=.35,mouthUpperUp=.4,mouthLowerDown=.35,cheekSquint=.8)),'browInnerUp':.35,'jawOpen':.16},
 dead={**LR(dict(eyeBlink=1.,mouthFrown=.15)),'browInnerUp':.25,'jawOpen':.22},
 smirk={**LR(dict(eyeSquint=.5)),'mouthSmileLeft':.85,'mouthSmileRight':.35,'cheekSquintLeft':.5,'browOuterUpLeft':.55,'browDownRight':.55,'mouthDimpleLeft':.5})
def weld(V): _,i=np.unique(np.round(V,5),axis=0,return_inverse=True); return i.ravel()
def vn(V,F,w): n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); o=np.zeros((w.max()+1,3)); [np.add.at(o,w[F[:,k]],n) for k in range(3)]; return nrm(o)[w]
def simplify(p,target):
    """fewer triangles, paint places and faces carried over"""
    import pymeshlab as pm
    if len(p['F'])<=target: return p
    w=weld(p['V']); u,ix=np.unique(w,return_index=True); F=w[p['F']]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0])]; ms=pm.MeshSet(); ms.add_mesh(pm.Mesh(p['V'][ix],F)); ms.meshing_decimation_quadric_edge_collapse(targetfacenum=int(target),qualitythr=.4,preservenormal=True,optimalplacement=False); m=ms.current_mesh(); X,f=m.vertex_matrix().copy(),m.face_matrix().copy(); _,i=cKDTree(p['V']).query(X); q=dict(p); q.update(V=X,F=f,J=p['J'][i],W=p['W'][i],M={k:v[i] for k,v in p['M'].items()},uv=np.zeros((len(X),2)),N=vn(X,f,np.arange(len(X)))); return q
def unwrap(p):
    a=xatlas.Atlas(); a.add_mesh(p['V'].astype(np.float32),p['F'].astype(np.uint32)); a.generate(); vm,I,uv=a[0]; vm=vm.astype(int); q=dict(p); q.update(V=p['V'][vm],N=p['N'][vm],J=p['J'][vm],W=p['W'][vm],M={k:v[vm] for k,v in p['M'].items()},F=I.astype(int),uv=uv.astype(float)); q.update({a:p[a][vm] for a in('S',) if p.get(a) is not None}); return q
def sphere(X): A=np.column_stack([2*X,np.ones(len(X))]); s=np.linalg.lstsq(A,(X**2).sum(1),rcond=None)[0]; return s[:3]
def ribbons(p,wide=1.):
    """corner count of one ribbon; ribbons lie in rows, neighbours on the head are neighbours in the picture"""
    lab=islands(p['F'],len(p['V'])); m=np.bincount(lab); assert m.min()==m.max(),(p['name'],m.min(),m.max()); m=int(m[0]); V=p['V'].reshape(-1,m,3); assert (lab.reshape(-1,m)==lab.reshape(-1,m)[:,:1]).all()
    c=V.mean(1); q=((c-c.min(0))/(np.ptp(c,axis=0).max()+1e-9)*63).astype(int); z=np.zeros(len(c),int)
    for b in range(6):
        for k in range(3): z|=((q[:,k]>>b)&1)<<(3*b+k)
    o=np.argsort(z); idx=(o[:,None]*m+np.arange(m)).ravel(); f=p['F'][np.argsort(p['F'][:,0]//m,kind='stable')].reshape(len(c),-1,3)-np.arange(len(c))[:,None,None]*m; assert f.min()>=0 and f.max()<m,(p['name'],f.min(),f.max()); q=dict(p); V=V[o]; mid=(V[:,0::2]+V[:,1::2])/2; V=V.copy(); V[:,0::2]=mid+(V[:,0::2]-mid)*wide; V[:,1::2]=mid+(V[:,1::2]-mid)*wide
    q.update(V=V.reshape(-1,3),N=p['N'][idx],J=p['J'][idx],W=p['W'][idx],C=p['C'][idx],uv=p['uv'][idx],M={k:v[idx] for k,v in p['M'].items()},F=(f[o]+np.arange(len(c))[:,None,None]*m).reshape(-1,3),rib=m); return q
def density(V,r=.008):
    t=cKDTree(V); return t.query_ball_point(V,r,return_length=True,workers=2)
def solid(p,skin,tris=4200,alpha=.0065,off=.0012,least=24,smooth=2,lift=.0,bump=0.):
    """the outside of all strands together as one light surface, open towards the skin"""
    import pymeshlab as pm
    V,F=p['V'],p['F']; d=density(V); ok=d>=least; f=F[ok[F].all(1)]; ms=pm.MeshSet(); ms.add_mesh(pm.Mesh(V,f)); ms.generate_alpha_wrap(alpha=pm.PureValue(alpha),offset=pm.PureValue(off)); m=ms.current_mesh(); X,T=m.vertex_matrix().copy(),m.face_matrix().copy()
    c=X[T].mean(1); nn=nrm(np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]])); tr=cKDTree(skin['V']); dd,i=tr.query(c); sn=skin['N'][i]; hgt=((c-skin['V'][i])*sn).sum(1); AX=np.vstack([X,skin['V']]); AF=np.vstack([T,skin['F']+len(X)]); see=occlusion(c,nn,AX,AF,n=60,R1=9.,res=900); T=T[(see>.035)&(hgt>-.0035)]; lab=islands(T,len(X)); cnt=np.bincount(lab[T[:,0]],minlength=lab.max()+1); T=T[cnt[lab[T[:,0]]]>150]
    ms=pm.MeshSet(); ms.add_mesh(pm.Mesh(X,T)); ms.meshing_remove_unreferenced_vertices(); ms.apply_coord_laplacian_smoothing(stepsmoothnum=smooth,boundary=False) if smooth else None; ms.meshing_decimation_quadric_edge_collapse(targetfacenum=int(tris),qualitythr=.4,preservenormal=True,optimalplacement=True,planarquadric=True); m=ms.current_mesh(); X,T=m.vertex_matrix().copy(),m.face_matrix().copy(); N=vn(X,T,np.arange(len(X))); X=X+N*lift
    if bump:      # tufts: the outline of short curly hair is never smooth
        R=np.random.default_rng(9); g=X+R.normal(0,.002,X.shape); pk=[]; left=np.ones(len(X),bool); tt=cKDTree(X)
        for k in R.permutation(len(X)):
            if left[k]: pk.append(k); left[tt.query_ball_point(X[k],.0085)]=False
        d_,_=cKDTree(X[pk]).query(X); hh=np.clip(((X-skin['V'][tr.query(X)[1]])**2).sum(1)**.5/.012,0,1); X=X+N*((np.cos(np.clip(d_/.0062,0,1)*np.pi)*.5+.1)*bump*hh)[:,None]; N=vn(X,T,np.arange(len(X)))
    src=strandsrc(p)
    print('   ',p['name'],'solid',len(T),'triangles, strands used',round(float(ok.mean()),2)); _,i=tr.query(X,k=3); col=np.median(p['C'],0); q=dict(name='Solid'+p['name'][:4],mesh='',V=X,N=N,F=T,uv=np.zeros((len(X),2)),C=None,J=np.zeros((len(X),4),int),W=np.ones((len(X),4))/4,M={k:v[i].mean(1) for k,v in skin['M'].items()} if p['name'].startswith('Beard') else {},mt=dict(name='Solid',pbrMetallicRoughness=dict(baseColorFactor=[float(x) for x in col]+[1],roughnessFactor=.62))); q=unwrap(q); q['src']=src; return q
def fadeline(g,V,o):
    """how far a place on the head is above the line where the clippers stopped"""
    e=(g.J['eye_l']+g.J['eye_r'])/2; y=V[:,1]-e[1]; t=np.clip((e[2]-.02-V[:,2])/.16,0,1); return y-(o.get('front',.060)+t*(o.get('back',.040)-o.get('front',.060))),y,V[:,2]-e[2]
def fade(g,sk,o):
    """thins the hair shadow painted on the scalp"""
    d,y,z=fadeline(g,sk['V'],o); w=o.get('soft',.062); f=np.clip((d+w)/(w+.004),0,1)**.85; ear=-.092; low=np.clip((-.002-y)/.035,0,1); side=np.clip((z-ear)/.012,0,1); f=np.maximum(f*(1-side)+side*np.maximum(f,.25+.75*low),side*low); up=np.clip((y+.13)/.02,0,1); k=1-(1-sk['C'])*(f*up+(1-up))[:,None]; front=(z>-.045)&(y<.03); sk['C']=np.where(front[:,None],sk['C'],k)
def ringlets(q,g,o,hc,seed=5):
    """loose curls standing on the hair: small turned tubes"""
    R=np.random.default_rng(seed); n,rad,tube,turn=o.get('n',230),o.get('rad',.0052),o.get('tube',.0017),o.get('turn',1.25); nu,nv=o.get('nu',9),5; V,F=q['V'],q['F']; c=V[F].mean(1); e1=V[F[:,1]]-V[F[:,0]]; e2=V[F[:,2]]-V[F[:,0]]; nn=np.cross(e1,e2); ar=np.linalg.norm(nn,axis=1); nn=nrm(nn); d,y,z=fadeline(g,c,o.get('line',{})); w=ar*(nn@np.array([0,.5,.25])+.45).clip(0)*(d>o.get('over',.004)); pk=[]; tr=None; cand=R.choice(len(F),size=n*8,p=w/w.sum())
    for f in cand:
        a,b=R.random(2); 
        if a+b>1: a,b=1-a,1-b
        p=V[F[f,0]]+a*e1[f]+b*e2[f]
        if all(np.linalg.norm(p-x)>rad*o.get('gap',1.25) for x,_ in pk): pk.append((p,nn[f]))
        if len(pk)>=n: break
    P=[];N=[];T=[];C=[];col=np.array(q['mt']['pbrMetallicRoughness']['baseColorFactor'][:3]); k=0
    for p,nr in pk:
        t=nrm(np.cross(nr,R.normal(size=3))); ax=nrm(nr*R.uniform(.1,.7)+t*1.); u=nrm(nr-ax*(nr@ax)); v=np.cross(ax,u); r0=rad*R.uniform(.75,1.2); th0=R.uniform(0,6.28); s=np.linspace(0,1,nu); th=th0+s*2*np.pi*turn*R.uniform(.8,1.15); rr=r0*(1-.25*s); ctr=p+nr*(r0*.55)+np.outer((s-.5)*r0*1.5,ax)+np.outer(np.cos(th)*rr,u)+np.outer(np.sin(th)*rr,v); tg=nrm(np.gradient(ctr,axis=0)); tb=tube*R.uniform(.85,1.2)*np.sin(np.pi*np.clip(s*.86+.07,0,1))**.45
        A=nrm(np.cross(tg,ax+1e-6)); B=np.cross(tg,A); an=np.arange(nv)/(nv-1)*2*np.pi; ring=np.cos(an)[None,:,None]*A[:,None]+np.sin(an)[None,:,None]*B[:,None]; P.append((ctr[:,None]+ring*tb[:,None,None]).reshape(-1,3)); N.append(ring.reshape(-1,3)); hh=np.clip(((ctr-p)@nr)/(r0*1.6),0,1); sh=R.uniform(.7,1.35); C.append(np.repeat((col*sh*(.45+1.5*hh)[:,None]),nv,0))
        i,j=np.meshgrid(np.arange(nu-1),np.arange(nv-1),indexing='ij'); a=(k+i*nv+j).ravel(); b=a+1; c_=a+nv; d_=c_+1; T.append(np.vstack([np.stack([a,c_,b],1),np.stack([b,c_,d_],1)])); k+=nu*nv
    P=np.vstack(P); N=np.vstack(N); m=nu*nv; f=np.vstack(T); e=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]); f=f[:,::-1] if (e*N[f].mean(1)).sum()<0 else f; print('   ringlets',len(pk),'triangles',len(f))
    return dict(name='Ringlets',mesh='',V=P,N=N,F=f,uv=np.zeros((len(P),2)),C=np.vstack(C),J=np.zeros((len(P),4),int),W=np.ones((len(P),4))/4,M={},rib=m,nv=nv,ro=.62,cls=.09,mt=q['mt'])
class Dome:
    """the tool's heads are flat on top, made to sit under hair; this lifts the crown to a real skull's height and roundness, and everything on it goes along"""
    def __init__(s,sk,g,up=.017,p=2.2):
        V=sk['V']; e=(g.J['eye_l']+g.J['eye_r'])/2; s.y=e[1]+.043; k=np.abs(V[:,1]-s.y)<.006; s.rx=np.abs(V[k,0]).max(); z0,z1=V[k,2].min(),V[k,2].max(); s.zc,s.rz=(z0+z1)/2,(z1-z0)/2; s.H=V[:,1].max()-s.y; r=np.hypot(V[:,0]/s.rx,(V[:,2]-s.zc)/s.rz); s.a=np.linspace(0,1,11); s.c=[]
        for q in s.a: m=(np.abs(r-q)<.06)&(V[:,1]>s.y); s.c.append((V[m,1].max()-s.y)/s.H if m.any() else 1.)
        s.c=np.minimum.accumulate(np.array(s.c)); s.c[-1]=max(s.c[-1],.35); s.up=up; s.p=p
    def __call__(s,V):
        r=np.hypot(V[:,0]/s.rx,(V[:,2]-s.zc)/s.rz).clip(0,1); c=np.interp(r,s.a,s.c); q=np.minimum(r,.95); k=((s.H+s.up)/s.H*(1-q**s.p)**(1/s.p)/c).clip(.74,1.7); d=np.clip(np.minimum(V[:,1]-s.y,s.H*c),0,None); d=d*(k-1)*(d/(d+.006)); return V+np.stack([d*0,d,d*0],1)
    def part(s,p):
        if p.get('rib') or p['name'].endswith('Strands'): p['V']=s(p['V'])
        else: w=weld(p['V']); a=vn(p['V'],p['F'],w); p['V']=s(p['V']); p['N']=nrm(p['N']+vn(p['V'],p['F'],w)-a)
        return p
def chinlocks(q,sk,g,o,seed=7):
    """a long beard: wavy pointed locks that start on the short beard and run together under the chin"""
    R=np.random.default_rng(seed); n,Lm=o.get('n',130),o.get('L',.150); nu,nv=o.get('nu',9),5; V,F=q['V'],q['F']; c=V[F].mean(1); e1=V[F[:,1]]-V[F[:,0]]; e2=V[F[:,2]]-V[F[:,0]]; nn=np.cross(e1,e2); ar=np.linalg.norm(nn,axis=1); nn=nrm(nn); J=g.J['jaw'][1]; low=np.clip((J-.022-c[:,1])/.055,0,1); w=ar*(.10+low)*(nn[:,2]+1.1).clip(.05)*(c[:,1]<J+.012); cand=R.choice(len(F),size=n*12,p=w/w.sum()); pk=[]
    for f in cand:
        a,b=R.random(2)
        if a+b>1: a,b=1-a,1-b
        p=V[F[f,0]]+a*e1[f]+b*e2[f]
        if all(np.linalg.norm(p-x)>o.get('gap',.0068) for x,_,_ in pk): pk.append((p,nn[f],low[f]))
        if len(pk)>=n: break
    col=np.array(o['col']); ch=sk['V'][(np.abs(sk['V'][:,0])<.02)&(sk['V'][:,2]>g.J['jaw'][2]+.04)]; zc=ch[:,2].max()-.012; P=[];N=[];T=[];C=[];K=[];k=0; t=np.linspace(0,1,nu); i,j=np.meshgrid(np.arange(nu-1),np.arange(nv-1),indexing='ij')
    for p,nr,lw in pk:
        x=p[0]; mid=np.exp(-(x/.050)**2); L=(.030+Lm*mid*lw**.6+.035*lw)*R.uniform(.80,1.08); tip=np.array([x*.42+R.normal(0,.004),p[1]-L,p[2]+(zc+.006-p[2])*(.30+.45*mid*lw)+R.normal(0,.005)]); dn=np.array([0,-1.,0])
        B=np.stack([p-nr*.004,p+nr*.011+dn*L*.12,(p+tip)/2+nr*.010*[1,0,1]+[0,0,.006*mid],tip]); s=t[:,None]; ctr=(1-s)**3*B[0]+3*(1-s)**2*s*B[1]+3*(1-s)*s*s*B[2]+s**3*B[3]; ph=R.uniform(0,6.28); tw=R.uniform(1.1,1.9); am=.0042*np.sin(np.pi*np.clip(t*1.1,0,1)*.9)*R.uniform(.5,1.2); ctr=ctr+np.stack([np.sin(t*6.28*tw+ph)*am,0*t,np.cos(t*6.28*tw+ph)*am*.7],1)
        tg=nrm(np.gradient(ctr,axis=0)); A=nrm(np.cross(tg,[0,.02,1.])); A2=np.cross(tg,A); rr=(.0035+.0040*lw)*R.uniform(.8,1.3)*np.interp(t,[0,.18,.5,.8,1],[.75,1.,.86,.48,.05]); an=np.arange(nv)/(nv-1)*2*np.pi; ring=np.cos(an)[None,:,None]*A[:,None]+np.sin(an)[None,:,None]*A2[:,None]*.8
        P.append((ctr[:,None]+ring*rr[:,None,None]).reshape(-1,3)); N.append(nrm(np.cos(an)[None,:,None]*A[:,None]+np.sin(an)[None,:,None]*A2[:,None]/.8).reshape(-1,3)); sh=R.uniform(.55,1.45); C.append(np.repeat(col*sh*(.55+.75*t)[:,None],nv,0)*(1+.28*np.cos(an*2+ph)).repeat(1)[None].repeat(nu,0).reshape(-1,1)); a=(k+i*nv+j).ravel(); T.append(np.vstack([np.stack([a,a+nv,a+1],1),np.stack([a+1,a+nv,a+nv+1],1)])); K.append(p); k+=nu*nv
    P=np.vstack(P); N=np.vstack(N); f=np.vstack(T); m=nu*nv; e=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]); f=f[:,::-1] if (e*N[f].mean(1)).sum()<0 else f; _,ix=cKDTree(sk['V']).query(np.array(K)); print('    beard locks',len(pk),'triangles',len(f))
    return dict(name='ChinLocks',mesh='',V=P,N=N,F=f,uv=np.zeros((len(P),2)),C=np.vstack(C),J=np.zeros((len(P),4),int),W=np.ones((len(P),4))/4,M={a:v[ix].repeat(m,0) for a,v in sk['M'].items()},rib=m,nv=nv,ro=.60,cls=.09,mt=q['mt'])
def rightout(P):
    for p in P:      # the tool's shoes are inside out
        if p['name'] in('Shoes','Socks') or p['name'].startswith('Cloth'):
            vol=0.
            for s_ in(-1,1): k=p['V'][p['F']][:,:,0].mean(1)*s_>0; a_=p['V'][p['F'][k]]; a_=a_-a_.reshape(-1,3).mean(0); vol+=np.einsum('ij,ij->i',a_[:,0],np.cross(a_[:,1],a_[:,2])).sum()/6
            if vol<-1e-4: p['N']=-p['N']; p['F']=p['F'][:,::-1].copy(); print('   ',p['name'],'turned right side out')
def snug(body,g,kq):
    """sleeves closer to the arm"""
    for p in body:
        if p['name']!='Cloth_top': continue
        aw=p['S'][:,[SI[x] for x in('Arm0R','Arm0L','Arm1R','Arm1L') if x in SI]].sum(1); aw=(lambda t:t*t*(3-2*t))(np.clip((aw-.45)/.45,0,1)); w0=vn(p['V'],p['F'],weld(p['V'])); tot=0
        for l in'lr':
            A_=g.J['upperarm_'+l]; B_=g.J['lowerarm_'+l]; d_=nrm(B_-A_); L_=np.linalg.norm(B_-A_); v=p['V']-A_; t=(v@d_)/L_; ax=A_+np.outer(t*L_,d_); rv=p['V']-ax; r=np.linalg.norm(rv,axis=1); m=(r<.16)&(t>-.1)&(t<1.15)&(np.sign(p['V'][:,0])==np.sign(A_[0]))
            sb=np.vstack([q['V'] for q in body if q['name'] in('Skin_Body','Skin_Torso')]); vs=sb-A_; ts=(vs@d_)/L_; rs=np.linalg.norm(sb-(A_+np.outer(ts*L_,d_)),axis=1); ok=(rs<.10)&(ts>.35)&(ts<1.)&(np.sign(sb[:,0])==np.sign(A_[0])); r0=(np.percentile(rs[ok],70) if ok.sum()>20 else .055)+.004; k=aw*m*(lambda t:t*t*(3-2*t))(np.clip((t-.08)/.30,0,1)); nr=np.where(r>r0,r0+(r-r0)*kq,r); p['V']=p['V']-rv*((1-nr/np.maximum(r,1e-6))*k)[:,None]; tot=max(tot,float((r-nr)[m].max() if m.any() else 0))
        p['N']=nrm(p['N']+vn(p['V'],p['F'],weld(p['V']))-w0); print('    sleeves closer by up to',round(tot*1000),'mm')
def strandsrc(p):
    """midline points of every strand, close together, with direction and number"""
    lab=islands(p['F'],len(p['V'])); m=int(np.bincount(lab)[0]); V=p['V'].reshape(-1,m,3); M=(V[:,0::2]+V[:,1::2])/2; C=p['C'].reshape(-1,m,3).mean(1); n,k=M.shape[:2]; t=np.linspace(0,1,5)[:-1]; P=np.concatenate([M[:,i]*(1-u)+M[:,i+1]*u for i in range(k-1) for u in t]); D=np.concatenate([nrm(M[:,i+1]-M[:,i]) for i in range(k-1) for u in t]); I=np.tile(np.arange(n),(k-1)*len(t)); A=np.concatenate([np.full(n,(i+u)/(k-1)) for i in range(k-1) for u in t]); return dict(P=P,D=D,I=I,A=A,t=cKDTree(P),r=np.random.default_rng(6).random(n),c=C)
def strandy(p,d,amt=1.,w=.0011,hl=None):
    s=p['src']; X,N=d['X'],d['N']; _,i=s['t'].query(X,k=3,workers=2); r=s['r'][s['I'][i]]; i=i[np.arange(len(X)),r.argmax(1)]; t=s['D'][i]; side=nrm(np.cross(t,N)); o=np.clip(((X-s['P'][i])*side).sum(1)/w,-1.4,1.4); q=s['r'][s['I'][i]]; n=nrm(N*.72+side*(o*.62*amt)[:,None]+t*((q-.5)*.35)[:,None]); d['n']=nrm(np.einsum('nij,nj->ni',d['G3i'],n)); k=(.42+1.15*q)*(1-.42*np.abs(o)/1.4)*(.72+.42*s['A'][i]); d['c']=d['c']*k[:,None]; d['ao']=d['ao']*np.clip(.45+.55*q-.2*np.abs(o),0,1); d['ro']=np.full(len(X),.52)
    if hl is not None: z=np.clip((q-.60)/.35,0,1)*(1-np.clip(np.abs(o)/1.1,0,1)); z=z*(.65+.35*np.sin(s['A'][i]*9+q*40)); d['c']=d['c']*(1-.72*z[:,None])+np.array(hl)*.72*z[:,None]      # single hairs that catch the light
def outgrow(p,d,q,col,reach=.013):
    """short hairs on the skin round a beard, fewer and fewer, so that it does not end like a cut-out"""
    X,N=d['X'],d['N']; e=q['V'][q['F']]; R=np.random.default_rng(3); A=np.linalg.norm(np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0]),axis=1); k=np.repeat(np.arange(len(e)),np.maximum(1,(A/2/1.1e-6).astype(int))); w=R.dirichlet((1,1,1),len(k)); t=cKDTree((e[k]*w[...,None]).sum(1)); near=np.where(np.abs(X[:,1]-q['V'][:,1].mean())<.14)[0]; dd,_=t.query(X[near],distance_upper_bound=reach,workers=2); m=np.isfinite(dd); i=near[m]; dd=dd[m]
    if not len(i): return
    s=q['src']; _,j=s['t'].query(X[i],workers=2); T=s['D'][j]; T=nrm(T-N[i]*(T*N[i]).sum(1,keepdims=True)+1e-9); sd=np.cross(T,N[i]); u=(X[i]*T).sum(1); v=(X[i]*sd).sum(1); rn=R.random(65536); cv=np.floor(v/.00085).astype(np.int64); H=lambda a,b:rn[(a*73856093^b*19349663)%65536]; cu=np.floor(u/.0052+H(cv,cv*0+7)*3).astype(np.int64); f=np.abs(v/.00085-cv-.5)*2; g=np.abs(u/.0052+H(cv,cv*0+7)*3-cu-.5)*2; on=np.clip((np.clip(1-dd/reach,0,1)**1.25*1.15-H(cv,cu+31))/.16,0,1)*np.clip((1.05-f)/.35,0,1)*np.clip((1.1-g)/.35,0,1); base=np.clip(1-dd/(reach*.55),0,1)**1.6*.55; z=np.maximum(on*.93,base)[:,None]; d['c'][i]=d['c'][i]*(1-z)+np.array(col)*z; d['ro'][i]=d['ro'][i]*(1-z[:,0])+.72*z[:,0]
def muscle(x,y,J):
    """height of the muscles on the front, metres"""
    s5,s4,s3,s1=J['spine_05'][1],J['spine_04'][1],J['spine_03'][1],J['spine_01'][1]; ax=np.abs(x); G=lambda v,w:np.exp(-(v/w)**2); ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); pe=s5-.068+.040*(ax/.145)**2.2; h=-.0042*G(x,.0075)*ss(s5-.075,s5-.045,y)*(1-ss(s5+.045,s5+.085,y)); h-=.0075*G(y-pe,.0095)*ss(.008,.03,ax)*(1-ss(.135,.17,ax)); h+=.0035*G(y-pe-.03,.028)*ss(.01,.05,ax)*(1-ss(.11,.16,ax)); ab=ss(s1-.01,s1+.02,y)*(1-ss(s5-.095,s5-.075,y)); xo=.066+.010*np.sin((y-s1)*14); h-=.0040*G(x,.0060)*ab; h-=.0048*G(ax-xo,.0095)*ab
    for yi in(s5-.118,s5-.172,s5-.228,s5-.285): h-=.0036*G(y-yi-.010*(ax/.065),.0062)*(1-ss(xo-.012,xo,ax))*ab
    for k in range(4): h-=.0026*G((y-(s5-.115-.032*k))-(ax-.105)*.75,.0062)*ss(.088,.10,ax)*(1-ss(.125,.15,ax))
    return h-.0020*G(np.hypot(x,(y-(s1+.008))),.0075)
def bare(p,d,g,c):
    X,N=d['X'],d['N']; x,y=X[:,0],X[:,1]; e=.0012; f=(N[:,2]>-.05); m=lambda a,b:muscle(a,b,g.J); gx=(m(x+e,y)-m(x-e,y))/(2*e); gy=(m(x,y+e)-m(x,y-e))/(2*e); h0=m(x,y); b=np.clip(-N[:,2]*3,0,1); hb=lambda a,q:-.0060*np.exp(-(a/.011)**2)-.0035*np.exp(-((np.abs(a)-.085-.03*(q-g.J['spine_05'][1]))/.012)**2)*np.clip((q-g.J['spine_04'][1])/.05,0,1); bx=(hb(x+e,y)-hb(x-e,y))/(2*e); by=(hb(x,y+e)-hb(x,y-e))/(2*e); w=np.clip(N[:,2]*3+.15,0,1); G_=np.stack([gx*w+bx*b,gy*w+by*b,np.zeros(len(x))],1)*1.25; G_=G_-N*(G_*N).sum(1,keepdims=True); d['n']=nrm(np.einsum('nij,nj->ni',d['G3i'],nrm(N-G_))); sh=np.clip(1+(h0*w+hb(x,y)*b)*52,.50,1.08); rn=np.random.default_rng(2).normal(1,.02,len(x)); d['c']=np.asarray(c)*(sh*rn)[:,None]*np.stack([np.ones(len(x)),.97+.03*sh,.95+.05*sh],1); ni=np.hypot(np.abs(x)-.088,y-(g.J['spine_05'][1]-.030)); q=np.clip(1-(ni-.0085)/.003,0,1)*(N[:,2]>.2); d['c']=d['c']*(1-q[:,None]*.52); d['ao']=np.clip(d['ao'],.5,1)*np.clip(1+(h0*w+hb(x,y)*b)*40,.55,1); d['ro']=np.full(len(x),.50); d['me']=np.zeros(len(x)); d['cls']=np.full(len(x),.49)
def edges(V,F):
    w=weld(V); e=np.sort(w[np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]])],1); e=e[e[:,0]!=e[:,1]]; u,c=np.unique(e,axis=0,return_counts=True); return np.isin(w,u[c==1])
def thin(q,sk,tr,reach,least=.0009):
    b=edges(q['V'],q['F'])
    if not b.any(): return
    w=weld(q['V']); e=np.sort(w[np.vstack([q['F'][:,[0,1]],q['F'][:,[1,2]],q['F'][:,[2,0]]])],1); e=e[e[:,0]!=e[:,1]]; u,c=np.unique(e,axis=0,return_counts=True); u=u[c==1]; n=w.max()+1; X=np.zeros((n,3)); X[w]=q['V']; k=np.zeros(n); np.add.at(k,u.ravel(),1); m=k>0
    for _ in range(7): Y=np.zeros((n,3)); np.add.at(Y,u[:,0],X[u[:,1]]); np.add.at(Y,u[:,1],X[u[:,0]]); X[m]=.45*X[m]+.55*Y[m]/k[m][:,None]
    q['V']=X[w]
    d,_=cKDTree(q['V'][b]).query(q['V']); near=np.clip(d/reach,0,1); _,i=tr.query(q['V'],k=3); P=sk['V'][i].mean(1); N=nrm(sk['N'][i].mean(1)); sh=((q['V']-P)*N).sum(1); q['V']=q['V']-N*(np.maximum(0,sh-least)*(1-near)**1.5*.95)[:,None]; q['N']=vn(q['V'],q['F'],weld(q['V']))
def tighten(V,sk,tr,g,t):
    """a beard that follows the jaw: t is what is left of its height on the cheeks and at the chin"""
    d,i=tr.query(V,k=4); w=1/(d+.0015); w/=w.sum(1,keepdims=True); P=(sk['V'][i]*w[...,None]).sum(1); N=nrm((sk['N'][i]*w[...,None]).sum(1)); h=((V-P)*N).sum(1); J=g.J['jaw']; c=np.clip((J[1]-.020-V[:,1])/.030,0,1)*np.clip((V[:,2]-J[2]-.035)/.03,0,1)*np.clip((.055-np.abs(V[:,0]))/.025,0,1); k=t[0]+(t[1]-t[0])*c; return V-N*(np.maximum(0,h-.0012)*(1-k))[:,None]
def cutmesh(p,f):
    """keeps the side where f is above nought, with a clean new edge"""
    F=p['F']; s=f>0; n=s[F].sum(1); keep=F[n==3]; A={k:[p[k]] for k in('V','N','uv','S')}; m=len(p['V']); made={}; new=[]
    def mid(a,b):
        k=(a,b) if a<b else (b,a)
        if k not in made: t=f[a]/(f[a]-f[b]); made[k]=(m+len(made),a,b,t)
        return made[k][0]
    for t,c in zip(F[(n==1)|(n==2)],n[(n==1)|(n==2)]):
        q=[t[i] for i in range(3)]
        if c==1:
            while not s[q[0]]: q=q[1:]+q[:1]
            new.append([q[0],mid(q[0],q[1]),mid(q[0],q[2])])
        else:
            while s[q[0]]: q=q[1:]+q[:1]
            a,b=mid(q[0],q[1]),mid(q[0],q[2]); new+=[[a,q[1],q[2]],[a,q[2],b]]
    M=list(made.values())
    if M: ia,ib,t=np.array([x[1] for x in M]),np.array([x[2] for x in M]),np.array([x[3] for x in M])[:,None]; [A[k].append(p[k][ia]*(1-t)+p[k][ib]*t) for k in A]
    for k in A: p[k]=np.vstack(A[k])
    p['N']=nrm(p['N']); p['C']=None; z=len(p['V']); p['J']=np.zeros((z,4),int); p['W']=np.ones((z,4))/4; p['M']={}; F=np.vstack([keep,np.array(new,int).reshape(-1,3)]); u=np.unique(F); r=-np.ones(z,int); r[u]=np.arange(len(u)); p['F']=r[F]; [p.update({k:p[k][u]}) for k in('V','N','uv','S','J','W')]; return p
def outside(top,inner,gap=.006,reach=.055,low=None):
    """moves an outer layer out of everything worn under it, in the game's own place"""
    R=np.random.default_rng(7); P=[];N=[]
    for q in inner: e=q['G'][q['F']]; w=R.dirichlet((1,1,1),len(e)*5).reshape(len(e),5,3); P.append(np.einsum('nkc,ncd->nkd',w,e).reshape(-1,3)); N.append(nrm(np.einsum('nkc,ncd->nkd',w,q['GN'][q['F']]).reshape(-1,3)))
    P=np.vstack(P); N=np.vstack(N); t=cKDTree(P); w=weld(top['G']); tot=0
    for _ in range(4):
        V,A=top['G'],top['GN']; d,i=t.query(V,k=10,distance_upper_bound=reach); ok=np.isfinite(d); i=np.where(ok,i,0); same=(np.einsum('nkd,nd->nk',N[i],A)>.25)&ok; h=np.einsum('nkd,nkd->nk',V[:,None]-P[i],N[i]); ww=same/(d.clip(0,9)+.004)**2; ww=np.where(same,ww,0); s=ww.sum(1); hh=np.where(s>0,(ww*h).sum(1)/np.maximum(s,1e-9),9.); nn=nrm((N[i]*ww[...,None]).sum(1)+1e-9); go=np.clip(gap-hh,0,.05)*(s>0); tot=max(tot,float(go.max())); D=nn*go[:,None]; n=w.max()+1; c=np.bincount(w,minlength=n); D=np.stack([np.bincount(w,D[:,k],n)/c for k in range(3)],1)
        E=np.vstack([top['F'][:,[0,1]],top['F'][:,[1,2]],top['F'][:,[2,0]]]); a,b=w[E[:,0]],w[E[:,1]]
        for _ in range(3): S=np.zeros((n,3)); k=np.zeros(n); np.add.at(S,a,D[b]); np.add.at(S,b,D[a]); np.add.at(k,a,1); np.add.at(k,b,1); M=S/np.maximum(1,k)[:,None]; L=np.linalg.norm(M,axis=1)>np.linalg.norm(D,axis=1); D=np.where(L[:,None],M*.9,D)
        top['G']=V+D[w]; top['GN']=nrm(top['GN']+vn(top['G'],top['F'],w)-vn(V,top['F'],w))
    print('   ',top['name'],'moved outside by up to',round(tot*1000),'mm')
class Coils:
    """tight curls: little rings round scattered points"""
    def __init__(s,X,step=.0032,seed=3):
        R=np.random.default_rng(seed); lo,hi=X.min(0)-.01,X.max(0)+.01; n=np.ceil((hi-lo)/step).astype(int); g=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).reshape(-1,3)*step+lo; near=cKDTree(X[::max(1,len(X)//20000)]).query(g,distance_upper_bound=step*2.5,workers=2)[0]<9; g=g[near]; s.P=g+R.uniform(-.48,.48,g.shape)*step; s.t=cKDTree(s.P); s.ph=R.uniform(0,6.28,len(s.P)); s.ax=nrm(R.normal(size=s.P.shape)); s.step=step
    def h(s,X):
        d,i=s.t.query(X,k=2,workers=2); v=X-s.P[i[:,0]]; a=s.ax[i[:,0]]; z=(v*a).sum(1); r=np.sqrt(np.maximum(1e-12,(v**2).sum(1)-z*z)); edge=np.clip((d[:,1]-d[:,0])/(s.step*.35),0,1); j=i[:,0]; w=np.sin(v[:,0]/s.step*5.1+s.ph[j])*np.cos(v[:,1]/s.step*4.3+s.ph[j]*2)+np.sin(v[:,2]/s.step*6.2-s.ph[j]); return np.clip((.5+.5*np.sin(r/s.step*(8.+2.*np.cos(s.ph[j]))+z/s.step*7.+s.ph[j]+w*1.1))*.58+.34*edge*(1-np.clip(d[:,0]/s.step,0,1))+.1*edge,0,1)
def curly(p,d,amt=1.,step=.0032):
    X,N=d['X'],d['N']; k=Coils(X,step); h0=k.h(X); e=.00045; g=np.stack([k.h(X+np.eye(3)[i]*e)-h0 for i in range(3)],1)/e*.00052*amt; g=g-N*(g*N).sum(1,keepdims=True); m=np.linalg.norm(g,axis=1,keepdims=True); g=g/np.maximum(1,m/1.1); n=nrm(N-g); d['n']=nrm(np.einsum('nij,nj->ni',d['G3i'],n)); d['c']=d['c']*(.30+1.55*h0)[:,None]; d['ao']=d['ao']*np.clip(.38+.75*h0,0,1); d['ro']=np.full(len(X),.80)
def build(n,o):
    t0=time.time(); g=Glb(HERO+n+'_lod1.glb'); g2=Glb(HERO+n+'_lod2.glb'); fam=family(g); r=skeleton(g,o.get('g',1.),o.get('head',1.16),1.,{**dict(torso=1.07,deep=1.06,arm=1.14,leg=1.16,hand=1.16,foot=1.16),**o.get('bulk',{})}); T=2048; SK=('Skin_Head','Skin_Body','Skin_Torso')
    P=g.parts(); P=[p for p in P if p['name'] not in('Cornea','EyeShadow','TearLine') and not p['name'].endswith('Strands')]; fam2=family(g2); H2=[p for p in g2.parts(('Hair_Strands','Beard_Strands'))]
    mood=MOODS[o.get('mood','angry')]; mix=lambda p,w:sum((p['M'][k]*v for k,v in w.items() if k in p['M']),np.zeros_like(p['V']))
    if o.get('second'):
        g3=Glb(HERO+n+'_b_lod1.glb'); fam3=family(g3); tk=o['second']; P3=[p for p in g3.parts() if p['name'] in tk]
        if 'Skin_Body' in tk: P=[p for p in P if p['name'] not in('Skin_Body','Skin_Torso')]
        for p in P3:
            p['g']=g3; p['fam']=(g3,fam3)
            if p['name']=='Cloth_TankTop' and o.get('chest'): p['name']='Chest'; w_=weld(p['V']); e_=np.sort(w_[np.vstack([p['F'][:,[0,1]],p['F'][:,[1,2]],p['F'][:,[2,0]]])],1); u_,c_=np.unique(e_,axis=0,return_counts=True); bd_=np.isin(w_,u_[c_==1]); dd_,_=cKDTree(p['V'][bd_]).query(p['V']); p['bd']=bd_
            elif p['name'].startswith('Cloth'): p['name']='Cloth_under'
        up_=g.J['pelvis']-g3.J['pelvis']; print('   second body moved by',np.round(up_,4).tolist())
        for p in P3: p['V']=p['V']+up_
        P+=P3
    if o.get('drop'): P=[p for p in P if p['name'] not in o['drop']]
    rightout(P)
    dome=Dome([p for p in P if p['name']=='Skin_Head'][0],g,o.get('crown',.017)); [dome.part(p) for p in P if p['name']=='Skin_Head']; [dome.part(p) for p in H2]
    body=[];head=[]
    for p in P:
        nm=p['name']
        if nm in('Teeth','Tongue'): p=unwrap(simplify(p,o.get('teeth',900) if nm=='Teeth' else 120)); p['dens']=.38 if nm=='Teeth' else .2; p['cls']=0.
        if nm in('Lashes','Brows'): p['C']=np.ones((len(p['V']),3))*np.array(p['mt']['pbrMetallicRoughness']['baseColorFactor'][:3]); p=ribbons(p,o.get('brow',.9) if nm=='Brows' else 1.1); p['ro']=.9
        if p['M'] and nm!='Skin_Body':
            D=mix(p,mood); w=weld(p['V']); a=vn(p['V'],p['F'],w); p['V']=p['V']+D; p['N']=p['N'] if p.get('rib') else nrm(p['N']+vn(p['V'],p['F'],w)-a)
        if nm in SK: p['cls']=.49
        if nm=='Skin_Head': p['dens']=1.45; p['small']=.25
        if nm=='Skin_Body': p['dens']=1.25
        if nm.startswith('Cloth'): p['bump']=o.get('bump',1.45); p['cls']=.09
        if nm=='Eye':
            p['dens']=2.2; c_=[sphere(p['V'][p['V'][:,0]<0]),sphere(p['V'][p['V'][:,0]>0])]; a_=np.radians(o.get('gaze',5.)); Rg=np.array([[1,0,0],[0,np.cos(a_),-np.sin(a_)],[0,np.sin(a_),np.cos(a_)]]); globals()['Rg_']=Rg
            for s_,c0 in((p['V'][:,0]<0,c_[0]),(p['V'][:,0]>0,c_[1])): p['V'][s_]=(p['V'][s_]-c0)@Rg.T+c0; p['N'][s_]=p['N'][s_]@Rg.T
        if nm=='Shoes': p['dens']=1.05
        if nm=='Socks': p['dens']=.5
        p['S']=slots(*((p['fam'][0],p,p['fam'][1]) if p.get('fam') else (g,p,fam))); (head if nm in('Skin_Head','Teeth','Tongue','Eye','Lashes','Brows') else body).append(p)
    sk=[p for p in head if p['name']=='Skin_Head'][0]; tr=cKDTree(sk['V'])
    if o.get('fade') and sk['C'] is not None: fade(g,sk,o['fade'])
    hc=np.array([0,g.J['head'][1]+.07,g.J['head'][2]+.02]); HS=np.zeros((1,len(SLOTS))); HS[0,SI['Head']]=1; caps={}
    def follow(p): dd,i=tr.query(p['V'],k=3); w=1/(dd+.002); w/=w.sum(1,keepdims=True); p['M']={k:(v[i]*w[...,None]).sum(1) for k,v in sk['M'].items()}; p['V']=p['V']+mix(p,mood); return p
    def tint(p):
        c=o.get('beardcol' if p['name'].startswith('Beard') else 'haircol')
        if c is not None: p['C']=p['C']*(np.array(c)/np.maximum(1e-6,np.median(p['C'],0)))
        L=o.get('longbeard')
        if L and p['name'].startswith('Beard'): y0=g.J['jaw'][1]-.045; f=np.clip((y0-p['V'][:,1])/.045,0,1)**1.25; p['V']=p['V']+np.stack([-p['V'][:,0]*f*.30,-L*f,-.012*f],1)
        return p
    hsrc=g
    for p in g.parts(('Hair_Strands','Beard_Strands')):
        if p['name'].startswith('Hair') and o.get('nohair'): continue
        dome.part(p); beard=p['name'].startswith('Beard'); so=o.get('solid',{}).get('beard' if beard else 'hair',{})
        if so is None: continue
        if beard: p=follow(p)
        p=tint(p); q=solid(p,sk,**{**(dict(tris=2600,alpha=.0055,off=.0008,least=16,bump=.0012,smooth=3) if beard else dict(bump=.0042)),**so}); q['S']=np.repeat(HS,len(q['V']),0); q['dens']=.9; q['small']=1.; q['cls']=.09
        if not beard and o.get('fade'):
            d,_,_=fadeline(g,q['V'],o['fade']); k=(d[q['F']]>-.004).any(1); u=np.unique(q['F'][k]); r_=-np.ones(len(q['V']),int); r_[u]=np.arange(len(u)); q['F']=r_[q['F'][k]]
            for a in('V','N','uv','J','W','S'): q[a]=q[a][u]
            q['M']={a:v[u] for a,v in q['M'].items()}; d=d[u]; lo_=d<0; q['V'][lo_,1]-=d[lo_]*.97; q['N']=vn(q['V'],q['F'],weld(q['V']))
        if beard and o.get('whisker',-.012) is not None:
            e_=(g.J['eye_l']+g.J['eye_r'])/2; k=~((q['V'][q['F']][...,1]>e_[1]+o.get('whisker',-.012))&(q['V'][q['F']][...,2]<e_[2]-.045)).any(1); u=np.unique(q['F'][k]); r_=-np.ones(len(q['V']),int); r_[u]=np.arange(len(u)); q['F']=r_[q['F'][k]]
            for a in('V','N','uv','J','W','S'): q[a]=q[a][u]
            q['M']={a:v[u] for a,v in q['M'].items()}
        thin(q,sk,tr,o.get('taper',(.034,.013))[beard])
        if beard and o.get('tight'): q['V']=tighten(q['V'],sk,tr,g,o['tight']); q['N']=vn(q['V'],q['F'],weld(q['V']))
        if not beard and o.get('ringlets'): r_=ringlets(q,g,{**o['ringlets'],'line':o.get('fade') or {}},hc); r_['S']=np.repeat(HS,len(r_['V']),0); head.append(r_)
        caps[beard]=q; head.append(q)
        if beard and o.get('chinlocks'): r_=chinlocks(q,sk,g,o['chinlocks']); r_['S']=np.repeat(HS,len(r_['V']),0); head.append(r_)
    for p in H2:
        beard=p['name'].startswith('Beard'); p=ribbons(p,o.get('wide',(.62,.5))[beard]); most=o.get('loose',(900,420))[beard]; m=p['rib']; rng=np.random.default_rng(4)
        if not beard and o.get('nohair'): continue
        if beard: p=follow(p)
        else: p['M']={}
        p=tint(p)
        if beard and o.get('tight'): p['V']=tighten(p['V'],sk,tr,g,o['tight'])
        q=p['V'].reshape(-1,m,3); k=np.ones(len(q),bool)
        if beard in caps: dd,i=cKDTree(caps[beard]['V']).query(p['V']); hi=((p['V']-caps[beard]['V'][i])*caps[beard]['N'][i]).sum(1).reshape(-1,m).max(1); k=(hi>-.0008)&(hi<o.get('fly',(.007,.009))[beard])
        if not beard and o.get('fade'): d,_,_=fadeline(g,p['V'],o['fade']); k&=d.reshape(-1,m).min(1)>-.002
        ix=np.where(k)[0]
        if not beard and o.get('bangs'):      # hair over the forehead stays
            ey=(g.J['eye_l']+g.J['eye_r'])/2; bg=np.where((q[:,:,1].min(1)<ey[1]+.066)&(q[:,:,2].max(1)>ey[2]-.035)&(np.abs(q[:,:,0]).min(1)<.070))[0]; bg=np.sort(rng.permutation(bg)[:o['bangs']]); ix=np.setdiff1d(rng.permutation(ix)[:most],bg); w_=q[bg].reshape(len(bg),-1,2,3); md_=w_.mean(2,keepdims=True); q[bg]=(md_+(w_-md_)*1.9).reshape(len(bg),-1,3); p['V']=q.reshape(-1,3); ix=np.r_[ix,bg]; print('    bangs',len(bg))
        ix=np.sort(rng.permutation(ix)[:max(most,len(ix))] if (not beard and o.get('bangs')) else rng.permutation(ix)[:most]); j=(ix[:,None]*m+np.arange(m)).ravel(); f=p['F'].reshape(len(q),-1,3)-np.arange(len(q))[:,None,None]*m; f=(f[ix]+np.arange(len(ix))[:,None,None]*m).reshape(-1,3)
        for a in('V','N','J','W','C','uv'): p[a]=p[a][j]
        p['M']={a:v[j] for a,v in p['M'].items()}; p['F']=f; p['S']=np.repeat(HS,len(p['V']),0); p['ro']=.6; p['cls']=.09; up=nrm(p['V']-hc); p['N']=nrm(p['N']*.55+up*.75); head.append(p); print('   loose strands',len(ix),'of',len(q))
    for p in body:
        if p['name']!='Chest': continue
        sb=[q for q in body if q['name']=='Skin_Body'][0]; e=sb['V'][sb['F']]; w=np.random.default_rng(3).dirichlet((.7,.7,.7),len(e)*14).reshape(len(e),14,3); SP=np.einsum('nkc,ncd->nkd',w,e).reshape(-1,3); SN=nrm(np.einsum('nkc,ncd->nkd',w,sb['N'][sb['F']]).reshape(-1,3)); SS=np.einsum('nkc,ncd->nkd',w,sb['S'][sb['F']]).reshape(-1,len(SLOTS)); t_=cKDTree(SP); b=p['bd']; B=p['V'][b]; dd,i=t_.query(B); go=SP[i]-B; tg=go-SN[i]*(go*SN[i]).sum(1,keepdims=True); mv=np.where((dd<.035)[:,None],go+nrm(tg+1e-9)*np.minimum(.006,np.linalg.norm(tg,axis=1))[:,None]-SN[i]*.0011,-p['N'][b]*.002); d2,j=cKDTree(B).query(p['V'],k=6); w=1/(d2+.003)**2; w/=w.sum(1,keepdims=True); f=np.clip(1-d2[:,0]/.05,0,1)**1.4; p['V']=p['V']+(mv[j]*w[...,None]).sum(1)*f[:,None]-p['N']*((1-f)*.0025)[:,None]; S_=(SS[i][j]*w[...,None]).sum(1); p['S']=p['S']*(1-f[:,None])+S_*f[:,None]; p['S']/=p['S'].sum(1,keepdims=True); p['N']=vn(p['V'],p['F'],weld(p['V'])); sn=SN[t_.query(p['V'])[1]]; p['N']=nrm(p['N']*(1-f[:,None])+sn*f[:,None]); print('   chest sewn on, edge gap before',round(float(np.median(dd)),4))
    if o.get('snug'): snug(body,g,o['snug'])
    if o.get('open'):
        for p in body:
            if p['name']=='Cloth_top': cutmesh(p,o['open'](p['V'],p['N'],g))
        if o.get('hood'):      # the hood of the sweater underneath lies over the jacket
            nj=g.J['neck_01']; u_=[p for p in body if p['name']=='Cloth_under'][0]; lb=islands(u_['F'],len(u_['V']))[u_['F'][:,0]]; hd=np.zeros(len(lb),bool)
            for i in np.unique(lb):
                v=u_['V'][u_['F'][lb==i]].reshape(-1,3)
                if v[:,1].min()>nj[1]-.24 and v[:,1].max()>nj[1]+.02 and v[:,2].min()<nj[2]-.03: hd|=lb==i
            def pick(p,m):
                q={**p}; u=np.unique(p['F'][m]); r_=-np.ones(len(p['V']),int); r_[u]=np.arange(len(u)); q['F']=r_[p['F'][m]]
                for a in('V','N','uv','J','W','S','C'): q[a]=p[a][u] if p.get(a) is not None else None
                q['M']={a:v[u] for a,v in p['M'].items()}; return q
            hod=pick(u_,hd); hod['hood']=True; bod=pick(u_,~hd); body=[p for p in body if p is not u_]+[bod,hod]; print('    hood triangles',int(hd.sum()),'of',len(hd))
            for p in body:
                if p['name']=='Cloth_top': cutmesh(p,np.maximum(np.hypot(p['V'][:,0],p['V'][:,2]-nj[2])-.122,nj[1]-.03-p['V'][:,1]))
    # skin that cloth covers is left out, except close to where the cloth ends
    cl=[p for p in body if p['name'].startswith(('Cloth','Shoes'))]; R_=np.random.default_rng(1); CP=[]
    for p in cl: e=p['V'][p['F']]; w=R_.dirichlet((1,1,1),len(e)*6).reshape(len(e),6,3); CP.append(np.einsum('nkc,ncd->nkd',w,e).reshape(-1,3))
    ct=cKDTree(np.vstack(CP)); CP=np.vstack(CP)
    ct0,CP0=ct,CP; cb=[q for q in body if q['name']=='Cloth_bottom']
    for p in body:
        if (p['name'] not in('Skin_Body','Skin_Torso','Shoes','Socks','Cloth_under') or p.get('hood')) : continue
        ct,CP=ct0,CP0
        if p['name']=='Cloth_under':
            ot=[q for q in body if q['name']=='Cloth_top']
            if not ot: continue
            e=ot[0]['V'][ot[0]['F']]; w=R_.dirichlet((1,1,1),len(e)*6).reshape(len(e),6,3); CP=np.einsum('nkc,ncd->nkd',w,e).reshape(-1,3); ct=cKDTree(CP)
        if p['name'] in('Shoes','Socks'):
            if not cb: continue
            e=cb[0]['V'][cb[0]['F']]; w=R_.dirichlet((1,1,1),len(e)*6).reshape(len(e),6,3); CP=np.einsum('nkc,ncd->nkd',w,e).reshape(-1,3); ct=cKDTree(CP)
        nb=ct.query_ball_point(p['V'],.055 if p['name']=='Cloth_under' else .03); cov=np.zeros(len(p['V']),bool)
        for i,l in enumerate(nb):
            if l: d=CP[l]-p['V'][i]; u=d@p['N'][i]; cov[i]=((u>(-.05 if p['name']=='Cloth_under' else -.02))&(np.linalg.norm(d-u[:,None]*p['N'][i],axis=1)<(.011 if p['name']=='Cloth_under' else .006))).any()
        if (~cov).any(): dd,_=cKDTree(p['V'][~cov]).query(p['V']); cov&=dd>(.018 if p['name'].startswith(('Skin','Cloth_under')) else .006)
        if p['name']=='Skin_Body' and 'Skin_Body' in(o.get('second') or ()) and cb:      # nothing of a bare leg may come through the trousers
            v=p['V']; bv=cb[0]['V']; hi_=np.percentile(bv[:,1],99.5); lo_=bv[:,1].min(); arm_=p['S'][:,[i_ for i_,n_ in enumerate(SLOTS) if n_.startswith(('Arm','Hand','Fore','Thumb','Index','Middle','Ring','Pinky'))]].sum(1)>.5; cov|=(v[:,1]<hi_-.022)&(v[:,1]>lo_+.035)&~arm_&(np.abs(v[:,0])<.34)
        if p['name'] in('Skin_Body','Skin_Torso') and o.get('open') and 'Skin_Body' in(o.get('second') or ()):      # bare arms and back would come through the jacket
            import paint100 as pa_
            v=p['V']; nj=g.J['neck_01']; tt_=[q for q in body if q['name']=='Cloth_top'][0]; ta,ra,_=pa_.arm_t(g,tt_['V']); cuff=np.percentile(ta[(ra<.14)&(ta>0)],99.6); tv,rv,_=pa_.arm_t(g,v); vis=(o['open'](v,p['N'],g)<.030)|((np.hypot(v[:,0],v[:,2]-nj[2])<.10)&(v[:,1]>nj[1]-.05))|((tv>cuff-.11)&(rv<.14))|(np.abs(v[:,0])>np.abs(tt_['V'][:,0]).max()-.02); cov|=~vis
        if p['name']=='Cloth_under' and o.get('open'):      # under an open jacket only the opening, the collar and the cuffs are seen
            v=p['V']; nj=g.J['neck_01']; seen=(o['open'](v,p['N'],g)<.026)|((np.hypot(v[:,0],v[:,2]-nj[2])<.135)&(v[:,1]>nj[1]-.045))|(np.abs(v[:,0])>.42); cov|=~seen
        k=~cov[p['F']].all(1); print('   ',p['name'],'covered triangles left out',int((~k).sum()),'of',len(k)); u=np.unique(p['F'][k]); r_=-np.ones(len(p['V']),int); r_[u]=np.arange(len(u)); p['F']=r_[p['F'][k]]
        for a in('V','N','uv','J','W','S'): p[a]=p[a][u]
        p['C']=p['C'][u] if p['C'] is not None else None; p['M']={a:v[u] for a,v in p['M'].items()}
        if p['name']=='Cloth_under' and len(p['F']):      # scraps that would show through the jacket
            w_=weld(p['V']); lb=islands(w_[p['F']],w_.max()+1); ct_=np.bincount(lb[w_[p['F'][:,0]]]); ok=(ct_[lb[w_[p['F'][:,0]]]]>=.22*ct_.max())|((np.abs(p['V'][p['F'][:,0],0])>.42)&(ct_[lb[w_[p['F'][:,0]]]]>60)); u=np.unique(p['F'][ok]); r_=-np.ones(len(p['V']),int); r_[u]=np.arange(len(u)); p['F']=r_[p['F'][ok]]; [p.update({a:p[a][u]}) for a in('V','N','uv','J','W','S')]; p['C']=p['C'][u] if p['C'] is not None else None; print('    scraps left out',int((~ok).sum()))
    if o.get('chest') and cb:
        for p in body:
            if p['name']=='Chest': k=(p['V'][p['F']][...,1].max(1)>np.percentile(cb[0]['V'][:,1],99.5)-.022); u=np.unique(p['F'][k]); r_=-np.ones(len(p['V']),int); r_[u]=np.arange(len(u)); p['F']=r_[p['F'][k]]; [p.update({a:p[a][u]}) for a in('V','N','uv','J','W','S','C') if p.get(a) is not None]; p['M']={a:v[u] for a,v in p['M'].items()}; p['bd']=p['bd'][u] if p.get('bd') is not None else None; print('    chest ends at the waistband',int((~k).sum()))
    body=[p for p in body if len(p['F'])]
    top=[p for p in body if p['name']=='Cloth_top']
    if top and o.get('plug',True):
        t=top[0]; c0=np.array([0,0,g.J['neck_01'][2]-.004]); v=t['V']; nk=v[(np.hypot(v[:,0],v[:,2]-c0[2])<.15)&(v[:,1]>g.J['neck_01'][1]-.16)]; A_=48; th=np.arange(A_)/A_*2*np.pi; an=np.arctan2(nk[:,0],nk[:,2]-c0[2])%(2*np.pi); ra=np.hypot(nk[:,0],nk[:,2]-c0[2]); rim=[]
        for a_ in th:
            q=np.abs((an-a_+np.pi)%(2*np.pi)-np.pi)<.16; yt=nk[q,1].max() if q.any() else g.J['neck_01'][1]-.03; lo=q&(np.abs(nk[:,1]-(yt-.016))<.012); rr=np.percentile(ra[lo],4)-.0065 if lo.any() else .070; rim.append((yt-.018,rr))
        rim=np.array(rim); 
        for _ in range(3): rim=(np.roll(rim,1,0)+2*rim+np.roll(rim,-1,0))/4
        V_=[];K=5
        for k in range(K+1): f=k/K; rr=rim[:,1]*(1-f)+.02*f; V_.append(np.stack([np.sin(th)*rr,rim[:,0]+.028*f*(2-f)*.5,c0[2]+np.cos(th)*rr],1))
        V_=np.vstack(V_); F_=[]
        for k in range(K):
            for i in range(A_): a_,b_=k*A_+i,k*A_+(i+1)%A_; F_+=[[a_,b_,a_+A_],[b_,b_+A_,a_+A_]]
        F_=np.array(F_); N_=vn(V_,F_,np.arange(len(V_)))
        if N_[:,1].mean()<0: F_=F_[:,::-1]; N_=-N_
        sb=[p for p in P if p['name']=='Skin_Torso' or p['name']=='Skin_Body'][0]; S_=np.zeros((len(V_),len(SLOTS))); S_[:,SI['Chest']]=.8; S_[:,SI['Neck']]=.2; uvn=np.stack([np.tile(np.arange(A_)/A_,K+1),np.repeat(np.arange(K+1)/K*.3,A_)],1)
        body.append(unwrap(dict(name='Plug',mesh='',V=V_,N=N_,F=F_,uv=uvn,C=None,J=np.zeros((len(V_),4),int),W=np.ones((len(V_),4))/4,M={},S=S_,mt=dict(name='Plug',pbrMetallicRoughness=dict(baseColorFactor=[*o.get('plugcol',(.10,.045,.022)),1],roughnessFactor=.6)),cls=.49 if 'plugcol' not in o else .09,dens=.5)))
    br=[p for p in head if p['name']=='Brows'][0]; sw=vn(sk['V'],sk['F'],weld(sk['V'])); dd,i=cKDTree(sk['V']).query(br['V'],k=4); w=1/(dd+.0008); w/=w.sum(1,keepdims=True); sn=nrm((sw[i]*w[...,None]).sum(1)); hh=(br['V']-(sk['V'][i]*w[...,None]).sum(1)); hh=(hh*sn).sum(1); br['V']=br['V']+sn*np.clip(.0009-hh,-.0012,.004)[:,None]; br['N']=nrm(sn+br['N']*.25); m_=br['rib']; q_=br['V'].reshape(-1,m_,3); mid=(q_[:,0::2]+q_[:,1::2])/2; BP=np.concatenate([mid[:,k]*(1-t)+mid[:,k+1]*t for k in range(mid.shape[1]-1) for t in np.linspace(0,1,7)]); o['_brow']=cKDTree(BP)
    if o.get('_drawn') is not None and not o.get('strandbrow'): head=[p for p in head if p['name']!='Brows']
    if o.get('gear'):
        import gear100 as ge
        sf=ge.surface([p for p in body if p['name'].startswith(('Cloth_top','Cloth_under','Chest','Skin'))]+[sk]); ex=o['gear'](ge,g,sk,sf,caps)
        if 'curls' in ex:
            src_,op_=ex.pop('curls'); src_={**src_,'mt':dict(name='Curl',pbrMetallicRoughness=dict(baseColorFactor=[*[float(x) for x in np.median(src_['C'],0)],1],roughnessFactor=.6))}; q_=ringlets(src_,g,{**op_,'line':dict(front=-9,back=-9)},hc); q_['S']=np.repeat(HS,len(q_['V']),0); ex.setdefault('head',[]).append(q_)
        for where,ps in ex.items():
            ps=[q for q in ps]; T_=globals().setdefault('_tr',None)
            for q in ps:
                if q.get('unwrap'): C_=q['C'][0]; q=unwrap(q); q['C']=np.repeat(C_[None],len(q['V']),0)
                if q['S'] is None: q['S']=sf['S'][sf['t'].query(q['V'])[1]]
                (head if where=='head' else body).append(q)
    if o.get('drawnhair'):
        import hair100 as hr, gear100 as ge
        dh=o['drawnhair']
        if dh.get('base'): head.append(ge.slick(g,sk,tuple(x*.55 for x in dh['col']),front=dh['base'],rear=-.050))
        head.append(hr.make(g,sk,dh))
    if o.get('drawnbeard'):
        import hair100 as hr
        bq=hr.make(g,sk,{**o['drawnbeard'],'kind':'longbeard','name':'BeardLock'}); bq=follow(bq) if False else bq; dd_,i_=tr.query(bq['V'],k=3); w_=1/(dd_+.004); w_/=w_.sum(1,keepdims=True); bq['M']={k:(v[i_]*w_[...,None]).sum(1)*.8 for k,v in sk['M'].items()}; head.append(bq)
    for p in body+head: p['G']=r['togame'](p['V'],p['S']); p['G3']=r['mat3'](p['S']); p['G3i']=np.linalg.inv(p['G3']).transpose(0,2,1); p['GN']=nrm(np.einsum('nij,nj->ni',p['G3i'],p['N']))
    by=lambda *n_:[p for p in body if p['name'] in n_]
    if o.get('cinch') and by('Cloth_bottom'):
        q=by('Cloth_bottom')[0]; inn=by('Chest','Skin_Body','Cloth_under'); e=np.vstack([p['G'][p['F']] for p in inn]); nn=np.vstack([p['GN'][p['F']] for p in inn]); w_=np.random.default_rng(5).dirichlet((1,1,1),len(e)*4).reshape(len(e),4,3); SP=np.einsum('nkc,ncd->nkd',w_,e).reshape(-1,3); SN=nrm(np.einsum('nkc,ncd->nkd',w_,nn).reshape(-1,3)); top_=q['G'][:,1].max(); f=np.clip(1-(top_-q['G'][:,1])/o['cinch'],0,1)**.8; dd,i=cKDTree(SP).query(q['G'],k=5); tg=(SP[i]+SN[i]*.0045).mean(1); ok=(dd[:,0]<.07)&((q['GN']*SN[i[:,0]]).sum(1)>.1); mv=np.where(ok[:,None],(tg-q['G'])*[1,0,1],0)*f[:,None]; q['G']=q['G']+mv; q['GN']=nrm(q['GN']+vn(q['G'],q['F'],weld(q['G']))-vn(q['G']-mv,q['F'],weld(q['G']-mv))); print('   waistband drawn in by up to',round(float(np.linalg.norm(mv,axis=1).max())*1000),'mm')
    if o.get('chest') and by('Cloth_bottom'): outside(by('Cloth_bottom')[0],by('Chest','Skin_Body'),.0045,.030)
    for p in by('Cloth_under'): outside(p,by('Cloth_bottom'),.005) if by('Cloth_bottom') and not p.get('hood') else None
    for p in by('Cloth_top'):
        q_=[q for q in by('Cloth_under','Cloth_bottom') if not q.get('hood')]
        if q_: outside(p,q_,.008 if by('Cloth_under') else .005)
    for p in by('Cloth_under'):
        if p.get('hood'): outside(p,by('Cloth_top'),.007,.075)
    A=body+head; X=np.vstack([p['G'] for p in A]); off=np.r_[0,np.cumsum([len(p['G']) for p in A])]; F=np.vstack([p['F']+q for p,q in zip(A,off)]); N=np.vstack([p['GN'] for p in A]); ao=occlusion(X,N,X,F,n=40,R1=.06,res=1000)
    for p,a,b in zip(A,off,off[1:]): p['ao']=np.clip(ao[a:b],.12,1)**(.8 if not p.get('rib') else 1.1)
    if o.get('chest') and by('Chest'):      # two layers of skin lie on each other at the sewing line: that is no shadow
        cq=by('Chest')[0]; t_=cKDTree(cq['G'][cq['bd']])
        for p in by('Chest','Skin_Body'): dd,_=t_.query(p['G']); k=np.clip(1-(dd-.02)/.035,0,1); p['ao']=p['ao']+(np.maximum(p['ao'],.90)-p['ao'])*k
    for p in A:
        if not p.get('rib') and not p.get('gear') and p['name'] not in('Lashes','Brows','Teeth','Tongue','Eye'): p['tb']=tangents(p)
        elif not p.get('rib'): p['flat']=True
    print('  ',n,'parts ready %.0f s'%(time.time()-t0),flush=True); user=o.get('hook'); tone_={}
    def hook(p,d):
        if p['name']=='Skin_Head':
            if o.get('_drawn') is not None: o['_drawn'].apply(d,g.img(p['mt']['pbrMetallicRoughness']['baseColorTexture']['index']),**o.get('drawk',{}))
            if o.get('stubble'):      # clipped hair: a shadow on the scalp made of dots
                st=o['stubble']; X=d['X']; dl,_,z_=fadeline(g,X,st); k=np.clip((dl+.006)/.016,0,1); k=k*k*(3-2*k); rn=np.random.default_rng(7).random(65536); q_=np.floor(X/.00115).astype(np.int64); hsh=rn[(q_[:,0]*73856093^q_[:,1]*19349663^q_[:,2]*83492791)%65536]; k=k*np.clip(st['k']*(.45+1.05*hsh),0,.97); d['c']=d['c']*(1-k[:,None])+np.array(st['col'])*k[:,None]; d['ro']=d['ro']*(1-k)+.72*k
            if caps.get(True) is not None and o.get('outgrow',True) and not o.get('drawnbeard'): outgrow(p,d,caps[True],o.get('growcol') or (tuple(.62*x for x in o['beardcol']) if o.get('beardcol') else np.minimum(np.median(caps[True]['C'],0),.10) if np.ndim(caps[True].get('C'))==2 else (.016,.011,.009)))
            if o.get('jawshade'):      # a clipped beard along the jaw, from the ear to the chin
                st=o['jawshade']; X,N=d['X'],d['N']; e=(g.J['eye_l']+g.J['eye_r'])/2; rn=np.random.default_rng(9).random(65536); q_=np.floor(X/np.array([.0010,.0021,.0010])).astype(np.int64); hsh=rn[(q_[:,0]*73856093^q_[:,1]*19349663^q_[:,2]*83492791)%65536]; zz=np.clip((X[:,2]-(e[2]-.105))/.085,0,1); up_=e[1]-.030-.052*zz**.8; k=np.clip((up_+.006*hsh-X[:,1])/.007,0,1)*np.clip((X[:,2]-(e[2]-.112))/.008,0,1)*np.clip((N[:,1]+.93)/.25,0,1)*np.clip((X[:,1]-(g.J['jaw'][1]-.085))/.012,0,1)*(1-np.clip((.030-np.abs(X[:,0]))/.008,0,1)*np.clip((X[:,1]-(e[1]-.110))/.008,0,1)); k=k*np.clip(st['k']*(.55+.9*hsh),0,.96); d['c']=d['c']*(1-k[:,None])+np.array(st['col'])*k[:,None]; d['ro']=d['ro']*(1-k)+.72*k
            sl_=[q for q in A if q['name']=='Slick']
            if sl_:
                s_=sl_[0]; X=d['X']; c0,ra_,ry_=s_['cen'],s_['raz'],s_['rim'][:,1]; az=np.arctan2(X[:,0],X[:,2]-c0[2]); dl=np.interp(az%(2*np.pi),ra_,ry_)-X[:,1]; rn=np.random.default_rng(11).random(8192); u=az*.090/.00095+.8*np.sin(X[:,1]*260+az*9); i0=np.floor(u).astype(int); f=u-i0-.5; rv=rn[i0%8192]; ln=.0035+.0125*rv**2.; k=np.clip((ln-dl)/(ln*.55+.0008),0,1)*(1-.45*(2*np.abs(f))**2); soft=np.clip(1-dl/.016,0,1)**1.6*.42; k=np.where(dl<0,1.,np.maximum(k,soft))*(X[:,1]>s_['rim'][:,1].min()-.02)*(dl<.03); hc_=np.median(s_['C'],0)*.75; d['c']=d['c']*(1-.94*k[:,None])+hc_*.94*k[:,None]; d['ro']=d['ro']*(1-k)+.7*k; d['cls']=np.where(k>.6,.09,d['cls'])
            if o.get('_drawn') is not None and not o.get('strandbrow'): return_=1
            else:
             dd,_=o['_brow'].query(d['X'],distance_upper_bound=.004,workers=2); k=np.clip(1-(dd-.0004)/.0011,0,1); k=np.where(np.isfinite(dd),k,0)*.78; d['c']=d['c']*(1-k[:,None])+np.array(br['C'][0])*1.3*k[:,None]; d['ro']=d['ro']*(1-k)+.7*k; d['cls']=d['cls']*(1-k)
        if p['name']=='Slick':
            X,N=d['X'],d['N']; rt=p['root']; to=rt-X; L_=np.linalg.norm(to,axis=1); t_=nrm(to-N*(to*N).sum(1,keepdims=True)); b_=np.cross(N,t_); dr=nrm(X-rt); ang=np.arctan2(dr[:,0],dr[:,2])+.0; az_=np.arctan2(X[:,0],X[:,2]-rt[2]); rn=np.random.default_rng(3).random(4096); R_=p['rows']
            if R_:      # plaited rows with the scalp between them
                u=az_*R_/(2*np.pi)*1.; f=u-np.floor(u)-.5; k=np.cos(f*np.pi)**.6; w_=np.sin(L_*520+np.floor(u)*2.); n=nrm(N+b_*(np.sin(f*np.pi)*.85)[:,None]+t_*(w_*.35*k)[:,None]); d['c']=d['c']*(.30+.95*k*(.75+.25*w_))[:,None]; d['ao']=d['ao']*np.clip(.25+.8*k,0,1); q=np.clip((np.abs(f)-.425)/.045,0,1)*.62; d['c']=d['c']*(1-q[:,None])+np.array(o.get('scalp',(.115,.048,.024)))*q[:,None]
            else:      # fine combed hair: two sizes of strand, none of them a stripe
                q=az_*430/(2*np.pi)+1.1*np.sin(L_*23+az_*5)+.5*np.sin(L_*61+az_*17); i0=np.floor(q).astype(int); f=q-i0-.5; v=rn[i0%4096]; q2=az_*88/(2*np.pi)+.9*np.sin(L_*17+az_*4); i2=np.floor(q2).astype(int); g2_=q2-i2; v2=rn[(i2*7+11)%4096]*(1-g2_)+rn[(i2*7+18)%4096]*g2_; n=nrm(N+b_*(f*.62+(v2-.5)*.5)[:,None]); d['c']=d['c']*(.62+.42*v+.42*v2)[:,None]*(1-.18*np.abs(f)*2)[:,None]; d['ao']=d['ao']*np.clip(.68+.2*v+.2*v2,0,1)
            d['n']=nrm(np.einsum('nij,nj->ni',d['G3i'],n)); d['ro']=np.full(len(X),.66)
        if p['name'].startswith('Solid'):
            d['c']=np.minimum(d['c']*2.1+.0012,.5)
            if o.get('tex',('coil','coil'))[p['name'].endswith('Bear')]=='strand': strandy(p,d,o.get('comb',1.),o.get('strand',.0012),hl=o.get('beardhl') if p['name'].endswith('Bear') else None)
            else: curly(p,d,o.get('curl',1.),o.get('coil',.0032))
            if o.get('grey') is not None and p['name'].endswith('Bear'): gc,lo_,hi_,mx_=o['grey']; X_=d['X']; k=np.clip((lo_-(X_[:,1]-g.J['jaw'][1]))/(lo_-hi_),0,1); k=np.clip(k*(.55+.9*np.random.default_rng(1).random(len(X_)))+.25*np.sin(X_[:,0]*310+X_[:,1]*120)*k,0,1)*mx_; m_=d['c'].mean(1,keepdims=True); m_=np.clip(m_/max(1e-6,float(np.median(m_))),.35,2.2); d['c']=d['c']*(1-k[:,None])+np.array(gc)*m_*k[:,None]
        if p['name'] in(o.get('want') or {}): m_=np.median(d['c'],0); d['c']=d['c']*(np.array(o['want'][p['name']])/np.maximum(1e-4,m_))
        if p['name'].startswith('Cloth') and o.get('deep',True): d['c']=d['c']*np.clip(.45+.60*d['ao']**1.3,0,1.05)[:,None]
        if p['name']=='Eye':
            k=[sphere(p['V'][p['V'][:,0]<0]),sphere(p['V'][p['V'][:,0]>0])]; c0=np.where((d['X'][:,0]<0)[:,None],k[0],k[1]); f=nrm(d['X']-c0)@Rg_; an=np.degrees(np.arccos(np.clip(f[:,2],-1,1))); az=np.arctan2(f[:,1],f[:,0]); I_=o.get('iris',34.); pu=o.get('pupil',12.); S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); t=np.clip((an-pu)/(I_-pu),0,1); st=.5+.5*np.sin(az*37+np.sin(az*11)*2.)*np.cos(az*23+1.); ir=np.array(o.get('eye',(.115,.044,.016)))*(.55+.75*(1-np.abs(t-.45)*1.3).clip(0)+.35*st*t)[:,None]*(1-.85*S(.80,1.,t))[:,None]
            wh=np.array([.66,.625,.60])*(1-.42*S(40,78,an))[:,None]; wh=wh*np.stack([np.ones(len(an)),1-.10*S(45,75,an),1-.12*S(45,75,an)],1); m=S(I_-1.2,I_+1.2,an)[:,None]; c=ir*(1-m)+wh*m; q=S(pu-1.,pu+1.,an)[:,None]; d['c']=np.array([.004,.003,.003])*(1-q)+c*q; gl=f@nrm(np.array([-.20,.26,.95])); gk=S(.9905,.9945,gl)*o.get('spark',.9); d['c']=d['c']*(1-gk[:,None])+np.array([.95,.95,.95])*gk[:,None]; d['n']=nrm(np.einsum('nij,nj->ni',d['G3i'],d['N'])); d['ao']=np.clip(d['ao'],.3,1)*(1-.62*S(-.0015,.0055,d['X'][:,1]-c0[:,1])); d['ro']=np.full(len(d['ro']),.14)
        if p['name']=='Skin_Body' and o.get('chest'): q_=np.where((d['X'][:,1]>g.J['spine_01'][1]-.05)&(np.abs(d['X'][:,0])<.34))[0][::5]; tone_.update(t=cKDTree(d['X'][q_]),C=d['c'][q_],R=d['ro'][q_],A=d['ao'][q_],n=d['n'][q_],c=np.median(d['c'][q_],0))
        if p['name']=='Chest':
            bare(p,d,g,tone_['c']); dd,i=tone_['t'].query(d['X'],k=6,workers=2); f=np.clip(1-(dd[:,0]-.002)/.034,0,1)**1.3; w=1/(dd+.002); w/=w.sum(1,keepdims=True); K=lambda a:(a[i]*w[...,None]).sum(1); d['c']=d['c']*(1-f[:,None])+K(tone_['C'])*f[:,None]; d['ro']=d['ro']*(1-f)+(tone_['R'][i]*w).sum(1)*f; d['ao']=d['ao']*(1-f)+(tone_['A'][i]*w).sum(1)*f; d['n']=nrm(d['n']*(1-f[:,None])+nrm(K(tone_['n']))*f[:,None])
        g_=o.get('gain',{}).get('Skin_Body' if p['name']=='Chest' else p['name']); 
        if g_ is not None: d['c']=d['c']*np.array(g_)
        if p['name']=='Shoes' and o.get('shoe'):
            up_,so_=[np.array(x) if x is not None else None for x in o['shoe']]; y=d['X'][:,1]; l=d['c']@np.array([.3,.6,.1]); sole=y<d['X'][:,1].min()+.026; light=(l>.20) if o.get('shoek')=='hightop' else np.zeros(len(l),bool); m=~sole&~light; md=max(1e-4,float(np.median(l[m]))) if m.any() else 1.; d['c']=np.where(m[:,None],up_*np.clip(l/md,.45,1.7)[:,None],d['c']); s_=sole|light
            if so_ is not None: ms=max(1e-4,float(np.median(l[s_]))) if s_.any() else 1.; d['c']=np.where(s_[:,None],so_*np.clip(l/ms,.4,1.4)[:,None],d['c'])
            d['ro']=np.clip(d['ro'],.38,1)
        if user: user(p,d)
        if o.get('hook3'): o['hook3'](p,d,g)
        if p['name'].startswith(('Hat','Brim','Band')) and o.get('inked',True):      # planes of light and a few folds, as hats are drawn
            N_=d['N']; X=d['X']; S3=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); k=N_@nrm(np.array([-.50,.58,.64])); q_=np.arctan2(X[:,0],X[:,2]-g.J['head'][2]); wv=.05*np.sin(q_*7+X[:,1]*70)+.04*np.sin(q_*13-X[:,1]*120); k=k+wv; b_=.55+.45*S3(.02,.12,k)+.55*S3(.60,.68,k); cr=np.abs(np.sin(q_*3.5+X[:,1]*38+1.3*np.sin(q_*2.))); ln=(1-S3(.015,.05,cr))*S3(.25,.55,np.abs(np.sin(q_*1.7+X[:,1]*25)))*(0. if p.get('cap') else 1.)
            if p.get('cap') and p['name']=='Brim0': rw=np.abs(((d['u'][:,1]/.3*7.5)%1)-.5); ln=(1-S3(.03,.09,rw))*.75*S3(.05,.12,d['u'][:,1]/.3)      # the peak is stitched in rows
            d['c']=np.maximum(d['c'],o.get('blackest',.016))*(b_*(1-.45*ln))[:,None]; d['ro']=np.full(len(X),.86)
        l_=(d['c']@np.array([.25,.65,.10]))[:,None]; d['c']=np.clip(l_+(d['c']-l_)*(o.get('skinsat',1.0) if p['name'] in SK or p['name']=='Chest' else o.get('sat',1.13)),0,1)
    tex=[]
    for S,q in((body,'body'),(head,'head')): layout(S,T,pad=4); tex.append(paint(g,S,T,hook)); print('  ',q,'painted %.0f s'%(time.time()-t0),flush=True)
    def join(S):
        X=np.vstack([p['G'][p['vm']] for p in S]); N=np.vstack([p['GN'][p['vm']] for p in S]); U=np.vstack([p['U'] for p in S]); W=np.vstack([p['S'][p['vm']] for p in S]); off=np.r_[0,np.cumsum([len(p['vm']) for p in S])]; return X,N,U,W,np.vstack([p['I']+q for p,q in zip(S,off)]),off
    X,N,U,W,F,off=join(body); hem=np.zeros(len(X)); L_=[SI[a+s] for a in('Leg0','Leg1','Shin') for s in'RL']; AR=[SI[a+s] for a in('Arm0','Arm1','Fore0','Fore1','Hand') for s in'RL']
    for p,a,b in zip(body,off,off[1:]):
        y=X[a:b]; w=W[a:b]
        if p['name']=='Cloth_bottom': cw=np.clip(1-np.abs(y[:,0])/.075,0,1)*np.clip((y[:,1]-.70)/.10,0,1)*np.clip((1.12-y[:,1])/.06,0,1); mv=w[:,L_].sum(1)*cw*.8; w[:,L_]*=(1-cw*.8)[:,None]; w[:,SI['Pelvis']]+=mv
        if p['name']=='Cloth_top':
            lo=y[:,1].min(); h=np.clip((lo+.20-y[:,1])/.20,0,1)**1.4*np.clip(1-w[:,AR].sum(1)*2,0,1); hem[a:b]=h*o.get('hem',.8); mv=w[:,L_].sum(1)*.55; w[:,L_]*=.45; w[:,SI['Pelvis']]+=mv
    BA=geo(X,N,U,F,W,{'hem75':(np.round(hem*255).astype(np.uint8),1,1)}); print('   body corners',len(X),'triangles',len(F))
    X,N,U,W,F,off=join(head); hb=np.zeros(len(X))
    if o.get('longbeard') or o.get('drawnbeard'):
        for p,a,b in zip(head,off,off[1:]):
            if p['name'] in('SolidBear','Beard_Strands','BeardLock'): y=X[a:b,1]; top_=r['togame'](np.array([[0,g.J['jaw'][1]-.05,.1]]),HS)[0,1]; hb[a:b]=np.clip((top_-y)/max(.05,top_-X[:,1].min()),0,1)**1.35
    ch=[]; bl={k:v for k,v in LR(dict(eyeBlink=1.)).items()}
    for w in({**mood,**bl,**{k:max(0,v-.2) for k,v in mood.items() if k.startswith('eyeSquint')}},FACE['yell'],FACE['hurt'],FACE['dead'],FACE['smirk']): d={k:w.get(k,0)-mood.get(k,0) for k in set(w)|set(mood)}; ch.append(np.vstack([np.einsum('nij,nj->ni',p['G3'],mix(p,d))[p['vm']] for p in head]))
    D=np.stack(ch,1); fl=np.zeros(len(X)); E=[]
    for p,a,b in zip(head,off,off[1:]):
        if p['name']=='Eye':
            s=X[a:b,0]>0; E=[sphere(X[a:b][~s]),sphere(X[a:b][s])]; fl[a:b]=np.where(s,-1,1); D[a:b]=0
    ms=np.abs(D).max(); q=np.round(D/ms*127).astype(np.int8); z=lambda *a:np.stack(a,1).astype(np.int8); fa=z(q[:,0,0],q[:,0,1],q[:,0,2],q[:,1,0]); fb=z(q[:,1,1],q[:,1,2],q[:,2,0],q[:,2,1]); fc=z(q[:,2,2],q[:,3,0],q[:,3,1],q[:,3,2]); fd=z(q[:,4,0],q[:,4,1],q[:,4,2],(fl*127).round())
    HA=geo(X,N,U,F,W,{'hem75':(np.round(hb*255).astype(np.uint8),1,1),'fa':(fa,4,1),'fb':(fb,4,1),'fc':(fc,4,1),'fd':(fd,4,1)}); HA['ms']=float(ms); print('   head corners',len(X),'triangles',len(F),'largest face move',round(float(ms),4),'eyes',[np.round(e,3).tolist() for e in E])
    J=r['J']; par=dict(Thorax='Lumbar',Chest='Thorax',Neck='Chest',Head='Neck'); par.update({'Clavicle'+s:'Chest' for s in'RL'}); par.update({'Shoulder'+s:'Clavicle'+s for s in'RL'}); par.update({'Thigh'+s:'Pelvis' for s in'RL'}); R5=lambda v,k=5:[round(float(x),k) for x in np.ravel(v)]
    bind=r['bind']; kn=float(np.linalg.norm(bind['MiddleR'][0]-bind['HandR'][0])); sole=float(BA['a']['position'][0][:,1].min()*BA['ps']); hd=dict(v=1,fist=header(FISTREF)['fist'],knuckle=round(kn*(1+.0165/.15),4),id=n,bones={a:R5(J[a]-J[b]) for a,b in par.items()},bind={a:[R5(p),R5(R,6)] for a,(p,R) in bind.items()},scale=o.get('scale',1.),sole=round(sole,4),ankle=round(float(J['AnkleL'][1]),4),eyes=[R5(c) for c in E],extra=[],balls=[])
    if o.get('longbeard') or o.get('chinlocks') or o.get('drawnbeard'): hd['beard']=1
    if o.get('locks'):
        import locks100 as lk
        pj,RJ=bind['Head']; q=[p for p in head if p['name']=='Skin_Head'][0]; T_=[p for p in body if p['name'].startswith(('Cloth_top','Cloth_under','Skin','Chest','Plug'))]; BX=np.vstack([p['G'] for p in T_]); of=np.r_[0,np.cumsum([len(p['G']) for p in T_])]; BF=np.vstack([p['F']+x for p,x in zip(T_,of)]); BW=np.vstack([p['S'] for p in T_]); gy=lambda v:float(r['togame'](np.array([v],float),HS)[0,1]); ch_=q['V'][(np.abs(q['V'][:,0])<.02)&(q['V'][:,2]>g.J['jaw'][2]+.04)][:,1].min(); c_=lk.Head(q['G'],q['GN'],BX,BF,BW,pj,gy(g.J['eye_l']),gy([0,ch_,g.J['jaw'][2]])); hd['hair']=lk.make(o['locks'],c_); BL=[]
        for b_ in c_.balls:
            m_=np.linalg.norm(BX-b_[:3],axis=1)<b_[3]+.02; al=[SI[n_] for n_ in('Neck','Chest','Thorax','ClavicleR','ClavicleL','Arm0R','Arm0L','Arm1R','Arm1L')]; w_=BW[m_][:,al].sum(0); n_=SLOTS[al[int(w_.argmax())]]; k_=n_[:-2]+n_[-1] if n_[:4] in('Arm0','Arm1') else n_
            if n_ in('Neck','ClavicleR','ClavicleL','Arm0R','Arm0L'): p_,R_b=bind[k_]; BL.append([al[int(w_.argmax())],*R5(np.asarray(R_b).T@(b_[:3]-p_),4),round(float(b_[3]),4)])
        hd['balls']=BL; print('   ropes',hd['hair']['n'],'balls',len(BL))
    tabs,b=buf([BA,HA]); hd['sets']=tabs; js=json.dumps(hd,separators=(',',':')).encode(); js+=b' '*((-(len(js)+4))%4); data=len(js).to_bytes(4,'little')+js+b
    for f in glob.glob(cr.OUT+f'look-{n}-*'): os.remove(f)
    f=f'look-{n}-{hashlib.sha256(data).hexdigest()[:10]}.bin'; open(cr.OUT+f,'wb').write(data); hi=textures(tex[0],n+'-bh',2048,(64,66,66))+textures(tex[1],n+'-hh',2048,(66,62,64)); lo=textures(tex[0],n+'-bl',1024,(56,60,58))+textures(tex[1],n+'-hl',1024,(58,60,58)); L=json.load(open(cr.OUT+'list.json')) if os.path.exists(cr.OUT+'list.json') else {}; L[n]=dict(bin=f,hi=[x[0] for x in hi],lo=[x[0] for x in lo]); json.dump(L,open(cr.OUT+'list.json','w'))
    print('  ',n,'file',len(data)//1024,'KB big',sum(x[1] for x in hi)//1024,'KB small',sum(x[1] for x in lo)//1024,'KB sole',round(sole,3),'%.0f s'%(time.time()-t0),flush=True)
if __name__=='__main__':
    from cast100 import CAST
    import drawn100 as dr
    for n in sys.argv[1:]:
        print('==',n,flush=True); o=CAST[n]['opt']
        if o.get('draw',True) and n in dr.W.PO: o['_drawn']=dr.Drawn(n,'female' if CAST[n]['make']['sex']=='female' else 'male',o.get('drawo'))
        build(n,o)
