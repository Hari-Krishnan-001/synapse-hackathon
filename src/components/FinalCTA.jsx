import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";

const GOOGLE_FORM_URL =
  "https://forms.gle/XcL8NZwyct7FGVZg8";

function FinalCTA() {
  const handleRegister = () => {
    window.open(
      GOOGLE_FORM_URL,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <section className="final-cta-section" id="register">
      <div className="final-cta-glow final-cta-glow-left" />
      <div className="final-cta-glow final-cta-glow-right" />

      <div className="final-cta-container">
        <div className="final-cta-content">

          <p className="final-cta-label">
            YOUR IDEA. YOUR IMPACT.
          </p>

          <h2>
            READY TO
            <span> BUILD?</span>
          </h2>

          <p className="final-cta-description">
            Bring your ideas, build something meaningful,
            and experience the energy of Synapse Hackathon.
          </p>

          <div className="final-cta-meta">

            <div className="final-cta-meta-item">
              <CalendarDays
                size={17}
                strokeWidth={1.5}
              />

              <span>
                JANUARY 24 — 26, 2026
              </span>
            </div>

            <div className="final-cta-meta-item">
              <MapPin
                size={17}
                strokeWidth={1.5}
              />

              <span>
                COLLEGE OF ENGINEERING PERUMON
              </span>
            </div>

          </div>

          <button
            type="button"
            className="final-register-button"
            onClick={handleRegister}
          >
            REGISTER NOW

            <ArrowUpRight
              size={18}
              strokeWidth={1.8}
            />
          </button>

        </div>

        <div className="final-cta-decoration">
          <div className="cta-orbit cta-orbit-one" />
          <div className="cta-orbit cta-orbit-two" />
          <div className="cta-orbit cta-orbit-three" />

          <div className="cta-core">
            SYNAPSE
          </div>
        </div>
      </div>
    </section>
  );
}

export default FinalCTA;