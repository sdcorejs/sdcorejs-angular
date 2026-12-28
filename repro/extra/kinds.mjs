import { createServer } from 'node:http';
import { readFileSync, existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, basename } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const dir = process.argv[2];
assert(['before','after'].includes(dir));
const out = resolve(process.argv[3] ?? 'pending-ui',dir);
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
const {selectors} = require('playwright');
selectors.setTestIdAttribute('data-autoid');
const results=[];
const ids=['components-button-components-table-products-mobile-filter-open','components-table-products-mobile-filter'];

const catalogs = readdirSync(root).filter(f => f.endsWith('.js') && readFileSync(join(root,f),'utf8').includes('Bộ lọc') && readFileSync(join(root,f),'utf8').includes('core.component.table.mobile.filter-open'));
assert.equal(catalogs.length,1);
try {
 for(const [kind,heading] of [['operators','Mã'],['number','Số lượng'],['date','Ngày'],['datetime','Thời điểm']]){
   const ctx=await browser.newContext({...devices['Pixel 7'],locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
   const page=await ctx.newPage(),ax=await ctx.newCDPSession(page);
   await ax.send('Accessibility.enable');
   const dialog=page.getByRole('dialog');
   const folder=join(out,kind),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   mkdirSync(folder,{recursive:true});
   const state={browser:browser.version(),viewport:page.viewportSize(),view:kind,heading,captures:[]};
   let release,held=false;
   const waiting=new Promise(r=>{release=r});
   try{
    await page.route('**/'+catalogs[0],async route=>{held=true;await waiting;await route.continue()});
    await page.goto(url+'/',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'Filter',exact:true}).tap();
    assert(held);
    await dialog.getByRole('button',{name:heading,exact:true}).tap();
    await expect(dialog.getByRole('heading',{name:heading,exact:true})).toBeVisible();
    const field=dialog.locator('input:not([type=radio]):not([type=hidden])').first();
    const original=await field.elementHandle();
    await field.focus();
    const save=async(step,label)=>{
      await expect(field).toBeFocused();
      await expect(field).toHaveAccessibleName(label);
      assert(await field.evaluate((node,old)=>node===old,original));
      const {nodes}=await ax.send('Accessibility.getFullAXTree');
      const focused=nodes.find(n=>!n.ignored&&n.properties?.some(p=>p.name==='focused'&&p.value.value)&&n.role?.value!=='RootWebArea');
      const name=focused?.name?.value,role=focused?.role?.value;
      const aria=await page.locator('body').ariaSnapshot();
      await page.screenshot({path:join(folder,step+'.png'),animations:'disabled',scale:'css',fullPage:true});
      state.captures.push({step,aria,focusedControl:{role,name,focused:true,sameElement:true}});
      writeFileSync(join(folder,'accessibility.json'),JSON.stringify(state,null,2)+'\n');
      console.log(kind,step,role,JSON.stringify(name));
      assert.equal(name,label);
    };
    await save('01-pending','Value');
    release();
    await page.waitForLoadState('networkidle');
    await save('02-loaded','Giá trị');
    await page.locator('fixture-app main > footer button').filter({hasText:'English'}).dispatchEvent('click');
    await save('03-english','Value');
    assert.deepEqual(errors,[]);
    results.push({...state,captures:state.captures.length});
   }catch(e){
     console.log('FAIL',kind,e.message.slice(0,360),(await page.locator('body').ariaSnapshot()).slice(-700));
     process.exitCode=1;
   }finally{release();await ctx.close()}
 }
 writeFileSync(join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
}finally{await browser.close();server.close()}
