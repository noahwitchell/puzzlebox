import{dialsLevel,ring,twist}from'./levels2.js';
import{split,text,token,PAL,DIM,GOLD,PANEL,LINE}from'./draw.js';
const A=Math.PI/2;
export class Dials{
  static title='Dials';static about='Turn overlapping wheels to put every shape back in its place.';
  constructor(n){this.L=dialsLevel(n);this.reset()}
  reset(){this.s=this.L.start;this.path=this.L.path;this.hist=[];this.off=null;this.d=null}
  get message(){const n=this.hist.length;return n?`${n} turn${n===1?'':'s'} so far. It can be done in ${this.L.k}`:'Tap a wheel to turn it, or drag it around'}
  get canUndo(){return this.hist.length>0}
  get solved(){return!this.d&&!this.off&&String(this.s)===String(this.L.target)}
  undo(){const h=this.hist.pop();this.s=h.s;this.path=h.path;this.off=null}
  turn(d,q,a=0){q=((q%4)+4)%4;if(!q){this.off={d,a};return}this.hist.push({s:this.s,path:this.path});this.s=twist(this.L,this.s,d,q);
    const[h,...rest]=this.path;if(h&&h.d===d){const m=((h.q-q)%4+4)%4;this.path=m?[{d,q:m},...rest]:rest}else this.path=[{d,q:-q},...this.path]} // path = the turns that still solve it
  hint(){const h=this.path[0];if(!h)return;const q=((h.q%4)+4)%4,n=q===3?-1:q;this.turn(h.d,q);this.off={d:h.d,a:-n*A}}
  mid(d){const m=this.L.w-1;return[this.X+(d%m+.5)*this.u,this.Y+((d/m|0)+.5)*this.u]}
  draw(g,W,H,dt,dpr,won){const{w,h,target}=this.L,p=split(W,H,0),big=Math.max(w,h),u=this.u=p.main.s/(big+.1),X=this.X=p.main.x+p.main.s/2-(w-1)*u/2,Y=this.Y=p.main.y+p.main.s/2-(h-1)*u/2;let busy=false;
    const ru=p.ref.s/big,rx=p.ref.x+p.ref.s/2-(w-1)*ru/2,ry=p.ref.y+p.ref.s/2-(h-1)*ru/2;text(g,'Make this',p.ref.x+p.ref.s/2,ry-ru*.3-14,14,DIM);
    target.forEach((c,i)=>{g.fillStyle=PAL[c];token(g,c,rx+(i%w)*ru,ry+(i/w|0)*ru,ru*.26)});
    const o=this.off;if(o){const k=Math.min(1,dt*13);o.a-=o.a*k;busy=true;if(Math.abs(o.a)<.02)this.off=null}
    const live=this.d?{d:this.d.d,a:this.d.a}:this.off,nd=(w-1)*(h-1),R=u*.707;
    for(let d=0;d<nd;d++){const[x,y]=this.mid(d),on=live&&live.d===d;g.beginPath();g.arc(x,y,R,0,7);g.fillStyle=on?'rgba(90,96,130,.5)':'rgba(64,68,92,.38)';g.fill();g.lineWidth=2;g.strokeStyle=won?GOLD:on?'#fff':LINE;g.stroke();g.beginPath();g.arc(x,y,u*.05,0,7);g.fillStyle=on?'#fff':DIM;g.fill()}
    const mv=live?ring(this.L,live.d):[];
    this.s.forEach((c,i)=>{let x=X+(i%w)*u,y=Y+(i/w|0)*u;if(mv.includes(i)){const[cx,cy]=this.mid(live.d),a=live.a,dx=x-cx,dy=y-cy;x=cx+dx*Math.cos(a)-dy*Math.sin(a);y=cy+dx*Math.sin(a)+dy*Math.cos(a)}
      g.beginPath();g.arc(x,y,u*.27,0,7);g.fillStyle='#14151d';g.fill();g.fillStyle=PAL[c];token(g,c,x,y,u*.19)});
    return busy}
  down(x,y){const nd=(this.L.w-1)*(this.L.h-1);let best=-1,bd=this.u*.95;for(let d=0;d<nd;d++){const[a,b]=this.mid(d),q=Math.hypot(x-a,y-b);if(q<bd){bd=q;best=d}}if(best<0)return;
    const[a,b]=this.mid(best);this.off=null;this.d={d:best,x,y,a:0,last:Math.atan2(y-b,x-a),moved:false}}
  move(x,y){const d=this.d;if(!d)return;if(!d.moved&&Math.hypot(x-d.x,y-d.y)<8)return;const[a,b]=this.mid(d.d),t=Math.atan2(y-b,x-a);if(!d.moved){d.moved=true;d.last=t;return}let e=t-d.last;if(e>Math.PI)e-=2*Math.PI;if(e<-Math.PI)e+=2*Math.PI;d.a+=e;d.last=t}
  up(){const d=this.d;this.d=null;if(!d)return;const q=d.moved?Math.round(d.a/A):1,a=d.a-q*A;this.turn(d.d,q,a);this.off={d:d.d,a}}
  cancel(){this.d=null}
  static icon(g,s){const u=s*.3,X=s*.2,Y=s*.35;for(const x of[.5,1.5]){g.beginPath();g.arc(X+x*u,Y+u/2,u*.707,0,7);g.fillStyle='rgba(90,96,130,.4)';g.fill();g.lineWidth=1.5;g.strokeStyle='#5b607c';g.stroke()}[0,3,0,3,0,3].forEach((c,i)=>{g.fillStyle=PAL[c];token(g,c,X+(i%3)*u,Y+(i/3|0)*u,u*.21)})}
}
