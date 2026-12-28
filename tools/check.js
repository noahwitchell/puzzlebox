import*as L from'../js/levels.js';
import*as K from'../js/levels2.js';
let bad=0;const N=60,slow={};
const run=(name,f)=>{let max=0;for(let n=1;n<=N;n++){const t=performance.now();const e=f(n);max=Math.max(max,performance.now()-t);if(e){bad++;console.log(name,n,e)}}console.log(name,N,'levels, slowest',max.toFixed(0)+'ms')};
run('gobo',n=>{const v=L.goboLevel(n);return!L.goboSolved(v.sol,v.target)?'unsolvable':L.goboSolved(v.start,v.target)?'starts solved':''});
run('fold',n=>{const v=L.foldLevel(n),s=L.solveFold(v.sheet,v.target,v.k);if(!s||s.length!==v.k)return'par wrong';let m=v.sheet;for(const f of s)m=L.fold(m,f);return L.same(m,v.target)?'':'replay fails'});
run('thread',n=>{const v=L.threadLevel(n);return L.threadOk(v,v.sol)?'':'unsolvable'});
run('carve',n=>{const v=L.carveLevel(n);return L.carveOk(v,v.sol)&&Math.max(...v.num)<=9?'':'unsolvable'});
run('drop',n=>{const v=K.dropLevel(n);let b=v.board;if(b.some(r=>r.every(Boolean)))return'starts with a full row';for(const s of v.sol){const d=K.drop(b,K.ROT[s.t][s.rot],s.x,1);if(!d)return'no room';b=d.board}return K.empty(b)?'':'does not clear'});
run('pack',n=>{const v=K.packLevel(n);return K.packOk(v,v.sol)?'':'unsolvable'});
run('dials',n=>{const v=K.dialsLevel(n);let s=v.start;if(String(s)===String(v.target))return'starts solved';for(const m of v.path)s=K.twist(v,s,m.d,m.q);return String(s)===String(v.target)?'':'unsolvable'});
run('print',n=>{const v=K.printLevel(n);return String(K.print(v.st,v.sol))===String(v.target)?'':'unsolvable'});
// Four quarter turns of every shape land back where they started
for(const s in L.SHAPES)for(const z of[3,4,5]){const a=L.light([{shape:s,s:z,c:1,x:0,y:0,rot:0}]),b=L.light([{shape:s,s:z,c:1,x:0,y:0,rot:L.SHAPES[s].turns%4}]);if(L.diff(a,b)>=60){bad++;console.log(s,z,'turn count wrong')}}
console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
