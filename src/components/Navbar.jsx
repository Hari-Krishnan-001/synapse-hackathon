import { useState } from "react";
import { Megaphone, ShieldCheck } from "lucide-react";
import { ROUTES } from "../lib/routes";
import "../styles/navbar.css";

const navItems = [
  { label: "ABOUT", route: ROUTES.about },
  { label: "TRACKS", route: ROUTES.tracks },
  { label: "SCHEDULE", route: ROUTES.schedule },
  { label: "PRIZES", route: ROUTES.prizes },
  { label: "MENTORS", route: ROUTES.mentors },
  { label: "SPONSORS", route: ROUTES.sponsors },
];

function Navbar({ onAnnouncements }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navigateTo = (route) => {
    setMenuOpen(false);
    window.location.hash = route.hash;
    const section = document.getElementById(route.section);
    if (section) {
      const top = section.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top, behavior: "smooth" });
    }
  };

  const handleAdminLogin = () => {
    setMenuOpen(false);
    window.location.hash = ROUTES.admin.hash;
  };

  const handleAnnouncements = () => {
    setMenuOpen(false);
    onAnnouncements?.();
  };

  return (
    <header className="navbar">
      <div className="navbar-container">
        <a
          href={`#${ROUTES.home.hash}`}
          className="navbar-logo"
          aria-label="Synapse Hackathon 2027 home"
          onClick={(event) => {
            event.preventDefault();
            navigateTo(ROUTES.home);
          }}
        >
          <img src="/images/logo.webp" alt="Synapse Hackathon 2027" />
          <span className="navbar-brand">
            <span className="navbar-brand-title">SYNAPSE</span>
            <span className="navbar-brand-subtitle">HACKATHON 2027</span>
          </span>
        </a>

        <nav className="navbar-links" aria-label="Main navigation">
          {navItems.map((item) => (
            <a
              key={item.label}
              href={`#${item.route.hash}`}
              className="navbar-link" data-section={item.route.section}
              onClick={(event) => {
                event.preventDefault();
                navigateTo(item.route);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="navbar-actions">
          <button
            type="button"
            className="navbar-icon-link"
            onClick={handleAnnouncements}
            aria-label="Announcements"
            title="Announcements"
          >
            <Megaphone size={17} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="navbar-icon-link"
            onClick={handleAdminLogin}
            aria-label="Admin login"
            title="Admin login"
          >
            <ShieldCheck size={17} strokeWidth={2} />
          </button>
        </div>

        <button
          type="button"
          className="menu-button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="menu-icon"><span /><span /><span /></span>
        </button>
      </div>

      {menuOpen && (
        <nav className="mobile-navigation" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <a
              key={item.label}
              href={`#${item.route.hash}`}
              onClick={(event) => {
                event.preventDefault();
                navigateTo(item.route);
              }}
            >
              {item.label}
            </a>
          ))}
          <button type="button" className="mobile-special-link" onClick={handleAnnouncements}>
            <Megaphone size={17} /> Announcements
          </button>
          <button type="button" className="mobile-special-link" onClick={handleAdminLogin}>
            <ShieldCheck size={17} /> Admin login
          </button>
        </nav>
      )}
    </header>
  );
}

export default Navbar;
