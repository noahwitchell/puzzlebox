// Joins js/*.js into app.js, a plain script, so index.html also works when double-clicked (browsers block modules on file://).
import{readFileSync,writeFileSync}from'fs';
const dir=new URL('../js/',import.meta.url),order=['levels','levels2','levels3','draw','gobo','thread','carve','drop','pack','dials','overprint','stream','fill','strike','worth','quilt','main'];let out='(()=>{const $mods={};\n';
for(const n of order){const names=[];const s=readFileSync(new URL(n+'.js',dir),'utf8')
  .replace(/import\s*\{([^}]*)\}\s*from\s*'\.\/(\w+)\.js';?/g,'const{$1}=$$mods.$2;')
  .replace(/^export (const|function|class) ([\w$]+)/gm,(_,k,v)=>{names.push(v);return`${k} ${v}`});
  if(/^\s*(import|export)\b/m.test(s))throw Error(n+': unhandled import/export');
  if(n==='draw')for(const m of s.matchAll(/^const [^\n]*/gm)){if(m[0].startsWith('const INK'))names.push(...[...m[0].matchAll(/(\w+)='/g)].map(x=>x[1]).filter(x=>x!=='INK'))}
  out+=`$mods.${n}=(()=>{\n${s}\nreturn{${names}}})();\n`}
writeFileSync(new URL('../app.js',import.meta.url),out+'})();\n');console.log('app.js built');
// Smoke test: load the bundle against stub DOM objects so a broken start-up fails here, not on the page.
const any=()=>new Proxy(function(){},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?undefined:any(),set:()=>true,apply:()=>any(),construct:()=>any()});
const doc={getElementById:any,createElement:any,addEventListener:any};
new Function('document','localStorage','ResizeObserver','window','onkeydown','addEventListener',readFileSync(new URL('../app.js',import.meta.url),'utf8'))(doc,{},any(),{},null,any());console.log('starts cleanly');
