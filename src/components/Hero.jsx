import {
  CalendarDays,
  MapPin,
  Play,
  ArrowRight,
} from "lucide-react";

const REGISTER_URL =
  "https://forms.gle/XcL8NZwyct7FGVZg8";

function Hero() {
  const handleRegister = () => {
    window.open(
      REGISTER_URL,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <section className="hero" id="home">
      <div className="hero-background" />

      <div className="hero-overlay" />

      <div className="hero-glow hero-glow-left" />
      <div className="hero-glow hero-glow-right" />

      <div className="hero-container">
        <div className="hero-content">

          <p className="hero-eyebrow">
            CODE. INNOVATE. IMPACT.
          </p>

          <h1 className="hero-title">
            SYN<span>A</span>PSE
          </h1>

          <div className="hero-event-name">
            <span>HACKATHON</span>
            <strong>2026</strong>
          </div>

          <p className="hero-description">
            Igniting ideas. Connecting minds.
            <br />
            Building solutions for a smarter tomorrow.
          </p>

          <div className="hero-meta">

            <div className="hero-meta-item">
              <CalendarDays size={18} />
              <span>24 – 26 JAN 2026</span>
            </div>

            <div className="hero-meta-divider" />

            <div className="hero-meta-item hero-location">
              <MapPin size={19} />

              <span>
                COLLEGE OF ENGINEERING PERUMON
                <br />
                KOLLAM, KERALA
              </span>
            </div>

          </div>

          <div className="hero-actions">

            <button
              type="button"
              className="hero-register-button"
              onClick={handleRegister}
            >
              Register Now

              <ArrowRight size={19} />
            </button>

            <button
              type="button"
              className="hero-trailer-button"
              onClick={() => {
                console.log(
                  "Trailer button clicked"
                );
              }}
            >
              <span className="trailer-icon">
                <Play
                  size={13}
                  fill="currentColor"
                />
              </span>

              Watch Trailer
            </button>

          </div>

        </div>
      </div>

      <div className="hero-bottom-fade" />
    </section>
  );
}

export default Hero;