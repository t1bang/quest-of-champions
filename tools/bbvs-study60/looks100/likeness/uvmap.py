import json,numpy as np; from fitB import *; import fitA_put as FA
e=Ed(); e.do('button:no-thanks'); e.js("async()=>{const L=await import('/photo.js'); window.__mp=await L.mapsOf(async u=>await (await fetch(u)).arrayBuffer());}")
for sex,n in(('male','jbooth'),('female','aelo')):
    FA.put(e,n)
    r=json.loads(e.js("""()=>{const C=__C(),B=C.parts[0],map=__mp[C.sex]; const b=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}; return JSON.stringify({t:map.t,w:map.w,uv:b(B.uv),idx:b(B.idx),ti:b(B.ti),V0:b(B.V0),rv:b(B.rv),mats:B.mats,groups:B.groups});}"""))
    A=lambda k,t:np.frombuffer(base64.b64decode(r[k]),t); uv=A('uv',np.float32).reshape(-1,2); idx=A('idx',np.uint32).reshape(-1,3); ti=A('ti',np.uint32).reshape(-1,3); T=np.array(r['t']); W=np.array(r['w']); look={tuple(sorted(x)):i for i,x in enumerate(ti.tolist())}; U=np.zeros((len(T),2)); miss=0
    for k,(t,w) in enumerate(zip(T,W)):
        i=look.get(tuple(sorted(t.tolist())))
        if i is None: miss+=1; U[k]=np.nan; continue
        o=[list(ti[i]).index(v) for v in t]; U[k]=(uv[idx[i][o]]*w[:,None]).sum(0)
    g=r['groups']; print(sex,'missing',miss,'uv range',np.nanmin(U[:468],0),np.nanmax(U[:468],0),r['mats'],g); np.savez(f'uv_{sex}.npz',U=U,T=T,W=W,uv=uv,idx=idx,ti=ti,V0=A('V0',np.float32).reshape(-1,3))
e.close()
