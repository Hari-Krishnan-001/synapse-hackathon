import { useEffect, useRef, useState } from "react";

export const SYNAPSE_EVENT_START = new Date("2027-01-09T00:00:00+05:30").getTime();

function calculateTimeLeft(target) {
  const totalMs = Math.max(0, target - Date.now());
  const totalSeconds = Math.floor(totalMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, totalMs, done: totalMs === 0, totalMinutes: Math.floor(totalSeconds / 60) };
}

function describeTime(time) {
  const parts = [[time.days, "day"], [time.hours, "hour"], [time.minutes, "minute"]]
    .filter(([value]) => value > 0)
    .map(([value, unit]) => value + " " + unit + (value === 1 ? "" : "s"));
  return parts.length ? parts.join(", ") + " left" : "Less than a minute left";
}

export function useCountdown(target = SYNAPSE_EVENT_START) {
  const [timeLeft, setTimeLeft] = useState(() => calculateTimeLeft(target));
  const [spokenTime, setSpokenTime] = useState(() => describeTime(calculateTimeLeft(target)));
  const lastSpokenMinute = useRef(null);

  useEffect(() => {
    let intervalId = null;
    const update = () => {
      const next = calculateTimeLeft(target);
      setTimeLeft(next);
      if (next.done && intervalId !== null) {
        if (intervalId !== null) window.clearInterval(intervalId);
        intervalId = null;
      }
      if (lastSpokenMinute.current !== next.totalMinutes) {
        lastSpokenMinute.current = next.totalMinutes;
        setSpokenTime(describeTime(next));
      }
    };
    update();
    if (!calculateTimeLeft(target).done) intervalId = window.setInterval(update, 1000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") update();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [target]);

  return { ...timeLeft, spokenTime };
}
