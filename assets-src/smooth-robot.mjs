/* Dev-only: gives the rigged robot smooth, crease-aware normals and welds it
   (the first export was flat-shaded: every triangle showed as a facet).
   Needs @gltf-transform/{core,extensions,functions} and draco3dgltf.
     node smooth-robot.mjs in.glb out.glb [creaseDegrees] */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { unweld, weld, prune } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { writeFileSync } from "node:fs";

const [, , src, dst, deg = "55"] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.decoder": await draco3d.createDecoderModule(),
  "draco3d.encoder": await draco3d.createEncoderModule(),
});
const doc = await io.read(src);
await doc.transform(unweld());
const crease = Math.cos((Number(deg) * Math.PI) / 180);

for (const mesh of doc.getRoot().listMeshes())
  for (const prim of mesh.listPrimitives()) {
    const p = prim.getAttribute("POSITION").getArray();
    const n = p.length / 3;
    const face = new Float32Array(n); // unit face normals, per triangle
    const wt = new Float32Array(n); // corner angle
    const at = new Map();
    const key = (i) => `${Math.round(p[i * 3] * 2e4)},${Math.round(p[i * 3 + 1] * 2e4)},${Math.round(p[i * 3 + 2] * 2e4)}`;
    const v = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const len = (a) => Math.hypot(...a) || 1e-12;
    for (let t = 0; t < n; t += 3) {
      const P = [v(t), v(t + 1), v(t + 2)];
      const a = sub(P[1], P[0]), b = sub(P[2], P[0]);
      const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const l = len(c);
      for (let k = 0; k < 3; k++) {
        face[t + k] = c[k] / l;
        const e = sub(P[(k + 1) % 3], P[k]), f = sub(P[(k + 2) % 3], P[k]);
        // angle x area: big flat panels win over sliver triangles
        wt[t + k] = Math.acos(Math.min(1, Math.max(-1, dot(e, f) / (len(e) * len(f))))) * l;
        const id = key(t + k);
        at.has(id) ? at.get(id).push(t + k) : at.set(id, [t + k]);
      }
    }
    const out = new Float32Array(n * 3);
    for (const corners of at.values())
      for (const i of corners) {
        const fi = i - (i % 3);
        const s = [0, 0, 0];
        for (const j of corners) {
          const fj = j - (j % 3);
          const d = face[fi] * face[fj] + face[fi + 1] * face[fj + 1] + face[fi + 2] * face[fj + 2];
          if (d < crease) continue;
          for (let k = 0; k < 3; k++) s[k] += face[fj + k] * wt[j];
        }
        const l = len(s);
        for (let k = 0; k < 3; k++) out[i * 3 + k] = l > 1e-9 ? s[k] / l : face[fi + k];
      }
    prim.getAttribute("NORMAL").setArray(out);
  }
await doc.transform(weld(), prune());
doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({
  method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
  quantizationBits: { POSITION: 14, NORMAL: 10, TEX_COORD: 12, GENERIC: 12 },
});
const glb = await io.writeBinary(doc);
writeFileSync(dst, glb);
const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
console.log("verts", prim.getAttribute("POSITION").getCount(), "bytes", glb.length);
const tex = doc.getRoot().listTextures()[0];
writeFileSync(dst.replace(/\.glb$/, ".webp"), tex.getImage());
