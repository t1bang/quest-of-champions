# make100.py names.. : makes people of the cast in the editor and saves them at two detail levels (one browser for all)
import os,sys,time,json; sys.path.insert(0,'/home/claude/x100/py'); from cr import *; from cast100 import CAST; from hero1 import ZERO
OUT='/home/claude/x100/hero/'; W='--look' in sys.argv; names=[a for a in sys.argv[1:] if a[0]!='-']; e=Ed(1200,900); e.do('button:no-thanks')
for n in names:
    t0=time.time(); h=json.loads(json.dumps({k:CAST[n][k] for k in('make','look','paint')})); h['make']['body']={**{z:0 for z in ZERO+['Body_Fat','Shape_Belly','Shape_Hips','Shape_Waist','Shape_Glutes','Arms_Fat','Legs_Fat','Brow_Ridge']},**h['make']['body']}
    try:
        for k_ in range(8):      # a woman's body has to be fetched first
            try: e.js("async h=>{await CrayonMake.apply({reset:true,sex:h.make.sex,outfit:h.make.outfit});await builder.ready()}",h); break
            except Exception as x_:
                if 'Loading' not in str(x_): break
                time.sleep(6)
        r=e.js("async h=>{const a=await CrayonMake.apply({reset:true,...h.make});await builder.ready();const b=await CrayonSculpt.apply({look:h.look,paint:h.paint||{}});await builder.ready();let c=null;if(h.make.hair){c=await CrayonMake.apply({hair:h.make.hair});await builder.ready()}return JSON.stringify([a.notes,b.notes,c&&c.notes])}",h)
        w=h['make']['wear']; 
        for k,pre in(('shoes','shoes:'),): e.do(pre+w[k]['k']) if k in w else None
        e.js("async h=>{await CrayonMake.apply({wear:h.make.wear});await builder.ready()}",h); e.pic(OUT+n+'_face.jpg',['face']); e.pic(OUT+n+'_body.jpg',['front','quarter'])
        if not W:
            e.do('button:export'); time.sleep(.6)
            for lod in(1,2):
                e.do(f'button:detail.lod-{lod}'); time.sleep(.4)
                with e.pg.expect_download(timeout=300000) as d: e.do('button:download-whole-character')
                d.value.save_as(f'{OUT}{n}_lod{lod}.glb')
            e.do('button:back')
            if CAST[n].get('second'):
                s2=json.loads(json.dumps(CAST[n]['second'])); mk2={**h['make'],**s2}
                if 'outfit' in s2: mk2.pop('wear',None)
                r2=e.js("async h=>{const a=await CrayonMake.apply({reset:true,...h.make});await builder.ready();const b=await CrayonSculpt.apply({look:h.look,paint:h.paint||{}});await builder.ready();return JSON.stringify([a.notes,b.notes,builder.status.outfit])}",{**h,'make':mk2}); e.do('button:export'); time.sleep(.6); e.do('button:detail.lod-1'); time.sleep(.4)
                with e.pg.expect_download(timeout=300000) as d: e.do('button:download-whole-character')
                d.value.save_as(f'{OUT}{n}_b_lod1.glb'); e.do('button:back'); print('   second',r2)
        print(n,r,'%.0f s'%(time.time()-t0),flush=True)
    except Exception as x: print(n,'FAILED',str(x)[:300],flush=True)
print([x for x in e.log if 'ERR' in x][:3]); e.close()
