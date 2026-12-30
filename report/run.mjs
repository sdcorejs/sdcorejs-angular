import fs from 'node:fs';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';

const v=Number(process.argv[2]);
assert([19,20,21,22].includes(v));
const app='v'+v;
const tools=resolve('v22/after/package.json');
const output=resolve('output/playwright',app);
const screenSizes={'412x839':[412,839],'320x640':[320,640],'767x1024':[767,1024]};
const testFiles=['field-reference','field-early','field-empty'];
const replaceOnce=(text,from,to)=>{const next=text.replace(from,to);assert.notEqual(text,next,String(from));return next};
const checker=resolve('repro/check-field.mjs');
assert.equal(JSON.parse(fs.readFileSync(app+'/after/node_modules/@sdcorejs/angular/package.json')).version,v+'.3.15');
for(const key of (process.argv.length>3?process.argv.slice(3):Object.keys(screenSizes))){
  const [width,height]=screenSizes[key];
  const dest=join(output,key);
  fs.mkdirSync(dest,{recursive:true});
  console.log(app,key,new Date().toISOString());
  const state={version:v+'.3.15',size:key,scenarios:[]};
  for(const suite of testFiles){
    let code=fs.readFileSync('repro/'+suite+'.mjs','utf8');
    // Same browser probes on four workspaces. Resolve tooling and locale chunks independently.
    code=replaceOnce(code,"createRequire(resolve(dir,'package.json'))","createRequire(resolve('../v22/after/package.json'))");
    code=replaceOnce(code,/^const catalogs = .*;$/m,`const stats=JSON.parse(readFileSync(join(root,'..',existsSync(join(root,'../stats.json'))?'stats.json':'browser-stats.json'),'utf8'));
const catalogs=Object.entries(stats.outputs).filter(([,meta])=>meta.entryPoint?.endsWith('sdcorejs-angular-i18n-locales-vi.mjs')).map(([file])=>basename(file));`);
    if(key!=='412x839')code=replaceOnce(code,"...devices['Pixel 7'],locale","...devices['Pixel 7'],viewport:{width:"+width+",height:"+height+"},locale");
    const probe=resolve(app,key+'-'+suite+'.mjs');
    fs.writeFileSync(probe,code);
    const result=spawnSync(process.execPath,[probe,'after',join(dest,suite)],{cwd:app,encoding:'utf8',timeout:175000});
    state.scenarios.push({suite,code:result.status});
    if(result.status!==0){console.log(result.stdout.slice(-380));console.error(result.stderr.slice(-670));throw Error('Probe failed '+app+' '+suite)}
  }
  const r=spawnSync(process.execPath,[checker],{cwd:dest,encoding:'utf8'});
  console.log(r.stdout.trim());
  if(r.stderr)console.error(r.stderr.slice(-500));
  const checks=JSON.parse(fs.readFileSync(join(dest,'field-checks.json')));
  assert.equal(checks.length,18);
  const failures=checks.filter(c=>!c.pass);
  assert.equal(r.status,failures.length?1:0);
  state.checkExit=r.status;
  state.earlyFailures=failures.filter(t=>t.suite!=='field-reference').length;
  state.controlFailures=failures.length-state.earlyFailures;
  console.log('check-field.mjs exit',r.status);
  fs.writeFileSync(join(dest,'run.json'),JSON.stringify(state,null,2)+'\n');
}
