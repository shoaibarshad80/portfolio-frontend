import { useEffect, useMemo } from "react";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Rounded box from three's own geometry (keeps drei out of the robot chunk). */
export default function RBox({ args: [w, h, d], radius, smoothness = 2, ...props }) {
  const geo = useMemo(() => new RoundedBoxGeometry(w, h, d, smoothness, radius), [w, h, d, smoothness, radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} {...props} />;
}
