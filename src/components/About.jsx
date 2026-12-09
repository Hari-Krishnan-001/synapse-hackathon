import { lazy, Suspense, useState } from "react";
import { CalendarDays, ClipboardList } from "lucide-react";
import "./about-info-actions.css";

const EventInfoModal = lazy(() => import("./EventInfoModal"));

function About({ onRegister }) {
  const [activeInfo, setActiveInfo] = useState(null);

  return (
    <section className="about-section" id="about">
      <div className="about-container">
        <div className="section-heading about-heading">
          <div className="section-heading-line" />
          <div>
            <p className="section-label">THE IDEA BEHIND SYNAPSE</p>
            <h2>ABOUT THE HACKATHON</h2>
          </div>
        </div>

        <div className="about-content">
          <div className="about-main">
            <p className="about-lead">
              Synapse is a platform where ideas,
              technology, and people come together to
              create meaningful solutions.
            </p>
            <p>
              Synapse Hackathon brings together students,
              developers, designers, and innovators to
              collaborate, experiment, and build technology
              that can solve real-world problems.
            </p>
            <p>
              Over an intense hacking experience, teams
              will transform ideas into working prototypes,
              receive guidance from mentors, and present
              their solutions to a panel of judges.
            </p>

            <div className="about-info-actions" aria-label="Hackathon information">
              <button
                type="button"
                className="about-info-button about-info-button-primary"
                aria-haspopup="dialog"
                aria-expanded={activeInfo === "event"}
                onClick={() => setActiveInfo("event")}
              >
                <CalendarDays size={16} />
                <span>Event Details</span>
              </button>
              <button
                type="button"
                className="about-info-button about-info-button-secondary"
                aria-haspopup="dialog"
                aria-expanded={activeInfo === "instructions"}
                onClick={() => setActiveInfo("instructions")}
              >
                <ClipboardList size={16} />
                <span>Instructions</span>
              </button>
            </div>
          </div>

          <div className="about-highlights">
            <div className="about-highlight">
              <span className="about-highlight-number">01</span>
              <div>
                <h3>COLLABORATE</h3>
                <p>Work with talented people and build stronger ideas together.</p>
              </div>
            </div>
            <div className="about-highlight">
              <span className="about-highlight-number">02</span>
              <div>
                <h3>CREATE</h3>
                <p>Turn concepts into functional, impactful solutions.</p>
              </div>
            </div>
            <div className="about-highlight">
              <span className="about-highlight-number">03</span>
              <div>
                <h3>IMPACT</h3>
                <p>Build technology that addresses meaningful real-world challenges.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="about-bottom">
          <div className="about-tag"><span />CODE</div>
          <div className="about-tag"><span />INNOVATE</div>
          <div className="about-tag"><span />IMPACT</div>
        </div>
      </div>

      {activeInfo && (
        <Suspense fallback={null}>
          <EventInfoModal
            type={activeInfo}
            onClose={() => setActiveInfo(null)}
            onRegister={onRegister}
          />
        </Suspense>
      )}
    </section>
  );
}

export default About;
