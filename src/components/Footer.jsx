import {
  Mail,
  Instagram,
  MessageCircle,
  Linkedin,
} from "lucide-react";

import "../styles/contact.css";
import { ROUTES } from "../lib/routes";

function Footer() {
  const whatsappGroup =
    "https://chat.whatsapp.com/F6seXvDO7b21g2Mt2gRQJi?s=cl&p=a&ilr=0";

  const coordinator1WhatsApp =
    "https://wa.me/917736053914";

  const coordinator2WhatsApp =
    "https://wa.me/917356328522";

  return (
    <footer className="footer" id="contact">
      <div className="footer-container">

        {/* MAIN FOOTER */}
        <div className="footer-main">

          {/* BRAND */}
          <div className="footer-brand">
            <div className="footer-logo">
              <img
                src="/images/logo.webp"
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

            <a href={`#${ROUTES.home.hash}`}>
              HOME
              <span>↗</span>
            </a>

            <a href={`#${ROUTES.tracks.hash}`}>
              TRACKS
              <span>↗</span>
            </a>

            <a href={`#${ROUTES.mentors.hash}`}>
              MENTORS
              <span>↗</span>
            </a>

            <a href={`#${ROUTES.register.hash}`}>
              REGISTER
              <span>↗</span>
            </a>
          </div>

          {/* CONTACT US */}
          <div className="footer-column footer-contact-column">
            <h4>CONTACT US</h4>

            <a
              href="mailto:cep.synapse.2027@gmail.com"
              target="_blank"
              rel="noreferrer"
            >
              <Mail size={13} />
              EMAIL
            </a>

            <a
              href={whatsappGroup}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={13} />
              WHATSAPP
            </a>

            <a
              href="https://www.instagram.com/cep.synapse/?igsi=MWR5bHhsemw4a2p1Zg=="
              target="_blank"
              rel="noreferrer"
            >
              <Instagram size={13} />
              INSTAGRAM
            </a>
          </div>

        </div>

        {/* COORDINATORS */}
        <div className="footer-coordinators">

          {/* FACULTY COORDINATOR */}
          <div className="footer-coordinator-block">
            <h4>FACULTY COORDINATOR</h4>

            <div className="faculty-coordinator">
              <div>
                <h5>Anish A Aziz</h5>
                <p>Assistant Professor, CS Department</p>
              </div>

              <a
                href="https://www.linkedin.com/in/anish-a-aziz/"
                target="_blank"
                rel="noreferrer"
                className="coordinator-social"
                aria-label="Anish A Aziz LinkedIn"
              >
                <Linkedin size={16} />
              </a>
            </div>
          </div>

          {/* EVENT COORDINATORS */}
          <div className="footer-coordinator-block">
            <h4>EVENT COORDINATORS</h4>

            <div className="event-coordinators">

              <div className="event-coordinator">
                <span>Harikrishnan U S</span>

                <a
                  href={coordinator1WhatsApp}
                  target="_blank"
                  rel="noreferrer"
                  className="whatsapp-contact"
                  aria-label="Contact Harikrishnan U S on WhatsApp"
                >
                  <MessageCircle size={15} />
                  WHATSAPP
                </a>
              </div>

              <div className="event-coordinator">
                <span>Adwayth Arun</span>

                <a
                  href={coordinator2WhatsApp}
                  target="_blank"
                  rel="noreferrer"
                  className="whatsapp-contact"
                  aria-label="Contact Adwayth Arun on WhatsApp"
                >
                  <MessageCircle size={15} />
                  WHATSAPP
                </a>
              </div>

            </div>
          </div>

        </div>

        {/* BOTTOM */}
        <div className="footer-bottom">

          <p>
            © 2027 SYNAPSE HACKATHON.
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