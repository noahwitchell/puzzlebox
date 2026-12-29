import{FILL,deal,fits,spots,stamp}from'./levels3.js';
import{wide,tall}from'./levels2.js';
import{rr,text,piece,fade,TET,PANEL,GOLD}from'./draw.js';
const COL=[0,...Object.values(TET)],colorOf=i=>1+i%7;
export class Fill{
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
