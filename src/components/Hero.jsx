import { BrandGitHub, BrandLinkedIn } from "./icons/BrandIcons";
import { ArrowRight, Download } from "lucide-react";
import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import { usePortfolio } from "../hooks/usePortfolio";
import { useCountUp, useMagnetic, useScrollParallax, usePointerDepth } from "../hooks/heroMotion";

import InspectMode from "./InspectMode";
import SceneBoundary from "./three/SceneBoundary";

const loadScene = () => import("./three/robot/RobotScene");
const RobotScene = lazy(loadScene);

// Animated stat number — counts up once visible (reduced motion: instant)
function StatValue({ num, decimals = 0, suffix = "", delay = 0 }) {
  const value = useCountUp(num, { decimals, delay });
  return (
    <>
      {value}
      {suffix}
    </>
  );
}

/** True once the preloader has lifted (html.is-ready / "sa:ready" event). */
const subscribeReady = (cb) => {
  window.addEventListener("sa:ready", cb);
  return () => window.removeEventListener("sa:ready", cb);
};
const isReady = () => document.documentElement.classList.contains("is-ready");
// useSyncExternalStore re-checks on subscribe: when the splash is skipped it
// announces "ready" before the hero is listening
function useReady() {
  return useSyncExternalStore(subscribeReady, isReady, () => false);
}

/** Downloads the 3D code + model while the splash plays (network only), then
 *  mounts the scene once the splash has left and the browser is idle. */
function useBoot3D(want, ready) {
  const [boot, setBoot] = useState(false);
  useEffect(() => {
    if (!want) return;
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    const cancel = window.cancelIdleCallback || clearTimeout;
    let id = 0;
    const t = setTimeout(() => {
      id = idle(() => (ready ? setBoot(true) : loadScene().catch(() => {})), { timeout: 800 });
    }, ready ? 900 : 300);
    return () => {
      clearTimeout(t);
      cancel(id);
    };
  }, [want, ready]);
  return boot;
}

/** Live 3D only where it runs well. Everyone else keeps the pre-rendered
 *  picture of the same scene: phones, tablets, weak or data-saver devices. */
function wants3D() {
  if (typeof window === "undefined") return false;
  const mq = (q) => window.matchMedia(q).matches;
  if (!mq("(min-width: 1024px)") || !mq("(pointer: fine)") || mq("(prefers-reduced-motion: reduce)")) return false;
  if ((navigator.deviceMemory || 8) < 4 || (navigator.hardwareConcurrency || 8) < 4) return false;
  if (navigator.connection?.saveData) return false;
  return !!window.WebGL2RenderingContext;
}

/** Pre-rendered robot (assets-src/capture): on screen from the first paint. */
function RobotPoster({ hidden }) {
  return ["dark", "light"].map((t) => (
    <picture key={t} className={`robot-poster robot-poster-${t} ${hidden ? "is-hidden" : ""}`}>
      <source type="image/avif" srcSet={`/robot/hero-${t}-sm.avif 720w, /robot/hero-${t}.avif 1200w`} sizes="(min-width: 1024px) 640px, 460px" />
      <img src={`/robot/hero-${t}.webp`} alt="" width="1200" height="1111" loading="lazy" decoding="async" />
    </picture>
  ));
}

/** The moving robot where live 3D is too heavy: a recorded loop of the same
 *  scene (assets-src/capture). Loads after the splash, fades in over the
 *  picture once it can play; if it cannot, the picture simply stays. */
function wantsLoop() {
  if (typeof window === "undefined" || navigator.connection?.saveData) return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function RobotLoop() {
  const [on, setOn] = useState({});
  return ["dark", "light"].map((t) => (
    <span key={t} className={`robot-loop robot-poster-${t} ${on[t] ? "is-on" : ""}`}>
      <img src={`/robot/loop-${t}.avif`} alt="" width="600" height="556" loading="lazy" decoding="async" onLoad={() => setOn((s) => ({ ...s, [t]: true }))} />
    </span>
  ));
}

/** Cycles through roles with a soft slide/blur swap (reduced motion: first role only). */
function RoleRotator({ roles }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (roles.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % roles.length), 2600);
    return () => clearInterval(id);
  }, [roles.length]);
  return (
    <span className="role-rotator" aria-live="polite">
      <span key={i} className="role-swap">{roles[i]}</span>
      <span className="role-caret" aria-hidden="true" />
    </span>
  );
}

const DEFAULT_TECH = [
  { name: "React" },
  { name: "Node.js" },
  { name: "Firebase" },
  { name: "Java" },
  { name: "Flutter" },
  { name: "SQL" },
];

const DEFAULT_STATS = [
  { num: 4, decimals: 1, label: "CGPA" },
  { num: 4, suffix: "+", label: "Apps shipped" },
  { num: 2, label: "Live deploys" },
  { num: 4, suffix: "+", label: "Years coding" },
];

const GitHubIcon = (
  <BrandGitHub size={18} />
);
const LinkedInIcon = (
  <BrandLinkedIn size={18} />
);

export default function Hero() {
  const { personal } = usePortfolio();
  const navigate = useNavigate();
  const ready = useReady();
  const [live] = useState(wants3D);
  const [loop] = useState(() => !live && wantsLoop());
  const boot3D = useBoot3D(live, ready);
  const [sceneReady, setSceneReady] = useState(false);
  const depthRef = usePointerDepth();
  const magneticPrimary = useMagnetic();
  const magneticTalk = useMagnetic();
  const parallaxRef = useScrollParallax({ rate: 0.06, fade: 0.5, blur: 0 });

  // admin → Content → "Hero stats" / "Hero tech chips"; bundled defaults otherwise
  const TECH = personal.heroTech?.length ? personal.heroTech : DEFAULT_TECH;
  const STATS = personal.heroStats?.length ? personal.heroStats : DEFAULT_STATS;
  const [first, ...rest] = personal.name.split(" ");
  const roles = (personal.roles?.length ? personal.roles : ["Full Stack Developer"]).slice(0, 5);
  return (
    <section id="home" ref={depthRef} className="hero">
      <div className={`hero-disc ${ready ? "is-ready" : ""}`} aria-hidden="true"><i /></div>
      <div className="hero-glow" aria-hidden="true" />
      <div className="container-x">
        <h1 className={`hero-name font-display ${ready ? "is-ready" : ""}`} aria-label={personal.name}>
          {[first, rest.join(" ")].filter(Boolean).map((w, i) => (
            <span key={w} className="hero-word" aria-hidden="true">
              {[...w].map((c, k) => (
                <span key={k} style={{ "--i": k + (i ? first.length : 0) }}>{c === " " ? "\u00a0" : c}</span>
              ))}
            </span>
          ))}
          <span className="name-frame" aria-hidden="true"><i /><i /><i /><i /></span>
        </h1>

        <div className="hero-stage">
        <div ref={parallaxRef} className={`hero-gate hero-copy ${ready ? "is-ready" : ""}`}>
          <p className="hero-role" style={{ "--d": "0.25s" }}>
            <RoleRotator roles={roles} />
          </p>

          <p className="mt-3 max-w-[32rem] font-body text-[15.5px] leading-[1.7] text-text-secondary [text-wrap:pretty]" style={{ "--d": "0.26s" }}>
            {personal.bio}
          </p>

          <p className="hero-tech" style={{ "--d": "0.35s" }}>
            Works with {TECH.map((t) => t.name).join(", ")}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3" style={{ "--d": "0.34s" }}>
            <button
              ref={magneticPrimary}
              onClick={() => navigate("/projects")}
              className="magnetic btn-primary group flex items-center gap-2.5 rounded-full px-5 py-3 font-body text-sm font-semibold"
            >
              View projects
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
            <button
              ref={magneticTalk}
              onClick={() => navigate("/contact")}
              className="magnetic btn-ghost flex items-center gap-2 rounded-full px-5 py-3 font-body text-sm font-semibold"
            >
              Contact me
            </button>
            <span className="h-0 basis-full sm:mx-1 sm:h-6 sm:w-px sm:basis-auto sm:bg-border-mid" aria-hidden="true" />
            {[
              { label: "GitHub", href: personal.github, icon: GitHubIcon },
              { label: "LinkedIn", href: personal.linkedin, icon: LinkedInIcon },
            ].map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.label}
                className="grid h-10 w-10 place-items-center rounded-full border border-border-subtle text-text-secondary transition-colors hover:border-border-bright hover:text-text-primary"
              >
                {s.icon}
              </a>
            ))}
            <a
              href={personal.resumePdf}
              download
              className="ml-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-accent-indigo transition-colors"
            >
              <Download size={14} aria-hidden="true" />
              CV
            </a>
          </div>

          <InspectMode />

          <dl className="hero-stats" style={{ "--d": "0.5s" }}>
            {STATS.map((s, i) => (
              <div key={s.label}>
                <dd className="font-display">
                  <StatValue num={Number(s.num) || 0} decimals={Number(s.decimals) || 0} suffix={s.suffix || ""} delay={500 + i * 90} />
                </dd>
                <dt>{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>

        {/* ── Visual: 3D developer robot ───────────────────────────────── */}
        <div className="hero-robot" aria-hidden="true">
          {/* the picture shows at once; live 3D cross-fades over it when ready */}
          <div className={`robot-enter ${ready ? "is-ready" : ""}`}>
            <RobotPoster hidden={sceneReady} />
            {loop && ready && <RobotLoop />}
            {boot3D && (
              <SceneBoundary fallback={null}>
                <Suspense fallback={null}>
                  <div className={`robot-live ${sceneReady ? "is-on" : ""}`}>
                    <RobotScene onReady={() => setSceneReady(true)} />
                  </div>
                </Suspense>
              </SceneBoundary>
            )}
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
