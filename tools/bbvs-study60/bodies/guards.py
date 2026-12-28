# guards.py : dump every fighter's own guard stance (root-local bone matrices) in one page
import sys,os,json; sys.path.insert(0,'/home/claude/rig'); os.chdir('/home/claude/rig')
import rig; rig.HOOK=rig.HOOK.replace('window.BB={','window.BB={I6:I6,Fs:Fs,')
from core72v import *
g=Cine('tone','oxmccoy',6,5,200,200); g.js(CAM72); g.js(open('hero72.js').read()); g.begin('tone','oxmccoy',5); g.step(60,33.3); g.js("()=>{HX.calm();HX.tidy()}")
JS='''()=>{const f=BB.f[0],T=BB.THREE,o={};f.root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(f.root.matrixWorld).invert();for(const b of f.skinMesh.skeleton.bones){const m=new T.Matrix4().multiplyMatrices(inv,b.matrixWorld);o[b.name]=[Array.from(m.elements).map(v=>+v.toFixed(4)),b.quaternion.toArray().map(v=>+v.toFixed(4)),b.position.toArray().map(v=>+v.toFixed(4)),b.parent?.name||'']}return o}'''
P={}
for id in g.js("()=>BB.ln.map(a=>a.id)"):
    g.js("id=>{BB.I6(BB.f[0],BB.Fs.get(id));HX.calm();HX.at(0,0,.2);HX.at(1,9,-6)}",id); g.step(45,16.667); P[id]=g.js(JS)
json.dump(P,open('/home/claude/w73/guards.json','w')); g.close(); print(len(P))
