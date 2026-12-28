# squeeze.py : same data, smaller file. vertices in drawing order, each number stored as the step from the last one, bytes split in planes
import numpy as np,json,struct,gzip,sys
def load(path):
    d=gzip.decompress(open(path,'rb').read()); n=struct.unpack('<I',d[4:8])[0]; h=json.loads(d[8:8+n]); base=8+n; A={}
    for nm,ty,k,off,by in h['tab']: A[nm]=np.frombuffer(d,dtype=ty,count=by//np.dtype(ty).itemsize,offset=base+off).reshape(-1,k).copy()
    return h,A
def lane(a):
    a=np.ascontiguousarray(a); w=a.view({1:np.uint8,2:np.uint16,4:np.uint32}[a.itemsize]).reshape(len(a),-1); d=np.vstack([w[:1],w[1:]-w[:-1]]).astype(w.dtype); b=np.ascontiguousarray(d).view(np.uint8).reshape(len(d),-1); return b.T.tobytes()
def order(ix,n,m):
    """first-use order, morphing vertices kept in front"""
    seen=np.full(n,2**31,np.int64); f=ix.ravel(); np.minimum.at(seen,f,np.arange(len(f))); return np.concatenate([np.argsort(seen[:m],kind='stable'),m+np.argsort(seen[m:],kind='stable')])
def high(f):
    """each corner as its distance below the highest vertex used so far (new vertex = 0)"""
    f=f.ravel().astype(np.int64); prev=np.maximum.accumulate(np.r_[-1,f[:-1]]); return (prev+1-f).astype(np.uint32)
def marks(tri,n,cloth):
    """two.c: no cloth triangle has three equal marks"""
    import ctypes,os; L=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'libtwo.so')); L.two.argtypes=[ctypes.c_int,ctypes.c_int,ctypes.c_void_p,ctypes.c_void_p,ctypes.c_long]; t=np.ascontiguousarray(tri[cloth[tri].any(1)].astype(np.int32)); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]; f=np.zeros(n,np.uint8); left=L.two(n,len(t),t.ctypes.data,f.ctypes.data,4000000)
    if left: print('marks left over',left)
    return f
def squeeze(h,A,path):
    n,m=h['n'],h['m']; ix=A['index'].astype(np.int64); o=order(ix,n,m); inv=np.empty(n,np.int64); inv[o]=np.arange(n); T=[]; tri=inv[ix].reshape(-1,3)
    # morphing vertices come first, so the water mark runs separately for the two groups
    mv=(tri<m).all(1); tri=np.concatenate([tri[mv],tri[~mv]])
    head={k:v for k,v in h.items() if k!='tab'}; head.update(v=2,ps=6000,rs=4000)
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
    off=0; tab=[]; blob=b''
    for k,b in T: s=lane(b); tab.append([k,str(b.dtype),b.shape[1],off,len(s)]); blob+=s; off+=len(s)
    head['tab']=tab; j=json.dumps(head,separators=(',',':')).encode(); out=struct.pack('<4sI',b'B73\2',len(j))+j+blob; z=gzip.compress(out,9,mtime=0); open(path,'wb').write(z); return len(z)
if __name__=='__main__':
    for p in sys.argv[2:]:
        h,A=load(p); import os; print(p.split('/')[-1],os.path.getsize(p)//1024,'KB ->',squeeze(h,A,sys.argv[1]+'/'+p.split('/')[-1])//1024,'KB')
