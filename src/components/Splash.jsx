import { useCallback, useEffect, useRef, useState } from "react";
import { usePortfolio } from "../hooks/usePortfolio";
import "../styles/Splash.css";

/* Splash, "power on": two eyes open in the dark, the studio beams swing in and
   a green disc rises behind the robot, "Welcome" lands and ripples as he waves.
   To leave, that disc fills the screen and shrinks into the hero's own disc,
   so the splash turns into the page.

   The robot is a pre-rendered clip of the real 3D model (assets-src/capture),
   so there is no WebGL here and nothing can stall. Plays once per tab.
   Click / key / Skip ends it early. Owns the ready handoff (html.is-ready +
   "sa:ready") that starts the hero entrance. */

const CLIP = "/robot/greet.avif";
const TOTAL = 3700; // ms from the clip's first frame to the exit (matches Splash.css)
const EXIT = 1050; // ms for the disc to fill the screen and land in the hero
const WAIT = 3500; // slow network: how long the clip may take before the site shows without it
const SEEN_KEY = "sa-splash-seen";
const WORD = "Welcome";

function shouldSkip() {
  if (typeof window === "undefined") return true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (navigator.connection?.saveData) return true;
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}
function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* private mode: intro just plays again */
  }
}

export default function Splash() {
  const { personal } = usePortfolio();
  const [skip] = useState(shouldSkip);
  const [stage, setStage] = useState(skip ? "out" : "in"); // in → out → gone
  const [go, setGo] = useState(false); // clip is on screen, timeline runs
  const announced = useRef(false);
  const root = useRef(null);
  const disc = useRef(null);
  const leave = useCallback(() => setStage((s) => (s === "in" ? "out" : s)), []);

  // scroll lock + "any key skips"
  useEffect(() => {
    if (stage !== "in") return;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key !== "Tab" && leave();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [stage, leave]);

  useEffect(() => {
    if (stage !== "in") return;
    const t = setTimeout(leave, go ? TOTAL : WAIT);
    return () => clearTimeout(t);
  }, [go, stage, leave]);

  useEffect(() => {
    if (stage !== "out") return;
    if (!announced.current) {
      // where the disc has to land: the hero's disc, or nothing on other pages
      const from = disc.current?.getBoundingClientRect();
      const to = document.querySelector(".hero-disc")?.getBoundingClientRect();
      const size = disc.current?.offsetWidth;
      if (from && size && root.current) {
        const css = root.current.style;
        css.setProperty("--fill", ((Math.hypot(window.innerWidth, window.innerHeight) * 1.15) / size).toFixed(3));
        css.setProperty("--tx", `${to ? to.left + to.width / 2 - (from.left + from.width / 2) : 0}px`);
        css.setProperty("--ty", `${to ? to.top + to.height / 2 - (from.top + from.height / 2) : 0}px`);
        css.setProperty("--ts", to ? (to.width / size).toFixed(3) : 0);
      }
      announced.current = true;
      markSeen();
      document.documentElement.classList.add("is-ready");
      window.dispatchEvent(new CustomEvent("sa:ready"));
    }
    const t = setTimeout(() => setStage("gone"), skip ? 0 : EXIT);
    return () => clearTimeout(t);
  }, [stage, skip]);

  if (stage === "gone" || skip) return null;
  const first = (personal.name || "").split(" ")[0] || "my";

  return (
    <div
      ref={root}
      className={`splash ${go ? "is-go" : ""} ${stage === "out" ? "is-out" : ""}`}
      role="status"
      aria-label={`Welcome to ${first}'s portfolio`}
      onClick={leave}
    >
      <span className="sp-light" aria-hidden="true" />
      <span className="sp-beam" aria-hidden="true" />
      <span className="sp-beam is-right" aria-hidden="true" />
      <span ref={disc} className="sp-disc" aria-hidden="true" />
      <div className="sp-stage" aria-hidden="true">
        <p className="sp-word font-display">
          {WORD.split("").map((ch, i) => (
            <span key={i} className="sp-mask" style={{ "--i": i }}><span className="sp-ch">{ch}</span></span>
          ))}
        </p>
        <img className="sp-robot" src={CLIP} alt="" width="680" height="440" fetchPriority="high" onLoad={() => setGo(true)} onError={leave} />
        <p className="sp-sub">to {first}&apos;s portfolio</p>
      </div>

      <button type="button" className="sp-skip" onClick={(e) => { e.stopPropagation(); leave(); }}>Skip</button>
    </div>
  );
}
