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

  // MOBILE ONLY: close the menu and release the scroll lock when leaving the mobile breakpoint.
  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 1120px)");
    const handleViewportChange = () => {
      if (!mobileQuery.matches) {
        setMenuOpen(false);
        document.body.style.overflow = "";
      }
    };

    mobileQuery.addEventListener("change", handleViewportChange);
    handleViewportChange();

    return () => {
      mobileQuery.removeEventListener("change", handleViewportChange);
      document.body.style.overflow = "";
    };
  }, []);

  // MOBILE ONLY: keep page scrolling locked only while the open mobile panel is mounted.
  useEffect(() => {
    if (!menuOpen || !window.matchMedia("(max-width: 1120px)").matches) {
      document.body.style.overflow = "";
      return undefined;
    }

    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    document.body.style.overflow = "";
  };

  const navigateTo = (route) => {
    closeMenu();
    window.location.hash = route.hash;
    const section = document.getElementById(route.section);
    if (section) {
      const top = section.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top, behavior: "smooth" });
    }
  };

  const handleAdminLogin = () => {
    closeMenu();
    window.location.hash = ROUTES.admin.hash;
  };

  const handleAnnouncements = () => {
    closeMenu();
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

      {menuOpen && (
        <>
          <button
            type="button"
            className="mobile-navigation-backdrop is-open"
            aria-label="Close navigation menu"
            onClick={closeMenu}
          />

          <nav
            id="mobile-navigation"
            className="mobile-navigation is-open"
            aria-label="Mobile navigation"
          >
            {navItems.map((item) => (
              <a
                key={item.label}
                href={`#${item.route.hash}`}
                onClick={(event) => {
                  event.preventDefault();
                  navigateTo(item.route);
                }}
              >
                <span>{item.label}</span>
                <ChevronRight size={17} aria-hidden="true" />
              </a>
            ))}
            <div className="mobile-navigation-actions">
              <button type="button" className="mobile-special-link mobile-announcements" onClick={handleAnnouncements}>
                <Megaphone size={17} /> Announcements
              </button>
              <button type="button" className="mobile-special-link mobile-admin" onClick={handleAdminLogin}>
                <ShieldCheck size={17} /> Admin login
              </button>
            </div>
          </nav>
        </>
      )}
    </header>
  );
}

export default Navbar;
