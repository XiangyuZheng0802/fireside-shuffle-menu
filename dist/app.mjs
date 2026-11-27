import { menu } from './menu.mjs';
import { generateMenu, totalOf, signatureOf } from './engine.mjs';

const $ = selector => document.querySelector(selector);
const money = cents => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(cents / 100);
const categories = {
  staple: ['主食', 'Rice & noodles'], meat: ['荤菜', 'Meat dishes'], veg: ['小菜与菌菇', 'Sides & mushrooms'],
  main: ['豆腐与蒸蛋', 'Tofu & steamed egg'], signature: ['招牌铜锅鸡', 'Signature chicken'],
  soup: ['汤', 'Soups'], extra: ['配餐小食', 'Extras'], dessert: ['甜品', 'Dessert'],
  drink: ['饮品', 'Drinks'], alcohol: ['酒类', 'Alcohol']
};
let history = [];
let lastOptions = null;
let currentResult = null;
const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

function readOptions() {
  const people = Number($('#people').value);
  const entered = Math.round(Number($('#budget').value) * 100);
  const mode = $('input[name="mode"]:checked').value;
  return {
    people, budget: mode === 'person' ? entered * people : entered,
    dessert: $('#dessert').checked, drink: $('#drink').checked, alcohol: $('#alcohol').checked
  };
}

function updateSummary() {
  const options = readOptions();
  $('#budget-summary').textContent = Number.isFinite(options.budget) && options.people > 0
    ? `整桌上限 ${money(options.budget)} · ${options.people} 人 / Table budget for ${options.people}` : '请输入人数与预算 / Enter your guests and budget';
  const perPerson = $('input[name="mode"]:checked').value === 'person';
  document.querySelectorAll('[data-budget]').forEach((button, index) => {
    const amount = (perPerson ? [20, 30, 40, 50] : [40, 60, 80, 100])[index];
    button.dataset.budget = amount;
    button.textContent = `$${amount}`;
  });
  if (lastOptions && JSON.stringify(options) !== JSON.stringify(lastOptions)) {
    $('#result').hidden = true;
    $('#empty-state').hidden = false;
    currentResult = null;
  }
}

function resultHTML(result, options) {
  const sum = totalOf(result.items);
  const foods = result.items.filter(item => !['drink', 'alcohol', 'extra', 'dessert'].includes(item.category));
  const warning = foods.length < Math.ceil(options.people / 2)
    ? '<p class="notice">当前预算下，这份搭配较精简，可根据食量加菜。<br>This is a lighter combination for your group. Add dishes to suit your appetite.</p>' : '';
  const remaining = options.budget - sum;
  return `<div class="result-top"><div><h2>这一桌，试试看</h2><small>Your table, with a little surprise.</small></div><div class="result-total"><strong>${money(sum)}</strong><span>整桌 / Table total</span></div></div>
    <div class="totals"><span>${options.people} 人 / guests</span><span>人均约 ${money(Math.round(sum / options.people))} / person</span><span>预算余额 ${money(remaining)} left</span></div>
    ${warning}
    ${result.items.map(item => `<article class="dish-row">
      ${item.image ? `<img src="${item.image}" alt="${escape(item.zh)}" loading="lazy">` : `<div class="dish-placeholder" aria-hidden="true">${escape(item.zh.charAt(0))}</div>`}
      <div>${item.new ? '<span class="new-label">傣味上新 · SUMMER SPECIAL</span>' : ''}<h3>${escape(item.zh)}</h3><p class="en">${escape(item.en)}</p><p class="portion">${escape(item.size)} × ${item.quantity}</p></div>
      <div class="dish-price">${money(item.price * item.quantity)}${item.quantity > 1 ? `<small>${money(item.price)} × ${item.quantity}</small>` : ''}</div>
    </article>`).join('')}
    ${result.repeated ? '<p class="notice">这个预算下的可选组合较少，试试调整预算或勾选更多种类。<br>Choices are limited at this budget. Adjust it or include more categories for variety.</p>' : ''}
    ${remaining > options.budget * 0.25 ? '<p class="result-note">这桌已按人数控制菜量，预算有结余。<br>We have kept the number of dishes manageable, leaving some budget to spare.</p>' : ''}
    <div class="result-actions"><button type="button" id="shuffle">换一桌<small>Shuffle again</small></button><button type="button" id="copy">复制这桌菜单<small>Copy this selection</small></button></div>
    <p class="result-note">可把这份搭配给店员看，再按胃口调整。<br>Show our team this selection and adjust it to your appetite.</p>`;
}

function generate(event) {
  event?.preventDefault();
  if (!$('#meal-form').reportValidity()) return;
  const options = readOptions();
  if (!lastOptions || JSON.stringify(options) !== JSON.stringify(lastOptions)) history = [];
  const button = $('#generate');
  button.disabled = true;
  try {
    const result = generateMenu(menu, options, history);
    $('#empty-state').hidden = true;
    $('#result').hidden = false;
    lastOptions = options;
    if (!result.items.length) {
      $('#result').innerHTML = `<h2>预算再添一点？</h2><p class="notice">当前可搭配的正餐菜品从 ${money(result.minimum)} 起。请提高整桌预算后再试。<br>A main dish starts at ${money(result.minimum)}. Increase your table budget to create a meal.</p>`;
      currentResult = null;
      return;
    }
    currentResult = result;
    history.push(signatureOf(result.items));
    history = history.slice(-30);
    $('#result').innerHTML = resultHTML(result, options);
    $('#shuffle').addEventListener('click', generate);
    $('#copy').addEventListener('click', copySelection);
    if (matchMedia('(max-width:620px)').matches && event?.type === 'submit') {
      $('.results-panel').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
    }
  } catch (error) {
    $('#result').hidden = false;
    $('#empty-state').hidden = true;
    $('#result').innerHTML = '<p class="notice">请填写 1–12 位客人和有效预算。<br>Please enter 1–12 guests and a valid budget.</p>';
    console.error(error);
  } finally {
    button.disabled = false;
  }
}

async function copySelection() {
  if (!currentResult) return;
  const total = totalOf(currentResult.items);
  const text = ['火塘 FIRESIDE', `${lastOptions.people} 人 / guests`, ...currentResult.items.map(item =>
    `${item.zh} · ${item.en} | ${item.size} × ${item.quantity} | ${money(item.price * item.quantity)}`),
  `整桌 / Table total ${money(total)}`, `人均约 / Approx. per person ${money(Math.round(total / lastOptions.people))}`].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    $('#copy').innerHTML = '已复制<small>Copied</small>';
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('aria-label', '选中并复制菜单 / Select and copy menu');
    area.style.cssText = 'width:100%;min-height:160px;margin-top:15px;font:inherit';
    $('#result').append(area);
    area.focus(); area.select();
    $('#copy').innerHTML = '请复制下方文字<small>Copy the selected text below</small>';
  }
}

$('#meal-form').addEventListener('submit', generate);
$('#meal-form').addEventListener('input', updateSummary);
$('#meal-form').addEventListener('change', updateSummary);
for (const [id, change] of [['minus', -1], ['plus', 1]]) {
  $(`#${id}`).addEventListener('click', () => {
    $('#people').value = Math.min(12, Math.max(1, (Number($('#people').value) || 1) + change));
    updateSummary();
  });
}
document.querySelectorAll('[data-budget]').forEach(button => button.addEventListener('click', () => {
  $('#budget').value = button.dataset.budget; updateSummary();
}));
$('#catalog').innerHTML = Object.entries(categories).map(([category, names]) => `<section class="catalog-group"><h3>${names[0]} <small>${names[1]}</small></h3>${menu.filter(item => item.category === category).sort((a, b) => a.price - b.price).map(item => `<div class="catalog-row"><span>${escape(item.zh)}${item.new ? ' · 上新' : ''}<small>${escape(item.en)} · ${escape(item.size)}</small></span><strong>${money(item.price)}</strong></div>`).join('')}</section>`).join('');
updateSummary();
