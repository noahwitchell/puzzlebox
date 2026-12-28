import{packLevel,packCells,packOk,ROT,wide,tall}from'./levels2.js';
import{rr,piece,fade,TET,PANEL,GOLD}from'./draw.js';
export class Pack{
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
  static icon(g,s){const u=s/4.6,o=u*.3;piece(g,ROT.L[2],o,o,u,TET.L);piece(g,ROT.O[0],o+u,o+u,u,TET.O);piece(g,ROT.I[1],o+u*3,o,u,TET.I);piece(g,ROT.I[0].slice(0,3),o,o+u*3,u,TET.Z);}
}
