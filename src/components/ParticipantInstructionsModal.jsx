import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  Backpack,
  ClipboardCheck,
  Code2,
  Info,
  Sparkles,
  X,
} from "lucide-react";
import { ROUTES } from "../lib/routes";
import "../styles/event-details-modal.css";

const REGISTRATION_GUIDELINES = [
  "Each team must consist of 4–5 members.",
  "Students from all colleges are eligible to participate.",
  "The registration fee is ₹400 per participant.",
  "Ensure that all registration details are accurate and complete.",
  "Participants must provide valid contact details during registration.",
];

const BEFORE_HACKATHON = [
  "Participants are requested to arrive at the venue well in advance to complete the on-campus registration and other necessary formalities before the hackathon begins.",
  "Participants should carry their valid college ID cards.",
  "Bring your own laptops, chargers and other necessary development accessories.",
  "Ensure that your devices and required software are ready before the event.",
  "All team members are expected to report to the venue as per the event schedule.",
];

const DURING_HACKATHON = [
  "Teams must work collaboratively and follow the given event guidelines.",
  "Participants must complete and submit their projects within the announced deadline.",
  "All projects must be original. Plagiarism or copying another team's work is not permitted.",
  "Teams should be prepared to explain their ideas, implementation and outcomes during the final presentation.",
  "Participants must follow the instructions given by the organizing committee and event coordinators.",
  "Maintain discipline and respect the venue and other participants.",
];

const MEMORABLE = [
  "Participants who play musical instruments or have any special talents are welcome to bring their instruments or showcase their skills during the event.",
  "Feel free to bring along anything that can contribute to fun, interaction and a memorable experience for everyone.",
  "Let's make this hackathon more than just coding — an opportunity to connect, share talents, make new friends and create lasting memories!",
];

const IMPORTANT_NOTES = [
  { text: "Food and refreshments will be provided throughout the hackathon." },
  { text: "KTU activity points and certificates will be provided to eligible participants, subject to applicable requirements." },
  { label: "Limited On-Site Participation:", text: " On-site participation is limited to the first 40 teams.", callout: true },
  { text: "Once 40 teams have registered, subsequent teams will be requested to submit their project ideas through email. These ideas will be reviewed by the organizing committee, and selected teams will be shortlisted for further participation." },
  { text: "Shortlisted teams will be notified through their registered email addresses." },
  { text: "The organizing committee reserves the right to make changes to the event schedule, rules, guidelines, format or any other arrangements whenever necessary. Any such changes will be communicated through official channels." },
  { text: "Participants are requested to stay updated with official announcements for any changes or additional instructions." },
];

function NumberedGuidelines({ items }) {
  return (
    <ol className="instructions-numbered-list">
      {items.map((item, index) => (
        <li className="instructions-list-row instructions-reveal" key={item} style={{ "--reveal-index": index }}>
          <span className="instructions-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
  );
}

function ImportantNotesList() {
  return (
    <ul className="event-details-bullets instructions-notes-list">
      {IMPORTANT_NOTES.map((item, index) => (
        <li
          className={"instructions-note-row instructions-reveal " + (item.callout ? "instructions-note-callout" : "")}
          key={item.text}
          style={{ "--reveal-index": index }}
        >
          <span className="event-details-bullet" aria-hidden="true" />
          <span>
            {item.label && <strong>{item.label}</strong>}
            {item.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function ParticipantInstructionsModal({ onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const previousFocusRef = useRef(null);
  const closeTimerRef = useRef(null);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const reducedMotionRef = useRef(false);
  const [closing, setClosing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    reducedMotionRef.current = media.matches;
    const handleMotionChange = () => {
      update();
      reducedMotionRef.current = media.matches;
    };
    media.addEventListener?.("change", handleMotionChange);
    return () => media.removeEventListener?.("change", handleMotionChange);
  }, []);

  onCloseRef.current = onClose;

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      if (window.location.hash === "#" + ROUTES.instructions.hash) window.history.back();
      onCloseRef.current();
    }, reducedMotionRef.current ? 0 : 260);
  }, []);

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) document.body.style.paddingRight = scrollbarWidth + "px";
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

    const handleRouteChange = () => {
      if (window.location.hash !== "#" + ROUTES.instructions.hash) requestClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("hashchange", handleRouteChange);
    window.addEventListener("popstate", handleRouteChange);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("hashchange", handleRouteChange);
      window.removeEventListener("popstate", handleRouteChange);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      previousFocusRef.current?.focus?.();
    };
  }, [requestClose]);

  useEffect(() => {
    const root = dialogRef.current;
    if (!root) return undefined;
    const targets = root.querySelectorAll(".instructions-reveal");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { root, threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  const handleScroll = (event) => {
    const element = event.currentTarget;
    const range = element.scrollHeight - element.clientHeight;
    setProgress(range > 0 ? Math.min(100, (element.scrollTop / range) * 100) : 100);
  };

  const handleCardPointerMove = (event) => {
    if (event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--spot-x", (event.clientX - bounds.left) + "px");
    event.currentTarget.style.setProperty("--spot-y", (event.clientY - bounds.top) + "px");
  };

  const handleBackdropMouseDown = (event) => {
    if (event.target === event.currentTarget) requestClose();
  };

  const renderCard = (id, kicker, title, Icon, items, className = "") => (
    <article
      id={id}
      className={"event-details-card instructions-card instructions-reveal " + className}
      onPointerMove={handleCardPointerMove}
    >
      <div className="event-details-card-heading">
        <span className="event-details-card-icon"><Icon size={19} strokeWidth={1.8} /></span>
        <div>
          <p className="event-details-card-kicker">{kicker}</p>
          <h3>{title}</h3>
        </div>
      </div>
      <NumberedGuidelines items={items} />
    </article>
  );

  return createPortal(
    <div
      className={"event-details-backdrop " + (closing ? "is-closing" : "")}
      onMouseDown={handleBackdropMouseDown}
    >
      <section
        ref={dialogRef}
        className={"event-details-modal participant-instructions-modal " + (closing ? "is-closing" : "")}
        role="dialog"
        aria-modal="true"
        aria-labelledby="participant-instructions-title"
        aria-describedby="participant-instructions-intro"
        onScroll={handleScroll}
      >
        <div className="event-details-fx" aria-hidden="true">
          <span className="event-details-orb event-details-orb-one" />
          <span className="event-details-orb event-details-orb-two" />
          <span className="event-details-orb event-details-orb-three" />
          <span className="event-details-grid-texture" />
        </div>

        <div className="instructions-progress" aria-hidden="true">
          <span style={{ width: progress + "%" }} />
        </div>

        <header className="event-details-header instructions-header">
          <div className="event-details-heading-copy">
            <p className="event-details-eyebrow"><span />SYNAPSE '27</p>
            <h2 id="participant-instructions-title">Participant Instructions &amp; Guidelines</h2>
            <p className="event-details-subtitle instructions-intro" id="participant-instructions-intro">
              Please read the following instructions carefully before registering for SYNAPSE '27.
            </p>
          </div>
          <button
            ref={closeRef}
            className="event-details-close"
            type="button"
            onClick={requestClose}
            aria-label="Close participant instructions"
          >
            <X size={19} />
          </button>
        </header>

        <div className="instructions-card-grid">
          <div className="instructions-card-column">
            {renderCard("instructions-register", "STEP 01 / REGISTER", "Registration Guidelines", ClipboardCheck, REGISTRATION_GUIDELINES)}
            {renderCard("instructions-prepare", "STEP 02 / PREPARE", "Before the Hackathon", Backpack, BEFORE_HACKATHON)}
          </div>
          <div className="instructions-card-column">
            {renderCard("instructions-build", "STEP 03 / BUILD", "During the Hackathon", Code2, DURING_HACKATHON)}
            {renderCard("instructions-beyond", "BEYOND THE CODE", "Make SYNAPSE '27 More Memorable!", Sparkles, MEMORABLE, "instructions-fun-card")}
          </div>
          <article
            id="instructions-notes"
            className="event-details-card instructions-card instructions-notes-card instructions-reveal"
            onPointerMove={handleCardPointerMove}
          >
            <div className="event-details-card-heading">
              <span className="event-details-card-icon"><Info size={19} strokeWidth={1.8} /></span>
              <div>
                <p className="event-details-card-kicker">PLEASE NOTE</p>
                <h3>Important Notes</h3>
              </div>
            </div>
            <ImportantNotesList />
          </article>
        </div>

        <div className="instructions-closing-line instructions-reveal">
          We look forward to seeing you innovate, collaborate and create something extraordinary at SYNAPSE '27!
        </div>

        <div className="event-details-tagline instructions-tagline">
          <span />
          <strong>CODE. INNOVATE. IMPACT.</strong>
          <span />
        </div>

        <footer className="event-details-footer">
          <button type="button" className="event-details-done" onClick={requestClose}>
            Got it <ArrowRight size={17} />
          </button>
        </footer>
      </section>
    </div>,
    document.body
  );
}
