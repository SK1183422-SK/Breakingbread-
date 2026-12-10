import {prefersGentleMotion} from "./motion-preference";

// Animate the original text elements so selection, wrapping and accessible names stay intact.
const selector = [
  "h1","h2","h3","h4","p","blockquote","dt","dd","summary","label","small",
  "a:not(.cafe-card):not(.skip)","button",".kicker",".eyebrow",
  ".scene-name",".scene-number",".review-index",".passage-label",".passage-progress-label > span"
].join(",");
const excluded = ".sr-only,.visually-hidden,[role=status],.review-inactive,[hidden],dialog:not([open])";

export function initializeTextMotion() {
  const targets = new Set();
  const visible = new Set();
  const entrances = new WeakMap();
  let phase = 0;
  function enter(el) {
    if (document.hidden || el.closest(excluded) || !el.getClientRects().length) return;
    entrances.get(el)?.cancel();
    if(prefersGentleMotion())return;
    const control = el.matches("button,a,summary") || (el.id==="hero-title" && document.getElementById("fluid-root"));
    const frames = control
      ? [{opacity:.76},{opacity:1}]
      : [{opacity:.62,translate:"0 .20em"},{opacity:1,translate:"0 0"}];
    entrances.set(el, el.animate(frames,{duration:720,easing:"cubic-bezier(.16,1,.3,1)"}));
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const el = entry.target;
      if (entry.isIntersecting) {
        visible.add(el);
        el.dataset.inkVisible = "";
        enter(el);
      } else {
        visible.delete(el);
        delete el.dataset.inkVisible;
      }
    }
  });
  function register(el) {
    if (targets.has(el) || el.closest(".sr-only,.visually-hidden,svg,.kitchen-story,.photo-hero,.kitchen-dock,.cafe-film,.food-study") || !el.textContent.trim()) return;
    targets.add(el);
    el.dataset.ink = el.matches("button,a,summary") ? "control" : "type";
    el.style.setProperty("--ink-delay", (-.53 * (phase++ % 9)) + "s");
    observer.observe(el);
  }
  function scan(root) {
    if (root.matches(selector)) register(root);
    root.querySelectorAll(selector).forEach(register);
  }
  function replay(root) {
    if (!root) return;
    for (const el of visible) if (root.contains(el)) enter(el);
  }
  scan(document.body);
  new MutationObserver(records => {
    const changed = new Set();
    for (const record of records) {
      if (record.type === "attributes") changed.add(record.target);
      else if (record.type === "characterData") {
        const el = record.target.parentElement?.closest(selector);
        if (el) changed.add(el);
      } else {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1) scan(node);
          else if (node.nodeType === 3 && record.target.matches?.(selector)) changed.add(record.target);
        }
        for (const node of record.removedNodes) {
          if (node.nodeType !== 1 || node.isConnected) continue;
          for (const el of [node,...node.querySelectorAll("[data-ink]")]) {
            targets.delete(el); visible.delete(el); observer.unobserve(el);
          }
        }
      }
    }
    for (const el of changed) replay(el);
  }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["hidden","open","aria-hidden","aria-pressed"]});
  const replayPage = () => { if (!document.hidden) requestAnimationFrame(() => replay(document.body)); };
  document.addEventListener("visibilitychange",replayPage);
  window.addEventListener("pageshow",replayPage);
  document.addEventListener("click", event => {
    const link = event.target.closest?.('a[href^="#"],[data-filter],[data-change]');
    if (!link) return;
    const root = link.hash ? document.getElementById(link.hash.slice(1))
      : link.closest(".menu-section,.opening");
    requestAnimationFrame(() => replay(root));
  });
}
