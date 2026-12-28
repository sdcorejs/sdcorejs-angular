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
import { Component, inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { SdTable, SdTableOption } from '@sdcorejs/angular/components/table';
import { I18nService } from '@sdcorejs/angular/i18n';

const params = new URLSearchParams(location.search);
const cards = params.has('cards');
const disabled = params.has('disabled');
type Product = { code: string, name: string };
const products: Product[] = ['Bút chì','Giấy A4','Thước kẻ','Sổ tay'].map((name,i)=>({ code:'SP-00'+(i+1), name }));

@Component({
 selector:'fixture-app',
 imports:[SdTable],
 template: \`
  <main>
   <header><span>CORE UI · #241</span><span>{{mode}} · {{i18n.language()}} · {{status}}</span></header>
   <h1>Danh mục sản phẩm</h1>
   <section><sd-table autoId="products" [option]="option"></sd-table></section>
   <footer>
    <button (click)="i18n.setLanguage('en',{reload:false})">English</button>
    <button (click)="i18n.setLanguage('vi',{reload:false})">Tiếng Việt</button>
   </footer>
  </main>
 \`
})
class Host {
 readonly i18n=inject(I18nService);
 readonly mode=cards?'Thẻ':'Bảng';
 readonly status=disabled?'Tắt lọc':'Bật lọc';
 readonly option:SdTableOption<Product>={
  type:'local',rowKey:'code',items:()=>products,
  filter:{disabled,search:{filters:[
    {field:'amount',type:'number',title:'Số lượng'},
    {field:'day',type:'date',title:'Ngày',defaultOperator:'GREATER_OR_EQUAL'},
    {field:'start',type:'datetime',title:'Thời điểm',defaultOperator:'LESS_OR_EQUAL'}
  ],containFields:['code','name'],placeholder:'Tìm sản phẩm'}},
  columns:[{field:'code',type:'string',title:'Mã',filter:{operator:{enable:true,list:['CONTAIN','EQUAL']}}},{field:'name',type:'string',title:'Sản phẩm'}],
  mobile:{template:cards?{data:()=>({title:'code',subtitle:'name'})}:false}
 };
}
bootstrapApplication(Host,{providers:[provideAnimationsAsync(),provideRouter([])]}).catch(error=>console.error(error));
`);
