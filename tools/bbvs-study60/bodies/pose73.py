# pose73.py id out.json : dump root-local bone matrices through many moves
import sys,os,json; sys.path.insert(0,'/home/claude/rig'); os.chdir('/home/claude/rig')
from core72v import *
id,out=sys.argv[1],'/home/claude/w73/'+sys.argv[2]; foe='oxmccoy' if id!='oxmccoy' else 'tone'
g=Cine(id,foe,6,5,200,200); g.js(CAM72); g.js(open('hero72.js').read()); g.begin(id,foe,5); g.step(60,33.3)
JS='''()=>{const f=BB.f[0],T=BB.THREE,o={};f.root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(f.root.matrixWorld).invert();for(const b of f.skinMesh.skeleton.bones){const m=new T.Matrix4().multiplyMatrices(inv,b.matrixWorld);o[b.name]=[Array.from(m.elements).map(v=>+v.toFixed(5)),b.quaternion.toArray().map(v=>+v.toFixed(5)),b.position.toArray().map(v=>+v.toFixed(5)),b.parent?.name||'']}return o}'''
P={}
P['guard']=g.js(JS)
for k,ts in (('j',(5,9)),('k',(8,14)),('u',(8,13)),('i',(9,16)),('o',(9,15)),('q',(10,20)),('command',(12,20)),('signature',(12,24)),('t',(12,24)),('l',(12,))):
    try: r=g.js("k=>{try{return HX.say(0,k)??1}catch(e){return 'ERR '+e.message}}",k)
    except Exception as e: r=str(e)[:80]
    n=0
    for t in ts: g.step(t-n,16.667); n=t; P[f'{k}{t}']=g.js(JS)
    print(k,r); g.step(70,16.667)
json.dump(P,open(out,'w')); g.close()
