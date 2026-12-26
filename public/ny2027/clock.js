import {start, end, active, hero, styles} from './campaign.js';

const root = document.documentElement;
const server = Number(document.getElementById('ny27-clock')?.dataset.now);
const navigation = performance.getEntriesByType('navigation')[0];
const at = navigation?.responseStart || performance.now();
const wall = Date.now() - (performance.now() - at);
let timeout;

function openSeason() {
  const normal = document.querySelector('[data-home-dune]');
  const quote = normal?.querySelector('[data-quick-open]');
  const intro = document.querySelector('.finder-layout > div');
  if (!quote || !intro) return;
  for (const href of styles) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.append(link);
  }
  const saved = document.createElement('template');
  saved.id = 'ny27-saved';
  const slot = document.createElement('span');
  slot.dataset.quoteSlot = '';
  quote.replaceWith(slot);
  quote.className = 'quote-link';
  intro.append(quote);
  normal.replaceWith(saved);
  saved.content.append(normal);
  saved.insertAdjacentHTML('beforebegin',hero(root.lang === 'ar', !!document.getElementById('offers')));
  const band = document.getElementById('kat-michelin-band');
  if (band) saved.before(band);
  root.classList.add('kat-ny27');
}

function closeSeason() {
  const holiday = document.getElementById('kat-ny27');
  const saved = document.getElementById('ny27-saved');
  if (!holiday || !saved) return;
  const quote = document.querySelector('.finder .quote-link');
  if (quote) {
    quote.className = 'cta';
    saved.content.querySelector('[data-quote-slot]')?.replaceWith(quote);
  }
  const title = saved.content.querySelector('[data-ny-title]');
  if (title) {
    const heading = document.createElement('h1');
    for (const {name, value} of title.attributes) {
      if (name !== 'data-ny-title') heading.setAttribute(name, value);
    }
    heading.append(...title.childNodes);
    title.replaceWith(heading);
  }
  holiday.replaceWith(saved.content);
  saved.remove();
  root.classList.remove('kat-ny27');
  for (const href of styles) document.querySelector('link[href="'+href+'"]')?.remove();
}

function update() {
  clearTimeout(timeout);
  const now = server + Math.max(performance.now()-at, Date.now()-wall);
  if (!Number.isFinite(now) || now >= end) {
    closeSeason();
    document.removeEventListener('visibilitychange', update);
    window.removeEventListener('pageshow', update);
    return;
  }
  if (active(now) && !root.classList.contains('kat-ny27')) openSeason();
  timeout = setTimeout(update, Math.min(3600000, (now < start ? start : end) - now + 1));
}
document.addEventListener('visibilitychange', update);
window.addEventListener('pageshow', update);
update();
