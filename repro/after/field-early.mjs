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
 for(const view of ['cards-field','table-field']){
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
     const ax=await ctx.newCDPSession(page);
     await ax.send('Accessibility.enable');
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

     await field.focus();
     const input=await field.elementHandle();
     const inspect=async (step,name)=>{
       await expect(field).toBeFocused();
       await expect(field).toHaveAccessibleName(name);
       await expect(dialog.getByRole('textbox',{name,exact:true})).toHaveCount(1);
       assert(await field.evaluate((e,el)=>e===el,input));
       const readControl=async()=>{
       const {nodes}=await ax.send('Accessibility.getFullAXTree');
       const boxes=nodes.filter(n=>!n.ignored&&n.role?.value==='textbox'&&n.properties?.some(p=>p.name==='focused'&&p.value.value));
       assert.equal(boxes.length,1);
       const node=boxes[0];
       return {sources:node.name?.sources,role:node.role.value,name:node.name?.value,description:node.description?.value??null,focused:true,value:node.value?.value??'',sameElement:true};
       };
       const samples=[await readControl()];
       if(name)for(const delay of [250,750,2000]){
         if(samples.at(-1).name===name)break;
         await new Promise(r=>setTimeout(r,delay));
         samples.push(await readControl());
       }
       const data=samples.at(-1);
       data.axNames=samples.map(s=>s.name);
       data.dom=await field.evaluate(e=>({label:e.getAttribute('aria-label'),labelledby:e.getAttribute('aria-labelledby'),labelText:[...e.labels].map(l=>l.textContent.trim()),placeholder:e.getAttribute('placeholder'),title:e.getAttribute('title')}));
       data.playwrightName=name;
       console.log('Chrome AX',view,step,JSON.stringify(data.axNames),data.dom.labelText);
       await save(step);
       state.captures.at(-1).focusedControl=data;
       writeFileSync(join(folder,'accessibility.json'),JSON.stringify(state,null,2)+'\n');
       assert.equal(data.name,name);
     };
     await inspect('03-empty','Value');
     await field.fill('SP-002');
     await inspect('04-typed','Value');
     release();
     await page.waitForLoadState('networkidle');
     await inspect('05-translated','Giá trị');
     await expect(field).toHaveValue('SP-002');
     await page.keyboard.press('Tab');
     await expect(field).not.toBeFocused();
     await field.focus();
     await inspect('06-refocus','Giá trị');
     await ax.send('Accessibility.disable');
     await ax.send('Accessibility.enable');
     await inspect('07-refresh-ax','Giá trị');
     const buttonFor = text=>page.locator('fixture-app main > footer button').filter({hasText:text});
     for(const [step,lang,label] of [['08-en','English','Value'],['09-vi','Tiếng Việt','Giá trị']]){
       await buttonFor(lang).dispatchEvent('click');
       await inspect(step,label);
       await expect(field).toHaveValue('SP-002');
     }
     assert.deepEqual(errors,[]);
     results.push({...state,captures:state.captures.length});
   }finally{release();await ctx.close()}
 }
 assert.equal(results.length,2);
 writeFileSync(join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
}finally{await browser.close();server.close()}
