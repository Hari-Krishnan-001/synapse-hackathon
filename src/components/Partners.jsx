import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function SponsorCard({ sponsor, index, duplicate = false }) {
  return (
    <div className="partner-card" key={duplicate ? `copy-${sponsor.id}` : sponsor.id}>
      <span className="partner-number">{String(index + 1).padStart(2, "0")}</span>
      <div className="partner-logo-wrapper">
        <img
          src={sponsor.logo_url}
          alt={duplicate ? "" : `${sponsor.name} logo`}
          className="partner-logo"
          loading="lazy"
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
          onError={(event) => {
            event.currentTarget.style.display = "none";
            event.currentTarget.parentElement.classList.add("partner-logo-fallback");
          }}
        />
        <span className="partner-fallback-name">{sponsor.name}</span>
      </div>
      {sponsor.website_url ? (
        <a
          className="partner-arrow"
          href={sponsor.website_url}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={duplicate ? -1 : undefined}
          aria-label={duplicate ? undefined : `Visit ${sponsor.name} website`}
        >↗</a>
      ) : <span className="partner-arrow" aria-hidden="true">↗</span>}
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

  const marqueeSponsors = sponsors.length ? [...sponsors, ...sponsors] : [];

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

        {sponsors.length > 0 ? (
          <div className="partners-marquee" aria-label="Our sponsors">
            <div className="partners-track">
              {marqueeSponsors.map((sponsor, index) => (
                <SponsorCard sponsor={sponsor} index={index % sponsors.length} duplicate={index >= sponsors.length} key={`${sponsor.id}-${index}`} />
              ))}
              <div className="partner-card partner-more-card"><span className="partner-more-plus">+</span><strong>MORE PARTNERS</strong><span className="partner-arrow" aria-hidden="true">↗</span></div>
              <div className="partner-card partner-more-card" aria-hidden="true"><span className="partner-more-plus">+</span><strong>MORE PARTNERS</strong><span className="partner-arrow">↗</span></div>
            </div>
          </div>
        ) : (
          <div className="partners-grid">
            <div className="partner-card partner-more-card">
              <span className="partner-more-plus">+</span>
              <strong>MORE PARTNERS</strong>
              <span className="partner-arrow">↗</span>
            </div>
          </div>
        )}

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
