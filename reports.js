import {SOCIAL_AUTH} from './config.js';
const challenge=new URLSearchParams(location.hash.slice(1)).get('start');
if(/^[a-zA-Z0-9_-]{43}$/.test(challenge||'')){
  sessionStorage.setItem('hub-return','yes');
  const auth=new URL('/auth/v1/authorize',SOCIAL_AUTH.url);
  auth.search=new URLSearchParams({provider:'google',redirect_to:location.origin+'/?account=return',code_challenge:challenge,code_challenge_method:'s256',prompt:'select_account'});
  location.replace(auth.href);
}else location.replace('https://hub.t1bang.com/');
