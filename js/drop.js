import{dropLevel,drop,landing,empty,ROT,wide,tall}from'./levels2.js';
import{rr,text,piece,fade,TET,PANEL,DIM,GOLD}from'./draw.js';
const COL=[0,...Object.values(TET),'#5b5f78'],KEYS=Object.keys(TET);
export class Drop{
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
