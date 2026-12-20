import { Suspense, useCallback, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import RobotModel, { ModelBoundary } from "./RobotModel";

const { damp } = THREE.MathUtils;
const backOut = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; // soft overshoot

/* Greeting timeline (seconds after the model is on screen) — v3, calmer:
   0.0–1.3 rises in, turning to face front · 1.35 looks left · 2.25 looks right ·
   3.15 faces you (eyes flash) · 3.45 → waves hello until the splash leaves.
   Lower damping = slower, smoother head turns. */
function Greeter({ onReady }) {
  const st = useRef({ t: 0, delta: 0, phase: "pause", phaseStart: 0, work: 0, wave: 0, yaw: 0, pitch: 0, flash: 0 });
  const rig = useRef(null);
  const t0 = useRef(-1);

  const ready = useCallback(
    (ok) => {
      if (ok) onReady();
    },
    [onReady],
  );

  useFrame((state, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.05);
    s.t += dt;
    s.delta = dt;
    if (t0.current < 0) t0.current = s.t;
    const g = s.t - t0.current;

    const yawTo = g < 1.35 ? 0 : g < 2.25 ? 0.55 : g < 3.15 ? -0.55 : 0;
    const pitchTo = g < 1.35 ? 0.05 : g < 3.15 ? -0.04 : 0;
    s.yaw = damp(s.yaw, yawTo, 3.2, dt);
    s.pitch = damp(s.pitch, pitchTo, 3.2, dt);
    s.wave = damp(s.wave, g > 3.45 ? 1 : 0, 2.4, dt);
    s.flash = g > 3.15 && g < 3.7 ? Math.sin(((g - 3.15) / 0.55) * Math.PI) : 0;

    const r = rig.current;
    if (r) {
      const k = Math.min(1, g / 1.3);
      const e = backOut(k);
      r.position.y = -0.45 * (1 - e);
      r.rotation.y = 0.9 * (1 - e) + Math.sin(s.t * 0.6) * 0.03;
      r.scale.setScalar(0.92 + 0.08 * e);
      r.position.y += Math.sin(s.t * 1.2) * 0.008; // slow breathing float
    }
  });

  return (
    <group ref={rig}>
      <ModelBoundary>
        <Suspense fallback={null}>
          <RobotModel st={st} onReady={ready} gesture="wave" />
        </Suspense>
      </ModelBoundary>
    </group>
  );
}

/* narrow canvases (phones) pull the camera back so the bust + wave fit */
function CamFit() {
  const { camera, size } = useThree();
  useFrame(() => {
    const aspect = size.width / Math.max(1, size.height);
    const z = 2.15 * Math.max(1, 1.25 / aspect);
    if (Math.abs(camera.position.z - z) > 0.001) {
      camera.position.set(0, 1.2, z);
      camera.lookAt(0, 1.13, 0);
    }
  });
  return null;
}

export default function SplashScene({ onReady }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.2, 2.15], fov: 30 }}
      onCreated={({ camera }) => camera.lookAt(0, 1.13, 0)}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <ambientLight intensity={0.3} />
      <directionalLight position={[-2, 3, 3]} intensity={2.2} />
      <directionalLight position={[2.5, 1, 2.5]} intensity={0.6} color="#dff3ea" />
      <directionalLight position={[3, 2.5, -2.5]} intensity={2.4} color="#2dd4bf" />
      <directionalLight position={[-3, 2, -2.5]} intensity={2.2} color="#4ade80" />
      <pointLight position={[0, 1.1, 0.8]} intensity={0.9} distance={1.6} decay={2} color="#4ade80" />

      <CamFit />
      <Greeter onReady={onReady} />

      <Environment resolution={128} environmentIntensity={1.5}>
        <Lightformer form="rect" intensity={3} position={[0, 3, 3]} scale={[6, 2, 1]} />
        <Lightformer form="rect" intensity={2} position={[-3, 1.2, 2]} rotation={[0, Math.PI / 3, 0]} scale={[1.2, 3, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[3, 1.2, 2]} rotation={[0, -Math.PI / 3, 0]} scale={[1, 3, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[0, 0.5, 4]} scale={[3, 1, 1]} />
        <Lightformer form="rect" intensity={3} color="#4ade80" position={[-4, 1.5, -2]} rotation={[0, Math.PI / 2, 0]} scale={[3, 0.5, 1]} />
        <Lightformer form="rect" intensity={2.6} color="#2dd4bf" position={[4, 2, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[3, 0.5, 1]} />
      </Environment>
    </Canvas>
  );
}
