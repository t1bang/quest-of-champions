import gzip,json,struct,numpy as np
def load(p):
    b=open(p,'rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b; mg,n=struct.unpack('<4sI',b[:8]); h=json.loads(b[8:8+n]); base=8+n; a={}
    for nm,ty,size,off,by in h['tab']: x=np.frombuffer(b[base+off:base+off+by],dtype=ty).copy(); a[nm]=x.reshape(-1,size) if size>1 else x
    return mg,h,a
def save(p,mg,h,a):
    off=0; tab=[]
    for nm,ty,size,_,_ in h['tab']: x=a[nm]; off=(off+3)&~3; tab.append([nm,str(x.dtype),int(x.shape[1]) if x.ndim>1 else 1,off,int(x.nbytes)]); off+=x.nbytes
    h=dict(h); h['tab']=tab; j=json.dumps(h,separators=(',',':')).encode(); j+=b' '*((4-len(j)%4)%4); out=bytearray(struct.pack('<4sI',mg,len(j))+j); base=len(out)
    for t in tab: out+=b'\0'*(base+t[3]-len(out)); out+=np.ascontiguousarray(a[t[0]]).tobytes()
    open(p,'wb').write(gzip.compress(bytes(out),9,mtime=0))
