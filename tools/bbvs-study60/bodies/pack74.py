# pack74.py : one file per fighter with body, head and the light copies used for shadows and reflections.
# usage: pack74.py <raw bakes> <heads_hi.pkl> <heads_lo.pkl> <out> [ids]
#   out/<id>.hi  head and light copies for computers, used together with body-<id>-*.bin (same vertex order: both come from squeeze.order)
#   out/<id>.lo  the whole fighter in one smaller file for phones
import sys,os,json,struct,gzip,pickle,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from squeeze import load,lane,order,high,marks
import lod
FIX={('klazik',0)}                       # his glasses are cut out by vertex number later on
def ear(p):
    a=p['at']; P=a['position'][0]; R=a['props'][0]; K=a['pigment'][0].astype(float)
    m=(R==[1,1,0,0]).all(1)&(np.abs(P[:,0])>.52)&(P[:,1]<.32)&(P[:,1]>-.6)&(P[:,2]<.3)&(P[:,2]>-.6)&(K[:,0]>K[:,2]*1.4)
    if m.sum()<=60: return None
    lo=P[m].min(0); hi=P[m].max(0); return [round(float(x),5) for x in((lo[1]+hi[1])/2,(lo[2]+hi[2])/2,(hi[1]-lo[1])/2,(hi[2]-lo[2])/2)]
def flesh(h,A):
    k=A['info73'][:,0]; c=A['tint73'][k==1][:,:3].astype(int); q=(c[:,0]<<16)|(c[:,1]<<8)|c[:,2]; u,n=np.unique(q,return_counts=True); b=int(u[n.argmax()]); return [b>>16&255,b>>8&255,b&255] if n.max()>80 else None
def pack(i,h,A,parts,low,path,phone):
    n,m=h['n'],h['m']; tri=A['index'].astype(np.int64).reshape(-1,3); T=[]; J={k:v for k,v in h.items() if k!='tab'}
    nt=len(tri); far=lod.body(h,A,5200,lite=True)
    if phone:
        tri=lod.body(h,A,min(nt,max(22000,nt*.30))); allv=np.unique(np.concatenate([tri.ravel(),far.ravel()])); u=allv; inv=np.full(n,-1,np.int64); inv[u]=np.arange(len(u)); m2=int((u<m).sum())
        A={k:(a.reshape(m,2,4)[u[:m2]].reshape(-1,4) if k.startswith('morph') else a if k in('index','imgb','imgf') else a[u]) for k,a in A.items()}; tri=inv[tri]; far=inv[far]; n,m=len(u),m2
    J.update(v=3,ps=6000,rs=4000,n=n,m=m,t=len(tri))
    if phone:
        o=order(np.concatenate([tri.ravel(),far.ravel()]),n,m); inv=np.empty(n,np.int64); inv[o]=np.arange(n); tri=inv[tri]; far=inv[far]
        mv=(tri<m).all(1); tri=np.concatenate([tri[mv],tri[~mv]])
        for k,a in A.items():
            if k=='index': c=high(tri); b=(c.astype(np.uint16) if c.max()<65536 else c).reshape(-1,3)
            elif k.startswith('img'): b=a
            elif k.startswith('morph'):
                b=a.reshape(m,2,4)[o[:m]].reshape(m,8).astype(int); b[:,:3]=np.round(b[:,:3]/2)*2; b[:,3]=np.round(b[:,3]/6)*6; b[:,4:7]=np.round(b[:,4:7]/4)*4; b[:,7]=0; b=np.clip(b,-126,126).astype(np.int8)
            else:
                b=a[o]
                if k=='info73': b=b.copy(); b[:,3]=marks(tri,n,np.isin(b[:,0],(2,4,8)))
                if k=='position': c=b.astype(int); b=np.concatenate([np.round(c[:,:3]*6000/12000),np.round(c[:,3:]/64)*64],1).astype(np.int16)
                if k=='rest73': b=np.round(b.astype(int)[:,:3]*4000/12000).astype(np.int16)
            T.append((k,b))
    else:
        J={'v':3,'id':i}; o=order(tri.ravel(),n,m); inv=np.empty(n,np.int64); inv[o]=np.arange(n); far=inv[far]
    T.append(('lod',far.astype(np.uint16 if n<65536 else np.uint32)))
    hd=[]; stat=[len(tri),len(far)]
    for j,p in enumerate(parts):
        at=p['at']; t=p['ix'].astype(np.int64).reshape(-1,3); N=len(at['position'][0]); fix=(i,p['k']) in FIX; c=len(t)
        f=lod.head(p,{0:260,1:900,2:0,3:1300}[p['k']],lite=True) if p['k']!=2 else np.zeros((0,3),np.int64)
        if phone and not fix and p['k']!=2: t=lod.head(p,{0:c*.62,1:c*.62,3:min(c*.6,9500)}[p['k']])
        if fix: o2=np.arange(N)
        else:
            u=np.unique(np.concatenate([t.ravel(),f.ravel()])); s=np.full(N,2**31,np.int64); q=np.concatenate([t.ravel(),f.ravel()]); np.minimum.at(s,q,np.arange(len(q))); o2=np.argsort(s,kind='stable')[:len(u)]
        inv=np.full(N,-1,np.int64); inv[o2]=np.arange(len(o2)); t=inv[t]; f=inv[f]
        P=at['position'][0][o2]; s=float(np.abs(P).max())/32000; q={'k':p['k'],'s':s,'n':len(o2),'at':[]}
        T.append((f'h{j}.position',np.round(P/s).astype(np.int16)))
        for nm,(a,z) in at.items():
            if nm=='position' or not a.any(): continue
            T.append((f'h{j}.{nm}',a[o2])); q['at'].append([nm,a.shape[1],int(z)])
        c=high(t) if not fix else t.ravel(); T.append((f'h{j}.ix',c.astype(np.uint16).reshape(-1,3))); q['raw']=int(fix)
        if len(f): T.append((f'h{j}.lod',f.astype(np.uint16)))
        hd.append(q); stat+=[len(t),len(f)]
    J['hd']=hd; J['low']=low; J['ear']=ear(parts[0]); J['fl']=flesh(h,A)
    off=0; tab=[]; blob=b''; size={}
    for k,b in T: s=lane(b); tab.append([k,str(b.dtype),b.shape[1],off,len(s)]); blob+=s; off+=len(s); g=k.split('.')[0][:2] if k[0]=='h' and '.' in k else 'morph' if k.startswith('morph') else k; size[g]=size.get(g,0)+len(gzip.compress(s,6))
    J['tab']=tab; j=json.dumps(J,separators=(',',':')).encode(); out=struct.pack('<4sI',b'B73\3',len(j))+j+blob; z=gzip.compress(out,9,mtime=0); open(path,'wb').write(z); return len(z),n,stat,size
if __name__=='__main__':
    raw,hi,lo,out=sys.argv[1:5]; HI=pickle.load(open(hi,'rb')); LO=pickle.load(open(lo,'rb')); ids=sys.argv[5].split(',') if len(sys.argv)>5 else sorted(HI); os.makedirs(out,exist_ok=True); S=[0,0]
    for i in ids:
        h,A=load(f'{raw}/{i}.b73'); a=pack(i,h,A,HI[i]['parts'],HI[i]['low'],f'{out}/{i}.hi',False); b=pack(i,h,A,LO[i]['parts'],LO[i]['low'],f'{out}/{i}.lo',True); S[0]+=a[0]; S[1]+=b[0]
        print(i,'hi',a[0]//1024,'KB',a[1],a[2],'| lo',b[0]//1024,'KB',b[1],b[2],flush=True)
        if len(ids)<4: print('   hi',{k:v//1024 for k,v in a[3].items()}); print('   lo',{k:v//1024 for k,v in b[3].items()})
    print('total MB',round(S[0]/1048576,1),round(S[1]/1048576,1))
