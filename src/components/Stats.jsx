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
    const [
      { count: teamsCountResult, error: teamsError },
      { count: participantsCountResult, error: participantsError },
    ] = await Promise.all([
      supabase
        .from("teams")
        .select("id", { count: "exact", head: true }),

      supabase
        .from("participants")
        .select("id", { count: "exact", head: true }),
    ]);

    if (teamsError) {
      console.error("Failed to fetch team count:", teamsError);
      return;
    }

    if (participantsError) {
      console.error(
        "Failed to fetch participant count:",
        participantsError
      );
      return;
    }

    setTeamsCount(teamsCountResult ?? 0);
    setParticipantsCount(participantsCountResult ?? 0);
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