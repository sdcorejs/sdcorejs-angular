import fs from 'node:fs';
for(const name of ['field-reference','field-early','field-empty']){
 const entry=fs.readFileSync('../after/'+name+'.mjs','utf8')
  .replace("createRequire(resolve(dir,'package.json'))","createRequire(resolve('../after/after/package.json'))")
  .replace(/^const catalogs = .*;$/m,`const stats=JSON.parse(readFileSync(join(root,'..',existsSync(join(root,'../stats.json'))?'stats.json':'browser-stats.json'),'utf8'));
const catalogs=Object.entries(stats.outputs).filter(([key,value])=>value.entryPoint?.endsWith('sdcorejs-angular-i18n-locales-vi.mjs')).map(([key])=>basename(key));`);
 fs.writeFileSync(name+'.mjs',entry);
}
