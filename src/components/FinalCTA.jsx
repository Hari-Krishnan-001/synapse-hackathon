import { useState } from "react";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";

function FinalCTA({ onRegister }) {
  const [pointer, setPointer] = useState({ x: 0, y: 0, active: false });

  const handlePointerMove = (event) => {
    if (event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: ((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
      y: ((event.clientY - bounds.top) / bounds.height - 0.5) * 2,
      active: true,
    });
  };

  const resetPointer = () => setPointer({ x: 0, y: 0, active: false });

  return (
    <section className="final-cta-section" id="register">
      <div className="final-cta-glow final-cta-glow-left" />
      <div className="final-cta-glow final-cta-glow-right" />
      <div className="final-cta-container">
        <div className="final-cta-content">
          <p className="final-cta-label">YOUR IDEA. YOUR IMPACT.</p>
          <h2>READY TO<span> BUILD?</span></h2>
          <p className="final-cta-description">Bring your ideas, build something meaningful, and experience the energy of Synapse Hackathon.</p>
          <div className="final-cta-meta">
            <div className="final-cta-meta-item"><CalendarDays size={17} strokeWidth={1.5} /><span>JANUARY 9–10, 2027 · 10:00 AM TO 10:00 AM</span></div>
            <div className="final-cta-meta-item"><MapPin size={17} strokeWidth={1.5} /><span>COLLEGE OF ENGINEERING PERUMON</span></div>
          </div>
          <button type="button" className="final-register-button" onClick={onRegister}>REGISTER NOW<ArrowUpRight size={18} strokeWidth={1.8} /></button>
        </div>
        <div
          className={`final-cta-decoration ${pointer.active ? "is-pointer-active" : ""}`}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetPointer}
          style={{ "--pointer-x": pointer.x, "--pointer-y": pointer.y }}
          role="img"
          aria-label="Interactive animated SYNAPSE orbital graphic. Move your mouse over it."
        >
          <div className="cta-orbit cta-orbit-one" />
          <div className="cta-orbit cta-orbit-two" />
          <div className="cta-orbit cta-orbit-three" />
          <div className="cta-particle cta-particle-one" />
          <div className="cta-particle cta-particle-two" />
          <div className="cta-particle cta-particle-three" />
          <div className="cta-core">SYNAPSE</div>
        </div>
      </div>
    </section>
  );
}

export default FinalCTA;
