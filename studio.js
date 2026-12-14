import {beatCopy,stepSeconds,sequence,chords,pitches} from './encore.js?v=encore-1';

// Each visit owns one audio graph. No streams are connected to the speakers.
function instrument(){
  let ac,master,noise,enable=true;
  function unlock(){
    if(!ac){
      const C=window.AudioContext||window.webkitAudioContext;
      if(!C)return null;
      ac=new C();master=ac.createGain();master.gain.value=enable?.6:0;
      master.connect(ac.destination);
      noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.5),ac.sampleRate);
      const a=noise.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{});
    return ac;
  }
  function voice(freq,at,duration,volume,type='sine',to=0){
    if(!ac)return;
    const g=ac.createGain(), t=Math.max(ac.currentTime,at);
    let source;
    if(type==='noise'){
      source=ac.createBufferSource();source.buffer=noise;
      const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=freq;
      source.connect(hp).connect(g);
    } else {
      source=ac.createOscillator();source.type=type;
      source.frequency.setValueAtTime(freq,t);
      if(to)source.frequency.exponentialRampToValueAtTime(to,t+duration*.5);
      source.connect(g);
    }
    g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(volume,t+.004);
    g.gain.exponentialRampToValueAtTime(.00001,t+duration);
    g.connect(master);source.start(t);source.stop(t+duration+.02);
  }
  const now=()=>ac?.currentTime??0;
  function pad(i,t=now()){
    if(i===0)voice(158,t,.43,.45,'sine',41);
    if(i===1){voice(210,t,.14,.17,'triangle',115);voice(1150,t,.24,.32,'noise')}
    if(i===2)voice(7200,t,.095,.26,'noise');
    if(i===3)voice(68,t,.39,.24,'triangle',49);
    if(i===4)voice(7200,t,.44,.22,'noise');
    if(i===5)voice(290,t,.38,.32,'sine',106);
  }
  function note(key,t=now(),strum=false){
    const f=440*2**((key-69)/12);
    voice(f,t,strum?1.2:1.6,strum?.12:.19,strum?'triangle':'sine');
    voice(f*2.003,t,.56,.045);voice(f*3,t,.19,.021);
    if(strum)voice(2600,t,.049,.035,'noise');
  }
  return {unlock,now,pad,note,
    sound(on){enable=on;if(master)master.gain.value=on?.6:0},
    end(){if(ac&&ac.state!=='closed')ac.close().catch(()=>{})}};
}

const button=(id,s,style='')=>'<button type="button" class="btn '+style+'" id="'+id+'">'+s+'</button>';
const colors=['#ff637d','#ffbd54','#46f1d6','#ba98ff','#76bfff','#ff89e4','#a4ed49','#ff7752'];
export function mount(root,id,ctx){
  const audio=instrument(), events=new AbortController(), timers=new Set();
  let ended=false, raf, tick=()=>{},input=()=>false,stopMedia=()=>{},hide=()=>{},sound=!ctx.muted();
  const find=q=>root.querySelector(q);
  const after=(f,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(!ended)f()},ms);timers.add(t);return t};
  const cancel=()=>{for(const t of timers)clearTimeout(t);timers.clear()};
  const on=(el,type,f)=>el.addEventListener(type,f,{signal:events.signal});
  const click=(q,f)=>on(find(q),'click',f);
  const status=s=>{find('#readout').textContent=s};
  const num=(k,d=0)=>Number(ctx.store.get(k))||d;
  const seed=ctx.invite?.seed||1+Math.floor(Math.random()*2147483645);
  let lessonSeed=seed;
  const random=sequence(seed);
  const bestKey='encore.best.'+id;
  const invite=ctx.invite;
  const flash=(el,time=140)=>{el.classList.add('hit');after(()=>el.classList.remove('hit'),time)};
  function finish(score,description){
    ctx.finish?.(score);played=false;
    const old=num(bestKey),best=Math.max(score,old);
    ctx.store.set(bestKey,best);
    find('#results').hidden=false;
    find('#total').textContent=description+' · '+score+' PTS · '+(score>old?'NEW BEST':'BEST '+best)+
      (invite?' · '+(score>invite.score?'YOU WON':score===invite.score?'TIE':'TRY AGAIN'):'');
    find('#offer').onclick=()=>ctx.share({kind:id,score,seed:id==='guitar'?lessonSeed:seed});
    status('Round complete');
  }
  function layout(help,content){
    root.innerHTML='<div class="channel">'+button('monitor',sound?'♫ ON':'♫ OFF')+
      '<output aria-live="polite" id="readout">Ready</output></div>'+
      (invite?'<p class="duel"></p>':'')+'<p class="manual">'+help+'</p>'+content+
      '<div id="results" hidden><b id="total"></b>'+button('offer','CHALLENGE LOBBY')+'</div>';
    if(invite)find('.duel').textContent=invite.name+(id==='beats'?' sent a beat · Edit your own copy':' scored '+invite.score+' · Same round, your turn');
    audio.sound(sound);
    click('#monitor',()=>{sound=!sound;audio.sound(sound);find('#monitor').textContent=sound?'♫ ON':'♫ OFF'});
  }
  const reset=()=>{cancel();find('#results').hidden=true};
  let played=false;
  const markPlayed=()=>{if(!played){played=true;ctx.onStart?.()}};
  on(root,'pointerdown',()=>audio.unlock());
  on(root,'click',()=>audio.unlock());
  on(window,'keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT'||e.key==='Escape')return;
    if(e.key===' '&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible') &&
       (!['guitar','vocals'].includes(id)||find('#lesson').textContent!=='STOP'))return;
    if(e.repeat){if(e.key===' ')e.preventDefault();return}
    audio.unlock();
    if(input(e.key.toLowerCase())){e.preventDefault();e.stopImmediatePropagation()}
  });
  function beatLab(){
    const presets=[
      {bpm:92,swing:24,rows:[0x8541,0x1010,0x5555,0x0441]},
      {bpm:127,swing:0,rows:[0x1111,0x1010,0x4444,0x9144]},
      {bpm:78,swing:34,rows:[0x4209,0x1010,0xd755,0x2209]}
    ];
    let beat=beatCopy(invite?.beat)||beatCopy(ctx.store.get('encore.loop'))||beatCopy(presets[0]);
    let run=false,step=0,next=0,timer;
    const lanes=['Kick','Snare','Hat','Bass'];
    layout('Tap cells to edit a four-beat loop. Tap a row name to audition it. Save keeps one pattern on this device.',
      '<div class="chips">'+['Boom bap','House','Bounce','Clear'].map((s,i)=>button('set'+i,s)).join('')+'</div>'+
      '<div id="matrix">'+lanes.map((s,i)=>'<div style="--pad:'+colors[i]+'"><button data-lane="'+i+'">'+s+'</button>'+
        Array.from({length:16},(_,j)=>'<button aria-label="'+s+' step '+(j+1)+'" data-step="'+j+'" data-row="'+i+'"></button>').join('')+'</div>').join('')+'</div>'+
      '<div class="knobs">'+['bpm','swing'].map((s,i)=>'<label><b></b><input type="range" id="'+s+'" min="'+(i?0:60)+'" max="'+(i?40:180)+'"></label>').join('')+'</div>'+
      '<div class="chips">'+button('play','▶ PLAY','go')+button('save','SAVE')+button('recall','LOAD')+button('sendbeat','SHARE BEAT')+'</div>');
    function paint(){
      for(const b of root.querySelectorAll('[data-step]'))b.setAttribute('aria-pressed',!!(beat.rows[b.dataset.row]&(1<<b.dataset.step)));
      for(const p of ['bpm','swing']){
        const el=find('#'+p);el.value=beat[p];
        el.previousElementSibling.textContent=p.toUpperCase()+' '+beat[p]+(p==='swing'?'%':'');
      }
    }
    function update(){
      if(!run)return;
      const at=audio.now();
      if(next<at-.1)next=at;
      if(next<=at+.06){
        const j=step;
        beat.rows.forEach((mask,i)=>{if(mask&(1<<j))audio.pad(i,next)});
        after(()=>{for(const b of root.querySelectorAll('[data-step]'))b.classList.toggle('cur',+b.dataset.step===j)},(next-at)*1000);
        next+=stepSeconds(beat,step);step=(step+1)%16;
      }
      timer=setTimeout(update,22);
    }
    function stop(){
      run=false;clearTimeout(timer);cancel();
      find('#play').textContent='▶ PLAY';status('Stopped');
      root.querySelectorAll('.cur').forEach(b=>b.classList.remove('cur'));
    }
    hide=stop;
    function toggle(){
      if(run)return stop();
      if(!audio.unlock())return status('Audio unavailable');
      markPlayed();step=0;next=audio.now()+.02;run=true;update();status('Looping · 4/4');find('#play').textContent='Ⅱ STOP';
    }
    on(find('#matrix'),'click',e=>{
      const b=e.target.closest('button');if(!b)return;
      const {row,step:s,lane}=b.dataset;markPlayed();audio.unlock();
      if(lane!=null)return audio.pad(+lane);
      beat.rows[row]^=1<<s;if(!run&&(beat.rows[row]&(1<<s)))audio.pad(+row);paint();
    });
    for(const p of ['bpm','swing'])on(find('#'+p),'input',e=>{beat[p]=+e.target.value;paint()});
    for(let i=0;i<4;i++)click('#set'+i,()=>{beat=beatCopy(presets[i])||{...beat,rows:[0,0,0,0]};paint()});
    click('#play',toggle);
    click('#save',()=>{ctx.store.set('encore.loop',beat);status(JSON.stringify(ctx.store.get('encore.loop'))===JSON.stringify(beat)?'Saved here':'Storage unavailable')});
    click('#recall',()=>{const copy=beatCopy(ctx.store.get('encore.loop'));if(copy){beat=copy;paint()}status(copy?'Loaded':'Save a loop first')});
    click('#sendbeat',()=>ctx.share({beat:beatCopy(beat)}));
    input=k=>{if(k!==' ')return false;toggle();return true};
    paint();status(invite?'Remix ready':'16 steps · 4 tracks');
  }

  // Motion and volume are sampled on this device only. One gesture per rising
  // edge, including the manual fallback. No recording, upload or pitch inference.
  function sensor(video,trigger){
    let stream,source,version=0,last=0,armed=false,read=()=>{};
    const label=video?'CAMERA':'MIC',bt=find('#sensor'),meter=find('meter'),v=find('video');
    const msg=s=>{find('#device').textContent=s};
    function stop(){
      version++;read=()=>{};armed=false;source?.disconnect();source=null;
      if(stream)for(const t of stream.getTracks())t.stop();
      stream=null;if(v){v.srcObject=null;v.hidden=true}
      bt.textContent='ENABLE '+label;meter.value=0;msg('Off · optional');
    }
    stopMedia=stop;
    click('#sensor',async()=>{
      if(stream||bt.textContent==='CANCEL')return stop();
      const token=++version;bt.textContent='CANCEL';msg('Waiting for permission');
      try{
        const ac=audio.unlock();
        const s=await navigator.mediaDevices.getUserMedia(video?
          {video:{width:{ideal:320},height:{ideal:240},facingMode:'user'},audio:false}:
          {video:false,audio:{echoCancellation:true}});
        if(ended||token!==version||document.hidden){s.getTracks().forEach(t=>t.stop());return}
        stream=s;on(s.getTracks()[0],'ended',()=>{if(token===version)stop()});
        if(video){
          v.srcObject=s;v.hidden=false;await v.play();
          if(token!==version)return;
          const canvas=document.createElement('canvas');canvas.width=48;canvas.height=24;
          const c=canvas.getContext('2d',{willReadFrequently:true});let prev;
          read=()=>{
            if(!v.videoWidth||v.readyState<2)return 0;
            c.drawImage(v,0,v.videoHeight*.3,v.videoWidth,v.videoHeight*.4,0,0,48,24);
            const frame=c.getImageData(0,0,48,24).data;
            let diff=0;
            if(prev)for(let i=1;i<frame.length;i+=4)diff+=Math.abs(frame[i]-prev[i]);
            prev=frame;return diff/(48*24*12);
          };
        }else{
          const analyser=ac.createAnalyser();analyser.fftSize=1024;
          source=ac.createMediaStreamSource(s);source.connect(analyser);
          const data=new Float32Array(1024);
          read=()=>{analyser.getFloatTimeDomainData(data);let sum=0;for(const a of data)sum+=a*a;return Math.sqrt(sum/data.length)*16};
        }
        bt.textContent='DISABLE '+label;msg(video?'Sweep across the middle, then hold still':'Clap or sing a short note');
      }catch{if(token===version){stop();msg('Unavailable · use the buttons or keyboard')}}
    });
    let sampleAt=0;
    return now=>{
      if(!stream||now<sampleAt)return;
      sampleAt=now+55;const level=read()||0;meter.value=Math.min(1,level);
      if(level<.27)armed=true;
      if(level>.6&&armed&&now-last>330){trigger();last=now;armed=false}
    };
  }
  function mediaPanel(cam){
    return '<div class="capture">'+(cam?'<video playsinline muted hidden></video>':'')+
      '<div>'+button('sensor',cam?'ENABLE CAMERA':'ENABLE MIC')+'<meter min="0" max="1" value="0"></meter><small id="device">Off · optional</small></div>'+
      '<p>'+(cam?'Motion triggers a strum. Choose chords by hand.':'Volume triggers a hit. Try headphones to avoid feedback.')+' Processed here only. Nothing is recorded or shared.</p></div>';
  }
  function practice(){
    const guitar=id==='guitar';
    const lessons=[[0,1,0,1],[2,1,3,0],[4,2,1,3],[5,3,5,0]];
    let level=0,chosen=0,active=false,clock=0,index=0,score=0,lastHit=-1,chain=0;
    const count=16,period=guitar?1200:650;
    layout(guitar?'Choose a chord with 1–6. Strum with Space or the gold button. Match 16 cues as they cross the line.':
      'Tap, press Space or clap as each pulse crosses the gold line. Keep a streak for bonus points.',
      '<div id="track"><b></b><i></i></div>'+
      (guitar?'<div class="lesson">'+button('nextlesson','Lesson 1')+'<strong></strong></div><div class="chord">'+
        '<div id="fret"></div><div><p>Low E to high E · X skip · O open</p><p>Dots show finger numbers. 1 index, 2 middle, 3 ring.</p>'+
        '<div class="chips">'+chords.map((v,i)=>button('chord'+i,(i+1)+' '+v.name)).join('')+'</div></div></div>':'')+
      '<div class="chips">'+button('strum',guitar?'STRUM':'TAP','go')+button('lesson','START ROUND')+'</div>'+mediaPanel(guitar));
    const cue=find('#track b');
    function chord(){return guitar?lessons[level][index%4]:0}
    function paint(){
      if(!guitar)return;
      const c=chords[chosen];
      find('.lesson strong').textContent=lessons[level].map(i=>chords[i].name).join('  →  ');
      find('#nextlesson').textContent='Lesson '+(level+1)+' ›';
      find('#fret').innerHTML='<strong>'+c.name+'</strong><div>'+[...c.frets].map((f,i)=>
        '<div><small>'+('EADGBe'[i])+'</small><em>'+(f==='0'?'O':f==='x'?'X':'')+'</em>'+
        (Number(f)>0?'<b style="top:'+((Number(f)-.5)*25)+'%">'+c.fingers[i]+'</b>':'')+'</div>').join('')+'</div>';
      chords.forEach((_,i)=>find('#chord'+i).setAttribute('aria-pressed',chosen===i));
    }
    function select(i){chosen=i;paint();if(!active)status(chords[i].name+' · '+chords[i].frets)}
    function play(){
      markPlayed();
      audio.unlock();
      if(guitar)pitches(chords[chosen]).forEach((n,i)=>audio.note(n,audio.now()+.025*i,true));
      else if(!find('#sensor').textContent.startsWith('DISABLE'))audio.pad(1);
      flash(find('#strum'));
      if(!active||index===lastHit)return;
      const diff=Math.abs(performance.now()-(clock+index*period));
      if(diff>period*.39)return;
      if(guitar&&chosen!==chord()){status('Switch to '+chords[chord()].name);return}
      lastHit=index;chain++;const perfect=diff<period*.14;
      score+=(perfect?100:60)+Math.min(5,chain-1)*10;
      status((perfect?'Perfect':'Good')+' ×'+chain+' · '+score);flash(cue);
    }
    const sample=sensor(guitar,play);
    function stop(){
      active=false;cue.hidden=true;
      find('#lesson').textContent='START ROUND';
      if(guitar)find('#nextlesson').disabled=false;
    }
    hide=()=>{stop();status('Round stopped')};
    tick=now=>{
      sample(now);if(!active)return;
      while(now>clock+index*period+period*.39){
        if(lastHit!==index){chain=0;status('Miss · '+score+' PTS')}
        if(++index===count){stop();finish(score,guitar?'Guitar':'Mic Check');return}
      }
      const delta=(now-clock-index*period)/period;
      cue.textContent=(guitar?chords[chord()].name:'♪')+' '+(index+1);
      cue.style.left=Math.min(95,Math.max(6,39-delta*75))+'%';
    };
    if(guitar){
      chords.forEach((_,i)=>click('#chord'+i,()=>select(i)));
      click('#nextlesson',()=>{level=(level+1)%lessons.length;select(lessons[level][0])});
    }
    click('#strum',play);
    click('#lesson',()=>{
      if(active)return hide();
      markPlayed();reset();active=true;cue.hidden=false;lastHit=-1;clock=performance.now()+1600;score=index=chain=0;
      if(guitar){lessonSeed=level+1;find('#nextlesson').disabled=true;select(chord())}
      find('#lesson').textContent='STOP';status('Watch the gold line');
    });
    input=k=>{
      if(guitar&&/^[1-6]$/.test(k)){select(+k-1);return true}
      if(k!==' ')return false;play();return true;
    };
    if(guitar&&invite) {level=(invite.seed-1)%lessons.length;chosen=lessons[level][0]}
    stop();paint();status('Free play');
  }

  // Echo games use a reproducible phrase so a lobby challenge stays fair.
  function echo(){
    const keys=id==='keys88', dance=id==='steps';
    const notes=[60,62,64,65,67,69,71,72];
    const pads=keys?['C','D','E','F','G','A','B','C5']:dance?['←','↑','↓','→']:['Kick','Snare','Hat','Bass','Crash','Tom'];
    const shortcut=keys?'asdfghjk':dance?'wasd':'asdfgh';
    const names=dance?['arrowleft','arrowup','arrowdown','arrowright']:[];
    const phrase=Array.from({length:10},()=>random(pads.length));
    layout('Play freely or start a round. Watch the lights and repeat the phrase. Each stage adds one more note. '+
      (dance?'Use the arrow keys or tap the tiles.':'Use the letter keys or tap the pads.'),
      '<div id="dots"></div><div class="bank '+id+'">'+pads.map((s,i)=>
        '<button style="--pad:'+colors[i]+'" data-i="'+i+'"><b>'+s+'</b><small>'+(dance?'':shortcut[i].toUpperCase())+'</small></button>').join('')+
      '</div><div class="chips">'+button('round','START ROUND','go')+button('repeat','REPLAY PHRASE')+'</div>');
    let length=3,phase='free',cursor=0,score=0,hints=0;
    const list=[...root.querySelectorAll('[data-i]')];
    function sound(i){
      if(keys)audio.note(notes[i]);else if(dance)audio.note([48,55,60,64][i]);else audio.pad(i);
      flash(list[i],235);
    }
    function display(){
      find('#dots').textContent=phase==='free'?'':Array.from({length},(_,i)=>i<cursor?'●':'○').join(' ');
      find('#round').textContent=phase==='free'?'START ROUND':'STOP';
      find('#repeat').disabled=phase!=='reply';
    }
    function free(){phase='free';cancel();list.forEach(b=>b.classList.remove('hit'));display();status('Free play')}
    hide=free;
    function demo(){
      phase='demo';cursor=0;display();status('Listen · '+length+' notes');
      const pace=(dance?570:640)-length*23;
      phrase.slice(0,length).forEach((n,j)=>after(()=>sound(n),420+j*pace));
      after(()=>{phase='reply';display();status('Your turn · '+score+' pts')},420+length*pace);
    }
    function press(i){
      markPlayed();
      if(phase==='demo')return;
      audio.unlock();sound(i);
      if(phase==='free'){status(pads[i]);return}
      if(i!==phrase[cursor]){free();finish(score,'Reached '+length+' notes');return}
      cursor++;score+=10;display();status('Your turn · '+score+' pts');
      if(cursor===length){
        score+=Math.max(0,50-hints*10);hints=0;
        if(length===phrase.length){free();finish(score,'Perfect set');return}
        length++;demo();
      }
    }
    list.forEach((b,i)=>{
      on(b,'pointerdown',e=>{e.preventDefault();press(i)});
      on(b,'click',e=>{if(e.detail===0)press(i)});
    });
    click('#round',()=>{
      if(phase!=='free')return free();
      markPlayed();audio.unlock();reset();length=3;score=0;hints=0;demo();
    });
    click('#repeat',()=>{if(phase==='reply'){score-=cursor*10;hints++;demo()}});
    input=k=>{
      const i=dance?names.indexOf(k):k.length===1?shortcut.indexOf(k):-1;
      if(i<0)return false;press(i);return true;
    };
    free();
  }
  function vinyl(){
    const deck=Array.from({length:12},(_,i)=>i%6);
    for(let i=11;i>0;i--){const j=random(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
    const cuts=['Mocha','Orbit','Pulse','Mint','Fever','Honey'];
    layout('Flip two records. Match all six pairs by sleeve and sound. Fewer flips win more points.',
      '<div class="crates">'+deck.map((_,i)=>'<button aria-label="Record '+(i+1)+'"><b>BB</b><small>'+String(i+1).padStart(2,'0')+'</small></button>').join('')+'</div>'+button('restart','RETRY LAYOUT'));
    const tiles=[...root.querySelectorAll('.crates button')];
    let first=-1,wait=false,tries=0,pairs=0;
    function close(i){
      const b=tiles[i];b.disabled=false;b.classList.remove('flip');b.style.removeProperty('--pad');
      b.querySelector('small').textContent=String(i+1).padStart(2,'0');b.setAttribute('aria-label','Record '+(i+1));
    }
    function update(){status(pairs+' / 6 pairs · '+tries+' turns')}
    tiles.forEach((b,i)=>on(b,'click',()=>{
      if(wait||b.disabled)return;markPlayed();audio.unlock();
      const n=deck[i];b.disabled=true;b.classList.add('flip');b.style.setProperty('--pad',colors[n]);
      b.querySelector('small').textContent=cuts[n];b.setAttribute('aria-label',cuts[n]);
      [0,3+n%2,7].forEach((d,j)=>audio.note(47+n*3+d,audio.now()+j*.08));
      if(first<0){first=i;return}
      const old=first;first=-1;tries++;
      if(n===deck[old])pairs++;
      else{wait=true;after(()=>{close(old);close(i);wait=false},820)}
      update();
      if(pairs===6)finish(Math.max(10,1200-45*(tries-6)),tries+' turns');
    }));
    click('#restart',()=>{
      reset();first=-1;wait=false;tries=pairs=0;
      tiles.forEach((_,i)=>close(i));update();
    });
    update();
  }
  if(id==='beats')beatLab();
  else if(id==='guitar'||id==='vocals')practice();
  else if(id==='wax')vinyl();
  else echo();
  function frame(t){if(ended)return;if(!document.hidden)tick(t);raf=requestAnimationFrame(frame)}
  if(id==='guitar'||id==='vocals')raf=requestAnimationFrame(frame);
  function suspend(){stopMedia();hide();audio.sound(false)}
  on(document,'visibilitychange',()=>{if(document.hidden)suspend();else audio.sound(sound)});
  on(window,'pagehide',suspend);
  return ()=>{ended=true;events.abort();stopMedia();hide();cancel();cancelAnimationFrame(raf);audio.end()};
}