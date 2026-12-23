/* How a project runs and the common questions. Used by Services and Home;
   `home` replaces answers that point at the booking form. */
export const PROCESS = [
  { n: "01", title: "Tell me the goal", desc: "Book below or ping WhatsApp with the problem you want solved — a paragraph is enough to start." },
  { n: "02", title: "Scope & quote", desc: "We turn the goal into a short written scope: features, timeline and a fixed price before anything starts." },
  { n: "03", title: "Build with check-ins", desc: "You see progress as it happens — staging links at every milestone, feedback folded in as we go." },
  { n: "04", title: "Launch & handover", desc: "Deployed to your domain with credentials handed over, plus a walkthrough and a support window." },
];

export const FAQ = [
  {
    q: "What does a project cost?",
    home: "Every build is scoped individually: a landing page and a full admin dashboard are different jobs. After the first short conversation you get a fixed written quote, so there are no surprises halfway through.",
    a: "Every build is scoped individually — a landing page and a full admin dashboard are different jobs. After the first short conversation you get a fixed written quote, so there are no surprises halfway through. The booking form's \"project size\" field is enough for a first estimate.",
  },
  {
    q: "How do we start?",
    home: "Send the form below, or message me on WhatsApp with two lines about the project. The next step is a short conversation about scope.",
    a: "Pick the closest service above and hit \"Book this service\" — the form below pre-fills it. Or message me directly on WhatsApp with two lines about the project. Either way, the next step is a short call or chat to pin down the scope.",
  },
  {
    q: "Do you work with small businesses and students?",
    a: "Yes — most of my production work started exactly there. Farooq Agencies is a traditional medical supply business I digitized end-to-end, and it has run with zero downtime since launch. If the project is real, it counts.",
  },
];
