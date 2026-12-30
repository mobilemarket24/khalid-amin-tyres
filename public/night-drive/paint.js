import { NightDrive } from './engine.js';

const parts = [
  {"face":[0,1050,288],"lip":[290,700,192],"wall":[484,700,192],"ink":[678,1050,288]},
  {"face":[968,1050,148],"lip":[1118,700,99],"wall":[1219,700,99]},
  {"face":[1320,1050,212],"lip":[1534,700,141],"wall":[1677,700,141]},
  {"face":[1820,1050,227],"lip":[2049,700,151],"wall":[2202,700,151]},
  {"face":[2355,1050,194],"lip":[2551,700,129],"wall":[2682,700,129]}
];
const background = typeof document === 'undefined';
function layer(w,h) {
  if (background) return new OffscreenCanvas(w,h);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  return canvas;
}
async function load(src) {
  const uri = new URL(src, import.meta.url);
  if (background) {
    const res = await fetch(uri);
    if (!res.ok) throw new Error('Image unavailable');
    return createImageBitmap(await res.blob());
  }
  const image = new Image();
  image.src = uri.href;
  await image.decode();
  return image;
}
export async function setup(stage) {
  const [sky,sheet] = await Promise.all([load('./circuit.webp'),load('./relief.webp')]);
  const ctx = stage.getContext('2d',{alpha:false});
  const wheel = layer(1,1);
  const badges = parts.map(spec=>Object.fromEntries(Object.entries(spec).map(([name,[y,w,h]])=>{
    const tile = layer(w,h);
    tile.getContext('2d').drawImage(sheet,0,y,w,h,0,0,w,h);
    return [name,tile];
  })));
  sheet.close?.();
  const draw = NightDrive.rig(wheel,{sky,badges});
  return function paint({w,h,id,t,turn,spin,clock,center}) {
    if(stage.width!==w||stage.height!==h) {
      stage.width=w; stage.height=h;
      const side = Math.max(360,Math.min(680,Math.round(h*.86)));
      wheel.width = wheel.height = side;
    }
    draw(ctx,w,h,id,t,{portrait:true,center,slow:true,turn,spin,clock});
  };
}
if (background) {
  let paint;
  self.onmessage = async ({data}) => {
    try {
      if(data.canvas) paint = await setup(data.canvas);
      else paint(data);
      self.postMessage(data.canvas ? 'ready' : 'painted');
    } catch { self.postMessage('fallback'); }
  };
}
