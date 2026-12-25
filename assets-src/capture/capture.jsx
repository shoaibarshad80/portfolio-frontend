/* eslint-disable react-refresh/only-export-components -- dev tool entry */
/* Dev-only: renders the 3D robot to image frames for the splash clip and the
   hero posters. Not part of the site build. Run `npm run dev` and
   `python assets-src/capture/receive.py`, then open
     /assets-src/capture/index.html?what=splash
     /assets-src/capture/index.html?what=hero&theme=dark   (and theme=light)
     /assets-src/capture/index.html?what=loop&theme=dark   (phone hero loop)
   then `python assets-src/capture/encode.py`. */
import { Suspense, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { _roots, Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import RobotModel from "../../src/components/three/robot/RobotModel";
import RobotScene from "../../src/components/three/robot/RobotScene";
import { applyStudio } from "../../src/components/three/robot/studio";

const q = new URLSearchParams(location.search);
const what = q.get("what") || "splash";
const theme = q.get("theme") || "dark";
const FPS = 25;
const SECONDS = 4.4;
const LOOP_FPS = 20;
const LOOP = 8.5; // seconds (same numbers in encode.py)
const BLEND = 0.6;
const { damp, smoothstep } = THREE.MathUtils;
if (what === "loop") {
  let seed = 7;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const root = document.getElementById("root");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const send = (name, blob) => fetch(`http://localhost:4199/${name}`, { method: "POST", body: blob });
const grab = (c) => new Promise((r) => c.toBlob(r, "image/png"));
const stateOf = (c) => _roots.get(c).store.getState();

/* Power-on: 0.35 eyes open in the dark · 0.9 looks left · 1.25 right ·
   1.3-2.0 studio lights come up while the camera pulls back · 1.9 faces you,
   smiles and waves until the end */
const LIGHTS = [
  [[-2, 3, 3], 2.2, "#ffffff"],
  [[2.5, 1, 2.5], 0.6, "#dff3ea"],
  [[3, 2.5, -2.5], 2.4, "#2dd4bf"],
  [[-3, 2, -2.5], 2.2, "#4ade80"],
];
function Greeter({ onReady }) {
  const st = useRef({ t: 0, delta: 0, phase: "pause", phaseStart: 0, work: 0, wave: 0, yaw: 0, pitch: 0, flash: 0, lid: 1, smile: 0 });
  const rig = useRef(null);
  const lights = useRef([]);
  useFrame((state, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.05);
    s.t += dt;
    s.delta = dt;
    const g = s.t;
    s.lid = 1 - smoothstep(g, 0.3, 0.5);
    if (g > 0.62 && g < 0.8) s.lid = Math.sin(((g - 0.62) / 0.18) * Math.PI);
    s.yaw = damp(s.yaw, g < 0.85 ? 0 : g < 1.25 ? 0.5 : g < 1.7 ? -0.5 : 0, 8, dt);
    s.pitch = damp(s.pitch, g < 0.85 ? 0.12 : 0, 5, dt);
    s.wave = damp(s.wave, g > 1.9 ? 1 : 0, 5, dt);
    s.smile = g > 2.15 ? 1 : 0;
    s.flash = g > 1.75 && g < 2.15 ? Math.sin(((g - 1.75) / 0.4) * Math.PI) : 0;
    const on = smoothstep(g, 1.2, 2.0);
    lights.current.forEach((l, i) => l && (l.intensity = LIGHTS[i][1] * smoothstep(g, 1.15 + i * 0.12, 1.7 + i * 0.12)));
    state.scene.environmentIntensity = 0.05 + 1.45 * on;
    const back = smoothstep(g, 1.0, 2.3);
    state.camera.position.set(0, 1.34 - 0.14 * back, 1.2 + 0.95 * back);
    state.camera.lookAt(0, 1.32 - 0.19 * back, 0);
    rig.current.rotation.y = Math.sin(g * 0.8) * 0.03;
  });
  return (
    <group ref={rig}>
      {LIGHTS.map(([pos, , color], i) => (
        <directionalLight key={i} ref={(l) => { lights.current[i] = l; }} position={pos} color={color} intensity={0} />
      ))}
      <RobotModel st={st} onReady={onReady} gesture="wave" />
    </group>
  );
}

function SplashStage({ onReady }) {
  return (
    <Canvas
      frameloop="never"
      dpr={2}
      camera={{ position: [0, 1.34, 1.2], fov: 30 }}
      onCreated={({ gl, scene }) => applyStudio(gl, scene)}
      gl={{ antialias: true, alpha: true }}
    >
      <Suspense fallback={null}>
        <Greeter onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}

async function run() {
  await wait(800);
  const c = document.querySelector("canvas");
  if (what === "splash") {
    const n = Math.round(FPS * SECONDS);
    const st = stateOf(c);
    st.advance(0);
    for (let i = 0; i < n; i++) {
      st.advance((i + 1) / FPS);
      await send(`splash-${String(i).padStart(3, "0")}.png`, await grab(c));
    }
  } else if (what === "loop") {
    // types, notices you, gestures, goes back to typing; encode.py blends the
    // tail into the start so it repeats without a jump
    const st = stateOf(c);
    st.setFrameloop("never");
    let t = st.clock.elapsedTime;
    const run = (sec) => {
      for (let i = 0; i < Math.round(sec * 60); i++) st.advance((t += 1 / 60));
    };
    const point = (x, y) => window.dispatchEvent(new PointerEvent("pointermove", { clientX: x * innerWidth, clientY: y }));
    point(0, -50);
    run(4);
    const r = c.getBoundingClientRect();
    const n = Math.round(LOOP_FPS * (LOOP + BLEND));
    for (let i = 0; i < n; i++) {
      if (i === Math.round(LOOP_FPS * 3)) point((r.left + r.width * 0.62) / innerWidth, r.top + r.height * 0.3);
      if (i === Math.round(LOOP_FPS * 4.6)) point(0, -50);
      run(1 / LOOP_FPS);
      await send(`loop-${theme}-${String(i).padStart(3, "0")}.png`, await grab(c));
    }
  } else {
    await wait(2500);
    stateOf(c).advance(performance.now());
    await send(`hero-${theme}.png`, await grab(c));
  }
  document.title = "done";
}

function App() {
  const started = useRef(false);
  const go = (ok) => {
    if (ok === false || started.current) return;
    started.current = true;
    run();
  };
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, []);
  return what === "splash" ? <SplashStage onReady={go} /> : <RobotScene onReady={go} />;
}
document.documentElement.dataset.theme = theme;
root.style.cssText += what === "splash" ? ";width:680px;height:440px" : what === "loop" ? ";width:720px;height:667px" : ";width:1080px;height:1000px";
createRoot(root).render(<App />);
