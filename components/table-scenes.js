import {initializeTextMotion} from "./text-motion.js";
import {makeCounterScene} from "./counter-scene.js";
import {cloche} from "./table-models.js";
import {initializeMotion,prefersGentleMotion as gentle,subscribeToMotion} from "./motion-preference";
initializeMotion();
if(document.documentElement.dataset.site!=="coffee")initializeTextMotion();
const T=window.THREE;
function makeStage(el){
  const canvas=el.querySelector("canvas"),kind=el.dataset.stage;
  if(kind==="oven"||kind==="espresso")return makeCounterScene(el);
  if(kind!=="service"||!canvas)return null;
  let renderer;
  const context=T&&canvas.getContext("webgl2",{antialias:false,alpha:true,powerPreference:"low-power"});
  if(context){try{renderer=new T.WebGLRenderer({canvas,context,antialias:false,alpha:true,powerPreference:"low-power"});}catch{/* Keep the photographic poster visible. */}}
  if(!renderer){if(kind==="service")el.hidden=true;return null;}
  renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,60);
  camera.position.set(0,0,8);
  scene.add(new T.HemisphereLight(0xfff2dc,0x8c6950,2));
  const key=new T.DirectionalLight(0xffedd4,2.5);key.position.set(-3,5,5);scene.add(key);
  const rim=new T.DirectionalLight(0xffc982,1.65);rim.position.set(4,2,-2);scene.add(rim);
  const base=new T.Group();scene.add(base);
  const model=cloche();base.add(model);
  let visible=false,raf=0,last=0,elapsed=0,action="",actionStart=0,width=0,height=0,prepared=false;
  let x=0,aimX=0,drag=0,dragOrigin=null;
  function dimensions(){
    width=el.clientWidth;height=el.clientHeight;if(width<1||height<1)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,width<600?1.5:1.65));renderer.setSize(width,height,false);camera.aspect=width/height;
    const vertical=Math.max(3.15,4.32/camera.aspect);
    camera.position.z=vertical/(2*Math.tan(THREE.MathUtils.degToRad(17)));
    camera.updateProjectionMatrix();wake();
  }
  function draw(now){
    raf=0;if(!visible||document.hidden||!model||!height)return;
    if(!gentle())elapsed+=Math.min(.15,(now-(last||now))/1000);
    last=now;x+=(aimX-x)*.1;
    base.rotation.set(.47,-.24+(gentle()?0:x*.23+Math.sin(elapsed*.32)*.065)+drag,0);
    base.position.y=.05;
    model.userData.animate(elapsed,action,gentle()?2:(now-actionStart)/1000);
    renderer.render(scene,camera);if(!el.dataset.ready)el.dataset.ready="true";
    if(!gentle())wake();
  }
  function wake(){if(prepared&&!raf&&visible&&!document.hidden)raf=requestAnimationFrame(draw);}
  el.addEventListener("pointermove",e=>{
    if(gentle())return;const r=el.getBoundingClientRect();aimX=((e.clientX-r.left)/r.width-.5)*2;
    if(dragOrigin)drag=Math.max(-1.2,Math.min(1.2,dragOrigin.angle+(e.clientX-dragOrigin.x)/150));
    wake();
  });
  el.addEventListener("pointerdown",e=>{if(e.isPrimary&&!gentle()){dragOrigin={x:e.clientX,angle:drag};el.setPointerCapture(e.pointerId);}});
  el.addEventListener("lostpointercapture",()=>{dragOrigin=null;});el.addEventListener("pointerleave",()=>{aimX=0;});
  new ResizeObserver(dimensions).observe(el);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible){last=0;wake();}else{cancelAnimationFrame(raf);raf=0;}},{rootMargin:"35px"}).observe(el);
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();visible=false;delete el.dataset.ready;});
  canvas.addEventListener("webglcontextrestored",()=>{visible=true;dimensions();});
  dimensions();
  // Link the cloche shaders asynchronously before its first visible frame.
  renderer.compileAsync(scene,camera).then(()=>{prepared=true;wake();},()=>{prepared=true;wake();});
  return {wake,act(type){action=type;actionStart=performance.now();wake();}};
}
const stages=[],registry=new Map();
function registerStage(el){
  if(!registry.has(el)){
    const stage=makeStage(el);
    registry.set(el,stage);
    if(stage)stages.push(stage);
  }
  return registry.get(el);
}

for(const el of document.querySelectorAll("[data-stage]")){
  const near=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    near.disconnect();registerStage(el);
  },{rootMargin:"100px"});
  near.observe(el);
  // Prepare the homepage cloche while the page is idle, rather than blocking
  // the first scroll into Services with WebGL setup and shader compilation.
  if(document.documentElement.dataset.site==="studio"&&el.dataset.stage==="service"){
    const prepare=()=>{if(!document.hidden)registerStage(el);};
    if("requestIdleCallback" in window)requestIdleCallback(prepare,{timeout:2000});
    else setTimeout(prepare,1200);
  }
}
const wakeStages=()=>stages.forEach(stage=>stage.wake());
subscribeToMotion(wakeStages);
document.addEventListener("visibilitychange",wakeStages);
window.addEventListener("pageshow",wakeStages);
const counter=document.querySelector(".counter");
if(counter){
  const stage=counter.querySelector("[data-stage]");
  const status=counter.querySelector("[data-status]");
  for(const button of counter.querySelectorAll("[data-action]")){
    button.hidden=false;
    button.onclick=()=>{
      const action=button.dataset.action;registerStage(stage)?.act(action);
      status.textContent={turn:"The pizza has been turned.",pour:"An espresso shot has been poured.",scatter:"Cocoa has been scattered."}[action];
    };
  }

  const filters=document.querySelector(".filters");
  const buttons=filters.querySelectorAll("[data-filter]");
  const groups=document.querySelectorAll(".menu-list [data-category]");
  const menu=document.querySelector(".menu-model");
  const poster=menu?.querySelector("img:not([hidden])");
  const firstSrc=poster?.src,firstAlt=poster?.alt;
  const altPhoto=menu?.querySelector("[data-alternate]");
  filters.hidden=false;
  for(const button of buttons)button.onclick=()=>{
    const filter=button.dataset.filter;
    if(poster&&altPhoto){
      const alternate=filter==="Pizza"||filter==="Dessert";
      poster.src=alternate?altPhoto.src:firstSrc;
      poster.alt=alternate?(filter==="Pizza"?"Margherita with basil":"Cocoa-dusted tiramisu"):firstAlt;
      menu.setAttribute("aria-label",poster.alt);
    }
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    for(const group of groups){
      group.hidden=filter!=="All"&&filter!==group.dataset.category;
    }
  };
}
const service=document.querySelector(".studio-model");
if(service)document.querySelectorAll(".services details").forEach(details=>details.addEventListener("toggle",()=>{if(details.open)registry.get(service)?.act("lift");}));
const brief=document.querySelector("#brief");
if(brief){
  document.querySelectorAll("[data-brief]").forEach(b=>b.onclick=()=>brief.showModal());
  brief.querySelector(".close").onclick=()=>brief.close();
  brief.querySelector("form").onsubmit=e=>{
    e.preventDefault();const data=new FormData(e.target);
    const file=new Blob(["Breaking Bread / Project brief\n\nProject: "+data.get("project")+"\nFocus: "+data.get("interest")+"\n\n"+data.get("notes")+"\n"],{type:"text/plain;charset=utf-8"});
    const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download="Breaking-Bread-project-brief.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    brief.querySelector("#result").textContent="Your brief is ready in your downloads.";
  };
  brief.addEventListener("click",e=>{const r=brief.getBoundingClientRect();if(e.target===brief&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))brief.close();});
}
for(const el of document.querySelectorAll(".cafe-card")){
  el.addEventListener("pointermove",e=>{if(e.pointerType!=="mouse"||gentle())return;const r=el.getBoundingClientRect();el.style.setProperty("--ry",((e.clientX-r.left)/r.width*5-2.5)+"deg");el.style.setProperty("--rx",(2-(e.clientY-r.top)/r.height*4)+"deg");});
  el.addEventListener("pointerleave",()=>{el.style.removeProperty("--ry");el.style.removeProperty("--rx");});
}
