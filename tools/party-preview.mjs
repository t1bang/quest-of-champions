// Local QA only. Run from the repository root with node tools/party-preview.mjs.
// Three separate clients, the real room state machine, synthetic users, no live writes.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { create, apply, code } from '../supabase/functions/arcade-party/room.js';
const rooms = new Map();
const base = 'http://127.0.0.1:8964';
const clients = ['Host', 'Guest', 'Viewer'].map((name) => ({
  name,
  id: crypto.randomUUID(),
  points: 0,
  friends: 0,
}));
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{background:#100b17;color:#ffdf9a;font:16px system-ui;margin:10px}iframe{width:390px;height:min(844px,94vh);border:1px solid #835e94;border-radius:18px}main{display:flex;gap:10px;flex-wrap:wrap}header{margin-bottom:6px}
</style><header>BIG BANG ARCADE · LOCAL QA · 390 px / player</header><main>${clients.map((_, i) => '<iframe src="/client?i=' + i + '"></iframe>').join('')}</main>`;
const screen = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/party/party.css"><button id="parties"></button>
<div id="panel"><div class="box"><button class="x">×</button><div id="pbody"></div></div></div><div id="toast"></div>
<script type="module">
import {partyClient} from './party/client.js';
const i=Number(new URL(location).searchParams.get('i')), $=s=>document.querySelector(s);
const saved=new Map();let dispose;
const realtime={functions:{async invoke(_,o){
  const response=await fetch('/send?i='+i,{method:'POST',body:JSON.stringify(o.body)});
  return response.ok?{data:await response.json()}:{error:{context:response}};
}},channel(id){
  const bus=new BroadcastChannel(id),handlers={};
  bus.onmessage=({data})=>handlers[data.event]?.(data);
  return {state:'joined',on(_,filter,fn){handlers[filter.event]=fn;return this},subscribe(fn){fn('SUBSCRIBED')},async send(data){bus.postMessage(data)},close(){bus.close()}};
},removeChannel:c=>c.close()};
const client=partyClient({supabase:realtime,credentials:()=>({pid:String(i)}),name:()=>['Host','Guest','Viewer'][i],join:()=>{},store:{get:k=>saved.get(k),set:(k,v)=>saved.set(k,v)},
 show(html,fn){dispose?.();dispose=fn;$('#panel').hidden=false;$('#pbody').innerHTML=html},
 free:()=>true,toast(t){const e=$('#toast');e.classList.add('on');e.textContent=t;setTimeout(()=>e.classList.remove('on'),2000)},
 openGame(){},stats:{start(){},finish(){}},hub(){},cues:{unlock(){},play(){}}
});
$('.x').onclick=()=>{dispose?.();$('#pbody').replaceChildren();$('#panel').hidden=true};
client.open();
const control=new BroadcastChannel('qa');
control.onmessage=({data})=>{if(i!==0&&data.code&&!document.getElementById('pt-lobby'))client.enter({code:data.code})};
if(i===0){
 const auto=setInterval(()=>{const code=$('.pt-share b')?.textContent;if(code){control.postMessage({code});clearInterval(auto)}},250);
 setTimeout(()=>$('[data-do=create]')?.click(),650);
}
</script>`;
createServer(async (req, res) => {
  const u = new URL(req.url, base),
    path = u.pathname;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'self'",
  );
  try {
    if (req.headers.host !== '127.0.0.1:8964') throw Error('Local only');
    if (path === '/send') {
      if (req.headers.origin !== base || req.method !== 'POST') throw Error('Local only');
      let text = '';
      for await (const piece of req) {
        text += piece;
        if (text.length > 12000) throw Error('Too long');
      }
      const cmd = JSON.parse(text),
        me = clients[Number(u.searchParams.get('i'))];
      const fresh = ['create', 'publish'].includes(cmd.action);
      const key = fresh ? code() : cmd.code;
      if (fresh) rooms.set(key, { rev: 1, state: create(me, cmd, Date.now()) });
      const row = rooms.get(key);
      if (cmd.action === 'profile') {
        res.end(JSON.stringify({ me }));
        return;
      }
      if (!row) throw Error('Check your code');
      const state = structuredClone(row.state);
      if (!fresh && apply(state, me, cmd, Date.now()).changed) {
        row.rev++;
        row.state = state;
      }
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify(cmd.action === 'leave' ? { left: true } : { me, state, code: key, rev: row.rev }),
      );
      return;
    }
    if (path === '/' || path === '/client') {
      res.setHeader('Content-Type', 'text/html;charset=utf-8');
      res.end(path === '/' ? html : screen);
      return;
    }
    if (
      !/^\/(?:party\/|physics\/|vendor\/|assets\/sports\/|game-services\.|player-services\.|config\.|style\.|air-hockey\.)[a-zA-Z0-9/_.-]+$/.test(
        path,
      ) ||
      path.includes('..')
    )
      throw Error('Not found');
    const file = resolve('.' + path);
    res.setHeader(
      'Content-Type',
      path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'image/webp',
    );
    res.end(await readFile(file));
  } catch (e) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: e.message }));
  }
}).listen(8964, '127.0.0.1', () => console.log(base));
