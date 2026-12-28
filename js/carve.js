import{carveLevel,carveOk,boxSum,cells}from'./levels.js';
import{rr,text,PAL,PANEL,INK,GOLD}from'./draw.js';
const hit=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h,eq=(a,b)=>a.x===b.x&&a.y===b.y&&a.w===b.w&&a.h===b.h;
export class Carve{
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
  static icon(g,s){const k=s/3.2,o=(s-3*k)/2;for(const[x,y,w,h,c]of[[0,0,2,1,3],[2,0,1,2,1],[0,1,1,2,0],[1,1,1,1,-1],[1,2,2,1,2]]){rr(g,o+x*k+1,o+y*k+1,w*k-2,h*k-2,k*.18);g.fillStyle=c<0?PANEL:PAL[c];g.fill()}[7,3,4,8,2,6,2,1,9].forEach((n,i)=>text(g,n,o+(i%3+.5)*k,o+((i/3|0)+.5)*k,k*.45,i===4?INK:'#191a22',700))}
}
