import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  X, CalendarDays, MapPin, Clock3, Monitor, Users, IndianRupee,
  Trophy, Layers3, Scale, Mail, Phone, ArrowRight,
  ChevronDown, Info,
} from "lucide-react";
import {
  eventFacts, prizeBreakdown, eventTracks, scheduleHighlights,
  judgingCriteria, eventContact, instructions,
} from "../data/eventInfo";
import "../styles/event-info-modal.css";

const detailIcons = [CalendarDays, MapPin, MapPin, Clock3, Monitor, Users, IndianRupee, Trophy];

function EventDetails({ onRegister }) {
  const facts = [
    ["Date & time", `${eventFacts.date} · ${eventFacts.startTime}`],
    ["Venue", eventFacts.venue],
    ["Address", eventFacts.address],
    ["Duration", eventFacts.duration],
    ["Mode", eventFacts.mode],
    ["Team size", eventFacts.teamSize],
    ["Registration fee", eventFacts.registrationFee],
    ["Total prize pool", eventFacts.prizePool],
  ];

  return (
    <div className="eim-content eim-details-content">
      <div className="eim-fact-grid">
        {facts.map(([label, value], index) => {
          const Icon = detailIcons[Math.min(index, detailIcons.length - 1)];
          return (
            <article className="eim-fact-card" key={label}>
              <span className="eim-icon"><Icon size={17} /></span>
              <div><span className="eim-overline">{label}</span><strong>{value}</strong></div>
            </article>
          );
        })}
      </div>

      <section className="eim-section">
        <div className="eim-section-heading"><Trophy size={17} /><h3>Prize pool breakdown</h3></div>
        <div className="eim-prize-grid">
          {prizeBreakdown.map((item) => (
            <article className="eim-prize-card" key={item.place}>
              <span>{item.place}</span><strong>{item.amount}</strong><small>{item.note}</small>
            </article>
          ))}
        </div>
      </section>

      <section className="eim-section">
        <div className="eim-section-heading"><Layers3 size={17} /><h3>Tracks & themes</h3></div>
        <div className="eim-list-grid">
          {eventTracks.map((item, index) => (
            <article className="eim-info-card" key={item.title}>
              <span className="eim-index">0{index + 1}</span>
              <div><h4>{item.title}</h4><p>{item.description}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="eim-section">
        <div className="eim-section-heading"><Clock3 size={17} /><h3>Schedule highlights</h3></div>
        <ol className="eim-timeline">
          {scheduleHighlights.map((item) => (
            <li key={item.title}><time>{item.time}</time><div><h4>{item.title}</h4><p>{item.description}</p></div></li>
          ))}
        </ol>
      </section>

      <section className="eim-section">
        <div className="eim-section-heading"><Scale size={17} /><h3>Judging criteria</h3></div>
        <div className="eim-criteria-grid">
          {judgingCriteria.map((item) => (
            <article className="eim-criteria-card" key={item.title}>
              <strong>{item.weight}</strong><div><h4>{item.title}</h4><p>{item.description}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="eim-section eim-contact-card">
        <div className="eim-section-heading"><Info size={17} /><h3>Need to reach us?</h3></div>
        <strong>{eventContact.name}</strong>
        <a href={`mailto:${eventContact.email}`}><Mail size={15} />{eventContact.email}</a>
        <a href={`tel:${eventContact.phone.replace(/[^+\d]/g, "")}`}><Phone size={15} />{eventContact.phone}</a>
      </section>

      <div className="eim-footer-actions">
        <button type="button" className="eim-primary-action" onClick={onRegister}>Register Now <ArrowRight size={17} /></button>
      </div>
    </div>
  );
}

function Instructions() {
  const [expanded, setExpanded] = useState(0);

  return (
    <div className="eim-content eim-instructions-content">
      <p className="eim-intro-copy">A quick guide to help your team prepare for SYNAPSE. Open each section to review the details.</p>
      <div className="eim-accordion">
        {instructions.map((section, index) => {
          const isOpen = expanded === index;
          const panelId = `eim-instruction-panel-${index}`;
          return (
            <section className={`eim-accordion-item ${isOpen ? "is-expanded" : ""}`} key={section.title}>
              <h3>
                <button type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setExpanded(isOpen ? -1 : index)}>
                  <span className="eim-accordion-number">{String(index + 1).padStart(2, "0")}</span>
                  <span>{section.title}</span><ChevronDown size={18} />
                </button>
              </h3>
              <div className={`eim-accordion-panel ${isOpen ? "is-open" : ""}`} id={panelId} aria-hidden={!isOpen}>
                <div className="eim-accordion-inner">
                  <ul>{section.points.map((point) => <li key={point}>{point}</li>)}</ul>
                </div>
              </div>
            </section>
          );
        })}
      </div>
      <div className="eim-footer-actions"><span>Prepare well. Build boldly.</span></div>
    </div>
  );
}

export default function EventInfoModal({ type, onClose, onRegister }) {
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef(null);
  const closeTimerRef = useRef(null);
  const frameRef = useRef(null);
  const lastFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const onRegisterRef = useRef(onRegister);
  const beginCloseRef = useRef(null);

  onCloseRef.current = onClose;
  onRegisterRef.current = onRegister;

  useEffect(() => {
    lastFocusRef.current = document.activeElement;
    const body = document.body;
    const html = document.documentElement;
    const previousBody = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    const previousHtml = { overflow: html.style.overflow, overscrollBehavior: html.style.overscrollBehavior };
    const scrollbarWidth = window.innerWidth - html.clientWidth;

    body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;

    frameRef.current = window.requestAnimationFrame(() => {
      setEntered(true);
      panelRef.current?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        beginCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable.length) {
        event.preventDefault();
        panelRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frameRef.current);
      window.clearTimeout(closeTimerRef.current);
      document.removeEventListener("keydown", handleKeyDown);
      body.style.overflow = previousBody.overflow;
      body.style.paddingRight = previousBody.paddingRight;
      html.style.overflow = previousHtml.overflow;
      html.style.overscrollBehavior = previousHtml.overscrollBehavior;
      if (lastFocusRef.current && document.contains(lastFocusRef.current)) {
        lastFocusRef.current.focus({ preventScroll: true });
      }
    };
  }, []);

  const beginClose = (afterClose) => {
    if (closing) return;
    setClosing(true);
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      onCloseRef.current?.();
      if (afterClose) onRegisterRef.current?.();
    }, 240);
  };

  beginCloseRef.current = beginClose;

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`eim-backdrop ${entered ? "is-entered" : ""} ${closing ? "is-closing" : ""}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) beginClose();
      }}
    >
      <section ref={panelRef} className="eim-panel" role="dialog" aria-modal="true"
        aria-labelledby="eim-title" tabIndex={-1}>
        <header className="eim-header">
          <div><p className="eim-kicker">SYNAPSE HACKATHON 2027</p><h2 id="eim-title">{type === "event" ? "Event Details" : "Instructions"}</h2></div>
          <button type="button" className="eim-close" onClick={() => beginClose()} aria-label="Close dialog"><X size={19} /></button>
        </header>
        <div className="eim-scroll-area">
          {type === "event" ? <EventDetails onRegister={() => beginClose(true)} /> : <Instructions />}
        </div>
        <footer className="eim-bottom-bar">
          <span>CODE · INNOVATE · IMPACT</span>
          <button type="button" onClick={() => beginClose()}>Close</button>
        </footer>
      </section>
    </div>,
    document.body
  );
}
