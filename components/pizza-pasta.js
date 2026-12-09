import {prefersGentleMotion, subscribeToMotion} from "./motion-preference";

const root = document.documentElement;
const hero = document.querySelector(".pizza-hero");
const menu = document.querySelector(".menu-section");
const spread = menu.querySelector(".menu-spread");
const dishes = menu.querySelector(".menu-list");
const trackViewport = matchMedia("(min-width: 1000px) and (min-height: 760px)");
let pendingFrame = 0;
let menuInView = false;
let manualTrack = false;

async function prepareHero() {
  const figure = hero.querySelector("[data-hero-photo]");
  const photo = figure.querySelector("img");
  try {
    await photo.decode();
  } catch {
    return;
  }

  // Curves follow the lifted wedge and the ends of its melted cheese at 1200px.
  const wedge = "M792 0H1200V330 C1193 354 1166 365 1146 369 C1114 388 1054 390 1026 404 C988 425 976 468 939 495 C895 526 850 538 798 542 C747 550 709 566 666 570 Q634 583 602 575 C625 539 644 513 654 485 C673 444 684 417 700 382 C709 356 723 325 737 302 C750 276 763 242 770 224 C779 199 784 167 792 142Z";
  const basil = "M387 407 Q404 394 425 405 Q461 415 478 446 Q492 468 489 484 Q470 475 452 475 Q418 470 397 453 Q380 441 387 407Z";
  const outlines = ["M0 0H1200V1200H0Z " + wedge, basil, wedge];
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  const defs = document.createElementNS(ns, "defs");
  svg.append(defs);
  const layers = document.createElement("div");
  layers.className = "slice-sheets";
  layers.setAttribute("aria-hidden", "true");

  outlines.forEach((outline, position) => {
    const id = `margherita-plane-${position}`;
    const clip = document.createElementNS(ns, "clipPath");
    clip.id = id;
    clip.setAttribute("clipPathUnits", "objectBoundingBox");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", outline);
    path.setAttribute("transform", "scale(.00083333333)");
    path.setAttribute("clip-rule", "evenodd");
    clip.append(path);
    defs.append(clip);

    const layer = new Image();
    layer.alt = "";
    layer.src = photo.currentSrc || photo.src;
    layer.className = `sheet sheet-${2 - position}`;
    layer.style.clipPath = `url(#${id})`;
    layers.append(layer);
  });

  figure.append(svg, layers);
  figure.dataset.layered = "";
}

prepareHero();

function endEntrance() {
  delete root.dataset.opening;
}

for (const type of ["pointerdown", "keydown", "scroll"]) {
  window.addEventListener(type, endEntrance, {once: true, passive: true, capture: true});
}

hero.querySelector("h1 em").addEventListener("animationend", endEntrance, {once: true});

function resetPointer() {
  hero.style.removeProperty("--hero-x");
  hero.style.removeProperty("--hero-y");
}

hero.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || prefersGentleMotion()) return;
  const bounds = hero.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  hero.style.setProperty("--hero-x", `${x * 62}px`);
  hero.style.setProperty("--hero-y", `${y * 42}px`);
});
hero.addEventListener("pointerleave", resetPointer);

function renderScroll() {
  pendingFrame = 0;
  if (prefersGentleMotion()) return;

  const heroBounds = hero.getBoundingClientRect();
  if (heroBounds.bottom > 0) {
    hero.style.setProperty("--hero-scroll", Math.max(0, -heroBounds.top / heroBounds.height).toFixed(3));
  }

  if (!menuInView || manualTrack || !trackViewport.matches || menu.querySelector("[data-category][hidden]")) return;
  const menuStyle = getComputedStyle(menu);
  const start = menu.getBoundingClientRect().top + parseFloat(menuStyle.paddingTop);
  const pin = parseFloat(getComputedStyle(spread).top);
  const travel = parseFloat(getComputedStyle(menu, "::after").height);
  if (!Number.isFinite(pin) || !(travel > 0)) return;
  const progress = Math.min(1, Math.max(0, (pin - start) / travel));
  dishes.scrollLeft = progress * (dishes.scrollWidth - dishes.clientWidth);
  dishes.style.setProperty("--menu-travel", progress.toFixed(3));
}

function queueScroll() {
  if (!pendingFrame) pendingFrame = requestAnimationFrame(renderScroll);
}

menu.dataset.track = "";
new IntersectionObserver(([entry]) => {
  menuInView = entry.isIntersecting;
  if (!menuInView) manualTrack = false;
  queueScroll();
}, {rootMargin: "80px"}).observe(menu);

dishes.addEventListener("wheel", event => {
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey) manualTrack = true;
}, {passive: true});
dishes.addEventListener("pointerdown", () => { manualTrack = true; }, {passive: true});
dishes.addEventListener("keydown", () => { manualTrack = true; });
dishes.addEventListener("scroll", () => {
  if (prefersGentleMotion() || (trackViewport.matches && !manualTrack)) return;
  const extent = dishes.scrollWidth - dishes.clientWidth;
  if (extent > 0) dishes.style.setProperty("--menu-travel", (dishes.scrollLeft / extent).toFixed(3));
}, {passive: true});

menu.querySelector(".filters").addEventListener("click", event => {
  if (!event.target.closest("[data-filter]")) return;
  dishes.scrollLeft = 0;
  dishes.style.removeProperty("--menu-travel");
  manualTrack = false;
  queueScroll();
});

const reveals = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    if (!prefersGentleMotion()) entry.target.dataset.inView = "";
    reveals.unobserve(entry.target);
  }
}, {threshold: .18});
document.querySelectorAll("[data-reveal]").forEach(element => reveals.observe(element));

window.addEventListener("scroll", queueScroll, {passive: true});
window.addEventListener("resize", queueScroll);
subscribeToMotion(() => {
  resetPointer();
  hero.style.removeProperty("--hero-scroll");
  dishes.style.removeProperty("--menu-travel");
  endEntrance();
  queueScroll();
});
queueScroll();
