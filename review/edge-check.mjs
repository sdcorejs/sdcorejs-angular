import { createServer } from 'node:http';
import { readFileSync, existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, basename } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const dir = 'after', out = resolve(process.argv[2] ?? 'edge-ui');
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
const verify=async (cards,variation)=>{
 const ctx=await browser.newContext({...devices['Pixel 7'],locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
 const page=await ctx.newPage();
 page.setDefaultTimeout(20000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const view=cards?'cards':'table';
 const folder=join(out,variation+'-'+view);
 mkdirSync(folder,{recursive:true});
 const state={view,variation,browser:browser.version(),captures:[]};
 const save=async step=>{
   await page.screenshot({path:join(folder,step+'.png'),scale:'css',animations:'disabled',fullPage:true});
   const aria=await page.locator('body').ariaSnapshot();
   const buttons=await page.getByRole('button',{includeHidden:true}).evaluateAll((items,ids)=>
     items.filter(el=>ids.includes(el.getAttribute('data-autoid'))).map(el=>({
       id:el.getAttribute('data-autoid'),text:el.innerText.trim(),label:el.getAttribute('aria-label'),
       focused:el===document.activeElement
     })),ids);
   const focus=await page.evaluate(()=>({tag:document.activeElement.tagName,autoId:document.activeElement.getAttribute('data-autoid')}));
   state.captures.push({step,viewport:page.viewportSize(),aria,buttons,focus});
   writeFileSync(join(folder,'accessibility.json'),JSON.stringify(state,null,2)+'\n');
 };
 const byName=name=>page.getByRole('button',{name,exact:true});
 const trigger=page.getByTestId(ids[Number(cards)]);
 const named=name=>trigger.and(byName(name));
 let release;
 const pending=new Promise(r=>release=r);
 let intercepted=false;
 try {
  await page.route('**/'+catalogs[0],async route=>{
   intercepted = true;
   await pending;
   if(variation==='normal')return route.continue();
   if(variation==='failed')return route.abort('failed');
   const response=await route.fetch();
   let body=await response.text();
   const key='core.component.table.filter', rich='core.component.table.mobile.filter-open';
   const update=(key,subst)=>{let old=body;body=body.replace(new RegExp('"'+key+'":`[^`]*`,'),subst===undefined?'':JSON.stringify(key)+':'+JSON.stringify(subst)+',');assert.notEqual(old,body)};
   if(variation==='missingRich')update(rich);
   if(variation==='missingBoth'){update(rich);update(key);}
   if(variation==='blank'){update(rich,'  ');update(key,'   ')}
   if(variation==='literal'){update(rich,rich);update(key,key)}
   return route.fulfill({response,body});
  });
  await page.goto(url+'/?'+(cards?'cards=1':''),{waitUntil:'domcontentloaded'});
  await page.getByText('SP-001',{exact:true}).first().waitFor();
  assert(intercepted);
  const opener=await trigger.elementHandle();
  const same=async()=>assert(await trigger.evaluate((el,original)=>el===original,opener));
  await named('Filter').focus();
  await expect(named('Filter')).toBeFocused();
  await save('01-wait');
  const dialog=page.getByRole('dialog');
  if(variation==='normal'){
    await page.keyboard.press('Enter');await expect(dialog).toBeVisible();
    // The pending sheet's missing heading is measured separately in inspect-sheet.mjs.
    await expect.poll(()=>dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true);
    await save('02-enter');
    await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
    await expect(named('Filter')).toBeFocused();await same();
    await save('03-escape');
  }
  release();
  await page.waitForLoadState('networkidle');
  const expected = variation==='normal'?cards?'Bộ lọc, 0 đang lọc':'Bộ lọc':variation==='missingRich'?'Bộ lọc':'Filter';
  await expect(named(expected)).toBeFocused();await same();
  await save('04-result');
  let count=0;
  if(variation==='normal'&&cards){
    for(const [field,value] of [['Mã','SP-002'],['Sản phẩm','Giấy']]) {
      await byName(field).tap();
      await expect(dialog).toBeVisible();
      await dialog.getByRole('textbox').fill(value);
      await save(count===0?'05-field-code':'07-field-name');
      await dialog.getByRole('button',{name:'Áp dụng',exact:true}).tap();
      await expect(dialog).toHaveCount(0);count++;
      await expect(named('Bộ lọc, '+count+' đang lọc')).toBeVisible();await same();
      await expect(page.getByRole('listitem')).toHaveCount(1);
      await save(count===1?'06-one':'08-two');
    }
    await expect(page.getByRole('listitem')).toHaveCount(1);
    await expect(page.getByRole('listitem',{name:'SP-002'})).toBeVisible();
    await named('Bộ lọc, 2 đang lọc').focus();
  }
  await byName('English').dispatchEvent('click');
  await expect(page.getByText(/· en ·/)).toBeVisible();
  await expect(named(cards?'Filters, '+count+' active':'Filter')).toBeFocused();await same();
  await save('09-en');
  if(variation==='normal'){
    await page.setViewportSize({width:1280,height:720});
    for(const id of ids)await expect(page.getByTestId(id)).toHaveCount(0);
    await expect(page.getByText('SP-002',{exact:true}).first()).toBeVisible();
    await save('10-desktop');
    await page.setViewportSize({width:412,height:839});
    await expect(named(cards?'Filters, '+count+' active':'Filter')).toBeVisible();
    await save('11-mobile');
  }
  assert.deepEqual(errors,[]);
  results.push({...state,captures:state.captures.length,expected,count});
  console.log('PASS',cards?'cards':'table',variation,{expected,count,errors});
 }catch(err){console.log('FAIL',cards?'cards':'table',variation,err.message,(await page.locator('body').ariaSnapshot()).slice(-1400),errors);process.exitCode=1}
 finally{release();await ctx.close()}
};
try {for(const v of ['normal','missingRich','missingBoth','blank','literal','failed'])for(const cards of [false,true])if(v!=='missingRich'||cards)await verify(cards,v);
 assert.equal(results.length,11);
 writeFileSync(join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
}
finally{await browser.close();server.close();}
