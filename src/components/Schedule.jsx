const scheduleItems = [
  {
    day: "DAY 01",
    date: "24 JAN",
    title: "OPENING & KICKOFF",
    description:
      "Registration, inauguration, team briefing, problem statement reveal, and hacking begins.",
    time: "09:00 AM — 11:00 AM",
  },
  {
    day: "DAY 01",
    date: "24 JAN",
    title: "HACKING BEGINS",
    description:
      "Teams start building their solutions with access to mentors and technical support.",
    time: "11:00 AM — 08:00 PM",
  },
  {
    day: "DAY 02",
    date: "25 JAN",
    title: "BUILD & MENTORING",
    description:
      "Continue development, refine your prototype, and get expert feedback from mentors.",
    time: "09:00 AM — 08:00 PM",
  },
  {
    day: "DAY 03",
    date: "26 JAN",
    title: "SUBMISSION & JUDGING",
    description:
      "Final submissions, project demonstrations, evaluation, and judging.",
    time: "09:00 AM — 02:00 PM",
  },
  {
    day: "DAY 03",
    date: "26 JAN",
    title: "FINALS & WINNERS",
    description:
      "Final presentations, results announcement, prize distribution, and closing ceremony.",
    time: "03:00 PM — 06:00 PM",
  },
];

function Schedule() {
  return (
    <section className="schedule-section" id="schedule">
      <div className="schedule-container">

        <div className="section-heading schedule-heading">
          <div className="section-heading-line" />

          <div>
            <p className="section-label">
              MARK YOUR CALENDAR
            </p>

            <h2>EVENT SCHEDULE</h2>
          </div>
        </div>

        <p className="schedule-intro">
          Three days of building, learning, collaborating,
          and turning ideas into impactful solutions.
        </p>

        <div className="schedule-list">
          {scheduleItems.map((item, index) => (
            <article
              className="schedule-item"
              key={`${item.day}-${index}`}
            >
              <div className="schedule-date">
                <span>{item.day}</span>
                <strong>{item.date}</strong>
              </div>

              <div className="schedule-marker">
                <span>{String(index + 1).padStart(2, "0")}</span>
              </div>

              <div className="schedule-content">
                <p className="schedule-time">
                  {item.time}
                </p>

                <h3>{item.title}</h3>

                <p className="schedule-description">
                  {item.description}
                </p>
              </div>

              <div className="schedule-arrow">
                ↗
              </div>
            </article>
          ))}
        </div>

        <div className="schedule-note">
          <span className="schedule-note-dot" />
          SCHEDULE SUBJECT TO CHANGE
        </div>

      </div>
    </section>
  );
}

export default Schedule;