import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const previews = [
  { topic: "Menu development", quote: "We cut our opening menu down to dishes our small kitchen could serve well, even with every table full." },
  { topic: "Kitchen planning", quote: "Walking an order from the till to the pass helped us see exactly where the Saturday queue was slowing down." },
  { topic: "Concept development", quote: "Once we knew who we were cooking for, choosing the coffee, the counter and even the chairs felt easier." },
];
export type ReviewPhoto = { src: string; alt: string };

function ReviewRibbon() {
  return <div className="review-band">
    <div className="review-tape">
      <span>In every bottle, </span>
      <svg className="ribbon-bottle" viewBox="0 0 88 112" aria-hidden="true">
        <g transform="rotate(18 44 56)">
          <path d="M35 12h18v7H35zM37 20v18c0 9-11 12-11 27v29q0 7 7 7h22q7 0 7-7V65c0-15-11-18-11-27V20M27 62q17 7 34 0M27 88q17 7 34 0" />
          <path d="M44 69q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8Z" fill="currentColor" />
        </g>
        <path d="m16 24 10 5M24 7l8 11M69 30l12-2" />
      </svg>
      <span>discover the undeniable </span>
      <svg className="ribbon-curl" viewBox="0 0 180 78" aria-hidden="true">
        <path d="M3 49C39 12 87 15 90 41S44 70 58 33 128 13 174 46m-30 4 31-3-11-24" />
      </svg>
      <em>Real Magic </em>
      <svg className="ribbon-stars" viewBox="0 0 92 90" aria-hidden="true">
        <path d="M35 8Q38 43 67 47 38 50 35 82 31 51 4 47 31 44 35 8ZM73 3Q74 19 88 21 74 22 73 38 71 23 59 21 71 19 73 3Z" fill="currentColor" />
      </svg>
      <span>of sharing pure </span>
      <em>Refreshment </em>
      <svg className="ribbon-wave" viewBox="0 0 152 72" aria-hidden="true">
        <path d="M3 34Q21 6 39 34T75 34 111 34 147 34M3 50Q21 22 39 50T75 50 111 50 147 50" />
      </svg>
      <span>that brings us </span>
      <em>Together</em>
      <svg className="ribbon-heart" viewBox="0 0 100 94" aria-hidden="true">
        <path d="M50 83C18 62 5 46 8 27 10 8 35 1 49 29 62 2 93 10 92 32 91 52 70 71 50 83ZM18 31q1-10 9-10" />
      </svg>
    </div>
  </div>;
}

function MasonryGallery({ photos, still }: { photos: ReviewPhoto[]; still: boolean }) {
  const gallery = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const container = gallery.current!;
    const tiles = Array.from(container.children) as HTMLElement[];
    const faces = tiles.map(tile => tile.firstElementChild as HTMLElement);
    let ready = false;
    let frame = 0;
    let geometry: { width: number; columns: number; gap: number; sizes: number[] } | undefined;
    let positions: { x: number; y: number }[] = [];
    let height = -1;
    function layout() {
      const styles = getComputedStyle(container);
      const columns = Number(styles.getPropertyValue("--columns"));
      const gap = parseFloat(styles.columnGap);
      const sizes = tiles.map(tile => tile.offsetHeight);
      const containerWidth = container.clientWidth;
      if (geometry && geometry.width === containerWidth && geometry.columns === columns &&
        geometry.gap === gap && sizes.every((size, index) => size === geometry!.sizes[index])) return;
      geometry = { width: containerWidth, columns, gap, sizes };
      const heights = Array<number>(columns).fill(0);
      const width = (containerWidth + gap) / columns;
      const nextPositions: typeof positions = [];
      tiles.forEach((tile, index) => {
        const column = heights.indexOf(Math.min(...heights));
        const position = { x: width * column, y: heights[column] };
        nextPositions.push(position);
        heights[column] += sizes[index] + gap;
        if (positions[index]?.x === position.x && positions[index]?.y === position.y) return;
        if (ready && !still) {
          gsap.to(tile, { ...position, duration: .42, ease: "power3.out", overwrite: true });
        } else gsap.set(tile, position);
      });
      positions = nextPositions;
      const nextHeight = Math.max(...heights) - gap;
      if (height !== nextHeight) {
        height = nextHeight;
        container.style.height = height + "px";
      }
      ready = true;
    }
    layout();
    // Measure the actual quotes as well as the images so text can reflow at any zoom.
    const sizing = new ResizeObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        layout();
      });
    });
    tiles.forEach(tile => sizing.observe(tile));
    const observer = new IntersectionObserver(entries => {
      if (still) return;
      const entering = entries.filter(entry => entry.isIntersecting).map(entry => entry.target);
      if (entering.length) {
        gsap.fromTo(entering, { opacity: 0, y: 55 },
          { opacity: 1, y: 0, duration: .92, ease: "power3.out",
            stagger: .085, overwrite: "auto", clearProps: "opacity" });
      }
    });
    if (!still) faces.forEach(face => observer.observe(face));
    return () => {
      observer.disconnect();
      sizing.disconnect();
      cancelAnimationFrame(frame);
      gsap.killTweensOf([...tiles, ...faces]);
      gsap.set(faces, { clearProps: "all" });
    };
  }, [still]);

  // Alternate photographs and quotes in source order for narrow screens.
  const tiles = photos.flatMap((photo, index) => [
    <img src={photo.src} key={photo.alt} alt={photo.alt} loading="lazy" />,
    <div key={previews[index].topic} className={"review-quote quote-" + index}>
      <blockquote>“{previews[index].quote}”</blockquote>
      <div className="review-topic">{previews[index].topic}</div>
    </div>
  ]);
  function zoom(element: HTMLElement, scale: number) {
    if (still) return;
    gsap.to(element.firstElementChild, { scale, duration: .4, ease: "power2.out", overwrite: "auto" });
  }
  return <div className="review-masonry" ref={gallery}>
    {tiles.map(tile => <div className="review-tile" key={tile.key}
      onMouseEnter={event => zoom(event.currentTarget, .966)}
      onMouseLeave={event => zoom(event.currentTarget, 1)}>{tile}</div>)}
  </div>;
}

export function AnimatedTestimonials({ photos, still }: { photos: ReviewPhoto[]; still: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The large approach section above us finishes laying out after the browser's first hash jump.
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (location.hash !== "#testimonials" || navigation?.type !== "navigate") return;
    const controller = new AbortController();
    const cancel = () => controller.abort();
    for (const type of ["wheel", "pointerdown", "touchstart", "keydown"]) {
      window.addEventListener(type, cancel, { passive: true, signal: controller.signal });
    }
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      if (!controller.signal.aborted && location.hash === "#testimonials") {
        document.getElementById("testimonials")?.scrollIntoView({ behavior: "instant" });
      }
      cancel();
    }));
    return cancel;
  }, []);
  useLayoutEffect(() => {
    if (still) return;
    const panel = stage.current!;
    const root = panel.parentElement!;
    const tape = panel.querySelector<HTMLElement>(".review-tape")!;
    const mast = document.querySelector<HTMLElement>(".mast")!;
    let travel = 0;
    let duration = 0;
    const measure = () => {
      const offset = getComputedStyle(mast).position === "sticky" ? mast.offsetHeight : 0;
      travel = Math.max(0, tape.scrollWidth - panel.clientWidth);
      duration = Math.round(travel * .55);
      if (root.style.getPropertyValue("--review-offset") !== offset + "px") {
        root.style.setProperty("--review-offset", offset + "px");
      }
      if (root.style.getPropertyValue("--review-travel") !== duration + "px") {
        root.style.setProperty("--review-travel", duration + "px");
      }
    };
    measure();
    // Only the sentence translates. Native scrolling carries the wall on after its last word.
    const tween = gsap.to(tape, { x: () => -travel, ease: "none", scrollTrigger: {
      trigger: root,
      start: () => "top top+=" + root.style.getPropertyValue("--review-offset"),
      end: () => "+=" + duration,
      scrub: .3,
      invalidateOnRefresh: true,
      onRefreshInit: measure
    } });
    let frame = 0;
    const sizes = new WeakMap<Element, { width: number; height: number }>();
    const observer = new ResizeObserver(entries => {
      let changed = false;
      for (const entry of entries) {
        const box = entry.borderBoxSize[0];
        const size = box ? { width: box.inlineSize, height: box.blockSize } : entry.target.getBoundingClientRect();
        const previous = sizes.get(entry.target);
        if (!previous || Math.abs(size.width - previous.width) > .5 || Math.abs(size.height - previous.height) > .5) {
          sizes.set(entry.target, { width: size.width, height: size.height });
          changed = true;
        }
      }
      if (!changed || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        ScrollTrigger.refresh();
      });
    });
    // A font swap or an expanded service above the wall can move both endpoints.
    for (const el of [tape, panel, mast, document.querySelector("#approach"), document.querySelector("#consultancy")]) {
      if (!el) continue;
      const { width, height } = el.getBoundingClientRect();
      sizes.set(el, { width, height });
      observer.observe(el, { box: "border-box" });
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      tween.scrollTrigger?.kill();
      tween.revert();
      root.style.removeProperty("--review-offset");
      root.style.removeProperty("--review-travel");
    };
  }, [still]);
  return <div ref={stage} className="review-stage" data-still={still}>
    <ReviewRibbon />
    <div className="review-wall">
      <div className="review-intro">
        <div>
          <div className="eyebrow dark">Client testimonials</div>
          <h2 id="review-heading">At the <em>table.</em></h2>
        </div>
        <p className="review-preview">Design preview · Sample testimonials</p>
      </div>
      <MasonryGallery photos={photos} still={still} />
    </div>
  </div>;
}
