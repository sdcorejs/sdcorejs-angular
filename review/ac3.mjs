import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, basename } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const dir = process.argv[2];
const out = resolve(process.argv[3]);
const require = createRequire(resolve(process.argv[4] || dir,'package.json'));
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

const ids=['components-button-components-table-products-mobile-filter-open','components-table-products-mobile-filter'];

const stats=JSON.parse(readFileSync(join(dir,'dist',existsSync(join(dir,'dist/stats.json'))?'stats.json':'browser-stats.json'),'utf8'));
const catalogs=Object.entries(stats.outputs).filter(([,o])=>o.entryPoint?.endsWith('sdcorejs-angular-i18n-locales-vi.mjs')).map(([key])=>basename(key));
assert.equal(catalogs.length,1);
const version=JSON.parse(readFileSync(join(dir,'node_modules/@sdcorejs/angular/package.json'),'utf8')).version;
try {
 for(const cards of [false,true]){
  const ctx=await browser.newContext({...devices['Pixel 7'],locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
  const page=await ctx.newPage(),ax=await ctx.newCDPSession(page);
  await ax.send('Accessibility.enable');
  const view=cards?'cards':'table',folder=join(out,view);
  mkdirSync(folder,{recursive:true});
  const state={version,browser:browser.version(),viewport:page.viewportSize(),view,captures:[]};
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const dialog=page.getByRole('dialog'),field=dialog.getByRole('textbox');
  const button=name=>dialog.getByRole('button',{name,exact:true});
  const opener=page.getByTestId(ids[Number(cards)]);
  const row=code=>page.getByText(code,{exact:true}).first();
  const edit=async()=>{
    const target=cards?page.getByRole('button',{name:'Mã',exact:true}):opener;
    await target.focus();
    await page.keyboard.press('Enter');
    if(!cards)await dialog.getByRole('button',{name:/^Mã/}).tap();
    await expect(dialog.getByRole('heading',{name:'Mã',exact:true})).toBeVisible();
    await field.focus();
    await expect(field).toBeFocused();
  };
  const save=async (step,name,value)=>{
    let control;
    if(name){
      await expect(field).toBeFocused();
      await expect(field).toHaveAccessibleName(name);
      await expect(field).toHaveValue(value);
      const {nodes}=await ax.send('Accessibility.getFullAXTree');
      const found=nodes.filter(n=>!n.ignored&&n.role.value==='textbox'&&n.properties?.some(p=>p.name==='focused'&&p.value.value));
      assert.equal(found.length,1);
      const node=found[0];
      control={role:node.role.value,name:node.name.value,focused:true,value:node.value?.value??'',backendDOMNodeId:node.backendDOMNodeId};
      assert.equal(control.name,name);
      assert.equal(control.value,value);
      assert(control.backendDOMNodeId);
    }
    if(await dialog.count())await expect(button('')).toHaveCount(0);
    await page.screenshot({path:join(folder,step+'.png'),scale:'css',animations:'disabled',fullPage:true});
    state.captures.push({step,control,aria:await page.locator('body').ariaSnapshot()});
    writeFileSync(join(folder,'accessibility.json'),JSON.stringify(state,null,2)+'\n');
    return control?.backendDOMNodeId;
  };
  let held=false,release;
  const ready=new Promise(resolve=>{release=resolve});
  try{
    await page.route('**/'+catalogs[0],async route=>{held=true;await ready;await route.continue()});
    await page.goto(url+(cards?'/?cards=1':'/'),{waitUntil:'domcontentloaded'});
    await expect(row('SP-001')).toBeVisible();
    assert(held);
    await expect(opener).toHaveAccessibleName('Filter');
    await edit();
    const element=await field.elementHandle();
    const node=await save('01-early','Value','');
    await page.keyboard.type('SP-003');
    await expect(button(cards?'Cancel':'Back')).toBeEnabled();
    assert.equal(await save('02-draft','Value','SP-003'),node);
    release();
    await expect(button(cards?'Hủy':'Quay lại')).toBeEnabled();
    assert.equal(await save('03-vi','Giá trị','SP-003'),node);
    for(const [lang,label,step] of [['English','Value','04-en'],['Tiếng Việt','Giá trị','05-vi']]){
      await page.locator('fixture-app main > footer button').filter({hasText:lang}).dispatchEvent('click');
      await expect(button(lang==='English'?'Apply':'Áp dụng')).toBeEnabled();
      assert.equal(await save(step,label,'SP-003'),node);
    }
    assert(await field.evaluate((e,first)=>e===first,element));
    if(!cards){
      await button('Quay lại').tap();
      await expect(dialog.getByRole('button',{name:/^Mã .*SP-003/})).toBeVisible();
      await save('06-back');
    }
    await button('Hủy').tap();
    await expect(dialog).toHaveCount(0);
    for(const code of ['SP-001','SP-002','SP-003','SP-004'])await expect(row(code)).toBeVisible();
    await expect(opener).toHaveAccessibleName(cards?'Bộ lọc, 0 đang lọc':'Bộ lọc');
    await save('07-cancel');
    await edit();
    await save('08-reopen','Giá trị','');
    await page.keyboard.type('SP-002');
    await save('09-replace','Giá trị','SP-002');
    await button('Áp dụng').tap();
    await expect(dialog).toHaveCount(0);
    await expect(row('SP-002')).toBeVisible();
    for(const code of ['SP-001','SP-003','SP-004'])await expect(row(code)).toHaveCount(0);
    if(cards)await expect(opener).toHaveAccessibleName('Bộ lọc, 1 đang lọc');
    await save('10-apply');
    assert.deepEqual(errors,[]);
    console.log('PASS',version,view,state.captures.length);
  }catch(err){console.log('FAIL',version,view,err.message.slice(0,310),(await page.locator('body').ariaSnapshot()).slice(-820));process.exitCode=1}
  finally{release();await ctx.close()}
 }
}finally{await browser.close();server.close()}
