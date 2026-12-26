// Shared by Netlify's first paint and tabs that are open across midnight.
export const start = Date.parse('2026-12-29T00:00:00+04:00');
export const end = Date.parse('2027-01-01T00:00:00+04:00');
export const active = now => now >= start && now < end;
export const styles = ['/ny2027/theme.css', '/ny2027/hero.css'];

export function hero(ar, hasOffers) {
  const t = (en, arabic) => ar ? arabic : en;
  const root = ar ? '/ar/' : '/';
  const offers = hasOffers ? t('Explore Year-End Offers', 'اكتشف عروض نهاية السنة') : t('Explore Rims','تصفّح الرنقات');
  return `<section class="ny" id="kat-ny27" aria-labelledby="nyheading">
    <div class="ny-wrap">
      <div class="sky">
        <img fetchpriority="high" width="1920" height="817"
          src="/ny2027/dubai-1920.webp" srcset="/ny2027/dubai-1000.webp 1000w, /ny2027/dubai-1920.webp 1920w"
          sizes="(max-width:767px) 171vw, 100vw"
          alt="${t('2027 in gold with an alloy wheel for the zero under Dubai’s fireworks','٢٠٢٧ بالذهبي وجنط مكان الصفر تحت الألعاب النارية في دبي')}">
        <span class="flash f1"></span><span class="flash f2"></span><span class="flash f3"></span><span class="flash f4"></span>
      </div>
      <div class="story">
        <p class="wish">${t("Happy New Year","كل عام وأنتم بخير")}</p>
        <h1 id="nyheading">${t('New Year.','سنة يديدة،')} <em>${t('New Wheels.','رنقات يديدة')}</em></h1>
      </div>
      <div class="ny-actions">
        <div class="ny-btns">
          <a href="${hasOffers ? '#offers' : root+'rims/'}" class="goldbtn">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4a1 1 0 0 1 1-1h8.2l8.9 9a1.4 1.4 0 0 1 0 2l-7 7a1.4 1.4 0 0 1-2 0L3 12z"/><circle cx="8.1" cy="8.1" r="1.55"/></svg>${offers}</a>
          <a href="#tyres" class="clearbtn">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/></svg>${t('Find Tyres by Size','ابحث حسب المقاس')}</a>
        </div>
        <div class="ny-van">
          <svg aria-hidden="true" width="23" height="23" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.8"><path d="M5 22H2V8h17v14h-8m8-10h6l5 6v4h-3m-6 0h-2m1-5h9M6 12h8m-8 4h5"/><circle cx="8" cy="22" r="3"/><circle cx="24" cy="22" r="3"/></svg>
          <b>${t('Mobile tyre fitting','تركيب متنقل')}</b>
          <a href="${root}mobile-tyre-fitting-sharjah/">${t('Sharjah','الشارقة')}</a>
          <a href="${root}mobile-tyre-fitting-dubai/">${t('Dubai','دبي')}</a>
        </div>
      </div>
    </div>
  </section>`;
}
