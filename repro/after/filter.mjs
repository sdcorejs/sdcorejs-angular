import { createServer } from 'node:http';
import { readFileSync, existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, basename } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const dir = process.argv[2], mode = process.argv[3] ?? 'inspect';
const require = createRequire(resolve(dir,'package.json'));
const {chromium, devices} = require('playwright');
const root = resolve(dir,'dist/browser');
const catalogs = readdirSync(root).filter(f => f.endsWith('.js') && readFileSync(join(root,f),'utf8').includes('Bộ lọc') && readFileSync(join(root,f),'utf8').includes('core.component.table.mobile.filter-open'));
console.log({catalogs});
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
assert.equal(catalogs.length,1);
assert(!catalogs[0].startsWith('main-'));
const results=[];
const ids=['components-button-components-table-products-mobile-filter-open','components-table-products-mobile-filter'];
try{
 for(const device of ['pixel7','desktop']) {
  const mobile=device==='pixel7';
  for(const cards of [false,true]) for(const scenario of (dir==='before'?['slow']:mobile?['slow','cold','disabled']:['cold','disabled'])) {
   const ctx=await browser.newContext({...(mobile ? devices['Pixel 7']:{viewport:{width:1280,height:720}}),locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
   const page=await ctx.newPage();
   const errors=[],held=[];
   page.on('pageerror',e=>errors.push(e.message));
   const state={device,scenario,view:cards?'cards':'table',viewport:page.viewportSize(),browser:browser.version(),captures:[]};
   const folder=join('ui',dir,device,(cards?'cards-':'table-')+scenario);
   mkdirSync(folder,{recursive:true});
   const id=ids[Number(cards)];
   const trigger=page.getByTestId(id);
   const byName=name=>page.getByRole('button',{name,exact:true});
   const vi=cards?'Bộ lọc, 0 đang lọc':'Bộ lọc', en=cards?'Filters, 0 active':'Filter';
   const named=(name)=>byName(name).and(trigger);
   const save=async (step)=>{
     await page.screenshot({path:join(folder,step+'.png'),scale:'css',animations:'disabled',fullPage:true});
     const aria=await page.locator('body').ariaSnapshot();
     const buttons=await page.getByRole('button',{includeHidden:true}).evaluateAll(nodes=>nodes.map(e=>({
      text:e.textContent.trim().replace(/\s+/g,' ').slice(0,90),autoId:e.getAttribute('data-autoid'),
      label:e.getAttribute('aria-label'),title:e.getAttribute('title'),labelledby:e.getAttribute('aria-labelledby'),
      disabled:e.disabled||e.getAttribute('aria-disabled')==='true',focused:e===document.activeElement
     })));
     const focus=await page.evaluate(()=>({tag:document.activeElement.tagName,name:document.activeElement.getAttribute('aria-label'),id:document.activeElement.getAttribute('data-autoid')}));
     state.captures.push({step,aria,buttons,focus});
     writeFileSync(join(folder,'accessibility.json'),JSON.stringify(state,null,2)+'\n');
   };
   let release;
   const pending=new Promise(r=>{release=r});
   try{
    if(scenario==='slow')await page.route('**/*.js',async route=>{
     if(catalogs.includes(basename(route.request().url()))){held.push(basename(route.request().url()));await pending}
     await route.continue();
    });
    const params=new URLSearchParams();
    if(cards)params.set('cards','1');
    if(scenario==='disabled')params.set('disabled','1');
    await page.goto(url+'/?'+params.toString(),{waitUntil:'domcontentloaded'});
    await page.getByText('SP-001',{exact:true}).first().waitFor({state:'visible',timeout:18000});
    if(mode==='inspect'){
      release();
      console.log(state.view,device,await page.locator('body').ariaSnapshot());
      if(mobile) console.log(await trigger.count(), await page.getByRole('button').evaluateAll(b=>b.map(x=>[x.getAttribute('data-autoid'),x.getAttribute('aria-label')])));
      if(mobile&&await trigger.count()){await trigger.press('Enter');await expect(page.getByRole('dialog')).toBeVisible();console.log((await page.locator('body').ariaSnapshot()).slice(-1700))}
      continue;
    }
    if(!mobile || scenario==='disabled') {
     if(scenario==='slow'){assert.deepEqual(held,catalogs);release();}
     await byName('English').click();
     await expect(page.getByText(/· en ·/)).toBeVisible();
     await byName('Tiếng Việt').click();
     await expect(page.getByText(/· vi ·/)).toBeVisible();
     for(const key of ids)await expect(page.getByTestId(key)).toHaveCount(0);
     await save('01-no-opener');
    } else {
     await expect(trigger).toHaveCount(1);
     await expect(page.getByTestId(ids[Number(!cards)])).toHaveCount(0);
     const original=await trigger.elementHandle();
     const same=async()=>assert(await trigger.evaluate((el,first)=>el===first,original));
     if(scenario==='slow'){
       assert.deepEqual(held,catalogs);
       const target=dir==='before'?named(''):named('Filter');
       await expect(target).toBeVisible();
       await target.focus();
       await expect(target).toBeFocused();
       await save('01-pending');
       release();
     }
     await expect(page.getByRole('search',{name:/\S+/})).toBeVisible();
     const ready=dir==='before'&&!cards?named(''):named(vi);
     await expect(ready).toBeVisible();await same();
     if(scenario==='slow')await expect(ready).toBeFocused();
     if(cards)await expect(ready).toContainText('Bộ lọc');
     else await expect(ready).not.toContainText('Bộ lọc');
     await save('02-ready');
     if(dir==='before') {
       if(!cards)await expect(named(vi)).toHaveCount(0);
       await byName('English').click();
       await expect(cards?named(en):named('')).toBeVisible();
       await expect(page.getByText(/· en ·/)).toBeVisible();
       await save('03-en');
     } else {
       await byName('English').focus();
       for(let tabs=0;tabs<24;tabs++){
         await page.keyboard.press('Shift+Tab');
         if(await named(vi).evaluate(el=>el===document.activeElement))break;
       }
       await expect(named(vi)).toBeFocused();
       await save('03-focus');
       await page.keyboard.press('Enter');
       const dialog=page.getByRole('dialog');
       await expect(dialog).toBeVisible();
       await expect(dialog.getByRole('heading',{name:'Bộ lọc',exact:true})).toBeVisible();
       await save('04-enter');
       await page.keyboard.press('Escape');
       await expect(dialog).toHaveCount(0);
       await expect(named(vi)).toBeFocused();
       await save('05-escape');
       // Trigger the same host locale action without transferring focus to the footer.
       await byName('English').dispatchEvent('click');
       await expect(named(en)).toBeVisible();await same();
       await expect(named(en)).toBeFocused();
       if(cards)await expect(named(en)).toContainText('Filter');
       await save('06-en');
       await byName('Tiếng Việt').dispatchEvent('click');
       await expect(named(vi)).toBeVisible();await same();
       await expect(named(vi)).toBeFocused();
       await named(vi).tap();
       await expect(dialog).toBeVisible();
       await expect(dialog.getByRole('heading',{name:'Bộ lọc',exact:true})).toBeVisible();
       await save('07-touch');
       await dialog.getByRole('button',{name:'Hủy',exact:true}).tap();
       await expect(dialog).toHaveCount(0);await same();
       await expect(named(vi)).toBeVisible();
       await save('08-cancel');
       if(cards && scenario==='cold'){
         const apply=dialog.getByRole('button',{name:'Áp dụng',exact:true});
         await byName('Mã').tap();
         await expect(dialog.getByRole('heading',{name:'Mã',exact:true})).toBeVisible();
         await dialog.getByRole('textbox').fill('SP-002');
         await save('09-code');
         await apply.tap();
         await expect(dialog).toHaveCount(0);
         const active=named('Bộ lọc, 1 đang lọc');
         await expect(active).toBeVisible();await same();
         await expect(page.getByRole('listitem')).toHaveCount(1);
         await expect(page.getByRole('listitem',{name:'SP-002'})).toBeVisible();
         await active.focus();
         await save('10-one');
         await byName('English').dispatchEvent('click');
         await expect(named('Filters, 1 active')).toBeFocused();await same();
         await save('11-one-en');
         await byName('Tiếng Việt').dispatchEvent('click');
         await expect(active).toBeFocused();
         await active.tap();
         const clear=dialog.getByRole('button',{name:'Xóa tất cả',exact:true});
         await expect(clear).toBeEnabled();
         await save('12-applied');
         await clear.tap();
         await expect(clear).toHaveCount(0);
         await expect(dialog.getByRole('heading',{name:'Bộ lọc',exact:true})).toBeFocused();
         await save('13-draft');
         await apply.tap();
         await expect(dialog).toHaveCount(0);
         await expect(named(vi)).toBeVisible();await same();
         await expect(page.getByRole('listitem')).toHaveCount(4);
         await save('14-clear');
       }
     }
    }
    assert.deepEqual(errors,[]);
    const row={...state,captures:state.captures.length};
    results.push(row);
    console.log(dir==='before'&&mobile?'REPRODUCED':'PASS',dir,device,state.view,scenario,row.captures);
   } catch(error){
    console.log('FAIL',dir,device,state.view,scenario,error.message,(await page.locator('body').ariaSnapshot()).slice(-1900));
    throw error;
   } finally {release();await ctx.close();}
  }
 }
 if(mode!=='inspect'){
   assert.equal(results.length,dir==='before'?4:10);
   writeFileSync(join('ui',dir,'results.json'),JSON.stringify(results,null,2)+'\n');
 }
} finally {await browser.close();server.close();}
