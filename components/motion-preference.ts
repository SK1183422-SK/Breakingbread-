const system = matchMedia("(prefers-reduced-motion: reduce)");
const event = "breakingbread:motion";

export function prefersGentleMotion() {
  return system.matches || document.documentElement.hasAttribute("data-user-paused");
}
export function subscribeToMotion(listener: () => void) {
  system.addEventListener("change",listener);
  window.addEventListener(event,listener);
  return () => {system.removeEventListener("change",listener);window.removeEventListener(event,listener);};
}
export function initializeMotion() {
  const button=document.querySelector<HTMLButtonElement>("[data-ambient]");
  const apply=()=>{
    const quiet=prefersGentleMotion();
    document.documentElement.dataset.siteMotion=quiet?"gentle":"on";
    if(button){button.hidden=system.matches;button.setAttribute("aria-pressed",String(quiet));button.textContent=quiet?"Resume page motion":"Pause page motion";}
  };
  if(button)button.onclick=()=>{
    const paused=document.documentElement.toggleAttribute("data-user-paused");
    try{sessionStorage.setItem("bb-motion-paused",paused?"1":"0");}catch{}
    window.dispatchEvent(new Event(event));
  };
  apply();subscribeToMotion(apply);
}
