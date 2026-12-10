import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { gsap } from "gsap";
import { Menu, X } from "lucide-react";
import { prefersGentleMotion, subscribeToMotion } from "./motion-preference";

type Item = { label: string; href: string };
const compact = matchMedia("(max-width: 959px)");
function watchWidth(refresh: () => void) {
  compact.addEventListener("change", refresh);
  return () => compact.removeEventListener("change", refresh);
}

function Pill({ item, active, motion }: { item: Item; active: boolean; motion: boolean }) {
  const link = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    if (!motion) return;
    const element = link.current!;
    const circle = element.querySelector<HTMLElement>(".hover-circle")!;
    const label = element.querySelector(".pill-label");
    const replacement = element.querySelector(".pill-label-hover");
    let timeline: gsap.core.Timeline;
    const animate = () => {
      const inside = element.matches(":hover, :focus-visible");
      timeline.timeScale(inside ? 1 : 1.35);
      if (inside) timeline.play();
      else timeline.reverse();
    };
    // Use the actual pill width, including changes when the local font loads.
    const layout = () => {
      const w = element.clientWidth, h = element.clientHeight;
      if (!w || !h) return;
      const radius = (w * w / 4 + h * h) / (2 * h);
      const diameter = Math.ceil(2 * radius) + 2;
      const depth = Math.ceil(radius - Math.sqrt(Math.max(0, radius * radius - w * w / 4))) + 1;
      timeline?.kill();
      gsap.set(circle, { width: diameter, height: diameter, bottom: -depth,
        xPercent: -50, transformOrigin: "50% " + (diameter - depth) + "px" });
      timeline = gsap.timeline({ paused: true, defaults: { ease: "power3.out", duration: .42 } })
        .fromTo(circle, { scale: 0 }, { scale: 1.22 }, 0)
        .fromTo(label, { y: 0 }, { y: -h }, 0)
        .fromTo(replacement, { y: h, opacity: 0 }, { y: 0, opacity: 1 }, 0);
      animate();
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(element);
    const events = ["mouseenter", "mouseleave", "focus", "blur"];
    events.forEach(event => element.addEventListener(event, animate));
    return () => {
      events.forEach(event => element.removeEventListener(event, animate));
      observer.disconnect();
      timeline?.kill();
      gsap.set([circle, label, replacement], { clearProps: "all" });
    };
  }, [motion]);
  return <li>
    <a ref={link} className="pill-link" href={item.href} aria-current={active ? "location" : undefined}>
      <span className="hover-circle" aria-hidden="true" />
      <span className="pill-stack">
        <span className="pill-label">{item.label}</span>
        <span className="pill-label-hover" aria-hidden="true">{item.label}</span>
      </span>
    </a>
  </li>;
}

function PillNav({ items, brand }: { items: Item[]; brand: HTMLAnchorElement }) {
  const mobile = useSyncExternalStore(watchWidth, () => compact.matches);
  const still = useSyncExternalStore(subscribeToMotion, prefersGentleMotion);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(items[0].href);
  const list = useRef<HTMLUListElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const entered = useRef(false);

  useLayoutEffect(() => {
    const sections = items.filter(item => item.href.startsWith("#")).map(item => ({
      href: item.href, section: document.getElementById(item.href.slice(1))!
    }));
    let frame = 0;
    let currentHref = items[0].href;
    const update = () => {
      frame = 0;
      const threshold = innerHeight * .3;
      let next = items[0].href;
      for (const { href, section } of sections) {
        if (section.getBoundingClientRect().top <= threshold) next = href;
      }
      if (next !== currentHref) {
        currentHref = next;
        setActive(next);
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [items]);

  useLayoutEffect(() => {
    const logo = brand.querySelector("svg")!;
    const links = list.current!.children;
    const initial = !entered.current;
    entered.current = true;
    if (still) return;
    const intro = gsap.context(() => {
      if (!initial) return;
      gsap.from(logo, { scale: .3, transformOrigin: "center", duration: .72, ease: "back.out(1.7)" });
      if (!mobile) gsap.from(links, { x: -15, opacity: 0, stagger: .055, duration: .5, ease: "power2.out" });
    });
    const spin = () => {
      gsap.to(logo, { rotation: 360, transformOrigin: "center", duration: .85, ease: "elastic.out(1,.55)",
        overwrite: true, onComplete: () => { gsap.set(logo, { rotation: 0 }); } });
    };
    brand.addEventListener("mouseenter", spin);
    brand.addEventListener("focus", spin);
    return () => {
      brand.removeEventListener("mouseenter", spin);
      brand.removeEventListener("focus", spin);
      gsap.killTweensOf(logo);
      intro.revert();
      gsap.set(logo, { clearProps: "transform" });
    };
  }, [brand, mobile, still]);

  useLayoutEffect(() => {
    const menu = list.current!;
    if (!mobile) {
      setOpen(false);
      gsap.set(menu, { clearProps: "all" });
      return;
    }
    const transition = gsap.to(menu, { autoAlpha: open ? 1 : 0, y: open ? 0 : -14,
      duration: still ? 0 : open ? .38 : .22, ease: open ? "power3.out" : "power2.in" });
    return () => { transition.kill(); };
  }, [mobile, open, still]);

  useLayoutEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!list.current!.parentElement!.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return <>
    <button ref={toggle} type="button" className="pill-toggle" aria-expanded={open}
      aria-controls="site-pills" aria-label={open ? "Close navigation" : "Open navigation"}
      onClick={() => setOpen(!open)}>
      {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
    </button>
    <ul id="site-pills" ref={list} inert={mobile && !open}
      onClick={event => { if ((event.target as Element).closest("a")) setOpen(false); }}>
      {items.map(item => <Pill key={item.href} item={item} active={item.href === active} motion={!still && !mobile} />)}
    </ul>
  </>;
}

// Keep the static brand, CTA and real file/fragment links usable during startup.
const mast = document.querySelector<HTMLElement>(".mast")!;
const nav = mast.querySelector("nav")!;
const brand = mast.querySelector<HTMLAnchorElement>(".brand")!;
const index = document.querySelector(".studio-index");
const items = Array.from((index ?? nav).querySelectorAll("a"), a => ({
  href: a.getAttribute("href")!, label: a.textContent!.trim()
}));
if (!index) {
  const page = document.querySelector(".kitchen-dock a[aria-current] span")!;
  items.unshift({ label: page.textContent!, href: "#top" });
}
nav.classList.add("pill-nav");
mast.classList.add("with-pills");
createRoot(nav).render(<PillNav items={items} brand={brand} />);
