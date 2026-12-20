import Image from "next/image";
import { LOGO_URL } from "@/components/layout/site-info";

/**
 * Timing lives here, in CSS, on purpose: the splash starts with the first
 * paint and is gone 0.95s later whether or not any JavaScript has run. A JS
 * timer only starts after hydration, which on a slow phone kept the page
 * covered for several extra seconds.
 *
 * `visibility` is its own animation because browsers can only run an
 * opacity fade off the main thread when nothing else shares its keyframes —
 * and the main thread is busy hydrating at exactly this moment. Once
 * hidden, the overlay can't catch clicks or scrolling.
 */
const CSS = `
.preloader {
  animation: preloader-fade 0.35s ease-in-out 0.6s both, preloader-hide 0s linear 0.95s forwards;
}
.preloader-logo {
  animation: preloader-rise 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.preloader-line {
  animation: preloader-draw 0.45s cubic-bezier(0.65, 0, 0.35, 1) 0.1s both;
}
@keyframes preloader-fade { from { opacity: 1; } to { opacity: 0; } }
@keyframes preloader-hide { to { visibility: hidden; } }
@keyframes preloader-rise { from { opacity: 0; transform: translateY(12px); } }
@keyframes preloader-draw { from { transform: scaleX(0); } }
@media (prefers-reduced-motion: reduce) {
  .preloader-logo, .preloader-line { animation: none; }
}
`;

/**
 * Branded load screen: logo settles in, a terracotta line draws under it,
 * then the whole thing fades away. Part of the server HTML, so it covers
 * the very first paint; it lives in the (site) layout, so client-side route
 * changes don't replay it.
 */
export default function Preloader() {
  return (
    <div className="preloader fixed inset-0 z-[9998] flex flex-col items-center justify-center bg-cream">
      <style>{CSS}</style>
      <div className="preloader-logo">
        {/* unoptimized — local path, custom loader returns it unchanged regardless of width (see Navbar.tsx). */}
        <Image src={LOGO_URL} alt="DPI — Divya Padma Infosystem LLP" width={293} height={251} priority unoptimized className="h-24 w-auto sm:h-28" />
      </div>
      <div className="preloader-line mt-4 h-[2px] w-24 origin-left bg-terracotta" />
    </div>
  );
}
