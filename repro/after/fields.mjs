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
 for(const view of ['cards-field','table-field','table-all']){
   const cards=view==='cards-field', all=view==='table-all';
   const ctx=await browser.newContext({...devices['Pixel 7'],locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
   const page=await ctx.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const folder=join(out,view);
   mkdirSync(folder,{recursive:true});
   const state={dir,view,viewport:page.viewportSize(),browser:browser.version(),captures:[]};
   const dialog=page.getByRole('dialog');
   const byId=page.getByTestId(ids[Number(cards)]);
   const named=name=>page.getByRole('button',{name,exact:true}).and(byId);
   const originalName=dir==='before'?'':'Filter';
   const ready=dir==='before'&&!cards?'':(cards?'Bộ lọc, 0 đang lọc':'Bộ lọc');
   const save=async step=>{
     await page.screenshot({path:join(folder,step+'.png'),scale:'css',animations:'disabled',fullPage:true});
     const aria=await page.locator('body').ariaSnapshot();
     const focus=await page.evaluate(()=>({tag:document.activeElement.tagName,id:document.activeElement.getAttribute('data-autoid'),label:document.activeElement.getAttribute('aria-label')}));
     const details=await dialog.evaluateAll(ds=>ds.map(d=>({
       focusWithin:d.contains(document.activeElement),label:d.getAttribute('aria-label'),labelledby:d.getAttribute('aria-labelledby'),
       headings:[...d.querySelectorAll('h1,h2,h3')].map(h=>({text:h.innerText,focused:h===document.activeElement})),
       buttons:[...d.querySelectorAll('button')].map(b=>({text:b.innerText,label:b.getAttribute('aria-label'),id:b.getAttribute('data-autoid')}))
     })));
     const emptyButtons=await dialog.getByRole('button',{name:'',exact:true}).count();
     const headings=await dialog.getByRole('heading').count();
     state.captures.push({step,focus,aria,details,emptyButtons,headings});
     writeFileSync(join(folder,'accessibility.json'),JSON.stringify(state,null,2)+'\n');
     console.log(dir,view,step,focus.tag,details[0]?.focusWithin,details[0]?.label,headings,emptyButtons);
   };
   let release,held=false;
   const pending=new Promise(r=>{release=r});
   try {
     await page.route('**/'+catalogs[0],async route=>{held=true;await pending;await route.continue()});
     await page.goto(url+(cards?'/?cards=1':'/'),{waitUntil:'domcontentloaded'});
     await page.getByText('SP-001',{exact:true}).first().waitFor({timeout:20000});
     assert(held);
     const button=(name)=>dialog.getByRole('button',{name,exact:true});
     const controls=async (heading,names)=>{
       await expect(dialog).toHaveAccessibleName(heading);
       await expect(dialog.getByRole('heading',{name:heading,exact:true})).toBeVisible();
       await expect(button('')).toHaveCount(0);
       for(const name of names) await expect(button(name)).toBeEnabled();
     };
     const start=cards?page.getByRole('button',{name:'Mã',exact:true}):named('Filter');
     await start.focus();
     const opener=await start.elementHandle();
     await save('01-opener');
     await page.keyboard.press('Enter');
     await expect(dialog).toBeVisible();
     if(!cards){
       await controls('Filter',['Cancel','Apply']);
       await save('02-all');
       await dialog.getByRole('button',{name:/^Mã/}).tap();
     }
     await expect(dialog.getByRole('heading',{name:'Mã',exact:true})).toBeVisible();
     const field=dialog.getByRole('textbox');
     await field.fill('SP-002');
     await controls('Mã',['Clear',cards?'Cancel':'Back','Apply']);
     await save('03-field');
     if(all){
       await button('Back').tap();
       await controls('Filter',['Clear all','Cancel','Apply']);
       await save('04-return');
     }
     const title=await dialog.getByRole('heading').elementHandle();
     const target=await page.evaluateHandle(()=>document.activeElement);
     release();
     await page.waitForLoadState('networkidle');
     await controls(all?'Bộ lọc':'Mã',[all?'Xóa tất cả':'Xóa',cards||all?'Hủy':'Quay lại','Áp dụng']);
     assert(await dialog.getByRole('heading').evaluate((el,orig)=>el===orig,title));
     assert(await page.evaluate(orig=>document.activeElement===orig,target));
     await save('05-translated');
     if(!cards&&!all){
       await button('Quay lại').tap();
       await controls('Bộ lọc',['Xóa tất cả','Hủy','Áp dụng']);
       await save('06-return-vi');
     }
     await button('Áp dụng').tap();
     await expect(dialog).toHaveCount(0);
     await expect(page.getByText('SP-002',{exact:true}).first()).toBeVisible();
     await expect(page.getByText('SP-001',{exact:true})).toHaveCount(0);
     await expect(page.getByText('SP-003',{exact:true})).toHaveCount(0);
     await expect(page.getByText('SP-004',{exact:true})).toHaveCount(0);
     await save('07-filtered');
     assert.deepEqual(errors,[]);
     results.push({...state,captures:state.captures.length});
   }finally{release();await ctx.close()}
 }
 assert.equal(results.length,3);
 writeFileSync(join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
}finally{await browser.close();server.close()}
