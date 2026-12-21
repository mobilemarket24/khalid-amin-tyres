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
    KAT_STALE:'The data has changed. Refresh the page and review the prices again.',
    KAT_INVALID:'Check the price, quantity, sales unit and offer details.',
    KAT_OFFER_PRICE:'The offer must cost less than the regular price for the same quantity.',
    KAT_OVERLAP:'Another offer for this product overlaps at the same branch.',
    KAT_EXPIRED:'The offer has expired. Choose a new date range.',
    KAT_UNAVAILABLE:'At least one branch has insufficient stock. Check the branches and quantity.',
    KAT_NO_UNDO:'This change cannot be undone. Check the latest history entry.'
  }
  for(const [key,value] of Object.entries(known))if(message.includes(key))return value
  if(e?.code==='42501'||message.includes('KAT_FORBIDDEN'))return 'Sign in again with an administrator account.'
  return 'We could not confirm the save. Refresh the page and check the history before trying again.'
}

