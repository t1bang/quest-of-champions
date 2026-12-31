# try90.py id .. : new hands on a fighter, drawn in the poses of the sheet without packing anything
from wrist90 import *
import hv
def setsof(P,tex):
    o=[]
    a=[p for p in P if 'own' not in p]
    T_=[np.asarray(tex[q],np.float32) for q in('base','nrm','mat')] if a else None      # one copy for all parts
    for p in a: j=np.argsort(-p['W'],1)[:,:4]; w=np.take_along_axis(p['W'],j,1); o.append(dict(name=p['name'],X=p['G'],uv=p['uv'],j=j,w=w/w.sum(1,keepdims=True),F=p['F'],tex=T_))
    if a:
        m=[mips(t) for t in o[0]['tex']]
        for q in o: q['mip']=m
    return o+drawset([p for p in P if 'own' in p])
def jointsof(hd,bind):
    h1=json.loads(json.dumps(hd))
    for n,(q,R) in bind.items(): h1['bind'][n]=[list(np.asarray(q,float)),list(np.asarray(R,float).ravel())]
    return h1
if __name__=='__main__':
    mas=masters(); os.makedirs('/tmp/m90/w',exist_ok=True)
    for n in sys.argv[1:]:
        print(n); k,d,r=body(n); P,bind,fist=wrists(n,d['parts'],d['tex'],r,mas); hd,st=load('/home/claude/w88',n); h1=jointsof(hd,bind); ds=setsof(P,d['tex']); ps=pose(n,'body 0'); dq=rebind(ps['dq'],hd,h1,closed(fist)); a=hv.fists(n,h1,ds+[st[1]],dq,ps['m'],S=430,dist=.50); s=ps['s']; b=look(ds+[st[1]],dq,ps['m'],s['p'],s['l'],s['f'],480,860); g=pose(n,'guard 14'); dg=rebind(g['dq'],hd,h1,closed(fist)); s=g['s']; c=look(ds+[st[1]],dg,g['m'],s['p'],s['l'],s['f'],480,860); cv2.imwrite(f'/tmp/m90/w/{n}.jpg',np.hstack([a,b,c]),[cv2.IMWRITE_JPEG_QUALITY,90])
