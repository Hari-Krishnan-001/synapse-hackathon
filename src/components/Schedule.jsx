const scheduleItems = [
  {
    day: "DAY 01",
    date: "JAN 09, 2027",
    title: "HACKATHON BEGINS",
    description: "The 24-hour SYNAPSE Hackathon begins.",
    time: "10:00 AM",
  },
  {
    day: "DAY 02",
    date: "JAN 10, 2027",
    title: "HACKATHON CONCLUDES",
    description: "The 24-hour hackathon concludes.",
    time: "10:00 AM",
  },
];

function Schedule() {
  return (
    <section className="schedule-section" id="schedule">
      <div className="schedule-container">
        <div className="section-heading schedule-heading">
          <div className="section-heading-line" />
          <div><p className="section-label">MARK YOUR CALENDAR</p><h2>EVENT SCHEDULE</h2></div>
        </div>
        <p className="schedule-intro">Join us for a 24-hour hackathon from January 9 to January 10, 2027.</p>
        <div className="schedule-list">
          {scheduleItems.map((item, index) => (
            <article className="schedule-item" key={item.day}>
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
        <div className="schedule-note"><span className="schedule-note-dot" />24 HOURS · 10:00 AM TO 10:00 AM (IST)</div>
      </div>
    </section>
  );
}

export default Schedule;
