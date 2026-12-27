// One observation per page, deliberately independent of leads and sales.
// A trusted action indicates interaction, not proof that a visitor is human.
export function measureShopAction(doc: Document, send: (action:string)=>void) {
  let recorded = false;
  function collect(event: Event) {
    if (recorded || !event.isTrusted || doc.visibilityState!=="visible") return;
    const el = event.target;
    if (!(el instanceof Element)) return;
    const action = event.type==="change"
      ? el.closest("[data-website-order] input[name=units], [data-website-order] input[name=branch]") ? "order_option"
        : el.closest("[data-dimension], .size-search select, [data-four]") ? "filter" : ""
      : el.closest("[data-compare-go], [data-compare-all], [data-compare-size]") ? "compare"
      : el.closest("a[data-size], a[data-brand-guide], a[data-product-brand]") ? "catalogue"
      : el.closest("[data-quick-open], [data-place-order]") ? "review" : "";
    if(!action)return;
    recorded=true;
    doc.removeEventListener("click",collect,true);
    doc.removeEventListener("change",collect,true);
    try { send(action); } catch { /* measurement must never affect the form */ }
  }
  doc.addEventListener("click",collect,true);
  doc.addEventListener("change",collect,true);
}
