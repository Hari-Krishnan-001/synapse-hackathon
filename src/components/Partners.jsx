const sponsors = [
  {
    name: "MICROSOFT",
    logo: "/images/sponsors/microsoft.png",
  },
  {
    name: "AWS",
    logo: "/images/sponsors/aws.png",
  },
  {
    name: "GOOGLE",
    logo: "/images/sponsors/google.png",
  },
  {
    name: "TATA",
    logo: "/images/sponsors/tata.png",
  },
  {
    name: "INFOSYS",
    logo: "/images/sponsors/infosys.png",
  },
  {
    name: "ACCENTURE",
    logo: "/images/sponsors/accenture.png",
  },
  {
    name: "WIPRO",
    logo: "/images/sponsors/wipro.png",
  },
];

function Partners() {
  return (
    <section
      className="partners-section"
      id="sponsors"
    >
      <div className="partners-container">

        <div className="section-heading partners-heading">
          <div className="section-heading-line" />

          <div>
            <p className="section-label">
              POWERED BY INNOVATION
            </p>

            <h2>OUR SPONSORS</h2>
          </div>
        </div>

        <p className="partners-intro">
          We are proud to collaborate with organizations
          that believe in innovation, technology, and the
          next generation of builders.
        </p>

        <div className="partners-grid">
          {sponsors.map((sponsor, index) => (
            <div
              className="partner-card"
              key={sponsor.name}
            >
              <span className="partner-number">
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="partner-logo-wrapper">
                <img
                  src={sponsor.logo}
                  alt={`${sponsor.name} logo`}
                  className="partner-logo"
                  onError={(event) => {
                    event.currentTarget.style.display =
                      "none";

                    event.currentTarget
                      .parentElement
                      .classList.add(
                        "partner-logo-fallback"
                      );
                  }}
                />

                <span className="partner-fallback-name">
                  {sponsor.name}
                </span>
              </div>

              <span className="partner-arrow">
                ↗
              </span>
            </div>
          ))}

          <div className="partner-card partner-more-card">
            <span className="partner-more-plus">
              +
            </span>

            <strong>MORE PARTNERS</strong>

            <span className="partner-arrow">
              ↗
            </span>
          </div>
        </div>

        <div className="partners-bottom">

          <div className="partners-line" />

          <p>
            INTERESTED IN PARTNERING WITH SYNAPSE?
          </p>

          <button
            type="button"
            onClick={() => {
              window.location.href =
                "mailto:synapse@example.com?subject=Synapse%202026%20Sponsorship";
            }}
          >
            BECOME A PARTNER
            <span>→</span>
          </button>

        </div>

      </div>
    </section>
  );
}

export default Partners;