# pit77.py k : arms that rest against the ribs in the pictures come out of the sculpt welded to them. cut the web open below the armpit, close both sides
import sys; sys.path[:0]=['/home/claude/n3/m4']
from bod77 import *
import shutil
PIT={('gpb','L'):dict(low=20),('gpb','R'):dict(low=20),('jbb','L'):dict(rings=10,hold=.0004),('jbb','R'):dict(rings=10,hold=.0004),('tib','L'):dict(rings=9,hold=.0005),('tib','R'):dict(rings=9,hold=.0005)}      # (k,'L'): dict(ya=.., x=.., slope=..) where the automatic numbers are not good enough
def gaps(k,A):
    """where the background first shows between arm and ribs, seen from front and back"""
    o={}
    for s,sg in(('L',1),('R',-1)):
        q=[]
        for v in('front','back'):
            m=cv2.imread(f'{RF}{k}_{v}.png',-1)[...,3]>128; S=len(m); by=np.where(m.any(1))[0].max()
            for row in range(int(by-A['Shoulder'+s][1]*1000),int(by-A['Hip'+s][1]*1000)):
                l=m[row] if (sg==1)==(v=='front') else m[row,::-1]; d=np.diff(np.r_[0,l[S//2:].astype(int),0]); on=np.where(d==1)[0]; off=np.where(d==-1)[0]
                if len(on)>1 and on[1]-off[0]>=2: q.append((v,(off[0]+on[1])/2/1000,(by-row)/1000)); break
        o[s]=q
    return o
def split(X,F,W,sg,p,yb,ya,slope,arm,mid=False):
    """X,F,W with an open slit between arm and ribs from yb up to ya. returns also the two border lines"""
    N=vnorm(X,F); f=(X[:,0]*sg-(p+slope*(X[:,1]-yb)))/np.hypot(1,slope); nx=N[:,0]*sg; low=X[:,1]<yb-.002
    f=np.where((nx>.55)&(f<.030)&(X[:,1]<ya),np.minimum(f,-.0015),f); f=np.where((nx<-.55)&(f>-.030)&(X[:,1]<ya),np.maximum(f,.0015),f); f=np.where(low,np.where(arm>.5,.05,-.05),f); f=f if mid else np.where(X[:,0]*sg<.02,-.05,f); f=np.where(X[:,1]>ya+.045,np.where(f>0,.05,-.05),f)
    f=np.where(np.abs(f)<2e-4,2e-4*np.where(f<0,-1,1),f); n=len(X)
    XT,FT,(It,Jt,Tt),eT=isocut(X,F,f); XA,FA,(Ia,Ja,Ta),eA=isocut(X,F,-f)
    kt={(min(a,b),max(a,b)):n+i for i,(a,b) in enumerate(zip(It,Jt))}; m=np.arange(len(XA)); extra=len(XT); X2=[XT]; W2=[np.vstack([W,W[It]*(1-Tt)[:,None]+W[Jt]*Tt[:,None]])]; add=[]
    for i,(a,b) in enumerate(zip(Ia,Ja)):
        j=kt[(min(a,b),max(a,b))]; y=XA[n+i,1]
        if y>=ya: m[n+i]=j
        else: m[n+i]=extra+len(add); add.append(j)
    if not len(add): return X,F,W,None,None
    X2=np.vstack([XT,XT[add]]); W2=np.vstack([W2[0],W2[0][add]]); FA2=m[FA]; eA2=m[eA]; F2=np.vstack([FT,FA2]); side=np.zeros(len(X2),int); side[np.unique(FA2)]=1; dup={extra+i:j for i,j in enumerate(add)}
    sl=lambda e,new:e[(X2[e][:,:,1]<ya).any(1)]; pick=lambda L:max(L,key=lambda q:len(q[0]))[0]; lA=np.array(pick(chains(sl(eA2,1)))); 
    # other spots where the arm touched: closed rings get a lid on both sides, loose ends are healed
    main=set(lA.tolist()); back=np.arange(len(X2)); rings_=[]; seen=set(main)
    for l,cl_ in chains(eA2[np.isin(eA2,list(dup)).all(1)]) if len(eA2) else []:
        l=[int(v) for v in l]
        hit=main&set(l)
        if mid and not cl_ and len(l)>=5: print('      open second line of',len(l),'touches the first at',[l.index(v) for v in hit],'ends apart',round(float(np.linalg.norm(X2[l[0]]-X2[l[-1]])),4),'y',X2[l][:,1].min().round(3),X2[l][:,1].max().round(3))
        if mid and not cl_ and len(l)>=5 and not (main&set(l[1:-1])): rings_.append(l); seen.update(l); continue
        if hit: continue
        if cl_ and len(l)>=4: rings_.append(l); seen.update(l)
    for v,j in dup.items():
        if v not in seen: back[v]=j
    F2=back[F2]; lT=np.array([dup.get(v,v) for v in lA]); lids=[]
    for l in rings_:
        for side_,sg_ in((l,1),([dup[v] for v in l],-1)):
            c=X2[side_].mean(0); m_=len(X2); X2=np.vstack([X2,c]); W2=np.vstack([W2,W2[side_].mean(0)]); f=np.r_[f,0.] if len(f)<m_ else f; K=np.array([[side_[q],side_[(q+1)%len(side_)],m_] for q in range(len(side_))]); nn=np.cross(X2[K[:,1]]-X2[K[:,0]],X2[K[:,2]]-X2[K[:,0]]).sum(0); K=K if nn[0]*sg*(-sg_)>0 else K[:,::-1]; F2=np.vstack([F2,K]); lids.append((m_,sg_))
    rings_ and print('      second contact closed',len(rings_),'rings of',[len(l) for l in rings_])
    ff=np.full(len(X2),0.); ff[:len(f)]=f; armv_=np.zeros(len(X2),bool); [armv_.__setitem__(l,True) for l in rings_]; [armv_.__setitem__(m_,sg_>0) for m_,sg_ in lids]; ff[armv_]=.01; [ff.__setitem__([dup[v] for v in l],-.01) for l in rings_]; [ff.__setitem__(m_,-.01) for m_,sg_ in lids if sg_<0]
    return X2,F2,W2,lA,lT,ff
def lens(X,line,crease,M,flip):
    """a fan of rows between the border line and the crease, both with the same ends"""
    n=len(line); c0=crease; L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X[line],axis=0),axis=1))]; u=L/L[-1]; g=np.linspace(0,1,len(c0)); C=np.stack([np.interp(u,g,c0[:,i]) for i in range(3)],1); P=[X[line]]
    for m in range(1,M): a=m/M; P.append(X[line]*(1-a)+C*a)
    return P,C,u
def unweb(k,X,F,W,log=True,M=6):
    r=fighter(k); A=r['A']; G=gaps(k,A); info={}; free=np.zeros(len(X),bool); aside=np.zeros(len(X),bool); X0,W0=r['X0'],r['W0']; a0=W0[:,ARM].sum(1)
    for s,sg in(('L',1),('R',-1)):
        g=G[s]; c=PIT.get((k,s),{})
        if not g and 'x' not in c: log and print('   ',s,'no gap seen'); continue
        p=c.get('x',np.mean([q[1] for q in g])); yb=c.get('yb',np.mean([q[2] for q in g])); ya=c.get('ya',A['Shoulder'+s][1]-.046); 
        if ya-yb<.012: log and print('   ',s,'nothing welded, gap up to',round(yb,3),'armpit',round(ya,3)); continue
        arm=W[:,ARM].sum(1); r_=split(X,F,W,sg,p,yb,ya,c.get('slope',0.),arm); 
        if r_[3] is None: log and print('   ',s,'no web'); continue
        n0=len(X); X2,F2,W2,lA,lT,f=r_; fr=np.zeros(len(X2),bool); fr[:len(free)]=free
        # both lines run from the front of the armpit to its back
        for q in(lA,lT):
            if X2[q[0],2]<X2[q[-1],2]: q[:]=q[::-1].copy()
        if lA[0]!=lT[0] or lA[-1]!=lT[-1]: log and print('   ',s,'line ends differ',X2[lA[[0,-1]]].round(3).tolist(),X2[lT[[0,-1]]].round(3).tolist())
        a,b=X2[lT[0]],X2[lT[-1]]; t=np.linspace(0,1,15)[:,None]; cr=a*(1-t)+b*t; cr[:,1]+=(4*t*(1-t))[:,0]*c.get('dome',.014); base=len(X2); nT=len(lT); Lt=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X2[lT],axis=0),axis=1))]; g_=np.linspace(0,1,15); 
        # crease corners: as many as the ribs' line has
        uT=Lt/Lt[-1]; Cc=np.stack([np.interp(uT,g_,cr[:,i]) for i in range(3)],1); newX=[Cc[1:-1]]; idC=np.r_[lT[0],base+np.arange(nT-2),lT[-1]]; cnt=base+nT-2; FF=[F2]
        for line,sign in((lT,1),(lA,-1)):
            L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X2[line],axis=0),axis=1))]; u=L_/L_[-1]; n=len(line); rows=[np.array(line)]
            for m in range(1,M):
                w=m/M; Q=X2[line]*(1-w)+np.stack([np.interp(u,uT,Cc[:,i]) for i in range(3)],1)*w; ids=np.r_[line[0],cnt+np.arange(n-2),line[-1]]; newX.append(Q[1:-1]); cnt+=n-2; rows.append(ids)
            K=[]
            for m in range(M-1):
                for i in range(n-1): p0,p1,q0,q1=rows[m][i],rows[m][i+1],rows[m+1][i],rows[m+1][i+1]; K+=[[p0,p1,q1],[p0,q1,q0]]
            # last strip: to the shared crease, whose corners sit at other shares of the way
            i=j=0; last=rows[M-1]
            while i<n-1 or j<nT-1:
                if j==nT-1 or (i<n-1 and u[i+1]<=uT[j+1]): K.append([last[i],last[i+1],idC[j]]); i+=1
                else: K.append([last[i],idC[j+1],idC[j]]); j+=1
            K=np.array(K); K=K[(K[:,0]!=K[:,1])&(K[:,1]!=K[:,2])&(K[:,0]!=K[:,2])]; Xt=np.vstack([X2]+newX); nn=np.cross(Xt[K[:,1]]-Xt[K[:,0]],Xt[K[:,2]]-Xt[K[:,0]]).sum(0); K=K if nn[0]*sg*sign>0 else K[:,::-1]; FF.append(K)
        X3=np.vstack([X2]+newX); F3=np.vstack(FF); new=np.arange(base,len(X3)); W3=np.zeros((len(X3),W.shape[1])); W3[:base]=W2; sideA=np.zeros(len(X3),bool); sideA[np.unique(F3[np.concatenate([np.zeros(len(F2)-0,bool),np.zeros(len(FF[1]),bool),np.ones(len(FF[2]),bool)])])]=True; sideA[idC]=False; armv=np.zeros(len(X3),bool); armv[np.unique(FF[2])]=True; armv[lA]=True
        # weights below the armpit: an arm is an arm, ribs are ribs
        fa=np.r_[f,np.zeros(len(X3)-len(f))]; isA=np.zeros(len(X3),bool); isA[:len(f)]=f>0; isA[armv]=True; isA[lT]=False; isA[idC]=False; near=(X3[:,0]*sg>.04)&(X3[:,1]>yb-.05)&(X3[:,1]<ya+.012); ta=cKDTree(X0[a0>.85]); tt=cKDTree(X0[(a0<.12)&(X0[:,1]<ya+.03)]); wa=W0[a0>.85]; wt=W0[(a0<.12)&(X0[:,1]<ya+.03)]; blend=np.clip((ya+.012-X3[:,1])/.022,0,1); 
        for sel,tr,tab in((near&isA,ta,wa),(near&~isA,tt,wt)): d,j=tr.query(X3[sel],k=4); q=1/(d+.002); q/=q.sum(1,keepdims=True); Z=(tab[j]*q[...,None]).sum(1); b_=blend[sel][:,None]; own=W3[sel]; own=np.where(own.sum(1,keepdims=True)>.5,own,Z); W3[sel]=own*(1-b_)+Z*b_
        ci=idC[1:-1]; W3[ci]=.5*(W3[ci]+(wa[ta.query(X3[ci])[1]]+wt[tt.query(X3[ci])[1]])/2)
        _,Am,_=lap(F3,len(X3)); reg=grow(F3,len(X3),np.isin(np.arange(len(X3)),np.r_[new,lA,lT]),3); 
        for _ in range(8): Z=.5*W3+.5*(Am@W3); W3[reg]=Z[reg]
        W3/=np.maximum(1e-6,W3.sum(1,keepdims=True))
        # rounded, and a little apart
        n_=np.array([sg*1.,0,0]); Y=X3.copy(); off=c.get('apart',.0035); inner=np.setdiff1d(new,idC); Y[inner]+=np.where(isA[inner],1,-1)[:,None]*n_*off; Y[lA[1:-1]]+=n_*off*.7; Y[lT[1:-1]]-=n_*off*.7
        fre=np.zeros(len(X3),bool); fre[new]=True; fre[lA]=fre[lT]=True; f0=fre; fre=grow(F3,len(X3),f0,c.get('rings',6)); so=np.where(np.isin(np.arange(len(X3)),new),c.get('hold',.0012),c.get('hold2',.0012))
        if c.get('low'): lw=X3[:,1]<ya-.028; fre|=grow(F3,len(X3),f0,c['low'])&(X3[:,1]<ya-.022)&(X3[:,1]>yb-.05); so=np.where(lw,1e-5,so)      # lower down nothing holds the leftover fin of the web
        Y=fair(Y,F3,fre,soft=so); X,F,W=Y,F3,W3; free=np.zeros(len(X),bool); free[:len(fr)]|=fr; free|=fre; as2=np.zeros(len(X),bool); as2[:len(aside)]=aside; as2|=isA&(X3[:,1]<ya+.004)&(X3[:,0]*sg>.02); aside=as2; info[s]=(p,yb,ya); log and print('   ',s,'armpit opened from',round(yb,3),'to',round(ya,3),'at x',round(p,3),'corners',len(lA),len(lT),'new',len(new))
    return X,F,W,free,aside
def run(k):
    f=f'{O}{k}_t1.npz'; b=f'{O}{k}_t1web.npz'; d=dict(np.load(f)); 
    if 'opened' in d: d=dict(np.load(b))
    else: shutil.copy(f,b)
    X,F,W,free,aside=unweb(k,d['X'],d['F'].astype(int),d['W']); d.update(X=X,F=F,W=W,opened=np.ones(1),hidden=free,armside=aside); np.savez(f,**d); print(k,'mesh',len(X),len(F))
if __name__=='__main__': [run(k) for k in sys.argv[1:]]
