import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import InfoModal from "./InfoModal";

const prizes = [
  { position: "01", place: "FIRST PLACE", amount: "₹25,000", description: "For the team that delivers the most impactful solution.", featured: true },
  { position: "02", place: "SECOND PLACE", amount: "₹10,000", description: "For an outstanding idea with strong execution.", featured: false },
  { position: "03", place: "THIRD PLACE", amount: "₹5,000", description: "For an innovative solution with real-world potential.", featured: false },
];
const specialAwards = [
  { title: "BEST UI / UX", amount: "₹2,500" },
  { title: "BEST INNOVATION", amount: "₹2,500" },
];

export default function Prizes() {
  const [selected, setSelected] = useState(null);
  return (
    <section className="prizes-section" id="prizes">
      <div className="prizes-container">
        <div className="section-heading prizes-heading">
          <div className="section-heading-line" />
          <div><p className="section-label">REWARDS &amp; RECOGNITION</p><h2>PRIZES &amp; AWARDS</h2></div>
        </div>
        <p className="prizes-intro">Build something exceptional and get rewarded for your creativity, technical skills, and impact.</p>
        <div className="prizes-grid">
          {prizes.map((prize) => (
            <article className={`prize-main-card ${prize.featured ? "featured" : ""}`} key={prize.position}>
              <div className="prize-card-number">{prize.position}</div>
              <div className="prize-card-content">
                <p className="prize-place">{prize.place}</p>
                <h3>{prize.amount}</h3>
                <p className="prize-description">{prize.description}</p>
              </div>
              <button className="prize-card-arrow prize-arrow-button" type="button" aria-label={`View ${prize.place} winners`} onClick={() => setSelected({ title: prize.place, subtitle: "SYNAPSE 2027 WINNERS" })}><ArrowUpRight size={18} /></button>
              <div className="prize-card-glow" />
            </article>
          ))}
        </div>
        <div className="special-awards">
          <div className="special-awards-header">
            <div><p className="section-label">MORE WAYS TO WIN</p><h3>SPECIAL AWARDS</h3></div>
            <span>2 CATEGORIES</span>
          </div>
          <div className="special-awards-grid">
            {specialAwards.map((award, index) => (
              <button className="special-award special-award-button" key={award.title} type="button" onClick={() => setSelected({ title: award.title, subtitle: "SYNAPSE 2027 SPECIAL AWARD" })}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong><span>{award.title}</span><small>{award.amount}</small></strong>
                <b><ArrowUpRight size={16} /></b>
              </button>
            ))}
          </div>
        </div>
        <div className="prizes-note"><span />TOTAL PRIZE POOL ₹45,000</div>
      </div>
      <InfoModal isOpen={!!selected} onClose={() => setSelected(null)} type="winners" title={selected?.title} subtitle={selected?.subtitle} />
    </section>
  );
}
