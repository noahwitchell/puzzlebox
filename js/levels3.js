// Pure logic for Strike, Worth and Quilt (number puzzles), plus Fill's shapes. No DOM.
// Every level here is kept only if plain step-by-step deduction finishes it, so nobody ever has to guess.
import{rng}from'./levels.js';
const tier=(n,...cuts)=>cuts.filter(c=>n>=c).length,range=n=>Array.from({length:n},(_,i)=>i);

/* ---------- STRIKE: cross out numbers so every line adds up ---------- */
export const lines=(w,h)=>[...range(h).map(y=>range(w).map(x=>y*w+x)),...range(w).map(x=>range(h).map(y=>y*w+x))];
// mark: 0 unknown, 1 struck, 2 kept. Returns the cells one line alone can settle.
export function strikeStep(L,mark){for(const[k,l]of lines(L.w,L.h).entries()){let can1=0,can2=0;
    for(let m=0;m<1<<l.length;m++){let s=0,ok=true;l.forEach((c,i)=>{const keep=m>>i&1;if(keep)s+=L.num[c];if(mark[c]&&mark[c]!==(keep?2:1))ok=false});if(ok&&s===L.goal[k]){can2|=m;can1|=~m}}
    const o=[];l.forEach((c,i)=>{const a=can1>>i&1,b=can2>>i&1;if(!mark[c]&&a!==b)o.push([c,b?2:1])});if(o.length)return o}
  return null}
export function strikeLevel(n){const r=rng('strike'+n),[w,h]=[[3,3],[4,4],[5,4],[5,5],[5,6],[6,6]][tier(n,3,6,10,15,21)];
  for(;;){const num=range(w*h).map(()=>1+r.i(9)),sol=num.map(()=>r.f()<.42?1:2),goal=lines(w,h).map(l=>l.reduce((s,c)=>s+(sol[c]===2?num[c]:0),0));
    if(goal.some(g=>!g)||lines(w,h).filter(l=>l.every(c=>sol[c]===2)).length>1)continue;
    const L={w,h,num,goal,sol},m=num.map(()=>0);let s;while(s=strikeStep(L,m))for(const[c,v]of s)m[c]=v;
    if(m.every(Boolean))return L}}

/* ---------- WORTH: each shape hides a number, totals are the clues ---------- */
export const worthLines=L=>lines(L.w,L.h).map((l,k)=>({cells:l,sum:L.sum[k]}));
// next shape that can be worked out: from one line, or from two lines about the same two shapes
export function worthStep(L,val){const E=worthLines(L).map(l=>{const c=Array(L.k).fill(0);let s=l.sum;for(const i of l.cells){const t=L.cell[i];if(t<0)continue;if(val[t])s-=val[t];else c[t]++}return{c,s,u:c.flatMap((v,t)=>v?[t]:[])}});
  for(const e of E)if(e.u.length===1)return{t:e.u[0],v:e.s/e.c[e.u[0]],pair:false};
  for(const a of E)for(const b of E){if(a===b)continue;const u=[...new Set([...a.u,...b.u])];
    if(u.length===2){const[p,q]=u,d=a.c[p]*b.c[q]-a.c[q]*b.c[p];if(d)return{t:p,v:(a.s*b.c[q]-a.c[q]*b.s)/d,pair:true}}
    const dif=a.c.map((v,t)=>v-b.c[t]),z=dif.flatMap((v,t)=>v?[t]:[]);if(z.length===1)return{t:z[0],v:(a.s-b.s)/dif[z[0]],pair:true}}
  return null}
export function worthLevel(n){const r=rng('worth'+n),t=tier(n,3,6,11,17),[w,h,k,pairs,gaps]=[[3,3,3,0,0],[3,3,3,1,0],[4,3,4,1,1],[4,4,5,1,2],[4,4,5,2,2]][t];
  for(;;){const sol=r.shuffle(range(9)).slice(0,k).map(v=>v+1),cell=range(w*h).map(()=>r.i(k));for(const i of r.shuffle(range(w*h)).slice(0,gaps))cell[i]=-1;
    if(new Set(cell.filter(v=>v>=0)).size<k)continue;
    const L={w,h,k,cell,sol,sum:lines(w,h).map(l=>l.reduce((s,i)=>s+(cell[i]<0?0:sol[cell[i]]),0))},kinds=lines(w,h).map(l=>new Set(l.map(i=>cell[i]).filter(v=>v>=0)).size);
    if(kinds.includes(0)||kinds.filter(v=>v===1).length>(t?0:1))continue;
    const val=Array(k).fill(0);let s,p=0;while(s=worthStep(L,val)){val[s.t]=s.v;if(s.pair)p++}
    if(val.every(Boolean)&&p>=pairs)return L}}
export const worthOk=(L,v)=>worthLines(L).every(l=>l.cells.reduce((s,i)=>s+(L.cell[i]<0?0:v[L.cell[i]]||99),0)===l.sum);

/* ---------- QUILT: 1 to n once per row and column, every patch adds up ---------- */
const bits=m=>{const o=[];for(let v=1;m>>v;v++)if(m>>v&1)o.push(v);return o};
const clash=(a,b,n)=>a%n===b%n||(a/n|0)===(b/n|0);
// narrow the candidates of one group (a line or a patch) to values that some full filling uses
function narrow(L,cand,g,sum){const n=L.n,sup=g.map(()=>0),pick=[];
  const go=(i,s)=>{if(i===g.length){if(sum==null||s===sum)pick.forEach((v,j)=>sup[j]|=1<<v);return}
    for(const v of bits(cand[g[i]])){if(sum!=null&&s+v>sum)break;let ok=true;for(let j=0;j<i;j++)if(pick[j]===v&&clash(g[i],g[j],n)){ok=false;break}if(ok){pick[i]=v;go(i+1,s+v)}}pick.length=i};
  go(0,0);let ch=false;g.forEach((c,j)=>{if(cand[c]!==sup[j]){cand[c]=sup[j];ch=true}});return ch}
// values: 0 = empty. Returns [cell,value] of the next empty cell that can be settled, or null.
export function quiltStep(L,val){const all=(1<<L.n+1)-2,cand=val.map(v=>v?1<<v:all),G=[...L.patch.map((p,i)=>[p,L.sum[i]]),...lines(L.n,L.n).map(l=>[l,null])];
  const found=()=>{const i=cand.findIndex((c,j)=>!val[j]&&c&&!(c&c-1));return i<0?null:[i,Math.log2(cand[i])]};
  for(let ch=true;ch;){ch=false;for(const[g,s]of G)if(narrow(L,cand,g,s)){ch=true;const f=found();if(f)return f}}return found()}
export function quiltLevel(n){const r=rng('quilt'+n),t=tier(n,4,8,13,20),[z,single]=[[4,3],[4,1],[5,2],[5,0],[6,1]][t];
  for(;;){const a=r.shuffle(range(z)),b=r.shuffle(range(z)),c=r.shuffle(range(z)),sol=range(z*z).map(i=>c[(a[i/z|0]+b[i%z])%z]+1),of=Array(z*z).fill(-1),patch=[];
    const nb=i=>[i%z?i-1:-1,i%z<z-1?i+1:-1,i-z,i+z].filter(j=>j>=0&&j<z*z);
    for(const i of r.shuffle(range(z*z))){if(of[i]>=0)continue;const p=[i],size=2+r.i(z>4?3:2);of[i]=patch.length;while(p.length<size){const o=p.flatMap(nb).filter(j=>of[j]<0);if(!o.length)break;const j=r.pick(o);of[j]=patch.length;p.push(j)}patch.push(p.sort((x,y)=>x-y))}
    if(patch.filter(p=>p.length===1).length!==single)continue;
    const L={n:z,sol,of,patch,sum:patch.map(p=>p.reduce((s,i)=>s+sol[i],0))},v=sol.map(()=>0);
    // solve once, keeping candidates between steps, to see whether deduction alone finishes
    const cand=v.map(()=>(1<<z+1)-2),G=[...patch.map((p,i)=>[p,L.sum[i]]),...lines(z,z).map(l=>[l,null])];for(let ch=true;ch;){ch=false;for(const[g,s]of G)if(narrow(L,cand,g,s))ch=true}
    if(cand.some(m=>m&m-1))continue;
    // patch colors: neighbors differ wherever five colors allow it
    L.col=[];patch.forEach((p,i)=>{const near=new Set(p.flatMap(nb).map(j=>L.col[of[j]]));L.col[i]=r.shuffle(range(5)).find(k=>!near.has(k))??i%5});
    return L}}
export function quiltBad(L,val){const bad=new Set(),n=L.n;val.forEach((v,i)=>{if(v)val.forEach((u,j)=>{if(j>i&&u===v&&clash(i,j,n)){bad.add(i);bad.add(j)}})});
  const sums=L.patch.map((p,i)=>{const s=p.reduce((a,c)=>a+val[c],0),full=p.every(c=>val[c]);return s>L.sum[i]||full&&s!==L.sum[i]});return{cells:bad,sums}}
export const quiltOk=(L,val)=>{const b=quiltBad(L,val);return val.every(Boolean)&&!b.cells.size&&!b.sums.includes(true)};

/* ---------- FILL: shapes for the 8 by 8 board ---------- */
const grid=s=>s.split('/').flatMap((row,y)=>[...row].flatMap((c,x)=>c==='#'?[[x,y]]:[]));
export const FILL=['#','##','#/#','###','#/#/#','####','#/#/#/#','#####','#/#/#/#/#','##/##','##/##','###/###','##/##/##','###/###/###','##/#','##/.#','#/##','.#/##','###/#','###/..#','#../###','..#/###','##/#/#','##/.#/.#','#/#/##','.#/.#/##','###/.#','.#/###','#/##/#','.#/##/.#','.##/##','##/.##','#/##/.#','.#/##/#','###/#/#','###/..#/..#','#/#/###','..#/..#/###'].map(grid);
export const fits=(b,c,x,y)=>c.every(([i,j])=>x+i>=0&&x+i<8&&y+j>=0&&y+j<8&&!b[(y+j)*8+x+i]);
export const spots=(b,c)=>{const o=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(fits(b,c,x,y))o.push([x,y]);return o};
const LN=lines(8,8);
export function stamp(b,c,x,y,v){const full=[...b];for(const[i,j]of c)full[(y+j)*8+x+i]=v;const done=LN.filter(l=>l.every(i=>full[i])),gone=new Set(done.flat());return{full,gone,lines:done.length,board:full.map((v,i)=>gone.has(i)?0:v)}}
// three shapes that can all be placed one after another in some order (so a dead end is never just bad luck)
export function deal(b,rand=Math.random){let last;for(let k=0;k<60;k++){const t=range(3).map(()=>Math.floor(rand()*FILL.length));last=t;let budget=400;
    const go=(b,left)=>{if(!left.length)return true;for(let i=0;i<left.length;i++){const c=FILL[left[i]];for(const[x,y]of spots(b,c)){if(--budget<0)return false;if(go(stamp(b,c,x,y,1).board,left.filter((_,j)=>j!==i)))return true}}return false};
    if(go(b,t))return t}
  return b.every(Boolean)?last:[0,0,0]}
