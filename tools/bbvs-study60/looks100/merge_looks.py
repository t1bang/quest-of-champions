# merge_looks.py : the thirteen earlier looks and the new ones in one folder for the build
import json,os,glob
A='/home/claude/w90/'; B='/home/claude/x100/w100/'; O='/home/claude/x100/lookall/'; os.makedirs(O,exist_ok=True)
for f in glob.glob(O+'*'): os.remove(f)
L=json.load(open(A+'list.json')); N=json.load(open(B+'list.json')); L.update(N)
for d,l in((A,json.load(open(A+'list.json'))),(B,N)):
    for e in l.values():
        for n in[e['bin'],*e['hi'],*e['lo']]:
            if not os.path.exists(O+n): os.symlink(d+n,O+n)
json.dump(L,open(O+'list.json','w')); print(len(L),'looks,',', '.join(N),'new')
