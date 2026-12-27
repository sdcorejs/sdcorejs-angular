import { writeFileSync as save, mkdirSync } from 'node:fs';
const dir = process.argv[2];
mkdirSync(dir,{recursive:true});
const write = (path, data) => save(dir+'/'+path, typeof data === 'string' ? data : JSON.stringify(data,null,2));
write('angular.json',{version:1,cli:{analytics:false},projects:{fixture:{projectType:'application',root:'',sourceRoot:'.',architect:{build:{
 builder:'@angular/build:application',options:{browser:'main.ts',tsConfig:'tsconfig.json',index:'index.html',styles:['node_modules/@sdcorejs/angular/assets/scss/sd-core.scss','host.css'],outputPath:'dist',outputHashing:'all'},
 configurations:{production:{optimization:true,sourceMap:false,aot:true}}}}}}});
write('tsconfig.json',{compilerOptions:{target:'ES2022',module:'ES2022',moduleResolution:'bundler',strict:true,skipLibCheck:true,experimentalDecorators:true},files:['main.ts'],angularCompilerOptions:{strictTemplates:true}});
write('index.html','<!doctype html><html lang="vi"><head><title>Core · Danh mục thử nghiệm</title><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"></head><body><fixture-app></fixture-app></body></html>');
write('host.css',`
html,body{margin:0;background:#f4f6fa;font:14px/1.5 system-ui;color:#16263d}
main{max-width:900px;margin:auto;padding:clamp(12px,4vw,40px)}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
h1{margin:4px 0 15px;font:650 25px/1.25 system-ui}
section{padding:12px;background:white;border:1px solid #d6dfe9;border-radius:12px}
header span{font:600 12px/1.5 system-ui;color:#455d78;letter-spacing:.08em}
footer{margin:16px 0}footer button,footer a{border:1px solid #acbace; color:#133f78;background:white; padding:6px 10px;border-radius:6px;cursor:pointer}
footer :focus-visible { outline: 3px solid #1168c5; outline-offset: 1px }
@media(max-width:600px){section{padding:6px}h1{font-size:22px}}
`);
write('main.ts',`
import { Component, inject, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter, RouterOutlet, RouterLink } from '@angular/router';
import { SdTable, SdTableOption } from '@sdcorejs/angular/components/table';
import { I18nService } from '@sdcorejs/angular/i18n';

const scenario = new URLSearchParams(location.search).get('case') || 'cold';
const unknown = scenario === 'unknown';
type Row = { code: string, name: string };
const rows = Array.from({length:1234}, (_,i) => ({
  code: 'SP-' + String(i+1).padStart(4,'0'),
  name: (i%2 ? 'Bút' : 'Vở') + ' ' + String(1234-i).padStart(4,'0')
}));

@Component({
  selector: 'fixture-list',
  imports: [SdTable,RouterLink],
  template: \`
    <header><span>CORE UI · #239</span><span>{{scenario}} · {{i18n.language()}}</span></header>
    <h1>Danh mục sản phẩm</h1>
    <section><sd-table autoId="products" syncQueryParams [option]="option"></sd-table></section>
    <footer>
      <button (click)="i18n.setLanguage('en',{reload:false})">English</button>
      <button (click)="i18n.setLanguage('vi',{reload:false})">Tiếng Việt</button>
      <a routerLink="/detail">Xem chi tiết</a>
    </footer>
  \`
})
class List {
 readonly i18n = inject(I18nService);
 readonly scenario = scenario;
 readonly option: SdTableOption<Row> = {
   type: 'server', rowKey:'code',
   items: async filter => {
     const term = filter.search?.term?.trim().toLowerCase() ?? '';
     const hits = rows.filter(x => x.name.toLowerCase().includes(term) || x.code.toLowerCase().includes(term));
     if (filter.orderBy === 'name') hits.sort((a,b) => a.name.localeCompare(b.name,'vi') * (filter.orderDirection === 'DESC' ? -1 : 1));
     const start = filter.pageNumber*filter.pageSize;
     const items = hits.slice(start,start+filter.pageSize);
     return unknown ? {items,hasMore:start+items.length<hits.length} : {items,total:hits.length};
   },
   columns: [{field:'code',type:'string',title:'Mã'}, {field:'name',type:'string',sortable:true,title:'Sản phẩm'}],
   filter: {search:{containFields:['name','code'],placeholder:'Lọc sản phẩm'}},
   sort:{enable:true},
   paginate: {pageSize:5,pages:[5,10],showFirstLastButtons:true, ...(unknown ? {total:'unknown' as const} : {})}
 };
}

@Component({ template:'<h1>Chi tiết sản phẩm</h1><p>Danh mục thử nghiệm</p>' })
class Detail {}
@Component({ selector:'fixture-app', imports:[RouterOutlet], template:'<main><router-outlet /></main>' })
class Host {}
bootstrapApplication(Host,{providers:[
 provideAnimationsAsync(), provideRouter([{path:'alpha/product',component:List},{path:'detail',component:Detail}]),
 ...(scenario === 'warm' ? [provideAppInitializer(() => (inject(I18nService) as I18nService & {initialize?:()=>Promise<void>}).initialize?.())] : [])
]}).catch(e => console.error(e));
`);
if (dir === 'locked' || dir === 'published') {
 const fs = await import('node:fs');
 write('main.ts',fs.readFileSync(dir+'/main.ts','utf8').replace('filter.search?', 'filter.quickSearch?').replace('filter: {search:', 'filter: {quickSearch:'));
}
if (dir === 'locked') {
 const fs = await import('node:fs');
 write('main.ts',fs.readFileSync(dir+'/main.ts','utf8').replace('return unknown ? {items,hasMore:start+items.length<hits.length} : ', 'return ').replace(", ...(unknown ? {total:'unknown' as const} : {})",""));
}
