import { usePortfolio } from "../hooks/usePortfolio";
import { shotSrc } from "../utils/shotSrc";
import SectionHeader from "./motion/SectionHeader";

/* Farooq Agencies before and after: the shop's paper register, whose pages
   turn as you scroll until the live store is left. Facts from the case study. */
const PAGES = [
  { title: "Stock", lines: ["Counted by hand", "Written in a register", "Reconciled every day"] },
  { title: "Orders", lines: ["Taken by phone", "No way to browse", "No way to order online"] },
  { title: "Questions", lines: ["The same ones, daily", "Answered one by one", "Hours of the owner\u2019s day"] },
];

export default function PaperToLive() {
  const { projects } = usePortfolio();
  const shop = projects.find((p) => p.id === "farooq");
  const shot = shop?.screenshots?.[0];
  if (!shot) return null;
  return (
    <section id="paper" className="sheet ledger" data-theme="light" aria-label="From paper to a live store">
      <div className="ledger-pin">
        <div className="container-x ledger-grid">
          <div>
            <SectionHeader
              title="This shop ran on paper."
              subtitle="Farooq Agencies kept its stock in handwritten registers and took orders by phone. Then I built this."
            />
            <ul className="ledger-after">
              <li>50+ products with live stock</li>
              <li>Inquiries arrive on WhatsApp</li>
              <li>Zero downtime since launch</li>
            </ul>
            {shop.live && <a className="more-link" href={shop.live} target="_blank" rel="noreferrer">Visit the live store</a>}
          </div>
          <div className="ledger-book">
            <img src={shotSrc(shot)} alt="Farooq Agencies online store" loading="lazy" decoding="async" />
            {PAGES.map((p, i) => (
              <div key={p.title} className="ledger-page" style={{ "--k": i }}>
                <div className="ledger-front">
                  <b>{p.title}</b>
                  {p.lines.map((l) => <span key={l}>{l}</span>)}
                </div>
                <div className="ledger-back" aria-hidden="true" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
