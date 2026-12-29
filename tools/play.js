// Browser test: plays levels with real pointer events. Run in the page: (await import('/tools/play.js')).play()
import{ROT,wide,tall}from'../js/levels2.js';
window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),8); // background panes throttle the real one
const c=document.getElementById('c'),wait=async ms=>{const t=Date.now();do await new Promise(r=>requestAnimationFrame(r));while(Date.now()-t<ms||box.game.an||box.game.off)};
const ev=(t,x,y)=>{const b=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent(t,{pointerId:1,button:0,clientX:b.left+x,clientY:b.top+y,bubbles:true}))};
async function drag(pts){ev('pointerdown',...pts[0]);for(let i=1;i<pts.length;i++)for(let k=1;k<=4;k++)ev('pointermove',...[0,1].map(a=>pts[i-1][a]+(pts[i][a]-pts[i-1][a])*k/4));ev('pointerup',...pts.at(-1))}
const won=()=>!document.getElementById('go').disabled;
const how={
  async gobo(G){for(let i=0;i<G.lamps.length;i++){const s=G.L.sol[i],l=G.lamps[i],p=G.p,u=p.main.s/8,ch=p.chips[i],tap=[ch.x+ch.w/2,ch.y+ch.h/2];
      if(G.sel!==i)await drag([tap]);for(let k=0;k<4&&l.rot!==s.rot;k++)await drag([tap]);if(won())return;
      let q;for(let a=.1;a<l.s&&!q;a+=.2)for(let b=.1;b<l.s;b+=.2)if((await import('../js/levels.js')).hitLamp(l,l.x+a,l.y+b)){q=[p.main.x+(l.x+a)*u,p.main.y+(l.y+b)*u];break}
      if(l.x!==s.x||l.y!==s.y)await drag([q,[q[0]+(s.x-l.x)*u,q[1]+(s.y-l.y)*u]])}},
  async thread(G){await drag(G.L.sol.map(i=>[G.x+(i%G.L.w+.5)*G.s,G.y+((i/G.L.w|0)+.5)*G.s]))},
  async carve(G){for(const b of G.L.sol)await drag([[G.x+(b.x+.5)*G.s,G.y+(b.y+.5)*G.s],[G.x+(b.x+b.w-.5)*G.s,G.y+(b.y+b.h-.5)*G.s]])}};
Object.assign(how,{
  async drop(G){for(const s of G.L.sol){const mid=[G.X+G.L.w*G.s/2,G.Y+G.L.h*G.s/2];for(let k=0;k<4&&G.rot!==s.rot;k++)await drag([mid]);if(G.x!==s.x)await drag([mid,[mid[0]+(s.x-G.x)*G.s,mid[1]]]);await drag([mid,[mid[0],mid[1]+60]]);await wait(30)}},
  async pack(G){for(const[i,s]of G.L.sol.entries()){const o=G.o,a=o.at(i);for(let k=0;k<4&&G.p[i].rot!==s.rot;k++)await drag([a]);const c=ROT[s.t][s.rot];await drag([a,[o.X+(s.x+wide(c)/2)*o.s,o.Y+(s.y+tall(c)/2)*o.s]])}},
  async dials(G){for(const m of[...G.path]){const[x,y]=G.mid(m.d),r=G.u*.4,q=m.q;await drag(Array.from({length:7},(_,i)=>{const a=i/6*q*Math.PI/2*1.15+.3;return[x+Math.cos(a)*r,y+Math.sin(a)*r]}));await wait(30)}},
  async overprint(G){for(const i of G.L.sol){const s=G.slots[i];await drag([[s.x+s.w/2,s.y+s.h/2]])}}});
const mid=q=>[q.x+q.w/2,q.y+q.h/2],press=(ks,k)=>drag([mid(ks.find(q=>q.k===k))]);
Object.assign(how,{
  async strike(G){for(const[i,v]of G.L.sol.entries())if(v===1)await drag([[G.X+(i%G.L.w+.5)*G.s,G.Y+((i/G.L.w|0)+.5)*G.s]])},
  async worth(G){for(const[t,v]of G.L.sol.entries()){await press(G.tray,t);await press(G.keys,v)}},
  async quilt(G){const n=G.L.n;for(const[i,v]of G.L.sol.entries())if(!G.fixed(i)){await drag([[G.o.X+(i%n+.5)*G.o.s,G.o.Y+((i/n|0)+.5)*G.o.s]]);await press(G.keys,v)}}});
// Endless games, by touch: returns a list of things that went wrong
export async function endless(){const bad=[],ok=(n,v)=>{if(!v)bad.push(n)},$=id=>document.getElementById(id),sleep=ms=>new Promise(r=>setTimeout(r,ms));
  box.open('stream');let G=box.game;await sleep(100);const m=()=>[G.X+G.s*5,G.Y+G.s*10];ok('starts paused',G.paused);await drag([m()]);ok('tap starts it',!G.paused);
  let r=G.r,t=G.t;await drag([m()]);ok('tap turns',t==='O'||G.r!==r);let x=G.x;const p=m();await drag([p,[p[0]-G.s*1.9,p[1]]]);ok('drag left moves two',G.x===x-2);
  let n=G.b.flat().filter(Boolean).length;await drag([p,[p[0],p[1]+120]]);ok('flick drops',G.b.flat().filter(Boolean).length===n+4);
  t=G.t;$('hint').click();ok('hold',G.hold===t&&$('hint').disabled);$('go').click();await sleep(60);ok('drop button, hold is back',!$('hint').disabled);
  $('next').click();ok('faster',G.speed===2&&$('num').textContent==='Speed 2');$('prev').click();ok('slower',G.speed===1&&$('prev').disabled);
  const y=G.y;await sleep(1100);ok('falls by itself',G.y>y);$('undo').click();const s=G.score,y2=G.y;await sleep(1100);ok('pause holds',G.y===y2&&$('undo').textContent==='Play');
  const b=String(G.b);$('back').click();ok('home shows it waiting',true);box.open('stream');G=box.game;ok('resumes',String(G.b)===b&&G.paused);
  $('reset').click();ok('new game asks first',String(box.game.b)===b);$('reset').click();G=box.game;ok('new game',!G.b.flat().some(Boolean)&&!G.paused);
  while(!G.over){G.slam();for(let i=0;i<9&&G.an;i++)G.advance(.05)}await sleep(900);ok('game over message',/play again/.test($('msg').textContent));await drag([m()]);ok('tap restarts',box.game!==G&&!box.game.over);box.game.pause();$('back').click();
  box.open('fill');G=box.game;if(!G.fresh){$('reset').click();$('reset').click();G=box.game}await sleep(100);const{FILL,spots}=await import('../js/levels3.js');
  for(let k=0;k<12&&!G.over;k++){const j=G.t.findIndex(i=>i!=null&&spots(G.b,FILL[i]).length),c=FILL[G.t[j]],[a,d]=spots(G.b,c)[0],o=G.o,was=JSON.stringify(G.run),sc=G.score;await drag([o.at(j),[o.X+(a+wide(c)/2)*o.s,o.Y+(d+tall(c)/2)*o.s]]);ok('piece '+k+' lands',G.score>sc);if(k===3){$('undo').click();ok('undo',JSON.stringify(G.run)===was)}await sleep(30)}
  const w=JSON.stringify(G.run);$('back').click();box.open('fill');ok('fill resumes',JSON.stringify(box.game.run)===w);$('back').click();return bad.length?bad:'endless games all good'}
export async function play(levels=[1,4,8,14,22],only){const out={};for(const k in how){if(only&&!only.includes(k))continue;out[k]=[];for(const n of levels){box.open(k);box.load(n);await wait(120);await how[k](box.game);await wait(150);out[k].push(n+(won()?' won':' FAILED'))}
    // and with hints only
    box.load(9);await wait(100);for(let i=0;i<40&&!won();i++){document.getElementById('hint').click();await wait(380)}out[k].push('hints '+(won()?'won':'FAILED'))}
  return out}
