import { useEffect, useRef } from "react";
import { motion, useReducedMotion, useInView, useMotionValue, useTransform, animate } from "framer-motion";

import { usePortfolio } from "../hooks/usePortfolio";
import TechIcon from "./TechIcon";
import { iconSlugFor } from "./techIconAlias";
import { brandColorFor } from "./brandColors";
import SectionHeader from "./motion/SectionHeader";
import { EASE_OUT } from "./motion/ease";

/* Restrained two-accent system (PRD: indigo→cyan only) — icons are lucide slugs */

/* v24 — the six core bars (real percentages, one proficiency visualization) */
const CORE_PROFICIENCIES = [
  { name: "React.js", pct: 90 },
  { name: "Tailwind CSS", pct: 92 },
  { name: "JavaScript", pct: 88 },
  { name: "Node.js", pct: 80 },
  { name: "SQL", pct: 85 },
  { name: "Firebase", pct: 84 },
];

function ProfBar({ name, pct, delay }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();
  const mv = useMotionValue(0);
  const label = useTransform(mv, (v) => `${Math.round(v)}%`);

  useEffect(() => {
    if (!inView) return undefined;
    const controls = animate(mv, pct, { duration: reduced ? 0 : 1.15, ease: EASE_OUT, delay: reduced ? 0 : 0.2 + delay });
    return () => controls.stop();
  }, [inView, pct, reduced, delay, mv]);

  return (
    <div ref={ref} className={`prof-bar${inView ? " visible" : ""}`} role="img" aria-label={`${name} proficiency ${pct} percent`}>
      <div className="prof-row">
        <span className="prof-ico" aria-hidden="true"><TechIcon name={name} className="w-4 h-4" /></span>
        <span className="prof-name">{name}</span>
        <motion.span className="prof-pct" aria-hidden="true">{label}</motion.span>
      </div>
      <div className="prof-track" aria-hidden="true">
        <motion.div
          className="prof-fill"
          initial={reduced ? false : { width: 0 }}
          animate={inView ? { width: `${pct}%` } : undefined}
          style={reduced ? { width: `${pct}%` } : undefined}
          transition={{ duration: reduced ? 0 : 1.15, ease: EASE_OUT, delay: reduced ? 0 : 0.2 + delay }}
        />
      </div>
    </div>
  );
}

function ProficiencyBars() {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="prof-block"
      initial={reduced ? undefined : { y: 12 }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
    >
      <div className="prof-head">
        <span className="w-1.5 h-1.5 rounded-full bg-accent-indigo" aria-hidden="true" />
        Core proficiency
        <span className="grad-line flex-1 max-w-24" aria-hidden="true" />
      </div>
      <div className="prof-grid">
        {CORE_PROFICIENCIES.map((s, i) => (
          <ProfBar key={s.name} name={s.name} pct={s.pct} delay={i * 0.08} />
        ))}
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   SkillRails — infinite two-row marquee, opposite directions, edge fade mask,
   pauses on hover (all pre-existing). v22 upgrade: spring hover on the mark
   itself (lift −6px · scale 1.15 · glow in the brand's own color) + a tooltip
   with the skill name and level/category.
   ────────────────────────────────────────────────────────────────────────── */

/* ─────────────────────────────────────────────────────────────────────────────
   Category groups — equal-height premium cards (CSS grid + items-stretch),
   44px icon badges, 20px chip marks, cursor spotlight + ≤6° tilt (desktop),
   staggered entry 40ms / fade + rise 12px / once per page load.
   ONE visualization rule: these chips + the marquee above. No bars card.
   ────────────────────────────────────────────────────────────────────────── */
/** One line per area: its name, then the tools, each with its own mark. */
function SkillGroups({ skills }) {
  return (
    <div className="skill-index">
      {Object.entries(skills).map(([cat, items]) => (
        <section key={cat} className="skill-line">
          <h3 className="font-display">{cat}</h3>
          <ul>
            {items.map((skill) => {
              const slug = iconSlugFor(skill);
              const brand = slug ? brandColorFor(slug) : null;
              return (
                <li key={skill}>
                  <TechIcon name={skill} className="w-5 h-5" style={brand ? { color: brand } : undefined} />
                  {skill}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function Skills({ brief = false }) {
  const { skills } = usePortfolio();
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.1 }
    );
    ref.current?.querySelectorAll(".animate-on-scroll").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="skills" ref={ref} className="section-y relative">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-accent-indigo/[0.015] to-transparent pointer-events-none" />
      <div className="container-x">
        <SectionHeader
          title="Technologies I build with."
          subtitle="Everything here has shipped in a real project."
        />

        <SkillGroups skills={skills} />
        {!brief && <ProficiencyBars />}
      </div>
    </section>
  );
}
