# fan_pack.py outdir : people + moves -> crowd-<hash>.bin, crowd-<hash>.webp (computers) and a smaller picture for phones
import sys,json,gzip,hashlib,io,numpy as np,meshoptimizer as mo,os; from PIL import Image
LOW='/home/claude/x100/crowd/low/'; OUT=sys.argv[1]; WHO=['m1','m2','m3','m4','m5','m6','f1','f2','f3','f4','f5','f6']; C=320; GX,GY=4,3; W,H=GX*C,GY*C; HH=H+H//2
M=np.load('/home/claude/x100/crowd/moves.npz'); buf=bytearray(); head={'p':[],'m':{},'n':len(M['S'])}
def add(a): 
    while len(buf)%4: buf.append(0)
    o=len(buf); buf.extend(a.tobytes()); return o
pic=np.zeros((HH,W,3),np.uint8); pos=lambda a:np.clip(np.round(a*15000),-32767,32767).astype('<i2')
for k,n in enumerate(WHO):
    z=np.load(LOW+n+'.npz'); X,N,uv,I,w=z['X'].astype(np.float32),z['N'],z['uv'],z['I'].astype(np.uint32),z['W']; im=z['im']; cx,cy=k%GX,k//GX
    ix=I.ravel().copy(); d=np.zeros_like(ix); mo.optimize_vertex_cache(d,ix,len(ix),len(X)); ix=d.copy(); far=np.zeros_like(ix); m=mo.simplify(far,ix,X,target_index_count=3*560,target_error=.06); far=far[:m]; d=np.zeros_like(far); mo.optimize_vertex_cache(d,far,len(far),len(X)); far=d
    # vertices in the order they are used
    o,first=np.unique(np.concatenate([far,ix]),return_index=True); order=o[np.argsort(first)]; re=np.full(len(X),-1,np.int64); re[order]=np.arange(len(order)); X,N,uv,w=X[order],N[order],uv[order],w[order]; ix=re[ix]; far=re[far]; nf=int(far.max())+1
    j=np.argsort(-w,1)[:,:3]; ww=np.take_along_axis(w,j,1); ww/=ww.sum(1,keepdims=True); b=np.round(ww*255).astype(int); b[:,0]+=255-b.sum(1); g=np.column_stack([(cx+uv[:,0])*C/W,(cy+uv[:,1])*C/HH])
    pic[cy*C:(cy+1)*C,cx*C:(cx+1)*C]=im[...,:3]; msk=np.asarray(Image.fromarray(im[...,3]).resize((C//2,C//2),Image.BOX)); pic[H+cy*C//2:H+(cy+1)*C//2,cx*C//2:(cx+1)*C//2]=msk[...,None]
    head['p'].append(dict(id=n,v=len(X),vf=nf,i=len(ix),f=len(far),J=add(pos(z['J'])),X=add(pos(X)),N=add(np.round(N*127).astype('i1')),U=add(np.round(g*65535).astype('<u2')),j=add(j.astype('u1')),w=add(b.astype('u1')),I=add(ix.astype('<u2')),F=add(far.astype('<u2')))); print(n,len(X),nf,len(ix)//3,len(far)//3)
S=M['S']; 
# xyz of each turn, stored as steps between frames, joint by joint: packs far smaller
q=np.round(S[...,:3]*8191).astype(np.int32).transpose(1,2,0).reshape(66,-1); p=np.round(M['P']*8191).astype(np.int32).T; a=np.concatenate([q,p]); d=np.ascontiguousarray(np.diff(a,axis=1,prepend=0).astype('<i2')); lo=(d.view('u1').reshape(*d.shape,2)[...,0]); hi=d.view('u1').reshape(*d.shape,2)[...,1]; head['S']=add(np.ascontiguousarray(lo)); head['T']=add(np.ascontiguousarray(hi))
for i,n in enumerate(M['names']): head['m'][str(n)]=[int(M['at'][i]),int(M['at'][i+1]-M['at'][i]),int(M['loop'][i])]
hj=json.dumps(head,separators=(',',':')).encode(); hj+=b' '*(-len(hj)%4); raw=np.uint32(len(hj)).tobytes()+hj+bytes(buf); gz=gzip.compress(raw,9,mtime=0); L={}
def save(n,b,e):
    f=f'{n}-{hashlib.sha256(b).hexdigest()[:10]}.{e}'; open(os.path.join(OUT,f),'wb').write(b); return f
for f in os.listdir(OUT):
    if f.startswith('crowd-'): os.unlink(os.path.join(OUT,f))
L['bin']=save('crowd',gz,'bin')
for k,s,ql in (('hi',1,82),('lo',.5,80)):
    im=Image.fromarray(pic); im=im if s==1 else im.resize((int(W*s),int(HH*s)),Image.LANCZOS); b=io.BytesIO(); im.save(b,'WEBP',quality=ql,method=6); L[k]=save('crowd',b.getvalue(),'webp')
json.dump(L,open(os.path.join(OUT,'list.json'),'w')); print(L,{k:os.path.getsize(os.path.join(OUT,v))//1024 for k,v in L.items()},'KB raw',len(raw)//1024)
