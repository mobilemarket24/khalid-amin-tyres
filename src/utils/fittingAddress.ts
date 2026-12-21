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
    // Keep both attempts tied to this dialog. A tap, drag, close or newer
    // request invalidates late responses before they can move a selected pin.
    const active=()=>id===request && dialog.open;
    function attempt(precise:boolean) {
      const failed=(error?:GeolocationPositionError)=>{
        if (!active()) return;
        if (precise && (error?.code===2 || error?.code===3)) {
          hint=t("Trying an approximate location. You can tap the map now.",
            "نحاول تحديد موقعك التقريبي. يمكنك الضغط على الخريطة الآن.");
          display();
          attempt(false);
          return;
        }
        cancelGPS();
        if (error?.code===1) {
          hint=t("Location access is off. Allow it in your browser or tap the map.",
            "الوصول إلى الموقع متوقف. اسمح به في المتصفح أو اضغط على الخريطة.");
        } else if (error?.code===3) {
          hint=t("Location timed out. Tap the target to retry or tap your entrance on the map.",
            "انتهت مهلة تحديد الموقع. اضغط على رمز الموقع للمحاولة مجدداً أو حدّد المدخل على الخريطة.");
        } else {
          hint=t("No location from this device. Check location settings or tap your entrance on the map.",
            "لم يحدّد الجهاز موقعك. تحقّق من إعدادات الموقع أو حدّد المدخل على الخريطة.");
        }
        display();
      };
      try {
        navigator.geolocation.getCurrentPosition(({coords})=>{
          if (!active()) return;
          pick({lat:coords.latitude,lng:coords.longitude});
          if (candidate) {
            map?.place(candidate);
            if (!precise || coords.accuracy>80)
              hint=t("Approximate location. Move the pin to your entrance.","الموقع تقريبي. حرّك الدبوس إلى المدخل.");
          } else map?.clear();
          display();
        },failed,precise
          ? {maximumAge:0,enableHighAccuracy:true,timeout:10000}
          : {maximumAge:30000,enableHighAccuracy:false,timeout:7000});
      } catch { failed(); }
    }
    attempt(true);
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
