import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MousePointerClick, X } from "lucide-react";

/* "Inspect this page": hover anything and read how it is built, the way
   DevTools shows it. Sizes, fonts and colours are read live from the page;
   the notes explain the parts worth knowing about. Mouse only. */
const NOTES = [
  [".hero-robot", "Three.js robot, pauses when off screen"],
  [".hero-name", "Each letter rises by its distance to your cursor"],
  [".work-row", "Pinned card moved by the scroll, no scroll listeners"],
  [".tech-band", "Two ribbons on one scroll timeline"],
  [".ta-stage", "Plain HTML in CSS 3D, no canvas"],
  [".ledger-book", "Pages turn with CSS 3D, driven by scroll"],
  [".school-map", "SVG lines and real buttons"],
  [".ride-view", "One wave, two flat layers, only transforms"],
  [".term-stage", "A working command line with history and Tab"],
  [".cert-fan", "Cards dealt out by a view timeline"],
  [".fab-stack", "On phones this turns into the bottom bar"],
];

const hex = (c) => {
  const m = c.match(/[\d.]+/g);
  return m ? `#${m.slice(0, 3).map((v) => Math.round(+v).toString(16).padStart(2, "0")).join("")}` : c;
};

export default function InspectMode() {
  const [on, setOn] = useState(false);
  const [info, setInfo] = useState(null);
  const box = useRef(null);

  useEffect(() => {
    if (!on) return undefined;
    let raf = 0;
    let at = null;
    let last = null;
    const look = () => {
      raf = 0;
      if (!at) return;
      const el = document.elementFromPoint(at.x, at.y);
      if (!el || el.closest(".inspect-ui") || el === document.documentElement) return;
      const r = el.getBoundingClientRect();
      if (box.current) {
        box.current.style.transform = `translate(${r.left}px, ${r.top}px)`;
        box.current.style.width = `${r.width}px`;
        box.current.style.height = `${r.height}px`;
        box.current.dataset.flip = r.top < 130 ? "in" : "out";
        box.current.dataset.side = r.left > window.innerWidth - 340 ? "right" : "left";
      }
      if (el === last) return;
      last = el;
      const s = getComputedStyle(el);
      const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/)[0] : "";
      setInfo({
        tag: el.tagName.toLowerCase() + (cls ? `.${cls}` : ""),
        size: `${Math.round(r.width)} \u00d7 ${Math.round(r.height)}`,
        text: !["canvas", "img", "svg", "path"].includes(el.tagName.toLowerCase()),
        font: `${s.fontFamily.split(",")[0].replace(/["']/g, "")} ${Math.round(parseFloat(s.fontSize))}px`,
        color: hex(s.color),
        note: NOTES.find(([q]) => el.closest(q))?.[1],
      });
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(look); };
    const move = (e) => { at = { x: e.clientX, y: e.clientY }; queue(); };
    const key = (e) => { if (e.key === "Escape") setOn(false); };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("keydown", key);
      setInfo(null);
    };
  }, [on]);

  return (
    <>
      <button type="button" className="inspect-btn" aria-pressed={on} onClick={() => setOn((v) => !v)}>
        <MousePointerClick size={20} aria-hidden="true" />
        {on ? "Stop inspecting" : "Inspect this page"}
      </button>
      {on && createPortal(
        <div className="inspect-ui">
          <div ref={box} className="inspect-box" aria-hidden="true" style={{ visibility: info ? "visible" : "hidden" }}>
            {info && (
              <div className="inspect-tag">
                <p><b>{info.tag}</b><span>{info.size}</span></p>
                {info.text && <p><i style={{ background: info.color }} />{info.color}<span>{info.font}</span></p>}
                {info.note && <p className="inspect-note">{info.note}</p>}
              </div>
            )}
          </div>
          <div className="inspect-bar" role="status">
            Hover anything to see how it is built.
            <button type="button" onClick={() => setOn(false)}><X size={18} aria-hidden="true" />Stop</button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
