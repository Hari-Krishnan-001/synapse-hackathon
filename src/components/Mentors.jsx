import { ArrowUpRight } from "lucide-react";

const mentors = [
  {
    name: "MENTOR NAME",
    role: "INDUSTRY EXPERT",
    company: "COMPANY / ORGANIZATION",
    image: null,
  },
  {
    name: "MENTOR NAME",
    role: "TECH LEAD",
    company: "COMPANY / ORGANIZATION",
    image: null,
  },
  {
    name: "MENTOR NAME",
    role: "PRODUCT EXPERT",
    company: "COMPANY / ORGANIZATION",
    image: null,
  },
  {
    name: "MENTOR NAME",
    role: "SOFTWARE ENGINEER",
    company: "COMPANY / ORGANIZATION",
    image: null,
  },
];

function Mentors() {
  return (
    <section className="mentors-section" id="mentors">
      <div className="mentors-container">

        <div className="section-heading mentors-heading">
          <div className="section-heading-line"></div>

          <div>
            <p className="section-label">
              LEARN FROM THE BEST
            </p>

            <h2>MENTORS &amp; EXPERTS</h2>
          </div>
        </div>

        <p className="mentors-intro">
          Get guidance, feedback, and insights from experienced
          developers, designers, founders, and industry experts.
        </p>

        <div className="mentors-grid">
          {mentors.map((mentor, index) => (
            <article
              className="mentor-card"
              key={index}
            >
              <div className="mentor-image-wrapper">

                {mentor.image ? (
                  <img
                    src={mentor.image}
                    alt={mentor.name}
                    className="mentor-image"
                  />
                ) : (
                  <div className="mentor-placeholder">
                    <span>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                )}

                <div className="mentor-image-overlay"></div>

                <div className="mentor-number">
                  {String(index + 1).padStart(2, "0")}
                </div>

              </div>

              <div className="mentor-info">

                <div>
                  <h3>{mentor.name}</h3>

                  <p className="mentor-role">
                    {mentor.role}
                  </p>

                  <p className="mentor-company">
                    {mentor.company}
                  </p>
                </div>

                <div className="mentor-actions">

                  <button
                    type="button"
                    className="mentor-linkedin"
                    aria-label={`LinkedIn profile of ${mentor.name}`}
                  >
                    in
                  </button>

                  <button
                    type="button"
                    className="mentor-arrow"
                    aria-label={`View ${mentor.name}`}
                  >
                    <ArrowUpRight
                      size={16}
                      strokeWidth={1.5}
                    />
                  </button>

                </div>

              </div>
            </article>
          ))}
        </div>

        <div className="mentors-bottom-note">
          <span className="mentors-dot"></span>
          MORE EXPERTS WILL BE ANNOUNCED SOON
        </div>

      </div>
    </section>
  );
}

export default Mentors;