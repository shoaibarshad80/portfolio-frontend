import { useState } from "react";
import { usePortfolio } from "../hooks/usePortfolio";
import SectionHeader from "./motion/SectionHeader";

/* The School Management System seen from its three logins. Pick a role and the
   parts of the database it can reach light up (roles as the project documents
   them). */
const AREAS = [
  ["Students", 50, 7], ["Teachers", 77, 13], ["Classes", 92, 31], ["Subjects", 94, 54],
  ["Timetable", 84, 76], ["Results", 63, 91], ["Attendance", 37, 91], ["Fees", 16, 76],
  ["Salaries", 6, 54], ["Expenses", 8, 31], ["Announcements", 23, 13], ["Activity log", 50, 26],
];
const ROLES = [
  { id: "Admin", can: AREAS.map(([a]) => a), text: "Runs everything: users, academics, exams, money and the activity log." },
  { id: "Teacher", can: ["Classes", "Attendance", "Results", "Timetable", "Salaries"], text: "Marks attendance, grades exams, checks the timetable and their own salary history." },
  { id: "Student", can: ["Results", "Attendance", "Fees", "Timetable", "Announcements"], text: "Sees their results, attendance, fees, timetable and announcements." },
];

export default function SchoolMap() {
  const { projects } = usePortfolio();
  const [role, setRole] = useState(ROLES[1]);
  if (!projects.some((p) => p.id === "sms")) return null;
  return (
    <section id="school" className="section-y relative" aria-label="Inside the school system">
      <div className="container-x school">
        <div>
          <SectionHeader
            title="One school, three logins."
            subtitle="My Java desktop app runs a real school on 15+ linked SQL Server tables. Pick who signs in."
          />
          <div className="school-roles" role="group" aria-label="Who signs in">
            {ROLES.map((r) => (
              <button key={r.id} type="button" aria-pressed={r === role} onClick={() => setRole(r)}>{r.id}</button>
            ))}
          </div>
          <p className="school-text" aria-live="polite">{role.text}</p>
        </div>
        <div className="school-map">
          <svg viewBox="0 0 122 100" aria-hidden="true">
            {AREAS.map(([a, x, y], i) => {
              const sx = x * 1.22; // the drawing is 1.22 times as wide as it is tall
              const d = `M61 53 Q${(61 + sx) / 2 + (y - 53) * 0.16} ${(53 + y) / 2 - (sx - 61) * 0.16} ${sx} ${y}`;
              return (
                <g key={a} style={{ "--k": i }}>
                  <path d={d} pathLength="1" className="school-wire" />
                  <path d={d} pathLength="1" className={`school-lit ${role.can.includes(a) ? "is-on" : ""}`} />
                </g>
              );
            })}
          </svg>
          <div className="school-core font-display"><b key={role.id}>{role.id}</b></div>
          <ul>
            {AREAS.map(([a, x, y], i) => (
              <li key={a} className={role.can.includes(a) ? "is-on" : ""} style={{ left: `${x}%`, top: `${y}%`, "--k": i }}>{a}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
