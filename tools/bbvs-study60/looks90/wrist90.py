# wrist90.py : the hand grows out of the arm. the forearm is cut under the band, both ends meet in one shape, and the band sits on it
from wear90 import *
from arm90 import fig,body,axis,FK
BAND_={'tone':'band','oxmccoy':'wrist','tonyt':'cuff','ti':'band','souljagp':'sweat','jory':'sweat','saan':'sweat','ikemidas':'bangle','jay':'band'}      # what covers the wrist
SLEEVE={'dachaman':'wrist','loukane':None}
def frame(r,s):
    w,e,a=axis(r,s); e1=nz(np.cross(a,[0,0,1.])); e2=np.cross(a,e1); return w,a,e1,e2
def cyl(X,fr,c=None):
    w,a,e1,e2=fr; v=X-w; t=v@a; x,y=v@e1,v@e2
    if c is not None: x,y=x-c(t)[0],y-c(t)[1]
    return t,np.arctan2(y,x),np.hypot(x,y)
def uncyl(t,th,R,fr,c=None):
    w,a,e1,e2=fr; cx,cy=(0,0) if c is None else c(t); return w+t[:,None]*a+(R*np.cos(th)+cx)[:,None]*e1+(R*np.sin(th)+cy)[:,None]*e2
def ringat(X,F,fr,t0,n=48,out=True):
    """outline of a limb at one place: centre and radius all round, as smooth waves"""
    w,a,e1,e2=fr; h=(X-w)@a-t0; T=F[(h[F].min(1)<0)&(h[F].max(1)>0)]; P=[]
    for i in range(3): j=(i+1)%3; A,B=T[:,i],T[:,j]; m=(h[A]<0)!=(h[B]<0); u=h[A[m]]/(h[A[m]]-h[B[m]]); P.append(X[A[m]]*(1-u)[:,None]+X[B[m]]*u[:,None])
    if not P or sum(map(len,P))<8: return None
    P=np.vstack(P)-w; x,y=P@e1,P@e2; c=np.array([(np.percentile(x,2)+np.percentile(x,98))/2,(np.percentile(y,2)+np.percentile(y,98))/2])
    for _ in range(3):
        th=np.arctan2(y-c[1],x-c[0]); R=np.hypot(x-c[0],y-c[1]); b=((th+np.pi)/(2*np.pi)*n).astype(int)%n; M=np.full(n,np.nan); 
        for q in range(n):
            if (b==q).any(): M[q]=R[b==q].max()
        ok=~np.isnan(M); g=(np.arange(n)+.5)/n*2*np.pi-np.pi; M=np.interp(g,np.r_[g[ok]-2*np.pi,g[ok],g[ok]+2*np.pi],np.tile(M[ok],3)); px,py=c[0]+M*np.cos(g),c[1]+M*np.sin(g); L=np.hypot(np.roll(px,-1)-px,np.roll(py,-1)-py); c=np.array([(px*L).sum(),(py*L).sum()])/L.sum()
    th=np.arctan2(py-c[1],px-c[0]); R=np.hypot(px-c[0],py-c[1]); A_=np.stack([np.ones(n)]+[f(k*th) for k in(1,2,3,4) for f in(np.cos,np.sin)],1); co=np.linalg.lstsq(A_,R,rcond=None)[0]
    for _ in range(3): q=np.abs(A_@co-R); wt=1/(1+(q/.002)**2); co=np.linalg.lstsq(A_*wt[:,None],R*wt,rcond=None)[0]
    return c,co
def rad(co,th): return co[0]+sum(co[2*k-1]*np.cos(k*th)+co[2*k]*np.sin(k*th) for k in(1,2,3,4))
def planecut(p,keep,val):
    """keeps the side of a part where val<0, with a clean edge. every list that belongs to the corners goes along"""
    F=p['F']; n=len(val); v=np.where(np.abs(val)<1e-6,-1e-6,val); s=v>0; k=s[F].sum(1); touch=keep; F0=F[(k==0)|~touch[F].any(1)]; new=[];E={};src=[]
    def mid(a,b):
        key=(min(a,b),max(a,b))
        if key not in E: a_,b_=key; u=v[a_]/(v[a_]-v[b_]); E[key]=n+len(src); src.append((a_,b_,u))
        return E[key]
    for f in F[(k>0)&(k<3)&touch[F].any(1)]:
        for i in range(3):
            a,b,c=f[i],f[(i+1)%3],f[(i+2)%3]
            if s[a]!=s[b] and s[a]!=s[c]:
                if s[a]: new+=[[b,c,mid(a,c)],[b,mid(a,c),mid(a,b)]]
                else: new.append([a,mid(a,b),mid(a,c)])
                break
    F=np.vstack([F0,np.array(new,int).reshape(-1,3)]); q=dict(p); S=np.array(src) if src else np.zeros((0,3)); a,b,u=S[:,0].astype(int),S[:,1].astype(int),S[:,2]
    for name,arr in p.items():
        if isinstance(arr,np.ndarray) and name!='F' and len(arr)==n and arr.dtype.kind=='f': sh=(-1,)+(1,)*(arr.ndim-1); q[name]=np.concatenate([arr,arr[a]*(1-u).reshape(sh)+arr[b]*u.reshape(sh)])
    m=len(q['G']); used=np.unique(F); rn=-np.ones(m,int); rn[used]=np.arange(len(used)); q['F']=rn[F]
    for name,arr in list(q.items()):
        if isinstance(arr,np.ndarray) and name!='F' and len(arr)==m: q[name]=arr[used]
    q['W']=q['W']/np.maximum(1e-9,q['W'].sum(1,keepdims=True)); return q
def tonefrom(P,tex,fr,s,names=('body','skin'),lo=-.19,hi=-.07):
    """the skin colour of the forearm, as painted"""
    T=tex['base'].shape[0]; c=[]; k=0
    for p in P:
        if p['name'] not in names: continue
        m=(p['W'][:,[IX['Fore0'+s],IX['Fore1'+s]]].sum(1)>.6); f=p['F'][m[p['F']].all(1)]
        if len(f)<5: continue
        g=p['G'][f].mean(1); t=(g-fr[0])@fr[1]; f=f[(t>lo)&(t<hi)]; u=p['uv'][f].mean(1); y,x=(u[:,1]*T).astype(int).clip(0,T-1),(u[:,0]*T).astype(int).clip(0,T-1); b=tex['mat'][y,x,2]; q=(b>.25)&(b<.62); c.append(tex['base'][y[q],x[q]])
    c=np.vstack(c) if c else np.zeros((0,3)); return np.median(c,0) if len(c)>40 else None
def refit(p,fr,cen,over,log):
    """a band is pressed onto the new shape under it: its own thickness stays"""
    t,th,R=cyl(p['G'],fr,cen); n=40; b=((th+np.pi)/(2*np.pi)*n).astype(int)%n; lo=np.full(n,np.nan); tn=(t-t.min())/max(1e-6,np.ptp(t)); 
    for q in range(n):
        m=(b==q)
        if m.any(): lo[q]=np.percentile(R[m]-0*tn[m],4)
    ok=~np.isnan(lo); g=(np.arange(n)+.5)/n*2*np.pi-np.pi; lo=np.interp(g,np.r_[g[ok]-2*np.pi,g[ok],g[ok]+2*np.pi],np.tile(lo[ok],3)); A_=np.stack([np.ones(n)]+[f(k*g) for k in(1,2,3,4) for f in(np.cos,np.sin)],1); co=np.linalg.lstsq(A_,lo,rcond=None)[0]; R2=R-rad(co,th)+over(t,th); G=uncyl(t,th,R2,fr,cen); return dict(p,G=G,GN=None),float((R2-R).mean())
MZ=np.diag([1.,1.,-1.]); MX=np.diag([-1.,1.,1.])
def q2m(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def fistlocal(h,s):
    """turn of every finger joint against its parent in a closed fist, in the game's own frames"""
    o={}
    for f in FING:
        for i,j in enumerate(('','PIP','DIP')):
            m=q2m(h['L'][f][i])
            if s=='L': C=MZ if f=='Thumb' else MX; m=(MX if i==0 else C)@m@C
            o[f+s+j]=qmat(m)
    return o
def handbind(h,s,pH,H,sf):
    o={}
    for n,i in [('Hand'+s,0)]+[(f+s+j,FI(f,k)) for f in FING for k,j in enumerate(('','PIP','DIP'))]:
        p,R=h['P'][i]*sf,h['R'][i]
        if s=='L': p=p*[-1,1,1]; R=MX@R@(MZ if n.startswith('Thumb') else MX)
        o[n]=(H@p+pH,H@R)
    return o
def lining(ring_o,ring_i,W,col,part,n=48):
    """the inside of a cuff, closed round the wrist"""
    F=[];V=np.vstack([ring_o,(ring_o*.45+ring_i*.55),ring_i]); m=len(ring_o); 
    for k in(0,1):
        a=np.arange(m-1)+k*m; F+=[np.stack([a,a+1,a+m+1],1),np.stack([a,a+m+1,a+m],1)]
    F=np.vstack(F); u=np.tile(np.linspace(0,1,m),3); v=np.repeat([0,.5,1.],m); S=96; uv=np.stack([(3+u*90)/S,(3+v*26)/S],1); N=vn_(V,F); N[m-1::m]=N[::m]=nz(N[m-1::m]+N[::m]); yy,xx,t,w=texels(uv,F,S); f=F[t]; base=np.zeros((S,S,3),np.float32); nrm=base.copy(); mat=base.copy(); vv=(v[f]*w).sum(1); base[yy,xx]=np.array(col)*(1.-.55*vv)[:,None]; nrm[yy,xx]=nz((N[f]*w[...,None]).sum(1)); mat[yy,xx]=np.stack([.55-.45*vv,np.full(len(vv),.75),np.zeros(len(vv))],1); mk=np.zeros((S,S),np.uint8); mk[yy,xx]=1; d,l=cv2.distanceTransformWithLabels((mk==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l.max()+1,np.int64); ii=np.flatnonzero(mk.ravel()); lut[l.ravel()[ii]]=ii; j=lut[l]; im={q:a.reshape(-1,3)[j].reshape(S,S,3) for q,a in(('base',base),('nrm',nrm),('mat',mat))}
    return dict(name=part,X=V,G=V,GN=N,F=F,W=np.tile(W,(len(V),1)),uv=uv,own=im,T=S)
GROW={'windsay':1.05,'tone':1.08,'dachaman':1.08,'tonyt':1.06,'oxmccoy':1.06,'ti':1.03,'souljagp':1.04,'jbiii':1.05,'jory':1.07,'saan':1.05,'ikemidas':1.05,'loukane':1.06,'jay':1.05}
RIGID=('case','dial','bezel','stud')
FEM_=('ti','windsay'); LEATHER={'tonyt':(.0110,.0105,.0107)}; VEIN={'ti':.12,'windsay':.12,'souljagp':.55,'jay':.8,'jbiii':.85,'loukane':.8,'saan':.85,'jory':.8}
def masters(): return dict(M=pickle.load(open('/home/claude/n4/o/handR.pkl','rb')),F=pickle.load(open('/home/claude/n4/o/handRF.pkl','rb')),G=pickle.load(open('/home/claude/n4/o/gloveF.pkl','rb')))
def wrists(name,P,tex,r,mas,log=True,vein=None):
    """P: parts in the game's rest place. returns the parts with new hands, joints of the fingers and the turns of a fist"""
    h,o,B=mas['F' if name in FEM_ else 'M']; out=[p for p in P if not p['name'].startswith(('hand','glove'))]; vein=VEIN.get(name,1.) if vein is None else vein; bind={};fist={}; PALM=float(np.linalg.norm(raw_palm()))
    for s in 'RL':
        fr=frame(r,s); w,a,e1,e2=fr; H=np.array(r['bind']['Hand'+s][1],float).reshape(3,3); arm=[IX['Fore0'+s],IX['Fore1'+s],IX['Hand'+s]]; sf=float(np.linalg.norm(np.array(r['bind']['Middle'+s][0])-w))/PALM*GROW[name]; old=[p for p in P if p['name']=='hand'+s][0]
        tn=tonefrom(P,tex,fr,s); T=tex['base'].shape[0]
        if tn is None or name in SLEEVE: u=old['uv'][old['F']].mean(1); c=tex['base'][(u[:,1]*T).astype(int).clip(0,T-1),(u[:,0]*T).astype(int).clip(0,T-1)]; tn=np.median(c,0)
        tn=np.asarray(tn,float); hp,_=hand(h,B,s,w,H,sf,tn,vein=vein,**(dict(leather=LEATHER[name]) if name in LEATHER else {}))
        if name=='windsay':
            import glove90; G_,e_=mas['G']; gl=[p for p in P if p['name']=='glove'+s][0]; u=gl['uv'][gl['F']].mean(1); c=tex['base'][(u[:,1]*T).astype(int).clip(0,T-1),(u[:,0]*T).astype(int).clip(0,T-1)]; c=np.percentile(c,55,axis=0); log and print('    glove colour',np.round(srgb(c)*255)); hp=[planecut(q,np.ones(len(q['G']),bool),e_[b_['old']]-.0075) for q,b_ in zip(hp,B)]; hp=[q for q in hp if len(q['F'])]+[glove90.wear(G_,s,w,H,sf,c)]
        bind.update(handbind(h,s,w,H,sf)); fist.update(fistlocal(h,s)); HX=np.vstack([p['G'] for p in hp]); hw=np.vstack([p['W'] for p in hp]); off=np.r_[0,np.cumsum([len(p['G']) for p in hp])]; HF=np.vstack([p['F']+q for p,q in zip(hp,off)])
        near=[]; 
        for i,p in enumerate(out):
            if p['name'] in('body','skin','vest','top','pants','shoes') or p['name'].startswith('hem'): continue
            t,_,R=cyl(p['G'],fr); 
            if ((R<.13)&(t>-.14)&(t<.03)).mean()>.6: near.append(i)
        soft=[i for i in near if not out[i]['name'].startswith(RIGID)]; hard=[i for i in near if out[i]['name'].startswith(RIGID)]
        ai=[i for i,p in enumerate(out) if p['name'] in(('body','skin') if name not in SLEEVE else ('body','vest'))]
        A=out[[i for i in ai if ((out[i]['W'][:,arm].sum(1)>.5)&(cyl(out[i]['G'],fr)[0]>-.10)).sum()>20][-1]] if name in SLEEVE or True else None; Ai=[i for i,p in enumerate(out) if p is A][0]
        inn=(A['W'][:,arm].sum(1)>.45); AF=A['F'][inn[A['F']].all(1)]
        if name in SLEEVE:
            ends=[out[i] for i in soft if out[i]['name']=='wrist'+s] or [dict(G=A['G'][np.unique(AF)],F=None)]; tE=float(np.percentile(cyl(ends[0]['G'],fr)[0],97)) if ends[0]['F'] is not None else None
            if tE is None:      # the sleeve itself: the last place where it still goes all the way round
                tt=np.linspace(-.05,.03,33); full=[ringfull(A['G'],AF,fr,q) for q in tt]; tE=float(tt[max([i for i,q in enumerate(full) if q>.985] or [0])])-.002; A2=planecut(A,inn,cyl(A['G'],fr)[0]-tE); out[Ai]=A2; A=A2; inn=(A['W'][:,arm].sum(1)>.45); AF=A['F'][inn[A['F']].all(1)]
            src=ends[0] if ends[0]['F'] is not None else dict(G=A['G'],F=AF); ro=ringat(src['G'],src['F'],fr,tE-.004); 
            c_h,_=ringat(HX,HF,fr,tE-.004); sh=(ro[0]-c_h)*.8      # the hand sits in the middle of the cuff
            t,_,_=cyl(HX,fr); u=1-ss(tE-.005,.045,t); HX=HX+u[:,None]*(sh[0]*e1+sh[1]*e2); tI=max(tE-.030,-.041*sf); ri=ringat(HX,HF,fr,tI); g=np.linspace(-np.pi,np.pi,49); Ro=uncyl(np.full(49,tE-.0045),g,rad(ro[1],g)-.0035,fr,lambda t_:(ro[0][0],ro[0][1])); Ri=uncyl(np.full(49,tI),g,rad(ri[1],g)+.0006,fr,lambda t_:(ri[0][0],ri[0][1])); wq=src['W'] if 'W' in src else A['W']; q=np.abs(cyl(src['G'],fr)[0]-tE)<.02; q&=(wq[:,arm].sum(1)>.4); W_=wq[q].mean(0); i4=np.argsort(-W_)[4:]; W_[i4]=0; W_/=W_.sum(); L=lining(Ro,Ri,W_,[.012,.011,.012] if name!='loukane' else [.014,.012,.012],'lining'+s); v=np.einsum('ij,j->i',L['GN'],a); 
            if v.mean()<0: L['F']=L['F'][:,::-1]; L['GN']=-L['GN']; L['own']['nrm']=-L['own']['nrm']
            out.append(L); log and print('   ',s,'cuff ends at',round(tE*100,1),'cm, wide',round(float(rad(ro[1],g).mean())*100,1),'wrist',round(float(rad(ri[1],g).mean())*100,1))
        else:
            tr=[cyl(out[i]['G'],fr)[0] for i in soft]; k=int(np.argmin([abs(q.mean()+.03) for q in tr])) if name=='jbiii' else 0; lo,hi=(float(tr[k].min()),float(tr[k].max())); tc=max(lo+(.42 if hi-lo<.05 else .30)*(hi-lo),-.036*sf)
            ra=[ringat(A['G'],AF,fr,q) for q in(tc-.10,tc-.05,lo-.004,tc)]; rs=ringat(HX,HF,fr,tc); 
            if ra[3] is None or abs(ra[3][1][0]/ra[2][1][0]-1)>.30: ra[3]=ra[2]
            Ta=(ra[3][1]+rs[1])/2; Ta[0]=min(Ta[0],ra[2][1][0]*1.02); ca=lambda t_:np.array([np.interp(t_,[tc-.10,tc-.05,tc],[ra[0][0][j],ra[1][0][j],ra[3][0][j]]) for j in(0,1)])
            # the arm narrows towards the wrist
            t,th,R=cyl(A['G'],fr,ca); u=ss(tc-.085,tc-.004,t)*ss(.3,.7,A['W'][:,arm].sum(1)); R2=R*(1+u*(rad(Ta,th)/np.maximum(.01,rad(ra[3][1],th))-1)); G=A['G'].copy(); m=u>0; G[m]=uncyl(t[m],th[m],R2[m],fr,(lambda t_:ca(t_))); A=dict(A,G=G); A=planecut(A,A['W'][:,arm].sum(1)>.25,cyl(A['G'],fr)[0]-(tc+.004)); out[Ai]=A; inn=(A['W'][:,arm].sum(1)>.45); AF=A['F'][inn[A['F']].all(1)]
            # the hand's own end takes the same shape
            q0=ringat(HX,HF,fr,.012); cs=lambda t_:np.array([np.interp(t_,[tc-.03,tc,.012,.03],[rs[0][j],rs[0][j],q0[0][j],q0[0][j]]) for j in(0,1)]); t,th,R=cyl(HX,fr,cs); u=1-ss(tc,.018,t); T2=lambda x:rad(Ta,x)-.0006; R2=R*(1+u*(T2(th)/np.maximum(.01,rad(rs[1],th))-1)); m=u>0; d=(ra[3][0]-rs[0]); X2=HX.copy(); X2[m]=uncyl(t[m],th[m],R2[m],fr,cs)+u[m][:,None]*(d[0]*e1+d[1]*e2); HX=X2
            # the bands sit on both
            allt=np.concatenate(tr); ts=np.linspace(allt.min()-.003,allt.max()+.003,11); ru=[]
            for q in ts: v=ringat(A['G'],AF,fr,min(q,tc)) if q<=tc else ringat(HX,HF,fr,q); ru.append(v)
            cen=lambda t_:np.array([np.interp(t_,ts,[v[0][j] for v in ru]) for j in(0,1)]); CO=np.array([v[1] for v in ru]); over=lambda t_,x:rad([np.interp(t_,ts,CO[:,j]) for j in range(CO.shape[1])],x)
            for i in soft:
                p=out[i]; t,th,R=cyl(p['G'],fr,cen); a0,a1=t.min(),t.max(); g=(np.arange(40)+.5)/40*2*np.pi-np.pi; b=((th+np.pi)/(2*np.pi)*40).astype(int)%40; ends=[]
                for m in(t<a0+.4*(a1-a0),t>a0+.6*(a1-a0)):
                    L_=np.array([np.percentile(R[m&(b==q)],6) if (m&(b==q)).sum()>1 else np.nan for q in range(40)]); ok=~np.isnan(L_); L_=np.interp(g,np.r_[g[ok]-2*np.pi,g[ok],g[ok]+2*np.pi],np.tile(L_[ok],3)); A_=np.stack([np.ones(40)]+[f(k_*g) for k_ in(1,2,3,4) for f in(np.cos,np.sin)],1); ends.append(np.linalg.lstsq(A_,L_,rcond=None)[0])
                tn_=np.clip((t-a0-.15*(a1-a0))/(.7*(a1-a0)),0,1); inner=rad(ends[0],th)*(1-tn_)+rad(ends[1],th)*tn_; R2=R-inner+over(t,th)+(.0012 if p['name'].startswith(('bangle','cuff')) else .0006); G=uncyl(t,th,R2,fr,cen); out[i]=dict(p,G=G,GN=vn_(G,p['F'])); log and print('   ',s,p['name'],'moved',round(float((R2-R).mean())*1000,1),'mm')
                for j in hard:
                    c=out[j]['G'].mean(0)[None]; tc_,th_,R_=cyl(c,fr,cen)
                    if a0-.02<tc_[0]<a1+.02: d_=float(over(tc_,th_)[0]-(rad(ends[0],th_)[0]+rad(ends[1],th_)[0])/2); v=np.cos(th_[0])*e1+np.sin(th_[0])*e2; out[j]=dict(out[j],G=out[j]['G']+v*d_)
            log and print('   ',s,'cut',round(tc*100,1),'arm',round(ra[3][1][0]*100,1),'hand',round(rs[1][0]*100,1),'size',round(sf,2),'tone',np.round(srgb(tn)*255))
        for p,i in zip(hp,range(len(hp))): p['G']=p['X']=HX[off[i]:off[i+1]]
        # nothing of the hand's end shows above the band
        if name not in SLEEVE: hp=[planecut(p,np.ones(len(p['G']),bool),-(cyl(p['G'],fr)[0]-(tc-.006))) for p in hp]
        else: hp=[planecut(p,np.ones(len(p['G']),bool),-(cyl(p['G'],fr)[0]-(tE-.040))) for p in hp]
        for p in hp: p['GN']=vn_(p['G'],p['F'])
        out+=hp
    return out,bind,fist
_PALM=None
def raw_palm():
    global _PALM
    if _PALM is None: h=raw('ike'); _PALM=h['P'][FI('Middle',0)]
    return _PALM
def ringfull(X,F,fr,t0,n=180):
    """how much of the way round a limb is covered at one place"""
    w,a,e1,e2=fr; h=(X-w)@a-t0; T=F[(h[F].min(1)<0)&(h[F].max(1)>0)]
    if not len(T): return 0
    S=[[] for _ in T]
    for i in range(3):
        j=(i+1)%3; A,B=T[:,i],T[:,j]; m=np.flatnonzero((h[A]<0)!=(h[B]<0)); u=h[A[m]]/(h[A[m]]-h[B[m]]); q=X[A[m]]*(1-u)[:,None]+X[B[m]]*u[:,None]-w
        for k,p in zip(m,q): S[k].append((p@e1,p@e2))
    S=np.array([q for q in S if len(q)==2]); c=S.reshape(-1,2); c=np.array([(np.percentile(c[:,k],2)+np.percentile(c[:,k],98))/2 for k in(0,1)]); th=np.arctan2(S[...,1]-c[1],S[...,0]-c[0]); cov=np.zeros(n,bool)
    for a0,a1 in th:
        d=(a1-a0+np.pi)%(2*np.pi)-np.pi; q=a0+np.linspace(0,1,max(2,int(abs(d)/(2*np.pi)*n*3)))*d; cov[((q+np.pi)/(2*np.pi)*n).astype(int)%n]=True
    return cov.mean()
