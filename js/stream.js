import{TYPES,ROT,wide,tall}from'./levels2.js';
import{rr,text,piece,fade,TET,PANEL,INK,DIM,GOLD}from'./draw.js';
const W0=10,H0=20,COL=[0,...TYPES.map(t=>TET[t])],MAX=15;
// each type turns inside its own square box, so it spins in place
const BOX={I:[4,[[0,1],[1,1],[2,1],[3,1]]],O:[2,[[0,0],[1,0],[0,1],[1,1]]],T:[3,[[1,0],[0,1],[1,1],[2,1]]],S:[3,[[1,0],[2,0],[0,1],[1,1]]],Z:[3,[[0,0],[1,0],[1,1],[2,1]]],J:[3,[[0,0],[0,1],[1,1],[2,1]]],L:[3,[[2,0],[0,1],[1,1],[2,1]]]};
const SPIN=Object.fromEntries(TYPES.map(t=>{let[n,c]=BOX[t];const o=[];for(let i=0;i<4;i++){o.push(c);c=c.map(([x,y])=>[n-1-y,x])}return[t,o]}));
const KICK=[[0,0],[-1,0],[1,0],[0,1],[-1,1],[1,1],[0,-1],[-1,-1],[1,-1],[-2,0],[2,0],[0,-2]];
export class Stream{
  static endless=true;static speeds=MAX;static foot=['Pause','New game','Hold','Drop'];
  static title='Stream';static about='Endless falling shapes. Fill rows to clear them and keep the stack down.';
  constructor(run){this.b=Array.from({length:H0},()=>Array(W0).fill(0));this.q=[];this.hold=null;this.score=0;this.rows=0;this.speed=1;this.step=0;this.t=null;if(run)Object.assign(this,run);this.paused=true;this.over=false;this.an=null;this.spawn(this.t)}
  get run(){return this.over?null:{b:this.b,q:this.q,hold:this.hold,score:this.score,rows:this.rows,speed:this.speed,step:this.step,t:this.t}}
  get fresh(){return!this.score&&this.b.every(r=>r.every(v=>!v))}
  get message(){return this.over?`${this.score} points, ${this.rows} rows. Tap to play again`:this.paused?this.fresh?'Drag to move, tap to turn, flick down to drop':'Paused':`${this.score} points, ${this.rows} rows`}
  get can(){const on=!this.paused&&!this.over;return[!this.over,this.over||this.paused&&!this.fresh,on&&!this.held&&!this.an,on&&!this.an]}
  get foot(){return[this.paused&&!this.over?'Play':'Pause',...Stream.foot.slice(1)]}
  act(i){if(i===0)this.pause(!this.paused);else if(i===2)this.swap();else if(i===3)this.slam()}
  pause(v=true){if(this.over)return;this.paused=v;this.d=null;this.dirty=true}
  setSpeed(n){this.speed=Math.max(1,Math.min(MAX,n));this.step=0;this.dirty=true}
  get cells(){return SPIN[this.t][this.r]}
  ok(x,y,r=this.r){return SPIN[this.t][r].every(([a,b])=>x+a>=0&&x+a<W0&&y+b<H0&&(y+b<0||!this.b[y+b][x+a]))}
  fillQueue(){while(this.q.length<8){const a=[...TYPES];for(let i=6;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}this.q.push(...a)}}
  spawn(t){this.fillQueue();this.t=t||this.q.shift();this.r=0;this.x=this.t==='O'?4:3;this.y=this.t==='I'?-1:0;this.fall=0;this.rest=0;this.slack=15;if(!this.ok(this.x,this.y)){this.y--;if(!this.ok(this.x,this.y)){this.over=true;this.overAt=0}}
    if(this.d)Object.assign(this.d,{x:this.d.lx,y:this.d.ly,ox:this.x,done:true});this.dirty=true}
  shift(dx){if(this.live&&this.ok(this.x+dx,this.y)){this.x+=dx;this.touchRest();return true}return false}
  get live(){return!this.paused&&!this.over&&!this.an}
  touchRest(){if(this.rest>0&&this.slack-->0)this.rest=0}
  turn(k=1){if(!this.live)return;const r=(this.r+k+4)%4;for(const[a,b]of KICK)if(this.ok(this.x+a,this.y+b,r)){this.x+=a;this.y+=b;this.r=r;this.touchRest();if(this.d)this.d.ox+=a;return}}
  down1(){if(!this.live)return false;if(this.ok(this.x,this.y+1)){this.y++;this.fall=0;this.rest=0;return true}return false}
  slam(){if(!this.live)return;while(this.ok(this.x,this.y+1))this.y++;this.lock()}
  swap(){if(!this.live||this.held)return;const h=this.hold;this.hold=this.t;this.spawn(h);this.held=true}
  lock(){const v=TYPES.indexOf(this.t)+1,b=this.b.map(r=>[...r]);let out=false;for(const[a,c]of this.cells){if(this.y+c<0)out=true;else b[this.y+c][this.x+a]=v}this.b=b;this.held=false;this.dirty=true;if(out){this.over=true;this.overAt=0;return}
    const full=b.flatMap((r,i)=>r.every(Boolean)?[i]:[]),n=full.length;if(!n)return this.spawn();
    this.score+=[0,100,300,500,800][n]*this.speed;this.rows+=n;this.step+=n;if(this.step>=10){this.step-=10;this.speed=Math.min(MAX,this.speed+1)}
    this.an={t:0,from:b,rows:full};this.b=b.filter((_,i)=>!full.includes(i));while(this.b.length<H0)this.b.unshift(Array(W0).fill(0));this.t=null}
  advance(dt){if(this.over){this.overAt+=dt;return}if(this.paused)return;if(this.an){this.an.t+=dt/.24;if(this.an.t>=1){this.an=null;this.spawn()}return}
    if(this.ok(this.x,this.y+1)){this.rest=0;this.fall+=dt;const step=.9*.8**(this.speed-1);while(this.fall>=step&&this.ok(this.x,this.y+1)){this.fall-=step;this.y++}}else{this.fall=0;this.rest+=dt;if(this.rest>.5)this.lock()}}
  key(k){if(k==='p'||k==='Escape')this.pause(!this.paused);else if(k==='Enter'||k===' '&&this.paused){if(this.over)this.again=this.overAt>.6;else if(this.paused)this.pause(false)}else if(k==='ArrowLeft')this.shift(-1);else if(k==='ArrowRight')this.shift(1);else if(k==='ArrowDown')this.down1();else if(k==='ArrowUp'||k==='x')this.turn();else if(k==='z')this.turn(-1);else if(k===' ')this.slam();else if(k==='c'||k==='Shift')this.swap();else return false;return true}
  draw(g,W,H,dt){this.advance(dt);const top=66,s=this.s=Math.min((W-8)/W0,(H-top-6)/H0,44),X=this.X=(W-W0*s)/2,Y=this.Y=top+(H-top-6-H0*s)/2,q=Math.min(13,s*.55),a=this.an;
    // strip above the board: held piece on the left, next three on the right
    const pw=Math.max(W0*s,Math.min(W-8,300)),px=(W-pw)/2,sy=Y-top+4,cw=pw*.19,mini=(t,cx,dim)=>{if(!t)return;const c=ROT[t][0];piece(g,c,cx-wide(c)*q/2,sy+36-tall(c)*q/2,q,dim?fade(TET[t],.35,PANEL):TET[t])};
    rr(g,px,sy,cw+4,54,11);g.fillStyle=PANEL;g.fill();text(g,'Hold',px+cw/2+2,sy+11,12,DIM);mini(this.hold,px+cw/2+2,this.held);
    rr(g,px+pw-cw*3-4,sy,cw*3+4,54,11);g.fillStyle=PANEL;g.fill();text(g,'Next',px+pw-cw*1.5-2,sy+11,12,DIM);this.q.slice(0,3).forEach((t,i)=>mini(t,px+pw-cw*(2.5-i)-2));
    rr(g,X-3,Y-3,W0*s+6,H0*s+6,8);g.fillStyle='#0d0e14';g.fill();g.fillStyle='#171923';for(let x=0;x<W0;x+=2)g.fillRect(X+x*s,Y,s,H0*s);
    const dim=this.paused||this.over;(a?a.from:this.b).forEach((r,y)=>r.forEach((v,x)=>{if(!v)return;if(a&&a.rows.includes(y)){const k=s*(1-a.t);if(k>1)piece(g,[[0,0]],X+x*s+(s-k)/2,Y+y*s+(s-k)/2,k,'#fff')}else piece(g,[[0,0]],X+x*s,Y+y*s,s,dim?fade(COL[v],.4):COL[v])}));
    if(this.t&&!a){g.save();g.beginPath();g.rect(X,Y,W0*s,H0*s);g.clip();let gy=this.y;while(this.ok(this.x,gy+1))gy++;const c=TET[this.t];if(!dim&&gy>this.y)piece(g,this.cells,X+this.x*s,Y+gy*s,s,fade(c,.3));piece(g,this.cells,X+this.x*s,Y+this.y*s,s,dim?fade(c,.4):c);g.restore()}
    if(dim){const cy=Y+H0*s*.45;rr(g,W/2-s*4.2,cy-s*1.9,s*8.4,s*3.8,s*.5);g.fillStyle='#20222e';g.fill();text(g,this.over?'Game over':this.fresh?'Ready?':'Paused',W/2,cy-s*.6,Math.min(28,s*.95),this.over?GOLD:INK,700);text(g,this.over?'Tap to play again':'Tap to play',W/2,cy+s*.65,Math.min(18,s*.6),DIM)}
    return this.over?this.overAt<1:!this.paused}
  down(x,y){if(this.over){if(this.overAt>.6)this.again=true;return}if(this.paused){this.pause(false);return}this.d={x,y,lx:x,ly:y,ox:this.x,axis:null,at:performance.now(),y0:y,dn:0,done:false,moved:false}}
  move(x,y){const d=this.d;if(!d||!this.live){if(d){d.lx=x;d.ly=y}return}d.lx=x;d.ly=y;const dx=x-d.x,dy=y-d.y;if(!d.axis){if(Math.hypot(dx,dy)<9)return;d.axis=Math.abs(dx)>=Math.abs(dy)?'x':'y';d.moved=true}
    if(d.axis==='x'){const to=d.ox+Math.round(dx/(this.s*.9));while(this.x<to&&this.shift(1));while(this.x>to&&this.shift(-1));
      if(this.x!==to){d.ox=this.x;d.x=x} // against a wall: measure again from here, so reversing responds at once
      if(dy>this.s*2.2&&Math.abs(dx)<dy){d.axis='y';d.y=y;d.dn=0}}
    else if(!d.done){const n=Math.floor((y-d.y)/this.s);while(d.dn<n){d.dn++;this.down1()}}}
  up(x,y){const d=this.d;this.d=null;if(!d||!this.live)return;const ms=performance.now()-d.at;if(!d.moved&&!d.axis&&!(d.done&&ms>250))this.turn();else if(d.axis==='y'&&!d.done&&y-d.y0>28&&ms<260)this.slam()}
  cancel(){this.d=null}
  static icon(g,s){const u=s/5.2,o=u*.1;piece(g,SPIN.T[0],o+u,o,u,TET.T);piece(g,[[0,0],[1,0],[0,1],[1,1]],o,o+u*3,u,TET.O);piece(g,[[0,0],[0,1],[1,1]],o+u*2,o+u*3,u,TET.J);piece(g,[[0,0],[1,0],[1,1]],o+u*3,o+u*3,u,TET.S)}
}
