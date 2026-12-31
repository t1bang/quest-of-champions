import pickle,os,sys,numpy as np
sys.path[:0]=['/home/claude/n3/m4','/home/claude/n1/py']
O='/home/claude/n1/out/'; O2='/home/claude/n2/old/'
B={'tone':('bos',O),'dachaman':('dachaman',O2),'tonyt':('tny',O),'oxmccoy':('oxb',O2),'windsay':('kir',O),'ti':('tib',O),'souljagp':('gpb',O),'jbiii':('jbb',O),'jory':('jor',O),'saan':('saa',O),'ikemidas':('ike',O),'loukane':('lou',O),'jay':('jay',O)}
if __name__=='__main__':
    for n,(k,o) in B.items():
        d=pickle.load(open(o+k+'_fin.pkl','rb')); print(n,[(p['name'],len(p['X']),len(p['F'])) for p in d['parts']],'tex',{a:b.shape for a,b in d['tex'].items()},'used',round(float(d['tex']['have'].mean()),2),[a for a in d['parts'][0]])
