// Pure puzzle logic: generators, rules, solvers. No DOM.
export function rng(str){let h=2166136261;for(const c of str)h=Math.imul(h^c.charCodeAt(0),16777619);
  const f=()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  return{f,i:n=>Math.floor(f()*n),pick:a=>a[Math.floor(f()*a.length)],
    shuffle:a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(f()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}}}
const tier=(n,...cuts)=>cuts.filter(c=>n>=c).length;

/* ---------- GOBO: coloured light shapes on a wall ---------- */
export const WALL=8,SUB=10,PX=WALL*SUB;
const T=1/3;
export const SHAPES={ // inside test in a [-1,1] box, and number of distinct quarter turns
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
export function hitLamp(l,x,y){let u=(x-l.x)/l.s*2-1,v=(y-l.y)/l.s*2-1;if(Math.abs(u)>1||Math.abs(v)>1)return false;
  for(let r=0;r<l.rot;r++)[u,v]=[v,-u];return SHAPES[l.shape].in(u,v)}
// lamp colour: 1 red, 2 green, 4 blue, 0 = blocker (removes all light)
export function light(lamps){const w=new Uint8Array(PX*PX);
  for(const pass of[0,1])for(const l of lamps){if((l.c===0)!==(pass===1))continue;const m=mask(l.shape,l.s,l.rot),n=l.s*SUB;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(m[j*n+i]){const p=(l.y*SUB+j)*PX+l.x*SUB+i;w[p]=pass?0:w[p]|l.c}}
  return w}
export const diff=(a,b)=>{let d=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])d++;return d};
export const goboSolved=(lamps,target)=>diff(light(lamps),target)<60; // slack covers samples on diagonal edges
export function goboLevel(n){const r=rng('gobo'+n),t=tier(n,3,7,13,21),count=2+t,blocker=n>=8&&n%2===0,names=Object.keys(SHAPES);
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
export const linked=(a,b)=>a.s===b.s||a.c===b.c;
export function threadLevel(n){const r=rng('thread'+n),t=tier(n,3,8,14,22),[w,h,k]=[[3,3,3],[4,4,3],[5,5,4],[5,6,4],[6,6,5]][t];
  let p=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)p.push(y*w+(y%2?w-1-x:x));
  const nb=i=>{const x=i%w,y=i/w|0,o=[];if(x)o.push(i-1);if(x<w-1)o.push(i+1);if(y)o.push(i-w);if(y<h-1)o.push(i+w);return o};
  for(let i=0;i<w*h*30;i++){if(r.i(2))p.reverse();const e=p[p.length-1],q=r.pick(nb(e)),j=p.indexOf(q);p=[...p.slice(0,j+1),...p.slice(j+1).reverse()]} // backbite shuffle
  const tiles=[];let cur={s:r.i(k),c:r.i(k)};
  for(const i of p){tiles[i]=cur;const o=v=>(v+1+r.i(k-1))%k;cur=r.i(2)?{s:cur.s,c:o(cur.c)}:{s:o(cur.s),c:cur.c}}
  return{w,h,tiles,sol:p}}
export const threadOk=(L,p)=>p.length===L.tiles.length&&new Set(p).size===p.length&&p.every((v,i)=>!i||(adj(L,p[i-1],v)&&linked(L.tiles[p[i-1]],L.tiles[v])));
export const adj=(L,a,b)=>Math.abs(a%L.w-b%L.w)+Math.abs((a/L.w|0)-(b/L.w|0))===1;

/* ---------- CARVE: cut the grid into boxes that each add up to the same number ---------- */
export function carveLevel(n){const r=rng('carve'+n),t=tier(n,3,7,13,21),w=[4,5,6,6,7][t],h=[4,5,6,7,8][t],goal=n<5?10:r.pick([10,12,14,15]);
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
export function cells(b,w){const o=[];for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++)o.push((b.y+y)*w+b.x+x);return o}
export const boxSum=(L,b)=>cells(b,L.w).reduce((s,c)=>s+L.num[c],0);
export const carveOk=(L,bs)=>{const s=new Set(bs.flatMap(b=>cells(b,L.w)));return s.size===L.w*L.h&&bs.every(b=>boxSum(L,b)===L.goal)&&bs.reduce((a,b)=>a+b.w*b.h,0)===s.size};
