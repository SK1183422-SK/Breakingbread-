import {initializeTextMotion} from "./text-motion.js";
import {makeCounterScene} from "./counter-scene.js";
import {initializeMotion,prefersGentleMotion as gentle,subscribeToMotion} from "./motion-preference";
initializeMotion();
if(document.documentElement.dataset.site!=="coffee")initializeTextMotion();
const stages=[],registry=new Map();
function registerStage(el){
  if(!registry.has(el)){
    const kind=el.dataset.stage;
    const stage=kind==="oven"||kind==="espresso"?makeCounterScene(el):null;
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
