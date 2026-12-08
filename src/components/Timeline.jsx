import {
  CalendarDays,
  Users,
  Code2,
  Presentation,
} from "lucide-react";

const timeline = [
  { date: "JAN 09 · 08:30 AM", title: "REGISTRATION OPENS", description: "Participant check-in and team coordination", icon: Users },
  { date: "JAN 09 · 10:00 AM", title: "INAUGURATION", description: "Welcome address, briefing, and challenge introduction", icon: CalendarDays },
  { date: "JAN 09 · 11:00 AM", title: "HACKATHON BEGINS", description: "24 hours of building, mentoring, and collaboration", icon: Code2 },
  { date: "JAN 10 · 10:00 AM", title: "PROJECT PRESENTATIONS", description: "Live demos and evaluation by the judging panel", icon: Presentation },
];

function Timeline() {
  return (
    <article className="highlight-card timeline-card">
      <div className="highlight-card-heading">
        <div><p className="card-label">JAN 09–10, 2027 · IST</p><h2>TIMELINE</h2></div>
        <div className="timeline-header-icon"><CalendarDays size={27} strokeWidth={1.4} /></div>
      </div>
      <div className="timeline-list">
        {timeline.map((event, index) => {
          const Icon = event.icon;
          return (
            <div className="timeline-item" key={event.title}>
              <div className="timeline-marker"><span>{index + 1}</span></div>
              <div className="timeline-event-icon"><Icon size={16} strokeWidth={1.5} /></div>
              <div className="timeline-content">
                <span className="timeline-date">{event.date}</span>
                <strong>{event.title}</strong>
                <p>{event.description}</p>
              </div>
              {index < timeline.length - 1 && <div className="timeline-line" />}
            </div>
          );
        })}
      </div>
    </article>
  );
}

export default Timeline;
