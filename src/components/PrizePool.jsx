import { Trophy, Medal, Award } from "lucide-react";

const prizes = [
  {
    position: "01",
    title: "WINNER",
    amount: "TBA",
    icon: Trophy,
  },
  {
    position: "02",
    title: "RUNNER UP",
    amount: "TBA",
    icon: Medal,
  },
  {
    position: "03",
    title: "SECOND RUNNER UP",
    amount: "TBA",
    icon: Award,
  },
];

function PrizePool() {
  return (
    <article className="highlight-card prize-card">
      <div className="highlight-card-top">
        <div>
          <p className="card-label">TOTAL PRIZE POOL</p>

          <h2 className="prize-total">TO BE ANNOUNCED</h2>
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