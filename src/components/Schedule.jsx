const scheduleItems = [
  {
    day: "DAY 01",
    date: "DATE TBA",
    title: "OPENING & KICKOFF",
    description:
      "Registration, inauguration, team briefing, problem statement reveal, and hacking begins.",
    time: "TIME TO BE ANNOUNCED",
  },
  {
    day: "DAY 01",
    date: "DATE TBA",
    title: "HACKING BEGINS",
    description:
      "Teams start building their solutions with access to mentors and technical support.",
    time: "TIME TO BE ANNOUNCED",
  },
  {
    day: "DAY 02",
    date: "DATE TBA",
    title: "BUILD & MENTORING",
    description:
      "Continue development, refine your prototype, and get expert feedback from mentors.",
    time: "TIME TO BE ANNOUNCED",
  },
  {
    day: "DAY 03",
    date: "DATE TBA",
    title: "SUBMISSION & JUDGING",
    description:
      "Final submissions, project demonstrations, evaluation, and judging.",
    time: "TIME TO BE ANNOUNCED",
  },
  {
    day: "DAY 03",
    date: "DATE TBA",
    title: "FINALS & WINNERS",
    description:
      "Final presentations, results announcement, prize distribution, and closing ceremony.",
    time: "TIME TO BE ANNOUNCED",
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
          Event dates and timings will be announced soon. Stay tuned for updates.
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