import { Suspense, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import RBox from "./RBox";
import * as THREE from "three";
import { M, eyeMat, coreMat, EYE_BASE, EYE_HOT } from "./materials";
import { Desk, HoloKeyboard } from "./Holo";
import RobotModel, { ModelBoundary } from "./RobotModel";

/* ─────────────────────────────────────────────────────────────────────────────
   Sleek silver android: upper body, coding on a floating holo keyboard.
   Brain (one ref, no React state):
     work  type bursts → short think pauses → Enter. Never stops on its own.
     look  reads the code panel; head + eyes follow the cursor on a spring.
     wave  cursor over the robot: left hand waves, right hand keeps typing.
     flash click/tap: eyes + core flare, terminal prints a deploy.
   ───────────────────────────────────────────────────────────────────────────── */

const { damp, clamp, lerp } = THREE.MathUtils;
const ROOT_POS = [0.26, 0, -0.06];
const ROOT_YAW = -0.95;

const SWIVEL = 0.7; // chair turns toward the viewer while waving

const _v = new THREE.Vector3();

function setPhase(st, phase, t, dur) {
  st.phase = phase;
  st.phaseStart = t;
  st.phaseEnd = t + dur;
}
function nextPhase(st, t) {
  if (st.phase === "type") {
    if (Math.random() < 0.35) return setPhase(st, "enter", t, 0.26);
    return setPhase(st, "pause", t, 0.4 + Math.random() * 0.6);
  }
  return setPhase(st, "type", t, 1.6 + Math.random() * 3);
}

/** Spring toward target with a little overshoot. */
function spring(st, key, target, dt, k = 34, c = 8) {
  const v = key + "V";
  st[v] += (target - st[key]) * k * dt;
  st[v] *= Math.exp(-c * dt);
  st[key] += st[v] * dt;
}

/** Smooth tapered limb segment (lathe), length along -y. */
function useLimb(r0, r1, len) {
  return useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      const r = lerp(r0, r1, k) * (1 + Math.sin(k * Math.PI) * 0.18);
      pts.push(new THREE.Vector2(r, -k * len));
    }
    pts.unshift(new THREE.Vector2(0, 0));
    pts.push(new THREE.Vector2(0, -len));
    return new THREE.LatheGeometry(pts, 28);
  }, [r0, r1, len]);
}

/** Glowing joint ring (the reference's signature detail). */
function JointRing({ position, rotation, r }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh material={M.graphite}>
        <cylinderGeometry args={[r * 1.15, r * 1.15, 0.012, 28]} />
      </mesh>
      <mesh
        position={[0, 0, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={M.glowTeal}
      >
        <torusGeometry args={[r, r * 0.11, 8, 36]} />
      </mesh>
    </group>
  );
}

/** Seated leg: thigh forward, shin down, glowing knee ring. */
function Leg({ side }) {
  const thigh = useLimb(0.068, 0.05, 0.4);
  const shin = useLimb(0.05, 0.036, 0.38);
  return (
    <group
      position={[side * 0.1, 0.4, 0.02]}
      rotation={[-Math.PI / 2 + 0.08, 0, side * -0.06]}
    >
      <mesh material={M.joint}>
        <sphereGeometry args={[0.07, 20, 14]} />
      </mesh>
      <mesh geometry={thigh} position={[0, -0.02, 0]} material={M.graphite} />
      <mesh
        position={[0, -0.2, 0.025]}
        scale={[0.072, 0.19, 0.06]}
        material={M.silver}
      >
        <sphereGeometry args={[1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
      </mesh>
      <mesh position={[side * 0.05, -0.22, 0.05]} material={M.seam}>
        <boxGeometry args={[0.003, 0.18, 0.003]} />
      </mesh>
      <group
        position={[0, -0.41, 0]}
        rotation={[Math.PI / 2 - 0.08 + 0.12, 0, 0]}
      >
        <mesh material={M.joint}>
          <sphereGeometry args={[0.05, 18, 12]} />
        </mesh>
        <JointRing
          position={[side * 0.05, 0, 0]}
          rotation={[0, (side * Math.PI) / 2, 0]}
          r={0.034}
        />
        <mesh geometry={shin} position={[0, -0.02, 0]} material={M.silver} />
        <mesh position={[0, -0.16, 0.035]} material={M.graphite}>
          <boxGeometry args={[0.03, 0.16, 0.01]} />
        </mesh>
        <group position={[0, -0.4, 0]}>
          <RBox
            args={[0.08, 0.04, 0.16]}
            radius={0.012}
            smoothness={2}
            position={[0, -0.01, 0.04]}
            material={M.graphite}
          />
          <mesh position={[0, 0.004, 0.11]} material={M.glow}>
            <boxGeometry args={[0.05, 0.003, 0.003]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Gaming chair behind the robot. */
function Chair() {
  return (
    <group position={[0, 0, -0.02]}>
      {/* headrest + armrests */}
      <RBox
        args={[0.3, 0.12, 0.06]}
        radius={0.03}
        smoothness={3}
        position={[0, 1.12, -0.3]}
        rotation={[-0.12, 0, 0]}
        material={M.chair}
      />
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.28, 0, 0.02]}>
          <mesh position={[0, 0.44, -0.04]} material={M.chrome}>
            <boxGeometry args={[0.02, 0.2, 0.02]} />
          </mesh>
          <RBox
            args={[0.06, 0.03, 0.26]}
            radius={0.012}
            smoothness={2}
            position={[0, 0.555, 0.02]}
            material={M.chair}
          />
          <mesh position={[sd * 0.031, 0.555, 0.02]} material={M.seam}>
            <boxGeometry args={[0.003, 0.003, 0.2]} />
          </mesh>
        </group>
      ))}
      <RBox
        args={[0.5, 0.07, 0.48]}
        radius={0.025}
        smoothness={2}
        position={[0, 0.33, 0.04]}
        material={M.chair}
      />
      <RBox
        args={[0.46, 0.62, 0.06]}
        radius={0.03}
        smoothness={3}
        position={[0, 0.72, -0.24]}
        rotation={[-0.12, 0, 0]}
        material={M.chair}
      />
      {[-1, 1].map((sd) => (
        <mesh
          key={sd}
          position={[sd * 0.2, 0.72, -0.205]}
          rotation={[-0.12, 0, 0]}
          material={M.seam}
        >
          <boxGeometry args={[0.004, 0.52, 0.004]} />
        </mesh>
      ))}
      <mesh position={[0, 0.18, 0.02]} material={M.chrome}>
        <cylinderGeometry args={[0.026, 0.026, 0.28, 10]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[
            Math.sin((i * Math.PI * 2) / 5) * 0.13,
            0.03,
            0.02 + Math.cos((i * Math.PI * 2) / 5) * 0.13,
          ]}
          rotation={[0, (i * Math.PI * 2) / 5, 0]}
          material={M.chair}
        >
          <boxGeometry args={[0.03, 0.025, 0.26]} />
        </mesh>
      ))}
    </group>
  );
}

/* ── Arm ─────────────────────────────────────────────────────────────────── */
export default function Robot({ pointer, brain, onModel }) {
  const body = useRef(null);
  const head = useRef(null);
  const swivel = useRef(null);
  const s = useRef({
    t: 0,
    delta: 0,
    phase: "type",
    phaseStart: 0,
    phaseEnd: 2,
    work: 1,
    yaw: -0.25,
    yawV: 0,
    pitch: 0.2,
    pitchV: 0,
    look: 0,
    wave: 0,
    lastNear: -9,
    flash: 0,
    flashAt: -9,
    tapSeen: -99,
    near: false,
    readAt: 0,
    readRight: false,
  });

  useFrame((state, rawDelta) => {
    const st = s.current;
    const delta = Math.min(rawDelta, 0.1);
    const t = state.clock.elapsedTime;
    const p = pointer.current;
    st.t = t;
    st.delta = delta;

    // ── Work rhythm ───────────────────────────────────────────────────
    if (t > st.phaseEnd) {
      nextPhase(st, t);
      if (st.phase === "enter") brain.pressEnter();
    }
    st.work = damp(
      st.work,
      st.phase === "type" ? 1 : st.phase === "enter" ? 0.6 : 0.15,
      8,
      delta,
    );
    brain.setTyping(st.work);

    // ── Cursor vs head on screen ──────────────────────────────────────
    head.current.getWorldPosition(_v);
    _v.y -= 0.05;
    _v.project(state.camera);
    const hx = _v.x;
    const hy = _v.y;
    const near =
      p.active &&
      Math.abs(p.x - hx) < 0.34 &&
      p.y > hy - 0.75 &&
      p.y < hy + 0.3;
    if (near !== st.near) {
      st.near = near;
    }
    if (near) st.lastNear = t;
    if (p.tapAt !== st.tapSeen) {
      st.tapSeen = p.tapAt;
      if (p.tapAt > 0) {
        st.flashAt = t;
        st.lastNear = t;
        brain.deploy();
      }
    }
    const waving = t - st.lastNear < 1.2;
    st.wave = damp(st.wave, waving ? 1 : 0, waving ? 4 : 2.5, delta);
    st.flash = Math.max(0, 1 - (t - st.flashAt) / 1.1);
    st.look = damp(st.look, p.active ? 1 : 0, 3, delta);

    // ── Head: read the panels ↔ look at the cursor (spring) ───────────
    if (t > st.readAt) {
      st.readRight = Math.random() < 0.25;
      st.readAt = t + 2 + Math.random() * 3;
    }
    // reads the desk monitor (straight ahead, below eye level); glances at the
    // terminal panel now and then; looks up at the top panel while thinking
    const readYaw = st.phase === "pause" ? 0.03 : st.readRight ? -0.5 : 0;
    const readPitch = st.phase === "pause" ? -0.12 : st.readRight ? 0.02 : 0.32;
    const curYaw = clamp(
      (p.x - hx) * 1.1 - ROOT_YAW * 0.8 - st.wave * SWIVEL,
      -0.5,
      1.15,
    );
    const curPitch = clamp(-(p.y - hy) * 0.7, -0.4, 0.45);
    const w = Math.max(st.look * 0.85, st.wave);
    spring(st, "yaw", lerp(readYaw, curYaw, w), delta);
    spring(st, "pitch", lerp(readPitch, curPitch, w), delta);
    head.current.rotation.y = st.yaw;
    head.current.rotation.x = st.pitch;
    head.current.rotation.z = damp(
      head.current.rotation.z,
      st.phase === "pause" ? 0.1 : st.wave * -0.08,
      4,
      delta,
    );

    // ── Eyes flare when he sees you ──────────────────────────────────
    eyeMat.color
      .copy(EYE_BASE)
      .lerp(EYE_HOT, Math.max(st.flash, st.wave * 0.45));

    // ── Core pulses with keystrokes ───────────────────────────────────
    const beat = 0.55 + 0.45 * Math.abs(Math.sin(t * 5.5)) * st.work;
    coreMat.color.copy(EYE_BASE).multiplyScalar(beat).lerp(EYE_HOT, st.flash);

    swivel.current.rotation.y = st.wave * SWIVEL;

    // ── Body: breathing, turns a little toward you ────────────────────
    const breath = Math.sin(t * 1.4);
    body.current.position.y = breath * 0.004;
    body.current.rotation.y = damp(
      body.current.rotation.y,
      st.yaw * 0.22,
      3,
      delta,
    );
    body.current.rotation.x = damp(
      body.current.rotation.x,
      0.06 - st.wave * 0.04,
      3,
      delta,
    );

  });

  return (
    <group position={ROOT_POS} rotation={[0, ROOT_YAW, 0]}>
      {/* swivel: chair + robot turn together; desk stays put */}
      <group ref={swivel}>
        <group ref={body}>
          <ModelBoundary>
            <Suspense fallback={null}>
              <RobotModel st={s} onReady={onModel} />
            </Suspense>
          </ModelBoundary>
{/* anchor for "is the cursor near his head" checks */}
            <group ref={head} position={[0, 1.22, 0.015]} />
          </group>

          <Leg side={1} />
        <Leg side={-1} />
        <Chair />
      </group>
      <Desk st={s} />
      <HoloKeyboard st={s} />
    </group>
  );
}
