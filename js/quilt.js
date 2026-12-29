import{quiltLevel,quiltStep,quiltBad,quiltOk}from'./levels3.js';
import{rr,text,piece,fade,desk,keys,drawKeys,hitKey,PAL,PANEL,INK,GOLD}from'./draw.js';
export class Quilt{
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
