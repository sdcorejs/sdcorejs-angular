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
try {
  for (const [lang, title, countLabel] of locales) {
    const matches = chunks.filter(c => c.text.includes(countLabel.replace('0', '{count}')));
    assert.equal(matches.length, 1);
    const requested = matches[0].file;
    for (const phone of [true,false]) for (const cards of [false,true]) {
      const device = phone ? 'pixel7' : 'desktop';
      const view = cards ? 'cards' : 'table';
      const folder = join(out,device,lang+'-'+view);
      mkdirSync(folder,{recursive:true});
      const ctx = await browser.newContext({...(phone ? devices['Pixel 7'] : {viewport:{width:1280,height:720}}),
        locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(15000);
      const state = {device,lang,view,requested,browser:browser.version(),viewport:page.viewportSize(),captures:[]};
      const trigger = page.getByTestId(ids[Number(cards)]);
      const byName = name => page.getByRole('button',{name,exact:true});
      const named = name => byName(name).and(trigger);
      const initial = cards ? countLabel : title;
      const switched = lang === 'en' ? locales[0] : locales[1];
      const next = switched[cards ? 2 : 1];
      const save = async step => {
        await page.screenshot({path:join(folder,step+'.png'),scale:'css',animations:'disabled',fullPage:true});
        const aria = await page.locator('body').ariaSnapshot();
        const buttons = await page.getByRole('button',{includeHidden:true}).evaluateAll((nodes,ids) =>
          nodes.filter(e=>ids.includes(e.getAttribute('data-autoid'))).map(e=>({
            id:e.getAttribute('data-autoid'),text:e.innerText.trim(),label:e.getAttribute('aria-label'),
            focused:e===document.activeElement
          })),ids);
        const focus = await page.evaluate(()=>({
          tag:document.activeElement.tagName,autoId:document.activeElement.getAttribute('data-autoid')
        }));
        state.captures.push({step,buttons,focus,aria});
        writeFileSync(join(folder,'accessibility.json'),JSON.stringify(state,null,2)+'\n');
      };
      let release;
      let held = false;
      const waiting = new Promise(r=>{release=r});
      try {
        await ctx.addInitScript(language=>localStorage.setItem('sd-core.language',language),lang);
        await page.route('**/*.js',async route=>{
          if (basename(route.request().url()) === requested) {held=true;await waiting}
          await route.continue();
        });
        await page.goto(url+(cards?'/?cards=1':'/'),{waitUntil:'domcontentloaded'});
        await expect(page.getByText('SP-001',{exact:true}).first()).toBeVisible({timeout:20000});
        assert(held,'missing delayed catalog');
        if(phone) {
          await expect(page.getByTestId(ids[Number(!cards)])).toHaveCount(0);
          await expect(named('Filter')).toBeVisible();
          if(cards)await expect(named('Filter')).toContainText('Filter');
          else await expect(named('Filter')).not.toContainText('Filter');
          const original = await trigger.elementHandle();
          const same = async()=>assert(await trigger.evaluate((e,old)=>e===old,original));
          await byName('English').focus();
          for (let tries=0;tries<24;tries++){
            await page.keyboard.press('Shift+Tab');
            if(await named('Filter').evaluate(e=>e===document.activeElement))break;
          }
          await expect(named('Filter')).toBeFocused();
          await save('01-wait');
          release();
          await expect(page.getByRole('search',{name:title,exact:true})).toBeVisible({timeout:15000});
          await expect(named(initial)).toBeFocused();await same();
          if(cards)await expect(named(initial)).toContainText(title);
          else await expect(named(initial)).not.toContainText(title);
          await save('02-ready');
          await page.keyboard.press('Space');
          const dialog=page.getByRole('dialog',{name:title,exact:true});
          await expect(dialog).toBeVisible();
          await expect(dialog.getByRole('heading',{name:title,exact:true})).toBeFocused();
          await save('03-space');
          await page.keyboard.press('Escape');
          await expect(page.getByRole('dialog')).toHaveCount(0);
          await expect(named(initial)).toBeFocused();await same();
          await save('04-escape');
          await byName(lang==='en'?'Tiếng Việt':'English').dispatchEvent('click');
          await expect(page.getByRole('search',{name:switched[1],exact:true})).toBeVisible();
          await expect(named(next)).toBeFocused();await same();
          await save('05-switch');
        } else {
          for(const key of ids)await expect(page.getByTestId(key)).toHaveCount(0);
          await save('01-wait');
          release();
          await expect(page.getByRole('search',{name:title,exact:true})).toBeVisible({timeout:15000});
          for(const key of ids)await expect(page.getByTestId(key)).toHaveCount(0);
          await save('02-ready');
        }
        assert.deepEqual(errors,[]);
        results.push({...state,captures:state.captures.length});
        console.log('PASS',device,lang,view,state.captures.length);
      } catch(error){
        console.log('FAIL',device,lang,view,error.message,(await page.locator('body').ariaSnapshot()).slice(-1550));
        throw error;
      } finally {
        release();
        await ctx.close();
      }
    }
  }
  assert.equal(results.length,20);
  writeFileSync(join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
} finally {await browser.close();server.close();}
