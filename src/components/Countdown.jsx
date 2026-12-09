import { useEffect, useState } from "react";
import { Timer, Sparkles } from "lucide-react";

const EVENT_START = new Date("2027-01-09T00:00:00+05:30").getTime();

const units = [
  { key: "days", label: "DAYS" },
  { key: "hours", label: "HOURS" },
  { key: "minutes", label: "MINUTES" },
  { key: "seconds", label: "SECONDS" },
];

function getTimeLeft() {
  const difference = Math.max(0, EVENT_START - Date.now());

  return {
    days: Math.floor(difference / 86400000),
    hours: Math.floor((difference % 86400000) / 3600000),
    minutes: Math.floor((difference % 3600000) / 60000),
    seconds: Math.floor((difference % 60000) / 1000),
    hasStarted: difference === 0,
  };
}

function Countdown() {
  const [timeLeft, setTimeLeft] = useState(getTimeLeft);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setTimeLeft(getTimeLeft());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <section className="countdown-section" aria-label="Countdown to Synapse Hackathon 2027">
      <div className="countdown-shell">
        <div className="countdown-topline">
          <span className="countdown-kicker">
            <Sparkles size={14} />
            THE NEXT BIG THING IS ALMOST HERE
          </span>
          <span className="countdown-date">09 JANUARY 2027</span>
        </div>

        <div className="countdown-main">
          <div className="countdown-heading">
            <span className="countdown-icon"><Timer size={22} /></span>
            <div>
              <p>THE COUNTDOWN IS ON</p>
              <h2>{timeLeft.hasStarted ? "SYNAPSE IS HERE." : "GET READY TO BUILD."}</h2>
            </div>
          </div>

          {timeLeft.hasStarted ? (
            <div className="countdown-live" role="status">
              <span className="countdown-live-dot" />
              THE EVENT DAY HAS ARRIVED
            </div>
          ) : (
            <div className="countdown-clock" aria-label={units.map(({ key, label }) => `${timeLeft[key]} ${label.toLowerCase()}`).join(", ")}>
              {units.map(({ key, label }) => (
                <div className="countdown-unit" key={key}>
                  <span className="countdown-value" key={timeLeft[key]}>
                    {String(timeLeft[key]).padStart(2, "0")}
                  </span>
                  <span className="countdown-unit-label">{label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="countdown-footer">
          <span>CODE. INNOVATE. IMPACT.</span>
          <span className="countdown-footer-line" />
          <span>COLLEGE OF ENGINEERING PERUMON · KOLLAM</span>
        </div>
      </div>
    </section>
  );
}

export default Countdown;
