import { t } from './i18n.mjs';
const splash=document.querySelector('#splash'), content=document.querySelector('#site-content'), canvas=document.querySelector('#burn-paper');
const button=document.querySelector('#enter'), timing=document.querySelector('#splash-timing');
const ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let entering=false, complete=false, w=innerWidth,h=innerHeight, texture, timer;
content.inert=true;document.body.style.overflow='hidden';
const start=performance.now();
function prepare() {
  w=innerWidth;h=innerHeight;const ratio=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
  texture=document.createElement('canvas');texture.width=180;texture.height=180;
  const tc=texture.getContext('2d'),pixels=tc.createImageData(180,180);
  for(let i=0;i<pixels.data.length;i+=4){const shade=Math.random()*30;pixels.data[i]=100;pixels.data[i+1]=65;pixels.data[i+2]=35;pixels.data[i+3]=shade;}
  tc.putImageData(pixels,0,0);drawPaper();
}
function drawPaper(){ctx.clearRect(0,0,w,h);ctx.fillStyle='#ebd7bf';ctx.fillRect(0,0,w,h);ctx.globalAlpha=.35;ctx.fillStyle=ctx.createPattern(texture,'repeat');ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;}
function finish(){if(complete)return;complete=true;splash.hidden=true;content.inert=false;document.body.style.overflow='';clearInterval(timer);document.dispatchEvent(new Event('fireside-entered'));if(document.activeElement===button)document.querySelector('#roll').focus({preventScroll:true});}
function enter(){
 if(entering)return;entering=true;clearInterval(timer);button.disabled=true;
 if(reduced.matches||!ctx){splash.classList.add('reduced');setTimeout(finish,250);return;}
 splash.classList.add('burning');const began=performance.now();
 const cx=w*.55,cy=h*.67,maxRadius=Math.hypot(Math.max(cx,w-cx),Math.max(cy,h-cy))*1.13;
 function frame(now){
  if(complete)return;const progress=Math.min(1,(now-began)/1450);drawPaper();
  const r=maxRadius*(.012+Math.pow(progress,1.25));const path=new Path2D();
  for(let i=0;i<=160;i++){
   const a=i/160*Math.PI*2;const jagged=1+.018*Math.sin(a*17+1)+.012*Math.sin(a*31)+.009*Math.cos(a*53);
   const x=cx+Math.cos(a)*r*jagged,y=cy+Math.sin(a)*r*jagged;
   if(i===0)path.moveTo(x,y);else path.lineTo(x,y);
  }path.closePath();
  ctx.globalCompositeOperation='destination-out';ctx.fill(path);ctx.globalCompositeOperation='source-over';
  ctx.strokeStyle='#58301e';ctx.lineWidth=9;ctx.stroke(path);
  ctx.shadowColor='#f5a33f';ctx.shadowBlur=17;ctx.strokeStyle='#ce612b';ctx.lineWidth=4;ctx.stroke(path);
  ctx.shadowBlur=5;ctx.strokeStyle='#f8cd83';ctx.lineWidth=1.4;ctx.stroke(path);ctx.shadowBlur=0;
  if(progress<1)requestAnimationFrame(frame);else finish();
 }
 requestAnimationFrame(frame);setTimeout(finish,1800);
}
function updateTime(){const seconds=Math.max(0,Math.ceil((5000-(performance.now()-start))/1000));timing.textContent=t(`${seconds} 秒后自动入席`,`Opening in ${seconds} seconds`);if(!seconds)enter();}
if(ctx)prepare();
button.addEventListener('click',enter);document.addEventListener('languagechange',()=>{if(!entering)updateTime();});
window.addEventListener('resize',()=>{if(!entering&&!complete&&ctx)prepare();});
timer=setInterval(updateTime,200);updateTime();
