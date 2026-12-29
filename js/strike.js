import{strikeLevel,strikeStep,lines}from'./levels3.js';
import{rr,text,PAL,PANEL,INK,DIM,GOLD}from'./draw.js';
export class Strike{
  static title='Strike';static about='Cross out numbers until every row and column adds up to its total.';
  constructor(n){this.L=strikeLevel(n);this.reset()}
  reset(){this.m=this.L.num.map(()=>0);this.hist=[]}
  get message(){return this.hist.length<4?'Tap to cross out. Tap again to mark as a keeper':'What is left must add up to the totals'}
  get canUndo(){return this.hist.length>0}
  sums(){return lines(this.L.w,this.L.h).map(l=>l.reduce((s,c)=>s+(this.m[c]===1?0:this.L.num[c]),0))}
  get solved(){return this.sums().every((s,i)=>s===this.L.goal[i])}
  undo(){this.m=this.hist.pop()}
  set(i,v){this.hist.push(this.m);this.m=this.m.map((o,j)=>j===i?v:o)}
  hint(){const S=this.L.sol,w=this.m.findIndex((v,i)=>v&&v!==S[i]);if(w>=0)return this.set(w,S[w]);const s=strikeStep(this.L,this.m);if(s){const q=s.find(c=>c[1]===1)||s[0];this.set(...q)}}
  draw(g,W,H,dt,dpr,won){const{w,h,num,goal}=this.L,s=this.s=Math.min((W-8)/(w+1),(H-12)/(h+1),92),X=this.X=(W-(w+1)*s)/2,Y=this.Y=(H-(h+1)*s)/2,S=this.sums();
    num.forEach((n,i)=>{const x=X+(i%w)*s,y=Y+(i/w|0)*s,m=this.m[i];rr(g,x+2,y+2,s-4,s-4,s*.14);g.fillStyle=m===2?PAL[2]:m===1?'#181a23':PANEL;g.fill();text(g,n,x+s/2,y+s/2,s*.42,m===2?'#10251a':m===1?'#6b6e80':INK,700);
      if(m===1){g.strokeStyle=PAL[0];g.lineWidth=Math.max(2.5,s*.05);g.lineCap='round';g.beginPath();g.moveTo(x+s*.26,y+s*.74);g.lineTo(x+s*.74,y+s*.26);g.stroke()}});
    goal.forEach((t,k)=>{const x=k<h?X+(w+.5)*s:X+(k-h+.5)*s,y=k<h?Y+(k+.5)*s:Y+(h+.5)*s,d=S[k]-t;text(g,t,x,y-(d?s*.1:0),s*.36,d?INK:GOLD,700);if(d)text(g,d>0?`${d} over`:`${-d} short`,x,y+s*.24,Math.max(11,s*.19),d<0?PAL[0]:DIM)});
    if(won){rr(g,X-2,Y-2,w*s+4,h*s+4,s*.18);g.lineWidth=3;g.strokeStyle=GOLD;g.stroke()}return false}
  cell(x,y){const{w,h}=this.L,a=Math.floor((x-this.X)/this.s),b=Math.floor((y-this.Y)/this.s);return a>=0&&b>=0&&a<w&&b<h?b*w+a:-1}
  down(x,y){this.d=this.cell(x,y)}move(){}
  up(x,y){const i=this.d;this.d=-1;if(i>=0&&this.cell(x,y)===i)this.set(i,(this.m[i]+1)%3)}
  cancel(){this.d=-1}
  static icon(g,s){const k=s/3.1,o=k*.05;[4,7,2,9,3,5,1,8,6].forEach((n,i)=>{const x=o+(i%3)*k,y=o+(i/3|0)*k,m=[1,5,6].includes(i);rr(g,x+2,y+2,k-4,k-4,k*.16);g.fillStyle=m?'#181a23':PAL[2];g.fill();text(g,n,x+k/2,y+k/2,k*.48,m?'#6b6e80':'#10251a',700);if(m){g.strokeStyle=PAL[0];g.lineWidth=2.5;g.lineCap='round';g.beginPath();g.moveTo(x+k*.25,y+k*.75);g.lineTo(x+k*.75,y+k*.25);g.stroke()}})}
}
