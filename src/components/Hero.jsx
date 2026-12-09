import {
  CalendarDays,
  MapPin,
  Play,
  ArrowRight,
} from "lucide-react";

function Hero({ onRegister }) {
  return (
    <section className="hero" id="home">
      <video
        className="hero-background"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster="/images/hero-bg.webp"
        aria-hidden="true"
        tabIndex={-1}
      >
        <source
          src="/images/Neon_cube_rotating_on_platform_05dbc0a7.webm"
          type="video/webm"
        />
      </video>

      <div className="hero-overlay" />

      <div className="hero-glow hero-glow-left" />
      <div className="hero-glow hero-glow-right" />

      <div className="hero-container">
        <div className="hero-content">

          <p className="hero-eyebrow" aria-label="CODE. INNOVATE. IMPACT.">
            <span className="hero-interactive-word">
              <span className="hero-interactive-letter">C</span><span className="hero-interactive-letter">O</span><span className="hero-interactive-letter">D</span><span className="hero-interactive-letter">E</span><span className="hero-interactive-letter">.</span>
            </span>{" "}
            <span className="hero-interactive-word">
              <span className="hero-interactive-letter">I</span><span className="hero-interactive-letter">N</span><span className="hero-interactive-letter">N</span><span className="hero-interactive-letter">O</span><span className="hero-interactive-letter">V</span><span className="hero-interactive-letter">A</span><span className="hero-interactive-letter">T</span><span className="hero-interactive-letter">E</span><span className="hero-interactive-letter">.</span>
            </span>{" "}
            <span className="hero-interactive-word">
              <span className="hero-interactive-letter">I</span><span className="hero-interactive-letter">M</span><span className="hero-interactive-letter">P</span><span className="hero-interactive-letter">A</span><span className="hero-interactive-letter">C</span><span className="hero-interactive-letter">T</span><span className="hero-interactive-letter">.</span>
            </span>
          </p>

          <h1 className="hero-title" aria-label="SYNAPSE">
            <span className="hero-title-letter" style={{ "--letter-index": 0 }}>S</span>
            <span className="hero-title-letter" style={{ "--letter-index": 1 }}>Y</span>
            <span className="hero-title-letter" style={{ "--letter-index": 2 }}>N</span>
            <span className="hero-title-letter hero-title-accent" style={{ "--letter-index": 3 }}>A</span>
            <span className="hero-title-letter" style={{ "--letter-index": 4 }}>P</span>
            <span className="hero-title-letter" style={{ "--letter-index": 5 }}>S</span>
            <span className="hero-title-letter" style={{ "--letter-index": 6 }}>E</span>
          </h1>

          <div className="hero-event-name" aria-label="HACKATHON 2027">
            <span className="hero-event-word">
              <span className="hero-interactive-letter">H</span><span className="hero-interactive-letter">A</span><span className="hero-interactive-letter">C</span><span className="hero-interactive-letter">K</span><span className="hero-interactive-letter">A</span><span className="hero-interactive-letter">T</span><span className="hero-interactive-letter">H</span><span className="hero-interactive-letter">O</span><span className="hero-interactive-letter">N</span>
            </span>
            <strong className="hero-event-year">
              <span className="hero-interactive-letter">2</span><span className="hero-interactive-letter">0</span><span className="hero-interactive-letter">2</span><span className="hero-interactive-letter">7</span>
            </strong>
          </div>

          <p className="hero-description">
            Igniting ideas. Connecting minds.
            <br />
            Building solutions for a smarter tomorrow.
          </p>

          <div className="hero-meta">

            <div className="hero-meta-item">
              <CalendarDays size={18} />
              <span>January 9–10, 2027 · 24 Hours</span>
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
              onClick={onRegister}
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

            <a
              className="hero-location-button"
              href="https://www.google.com/maps/search/?api=1&query=College+of+Engineering+Perumon%2C+Kollam%2C+Kerala"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open College of Engineering Perumon in Google Maps"
            >
              <MapPin size={17} />
              College Location
            </a>

          </div>

        </div>
      </div>

      <div className="hero-bottom-fade" />
    </section>
  );
}

export default Hero;