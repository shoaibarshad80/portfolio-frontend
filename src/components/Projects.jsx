import { shotSrc } from "../utils/shotSrc";
import { BrandGitHub } from "./icons/BrandIcons";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { CircleAlert, CircleCheckBig, ExternalLink, Search, X } from "lucide-react";
import { Pin, Rocket, Workflow } from "./icons";
import { usePortfolio } from "../hooks/usePortfolio";
import { useGithubRepos } from "../hooks/useGithubRepos";
import useSiteSettings from "../hooks/useSiteSettings";
import { applyRepoSettings, orderArchive } from "../data/githubRepos";
import TechIcon from "./TechIcon";
import SectionHeader from "./motion/SectionHeader";
import { EASE_OUT } from "./motion/ease";
import "../styles/CaseStudy.css";

/* ─────────────────────────────────────────────────────────────────────────────
   Bento project cards — real screenshots where they exist (Farooq Agencies,
   SpendSmart, School Management System, E-Shop + the GitHub archive's
   REPO_SHOTS map), crafted art panels otherwise. Every featured case study
   now ships real imagery extracted from the repos / live deployments.
   Subtle pointer tilt on fine pointers only. Case-study modal unchanged.
   ──────────────────────────────────────────────────────────────────────────── */

const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
const finePointer = () =>
  typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;

/** Restrained tilt: ±5° max, rAF-throttled, transform only + a light
 *  reflection gradient that follows the cursor (--mx/--my + .tilting). */
function useTilt() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced() || !finePointer()) return;
    let raf = 0;
    const onMove = (e) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`);
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          el.style.transform = `perspective(900px) rotateY(${(px * 5).toFixed(2)}deg) rotateX(${(-py * 5).toFixed(2)}deg)`;
        });
      }
    };
    const onLeave = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      el.style.transform = "";
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.style.transform = "";
    };
  }, []);
  return ref;
}

/* ── Visual header per project — consistent 16:9 (v24) ─────────────────── */
function ProjectVisual({ project }) {
  const shot = project.screenshots?.[0];
  if (shot) {
    const isBrowserApp = project.id !== "sms"; // SMS is a Java desktop app
    const url = project.live ? new URL(project.live).hostname : `${project.id}.app`;
    return (
      <div className="bento-visual aspect-video mb-5">
        {isBrowserApp && (
          <div className="bento-chrome" aria-hidden="true">
            <i /><i /><i />
            <span>{url}</span>
          </div>
        )}
        <img
          src={shotSrc(shot)}
          alt={`${project.title} interface preview`}
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }
  // Designed gradient mockup for projects without a public screenshot (v24):
  // accent-tinted wireframe skeleton — no more faint </> placeholder.
  if (project.id === "eshop") {
    return (
      <div className="bento-art aspect-video mb-5 rounded-xl" style={{ "--acc": project.accentHex }} aria-hidden="true">
        <span className="bento-art-tag">{project.badge}</span>
        <div className="eshop-mock">
          <div className="eshop-nav"><i /><i /><i /><span className="eshop-cart" /></div>
          <div className="eshop-hero" />
          <div className="eshop-grid"><i /><i /><i /></div>
        </div>
      </div>
    );
  }
  return (
    <div className="bento-art aspect-video mb-5 rounded-xl" style={{ "--acc": project.accentHex }} aria-hidden="true">
      <span className="bento-art-tag">{project.badge}</span>
      <div className="bento-skel">
        <div className="bento-skel-nav"><i /><i /><i /><span className="bento-skel-dot" /></div>
        <div className="bento-skel-hero" />
        <div className="bento-skel-row"><i /><i /><i /></div>
      </div>
      <span className="bento-art-ico"><TechIcon name={project.stack?.[0]} className="w-12 h-12" /></span>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Case-study modal: Problem → Approach → Outcome, with metrics, screenshots,
   features and the full stack. Falls back to the legacy details list when a
   project has no caseStudy object. Exported for reuse (Home featured strip).
   ──────────────────────────────────────────────────────────────────────────── */
function ModalHeading({ icon: Icon, children }) {
  return (
    <h3 className="cs-h">
      {Icon && <span className="cs-h-ico" aria-hidden="true"><Icon size={15} /></span>}
      {children}
    </h3>
  );
}

export function CaseStudyModal({ project, onClose }) {
  const [imgIdx, setImgIdx] = useState(0);
  const dialogRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // scroll lock + focus in/out, once per open (preventScroll: the page behind
  // must not jump)
  useEffect(() => {
    const opener = document.activeElement;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = "";
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  const screenshots = project.screenshots || [];
  const cs = project.caseStudy;
  const meta = project.ghMeta;
  const overview = project.description || project.tagline;
  // GitHub cards reuse the repo description as tagline — don't print it twice
  const headline = project.tagline && project.tagline !== overview ? project.tagline : null;

  // Portal: page wrappers create their own stacking context, which used to
  // trap the dialog under the navbar and hide its title + close button.
  return createPortal(
    <div className="cs-root" onClick={onClose} style={{ "--acc": project.accentHex }}>
      <div className="cs-backdrop" aria-hidden="true" />
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`${project.title} case study`}
        className={`cs-panel ${cs || project.features?.length ? "" : "is-compact"}`}
        onClick={(e) => e.stopPropagation()}
        initial={reduced ? {} : { opacity: 0, y: 24, scale: 0.98 }}
        animate={reduced ? {} : { y: 0 }}
        transition={{ duration: 0.32, ease: EASE_OUT }}
      >
        <header className="cs-head">
          <div className="min-w-0">
            <h2 className="cs-title font-display">{project.title}</h2>
            <p className="cs-subtitle">{project.subtitle}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close case study" className="cs-close">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="cs-scroll" data-lenis-prevent>
          {screenshots.length > 0 && (
            <div className="cs-gallery">
              <div className="cs-shot">
                <img src={shotSrc(screenshots[imgIdx])} alt={`${project.title} screenshot ${imgIdx + 1}`} decoding="async" />
              </div>
              {screenshots.length > 1 && (
                <div className="cs-thumbs" role="group" aria-label="Screenshots">
                  {screenshots.map((ss, i) => (
                    <button
                      key={ss}
                      type="button"
                      onClick={() => setImgIdx(i)}
                      aria-label={`View screenshot ${i + 1}`}
                      aria-pressed={i === imgIdx}
                      className="cs-thumb"
                    >
                      <img src={shotSrc(ss)} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="cs-grid">
            <div className="cs-main">
              <section>
                {headline && <p className="cs-lead font-display">{headline}</p>}
                <p className="cs-text">{overview}</p>
              </section>

              {cs?.metrics?.length > 0 && (
                <dl className="cs-metrics">
                  {cs.metrics.map((m) => (
                    <div key={m.label}>
                      <dd className="font-display">{m.value}</dd>
                      <dt>{m.label}</dt>
                    </div>
                  ))}
                </dl>
              )}

              {cs?.problem && (
                <section>
                  <ModalHeading icon={CircleAlert}>The problem</ModalHeading>
                  <p className="cs-text">{cs.problem}</p>
                </section>
              )}

              {cs?.approach?.length > 0 && (
                <section>
                  <ModalHeading icon={Workflow}>How I built it</ModalHeading>
                  <ol className="cs-steps">
                    {cs.approach.map((step, i) => (
                      <li key={i}>
                        <span className="cs-step-n" aria-hidden="true">{i + 1}</span>
                        <p className="cs-text">{step}</p>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {cs?.outcome?.length > 0 && (
                <section>
                  <ModalHeading icon={Rocket}>The result</ModalHeading>
                  <ul className="cs-results">
                    {cs.outcome.map((item, i) => (
                      <li key={i}>
                        <CircleCheckBig size={17} aria-hidden="true" />
                        <p className="cs-text">{item}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <aside className="cs-side">
              {project.stack?.length > 0 && (
                <section>
                  <h3 className="cs-side-h">Built with</h3>
                  <div className="cs-chips">
                    {project.stack.map((t) => (
                      <span key={t}><TechIcon name={t} className="w-4 h-4 shrink-0" />{t}</span>
                    ))}
                  </div>
                </section>
              )}

              {project.features?.length > 0 && (
                <section>
                  <h3 className="cs-side-h">Key features</h3>
                  <ul className="cs-features">
                    {project.features.map((f) => <li key={f}>{f}</li>)}
                  </ul>
                </section>
              )}

              {meta && (
                <section>
                  <h3 className="cs-side-h">Repository</h3>
                  <dl className="cs-facts">
                    <div><dt>Language</dt><dd>{meta.language}</dd></div>
                    <div><dt>Stars</dt><dd>{meta.stars}</dd></div>
                    <div><dt>Forks</dt><dd>{meta.forks}</dd></div>
                    {meta.pushedAt && (
                      <div><dt>Updated</dt><dd>{new Date(meta.pushedAt).toLocaleDateString("en-US", { year: "numeric", month: "short" })}</dd></div>
                    )}
                  </dl>
                </section>
              )}
            </aside>
          </div>
        </div>

        <footer className="cs-foot">
          {project.live && (
            <a href={project.live} target="_blank" rel="noreferrer" className="btn-primary cs-btn">
              <ExternalLink size={16} aria-hidden="true" />
              Visit live site
            </a>
          )}
          {project.github && (
            <a href={project.github} target="_blank" rel="noreferrer" className={`${project.live ? "btn-ghost" : "btn-primary"} cs-btn`}>
              <BrandGitHub size={16} />
              View source
            </a>
          )}
          {!project.live && !project.github && (
            <p className="cs-private">Source and demo are private (client deployment).</p>
          )}
        </footer>
      </motion.div>
    </div>,
    document.body,
  );
}

/* ─── Bento card (v24): alternating slide-in, spotlight border, 16:9 ──────
    Exported for reuse — Home's "Selected work" strip renders the same card. */
/** Landing-page project: large screenshot, story beside it. */
export function WorkRow({ project: p, onClick }) {
  const tiltRef = useTilt();
  const metrics = p.caseStudy?.metrics || [];
  return (
    <article className="work-row">
      <button type="button" className="work-shot" onClick={onClick} aria-label={`Open ${p.title} case study`}>
        <span ref={tiltRef} className="shot-tilt"><ProjectVisual project={p} /></span>
      </button>
      <div className="work-copy">
        <h3 className="font-display">{p.title}</h3>
        <p className="work-tag">{p.tagline}</p>
        <p className="work-body">{p.caseStudy?.problem || p.description}</p>
        {metrics.length > 0 && (
          <dl className="work-metrics">
            {metrics.map((m) => (
              <div key={m.label}><dd className="font-display">{m.value}</dd><dt>{m.label}</dt></div>
            ))}
          </dl>
        )}
        <p className="work-stack">{p.stack.slice(0, 5).join(", ")}</p>
        <div className="work-links">
          <button type="button" onClick={onClick}>Read case study</button>
          {p.live && <a href={p.live} target="_blank" rel="noreferrer">Visit site</a>}
          {p.github && <a href={p.github} target="_blank" rel="noreferrer">View code</a>}
        </div>
      </div>
    </article>
  );
}

export function ProjectCard({ project: p, onClick, index }) {
  const tiltRef = useTilt();
  const reduced = useReducedMotion();
  const metrics = p.caseStudy?.metrics || [];
  const stop = (e) => e.stopPropagation(); // links must not also open the card

  return (
    <motion.div
      className="min-h-0"
      initial={reduced ? {} : { y: 40 }}
      whileInView={reduced ? {} : { y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, ease: EASE_OUT, delay: (index % 2) * 0.08 }}
    >
      <article
        ref={tiltRef}
        className="proj-card bento-tilt group"
        style={{ "--acc": p.accentHex }}
        onClick={onClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); } }}
        aria-label={`Open ${p.title} case study`}
      >
        <ProjectVisual project={p} />
        <div className="proj-head">
          <h3 className="font-display">{p.title}</h3>
          {p.pinned && <span data-pinned="true" className="proj-pin"><Pin size={16} aria-hidden="true" />Pinned</span>}
        </div>
        <p className="proj-tag">{p.tagline}</p>
        {/* GitHub-synced cards already carry their copy in the tagline */}
        {p.source !== "github" && <p className="proj-body">{p.caseStudy?.problem || p.description}</p>}
        {metrics.length > 0 && (
          <dl className="work-metrics">
            {metrics.map((m) => (
              <div key={m.label}><dd className="font-display">{m.value}</dd><dt>{m.label}</dt></div>
            ))}
          </dl>
        )}
        <p className="work-stack">
          {p.stack.slice(0, 5).join(", ")}{p.stack.length > 5 ? ` and ${p.stack.length - 5} more` : ""}
        </p>
        <div className="proj-foot">
          <div className="work-links">
            <button type="button" onClick={(e) => { stop(e); onClick(); }} aria-label={`Open ${p.title} case study`}>
              {p.caseStudy ? "Read case study" : "Details"}
            </button>
            {p.live && <a href={p.live} target="_blank" rel="noreferrer" onClick={stop} aria-label={`Visit ${p.title} live site`}>Visit site</a>}
            {p.github && <a href={p.github} target="_blank" rel="noreferrer" onClick={stop} aria-label={`View ${p.title} source on GitHub`}>View code</a>}
          </div>
          <span className="proj-meta">{[p.badge, p.date].filter(Boolean).join(", ")}</span>
        </div>
      </article>
    </motion.div>
  );
}

/* ─── Section ──────────────────────────────────────────────────────────────── */
const MAX_FILTERS = 9;

export default function Projects() {
  const { projects } = usePortfolio();
  const { repos: ghRaw, stale } = useGithubRepos(); // v32 — live GitHub archive
  // v34 — the admin's GitHub-archive controls ride in through settings and
  // apply without a rebuild (Supabase) or after one (GitHub driver).
  const settings = useSiteSettings();
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");
  const [activeStack, setActiveStack] = useState("All");
  const [showAllFilters, setShowAllFilters] = useState(false);
  const ref = useRef(null);

  // v34 — settings-driven archive controls (stable refs: the runtime
  // snapshot's own arrays, or undefined — both memo-safe).
  const { pinnedRepos, hiddenRepos, repoOverrides } = settings;

  const curatedUrls = useMemo(
    () => new Set(projects.map((p) => (p.github || "").replace(/\/$/, "").toLowerCase()).filter(Boolean)),
    [projects]
  );
  const gh = useMemo(
    () => applyRepoSettings(ghRaw, curatedUrls, { pinnedRepos, hiddenRepos, repoOverrides }),
    [ghRaw, curatedUrls, pinnedRepos, hiddenRepos, repoOverrides]
  );
  const ghCards = gh.cards;

  const all = useMemo(
    () => orderArchive(projects, ghCards, gh.pinnedSet),
    [projects, ghCards, gh.pinnedSet]
  );

  const allStacks = ["All", ...Array.from(
    new Set(all.flatMap((p) => p.stack || []))
  ).sort((a, b) => a.localeCompare(b))];

  const filtered = all.filter((p) => {
    const matchesStack = activeStack === "All" || (p.stack || []).includes(activeStack);
    if (!matchesStack) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      p.title?.toLowerCase().includes(q) ||
      p.subtitle?.toLowerCase().includes(q) ||
      p.tagline?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      (p.stack || []).some((s) => s.toLowerCase().includes(q))
    );
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.08 }
    );
    ref.current?.querySelectorAll(".animate-on-scroll").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [filtered]);

  const visibleFilters = showAllFilters ? allStacks : allStacks.slice(0, MAX_FILTERS);

  return (
    <>
      <section id="projects" ref={ref} className="section-y relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-accent-cyan/[0.015] to-transparent pointer-events-none" />
        <div className="container-x">
          <SectionHeader
            title="Work that ships."
            subtitle={`${projects.length} case studies + ${ghCards.length} synced from GitHub — every card opens the full story. Pinned builds float to the top.`}
          />

          {/* Search + Filter */}
          <div className="animate-on-scroll mb-8 space-y-3" style={{ transitionDelay: "0.12s" }}>
            <div className="relative">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects by name, tech, or keyword..."
                aria-label="Search projects"
                className="w-full bg-bg-card border border-border-subtle rounded-xl pl-11 pr-10 py-3 font-body text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-indigo/50 transition-colors"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by tech stack">
              {visibleFilters.map((s) => (
                <button
                  key={s}
                  onClick={() => setActiveStack(s)}
                  aria-pressed={activeStack === s}
                  className={`font-body text-xs min-h-[40px] px-3.5 py-2 rounded-lg border transition-all ${
                    activeStack === s
                      ? "bg-accent-indigo/15 text-accent-indigo border-accent-indigo/30"
                      : "text-text-muted border-border-mid hover:border-accent-indigo/40 hover:text-accent-indigo"
                  }`}
                >
                  {s}
                </button>
              ))}
              {allStacks.length > MAX_FILTERS && (
                <button
                  onClick={() => setShowAllFilters((v) => !v)}
                  className="font-body text-[13px] px-3 py-1.5 rounded-lg border border-dashed border-border-mid text-text-muted hover:text-accent-indigo hover:border-accent-indigo/40 transition-all"
                  aria-expanded={showAllFilters}
                >
                  {showAllFilters ? "− less" : `+${allStacks.length - MAX_FILTERS} more`}
                </button>
              )}
            </div>

            <div className="font-body text-[13px] text-text-muted">
              {filtered.length === all.length
                ? `Showing all ${all.length} builds`
                : `Showing ${filtered.length} of ${all.length} builds`}
              {(query || activeStack !== "All") && (
                <button
                  onClick={() => { setQuery(""); setActiveStack("All"); }}
                  className="ml-3 text-accent-cyan hover:text-accent-indigo transition-colors underline"
                >
                  Reset filters
                </button>
              )}
            </div>

            {/* v32 — GitHub sync status, same honesty contract as the
                GitHubActivity feed (stale data is never passed off as live) */}
            <div className="font-body text-[13px] text-text-muted flex items-center gap-1.5" data-testid="gh-sync-note">
              <BrandGitHub size={11} />
              {stale
                ? "GitHub archive — showing last synced data (API rate-limited right now)"
                : "GitHub archive — synced live from github.com/shoaibarshad80 · cached 30 min"}
            </div>
          </div>

          {/* Bento grid */}
          {filtered.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-5xl mb-4 opacity-50" aria-hidden="true">🔍</div>
              <h3 className="font-display font-semibold text-text-primary mb-2">No projects match your search</h3>
              <p className="font-body text-sm text-text-muted mb-6">Try a different keyword or clear your filters.</p>
              <button
                onClick={() => { setQuery(""); setActiveStack("All"); }}
                className="btn-ghost px-5 py-2.5 rounded-xl font-body text-xs"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {filtered.map((p, i) => (
                <ProjectCard key={p.id} project={p} index={i} onClick={() => setSelected(p)} />
              ))}
            </div>
          )}
        </div>
      </section>

      {selected && <CaseStudyModal project={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
