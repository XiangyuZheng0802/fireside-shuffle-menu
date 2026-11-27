import { menu } from './menu.mjs';
import { generateMenu, totalOf, signatureOf } from './engine.mjs';
import { generateThree } from './tiers.mjs';
import { t, sizeText, translateStatic, toggleLanguage } from './i18n.mjs';
const $ = selector => document.querySelector(selector);
const money = cents => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(cents / 100);
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let people = 2, quickResults = [], quickHistory = [], customResult = null, customOptions = null, customHistory = [];
let quickBusy = false, customBusy = false, worker, requestID = 0;
const jobs = new Map();
try {
  worker = new Worker(new URL('./menu-worker.mjs', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => { const job = jobs.get(data.id); if (!job) return; jobs.delete(data.id); data.error ? job.reject(new Error(data.error)) : job.resolve(data.result); };
  worker.onerror = () => { worker.terminate(); worker = null; for (const job of jobs.values()) job.reject(new Error('worker')); jobs.clear(); };
} catch {}
async function calculate(payload) {
  if (worker) {
    try { return await new Promise((resolve, reject) => { const id = ++requestID; jobs.set(id, { resolve, reject }); worker.postMessage({ ...payload, id }); }); } catch {}
  }
  await new Promise(resolve => setTimeout(resolve, 25));
  return payload.kind === 'three' ? generateThree(menu, payload.people, payload.history) : generateMenu(menu, payload.options, payload.history);
}
function updateGuestUI() {
  $('#guest-summary').textContent = t(`${people} 人`, `${people} ${people === 1 ? 'guest' : 'guests'}`);
  $('#quick-people').value = people; $('#people').value = people;
  document.querySelectorAll('[data-guests]').forEach(button => { button.textContent = t(`${button.dataset.guests} 人`, `${button.dataset.guests} ${button.dataset.guests === '1' ? 'guest' : 'guests'}`); button.setAttribute('aria-pressed', String(Number(button.dataset.guests) === people)); });
}
function setPeople(value) {
  if (!Number.isInteger(value) || value < 1 || value > 12) return false;
  if (people !== value) { people = value; $('#quick-status').textContent=''; $('#custom-status').textContent=''; quickResults = []; quickHistory = []; customResult = null; customOptions = null; customHistory = []; $('#result').hidden = true; renderQuick(); }
  updateGuestUI(); updateSummary(); return true;
}
function readOptions() { return { people, budget: Math.round(Number($('#budget').value) * 100) * ($('input[name=mode]:checked').value === 'person' ? people : 1), dessert: $('#dessert').checked, drink: $('#drink').checked, alcohol: $('#alcohol').checked }; }
function updateSummary() {
  const options = readOptions();
  $('#budget-summary').textContent = t(`整桌上限 ${money(options.budget)} · ${people} 人`, `Table limit ${money(options.budget)} · ${people} guests`);
  const perPerson = $('input[name=mode]:checked').value === 'person';
  document.querySelectorAll('[data-budget]').forEach((button, i) => { button.dataset.budget = (perPerson ? [20, 40, 60, 80] : [40, 60, 80, 100])[i]; button.textContent = `$${button.dataset.budget}`; });
  if (customOptions && JSON.stringify(options) !== JSON.stringify(customOptions)) { customResult = null; $('#result').hidden = true; }
}
function dishList(items) {
  return items.map(item => `<article class="dish-row">${item.image ? `<img src="${item.image}" alt="${esc(t(item.zh,item.en))}" loading="lazy">` : '<span class="dish-placeholder" aria-hidden="true">·</span>'}<div><h3>${esc(t(item.zh,item.en))}</h3><p class="portion">${esc(sizeText(item.size))} × ${item.quantity}</p></div><div class="dish-price">${money(item.price * item.quantity)}${item.quantity > 1 ? `<small>${money(item.price)} × ${item.quantity}</small>` : ''}</div></article>`).join('');
}
function selectionBody(result, count, key) {
  const sum = totalOf(result.items);
  return `<p class="selection-meta">${t(`${count} 人 · 人均 ${money(Math.round(sum/count))}`,`${count} guests · ${money(Math.round(sum/count))} per person`)}</p>${dishList(result.items)}<button type="button" class="copy-selection" data-copy="${key}">${t('复制这桌菜单','Copy this selection')}</button><p class="selection-note">${t('给店员看看这份搭配，再按胃口调整。','Show our team this selection and adjust it to your appetite.')}</p>${result.repeated ? `<p class="selection-note">${t('这个区间的组合有限，本次有重复搭配。','Choices in this range are limited; this selection has appeared before.')}</p>` : ''}`;
}
function renderQuick() {
  const open = [...document.querySelectorAll('.plan')].map((el,i) => el.open ? i : -1);
  $('#quick-results').hidden = !quickResults.length;
  $('#quick-results').innerHTML = quickResults.map((result,i) => {
    const sum = totalOf(result.items), tier = result.tier;
    return `<details class="plan" ${open.includes(i) ? 'open' : ''}><summary><span class="plan-label">${t(tier.zh,tier.en)}<small>${t(`人均约 $${tier.target/100}`,`Around $${tier.target/100} per person`)}</small></span><span class="plan-total">${result.items.length ? money(sum) : '—'}<small>${t('整桌价格','Table total')}</small></span><span class="expand" aria-hidden="true">+</span></summary><div class="plan-content">${result.items.length ? selectionBody(result,people,`quick-${i}`) : `<p class="notice">${t('这个人数暂时没有合适的区间搭配，请重摇或按预算搭配。','No suitable combination in this range. Shuffle again or choose your budget.')}</p>`}</div></details>`;
  }).join('');
  $('#roll').textContent = quickBusy ? t('正在搭配…','Finding your tables…') : quickResults.length ? t('再摇一次','Shuffle again') : t('摇出今日菜品','Shuffle today’s table');
}
async function roll() {
  if (quickBusy) return;
  quickBusy = true; $('#roll').disabled = true; $('#quick-error').hidden = true; $('#guest-picker').open = false; renderQuick();
  const count = people;
  try {
    const results = await calculate({kind:'three', people:count, history:quickHistory});
    if (people !== count) return;
    quickResults = results; quickHistory.push(...results.filter(r=>r.items.length).map(r=>r.signature));quickHistory=quickHistory.slice(-90);
    $('#quick-status').textContent = t('三套搭配已更新，点击任一方案展开。','Three selections updated. Tap a selection to explore.');
    renderQuick();
  } catch { $('#quick-error').textContent = t('暂时没摇出来，再试一次。','Please try shuffling again.'); $('#quick-error').hidden = false; }
  finally { quickBusy=false;$('#roll').disabled=false;renderQuick(); }
}
function renderCustom() {
  if (!customResult) return;
  $('#result').hidden = false;
  if (!customResult.items.length) { $('#result').innerHTML = `<p class="notice">${t(`整桌预算需要至少 ${money(customResult.minimum || 1490)}，才能搭配一道主菜。`,`A main dish starts at ${money(customResult.minimum || 1490)}. Try a higher table budget.`)}</p>`;return; }
  const sum=totalOf(customResult.items);
  $('#result').innerHTML = `<h3>${t('这一桌，试试看','Your table awaits')}</h3><p class="custom-total">${money(sum)} <small>${t('整桌','total')}</small></p>${selectionBody(customResult,customOptions.people,'custom')}<button type="button" id="custom-shuffle" class="text-button">${t('按这个预算再摇一桌','Shuffle this budget again')}</button>`;
  $('#custom-shuffle').addEventListener('click', generateCustom);
}
async function generateCustom(event) {
  event?.preventDefault();
  if (customBusy || !$('#meal-form').reportValidity()) return;
  if (!setPeople(Number($('#people').value))) return;
  const options = readOptions();
  if (!customOptions || JSON.stringify(options)!==JSON.stringify(customOptions)) customHistory=[];
  customBusy=true;$('#generate').disabled=true;$('#generate').textContent=t('正在搭配…','Finding your table…');
  try {
    const result=await calculate({kind:'custom', options,history:customHistory});
    if (JSON.stringify(options)!==JSON.stringify(readOptions())) return;
    customOptions=options;customResult=result;
    if(result.items.length)customHistory.push(signatureOf(result.items));customHistory=customHistory.slice(-30);
    renderCustom();$('#custom-status').textContent=t('预算搭配已更新。','Your budget selection is ready.');
  } catch { $('#result').hidden=false;$('#result').innerHTML=`<p class="notice">${t('请检查人数和预算后再试。','Check your guests and budget, then try again.')}</p>`; }
  finally {customBusy=false;$('#generate').disabled=false;$('#generate').textContent=t('按预算配一桌','Find my combination');}
}
async function copy(button) {
  const key=button.dataset.copy;
  const result=key==='custom'?customResult:quickResults[Number(key.split('-')[1])];
  if (!result?.items.length) return;
  const count=key==='custom'?customOptions.people:people;
  const text=['火塘 Fireside',t(`${count} 人`,`${count} guests`),...result.items.map(item=>`${t(item.zh,item.en)} | ${sizeText(item.size)} × ${item.quantity} | ${money(item.price*item.quantity)}`),t(`整桌 ${money(totalOf(result.items))}`,`Table total ${money(totalOf(result.items))}`)].join('\n');
  try {await navigator.clipboard.writeText(text);button.textContent=t('已复制','Copied');}
  catch {const area=document.createElement('textarea');area.className='copy-fallback';area.value=text;area.setAttribute('aria-label',t('选中并复制菜单','Select and copy menu'));button.after(area);area.focus();area.select();button.textContent=t('复制下方文字','Copy the text below');}
}
function renderCatalog() { $('#catalog').innerHTML=[...menu].sort((a,b)=>a.price-b.price).map(item=>`<div class="catalog-row"><span>${esc(t(item.zh,item.en))}<small>${esc(sizeText(item.size))}${item.new?t(' · 百味上新',' · New flavours'):''}</small></span><strong>${money(item.price)}</strong></div>`).join(''); }
$('#language').addEventListener('click',toggleLanguage);
document.addEventListener('languagechange',()=>{updateGuestUI();updateSummary();renderQuick();renderCustom();renderCatalog();$('#quick-error').hidden=true;$('#quick-status').textContent='';$('#custom-status').textContent='';});
$('#roll').addEventListener('click',roll);
document.querySelectorAll('[data-guests]').forEach(button=>button.addEventListener('click',()=>{setPeople(Number(button.dataset.guests));$('#guest-picker').open=false;}));
$('#confirm-people').addEventListener('click',()=>{if($('#quick-people').reportValidity()&&setPeople(Number($('#quick-people').value)))$('#guest-picker').open=false;});
$('#quick-people').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();$('#confirm-people').click();}});
document.addEventListener('click',event=>{if(!$('#guest-picker').contains(event.target))$('#guest-picker').open=false;const button=event.target.closest('[data-copy]');if(button)copy(button);});
document.addEventListener('keydown',event=>{if(event.key==='Escape')$('#guest-picker').open=false;});
$('#budget-toggle').addEventListener('click',()=>{const panel=$('#budget-panel');panel.hidden=!panel.hidden;$('#budget-toggle').setAttribute('aria-expanded',String(!panel.hidden));});
$('#meal-form').addEventListener('submit',generateCustom);
$('#meal-form').addEventListener('input',event=>{if(event.target.id==='people'){const value=Number(event.target.value);if(Number.isInteger(value)&&value>=1&&value<=12)setPeople(value);else{customResult=null;$('#result').hidden=true;}}else updateSummary();});
$('#meal-form').addEventListener('change',updateSummary);
for(const [id,delta] of [['minus',-1],['plus',1]])$(`#${id}`).addEventListener('click',()=>setPeople(Math.min(12,Math.max(1,people+delta))));
document.querySelectorAll('[data-budget]').forEach(button=>button.addEventListener('click',()=>{$('#budget').value=button.dataset.budget;updateSummary();}));
translateStatic();updateGuestUI();updateSummary();renderCatalog();
