import { useEffect, useState } from "react";

function About() {
  const [activeInfo, setActiveInfo] = useState(null);

  useEffect(() => {
    if (!activeInfo) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setActiveInfo(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeInfo]);
  return (
    <section className="about-section" id="about">
      <div className="about-container">

        <div className="section-heading about-heading">
          <div className="section-heading-line" />

          <div>
            <p className="section-label">
              THE IDEA BEHIND SYNAPSE
            </p>

            <h2>ABOUT THE HACKATHON</h2>
          </div>
        </div>

        <div className="about-content">

          <div className="about-main">

            <p className="about-lead">
              Synapse is a platform where ideas,
              technology, and people come together to
              create meaningful solutions.
            </p>

            <p>
              Synapse Hackathon brings together students,
              developers, designers, and innovators to
              collaborate, experiment, and build technology
              that can solve real-world problems.
            </p>

            <p>
              Over an intense hacking experience, teams
              will transform ideas into working prototypes,
              receive guidance from mentors, and present
              their solutions to a panel of judges.
            </p>

            <div className="about-action-buttons">
              <button type="button" className="about-action-button about-action-primary" onClick={() => setActiveInfo("event")}>
                Event Details <span aria-hidden="true">↗</span>
              </button>
              <button type="button" className="about-action-button about-action-secondary" onClick={() => setActiveInfo("instructions")}>
                Instructions and More <span aria-hidden="true">↗</span>
              </button>
            </div>

          </div>

          <div className="about-highlights">

            <div className="about-highlight">
              <span className="about-highlight-number">
                01
              </span>

              <div>
                <h3>COLLABORATE</h3>

                <p>
                  Work with talented people and build
                  stronger ideas together.
                </p>
              </div>
            </div>

            <div className="about-highlight">
              <span className="about-highlight-number">
                02
              </span>

              <div>
                <h3>CREATE</h3>

                <p>
                  Turn concepts into functional,
                  impactful solutions.
                </p>
              </div>
            </div>

            <div className="about-highlight">
              <span className="about-highlight-number">
                03
              </span>

              <div>
                <h3>IMPACT</h3>

                <p>
                  Build technology that addresses
                  meaningful real-world challenges.
                </p>
              </div>
            </div>

          </div>

        </div>

        <div className="about-bottom">

          <div className="about-tag">
            <span />
            CODE
          </div>

          <div className="about-tag">
            <span />
            INNOVATE
          </div>

          <div className="about-tag">
            <span />
            IMPACT
          </div>

        </div>

        {activeInfo && (
          <div
            className="about-modal-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setActiveInfo(null);
            }}
          >
            <section className="about-info-modal" role="dialog" aria-modal="true" aria-labelledby="about-modal-title">
              <button className="about-modal-close" type="button" onClick={() => setActiveInfo(null)} aria-label="Close dialog">×</button>
              <p className="about-modal-eyebrow">SYNAPSE HACKATHON 2027</p>
              {activeInfo === "event" ? (
                <>
                  <h2 id="about-modal-title">Event Details</h2>
                  <p className="about-modal-intro">A space to turn bold ideas into meaningful technology.</p>
                  <div className="about-modal-grid">
                    <article><span>01 / FORMAT</span><h3>Team Hackathon</h3><p>Collaborate in a team, develop a solution, and present your working prototype.</p></article>
                    <article><span>02 / TEAM SIZE</span><h3>4–5 Members</h3><p>Each team must have four or five participants, including the team leader.</p></article>
                    <article><span>03 / EXPERIENCE</span><h3>Build & Learn</h3><p>Work through a focused hackathon experience with guidance and feedback.</p></article>
                    <article><span>04 / FINAL STAGE</span><h3>Project Presentation</h3><p>Present your solution and explain the problem, approach, and impact to the judges.</p></article>
                  </div>
                </>
              ) : (
                <>
                  <h2 id="about-modal-title">Instructions and More</h2>
                  <p className="about-modal-intro">A few important points to help your team get ready.</p>
                  <ol className="about-modal-steps">
                    <li><span>01</span><div><h3>Form your team</h3><p>Register four or five members, including one team leader.</p></div></li>
                    <li><span>02</span><div><h3>Choose your problem</h3><p>Build around a real-world problem and keep your solution relevant to the hackathon.</p></div></li>
                    <li><span>03</span><div><h3>Build responsibly</h3><p>Use original work, respect intellectual property, and follow the event organisers’ instructions.</p></div></li>
                    <li><span>04</span><div><h3>Be presentation-ready</h3><p>Prepare a working demonstration and clearly explain your idea, implementation, and impact.</p></div></li>
                  </ol>
                  <p className="about-modal-note">These are placeholder details for now. Official dates, venue, submission rules, and detailed guidelines will be added when confirmed.</p>
                </>
              )}
              <button className="about-modal-done" type="button" onClick={() => setActiveInfo(null)}>Got it <span aria-hidden="true">→</span></button>
            </section>
          </div>
        )}

        <style>{`
          .about-action-buttons{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
          .about-action-button{display:inline-flex;align-items:center;justify-content:center;gap:18px;padding:14px 20px;border:1px solid rgba(255,255,255,.16);border-radius:7px;background:linear-gradient(110deg,#ed1765,#ff7043);color:#fff;font-family:inherit;font-size:13px;line-height:1.2;font-weight:700;letter-spacing:.04em;cursor:pointer;transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease}
          .about-action-button:hover{transform:translateY(-3px);box-shadow:0 12px 30px rgba(237,23,101,.24)}
          .about-action-secondary{background:rgba(255,255,255,.035);border-color:rgba(237,23,101,.55);color:#f5f2f7}
          .about-action-secondary:hover{border-color:#ff7043}
          .about-modal-backdrop{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(4,3,10,.82);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);animation:aboutBackdropIn .25s ease both}
          .about-info-modal{position:relative;width:min(760px,100%);max-height:min(86vh,820px);overflow-y:auto;padding:clamp(26px,5vw,48px);border:1px solid rgba(255,255,255,.13);border-radius:16px;background:radial-gradient(ellipse at 100% 0%,rgba(191,24,94,.17),transparent 42%),#100d18;color:#f7f4fa;box-shadow:0 30px 100px rgba(0,0,0,.55);animation:aboutModalIn .42s cubic-bezier(.2,.8,.2,1) both}
          .about-modal-close{position:absolute;top:17px;right:18px;width:38px;height:38px;border:1px solid rgba(255,255,255,.16);border-radius:50%;background:rgba(255,255,255,.05);color:#fff;font-size:25px;line-height:1;cursor:pointer}
          .about-modal-eyebrow{margin:0 0 12px;color:#f02b78;font-size:11px;font-weight:800;letter-spacing:.18em}
          .about-info-modal h2{margin:0 44px 10px 0;color:#fff;font-size:clamp(27px,5vw,38px);font-weight:850;letter-spacing:-.035em}
          .about-modal-intro{margin:0 0 26px;color:#aaa4b4;font-size:14px;line-height:1.7}
          .about-modal-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
          .about-modal-grid article{padding:19px;border:1px solid rgba(255,255,255,.09);border-radius:10px;background:rgba(255,255,255,.035)}
          .about-modal-grid article>span,.about-modal-steps>li>span{color:#f02b78;font-size:10px;font-weight:800;letter-spacing:.12em}
          .about-modal-grid h3,.about-modal-steps h3{margin:9px 0 6px;color:#fff;font-size:15px}
          .about-modal-grid p,.about-modal-steps p{margin:0;color:#aaa4b4;font-size:12px;line-height:1.7}
          .about-modal-steps{display:grid;gap:0;margin:0;padding:0;list-style:none}
          .about-modal-steps li{display:flex;gap:18px;padding:16px 0;border-bottom:1px solid rgba(255,255,255,.08)}
          .about-modal-steps h3{margin-top:0}
          .about-modal-note{margin:20px 0 0;padding:13px 15px;border-left:2px solid #f02b78;background:rgba(240,43,120,.07);color:#c0b9c7;font-size:12px;line-height:1.65}
          .about-modal-done{display:flex;align-items:center;justify-content:space-between;gap:25px;margin-top:26px;padding:13px 18px;border:0;border-radius:6px;background:linear-gradient(110deg,#ed1765,#ff7043);color:white;font-weight:800;cursor:pointer}
          @keyframes aboutBackdropIn{from{opacity:0}to{opacity:1}}
          @keyframes aboutModalIn{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}
          @media(max-width:600px){.about-action-buttons{align-items:stretch;flex-direction:column}.about-action-button{width:100%}.about-modal-backdrop{padding:12px}.about-info-modal{max-height:90vh;padding:28px 20px}.about-modal-grid{grid-template-columns:1fr}}
          @media(prefers-reduced-motion:reduce){.about-modal-backdrop,.about-info-modal{animation:none}.about-action-button{transition:none}}
        `}</style>

      </div>
    </section>
  );
}

export default About;