import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { nearUAE, type Pin } from "./fitting";

// Loaded on demand. The default branch centre is a viewport, never a submitted pin.
export function createPicker(el:HTMLElement, centre:Pin, start:Pin|null, ar:boolean,
  choose:(pin:Pin)=>void, onState:(state:"loading"|"error"|"ready"|"offscreen")=>void) {
  const map=L.map(el,{
    minZoom:7, maxZoom:19, zoomControl:false, attributionControl:false,
    maxBounds:[[21.7,50.7],[27.3,57.3]], maxBoundsViscosity:1,
    scrollWheelZoom:false, doubleClickZoom:false, zoomAnimation:false,
  }).setView(start || centre,start ? 17 : 12);
  L.control.zoom({
    zoomInTitle:ar?"تكبير":"Zoom in",zoomOutTitle:ar?"تصغير":"Zoom out",
  }).addTo(map);
  L.control.attribution({prefix:false}).addTo(map);
  const tiles=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
    maxZoom:19, noWrap:true,
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
  });
  // A pin cannot be confirmed over a blank, missing or off-screen tile.
  let marker:L.Marker|undefined;
  const loaded=new Map<string,boolean>();
  const key=(x:number,y:number,z:number)=>[x,y,z].join("/");
  function refresh() {
    const z=map.getZoom();
    const point=marker?.getLatLng() || map.getCenter();
    if (!map.getBounds().contains(point)) return onState("offscreen");
    const tile=map.project(point,z).divideBy(tiles.getTileSize().x).floor();
    const state=loaded.get(key(tile.x,tile.y,z));
    onState(state===undefined?"loading":state?"ready":"error");
  }
  tiles.on("tileload tileerror tileunload",(e:L.LeafletEvent)=>{
    const {x,y,z}=(e as L.TileEvent).coords;
    if (e.type==="tileunload") loaded.delete(key(x,y,z));
    else loaded.set(key(x,y,z),e.type==="tileload");
    refresh();
  });
  map.on("moveend zoomend",refresh);
  tiles.addTo(map);
  refresh();
  const icon=L.divIcon({
    className:"kat-map-pin",iconSize:[42,51],iconAnchor:[21,50],
    html:'<svg aria-hidden="true" viewBox="0 0 42 51"><path d="M21 49C15 41 2 31 2 21a19 19 0 1 1 38 0c0 10-13 20-19 28Z" stroke="#151823" stroke-width="3" fill="#ffbf24"/><circle cx="21" cy="21" r="8" fill="#151823"/><circle cx="21" cy="21" r="4" fill="white"/></svg>',
  });
  function clear() {marker?.remove();marker=undefined;refresh();}
  function place(p:Pin,zoom=true) {
    if (!marker) {
      const label=ar?"موقع التركيب":"Fitting location";
      marker=L.marker(p,{icon,draggable:true,autoPan:true,title:label,alt:label}).addTo(map);
      marker.getElement()?.setAttribute("aria-label",label);
      marker.on("dragend",()=>select(marker!.getLatLng(),false));
    } else marker.setLatLng(p);
    if (zoom) map.setView(p,Math.max(map.getZoom(),17),{animate:false});
    refresh();
  }
  function select(p:Pin,zoom:boolean) {
    if (nearUAE(p)) place(p,zoom);
    else clear();
    choose(p);
  }
  if (start) place(start);
  map.on("click",e=>select(e.latlng,map.getZoom()<15));
  const keyboard=(e:KeyboardEvent)=>{
    if (e.key==="Enter" || e.key===" ") {
      if (e.target!==el && e.target!==marker?.getElement()) return;
      e.preventDefault();
      if (e.target===el) select(map.getCenter(),true);
      return;
    }
    const moves:Record<string,[number,number]>={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]};
    const delta=moves[e.key];
    if (!delta || e.target!==el && e.target!==marker?.getElement()) return;
    e.preventDefault();
    e.stopPropagation();
    const current=map.latLngToContainerPoint(marker?.getLatLng() || map.getCenter());
    const point=map.containerPointToLatLng(current.add(delta));
    select(point,false);
    map.panInside(point,{padding:[50,60],animate:false});
  };
  el.addEventListener("keydown",keyboard,true);
  const observer=new ResizeObserver(()=>map.invalidateSize({pan:false}));
  observer.observe(el);
  return {place,clear,remove(){
    el.removeEventListener("keydown",keyboard,true);
    observer.disconnect();
    tiles.off("tileload tileerror tileunload");
    map.off("moveend zoomend",refresh);
    map.remove();
  }};
}
