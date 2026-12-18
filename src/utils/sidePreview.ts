// Local illustration only. This component never uses a remote configurator or a storage service.
type Point={x:number;y:number};
type Translate=(en:string,ar:string)=>string;
type Rim={name:string;file:string;path:string};
// Wheel face ellipse on a 300 x 300 coordinate plane, excluding the barrel and printed label.
const faces:Record<string,number[]>={
  'Method 1056':[169,149,83,92],
  '7Seven 1742':[163,150,101,109],
  'Titania 5643 PM2':[163,146,102,115],
  'Titania Xtreme':[167,147,77,96],
  'Silver 1063':[157,143,104,121],
  'Titania TBA':[164,147,109,114],
  'Titania FF2131':[169,157,77,108],
};
const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E;

export function sidePreview(t:Translate){
  const panel=el('localStudio'), canvas=el<HTMLCanvasElement>('scene');
  const pen=canvas.getContext('2d')!;
  const input=el<HTMLInputElement>('localPhoto'),scale=el<HTMLInputElement>('scale');
  const message=el('visualMessage'),original=el('original');
  const scene=new Image();
  let current:Rim|undefined, face:HTMLImageElement|undefined, car:HTMLImageElement|undefined;
  let marks:Point[]=[],own=false,before=false,drag=-1,revision=0;
  const sample=[{x:318,y:679},{x:1315,y:679}];
  const customRadius=()=>Math.hypot(marks[0].x-marks[1].x,marks[0].y-marks[1].y)*0.089*Number(scale.value)/100;
  function clean(){
    revision++;drag=-1;marks=[];own=false;car=undefined;face=undefined;current=undefined;
    before=false;scale.value='100';input.value='';canvas.width=canvas.height=1;canvas.hidden=true;
    panel.hidden=true;message.textContent='';el('adjust').hidden=original.hidden=el('removePhoto').hidden=true;
  }
  function draw(){
    if(!current || !car)return;
    const s=Math.min(1,1920/Math.max(car.naturalWidth,car.naturalHeight));
    const w=Math.round(car.naturalWidth*s),h=Math.round(car.naturalHeight*s);
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
    pen.drawImage(car,0,0,w,h);
    canvas.hidden=false;canvas.classList.toggle('editable',own);
    el('removePhoto').hidden=!own;
    el('adjust').hidden=!own||marks.length<2;
    original.hidden=marks.length!==2 || !face;
    original.textContent=before?t('Show selected wheel','عرض الجنط المختار'):t('View original','عرض الأصل');
    el('visualTitle').textContent=(own?t('Your car','سيارتك'):'Patrol Y63')+'  /  '+current.name;
    if(own && marks.length<2){
      message.textContent=marks.length===0?t('Tap the centre of one wheel.','اضغط وسط إحدى العجلتين.'):t('Now tap the centre of the other wheel.','اضغط الآن وسط العجلة الأخرى.');
      for(const p of marks){
        pen.beginPath();pen.arc(p.x,p.y,Math.max(w,h)*0.013,0,Math.PI*2);
        pen.fillStyle='#ffcd32';pen.fill();pen.strokeStyle='black';pen.lineWidth=2;pen.stroke();
      }
      return;
    }
    message.textContent=own?t('Drag either centre to align it. Adjust the size below.','اسحب مركز كل عجلة لضبط موضعها وعدّل الحجم بالأسفل.'):
      t('AI illustration of a 2025 Patrol Y63 with a shop wheel. Independent of Wheel-Size.','صورة توضيحية بالذكاء الاصطناعي لباترول Y63 موديل 2025 مع جنط المتجر. مستقلة عن Wheel-Size.');
    if(before || !face || marks.length!==2)return;
    const [cx,cy,rx,ry]=faces[current.name];
    const r=own?customRadius():91;
    const x=face.naturalWidth/300,y=face.naturalHeight/300;
    for(const p of marks){
      pen.save();
      pen.translate(p.x,p.y);
      pen.beginPath();pen.arc(0,0,r+1,0,Math.PI*2);pen.clip();
      pen.fillStyle='#111';pen.fill();
      pen.imageSmoothingEnabled=true;pen.imageSmoothingQuality='high';
      pen.drawImage(face,(cx-rx)*x,(cy-ry)*y,2*rx*x,2*ry*y,-r,-r,2*r,2*r);
      const light=pen.createLinearGradient(0,-r,0,r);
      light.addColorStop(0,'rgba(15,12,8,.42)');light.addColorStop(.42,'rgba(12,9,4,.11)');
      light.addColorStop(1,'rgba(20,16,10,.19)');
      pen.fillStyle=light;pen.fillRect(-r,-r,2*r,2*r);
      pen.strokeStyle='#110e0a99';pen.lineWidth=Math.max(2,r*.05);pen.stroke();
      pen.restore();
    }
  }
  async function show(rim:Rim,allowSample:boolean){
    const seq=++revision;
    panel.hidden=false;current=rim;face=undefined;before=false;
    const part=new Image();part.src=rim.path;
    if(!own){
      canvas.hidden=true;
      el('visualTitle').textContent=rim.name;
      if(allowSample){
        if(!scene.src)scene.src=panel.dataset.scene!;
        message.textContent=t('Loading Patrol illustration…','جارٍ تحميل صورة الباترول…');
      }else{
        car=undefined;marks=[];original.hidden=true;
        message.textContent=t('Use your own side photo to see this wheel on your car.','يمكنك تجربة هذا الجنط على صورة جانبية لسيارتك.');
      }
    }
    try{
      await part.decode();
      if(seq!==revision)return;
      face=part;
      if(!own && allowSample){
        await scene.decode();if(seq!==revision)return;
        car=scene;marks=sample.map(p=>({...p}));
      }
      draw();
    }catch{
      if(seq===revision){canvas.hidden=true;message.textContent=t('Image unavailable. Choose another wheel or photo.','تعذر عرض الصورة. اختر جنطاً أو صورة أخرى.');}
    }
  }
  el('usePhoto').onclick=()=>input.click();
  let demo=false;
  input.onchange=async()=>{
    const photo=input.files?.[0];input.value='';
    if(!photo||!current)return;
    if(!/^image\/(jpeg|webp|png)$/i.test(photo.type)||photo.size>16*1024*1024){
      message.textContent=t('Choose a JPG, PNG or WebP up to 16 MB.','اختر صورة JPG أو PNG أو WebP حتى 16 ميجابايت.');return;
    }
    const img=new Image(),url=URL.createObjectURL(photo),seq=++revision;
    try{
      img.src=url;await img.decode();
      if(seq!==revision)return;
      if(img.naturalWidth<250||img.naturalHeight<160)throw Error();
      car=img;own=true;marks=[];before=false;scale.value='100';
      if(!face){await show(current,demo);}else draw();
      panel.scrollIntoView({block:'nearest'});
    }catch{
      if(seq===revision)message.textContent=t('Choose a clear side photo in JPG, PNG or WebP.','اختر صورة جانبية واضحة بصيغة JPG أو PNG أو WebP.');
    }finally{URL.revokeObjectURL(url);}
  };
  el('removePhoto').onclick=()=>{
    const chosen=current;clean();if(chosen)void show(chosen,demo);
  };
  el('position').onclick=()=>{marks=[];before=false;drag=-1;scale.value='100';draw()};
  original.onclick=()=>{before=!before;draw()};
  scale.oninput=()=>{before=false;draw()};
  function position(e:PointerEvent):Point{
    const b=canvas.getBoundingClientRect();
    const fraction=(n:number)=>Math.min(1,Math.max(0,n));
    return {x:fraction((e.clientX-b.left)/b.width)*canvas.width,y:fraction((e.clientY-b.top)/b.height)*canvas.height};
  }
  canvas.onpointerdown=e=>{
    if(!own || !e.isPrimary || !car)return;
    const p=position(e);
    before=false;
    if(marks.length<2){
      if(marks.length && Math.abs(p.x-marks[0].x)<canvas.width*.09)return;
      drag=marks.push(p)-1;
    }else{
      drag=marks.findIndex(m=>Math.hypot(p.x-m.x,p.y-m.y)<Math.max(customRadius()*1.35,canvas.width*.04));
      if(drag<0)return;
    }
    canvas.setPointerCapture(e.pointerId);draw();
  };
  canvas.onpointermove=e=>{
    if(!own||drag<0||!canvas.hasPointerCapture(e.pointerId))return;
    const p=position(e);
    if(marks.length===2 && Math.abs(marks[1-drag].x-p.x)<canvas.width*.09)return;
    marks[drag]=p;draw();
  };
  canvas.onlostpointercapture=()=>{drag=-1};
  return {clean,select:(rim:Rim,allowSample:boolean)=>{demo=allowSample;void show(rim,demo)}};
}
