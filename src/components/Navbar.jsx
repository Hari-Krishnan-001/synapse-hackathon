import { useState } from "react";

const navItems = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Tracks", href: "#tracks" },
  { label: "Schedule", href: "#schedule" },
  { label: "Prizes", href: "#prizes" },
  { label: "Mentors", href: "#mentors" },
  { label: "Sponsors", href: "#sponsors" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#contact" },
];

function Navbar({ onRegister }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = () => {
    setMenuOpen(false);
  };

  const handleRegister = () => {
    setMenuOpen(false);
    onRegister();
  };

  return (
    <header className="navbar">
      <div className="navbar-container">
        <a
          href="#home"
          className="navbar-logo"
          aria-label="Synapse Hackathon 2026"
          onClick={handleNavClick}
        >
          <img
            src="/images/logo.png"
            alt="Synapse Hackathon 2026"
          />
        </a>

        <nav
          className="navbar-links"
          aria-label="Main navigation"
        >
          {navItems.map((item, index) => (
            <a
              key={item.label}
              href={item.href}
              className={`navbar-link ${
                index === 0 ? "active" : ""
              }`}
              onClick={handleNavClick}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          className="register-button"
          onClick={handleRegister}
        >
          Register Now
          <span>→</span>
        </button>

        <button
          type="button"
          className="menu-button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() =>
            setMenuOpen((prev) => !prev)
          }
        >
          <span className="menu-icon">
            <span />
            <span />
            <span />
          </span>
        </button>
      </div>

      {menuOpen && (
        <div className="mobile-navigation">
          {navItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={handleNavClick}
            >
              {item.label}
            </a>
          ))}

          <button
            type="button"
            onClick={handleRegister}
          >
            Register Now →
          </button>
        </div>
      )}
    </header>
  );
}

export default Navbar;