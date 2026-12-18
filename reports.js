import {supabase} from './player-services.js';
const $=id=>document.getElementById(id);
let selected=null;
const list=[['cruizin','GTA380','--orange'],['quest','Quest of Champions','--red'],['vendetta','T1 Vs.','--pink'],['guerilla','Gorilla City 2032','--green'],['gamerboy','Gamer Boyz','--cyan'],['blankman','Blankman','--gold'],['tiny','Tiny Prompters','--violet']];
const reader=window.arcadeReader={active:false,host:{list,names:{},kinds:{},filters:()=>({selected,dev:$('dev').value||null})},
  async call(fn,body){
    if(fn!=='hub_arcade_games'||!reader.active)throw Error();
    const {data,error}=await supabase.rpc(fn,{...body,p_key:null});
    if(error){
      if(error.code==='42501'||error.code==='PGRST301')lock('This account does not have access.');
      throw error;
    }
    return data;
  }};
function lock(message){
  reader.active=false;$('app').hidden=true;$('login').hidden=false;$('message').textContent=message;
  $('google').hidden=false;
}
$('google').onclick=async()=>{
  sessionStorage.setItem('bba-report-login','yes');
  const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/?account=return',queryParams:{prompt:'select_account'}}});
  if(error)lock('Google sign-in unavailable. Try again.');
};
$('logout').onclick=async()=>{
  lock('Signing out…');
  await supabase.auth.signOut({scope:'local'});location.replace('/reports.html');
};
supabase.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')lock('Signed out.');});
for(const d of [1,7,30,90]){
  const btn=document.createElement('button');btn.dataset.d=d;btn.textContent=d+'D';btn.className=d===30?'btn on':'btn';
  btn.onclick=()=>{$('range').querySelector('.on').classList.remove('on');btn.classList.add('on');};
  $('range').append(btn);
}
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-game],[data-clear],[data-tab]');
  if(!target)return;
  if(target.dataset.tab){$('v-games').scrollIntoView();return;}
  selected=target.dataset.game||null;$('pick').value=selected||'';
});
$('pick').onchange=()=>{selected=$('pick').value||null;};
const {data:{session}}=await supabase.auth.getSession();
$('logout').hidden=!session;
if(!session)lock('Use the Google account approved for game analytics.');
else {
  reader.active=true;
  try{
    await reader.call('hub_arcade_games',{p_days:1,p_device:null});
    if(reader.active){
      $('login').hidden=true;$('app').hidden=false;
      const script=document.createElement('script');script.src='/hub-time.js';
      script.onload=()=>{for(const [id,title] of [...list].sort((a,b)=>a[1].localeCompare(b[1])))$('pick').add(new Option(title,id));};
      script.onerror=()=>lock('Reports could not load. Refresh to retry.');
      document.head.append(script);
    }
  }catch{if(reader.active)lock('Reports unavailable. Refresh to retry.');}
}
