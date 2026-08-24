import {
  Lightbulb,
  Network,
  GraduationCap,
  Rocket,
} from "lucide-react";

const benefits = [
  {
    title: "BUILD",
    description: "Turn your ideas into real solutions.",
    icon: Lightbulb,
  },
  {
    title: "NETWORK",
    description: "Connect with developers and innovators.",
    icon: Network,
  },
  {
    title: "LEARN",
    description: "Get guidance from industry mentors.",
    icon: GraduationCap,
  },
  {
    title: "GROW",
    description: "Showcase your skills and win exciting prizes.",
    icon: Rocket,
  },
];

function WhyParticipate() {
  return (
    <article className="highlight-card why-card">
      <div className="highlight-card-heading">
        <div>
          <p className="card-label">
            THE SYNAPSE EXPERIENCE
          </p>

          <h2>WHY PARTICIPATE?</h2>
        </div>
      </div>

      <div className="benefits-list">
        {benefits.map((benefit) => {
          const Icon = benefit.icon;

          return (
            <div
              className="benefit-item"
              key={benefit.title}
            >
              <div className="benefit-icon">
                <Icon
                  size={20}
                  strokeWidth={1.5}
                />
              </div>

              <div>
                <strong>{benefit.title}</strong>

                <p>{benefit.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card-corner-glow" />
    </article>
  );
}

export default WhyParticipate;