import { nearUAE, pinArea, readPin, type Pin } from "./fitting";

export function setupFittingAddress(fit:HTMLElement, ar:boolean, branch:()=>string) {
  const q = <T extends HTMLElement = HTMLElement>(s:string)=>fit.querySelector<T>(s)!;
  const t = (en:string,arabic:string)=>ar?arabic:en;
  const box = q("[data-area]");
  const centres:Record<string,Pin> = JSON.parse(box.dataset.centres!);
  const area = q<HTMLInputElement>('[name="area"]');
  const directions = q<HTMLInputElement>("[data-pin-note]");
  const dialog = q<HTMLDialogElement>("[data-pin-dialog]");
  const status = q("[data-map-status]");
  const save = q<HTMLButtonElement>("[data-confirm-pin]");
  const edit = q("[data-edit-pin]");
  const recenter = q<HTMLButtonElement>("[data-recenter]");
  const locate = q<HTMLButtonElement>("[data-use-gps]");
  const gps = !!window.isSecureContext && !!navigator.geolocation;
  locate.disabled = recenter.disabled = !gps;
  if (!gps) locate.textContent=t("GPS unavailable","الموقع غير متاح");

  let pin:Pin|null = null;
  let candidate:Pin|null = null;
  let session = 0;
  let request = 0;
  let map:ReturnType<typeof import("./fittingMap").createPicker>|undefined;
  let state:"loading"|"error"|"ready"|"offscreen"="loading";
  let hint = "";
  const check = t("Check the pin before you confirm.", "تأكّد من مكان الدبوس قبل الاعتماد.");
  const choose = t("Tap to place your pin.", "اضغط لتحديد موقعك.");
  const fallback = t("Map unavailable. Type your address below.", "الخريطة غير متاحة. اكتب العنوان يدوياً.");
  const outside = t("Choose a location in the UAE.", "اختر موقعاً داخل الإمارات.");
  function display() {
    const pending=recenter.getAttribute("aria-busy")==="true";
    status.textContent = state==="error" ? fallback :
      state==="offscreen" ? t("Tap the map to move your pin here.","اضغط على الخريطة لنقل الدبوس إلى هنا.") :
      state==="loading" && candidate && !pending ? t("Loading the map…","جارٍ تحميل الخريطة…") : hint;
    save.disabled = state!=="ready" || !candidate || !map || pending;
  }
  function cancelGPS() {
    request++;
    recenter.removeAttribute("aria-busy");
    recenter.disabled = !gps;
  }
  function resetMap() {
    session++;
    cancelGPS();
    map?.remove();
    map=undefined;
    candidate=null;
    state="loading";
    save.disabled=true;
    status.textContent="";
  }
  function sync(mobile:boolean) {
    if (!mobile) {
      if (dialog.open) dialog.close();
      resetMap();
      pin=null;
      directions.value="";
      directions.setCustomValidity("");
    }
    box.hidden=!mobile;
    q("[data-address-choices]").hidden=!!pin;
    q("[data-pin-summary]").hidden=!pin;
    area.disabled=!mobile || !!pin;
    area.required=!area.disabled;
    directions.disabled=!mobile || !pin;
  }
  function manual() {
    if (dialog.open) dialog.close();
    resetMap();
    pin=null;
    directions.value="";
    directions.setCustomValidity("");
    sync(true);
    area.focus();
  }
  function pick(p:Pin) {
    cancelGPS();
    candidate=nearUAE(p) ? {lat:p.lat,lng:p.lng} : null;
    hint=candidate ? check : outside;
    display();
  }
  function locateNow() {
    if (!gps || !dialog.open) return;
    const id=++request;
    recenter.setAttribute("aria-busy","true");
    recenter.disabled=true;
    hint=t("Finding your location…","جارٍ تحديد موقعك…");
    display();
    const denied=(e?:GeolocationPositionError)=>{
      if (id!==request || !dialog.open) return;
      cancelGPS();
      hint=e?.code===1
        ? t("Location access is off. Tap the map or type your address.","لم تسمح بالوصول إلى موقعك. اضغط على الخريطة أو اكتب العنوان.")
        : t("Location unavailable. Tap the map or type your address.","تعذّر تحديد موقعك. اضغط على الخريطة أو اكتب العنوان.");
      display();
    };
    try {
      navigator.geolocation.getCurrentPosition(({coords})=>{
        if (id!==request || !dialog.open) return;
        pick({lat:coords.latitude,lng:coords.longitude});
        if (candidate) {
          map?.place(candidate);
          if (coords.accuracy>80)
            hint=t("Approximate location. Move the pin to your entrance.","الموقع تقريبي. حرّك الدبوس إلى المدخل.");
        } else map?.clear();
        display();
      },denied,{maximumAge:0,enableHighAccuracy:true,timeout:10000});
    } catch { denied(); }
  }
  async function open(useGPS:boolean) {
    if (dialog.open || box.hidden) return;
    resetMap();
    const current=session;
    candidate=pin;
    hint=pin ? check : choose;
    dialog.showModal();
    dialog.scrollTop=0;
    display();
    if (useGPS) locateNow();
    try {
      const { createPicker }=await import("./fittingMap");
      if (current!==session || !dialog.open) return;
      map=createPicker(q("[data-map-canvas]"),centres[branch()] || centres.dubai,candidate,ar,pick,
        value=>{state=value;display();});
      display();
    } catch {
      if (current!==session || !dialog.open) return;
      cancelGPS();
      state="error";
      display();
    }
  }
  area.oninput=()=>area.setCustomValidity("");
  directions.oninput=()=>directions.setCustomValidity("");
  locate.onclick=()=>void open(true);
  q("[data-pick-map]").onclick=edit.onclick=()=>void open(false);
  q("[data-cancel-pin]").onclick=()=>dialog.close();
  q("[data-remove-pin]").onclick=q("[data-type-address]").onclick=manual;
  dialog.onclose=()=>{if (!dialog.open) resetMap();};
  recenter.onclick=locateNow;
  save.onclick=()=>{
    if (!dialog.open || save.disabled || !candidate) return;
    pin=candidate;
    area.value="";
    area.setCustomValidity("");
    dialog.close();
    sync(true);
    edit.focus({preventScroll:true});
  };
  return {
    sync,
    value() {
      const text=area.value.trim();
      const result=pin ? pinArea(pin,directions.value) :
        text.length>=2 && text.length<=64 && /[a-z0-9ء-ي]/i.test(text) &&
          !/[<>\u0000-\u001f\u007f]/.test(text) && !readPin(text) ? text : null;
      if (!result) {
        const input=pin ? directions : area;
        input.setCustomValidity(pin
          ? t("Check your building or gate details.","تحقّق من تفاصيل المبنى أو البوابة.")
          : t("Enter a valid address or choose a pin.","اكتب عنواناً صحيحاً أو حدّد موقعاً على الخريطة."));
        input.reportValidity();
      }
      return result;
    },
  };
}
