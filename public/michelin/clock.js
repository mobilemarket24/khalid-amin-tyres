// All customers use the same Dubai offer window, including on an already-open page.
(() => {
  const panel = document.querySelector('#michelin-content');
  const band = document.querySelector('#kat-michelin-band');
  if (!panel && !band) return;
  const ar = document.documentElement.lang === 'ar';
  const dateFields = panel ? [...panel.querySelectorAll('.units b')] : [];
  const brief = band?.querySelector('time');
  const sale = panel?.dataset.active === 'true';
  let from = Number(panel?.dataset.start), until = Number(panel?.dataset.end);
  let sample = Number(panel?.dataset.now), reference = performance.now(), wall = Date.now();
  let stopped = false, pending = false, lastText = '', timeout, refresh;
  const serverTime = () => sample + Math.max(performance.now()-reference, Date.now()-wall);
  function close() {
    stopped = true;
    clearTimeout(timeout);
    clearInterval(refresh);
    if (band) {
      band.remove();
      return;
    }
    if (sale) {
      document.documentElement.classList.add('kat-ended');
      // Don't leave any discounted link or price actionable while navigating.
      panel.querySelectorAll('.live').forEach(el => el.remove());
      panel.querySelectorAll('.wa').forEach(el => el.removeAttribute('href'));
      document.title = 'Michelin Primacy SUV+ 275/60R20 115H | Khalid Amin Tyres';
      document.querySelector('script[type="application/ld+json"]')?.remove();
      document.querySelector('meta[name=description]')?.remove();
      location.reload();
    }
  }
  function draw() {
    clearTimeout(timeout);
    if (stopped || !sample) return;
    const now = serverTime();
    if (now >= until) return close();
    if (now < from) {
      if (band) band.hidden = true;
      timeout = setTimeout(draw, Math.min(from-now+10,60000));
      return;
    }
    if (panel && !sale) {
      // The static fallback also has a zero timestamp, and must not loop on edge errors.
      if (+panel.dataset.now && +panel.dataset.now < from) location.reload();
      return;
    }
    const ms = until - now;
    const s = Math.ceil(ms/1000);
    const digits = [Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60]
      .map(n=>String(n).padStart(2,'0'));
    if (lastText !== digits.join('')) {
      lastText = digits.join('');
      dateFields.forEach((f,i)=>{ if(f.textContent!==digits[i]) f.textContent=digits[i] });
      if (band) {
        const d = Math.floor(s/86400);
        const unit = ar ? (d===2?'يومين':d>2?'أيام':'يوم') : (d===1?'day':'days');
        const days = ar && d===2 ? unit : d+' '+unit;
        const clock = digits.slice(1).join(':');
        brief.dir = ar ? 'rtl' : 'ltr';
        brief.textContent = (d ? days+'  ' : '') + '\u2066' + clock + '\u2069';
        brief.dateTime = new Date(until).toISOString();
        band.hidden = false;
      }
    }
    timeout = setTimeout(draw, Math.max(12,(ms-1)%1000+3));
  }
  async function sync() {
    if (pending || stopped || document.hidden) return;
    pending = true;
    const sent = performance.now();
    try {
      const res = await fetch('/api/michelin-window',{cache:'no-store',signal:AbortSignal.timeout(6000)});
      if (!res.ok) return;
      const data = await res.json();
      if (![data.now,data.startsAt,data.endsAt].every(Number.isFinite) || data.endsAt-data.startsAt!==864000000) return;
      reference = performance.now();
      wall = Date.now();
      sample = data.now + (reference-sent)/2;
      from = data.startsAt;
      until = data.endsAt;
      draw();
    } catch { /* The page already carries the server timestamp. The banner fails closed. */ }
    finally { pending = false; }
  }
  document.addEventListener('click', event => {
    if (event.target.closest?.('#kat-michelin-band a, #michelin-content a.wa') && (band || sale) && serverTime()>=until) {
      event.preventDefault();
      draw();
    }
  },true);
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden){draw();sync()} });
  window.addEventListener('pageshow', event=>{ if(event.persisted){draw();sync()} });
  refresh = setInterval(sync, 5*60*1000);
  draw();
  sync();
})();