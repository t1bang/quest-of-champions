// Study 74 • Fewer steps to the first punch, a new opponent and a new stage after every win, one featured fight a day.
var first74=(()=>{
 const q=s=>document.querySelector(s),css=document.createElement('style');css.textContent=`
 #alt74{display:none;align-self:stretch;height:auto;min-height:0;margin:0;width:auto;min-width:6.4em;padding:0 .7em;font:italic 700 clamp(12px,min(1.25vw,2.2vh),19px)/1.05 O,Oswald,Impact,sans-serif;text-transform:uppercase;text-align:center;white-space:normal}
 body.res74 .level68{display:none}body.res74 #alt74{display:block;height:100%!important}
 #day74{position:relative;min-width:0}#day74 b{display:block;font:700 .74em/1.2 S,Arial,sans-serif;letter-spacing:0;color:#ffcf8a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#day74.done b{color:#8df0b4}
 #fight small{display:block;font:700 .46em/1.1 S,Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;opacity:.82;white-space:nowrap}
 #stats67 .hot,#stats67 .hot b{color:#ffc93d}
 body.arc68 #alt74,body.arc68 #day74{visibility:hidden}`;document.head.append(css);
 let quick=false,pinned=false,streak=0,losses=0,plan='',day=null,bag=[],met=[],ahead=null,busy=false;
 const seen=!lesson68.fresh,fights=()=>store68.get('fights74')??(seen?3:0),best=()=>store68.get('streak74')||0,pick=a=>a[Math.floor(Math.random()*a.length)];
 // The first three fights warm up from Easy to the chosen level. Later a win streak makes the computer a little sharper, losses in a row a little softer.
 function strength(){const l=rule68.level;if(l===1&&fights()<3)return fights()*.35;return Math.max(0,Math.min(2,l+.2*Math.min(5,streak)-(l===1?.2*Math.min(2,losses):0)))}
 // Stages come from a shuffled bag, so none repeats until all ten were seen. A stage picked by hand stays.
 function stage(){if(pinned)return to.id;if(!bag.length)bag=[...Array(10).keys()].filter(i=>i!==to.id).sort(()=>Math.random()-.5);const s=bag.pop();return s===to.id&&bag.length?bag.pop():s}
 // Nobody has a set opponent: each one is drawn from everybody, and nobody comes back until fourteen others were met.
 function draw(me){met=met.slice(-14);const r=pick(Ln.map(f=>f.id).filter(i=>i!==me&&!met.includes(i)&&i!==Co.profile.id));met.push(r);return r}
 const clear=()=>{document.body.classList.remove('res74');plan=''};
 // The versus card first, then the heavy work behind it.
 function behind(a,b,work){if(busy)return;busy=true;load74.cover(a,b);requestAnimationFrame(()=>setTimeout(()=>{busy=false;work()},30))}
 // the next opponent is drawn as soon as a match ends, so their file is usually here before the button is pressed
 function fetchAhead(id){body73.want(id);new Image().src=FACE74[id]}
 function look(){const me=ae.profile.id;ahead={me,foe:draw(me),place:stage()};fetchAhead(ahead.foe)}
 function meet(me,foe,place,power){const side=ae.i;behind(side?foe:me,side?me:foe,()=>{rule68.ladder=power;if(place!==to.id)to.set74(place);if(ae.profile.id!==me||Co.profile.id!==foe)side?Jr(foe,me,1):Jr(me,foe,0);clear();Ki(false)})}
 function next(){day=null;const me=ae.profile.id;if(ahead?.me!==me||ahead.foe===Co.profile.id)look();const a=ahead;ahead=null;meet(me,a.foe,pinned?to.id:a.place,strength())}
 function again(){clear();if(!day)rule68.ladder=strength();Ki(false)}
 function begin(){day=null;clear();rule68.ladder=strength();Ki(false)}
 // The big button: fight from the menu, the next opponent after a win, the same one after a loss.
 function go(){if(arcade68.on)return;if(ve==='result'&&plan)plan==='next'?next():again();else begin()}
 function over(win){if(arcade68.on||zt||_t){clear();return}const was=day;lesson68.hush();document.body.classList.add('res74');store68.set('fights74',fights()+1);
  if(win){streak++;losses=0;if(streak>best())store68.set('streak74',streak)}else{streak=0;losses++}
  if(was&&win){const d=store68.get('day74'),t=today();if(!d||d.d!==t)store68.set('day74',{d:t,n:d&&d.d===today(-1)?d.n+1:1})}
  plan=win?'next':'again';q('#fight').textContent=win?'NEXT FIGHT':'REMATCH';alt.textContent=win?'Rematch':'New opponent';
  const st=q('#stats67');if(st&&win){const c=document.createElement('div');c.className='hot';c.innerHTML=was?`<b>${store68.get('day74').n}</b>Day streak`:`<b>${streak}</b>${streak>1&&streak>=best()?'Best streak':'Win streak'}`;st.prepend(c);st.children[4]?.remove()}
  label();look();if(win){const n=Fs.get(ahead.foe),b=document.createElement('small');b.textContent='vs '+(n.short||n.name);q('#fight').append(b)}}
 // ---- today's fight: one featured pair and stage for everybody, new at midnight
 const today=(n=0)=>{const d=new Date;d.setDate(d.getDate()+n);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
 function card(){let h=2166136261;for(const c of today())h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;const r=()=>{h=Math.imul(h^h>>>15,2246822519)>>>0;h=(h^h>>>13)>>>0;return h};r();const L=Ln.map(f=>f.id),a=r()%L.length,b=(a+1+r()%(L.length-1))%L.length;return{a:L[a],b:L[b],s:r()%10}}
 const F=q('#fight'),alt=document.createElement('button');alt.type='button';alt.id='alt74';alt.className='mode';F.after(alt);alt.onclick=()=>plan==='next'?again():next();
 const btn=document.createElement('button');btn.type='button';btn.id='day74';btn.className='mode';const A=q('#arcade68'),row=document.createElement('div');row.className='pair68';A.before(row);row.append(A,btn);
 btn.onclick=()=>{const c=card();meet(c.a,c.b,c.s,Math.max(1,rule68.level)+.2);day=c};
 function label(){const c=card(),d=store68.get('day74'),done=d&&d.d===today(),n=i=>Fs.get(i).short||Fs.get(i).name;btn.classList.toggle('done',!!done);btn.innerHTML='Today<b>'+(done?'Won. Day '+d.n:n(c.a)+' vs '+n(c.b))+'</b>';btn.setAttribute('aria-label',"Today's fight: "+Fs.get(c.a).name+' against '+Fs.get(c.b).name);if(modes)modes.hidden=!store68.get('lesson')}
 // ---- title: start goes to the grid and from there straight into the fight. A third button opens the full menu once somebody has played.
 const accept=w=>{const b=q('#bb-select [data-do=accept]'),k=b&&[...b.childNodes].find(n=>n.nodeType===3&&/Confirm|Fight/i.test(n.data));if(k)k.data=w};
 function title(){quick=true;accept('Fight')}
 function roster(){quick=false;accept('Confirm')}
 function chosen(){if(!quick)return;quick=false;behind(Ht[0].profile.id,Ht[1].profile.id,()=>{if(ve==='menu')begin()})}
 const cast=q('#showCast'),modes=cast&&document.createElement('button');if(modes){modes.type='button';modes.id='modes74';modes.textContent='All modes';const more=document.createElement('div');more.id='more74';cast.before(more);more.append(cast,modes);modes.addEventListener('click',e=>{e.stopPropagation();Ja.start('modes74')})}
 queueMicrotask(label);
 return{behind,fetchAhead,go,over,next,title,roster,chosen,clear,label,pin(){pinned=true},get streak(){return streak},get strength(){return strength()}}
})();
