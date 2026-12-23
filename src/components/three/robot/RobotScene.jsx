import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import Robot from "./Robot";
import { Monitor } from "./Holo";
import { createCodeScreen } from "./codeScreen";
import { applyStudio } from "./studio";

/* Lazy entry for the hero robot (desktop only; phones get the poster image).
   Owns the canvas, lights, holo screens, pointer tracking and off-screen
   pausing.

   Boot order, so the page never freezes: mount with the render loop off → wait
   for the GLB → compile every shader in the background (compileAsync) → start
   the loop → tell the hero, which cross-fades from the poster. */

const CAM = new THREE.Vector3(0.1, 1.3, 3.1);
const LOOK = new THREE.Vector3(-0.07, 0.97, 0.1);

/** Pointer in canvas NDC; "active" while it is anywhere over the hero. */
function usePointer(wrap) {
  const p = useRef({ x: 0, y: 0, active: false, tapAt: -99 });
  useEffect(() => {
    const area = () => wrap.current?.closest("section") || wrap.current;
    const onMove = (e) => {
      const el = wrap.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const a = area().getBoundingClientRect();
      p.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      p.current.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      p.current.active =
        e.clientX >= a.left &&
        e.clientX <= a.right &&
        e.clientY >= a.top &&
        e.clientY <= a.bottom;
    };
    const onLeave = () => (p.current.active = false);
    const onDown = (e) => {
      const r = wrap.current?.getBoundingClientRect();
      if (
        r &&
        e.clientX > r.left &&
        e.clientX < r.right &&
        e.clientY > r.top &&
        e.clientY < r.bottom
      ) {
        onMove(e);
        p.current.tapAt = performance.now() / 1000;
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [wrap]);
  return p;
}

/** Tracks the site's light/dark theme (html[data-theme]). */
function useLightTheme() {
  const [light, setLight] = useState(
    () => document.documentElement.dataset.theme === "light",
  );
  useEffect(() => {
    const el = document.documentElement;
    const mo = new MutationObserver(() =>
      setLight(el.dataset.theme === "light"),
    );
    mo.observe(el, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return light;
}

function createBrain() {
  return {
    typing: 1,
    enters: 0,
    deploys: 0,
    setTyping(v) {
      this.typing = v;
    },
    pressEnter() {
      this.enters++;
    },
    deploy() {
      this.deploys++;
    },
  };
}

function createScreens() {
  return {
    code: createCodeScreen(0),
  };
}

const SCREEN_STEP = 0.07; // one screen redraw per step, round-robin

/** Drives the screens from the robot's work rhythm. A redraw means a canvas
 *  repaint + texture upload, so at most one screen updates per step. */
function Ticker({ screens, brain }) {
  const since = useRef(0);
  useFrame((_, delta) => {
    since.current += Math.min(delta, 0.1);
    if (since.current < SCREEN_STEP) return;
    screens.code.update(since.current, 0.15 + brain.typing * 0.95);
    since.current = 0;
  });
  return null;
}

/** Compiles the finished scene off the main path, then reports ready. */
function Boot({ start, onCompiled }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    if (!start) return;
    let alive = true;
    const done = () => alive && onCompiled();
    gl.compileAsync(scene, camera).then(done, done);
    return () => {
      alive = false;
    };
  }, [start, gl, scene, camera, onCompiled]);
  return null;
}

/** Fires once after two real frames are on screen. */
function FirstFrames({ onReady }) {
  const n = useRef(0);
  useFrame(() => {
    if (++n.current === 3) onReady?.();
  });
  return null;
}

/** Keeps the frame rate up on weak GPUs: lowers the pixel ratio in steps when
 *  the average frame is slow. Never raises it again, so it cannot flicker. */
function AutoQuality() {
  const setDpr = useThree((s) => s.setDpr);
  const s = useRef({ t: 0, n: 0, dpr: 0 });
  useFrame((state, delta) => {
    const c = s.current;
    if (delta > 0.25) return; // tab switch
    c.t += delta;
    c.n++;
    if (c.t < 1.5) return;
    const fps = c.n / c.t;
    c.t = c.n = 0;
    const now = state.viewport.dpr;
    if (fps < 50 && now > 0.8) setDpr(Math.max(0.8, now - 0.2));
  });
  return null;
}

/** Soft round shadow under the chair: one textured plane, no shadow pass. */
function FloorShadow({ light }) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(0,0,0,0.9)");
    r.addColorStop(0.55, "rgba(0,0,0,0.35)");
    r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh position={[0, 0.003, 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.6, 1.9]} />
      <meshBasicMaterial map={map} transparent opacity={light ? 0.4 : 0.6} depthWrite={false} />
    </mesh>
  );
}

/** Camera micro-parallax toward the cursor. */
function CameraRig({ pointer }) {
  useFrame((state, delta) => {
    const p = pointer.current;
    const dt = Math.min(delta, 0.1);
    const cam = state.camera;
    const tx = CAM.x + (p.active ? p.x * 0.28 : 0);
    const ty = CAM.y + (p.active ? p.y * 0.12 : 0);
    cam.position.x = THREE.MathUtils.damp(cam.position.x, tx, 2, dt);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, ty, 2, dt);
    cam.lookAt(LOOK);
  });
  return null;
}

export default function RobotScene({ onReady }) {
  const wrap = useRef(null);
  const [visible, setVisible] = useState(true);
  const [screens] = useState(createScreens);
  const [brain] = useState(createBrain);
  const pointer = usePointer(wrap);
  const [modelIn, setModelIn] = useState(false);
  const [compiled, setCompiled] = useState(false);
  const onModel = useCallback((ok) => setModelIn(ok), []);
  const onCompiled = useCallback(() => setCompiled(true), []);
  const light = useLightTheme();

  useEffect(
    () => () => {
      screens.code.dispose();
    },
    [screens],
  );

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={wrap}
      className="robot-canvas absolute inset-0 pointer-events-none"
    >
      <Canvas
        frameloop={compiled && visible ? "always" : "never"}
        dpr={[1, 1.5]}
        camera={{ position: CAM.toArray(), fov: 27 }}
        onCreated={({ gl, scene, camera }) => {
          camera.lookAt(LOOK);
          applyStudio(gl, scene);
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
      >
        {/* studio key + cool fill + green/teal rims carve the silver */}
        <ambientLight intensity={0.25} />
        <directionalLight
          position={[-2, 3, 3]}
          intensity={2.2}
          color="#ffffff"
        />
        <directionalLight
          position={[2.5, 1, 2.5]}
          intensity={0.6}
          color="#dff3ea"
        />
        <directionalLight
          position={[3, 2.5, -2.5]}
          intensity={2.4}
          color="#2dd4bf"
        />
        <directionalLight
          position={[-3, 2, -2.5]}
          intensity={2.0}
          color="#4ade80"
        />
        <pointLight
          position={[0, 0.95, 0.65]}
          intensity={0.45}
          distance={1.4}
          decay={2}
          color="#4ade80"
        />

        <Robot pointer={pointer} brain={brain} onModel={onModel} />
        <FloorShadow light={light} />

        {/* real monitor on the desk, right in front of him */}
        <Monitor
          texture={screens.code.texture}
          position={[-0.4, 0.746, 0.42]}
          rotation={[0, 1.2, 0]}
          light={light}
        />

        <Ticker screens={screens} brain={brain} />
        <CameraRig pointer={pointer} />
        <AutoQuality />
        <Boot start={modelIn} onCompiled={onCompiled} />
        <FirstFrames onReady={onReady} />
      </Canvas>
    </div>
  );
}
