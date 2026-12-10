import {readFileSync,writeFileSync} from "node:fs";

const bread='<path d="M3 16c0-4 5-8 10-9 5-1 8 1 8 4 0 4-7 8-13 8-3 0-5-1-5-3Z M9 10l2 3m2-5 2 3m2-4 2 2"/>';
const slice='<path d="M4 4c5-1 12 2 16 7L5 21Z M5 7c5 0 9 2 12 5"/><circle cx="9" cy="12" r="1"/><circle cx="8" cy="16" r=".7"/>';
const cup='<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Zm12 1h2a2.5 2.5 0 0 1 0 5h-2M3 21h16M8 4l1 2m3-3 1 3"/>';
const menu='<path d="M5 4h13a1 1 0 0 1 1 1v15H6a2 2 0 0 1-2-2V6a2 2 0 0 1 1-2ZM8 9h7M8 13h6"/>';
const oven='<path d="M3 19v-5a9 9 0 0 1 18 0v5ZM7 19v-5a5 5 0 0 1 10 0v5M6 7l2 2m4-5v3m6 0-2 2"/>';
const locations=[["Studio","index.html",bread],["Pizza &amp; Pasta","pizza-pasta/index.html",slice],["Dessert &amp; Coffee","dessert-coffee/index.html",cup]];
const rim='<svg class="kitchen-glass-map" aria-hidden="true"><defs><filter id="kitchen-glass" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage result="map" width="100%" height="100%" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="map" scale="8" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>';
for(const [i,[,file]] of locations.entries()){
  const prefix=i?"../":"";
  const shortcuts=i?[["Menu","#menu",menu],i===1?["Oven","#counter",oven]:["Espresso bar","#counter",cup]]:[["Our cafés","#cafes",cup],["Services","#consultancy",menu]];
  const links=[...locations,...shortcuts].map(([label,url,icon],j)=>`<a href="${url.startsWith('#')?url:prefix+url}"${j===i?' aria-current="page"':''}${j>=3?' class="dock-shortcut"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${label}</span></a>`).join("");
  const glass=file==="dessert-coffee/index.html"?"":rim;
  const html=readFileSync(file,"utf8"),next=html.replace(/<!-- dock:start -->[\s\S]*?<!-- dock:end -->/,`<!-- dock:start -->${glass}<nav class="kitchen-dock" aria-label="Breaking Bread locations">${links}</nav><!-- dock:end -->`);
  if(html!==next)writeFileSync(file,next);
}
