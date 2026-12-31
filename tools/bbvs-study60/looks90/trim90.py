# trim90.py : ragged corners at open edges (collars, lapels) are taken off. what is narrower than two widths r and sticks out goes, everything else stays as it is
import numpy as np,scipy.sparse as sp
from scipy.sparse.csgraph import dijkstra,connected_components
def weld(G): _,i=np.unique(np.round(G,5),axis=0,return_inverse=True); return i.ravel()
def opened(F):
    e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,c=np.unique(e,axis=0,return_counts=True); return u[c==1]
def finer(Y,F,op):
    """every face in four. the first corners keep their numbers. op: open edges, handed on"""
    n=len(Y); e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); es=np.sort(e,1); u,inv=np.unique(es,axis=0,return_inverse=True); inv=inv.ravel(); m=n+inv.reshape(3,-1).T; Y2=np.vstack([Y,Y[u].mean(1)]); a,b,c=F.T; F2=np.vstack([np.stack([a,m[:,0],m[:,2]],1),np.stack([m[:,0],b,m[:,1]],1),np.stack([m[:,2],m[:,1],c],1),m])
    k=u[:,0].astype(np.int64)*n+u[:,1]; ko=op[:,0].astype(np.int64)*n+op[:,1]; j=np.searchsorted(k,ko); ok=(j<len(k)); ok[ok]=k[j[ok]]==ko[ok]; q=n+j[ok]; return Y2,F2,np.sort(np.vstack([np.stack([op[ok,0],q],1),np.stack([op[ok,1],q],1)]),1)
def spikes(G,F,near,r=.010,times=2,much=1.5,big=.0024,log=None):
    """value at every corner: above 0 goes. near: corners that may be looked at"""
    w=weld(G); nw=w.max()+1; Yw=np.zeros((nw,3)); Yw[w]=G; Fw=w[F]; Fw=Fw[(Fw[:,0]!=Fw[:,1])&(Fw[:,1]!=Fw[:,2])&(Fw[:,0]!=Fw[:,2])]; op=opened(Fw); nr=np.zeros(nw,bool); nr[w[near]]=True; wide=nr.copy()
    for _ in range(4): t=wide[Fw].any(1); wide[Fw[t].ravel()]=True
    Fs=Fw[wide[Fw].all(1)]; u=np.unique(Fs); rn=-np.ones(nw,int); rn[u]=np.arange(len(u)); Y,Fq=Yw[u],rn[Fs]; op=op[(rn[op]>=0).all(1)]; op=np.sort(rn[op],1); n0=len(u)
    for _ in range(times): Y,Fq,op=finer(Y,Fq,op)
    e=np.unique(np.sort(np.vstack([Fq[:,[0,1]],Fq[:,[1,2]],Fq[:,[2,0]]]),1),axis=0); l=np.linalg.norm(Y[e[:,0]]-Y[e[:,1]],axis=1)+1e-9; n=len(Y); g=sp.coo_matrix((np.r_[l,l],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); b=np.unique(op)
    if not len(b): return np.full(len(G),-1.)
    db=dijkstra(g,indices=b,min_only=True); core=np.flatnonzero(~(db<r))
    if not len(core): return np.full(len(G),-1.)
    dc=dijkstra(g,indices=core,min_only=True); v=np.where(np.isfinite(dc),dc,.05)-much*r; vw=np.full(nw,-1.); vw[u]=v[:n0]; vw[~nr]=-1.
    # only small things go, a big narrow band (a strap, a collar rib) is meant to be there
    go=(vw[Fw]>0).any(1)
    if go.any():
        fi=np.flatnonzero(go); fe=np.vstack([Fw[fi][:,[0,1]],Fw[fi][:,[1,2]]]); _,lab=connected_components(sp.coo_matrix((np.ones(len(fe)),(fe[:,0],fe[:,1])),shape=(nw,nw)),directed=False); la=lab[Fw[fi][:,0]]; ar=.5*np.linalg.norm(np.cross(Yw[Fw[fi][:,1]]-Yw[Fw[fi][:,0]],Yw[Fw[fi][:,2]]-Yw[Fw[fi][:,0]]),axis=1); s=np.bincount(la,ar); keep=s[la]>big; vw[np.unique(Fw[fi][keep])]=-1.
        if log is not None: log.append((int((s>0).sum()),(s[(s>0)&(s<=big)]*1e4).round(1).tolist()[:30],(s[s>big]*1e4).round(1).tolist()))
    return vw[w]
def horns(G,F,pick,rho=.035,share=.42,rounds=14,times=1,much=.0030,log=None):
    """horns of a sheet with two sides, closed at its rim: round their tips there is far less cloth than round any other place. eaten away from the tip until the edge is wide again. returns faces that stay"""
    w=weld(G); nw=w.max()+1; Yw=np.zeros((nw,3)); Yw[w]=G; pk=np.zeros(nw,bool); pk[w[pick]]=True; Fw=w[F]; stay=np.ones(len(F),bool); flat=np.pi*rho**2; gone=0
    for it in range(rounds):
        wide=pk.copy(); f0=np.flatnonzero(stay)
        c=Yw[pk]; from_=np.zeros(nw,bool)
        from scipy.spatial import cKDTree
        dn=cKDTree(c).query(Yw)[0]; from_=dn<rho*1.3; fs=f0[from_[Fw[f0]].all(1)]; u=np.unique(Fw[fs]); rn=-np.ones(nw,int); rn[u]=np.arange(len(u)); Y,Fq=Yw[u],rn[Fw[fs]]; n0=len(u); op=np.zeros((0,2),int)
        for _ in range(times): Y,Fq,op=finer(Y,Fq,op)
        e=np.unique(np.sort(np.vstack([Fq[:,[0,1]],Fq[:,[1,2]],Fq[:,[2,0]]]),1),axis=0); l=np.linalg.norm(Y[e[:,0]]-Y[e[:,1]],axis=1)+1e-9; n=len(Y); g=sp.coo_matrix((np.r_[l,l],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); fa=.5*np.linalg.norm(np.cross(Y[Fq[:,1]]-Y[Fq[:,0]],Y[Fq[:,2]]-Y[Fq[:,0]]),axis=1); va=np.zeros(n); [np.add.at(va,Fq[:,q],fa/3) for q in range(3)]
        t=np.flatnonzero(pk[u]); A=np.zeros(len(t))
        for a in range(0,len(t),256): d=dijkstra(g,indices=t[a:a+256],limit=rho*1.08); A[a:a+256]=(np.isfinite(d)*va[None]).sum(1)
        low=np.zeros(nw,bool); low[u[t[A<share*flat]]]=True; bad=f0[low[Fw[f0]].sum(1)>=2]
        if not len(bad): break
        stay[bad]=False; gone+=len(bad)
        # crumbs that hang on nothing any more
        f1=np.flatnonzero(stay&from_[Fw].any(1)); fe=np.vstack([Fw[f1][:,[0,1]],Fw[f1][:,[1,2]]]); _,lab=connected_components(sp.coo_matrix((np.ones(len(fe)),(fe[:,0],fe[:,1])),shape=(nw,nw)),directed=False); ct=np.bincount(lab[Fw[f1][:,0]]); cr=ct[lab[Fw[f1][:,0]]]<14; stay[f1[cr]]=False
    if log is not None: log.append((it,gone))
    return stay
HORNS={'dachaman':[((.107,.004,.064),.036),((-.112,-.006,.078),.036),((.127,.004,.026),.020),((-.142,-.004,.040),.016),((.080,.054,-.084),.014)]}
def pickof(p,tex):
    """corners that are cloth or leather of the jacket"""
    at_=lambda t:t[np.clip((p['uv'][:,1]*t.shape[0]).astype(int),0,t.shape[0]-1),np.clip((p['uv'][:,0]*t.shape[1]).astype(int),0,t.shape[1]-1)]; T=p['own'] if 'own' in p else tex; col=at_(T['base']); mt=at_(T['mat']); return (mt[:,2]<.25)&~(col[:,2]>col[:,0]*1.5+.03)
def valat(G,c,balls): return np.max([R-np.linalg.norm(G-c-np.array(q),axis=1) for q,R in balls],0)
def horned(name,P,tex,r,log=True):
    """the torn tips of the lapels go"""
    if name not in HORNS: return P,tex
    from wrist90 import planecut
    c=np.array(r['bind']['Neck'][0],float); o=[]
    for p in P:
        if p['name'] in('body','top') or p['name'][:3]=='pit':
            pk=pickof(p,tex); v=np.where(pk,valat(p['G'],c,HORNS[name]),-1.); b0=len(p['F'])
            if (v>0).any():
                p=planecut(p,np.ones(len(v),bool),v); w=weld(p['G']); fe=np.vstack([w[p['F']][:,[0,1]],w[p['F']][:,[1,2]]]); _,lab=connected_components(sp.coo_matrix((np.ones(len(fe)),(fe[:,0],fe[:,1])),shape=(w.max()+1,)*2),directed=False); l=lab[w[p['F'][:,0]]]; ct=np.bincount(l); k=~((ct[l]<30)&(np.linalg.norm(p['G'][p['F']].mean(1)-c,axis=1)<.24)); p=dict(p,F=p['F'][k]); log and print('    torn tips of',p['name'],'faces',b0,'->',len(p['F']))
        o.append(p)
    return o,tex
if __name__=='__main__':
    import sys; sys.path.insert(0,'/home/claude/n4')
    from armlook import *
    rows=[]
    for n in sys.argv[1:]:
        h,o=load('/home/claude/w90',n); B=o[0]; c=np.array(h['bind']['Neck'][0]); G=B['X'].astype(float); pk=pickof(dict(uv=B['uv']),dict(base=B['tex'][0],mat=B['tex'][2])); v=np.where(pk,valat(G,c,HORNS[n]),-1.); F0=B['F']; st=(v[F0]>0).sum(1)<2; print(n,'faces gone',int((~st).sum()))
        for t in range(2):
            B['F']=F0 if t==0 else F0[st]; row=[]
            for y,u in((10,.0),(45,.1),(-45,.1),(80,.3),(-80,.3)): row+=ring3(n,h,o,'Neck',400,.7,[u],[y],'body 0')
            rows.append(np.hstack(row))
    cv2.imwrite('/tmp/m90/f.jpg',np.vstack(rows),[cv2.IMWRITE_JPEG_QUALITY,86])
