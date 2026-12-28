import { createServer } from 'node:http';
import { readFileSync, existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, basename } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const dir = 'after';
const out = resolve(process.argv[2] ?? 'review-ui');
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

const locales = [
  ['vi', 'Bộ lọc', 'Bộ lọc, 0 đang lọc'],
  ['en', 'Filter', 'Filters, 0 active'],
  ['ja', 'フィルター', 'フィルター、0 件適用中'],
  ['ko', '필터', '필터, 0개 적용됨'],
  ['zh', '筛选', '筛选，已筛选 0 项']
];
const chunks = readdirSync(root).filter(f => f.endsWith('.js') && !f.startsWith('main-'))
  .map(file => ({file, text: readFileSync(join(root,file),'utf8')}))
  .filter(({text}) => text.includes('core.component.table.mobile.filter-open'));
assert.equal(chunks.length, locales.length);

const values={vi:'Giá trị',en:'Value',ja:'値',ko:'값',zh:'值'};
const cases=[...Object.keys(values).map(lang=>[412,839,lang]),[320,640,'vi'],[767,1024,'vi'],[768,1024,'vi'],[1024,768,'vi']];
try {
 for(const [width,height,lang] of cases)for(const cards of [false,true]){
   const phone=width<768,view=cards?'cards':'table',requested=chunks.find(c=>c.text.includes(locales.find(a=>a[0]===lang)[2].replace('0','{count}'))).file;
   const ctx=await browser.newContext({...(phone?devices['Pixel 7']:{}),viewport:{width,height},locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
   await ctx.addInitScript(language=>localStorage.setItem('sd-core.language',language),lang);
   const page=await ctx.newPage();
   const ax=await ctx.newCDPSession(page);
   await ax.send('Accessibility.enable');
   const state={browser:browser.version(),view,lang,viewport:page.viewportSize(),requested,captures:[]};
   const folder=join(out,width+'x'+height,lang+'-'+view);
   mkdirSync(folder,{recursive:true});
   let held=false,release;
   const ready=new Promise(r=>{release=r});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const dialog=page.getByRole('dialog'),field=dialog.getByRole('textbox');
   const save=async (step,expected)=>{
     let control;
     if(expected){
       await expect(field).toBeFocused();
       await expect(field).toHaveAccessibleName(expected);
       const {nodes}=await ax.send('Accessibility.getFullAXTree');
       const node=nodes.find(n=>n.role.value==='textbox'&&!n.ignored&&n.properties?.some(p=>p.name==='focused'&&p.value.value));
       control={role:node?.role.value,name:node?.name.value,focused:true,expected};
       assert.equal(control.name,expected);
     }else for(const id of ids)await expect(page.getByTestId(id)).toHaveCount(0);
     await page.screenshot({path:join(folder,step+'.png'),scale:'css',animations:'disabled',fullPage:true});
     state.captures.push({step,aria:await page.locator('body').ariaSnapshot(),chromeAX:control});
     writeFileSync(join(folder,'accessibility.json'),JSON.stringify(state,null,2)+'\n');
   };
   try{
     await page.route('**/'+requested,async route=>{held=true;await ready;await route.continue()});
     await page.goto(url+(cards?'/?cards=1':'/'),{waitUntil:'domcontentloaded'});
     await expect(page.getByText('SP-001',{exact:true}).first()).toBeVisible({timeout:20000});
     assert(held);
     if(phone){
       await page.getByRole('button',{name:cards?'Mã':'Filter',exact:true}).tap();
       if(!cards)await dialog.getByRole('button',{name:'Mã',exact:true}).tap();
       await field.focus();
       const el=await field.elementHandle();
       await save('01-wait','Value');
       release();
       await page.waitForLoadState('networkidle');
       await save('02-ready',values[lang]);
       assert(await field.evaluate((node,orig)=>node===orig,el));
     }else{
       await save('01-wait');release();
       await expect(page.getByRole('search',{name:'Bộ lọc',exact:true})).toBeVisible();
       await save('02-ready');
     }
     assert.deepEqual(errors,[]);
     results.push({...state,captures:state.captures.length});
     console.log('PASS',width,height,lang,view,phone?values[lang]:'no mobile opener');
   }catch(e){console.log('FAIL',width,height,lang,view,e.message.slice(0,180),(await page.locator('body').ariaSnapshot()).slice(-370));process.exitCode=1}
   finally{release();await ctx.close()}
 }
 writeFileSync(join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
}finally{await browser.close();server.close()}
