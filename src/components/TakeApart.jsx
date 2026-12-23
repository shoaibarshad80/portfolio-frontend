import { usePortfolio } from "../hooks/usePortfolio";
import { shotSrc } from "../utils/shotSrc";
import SectionHeader from "./motion/SectionHeader";

/* One spoken expense, followed down through SpendSmart. The app separates into
   its real layers and the entry drops from one to the next (motion in
   takeapart.css, driven by scroll). Facts come from the project's own notes. */
const STEPS = [
  { title: "You say it", text: "\u201cAdd 500 rupees for food.\u201d The browser listens through the Web Speech API." },
  { title: "React writes the entry", text: "The sentence becomes a category and an amount, and the dashboard shows it." },
  { title: "Express checks it", text: "Only a signed-in session gets through. Then the month\u2019s budget is worked out again." },
  { title: "SQL Server keeps it", text: "The entry is stored, every open tab updates, and you get an alert if you went over budget." },
];

export default function TakeApart() {
  const { projects } = usePortfolio();
  const app = projects.find((p) => p.id === "spendsmart");
  const shot = app?.screenshots?.[0];
  if (!shot) return null;
  return (
    <section id="inside" className="ta" aria-label="Inside SpendSmart">
      <div className="ta-pin">
        <div className="container-x ta-grid">
          <div className="ta-copy">
            <SectionHeader
              title="One sentence, all the way down."
              subtitle="SpendSmart logs an expense by voice. Follow one through the app I built."
            />
            <ol className="ta-steps">
              {STEPS.map((s, i) => (
                <li key={s.title} style={{ "--k": i }}>
                  <h3 className="font-display">{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="ta-stage" aria-hidden="true">
            <div className="ta-stack">
              <div className="ta-layer is-db" style={{ "--z": -1, "--k": 3 }}>
                <b className="font-display">SQL Server</b>
                <div className="ta-row is-head"><span>Category</span><span>Amount</span></div>
                <div className="ta-row"><i /><i /></div>
                <div className="ta-row"><i /><i /></div>
                <div className="ta-row is-new"><span>Food</span><span>500</span></div>
                <em />
              </div>
              <div className="ta-layer is-api" style={{ "--z": 0, "--k": 2 }}>
                <b className="font-display">Express API</b>
                <ul><li>Check the session</li><li>Save the entry</li><li>Update the budget</li></ul>
                <em />
              </div>
              <div className="ta-layer is-ui" style={{ "--z": 1, "--k": 1 }}>
                <img src={shotSrc(shot)} alt="" loading="lazy" decoding="async" />
                <em />
              </div>
              <span className="ta-drop" />
            </div>
            <span className="ta-say font-display">Add 500 rupees for food</span>
          </div>
        </div>
      </div>
    </section>
  );
}
