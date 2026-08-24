const prizes = [
  {
    position: "01",
    place: "FIRST PLACE",
    amount: "₹50,000",
    description: "For the team that delivers the most impactful solution.",
    featured: true,
  },
  {
    position: "02",
    place: "SECOND PLACE",
    amount: "₹30,000",
    description: "For an outstanding idea with strong execution.",
    featured: false,
  },
  {
    position: "03",
    place: "THIRD PLACE",
    amount: "₹20,000",
    description: "For an innovative solution with real-world potential.",
    featured: false,
  },
];

const specialAwards = [
  "BEST UI / UX",
  "BEST INNOVATION",
  "BEST BEGINNER TEAM",
];

function Prizes() {
  return (
    <section className="prizes-section" id="prizes">
      <div className="prizes-container">

        <div className="section-heading prizes-heading">
          <div className="section-heading-line" />

          <div>
            <p className="section-label">
              REWARDS &amp; RECOGNITION
            </p>

            <h2>PRIZES &amp; AWARDS</h2>
          </div>
        </div>

        <p className="prizes-intro">
          Build something exceptional and get rewarded
          for your creativity, technical skills, and impact.
        </p>

        <div className="prizes-grid">
          {prizes.map((prize) => (
            <article
              className={`prize-main-card ${
                prize.featured ? "featured" : ""
              }`}
              key={prize.position}
            >
              <div className="prize-card-number">
                {prize.position}
              </div>

              <div className="prize-card-content">
                <p className="prize-place">
                  {prize.place}
                </p>

                <h3>{prize.amount}</h3>

                <p className="prize-description">
                  {prize.description}
                </p>
              </div>

              <div className="prize-card-arrow">
                ↗
              </div>

              <div className="prize-card-glow" />
            </article>
          ))}
        </div>

        <div className="special-awards">

          <div className="special-awards-header">
            <div>
              <p className="section-label">
                MORE WAYS TO WIN
              </p>

              <h3>SPECIAL AWARDS</h3>
            </div>

            <span>+ MORE</span>
          </div>

          <div className="special-awards-grid">
            {specialAwards.map((award, index) => (
              <div
                className="special-award"
                key={award}
              >
                <span>
                  {String(index + 1).padStart(2, "0")}
                </span>

                <strong>{award}</strong>

                <b>↗</b>
              </div>
            ))}
          </div>

        </div>

        <div className="prizes-note">
          <span />
          PRIZES ARE SUBJECT TO FINAL CONFIRMATION
        </div>

      </div>
    </section>
  );
}

export default Prizes;