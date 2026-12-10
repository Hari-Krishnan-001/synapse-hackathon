import { useEffect, useState } from "react";
import { Megaphone, ShieldCheck, ChevronRight } from "lucide-react";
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

  // MOBILE ONLY: lock background scrolling while the mobile menu is open.
  useEffect(() => {
    if (!menuOpen || !window.matchMedia("(max-width: 1120px)").matches) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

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
          className={`menu-button ${menuOpen ? "is-open" : ""}`}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="menu-icon"><span /><span /><span /></span>
        </button>
      </div>

      {/* MOBILE ONLY: backdrop and menu remain hidden at desktop widths. */}
      <button
        type="button"
        className={`mobile-navigation-backdrop ${menuOpen ? "is-open" : ""}`}
        aria-label="Close navigation menu"
        tabIndex={menuOpen ? 0 : -1}
        onClick={() => setMenuOpen(false)}
      />

      <nav
        id="mobile-navigation"
        className={`mobile-navigation ${menuOpen ? "is-open" : ""}`}
        aria-label="Mobile navigation"
        aria-hidden={!menuOpen}
      >
        {navItems.map((item) => (
          <a
            key={item.label}
            href={`#${item.route.hash}`}
            onClick={(event) => {
              event.preventDefault();
              navigateTo(item.route);
            }}
            tabIndex={menuOpen ? 0 : -1}
          >
            <span>{item.label}</span>
            <ChevronRight size={17} aria-hidden="true" />
          </a>
        ))}
        <div className="mobile-navigation-actions">
          <button type="button" className="mobile-special-link mobile-announcements" onClick={handleAnnouncements} tabIndex={menuOpen ? 0 : -1}>
            <Megaphone size={17} /> Announcements
          </button>
          <button type="button" className="mobile-special-link mobile-admin" onClick={handleAdminLogin} tabIndex={menuOpen ? 0 : -1}>
            <ShieldCheck size={17} /> Admin login
          </button>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
