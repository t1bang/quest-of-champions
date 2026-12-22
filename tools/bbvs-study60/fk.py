import numpy as np,glob,os,re,sys
def load(path,fps=60):
    L=open(path).read().split('\n'); J=[];st=[];i=0;par=None;ch=0
    while 'MOTION' not in L[i]:
        w=L[i].split()
        if w and w[0] in('ROOT','JOINT','End'):
            J.append(dict(n=w[1] if w[0]!='End' else J[st[-1]]['n']+'_end',p=st[-1] if st else -1,o=None,c=None)); 
        elif w and w[0]=='{': st.append(len(J)-1)
        elif w and w[0]=='}': st.pop()
        elif w and w[0]=='OFFSET': J[st[-1]]['o']=np.array(list(map(float,w[1:4])))
        elif w and w[0]=='CHANNELS': J[st[-1]]['c']=(ch,w[2:]); ch+=int(w[1])
        i+=1
    n=int(L[i+1].split()[1]); ft=float(L[i+2].split()[2])
    D=np.array([list(map(float,l.split())) for l in L[i+3:i+3+n] if l.strip()])
    rest=D[0]; step=max(1,round(1/ft/fps)); D=np.vstack([rest,D[1::step]])
    def R(ax,a):
        a=np.radians(a);c,s=np.cos(a),np.sin(a);o=np.zeros_like(a);e=np.ones_like(a)
        m={'X':[e,o,o,o,c,-s,o,s,c],'Y':[c,o,s,o,e,o,-s,o,c],'Z':[c,-s,o,s,c,o,o,o,e]}[ax]
        return np.stack(m,-1).reshape(-1,3,3)
    W=[];P=[];
    for j in J:
        r=np.tile(np.eye(3),(len(D),1,1)); t=np.tile(j['o'],(len(D),1)).astype(float)
        if j['c']:
            b,names=j['c']
            for k,nm in enumerate(names):
                v=D[:,b+k]
                if 'position' in nm: t[:,'XYZ'.index(nm[0])]+=v
                else: r=r@R(nm[0],v)
        if j['p']<0: W.append(r);P.append(t)
        else: W.append(W[j['p']]@r);P.append(P[j['p']]+(W[j['p']]@t[...,None])[...,0])
    return [j['n'] for j in J],[j['p'] for j in J],np.stack(W,1),np.stack(P,1)
if __name__=='__main__':
    for f in sorted(glob.glob('*.bvh')):
        o='npz/'+f[:-4]+'.npz'; os.makedirs('npz',exist_ok=True)
        if os.path.exists(o): continue
        n,p,W,P=load(f); np.savez_compressed(o,n=n,p=p,W=W.astype('f4'),P=P.astype('f4'))
