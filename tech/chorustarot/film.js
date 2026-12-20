import { design as d } from "./settings.js";
import { decode } from "./deck.js";

const stage = document.getElementById("stage");
function resize() {
  stage.style.transform = "scale("+Math.min(innerWidth/1080,innerHeight/1920)+") translate(-50%,-50%)";
}
addEventListener("resize",resize);
resize();

const mix = (a,b,t) => a+(b-a)*t;
const ease = t => t*t*t*(10+t*(-15+6*t));
const clamp = x => Math.min(1,Math.max(0,x));
function tween(ms,signal,draw=()=>{}) {
  signal.throwIfAborted();
  return new Promise((resolve,reject)=>{
    const start = performance.now();
    let frame;
    const abort = () => { cancelAnimationFrame(frame); reject(signal.reason); };
    signal.addEventListener("abort",abort,{once:true});
    function step(time) {
      const t = ms ? clamp((time-start)/ms) : 1;
      try { draw(t); }
      catch (e) { signal.removeEventListener("abort",abort); reject(e); return; }
      if (t<1) frame=requestAnimationFrame(step);
      else { signal.removeEventListener("abort",abort); resolve(); }
    }
    step(start);
  });
}
const canvas = (w,h) => Object.assign(document.createElement("canvas"),{width:w,height:h});

// Measured opaque bounds, in the original sprite pixels. Suppress the
// semitransparent extraction haze before filtering down to display size.
function sprite(image,[x,y,w,h]) {
  const cut=canvas(w,h), ctx=cut.getContext("2d");
  ctx.drawImage(image,-x,-y);
  const pixels=ctx.getImageData(0,0,w,h);
  for(let i=3;i<pixels.data.length;i+=4)
    pixels.data[i]=255*clamp((pixels.data[i]-108)/125);
  ctx.putImageData(pixels,0,0);
  const small=canvas(336,Math.round(336*h/w));
  small.getContext("2d").drawImage(cut,0,0,small.width,small.height);
  return small;
}
let assets;
export async function prepare(signal) {
  if (assets) return;
  const [back,clean,open,closed]=await Promise.all(
    ["backfaces/backface.png","fx/backface-clean.png","fx/eye-open.png","fx/eye-closed.png"]
      .map(path=>decode(path,signal)));
  signal.throwIfAborted();
  assets={back,clean,open:sprite(open,[254,120,1334,620]),closed:sprite(closed,[516,236,1140,256])};
}
const eyes=[[511,465,164],[726,590,158],[726,847,158],[511,982,164],[294,847,164],[294,590,164]];
function drawEyes(ctx,angle,wink=0) {
  ctx.clearRect(0,0,1024,1536);
  const cos=Math.cos(angle), sin=Math.sin(angle);
  eyes.forEach(([x,y,width],i)=>{
    const dx=x-511, dy=y-723;
    const cx=511+dx*cos-dy*sin, cy=723+dy*cos+dx*sin;
    const blink=i===0 ? wink : 0;
    ctx.globalAlpha=1-blink;
    const h=76*(1-.7*blink);
    ctx.drawImage(assets.open,cx-width/2,cy-h/2,width,h);
    if(blink) {
      ctx.globalAlpha=blink;
      ctx.drawImage(assets.closed,cx-80,cy-13,160,36);
    }
  });
  ctx.globalAlpha=1;
}
function place(el,x,width,angle=0) {
  el.style.transform = `translate3d(${x}px,0,0) perspective(${d.perspective}px) rotateY(${angle}deg) scale(${width/1080})`;
}
const offset = i => (i-1)*d.spacing;
function face(el,image) {
  image.className="art";
  el.replaceChildren(image);
}
export function spread(images,count) {
  stage.replaceChildren();
  if(count>=4) return [];
  return [0,1,2].map(i=>{
    const el=document.createElement("div");
    el.className="card";
    face(el,i<count ? images[i] : assets.back.cloneNode());
    place(el,offset(i),d.slotWidth);
    stage.append(el);
    return el;
  });
}
export const clear = () => stage.replaceChildren();
async function flip(el,width,image,ms,signal) {
  await tween(ms/2,signal,t=>place(el,0,width,90*(1-Math.cos(t*Math.PI/2))));
  face(el,image);
  await tween(ms/2,signal,t=>place(el,0,width,-90*(1-Math.sin(t*Math.PI/2))));
}
export async function reveal(cards,images,i,timing,signal) {
  const el=cards[i], image=images[i];
  const width=Math.min(d.revealWidth,d.maxHeight*image.naturalWidth/image.naturalHeight);
  const move=t=>place(el,offset(i)*(1-t),mix(d.slotWidth,width,t));
  await tween(timing.delay,signal);
  el.style.zIndex=4;
  await tween(timing.travel,signal,t=>move(ease(t)));
  await tween(timing.pause,signal);
  await flip(el,width,image,timing.flip,signal);
  await tween(timing.hold,signal);
  await tween(timing.travel,signal,t=>move(1-ease(t)));
  el.style.zIndex="";
}

export async function loadoutAnim(cards,timing,signal) {
  const [left,centre,right]=cards;
  left.hidden=right.hidden=true;
  centre.style.zIndex=1;
  centre.style.opacity=0;
  place(centre,0,d.finaleWidth);
  await tween(timing.delay,signal);
  await dissolve(centre,timing.dissolve,signal,true);
  await tween(timing.travel,signal,t=>
    place(centre,0,mix(d.finaleWidth,d.slotWidth,ease(t))));
  left.hidden=right.hidden=false;
  await tween(timing.travel,signal,t=>{
    const x=d.spacing*ease(t);
    place(left,-x,d.slotWidth);
    place(right,x,d.slotWidth);
  });
  centre.style.zIndex="";
}

async function dissolve(el,ms,signal,reverse=false) {
  const dust=canvas(1080,1920), ctx=dust.getContext("2d");
  dust.className="dust";
  stage.append(dust);
  const rand=Math.random;
  const motes=Array.from({length:d.particles},()=>{
    const x=(rand()-.5)*d.finaleWidth, y=(rand()-.5)*d.finaleWidth*1.5;
    const a=Math.atan2(y,x)+(rand()-.5)*1.7, speed=60+rand()*245;
    return {x,y,vx:speed*Math.cos(a),vy:speed*Math.sin(a)-100,
      birth:rand()*.31+.07*(y/800+1),size:.6+rand()**3*2.7,phase:rand()*6.28};
  });
  const glitter=canvas(32,32), g=glitter.getContext("2d"), gradient=g.createRadialGradient(16,16,0,16,16,16);
  gradient.addColorStop(0,"#fff7c6");gradient.addColorStop(.24,"#ffd377");
  gradient.addColorStop(.45,"#e7a63f80");gradient.addColorStop(1,"#e7a63f00");
  g.fillStyle=gradient;g.fillRect(0,0,32,32);
  await tween(ms,signal,progress=>{
    const t=reverse ? 1-progress : progress;
    el.style.opacity=1-ease(clamp((t-.06)/.51));
    ctx.clearRect(0,0,1080,1920);
    for(const p of motes) {
      const u=(t-p.birth)/(1-p.birth);
      if(u<0) continue;
      const travel=1-(1-u)**2, size=p.size*(5-2*u);
      ctx.globalAlpha=clamp(u*12)*(1-ease(u))*(.76+.24*Math.cos(17*u+p.phase));
      const x=540+p.x+p.vx*travel+Math.sin(p.phase+u*5)*u*35;
      const y=960+p.y+p.vy*travel-u*u*110;
      ctx.drawImage(glitter,x-size/2,y-size/2,size,size);
    }
  });
  dust.remove();
  if(!reverse) clear();
}
export async function outro(cards,timing,signal) {
  await tween(timing.delay,signal);
  await tween(timing.travel,signal,t=>cards.forEach((el,i)=>place(el,offset(i)*(1-ease(t)),d.slotWidth)));
  const el=cards[2];
  cards[0].remove(); cards[1].remove();
  await flip(el,d.slotWidth,assets.back,timing.flip,signal);
  await tween(d.stackHold,signal);
  await tween(timing.travel,signal,t=>place(el,0,mix(d.slotWidth,d.finaleWidth,ease(t))));
  const layer=document.createElement("div"), sprites=canvas(1024,1536);
  const ctx=sprites.getContext("2d");
  layer.className=sprites.className=assets.clean.className="art";
  layer.append(assets.clean,sprites);
  drawEyes(ctx,0);
  el.append(layer);
  await tween(d.crossfade,signal,t=>layer.style.opacity=ease(t));
  assets.back.remove();
  await tween(timing.orbit,signal,t=>drawEyes(ctx,4*Math.PI*ease(t)));
  await tween(d.afterOrbit,signal);
  await tween(d.wink,signal,t=>drawEyes(ctx,0,ease(clamp(Math.min(t,1-t)*3.3))));
  await tween(d.smileHold,signal);
  await dissolve(el,timing.dissolve,signal);
}
