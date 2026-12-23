/* eslint-disable react-refresh/only-export-components -- dev tool entry */
/* Dev-only close-up of the robot, for judging materials and lighting.
   /assets-src/capture/look.html?x=0&y=1.4&z=1.2&ly=1.3&raw=1 */
import { Suspense, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Canvas } from "@react-three/fiber";
import RobotModel from "../../src/components/three/robot/RobotModel";
import { applyStudio } from "../../src/components/three/robot/studio";
const q = new URLSearchParams(location.search);
const n = (k, d) => Number(q.get(k) ?? d);
function Bot() {
  const st = useRef({ t: 0, delta: 0.016, phase: "pause", phaseStart: 0, work: 0, wave: n("wave", 0), yaw: n("yaw", 0), pitch: 0, flash: 0, smile: n("smile", 0) });
  return <RobotModel st={st} onReady={() => {}} gesture={q.get("g") || "wave"} />;
}
createRoot(document.getElementById("root")).render(
  <Canvas camera={{ position: [n("x", 0), n("y", 1.35), n("z", 1.3)], fov: 30 }} dpr={1}
    onCreated={({ gl, scene, camera }) => { camera.lookAt(0, n("ly", 1.3), 0); applyStudio(gl, scene); }}>
    <directionalLight position={[-2, 3, 3]} intensity={2.2} />
    <directionalLight position={[3, 2.5, -2.5]} intensity={2.4} color="#2dd4bf" />
    <Suspense fallback={null}><Bot /></Suspense>
  </Canvas>,
);
