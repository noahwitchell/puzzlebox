// Pure logic for Drop, Pack, Dials and Overprint. No DOM.
import{rng}from'./levels.js';
const tier=(n,...cuts)=>cuts.filter(c=>n>=c).length;

/* ---------- tetrominoes: ROT[type][rot] = cells, packed against 0,0 ---------- */
const BASE={I:[[0,0],[1,0],[2,0],[3,0]],O:[[0,0],[1,0],[0,1],[1,1]],T:[[0,0],[1,0],[2,0],[1,1]],S:[[1,0],[2,0],[0,1],[1,1]],Z:[[0,0],[1,0],[1,1],[2,1]],J:[[0,0],[0,1],[1,1],[2,1]],L:[[2,0],[0,1],[1,1],[2,1]]};
const pack0=c=>{const x=Math.min(...c.map(p=>p[0])),y=Math.min(...c.map(p=>p[1]));return c.map(p=>[p[0]-x,p[1]-y]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])};
export const TYPES=Object.keys(BASE);
export const ROT=Object.fromEntries(TYPES.map(t=>{const o=[];let c=pack0(BASE[t]);for(let i=0;i<4;i++){if(!o.some(q=>String(q)===String(c)))o.push(c);c=pack0(c.map(([x,y])=>[-y,x]))}return[t,o]}));
export const wide=c=>Math.max(...c.map(p=>p[0]))+1;
export const tall=c=>Math.max(...c.map(p=>p[1]))+1;

/* ---------- DROP: clear the whole board with a fixed queue ---------- */
export function landing(b,c,x){const fits=y=>c.every(([i,j])=>x+i>=0&&x+i<b[0].length&&y+j<b.length&&!b[y+j][x+i]);if(!fits(0))return-1;let y=0;while(fits(y+1))y++;return y}
export function drop(b,c,x,v){const y=landing(b,c,x);if(y<0)return null;const full=b.map(r=>[...r]);for(const[i,j]of c)full[y+j][x+i]=v;
  const rows=full.map((r,k)=>r.every(Boolean)?k:-1).filter(k=>k>=0),left=full.filter(r=>!r.every(Boolean));while(left.length<b.length)left.unshift(Array(b[0].length).fill(0));
  return{y,full,rows,board:left}}
export const empty=b=>b.every(r=>r.every(v=>!v));
export function dropLevel(n){const r=rng('drop'+n),t=tier(n,3,6,10,15,21),[w,h,k]=[[5,2,2],[6,3,3],[6,4,4],[6,4,5],[7,5,6],[8,5,7]][t],H=h+4;
  for(;;){const top=Array(w).fill(h),sol=[]; // take pieces off a full block from the top, then hand them back in reverse
    while(sol.length<k){const opt=[];for(const ty of TYPES){if(sol.filter(s=>s.t===ty).length>1)continue;ROT[ty].forEach((c,rot)=>{for(let x=0;x+wide(c)<=w;x++){const cols=Array.from({length:wide(c)},(_,i)=>c.filter(p=>p[0]===i).map(p=>p[1]));
        const y=H-top[x]-Math.min(...cols[0]);if(cols.every((q,i)=>y+Math.min(...q)===H-top[x+i]&&y+Math.max(...q)<H))opt.push({t:ty,rot,x,cols})}})}
      if(!opt.length)break;const ty=r.pick([...new Set(opt.map(o=>o.t))]),m=r.pick(opt.filter(o=>o.t===ty));m.cols.forEach((q,i)=>top[m.x+i]-=q.length);sol.unshift({t:m.t,rot:m.rot,x:m.x})}
    if(sol.length<k||Math.min(...top)>0)continue;
    return{w,h:H,board:Array.from({length:H},(_,y)=>top.map(v=>y>=H-v?8:0)),sol,start:sol.map(s=>r.i(ROT[s.t].length))}}}

/* ---------- PACK: fill the space with tetrominoes ---------- */
export function packLevel(n){const r=rng('pack'+n),t=tier(n,3,6,10,15,21),[w,h,holes]=[[4,3,0],[4,4,0],[5,5,5],[5,5,1],[6,6,4],[7,6,2]][t];
  for(;;){const g=Array(w*h).fill(0);for(let i=0;i<holes;){const p=r.i(w*h);if(!g[p]){g[p]=-1;i++}}
    const open=g.map(v=>v===0),sol=[];let left=4000;
    const go=()=>{const i=g.indexOf(0);if(i<0)return true;if(--left<0)return false;const x=i%w,y=i/w|0;
      for(const ty of r.shuffle(TYPES)){if(sol.filter(s=>s.t===ty).length>1)continue;for(const rot of r.shuffle(ROT[ty].map((_,k)=>k))){const c=ROT[ty][rot],ox=x-c[0][0]; // c[0] is its first cell in reading order
          const at=c.map(([a,b])=>ox+a>=0&&ox+a<w&&y+b<h?(y+b)*w+ox+a:-1);if(at.some(p=>p<0||g[p]))continue;
          at.forEach(p=>g[p]=1);sol.push({t:ty,rot,x:ox,y});if(go())return true;sol.pop();at.forEach(p=>g[p]=0)}}
      return false};
    if(go()){const s=r.shuffle(sol);return{w,h,open,sol:s,start:s.map(p=>r.i(ROT[p.t].length))}}}}
export const packCells=(L,p)=>ROT[p.t][p.rot].map(([a,b])=>p.x+a>=0&&p.x+a<L.w&&p.y+b>=0&&p.y+b<L.h&&L.open[(p.y+b)*L.w+p.x+a]?(p.y+b)*L.w+p.x+a:-1);
export function packOk(L,ps){const c=ps.flatMap(p=>p.x==null?[]:packCells(L,p));return!c.includes(-1)&&new Set(c).size===c.length&&c.length===L.open.filter(Boolean).length}

/* ---------- DIALS: overlapping wheels of four dots ---------- */
export const ring=(L,d)=>{const m=L.w-1,i=(d/m|0)*L.w+d%m;return[i,i+1,i+L.w+1,i+L.w]};
export function twist(L,s,d,q){const c=ring(L,d),o=[...s];q=(q%4+4)%4;c.forEach((p,i)=>o[c[(i+q)%4]]=s[p]);return o}
export function dialsLevel(n){const r=rng('dials'+n),t=tier(n,3,6,10,15,21),[w,h,k]=[[3,2,2],[3,3,2],[3,3,3],[4,3,4],[4,4,5],[4,4,7]][t],L={w,h},rows=h===2||r.i(2)===0,cols=r.shuffle([0,1,2,3,4]),nd=(w-1)*(h-1);
  L.target=Array.from({length:w*h},(_,i)=>cols[rows?i/w|0:i%w]);
  for(;;){let s=L.target;const path=[];let last=-1;while(path.length<k){const d=r.i(nd);if(d===last)continue;const q=r.pick([1,-1]);s=twist(L,s,d,q);path.unshift({d,q:-q});last=d}
    if(near(L,s,Math.min(k-1,3)))continue;return{...L,start:s,path,k}}}
function near(L,s,depth){if(String(s)===String(L.target))return true;if(!depth)return false;const nd=(L.w-1)*(L.h-1);for(let d=0;d<nd;d++)for(const q of[1,-1,2])if(near(L,twist(L,s,d,q),depth-1))return true;return false}

/* ---------- OVERPRINT: stamp in the right order ---------- */
export const G=6;
const M={top:(x,y)=>y<3,left:x=>x<3,rowA:(x,y)=>y===1||y===2,rowB:(x,y)=>y===3||y===4,mid:(x,y)=>y===2||y===3,colA:x=>x===1||x===2,colB:x=>x===3||x===4,midC:x=>x===2||x===3,frame:(x,y)=>x%5===0||y%5===0,
  inner:(x,y)=>x>0&&x<5&&y>0&&y<5&&(x===1||x===4||y===1||y===4),block:(x,y)=>x>0&&x<5&&y>0&&y<5,core:(x,y)=>x>1&&x<4&&y>1&&y<4,ex:(x,y)=>x===y||x+y===5,stair:(x,y)=>x<=y,stairB:(x,y)=>x+y>=5,
  tl:(x,y)=>x<4&&y<4,br:(x,y)=>x>1&&y>1,tr:(x,y)=>x>1&&y<4,bl:(x,y)=>x<4&&y>1,ell:(x,y)=>x<2||y>3,bars:(x,y)=>y%2===0,posts:x=>x%2===1};
export const MASK=Object.fromEntries(Object.entries(M).map(([k,f])=>[k,Array.from({length:36},(_,i)=>f(i%6,i/6|0))]));
export function print(st,order){const o=Array(36).fill(-1);for(const s of order)MASK[st[s].m].forEach((v,i)=>{if(v)o[i]=st[s].c});return o}
function perms(k){if(k===1)return[[0]];return perms(k-1).flatMap(p=>Array.from({length:k},(_,i)=>[...p.slice(0,i),k-1,...p.slice(i)]))}
export function printLevel(n){const r=rng('print'+n),k=[3,4,5,6][tier(n,3,8,15)],P=perms(k);
  for(;;){const ms=r.shuffle(Object.keys(MASK)).slice(0,k),cs=r.shuffle([0,1,2,3,4,5]),st=ms.map((m,i)=>({m,c:cs[i]})),sol=r.shuffle(st.map((_,i)=>i)),target=print(st,sol),key=String(target);
    if(st.some(s=>target.filter(v=>v===s.c).length<2))continue;
    if(P.filter(p=>String(print(st,p))===key).length>(n<6?2:1))continue;
    return{st,sol,target}}}
