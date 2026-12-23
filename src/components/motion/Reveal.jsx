import { motion, useReducedMotion } from "framer-motion";
import { EASE_OUT } from "./ease";

/* ─────────────────────────────────────────────────────────────────────────────
   <Reveal /> — the one scroll-reveal primitive (v22).

   rise 28px (transform only) · 600ms · ease [0.22, 1, 0.36, 1]
   viewport={{ once: true, amount: 0.05 }} — plays once per page load.
   `from="left|right"` slides in from that side (timeline cards).
   prefers-reduced-motion → no motion.
   Fallback: if IntersectionObserver never fires, framer-motion's whileInView
   degrades to visible; the App-level RevealFallback also sweeps .animate-on-scroll.
   ────────────────────────────────────────────────────────────────────────── */
export default function Reveal({
  children,
  className = "",
  delay = 0,
  from = "up", // "up" | "left" | "right" | "none"
  as = "div",
  ...rest
}) {
  const reduced = useReducedMotion();

  const hidden = {}; // never hidden: content is readable before it settles
  if (!reduced) {
    if (from === "left") hidden.x = -36;
    else if (from === "right") hidden.x = 36;
    else if (from === "up") hidden.y = 28;
  }

  const shown = {};
  if (!reduced) {
    if (from === "left" || from === "right") shown.x = 0;
    else if (from === "up") shown.y = 0;
  }

  const Comp = motion[as] || motion.div;
  return (
    <Comp
      className={className}
      initial={hidden}
      whileInView={shown}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: reduced ? 0.25 : 0.6, ease: EASE_OUT, delay: reduced ? 0 : delay }}
      {...rest}
    >
      {children}
    </Comp>
  );
}
