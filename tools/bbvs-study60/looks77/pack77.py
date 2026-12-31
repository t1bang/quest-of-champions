# pack77.py : one of the new four -> geometry file and textures, in the same format as the first four
import sys; sys.path[:0]=['/home/claude/n3/m4']
from bod77 import *
import cfg77
import pack75,hashlib,os,json,pickle
from pack75 import buf,geo,textures
from extra75 import balls
pack75.OUT=OUT=os.environ.get('LOOKOUT','/home/claude/w88/')
ID={'kir':'windsay','tib':'ti','gpb':'souljagp','jbb':'jbiii','jor':'jory','saa':'saan','ike':'ikemidas','lou':'loukane','jay':'jay','tny':'tonyt','bos':'tone'}; SC={'bos':1.02,'tny':1.0,'kir':.975,'tib':.96,'gpb':1.025,'jbb':1.0,'jor':.985,'saa':1.0,'ike':1.03,'lou':1.01,'jay':1.0}
def strip(p,ring,s,t,body=None):
    """a narrow hidden band under the neck's edge, so no light gets through"""
    X=p['X']*s+t; h=(X-ring['c'])@ring['ax']; F=p['F']; _,wi=np.unique(np.round(X,6),axis=0,return_inverse=True); wi=wi.ravel(); e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); ew=np.sort(wi[e],1); key=ew[:,0].astype(np.int64)*(wi.max()+1)+ew[:,1]; _,inv,c=np.unique(key,return_inverse=True,return_counts=True); op=e[c[inv.ravel()]==1]; op=op[(np.abs(h[op])<.004).all(1)]
    if not len(op): print('   no neck edge found'); return p,None
    b=np.unique(op); at_={v:i for i,v in enumerate(b)}; n=len(X); q=X[b]-ring['c']; rad=nrm(q-(q@ring['ax'])[:,None]*ring['ax']); Y=X[b]-ring['ax']*.0050-rad*.0014
    if body is not None:      # it lies on the inside of the body's own neck, wherever that goes
        Q=body['X']-ring['c']; hb=Q@ring['ax']; e2=nrm(np.cross(ring['ax'],[1.,0,0])); e1=np.cross(e2,ring['ax']); an=lambda q_:np.arctan2(q_@e1,q_@e2); R_=np.linalg.norm(Q-hb[:,None]*ring['ax'],axis=1); m=(hb<-.0022)&(hb>-.0110)&(R_<.12); ab,rb,ah=an(Q[m]),R_[m],an(q); r_=np.array([np.min(rb[np.argsort(np.abs((ab-a+np.pi)%(2*np.pi)-np.pi))[:5]]) for a in ah]); r0=np.linalg.norm(q-(q@ring['ax'])[:,None]*ring['ax'],axis=1); Y=ring['c']-ring['ax']*.0050+rad*np.minimum(r0-.0014,r_-.0022)[:,None]
    Y=(Y-t)/s; K=[]
    for u,v in op: K+=[[v,u,n+at_[u]],[v,n+at_[u],n+at_[v]]]
    o=dict(p); o['X']=np.vstack([p['X'],Y]); 
    for q_ in('N','uv','D'): o[q_]=np.concatenate([p[q_],p[q_][b]])
    o['F']=np.vstack([F,np.array(K)]); return o,b
def beardfit(P,near=.007,log=True):
    """where the beard touches the chin it moves exactly like the chin, the tip follows the jaw"""
    s=[p for p in P if p['name']=='skin'][0]
    for b in P:
        if b['name']!='beard': continue
        d,i=cKDTree(s['X']).query(b['X'],k=5); w=1/(d+.002); w/=w.sum(1,keepdims=True); Ds=(s['D'][i]*w[...,None,None]).sum(1); u=np.exp(-(d[:,0]/near)**2)[:,None,None]; D=b['D'].astype(float)*(1-u)+Ds*u; D[...,2]*=1-.90*np.clip(1.25*(1-u[...,0]),0,1)      # an open jaw presses the beard against the neck: it stays in front of it
        _,wi=np.unique(np.round(b['X'],5),axis=0,return_inverse=True); wi=wi.ravel(); n=wi.max()+1; c=np.bincount(wi,minlength=n); Q=np.stack([np.bincount(wi,D.reshape(len(D),-1)[:,j],minlength=n) for j in range(D[0].size)],1)/c[:,None]; Q0=Q.copy(); g=np.bincount(wi,u[:,0,0],minlength=n)/c; G=wi[b['F']]; e=np.unique(np.sort(np.vstack([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]),1),axis=0); import scipy.sparse as sp_; A=sp_.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); dg=np.maximum(1,np.asarray(A.sum(1)).ravel())
        for _ in range(8): Q=.5*Q+.5*(A@Q)/dg[:,None]; Q=Q0*g[:,None]+Q*(1-g[:,None])
        m=np.abs(Q[wi].reshape(D.shape)-b['D']).max(); b['D']=Q[wi].reshape(D.shape); log and print('   beard goes with the chin: changed by up to',round(float(m),4))
def mouthlight(tex,P,log=True):
    """the mouth was closed when the shade was worked out, so the teeth were as dark as a closed mouth. an open one lets light in"""
    M=tex['mat'].astype(np.float32).copy(); T=M.shape[0]; n=0
    for p in P:
        lo=dict(tooth0=.66,tooth1=.60,tongue=.42).get(p['name'])
        if lo is None: continue
        m=np.zeros((T,T),np.uint8)
        for t in (p['uv'][p['F']]*T): cv2.fillConvexPoly(m,np.round(t).astype(np.int32),1)
        m=cv2.dilate(m,np.ones((3,3),np.uint8))>0; M[m,0]=np.maximum(M[m,0],lo); n+=int(m.sum())
    tex['mat']=M; log and print('   teeth and tongue lit: texels',n)
SPOTS={'jor':[((.062,1.701,.045),.0135),((.066,1.741,.064),.008)]}      # stray marks on the skin, in the game's own metres
def clean(tex,G,F,uv,spots,log=True):
    """a mark that does not belong on the skin is painted over from the skin around it"""
    from bake75 import texels
    T=tex['base'].shape[0]; yy,xx,t,w=texels(uv,F,T); P=(G[F[t]]*w[...,None]).sum(1); L=tex['base'].astype(np.float32).mean(2)
    for c,r in spots:
        # the nearest place on the skin
        d=np.linalg.norm(P-np.array(c),axis=1); c2=P[d.argmin()]; d=np.linalg.norm(P-c2,axis=1); near=d<r; l=L[yy[near],xx[near]]; ref=np.percentile(l,70); m=np.zeros((T,T),np.uint8); q=l<.70*ref; m[yy[near][q],xx[near][q]]=1; m=cv2.dilate(m,np.ones((9,9),np.uint8))
        for n in('base','mat','nrm'):
            a=tex[n].astype(np.float32); mm=m if a.shape[0]==T else cv2.resize(m,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_NEAREST); ys,xs=np.where(mm>0); y0,y1,x0,x1=max(0,ys.min()-60),ys.max()+61,max(0,xs.min()-60),xs.max()+61; s=a[y0:y1,x0:x1].copy(); e=(mm[y0:y1,x0:x1]>0).astype(np.float32); u=1-e; b=cv2.GaussianBlur(s*u[...,None],(0,0),9)/np.maximum(1e-4,cv2.GaussianBlur(u,(0,0),9))[...,None]; g=np.clip(cv2.GaussianBlur(e,(0,0),2)*1.6,0,1)[...,None]; g=np.maximum(g,e[...,None]); a[y0:y1,x0:x1]=s*(1-g)+b*g; tex[n]=a
        log and print('   mark painted over at',c2.round(3),'texels',int(m.sum()))
def pack(k,hem=None,beard=False,scale=None):
    h=HEAD[k]; d=pickle.load(open(O+k+'_fin.pkl','rb')); H_=pickle.load(open(O+h+'_fin.pkl','rb')); r=fighter(k); pl=json.load(open(O+'place.json'))[k]; id_=ID[k]; ring=pickle.load(open(O+k+'_ring.pkl','rb'))
    for f in os.listdir(OUT):
        if f.startswith(f'look-{id_}-'): os.remove(OUT+f)
    P=d['parts']
    if k in cfg77.NEW:
        import calm88
        for p in P:
            if p['name'] in('top','vest','skin'): W0=p['W']; p['W']=calm88.calm(p['X'],p['F'],p['W'],ARM,log=p['name']); p['G']=r['togame'](p['X'],p['W']) if np.abs(W0-p['W']).max()>1e-6 else p['G']
        for p in P:      # between the legs every corner goes with the cloth around it, so no thread is pulled from one leg to the other
            if p['name']=='pants':
                import crotch88; yc_=crotch88.seat(p['X'],p['W'])[1]
                for s_ in'LR': p['W']=calm88.calm(p['X'],p['F'],p['W'],[SI[a+s_] for a in('Leg0','Leg1','Shin','Ankle','Toe')],step=.22,log='pants '+s_)
                p['W']=calm88.seat(p['X'],p['F'],p['W'],SI,yc=yc_,log='pants')
                p['G']=r['togame'](p['X'],p['W']); p['GN']=r['tonormal'](p['N'],p['W'])
    if k in cfg77.NEW:
        for p in P:
            if p['name']=='skin': W0=p['W']; p['W']=calm88.underneath(p,[q_ for q_ in P if q_['name'] in('top','vest')],log='skin'); p['W']=calm88.ease(p['X'],p['F'],p['W'],ARM,np.abs(p['W']-W0).max(1)>.02,log='skin') if k=='jor' else p['W']; p['G']=r['togame'](p['X'],p['W']); p['GN']=r['tonormal'](p['N'],p['W']) if 'GN' in p else p.get('GN')
    if k=='jor':      # a shirt without sleeves ends at the ribs: threads of it that hang on the arm go, the skin is under them
        for p in P:
            if p['name']!='top': continue
            aw=p['W'][:,ARM].sum(1); y=p['X'][:,1]; Y_=r['A']['ShoulderL'][1]; bad=(aw>.16)&(y<Y_+.004)&(np.abs(p['X'][:,0])>.080); f_=p['F'][~bad[p['F']].any(1)]; u=np.unique(f_); rn=-np.ones(len(bad),int); rn[u]=np.arange(len(u)); n_=len(bad); print('   threads of the shirt on the arm: triangles',len(p['F'])-len(f_))
            for q_ in list(p): p[q_]=p[q_][u] if isinstance(p[q_],np.ndarray) and q_!='F' and len(p[q_])==n_ else p[q_]
            p['F']=rn[f_]
    if k=='jor':
        for p in P:
            if p['name']=='skin': calm88.fill(p,lambda m:abs(m[0])>.075 and .72<m[1]<.86,log='armpits')
    if k in('saa','ike','jay','lou'):      # skin that lies under the shirt is never seen, but would show through where cloth and skin move apart
        for p in P:
            if p['name']!='skin': continue
            aw=p['W'][:,ARM].sum(1); y=p['X'][:,1]; bad=(aw<.45)&(y<r['A']['ShoulderL'][1]-.045)&(y>.55)&(np.abs(p['X'][:,0])>.06); f_=p['F'][~bad[p['F']].any(1)]; u=np.unique(f_); rn=-np.ones(len(bad),int); rn[u]=np.arange(len(u)); n_=len(bad); print('   skin under the shirt left out: triangles',len(p['F'])-len(f_))
            for q_ in list(p): p[q_]=p[q_][u] if isinstance(p[q_],np.ndarray) and q_!='F' and len(p[q_])==n_ else p[q_]
            p['F']=rn[f_]
    if k in cfg77.NEW:
        a_,b_=[[p for p in P if p['name']==n_] for n_ in('pants','shoes')]
        if a_ and b_: calm88.over(a_[0],b_[0],np.load(f'/home/claude/n3/m4/guard_{k}.npy'),log='heels')
    if k in os.environ.get('IRON','jor').split(','):
        for p in P:
            if p['name']==dict(jor='skin',lou='vest').get(k,'top'): calm88.iron(p,np.load(f'/home/claude/n3/m4/guard_{k}.npy'),ARM,r['A']['ShoulderL'][1]-.014,rounds=90,log='armpits')
    if os.environ.get('PARTS'): pickle.dump([{q:p[q] for q in('name','X','G','GN','W','F','uv')} for p in P],open(f'/tmp/m76/packed_{k}.pkl','wb'))
    X=np.vstack([p['G'] for p in P]); N=np.vstack([p['GN'] for p in P]); uv=np.vstack([p['uv'] for p in P]); off=np.r_[0,np.cumsum([len(p['X']) for p in P])]; F=np.vstack([p['F']+o for p,o in zip(P,off)]); W=np.vstack([p['W'] for p in P]); nm=np.concatenate([[p['name']]*len(p['X']) for p in P]); I_=lambda n:SI[n]
    # the seat stays with the hips, so spread legs do not pull a web between them
    cloth=np.isin(nm,['pants','top','skin','vest']); L_=[I_(a+s) for a in('Leg0','Leg1','Shin') for s in'RL']; pm=nm=='pants'; q_=pm&(np.abs(X[:,0])<.015)&(X[:,1]>.45)&(X[:,1]<1.05)&(W[:,I_('Pelvis')]>.45); yc=float(np.percentile(X[q_,1],2)) if q_.sum()>5 else .85; print('   crotch at',round(yc,3)); cw=np.clip(1-np.abs(X[:,0])/.060,0,1)*np.clip((X[:,1]-yc+.004)/.045,0,1)*np.clip((yc+.32-X[:,1])/.06,0,1)*cloth*(k not in cfg77.NEW); mv=W[:,L_].sum(1)*cw*.80; W[:,L_]*=(1-cw*.80)[:,None]; W[:,I_('Pelvis')]+=mv
    hm=np.zeros(len(X))
    if hem is not None:      # loose hems lag a little and do not follow the legs
        for nme,(y0,dy,free) in hem.items(): m=nm==nme; q=np.clip((y0-X[:,1])/dy,0,1)**1.4*m; hm=np.maximum(hm,q); w_=np.clip(q*3,0,1)*free; mv=W[:,L_].sum(1)*w_; W[:,L_]*=(1-w_)[:,None]; W[:,I_('Pelvis')]+=mv
    W=four4(W); A=geo(X,N,uv,F,W,{'hem75':(np.round(hm*255).astype(np.uint8),1,1)})
    P=list(H_['parts']); beardfit(P) if k in cfg77.NEW else None; i=[p['name'] for p in P].index('skin'); P[i],_=strip(P[i],ring,pl['s'],pl['t'],[p for p in d['parts'] if p['name']=='skin'][0]); Xh=np.vstack([p['X'] for p in P]); N=np.vstack([p['N'] for p in P]); uv=np.vstack([p['uv'] for p in P]); off=np.r_[0,np.cumsum([len(p['X']) for p in P])]; F=np.vstack([p['F']+o for p,o in zip(P,off)]); D=np.vstack([p['D'] for p in P]); Xb=Xh*pl['s']+pl['t']; W=np.zeros((len(Xb),len(SLOTS))); W[:,SI['Head']]=1; bs=[p for p in d['parts'] if p['name']=='skin'][0]
    for j,p in enumerate(P):
        if p['name'] in('skin','mouth'):
            s=slice(off[j],off[j+1]); w0=carry(r['X0'],r['F0'],r['W0'],Xb[s]); w1=carry(bs['X'],bs['F'],bs['W'],Xb[s]); hh=(Xb[s]-ring['c'])@ring['ax']; q=np.clip(1-(hh-.004)/.030,0,1)*(np.linalg.norm(Xb[s]-ring['c'],axis=1)<.12); W[s]=four4(w0*(1-q)[:,None]+w1*q[:,None])
    G=r['togame'](Xb,W); GN=r['tonormal'](N,W); gs=pl['s']*r['g']*rig75.HEADUP[k]; D=D*gs; ms=max(1e-6,np.abs(D).max()); q=np.round(D/ms*127).astype(np.int8); fl=np.zeros(len(Xb)); ec={p['name']:p.get('C') for p in P if p['name'].startswith('eye')}; allC=[]
    for j in(0,1):
        n_=f'eye{j}'
        if ec.get(n_) is not None: c_=np.array(ec[n_][0])*pl['s']+pl['t']; w1=np.zeros((1,len(SLOTS))); w1[0,SI['Head']]=1; allC.append(r['togame'](c_[None],w1)[0]); i=[p['name'] for p in P].index(n_); fl[off[i]:off[i+1]]=1 if j==0 else -1
        else: allC.append(np.zeros(3))
    z=lambda *a:np.stack(a,1).astype(np.int8); fa=z(q[:,0,0],q[:,0,1],q[:,0,2],q[:,1,0]); fb=z(q[:,1,1],q[:,1,2],q[:,2,0],q[:,2,1]); fc=z(q[:,2,2],q[:,3,0],q[:,3,1],q[:,3,2]); fd=z(q[:,4,0],q[:,4,1],q[:,4,2],(fl*127).round()); hb=np.zeros(len(G))
    if beard:
        m_=np.concatenate([G[off[j]:off[j+1],1] for j,p in enumerate(P) if p['name']=='beard']); a,b=np.percentile(m_,78),m_.min()
        for j,p in enumerate(P):
            if p['name'] in('beard','strands'): s=slice(off[j],off[j+1]); hb[s]=np.clip((a-G[s,1])/(a-b),0,1)**1.35*float(beard)
    HS=geo(G,GN,uv,F,W,{'hem75':(np.round(hb*255).astype(np.uint8),1,1),'fa':(fa,4,1),'fb':(fb,4,1),'fc':(fc,4,1),'fd':(fd,4,1)}); HS['ms']=float(ms)
    J=r['J']; par=dict(Thorax='Lumbar',Chest='Thorax',Neck='Chest',Head='Neck'); par.update({'Clavicle'+s:'Chest' for s in'RL'}); par.update({'Shoulder'+s:'Clavicle'+s for s in'RL'}); par.update({'Thigh'+s:'Pelvis' for s in'RL'}); bones={n:[round(float(v),5) for v in J[n]-J[p]] for n,p in par.items()}; bind={n:[[round(float(v),5) for v in p],[round(float(v),6) for v in R3.ravel()]] for n,(p,R3) in r['bind'].items()}
    fx,ff,fw=d['full']; GX=r['togame'](fx,fw); bl,un=balls(GX,ff,vnorm(GX,ff),1.24,30);
    if k in cfg77.NEW and os.path.exists(O+k+'_hair.json') and k!='jor':
        import balls88; hq_=json.load(open(O+k+'_hair.json')); arms_=[SI[a+s_] for a in('Arm0','Arm1','Fore0','Fore1','Hand') for s_ in'RL']; sdf_=balls88.field(GX,ff,fw,arms_); p0_,R0_=r['bind']['Head']; gp=np.array(hq_['guides']).reshape(-1,3); bl,un=balls88.balls(GX,ff,vnorm(GX,ff),1.25,26,gp@np.asarray(R0_).reshape(3,3).T+np.asarray(p0_))
    al=[SI[n] for n in('Neck','Chest','Thorax','ClavicleR','ClavicleL','Arm0R','Arm0L','Arm1R','Arm1L')]; BL=[]
    for c in bl:
        m_=np.linalg.norm(GX-c[:3],axis=1)<c[3]+.02; w_=fw[m_][:,al].sum(0); n_=SLOTS[al[int(w_.argmax())]]; b_=n_[:-2]+n_[-1] if n_[:4] in('Arm0','Arm1') else n_; p_,R_=r['bind'][b_]; l_=R_.T@(c[:3]-p_); BL.append([al[int(w_.argmax())],*[round(float(v),4) for v in l_],round(float(c[3]),4)])
    sole=float(A['a']['position'][0][:,1].min()*A['ps']); head=dict(v=1,id=id_,bones=bones,bind=bind,scale=scale or SC[k],sole=round(sole,4),ankle=round(float(J['AnkleL'][1]),4),eyes=[[round(float(v),5) for v in c] for c in allC],extra=[],balls=BL)
    if beard: head['beard']=1
    hj=O+k+'_hair.json'
    if os.path.exists(hj): head['hair']=json.load(open(hj))
    if k=='jor': head['balls']=[]      # short curls never reach the shoulders
    if k in cfg77.NEW and k!='jor' and 'hair' in head: head['hair']['sdf']=sdf_; keep_=[SI[n_] for n_ in('Neck','ClavicleR','ClavicleL','Arm0R','Arm0L')]; head['balls']=[b_ for b_ in BL if b_[0] in keep_]; print('   balls kept on neck and shoulders',len(head['balls']))
    tabs,b=buf([A,HS]); head['sets']=tabs; js=json.dumps(head,separators=(',',':')).encode(); js+=b' '*((-(len(js)+4))%4); data=len(js).to_bytes(4,'little')+js+b; f=f'look-{id_}-{hashlib.sha256(data).hexdigest()[:10]}.bin'; open(OUT+f,'wb').write(data)
    if k in cfg77.NEW: mouthlight(H_['tex'],P)
    if k in SPOTS: i_=[p['name'] for p in P].index('skin'); clean(H_['tex'],G[off[i_]:off[i_+1]],P[i_]['F'],P[i_]['uv'],SPOTS[k])
    hi=textures(d['tex'],id_+'-bh',2048,(66,74,70))+textures(H_['tex'],id_+'-hh',2048,(68,76,70)); lo=textures(d['tex'],id_+'-bl',1024,(58,68,62))+textures(H_['tex'],id_+'-hl',1024,(60,70,62)); L=json.load(open(OUT+'list.json')); L[id_]=dict(bin=f,hi=[x[0] for x in hi],lo=[x[0] for x in lo]); json.dump(L,open(OUT+'list.json','w')); print(id_,'geometry',len(data)//1024,'KB big',sum(x[1] for x in hi)//1024,'KB small',sum(x[1] for x in lo)//1024,'KB tris',len(A['a']['index'][0])//3,len(HS['a']['index'][0])//3,'balls',len(BL),'open',round(un,2),'sole',round(sole,3))
