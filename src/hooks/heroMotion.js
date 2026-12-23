import { useEffect, useRef, useState } from "react";

const prefersReduced = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

const finePointer = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;

/**
 * Ease-out-expo count-up for hero stat numbers.
 * Marketing surface (rare tier) — the delight budget lives here.
 * Reduced motion: renders the final value immediately.
 */
export function useCountUp(target, { decimals = 0, duration = 1300, delay = 0 } = {}) {
  // Captured once — reduced motion: initial state IS the final value, no motion
  const [reduced] = useState(prefersReduced);
  const [value, setValue] = useState(() => (reduced ? target : 0));

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (now) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setValue(target * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, delay, reduced]);

  return value.toFixed(decimals);
}

/**
 * Magnetic hover for the CTAs — decorative pointer tracking, near-imperceptible
 * by design (tens-of-times/day tier): 7px max pull, trailing via transition,
 * physical scale on press. Fine pointers only, disabled for reduced motion.
 */
export function useMagnetic({ strength = 0.16, max = 7 } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced() || !finePointer()) return;

    let raf = 0;
    let x = 0;
    let y = 0;
    const apply = (scale = 1) => {
      // At rest (identity) CLEAR the transform instead of writing
      // translate(0,0) scale(1): a kept transform would hold the button on
      // a composited layer and render its label blurry between hovers.
      if (x === 0 && y === 0 && scale === 1) {
        el.style.transform = "";
        return;
      }
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale})`;
    };
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      x = Math.max(-max, Math.min(max, dx * strength));
      y = Math.max(-max, Math.min(max, dy * strength));
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          apply();
        });
      }
    };
    const onLeave = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      x = 0;
      y = 0;
      apply();
    };
    const onDown = () => apply(0.97);
    const onUp = () => apply();

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.style.transform = "";
    };
  }, [strength, max]);

  return ref;
}

/**
 * Spatial exit: hero copy fades + soft-blurs as the visitor scrolls away
 * (the natural upward scroll carries it; `rate` adds a slight linger).
 * transform/opacity/filter only, rAF-throttled, listener only attached while
 * the hero is in view, cleared at the top. The blur is a desktop luxury —
 * fine pointers only — and everything is disabled for reduced motion.
 */
export function useScrollParallax({ rate = 0.16, fade = 0.5, blur = 0 } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced()) return;
    // Filter blurs repaint the layer every frame — keep that cost on desktop
    const canBlur = blur > 0 && finePointer();

    let ticking = false;
    const update = () => {
      ticking = false;
      const y = Math.max(0, window.scrollY || 0);
      if (y <= 4) {
        el.style.transform = "";
        el.style.opacity = "";
        if (canBlur) el.style.filter = "";
        return;
      }
      const p = Math.min(1, y / (el.offsetHeight || 1));
      // Integer translate — fractional offsets keep the copy subpixel-shifted
      // after the scroll stops (soft text). Whole pixels stay crisp.
      el.style.transform = `translate3d(0, ${Math.round(y * rate)}px, 0)`;
      el.style.opacity = (1 - p * fade).toFixed(3);
      if (canBlur) el.style.filter = `blur(${(p * blur).toFixed(1)}px)`;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          window.addEventListener("scroll", onScroll, { passive: true });
          update();
        } else {
          window.removeEventListener("scroll", onScroll);
        }
      },
      { threshold: 0 }
    );
    io.observe(el);

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      el.style.transform = "";
      el.style.opacity = "";
      if (canBlur) el.style.filter = "";
    };
  }, [rate, fade, blur]);

  return ref;
}

/** Cursor position over an element as --px / --py (-1 to 1). CSS moves the
 *  hero's layers by different amounts, which reads as depth. Mouse only. */
export function usePointerDepth() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return undefined;
    let raf = 0;
    const letters = [...el.querySelectorAll(".hero-word > span")];
    let spots = []; // letter centres as offsets inside the hero, re-measured now and then
    let measuredAt = -1e4;
    const measure = () => {
      measuredAt = performance.now();
      const r = el.getBoundingClientRect();
      spots = letters.map((n) => {
        const b = n.getBoundingClientRect();
        return { n, x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top, h: b.height };
      });
    };
    const move = (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        el.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
        if (performance.now() - measuredAt > 1500) measure();
        const mx = e.clientX - r.left;
        const my = e.clientY - r.top;
        spots.forEach(({ n, x, y, h }) => {
          const near = Math.max(0, 1 - Math.hypot(mx - x, (my - y) * 1.3) / h);
          n.style.setProperty("--lift", (near * near * (3 - 2 * near)).toFixed(3));
        });
      });
    };
    const leave = () => { el.style.setProperty("--px", 0); el.style.setProperty("--py", 0); letters.forEach((n) => n.style.setProperty("--lift", 0)); };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);
  return ref;
}
