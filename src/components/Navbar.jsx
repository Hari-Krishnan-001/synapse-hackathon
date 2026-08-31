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

  /*
   * OPEN EXISTING REGISTRATION MODAL
   *
   * Registration is handled by App.jsx
   * through the onRegister prop.
   */
  const handleRegister = () => {
    setMenuOpen(false);

    if (onRegister) {
      onRegister();
    }
  };

  /*
   * OPEN ADMIN LOGIN
   */
  const handleAdminLogin = () => {
    setMenuOpen(false);

    window.location.hash = "admin";
  };

  /*
   * OPEN PUBLIC ANNOUNCEMENTS
   */
  const handleAnnouncements = () => {
    setMenuOpen(false);

    window.location.hash = "announcements";
  };

  return (
    <header className="navbar">
      <div className="navbar-container">

        {/* =================================================
            LOGO
        ================================================= */}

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

          <div className="navbar-brand">
            <span className="navbar-brand-title">
              SYNAPSE
            </span>

            <span className="navbar-brand-subtitle">
              HACKATHON 2026
            </span>
          </div>
        </a>


        {/* =================================================
            DESKTOP NAVIGATION
        ================================================= */}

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


          {/* ANNOUNCEMENTS */}

          <button
            type="button"
            className="navbar-special-link navbar-announcements-link"
            onClick={handleAnnouncements}
          >
            Announcements
          </button>


          {/* ADMIN LOGIN */}

          <button
            type="button"
            className="navbar-special-link navbar-admin-link"
            onClick={handleAdminLogin}
          >
            Admin Login
          </button>

        </nav>


        {/* =================================================
            REGISTER NOW
            Opens existing RegistrationModal
        ================================================= */}

        <button
          type="button"
          className="register-button"
          onClick={handleRegister}
        >
          Register Now

          <span aria-hidden="true">
            →
          </span>
        </button>


        {/* =================================================
            MOBILE MENU BUTTON
        ================================================= */}

        <button
          type="button"
          className="menu-button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() =>
            setMenuOpen((previous) => !previous)
          }
        >
          <span className="menu-icon">
            <span />
            <span />
            <span />
          </span>
        </button>

      </div>


      {/* =================================================
          MOBILE NAVIGATION
      ================================================= */}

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


          {/* MOBILE ANNOUNCEMENTS */}

          <button
            type="button"
            className="mobile-special-link mobile-announcements-link"
            onClick={handleAnnouncements}
          >
            Announcements
          </button>


          {/* MOBILE ADMIN LOGIN */}

          <button
            type="button"
            className="mobile-special-link mobile-admin-link"
            onClick={handleAdminLogin}
          >
            Admin Login
          </button>


          {/* MOBILE REGISTER */}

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