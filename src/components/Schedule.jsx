const scheduleItems = [
  {
    day: "DAY 01",
    date: "JAN 09, 2027",
    title: "REGISTRATION OPENS",
    description: "Participant check-in, identity verification, and team coordination begin. Please arrive early to complete registration smoothly.",
    time: "08:30 AM",
  },
  {
    day: "DAY 01",
    date: "JAN 09, 2027",
    title: "REGISTRATION CLOSES",
    description: "Final check-in and attendance confirmation. All participating teams should be present before the inauguration.",
    time: "10:00 AM",
  },
  {
    day: "DAY 01",
    date: "JAN 09, 2027",
    title: "INAUGURATION",
    description: "Welcome address, event briefing, introduction to the challenge, rules, and the 24-hour hackathon journey.",
    time: "10:00 AM",
  },
  {
    day: "DAY 01",
    date: "JAN 09, 2027",
    title: "HACKATHON BEGINS",
    description: "The challenge officially begins. Teams start building, collaborate with peers, and get guidance from mentors.",
    time: "11:00 AM",
  },
  {
    day: "DAY 02",
    date: "JAN 10, 2027",
    title: "PROJECT PRESENTATIONS",
    description: "Teams present their solutions, demonstrate working prototypes, and explain their approach to the judging panel.",
    time: "10:00 AM",
  },
  {
    day: "DAY 02",
    date: "JAN 10, 2027",
    title: "CLOSING & PRIZE ANNOUNCEMENT",
    description: "Final remarks, winner announcements, prize distribution, and the official conclusion of SYNAPSE 2027.",
    time: "FOLLOWING PRESENTATIONS",
  },
];

function Schedule() {
  return (
    <section className="schedule-section" id="schedule">
      <div className="schedule-container">
        <div className="section-heading schedule-heading">
          <div className="section-heading-line" />
          <div><p className="section-label">JANUARY 09–10, 2027 · 24 HOURS</p><h2>EVENT SCHEDULE</h2></div>
        </div>
        <p className="schedule-intro">Two days of collaboration, building, mentoring, and presenting. All timings are in Indian Standard Time (IST).</p>
        <div className="schedule-list">
          {scheduleItems.map((item, index) => (
            <article className="schedule-item" key={`${item.day}-${item.title}`}>
              <div className="schedule-date"><span>{item.day}</span><strong>{item.date}</strong></div>
              <div className="schedule-marker"><span>{String(index + 1).padStart(2, "0")}</span></div>
              <div className="schedule-content">
                <p className="schedule-time">{item.time}</p>
                <h3>{item.title}</h3>
                <p className="schedule-description">{item.description}</p>
              </div>
              <div className="schedule-arrow">↗</div>
            </article>
          ))}
        </div>
        <div className="schedule-note"><span className="schedule-note-dot" />JAN 09, 08:30 AM — JAN 10, 10:00 AM · IST</div>
      </div>
    </section>
  );
}

export default Schedule;
