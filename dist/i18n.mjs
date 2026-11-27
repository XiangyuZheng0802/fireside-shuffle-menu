let language = 'zh';
try { language = localStorage.getItem('fireside-language') === 'en' ? 'en' : 'zh'; } catch {}
export const lang = () => language;
export const t = (zh, en) => language === 'zh' ? zh : en;
export const sizeText = size => (size.split(' / ')[language === 'zh' ? 0 : 1] || size);
export function translateStatic() {
  document.documentElement.lang = language === 'zh' ? 'zh-Hans' : 'en';
  document.querySelectorAll('[data-zh]').forEach(el => { el.textContent = t(el.dataset.zh, el.dataset.en); });
  document.querySelectorAll('[data-label-zh]').forEach(el => el.setAttribute('aria-label', t(el.dataset.labelZh, el.dataset.labelEn)));
  const toggle = document.querySelector('#language');
  toggle.textContent = language === 'zh' ? 'EN' : '中文';
  toggle.setAttribute('aria-label', t('Switch to English', '切换为中文'));
}
export function toggleLanguage() {
  language = language === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('fireside-language', language); } catch {}
  translateStatic();
  document.dispatchEvent(new Event('languagechange'));
}
