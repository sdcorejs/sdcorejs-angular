import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {existsSync,readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve, basename, extname} from 'node:path';
import assert from 'node:assert/strict';
const apps={
 npm:existsSync('baseline/after') ? 'baseline/after' : 'before/after',
 v19:'v19/after', v20:'v20/after', v21:'v21/after',
 v22:existsSync('candidate/after') ? 'candidate/after' : 'after/after'
};
const require=createRequire(resolve(apps.v22,'package.json'));
const {chromium,devices}=require('playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const output='output/playwright/own';
mkdirSync(output,{recursive:true});
const results=[];
const servers=[];
const errors=[];
async function serve(app){
 const root=app+'/dist';
 const stats=JSON.parse(readFileSync(root+'/'+readdirSync(root).find(p=>p.endsWith('stats.json'))));
 const vi=basename(Object.entries(stats.outputs).find(([_,v])=>v.entryPoint?.endsWith('locales-vi.mjs'))[0]);
 const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=basename(url.pathname)||'index.html';
  const path=root+'/browser/'+file;
  if(!existsSync(path)||!extname(path))return res.writeHead(404).end();
  const type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml'}[extname(file)]??'application/octet-stream';
  res.writeHead(200,{'content-type':type,'cache-control':'no-store'});
  res.end(readFileSync(path));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 servers.push(server);
 return {vi,url:'http://127.0.0.1:'+server.address().port};
}
async function measure(line,server,cards,typed){
 const id=[line,cards?'card':'table',typed?'typed':'empty'].join('-');
 const ctx=await browser.newContext({...devices['Pixel 7'],locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
 const page=await ctx.newPage();
 const cdp=await ctx.newCDPSession(page);
 await cdp.send('Accessibility.enable');
 page.setDefaultTimeout(9000);
 page.on('pageerror',e=>errors.push([id,e.message]));
 let release;
 const wait=new Promise(r=>release=r);
 let pending=false;
 await page.route('**/'+server.vi, async r=>{pending=true;await wait;await r.continue()});
 const record={id,chrome:browser.version(),size:page.viewportSize(),reads:[]};
 results.push(record);
 try{
  await page.goto(server.url+(cards?'/?cards=1':'/'),{waitUntil:'domcontentloaded'});
  await page.getByText('SP-001',{exact:true}).first().waitFor();
  assert(pending);
  const btn=(owner,name)=>owner.getByRole('button',{name,exact:true});
  const dialog=page.getByRole('dialog');
  await btn(page,cards?'Mã':'Filter').tap();
  if(!cards)await btn(dialog,'Mã').tap();
  const field=dialog.getByRole('textbox');
  await field.tap();
  const same=await field.elementHandle();
  const hadLabel=await field.evaluateHandle(e=>e.labels?.[0]);
  let expectedValue='';
  async function capture(step,expectedDOM){
    const {nodes}=await cdp.send('Accessibility.getFullAXTree');
    const visible=nodes.filter(n=>!n.ignored);
    const boxes=visible.filter(n=>n.role.value==='textbox'&&n.properties?.some(p=>p.name==='focused'&&p.value.value));
    assert.equal(boxes.length,1);
    const control=boxes[0];
    const row={step,name:control.name.value,axValue:control.value?.value??'',input:control.backendDOMNodeId,label:control.name.sources.find(s=>s.nativeSource==='labelfor')?.nativeSourceValue?.relatedNodes[0].backendDOMNodeId,
      buttons:visible.filter(n=>n.role.value==='button').map(n=>n.name.value),heading:visible.filter(n=>n.role.value==='heading').map(n=>n.name.value)};
    row.dom=await field.evaluate((el,[input,label])=>({active:el===document.activeElement,same:el===input,labelSame:label===el.labels[0],name:el.labels[0]?.textContent.trim()??'',value:el.value}),[same,hadLabel]);
    record.reads.push(row);
    assert(row.dom.active&&row.dom.same);
    assert.equal(row.dom.name,expectedDOM);
    assert.equal(expectedValue,row.dom.value);
    assert.equal(row.input,record.reads[0].input);
    assert(row.buttons.length>=2&&row.buttons.every(Boolean));
    assert(row.heading.includes('Mã'));
    if(line!=='npm'){
      assert.equal(row.label,record.reads[0].label);
      assert(row.dom.labelSame&&row.label);
      assert.equal(row.name,expectedDOM);
    }
  }
  const before=line==='npm'?'':'Value';
  await capture('early',before);
  if(typed){
    await page.keyboard.type('SP-002');
    expectedValue='SP-002';
    await capture('typed',before);
  }
  const arrival=page.evaluate(()=>new Promise(done=>{
    const field=document.activeElement;
    const obs=new MutationObserver(()=>{
      if(field.labels[0]?.textContent.trim()==='Giá trị'){obs.disconnect();done(true)}
    });
    obs.observe(document.body,{characterData:true,childList:true,subtree:true});
    setTimeout(()=>{obs.disconnect();done(false)},5500);
  }));
  release();
  assert(await arrival);
  await capture('vi','Giá trị');
  if(line!=='npm')for(const [action,label] of [['English','Value'],['Tiếng Việt','Giá trị']]){
    await page.locator('fixture-app footer button').filter({hasText:action}).dispatchEvent('click');
    await page.waitForFunction(label=>document.activeElement.labels?.[0]?.textContent.trim()===label,label);
    await capture(action,label);
  }
  await page.keyboard.press('Tab');
  assert.equal(await field.evaluate(el=>el===document.activeElement),false);
  await field.focus();
  await capture('refocus','Giá trị');
  if(line==='v22') {
   if(!typed)await page.keyboard.type('SP-002');
   if(!cards)await btn(dialog,'Quay lại').tap();
   await btn(dialog,typed?'Áp dụng':'Hủy').tap();
   await dialog.waitFor({state:'detached'});
   if(typed)await page.getByText('SP-001',{exact:true}).first().waitFor({state:'detached'});
   await page.getByText('SP-002',{exact:true}).first().waitFor();
   for(const i of ['1','3','4'])assert.equal(await page.getByText('SP-00'+i,{exact:true}).count(),typed?0:1);
   record.action=typed?'apply':'cancel';
  }
  console.log(id,'✓',JSON.stringify(record.reads.map(r=>r.name)),record.action??'');
 }catch(e){
   errors.push([id,e.stack]);console.log('FAIL',id,e.message);
   await page.screenshot({path:output+'/'+id+'.png'}).catch(()=>{});
 }finally{
   release();await ctx.close();
   writeFileSync(output+'/results.json',JSON.stringify({results,errors},null,2));
 }
}
try {
 for(const line of ['npm','v22','v19','v20','v21']){
   const server=await serve(apps[line]);
   for(const cards of [false,true])for(const typed of [true,false])await measure(line,server,cards,typed);
 }
}finally{
 await browser.close();
 servers.forEach(s=>s.close());
}
console.log(results.length,'runs,',errors.length,'errors');
if(errors.length)process.exitCode=1;
