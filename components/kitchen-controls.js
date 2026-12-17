import {prefersGentleMotion,subscribeToMotion} from "./motion-preference";
const site=document.documentElement.dataset.site,studio=site==="studio";
const ease=x=>x*x*(3-2*x);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function initializeStory(host) {
  const panels=[...host.querySelectorAll(".kitchen-panel")],tabs=[...host.querySelectorAll("[data-chapter]")];
  const track=host.querySelector(".kitchen-track"), stage=host.querySelector(".kitchen-stage");
  const play=host.querySelector("[data-play]"),layersButton=host.querySelector("[data-layers]");
  const coffee=document.documentElement.dataset.site==="coffee",layerChapter=studio?0:coffee?2:1;
  const playback={host,position:0,angle:0,layers:0,time:0,previous:0,to:0,wipe:1,redraw:null};
  let nextAngle=0,layerTarget=0,selected=0,playing=!prefersGentleMotion(),visible=false,frame=0;
  let transitionHeld=false;
  let last=0,chapterAge=0,from=0,elapsed=0,duration=0;
  function showControls(){
    tabs.forEach((button,i)=>button.setAttribute("aria-pressed",String(i===selected)));
    panels.forEach((panel,i)=>panel.setAttribute("aria-hidden",String(i!==selected)));
    const label=prefersGentleMotion()?"Next scene":playing?"Pause sequence":(!studio&&selected===2?"Replay sequence":"Play sequence");
    play.setAttribute("aria-label",label);play.dataset.playing=String(playing);play.title=label;
    layersButton.hidden=selected!==layerChapter;
    layersButton.textContent=studio?(layerTarget?"Bring halves together":"Break the bread"):(layerTarget?"Reassemble":"Explore layers");
    if(studio){
      host.querySelector(".scene-name").textContent=["Country sourdough","Margherita","Tiramisu"][selected];
      host.querySelector(".scene-number").textContent="0"+(selected+1)+" / 03";
      host.querySelectorAll("[data-dish-link]").forEach(link=>link.hidden=Number(link.dataset.dishLink)!==selected);
    }
    layersButton.setAttribute("aria-pressed",String(!!layerTarget));
    const poster=panels[layerChapter].querySelector("[data-open]");
    const source=layerTarget?poster.dataset.open:poster.dataset.rest;
    if(poster.getAttribute("src")!==source)poster.src=source;
    host.dataset.chapter=String(selected);host.dataset.playing=String(playing);
  }
  function position(value) {
    playback.position=value;
    if(studio){
      const weight=duration?ease(clamp(elapsed/duration,0,1)):1;
      playback.wipe=weight;
      panels.forEach((p,i)=>{
        p.style.visibility=i===selected||(i===playback.previous&&weight<1)?"visible":"hidden";
        p.style.clipPath=i===selected?"inset(0 0 0 "+(100*(1-weight))+"%)":"inset(0 "+(100*weight)+"% 0 0)";
      });
    }else track.style.transform="translateY("+(-100*value/3)+"%)";
    playback.redraw?.();
  }
  function go(index,manual=false){
    transitionHeld=false;scrollOrigin=null;
    if(manual)playing=false;
    playback.previous=playback.wipe<.5?playback.previous:selected;playback.to=clamp(index,0,2);
    selected=playback.to;from=playback.position;chapterAge=0;elapsed=0;layerTarget=0;
    duration=prefersGentleMotion()?0:studio?(selected===playback.previous?0:.65):.68*Math.min(1,Math.abs(selected-from));
    if(!duration)position(selected);
    showControls();wake();
  }
  function tick(now){
    frame=0;if(!visible||document.hidden){last=0;return;}
    const dt=last?Math.max(0,(now-last)/1000):0;last=now;
    const gentle=prefersGentleMotion();
    if(duration&&!transitionHeld){elapsed+=dt;const u=clamp(elapsed/duration,0,1);position(from+(selected-from)*ease(u));if(u===1)duration=0;}
    if(playing&&!gentle){
      playback.time+=dt;if(!duration)chapterAge+=dt;
      if(chapterAge>=(studio?7:[2.05,3.1,1.4][selected])){
        if(studio)go((selected+1)%3);else if(selected<2)go(selected+1);else{playing=false;showControls();}
      }
    }
    const blend=gentle?1:1-Math.exp(-9*dt);
    playback.layers+=(layerTarget-playback.layers)*blend;
    playback.angle+=(nextAngle-playback.angle)*blend;
    if(Math.abs(playback.layers-layerTarget)<.001)playback.layers=layerTarget;
    if(Math.abs(playback.angle-nextAngle)<.001)playback.angle=nextAngle;
    playback.redraw?.();
    if(playing||(duration&&!transitionHeld)||Math.abs(playback.layers-layerTarget)>.001||Math.abs(playback.angle-nextAngle)>.001)wake();
    else last=0;
  }
  function wake(){if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(tick);}
  // Native scroll drives the same track as the chapter buttons and opening film.
  // Hold each composition briefly before pushing into the next chapter.
  const runway=host.closest(".kitchen-runway");
  let lastScrollProgress=null,scrollOrigin=null,previousRaw=0;
  function anchorScroll(){
    if(!runway||prefersGentleMotion()||scrollOrigin)return;
    const rect=runway.getBoundingClientRect(),distance=rect.height-host.offsetHeight;
    const top=parseFloat(getComputedStyle(host).top)||0;
    if(distance>0&&rect.top<=top+2&&rect.bottom>top)scrollOrigin={raw:previousRaw,pose:playback.position};
  }
  window.addEventListener("wheel",anchorScroll,{passive:true});
  window.addEventListener("touchstart",anchorScroll,{passive:true});
  window.addEventListener("keydown",e=>{if(["PageDown","PageUp","ArrowDown","ArrowUp"," "].includes(e.key))anchorScroll();});
  function scrub(){
    if(!runway||prefersGentleMotion())return;
    const rect=runway.getBoundingClientRect(), distance=rect.height-host.offsetHeight;
    const inset=parseFloat(getComputedStyle(host).top)||0;
    if(distance<=0||rect.top>inset||rect.bottom<inset){lastScrollProgress=null;scrollOrigin=null;previousRaw=rect.top>inset?0:1;return;}
    const progress=clamp((inset-rect.top)/distance,0,1)*2;
    previousRaw=progress/2;
    if(lastScrollProgress===progress)return;
    const index=Math.floor(progress),fraction=progress-index;
    let next=index+ease(clamp((fraction-.19)/.62,0,1));
    if(scrollOrigin){
      const raw=progress/2,{raw:start,pose}=scrollOrigin;
      next=raw>=start ? pose+(2-pose)*(raw-start)/Math.max(1-start,.001) : pose*raw/Math.max(start,.001);
    }
    playback.time+=Math.min(.22,Math.abs(progress-(lastScrollProgress??progress))*2.8);
    lastScrollProgress=progress;duration=0;playing=false;layerTarget=0;
    const chapter=Math.round(next),changed=chapter!==selected||play.dataset.playing==="true";
    selected=chapter;position(next);if(changed||layersButton.getAttribute("aria-pressed")==="true")showControls();
    wake();
  }
  window.addEventListener("scroll",scrub,{passive:true});
  window.addEventListener("pageshow",()=>{last=0;wake();});
  host.querySelectorAll("[data-change]").forEach(b=>b.onclick=()=>go((selected+Number(b.dataset.change)+3)%3,true));
  tabs.forEach((button,i)=>{
    button.onclick=()=>go(i,true);
    button.onkeydown=e=>{
      if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
      e.preventDefault();
      const n=e.key==="Home"?0:e.key==="End"?2:(i+(e.key==="ArrowLeft"?2:1))%3;
      tabs[n].focus();go(n,true);
    };
  });
  play.onclick=()=>{
    if(prefersGentleMotion()){go((selected+1)%3,true);return;}
    if(playing){playing=false;transitionHeld=!!duration;}
    else{if(selected===2&&!studio&&!transitionHeld)go(0);transitionHeld=false;playing=true;}
    showControls();wake();
  };
  layersButton.onclick=()=>{playing=false;layerTarget=1-layerTarget;showControls();wake();};
  let drag=null;
  stage.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,angle:nextAngle};stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove=e=>{
    if(!drag)return;
    if(Math.abs(e.clientX-drag.x)>3){if(playing){playing=false;showControls();}
      nextAngle=drag.angle+(e.clientX-drag.x)*.012;wake();}
  };
  stage.onlostpointercapture=()=>{drag=null;};
  stage.onkeydown=e=>{
    if(!["ArrowLeft","ArrowRight"].includes(e.key))return;e.preventDefault();
    playing=false;nextAngle+=e.key==="ArrowLeft"?-.3:.3;showControls();wake();
  };
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;wake();}).observe(host);
  document.addEventListener("visibilitychange",()=>{last=0;wake();});
  subscribeToMotion(()=>{if(prefersGentleMotion()){playing=false;duration=0;position(selected);}showControls();wake();});
  host.dataset.enhanced="true";position(0);showControls();
  window.kitchenPlayback=playback;
  if(window.scrollY>0)scrub();
}
const host=document.querySelector(".kitchen-story");
if(host)initializeStory(host);
function glassDock(dock){
  const links=[...dock.querySelectorAll("a")];
  let geometry=[],geometryDirty=true,pointerX=Infinity,frame=0;
  function magnify(){
    frame=0;
    if(geometryDirty){
      geometry=links.map(link=>{
        const rect=link.getBoundingClientRect();
        return {link,center:rect.left+rect.width/2,width:rect.width||1};
      });
      geometryDirty=false;
    }
    for(const {link,center,width} of geometry){
      const distance=Math.abs(pointerX-center)/width;
      const weight=Math.exp(-1.02*distance*distance);
      link.style.setProperty("--mag",1+weight*.55);
      link.style.setProperty("--lift",-weight*8+"px");
    }
  }
  function schedule(x){
    pointerX=x;
    if(!frame)frame=requestAnimationFrame(magnify);
  }
  function invalidateGeometry(){
    geometryDirty=true;
    if(Number.isFinite(pointerX))schedule(pointerX);
  }
  dock.onpointerenter=e=>{
    if(e.pointerType!=="mouse"||prefersGentleMotion())return;
    geometryDirty=true;
    schedule(e.clientX);
  };
  dock.onpointermove=e=>{if(e.pointerType==="mouse"&&!prefersGentleMotion())schedule(e.clientX);};
  dock.onpointerleave=()=>{
    cancelAnimationFrame(frame);frame=0;pointerX=Infinity;
    for(const link of links){
      link.style.removeProperty("--mag");
      link.style.removeProperty("--lift");
    }
  };
  window.addEventListener("resize",invalidateGeometry,{passive:true});
  // Capsule signed-distance field adapted from dashersw/liquid-glass-js (MIT).
  // Encode its rim normals once per resize for the browser's live backdrop.
  const map=document.querySelector("#kitchen-glass feImage");
  if(!map)return;
  new ResizeObserver(()=>{
    invalidateGeometry();
    const w=dock.offsetWidth,h=dock.offsetHeight,r=h/2;
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext("2d"),pixels=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const nx=x-clamp(x,r,w-r),ny=y-r,d=Math.hypot(nx,ny),edge=1-clamp((r-d)/6,0,1);
      const i=(y*w+x)*4;pixels.data[i]=128+100*edge*nx/(d||1);
      pixels.data[i+1]=128+100*edge*ny/(d||1);pixels.data[i+2]=128;pixels.data[i+3]=255;
    }
    ctx.putImageData(pixels,0,0);map.setAttribute("href",canvas.toDataURL());
  }).observe(dock);
}
const dock=document.querySelector(".kitchen-dock");
if(dock){
  glassDock(dock);
  const offerings=document.querySelector("#consultancy .services-offerings");
  if(offerings){
    new IntersectionObserver(([entry])=>{
      dock.toggleAttribute("data-services-in-view",entry.isIntersecting);
    }).observe(offerings);
  }
}

const cafeBanner=document.querySelector(".cafes");
if(cafeBanner)new IntersectionObserver(([entry])=>cafeBanner.toggleAttribute("data-onscreen",entry.isIntersecting)).observe(cafeBanner);
