// The only conversion from the dashboard's sales unit back to the product's storage unit.
// A complete tyre kit is already priced as one set. Cost is for local calculation only.
export function pricingPayload(version, prices, offers, lookup) {
  const expectation = id => {
    const row = lookup(id)
    if (!row || row.rawPrice === undefined || row.rawAlt === undefined) throw Error('KAT_STALE')
    return {id,slug:row.slug,old:row.rawPrice,alt:row.rawAlt}
  }
  return {
    version,
    prices: prices.map(({id,price})=>{
      const before=expectation(id)
      const multiplier=lookup(id).rim4?4:1
      const fils=Math.round(price*100)
      if (!Number.isSafeInteger(fils)||fils<=0||fils%multiplier||fils/100!==price) throw Error('KAT_INVALID')
      return {...before,price:fils/multiplier/100}
    }),
    offers: offers.map(({uid,id,deal,factor,start,end,branches,services,oil,stopped})=>({
      ...expectation(id),uid,deal,factor,start,end,branches,services,oil,stopped:Boolean(stopped)
    }))
  }
}

export function pricingError(e) {
  const message=String(e?.message||'')
  const known={
    KAT_STALE:'اطلاعات قبلی تغییر کرده است. صفحه را تازه کن و قیمت‌ها را دوباره بررسی کن.',
    KAT_INVALID:'قیمت، تعداد یا مشخصات آفر معتبر نیست. مبلغ و واحد فروش را بررسی کن.',
    KAT_OFFER_PRICE:'قیمت آفر باید از مبلغ عادی همان تعداد کمتر باشد.',
    KAT_OVERLAP:'زمان دو آفر در یک شعبه برای این محصول تداخل دارد.',
    KAT_EXPIRED:'زمان آفر تمام شده است. یک بازهٔ معتبر انتخاب کن.',
    KAT_UNAVAILABLE:'تعداد کافی در یکی از شعبه‌ها ثبت نشده است. شعبه و تعداد را بررسی کن.',
    KAT_NO_UNDO:'این مرحله قابل بازگردانی نیست. آخرین سابقه را بررسی کن.'
  }
  for(const [key,value] of Object.entries(known))if(message.includes(key))return value
  if(e?.code==='42501'||message.includes('KAT_FORBIDDEN'))return 'برای این کار باید دوباره با دسترسی مدیر وارد شوی.'
  return 'نتیجهٔ ثبت مشخص نشد. برای جلوگیری از ثبت دوباره، ابتدا صفحه را تازه کن و سابقه را ببین.'
}

