import { waNumber } from "../utils/whatsapp";
import { BrandGitHub, BrandLinkedIn, BrandWhatsApp } from "./icons/BrandIcons";
import { useEffect, useRef, useState } from "react";
import { GraduationCap, Rocket, Building2, Globe2 } from "./icons";
import { usePortfolio } from "../hooks/usePortfolio";
import TechIcon from "./TechIcon";
import Terminal from "./Terminal";
import SectionHeader from "./motion/SectionHeader";

export default function About({ brief = false }) {
  const { personal } = usePortfolio();
  const ref = useRef(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.15 }
    );
    ref.current?.querySelectorAll(".animate-on-scroll").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // v21: qualitative highlights — the NUMBERS (CGPA 4.0, 4+ apps, deployments)
  // live once, in the hero stats panel. No duplication.
  const highlights = [
    { Icon: GraduationCap, label: "BS Software Engineering", sub: "Riphah International University" },
    { Icon: Building2, label: "Internship Certified", sub: "Developer Hub Corporation" },
    { Icon: Globe2, label: "Live Client Deployment", sub: "farooqagensies.com" },
    { Icon: Rocket, label: "Ship-first mindset", sub: "idea → production, every time" },
  ];

  const focusAreas = ["Web Apps", "Desktop Systems", "Databases", "UI Engineering"];

  return (
    <section id="about" ref={ref} className="section-y relative">
      <div className="container-x">
        <SectionHeader
          title="Building software that actually ships."
          subtitle="A 4.0 CGPA software engineering student who treats every project as a product — deployed, in use, or both."
        />

        <div className="grid lg:grid-cols-[1.08fr_0.92fr] gap-12 lg:gap-16 items-center">
          {/* Left — story */}
          <div className="min-w-0">
            <div className="animate-on-scroll space-y-5 font-body text-text-secondary leading-relaxed text-[15px] sm:text-base max-w-[68ch]" style={{ transitionDelay: "0.1s" }}>
              <p>{personal.bio}</p>
              {!brief && <p>
                My core stack is React and Node.js, extended with Firebase for serverless deployments,
                Microsoft SQL Server for relational data, and Tailwind CSS for design-precise interfaces.
                On the desktop side I build Java + Swing systems with real database backends — the same
                engineering discipline, a different runtime. What ties it all together is an obsession
                with shipping: every project in my portfolio is deployed, in use, or both.
              </p>}
              <p>
                I'm actively looking for my next step — <span className="text-text-primary">internships, freelance work, or a junior full-time role</span> —
                where I can grow under industry mentorship and contribute to meaningful, scalable products.
                Perfect CGPA, yes; but what I care about most is the distance between an idea and production.
              </p>
            </div>

            {/* Focus areas */}
            <div className="animate-on-scroll mt-8 flex flex-wrap gap-2.5" style={{ transitionDelay: "0.15s" }}>
              {focusAreas.map((area) => (
                <span key={area} className="skill-chip font-body text-[13px] px-3.5 py-2 rounded-lg">
                  <TechIcon name={area} className="chip-ico w-4 h-4" />
                  {area}
                </span>
              ))}
            </div>

            <div className="animate-on-scroll mt-9 flex flex-wrap items-center gap-x-5 gap-y-2" style={{ transitionDelay: "0.2s" }}>
              <a href={personal.linkedin} target="_blank" rel="noreferrer" className="contact-link flex items-center gap-2 text-sm font-body">
                <BrandLinkedIn size={16} />
                LinkedIn
              </a>
              <span className="text-border-mid">·</span>
              <a href={`https://wa.me/${waNumber(personal.phone)}`} className="contact-link flex items-center gap-2 text-sm font-body" target="_blank" rel="noreferrer">
                <BrandWhatsApp size={16} />
                WhatsApp
              </a>
              <span className="text-border-mid">·</span>
              <a href={personal.github} target="_blank" rel="noreferrer" className="contact-link flex items-center gap-2 text-sm font-body">
                <BrandGitHub size={16} />
                GitHub
              </a>
            </div>
          </div>

          {/* Right — circular portrait */}
          <div className="animate-on-scroll" style={{ transitionDelay: "0.12s" }}>
            <div className="avatar-wrap">
              <div className="avatar-glow" aria-hidden="true" />
              <div className="avatar-ring" aria-hidden="true" />
              <div className="avatar-core">
                {!imgError ? (
                  <img
                    src={personal.profilePic}
                    alt={`${personal.name} — portrait`}
                    className="w-full h-full object-cover grayscale-[30%] transition-[filter] duration-500 hover:grayscale-0"
                    loading="lazy"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="font-display font-bold text-6xl text-gradient-indigo">SA</span>
                  </div>
                )}
              </div>
              <div className="avatar-status">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-body text-[13px] text-white/85">Open to work</span>
              </div>
            </div>
            <div className="text-center mt-7">
              <div className="font-display font-semibold text-text-primary text-lg leading-tight">{personal.name}</div>
              <div className="font-body text-[13px] text-text-muted mt-1.5 ">{personal.location}</div>
            </div>
          </div>
        </div>

        {/* Highlight strip — full width band, kills the old column dead-space */}
        <div className="fact-strip">
          {highlights.map((h) => (
            <div key={h.label} className="fact">
              <h.Icon className="w-8 h-8 mb-4" aria-hidden="true" />
              <div className="font-display font-semibold text-text-primary text-lg leading-tight mb-1">{h.label}</div>
              <div className="font-body text-[13px] text-text-muted leading-relaxed">{h.sub}</div>
            </div>
          ))}
        </div>

        {/* Interactive terminal — query the portfolio like a CLI */}
        {!brief && <div className="animate-on-scroll mt-10 lg:mt-12 max-w-3xl mx-auto">
          <p className="font-body text-text-secondary text-sm mb-4 max-w-xl">
            Prefer CLIs to contact forms? Query my portfolio like a terminal — try
            <code className="terminal-chip mx-1">skills</code>
            or
            <code className="terminal-chip mx-1">projects</code>
            — or go straight for
            <code className="terminal-chip mx-1">sudo hire shoaib</code>
          </p>
          <Terminal />
        </div>}
      </div>
    </section>
  );
}
