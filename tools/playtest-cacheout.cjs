// Run with node tools/playtest-cacheout.cjs. No live token, score or account requests.
// CHROME may point at an installed Chromium. Pass --gl to exercise the full WebGL lobby too.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.webp':'image/webp', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.ttf':'font/ttf', '.mp4':'video/mp4', '.mp3':'audio/mpeg'};
let charges = 0, mode = '', requested = [], blocked = 0;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const name = url.pathname;
  if (name.startsWith('/api/')) {
    if (url.searchParams.get('a') === 'spend') charges++;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({pid:'test', key:'test', player:{name:'Cabinet QA',tokens:5-charges,earned:5,closet:[],claims:[],badge:''}, rows:[],players:[],peers:[]}));
    return;
  }
  const file = path.resolve(root, '.'+name+(name.endsWith('/')?'index.html':''));
  if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404); res.end(); return;
  }
  if (name.startsWith('/games/cache-out/')) requested.push(name);
  if (name.endsWith('/geometry.bin')) {
    if (mode === 'offline' || (mode === 'first' && !blocked)) {
      blocked++; res.writeHead(503); res.end(); return;
    }
    if (mode === 'slow') { setTimeout(()=>res.end('interrupted'),1200); return; }
  }
  if (name.endsWith('/machines.bin') && mode === 'sprites') {
    blocked++; res.writeHead(503); res.end(); return;
  }
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
async function test(scenario, gl = false) {
  const browser = await chromium.launch({
    executablePath:process.env.CHROME || undefined,
    args: gl ? ['--enable-unsafe-swiftshader','--use-angle=swiftshader'] : ['--disable-webgl']
  });
  try {
    mode=scenario; requested=[]; blocked=charges=0;
    console.log("START",scenario);
    const phone=scenario==='phone';
    const page = await browser.newPage({viewport:phone?{width:390,height:844}:{width:860,height:540},isMobile:phone,hasTouch:phone});
    const errors=[];
    page.setDefaultTimeout(gl?90000:15000);
    page.on('pageerror',e=>errors.push(e.message));
    const origin='http://127.0.0.1:'+server.address().port;
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    await page.addInitScript(name=>{
      if (window.top===window && name!=='guest') localStorage.setItem('bba-auth',JSON.stringify({pid:'test',key:'test'}));
      if (name==='compat') window.DecompressionStream=undefined;
    },scenario);
    await page.goto(origin+(gl?'/?cabinet=cacheout':'/'));
    if(scenario!=='guest') await page.waitForFunction(()=>document.querySelector('#tok b').textContent==='5');
    await page.locator('#genter').click();
    if (!gl) {
      await page.locator('#map').click();
      await page.locator('[data-go=cacheout]').click();
    }
    await page.getByRole('heading',{name:'Cache Out',exact:true}).waitFor();
    if(scenario==='guest'){
      await page.getByLabel('Guest nickname').fill('Cabinet QA');
      await page.getByRole('button',{name:'PLAY AS GUEST'}).click();
      assert.equal(charges,0);
    }
    await page.locator('#gplay').click();
    if(scenario==='offline') {
      await page.getByRole('alert').filter({hasText:'No token was spent'}).waitFor();
      assert.equal(charges,0); assert.equal(blocked,2);
      mode='ok';
      await page.locator('#gplay').click();
    }
    if(scenario==='slow') {
      await page.locator('#launchScreen span').filter({hasText:'%'}).waitFor();
      await page.locator('#cancelGame').click();
      await page.locator('#gf').waitFor({state:'hidden'});
      await page.waitForTimeout(1350);
      assert.equal(charges,0);
    } else {
      const game=page.frameLocator('#gf iframe');
      await page.locator('#launchScreen').waitFor({state:'hidden'});
      await game.locator('#enter:enabled').waitFor();
      assert.equal(charges,1);
      assert.equal(requested.some(n=>n.endsWith('/viewer.js')),false);
      assert.equal(requested.some(n=>n.endsWith('/19.webp')),scenario==='sprites');
      if(scenario==='first')assert.equal(blocked,1);
      if(scenario==='compat')assert(requested.some(n=>n.endsWith('inflate.js')));
      if(scenario==='viewer'){
        await game.locator('#toCab').click();
        await game.locator('#runGame').click();
      }else await game.locator('#enter').click();
      await game.locator('#continue').click();
      await game.locator(scenario==='sprites'?'#duo':'#go').click();
      await game.locator('#opsButton').waitFor();
      await page.waitForTimeout(500);
      assert.equal(charges,1);
      if(process.env.SCREENSHOTS) await page.screenshot({path:path.join(process.env.SCREENSHOTS,scenario+'.jpg')});
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',scenario,'token spends',charges);
  } finally {await browser.close();}
}
server.listen(0,'127.0.0.1',async()=>{
  try {
    const scenarios = process.argv.slice(2).filter(arg=>arg!=='--gl');
    for(const name of scenarios.length?scenarios:['phone','guest','first','offline','slow','sprites','compat','viewer']) await test(name);
    if(process.argv.includes('--gl'))await test('webgl',true);
  } catch(e) { console.error(e); process.exitCode=1; }
  finally {server.close();}
});
