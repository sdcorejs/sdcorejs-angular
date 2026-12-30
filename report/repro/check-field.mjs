import fs from 'node:fs';
import assert from 'node:assert/strict';
const tests=[];
for(const [suite,steps] of [
 ['field-reference',['03-empty','04-typed']],
 ['field-early',['03-empty','04-typed','05-translated','06-refocus']],
 ['field-empty',['03-empty','05-translated','06-typed-late']]
]){
 for(const view of ['table-field','cards-field']){
   const file=suite+'/after/'+view+'/accessibility.json';
   const run=JSON.parse(fs.readFileSync(file,'utf8'));
   for(const step of steps){
     const box=run.captures.find(x=>x.step===step).focusedControl;
     assert.equal(box.role,'textbox');assert.equal(box.focused,true);
     const waiting=suite!=='field-reference'&&Number(step.slice(0,2))<5;
     const first=box.axNames?.[0];
     const stable=Array.isArray(box.axNames)&&typeof first==='string'
       && first===box.name && box.axNames.every(name=>name===first);
     const pass=stable&&(waiting?!!first.trim():first==='Giá trị');
     tests.push({suite,view,step,expected:waiting?'nonempty':'Giá trị',first,actual:box.name,playwright:box.playwrightName,pass});
   }
 }
}
fs.writeFileSync('field-checks.json',JSON.stringify(tests,null,2)+'\n');
for(const suite of new Set(tests.map(t=>t.suite))){
 const group=tests.filter(t=>t.suite===suite);
 console.log(suite,group.filter(t=>t.pass).length+'/'+group.length,'Chrome AX names match the requirement');
}
if(tests.some(t=>!t.pass))process.exitCode=1;
