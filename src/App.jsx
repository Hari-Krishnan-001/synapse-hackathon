import { useCallback, useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import Navbar from "./components/Navbar";
import GlobalMotion from "./components/GlobalMotion";
import "./styles/motion.css";
import Hero from "./components/Hero";
import Stats from "./components/Stats";
import Countdown from "./components/Countdown";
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
import { ADMIN_HASH, HASH_TO_SECTION } from "./lib/routes";

function App() {
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [announcementsOpen, setAnnouncementsOpen] = useState(false);
  const [isAdminPage, setIsAdminPage] = useState(window.location.hash === `#${ADMIN_HASH}`);
  const [adminUser, setAdminUser] = useState(null);
  const [staffRole, setStaffRole] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const syncSession = useCallback(async (session) => {
    if (!session?.user) {
      setAdminUser(null);
      setStaffRole(null);
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    try {
      const { data: role, error } = await supabase.rpc("get_my_staff_role");
      if (error || !["admin", "coordinator"].includes(role)) {
        setAdminUser(null);
        setStaffRole(null);
        await supabase.auth.signOut();
        return;
      }
      setAdminUser(session.user);
      setStaffRole(role);
    } catch (error) {
      console.error("Unable to restore staff authorization:", error);
      setAdminUser(null);
      setStaffRole(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!mounted) return;
      if (error) {
        console.error("Unable to restore Supabase session:", error);
        setAdminUser(null);
        setStaffRole(null);
        setAuthLoading(false);
        return;
      }
      await syncSession(data.session);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        setAdminUser(null);
        setStaffRole(null);
        setAuthLoading(false);
        return;
      }
      if (["INITIAL_SESSION", "SIGNED_IN", "TOKEN_REFRESHED", "USER_UPDATED"].includes(event)) {
        Promise.resolve().then(() => {
          if (mounted) return syncSession(session);
        });
      }
    });

    restoreSession();
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [syncSession]);

  useEffect(() => {
    const handleHashChange = () => {
      const currentHash = window.location.hash.slice(1);
      setIsAdminPage(currentHash === ADMIN_HASH);
      const sectionId = HASH_TO_SECTION[currentHash];
      if (sectionId) {
        requestAnimationFrame(() => {
          const section = document.getElementById(sectionId);
          if (section) {
            const top = section.getBoundingClientRect().top + window.scrollY - 64;
            window.scrollTo({ top, behavior: "smooth" });
          }
        });
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    handleHashChange();
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const handleAdminLogout = async () => {
    await supabase.auth.signOut();
    setAdminUser(null);
    setStaffRole(null);
    window.location.hash = "";
  };

  if (isAdminPage) {
    if (authLoading) {
      return <main className="admin-login-page" aria-live="polite"><p>Restoring secure staff session…</p></main>;
    }
    if (!adminUser || !staffRole) {
      return <AdminLogin onLogin={(user, role) => { setAdminUser(user); setStaffRole(role); }} />;
    }
    return <AdminDashboard user={adminUser} staffRole={staffRole} onLogout={handleAdminLogout} />;
  }

  return (
    <div className="app">
      <GlobalMotion />
      <Navbar
        onRegister={() => setRegistrationOpen(true)}
        onAnnouncements={() => setAnnouncementsOpen(true)}
      />
      <main>
        <Hero onRegister={() => setRegistrationOpen(true)} />
        <Stats />
        <Countdown />
        <About />
        <Partners />
        <Highlights />
        <Schedule />
        <Prizes />
        <Tracks />
        <Mentors />
        <FAQ />
        <FinalCTA onRegister={() => setRegistrationOpen(true)} />
      </main>
      <Footer />
      <RegistrationModal isOpen={registrationOpen} onClose={() => setRegistrationOpen(false)} />
      <AnnouncementsModal isOpen={announcementsOpen} onClose={() => setAnnouncementsOpen(false)} />
    </div>
  );
}

export default App;
