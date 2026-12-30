const hero = document.querySelector('[data-kat-drive]');
if (hero) mount(hero);

function mount(root) {
  const el = s => root.querySelector(s);
  const area = el('.nd-stage'), toggle = el('[data-toggle]'), film = el('dialog');
  const slides = [...root.querySelectorAll('[data-slide]')];
  const video = el('video'), play = el('[data-film]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 830px)');
  const rtl = document.documentElement.dir === 'rtl';
  const colours = ['#ff422d','#daecff','#ffa728','#438aff','#ffcf17'];
  let canvas = el('canvas'), ready = false, busy = false, paint, worker;
  let paused = reduced.matches, onScreen = false, drag, index = 0, angle = 0, roll = 0;
  let loop = 0, last = 0, clock = 0, elapsed = 0, enter = false, pose = 1.02;
  let size, dirty = true;
  const ease = t => t*t*(3-2*t);
  const visible = () => onScreen && !document.hidden && !document.querySelector('dialog[open]');
  function request() {
    dirty = true;
    if (ready && !loop && !busy && visible()) loop = requestAnimationFrame(tick);
  }
  function resize() {
    const x = area.clientWidth, y = area.clientHeight;
    if (!x || !y) return;
    const r = Math.min(2,Math.max(1.2,devicePixelRatio||1),1350/x,835/y);
    size = {w:Math.round(x*r),h:Math.round(y*r),center:mobile.matches?.5:rtl?.445:.555};
    request();
  }
  function labels() {
    root.style.setProperty('--nd-light',colours[index]);
    slides.forEach((button,i)=>button.setAttribute('aria-pressed',String(index===i)));
    toggle.setAttribute('aria-label',paused?toggle.dataset.start:toggle.dataset.stop);
    toggle.dataset.paused=String(paused);
    area.setAttribute('aria-label',slides[index].getAttribute('aria-label')+' · '+area.dataset.hint);
  }
  function select(i,byUser=true) {
    index=(i+slides.length)%slides.length;
    if(byUser) paused=true;
    enter=!reduced.matches; angle=roll=elapsed=last=0;
    pose=enter?.23:1.02;
    labels(); request();
  }
  function painted() {
    busy=false;
    root.classList.add('nd-live');
    if (dirty || (!paused || enter) && !drag) request();
  }
  function tick(now) {
    loop=0;
    if (!visible() || !size || !ready) {last=0;return}
    if(last && now-last<37 && !drag && (!paused||enter)) {request(); return}
    const dt=last?Math.min((now-last)/1000,.15):0;
    last=now;
    if (!drag && (!paused || enter)) {
      clock+=dt; elapsed+=dt;
      if(enter){
        const k = Math.min(elapsed/.77,1);
        pose=.23+.79*k;
        if(k===1) {enter=false;elapsed=0}
      } else if(elapsed>=4.42) select(index+1,false);
      else if(elapsed>3.57) pose=1.63+.83*ease((elapsed-3.57)/.85);
      else pose=1.02+.61*ease(elapsed/3.57);
    }
    const current = {...size,id:index,t:pose,turn:angle,spin:roll,clock};
    busy=true; dirty=false;
    if (worker) worker.postMessage(current);
    else {paint(current); painted()}
  }
  async function fallback() {
    if(worker) {
      worker.terminate(); worker=null;
      const c=canvas.cloneNode(false);
      canvas.replaceWith(c); canvas=c;
    }
    ready=false; busy=false;
    root.classList.remove('nd-live');
    try {
      const { setup } = await import('./paint.js');
      paint=await setup(canvas); ready=true; request();
    } catch {
      root.classList.add('nd-static');
      area.removeAttribute('tabindex');
      toggle.hidden=true;
      slides.forEach(b=>b.disabled=true);
    }
  }
  function start() {
    if (!canvas.transferControlToOffscreen || !window.Worker || !window.createImageBitmap) return fallback();
    try {
      worker=new Worker(new URL('./paint.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>{
        if(data==='ready') {ready=true;request()}
        else if(data==='painted') painted();
        else fallback();
      };
      worker.onerror=fallback;
      const surface=canvas.transferControlToOffscreen();
      worker.postMessage({canvas:surface},[surface]);
    } catch { fallback() }
  }
  slides.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
  toggle.onclick=()=>{
    paused=!paused; enter=false; last=elapsed=0;
    if(!paused){angle=roll=0;pose=1.02}
    labels();request();
  };
  area.onkeydown=e=>{
    if (e.key==='ArrowRight'||e.key==='ArrowLeft') {
      e.preventDefault(); select(index+(e.key==='ArrowRight'?1:-1));
    }
    if(e.key===' ') {e.preventDefault();toggle.click()}
  };
  area.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || !ready)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,roll,moved:false};
    area.setPointerCapture(e.pointerId);
  };
  area.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    if(!drag.moved){drag.moved=true;paused=true;enter=false;pose=1.02;labels()}
    angle=drag.angle+dx*5/area.clientHeight; roll=drag.roll+dy*3/area.clientHeight;
    request();
  };
  area.onpointerup=area.onpointercancel=area.onlostpointercapture=e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const step=!drag.moved&&e.type==='pointerup';
    drag=null;last=0;
    if(step)select(index+1); else request();
  };
  play.onclick=()=>{
    film.showModal();
    if(!video.hasAttribute('src')) video.src=video.dataset.src;
    video.currentTime=0;
    video.play().catch(()=>{ /* Native playback controls remain available. */ });
  };
  el('[data-exit]').onclick=()=>film.close();
  film.onclick=e=>{ if(e.target===film)film.close() };
  const resume=()=>{last=0; request()};
  film.addEventListener('close',()=>{video.pause();resume()});
  document.addEventListener('close',resume,true);
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('pageshow',resume);
  reduced.addEventListener('change',()=>{
    paused=reduced.matches;enter=false;pose=1.02;elapsed=last=0;labels();request();
  });
  new ResizeObserver(resize).observe(area);
  new IntersectionObserver(([entry])=>{
    onScreen=entry.isIntersecting;
    if(onScreen)resume();
  }).observe(area);
  labels();resize();start();
}
