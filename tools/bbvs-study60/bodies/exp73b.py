# exp73b.py outdir [ids] : like exp73 but every part carries pid; parts table (bone,kind,garment,stage,verts,bbox) saved too
import sys,os,base64,json,time,re,numpy as np
sys.path.insert(0,'/home/claude/rig'); os.chdir('/home/claude/rig')
import rig
rig.HOOK=rig.HOOK.replace('window.BB={','window.BB={I6:I6,Fs:Fs,')
src=open('/home/claude/rig/rig.py').read()
STAGES=[('zb(i,t,p),Sb(s,t,d);','zb(i,t,p),__tg(f,"torso"),Sb(s,t,d),__tg(f,"hips");'),('kb(k,H,t,x,p),yb(z,t,x,p);','kb(k,H,t,x,p),__tg(f,"arm"),yb(z,t,x,p),__tg(f,"hand");'),('Fb(y,X,t,x,d),$s(y,0,3),Mb(L,t,x);','Fb(y,X,t,x,d),__tg(f,"leg"),$s(y,0,3),Mb(L,t,x),__tg(f,"shoe");'),
 ('pP(f,A),A.id!=="tone"&&tC(','__tg(f,"kit"),pP(f,A),__tg(f,"pP"),A.id!=="tone"&&tC('),('for(let x of h)uC(x,A);','__tg(f,"tC");for(let x of h)uC(x,A);__tg(f,"uC");'),('for(let x of u)EC(x.f);for(let x of u)JP(x,A,Uf);BP(','__tg(f,"WP");for(let x of u)EC(x.f);__tg(f,"EC");for(let x of u)JP(x,A,Uf);__tg(f,"JP");BP('),
 ('sculptPair(A,l,g,u,a,P);upper09(A,i,u);dress51(A,i,u);','__tg(f,"BPtw");sculptPair(A,l,g,u,a,P);__tg(f,"sculptPair");upper09(A,i,u);__tg(f,"upper09");dress51(A,i,u);__tg(f,"dress51");'),
 ('lower16(A,s,h);body54(A,i,u,h,l,a);silhouette54(A,l,u,h);forge60(','__tg(f,"badge51");lower16(A,s,h);__tg(f,"lower16");body54(A,i,u,h,l,a);__tg(f,"body54");silhouette54(A,l,u,h);__tg(f,"silh54");forge60('),
 ('let D=CP(f,P,Rb,Ub&&n&&!C);','__tg(f,"forge");let D=CP(f,P,Rb,Ub&&n&&!C);'),
 ('M.setAttribute("surface",new wt(H,4))','M.setAttribute("surface",new wt(H,4)),M.setAttribute("pid",new wt(new Float32Array(k).fill(__pid(M,u)),1))')]
TG='''window.__parts=[];window.__pid=(M,u)=>{const p=M.attributes.position;M.computeBoundingBox();const b=M.boundingBox,c=M.attributes.color;let m=[0,0,0];for(let i=0;i<c.count;i++){m[0]+=c.getX(i);m[1]+=c.getY(i);m[2]+=c.getZ(i)}window.__parts.push([u.name,M.userData.surface,M.userData.garment||0,M.userData.stage||'?',p.count,b.min.toArray().concat(b.max.toArray()).map(v=>+v.toFixed(3)),m.map(v=>+(v/c.count).toFixed(3))]);return window.__parts.length-1};window.__tg=(r,n)=>r.traverse(o=>{if(o.parts)for(const g of o.parts)g.userData.stage??=n});'''
def patch(b):
    for a,c in STAGES:
        n=b.count(a)
        if n!=1: print('ANCHOR',n,a[:50]); continue
        b=b.replace(a,c)
    return b
# monkeypatch route: wrap open().read() result through patch
import types
class R2(rig.Rig): pass
_src=src.replace("b=open(GAME+r.request.url.split('/')[-1].split('?')[0]).read()","b=PATCH(open(GAME+r.request.url.split('/')[-1].split('?')[0]).read())"); ns=dict(__name__='rig2',PATCH=patch); exec(compile(_src,'rig2','exec'),ns); ns['HOOK']=rig.HOOK; ns['INIT']=TG+ns['INIT']
out=sys.argv[1]; os.makedirs(out,exist_ok=True); r=ns['Rig'](480,270)
ids=sys.argv[2].split(',') if len(sys.argv)>2 else r.js('()=>BB.ln.map(a=>a.id)'); print(len(ids),r.log[:3])
JS='''id=>{const A=BB.Fs.get(id),f=BB.f[0],t0=Date.now();window.__parts=[];BB.I6(f,A);const parts=window.__parts;const m=f.skinMesh,g=m.geometry,b=a=>{let u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
 const o={attrs:{},parts};for(const k in g.attributes){const a=g.attributes[k];o.attrs[k]=[b(a.array),a.array.constructor.name,a.itemSize,a.normalized]}
 o.index=[b(g.index.array),g.index.array.constructor.name];o.extra=(f.garments51||[]).map(e=>[e.name,b(e.geometry.index.array),e.geometry.index.array.constructor.name]);f.root.updateMatrixWorld(true);
 o.bones=m.skeleton.bones.map(x=>({n:x.name,p:x.parent?.name||'',pos:x.position.toArray(),q:x.quaternion.toArray()}));o.inv=m.skeleton.boneInverses.map(x=>Array.from(x.elements));o.scale=f.root.scale.toArray();
 o.prof={id:A.id,name:A.name,build:A.build,height:A.height,female:!!A.female,motion:A.motion,color:A.color};o.ms=Date.now()-t0;return o}'''
D={'Float32Array':np.float32,'Uint16Array':np.uint16,'Uint32Array':np.uint32,'Uint8Array':np.uint8,'Int8Array':np.int8,'Int16Array':np.int16,'Uint8ClampedArray':np.uint8}
for id in ids:
    t=time.time(); o=r.js(JS,id); z={}
    for k,(b,ty,n,nm) in o['attrs'].items(): z['a_'+k]=np.frombuffer(base64.b64decode(b),D[ty]).reshape(-1,n)
    z['index']=np.frombuffer(base64.b64decode(o['index'][0]),D[o['index'][1]]).reshape(-1,3); z['inv']=np.array(o['inv'])
    for i,(nm,b,ty) in enumerate(o['extra']): z['extra_'+nm]=np.frombuffer(base64.b64decode(b),D[ty]).reshape(-1,3)
    np.savez(f'{out}/{id}.npz',**z); json.dump({k:o[k] for k in('bones','scale','prof','parts','ms')},open(f'{out}/{id}.json','w'))
    print(id,len(z['a_position']),len(z['index']),[e[0] for e in o['extra']],'parts',len(o['parts']),round(time.time()-t,1),flush=True)
print(r.log[:5]); r.close()
