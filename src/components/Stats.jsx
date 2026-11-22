import { useEffect, useState } from "react";
import {
  Users,
  UsersRound,
  UserRoundCheck,
  Trophy,
} from "lucide-react";
import { supabase } from "../lib/supabase";

const stats = [
  {
    key: "participants",
    label: "Participants",
    icon: Users,
  },
  {
    key: "teams",
    label: "Teams",
    icon: UsersRound,
  },
  {
    key: "mentors",
    value: "Mentors",
    label: "support",
    icon: UserRoundCheck,
  },
  {
    key: "prizePool",
    value: "₹1,00,000+",
    label: "Prize Pool",
    icon: Trophy,
  },
];

function Stats() {
  const [participantsCount, setParticipantsCount] = useState(null);
  const [teamsCount, setTeamsCount] = useState(null);

  const fetchCounts = async () => {
    const { data, error } = await supabase.rpc("get_synapse_public_stats");

    if (error) {
      console.error("Failed to fetch public registration stats:", error);
      return;
    }

    const statsRow = Array.isArray(data) ? data[0] : data;
    setTeamsCount(Number(statsRow?.teams_count ?? 0));
    setParticipantsCount(Number(statsRow?.participants_count ?? 0));
  };

  useEffect(() => {
    fetchCounts();

    // Update the numbers immediately after a registration
    const handleRegistrationComplete = () => {
      fetchCounts();
    };

    window.addEventListener(
      "registration-complete",
      handleRegistrationComplete
    );

    return () => {
      window.removeEventListener(
        "registration-complete",
        handleRegistrationComplete
      );
    };
  }, []);

  return (
    <section className="stats-section" id="stats">
      <div className="stats-container">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          let value = stat.value;

          if (stat.key === "participants") {
            value =
              participantsCount === null
                ? "..."
                : participantsCount;
          }

          if (stat.key === "teams") {
            value =
              teamsCount === null
                ? "..."
                : teamsCount;
          }

          return (
            <div className="stat-item" key={stat.label}>
              <div className="stat-icon">
                <Icon
                  size={30}
                  strokeWidth={1.6}
                />
              </div>

              <div className="stat-content">
                <h2>{value}</h2>
                <p>{stat.label}</p>
              </div>

              {index !== stats.length - 1 && (
                <div className="stat-divider" />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default Stats;