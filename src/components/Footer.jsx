import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  Mail,
  Instagram,
  MessageCircle,
  Linkedin,
} from "lucide-react";

import "../styles/contact.css";
import { ROUTES } from "../lib/routes";

function Footer() {
  const [contactConfig, setContactConfig] = useState(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("site_contact_config")
      .select("*")
      .eq("id", "synapse")
      .maybeSingle()
      .then(({ data, error }) => {
        if (active && !error) setContactConfig(data);
      });
    return () => { active = false; };
  }, []);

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
              href={contactConfig?.contact_email ? `mailto:${contactConfig.contact_email.trim()}` : undefined}
              aria-disabled={!contactConfig?.contact_email}
              onClick={(event) => {
                if (!contactConfig?.contact_email) event.preventDefault();
              }}
            >
              <Mail size={13} />
              EMAIL
            </a>

            <a
              href={contactConfig?.whatsapp_group_url}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={13} />
              WHATSAPP
            </a>

            <a
              href={contactConfig?.instagram_url}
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
                <h5>{contactConfig?.faculty_coordinator_name || "Faculty Coordinator"}</h5>
                <p>{contactConfig?.faculty_coordinator_role || ""}</p>
              </div>

              <a
                href={contactConfig?.faculty_coordinator_linkedin}
                target="_blank"
                rel="noreferrer"
                className="coordinator-social"
                aria-label="Faculty coordinator LinkedIn"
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
                <span>{contactConfig?.coordinator_1_name || "Coordinator 1"}</span>

                <a
                  href={contactConfig?.coordinator_1_phone ? `https://wa.me/${contactConfig.coordinator_1_phone.replace(/\D/g, "")}` : undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="whatsapp-contact"
                  aria-label="Contact Coordinator 1 on WhatsApp"
                >
                  <MessageCircle size={15} />
                  WHATSAPP
                </a>
              </div>

              <div className="event-coordinator">
                <span>{contactConfig?.coordinator_2_name || "Coordinator 2"}</span>

                <a
                  href={contactConfig?.coordinator_2_phone ? `https://wa.me/${contactConfig.coordinator_2_phone.replace(/\D/g, "")}` : undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="whatsapp-contact"
                  aria-label="Contact Coordinator 2 on WhatsApp"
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