import*as L from'../js/levels.js';
import*as K from'../js/levels2.js';
import*as Q from'../js/levels3.js';
import{Stream}from'../js/stream.js';
import{Fill}from'../js/fill.js';
let bad=0;
const only=process.argv[2]?.split(','),run=(name,f,N=60)=>{if(only&&!only.includes(name))return;let max=0;for(let n=1;n<=N;n++){const t=performance.now();const e=f(n);max=Math.max(max,performance.now()-t);if(e){bad++;console.log(name,n,e)}}console.log(name,N,'runs, slowest',max.toFixed(0)+'ms')};
run('gobo',n=>{const v=L.goboLevel(n);return!L.goboSolved(v.sol,v.target)?'unsolvable':L.goboSolved(v.start,v.target)?'starts solved':''});
run('thread',n=>{const v=L.threadLevel(n);return L.threadOk(v,v.sol)?'':'unsolvable'});
run('carve',n=>{const v=L.carveLevel(n);return L.carveOk(v,v.sol)&&Math.max(...v.num)<=9?'':'unsolvable'});
run('drop',n=>{const v=K.dropLevel(n);let b=v.board;if(b.some(r=>r.every(Boolean)))return'starts with a full row';for(const s of v.sol){const d=K.drop(b,K.ROT[s.t][s.rot],s.x,1);if(!d)return'no room';b=d.board}return K.empty(b)?'':'does not clear'});
run('pack',n=>{const v=K.packLevel(n);return K.packOk(v,v.sol)?'':'unsolvable'});
run('dials',n=>{const v=K.dialsLevel(n);let s=v.start;if(String(s)===String(v.target))return'starts solved';for(const m of v.path)s=K.twist(v,s,m.d,m.q);return String(s)===String(v.target)?'':'unsolvable'});
run('print',n=>{const v=K.printLevel(n);return String(K.print(v.st,v.sol))===String(v.target)?'':'unsolvable'});
// number puzzles: solved with the same one-step deductions the hint button uses, checked against the answer
run('strike',n=>{const v=Q.strikeLevel(n),m=v.num.map(()=>0);let s;while(s=Q.strikeStep(v,m))for(const[c,k]of s)m[c]=k;return String(m)===String(v.sol)?'':'needs a guess'});
run('worth',n=>{const v=Q.worthLevel(n),x=Array(v.k).fill(0);let s;while(s=Q.worthStep(v,x))x[s.t]=s.v;return String(x)===String(v.sol)&&Q.worthOk(v,x)?'':'needs a guess'});
run('quilt',n=>{const v=Q.quiltLevel(n),x=v.sol.map((s,i)=>v.patch[v.of[i]].length===1?s:0);let s;while(s=Q.quiltStep(v,x))x[s[0]]=s[1];return String(x)===String(v.sol)&&Q.quiltOk(v,x)?'':'needs a guess'});
// Stream: a simple bot plays through the real controls while we count every block
run('stream',()=>{const G=new Stream(),W=10;G.pause(false);let pieces=0;
  const cost=b=>{let holes=0,rough=0,prev=null,sum=0;for(let x=0;x<W;x++){let y=0;while(y<20&&!b[y][x])y++;for(let k=y;k<20;k++)if(!b[k][x])holes++;const h=20-y;sum+=h;if(prev!=null)rough+=Math.abs(h-prev);prev=h}return holes*7+rough*1.4+sum};
  while(pieces<150&&!G.over){let best=null;for(let r=0;r<4;r++)for(let x=-2;x<W;x++){if(!G.ok(x,G.y,r))continue;let y=G.y;const save=G.r;G.r=r;while(G.ok(x,y+1))y++;const b=G.b.map(q=>[...q]);for(const[a,c]of G.cells)if(y+c>=0)b[y+c][x+a]=1;G.r=save;const left=b.filter(q=>!q.every(Boolean));while(left.length<20)left.unshift(Array(W).fill(0));const k=cost(left);if(!best||k<best.k)best={k,r,x}}
    if(pieces%11===5&&!G.held)G.swap();else{for(let i=0;i<4&&G.r!==best.r;i++)G.turn();while(G.x<best.x&&G.shift(1));while(G.x>best.x&&G.shift(-1));G.slam();pieces++}
    for(let i=0;i<20&&G.an;i++)G.advance(.05);
    const n=G.b.flat().filter(Boolean).length;if(!G.over&&n!==pieces*4-G.rows*10)return`lost count: ${n} blocks`;if(pieces===60){const c=new Stream(JSON.parse(JSON.stringify(G.run)));if(String(c.b)!==String(G.b)||c.t!==G.t||c.score!==G.score)return'does not resume'}}
  return pieces<150?`bot died at ${pieces}`:''},10);
// Stream left alone: gravity must stack pieces and end the game
run('gravity',()=>{const G=new Stream();G.pause(false);let t=0;while(!G.over&&t<400){G.advance(.05);t+=.05}return G.over?'':'never ends'},5);
// Fill: every deal must be placeable in some order (searched separately here), and undo must restore exactly. The bot may lose; that is allowed.
const can=(b,l)=>{let n=2e5;const go=(b,l)=>!l.length||l.some((i,k)=>Q.spots(b,Q.FILL[i]).some(([x,y])=>--n>0&&go(Q.stamp(b,Q.FILL[i],x,y,1).board,l.filter((_,j)=>j!==k))));return go(b,l)};
run('fill',()=>{const G=new Fill();for(let k=0;k<120&&!G.over;k++){if(!G.t.includes(null)&&!can(G.b,G.t))return'a deal cannot be placed';const o=[];G.t.forEach((i,j)=>{if(i!=null)for(const[x,y]of Q.spots(G.b,Q.FILL[i])){const r=Q.stamp(G.b,Q.FILL[i],x,y,1);let e=0;r.board.forEach((v,p)=>{if(!v)for(const[d,z]of[[1,p%8<7],[8,p<56]])if(z&&r.board[p+d])e++});o.push([e-r.lines*20,j,x,y])}});o.sort((a,b)=>a[0]-b[0]);const was=JSON.stringify(G.run);G.place(...o[0].slice(1));if(k%7===0){G.act(0);if(JSON.stringify(G.run)!==was)return'undo is wrong';G.place(...o[0].slice(1))}}return''},20);
// Four quarter turns of every shape land back where they started
for(const s in L.SHAPES)for(const z of[3,4,5]){const a=L.light([{shape:s,s:z,c:1,x:0,y:0,rot:0}]),b=L.light([{shape:s,s:z,c:1,x:0,y:0,rot:L.SHAPES[s].turns%4}]);if(L.diff(a,b)>=60){bad++;console.log(s,z,'turn count wrong')}}
console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
