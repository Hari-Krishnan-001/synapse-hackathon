import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Hourglass,
  MapPin,
  Layers3,
  GraduationCap,
  Users,
  Tag,
  Trophy,
  Star,
  X,
} from "lucide-react";
import "../styles/event-details-modal.css";

const EVENT_INFO = [
  { label: "Date", value: "January 9–10, 2027", Icon: CalendarDays },
  { label: "Time", value: "10:00 AM (January 9) – 10:00 AM (January 10)", Icon: Clock3 },
  { label: "Duration", value: "24 Hours", Icon: Hourglass },
  { label: "Venue", value: "College of Engineering Perumon, Kollam, Kerala", Icon: MapPin },
  { label: "Mode", value: "Offline (On-site)", Icon: Layers3 },
  { label: "Eligibility", value: "Students from all colleges across India", Icon: GraduationCap },
  { label: "Team Size", value: "4–5 Members", Icon: Users },
  { label: "Registration Fee", value: "₹400 per participant (Includes food and refreshments)", Icon: Tag },
];

const EXPECTATIONS = [
  "24 hours of continuous innovation and development.",
  "Hands-on problem-solving and prototype development.",
  "Mentorship and expert guidance.",
  "Opportunities to connect with students from different institutions.",
  "Final project presentations and evaluation by an expert judging panel.",
  "Exclusive prizes for Best UI/UX and Best Innovation.",
];

const BENEFITS = [
  "KTU activity points for eligible participants, subject to applicable guidelines.",
  "Participation certificates.",
  "Food and refreshments throughout the hackathon.",
  "An opportunity to showcase your skills, creativity and innovation.",
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);
  return reduced;
}

function PrizeAmount({ reducedMotion }) {
  const [amount, setAmount] = useState(reducedMotion ? 45000 : 0);

  useEffect(() => {
    if (reducedMotion) {
      setAmount(45000);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const duration = 1250;
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      setAmount(Math.round(45000 * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reducedMotion]);

  return <>₹{amount.toLocaleString("en-IN")}</>;
}

function BulletList({ items, className = "" }) {
  return (
    <ul className={`event-details-bullets ${className}`}>
      {items.map((item, index) => (
        <li key={item} style={{ "--item-index": index }}>
          <span className="event-details-bullet" aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function EventDetailsModal({ onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const previousFocusRef = useRef(null);
  const closeTimerRef = useRef(null);
  const [closing, setClosing] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
    closeRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      previousFocusRef.current?.focus?.();
    };
    // requestClose is stable for this mounted dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(onClose, reducedMotion ? 0 : 260);
  };

  const handleCardPointerMove = (event) => {
    if (event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--spot-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--spot-y", `${event.clientY - bounds.top}px`);
  };

  const handleBackdropMouseDown = (event) => {
    if (event.target === event.currentTarget) requestClose();
  };

  return createPortal(
    <div
      className={`event-details-backdrop ${closing ? "is-closing" : ""}`}
      onMouseDown={handleBackdropMouseDown}
    >
      <section
        ref={dialogRef}
        className={`event-details-modal ${closing ? "is-closing" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-details-title"
        aria-describedby="event-details-subtitle"
      >
        <div className="event-details-fx" aria-hidden="true">
          <span className="event-details-orb event-details-orb-one" />
          <span className="event-details-orb event-details-orb-two" />
          <span className="event-details-orb event-details-orb-three" />
          <span className="event-details-grid-texture" />
        </div>

        <header className="event-details-header event-details-enter">
          <div className="event-details-heading-copy">
            <p className="event-details-eyebrow"><span />SYNAPSE '27</p>
            <h2 id="event-details-title">Event Details</h2>
            <p className="event-details-subtitle" id="event-details-subtitle">
              SYNAPSE '27 – 24-HOUR INTERCOLLEGIATE HACKATHON
            </p>
          </div>
          <button
            ref={closeRef}
            className="event-details-close"
            type="button"
            onClick={requestClose}
            aria-label="Close event details"
          >
            <X size={19} />
          </button>
        </header>

        <div className="event-details-intro event-details-enter">
          <div className="event-details-intro-copy">
            <p>SYNAPSE '27 is a 24-hour intercollegiate hackathon organized by the Computer Society of India (CSI) Student Chapter, College of Engineering Perumon.</p>
            <p>It brings together passionate students, creative thinkers and aspiring developers from different colleges across India to collaborate, innovate and develop solutions to real-world challenges.</p>
            <p>Participants will get an opportunity to turn their ideas into working prototypes, explore emerging technologies, receive guidance from mentors and present their solutions before an expert judging panel.</p>
          </div>
          <div className="event-details-logo-wrap" aria-label="SYNAPSE '27, 24-Hour Hackathon">
            <span className="event-details-logo-bracket event-details-logo-bracket-top" />
            <div className="event-details-logo-lockup">
              <img src="/images/logo.webp" alt="" className="event-details-logo-asset" />
              <div className="event-details-logo-wordmark">SYNAPSE <em>'27</em></div>
              <div className="event-details-logo-caption">24-HOUR HACKATHON</div>
            </div>
            <span className="event-details-logo-bracket event-details-logo-bracket-bottom" />
          </div>
        </div>

        <div className="event-details-content-grid">
          <article className="event-details-card event-details-info-card event-details-enter" onPointerMove={handleCardPointerMove}>
            <div className="event-details-card-heading">
              <span className="event-details-card-icon"><CalendarDays size={19} /></span>
              <div><p className="event-details-card-kicker">THE ESSENTIALS</p><h3>Event Information</h3></div>
            </div>
            <div className="event-details-info-list">
              {EVENT_INFO.map(({ label, value, Icon }, index) => (
                <div className="event-details-info-row" key={label} style={{ "--item-index": index }}>
                  <span className="event-details-info-icon"><Icon size={16} strokeWidth={1.7} /></span>
                  <span className="event-details-info-label">{label}</span>
                  <span className="event-details-info-colon">:</span>
                  <span className="event-details-info-value">{value}</span>
                </div>
              ))}
            </div>
            <div className="event-details-prize-pill">
              <span className="event-details-prize-icon"><Trophy size={20} /></span>
              <span className="event-details-prize-label">TOTAL PRIZE POOL</span>
              <strong><PrizeAmount reducedMotion={reducedMotion} /></strong>
              <span className="event-details-prize-shine" aria-hidden="true" />
            </div>
          </article>

          <div className="event-details-side-stack">
            <article className="event-details-card event-details-list-card event-details-enter" onPointerMove={handleCardPointerMove}>
              <div className="event-details-card-heading">
                <span className="event-details-card-icon"><Trophy size={19} /></span>
                <div><p className="event-details-card-kicker">THE EXPERIENCE</p><h3>What to Expect?</h3></div>
              </div>
              <BulletList items={EXPECTATIONS} />
            </article>
            <article className="event-details-card event-details-list-card event-details-enter">
              <div className="event-details-card-heading">
                <span className="event-details-card-icon"><Star size={19} /></span>
                <div><p className="event-details-card-kicker">MORE FOR YOU</p><h3>Additional Benefits</h3></div>
              </div>
              <BulletList items={BENEFITS} />
            </article>
          </div>
        </div>

        <div className="event-details-tagline event-details-enter">
          <span />
          <strong>CODE. INNOVATE. IMPACT.</strong>
          <span />
        </div>

        <footer className="event-details-footer event-details-enter">
          <button type="button" className="event-details-done" onClick={requestClose}>
            Got it <ArrowRight size={17} />
          </button>
        </footer>
      </section>
    </div>,
    document.body
  );
}
