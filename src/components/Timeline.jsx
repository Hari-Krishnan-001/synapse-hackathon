import {
  CalendarDays,
  Users,
  Code2,
  Presentation,
} from "lucide-react";

const timeline = [
  {
    date: "DATE TBA",
    title: "REGISTRATION",
    description: "Check-in & team formation",
    icon: Users,
  },
  {
    date: "DATE TBA",
    title: "HACKING BEGINS",
    description: "Build your solution",
    icon: Code2,
  },
  {
    date: "DATE TBA",
    title: "HACK DAY",
    description: "Mentoring & development",
    icon: CalendarDays,
  },
  {
    date: "DATE TBA",
    title: "DEMO DAY",
    description: "Present. Pitch. Win.",
    icon: Presentation,
  },
];

function Timeline() {
  return (
    <article className="highlight-card timeline-card">
      <div className="highlight-card-heading">
        <div>
          <p className="card-label">EVENT SCHEDULE</p>

          <h2>TIMELINE</h2>
        </div>

        <div className="timeline-header-icon">
          <CalendarDays
            size={27}
            strokeWidth={1.4}
          />
        </div>
      </div>

      <div className="timeline-list">
        {timeline.map((event, index) => {
          const Icon = event.icon;

          return (
            <div
              className="timeline-item"
              key={event.title}
            >
              <div className="timeline-marker">
                <span>{index + 1}</span>
              </div>

              <div className="timeline-event-icon">
                <Icon
                  size={16}
                  strokeWidth={1.5}
                />
              </div>

              <div className="timeline-content">
                <span className="timeline-date">
                  {event.date}
                </span>

                <strong>{event.title}</strong>

                <p>{event.description}</p>
              </div>

              {index < timeline.length - 1 && (
                <div className="timeline-line" />
              )}
            </div>
          );
        })}
      </div>
    </article>
  );
}

export default Timeline;