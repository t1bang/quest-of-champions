# people.py : makes the fans in the Crayon editor and saves each as a small GLB. usage: people.py name [name...]
import sys,json,os; sys.path.insert(0,'/home/claude/x100/py'); from cr import *
OUT='/home/claude/x100/crowd/glb/'
def P(sex,tone,hair,hcol,beard,top,bottom,shoes,body={},hx={},look={}): return dict(sex=sex,tone=tone,hair=hair,hcol=hcol,beard=beard,top=top,bottom=bottom,shoes=shoes,body=body,hx=hx)
T=lambda k,col,**o:dict(k=k,col=col,**o)
W={
 'm1':P('male','tan','short','darkbrown','stubble',T('heavytee','#c9c9c9',fit=10),T('jeans','#31435f'),T('court','#e9e6df'),{'Body_Muscle':.1,'Body_Fat':.1}),
 'm2':P('male','deep','buzz','black','none',T('hoodie','#c9c9c9',fit=10),T('joggers','#26282e'),T('hightop','#e6e2da',col2='#a72a2a'),{'Heritage_African':.7,'Body_Muscle':.3}),
 'm3':P('male','light','short','grey','full',T('resort','#cfc9bd',print='palm',col2='#3d6f63'),T('cargos','#7d7153'),T('runner','#4a4a4a'),{'Body_Age':.8,'Shape_Belly':.75,'Body_Fat':.45}),
 'm4':P('male','brown','swept','black','goatee',T('shirt','#c9c9c9',print='tartan',col2='#4c4c50'),T('chinos','#a58c66'),T('chelsea','#4a3324'),{'Body_Muscle':.0}),
 'm5':P('male','light','halfup','auburn','short',T('sweatshirt','#c9c9c9'),T('shorts','#3a3d45'),T('runner','#d8d8d8'),{'Body_Height':.25}),
 'm6':P('male','deep','buzz','black','full',T('heavytee','#d2d2d2',fit=25),T('baggy','#2c3646'),T('hightop','#1f2024'),{'Heritage_African':.8,'Body_Fat':.5,'Body_Muscle':.45,'Shape_Belly':.35}),
 'f1':P('female','brown','halfup','black','none',T('boxy','#cccccc'),T('baggy','#42597c'),T('hightop','#eeeae2'),{}),
 'f2':P('female','light','long','blonde','none',T('tank','#cccccc'),T('shorts','#5d7799',fab='denim'),T('runner','#e4e4e4'),{}),
 'f3':P('female','deep','long','black','none',T('longsleeve','#cccccc',print='none'),T('slim','#1f2126'),T('chelsea','#26211d'),{'Heritage_African':.7}),
 'f4':P('female','tan','short','black','none',T('hoodie','#cfcfcf'),T('skirt','#2a2c38'),T('court','#f0ede6'),{'Heritage_Asian':.8}),
 'f5':P('female','light','short','grey','none',T('jumper','#cccccc'),T('chinos','#57503f'),T('court','#7c6a55'),{'Body_Age':.8,'Body_Fat':.35}),
 'f6':P('female','tan','halfup','auburn','none',T('tee','#cccccc'),T('cargos','#5a5f4b'),T('hightop','#33363c'),{'Body_Fat':.4,'Shape_Hips':.3}),
}
if __name__=='__main__':
    e=Ed(); e.do('button:no-thanks'); first=True
    KEYS=sorted({k for w in W.values() for k in w['body']})
    for n in sys.argv[1:]:
        w=dict(W[n]); w['body']={**{k:0 for k in KEYS},**w['body']}; t=time.time()
        r=e.js("async w=>{const top={...w.top},bottom={...w.bottom};const a=await CrayonMake.apply({reset:true,sex:w.sex,wear:{top,bottom,shoes:w.shoes},body:w.body,beard:w.beard});await builder.ready();const b=await CrayonSculpt.apply({look:{tone:w.tone,hair:w.hair,hairCol:w.hcol,beard:w.beard}});await builder.ready();return JSON.stringify([a,b]).slice(0,700)}",w); print(n,r[:500],flush=True)
        for v in ((w['shoes']['k'],)): e.do('shoes:'+v)
        e.pic(f'/home/claude/x100/crowd/glb/{n}.jpg'); e.do('button:export'); time.sleep(.6); e.do('button:detail.lod-3'); time.sleep(.4)
        with e.pg.expect_download(timeout=300000) as d: e.do('button:download-whole-character')
        d.value.save_as(OUT+n+'.glb'); e.do('button:back'); print(n,'%.0f s'%(time.time()-t),os.path.getsize(OUT+n+'.glb')//1024,'KB',e.js('async()=>JSON.stringify((await CrayonSculpt.state()).look)'),flush=True)
    e.close()
