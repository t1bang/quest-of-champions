# pack90.py name .. : packs a fighter with the second pass. the packers of the first look are used as they are, with three places changed
import sys,os; sys.path[:0]=['/home/claude/n4','/home/claude/n3/m4']
os.environ.setdefault('LOOKOUT','/home/claude/w90/'); OUT=os.environ['LOOKOUT']
import polish90,re
def patched(path,name,subs):
    s=open(path).read()
    for a,b in subs: assert s.count(a)==1,(name,s.count(a),a[:60]); s=s.replace(a,b)
    import types; m=types.ModuleType(name); m.__file__=path; m.__dict__['polish90']=polish90; sys.modules[name]=m; exec(compile(s,path,'exec'),m.__dict__); return m
BIND=("for n,(p,R3) in r['bind'].items()}","for n,(p,R3) in {**r['bind'],**BO['bind']}.items()}")
P75=patched('/home/claude/n1/py/pack75.py','pack75',[("    P=d['parts']; X=np.vstack([p['G'] for p in P]);","    h=polish90.heads(k,h); P=d['parts']; P,d['tex'],BO=polish90.body(ID[k],P,d['tex'],r); X=np.vstack([p['G'] for p in P]);"),BIND,("head=dict(v=1,id=id_,","head=dict(v=1,fist=BO['fist'],knuckle=BO['knuckle'],id=id_,"),("O+k+'_fin.pkl'","O4+k+'_fin.pkl'"),("O+PAIR[k]+'_fin.pkl'","O4+PAIR[k]+'_fin.pkl'"),("OUT='/home/claude/w75/'; os.makedirs(OUT,exist_ok=True)","OUT=os.environ['LOOKOUT']; O4='/home/claude/n2/old/'"),("    P=[skirt(p) if p['name']=='skin' and k in BAND else p for p in h['parts']];","    P=[polish90.neckgrid(skirt,p) if p['name']=='skin' and k in BAND else p for p in h['parts']];"),("    for i,p in enumerate(P):\n        if p['name'] in('skin','mouth'): s=slice(off[i],off[i+1]); W[s]=carry(","    polish90.neckrows(P,off,Xb,N,uv,h)\n    for i,p in enumerate(P):\n        if p['name'] in('skin','mouth'): s=slice(off[i],off[i+1]); W[s]=carry(")])
P77=patched('/home/claude/n3/m4/pack77.py','pack77',[("    X=np.vstack([p['G'] for p in P]); N=np.vstack([p['GN'] for p in P]); uv=","    P,d['tex'],BO=polish90.body(id_,P,d['tex'],r); X=np.vstack([p['G'] for p in P]); N=np.vstack([p['GN'] for p in P]); uv="),("bs=[p for p in d['parts'] if p['name']=='skin'][0]","bs=polish90.neckskin([p for p in d['parts'] if p['name']=='skin'][0])"),BIND,("head=dict(v=1,id=id_,","head=dict(v=1,fist=BO['fist'],knuckle=BO['knuckle'],id=id_,"),("    G=r['togame'](Xb,W); GN=r['tonormal'](N,W); gs=","    G=polish90.neckfit(r['togame'](Xb,W),P,off); GN=r['tonormal'](N,W); gs="),("    hi=textures(d['tex'],id_+'-bh',2048,(66,74,70))","    polish90.necktone(H_['tex'],G,P,off)\n    hi=textures(d['tex'],id_+'-bh',2048,(66,74,70))")])
OLD={'dachaman':'dachaman','oxmccoy':'oxb'}; NEW={v:k for k,v in P77.ID.items()}; BEARD={'bos':.30,'gpb':.40,'lou':.40,'jay':.25}
def pack(n): P75.pack(OLD[n]) if n in OLD else P77.pack(NEW[n],beard=BEARD.get(NEW[n],False))
if __name__=='__main__':
    for n in sys.argv[1:]: print('==',n,flush=True); pack(n)
