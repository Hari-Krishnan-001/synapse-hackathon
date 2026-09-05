import { useEffect, useState } from "react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Stats from "./components/Stats";
import About from "./components/About";
import Partners from "./components/Partners";
import Highlights from "./components/Highlights";
import Schedule from "./components/Schedule";
import Prizes from "./components/Prizes";
import Tracks from "./components/Tracks";
import Mentors from "./components/Mentors";
import FAQ from "./components/FAQ";
import FinalCTA from "./components/FinalCTA";
import Footer from "./components/Footer";
import RegistrationModal from "./components/RegistrationModal";
import AnnouncementsModal from "./components/AnnouncementsModal";

import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";

function App() {
  const [registrationOpen, setRegistrationOpen] =
    useState(false);

  const [announcementsOpen, setAnnouncementsOpen] =
    useState(false);

  const [isAdminPage, setIsAdminPage] = useState(
    window.location.hash === "#admin"
  );

  const [adminUser, setAdminUser] = useState(null);

  // Keep track of hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      const adminRoute =
        window.location.hash === "#admin";

      setIsAdminPage(adminRoute);

      // If user leaves admin page, clear the local admin state
      if (!adminRoute) {
        setAdminUser(null);
      }
    };

    window.addEventListener(
      "hashchange",
      handleHashChange
    );

    return () => {
      window.removeEventListener(
        "hashchange",
        handleHashChange
      );
    };
  }, []);

  const openRegistration = () => {
    setRegistrationOpen(true);
  };

  const closeRegistration = () => {
    setRegistrationOpen(false);
  };

  const openAnnouncements = () => {
    setAnnouncementsOpen(true);
  };

  const closeAnnouncements = () => {
    setAnnouncementsOpen(false);
  };

  const handleAdminLogin = (user) => {
    setAdminUser(user);
  };

  const handleAdminLogout = () => {
    setAdminUser(null);

    // Return to the public website
    window.location.hash = "";
  };

  /*
   * =========================================
   * ADMIN / COORDINATOR AREA
   * =========================================
   */

  if (isAdminPage) {
    if (!adminUser) {
      return (
        <AdminLogin
          onLogin={handleAdminLogin}
        />
      );
    }

    return (
      <AdminDashboard
        user={adminUser}
        onLogout={handleAdminLogout}
      />
    );
  }

  /*
   * =========================================
   * PUBLIC WEBSITE
   * =========================================
   */

  return (
    <div className="app">
      <Navbar
        onRegister={openRegistration}
        onAnnouncements={openAnnouncements}
      />

      <main>
        <Hero onRegister={openRegistration} />

        <Stats />

        <About />

        <Partners />

        <Highlights />

        <Schedule />

        <Prizes />

        <Tracks />

        <Mentors />

        <FAQ />

        <FinalCTA onRegister={openRegistration} />
      </main>

      <Footer />

      <RegistrationModal
        isOpen={registrationOpen}
        onClose={closeRegistration}
      />

      <AnnouncementsModal
        isOpen={announcementsOpen}
        onClose={closeAnnouncements}
      />
    </div>
  );
}

export default App;
