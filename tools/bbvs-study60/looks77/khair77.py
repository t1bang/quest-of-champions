# khair77.py k [style args] : the long hair of one fighter, laid along the outline of the pictures, in the head's own frame of the game
import sys; from make77 import *
def frame_(k):
    r=fighter(k); pl=json.load(open(O+'place.json'))[k]; p_,R_=r['bind']['Head']; p_,R_=np.asarray(p_),np.asarray(R_).reshape(3,3)
    def gm(P): W=np.zeros((len(P),len(SLOTS))); W[:,SI['Head']]=1; return (r['togame'](np.asarray(P,float)*pl['s']+np.array(pl['t']),W)-p_)@R_
    return r,pl,p_,R_,gm
def bodyof(k,p_,R_):
    """all that hair can rest on, in the same frame: body with clothes, and the head"""
    d=pickle.load(open(O+k+'_fin.pkl','rb')); H_=pickle.load(open(O+HEAD[k]+'_fin.pkl','rb')); X=np.vstack([p['G'] for p in d['parts'] if p['name'] in('skin','top','vest')]); off=np.r_[0,np.cumsum([len(p['X']) for p in d['parts'] if p['name'] in('skin','top','vest')])]; F=np.vstack([p['F']+o for p,o in zip([p for p in d['parts'] if p['name'] in('skin','top','vest')],off)]); X=(X-p_)@R_; return X,F,H_
def tones(gv,M,n=4):
    """root, middle, end and light strand colours from the hair in the pictures"""
    P=[];Y=[]
    for v in VIEW: m=M[v]&(cv2.distanceTransform((gv.im[v][...,3]>128).astype(np.uint8),cv2.DIST_L2,5)>8); from hd77 import nogrey; m&=nogrey(gv.im[v],np.where(m,5,-1))==5; P.append(np.asarray(gv.alb[v][m],float)); Y.append(np.where(m)[0])
    P=np.vstack(P); Y=np.concatenate(Y); l=P@np.array([.3,.6,.1]); a,b=np.percentile(Y,[5,95]); q=(Y-a)/(b-a); o=[]
    for lo,hi,p0,p1 in((0,.25,25,60),(.25,.65,35,75),(.65,1.,35,80)): m=(q>=lo)&(q<=hi); s=l[m]; k=(s>np.percentile(s,p0))&(s<np.percentile(s,p1)); o.append(np.median(P[m][k],0))
    k=l>np.percentile(l,96.5); o.append(np.median(P[k],0)); return o
if __name__=='__main__':
    k=sys.argv[1]; h=HEAD[k]; r,pl,p_,R_,gm=frame_(k); print('head frame',np.round(p_,3),np.round(R_,2).tolist()); head75.turncam(head75.CH[h]['yaw']); gv=GV(h,'g'); M={v:gv.cl[v]==5 for v in VIEW}; e=Env(gv,M,gm); X,F,H_=bodyof(k,p_,R_); print('hair from',round(e.top,3),'to',round(e.end,3),'widest',round(e.a.max(),3),'middle',round(e.zc,3)); 
    XH=np.vstack([gm(p['X']) for p in H_['parts'] if p['name'] in('skin','haircap')]); c=[p for p in H_['parts'] if p['name']=='haircap']; Xc=gm(c[0]['X']) if c else dict(H=H_,gm=gm,R=R_,gs=pl['s']*r['g']*rig75.HEADUP[k],h=h,gv=gv); c and print('cap from',Xc.min(0).round(3),'to',Xc.max(0).round(3)); lm,S=lm_(h); print('eyes at',gm(np.array([[0,(S-lm[[33,263],1].mean())/U,.1],[0,(S-lm[152,1])/U,.1]])).round(3).tolist())
    N=vnorm(X,F)
    if c:      # long hair also rests on the cheeks and ears, never inside them
        sk=[p for p in H_['parts'] if p['name']=='skin'][0]; XS=gm(sk['X']); NS=vnorm(XS,sk['F']); u=(sk['X'][:,2]>.045)&(NS[:,2]>-.1); X=np.vstack([X,(XS-NS*.009)[u]]); N=np.vstack([N,NS[u]])
    body_=(cKDTree(X),X,N); 
    import hair77
    if c: hair77.CAP=(cKDTree(Xc),Xc,vnorm(Xc,c[0]['F']))
    sk=[p for p in H_['parts'] if p['name']=='skin'][0]; b_=gv.cl['front']==0; dt=cv2.distanceTransform(b_.astype(np.uint8),cv2.DIST_L2,5); q=proj(sk['X'],'front',gv.S,gv.by['front']); u=dt[np.clip(q[:,1].astype(int),0,gv.S-1),np.clip(q[:,0].astype(int),0,gv.S-1)]>float(12); u&=(sk['N'][:,2]>.12)&(sk['X'][:,1]>(gv.by['front']-lm_(h)[0][152,1])/U-.02); print('open face corners',int(u.sum())); hair77.BARE=(cKDTree(gm(sk['X'][u])),{'gpb':.0045}.get(k,.0075))
    col=tones(gv,M); print('tones',np.round(col,3).tolist()); f=getattr(__import__('style77'),k); hj=f(e,body_,np.random.default_rng(7),col,Xc); json.dump(hj,open(O+k+'_hair.json','w'),separators=(',',':')); print('locks',hj['n'],'guides',len(hj['guides']),'bytes',os.path.getsize(O+k+'_hair.json'))
