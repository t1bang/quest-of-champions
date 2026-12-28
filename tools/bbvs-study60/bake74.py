#!/usr/bin/env python3
"""bake74.py : skeletons and rig numbers of all fighters, taken from finished fighters in the game (tools: ser.js + t_dump.py). usage: bake74.py out.js dump.json [dump.json ...]"""
import json,re,sys
D={}
for f in sys.argv[2:]: D.update(json.load(open(f)))
F='Thumb Index Middle Ring Pinky'.split()
N=['Pelvis','Lumbar','Thorax','Chest','Neck','Head','Hair','HairMid','HairTip']; P={'Pelvis':None,'Lumbar':'Pelvis','Thorax':'Lumbar','Chest':'Thorax','Neck':'Chest','Head':'Neck','Hair':'Head','HairMid':'Hair','HairTip':'HairMid'}
def add(n,p): N.append(n); P[n]=p
for s in 'RL':
    add('Clavicle'+s,'Chest'); add('Shoulder'+s,'Clavicle'+s); add('Forearm'+s,'Shoulder'+s); add('Hand'+s,'Forearm'+s)
    for f in 'Pinky Ring Middle Index Thumb'.split(): add(f+s,'Hand'+s); add(f+s+'PIP',f+s); add(f+s+'DIP',f+s+'PIP')
    add('Twist'+s,'Forearm'+s)
for s in 'RL': add('Thigh'+s,'Pelvis'); add('Shin'+s,'Thigh'+s); add('Ankle'+s,'Shin'+s); add('Toe'+s,'Ankle'+s)
nb=len(N); u=lambda v:round(v*1e6); out={}
for i,d in sorted(D.items()):
    B={b[0]:b for b in d['bones']}; names=[b[0] for b in d['bones']]
    if i=='tone': B.update(Hair=B['Loc01_Root'],HairMid=B['Loc01_Bend'],HairTip=B['Loc01_Tip'])
    pos=[]
    for n in N:
        b=B[n]; q=names[b[1]] if b[1]>=0 else None; q={'Loc01_Root':'Hair','Loc01_Bend':'HairMid'}.get(q,q); assert q==P[n],(i,n,q,P[n]); assert len(b)<4 or not b[3] and not (len(b)>4 and b[4]),(i,n); pos+=[u(x) for x in b[2]]
    fr=d['top']['frameRig']; L=d['top']['legs']; h=B['HandR'][5]; h2=B['HandL'][5]; assert h.get('release')==h2.get('release') and h.get('splay')==h2.get('splay')
    hu=B['Head'][6] if len(B['Head'])>6 and B['Head'][6] else {}
    o={'s':d['scale'],'p':pos,'r':[fr['waist'],fr['chest'],fr['face'],fr['drive']],'b':[L[0]['ball'],L[1]['ball']]}
    if 'release' in h: o['h']=[h['release'],h['splay']]
    if hu.get('rise'): o['u']=hu['rise']
    if hu.get('earSocket'): o['e']=hu['earSocket']['$v']
    c=(B['Chest'][5] or {}).get('necklace') if len(B['Chest'])>5 else None
    if c:
        o['c']=[[u(x) for x in n['rest']['$v']] for n in c['nodes']]; o['k']=[c.get('response'),c.get('swing59'),1 if c.get('fitted') else 0]
        for j in range(1,6): assert [u(x) for x in B[f'Chain{j}'][2]]==o['c'][j]
    out[i]=o
s='const BAKE74='+json.dumps({'n':N,'p':[N.index(P[n]) if P[n] else -1 for n in N],'f':out},separators=(',',':'))+';\n'
open(sys.argv[1],'w').write(s); import zlib; print(len(out),'fighters',nb,'bones',len(s)//1024,'KB, packed',len(zlib.compress(s.encode(),9))//1024,'KB')
