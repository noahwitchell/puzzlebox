(()=>{const $mods={};
$mods.levels=(()=>{
// Pure puzzle logic: generators, rules, solvers. No DOM.
function rng(str){let h=2166136261;for(const c of str)h=Math.imul(h^c.charCodeAt(0),16777619);
  const f=()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  return{f,i:n=>Math.floor(f()*n),pick:a=>a[Math.floor(f()*a.length)],
    shuffle:a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(f()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}}}
const tier=(n,...cuts)=>cuts.filter(c=>n>=c).length;

/* ---------- GOBO: coloured light shapes on a wall ---------- */
const WALL=8,SUB=10,PX=WALL*SUB;
const T=1/3;
const SHAPES={ // inside test in a [-1,1] box, and number of distinct quarter turns
  circle:{turns:1,in:(x,y)=>x*x+y*y<=1},
  ring:{turns:1,in:(x,y)=>{const r=x*x+y*y;return r<=1&&r>=.25}},
  cross:{turns:1,in:(x,y)=>Math.abs(x)<=T||Math.abs(y)<=T},
  star:{turns:1,in:(x,y)=>(1-Math.abs(x))**2+(1-Math.abs(y))**2>=1},
  bar:{turns:2,in:(x,y)=>Math.abs(y)<=T},
  half:{turns:4,in:(x,y)=>x*x+y*y<=1&&y<=0},
  tri:{turns:4,in:(x,y)=>y>=x},
  quarter:{turns:4,in:(x,y)=>(x+1)**2+(y-1)**2<=4},
  ell:{turns:4,in:(x,y)=>x<=-T||y>=T}};
const cache={};
function mask(shape,s,rot){const k=shape+s+rot;if(cache[k])return cache[k];const n=s*SUB,m=new Uint8Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){let x=(2*i+1)/n-1,y=(2*j+1)/n-1;
    for(let r=0;r<rot;r++)[x,y]=[y,-x]; // undo a clockwise quarter turn
    m[j*n+i]=SHAPES[shape].in(x,y)?1:0}
  return cache[k]=m}
function hitLamp(l,x,y){let u=(x-l.x)/l.s*2-1,v=(y-l.y)/l.s*2-1;if(Math.abs(u)>1||Math.abs(v)>1)return false;
  for(let r=0;r<l.rot;r++)[u,v]=[v,-u];return SHAPES[l.shape].in(u,v)}
// lamp colour: 1 red, 2 green, 4 blue, 0 = blocker (removes all light)
function light(lamps){const w=new Uint8Array(PX*PX);
  for(const pass of[0,1])for(const l of lamps){if((l.c===0)!==(pass===1))continue;const m=mask(l.shape,l.s,l.rot),n=l.s*SUB;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(m[j*n+i]){const p=(l.y*SUB+j)*PX+l.x*SUB+i;w[p]=pass?0:w[p]|l.c}}
  return w}
const diff=(a,b)=>{let d=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])d++;return d};
const goboSolved=(lamps,target)=>diff(light(lamps),target)<60; // slack covers samples on diagonal edges
function goboLevel(n){const r=rng('gobo'+n),t=tier(n,3,7,13,21),count=2+t,blocker=n>=8&&n%2===0,names=Object.keys(SHAPES);
  for(;;){const cols=r.shuffle([1,2,4]),sh=r.shuffle(n<2?['circle','ring','cross','star']:names),sol=[];
    for(let k=0;k<count;k++){const s=r.pick(n<3?[4,5]:[3,4,4,5]),shape=sh[k%sh.length];
      sol.push({shape,s,c:blocker&&k===count-1?0:cols[k%3],x:r.i(WALL-s+1),y:r.i(WALL-s+1),rot:r.i(SHAPES[shape].turns)})}
    const target=light(sol);
    let mixed=0;for(const v of target)if(v===3||v===5||v===6||v===7)mixed++;
    if(mixed<250)continue;
    if(sol.some((_,k)=>diff(light(sol.filter((_,j)=>j!==k)),target)<220))continue; // every lamp must matter
    const start=sol.map(l=>{let q;do q={...l,x:r.i(WALL-l.s+1),y:r.i(WALL-l.s+1),rot:r.i(SHAPES[l.shape].turns)};while(q.x===l.x&&q.y===l.y);return q});
    if(goboSolved(start,target))continue;
    return{sol,start,target}}}

/* ---------- THREAD: one line through every tile, each step shares shape or colour ---------- */
const linked=(a,b)=>a.s===b.s||a.c===b.c;
function threadLevel(n){const r=rng('thread'+n),t=tier(n,3,8,14,22),[w,h,k]=[[3,3,3],[4,4,3],[5,5,4],[5,6,4],[6,6,5]][t];
  let p=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)p.push(y*w+(y%2?w-1-x:x));
  const nb=i=>{const x=i%w,y=i/w|0,o=[];if(x)o.push(i-1);if(x<w-1)o.push(i+1);if(y)o.push(i-w);if(y<h-1)o.push(i+w);return o};
  for(let i=0;i<w*h*30;i++){if(r.i(2))p.reverse();const e=p[p.length-1],q=r.pick(nb(e)),j=p.indexOf(q);p=[...p.slice(0,j+1),...p.slice(j+1).reverse()]} // backbite shuffle
  const tiles=[];let cur={s:r.i(k),c:r.i(k)};
  for(const i of p){tiles[i]=cur;const o=v=>(v+1+r.i(k-1))%k;cur=r.i(2)?{s:cur.s,c:o(cur.c)}:{s:o(cur.s),c:cur.c}}
  return{w,h,tiles,sol:p}}
const threadOk=(L,p)=>p.length===L.tiles.length&&new Set(p).size===p.length&&p.every((v,i)=>!i||(adj(L,p[i-1],v)&&linked(L.tiles[p[i-1]],L.tiles[v])));
const adj=(L,a,b)=>Math.abs(a%L.w-b%L.w)+Math.abs((a/L.w|0)-(b/L.w|0))===1;

/* ---------- CARVE: cut the grid into boxes that each add up to the same number ---------- */
function carveLevel(n){const r=rng('carve'+n),t=tier(n,3,7,13,21),w=[4,5,6,6,7][t],h=[4,5,6,7,8][t],goal=n<5?10:r.pick([10,12,14,15]);
  for(;;){const g=Array(w*h).fill(-1),sol=[];let ok=true;
    for(let i=0;i<w*h&&ok;i++){if(g[i]>=0)continue;const x=i%w,y=i/w|0,opt=[];
      for(let bh=1;bh<=4;bh++)for(let bw=1;bw<=4;bw++){const a=bw*bh;if(a<2||a>6||a*9<goal||x+bw>w||y+bh>h)continue;
        let free=true;for(let b=0;b<bh;b++)for(let c=0;c<bw;c++)if(g[(y+b)*w+x+c]>=0)free=false;
        if(free)opt.push([bw,bh])}
      if(!opt.length){ok=false;break}
      const[bw,bh]=r.pick(opt);for(let b=0;b<bh;b++)for(let c=0;c<bw;c++)g[(y+b)*w+x+c]=sol.length;sol.push({x,y,w:bw,h:bh})}
    if(!ok)continue;
    const num=Array(w*h);
    for(const b of sol){const a=b.w*b.h,v=Array(a).fill(1);for(let s=goal-a;s>0;){const j=r.i(a);if(v[j]<9){v[j]++;s--}}
      cells(b,w).forEach((c,j)=>num[c]=v[j])}
    return{w,h,goal,num,sol}}}
function cells(b,w){const o=[];for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++)o.push((b.y+y)*w+b.x+x);return o}
const boxSum=(L,b)=>cells(b,L.w).reduce((s,c)=>s+L.num[c],0);
const carveOk=(L,bs)=>{const s=new Set(bs.flatMap(b=>cells(b,L.w)));return s.size===L.w*L.h&&bs.every(b=>boxSum(L,b)===L.goal)&&bs.reduce((a,b)=>a+b.w*b.h,0)===s.size};

return{rng,WALL,SHAPES,hitLamp,light,diff,goboSolved,goboLevel,linked,threadLevel,threadOk,adj,carveLevel,cells,boxSum,carveOk}})();
$mods.levels2=(()=>{
// Pure logic for Drop, Pack, Dials and Overprint. No DOM.
const{rng}=$mods.levels;
const tier=(n,...cuts)=>cuts.filter(c=>n>=c).length;

/* ---------- tetrominoes: ROT[type][rot] = cells, packed against 0,0 ---------- */
const BASE={I:[[0,0],[1,0],[2,0],[3,0]],O:[[0,0],[1,0],[0,1],[1,1]],T:[[0,0],[1,0],[2,0],[1,1]],S:[[1,0],[2,0],[0,1],[1,1]],Z:[[0,0],[1,0],[1,1],[2,1]],J:[[0,0],[0,1],[1,1],[2,1]],L:[[2,0],[0,1],[1,1],[2,1]]};
const pack0=c=>{const x=Math.min(...c.map(p=>p[0])),y=Math.min(...c.map(p=>p[1]));return c.map(p=>[p[0]-x,p[1]-y]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])};
const TYPES=Object.keys(BASE);
const ROT=Object.fromEntries(TYPES.map(t=>{const o=[];let c=pack0(BASE[t]);for(let i=0;i<4;i++){if(!o.some(q=>String(q)===String(c)))o.push(c);c=pack0(c.map(([x,y])=>[-y,x]))}return[t,o]}));
const wide=c=>Math.max(...c.map(p=>p[0]))+1;
const tall=c=>Math.max(...c.map(p=>p[1]))+1;

/* ---------- DROP: clear the whole board with a fixed queue ---------- */
function landing(b,c,x){const fits=y=>c.every(([i,j])=>x+i>=0&&x+i<b[0].length&&y+j<b.length&&!b[y+j][x+i]);if(!fits(0))return-1;let y=0;while(fits(y+1))y++;return y}
function drop(b,c,x,v){const y=landing(b,c,x);if(y<0)return null;const full=b.map(r=>[...r]);for(const[i,j]of c)full[y+j][x+i]=v;
  const rows=full.map((r,k)=>r.every(Boolean)?k:-1).filter(k=>k>=0),left=full.filter(r=>!r.every(Boolean));while(left.length<b.length)left.unshift(Array(b[0].length).fill(0));
  return{y,full,rows,board:left}}
const empty=b=>b.every(r=>r.every(v=>!v));
function dropLevel(n){const r=rng('drop'+n),t=tier(n,3,6,10,15,21),[w,h,k]=[[5,2,2],[6,3,3],[6,4,4],[6,4,5],[7,5,6],[8,5,7]][t],H=h+4;
  for(;;){const top=Array(w).fill(h),sol=[]; // take pieces off a full block from the top, then hand them back in reverse
    while(sol.length<k){const opt=[];for(const ty of TYPES){if(sol.filter(s=>s.t===ty).length>1)continue;ROT[ty].forEach((c,rot)=>{for(let x=0;x+wide(c)<=w;x++){const cols=Array.from({length:wide(c)},(_,i)=>c.filter(p=>p[0]===i).map(p=>p[1]));
        const y=H-top[x]-Math.min(...cols[0]);if(cols.every((q,i)=>y+Math.min(...q)===H-top[x+i]&&y+Math.max(...q)<H))opt.push({t:ty,rot,x,cols})}})}
      if(!opt.length)break;const ty=r.pick([...new Set(opt.map(o=>o.t))]),m=r.pick(opt.filter(o=>o.t===ty));m.cols.forEach((q,i)=>top[m.x+i]-=q.length);sol.unshift({t:m.t,rot:m.rot,x:m.x})}
    if(sol.length<k||Math.min(...top)>0)continue;
    return{w,h:H,board:Array.from({length:H},(_,y)=>top.map(v=>y>=H-v?8:0)),sol,start:sol.map(s=>r.i(ROT[s.t].length))}}}

/* ---------- PACK: fill the space with tetrominoes ---------- */
function packLevel(n){const r=rng('pack'+n),t=tier(n,3,6,10,15,21),[w,h,holes]=[[4,3,0],[4,4,0],[5,5,5],[5,5,1],[6,6,4],[7,6,2]][t];
  for(;;){const g=Array(w*h).fill(0);for(let i=0;i<holes;){const p=r.i(w*h);if(!g[p]){g[p]=-1;i++}}
    const open=g.map(v=>v===0),sol=[];let left=4000;
    const go=()=>{const i=g.indexOf(0);if(i<0)return true;if(--left<0)return false;const x=i%w,y=i/w|0;
      for(const ty of r.shuffle(TYPES)){if(sol.filter(s=>s.t===ty).length>1)continue;for(const rot of r.shuffle(ROT[ty].map((_,k)=>k))){const c=ROT[ty][rot],ox=x-c[0][0]; // c[0] is its first cell in reading order
          const at=c.map(([a,b])=>ox+a>=0&&ox+a<w&&y+b<h?(y+b)*w+ox+a:-1);if(at.some(p=>p<0||g[p]))continue;
          at.forEach(p=>g[p]=1);sol.push({t:ty,rot,x:ox,y});if(go())return true;sol.pop();at.forEach(p=>g[p]=0)}}
      return false};
    if(go()){const s=r.shuffle(sol);return{w,h,open,sol:s,start:s.map(p=>r.i(ROT[p.t].length))}}}}
const packCells=(L,p)=>ROT[p.t][p.rot].map(([a,b])=>p.x+a>=0&&p.x+a<L.w&&p.y+b>=0&&p.y+b<L.h&&L.open[(p.y+b)*L.w+p.x+a]?(p.y+b)*L.w+p.x+a:-1);
function packOk(L,ps){const c=ps.flatMap(p=>p.x==null?[]:packCells(L,p));return!c.includes(-1)&&new Set(c).size===c.length&&c.length===L.open.filter(Boolean).length}

/* ---------- DIALS: overlapping wheels of four dots ---------- */
const ring=(L,d)=>{const m=L.w-1,i=(d/m|0)*L.w+d%m;return[i,i+1,i+L.w+1,i+L.w]};
function twist(L,s,d,q){const c=ring(L,d),o=[...s];q=(q%4+4)%4;c.forEach((p,i)=>o[c[(i+q)%4]]=s[p]);return o}
function dialsLevel(n){const r=rng('dials'+n),t=tier(n,3,6,10,15,21),[w,h,k]=[[3,2,2],[3,3,2],[3,3,3],[4,3,4],[4,4,5],[4,4,7]][t],L={w,h},rows=h===2||r.i(2)===0,cols=r.shuffle([0,1,2,3,4]),nd=(w-1)*(h-1);
  L.target=Array.from({length:w*h},(_,i)=>cols[rows?i/w|0:i%w]);
  for(;;){let s=L.target;const path=[];let last=-1;while(path.length<k){const d=r.i(nd);if(d===last)continue;const q=r.pick([1,-1]);s=twist(L,s,d,q);path.unshift({d,q:-q});last=d}
    if(near(L,s,Math.min(k-1,3)))continue;return{...L,start:s,path,k}}}
function near(L,s,depth){if(String(s)===String(L.target))return true;if(!depth)return false;const nd=(L.w-1)*(L.h-1);for(let d=0;d<nd;d++)for(const q of[1,-1,2])if(near(L,twist(L,s,d,q),depth-1))return true;return false}

/* ---------- OVERPRINT: stamp in the right order ---------- */
const G=6;
const M={top:(x,y)=>y<3,left:x=>x<3,rowA:(x,y)=>y===1||y===2,rowB:(x,y)=>y===3||y===4,mid:(x,y)=>y===2||y===3,colA:x=>x===1||x===2,colB:x=>x===3||x===4,midC:x=>x===2||x===3,frame:(x,y)=>x%5===0||y%5===0,
  inner:(x,y)=>x>0&&x<5&&y>0&&y<5&&(x===1||x===4||y===1||y===4),block:(x,y)=>x>0&&x<5&&y>0&&y<5,core:(x,y)=>x>1&&x<4&&y>1&&y<4,ex:(x,y)=>x===y||x+y===5,stair:(x,y)=>x<=y,stairB:(x,y)=>x+y>=5,
  tl:(x,y)=>x<4&&y<4,br:(x,y)=>x>1&&y>1,tr:(x,y)=>x>1&&y<4,bl:(x,y)=>x<4&&y>1,ell:(x,y)=>x<2||y>3,bars:(x,y)=>y%2===0,posts:x=>x%2===1};
const MASK=Object.fromEntries(Object.entries(M).map(([k,f])=>[k,Array.from({length:36},(_,i)=>f(i%6,i/6|0))]));
function print(st,order){const o=Array(36).fill(-1);for(const s of order)MASK[st[s].m].forEach((v,i)=>{if(v)o[i]=st[s].c});return o}
function perms(k){if(k===1)return[[0]];return perms(k-1).flatMap(p=>Array.from({length:k},(_,i)=>[...p.slice(0,i),k-1,...p.slice(i)]))}
function printLevel(n){const r=rng('print'+n),k=[3,4,5,6][tier(n,3,8,15)],P=perms(k);
  for(;;){const ms=r.shuffle(Object.keys(MASK)).slice(0,k),cs=r.shuffle([0,1,2,3,4,5]),st=ms.map((m,i)=>({m,c:cs[i]})),sol=r.shuffle(st.map((_,i)=>i)),target=print(st,sol),key=String(target);
    if(st.some(s=>target.filter(v=>v===s.c).length<2))continue;
    if(P.filter(p=>String(print(st,p))===key).length>(n<6?2:1))continue;
    return{st,sol,target}}}

return{TYPES,ROT,wide,tall,landing,drop,empty,dropLevel,packLevel,packCells,packOk,ring,twist,dialsLevel,G,MASK,print,printLevel}})();
$mods.levels3=(()=>{
// Pure logic for Strike, Worth and Quilt (number puzzles), plus Fill's shapes. No DOM.
// Every level here is kept only if plain step-by-step deduction finishes it, so nobody ever has to guess.
const{rng}=$mods.levels;
const tier=(n,...cuts)=>cuts.filter(c=>n>=c).length,range=n=>Array.from({length:n},(_,i)=>i);

/* ---------- STRIKE: cross out numbers so every line adds up ---------- */
const lines=(w,h)=>[...range(h).map(y=>range(w).map(x=>y*w+x)),...range(w).map(x=>range(h).map(y=>y*w+x))];
// mark: 0 unknown, 1 struck, 2 kept. Returns the cells one line alone can settle.
function strikeStep(L,mark){for(const[k,l]of lines(L.w,L.h).entries()){let can1=0,can2=0;
    for(let m=0;m<1<<l.length;m++){let s=0,ok=true;l.forEach((c,i)=>{const keep=m>>i&1;if(keep)s+=L.num[c];if(mark[c]&&mark[c]!==(keep?2:1))ok=false});if(ok&&s===L.goal[k]){can2|=m;can1|=~m}}
    const o=[];l.forEach((c,i)=>{const a=can1>>i&1,b=can2>>i&1;if(!mark[c]&&a!==b)o.push([c,b?2:1])});if(o.length)return o}
  return null}
function strikeLevel(n){const r=rng('strike'+n),[w,h]=[[3,3],[4,4],[5,4],[5,5],[5,6],[6,6]][tier(n,3,6,10,15,21)];
  for(;;){const num=range(w*h).map(()=>1+r.i(9)),sol=num.map(()=>r.f()<.42?1:2),goal=lines(w,h).map(l=>l.reduce((s,c)=>s+(sol[c]===2?num[c]:0),0));
    if(goal.some(g=>!g)||lines(w,h).filter(l=>l.every(c=>sol[c]===2)).length>1)continue;
    const L={w,h,num,goal,sol},m=num.map(()=>0);let s;while(s=strikeStep(L,m))for(const[c,v]of s)m[c]=v;
    if(m.every(Boolean))return L}}

/* ---------- WORTH: each shape hides a number, totals are the clues ---------- */
const worthLines=L=>lines(L.w,L.h).map((l,k)=>({cells:l,sum:L.sum[k]}));
// next shape that can be worked out: from one line, or from two lines about the same two shapes
function worthStep(L,val){const E=worthLines(L).map(l=>{const c=Array(L.k).fill(0);let s=l.sum;for(const i of l.cells){const t=L.cell[i];if(t<0)continue;if(val[t])s-=val[t];else c[t]++}return{c,s,u:c.flatMap((v,t)=>v?[t]:[])}});
  for(const e of E)if(e.u.length===1)return{t:e.u[0],v:e.s/e.c[e.u[0]],pair:false};
  for(const a of E)for(const b of E){if(a===b)continue;const u=[...new Set([...a.u,...b.u])];
    if(u.length===2){const[p,q]=u,d=a.c[p]*b.c[q]-a.c[q]*b.c[p];if(d)return{t:p,v:(a.s*b.c[q]-a.c[q]*b.s)/d,pair:true}}
    const dif=a.c.map((v,t)=>v-b.c[t]),z=dif.flatMap((v,t)=>v?[t]:[]);if(z.length===1)return{t:z[0],v:(a.s-b.s)/dif[z[0]],pair:true}}
  return null}
function worthLevel(n){const r=rng('worth'+n),t=tier(n,3,6,11,17),[w,h,k,pairs,gaps]=[[3,3,3,0,0],[3,3,3,1,0],[4,3,4,1,1],[4,4,5,1,2],[4,4,5,2,2]][t];
  for(;;){const sol=r.shuffle(range(9)).slice(0,k).map(v=>v+1),cell=range(w*h).map(()=>r.i(k));for(const i of r.shuffle(range(w*h)).slice(0,gaps))cell[i]=-1;
    if(new Set(cell.filter(v=>v>=0)).size<k)continue;
    const L={w,h,k,cell,sol,sum:lines(w,h).map(l=>l.reduce((s,i)=>s+(cell[i]<0?0:sol[cell[i]]),0))},kinds=lines(w,h).map(l=>new Set(l.map(i=>cell[i]).filter(v=>v>=0)).size);
    if(kinds.includes(0)||kinds.filter(v=>v===1).length>(t?0:1))continue;
    const val=Array(k).fill(0);let s,p=0;while(s=worthStep(L,val)){val[s.t]=s.v;if(s.pair)p++}
    if(val.every(Boolean)&&p>=pairs)return L}}
const worthOk=(L,v)=>worthLines(L).every(l=>l.cells.reduce((s,i)=>s+(L.cell[i]<0?0:v[L.cell[i]]||99),0)===l.sum);

/* ---------- QUILT: 1 to n once per row and column, every patch adds up ---------- */
const bits=m=>{const o=[];for(let v=1;m>>v;v++)if(m>>v&1)o.push(v);return o};
const clash=(a,b,n)=>a%n===b%n||(a/n|0)===(b/n|0);
// narrow the candidates of one group (a line or a patch) to values that some full filling uses
function narrow(L,cand,g,sum){const n=L.n,sup=g.map(()=>0),pick=[];
  const go=(i,s)=>{if(i===g.length){if(sum==null||s===sum)pick.forEach((v,j)=>sup[j]|=1<<v);return}
    for(const v of bits(cand[g[i]])){if(sum!=null&&s+v>sum)break;let ok=true;for(let j=0;j<i;j++)if(pick[j]===v&&clash(g[i],g[j],n)){ok=false;break}if(ok){pick[i]=v;go(i+1,s+v)}}pick.length=i};
  go(0,0);let ch=false;g.forEach((c,j)=>{if(cand[c]!==sup[j]){cand[c]=sup[j];ch=true}});return ch}
// values: 0 = empty. Returns [cell,value] of the next empty cell that can be settled, or null.
function quiltStep(L,val){const all=(1<<L.n+1)-2,cand=val.map(v=>v?1<<v:all),G=[...L.patch.map((p,i)=>[p,L.sum[i]]),...lines(L.n,L.n).map(l=>[l,null])];
  const found=()=>{const i=cand.findIndex((c,j)=>!val[j]&&c&&!(c&c-1));return i<0?null:[i,Math.log2(cand[i])]};
  for(let ch=true;ch;){ch=false;for(const[g,s]of G)if(narrow(L,cand,g,s)){ch=true;const f=found();if(f)return f}}return found()}
function quiltLevel(n){const r=rng('quilt'+n),t=tier(n,4,8,13,20),[z,single]=[[4,3],[4,1],[5,2],[5,0],[6,1]][t];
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
function quiltBad(L,val){const bad=new Set(),n=L.n;val.forEach((v,i)=>{if(v)val.forEach((u,j)=>{if(j>i&&u===v&&clash(i,j,n)){bad.add(i);bad.add(j)}})});
  const sums=L.patch.map((p,i)=>{const s=p.reduce((a,c)=>a+val[c],0),full=p.every(c=>val[c]);return s>L.sum[i]||full&&s!==L.sum[i]});return{cells:bad,sums}}
const quiltOk=(L,val)=>{const b=quiltBad(L,val);return val.every(Boolean)&&!b.cells.size&&!b.sums.includes(true)};

/* ---------- FILL: shapes for the 8 by 8 board ---------- */
const grid=s=>s.split('/').flatMap((row,y)=>[...row].flatMap((c,x)=>c==='#'?[[x,y]]:[]));
const FILL=['#','##','#/#','###','#/#/#','####','#/#/#/#','#####','#/#/#/#/#','##/##','##/##','###/###','##/##/##','###/###/###','##/#','##/.#','#/##','.#/##','###/#','###/..#','#../###','..#/###','##/#/#','##/.#/.#','#/#/##','.#/.#/##','###/.#','.#/###','#/##/#','.#/##/.#','.##/##','##/.##','#/##/.#','.#/##/#','###/#/#','###/..#/..#','#/#/###','..#/..#/###'].map(grid);
const fits=(b,c,x,y)=>c.every(([i,j])=>x+i>=0&&x+i<8&&y+j>=0&&y+j<8&&!b[(y+j)*8+x+i]);
const spots=(b,c)=>{const o=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(fits(b,c,x,y))o.push([x,y]);return o};
const LN=lines(8,8);
function stamp(b,c,x,y,v){const full=[...b];for(const[i,j]of c)full[(y+j)*8+x+i]=v;const done=LN.filter(l=>l.every(i=>full[i])),gone=new Set(done.flat());return{full,gone,lines:done.length,board:full.map((v,i)=>gone.has(i)?0:v)}}
// three shapes that can all be placed one after another in some order (so a dead end is never just bad luck)
function deal(b,rand=Math.random){let last;for(let k=0;k<60;k++){const t=range(3).map(()=>Math.floor(rand()*FILL.length));last=t;let budget=400;
    const go=(b,left)=>{if(!left.length)return true;for(let i=0;i<left.length;i++){const c=FILL[left[i]];for(const[x,y]of spots(b,c)){if(--budget<0)return false;if(go(stamp(b,c,x,y,1).board,left.filter((_,j)=>j!==i)))return true}}return false};
    if(go(b,t))return t}
  return b.every(Boolean)?last:[0,0,0]}

return{lines,strikeStep,strikeLevel,worthLines,worthStep,worthLevel,worthOk,quiltStep,quiltLevel,quiltBad,quiltOk,FILL,fits,spots,stamp,deal}})();
$mods.draw=(()=>{
const INK='#f1efe9',DIM='#a3a5b5',PANEL='#20222e',LINE='#343748',GOLD='#ffc23d';
const PAL=['#ff6a55','#ffc23d','#41cf90','#55a8ff','#cf86ff'];
const ease=t=>1-(1-t)**3;
const font=(s,w=600)=>`${w} ${s}px "Avenir Next",system-ui,sans-serif`;
function rr(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,Math.min(r,w/2,h/2))}
function text(g,s,x,y,size,col,w=600,align='center'){g.font=font(size,w);g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y+size*.04)}
// Small reference panel + big play area: stacked when tall, side by side when wide. extra = strip under the play area.
function split(W,H,extra=0){
  if(W>H*1.05){const big=Math.min(W*.6,H-extra-28),sm=Math.min(big*.62,W-big-40),x=(W-big-sm-36)/2,y=(H-big-extra-24)/2+24;
    return{ref:{x,y,s:sm},main:{x:x+sm+36,y,s:big}}}
  const big=Math.min(W-8,(H-extra-52)/1.5),sm=Math.min(big*.5,H-extra-52-big),y=(H-big-sm-extra-52)/2+24;
  return{ref:{x:(W-sm)/2,y,s:sm},main:{x:(W-big)/2,y:y+sm+28,s:big}}}
function token(g,shape,x,y,r){g.beginPath();
  if(shape===0)g.arc(x,y,r,0,7);
  else if(shape===1)g.roundRect(x-r*.88,y-r*.88,r*1.76,r*1.76,r*.14);
  else if(shape===2){g.moveTo(x,y-r*1.02);g.lineTo(x+r*1.08,y+r*.84);g.lineTo(x-r*1.08,y+r*.84);g.closePath()}
  else if(shape===3){const a=r*.36,b=r*1.02;for(const[i,j]of[[-a,-b],[a,-b],[a,-a],[b,-a],[b,a],[a,a],[a,b],[-a,b],[-a,a],[-b,a],[-b,-a],[-a,-a]])g.lineTo(x+i,y+j);g.closePath()}
  else{for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.5:r*1.14;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath()}
  g.fill()}
const TET={I:'#5fd3ea',O:'#ffc23d',T:'#cf86ff',S:'#41cf90',Z:'#ff6a55',J:'#6c9bff',L:'#ff9a4d'};
const INKS=[...PAL,'#f1efe9'];
function piece(g,cells,x,y,s,col){g.fillStyle=col;const has=(a,b)=>cells.some(c=>c[0]===a&&c[1]===b),p=Math.max(1,s*.035);
  for(const[a,b]of cells){rr(g,x+a*s+p,y+b*s+p,s-2*p,s-2*p,s*.16);g.fill();
    if(has(a+1,b))g.fillRect(x+a*s+s/2,y+b*s+p,s,s-2*p);if(has(a,b+1))g.fillRect(x+a*s+p,y+b*s+s/2,s-2*p,s);
    if(has(a+1,b)&&has(a,b+1)&&has(a+1,b+1))g.fillRect(x+a*s+s/2,y+b*s+s/2,s,s)}}
// solid color partway to the dark background: no seams where shapes overlap, unlike transparency
const fade=(col,k,bg='#1a1c26')=>'#'+[1,3,5].map(i=>Math.round(parseInt(bg.slice(i,i+2),16)*(1-k)+parseInt(col.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
// Board plus a number pad: stacked when tall, side by side when wide.
function desk(W,H,w,h,ph){if(W>H*1.05){const pw=Math.min(290,W*.32),s=Math.min((W-pw-56)/w,(H-16)/h,92),X=(W-w*s-pw-44)/2;return{s,X,Y:(H-h*s)/2,pad:{x:X+w*s+44,y:(H-ph)/2,w:pw,h:ph}}}
  const s=Math.min((W-12)/w,(H-ph-32)/h,92),Y=(H-h*s-ph-24)/2,pw=Math.min(W-8,420);return{s,X:(W-w*s)/2,Y,pad:{x:(W-pw)/2,y:Y+h*s+24,w:pw,h:ph}}}
function keys(names,b,cols){const rows=Math.ceil(names.length/cols),w=b.w/cols,h=b.h/rows;return names.map((k,i)=>({k,x:b.x+(i%cols)*w+3,y:b.y+(i/cols|0)*h+3,w:w-6,h:h-6}))}
function drawKeys(g,ks,on,off){for(const q of ks){rr(g,q.x,q.y,q.w,q.h,11);g.fillStyle=on(q.k)?GOLD:PANEL;g.fill();g.globalAlpha=off&&off(q.k)?.3:1;text(g,q.k,q.x+q.w/2,q.y+q.h/2,String(q.k).length>1?15:21,on(q.k)?'#221a05':INK,600);g.globalAlpha=1}}
const hitKey=(ks,x,y)=>ks?.find(q=>x>=q.x-3&&x<q.x+q.w+3&&y>=q.y-3&&y<q.y+q.h+3)?.k;

return{INK,PAL,ease,font,rr,text,split,token,TET,INKS,piece,fade,desk,keys,drawKeys,hitKey,DIM,PANEL,LINE,GOLD}})();
$mods.gobo=(()=>{
const{WALL,SHAPES,goboLevel,goboSolved,hitLamp}=$mods.levels;
const{split,text,rr,ease,DIM,GOLD,PANEL}=$mods.draw;
const RGB={1:'rgb(255,64,52)',2:'rgb(44,214,96)',4:'rgb(56,96,255)'};
const off=document.createElement('canvas'),glow=document.createElement('canvas');glow.width=glow.height=20;
function path(g,shape){g.beginPath();const T=1/3,P=a=>{a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()};
  ({circle(){g.arc(0,0,1,0,7)},ring(){g.arc(0,0,1,0,2*Math.PI);g.moveTo(.5,0);g.arc(0,0,.5,0,2*Math.PI,true)},
    cross(){P([[-T,-1],[T,-1],[T,-T],[1,-T],[1,T],[T,T],[T,1],[-T,1],[-T,T],[-1,T],[-1,-T],[-T,-T]])},
    star(){const h=Math.PI/2;g.moveTo(1,0);g.arc(1,1,1,-h,-2*h,true);g.arc(-1,1,1,0,-h,true);g.arc(-1,-1,1,h,0,true);g.arc(1,-1,1,2*h,h,true);g.closePath()},
    bar(){g.rect(-1,-T,2,2*T)},half(){g.arc(0,0,1,Math.PI,0);g.closePath()},tri(){P([[-1,-1],[1,1],[-1,1]])},
    quarter(){g.moveTo(-1,1);g.arc(-1,1,2,-Math.PI/2,0);g.closePath()},ell(){P([[-1,-1],[-T,-1],[-T,T],[1,T],[1,1],[-1,1]])}})[shape]()}
function place(g,l,u){const s=l.s*u/2,v=l.v||l;g.translate(v.x*u+s,v.y*u+s);g.rotate((l.a??l.rot)*Math.PI/2);g.scale(s,s);path(g,l.shape)}
function wall(g,lamps,x,y,size,dpr=1){const u=size/WALL,n=Math.ceil(size*dpr);
  g.save();rr(g,x,y,size,size,6);g.fillStyle='#0b0c12';g.fill();g.clip();
  off.width=off.height=n;const o=off.getContext('2d'),k=n/size;
  for(const c of[1,2,4]){if(!lamps.some(l=>l.c===c))continue;o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,n,n);
    for(const l of[...lamps.filter(l=>l.c===c),...lamps.filter(l=>!l.c)]){o.save();o.scale(k,k);o.globalCompositeOperation=l.c?'source-over':'destination-out';o.fillStyle=RGB[c];place(o,l,u);o.fill();o.restore()}
    const b=glow.getContext('2d');b.clearRect(0,0,20,20);b.drawImage(off,0,0,20,20);
    g.globalCompositeOperation='lighter';g.drawImage(off,x,y,size,size);g.globalAlpha=.16;g.drawImage(glow,x,y,size,size);g.globalAlpha=1}
  g.globalCompositeOperation='source-over';
  for(let j=1;j<WALL;j++)for(let i=1;i<WALL;i++){g.fillStyle='rgba(150,155,180,.42)';g.fillRect(x+i*u-.75,y+j*u-.75,1.5,1.5)}
  g.restore()}
function outline(g,l,x,y,u,sel){g.save();g.translate(x,y);const s=l.s*u/2;place(g,l,u);g.lineWidth=(sel?2.5:1.25)/s;g.strokeStyle=sel?'#fff':'rgba(255,255,255,.5)';if(!l.c)g.setLineDash([6/s,5/s]);g.stroke();g.restore()}

class Gobo{
  static title='Gobo';static about='Move and turn colored lights until your wall matches the picture.';
  constructor(n){this.L=goboLevel(n);this.reset()}
  reset(){this.lamps=this.L.start.map(l=>({...l,v:{x:l.x,y:l.y},a:l.rot}));this.sel=0;this.hist=[]}
  get message(){return this.lamps.some(l=>!l.c)&&this.sel>=0&&!this.lamps[this.sel].c?'Dashed shape blocks light. Drag to move, tap to turn':'Drag to move, tap to turn'}
  get solved(){return!this.drag&&goboSolved(this.lamps,this.L.target)}
  get canUndo(){return this.hist.length>0}
  snap(){return this.lamps.map(l=>({x:l.x,y:l.y,rot:l.rot}))}
  undo(){this.hist.pop().forEach((s,i)=>Object.assign(this.lamps[i],s))}
  hint(){const i=this.lamps.findIndex((l,i)=>{const s=this.L.sol[i];return l.x!==s.x||l.y!==s.y||l.rot!==s.rot});if(i<0)return;
    this.hist.push(this.snap());const{x,y,rot}=this.L.sol[i];Object.assign(this.lamps[i],{x,y,rot});this.sel=i}
  turn(i){const l=this.lamps[i];if(SHAPES[l.shape].turns===1)return;this.hist.push(this.snap());l.rot=(l.rot+1)%SHAPES[l.shape].turns;}
  layout(W,H){const strip=64,p=split(W,H,strip+10),n=this.lamps.length,cw=Math.min(64,p.main.s/n-6);
    p.chips=this.lamps.map((_,i)=>({x:p.main.x+p.main.s/2+(i-n/2)*(cw+6)+3,y:p.main.y+p.main.s+10,w:cw,h:strip-8}));return p}
  draw(g,W,H,dt,dpr,won){const p=this.p=this.layout(W,H),u=p.main.s/WALL;let busy=false;
    this.lamps.forEach((l,i)=>{const k=Math.min(1,dt*18);if(!(this.drag&&this.drag.i===i&&this.drag.moved)){for(const a of['x','y']){const d=l[a]-l.v[a];if(Math.abs(d)>.004){l.v[a]+=d*k;busy=true}else l.v[a]=l[a]}}
      const t=SHAPES[l.shape].turns;let d=((l.rot-l.a)%t+t)%t;if(d>t/2&&t>2)d-=t;if(Math.abs(d)>.004){l.a+=d*k;busy=true}else l.a=l.rot});
    text(g,'Make this',p.ref.x+p.ref.s/2,p.ref.y-12,14,DIM);wall(g,this.L.sol,p.ref.x,p.ref.y,p.ref.s,dpr);
    text(g,'Your wall',p.main.x+p.main.s/2,p.main.y-12,14,DIM);wall(g,this.lamps,p.main.x,p.main.y,p.main.s,dpr);
    if(!won){g.save();g.beginPath();g.rect(p.main.x-2,p.main.y-2,p.main.s+4,p.main.s+4);g.clip();
      this.lamps.forEach((l,i)=>{if(i===this.sel||!l.c)outline(g,l,p.main.x,p.main.y,u,i===this.sel)});g.restore()}
    else{rr(g,p.main.x-3,p.main.y-3,p.main.s+6,p.main.s+6,9);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}
    p.chips.forEach((c,i)=>{const l=this.lamps[i];rr(g,c.x,c.y,c.w,c.h,12);g.fillStyle=PANEL;g.fill();if(i===this.sel&&!won){g.lineWidth=2;g.strokeStyle='#fff';g.stroke()}
      g.save();g.translate(c.x+c.w/2,c.y+c.h/2);g.rotate(l.a*Math.PI/2);const s=Math.min(c.w,c.h)*.3;g.scale(s,s);path(g,l.shape);
      if(l.c){g.fillStyle=RGB[l.c];g.fill()}else{g.lineWidth=2/s;g.setLineDash([4/s,3/s]);g.strokeStyle='#fff';g.stroke()}g.restore()});
    return busy}
  down(x,y){const p=this.p,c=p.chips.findIndex(c=>x>=c.x-3&&x<=c.x+c.w+3&&y>=c.y-4&&y<=c.y+c.h+4);
    if(c>=0){if(this.sel===c)this.turn(c);this.sel=c;return}
    const u=p.main.s/WALL,wx=(x-p.main.x)/u,wy=(y-p.main.y)/u;if(wx<-.3||wy<-.3||wx>WALL+.3||wy>WALL+.3)return;
    const near=l=>[[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]].some(([a,b])=>hitLamp(l,wx+a,wy+b));
    let i=this.sel>=0&&near(this.lamps[this.sel])?this.sel:-1;if(i<0)for(let j=this.lamps.length-1;j>=0;j--)if(near(this.lamps[j])){i=j;break}
    if(i<0)return;this.sel=i;const l=this.lamps[i];this.drag={i,x,y,wx,wy,ox:l.x,oy:l.y,from:this.snap(),moved:false}}
  move(x,y){const d=this.drag;if(!d)return;if(!d.moved&&Math.hypot(x-d.x,y-d.y)<8)return;d.moved=true;const u=this.p.main.s/WALL,l=this.lamps[d.i],cl=v=>Math.max(0,Math.min(WALL-l.s,v));
    l.v.x=cl(d.ox+(x-d.x)/u);l.v.y=cl(d.oy+(y-d.y)/u);l.x=Math.round(l.v.x);l.y=Math.round(l.v.y)}
  up(){const d=this.drag;this.drag=null;if(!d)return;const l=this.lamps[d.i];if(!d.moved)this.turn(d.i);else if(l.x!==d.ox||l.y!==d.oy)this.hist.push(d.from)}
  cancel(){const d=this.drag;this.drag=null;if(d){this.lamps[d.i].x=d.ox;this.lamps[d.i].y=d.oy}}
  static icon(g,s){wall(g,[{shape:'circle',s:5,c:1,x:0,y:0,rot:0},{shape:'tri',s:5,c:2,x:3,y:2,rot:0},{shape:'ring',s:5,c:4,x:1,y:3,rot:0}],0,0,s,2)}
}

return{wall,Gobo}})();
$mods.thread=(()=>{
const{threadLevel,threadOk,linked,adj}=$mods.levels;
const{token,rr,PAL,GOLD,PANEL}=$mods.draw;
class Thread{
  static title='Thread';static about='Draw one line through every tile. Each step must share a shape or a color.';
  constructor(n){this.L=threadLevel(n);this.reset()}
  reset(){this.p=[];this.bad=null;this.hist=[]}
  get message(){return this.p.length?`${this.p.length} of ${this.L.tiles.length} tiles`:'Start anywhere. Each step shares a shape or a color'}
  get canUndo(){return this.hist.length>0}
  get solved(){return!this.on&&threadOk(this.L,this.p)}
  undo(){this.p=this.hist.pop()}
  hint(){const S=this.L.sol;let k=0;while(k<this.p.length&&this.p[k]===S[k])k++;this.hist.push([...this.p]);this.p=S.slice(0,Math.min(S.length,k+2))}
  draw(g,W,H,dt,dpr,won){const{w,h,tiles}=this.L,s=this.s=Math.min((W-8)/w,(H-20)/h,130),x0=this.x=(W-w*s)/2,y0=this.y=(H-h*s)/2,at=i=>[x0+(i%w+.5)*s,y0+((i/w|0)+.5)*s];
    const on=new Set(this.p);
    tiles.forEach((t,i)=>{const[x,y]=at(i);rr(g,x-s*.46,y-s*.46,s*.92,s*.92,s*.16);g.fillStyle=on.has(i)?'#3b3f55':PANEL;g.fill()});
    if(this.p.length){g.lineJoin=g.lineCap='round';g.lineWidth=s*.13;g.strokeStyle=won?GOLD:'#f1efe9';g.beginPath();this.p.forEach((i,k)=>g[k?'lineTo':'moveTo'](...at(i)));g.stroke()}
    tiles.forEach((t,i)=>{const[x,y]=at(i);let dx=0;if(this.bad&&this.bad.i===i)dx=Math.sin(this.bad.t*40)*s*.05*(1-this.bad.t*3);g.fillStyle=PAL[t.c];token(g,t.s,x+dx,y,s*.25)});
    if(this.p.length&&!won){const[x,y]=at(this.p[this.p.length-1]);rr(g,x-s*.46,y-s*.46,s*.92,s*.92,s*.16);g.lineWidth=3;g.strokeStyle='#fff';g.stroke()}
    if(this.bad){this.bad.t+=dt;if(this.bad.t>.33)this.bad=null;return true}return false}
  tile(x,y,tight){const u=(x-this.x)/this.s,v=(y-this.y)/this.s,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=this.L.w||j>=this.L.h)return-1;
    if(tight&&Math.hypot(u-i-.5,v-j-.5)>.42)return-1;return j*this.L.w+i}
  step(i){const p=this.p,e=p[p.length-1];if(i===e)return true;if(p.length>1&&i===p[p.length-2]){p.pop();return true}
    if(p.includes(i)||!adj(this.L,e,i))return false;if(!linked(this.L.tiles[e],this.L.tiles[i])){if(!this.bad)this.bad={i,t:0};return false}p.push(i);return true}
  down(x,y){const i=this.tile(x,y);if(i<0)return;this.before=[...this.p];this.on=true;this.last=[x,y];const k=this.p.indexOf(i);
    if(k>=0)this.p=this.p.slice(0,k+1);else if(!this.p.length||!adj(this.L,this.p[this.p.length-1],i))this.p=[i];else this.step(i)}
  move(x,y){if(!this.on)return;const[a,b]=this.last,n=Math.ceil(Math.hypot(x-a,y-b)/(this.s*.2))||1;
    for(let k=1;k<=n;k++){const i=this.tile(a+(x-a)*k/n,b+(y-b)*k/n,true);if(i>=0&&this.p.length)this.step(i)}this.last=[x,y]}
  up(){if(!this.on)return;this.on=false;if(this.before.join()!==this.p.join())this.hist.push(this.before)}
  cancel(){if(this.on){this.on=false;this.p=this.before}}
  static icon(g,s){const t=[[0,0],[2,0],[2,3],[0,1],[3,1],[3,3]],pos=[[.27,.2],[.73,.2],[.73,.5],[.27,.5],[.27,.8],[.73,.8]],o=[0,1,2,5,4,3];g.lineWidth=s*.05;g.strokeStyle='#f1efe9';g.lineJoin='round';g.beginPath();o.forEach((i,k)=>g[k?'lineTo':'moveTo'](pos[i][0]*s,pos[i][1]*s));g.stroke();t.forEach(([a,c],i)=>{g.fillStyle=PAL[c];token(g,a,pos[i][0]*s,pos[i][1]*s,s*.11)})}
}

return{Thread}})();
$mods.carve=(()=>{
const{carveLevel,carveOk,boxSum,cells}=$mods.levels;
const{rr,text,PAL,PANEL,INK,GOLD}=$mods.draw;
const hit=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h,eq=(a,b)=>a.x===b.x&&a.y===b.y&&a.w===b.w&&a.h===b.h;
class Carve{
  static title='Carve';static about='Cut the whole grid into boxes that each add up to the same number.';
  constructor(n){this.L=carveLevel(n);this.reset()}
  reset(){this.b=[];this.hist=[];this.miss=null}
  get message(){const g=this.L.goal;if(this.box){const s=boxSum(this.L,this.box);return s===g?`${s}, that's a box`:`${s}, needs ${g}`}return this.b.length?`Every box adds up to ${g}. Tap a box to remove it`:`Drag to box numbers that add up to ${g}`}
  get canUndo(){return this.hist.length>0}
  get solved(){return!this.d&&carveOk(this.L,this.b)}
  undo(){this.b=this.hist.pop()}
  // a box keeps the lowest color that no touching box uses
  put(b){const keep=this.b.filter(o=>!hit(o,b)),near=keep.filter(o=>hit(o,{x:b.x-1,y:b.y-1,w:b.w+2,h:b.h+2})).map(o=>o.c);let c=0;while(near.includes(c)&&c<4)c++;this.hist.push(this.b);this.b=[...keep,{...b,c}]}
  hint(){const s=this.L.sol.find(s=>!this.b.some(b=>eq(b,s)));if(s)this.put(s)}
  draw(g,W,H,dt,dpr,won){const{w,h,num,goal}=this.L,s=this.s=Math.min((W-8)/w,(H-20)/h,110),X=this.x=(W-w*s)/2,Y=this.y=(H-h*s)/2;
    for(let i=0;i<w*h;i++){rr(g,X+(i%w)*s+1.5,Y+(i/w|0)*s+1.5,s-3,s-3,s*.12);g.fillStyle=PANEL;g.fill()}
    const inb=new Set();for(const b of this.b){rr(g,X+b.x*s+2.5,Y+b.y*s+2.5,b.w*s-5,b.h*s-5,s*.16);g.fillStyle=PAL[b.c];g.fill();cells(b,w).forEach(c=>inb.add(c))}
    num.forEach((n,i)=>text(g,n,X+(i%w+.5)*s,Y+((i/w|0)+.5)*s,s*.42,inb.has(i)?'#191a22':INK,700));
    const m=this.box||(this.miss&&this.miss.b);if(m){const sum=boxSum(this.L,m);g.save();if(!this.box)g.globalAlpha=Math.max(0,1-this.miss.t*3);rr(g,X+m.x*s+2,Y+m.y*s+2,m.w*s-4,m.h*s-4,s*.16);g.fillStyle=sum===goal?'rgba(255,194,61,.28)':'rgba(255,255,255,.12)';g.fill();g.lineWidth=4;g.strokeStyle=sum===goal?GOLD:sum>goal?PAL[0]:'#fff';g.stroke();g.restore()}
    if(won){rr(g,X-4,Y-4,w*s+8,h*s+8,s*.18);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}
    if(this.miss&&!this.box){this.miss.t+=dt;if(this.miss.t>.33)this.miss=null;return true}return false}
  cell(x,y){const{w,h}=this.L;return[Math.max(0,Math.min(w-1,Math.floor((x-this.x)/this.s))),Math.max(0,Math.min(h-1,Math.floor((y-this.y)/this.s)))]}
  down(x,y){if(x<this.x||y<this.y||x>this.x+this.L.w*this.s||y>this.y+this.L.h*this.s)return;this.d=this.cell(x,y);this.move(x,y)}
  move(x,y){if(!this.d)return;const[a,b]=this.d,[c,d]=this.cell(x,y);this.box={x:Math.min(a,c),y:Math.min(b,d),w:Math.abs(a-c)+1,h:Math.abs(b-d)+1}}
  up(){const b=this.box;this.d=this.box=null;if(!b)return;if(b.w*b.h===1){const o=this.b.filter(o=>!hit(o,b));if(o.length<this.b.length){this.hist.push(this.b);this.b=o}return}
    if(boxSum(this.L,b)===this.L.goal)this.put(b);else this.miss={b,t:0}}
  cancel(){this.d=this.box=null}
  static icon(g,s){const k=s/3.2,o=(s-3*k)/2;for(const[x,y,w,h,c]of[[0,0,3,1,3],[0,1,2,2,1],[2,1,1,2,0]]){rr(g,o+x*k+1,o+y*k+1,w*k-2,h*k-2,k*.18);g.fillStyle=c<0?PANEL:PAL[c];g.fill()}[5,1,4,3,2,8,1,4,2].forEach((n,i)=>text(g,n,o+(i%3+.5)*k,o+((i/3|0)+.5)*k,k*.45,'#191a22',700))}
}

return{Carve}})();
$mods.drop=(()=>{
const{dropLevel,drop,landing,empty,ROT,wide,tall}=$mods.levels2;
const{rr,text,piece,fade,TET,PANEL,DIM,GOLD}=$mods.draw;
const COL=[0,...Object.values(TET),'#5b5f78'],KEYS=Object.keys(TET);
class Drop{
  static title='Drop';static about='Drop the falling pieces so that every last block clears.';
  constructor(n){this.L=dropLevel(n);this.reset()}
  reset(){this.b=this.L.board;this.i=0;this.hist=[];this.mv=[];this.an=null;this.live=null;this.bad=0;this.spawn()}
  spawn(){const s=this.L.sol[this.i];if(!s){this.t=null;return}this.t=s.t;this.rot=this.L.start[this.i];this.x=Math.floor((this.L.w-wide(this.c))/2)}
  get c(){return ROT[this.t][this.rot]}
  get message(){return this.an?'':this.t?'Drag to aim, tap to turn, swipe down to drop':'Out of pieces. Undo and try another way'}
  get canUndo(){return this.hist.length>0}
  get solved(){return!this.an&&empty(this.b)}
  undo(){const h=this.hist.pop();this.mv.pop();this.an=null;this.b=h.b;this.i=h.i;this.spawn();this.rot=h.rot;this.x=h.x}
  fall(){if(!this.t||this.an)return;const d=drop(this.b,this.c,this.x,KEYS.indexOf(this.t)+1);if(!d){this.bad=.3;return}
    this.hist.push({b:this.b,i:this.i,rot:this.rot,x:this.x});this.mv.push(this.rot+','+this.x);
    this.an={t:0,c:this.c,col:TET[this.t],x:this.x,from:this.b,...d,time:.09+d.y*.022};this.b=d.board;this.i++;this.spawn()}
  turn(){if(!this.t||this.an)return;const a=wide(this.c);this.rot=(this.rot+1)%ROT[this.t].length;this.x=this.clamp(this.x+Math.round((a-wide(this.c))/2))}
  clamp(x){return Math.max(0,Math.min(this.L.w-wide(this.c),x))}
  hint(){const S=this.L.sol;while(this.mv.some((m,i)=>m!==S[i].rot+','+S[i].x))this.undo();if(this.an)this.an=null;const s=S[this.i];if(!s)return;this.rot=s.rot;this.x=s.x;this.fall()}
  key(k){if(k==='ArrowLeft'||k==='ArrowRight'){if(this.t)this.x=this.clamp(this.x+(k==='ArrowLeft'?-1:1))}else if(k==='ArrowUp')this.turn();else if(k==='ArrowDown'||k===' ')this.fall();else return false;return true}
  draw(g,W,H,dt,dpr,won){const{w,h,sol}=this.L,strip=Math.min(86,H*.16),s=this.s=Math.min((W-8)/w,(H-strip-34)/h,64),X=this.X=(W-w*s)/2,Y=this.Y=(H-h*s-strip-24)/2,a=this.an;let busy=false;
    rr(g,X-3,Y-3,w*s+6,h*s+6,10);g.fillStyle='#0d0e14';g.fill();g.fillStyle='#1b1d28';for(let x=0;x<w;x+=2)g.fillRect(X+x*s,Y,s,h*s);
    let b=this.b,flash=0;if(a){a.t+=dt;busy=true;b=a.t<a.time?a.from:a.full;flash=a.t<a.time?0:Math.min(1,(a.t-a.time)/.22);if(a.t>=a.time+(a.rows.length?.26:.02)){this.an=null;b=this.b;flash=0}}
    b.forEach((r,y)=>r.forEach((v,x)=>{if(!v)return;const gone=flash&&a.rows.includes(y);if(gone){g.globalAlpha=1-flash;piece(g,[[0,0]],X+x*s,Y+y*s,s,'#fff');g.globalAlpha=1}else piece(g,[[0,0]],X+x*s,Y+y*s,s,COL[v])}));
    if(a&&this.an&&a.t<a.time)piece(g,a.c,X+a.x*s,Y+a.y*s*(a.t/a.time)**2,s,a.col);
    if(this.t&&!this.an&&!won){const y=landing(this.b,this.c,this.x),dx=this.bad>0?Math.sin(this.bad*50)*4:0;
      if(y>0){piece(g,this.c,X+this.x*s,Y+y*s,s,fade(TET[this.t],.35))}piece(g,this.c,X+this.x*s+dx,Y+Math.min(this.live?.dy||0,s*.8),s,TET[this.t])}
    if(this.bad>0){this.bad-=dt;busy=true}
    // queue: fixed slots, used ones go dim
    const qy=Y+h*s+34,n=sol.length,cw=Math.min(70,(W-8)/n);text(g,'Pieces, in order',W/2,qy-13,14,DIM);
    sol.forEach((p,i)=>{const c=ROT[p.t][this.L.start[i]],x=W/2+(i-n/2)*cw,q=Math.min((cw-14)/4,(strip-24)/4);rr(g,x+2,qy,cw-4,strip-12,10);g.fillStyle=PANEL;g.fill();if(i===this.i&&!this.an){g.lineWidth=2;g.strokeStyle='#fff';g.stroke()}
      piece(g,c,x+cw/2-wide(c)*q/2,qy+(strip-12)/2-tall(c)*q/2,q,i<this.i?fade(TET[p.t],.2,PANEL):TET[p.t])});
    if(won){rr(g,X-3,Y-3,w*s+6,h*s+6,10);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}
    return busy}
  down(x,y){if(this.t)this.d={x,y,ox:this.x,axis:null}}
  move(x,y){const d=this.d;if(!d||!this.t)return;const dx=x-d.x,dy=y-d.y;if(!d.axis&&Math.hypot(dx,dy)>10)d.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
    if(d.axis==='x')this.x=this.clamp(d.ox+Math.round(dx/this.s));this.live=d.axis==='y'?{dy:Math.max(0,dy)}:null}
  up(){const d=this.d,l=this.live;this.d=this.live=null;if(!d)return;if(!d.axis)this.turn();else if(l&&l.dy>24)this.fall()}
  cancel(){this.d=this.live=null}
  static icon(g,s){const u=s/5.4,o=u*.2;piece(g,ROT.T[0],o+u,o+u*.2,u,TET.T);piece(g,ROT.L[0],o+u*2,o+u*3,u,TET.L);piece(g,ROT.J[0],o,o+u*2,u,TET.J)}
}

return{Drop}})();
$mods.pack=(()=>{
const{packLevel,packCells,packOk,ROT,wide,tall}=$mods.levels2;
const{rr,piece,fade,TET,PANEL,GOLD}=$mods.draw;
class Pack{
  static title='Pack';static about='Turn and fit every piece until the space is full.';
  constructor(n){this.L=packLevel(n);this.reset()}
  reset(){this.p=this.L.sol.map((s,i)=>({t:s.t,rot:this.L.start[i],x:null,y:null}));this.hist=[];this.d=null}
  get message(){const n=this.p.filter(p=>p.x!=null).length;return n?`${n} of ${this.p.length} pieces placed. Tap one to take it back`:'Tap a piece to turn it, drag it into the space'}
  get canUndo(){return this.hist.length>0}
  get solved(){return!this.d&&packOk(this.L,this.p)}
  undo(){this.p=this.hist.pop()}
  copy(){return this.p.map(p=>({...p}))}
  free(i,q){const c=packCells(this.L,q);if(c.includes(-1))return false;const u=new Set(this.p.flatMap((p,j)=>j!==i&&p.x!=null?packCells(this.L,p):[]));return!c.some(v=>u.has(v))}
  hint(){const eq=(p,s)=>p.t===s.t&&p.rot===s.rot&&p.x===s.x&&p.y===s.y,S=this.L.sol,s=S.find(s=>!this.p.some(p=>eq(p,s)));if(!s)return;this.hist.push(this.copy());
    const mine=packCells(this.L,s);for(const p of this.p)if(p.x!=null&&packCells(this.L,p).some(c=>mine.includes(c)))p.x=p.y=null;
    const same=this.p.filter(p=>p.t===s.t&&!S.some(q=>eq(p,q)));Object.assign(same.find(p=>p.x==null)||same[0],s)}
  layout(W,H){const n=this.p.length,{w,h}=this.L,wideView=W>H*1.05;let slot,s,X,Y,tx,ty,cols;
    if(wideView){cols=2;slot=Math.min(120,(H-8)/Math.ceil(n/2),W*.16);s=Math.min((W-slot*2-60)/w,(H-16)/h,96);X=(W-w*s-slot*2-40)/2;Y=(H-h*s)/2;tx=X+w*s+40;ty=(H-slot*Math.ceil(n/2))/2}
    else{cols=Math.min(n,5);if(n===6)cols=3;const rows=Math.ceil(n/cols);slot=Math.min((W-4)/cols,H*.34/rows,104);s=Math.min((W-8)/w,(H-rows*slot-40)/h,86);const top=(H-h*s-rows*slot-28)/2;X=(W-w*s)/2;Y=top;tx=(W-cols*slot)/2;ty=top+h*s+28}
    return{s,X,Y,slot,q:slot/4.7,at:i=>[tx+(i%cols+.5)*slot,ty+((i/cols|0)+.5)*slot]}}
  draw(g,W,H,dt,dpr,won){const o=this.o=this.layout(W,H),{w,open}=this.L,{s,X,Y}=o,d=this.d;
    open.forEach((v,i)=>{if(!v)return;rr(g,X+(i%w)*s+1,Y+(i/w|0)*s+1,s-2,s-2,s*.1);g.fillStyle='#2a2d3c';g.fill()});
    this.p.forEach((p,i)=>{const c=ROT[p.t][p.rot],[cx,cy]=o.at(i);rr(g,cx-o.slot/2+3,cy-o.slot/2+3,o.slot-6,o.slot-6,12);g.fillStyle=PANEL;g.fill();
      if(d&&d.i===i&&d.moved)return;if(p.x==null)piece(g,c,cx-wide(c)*o.q/2,cy-tall(c)*o.q/2,o.q,TET[p.t]);else piece(g,c,X+p.x*s,Y+p.y*s,s,TET[p.t])});
    if(d&&d.moved){const p=this.p[d.i],c=ROT[p.t][p.rot],q=this.snap();if(q){piece(g,c,X+q.x*s,Y+q.y*s,s,fade(TET[p.t],.4))}piece(g,c,d.px,d.py,s,TET[p.t])}
    if(won){g.strokeStyle=GOLD;g.lineWidth=3;g.lineCap='round';g.beginPath();const is=(x,y)=>x>=0&&y>=0&&x<w&&y<this.L.h&&open[y*w+x];
      open.forEach((v,i)=>{if(!v)return;const x=i%w,y=i/w|0,a=X+x*s,b=Y+y*s;for(const[nx,ny,p]of[[x,y-1,[a,b,a+s,b]],[x,y+1,[a,b+s,a+s,b+s]],[x-1,y,[a,b,a,b+s]],[x+1,y,[a+s,b,a+s,b+s]]])if(!is(nx,ny)){g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3])}});g.stroke()}
    return false}
  snap(){const d=this.d,{s,X,Y}=this.o,q={...this.p[d.i],x:Math.round((d.px-X)/s),y:Math.round((d.py-Y)/s)};return this.free(d.i,q)?q:null}
  down(x,y,touch){const o=this.o,{w}=this.L,cx=Math.floor((x-o.X)/o.s),cy=Math.floor((y-o.Y)/o.s);
    let i=this.p.findIndex(p=>p.x!=null&&ROT[p.t][p.rot].some(([a,b])=>p.x+a===cx&&p.y+b===cy)),tray=false;
    if(i<0){i=this.p.findIndex((p,k)=>p.x==null&&Math.max(Math.abs(x-o.at(k)[0]),Math.abs(y-o.at(k)[1]))<o.slot/2);tray=true}if(i<0)return;
    const p=this.p[i],c=ROT[p.t][p.rot];this.d={i,x,y,tray,gx:tray?wide(c)*o.s/2:x-o.X-p.x*o.s,gy:tray?tall(c)*o.s/2+(touch?o.s*.9:0):y-o.Y-p.y*o.s,moved:false}}
  move(x,y){const d=this.d;if(!d)return;if(!d.moved&&Math.hypot(x-d.x,y-d.y)<8)return;d.moved=true;d.px=x-d.gx;d.py=y-d.gy}
  up(){const d=this.d;if(!d)return;const p=this.p[d.i],was=this.copy();if(!d.moved){if(d.tray)p.rot=(p.rot+1)%ROT[p.t].length;else p.x=p.y=null}else{const q=this.snap();p.x=q?q.x:null;p.y=q?q.y:null}
    this.d=null;if(JSON.stringify(was)!==JSON.stringify(this.p))this.hist.push(was)}
  cancel(){this.d=null}
  static icon(g,s){const u=s/4.6,o=u*.3;piece(g,ROT.I[1],o,o,u,TET.I);piece(g,ROT.O[0],o+u,o,u,TET.O);piece(g,ROT.O[0],o+u,o+u*2,u,TET.T);piece(g,ROT.I[1],o+u*3,o,u,TET.Z)}
}

return{Pack}})();
$mods.dials=(()=>{
const{dialsLevel,ring,twist}=$mods.levels2;
const{split,text,token,PAL,DIM,GOLD,PANEL,LINE}=$mods.draw;
const A=Math.PI/2;
class Dials{
  static title='Dials';static about='Turn overlapping wheels to put every shape back in its place.';
  constructor(n){this.L=dialsLevel(n);this.reset()}
  reset(){this.s=this.L.start;this.path=this.L.path;this.hist=[];this.off=null;this.d=null}
  get message(){const n=this.hist.length;return n?`${n} turn${n===1?'':'s'} so far. It can be done in ${this.L.k}`:'Tap a wheel to turn it, or drag it around'}
  get canUndo(){return this.hist.length>0}
  get solved(){return!this.d&&!this.off&&String(this.s)===String(this.L.target)}
  undo(){const h=this.hist.pop();this.s=h.s;this.path=h.path;this.off=null}
  turn(d,q,a=0){q=((q%4)+4)%4;if(!q){this.off={d,a};return}this.hist.push({s:this.s,path:this.path});this.s=twist(this.L,this.s,d,q);
    const[h,...rest]=this.path;if(h&&h.d===d){const m=((h.q-q)%4+4)%4;this.path=m?[{d,q:m},...rest]:rest}else this.path=[{d,q:-q},...this.path]} // path = the turns that still solve it
  hint(){const h=this.path[0];if(!h)return;const q=((h.q%4)+4)%4,n=q===3?-1:q;this.turn(h.d,q);this.off={d:h.d,a:-n*A}}
  mid(d){const m=this.L.w-1;return[this.X+(d%m+.5)*this.u,this.Y+((d/m|0)+.5)*this.u]}
  draw(g,W,H,dt,dpr,won){const{w,h,target}=this.L,p=split(W,H,0),big=Math.max(w,h),u=this.u=p.main.s/(big+.1),X=this.X=p.main.x+p.main.s/2-(w-1)*u/2,Y=this.Y=p.main.y+p.main.s/2-(h-1)*u/2;let busy=false;
    const ru=p.ref.s/big,rx=p.ref.x+p.ref.s/2-(w-1)*ru/2,ry=p.ref.y+p.ref.s/2-(h-1)*ru/2;text(g,'Make this',p.ref.x+p.ref.s/2,ry-ru*.3-14,14,DIM);
    target.forEach((c,i)=>{g.fillStyle=PAL[c];token(g,c,rx+(i%w)*ru,ry+(i/w|0)*ru,ru*.26)});
    const o=this.off;if(o){const k=Math.min(1,dt*13);o.a-=o.a*k;busy=true;if(Math.abs(o.a)<.02)this.off=null}
    const live=this.d?{d:this.d.d,a:this.d.a}:this.off,nd=(w-1)*(h-1),R=u*.707;
    for(let d=0;d<nd;d++){const[x,y]=this.mid(d),on=live&&live.d===d;g.beginPath();g.arc(x,y,R,0,7);g.fillStyle=on?'rgba(90,96,130,.5)':'rgba(64,68,92,.38)';g.fill();g.lineWidth=2;g.strokeStyle=won?GOLD:on?'#fff':LINE;g.stroke();g.beginPath();g.arc(x,y,u*.05,0,7);g.fillStyle=on?'#fff':DIM;g.fill()}
    const mv=live?ring(this.L,live.d):[];
    this.s.forEach((c,i)=>{let x=X+(i%w)*u,y=Y+(i/w|0)*u;if(mv.includes(i)){const[cx,cy]=this.mid(live.d),a=live.a,dx=x-cx,dy=y-cy;x=cx+dx*Math.cos(a)-dy*Math.sin(a);y=cy+dx*Math.sin(a)+dy*Math.cos(a)}
      g.beginPath();g.arc(x,y,u*.27,0,7);g.fillStyle='#14151d';g.fill();g.fillStyle=PAL[c];token(g,c,x,y,u*.19)});
    return busy}
  down(x,y){const nd=(this.L.w-1)*(this.L.h-1);let best=-1,bd=this.u*.95;for(let d=0;d<nd;d++){const[a,b]=this.mid(d),q=Math.hypot(x-a,y-b);if(q<bd){bd=q;best=d}}if(best<0)return;
    const[a,b]=this.mid(best);this.off=null;this.d={d:best,x,y,a:0,last:Math.atan2(y-b,x-a),moved:false}}
  move(x,y){const d=this.d;if(!d)return;if(!d.moved&&Math.hypot(x-d.x,y-d.y)<8)return;const[a,b]=this.mid(d.d),t=Math.atan2(y-b,x-a);if(!d.moved){d.moved=true;d.last=t;return}let e=t-d.last;if(e>Math.PI)e-=2*Math.PI;if(e<-Math.PI)e+=2*Math.PI;d.a+=e;d.last=t}
  up(){const d=this.d;this.d=null;if(!d)return;const q=d.moved?Math.round(d.a/A):1,a=d.a-q*A;this.turn(d.d,q,a);this.off={d:d.d,a}}
  cancel(){this.d=null}
  static icon(g,s){const u=s*.3,X=s*.2,Y=s*.35;for(const x of[.5,1.5]){g.beginPath();g.arc(X+x*u,Y+u/2,u*.707,0,7);g.fillStyle='rgba(90,96,130,.4)';g.fill();g.lineWidth=1.5;g.strokeStyle='#5b607c';g.stroke()}[0,3,0,3,0,3].forEach((c,i)=>{g.fillStyle=PAL[c];token(g,c,X+(i%3)*u,Y+(i/3|0)*u,u*.21)})}
}

return{Dials}})();
$mods.overprint=(()=>{
const{printLevel,print,MASK,G}=$mods.levels2;
const{split,text,rr,fade,INKS,DIM,GOLD,PANEL}=$mods.draw;
function cells(g,m,x,y,s,col){const u=s/G;m.forEach((v,i)=>{if(v===false||v===-1)return;g.fillStyle=col||INKS[v];const a=x+(i%G)*u,b=y+(i/G|0)*u;g.fillRect(a,b,u+.6,u+.6)})}
function paper(g,x,y,s,draw){g.save();rr(g,x,y,s,s,6);g.fillStyle='#0d0e14';g.fill();g.clip();draw();g.restore()}
class Overprint{
  static title='Overprint';static about='Stamp the shapes in the right order. Later ones cover earlier ones.';
  constructor(n){this.L=printLevel(n);this.reset()}
  reset(){this.o=[];this.hist=[];this.pop=null}
  get message(){const n=this.o.length,k=this.L.st.length;return n===k?'Not quite. Tap a stamp to lift it off':n?`${n} of ${k} stamped. Tap one again to lift it off`:'Tap the stamps in order, bottom layer first'}
  get canUndo(){return this.hist.length>0}
  get solved(){return this.o.length===this.L.st.length&&String(print(this.L.st,this.o))===String(this.L.target)}
  undo(){this.o=this.hist.pop();this.pop=null}
  tap(i){this.hist.push(this.o);if(this.o.includes(i)){this.o=this.o.filter(v=>v!==i);this.pop=null}else{this.o=[...this.o,i];this.pop={i,t:0}}}
  hint(){const S=this.L.sol;let k=0;while(k<this.o.length&&this.o[k]===S[k])k++;if(k===S.length)return;this.hist.push(this.o);this.o=S.slice(0,k+1);this.pop={i:S[k],t:0}}
  draw(g,W,H,dt,dpr,won){const strip=78,p=split(W,H,strip),{st,target}=this.L,n=st.length,m=p.main,cw=Math.min(68,(m.s+8)/n);let busy=false;
    text(g,'Make this',p.ref.x+p.ref.s/2,p.ref.y-12,14,DIM);paper(g,p.ref.x,p.ref.y,p.ref.s,()=>cells(g,target,p.ref.x,p.ref.y,p.ref.s));
    text(g,'Your print',m.x+m.s/2,m.y-12,14,DIM);const q=this.pop;
    paper(g,m.x,m.y,m.s,()=>{cells(g,print(st,q?this.o.filter(i=>i!==q.i):this.o),m.x,m.y,m.s);
      if(q){q.t+=dt*5.5;const e=Math.min(1,q.t),k=1.25-.25*e;g.save();g.globalAlpha=e;g.translate(m.x+m.s/2,m.y+m.s/2);g.scale(k,k);g.translate(-m.s/2,-m.s/2);cells(g,MASK[st[q.i].m],0,0,m.s,INKS[st[q.i].c]);g.restore();busy=true;if(e>=1)this.pop=null}});
    this.slots=st.map((s,i)=>{const x=m.x+m.s/2+(i-n/2)*cw+2,y=m.y+m.s+12,w=cw-4,k=this.o.indexOf(i),z=Math.min(w-12,36);rr(g,x,y,w,strip-14,10);g.fillStyle=PANEL;g.fill();
      cells(g,MASK[s.m],x+(w-z)/2,y+6,z,k<0?INKS[s.c]:fade(INKS[s.c],.3,PANEL));if(k>=0)text(g,k+1,x+w/2,y+strip-26,15,'#fff',700);return{x,y,w,h:strip-14}});
    if(won){rr(g,m.x-3,m.y-3,m.s+6,m.s+6,9);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}
    return busy}
  down(x,y){this.d=this.slots.findIndex(s=>x>=s.x-2&&x<=s.x+s.w+2&&y>=s.y-6&&y<=s.y+s.h+6)}
  move(){}
  up(){if(this.d>=0)this.tap(this.d);this.d=-1}
  cancel(){this.d=-1}
  static icon(g,s){paper(g,4,4,s-8,()=>{for(const[m,c]of[['tl',3],['rowB',1],['ex',0]])cells(g,MASK[m],4,4,s-8,INKS[c])})}
}

return{Overprint}})();
$mods.stream=(()=>{
const{TYPES,ROT,wide,tall}=$mods.levels2;
const{rr,text,piece,fade,TET,PANEL,INK,DIM,GOLD}=$mods.draw;
const W0=10,H0=20,COL=[0,...TYPES.map(t=>TET[t])],MAX=15;
// each type turns inside its own square box, so it spins in place
const BOX={I:[4,[[0,1],[1,1],[2,1],[3,1]]],O:[2,[[0,0],[1,0],[0,1],[1,1]]],T:[3,[[1,0],[0,1],[1,1],[2,1]]],S:[3,[[1,0],[2,0],[0,1],[1,1]]],Z:[3,[[0,0],[1,0],[1,1],[2,1]]],J:[3,[[0,0],[0,1],[1,1],[2,1]]],L:[3,[[2,0],[0,1],[1,1],[2,1]]]};
const SPIN=Object.fromEntries(TYPES.map(t=>{let[n,c]=BOX[t];const o=[];for(let i=0;i<4;i++){o.push(c);c=c.map(([x,y])=>[n-1-y,x])}return[t,o]}));
const KICK=[[0,0],[-1,0],[1,0],[0,1],[-1,1],[1,1],[0,-1],[-1,-1],[1,-1],[-2,0],[2,0],[0,-2]];
class Stream{
  static endless=true;static speeds=MAX;static foot=['Pause','New game','Hold','Drop'];
  static title='Stream';static about='Endless falling shapes. Fill rows to clear them and keep the stack down.';
  constructor(run){this.b=Array.from({length:H0},()=>Array(W0).fill(0));this.q=[];this.hold=null;this.score=0;this.rows=0;this.speed=1;this.step=0;this.t=null;if(run)Object.assign(this,run);this.paused=true;this.over=false;this.an=null;this.spawn(this.t)}
  get run(){return this.over?null:{b:this.b,q:this.q,hold:this.hold,score:this.score,rows:this.rows,speed:this.speed,step:this.step,t:this.t}}
  get fresh(){return!this.score&&this.b.every(r=>r.every(v=>!v))}
  get message(){return this.over?`${this.score} points, ${this.rows} rows. Tap to play again`:this.paused?this.fresh?'Drag to move, tap to turn, flick down to drop':'Paused':`${this.score} points, ${this.rows} rows`}
  get can(){const on=!this.paused&&!this.over;return[!this.over,this.over||this.paused&&!this.fresh,on&&!this.held&&!this.an,on&&!this.an]}
  get foot(){return[this.paused&&!this.over?'Play':'Pause',...Stream.foot.slice(1)]}
  act(i){if(i===0)this.pause(!this.paused);else if(i===2)this.swap();else if(i===3)this.slam()}
  pause(v=true){if(this.over)return;this.paused=v;this.d=null;this.dirty=true}
  setSpeed(n){this.speed=Math.max(1,Math.min(MAX,n));this.step=0;this.dirty=true}
  get cells(){return SPIN[this.t][this.r]}
  ok(x,y,r=this.r){return SPIN[this.t][r].every(([a,b])=>x+a>=0&&x+a<W0&&y+b<H0&&(y+b<0||!this.b[y+b][x+a]))}
  fillQueue(){while(this.q.length<8){const a=[...TYPES];for(let i=6;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}this.q.push(...a)}}
  spawn(t){this.fillQueue();this.t=t||this.q.shift();this.r=0;this.x=this.t==='O'?4:3;this.y=this.t==='I'?-1:0;this.fall=0;this.rest=0;this.slack=15;if(!this.ok(this.x,this.y)){this.y--;if(!this.ok(this.x,this.y)){this.over=true;this.overAt=0}}
    if(this.d)Object.assign(this.d,{x:this.d.lx,y:this.d.ly,ox:this.x,done:true});this.dirty=true}
  shift(dx){if(this.live&&this.ok(this.x+dx,this.y)){this.x+=dx;this.touchRest();return true}return false}
  get live(){return!this.paused&&!this.over&&!this.an}
  touchRest(){if(this.rest>0&&this.slack-->0)this.rest=0}
  turn(k=1){if(!this.live)return;const r=(this.r+k+4)%4;for(const[a,b]of KICK)if(this.ok(this.x+a,this.y+b,r)){this.x+=a;this.y+=b;this.r=r;this.touchRest();if(this.d)this.d.ox+=a;return}}
  down1(){if(!this.live)return false;if(this.ok(this.x,this.y+1)){this.y++;this.fall=0;this.rest=0;return true}return false}
  slam(){if(!this.live)return;while(this.ok(this.x,this.y+1))this.y++;this.lock()}
  swap(){if(!this.live||this.held)return;const h=this.hold;this.hold=this.t;this.spawn(h);this.held=true}
  lock(){const v=TYPES.indexOf(this.t)+1,b=this.b.map(r=>[...r]);let out=false;for(const[a,c]of this.cells){if(this.y+c<0)out=true;else b[this.y+c][this.x+a]=v}this.b=b;this.held=false;this.dirty=true;if(out){this.over=true;this.overAt=0;return}
    const full=b.flatMap((r,i)=>r.every(Boolean)?[i]:[]),n=full.length;if(!n)return this.spawn();
    this.score+=[0,100,300,500,800][n]*this.speed;this.rows+=n;this.step+=n;if(this.step>=10){this.step-=10;this.speed=Math.min(MAX,this.speed+1)}
    this.an={t:0,from:b,rows:full};this.b=b.filter((_,i)=>!full.includes(i));while(this.b.length<H0)this.b.unshift(Array(W0).fill(0));this.t=null}
  advance(dt){if(this.over){this.overAt+=dt;return}if(this.paused)return;if(this.an){this.an.t+=dt/.24;if(this.an.t>=1){this.an=null;this.spawn()}return}
    if(this.ok(this.x,this.y+1)){this.rest=0;this.fall+=dt;const step=.9*.8**(this.speed-1);while(this.fall>=step&&this.ok(this.x,this.y+1)){this.fall-=step;this.y++}}else{this.fall=0;this.rest+=dt;if(this.rest>.5)this.lock()}}
  key(k){if(k==='p'||k==='Escape')this.pause(!this.paused);else if(k==='Enter'||k===' '&&this.paused){if(this.over)this.again=this.overAt>.6;else if(this.paused)this.pause(false)}else if(k==='ArrowLeft')this.shift(-1);else if(k==='ArrowRight')this.shift(1);else if(k==='ArrowDown')this.down1();else if(k==='ArrowUp'||k==='x')this.turn();else if(k==='z')this.turn(-1);else if(k===' ')this.slam();else if(k==='c'||k==='Shift')this.swap();else return false;return true}
  draw(g,W,H,dt){this.advance(dt);const top=66,s=this.s=Math.min((W-8)/W0,(H-top-6)/H0,44),X=this.X=(W-W0*s)/2,Y=this.Y=top+(H-top-6-H0*s)/2,q=Math.min(13,s*.55),a=this.an;
    // strip above the board: held piece on the left, next three on the right
    const pw=Math.max(W0*s,Math.min(W-8,300)),px=(W-pw)/2,sy=Y-top+4,cw=pw*.19,mini=(t,cx,dim)=>{if(!t)return;const c=ROT[t][0];piece(g,c,cx-wide(c)*q/2,sy+36-tall(c)*q/2,q,dim?fade(TET[t],.35,PANEL):TET[t])};
    rr(g,px,sy,cw+4,54,11);g.fillStyle=PANEL;g.fill();text(g,'Hold',px+cw/2+2,sy+11,12,DIM);mini(this.hold,px+cw/2+2,this.held);
    rr(g,px+pw-cw*3-4,sy,cw*3+4,54,11);g.fillStyle=PANEL;g.fill();text(g,'Next',px+pw-cw*1.5-2,sy+11,12,DIM);this.q.slice(0,3).forEach((t,i)=>mini(t,px+pw-cw*(2.5-i)-2));
    rr(g,X-3,Y-3,W0*s+6,H0*s+6,8);g.fillStyle='#0d0e14';g.fill();g.fillStyle='#171923';for(let x=0;x<W0;x+=2)g.fillRect(X+x*s,Y,s,H0*s);
    const dim=this.paused||this.over;(a?a.from:this.b).forEach((r,y)=>r.forEach((v,x)=>{if(!v)return;if(a&&a.rows.includes(y)){const k=s*(1-a.t);if(k>1)piece(g,[[0,0]],X+x*s+(s-k)/2,Y+y*s+(s-k)/2,k,'#fff')}else piece(g,[[0,0]],X+x*s,Y+y*s,s,dim?fade(COL[v],.4):COL[v])}));
    if(this.t&&!a){g.save();g.beginPath();g.rect(X,Y,W0*s,H0*s);g.clip();let gy=this.y;while(this.ok(this.x,gy+1))gy++;const c=TET[this.t];if(!dim&&gy>this.y)piece(g,this.cells,X+this.x*s,Y+gy*s,s,fade(c,.3));piece(g,this.cells,X+this.x*s,Y+this.y*s,s,dim?fade(c,.4):c);g.restore()}
    if(dim){const cy=Y+H0*s*.45;rr(g,W/2-s*4.2,cy-s*1.9,s*8.4,s*3.8,s*.5);g.fillStyle='#20222e';g.fill();text(g,this.over?'Game over':this.fresh?'Ready?':'Paused',W/2,cy-s*.6,Math.min(28,s*.95),this.over?GOLD:INK,700);text(g,this.over?'Tap to play again':'Tap to play',W/2,cy+s*.65,Math.min(18,s*.6),DIM)}
    return this.over?this.overAt<1:!this.paused}
  down(x,y){if(this.over){if(this.overAt>.6)this.again=true;return}if(this.paused){this.pause(false);return}this.d={x,y,lx:x,ly:y,ox:this.x,axis:null,at:performance.now(),y0:y,dn:0,done:false,moved:false}}
  move(x,y){const d=this.d;if(!d||!this.live){if(d){d.lx=x;d.ly=y}return}d.lx=x;d.ly=y;const dx=x-d.x,dy=y-d.y;if(!d.axis){if(Math.hypot(dx,dy)<9)return;d.axis=Math.abs(dx)>=Math.abs(dy)?'x':'y';d.moved=true}
    if(d.axis==='x'){const to=d.ox+Math.round(dx/(this.s*.9));while(this.x<to&&this.shift(1));while(this.x>to&&this.shift(-1));
      if(this.x!==to){d.ox=this.x;d.x=x} // against a wall: measure again from here, so reversing responds at once
      if(dy>this.s*2.2&&Math.abs(dx)<dy){d.axis='y';d.y=y;d.dn=0}}
    else if(!d.done){const n=Math.floor((y-d.y)/this.s);while(d.dn<n){d.dn++;this.down1()}}}
  up(x,y){const d=this.d;this.d=null;if(!d||!this.live)return;const ms=performance.now()-d.at;if(!d.moved&&!d.axis&&!(d.done&&ms>250))this.turn();else if(d.axis==='y'&&!d.done&&y-d.y0>28&&ms<260)this.slam()}
  cancel(){this.d=null}
  static icon(g,s){const u=s/5.2,o=u*.1;piece(g,SPIN.T[0],o+u,o,u,TET.T);piece(g,[[0,0],[1,0],[0,1],[1,1]],o,o+u*3,u,TET.O);piece(g,[[0,0],[0,1],[1,1]],o+u*2,o+u*3,u,TET.J);piece(g,[[0,0],[1,0],[1,1]],o+u*3,o+u*3,u,TET.S)}
}

return{Stream}})();
$mods.fill=(()=>{
const{FILL,deal,fits,spots,stamp}=$mods.levels3;
const{wide,tall}=$mods.levels2;
const{rr,text,piece,fade,TET,PANEL,GOLD}=$mods.draw;
const COL=[0,...Object.values(TET)],colorOf=i=>1+i%7;
class Fill{
  static endless=true;static foot=['Undo','New game'];
  static title='Fill';static about='Endless, no clock. Fit shapes on the board, clear full rows and columns.';
  constructor(run){this.b=Array(64).fill(0);this.t=deal(this.b);this.score=0;this.streak=0;this.hist=[];if(run)Object.assign(this,run)}
  get run(){return{b:this.b,t:this.t,score:this.score,streak:this.streak}}
  get fresh(){return!this.score}
  get over(){return!this.t.some(i=>i!=null&&spots(this.b,FILL[i]).length)}
  get message(){return this.over?`No room left. You scored ${this.score}`:this.streak>1?`${this.score} points, ${this.streak} clears in a row`:this.score?`${this.score} points`:'Drag a shape onto the board'}
  get can(){return[this.hist.length>0,!this.fresh]}
  act(i){if(i===0&&this.hist.length){Object.assign(this,this.hist.pop());this.an=null;this.dirty=true}}
  place(k,x,y){const i=this.t[k],c=FILL[i];if(!fits(this.b,c,x,y))return false;this.hist.push(this.run);if(this.hist.length>50)this.hist.shift();const r=stamp(this.b,c,x,y,colorOf(i));
    this.b=r.board;this.streak=r.lines?this.streak+1:0;this.score+=c.length+(r.lines?10*r.lines*(r.lines+1)/2*this.streak:0);if(r.lines)this.an={t:0,b:r.full,gone:r.gone};this.t=this.t.map((v,j)=>j===k?null:v);if(this.t.every(v=>v==null))this.t=deal(this.b);this.dirty=true;return true}
  layout(W,H){const wd=W>H*1.05;if(wd){const slot=Math.min(170,(H-8)/3),s=Math.min((W-slot-60)/8,(H-12)/8,84),X=(W-8*s-slot-44)/2;return{s,X,Y:(H-8*s)/2,slot,at:i=>[X+8*s+44+slot/2,H/2+(i-1)*slot]}}
    const slot=Math.min((W-8)/3,H*.24,150),s=Math.min((W-8)/8,(H-slot-32)/8),Y=(H-8*s-slot-24)/2;return{s,X:(W-8*s)/2,Y,slot,at:i=>[W/2+(i-1)*slot,Y+8*s+24+slot/2]}}
  draw(g,W,H,dt){const o=this.o=this.layout(W,H),{s,X,Y,slot}=o,d=this.d,over=this.over;let b=this.b,k=0;const a=this.an;if(a){a.t+=dt/.3;if(a.t>=1)this.an=null;else{b=a.b;k=a.t}}
    for(let i=0;i<64;i++){rr(g,X+(i%8)*s+1,Y+(i/8|0)*s+1,s-2,s-2,s*.12);g.fillStyle=PANEL;g.fill()}
    b.forEach((v,i)=>{if(!v)return;const x=X+(i%8)*s,y=Y+(i/8|0)*s;if(k&&a.gone.has(i)){const q=s*(1-k);piece(g,[[0,0]],x+(s-q)/2,y+(s-q)/2,q,'#fff')}else piece(g,[[0,0]],x,y,s,over?fade(COL[v],.5):COL[v])});
    this.t.forEach((i,j)=>{const[cx,cy]=o.at(j);rr(g,cx-slot/2+4,cy-slot/2+4,slot-8,slot-8,14);g.fillStyle=PANEL;g.fill();if(i==null||d&&d.k===j)return;const c=FILL[i],q=Math.min(slot/5.8,s*.8),can=spots(this.b,c).length;piece(g,c,cx-wide(c)*q/2,cy-tall(c)*q/2,q,can?COL[colorOf(i)]:fade(COL[colorOf(i)],.25,PANEL))});
    if(d){const i=this.t[d.k],c=FILL[i],col=COL[colorOf(i)],p=this.snap();if(p){const r=stamp(this.b,c,...p,1);piece(g,c,X+p[0]*s,Y+p[1]*s,s,fade(col,.45));for(const q of r.gone){rr(g,X+(q%8)*s+2,Y+(q/8|0)*s+2,s-4,s-4,s*.12);g.lineWidth=2;g.strokeStyle=GOLD;g.stroke()}}piece(g,c,d.px,d.py,s,col)}
    return!!this.an}
  snap(){const d=this.d,{s,X,Y}=this.o,x=Math.round((d.px-X)/s),y=Math.round((d.py-Y)/s);return fits(this.b,FILL[this.t[d.k]],x,y)?[x,y]:null}
  down(x,y,touch){const o=this.o,k=this.t.findIndex((v,j)=>v!=null&&Math.max(Math.abs(x-o.at(j)[0]),Math.abs(y-o.at(j)[1]))<o.slot/2);if(k<0)return;const c=FILL[this.t[k]];this.d={k,gx:wide(c)*o.s/2,gy:touch?tall(c)*o.s+o.s*.9:tall(c)*o.s/2};this.move(x,y)}
  move(x,y){const d=this.d;if(d){d.px=x-d.gx;d.py=y-d.gy}}
  up(){const p=this.d&&this.snap(),k=this.d?.k;this.d=null;if(p)this.place(k,...p)}
  cancel(){this.d=null}
  static icon(g,s){const u=s/4.2,o=u*.1;for(let i=0;i<16;i++){rr(g,o+(i%4)*u+1,o+(i/4|0)*u+1,u-2,u-2,u*.12);g.fillStyle='#14151d';g.fill()}piece(g,FILL[14],o,o,u,TET.J);piece(g,FILL[3],o,o+u*3,u,TET.O);piece(g,FILL[2],o+u*3,o+u*2,u,TET.S);piece(g,FILL[0],o+u*3,o,u,TET.Z)}
}

return{Fill}})();
$mods.strike=(()=>{
const{strikeLevel,strikeStep,lines}=$mods.levels3;
const{rr,text,PAL,PANEL,INK,DIM,GOLD}=$mods.draw;
class Strike{
  static title='Strike';static about='Cross out numbers until every row and column adds up to its total.';
  constructor(n){this.L=strikeLevel(n);this.reset()}
  reset(){this.m=this.L.num.map(()=>0);this.hist=[]}
  get message(){return this.hist.length<4?'Tap to cross out. Tap again to mark as a keeper':'What is left must add up to the totals'}
  get canUndo(){return this.hist.length>0}
  sums(){return lines(this.L.w,this.L.h).map(l=>l.reduce((s,c)=>s+(this.m[c]===1?0:this.L.num[c]),0))}
  get solved(){return this.sums().every((s,i)=>s===this.L.goal[i])}
  undo(){this.m=this.hist.pop()}
  set(i,v){this.hist.push(this.m);this.m=this.m.map((o,j)=>j===i?v:o)}
  hint(){const S=this.L.sol,w=this.m.findIndex((v,i)=>v&&v!==S[i]);if(w>=0)return this.set(w,S[w]);const s=strikeStep(this.L,this.m);if(s){const q=s.find(c=>c[1]===1)||s[0];this.set(...q)}}
  draw(g,W,H,dt,dpr,won){const{w,h,num,goal}=this.L,s=this.s=Math.min((W-8)/(w+1),(H-12)/(h+1),92),X=this.X=(W-(w+1)*s)/2,Y=this.Y=(H-(h+1)*s)/2,S=this.sums();
    num.forEach((n,i)=>{const x=X+(i%w)*s,y=Y+(i/w|0)*s,m=this.m[i];rr(g,x+2,y+2,s-4,s-4,s*.14);g.fillStyle=m===2?PAL[2]:m===1?'#181a23':PANEL;g.fill();text(g,n,x+s/2,y+s/2,s*.42,m===2?'#10251a':m===1?'#6b6e80':INK,700);
      if(m===1){g.strokeStyle=PAL[0];g.lineWidth=Math.max(2.5,s*.05);g.lineCap='round';g.beginPath();g.moveTo(x+s*.26,y+s*.74);g.lineTo(x+s*.74,y+s*.26);g.stroke()}});
    goal.forEach((t,k)=>{const x=k<h?X+(w+.5)*s:X+(k-h+.5)*s,y=k<h?Y+(k+.5)*s:Y+(h+.5)*s,d=S[k]-t;text(g,t,x,y-(d?s*.1:0),s*.36,d?INK:GOLD,700);if(d)text(g,d>0?`${d} over`:`${-d} short`,x,y+s*.24,Math.max(11,s*.19),d<0?PAL[0]:DIM)});
    if(won){rr(g,X-2,Y-2,w*s+4,h*s+4,s*.18);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}return false}
  cell(x,y){const{w,h}=this.L,a=Math.floor((x-this.X)/this.s),b=Math.floor((y-this.Y)/this.s);return a>=0&&b>=0&&a<w&&b<h?b*w+a:-1}
  down(x,y){this.d=this.cell(x,y)}move(){}
  up(x,y){const i=this.d;this.d=-1;if(i>=0&&this.cell(x,y)===i)this.set(i,(this.m[i]+1)%3)}
  cancel(){this.d=-1}
  static icon(g,s){const k=s/3.1,o=k*.05;[4,7,2,9,3,5,1,8,6].forEach((n,i)=>{const x=o+(i%3)*k,y=o+(i/3|0)*k,m=[1,5,6].includes(i);rr(g,x+2,y+2,k-4,k-4,k*.16);g.fillStyle=m?'#181a23':PAL[2];g.fill();text(g,n,x+k/2,y+k/2,k*.48,m?'#6b6e80':'#10251a',700);if(m){g.strokeStyle=PAL[0];g.lineWidth=2.5;g.lineCap='round';g.beginPath();g.moveTo(x+k*.25,y+k*.75);g.lineTo(x+k*.75,y+k*.25);g.stroke()}})}
}

return{Strike}})();
$mods.worth=(()=>{
const{worthLevel,worthLines,worthStep,worthOk}=$mods.levels3;
const{rr,text,token,desk,keys,drawKeys,hitKey,PAL,PANEL,INK,DIM,GOLD}=$mods.draw;
const NAMES=[1,2,3,4,5,6,7,8,9,'Clear'];
class Worth{
  static title='Worth';static about='Every shape hides a number. Use the totals to work out what each is worth.';
  constructor(n){this.L=worthLevel(n);this.sel=0;this.reset()}
  reset(){this.v=Array(this.L.k).fill(0);this.hist=[]}
  get message(){return this.v.every(Boolean)&&!this.solved?'Some totals are off. Red ones do not add up':'Pick a shape, then its number. No two are the same'}
  get canUndo(){return this.hist.length>0}
  get solved(){return worthOk(this.L,this.v)}
  undo(){this.v=this.hist.pop()}
  set(t,n){if(this.v[t]===n)n=0;if(this.v[t]===n)return;this.hist.push(this.v);this.v=this.v.map((o,i)=>i===t?n:o)}
  hint(){const S=this.L.sol,w=this.v.findIndex((v,i)=>v&&v!==S[i]);if(w>=0){this.sel=w;return this.set(w,S[w])}const s=worthStep(this.L,this.v);if(s){this.sel=s.t;this.set(s.t,s.v)}}
  draw(g,W,H,dt,dpr,won){const{w,h,k,cell}=this.L,o=this.o=desk(W,H,w+1,h+1,190),{s,X,Y,pad}=o,L=worthLines(this.L);
    for(let i=0;i<w*h;i++){const x=X+(i%w)*s,y=Y+(i/w|0)*s,t=cell[i];if(t<0)continue;rr(g,x+2,y+2,s-4,s-4,s*.14);g.fillStyle=t===this.sel&&!won?'#34384c':PANEL;g.fill();this.shape(g,t,x+s/2,y+s/2,s*.33)}
    L.forEach((l,j)=>{const x=j<h?X+(w+.5)*s:X+(j-h+.5)*s,y=j<h?Y+(j+.5)*s:Y+(h+.5)*s,u=l.cells.filter(c=>cell[c]>=0).map(c=>this.v[cell[c]]),full=u.every(Boolean),ok=full&&u.reduce((a,b)=>a+b,0)===l.sum;text(g,l.sum,x,y,s*.36,ok?GOLD:full?PAL[0]:INK,700)});
    const tw=Math.min(pad.w/k,76);this.tray=Array.from({length:k},(_,t)=>({k:t,x:pad.x+pad.w/2+(t-k/2)*tw+3,y:pad.y,w:tw-6,h:68}));
    for(const q of this.tray){rr(g,q.x,q.y,q.w,q.h,12);g.fillStyle=PANEL;g.fill();if(q.k===this.sel){g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke()}this.shape(g,q.k,q.x+q.w/2,q.y+q.h/2,Math.min(q.w*.36,25))}
    this.keys=keys(NAMES,{x:pad.x,y:pad.y+80,w:pad.w,h:110},5);drawKeys(g,this.keys,n=>n===this.v[this.sel],n=>n==='Clear'?!this.v[this.sel]:this.v.some((v,i)=>v===n&&i!==this.sel));
    if(won){rr(g,X-2,Y-2,w*s+4,h*s+4,s*.18);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}return false}
  shape(g,t,x,y,r){g.fillStyle=PAL[t];token(g,t,x,y,r);const v=this.v[t];if(v)text(g,v,x,y+(t===2?r*.28:0),r*(t===3||t===4?.86:1),'#14151d',800)}
  down(x,y){const t=hitKey(this.tray,x,y),n=hitKey(this.keys,x,y),{X,Y,s}=this.o,{w,h,cell}=this.L,a=Math.floor((x-X)/s),b=Math.floor((y-Y)/s);
    if(t!=null)this.sel=t;else if(n==='Clear')this.v[this.sel]&&this.set(this.sel,0);else if(n)this.put(n);else if(a>=0&&b>=0&&a<w&&b<h&&cell[b*w+a]>=0)this.sel=cell[b*w+a]}
  put(n){if(!this.v.some((v,i)=>v===n&&i!==this.sel))this.set(this.sel,n)}
  key(k){if(/^[1-9]$/.test(k))this.put(+k);else if(k==='ArrowRight'||k==='ArrowLeft')this.sel=(this.sel+(k==='ArrowRight'?1:this.L.k-1))%this.L.k;else if(k==='Backspace')this.v[this.sel]&&this.set(this.sel,0);else return false;return true}
  move(){}up(){}cancel(){}
  static icon(g,s){const r=s*.15;[[0,0],[0,1],[1,2]].forEach((row,j)=>{const y=s*(.2+j*.3);row.forEach((t,i)=>{g.fillStyle=PAL[t];token(g,t,s*(.19+i*.32),y,r)});text(g,[6,8,14][j],s*.84,y,s*.19,INK,700)})}
}

return{Worth}})();
$mods.quilt=(()=>{
const{quiltLevel,quiltStep,quiltBad,quiltOk}=$mods.levels3;
const{rr,text,piece,fade,desk,keys,drawKeys,hitKey,PAL,PANEL,INK,GOLD}=$mods.draw;
class Quilt{
  static title='Quilt';static about='Each number once per row and column, and every colored patch adds up.';
  constructor(n){this.L=quiltLevel(n);this.sel=0;this.reset()}
  reset(){this.v=this.L.sol.map((s,i)=>this.fixed(i)?s:0);this.p=this.L.sol.map(()=>0);this.hist=[];this.notes=false;if(this.fixed(this.sel))this.sel=this.v.indexOf(0)}
  fixed(i){return this.L.patch[this.L.of[i]].length===1}
  get message(){const n=this.L.n;return this.notes?'Notes on: jot down what could go here':`Use 1 to ${n} once in every row and column`}
  get canUndo(){return this.hist.length>0}
  get solved(){return quiltOk(this.L,this.v)}
  save(){this.hist.push([this.v,this.p]);this.v=[...this.v];this.p=[...this.p]}
  undo(){[this.v,this.p]=this.hist.pop()}
  set(i,n){this.save();this.v[i]=n;this.p[i]=0;const N=this.L.n;if(n)this.p.forEach((_,j)=>{if(j%N===i%N||(j/N|0)===(i/N|0))this.p[j]&=~(1<<n)})}
  put(n){const i=this.sel;if(this.fixed(i)||n>this.L.n)return;if(this.notes){if(this.v[i])return;this.save();this.p[i]^=1<<n}else this.set(i,this.v[i]===n?0:n)}
  clear(){const i=this.sel;if(!this.fixed(i)&&(this.v[i]||this.p[i]))this.set(i,0)}
  hint(){const S=this.L.sol,w=this.v.findIndex((v,i)=>v&&v!==S[i]),s=w>=0?[w,S[w]]:quiltStep(this.L,this.v);if(s){this.sel=s[0];this.set(...s)}}
  draw(g,W,H,dt,dpr,won){const{n,patch,of,sum,col,sol}=this.L,names=[...sol.keys()].slice(0,n).map(i=>i+1).concat('Notes','Clear'),o=this.o=desk(W,H,n,n,122),{s,X,Y}=o,bad=quiltBad(this.L,this.v);
    patch.forEach((p,k)=>{piece(g,p.map(i=>[i%n,i/n|0]),X,Y,s,fade(PAL[col[k]],.5));const c=p[0];text(g,sum[k],X+(c%n)*s+s*.1,Y+(c/n|0)*s+s*.19,Math.max(12,s*.23),bad.sums[k]?'#ffb3a8':'#fff',700,'left')});
    this.v.forEach((v,i)=>{const x=X+(i%n+.5)*s,y=Y+((i/n|0)+.56)*s;
      if(i===this.sel&&!won){rr(g,x-s/2+3,Y+(i/n|0)*s+3,s-6,s-6,s*.14);g.lineWidth=3;g.strokeStyle='#fff';g.stroke()}
      if(v){const b=bad.cells.has(i);if(b){g.beginPath();g.arc(x,y,s*.27,0,7);g.fillStyle='#14151d';g.fill()}text(g,v,x,y,s*.42,b?'#ff8a78':this.fixed(i)?'#ffe9b8':'#fff',700)}
      else for(let k=1;k<=n;k++)if(this.p[i]>>k&1)text(g,k,x+((k-1)%3-1)*s*.24,y+(((k-1)/3|0)-.35)*s*.25,Math.max(10,s*.2),'#fff',600)});
    this.keys=keys(names,o.pad,n===4?3:4);drawKeys(g,this.keys,k=>k==='Notes'?this.notes:k===this.v[this.sel],k=>k!=='Notes'&&this.fixed(this.sel));
    if(won){rr(g,X-4,Y-4,n*s+8,n*s+8,s*.18);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}return false}
  down(x,y){const k=hitKey(this.keys,x,y),{X,Y,s}=this.o,n=this.L.n,a=Math.floor((x-X)/s),b=Math.floor((y-Y)/s);if(k==='Notes')this.notes=!this.notes;else if(k==='Clear')this.clear();else if(k)this.put(k);else if(a>=0&&b>=0&&a<n&&b<n)this.sel=b*n+a}
  key(k){const n=this.L.n,i=this.sel,x=i%n,y=i/n|0;if(/^[1-9]$/.test(k))this.put(+k);else if(k==='Backspace')this.clear();else if(k==='n')this.notes=!this.notes;else if(k==='ArrowLeft'){if(x)this.sel--}else if(k==='ArrowRight'){if(x<n-1)this.sel++}else if(k==='ArrowUp'){if(y)this.sel-=n}else if(k==='ArrowDown'){if(y<n-1)this.sel+=n}else return false;return true}
  move(){}up(){}cancel(){}
  static icon(g,s){const u=s/3.1,o=u*.05;for(const[c,k]of[[[[0,0],[1,0]],3],[[[2,0],[2,1]],1],[[[0,1],[0,2]],4],[[[1,1],[1,2],[2,2]],2]])piece(g,c,o,o,u,fade(PAL[k],.6));[1,2,3,2,3,1,3,1,2].forEach((n,i)=>text(g,n,o+(i%3+.5)*u,o+((i/3|0)+.5)*u,u*.5,'#fff',700))}
}

return{Quilt}})();
$mods.main=(()=>{
const{Gobo}=$mods.gobo;const{Thread}=$mods.thread;const{Carve}=$mods.carve;
const{Drop}=$mods.drop;const{Pack}=$mods.pack;const{Dials}=$mods.dials;const{Overprint}=$mods.overprint;
const{Stream}=$mods.stream;const{Fill}=$mods.fill;const{Strike}=$mods.strike;const{Worth}=$mods.worth;const{Quilt}=$mods.quilt;
const SETS={'Endless':{stream:Stream,fill:Fill},'Shapes and colors':{drop:Drop,pack:Pack,gobo:Gobo,overprint:Overprint,dials:Dials,thread:Thread},'Numbers':{worth:Worth,strike:Strike,quilt:Quilt,carve:Carve}};
const $=id=>document.getElementById(id),GAMES=Object.assign({},...Object.values(SETS)),c=$('c'),g=c.getContext('2d'),FOOT=['undo','reset','hint','go'];
let save={};try{save=JSON.parse(localStorage.puzzlebox)||{}}catch{}
const rec=k=>save[k]??={level:1,done:[]},store=()=>{try{localStorage.puzzlebox=JSON.stringify(save)}catch{}};
let key,game,won=false,frame=0,last=0,sure=0;
const endless=()=>game&&game.constructor.endless;
function keep(){if(!endless())return;const r=rec(key);r.best=Math.max(r.best||0,game.score);r.run=game.over||game.fresh?null:game.run;store()}
function card(k,G){const b=document.createElement('button'),v=document.createElement('canvas'),d=document.createElement('div'),r=rec(k),n=r.done.length;b.className='card';v.width=v.height=208;const x=v.getContext('2d');x.scale(2,2);G.icon(x,104);
  d.innerHTML=`<b>${G.title}</b><span>${G.about}</span><i>${G.endless?r.best?`Best ${r.best}${r.run?', game waiting':''}`:'New':n?`${n} solved, on level ${r.level}`:'New'}</i>`;b.append(v,d);b.onclick=()=>open(k);return b}
function home(){if(endless())keep();key=game=null;$('play').hidden=true;$('home').hidden=false;$('sets').replaceChildren(...Object.entries(SETS).map(([name,set])=>{const s=document.createElement('section'),h=document.createElement('h2'),q=document.createElement('div');h.textContent=name;q.className='cards';q.append(...Object.entries(set).map(e=>card(...e)));s.append(h,q);return s}))}
function open(k){key=k;const G=GAMES[k];$('home').hidden=true;$('play').hidden=false;$('name').textContent=G.title;$('lv').classList.toggle('bare',!!G.endless&&!G.speeds);$('foot').classList.toggle('two',!!G.endless&&G.foot.length===2);
  $('prev').ariaLabel=G.speeds?'Slower':'Previous level';$('next').ariaLabel=G.speeds?'Faster':'Next level';
  FOOT.forEach((id,i)=>{$(id).hidden=!!G.endless&&!G.foot[i];$(id).textContent=(G.endless?G.foot:['Undo','Start over','Hint','Next level'])[i]||''});
  if(G.endless)start(rec(k).run);else load(rec(k).level)}
function start(run){const speed=!run&&game?.constructor===GAMES[key]?rec(key).start:0;game=new GAMES[key](run);if(speed&&game.setSpeed)game.setSpeed(speed);won=false;sure=0;keep();refresh()}
function again(){start(null);if(game.pause)game.pause(false);refresh()}
function load(n){rec(key).level=n;store();game=new GAMES[key](n);won=false;refresh()}
function refresh(){if(!game)return;if(endless())return bar();if(!won&&game.solved){won=true;const r=rec(key);if(!r.done.includes(r.level))r.done.push(r.level);store()}
  const r=rec(key);$('num').textContent=`Level ${r.level}`;$('prev').disabled=r.level<2;$('next').disabled=false;$('go').disabled=!won;$('undo').disabled=won||!game.canUndo;$('hint').disabled=won;$('reset').disabled=false;
  $('msg').textContent=won?'Solved!':game.message;$('msg').className=won?'won':'';paint()}
function bar(){if(game.again){game.again=false;return again()}if(game.dirty){game.dirty=false;keep()}const can=game.can,f=game.foot||game.constructor.foot,best=rec(key).best||0;f.forEach((t,i)=>{$(FOOT[i]).textContent=t;$(FOOT[i]).disabled=!can[i]});
  if(game.speed){$('num').textContent=`Speed ${game.speed}`;$('prev').disabled=game.speed<2;$('next').disabled=game.speed>=game.constructor.speeds}else $('num').textContent=`Best ${best}`;
  $('msg').textContent=sure>Date.now()?'Tap New game again to start over':game.message;$('msg').className=game.over||sure>Date.now()?'won':'';paint()}
function paint(){if(!frame)frame=requestAnimationFrame(tick)}
function tick(t){frame=0;if(!game)return;const dpr=Math.min(3,devicePixelRatio||1),W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;
  const w=Math.round(W*dpr),h=Math.round(H*dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);const busy=game.draw(g,W,H,last?Math.min(.05,(t-last)/1000):.016,dpr,won);if(game.dirty)refresh();
  if(busy){last=t;paint()}else{last=0;if(!won&&game.solved)refresh()}}
const at=(f,e)=>{if(!game)return;const b=c.getBoundingClientRect();game[f](e.clientX-b.left,e.clientY-b.top,e.pointerType==='touch');refresh()};let finger=null;
c.onpointerdown=e=>{if(won||finger!==null||e.button)return;finger=e.pointerId;try{c.setPointerCapture(finger)}catch{}at('down',e)};
c.onpointermove=e=>{if(e.pointerId===finger)at('move',e)};
c.onpointerup=e=>{if(e.pointerId===finger){finger=null;at('up',e)}};
c.onpointercancel=e=>{if(e.pointerId===finger){finger=null;game?.cancel();refresh()}};
onkeydown=e=>{if(!game||won||!game.key||e.metaKey||e.ctrlKey||e.altKey)return;if(game.key(e.key)){e.preventDefault();document.activeElement?.blur();refresh()}};
const speed=d=>{game.setSpeed(game.speed+d);rec(key).start=game.speed;refresh()};
// a tap on New game mid-run asks for a second tap, so a stray thumb can't wipe out a good run
function fresh(){if(!game.over&&sure<Date.now()){sure=Date.now()+3000;setTimeout(()=>{if(endless())refresh()},3050);refresh()}else again()}
$('back').onclick=home;$('prev').onclick=()=>endless()?speed(-1):load(rec(key).level-1);$('next').onclick=()=>endless()?speed(1):load(rec(key).level+1);
$('go').onclick=()=>{if(endless()){game.act(3);refresh()}else load(rec(key).level+1)};
$('undo').onclick=()=>{endless()?game.act(0):game.undo();refresh()};$('reset').onclick=()=>{if(endless())return fresh();game.reset();won=false;refresh()};$('hint').onclick=()=>{endless()?game.act(2):game.hint();refresh()};
const away=()=>{if(endless()){if(game.pause&&!game.paused)game.pause();keep();refresh()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});addEventListener('pagehide',away);
new ResizeObserver(paint).observe(c);home();
window.box={get game(){return game},open,load};

return{}})();
})();
