// Study 74 • Aim for 60. Resolution follows the real frame time, tries a step up only now and then, and knows a phone in low-power mode (locked to 30).
function db(){
 const S=[1,.86,.74,.64];let k=0,list=[],good=0,wait=6,tried=0,since=0,lock=0,from=0;
 const clear=()=>{list=[];good=0},reset=()=>{clear();k=0;lock=0;wait=6;tried=0;since=0};
 function sample(dt){
  if(!(dt>0)){list=[];return false}
  dt=Math.min(dt,.18);list.push(dt);since+=dt;let sum=0;for(const x of list)sum+=x;if(sum<1||list.length<12)return false;
  const a=list.slice().sort((x,y)=>x-y),mid=a[a.length>>1],goal=lock?.0345:.0172,slow=a.filter(x=>x>goal*1.35).length/a.length,flat=a.filter(x=>x>.031&&x<.0358).length/a.length,was=k;list=[];
  // every frame exactly 1/30 however small the picture gets: that is the phone's own limit, so give the sharpness back
  if(!lock&&k>=2&&flat>.9&&from>.031&&from<.0358){lock=1;k=0;good=0;return was!==k}
  if(slow>.3){good=0;if(k<S.length-1){if(tried&&since<12)wait=Math.min(64,wait*2);from=mid;k=Math.min(S.length-1,k+(mid>.041?2:1));since=0;tried=0}}
  else if(slow<.05&&k&&!lock){if(++good>=wait){k--;good=0;tried=1;since=0}}else good=0;
  return was!==k}
 return{sample,reset,get scale(){return S[k]},get step(){return k},get locked(){return !!lock}}}
// screens that refresh 120 times a second get every second one on phones: half the heat, no lost smoothness
var beat74=(()=>{let n=0,min=99,last=0;const a=[];return t=>{const d=t-last;last=t;if(n<90&&d>2&&d<40){a.push(d);if(++n===90){a.sort((x,y)=>x-y);min=a[45]}}return min<9.6}})();
