# cast.py : what every fighter wears and how they are built (from the reference portraits + current models)
# body: m=muscle w=weight a=age(0-1) + local tweaks.  tops inner->outer. kinds: tee tank cut(sleeveless) long bra crop | jacket(open/closed) ; bottoms: jogger jean cargo short track slack tight gi
C={}
def f(id,body,tops,bottom,**k): C[id]=dict(body=body,tops=tops,bottom=bottom,**k)
f('tone',      dict(m=.88,w=.80),[('tee',dict(sleeve=.62,fit=1.0,print='T'))],('jogger',dict(fit=1.25)))
f('windsay',   dict(m=.92,w=.50),[('bra',{})],('jogger',dict(fit=1.1)),gloves='mma')
f('dachaman',  dict(m=.90,w=.88),[('tee',dict(sleeve=0)),('jacket',dict(open=1,collar='lapel',mat='leather'))],('jean',{}))
f('streetguy', dict(m=.86,w=.80),[('tee',dict(sleeve=.62))],('track',{}))
f('saan',      dict(m=.90,w=.80),[('tee',dict(sleeve=.60))],('track',{}))
f('unclu',     dict(m=.72,w=1.0,belly=.35),[('tank',{}),('jacket',dict(open=1,collar='shirt',sleeve=.75,mat='shirt',long=.1))],('jogger',dict(fit=1.2)))
f('jory',      dict(m=.95,w=.62),[('tank',{})],('jogger',{}))
f('uncridikolous',dict(m=.72,w=.62),[('tee',dict(sleeve=0)),('jacket',dict(open=.5,collar='rib',mat='bomber'))],('jogger',{}))
f('tufflaun',  dict(m=.86,w=.82),[('tee',dict(sleeve=.66,fit=1.12))],('short',dict(under=1,len=.55)))
f('tonyt',     dict(m=.90,w=.88),[('tee',dict(sleeve=0)),('jacket',dict(open=1,collar='lapel',mat='leather',belt=1))],('jean',{}))
f('ikemidas',  dict(m=.92,w=.95),[('tee',dict(sleeve=.62))],('cargo',{}))
f('zaya',      dict(m=.80,w=.62),[('tee',dict(sleeve=.66,fit=1.12))],('short',dict(len=.62)))
f('jlimm',     dict(m=.88,w=.90),[('tee',dict(sleeve=.66,fit=1.1))],('jean',{}))
f('aelo',      dict(m=.92,w=.55),[('tee',dict(sleeve=.55))],('jogger',dict(fit=1.2)))
f('rich',      dict(m=1.0,w=.98),[('cut',{})],('short',dict(len=.7,under=1.35)))
f('loukane',   dict(m=.70,w=.62),[('tee',dict(sleeve=0,neck='v')),('jacket',dict(open=.7,collar='lapel',mat='suit'))],('slack',{}))
f('jkilla',    dict(m=.76,w=.62),[('tee',dict(sleeve=0)),('jacket',dict(open=1,collar='rib',mat='bomber'))],('jogger',{}))
f('roro',      dict(m=.74,w=.60),[('jacket',dict(open=0,collar='stand',mat='track'))],('track',{}))
f('mills',     dict(m=.76,w=.60),[('tee',dict(sleeve=0,neck='v')),('jacket',dict(open=.8,collar='stand',mat='suit',tails=1))],('slack',{}))
f('jbooth',    dict(m=.95,w=.90),[('jacket',dict(open=0,collar='shirt',mat='shirt'))],('jean',{}))
f('baetresy',  dict(m=.66,w=.50),[('crop',dict(sleeve=.55))],('track',{}))
f('amtrak',    dict(m=.74,w=.62),[('jacket',dict(open=0,collar='hood',mat='hoodie',fit=1.15))],('jogger',{}))
f('bigd',      dict(m=.90,w=1.0),[('jacket',dict(open=0,collar='hood',mat='hoodie',sleeve=0)),('jacket',dict(open=1,collar='lapel',mat='leather'))],('jean',{}))
f('klazik',    dict(m=.82,w=1.0,belly=.2),[('jacket',dict(open=0,collar='stand',mat='track'))],('track',{}))
f('silence',   dict(m=.95,w=.90),[('tee',dict(sleeve=.58))],('cargo',{}))
f('aliciamonee',dict(m=.66,w=.72),[('tank',{}),('jacket',dict(open=.8,collar='stand',mat='track'))],('tight',{}))
f('neil',      dict(m=.96,w=.92),[('tank',{})],('short',dict(len=.75)))
f('malachi',   dict(m=.96,w=.90),[('tee',dict(sleeve=.58))],('jean',{}))
f('tevin',     dict(m=.88,w=.84),[('tee',dict(sleeve=.60))],('jogger',{}))
f('royce',     dict(m=.76,w=.60),[('tee',dict(sleeve=.62,neck='polo'))],('jogger',{}))
f('skinny',    dict(m=.82,w=.66),[('tee',dict(sleeve=.60))],('jogger',{}))
f('ember',     dict(m=.90,w=.52),[('bra',dict(crop=1)),('jacket',dict(open=1,collar='stand',mat='bomber',crop=1,sleeve=.55))],('cargo',{}))
f('djbryan',   dict(m=.90,w=.96),[('tee',dict(sleeve=.62))],('jean',{}))
f('nate',      dict(m=.86,w=.78),[('jacket',dict(open=0,collar='shirt',mat='shirt'))],('slack',{}))
f('chapis',    dict(m=.62,w=.62),[('long',dict(neck='off',mat='knit'))],('cargo',{}))
f('chichi',    dict(m=.86,w=.50),[('bra',dict(crop=1)),('jacket',dict(open=1,collar='stand',mat='track',crop=.6))],('jogger',{}))
f('bfields',   dict(m=.92,w=.94),[('jacket',dict(open=0,collar='hood',mat='hoodie'))],('cargo',{}))
f('djcommando',dict(m=.92,w=1.0),[('jacket',dict(open=0,collar='stand',mat='track'))],('jogger',{}))
f('beezy',     dict(m=.76,w=.68),[('jacket',dict(open=0,collar='hood',mat='hoodie',sleeve=0)),('jacket',dict(open=1,collar='none',mat='puffer'))],('jogger',{}))
f('ti',        dict(m=.70,w=.60),[('tank',{})],('jogger',{}))
f('jay',       dict(m=.86,w=.80),[('tee',dict(sleeve=.62,neck='polo'))],('jogger',{}))
f('arnold',    dict(m=.94,w=.95),[('long',{}),('tee',dict(sleeve=.72,fit=1.2,neck='v',mat='jersey'))],('jogger',dict(fit=1.1)))
f('capone',    dict(m=.86,w=.92),[('tee',dict(sleeve=.66,fit=1.1))],('jean',{}))
f('coache',    dict(m=1.0,w=.92),[],('jogger',{}))
f('dna',       dict(m=.68,w=.74),[('jacket',dict(open=0,collar='shirt',mat='shirt',sleeve=0)),('jacket',dict(open=.8,collar='lapel',mat='suit'))],('slack',{}))
f('diamond',   dict(m=.88,w=.58),[('jacket',dict(open=0,collar='gi',mat='gi',sleeve=1.8))],('gi',{}))
f('ejswavv',   dict(m=.88,w=.82),[('tee',dict(sleeve=.7,neck='polo',mat='leather',fit=1.1))],('jogger',{}))
f('felixjones',dict(m=.90,w=.55),[('cut',{})],('short',dict(len=.55)))
f('heath',     dict(m=.90,w=1.0,belly=.15),[('jacket',dict(open=0,collar='hood',mat='hoodie',zip=1))],('jogger',{}))
f('jbiii',     dict(m=.92,w=.82),[('tee',dict(sleeve=.62))],('cargo',{}),vest=1)
f('jilla',     dict(m=.82,w=.62),[('tee',dict(sleeve=.66,neck='v'))],('jogger',{}))
f('kelz',      dict(m=.84,w=.68),[('tee',dict(sleeve=.62,neck='polo'))],('short',dict(len=.55)))
f('mrchampman',dict(m=.78,w=.64),[('long',dict(mat='sweat',fit=1.12))],('jogger',{}))
f('otbkb',     dict(m=.84,w=1.0,belly=.2),[('jacket',dict(open=0,collar='hood',mat='hoodie',sleeve=0)),('jacket',dict(open=1,collar='shirt',mat='denim'))],('cargo',{}))
f('omenblack', dict(m=.94,w=1.0,belly=.35),[('cut',dict(neck='notch'))],('jogger',{}))
f('oxmccoy',   dict(m=.92,w=1.0,belly=.4),[('cut',{})],('jean',dict(fit=1.1)))
f('souljagp',  dict(m=.90,w=1.0,belly=.4),[('cut',{})],('jean',dict(fit=1.1)))

# fabric patterns, tattoos, colour corrections
def u(id,**k): C[id].update(k)
u('uncridikolous',pat='floral'); u('loukane',pat='paisley'); u('jkilla',pat='sequin'); u('aliciamonee',pat='kente'); u('kelz',pat='referee'); u('amtrak',pat='bands'); u('bfields',pat='block'); u('chichi',pat='racer'); u('roro',pat='track3',acc='vec3(.74,.74,.77)'); u('klazik',pat='track3',acc='vec3(.93,.53,.05)'); u('djcommando',pat='track3',acc='vec3(.93,.50,.04)'); u('otbkb',pat='denimcamo'); u('mills',pat='brocade'); u('dna',pat='cord'); u('chapis',pat='ribs'); u('arnold',pat='jersey')
for i in('neil','malachi','silence','jay'): u(i,inked=1)
for i in('tonyt','ember','chapis','chichi','jory','coache','windsay','baetresy'): u(i,belt=True)
u('diamond',belt=True)
u('ti',legkeep=1)

C['tone']['tops']=[('tee',dict(sleeve=.62,fit=1.04,col=(.600,.012,.022)))]; C['tone']['bottom']=('jogger',dict(fit=1.18,col=(.020,.018,.034)))
C['windsay']['tops']=[('bra',dict(col=(.165,.300,.780)))]; C['windsay']['bottom']=('jogger',dict(fit=1.05,col=(.160,.270,.620))); u('windsay',gloves=dict(col=(.012,.105,.720),band=(.30,.42,.85)),belt=False)
u('ember',gloves=dict(col=(.200,.006,.014),band=(.060,.003,.006)))
C['jory']['tops']=[('tank',dict(col=(.013,.010,.013)))]
C['dachaman']['tops']=[('tee',dict(sleeve=0,col=(.012,.360,.740))),('jacket',dict(open=1,collar='lapel',mat='leather',col=(.230,.004,.030)))]
C['chapis']['tops']=[('long',dict(neck='off',mat='knit',col=(.34,.008,.012)))]
# ---- second pass, after seeing all 57 in the game
def b(id,**k): C[id]['body'].update(k)
C['arnold']['tops']=[('long',dict(col=(.80,.130,.008),sleeves=1)),('tee',dict(sleeve=.72,fit=1.2,neck='v',mat='jersey'))]
C['chichi']['tops']=[('bra',dict(col=(.42,.008,.016))),('jacket',dict(open=1,collar='stand',mat='track',crop=.6))]
C['tufflaun']['bottom']=('short',dict(under=1,len=.55,col=(.008,.215,.240))); u('tufflaun',pat='block2')
C['windsay']['tops']=[('bra',dict(col=(.270,.400,.900)))]; C['windsay']['bottom']=('jogger',dict(fit=1.05,col=(.480,.600,.900))); u('windsay',nodetail=1)
C['chapis']['tops']=[('long',dict(neck='off',mat='knit',col=(.34,.008,.012),hem=1.05))]
u('unclu',drop=(24,25,52,53,54,55)); u('jory',belt=False); b('coache',define=.62); b('jory',define=.45); b('windsay',define=.34)
u('tonyt',drop=tuple(range(59,65))+tuple(range(77,83))+tuple(range(111,115))+tuple(range(118,122))+tuple(range(137,163))+tuple(range(169,173))+tuple(range(176,180))+tuple(range(195,221)))
u('bigd',nopanel=1,keep=(61,63)); u('chichi',nopanel=1)
C['chichi']['tops']=[('bra',dict(col=(.42,.008,.016))),('jacket',dict(open=1,collar='stand',mat='track',crop=.6,gap=.085))]
C['unclu']['tops']=[('tank',{}),('jacket',dict(open=1,collar='shirt',sleeve=.75,mat='shirt',long=.03))]
u('bigd',keep=()); u('dachaman',nopanel=1); u('jory',nopanel=1)
C['unclu']['tops']=[('tank',{}),('jacket',dict(open=1,collar='shirt',sleeve=.75,mat='shirt'))]
u('diamond',belt=False)

u('beezy',pat='quilt',drop=tuple(range(46,52))+tuple(range(55,61)))

u('mills',drop=(57,58,59,60,61)+tuple(range(62,107)))
C['mills']['tops']=[('tee',dict(sleeve=0,neck='v')),('jacket',dict(open=.8,collar='stand',mat='suit',tails=1))]
u('amtrak',drop=(28,30,32,34,36)); u('bfields',drop=(34,35,36)); u('chapis',drop=tuple(C['chapis'].get('drop',()))+(85,86))
u('tone',bprint=(253,311,355,293,204,300,352,285),fprint=(279,286,308,442,274,325,282,309,444))

u('djbryan',fprint=tuple(range(32,71)),drop=(31,),gear=tuple(range(92,182))); u('djcommando',gear=(41,42,43,44,45,46,47,48,49,52,53,54,55,56,57)); b('coache',define=.95)

# closed fronts: zips and buttons are drawn into the cloth now, so the loose old pieces go
u('heath',drop=(38,39,40)); u('roro',drop=(33,34,35)); u('djcommando',drop=(28,29,30)); u('jbooth',drop=tuple(range(31,38))); u('ejswavv',drop=tuple(range(28,36))); u('royce',drop=(33,34))

# close-up pass: loose leftovers go, prints are drawn flat, belts hug the waist
def dr(i,*k): C[i]['drop']=tuple(sorted(set(C[i].get('drop',()))|{v for q in k for v in (q if hasattr(q,'__iter__') else (q,))}))
u('jay',nohair=1); dr('jay',28,29,range(39,47))
u('aelo',fprint=(34,)); u('baetresy',fprint=(40,),belt=False); u('ti',fprint=(39,)); u('bfields',nofront=1); dr('bfields',56)
dr('chichi',range(25,37),range(46,128)); dr('chapis',2,48,49,range(53,80)); dr('royce',range(41,47)); dr('mrchampman',31,32); dr('beezy',31,32,35,36,52,53,61,62)
dr('tone',0,1,2,4,5,11,12,21,55,70,101,450,476,513,528,529,530); u('tonyt',nodetail=1,keep=tuple(range(163,169))+tuple(range(221,227)),belt=False)
dr('dna',range(34,46),47,48,32,33); u('dna',fprint=(46,),gear=(49,50,51),gearhost='inner')
u('ember',ring=(2,3,4)); u('chichi',ring=(2,3,4)); u('chapis',ring=tuple(range(3,26)),over=1.105)
C['nate']['tops']=[('jacket',dict(open=0,collar='shirt',mat='shirt',hem=1.045,tuck=1))]; dr('nate',range(30,54),range(34,35)); u('nate',fprint=(63,64,65,66,67,68),gear=tuple(range(54,63)),ring=(2,3,4,5,6,7),belt=True)

# sharper shirts: tucked in, belt on top, open collar round the tie knot
C['nate']['tops'][0][1]['cgap']=.30
C['jbooth']['tops']=[('jacket',dict(open=0,collar='shirt',mat='shirt',hem=1.045,tuck=1))]; u('jbooth',ring=(2,3,4),belt=True)
dr('tonyt',range(240,273),range(406,439))

C['baetresy']['tops']=[('tee',dict(sleeve=.55,fit=.99,hem=1.02))]   # baetresy tee: covers the waistband

for _i in('jbooth','nate'): C[_i]['tops'][0][1].update(cuffs=True,sleeve=1.95)   # buttoned cuffs hold the sleeve at the wrist
C['otbkb']['tops'][1][1].update(cuffs=True,sleeve=1.94)
for _i in('jbooth','nate'): C[_i]['tops'][0][1].update(arm=.82)   # a dress shirt follows the arm
C['djbryan']['gear']=(71,72,73)+tuple(range(92,182))   # the headphone band is as hard as the cups
