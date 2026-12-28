import sys,os,base64,json,numpy as np; sys.path.insert(0,'/home/claude/rig'); os.chdir('/home/claude/rig')
import rig; rig.HOOK=rig.HOOK.replace('window.BB={','window.BB={I6:I6,Fs:Fs,'); r=rig.Rig(480,270)
JS='''id=>{const f=BB.f[0];BB.I6(f,BB.Fs.get(id));f.root.updateMatrixWorld(true);const T=BB.THREE,inv=new T.Matrix4().copy(f.root.matrixWorld).invert(),out=[];const b=a=>{let u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
f.head.traverse(o=>{if(o.isMesh&&o!==f.skinMesh){const g=o.geometry,m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);out.push({n:o.name||o.parent?.name,vis:o.visible,m:Array.from(m.elements),rs:o.material.uniforms?.rigScale?.value??1,z:g.attributes.props?b(new Float32Array(g.attributes.props.array)):null,p:b(new Float32Array(g.attributes.position.array)),i:g.index?b(new Uint32Array(g.index.array)):null,attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,a.itemSize])),pig:g.attributes.pigment?b(new Float32Array(g.attributes.pigment.array)):null,pn:g.attributes.pigment?.itemSize})}});return out}'''
os.makedirs('/home/claude/w73/heads',exist_ok=True)
ids=sys.argv[1].split(',') if len(sys.argv)>1 else r.js('()=>BB.ln.map(a=>a.id)')
for id in ids:
    o=r.js(JS,id); z={}; 
    for k,e in enumerate(o):
        P=np.frombuffer(base64.b64decode(e['p']),np.float32).reshape(-1,3); M=np.array(e['m']).reshape(4,4).T; P=(P*e['rs'])@M[:3,:3].T+M[:3,3]; z[f'p{k}']=P; z[f'i{k}']=np.frombuffer(base64.b64decode(e['i']),np.uint32).reshape(-1,3) if e['i'] else np.arange(len(P)).reshape(-1,3)
        z[f'rs{k}']=np.array(e['rs'])
        if e['z']: z[f'k{k}']=np.frombuffer(base64.b64decode(e['z']),np.float32).reshape(-1,4)
        if e['pig']: z[f'c{k}']=np.frombuffer(base64.b64decode(e['pig']),np.float32).reshape(-1,e['pn'])
    np.savez(f'/home/claude/w73/heads/{id}.npz',**z)
    if id in ids[:3]: print(id,[(e['n'],e['vis'],len(z[f'p{k}']),z[f'p{k}'].min(0).round(2).tolist(),z[f'p{k}'].max(0).round(2).tolist(),e['attrs']) for k,e in enumerate(o)])
r.close()
