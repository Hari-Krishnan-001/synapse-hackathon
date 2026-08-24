import {
  Users,
  UsersRound,
  UserRoundCheck,
  Trophy,
} from "lucide-react";

const stats = [
  {
    value: "500+",
    label: "Participants",
    icon: Users,
  },
  {
    value: "100+",
    label: "Teams",
    icon: UsersRound,
  },
  {
    value: "40+",
    label: "Mentors",
    icon: UserRoundCheck,
  },
  {
    value: "₹1,00,000+",
    label: "Prize Pool",
    icon: Trophy,
  },
];

function Stats() {
  return (
    <section className="stats-section" id="stats">
      <div className="stats-container">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <div className="stat-item" key={stat.label}>
              <div className="stat-icon">
                <Icon
                  size={30}
                  strokeWidth={1.6}
                />
              </div>

              <div className="stat-content">
                <h2>{stat.value}</h2>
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