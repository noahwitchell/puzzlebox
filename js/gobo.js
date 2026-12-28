import{WALL,SHAPES,goboLevel,goboSolved,hitLamp}from'./levels.js';
import{split,text,rr,ease,DIM,GOLD,PANEL}from'./draw.js';
const RGB={1:'rgb(255,64,52)',2:'rgb(44,214,96)',4:'rgb(56,96,255)'};
const off=document.createElement('canvas'),glow=document.createElement('canvas');glow.width=glow.height=20;
function path(g,shape){g.beginPath();const T=1/3,P=a=>{a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()};
  ({circle(){g.arc(0,0,1,0,7)},ring(){g.arc(0,0,1,0,2*Math.PI);g.moveTo(.5,0);g.arc(0,0,.5,0,2*Math.PI,true)},
    cross(){P([[-T,-1],[T,-1],[T,-T],[1,-T],[1,T],[T,T],[T,1],[-T,1],[-T,T],[-1,T],[-1,-T],[-T,-T]])},
    star(){const h=Math.PI/2;g.moveTo(1,0);g.arc(1,1,1,-h,-2*h,true);g.arc(-1,1,1,0,-h,true);g.arc(-1,-1,1,h,0,true);g.arc(1,-1,1,2*h,h,true);g.closePath()},
    bar(){g.rect(-1,-T,2,2*T)},half(){g.arc(0,0,1,Math.PI,0);g.closePath()},tri(){P([[-1,-1],[1,1],[-1,1]])},
    quarter(){g.moveTo(-1,1);g.arc(-1,1,2,-Math.PI/2,0);g.closePath()},ell(){P([[-1,-1],[-T,-1],[-T,T],[1,T],[1,1],[-1,1]])}})[shape]()}
function place(g,l,u){const s=l.s*u/2,v=l.v||l;g.translate(v.x*u+s,v.y*u+s);g.rotate((l.a??l.rot)*Math.PI/2);g.scale(s,s);path(g,l.shape)}
export function wall(g,lamps,x,y,size,dpr=1){const u=size/WALL,n=Math.ceil(size*dpr);
  g.save();rr(g,x,y,size,size,6);g.fillStyle='#0b0c12';g.fill();g.clip();
  off.width=off.height=n;const o=off.getContext('2d'),k=n/size;
  for(const c of[1,2,4]){if(!lamps.some(l=>l.c===c))continue;o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,n,n);
    for(const l of[...lamps.filter(l=>l.c===c),...lamps.filter(l=>!l.c)]){o.save();o.scale(k,k);o.globalCompositeOperation=l.c?'source-over':'destination-out';o.fillStyle=RGB[c];place(o,l,u);o.fill();o.restore()}
    const b=glow.getContext('2d');b.clearRect(0,0,20,20);b.drawImage(off,0,0,20,20);
    g.globalCompositeOperation='lighter';g.drawImage(off,x,y,size,size);g.globalAlpha=.16;g.drawImage(glow,x,y,size,size);g.globalAlpha=1}
  g.globalCompositeOperation='source-over';
  for(let j=1;j<WALL;j++)for(let i=1;i<WALL;i++){g.fillStyle='rgba(150,155,180,.42)';g.fillRect(x+i*u-.75,y+j*u-.75,1.5,1.5)}
  g.restore()}
function outline(g,l,x,y,u,sel){g.save();g.translate(x,y);const s=l.s*u/2;place(g,l,u);g.lineWidth=(sel?2.5:1.25)/s;g.strokeStyle=sel?'#fff':'rgba(255,255,255,.5)';if(!l.c)g.setLineDash([6/s,5/s]);g.stroke();g.restore()}

export class Gobo{
  static title='Gobo';static about='Move and turn colored lights until your wall matches the picture.';
  constructor(n){this.L=goboLevel(n);this.reset()}
  reset(){this.lamps=this.L.start.map(l=>({...l,v:{x:l.x,y:l.y},a:l.rot}));this.sel=0;this.hist=[]}
  get message(){return this.lamps.some(l=>!l.c)&&this.sel>=0&&!this.lamps[this.sel].c?'Dashed shape blocks light. Drag to move, tap to turn':'Drag to move, tap to turn'}
  get solved(){return!this.drag&&goboSolved(this.lamps,this.L.target)}
  get canUndo(){return this.hist.length>0}
  snap(){return this.lamps.map(l=>({x:l.x,y:l.y,rot:l.rot}))}
  undo(){this.hist.pop().forEach((s,i)=>Object.assign(this.lamps[i],s))}
  hint(){const i=this.lamps.findIndex((l,i)=>{const s=this.L.sol[i];return l.x!==s.x||l.y!==s.y||l.rot!==s.rot});if(i<0)return;
    this.hist.push(this.snap());const{x,y,rot}=this.L.sol[i];Object.assign(this.lamps[i],{x,y,rot});this.sel=i}
  turn(i){const l=this.lamps[i];if(SHAPES[l.shape].turns===1)return;this.hist.push(this.snap());l.rot=(l.rot+1)%SHAPES[l.shape].turns;}
  layout(W,H){const strip=64,p=split(W,H,strip+10),n=this.lamps.length,cw=Math.min(64,p.main.s/n-6);
    p.chips=this.lamps.map((_,i)=>({x:p.main.x+p.main.s/2+(i-n/2)*(cw+6)+3,y:p.main.y+p.main.s+10,w:cw,h:strip-8}));return p}
  draw(g,W,H,dt,dpr,won){const p=this.p=this.layout(W,H),u=p.main.s/WALL;let busy=false;
    this.lamps.forEach((l,i)=>{const k=Math.min(1,dt*18);if(!(this.drag&&this.drag.i===i&&this.drag.moved)){for(const a of['x','y']){const d=l[a]-l.v[a];if(Math.abs(d)>.004){l.v[a]+=d*k;busy=true}else l.v[a]=l[a]}}
      const t=SHAPES[l.shape].turns;let d=((l.rot-l.a)%t+t)%t;if(d>t/2&&t>2)d-=t;if(Math.abs(d)>.004){l.a+=d*k;busy=true}else l.a=l.rot});
    text(g,'Make this',p.ref.x+p.ref.s/2,p.ref.y-12,14,DIM);wall(g,this.L.sol,p.ref.x,p.ref.y,p.ref.s,dpr);
    text(g,'Your wall',p.main.x+p.main.s/2,p.main.y-12,14,DIM);wall(g,this.lamps,p.main.x,p.main.y,p.main.s,dpr);
    if(!won){g.save();g.beginPath();g.rect(p.main.x-2,p.main.y-2,p.main.s+4,p.main.s+4);g.clip();
      this.lamps.forEach((l,i)=>{if(i===this.sel||!l.c)outline(g,l,p.main.x,p.main.y,u,i===this.sel)});g.restore()}
    else{rr(g,p.main.x-3,p.main.y-3,p.main.s+6,p.main.s+6,9);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}
    p.chips.forEach((c,i)=>{const l=this.lamps[i];rr(g,c.x,c.y,c.w,c.h,12);g.fillStyle=PANEL;g.fill();if(i===this.sel&&!won){g.lineWidth=2;g.strokeStyle='#fff';g.stroke()}
      g.save();g.translate(c.x+c.w/2,c.y+c.h/2);g.rotate(l.a*Math.PI/2);const s=Math.min(c.w,c.h)*.3;g.scale(s,s);path(g,l.shape);
      if(l.c){g.fillStyle=RGB[l.c];g.fill()}else{g.lineWidth=2/s;g.setLineDash([4/s,3/s]);g.strokeStyle='#fff';g.stroke()}g.restore()});
    return busy}
  down(x,y){const p=this.p,c=p.chips.findIndex(c=>x>=c.x-3&&x<=c.x+c.w+3&&y>=c.y-4&&y<=c.y+c.h+4);
    if(c>=0){if(this.sel===c)this.turn(c);this.sel=c;return}
    const u=p.main.s/WALL,wx=(x-p.main.x)/u,wy=(y-p.main.y)/u;if(wx<-.3||wy<-.3||wx>WALL+.3||wy>WALL+.3)return;
    const near=l=>[[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]].some(([a,b])=>hitLamp(l,wx+a,wy+b));
    let i=this.sel>=0&&near(this.lamps[this.sel])?this.sel:-1;if(i<0)for(let j=this.lamps.length-1;j>=0;j--)if(near(this.lamps[j])){i=j;break}
    if(i<0)return;this.sel=i;const l=this.lamps[i];this.drag={i,x,y,wx,wy,ox:l.x,oy:l.y,from:this.snap(),moved:false}}
  move(x,y){const d=this.drag;if(!d)return;if(!d.moved&&Math.hypot(x-d.x,y-d.y)<8)return;d.moved=true;const u=this.p.main.s/WALL,l=this.lamps[d.i],cl=v=>Math.max(0,Math.min(WALL-l.s,v));
    l.v.x=cl(d.ox+(x-d.x)/u);l.v.y=cl(d.oy+(y-d.y)/u);l.x=Math.round(l.v.x);l.y=Math.round(l.v.y)}
  up(){const d=this.drag;this.drag=null;if(!d)return;const l=this.lamps[d.i];if(!d.moved)this.turn(d.i);else if(l.x!==d.ox||l.y!==d.oy)this.hist.push(d.from)}
  cancel(){const d=this.drag;this.drag=null;if(d){this.lamps[d.i].x=d.ox;this.lamps[d.i].y=d.oy}}
  static icon(g,s){wall(g,[{shape:'circle',s:5,c:1,x:0,y:0,rot:0},{shape:'tri',s:5,c:2,x:3,y:2,rot:0},{shape:'ring',s:5,c:4,x:1,y:3,rot:0}],0,0,s,2)}
}
