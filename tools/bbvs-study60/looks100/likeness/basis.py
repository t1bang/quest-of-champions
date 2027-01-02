import json,numpy as np,time; from fitB import *; import fitA_put as FA
e=Ed(); e.do('button:no-thanks')
e.js("async()=>{window.__P=await import('/photofit.js'); const L=await import('/photo.js'); window.__mp=await L.mapsOf(async u=>await (await fetch(u)).arrayBuffer());}")
for sex,n in(('male','jbooth'),('female','aelo')):
    FA.put(e,n); t=time.time()
    r=json.loads(e.js("""sex=>{const C=__C(),map=__mp[C.sex],P=__P,B=C.parts[0],tmp=new Float32Array(B.n*3),f=a=>Array.from(a,v=>Math.round(v*1e6)/1e6),sp=w=>f(P.spots(C,map,w,tmp)); const X0=new Float32Array(map.t.length*3); map.t.forEach((t,k)=>{for(let e=0;e<3;e++)for(let q=0;q<3;q++)X0[k*3+e]+=map.w[k][q]*B.V0[t[q]*3+e];});
      const o={sex:C.sex,X0:f(X0),body:C.body,expr:C.expr,S:{},M:{},sd:map.sd,b:map.b,real:map.real,smile:map.smile,rd:__mp.read,keys:Object.keys(map),top:Object.keys(__mp)}; for(const n of C.body) if(/^(Head|Face|Forehead|Brow|Eyes|Nose|Cheek|Mouth|Lips|Jaw|Chin|Ears|Heritage|Body_Age|Body_Fat)/.test(n)) o.S[n]=sp({[n]:1}); for(const n of C.expr) o.M[n]=sp({[n]:1}); return JSON.stringify(o);}""",sex))
    json.dump(r,open(f'basis_{sex}.json','w')); print(r['sex'],len(r['S']),len(r['M']),len(r['X0'])//3,r['keys'],r['top'],list(r['rd'].keys()),'%.1f s'%(time.time()-t))
e.close()
