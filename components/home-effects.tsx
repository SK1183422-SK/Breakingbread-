import { createRoot } from "react-dom/client";
import "./pill-nav";
import { useSyncExternalStore } from "react";
import { ForestPassageHero } from "@/components/ui/forest-passage-hero";
import { AnimatedTestimonials, type ReviewPhoto } from "@/components/ui/animated-testimonials";
import { prefersGentleMotion, subscribeToMotion } from "./motion-preference";
import bread from "../assets/bread.webp";

function useGentleMotion() {
  return useSyncExternalStore(subscribeToMotion, prefersGentleMotion);
}
function Approach() {
  return <ForestPassageHero still={useGentleMotion()}/>;
}
function Reviews({ photos }: { photos: ReviewPhoto[] }) {
  return <AnimatedTestimonials photos={photos} still={useGentleMotion()}/>;
}
const approachRoot = document.getElementById("passage-root");
if (approachRoot) createRoot(approachRoot).render(<Approach/>);
const reviewsRoot = document.getElementById("testimonials-root");
if (reviewsRoot) {
  const photos = Array.from(document.querySelectorAll<HTMLImageElement>(".cafe-card img"),
    photo => ({ src: photo.src, alt: photo.alt }));
  photos.splice(1, 0, { src: bread, alt: "A warm loaf being torn open at the table" });
  createRoot(reviewsRoot).render(<Reviews photos={photos}/>);
}
