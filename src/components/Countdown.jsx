import { useEffect, useRef, useState } from "react";
import { CalendarDays, MapPin, Sparkles, Timer } from "lucide-react";
import { useCountdown } from "../hooks/useCountdown";
import "./Countdown.css";

const UNITS = [
  { key: "days", label: "DAYS" },
  { key: "hours", label: "HOURS" },
  { key: "minutes", label: "MINUTES" },
  { key: "seconds", label: "SECONDS" },
];

const PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  left: ((i * 41 + 13) % 96) + "%",
  top: ((i * 29 + 9) % 88) + "%",
  delay: ((i % 6) * -1.1) + "s",
  duration: (8 + (i % 5)) + "s",
}));

function CountdownUnit({ unit, value, progress, index }) {
  const digits = String(value).padStart(2, "0");
  return (
    <div className={`cd-unit cd-unit--${unit.key}`} style={{ "--unit-index": index }}>
      <span className="cd-number-window" aria-hidden="true">
        <span className="cd-number" key={digits}>{digits}</span>
      </span>
      <span className="cd-unit-label">{unit.label}</span>
      <span className="cd-unit-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress))})` }} />
      </span>
    </div>
  );
}

function Countdown() {
  const time = useCountdown();
  const [entered, setEntered] = useState(false);
  const [burst, setBurst] = useState(false);
  const [paused, setPaused] = useState(false);
  const shellRef = useRef(null);
  const burstPlayed = useRef(false);

  const urgent = time.totalMs <= 7 * 86400000 && !time.done;
  const finalDay = time.totalMs < 86400000 && !time.done;

  useEffect(() => {
    const node = shellRef.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setEntered(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setEntered(true);
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setPaused(document.visibilityState !== "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (time.done && !burstPlayed.current) {
      burstPlayed.current = true;
      setBurst(true);
    }
  }, [time.done]);

  const progressFor = (key) => {
    if (key === "days") return time.days > 0 ? (time.days % 30 || 30) / 30 : 0;
    if (key === "hours") return time.hours / 24;
    if (key === "minutes") return time.minutes / 60;
    return time.seconds / 60;
  };

  const classes = [
    "cd-card", entered && "is-entered", urgent && "is-urgent",
    finalDay && "is-final-day", time.done && "is-live", burst && "has-burst",
    paused && "is-paused",
  ].filter(Boolean).join(" ");

  return (
    <section className="countdown-section" aria-label="Synapse Hackathon 2027 countdown">
      <div ref={shellRef} className={classes}>
        <div className="cd-particles" aria-hidden="true">
          {PARTICLES.map((p, i) => <i className="cd-particle" key={i} style={{
            left: p.left, top: p.top, "--particle-delay": p.delay, "--particle-duration": p.duration,
          }} />)}
        </div>

        {burst && <div className="cd-burst" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => <i key={i} style={{
            "--burst-angle": (i * 22.5) + "deg", "--burst-delay": ((i % 4) * 35) + "ms",
          }} />)}
        </div>}

        <div className="cd-topline">
          <span className="cd-kicker"><Sparkles size={13} /> THE NEXT BIG THING IS ALMOST HERE</span>
          <span className="cd-date"><CalendarDays size={13} /> 09 JANUARY 2027 <b>·</b> 12:00 AM IST</span>
        </div>

        <div className="cd-main">
          <div className="cd-copy">
            <span className="cd-icon"><Timer size={18} /></span>
            <div className="cd-copy-text">
              <p className="cd-eyebrow">THE COUNTDOWN IS ON</p>
              <h2>{time.done ? "SYNAPSE IS LIVE" : finalDay ? "FINAL 24 HOURS" : "GET READY TO BUILD."}</h2>
            </div>
          </div>

          <div className="cd-clock" role="timer" aria-label="Countdown to Synapse Hackathon 2027">
            <span className="cd-sr-only" aria-live="polite" aria-atomic="true">{time.spokenTime}</span>
            {UNITS.map((unit, i) => <div className="cd-unit-wrap" key={unit.key}>
              <CountdownUnit unit={unit} value={time.done ? 0 : time[unit.key]}
                progress={time.done ? 0 : progressFor(unit.key)} index={i} />
              {i < UNITS.length - 1 && <span className="cd-separator" aria-hidden="true">:</span>}
            </div>)}
          </div>
        </div>

        <div className="cd-footer">
          <span>CODE. INNOVATE. IMPACT.</span>
          <span className="cd-footer-rule" />
          <span><MapPin size={11} /> COLLEGE OF ENGINEERING PERUMON · KOLLAM</span>
        </div>
        <span className="cd-sheen" aria-hidden="true" />
      </div>
    </section>
  );
}

export default Countdown;
