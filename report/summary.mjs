import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const matrix=[],flows=[],versions=new Set();
const sizes=['412x839','320x640','767x1024'];
const suites=['field-early','field-empty','field-reference'];
const views=['table-field','cards-field'];
const tests={'field-early':['03-empty','04-typed','05-translated','06-refocus'],'field-empty':['03-empty','05-translated','06-typed-late'],'field-reference':['03-empty','04-typed']};
const counts={early:0,failures:0,controls:0,controlPass:0,translatedMismatch:0,translatedMeasurements:0,refocusEmpty:0,refreshEmpty:0,images:0};
for(const n of (process.argv.length>2?process.argv.slice(2).map(Number):[19,20,21,22])){
 for(const size of sizes){
  const folder='output/playwright/v'+n+'/'+size;
  if(process.argv.length>2&&!fs.existsSync(folder+'/run.json'))continue;
  const manifest=json(folder+'/run.json');
  assert.equal(manifest.version,n+'.3.15');
  assert.equal(manifest.size,size);
  assert.equal(manifest.scenarios.length,3);
  assert(manifest.scenarios.every(s=>s.code===0));
  const checks=json(folder+'/field-checks.json');
  assert.equal(checks.length,18);
  assert.equal(manifest.checkExit,checks.every(c=>c.pass)?0:1);
  const line={version:n+'.3.15',size,early:0,failures:0,controls:0,controlPass:0,translatedMismatch:0,translatedMeasurements:0,refocusEmpty:0,refreshEmpty:0,images:0,checkExit:manifest.checkExit,checks:folder+'/field-checks.json'};
  for(const suite of suites)for(const view of views){
   const dir=folder+'/'+suite+'/after/'+view;
   const url=dir+'/accessibility.json';
   const ui=json(url);versions.add(ui.browser);
   assert.equal(ui.viewport.width+'x'+ui.viewport.height,size);
   assert.equal(ui.view,view);
   const flow={line:n,size,suite,view,url,captures:[]};
   const expected=['01-opener',...(view==='table-field'?['02-all']:[]),...tests[suite],...(suite==='field-early'?['07-refresh-ax']:[])];
   assert.deepEqual(ui.captures.map(c=>c.step),expected);
   for(const capture of ui.captures){
     const {step,focusedControl:box}=capture;
     const image=dir+'/'+step+'.png';
     const bytes=fs.readFileSync(image);
     assert.equal(bytes.toString('ascii',1,4),'PNG');
     assert.equal(bytes.readUInt32BE(16),ui.viewport.width);
     assert(bytes.readUInt32BE(20)>=ui.viewport.height);
     assert(capture.aria.length>0);
     line.images++;
     const item={step,image};
     if(box){
       assert(box.role==='textbox'&&box.focused&&box.sameElement);
       assert(Array.isArray(box.axNames)&&box.axNames.length>0);
       const early=suite!=='field-reference';
       const before=early&&['03-empty','04-typed'].includes(step);
       const typed=['04-typed','06-typed-late'].includes(step)||(suite==='field-early'&&step!=='03-empty');
       assert.equal(box.value,typed?'SP-002':'');
       const first=box.axNames[0];
       const pass=typeof first==='string'&&box.axNames.every(s=>s===first)&&first===box.name&&(before?!!first.trim():first==='Giá trị');
       const dom=box.dom.labelText.join(' ');
       assert.equal(dom,box.playwrightName);
       if(step==='07-refresh-ax'){
         if(box.axNames.every(x=>x===''))line.refreshEmpty++;
       }else{
         const c=checks.find(t=>t.suite===suite&&t.step===step&&t.view===view);
         assert.equal(c.pass,pass);assert.equal(c.first,first);assert.equal(c.actual,box.name);assert.equal(c.playwright,box.playwrightName);
         if(early){
           line.early++;
           if(!pass)line.failures++;
           if(!before){
             line.translatedMeasurements++;
             if(dom==='Giá trị'&&box.axNames.every(x=>x===''))line.translatedMismatch++;
           }
           if(step==='06-refocus'&&box.axNames.every(x=>x===''))line.refocusEmpty++;
         }else{
           line.controls++;
           if(pass)line.controlPass++;
         }
       }
       Object.assign(item,{dom,ax:box.name,playwright:box.playwrightName,value:box.value,focused:box.focused,readings:box.axNames,pass,diagnostic:step==='07-refresh-ax'});
     }
     flow.captures.push(item);
   }
   flows.push(flow);
  }
  assert.equal(line.early,14);assert.equal(line.controls,4);
  assert.equal(line.translatedMeasurements,8);
  assert.equal(line.failures,manifest.earlyFailures);
  assert.equal(line.controls-line.controlPass,manifest.controlFailures);
  for(const k of Object.keys(counts))counts[k]+=line[k];
  matrix.push(line); console.log(line.version,size,line.failures+'/14 early failures',line.controlPass+'/4 control pass',line.translatedMismatch+'/8 DOM/AX mismatches',line.images+' images');
 }
}
console.log(counts);
if(process.argv.length===2){
 assert.equal(matrix.length,12);
 assert.equal(versions.size,1);
 assert.equal(flows.length,72);
 const summary={checkedUTC:new Date().toISOString(),browser:[...versions][0],node:process.version,playwright:json('v22/after/node_modules/playwright/package.json').version,source:json('release.json').packages[0].source,matrix,counts,flows};
 fs.writeFileSync('summary.json',JSON.stringify(summary,null,2)+'\n');
}
