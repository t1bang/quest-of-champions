# make77.py kir body|head|bake|hair|pack ... : one of the new four, start to finish
import sys; sys.path[:0]=['/home/claude/n3/m4']
from brun77 import *
from hfin77 import *
from hair77 import *
import conf77,shutil,subprocess,place77,hb77,fin_head
rgb8=lambda *c:lin(np.array(c,float)/255.)
def lm_(h): return np.load(O+h+'w_lm.npy'),json.load(open(f'{O}{h}w.json'))['S']
def cmof(h): lm,S=lm_(h); return conf77.C[KEYOF[h]].get('facecm') and (lm[152,1]-lm[[33,263],1].mean())/U/conf77.C[KEYOF[h]]['facecm'] or (lm[152,1]-lm[[33,263],1].mean())/U/11.4      # eyes to chin is 11.4 cm on most faces
KEYOF={v:k for k,v in HEAD.items()}
def sculptall(k): subprocess.run([sys.executable,'joints77.py',k],check=True,cwd='/home/claude/n3/m4'); subprocess.run([sys.executable,'sc77.py','ts',k],check=True,cwd='/home/claude/n3/m4'); subprocess.run([sys.executable,'pit77.py',k],check=True,cwd='/home/claude/n3/m4'); subprocess.run([sys.executable,'leg77.py',k],check=True,cwd='/home/claude/n3/m4')
def place(k):
    """where the head sits on the body: size from the picture match, then the neck decides"""
    c=conf77.C[k]; f=O+'place.json'; P=json.load(open(f)); P[k]=place77.run(k)[0] if 'place' not in c else c['place']; json.dump(P,open(f,'w')); print(k,'head at',P[k])
def hoodie(B,k):
    import hood91
    n=conf77.C[k]['evenedge']; pl=B.headbox(); q=np.load(O+HEAD[k]+('_h0.npz' if os.path.exists(O+HEAD[k]+'_h0.npz') else '_h1.npz')); sk=[L for L in B.L if L['name']=='skin'][0]; H=q['X']*pl['s']+np.array(pl['t']); h_=(H-B.ring['c'])@B.ring['ax']; Hf=q['F'][(h_[q['F']]>-.002).all(1)]; u_=np.unique(Hf); m_=np.zeros(len(H),int); m_[u_]=np.arange(len(u_)); H,Hf=H[u_],m_[Hf]
    X0_=[L['X'].copy() for L in B.L if L['name']==n][0]
    for L in B.L:
        if L['name']==n and conf77.C[k].get('shorter'): y0,up=conf77.C[k]['shorter']; X=L['X']; lo=X[:,1].min(); t_=np.clip((y0-X[:,1])/(y0-lo),0,1); L['X']=X+np.array([0,1.,0])*(up*t_*(np.abs(X[:,0])<.17))[:,None]; print('   jersey shorter by',up)
        if L['name']==n: q_=[(sk['X'],sk['F']),(H,Hf)]; hood91.smooth(L); hood91.lift(L,q_); hood91.smooth(L,K=dict(neck=10,sleeve=2,hem=7)); hood91.lift(L,q_)
    from scipy.spatial import cKDTree
    X1_=[L['X'] for L in B.L if L['name']==n][0]; d_,j_=cKDTree(X0_).query(B.full[0]); w_=np.clip((.014-d_)/.006,0,1)[:,None]; B.full=(B.full[0]+(X1_-X0_)[j_]*w_,)+tuple(B.full[1:])      # what hair and chains lie on moves along
def body(k):
    c=conf77.C[k]; B=Body(k).build(c.get('ring',.40),c.get('tilt',0.)); hoodie(B,k) if c.get('evenedge') else None; import shoe77; shoe77.fit(B,k); import elbow77; elbow77.fit(B,c.get('elbow')); pl=B.headbox(); h=HEAD[k]; d=weldhead(k,h,B.ring,pl['s'],pl['t'],c.get('hb',.05)); return B,pl,h,d
def preview(k,B,pl,out):
    import face
    d=np.load(O+HEAD[k]+'_h1.npz'); XH=d['X']*pl['s']+pl['t']; L=B.L; X=np.vstack([p['X'] for p in L]+[XH]); off=np.r_[0,np.cumsum([len(p['X']) for p in L])]; F=np.vstack([p['F']+a for p,a in zip(L,off)]+[d['F']+off[-1]]); C={'top':(80,200,120),'pants':(200,170,60),'shoes':(230,230,230),'skin':(130,160,220),'vest':(90,150,200)}; col=np.vstack([np.tile(np.array(C[p['name']],float),(len(p['X']),1)) for p in L]+[np.tile([150.,175,225],(len(XH),1))]); c=B.ring['c']; a=[face.close(X,F,y,p,(0,.57,1.22),620,col=col) for y,p in((0,0),(-45,0),(-90,0),(180,0))]; b=[face.close(X,F,y,p,(0,c[1]-.05,.42),620,col=col) for y,p in((0,0),(-45,0),(-90,0),(160,5))]; cv2.imwrite(out,np.vstack([np.hstack(a),np.hstack(b)]))

def lipline(h,cm):
    d=np.load(O+h+'_h1.npz'); P=d['X'][d['mouth']]; g=np.linspace(P[:,0].min(),P[:,0].max(),41); o=np.argsort(P[:,0]); return g,np.interp(g,P[o,0],P[o,2]),float(P[:,1].mean()),cm

def headbake(k,B,pl,d,T=2048):
    """face, hair on the skull and gear of one head, painted. keeps what the neck looks like at the ring"""
    c=conf77.C[k]; h=HEAD[k]; cm=cmof(h); fin_head.CH=head75.CH; head75.turncam(head75.CH[h]['yaw']); X,F=d['X'],d['F']; extra=[]; os.path.exists(O+h+'g.json') and extra.append(None); gv=GV(h,'g') if extra else None; pieces_=[]
    if c.get('cap'):
        q,(CV,CF)=skullhair(h,gv,c['cap'],X,F,target=c.get('captris',6500),look=c.get('caplook',{})); pieces_.append(q); keep=covered(X,F,gv,hairmask(gv,c['cap'])); X=under(X,F,CV,CF,keep=keep); far_=(keep[F]>.93).all(1)&(not c.get('caplook',{}).get('round')); F=F[~far_]; d['F']=F; d['X']=X; print('   hidden skull faces gone',int(far_.sum())); np.savez(O+h+'_h1.npz',**d); print('   skull tucked under the hair',int((keep>.5).sum()))
    fin_head.HT[h]=c.get('headtris',10500)
    parts,Vw,s,inf,t0=make_head(h); snap(parts[0],B.ring,pl['s'],np.array(pl['t'])); Vw.alb={v:lin(cv2.imread(f'{RF}{h}wA_{v}.png',-1)[...,2::-1]/255.).astype(np.float32) for v in VIEW}; parts=__import__('mouth77').mouthset(parts,inf,d['mouth'],cm); parts+=pieces_
    if c.get('lashes') is not None: parts.append(lashes(h,inf,cm,**c['lashes']))
    parts+=[tears(inf,cm)]; cropeyes(parts,inf); import seat77
    if c.get('gear'): parts+=c['gear'](h,inf,cm,gv,B,pl)
    seat77.lidout(parts)
    sk_=[p for p in parts if p['name']=='skin'][0]; cap_=[p for p in parts if p['name']=='haircap']; bd_=[p for p in parts if p['name']=='beard']
    if cap_: seat77.seat(cap_[0],X,F,gv,hairmask(gv,c['cap']),views=('front',))
    if bd_: seat77.seat(bd_[0],X,F,gv,{v:gv.cl[v]==5 for v in VIEW},rows=(690,c.get('lipsrow',752))); seat77.neckin(sk_,bd_[0],B.ring,pl,room=.045,most=.065,low=float(inf['X'][d['mouth']][:,1].mean())-.065)
    cfg=dict(lids=np.vstack([inf['X'][l] for l in inf['LP']]),lipline=lipline(h,cm)); cfg.update(c.get('headcfg',{})); cfg.update(face=seat77.scalp(gv,hairmask(gv,c['cap']),float(cfg['lids'][:,1].mean())+.085,cfg.get('face'))) if cap_ else None; cfg.update(face=seat77.neckclean(B.ring,pl,H=c.get('throat',.034),then=cfg.get('face'),chin=c.get('chinhair',False))); cfg.update(face=seat77.lipclean(inf['X'][d['mouth']],cm,cfg.get('face'))); print('  ',[(p['name'],len(p['F'])) for p in parts],'total',sum(len(p['F']) for p in parts)); parts,tex=bakehead(h,parts,Vw,cfg,T); headtables(k,h,B.ring,pl['s'],np.array(pl['t']),parts,tex)
    pickle.dump(dict(parts=[{a:b for a,b in p.items() if a not in('hi','tex','gv','look','fn','edge','lidw','hair')} for p in parts],tex={a:b.astype(np.float16) if b.dtype!=bool else b for a,b in tex.items()},s=s,front=inf['front'],jaw=inf['jaw']),open(O+h+'_fin.pkl','wb')); return parts,tex,Vw,inf
TRI=dict(top=3200,pants=5400,shoes=4200,skin=7000,vest=5600); ALLOW=dict(top=[1],pants=[3,7,4],shoes=[6],skin=[0],vest=[2]); DENS=dict(top=1.05,pants=.92,shoes=1.10,skin=1.05,vest=1.10)
def armgain(k,h,Vw):
    """the forearms in the body pictures take the tone of the cheeks in the head pictures"""
    S=1056; lm=np.load(O+h+'w_lm.npy'); y0,y1=lm[[33,263],1].mean()+18,lm[[13,14],1].mean()-6; f=[]; 
    for v in('front','left','right'):
        a=lin(cv2.imread(f'{RF}{h}wA_{v}.png',-1)[...,2::-1]/255.); I=cv2.imread(f'{RF}{h}wI_{v}.png',-1); m=(I[...,2]>200)&(I[...,1]<60)&(I[...,0]<60)&(I[...,3]>128); m[:int(y0)]=False; m[int(y1):]=False; m=cv2.erode(m.astype(np.uint8),np.ones((9,9),np.uint8))>0; f.append(a[m])
    f=np.median(np.vstack(f),0); b=[]
    for v in VIEW: r=np.arange(Vw.S)[:,None]; y=(Vw.by[v]-r)/U; m=(Vw.cl[v]==0)&(y>.60)&(y<.74); m=cv2.erode(m.astype(np.uint8),np.ones((9,9),np.uint8))>0; b.append(Vw.alb[v][m][:,:3])
    if sum(len(q) for q in b)<400:      # long sleeves: his hands
        b=[]
        for v in VIEW: r=np.arange(Vw.S)[:,None]; y=(Vw.by[v]-r)/U; m=(Vw.cl[v]==0)&(y>.40)&(y<.55); m=cv2.erode(m.astype(np.uint8),np.ones((7,7),np.uint8))>0; b.append(Vw.alb[v][m][:,:3])
    b=np.median(np.vstack(b),0); g=np.clip(f/np.maximum(.004,b),.65,1.5); print('   cheeks',f.round(3),'arms',b.round(3),'gain',g.round(2)); return g
def bodybake(k,B,pl,T=2048,quick=False):
    """clothes, skin, hands and what is worn on the body, painted from the pictures"""
    c=conf77.C[k]; r=B.r; Vw=B.Vw; h=HEAD[k]; ring=B.ring; owncolour(B,c); ratio=np.median(ring['col']/np.maximum(.004,ring['own']),0); gain=np.clip(ratio,.6,1.6)*np.array(c.get('skinfix',(1.,1.,1.))); gain=armgain(k,h,Vw)*np.array(c.get('skinfix',(1.,1.,1.))) if k in NEW else gain; print('   skin of the body to the head',np.round(gain,2)); parts=[]
    if k in NEW:      # the seat stays with the hips, and a calm piece of cloth lies between the legs
        import crotch88; X_,F_,W_=B.full[:3]; _,yc_=crotch88.seat(X_,W_); R_,K_,WW_=crotch88.gusset(X_,F_,W_,r['A'])
        for L in B.L:
            if L['name'] in('pants','top','skin','vest'): L['W']=crotch88.seatw(L['X'],L['W'],yc_)
            if L['name']=='pants': n_=len(L['X']); L.update(X=np.vstack([L['X'],R_]),F=np.vstack([L['F'],K_+n_]),W=np.vstack([L['W'],WW_]))
    for L in B.L:
        n=L['name']; a=c.get('allow',{}).get(n,ALLOW[n]); p=part(L,c.get('tris',{}).get(n,TRI[n]),a,c.get('dens',{}).get(n,DENS[n]),r); parts.append(snap(p,ring) if n=='skin' else p)
    if c.get('nosleeve'):      # a shirt without sleeves stays with the ribs when the arm swings
        for p in parts:
            if p['name']!='top': continue
            Y=r['A']['ShoulderL'][1]; k_=np.clip((Y-.030-p['X'][:,1])/.035,0,1); k_=k_*k_*(3-2*k_); W=p['W'].copy(); a_=W[:,ARM].sum(1); oth=W.copy(); oth[:,ARM]=0; so=oth.sum(1); base=np.zeros(len(SLOTS)); base[SI['Chest']]=.6; base[SI['Thorax']]=.4; oth=np.where(so[:,None]>.05,oth/np.maximum(1e-6,so)[:,None],base); W=W*(1-k_*(a_>0))[:,None]+oth*(k_*(a_>0))[:,None]; p['W']=four4(W); hi=list(p['hi']); p['hi']=tuple(hi)
    tone=skintone(k,Vw)*gain; hands={s:(x1,g1,w1,x3,g3,w3) for s,x1,g1,w1,x3,g3,w3 in fin_body.hands(k,r)}; worn=c['worn'](k,B,hands,tone) if c.get('worn') else dict(parts=[],bare={}); 
    for s,(x1,g1,w1,x3,g3,w3) in hands.items():
        keep=worn['bare'].get(s)
        if keep is not None: f0=keep(x1,w1); f=g1[(f0[g1]>-.012).any(1)]; x1,g1,u=drop2(x1,f); w1=w1[u]
        n3=vnorm(x3,g3); n1=nrm(nearcarry(x3,n3,n3,x1,vnorm(x1,g1),.01)); parts.append(dict(name='hand'+s,X=x1,F=g1,N=n1,D=np.zeros((len(x1),1,3)),dens=1.05,W=four4(w1),kind='hand',hi=(x3,g3,n3,w3),C=[]))
    for p in worn['parts']: p.setdefault('C',[]); parts.append(p)
    print('  ',[(p['name'],len(p['F'])) for p in parts],'total',sum(len(p['F']) for p in parts)); d=np.load(O+h+'_h1.npz'); hx,hf=light(d['X']*pl['s']+pl['t'],d['F'],9000); cfg=dict(tone=tone,skingain=gain); cfg.update(c.get('bodycfg',{})); bare=fin_body.bare(k,Vw) if os.path.exists(f'{RF}{k}B_left.png') else None; full=(B.full[0],B.full[1],B.full[2],vnorm(B.full[0],B.full[1])); parts,tex=bakebody(k,parts,full,Vw,r,B.occ,(hx,hf),ring,cfg,T,bare)
    for p in parts: p['G']=r['togame'](p['X'],p['W']); p['GN']=r['tonormal'](p['N'],p['W'])
    fx,ff=light(B.full[0],B.full[1],9000); fw=four4(carry(B.full[0],B.full[1],B.full[2],fx)); pickle.dump(dict(parts=[{a:b for a,b in p.items() if a not in('hi','tex','fn','C','painter')} for p in parts],tex={a:b.astype(np.float16) if b.dtype!=bool else b for a,b in tex.items()},full=(fx,ff,fw)),open(O+k+'_fin.pkl','wb')); pickle.dump(ring,open(O+k+'_ring.pkl','wb')); return parts,tex
def shot(k,out,S=700):
    """body and head together, in the game's own proportions, with a simple light"""
    from t_bakeh import tclose
    d=pickle.load(open(O+k+'_fin.pkl','rb')); H_=pickle.load(open(O+HEAD[k]+'_fin.pkl','rb')); r=fighter(k); pl=json.load(open(O+'place.json'))[k]; P=d['parts']; X=np.vstack([p['G'] for p in P]); off=np.r_[0,np.cumsum([len(p['X']) for p in P])]; F=np.vstack([p['F']+o for p,o in zip(P,off)]); uv=np.vstack([p['uv'] for p in P]); Q=H_['parts']; XH=np.vstack([p['X'] for p in Q])*pl['s']+pl['t']; W=np.zeros((len(XH),len(SLOTS))); W[:,SI['Head']]=1; oh=np.r_[0,np.cumsum([len(p['X']) for p in Q])]; bs=[p for p in P if p['name']=='skin'][0]; ring=pickle.load(open(O+k+'_ring.pkl','rb'))
    for j,p in enumerate(Q):
        if p['name'] in('skin','mouth'): s=slice(oh[j],oh[j+1]); w0=carry(r['X0'],r['F0'],r['W0'],XH[s]); w1=carry(bs['X'],bs['F'],bs['W'],XH[s]); hh=(XH[s]-ring['c'])@ring['ax']; q=np.clip(1-(hh-.004)/.030,0,1)*(np.linalg.norm(XH[s]-ring['c'],axis=1)<.12); W[s]=four4(w0*(1-q)[:,None]+w1*q[:,None])
    GH=r['togame'](XH,W); FH=np.vstack([p['F']+o for p,o in zip(Q,oh)]); uh=np.vstack([p['uv'] for p in Q]); T=d['tex']['base'].shape[0]; Th=H_['tex']['base'].shape[0]; t={}
    for q in('base','nrm','mat'): a=d['tex'][q].astype(np.float32); b=H_['tex'][q].astype(np.float32); b=b if Th==T else cv2.resize(b,(T,T)); t[q]=np.hstack([a,b])
    # both sheets side by side: the first coordinate is halved
    t={q:cv2.resize(v,(2*T,2*T),interpolation=cv2.INTER_NEAREST) if v.shape[0]!=v.shape[1] else v for q,v in t.items()}; X=np.vstack([X,GH]); F=np.vstack([F,FH+off[-1]]); uv=np.vstack([uv*[.5,1.],uh*[.5,1.]+[.5,0]]); y=GH[:,1].max(); a=[tclose(X,F,uv,t,v,0,(0,.95,2.15),S) for v in(0,-45,-90,180)]; b=[tclose(X,F,uv,t,v,0,(0,y-.36,.80),S) for v in(0,-35,-80,160)]; cv2.imwrite(out,np.vstack([np.hstack(a),np.hstack(b)]))
