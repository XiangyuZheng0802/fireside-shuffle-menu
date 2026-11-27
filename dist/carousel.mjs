import { menu } from './menu.mjs';
import { carouselDishes, shuffledRound } from './carousel-data.mjs';

const $ = id => document.getElementById(id);
const dishes = carouselDishes(menu);
let round = shuffledRound(dishes), index = 0, timer, revision = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reducedMotion.matches;
let visible = true;
const photo = $('carousel-image');
const region = document.querySelector('.dish-carousel');
const money = cents => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(cents / 100);

function schedule() {
  clearTimeout(timer);
  if (!paused && visible && !document.hidden) timer = setTimeout(() => move(1), 4000);
}
async function render() {
  clearTimeout(timer);
  const token = ++revision;
  const dish = round[index];
  const preload = new Image();
  preload.src = dish.image;
  try { await preload.decode(); } catch { /* Preserve caption even if a photo cannot load. */ }
  if (token !== revision) return;
  photo.src = dish.image;
  photo.alt = `${dish.zh} · ${dish.en}`;
  photo.hidden = !preload.naturalWidth;
  if (!reducedMotion.matches) photo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
  $('carousel-name').textContent = dish.zh;
  $('carousel-english').textContent = dish.en;
  $('carousel-label').textContent = dish.new ? '百味上新 · New Flavours' : '火塘风味 · Fireside favourites';
  $('carousel-prices').replaceChildren(...dish.variants.map(variant => {
    const line = document.createElement('p');
    const price = document.createElement('strong');
    price.textContent = money(variant.price);
    const label = document.createElement('span');
    label.textContent = variant.zh === dish.zh ? variant.size : `${variant.zh.slice(dish.zh.length)} / ${variant.en.split(' + ')[1] || variant.size}`;
    line.append(price, label);
    return line;
  }));
  $('carousel-count').textContent = `${index + 1} / ${round.length}`;
  const next = new Image(); next.src = round[(index + 1) % round.length].image;
  schedule();
}
function move(direction) {
  if (direction > 0 && index === round.length - 1) {
    round = shuffledRound(dishes, round[index].group); index = 0;
  } else index = (index + direction + round.length) % round.length;
  render();
}
function setPaused(value) {
  paused = value;
  $('carousel-pause').textContent = paused ? '播放 / Play' : '暂停 / Pause';
  $('carousel-pause').setAttribute('aria-pressed', String(paused));
  schedule();
}
function manualMove(direction) { setPaused(true); move(direction); }
$('carousel-prev').addEventListener('click', () => manualMove(-1));
$('carousel-next').addEventListener('click', () => manualMove(1));
$('carousel-pause').addEventListener('click', () => setPaused(!paused));
region.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); manualMove(event.key === 'ArrowLeft' ? -1 : 1); }
});
let start;
$('carousel-swipe').addEventListener('pointerdown', event => { start = { x: event.clientX, y: event.clientY }; });
$('carousel-swipe').addEventListener('pointerup', event => {
  if (!start) return;
  const dx = event.clientX - start.x, dy = event.clientY - start.y;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) manualMove(dx < 0 ? 1 : -1);
  start = null;
});
$('carousel-swipe').addEventListener('pointercancel', () => { start = null; });
document.addEventListener('visibilitychange', schedule);
new IntersectionObserver(entries => { visible = entries[0].isIntersecting; schedule(); }).observe(region);
reducedMotion.addEventListener('change', event => { if (event.matches) setPaused(true); });
setPaused(paused);
render();
