import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, MapPin, Sparkles, Timer } from "lucide-react";
import { useCountdown } from "../hooks/useCountdown";
import "./Countdown.css";

const UNITS = [
  { key: "days", label: "DAYS" },
  { key: "hours", label: "HOURS" },
  { key: "minutes", label: "MINUTES" },
  { key: "seconds", label: "SECONDS" },
];

const PARTICLES = Array.from({ length: 20 }, (_, index) => ({
  left: ((index * 37 + 11) % 97) + "%",
  top: ((index * 53 + 7) % 91) + "%",
  delay: ((index % 9) * -0.8) + "s",
  duration: (7 + (index % 6)) + "s",
  size: (2 + (index % 3)) + "px",
}));

function CountdownUnit({ unit, value, progress, index }) {
  const displayValue = String(value).padStart(2, "0");
  const circumference = 2 * Math.PI * 35;
  const offset = circumference * (1 - Math.min(1, Math.max(0, progress)));

  return (
    <div className="cd-unit" style={{ "--unit-index": index }}>
      <svg className="cd-ring" viewBox="0 0 84 84" aria-hidden="true">
        <defs><linearGradient id={"cd-ring-gradient-" + unit.key} x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="var(--pink)" /><stop offset="100%" stopColor="var(--orange)" /></linearGradient></defs>
        <circle className="cd-ring-track" cx="42" cy="42" r="35" />
        <circle className="cd-ring-progress" cx="42" cy="42" r="35" stroke={"url(#cd-ring-gradient-" + unit.key + ")"} strokeDasharray={circumference} strokeDashoffset={offset} />
      </svg>
      <span className="cd-number-window" aria-hidden="true">
        <span className="cd-number" key={displayValue}>{displayValue}</span>
      </span>
      <span className="cd-unit-label">{unit.label}</span>
    </div>
  );
}

function Countdown() {
  const time = useCountdown();
  const [entered, setEntered] = useState(false);
  const [burst, setBurst] = useState(false);
  const shellRef = useRef(null);
  const burstPlayed = useRef(false);

  const urgent = time.totalMs <= 7 * 86400000 && !time.done;
  const finalDay = time.totalMs <= 86400000 && !time.done;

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
    }, { threshold: 0.16 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (time.done && !burstPlayed.current) {
      burstPlayed.current = true;
      setBurst(true);
    }
  }, [time.done]);

  const values = useMemo(() => ({
    days: time.done ? 0 : time.days,
    hours: time.done ? 0 : time.hours,
    minutes: time.done ? 0 : time.minutes,
    seconds: time.done ? 0 : time.seconds,
  }), [time.days, time.hours, time.minutes, time.seconds, time.done]);

  const progressFor = (key) => {
    if (key === "days") return Math.min(1, time.totalMs / (30 * 86400000));
    if (key === "hours") return time.hours / 24;
    if (key === "minutes") return time.minutes / 60;
    return time.seconds / 60;
  };

  return (
    <section className="countdown-section" aria-label="Synapse Hackathon 2027 countdown">
      <div ref={shellRef} className={[
        "cd-card", entered ? "is-entered" : "", urgent ? "is-urgent" : "",
        finalDay ? "is-final-day" : "", time.done ? "is-live" : "",
        burst ? "has-burst" : "",
      ].filter(Boolean).join(" ")}>
        <div className="cd-particles" aria-hidden="true">
          {PARTICLES.map((particle, index) => (
            <i className="cd-particle" key={index} style={{
              left: particle.left, top: particle.top, "--particle-delay": particle.delay,
              "--particle-duration": particle.duration, "--particle-size": particle.size,
            }} />
          ))}
        </div>

        {burst && <div className="cd-burst" aria-hidden="true">
          {Array.from({ length: 18 }, (_, index) => (
            <i key={index} style={{ "--burst-angle": (index * 20) + "deg", "--burst-delay": ((index % 4) * 35) + "ms" }} />
          ))}
        </div>}

        <div className="cd-topline">
          <span className="cd-kicker"><Sparkles size={14} /> THE NEXT BIG THING IS ALMOST HERE</span>
          <span className="cd-date"><CalendarDays size={14} /> 09 JANUARY 2027 <b>·</b> 12:00 AM IST</span>
        </div>

        <div className="cd-main">
          <div className="cd-copy">
            <span className="cd-icon"><Timer size={22} /></span>
            <div>
              <p className="cd-eyebrow">{time.done ? "THE FUTURE STARTS NOW" : "THE COUNTDOWN IS ON"}</p>
              <h2>{time.done ? "SYNAPSE IS LIVE" : finalDay ? "FINAL 24 HOURS" : "GET READY TO BUILD"}</h2>
              <p className="cd-description">{time.done
                ? "The ideas are here. The build begins."
                : "One moment. Countless possibilities. Your next big idea starts here."}</p>
            </div>
          </div>

          <div className="cd-clock" role="timer" aria-label="Countdown to Synapse Hackathon 2027">
            <span className="cd-sr-only" aria-live="polite" aria-atomic="true">{time.spokenTime}</span>
            {UNITS.map((unit, index) => (
              <CountdownUnit key={unit.key} unit={unit} value={values[unit.key]}
                progress={time.done ? 0 : progressFor(unit.key)} index={index} />
            ))}
          </div>
        </div>

        <div className="cd-footer">
          <span>CODE. INNOVATE. IMPACT.</span>
          <span className="cd-footer-rule" />
          <span><MapPin size={12} /> COLLEGE OF ENGINEERING PERUMON · KOLLAM</span>
        </div>
        <span className="cd-sheen" aria-hidden="true" />
      </div>
    </section>
  );
}

export default Countdown;
