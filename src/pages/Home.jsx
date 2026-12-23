import { Link } from "react-router-dom";
import { lazy, Suspense, useState } from "react";
import { BadgeCheck, Rocket, Briefcase, Globe, LayoutDashboard, Monitor, Database, Wrench } from "../components/icons";
import Hero from "../components/Hero";
import About from "../components/About";
import Skills from "../components/Skills";
import PaperToLive from "../components/PaperToLive";
import SchoolMap from "../components/SchoolMap";
import TakeApart from "../components/TakeApart";
import TechIcon from "../components/TechIcon";
import SectionHeader from "../components/motion/SectionHeader";
import { WorkRow, CaseStudyModal } from "../components/Projects";
import usePageSEO from "../hooks/usePageSEO";
import useSiteSettings from "../hooks/useSiteSettings";
import { FAQ, PROCESS } from "../data/serviceInfo";
import { usePortfolio } from "../hooks/usePortfolio";
import { useGithubRepos } from "../hooks/useGithubRepos";
import { mapGithubRepos } from "../data/githubRepos";

// Below-the-fold sections load in their own chunks: a lighter first paint
// on phones (Contact pulls EmailJS, GitHubActivity the live-stats code).
const GitHubActivity = lazy(() => import("../components/GitHubActivity"));
const Terminal = lazy(() => import("../components/Terminal"));
const Contact = lazy(() => import("../components/Contact"));
// reserves space while a section chunk loads, so the page doesn't jump
const Hold = ({ h = 600 }) => <div style={{ minHeight: h }} aria-hidden="true" />;

/* Home: the proof comes first (work), then a short preview of each page.
   Every preview ends in a link to the page that tells it in full. */

/* Plain link from a landing section to the page that holds the full version. */
function DeepLink({ to, label }) {
  return (
    <div className="container-x more-row">
      <Link to={to} data-deeplink={to} className="more-link">{label}</Link>
    </div>
  );
}

/* ── Projects (03) — the admin-curated landing strip. Reads the `featured`
      flag from /admin → Projects; falls back to the first four.
      v32 — closes with a clear "See More" primary button into the full
      archive (case studies + the live-synced GitHub catalog). */
function FeaturedWork() {
  const { projects } = usePortfolio();
  const { repos: ghRaw } = useGithubRepos();
  const [selected, setSelected] = useState(null);

  const flagged = projects.filter((p) => p.featured);
  const list = (flagged.length ? flagged : projects).slice(0, 4);
  const ghCount = mapGithubRepos(
    ghRaw,
    new Set(projects.map((p) => (p.github || "").replace(/\/$/, "").toLowerCase()).filter(Boolean))
  ).length;
  if (!list.length) return null;

  return (
    <section id="work" className="sheet" data-theme="light" aria-label="Projects">
      <div className="container-x">
        <SectionHeader
          title="The builds I'd show first."
          subtitle="Four products I designed, built and shipped. Open a case study to read the problem, the approach and the result."
        />
        <div className="work-list" style={{ "--n": list.length }}>
          {list.map((p) => (
            <WorkRow key={p.id} project={p} onClick={() => setSelected(p)} />
          ))}
        </div>
        <Link to="/projects" data-testid="see-more-projects" className="btn-primary work-all">
          See all {projects.length + ghCount} projects
        </Link>
      </div>
      {selected && <CaseStudyModal project={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}

/* ── Services (06, v32) — the bookable catalog comes to the landing page.
      Six compact tiles (admin-editable via /admin → Services), each one a
      deep link into the booking flow on /services. Same icon keys as the
      /services catalog and the admin ServicesTab. */
const TEASER_ICONS = {
  globe: Globe,
  "layout-dashboard": LayoutDashboard,
  monitor: Monitor,
  database: Database,
  rocket: Rocket,
  wrench: Wrench,
  briefcase: Briefcase,
};

/* ── Two crossed ribbons of tools that run against each other on scroll.
      Decoration only: the same tools are listed in Skills just below. ── */
function TechBand() {
  const { skills } = usePortfolio();
  const all = [...new Set(Object.entries(skills).filter(([k]) => !/soft/i.test(k)).flatMap(([, v]) => v))];
  const half = Math.ceil(all.length / 2);
  return (
    <div className="tech-band" aria-hidden="true">
      {[all.slice(0, half), all.slice(half)].map((row, r) => (
        <div key={r} className="tape">
          <div className="tech-row">
            {[...row, ...row].map((t, i) => (
              <span key={`${t}-${i}`} className="font-display"><i><TechIcon name={t} className="tech-mark" /></i>{t}</span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Journey. On desktop the section pins and the years ride past sideways
      along one line, driven by the scroll (motion.css). Everywhere else it is
      a plain ordered list. ── */
function JourneyRide() {
  const { journey } = usePortfolio();
  const steps = journey
    .filter((s) => s?.title?.trim())
    .filter((s, i, arr) => arr.findIndex((o) => o?.year === s.year && o?.title === s.title) === i);
  if (!steps.length) return null;
  const waves = steps.map((s, i) => <i key={i} />);
  return (
    <section id="journey" className="section-y relative" aria-label="Journey" style={{ "--n": steps.length }}>
      <div className="ride-pin">
        <div className="container-x">
          <SectionHeader
            title="My journey so far."
            subtitle="From first semester to a live client deployment."
          />
        </div>
        <div className="ride-view container-x">
          <div className="ride-wave" aria-hidden="true"><div className="ride-track">{waves}</div></div>
          <div className="ride-wave is-lit" aria-hidden="true"><div className="ride-track">{waves}</div></div>
          <span className="ride-dot" aria-hidden="true" />
          <ol className="path-list">
            {steps.map((s, i) => (
              <li key={`${s.year}-${s.title}`} style={{ "--k": i }}>
                <span className="path-year font-display">{s.year}</span>
                <h3>{s.title}</h3>
                <p>{s.place}</p>
                {s.description && <p className="path-more">{s.description}</p>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ── Experience: role on the left, what was delivered on the right ── */
function Experience() {
  const { experience } = usePortfolio();
  const jobs = experience.filter((e) => e?.role?.trim());
  if (!jobs.length) return null;
  return (
    <section id="experience" className="section-y relative" aria-label="Experience">
      <div className="container-x">
        <SectionHeader title="Where I've worked." />
        {jobs.map((e) => (
          <article key={`${e.company}-${e.role}`} className="job">
            <div className="job-head">
              <h3 className="font-display">{e.role}</h3>
              <p className="job-at">{e.company}</p>
              <p>{e.duration}</p>
              <p>{e.type}</p>
            </div>
            <ul>
              {(e.points || []).map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ── How a project runs: the heading stays, the steps pass it ── */
function HowIWork() {
  return (
    <section id="process" className="section-y relative" aria-label="How I work">
      <div className="container-x how">
        <SectionHeader title="How a project runs." subtitle="Four steps, a fixed price, and you see progress at every one." />
        <ol className="how-list">
          {PROCESS.map((s, i) => (
            <li key={s.title}>
              <span className="how-num font-display" aria-hidden="true">{i + 1}</span>
              <div>
                <h3 className="font-display">{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function TryTerminal() {
  return (
    <section id="terminal" className="section-y relative" aria-label="Terminal">
      <div className="container-x">
        <SectionHeader title="Prefer a command line?" subtitle="This one works. Type help, or pick a command below it." />
        <div className="term-stage"><Suspense fallback={<Hold h={460} />}><Terminal /></Suspense></div>
      </div>
    </section>
  );
}

/* ── Certificates: dealt out from one pile ── */
function Certificates() {
  const { certificates } = usePortfolio();
  const list = certificates.filter((c) => c?.title?.trim()).slice(0, 3);
  if (!list.length) return null;
  return (
    <section id="certificates" className="section-y relative" aria-label="Certificates">
      <div className="container-x">
        <SectionHeader title="Certified along the way." />
        <ul className="cert-fan" style={{ "--n": list.length }}>
          {list.map((c, i) => (
            <li key={c.id || c.title} style={{ "--k": i }}>
              <Link to="/certificates" className="cert-card">
                <BadgeCheck size={54} className="cert-seal" aria-hidden="true" />
                <h3 className="font-display">{c.title}</h3>
                <p>{c.issuer}</p>
                <p>{c.date}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section id="questions" className="section-y relative" aria-label="Questions">
      <div className="container-x how">
        <SectionHeader title="Before you ask." subtitle="Price, first step, and who I work with." />
        <div className="faq-list">
          {FAQ.map((f) => (
            <details key={f.q} name="home-faq">
              <summary className="font-display">{f.q}<span aria-hidden="true" /></summary>
              <p>{f.home || f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function ServiceRow({ service: s }) {
  const Icon = TEASER_ICONS[s.icon] || Briefcase;
  return (
    <Link to="/services" className="service-row">
      <Icon size={30} aria-hidden="true" />
      <h3 className="font-display">{s.title}</h3>
      <p>{s.tagline}</p>
      <span className="service-time">{s.duration || s.timeline || s.proof}</span>
    </Link>
  );
}

function ServicesTeaser() {
  const { services } = usePortfolio();
  if (!services?.length) return null;

  return (
    <section id="services" className="section-y relative" aria-label="Services">
      <div className="container-x">
        <SectionHeader
          title="Like the work? Book it."
          subtitle="Fixed-scope work with the same stack and the same care as the projects above."
        />
        <div className="service-list">
          {services.map((s) => <ServiceRow key={s.id} service={s} />)}
        </div>
        <Link to="/services" className="btn-primary work-all">Book a service</Link>
      </div>
    </section>
  );}

export default function Home() {
  const settings = useSiteSettings();

  usePageSEO(
    settings.seoTitle || "Shoaib Arshad — Full Stack Developer | React, Node.js, Java, Flutter",
    settings.seoDescription ||
      "Full Stack Developer building production-grade web apps (React, Node.js, Firebase), Java desktop systems and Flutter apps. CGPA 4.0 Software Engineering student at Riphah International University, Islamabad."
  );

  return (
    <>
      <Hero />
      <FeaturedWork />
      <TechBand />
      <TakeApart />

      <About brief />
      <DeepLink to="/about" label="The full story and how I work" />

      <Experience />
      <PaperToLive />

      <Skills brief />
      <DeepLink to="/skills" label="Every tool, in numbers" />

      <JourneyRide />
      <DeepLink to="/journey" label="The full timeline and what's next" />

      <SchoolMap />
      <ServicesTeaser />
      <HowIWork />
      <TryTerminal />

      <Certificates />
      <DeepLink to="/certificates" label="All certificates" />

      {settings.showGitHubActivity !== false && (
        <Suspense fallback={<Hold h={900} />}>
          <GitHubActivity />
        </Suspense>
      )}

      <Questions />
      <Suspense fallback={<Hold h={900} />}>
        <Contact />
      </Suspense>
    </>
  );
}
