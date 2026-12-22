// Coordinates in the approved 1672 x 941 title artwork.
export async function mountHome({games, openGame, openProfile, enter, toggleMute, player, muted, join, toast}) {
  const $ = s => document.querySelector(s);
  const gate = $('#gate'), panel = $('#panel'), shell = $('#gf');
  const art = new Image();
  art.src = new URL('./arcade-home.webp', import.meta.url);
  await art.decode();
  if (gate.hidden || art.naturalWidth !== 1672) return;
  const picks = [
    ['bbvs',30,580,322,332],['cruizin',368,574,310,343],['cedar',687,574,309,343],
    ['cacheout',1007,574,312,343],['vendetta',1328,574,324,343]
  ];
  const cabinets = [['quest',0,0,338,462],['golf',345,116,157,320],['midas',1164,116,203,330],['cedar',1372,71,300,395]];
  const titles = {cruizin:'GTA 380',vendetta:'T1 VS',bbvs:'Big Bang VS'};
  const byId = new Map(games.filter(g=>g.play).map(g=>[g.id,{...g,title:titles[g.id]||g.title}]));
  const home = document.createElement('nav');
  home.id='bbaHome'; home.setAttribute('aria-label','Big Bang Arcade');
  home.innerHTML = '<div class="scene"><div class="tools"></div></div><div class="rail"><strong>QUICK PLAY</strong></div><div class="covers"></div>';
  const scene=home.children[0], tools=scene.firstChild, rail=home.children[1], covers=home.children[2];
  function button(parent,label,fn,rect) {
    const b=document.createElement('button');
    b.type='button'; b.setAttribute('aria-label',label); b.title=label;
    if(rect){
      const [x,y,w,h]=rect;
      b.style.cssText='--x:'+x+';--y:'+y+';--w:'+w+';--h:'+h;
    }
    b.onclick=fn;parent.append(b);return b;
  }
  const account=button(tools,'Sign in',()=>openProfile(player() ? 'guest' : 'signin'));
  const sound=button(tools,'Music',()=>{toggleMute();sync()});
  function sync(){
    const p=player();
    // The Cedar cabinet may open while a returning player's session is loading.
    if(p){
      const prompt=$('#pbody form#quickNick[data-game="cedar"]');
      const play=$('#pbody #gplay');
      if(prompt && play){
        const focused=prompt.contains(document.activeElement);
        prompt.remove();
        play.hidden=false;
        if(focused)play.focus({preventScroll:true});
      }
    }
    account.textContent=p ? 'ACCOUNT' : 'SIGN IN';
    account.title=p ? p.name+' · '+p.tokens+' tokens' : 'Sign in';
    account.setAttribute('aria-label',account.title);
    sound.setAttribute('aria-pressed',String(!muted()));
    sound.title=muted()?'Turn music on':'Mute music';
    sound.setAttribute('aria-label',sound.title);
    sound.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M2 9H6L12 4V20L6 15H2Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="'+(muted()?'M15 9L22 16M22 9L15 16':'M15 8Q19 12 15 16M18 5Q25 12 18 19')+'"/></svg>';
  }
  sync();
  const observer = new MutationObserver(sync);
  observer.observe($('#who'),{childList:true,subtree:true,characterData:true});
  observer.observe($('#snd'),{attributes:true,attributeFilter:['class']});
  function choose(id){
    const g=byId.get(id);
    if(!g || !panel.hidden || !shell.hidden)return;
    openGame(g);
    const play=$('#gplay');
    if(!play || player() || $('#pbody form#quickNick') || id==='cacheout')return;
    const f=document.createElement('form');
    f.id='quickNick'; f.className='cf'; f.dataset.game=id;
    f.innerHTML='<input aria-label="Player name" placeholder="PLAYER NAME" minlength="2" maxlength="16" required autocomplete="off"><button class="btn go">JOIN FREE</button>';
    play.before(f);
    play.hidden=true;
    f.onsubmit=async e=>{
      e.preventDefault();const submit=f.lastChild;submit.disabled=true;
      try{
        await join(f.firstChild.value);
        if(!player())throw Error('Unable to join. Please retry.');
        if(f.isConnected){f.remove();play.hidden=false;play.focus();}
      }catch(err){toast(err.message)}finally{submit.disabled=false}
    };
  }
  const enterBtn=button(scene,'Enter the Arcade',()=>{
    if(!player() && !$('#gname').hidden) {
      openProfile('guest');
    } else enter();
  },[506,352,656,122]);
  enterBtn.className='enter';
  for(const [id,...r] of cabinets) button(scene,byId.get(id).title,()=>choose(id),r).className='cab';
  const dialog=document.createElement('dialog'); dialog.id='bbaGames'; dialog.setAttribute('aria-label','All games');
  dialog.innerHTML='<header>ALL GAMES</header><div></div>';
  button(dialog.firstChild,'Close games',()=>dialog.close()).textContent='✕';
  for(const g of byId.values()){
    const b=button(dialog.lastChild,g.title,()=>{dialog.close();choose(g.id)});
    b.textContent=g.title;
    b.style.borderLeftColor=g.color;
  }
  button(rail,'All games',()=>dialog.showModal()).textContent='ALL GAMES ›';
  for(const [id,...r] of picks)button(covers,byId.get(id).title,()=>choose(id),r);
  home.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    const list=[...covers.children],i=list.indexOf(e.target);
    if(e.key==='ArrowUp'&&i<2)return enterBtn.focus();
    const step={ArrowRight:1,ArrowLeft:-1,ArrowUp:-2,ArrowDown:2}[e.key];
    list[i<0?0:(i+step+list.length)%list.length].focus();
  });
  dialog.onkeydown=e=>e.stopPropagation();
  let last;
  home.addEventListener('focusin',e=>last=e.target);
  const layers=new MutationObserver(()=>{
    if(gate.hidden){home.inert=true;return;}
    home.inert=!panel.hidden||!shell.hidden;
    if(!home.inert){sync();last?.focus({preventScroll:true})}
    else if(!panel.hidden)panel.querySelector('.x').focus({preventScroll:true});
  });
  for(const layer of [panel,shell,gate])layers.observe(layer,{attributes:true,attributeFilter:['hidden']});
  gate.prepend(home);gate.append(dialog);gate.classList.add('hasHome');
}
