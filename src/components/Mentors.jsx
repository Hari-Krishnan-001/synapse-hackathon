import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { supabase } from "../lib/supabase";

function Mentors() {
  const [mentors, setMentors] = useState([]);

  useEffect(() => {
    let active = true;

    const loadMentors = async () => {
      const { data, error } = await supabase
        .from("mentors")
        .select("id, name, role_title, photo_url, bio")
        .order("display_order", {
          ascending: true,
        });

      if (error) {
        console.error("Unable to load mentors:", error);
        return;
      }

      if (active) {
        setMentors((data || []).map((mentor) => ({ ...mentor, role: mentor.role_title, image_url: mentor.photo_url, linkedin_url: null })));
      }
    };

    loadMentors();

    return () => {
      active = false;
    };
  }, []);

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

        {mentors.length > 0 && (
          <div className="mentors-grid" aria-label="Our mentors and experts">
            <div className={`mentors-track${mentors.length === 1 ? " mentors-track-static" : ""}`}>
              {(mentors.length > 1 ? [0, 1] : [0]).map((copy) => (
                <div
                  className="mentors-group"
                  key={copy}
                  aria-hidden={copy === 1 ? "true" : undefined}
                  inert={copy === 1}
                >
                  {mentors.map((mentor, index) => (
                    <article className="mentor-card" key={`${copy}-${mentor.id || index}`}>
                      <div className="mentor-image-wrapper">
                        {mentor.image_url ? (
                          <img
                            src={mentor.image_url}
                            alt={mentor.name}
                            className="mentor-image"
                            loading="lazy"
                            onLoad={(event) => event.currentTarget.classList.add("is-image-loaded")}
                          />
                        ) : (
                          <div className="mentor-placeholder">
                            <span>{String(index + 1).padStart(2, "0")}</span>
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
                          <p className="mentor-role">{mentor.role}</p>
                          <p className="mentor-company">
                            {mentor.bio || "SYNAPSE MENTOR"}
                          </p>
                        </div>
                        <div className="mentor-actions">
                          {mentor.linkedin_url ? (
                            <a
                              className="mentor-linkedin"
                              href={mentor.linkedin_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`LinkedIn profile of ${mentor.name}`}
                            >
                              in
                            </a>
                          ) : (
                            <span className="mentor-linkedin" aria-hidden="true">in</span>
                          )}
                          <button
                            type="button"
                            className="mentor-arrow"
                            aria-label={`View ${mentor.name}`}
                          >
                            <ArrowUpRight size={16} strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {mentors.length === 0 && (
          <div className="mentors-bottom-note">
            <span className="mentors-dot"></span>
            MENTORS WILL BE ANNOUNCED SOON
          </div>
        )}

        {mentors.length > 0 && (
          <div className="mentors-bottom-note">
            <span className="mentors-dot"></span>
            MORE EXPERTS WILL BE ANNOUNCED SOON
          </div>
        )}

      </div>
    </section>
  );
}

export default Mentors;
