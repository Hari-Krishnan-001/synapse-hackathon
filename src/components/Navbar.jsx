import { useState, useRef, useEffect } from "react";
import {
  Megaphone,
  ShieldCheck,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import "../styles/navbar.css";

// NAV ITEMS IN CORRECT ORDER
const navItems = [
  { label: "HOME", href: "#home" },
  { label: "ABOUT", href: "#about" },
  { label: "TRACKS", href: "#tracks" },
  { label: "SCHEDULE", href: "#schedule" },
  { label: "PRIZES", href: "#prizes" },
  { label: "MENTORS", href: "#mentors" },
  { label: "SPONSORS", href: "#sponsors" },
  { label: "FAQ", href: "#faq" },
  { label: "CONTACT", href: "#contact" },
];

function Navbar({ onRegister, onAnnouncements }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);
  const scrollContainerRef = useRef(null);

  const handleNavClick = () => {
    setMenuOpen(false);
  };

  const handleRegister = () => {
    setMenuOpen(false);
    if (onRegister) {
      onRegister();
    }
  };

  const handleAdminLogin = () => {
    setMenuOpen(false);
    window.location.hash = "admin";
  };

  const handleAnnouncements = () => {
    setMenuOpen(false);
    if (onAnnouncements) {
      onAnnouncements();
    }
  };

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({
        left: -180,
        behavior: "smooth"
      });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({
        left: 180,
        behavior: "smooth"
      });
    }
  };

  const checkScrollPosition = () => {
    if (scrollContainerRef.current) {
      const {
        scrollLeft,
        scrollWidth,
        clientWidth
      } = scrollContainerRef.current;

      setShowLeftArrow(scrollLeft > 10);
      setShowRightArrow(
        scrollLeft < scrollWidth - clientWidth - 10
      );
    }
  };

  useEffect(() => {
    const container = scrollContainerRef.current;

    if (container) {
      container.scrollLeft = 0;
      container.addEventListener(
        "scroll",
        checkScrollPosition
      );
      checkScrollPosition();
      window.addEventListener(
        "resize",
        checkScrollPosition
      );

      return () => {
        container.removeEventListener(
          "scroll",
          checkScrollPosition
        );
        window.removeEventListener(
          "resize",
          checkScrollPosition
        );
      };
    }
  }, []);

  return (
    <header className="navbar">
      <div className="navbar-container">

        {/* =================================================
            LOGO + BRAND - SUPER COMPACT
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

          <span className="navbar-brand">
            <span className="navbar-brand-title">
              SYNAPSE
            </span>
            <span className="navbar-brand-subtitle">
              HACKATHON 2026
            </span>
          </span>
        </a>

        {/* =================================================
            SLIDER WRAPPER
        ================================================= */}
        <div className="slider-wrapper">

          {/* LEFT ARROW */}
          {showLeftArrow && (
            <button
              className="slider-arrow slider-arrow-left"
              onClick={scrollLeft}
              aria-label="Scroll left"
            >
              <ChevronLeft size={16} />
            </button>
          )}

          {/* SCROLLABLE NAV LINKS */}
          <div
            className="navbar-links"
            ref={scrollContainerRef}
          >
            {/* MAIN NAV ITEMS */}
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

            {/* ANNOUNCEMENTS - SPECIAL LINK */}
            <button
              type="button"
              className="navbar-special-link navbar-announcements-link"
              onClick={handleAnnouncements}
            >
              <Megaphone
                className="navbar-special-icon"
                size={10}
                strokeWidth={2.2}
              />
              <span>Announcements</span>
            </button>

            {/* ADMIN - SPECIAL LINK */}
            <button
              type="button"
              className="navbar-special-link navbar-admin-link"
              onClick={handleAdminLogin}
            >
              <ShieldCheck
                className="navbar-special-icon"
                size={10}
                strokeWidth={2.2}
              />
              <span>Admin</span>
            </button>
          </div>

          {/* RIGHT ARROW */}
          {showRightArrow && (
            <button
              className="slider-arrow slider-arrow-right"
              onClick={scrollRight}
              aria-label="Scroll right"
            >
              <ChevronRight size={16} />
            </button>
          )}
        </div>

        {/* =================================================
            RIGHT SIDE: Register Button
        ================================================= */}
        <div className="navbar-right">
          <button
            type="button"
            className="register-button"
            onClick={handleRegister}
          >
            REGISTER
            <span className="register-button-arrow">
              →
            </span>
          </button>
        </div>

        {/* =================================================
            MOBILE MENU BUTTON
        ================================================= */}
        <button
          type="button"
          className="menu-button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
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

          <button
            type="button"
            className="mobile-special-link mobile-announcements-link"
            onClick={handleAnnouncements}
          >
            <Megaphone
              className="mobile-special-icon"
              size={16}
              strokeWidth={2.2}
            />
            <span>Announcements</span>
          </button>

          <button
            type="button"
            className="mobile-special-link mobile-admin-link"
            onClick={handleAdminLogin}
          >
            <ShieldCheck
              className="mobile-special-icon"
              size={16}
              strokeWidth={2.2}
            />
            <span>Admin</span>
          </button>

          <button
            type="button"
            className="mobile-register-button"
            onClick={handleRegister}
          >
            REGISTER NOW →
          </button>
        </div>
      )}
    </header>
  );
}

export default Navbar;