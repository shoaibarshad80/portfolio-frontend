import * as THREE from "three";

/* Soft-box reflections for the chrome, baked once into scene.environment.
   [color, intensity, position, scale] — panels face the origin. */
const PANELS = [
  ["#ffffff", 3, [0, 3, 3], [6, 2]],
  ["#ffffff", 2, [-3, 1.2, 2], [1.2, 3]],
  ["#ffffff", 1.4, [3, 1.2, 2], [1, 3]],
  ["#ffffff", 1.4, [0, 0.5, 4], [3, 1]],
  ["#ffffff", 0.8, [0, -2, 1], [6, 4]],
  ["#4ade80", 3, [-4, 1.5, -2], [3, 0.5]],
  ["#2dd4bf", 2.6, [4, 2, -2], [3, 0.5]],
];

/** Bake the studio into `scene.environment`. Call once from <Canvas onCreated>. */
export function applyStudio(gl, scene, intensity = 1.5) {
  const studio = new THREE.Scene();
  const plane = new THREE.PlaneGeometry(1, 1);
  const mats = PANELS.map(([color, k, pos, [w, h]]) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(k),
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const m = new THREE.Mesh(plane, mat);
    m.position.set(...pos);
    m.scale.set(w, h, 1);
    m.lookAt(0, 0, 0);
    studio.add(m);
    return mat;
  });
  const pmrem = new THREE.PMREMGenerator(gl);
  scene.environment = pmrem.fromScene(studio, 0, 0.1, 50, { size: 128 }).texture;
  scene.environmentIntensity = intensity;
  pmrem.dispose();
  plane.dispose();
  mats.forEach((m) => m.dispose());
}
