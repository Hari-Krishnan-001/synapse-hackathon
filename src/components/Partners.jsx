import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function SponsorCard({ sponsor }) {
  const logo = (
    <div className="partner-logo-wrapper">
      <img
        src={sponsor.logo_url}
        alt={`${sponsor.name} logo`}
        className="partner-logo"
        loading="lazy"
        onError={(event) => {
          event.currentTarget.style.display = "none";
          event.currentTarget.parentElement.classList.add("partner-logo-fallback");
        }}
      />
      <span className="partner-fallback-name">{sponsor.name}</span>
    </div>
  );

  return sponsor.website_url ? (
    <a
      className="partner-card partner-card-link"
      href={sponsor.website_url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${sponsor.name} website`}
      key={sponsor.id}
    >
      {logo}
    </a>
  ) : (
    <div className="partner-card" key={sponsor.id}>
      {logo}
    </div>
  );
}

function Partners() {
  const [sponsors, setSponsors] = useState([]);
  const [contactEmail, setContactEmail] = useState("");

  useEffect(() => {
    let active = true;
    const loadSponsors = async () => {
      const { data, error } = await supabase
        .from("sponsors")
        .select("id, name, logo_url, website_url")
        .order("display_order", { ascending: true });
      if (error) {
        console.error("Error loading sponsors:", error);
        return;
      }
      if (active) setSponsors(data || []);
    };
    loadSponsors();
    supabase
      .from("site_contact_config")
      .select("contact_email")
      .eq("id", "synapse")
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && active) setContactEmail(data?.contact_email || "");
      });
    return () => { active = false; };
  }, []);

  return (
    <section className="partners-section" id="sponsors">
      <div className="partners-container">
        <div className="section-heading partners-heading">
          <div className="section-heading-line" />
          <div>
            <p className="section-label">POWERED BY INNOVATION</p>
            <h2>OUR SPONSORS &amp; PARTNERS</h2>
          </div>
        </div>
        <p className="partners-intro">
          We are proud to collaborate with organizations
          that believe in innovation, technology, and the
          next generation of builders.
        </p>

        <div className="partners-grid" aria-label="Our sponsors and partners">
          {sponsors.length > 0 ? (
            <div className={`partners-track${sponsors.length === 1 ? " partners-track-static" : ""}`}>
              {(sponsors.length > 1 ? [0, 1] : [0]).map((copy) => (
                <div
                  className="partners-group"
                  key={copy}
                  aria-hidden={copy === 1 ? "true" : undefined}
                  inert={copy === 1}
                >
                  {sponsors.map((sponsor) => (
                    <SponsorCard
                      sponsor={sponsor}
                      key={`${copy}-${sponsor.id}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="partners-track partners-track-static">
              <div className="partner-card partner-more-card">
                <span className="partner-more-plus">+</span>
                <strong>MORE PARTNERS</strong>
              </div>
            </div>
          )}
        </div>

        <div className="partners-bottom">
          <div className="partners-line" />
          <p>INTERESTED IN PARTNERING WITH SYNAPSE?</p>
          <button type="button" onClick={() => {
            if (!contactEmail) return;
            window.location.href = `mailto:${contactEmail.trim()}?subject=Synapse%202027%20Sponsorship%20%26%20Partnership`;
          }}>
            BECOME A PARTNER <span>→</span>
          </button>
        </div>
      </div>
    </section>
  );
}

export default Partners;
