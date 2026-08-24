import PrizePool from "./PrizePool";
import Timeline from "./Timeline";
import WhyParticipate from "./WhyParticipate";

function Highlights() {
  return (
    <section className="highlights-section" id="highlights">
      <div className="highlights-container">
        <div className="section-heading highlights-heading">
          <div className="section-heading-line" />

          <div>
            <p className="section-label">EXPLORE SYNAPSE</p>

            <h2>THE HACKATHON EXPERIENCE</h2>
          </div>
        </div>

        <div className="highlights-grid">
          <PrizePool />
          <Timeline />
          <WhyParticipate />
        </div>
      </div>
    </section>
  );
}

export default Highlights;