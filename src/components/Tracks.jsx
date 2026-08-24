import {
  BrainCircuit,
  Globe,
  HeartPulse,
  Leaf,
  Landmark,
  Lightbulb,
} from "lucide-react";

const tracks = [
  {
    number: "01",
    title: "AI & MACHINE LEARNING",
    description:
      "Build intelligent solutions using artificial intelligence, machine learning, and automation.",
    icon: BrainCircuit,
    accent: "purple",
  },
  {
    number: "02",
    title: "WEB & DIGITAL",
    description:
      "Create powerful web platforms and digital experiences that solve real-world problems.",
    icon: Globe,
    accent: "pink",
  },
  {
    number: "03",
    title: "HEALTH TECH",
    description:
      "Develop innovative technology that improves healthcare, accessibility, and wellbeing.",
    icon: HeartPulse,
    accent: "coral",
  },
  {
    number: "04",
    title: "SUSTAINABILITY",
    description:
      "Design technology-driven solutions for environmental challenges and a sustainable future.",
    icon: Leaf,
    accent: "green",
  },
  {
    number: "05",
    title: "FINTECH",
    description:
      "Reimagine financial services through secure, accessible, and intelligent technology.",
    icon: Landmark,
    accent: "orange",
  },
  {
    number: "06",
    title: "OPEN INNOVATION",
    description:
      "Have an idea outside the predefined tracks? Build something meaningful and innovative.",
    icon: Lightbulb,
    accent: "yellow",
  },
];

function Tracks() {
  return (
    <section className="tracks-section" id="tracks">
      <div className="tracks-container">
        <div className="section-heading tracks-heading">
          <div className="section-heading-line" />

          <div>
            <p className="section-label">CHOOSE YOUR CHALLENGE</p>

            <h2>HACKATHON TRACKS</h2>
          </div>
        </div>

        <p className="tracks-intro">
          Choose a problem space, assemble your team, and build
          something that creates real-world impact.
        </p>

        <div className="tracks-grid">
          {tracks.map((track) => {
            const Icon = track.icon;

            return (
              <article
                className={`track-card track-${track.accent}`}
                key={track.number}
              >
                <div className="track-card-number">
                  {track.number}
                </div>

                <div className="track-icon">
                  <Icon size={30} strokeWidth={1.4} />
                </div>

                <div className="track-content">
                  <h3>{track.title}</h3>

                  <p>{track.description}</p>
                </div>

                <div className="track-arrow">↗</div>

                <div className="track-glow" />
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default Tracks;