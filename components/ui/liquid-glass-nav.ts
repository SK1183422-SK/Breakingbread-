// Keep the links and native URL fragments functional before enhancement.
export function attachGlassNavigation(nav: HTMLElement) {
  const rail = nav.querySelector<HTMLElement>(".glass-rail")!;
  const links = Array.from(rail.querySelectorAll<HTMLAnchorElement>("a"));
  const sections = links.map(link => document.getElementById(link.hash.slice(1))!);
  const lens = rail.querySelector<HTMLElement>(".glass-lens")!;
  const map = nav.querySelector<SVGFEImageElement>("feImage")!;
  let active = -1, pending = 0;
  let gesture: { id: number; x: number; y: number; sliding: boolean } | null = null;
  let ignoreClickUntil = 0;
  function move(index: number) {
    lens.style.transform = "translateX(" + index * 100 + "%)";
  }
  function select(index: number) {
    if (index !== active) {
      active = index;
      links.forEach((link, i) => {
        if (i === index) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
    if (!gesture?.sliding) move(active);
  }
  function sync() {
    pending = 0;
    let index = 0;
    for (let i = 1; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= innerHeight * .43) index = i;
    }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) index = links.length - 1;
    select(index);
  }
  function schedule() { if (!pending) pending = requestAnimationFrame(sync); }
  function position(x: number) {
    const rect = rail.getBoundingClientRect();
    return Math.max(0, Math.min(links.length - 1, (x - rect.left) / rect.width * links.length - .5));
  }
  function cancel() {
    gesture = null;
    nav.classList.remove("dragging");
    move(active);
  }
  nav.addEventListener("pointerdown", e => {
    if (e.button === 0 && e.isPrimary) gesture = {id:e.pointerId, x:e.clientX, y:e.clientY, sliding:false};
  });
  nav.addEventListener("dragstart", e => e.preventDefault());
  nav.addEventListener("pointermove", e => {
    const bounds = nav.getBoundingClientRect();
    nav.style.setProperty("--glint-x", (e.clientX - bounds.left) + "px");
    if (!gesture || gesture.id !== e.pointerId) return;
    const x = Math.abs(e.clientX - gesture.x), y = Math.abs(e.clientY - gesture.y);
    if (!gesture.sliding && x > 8 && x > y * 1.45) {
      gesture.sliding = true;
      nav.setPointerCapture(e.pointerId);
      nav.classList.add("dragging");
    }
    if (gesture.sliding) move(position(e.clientX));
  });
  nav.addEventListener("pointerup", e => {
    if (!gesture || gesture.id !== e.pointerId) return;
    const wasSliding = gesture.sliding;
    cancel();
    if (wasSliding) {
      const index = Math.round(position(e.clientX));
      ignoreClickUntil = performance.now() + 350;
      links[index].focus({preventScroll:true});
      links[index].click();
    }
  });
  nav.addEventListener("pointercancel", cancel);
  nav.addEventListener("lostpointercapture", cancel);
  nav.addEventListener("pointerleave", () => { if (!gesture?.sliding) cancel(); });
  nav.addEventListener("click", e => {
    if (e.detail && performance.now() < ignoreClickUntil) { e.preventDefault(); return; }
    const link = (e.target as Element).closest("a");
    if (link) select(links.indexOf(link as HTMLAnchorElement));
  });
  nav.addEventListener("keydown", e => {
    const current = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (current === -1 || e.altKey || e.metaKey || e.ctrlKey) return;
    const next: Record<string, number> = {ArrowRight:(current+1)%links.length, ArrowLeft:(current+links.length-1)%links.length, Home:0, End:links.length-1};
    if (e.key in next) {e.preventDefault();links[next[e.key]].focus({preventScroll:true});}
  });
  // A capsule normal map bends the underlying picture only near the glass rim.
  function buildRim() {
    const w = nav.clientWidth, h = nav.clientHeight;
    const c = document.createElement("canvas"); c.width=w; c.height=h;
    const ctx=c.getContext("2d"); if(!ctx||w<2||h<2)return;
    const pixels=ctx.createImageData(w,h),radius=h/2;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const dx=x-Math.max(radius,Math.min(w-radius,x)),dy=y-radius;
      const dist=Math.hypot(dx,dy),edge=Math.max(0,1-Math.abs(radius-3-dist)/7);
      const scale=100*edge*edge/Math.max(1,dist), k=(y*w+x)*4;
      pixels.data[k]=128+dx*scale; pixels.data[k+1]=128+dy*scale;
      pixels.data[k+2]=128; pixels.data[k+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    map.setAttribute("href",c.toDataURL());
    nav.classList.add("optics-ready");
    schedule();
  }
  new ResizeObserver(buildRim).observe(nav);
  const sizes=new ResizeObserver(schedule); sections.forEach(section=>sizes.observe(section));
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("hashchange",schedule);
  window.addEventListener("pageshow",schedule);
  sync();
}
