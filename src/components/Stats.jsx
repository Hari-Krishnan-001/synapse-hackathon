import { useCallback, useEffect, useRef, useState } from "react";
import { Users, UsersRound, UserRoundCheck, Trophy } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./Stats.css";

const STAT_ITEMS = [
  { key: "participants", icon: Users, fallbackTitle: "Registrations", fallbackLabel: "Open", label: "Participants" },
  { key: "teams", icon: UsersRound, fallbackTitle: "4 Members", fallbackLabel: "/ Team", label: "Teams" },
  { key: "mentors", icon: UserRoundCheck, fallbackTitle: "Expert", fallbackLabel: "Mentors" },
  { key: "prizePool", icon: Trophy, fixedValue: 45000, label: "Prize Pool", prefix: "₹" },
];

function Stats() {
  const sectionRef = useRef(null);
  const hasAnimated = useRef(false);
  const animationFrame = useRef(null);
  const mountedRef = useRef(true);
  const [participantsCount, setParticipantsCount] = useState(null);
  const [teamsCount, setTeamsCount] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [displayCounts, setDisplayCounts] = useState({ participants: 0, teams: 0 });

  const fetchCounts = useCallback(async () => {
    const { data, error } = await supabase.rpc("get_synapse_public_stats");
    if (!mountedRef.current) return;
    if (error) {
      console.error("Failed to fetch public registration stats:", error);
      setParticipantsCount(0);
      setTeamsCount(0);
      return;
    }
    const row = Array.isArray(data) ? data[0] : data;
    setParticipantsCount(Math.max(0, Number(row?.participants_count ?? 0)));
    setTeamsCount(Math.max(0, Number(row?.teams_count ?? 0)));
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchCounts();
    const handleRegistrationComplete = () => fetchCounts();
    window.addEventListener("registration-complete", handleRegistrationComplete);
    return () => {
      mountedRef.current = false;
      window.removeEventListener("registration-complete", handleRegistrationComplete);
    };
  }, [fetchCounts]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible || participantsCount === null || teamsCount === null) return undefined;
    if (hasAnimated.current) {
      setDisplayCounts({ participants: participantsCount, teams: teamsCount });
      return undefined;
    }

    hasAnimated.current = true;
    const start = performance.now();
    const duration = 1250;
    const targets = { participants: participantsCount, teams: teamsCount };
    const animate = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplayCounts({
        participants: Math.round(targets.participants * eased),
        teams: Math.round(targets.teams * eased),
      });
      if (progress < 1) animationFrame.current = requestAnimationFrame(animate);
    };
    animationFrame.current = requestAnimationFrame(animate);
    return () => {
      if (animationFrame.current !== null) cancelAnimationFrame(animationFrame.current);
    };
  }, [isVisible, participantsCount, teamsCount]);

  return (
    <section className="stats-section" id="stats" ref={sectionRef} aria-label="Synapse event highlights">
      <div className={"stats-container " + (isVisible ? "stats-is-visible" : "")}>
        {STAT_ITEMS.map((stat, index) => {
          const Icon = stat.icon;
          let title = "";
          let label = stat.label;

          if (stat.key === "participants") {
            if (participantsCount > 0) {
              title = displayCounts.participants.toLocaleString("en-IN");
            } else {
              title = stat.fallbackTitle;
              label = stat.fallbackLabel;
            }
          } else if (stat.key === "teams") {
            if (teamsCount > 0) {
              title = displayCounts.teams.toLocaleString("en-IN");
            } else {
              title = stat.fallbackTitle;
              label = stat.fallbackLabel;
            }
          } else if (stat.key === "prizePool") {
            title = stat.prefix + stat.fixedValue.toLocaleString("en-IN");
          } else {
            title = stat.fallbackTitle;
            label = stat.fallbackLabel;
          }

          return (
            <div className="stat-item" key={stat.key} style={{ "--stat-index": index }}>
              <div className="stat-icon"><Icon size={28} strokeWidth={1.65} /></div>
              <div className="stat-content"><h2>{title}</h2><p>{label}</p></div>
              {index !== STAT_ITEMS.length - 1 && <span className="stat-divider" aria-hidden="true" />}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default Stats;
