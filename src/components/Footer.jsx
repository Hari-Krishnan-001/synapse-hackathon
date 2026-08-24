function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">

        {/* BRAND */}
        <div className="footer-main">

          <div className="footer-brand">
            <div className="footer-logo">
              <img
                src="/images/logo.png"
                alt="Synapse Hackathon"
              />
            </div>

            <h3>SYNAPSE</h3>

            <p>Build. Innovate. Impact.</p>

            <p className="footer-description">
              A hackathon built for students, developers,
              creators, and innovators who want to turn
              ideas into reality.
            </p>
          </div>

          {/* QUICK LINKS */}
          <div className="footer-column">
            <h4>QUICK LINKS</h4>

            <a href="#home">
              HOME
              <span>↗</span>
            </a>

            <a href="#tracks">
              TRACKS
              <span>↗</span>
            </a>

            <a href="#mentors">
              MENTORS
              <span>↗</span>
            </a>

            <a href="#register">
              REGISTER
              <span>↗</span>
            </a>
          </div>

          {/* CONNECT */}
          <div className="footer-column">
            <h4>CONNECT</h4>

            <a href="mailto:synapse@example.com">
              <span>✉</span>
              EMAIL
            </a>

            <a
              href="#"
              target="_blank"
              rel="noreferrer"
            >
              <span>◎</span>
              INSTAGRAM
            </a>

            <a
              href="#"
              target="_blank"
              rel="noreferrer"
            >
              <span>◉</span>
              WHATSAPP
            </a>
          </div>

        </div>

        {/* BOTTOM */}
        <div className="footer-bottom">

          <p>
            © 2026 SYNAPSE HACKATHON.
            ALL RIGHTS RESERVED.
          </p>

          <p>
            MADE WITH <span>♥</span> BY THE SYNAPSE TEAM
          </p>

        </div>

      </div>
    </footer>
  );
}

export default Footer;