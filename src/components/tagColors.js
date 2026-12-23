/* Primary + gradient hues per journey milestone — shared by TimelineItem
   (badges, year gradient, card tint) and Journey (nodes, connectors).
   Separate file: react-refresh/only-export-components forbids non-component
   exports alongside components. */

export const TAG_COLORS = {
  Education: "#22c55e",
  Desktop: "#22c55e",
  "Full-Stack": "#22c55e",
  Internship: "#e3b968",
  "Client Work": "#4ade80",
  Next: "#22c55e",
};

export const TAG_GRADIENTS = {
  Education: ["#22c55e", "#22c55e"],
  Desktop: ["#22c55e", "#4ade80"],
  "Full-Stack": ["#22c55e", "#4ade80"],
  Internship: ["#e3b968", "#f97316"],
  "Client Work": ["#4ade80", "#22c55e"],
  Next: ["#22c55e", "#4ade80"],
};
