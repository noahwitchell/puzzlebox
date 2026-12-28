export const INK='#f1efe9',DIM='#a3a5b5',PANEL='#20222e',LINE='#343748',GOLD='#ffc23d';
export const PAL=['#ff6a55','#ffc23d','#41cf90','#55a8ff','#cf86ff'];
export const ease=t=>1-(1-t)**3;
export const font=(s,w=600)=>`${w} ${s}px "Avenir Next",system-ui,sans-serif`;
export function rr(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,Math.min(r,w/2,h/2))}
export function text(g,s,x,y,size,col,w=600,align='center'){g.font=font(size,w);g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y+size*.04)}
// Small reference panel + big play area: stacked when tall, side by side when wide. extra = strip under the play area.
export function split(W,H,extra=0){
  if(W>H*1.05){const big=Math.min(W*.6,H-extra-28),sm=Math.min(big*.62,W-big-40),x=(W-big-sm-36)/2,y=(H-big-extra-24)/2+24;
    return{ref:{x,y,s:sm},main:{x:x+sm+36,y,s:big}}}
  const big=Math.min(W-8,(H-extra-52)/1.5),sm=Math.min(big*.5,H-extra-52-big),y=(H-big-sm-extra-52)/2+24;
  return{ref:{x:(W-sm)/2,y,s:sm},main:{x:(W-big)/2,y:y+sm+28,s:big}}}
export function token(g,shape,x,y,r){g.beginPath();
  if(shape===0)g.arc(x,y,r,0,7);
  else if(shape===1)g.roundRect(x-r*.88,y-r*.88,r*1.76,r*1.76,r*.14);
  else if(shape===2){g.moveTo(x,y-r*1.02);g.lineTo(x+r*1.08,y+r*.84);g.lineTo(x-r*1.08,y+r*.84);g.closePath()}
  else if(shape===3){const a=r*.36,b=r*1.02;for(const[i,j]of[[-a,-b],[a,-b],[a,-a],[b,-a],[b,a],[a,a],[a,b],[-a,b],[-a,a],[-b,a],[-b,-a],[-a,-a]])g.lineTo(x+i,y+j);g.closePath()}
  else{for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.5:r*1.14;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath()}
  g.fill()}
export const TET={I:'#5fd3ea',O:'#ffc23d',T:'#cf86ff',S:'#41cf90',Z:'#ff6a55',J:'#6c9bff',L:'#ff9a4d'};
export const INKS=[...PAL,'#f1efe9'];
export function piece(g,cells,x,y,s,col){g.fillStyle=col;const has=(a,b)=>cells.some(c=>c[0]===a&&c[1]===b),p=Math.max(1,s*.035);
  for(const[a,b]of cells){rr(g,x+a*s+p,y+b*s+p,s-2*p,s-2*p,s*.16);g.fill();
    if(has(a+1,b))g.fillRect(x+a*s+s/2,y+b*s+p,s,s-2*p);if(has(a,b+1))g.fillRect(x+a*s+p,y+b*s+s/2,s-2*p,s);
    if(has(a+1,b)&&has(a,b+1)&&has(a+1,b+1))g.fillRect(x+a*s+s/2,y+b*s+s/2,s,s)}}
// solid color partway to the dark background: no seams where shapes overlap, unlike transparency
export const fade=(col,k,bg='#1a1c26')=>'#'+[1,3,5].map(i=>Math.round(parseInt(bg.slice(i,i+2),16)*(1-k)+parseInt(col.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
