# side101.py out.json [pairs..] : where head and arms are during the close-up before a big power, for both sides, and the best place for the camera
import os,sys,json; os.environ.setdefault('SITE','/home/claude/rig/site100'); import mv76; from mv76 import *; import numpy as np
sys.path[:0]=['/home/claude/x100/py']; out=sys.argv[1]; R=json.load(open(out)) if os.path.exists(out) else {}
GET=r"""w=>{const f=BB.f[w],V=BB.THREE.Vector3,Q=BB.THREE.Quaternion,B=n=>BB.l66.bone(f,n).getWorldPosition(new V()).toArray(),q=BB.l66.bone(f,'Head').getWorldQuaternion(new Q());return {t:f.att?f.att.time:-1,k:f.att?f.att.key:'',yaw:f.yaw,root:[f.x,f.y,f.z],h:B('Head'),c:B('Chest'),n:B('Neck'),l:['L','R'].map(s=>['Thigh','Shin','Ankle','Toe'].map(n=>B(n+s))),q:q.toArray(),a:['L','R'].map(s=>['Shoulder','Forearm','Hand'].map(n=>B(n+s)).concat([new V(0,-.17,0).applyQuaternion(BB.l66.bone(f,'Hand'+s).getWorldQuaternion(new Q())).add(BB.l66.bone(f,'Hand'+s).getWorldPosition(new V())).toArray()]))}}"""
def go(a,b):
    g=stage(a,b,2,160,120,5); g.js(IDLE); g.step(150,16.667)
    for w in(0,1):
        k=(a,b)[w]; g.js("()=>{window.__shot=null;for(const f of BB.f){f.hp=f.max||1000;f.stun=0;f.ko=0;f.flow=3;f.att=null}}"); g.js(PUT,[2.0,0,0]); g.step(60,16.667); g.js(PUT,[2.0,0,0]); g.step(6,16.667); g.js("w=>{BB.f[w].flow=3;BB.go(BB.f[w],'t')}",w); F=[]
        for n in range(36): g.step(1,16.667); F.append(g.js(GET,w))
        R[f'{k}:{w}']=F
    print(a,b,[x[:120] for x in g.log if 'PAGE' in x][:2],flush=True); g.close(); json.dump(R,open(out,'w'))
if __name__=='__main__':
    P=[p.split(',') for p in sys.argv[2:]]
    for a,b in P: go(a,b)
