import{printLevel,print,MASK,G}from'./levels2.js';
import{split,text,rr,fade,INKS,DIM,GOLD,PANEL}from'./draw.js';
function cells(g,m,x,y,s,col){const u=s/G;m.forEach((v,i)=>{if(v===false||v===-1)return;g.fillStyle=col||INKS[v];const a=x+(i%G)*u,b=y+(i/G|0)*u;g.fillRect(a,b,u+.6,u+.6)})}
function paper(g,x,y,s,draw){g.save();rr(g,x,y,s,s,6);g.fillStyle='#0d0e14';g.fill();g.clip();draw();g.restore()}
export class Overprint{
  static title='Overprint';static about='Stamp the shapes in the right order. Later ones cover earlier ones.';
  constructor(n){this.L=printLevel(n);this.reset()}
  reset(){this.o=[];this.hist=[];this.pop=null}
  get message(){const n=this.o.length,k=this.L.st.length;return n===k?'Not quite. Tap a stamp to lift it off':n?`${n} of ${k} stamped. Tap one again to lift it off`:'Tap the stamps in order, bottom layer first'}
  get canUndo(){return this.hist.length>0}
  get solved(){return this.o.length===this.L.st.length&&String(print(this.L.st,this.o))===String(this.L.target)}
  undo(){this.o=this.hist.pop();this.pop=null}
  tap(i){this.hist.push(this.o);if(this.o.includes(i)){this.o=this.o.filter(v=>v!==i);this.pop=null}else{this.o=[...this.o,i];this.pop={i,t:0}}}
  hint(){const S=this.L.sol;let k=0;while(k<this.o.length&&this.o[k]===S[k])k++;if(k===S.length)return;this.hist.push(this.o);this.o=S.slice(0,k+1);this.pop={i:S[k],t:0}}
  draw(g,W,H,dt,dpr,won){const strip=78,p=split(W,H,strip),{st,target}=this.L,n=st.length,m=p.main,cw=Math.min(68,(m.s+8)/n);let busy=false;
    text(g,'Make this',p.ref.x+p.ref.s/2,p.ref.y-12,14,DIM);paper(g,p.ref.x,p.ref.y,p.ref.s,()=>cells(g,target,p.ref.x,p.ref.y,p.ref.s));
    text(g,'Your print',m.x+m.s/2,m.y-12,14,DIM);const q=this.pop;
    paper(g,m.x,m.y,m.s,()=>{cells(g,print(st,q?this.o.filter(i=>i!==q.i):this.o),m.x,m.y,m.s);
      if(q){q.t+=dt*5.5;const e=Math.min(1,q.t),k=1.25-.25*e;g.save();g.globalAlpha=e;g.translate(m.x+m.s/2,m.y+m.s/2);g.scale(k,k);g.translate(-m.s/2,-m.s/2);cells(g,MASK[st[q.i].m],0,0,m.s,INKS[st[q.i].c]);g.restore();busy=true;if(e>=1)this.pop=null}});
    this.slots=st.map((s,i)=>{const x=m.x+m.s/2+(i-n/2)*cw+2,y=m.y+m.s+12,w=cw-4,k=this.o.indexOf(i),z=Math.min(w-12,36);rr(g,x,y,w,strip-14,10);g.fillStyle=PANEL;g.fill();
      cells(g,MASK[s.m],x+(w-z)/2,y+6,z,k<0?INKS[s.c]:fade(INKS[s.c],.3,PANEL));if(k>=0)text(g,k+1,x+w/2,y+strip-26,15,'#fff',700);return{x,y,w,h:strip-14}});
    if(won){rr(g,m.x-3,m.y-3,m.s+6,m.s+6,9);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}
    return busy}
  down(x,y){this.d=this.slots.findIndex(s=>x>=s.x-2&&x<=s.x+s.w+2&&y>=s.y-6&&y<=s.y+s.h+6)}
  move(){}
  up(){if(this.d>=0)this.tap(this.d);this.d=-1}
  cancel(){this.d=-1}
  static icon(g,s){paper(g,4,4,s-8,()=>{for(const[m,c]of[['tl',3],['rowB',1],['ex',0]])cells(g,MASK[m],4,4,s-8,INKS[c])})}
}
