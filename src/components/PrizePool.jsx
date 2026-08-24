import { Trophy, Medal, Award } from "lucide-react";

const prizes = [
  {
    position: "01",
    title: "WINNER",
    amount: "₹50,000",
    icon: Trophy,
  },
  {
    position: "02",
    title: "RUNNER UP",
    amount: "₹25,000",
    icon: Medal,
  },
  {
    position: "03",
    title: "SECOND RUNNER UP",
    amount: "₹10,000",
    icon: Award,
  },
];

function PrizePool() {
  return (
    <article className="highlight-card prize-card">
      <div className="highlight-card-top">
        <div>
          <p className="card-label">TOTAL PRIZE POOL</p>

          <h2 className="prize-total">₹1,00,000+</h2>
        </div>

        <div className="prize-icon">
          <Trophy size={30} strokeWidth={1.4} />
        </div>
      </div>

      <div className="prize-list">
        {prizes.map((prize) => {
          const Icon = prize.icon;

          return (
            <div className="prize-item" key={prize.position}>
              <div className="prize-position">
                {prize.position}
              </div>

              <div className="prize-item-icon">
                <Icon size={18} strokeWidth={1.5} />
              </div>

              <div className="prize-item-info">
                <span>{prize.title}</span>
                <strong>{prize.amount}</strong>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card-corner-glow" />
    </article>
  );
}

export default PrizePool;