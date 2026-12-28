import{threadLevel,threadOk,linked,adj}from'./levels.js';
import{token,rr,PAL,GOLD,PANEL}from'./draw.js';
export class Thread{
  static title='Thread';static about='Draw one line through every tile. Each step must share a shape or a color.';
  constructor(n){this.L=threadLevel(n);this.reset()}
  reset(){this.p=[];this.bad=null;this.hist=[]}
  get message(){return this.p.length?`${this.p.length} of ${this.L.tiles.length} tiles`:'Start anywhere. Each step shares a shape or a color'}
  get canUndo(){return this.hist.length>0}
  get solved(){return!this.on&&threadOk(this.L,this.p)}
  undo(){this.p=this.hist.pop()}
  hint(){const S=this.L.sol;let k=0;while(k<this.p.length&&this.p[k]===S[k])k++;this.hist.push([...this.p]);this.p=S.slice(0,Math.min(S.length,k+2))}
  draw(g,W,H,dt,dpr,won){const{w,h,tiles}=this.L,s=this.s=Math.min((W-8)/w,(H-20)/h,130),x0=this.x=(W-w*s)/2,y0=this.y=(H-h*s)/2,at=i=>[x0+(i%w+.5)*s,y0+((i/w|0)+.5)*s];
    const on=new Set(this.p);
    tiles.forEach((t,i)=>{const[x,y]=at(i);rr(g,x-s*.46,y-s*.46,s*.92,s*.92,s*.16);g.fillStyle=on.has(i)?'#3b3f55':PANEL;g.fill()});
    if(this.p.length){g.lineJoin=g.lineCap='round';g.lineWidth=s*.13;g.strokeStyle=won?GOLD:'#f1efe9';g.beginPath();this.p.forEach((i,k)=>g[k?'lineTo':'moveTo'](...at(i)));g.stroke()}
    tiles.forEach((t,i)=>{const[x,y]=at(i);let dx=0;if(this.bad&&this.bad.i===i)dx=Math.sin(this.bad.t*40)*s*.05*(1-this.bad.t*3);g.fillStyle=PAL[t.c];token(g,t.s,x+dx,y,s*.25)});
    if(this.p.length&&!won){const[x,y]=at(this.p[this.p.length-1]);rr(g,x-s*.46,y-s*.46,s*.92,s*.92,s*.16);g.lineWidth=3;g.strokeStyle='#fff';g.stroke()}
    if(this.bad){this.bad.t+=dt;if(this.bad.t>.33)this.bad=null;return true}return false}
  tile(x,y,tight){const u=(x-this.x)/this.s,v=(y-this.y)/this.s,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=this.L.w||j>=this.L.h)return-1;
    if(tight&&Math.hypot(u-i-.5,v-j-.5)>.42)return-1;return j*this.L.w+i}
  step(i){const p=this.p,e=p[p.length-1];if(i===e)return true;if(p.length>1&&i===p[p.length-2]){p.pop();return true}
    if(p.includes(i)||!adj(this.L,e,i))return false;if(!linked(this.L.tiles[e],this.L.tiles[i])){if(!this.bad)this.bad={i,t:0};return false}p.push(i);return true}
  down(x,y){const i=this.tile(x,y);if(i<0)return;this.before=[...this.p];this.on=true;this.last=[x,y];const k=this.p.indexOf(i);
    if(k>=0)this.p=this.p.slice(0,k+1);else if(!this.p.length||!adj(this.L,this.p[this.p.length-1],i))this.p=[i];else this.step(i)}
  move(x,y){if(!this.on)return;const[a,b]=this.last,n=Math.ceil(Math.hypot(x-a,y-b)/(this.s*.2))||1;
    for(let k=1;k<=n;k++){const i=this.tile(a+(x-a)*k/n,b+(y-b)*k/n,true);if(i>=0&&this.p.length)this.step(i)}this.last=[x,y]}
  up(){if(!this.on)return;this.on=false;if(this.before.join()!==this.p.join())this.hist.push(this.before)}
  cancel(){if(this.on){this.on=false;this.p=this.before}}
  static icon(g,s){const t=[[0,0],[2,0],[2,3],[0,1],[3,1],[3,3]],pos=[[.27,.2],[.73,.2],[.73,.5],[.27,.5],[.27,.8],[.73,.8]],o=[0,1,2,5,4,3];g.lineWidth=s*.05;g.strokeStyle='#f1efe9';g.lineJoin='round';g.beginPath();o.forEach((i,k)=>g[k?'lineTo':'moveTo'](pos[i][0]*s,pos[i][1]*s));g.stroke();t.forEach(([a,c],i)=>{g.fillStyle=PAL[c];token(g,a,pos[i][0]*s,pos[i][1]*s,s*.11)})}
}
