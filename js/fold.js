import{foldLevel,fold,folds,same,solveFold}from'./levels.js';
import{split,text,rr,ease,INK,DIM,GOLD}from'./draw.js';
const heat=v=>{const t=Math.min(1,((v-1)/34)**.6);return`hsl(${205-t*195} ${56+t*30}% ${62+t*2}%)`};
function cell(g,v,x,y,s,alpha=1){g.globalAlpha=alpha;rr(g,x+1.5,y+1.5,s-3,s-3,s*.12);g.fillStyle=heat(v);g.fill();text(g,v,x+s/2,y+s/2,s*.44,'#14151d',700);g.globalAlpha=1}
function sheet(g,m,cx,cy,s,skip){const w=m[0].length,h=m.length,x=cx-w*s/2,y=cy-h*s/2;m.forEach((r,j)=>r.forEach((v,i)=>{if(!skip||!skip(i,j))cell(g,v,x+i*s,y+j*s,s)}))}
export class Fold{
  static title='Fold';static about='Fold the sheet so stacked numbers add up to the target.';
  constructor(n){this.L=foldLevel(n);this.reset()}
  reset(){this.m=this.L.sheet;this.hist=[];this.an=null;this.live=null}
  get message(){const k=this.L.k,n=this.hist.length;return n>=k?this.an?'Last fold':'No folds left. Undo and try another way':n?`${k-n} fold${k-n===1?'':'s'} left`:`Swipe across a line to fold. You have ${k} folds`}
  get canUndo(){return this.hist.length>0}
  get solved(){return!this.an&&same(this.m,this.L.target)}
  undo(){this.an=null;this.m=this.hist.pop()}
  hint(){for(;;){const s=solveFold(this.m,this.L.target,this.L.k-this.hist.length);if(s){if(s.length)this.apply(s[0]);return}if(!this.hist.length)return;this.undo()}}
  apply(f,from=0){this.an={f,t:from,m:this.m};this.hist.push(this.m);this.m=fold(this.m,f)}
  draw(g,W,H,dt,dpr,won){const p=this.p=split(W,H,0),L=this.L,big=Math.max(L.sheet.length,L.sheet[0].length),s=this.s=p.main.s/big,cx=p.main.x+p.main.s/2,cy=p.main.y+p.main.s/2;
    const ts=Math.min(p.ref.s/big*1.25,p.ref.s/Math.max(L.target.length,L.target[0].length));
    text(g,'Make this',p.ref.x+p.ref.s/2,p.ref.y+p.ref.s/2-L.target.length*ts/2-14,14,DIM);sheet(g,L.target,p.ref.x+p.ref.s/2,p.ref.y+p.ref.s/2,ts);
    let busy=false,a=this.an;
    if(a){a.t+=dt*3.4;busy=true;if(a.t>=1){this.an=a=null}}
    if(a)this.flap(g,a.m,a.f,a.t,cx,cy,s);
    else if(this.live)this.flap(g,this.m,this.live.f,this.live.t,cx,cy,s);
    else{sheet(g,this.m,cx,cy,s);if(won){const w=this.m[0].length*s,h=this.m.length*s;rr(g,cx-w/2-4,cy-h/2-4,w+8,h+8,s*.14);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}}
    return busy}
  flap(g,m,f,t,cx,cy,s){const v=f.axis==='v',w=m[0].length,h=m.length,q=fold(m,f),x=cx-w*s/2,y=cy-h*s/2,e=t<0?0:t;
    const moving=(i,j)=>{const k=v?i:j;return f.dir>0?k<f.at:k>=f.at};
    // after the fold the result recentres, so slide the whole sheet as it closes
    const len=(v?w:h),fin=(v?q[0].length:q.length),lo=f.dir>0?f.at:f.at-fin,slide=((len-fin)/2-lo)*s*ease(e);
    g.save();v?g.translate(slide,0):g.translate(0,slide);sheet(g,m,cx,cy,s,moving);
    const k=Math.cos(e*Math.PI),c=v?x+f.at*s:y+f.at*s;g.save();
    if(v){g.translate(c,0);g.scale(k||.001,1);g.translate(-c,0)}else{g.translate(0,c);g.scale(1,k||.001);g.translate(0,-c)}
    m.forEach((r,j)=>r.forEach((n,i)=>{if(!moving(i,j))return;const X=x+i*s,Y=y+j*s;if(k>=0)cell(g,n,X,Y,s);else{rr(g,X+1.5,Y+1.5,s-3,s-3,s*.12);g.fillStyle='#e9e4d6';g.fill()}
      if(k>0&&k<1){rr(g,X+1.5,Y+1.5,s-3,s-3,s*.12);g.fillStyle=`rgba(0,0,0,${(1-k)*.45})`;g.fill()}}));g.restore();
    g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();if(v){g.moveTo(c,y-6);g.lineTo(c,y+h*s+6)}else{g.moveTo(x-6,c);g.lineTo(x+w*s+6,c)}g.stroke();g.restore()}
  down(x,y){if(this.an||this.hist.length>=this.L.k)return;this.drag={x,y}}
  move(x,y){const d=this.drag;if(!d)return;const dx=x-d.x,dy=y-d.y,far=Math.max(Math.abs(dx),Math.abs(dy));if(far<8){this.live=null;return}
    const v=Math.abs(dx)>Math.abs(dy),m=this.m,n=v?m[0].length:m.length;if(n<2){this.live=null;return}
    const c=v?this.p.main.x+this.p.main.s/2:this.p.main.y+this.p.main.s/2,pos=((v?d.x:d.y)-c)/this.s+n/2,dir=(v?dx:dy)>0?1:-1;
    const at=Math.max(1,Math.min(n-1,dir>0?Math.floor(pos)+1:Math.ceil(pos)-1));
    this.live={f:{axis:v?'v':'h',at,dir},t:Math.min(.92,(far-8)/(this.s*1.9))}}
  up(){const l=this.live;this.drag=this.live=null;if(l&&l.t>.22)this.apply(l.f,l.t)}
  cancel(){this.drag=this.live=null}
  static icon(g,s){const k=s/2.3;sheet(g,[[2,5],[9,14]],s/2,s/2,k)}
}
