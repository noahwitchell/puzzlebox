import{Gobo}from'./gobo.js';import{Fold}from'./fold.js';import{Thread}from'./thread.js';import{Carve}from'./carve.js';
import{Drop}from'./drop.js';import{Pack}from'./pack.js';import{Dials}from'./dials.js';import{Overprint}from'./overprint.js';
const $=id=>document.getElementById(id),GAMES={drop:Drop,pack:Pack,gobo:Gobo,overprint:Overprint,dials:Dials,thread:Thread,fold:Fold,carve:Carve},c=$('c'),g=c.getContext('2d');
let save={};try{save=JSON.parse(localStorage.puzzlebox)||{}}catch{}
const rec=k=>save[k]??={level:1,done:[]},store=()=>{try{localStorage.puzzlebox=JSON.stringify(save)}catch{}};
let key,game,won=false,frame=0,last=0;
function home(){key=game=null;$('play').hidden=true;$('home').hidden=false;$('cards').replaceChildren(...Object.entries(GAMES).map(([k,G])=>{
  const b=document.createElement('button'),v=document.createElement('canvas'),d=document.createElement('div'),n=rec(k).done.length;b.className='card';v.width=v.height=208;const x=v.getContext('2d');x.scale(2,2);G.icon(x,104);
  d.innerHTML=`<b>${G.title}</b><span>${G.about}</span><i>${n?`${n} solved, on level ${rec(k).level}`:'New'}</i>`;b.append(v,d);b.onclick=()=>open(k);return b}))}
function open(k){key=k;$('home').hidden=true;$('play').hidden=false;$('name').textContent=GAMES[k].title;load(rec(k).level)}
function load(n){rec(key).level=n;store();game=new GAMES[key](n);won=false;refresh()}
function refresh(){if(!won&&game.solved){won=true;const r=rec(key);if(!r.done.includes(r.level))r.done.push(r.level);store()}
  const r=rec(key);$('num').textContent=`Level ${r.level}`;$('prev').disabled=r.level<2;$('go').disabled=!won;$('undo').disabled=won||!game.canUndo;$('hint').disabled=won;
  $('msg').textContent=won?'Solved!':game.message;$('msg').className=won?'won':'';paint()}
function paint(){if(!frame)frame=requestAnimationFrame(tick)}
function tick(t){frame=0;if(!game)return;const dpr=Math.min(3,devicePixelRatio||1),W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;
  const w=Math.round(W*dpr),h=Math.round(H*dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);const busy=game.draw(g,W,H,last?Math.min(.05,(t-last)/1000):.016,dpr,won);
  if(busy){last=t;paint()}else{last=0;if(!won&&game.solved)refresh()}}
const at=(f,e)=>{const b=c.getBoundingClientRect();game[f](e.clientX-b.left,e.clientY-b.top,e.pointerType==='touch');refresh()};let finger=null;
c.onpointerdown=e=>{if(won||finger!==null||e.button)return;finger=e.pointerId;try{c.setPointerCapture(finger)}catch{}at('down',e)};
c.onpointermove=e=>{if(e.pointerId===finger)at('move',e)};
c.onpointerup=e=>{if(e.pointerId===finger){finger=null;at('up',e)}};
c.onpointercancel=e=>{if(e.pointerId===finger){finger=null;game.cancel();refresh()}};
onkeydown=e=>{if(!game||won||!game.key||e.metaKey||e.ctrlKey||e.altKey)return;if(game.key(e.key)){e.preventDefault();document.activeElement?.blur();refresh()}};
$('back').onclick=home;$('prev').onclick=()=>load(rec(key).level-1);$('next').onclick=$('go').onclick=()=>load(rec(key).level+1);
$('undo').onclick=()=>{game.undo();refresh()};$('reset').onclick=()=>{game.reset();won=false;refresh()};$('hint').onclick=()=>{game.hint();refresh()};
new ResizeObserver(paint).observe(c);home();
window.box={get game(){return game},open,load};
