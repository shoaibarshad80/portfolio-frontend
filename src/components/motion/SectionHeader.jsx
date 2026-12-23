import { motion, useReducedMotion } from "framer-motion";
import { EASE_OUT } from "./ease";

const titleV = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const wordV = {
  hidden: { y: "110%" },
  show: { y: "0%", transition: { duration: 0.8, ease: EASE_OUT } },
};

/** The one section heading: a plain statement and one supporting sentence.
 *  The words rise out of a mask, once. */
export default function SectionHeader({ title, subtitle, className = "" }) {
  const reduced = useReducedMotion();
  const words = String(title).split(" ");
  return (
    <header className={`sh-wrap ${className}`}>
      <motion.h2
        className="sh-title font-display"
        aria-label={String(title)}
        variants={titleV}
        initial={reduced ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
      >
        {words.map((w, i) => (
          <span key={`${w}-${i}`} className="sh-word-wrap" aria-hidden="true">
            <motion.span className="sh-word" variants={wordV}>{w}</motion.span>
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </motion.h2>
      {subtitle && <p className="sh-sub">{subtitle}</p>}
    </header>
  );
}
