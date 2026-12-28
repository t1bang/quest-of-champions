# pack75.py : one fighter -> geometry file and six textures, big and small
import sys; sys.path.insert(0,'/home/claude/n1/py')
from fin_body import *
from PIL import Image
from extra75 import balls,BAND
import io,hashlib,os
OUT='/home/claude/w75/'; os.makedirs(OUT,exist_ok=True)
ID={'toneb':'tone','dachaman':'dachaman','tonyt':'tonyt','oxb':'oxmccoy'}
SC={'toneb':1.0,'dachaman':1.0,'tonyt':1.0,'oxb':1.03}
def buf(sets):
    """sets: list of dict name->(array,k,norm). returns table and bytes"""
    off=0; out=[]; tabs=[]
    for s in sets:
        tab=[]
        for n,(a,k,nm) in s['a'].items():
            a=np.ascontiguousarray(a); pad=(-off)%4; out.append(b'\0'*pad); off+=pad; b=a.tobytes(); tab.append([n,a.dtype.name,k,int(nm),off,len(b)]); out.append(b); off+=len(b)
        tabs.append(dict(ps=s['ps'],ms=s.get('ms',0),tab=tab))
    return tabs,b''.join(out)
def order(F,n):
    """triangles and corners in drawing order"""
    import trimesh
    seen=-np.ones(n,int); k=0; o=[]
    for t in F:
        for v in t:
            if seen[v]<0: seen[v]=k; k+=1; o.append(v)
    return np.array(o),seen[F]
def geo(X,N,uv,F,W,extra={}):
    o,F=order(F,len(X)); X,N,uv,W=X[o],N[o],uv[o],W[o]; ps=np.abs(X).max()/32700; q=np.round(X/ps).astype(np.int16); i=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,i,1); w/=w.sum(1,keepdims=True); wq=np.round(w*255).astype(int); wq[:,0]+=255-wq.sum(1); a={'position':(q,3,0),'normal':(np.round(np.clip(N,-1,1)*127).astype(np.int8),3,1),'uv':(np.round(np.clip(uv,0,1)*65535).astype(np.uint16),2,1),'jx':(i.astype(np.uint8),4,0),'jw':(np.clip(wq,0,255).astype(np.uint8),4,1)}
    # rows of three bytes or shorts are padded to four
    p4=np.zeros((len(q),4),np.int16); p4[:,:3]=q; a['position']=(p4,4,0); n4=np.zeros((len(q),4),np.int8); n4[:,:3]=a['normal'][0]; a['normal']=(n4,4,1)
    for k,(v,c,nm) in extra.items(): a[k]=(v[o],c,nm)
    a['index']=(F.astype(np.uint16 if len(X)<65536 else np.uint32).ravel(),1,0); return dict(a=a,ps=float(ps))
def img(a,q,sub='4:4:4'):
    b=io.BytesIO(); Image.fromarray(a).save(b,'AVIF',quality=q,subsampling=sub,speed=8); return b.getvalue()
def textures(t,name,size,qs):
    o=[]; T=t['base'].shape[0]
    B=np.clip(t['base'].astype(np.float32),0,1); Nn=t['nrm'].astype(np.float32); M=np.clip(t['mat'].astype(np.float32),0,1)
    if size!=T: B=cv2.resize(B,(size,size),interpolation=cv2.INTER_AREA); Nn=nrm(cv2.resize(Nn,(size,size),interpolation=cv2.INTER_AREA))
    M=cv2.resize(M,(size//2,size//2),interpolation=cv2.INTER_AREA)
    for a,q,sub,k in((np.round(srgb(B)*255).astype(np.uint8),qs[0],'4:2:0','b'),(np.round((Nn*.5+.5)*255).clip(0,255).astype(np.uint8),qs[1],'4:4:4','n'),(np.round(M*255).astype(np.uint8),qs[2],'4:4:4','m')):
        d=img(a,q,sub); f=f'look-{name}{k}-{hashlib.sha256(d).hexdigest()[:10]}.avif'; open(OUT+f,'wb').write(d); o.append((f,len(d)))
    return o
def skirt(p):
    """the skin carries on below the neck: three more rows under the lowest open edge"""
    X=p['X']; _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); F=p['F']; e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); ew=np.sort(wi[e],1); key=ew[:,0].astype(np.int64)*(wi.max()+1)+ew[:,1]; u,inv,c=np.unique(key,return_inverse=True,return_counts=True); op=e[c[inv.ravel()]==1]; op=op[wi[op[:,0]]!=wi[op[:,1]]]; g={}
    for a,b in op: g.setdefault(wi[a],[]).append(wi[b]); g.setdefault(wi[b],[]).append(wi[a])
    lo=wi[op[X[op].mean(1)[:,1].argmin()][0]]; seen_={lo}; st=[lo]
    while st:
        v=st.pop()
        for q in g[v]:
            if q not in seen_: seen_.add(q); st.append(q)
    op=op[[wi[a] in seen_ for a,_ in op]]; rep_={}
    for v in op.ravel(): rep_.setdefault(wi[v],v)
    b=np.array(list(rep_.values())); at={q:i for i,q in enumerate(rep_)}; n=len(X); m=len(b); K=[]
    for a,c_ in op:
        i,j=at[wi[a]],at[wi[c_]]; r=[(a,c_)]+[(n+q*m+i,n+q*m+j) for q in range(3)]
        for (x,y),(x1,y1) in zip(r[:-1],r[1:]): K+=[[y,x,x1],[y,x1,y1]]
    o=dict(p); d=np.r_[b,b,b]; o['X']=np.vstack([X,X[d]]); o['N']=np.vstack([p['N'],p['N'][d]]); o['uv']=np.vstack([p['uv'],p['uv'][d]]); o['D']=np.concatenate([p['D'],p['D'][d]*0]); o['F']=np.vstack([F,np.array(K)]); o['skirt']=(n,m,b); return o
def pack(k):
    d=pickle.load(open(O+k+'_fin.pkl','rb')); h=pickle.load(open(O+PAIR[k]+'_fin.pkl','rb')); r=rig75.fighter(k); pl=json.load(open(O+'place.json'))[k]; id_=ID[k]
    for f in os.listdir(OUT):
        if f.startswith(f'look-{id_}'): os.remove(OUT+f)
    if k=='oxb':      # paint stops on the forehead: no dark flecks on the crown
        q=[p for p in h['parts'] if p['name']=='skin'][0]; T_=h['tex']['base'].shape[0]; yy,xx,t,w=texels(q['uv'],q['F'],T_); f=q['F'][t]; Pt=(q['X'][f]*w[...,None]).sum(1); top=np.percentile(q['X'][:,1],99.9); ey=np.array(h['front'])[1] if 'front' in h else 0; hi_=Pt[:,1]>top-.055; B_=h['tex']['base'][yy,xx].astype(np.float32); l_=B_@np.array([.3,.6,.1],np.float32); md=np.median(l_[hi_]); bad=hi_&(l_<.62*md); tr=cKDTree(Pt[bad]) if bad.any() else None
        if tr is not None:
            near=np.zeros(len(Pt),bool); i_=np.where(Pt[:,1]>top-.065)[0]; dd,_=tr.query(Pt[i_],workers=2); near[i_[dd<.0035]]=True; good=(Pt[:,1]>top-.075)&~near&(l_>.75*md); gi=np.where(good)[0][::3]; bi=np.where(near)[0]; dd,j_=cKDTree(Pt[gi]).query(Pt[bi],k=6,workers=2); ww=1/(dd+.0004); ww/=ww.sum(1,keepdims=True); 
            for a_ in('base','nrm','mat'): v_=(h['tex'][a_][yy[gi],xx[gi]].astype(np.float32)[j_]*ww[...,None]).sum(1); v_=v_/np.maximum(1e-6,np.linalg.norm(v_,axis=1,keepdims=True)) if a_=='nrm' else v_; h['tex'][a_][yy[bi],xx[bi]]=v_
            print('   crown cleaned',len(bi),'of',int(hi_.sum()))
    P=d['parts']; X=np.vstack([p['G'] for p in P]); N=np.vstack([p['GN'] for p in P]); uv=np.vstack([p['uv'] for p in P]); off=np.r_[0,np.cumsum([len(p['X']) for p in P])]; F=np.vstack([p['F']+o for p,o in zip(P,off)]); W=np.vstack([p['W'] for p in P])
    # the seat stays with the hips, so spread legs do not pull a web between them
    I_=lambda n:SI[n]; bd=np.arange(len(X))<off[1]; cw=np.clip(1-np.abs(X[:,0])/.075,0,1)*np.clip((X[:,1]-.70)/.10,0,1)*np.clip((1.12-X[:,1])/.06,0,1)*bd; L_=[I_(a+s) for a in('Leg0','Leg1','Shin') for s in'RL']; mv=W[:,L_].sum(1)*cw*.80; W[:,L_]*=(1-cw*.80)[:,None]; W[:,I_('Pelvis')]+=mv
    # a loose hem: jackets and shirts lag a little
    T=d['tex']['base'].shape[0]; c=d['tex']['base'][np.clip((uv[:,1]*T).astype(int),0,T-1),np.clip((uv[:,0]*T).astype(int),0,T-1)].astype(float); hem=np.zeros(len(X)); body=np.arange(len(X))<off[1]; leg=W[:,[SI[a+s] for a in('Leg0','Leg1','Shin') for s in'RL']].sum(1); red=(c[:,0]>2.2*c[:,1])&(c[:,0]>.05)
    if k in('toneb','dachaman'): hem=np.clip((1.33-X[:,1])/.24,0,1)**1.4*body*red*(X[:,1]>.95)
    if k=='tonyt': hem=np.clip((1.36-X[:,1])/.24,0,1)**1.4*body*(X[:,1]>1.10)
    arm=W[:,[SI[a+s] for a in('Arm0','Arm1','Fore0','Fore1','Hand') for s in'RL']].sum(1); hem*=np.clip(1-arm*2,0,1); sh=(hem>.02)|((red&body)&(X[:,1]>.95)&(k!='dachaman')); mv=W[:,L_].sum(1)*sh*.55; W[:,L_]*=np.where(sh,.45,1.)[:,None]; W[:,I_('Pelvis')]+=mv; i4=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,i4,0,1); W/=W.sum(1,keepdims=True); E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0)
    A=geo(X,N,uv,F,W,{'hem75':(np.round(hem*255).astype(np.uint8),1,1)})
    P=[skirt(p) if p['name']=='skin' and k in BAND else p for p in h['parts']]; Xh=np.vstack([p['X'] for p in P]); N=np.vstack([p['N'] for p in P]); uv=np.vstack([p['uv'] for p in P]); off=np.r_[0,np.cumsum([len(p['X']) for p in P])]; F=np.vstack([p['F']+o for p,o in zip(P,off)]); D=np.vstack([p['D'] for p in P]); Xb=Xh*pl['s']+pl['t']; W=np.zeros((len(Xb),len(SLOTS))); W[:,SI['Head']]=1
    # the neck runs down through the collar and never through the cloth: inside the opening's edge at every angle
    bd=d['parts'][0]['border']; ax=np.array([bd[:,0].mean(),bd[:,2].mean()]); tb=np.arctan2(bd[:,0]-ax[0],bd[:,2]-ax[1]); rb=np.hypot(bd[:,0]-ax[0],bd[:,2]-ax[1]); nb_=72; gi=np.floor((tb+np.pi)/(2*np.pi)*nb_).astype(int)%nb_; R_=np.full(nb_,np.nan); Y_=np.full(nb_,np.nan)
    for q in range(nb_):
        m_=gi==q
        if m_.any(): t_=rb[m_]<=np.percentile(rb[m_],35); R_[q]=rb[m_][t_].mean(); Y_[q]=bd[m_,1][t_].mean()
    ok_=np.where(~np.isnan(R_))[0]; g3=np.r_[ok_-nb_,ok_,ok_+nb_]; R_=np.interp(np.arange(nb_),g3,np.tile(R_[ok_],3)); Y_=np.interp(np.arange(nb_),g3,np.tile(Y_[ok_],3))
    for _ in range(2): R_=(np.roll(R_,1)+2*R_+np.roll(R_,-1))/4; Y_=(np.roll(Y_,1)+2*Y_+np.roll(Y_,-1))/4
    ns=np.concatenate([np.full(len(p['X']),p['name'] in('skin','strands')) for p in P]); tt=np.arctan2(Xb[:,0]-ax[0],Xb[:,2]-ax[1]); u_=(tt+np.pi)/(2*np.pi)*nb_-.5; i0=np.floor(u_).astype(int); f_=u_-i0; Rr=R_[i0%nb_]*(1-f_)+R_[(i0+1)%nb_]*f_; Yr=Y_[i0%nb_]*(1-f_)+Y_[(i0+1)%nb_]*f_; rr=np.hypot(Xb[:,0]-ax[0],Xb[:,2]-ax[1]); fy=(np.array(h['front'])*pl['s']+pl['t'])[1]; dep=np.clip(Yr+.0035-Xb[:,1],0,None); lim=np.maximum(.012,Rr-.0020-.42*dep); hit=ns&(dep>0)&(rr>lim)&(Xb[:,1]<fy-.022); sc_=np.where(hit,lim/np.maximum(1e-6,rr),1); Xb[:,0]=ax[0]+(Xb[:,0]-ax[0])*sc_; Xb[:,2]=ax[1]+(Xb[:,2]-ax[1])*sc_; print('   neck fitted to the collar',int(hit.sum()),'opening',np.round([R_.min(),R_.max(),Y_.min(),Y_.max()],3))
    for i,p in enumerate(P):
        if 'skirt' not in p: continue
        n_,m_,b_=p['skirt']; b_=b_+off[i]; r0_,y0_,R0,Y0=np.hypot(Xb[b_,0]-ax[0],Xb[b_,2]-ax[1]),Xb[b_,1],Rr[b_],Yr[b_]; t_=np.clip((y0_-(Y0-.010))/.008,0,1); dx,dz=(Xb[b_,0]-ax[0])/np.maximum(1e-6,r0_),(Xb[b_,2]-ax[1])/np.maximum(1e-6,r0_); print('   neck carried on under the tee',m_,'corners, open at the front',round(float(t_.mean()),2))
        for q,(ra,ya,rb_,yb_) in enumerate(((R0-.0006,Y0-.0012,np.minimum(r0_,R0-.004),y0_-.008),(R0-.0045,Y0-.011,np.minimum(r0_,R0-.006),y0_-.018),(R0-.012,Y0-.026,np.minimum(r0_,R0-.010),y0_-.030))):
            j_=slice(off[i]+n_+q*m_,off[i]+n_+(q+1)*m_); r_=ra*t_+rb_*(1-t_); Xb[j_]=np.stack([ax[0]+dx*r_,ya*t_+yb_*(1-t_),ax[1]+dz*r_],1); N[j_]=nrm(np.stack([dx*(.45+.5*(1-t_)),.85*t_+.05,dz*(.45+.5*(1-t_))],1))
    for i,p in enumerate(P):
        if p['name'] in('skin','mouth'): s=slice(off[i],off[i+1]); W[s]=carry(r['X0'],r['F0'],r['W0'],Xb[s]); i4=np.argsort(-W[s],1)[:,4:]; w=W[s].copy(); np.put_along_axis(w,i4,0,1); W[s]=w/w.sum(1,keepdims=True)
    # the face itself never bends with the neck
    fr=np.array(h['front']); 
    G=r['togame'](Xb,W); GN=r['tonormal'](N,W); gs=pl['s']*r['g']*rig75.HEADUP[k]; D=D*gs; ms=np.abs(D).max(); q=np.round(D/ms*127).astype(np.int8); fl=np.zeros(len(Xb)); eyes=[]
    ec={p['name']:p.get('C') for p in P if p['name'].startswith('eye')}; allC=[]
    for j in(0,1):
        nm=f'eye{j}'
        if nm in ec and ec[nm] is not None: c_=np.array(ec[nm][0])*pl['s']+pl['t']; w1=np.zeros((1,len(SLOTS))); w1[0,SI['Head']]=1; allC.append(r['togame'](c_[None],w1)[0]); i=[p['name'] for p in P].index(nm); fl[off[i]:off[i+1]]=1 if j==0 else -1
        else: allC.append(np.zeros(3))
    z=lambda *a:np.stack(a,1).astype(np.int8); fa=z(q[:,0,0],q[:,0,1],q[:,0,2],q[:,1,0]); fb=z(q[:,1,1],q[:,1,2],q[:,2,0],q[:,2,1]); fc=z(q[:,2,2],q[:,3,0],q[:,3,1],q[:,3,2]); fd=z(q[:,4,0],q[:,4,1],q[:,4,2],(fl*127).round()); hm=np.zeros(len(G))
    if k=='oxb':
        for i,p in enumerate(P):
            if p['name'] in('beard','strands'): s_=slice(off[i],off[i+1]); y_=G[s_,1]; m_=np.concatenate([G[off[j]:off[j+1],1] for j,q_ in enumerate(P) if q_['name']=='beard']); hm[s_]=np.clip((np.percentile(m_,78)-y_)/(np.percentile(m_,78)-m_.min()),0,1)**1.35
    H=geo(G,GN,uv,F,W,{'hem75':(np.round(hm*255).astype(np.uint8),1,1),'fa':(fa,4,1),'fb':(fb,4,1),'fc':(fc,4,1),'fd':(fd,4,1)}); H['ms']=float(ms)
    J=r['J']; par=dict(Thorax='Lumbar',Chest='Thorax',Neck='Chest',Head='Neck'); par.update({'Clavicle'+s:'Chest' for s in'RL'}); par.update({'Shoulder'+s:'Clavicle'+s for s in'RL'}); par.update({'Thigh'+s:'Pelvis' for s in'RL'}); bones={n:[round(float(v),5) for v in J[n]-J[p]] for n,p in par.items()}; bind={n:[[round(float(v),5) for v in p],[round(float(v),6) for v in R3.ravel()]] for n,(p,R3) in r['bind'].items()}
    nb=len(d['parts'][0]['X']); BX,BN,BW=X[:nb],None,None; Bp=d['parts'][0]; GX,GF,GNn,GW=Bp['G'],Bp['F'],Bp['GN'],Bp['W']; lo=1.24 if k!='oxb' else 1.24; bl,un=balls(GX,GF,GNn,lo*1.0,30); al=[SI[n] for n in('Neck','Chest','Thorax','ClavicleR','ClavicleL','Arm0R','Arm0L','Arm1R','Arm1L')]; BL=[]
    for c in bl:
        m_=np.linalg.norm(GX-c[:3],axis=1)<c[3]+.02; w_=GW[m_][:,al].sum(0); n_=SLOTS[al[int(w_.argmax())]]; b_=n_[:-2]+n_[-1] if n_[:4] in('Arm0','Arm1') else n_; p_,R_=r['bind'][b_]; l_=R_.T@(c[:3]-p_); BL.append([al[int(w_.argmax())],*[round(float(v),4) for v in l_],round(float(c[3]),4)])
    print('   balls',len(BL),'open',round(un,2))
    sole=float(A['a']['position'][0][:,1].min()*A['ps']); head=dict(v=1,id=id_,bones=bones,bind=bind,scale=SC[k],sole=round(sole,4),ankle=round(float(J['AnkleL'][1]),4),eyes=[[round(float(v),5) for v in c] for c in allC],extra=[],balls=BL); tabs,b=buf([A,H]); head['sets']=tabs; js=json.dumps(head,separators=(',',':')).encode(); js+=b' '*((-(len(js)+4))%4); data=len(js).to_bytes(4,'little')+js+b; f=f'look-{id_}-{hashlib.sha256(data).hexdigest()[:10]}.bin'; open(OUT+f,'wb').write(data)
    hi=textures(d['tex'],id_+'-bh',2048,(66,74,70))+textures(h['tex'],id_+'-hh',2048,(68,76,70)); lo=textures(d['tex'],id_+'-bl',1024,(58,68,62))+textures(h['tex'],id_+'-hl',1024,(60,70,62)); L=json.load(open(OUT+'list.json')) if os.path.exists(OUT+'list.json') else {}; L[id_]=dict(bin=f,hi=[x[0] for x in hi],lo=[x[0] for x in lo]); json.dump(L,open(OUT+'list.json','w')); print(id_,'geometry',len(data)//1024,'KB','big',sum(x[1] for x in hi)//1024,'KB',[x[1]//1024 for x in hi],'small',sum(x[1] for x in lo)//1024,'KB','tris',len(A['a']['index'][0])//3,len(H['a']['index'][0])//3,'sole',round(sole,3),'ankle',round(float(J['AnkleL'][1]),3))
if __name__=='__main__':
    for k in sys.argv[1:]: pack(k)
