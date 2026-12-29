import{Gobo}from'./gobo.js';import{Thread}from'./thread.js';import{Carve}from'./carve.js';
import{Drop}from'./drop.js';import{Pack}from'./pack.js';import{Dials}from'./dials.js';import{Overprint}from'./overprint.js';
import{Stream}from'./stream.js';import{Fill}from'./fill.js';import{Strike}from'./strike.js';import{Worth}from'./worth.js';import{Quilt}from'./quilt.js';
const SETS={'Endless':{stream:Stream,fill:Fill},'Shapes and colors':{drop:Drop,pack:Pack,gobo:Gobo,overprint:Overprint,dials:Dials,thread:Thread},'Numbers':{worth:Worth,strike:Strike,quilt:Quilt,carve:Carve}};
const $=id=>document.getElementById(id),GAMES=Object.assign({},...Object.values(SETS)),c=$('c'),g=c.getContext('2d'),FOOT=['undo','reset','hint','go'];
let save={};try{save=JSON.parse(localStorage.puzzlebox)||{}}catch{}
const rec=k=>save[k]??={level:1,done:[]},store=()=>{try{localStorage.puzzlebox=JSON.stringify(save)}catch{}};
let key,game,won=false,frame=0,last=0,sure=0;
const endless=()=>game&&game.constructor.endless;
function keep(){if(!endless())return;const r=rec(key);r.best=Math.max(r.best||0,game.score);r.run=game.over||game.fresh?null:game.run;store()}
function card(k,G){const b=document.createElement('button'),v=document.createElement('canvas'),d=document.createElement('div'),r=rec(k),n=r.done.length;b.className='card';v.width=v.height=208;const x=v.getContext('2d');x.scale(2,2);G.icon(x,104);
  d.innerHTML=`<b>${G.title}</b><span>${G.about}</span><i>${G.endless?r.best?`Best ${r.best}${r.run?', game waiting':''}`:'New':n?`${n} solved, on level ${r.level}`:'New'}</i>`;b.append(v,d);b.onclick=()=>open(k);return b}
function home(){if(endless())keep();key=game=null;$('play').hidden=true;$('home').hidden=false;$('sets').replaceChildren(...Object.entries(SETS).map(([name,set])=>{const s=document.createElement('section'),h=document.createElement('h2'),q=document.createElement('div');h.textContent=name;q.className='cards';q.append(...Object.entries(set).map(e=>card(...e)));s.append(h,q);return s}))}
function open(k){key=k;const G=GAMES[k];$('home').hidden=true;$('play').hidden=false;$('name').textContent=G.title;$('lv').classList.toggle('bare',!!G.endless&&!G.speeds);$('foot').classList.toggle('two',!!G.endless&&G.foot.length===2);
  $('prev').ariaLabel=G.speeds?'Slower':'Previous level';$('next').ariaLabel=G.speeds?'Faster':'Next level';
  FOOT.forEach((id,i)=>{$(id).hidden=!!G.endless&&!G.foot[i];$(id).textContent=(G.endless?G.foot:['Undo','Start over','Hint','Next level'])[i]||''});
  if(G.endless)start(rec(k).run);else load(rec(k).level)}
function start(run){const speed=!run&&game?.constructor===GAMES[key]?rec(key).start:0;game=new GAMES[key](run);if(speed&&game.setSpeed)game.setSpeed(speed);won=false;sure=0;keep();refresh()}
function again(){start(null);if(game.pause)game.pause(false);refresh()}
function load(n){rec(key).level=n;store();game=new GAMES[key](n);won=false;refresh()}
function refresh(){if(!game)return;if(endless())return bar();if(!won&&game.solved){won=true;const r=rec(key);if(!r.done.includes(r.level))r.done.push(r.level);store()}
  const r=rec(key);$('num').textContent=`Level ${r.level}`;$('prev').disabled=r.level<2;$('next').disabled=false;$('go').disabled=!won;$('undo').disabled=won||!game.canUndo;$('hint').disabled=won;$('reset').disabled=false;
  $('msg').textContent=won?'Solved!':game.message;$('msg').className=won?'won':'';paint()}
function bar(){if(game.again){game.again=false;return again()}if(game.dirty){game.dirty=false;keep()}const can=game.can,f=game.foot||game.constructor.foot,best=rec(key).best||0;f.forEach((t,i)=>{$(FOOT[i]).textContent=t;$(FOOT[i]).disabled=!can[i]});
  if(game.speed){$('num').textContent=`Speed ${game.speed}`;$('prev').disabled=game.speed<2;$('next').disabled=game.speed>=game.constructor.speeds}else $('num').textContent=`Best ${best}`;
  $('msg').textContent=sure>Date.now()?'Tap New game again to start over':game.message;$('msg').className=game.over||sure>Date.now()?'won':'';paint()}
function paint(){if(!frame)frame=requestAnimationFrame(tick)}
function tick(t){frame=0;if(!game)return;const dpr=Math.min(3,devicePixelRatio||1),W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;
  const w=Math.round(W*dpr),h=Math.round(H*dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);const busy=game.draw(g,W,H,last?Math.min(.05,(t-last)/1000):.016,dpr,won);if(game.dirty)refresh();
  if(busy){last=t;paint()}else{last=0;if(!won&&game.solved)refresh()}}
const at=(f,e)=>{if(!game)return;const b=c.getBoundingClientRect();game[f](e.clientX-b.left,e.clientY-b.top,e.pointerType==='touch');refresh()};let finger=null;
c.onpointerdown=e=>{if(won||finger!==null||e.button)return;finger=e.pointerId;try{c.setPointerCapture(finger)}catch{}at('down',e)};
c.onpointermove=e=>{if(e.pointerId===finger)at('move',e)};
c.onpointerup=e=>{if(e.pointerId===finger){finger=null;at('up',e)}};
c.onpointercancel=e=>{if(e.pointerId===finger){finger=null;game?.cancel();refresh()}};
onkeydown=e=>{if(!game||won||!game.key||e.metaKey||e.ctrlKey||e.altKey)return;if(game.key(e.key)){e.preventDefault();document.activeElement?.blur();refresh()}};
const speed=d=>{game.setSpeed(game.speed+d);rec(key).start=game.speed;refresh()};
// a tap on New game mid-run asks for a second tap, so a stray thumb can't wipe out a good run
function fresh(){if(!game.over&&sure<Date.now()){sure=Date.now()+3000;setTimeout(()=>{if(endless())refresh()},3050);refresh()}else again()}
$('back').onclick=home;$('prev').onclick=()=>endless()?speed(-1):load(rec(key).level-1);$('next').onclick=()=>endless()?speed(1):load(rec(key).level+1);
$('go').onclick=()=>{if(endless()){game.act(3);refresh()}else load(rec(key).level+1)};
$('undo').onclick=()=>{endless()?game.act(0):game.undo();refresh()};$('reset').onclick=()=>{if(endless())return fresh();game.reset();won=false;refresh()};$('hint').onclick=()=>{endless()?game.act(2):game.hint();refresh()};
const away=()=>{if(endless()){if(game.pause&&!game.paused)game.pause();keep();refresh()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});addEventListener('pagehide',away);
new ResizeObserver(paint).observe(c);home();
window.box={get game(){return game},open,load};
