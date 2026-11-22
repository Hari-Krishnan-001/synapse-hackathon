import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function Partners() {
  const [sponsors, setSponsors] = useState([]);

  useEffect(() => {
    const loadSponsors = async () => {
      const { data, error } = await supabase
        .from("sponsors")
        .select("id, name, logo_url, website_url")
        .order("display_order", { ascending: true });

      if (error) {
        console.error("Error loading sponsors:", error);
        return;
      }

      setSponsors(data || []);
    };

    loadSponsors();
  }, []);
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
              key={sponsor.id}
            >
              <span className="partner-number">
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="partner-logo-wrapper">
                <img
                  src={sponsor.logo_url}
                  alt={`${sponsor.name} logo`}
                  className="partner-logo"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                  }}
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

              {sponsor.website_url ? (
                <a
                  className="partner-arrow"
                  href={sponsor.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit ${sponsor.name} website`}
                >
                  ↗
                </a>
              ) : (
                <span className="partner-arrow">
                  ↗
                </span>
              )}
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
                "mailto:cep.synapse.2026@gmail.com?subject=Synapse%202026%20Sponsorship";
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