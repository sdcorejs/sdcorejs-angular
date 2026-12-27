import { createServer } from 'node:http';
import { readFileSync, existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, basename } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const dir = process.argv[2], mode = process.argv[3] ?? 'inspect';
const require = createRequire(resolve(dir,'package.json'));
const {chromium, devices} = require('playwright');
const root = resolve(dir,'dist/browser');
const server = createServer((req,res)=>{
 const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname.slice(1));
 const path = join(root,extname(name) ? name : 'index.html');
 if (!path.startsWith(root + (process.platform==='win32' ? '\\':'/')) || !existsSync(path)) return res.writeHead(404).end();
 const type = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml'}[extname(path)]||'application/octet-stream';
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
 res.end(readFileSync(path));
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const url = 'http://127.0.0.1:'+server.address().port;
const browser = await chromium.launch({channel:'chrome',headless:true});
console.log('Chrome',browser.version());
const {expect} = require('@playwright/test');
const labels={
  vi:['Trang đầu','Trang trước','Trang sau','Trang cuối','Đang hiển thị'],
  en:['First page','Previous page','Next page','Last page','Showing'],
  ja:['最初のページ','前のページ','次のページ','最後のページ','表示中'],
  ko:['첫 페이지','이전 페이지','다음 페이지','마지막 페이지','표시 중'],
  zh:['首页','上一页','下一页','末页','显示']
};
const results=[];
try {
 for (const device of ['desktop','pixel7']) {
  const mobile=device==='pixel7';
  for (const lang of Object.keys(labels)) {
   const context=await browser.newContext({
    ...(mobile?devices['Pixel 7']:{viewport:{width:1280,height:720}}),locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh',
    storageState:{cookies:[],origins:[{origin:url,localStorage:[{name:'sd-core.language',value:lang}]}]}
   });
   let release;
   const barrier=new Promise(resolve=>{release=resolve});
   try {
    const page=await context.newPage();
    const states=[],errors=[],held=[];
    page.on('pageerror',e=>errors.push(e.message));
    const output=join('delayed-output',device,lang);
    mkdirSync(output,{recursive:true});
    const chunks=readdirSync(root).filter(name=>{
     if(!name.endsWith('.js'))return false;
     const content=readFileSync(join(root,name),'utf8');
     const entry=content.match(/["'`]core\.component\.table\.paginator\.next-page["'`]\s*:\s*["'`]([^"'`]+)["'`]/);
     return entry?.[1]===labels[lang][2];
    });
    assert.equal(chunks.length,1);
    assert(!chunks[0].startsWith('main-'));
    await page.route('**/*.js',async route=>{
     const name=basename(route.request().url());
     if(chunks.includes(name)){held.push(name);await barrier}
     await route.continue();
    });
    await page.goto(url+'/alpha/product?case='+(mobile?'unknown':'slow'),{waitUntil:'domcontentloaded'});
    const pager=page.getByRole('group').filter({has:page.getByRole('button')});
    const button=name=>pager.getByRole('button',{name,exact:true});
    const cell=name=>page.getByRole('cell',{name,exact:true});
    await expect(cell('SP-0001')).toBeVisible({timeout:15000});
    const same=await pager.elementHandle();
    await button('Next page').focus();
    const nextControl=await button('Next page').elementHandle();
    const capture=async (state,locale,index)=>{
      const [first,prev,next,last,size]=locale==='pending'?
       ['First page','Previous page','Next page','Last page','Items per page:']:labels[locale];
      await expect(pager.getByRole('button')).toHaveCount(mobile?2:4);
      for(const name of (mobile?[prev,next]:[first,prev,next,last])) await expect(button(name)).toBeVisible();
      if(mobile) await expect(pager.getByRole('combobox')).toHaveCount(0);
      else await expect(pager.getByRole('combobox',{name:size,exact:true})).toBeVisible();
      if(index===0) await expect(button(prev)).toBeDisabled(); else await expect(button(prev)).toBeEnabled();
      await expect(button(next)).toBeEnabled();
      const vi=(locale==='pending'?lang:locale)==='vi';
      await expect(pager).toContainText((index===0?'1-5':'6-10')+(mobile?'':vi?'/1.234':'/1,234'));
      assert(await pager.evaluate((el,original)=>el===original,same));
      assert(await button(next).evaluate((el,original)=>el===original,nextControl));
      if(state!=='03-switch') await expect(button(next)).toBeFocused();
      const aria=await pager.ariaSnapshot();
      const controls=await pager.getByRole('button').or(pager.getByRole('combobox')).evaluateAll(controls=>controls.map(el=>({label:el.getAttribute('aria-label'),labelledby:el.getAttribute('aria-labelledby'),title:el.getAttribute('title'),disabled:!!el.disabled||el.getAttribute('aria-disabled')==='true',focused:el===document.activeElement})));
      await page.screenshot({path:join(output,state+'.png'),scale:'css',animations:'disabled'});
      states.push({state,locale,aria,controls});
    };
    await capture('01-pending','pending',0);
    assert.deepEqual(held,chunks);
    const response=page.waitForResponse(r=>basename(r.url())===chunks[0]);
    release();
    assert.equal((await response).status(),200);
    // The default English names and the English catalog can coincide on Pixel.
    // Wait for the translated search region to also be named before measuring.
    await expect(page.getByRole('search',{name:/\S+/})).toBeVisible();
    await capture('02-ready',lang,0);
    const target=lang==='vi'?'en':'vi';
    await page.getByRole('button',{name:target==='vi'?'Tiếng Việt':'English',exact:true}).click();
    await capture('03-switch',target,0);
    await button(labels[target][2]).press('Enter');
    await expect(cell('SP-0006')).toBeVisible();
    await capture('04-page2',target,1);
    assert.deepEqual(errors,[]);
    results.push({device,viewport:page.viewportSize(),total:mobile?'unknown':'known',initial:lang,target,held,states});
    console.log('PASS',device,lang,'->',target,states.length,'states');
   } finally {release();await context.close()}
  }
 }
 assert.equal(results.length,10);
 writeFileSync('delayed-output/roles.json',JSON.stringify({sourceSha:'814a2337e3ddf4a030b4c97132e58be5e1b3234d',chrome:browser.version(),results},null,2)+'\n');
} finally {await browser.close();server.close();}
