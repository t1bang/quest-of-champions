# old4.py k.. : the first four get the new inside of the mouth, lids that stay in front of the eyeballs and smooth elbows. paint and shape of everything else stay as they are
import sys; sys.path[:0]=['/home/claude/n3/m4']
from make77 import *
import mouth77,seat77,elbow77,pack75,shutil
O2='/home/claude/n2/old/'; os.makedirs(O2,exist_ok=True); PAIR=pack75.PAIR
def room(have,h,w,st=4):
    """a free place in the sheet"""
    q=cv2.dilate(have.astype(np.uint8),np.ones((7,7),np.uint8)); I=np.pad(q.astype(np.int64).cumsum(0).cumsum(1),((1,0),(1,0))); T=len(have); y=np.arange(2,T-h-2,st); x=np.arange(2,T-w-2,st); s=I[np.ix_(y+h,x+w)]-I[np.ix_(y,x+w)]-I[np.ix_(y+h,x)]+I[np.ix_(y,x)]; z=np.argwhere(s==0); return (int(y[z[0,0]]),int(x[z[0,1]])) if len(z) else None
def seam(p):
    """a closed ring is opened along one line, so its paint can lie flat"""
    U=np.array(p['uvw'],float); F=p['F'].copy(); u=U[:,0]; wrap=np.ptp(u[F],axis=1)>.5; dup={}; add=[]
    for t in np.where(wrap)[0]:
        for j in range(3):
            v=int(F[t,j])
            if u[v]<.5:
                if v not in dup: dup[v]=len(U)+len(add); add.append(v)
                F[t,j]=dup[v]
    if add: a=np.array(add); [p.__setitem__(q,np.concatenate([p[q],p[q][a]])) for q in('X','N','D')]; V=U[a].copy(); V[:,0]+=1; U=np.vstack([U,V]); p['F']=F
    p['uvw']=U; return p
SIZE={'mouth':((72,220),(56,190),(48,150),(40,120)),'tooth1':((44,220),(40,200),(36,170),(30,140)),'tooth0':((44,220),(40,200),(36,170),(30,140)),'tongue':((90,76),(70,60),(60,50),(44,36))}
def head(h):
    f=pickle.load(open(O+h+'_fin.pkl','rb')); d=np.load(O+h+'_h1.npz'); lm=np.load(O+h+'w_lm.npy'); cm=(lm[152,1]-lm[[33,263],1].mean())/U/11.4; tex={a:b.copy() for a,b in f['tex'].items()}; T=tex['base'].shape[0]; X0=d['X'][d['mouth']]; hw=np.ptp(X0[:,0])/2; print(h,'cm',round(float(cm),4),'mouth half width',round(float(hw/cm),2),'cm')
    old=[p for p in f['parts']]; have=np.zeros((T,T),bool); before={p['name']:len(p['F']) for p in old}
    parts=mouth77.mouthset([dict(p) for p in old],dict(X=d['X']),d['mouth'],cm)
    for p in parts:
        if 'uv' in p and p.get('uv') is not None: yy,xx,_,_=texels(p['uv'],p['F'],T); have[yy,xx]=True
    print('   sheet used',round(float(tex['have'].mean()),3),'after taking out the old mouth',round(float(have.mean()),3))
    for p in sorted(parts,key=lambda p:('tooth1','tooth0','mouth','tongue').index(p['name']) if p['name'] in SIZE else 9):
        if p.get('uv') is not None: continue
        seam(p); at=None
        for a,b in SIZE[p['name']]:
            at=room(have,a,b); turn=False
            if at is None: at=room(have,b,a); turn=at is not None
            if at: break
        assert at,'no room for '+p['name']; print('     ',p['name'],a,b,'turned' if turn else ''); uu=p['uvw'][:,0]; vv=p['uvw'][:,1]
        if p['name']=='tongue': s_,t_=np.mod(np.arctan2(p['uvw'][:,1],p['uvw'][:,2]),2*np.pi)/(2*np.pi),p['uvw'][:,0]
        else: s_,t_=uu,vv
        if p['name']=='tongue':      # round the tongue, tip to root
            n=18; m=len(p['X'])//n; s_=np.tile(np.arange(n)/n,m)[:len(p['X'])]; q=np.column_stack([s_,p['uvw']]); F=p['F']; w=np.ptp(s_[F],axis=1)>.5; dup={};add=[]; F=F.copy()
            for t in np.where(w)[0]:
                for j in range(3):
                    v=int(F[t,j])
                    if s_[v]<.5:
                        if v not in dup: dup[v]=len(p['X'])+len(add); add.append(v)
                        F[t,j]=dup[v]
            a_=np.array(add); p['F']=F
            for q_ in('X','N','D','uvw'): p[q_]=np.concatenate([p[q_],p[q_][a_]])
            s_=np.r_[s_,s_[a_]+1]; t_=p['uvw'][:,0]
        s_=(s_-s_.min())/max(1e-6,np.ptp(s_)); t_=(t_-t_.min())/max(1e-6,np.ptp(t_)); 
        if turn: s_,t_=t_,s_; a,b=b,a
        p['uv']=np.column_stack([(at[1]+4+s_*(b-8))/T,(at[0]+4+t_*(a-8))/T]); yy,xx,t,w=texels(p['uv'],p['F'],T); k=p['F'][t]; ev=lambda A:(np.asarray(A)[k]*w[...,None]).sum(1); P=ev(p['X']); N=nrm(ev(p['N'])); c,n2,ro,met,sk=p['fn'](P,N,ev(p['uvw'])); ao=np.asarray(p['lidw'])*.80
        img={'base':np.zeros((T,T,3),np.float32),'nrm':np.zeros((T,T,3),np.float32),'mat':np.zeros((T,T,3),np.float32)}; mk=np.zeros((T,T),np.uint8); img['base'][yy,xx]=np.clip(c,0,1); img['nrm'][yy,xx]=n2; img['mat'][yy,xx]=np.stack([ao,ro,np.where(met>.5,1.,.5*sk)],1); mk[yy,xx]=1; have[at[0]:at[0]+a,at[1]:at[1]+b]=True
        y0,x0=max(0,at[0]-3),max(0,at[1]-3); sl=(slice(y0,at[0]+a+3),slice(x0,at[1]+b+3)); m=mk[sl].copy(); W={q:v[sl].copy() for q,v in img.items()}
        for _ in range(4):
            g=cv2.dilate(m,np.ones((3,3),np.uint8))-m; kk=np.ones((3,3),np.float32); den=cv2.filter2D(m.astype(np.float32),-1,kk)
            for q in W: s=cv2.filter2D(W[q]*m[...,None],-1,kk); W[q]=np.where(g[...,None]>0,s/np.maximum(1,den)[...,None],W[q])
            m=np.maximum(m,g)
        for q in W: tex[q][sl]=np.where(m[...,None]>0,W[q],tex[q][sl].astype(np.float32)).astype(tex[q].dtype)
        for q_ in('fn','lidw'): p.pop(q_,None)
    if any(p['name']=='eye0' and p.get('C') is not None for p in parts): seat77.lidout(parts)
    tex['have']=have; pickle.dump(dict(f,parts=parts,tex=tex),open(O2+h+'_fin.pkl','wb')); print('  ',{p['name']:len(p['F']) for p in parts if p['name'] in('mouth','tooth1','tooth0','tongue','skin')},'was',{q:v for q,v in before.items() if q in('mouth','tooth1','tooth0','skin')})
def bodyfix(k):
    r=rig75.fighter(k); d=pickle.load(open(O+k+'_fin.pkl','rb')); A=r['A']
    for i,p in enumerate(d['parts']):
        if i==0 or p['name'].startswith(('cuff','hem')):
            W0=np.array(p['W'],float); W1=elbow77.smooth(p['X'],p['F'],W0,A,log=k+' '+p['name'] if i==0 else None); m=np.abs(W1-W0).max(1)>1e-4
            if not m.any(): continue
            i4=np.argsort(-W1,1)[:,4:]; W1=W1.copy(); np.put_along_axis(W1,i4,0,1); W1/=W1.sum(1,keepdims=True); G,GN=r['togame'](p['X'],W1),r['tonormal'](p['N'],W1); G0=r['togame'](p['X'],W0); print('     rest shape moved by up to',round(float(np.linalg.norm(G-G0,axis=1)[m].max()),4)); p['W'][m]=W1[m]; p['G']=np.where(m[:,None],p['G']+(G-G0),p['G']); p['GN']=np.where(m[:,None],GN,p['GN'])
    pickle.dump(d,open(O2+k+'_fin.pkl','wb'))
if __name__=='__main__':
    for k in sys.argv[1:]: head(PAIR[k]); bodyfix(k)
    for f in('place.json',): shutil.copy(O+f,O2+f)
