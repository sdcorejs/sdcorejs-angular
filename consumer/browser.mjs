import { createServer } from 'node:http';
import { readFileSync, existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, basename } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const dir = process.argv[2], mode = process.argv[3] ?? 'inspect';
const require = createRequire(resolve(dir,'package.json'));
const {chromium, devices} = require('playwright');
const root = resolve(dir,'dist/browser');
const catalogs = readdirSync(root).filter(f => f.endsWith('.js') && readFileSync(join(root,f),'utf8').includes('Trang sau') && readFileSync(join(root,f),'utf8').includes('core.component.table.paginator.next-page'));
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
const result = [];
try {
for (const device of ['desktop','pixel7']) for (const scenario of (mode==='inspect' ? ['cold'] : dir==='locked' ? ['cold'] : dir==='published' ? ['cold','warm'] : ['cold','slow','warm','unknown'])) {
 const mobile = device==='pixel7';
 const context = await browser.newContext({...(mobile ? devices['Pixel 7'] : {viewport:{width:1280,height:720}}),locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',e=>{ if(e.type()==='error') errors.push(e.text().slice(0,230)); });
 const output = join('output','playwright',dir,device,scenario);
 mkdirSync(output,{recursive:true});
 const record = {dir,scenario,device,viewport:page.viewportSize(),chrome:browser.version(),states:[]};
 let release;
 const barrier = new Promise(r=>{release=r});
 const held = scenario==='slow'||scenario==='unknown';
 const localeChunks=[];
 if (held) assert.equal(catalogs.length,1,'one lazy vi catalog');
 if (held) await page.route('**/*.js',async route=>{
   const file=basename(route.request().url());
   if(catalogs.includes(file)) {localeChunks.push(file);await barrier}
   await route.continue();
 });
 const named = (name)=>page.getByRole('button',{name,exact:true});

 async function capture(state){
   await page.screenshot({path:join(output,state+'.png'),fullPage:true,scale:'css',animations:'disabled'});
   const aria = await page.locator('body').ariaSnapshot();
   const controls = await page.getByRole('button').or(page.getByRole('combobox')).evaluateAll(els=>els.map(el=>({
      tag:el.tagName,role:el.getAttribute('role'),text:el.textContent.trim().replace(/\s+/g,' ').slice(0,90),
      label:el.getAttribute('aria-label'),labelledby:el.getAttribute('aria-labelledby'),title:el.getAttribute('title'),
      disabled:!!el.disabled||el.getAttribute('aria-disabled')==='true',tabIndex:el.tabIndex,focus:el===document.activeElement
   })));
   record.states.push({state,aria,controls});
   writeFileSync(join(output,'accessibility.json'),JSON.stringify(record,null,2));
 }
 try {
   await page.goto(url+'/alpha/product?case='+scenario,{waitUntil:'domcontentloaded'});
   await page.getByText('SP-0001',{exact:true}).first().waitFor({state:'visible',timeout:15000});
   if (mode==='inspect'){
     console.log(device, await page.locator('body').ariaSnapshot(),errors);
     await capture('inspect');
     continue;
   }
   const {expect} = require('@playwright/test');
   const unknown = scenario==='unknown';
   const pager=page.getByRole('group').filter({has:page.getByRole('button')});
   await expect(pager).toHaveCount(1);
   const nav=pager.getByRole('button');
   const previous=named('Trang trước'), next=named('Trang sau');
   const expected=mobile?2:unknown?3:4;
   await expect(nav).toHaveCount(expected);
   async function labels(language) {
     const [prev,forward,first,last,size] = language==='vi' ?
      ['Trang trước','Trang sau','Trang đầu','Trang cuối','Đang hiển thị'] :
      ['Previous page','Next page','First page','Last page',language==='en'?'Showing':'Items per page:'];
     for (const name of [prev,forward,...mobile?[]:unknown?[first]:[first,last]]) {
       await expect(pager.getByRole('button',{name,exact:true})).toBeVisible();
     }
     if(!mobile) await expect(pager.getByRole('combobox',{name:size,exact:true})).toBeVisible();
     else await expect(pager.getByRole('combobox')).toHaveCount(0);
   }
   if (dir==='published' && scenario==='cold') {
      await expect(page.getByRole('search',{name:'Tìm kiếm'})).toBeVisible();
      await expect(next).toHaveCount(0);
      await expect(previous).toHaveCount(0);
      await expect(pager.getByRole('button',{name:'',exact:true})).toHaveCount(expected);
      await capture('01-missing');
      console.log('REPRODUCED npm cold',device,expected,'unnamed');
      continue;
   }
   if (dir!=='trial') {
      await labels('vi');
      await expect(previous).toBeDisabled();
      await expect(next).toBeEnabled();
      await capture('01-ready');
      await next.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('cell',{name:'SP-0006'})).toBeVisible();
      await expect(previous).toBeEnabled();
      await capture('02-page2');
      console.log('PASS',dir,device,scenario,'vi + page 2');
      continue;
   }
   const cell = (value)=>page.getByRole('cell',{name:value,exact:true});
   const range = (value)=>expect(pager).toContainText(value);
   const firstPage = '1-5'+(unknown?'':'/1.234');
   const original = await pager.elementHandle();
   const sameGroup = async () => assert(await pager.evaluate((g,initial)=>g===initial,original),'paginator node changed');
   const focus = async locator => { await expect(locator).toBeFocused(); };
   if(held){
     assert(!catalogs[0].startsWith('main-'),'catalog bundled with main');
     await labels('pending');
     await expect(named('Next page')).toBeEnabled();
     await expect(named('Previous page')).toBeDisabled();
     await range(firstPage);
     await named('Next page').focus();
     await focus(named('Next page'));
     const before = await named('Next page').elementHandle();
     await capture('01-pending');
     assert.deepEqual(localeChunks,catalogs);
     release();
     await labels('vi');
     assert(await next.evaluate((n,b)=>n===b,before),'next button was recreated');
     await focus(next);
   }
   await labels('vi'); await sameGroup();
   await range(firstPage);
   await expect(previous).toBeDisabled(); await expect(next).toBeEnabled();
   if(!mobile) {
      await expect(named('Trang đầu')).toBeDisabled();
      if(!unknown) await expect(named('Trang cuối')).toBeEnabled();
   }
   await capture('02-ready');
   const keyboardTarget = mobile ? named('English') : pager.getByRole('combobox',{name:'Đang hiển thị'});
   await keyboardTarget.focus();
   await page.keyboard.press(mobile ? 'Shift+Tab' : 'Tab');
   await focus(next);
   await capture('03-focus-next');
   await page.keyboard.press('Enter');
   await expect(cell('SP-0006')).toBeVisible();
   await range('6-10'+(unknown?'':'/1.234'));
   await expect(previous).toBeEnabled(); await focus(next);
   await capture('04-page2');
   await page.keyboard.press('Shift+Tab'); await focus(previous);
   await page.keyboard.press('Space');
   await expect(cell('SP-0001')).toBeVisible(); await range(firstPage);
   await expect(previous).toBeDisabled();
   await capture('05-back-first');
   if(!mobile && !unknown) {
     await named('Trang cuối').click();
     await expect(cell('SP-1234')).toBeVisible();
     await range('1231-1234/1.234');
     await expect(named('Trang cuối')).toBeDisabled();
     await expect(next).toBeDisabled();
     await capture('06-last');
     await named('Trang đầu').click();
     await expect(cell('SP-0001')).toBeVisible(); await range(firstPage);
     await capture('07-first');
   }
   if(!mobile) {
     const size=pager.getByRole('combobox',{name:'Đang hiển thị'});
     await size.press('Enter');
     await expect(page.getByRole('option',{name:'10',exact:true})).toBeVisible();
     await capture('08-sizes');
     await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
     await expect(cell('SP-0010')).toBeVisible();
     await range('1-10'+(unknown?'':'/1.234'));
     await focus(size);
     await capture('09-size10');
     await size.press('Enter'); await page.getByRole('option',{name:'5',exact:true}).click(); await range(firstPage);
   }
   await named('English').click(); await labels('en'); await sameGroup();
   await range('1-5'+(unknown?'':'/1,234'));
   await capture('10-en');
   await named('Tiếng Việt').click(); await labels('vi'); await sameGroup();
   await range(firstPage); await capture('11-vi');
   await next.click(); await expect(cell('SP-0006')).toBeVisible();
   const search=page.getByRole('search').getByRole('textbox');
   await search.fill('Bút'); await search.press('Enter');
   await expect(cell('SP-0002')).toBeVisible();
   await expect(cell('SP-0001')).toHaveCount(0);
   await range('1-5'+(unknown?'':'/617'));
   await expect(previous).toBeDisabled();
   await capture('12-filter');
   await next.click(); await expect(cell('SP-0012')).toBeVisible();
   await capture('13-filter-page2');
   await previous.click(); await expect(cell('SP-0002')).toBeVisible(); await range('1-5');
   await capture('13b-filter-previous');
   const sort=named('Sản phẩm'); await sort.press('Enter');
   await expect(page.getByRole('columnheader',{name:/Sản phẩm/})).toHaveAttribute('aria-sort','ascending');
   await expect(cell('Bút 0001')).toBeVisible();
   await capture('14-sort');
   await next.click(); await expect(cell('Bút 0011')).toBeVisible(); await range('6-10');
   await capture('15-sorted-page2');
   await expect(page).toHaveURL(/table-products=/);
   await page.getByRole('link',{name:'Xem chi tiết'}).click();
   await expect(page.getByRole('heading',{name:'Chi tiết sản phẩm'})).toBeVisible();
   await capture('16-detail');
   await page.goBack();
   // SdTable URL policy excludes pageIndex when total is unknown. Search & sort persist.
   await expect(cell(unknown?'Bút 0001':'Bút 0011')).toBeVisible();
   await labels('vi'); await expect(search).toHaveValue('Bút'); await range(unknown?'1-5':'6-10');
   await expect(page.getByRole('columnheader',{name:/Sản phẩm/})).toHaveAttribute('aria-sort','ascending');
   await expect(next).toBeEnabled();
   if(unknown) await expect(previous).toBeDisabled(); else await expect(previous).toBeEnabled();
   await capture('17-history-back');
   if(unknown) {
     await next.press('Enter'); await expect(cell('Bút 0011')).toBeVisible();
     await range('6-10'); await expect(previous).toBeEnabled();
     await capture('17b-next');
   }
   await previous.click(); await expect(cell('Bút 0001')).toBeVisible(); await range('1-5');
   await expect(previous).toBeDisabled();
   await capture('18-previous');
   assert.deepEqual(errors,[]);
   console.log('PASS',dir,device,scenario,record.states.length,'captures');
   result.push({device,scenario,status:'pass',captures:record.states.length});
 } catch(e){
   console.log('FAIL',dir,device,scenario,errors,e.message,(await page.locator('body').ariaSnapshot()).slice(0,2600));
   await capture('error');
   throw e;
 } finally {release(); await context.close();}
}
if (dir==='trial' && mode!=='inspect') {assert.equal(result.length,8);writeFileSync(join('output','playwright',dir,'result.json'),JSON.stringify(result,null,2));}
} finally {await browser.close();server.close();}
