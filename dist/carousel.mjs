import { menu } from './menu.mjs';
import { carouselDishes, shuffledRound } from './carousel-data.mjs';
import { t, sizeText } from './i18n.mjs';
const $=id=>document.getElementById(id),dishes=carouselDishes(menu);
let round=shuffledRound(dishes),index=0,timer,revision=0,visible=true,entered=false,interacting=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),photo=$('carousel-image'),region=document.querySelector('.dish-carousel');
const money=cents=>new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'}).format(cents/100);
function schedule(){clearTimeout(timer);if(entered&&visible&&!interacting&&!document.hidden&&!reduced.matches)timer=setTimeout(()=>move(1),5000);}
function caption(){
 const dish=round[index];photo.alt=t(dish.zh,dish.en);$('carousel-name').textContent=t(dish.zh,dish.en);$('carousel-label').textContent=dish.new?t('百味上新','New flavours'):t('火塘风味','Fireside favourites');
 $('carousel-prices').replaceChildren(...dish.variants.map(variant=>{const p=document.createElement('p'),price=document.createElement('strong'),label=document.createElement('span');price.textContent=money(variant.price);label.textContent=variant.zh===dish.zh?sizeText(variant.size):t(variant.zh.slice(dish.zh.length),`+ ${variant.en.split(' + ')[1]||sizeText(variant.size)}`);p.append(price,label);return p;}));
}
async function render(){clearTimeout(timer);const token=++revision,dish=round[index],preload=new Image();preload.src=dish.image;try{await preload.decode();}catch{}if(token!==revision)return;photo.src=dish.image;photo.hidden=!preload.naturalWidth;caption();if(!reduced.matches)photo.animate([{opacity:.25},{opacity:1}],{duration:420});const next=new Image();next.src=round[(index+1)%round.length].image;schedule();}
function move(direction){if(direction>0&&index===round.length-1){round=shuffledRound(dishes,round[index].group);index=0;}else index=(index+direction+round.length)%round.length;render();}
$('carousel-prev').addEventListener('click',()=>move(-1));$('carousel-next').addEventListener('click',()=>move(1));
region.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1);}});
region.addEventListener('focusin',()=>{interacting=true;schedule();});region.addEventListener('focusout',event=>{if(!region.contains(event.relatedTarget)){interacting=false;schedule();}});
region.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){interacting=true;schedule();}});region.addEventListener('pointerleave',()=>{interacting=region.contains(document.activeElement);schedule();});
let start;
$('carousel-swipe').addEventListener('pointerdown',event=>{start={x:event.clientX,y:event.clientY};interacting=true;schedule();$('carousel-swipe').setPointerCapture(event.pointerId);});
$('carousel-swipe').addEventListener('pointerup',event=>{if(start){const dx=event.clientX-start.x,dy=event.clientY-start.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))move(dx<0?1:-1);}start=null;interacting=false;schedule();});
$('carousel-swipe').addEventListener('pointercancel',()=>{start=null;interacting=false;schedule();});
document.addEventListener('languagechange',caption);document.addEventListener('visibilitychange',schedule);document.addEventListener('fireside-entered',()=>{entered=true;schedule();});
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();}).observe(region);reduced.addEventListener('change',schedule);render();
