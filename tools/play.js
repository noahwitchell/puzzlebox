// Browser test: plays levels with real pointer events. Run in the page: (await import('/tools/play.js')).play()
import{ROT,wide,tall}from'../js/levels2.js';
import{solveFold}from'../js/levels.js';
window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),8); // background panes throttle the real one
const c=document.getElementById('c'),wait=async ms=>{const t=Date.now();do await new Promise(r=>requestAnimationFrame(r));while(Date.now()-t<ms||box.game.an||box.game.off||box.game.pop)};
const ev=(t,x,y)=>{const b=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent(t,{pointerId:1,button:0,clientX:b.left+x,clientY:b.top+y,bubbles:true}))};
async function drag(pts){ev('pointerdown',...pts[0]);for(let i=1;i<pts.length;i++)for(let k=1;k<=4;k++)ev('pointermove',...[0,1].map(a=>pts[i-1][a]+(pts[i][a]-pts[i-1][a])*k/4));ev('pointerup',...pts.at(-1))}
const won=()=>!document.getElementById('go').disabled;
const how={
  async gobo(G){for(let i=0;i<G.lamps.length;i++){const s=G.L.sol[i],l=G.lamps[i],p=G.p,u=p.main.s/8,ch=p.chips[i],tap=[ch.x+ch.w/2,ch.y+ch.h/2];
      if(G.sel!==i)await drag([tap]);for(let k=0;k<4&&l.rot!==s.rot;k++)await drag([tap]);if(won())return;
      let q;for(let a=.1;a<l.s&&!q;a+=.2)for(let b=.1;b<l.s;b+=.2)if((await import('../js/levels.js')).hitLamp(l,l.x+a,l.y+b)){q=[p.main.x+(l.x+a)*u,p.main.y+(l.y+b)*u];break}
      if(l.x!==s.x||l.y!==s.y)await drag([q,[q[0]+(s.x-l.x)*u,q[1]+(s.y-l.y)*u]])}},
  async fold(G){for(const f of solveFold(G.m,G.L.target,G.L.k)){const v=f.axis==='v',m=G.m,cx=G.p.main.x+G.p.main.s/2,cy=G.p.main.y+G.p.main.s/2,s=G.s,a=(f.at-f.dir*.5-(v?m[0].length:m.length)/2)*s,b=a+f.dir*s*1.2;
      await drag(v?[[cx+a,cy],[cx+b,cy]]:[[cx,cy+a],[cx,cy+b]]);await wait(420)}},
  async thread(G){await drag(G.L.sol.map(i=>[G.x+(i%G.L.w+.5)*G.s,G.y+((i/G.L.w|0)+.5)*G.s]))},
  async carve(G){for(const b of G.L.sol)await drag([[G.x+(b.x+.5)*G.s,G.y+(b.y+.5)*G.s],[G.x+(b.x+b.w-.5)*G.s,G.y+(b.y+b.h-.5)*G.s]])}};
Object.assign(how,{
  async drop(G){for(const s of G.L.sol){const mid=[G.X+G.L.w*G.s/2,G.Y+G.L.h*G.s/2];for(let k=0;k<4&&G.rot!==s.rot;k++)await drag([mid]);if(G.x!==s.x)await drag([mid,[mid[0]+(s.x-G.x)*G.s,mid[1]]]);await drag([mid,[mid[0],mid[1]+60]]);await wait(30)}},
  async pack(G){for(const[i,s]of G.L.sol.entries()){const o=G.o,a=o.at(i);for(let k=0;k<4&&G.p[i].rot!==s.rot;k++)await drag([a]);const c=ROT[s.t][s.rot];await drag([a,[o.X+(s.x+wide(c)/2)*o.s,o.Y+(s.y+tall(c)/2)*o.s]])}},
  async dials(G){for(const m of[...G.path]){const[x,y]=G.mid(m.d),r=G.u*.4,q=m.q;await drag(Array.from({length:7},(_,i)=>{const a=i/6*q*Math.PI/2*1.15+.3;return[x+Math.cos(a)*r,y+Math.sin(a)*r]}));await wait(30)}},
  async overprint(G){for(const i of G.L.sol){const s=G.slots[i];await drag([[s.x+s.w/2,s.y+s.h/2]])}}});
export async function play(levels=[1,4,8,14,22],only){const out={};for(const k in how){if(only&&!only.includes(k))continue;out[k]=[];for(const n of levels){box.open(k);box.load(n);await wait(120);await how[k](box.game);await wait(150);out[k].push(n+(won()?' won':' FAILED'))}
    // and with hints only
    box.load(9);await wait(100);for(let i=0;i<40&&!won();i++){document.getElementById('hint').click();await wait(380)}out[k].push('hints '+(won()?'won':'FAILED'))}
  return out}
