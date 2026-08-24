import { useState } from "react";

const faqItems = [
  {
    question: "WHO CAN PARTICIPATE?",
    answer:
      "Students, developers, designers, and innovators can participate in Synapse Hackathon 2026.",
  },
  {
    question: "HOW MANY MEMBERS CAN BE IN A TEAM?",
    answer:
      "Teams can be formed according to the official hackathon rules. Please check the registration form for the final team-size requirements.",
  },
  {
    question: "DO I NEED PRIOR HACKATHON EXPERIENCE?",
    answer:
      "No. Beginners are welcome. Synapse is an opportunity to learn, collaborate, experiment, and build something meaningful.",
  },
  {
    question: "WHAT SHOULD WE BUILD?",
    answer:
      "Participants can build an innovative solution to a real-world problem under any of the available Synapse hackathon tracks.",
  },
  {
    question: "WILL MENTORS BE AVAILABLE?",
    answer:
      "Yes. Mentors will be available to guide participants and help teams improve their ideas and solutions.",
  },
  {
    question: "HOW DO I REGISTER?",
    answer:
      "Click any Register Now button on the website. You will be redirected to the official Synapse Hackathon Google Form.",
  },
];

function FAQ() {
  const [openIndex, setOpenIndex] = useState(-1);

  const handleToggle = (index) => {
    setOpenIndex((current) =>
      current === index ? -1 : index
    );
  };

  return (
    <section className="faq-section" id="faq">
      <div className="faq-container">

        {/* HEADER */}
        <div className="section-heading faq-heading">
          <div className="section-heading-line" />

          <div>
            <p className="section-label">
              GOT QUESTIONS?
            </p>

            <h2>FREQUENTLY ASKED</h2>
          </div>
        </div>

        <p className="faq-intro">
          Everything you need to know before joining
          Synapse Hackathon 2026.
        </p>

        {/* FAQ LIST */}
        <div className="faq-list">
          {faqItems.map((item, index) => {
            const isOpen = openIndex === index;

            return (
              <div
                className={`faq-item ${
                  isOpen ? "faq-item-open" : ""
                }`}
                key={item.question}
              >
                <button
                  type="button"
                  className="faq-question"
                  onClick={() => handleToggle(index)}
                  aria-expanded={isOpen}
                >
                  <span className="faq-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="faq-question-text">
                    {item.question}
                  </span>

                  <span
                    className={`faq-icon ${
                      isOpen ? "faq-icon-open" : ""
                    }`}
                  >
                    {isOpen ? "−" : "+"}
                  </span>
                </button>

                <div
                  className={`faq-answer ${
                    isOpen ? "faq-answer-open" : ""
                  }`}
                >
                  <p>{item.answer}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* BOTTOM CTA */}
        <div className="faq-bottom">
          <p>STILL HAVE QUESTIONS?</p>

          <a href="#contact">
            CONTACT THE TEAM
            <span>→</span>
          </a>
        </div>

      </div>
    </section>
  );
}

export default FAQ;