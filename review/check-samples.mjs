import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {readFileSync,writeFileSync,mkdirSync,mkdtempDisposableSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const checker=join(root,'repro','after','check-field.mjs');
const read=file=>JSON.parse(readFileSync(file,'utf8'));
assert.equal(readFileSync(checker,'utf8'),readFileSync(join(root,'repro','before','check-field.mjs'),'utf8'));

function check(line, inject=false) {
  const scratch=mkdtempDisposableSync(join(tmpdir(),'field-245-'));
  try {
    let verified=0;
    for (const suite of ['field-early','field-empty','field-reference']) {
      for (const view of ['cards-field','table-field']) {
        const data=read(join(root,'ui',line,suite,view,'accessibility.json'));
        if(line!=='before'){
          for(const {step,focusedControl:box} of data.captures) {
            if(!box) continue;
            const waiting=suite!=='field-reference' && ['03-empty','04-typed'].includes(step);
            const expected=waiting || step==='08-en' ? 'Value' : 'Giá trị';
            assert.equal(box.role,'textbox');
            assert(box.sameElement && box.focused);
            assert.deepEqual(box.axNames,[expected],line+' / '+suite+' / '+view+' / '+step);
            assert.equal(box.name,expected);
            assert.equal(box.playwrightName,expected);
            verified++;
          }
        }
        if(inject && suite==='field-early' && view==='table-field'){
          const box=data.captures.find(c=>c.step==='05-translated').focusedControl;
          assert.equal(box.name,'Giá trị');
          // Only change a copy in a temporary directory. Leave the last read correct.
          box.axNames=['',box.name];
        }
        const dest=join(scratch.path,suite,'after',view);
        mkdirSync(dest,{recursive:true});
        writeFileSync(join(dest,'accessibility.json'),JSON.stringify(data));
      }
    }
    const run=spawnSync(process.execPath,[checker],{cwd:scratch.path,encoding:'utf8'});
    assert.equal(run.status,inject || line==='before'?1:0,run.stderr);
    const rows=read(join(scratch.path,'field-checks.json'));
    assert.equal(rows.length,18);
    if(!inject)assert(isDeepStrictEqual(rows,read(join(root,'ui',line,'field-checks.json'))));
    const failed=rows.filter(r=>!r.pass);
    assert.equal(failed.length,inject?1:line==='before'?14:0);
    if(inject){
      const [failure]=failed;
      assert.equal(failure.step,'05-translated');
      assert.equal(failure.first,'');
      assert.equal(failure.actual,'Giá trị');
    }else if(line==='before'){
      assert(failed.every(r=>r.suite!=='field-reference' && r.first==='' && r.actual===''));
    }else assert.equal(verified,28);
    return {line,syntheticFirstReadError:inject,checkerExit:run.status,passed:rows.length-failed.length,failed:failed.length,checks:rows.length,firstReadAssertions:verified};
  } finally {
    scratch.remove();
  }
}

const results=['before','v19','v20','v21','v22'].map(line=>check(line));
const negativeControl=check('v22',true);
console.log(JSON.stringify({results,negativeControl},null,2));
