import{worthLevel,worthLines,worthStep,worthOk}from'./levels3.js';
import{rr,text,token,desk,keys,drawKeys,hitKey,PAL,PANEL,INK,DIM,GOLD}from'./draw.js';
const NAMES=[1,2,3,4,5,6,7,8,9,'Clear'];
export class Worth{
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
